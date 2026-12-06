/* Uji alur UI end-to-end memakai Chrome headless + CDP. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
const BASE = process.env.BASE || 'http://localhost:4173';
const profileDir = path.join(process.env.TEMP || '.', `gq-cdp-${Date.now()}`);
let chromeProcess = null;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  const chrome = spawn(
    CHROME,

    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profileDir}`,
      '--window-size=1440,1000',
      'about:blank'
    ],
    { stdio: 'ignore' }
  );
  chromeProcess = chrome;

  let version = null;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- CDP Chrome lokal, loopback
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) {
        version = await response.json();
        break;
      }
    } catch (error) {
      /* belum siap */
    }
    await sleep(200);
  }
  if (!version) throw new Error('Chrome DevTools tidak merespons.');

  // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- CDP Chrome lokal, loopback
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = list.find((target) => target.type === 'page');
  if (!page) throw new Error('Tidak ada target halaman.');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pending = new Map();
  const listeners = new Map();
  const consoleErrors = [];
  let messageId = 0;

  ws.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      consoleErrors.push(
        `${details.text} ${details.exception ? details.exception.description || details.exception.value : ''}`.trim()
      );
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' '));
    }
    const handlers = listeners.get(message.method) || [];
    handlers.forEach((handler) => handler(message.params));
    listeners.delete(message.method);
  });

  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++messageId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function waitForEvent(method) {
    return new Promise((resolve) => {
      const handlers = listeners.get(method) || [];
      handlers.push(resolve);
      listeners.set(method, handlers);
    });
  }

  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (result.exceptionDetails) {
      throw new Error(
        `Eval error: ${result.exceptionDetails.text} ${
          result.exceptionDetails.exception ? result.exceptionDetails.exception.description : ''
        }`
      );
    }
    return result.result.value;
  }

  async function waitFor(expression, timeout = 5000) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      try {
        const value = await evaluate(expression);
        if (value) return value;
      } catch (error) {
        /* coba lagi */
      }
      await sleep(80);
    }
    throw new Error(`Timeout menunggu: ${expression}`);
  }

  async function navigateHash(hash) {
    await evaluate(`location.hash = ${JSON.stringify(hash)}`);
    await sleep(250);
  }

  async function click(selector) {
    const clicked = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.click();
      return true;
    })()`);
    if (!clicked) throw new Error(`Tombol tidak ditemukan: ${selector}`);
    await sleep(180);
  }

  function assert(condition, message) {
    if (!condition) throw new Error(`ASSERT GAGAL: ${message}`);
    console.log(`  ✓ ${message}`);
  }

  await send('Page.enable');
  await send('Runtime.enable');
  const loaded = waitForEvent('Page.loadEventFired');
  await send('Page.navigate', { url: BASE });
  await loaded;
  await waitFor(`document.querySelector('.hero h1') !== null`);

  console.log('Landing page');
  const landing = await evaluate(`({
    modules: document.querySelectorAll('.module-preview').length,
    cta: document.querySelector('.nav-cta')?.textContent.trim(),
    activeLinks: document.querySelectorAll('.nav-link.is-active').length,
    faq: document.querySelectorAll('.faq-item').length,
    hero: document.querySelector('.hero h1')?.innerText
  })`);
  assert(landing.modules === 6, '6 kartu modul tampil');
  assert(/Mulai belajar/i.test(landing.cta), 'CTA header berlabel Mulai belajar');
  assert(landing.activeLinks === 0, 'Tidak ada link navigasi yang aktif di landing');
  assert(landing.faq >= 5, 'FAQ tampil');
  assert(/Godot/.test(landing.hero), 'Headline hero tampil');

  console.log('Dashboard');
  await navigateHash('#/learn');
  const dash = await evaluate(`({
    modules: document.querySelectorAll('.module-card').length,
    statCards: document.querySelectorAll('.stat-card').length,
    firstOpen: document.querySelector('.module-card[open]')?.id,
    continueTitle: document.querySelector('.continue-copy h2')?.textContent.trim()
  })`);
  assert(dash.modules === 6, '6 modul tampil di dashboard');
  assert(dash.statCards === 4, '4 kartu statistik tampil');
  assert(dash.firstOpen === 'module-pemula', 'Modul pertama terbuka otomatis');
  assert(/Apa Itu Godot/.test(dash.continueTitle), 'Kartu lanjut belajar menunjuk pelajaran pertama');

  await navigateHash('#/learn?m=2d');
  const requestedModule = await evaluate(`({
    exists: Boolean(document.querySelector('#module-2d')),
    open: document.querySelector('#module-2d')?.open
  })`);
  assert(requestedModule.exists, 'Deep link modul tersedia');
  assert(requestedModule.open === true, 'Deep link modul membuka modul yang diminta');

  console.log('Latihan koding — sengaja salah');
  await navigateHash('#/lesson/apa-itu-godot');
  await waitFor(`document.querySelector('.editor-textarea') !== null`);
  await click('[data-check]');
  let wrong = await evaluate(`({
    status: document.querySelector('[data-console-status]')?.textContent.trim(),
    successHidden: document.querySelector('[data-success-panel]')?.hidden,
    completed: JSON.parse(localStorage.getItem('godotquest_state_v1') || '{}').completed
  })`);
  assert(/Belum sesuai/i.test(wrong.status), 'Jawaban kosong ditandai belum sesuai');
  assert(wrong.successHidden !== false, 'Panel sukses tetap tersembunyi saat gagal');
  assert(!(wrong.completed && wrong.completed['apa-itu-godot']), 'Pelajaran gagal tidak ditandai selesai');

  console.log('Latihan koding — jawaban benar');
  await evaluate(`(() => {
    const textarea = document.querySelector('.editor-textarea');
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(textarea, 'print("Halo, Godot!")\\nprint("Saya siap membuat game!")');
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    return textarea.value;
  })()`);
  await sleep(350);
  await click('[data-check]');
  const success = await evaluate(`({
    status: document.querySelector('[data-console-status]')?.textContent.trim(),
    successHidden: document.querySelector('[data-success-panel]')?.hidden,
    completed: JSON.parse(localStorage.getItem('godotquest_state_v1') || '{}').completed['apa-itu-godot'],
    xp: document.querySelector('[data-xp-chip]')?.textContent.trim(),
    saved: JSON.parse(localStorage.getItem('godotquest_state_v1') || '{}').code['apa-itu-godot']
  })`);
  assert(/Sesuai target/i.test(success.status), 'Output benar ditandai sesuai target');
  assert(success.successHidden === false, 'Panel sukses terbuka');
  assert(Boolean(success.completed), 'Pelajaran tersimpan sebagai selesai');
  assert(/20 XP/.test(success.xp), 'XP header bertambah');
  assert(/Halo, Godot/.test(success.saved), 'Kode tersimpan di localStorage');

  console.log('Persistensi setelah reload');
  const reloaded = waitForEvent('Page.loadEventFired');
  await send('Page.reload');
  await reloaded;
  await waitFor(`document.querySelector('.complete-banner') !== null`);
  const persisted = await evaluate(`({
    banner: document.querySelector('.complete-banner')?.textContent,
    badge: document.querySelector('.meta-done')?.textContent,
    status: document.querySelector('[data-success-panel]')?.hidden
  })`);
  assert(/sudah selesai/i.test(persisted.banner), 'Banner selesai muncul setelah reload');
  assert(/Selesai/.test(persisted.badge), 'Badge selesai muncul di header pelajaran');
  assert(persisted.status === false, 'Panel sukses tetap terbuka setelah reload');

  const headerCta = await evaluate(`({
    href: document.querySelector('.nav-cta')?.getAttribute('href'),
    label: document.querySelector('.nav-cta')?.textContent.trim()
  })`);
  assert(
    headerCta.href === '#/lesson/instalasi-editor',
    'CTA header di pelajaran mengarah ke pelajaran berikutnya'
  );
  assert(/berikutnya/i.test(headerCta.label), 'Label CTA header sesuai konteks pelajaran');

  console.log('Petunjuk, solusi, dan keyboard');
  await navigateHash('#/lesson/variabel-tipe-data');
  await waitFor(`document.querySelector('[data-hints]') !== null`);
  await click('[data-hints]');
  let helper = await evaluate(`({
    hints: document.querySelector('[data-hint-panel]')?.hidden,
    hintCount: document.querySelectorAll('[data-hint-panel] li').length
  })`);
  assert(helper.hints === false, 'Panel petunjuk terbuka');
  assert(helper.hintCount === 3, 'Tiga petunjuk tampil');

  await click('[data-solution]');
  const solutionOpen = await evaluate(`document.querySelector('[data-solution-panel]')?.hidden`);
  assert(solutionOpen === false, 'Panel solusi terbuka');
  await click('[data-use-solution]');
  const solutionLoaded = await evaluate(`({
    code: document.querySelector('.editor-textarea')?.value,
    panelHidden: document.querySelector('[data-solution-panel]')?.hidden
  })`);
  assert(/var nama: String/.test(solutionLoaded.code), 'Solusi dimasukkan ke editor');
  assert(solutionLoaded.panelHidden === true, 'Panel solusi tertutup setelah dipakai');

  await evaluate(`(() => {
    const textarea = document.querySelector('.editor-textarea');
    textarea.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'Enter', code: 'Enter', ctrlKey: true, bubbles: true, cancelable: true
    }));
    return true;
  })()`);
  await sleep(250);
  const keyboardRun = await evaluate(`({
    output: document.querySelector('[data-console-body]')?.innerText,
    status: document.querySelector('[data-console-status]')?.textContent.trim()
  })`);
  assert(/Nama: Raka/.test(keyboardRun.output), 'Ctrl+Enter menjalankan kode');
  assert(/Berhasil/i.test(keyboardRun.status), 'Status setelah keyboard run benar');

  await click('[data-check]');
  const solutionPass = await evaluate(`({
    status: document.querySelector('[data-console-status]')?.textContent.trim(),
    completed: Boolean(JSON.parse(localStorage.getItem('godotquest_state_v1') || '{}').completed['variabel-tipe-data'])
  })`);
  assert(/Sesuai target/i.test(solutionPass.status), 'Solusi lolos pemeriksaan');
  assert(solutionPass.completed, 'Pelajaran solusi tercatat selesai');

  console.log('Kuis');
  await navigateHash('#/lesson/instalasi-editor');
  await waitFor(`document.querySelector('[data-check-quiz]') !== null`);
  await click('[data-check-quiz]');
  const quizEmpty = await evaluate(
    `document.querySelector('[data-quiz-result]')?.textContent.trim()`
  );
  assert(/Pilih jawaban/i.test(quizEmpty), 'Kuis menolak jawaban kosong');
  await evaluate(`(() => {
    document.querySelectorAll('.quiz-item').forEach((item) => {
      const answer = Number(item.dataset.answer);
      item.querySelectorAll('.quiz-option')[answer].click();
    });
    return true;
  })()`);
  await click('[data-check-quiz]');
  const quizDone = await evaluate(`({
    result: document.querySelector('[data-quiz-result]')?.textContent.trim(),
    successHidden: document.querySelector('[data-success-panel]')?.hidden,
    completed: Boolean(JSON.parse(localStorage.getItem('godotquest_state_v1') || '{}').completed['instalasi-editor']),
    correct: document.querySelectorAll('.quiz-option.is-correct').length
  })`);
  assert(/Semua benar/i.test(quizDone.result), 'Kuis menampilkan semua benar');
  assert(quizDone.successHidden === false, 'Panel sukses kuis terbuka');
  assert(quizDone.completed, 'Kuis tersimpan sebagai selesai');
  assert(quizDone.correct === 3, 'Tiga kunci jawaban ditandai');

  console.log('Playground');
  await navigateHash('#/playground');
  await waitFor(`document.querySelector('[data-run-playground]') !== null`);
  await click('[data-run-playground]');
  const playground = await evaluate(`({
    output: document.querySelector('[data-playground-console]')?.innerText,
    status: document.querySelector('[data-playground-status]')?.textContent.trim(),
    editor: Boolean(document.querySelector('.editor-textarea'))
  })`);
  assert(/Halo, Raka/.test(playground.output), 'Playground menjalankan contoh dan menampilkan output');
  assert(/Berhasil/i.test(playground.status), 'Status playground berhasil');
  assert(playground.editor, 'Editor playground tersedia');

  console.log('Playground — Godot Web (halaman)');
  await navigateHash('#/playground/godot');
  await waitFor(`document.querySelector('[data-godot-run]') !== null`);
  const godotPage = await evaluate(`({
    tabs: document.querySelectorAll('.playground-tab').length,
    active: document.querySelector('.playground-tab.is-active')?.textContent.replace(/\\s+/g, ' ').trim(),
    editor: Boolean(document.querySelector('.godot-playground-page .editor-textarea')),
    placeholder: !document.querySelector('[data-godot-placeholder]')?.hidden,
    iframes: document.querySelectorAll('.godot-frame').length,
    load: Boolean(document.querySelector('[data-godot-load]')),
    run: Boolean(document.querySelector('[data-godot-run]')),
    stop: Boolean(document.querySelector('[data-godot-stop]')),
    fullscreen: Boolean(document.querySelector('[data-godot-fullscreen]')),
    status: document.querySelector('[data-godot-status]')?.textContent.trim()
  })`);
  assert(godotPage.tabs === 2, 'Dua tab Playground tampil');
  assert(/Godot Web/.test(godotPage.active), 'Tab Godot Web aktif');
  assert(godotPage.editor, 'Editor Godot tersedia');
  assert(godotPage.placeholder, 'Placeholder runtime tampil');
  assert(godotPage.iframes === 0, 'Runtime tidak dimuat otomatis');
  assert(godotPage.load && godotPage.run && godotPage.stop, 'Tombol runtime tersedia');
  assert(godotPage.fullscreen, 'Tombol fullscreen Godot viewport tersedia');
  assert(godotPage.status === 'Belum dimuat', 'Status runtime awal benar');

  await navigateHash('#/playground');

  console.log('Skip link');
  const skipBefore = await evaluate('location.hash');
  await click('.skip-link');
  const skipAfter = await evaluate(`({
    hash: location.hash,
    focused: document.activeElement?.id
  })`);
  assert(skipAfter.hash === skipBefore, 'Skip link tidak mengubah rute');
  assert(skipAfter.focused === 'main', 'Skip link memindahkan fokus ke konten utama');

  console.log('Demo — Platformer');
  await navigateHash('#/lesson/input-gerakan');
  await waitFor(`document.querySelector('.demo-stage')?.__demo !== undefined`);
  const demoReady = await evaluate(`(() => {
    const stage = document.querySelector('.demo-stage');
    return {
      mounted: Boolean(stage && stage.__demo),
      mode: stage?.__demo?.getMode(),
      overlayHidden: document.querySelector('[data-demo-overlay]')?.hidden,
      pauseDisabled: document.querySelector('[data-demo-pause]')?.disabled,
      active: window.GameDemos?.activeCount(),
      canvasWidth: document.querySelector('.demo-canvas')?.width
    };
  })()`);
  assert(demoReady.mounted, 'Demo platformer ter-mount');
  assert(demoReady.canvasWidth === 640, 'Canvas demo berukuran 640 piksel');
  assert(demoReady.mode === 'ready', 'Demo dimulai dalam keadaan siap');
  assert(demoReady.overlayHidden === false, 'Overlay mulai tampil');
  assert(demoReady.pauseDisabled === true, 'Tombol jeda nonaktif sebelum mulai');
  assert(demoReady.active === 1, 'Satu instance demo aktif');

  await click('[data-demo-start]');
  await sleep(220);
  const demoRunning = await evaluate(`(() => {
    const stage = document.querySelector('.demo-stage');
    return {
      mode: stage.__demo.getMode(),
      overlayHidden: document.querySelector('[data-demo-overlay]')?.hidden,
      pauseDisabled: document.querySelector('[data-demo-pause]')?.disabled,
      y: stage.__demo.state.player.y
    };
  })()`);
  assert(demoRunning.mode === 'running', 'Demo berjalan setelah tombol Mulai');
  assert(demoRunning.overlayHidden === true, 'Overlay tersembunyi saat berjalan');
  assert(demoRunning.pauseDisabled === false, 'Tombol jeda aktif saat berjalan');

  await evaluate(`(() => {
    const stage = document.querySelector('.demo-stage');
    stage.focus();
    stage.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true, cancelable: true }));
    return true;
  })()`);
  await sleep(160);
  await evaluate(`document.querySelector('.demo-stage').dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true, cancelable: true }))`);
  const jumped = await evaluate(`({
    y: document.querySelector('.demo-stage').__demo.state.player.y,
    vy: document.querySelector('.demo-stage').__demo.state.player.vy
  })`);
  assert(jumped.y < demoRunning.y - 2 || jumped.vy < 0, 'Tombol lompat mengangkat player');
  await sleep(700);

  const beforeX = await evaluate(`document.querySelector('.demo-stage').__demo.state.player.x`);
  await evaluate(`document.querySelector('.demo-stage').dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', key: 'd', bubbles: true, cancelable: true }))`);
  await sleep(360);
  await evaluate(`document.querySelector('.demo-stage').dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD', key: 'd', bubbles: true, cancelable: true }))`);
  const afterX = await evaluate(`document.querySelector('.demo-stage').__demo.state.player.x`);
  assert(afterX > beforeX + 8, 'Tombol kanan menggerakkan player');

  await click('[data-demo-pause]');
  const paused = await evaluate(`({
    mode: document.querySelector('.demo-stage').__demo.getMode(),
    overlayHidden: document.querySelector('[data-demo-overlay]')?.hidden
  })`);
  assert(paused.mode === 'paused', 'Tombol jeda menghentikan demo');
  assert(paused.overlayHidden === false, 'Overlay jeda tampil');
  await click('[data-demo-start]');
  const resumed = await evaluate(`document.querySelector('.demo-stage').__demo.getMode()`);
  assert(resumed === 'running', 'Tombol lanjutkan melanjutkan demo');

  await evaluate(`(() => {
    const toggle = document.querySelector('[data-demo-hitbox]');
    toggle.checked = true;
    toggle.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  const hitbox = await evaluate(`document.querySelector('.demo-stage').__demo.state.showHitbox`);
  assert(hitbox === true, 'Toggle hitbox mengubah tampilan debug');

  await click('[data-demo-restart]');
  const restarted = await evaluate(`({
    x: document.querySelector('.demo-stage').__demo.state.player.x,
    mode: document.querySelector('.demo-stage').__demo.getMode()
  })`);
  assert(restarted.x === 42, 'Tombol ulangi mereset posisi player');
  assert(restarted.mode === 'running', 'Demo langsung berjalan setelah diulang');

  console.log('Demo — Pengaturan & Full size');
  const settingsPresent = await evaluate(`({
    speed: Boolean(document.querySelector('[data-demo-speed]')),
    jump: Boolean(document.querySelector('[data-demo-jump]')),
    gravity: Boolean(document.querySelector('[data-demo-gravity]')),
    full: Boolean(document.querySelector('[data-demo-fullscreen]'))
  })`);
  assert(settingsPresent.speed && settingsPresent.jump && settingsPresent.gravity, 'Kontrol platformer tersedia');
  assert(settingsPresent.full, 'Tombol Full size tersedia');

  await evaluate(`(() => {
    const set = (selector, value) => {
      const el = document.querySelector(selector);
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    set('[data-demo-speed]', '300');
    set('[data-demo-jump]', '-600');
    set('[data-demo-gravity]', '1200');
    return true;
  })()`);
  const tuned = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return {
      speed: d.state.speed,
      jump: d.state.jumpVelocity,
      gravity: d.state.gravity,
      speedOut: document.querySelector('[data-demo-speed-out]')?.textContent.trim(),
      jumpOut: document.querySelector('[data-demo-jump-out]')?.textContent.trim(),
      gravityOut: document.querySelector('[data-demo-gravity-out]')?.textContent.trim()
    };
  })()`);
  assert(tuned.speed === 300, 'Slider SPEED mengubah kecepatan');
  assert(tuned.jump === -600, 'Slider JUMP_VELOCITY mengubah lompatan');
  assert(tuned.gravity === 1200, 'Slider GRAVITY mengubah gravitasi');
  assert(tuned.speedOut === '300' && tuned.jumpOut === '-600' && tuned.gravityOut === '1200', 'Nilai pengaturan tampil di toolbar');

  await evaluate('window.scrollTo(0, 500)');
  await sleep(120);
  const scrollBeforeFull = await evaluate('window.scrollY');
  await click('[data-demo-fullscreen]');
  const fsOpen = await evaluate(`(() => {
    const root = document.querySelector('.demo-embed');
    const button = document.querySelector('[data-demo-fullscreen]');
    return {
      expanded: root.classList.contains('is-fullscreen'),
      bodyLocked: document.body.classList.contains('demo-fullscreen-open'),
      htmlLocked: document.documentElement.classList.contains('demo-fullscreen-open'),
      label: button.textContent.trim(),
      pressed: button.getAttribute('aria-pressed'),
      mode: document.querySelector('.demo-stage').__demo.getMode()
    };
  })()`);
  assert(fsOpen.expanded, 'Mode Full size aktif');
  assert(fsOpen.bodyLocked, 'Scroll halaman dikunci saat Full size');
  assert(fsOpen.htmlLocked, 'Scrollbar halaman ikut dikunci saat Full size');
  assert(/Tutup/.test(fsOpen.label), 'Label tombol berubah menjadi Tutup');
  assert(fsOpen.pressed === 'true', 'aria-pressed Full size bernilai true');
  assert(fsOpen.mode === 'running', 'Demo tetap berjalan di mode Full size');

  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }))`);
  await sleep(160);
  const fsClosed = await evaluate(`(() => {
    const root = document.querySelector('.demo-embed');
    return {
      expanded: root.classList.contains('is-fullscreen'),
      bodyLocked: document.body.classList.contains('demo-fullscreen-open'),
      htmlLocked: document.documentElement.classList.contains('demo-fullscreen-open'),
      label: document.querySelector('[data-demo-fullscreen]').textContent.trim(),
      pressed: document.querySelector('[data-demo-fullscreen]').getAttribute('aria-pressed')
    };
  })()`);
  assert(!fsClosed.expanded, 'Escape menutup mode Full size');
  assert(!fsClosed.bodyLocked, 'Scroll halaman aktif kembali');
  assert(!fsClosed.htmlLocked, 'Scrollbar halaman aktif kembali');
  assert(/Full size/.test(fsClosed.label), 'Label tombol kembali ke Full size');
  assert(fsClosed.pressed === 'false', 'aria-pressed kembali false');
  const scrollAfterFull = await evaluate('window.scrollY');
  assert(
    Math.abs(scrollAfterFull - scrollBeforeFull) < 3,
    'Posisi scroll halaman dipertahankan setelah keluar Full size'
  );

  await click('[data-demo-restart]');
  const settingsPreserved = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { speed: d.state.speed, jump: d.state.jumpVelocity, gravity: d.state.gravity };
  })()`);
  assert(settingsPreserved.speed === 300, 'Pengaturan SPEED bertahan setelah Ulangi');
  assert(settingsPreserved.jump === -600, 'Pengaturan JUMP_VELOCITY bertahan setelah Ulangi');
  assert(settingsPreserved.gravity === 1200, 'Pengaturan GRAVITY bertahan setelah Ulangi');

  console.log('View Code — Platformer');
  await click('[data-demo-view-code]');
  await sleep(200);
  const codeOpen = await evaluate(`(() => {
    const dialog = document.querySelector('[data-demo-code-dialog]');
    return {
      open: dialog?.open,
      mode: document.querySelector('.demo-stage').__demo.getMode(),
      code: dialog?.querySelector('.demo-code-pre code')?.textContent || '',
      copy: Boolean(dialog?.querySelector('[data-demo-copy-code]')),
      note: dialog?.querySelector('.demo-code-note')?.textContent || ''
    };
  })()`);
  assert(codeOpen.open === true, 'Dialog View Code terbuka');
  assert(codeOpen.mode === 'paused', 'Demo dijeda saat dialog kode terbuka');
  assert(/extends Node2D/.test(codeOpen.code), 'Kode platformer memakai Node2D');
  assert(/const SPEED = 200/.test(codeOpen.code), 'Kode memuat nilai SPEED demo');
  assert(/Color\("#67e8f9"\)/.test(codeOpen.code), 'Kode memakai warna player demo');
  assert(codeOpen.copy, 'Tombol salin kode tersedia');
  assert(/draw_/.test(codeOpen.note), 'Catatan menjelaskan objek digambar dengan draw_*');

  await evaluate(`document.querySelector('[data-demo-code-close]').click()`);
  await sleep(200);
  const codeClosed = await evaluate(`({
    open: document.querySelector('[data-demo-code-dialog]')?.open,
    mode: document.querySelector('.demo-stage').__demo.getMode()
  })`);
  assert(codeClosed.open === false, 'Dialog View Code tertutup');
  assert(codeClosed.mode === 'running', 'Demo lanjut setelah kode ditutup');

  console.log('Demo — Pendar Rimba');
  await navigateHash('#/lesson/proyek-pendar');
  await waitFor(`document.querySelector('.demo-stage')?.__demo !== undefined`);
  const pendarReady = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { mode: d.getMode(), timeLimit: d.state.timeLimit, active: window.GameDemos.activeCount() };
  })()`);
  assert(pendarReady.mode === 'ready', 'Demo pendar siap dimainkan');
  assert(pendarReady.timeLimit === 30, 'Batas waktu demo pendar sesuai materi');
  assert(pendarReady.active === 1, 'Demo sebelumnya dibersihkan sebelum demo baru');

  await click('[data-demo-start]');
  await sleep(320);
  const pendarRunning = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { mode: d.getMode(), timeLeft: d.state.timeLeft, score: d.state.score };
  })()`);
  assert(pendarRunning.mode === 'running', 'Demo pendar berjalan');
  assert(pendarRunning.timeLeft < 30, 'Timer pendar berjalan');
  assert(pendarRunning.score === 0, 'Skor pendar mulai dari nol tanpa pendar gratis');

  await evaluate(`(() => {
    const set = (selector, value) => {
      const el = document.querySelector(selector);
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    set('[data-demo-speed]', '300');
    set('[data-demo-pendar-value]', '25');
    return true;
  })()`);
  const pendarTuned = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return {
      speed: d.state.speed,
      pendarValue: d.state.pendarValue,
      output: document.querySelector('[data-demo-pendar-value-out]')?.textContent.trim()
    };
  })()`);
  assert(pendarTuned.speed === 300, 'Slider SPEED mengubah kecepatan Pendar Rimba');
  assert(pendarTuned.pendarValue === 25, 'Slider pendar += mengubah nilai pendar');
  assert(pendarTuned.output === '+25', 'Nilai pendar += tampil di toolbar');

  await click('[data-demo-view-code]');
  await sleep(150);
  const pendarCode = await evaluate(`({
    open: document.querySelector('[data-demo-code-dialog]')?.open,
    mode: document.querySelector('.demo-stage').__demo.getMode(),
    code: document.querySelector('[data-demo-code-dialog] .demo-code-pre code')?.textContent || ''
  })`);
  assert(pendarCode.open, 'Dialog View Code Pendar Rimba terbuka');
  assert(pendarCode.mode === 'paused', 'Timer Pendar Rimba berhenti saat melihat kode');
  assert(/PENDAR_VALUE/.test(pendarCode.code), 'Kode Pendar Rimba memuat PENDAR_VALUE');
  assert(/Color\("#86efac"\)/.test(pendarCode.code), 'Kode Pendar Rimba memakai warna pendar');

  await evaluate(`document.querySelector('[data-demo-code-close]').click()`);
  await sleep(200);
  const pendarCodeClosed = await evaluate(`({
    open: document.querySelector('[data-demo-code-dialog]')?.open,
    mode: document.querySelector('.demo-stage').__demo.getMode()
  })`);
  assert(pendarCodeClosed.open === false, 'Dialog kode Pendar Rimba tertutup');
  assert(pendarCodeClosed.mode === 'running', 'Timer Pendar Rimba lanjut setelah kode ditutup');

  await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    d.state.pendar[0].x = d.state.player.x;
    d.state.pendar[0].y = d.state.player.y;
    return true;
  })()`);
  await sleep(220);
  const pendarCollected = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { score: d.state.score, collected: d.state.collected };
  })()`);
  assert(pendarCollected.collected >= 1, 'Pendar berhasil dikumpulkan');
  assert(pendarCollected.score === 25, 'Nilai pendar += dipakai saat menambah skor');

  await evaluate(`document.querySelector('.demo-stage').__demo.state.timeLeft = 0.02`);
  await sleep(240);
  const pendarOver = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return {
      mode: d.getMode(),
      title: document.querySelector('[data-demo-overlay-title]')?.textContent.trim(),
      overlayHidden: document.querySelector('[data-demo-overlay]')?.hidden,
      pauseDisabled: document.querySelector('[data-demo-pause]')?.disabled
    };
  })()`);
  assert(pendarOver.mode === 'finished', 'Timer habis mengakhiri demo pendar');
  assert(/Waktu habis/i.test(pendarOver.title), 'Layar Game Over muncul saat waktu habis');
  assert(pendarOver.overlayHidden === false, 'Overlay Game Over tampil');
  assert(pendarOver.pauseDisabled === true, 'Jeda nonaktif setelah permainan selesai');

  await click('[data-demo-start]');
  await sleep(220);
  const pendarAgain = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { mode: d.getMode(), timeLeft: d.state.timeLeft, score: d.state.score };
  })()`);
  assert(pendarAgain.mode === 'running', 'Main lagi memulai demo pendar dari awal');
  assert(pendarAgain.timeLeft > 25, 'Timer pendar direset');
  assert(pendarAgain.score === 0, 'Skor pendar direset');
  const pendarSettings = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { speed: d.state.speed, pendarValue: d.state.pendarValue };
  })()`);
  assert(pendarSettings.speed === 300 && pendarSettings.pendarValue === 25, 'Pengaturan pendar bertahan setelah restart');

  console.log('Demo — Ruang Gravitasi');
  await navigateHash('#/lesson/collision-physics');
  await waitFor(`document.querySelector('.demo-stage')?.__demo !== undefined`);
  await click('[data-demo-start]');
  await sleep(180);
  const ballInit = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { gravity: d.state.gravity, balls: d.state.balls.length, vectors: d.state.showVectors };
  })()`);
  assert(ballInit.balls === 4, 'Demo fisika memuat empat orb');
  assert(ballInit.gravity === 900, 'Gravitasi awal demo 900');

  await click('[data-demo-view-code]');
  await sleep(150);
  const gravityCode = await evaluate(`({
    open: document.querySelector('[data-demo-code-dialog]')?.open,
    mode: document.querySelector('.demo-stage').__demo.getMode(),
    code: document.querySelector('[data-demo-code-dialog] .demo-code-pre code')?.textContent || ''
  })`);
  assert(gravityCode.open, 'Dialog View Code Ruang Gravitasi terbuka');
  assert(gravityCode.mode === 'paused', 'Demo Ruang Gravitasi dijeda saat melihat kode');
  assert(/class Orb/.test(gravityCode.code), 'Kode Ruang Gravitasi memakai class Orb');
  assert(/var bounce = 0.82/.test(gravityCode.code), 'Kode memuat nilai bounce demo');

  await evaluate(`document.querySelector('[data-demo-code-close]').click()`);
  await sleep(200);
  const gravityCodeClosed = await evaluate(`document.querySelector('.demo-stage').__demo.getMode()`);
  assert(gravityCodeClosed === 'running', 'Demo Ruang Gravitasi lanjut setelah kode ditutup');

  await evaluate(`(() => {
    const slider = document.querySelector('[data-demo-gravity]');
    slider.value = '1400';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  const gravityChanged = await evaluate(`({
    gravity: document.querySelector('.demo-stage').__demo.state.gravity,
    output: document.querySelector('[data-demo-gravity-out]')?.textContent.trim()
  })`);
  assert(gravityChanged.gravity === 1400, 'Slider mengubah gravitasi');
  assert(gravityChanged.output === '1400', 'Nilai gravitasi tampil di toolbar');

  await evaluate(`(() => {
    const set = (selector, value) => {
      const el = document.querySelector(selector);
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    set('[data-demo-bounce]', '60');
    set('[data-demo-radius]', '24');
    return true;
  })()`);
  const materialChanged = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return {
      restitution: d.state.restitution,
      radius: d.state.spawnRadius,
      bounceOut: document.querySelector('[data-demo-bounce-out]')?.textContent.trim(),
      radiusOut: document.querySelector('[data-demo-radius-out]')?.textContent.trim()
    };
  })()`);
  assert(materialChanged.restitution === 0.6, 'Slider material.bounce mengubah elastisitas');
  assert(materialChanged.radius === 24, 'Slider radius mengubah ukuran orb baru');
  assert(materialChanged.bounceOut === '0.60' && materialChanged.radiusOut === '24', 'Nilai material tampil di toolbar');

  await click('[data-demo-add-ball]');
  const addedByButton = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { count: d.state.balls.length, radius: d.state.balls[d.state.balls.length - 1].r };
  })()`);
  assert(addedByButton.count === 5, 'Tombol tambah orb menambah orb');
  assert(addedByButton.radius === 24, 'Orb baru memakai radius dari slider');

  await evaluate(`(() => {
    const canvas = document.querySelector('.demo-canvas');
    const rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent('pointerdown', {
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 3,
      bubbles: true,
      cancelable: true,
      pointerId: 1
    }));
    return true;
  })()`);
  await sleep(120);
  const addedByClick = await evaluate(`(() => {
    const d = document.querySelector('.demo-stage').__demo;
    return { count: d.state.balls.length, radius: d.state.balls[d.state.balls.length - 1].r };
  })()`);
  assert(addedByClick.count === 6, 'Klik area demo menjatuhkan orb baru');
  assert(addedByClick.radius === 24, 'Orb hasil klik memakai radius dari slider');

  await evaluate(`(() => {
    const toggle = document.querySelector('[data-demo-vectors]');
    toggle.checked = false;
    toggle.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  const vectorsOff = await evaluate(`document.querySelector('.demo-stage').__demo.state.showVectors`);
  assert(vectorsOff === false, 'Toggle vektor kecepatan berfungsi');

  await click('[data-demo-fullscreen]');
  const fsBeforeLeave = await evaluate(`({
    expanded: document.querySelector('.demo-embed').classList.contains('is-fullscreen'),
    bodyLocked: document.body.classList.contains('demo-fullscreen-open')
  })`);
  assert(fsBeforeLeave.expanded && fsBeforeLeave.bodyLocked, 'Full size dapat dibuka pada demo fisika');

  await navigateHash('#/learn');
  await sleep(300);
  const demoCleanup = await evaluate(`({
    active: window.GameDemos.activeCount(),
    bodyLocked: document.body.classList.contains('demo-fullscreen-open'),
    htmlLocked: document.documentElement.classList.contains('demo-fullscreen-open'),
    fullscreen: Boolean(document.querySelector('.demo-embed.is-fullscreen'))
  })`);
  assert(demoCleanup.active === 0, 'Semua demo dihentikan saat meninggalkan halaman');
  assert(demoCleanup.bodyLocked === false, 'Kunci scroll dilepas saat demo dihancurkan');
  assert(demoCleanup.htmlLocked === false, 'Kunci scrollbar halaman dilepas saat demo dihancurkan');
  assert(demoCleanup.fullscreen === false, 'Mode Full size dibersihkan saat pindah halaman');

  console.log('Sertifikat terkunci');
  await navigateHash('#/sertifikat');
  const locked = await evaluate(`({
    locked: Boolean(document.querySelector('.cert-locked')),
    progress: document.querySelector('.cert-progress span')?.style.width,
    percent: document.querySelector('.cert-locked .muted')?.textContent.trim()
  })`);
  assert(locked.locked, 'Sertifikat terkunci saat belum selesai');
  assert(Boolean(locked.progress), 'Bar progres sertifikat tampil');

  console.log('Sertifikat terbuka');
  await evaluate(`(() => {
    const key = 'godotquest_state_v1';
    const state = JSON.parse(localStorage.getItem(key) || '{}');
    state.completed = {};
    const now = new Date().toISOString();
    ALL_LESSONS.forEach((lesson) => { state.completed[lesson.id] = now; });
    state.profile = { name: 'Raka Pratama' };
    state.streak = { count: 7, last: new Date().toISOString().slice(0, 10) };
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  })()`);
  const reloaded2 = waitForEvent('Page.loadEventFired');
  await send('Page.reload');
  await reloaded2;
  await waitFor(`document.querySelector('.certificate') !== null`);
  const cert = await evaluate(`({
    title: document.querySelector('.cert-title')?.textContent.trim(),
    name: document.querySelector('[data-cert-display]')?.textContent.trim(),
    input: document.querySelector('[data-cert-name]')?.value,
    lockGone: document.querySelector('.cert-locked') === null,
    printButton: Boolean(document.querySelector('[data-print-cert]')),
    xp: document.querySelector('[data-xp-chip]')?.textContent.trim()
  })`);
  assert(cert.lockGone, 'Sertifikat terbuka setelah semua pelajaran selesai');
  assert(/Belajar Godot dari Nol/.test(cert.title), 'Judul sertifikat benar');
  assert(cert.name === 'Raka Pratama', 'Nama tersimpan tampil di sertifikat');
  assert(cert.input === 'Raka Pratama', 'Input nama terisi dari penyimpanan');
  assert(cert.printButton, 'Tombol cetak tersedia');
  assert(/600 XP/.test(cert.xp), 'XP maksimum 600 tampil');

  console.log('Ubah nama sertifikat');
  await evaluate(`(() => {
    const input = document.querySelector('[data-cert-name]');
    input.value = 'Sinta Dewi';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  const renamed = await evaluate(`({
    display: document.querySelector('[data-cert-display]')?.textContent.trim(),
    stored: JSON.parse(localStorage.getItem('godotquest_state_v1') || '{}').profile?.name
  })`);
  assert(renamed.display === 'Sinta Dewi', 'Nama di sertifikat berubah langsung');
  assert(renamed.stored === 'Sinta Dewi', 'Nama baru tersimpan');

  console.log('Dashboard selesai 100%');
  await navigateHash('#/learn');
  const doneDash = await evaluate(`({
    percent: document.querySelector('.stat-card strong')?.textContent.trim(),
    continueTitle: document.querySelector('.continue-copy h2')?.textContent.trim(),
    allDone: document.querySelectorAll('.lesson-row.is-done').length
  })`);
  assert(doneDash.percent === '100%', 'Progres dashboard 100%');
  assert(/menyelesaikan seluruh kursus/i.test(doneDash.continueTitle), 'Kartu lanjut menampilkan semua selesai');
  assert(doneDash.allDone === 24, '24 pelajaran ditandai selesai');

  console.log('Menu mobile');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true
  });
  await navigateHash('#/');
  await sleep(300);
  const mobile = await evaluate(`({
    menuDisplay: getComputedStyle(document.querySelector('[data-menu-toggle]')).display,
    navDisplay: getComputedStyle(document.querySelector('#primary-nav')).display
  })`);
  const menuVisible = await evaluate(
    `getComputedStyle(document.querySelector('[data-menu-toggle]')).display !== 'none'`
  );
  assert(menuVisible, 'Tombol menu tampil di layar kecil');
  await click('[data-menu-toggle]');
  const navOpen = await evaluate(
    `getComputedStyle(document.querySelector('#primary-nav')).display !== 'none'`
  );
  assert(navOpen, 'Menu navigasi terbuka saat tombol diklik');

  console.log('Cek error konsol');
  assert(consoleErrors.length === 0, `Tidak ada error JavaScript${consoleErrors.length ? `: ${consoleErrors.join(' | ')}` : ''}`);

  console.log('\nSemua pengujian UI lulus.');
  ws.close();
  chrome.kill();
  try {
    fs.rmSync(profileDir, { recursive: true, force: true });
  } catch (error) {
    /* abaikan */
  }
  process.exit(0);
}

main().catch((error) => {
  console.error('\n' + error.stack);
  if (chromeProcess) chromeProcess.kill();
  process.exit(1);
});
