import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileCheck2,
  Mail,
  MapPin,
  Send,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AED_CONTACT_EMAIL,
  AED_LOCATION_FULL,
} from '../../constants/presets';
import type { WorkspaceSection } from '../../types/apk';

type LegalPageMode = 'about' | 'privacy' | 'terms' | 'disclaimer' | 'contact';

interface LegalTrustSectionProps {
  mode: LegalPageMode;
  onNavigate: (section: WorkspaceSection) => void;
  onOpenCookieSettings: () => void;
  onNotify: (message: string) => void;
}

const LEGAL_TABS: Array<{ id: LegalPageMode; label: string }> = [
  { id: 'about', label: 'Tentang Kami' },
  { id: 'privacy', label: 'Kebijakan Privasi' },
  { id: 'terms', label: 'Syarat & Ketentuan' },
  { id: 'disclaimer', label: 'Penafian (Disclaimer)' },
  { id: 'contact', label: 'Hubungi Kami' },
];

export function LegalTrustSection({
  mode,
  onNavigate,
  onOpenCookieSettings,
  onNotify,
}: LegalTrustSectionProps) {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [category, setCategory] = useState('Bantuan Teknis Konversi APK');
  const [messageBody, setMessageBody] = useState('');
  const [ticketPrepared, setTicketPrepared] = useState(false);
  const [formError, setFormError] = useState('');

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(AED_CONTACT_EMAIL);
      onNotify(`Alamat email ${AED_CONTACT_EMAIL} berhasil disalin.`);
    } catch {
      onNotify('Gagal menyalin email.');
    }
  };

  const buildMailtoHref = () => {
    const subject = `[Aed Studio Apk - ${category}] Pesan dari ${senderName.trim() || 'Pengguna'}`;
    const body = [
      `Halo Tim Dukungan Aed Studio Apk,`,
      ``,
      `Nama Pengirim : ${senderName.trim()}`,
      `Email Balasan : ${senderEmail.trim()}`,
      `Kategori      : ${category}`,
      ``,
      `Pesan Detail:`,
      messageBody.trim(),
      ``,
      `---`,
      `Dikirim melalui halaman Hubungi Kami Aed Studio Apk`,
    ].join('\n');

    return `mailto:${AED_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (senderName.trim().length < 2) {
      setFormError('Mohon isi nama lengkap Anda minimal 2 karakter.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail.trim())) {
      setFormError('Mohon masukkan alamat email balasan yang valid.');
      return;
    }
    if (messageBody.trim().length < 15) {
      setFormError('Mohon tuliskan detail pesan minimal 15 karakter agar mudah kami tindak lanjuti.');
      return;
    }

    setTicketPrepared(true);
    try {
      const formatted = [
        `Kepada: ${AED_CONTACT_EMAIL}`,
        `Subjek: [Aed Studio Apk - ${category}] Pesan dari ${senderName.trim()}`,
        `Email Pengirim: ${senderEmail.trim()}`,
        ``,
        messageBody.trim(),
      ].join('\n');
      await navigator.clipboard.writeText(formatted);
      onNotify('Format pesan telah disiapkan dan disalin. Klik tombol Kirim via Aplikasi Email.');
    } catch {
      onNotify('Format pesan siap dikirim ke saskamods@gmail.com.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation & Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-white border border-blue-100 rounded-xl overflow-x-auto max-w-full">
          {LEGAL_TABS.map((tab) => {
            const active = tab.id === mode;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onNavigate('identity')}
          className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-1.5 self-start shrink-0 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Studio</span>
        </button>
      </div>

      {/* 1. ABOUT US (TENTANG KAMI) */}
      {mode === 'about' && (
        <article className="aed-ai-surface rounded-2xl p-5 sm:p-7 space-y-6">
          <header className="pb-5 border-b border-slate-100 space-y-2">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Tentang Aed Studio Apk | AEDKACRUT
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Platform rekayasa Web-ke-APK Android berbasis peramban yang dirancang
              untuk membantu pengembang web, pendidik, pelaku UMKM, dan kreator
              digital di Indonesia membangun aplikasi Android berkualitas produksi
              secara mandiri, ringan, dan aman.
            </p>
          </header>

          <section className="space-y-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-bold text-slate-900">
              Visi & Misi Pengembangan
            </h2>
            <p>
              <strong>Aed Studio Apk</strong> lahir dari kebutuhan nyata para
              pengembang aplikasi web dan institusi pendidikan yang sering
              terkendala spesifikasi perangkat keras ketika harus menginstal
              lingkungan kompilasi berat hanya untuk mengubah aplikasi web responsif
              menjadi paket aplikasi Android (<code>.apk</code>). Kami menghadirkan
              studio berbasis web yang hemat memori (RAM-friendly), transparan,
              serta mematuhi standar arsitektur Android terbaru hingga{' '}
              <strong>Android 17 (API Level 37)</strong>.
            </p>
            <p>
              Melalui inovasi mesin kompilasi biner sisi klien (Client-Side
              WebCrypto Engine), pengguna dapat merakit berkas{' '}
              <code>AndroidManifest.xml</code> biner (AXML), membuat kumpulan ikon
              adaptif multi-resolusi (<code>mdpi</code> hingga <code>xxxhdpi</code>),
              membangkitkan sertifikat Keystore <strong>RSA-2048 (.p12)</strong>,
              hingga menandatangani APK menggunakan skema kriptografis lengkap{' '}
              <strong>APK Signature Scheme v1 + v2 + v3</strong> langsung dari
              peramban tanpa perlu menyerahkan kode rahasia ke pihak ketiga.
            </p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                <Shield className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Privasi & Keamanan Kunci</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Kunci privat Keystore (.p12) dan aset proyek diproses langsung di
                peramban Anda melalui Web Crypto API sehingga keamanan sertifikat
                rilis tetap terjaga sepenuhnya.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                <FileCheck2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Standar Android Mutakhir</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mendukung Target SDK Android terbaru (API 37), tanda tangan tiga
                lapis v1+v2+v3 (<code>META-INF/AED.RSA</code>), pengunduh semua
                jenis file, dan ekspor proyek Kotlin/Gradle penuh.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Identitas & Domisili Pengelola</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Dikembangkan dan dikelola secara independen oleh tim{' '}
                <strong>AEDKACRUT</strong> yang beroperasi di{' '}
                <strong>{AED_LOCATION_FULL}</strong>.
              </p>
            </div>
          </section>

          <section className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs sm:text-sm">
            <h2 className="font-bold text-slate-900">
              Informasi Resmi Pengelola Situs
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
              <div>
                <span className="text-slate-500">Nama Layanan:</span>{' '}
                <strong>Aed Studio Apk | AEDKACRUT</strong>
              </div>
              <div>
                <span className="text-slate-500">Situs Resmi:</span>{' '}
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('identity');
                  }}
                  className="text-blue-700 hover:underline font-semibold"
                >
                  Aed Studio Apk (Beranda)
                </a>
              </div>
              <div>
                <span className="text-slate-500">Wilayah Operasional:</span>{' '}
                <span>{AED_LOCATION_FULL}</span>
              </div>
              <div>
                <span className="text-slate-500">Email Kontak Resmi:</span>{' '}
                <a
                  href={`mailto:${AED_CONTACT_EMAIL}`}
                  className="text-blue-700 hover:underline font-mono font-semibold"
                >
                  {AED_CONTACT_EMAIL}
                </a>
              </div>
            </div>
          </section>
        </article>
      )}

      {/* 2. PRIVACY POLICY (KEBIJAKAN PRIVASI - FULL ADSENSE COMPLIANT) */}
      {mode === 'privacy' && (
        <article className="aed-ai-surface rounded-2xl p-5 sm:p-7 space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <header className="pb-5 border-b border-slate-100 space-y-2">
            <div className="text-xs font-mono text-blue-700">
              Tanggal Berlaku Efektif: 1 November 2026
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Kebijakan Privasi (Privacy Policy)
            </h1>
            <p className="text-slate-600">
              Kebijakan Privasi ini menjelaskan bagaimana{' '}
              <strong>Aed Studio Apk</strong> (dapat diakses melalui{' '}
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('identity');
                }}
                className="text-blue-700 hover:underline font-semibold"
              >
                halaman beranda Aed Studio Apk
              </a>
              ) mengumpulkan,
              menggunakan, menyimpan, dan melindungi informasi pengunjung serta
              pengguna layanan kami sesuai dengan peraturan pelindungan data yang
              berlaku, termasuk UU No. 27 Tahun 2022 tentang Pelindungan Data
              Pribadi (UU PDP Republik Indonesia), prinsip GDPR, dan persyaratan
              transparansi Google AdSense.
            </p>
          </header>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              1. Pemrosesan Proyek APK & Keamanan Data Lokal di Peramban
            </h2>
            <p>
              Privasi teknis Anda adalah fondasi arsitektur kami. Konfigurasi
              proyek aplikasi yang Anda susun (seperti nama aplikasi, Package ID,
              pengaturan warna, ikon yang diunggah, bundel HTML/ZIP, serta
              sertifikat Keystore <code>.p12</code>) diproses secara langsung di
              dalam peramban (browser) perangkat Anda menggunakan teknologi{' '}
              <code>localStorage</code> dan standar kriptografi{' '}
              <code>Web Crypto API</code>.
            </p>
            <p>
              Kami <strong>tidak menyimpan</strong> kata sandi Keystore maupun
              kunci privat tanda tangan kriptografis Anda di basis data server kami.
              Apabila Anda menggunakan fitur opsional pemindaian metadata URL
              otomatis (<em>Deteksi Otomatis</em>), sistem hanya membaca tag judul
              publik, deskripsi meta, dan ikon publik (favicon) dari alamat URL yang
              Anda minta pada saat itu tanpa menyimpannya secara permanen.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              2. Berkas Log Standar (Log Files)
            </h2>
            <p>
              Sebagaimana praktik standar layanan hosting web dan jaringan
              pengiriman konten (CDN seperti Cloudflare dan Netlify),{' '}
              <strong>Aed Studio Apk</strong> menggunakan berkas log teknis standar.
              Informasi di dalam berkas log meliputi alamat protokol internet (IP),
              jenis peramban, penyedia layanan internet (ISP), stempel tanggal dan
              waktu kunjungan, halaman rujukan/keluar, serta diagnostik performa
              jaringan. Data teknis ini tidak ditautkan ke informasi apa pun yang
              dapat mengidentifikasi pribadi Anda secara spesifik dan semata-mata
              digunakan untuk menjaga keamanan infrastruktur serta mencegah serangan
              penyalahgunaan layanan.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              3. Penggunaan Cookie, Google AdSense, dan Cookie DoubleClick DART
            </h2>
            <p>
              Situs ini menggunakan <em>cookie</em> dan penyimpanan lokal peramban
              untuk menyimpan preferensi antarmuka pengguna, riwayat draf proyek
              lokal Anda, serta status persetujuan privasi Anda. Selain itu, situs
              ini dapat menayangkan iklan yang disediakan oleh mitra jaringan
              periklanan pihak ketiga yang terverifikasi, termasuk{' '}
              <strong>Google AdSense</strong>.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                Vendor pihak ketiga, termasuk <strong>Google</strong>, menggunakan{' '}
                <em>cookie</em> untuk menayangkan iklan berdasarkan kunjungan
                pengguna sebelumnya ke situs web ini atau situs web lainnya di
                internet.
              </li>
              <li>
                Penggunaan <em>cookie</em> periklanan oleh Google (termasuk{' '}
                <em>DoubleClick DART cookie</em>) memungkinkan Google dan mitranya
                menayangkan iklan yang relevan kepada pengguna kami berdasarkan
                kunjungan mereka ke situs kami dan/atau situs lainnya di internet.
              </li>
              <li>
                Pengguna dapat memilih untuk menonaktifkan penggunaan iklan yang
                dipersonalisasi kapan saja dengan mengunjungi halaman resmi{' '}
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 hover:underline font-medium inline-flex items-center gap-1"
                >
                  <span>Pengaturan Iklan Google (Google Ads Settings)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>{' '}
                atau melalui portal pilihan konsumen industri di{' '}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 hover:underline font-medium inline-flex items-center gap-1"
                >
                  <span>www.aboutads.info/choices</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                .
              </li>
              <li>
                Untuk informasi lebih rinci mengenai cara Google mengelola data pada
                produk periklanan dan situs mitranya, silakan pelajari dokumentasi
                resmi Google di halaman{' '}
                <a
                  href="https://policies.google.com/technologies/partner-sites"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 hover:underline font-medium inline-flex items-center gap-1"
                >
                  <span>Bagaimana Google menggunakan informasi dari situs atau aplikasi yang menggunakan layanan kami</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                .
              </li>
            </ul>

            <div className="pt-2">
              <button
                type="button"
                onClick={onOpenCookieSettings}
                className="px-3.5 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-1.5"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Kelola Preferensi Persetujuan Cookie Saya</span>
              </button>
            </div>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              4. Kebijakan Privasi Mitra Pihak Ketiga & Tautan Eksternal
            </h2>
            <p>
              Kebijakan Privasi Aed Studio Apk tidak berlaku secara otomatis bagi
              pengiklan lain atau situs web eksternal yang ditautkan atau dimasukkan
              oleh pengguna ke dalam formulir konversi APK. Anda disarankan untuk
              meninjau Kebijakan Privasi masing-masing layanan pihak ketiga untuk
              memahami cara pengelolaan cookie mereka. Anda juga dapat mengatur
              pemblokiran cookie secara individual melalui menu pengaturan peramban
              web Anda.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              5. Hak Subjek Data Pengguna (UU PDP Indonesia, GDPR & CCPA)
            </h2>
            <p>
              Setiap pengguna berhak untuk mendapatkan informasi yang jelas mengenai
              pemrosesan data, mengakses data lokal mereka, menghapus seluruh draf
              proyek yang tersimpan di peramban kapan saja melalui fitur{' '}
              <em>Hapus Proyek</em> atau pembersihan penyimpanan situs, menarik
              kembali persetujuan cookie non-esensial, serta mengajukan pertanyaan
              atau keberatan terkait privasi melalui kontak resmi kami.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              6. Pelindungan Anak di Bawah Umur
            </h2>
            <p>
              Kami berkomitmen melindungi keamanan anak-anak saat beraktivitas di
              ruang digital. Aed Studio Apk tidak secara sengaja mengumpulkan
              informasi identifikasi pribadi apa pun dari anak-anak di bawah usia 13
              tahun. Apabila Anda adalah orang tua atau wali dan meyakini bahwa anak
              Anda telah mengirimkan data pribadi melalui saluran komunikasi kami,
              silakan segera hubungi kami di{' '}
              <a
                href={`mailto:${AED_CONTACT_EMAIL}`}
                className="text-blue-700 hover:underline font-mono font-semibold"
              >
                {AED_CONTACT_EMAIL}
              </a>{' '}
              agar kami dapat segera menghapus informasi tersebut dari catatan
              komunikasi kami.
            </p>
          </section>

          <section className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">
              7. Persetujuan & Kontak Pengendali Privasi
            </h2>
            <p className="text-xs text-slate-600">
              Dengan menggunakan situs web kami, Anda menyetujui Kebijakan Privasi
              ini. Untuk pertanyaan, permintaan penghapusan data komunikasi, atau
              klarifikasi kebijakan privasi, hubungi kami melalui email resmi:{' '}
              <a
                href={`mailto:${AED_CONTACT_EMAIL}`}
                className="text-blue-700 hover:underline font-mono font-semibold"
              >
                {AED_CONTACT_EMAIL}
              </a>{' '}
              ({AED_LOCATION_FULL}).
            </p>
          </section>
        </article>
      )}

      {/* 3. TERMS OF SERVICE (SYARAT & KETENTUAN LAYANAN) */}
      {mode === 'terms' && (
        <article className="aed-ai-surface rounded-2xl p-5 sm:p-7 space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <header className="pb-5 border-b border-slate-100 space-y-2">
            <div className="text-xs font-mono text-blue-700">
              Pembaruan Terakhir: 1 November 2026
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Syarat dan Ketentuan Penggunaan Layanan (Terms of Service)
            </h1>
            <p className="text-slate-600">
              Selamat datang di <strong>Aed Studio Apk</strong>. Dengan
              mengakses dan menggunakan perangkat lunak studio konversi Web ke APK
              di{' '}
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('identity');
                }}
                className="text-blue-700 hover:underline font-semibold"
              >
                situs Aed Studio Apk
              </a>
              , Anda
              menyatakan telah membaca, memahami, dan menyetujui untuk terikat pada
              Syarat dan Ketentuan Layanan berikut ini.
            </p>
          </header>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              1. Ruang Lingkup Layanan & Lisensi Penggunaan
            </h2>
            <p>
              Aed Studio Apk menyediakan peralatan pengembangan berbasis web untuk
              mengemas alamat situs web atau bundel HTML/CSS/JavaScript statis
              menjadi paket aplikasi Android (<code>.apk</code>) dan kode sumber
              proyek Android Studio. Anda diberikan lisensi non-eksklusif untuk
              menggunakan studio ini guna membangun aplikasi dari situs web, merek,
              atau aset digital yang Anda miliki secara sah atau yang telah
              memberikan izin tertulis kepada Anda.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              2. Larangan Keras Penyalahgunaan Konten (Acceptable Use Policy)
            </h2>
            <p>
              Demi menjaga integritas ekosistem keamanan Android, hukum yang
              berlaku, serta Kebijakan Penayang Google (Google Publisher Policies),
              pengguna <strong>dilarang keras</strong> menggunakan Aed Studio Apk
              untuk merakit, mendistribusikan, atau memfasilitasi aplikasi yang
              memuat:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                Situs <em>phishing</em>, pencurian kredensial perbankan/akun,
                penipuan rekayasa sosial, atau perangkat lunak perusak (<em>malware, spyware, trojan, adware</em>).
              </li>
              <li>
                Konten perjudian daring tanpa izin hukum, taruhan ilegal, pinjaman
                ilegal, atau skema penipuan finansial.
              </li>
              <li>
                Konten pornografi, eksploitasi seksual, kekerasan ekstrem, maupun
                ujaran kebencian berbasis SARA.
              </li>
              <li>
                Pelanggaran hak kekayaan intelektual, pembajakan perangkat lunak,
                distribusi karya berhak cipta tanpa izin pemilik resmi, atau
                peniruan merek/identitas aplikasi milik pihak ketiga (<em>impersonation</em>).
              </li>
              <li>
                Manipulasi tayangan iklan, klik otomatis (<em>click fraud</em>),
                atau penyisipan skrip iklan tersembunyi yang melanggar kebijakan
                jaringan periklanan.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              3. Hak Kekayaan Intelektual
            </h2>
            <p>
              Seluruh kode antarmuka platform, desain sistem, dokumentasi panduan,
              dan logo <strong>Aed Studio Apk | AEDKACRUT</strong> dilindungi oleh
              hak cipta milik pengelola. Sementara itu, hak cipta atas konten situs
              web target, logo aplikasi yang Anda unggah, serta paket APK hasil
              konfigurasi sah Anda sepenuhnya tetap menjadi milik Anda atau pemberi
              lisensi Anda.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              4. Tanggung Jawab Penyimpanan Keystore & Distribusi Aplikasi
            </h2>
            <p>
              Pengguna bertanggung jawab penuh untuk menyimpan salinan cadangan
              berkas Keystore (<code>.p12</code>) beserta kata sandinya. Karena kami
              tidak menyimpan salinan kunci privat Anda di server kami demi alasan
              keamanan, kehilangan berkas Keystore akan menyebabkan Anda tidak dapat
              memperbarui paket aplikasi dengan tanda tangan yang sama di kemudian
              hari. Kepatuhan terhadap pedoman peninjauan toko aplikasi (seperti
              Google Play Developer Program Policies) sepenuhnya merupakan tanggung
              jawab pengembang aplikasi masing-masing.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              5. Batasan Tanggung Jawab & Hukum yang Berlaku
            </h2>
            <p>
              Layanan Aed Studio Apk disediakan sebagaimana adanya (<em>&quot;as is&quot;</em>)
              dengan upaya rekayasa terbaik agar bebas dari kutu dan akurat secara
              kriptografis. Pengelola tidak bertanggung jawab atas kerugian tidak
              langsung yang timbul akibat penyalahgunaan pihak ketiga, gangguan
              jaringan internet eksternal, atau perubahan kebijakan sistem operasi
              di masa mendatang. Syarat dan Ketentuan ini diatur dan ditafsirkan
              berdasarkan hukum Negara Kesatuan Republik Indonesia.
            </p>
          </section>

          <section className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
            Pertanyaan hukum maupun laporan pelanggaran ketentuan layanan dapat
            dikirimkan secara tertulis ke{' '}
            <a
              href={`mailto:${AED_CONTACT_EMAIL}`}
              className="text-blue-700 hover:underline font-mono font-semibold"
            >
              {AED_CONTACT_EMAIL}
            </a>
            .
          </section>
        </article>
      )}

      {/* 4. DISCLAIMER (PENAFIAN) */}
      {mode === 'disclaimer' && (
        <article className="aed-ai-surface rounded-2xl p-5 sm:p-7 space-y-6 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <header className="pb-5 border-b border-slate-100 space-y-2">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Penafian Resmi (Disclaimer)
            </h1>
            <p className="text-slate-600">
              Pernyataan penafian teknis, merek dagang, dan tanggung jawab konten
              untuk pengguna layanan <strong>Aed Studio Apk | AEDKACRUT</strong>.
            </p>
          </header>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              1. Kemandirian Platform & Atribusi Merek Dagang
            </h2>
            <p>
              <strong>Aed Studio Apk</strong> adalah perangkat lunak pembangun
              aplikasi independen yang dikembangkan oleh <strong>AEDKACRUT</strong>.
              Nama <em>Android</em>, <em>Google Play</em>, dan <em>AdMob</em> adalah
              merek dagang terdaftar milik Google LLC. Penyebutan nama platform atau
              standar teknis di situs ini semata-mata bertujuan menjelaskan
              kompatibilitas spesifikasi perangkat lunak secara deskriptif dan tidak
              menyiratkan afiliasi resmi atau dukungan sponsor dari pemilik merek
              dagang terkait.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              2. Tanggung Jawab Atas Konten Situs Eksternal
            </h2>
            <p>
              Sebagai alat bantu pengembangan mandiri di sisi klien (client-side
              compiler), Aed Studio Apk tidak mengontrol, memoderasi secara waktu
              nyata, ataupun memiliki situs web pihak ketiga yang dimasukkan oleh
              pengguna ke dalam mesin kompilasi lokal di peramban mereka. Segala
              bentuk konten, transaksi, pengumpulan data, maupun hak cipta di dalam
              aplikasi hasil konversi merupakan tanggung jawab hukum penuh dari
              individu atau organisasi yang merakit dan mendistribusikan APK
              tersebut.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-bold text-slate-900">
              3. Akurasi Dokumentasi Edukasi
            </h2>
            <p>
              Seluruh artikel panduan teknis di situs ini ditulis dengan itikad baik
              sebagai referensi rekayasa perangkat lunak Android dan optimasi web.
              Hasil pengujian pada perangkat tertentu dapat dipengaruhi oleh
              kustomisasi sistem operasi pabrikan (OEM) atau pengaturan keamanan
              jaringan masing-masing pengguna.
            </p>
          </section>

          <section className="p-4 rounded-xl bg-blue-50/50 border border-blue-100 space-y-1.5">
            <h2 className="text-sm font-bold text-slate-900">
              Saluran Pengaduan Hak Cipta & Penyalahgunaan (Abuse Report)
            </h2>
            <p className="text-xs text-slate-600">
              Apabila Anda menemukan indikasi penyalahgunaan merek dagang atau hak
              cipta yang melibatkan layanan kami, silakan kirimkan laporan resmi ke{' '}
              <a
                href={`mailto:${AED_CONTACT_EMAIL}`}
                className="text-blue-700 hover:underline font-mono font-semibold"
              >
                {AED_CONTACT_EMAIL}
              </a>{' '}
              untuk segera ditindaklanjuti oleh tim kami.
            </p>
          </section>
        </article>
      )}

      {/* 5. CONTACT US (HUBUNGI KAMI - saskamods@gmail.com) */}
      {mode === 'contact' && (
        <div className="space-y-5">
          <div className="aed-ai-surface rounded-2xl p-5 sm:p-7 space-y-5">
            <header className="pb-4 border-b border-slate-100 space-y-1.5">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                Hubungi Kami (Contact & Support Center)
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Tim <strong>Aed Studio Apk | AEDKACRUT</strong> siap membantu
                pertanyaan teknis konversi APK, konsultasi fitur, kemitraan iklan,
                maupun laporan kebijakan dan hak cipta.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Official Email Card */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2.5 md:col-span-2">
                <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                  <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Alamat Email Resmi Dukungan & Administrasi</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-white border border-blue-100 rounded-xl">
                  <a
                    href={`mailto:${AED_CONTACT_EMAIL}`}
                    className="text-sm sm:text-base font-mono font-bold text-blue-700 hover:underline break-all"
                  >
                    {AED_CONTACT_EMAIL}
                  </a>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Email</span>
                    </button>
                    <a
                      href={`mailto:${AED_CONTACT_EMAIL}`}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Kirim Email</span>
                    </a>
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  Waktu layanan operasional: <strong>Senin – Sabtu, 08.00 – 21.00 WIB</strong>.
                  Estimasi tanggapan rata-rata maksimal <strong>1×24 jam kerja</strong>.
                </p>
              </div>

              {/* Location Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Wilayah Operasional</span>
                </div>
                <p className="text-xs text-slate-700 font-medium leading-relaxed">
                  {AED_LOCATION_FULL}
                </p>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Layanan pengembangan web & perangkat lunak independen AEDKACRUT.
                </p>
              </div>
            </div>

            {/* Interactive Contact Composer Form */}
            <form
              onSubmit={handleContactSubmit}
              className="pt-4 border-t border-slate-100 space-y-4"
            >
              <div>
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  Formulir Pesan Langsung
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lengkapi formulir di bawah ini untuk menyusun tiket pesan terstruktur
                  langsung ke <span className="font-mono">{AED_CONTACT_EMAIL}</span>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => {
                      setSenderName(e.target.value);
                      setTicketPrepared(false);
                    }}
                    placeholder="Nama Anda / Instansi"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Email Balasan Anda
                  </label>
                  <input
                    type="email"
                    value={senderEmail}
                    onChange={(e) => {
                      setSenderEmail(e.target.value);
                      setTicketPrepared(false);
                    }}
                    placeholder="nama@domain.com"
                    className="w-full px-3.5 py-2 text-xs sm:text-sm font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Kategori Keperluan
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setTicketPrepared(false);
                    }}
                    className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                  >
                    <option value="Bantuan Teknis Konversi APK">
                      Bantuan Teknis Konversi APK
                    </option>
                    <option value="Kerja Sama & Periklanan">
                      Kerja Sama & Periklanan
                    </option>
                    <option value="Pertanyaan Privasi & Kebijakan">
                      Pertanyaan Privasi & Kebijakan
                    </option>
                    <option value="Laporan Hak Cipta / Penyalahgunaan">
                      Laporan Hak Cipta / Penyalahgunaan
                    </option>
                    <option value="Saran Fitur Baru">Saran Fitur Baru</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Detail Pesan atau Kendala Teknis
                </label>
                <textarea
                  rows={4}
                  value={messageBody}
                  onChange={(e) => {
                    setMessageBody(e.target.value);
                    setTicketPrepared(false);
                  }}
                  placeholder="Tuliskan pertanyaan, alamat URL proyek jika ada kendala, atau rincian pesan Anda secara jelas..."
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-600"
                />
              </div>

              {formError && (
                <p className="text-xs text-red-600 font-medium">{formError}</p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl inline-flex items-center gap-1.5 transition-colors shadow-xs"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Siapkan & Salin Tiket Pesan</span>
                </button>

                {ticketPrepared && (
                  <a
                    href={buildMailtoHref()}
                    className="px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Buka Aplikasi Email ({AED_CONTACT_EMAIL})</span>
                  </a>
                )}
              </div>

              {ticketPrepared && (
                <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-800">
                  Tiket pesan Anda telah disalin ke papan klip dan tautan pengiriman
                  langsung ke <strong>{AED_CONTACT_EMAIL}</strong> sudah siap. Klik{' '}
                  <strong>Buka Aplikasi Email</strong> di atas atau tempel pesan pada
                  layanan email pilihan Anda.
                </div>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
