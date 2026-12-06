/* Tes integrasi Godot Web runtime: boot engine, jalankan GDScript, rerun, stop. */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.env.BASE || 'http://localhost:4173';
const PORT = 9345;
const profileDir = path.join(process.env.TEMP || '.', `gq-godot-${Date.now()}`);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let chromeProcess = null;

async function main() {
  chromeProcess = spawn(
    CHROME,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${profileDir}`,
      '--window-size=1440,1100',
      'about:blank'
    ],
    { stdio: 'ignore' }
  );

  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- CDP Chrome lokal, loopback
      const response = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch (error) {
      /* belum siap */
    }
    await sleep(200);
  }
  if (!ready) throw new Error('Chrome DevTools tidak merespons.');

  // nosemgrep: typescript.react.security.react-insecure-request.react-insecure-request -- CDP Chrome lokal, loopback
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const page = list.find((target) => target.type === 'page');
  if (!page) throw new Error('Tidak ada target halaman.');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  const pending = new Map();
  let messageId = 0;
  const consoleErrors = [];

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
      consoleErrors.push(message.params.exceptionDetails.text);
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' '));
    }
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

  async function click(selector) {
    const clicked = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.click();
      return true;
    })()`);
    if (!clicked) throw new Error(`Tombol tidak ditemukan: ${selector}`);
    await sleep(200);
  }

  async function waitForOutput(pattern, timeout = 120000) {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      const state = await evaluate(`({
        output: document.querySelector('[data-godot-console]')?.innerText || '',
        status: document.querySelector('[data-godot-status]')?.textContent.trim() || ''
      })`);
      if (pattern.test(state.output)) return state;
      if (/Error|timeout/i.test(state.status)) {
        throw new Error(`Runtime gagal (status: ${state.status})\n${state.output}`);
      }
      await sleep(400);
    }
    throw new Error(`Timeout menunggu output ${pattern}`);
  }

  function assert(condition, message) {
    if (!condition) throw new Error(`ASSERT GAGAL: ${message}`);
    console.log(`  ✓ ${message}`);
  }

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: `${BASE}/#/playground/godot` });

  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await evaluate(`Boolean(document.querySelector('[data-godot-run]'))`)) break;
    await sleep(200);
  }

  const initial = await evaluate(`({
    iframes: document.querySelectorAll('.godot-frame').length,
    placeholder: !document.querySelector('[data-godot-placeholder]')?.hidden,
    status: document.querySelector('[data-godot-status]')?.textContent.trim()
  })`);
  assert(initial.iframes === 0, 'Runtime belum dimuat otomatis');
  assert(initial.placeholder, 'Placeholder runtime tampil');
  assert(initial.status === 'Belum dimuat', 'Status awal runtime benar');

  await click('[data-godot-run]');
  const first = await waitForOutput(/Halo dari Godot/);
  assert(/Halo dari Godot/.test(first.output), 'Godot boots dan menjalankan script pertama');
  assert(/Berjalan/.test(first.status), 'Status berjalan setelah script pertama');

  const secondCode = `extends Node2D

func _ready():
    print("Kode kedua berjalan!")
    queue_redraw()

func _draw():
    draw_rect(Rect2(220, 120, 200, 120), Color("#4ade80"))
`;
  await evaluate(`(() => {
    const textarea = document.querySelector('.godot-playground-page .editor-textarea');
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
    setter.call(textarea, ${JSON.stringify(secondCode)});
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await sleep(350);
  await click('[data-godot-run]');
  const second = await waitForOutput(/Kode kedua berjalan/);
  assert(/Kode kedua berjalan/.test(second.output), 'Script kedua dijalankan tanpa boot ulang');

  await click('[data-godot-fullscreen]');
  await sleep(400);
  const fullscreen = await evaluate(`(() => {
    const card = document.querySelector('.godot-frame-card');
    return {
      native: document.fullscreenElement === card,
      pseudo: card.classList.contains('is-pseudo-fullscreen'),
      label: document.querySelector('[data-godot-fullscreen]')?.textContent.trim(),
      pressed: document.querySelector('[data-godot-fullscreen]')?.getAttribute('aria-pressed'),
      cardHeight: card.getBoundingClientRect().height,
      viewportHeight: innerHeight
    };
  })()`);
  assert(fullscreen.native || fullscreen.pseudo, 'Fullscreen Godot viewport aktif');
  assert(/Keluar/.test(fullscreen.label), 'Label fullscreen berubah menjadi Keluar');
  assert(fullscreen.pressed === 'true', 'aria-pressed fullscreen bernilai true');
  assert(
    fullscreen.cardHeight >= fullscreen.viewportHeight - 2,
    'Kartu viewport memenuhi tinggi layar'
  );

  await click('[data-godot-fullscreen]');
  await sleep(400);
  const fullscreenOff = await evaluate(`({
    native: Boolean(document.fullscreenElement),
    pseudo: document.querySelector('.godot-frame-card').classList.contains('is-pseudo-fullscreen'),
    label: document.querySelector('[data-godot-fullscreen]')?.textContent.trim(),
    pressed: document.querySelector('[data-godot-fullscreen]')?.getAttribute('aria-pressed')
  })`);
  assert(!fullscreenOff.native && !fullscreenOff.pseudo, 'Fullscreen dapat ditutup');
  assert(/Fullscreen/.test(fullscreenOff.label), 'Label fullscreen kembali normal');
  assert(fullscreenOff.pressed === 'false', 'aria-pressed kembali false');

  await click('[data-godot-stop]');
  await sleep(300);
  const stopped = await evaluate(`({
    iframes: document.querySelectorAll('.godot-frame').length,
    placeholder: !document.querySelector('[data-godot-placeholder]')?.hidden,
    status: document.querySelector('[data-godot-status]')?.textContent.trim()
  })`);
  assert(stopped.iframes === 0, 'Iframe runtime dihapus saat Stop');
  assert(stopped.placeholder, 'Placeholder tampil lagi setelah Stop');
  assert(stopped.status === 'Dihentikan', 'Status Stop benar');

  assert(consoleErrors.length === 0, `Tidak ada error JavaScript${consoleErrors.length ? `: ${consoleErrors.join(' | ')}` : ''}`);

  console.log('\nSemua tes Godot Web runtime lulus.');
  ws.close();
  chromeProcess.kill();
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
