package cz.robert.muse;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

import androidx.webkit.Profile;
import androidx.webkit.ProfileStore;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;

/**
 * HomeMind (v6) — mở nhiều tài khoản Meta AI trên 1 điện thoại.
 * - ui: index.html (hồ sơ WebView mặc định).
 * - Mỗi người 1 ngăn: WebView với hồ sơ riêng (key do UI cấp, vd "muse0", "hm8k2f") → đăng nhập tách biệt.
 * - Thanh trên ngăn: ← về app · tên · ⇄ chuyển người · ⟳ tải lại.
 */
public class MainActivity extends Activity {
    private static final String META = "https://www.meta.ai/";
    private static final int MAX_ALIVE = 3;
    private static final int REQ_FILE = 7;
    private static final int BAR = Color.parseColor("#141a33");

    private FrameLayout holder;
    private LinearLayout chatBox;
    private WebView ui;
    private TextView barName, barStatus;
    private View barDot;

    private final HashMap<String, WebView> chats = new HashMap<>();
    private final ArrayList<String> lru = new ArrayList<>();
    private JSONArray people = new JSONArray();   // [{k,n,c}] do UI gửi
    private String cur = null;
    private boolean multi;
    private ValueCallback<Uri[]> fileCb;
    private int uiBar = Color.parseColor("#0b1020");
    private boolean uiLight = false;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        multi = WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(uiBar);

        ui = new WebView(this);
        ui.setBackgroundColor(uiBar);
        WebSettings s = ui.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        ui.addJavascriptInterface(new UiBridge(), "MuseApp");
        ui.setWebViewClient(new UiClient());
        root.addView(ui, new FrameLayout.LayoutParams(-1, -1));

        chatBox = new LinearLayout(this);
        chatBox.setOrientation(LinearLayout.VERTICAL);
        chatBox.setBackgroundColor(BAR);
        chatBox.addView(buildBar(), new LinearLayout.LayoutParams(-1, dp(58)));
        holder = new FrameLayout(this);
        chatBox.addView(holder, new LinearLayout.LayoutParams(-1, 0, 1f));
        chatBox.setVisibility(View.GONE);
        root.addView(chatBox, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);
        applyBars(uiBar, uiLight);
        ui.loadUrl("file:///android_asset/index.html");
    }

    /* ---------------- thanh trên của ngăn ---------------- */
    private TextView barButton(String text, String desc, View.OnClickListener l) {
        TextView b = new TextView(this);
        b.setText(text);
        b.setTextColor(Color.WHITE);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        b.setGravity(Gravity.CENTER);
        b.setContentDescription(desc);
        b.setOnClickListener(l);
        return b;
    }

    private View buildBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(BAR);
        bar.setPadding(dp(2), 0, dp(4), 0);

        bar.addView(barButton("\u2190", "Về HomeMind", new View.OnClickListener() {
            @Override public void onClick(View v) { haptic(); showHome(); }
        }), new LinearLayout.LayoutParams(dp(50), -1));

        barDot = new View(this);
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(dp(12), dp(12));
        dl.rightMargin = dp(10);
        bar.addView(barDot, dl);

        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        barName = new TextView(this);
        barName.setTextColor(Color.WHITE);
        barName.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17);
        barName.setTypeface(Typeface.DEFAULT_BOLD);
        barName.setSingleLine(true);
        barStatus = new TextView(this);
        barStatus.setTextColor(Color.parseColor("#c9cfe4"));
        barStatus.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        barStatus.setSingleLine(true);
        col.addView(barName);
        col.addView(barStatus);
        bar.addView(col, new LinearLayout.LayoutParams(0, -2, 1f));

        TextView sw = barButton("\u21c4", "Chuyển sang người khác", new View.OnClickListener() {
            @Override public void onClick(View v) { haptic(); pickPerson(); }
        });
        GradientDrawable sb = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{Color.parseColor("#ffb547"), Color.parseColor("#ff8a5c")});
        sb.setCornerRadius(dp(12));
        sw.setBackground(sb);
        sw.setTextColor(Color.parseColor("#2a1600"));
        LinearLayout.LayoutParams swl = new LinearLayout.LayoutParams(dp(52), dp(42));
        swl.rightMargin = dp(4);
        bar.addView(sw, swl);

        bar.addView(barButton("\u27f3", "Tải lại trang", new View.OnClickListener() {
            @Override public void onClick(View v) {
                haptic();
                WebView w = cur == null ? null : chats.get(cur);
                if (w != null) w.reload();
            }
        }), new LinearLayout.LayoutParams(dp(48), -1));
        return bar;
    }

    private void setDot(String color) {
        GradientDrawable d = new GradientDrawable();
        d.setShape(GradientDrawable.OVAL);
        try { d.setColor(Color.parseColor(color)); } catch (Exception e) { d.setColor(Color.GRAY); }
        barDot.setBackground(d);
    }

    @SuppressWarnings("deprecation")
    private void applyBars(int color, boolean light) {
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        if (Build.VERSION.SDK_INT >= 23) {
            int f = getWindow().getDecorView().getSystemUiVisibility();
            f = light ? (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
            if (Build.VERSION.SDK_INT >= 26)
                f = light ? (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            getWindow().getDecorView().setSystemUiVisibility(f);
        }
    }

    /** Hộp chọn người khác ngay trong ngăn (không cần về màn chính). */
    private void pickPerson() {
        final int n = people.length();
        if (n < 2) { Toast.makeText(this, "Chưa có người khác", Toast.LENGTH_SHORT).show(); return; }
        final String[] names = new String[n];
        for (int i = 0; i < n; i++) {
            JSONObject o = people.optJSONObject(i);
            String nm = o == null ? "?" : o.optString("n");
            names[i] = (o != null && o.optString("k").equals(cur)) ? "\u2713  " + nm : "     " + nm;
        }
        new AlertDialog.Builder(this, android.R.style.Theme_Material_Dialog_Alert)
                .setTitle("Mở Meta AI của…")
                .setItems(names, new DialogInterface.OnClickListener() {
                    @Override public void onClick(DialogInterface d, int which) {
                        JSONObject o = people.optJSONObject(which);
                        if (o == null) return;
                        showChat(o.optString("k"), o.optString("n"), o.optString("c"));
                        js("window.hmOpened&&hmOpened(" + JSONObject.quote(o.optString("k")) + ")");
                    }
                })
                .setNegativeButton("Đóng", null)
                .show();
    }

    /* ---------------- mở / đóng ngăn ---------------- */
    private void showChat(String key, String name, String color) {
        if (key == null || key.isEmpty()) return;
        cur = key;
        barName.setText(name);
        barStatus.setText("Meta AI · đăng nhập 1 lần là nhớ");
        setDot(color);

        WebView w = chats.get(key);
        if (w == null) {
            w = createChat(key);
            chats.put(key, w);
            holder.addView(w, new FrameLayout.LayoutParams(-1, -1));
            w.loadUrl(META);
        }
        for (String k : chats.keySet()) chats.get(k).setVisibility(k.equals(key) ? View.VISIBLE : View.GONE);
        lru.remove(key);
        lru.add(key);
        while (lru.size() > MAX_ALIVE) drop(lru.get(0));

        chatBox.setVisibility(View.VISIBLE);
        ui.setVisibility(View.INVISIBLE);
        applyBars(BAR, false);
        w.requestFocus();
    }

    private void drop(String key) {
        lru.remove(key);
        if (key.equals(cur)) return;
        WebView w = chats.remove(key);
        if (w != null) { holder.removeView(w); w.destroy(); }
    }

    private void showHome() {
        chatBox.setVisibility(View.GONE);
        ui.setVisibility(View.VISIBLE);
        ui.requestFocus();
        applyBars(uiBar, uiLight);
        flushCookies();
        js("window.hmHome&&hmHome(" + JSONObject.quote(cur == null ? "" : cur) + ")");
    }

    /** Xoá hẳn đăng nhập + dữ liệu của 1 ngăn (đăng xuất hoặc xoá người). */
    private void deleteChat(String key) {
        WebView w = chats.remove(key);
        if (w != null) { holder.removeView(w); w.destroy(); }
        lru.remove(key);
        if (key.equals(cur)) cur = null;
        if (!multi) return;
        try {
            Profile p = ProfileStore.getInstance().getProfile(key);
            if (p == null) return;
            p.getCookieManager().removeAllCookies(null);
            p.getWebStorage().deleteAllData();
            try { ProfileStore.getInstance().deleteProfile(key); } catch (Exception ignored) { }
        } catch (Exception ignored) { }
    }

    /** Đoán ngăn đã đăng nhập chưa (có cookie phiên của Facebook / Meta AI). */
    private boolean loggedIn(String key) {
        if (!multi) return false;
        try {
            Profile p = ProfileStore.getInstance().getProfile(key);
            if (p == null) return false;
            CookieManager cm = p.getCookieManager();
            String fb = cm.getCookie("https://www.facebook.com");
            String ma = cm.getCookie("https://www.meta.ai");
            return (fb != null && fb.contains("c_user="))
                    || (ma != null && (ma.contains("c_user=") || ma.contains("sess")));
        } catch (Exception e) {
            return false;
        }
    }

    private WebView createChat(String key) {
        WebView w = new WebView(this);
        CookieManager cm = CookieManager.getInstance();
        if (multi) {
            Profile p = ProfileStore.getInstance().getOrCreateProfile(key);
            WebViewCompat.setProfile(w, key);
            cm = p.getCookieManager();
        }
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(w, true);
        w.setBackgroundColor(Color.WHITE);
        WebSettings s = w.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        // User-Agent như Chrome thường (bỏ dấu "wv") để trang đăng nhập không coi là khung nhúng
        s.setUserAgentString(s.getUserAgentString().replace("; wv", "").replaceAll("Version/\\d+\\.\\d+ ", ""));
        w.setWebViewClient(new ChatClient());
        w.setWebChromeClient(new ChatChrome());
        return w;
    }

    /* ---------------- tiện ích ---------------- */
    private int dp(int v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics());
    }

    private void js(String code) { if (ui != null) ui.evaluateJavascript(code, null); }

    private void haptic() {
        try { getWindow().getDecorView().performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); } catch (Exception ignored) { }
    }

    private boolean view(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private void flushCookies() {
        CookieManager.getInstance().flush();
        if (!multi) return;
        try {
            for (String name : ProfileStore.getInstance().getAllProfileNames()) {
                Profile p = ProfileStore.getInstance().getProfile(name);
                if (p != null) p.getCookieManager().flush();
            }
        } catch (Exception ignored) { }
    }

    /* ---------------- cầu nối với index.html ---------------- */
    private final class UiBridge {
        @JavascriptInterface public boolean multiProfile() { return multi; }
        @JavascriptInterface public int api() { return 6; }
        @JavascriptInterface public boolean copy(String text) {
            try {
                ClipboardManager cb = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                cb.setPrimaryClip(ClipData.newPlainText("HomeMind", text));
                return true;
            } catch (Exception e) {
                return false;
            }
        }
        @JavascriptInterface public void open(final String url) {
            runOnUiThread(new Runnable() { @Override public void run() { view(url); } });
        }
        @JavascriptInterface public void openChat(final String key, final String name, final String color) {
            runOnUiThread(new Runnable() { @Override public void run() { showChat(key, name, color); } });
        }
        @JavascriptInterface public void setPeople(final String json) {
            runOnUiThread(new Runnable() { @Override public void run() {
                try { people = new JSONArray(json); } catch (Exception ignored) { }
            } });
        }
        @JavascriptInterface public void deleteChat(final String key) {
            runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.deleteChat(key); } });
        }
        @JavascriptInterface public void loginState(final String keysJson) {
            runOnUiThread(new Runnable() { @Override public void run() {
                JSONObject out = new JSONObject();
                try {
                    JSONArray ks = new JSONArray(keysJson);
                    for (int i = 0; i < ks.length(); i++) out.put(ks.getString(i), loggedIn(ks.getString(i)));
                } catch (Exception ignored) { }
                js("window.hmLogin&&hmLogin(" + out.toString() + ")");
            } });
        }
        @JavascriptInterface public void haptic() {
            runOnUiThread(new Runnable() { @Override public void run() { MainActivity.this.haptic(); } });
        }
        @JavascriptInterface public void bars(final String color, final boolean light) {
            runOnUiThread(new Runnable() { @Override public void run() {
                try { uiBar = Color.parseColor(color); } catch (Exception ignored) { }
                uiLight = light;
                if (chatBox.getVisibility() != View.VISIBLE) applyBars(uiBar, uiLight);
            } });
        }
        @JavascriptInterface public void toast(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() {
                Toast.makeText(MainActivity.this, text, Toast.LENGTH_SHORT).show(); } });
        }
    }

    private final class UiClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString();
            if (u.startsWith("file:")) return false;
            view(u);
            return true;
        }
    }

    private final class ChatClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString();
            if (u.startsWith("http://") || u.startsWith("https://")) return false;   // đăng nhập, Meta AI: ở lại trong ngăn
            if (u.startsWith("mailto:") || u.startsWith("tel:")) view(u);
            return true;                                                               // fb://, intent://... bỏ qua
        }
    }

    private final class ChatChrome extends WebChromeClient {
        @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
            if (fileCb != null) fileCb.onReceiveValue(null);
            fileCb = cb;
            try {
                startActivityForResult(p.createIntent(), REQ_FILE);
                return true;
            } catch (Exception e) {
                fileCb = null;
                return false;
            }
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_FILE && fileCb != null) {
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (chatBox.getVisibility() == View.VISIBLE) {
            WebView w = cur == null ? null : chats.get(cur);
            if (w != null && w.canGoBack()) w.goBack(); else showHome();
            return;
        }
        ui.evaluateJavascript("window.museBackKey?museBackKey():false", new ValueCallback<String>() {
            @Override public void onReceiveValue(String handled) {
                if (!"true".equals(handled)) MainActivity.super.onBackPressed();
            }
        });
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("window.museRefresh&&museRefresh()");
    }

    @Override
    protected void onPause() {
        super.onPause();
        js("window.museAway&&museAway()");
        flushCookies();
    }

    @Override
    protected void onDestroy() {
        for (WebView w : chats.values()) w.destroy();
        chats.clear();
        if (ui != null) ui.destroy();
        super.onDestroy();
    }
}
