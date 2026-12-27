import { ShieldCheck } from 'lucide-react';
import type { WorkspaceSection } from '../types/apk';

export type CookieConsentChoice = 'accepted_all' | 'essential_only';

interface CookieConsentBannerProps {
  visible: boolean;
  onSelectConsent: (choice: CookieConsentChoice) => void;
  onNavigatePrivacy: (section: WorkspaceSection) => void;
}

export function CookieConsentBanner({
  visible,
  onSelectConsent,
  onNavigatePrivacy,
}: CookieConsentBannerProps) {
  if (!visible) return null;

  return (
    <aside
      aria-label="Persetujuan Penggunaan Cookie dan Privasi"
      className="fixed bottom-16 lg:bottom-4 inset-x-3 sm:inset-x-6 z-40 max-w-4xl mx-auto bg-white/98 backdrop-blur-xs border border-blue-200 rounded-2xl shadow-lg p-4 sm:px-5 sm:py-4"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Privasi & Penggunaan Cookie:</strong>{' '}
            Kami menggunakan penyimpanan lokal peramban untuk menyimpan draf proyek
            APK Anda secara aman serta cookie layanan analitik dan periklanan
            (termasuk Google AdSense) guna menyajikan pengalaman yang relevan. Baca
            selengkapnya di{' '}
            <button
              type="button"
              onClick={() => onNavigatePrivacy('privacy')}
              className="text-blue-700 hover:underline font-semibold"
            >
              Kebijakan Privasi
            </button>
            .
          </p>
        </div>

        <div className="flex items-center gap-2 self-end md:self-center shrink-0">
          <button
            type="button"
            onClick={() => onSelectConsent('essential_only')}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
          >
            Hanya Esensial
          </button>
          <button
            type="button"
            onClick={() => onSelectConsent('accepted_all')}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors whitespace-nowrap shadow-2xs"
          >
            Terima Semua
          </button>
        </div>
      </div>
    </aside>
  );
}
