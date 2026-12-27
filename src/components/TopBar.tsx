import { Moon, Sun } from 'lucide-react';
import type { WorkspaceSection } from '../types/apk';
import { AedLogoMark } from './AedLogo';

interface TopBarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function TopBar({
  activeSection,
  onSelectSection,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-4 sm:gap-8 px-4 sm:px-7 h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200/90">
      {/* Zone 1: Brand Logo + Wordmark */}
      <a
        href="/"
        onClick={(e) => {
          e.preventDefault();
          onSelectSection('identity');
        }}
        className="inline-flex items-center gap-2.5 text-[15px] sm:text-base font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
      >
        <AedLogoMark className="w-7 h-7 shrink-0" />
        <span>
          Aed Studio <span className="text-blue-600">Apk</span>
        </span>
      </a>

      {/* Zone 2: 5 concise single-line text navigation links */}
      <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-slate-600">
        <button
          type="button"
          onClick={() => onSelectSection('identity')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeSection === 'identity'
              ? 'text-slate-900 border-blue-600 font-semibold'
              : 'border-transparent hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Studio APK
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('appearance')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeSection === 'appearance'
              ? 'text-slate-900 border-blue-600 font-semibold'
              : 'border-transparent hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Ikon & Splash
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('signing')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeSection === 'signing'
              ? 'text-slate-900 border-blue-600 font-semibold'
              : 'border-transparent hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Keystore v1-v3
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('guides')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            activeSection === 'guides' || activeSection === 'faq'
              ? 'text-slate-900 border-blue-600 font-semibold'
              : 'border-transparent hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Panduan & FAQ
        </button>
        <button
          type="button"
          onClick={() => onSelectSection('contact')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
            ['about', 'privacy', 'terms', 'disclaimer', 'contact'].includes(
              activeSection
            )
              ? 'text-slate-900 border-blue-600 font-semibold'
              : 'border-transparent hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          Info & Kontak
        </button>
      </nav>

      {/* Zone 3: Light / Dark Mode Toggle Icon Button */}
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
        title={isDark ? 'Mode Terang' : 'Mode Gelap'}
        className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 transition-colors shrink-0"
      >
        {isDark ? (
          <Sun className="w-[18px] h-[18px] text-amber-400" />
        ) : (
          <Moon className="w-[18px] h-[18px]" />
        )}
      </button>
    </header>
  );
}
