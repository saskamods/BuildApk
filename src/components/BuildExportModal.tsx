import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileArchive,
  Image as ImageIcon,
  KeyRound,
  Loader2,
  Smartphone,
  X,
} from 'lucide-react';
import { AedLogoMark } from './AedLogo';
import type {
  ApkProjectConfig,
  GeneratedKeystore,
  LocalBundleFile,
} from '../types/apk';
import {
  buildAndroidProjectZip,
  generateOfflineHtml,
} from '../utils/androidProjectGenerator';
import {
  base64ToUint8,
  compileSignedApkInBrowser,
  generateBrowserKeystore,
  uint8ToBase64,
} from '../utils/clientApkEngine';
import type { ApkParitySummary } from '../utils/clientApkEngine';
import {
  generateAllMipmapIcons,
  generateSplashPngBytes,
  resolveSplashSource,
} from '../utils/iconGenerator';

interface BuildExportModalProps {
  open: boolean;
  onClose: () => void;
  config: ApkProjectConfig;
  bundleFiles: LocalBundleFile[];
  onKeystoreAutoCreated: (ks: GeneratedKeystore) => void;
}

interface BuildStepState {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'done' | 'error';
  detail?: string;
}

function base64ToBlob(b64: string, mime: string): Blob {
  const bytes = base64ToUint8(b64);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mime });
}

export function BuildExportModal({
  open,
  onClose,
  config,
  bundleFiles,
  onKeystoreAutoCreated,
}: BuildExportModalProps) {
  const [steps, setSteps] = useState<BuildStepState[]>([]);
  const [apkResult, setApkResult] = useState<{
    blob: Blob;
    fileName: string;
    byteSize: number;
    parity: ApkParitySummary;
  } | null>(null);
  const [playIconDataUrl, setPlayIconDataUrl] = useState('');
  const [downloadingSourceZip, setDownloadingSourceZip] = useState(false);
  const [buildError, setBuildError] = useState('');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const runDirectApkBuild = async () => {
      setBuildError('');
      setApkResult(null);
      setSteps([
        {
          id: 'validate',
          label: 'Validasi skema AndroidManifest & Package ID',
          status: 'running',
        },
        {
          id: 'keystore',
          label: 'Penyiapan sertifikat tanda tangan RSA-2048 (.p12)',
          status: 'pending',
        },
        {
          id: 'assets',
          label: 'Render ikon mipmap & aset Splash Screen',
          status: 'pending',
        },
        {
          id: 'compile',
          label: 'Kompilasi & penandatanganan biner APK (v1 + v2 + v3)',
          status: 'pending',
        },
      ]);

      try {
        const pkgRegex = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
        if (!pkgRegex.test(config.packageId)) {
          throw new Error(
            `Package ID "${config.packageId}" tidak valid. Gunakan format seperti com.aedkacrut.app.`
          );
        }

        await new Promise((r) => setTimeout(r, 80));
        if (cancelled) return;

        setSteps((prev) =>
          prev.map((s) =>
            s.id === 'validate'
              ? {
                  ...s,
                  status: 'done',
                  detail: `${config.packageId}`,
                }
              : s.id === 'keystore'
                ? { ...s, status: 'running' }
                : s
          )
        );

        let effectiveKs = config.generatedKeystore;
        if (
          !effectiveKs ||
          !effectiveKs.privateKeyPkcs8Base64 ||
          !effectiveKs.certDerBase64
        ) {
          const fallbackPw =
            config.keystoreInfo.storePassword.length >= 6
              ? config.keystoreInfo.storePassword
              : 'AedKacrut2026!';
          effectiveKs = await generateBrowserKeystore(
            {
              ...config.keystoreInfo,
              storePassword: fallbackPw,
            },
            config.packageId
          );
          if (!cancelled) {
            onKeystoreAutoCreated(effectiveKs);
          }
        }

        const effectiveConfig: ApkProjectConfig = {
          ...config,
          generatedKeystore: effectiveKs,
        };

        if (cancelled) return;
        setSteps((prev) =>
          prev.map((s) =>
            s.id === 'keystore'
              ? {
                  ...s,
                  status: 'done',
                  detail: `${effectiveKs.alias}.p12`,
                }
              : s.id === 'assets'
                ? { ...s, status: 'running' }
                : s
          )
        );

        const mipmaps = await generateAllMipmapIcons(effectiveConfig);
        const splashSrc = resolveSplashSource(effectiveConfig);
        const splashBytes = splashSrc
          ? await generateSplashPngBytes(splashSrc)
          : null;

        const play512B64 = uint8ToBase64(mipmaps.playstore512);
        if (!cancelled) {
          setPlayIconDataUrl(`data:image/png;base64,${play512B64}`);
        }

        if (cancelled) return;
        setSteps((prev) =>
          prev.map((s) =>
            s.id === 'assets'
              ? {
                  ...s,
                  status: 'done',
                  detail: splashBytes ? 'Ikon + Splash PNG' : 'Mipmap PNG',
                }
              : s.id === 'compile'
                ? { ...s, status: 'running' }
                : s
          )
        );

        const compiled = await compileSignedApkInBrowser({
          config: effectiveConfig,
          mipmaps,
          splashBytes,
          bundleFiles,
          keystore: effectiveKs,
          offlineHtml: generateOfflineHtml(effectiveConfig),
        });

        if (cancelled) return;

        const apkCopy = new Uint8Array(compiled.apkBytes.byteLength);
        apkCopy.set(compiled.apkBytes);
        const apkBlob = new Blob([apkCopy.buffer], {
          type: 'application/vnd.android.package-archive',
        });

        setApkResult({
          blob: apkBlob,
          fileName: compiled.fileName,
          byteSize: compiled.byteSize,
          parity: compiled.parity,
        });

        setSteps((prev) =>
          prev.map((s) =>
            s.id === 'compile'
              ? {
                  ...s,
                  status: 'done',
                  detail: 'Signed v1 + v2 + v3 · ZipAligned',
                }
              : s
          )
        );
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error ? err.message : 'Gagal membangun file APK.';
        setBuildError(msg);
        setSteps((prev) =>
          prev.map((s) =>
            s.status === 'running' ? { ...s, status: 'error' } : s
          )
        );
      }
    };

    runDirectApkBuild();
    return () => {
      cancelled = true;
    };
    // Trigger once each time the build modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const downloadApk = () => {
    if (!apkResult) return;
    const url = URL.createObjectURL(apkResult.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = apkResult.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSourceZip = async () => {
    setDownloadingSourceZip(true);
    try {
      const built = await buildAndroidProjectZip(config, bundleFiles);
      const url = URL.createObjectURL(built.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = built.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingSourceZip(false);
    }
  };

  const downloadKeystoreOnly = () => {
    const ks = config.generatedKeystore;
    if (!ks) return;
    const blob = base64ToBlob(ks.base64P12, 'application/x-pkcs12');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = ks.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadIcon512 = () => {
    if (!playIconDataUrl) return;
    const a = document.createElement('a');
    a.href = playIconDataUrl;
    a.download = `${config.packageId}-icon-512.png`;
    a.click();
  };

  const downloadAssetLinks = () => {
    const json = config.generatedKeystore?.assetLinksJson;
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'assetlinks.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const apkSizeKb = apkResult
    ? Math.max(1, Math.round(apkResult.byteSize / 1024))
    : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-xl overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <AedLogoMark className="w-8 h-8 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                Build APK Langsung di Web
              </h3>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                {config.appName} · {config.packageId} · v{config.versionName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {/* Active APK Capabilities Summary */}
          <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div>
              <div className="text-slate-500">Unduh Semua File</div>
              <div className="font-semibold text-slate-800 mt-0.5">
                {config.enableUniversalDownloader ? 'Aktif (*/* + Blob)' : 'Standar'}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Izin Pertama Buka</div>
              <div className="font-semibold text-slate-800 mt-0.5">
                {config.promptPermissionsOnFirstLaunch ? 'Otomatis Aktif' : 'Sesuai Fitur'}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Monetisasi Ads</div>
              <div className="font-semibold text-slate-800 mt-0.5">
                {config.adsConfig?.enableAds
                  ? config.adsConfig.adNetwork === 'admob'
                    ? 'Google AdMob'
                    : config.adsConfig.adNetwork === 'custom_script'
                      ? 'Web Ad Script'
                      : 'Sponsor Direct'
                  : 'Tanpa Iklan'}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Tanda Tangan</div>
              <div className="font-semibold text-emerald-700 font-mono tabular-nums mt-0.5">
                RSA-2048 v1+v2+v3
              </div>
            </div>
          </div>
          <div className="space-y-2">
            {steps.map((step) => (
              <div
                key={step.id}
                className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 last:border-0 text-xs"
              >
                <div className="flex items-center gap-2">
                  {step.status === 'running' && (
                    <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin shrink-0" />
                  )}
                  {step.status === 'done' && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  )}
                  {step.status === 'error' && (
                    <AlertCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  )}
                  {step.status === 'pending' && (
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" />
                  )}
                  <span
                    className={
                      step.status === 'pending'
                        ? 'text-slate-400'
                        : 'font-medium text-slate-800'
                    }
                  >
                    {step.label}
                  </span>
                </div>
                {step.detail && (
                  <span className="font-mono text-[11px] text-blue-600 tabular-nums shrink-0">
                    {step.detail}
                  </span>
                )}
              </div>
            ))}
          </div>

          {buildError && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{buildError}</span>
            </div>
          )}

          {apkResult && (
            <div className="space-y-4 pt-1">
              <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    APK Siap Pasang ({apkSizeKb} KB)
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    Telah ditandatangani secara kriptografis (APK Signature v1 +
                    v2 + v3 · AED.RSA · Target SDK {config.targetSdk}) dan siap
                    diinstal langsung di HP Android.
                  </div>
                </div>

                <button
                  type="button"
                  onClick={downloadApk}
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Unduh File APK (.apk)</span>
                </button>
              </div>

              {/* APK GitHub Parity Verification Breakdown */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-[11px]">
                <div className="font-semibold text-slate-900">
                  Verifikasi Struktur & Paritas Build GitHub
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1.5 text-slate-600 font-mono tabular-nums">
                  <span>Isi Arsip: {apkResult.parity.entryCount} berkas</span>
                  <span>Alignment: zipalign 4-byte</span>
                  <span>Target: SDK {apkResult.parity.targetSdk}</span>
                  <span>Skema: {apkResult.parity.signatureSchemes.join('+')}</span>
                  <span>
                    App Links: {apkResult.parity.hasAutoVerifyAppLink ? 'autoVerify' : 'Standar'}
                  </span>
                  <span>
                    Splash: {apkResult.parity.hasSplashAsset ? 'Tersertakan' : 'Ikon'}
                  </span>
                </div>
                <div className="pt-1.5 border-t border-slate-200/80 text-[10px] font-mono text-slate-500 break-all">
                  DN: {apkResult.parity.subjectDn}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadSourceZip}
                  disabled={downloadingSourceZip}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5"
                >
                  <FileArchive className="w-3.5 h-3.5 text-blue-600" />
                  <span>
                    {downloadingSourceZip
                      ? 'Menyiapkan ZIP...'
                      : 'Source Code (.zip)'}
                  </span>
                </button>

                {config.generatedKeystore && (
                  <>
                    <button
                      type="button"
                      onClick={downloadKeystoreOnly}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                      <span>Keystore (.p12)</span>
                    </button>
                    <button
                      type="button"
                      onClick={downloadAssetLinks}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600" />
                      <span>assetlinks.json</span>
                    </button>
                  </>
                )}

                {playIconDataUrl && (
                  <button
                    type="button"
                    onClick={downloadIcon512}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    <span>Ikon 512px (.png)</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="text-[11px] text-slate-500 truncate">
            @ {new Date().getFullYear()}{' '}
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onClose();
              }}
              className="font-semibold text-blue-700 hover:underline"
            >
              Aed Studio Creative
            </a>{' '}
            | All rights reserved
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Tutup
            </button>
            {apkResult && (
              <button
                type="button"
                onClick={downloadApk}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh APK</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
