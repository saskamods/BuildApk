import JSZip from 'jszip';
import type { ApkProjectConfig, LocalBundleFile } from '../types/apk';
import {
  generateAllMipmapIcons,
  generateSplashPngBytes,
  resolveSplashSource,
} from './iconGenerator';
import { ICON_PRESETS } from '../constants/presets';
import { UNIVERSAL_DOWNLOADER_JS } from './universalDownloaderJs';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, "\\'");
}

function escapeKotlinString(str: string): string {
  return str
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/\r?\n/g, '\\n');
}

function base64ToUint8Array(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateAndroidManifestXml(config: ApkProjectConfig): string {
  const needStorageAndDownloads =
    Boolean(config.enableUniversalDownloader ?? true) ||
    Boolean(config.permissions.storageMedia);

  const perms: string[] = [
    '    <uses-permission android:name="android.permission.INTERNET" />',
    '    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />',
  ];

  if (config.permissions.camera || config.enableFileUploadCamera) {
    perms.push('    <uses-permission android:name="android.permission.CAMERA" />');
  }
  if (config.permissions.microphone) {
    perms.push('    <uses-permission android:name="android.permission.RECORD_AUDIO" />');
    perms.push('    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />');
  }
  if (config.permissions.geolocation) {
    perms.push('    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />');
    perms.push('    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />');
  }
  if (config.permissions.notifications || needStorageAndDownloads) {
    perms.push('    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />');
  }
  if (needStorageAndDownloads) {
    perms.push('    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29" />');
    perms.push('    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />');
    perms.push('    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />');
    perms.push('    <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />');
    perms.push('    <uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />');
  }
  if (config.permissions.biometric) {
    perms.push('    <uses-permission android:name="android.permission.USE_BIOMETRIC" />');
  }
  if (config.permissions.vibrate) {
    perms.push('    <uses-permission android:name="android.permission.VIBRATE" />');
  }
  if (config.permissions.bluetoothPrint) {
    perms.push('    <uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />');
    perms.push('    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />');
    perms.push('    <uses-permission android:name="android.permission.BLUETOOTH_SCAN" />');
  }
  if (config.adsConfig?.enableAds) {
    perms.push('    <uses-permission android:name="com.google.android.gms.permission.AD_ID" />');
  }

  let hostForAppLinks = '';
  if (config.sourceMode === 'url') {
    try {
      const parsed = new URL(config.targetUrl);
      if (parsed.protocol === 'https:') {
        hostForAppLinks = parsed.hostname;
      }
    } catch {
      hostForAppLinks = '';
    }
  }

  const orientationAttr =
    config.orientation === 'portrait'
      ? 'android:screenOrientation="portrait"'
      : config.orientation === 'landscape'
        ? 'android:screenOrientation="landscape"'
        : 'android:screenOrientation="unspecified"';

  const deepLinkFilter = hostForAppLinks
    ? `
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" android:host="${escapeXml(hostForAppLinks)}" />
            </intent-filter>`
    : '';

  const admobMetaData =
    config.adsConfig?.enableAds && config.adsConfig.adNetwork === 'admob'
      ? `
        <meta-data
            android:name="com.google.android.gms.ads.APPLICATION_ID"
            android:value="${escapeXml((config.adsConfig.admobAppId || '').trim() || 'ca-app-pub-3940256099942544~3347511713')}" />
`
      : '';

  return `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

${perms.join('\n')}

    <queries>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <data android:scheme="https" />
        </intent>
        <package android:name="com.whatsapp" />
        <package android:name="com.whatsapp.w4b" />
    </queries>

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:requestLegacyExternalStorage="${needStorageAndDownloads ? 'true' : 'false'}"
        android:usesCleartextTraffic="${config.allowCleartextHttp ? 'true' : 'false'}"
        android:networkSecurityConfig="@xml/network_security_config"
        android:theme="@style/Theme.AedStudioApk">
${admobMetaData}
        <activity
            android:name=".MainActivity"
            android:exported="true"
            ${orientationAttr}
            android:configChanges="orientation|screenSize|keyboardHidden|uiMode">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>${deepLinkFilter}
        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>
    </application>

</manifest>
`;
}

export function generateAppBuildGradleKts(config: ApkProjectConfig): string {
  const hasKeystore = Boolean(config.generatedKeystore);
  const ksAlias = config.generatedKeystore?.alias || config.keystoreInfo.alias || 'aedkacrut-key';
  const ksPass = config.generatedKeystore?.storePassword || config.keystoreInfo.storePassword || 'AedKacrut2026!';
  const useAdMob = Boolean(config.adsConfig?.enableAds && config.adsConfig.adNetwork === 'admob');

  const signingBlock = hasKeystore
    ? `
    signingConfigs {
        create("release") {
            storeFile = file("keystores/release-key.p12")
            storeType = "PKCS12"
            storePassword = System.getenv("KEYSTORE_PASSWORD") ?: "${escapeKotlinString(ksPass)}"
            keyAlias = System.getenv("KEY_ALIAS") ?: "${escapeKotlinString(ksAlias)}"
            keyPassword = System.getenv("KEY_PASSWORD") ?: "${escapeKotlinString(ksPass)}"
            enableV1Signing = true
            enableV2Signing = true
            enableV3Signing = true
        }
    }`
    : '';

  const releaseSigningRef = hasKeystore
    ? 'signingConfig = signingConfigs.getByName("release")'
    : '// Gunakan menu Keystore di Aed Studio Apk untuk menyertakan tanda tangan rilis otomatis';

  const admobDependency = useAdMob
    ? '\n    implementation("com.google.android.gms:play-services-ads:23.3.0")'
    : '';

  return `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${config.packageId}"
    compileSdk = ${config.targetSdk}

    defaultConfig {
        applicationId = "${config.packageId}"
        minSdk = ${config.minSdk}
        targetSdk = ${config.targetSdk}
        versionCode = ${config.versionCode}
        versionName = "${escapeKotlinString(config.versionName)}"
    }
${signingBlock}
    buildTypes {
        release {
            isMinifyEnabled = ${config.enableR8Minify ? 'true' : 'false'}
            isShrinkResources = ${config.enableR8Minify ? 'true' : 'false'}
            ${releaseSigningRef}
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            applicationIdSuffix = ".debug"
            versionNameSuffix = "-debug"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
    implementation("androidx.browser:browser:1.8.0")
    implementation("androidx.activity:activity-ktx:1.9.3")${admobDependency}
}
`;
}

export function generateMainActivityKt(config: ApkProjectConfig): string {
  const startUrl =
    config.sourceMode === 'bundle'
      ? 'file:///android_asset/www/index.html'
      : config.targetUrl || 'https://aedkacrut.pages.dev/';

  const hasSplashDrawable = Boolean(
    config.splashCustomDataUrl ||
      (typeof config.splashPresetIndex === 'number' && config.splashPresetIndex >= 0)
  );
  const splashResRef = hasSplashDrawable
    ? 'R.drawable.splash_image'
    : 'R.mipmap.ic_launcher';

  const navItemsKotlin = config.bottomNavItems
    .slice(0, 5)
    .map(
      (item, idx) =>
        `        BottomTab(${idx + 1}, "${escapeKotlinString(item.label)}", "${escapeKotlinString(item.url)}")`
    )
    .join(',\n');

  const splashKotlinBody =
    config.splashImageMode === 'cover' && hasSplashDrawable
      ? `
            val bgCover = ImageView(context).apply {
                setImageResource(${splashResRef})
                scaleType = ImageView.ScaleType.CENTER_CROP
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
            }
            addView(bgCover)`
      : `
            val box = LinearLayout(context).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
            }
            ${
              config.splashImageMode !== 'none'
                ? `val splashLogo = ImageView(context).apply {
                setImageResource(${splashResRef})
                scaleType = ImageView.ScaleType.FIT_CENTER
                val px = (96 * resources.displayMetrics.density).toInt()
                layoutParams = LinearLayout.LayoutParams(px, px).apply {
                    bottomMargin = (18 * resources.displayMetrics.density).toInt()
                }
            }
            box.addView(splashLogo)`
                : ''
            }
            val titleView = TextView(context).apply {
                text = "${escapeKotlinString(config.appName)}"
                textSize = 22f
                setTextColor(Color.WHITE)
                gravity = Gravity.CENTER
            }
            val subView = TextView(context).apply {
                text = "${escapeKotlinString(config.splashTagline)}"
                textSize = 13f
                setTextColor(Color.parseColor("#CBD5E1"))
                gravity = Gravity.CENTER
                setPadding(0, 12, 0, 28)
            }
            val spinner = ProgressBar(context)
            box.addView(titleView)
            box.addView(subView)
            box.addView(spinner)
            addView(
                box,
                FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    Gravity.CENTER
                )
            )`;

  const ads = config.adsConfig;
  const useAdMob = Boolean(ads?.enableAds && ads.adNetwork === 'admob');
  const effectiveBannerUnitId = ads?.adTestMode
    ? 'ca-app-pub-3940256099942544/6300978111'
    : (ads?.admobBannerId || 'ca-app-pub-3940256099942544/6300978111');
  const effectiveInterstitialUnitId = ads?.adTestMode
    ? 'ca-app-pub-3940256099942544/1033173712'
    : (ads?.admobInterstitialId || 'ca-app-pub-3940256099942544/1033173712');

  const admobImports = useAdMob
    ? `import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.MobileAds
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
`
    : '';

  const admobFields = useAdMob
    ? `    private var mInterstitialAd: InterstitialAd? = null
    private var pageLoadCount = 0
`
    : '';

  const admobInitAndBannerTop =
    useAdMob && ads.enableBannerAd && ads.bannerPosition === 'top'
      ? `        MobileAds.initialize(this) {}
        loadAdMobInterstitial()
        val adViewTop = AdView(this).apply {
            setAdSize(AdSize.BANNER)
            adUnitId = "${escapeKotlinString(effectiveBannerUnitId)}"
            loadAd(AdRequest.Builder().build())
        }
        verticalColumn.addView(adViewTop)
`
      : useAdMob
        ? `        MobileAds.initialize(this) {}
        loadAdMobInterstitial()
`
        : '';

  const admobBannerBottom =
    useAdMob && ads.enableBannerAd && ads.bannerPosition !== 'top'
      ? `        val adViewBottom = AdView(this).apply {
            setAdSize(AdSize.BANNER)
            adUnitId = "${escapeKotlinString(effectiveBannerUnitId)}"
            loadAd(AdRequest.Builder().build())
        }
        verticalColumn.addView(adViewBottom)
`
      : '';

  const admobHelperMethods = useAdMob
    ? `
    private fun loadAdMobInterstitial() {
        if (!${Boolean(ads.enableInterstitialAd)}) return
        InterstitialAd.load(
            this,
            "${escapeKotlinString(effectiveInterstitialUnitId)}",
            AdRequest.Builder().build(),
            object : InterstitialAdLoadCallback() {
                override fun onAdLoaded(ad: InterstitialAd) {
                    mInterstitialAd = ad
                }
            }
        )
    }

    private fun maybeShowInterstitialOnNavigation() {
        if (!${Boolean(ads.enableInterstitialAd)}) return
        pageLoadCount += 1
        if (pageLoadCount > 1 && pageLoadCount % ${Math.max(2, ads.interstitialPageThreshold || 4)} == 1) {
            mInterstitialAd?.show(this)
            mInterstitialAd = null
            loadAdMobInterstitial()
        }
    }
`
    : `
    private fun maybeShowInterstitialOnNavigation() {}
`;

  return `// Dibuat dengan Aed Studio Apk · https://aedkacrut.pages.dev/
package ${config.packageId}

import android.Manifest
import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.ClipData
import android.content.ClipboardManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.os.VibrationEffect
import android.os.Vibrator
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.view.Gravity
import android.view.Menu
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.DownloadListener
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.MimeTypeMap
import android.webkit.PermissionRequest
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.google.android.material.bottomnavigation.BottomNavigationView
${admobImports}import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileOutputStream

class MainActivity : AppCompatActivity() {

    data class BottomTab(val id: Int, val label: String, val url: String)

    private lateinit var webView: WebView
    private var swipeRefresh: SwipeRefreshLayout? = null
    private var splashOverlay: FrameLayout? = null
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
${admobFields}
    private val startUrl = "${escapeKotlinString(startUrl)}"
    private val engineMode = "${config.engine}"
    private val enablePullToRefresh = ${config.pullToRefresh}
    private val enableBottomNav = ${config.enableBottomNav}
    private val enableJsBridge = ${config.enableJsBridge}
    private val enableExternalDeepLinks = ${config.enableExternalDeepLinks}
    private val enableAdBlocker = ${config.enableAdTrackerBlocker}
    private val enableOfflineFallback = ${config.enableOfflineFallback}
    private val enableUniversalDownloader = ${Boolean(config.enableUniversalDownloader ?? true)}
    private val promptPermissionsOnFirstLaunch = ${Boolean(config.promptPermissionsOnFirstLaunch ?? true)}
    private val showPermissionRationaleDialog = ${Boolean(config.showPermissionRationaleDialog ?? true)}
    private val permissionDialogTitle = "${escapeKotlinString(config.permissionDialogTitle || 'Izin Penyimpanan & Perangkat')}"
    private val permissionDialogMessage = "${escapeKotlinString(config.permissionDialogMessage || 'Izinkan akses penyimpanan dan notifikasi agar aplikasi dapat mengunduh semua jenis file.')}"
    private val confirmExitDialog = ${config.confirmExitDialog}
    private val exitPinCode = "${escapeKotlinString(config.exitPinCode.trim())}"
    private val customUserAgent = "${escapeKotlinString(config.customUserAgent.trim())}"
    private val injectedCss = "${escapeKotlinString(config.injectedCss)}"
    private val injectedJs = "${escapeKotlinString(config.injectedJs)}"

    private val blockedTrackerDomains = setOf(
        "doubleclick.net",
        "googlesyndication.com",
        "adservice.google.com",
        "connect.facebook.net",
        "analytics.tiktok.com"
    )

    private val bottomTabs = listOf(
${navItemsKotlin}
    )

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback
        filePathCallback = null
        if (result.resultCode == RESULT_OK) {
            val dataUri = result.data?.data
            val clipData = result.data?.clipData
            val uris = mutableListOf<Uri>()
            if (dataUri != null) {
                uris.add(dataUri)
            } else if (clipData != null) {
                for (i in 0 until clipData.itemCount) {
                    uris.add(clipData.getItemAt(i).uri)
                }
            }
            callback?.onReceiveValue(uris.toTypedArray())
        } else {
            callback?.onReceiveValue(null)
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        configureWindowFlags()

        if (engineMode == "twa" && startUrl.startsWith("http")) {
            launchTrustedWebActivity(startUrl)
            return
        }

        val rootContainer = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.WHITE)
        }

        val verticalColumn = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }

${admobInitAndBannerTop}        webView = WebView(this)
        configureWebView(webView)

        val contentLayoutParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            0,
            1f
        )

        if (enablePullToRefresh) {
            val refreshLayout = SwipeRefreshLayout(this).apply {
                setColorSchemeColors(Color.parseColor("${config.primaryColor}"))
                setOnRefreshListener { webView.reload() }
                addView(
                    webView,
                    ViewGroup.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                    )
                )
            }
            swipeRefresh = refreshLayout
            verticalColumn.addView(refreshLayout, contentLayoutParams)
        } else {
            verticalColumn.addView(webView, contentLayoutParams)
        }

${admobBannerBottom}        if (enableBottomNav && bottomTabs.isNotEmpty()) {
            val bottomNav = BottomNavigationView(this).apply {
                setBackgroundColor(Color.WHITE)
                bottomTabs.forEachIndexed { index, tab ->
                    menu.add(Menu.NONE, tab.id, index, tab.label)
                }
                setOnItemSelectedListener { item ->
                    val matched = bottomTabs.find { it.id == item.itemId }
                    if (matched != null) {
                        webView.loadUrl(matched.url)
                        true
                    } else {
                        false
                    }
                }
            }
            verticalColumn.addView(
                bottomNav,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
            )
        }

        rootContainer.addView(verticalColumn)

        if (${config.enableSplashScreen}) {
            val splash = buildSplashOverlay()
            splashOverlay = splash
            rootContainer.addView(splash)
            Handler(Looper.getMainLooper()).postDelayed({
                dismissSplashOverlay()
            }, ${Math.max(400, config.splashDelayMs)}L)
        } else {
            requestFirstLaunchPermissionsIfNeeded()
        }

        setContentView(rootContainer)

        if (${config.kioskScreenPinning} || engineMode == "kiosk") {
            try {
                startLockTask()
            } catch (_: Exception) {}
        }

        val initialIntentUrl = intent?.dataString
        if (!initialIntentUrl.isNullOrBlank() && initialIntentUrl.startsWith("http")) {
            webView.loadUrl(initialIntentUrl)
        } else if (enableOfflineFallback && !startUrl.startsWith("file://") && !isOnline()) {
            webView.loadUrl("file:///android_asset/offline.html")
        } else {
            webView.loadUrl(startUrl)
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else if (exitPinCode.isNotEmpty()) {
                    promptPinExit()
                } else if (confirmExitDialog) {
                    promptStandardExit()
                } else {
                    finish()
                }
            }
        })
    }

    private fun collectMissingRuntimePermissions(): Array<String> {
        val needed = mutableListOf<String>()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS)
            if (enableUniversalDownloader || ${config.permissions.storageMedia}) {
                needed.add(Manifest.permission.READ_MEDIA_IMAGES)
                needed.add(Manifest.permission.READ_MEDIA_VIDEO)
                needed.add(Manifest.permission.READ_MEDIA_AUDIO)
            }
        } else {
            if (enableUniversalDownloader || ${config.permissions.storageMedia}) {
                needed.add(Manifest.permission.READ_EXTERNAL_STORAGE)
                if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.Q) {
                    needed.add(Manifest.permission.WRITE_EXTERNAL_STORAGE)
                }
            }
        }
        if (${config.permissions.camera || config.enableFileUploadCamera}) {
            needed.add(Manifest.permission.CAMERA)
        }
        if (${config.permissions.microphone}) {
            needed.add(Manifest.permission.RECORD_AUDIO)
        }
        if (${config.permissions.geolocation}) {
            needed.add(Manifest.permission.ACCESS_FINE_LOCATION)
        }
        return needed.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }.distinct().toTypedArray()
    }

    private fun requestFirstLaunchPermissionsIfNeeded() {
        if (!promptPermissionsOnFirstLaunch) return
        val prefs = getSharedPreferences("aed_studio_prefs", Context.MODE_PRIVATE)
        val alreadyPrompted = prefs.getBoolean("first_launch_prompted", false)
        val missing = collectMissingRuntimePermissions()
        if (alreadyPrompted || missing.isEmpty()) {
            prefs.edit().putBoolean("first_launch_prompted", true).apply()
            return
        }
        prefs.edit().putBoolean("first_launch_prompted", true).apply()
        if (showPermissionRationaleDialog) {
            AlertDialog.Builder(this)
                .setTitle(permissionDialogTitle)
                .setMessage(permissionDialogMessage)
                .setCancelable(false)
                .setPositiveButton("Izinkan Sekarang") { _, _ ->
                    ActivityCompat.requestPermissions(this, missing, 2042)
                }
                .setNegativeButton("Nanti", null)
                .show()
        } else {
            ActivityCompat.requestPermissions(this, missing, 2042)
        }
    }

    private fun configureWindowFlags() {
        window.statusBarColor = Color.parseColor("${config.statusBarColor}")
        WindowCompat.getInsetsController(window, window.decorView).isAppearanceLightStatusBars =
            ${config.darkStatusBarIcons}

        if (${config.blockScreenshotsFlagSecure}) {
            window.setFlags(
                WindowManager.LayoutParams.FLAG_SECURE,
                WindowManager.LayoutParams.FLAG_SECURE
            )
        }

        if (${config.keepScreenAwake}) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }

        if (${config.fullscreenImmersive}) {
            val insetsController = WindowCompat.getInsetsController(window, window.decorView)
            insetsController.systemBarsBehavior =
                WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            insetsController.hide(WindowInsetsCompat.Type.systemBars())
        }
    }

    private fun buildSplashOverlay(): FrameLayout {
        return FrameLayout(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(Color.parseColor("${config.splashBgColor}"))
            ${splashKotlinBody}
        }
    }

    private fun dismissSplashOverlay() {
        val overlay = splashOverlay
        if (overlay == null) {
            requestFirstLaunchPermissionsIfNeeded()
            return
        }
        overlay.animate()
            .alpha(0f)
            .setDuration(220L)
            .withEndAction {
                (overlay.parent as? ViewGroup)?.removeView(overlay)
                splashOverlay = null
                requestFirstLaunchPermissionsIfNeeded()
            }
            .start()
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView(wv: WebView) {
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(wv, true)

        wv.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = true
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            loadsImagesAutomatically = true
            mixedContentMode = WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE
            setSupportZoom(${config.enableZoomControls})
            builtInZoomControls = ${config.enableZoomControls}
            displayZoomControls = false
            cacheMode = WebSettings.LOAD_DEFAULT
            if (customUserAgent.isNotEmpty()) {
                userAgentString = customUserAgent
            }
        }

        if (enableJsBridge || enableUniversalDownloader) {
            wv.addJavascriptInterface(AndroidNativeBridge(this), "AndroidBridge")
        }

        if (enableUniversalDownloader) {
            wv.setDownloadListener(DownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
                handleUniversalDownload(url, userAgent, contentDisposition, mimetype)
            })
        }

        wv.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView?,
                request: WebResourceRequest?
            ): WebResourceResponse? {
                if (enableAdBlocker && request != null) {
                    val host = request.url.host?.lowercase() ?: ""
                    if (blockedTrackerDomains.any { host == it || host.endsWith(".\$it") }) {
                        return WebResourceResponse(
                            "text/plain",
                            "utf-8",
                            ByteArrayInputStream(ByteArray(0))
                        )
                    }
                }
                return super.shouldInterceptRequest(view, request)
            }

            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: return false

                if (scheme == "blob" || scheme == "data") {
                    if (enableUniversalDownloader) {
                        handleUniversalDownload(uri.toString(), view?.settings?.userAgentString, null, null)
                    }
                    return true
                }

                if (scheme == "http" || scheme == "https" || scheme == "file") {
                    val host = uri.host?.lowercase() ?: ""
                    if (enableExternalDeepLinks && (host.contains("wa.me") || host.contains("api.whatsapp.com"))) {
                        openExternalUri(uri)
                        return true
                    }
                    return false
                }

                if (enableExternalDeepLinks) {
                    if (scheme == "intent") {
                        try {
                            val parsedIntent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME)
                            startActivity(parsedIntent)
                        } catch (_: Exception) {}
                        return true
                    }
                    openExternalUri(uri)
                    return true
                }
                return true
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                swipeRefresh?.isRefreshing = false
                dismissSplashOverlay()
                injectCustomScripts(view)
                maybeShowInterstitialOnNavigation()
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                if (enableOfflineFallback && request?.isForMainFrame == true) {
                    view?.loadUrl("file:///android_asset/offline.html")
                }
            }
        }

        wv.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest?) {
                request?.grant(request.resources)
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
            ) {
                callback?.invoke(origin, ${config.permissions.geolocation}, false)
            }

            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                if (!${config.enableFileUploadCamera}) return false
                this@MainActivity.filePathCallback?.onReceiveValue(null)
                this@MainActivity.filePathCallback = filePathCallback
                return try {
                    val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "*/*"
                    }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (_: Exception) {
                    this@MainActivity.filePathCallback = null
                    false
                }
            }
        }
    }

    private fun resolveDownloadMime(rawMime: String?, fileName: String?): String {
        val clean = rawMime?.split(";")?.firstOrNull()?.trim()?.lowercase()
        if (!clean.isNullOrBlank() && clean != "*/*" && clean != "application/octet-stream") {
            return clean
        }
        val ext = fileName?.substringAfterLast('.', "")?.lowercase().orEmpty()
        if (ext.isNotBlank()) {
            val guessed = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext)
            if (!guessed.isNullOrBlank()) return guessed
        }
        return "application/octet-stream"
    }

    private fun sanitizeDownloadFileName(rawName: String?, mimeType: String): String {
        var cleaned = (rawName ?: "")
            .trim()
            .replace(Regex("[\\\\\\\\/:*?\\"<>|\\\\r\\\\n\\\\t]+"), "_")
            .trimStart('.')
            .trim()
        if (cleaned.isBlank() || cleaned.equals("downloadfile.bin", true) || cleaned.equals("downloadfile", true)) {
            val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mimeType)
            cleaned = if (!ext.isNullOrBlank()) "berkas_\${System.currentTimeMillis()}.\$ext" else "berkas_\${System.currentTimeMillis()}.bin"
        } else if (!cleaned.contains(".")) {
            val ext = MimeTypeMap.getSingleton().getExtensionFromMimeType(mimeType)
            if (!ext.isNullOrBlank()) cleaned = "\$cleaned.\$ext"
        }
        return cleaned.take(120)
    }

    private fun handleUniversalDownload(
        url: String?,
        userAgent: String?,
        contentDisposition: String?,
        mimeType: String?
    ) {
        if (url.isNullOrBlank()) return
        val rawMime = mimeType?.split(";")?.firstOrNull()?.trim()
        val guessed = URLUtil.guessFileName(url, contentDisposition, if (rawMime == "*/*") null else rawMime)
        val resolvedMime = resolveDownloadMime(mimeType, guessed)
        val fileName = sanitizeDownloadFileName(guessed, resolvedMime)

        if (url.startsWith("data:")) {
            saveDataUriDownload(url, fileName, resolvedMime)
            return
        }
        if (url.startsWith("blob:")) {
            val safeUrl = url.replace("\\\\", "\\\\\\\\").replace("'", "\\\\'")
            val safeName = fileName.replace("\\\\", "\\\\\\\\").replace("'", "\\\\'")
            val safeMime = resolvedMime.replace("\\\\", "\\\\\\\\").replace("'", "\\\\'")
            webView.evaluateJavascript(
                "(function(){fetch('\$safeUrl').then(function(r){return r.blob();}).then(function(b){var fr=new FileReader();fr.onloadend=function(){if(window.AndroidBridge&&fr.result){window.AndroidBridge.saveBase64File(String(fr.result),'\$safeName',b.type||'\$safeMime');}};fr.readAsDataURL(b);}).catch(function(){});})();",
                null
            )
            return
        }
        try {
            val req = DownloadManager.Request(Uri.parse(url)).apply {
                setMimeType(resolvedMime)
                val cookies = CookieManager.getInstance().getCookie(url)
                if (!cookies.isNullOrBlank()) addRequestHeader("Cookie", cookies)
                if (!userAgent.isNullOrBlank()) addRequestHeader("User-Agent", userAgent)
                webView.url?.let { if (it.startsWith("http")) addRequestHeader("Referer", it) }
                setTitle(fileName)
                setDescription("Mengunduh file...")
                setAllowedOverMetered(true)
                setAllowedOverRoaming(true)
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                try {
                    setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
                } catch (_: Exception) {
                    setDestinationInExternalFilesDir(this@MainActivity, Environment.DIRECTORY_DOWNLOADS, fileName)
                }
            }
            val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            dm.enqueue(req)
            Toast.makeText(this, "Mengunduh: \$fileName", Toast.LENGTH_SHORT).show()
        } catch (_: Exception) {
            openExternalUri(Uri.parse(url))
        }
    }

    private fun saveDataUriDownload(dataUri: String, suggestedName: String, fallbackMime: String = "application/octet-stream") {
        Thread {
            try {
                val comma = dataUri.indexOf(',')
                if (comma < 0) return@Thread
                val meta = dataUri.substring(5, comma)
                val payload = dataUri.substring(comma + 1)
                val parsedMime = meta.split(";").firstOrNull()?.trim()?.takeIf { it.isNotBlank() } ?: fallbackMime
                val bytes = if (meta.contains(";base64", ignoreCase = true)) {
                    Base64.decode(payload, Base64.DEFAULT)
                } else {
                    Uri.decode(payload).toByteArray(Charsets.UTF_8)
                }
                val finalName = sanitizeDownloadFileName(suggestedName, parsedMime)

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Downloads.DISPLAY_NAME, finalName)
                        put(MediaStore.Downloads.MIME_TYPE, parsedMime)
                        put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    }
                    val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values) ?: throw IllegalStateException("MediaStore insert gagal")
                    contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                } else {
                    val dir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                    if (!dir.exists()) dir.mkdirs()
                    FileOutputStream(File(dir, finalName)).use { it.write(bytes) }
                }
                runOnUiThread {
                    Toast.makeText(this, "Tersimpan di Download: \$finalName", Toast.LENGTH_LONG).show()
                }
            } catch (_: Exception) {
                runOnUiThread {
                    Toast.makeText(this, "Gagal menyimpan file unduhan.", Toast.LENGTH_SHORT).show()
                }
            }
        }.start()
    }
${admobHelperMethods}
    private fun injectCustomScripts(view: WebView?) {
        if (view == null) return
        if (enableUniversalDownloader) {
            val blobHookJs = ${JSON.stringify(UNIVERSAL_DOWNLOADER_JS).replace(/\$/g, '\\$')}
            view.evaluateJavascript(blobHookJs, null)
        }
        if (injectedCss.isNotBlank()) {
            val cssJs = """
                (function() {
                    var style = document.createElement('style');
                    style.innerHTML = "$injectedCss";
                    document.head.appendChild(style);
                })();
            """.trimIndent()
            view.evaluateJavascript(cssJs, null)
        }
        if (injectedJs.isNotBlank()) {
            view.evaluateJavascript(injectedJs, null)
        }
    }

    private fun launchTrustedWebActivity(url: String) {
        val customTabsIntent = CustomTabsIntent.Builder()
            .setShowTitle(false)
            .build()
        customTabsIntent.launchUrl(this, Uri.parse(url))
        finish()
    }

    private fun openExternalUri(uri: Uri) {
        try {
            val externalIntent = Intent(Intent.ACTION_VIEW, uri)
            startActivity(externalIntent)
        } catch (_: Exception) {
            Toast.makeText(this, "Aplikasi tujuan tidak ditemukan di perangkat.", Toast.LENGTH_SHORT).show()
        }
    }

    private fun isOnline(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val net = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(net) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun promptStandardExit() {
        AlertDialog.Builder(this)
            .setTitle("Keluar Aplikasi")
            .setMessage("Apakah Anda yakin ingin menutup ${escapeKotlinString(config.appName)}?")
            .setPositiveButton("Keluar") { _, _ -> finish() }
            .setNegativeButton("Batal", null)
            .show()
    }

    private fun promptPinExit() {
        val input = EditText(this).apply {
            hint = "Masukkan PIN Pengawas"
        }
        AlertDialog.Builder(this)
            .setTitle("Kunci Mode Ujian / Kiosk")
            .setMessage("Masukkan kode PIN untuk membuka kunci dan keluar dari aplikasi.")
            .setView(input)
            .setPositiveButton("Verifikasi") { _, _ ->
                if (input.text.toString().trim() == exitPinCode) {
                    try {
                        stopLockTask()
                    } catch (_: Exception) {}
                    finish()
                } else {
                    Toast.makeText(this, "Kode PIN tidak sesuai.", Toast.LENGTH_SHORT).show()
                }
            }
            .setNegativeButton("Batal", null)
            .show()
    }

    inner class AndroidNativeBridge(private val context: Context) {
        @JavascriptInterface
        fun showToast(message: String) {
            Handler(Looper.getMainLooper()).post {
                Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
            }
        }

        @JavascriptInterface
        fun saveBase64File(dataUri: String, fileName: String, mimeType: String) {
            Handler(Looper.getMainLooper()).post {
                saveDataUriDownload(dataUri, fileName.ifBlank { "unduhan_file" })
            }
        }

        @JavascriptInterface
        fun downloadFile(url: String, fileName: String) {
            Handler(Looper.getMainLooper()).post {
                handleUniversalDownload(url, webView.settings.userAgentString, "attachment; filename=\\"\$fileName\\"", "*/*")
            }
        }

        @JavascriptInterface
        fun requestAppPermissions() {
            Handler(Looper.getMainLooper()).post {
                val missing = collectMissingRuntimePermissions()
                if (missing.isNotEmpty()) {
                    ActivityCompat.requestPermissions(this@MainActivity, missing, 2042)
                } else {
                    Toast.makeText(context, "Semua izin aplikasi telah aktif.", Toast.LENGTH_SHORT).show()
                }
            }
        }

        @JavascriptInterface
        fun vibrate(durationMs: Long) {
            val vibrator = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator ?: return
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createOneShot(durationMs.coerceIn(20L, 1500L), VibrationEffect.DEFAULT_AMPLITUDE))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(durationMs.coerceIn(20L, 1500L))
            }
        }

        @JavascriptInterface
        fun copyToClipboard(text: String) {
            val clipboard = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
            clipboard.setPrimaryClip(ClipData.newPlainText("AedStudioClip", text))
        }

        @JavascriptInterface
        fun shareText(title: String, body: String) {
            val sendIntent = Intent(Intent.ACTION_SEND).apply {
                putExtra(Intent.EXTRA_TITLE, title)
                putExtra(Intent.EXTRA_TEXT, body)
                type = "text/plain"
            }
            startActivity(Intent.createChooser(sendIntent, title))
        }

        @JavascriptInterface
        fun printPage(jobName: String) {
            Handler(Looper.getMainLooper()).post {
                val printManager = getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return@post
                val adapter = webView.createPrintDocumentAdapter(jobName.ifBlank { "Struk_${escapeKotlinString(config.appName)}" })
                printManager.print(jobName, adapter, PrintAttributes.Builder().build())
            }
        }

        @JavascriptInterface
        fun getDeviceInfo(): String {
            return "{\\"manufacturer\\":\\"\${Build.MANUFACTURER}\\",\\"model\\":\\"\${Build.MODEL}\\",\\"sdkInt\\":\${Build.VERSION.SDK_INT},\\"versionName\\":\\"${escapeKotlinString(config.versionName)}\\",\\"builder\\":\\"Aed Studio Apk - aedkacrut\\"}"
        }
    }
}
`;
}

export function generateAdaptiveIconXml(): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@drawable/ic_launcher_foreground" />
</adaptive-icon>
`;
}

export function generateGradleProperties(config: ApkProjectConfig): string {
  return `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
android.defaults.buildfeatures.buildconfig=false
android.suppressUnsupportedCompileSdk=${config.targetSdk}
`;
}

export function generateGithubWorkflowYml(config: ApkProjectConfig): string {
  const safeSlug =
    config.appName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'aedkacrut-app';

  return `name: Aed Studio Apk — Cloud Build APK & AAB

on:
  push:
    branches: [ "main", "master" ]
  workflow_dispatch:

jobs:
  build-android:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout Source Code
        uses: actions/checkout@v4

      - name: Setup JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Android SDK & Build Tools
        uses: android-actions/setup-android@v3

      - name: Setup Gradle 8.10.2
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.10.2'

      - name: Build Debug & Signed Release APK + Play Store AAB
        run: gradle assembleDebug assembleRelease bundleRelease --no-daemon

      - name: Verify APK Alignment & Signatures (v1 + v2 + v3)
        run: |
          BUILD_TOOLS_DIR=$(ls -d "$ANDROID_SDK_ROOT"/build-tools/* | sort -V | tail -n 1)
          for apk in app/build/outputs/apk/release/*.apk; do
            echo "=== Verifying $apk ==="
            "$BUILD_TOOLS_DIR/zipalign" -c -v 4 "$apk"
            "$BUILD_TOOLS_DIR/apksigner" verify --verbose --print-certs "$apk"
            sha256sum "$apk"
          done

      - name: Upload Ready-to-Install APK Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: ${safeSlug}-v${config.versionName}-aedstudio-apk
          path: |
            app/build/outputs/apk/debug/*.apk
            app/build/outputs/apk/release/*.apk
            app/build/outputs/bundle/release/*.aab
`;
}

export function generateOfflineHtml(config: ApkProjectConfig): string {
  const retryUrl =
    config.sourceMode === 'bundle'
      ? 'file:///android_asset/www/index.html'
      : config.targetUrl || 'https://aedkacrut.pages.dev/';

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(config.offlineTitle)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #F8FAFF;
      color: #0F172A;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }
    .panel {
      max-width: 380px;
      width: 100%;
      background: #FFFFFF;
      border: 1px solid #DBEAFE;
      border-radius: 18px;
      padding: 32px 24px;
      text-align: center;
    }
    .badge {
      width: 52px;
      height: 52px;
      border-radius: 14px;
      background: ${config.primaryColor}15;
      color: ${config.primaryColor};
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 20px;
      margin-bottom: 16px;
    }
    h1 { font-size: 19px; font-weight: 700; margin-bottom: 8px; }
    p { font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }
    button {
      width: 100%;
      border: none;
      border-radius: 10px;
      padding: 12px 18px;
      font-size: 14px;
      font-weight: 600;
      background: ${config.primaryColor};
      color: #FFFFFF;
      cursor: pointer;
    }
    .credit {
      margin-top: 18px;
      font-size: 11px;
      color: #94A3B8;
    }
  </style>
</head>
<body>
  <div class="panel">
    <div class="badge">!</div>
    <h1>${escapeXml(config.offlineTitle)}</h1>
    <p>${escapeXml(config.offlineMessage)}</p>
    <button onclick="window.location.href='${escapeXml(retryUrl)}'">Muat Ulang Halaman</button>
    <div class="credit">Aed Studio Apk · aedkacrut</div>
  </div>
</body>
</html>`;
}

export function generateBuildInstructionsMd(config: ApkProjectConfig): string {
  const hasKs = Boolean(config.generatedKeystore);
  return `# Panduan Kompilasi APK — ${config.appName} (${config.packageId})

Proyek Android native ini dihasilkan menggunakan **Aed Studio Apk** oleh **aedkacrut** (https://aedkacrut.pages.dev/) dengan arsitektur Kotlin + Android Gradle Plugin 8.7 (Target SDK ${config.targetSdk}, Min SDK ${config.minSdk}).

## Opsi 1: Build APK Otomatis di Cloud (Tanpa Install Android Studio — Gratis)
Proyek ini sudah dilengkapi workflow **GitHub Actions** di \`.github/workflows/build-signed-apk.yml\`:
1. Buat repositori baru (boleh Private) di GitHub.
2. Unggah seluruh isi folder proyek ini ke repositori tersebut.
3. Buka tab **Actions** di GitHub — workflow **Aed Studio Apk — Cloud Build APK & AAB** akan berjalan otomatis dan menghasilkan file:
   - \`app-release.apk\` ${hasKs ? '(Sudah ditandatangani dengan Keystore RSA-2048 Anda!)' : ''}
   - \`app-debug.apk\` (Siap pasang langsung di HP Android)
   - \`app-release.aab\` (Siap unggah ke Google Play Console)

## Opsi 2: Build Lokal via Android Studio / Command Line
1. Buka folder ini di **Android Studio Ladybug (2024.2+)** dan tunggu sinkronisasi Gradle selesai.
2. Pilih menu **Build > Build Bundle(s) / APK(s) > Build APK(s)** atau jalankan perintah terminal:
   \`\`\`bash
   ./build-local.sh
   \`\`\`
3. File APK hasil kompilasi tersedia di \`app/build/outputs/apk/release/\`.

## Dokumentasi JavaScript Bridge (\`window.AndroidBridge\`)
${
  config.enableJsBridge
    ? `Situs web Anda dapat memanggil fitur hardware Android secara langsung dari JavaScript:
\`\`\`javascript
window.AndroidBridge?.showToast("Halo dari Aed Studio Apk!");
window.AndroidBridge?.vibrate(80);
window.AndroidBridge?.shareText("Bagikan", "https://aedkacrut.pages.dev/");
window.AndroidBridge?.printPage("Struk_001");
const info = JSON.parse(window.AndroidBridge?.getDeviceInfo() || "{}");
\`\`\``
    : 'JS Bridge saat ini dinonaktifkan pada konfigurasi proyek ini.'
}

---
Dibangun dengan **Aed Studio Apk** · [aedkacrut](https://aedkacrut.pages.dev/)
`;
}

export async function buildAndroidProjectZip(
  config: ApkProjectConfig,
  bundleFiles: LocalBundleFile[]
): Promise<{ blob: Blob; fileCount: number; fileName: string }> {
  const zip = new JSZip();
  const packagePath = config.packageId.replace(/\./g, '/');

  // 1. Root Gradle files
  zip.file(
    'settings.gradle.kts',
    `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "${escapeKotlinString(config.appName)}"
include(":app")
`
  );

  zip.file(
    'build.gradle.kts',
    `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`
  );

  zip.file('gradle.properties', generateGradleProperties(config));

  // 2. App module Gradle & ProGuard
  zip.file('app/build.gradle.kts', generateAppBuildGradleKts(config));
  zip.file(
    'app/proguard-rules.pro',
    `-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class ${config.packageId}.MainActivity$AndroidNativeBridge { *; }
`
  );

  // 3. Real PKCS#12 Keystore if generated
  if (config.generatedKeystore?.base64P12) {
    zip.file(
      'app/keystores/release-key.p12',
      base64ToUint8Array(config.generatedKeystore.base64P12)
    );
    zip.file('.well-known/assetlinks.json', config.generatedKeystore.assetLinksJson);
  }

  // 4. AndroidManifest & Kotlin MainActivity
  zip.file('app/src/main/AndroidManifest.xml', generateAndroidManifestXml(config));
  zip.file(`app/src/main/java/${packagePath}/MainActivity.kt`, generateMainActivityKt(config));

  // 5. XML Resources
  zip.file(
    'app/src/main/res/values/strings.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapeXml(config.appName)}</string>
</resources>
`
  );

  zip.file(
    'app/src/main/res/values/colors.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="primary">${config.primaryColor}</color>
    <color name="status_bar">${config.statusBarColor}</color>
    <color name="splash_bg">${config.splashBgColor}</color>
</resources>
`
  );

  zip.file(
    'app/src/main/res/values/themes.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.AedStudioApk" parent="Theme.MaterialComponents.DayNight.NoActionBar">
        <item name="colorPrimary">@color/primary</item>
        <item name="android:statusBarColor">@color/status_bar</item>
    </style>
</resources>
`
  );

  zip.file(
    'app/src/main/res/xml/network_security_config.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="${config.allowCleartextHttp ? 'true' : 'false'}">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
`
  );

  zip.file(
    'app/src/main/res/xml/file_paths.xml',
    `<?xml version="1.0" encoding="utf-8"?>
<paths>
    <external-path name="external_downloads" path="Download" />
    <external-files-path name="app_downloads" path="Download" />
    <external-files-path name="my_images" path="Pictures" />
    <cache-path name="my_cache" path="." />
</paths>
`
  );

  // 6. Assets (Offline HTML + Optional Local Web Bundle)
  zip.file('app/src/main/assets/offline.html', generateOfflineHtml(config));

  if (config.sourceMode === 'bundle') {
    if (bundleFiles.length > 0) {
      for (const f of bundleFiles) {
        const cleanRel = f.path.replace(/^\/+/, '');
        zip.file(`app/src/main/assets/www/${cleanRel}`, f.content);
      }
    } else {
      zip.file(
        'app/src/main/assets/www/index.html',
        `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeXml(config.appName)}</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 32px 20px; background: #0F172A; color: #F8FAFC; text-align: center; }
    a { color: #60A5FA; text-decoration: none; }
    button { margin-top: 20px; padding: 12px 20px; border-radius: 10px; border: none; background: ${config.primaryColor}; color: white; font-weight: 600; }
  </style>
</head>
<body>
  <h1>${escapeXml(config.appName)}</h1>
  <p>Dibangun dengan Aed Studio Apk · <a href="https://aedkacrut.pages.dev/">aedkacrut</a></p>
  <button onclick="window.AndroidBridge && window.AndroidBridge.showToast('Halo dari Aed Studio Apk!')">Uji Native Toast</button>
</body>
</html>`
      );
    }
  }

  // 7. Adaptive Icons (API 26–37) + Mipmap PNGs + Splash Screen PNG (custom OR preset)
  const icons = await generateAllMipmapIcons(config);
  const safeIconPreset =
    ICON_PRESETS[
      config.iconPresetIndex >= 0 && config.iconPresetIndex < ICON_PRESETS.length
        ? config.iconPresetIndex
        : 0
    ];
  const adaptiveBgHex =
    config.iconMode === 'preset'
      ? safeIconPreset?.bg || config.iconBgColor || '#0B1220'
      : config.iconBgColor || '#2563EB';

  zip.file(
    'app/src/main/res/values/ic_launcher_background.xml',
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${adaptiveBgHex}</color>\n</resources>\n`
  );
  zip.file(
    'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    generateAdaptiveIconXml()
  );
  zip.file(
    'app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml',
    generateAdaptiveIconXml()
  );
  zip.file(
    'app/src/main/res/drawable-nodpi/ic_launcher_foreground.png',
    icons.adaptiveForeground
  );

  zip.file('app/src/main/res/mipmap-mdpi/ic_launcher.png', icons.mdpi);
  zip.file('app/src/main/res/mipmap-hdpi/ic_launcher.png', icons.hdpi);
  zip.file('app/src/main/res/mipmap-xhdpi/ic_launcher.png', icons.xhdpi);
  zip.file('app/src/main/res/mipmap-xxhdpi/ic_launcher.png', icons.xxhdpi);
  zip.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher.png', icons.xxxhdpi);

  zip.file('app/src/main/res/mipmap-mdpi/ic_launcher_round.png', icons.mdpi);
  zip.file('app/src/main/res/mipmap-hdpi/ic_launcher_round.png', icons.hdpi);
  zip.file('app/src/main/res/mipmap-xhdpi/ic_launcher_round.png', icons.xhdpi);
  zip.file('app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png', icons.xxhdpi);
  zip.file('app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png', icons.roundXxxhdpi);

  zip.file('playstore-assets/ic_launcher-512.png', icons.playstore512);

  const splashSource = resolveSplashSource(config);
  if (splashSource) {
    const splashPng = await generateSplashPngBytes(splashSource);
    if (splashPng) {
      zip.file('app/src/main/res/drawable-nodpi/splash_image.png', splashPng);
    }
  }

  // 8. Cloud GitHub Actions APK/AAB Compiler + Local Build Scripts + Docs
  zip.file('.github/workflows/build-signed-apk.yml', generateGithubWorkflowYml(config));
  zip.file(
    'build-local.sh',
    `#!/usr/bin/env bash
set -e
echo "Aed Studio Apk (https://aedkacrut.pages.dev/) - Memulai kompilasi ${escapeKotlinString(config.appName)}..."
gradle assembleDebug assembleRelease
echo "Selesai! Periksa folder app/build/outputs/apk/"
`
  );
  zip.file(
    'build-local.bat',
    `@echo off
echo Aed Studio Apk (https://aedkacrut.pages.dev/) - Memulai kompilasi ${escapeKotlinString(config.appName)}...
gradle assembleDebug assembleRelease
echo Selesai! Periksa folder app\\build\\outputs\\apk\\
`
  );
  zip.file('PANDUAN_KOMPILASI_ID.md', generateBuildInstructionsMd(config));

  let fileCount = 0;
  zip.forEach(() => {
    fileCount += 1;
  });

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const slug =
    config.appName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'aedkacrut-app';

  return {
    blob,
    fileCount,
    fileName: `${slug}-v${config.versionName}-aedstudio-apk.zip`,
  };
}
