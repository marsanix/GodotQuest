# GodotQuest

Platform kursus interaktif untuk belajar **Godot Engine** dan **GDScript** dalam bahasa Indonesia. Seluruh aplikasi berjalan di browser—tanpa backend, tanpa build tools, dan tanpa akun.

Terinspirasi dari pengalaman belajar berbasis latihan (seperti Coddy), GodotQuest menggabungkan materi singkat, kuis, editor kode dengan syntax highlighting, simulator GDScript, target output otomatis, progres XP, streak, dan sertifikat penyelesaian.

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
- **Playground** untuk eksperimen bebas dengan contoh kode.
- **Progres tersimpan** di `localStorage`: pelajaran selesai, XP, streak, kode terakhir, dan nama sertifikat.
- **Sertifikat** yang bisa dicetak atau disimpan sebagai PDF setelah semua pelajaran selesai.
- **Responsif** dan mendukung `prefers-reduced-motion` serta gaya print.

## Menjalankan

Prasyarat: browser modern (Chrome, Edge, Firefox, Safari). Node.js hanya diperlukan untuk server development dan pengujian.

```bash
# dari folder proyek
npm run dev
# buka http://localhost:4173
```

Alternatif paling sederhana: buka `index.html` langsung di browser. Semua aset bersifat relatif dan aplikasi tidak memakai module/fetch, sehingga tetap berjalan tanpa server. Namun, beberapa browser membatasi `localStorage` pada protokol `file://`; memakai server statis lebih disarankan.

## Deployment

Tidak ada proses build. Unggah seluruh isi folder ke hosting statis apa pun:

- Nginx / Apache / Caddy
- GitHub Pages
- Netlify / Vercel / Cloudflare Pages
- Hosting cPanel (unggah via FTP)

Karena routing memakai hash (`#/learn`, `#/lesson/...`), tidak perlu konfigurasi rewrite di server.

Font Google Fonts dimuat dari CDN; jika offline, aplikasi tetap berjalan dengan font sistem.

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
├── tools/
│   ├── serve.cjs             # server statis development
│   ├── validate.cjs          # validasi solusi latihan & kunci kuis
│   └── ui-check.cjs          # tes UI end-to-end via Chrome DevTools Protocol
└── package.json
```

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
- Kode playground disimpan dengan key `godotquest_playground_v1`.
- Tidak ada data yang dikirim ke server.
- Menghapus data situs di browser akan menghapus progres. Progres juga dapat direset dari tombol **Reset progres belajar** di dashboard.

## Pengujian

```bash
npm run validate            # validasi konten & simulator
npm run dev                 # terminal 1
npm run test:ui             # terminal 2 — membutuhkan Chrome
```

`test:ui` menjalankan Chrome headless, membuka aplikasi, lalu menguji landing, dashboard, latihan koding, kuis, demo playable (platformer, Pendar Rimba, Ruang Gravitasi), dialog View Code, playground, progres, sertifikat, dan menu mobile. Jika Chrome tidak berada di lokasi standar, set variabel lingkungan `CHROME` ke path executable-nya.

Tes UI memakai profil Chrome sementara, sehingga tidak mengganggu data browser utama.

## Catatan

GodotQuest adalah proyek pembelajaran independen dan tidak berafiliasi dengan Godot Foundation. Godot adalah merek dagang Godot Foundation. Simulator di situs ini dibuat untuk latihan, bukan pengganti Godot Engine.
