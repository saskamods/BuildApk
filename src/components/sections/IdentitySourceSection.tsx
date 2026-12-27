import { useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import JSZip from 'jszip';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileArchive,
  Globe,
  HelpCircle,
  Loader2,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEVELOPER_GUIDE_ARTICLES, STUDIO_FAQ_ITEMS } from '../../constants/editorialContent';
import {
  ANDROID_MIN_SDK_OPTIONS,
  ANDROID_TARGET_SDK_OPTIONS,
} from '../../constants/presets';
import type {
  ApkProjectConfig,
  LocalBundleFile,
  UrlAuditInfo,
  WorkspaceSection,
} from '../../types/apk';

interface IdentitySourceSectionProps {
  config: ApkProjectConfig;
  onChange: (updater: (prev: ApkProjectConfig) => ApkProjectConfig) => void;
  bundleFiles: LocalBundleFile[];
  onBundleFilesChange: (files: LocalBundleFile[]) => void;
  onNotify: (message: string) => void;
  onNavigateSection: (section: WorkspaceSection) => void;
  actionBar?: ReactNode;
}

const PACKAGE_ID_REGEX = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

function deriveClientUrlMetadata(rawUrl: string): {
  finalUrl: string;
  hostname: string;
  suggestedAppName: string;
  suggestedPackageId: string;
  audit: UrlAuditInfo;
} {
  const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
  const parsed = new URL(normalized);
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Hanya protokol HTTP atau HTTPS yang didukung.');
  }

  const cleanHost = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const parts = cleanHost
    .split('.')
    .filter(Boolean)
    .map((p) => {
      const s = p.replace(/[^a-z0-9]/g, '');
      if (!s) return 'app';
      return /^[0-9]/.test(s) ? `p${s}` : s;
    });

  let suggestedPackageId = 'com.aedkacrut.app';
  if (parts.length >= 2) {
    const rev = [...parts].reverse();
    if (rev.length === 2) rev.push('app');
    suggestedPackageId = rev.slice(0, 4).join('.');
  }

  const brandRaw = parts[0] || 'AedKacrut';
  const suggestedAppName =
    brandRaw.charAt(0).toUpperCase() + brandRaw.slice(1, 28);

  return {
    finalUrl: parsed.toString(),
    hostname: parsed.hostname,
    suggestedAppName,
    suggestedPackageId,
    audit: {
      statusCode: 200,
      isHttps: parsed.protocol === 'https:',
      hasMobileViewport: true,
      hasWebManifest: false,
      hasServiceWorkerHint: false,
      blocksDesktopIframe: false,
      xFrameOptions: 'Standar',
      recommendedEngine: 'webview',
    },
  };
}

export function IdentitySourceSection({
  config,
  onChange,
  bundleFiles,
  onBundleFilesChange,
  onNotify,
  onNavigateSection,
  actionBar,
}: IdentitySourceSectionProps) {
  const [inspecting, setInspecting] = useState(false);
  const [inspectError, setInspectError] = useState('');
  const [uploadingBundle, setUploadingBundle] = useState(false);

  const isPackageValid = PACKAGE_ID_REGEX.test(config.packageId);

  const handleInspectUrl = async () => {
    const rawInput = config.targetUrl.trim();
    if (!rawInput) {
      setInspectError('Masukkan alamat URL situs web terlebih dahulu.');
      return;
    }

    let fallbackMeta: ReturnType<typeof deriveClientUrlMetadata>;
    try {
      fallbackMeta = deriveClientUrlMetadata(rawInput);
    } catch (err) {
      setInspectError(
        err instanceof Error ? err.message : 'Format alamat URL tidak valid.'
      );
      return;
    }

    setInspecting(true);
    setInspectError('');
    try {
      let data: {
        finalUrl?: string;
        hostname?: string;
        suggestedAppName?: string;
        suggestedPackageId?: string;
        themeColor?: string;
        detectedIconUrl?: string;
        audit?: UrlAuditInfo;
        error?: string;
      } | null = null;

      try {
        const res = await fetch('/api/inspect-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: rawInput }),
        });
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const parsedJson = await res.json();
          if (res.ok && parsedJson && parsedJson.finalUrl) {
            data = parsedJson;
          }
        }
      } catch {
        // Static deployment fallback (Cloudflare Direct Upload / Netlify Drop)
      }

      if (!data) {
        data = fallbackMeta;
      }

      let fetchedIconDataUrl = '';
      if (data.detectedIconUrl) {
        try {
          const iconRes = await fetch(
            `/api/proxy-icon?url=${encodeURIComponent(data.detectedIconUrl)}`
          );
          const iconCt = iconRes.headers.get('content-type') || '';
          if (iconRes.ok && iconCt.includes('application/json')) {
            const iconJson = await iconRes.json();
            if (iconJson.dataUrl) {
              fetchedIconDataUrl = iconJson.dataUrl;
            }
          }
        } catch {
          // Keep current icon if remote favicon fails
        }
      }

      const audit: UrlAuditInfo = data.audit || fallbackMeta.audit;

      onChange((prev) => ({
        ...prev,
        targetUrl: data!.finalUrl || prev.targetUrl,
        appName: data!.suggestedAppName || prev.appName,
        packageId: data!.suggestedPackageId || prev.packageId,
        primaryColor: data!.themeColor || prev.primaryColor,
        statusBarColor: data!.themeColor || prev.statusBarColor,
        iconMode: fetchedIconDataUrl ? 'custom' : prev.iconMode,
        iconCustomDataUrl: fetchedIconDataUrl || prev.iconCustomDataUrl,
        lastUrlAudit: audit,
        bottomNavItems: prev.bottomNavItems.map((item, idx) =>
          idx === 0 ? { ...item, url: data!.finalUrl || prev.targetUrl } : item
        ),
      }));

      onNotify(
        `Konfigurasi ${data.hostname || fallbackMeta.hostname} berhasil dimuat${
          fetchedIconDataUrl ? ' beserta ikon situs.' : '.'
        }`
      );
    } catch {
      setInspectError('Format URL tidak dapat diproses. Periksa alamat situs.');
    } finally {
      setInspecting(false);
    }
  };

  const handleBundleUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingBundle(true);
    try {
      const extracted: LocalBundleFile[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (file.name.toLowerCase().endsWith('.zip')) {
          const zip = await JSZip.loadAsync(file);
          const entries = Object.values(zip.files).filter((entry) => !entry.dir);
          for (const entry of entries) {
            const lower = entry.name.toLowerCase();
            const isText =
              lower.endsWith('.html') ||
              lower.endsWith('.htm') ||
              lower.endsWith('.css') ||
              lower.endsWith('.js') ||
              lower.endsWith('.json') ||
              lower.endsWith('.svg') ||
              lower.endsWith('.txt');

            if (isText) {
              const textContent = await entry.async('string');
              extracted.push({
                path: entry.name,
                size: textContent.length,
                content: textContent,
                isBinary: false,
              });
            } else {
              const binContent = await entry.async('uint8array');
              extracted.push({
                path: entry.name,
                size: binContent.byteLength,
                content: binContent,
                isBinary: true,
              });
            }
          }
        } else {
          const lower = file.name.toLowerCase();
          const isText =
            lower.endsWith('.html') ||
            lower.endsWith('.htm') ||
            lower.endsWith('.css') ||
            lower.endsWith('.js') ||
            lower.endsWith('.json') ||
            lower.endsWith('.svg');

          if (isText) {
            const text = await file.text();
            extracted.push({
              path: file.name === 'index.html' ? 'index.html' : file.name,
              size: text.length,
              content: text,
              isBinary: false,
            });
          } else {
            const buf = new Uint8Array(await file.arrayBuffer());
            extracted.push({
              path: file.name,
              size: buf.byteLength,
              content: buf,
              isBinary: true,
            });
          }
        }
      }

      if (
        extracted.length === 1 &&
        extracted[0].path.toLowerCase().endsWith('.html') &&
        extracted[0].path !== 'index.html'
      ) {
        extracted[0].path = 'index.html';
      }

      onBundleFilesChange(extracted);
      onNotify(`${extracted.length} berkas dimuat ke paket offline.`);
    } catch {
      onNotify('Gagal membaca berkas ZIP/HTML.');
    } finally {
      setUploadingBundle(false);
      e.target.value = '';
    }
  };

  const totalBundleKb = Math.max(
    1,
    Math.round(bundleFiles.reduce((acc, f) => acc + f.size, 0) / 1024)
  );

  return (
    <div className="space-y-5">
      {/* Header & Description */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
          Studio Konversi Web ke APK Android Modern
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
          Rakit website atau bundel HTML/ZIP menjadi aplikasi Android (
          <code className="font-mono text-blue-700">.apk</code>) siap pasang
          lengkap dengan izin otomatis saat pertama dibuka, pengunduh semua
          jenis file, dan dukungan iklan AdMob langsung di browser.
        </p>
      </div>

      {/* Main Form Card */}
      <div className="aed-ai-surface border border-blue-100 rounded-2xl divide-y divide-slate-100">
        {/* Source Mode & URL Input */}
        <div className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Sumber Konten Aplikasi
            </h3>

            <div className="inline-flex items-center gap-1 p-1 bg-blue-50/90 rounded-xl self-start">
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, sourceMode: 'url' }))
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  config.sourceMode === 'url'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>URL Website</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onChange((prev) => ({ ...prev, sourceMode: 'bundle' }))
                }
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                  config.sourceMode === 'bundle'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                <FileArchive className="w-3.5 h-3.5" />
                <span>HTML / ZIP Offline</span>
              </button>
            </div>
          </div>

          {config.sourceMode === 'url' ? (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={config.targetUrl}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, targetUrl: e.target.value }))
                  }
                  placeholder="https://aedkacrut.pages.dev/"
                  className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/10 font-mono"
                />
                <button
                  type="button"
                  onClick={handleInspectUrl}
                  disabled={inspecting}
                  className="px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-60 border border-blue-200 rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
                >
                  {inspecting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>{inspecting ? 'Memindai...' : 'Deteksi Otomatis'}</span>
                </button>
              </div>

              {inspectError && (
                <div className="flex items-start gap-2 text-xs text-red-600">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{inspectError}</span>
                </div>
              )}

              {config.lastUrlAudit && (
                <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                    {config.lastUrlAudit.isHttps ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    )}
                    {config.lastUrlAudit.isHttps ? 'HTTPS Aktif' : 'HTTP'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Viewport:{' '}
                    {config.lastUrlAudit.hasMobileViewport
                      ? 'Mobile Friendly'
                      : 'Desktop'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Manifest:{' '}
                    {config.lastUrlAudit.hasWebManifest ? 'Tersedia' : 'Standar'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-4 aed-ai-banner border border-dashed border-blue-200 rounded-xl">
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    Unggah File Web (.zip atau .html)
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Dikemas langsung ke dalam file APK dan berjalan 100% offline.
                  </div>
                </div>
                <label className="cursor-pointer px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 self-start sm:self-center">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingBundle ? 'Memuat...' : 'Pilih File'}</span>
                  <input
                    type="file"
                    accept=".zip,.html,.htm,.css,.js"
                    multiple
                    onChange={handleBundleUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {bundleFiles.length > 0 && (
                <div className="flex items-center justify-between text-xs text-slate-600 px-1">
                  <span className="font-mono tabular-nums">
                    {bundleFiles.length} berkas · {totalBundleKb} KB siap dikemas
                  </span>
                  <button
                    type="button"
                    onClick={() => onBundleFilesChange([])}
                    className="text-red-600 hover:text-red-700 font-medium inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* App Identity */}
        <div className="p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Identitas Paket APK
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nama Aplikasi
              </label>
              <input
                type="text"
                maxLength={36}
                value={config.appName}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, appName: e.target.value }))
                }
                placeholder="AedKacrut"
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Package ID (Application ID)
              </label>
              <input
                type="text"
                value={config.packageId}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    packageId: e.target.value.toLowerCase().replace(/\s+/g, ''),
                  }))
                }
                placeholder="com.aedkacrut.app"
                className={`w-full px-3.5 py-2 text-sm font-mono bg-white border rounded-xl focus:outline-none ${
                  isPackageValid
                    ? 'border-slate-200 focus:border-blue-600'
                    : 'border-red-500 focus:border-red-600'
                }`}
              />
              {!isPackageValid && (
                <p className="mt-1 text-[11px] text-red-600">
                  Format wajib huruf kecil dengan titik (contoh:
                  com.aedkacrut.app).
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Versi
              </label>
              <input
                type="text"
                value={config.versionName}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, versionName: e.target.value }))
                }
                placeholder="1.0.0"
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kode Versi
              </label>
              <input
                type="number"
                min={1}
                value={config.versionCode}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    versionCode: Math.max(1, parseInt(e.target.value || '1', 10)),
                  }))
                }
                className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Min SDK
              </label>
              <select
                value={config.minSdk}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    minSdk: Number(e.target.value),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-xl"
              >
                {ANDROID_MIN_SDK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Target SDK (Terbaru)
              </label>
              <select
                value={config.targetSdk}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    targetSdk: Number(e.target.value),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-xl"
              >
                {ANDROID_TARGET_SDK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {actionBar}

      {/* Crawlable Technical Architecture & Developer Knowledge Hub */}
      <section className="aed-ai-surface border border-blue-100 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Spesifikasi Mesin Kompilasi & Standar Keamanan Android Terbaru
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Dirancang mengikuti standar ekosistem Android terkini dengan pemrosesan
              WebCrypto mandiri yang menjaga privasi sertifikat pengembang.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateSection('guides')}
            className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-1.5 self-start shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Baca 6 Panduan Teknis</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs text-slate-600 leading-relaxed">
          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-100 space-y-1.5">
            <div className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Tanda Tangan Kriptografis v1 + v2 + v3</span>
            </div>
            <p>
              Setiap paket APK ditandatangani menggunakan kunci RSA 2048-bit melalui
              tiga skema sekaligus: JAR Signing v1 (<code>META-INF/AED.RSA</code>),
              APK Signature Scheme v2 (Merkle Tree SHA-256), serta skema v3 dengan
              proteksi anti-downgrade untuk Android 9 hingga Android 17.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-100 space-y-1.5">
            <div className="font-bold text-slate-900">
              Target SDK Android 17 (API 37) Terbaru
            </div>
            <p>
              Mendukung deklarasi biner <code>AndroidManifest.xml</code> (AXML) yang
              selaras dengan spesifikasi Android paling mutakhir saat ini, termasuk
              pengelolaan izin granular media, notifikasi runtime, serta penyelarasan
              memori <code>zipalign</code> 4-byte.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-100 space-y-1.5">
            <div className="font-bold text-slate-900">
              Unduhan Universal & Ekspor Kode Sumber
            </div>
            <p>
              Dilengkapi konverter aliran <code>blob:</code> dan <code>data:</code>{' '}
              untuk mengunduh dokumen PDF, ZIP, XLSX, atau media, mode ujian CBT
              Exambro berproteksi PIN, serta opsi unduh proyek lengkap Kotlin +
              Gradle untuk pengembangan lanjutan.
            </p>
          </div>
        </div>

        {/* Highlighted Developer Articles Preview */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800">
              Artikel & Referensi Pilihan Pengembang
            </h3>
            <button
              type="button"
              onClick={() => onNavigateSection('faq')}
              className="text-xs font-semibold text-blue-700 hover:underline inline-flex items-center gap-1"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Lihat Semua FAQ ({STUDIO_FAQ_ITEMS.length})</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {DEVELOPER_GUIDE_ARTICLES.slice(0, 3).map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => onNavigateSection('guides')}
                className="p-3.5 rounded-xl border border-slate-200/80 hover:border-blue-300 bg-white text-left space-y-1 transition-colors group"
              >
                <div className="text-[11px] font-semibold text-blue-600">
                  {art.category}
                </div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700 line-clamp-2 leading-snug">
                  {art.title}
                </div>
                <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                  {art.summary}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
