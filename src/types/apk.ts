export type SourceMode = 'url' | 'bundle';

export type EngineType = 'webview' | 'twa' | 'kiosk';

export type ScreenOrientation = 'unspecified' | 'portrait' | 'landscape';

export type SplashImageMode = 'none' | 'logo' | 'cover';

export type AdNetworkType = 'admob' | 'custom_script' | 'sponsor';

export type AdBannerPosition = 'top' | 'bottom';

export type WorkspaceSection =
  | 'identity'
  | 'appearance'
  | 'engine'
  | 'ads'
  | 'security'
  | 'signing'
  | 'source'
  | 'projects'
  | 'guides'
  | 'faq'
  | 'about'
  | 'privacy'
  | 'terms'
  | 'disclaimer'
  | 'contact';

export interface BottomNavItem {
  id: string;
  label: string;
  url: string;
  iconName: 'home' | 'shopping-bag' | 'compass' | 'user' | 'bell';
}

export interface LocalBundleFile {
  path: string;
  size: number;
  content: string | Uint8Array;
  isBinary: boolean;
}

export interface GeneratedKeystore {
  alias: string;
  fileName: string;
  format: string;
  base64P12: string;
  byteSize: number;
  sha256Fingerprint: string;
  sha1Fingerprint: string;
  subjectDn: string;
  createdAt: string;
  expiresAt: string;
  validityYears: number;
  storePassword: string;
  assetLinksJson: string;
  privateKeyPkcs8Base64?: string;
  certDerBase64?: string;
  spkiDerBase64?: string;
  issuerDerBase64?: string;
  serialDerBase64?: string;
}

export interface UrlAuditInfo {
  statusCode: number;
  isHttps: boolean;
  hasMobileViewport: boolean;
  hasWebManifest: boolean;
  hasServiceWorkerHint: boolean;
  blocksDesktopIframe: boolean;
  xFrameOptions: string;
  recommendedEngine: 'webview' | 'twa';
}

export interface AdsConfig {
  enableAds: boolean;
  adNetwork: AdNetworkType;
  adTestMode: boolean;
  admobAppId: string;
  admobBannerId: string;
  admobInterstitialId: string;
  admobRewardedId: string;
  enableBannerAd: boolean;
  bannerPosition: AdBannerPosition;
  enableInterstitialAd: boolean;
  interstitialPageThreshold: number;
  enableAppOpenAd: boolean;
  customAdHtml: string;
  sponsorAdTitle: string;
  sponsorAdSubtext: string;
  sponsorAdCta: string;
  sponsorAdUrl: string;
}

export interface ApkProjectConfig {
  id: string;
  updatedAt: string;
  sourceMode: SourceMode;
  targetUrl: string;
  appName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  minSdk: number;
  targetSdk: number;
  engine: EngineType;

  // Appearance, Icon & Splash Screen
  primaryColor: string;
  statusBarColor: string;
  darkStatusBarIcons: boolean;
  fullscreenImmersive: boolean;
  orientation: ScreenOrientation;
  enableSplashScreen: boolean;
  splashBgColor: string;
  splashTagline: string;
  splashDelayMs: number;
  splashImageMode: SplashImageMode;
  splashPresetIndex?: number | null;
  splashCustomDataUrl: string;
  iconMode: 'preset' | 'custom' | 'monogram';
  iconPresetIndex: number;
  iconCustomDataUrl: string;
  iconBgColor: string;
  iconMonogram: string;
  iconPaddingPct: number;

  // Native WebView, Universal File Downloader & First-Launch Permissions
  pullToRefresh: boolean;
  enableZoomControls: boolean;
  enableBottomNav: boolean;
  bottomNavItems: BottomNavItem[];
  enableJsBridge: boolean;
  enableFileUploadCamera: boolean;
  enableExternalDeepLinks: boolean;
  enableAdTrackerBlocker: boolean;
  enableOfflineFallback: boolean;
  offlineTitle: string;
  offlineMessage: string;
  customUserAgent: string;
  injectedCss: string;
  injectedJs: string;

  // Universal All-File Downloader & First-Launch Permission Prompt
  enableUniversalDownloader: boolean;
  promptPermissionsOnFirstLaunch: boolean;
  showPermissionRationaleDialog: boolean;
  permissionDialogTitle: string;
  permissionDialogMessage: string;

  // Android Permissions
  permissions: {
    camera: boolean;
    microphone: boolean;
    geolocation: boolean;
    notifications: boolean;
    storageMedia: boolean;
    biometric: boolean;
    vibrate: boolean;
    bluetoothPrint: boolean;
  };

  // Ads Monetization (AdMob, Web Ad Script, Direct Sponsor)
  adsConfig: AdsConfig;

  // Security, Kiosk & CBT Exam Mode
  blockScreenshotsFlagSecure: boolean;
  kioskScreenPinning: boolean;
  keepScreenAwake: boolean;
  confirmExitDialog: boolean;
  exitPinCode: string;
  allowCleartextHttp: boolean;
  enableR8Minify: boolean;

  // Signing Keystore Data
  keystoreInfo: {
    alias: string;
    storePassword: string;
    commonName: string;
    organizationalUnit: string;
    organization: string;
    locality: string;
    state: string;
    country: string;
    validityYears: number;
  };
  generatedKeystore: GeneratedKeystore | null;
  lastUrlAudit: UrlAuditInfo | null;
}
