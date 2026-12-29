package io.github.tomoxdesign.lany;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;

/** Ukazuje hru přibalenou v assets. Hra sama na internet nemůže, jen Updater se ptá GitHubu na novou verzi. */
public class MainActivity extends Activity {
    /** Doména vyhrazená Androidem pro přibalené soubory. Neměnit: patří k ní uložený postup hráče. */
    private static final String HOST = "appassets.androidplatform.net";

    private static final int SAVE = 1, OPEN = 2;
    private static final int NIGHT = 0xff1c1b1f;

    private WebView web;
    private FrameLayout root;
    private final Updater updater = new Updater(this, this::report);
    private byte[] toSave;
    private ValueCallback<Uri[]> chooser;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false); // zvuk úvodní animace
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = callback;
                if (!start(params.createIntent(), OPEN)) {
                    chooser = null;
                    return false;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "LanyApp"); // web ukazuje jen přibalené soubory, nic cizího

        root = new FrameLayout(this);
        paint(getPreferences(MODE_PRIVATE).getBoolean("dark", (getResources().getConfiguration().uiMode
                & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES));
        root.addView(web);
        if (Build.VERSION.SDK_INT >= 35) { // od Androidu 15 kreslí aplikace i pod systémové lišty
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout()
                        | WindowInsets.Type.ime()); // klávesnice nesmí zakrýt pole pro kód
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);

        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::goBack);
        }
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** Barva za systémovými lištami podle vzhledu hry. */
    @SuppressWarnings("deprecation")
    private void paint(boolean dark) {
        int color = dark ? NIGHT : Color.WHITE;
        root.setBackgroundColor(color);
        web.setBackgroundColor(color);
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        View decor = getWindow().getDecorView();
        int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        int flags = decor.getSystemUiVisibility();
        decor.setSystemUiVisibility(dark ? flags & ~light : flags | light);
    }

    /** Pošle hře zprávu o aktualizaci; value obsahuje jen číslice a tečky. */
    private void report(String state, String value) {
        runOnUiThread(() -> {
            if (!isDestroyed()) web.evaluateJavascript("onUpdate('" + state + "','" + value + "')", null);
        });
    }

    private boolean start(Intent intent, int code) {
        try {
            startActivityForResult(intent, code);
            return true;
        } catch (ActivityNotFoundException e) {
            return false;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        if (code == OPEN && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            chooser = null;
        } else if (code == SAVE && toSave != null) {
            if (result == RESULT_OK && data != null && data.getData() != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData(), "wt")) {
                    out.write(toSave);
                    Toast.makeText(this, R.string.saved, Toast.LENGTH_SHORT).show();
                } catch (IOException | RuntimeException e) {
                    Toast.makeText(this, R.string.save_failed, Toast.LENGTH_LONG).show();
                }
            }
            toSave = null;
        }
        super.onActivityResult(code, result, data);
    }

    /** Volá hra: LanyApp.theme / share / save / checkUpdate / update. */
    private class Bridge {
        @JavascriptInterface
        public void checkUpdate() {
            updater.check();
        }

        @JavascriptInterface
        public void update() {
            updater.download();
        }

        @JavascriptInterface
        public void theme(boolean dark) {
            getPreferences(MODE_PRIVATE).edit().putBoolean("dark", dark).apply();
            runOnUiThread(() -> paint(dark));
        }

        @JavascriptInterface
        public void share(String png, String text) {
            try (OutputStream out = new FileOutputStream(new File(getCacheDir(), ShareProvider.NAME))) {
                out.write(Base64.decode(png, Base64.DEFAULT));
            } catch (IOException e) {
                return;
            }
            Uri uri = Uri.parse("content://" + getPackageName() + ".share/" + ShareProvider.NAME);
            Intent send = new Intent(Intent.ACTION_SEND).setType("image/png")
                    .putExtra(Intent.EXTRA_STREAM, uri).putExtra(Intent.EXTRA_TEXT, text)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newRawUri(null, uri));
            runOnUiThread(() -> startActivity(Intent.createChooser(send, null)));
        }

        @JavascriptInterface
        public void save(String name, String mime, String base64) {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            runOnUiThread(() -> {
                toSave = bytes;
                start(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(mime).putExtra(Intent.EXTRA_TITLE, name), SAVE);
            });
        }
    }

    private void goBack() {
        web.evaluateJavascript("goBack()", done -> {
            if (!"true".equals(done)) moveTaskToBack(true);
        });
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { // Android 12 a starší
        goBack();
    }

    @Override
    protected void onPause() {
        web.evaluateJavascript("persist()", null);
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    private class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (HOST.equals(uri.getHost()) && uri.getPath() != null) {
                String path = uri.getPath().substring(1);
                try {
                    return new WebResourceResponse(mime(path), "utf-8", getAssets().open(path));
                } catch (IOException e) {
                    // soubor v aplikaci není
                }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null,
                    new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (HOST.equals(request.getUrl().getHost())) return false;
            try { // odkaz na autora se otevře v prohlížeči
                startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
            } catch (ActivityNotFoundException e) {
                // v zařízení není prohlížeč
            }
            return true;
        }
    }

    private static String mime(String path) {
        switch (path.substring(path.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "js": return "text/javascript";
            case "css": return "text/css";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }
}
