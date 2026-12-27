import iconPrismCobalt from '@/src/assets/images/icon_preset_prism_cobalt_1798354031163.jpg';
import iconAuroraFlow from '@/src/assets/images/icon_preset_aurora_flow_1798354031515.jpg';
import iconEmeraldGrid from '@/src/assets/images/icon_preset_emerald_grid_1798354031538.jpg';
import iconSunsetSpark from '@/src/assets/images/icon_preset_sunset_spark_1798354032649.jpg';
import splashObsidianMesh from '@/src/assets/images/splash_preset_obsidian_mesh_1798354032487.jpg';
import splashArcticAurora from '@/src/assets/images/splash_preset_arctic_aurora_1798354029966.jpg';
import type { AdsConfig, ApkProjectConfig } from '../types/apk';

export const AED_DEFAULT_URL = 'https://aedkacrut.pages.dev/';
export const AED_CONTACT_EMAIL = 'saskamods@gmail.com';
export const AED_LOCATION_SHORT = 'Malangbong';
export const AED_LOCATION_FULL =
  'Malangbong, Kabupaten Garut, Jawa Barat, Indonesia';

export const ANDROID_TARGET_SDK_OPTIONS = [
  { value: 37, label: 'Android 17 (API 37 · Terbaru)', versionName: '17' },
  { value: 36, label: 'Android 16 (API 36)', versionName: '16' },
  { value: 35, label: 'Android 15 (API 35)', versionName: '15' },
  { value: 34, label: 'Android 14 (API 34)', versionName: '14' },
] as const;

export const ANDROID_MIN_SDK_OPTIONS = [
  { value: 23, label: 'Android 6.0 (API 23)' },
  { value: 24, label: 'Android 7.0 (API 24)' },
  { value: 26, label: 'Android 8.0 (API 26)' },
  { value: 28, label: 'Android 9.0 (API 28)' },
  { value: 29, label: 'Android 10 (API 29)' },
] as const;

export const GOOGLE_ADMOB_TEST_IDS = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  bannerId: 'ca-app-pub-3940256099942544/6300978111',
  interstitialId: 'ca-app-pub-3940256099942544/1033173712',
  rewardedId: 'ca-app-pub-3940256099942544/5224354917',
} as const;

export const ICON_PRESETS = [
  {
    id: 'prism-cobalt',
    label: 'Cobalt Prism',
    src: iconPrismCobalt,
    bg: '#0B1220',
  },
  {
    id: 'aurora-flow',
    label: 'Aurora Wave',
    src: iconAuroraFlow,
    bg: '#FFFFFF',
  },
  {
    id: 'emerald-grid',
    label: 'Emerald Cube',
    src: iconEmeraldGrid,
    bg: '#182026',
  },
  {
    id: 'sunset-spark',
    label: 'Origami Coral',
    src: iconSunsetSpark,
    bg: '#101828',
  },
];

export const SPLASH_PRESETS = [
  {
    id: 'obsidian-mesh',
    label: 'Obsidian Cobalt',
    src: splashObsidianMesh,
    bg: '#0B1120',
  },
  {
    id: 'arctic-aurora',
    label: 'Arctic Aurora',
    src: splashArcticAurora,
    bg: '#F8FAFC',
  },
];

export function createDefaultAdsConfig(): AdsConfig {
  return {
    enableAds: false,
    adNetwork: 'admob',
    adTestMode: true,
    admobAppId: GOOGLE_ADMOB_TEST_IDS.appId,
    admobBannerId: GOOGLE_ADMOB_TEST_IDS.bannerId,
    admobInterstitialId: GOOGLE_ADMOB_TEST_IDS.interstitialId,
    admobRewardedId: GOOGLE_ADMOB_TEST_IDS.rewardedId,
    enableBannerAd: true,
    bannerPosition: 'bottom',
    enableInterstitialAd: false,
    interstitialPageThreshold: 4,
    enableAppOpenAd: false,
    customAdHtml: '',
    sponsorAdTitle: 'Aed Studio Apk Official',
    sponsorAdSubtext: 'Bangun & kelola aplikasi modern bersama aedkacrut',
    sponsorAdCta: 'Buka',
    sponsorAdUrl: AED_DEFAULT_URL,
  };
}

export function createDefaultProject(): ApkProjectConfig {
  return {
    id: `proj-${Date.now()}`,
    updatedAt: new Date().toISOString(),
    sourceMode: 'url',
    targetUrl: AED_DEFAULT_URL,
    appName: 'AedKacrut',
    packageId: 'com.aedkacrut.app',
    versionName: '1.0.0',
    versionCode: 1,
    minSdk: 24,
    targetSdk: 37,
    engine: 'webview',

    primaryColor: '#2563EB',
    statusBarColor: '#0F172A',
    darkStatusBarIcons: false,
    fullscreenImmersive: false,
    orientation: 'portrait',
    enableSplashScreen: true,
    splashBgColor: '#0B1120',
    splashTagline: 'Powered by aedkacrut',
    splashDelayMs: 1200,
    splashImageMode: 'cover',
    splashPresetIndex: 0,
    splashCustomDataUrl: '',
    iconMode: 'preset',
    iconPresetIndex: 0,
    iconCustomDataUrl: '',
    iconBgColor: '#0B1220',
    iconMonogram: 'AK',
    iconPaddingPct: 12,

    pullToRefresh: true,
    enableZoomControls: false,
    enableBottomNav: false,
    bottomNavItems: [
      { id: 'nav-1', label: 'Beranda', url: 'https://aedkacrut.pages.dev/', iconName: 'home' },
      { id: 'nav-2', label: 'Eksplorasi', url: 'https://aedkacrut.pages.dev/#fitur', iconName: 'compass' },
      { id: 'nav-3', label: 'Layanan', url: 'https://aedkacrut.pages.dev/#layanan', iconName: 'shopping-bag' },
    ],
    enableJsBridge: true,
    enableFileUploadCamera: true,
    enableExternalDeepLinks: true,
    enableAdTrackerBlocker: false,
    enableOfflineFallback: true,
    offlineTitle: 'Koneksi Terputus',
    offlineMessage: 'Periksa jaringan internet Anda lalu ketuk Muat Ulang untuk kembali ke aedkacrut.',
    customUserAgent: '',
    injectedCss: '',
    injectedJs: '',

    enableUniversalDownloader: true,
    promptPermissionsOnFirstLaunch: true,
    showPermissionRationaleDialog: true,
    permissionDialogTitle: 'Izin Penyimpanan & Unduhan File',
    permissionDialogMessage:
      'Izinkan akses penyimpanan dan notifikasi saat pertama dibuka agar aplikasi dapat mengunduh semua jenis file (PDF, ZIP, APK, Dokumen, Media) dengan lancar.',

    permissions: {
      camera: false,
      microphone: false,
      geolocation: false,
      notifications: true,
      storageMedia: true,
      biometric: false,
      vibrate: true,
      bluetoothPrint: false,
    },

    adsConfig: createDefaultAdsConfig(),

    blockScreenshotsFlagSecure: false,
    kioskScreenPinning: false,
    keepScreenAwake: false,
    confirmExitDialog: true,
    exitPinCode: '',
    allowCleartextHttp: false,
    enableR8Minify: true,

    keystoreInfo: {
      alias: 'aedkacrut-key',
      storePassword: 'AedKacrut2026!',
      commonName: 'Aedkacrut',
      organizationalUnit: 'Aed Studio Apk',
      organization: 'Aedkacrut',
      locality: 'Malangbong',
      state: 'Garut',
      country: 'ID',
      validityYears: 25,
    },
    generatedKeystore: null,
    lastUrlAudit: null,
  };
}

export interface IndustryPreset {
  id: string;
  name: string;
  category: string;
  summary: string;
  apply: (current: ApkProjectConfig) => ApkProjectConfig;
}

export const INDUSTRY_PRESETS: IndustryPreset[] = [
  {
    id: 'standard-saas',
    name: 'Web App & Downloader',
    category: 'Ringan · Semua File',
    summary: 'Unduh semua jenis file, izin otomatis saat pertama dibuka, pull-to-refresh, dan JS Bridge.',
    apply: (cur) => ({
      ...cur,
      engine: 'webview',
      primaryColor: '#2563EB',
      statusBarColor: '#1E3A8A',
      orientation: 'portrait',
      fullscreenImmersive: false,
      pullToRefresh: true,
      enableJsBridge: true,
      enableFileUploadCamera: true,
      enableExternalDeepLinks: true,
      enableOfflineFallback: true,
      enableUniversalDownloader: true,
      promptPermissionsOnFirstLaunch: true,
      showPermissionRationaleDialog: true,
      blockScreenshotsFlagSecure: false,
      kioskScreenPinning: false,
      keepScreenAwake: false,
      exitPinCode: '',
      permissions: {
        ...cur.permissions,
        notifications: true,
        storageMedia: true,
      },
    }),
  },
  {
    id: 'monetized-media',
    name: 'Portal Media + AdMob',
    category: 'Monetisasi · Iklan',
    summary: 'Banner & Interstitial AdMob aktif, unduhan dokumen/media, dan notifikasi push.',
    apply: (cur) => ({
      ...cur,
      engine: 'webview',
      primaryColor: '#2563EB',
      pullToRefresh: true,
      enableJsBridge: true,
      enableUniversalDownloader: true,
      promptPermissionsOnFirstLaunch: true,
      enableAdTrackerBlocker: false,
      adsConfig: {
        ...cur.adsConfig,
        enableAds: true,
        adNetwork: 'admob',
        enableBannerAd: true,
        bannerPosition: 'bottom',
        enableInterstitialAd: true,
        interstitialPageThreshold: 4,
      },
    }),
  },
  {
    id: 'commerce-pos',
    name: 'Toko & Kasir POS',
    category: 'UMKM · Niaga',
    summary: 'Navigasi bawah aktif, deep-link WhatsApp, cetak struk kasir, layar menyala.',
    apply: (cur) => ({
      ...cur,
      engine: 'webview',
      primaryColor: '#2563EB',
      iconMode: 'preset',
      iconPresetIndex: 0,
      pullToRefresh: true,
      enableBottomNav: true,
      enableJsBridge: true,
      enableExternalDeepLinks: true,
      enableUniversalDownloader: true,
      promptPermissionsOnFirstLaunch: true,
      keepScreenAwake: true,
      blockScreenshotsFlagSecure: false,
      kioskScreenPinning: false,
      permissions: {
        ...cur.permissions,
        camera: true,
        bluetoothPrint: true,
        notifications: true,
        storageMedia: true,
        vibrate: true,
      },
    }),
  },
  {
    id: 'cbt-exambro',
    name: 'CBT Ujian Anti-Curang',
    category: 'Exambro · Kiosk',
    summary: 'Kunci layar Kiosk, blokir screenshot (FLAG_SECURE), dan PIN pengawas.',
    apply: (cur) => ({
      ...cur,
      engine: 'kiosk',
      primaryColor: '#1D4ED8',
      statusBarColor: '#0F172A',
      fullscreenImmersive: true,
      pullToRefresh: false,
      enableBottomNav: false,
      enableExternalDeepLinks: false,
      blockScreenshotsFlagSecure: true,
      kioskScreenPinning: true,
      keepScreenAwake: true,
      confirmExitDialog: true,
      exitPinCode: '2026',
      customUserAgent: 'AedStudio-CBT-Exambro/4.0 (aedkacrut)',
      adsConfig: {
        ...cur.adsConfig,
        enableAds: false,
      },
    }),
  },
];
