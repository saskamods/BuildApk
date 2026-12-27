import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  Search,
  Smartphone,
} from 'lucide-react';
import {
  DEVELOPER_GUIDE_ARTICLES,
  STUDIO_FAQ_ITEMS,
  type DeveloperGuideArticle,
} from '../../constants/editorialContent';
import type { WorkspaceSection } from '../../types/apk';

interface GuidesFaqSectionProps {
  mode: 'guides' | 'faq';
  onNavigate: (section: WorkspaceSection) => void;
}

export function GuidesFaqSection({ mode, onNavigate }: GuidesFaqSectionProps) {
  const [selectedArticleId, setSelectedArticleId] = useState<string>(
    DEVELOPER_GUIDE_ARTICLES[0].id
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>(STUDIO_FAQ_ITEMS[0].id);

  const activeArticle: DeveloperGuideArticle =
    DEVELOPER_GUIDE_ARTICLES.find((a) => a.id === selectedArticleId) ||
    DEVELOPER_GUIDE_ARTICLES[0];

  const filteredFaqs = STUDIO_FAQ_ITEMS.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  if (mode === 'faq') {
    return (
      <article className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Pusat Bantuan & Tanya Jawab (FAQ)
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Jawaban lengkap seputar kompilasi biner APK, tanda tangan kriptografis
              v1 + v2 + v3, keamanan Keystore, kebijakan monetisasi iklan, dan
              publikasi Android.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('identity')}
            className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-1.5 self-start shrink-0 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Studio APK</span>
          </button>
        </div>

        {/* Search Filter */}
        <div className="aed-ai-surface rounded-2xl p-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari topik pertanyaan (misal: Keystore, v3, SDK 37, offline, AdMob)..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        {/* FAQ Accordion List */}
        <div className="aed-ai-surface rounded-2xl divide-y divide-slate-100">
          {filteredFaqs.length === 0 ? (
            <div className="p-6 text-center text-xs sm:text-sm text-slate-500">
              Tidak ditemukan pertanyaan yang cocok dengan kata kunci pencarian Anda.
            </div>
          ) : (
            filteredFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div key={faq.id} className="p-4 sm:p-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full text-left flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-blue-600">
                        {faq.category}
                      </div>
                      <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 leading-snug">
                        {faq.question}
                      </h2>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 mt-1 transition-transform ${
                        isOpen ? 'rotate-180 text-blue-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {faq.answer}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Support CTA */}
        <div className="aed-ai-banner border border-blue-100 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-900">
              Masih memiliki pertanyaan teknis lainnya?
            </h3>
            <p className="text-xs text-slate-600">
              Baca panduan lengkap arsitektur developer Android atau hubungi tim kami
              di <span className="font-mono font-semibold text-blue-700">saskamods@gmail.com</span>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('guides')}
              className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-xl inline-flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Baca Panduan Teknis</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl inline-flex items-center gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Hubungi Kami</span>
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
            Panduan & Dokumentasi Developer Android Web
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
            Artikel referensi teknis mendalam mengenai konversi Web ke APK,
            tanda tangan kriptografis v1 + v2 + v3, standar Target SDK Android 17
            (API 37), optimasi WebView, serta kepatuhan kebijakan iklan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('identity')}
          className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-1.5 self-start shrink-0 transition-colors"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Buka Studio Builder</span>
        </button>
      </div>

      {/* Article Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {DEVELOPER_GUIDE_ARTICLES.map((article) => {
          const isSelected = article.id === activeArticle.id;
          return (
            <button
              key={article.id}
              type="button"
              onClick={() => setSelectedArticleId(article.id)}
              className={`p-4 rounded-2xl border text-left transition-colors flex flex-col justify-between gap-3 ${
                isSelected
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'aed-ai-surface border-blue-100 hover:border-blue-300 text-slate-900'
              }`}
            >
              <div className="space-y-1.5">
                <div
                  className={`text-[11px] font-semibold ${
                    isSelected ? 'text-blue-100' : 'text-blue-600'
                  }`}
                >
                  {article.category}
                </div>
                <h2 className="text-xs sm:text-[13px] font-bold leading-snug line-clamp-3">
                  {article.title}
                </h2>
              </div>
              <div
                className={`flex items-center gap-1.5 text-[11px] font-mono ${
                  isSelected ? 'text-blue-100' : 'text-slate-400'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span>{article.readTime}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Full Active Article Reader */}
      <article className="aed-ai-surface rounded-2xl p-5 sm:p-7 space-y-6">
        <header className="pb-5 border-b border-slate-100 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-blue-700 font-semibold">
            <span>{activeArticle.category}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-500 font-normal">
              {activeArticle.readTime}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-500 font-normal">
              Diperbarui {activeArticle.updatedDate}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
            {activeArticle.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {activeArticle.summary}
          </p>
        </header>

        <div className="space-y-6">
          {activeArticle.sections.map((sec, idx) => (
            <section key={idx} className="space-y-3">
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                {sec.heading}
              </h3>
              {sec.paragraphs.map((para, pIdx) => (
                <p
                  key={pIdx}
                  className="text-xs sm:text-sm text-slate-700 leading-relaxed"
                >
                  {para}
                </p>
              ))}
              {sec.checklist && sec.checklist.length > 0 && (
                <ul className="mt-3 p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-2">
                  {sec.checklist.map((item, cIdx) => (
                    <li
                      key={cIdx}
                      className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <footer className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Tim Dokumentasi Teknis <strong>Aed Studio Apk | AEDKACRUT</strong>
          </span>
          <button
            type="button"
            onClick={() => onNavigate('faq')}
            className="text-blue-700 hover:underline font-semibold self-start sm:self-auto"
          >
            Lihat Tanya Jawab (FAQ) Lengkap →
          </button>
        </footer>
      </article>
    </div>
  );
}
