package io.github.tomoxdesign.lany;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/**
 * Hledá na GitHubu novější vydání a stáhne z něj APK. Číslo verze je značka vydání (v1.7.0), soubor se jmenuje lany-latest.apk.
 * Podpis a číslo verze kontroluje při instalaci sám Android, cizí APK by přes tuhle aplikaci nenainstaloval.
 */
class Updater {
    static final String MIME = "application/vnd.android.package-archive";
    private static final String LATEST = "https://api.github.com/repos/tomoxdesign/lany-game/releases/latest";
    private static final String FILE = "lany-latest.apk";
    private static final int MAX = 50 << 20;

    interface Report {
        void send(String state, String value);
    }

    private final Activity app;
    private final Report report;
    private String url, digest;
    private boolean busy;

    Updater(Activity app, Report report) {
        this.app = app;
        this.report = report;
    }

    /** Bez připojení nebo bez novější verze se nestane nic. */
    void check() {
        new Thread(() -> {
            try {
                ByteArrayOutputStream text = new ByteArrayOutputStream();
                read(LATEST, text, null);
                JSONObject release = new JSONObject(text.toString("UTF-8"));
                String version = release.getString("tag_name").replaceFirst("^v", "");
                String mine = app.getPackageManager().getPackageInfo(app.getPackageName(), 0).versionName;
                if (!version.matches("\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}") || !newer(version, mine)) return;
                JSONArray assets = release.getJSONArray("assets");
                for (int i = 0; i < assets.length(); i++) {
                    JSONObject a = assets.getJSONObject(i);
                    if (!FILE.equals(a.getString("name"))) continue;
                    synchronized (this) {
                        url = a.getString("browser_download_url");
                        digest = a.optString("digest");
                    }
                    report.send("found", version);
                }
            } catch (Exception e) {
                // zkusí se to zase při příštím startu
            }
        }).start();
    }

    static boolean newer(String a, String b) {
        String[] x = a.split("\\."), y = b.split("\\.");
        for (int i = 0; i < 3; i++) {
            int d = Integer.parseInt(x[i]) - Integer.parseInt(y[i]);
            if (d != 0) return d > 0;
        }
        return false;
    }

    synchronized void download() {
        if (busy || url == null) return;
        busy = true;
        String from = url, sum = digest;
        new Thread(() -> {
            try {
                File file = new File(app.getCacheDir(), ShareProvider.APK);
                MessageDigest sha = MessageDigest.getInstance("SHA-256");
                try (OutputStream out = new FileOutputStream(file)) {
                    read(from, out, sha);
                }
                StringBuilder hex = new StringBuilder("sha256:");
                for (byte b : sha.digest()) hex.append(String.format("%02x", b));
                if (sum.startsWith("sha256:") && !sum.equals(hex.toString())) throw new IOException("Jiný otisk souboru");
                Uri uri = Uri.parse("content://" + app.getPackageName() + ".share/" + ShareProvider.APK);
                Intent install = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, MIME)
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                app.runOnUiThread(() -> {
                    try {
                        app.startActivity(install);
                        report.send("ready", "");
                    } catch (RuntimeException e) {
                        report.send("failed", "");
                    }
                });
            } catch (Exception e) {
                report.send("failed", "");
            } finally {
                synchronized (this) {
                    busy = false;
                }
            }
        }).start();
    }

    /** Stáhne adresu do out. Se sha počítá otisk a hlásí průběh. */
    private void read(String address, OutputStream out, MessageDigest sha) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(address).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(15000);
        c.setRequestProperty("User-Agent", "lany-game");
        try {
            if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
            int total = c.getContentLength(), done = 0, shown = 0;
            byte[] part = new byte[16384];
            try (InputStream in = c.getInputStream()) {
                for (int n; (n = in.read(part)) > 0; ) {
                    done += n;
                    if (done > MAX) throw new IOException("Moc velký soubor");
                    out.write(part, 0, n);
                    if (sha == null) continue;
                    sha.update(part, 0, n);
                    int percent = total > 0 ? (int) (done * 100L / total) : 0;
                    if (percent > shown) report.send("progress", String.valueOf(shown = percent));
                }
            }
        } finally {
            c.disconnect();
        }
    }
}
