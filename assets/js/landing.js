/* Landing page GodotQuest. */
function renderLanding(params = new URLSearchParams()) {
  const codeLessons = ALL_LESSONS.filter((lesson) => lesson.type === 'code').length;
  const quizLessons = ALL_LESSONS.filter((lesson) => lesson.type === 'quiz').length;
  const moduleCount = COURSE.modules.length;

  const moduleCards = COURSE.modules
    .map(
      (module) => `<a class="module-preview" href="#/learn?m=${module.id}" style="--module:${module.color}">
        <div class="module-preview-head">
          <span class="module-icon">${module.icon}</span>
          <span class="module-count">${module.lessons.length} pelajaran</span>
        </div>
        <h3>${module.title}</h3>
        <p>${module.tagline}</p>
        <ul class="module-lesson-list">
          ${module.lessons
            .slice(0, 3)
            .map((lesson) => `<li>${lesson.title}</li>`)
            .join('')}
          ${
            module.lessons.length > 3
              ? `<li class="more">+${module.lessons.length - 3} pelajaran lainnya</li>`
              : ''
          }
        </ul>
        <span class="module-link">Buka modul <span aria-hidden="true">→</span></span>
      </a>`
    )
    .join('');

  return `${UI.header({ landing: true })}
  <main id="main">
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="badge"><span class="badge-dot"></span> Kursus interaktif · Gratis · Bahasa Indonesia</span>
          <h1>Belajar Godot.<br><span class="grad">Bikin game pertamamu.</span></h1>
          <p class="hero-sub">Jalur belajar terstruktur dari node &amp; scene sampai game 2D utuh. Tulis GDScript langsung di browser, jalankan, dan lihat hasilnya—tanpa instalasi.</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="#/learn">Mulai Belajar Gratis <span aria-hidden="true">→</span></a>
            <a class="btn btn-ghost btn-lg" href="#/playground">Coba Playground</a>
          </div>
          <div class="hero-perks">
            <span><b>✓</b> Tanpa instalasi</span>
            <span><b>✓</b> ${COURSE.totalLessons} pelajaran</span>
            <span><b>✓</b> 3 demo playable</span>
            <span><b>✓</b> Progres tersimpan</span>
          </div>
        </div>

        <div class="hero-art" aria-hidden="true">
          <div class="hero-glow"></div>
          <div class="hero-window">
            <div class="window-bar">
              <span class="window-dots"><i></i><i></i><i></i></span>
              <span class="window-file">player.gd</span>
              <span class="window-tag">GDScript</span>
            </div>
            <pre class="hero-code"><code><span class="tok-kw">extends</span> <span class="tok-type">CharacterBody2D</span>

<span class="tok-kw">var</span> kecepatan := <span class="tok-num">200.0</span>

<span class="tok-kw">func</span> <span class="tok-fn">_physics_process</span>(delta):
    <span class="tok-kw">var</span> arah := Input.<span class="tok-fn">get_axis</span>(<span class="tok-str">"kiri"</span>, <span class="tok-str">"kanan"</span>)
    velocity.x = arah * kecepatan
    <span class="tok-fn">move_and_slide</span>()<span class="hero-caret"></span></code></pre>
            <div class="hero-terminal">
              <div class="terminal-line"><span class="terminal-prompt">›</span> print("Halo, Godot!")</div>
              <div class="terminal-out">Halo, Godot!</div>
              <div class="terminal-out">Player bergerak: 200 px/s</div>
              <div class="terminal-ok"><span>✓</span> Latihan selesai <span class="xp-pill">+25 XP</span></div>
            </div>
          </div>
          <span class="float-chip chip-a">Node2D</span>
          <span class="float-chip chip-b">signal pressed</span>
        </div>
      </div>

      <div class="container">
        <div class="hero-stats">
          <div><strong>${COURSE.totalLessons}</strong><span>Pelajaran terstruktur</span></div>
          <div><strong>${moduleCount}</strong><span>Modul berurutan</span></div>
          <div><strong>${codeLessons}</strong><span>Latihan koding interaktif</span></div>
          <div><strong>100%</strong><span>Berjalan di browser</span></div>
        </div>
      </div>
    </section>

    <section class="section" id="fitur">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">Kenapa GodotQuest</span>
          <h2>Belajar dengan menulis kode, bukan sekadar menonton.</h2>
          <p>Teori singkat, latihan langsung, dan umpan balik instan. Kamu menghabiskan lebih banyak waktu membangun logika game.</p>
        </div>
        <div class="feature-grid">
          <article class="feature-card">
            <span class="feature-icon">🧪</span>
            <h3>Simulator &amp; demo</h3>
            <p>Editor GDScript dengan output langsung, plus demo platformer, pengumpul pendar, dan ruang gravitasi yang bisa dimainkan, diatur, dan dilihat kode ringkasnya.</p>
          </article>
          <article class="feature-card">
            <span class="feature-icon">🗺️</span>
            <h3>Jalur yang jelas</h3>
            <p>Enam modul saling terhubung: dari node &amp; scene sampai proyek Pendar Rimba.</p>
          </article>
          <article class="feature-card">
            <span class="feature-icon">⚡</span>
            <h3>Umpan balik instan</h3>
            <p>Setiap latihan punya target output dan pemeriksaan otomatis. Kamu tahu hasilnya detik itu juga.</p>
          </article>
          <article class="feature-card">
            <span class="feature-icon">💾</span>
            <h3>Progres tersimpan</h3>
            <p>XP, streak, dan jawabanmu disimpan di browser. Lanjut kapan saja tanpa kehilangan progres.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section section-tinted" id="kurikulum">
      <div class="container">
        <div class="section-head section-head-row">
          <div>
            <span class="eyebrow">Kurikulum</span>
            <h2>Dari nol sampai game pertama.</h2>
            <p>${COURSE.totalLessons} pelajaran, ${codeLessons} latihan koding, ${quizLessons} kuis, dan 3 demo playable—disusun agar setiap konsep punya pijakan.</p>
          </div>
          <a class="btn btn-ghost" href="#/learn">Lihat dashboard <span aria-hidden="true">→</span></a>
        </div>
        <div class="module-grid">
          ${moduleCards}
        </div>
      </div>
    </section>

    <section class="section" id="cara">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">Cara belajar</span>
          <h2>Tiga langkah, satu kebiasaan baru.</h2>
          <p>Tidak perlu setup rumit. Buka browser, pilih pelajaran, dan mulai menulis.</p>
        </div>
        <div class="steps-grid">
          <article class="step-card">
            <span class="step-number">01</span>
            <h3>Pilih pelajaran</h3>
            <p>Ikuti urutan modul atau lompat ke topik yang paling ingin kamu kuasai. Semua materi terbuka.</p>
            <div class="step-visual"><span class="mini-chip">🚀 Mulai dari Sini</span><span class="mini-chip">📜 GDScript</span><span class="mini-chip">🎮 Game 2D</span></div>
          </article>
          <article class="step-card">
            <span class="step-number">02</span>
            <h3>Tulis &amp; jalankan</h3>
            <p>Baca teori singkat, lalu selesaikan latihan di editor. Tekan Jalankan untuk melihat output.</p>
            <div class="step-visual step-code"><code>print("Halo, Godot!")</code><span class="mini-output">› Halo, Godot!</span></div>
          </article>
          <article class="step-card">
            <span class="step-number">03</span>
            <h3>Periksa &amp; lanjut</h3>
            <p>Output dibandingkan otomatis dengan target. Jika cocok, XP bertambah dan pelajaran berikutnya terbuka.</p>
            <div class="step-visual"><span class="mini-success">✓ Sesuai target</span><span class="mini-xp">+25 XP</span></div>
          </article>
        </div>
      </div>
    </section>

    <section class="section section-tinted" id="untuk-siapa">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">Untuk siapa</span>
          <h2>Cocok kalau kamu ingin mulai tanpa harus “siap dulu”.</h2>
        </div>
        <div class="audience-grid">
          <article class="audience-card">
            <span class="audience-icon">🌱</span>
            <h3>Pemula total</h3>
            <p>Belum pernah menulis kode? Mulai dari <code>print()</code> dan naik perlahan lewat latihan pendek.</p>
          </article>
          <article class="audience-card">
            <span class="audience-icon">🔄</span>
            <h3>Developer yang beralih</h3>
            <p>Sudah mengenal logika pemrograman? Kursus ini mempercepat transisi ke node, scene, dan GDScript.</p>
          </article>
          <article class="audience-card">
            <span class="audience-icon">🧑‍🏫</span>
            <h3>Guru &amp; komunitas</h3>
            <p>Materi singkat dan latihan mandiri bisa dipakai untuk kelas, klub coding, atau belajar bareng.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section" id="faq">
      <div class="container faq-wrap">
        <div class="section-head">
          <span class="eyebrow">FAQ</span>
          <h2>Pertanyaan yang sering muncul.</h2>
        </div>
        <div class="faq-list">
          <details class="faq-item">
            <summary>Apakah saya perlu menginstal Godot?</summary>
            <p>Untuk mengikuti latihan: tidak. Semua latihan berjalan di browser. Untuk membuat game sungguhan dan melakukan export, kamu disarankan menginstal Godot 4.x—gratis dari situs resminya.</p>
          </details>
          <details class="faq-item">
            <summary>Apakah kursus ini benar-benar gratis?</summary>
            <p>Ya. Seluruh ${COURSE.totalLessons} pelajaran, kuis, dan latihan koding dapat diakses tanpa biaya dan tanpa akun.</p>
          </details>
          <details class="faq-item">
            <summary>Apakah simulator ini sama dengan Godot asli?</summary>
            <p>Bukan. Simulator ini menjalankan subset GDScript untuk latihan logika—cukup untuk variabel, percabangan, perulangan, fungsi, array, dan dictionary. Demo Platformer, Pendar Rimba, dan Ruang Gravitasi juga dibuat dengan canvas sebagai ilustrasi konsep, bukan menjalankan project Godot. Sintaks dan konsepnya mengikuti Godot 4, tetapi node, scene, dan engine asli tidak disimulasikan.</p>
          </details>
          <details class="faq-item">
            <summary>Bahasa pemrograman apa yang dipakai?</summary>
            <p>GDScript, bahasa resmi Godot yang sintaksnya mirip Python. Ini bahasa yang paling ramah untuk pemula di Godot.</p>
          </details>
          <details class="faq-item">
            <summary>Di mana progres saya disimpan?</summary>
            <p>Di localStorage browser kamu—tidak dikirim ke server. Menghapus data situs atau memakai mode privat dapat menghapus progres. Kamu bisa mengatur ulang progres dari dashboard.</p>
          </details>
          <details class="faq-item">
            <summary>Bisakah belajar dari HP?</summary>
            <p>Membaca materi dan mengerjakan kuis bisa di HP. Untuk latihan koding, layar yang lebih besar dan keyboard fisik akan jauh lebih nyaman.</p>
          </details>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="cta-band">
          <div class="cta-copy">
            <span class="eyebrow">Siap mulai?</span>
            <h2>Game pertamamu tidak akan membuat dirinya sendiri.</h2>
            <p>Buka pelajaran pertama sekarang—gratis, tanpa kartu kredit, tanpa instalasi.</p>
          </div>
          <div class="cta-actions">
            <a class="btn btn-primary btn-lg" href="#/lesson/${ALL_LESSONS[0].id}">Mulai Pelajaran 1 <span aria-hidden="true">→</span></a>
            <a class="btn btn-ghost btn-lg" href="#/learn">Lihat semua modul</a>
          </div>
        </div>
      </div>
    </section>
  </main>
  ${UI.footer()}`;
}
