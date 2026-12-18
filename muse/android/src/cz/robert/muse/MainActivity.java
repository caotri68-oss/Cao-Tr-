package cz.robert.muse;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Hiện index.html; nút intent:// mở meta.ai bằng đúng trình duyệt của từng người. */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        int bg = Color.parseColor("#121a33");
        getWindow().setStatusBarColor(bg);
        getWindow().setNavigationBarColor(bg);
        web = new WebView(this);
        web.setBackgroundColor(bg);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setWebViewClient(new Client());
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    private final class Client extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return handle(r.getUrl().toString());
        }
    }

    /** true = app tự xử lý, WebView không chuyển trang. */
    private boolean handle(String url) {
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
                // Chưa cài trình duyệt đó -> mở Google Play để cài
                String pkg = i.getPackage();
                if (pkg != null) {
                    if (!view("market://details?id=" + pkg))
                        view("https://play.google.com/store/apps/details?id=" + pkg);
                }
            }
            return true;
        }
        view(url);
        return true;
    }

    private boolean view(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Quay lại app -> vẽ lại để "Lượt tới" và nhật ký luôn mới
        if (web != null) web.evaluateJavascript("window.museRefresh&&museRefresh()", null);
    }
}
