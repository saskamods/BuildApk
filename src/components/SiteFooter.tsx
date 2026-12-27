import type { MouseEvent } from 'react';
import { Mail, MapPin } from 'lucide-react';
import {
  AED_CONTACT_EMAIL,
  AED_LOCATION_SHORT,
} from '../constants/presets';
import type { WorkspaceSection } from '../types/apk';
import { AedLogoMark } from './AedLogo';

interface SiteFooterProps {
  onNavigate: (section: WorkspaceSection) => void;
  onOpenCookieSettings: () => void;
}

export const SECTION_SLUGS: Partial<Record<WorkspaceSection, string>> = {
  identity: '/',
  guides: '/panduan',
  faq: '/faq',
  about: '/tentang-kami',
  privacy: '/kebijakan-privasi',
  terms: '/syarat-ketentuan',
  disclaimer: '/disclaimer',
  contact: '/kontak',
};

export function SiteFooter({
  onNavigate,
  onOpenCookieSettings,
}: SiteFooterProps) {
  const handleNavLink =
    (section: WorkspaceSection) => (e: MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      onNavigate(section);
    };

  return (
    <footer className="mt-8 pb-15 lg:pb-0 bg-white border-t border-slate-200/90 text-slate-600">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-7 pt-7 pb-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7 pb-5 border-b border-slate-100">
          {/* Column 1: Brand & Contact */}
          <div className="space-y-3">
            <a
              href="/"
              onClick={handleNavLink('identity')}
              className="inline-flex items-center gap-2.5 text-base font-extrabold tracking-tight text-slate-900"
            >
              <AedLogoMark className="w-7 h-7 shrink-0" />
              <span>
                Aed Studio <span className="text-blue-600">Apk</span>
              </span>
            </a>
            <p className="text-xs text-slate-500 leading-relaxed">
              Studio konversi Web & HTML/ZIP ke aplikasi Android (.apk) modern
              dengan tanda tangan kriptografis RSA-2048 (v1 + v2 + v3) dan Target
              SDK Android terbaru langsung di peramban.
            </p>
            <div className="space-y-1.5 pt-1 text-xs">
              <div className="flex items-center gap-2 text-slate-600">
                <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <a
                  href={`mailto:${AED_CONTACT_EMAIL}`}
                  className="font-mono font-semibold text-blue-700 hover:underline"
                >
                  {AED_CONTACT_EMAIL}
                </a>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>{AED_LOCATION_SHORT}, Garut, Jawa Barat, ID</span>
              </div>
            </div>
          </div>

          {/* Column 2: Modul Studio APK */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900">
              Modul Studio APK
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/"
                  onClick={handleNavLink('identity')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Konversi URL & Bundel ZIP
                </a>
              </li>
              <li>
                <a
                  href="/#appearance"
                  onClick={handleNavLink('appearance')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Desain Ikon & Splash Screen
                </a>
              </li>
              <li>
                <a
                  href="/#engine"
                  onClick={handleNavLink('engine')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Izin Awal & Pengunduh File
                </a>
              </li>
              <li>
                <a
                  href="/#ads"
                  onClick={handleNavLink('ads')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Integrasi Monetisasi AdMob
                </a>
              </li>
              <li>
                <a
                  href="/#signing"
                  onClick={handleNavLink('signing')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Keystore RSA-2048 (v1+v2+v3)
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Dokumentasi & Edukasi */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900">
              Panduan & Dokumentasi
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/panduan"
                  onClick={handleNavLink('guides')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Artikel & Panduan Developer
                </a>
              </li>
              <li>
                <a
                  href="/faq"
                  onClick={handleNavLink('faq')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Pusat Bantuan & Tanya Jawab (FAQ)
                </a>
              </li>
              <li>
                <a
                  href="/#source"
                  onClick={handleNavLink('source')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Inspeksi Kode Sumber Kotlin
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Informasi & Kebijakan Resmi (AdSense Mandatory Links) */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900">
              Informasi & Kebijakan
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/tentang-kami"
                  onClick={handleNavLink('about')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Tentang Kami
                </a>
              </li>
              <li>
                <a
                  href="/kebijakan-privasi"
                  onClick={handleNavLink('privacy')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Kebijakan Privasi
                </a>
              </li>
              <li>
                <a
                  href="/syarat-ketentuan"
                  onClick={handleNavLink('terms')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Syarat & Ketentuan Layanan
                </a>
              </li>
              <li>
                <a
                  href="/disclaimer"
                  onClick={handleNavLink('disclaimer')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Penafian (Disclaimer)
                </a>
              </li>
              <li>
                <a
                  href="/kontak"
                  onClick={handleNavLink('contact')}
                  className="hover:text-blue-700 transition-colors"
                >
                  Hubungi Kami ({AED_CONTACT_EMAIL})
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCookieSettings}
                  className="hover:text-blue-700 transition-colors text-left"
                >
                  Pengaturan Cookie
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Homepage Brand Link */}
        <div className="pt-3.5 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-xs text-slate-500">
          <a
            href="/"
            onClick={handleNavLink('identity')}
            className="font-semibold text-slate-700 hover:text-blue-700 transition-colors"
          >
            Aed Studio Apk
          </a>
          <div className="text-[11px] text-center sm:text-right">
            @ {new Date().getFullYear()}{' '}
            <a
              href="/"
              onClick={handleNavLink('identity')}
              className="font-semibold text-slate-700 hover:text-blue-700 transition-colors"
            >
              Aed Studio Creative
            </a>{' '}
            | All rights reserved
          </div>
        </div>
      </div>
    </footer>
  );
}
