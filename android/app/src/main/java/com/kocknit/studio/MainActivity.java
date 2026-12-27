package com.kocknit.studio;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.Toast;

import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewClientCompat;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends AppCompatActivity {

    private static final String START_URL = "https://appassets.androidplatform.net/assets/public/index.html";

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private boolean pageLoaded = false;
    private Uri pendingImportUri = null;
    private File pendingApkInstallFile = null;
    private long lastBackPressAt = 0L;

    private final ActivityResultLauncher<Intent> filePickerLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (filePathCallback == null) return;
                Uri[] results = null;
                if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
                    Intent data = result.getData();
                    ClipData clipData = data.getClipData();
                    if (clipData != null && clipData.getItemCount() > 0) {
                        results = new Uri[clipData.getItemCount()];
                        for (int i = 0; i < clipData.getItemCount(); i++) {
                            results[i] = clipData.getItemAt(i).getUri();
                        }
                    } else if (data.getData() != null) {
                        results = new Uri[]{data.getData()};
                    }
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            });

    private final ActivityResultLauncher<Intent> unknownSourcesLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (pendingApkInstallFile != null && pendingApkInstallFile.exists()) {
                    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getPackageManager().canRequestPackageInstalls()) {
                        File apk = pendingApkInstallFile;
                        pendingApkInstallFile = null;
                        launchApkInstallerAndExit(apk);
                    } else {
                        Toast.makeText(this, "Kurulum için bilinmeyen uygulama izni gerekli", Toast.LENGTH_LONG).show();
                    }
                }
            });

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        getWindow().setStatusBarColor(Color.parseColor("#0F172A"));
        getWindow().setNavigationBarColor(Color.parseColor("#0F172A"));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#0F172A"));
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setSupportZoom(false);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        // Allow LAN HTTP server sync calls from the local HTTPS WebViewAssetLoader origin
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

        final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClientCompat() {
            @Nullable
            @Override
            public WebResourceResponse shouldInterceptRequest(@NonNull WebView view, @NonNull WebResourceRequest request) {
                return assetLoader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageLoaded = true;
                if (pendingImportUri != null) {
                    Uri uri = pendingImportUri;
                    pendingImportUri = null;
                    deliverUriToWebApp(uri);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(
                    WebView view,
                    ValueCallback<Uri[]> callback,
                    FileChooserParams fileChooserParams
            ) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;

                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    filePickerLauncher.launch(Intent.createChooser(intent, "KocKnit Proje Dosyası Seç (.json)"));
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                webView.evaluateJavascript(
                        "(function(){ return window.kocknitHandleBack ? !!window.kocknitHandleBack() : false; })()",
                        value -> {
                            if ("true".equals(value)) {
                                return;
                            }
                            long now = System.currentTimeMillis();
                            if (now - lastBackPressAt < 2000) {
                                finish();
                            } else {
                                lastBackPressAt = now;
                                Toast.makeText(MainActivity.this, "Çıkmak için tekrar geri tuşuna basın", Toast.LENGTH_SHORT).show();
                            }
                        }
                );
            }
        });

        handleIncomingIntent(getIntent());
        webView.loadUrl(START_URL);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
    }

    private void handleIncomingIntent(@Nullable Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        Uri data = intent.getData();
        if (Intent.ACTION_VIEW.equals(action) && data != null) {
            if (pageLoaded) {
                deliverUriToWebApp(data);
            } else {
                pendingImportUri = data;
            }
        }
    }

    private void deliverUriToWebApp(Uri uri) {
        try {
            ContentResolver cr = getContentResolver();
            String filename = queryDisplayName(cr, uri);
            if (filename == null || filename.trim().isEmpty()) {
                filename = "proje.json";
            }

            byte[] bytes;
            try (InputStream is = cr.openInputStream(uri)) {
                if (is == null) return;
                ByteArrayOutputStream bos = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                while ((n = is.read(buf)) > 0) {
                    bos.write(buf, 0, n);
                }
                bytes = bos.toByteArray();
            }

            String b64 = Base64.encodeToString(bytes, Base64.NO_WRAP);
            String jsCall = "window.kocknitImportFromAndroid && window.kocknitImportFromAndroid("
                    + JSONObject.quote(filename) + "," + JSONObject.quote(b64) + ");";
            runOnUiThread(() -> webView.evaluateJavascript(jsCall, null));
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "Dosya okunamadı: " + e.getMessage(), Toast.LENGTH_LONG).show());
        }
    }

    @Nullable
    private String queryDisplayName(ContentResolver cr, Uri uri) {
        try (Cursor cursor = cr.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (cursor != null && cursor.moveToFirst()) {
                int idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) return cursor.getString(idx);
            }
        } catch (Exception ignored) {
        }
        return uri.getLastPathSegment();
    }

    private void launchApkInstallerAndExit(File apkFile) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                pendingApkInstallFile = apkFile;
                Toast.makeText(this, "Güncellemeyi kurmak için KocKnit uygulama yükleme iznini açın", Toast.LENGTH_LONG).show();
                Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                unknownSourcesLauncher.launch(permIntent);
                return;
            }

            Uri apkUri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", apkFile);
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(installIntent);

            // Close current app instance smoothly so Android completes the upgrade cleanly
            webView.postDelayed(this::finish, 400);
        } catch (Exception e) {
            runOnUiThread(() -> {
                String js = "window.kocknitUpdateFinished && window.kocknitUpdateFinished(false,"
                        + JSONObject.quote("Kurulum başlatılamadı: " + e.getMessage()) + ");";
                webView.evaluateJavascript(js, null);
            });
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }

    private class AndroidBridge {

        @JavascriptInterface
        public String getAppVersion() {
            try {
                PackageInfo info = getPackageManager().getPackageInfo(getPackageName(), 0);
                return info.versionName != null ? info.versionName : "1.1.0";
            } catch (Exception e) {
                return "1.1.0";
            }
        }

        @JavascriptInterface
        public String getPlatformInfo() {
            try {
                JSONObject info = new JSONObject();
                info.put("platform", "android");
                info.put("offline", true);
                info.put("version", getAppVersion());
                info.put("sdkInt", Build.VERSION.SDK_INT);
                return info.toString();
            } catch (Exception e) {
                return "{\"platform\":\"android\",\"offline\":true}";
            }
        }

        @JavascriptInterface
        public void downloadAndInstallUpdate(String apkUrl, String filename) {
            new Thread(() -> {
                HttpURLConnection conn = null;
                try {
                    String safeName = (filename == null || filename.trim().isEmpty())
                            ? "KocKnit-update.apk"
                            : filename.replaceAll("[\\\\/:*?\"<>|]+", "_");
                    if (!safeName.toLowerCase().endsWith(".apk")) safeName += ".apk";

                    File updatesDir = new File(getCacheDir(), "updates");
                    if (!updatesDir.exists()) updatesDir.mkdirs();
                    File targetApk = new File(updatesDir, safeName);

                    // Follow redirects manually (GitHub release asset URLs redirect across hosts)
                    String currentUrl = apkUrl;
                    int redirects = 0;
                    while (redirects < 6) {
                        URL url = new URL(currentUrl);
                        conn = (HttpURLConnection) url.openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", "KocKnit-Android/" + getAppVersion());
                        int code = conn.getResponseCode();
                        if (code == HttpURLConnection.HTTP_MOVED_TEMP
                                || code == HttpURLConnection.HTTP_MOVED_PERM
                                || code == HttpURLConnection.HTTP_SEE_OTHER
                                || code == 307 || code == 308) {
                            String nextLoc = conn.getHeaderField("Location");
                            conn.disconnect();
                            if (nextLoc == null || nextLoc.isEmpty()) throw new IllegalStateException("Geçersiz yönlendirme");
                            currentUrl = nextLoc;
                            redirects++;
                            continue;
                        }
                        if (code < 200 || code >= 300) {
                            throw new IllegalStateException("Sunucu yanıtı: HTTP " + code);
                        }
                        break;
                    }

                    long totalBytes = conn.getContentLengthLong();
                    long downloaded = 0L;
                    int lastReportedPct = -1;

                    try (InputStream is = conn.getInputStream();
                         FileOutputStream fos = new FileOutputStream(targetApk)) {
                        byte[] buf = new byte[16384];
                        int n;
                        while ((n = is.read(buf)) > 0) {
                            fos.write(buf, 0, n);
                            downloaded += n;
                            int pct = totalBytes > 0 ? (int) Math.min(100, (downloaded * 100L) / totalBytes) : 50;
                            if (pct != lastReportedPct) {
                                lastReportedPct = pct;
                                final int fPct = pct;
                                final long fDl = downloaded;
                                final long fTot = totalBytes;
                                runOnUiThread(() -> {
                                    String js = "window.kocknitUpdateProgress && window.kocknitUpdateProgress("
                                            + fPct + "," + fDl + "," + fTot + ");";
                                    webView.evaluateJavascript(js, null);
                                });
                            }
                        }
                        fos.flush();
                    }

                    runOnUiThread(() -> {
                        String js = "window.kocknitUpdateFinished && window.kocknitUpdateFinished(true, 'OK');";
                        webView.evaluateJavascript(js, null);
                        launchApkInstallerAndExit(targetApk);
                    });
                } catch (Exception e) {
                    String errMsg = e.getMessage() != null ? e.getMessage() : "İndirme hatası";
                    runOnUiThread(() -> {
                        String js = "window.kocknitUpdateFinished && window.kocknitUpdateFinished(false,"
                                + JSONObject.quote(errMsg) + ");";
                        webView.evaluateJavascript(js, null);
                    });
                } finally {
                    if (conn != null) conn.disconnect();
                }
            }).start();
        }

        @JavascriptInterface
        public String saveFile(String filename, String mimeType, String base64Content) {
            JSONObject res = new JSONObject();
            try {
                String safeName = (filename == null || filename.trim().isEmpty())
                        ? "kocknit_export.json"
                        : filename.replaceAll("[\\\\/:*?\"<>|]+", "_");
                String safeMime = (mimeType == null || mimeType.trim().isEmpty())
                        ? "application/octet-stream"
                        : mimeType;
                byte[] data = Base64.decode(base64Content, Base64.DEFAULT);

                String savedDisplayPath;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, safeName);
                    values.put(MediaStore.Downloads.MIME_TYPE, safeMime);
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/KocKnit");
                    values.put(MediaStore.Downloads.IS_PENDING, 1);

                    ContentResolver resolver = getContentResolver();
                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) {
                        throw new IllegalStateException("MediaStore kaydı oluşturulamadı");
                    }
                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        if (out == null) throw new IllegalStateException("Dosya akışı açılamadı");
                        out.write(data);
                        out.flush();
                    }
                    values.clear();
                    values.put(MediaStore.Downloads.IS_PENDING, 0);
                    resolver.update(uri, values, null, null);
                    savedDisplayPath = "Download/KocKnit/" + safeName;
                } else {
                    File baseDir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (baseDir == null) baseDir = getFilesDir();
                    File outDir = new File(baseDir, "KocKnit");
                    if (!outDir.exists()) outDir.mkdirs();
                    File outFile = new File(outDir, safeName);
                    try (FileOutputStream fos = new FileOutputStream(outFile)) {
                        fos.write(data);
                        fos.flush();
                    }
                    savedDisplayPath = outFile.getAbsolutePath();
                }

                res.put("success", true);
                res.put("path", savedDisplayPath);
            } catch (Exception e) {
                try {
                    res.put("success", false);
                    res.put("error", e.getMessage() != null ? e.getMessage() : "Kaydetme hatası");
                } catch (Exception ignored) {
                }
            }
            return res.toString();
        }
    }
}
