/* Router dan tampilan aplikasi GodotQuest. */
(function () {
  'use strict';

  const PLAYGROUND_KEY = 'godotquest_playground_v1';
  const GODOT_PLAYGROUND_KEY = 'godotquest_godot_playground_v1';
  const GODOT_RUNTIME_ORIGIN = (() => {
    const meta = document.querySelector('meta[name="godot-runtime-origin"]');
    if (!meta) return '';
    const productionHost = (meta.dataset.productionHost || '').toLowerCase();
    const useProduction =
      Boolean(productionHost) && window.location.hostname.toLowerCase() === productionHost;
    const source = useProduction && meta.dataset.production ? meta.dataset.production : meta.content;
    try {
      const origin = source ? new URL(source).origin : '';
      // Runtime wajib tetap berada di origin terpisah dari app.
      return origin && origin !== window.location.origin ? origin : '';
    } catch (error) {
      return '';
    }
  })();
  const GODOT_RUNTIME_HOST = GODOT_RUNTIME_ORIGIN
    ? `${GODOT_RUNTIME_ORIGIN}/godot-runner/host.html`
    : '';
  const GODOT_STARTER = `extends Node2D

var waktu := 0.0

func _ready():
    print("Halo dari Godot ", Engine.get_version_info().string)
    queue_redraw()

func _process(delta):
    waktu += delta
    queue_redraw()

func _draw():
    draw_circle(Vector2(320 + sin(waktu) * 90, 180), 44, Color("#67e8f9"))`;

  let activeGodotCleanup = null;

  const PLAYGROUND_SAMPLES = [
    {
      id: 'sapaan',
      label: 'Sapaan & variabel',
      code: `var nama = "Raka"
var level = 3
var aktif = true

print("Halo, ", nama)
print("Level: ", level)
print("Aktif: ", aktif)`
    },
    {
      id: 'damage',
      label: 'Fungsi damage kritikal',
      code: `func hitung_damage(serangan, kritikal):
    if kritikal:
        return serangan * 2
    return serangan

print("Normal: ", hitung_damage(20, false))
print("Kritikal: ", hitung_damage(20, true))`
    },
    {
      id: 'skor',
      label: 'Perulangan & skor',
      code: `var pendar = [10, 25, 50, 10]
var skor = 0

for nilai in pendar:
    skor += nilai

print("Pendar: ", pendar.size())
print("Skor: ", skor)`
    },
    {
      id: 'fizzbuzz',
      label: 'FizzBuzz mini',
      code: `for i in range(1, 16):
    if i % 15 == 0:
        print("FizzBuzz")
    elif i % 3 == 0:
        print("Fizz")
    elif i % 5 == 0:
        print("Buzz")
    else:
        print(i)`
    },
    {
      id: 'inventory',
      label: 'Dictionary inventory',
      code: `var player = {
    "nama": "Raka",
    "hp": 100,
    "level": 3
}

print("Nama: ", player["nama"])
print("HP: ", player["hp"])

player["hp"] = 80
print("HP setelah diserang: ", player["hp"])
print("Jumlah data: ", player.size())`
    }
  ];

  /* ------------------------------------------------------------------ */
  /* Router                                                             */
  /* ------------------------------------------------------------------ */

  function parseRoute() {
    const raw = location.hash.replace(/^#/, '');
    let path = raw;
    let search = '';
    const queryIndex = raw.indexOf('?');

    if (queryIndex >= 0) {
      path = raw.slice(0, queryIndex);
      search = raw.slice(queryIndex + 1);
    }
    if (!path) path = '/';

    if (!path.startsWith('/')) {
      search = `s=${encodeURIComponent(path)}`;
      path = '/';
    }

    return { path, params: new URLSearchParams(search) };
  }

  function setPage(html, title, options = {}) {
    const root = document.getElementById('app');
    if (typeof activeGodotCleanup === 'function') {
      activeGodotCleanup();
      activeGodotCleanup = null;
    }
    if (typeof GameDemos !== 'undefined') GameDemos.destroyAll();
    root.innerHTML = html;
    document.title = title;
    if (options.scroll !== false) window.scrollTo(0, 0);
    UI.bindHeader();
  }

  function render() {
    const { path, params } = parseRoute();

    if (path === '/') {
      setPage(
        renderLanding(params),
        'GodotQuest — Belajar Godot Online dari Nol'
      );
      const section = params.get('s');
      if (section) UI.scrollToSection(section);
      return;
    }

    if (path === '/learn') {
      renderLearn(params);
      return;
    }

    if (path.startsWith('/lesson/')) {
      renderLesson(decodeURIComponent(path.slice('/lesson/'.length)));
      return;
    }

    if (path === '/playground/godot') {
      renderGodotPlayground();
      return;
    }

    if (path === '/playground') {
      renderPlayground();
      return;
    }

    if (path === '/sertifikat') {
      renderCertificate();
      return;
    }

    setPage(
      `${UI.header()}
      <main id="main" class="container app-main">
        <div class="notfound">
          <span class="notfound-code">404</span>
          <h1>Halaman tidak ditemukan.</h1>
          <p>Sepertinya tautan ini sudah tidak ada. Kembali ke dashboard untuk melanjutkan belajar.</p>
          <div class="notfound-actions">
            <a class="btn btn-primary" href="#/learn">Kembali belajar</a>
            <a class="btn btn-ghost" href="#/">Beranda</a>
          </div>
        </div>
      </main>
      ${UI.footer()}`,
      'Halaman tidak ditemukan — GodotQuest'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Dashboard                                                          */
  /* ------------------------------------------------------------------ */

  function renderLearn(params) {
    const stats = Store.stats();
    const next = Store.nextLesson();
    const requestedModuleId = params.get('m');
    const requestedModule = requestedModuleId ? findModule(requestedModuleId) : null;
    const openModuleId = requestedModule
      ? requestedModule.id
      : next
        ? next.moduleId
        : COURSE.modules[0].id;

    const userName = Store.getName();
    const greetingName = userName || 'Developer';
    const codeTotal = ALL_LESSONS.filter((lesson) => lesson.type === 'code').length;
    const codeDone = Object.keys(Store.getState().completed).filter((id) => {
      const lesson = findLesson(id);
      return lesson && lesson.type === 'code';
    }).length;
    const remaining = stats.total - stats.completedCount;

    const moduleMarkup = COURSE.modules
      .map((module) => {
        const moduleDone = module.lessons.filter((lesson) => Store.isComplete(lesson.id)).length;
        const modulePercent = Math.round((moduleDone / module.lessons.length) * 100);
        const lessonsMarkup = module.lessons
          .map((lesson) => {
            const done = Store.isComplete(lesson.id);
            const isNext = next && next.id === lesson.id;
            return `<a class="lesson-row ${done ? 'is-done' : ''} ${isNext ? 'is-next' : ''}" href="#/lesson/${lesson.id}">
              <span class="lesson-index">${done ? '✓' : lesson.number}</span>
              <span class="lesson-info">
                <span class="lesson-name">${lesson.title}</span>
                <span class="lesson-meta">${lesson.minutes} menit · ${UI.typeLabel(lesson.type)}${
                  lesson.demo ? ' · 🎮 Demo' : ''
                }</span>
              </span>
              <span class="lesson-xp">+${lesson.xp} XP</span>
              <span class="lesson-arrow" aria-hidden="true">→</span>
            </a>`;
          })
          .join('');

        return `<details class="module-card" id="module-${module.id}" style="--module:${module.color}" ${
          module.id === openModuleId ? 'open' : ''
        }>
          <summary class="module-summary">
            <span class="module-summary-icon">${module.icon}</span>
            <span class="module-summary-copy">
              <span class="module-kicker">Modul ${module.index + 1}</span>
              <span class="module-title">${module.title}</span>
              <span class="module-tagline">${module.tagline}</span>
            </span>
            <span class="module-summary-progress">
              <span class="module-progress-label">${moduleDone}/${module.lessons.length}</span>
              <span class="module-progress"><span style="width:${modulePercent}%"></span></span>
            </span>
            <span class="module-chevron" aria-hidden="true">⌄</span>
          </summary>
          <div class="module-body">
            <div class="lesson-list">${lessonsMarkup}</div>
          </div>
        </details>`;
      })
      .join('');

    const continueMarkup = next
      ? `<section class="continue-card" style="--module:${next.moduleColor}">
          <div class="continue-icon">${next.moduleIcon}</div>
          <div class="continue-copy">
            <span class="eyebrow">Lanjutkan belajar</span>
            <h2>${next.title}</h2>
            <p>${next.summary}</p>
            <div class="continue-meta">
              <span>Pelajaran ${next.number} dari ${COURSE.totalLessons}</span>
              <span>${next.minutes} menit</span>
              <span>+${next.xp} XP</span>
            </div>
          </div>
          <a class="btn btn-primary" href="#/lesson/${next.id}">Lanjutkan <span aria-hidden="true">→</span></a>
        </section>`
      : `<section class="continue-card" style="--module:#4ade80">
          <div class="continue-icon">🏆</div>
          <div class="continue-copy">
            <span class="eyebrow">Semua selesai</span>
            <h2>Kamu menyelesaikan seluruh kursus!</h2>
            <p>Ambil sertifikatmu, lalu lanjutkan dengan proyek game kecilmu sendiri.</p>
            <div class="continue-meta">
              <span>${stats.completedCount} pelajaran</span>
              <span>${stats.xp} XP</span>
              <span>${stats.streak} hari streak</span>
            </div>
          </div>
          <a class="btn btn-primary" href="#/sertifikat">Lihat sertifikat <span aria-hidden="true">→</span></a>
        </section>`;

    const html = `${UI.header({ active: 'learn' })}
    <main id="main" class="container app-main">
      <div class="dash-head">
        <div class="dash-head-copy">
          <span class="eyebrow">Dashboard belajar</span>
          <h1>Halo, ${UI.escapeHtml(greetingName)} <span class="wave" aria-hidden="true">👋</span></h1>
          <p>${
            stats.complete
              ? 'Kamu sudah menyelesaikan seluruh kursus. Waktunya membuat game sendiri!'
              : stats.completedCount > 0
                ? `Kamu sudah menyelesaikan ${stats.completedCount} dari ${stats.total} pelajaran. Lanjutkan momentumnya.`
                : 'Mulai dari pelajaran pertama dan bangun fondasi game development-mu.'
          }</p>
        </div>
        <div class="dash-head-ring">${UI.progressRing(stats.percent, 78, 7)}</div>
      </div>

      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-top"><span class="stat-icon">📈</span> Progres total</div>
          <strong>${stats.percent}%</strong>
          <div class="stat-bar"><span style="width:${stats.percent}%"></span></div>
          <span class="stat-sub">${stats.completedCount} dari ${stats.total} pelajaran</span>
        </div>
        <div class="stat-card">
          <div class="stat-top"><span class="stat-icon">⚡</span> Total XP</div>
          <strong>${stats.xp}</strong>
          <div class="stat-bar"><span style="width:${Math.round((stats.xp / stats.maxXp) * 100)}%"></span></div>
          <span class="stat-sub">dari maksimal ${stats.maxXp} XP</span>
        </div>
        <div class="stat-card">
          <div class="stat-top"><span class="stat-icon">🔥</span> Streak</div>
          <strong>${stats.streak}<span class="stat-unit">hari</span></strong>
          <div class="stat-bar"><span style="width:${Math.min(100, stats.streak * 14)}%"></span></div>
          <span class="stat-sub">${stats.streak > 0 ? 'Jaga ritme belajarnya!' : 'Selesaikan satu pelajaran untuk memulai streak.'}</span>
        </div>
        <div class="stat-card">
          <div class="stat-top"><span class="stat-icon">⌨️</span> Latihan koding</div>
          <strong>${codeDone}<span class="stat-unit">/ ${codeTotal}</span></strong>
          <div class="stat-bar"><span style="width:${Math.round((codeDone / codeTotal) * 100)}%"></span></div>
          <span class="stat-sub">${codeDone} latihan sudah diperiksa</span>
        </div>
      </div>

      ${continueMarkup}

      <div class="dash-grid">
        <section class="modules-section" aria-label="Modul kursus">
          <div class="section-mini-head">
            <h2>Kurikulum</h2>
            <span class="muted">${COURSE.modules.length} modul · ${COURSE.totalLessons} pelajaran</span>
          </div>
          <div class="module-stack">${moduleMarkup}</div>
        </section>

        <aside class="dash-side">
          <div class="side-card certificate-side">
            <span class="side-icon">🏆</span>
            <h3>Sertifikat</h3>
            <p>${
              stats.complete
                ? 'Sertifikatmu sudah siap dicetak dan disimpan sebagai PDF.'
                : `Selesaikan ${remaining} pelajaran lagi untuk membuka sertifikat penyelesaian.`
            }</p>
            <div class="side-progress"><span style="width:${stats.percent}%"></span></div>
            <a class="btn btn-ghost btn-sm" href="#/sertifikat">${
              stats.complete ? 'Buka sertifikat' : 'Lihat progres'
            }</a>
          </div>

          <div class="side-card">
            <h3>Butuh latihan bebas?</h3>
            <p>Buka Playground untuk bereksperimen dengan GDScript tanpa target output.</p>
            <a class="btn btn-ghost btn-sm" href="#/playground">Buka Playground</a>
          </div>

          <div class="side-card side-tips">
            <h3>Tips belajar</h3>
            <ul>
              <li>Kerjakan sedikit, tetapi konsisten setiap hari.</li>
              <li>Ketik ulang contoh—jangan hanya membaca.</li>
              <li>Ubah angka pada latihan dan amati hasilnya.</li>
            </ul>
          </div>

          <button class="reset-link" type="button" data-reset-progress>Reset progres belajar</button>
        </aside>
      </div>
    </main>
    ${UI.footer()}`;

    setPage(html, 'Dashboard Belajar — GodotQuest');

    if (requestedModule) {
      requestAnimationFrame(() => {
        const el = document.getElementById(`module-${requestedModule.id}`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    const resetButton = document.querySelector('[data-reset-progress]');
    if (resetButton) {
      resetButton.addEventListener('click', () => {
        const confirmed = window.confirm(
          'Reset seluruh progres, jawaban, dan kode tersimpan? Tindakan ini tidak bisa dibatalkan.'
        );
        if (!confirmed) return;
        Store.resetProgress();
        UI.toast('Progres belajar berhasil direset.', 'info');
        render();
      });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Lesson                                                             */
  /* ------------------------------------------------------------------ */

  function quizMarkup(lesson, complete) {
    const next = UI.lessonNav(lesson.id).next;
    return `<section class="quiz-card" data-quiz>
      <div class="quiz-head">
        <span class="pill pill-accent">Kuis</span>
        <span class="muted">${lesson.quiz.length} pertanyaan · pilih satu jawaban per pertanyaan</span>
      </div>
      ${lesson.quiz
        .map(
          (question, index) => `<section class="quiz-item" data-question="${index}" data-answer="${question.answer}">
            <h3 class="quiz-q"><span class="quiz-number">${index + 1}</span><span>${UI.escapeHtml(
              question.q
            )}</span></h3>
            <div class="quiz-options">
              ${question.options
                .map(
                  (option, optionIndex) => `<button class="quiz-option" type="button" data-option="${optionIndex}" aria-pressed="false">
                    <span class="option-letter">${String.fromCharCode(65 + optionIndex)}</span>
                    <span class="option-text">${UI.escapeHtml(option)}</span>
                  </button>`
                )
                .join('')}
            </div>
            <p class="quiz-explain" hidden></p>
          </section>`
        )
        .join('')}
      <div class="quiz-footer">
        <button class="btn btn-primary" type="button" data-check-quiz>Periksa Jawaban</button>
        <span class="quiz-result" data-quiz-result role="status"></span>
      </div>
    </section>
    <div class="success-panel quiz-success" data-success-panel ${complete ? '' : 'hidden'}>
      <span class="success-icon">✓</span>
      <div>
        <h3>${complete ? 'Kuis ini sudah selesai' : 'Kuis selesai!'}</h3>
        <p>${complete ? 'Semua jawaban benar. Kamu bisa mengulangnya kapan saja.' : `Semua jawaban benar. +${lesson.xp} XP`}</p>
      </div>
      ${
        next
          ? `<a class="btn btn-primary btn-sm" href="#/lesson/${next.id}">Lanjut <span aria-hidden="true">→</span></a>`
          : `<a class="btn btn-primary btn-sm" href="#/sertifikat">Lihat sertifikat <span aria-hidden="true">→</span></a>`
      }
    </div>`;
  }

  function workbenchMarkup(lesson, complete) {
    const next = UI.lessonNav(lesson.id).next;
    const target = lesson.task.expectedOutput.map(UI.escapeHtml).join('\n');
    return `<aside class="workbench">
      <div class="task-card">
        <div class="task-card-head">
          <span class="pill pill-accent">Latihan</span>
          <span class="task-file">latihan.gd</span>
        </div>
        <p>${lesson.task.instructions}</p>
        <details class="target-output">
          <summary>Lihat target output</summary>
          <pre>${target}</pre>
        </details>
      </div>

      <div class="editor-card">
        <div class="editor-toolbar">
          <div class="file-tab"><span class="file-dot"></span> latihan.gd</div>
          <div class="editor-actions">
            <button class="btn btn-ghost btn-sm" type="button" data-reset-code>Reset</button>
            <button class="btn btn-run btn-sm" type="button" data-run>▶ Jalankan</button>
          </div>
        </div>
        <div data-editor-mount></div>
        <div class="console">
          <div class="console-head">
            <span>Output</span>
            <span class="console-status" data-console-status>Menunggu</span>
          </div>
          <div class="console-body" data-console-body>
            <div class="console-line console-placeholder">Klik “Jalankan” untuk melihat hasil kode.</div>
          </div>
        </div>
        <div class="workbench-actions">
          <button class="btn btn-primary" type="button" data-check>✓ Periksa Jawaban</button>
          <button class="btn btn-ghost" type="button" data-hints>Petunjuk</button>
          <button class="btn btn-ghost" type="button" data-solution>Solusi</button>
        </div>
      </div>

      <div class="panel hint-panel" data-hint-panel hidden>
        <h3>Petunjuk bertahap</h3>
        <ol>${lesson.task.hints.map((hint) => `<li>${hint}</li>`).join('')}</ol>
      </div>

      <div class="panel solution-panel" data-solution-panel hidden>
        <div class="panel-head">
          <h3>Solusi</h3>
          <button class="btn btn-ghost btn-sm" type="button" data-use-solution>Isi editor</button>
        </div>
        <pre><code>${UI.escapeHtml(lesson.task.solution)}</code></pre>
        <p class="panel-note">Coba dulu sendiri, lalu bandingkan pendekatanmu dengan solusi ini.</p>
      </div>

      <div class="success-panel" data-success-panel ${complete ? '' : 'hidden'}>
        <span class="success-icon">✓</span>
        <div>
          <h3>${complete ? 'Latihan ini sudah selesai' : 'Latihan selesai!'}</h3>
          <p>${complete ? 'Kamu tetap bisa mengubah dan menjalankan kodenya lagi.' : `Output kamu sesuai target. +${lesson.xp} XP`}</p>
        </div>
        ${
          next
            ? `<a class="btn btn-primary btn-sm" href="#/lesson/${next.id}">Lanjut <span aria-hidden="true">→</span></a>`
            : `<a class="btn btn-primary btn-sm" href="#/sertifikat">Lihat sertifikat <span aria-hidden="true">→</span></a>`
        }
      </div>
    </aside>`;
  }

  function renderLesson(id) {
    const lesson = findLesson(id);
    if (!lesson) {
      setPage(
        `${UI.header({ active: 'learn' })}
        <main id="main" class="container app-main">
          <div class="notfound">
            <span class="notfound-code">404</span>
            <h1>Pelajaran tidak ditemukan.</h1>
            <p>Pelajaran yang kamu cari tidak ada dalam kurikulum.</p>
            <div class="notfound-actions">
              <a class="btn btn-primary" href="#/learn">Kembali ke dashboard</a>
            </div>
          </div>
        </main>
        ${UI.footer()}`,
        'Pelajaran tidak ditemukan — GodotQuest'
      );
      return;
    }

    const module = findModule(lesson.moduleId);
    const nav = UI.lessonNav(id);
    const complete = Store.isComplete(id);
    const progressPercent = Math.round((lesson.number / COURSE.totalLessons) * 100);
    const isQuiz = lesson.type === 'quiz';

    const headerCta = nav.next
      ? { ctaHref: `#/lesson/${nav.next.id}`, ctaLabel: 'Pelajaran berikutnya' }
      : { ctaHref: '#/sertifikat', ctaLabel: 'Lihat sertifikat' };

    const html = `${UI.header({ active: 'learn', ...headerCta })}
    <main id="main" class="container lesson-shell">
      <div class="lesson-topbar">
        <a class="back-link" href="#/learn">← Kembali ke kurikulum</a>
        <div class="lesson-step">
          <span>Pelajaran ${lesson.number} dari ${COURSE.totalLessons}</span>
          <span class="lesson-step-bar"><span style="width:${progressPercent}%"></span></span>
        </div>
      </div>

      <div class="lesson-head ${isQuiz ? 'is-centered' : ''}">
        <span class="eyebrow" style="color:${module.color}">${module.icon} ${module.title}</span>
        <h1>${lesson.title}</h1>
        <p>${lesson.summary}</p>
        <div class="meta-row">
          <span class="meta-pill">⏱ ${lesson.minutes} menit</span>
          <span class="meta-pill">⚡ +${lesson.xp} XP</span>
          <span class="meta-pill">${isQuiz ? '🧠 Kuis' : '⌨️ Latihan koding'}</span>
          ${lesson.demo ? '<span class="meta-pill">🎮 Demo</span>' : ''}
          ${complete ? '<span class="meta-pill meta-done">✓ Selesai</span>' : ''}
        </div>
      </div>

      <div class="lesson-layout ${isQuiz ? 'is-single' : ''}">
        <article class="theory-card">
          ${
            complete
              ? `<div class="complete-banner"><span>✓</span><div><b>Pelajaran ini sudah selesai.</b> Kamu tetap bisa mengulang materi dan latihannya kapan saja.</div></div>`
              : ''
          }
          <div class="lesson-theory">${lesson.theory}</div>
          ${lesson.demo ? GameDemos.markup(lesson.demo) : ''}
          ${isQuiz ? quizMarkup(lesson, complete) : ''}
          <nav class="lesson-pager">
            ${
              nav.prev
                ? `<a class="pager-link" href="#/lesson/${nav.prev.id}"><span>← Sebelumnya</span><b>${nav.prev.title}</b></a>`
                : '<span></span>'
            }
            ${
              nav.next
                ? `<a class="pager-link pager-next" href="#/lesson/${nav.next.id}"><span>Selanjutnya →</span><b>${nav.next.title}</b></a>`
                : `<a class="pager-link pager-next" href="#/sertifikat"><span>Selesai →</span><b>Lihat sertifikat</b></a>`
            }
          </nav>
        </article>
        ${isQuiz ? '' : workbenchMarkup(lesson, complete)}
      </div>
    </main>
    ${UI.footer()}`;

    setPage(html, `${lesson.title} — GodotQuest`);

    if (isQuiz) {
      bindQuiz(lesson);
    } else {
      bindWorkbench(lesson);
    }

    if (lesson.demo) GameDemos.mountAll(document);
  }

  function bindQuiz(lesson) {
    const quiz = document.querySelector('[data-quiz]');
    if (!quiz) return;

    const items = Array.from(quiz.querySelectorAll('.quiz-item'));
    const selections = new Map();

    quiz.querySelectorAll('.quiz-option').forEach((button) => {
      button.addEventListener('click', () => {
        const item = button.closest('.quiz-item');
        const questionIndex = Number(item.dataset.question);
        selections.set(questionIndex, Number(button.dataset.option));

        item.querySelectorAll('.quiz-option').forEach((option) => {
          const isSelected = option === button;
          option.classList.toggle('is-selected', isSelected);
          option.classList.remove('is-wrong', 'is-correct');
          option.setAttribute('aria-pressed', String(isSelected));
        });

        const explain = item.querySelector('.quiz-explain');
        if (explain) explain.hidden = true;
        const result = quiz.querySelector('[data-quiz-result]');
        if (result) {
          result.textContent = '';
          result.className = 'quiz-result';
        }
      });
    });

    const checkButton = quiz.querySelector('[data-check-quiz]');
    if (!checkButton) return;

    checkButton.addEventListener('click', () => {
      let allCorrect = true;
      let unanswered = false;

      items.forEach((item, questionIndex) => {
        const correct = Number(item.dataset.answer);
        const selected = selections.get(questionIndex);

        if (selected === undefined) unanswered = true;
        if (selected !== correct) allCorrect = false;

        item.querySelectorAll('.quiz-option').forEach((option, optionIndex) => {
          option.classList.remove('is-correct', 'is-wrong');
          if (optionIndex === correct) option.classList.add('is-correct');
          if (selected !== undefined && optionIndex === selected && optionIndex !== correct) {
            option.classList.add('is-wrong');
          }
        });

        const explain = item.querySelector('.quiz-explain');
        explain.textContent = lesson.quiz[questionIndex].explain;
        explain.hidden = false;
      });

      const resultEl = quiz.querySelector('[data-quiz-result]');
      if (allCorrect) {
        const isNew = Store.markComplete(lesson.id);
        resultEl.textContent = 'Semua benar!';
        resultEl.className = 'quiz-result is-ok';

        const panel = document.querySelector('[data-success-panel]');
        if (panel) {
          panel.hidden = false;
          panel.classList.add('is-pop');
          panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        UI.syncHeaderStats();
        if (isNew) {
          UI.confetti();
          UI.toast(`Kuis selesai! +${lesson.xp} XP`);
        } else {
          UI.toast('Semua jawaban benar.');
        }
      } else {
        resultEl.textContent = unanswered
          ? 'Pilih jawaban untuk semua pertanyaan dulu.'
          : 'Masih ada jawaban yang belum tepat—baca penjelasannya lalu coba lagi.';
        resultEl.className = 'quiz-result is-error';
        UI.toast(
          unanswered ? 'Masih ada pertanyaan yang kosong.' : 'Belum semua benar. Pelajari penjelasannya, lalu coba lagi.',
          'error'
        );
      }
    });
  }

  function bindWorkbench(lesson) {
    const mount = document.querySelector('[data-editor-mount]');
    if (!mount) return;

    const consoleBody = document.querySelector('[data-console-body]');
    const statusEl = document.querySelector('[data-console-status]');
    const successPanel = document.querySelector('[data-success-panel]');
    const hintPanel = document.querySelector('[data-hint-panel]');
    const solutionPanel = document.querySelector('[data-solution-panel]');
    const checkButton = document.querySelector('[data-check]');
    const code = Store.getCode(lesson.id);
    let saveTimer = null;

    function setStatus(text, tone) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = `console-status ${tone ? `is-${tone}` : ''}`;
    }

    function appendLine(text, className) {
      const line = document.createElement('div');
      line.className = className || 'console-line';
      line.textContent = text;
      consoleBody.appendChild(line);
    }

    function paintResult(result, options = {}) {
      consoleBody.innerHTML = '';
      if (result.output && result.output.length) {
        result.output.forEach((line) => appendLine(line || ' ', 'console-line'));
      } else if (!result.error) {
        appendLine('(tidak ada output)', 'console-line console-placeholder');
      }

      if (result.error) {
        const suffix = result.line ? ` (baris ${result.line})` : '';
        appendLine(`✖ ${result.error}${suffix}`, 'console-line console-error');
      }

      if (options.note) appendLine(options.note, 'console-line console-note');
    }

    function execute() {
      Store.setCode(lesson.id, editor.getValue());
      const result = GDScriptEngine.run(editor.getValue());
      paintResult(result);
      if (result.error) {
        setStatus('Error', 'error');
      } else {
        setStatus('Berhasil dijalankan', 'ok');
      }
      return result;
    }

    const editor = CodeEditor.create(mount, {
      value: code || lesson.task.starter,
      minHeight: 280,
      onRun: () => execute(),
      onChange: (value) => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => Store.setCode(lesson.id, value), 300);
      }
    });

    const runButton = document.querySelector('[data-run]');
    if (runButton) {
      runButton.addEventListener('click', () => {
        execute();
      });
    }

    if (checkButton) {
      checkButton.addEventListener('click', () => {
        const result = execute();
        if (result.error) {
          UI.toast('Perbaiki error-nya dulu, lalu periksa lagi.', 'error');
          return;
        }

        if (!UI.sameOutput(result.output, lesson.task.expectedOutput)) {
          setStatus('Belum sesuai', 'error');
          paintResult(result, {
            note: '— Output belum sesuai target. Buka “Lihat target output” untuk membandingkan.'
          });
          UI.toast('Output belum sesuai target. Coba periksa lagi.', 'error');
          return;
        }

        setStatus('Sesuai target ✓', 'success');
        Store.setCode(lesson.id, editor.getValue());
        const isNew = Store.markComplete(lesson.id);

        if (successPanel) {
          successPanel.hidden = false;
          successPanel.classList.add('is-pop');
          successPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }

        UI.syncHeaderStats();
        if (isNew) {
          UI.confetti();
          UI.toast(`Latihan selesai! +${lesson.xp} XP`);
        } else {
          UI.toast('Output sudah sesuai target.');
        }
      });
    }

    const resetButton = document.querySelector('[data-reset-code]');
    if (resetButton) {
      resetButton.addEventListener('click', () => {
        const confirmed = window.confirm('Kembalikan editor ke kode awal? Kode yang kamu tulis akan hilang.');
        if (!confirmed) return;
        editor.setValue(lesson.task.starter);
        Store.setCode(lesson.id, lesson.task.starter);
        consoleBody.innerHTML =
          '<div class="console-line console-placeholder">Klik “Jalankan” untuk melihat hasil kode.</div>';
        setStatus('Menunggu', 'idle');
      });
    }

    const hintsButton = document.querySelector('[data-hints]');
    if (hintsButton && hintPanel) {
      hintsButton.addEventListener('click', () => {
        hintPanel.hidden = !hintPanel.hidden;
        if (!hintPanel.hidden) hintPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    const solutionButton = document.querySelector('[data-solution]');
    if (solutionButton && solutionPanel) {
      solutionButton.addEventListener('click', () => {
        solutionPanel.hidden = !solutionPanel.hidden;
        if (!solutionPanel.hidden) solutionPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }

    const useSolutionButton = document.querySelector('[data-use-solution]');
    if (useSolutionButton) {
      useSolutionButton.addEventListener('click', () => {
        editor.setValue(lesson.task.solution);
        Store.setCode(lesson.id, lesson.task.solution);
        solutionPanel.hidden = true;
        setStatus('Menunggu', 'idle');
        UI.toast('Solusi dimasukkan ke editor. Jalankan dan periksa.');
      });
    }

  }

  /* ------------------------------------------------------------------ */
  /* Playground                                                         */
  /* ------------------------------------------------------------------ */

  function loadPlaygroundCode() {
    try {
      return localStorage.getItem(PLAYGROUND_KEY);
    } catch (error) {
      return null;
    }
  }

  function savePlaygroundCode(code) {
    try {
      localStorage.setItem(PLAYGROUND_KEY, code);
    } catch (error) {
      /* abaikan */
    }
  }

  function playgroundTabs(active) {
    return `<div class="playground-tabs" role="tablist" aria-label="Mode playground">
      <a class="playground-tab ${active === 'simulator' ? 'is-active' : ''}" role="tab" aria-selected="${
        active === 'simulator'
      }" href="#/playground">Simulator</a>
      <a class="playground-tab ${active === 'godot' ? 'is-active' : ''}" role="tab" aria-selected="${
        active === 'godot'
      }" href="#/playground/godot">Godot Web <span class="tab-badge">WASM</span></a>
    </div>`;
  }

  function loadGodotCode() {
    try {
      return localStorage.getItem(GODOT_PLAYGROUND_KEY);
    } catch (error) {
      return null;
    }
  }

  function saveGodotCode(code) {
    try {
      localStorage.setItem(GODOT_PLAYGROUND_KEY, code);
    } catch (error) {
      /* abaikan */
    }
  }

  function renderPlayground() {
    const saved = loadPlaygroundCode();
    const defaultSample = PLAYGROUND_SAMPLES[0];
    const initialCode = saved && saved.trim() ? saved : defaultSample.code;

    const html = `${UI.header({ active: 'playground' })}
    <main id="main" class="container app-main playground-page">
      <div class="playground-head">
        <span class="eyebrow">Playground</span>
        <h1>Ruang eksperimen GDScript.</h1>
        <p>Uji ide, ubah angka, dan lihat outputnya dengan simulator ringan. Untuk engine Godot asli, buka tab <b>Godot Web</b>.</p>
      </div>
      ${playgroundTabs('simulator')}

      <div class="playground-grid">
        <div class="playground-main">
          <div class="editor-card">
            <div class="editor-toolbar">
              <label class="sample-select">
                <span>Contoh</span>
                <select data-sample-select aria-label="Pilih contoh kode">
                  ${PLAYGROUND_SAMPLES.map(
                    (sample) => `<option value="${sample.id}">${sample.label}</option>`
                  ).join('')}
                </select>
              </label>
              <div class="editor-actions">
                <button class="btn btn-ghost btn-sm" type="button" data-reset-playground>Reset</button>
                <button class="btn btn-run btn-sm" type="button" data-run-playground>▶ Jalankan</button>
              </div>
            </div>
            <div data-playground-editor></div>
            <div class="console">
              <div class="console-head">
                <span>Output</span>
                <span class="console-status" data-playground-status>Menunggu</span>
              </div>
              <div class="console-body" data-playground-console>
                <div class="console-line console-placeholder">Tulis kode, lalu klik “Jalankan”.</div>
              </div>
            </div>
          </div>
          <p class="playground-note">Tekan <kbd>Ctrl</kbd> + <kbd>Enter</kbd> di editor untuk menjalankan kode.</p>
        </div>

        <aside class="playground-side">
          <div class="side-card">
            <h3>Coba contoh lain</h3>
            <p>Klik contoh untuk memuatnya ke editor, lalu ubah sesukamu.</p>
            <div class="sample-list">
              ${PLAYGROUND_SAMPLES.map(
                (sample) =>
                  `<button class="sample-chip" type="button" data-sample="${sample.id}">${sample.label}</button>`
              ).join('')}
            </div>
          </div>
          <div class="side-card">
            <h3>Yang didukung</h3>
            <ul class="supported-list">
              <li>Variabel &amp; tipe data</li>
              <li><code>if</code>, <code>elif</code>, <code>else</code></li>
              <li><code>for</code>, <code>while</code>, <code>break</code></li>
              <li>Fungsi &amp; <code>return</code></li>
              <li>Array &amp; dictionary</li>
              <li><code>print()</code>, <code>range()</code>, <code>str()</code></li>
            </ul>
            <p class="muted small">Node, scene, signal, dan fitur engine Godot tidak berjalan di simulator ini.</p>
          </div>
        </aside>
      </div>
    </main>
    ${UI.footer()}`;

    setPage(html, 'Playground GDScript — GodotQuest');

    const mount = document.querySelector('[data-playground-editor]');
    const consoleBody = document.querySelector('[data-playground-console]');
    const statusEl = document.querySelector('[data-playground-status]');
    const sampleSelect = document.querySelector('[data-sample-select]');
    let saveTimer = null;

    function setStatus(text, tone) {
      statusEl.textContent = text;
      statusEl.className = `console-status ${tone ? `is-${tone}` : ''}`;
    }

    function paint(result) {
      consoleBody.innerHTML = '';
      if (result.output && result.output.length) {
        result.output.forEach((line) => {
          const el = document.createElement('div');
          el.className = 'console-line';
          el.textContent = line || ' ';
          consoleBody.appendChild(el);
        });
      } else if (!result.error) {
        const el = document.createElement('div');
        el.className = 'console-line console-placeholder';
        el.textContent = '(tidak ada output)';
        consoleBody.appendChild(el);
      }
      if (result.error) {
        const el = document.createElement('div');
        el.className = 'console-line console-error';
        el.textContent = `✖ ${result.error}${result.line ? ` (baris ${result.line})` : ''}`;
        consoleBody.appendChild(el);
      }
    }

    function runCode() {
      const value = editor.getValue();
      savePlaygroundCode(value);
      const result = GDScriptEngine.run(value);
      paint(result);
      setStatus(result.error ? 'Error' : 'Berhasil dijalankan', result.error ? 'error' : 'ok');
    }

    const editor = CodeEditor.create(mount, {
      value: initialCode,
      minHeight: 380,
      onRun: runCode,
      onChange: (value) => {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => savePlaygroundCode(value), 300);
      }
    });

    document.querySelector('[data-run-playground]').addEventListener('click', runCode);

    document.querySelector('[data-reset-playground]').addEventListener('click', () => {
      editor.setValue(defaultSample.code);
      savePlaygroundCode(defaultSample.code);
      if (sampleSelect) sampleSelect.value = defaultSample.id;
      consoleBody.innerHTML =
        '<div class="console-line console-placeholder">Tulis kode, lalu klik “Jalankan”.</div>';
      setStatus('Menunggu', 'idle');
      UI.toast('Playground direset ke contoh awal.', 'info');
    });

    if (sampleSelect) {
      sampleSelect.addEventListener('change', () => {
        const sample = PLAYGROUND_SAMPLES.find((item) => item.id === sampleSelect.value);
        if (!sample) return;
        editor.setValue(sample.code);
        savePlaygroundCode(sample.code);
        consoleBody.innerHTML =
          '<div class="console-line console-placeholder">Klik “Jalankan” untuk melihat output contoh.</div>';
        setStatus('Menunggu', 'idle');
      });
    }

    document.querySelectorAll('[data-sample]').forEach((button) => {
      button.addEventListener('click', () => {
        const sample = PLAYGROUND_SAMPLES.find((item) => item.id === button.dataset.sample);
        if (!sample) return;
        editor.setValue(sample.code);
        savePlaygroundCode(sample.code);
        if (sampleSelect) sampleSelect.value = sample.id;
        consoleBody.innerHTML =
          '<div class="console-line console-placeholder">Klik “Jalankan” untuk melihat output contoh.</div>';
        setStatus('Menunggu', 'idle');
      });
    });
  }

  function renderGodotPlayground() {
    const saved = loadGodotCode();
    const initialCode = saved && saved.trim() ? saved : GODOT_STARTER;

    const html = `${UI.header({ active: 'playground' })}
    <main id="main" class="container app-main playground-page godot-playground-page">
      <div class="playground-head">
        <span class="eyebrow">Playground · Godot Web</span>
        <h1>Jalankan Godot asli di browser.</h1>
        <p>Godot 4.7 WebAssembly, bukan simulator. Tulis GDScript, klik Jalankan, dan lihat game loop serta output <code>print()</code> dari engine asli.</p>
      </div>
      ${playgroundTabs('godot')}

      <div class="godot-grid">
        <section class="editor-card godot-editor-card">
          <div class="editor-toolbar">
            <div class="file-tab"><span class="file-dot"></span> runtime.gd</div>
            <div class="editor-actions">
              <button class="btn btn-ghost btn-sm" type="button" data-godot-reset-code>Reset kode</button>
              <button class="btn btn-run btn-sm" type="button" data-godot-run>▶ Jalankan</button>
            </div>
          </div>
          <div data-godot-editor></div>
          <div class="console godot-console">
            <div class="console-head">
              <span>Console</span>
              <span class="console-status is-idle" data-godot-status>Belum dimuat</span>
            </div>
            <div class="console-body" data-godot-console>
              <div class="console-line console-placeholder">Klik “Jalankan” untuk memuat Godot WebAssembly dan menjalankan script.</div>
            </div>
          </div>
          <div class="workbench-actions godot-actions">
            <button class="btn btn-ghost" type="button" data-godot-stop>Stop runtime</button>
            <span class="muted small">Runtime dimuat sesuai permintaan, ±38 MB.</span>
          </div>
        </section>

        <aside class="godot-side">
          <div class="godot-frame-card">
            <div class="godot-frame-head">
              <span><span class="status-dot" aria-hidden="true"></span> Godot viewport</span>
              <div class="godot-frame-actions">
                <span class="godot-runtime-badge">Godot 4.7 · WASM</span>
                <button
                  type="button"
                  class="godot-fullscreen-btn"
                  data-godot-fullscreen
                  aria-pressed="false"
                  title="Tampilkan Godot viewport fullscreen"
                >⛶ Fullscreen</button>
              </div>
            </div>
            <div class="godot-frame-wrap" data-godot-frame-wrap>
              <div class="godot-placeholder" data-godot-placeholder>
                <span class="godot-placeholder-icon" aria-hidden="true">⚙</span>
                <strong>Runtime belum dimuat</strong>
                <p>Unduhan awal sekitar 38 MB. Setelah aktif, jalankan kode baru tanpa memuat ulang seluruh engine.</p>
                <button class="btn btn-primary btn-sm" type="button" data-godot-load>Muat Godot Runtime</button>
              </div>
            </div>
          </div>

          <div class="side-card godot-note">
            <h3>Catatan PoC</h3>
            <ul>
              <li>Engine Godot 4.7 asli berjalan sebagai WebAssembly di browser.</li>
              <li>Script harus <code>extends Node2D</code>.</li>
              <li>Output <code>print()</code> dan error tampil di console.</li>
              <li>Runtime berjalan di origin terpisah, terisolasi dari localStorage dan DOM aplikasi.</li>
              <li>Gunakan <b>Stop runtime</b> jika kode macet, misalnya loop tak berujung.</li>
            </ul>
          </div>
          <p class="playground-note">Tekan <kbd>Ctrl</kbd> + <kbd>Enter</kbd> di editor untuk menjalankan. Runtime membutuhkan HTTP server, bukan <code>file://</code>.</p>
        </aside>
      </div>
    </main>
    ${UI.footer()}`;

    setPage(html, 'Godot Web Playground — GodotQuest');

    const mount = document.querySelector('[data-godot-editor]');
    const frameCard = document.querySelector('.godot-frame-card');
    const frameWrap = document.querySelector('[data-godot-frame-wrap]');
    const placeholder = document.querySelector('[data-godot-placeholder]');
    const consoleBody = document.querySelector('[data-godot-console]');
    const statusEl = document.querySelector('[data-godot-status]');
    const loadButton = document.querySelector('[data-godot-load]');
    const runButton = document.querySelector('[data-godot-run]');
    const stopButton = document.querySelector('[data-godot-stop]');
    const resetCodeButton = document.querySelector('[data-godot-reset-code]');
    const fullscreenButton = document.querySelector('[data-godot-fullscreen]');

    let iframe = null;
    let ready = false;
    let loading = false;
    let pendingCode = null;
    let loadTimer = 0;
    let saveTimer = 0;
    let pseudoFullscreen = false;

    function setStatus(text, tone = 'idle') {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = `console-status ${tone === 'idle' ? 'is-idle' : `is-${tone}`}`;
    }

    function clearConsole() {
      if (consoleBody) consoleBody.innerHTML = '';
    }

    function appendLine(text, className = 'console-line') {
      if (!consoleBody) return;
      const placeholderLine = consoleBody.querySelector('.console-placeholder');
      if (placeholderLine) placeholderLine.remove();
      const line = document.createElement('div');
      line.className = className;
      line.textContent = text || ' ';
      consoleBody.appendChild(line);
      while (consoleBody.children.length > 180) {
        consoleBody.firstElementChild.remove();
      }
      consoleBody.scrollTop = consoleBody.scrollHeight;
    }

    function showRuntimeMessage() {
      setStatus('Memuat ±38 MB...', 'ok');
      appendLine('Memuat Godot WebAssembly. Unduhan pertama bisa beberapa detik.', 'console-note');
    }

    function createRuntime() {
      if (iframe || loading) return;
      if (window.location.protocol === 'file:') {
        setStatus('Butuh HTTP server', 'error');
        appendLine('Godot runtime tidak bisa dimuat dari file://. Jalankan lewat server statis.', 'console-error');
        return;
      }
      if (!GODOT_RUNTIME_ORIGIN || !GODOT_RUNTIME_HOST) {
        setStatus('Runtime belum dikonfigurasi', 'error');
        appendLine(
          'Konfigurasi runtime tidak valid. Isi content (dev) dan data-production (production) pada <meta name="godot-runtime-origin"> dengan origin terpisah.',
          'console-error'
        );
        return;
      }

      loading = true;
      ready = false;
      if (placeholder) placeholder.hidden = true;
      iframe = document.createElement('iframe');
      iframe.className = 'godot-frame';
      iframe.title = 'Godot Web runtime';
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      iframe.setAttribute('referrerpolicy', 'origin');
      iframe.setAttribute('allow', 'autoplay');
      iframe.src = GODOT_RUNTIME_HOST;
      frameWrap.appendChild(iframe);
      showRuntimeMessage();

      loadTimer = window.setTimeout(() => {
        if (ready) return;
        loading = false;
        setStatus('Runtime timeout', 'error');
        appendLine(
          `Runtime tidak merespons di ${GODOT_RUNTIME_ORIGIN}. Pastikan godot-runner/host.html dan build/ tersedia di origin tersebut dan server mengirim .wasm sebagai application/wasm.`,
          'console-error'
        );
      }, 90000);
    }

    function sendCode(code) {
      if (!iframe) {
        pendingCode = code;
        clearConsole();
        createRuntime();
        return;
      }
      if (!ready) {
        pendingCode = code;
        setStatus('Menunggu runtime...', 'ok');
        return;
      }

      pendingCode = null;
      clearConsole();
      setStatus('Menjalankan...', 'ok');
      appendLine('▶ Menjalankan script...', 'console-note');
      try {
        iframe.contentWindow.postMessage(
          { type: 'lgo-run', code },
          GODOT_RUNTIME_ORIGIN
        );
      } catch (error) {
        setStatus('Bridge error', 'error');
        appendLine(`✖ Gagal mengirim kode ke runtime: ${error.message}`, 'console-error');
      }
    }

    function runCode() {
      const code = editor.getValue();
      if (!code.trim()) {
        UI.toast('Tulis GDScript terlebih dahulu.', 'error');
        return;
      }
      saveGodotCode(code);
      if (iframe) {
        sendCode(code);
      } else {
        pendingCode = code;
        clearConsole();
        createRuntime();
      }
    }

    function stopRuntime() {
      window.clearTimeout(loadTimer);
      loadTimer = 0;
      if (iframe) {
        iframe.remove();
        iframe = null;
      }
      ready = false;
      loading = false;
      pendingCode = null;
      if (placeholder) placeholder.hidden = false;
      setStatus('Dihentikan', 'idle');
      appendLine('Runtime dihentikan. Klik Jalankan untuk memuat ulang.', 'console-note');
    }

    function onMessage(event) {
      if (!iframe || event.source !== iframe.contentWindow) return;
      if (event.origin !== GODOT_RUNTIME_ORIGIN) return;
      let data = event.data;
      if (typeof data === 'string') {
        try {
          data = JSON.parse(data);
        } catch (error) {
          return;
        }
      }
      if (!data || data.sender !== 'lgo-godot') return;

      if (data.type === 'ready') {
        ready = true;
        loading = false;
        window.clearTimeout(loadTimer);
        loadTimer = 0;
        setStatus('Siap', 'ok');
        appendLine(`Godot ${data.version || ''} siap.`, 'console-note');
        if (pendingCode !== null) {
          const code = pendingCode;
          pendingCode = null;
          sendCode(code);
        }
      } else if (data.type === 'running') {
        setStatus('Menjalankan...', 'ok');
      } else if (data.type === 'ran') {
        setStatus('Berjalan', 'success');
      } else if (data.type === 'output') {
        const text = String(data.text || '').replace(/\n$/, '');
        if (text) {
          text.split('\n').forEach((line) => appendLine(line, data.error ? 'console-error' : 'console-line'));
        }
      } else if (data.type === 'error') {
        setStatus('Error', 'error');
        appendLine(`✖ ${data.message || 'Terjadi error di Godot.'}`, 'console-error');
      }
    }

    const editor = CodeEditor.create(mount, {
      value: initialCode,
      minHeight: 300,
      onRun: runCode,
      onChange: (value) => {
        window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(() => saveGodotCode(value), 300);
      }
    });

    if (loadButton) {
      loadButton.addEventListener('click', () => {
        if (!iframe) {
          clearConsole();
          createRuntime();
        }
      });
    }

    if (runButton) runButton.addEventListener('click', runCode);

    if (stopButton) {
      stopButton.addEventListener('click', stopRuntime);
    }

    if (resetCodeButton) {
      resetCodeButton.addEventListener('click', () => {
        editor.setValue(GODOT_STARTER);
        saveGodotCode(GODOT_STARTER);
        UI.toast('Kode dikembalikan ke contoh awal.', 'info');
      });
    }

    function updateFullscreenButton() {
      if (!fullscreenButton || !frameCard) return;
      const active = document.fullscreenElement === frameCard || pseudoFullscreen;
      fullscreenButton.textContent = active ? '✕ Keluar' : '⛶ Fullscreen';
      fullscreenButton.setAttribute('aria-pressed', String(active));
      fullscreenButton.title = active
        ? 'Keluar dari fullscreen'
        : 'Tampilkan Godot viewport fullscreen';
    }

    function enterPseudoFullscreen() {
      if (!frameCard) return;
      pseudoFullscreen = true;
      frameCard.classList.add('is-pseudo-fullscreen');
      document.documentElement.classList.add('godot-pseudo-fullscreen');
      document.body.classList.add('godot-pseudo-fullscreen');
      updateFullscreenButton();
    }

    function exitPseudoFullscreen() {
      pseudoFullscreen = false;
      if (frameCard) frameCard.classList.remove('is-pseudo-fullscreen');
      document.documentElement.classList.remove('godot-pseudo-fullscreen');
      document.body.classList.remove('godot-pseudo-fullscreen');
      updateFullscreenButton();
    }

    async function toggleFullscreen() {
      if (!frameCard) return;

      if (document.fullscreenElement === frameCard) {
        await document.exitFullscreen().catch(() => {});
        updateFullscreenButton();
        return;
      }

      if (pseudoFullscreen) {
        exitPseudoFullscreen();
        return;
      }

      if (typeof frameCard.requestFullscreen === 'function') {
        try {
          await frameCard.requestFullscreen();
          updateFullscreenButton();
          return;
        } catch (error) {
          /* Fallback ke mode fixed viewport. */
        }
      }

      enterPseudoFullscreen();
      UI.toast('Fullscreen browser tidak tersedia; memakai mode layar penuh.', 'info');
    }

    function onFullscreenChange() {
      if (document.fullscreenElement === frameCard && pseudoFullscreen) {
        exitPseudoFullscreen();
      }
      updateFullscreenButton();
    }

    function onFullscreenKeydown(event) {
      if (pseudoFullscreen && event.key === 'Escape') {
        event.preventDefault();
        exitPseudoFullscreen();
      }
    }

    if (fullscreenButton) {
      if (frameCard && typeof frameCard.requestFullscreen !== 'function') {
        fullscreenButton.addEventListener('click', () => {
          enterPseudoFullscreen();
          UI.toast('Fullscreen browser tidak tersedia; memakai mode layar penuh.', 'info');
        });
      } else {
        fullscreenButton.addEventListener('click', toggleFullscreen);
      }
    }
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('keydown', onFullscreenKeydown);
    updateFullscreenButton();

    window.addEventListener('message', onMessage);
    activeGodotCleanup = () => {
      window.removeEventListener('message', onMessage);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      document.removeEventListener('keydown', onFullscreenKeydown);
      window.clearTimeout(loadTimer);
      window.clearTimeout(saveTimer);
      if (pseudoFullscreen) exitPseudoFullscreen();
      if (document.fullscreenElement === frameCard) {
        document.exitFullscreen().catch(() => {});
      }
      if (iframe) {
        iframe.remove();
        iframe = null;
      }
      ready = false;
      loading = false;
      pendingCode = null;
    };
  }

  /* ------------------------------------------------------------------ */
  /* Sertifikat                                                         */
  /* ------------------------------------------------------------------ */

  function renderCertificate() {
    const stats = Store.stats();
    const next = Store.nextLesson();
    const remaining = stats.total - stats.completedCount;

    if (!stats.complete) {
      const html = `${UI.header({ active: 'sertifikat' })}
      <main id="main" class="container app-main">
        <div class="cert-locked">
          <span class="cert-lock-icon" aria-hidden="true">🔒</span>
          <span class="eyebrow">Sertifikat</span>
          <h1>Sertifikatmu menunggu.</h1>
          <p>Selesaikan seluruh ${stats.total} pelajaran untuk membuka sertifikat penyelesaian. Saat ini kamu sudah menyelesaikan ${stats.completedCount} pelajaran.</p>
          <div class="cert-progress"><span style="width:${stats.percent}%"></span></div>
          <p class="muted">${stats.percent}% selesai · ${remaining} pelajaran tersisa</p>
          <div class="cert-locked-actions">
            ${
              next
                ? `<a class="btn btn-primary" href="#/lesson/${next.id}">Lanjut belajar <span aria-hidden="true">→</span></a>`
                : ''
            }
            <a class="btn btn-ghost" href="#/learn">Kembali ke dashboard</a>
          </div>
        </div>
      </main>
      ${UI.footer()}`;
      setPage(html, 'Sertifikat Belajar — GodotQuest');
      return;
    }

    const name = Store.getName();
    const displayName = name || 'Nama Kamu';
    const completionDates = Object.values(Store.getState().completed)
      .map((value) => new Date(value))
      .filter((date) => !Number.isNaN(date.getTime()));
    const lastDate = completionDates.length
      ? new Date(Math.max(...completionDates.map((date) => date.getTime())))
      : new Date();
    const certificateId = `GQ-${lastDate.getFullYear()}-${String(stats.completedCount).padStart(4, '0')}`;
    const codeCount = ALL_LESSONS.filter((lesson) => lesson.type === 'code').length;
    const quizCount = ALL_LESSONS.filter((lesson) => lesson.type === 'quiz').length;

    const html = `${UI.header({
      active: 'sertifikat',
      ctaHref: '#/learn',
      ctaLabel: 'Kembali belajar'
    })}
    <main id="main" class="container app-main certificate-page">
      <div class="cert-head">
        <span class="eyebrow">Sertifikat</span>
        <h1>Kerja bagus. Ini buktinya.</h1>
        <p>Masukkan namamu, lalu cetak atau simpan sebagai PDF lewat dialog print browser.</p>
      </div>

      <div class="cert-tools">
        <label class="cert-name-field">
          <span>Nama di sertifikat</span>
          <input type="text" maxlength="60" placeholder="Nama lengkap kamu" value="${UI.escapeHtml(
            name
          )}" data-cert-name>
        </label>
        <button class="btn btn-primary" type="button" data-print-cert>🖨 Cetak / Simpan PDF</button>
      </div>

      <div class="certificate" data-certificate>
        <div class="cert-inner">
          <div class="cert-top">
            <span class="cert-brand">${UI.logoMark()}<span>GodotQuest</span></span>
            <span class="cert-id">No. ${certificateId}</span>
          </div>

          <div class="cert-body">
            <p class="cert-kicker">Sertifikat Penyelesaian</p>
            <h2 class="cert-title">Belajar Godot dari Nol</h2>
            <p class="cert-given">Diberikan kepada</p>
            <p class="cert-name" data-cert-display>${UI.escapeHtml(displayName)}</p>
            <p class="cert-desc">atas keberhasilan menyelesaikan seluruh ${stats.total} pelajaran, ${codeCount} latihan koding, dan ${quizCount} kuis interaktif dalam kursus GodotQuest.</p>
            <div class="cert-stats">
              <div><b>${stats.total}</b><span>Pelajaran</span></div>
              <div><b>${stats.xp}</b><span>Total XP</span></div>
              <div><b>${stats.percent}%</b><span>Penyelesaian</span></div>
            </div>
          </div>

          <div class="cert-foot">
            <div class="cert-sign">
              <span class="sign-line"></span>
              <b>Tim GodotQuest</b>
              <span>Kurikulum &amp; Materi</span>
            </div>
            <div class="cert-seal" aria-hidden="true"><span>🏆</span><small>GODOT<br>QUEST</small></div>
            <div class="cert-sign">
              <span class="sign-line"></span>
              <b>${UI.dateID(lastDate)}</b>
              <span>Tanggal penyelesaian</span>
            </div>
          </div>
        </div>
      </div>

      <p class="cert-note">Progres tersimpan di browser ini. Sertifikat ini bukan kredensial resmi dari Godot Foundation.</p>
      <div class="cert-actions">
        <a class="btn btn-ghost" href="#/learn">Kembali ke dashboard</a>
        <a class="btn btn-ghost" href="#/playground">Buka Playground</a>
      </div>
    </main>
    ${UI.footer()}`;

    setPage(html, 'Sertifikat Penyelesaian — GodotQuest');

    const input = document.querySelector('[data-cert-name]');
    const display = document.querySelector('[data-cert-display]');
    const printButton = document.querySelector('[data-print-cert]');

    if (input && display) {
      input.addEventListener('input', () => {
        const value = input.value.trim();
        Store.setName(value);
        display.textContent = value || 'Nama Kamu';
      });
    }

    if (printButton) {
      printButton.addEventListener('click', () => {
        window.print();
      });
    }
  }

  /* ------------------------------------------------------------------ */

  const skipLink = document.querySelector('.skip-link');
  if (skipLink) {
    skipLink.addEventListener('click', (event) => {
      const main = document.querySelector('#main');
      if (!main) return;
      event.preventDefault();
      main.setAttribute('tabindex', '-1');
      main.focus({ preventScroll: true });
      main.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  /* Section links di landing: scroll mulus tanpa render ulang. */
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#/?s="]');
    if (!link) return;
    const section = new URL(link.getAttribute('href'), location.href).searchParams.get('s');
    if (!section) return;

    const { path } = parseRoute();
    if (path === '/') {
      event.preventDefault();
      history.replaceState(null, '', link.getAttribute('href'));
      UI.scrollToSection(section);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }
  window.addEventListener('hashchange', render);
})();
