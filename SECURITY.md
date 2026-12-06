# Keamanan GodotQuest

Dokumen ini menjelaskan model ancaman, kontrol keamanan yang diterapkan, konfigurasi deployment yang diperlukan, dan risiko residual.

**Terakhir diperbarui:** 7 Desember 2026

---

## 1. Model Ancaman

GodotQuest adalah aplikasi statis tanpa backend, login, atau database. Aset publik; tidak ada secrets di front-end.

Aset yang perlu dilindungi:

- integritas halaman dan aset aplikasi,
- data `localStorage` pengguna (progres, kode, nama sertifikat),
- origin aplikasi dari eksekusi kode Godot pengguna,
- integritas build Godot yang disajikan.

Yang **bukan** batas kepercayaan:

- progres dan sertifikat di `localStorage` dapat dimodifikasi pengguna; sertifikat bukan kredensial resmi,
- browser pengguna dapat dimodifikasi/dikendalikan pemiliknya,
- runtime Godot menjalankan kode arbitrer dengan CPU klien; bukan sandbox komputasi.

---

## 2. Arsitektur Keamanan

### Dua origin

| Origin | Peran | Isi yang dilayani |
| --- | --- | --- |
| App origin (`http://localhost:4173` saat dev) | Aplikasi GodotQuest | `index.html`, `assets/` |
| Runtime origin (`http://127.0.0.1:4174` saat dev) | Godot WebAssembly | `godot-runner/host.html`, `godot-runner/build/` |

App dan runtime **tidak boleh** berbagi origin. `tools/serve.cjs` menjalankan keduanya untuk development; production harus memakai dua host/subdomain dan header yang sesuai.

### Isolasi runtime

1. App memuat `godot-runner/host.html` dari runtime origin di iframe dengan:
   ```html
   sandbox="allow-scripts allow-same-origin"
   referrerpolicy="origin"
   allow="autoplay"
   ```
2. Wrapper menyematkan build Godot di iframe same-origin (runtime origin).
3. Kode user dikirim app → wrapper melalui `postMessage` dengan target origin runtime.
4. Wrapper memvalidasi `event.source === window.parent`, origin parent (dari referrer/ancestorOrigins), dan tipe pesan.
5. Output/error Godot dikirim inner → wrapper → app. App memvalidasi `event.source` dan `event.origin`.
6. Kode Godot tidak dapat membaca `localStorage`/DOM app karena berbeda origin. Ini membatasi dampak XSS/eksfiltrasi dari kode user.
7. Sandbox iframe tidak mengizinkan top navigation, popup, atau form.

### Static server

`tools/serve.cjs` (referensi development):

- hanya menerima `GET`/`HEAD`,
- allowlist ketat:
  - app: `index.html`, `assets/**`
  - runtime: `godot-runner/host.html`, `godot-runner/build/**`
- menolak dotfile, `.git`, source dokumentasi, dan traversal path,
- memakai `realpath` untuk mencegah symlink keluar root,
- mengirim MIME `.wasm`/`.pck` yang benar,
- mengirim security headers/CSP per origin.

Production harus menerapkan allowlist dan header yang sama (lihat contoh Nginx).

---

## 3. Pemetaan OWASP Top 10

| Risiko | Kontrol yang diterapkan | Residual risk |
| --- | --- | --- |
| **A01 Broken Access Control** | Static allowlist server; app dan runtime dipisah origin; runtime tidak bisa mengakses storage/DOM app; tidak ada endpoint server/rahasia. | Progres/certificate client-side dapat dimodifikasi; tidak ada otorisasi server. |
| **A02 Cryptographic Failures** | Production wajib HTTPS + HSTS; tidak ada secrets/token di front-end; runtime origin terpisah. | Development memakai HTTP lokal; data progres tidak terenkripsi di localStorage. |
| **A03 Injection** | Semua data user di-escape (`escapeHtml`) atau memakai `textContent`; CSP membatasi script; app tidak memakai `eval`; GDScript berjalan di engine/origin terpisah, bukan `eval` JS. | CSS pihak ketiga (Google Fonts) dan `style-src 'unsafe-inline'` dibutuhkan untuk inline style; runtime memakai `'unsafe-inline'`/`wasm-unsafe-eval` di origin terisolasi. |
| **A04 Insecure Design** | Runtime arbitrary code diisolasi cross-origin, sandbox iframe, allowlist; batas aplikasi vs runtime jelas. | Tidak ada loop guard/heartbeat; kode user dapat menghabiskan CPU; tidak ada grader server. |
| **A05 Security Misconfiguration** | CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy, CORP, allowlist, MIME wasm/pck, dotfile/traversal protection. | Static host harus mendukung custom headers; GitHub Pages tidak mendukung CSP header. |
| **A06 Vulnerable Components** | Tidak ada dependency npm runtime; Godot 4.7.2 di-pin; hanya Google Fonts eksternal. | Google Fonts tidak memakai SRI; Godot/runtime harus diperbarui berkala; supply chain browser/OS di luar kendali. |
| **A07 Identification/Auth Failures** | Tidak ada autentikasi/akun; tidak ada sesi/credential; certificate diberi disclaimer lokal. | Progres/certificate tidak autentik; tidak ada rate limit identitas. |
| **A08 Software/Data Integrity** | State localStorage divalidasi schema; kode/ID asing dibuang; migrasi ID eksplisit; build Godot di origin terpisah dan allowlist. | Client dapat memodifikasi localStorage; tidak ada signature/SRI untuk build/runtime; tidak ada verifikasi build server. |
| **A09 Logging/Monitoring** | Tidak ada logging client-side yang mengumpulkan data pribadi; static server mencatat request development. | Tidak ada aplikasi backend/central logging, alerting, atau CSP report endpoint. |
| **A10 SSRF** | App tidak melakukan fetch dari input user; runtime origin dibatasi `connect-src 'self'`; server tidak melakukan request keluar. | Kode Godot dapat mengakses resource same-origin runtime; user code dapat melakukan DoS lokal. |

---

## 4. Header yang Wajib di Production

Gunakan HTTPS. Ganti origin contoh dengan origin nyata.

### App origin

```http
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; frame-src 'self' https://runtime.example.com
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Resource-Policy: same-origin
Cross-Origin-Opener-Policy: same-origin
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

### Runtime origin

```http
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self' https://lms.example.com; form-action 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-src 'self'; media-src 'self' blob:
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Resource-Policy: cross-origin
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

Jangan menambahkan `X-Frame-Options` di runtime origin; gunakan `frame-ancestors` agar app dapat memuat wrapper.

`frame-ancestors` runtime harus memuat app origin. `frame-src` app harus memuat runtime origin. Perbarui juga meta runtime. `content` dipakai untuk dev lokal; `data-production` dipakai saat hostname app cocok dengan `data-production-host`:

```html
<meta
  name="godot-runtime-origin"
  content="http://127.0.0.1:4174"
  data-production="https://runtime.example.com"
  data-production-host="lms.example.com"
>
```

App menolak origin runtime yang sama dengan origin app, termasuk jika meta salah dikonfigurasi.

---

## 5. Contoh Nginx

Ini kerangka, bukan konfigurasi siap pakai. Sesuaikan path, TLS, dan origin.

```nginx
types {
    application/wasm wasm;
    application/octet-stream pck;
}

server {
    listen 443 ssl http2;
    server_name lms.example.com;
    root /srv/godotquest/app;
    server_tokens off;
    autoindex off;

    add_header Content-Security-Policy "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; frame-src 'self' https://runtime.example.com" always;
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
    add_header Cross-Origin-Resource-Policy "same-origin" always;
    add_header Cross-Origin-Opener-Policy "same-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location = / { try_files /index.html =404; }
    location ^~ /assets/ { try_files $uri =404; }
    location / { return 404; }
}

server {
    listen 443 ssl http2;
    server_name runtime.example.com;
    root /srv/godotquest/runtime;
    server_tokens off;
    autoindex off;

    add_header Content-Security-Policy "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self' https://lms.example.com; form-action 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-src 'self'; media-src 'self' blob:" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=()" always;
    add_header Cross-Origin-Resource-Policy "cross-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location = /godot-runner/host.html { try_files $uri =404; }
    location ^~ /godot-runner/build/ { try_files $uri =404; }
    location / { return 404; }
}
```

Struktur runtime di server:

```text
/srv/godotquest/runtime/godot-runner/host.html
/srv/godotquest/runtime/godot-runner/build/index.html
/srv/godotquest/runtime/godot-runner/build/index.js
/srv/godotquest/runtime/godot-runner/build/index.wasm
/srv/godotquest/runtime/godot-runner/build/index.pck
/srv/godotquest/runtime/godot-runner/build/*.worklet.js
```

App hanya membutuhkan `index.html` dan `assets/`.

---

## 6. GitHub Pages + Cloudflare

GitHub Pages tidak mendukung custom security headers. Jika app tetap di GitHub Pages, header harus ditambahkan di edge Cloudflare dan hostname harus **proxied** (orange cloud); Transform Rules tidak berjalan pada DNS-only.

### Runtime di subdomain

Project ini memakai:

| Peran | Origin |
| --- | --- |
| App | `https://godotquest.marsanix.web.id` |
| Runtime | `https://godotquest-runtime.marsanix.web.id` |

1. Deploy `godot-runner/host.html` + `godot-runner/build/` ke repo GitHub Pages terpisah dengan path yang sama, plus `.nojekyll`.
2. CNAME `runtime` → `marsanix.github.io` (DNS only saat penerbitan sertifikat GitHub), lalu aktifkan Enforce HTTPS.
3. Setelah sertifikat aktif, aktifkan proxy Cloudflare.
4. Pastikan wasm disajikan `application/wasm` (GitHub Pages sudah melakukannya) dan `host.html` dapat diakses.

### Response header di Cloudflare

Buat **Rules → Transform Rules → Modify Response Header** untuk tiap hostname.

App (`godotquest.marsanix.web.id`):

```http
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com; frame-src 'self' https://godotquest-runtime.marsanix.web.id
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Resource-Policy: same-origin
Cross-Origin-Opener-Policy: same-origin
```

Runtime (`godotquest-runtime.marsanix.web.id`):

```http
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'self' https://godotquest.marsanix.web.id; form-action 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; frame-src 'self'; media-src 'self' blob:
X-Content-Type-Options: nosniff
X-XSS-Protection: 0
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Cross-Origin-Resource-Policy: cross-origin
```

Jangan menambahkan `X-Frame-Options` di runtime. Aktifkan **SSL/TLS → Edge Certificates → HSTS** dan **Always Use HTTPS**. Matikan Rocket Loader atau tambahkan origin script Cloudflare ke CSP, karena `script-src 'self'` akan memblokir script yang disuntikkan Cloudflare.

Cloudflare WAF dapat dipakai untuk menutup `/godot-runner/*` di app origin dan path app di runtime origin, sehingga allowlist tetap terjaga meskipun GitHub Pages menyajikan seluruh isi repo. Contoh ekspresi untuk app origin:

```text
(http.host eq "godotquest.marsanix.web.id" and (
  starts_with(http.request.uri.path, "/godot-runner/") or
  starts_with(http.request.uri.path, "/tools/") or
  starts_with(http.request.uri.path, "/.github/") or
  http.request.uri.path in {"/README.md" "/CLAUDE.md" "/SECURITY.md" "/package.json"}
)) → Block
```

Sesuaikan dengan file yang benar-benar dipublikasikan; jangan memblokir `index.html` atau `/assets/`.

---

## 7. Checklist Deployment

- [ ] HTTPS aktif dan HTTP dialihkan ke HTTPS.
- [ ] HSTS dikirim pada HTTPS.
- [ ] App dan runtime memakai origin berbeda.
- [ ] `<meta name="godot-runtime-origin">` punya `data-production` HTTPS dan `data-production-host` yang cocok dengan hostname app.
- [ ] CSP app `frame-src` memuat runtime origin.
- [ ] CSP runtime `frame-ancestors` memuat app origin.
- [ ] Runtime hanya menyajikan `host.html` dan `build/`; app hanya `index.html` + `assets/`.
- [ ] `.git`, source, dokumentasi, dan file dot tidak dapat diakses.
- [ ] `.wasm` = `application/wasm`; `.pck` = `application/octet-stream`.
- [ ] `X-Content-Type-Options: nosniff`.
- [ ] `Permissions-Policy` membatasi fitur yang tidak diperlukan.
- [ ] Runtime build Godot sesuai versi yang diuji (4.7.2) dan di-deploy utuh.
- [ ] Rate limit/WAF di host untuk mencegah abuse statis.
- [ ] Backup/rollback build runtime.
- [ ] Uji dengan `npm run test:security`, `npm run test:ui`, `npm run test:godot` di environment lokal.
- [ ] Uji header production dengan scanner/curl sebelum rilis.

---

## 8. Risiko Residual

1. **Kode Godot arbitrer tetap berjalan di perangkat pengguna.** Origin terpisah melindungi data app, tetapi tidak membatasi CPU, memori, atau freeze akibat infinite loop. Belum ada loop guard/heartbeat.
2. **Progres dan sertifikat bersifat client-side.** Pengguna dapat mengubah localStorage; jangan jadikan sertifikat sebagai kredensial resmi.
3. **Tidak ada autentikasi/otorisasi.** Tidak ada akun, backend, atau penyimpanan terpusat.
4. **Tidak ada grader server.** Pemeriksaan latihan dilakukan client-side; hasil dapat dimanipulasi.
5. **Google Fonts adalah pihak ketiga.** Untuk kebijakan ketat, self-host font dan perbarui CSP.
6. **CSP runtime membutuhkan `'unsafe-inline'` dan `wasm-unsafe-eval'`.** Origin runtime terisolasi, tetapi CSP tidak seketat app.
7. **Static host harus mendukung custom headers.** GitHub Pages tidak; gunakan Nginx/Cloudflare/Netlify/Vercel dengan konfigurasi headers.
8. **Tidak ada centralized logging/monitoring.** Gunakan access log server, WAF, dan monitoring host.
9. **Tidak ada SRI untuk build Godot/Google Fonts.** Build disajikan utuh dari origin runtime; verifikasi checksum build di pipeline jika diperlukan.
10. **Development server (`tools/serve.cjs`) bukan production server.** Ini referensi header/allowlist; jangan deploy dengan mode development.

---

## 9. Melaporkan Masalah

Laporkan potensi masalah keamanan melalui kanal maintainer project. Sertakan langkah reproduksi, dampak, dan versi/browser. Jangan mempublikasikan detail eksploitasi sebelum ada kesempatan perbaikan.
