import { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AED_DEFAULT_URL } from '../../constants/presets';
import type { ApkProjectConfig, BottomNavItem, EngineType } from '../../types/apk';

interface EngineNativeSectionProps {
  config: ApkProjectConfig;
  onChange: (updater: (prev: ApkProjectConfig) => ApkProjectConfig) => void;
  onNotify?: (message: string) => void;
}

const ENGINE_OPTIONS: Array<{
  id: EngineType;
  title: string;
  desc: string;
}> = [
  {
    id: 'webview',
    title: 'WebView Hybrid',
    desc: 'Direkomendasikan · Unduh semua file & iklan',
  },
  {
    id: 'twa',
    title: 'Chrome TWA',
    desc: 'Berbasis Chrome perangkat',
  },
  {
    id: 'kiosk',
    title: 'Mode Kiosk / Ujian',
    desc: 'Kunci layar satu aplikasi',
  },
];

const CORE_PERMISSIONS = [
  { key: 'storageMedia', label: 'Penyimpanan & File' },
  { key: 'notifications', label: 'Notifikasi Unduhan' },
  { key: 'camera', label: 'Kamera Foto / QR' },
  { key: 'geolocation', label: 'Lokasi GPS' },
] as const;

const EXTRA_PERMISSIONS = [
  { key: 'microphone', label: 'Mikrofon' },
  { key: 'vibrate', label: 'Getar' },
  { key: 'biometric', label: 'Biometrik' },
  { key: 'bluetoothPrint', label: 'Bluetooth Print' },
] as const;

const CORE_FEATURES = [
  {
    key: 'pullToRefresh',
    title: 'Swipe Pull-to-Refresh',
    desc: 'Tarik ke bawah untuk muat ulang halaman',
  },
  {
    key: 'enableFileUploadCamera',
    title: 'Upload File & Kamera',
    desc: 'Pilih file dari perangkat atau kamera',
  },
  {
    key: 'enableExternalDeepLinks',
    title: 'Link WhatsApp & Aplikasi Luar',
    desc: 'Buka wa.me, tel:, mailto:, dan intent://',
  },
  {
    key: 'enableZoomControls',
    title: 'Pinch-to-Zoom',
    desc: 'Perbesar tampilan dengan dua jari',
  },
] as const;

export function EngineNativeSection({
  config,
  onChange,
  onNotify,
}: EngineNativeSectionProps) {
  const [showOptional, setShowOptional] = useState(false);

  const enableOptimalDownloadPermissions = () => {
    onChange((prev) => ({
      ...prev,
      enableUniversalDownloader: true,
      enableJsBridge: true,
      promptPermissionsOnFirstLaunch: true,
      showPermissionRationaleDialog: true,
      permissions: {
        ...prev.permissions,
        storageMedia: true,
        notifications: true,
      },
    }));
    onNotify?.('Setelan unduhan semua file & izin awal diaktifkan.');
  };

  const addNavItem = () => {
    if (config.bottomNavItems.length >= 5) return;
    const nextItem: BottomNavItem = {
      id: `nav-${Date.now()}`,
      label: 'Menu',
      url: config.targetUrl || AED_DEFAULT_URL,
      iconName: 'compass',
    };
    onChange((prev) => ({
      ...prev,
      bottomNavItems: [...prev.bottomNavItems, nextItem],
    }));
  };

  const updateNavItem = (id: string, patch: Partial<BottomNavItem>) => {
    onChange((prev) => ({
      ...prev,
      bottomNavItems: prev.bottomNavItems.map((it) =>
        it.id === id ? { ...it, ...patch } : it
      ),
    }));
  };

  const removeNavItem = (id: string) => {
    onChange((prev) => ({
      ...prev,
      bottomNavItems: prev.bottomNavItems.filter((it) => it.id !== id),
    }));
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">
          Izin Awal & Pengunduh File
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Atur izin saat aplikasi pertama dibuka dan pengunduh semua jenis file
          (Android 6.0 – 17 / API 37).
        </p>
      </div>

      {/* Main Card: Universal Downloader & First-Launch Permissions */}
      <div className="aed-ai-surface rounded-2xl overflow-hidden divide-y divide-slate-100">
        <div className="p-4 sm:p-5 aed-ai-banner flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Download className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Pengunduh Semua File & Izin Pertama Dibuka</span>
            </h3>
            <p className="text-xs text-slate-600">
              Mendukung HTTP/HTTPS, <code className="font-mono">blob:</code>,{' '}
              <code className="font-mono">data:</code>,{' '}
              <code className="font-mono">window.open</code>, serta atribut{' '}
              <code className="font-mono">download</code> langsung ke folder{' '}
              <strong>Download</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={enableOptimalDownloadPermissions}
            className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Setelan Optimal</span>
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:border-blue-200 cursor-pointer transition-colors">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Pengunduh Semua Jenis File
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  PDF, ZIP, APK, Dokumen, Media, Blob & Data URI
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.enableUniversalDownloader}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  onChange((prev) => ({
                    ...prev,
                    enableUniversalDownloader: enabled,
                    enableJsBridge: enabled ? true : prev.enableJsBridge,
                  }));
                }}
                className="aed-switch"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:border-blue-200 cursor-pointer transition-colors">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Minta Izin Saat Pertama Dibuka
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Pop-up izin muncul sekali setelah APK dipasang
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.promptPermissionsOnFirstLaunch}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    promptPermissionsOnFirstLaunch: e.target.checked,
                  }))
                }
                className="aed-switch"
              />
            </label>
          </div>

          {config.promptPermissionsOnFirstLaunch && (
            <div className="p-3.5 rounded-xl bg-blue-50/35 border border-blue-100 space-y-3">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                  <span className="text-xs font-semibold text-slate-800">
                    Dialog Penjelasan Sebelum Pop-up Sistem
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.showPermissionRationaleDialog}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      showPermissionRationaleDialog: e.target.checked,
                    }))
                  }
                  className="aed-switch"
                />
              </label>

              {config.showPermissionRationaleDialog && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    maxLength={48}
                    value={config.permissionDialogTitle}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        permissionDialogTitle: e.target.value,
                      }))
                    }
                    placeholder="Judul dialog izin"
                    aria-label="Judul dialog izin"
                    className="md:col-span-5 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    maxLength={160}
                    value={config.permissionDialogMessage}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        permissionDialogMessage: e.target.value,
                      }))
                    }
                    placeholder="Pesan penjelasan izin"
                    aria-label="Pesan penjelasan izin"
                    className="md:col-span-7 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                  />
                </div>
              )}
            </div>
          )}

          {/* Core Permissions Only */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-slate-800">
              Izin Utama Perangkat
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {CORE_PERMISSIONS.map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-200 cursor-pointer transition-colors"
                >
                  <span className="font-medium text-slate-700 truncate">
                    {perm.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={config.permissions[perm.key]}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        permissions: {
                          ...prev.permissions,
                          [perm.key]: e.target.checked,
                        },
                      }))
                    }
                    className="aed-switch"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mode Mesin & Fitur Utama */}
      <div className="aed-ai-surface rounded-2xl divide-y divide-slate-100">
        <div className="p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Mode Mesin Aplikasi
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {ENGINE_OPTIONS.map((eng) => {
              const selected = config.engine === eng.id;
              return (
                <button
                  key={eng.id}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, engine: eng.id }))
                  }
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'border-blue-600 bg-blue-50/50'
                      : 'border-slate-200 hover:border-blue-200 bg-white'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">
                    {eng.title}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {eng.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Fitur Native Utama
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CORE_FEATURES.map((feat) => (
              <label
                key={feat.key}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/60 border border-slate-200/70 hover:border-blue-200 cursor-pointer transition-colors"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    {feat.title}
                  </div>
                  <div className="text-[11px] text-slate-500">{feat.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={config[feat.key]}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      [feat.key]: e.target.checked,
                    }))
                  }
                  className="aed-switch"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Single Clean Collapsible Optional Drawer */}
        <div className="p-4 sm:p-5">
          <button
            type="button"
            onClick={() => setShowOptional((v) => !v)}
            className="w-full flex items-center justify-between text-left text-xs font-semibold text-slate-700 hover:text-blue-700 transition-colors"
          >
            <span>Pengaturan Tambahan (Opsional)</span>
            {showOptional ? (
              <ChevronUp className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" />
            )}
          </button>

          {showOptional && (
            <div className="mt-4 space-y-5 pt-4 border-t border-slate-100">
              {/* Extra Permissions */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-800">
                  Izin Perangkat Tambahan
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {EXTRA_PERMISSIONS.map((perm) => (
                    <label
                      key={perm.key}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 cursor-pointer"
                    >
                      <span className="font-medium text-slate-700 truncate">
                        {perm.label}
                      </span>
                      <input
                        type="checkbox"
                        checked={config.permissions[perm.key]}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            permissions: {
                              ...prev.permissions,
                              [perm.key]: e.target.checked,
                            },
                          }))
                        }
                        className="aed-switch"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Bottom Navigation */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">
                      Navigasi Bawah Native (Maks. 5 Tab)
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.enableBottomNav}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        enableBottomNav: e.target.checked,
                      }))
                    }
                    className="aed-switch"
                  />
                </div>

                {config.enableBottomNav && (
                  <div className="space-y-2">
                    {config.bottomNavItems.map((item) => (
                      <div
                        key={item.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <select
                          value={item.iconName}
                          onChange={(e) =>
                            updateNavItem(item.id, {
                              iconName: e.target.value as BottomNavItem['iconName'],
                            })
                          }
                          className="sm:col-span-3 px-2.5 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        >
                          <option value="home">Beranda</option>
                          <option value="compass">Eksplorasi</option>
                          <option value="shopping-bag">Layanan</option>
                          <option value="bell">Info</option>
                          <option value="user">Profil</option>
                        </select>
                        <input
                          type="text"
                          maxLength={16}
                          value={item.label}
                          onChange={(e) =>
                            updateNavItem(item.id, { label: e.target.value })
                          }
                          placeholder="Label"
                          className="sm:col-span-3 px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                        />
                        <input
                          type="url"
                          value={item.url}
                          onChange={(e) =>
                            updateNavItem(item.id, { url: e.target.value })
                          }
                          placeholder="https://aedkacrut.pages.dev/"
                          className="sm:col-span-5 px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                        />
                        <button
                          type="button"
                          onClick={() => removeNavItem(item.id)}
                          disabled={config.bottomNavItems.length <= 1}
                          className="sm:col-span-1 p-2 text-slate-400 hover:text-red-600 disabled:opacity-30 flex justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    {config.bottomNavItems.length < 5 && (
                      <button
                        type="button"
                        onClick={addNavItem}
                        className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl inline-flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Tab</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Advanced UA / Offline / CSS / JS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Custom User-Agent
                  </label>
                  <input
                    type="text"
                    value={config.customUserAgent}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        customUserAgent: e.target.value,
                      }))
                    }
                    placeholder="Standar Chrome Android"
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Judul Halaman Offline
                  </label>
                  <input
                    type="text"
                    value={config.offlineTitle}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        offlineTitle: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    CSS Kustom
                  </label>
                  <textarea
                    rows={2}
                    value={config.injectedCss}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        injectedCss: e.target.value,
                      }))
                    }
                    placeholder=".banner { display: none; }"
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    JavaScript Kustom
                  </label>
                  <textarea
                    rows={2}
                    value={config.injectedJs}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        injectedJs: e.target.value,
                      }))
                    }
                    placeholder="console.log('Ready');"
                    className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
