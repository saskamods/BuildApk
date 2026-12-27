import { useEffect, useState } from 'react';
import {
  BookOpen,
  Code2,
  FolderKanban,
  Globe,
  KeyRound,
  Layers,
  Mail,
  Megaphone,
  MoreHorizontal,
  Palette,
  ShieldCheck,
  X,
} from 'lucide-react';
import { INDUSTRY_PRESETS } from '../constants/presets';
import type { ApkProjectConfig, WorkspaceSection } from '../types/apk';
import { renderIconCanvas } from '../utils/iconGenerator';

interface SidebarNavProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  config: ApkProjectConfig;
  onApplyPreset: (presetId: string) => void;
  savedCount: number;
}

const NAV_ITEMS: Array<{
  id: WorkspaceSection;
  label: string;
  shortLabel: string;
  icon: typeof Globe;
}> = [
  { id: 'identity', label: 'Sumber & URL', shortLabel: 'Sumber', icon: Globe },
  { id: 'appearance', label: 'Ikon & Splash', shortLabel: 'Tampilan', icon: Palette },
  { id: 'engine', label: 'Izin & Unduhan', shortLabel: 'Izin & File', icon: Layers },
  { id: 'ads', label: 'Monetisasi Ads', shortLabel: 'Iklan Ads', icon: Megaphone },
  { id: 'security', label: 'Keamanan & CBT', shortLabel: 'Proteksi', icon: ShieldCheck },
  { id: 'signing', label: 'Keystore v1+v2+v3', shortLabel: 'Keystore', icon: KeyRound },
  { id: 'source', label: 'Kode Kotlin', shortLabel: 'Kotlin', icon: Code2 },
  { id: 'projects', label: 'Proyek Saya', shortLabel: 'Proyek', icon: FolderKanban },
  { id: 'guides', label: 'Panduan & FAQ', shortLabel: 'Panduan', icon: BookOpen },
  { id: 'contact', label: 'Info & Kontak', shortLabel: 'Kontak', icon: Mail },
];

const MOBILE_PRIMARY_IDS: WorkspaceSection[] = [
  'identity',
  'appearance',
  'engine',
  'ads',
];

export function SidebarNav({
  activeSection,
  onSelectSection,
  config,
  onApplyPreset,
  savedCount,
}: SidebarNavProps) {
  const [miniIconUrl, setMiniIconUrl] = useState('');
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    renderIconCanvas(config, 96, 'squircle')
      .then((canvas) => {
        if (!cancelled) {
          setMiniIconUrl(canvas.toDataURL('image/png'));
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

  const isSecondaryActive = !MOBILE_PRIMARY_IDS.includes(activeSection);

  return (
    <>
      {/* Desktop APK Studio Dock */}
      <aside className="hidden lg:flex w-60 shrink-0 bg-white border-r border-slate-200/90 flex-col justify-between">
        <div className="p-4 space-y-5">
          {/* Live APK App Identity Card */}
          <div className="aed-ai-banner rounded-xl p-3.5">
            <div className="flex items-center gap-3">
              {miniIconUrl ? (
                <img
                  src={miniIconUrl}
                  alt={config.appName}
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 rounded-xl shrink-0 shadow-xs"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-blue-600 shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 truncate">
                  {config.appName || 'AedKacrut'}
                </div>
                <div className="text-[11px] font-mono text-blue-700 truncate">
                  {config.packageId}
                </div>
              </div>
            </div>
            <div className="mt-2.5 pt-2 border-t border-blue-200/50 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-600 font-mono tabular-nums">
              <span>v{config.versionName}</span>
              <span aria-hidden="true">·</span>
              <span>SDK {config.targetSdk}</span>
              <span aria-hidden="true">·</span>
              <span>
                {config.adsConfig?.enableAds ? 'Ads Aktif' : 'Semua File'}
              </span>
            </div>
          </div>

          {/* APK Studio Navigation Menu */}
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-[13px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'projects' && (
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        active ? 'text-blue-100' : 'text-slate-400'
                      }`}
                    >
                      {savedCount}
                    </span>
                  )}
                  {item.id === 'ads' && config.adsConfig?.enableAds && (
                    <span
                      className={`text-[10px] font-mono ${
                        active ? 'text-blue-100' : 'text-blue-600'
                      }`}
                    >
                      ON
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Quick APK Presets */}
          <div className="pt-3.5 border-t border-slate-100">
            <div className="px-2 mb-2 text-[11px] font-semibold text-slate-400">
              Preset Aplikasi APK
            </div>
            <div className="space-y-1">
              {INDUSTRY_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-blue-50/70 transition-colors group"
                >
                  <div className="text-xs font-semibold text-slate-700 group-hover:text-blue-700 transition-colors">
                    {preset.name}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {preset.category}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100">
          <div className="text-center space-y-0.5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onSelectSection('identity');
              }}
              className="text-[11px] font-semibold text-slate-700 hover:text-blue-700 block truncate transition-colors"
            >
              Aed Studio Apk
            </a>
            <div className="text-[10px] text-slate-400 truncate">
              @ {new Date().getFullYear()} Aed Studio Creative | All rights reserved
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Native-App Bottom Thumb Bar (5 ergonomic 44px+ hitboxes) */}
      <nav
        aria-label="Navigasi Aplikasi Mobile"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-15 bg-white/95 backdrop-blur-xs border-t border-blue-100 grid grid-cols-5 px-1"
      >
        {NAV_ITEMS.filter((item) => MOBILE_PRIMARY_IDS.includes(item.id)).map(
          (item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMoreSheetOpen(false);
                  onSelectSection(item.id);
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.shortLabel}</span>
              </button>
            );
          }
        )}

        <button
          type="button"
          onClick={() => setMoreSheetOpen((v) => !v)}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isSecondaryActive || moreSheetOpen
              ? 'text-blue-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <MoreHorizontal className="w-4 h-4 shrink-0" />
          <span>Lainnya</span>
        </button>
      </nav>

      {/* Mobile Bottom Sheet for Secondary Modules & Quick Presets */}
      {moreSheetOpen && (
        <div className="lg:hidden fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-xs flex items-end">
          <div className="w-full bg-white rounded-t-2xl border-t border-blue-100 p-4 pb-20 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                Modul Studio & Proyek
              </span>
              <button
                type="button"
                onClick={() => setMoreSheetOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.filter(
                (item) => !MOBILE_PRIMARY_IDS.includes(item.id)
              ).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setMoreSheetOpen(false);
                    }}
                    className={`min-h-[44px] px-3 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center gap-2.5 ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50/80 text-slate-700 border-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <div className="text-[11px] font-semibold text-slate-400 mb-2">
                Terapkan Preset Cepat
              </div>
              <div className="grid grid-cols-2 gap-2">
                {INDUSTRY_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onApplyPreset(preset.id);
                      setMoreSheetOpen(false);
                    }}
                    className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 text-left"
                  >
                    <div className="text-xs font-semibold text-slate-800 truncate">
                      {preset.name}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {preset.category}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
