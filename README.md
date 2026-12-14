AuraTab — Custom Live Wallpaper & Ambient New TabAuraTab adalah ekstensi peramban berbasis Manifest V3 yang mengubah halaman New Tab menjadi ruang kerja personal yang hidup, tenang, dan berkinerja tinggi. Dirancang dengan arsitektur 100% lokal (zero-server) dan zero-flicker boot 0 ms, AuraTab memadukan video atau animasi .gif resolusi tinggi, sintesis audio ambient, efek partikel interaktif 60 FPS, serta utilitas produktivitas minimalis tanpa membebani GPU maupun privasi pengguna.Fitur Utama1. Mesin Media & Performa Zero-FlickerDukungan Multi-Media Lokal (.mp4, .webm, .ogg, .gif): Unggah dan kelola banyak wallpaper bergerak sekaligus di dalam galeri lokal (IndexedDB dengan kapasitas unlimitedStorage), lengkap dengan opsi Auto-Shuffle setiap kali membuka tab baru.Zero-Flicker Pre-Paint Boot (0 ms): Memotret frame awal media menjadi poster WebP terkompresi di localStorage yang langsung dirender oleh boot.js sebelum React dimuat, lalu bertransisi mulus (crossfade) ke video aktif.Auto-Pause Multi-Tab (Page Visibility API): Otomatis menjeda pemutaran video dan animasi partikel saat pengguna berpindah ke tab lain atau me-minimize jendela browser.Smart Battery Guard (Battery Status API): Menurunkan kepadatan partikel kanvas secara otomatis ketika daya baterai laptop berada di bawah 20% dan tidak sedang diisi daya.2. Atmosfer Visual & Audio ReaktifSmart Adaptive Theme: Mengekstrak palet warna paling hidup (vibrant hue) dari wallpaper aktif melalui Canvas untuk mewarnai aksen antarmuka (--accent-color) secara otomatis.Interactive Canvas Particle Engine: Lapisan partikel 60 FPS (Kunang-Kunang, Hujan, Salju, Kelopak Bunga) yang bereaksi halus terhadap gerakan kursor mouse.Spatial Cursor Parallax: Memberikan efek kedalaman 3D pada latar belakang menggunakan akselerasi GPU (translate3d).Custom Local Audio & Web Audio Visualizer: Ganti suara asli video dengan lagu lokal favorit (.mp3, .wav, .ogg) atau gunakan Synthesized Ambient Sound (Hujan, Deep Brown Noise, Angin) yang dibangun murni lewat Web Audio API tanpa file aset eksternal—lengkap dengan spektrum visualizer reaktif di bawah jam.3. Produktivitas & PrivasiJam Digital & Search Bar Kustom: Mendukung format 12/24 jam, pilihan tipografi (Sans, Serif, Mono), serta mesin pencari terintegrasi (Google, DuckDuckGo, Bing, YouTube).Widget Modular Opt-In: Dilengkapi Quick Links (pintasan situs favorit dengan favicon otomatis) dan Mini Pomodoro Focus Timer yang dapat ditampilkan atau disembunyikan kapan saja.Instant Zen Mode: Tekan tombol Z atau klik ganda pada area kosong untuk menyembunyikan seluruh elemen UI.Cadangkan & Pulihkan (.json): Ekspor dan impor seluruh konfigurasi tampilan beserta Quick Links dalam format JSON yang tervalidasi.Teknologi yang DigunakanFrontend: React 19, Vite, Tailwind CSS v4, Lucide IconsBrowser & Web APIs: Chrome Extension Manifest V3, IndexedDB, LocalStorage, HTML5 Canvas 2D, Web Audio API, Page Visibility API, Battery Status APIStruktur Proyeklive-wallpaper-newtab/
├── public/
│   ├── icons/                 # Ikon resmi ekstensi (16px, 48px, 128px)
│   ├── boot.js                # Skrip pre-paint 0ms sebelum React dimuat
│   └── manifest.json          # Konfigurasi Manifest V3
├── src/
│   ├── components/
│   │   ├── AudioPlayerPill.jsx # Kontrol mini pemutar audio lokal
│   │   ├── AudioVisualizer.jsx # Spektrum frekuensi audio real-time
│   │   ├── ClockWidget.jsx     # Jam digital & tanggal adaptif
│   │   ├── ParticleCanvas.jsx  # Mesin partikel interaktif 60 FPS
│   │   ├── PomodoroWidget.jsx  # Timer fokus ringkas
│   │   ├── QuickLinks.jsx      # Pintasan situs kustom
│   │   ├── SearchBar.jsx       # Bilah pencarian multi-engine
│   │   ├── SettingsDrawer.jsx  # Panel pengaturan glassmorphism
│   │   └── VideoStage.jsx      # Stage pemutar video/GIF & spatial parallax
│   ├── engine/
│   │   ├── audioEngine.js      # Analyser & generator suara ambient Web Audio
│   │   ├── batteryGuard.js     # Pemantau status daya perangkat
│   │   ├── db.js               # Lapisan penyimpanan IndexedDB (AuraTabDB)
│   │   ├── fastCache.js        # Cache cepat localStorage & sanitasi JSON
│   │   ├── mediaProcessor.js   # Validasi codec, snapshot & ekstraksi warna
│   │   └── visibilityGuard.js  # Pengendali auto-pause saat tab tersembunyi
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── newtab.html
├── package.json
└── vite.config.js
Instalasi & Pengembangan LokalPrasyaratNode.js versi 18 atau lebih baruBrowser berbasis Chromium (Google Chrome, Microsoft Edge, Brave, Arc)Langkah PemasanganKloning repositori inigit clone https://github.com/username/auratab.git
cd auratab
Instal dependensinpm install
Bangun ekstensi untuk produksinpm run build
Perintah ini akan menghasilkan paket ekstensi siap pakai di dalam folder dist/.Muat ke dalam BrowserBuka halaman ekstensi browser (chrome://extensions atau edge://extensions).Aktifkan Developer mode di pojok kanan atas.Klik Load unpacked dan pilih folder dist/.Buka tab baru (Ctrl + T / Cmd + T) untuk mulai menggunakan AuraTab.Pintasan KeyboardPintasanFungsiZMasuk atau keluar dari Zen Mode (menyembunyikan seluruh UI)Klik Ganda (Latar)Masuk atau keluar dari Zen ModeLisensiDirilis di bawah lisensi MIT. Bebas digunakan, dimodifikasi, dan didistribusikan untuk keperluan pribadi maupun pengembangan lebih lanjut.