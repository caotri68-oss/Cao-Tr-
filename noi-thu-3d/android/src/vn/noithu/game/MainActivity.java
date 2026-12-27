package vn.noithu.game;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.webkit.JavascriptInterface;
import android.net.Uri;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Vỏ app: mở game (thư mục assets/www) trong WebView, không cần mạng.
 * File được phục vụ qua địa chỉ https://appassets.androidplatform.net/ để
 * module JavaScript và localStorage chạy như trên web.
 */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";
    private WebView web;
    static final int REQ_SAVE = 41, REQ_OPEN = 42;
    String pendingSave;

    void js(String code) { if (web != null) web.evaluateJavascript(code, null); }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        Uri uri = (res == RESULT_OK && data != null) ? data.getData() : null;
        if (req == REQ_SAVE) {
            boolean ok = false;
            if (uri != null && pendingSave != null) {
                try (OutputStream o = getContentResolver().openOutputStream(uri)) { o.write(pendingSave.getBytes("UTF-8")); ok = true; } catch (Exception e) { ok = false; }
            }
            pendingSave = null;
            if (uri != null) js("window.__fileSaved&&__fileSaved(" + ok + ")");
        } else if (req == REQ_OPEN && uri != null) {
            String text = null;
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[4096]; int n;
                while ((n = in.read(buf)) > 0 && b.size() < 200000) b.write(buf, 0, n);
                text = b.toString("UTF-8");
            } catch (Exception e) { text = null; }
            js("window.__fileOpened&&__fileOpened(" + (text == null ? "null" : JSONObject.quote(text)) + ")");
        }
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            w.getAttributes().layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }

        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(0x8F, 0xD3, 0xFF));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new LocalClient(getAssets()));
        web.addJavascriptInterface(new Bridge(this), "NTApp");
        setContentView(web);
        hideBars();

        if (state != null) web.restoreState(state);
        else { web.clearCache(true); web.loadUrl(START); }
    }

    /** Cầu nối cho nút sao lưu: chia sẻ mã sang app khác (Drive, Zalo...) và chép vào bộ nhớ tạm. */
    static class Bridge {
        final Activity act;
        Bridge(Activity a) { act = a; }
        @JavascriptInterface
        public void share(String text) { act.runOnUiThread(new ShareTask(act, text)); }
        @JavascriptInterface
        public void copy(String text) { act.runOnUiThread(new CopyTask(act, text)); }
        @JavascriptInterface
        public void saveFile(String text, String name) { ((MainActivity) act).pendingSave = text; act.runOnUiThread(new PickTask(act, true, name)); }
        @JavascriptInterface
        public void openFile() { act.runOnUiThread(new PickTask(act, false, null)); }
    }
    /** Mở bảng chọn file của Android: lưu file sao lưu (.txt) hoặc chọn file để khôi phục. */
    static class PickTask implements Runnable {
        final Activity act; final boolean save; final String name;
        PickTask(Activity a, boolean s, String n) { act = a; save = s; name = n; }
        public void run() {
            Intent i = new Intent(save ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType(save ? "text/plain" : "*/*");
            if (save) i.putExtra(Intent.EXTRA_TITLE, name);
            try { act.startActivityForResult(i, save ? REQ_SAVE : REQ_OPEN); }
            catch (Exception e) { ((MainActivity) act).js(save ? "window.__fileSaved&&__fileSaved(false)" : "window.__fileOpened&&__fileOpened(null)"); }
        }
    }
    static class ShareTask implements Runnable {
        final Activity act; final String text;
        ShareTask(Activity a, String t) { act = a; text = t; }
        public void run() {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_SUBJECT, "Noi Thu 3D - ma sao luu");
            i.putExtra(Intent.EXTRA_TEXT, text);
            act.startActivity(Intent.createChooser(i, "Luu ma sao luu"));
        }
    }
    static class CopyTask implements Runnable {
        final Activity act; final String text;
        CopyTask(Activity a, String t) { act = a; text = t; }
        public void run() {
            ClipboardManager cm = (ClipboardManager) act.getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Noi Thu 3D", text));
        }
    }

    private void hideBars() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.__appPause&&window.__appPause()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.__appResume&&window.__appResume()", null);
        }
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("(window.__appBack?window.__appBack():false)+''", v -> {
            if (!"\"true\"".equals(v) && !"true".equals(v)) moveTaskToBack(true);
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }

    /** Trả file trong assets/www cho mọi yêu cầu tới HOST; chặn mọi địa chỉ khác. */
    static class LocalClient extends WebViewClient {
        private static final Map<String, String> MIME = new HashMap<>();
        static {
            MIME.put("html", "text/html");
            MIME.put("js", "text/javascript");
            MIME.put("mjs", "text/javascript");
            MIME.put("css", "text/css");
            MIME.put("json", "application/json");
            MIME.put("webp", "image/webp");
            MIME.put("png", "image/png");
            MIME.put("jpg", "image/jpeg");
            MIME.put("svg", "image/svg+xml");
            MIME.put("woff2", "font/woff2");
            MIME.put("txt", "text/plain");
        }
        private final AssetManager assets;
        LocalClient(AssetManager a) { assets = a; }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            android.net.Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Offline", null, null);
            }
            String path = u.getPath();
            if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
            if (path.contains("..")) return null;
            String ext = path.substring(path.lastIndexOf('.') + 1).toLowerCase();
            String mime = MIME.containsKey(ext) ? MIME.get(ext) : "application/octet-stream";
            try {
                InputStream in = assets.open("www" + path);
                Map<String, String> h = new HashMap<>();
                h.put("Access-Control-Allow-Origin", "*");
                h.put("Cache-Control", "no-cache");
                String enc = mime.startsWith("text/") || mime.endsWith("json") ? "utf-8" : null;
                return new WebResourceResponse(mime, enc, 200, "OK", h, in);
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return !HOST.equals(req.getUrl().getHost());
        }
    }
}
