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
import android.os.Bundle;
import android.util.SparseArray;
import android.util.SparseBooleanArray;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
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

import androidx.webkit.ProfileStore;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.ArrayList;

/**
 * Muse v3.
 * - ui: index.html (Trang chủ / Sổ / Cài đặt), hồ sơ mặc định -> giữ nguyên dữ liệu v1/v2.
 * - 7 ngăn Meta AI: mỗi người một WebView với hồ sơ riêng ("muse0".."muse6") -> cookie/đăng nhập tách biệt.
 * - Điền tin: chạy assets/fill.js trong trang Meta AI, báo lại filled()/sent().
 */
public class MainActivity extends Activity {
    private static final String META = "https://www.meta.ai/";
    private static final int MAX_ALIVE = 3;      // giữ tối đa 3 ngăn trong bộ nhớ, ngăn cũ hơn được giải phóng
    private static final int REQ_FILE = 7;
    private static final int BG = Color.parseColor("#121a33");
    private static final int BAR = Color.parseColor("#1c2548");
    private static final int ACC = Color.parseColor("#ffb020");

    private FrameLayout root, holder;
    private LinearLayout museBox;
    private WebView ui;
    private TextView barName, barStatus, barFill;
    private View barDot;

    private final SparseArray<WebView> muse = new SparseArray<>();
    private final SparseBooleanArray loaded = new SparseBooleanArray();
    private final SparseBooleanArray filledOnce = new SparseBooleanArray();
    private final SparseBooleanArray autoFill = new SparseBooleanArray();
    private final ArrayList<Integer> lru = new ArrayList<>();
    private final String[] pending = new String[16];
    private int cur = -1;
    private boolean multi;
    private String fillJs;
    private ValueCallback<Uri[]> fileCb;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        multi = WebViewFeature.isFeatureSupported(WebViewFeature.MULTI_PROFILE);
        fillJs = asset("fill.js");

        root = new FrameLayout(this);
        root.setBackgroundColor(BG);

        ui = new WebView(this);
        ui.setBackgroundColor(BG);
        WebSettings s = ui.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        ui.addJavascriptInterface(new UiBridge(), "MuseApp");
        ui.setWebViewClient(new UiClient());
        root.addView(ui, new FrameLayout.LayoutParams(-1, -1));

        museBox = new LinearLayout(this);
        museBox.setOrientation(LinearLayout.VERTICAL);
        museBox.setBackgroundColor(BG);
        museBox.addView(buildBar(), new LinearLayout.LayoutParams(-1, dp(60)));
        holder = new FrameLayout(this);
        museBox.addView(holder, new LinearLayout.LayoutParams(-1, 0, 1f));
        museBox.setVisibility(View.GONE);
        root.addView(museBox, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);
        ui.loadUrl("file:///android_asset/index.html");
    }

    /* ---------------- thanh trên của ngăn Muse ---------------- */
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
        back.setContentDescription("Về trang chủ");
        back.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { showHome(); }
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
        barFill.setTextColor(Color.parseColor("#1a1300"));
        barFill.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        barFill.setTypeface(Typeface.DEFAULT_BOLD);
        barFill.setGravity(Gravity.CENTER);
        barFill.setPadding(dp(14), 0, dp(14), 0);
        GradientDrawable fb = new GradientDrawable();
        fb.setColor(ACC);
        fb.setCornerRadius(dp(10));
        barFill.setBackground(fb);
        barFill.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                if (cur >= 0 && pending[cur] != null) { copy(pending[cur]); inject(cur); }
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

    /* ---------------- mở / đóng ngăn ---------------- */
    private void showMuse(int i, String name, String color, String fill, boolean auto) {
        if (i < 0 || i >= pending.length) return;
        cur = i;
        barName.setText(name);
        setDot(color);
        pending[i] = (fill == null || fill.isEmpty()) ? null : fill;
        filledOnce.put(i, false);
        autoFill.put(i, auto);
        barFill.setVisibility(pending[i] != null ? View.VISIBLE : View.GONE);
        barStatus.setText(pending[i] == null ? "Meta AI của " + name
                : auto ? "Đang mở và điền tin…" : "Có tin mới chưa gửi — bấm “Điền tin”");

        WebView w = muse.get(i);
        if (w == null) {
            w = createMuse(i);
            muse.put(i, w);
            holder.addView(w, new FrameLayout.LayoutParams(-1, -1));
            w.loadUrl(META);
        }
        for (int k = 0; k < muse.size(); k++) muse.valueAt(k).setVisibility(muse.keyAt(k) == i ? View.VISIBLE : View.GONE);
        lru.remove(Integer.valueOf(i));
        lru.add(i);
        while (lru.size() > MAX_ALIVE) drop(lru.get(0));

        museBox.setVisibility(View.VISIBLE);
        ui.setVisibility(View.INVISIBLE);
        if (pending[i] != null && auto) {
            copy(pending[i]);                       // luôn chép sẵn để dán tay nếu tự điền không được
            if (loaded.get(i)) inject(i);
        }
        w.requestFocus();
    }

    private void drop(int i) {
        lru.remove(Integer.valueOf(i));
        WebView w = muse.get(i);
        if (w == null || i == cur) return;
        holder.removeView(w);
        w.destroy();
        muse.remove(i);
        loaded.delete(i);
    }

    private void showHome() {
        museBox.setVisibility(View.GONE);
        ui.setVisibility(View.VISIBLE);
        ui.requestFocus();
        js("window.museHome&&museHome(" + cur + ")");
    }

    private WebView createMuse(final int i) {
        WebView w = new WebView(this);
        CookieManager cm = CookieManager.getInstance();
        if (multi) {
            String p = "muse" + i;
            ProfileStore.getInstance().getOrCreateProfile(p);
            WebViewCompat.setProfile(w, p);
            cm = ProfileStore.getInstance().getOrCreateProfile(p).getCookieManager();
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
        // Dùng User-Agent như Chrome thường (bỏ dấu "wv") để trang đăng nhập không coi là khung nhúng
        s.setUserAgentString(s.getUserAgentString().replace("; wv", "").replaceAll("Version/\\d+\\.\\d+ ", ""));
        w.addJavascriptInterface(new InnerBridge(i), "MuseInner");
        w.setWebViewClient(new MuseClient(i));
        w.setWebChromeClient(new MuseChrome());
        return w;
    }

    private void inject(int i) {
        WebView w = muse.get(i);
        if (w == null || pending[i] == null || fillJs == null) return;
        filledOnce.put(i, true);
        w.evaluateJavascript(fillJs.replace("__TEXT__", JSONObject.quote(pending[i])), null);
    }

    /* ---------------- tiện ích ---------------- */
    private int dp(int v) {
        return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics());
    }

    private void js(String code) { if (ui != null) ui.evaluateJavascript(code, null); }

    private boolean copy(String text) {
        try {
            ClipboardManager cb = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            cb.setPrimaryClip(ClipData.newPlainText("Muse", text));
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

    /** Chế độ dự phòng (máy không hỗ trợ nhiều hồ sơ): mở intent:// bằng trình duyệt riêng. */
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
        @JavascriptInterface public boolean copy(String text) { return MainActivity.this.copy(text); }
        @JavascriptInterface public void open(final String url) {
            runOnUiThread(new Runnable() { @Override public void run() { handleExternal(url); } });
        }
        @JavascriptInterface public void openMuse(final int i, final String name, final String color, final String fill, final boolean auto) {
            runOnUiThread(new Runnable() { @Override public void run() { showMuse(i, name, color, fill, auto); } });
        }
        @JavascriptInterface public void status(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() { barStatus.setText(text); } });
        }
        @JavascriptInterface public void home() {
            runOnUiThread(new Runnable() { @Override public void run() { showHome(); } });
        }
        @JavascriptInterface public void toast(final String text) {
            runOnUiThread(new Runnable() { @Override public void run() {
                Toast.makeText(MainActivity.this, text, Toast.LENGTH_SHORT).show(); } });
        }
    }

    /** Gọi từ fill.js chạy trong trang Meta AI của người thứ i. */
    private final class InnerBridge {
        private final int i;
        InnerBridge(int i) { this.i = i; }

        @JavascriptInterface public void filled(final boolean ok) {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (i != cur || pending[i] == null) return;
                barStatus.setText(ok ? "Tin đã điền sẵn — bấm nút Gửi của Meta AI"
                        : "Chưa thấy ô chat (đăng nhập trước?) — tin đã chép: nhấn giữ ô chat → Dán");
            } });
        }

        @JavascriptInterface public void sent() {
            runOnUiThread(new Runnable() { @Override public void run() {
                if (pending[i] == null) return;
                pending[i] = null;
                if (i == cur) {
                    barFill.setVisibility(View.GONE);
                    barStatus.setText("\u2705 Đã gửi");
                }
                js("window.museSent&&museSent(" + i + ")");
            } });
        }
    }

    private final class UiClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return handleExternal(r.getUrl().toString());
        }
    }

    private final class MuseClient extends WebViewClient {
        private final int i;
        MuseClient(int i) { this.i = i; }

        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            String u = r.getUrl().toString();
            if (u.startsWith("http://") || u.startsWith("https://")) return false;   // đăng nhập, Meta AI: ở lại trong ngăn
            if (u.startsWith("mailto:") || u.startsWith("tel:")) view(u);
            return true;                                                               // fb://, intent://... bỏ qua
        }

        @Override public void onPageFinished(WebView v, String url) {
            loaded.put(i, true);
            if (i == cur && pending[i] != null && autoFill.get(i) && !filledOnce.get(i)) inject(i);
        }
    }

    private final class MuseChrome extends WebChromeClient {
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
        if (museBox.getVisibility() == View.VISIBLE) {
            WebView w = muse.get(cur);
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
            for (int k = 0; k < 16; k++) {
                if (ProfileStore.getInstance().getProfile("muse" + k) != null)
                    ProfileStore.getInstance().getProfile("muse" + k).getCookieManager().flush();
            }
        }
    }

    @Override
    protected void onDestroy() {
        for (int k = 0; k < muse.size(); k++) muse.valueAt(k).destroy();
        muse.clear();
        if (ui != null) ui.destroy();
        super.onDestroy();
    }
}
