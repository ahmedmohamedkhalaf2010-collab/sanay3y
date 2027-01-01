package eg.sanay3y.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {

    static final String BASE = "https://ahmedmohamedkhalaf2010-collab.github.io/sanay3y/";
    static final String HOME = BASE + "app.html";
    static final int FILE_REQ = 4321;
    static final int NOTIF_REQ = 4322;

    private WebView web;
    private ValueCallback<Uri[]> filePathCallback;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);

        web = new WebView(this);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setGeolocationEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        /* علامة للتطبيق نفسه: الموقع بيعرف بيها إنه جوه التطبيق، فيسجّل توكن FCM
           بدل ما يقول للفني إن الإشعارات مش شغالة. */
        String ua = s.getUserAgentString();
        if (ua != null && !ua.contains("Sanay3yApp")) {
            s.setUserAgentString(ua + " Sanay3yApp/2.0");
        }

        web.addJavascriptInterface(new Bridge(), "Sanay3yNative");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                String scheme = u.getScheme() == null ? "" : u.getScheme();
                if (scheme.equals("http") || scheme.equals("https")) {
                    String host = u.getHost() == null ? "" : u.getHost();
                    if (host.endsWith("github.io") || host.endsWith("cloudinary.com")
                            || host.endsWith("google.com") || host.endsWith("gstatic.com")
                            || host.endsWith("firebaseapp.com") || host.endsWith("googleapis.com")
                            || host.endsWith("googleusercontent.com") || host.endsWith("workers.dev")) {
                        return false;
                    }
                }
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback cb) {
                cb.invoke(origin, true, false);
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (filePathCallback != null) { filePathCallback.onReceiveValue(null); }
                filePathCallback = cb;
                try { startActivityForResult(params.createIntent(), FILE_REQ); }
                catch (Exception e) { filePathCallback = null; return false; }
                return true;
            }
        });

        if (saved == null) { web.loadUrl(route(getIntent())); }
        else { web.restoreState(saved); }

        askNotifications();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        String u = route(intent);
        if (u != null && web != null) web.loadUrl(u);
    }

    private String route(Intent intent) {
        String u = intent == null ? null : intent.getStringExtra("url");
        if (u == null || u.isEmpty()) return HOME;
        if (u.startsWith("http://") || u.startsWith("https://")) {
            return u.startsWith(BASE) ? u : HOME;
        }
        if (u.startsWith("./")) u = u.substring(2);
        if (u.startsWith("/")) u = u.substring(1);
        return BASE + u;
    }

    private void askNotifications() {
        if (Build.VERSION.SDK_INT < 33) return;
        try {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{ Manifest.permission.POST_NOTIFICATIONS }, NOTIF_REQ);
            }
        } catch (Throwable ignored) { }
    }

    public class Bridge {
        @JavascriptInterface
        public void registerPush(String uid) {
            PushService.register(MainActivity.this, uid);
        }

        @JavascriptInterface
        public String appVersion() {
            return "2.0";
        }

        /* الموقع بيسأل: سجلنا الموبايل ولا لسه؟ بيرجع idle/pending/ok/error:السبب */
        @JavascriptInterface
        public String pushState() {
            String e = PushService.ERR;
            return PushService.STATE + (e == null || e.isEmpty() ? "" : ":" + e);
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code == FILE_REQ) {
            if (filePathCallback != null) {
                Uri[] out = null;
                if (result == RESULT_OK && data != null) {
                    if (data.getClipData() != null) {
                        int n = data.getClipData().getItemCount();
                        out = new Uri[n];
                        for (int i = 0; i < n; i++) { out[i] = data.getClipData().getItemAt(i).getUri(); }
                    } else if (data.getData() != null) {
                        out = new Uri[]{ data.getData() };
                    }
                }
                filePathCallback.onReceiveValue(out);
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(code, result, data);
    }

    @Override
    public void onBackPressed() {
        if (web != null && web.canGoBack()) { web.goBack(); return; }
        super.onBackPressed();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) { web.saveState(out); }
    }
}
