package com.aedstudio.runtime;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.text.InputType;
import android.text.TextUtils;
import android.util.Base64;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.MimeTypeMap;
import android.webkit.PermissionRequest;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class MainActivity extends Activity {

    private static final int FILE_CHOOSER_REQ_CODE = 1091;
    private static final int RUNTIME_PERM_REQ_CODE = 2042;
    private static final int DOWNLOAD_PERM_REQ_CODE = 2043;
    private static final String PREFS_NAME = "aed_studio_runtime_prefs";
    private static final String PREF_FIRST_PERM_SHOWN = "first_launch_perm_prompted_v1";

    private FrameLayout rootContainer;
    private WebView webView;
    private FrameLayout splashOverlay;
    private FrameLayout interstitialOverlay;
    private ProgressBar topProgressBar;
    private ValueCallback<Uri[]> filePathCallback;
    private final List<TextView> bottomNavLabels = new ArrayList<>();

    // Pending HTTP download if runtime storage permission had to be requested first
    private String pendingDownloadUrl = null;
    private String pendingDownloadUserAgent = null;
    private String pendingDownloadDisposition = null;
    private String pendingDownloadMime = null;

    // Pull-to-refresh touch tracking
    private float pullStartY = -1f;
    private boolean pullTriggered = false;

    // App Configuration
    private String appName = "AedKacrut";
    private String startUrl = "https://aedkacrut.pages.dev/";
    private String engineMode = "webview";
    private String primaryColor = "#2563EB";
    private String statusBarColor = "#1E3A8A";
    private boolean darkStatusBarIcons = false;
    private boolean fullscreenImmersive = false;
    private boolean enableSplashScreen = true;
    private String splashBgColor = "#1E3A8A";
    private String splashTagline = "Powered by aedkacrut";
    private int splashDelayMs = 1200;
    private String splashImageMode = "logo";
    private boolean pullToRefresh = true;
    private boolean enableZoomControls = false;
    private boolean enableBottomNav = false;
    private boolean enableJsBridge = true;
    private boolean enableFileUploadCamera = true;
    private boolean enableExternalDeepLinks = true;
    private boolean enableAdTrackerBlocker = false;
    private boolean enableOfflineFallback = true;

    // Universal Downloader & First-Launch Permissions
    private boolean enableUniversalDownloader = true;
    private boolean promptPermissionsOnFirstLaunch = true;
    private boolean showPermissionRationaleDialog = true;
    private String permissionDialogTitle = "Izin Penyimpanan & Perangkat";
    private String permissionDialogMessage = "Izinkan akses penyimpanan dan notifikasi agar aplikasi dapat mengunduh semua jenis file dengan lancar.";

    // Permissions flags from config
    private boolean permCamera = false;
    private boolean permMicrophone = false;
    private boolean permGeolocation = false;
    private boolean permNotifications = true;
    private boolean permStorageMedia = true;
    private boolean permBluetoothPrint = false;

    // Security & Kiosk
    private boolean blockScreenshotsFlagSecure = false;
    private boolean kioskScreenPinning = false;
    private boolean keepScreenAwake = false;
    private boolean confirmExitDialog = true;
    private String exitPinCode = "";
    private String customUserAgent = "";
    private String injectedCss = "";
    private String injectedJs = "";
    private String versionName = "1.0.0";

    // Ads Monetization Config
    private boolean enableAds = false;
    private String adNetwork = "admob";
    private boolean adTestMode = true;
    private String admobAppId = "ca-app-pub-3940256099942544~3347511713";
    private String admobBannerId = "ca-app-pub-3940256099942544/6300978111";
    private String admobInterstitialId = "ca-app-pub-3940256099942544/1033173712";
    private String admobRewardedId = "ca-app-pub-3940256099942544/5224354917";
    private boolean enableBannerAd = true;
    private String bannerPosition = "bottom";
    private boolean enableInterstitialAd = false;
    private int interstitialPageThreshold = 4;
    private boolean enableAppOpenAd = false;
    private String customAdHtml = "";
    private String sponsorAdTitle = "Sponsor Resmi Aed Studio Apk";
    private String sponsorAdSubtext = "Kunjungi layanan aplikasi modern di aedkacrut";
    private String sponsorAdCta = "Buka";
    private String sponsorAdUrl = "https://aedkacrut.pages.dev/";

    private int pageLoadCounter = 0;
    private boolean firstLaunchChecked = false;
    private boolean appOpenAdShown = false;

    private static class NavTab {
        final String label;
        final String url;
        NavTab(String label, String url) {
            this.label = label;
            this.url = url;
        }
    }

    private final List<NavTab> navTabs = new ArrayList<>();

    private final Set<String> blockedDomains = new HashSet<>(Arrays.asList(
        "doubleclick.net",
        "googlesyndication.com",
        "adservice.google.com",
        "connect.facebook.net",
        "analytics.tiktok.com"
    ));

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);

        loadRuntimeConfig();
        configureWindowFlags();

        rootContainer = new FrameLayout(this);
        rootContainer.setLayoutParams(new ViewGroup.LayoutParams(
            ViewGroup.LayoutParams.MATCH_PARENT,
            ViewGroup.LayoutParams.MATCH_PARENT
        ));
        rootContainer.setBackgroundColor(Color.WHITE);

        LinearLayout mainColumn = new LinearLayout(this);
        mainColumn.setOrientation(LinearLayout.VERTICAL);
        mainColumn.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));

        // Optional Top Banner Ad
        if (enableAds && enableBannerAd && "top".equalsIgnoreCase(bannerPosition)) {
            View topAd = buildBannerAdView();
            if (topAd != null) {
                mainColumn.addView(topAd);
            }
        }

        topProgressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        topProgressBar.setMax(100);
        topProgressBar.setVisibility(View.GONE);
        mainColumn.addView(topProgressBar, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(3)
        ));

        webView = new WebView(this);
        configureWebView(webView);
        mainColumn.addView(webView, new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            0,
            1f
        ));

        // Optional Bottom Banner Ad (above Bottom Navigation)
        if (enableAds && enableBannerAd && !"top".equalsIgnoreCase(bannerPosition)) {
            View botAd = buildBannerAdView();
            if (botAd != null) {
                mainColumn.addView(botAd);
            }
        }

        if (enableBottomNav && !navTabs.isEmpty()) {
            mainColumn.addView(buildBottomNavBar());
        }

        rootContainer.addView(mainColumn);

        if (enableSplashScreen) {
            splashOverlay = buildSplashOverlay();
            rootContainer.addView(splashOverlay);
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override
                public void run() {
                    dismissSplashOverlay();
                }
            }, Math.max(400, splashDelayMs));
        } else {
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override
                public void run() {
                    runPostSplashFlows();
                }
            }, 350);
        }

        setContentView(rootContainer);

        if (kioskScreenPinning || "kiosk".equalsIgnoreCase(engineMode)) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                try {
                    startLockTask();
                } catch (Exception ignored) {}
            }
        }

        String deepLinkUrl = getIntent() != null ? getIntent().getDataString() : null;
        if (deepLinkUrl != null && deepLinkUrl.startsWith("http")) {
            webView.loadUrl(deepLinkUrl);
        } else if (enableOfflineFallback && !startUrl.startsWith("file://") && !isOnline()) {
            webView.loadUrl("file:///android_asset/offline.html");
        } else {
            webView.loadUrl(startUrl);
        }
    }

    private void loadRuntimeConfig() {
        try {
            InputStream is = getAssets().open("aed_config.json");
            BufferedReader reader = new BufferedReader(new InputStreamReader(is, StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            reader.close();

            JSONObject cfg = new JSONObject(sb.toString());
            appName = cfg.optString("appName", appName);
            String sourceMode = cfg.optString("sourceMode", "url");
            if ("bundle".equalsIgnoreCase(sourceMode)) {
                startUrl = "file:///android_asset/www/index.html";
            } else {
                startUrl = cfg.optString("targetUrl", startUrl);
            }
            engineMode = cfg.optString("engine", engineMode);
            primaryColor = cfg.optString("primaryColor", primaryColor);
            statusBarColor = cfg.optString("statusBarColor", statusBarColor);
            darkStatusBarIcons = cfg.optBoolean("darkStatusBarIcons", false);
            fullscreenImmersive = cfg.optBoolean("fullscreenImmersive", false);
            enableSplashScreen = cfg.optBoolean("enableSplashScreen", true);
            splashBgColor = cfg.optString("splashBgColor", splashBgColor);
            splashTagline = cfg.optString("splashTagline", splashTagline);
            splashDelayMs = cfg.optInt("splashDelayMs", 1200);
            splashImageMode = cfg.optString("splashImageMode", "logo");
            pullToRefresh = cfg.optBoolean("pullToRefresh", true);
            enableZoomControls = cfg.optBoolean("enableZoomControls", false);
            enableBottomNav = cfg.optBoolean("enableBottomNav", false);
            enableJsBridge = cfg.optBoolean("enableJsBridge", true);
            enableFileUploadCamera = cfg.optBoolean("enableFileUploadCamera", true);
            enableExternalDeepLinks = cfg.optBoolean("enableExternalDeepLinks", true);
            enableAdTrackerBlocker = cfg.optBoolean("enableAdTrackerBlocker", false);
            enableOfflineFallback = cfg.optBoolean("enableOfflineFallback", true);

            enableUniversalDownloader = cfg.optBoolean("enableUniversalDownloader", true);
            promptPermissionsOnFirstLaunch = cfg.optBoolean("promptPermissionsOnFirstLaunch", true);
            showPermissionRationaleDialog = cfg.optBoolean("showPermissionRationaleDialog", true);
            permissionDialogTitle = cfg.optString("permissionDialogTitle", permissionDialogTitle);
            permissionDialogMessage = cfg.optString("permissionDialogMessage", permissionDialogMessage);

            blockScreenshotsFlagSecure = cfg.optBoolean("blockScreenshotsFlagSecure", false);
            kioskScreenPinning = cfg.optBoolean("kioskScreenPinning", false);
            keepScreenAwake = cfg.optBoolean("keepScreenAwake", false);
            confirmExitDialog = cfg.optBoolean("confirmExitDialog", true);
            exitPinCode = cfg.optString("exitPinCode", "").trim();
            customUserAgent = cfg.optString("customUserAgent", "").trim();
            injectedCss = cfg.optString("injectedCss", "");
            injectedJs = cfg.optString("injectedJs", "");
            versionName = cfg.optString("versionName", "1.0.0");

            JSONObject perms = cfg.optJSONObject("permissions");
            if (perms != null) {
                permCamera = perms.optBoolean("camera", false);
                permMicrophone = perms.optBoolean("microphone", false);
                permGeolocation = perms.optBoolean("geolocation", false);
                permNotifications = perms.optBoolean("notifications", true);
                permStorageMedia = perms.optBoolean("storageMedia", true);
                permBluetoothPrint = perms.optBoolean("bluetoothPrint", false);
            }

            JSONObject ads = cfg.optJSONObject("adsConfig");
            if (ads != null) {
                enableAds = ads.optBoolean("enableAds", false);
                adNetwork = ads.optString("adNetwork", "admob");
                adTestMode = ads.optBoolean("adTestMode", true);
                admobAppId = ads.optString("admobAppId", admobAppId);
                admobBannerId = ads.optString("admobBannerId", admobBannerId);
                admobInterstitialId = ads.optString("admobInterstitialId", admobInterstitialId);
                admobRewardedId = ads.optString("admobRewardedId", admobRewardedId);
                enableBannerAd = ads.optBoolean("enableBannerAd", true);
                bannerPosition = ads.optString("bannerPosition", "bottom");
                enableInterstitialAd = ads.optBoolean("enableInterstitialAd", false);
                interstitialPageThreshold = Math.max(1, ads.optInt("interstitialPageThreshold", 4));
                enableAppOpenAd = ads.optBoolean("enableAppOpenAd", false);
                customAdHtml = ads.optString("customAdHtml", "");
                sponsorAdTitle = ads.optString("sponsorAdTitle", sponsorAdTitle);
                sponsorAdSubtext = ads.optString("sponsorAdSubtext", sponsorAdSubtext);
                sponsorAdCta = ads.optString("sponsorAdCta", sponsorAdCta);
                sponsorAdUrl = ads.optString("sponsorAdUrl", sponsorAdUrl);
            }

            JSONArray tabsArr = cfg.optJSONArray("bottomNavItems");
            if (tabsArr != null) {
                navTabs.clear();
                for (int i = 0; i < tabsArr.length() && i < 5; i++) {
                    JSONObject item = tabsArr.optJSONObject(i);
                    if (item != null) {
                        navTabs.add(new NavTab(
                            item.optString("label", "Tab"),
                            item.optString("url", startUrl)
                        ));
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    private int safeColor(String hex, int fallback) {
        try {
            return Color.parseColor(hex);
        } catch (Exception e) {
            return fallback;
        }
    }

    private boolean isLightColor(int color) {
        double lum = (0.299 * Color.red(color) + 0.587 * Color.green(color) + 0.114 * Color.blue(color)) / 255.0;
        return lum > 0.62;
    }

    private int dp(int value) {
        return (int) TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value,
            getResources().getDisplayMetrics()
        );
    }

    // =========================================================================
    // FIRST-LAUNCH RUNTIME PERMISSIONS ONBOARDING
    // =========================================================================

    private void runPostSplashFlows() {
        if (!firstLaunchChecked) {
            firstLaunchChecked = true;
            maybeCheckFirstLaunchPermissions();
        }
        if (enableAds && enableAppOpenAd && !appOpenAdShown) {
            appOpenAdShown = true;
            new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                @Override
                public void run() {
                    showInterstitialAdOverlay(false);
                }
            }, 600);
        }
    }

    private String[] collectMissingRuntimePermissions() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return new String[0];
        }
        List<String> needed = new ArrayList<>();

        // Storage & All-Files Download permissions per Android SDK level
        if (enableUniversalDownloader || permStorageMedia) {
            if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.Q) {
                needed.add(Manifest.permission.WRITE_EXTERNAL_STORAGE);
                needed.add(Manifest.permission.READ_EXTERNAL_STORAGE);
            } else if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.S_V2) {
                needed.add(Manifest.permission.READ_EXTERNAL_STORAGE);
            } else {
                needed.add(Manifest.permission.READ_MEDIA_IMAGES);
                needed.add(Manifest.permission.READ_MEDIA_VIDEO);
                needed.add(Manifest.permission.READ_MEDIA_AUDIO);
            }
        }

        // Notifications (Android 13+ for DownloadManager status bar notifications & push)
        if ((enableUniversalDownloader || permNotifications) && Build.VERSION.SDK_INT >= 33) {
            needed.add("android.permission.POST_NOTIFICATIONS");
        }

        if (permCamera || enableFileUploadCamera) {
            needed.add(Manifest.permission.CAMERA);
        }
        if (permMicrophone) {
            needed.add(Manifest.permission.RECORD_AUDIO);
        }
        if (permGeolocation) {
            needed.add(Manifest.permission.ACCESS_FINE_LOCATION);
            needed.add(Manifest.permission.ACCESS_COARSE_LOCATION);
        }
        if (permBluetoothPrint && Build.VERSION.SDK_INT >= 31) {
            needed.add("android.permission.BLUETOOTH_CONNECT");
            needed.add("android.permission.BLUETOOTH_SCAN");
        }

        List<String> missing = new ArrayList<>();
        for (String p : needed) {
            try {
                if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) {
                    if (!missing.contains(p)) {
                        missing.add(p);
                    }
                }
            } catch (Exception ignored) {}
        }
        return missing.toArray(new String[0]);
    }

    private void maybeCheckFirstLaunchPermissions() {
        if (!promptPermissionsOnFirstLaunch || Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
            return;
        }
        final String[] missing = collectMissingRuntimePermissions();
        if (missing.length == 0) {
            return;
        }

        final SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        boolean alreadyPromptedOnce = prefs.getBoolean(PREF_FIRST_PERM_SHOWN, false);

        if (!alreadyPromptedOnce && showPermissionRationaleDialog) {
            prefs.edit().putBoolean(PREF_FIRST_PERM_SHOWN, true).apply();
            String title = TextUtils.isEmpty(permissionDialogTitle)
                ? "Izin Penyimpanan & Perangkat"
                : permissionDialogTitle;
            String msg = TextUtils.isEmpty(permissionDialogMessage)
                ? "Aplikasi memerlukan izin penyimpanan dan notifikasi agar dapat mengunduh semua jenis file dengan lancar."
                : permissionDialogMessage;

            new AlertDialog.Builder(this)
                .setTitle(title)
                .setMessage(msg)
                .setCancelable(false)
                .setPositiveButton("Izinkan Sekarang", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                            requestPermissions(missing, RUNTIME_PERM_REQ_CODE);
                        }
                    }
                })
                .setNegativeButton("Nanti", null)
                .show();
        } else if (!alreadyPromptedOnce) {
            prefs.edit().putBoolean(PREF_FIRST_PERM_SHOWN, true).apply();
            requestPermissions(missing, RUNTIME_PERM_REQ_CODE);
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == DOWNLOAD_PERM_REQ_CODE && pendingDownloadUrl != null) {
            String url = pendingDownloadUrl;
            String ua = pendingDownloadUserAgent;
            String disp = pendingDownloadDisposition;
            String mime = pendingDownloadMime;
            pendingDownloadUrl = null;
            enqueueHttpDownload(url, ua, disp, mime, false);
        }
    }

    // =========================================================================
    // UNIVERSAL ALL-FILE-TYPES DOWNLOAD ENGINE (HTTP/HTTPS, BLOB:, DATA:)
    // =========================================================================

    private String sanitizeDownloadFileName(String rawName, String mimeType) {
        String clean = (rawName == null ? "" : rawName.trim())
            .replaceAll("[\\\\/:*?\"<>|]", "_");
        if (clean.isEmpty() || "downloadfile.bin".equalsIgnoreCase(clean) || "downloadfile".equalsIgnoreCase(clean)) {
            String ext = null;
            if (mimeType != null && !mimeType.isEmpty()) {
                ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mimeType.split(";")[0].trim());
            }
            clean = "berkas_" + System.currentTimeMillis() + (ext != null ? ("." + ext) : ".bin");
        }
        return clean;
    }

    private void handleUniversalDownload(
        String url,
        String userAgent,
        String contentDisposition,
        String mimeType
    ) {
        if (!enableUniversalDownloader || url == null || url.isEmpty()) {
            return;
        }

        if (url.startsWith("blob:")) {
            injectBlobReaderDownload(url, contentDisposition, mimeType);
            return;
        }

        if (url.startsWith("data:")) {
            String guessed = URLUtil.guessFileName("data_download", contentDisposition, mimeType);
            saveDataUrlToDownloads(url, sanitizeDownloadFileName(guessed, mimeType), mimeType);
            return;
        }

        // Check Android 6–9 legacy WRITE_EXTERNAL_STORAGE before DownloadManager writes to public Downloads
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && Build.VERSION.SDK_INT <= Build.VERSION_CODES.P) {
            if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                pendingDownloadUrl = url;
                pendingDownloadUserAgent = userAgent;
                pendingDownloadDisposition = contentDisposition;
                pendingDownloadMime = mimeType;
                requestPermissions(
                    new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE, Manifest.permission.READ_EXTERNAL_STORAGE},
                    DOWNLOAD_PERM_REQ_CODE
                );
                return;
            }
        }

        enqueueHttpDownload(url, userAgent, contentDisposition, mimeType, true);
    }

    private void enqueueHttpDownload(
        String url,
        String userAgent,
        String contentDisposition,
        String mimeType,
        boolean allowExternalFallback
    ) {
        try {
            String effectiveMime = (mimeType == null || mimeType.trim().isEmpty())
                ? "application/octet-stream"
                : mimeType.split(";")[0].trim();
            String guessedName = URLUtil.guessFileName(url, contentDisposition, effectiveMime);
            String fileName = sanitizeDownloadFileName(guessedName, effectiveMime);

            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
            req.setMimeType(effectiveMime);

            String cookies = CookieManager.getInstance().getCookie(url);
            if (cookies != null && !cookies.isEmpty()) {
                req.addRequestHeader("cookie", cookies);
            }
            if (userAgent != null && !userAgent.isEmpty()) {
                req.addRequestHeader("User-Agent", userAgent);
            }
            if (webView != null && webView.getUrl() != null) {
                req.addRequestHeader("Referer", webView.getUrl());
            }

            req.allowScanningByMediaScanner();
            req.setTitle(fileName);
            req.setDescription("Mengunduh berkas melalui " + appName);
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);

            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            if (dm != null) {
                dm.enqueue(req);
                Toast.makeText(this, "Mengunduh: " + fileName, Toast.LENGTH_SHORT).show();
            }
        } catch (Exception e) {
            if (allowExternalFallback) {
                openExternal(Uri.parse(url));
            } else {
                Toast.makeText(this, "Gagal memulai unduhan berkas.", Toast.LENGTH_SHORT).show();
            }
        }
    }

    private void injectBlobReaderDownload(String blobUrl, String disposition, String mimeType) {
        if (webView == null) return;
        String guessed = sanitizeDownloadFileName(
            URLUtil.guessFileName("unduhan", disposition, mimeType),
            mimeType
        );
        String safeBlob = blobUrl.replace("\\", "\\\\").replace("'", "\\'");
        String safeName = guessed.replace("\\", "\\\\").replace("'", "\\'");
        String safeMime = (mimeType == null ? "application/octet-stream" : mimeType)
            .replace("\\", "\\\\").replace("'", "\\'");

        String js = "(function(){" +
            "fetch('" + safeBlob + "').then(function(r){return r.blob();}).then(function(b){" +
            "var reader=new FileReader();" +
            "reader.onloadend=function(){if(window.AndroidBridge&&reader.result){window.AndroidBridge.saveBase64File(reader.result,'" + safeName + "',b.type||'" + safeMime + "');}};" +
            "reader.readAsDataURL(b);" +
            "}).catch(function(){});" +
            "})();";
        webView.evaluateJavascript(js, null);
    }

    private void saveDataUrlToDownloads(final String dataUrl, final String rawFileName, final String fallbackMime) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    int commaIdx = dataUrl.indexOf(',');
                    if (commaIdx < 0) return;
                    String header = dataUrl.substring(0, commaIdx);
                    String payload = dataUrl.substring(commaIdx + 1);

                    String detectedMime = (fallbackMime != null && !fallbackMime.isEmpty())
                        ? fallbackMime
                        : "application/octet-stream";
                    if (header.startsWith("data:") && header.contains(";")) {
                        String m = header.substring(5, header.indexOf(';')).trim();
                        if (!m.isEmpty()) detectedMime = m;
                    }

                    byte[] bytes;
                    if (header.contains(";base64")) {
                        bytes = Base64.decode(payload, Base64.DEFAULT);
                    } else {
                        bytes = Uri.decode(payload).getBytes(StandardCharsets.UTF_8);
                    }

                    final String finalName = sanitizeDownloadFileName(rawFileName, detectedMime);

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        ContentValues values = new ContentValues();
                        values.put(MediaStore.Downloads.DISPLAY_NAME, finalName);
                        values.put(MediaStore.Downloads.MIME_TYPE, detectedMime);
                        values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);

                        ContentResolver resolver = getContentResolver();
                        Uri itemUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                        if (itemUri != null) {
                            OutputStream os = resolver.openOutputStream(itemUri);
                            if (os != null) {
                                os.write(bytes);
                                os.flush();
                                os.close();
                            }
                        }
                    } else {
                        File dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                        if (!dir.exists()) {
                            dir.mkdirs();
                        }
                        File outFile = new File(dir, finalName);
                        FileOutputStream fos = new FileOutputStream(outFile);
                        fos.write(bytes);
                        fos.flush();
                        fos.close();
                    }

                    new Handler(Looper.getMainLooper()).post(new Runnable() {
                        @Override
                        public void run() {
                            Toast.makeText(
                                MainActivity.this,
                                "Tersimpan di folder Download: " + finalName,
                                Toast.LENGTH_LONG
                            ).show();
                        }
                    });
                } catch (Exception e) {
                    new Handler(Looper.getMainLooper()).post(new Runnable() {
                        @Override
                        public void run() {
                            Toast.makeText(
                                MainActivity.this,
                                "Gagal menyimpan berkas unduhan.",
                                Toast.LENGTH_SHORT
                            ).show();
                        }
                    });
                }
            }
        }).start();
    }

    // =========================================================================
    // ADS MONETIZATION ENGINE (ADMOB + CUSTOM WEB TAG + SPONSOR ADS)
    // =========================================================================

    @SuppressLint("SetJavaScriptEnabled")
    private View buildBannerAdView() {
        // 1. Try native Google Mobile Ads SDK reflection if linked in full Gradle APK
        if ("admob".equalsIgnoreCase(adNetwork)) {
            try {
                Class<?> mobileAdsCls = Class.forName("com.google.android.gms.ads.MobileAds");
                Method initMethod = mobileAdsCls.getMethod("initialize", Context.class);
                initMethod.invoke(null, this);

                Class<?> adViewCls = Class.forName("com.google.android.gms.ads.AdView");
                Object adViewObj = adViewCls.getConstructor(Context.class).newInstance(this);
                Class<?> adSizeCls = Class.forName("com.google.android.gms.ads.AdSize");
                Object bannerSize = adSizeCls.getField("BANNER").get(null);
                adViewCls.getMethod("setAdSize", adSizeCls).invoke(adViewObj, bannerSize);
                String unitId = adTestMode
                    ? "ca-app-pub-3940256099942544/6300978111"
                    : admobBannerId;
                adViewCls.getMethod("setAdUnitId", String.class).invoke(adViewObj, unitId);

                Class<?> builderCls = Class.forName("com.google.android.gms.ads.AdRequest$Builder");
                Object builderObj = builderCls.getConstructor().newInstance();
                Object adReqObj = builderCls.getMethod("build").invoke(builderObj);
                adViewCls.getMethod("loadAd", adReqObj.getClass()).invoke(adViewObj, adReqObj);
                if (adViewObj instanceof View) {
                    return (View) adViewObj;
                }
            } catch (Throwable ignored) {
                // Standalone lightweight APK fallback below
            }
        }

        // 2. Custom HTML/JS Ad Network Tag (Adsterra, PropellerAds, AdSense, Wortise, etc.)
        if ("custom_script".equalsIgnoreCase(adNetwork) && customAdHtml != null && !customAdHtml.trim().isEmpty()) {
            WebView adWv = new WebView(this);
            adWv.setLayoutParams(new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(54)
            ));
            WebSettings ws = adWv.getSettings();
            ws.setJavaScriptEnabled(true);
            ws.setDomStorageEnabled(true);
            adWv.setBackgroundColor(Color.parseColor("#F8FAFC"));
            String wrapped = "<!doctype html><html><head><meta name='viewport' content='width=device-width,initial-scale=1'><style>html,body{margin:0;padding:0;overflow:hidden;display:flex;align-items:center;justify-content:center;height:54px;background:#F8FAFC;font-family:sans-serif;}</style></head><body>" + customAdHtml + "</body></html>";
            adWv.loadDataWithBaseURL(startUrl, wrapped, "text/html", "UTF-8", null);
            return adWv;
        }

        // 3. Native Lightweight Banner Strip (AdMob Test / Direct Sponsor Banner)
        LinearLayout banner = new LinearLayout(this);
        banner.setOrientation(LinearLayout.HORIZONTAL);
        banner.setGravity(Gravity.CENTER_VERTICAL);
        banner.setPadding(dp(12), dp(7), dp(12), dp(7));
        banner.setBackgroundColor(Color.parseColor("#0F172A"));
        banner.setLayoutParams(new LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            dp(52)
        ));

        TextView badge = new TextView(this);
        badge.setText("AD");
        badge.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        badge.setTypeface(Typeface.DEFAULT_BOLD);
        badge.setTextColor(Color.parseColor("#0F172A"));
        GradientDrawable badgeBg = new GradientDrawable();
        badgeBg.setColor(Color.parseColor("#FACC15"));
        badgeBg.setCornerRadius(dp(4));
        badge.setBackground(badgeBg);
        badge.setPadding(dp(5), dp(2), dp(5), dp(2));
        banner.addView(badge);

        LinearLayout textCol = new LinearLayout(this);
        textCol.setOrientation(LinearLayout.VERTICAL);
        LinearLayout.LayoutParams textLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        textLp.leftMargin = dp(10);
        textLp.rightMargin = dp(8);

        TextView titleTv = new TextView(this);
        titleTv.setSingleLine(true);
        titleTv.setEllipsize(TextUtils.TruncateAt.END);
        titleTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        titleTv.setTypeface(Typeface.DEFAULT_BOLD);
        titleTv.setTextColor(Color.WHITE);
        if ("admob".equalsIgnoreCase(adNetwork)) {
            titleTv.setText(adTestMode ? "Google AdMob · Test Banner Aktif" : sponsorAdTitle);
        } else {
            titleTv.setText(sponsorAdTitle);
        }

        TextView subTv = new TextView(this);
        subTv.setSingleLine(true);
        subTv.setEllipsize(TextUtils.TruncateAt.END);
        subTv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        subTv.setTextColor(Color.parseColor("#94A3B8"));
        subTv.setText("admob".equalsIgnoreCase(adNetwork) ? admobBannerId : sponsorAdSubtext);

        textCol.addView(titleTv);
        textCol.addView(subTv);
        banner.addView(textCol, textLp);

        TextView ctaBtn = new TextView(this);
        ctaBtn.setText(TextUtils.isEmpty(sponsorAdCta) ? "Buka" : sponsorAdCta);
        ctaBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        ctaBtn.setTypeface(Typeface.DEFAULT_BOLD);
        ctaBtn.setTextColor(Color.WHITE);
        GradientDrawable ctaBg = new GradientDrawable();
        ctaBg.setColor(safeColor(primaryColor, Color.parseColor("#2563EB")));
        ctaBg.setCornerRadius(dp(6));
        ctaBtn.setBackground(ctaBg);
        ctaBtn.setPadding(dp(10), dp(5), dp(10), dp(5));
        banner.addView(ctaBtn);

        banner.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                if (!TextUtils.isEmpty(sponsorAdUrl)) {
                    openExternal(Uri.parse(sponsorAdUrl));
                }
            }
        });

        return banner;
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void showInterstitialAdOverlay(final boolean isRewarded) {
        if (rootContainer == null || interstitialOverlay != null) return;

        FrameLayout overlay = new FrameLayout(this);
        overlay.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        overlay.setBackgroundColor(Color.parseColor("#D90F172A"));
        overlay.setClickable(true);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        card.setPadding(dp(22), dp(22), dp(22), dp(22));
        GradientDrawable cardBg = new GradientDrawable();
        cardBg.setColor(Color.WHITE);
        cardBg.setCornerRadius(dp(18));
        card.setBackground(cardBg);

        TextView adTag = new TextView(this);
        adTag.setText(isRewarded ? "IKLAN REWARD" : ("admob".equalsIgnoreCase(adNetwork) ? "ADMOB INTERSTITIAL" : "SPONSOR"));
        adTag.setTextSize(TypedValue.COMPLEX_UNIT_SP, 10);
        adTag.setTypeface(Typeface.DEFAULT_BOLD);
        adTag.setTextColor(safeColor(primaryColor, Color.parseColor("#2563EB")));
        card.addView(adTag);

        if ("custom_script".equalsIgnoreCase(adNetwork) && customAdHtml != null && !customAdHtml.trim().isEmpty()) {
            WebView intWv = new WebView(this);
            intWv.getSettings().setJavaScriptEnabled(true);
            intWv.getSettings().setDomStorageEnabled(true);
            LinearLayout.LayoutParams wvLp = new LinearLayout.LayoutParams(dp(270), dp(220));
            wvLp.topMargin = dp(12);
            wvLp.bottomMargin = dp(12);
            intWv.loadDataWithBaseURL(startUrl, customAdHtml, "text/html", "UTF-8", null);
            card.addView(intWv, wvLp);
        } else {
            Bitmap iconBmp = loadAssetBitmap("icon_512.png");
            if (iconBmp != null) {
                ImageView iv = new ImageView(this);
                iv.setImageBitmap(iconBmp);
                LinearLayout.LayoutParams ivLp = new LinearLayout.LayoutParams(dp(64), dp(64));
                ivLp.topMargin = dp(14);
                card.addView(iv, ivLp);
            }

            TextView head = new TextView(this);
            head.setText("admob".equalsIgnoreCase(adNetwork) && adTestMode
                ? "Google AdMob Interstitial (Test Mode)"
                : sponsorAdTitle);
            head.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
            head.setTypeface(Typeface.DEFAULT_BOLD);
            head.setTextColor(Color.parseColor("#0F172A"));
            head.setGravity(Gravity.CENTER);
            head.setPadding(0, dp(12), 0, dp(6));
            card.addView(head);

            TextView desc = new TextView(this);
            desc.setText("admob".equalsIgnoreCase(adNetwork)
                ? ("Unit ID: " + (isRewarded ? admobRewardedId : admobInterstitialId))
                : sponsorAdSubtext);
            desc.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            desc.setTextColor(Color.parseColor("#475569"));
            desc.setGravity(Gravity.CENTER);
            desc.setPadding(0, 0, 0, dp(16));
            card.addView(desc);

            TextView actionBtn = new TextView(this);
            actionBtn.setText(TextUtils.isEmpty(sponsorAdCta) ? "Kunjungi Sekarang" : sponsorAdCta);
            actionBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
            actionBtn.setTypeface(Typeface.DEFAULT_BOLD);
            actionBtn.setTextColor(Color.WHITE);
            actionBtn.setGravity(Gravity.CENTER);
            GradientDrawable actBg = new GradientDrawable();
            actBg.setColor(safeColor(primaryColor, Color.parseColor("#2563EB")));
            actBg.setCornerRadius(dp(10));
            actionBtn.setBackground(actBg);
            actionBtn.setPadding(dp(20), dp(10), dp(20), dp(10));
            actionBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    if (!TextUtils.isEmpty(sponsorAdUrl)) {
                        openExternal(Uri.parse(sponsorAdUrl));
                    }
                }
            });
            card.addView(actionBtn, new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ));
        }

        final TextView closeBtn = new TextView(this);
        closeBtn.setText("Tutup Iklan");
        closeBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
        closeBtn.setTextColor(Color.parseColor("#64748B"));
        closeBtn.setGravity(Gravity.CENTER);
        closeBtn.setPadding(dp(12), dp(14), dp(12), dp(4));
        closeBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                dismissInterstitialOverlay(isRewarded);
            }
        });
        card.addView(closeBtn);

        FrameLayout.LayoutParams cardLp = new FrameLayout.LayoutParams(
            dp(308),
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER
        );
        overlay.addView(card, cardLp);
        interstitialOverlay = overlay;
        rootContainer.addView(overlay);
    }

    private void dismissInterstitialOverlay(boolean wasRewarded) {
        if (interstitialOverlay == null) return;
        if (interstitialOverlay.getParent() instanceof ViewGroup) {
            ((ViewGroup) interstitialOverlay.getParent()).removeView(interstitialOverlay);
        }
        interstitialOverlay = null;
        if (wasRewarded && webView != null) {
            webView.evaluateJavascript(
                "if(typeof window.onAedAdRewarded==='function'){window.onAedAdRewarded({rewarded:true});}",
                null
            );
        }
    }

    // =========================================================================
    // WINDOW, SPLASH, BOTTOM NAV & WEBVIEW CONFIGURATION
    // =========================================================================

    @SuppressWarnings("deprecation")
    private void configureWindowFlags() {
        Window window = getWindow();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(safeColor(statusBarColor, Color.parseColor("#1E3A8A")));
        }

        if (darkStatusBarIcons && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            View decor = window.getDecorView();
            decor.setSystemUiVisibility(decor.getSystemUiVisibility() | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        }

        if (blockScreenshotsFlagSecure) {
            window.setFlags(
                WindowManager.LayoutParams.FLAG_SECURE,
                WindowManager.LayoutParams.FLAG_SECURE
            );
        }

        if (keepScreenAwake) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        }

        if (fullscreenImmersive) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowInsetsController controller = window.getInsetsController();
                if (controller != null) {
                    controller.hide(WindowInsets.Type.systemBars());
                    controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                    );
                }
            } else {
                window.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                );
            }
        }
    }

    private Bitmap loadAssetBitmap(String fileName) {
        try {
            InputStream is = getAssets().open(fileName);
            Bitmap bmp = BitmapFactory.decodeStream(is);
            is.close();
            return bmp;
        } catch (Exception e) {
            return null;
        }
    }

    private FrameLayout buildSplashOverlay() {
        FrameLayout frame = new FrameLayout(this);
        frame.setLayoutParams(new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        int bgCol = safeColor(splashBgColor, Color.parseColor("#1E3A8A"));
        boolean lightBg = isLightColor(bgCol);
        frame.setBackgroundColor(bgCol);
        frame.setClickable(true);

        Bitmap customSplash = loadAssetBitmap("splash_image.png");
        if ("cover".equalsIgnoreCase(splashImageMode) && customSplash != null) {
            ImageView cover = new ImageView(this);
            cover.setImageBitmap(customSplash);
            cover.setScaleType(ImageView.ScaleType.CENTER_CROP);
            frame.addView(cover, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            ));
            return frame;
        }

        LinearLayout centerBox = new LinearLayout(this);
        centerBox.setOrientation(LinearLayout.VERTICAL);
        centerBox.setGravity(Gravity.CENTER);
        centerBox.setPadding(dp(24), dp(24), dp(24), dp(24));

        if (!"none".equalsIgnoreCase(splashImageMode)) {
            Bitmap logoBmp = customSplash != null ? customSplash : loadAssetBitmap("icon_512.png");
            if (logoBmp != null) {
                ImageView logoView = new ImageView(this);
                logoView.setImageBitmap(logoBmp);
                logoView.setScaleType(ImageView.ScaleType.FIT_CENTER);
                LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(92), dp(92));
                lp.bottomMargin = dp(16);
                centerBox.addView(logoView, lp);
            }
        }

        TextView title = new TextView(this);
        title.setText(appName);
        title.setTextSize(TypedValue.COMPLEX_UNIT_SP, 22);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setTextColor(lightBg ? Color.parseColor("#0F172A") : Color.WHITE);
        title.setGravity(Gravity.CENTER);
        centerBox.addView(title);

        if (splashTagline != null && !splashTagline.isEmpty()) {
            TextView sub = new TextView(this);
            sub.setText(splashTagline);
            sub.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
            sub.setTextColor(lightBg ? Color.parseColor("#475569") : Color.parseColor("#DBEAFE"));
            sub.setGravity(Gravity.CENTER);
            sub.setPadding(0, dp(6), 0, dp(22));
            centerBox.addView(sub);
        }

        ProgressBar spinner = new ProgressBar(this);
        centerBox.addView(spinner, new LinearLayout.LayoutParams(dp(28), dp(28)));

        frame.addView(centerBox, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.WRAP_CONTENT,
            FrameLayout.LayoutParams.WRAP_CONTENT,
            Gravity.CENTER
        ));
        return frame;
    }

    private void dismissSplashOverlay() {
        if (splashOverlay == null) return;
        final FrameLayout target = splashOverlay;
        splashOverlay = null;
        target.animate()
            .alpha(0f)
            .setDuration(220L)
            .withEndAction(new Runnable() {
                @Override
                public void run() {
                    if (target.getParent() instanceof ViewGroup) {
                        ((ViewGroup) target.getParent()).removeView(target);
                    }
                    runPostSplashFlows();
                }
            })
            .start();
    }

    private LinearLayout buildBottomNavBar() {
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setBackgroundColor(Color.WHITE);
        bar.setPadding(dp(4), dp(8), dp(4), dp(8));

        GradientDrawable topBorder = new GradientDrawable();
        topBorder.setColor(Color.WHITE);
        topBorder.setStroke(dp(1), Color.parseColor("#E2E8F0"));
        bar.setBackground(topBorder);

        final int activeCol = safeColor(primaryColor, Color.parseColor("#2563EB"));
        final int inactiveCol = Color.parseColor("#64748B");

        bottomNavLabels.clear();
        for (int i = 0; i < navTabs.size(); i++) {
            final int index = i;
            final NavTab tab = navTabs.get(i);
            TextView btn = new TextView(this);
            btn.setText(tab.label);
            btn.setGravity(Gravity.CENTER);
            btn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            btn.setTypeface(null, i == 0 ? Typeface.BOLD : Typeface.NORMAL);
            btn.setTextColor(i == 0 ? activeCol : inactiveCol);
            btn.setPadding(dp(6), dp(8), dp(6), dp(8));
            btn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    webView.loadUrl(tab.url);
                    for (int j = 0; j < bottomNavLabels.size(); j++) {
                        TextView tv = bottomNavLabels.get(j);
                        tv.setTextColor(j == index ? activeCol : inactiveCol);
                        tv.setTypeface(null, j == index ? Typeface.BOLD : Typeface.NORMAL);
                    }
                }
            });
            bottomNavLabels.add(btn);
            bar.addView(btn, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        }
        return bar;
    }

    @SuppressLint({"SetJavaScriptEnabled", "ClickableViewAccessibility"})
    private void configureWebView(final WebView wv) {
        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            cm.setAcceptThirdPartyCookies(wv, true);
        }

        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setLoadsImagesAutomatically(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(enableZoomControls);
        s.setBuiltInZoomControls(enableZoomControls);
        s.setDisplayZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        }
        if (customUserAgent != null && !customUserAgent.isEmpty()) {
            s.setUserAgentString(customUserAgent);
        }

        if (enableJsBridge) {
            wv.addJavascriptInterface(new AndroidNativeBridge(this), "AndroidBridge");
        }

        // Universal All-File-Type Download Listener
        wv.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(
                String url,
                String userAgent,
                String contentDisposition,
                String mimetype,
                long contentLength
            ) {
                handleUniversalDownload(url, userAgent, contentDisposition, mimetype);
            }
        });

        // Lightweight native Pull-to-Refresh when scrolled to top
        if (pullToRefresh) {
            wv.setOnTouchListener(new View.OnTouchListener() {
                @Override
                public boolean onTouch(View v, MotionEvent event) {
                    if (wv.getScrollY() == 0) {
                        switch (event.getActionMasked()) {
                            case MotionEvent.ACTION_DOWN:
                                pullStartY = event.getY();
                                pullTriggered = false;
                                break;
                            case MotionEvent.ACTION_MOVE:
                                if (pullStartY >= 0f && !pullTriggered) {
                                    float dy = event.getY() - pullStartY;
                                    if (dy > dp(125)) {
                                        pullTriggered = true;
                                        Toast.makeText(MainActivity.this, "Memuat ulang halaman...", Toast.LENGTH_SHORT).show();
                                        wv.reload();
                                    }
                                }
                                break;
                            case MotionEvent.ACTION_UP:
                            case MotionEvent.ACTION_CANCEL:
                                pullStartY = -1f;
                                pullTriggered = false;
                                break;
                        }
                    } else {
                        pullStartY = -1f;
                    }
                    return false;
                }
            });
        }

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                if (enableAdTrackerBlocker && request != null && request.getUrl() != null) {
                    String host = request.getUrl().getHost();
                    if (host != null) {
                        String lower = host.toLowerCase();
                        for (String dom : blockedDomains) {
                            if (lower.equals(dom) || lower.endsWith("." + dom)) {
                                return new WebResourceResponse(
                                    "text/plain",
                                    "utf-8",
                                    new ByteArrayInputStream(new byte[0])
                                );
                            }
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request == null || request.getUrl() == null) return false;
                return handleCustomUri(request.getUrl());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url == null) return false;
                return handleCustomUri(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                dismissSplashOverlay();
                injectScripts(view);

                if (enableAds && enableInterstitialAd && url != null && url.startsWith("http")) {
                    pageLoadCounter++;
                    if (pageLoadCounter > 1 && (pageLoadCounter % interstitialPageThreshold == 0)) {
                        showInterstitialAdOverlay(false);
                    }
                }
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                super.onReceivedError(view, request, error);
                if (enableOfflineFallback && request != null && request.isForMainFrame()) {
                    view.loadUrl("file:///android_asset/offline.html");
                }
            }
        });

        wv.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView view, int newProgress) {
                if (topProgressBar != null) {
                    if (newProgress < 100) {
                        topProgressBar.setVisibility(View.VISIBLE);
                        topProgressBar.setProgress(newProgress);
                    } else {
                        topProgressBar.setVisibility(View.GONE);
                    }
                }
            }

            @Override
            public void onPermissionRequest(PermissionRequest request) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP && request != null) {
                    request.grant(request.getResources());
                }
            }

            @Override
            public void onGeolocationPermissionsShowPrompt(String origin, GeolocationPermissions.Callback callback) {
                if (callback != null) {
                    callback.invoke(origin, permGeolocation, false);
                }
            }

            @Override
            public boolean onShowFileChooser(
                WebView webView,
                ValueCallback<Uri[]> callback,
                FileChooserParams fileChooserParams
            ) {
                if (!enableFileUploadCamera) return false;
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = callback;
                try {
                    Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                    intent.addCategory(Intent.CATEGORY_OPENABLE);
                    intent.setType("*/*");
                    intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                    startActivityForResult(Intent.createChooser(intent, "Pilih Berkas"), FILE_CHOOSER_REQ_CODE);
                    return true;
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
            }
        });
    }

    private boolean handleCustomUri(Uri uri) {
        String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase() : "";
        if ("blob".equals(scheme) || "data".equals(scheme)) {
            handleUniversalDownload(uri.toString(), "", "", "application/octet-stream");
            return true;
        }
        if ("http".equals(scheme) || "https".equals(scheme) || "file".equals(scheme)) {
            String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
            if (enableExternalDeepLinks && (host.contains("wa.me") || host.contains("api.whatsapp.com"))) {
                openExternal(uri);
                return true;
            }
            return false;
        }
        if (enableExternalDeepLinks) {
            if ("intent".equals(scheme)) {
                try {
                    Intent parsed = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME);
                    startActivity(parsed);
                } catch (Exception ignored) {}
                return true;
            }
            openExternal(uri);
            return true;
        }
        return true;
    }

    private void openExternal(Uri uri) {
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            startActivity(intent);
        } catch (Exception e) {
            Toast.makeText(this, "Aplikasi tujuan tidak tersedia.", Toast.LENGTH_SHORT).show();
        }
    }

    private void injectScripts(WebView view) {
        if (view == null) return;
        // Intercept <a download> on blob: or data: links so all client-generated files download cleanly
        if (enableUniversalDownloader) {
            String dlHook = "(function(){if(window.__aedDlHooked)return;window.__aedDlHooked=true;" +
                "document.addEventListener('click',function(e){" +
                "var a=e.target&&e.target.closest?e.target.closest('a[download]'):null;" +
                "if(!a||!a.href)return;" +
                "var h=a.href;var fn=a.getAttribute('download')||'unduhan';" +
                "if(h.indexOf('blob:')===0&&window.AndroidBridge){e.preventDefault();" +
                "fetch(h).then(function(r){return r.blob();}).then(function(b){var fr=new FileReader();fr.onloadend=function(){if(fr.result)window.AndroidBridge.saveBase64File(fr.result,fn,b.type||'application/octet-stream');};fr.readAsDataURL(b);});}" +
                "else if(h.indexOf('data:')===0&&window.AndroidBridge){e.preventDefault();window.AndroidBridge.saveBase64File(h,fn,'application/octet-stream');}" +
                "},true);})();";
            view.evaluateJavascript(dlHook, null);
        }

        if (injectedCss != null && !injectedCss.trim().isEmpty()) {
            String escaped = injectedCss.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ");
            String js = "(function(){var s=document.createElement('style');s.innerHTML=\"" + escaped + "\";document.head.appendChild(s);})();";
            view.evaluateJavascript(js, null);
        }
        if (injectedJs != null && !injectedJs.trim().isEmpty()) {
            view.evaluateJavascript(injectedJs, null);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQ_CODE) {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = data.getClipData().getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) {
                        results[i] = data.getClipData().getItemAt(i).getUri();
                    }
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (interstitialOverlay != null) {
            dismissInterstitialOverlay(false);
        } else if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else if (exitPinCode != null && !exitPinCode.isEmpty()) {
            showPinExitDialog();
        } else if (confirmExitDialog) {
            showStandardExitDialog();
        } else {
            super.onBackPressed();
        }
    }

    private void showStandardExitDialog() {
        new AlertDialog.Builder(this)
            .setTitle("Keluar Aplikasi")
            .setMessage("Tutup " + appName + "?")
            .setPositiveButton("Keluar", new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface dialog, int which) {
                    finish();
                }
            })
            .setNegativeButton("Batal", null)
            .show();
    }

    private void showPinExitDialog() {
        final EditText pinInput = new EditText(this);
        pinInput.setHint("Masukkan PIN Pengawas");
        pinInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        new AlertDialog.Builder(this)
            .setTitle("Kunci Mode Ujian / Kiosk")
            .setMessage("Masukkan kode PIN untuk keluar dari aplikasi.")
            .setView(pinInput)
            .setPositiveButton("Verifikasi", new DialogInterface.OnClickListener() {
                @Override
                public void onClick(DialogInterface dialog, int which) {
                    if (exitPinCode.equals(pinInput.getText().toString().trim())) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                            try {
                                stopLockTask();
                            } catch (Exception ignored) {}
                        }
                        finish();
                    } else {
                        Toast.makeText(MainActivity.this, "Kode PIN salah.", Toast.LENGTH_SHORT).show();
                    }
                }
            })
            .setNegativeButton("Batal", null)
            .show();
    }

    private boolean isOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return true;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network net = cm.getActiveNetwork();
                if (net == null) return false;
                NetworkCapabilities caps = cm.getNetworkCapabilities(net);
                return caps != null && caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
            } else {
                @SuppressWarnings("deprecation")
                android.net.NetworkInfo info = cm.getActiveNetworkInfo();
                return info != null && info.isConnected();
            }
        } catch (Exception e) {
            return true;
        }
    }

    public class AndroidNativeBridge {
        private final Context ctx;

        AndroidNativeBridge(Context ctx) {
            this.ctx = ctx;
        }

        @JavascriptInterface
        public void showToast(final String message) {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    Toast.makeText(ctx, message, Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void vibrate(long durationMs) {
            Vibrator vib = (Vibrator) ctx.getSystemService(Context.VIBRATOR_SERVICE);
            if (vib == null) return;
            long clamped = Math.max(20L, Math.min(1500L, durationMs));
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vib.vibrate(VibrationEffect.createOneShot(clamped, VibrationEffect.DEFAULT_AMPLITUDE));
            } else {
                @SuppressWarnings("deprecation")
                Vibrator legacy = vib;
                legacy.vibrate(clamped);
            }
        }

        @JavascriptInterface
        public void copyToClipboard(String text) {
            ClipboardManager cb = (ClipboardManager) ctx.getSystemService(Context.CLIPBOARD_SERVICE);
            if (cb != null) {
                cb.setPrimaryClip(ClipData.newPlainText("AedStudioClip", text));
            }
        }

        @JavascriptInterface
        public void shareText(String title, String body) {
            Intent send = new Intent(Intent.ACTION_SEND);
            send.putExtra(Intent.EXTRA_TITLE, title);
            send.putExtra(Intent.EXTRA_TEXT, body);
            send.setType("text/plain");
            startActivity(Intent.createChooser(send, title));
        }

        @JavascriptInterface
        public void printPage(final String jobName) {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                        PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (pm != null && webView != null) {
                            String name = (jobName == null || jobName.isEmpty()) ? ("Print_" + appName) : jobName;
                            PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(name);
                            pm.print(name, adapter, new PrintAttributes.Builder().build());
                        }
                    }
                }
            });
        }

        @JavascriptInterface
        public void saveBase64File(String dataUrl, String fileName, String mimeType) {
            saveDataUrlToDownloads(dataUrl, fileName, mimeType);
        }

        @JavascriptInterface
        public void downloadFile(final String url, final String fileName) {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    String disp = (fileName != null && !fileName.isEmpty())
                        ? ("attachment; filename=\"" + fileName + "\"")
                        : "";
                    handleUniversalDownload(url, "", disp, "application/octet-stream");
                }
            });
        }

        @JavascriptInterface
        public void requestAppPermissions() {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        String[] missing = collectMissingRuntimePermissions();
                        if (missing.length > 0) {
                            requestPermissions(missing, RUNTIME_PERM_REQ_CODE);
                        }
                    }
                }
            });
        }

        @JavascriptInterface
        public void showInterstitialAd() {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    if (enableAds) {
                        showInterstitialAdOverlay(false);
                    }
                }
            });
        }

        @JavascriptInterface
        public void showRewardedAd() {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    if (enableAds) {
                        showInterstitialAdOverlay(true);
                    }
                }
            });
        }

        @JavascriptInterface
        public String getDeviceInfo() {
            return "{\"manufacturer\":\"" + Build.MANUFACTURER +
                   "\",\"model\":\"" + Build.MODEL +
                   "\",\"sdkInt\":" + Build.VERSION.SDK_INT +
                   ",\"versionName\":\"" + versionName +
                   "\",\"adsEnabled\":" + enableAds +
                   ",\"universalDownloader\":" + enableUniversalDownloader +
                   ",\"builder\":\"Aed Studio Apk | AEDKACRUT\"}";
        }
    }
}
