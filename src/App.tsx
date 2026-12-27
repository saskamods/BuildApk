/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Smartphone } from 'lucide-react';
import { BuildExportModal } from './components/BuildExportModal';
import {
  CookieConsentBanner,
  type CookieConsentChoice,
} from './components/CookieConsentBanner';
import { SidebarNav } from './components/SidebarNav';
import { SECTION_SLUGS, SiteFooter } from './components/SiteFooter';
import { TopBar } from './components/TopBar';
import { AdsMonetizationSection } from './components/sections/AdsMonetizationSection';
import { AppearanceIconSection } from './components/sections/AppearanceIconSection';
import { EngineNativeSection } from './components/sections/EngineNativeSection';
import { GuidesFaqSection } from './components/sections/GuidesFaqSection';
import { IdentitySourceSection } from './components/sections/IdentitySourceSection';
import { LegalTrustSection } from './components/sections/LegalTrustSection';
import { ProjectsHistorySection } from './components/sections/ProjectsHistorySection';
import { SecurityKioskSection } from './components/sections/SecurityKioskSection';
import { SigningKeystoreSection } from './components/sections/SigningKeystoreSection';
import { SourceInspectorSection } from './components/sections/SourceInspectorSection';
import {
  AED_DEFAULT_URL,
  createDefaultProject,
  INDUSTRY_PRESETS,
} from './constants/presets';
import type {
  ApkProjectConfig,
  GeneratedKeystore,
  LocalBundleFile,
  WorkspaceSection,
} from './types/apk';

const STORAGE_KEY = 'aed_studio_apk_projects_v5';
const PREV_STORAGE_KEY = 'aed_studio_apk_projects_v4';
const PREV_V3_STORAGE_KEY = 'aed_studio_apk_projects_v3';
const LEGACY_STORAGE_KEY = 'aed_studio_apk_projects_v2';
const COOKIE_CONSENT_KEY = 'aed_studio_cookie_consent_v1';
const THEME_STORAGE_KEY = 'aed_studio_theme';

const STEP_FLOW: { id: WorkspaceSection; label: string }[] = [
  { id: 'identity', label: '1. Web & Nama' },
  { id: 'appearance', label: '2. Ikon & Splash' },
  { id: 'engine', label: '3. Izin & Unduh' },
  { id: 'ads', label: '4. Monetisasi Ads' },
  { id: 'security', label: '5. Keamanan' },
  { id: 'signing', label: '6. Keystore v1-v3' },
];

const SECTION_TITLES: Record<WorkspaceSection, string> = {
  identity: 'Aed Studio Apk — Studio Konversi Web ke APK Android Modern',
  appearance: 'Desain Ikon & Splash Screen APK — Aed Studio Apk',
  engine: 'Izin Pertama Dibuka & Pengunduh Semua File — Aed Studio Apk',
  ads: 'Monetisasi Iklan Google AdMob & Web Ads — Aed Studio Apk',
  security: 'Keamanan Aplikasi & Mode CBT Exambro — Aed Studio Apk',
  signing: 'Keystore RSA-2048 & Tanda Tangan v1+v2+v3 — Aed Studio Apk',
  source: 'Inspeksi Kode Sumber Kotlin & AndroidManifest — Aed Studio Apk',
  projects: 'Manajemen Proyek Tersimpan — Aed Studio Apk',
  guides: 'Panduan & Dokumentasi Developer Android Web — Aed Studio Apk',
  faq: 'Pusat Bantuan & Tanya Jawab (FAQ) — Aed Studio Apk',
  about: 'Tentang Kami — Aed Studio Apk | AEDKACRUT',
  privacy: 'Kebijakan Privasi (Privacy Policy) — Aed Studio Apk',
  terms: 'Syarat & Ketentuan Layanan — Aed Studio Apk',
  disclaimer: 'Penafian Resmi (Disclaimer) — Aed Studio Apk',
  contact: 'Hubungi Kami (saskamods@gmail.com) — Aed Studio Apk',
};

function getAppBasePath(): string {
  const raw = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
  return raw === '/' ? '' : raw;
}

function resolveInitialSectionFromUrl(): WorkspaceSection {
  if (typeof window === 'undefined') return 'identity';
  const basePath = getAppBasePath();
  const rawPath = window.location.pathname;
  const strippedPath =
    basePath && rawPath.toLowerCase().startsWith(basePath.toLowerCase())
      ? rawPath.slice(basePath.length)
      : rawPath;
  const path = strippedPath.toLowerCase().replace(/\/+$/, '') || '/';
  const hash = window.location.hash.toLowerCase().replace(/^#/, '');

  const pathMap: Record<string, WorkspaceSection> = {
    '/panduan': 'guides',
    '/artikel': 'guides',
    '/faq': 'faq',
    '/tentang-kami': 'about',
    '/about': 'about',
    '/kebijakan-privasi': 'privacy',
    '/privacy': 'privacy',
    '/privacy-policy': 'privacy',
    '/syarat-ketentuan': 'terms',
    '/terms': 'terms',
    '/disclaimer': 'disclaimer',
    '/penafian': 'disclaimer',
    '/kontak': 'contact',
    '/hubungi-kami': 'contact',
    '/contact': 'contact',
  };

  if (pathMap[path]) return pathMap[path];

  const hashMap: Record<string, WorkspaceSection> = {
    appearance: 'appearance',
    engine: 'engine',
    ads: 'ads',
    security: 'security',
    signing: 'signing',
    source: 'source',
    projects: 'projects',
    panduan: 'guides',
    guides: 'guides',
    faq: 'faq',
    'tentang-kami': 'about',
    about: 'about',
    'kebijakan-privasi': 'privacy',
    privacy: 'privacy',
    'syarat-ketentuan': 'terms',
    terms: 'terms',
    disclaimer: 'disclaimer',
    kontak: 'contact',
    contact: 'contact',
  };

  if (hashMap[hash]) return hashMap[hash];
  return 'identity';
}

function createSeedProjects(): ApkProjectConfig[] {
  const base = createDefaultProject();
  const posPreset = INDUSTRY_PRESETS.find((p) => p.id === 'commerce-pos')!;
  const cbtPreset = INDUSTRY_PRESETS.find((p) => p.id === 'cbt-exambro')!;

  const posProject: ApkProjectConfig = {
    ...posPreset.apply(createDefaultProject()),
    id: 'proj-aed-pos',
    appName: 'AedKacrut Store',
    packageId: 'com.aedkacrut.store',
    targetUrl: AED_DEFAULT_URL,
    versionName: '2.1.0',
    versionCode: 2,
    updatedAt: new Date(Date.now() - 86400000).toISOString(),
  };

  const cbtProject: ApkProjectConfig = {
    ...cbtPreset.apply(createDefaultProject()),
    id: 'proj-aed-cbt',
    appName: 'AedKacrut Exambro',
    packageId: 'com.aedkacrut.exambro',
    targetUrl: AED_DEFAULT_URL,
    versionName: '3.1.0',
    versionCode: 3,
    updatedAt: new Date(Date.now() - 172800000).toISOString(),
  };

  return [{ ...base, id: 'proj-aed-main' }, posProject, cbtProject];
}

function normalizeSavedProject(
  rawProj: Partial<ApkProjectConfig>
): ApkProjectConfig {
  const def = createDefaultProject();
  const rawKsInfo = rawProj.keystoreInfo;
  const migratedCommonName =
    !rawKsInfo?.commonName || rawKsInfo.commonName === 'aedkacrut'
      ? 'Aedkacrut'
      : rawKsInfo.commonName;
  const migratedOrgUnit =
    !rawKsInfo?.organizationalUnit
      ? 'Aed Studio Apk'
      : rawKsInfo.organizationalUnit;
  const migratedOrg =
    !rawKsInfo?.organization ||
    rawKsInfo.organization === 'aedkacrut' ||
    rawKsInfo.organization === 'AEDKACRUT'
      ? 'Aedkacrut'
      : rawKsInfo.organization;
  const migratedLocality =
    !rawKsInfo?.locality ||
    /^jakarta$/i.test(rawKsInfo.locality) ||
    /dki\s*jakarta/i.test(rawKsInfo.locality)
      ? 'Malangbong'
      : rawKsInfo.locality;
  const migratedState =
    !rawKsInfo?.state ||
    /dki\s*jakarta/i.test(rawKsInfo.state) ||
    /^jakarta$/i.test(rawKsInfo.state) ||
    /^malangbong$/i.test(rawKsInfo.state)
      ? 'Garut'
      : rawKsInfo.state;

  const existingKs = rawProj.generatedKeystore || null;
  const existingDn = existingKs?.subjectDn || '';
  const cleanGeneratedKs =
    existingKs &&
    (/jakarta/i.test(existingDn) ||
      /ST=Malangbong/i.test(existingDn) ||
      existingDn.includes('CN=aedkacrut') ||
      existingDn.includes('O=aedkacrut'))
      ? null
      : existingKs;

  const isDefaultSeedId =
    rawProj.id === 'proj-aed-main' ||
    rawProj.id === 'proj-aed-pos' ||
    rawProj.id === 'proj-aed-cbt';
  const resolvedTargetSdk =
    !rawProj.targetSdk || (isDefaultSeedId && rawProj.targetSdk < 37)
      ? 37
      : rawProj.targetSdk;

  return {
    ...def,
    ...rawProj,
    targetSdk: resolvedTargetSdk,
    iconPresetIndex:
      typeof rawProj.iconPresetIndex === 'number' &&
      rawProj.iconPresetIndex >= 0 &&
      rawProj.iconPresetIndex < 4
        ? rawProj.iconPresetIndex
        : 0,
    splashPresetIndex:
      rawProj.splashPresetIndex === null
        ? null
        : typeof rawProj.splashPresetIndex === 'number'
          ? Math.max(0, Math.min(1, rawProj.splashPresetIndex))
          : rawProj.splashCustomDataUrl
            ? null
            : 0,
    permissions: {
      ...def.permissions,
      ...(rawProj.permissions || {}),
    },
    keystoreInfo: {
      ...def.keystoreInfo,
      ...(rawKsInfo || {}),
      commonName: migratedCommonName,
      organizationalUnit: migratedOrgUnit,
      organization: migratedOrg,
      locality: migratedLocality,
      state: migratedState,
    },
    generatedKeystore: cleanGeneratedKs,
    adsConfig: {
      ...def.adsConfig,
      ...(rawProj.adsConfig || {}),
    },
    bottomNavItems:
      Array.isArray(rawProj.bottomNavItems) && rawProj.bottomNavItems.length > 0
        ? rawProj.bottomNavItems
        : def.bottomNavItems,
  };
}

export default function App() {
  const [projects, setProjects] = useState<ApkProjectConfig[]>(() => {
    try {
      const raw =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem(PREV_STORAGE_KEY) ||
        localStorage.getItem(PREV_V3_STORAGE_KEY) ||
        localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ApkProjectConfig>[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(normalizeSavedProject);
        }
      }
    } catch {
      // Fallback to clean seed projects
    }
    return createSeedProjects();
  });

  const [activeId, setActiveId] = useState<string>(() => projects[0].id);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>(() =>
    resolveInitialSectionFromUrl()
  );
  const [bundleFiles, setBundleFiles] = useState<LocalBundleFile[]>([]);
  const [buildModalOpen, setBuildModalOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // Fallback to light theme
    }
    return 'light';
  });
  const [toastMessage, setToastMessage] = useState('');
  const [cookieBannerVisible, setCookieBannerVisible] = useState<boolean>(() => {
    try {
      return !localStorage.getItem(COOKIE_CONSENT_KEY);
    } catch {
      return false;
    }
  });

  const activeProject =
    projects.find((p) => p.id === activeId) || projects[0];

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage quota warnings when large custom images exist
    }
  }, [projects]);

  useEffect(() => {
    document.title = SECTION_TITLES[activeSection] || SECTION_TITLES.identity;
  }, [activeSection]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage error
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setActiveSection(resolveInitialSectionFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? '' : prev));
    }, 2800);
  }, []);

  const navigateSection = useCallback((section: WorkspaceSection) => {
    setActiveSection(section);
    try {
      const basePath = getAppBasePath();
      const slug = SECTION_SLUGS[section];
      if (slug) {
        const targetPath = `${basePath}${slug}`;
        if (window.location.pathname !== targetPath || window.location.hash) {
          window.history.pushState({}, '', targetPath);
        }
      } else {
        const targetRoot = `${basePath}/`;
        if (window.location.pathname !== targetRoot || window.location.hash !== `#${section}`) {
          window.history.pushState({}, '', `${targetRoot}#${section}`);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      // Ignore history errors in restricted sandboxes
    }
  }, []);

  const handleCookieConsent = useCallback(
    (choice: CookieConsentChoice) => {
      try {
        localStorage.setItem(
          COOKIE_CONSENT_KEY,
          JSON.stringify({ choice, updatedAt: new Date().toISOString() })
        );
      } catch {
        // Ignore storage write error
      }
      setCookieBannerVisible(false);
      notify(
        choice === 'accepted_all'
          ? 'Preferensi cookie & privasi disimpan.'
          : 'Mode cookie esensial diaktifkan.'
      );
    },
    [notify]
  );

  const updateActiveConfig = useCallback(
    (updater: (prev: ApkProjectConfig) => ApkProjectConfig) => {
      setProjects((prevList) =>
        prevList.map((item) => {
          if (item.id !== activeProject.id) return item;
          const updated = updater(item);
          return {
            ...updated,
            updatedAt: new Date().toISOString(),
          };
        })
      );
    },
    [activeProject.id]
  );

  const handleApplyPreset = (presetId: string) => {
    const preset = INDUSTRY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    updateActiveConfig((prev) => preset.apply(prev));
    if (
      ['guides', 'faq', 'about', 'privacy', 'terms', 'disclaimer', 'contact'].includes(
        activeSection
      )
    ) {
      navigateSection('identity');
    }
    notify(`Template "${preset.name}" diterapkan.`);
  };

  const handleCreateNewProject = () => {
    const fresh = createDefaultProject();
    fresh.appName = `AedKacrut App ${projects.length + 1}`;
    fresh.packageId = `com.aedkacrut.app${projects.length + 1}`;
    setProjects((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setBundleFiles([]);
    navigateSection('identity');
    notify('Proyek baru dibuat.');
  };

  const handleDuplicateProject = (target: ApkProjectConfig) => {
    const copy: ApkProjectConfig = {
      ...target,
      id: `proj-${Date.now()}`,
      appName: `${target.appName} Copy`,
      packageId: `${target.packageId}.copy`,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveId(copy.id);
    notify(`Proyek "${target.appName}" diduplikasi.`);
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (remaining.length === 0) {
        const fallback = createDefaultProject();
        setActiveId(fallback.id);
        return [fallback];
      }
      if (id === activeProject.id) {
        setActiveId(remaining[0].id);
      }
      return remaining;
    });
    notify('Proyek dihapus.');
  };

  const handleImportProjectJson = (imported: ApkProjectConfig) => {
    const normalized = normalizeSavedProject(imported);
    setProjects((prev) => [normalized, ...prev]);
    setActiveId(normalized.id);
    navigateSection('identity');
    notify(`Proyek "${normalized.appName}" diimpor.`);
  };

  const handleKeystoreAutoCreated = useCallback(
    (ks: GeneratedKeystore) => {
      updateActiveConfig((prev) => ({
        ...prev,
        generatedKeystore: ks,
      }));
    },
    [updateActiveConfig]
  );

  const currentStepIdx = STEP_FLOW.findIndex((s) => s.id === activeSection);
  const isLegalSection =
    activeSection === 'about' ||
    activeSection === 'privacy' ||
    activeSection === 'terms' ||
    activeSection === 'disclaimer' ||
    activeSection === 'contact';

  const identityActionBar =
    currentStepIdx === 0 ? (
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setBuildModalOpen(true)}
          className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Bangun APK</span>
        </button>
        <button
          type="button"
          onClick={() => navigateSection(STEP_FLOW[currentStepIdx + 1].id)}
          className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all shadow-2xs"
        >
          <span>Lanjut</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    ) : null;

  return (
    <div id="workspace" className="min-h-screen flex flex-col text-slate-900">
      <TopBar
        activeSection={activeSection}
        onSelectSection={navigateSection}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <div className="flex-1 flex flex-col lg:flex-row max-w-[1200px] w-full mx-auto">
        <SidebarNav
          activeSection={activeSection}
          onSelectSection={navigateSection}
          config={activeProject}
          onApplyPreset={handleApplyPreset}
          savedCount={projects.length}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 flex flex-col justify-between">
          <div>

            {activeSection === 'identity' && (
              <IdentitySourceSection
                config={activeProject}
                onChange={updateActiveConfig}
                bundleFiles={bundleFiles}
                onBundleFilesChange={setBundleFiles}
                onNotify={notify}
                onNavigateSection={navigateSection}
                actionBar={identityActionBar}
              />
            )}

            {activeSection === 'appearance' && (
              <AppearanceIconSection
                config={activeProject}
                onChange={updateActiveConfig}
                onNotify={notify}
              />
            )}

            {activeSection === 'engine' && (
              <EngineNativeSection
                config={activeProject}
                onChange={updateActiveConfig}
              />
            )}

            {activeSection === 'ads' && (
              <AdsMonetizationSection
                config={activeProject}
                onChange={updateActiveConfig}
                onNotify={notify}
              />
            )}

            {activeSection === 'security' && (
              <SecurityKioskSection
                config={activeProject}
                onChange={updateActiveConfig}
              />
            )}

            {activeSection === 'signing' && (
              <SigningKeystoreSection
                config={activeProject}
                onChange={updateActiveConfig}
                onNotify={notify}
              />
            )}

            {activeSection === 'source' && (
              <SourceInspectorSection
                config={activeProject}
                onNotify={notify}
              />
            )}

            {activeSection === 'projects' && (
              <ProjectsHistorySection
                projects={projects}
                activeProjectId={activeProject.id}
                onSelectProject={(proj) => {
                  setActiveId(proj.id);
                  navigateSection('identity');
                  notify(`Membuka "${proj.appName}".`);
                }}
                onCreateNewProject={handleCreateNewProject}
                onDuplicateProject={handleDuplicateProject}
                onDeleteProject={handleDeleteProject}
                onImportProjectJson={handleImportProjectJson}
                onNotify={notify}
              />
            )}

            {(activeSection === 'guides' || activeSection === 'faq') && (
              <GuidesFaqSection
                mode={activeSection}
                onNavigate={navigateSection}
              />
            )}

            {isLegalSection && (
              <LegalTrustSection
                mode={activeSection}
                onNavigate={navigateSection}
                onOpenCookieSettings={() => setCookieBannerVisible(true)}
                onNotify={notify}
              />
            )}
          </div>

          {/* Step Navigation Bar */}
          {currentStepIdx !== -1 && activeSection !== 'identity' && (
            <div className="mt-6 pt-4 border-t border-blue-100/80 flex items-center justify-between gap-3">
              <div>
                {currentStepIdx > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      navigateSection(STEP_FLOW[currentStepIdx - 1].id)
                    }
                    className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {currentStepIdx < STEP_FLOW.length - 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setBuildModalOpen(true)}
                      className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Bangun APK</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigateSection(STEP_FLOW[currentStepIdx + 1].id)
                      }
                      className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all shadow-2xs"
                    >
                      <span>Lanjut</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBuildModalOpen(true)}
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all shadow-xs"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Bangun APK Sekarang</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Global Crawlable Site Footer with Mandatory AdSense Pages & Contact Info */}
      <SiteFooter
        onNavigate={navigateSection}
        onOpenCookieSettings={() => setCookieBannerVisible(true)}
      />

      {/* Cookie & Privacy Consent Banner */}
      <CookieConsentBanner
        visible={cookieBannerVisible}
        onSelectConsent={handleCookieConsent}
        onNavigatePrivacy={navigateSection}
      />

      <BuildExportModal
        open={buildModalOpen}
        onClose={() => setBuildModalOpen(false)}
        config={activeProject}
        bundleFiles={bundleFiles}
        onKeystoreAutoCreated={handleKeystoreAutoCreated}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-5 right-4 z-50 bg-slate-900 text-white text-xs font-medium px-3.5 py-2.5 rounded-xl shadow-md flex items-center gap-2 border border-blue-500/30"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
