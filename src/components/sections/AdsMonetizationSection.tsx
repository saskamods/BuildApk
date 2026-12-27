import { Copy, Sparkles } from 'lucide-react';
import { GOOGLE_ADMOB_TEST_IDS } from '../../constants/presets';
import type {
  AdBannerPosition,
  AdNetworkType,
  AdsConfig,
  ApkProjectConfig,
} from '../../types/apk';

interface AdsMonetizationSectionProps {
  config: ApkProjectConfig;
  onChange: (updater: (prev: ApkProjectConfig) => ApkProjectConfig) => void;
  onNotify: (message: string) => void;
}

const AD_NETWORK_OPTIONS: Array<{
  id: AdNetworkType;
  title: string;
  meta: string;
  desc: string;
}> = [
  {
    id: 'admob',
    title: 'Google AdMob Native',
    meta: 'Banner · Interstitial · App Open · Rewarded',
    desc: 'Menyuntikkan APPLICATION_ID AdMob, izin AD_ID, serta slot iklan native Google Mobile Ads di APK.',
  },
  {
    id: 'custom_script',
    title: 'Skrip Iklan Web (Adsterra / AdSense)',
    meta: 'HTML / JS Tag · PropellerAds · Monetag',
    desc: 'Menampilkan kode iklan HTML/JavaScript dari jaringan iklan web pada kontainer atas atau bawah aplikasi.',
  },
  {
    id: 'sponsor',
    title: 'Banner & Pop-up Sponsor Mandiri',
    meta: 'Direct Ads · Afiliasi · Produk Sendiri',
    desc: 'Tampilkan banner promosi dan layar interstitial mandiri lengkap dengan tombol aksi menuju tautan target.',
  },
];

export function AdsMonetizationSection({
  config,
  onChange,
  onNotify,
}: AdsMonetizationSectionProps) {
  const ads = config.adsConfig;

  const updateAds = (patch: Partial<AdsConfig>) => {
    onChange((prev) => ({
      ...prev,
      // Automatically turn off WebView ad-blocker when user activates monetization ads
      enableAdTrackerBlocker:
        patch.enableAds === true ? false : prev.enableAdTrackerBlocker,
      adsConfig: {
        ...prev.adsConfig,
        ...patch,
      },
    }));
  };

  const applyOfficialGoogleTestIds = () => {
    updateAds({
      adTestMode: true,
      admobAppId: GOOGLE_ADMOB_TEST_IDS.appId,
      admobBannerId: GOOGLE_ADMOB_TEST_IDS.bannerId,
      admobInterstitialId: GOOGLE_ADMOB_TEST_IDS.interstitialId,
      admobRewardedId: GOOGLE_ADMOB_TEST_IDS.rewardedId,
    });
    onNotify('ID Test Resmi Google AdMob diterapkan.');
  };

  const jsAdSnippet = `// Panggil iklan Interstitial atau Rewarded kapan saja dari halaman web Anda:
window.AndroidBridge?.showInterstitialAd();

// Tampilkan Rewarded Ad & tangkap hadiah setelah iklan selesai:
window.onAedAdRewarded = function(reward) {
  console.log("Reward diterima:", reward.amount);
};
window.AndroidBridge?.showRewardedAd();`;

  const copyBridgeSnippet = async () => {
    try {
      await navigator.clipboard.writeText(jsAdSnippet);
      onNotify('Kode pemicu iklan JS Bridge disalin.');
    } catch {
      onNotify('Gagal menyalin kode.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">
          Monetisasi Aplikasi & Integrasi Iklan (AdMob / Ads)
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Pasang iklan Google AdMob, skrip jaringan iklan web (Adsterra,
          PropellerAds, AdSense), atau banner sponsor mandiri langsung ke dalam
          APK Anda.
        </p>
      </div>

      <div className="aed-ai-surface border border-blue-100 rounded-2xl divide-y divide-slate-100">
        {/* Master Enable Toggle */}
        <div className="p-5 flex items-center justify-between gap-4 aed-ai-banner rounded-t-2xl">
          <div>
            <div className="text-sm font-bold text-slate-900">
              Aktifkan Penayangan Iklan di Aplikasi (APK)
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Otomatis menambahkan izin{' '}
              <code className="font-mono text-blue-700">AD_ID</code> dan
              metadata iklan ke dalam biner{' '}
              <code className="font-mono text-blue-700">
                AndroidManifest.xml
              </code>
              .
            </p>
          </div>

          <input
            type="checkbox"
            aria-label="Aktifkan Monetisasi Iklan"
            checked={ads.enableAds}
            onChange={(e) => updateAds({ enableAds: e.target.checked })}
            className="aed-switch"
          />
        </div>

        {/* Network Selector */}
        <div className="p-5 space-y-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            1. Pilih Sumber Jaringan Iklan
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {AD_NETWORK_OPTIONS.map((net) => {
              const selected = ads.adNetwork === net.id;
              return (
                <button
                  key={net.id}
                  type="button"
                  onClick={() =>
                    updateAds({ adNetwork: net.id, enableAds: true })
                  }
                  className={`p-3.5 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'border-blue-600 bg-blue-50/55'
                      : 'border-slate-200 hover:border-blue-200 bg-white'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">
                    {net.title}
                  </div>
                  <div className="mt-0.5 text-[10px] font-medium text-blue-600">
                    {net.meta}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 leading-relaxed">
                    {net.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Network Specific Credentials */}
        {ads.adNetwork === 'admob' && (
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  2. Konfigurasi ID Google AdMob
                </h3>
                <p className="text-xs text-slate-500">
                  Gunakan Mode Uji Coba saat menguji APK agar akun AdMob Anda
                  tetap aman dari klik tidak valid.
                </p>
              </div>

              <button
                type="button"
                onClick={applyOfficialGoogleTestIds}
                className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Isi ID Test Resmi AdMob</span>
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-200/80 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Mode Uji Coba AdMob (Google Test Ads)
                </div>
                <div className="text-[11px] text-slate-500">
                  Matikan opsi ini saat siap merilis APK dengan Unit ID produksi
                  AdMob Anda sendiri
                </div>
              </div>
              <input
                type="checkbox"
                checked={ads.adTestMode}
                onChange={(e) => updateAds({ adTestMode: e.target.checked })}
                className="aed-switch"
              />
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  AdMob App ID (Mengandung simbol ~)
                </label>
                <input
                  type="text"
                  value={ads.admobAppId}
                  onChange={(e) =>
                    updateAds({ admobAppId: e.target.value.trim() })
                  }
                  placeholder="ca-app-pub-3940256099942544~3347511713"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Banner Ad Unit ID (Mengandung simbol /)
                </label>
                <input
                  type="text"
                  value={ads.admobBannerId}
                  onChange={(e) =>
                    updateAds({ admobBannerId: e.target.value.trim() })
                  }
                  placeholder="ca-app-pub-3940256099942544/6300978111"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Interstitial Ad Unit ID
                </label>
                <input
                  type="text"
                  value={ads.admobInterstitialId}
                  onChange={(e) =>
                    updateAds({ admobInterstitialId: e.target.value.trim() })
                  }
                  placeholder="ca-app-pub-3940256099942544/1033173712"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Rewarded Ad Unit ID (Opsional)
                </label>
                <input
                  type="text"
                  value={ads.admobRewardedId}
                  onChange={(e) =>
                    updateAds({ admobRewardedId: e.target.value.trim() })
                  }
                  placeholder="ca-app-pub-3940256099942544/5224354917"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
          </div>
        )}

        {ads.adNetwork === 'custom_script' && (
          <div className="p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                2. Kode HTML / JavaScript Jaringan Iklan
              </h3>
              <p className="text-xs text-slate-500">
                Tempel kode tag banner 320x50 dari Adsterra, PropellerAds,
                Monetag, AdSense, atau jaringan iklan lainnya.
              </p>
            </div>
            <textarea
              rows={4}
              value={ads.customAdHtml}
              onChange={(e) => updateAds({ customAdHtml: e.target.value })}
              placeholder={`<script type="text/javascript">\n  atOptions = { 'key' : 'YOUR_AD_KEY', 'format' : 'iframe', 'height' : 50, 'width' : 320 };\n</script>`}
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>
        )}

        {ads.adNetwork === 'sponsor' && (
          <div className="p-5 space-y-3.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                2. Konten Iklan Sponsor / Promosi Langsung
              </h3>
              <p className="text-xs text-slate-500">
                Atur judul, subteks, teks tombol, dan URL tujuan saat pengguna
                mengetuk iklan di aplikasi.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Judul Banner / Sponsor
                </label>
                <input
                  type="text"
                  maxLength={48}
                  value={ads.sponsorAdTitle}
                  onChange={(e) =>
                    updateAds({ sponsorAdTitle: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Subteks Promosi
                </label>
                <input
                  type="text"
                  maxLength={70}
                  value={ads.sponsorAdSubtext}
                  onChange={(e) =>
                    updateAds({ sponsorAdSubtext: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Label Tombol Aksi (CTA)
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={ads.sponsorAdCta}
                  onChange={(e) => updateAds({ sponsorAdCta: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  URL Tujuan Klik Iklan
                </label>
                <input
                  type="url"
                  value={ads.sponsorAdUrl}
                  onChange={(e) => updateAds({ sponsorAdUrl: e.target.value })}
                  placeholder="https://aedkacrut.pages.dev/"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                />
              </div>
            </div>
          </div>
        )}

        {/* Placement & Formats */}
        <div className="p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            3. Tata Letak & Frekuensi Tayang Iklan
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Iklan Banner (Sticky 52dp)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Tampil rapi di atas atau bawah layar tanpa menutupi konten
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={ads.enableBannerAd}
                  onChange={(e) =>
                    updateAds({ enableBannerAd: e.target.checked })
                  }
                  className="aed-switch"
                />
              </label>

              {ads.enableBannerAd && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Posisi Banner di Layar APK
                  </label>
                  <select
                    value={ads.bannerPosition}
                    onChange={(e) =>
                      updateAds({
                        bannerPosition: e.target.value as AdBannerPosition,
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="bottom">Di Bawah Layar (Direkomendasikan)</option>
                    <option value="top">Di Atas Layar</option>
                  </select>
                </div>
              )}
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Iklan Interstitial (Layar Penuh)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Muncul otomatis setiap berpindah beberapa halaman
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={ads.enableInterstitialAd}
                  onChange={(e) =>
                    updateAds({ enableInterstitialAd: e.target.checked })
                  }
                  className="aed-switch"
                />
              </label>

              {ads.enableInterstitialAd && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Tampilkan Setiap ({ads.interstitialPageThreshold} Transisi Halaman)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={ads.interstitialPageThreshold}
                    onChange={(e) =>
                      updateAds({
                        interstitialPageThreshold: Math.max(
                          2,
                          Number(e.target.value || 4)
                        ),
                      })
                    }
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg"
                  />
                </div>
              )}
            </div>
          </div>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 cursor-pointer">
            <div>
              <div className="text-xs font-semibold text-slate-800">
                App Open Ad (Saat Aplikasi Pertama Dibuka)
              </div>
              <div className="text-[11px] text-slate-500">
                Tampilkan iklan layar pembuka setelah Splash Screen selesai
              </div>
            </div>
            <input
              type="checkbox"
              checked={ads.enableAppOpenAd}
              onChange={(e) => updateAds({ enableAppOpenAd: e.target.checked })}
              className="aed-switch"
            />
          </label>
        </div>

        {/* JS Bridge Ad Trigger Reference */}
        <div className="p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-800">
                Pemicu Iklan Manual via JavaScript Bridge (Opsional)
              </h3>
              <p className="text-[11px] text-slate-500">
                Anda juga dapat memanggil iklan Interstitial atau Rewarded dari
                tombol website Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={copyBridgeSnippet}
              className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin Kode</span>
            </button>
          </div>
          <pre className="p-3 rounded-xl bg-slate-950 text-slate-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
            {jsAdSnippet}
          </pre>
        </div>
      </div>
    </div>
  );
}
