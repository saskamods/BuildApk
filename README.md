# Aed Studio Apk

Studio **Web ke APK Android** modern, ringan, dan ramah RAM yang berjalan mandiri di browser menggunakan WebCrypto (`crypto.subtle`). Dilengkapi encoder biner `AndroidManifest.xml` (AXML), `zipalign` 4-byte, Keystore RSA-2048 `.p12`, Target SDK Android terbaru (**Android 17 — API 37**), penandatanganan tiga lapis **APK Signature Scheme v1 + v2 + v3 (`META-INF/AED.RSA`)**, serta opsi ekspor proyek **Kotlin + Gradle** lengkap.

- **Brand**: Aed Studio Apk
- **Kontak Resmi**: `saskamods@gmail.com`
- **Lokasi Operasional**: Malangbong, Kabupaten Garut, Jawa Barat, Indonesia

---

## Fitur Utama

### 1. Sumber Web & Identitas Paket
- Mendukung konversi dari **URL Website** (dengan fitur *Deteksi Otomatis* metadata & ikon) maupun bundel **HTML / ZIP Offline**.
- Pengaturan Nama Aplikasi, Package ID, versi, kode versi, Min SDK (**Android 6.0 / API 23 – Android 10 / API 29**), dan Target SDK (**Android 14 / API 34 – Android 17 / API 37** sebagai bawaan).
- Tata letak ringkas: tombol **Bangun APK** dan **Lanjut** berada tepat di atas bagian *Spesifikasi Mesin Kompilasi & Standar Keamanan Android Terbaru*.

### 2. Ikon & Splash Screen Modern
- Pilihan **4 preset ikon modern** (*Cobalt Prism*, *Aurora Wave*, *Emerald Cube*, *Origami Coral*) dan **2 preset splash screen** (*Obsidian Cobalt*, *Arctic Aurora*).
- Mendukung unggah gambar kustom untuk ikon aplikasi (otomatis membentuk adaptive icon) dan layar pembuka (Splash Screen).

### 3. Izin Awal, Pengunduh Semua File & Fitur Native
- **Pengunduh Universal**: Memperbaiki dan menangani unduhan HTTP/HTTPS, tautan `blob:`, `data:` (base64 & URL-encoded), elemen `<a download>` yang dibuat dinamis oleh JavaScript, serta `window.open()` langsung ke folder `Download` perangkat melalui jembatan native (`window.AndroidBridge`).
- **Otomatisasi Izin Saat Pertama Dibuka**: Meminta izin yang dibutuhkan saat aplikasi pertama kali dijalankan, lengkap dengan dialog penjelasan opsional sebelum pop-up sistem Android.
- **4 Izin Utama**: Penyimpanan & File, Notifikasi Unduhan, Kamera Foto / QR, dan Lokasi GPS.
- **3 Mode Mesin**: *WebView Hybrid*, *Chrome TWA*, dan *Mode Kiosk / Ujian*.
- **4 Fitur Native Inti**: *Swipe Pull-to-Refresh*, *Upload File & Kamera*, *Link WhatsApp & Aplikasi Luar*, serta *Pinch-to-Zoom*.
- **Pengaturan Tambahan (Opsional)**: Menu lipat berisi izin ekstra (Mikrofon, Getar, Biometrik, Bluetooth Print), Navigasi Bawah Native (maks. 5 tab), Custom User-Agent, teks layar offline, CSS kustom, dan JavaScript kustom.

### 4. Monetisasi Iklan Terpadu
- Mendukung **Google AdMob** (App ID, Banner, Interstitial, Rewarded, App Open, plus Mode Tes resmi) serta script/banner sponsor iklan web.

### 5. Keamanan & Mode CBT Exambro
- Dukungan `FLAG_SECURE` (blokir tangkapan layar), *Kiosk Screen Pinning*, PIN keluar pengawas, layar tetap menyala (*Keep Screen Awake*), dialog konfirmasi keluar, kontrol *Cleartext HTTP*, dan opsi *R8 Minify*.

### 6. Keystore & Tanda Tangan v1 + v2 + v3
- Pembuatan sertifikat & Keystore RSA-2048 (`.p12`) langsung di browser dengan format *Distinguished Name* bawaan:
  `CN=Aedkacrut, OU=Aed Studio Apk, O=Aedkacrut, L=Malangbong, ST=Garut, C=ID`
- Mendukung verifikasi penuh tiga skema:
  - **JAR Signing v1** (`META-INF/AED.SF` + `META-INF/AED.RSA`)
  - **APK Signature Scheme v2** (`0x7109871a` + proteksi anti-downgrade `0xbeeff00d`)
  - **APK Signature Scheme v3** (`0xf05368c0`)

### 7. Ekspor Proyek Kotlin + Gradle & Preset Industri
- Menghasilkan proyek Android native **Kotlin + Gradle** siap build (mencakup `<queries>`, `autoVerify` App Links, `network_security_config.xml`, `file_paths.xml` dengan jalur `Download`, adaptive icon, dan `gradle.properties`).
- **4 Template Cepat**: *Web App & Downloader*, *Portal Media + AdMob*, *Toko & Kasir POS*, dan *CBT Ujian Anti-Curang*.
- Manajemen proyek tersimpan lokal (buat baru, duplikasi, hapus, impor/ekspor JSON), inspeksi kode sumber langsung di browser, serta tombol **mode terang / gelap** di pojok kanan atas bilah navigasi.

### 8. SEO & Kesiapan Google AdSense
- Dilengkapi **6 Artikel Panduan Teknis Developer**, **12 Tanya Jawab (FAQ)**, halaman **Tentang Kami**, **Kebijakan Privasi**, **Syarat & Ketentuan**, **Penafian (Disclaimer)**, **Hubungi Kami** (`saskamods@gmail.com`), **Banner Persetujuan Cookie**, `ads.txt`, `robots.txt`, `sitemap.xml` dinamis, serta Schema.org JSON-LD.

---

## Struktur Proyek Utama

```text
.
├── .github/workflows/deploy.yml   # Workflow build & deploy otomatis ke GitHub Pages
├── public/
│   ├── .nojekyll                  # Menonaktifkan Jekyll di GitHub Pages
│   ├── ads.txt                    # Template Authorized Digital Sellers AdSense
│   ├── favicon.svg                # Ikon situs
│   ├── robots.txt                 # Aturan crawler & referensi sitemap
│   └── sitemap.xml                # Template sitemap (diperbarui otomatis saat deploy)
├── scripts/
│   └── generate-sitemap.mjs       # Generator sitemap.xml, robots.txt, canonical & 404.html
├── server/                        # Engine APK server (Python) & aset template DEX/AXML
├── src/
│   ├── components/                # Komponen UI (TopBar, SidebarNav, SiteFooter, Modal, dll.)
│   │   └── sections/              # Halaman fitur & halaman panduan/legal
│   ├── constants/                 # Preset industri, ikon/splash, & konten editorial
│   ├── types/                     # Definisi TypeScript konfigurasi APK
│   └── utils/                     # Engine APK browser, downloader JS, generator ikon & Kotlin
├── index.html                     # Entry HTML, meta SEO & Schema.org JSON-LD
├── server.ts                      # Server Express + Vite middleware (mode pengembangan/full-stack)
└── vite.config.ts                 # Konfigurasi Vite (mendukung VITE_BASE_PATH)
```

---

## Menjalankan di Lokal

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan (port 3000)
npm run dev

# 3. Pemeriksaan tipe TypeScript
npm run lint

# 4. Bangun versi produksi ke folder dist/
npm run build

# 5. Jalankan build produksi dengan server Node.js (opsional)
npm run start
```

---

## Cara Deploy ke GitHub Pages

1. Push proyek ini ke repositori GitHub (branch `main`).
2. Buka **Settings → Pages** pada repositori GitHub Anda, lalu ubah **Source** menjadi **GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` akan otomatis:
   - Memasang dependensi dan membangun proyek ke folder `dist/`.
   - Menyesuaikan `VITE_BASE_PATH` secara otomatis (mendukung URL user `https://<user>.github.io/`, URL repositori `https://<user>.github.io/<repo>/`, maupun domain kustom).
   - Menjalankan `scripts/generate-sitemap.mjs` untuk membuat `dist/sitemap.xml`, `dist/robots.txt`, memperbarui URL canonical/OpenGraph/JSON-LD pada `dist/index.html`, serta menyalin `dist/404.html` untuk routing SPA.
   - Memastikan file `dist/.nojekyll` tersedia lalu men-deploy ke GitHub Pages.
4. *(Opsional)* Untuk memperbarui `sitemap.xml`, `robots.txt`, dan `404.html` secara manual di lokal:
   ```bash
   SITE_URL=https://domain-anda.com npm run build
   SITE_URL=https://domain-anda.com node scripts/generate-sitemap.mjs
   ```

> **Catatan:** Berkas `public/sitemap.xml`, `public/robots.txt`, `public/ads.txt`, dan `index.html` tidak lagi memakai `aedkacrut.pages.dev` dan menggunakan placeholder `https://username.github.io/` yang otomatis diganti dengan URL GitHub Pages asli Anda saat proses deploy berjalan.

---

## Panduan Aktivasi Google AdSense

1. Masuk ke dasbor **Google AdSense**, lalu tambahkan domain situs GitHub Pages / domain kustom Anda.
2. Buka `public/ads.txt`, hapus tanda pagar `#` pada baris terakhir, lalu ganti `pub-0000000000000000` dengan **Publisher ID** resmi Anda (`pub-XXXXXXXXXXXXXXXX`).
3. Tambahkan skrip verifikasi berikut di dalam tag `<head>` pada `index.html`:
   ```html
   <script
     async
     src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
     crossorigin="anonymous"
   ></script>
   ```
4. Push perubahan ke branch `main` agar GitHub Pages otomatis memperbarui situs, lalu ajukan peninjauan di Google AdSense.

---

@ 2026 Aed Studio Creative | All rights reserved *(tahun otomatis mengikuti sistem di dalam aplikasi)*
