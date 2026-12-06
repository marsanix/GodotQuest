# GodotQuest

Platform kursus interaktif untuk belajar **Godot Engine** dan **GDScript** dalam bahasa Indonesia. Aplikasi utama berjalan di browser—tanpa backend, tanpa build tools, dan tanpa akun. Tersedia juga **Playground Godot Web** eksperimental yang menjalankan Godot 4.7 asli melalui WebAssembly.

Dengan pendekatan belajar berbasis latihan, GodotQuest menggabungkan materi singkat, kuis, editor kode dengan syntax highlighting, simulator GDScript, target output otomatis, progres XP, streak, dan sertifikat penyelesaian.

## Fitur

- **Landing page** dengan kurikulum, alur belajar, FAQ, dan CTA.
- **24 pelajaran** dalam 6 modul: pengenalan Godot, GDScript, node/scene/signal, game 2D, proyek Pendar Rimba, dan roadmap lanjutan.
- **12 latihan koding interaktif** yang dijalankan langsung di browser.
- **12 kuis** dengan pembahasan per pertanyaan.
- **3 demo game playable** berbasis canvas yang disisipkan ke materi terkait:
  - **Platformer** — input, gerak, lompat, dan collision platform.
  - **Pendar Rimba** — mengumpulkan kunang-kunang di hutan malam, lengkap dengan skor, HUD, timer, dan alur Game Over.
  - **Ruang Gravitasi** — orb bercahaya, gravitasi, elastisitas, tumbukan, dan vektor kecepatan.
- **Editor GDScript** dengan syntax highlighting, auto-indent, line numbers, dan shortcut `Ctrl/Cmd + Enter` untuk menjalankan kode.
- **View Code** pada setiap demo: dialog GDScript ringkas yang fokus ke fungsi inti, memakai shape/vektor sederhana dengan warna demo, plus tombol salin.
- **Pemeriksaan otomatis** dengan membandingkan output terhadap target.
- **Playground simulator** untuk eksperimen bebas dengan contoh kode.
- **Godot Web Playground (PoC)** di `#/playground/godot`: GDScript dinamis dijalankan oleh **Godot 4.7 WebAssembly asli**, lengkap dengan console `print()`/error, rerun tanpa boot ulang, dan tombol Stop. Runtime dimuat sesuai permintaan (±38 MB).
- **Progres tersimpan** di `localStorage`: pelajaran selesai, XP, streak, kode terakhir, dan nama sertifikat.
- **Sertifikat** yang bisa dicetak atau disimpan sebagai PDF setelah semua pelajaran selesai.
- **Responsif** dan mendukung `prefers-reduced-motion` serta gaya print.

## Menjalankan

Prasyarat: browser modern (Chrome, Edge, Firefox, Safari). Node.js hanya diperlukan untuk server development dan pengujian.

```bash
# dari folder proyek
npm run dev
# app:    http://localhost:4173
# runtime: http://127.0.0.1:4174 (dimuat otomatis oleh app)
```

`npm run dev` menjalankan dua origin: aplikasi (4173) dan Godot runtime (4174). Godot Web Playground membutuhkan HTTP server karena WebAssembly dan iframe tidak dapat dimuat dari `file://`.

Alternatif untuk aplikasi utama tanpa Godot Playground: buka `index.html` langsung. Namun beberapa browser membatasi `localStorage` pada `file://`.

## Deployment

Aplikasi utama tidak membutuhkan build, tetapi Godot Web Playground membutuhkan **dua origin** dan **security headers**. Jangan menganggap deployment static biasa sudah aman.

- **App origin**: `index.html` + `assets/`.
- **Runtime origin** (subdomain/host terpisah): `godot-runner/host.html` + `godot-runner/build/`.
- Konfigurasi runtime ada di `<meta name="godot-runtime-origin">` pada `index.html`: `content` untuk dev lokal, `data-production` + `data-production-host` untuk production. App memilih otomatis berdasarkan hostname dan menolak origin yang sama dengan app.
- App CSP `frame-src` harus memuat origin runtime.
- Runtime CSP `frame-ancestors` harus memuat origin app.
- Kirim `.wasm` sebagai `application/wasm` dan `.pck` sebagai `application/octet-stream`.
- Jangan mengekspos `.git`, source, `README.md`, atau file dot.
- Aktifkan HTTPS + HSTS; jangan mencampur HTTP/HTTPS.

Contoh Nginx, daftar header, checklist, dan pemetaan OWASP ada di **[SECURITY.md](SECURITY.md)**. `tools/serve.cjs` adalah referensi development untuk dua origin, allowlist, MIME, dan header—bukan server production.

Hosting yang mendukung custom headers: Nginx/Apache/Caddy, Cloudflare Pages, Netlify/Vercel dengan konfigurasi headers. GitHub Pages tidak mendukung custom security headers; gunakan Cloudflare di depannya jika tetap memakai GitHub Pages.

### Deploy runtime ke subdomain GitHub Pages

Project ini memakai app di `https://godotquest.marsanix.web.id` dan runtime di `https://godotquest-runtime.marsanix.web.id`. Langkahnya:

1. Buat repo publik baru, misalnya `GodotQuest-runtime`.
2. Salin `godot-runner/host.html` dan folder `godot-runner/build/` ke repo itu dengan path yang sama (`godot-runner/...`). Tambahkan file kosong `.nojekyll` di root.
3. Aktifkan **Settings → Pages → Deploy from a branch → main / (root)**.
4. Set custom domain `godotquest-runtime.marsanix.web.id`. Di Cloudflare, buat CNAME `godotquest-runtime` → `marsanix.github.io` dengan proxy **DNS only** sampai sertifikat HTTPS GitHub aktif, lalu aktifkan **Enforce HTTPS**.
5. Setelah sertifikat aktif, aktifkan proxy Cloudflare (orange cloud) agar Transform Rules bisa menambahkan CSP dan header lain.
6. Verifikasi `https://godotquest-runtime.marsanix.web.id/godot-runner/host.html` dan `.../build/index.wasm` merespons 200; wasm harus `application/wasm`.
7. Jika domain app/runtime berubah, ubah `data-production` dan `data-production-host` di `index.html`.
8. Tambahkan header app dan runtime lewat Cloudflare Transform Rules. Tanpa proxy Cloudflare, GitHub Pages tidak mengirim CSP sama sekali. Detail nilai header ada di [SECURITY.md](SECURITY.md).

Setelah runtime dipindah ke subdomain, app origin tidak perlu menyajikan `godot-runner/`. Pada GitHub Pages seluruh repo ikut ter-publish, jadi blokir `/godot-runner/*` di host app lewat Cloudflare WAF/Transform Rule bila ingin allowlist ketat.

Runtime dimuat hanya saat pengguna membuka tab Godot Web dan menekan Jalankan/Muat, sehingga tidak memperlambat halaman lain. Untuk produksi, aktifkan kompresi Brotli/Gzip dan cache jangka panjang untuk aset runtime.

Karena routing memakai hash (`#/learn`, `#/lesson/...`), tidak perlu konfigurasi rewrite di server.

Font Google Fonts dimuat dari CDN; jika offline, aplikasi utama tetap berjalan dengan font sistem. Untuk kebijakan ketat, self-host font dan sesuaikan CSP.

## Keamanan

- Runtime Godot berjalan di **origin terpisah** di dalam iframe sandbox; kode user tidak dapat membaca `localStorage`/DOM aplikasi.
- Komunikasi memakai `postMessage` dengan validasi source, origin, dan tipe pesan.
- App dan runtime mengirim CSP, `X-Content-Type-Options`, `X-Frame-Options`/`frame-ancestors`, Referrer-Policy, Permissions-Policy, dan CORP.
- Static server hanya melayani allowlist path, menolak dotfile/traversal/symlink, dan hanya menerima GET/HEAD.
- State `localStorage` divalidasi schema; ID/kode asing dibuang.
- Detail, residual risk, dan checklist production: **[SECURITY.md](SECURITY.md)**.

## Struktur

```text
.
├── index.html
├── assets/
│   ├── css/styles.css        # design system & seluruh tampilan
│   └── js/
│       ├── data.js           # kurikulum, teori, kuis, latihan, solusi
│       ├── engine.js         # simulator subset GDScript
│       ├── ui.js             # state/progres, header/footer, toast, helper
│       ├── editor.js         # editor kode + syntax highlighting
│       ├── demos.js          # demo playable: platformer, Pendar Rimba, Ruang Gravitasi
│       ├── landing.js        # markup landing page
│       └── app.js            # router, dashboard, lesson player, playground, sertifikat
├── godot-runner/             # project Godot 4.7 + Web export (opsional)
│   ├── main.gd               # bridge JS ↔ Godot + dynamic GDScript runner
│   ├── main.tscn
│   ├── project.godot
│   ├── export_presets.cfg
│   ├── host.html             # wrapper origin runtime + postMessage relay
│   └── build/                # hasil export Web: index.html/js/wasm/pck
├── tools/
│   ├── serve.cjs             # server dev dua origin + headers/allowlist/MIME
│   ├── validate.cjs          # validasi solusi latihan & kunci kuis
│   ├── ui-check.cjs          # tes UI end-to-end via Chrome DevTools Protocol
│   ├── godot-check.cjs       # tes integrasi runtime Godot WebAssembly
│   └── security-check.cjs    # tes header, allowlist, MIME, isolasi origin
├── SECURITY.md               # model ancaman, OWASP mapping, config production
├── CLAUDE.md                 # instruksi pengembangan untuk AI agent
└── package.json
```

Untuk kontributor dan AI agent, baca [CLAUDE.md](CLAUDE.md)—dokumen tersebut merangkum arsitektur, konvensi, keputusan produk, alur pengujian, dan Definition of Done project ini.

## Menambah atau Mengubah Pelajaran

Semua konten ada di `assets/js/data.js` pada array `COURSE.modules`. Setiap pelajaran memiliki bentuk berikut:

```js
{
  id: 'nama-unik-pelajaran',
  title: 'Judul Pelajaran',
  summary: 'Ringkasan satu kalimat.',
  minutes: 12,
  xp: 25,
  type: 'code',              // 'code' atau 'quiz'
  theory: `<p>Materi HTML...</p>`,
  task: {                    // wajib untuk type: 'code'
    instructions: 'Instruksi dengan <code>HTML</code>.',
    starter: `# kode awal`,
    expectedOutput: ['baris 1', 'baris 2'],
    hints: ['petunjuk 1', 'petunjuk 2'],
    solution: `print("solusi")`
  },
  quiz: [                    // wajib untuk type: 'quiz'
    {
      q: 'Pertanyaan?',
      options: ['A', 'B', 'C'],
      answer: 0,
      explain: 'Pembahasan jawaban.'
    }
  ],
  demo: {                    // opsional: demo playable di dalam materi
    type: 'platformer',      // 'platformer' | 'pendar' | 'gravity'
    title: 'Coba kontrol player',
    text: 'Deskripsi singkat demo.',
    note: 'Kaitan demo dengan materi Godot.',
    options: { timeLimit: 30 } // opsional, khusus demo pendar
  }
}
```

Setelah mengubah konten, jalankan validasi. Skrip ini akan menjalankan semua solusi latihan, membandingkan output dengan target, memastikan starter belum lulus, memeriksa indeks jawaban kuis, dan memvalidasi konfigurasi demo:

```bash
npm run validate
```

Jumlah pelajaran, XP, latihan koding, dan statistik di landing/dashboard dihitung otomatis dari data.

## Demo Playable

Demo ditentukan lewat properti `demo` pada pelajaran dan dirender oleh `assets/js/demos.js`.

| Demo | Materi | Yang diperlihatkan |
| --- | --- | --- |
| Platformer | Input & Gerakan Player, Player Movement & Animasi | Input keyboard, lompat, collision platform, tujuan, serta slider `SPEED`, `JUMP_VELOCITY`, `GRAVITY`, dan toggle hitbox |
| Pendar Rimba | Menyiapkan Proyek Pendar Rimba, Spawn & Kumpulkan Pendar, Game Over & Restart | Skor, HUD, timer, Game Over, restart, serta slider `SPEED` dan nilai `pendar +=` |
| Ruang Gravitasi | Collision & Fisika | Orb bercahaya, gravitasi, elastisitas, tumbukan, vektor kecepatan, serta slider `GRAVITY`, `material.bounce`, dan `RADIUS` orb baru |

Setiap demo memiliki overlay mulai/jeda/selesai, tombol **View Code**, tombol **Full size** (mode layar penuh berbasis CSS, tutup dengan tombol Tutup atau `Esc`), tombol ulangi, kontrol sentuh di layar kecil, dan dibersihkan otomatis saat pengguna berpindah halaman. Pengaturan demo dipertahankan saat menekan Ulangi, sehingga pelajar bisa membandingkan eksperimen tanpa mengatur ulang slider.

Tombol **View Code** membuka dialog berisi versi ringkas GDScript untuk demo tersebut. Kode fokus pada fungsi inti (`_process`, `_physics_process`, `_draw`) dan menggambar objek dengan `draw_rect` / `draw_circle` / `draw_line` memakai warna demo, tanpa aset atau scene tambahan. Tombol **Salin kode** menyalin versi ringkas itu ke clipboard. Demo tetap berjalan di `<canvas>` 2D dan **bukan** Godot Engine—tujuannya membantu pelajar melihat konsep yang sedang dijelaskan.

## Godot Web Playground (PoC)

Route: **`#/playground/godot`**.

Ini bukan simulator dan bukan canvas demo. Halaman ini memuat **Godot 4.7.2 asli yang dikompilasi ke WebAssembly** di dalam iframe, lalu mengirim GDScript dari editor ke engine tersebut.

- Runtime dimuat atas permintaan (±38 MB), tidak otomatis.
- Script dikompilasi oleh Godot dengan `GDScript.new()` + `source_code` + `reload()`, lalu ditempelkan ke node `Node2D`.
- `print()` dan error ditangkap melalui subclass `Logger` + `OS.add_logger`, diteruskan ke console halaman.
- Kode baru bisa dijalankan berulang tanpa memuat ulang engine.
- Tombol **Fullscreen** memperbesar Godot viewport memakai Fullscreen API, dengan fallback mode fixed viewport jika browser menolak. Tekan `Esc` atau tombol **Keluar** untuk kembali.
- Tombol **Stop runtime** melepas iframe/engine; Jalankan berikutnya memuat ulang.
- Script harus diawali `extends Node2D`.

### Isolasi origin

Runtime **tidak** dijalankan same-origin dengan aplikasi:

- app memuat `godot-runner/host.html` dari origin runtime di iframe sandbox,
- wrapper menyematkan build Godot,
- app ↔ wrapper ↔ Godot memakai `postMessage`,
- kode user tidak dapat membaca DOM atau `localStorage` app.

Konfigurasi wajib:

- `<meta name="godot-runtime-origin">` di `index.html` dengan `content` (dev) serta `data-production`/`data-production-host` (production),
- app CSP `frame-src` memuat origin runtime,
- runtime CSP `frame-ancestors` memuat origin app,
- header production sesuai [SECURITY.md](SECURITY.md).

### Build runtime

Butuh Godot **4.7.2** dan Web export templates. Setelah mengubah `godot-runner/main.gd` atau project, re-export:

```bash
godot --headless --path godot-runner --export-release "Web" godot-runner/build/index.html
```

`export_presets.cfg` mengecualikan folder `build/*` agar hasil export tidak ikut terpaket ke dalam PCK. Folder `build/` berisi `.gdignore` agar tidak diimpor ulang oleh Godot. Deploy juga `godot-runner/host.html` di runtime origin.

### Batasan PoC

- Isolasi data app sudah diterapkan lewat origin terpisah dan sandbox iframe, tetapi belum ada sandbox komputasi/kuota CPU. Kode user tetap berjalan di perangkat pengguna.
- Belum ada loop guard/heartbeat: script dengan loop tak berujung dapat membekukan engine/tab. Gunakan Stop atau muat ulang halaman.
- Script hanya ditempelkan ke `Node2D`; belum ada pemilihan scene/asset, API whitelist, atau editor scene.
- Penilaian otomatis/grader server belum ada.
- Ukuran wasm besar (±38 MB) dan waktu boot pertama lebih lama, terutama di mobile.
- Production wajib mengikuti header/CSP dan allowlist di [SECURITY.md](SECURITY.md).

## Simulator GDScript

`assets/js/engine.js` adalah interpreter kecil untuk subset GDScript, bukan Godot Engine. Dukungannya mencakup:

- `var` / `const`, anotasi tipe, dan `:=`
- `print()`, `str()`, `int()`, `float()`, `len()`, `range()`, `abs()`, `min()`, `max()`, `clamp()`, `floor()`, `ceil()`, `round()`
- Operator aritmetika, perbandingan, logika, dan `%` untuk format string
- `if` / `elif` / `else`, `for`, `while`, `break`, `continue`
- Fungsi dengan parameter, default, `return`, dan rekursi (dibatasi)
- Array, dictionary, indeks negatif, method umum (`size()`, `append()`, `has()`, dll.)
- Batas langkah eksekusi untuk mencegah infinite loop

Yang **tidak** disimulasikan: node, scene, signal, fisika, rendering, input engine, dan API Godot lainnya. Materi tentang topik tersebut tetap disampaikan sebagai teori/kuis; latihan koding berfokus pada logika GDScript.

## Progres & Privasi

- Data progres disimpan di `localStorage` dengan key `godotquest_state_v1`.
- Kode playground simulator disimpan dengan key `godotquest_playground_v1`.
- Kode Godot Web Playground disimpan dengan key `godotquest_godot_playground_v1`.
- Tidak ada data yang dikirim ke server.
- Menghapus data situs di browser akan menghapus progres. Progres juga dapat direset dari tombol **Reset progres belajar** di dashboard.

## Pengujian

```bash
npm run validate            # validasi konten & simulator
npm run dev                 # terminal 1 — app 4173 + runtime 4174
npm run test:ui             # terminal 2 — membutuhkan Chrome
npm run test:godot          # tes engine Godot WASM (±38 MB, server harus aktif)
npm run test:security       # header, CSP, MIME, allowlist, isolasi origin
```

`test:ui` menjalankan Chrome headless, membuka aplikasi, lalu menguji landing, dashboard, latihan koding, kuis, demo playable (platformer, Pendar Rimba, Ruang Gravitasi), dialog View Code, halaman Godot Web (tanpa memuat wasm), playground simulator, progres, sertifikat, dan menu mobile.

`test:godot` memuat runtime Godot asli dari origin terpisah, menjalankan script pertama, menjalankan script kedua tanpa boot ulang, menguji Fullscreen, lalu Stop. Tes ini membutuhkan server aktif dan waktu lebih lama karena mengunduh/menjalankan wasm ±38 MB.

`test:security` memeriksa security headers/CSP, MIME wasm/pck, penolakan traversal/dotfile, pemisahan app/runtime, dan penolakan method selain GET/HEAD. Panduan lengkap: [SECURITY.md](SECURITY.md).

Jika Chrome tidak berada di lokasi standar, set variabel lingkungan `CHROME` ke path executable-nya. Tes memakai profil Chrome sementara, sehingga tidak mengganggu data browser utama.

### Menguji deployment production

Tes yang sama bisa diarahkan ke domain production dengan variabel `BASE`:

```bash
BASE=https://godotquest.marsanix.web.id node tools/ui-check.cjs
BASE=https://godotquest.marsanix.web.id node tools/godot-check.cjs
APP_BASE=https://godotquest.marsanix.web.id RUNTIME_BASE=https://godotquest-runtime.marsanix.web.id node tools/security-check.cjs
```

PowerShell:

```powershell
$env:BASE = "https://godotquest.marsanix.web.id"; node tools/godot-check.cjs
```

Tes production hanya valid setelah app di-deploy dengan `data-production`, runtime subdomain aktif, dan header/CSP Cloudflare diterapkan. Tanpa Transform Rules/WAF, `test:security` production akan gagal pada header dan path yang diekspos GitHub Pages.

## Kredit & Lisensi

GodotQuest adalah proyek pembelajaran independen. Komponen pihak ketiga yang dipakai:

- **Godot Engine** — engine dan runtime WebAssembly. Hak cipta Godot Engine contributors, lisensi MIT. "Godot" adalah merek dagang Godot Foundation; project ini tidak berafiliasi resmi. Daftar lisensi lengkap komponen engine ada di [godotengine.org/license](https://godotengine.org/license).
- **Godot 4.7.2 Web export templates** — dipakai untuk menghasilkan `godot-runner/build/`.
- **Sora** — font display, dirancang Jonathan Barnbrook dan Julián Moncada. Hak cipta The Sora Project Authors, SIL Open Font License 1.1.
- **Inter** — font body, dirancang Rasmus Andersson. Hak cipta The Inter Project Authors, SIL Open Font License 1.1.
- **JetBrains Mono** — font kode, dibuat JetBrains, Philipp Nurullin, dan Konstantin Bulenkov. Hak cipta The JetBrains Mono Project Authors, SIL Open Font License 1.1.
- Ketiga font di atas dimuat dari **Google Fonts**.
- **Node.js** — server development dan skrip pengujian. Lisensi MIT.
- **Chrome DevTools Protocol** — dipakai `tools/ui-check.cjs` dan `tools/godot-check.cjs` untuk menguji browser secara headless. Google Chrome adalah merek dagang Google LLC.
- **Ikon antarmuka** — SVG inline buatan project dan emoji sistem; tidak memakai set ikon eksternal.

Kurikulum, teori, latihan, kuis, demo canvas, dan UI GodotQuest ditulis orisinal untuk project ini oleh **Marsani**.

## Catatan

GodotQuest adalah proyek pembelajaran independen dan tidak berafiliasi dengan Godot Foundation. Godot adalah merek dagang Godot Foundation. Simulator dan demo canvas di situs ini dibuat untuk latihan, bukan pengganti Godot Engine. Godot Web Playground menjalankan engine Godot asli melalui WebAssembly di origin terpisah, tetapi masih berstatus PoC dan belum memiliki sandbox komputasi/grader produksi. Lihat [SECURITY.md](SECURITY.md) untuk model ancaman dan batasan.
