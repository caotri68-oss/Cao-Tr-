package cz.robert.muse;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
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

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;

/**
 * HomeMind Family (v4).
 * - ui: index.html (hồ sơ mặc định -> giữ nguyên dữ liệu cũ).
 * - Mỗi thành viên 1 ngăn trò chuyện: WebView với hồ sơ riêng (tên hồ sơ = key do UI cấp, vd "muse0", "hm8k2f")
 *   -> đăng nhập tách biệt, số thành viên không giới hạn.
 * - fill.js chạy trong trang trợ lý AI: điền tin + báo đã gửi.
 */
public class MainActivity extends Activity {
    private static final int MAX_ALIVE = 3;
    private static final int REQ_FILE = 7;
    private static final int BAR = Color.parseColor("#141a33");
    private static final int ACC = Color.parseColor("#ffb547");

    private FrameLayout holder;
    private LinearLayout chatBox;
    private WebView ui;
    private TextView barName, barStatus, barFill;
    private View barDot;

    private final HashMap<String, WebView> chats = new HashMap<>();
    private final HashMap<String, String> urlOf = new HashMap<>();
    private final HashMap<String, String> pending = new HashMap<>();
    private final HashSet<String> loaded = new HashSet<>();
    private final HashSet<String> filledOnce = new HashSet<>();
    private final HashSet<String> autoFill = new HashSet<>();
    private final ArrayList<String> lru = new ArrayList<>();
    private String cur = null;
    private boolean multi;
    private String fillJs;
    private ValueCallback<Uri[]> fileCb;
    private int uiBar = Color.parseColor("#0b1020");
    private boolean uiLight = false;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        multi = WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE);
        fillJs = asset("fill.js");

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
        chatBox.addView(buildBar(), new LinearLayout.LayoutParams(-1, dp(60)));
        holder = new FrameLayout(this);
        chatBox.addView(holder, new LinearLayout.LayoutParams(-1, 0, 1f));
        chatBox.setVisibility(View.GONE);
        root.addView(chatBox, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);
        applyBars(uiBar, uiLight);
        ui.loadUrl("file:///android_asset/index.html");
    }

    /* ---------------- thanh trên của ngăn trò chuyện ---------------- */
    private View buildBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setBackgroundColor(BAR);
        bar.setPadding(dp(4), 0, dp(10), 0);

        TextView back = new TextView(this);
        back.setText("\u2190");
        back.setTextColor(Color.WHITE);
        back.setTextSize(TypedValue.COMPLEX_UNIT_SP, 24);
        back.setGravity(Gravity.CENTER);
        back.setContentDescription("Về HomeMind");
        back.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { haptic(); showHome(); }
        });
        bar.addView(back, new LinearLayout.LayoutParams(dp(52), -1));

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
        barStatus.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        barStatus.setMaxLines(2);
        col.addView(barName);
        col.addView(barStatus);
        bar.addView(col, new LinearLayout.LayoutParams(0, -2, 1f));

        barFill = new TextView(this);
        barFill.setText("Điền tin");
        barFill.setTextColor(Color.parseColor("#2a1600"));
        barFill.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        barFill.setTypeface(Typeface.DEFAULT_BOLD);
        barFill.setGravity(Gravity.CENTER);
        barFill.setPadding(dp(14), 0, dp(14), 0);
        GradientDrawable fb = new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                new int[]{ACC, Color.parseColor("#ff8a5c")});
        fb.setCornerRadius(dp(12));
        barFill.setBackground(fb);
        barFill.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                haptic();
                if (cur != null && pending.get(cur) != null) { copy(pending.get(cur)); inject(cur); }
            }
        });
        bar.addView(barFill, new LinearLayout.LayoutParams(-2, dp(44)));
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

    /* ---------------- mở / đóng ngăn ---------------- */
    private void showChat(String key, String name, String color, String url, String fill, boolean auto) {
        if (key == null || key.isEmpty() || url == null || !url.startsWith("http")) return;
        cur = key;
        barName.setText(name);
        setDot(color);
        String f = (fill == null || fill.isEmpty()) ? null : fill;
        if (f == null) pending.remove(key); else pending.put(key, f);
        filledOnce.remove(key);
        if (auto) autoFill.add(key); else autoFill.remove(key);
        barFill.setVisibility(f != null ? View.VISIBLE : View.GONE);
        barStatus.setText(f == null ? "Trợ lý AI của " + name
                : auto ? "Đang mở và điền tin…" : "Có tin mới chưa gửi — bấm “Điền tin”");

        WebView w = chats.get(key);
        if (w == null) {
            w = createChat(key);
            chats.put(key, w);
            holder.addView(w, new FrameLayout.LayoutParams(-1, -1));
        }
        if (!url.equals(urlOf.get(key))) {           // lần đầu hoặc đổi trợ lý AI
            urlOf.put(key, url);
            loaded.remove(key);
            w.loadUrl(url);
        }
        for (String k : chats.keySet()) chats.get(k).setVisibility(k.equals(key) ? View.VISIBLE : View.GONE);
        lru.remove(key);
        lru.add(key);
        while (lru.size() > MAX_ALIVE) drop(lru.get(0));

        chatBox.setVisibility(View.VISIBLE);
        ui.setVisibility(View.INVISIBLE);
        applyBars(BAR, false);
        if (f != null && auto) {
            copy(f);                                  // luôn chép sẵn để dán tay nếu tự điền không được
            if (loaded.contains(key)) inject(key);
        }
        w.requestFocus();
    }

    private void drop(String key) {
        lru.remove(key);
        if (key.equals(cur)) return;
        WebView w = chats.remove(key);
        if (w != null) { holder.removeView(w); w.destroy(); }
        urlOf.remove(key);
        loaded.remove(key);
    }

    private void showHome() {
        chatBox.setVisibility(View.GONE);
        ui.setVisibility(View.VISIBLE);
        ui.requestFocus();
        applyBars(uiBar, uiLight);
        js("window.hmHome&&hmHome(" + JSONObject.quote(cur == null ? "" : cur) + ")");
    }

    /** Xoá hẳn đăng nhập + dữ liệu của 1 ngăn (khi xoá thành viên). */
    private boolean deleteChat(String key) {
        WebView w = chats.remove(key);
        if (w != null) { holder.removeView(w); w.destroy(); }
        lru.remove(key);
        urlOf.remove(key);
        loaded.remove(key);
        pending.remove(key);
        if (key.equals(cur)) cur = null;
        if (!multi) return true;
        try {
            Profile p = ProfileStore.getInstance().getProfile(key);
            if (p == null) return true;
            p.getCookieManager().removeAllCookies(null);
            p.getWebStorage().deleteAllData();
            try { ProfileStore.getInstance().deleteProfile(key); } catch (Exception ignored) { }
            return true;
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
        w.addJavascriptInterface(new InnerBridge(key), "MuseInner");
        w.setWebViewClient(new ChatClient(key));
        w.setWebChromeClient(new ChatChrome());
        return w;
    }

    private void inject(String key) {
        WebView w = chats.get(key);
        String t = pending.get(key);
        if (w == null || t == null || fillJs == null) return;
        filledOnce.add(key);
        w.evaluateJavascript(fillJs.replace("__TEXT__", JSONObject.quote(t)), null);
    }

    /* ---------------- tiện ích ---------------- */
    private int dp(int v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics());
    }

    private void js(String code) { if (ui != null) ui.evaluateJavascript(code, null); }

    private void haptic() {
        try { getWindow().getDecorView().performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY); } catch (Exception ignored) { }
    }

    private boolean copy(String text) {
        try {
            ClipboardManager cb = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cb.setPrimaryClip(ClipData.newPlainText("HomeMind", text));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private String asset(String name) {
        try {
            InputStream in = getAssets().open(name);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            in.close();
            return out.toString("UTF-8");
        } catch (Exception e) {
            return null;
        }
    }

    private boolean view(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    /** Chế độ trình duyệt: intent://...;package=... mở bằng trình duyệt riêng của thành viên. */
    private boolean handleExternal(String url) {
        if (url.startsWith("file:")) return false;
        if (url.startsWith("intent:")) {
            Intent i;
            try {
                i = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
            } catch (Exception e) {
                return true;
            }
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            i.setComponent(null);
            i.setSelector(null);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                startActivity(i);
            } catch (ActivityNotFoundException e) {
                String pkg = i.getPackage();
                if (pkg != null && !view("market://details?id=" + pkg))
                    view("https://play.google.com/store/apps/details?id=" + pkg);
            }
            return true;
        }
        view(url);
        return true;
    }

    /* ---------------- cầu nối ---------------- */
    private final class UiBridge {
        @JavascriptInterface public boolean multiProfile() { return multi; }
        @JavascriptInterface public int api() { return 4; }
        @JavascriptInterface public boolean copy(String text) { return MainActivity.this.copy(text); }
        @JavascriptInterface public void open(final String url) {
            runOnUiThread(new Runnable() { @Override public void run() { handleExternal(url); } });
        }
        @JavascriptInterface public void openChat(final String key, final String name, final String color,
                                                  final String url, final String fill, final boolean auto) {
            runOnUiThread(new Runnable() { @Override public void run() { showChat(key, name, color, url, fill, auto); } });
        }
        @JavascriptInterface public boolean deleteChat(final String key) {
            final boolean[] r = {true};
            runOnUiThread(new Runnable() { @Override public void run() { r[0] = MainActivity.this.deleteChat(key); } });
            return r[0];
        }
        @JavascriptInterface public void status(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() { barStatus.setText(text); } });
        }
        @JavascriptInterface public void home() {
            runOnUiThread(new Runnable() { @Override public void run() { showHome(); } });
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

    /** Gọi từ fill.js chạy trong trang trợ lý AI của 1 thành viên. */
    private final class InnerBridge {
        private final String key;
        InnerBridge(String key) { this.key = key; }

        @JavascriptInterface public void filled(final boolean ok) {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (!key.equals(cur) || pending.get(key) == null) return;
                barStatus.setText(ok ? "Tin đã điền sẵn — bấm nút Gửi của trợ lý AI"
                        : "Chưa thấy ô chat (cần đăng nhập?) — tin đã chép: nhấn giữ ô chat → Dán");
            } });
        }

        @JavascriptInterface public void sent() {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (pending.remove(key) == null) return;
                if (key.equals(cur)) {
                    barFill.setVisibility(View.GONE);
                    barStatus.setText("\u2705 Đã gửi");
                    haptic();
                }
                js("window.hmSent&&hmSent(" + JSONObject.quote(key) + ")");
            } });
        }
    }

    private final class UiClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return handleExternal(r.getUrl().toString());
        }
    }

    private final class ChatClient extends WebViewClient {
        private final String key;
        ChatClient(String key) { this.key = key; }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString();
            if (u.startsWith("http://") || u.startsWith("https://")) return false;   // đăng nhập, trợ lý AI: ở lại trong ngăn
            if (u.startsWith("mailto:") || u.startsWith("tel:")) view(u);
            return true;                                                               // fb://, intent://... bỏ qua
        }

        @Override public void onPageFinished(WebView v, String url) {
            loaded.add(key);
            if (key.equals(cur) && pending.get(key) != null && autoFill.contains(key) && !filledOnce.contains(key)) inject(key);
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
        CookieManager.getInstance().flush();
        if (multi) {
            try {
                for (String name : ProfileStore.getInstance().getAllProfileNames()) {
                    Profile p = ProfileStore.getInstance().getProfile(name);
                    if (p != null) p.getCookieManager().flush();
                }
            } catch (Exception ignored) { }
        }
    }

    @Override
    protected void onDestroy() {
        for (WebView w : chats.values()) w.destroy();
        chats.clear();
        if (ui != null) ui.destroy();
        super.onDestroy();
    }
}
