export interface DeveloperGuideArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  readTime: string;
  updatedDate: string;
  sections: Array<{
    heading: string;
    paragraphs: string[];
    checklist?: string[];
  }>;
}

export interface StudioFaqItem {
  id: string;
  category: 'Teknis APK' | 'Keystore & Keamanan' | 'Monetisasi & Kebijakan' | 'Publikasi & Lisensi';
  question: string;
  answer: string;
}

export const DEVELOPER_GUIDE_ARTICLES: DeveloperGuideArticle[] = [
  {
    id: 'arsitektur-webview-twa-kiosk',
    category: 'Arsitektur Android',
    title:
      'Arsitektur Konversi Web ke APK Modern: Memilih Antara Native WebView, Trusted Web Activity (TWA), dan Mode Kiosk CBT',
    summary:
      'Panduan teknis memahami cara mesin Android merender aplikasi berbasis web, manajemen memori, serta kriteria pemilihan mode runtime sesuai kebutuhan produksi.',
    readTime: '6 menit baca',
    updatedDate: 'November 2026',
    sections: [
      {
        heading: 'Mengapa Pemilihan Mesin Render Menentukan Kualitas APK',
        paragraphs: [
          'Mengubah situs web atau Progressive Web App (PWA) menjadi paket aplikasi Android (.apk) bukan sekadar membungkus tautan URL ke dalam jendela peramban. Setiap kategori aplikasi membutuhkan integrasi sistem operasi yang berbeda, mulai dari akses kamera untuk unggah dokumen, penyimpanan file unduhan lintas format, hingga penguncian layar penuh untuk kebutuhan ujian berbasis komputer (Computer-Based Test / CBT).',
          'Pada ekosistem Android modern hingga Android 17 (API Level 37), pengembang memiliki tiga pendekatan arsitektur utama: Android System WebView dengan jembatan JavaScript (JS Bridge), Trusted Web Activity (TWA) berbasis Custom Tabs terverifikasi Digital Asset Links, serta Dedicated Kiosk Engine untuk perangkat operasional dan pendidikan.',
        ],
      },
      {
        heading: 'Perbandingan Teknis Ketiga Mode Engine di Aed Studio Apk',
        paragraphs: [
          'Mode Native WebView memberikan kendali penuh atas siklus hidup halaman, penyuntikan CSS/JavaScript khusus, penanganan skema blob: dan data: untuk pengunduhan segala jenis berkas, serta fallback halaman offline kustom saat perangkat kehilangan sinyal seluler. Pendekatan ini sangat ideal untuk aplikasi sistem informasi, toko daring UMKM, kasir POS, dan portal internal.',
          'Sebaliknya, Trusted Web Activity (TWA) memanfaatkan mesin peramban utama perangkat untuk berbagi sesi login dan cache Service Worker secara langsung, namun mewajibkan verifikasi kepemilikan domain melalui berkas /.well-known/assetlinks.json yang ditandatangani dengan sidik jari SHA-256 Keystore aplikasi Anda.',
        ],
        checklist: [
          'Gunakan Native WebView apabila aplikasi membutuhkan tombol navigasi bawah, JS Bridge hardware, kamera/file chooser langsung, atau bundel HTML/ZIP offline.',
          'Gunakan Trusted Web Activity (TWA) apabila situs sudah berstatus PWA penuh dengan HTTPS valid dan Anda mengunggah assetlinks.json ke server domain utama.',
          'Gunakan Mode Kiosk / CBT Exambro untuk ujian sekolah atau terminal kasir yang mewajibkan Screen Pinning, pemblokiran tangkapan layar (FLAG_SECURE), dan PIN pengawas.',
        ],
      },
    ],
  },
  {
    id: 'skema-tanda-tangan-apk-v1-v2-v3',
    category: 'Kriptografi & Rilis',
    title:
      'Memahami Tanda Tangan Kriptografis APK Signature Scheme v1 + v2 + v3 dan Sertifikat RSA-2048 (AED.RSA)',
    summary:
      'Penjelasan mendalam mengenai struktur blok tanda tangan biner Android, perlindungan downgrade serangan stripping, serta manajemen Keystore PKCS#12 (.p12).',
    readTime: '7 menit baca',
    updatedDate: 'November 2026',
    sections: [
      {
        heading: 'Evolusi Verifikasi Paket Aplikasi di Sistem Operasi Android',
        paragraphs: [
          'Setiap paket .apk wajib memiliki tanda tangan digital yang valid sebelum diizinkan dipasang oleh Package Manager Android. Sejak generasi awal Android, skema v1 (JAR Signing) menyimpan berkas MANIFEST.MF, berkas tanda tangan .SF, serta sertifikat PKCS#7/CMS di dalam direktori META-INF/AED.RSA. Meskipun kompatibel dengan perangkat lama, skema v1 hanya memverifikasi entri berkas satu per satu sehingga tidak melindungi metadata struktur arsip ZIP secara menyeluruh.',
          'Untuk menutup celah tersebut, Android memperkenalkan APK Signature Scheme v2 (ID blok 0x7109871a pada Android 7.0+) yang menghitung hash Merkle Tree SHA-256 per potongan 1 MB atas seluruh isi biner APK, kemudian disempurnakan melalui APK Signature Scheme v3 (ID blok 0xf05368c0 pada Android 9.0 hingga Android 17) yang mendukung atribut rentang SDK serta struktur rotasi kunci kriptografis.',
        ],
      },
      {
        heading: 'Keunggulan Penandatanganan Ganda Tiga Lapis (v1 + v2 + v3)',
        paragraphs: [
          'Aed Studio Apk secara otomatis menerapkan ketiga skema tanda tangan sekaligus (v1 + v2 + v3) menggunakan kunci privat RSA 2048-bit dan algoritma digest SHA-256 langsung melalui WebCrypto API di peramban pengguna. Blok v2 turut menyematkan atribut perlindungan stripping (0xbeeff00d) yang terhubung ke skema v3 dan header X-Android-APK-Signed: 2, 3 pada META-INF/AED.SF agar paket tidak dapat dimodifikasi oleh pihak ketiga.',
          'Karena seluruh pembangkitan pasangan kunci RSA-2048 dan penyusunan berkas PKCS#12 (.p12) berlangsung secara lokal di memori peramban Anda, kunci rahasia tanda tangan rilis Anda tetap sepenuhnya berada di tangan Anda tanpa pernah disimpan di server eksternal.',
        ],
        checklist: [
          'Simpan cadangan berkas Keystore (.p12) dan kata sandi di tempat aman karena pembaruan versi aplikasi di masa depan wajib memakai sertifikat yang sama.',
          'Pastikan masa berlaku sertifikat minimal 25 tahun sesuai persyaratan distribusi toko aplikasi Android modern.',
          'Gunakan nilai Distinguished Name (CN, OU, O, L, ST, C) yang mencerminkan identitas organisasi pengembang secara akurat.',
        ],
      },
    ],
  },
  {
    id: 'standar-target-sdk-android-terbaru',
    category: 'Kepatuhan Platform',
    title:
      'Standar Target SDK Android Terbaru (API 36 & Android 17 API 37): Perizinan Runtime dan Pengunduhan Semua Jenis File',
    summary:
      'Cara menyesuaikan deklarasi AndroidManifest.xml dengan kebijakan keamanan Android generasi terbaru tanpa mengorbankan kemudahan unduh dokumen dan media.',
    readTime: '6 menit baca',
    updatedDate: 'November 2026',
    sections: [
      {
        heading: 'Perubahan Perilaku Sistem Ketika Menaikkan Target SDK',
        paragraphs: [
          'Menetapkan targetSdkVersion ke versi Android paling mutakhir seperti Android 16 (API 36) dan Android 17 (API 37) memastikan aplikasi mendapatkan peningkatan efisiensi baterai, tata letak layar penuh modern, serta perlindungan privasi sandbox terbaru. Namun, Android menerapkan aturan ketat terkait izin penyimpanan (Scoped Storage) dan izin notifikasi (POST_NOTIFICATIONS).',
          'Pada perangkat Android lawas (API 29 ke bawah), aplikasi masih mengandalkan izin WRITE_EXTERNAL_STORAGE. Sementara pada Android 13 hingga Android 17, izin baca media dipecah menjadi izin granular (READ_MEDIA_IMAGES, READ_MEDIA_VIDEO, READ_MEDIA_AUDIO) dan penyalinan berkas unduhan umum (PDF, ZIP, APK, DOCX, XLSX) dikelola secara aman melalui sistem DownloadManager serta MediaStore tanpa harus meminta akses seluruh isi penyimpanan perangkat.',
        ],
      },
      {
        heading: 'Penanganan Unduhan Skema Blob, Data URI, dan Izin Pertama Dibuka',
        paragraphs: [
          'Banyak aplikasi web modern menghasilkan laporan PDF, faktur kasir, atau cadangan data langsung di memori JavaScript menggunakan URL skema blob: atau data:base64. Secara bawaan, komponen WebView standar sering gagal mengunduh tautan semacam ini.',
          'Mesin runtime Aed Studio Apk menyertakan jembatan konversi otomatis yang menangkap aliran blob: dan data:, meneruskan metadata nama berkas serta tipe MIME (*/*), sekaligus menampilkan dialog rasionalisasi perizinan saat aplikasi pertama kali dibuka pasca-instalasi agar pengguna memahami alasan penggunaan izin notifikasi dan media.',
        ],
        checklist: [
          'Gunakan Target SDK terbaru (API 37 / Android 17) untuk kompatibilitas perangkat baru dan kepatuhan standar distribusi terkini.',
          'Aktifkan fitur penjelasan izin (Permission Rationale Dialog) agar pengguna memahami fungsi izin sebelum jendela sistem muncul.',
          'Hanya aktifkan izin sensitif seperti Kamera, Mikrofon, atau Lokasi apabila situs web Anda benar-benar memiliki fitur yang membutuhkannya.',
        ],
      },
    ],
  },
  {
    id: 'optimasi-website-sebelum-konversi-apk',
    category: 'Optimasi UX & Performa',
    title:
      'Daftar Periksa Optimasi Website & Aplikasi Web Agar Terasa Cepat dan Responsif Layaknya Aplikasi Native',
    summary:
      'Teknik merancang tata letak responsif, mencegah pergeseran viewport, mengoptimalkan ukuran aset, dan membangun pengalaman offline yang halus.',
    readTime: '5 menit baca',
    updatedDate: 'November 2026',
    sections: [
      {
        heading: 'Desain Antarmuka Mobile-First Tanpa Hambatan Navigasi',
        paragraphs: [
          'Pengguna aplikasi Android mengharapkan respons sentuhan yang instan, ukuran tombol minimal 44×44 piksel, dan tidak adanya zoom tidak sengaja ketika mengetik pada kolom formulir. Pastikan halaman web Anda memiliki deklarasi meta viewport standar (width=device-width, initial-scale=1) serta menggunakan ukuran huruf minimal 16px pada elemen input agar tampilan tetap stabil.',
          'Selain itu, hindari ketergantungan pada jendela pop-up baru yang terpisah untuk alur penting seperti autentikasi atau pembayaran. Rancang navigasi satu jendela yang bersih dan manfaatkan fitur Deep Link Eksternal otomatis untuk tautan WhatsApp, telepon, surat elektronik, atau peta.',
        ],
      },
      {
        heading: 'Strategi Caching dan Halaman Fallback Saat Koneksi Terputus',
        paragraphs: [
          'Aplikasi native yang baik tidak pernah menampilkan layar pesan galat teknis peramban seperti ERR_INTERNET_DISCONNECTED di hadapan pengguna akhir. Dengan mengaktifkan halaman Offline Fallback kustom di Aed Studio Apk, pengguna akan melihat antarmuka bermerek yang rapi lengkap dengan tombol Muat Ulang otomatis begitu koneksi internet pulih.',
          'Untuk aplikasi alat hitung, katalog produk statis, atau modul belajar mandiri, Anda juga dapat mengemas seluruh berkas HTML, CSS, JavaScript, dan gambar ke dalam mode Bundel ZIP Offline sehingga aplikasi berjalan seketika tanpa memerlukan kuota internet sama sekali.',
        ],
        checklist: [
          'Pastikan seluruh aset skrip, gaya, dan gambar dimuat melalui protokol aman HTTPS.',
          'Kompres gambar ikon dan layar pembuka (Splash Screen) agar ukuran akhir berkas .apk tetap ramping dan hemat RAM.',
          'Uji alur tombol kembali (Back button) perangkat Android agar selaras dengan riwayat halaman aplikasi web Anda.',
        ],
      },
    ],
  },
  {
    id: 'integrasi-iklan-admob-sesuai-kebijakan',
    category: 'Monetisasi & Kebijakan',
    title:
      'Panduan Monetisasi Aplikasi & Web Secara Aman: Kepatuhan Kebijakan Google AdMob dan Google Publisher Policies',
    summary:
      'Praktik terbaik penempatan ruang iklan Banner dan Interstitial yang nyaman bagi pengguna sekaligus mematuhi pedoman kualitas penayang resmi.',
    readTime: '6 menit baca',
    updatedDate: 'November 2026',
    sections: [
      {
        heading: 'Prinsip Utama Monetisasi yang Berkelanjutan dan Ramah Pengguna',
        paragraphs: [
          'Monetisasi iklan yang sehat selalu menempatkan pengalaman pengguna dan keaslian nilai konten sebagai prioritas utama. Baik ketika Anda memasang Google AdMob pada aplikasi Android maupun Google AdSense pada situs web, kebijakan Google secara tegas melarang penempatan iklan yang memicu klik tidak disengaja, menutupi tombol navigasi utama, atau muncul pada layar tanpa konten fungsional.',
          'Selalu gunakan Unit ID Pengujian (Test Mode) resmi selama tahap pengembangan dan pengujian internal aplikasi. Mengklik iklan produksi milik sendiri—meskipun hanya untuk mencoba—merupakan pelanggaran serius yang dapat menyebabkan pembatasan penayangan iklan atau penangguhan akun penayang.',
        ],
      },
      {
        heading: 'Aturan Penempatan Banner & Frekuensi Interstitial yang Direkomendasikan',
        paragraphs: [
          'Untuk iklan Banner, letakkan slot secara tetap di tepi atas atau tepi bawah layar di luar area konten interaktif sehingga konten web tidak bergeser mendadak saat iklan selesai dimuat. Berikan jarak aman yang jelas antara tepi banner dengan bilah navigasi bawah aplikasi.',
          'Untuk iklan layar penuh (Interstitial), tampilkan hanya pada jeda transisi alami antarhalaman—misalnya setiap 4 atau 5 perpindahan halaman artikel—dan jangan pernah menampilkannya tepat sebelum aplikasi ditutup atau sesaat sebelum pengguna menekan tombol unduh.',
        ],
        checklist: [
          'Wajib menyediakan halaman Kebijakan Privasi yang menjelaskan penggunaan pengenal iklan (Advertising ID / Cookie) secara transparan.',
          'Pastikan situs atau konten aplikasi yang dimonetisasi merupakan karya asli, legal, dan memberikan manfaat nyata bagi pengunjung.',
          'Matikan Mode Tes hanya ketika aplikasi siap dipublikasikan secara resmi kepada pengguna akhir.',
        ],
      },
    ],
  },
  {
    id: 'keamanan-aplikasi-ujian-cbt-exambro',
    category: 'Keamanan & Pendidikan',
    title:
      'Membangun Aplikasi Ujian Sekolah (CBT Exambro) yang Aman dengan Screen Pinning, FLAG_SECURE, dan PIN Pengawas',
    summary:
      'Panduan bagi sekolah, madrasah, dan lembaga pelatihan dalam mengonfigurasi ambang keamanan aplikasi ujian daring berbasis Android.',
    readTime: '5 menit baca',
    updatedDate: 'November 2026',
    sections: [
      {
        heading: 'Tantangan Integritas Pelaksanaan Ujian Berbasis Perangkat Siswa',
        paragraphs: [
          'Pelaksanaan evaluasi akademik menggunakan ponsel pintar (Bring Your Own Device) menuntut pembatasan akses sementara agar peserta ujian fokus pada lembar soal dan tidak berpindah ke aplikasi pesan instan, mesin pencari, maupun perekam layar.',
          'Melalui modul Keamanan & CBT di Aed Studio Apk, administrator teknologi informasi sekolah dapat menyematkan bendera jendela sistem WindowManager.LayoutParams.FLAG_SECURE yang secara otomatis memblokir tangkapan layar (screenshot), perekaman layar (screen recording), serta menyembunyikan cuplikan soal pada tampilan daftar aplikasi terakhir (Recent Apps).',
        ],
      },
      {
        heading: 'Kombinasi Kiosk Lock Task, User-Agent Khusus, dan Kode PIN Pengawas',
        paragraphs: [
          'Selain pemblokiran tangkapan layar, fitur Kiosk Screen Pinning mengunci aplikasi di layar depan perangkat dan dipadukan dengan dialog keluar berproteksi PIN Pengawas. Peserta hanya dapat menutup sesi aplikasi setelah memasukkan kode PIN yang dipegang oleh pengawas ruang ujian.',
          'Administrator server ujian (seperti Moodle, CandyCBT, atau ZyaCBT) juga dapat menetapkan string Custom User-Agent unik pada konfigurasi APK sehingga halaman soal di server hanya bersedia terbuka apabila diakses melalui aplikasi resmi sekolah, bukan melalui peramban biasa.',
        ],
        checklist: [
          'Nonaktifkan seluruh modul iklan saat merakit aplikasi khusus ujian sekolah (CBT Exambro) demi kenyamanan siswa.',
          'Aktifkan fitur Layar Tetap Menyala (Keep Screen Awake) agar layar ponsel peserta tidak meredup saat membaca wacana soal panjang.',
          'Uji coba aplikasi pada beberapa merek perangkat Android sebelum hari pelaksanaan ujian utama.',
        ],
      },
    ],
  },
];

export const STUDIO_FAQ_ITEMS: StudioFaqItem[] = [
  {
    id: 'faq-1',
    category: 'Teknis APK',
    question: 'Apakah file APK yang dihasilkan bisa langsung dipasang di HP Android tanpa Android Studio?',
    answer:
      'Ya. Aed Studio Apk dilengkapi mesin kompilasi biner mandiri berbasis WebCrypto di peramban yang menyusun AndroidManifest.xml biner (AXML), menyelaraskan batas 4-byte (zipalign), serta menandatangani paket menggunakan skema lengkap v1 + v2 + v3 (RSA-2048). Berkas .apk yang diunduh siap dipasang langsung pada perangkat Android 7.0 hingga Android 17.',
  },
  {
    id: 'faq-2',
    category: 'Keystore & Keamanan',
    question: 'Apa fungsi tanda tangan v1 + v2 + v3 dan berkas META-INF/AED.RSA di dalam APK?',
    answer:
      'Tanda tangan v1 (META-INF/AED.SF dan META-INF/AED.RSA) menjamin kompatibilitas verifikasi JAR klasik, v2 memverifikasi integritas biner seluruh blok ZIP terhadap modifikasi ilegal, sedangkan v3 mendukung verifikasi platform Android modern (API 28 hingga API 37+) lengkap dengan atribut perlindungan anti-downgrade. Ketiganya memastikan APK diterima dengan mulus oleh sistem keamanan Android terbaru.',
  },
  {
    id: 'faq-3',
    category: 'Keystore & Keamanan',
    question: 'Apakah kunci Keystore (.p12) dan aset saya aman saat dirakit di website ini?',
    answer:
      'Sangat aman. Pembangkitan kunci kriptografi RSA-2048, pembuatan sertifikat X.509v3, pengemasan ikon, hingga kompilasi APK dijalankan secara lokal di memori peramban Anda menggunakan standar Web Crypto API (crypto.subtle). Kunci privat maupun kata sandi Keystore Anda tidak disimpan di basis data server kami.',
  },
  {
    id: 'faq-4',
    category: 'Teknis APK',
    question: 'Versi Target SDK Android berapa yang digunakan oleh Aed Studio Apk?',
    answer:
      'Secara bawaan, Aed Studio Apk mengikuti versi Android paling baru saat ini yaitu Android 17 (API Level 37), serta menyediakan pilihan kompatibilitas untuk Android 16 (API 36), Android 15 (API 35), dan Android 14 (API 34) sesuai kebutuhan pengujian maupun distribusi pengembang.',
  },
  {
    id: 'faq-5',
    category: 'Teknis APK',
    question: 'Apakah APK hasil konversi mendukung pengunduhan semua jenis file seperti PDF, ZIP, DOCX, dan Blob?',
    answer:
      'Ya. Dengan mengaktifkan fitur Pengunduh Semua Jenis File dan Perizinan Saat Pertama Dibuka pada menu Izin & Unduhan, aplikasi secara otomatis menangani tautan unduhan langsung (*/*), aliran skema blob: dari JavaScript, serta data URI base64 agar tersimpan rapi ke folder Download perangkat.',
  },
  {
    id: 'faq-6',
    category: 'Teknis APK',
    question: 'Bisakah saya membuat aplikasi yang berjalan 100% offline tanpa koneksi internet?',
    answer:
      'Bisa. Pilih mode "HTML / ZIP Offline" pada bagian Sumber Konten Aplikasi, lalu unggah berkas index.html atau arsip .zip berisi aset web statis Anda (HTML, CSS, JS, gambar). Seluruh aset tersebut akan dikemas ke dalam folder assets/www/ di dalam APK sehingga berjalan mandiri tanpa internet.',
  },
  {
    id: 'faq-7',
    category: 'Publikasi & Lisensi',
    question: 'Siapa pemilik hak cipta atas aplikasi APK dan kode sumber Kotlin yang dihasilkan?',
    answer:
      'Anda memegang hak kepemilikan penuh atas proyek aplikasi yang Anda rakit beserta sertifikat Keystore (.p12) Anda, sepanjang konten situs web, merek dagang, dan aset gambar yang Anda gunakan merupakan milik sah Anda atau memiliki izin lisensi resmi.',
  },
  {
    id: 'faq-8',
    category: 'Publikasi & Lisensi',
    question: 'Bagaimana jika saya membutuhkan file Android App Bundle (.aab) untuk unggah ke Google Play Console?',
    answer:
      'Selain mengunduh file .apk siap pasang secara instan, Anda dapat mengunduh "Source Code (.zip)" pada jendela Build APK. Paket tersebut berisi proyek lengkap Android Studio (Kotlin + Gradle) beserta workflow otomatis GitHub Actions yang siap mengompilasi berkas .aab bertanda tangan Keystore yang sama.',
  },
  {
    id: 'faq-9',
    category: 'Monetisasi & Kebijakan',
    question: 'Bagaimana aturan penggunaan fitur Monetisasi Iklan (Google AdMob) di dalam APK?',
    answer:
      'Gunakan selalu mode ID Pengujian (Test Mode) selama proses pembuatan dan uji coba aplikasi. Ganti dengan App ID dan Ad Unit ID produksi milik Anda hanya ketika aplikasi siap dirilis ke publik, serta patuhi seluruh Kebijakan Program Google AdMob terkait penempatan iklan dan larangan klik tidak valid.',
  },
  {
    id: 'faq-10',
    category: 'Monetisasi & Kebijakan',
    question: 'Jenis situs web apa saja yang dilarang dikonversi menggunakan Aed Studio Apk?',
    answer:
      'Kami melarang keras konversi situs yang memuat phishing, penipuan, malware, perjudian daring, konten dewasa/pornografi, ujaran kebencian, pelanggaran hak cipta/pembajakan, maupun peniruan identitas aplikasi pihak ketiga tanpa izin sah. Pelanggaran atas ketentuan ini menjadi tanggung jawab penuh pengguna.',
  },
  {
    id: 'faq-11',
    category: 'Teknis APK',
    question: 'Mengapa muncul peringatan Play Protect "Aplikasi tidak dikenal" saat memasang APK secara manual?',
    answer:
      'Peringatan tersebut adalah perilaku standar sistem keamanan Android ketika memasang aplikasi baru secara mandiri (sideloading di luar Play Store) menggunakan sertifikat pengembang baru yang belum memiliki riwayat reputasi massal. Ketuk "Detail selengkapnya -> Tetap instal" jika APK tersebut adalah proyek yang baru Anda bangun sendiri.',
  },
  {
    id: 'faq-12',
    category: 'Publikasi & Lisensi',
    question: 'Ke mana saya dapat menghubungi tim pengembang Aed Studio Apk untuk bantuan atau kerja sama?',
    answer:
      'Anda dapat menghubungi tim dukungan teknis dan administrasi Aed Studio Apk kapan saja melalui surat elektronik resmi di saskamods@gmail.com atau melalui formulir pada halaman Hubungi Kami.',
  },
];
