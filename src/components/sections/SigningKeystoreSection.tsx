import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  KeyRound,
  Loader2,
} from 'lucide-react';
import type { ApkProjectConfig } from '../../types/apk';
import { generateBrowserKeystore } from '../../utils/clientApkEngine';

interface SigningKeystoreSectionProps {
  config: ApkProjectConfig;
  onChange: (updater: (prev: ApkProjectConfig) => ApkProjectConfig) => void;
  onNotify: (message: string) => void;
}

export function SigningKeystoreSection({
  config,
  onChange,
  onNotify,
}: SigningKeystoreSectionProps) {
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const handleGenerateKeystore = async () => {
    setGenerating(true);
    setError('');
    try {
      const generated = await generateBrowserKeystore(
        config.keystoreInfo,
        config.packageId
      );

      onChange((prev) => ({
        ...prev,
        generatedKeystore: generated,
      }));
      onNotify(`Keystore ${generated.alias}.p12 berhasil dibuat.`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membuat sertifikat Keystore RSA-2048.';
      setError(msg);
    } finally {
      setGenerating(false);
    }
  };

  const downloadKeystoreP12 = () => {
    const ks = config.generatedKeystore;
    if (!ks) return;
    const binary = atob(ks.base64P12);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/x-pkcs12' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = ks.fileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const downloadAssetLinks = () => {
    const ks = config.generatedKeystore;
    if (!ks) return;
    const blob = new Blob([ks.assetLinksJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'assetlinks.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} disalin.`);
    } catch {
      onNotify('Gagal menyalin teks.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Keystore RSA-2048 & Tanda Tangan APK (v1 + v2 + v3)
        </h2>
        <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
          Buat kunci tanda tangan rilis PKCS#12 (.p12) beserta sertifikat{' '}
          <code className="font-mono text-blue-700">META-INF/AED.RSA</code> dan
          blok tanda tangan penuh v1 + v2 + v3.
        </p>
      </div>

      <div className="aed-ai-surface rounded-2xl divide-y divide-slate-100">
        <div className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Identitas Sertifikat Keystore
              </h3>
              <p className="text-xs text-slate-500">
                Standar Google Play minimal masa aktif 25 tahun.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateKeystore}
              disabled={generating}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 self-start"
            >
              {generating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <KeyRound className="w-3.5 h-3.5" />
              )}
              <span>
                {generating
                  ? 'Membuat Kunci...'
                  : config.generatedKeystore
                    ? 'Buat Ulang Keystore'
                    : 'Buat Keystore RSA-2048'}
              </span>
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs text-red-600">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Key Alias
              </label>
              <input
                type="text"
                value={config.keystoreInfo.alias}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      alias: e.target.value,
                    },
                  }))
                }
                className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Password Keystore
              </label>
              <input
                type="text"
                value={config.keystoreInfo.storePassword}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      storePassword: e.target.value,
                    },
                  }))
                }
                className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Masa Aktif (Tahun)
              </label>
              <input
                type="number"
                min={25}
                max={50}
                value={config.keystoreInfo.validityYears}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      validityYears: Math.max(25, Number(e.target.value)),
                    },
                  }))
                }
                className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nama Pengembang (CN)
              </label>
              <input
                type="text"
                value={config.keystoreInfo.commonName}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      commonName: e.target.value,
                    },
                  }))
                }
                placeholder="Aedkacrut"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Unit Organisasi (OU)
              </label>
              <input
                type="text"
                value={config.keystoreInfo.organizationalUnit}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      organizationalUnit: e.target.value,
                    },
                  }))
                }
                placeholder="Aed Studio Apk"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Organisasi (O)
              </label>
              <input
                type="text"
                value={config.keystoreInfo.organization}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      organization: e.target.value,
                    },
                  }))
                }
                placeholder="Aedkacrut"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kota / Kecamatan (L)
              </label>
              <input
                type="text"
                value={config.keystoreInfo.locality}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      locality: e.target.value,
                    },
                  }))
                }
                placeholder="Malangbong"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kabupaten / Wilayah (ST)
              </label>
              <input
                type="text"
                value={config.keystoreInfo.state}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      state: e.target.value,
                    },
                  }))
                }
                placeholder="Garut"
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Kode Negara (C)
              </label>
              <input
                type="text"
                maxLength={2}
                value={config.keystoreInfo.country}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    keystoreInfo: {
                      ...prev.keystoreInfo,
                      country: e.target.value.toUpperCase(),
                    },
                  }))
                }
                placeholder="ID"
                className="w-full px-3 py-1.5 text-xs font-mono uppercase text-center bg-white border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="p-2.5 bg-blue-50/40 border border-blue-100 rounded-lg text-[11px] text-slate-600">
            <span className="font-semibold text-slate-700">
              Format Subject DN (META-INF/AED.RSA):{' '}
            </span>
            <code className="font-mono text-blue-800 break-all">
              {`CN=${config.keystoreInfo.commonName || 'Aedkacrut'}, OU=${config.keystoreInfo.organizationalUnit || 'Aed Studio Apk'}, O=${config.keystoreInfo.organization || 'Aedkacrut'}, L=${config.keystoreInfo.locality || 'Malangbong'}, ST=${config.keystoreInfo.state || 'Garut'}, C=${(config.keystoreInfo.country || 'ID').toUpperCase().slice(0, 2) || 'ID'}`}
            </code>
          </div>
        </div>

        {config.generatedKeystore ? (
          <div className="p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Keystore Rilis Siap Digunakan</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={downloadKeystoreP12}
                  className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{config.generatedKeystore.fileName}</span>
                </button>
                <button
                  type="button"
                  onClick={downloadAssetLinks}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>assetlinks.json</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-600">
                  SHA-256 Fingerprint
                </span>
                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      config.generatedKeystore!.sha256Fingerprint,
                      'SHA-256'
                    )
                  }
                  className="text-blue-600 hover:text-blue-700 font-medium inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  <span>Salin</span>
                </button>
              </div>
              <div className="p-2.5 bg-blue-50/40 border border-blue-100 rounded-lg font-mono text-[11px] text-slate-800 break-all tabular-nums">
                {config.generatedKeystore.sha256Fingerprint}
              </div>

              <div className="pt-1 flex items-center justify-between">
                <span className="font-medium text-slate-600">
                  Identitas Sertifikat (META-INF/AED.RSA)
                </span>
                <span className="font-mono text-[11px] text-emerald-700">
                  Skema v1 + v2 + v3
                </span>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200/80 rounded-lg font-mono text-[11px] text-slate-700 break-all">
                {config.generatedKeystore.subjectDn}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-5 text-xs text-slate-500">
            Keystore akan dibuat otomatis oleh <strong>Aed Studio Apk</strong>{' '}
            saat Anda menekan tombol <strong>Bangun APK</strong>, atau klik
            tombol di atas untuk membuatnya sekarang.
          </div>
        )}
      </div>
    </div>
  );
}
