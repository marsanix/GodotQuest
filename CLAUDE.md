# CLAUDE.md — Panduan Pengembangan GodotQuest

Dokumen ini adalah instruksi tetap untuk AI agent yang mengembangkan project ini. Baca bersama `README.md` (dokumentasi pengguna) sebelum mengubah kode atau konten.

**Terakhir diselaraskan:** 6 Desember 2026

---

## 1. Ringkasan Project

GodotQuest adalah platform kursus interaktif berbahasa Indonesia untuk belajar **Godot Engine** dan **GDScript**. Aplikasi sepenuhnya **front-end statis**:

- tanpa backend,
- tanpa login/akun,
- tanpa build tools,
- tanpa dependensi npm runtime,
- dapat dijalankan dengan membuka `index.html` atau static server.

Fitur utama saat ini:

- Landing page, dashboard, 6 modul, 24 pelajaran.
- 12 latihan koding dengan pemeriksaan output otomatis.
- 12 kuis dengan pembahasan.
- 3 demo game playable berbasis canvas:
  - **Platformer**
  - **Pendar Rimba** (sebelumnya Coin Collector)
  - **Ruang Gravitasi** (sebelumnya Bola Memantul)
- Demo memiliki Full size, pengaturan real-time, kontrol sentuh, dan **View Code**.
- Progres, XP, streak, kode terakhir, dan nama sertifikat disimpan di `localStorage`.
- Sertifikat dapat dicetak/disimpan sebagai PDF setelah semua pelajaran selesai.
- Simulator GDScript subset untuk latihan logika.
- Playground simulator bebas berbasis simulator yang sama.
- **Godot Web Playground (PoC)** di `#/playground/godot`: Godot 4.7.2 WebAssembly asli, GDScript dinamis, console, rerun, dan Stop. Runtime dimuat sesuai permintaan (±38 MB).

**Prinsip produk:** cepat dipakai, ringan, tanpa setup, konten orisinal, dan jujur tentang batasan. Demo/simulator **bukan** Godot Engine asli.

---

## 2. Prinsip Kerja Agent

1. **Pragmatis dan selesai.** Utamakan solusi sederhana yang langsung berjalan. Jangan menambah backend, framework, atau dependensi tanpa persetujuan eksplisit.
2. **Full-front-end terlebih dahulu.** Semua fitur harus berjalan sebagai HTML/CSS/JS statis kecuali user meminta sebaliknya.
3. **Jangan memalsukan.** Jangan membuat testimoni palsu, statistik sosial palsu, atau mengklaim simulator/demo sebagai engine Godot asli. Jangan mengklaim fitur sudah diuji jika belum.
4. **Orisinalitas.** Jangan menyalin materi, nama, aset, atau UI platform lain. Referensi eksternal hanya inspirasi konsep. Gunakan identitas dan tema milik project ini.
5. **Konsisten.** Ikuti design system, struktur data, penamaan, dan pola yang sudah ada. Jangan memperkenalkan pola baru tanpa alasan kuat.
6. **Uji sebelum selesai.** Wajib menjalankan validasi konten dan tes UI. Lihat Definition of Done.
7. **Jaga progres pengguna.** Jangan mengganti ID pelajaran tanpa migrasi `localStorage`.
8. **Bahasa.** Seluruh teks UI, materi, komentar produk, dan dokumentasi pengguna memakai bahasa Indonesia yang ramah. Identifier kode memakai bahasa Inggris/snake_case.
9. **Jangan commit/push** kecuali diminta. Project saat ini bukan repositori git.
10. **Bersihkan artefak.** Hapus screenshot/temp file dan hentikan dev server setelah QA.

---

## 3. Stack dan Arsitektur

- HTML5, CSS3, JavaScript modern (ES2017+).
- Tanpa framework, bundler, TypeScript, atau npm dependency.
- Script klasik (`<script src>`) berbagi global lexical environment; **bukan ES module**.
- Canvas 2D untuk demo; simulator GDScript murni JavaScript.
- Godot Web Playground opsional memakai **Godot 4.7.2 WebAssembly** di origin runtime terpisah; app memuat wrapper `godot-runner/host.html` via iframe sandbox.
- Aplikasi utama berjalan di origin app; Godot runtime di origin lain (dev: 4173 dan 4174). Ini batas keamanan data app vs kode user.
- Aplikasi utama tetap tanpa build; runtime Godot adalah artifact terpisah yang dibuat dengan Godot + Web export templates.
- Security headers/CSP wajib dikirim per origin (lihat `SECURITY.md`); static server dev menjadi referensi allowlist dan header.
- `localStorage` untuk state pengguna.
- Hash routing (`#/...`), tidak perlu rewrite server.
- Google Fonts dimuat dari CDN; aplikasi tetap berfungsi dengan font sistem jika offline.

### Urutan script di `index.html` — JANGAN diubah sembarangan

```text
assets/js/data.js       # kurikulum + helper pencarian
assets/js/engine.js     # simulator GDScript subset
assets/js/ui.js         # Store, UI helper, header/footer, toast, confetti
assets/js/editor.js     # editor kode + syntax highlighter
assets/js/demos.js      # demo playable + dialog kode
assets/js/landing.js    # markup landing
assets/js/app.js        # router + view aplikasi + binding
```

Script berikutnya bergantung pada global dari script sebelumnya. Jika menambah file baru, letakkan sesuai dependensi dan perbarui urutannya. Hindari nama global duplikat.

### Route yang tersedia

| Hash | View |
| --- | --- |
| `#/` | Landing |
| `#/learn` | Dashboard |
| `#/learn?m=<moduleId>` | Dashboard, buka modul tertentu |
| `#/lesson/<lessonId>` | Lesson player |
| `#/playground` | Playground simulator |
| `#/playground/godot` | Godot Web Playground (WASM) |
| `#/sertifikat` | Sertifikat |
| lainnya | Halaman 404 |

`setPage()` wajib memanggil `GameDemos.destroyAll()` sebelum mengganti `#app`.

---

## 4. Struktur File & Tanggung Jawab

```text
index.html                  # shell, meta, font, urutan script
assets/css/styles.css       # design system + semua komponen + print
assets/js/data.js           # COURSE, modul, pelajaran, teori, kuis, latihan, demo config
assets/js/engine.js         # lexer/parser/interpreter GDScript subset
assets/js/ui.js             # Store (progress), UI.header/footer/toast/helpers
assets/js/editor.js         # CodeEditor.create + CodeEditor.highlight
assets/js/demos.js          # GameDemos: markup/mount/destroy, 3 demo, View Code
assets/js/landing.js        # renderLanding()
assets/js/app.js            # router, dashboard, lesson, quiz, playground, certificate
godot-runner/               # project Godot 4.7 + Web export (opsional)
  main.gd                   # bridge JavaScriptBridge + runner GDScript dinamis
  main.tscn
  project.godot
  export_presets.cfg        # Web; exclude build/*
  host.html                 # wrapper runtime origin + relay postMessage
  build/                    # index.html/js/wasm/pck (~38 MB wasm); artifact
tools/serve.cjs             # static dev dua origin (4173 app, 4174 runtime), headers, allowlist, MIME
tools/validate.cjs          # validasi konten + solusi + kuis + tipe demo
tools/ui-check.cjs          # E2E Chrome DevTools Protocol (cepat, tanpa wasm)
tools/godot-check.cjs       # E2E runtime Godot WASM (boot, run, rerun, fullscreen, stop)
tools/security-check.cjs    # header/CSP, MIME, allowlist, traversal, isolasi origin
SECURITY.md                 # model ancaman, OWASP mapping, config production
package.json                # scripts dev/validate/test:ui/test:godot/test:security
README.md                   # dokumentasi pengguna
CLAUDE.md                   # dokumen ini
.gitignore                  # node_modules, shots, log, DS_Store
```

Jangan menaruh konten pelajaran langsung di `app.js`; semua konten ada di `data.js`. Jangan menaruh logika demo di `app.js`; semua ada di `demos.js`.

---

## 5. Menjalankan dan Menguji

Prasyarat: browser modern. Node.js hanya untuk dev server dan tes.

```bash
npm run dev           # app 4173 + runtime Godot 4174
npm run validate      # validasi konten, solusi, starter, kuis, tipe demo
npm run test:ui       # E2E Chrome; server harus sudah berjalan
npm run test:godot    # E2E runtime Godot WASM; server + Chrome; ±38 MB
npm run test:security # header/CSP, MIME, allowlist, traversal, isolasi origin
```

Catatan:
- Tidak perlu `npm install`; tidak ada dependency.
- `test:ui` memakai Chrome headless dan CDP di port internal. `test:godot` juga. Jika Chrome tidak di lokasi standar:
  - PowerShell: `$env:CHROME = "C:\path\to\chrome.exe"; npm run test:ui`
  - Bash: `CHROME=/path/to/chrome npm run test:ui`
- `test:ui` menguji halaman Godot secara statis (tanpa memuat wasm) agar cepat. `test:godot` memuat engine asli dari origin runtime dan butuh waktu lebih lama.
- `test:security` membutuhkan server dev (dua port) dan memeriksa headers/CSP, MIME, allowlist, traversal, serta isolasi origin.
- Tes memakai profil Chrome sementara, tidak mengganggu browser utama.
- Setelah tes, matikan server port 4173 **dan** 4174. Jangan meninggalkan proses background.
- Aplikasi utama bisa dibuka via `file://`, tetapi Godot Web Playground **butuh HTTP server**, dua origin, CSP, dan MIME `.wasm` yang benar.

### Perintah tambahan

```bash
node --check assets/js/<file>.js   # cek sintaks
node tools/validate.cjs            # sama dengan npm run validate
node tools/ui-check.cjs            # sama dengan npm run test:ui
node tools/godot-check.cjs         # sama dengan npm run test:godot
node tools/security-check.cjs      # sama dengan npm run test:security

# re-export runtime Godot setelah mengubah godot-runner
godot --headless --path godot-runner --export-release "Web" godot-runner/build/index.html
```

---

## 6. Konvensi Kode

- Gunakan JavaScript vanilla modern; tidak ada JSX/TypeScript.
- Gunakan `'use strict'` di IIFE bila sesuai.
- Global yang dipakai lintas file: `COURSE`, `ALL_LESSONS`, `findLesson`, `findModule`, `GDScriptEngine`, `Store`, `UI`, `CodeEditor`, `GameDemos`, `renderLanding`.
- Hindari menambah global baru jika bisa dimasukkan ke IIFE/objek existing.
- Gunakan `UI.escapeHtml()` untuk data yang berasal dari input pengguna atau teks dinamis di HTML.
- Gunakan `textContent` untuk console/log demo; jangan memasukkan user code ke `innerHTML`.
- Teori pelajaran di `data.js` adalah HTML tepercaya; tetap jaga agar tidak memuat script eksternal.
- Style memakai CSS variables di `:root`; jangan hardcode warna baru tanpa alasan.
- Mobile-first tidak wajib, tetapi semua fitur harus responsif.
- Hormati `prefers-reduced-motion`; animasi dekoratif harus dinonaktifkan.
- Aksesibilitas: label `aria`, fokus terlihat, tombol nyata, skip link, dialog native.
- Jangan menambah dependency eksternal (kecuali font CDN sudah ada) tanpa persetujuan user.
- Jangan mengubah format tanggal/uang/locale tanpa kebutuhan.

---

## 7. Konten Kurikulum — `assets/js/data.js`

Struktur:

```js
COURSE = {
  modules: [
    {
      id, title, icon, color, tagline,
      lessons: [
        {
          id, title, summary, minutes, xp,
          type: 'code' | 'quiz',
          theory: `<p>...</p>`,
          task: { instructions, starter, expectedOutput, hints, solution },
          quiz: [{ q, options, answer, explain }],
          demo: { type, title, text, note, options }
        }
      ]
    }
  ]
}
```

Aturan:

- Semua ID pelajaran unik dan stabil. ID adalah API progres; **jangan rename tanpa migrasi**.
- Saat ini ID project lesson yang pernah berubah: `proyek-koin` → `proyek-pendar`; migrasi ada di `ui.js`. Jangan menghapus migrasi.
- `expectedOutput` dicocokkan setelah trailing whitespace per baris dihapus. Spasi internal dan huruf besar/kecil tetap penting.
- Starter **harus gagal** (tidak menghasilkan output target); solution **harus lulus**. `tools/validate.cjs` memeriksanya.
- Kuis: `answer` adalah indeks opsi yang benar dan wajib valid.
- Teks UI dalam bahasa Indonesia. Gaya: ramah, ringkas, tidak menggurui, tidak memakai klaim palsu.
- Teori boleh HTML (`<p>`, `<h3>`, `<ul>`, `<pre class="snippet">`, `<div class="callout">`).
- Demo config hanya berisi metadata; kode demo ada di `demos.js`.
- Jumlah pelajaran/XP/latihan/kuis dihitung otomatis di banyak tempat, tetapi beberapa teks/hardcoded perlu dicek jika menambah konten:
  - hero landing “3 demo playable”,
  - copy fitur landing,
  - ekspektasi tes UI (24 pelajaran, 600 XP, jumlah modul, sertifikat),
  - README.
- Ikon modul memakai emoji; hindari aset gambar eksternal.
- Modul Pendar Rimba memakai icon 🌿 dan warna `#4ade80`.

### Menambah pelajaran baru

1. Pilih ID slug unik dan stabil.
2. Tambahkan ke modul yang sesuai di `data.js`.
3. Tulis teori, latihan/kuis, hint, dan solusi.
4. Jika ada demo, tentukan `type` yang sudah didukung (`platformer`, `pendar`, `gravity`) dan tempatkan di pelajaran relevan.
5. Jalankan `npm run validate`.
6. Perbarui README/landing bila menyebut jumlah/fitur.
7. Jalankan `npm run test:ui`.

---

## 8. Simulator GDScript — `assets/js/engine.js`

Ini **bukan Godot Engine**. Ini interpreter subset untuk latihan.

Didukung antara lain:

- `var`/`const`, anotasi tipe, `:=`
- `int`/`float`/`String`/`bool`, BigInt untuk int
- operator aritmetika/perbandingan/logika/`%` string formatting
- `if/elif/else`, `for`, `while`, `break/continue`
- fungsi, parameter default, `return`, rekursi dengan batas
- array, dictionary, indeks negatif
- builtins: `print`, `range`, `str`, `int`, `float`, `len`, `abs`, `min`, `max`, `clamp`, `floor`, `ceil`, `round`
- method array/string/dictionary terbatas (`size`, `append`, `has`, dll.)

Tidak didukung: node, scene, signal, fisika, rendering, input engine, dan API Godot lain.

Aturan pengembangan:

- Jangan mengklaim kompatibilitas penuh dengan Godot.
- Pertahankan error message bahasa Indonesia dan line number.
- Pertahankan batas langkah (anti infinite loop) dan batas output.
- `engine.js` diekspor untuk Node di bagian bawah; jangan hapus guard `module.exports`.
- Jika menambah fitur bahasa, tambahkan kasus uji di `tools/validate.cjs` atau tes terpisah dan pastikan semua solusi lama tetap valid.
- Indentasi menerima tab/spasi; jangan merusak perilaku editor.
- Jangan memakai `eval`/Function untuk menjalankan kode pengguna.

---

## 9. Demo Playable — `assets/js/demos.js`

Tipe demo yang valid saat ini:

```js
DEMOS = {
  platformer,
  pendar,
  gravity
}
```

Demo adalah simulasi canvas 2D, bukan Godot. Setiap definisi memiliki:

- `label`, `title`, `description`, `controls`, `startText`, `note`
- `settings` (slider/toggle HTML)
- `actions` (tombol khusus, opsional)
- `touch` (kontrol sentuh)
- `code` (GDScript ringkas untuk View Code)
- `init(state, options)`, `update(state, dt, input, api)`, `draw(ctx, state, time)`
- `bindControls(root, state, api)`, `onCanvasPointer(...)` (opsional)
- `init` harus memakai `state.x = state.x ?? default` untuk pengaturan yang dipertahankan saat Ulangi.
- Slider di `bindControls` harus menyinkronkan nilai dari `state`, bukan menimpanya.

Siklus hidup:

- `GameDemos.markup(config)` menghasilkan shell demo + dialog View Code.
- `GameDemos.mountAll(scope)` dipanggil setelah render lesson.
- `setPage()` memanggil `GameDemos.destroyAll()` sebelum mengganti halaman.
- Setiap instance wajib membatalkan RAF, listener Escape, class Full size, dan class scroll lock saat `destroy()`.
- Mode: `ready`, `running`, `paused`, `finished`.
- Overlay mulai/jeda/selesai adalah bagian dari instance.

Fitur demo yang harus dipertahankan:

### Full size

- Tombol `⤢ Full size` di toolbar.
- Mode CSS fixed viewport (bukan Fullscreen API).
- Class `is-fullscreen` pada demo, `demo-fullscreen-open` pada `html` dan `body`.
- Scroll halaman dikunci, posisi scroll dipulihkan saat keluar.
- Tombol berubah menjadi `✕ Tutup`; Escape menutup.
- Class dan listener dibersihkan saat destroy.

### Pengaturan

- Platformer: `SPEED`, `JUMP_VELOCITY`, `GRAVITY`, toggle Hitbox.
- Pendar Rimba: `SPEED`, `pendar +=`.
- Ruang Gravitasi: `GRAVITY`, `material.bounce`, `RADIUS`, toggle Vektor.
- Nilai dipertahankan saat Ulangi; slider harus menampilkan nilai state.
- Radius Ruang Gravitasi berlaku untuk orb baru, dengan preview dashed circle.

### View Code

- Tombol `View Code` membuka `<dialog>` native.
- Kode adalah **GDScript ringkas** untuk pembelajaran, bukan source JS canvas.
- Fokus ke fungsi inti (`_process`, `_physics_process`, `_draw`, `_ready`, `_input`).
- Gunakan shape/vektor (`draw_rect`, `draw_circle`, `draw_line`) dan warna yang sama dengan demo.
- Tanpa aset/scene eksternal; nilai konstanta mengikuti pengaturan awal demo.
- Demo dijeda saat dialog dibuka; lanjut saat ditutup hanya jika sebelumnya berjalan.
- Tombol `Salin kode` menyalin raw GDScript; sediakan fallback clipboard.
- Syntax highlighting memakai `CodeEditor.highlight`.
- Kode harus tetap sinkron jika default demo berubah; perbarui tes `ui-check.cjs`.

### Menambah demo baru

1. Tambahkan definisi ke `DEMOS` dengan semua bagian di atas.
2. Gunakan warna dan visual orisinal; tanpa aset eksternal.
3. Tulis `code` GDScript ringkas yang bisa dipelajari.
4. Tambahkan `types` yang diizinkan di `tools/validate.cjs`.
5. Tambahkan config `demo` pada pelajaran di `data.js`.
6. Perbarui tes `tools/ui-check.cjs` (mount, settings, Full size, View Code, cleanup).
7. Perbarui landing (hardcoded “3 demo playable”), README, dan dokumentasi.
8. Jalankan validasi + tes UI + cek visual desktop/mobile.

Catatan internal: beberapa atribut/data-test masih memakai nama lama seperti `data-demo-add-ball`; itu bukan branding user-facing. Jangan mengubahnya tanpa memperbarui tes.

---

## 10. UI, Routing, dan Design System

### File utama

- `ui.js`: Store/progress, header/footer, toast, confetti, progress ring, helper.
- `editor.js`: textarea transparan + highlight + line numbers + auto-indent + Ctrl/Cmd+Enter.
- `app.js`: router, dashboard, lesson player, quiz, playground, certificate, binding.
- `landing.js`: landing page.
- `styles.css`: seluruh tampilan.

### Design system

- Tema gelap saja; tidak ada light mode/theme toggle saat ini.
- Font: Sora (display), Inter (body), JetBrains Mono (code).
- Warna utama: biru/cyan, aksen hijau untuk Pendar Rimba.
- Gunakan CSS variables `--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--line`, dll.
- Komponen: `.card`, `.btn` (`btn-primary`, `btn-ghost`, `btn-run`, `btn-sm`, `btn-lg`), `.pill`, `.eyebrow`, `.muted`.
- Breakpoint utama: 1080px, 900px, 640px.
- Workbench lesson sticky di desktop, static di mobile; gunakan `min-width: 0` untuk menghindari overflow.
- `.editor-viewport` wajib memakai `align-items: flex-start` agar `.editor-stage` dan `.editor-highlight` tumbuh setinggi textarea. Tanpa itu, highlight hanya setinggi viewport (390/520px) dan kode panjang kehilangan warna setelah ±17 baris.
- Editor tidak boleh konflik dengan keyboard demo: listener keydown demo hanya di `.demo-stage`.
- Demo touch controls hanya tampil pada pointer coarse / maks 760px.

### Routing & state

- `render()` menangani hashchange.
- Gunakan `setPage(html, title)` dan pastikan `GameDemos.destroyAll()` dipanggil.
- Landing section link memakai `#/?s=<id>`; scroll mulus tanpa rerender saat sudah di landing.
- Gunakan `history.replaceState` untuk link section di landing.
- Setelah render, mount demo dan bind event halaman.
- Jangan menaruh listener global berulang tanpa cleanup.

### Godot Web Playground

- Route: `#/playground/godot`; tab aktif memakai class `.playground-tab.is-active`.
- Runtime **tidak boleh dimuat otomatis**; user harus menekan Jalankan atau Muat (wasm ±38 MB).
- `<meta name="godot-runtime-origin">` di `index.html` menentukan origin runtime: `content` untuk dev lokal, `data-production` + `data-production-host` untuk production. App memilih berdasarkan hostname dan menolak origin runtime yang sama dengan app. App memuat `host.html` dari origin tersebut, bukan `build/index.html` langsung.
- Iframe app harus `sandbox="allow-scripts allow-same-origin"`, `referrerpolicy="origin"`, `allow="autoplay"`; butuh HTTP server, MIME `.wasm`, dan CSP yang mengizinkan origin runtime.
- `app.js` memakai `activeGodotCleanup`. `setPage()` wajib memanggilnya dan mengosongkannya sebelum mengganti halaman.
- Cleanup wajib menghapus listener `message`, timer, dan iframe; jangan biarkan engine tetap hidup setelah navigasi.
- Parent menerima pesan JSON dari wrapper (`sender: "lgo-godot"`), parsing string/objek, dan memeriksa **`event.origin === GODOT_RUNTIME_ORIGIN`** serta `event.source === iframe.contentWindow`.
- Parent mengirim kode via `iframe.contentWindow.postMessage({type:'lgo-run', code}, GODOT_RUNTIME_ORIGIN)`. Jangan memanggil `contentWindow.lgoReceiveCode` langsung; wrapper yang meneruskan ke engine.
- Wrapper (`host.html`) memvalidasi parent origin dari referrer/ancestorOrigins, source, dan tipe pesan; wrapper meneruskan hanya `ready/running/ran/output/error`.
- Status UI memakai `[data-godot-status]`; console memakai `[data-godot-console]`.
- Tombol Stop harus menghapus iframe, menampilkan placeholder, dan mereset state runtime.
- Tombol Fullscreen memakai `frameCard.requestFullscreen()`; jika API ditolak/tidak tersedia, masuk fallback `.is-pseudo-fullscreen` + class `godot-pseudo-fullscreen` pada `html`/`body` (fixed viewport, scroll lock). Keluar via tombol atau `Esc`.
- Cleanup wajib menghapus listener `fullscreenchange`/keydown, keluar dari native/pseudo fullscreen, dan melepas scroll lock.
- Jika `file://`, tampilkan pesan bahwa runtime butuh HTTP server.
- Runtime di origin terpisah dan terisolasi dari DOM/localStorage app; namun belum ada sandbox komputasi/loop guard. Jangan mengklaim aman untuk kode arbiter/anonim.
- Script user harus `extends Node2D`; output `print`/error berasal dari logger Godot.
- Jika runtime/halaman diubah, jalankan `npm run test:godot` dan `npm run test:security` selain `npm run test:ui`.

### Konten & keamanan HTML

- `lesson.theory` adalah HTML internal tepercaya.
- Teks kuis, opsi, penjelasan, nama sertifikat, output demo, toast, dan data user wajib di-escape.
- Console editor memakai `textContent`.
- Editor pengguna hanya menjalankan GDScript di interpreter, bukan JS.
- Jangan menambahkan `eval`, remote code execution, atau iframe eksternal tanpa desain keamanan.

---

## 11. Progress, Storage, Sertifikat

- Key state: `godotquest_state_v1`.
- Key playground: `godotquest_playground_v1`.
- Struktur state: `completed`, `code`, `profile.name`, `streak`, `lastLesson`.
- XP dihitung dari pelajaran selesai; max XP saat ini 600.
- Streak naik saat pelajaran/kuis diselesaikan pada hari baru; hari sama tidak menambah; jika lebih dari 1 hari, reset ke 1.
- Menyelesaikan pelajaran/kuis menandai `completed[id]` dan menyimpan kode.
- Sertifikat terbuka hanya jika semua pelajaran selesai.
- Reset progres menghapus completed/code/streak, tetapi mempertahankan nama.
- `Store` menangani localStorage yang tidak tersedia dengan fallback in-memory.
- Jangan mengubah key tanpa mempertimbangkan migrasi.
- Migrasi lama: `proyek-koin` → `proyek-pendar` di `ui.js` untuk completed, code, dan lastLesson.
- Sertifikat bukan kredensial resmi; teks disclaimer harus tetap ada.
- Print CSS menyembunyikan header/footer/tools dan hanya menampilkan sertifikat.

Jika menambah pelajaran:

- Perbarui ekspektasi tes sertifikat/XP.
- Perbarui copy landing yang menyebut jumlah.
- Pastikan `Course.totalLessons`, `maxXp`, code/quiz counts dihitung otomatis.
- Jangan menyebut sertifikat “resmi Godot Foundation”.

---

## 12. Branding, Nama, dan Orisinalitas

Nama platform: **GodotQuest**.

Nama demo dan tema yang berlaku:

- **Platformer** — nama genre; boleh dipertahankan.
- **Pendar Rimba** — hutan malam, kunang-kunang/pendar, roh hutan, HUD hijau; menggantikan Coin Collector.
- **Ruang Gravitasi** — ruang gelap, orb bercahaya, bintang/nebula; menggantikan Bola Memantul.

Aturan branding:

- Jangan memunculkan kembali **“Coin Collector”**, **“Bola Memantul”**, **“koin”** sebagai branding user-facing.
- Proyek/kurikulum sudah di-rebrand penuh; modul menjadi **Proyek: Pendar Rimba**; pelajaran spawn menjadi **Spawn & Kumpulkan Pendar**.
- “Pendar” adalah item yang dikumpulkan; “orb” dipakai untuk Ruang Gravitasi.
- Jangan menyalin nama, copy, aset, atau struktur kursus platform lain.
- Jangan memakai testimoni/social proof palsu.
- Jangan menambahkan logo/atribut yang menyiratkan afiliasi resmi Godot Foundation.
- Disclaimer Godot trademark di footer/README dipertahankan.
- Gunakan emoji dan shape CSS/canvas; hindari aset gambar eksternal.
- Jika mengganti nama/konsep lagi, lakukan menyeluruh dan tambahkan migrasi ID/progres.

---

## 13. Keamanan, Aksesibilitas, Kompatibilitas

- Target browser modern (Chrome, Edge, Firefox, Safari).
- `<dialog>` native, optional chaining, `localStorage`, Canvas 2D.
- Clipboard API punya fallback `execCommand`.
- Jangan menambahkan dependency atau polyfill besar tanpa alasan.
- Jangan mengeksekusi kode pengguna sebagai JavaScript (interpreter simulator). Godot Web Playground menjalankan GDScript di engine WASM, bukan eval JS.
- Jangan membuka secrets/credentials di front-end (tidak ada auth saat ini).
- Godot Web Playground **wajib berbeda origin** dari app. App memuat wrapper `host.html`, wrapper menyematkan Godot; jangan mengembalikan runtime ke same-origin atau memanggil `contentWindow.lgoReceiveCode` langsung dari app.
- App ↔ runtime hanya lewat `postMessage`; validasi source, origin, dan tipe pesan di kedua sisi. Wrapper hanya meneruskan `ready/running/ran/output/error`.
- App CSP wajib `frame-src` origin runtime; runtime CSP wajib `frame-ancestors` origin app. Jangan melemahkan CSP app (tanpa `unsafe-eval`/`unsafe-inline` script).
- Static server production wajib allowlist path, menolak dotfile/traversal/symlink, hanya GET/HEAD, MIME wasm/pck benar, dan security headers. Lihat `SECURITY.md`.
- Sanitasi state localStorage: hanya ID pelajaran valid/legacy, string kode dengan batas ukuran, nama tanpa control char, streak/date tervalidasi. Jangan kembali ke `Object.assign` mentah.
- Belum ada loop guard/heartbeat: infinite loop dapat membekukan engine/tab. Stop melepas iframe, tetapi UI dapat ikut macet jika main thread terblokir. Jangan mengklaim runtime aman untuk kode arbitrer.
- Runtime 38 MB; jangan memuatnya otomatis di halaman selain Godot Playground.
- Risiko residual, OWASP mapping, dan checklist deployment: `SECURITY.md`.
- Aksesibilitas:
  - fokus terlihat,
  - skip link,
  - tombol nyata dengan label,
  - `aria-pressed` untuk toggle/dialog,
  - dialog native untuk View Code,
  - kontrol sentuh demo,
  - `prefers-reduced-motion`.

---

## 14. Definition of Done

Setiap perubahan harus memenuhi:

1. `npm run validate` lulus (24 pelajaran, 30 pemeriksaan konten, atau jumlah terbaru).
2. `npm run dev` lalu `npm run test:ui` lulus; tidak ada error JavaScript di console.
3. Jika menyentuh halaman/runtime Godot: re-export build dan `npm run test:godot` lulus (boot, script 1, rerun, fullscreen, Stop).
4. Jika menyentuh server, header, CSP, origin, atau runtime: `npm run test:security` lulus (header/CSP, MIME, allowlist, traversal, isolasi origin).
5. Starter latihan yang diubah tetap gagal; solution lulus.
6. Semua kuis masih punya indeks jawaban valid.
7. Tampilan diperiksa minimal pada desktop 1440px dan mobile 390px bila mengubah UI/demo; periksa juga Godot frame di mobile.
8. Full size, View Code, touch controls, progress, tab Playground, placeholder runtime, Fullscreen, dan Stop tetap berfungsi jika tersentuh.
9. Tidak ada istilah branding lama pada teks user-facing.
10. Progres/migrasi pelajaran tidak rusak; state localStorage tetap lolos sanitizer.
11. Screenshot/temp file dihapus; dev server 4173 dan 4174 dihentikan.
12. README/CLAUDE.md/SECURITY.md diperbarui jika arsitektur, fitur, keamanan, atau konvensi berubah.
13. Tidak ada dependency baru tanpa persetujuan.
14. Tidak ada klaim palsu bahwa simulator/demo canvas adalah Godot asli—dan tidak ada klaim bahwa Godot Web Playground sudah sandboxed/produksi.
15. `godot-runner/build` dan `godot-runner/host.html` tersedia di origin runtime; `.wasm` memakai MIME `application/wasm`; runtime tetap lazy-load.
16. Meta `godot-runtime-origin`, CSP app/runtime, dan allowlist server konsisten.

Tes UI saat ini juga mengasumsikan:

- 24 pelajaran,
- 600 XP maksimum,
- 6 modul,
- 4 kartu statistik,
- 3 demo + dialog kode,
- sertifikat terbuka setelah semua selesai.

Jika jumlah ini berubah, perbarui `tools/ui-check.cjs` secara sengaja dan sesuaikan ekspektasi.

---

## 15. Riwayat Keputusan & Fitur

1. **Platform awal**
   - Dibangun sebagai LMS full front-end: landing, dashboard, 24 pelajaran, kuis, editor simulator, playground, progress, sertifikat.
   - Tanpa backend/akun/build tools.
2. **Simulator GDScript**
   - Interpreter subset dibuat untuk latihan logika; bukan engine.
   - Output dibandingkan dengan target.
3. **Demo playable**
   - Platformer, Coin Collector, dan Bola Memantul ditambahkan ke pelajaran terkait.
   - Canvas 2D, kontrol keyboard/touch, target belajar.
4. **Full size & pengaturan**
   - Tombol Full size (CSS viewport mode) ditambahkan.
   - Slider platformer (SPEED/JUMP_VELOCITY/GRAVITY), coin (SPEED/coins +=), fisika (GRAVITY/material.bounce/RADIUS).
   - Pengaturan dipertahankan saat Ulangi.
   - Radius preview; coin spawn tidak memberi skor gratis; collision platformer diperbaiki.
5. **Rebranding orisinal**
   - “Coin Collector” dinilai sebagai nama proyek, bukan istilah teknis baku → rebrand menyeluruh.
   - **Coin Collector → Pendar Rimba**; modul, teori, latihan, output, ikon/warna, landing, README.
   - **Bola Memantul → Ruang Gravitasi**; orb, bintang, nebula.
   - ID `proyek-koin` → `proyek-pendar` dengan migrasi localStorage.
6. **View Code**
   - Tombol View Code di setiap demo.
   - Dialog native berisi GDScript ringkas, shape/vektor + warna demo, copy, pause/resume.
7. **Diskusi runtime Godot asli**
   - Awalnya hanya diskusi arsitektur.
   - User kemudian membuat export Godot 4.7.2 Web; PoC diimplementasikan (lihat bagian 16).
8. **Godot Web Playground PoC**
   - `godot-runner/main.gd` ditambahkan bridge `JavaScriptBridge`, dynamic GDScript compile (`GDScript.new()` + `source_code` + `reload()`), logger `Logger`/`OS.add_logger`, dan attach ke `Node2D`.
   - `#/playground/godot` dengan tab Simulator/Godot Web, lazy load ±38 MB, console, rerun tanpa boot ulang, Fullscreen, Stop, dan cleanup.
   - Tes `test:godot` memverifikasi boot, script pertama, script kedua, Fullscreen, dan Stop.
   - Batasan: tanpa loop guard/grader, hanya `Node2D`.
9. **Security hardening OWASP Top 10**
   - Runtime dipindahkan ke origin terpisah + wrapper `host.html`; app ↔ wrapper ↔ Godot via postMessage dengan validasi source/origin/tipe.
   - Iframe sandbox + CSP per origin, security headers, XFO/frame-ancestors, Referrer/Permissions Policy, CORP.
   - Static server allowlist, traversal/symlink/dotfile protection, method restriction, MIME wasm/pck.
   - Sanitasi schema localStorage, validasi kode/ID, batas ukuran.
   - `SECURITY.md` + `tools/security-check.cjs` (`npm run test:security`).

---

## 16. Godot Web Runtime PoC (Terpasang)

Runtime Godot 4.7.2 WebAssembly sudah diimplementasikan di `godot-runner/` dan halaman `#/playground/godot`. Ini **bukan** `engine.js`; simulator tetap ada untuk latihan cepat.

### Arsitektur yang berlaku

- Runner Godot diekspor ke Web di `godot-runner/build/` (index.html/js/wasm/pck; wasm ±38 MB).
- App memuat **origin runtime terpisah**: `godot-runner/host.html` (wrapper) di iframe sandbox; wrapper menyematkan build Godot same-origin. App tidak memuat build langsung.
- `host.html`:
  - menghitung parent origin dari `document.referrer`/`ancestorOrigins`;
  - memvalidasi `event.source === window.parent`, origin parent, dan tipe `lgo-run`;
  - meneruskan kode ke `frame.contentWindow.lgoReceiveCode` (wrapper ↔ engine same-origin);
  - meneruskan hanya `ready/running/ran/output/error` ke parent dengan target origin parent.
- `main.gd`:
  - membuat callback `JavaScriptBridge.create_callback(_on_receive_code)` dan **menyimpannya di member** `_receive_callback` (tanpa referensi, callback di-GC dan bridge berhenti bekerja);
  - mengekspos `window.lgoReceiveCode`;
  - mengompilasi source user dengan `GDScript.new()`, `source_code`, `reload()`;
  - menempelkan script ke `Node2D` baru dan menghapus node lama;
  - mengirim status via `window.parent.postMessage(JSON.stringify(payload), "*")` dengan `sender: "lgo-godot"` (parent = wrapper);
  - menangkap output/error lewat subclass `Logger` + `OS.add_logger` (bukan Callable), queue Mutex, lalu flush dari `_process`;
  - menyiapkan Input Map dasar (kiri/kanan/atas/bawah/lompat).
- Parent di `app.js`:
  - iframe: `sandbox="allow-scripts allow-same-origin"`, `referrerpolicy="origin"`, `allow="autoplay"`;
  - memeriksa `event.origin === GODOT_RUNTIME_ORIGIN`, `event.source === iframe.contentWindow`, parsing string JSON, dan `sender`;
  - setelah `ready`, mengirim `postMessage({type:'lgo-run', code}, GODOT_RUNTIME_ORIGIN)`; **jangan** memanggil callback engine langsung;
  - menampilkan status/console, rerun tanpa boot ulang, Fullscreen, Stop;
  - memakai `activeGodotCleanup` yang dipanggil `setPage()`.
- Origin runtime ditentukan `<meta name="godot-runtime-origin">`: `content` (dev), `data-production`/`data-production-host` (production). Jangan arahkan production ke origin app.
- Script user harus `extends Node2D` dan dijalankan di scene 640×360.

### Build/export

- Godot yang dipakai: **4.7.2 stable** + Web export templates.
- `export_presets.cfg`: renderer Compatibility, `html/focus_canvas_on_start=false`, `exclude_filter="build/*"`.
- `build/.gdignore` mencegah folder hasil export diimpor ulang.
- Setelah mengubah `main.gd`, `project.godot`, atau preset, re-export:

```bash
godot --headless --path godot-runner --export-release "Web" godot-runner/build/index.html
```

- Jangan mengedit `godot-runner/build/index.*` secara manual; perubahan akan hilang saat export.
- Deploy `godot-runner/host.html` + `godot-runner/build/` di runtime origin. App CSP `frame-src` harus memuat runtime origin; runtime CSP `frame-ancestors` harus memuat app origin.
- Server wajib mengirim `.wasm` sebagai `application/wasm` dan `.pck` sebagai `application/octet-stream`; `tools/serve.cjs` sudah menanganinya.

### Yang sudah diverifikasi

- Dynamic GDScript compile berjalan di Web export 4.7.2.
- `print()` user tertangkap logger dan tampil di console parent.
- Script kedua dapat dijalankan tanpa memuat ulang engine.
- Fullscreen native/fallback dan Stop berfungsi.
- Runtime berjalan cross-origin di wrapper sandbox; bridge postMessage tervalidasi.
- Header/CSP, MIME, allowlist, traversal, dan pemisahan origin lulus `test:security`.
- Tes `npm run test:godot` mencakup boot, script 1, rerun, Fullscreen, dan Stop.

### Batasan yang harus dipertahankan sampai hardening lanjutan

- Data app terisolasi dari runtime, tetapi kode user tetap berjalan di perangkat pengguna; belum ada sandbox komputasi/kuota CPU, loop guard, atau timeout paksa.
- Infinite loop dapat membekukan main thread/tab. Stop tidak selalu bisa diproses jika thread macet.
- Script hanya `Node2D`; belum ada scene picker, aset, API whitelist, atau hot reload scene.
- Belum ada grader/penilaian otomatis di server.
- Wasm besar (±38 MB); boot pertama lama; mobile berat; belum ada kompresi/cache produksi.
- `JavaScriptBridge`/`HTTPRequest` tersedia di runtime; CSP runtime membatasi `connect-src 'self'` tetapi bukan sandbox keamanan penuh.
- `SECURITY.md` adalah sumber kebenaran untuk header, origin, dan residual risk.

### Arah hardening berikutnya

1. Tambahkan loop guard/heartbeat (source rewrite atau mekanisme engine) dan reset paksa.
2. Tambahkan batas waktu, ukuran kode, output, dan rate limit di client/host/WAF.
3. Tambahkan grader headless/container jika ingin penilaian tepercaya.
4. Tambahkan dukungan aset/scene/API yang terkontrol serta pemilihan template.
5. Optimalkan distribusi wasm: Brotli/Gzip, cache, CDN, loading UX.
6. Tambahkan CSP report endpoint/monitoring host dan audit supply chain build Godot.
7. Pertimbangkan Godot headless/remote streaming hanya jika butuh eksekusi/visual di server.

---

## 17. Perintah/File yang Sering Dipakai

```bash
npm run dev
npm run validate
npm run test:ui
npm run test:godot
npm run test:security
node --check assets/js/app.js
godot --headless --path godot-runner --export-release "Web" godot-runner/build/index.html
```

File yang paling sering diubah:

- Konten: `assets/js/data.js`
- Demo: `assets/js/demos.js`
- UI: `assets/css/styles.css`, `assets/js/app.js`
- Progress/migrasi/sanitasi: `assets/js/ui.js`
- Simulator: `assets/js/engine.js`
- Runtime Godot: `godot-runner/main.gd`, `godot-runner/project.godot`, `godot-runner/export_presets.cfg`, `godot-runner/host.html`, `godot-runner/build/`
- Server/header/CSP/allowlist: `tools/serve.cjs`
- Security config: `SECURITY.md`, `index.html` (meta runtime origin), `tools/security-check.cjs`
- Tes: `tools/validate.cjs`, `tools/ui-check.cjs`, `tools/godot-check.cjs`, `tools/security-check.cjs`
- Dokumentasi: `README.md`, `CLAUDE.md`, `SECURITY.md`

---

## 18. Hal yang Harus Dihindari

- Menambahkan backend/database/auth tanpa permintaan.
- Menambahkan framework/build step/dependency tanpa persetujuan.
- Mengubah ID pelajaran tanpa migrasi.
- Menghapus migrasi `proyek-koin` → `proyek-pendar`.
- Mengembalikan branding “Coin Collector”, “Bola Memantul”, atau “koin” di UI.
- Menyalin materi/aset/nama platform lain.
- Membuat testimoni atau statistik palsu.
- Mengklaim simulator/demo = Godot Engine.
- Memakai `innerHTML` untuk input user tanpa escape.
- Mengembalikan Godot Web Playground ke same-origin atau memuat `build/index.html` langsung dari app.
- Mengekspos Godot Web Playground ke pengguna publik/kode tidak tepercaya tanpa origin terpisah, sandbox iframe, dan CSP.
- Melemahkan/menghapus CSP, `frame-ancestors`, allowlist, `X-Content-Type-Options`, atau security headers.
- Memanggil `iframe.contentWindow.lgoReceiveCode` langsung dari app; gunakan postMessage ke wrapper.
- Menerima `postMessage` tanpa memeriksa `event.source`, `event.origin`, dan tipe pesan.
- Menjalankan kode user via `eval`/remote tanpa isolasi.
- Memakai `Object.assign` mentah untuk state localStorage; gunakan sanitizer schema.
- Menyajikan seluruh root project (`.git`, README, tools) atau membiarkan traversal/symlink keluar root.
- Menambahkan `X-Frame-Options` di runtime origin yang memblokir wrapper; gunakan CSP `frame-ancestors`.
- Memuat wasm ±38 MB otomatis di halaman selain Godot Playground.
- Mengedit `godot-runner/build/index.*` secara manual atau lupa re-export setelah mengubah `main.gd`.
- Menghapus referensi `_receive_callback` (callback JavaScriptBridge akan di-GC).
- Memakai Callable untuk `OS.add_logger`; gunakan subclass `Logger`.
- Menyajikan `.wasm` tanpa MIME `application/wasm`.
- Mengklaim runtime PoC sudah sandboxed/aman untuk kode arbitrer atau OWASP-compliant tanpa residual risk.
- Deploy `tools/serve.cjs` sebagai production server.
- Meninggalkan dev server, screenshot, atau file temp.
- Menyatakan tes lulus tanpa benar-benar menjalankannya.
- Menambah pelajaran/demo tanpa memperbarui tes, README, dan copy jumlah.
- Menghapus disclaimer Godot Foundation.
