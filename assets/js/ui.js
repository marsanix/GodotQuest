/* Shared UI: state, header, footer, toast, ikon, dan helper. */
const STORAGE_KEY = 'godotquest_state_v1';

const Store = (() => {
  const defaults = () => ({
    completed: {},
    code: {},
    profile: { name: '' },
    streak: { count: 0, last: null },
    lastLesson: null
  });

  const LEGACY_LESSON_IDS = new Set(['proyek-koin']);

  function isKnownLessonId(id) {
    return typeof id === 'string' && Boolean(findLesson(id) || LEGACY_LESSON_IDS.has(id));
  }

  function sanitizeName(value) {
    if (typeof value !== 'string') return '';
    return value.replace(/[\u0000-\u001f\u007f]/g, '').slice(0, 60);
  }

  function sanitizeState(parsed) {
    const next = defaults();
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return next;

    const completed = parsed.completed;
    if (completed && typeof completed === 'object' && !Array.isArray(completed)) {
      let seen = 0;
      for (const [id, value] of Object.entries(completed)) {
        seen += 1;
        if (seen > 5000) break;
        if (isKnownLessonId(id) && typeof value === 'string' && value.length <= 64) {
          next.completed[id] = value;
        }
      }
    }

    const code = parsed.code;
    if (code && typeof code === 'object' && !Array.isArray(code)) {
      let seen = 0;
      for (const [id, value] of Object.entries(code)) {
        seen += 1;
        if (seen > 5000) break;
        if (isKnownLessonId(id) && typeof value === 'string') {
          next.code[id] = value.slice(0, 200000);
        }
      }
    }

    const profile = parsed.profile;
    if (profile && typeof profile === 'object' && !Array.isArray(profile)) {
      next.profile.name = sanitizeName(profile.name);
    }

    const streak = parsed.streak;
    if (streak && typeof streak === 'object' && !Array.isArray(streak)) {
      if (Number.isFinite(streak.count)) {
        next.streak.count = Math.max(0, Math.min(100000, Math.trunc(streak.count)));
      }
      if (typeof streak.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(streak.last)) {
        next.streak.last = streak.last;
      }
    }

    if (isKnownLessonId(parsed.lastLesson)) {
      next.lastLesson = parsed.lastLesson;
    }

    return next;
  }

  let state = defaults();
  let storageOk = true;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = sanitizeState(JSON.parse(raw));
    }
  } catch (error) {
    storageOk = false;
  }

  /* Migrasi ID pelajaran lama setelah rebranding Coin Collector → Pendar Rimba. */
  let migrated = false;
  if (state.completed['proyek-koin']) {
    if (!state.completed['proyek-pendar']) {
      state.completed['proyek-pendar'] = state.completed['proyek-koin'];
    }
    delete state.completed['proyek-koin'];
    migrated = true;
  }
  if (state.code['proyek-koin']) {
    if (!state.code['proyek-pendar']) {
      state.code['proyek-pendar'] = state.code['proyek-koin'];
    }
    delete state.code['proyek-koin'];
    migrated = true;
  }
  if (state.lastLesson === 'proyek-koin') {
    state.lastLesson = 'proyek-pendar';
    migrated = true;
  }

  function save() {
    if (!storageOk) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      storageOk = false;
    }
  }

  function dateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function dayDiff(fromKey, toKey) {
    const [fy, fm, fd] = fromKey.split('-').map(Number);
    const [ty, tm, td] = toKey.split('-').map(Number);
    const from = new Date(fy, fm - 1, fd, 12);
    const to = new Date(ty, tm - 1, td, 12);
    return Math.round((to - from) / 86400000);
  }

  function getState() {
    return state;
  }

  function isComplete(id) {
    return Boolean(state.completed[id]);
  }

  function markComplete(id) {
    if (state.completed[id]) return false;
    const lesson = findLesson(id);
    if (!lesson) return false;

    state.completed[id] = new Date().toISOString();
    state.lastLesson = id;

    const today = dateKey();
    const last = state.streak.last;
    if (last === today) {
      state.streak.count = Math.max(1, state.streak.count);
    } else if (last && dayDiff(last, today) === 1) {
      state.streak.count += 1;
    } else {
      state.streak.count = 1;
    }
    state.streak.last = today;
    save();
    return true;
  }

  function getCode(id) {
    return typeof state.code[id] === 'string' ? state.code[id] : null;
  }

  function setCode(id, code) {
    if (!isKnownLessonId(id)) return;
    state.code[id] = String(code).slice(0, 200000);
    state.lastLesson = id;
    save();
  }

  function getName() {
    return state.profile.name || '';
  }

  function setName(name) {
    state.profile.name = sanitizeName(String(name));
    save();
  }

  function stats() {
    const completedIds = Object.keys(state.completed).filter((id) => findLesson(id));
    const completedCount = completedIds.length;
    const total = COURSE.totalLessons;
    const xp = completedIds.reduce((sum, id) => sum + (findLesson(id) ? findLesson(id).xp : 0), 0);
    const maxXp = ALL_LESSONS.reduce((sum, lesson) => sum + lesson.xp, 0);
    let streak = 0;
    if (state.streak.last) {
      const diff = dayDiff(state.streak.last, dateKey());
      if (diff === 0 || diff === 1) streak = state.streak.count;
    }
    return {
      completedCount,
      total,
      percent: total ? Math.round((completedCount / total) * 100) : 0,
      xp,
      maxXp,
      streak,
      complete: completedCount === total && total > 0
    };
  }

  function nextLesson() {
    return ALL_LESSONS.find((lesson) => !state.completed[lesson.id]) || null;
  }

  function resetProgress() {
    state.completed = {};
    state.code = {};
    state.streak = { count: 0, last: null };
    state.lastLesson = null;
    save();
  }

  if (migrated) save();

  return {
    getState,
    isComplete,
    markComplete,
    getCode,
    setCode,
    getName,
    setName,
    stats,
    nextLesson,
    resetProgress,
    getCompletionDate(id) {
      return state.completed[id] || null;
    }
  };
})();

const UI = (() => {
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function logoMark() {
    return `<span class="logo-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path d="M20 9v6M20 15l-8.5 5M20 15l8.5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        <circle cx="20" cy="9" r="3.2" fill="currentColor"/>
        <circle cx="10.5" cy="22" r="3.2" fill="currentColor" opacity=".85"/>
        <circle cx="29.5" cy="22" r="3.2" fill="currentColor" opacity=".85"/>
        <path d="M12.5 26.5 20 32l7.5-5.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
      </svg>
    </span>`;
  }

  function header(options = {}) {
    const { active = '', landing = false, ctaHref = null, ctaLabel = null } = options;
    const stats = Store.stats();
    const next = Store.nextLesson();
    const continueHref = next ? `#/lesson/${next.id}` : '#/sertifikat';
    const actionHref = ctaHref || (landing ? '#/learn' : continueHref);
    const actionLabel =
      ctaLabel || (landing ? 'Mulai belajar' : next ? 'Lanjut belajar' : 'Lihat sertifikat');
    const links = landing
      ? [
          ['Kurikulum', '#/?s=kurikulum', ''],
          ['Cara belajar', '#/?s=cara', ''],
          ['FAQ', '#/?s=faq', ''],
          ['Playground', '#/playground', 'playground']
        ]
      : [
          ['Belajar', '#/learn', 'learn'],
          ['Playground', '#/playground', 'playground'],
          ['Sertifikat', '#/sertifikat', 'sertifikat']
        ];

    return `<header class="site-header" data-site-header>
      <div class="container header-inner">
        <a class="brand" href="#/" aria-label="GodotQuest — ke beranda">
          ${logoMark()}
          <span class="brand-name">Godot<span>Quest</span></span>
        </a>
        <nav class="main-nav" id="primary-nav" aria-label="Navigasi utama">
          ${links
            .map(
              ([label, href, key]) =>
                `<a class="nav-link ${key && active === key ? 'is-active' : ''}" ${
                  key && active === key ? 'aria-current="page"' : ''
                } href="${href}">${label}</a>`
            )
            .join('')}
          <a class="btn btn-primary btn-sm nav-cta" href="${actionHref}">
            ${actionLabel}
          </a>
        </nav>
        <div class="header-end">
          ${
            landing
              ? ''
              : `<a class="xp-chip" href="#/learn" data-xp-chip title="Total XP kamu">⚡ ${stats.xp} XP</a>`
          }
          <button class="menu-btn" type="button" data-menu-toggle aria-expanded="false" aria-controls="primary-nav" aria-label="Buka menu">☰</button>
        </div>
      </div>
    </header>`;
  }

  function bindHeader() {
    const headerEl = document.querySelector('[data-site-header]');
    if (!headerEl) return;
    const button = headerEl.querySelector('[data-menu-toggle]');
    if (!button) return;

    button.addEventListener('click', () => {
      const open = headerEl.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
      button.textContent = open ? '✕' : '☰';
    });

    headerEl.querySelectorAll('.main-nav a').forEach((link) => {
      link.addEventListener('click', () => {
        headerEl.classList.remove('is-open');
        button.setAttribute('aria-expanded', 'false');
        button.textContent = '☰';
      });
    });
  }

  function footer() {
    const moduleLinks = COURSE.modules
      .slice(0, 4)
      .map((module) => {
        const first = module.lessons[0];
        return `<a href="#/lesson/${first.id}">${module.title}</a>`;
      })
      .join('');

    return `<footer class="site-footer">
      <div class="container footer-grid">
        <div class="footer-brand">
          <a class="brand" href="#/">
            ${logoMark()}
            <span class="brand-name">Godot<span>Quest</span></span>
          </a>
          <p>Platform belajar Godot berbahasa Indonesia. Dari node pertama sampai game pertama—langsung di browser.</p>
          <span class="footer-badge">Dibuat dengan HTML, CSS &amp; JavaScript</span>
        </div>
        <div class="footer-col">
          <h4>Belajar</h4>
          <a href="#/learn">Dashboard</a>
          <a href="#/playground">Playground</a>
          <a href="#/sertifikat">Sertifikat</a>
        </div>
        <div class="footer-col">
          <h4>Modul</h4>
          ${moduleLinks}
        </div>
        <div class="footer-col">
          <h4>Catatan</h4>
          <p>Simulator GDScript di situs ini adalah versi ringkas untuk latihan, bukan pengganti Godot Engine.</p>
          <a href="https://godotengine.org" target="_blank" rel="noopener noreferrer">godotengine.org ↗</a>
        </div>
      </div>
      <div class="container footer-bottom">
        <span>© ${new Date().getFullYear()} GodotQuest</span>
        <span>Godot adalah merek dagang Godot Foundation. Situs ini tidak berafiliasi resmi.</span>
      </div>
    </footer>`;
  }

  function toast(message, tone = 'success') {
    let root = document.getElementById('toast-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'toast-root';
      root.className = 'toast-root';
      document.body.appendChild(root);
    }
    const el = document.createElement('div');
    el.className = `toast toast-${tone}`;
    el.innerHTML = `<span class="toast-icon">${tone === 'error' ? '✕' : tone === 'info' ? 'ℹ' : '✓'}</span><span>${escapeHtml(
      message
    )}</span>`;
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    setTimeout(() => {
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  function confetti() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const layer = document.createElement('div');
    layer.className = 'confetti-layer';
    layer.setAttribute('aria-hidden', 'true');
    const colors = ['#4da3ff', '#67e8f9', '#9d8cff', '#4ade80', '#fbbf24', '#fb7ab8'];
    for (let i = 0; i < 30; i += 1) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.width = `${6 + Math.random() * 6}px`;
      piece.style.height = `${8 + Math.random() * 9}px`;
      piece.style.animationDelay = `${Math.random() * 0.3}s`;
      piece.style.animationDuration = `${1.2 + Math.random() * 0.9}s`;
      piece.style.setProperty('--spin', `${Math.round(Math.random() * 540 - 270)}deg`);
      layer.appendChild(piece);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 2800);
  }

  function syncHeaderStats() {
    const chip = document.querySelector('[data-xp-chip]');
    if (chip) chip.textContent = `⚡ ${Store.stats().xp} XP`;
  }

  function normalizeOutput(lines) {
    const out = (lines || []).map((line) => String(line).replace(/\s+$/, ''));
    while (out.length && out[out.length - 1] === '') out.pop();
    return out;
  }

  function sameOutput(actual, expected) {
    const a = normalizeOutput(actual);
    const b = normalizeOutput(expected);
    return a.length === b.length && a.every((line, index) => line === b[index]);
  }

  function dateID(date = new Date()) {
    try {
      return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (error) {
      return date.toDateString();
    }
  }

  function lessonNav(id) {
    const index = ALL_LESSONS.findIndex((lesson) => lesson.id === id);
    return {
      index,
      prev: index > 0 ? ALL_LESSONS[index - 1] : null,
      next: index >= 0 && index < ALL_LESSONS.length - 1 ? ALL_LESSONS[index + 1] : null
    };
  }

  function typeLabel(type) {
    return type === 'quiz' ? 'Kuis' : 'Latihan koding';
  }

  function scrollToSection(sectionId) {
    if (!sectionId) return;
    const reduceMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    });
  }

  function progressRing(percent, size = 64, stroke = 6) {
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - percent / 100);
    return `<span class="progress-ring" style="--size:${size}px">
      <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
        <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="rgba(148,178,255,.14)" stroke-width="${stroke}"/>
        <circle class="ring-value" cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="url(#ringGrad)" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" transform="rotate(-90 ${size / 2} ${size / 2})"/>
        <defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4da3ff"/><stop offset="100%" stop-color="#67e8f9"/></linearGradient></defs>
      </svg>
      <span class="ring-label">${percent}%</span>
    </span>`;
  }

  return {
    escapeHtml,
    logoMark,
    header,
    bindHeader,
    footer,
    toast,
    confetti,
    syncHeaderStats,
    normalizeOutput,
    sameOutput,
    dateID,
    lessonNav,
    typeLabel,
    scrollToSection,
    progressRing
  };
})();
