import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { ICON_PRESETS, SPLASH_PRESETS } from '../../constants/presets';
import type {
  ApkProjectConfig,
  ScreenOrientation,
  SplashImageMode,
} from '../../types/apk';
import { renderIconCanvas, resolveSplashSource } from '../../utils/iconGenerator';

interface AppearanceIconSectionProps {
  config: ApkProjectConfig;
  onChange: (updater: (prev: ApkProjectConfig) => ApkProjectConfig) => void;
  onNotify: (message: string) => void;
}

function safeHexColor(val: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test((val || '').trim()) ? val.trim() : fallback;
}

function isLightHex(val: string): boolean {
  const hex = safeHexColor(val, '#1E3A8A').slice(1);
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

export function AppearanceIconSection({
  config,
  onChange,
  onNotify,
}: AppearanceIconSectionProps) {
  const [squirclePreview, setSquirclePreview] = useState('');
  const [circlePreview, setCirclePreview] = useState('');
  const resolvedSplashSrc = resolveSplashSource(config);
  const lightSplash = isLightHex(config.splashBgColor);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      renderIconCanvas(config, 192, 'squircle'),
      renderIconCanvas(config, 192, 'circle'),
    ])
      .then(([sq, cir]) => {
        if (!cancelled) {
          setSquirclePreview(sq.toDataURL('image/png'));
          setCirclePreview(cir.toDataURL('image/png'));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    config.iconMode,
    config.iconPresetIndex,
    config.iconCustomDataUrl,
    config.iconBgColor,
    config.iconMonogram,
    config.iconPaddingPct,
    config.appName,
  ]);

  const handleIconFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange((prev) => ({
          ...prev,
          iconMode: 'custom',
          iconCustomDataUrl: reader.result as string,
        }));
        onNotify('Ikon aplikasi berhasil diunggah.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSplashFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange((prev) => ({
          ...prev,
          enableSplashScreen: true,
          splashImageMode:
            prev.splashImageMode === 'none' ? 'logo' : prev.splashImageMode,
          splashCustomDataUrl: reader.result as string,
        }));
        onNotify('Gambar Splash Screen berhasil diunggah.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Ikon Aplikasi, Splash Screen & Tampilan Sistem
        </h2>
        <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
          Pilih preset desain modern atau unggah ikon serta layar pembuka (Splash
          Screen) yang langsung disinkronkan ke APK maupun proyek GitHub.
        </p>
      </div>

      <div className="aed-ai-surface rounded-2xl divide-y divide-slate-100">
        {/* 1. Direct App Icon Upload & Designer */}
        <div className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                1. Ikon Aplikasi (App Icon)
              </h3>
              <p className="text-xs text-slate-500">
                Otomatis dikompilasi ke seluruh resolusi mipmap Android & 512px
                Play Store.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-blue-50/80 rounded-lg self-start">
              {(
                [
                  { id: 'custom', label: 'Upload Ikon' },
                  { id: 'preset', label: 'Preset' },
                  { id: 'monogram', label: 'Inisial' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({ ...prev, iconMode: tab.id }))
                  }
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    config.iconMode === tab.id
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:text-blue-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-7 space-y-3.5">
              {/* Quick Upload Button Always Visible */}
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="cursor-pointer px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Gambar Ikon (PNG/JPG/SVG)</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleIconFileUpload}
                    className="hidden"
                  />
                </label>

                {config.iconCustomDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        iconCustomDataUrl: '',
                        iconMode: 'preset',
                      }))
                    }
                    className="px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>

              {config.iconMode === 'preset' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  {ICON_PRESETS.map((preset, idx) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          iconPresetIndex: idx,
                          iconBgColor: preset.bg,
                        }))
                      }
                      className={`p-2 rounded-xl border text-left transition-colors ${
                        config.iconPresetIndex === idx
                          ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <img
                        src={preset.src}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-square object-cover rounded-lg mb-1.5"
                      />
                      <div className="text-[11px] font-semibold text-slate-800 truncate">
                        {preset.label}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {config.iconMode === 'custom' && (
                <div className="grid grid-cols-2 gap-3.5 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Warna Latar Ikon
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={safeHexColor(config.iconBgColor, '#2563EB')}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            iconBgColor: e.target.value,
                          }))
                        }
                        className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={config.iconBgColor}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            iconBgColor: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Margin Ikon ({config.iconPaddingPct}%)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={32}
                      value={config.iconPaddingPct}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          iconPaddingPct: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-blue-600 mt-2"
                    />
                  </div>
                </div>
              )}

              {config.iconMode === 'monogram' && (
                <div className="grid grid-cols-2 gap-3.5 pt-1">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Inisial (Maks. 3 Huruf)
                    </label>
                    <input
                      type="text"
                      maxLength={3}
                      value={config.iconMonogram}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          iconMonogram: e.target.value.toUpperCase(),
                        }))
                      }
                      className="w-full px-3 py-1.5 text-sm font-bold font-mono uppercase bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Warna Latar
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={safeHexColor(config.iconBgColor, '#2563EB')}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            iconBgColor: e.target.value,
                          }))
                        }
                        className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={config.iconBgColor}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            iconBgColor: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Live Icon Preview */}
            <div className="md:col-span-5 flex items-center justify-center gap-6 py-3.5 px-4 bg-blue-50/40 rounded-xl border border-blue-100">
              <div className="text-center">
                {squirclePreview && (
                  <img
                    src={squirclePreview}
                    alt="Squircle"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 mx-auto shadow-xs"
                  />
                )}
                <div className="mt-1.5 text-[11px] font-medium text-slate-700">
                  Squircle
                </div>
              </div>

              <div className="text-center">
                {circlePreview && (
                  <img
                    src={circlePreview}
                    alt="Round"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 mx-auto shadow-xs rounded-full"
                  />
                )}
                <div className="mt-1.5 text-[11px] font-medium text-slate-700">
                  Bulat
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Direct Splash Screen Upload & Configuration */}
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                2. Layar Pembuka (Upload Splash Screen)
              </h3>
              <p className="text-xs text-slate-500">
                Unggah logo tengah atau gambar layar penuh yang muncul saat APK
                dibuka.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.enableSplashScreen}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  enableSplashScreen: e.target.checked,
                }))
              }
              className="aed-switch"
            />
          </div>

          {config.enableSplashScreen && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center pt-1">
              <div className="md:col-span-7 space-y-3.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="cursor-pointer px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0">
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Upload Gambar Splash (PNG/JPG)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleSplashFileUpload}
                      className="hidden"
                    />
                  </label>

                  {(config.splashCustomDataUrl || typeof config.splashPresetIndex === 'number') && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          splashCustomDataUrl: '',
                          splashPresetIndex: null,
                          splashImageMode: 'logo',
                        }))
                      }
                      className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Gunakan Ikon</span>
                    </button>
                  )}
                </div>

                {/* Preset Splash Screen Gallery (9:16) */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-500">
                    Preset Splash Screen Modern (9:16)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {SPLASH_PRESETS.map((preset, idx) => {
                      const active =
                        !config.splashCustomDataUrl &&
                        config.splashPresetIndex === idx;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            onChange((prev) => ({
                              ...prev,
                              enableSplashScreen: true,
                              splashCustomDataUrl: '',
                              splashPresetIndex: idx,
                              splashImageMode: 'cover',
                              splashBgColor: preset.bg,
                            }))
                          }
                          className={`p-1.5 rounded-xl border text-left transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600/20'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <img
                            src={preset.src}
                            alt={preset.label}
                            referrerPolicy="no-referrer"
                            className="w-full h-20 object-cover rounded-lg mb-1.5"
                          />
                          <div className="text-[11px] font-semibold text-slate-800 truncate px-0.5">
                            {preset.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Gaya Tampilan Splash
                    </label>
                    <select
                      value={config.splashImageMode}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          splashImageMode: e.target.value as SplashImageMode,
                        }))
                      }
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      <option value="logo">Logo Tengah + Nama Aplikasi</option>
                      <option value="cover">
                        Gambar Penuh Layar (Full Cover)
                      </option>
                      <option value="none">Hanya Teks Minimalis</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Durasi Tampil ({config.splashDelayMs} ms)
                    </label>
                    <input
                      type="number"
                      step={100}
                      min={400}
                      max={5000}
                      value={config.splashDelayMs}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          splashDelayMs: Math.max(400, Number(e.target.value)),
                        }))
                      }
                      className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Warna Latar Splash
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={safeHexColor(config.splashBgColor, '#1E3A8A')}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            splashBgColor: e.target.value,
                          }))
                        }
                        className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                      />
                      <input
                        type="text"
                        value={config.splashBgColor}
                        onChange={(e) =>
                          onChange((prev) => ({
                            ...prev,
                            splashBgColor: e.target.value,
                          }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Teks Subjudul Splash
                    </label>
                    <input
                      type="text"
                      maxLength={48}
                      value={config.splashTagline}
                      onChange={(e) =>
                        onChange((prev) => ({
                          ...prev,
                          splashTagline: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Crisp Android Phone Frame Live Splash Preview */}
              <div className="md:col-span-5 flex justify-center">
                <div className="w-[152px] h-[270px] rounded-[26px] border-[5px] border-slate-900 bg-slate-900 shadow-sm overflow-hidden flex flex-col items-center justify-center text-center relative">
                  {/* Minimal top speaker notch */}
                  <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-white/30 z-20" />
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <rect
                      width="100%"
                      height="100%"
                      fill={safeHexColor(config.splashBgColor, '#0B1120')}
                    />
                  </svg>
                  {config.splashImageMode === 'cover' && resolvedSplashSrc ? (
                    <>
                      <img
                        src={resolvedSplashSrc}
                        alt="Pratinjau Splash Penuh"
                        referrerPolicy="no-referrer"
                        className="relative z-10 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 z-15 flex flex-col items-center justify-center p-3">
                        {squirclePreview && (
                          <img
                            src={squirclePreview}
                            alt="Ikon Aplikasi"
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-2xl object-contain mb-2 shadow-sm"
                          />
                        )}
                        <div
                          className={`text-[11px] font-bold truncate max-w-[120px] ${
                            lightSplash ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {config.appName}
                        </div>
                        <div
                          className={`text-[9px] truncate max-w-[120px] mt-0.5 ${
                            lightSplash ? 'text-slate-600' : 'text-slate-200/85'
                          }`}
                        >
                          {config.splashTagline}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="relative z-10 p-3 flex flex-col items-center">
                      {config.splashImageMode !== 'none' &&
                        (resolvedSplashSrc || squirclePreview) && (
                          <img
                            src={resolvedSplashSrc || squirclePreview}
                            alt="Logo Splash"
                            referrerPolicy="no-referrer"
                            className="w-12 h-12 rounded-2xl object-contain mb-2 shadow-sm"
                          />
                        )}
                      <div
                        className={`text-[11px] font-bold truncate max-w-[120px] ${
                          lightSplash ? 'text-slate-900' : 'text-white'
                        }`}
                      >
                        {config.appName}
                      </div>
                      <div
                        className={`text-[9px] truncate max-w-[120px] mt-0.5 ${
                          lightSplash ? 'text-slate-600' : 'text-slate-300'
                        }`}
                      >
                        {config.splashTagline}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 3. System Bar Colors & Screen Mode */}
        <div className="p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            3. Warna Sistem & Orientasi Layar
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Warna Aksen Utama
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={safeHexColor(config.primaryColor, '#2563EB')}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      primaryColor: e.target.value,
                    }))
                  }
                  className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={config.primaryColor}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      primaryColor: e.target.value,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Warna Status Bar
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={safeHexColor(config.statusBarColor, '#1E3A8A')}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      statusBarColor: e.target.value,
                    }))
                  }
                  className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={config.statusBarColor}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      statusBarColor: e.target.value,
                    }))
                  }
                  className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Orientasi Layar
              </label>
              <select
                value={config.orientation}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    orientation: e.target.value as ScreenOrientation,
                  }))
                }
                className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
              >
                <option value="portrait">Portrait (Tegak)</option>
                <option value="landscape">Landscape (Mendatar)</option>
                <option value="unspecified">Otomatis Sensor</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/75 hover:bg-blue-50/35 border border-slate-200/80 cursor-pointer transition-colors">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Layar Penuh Imersif
                </div>
                <div className="text-[11px] text-slate-500">
                  Sembunyikan status bar & navigasi Android
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.fullscreenImmersive}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    fullscreenImmersive: e.target.checked,
                  }))
                }
                className="aed-switch"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/75 hover:bg-blue-50/35 border border-slate-200/80 cursor-pointer transition-colors">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Ikon Status Bar Gelap
                </div>
                <div className="text-[11px] text-slate-500">
                  Aktifkan jika warna status bar terang/putih
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.darkStatusBarIcons}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    darkStatusBarIcons: e.target.checked,
                  }))
                }
                className="aed-switch"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
