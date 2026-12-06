/* Pemeriksaan header keamanan, isolasi origin, MIME, dan allowlist static server. */
const APP = process.env.APP_BASE || 'http://localhost:4173';
const RUNTIME = process.env.RUNTIME_BASE || 'http://127.0.0.1:4174';

let failures = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
  } else {
    failures += 1;
    console.error(`  ✖ ${message}`);
  }
}

async function get(url, options = {}) {
  return fetch(url, { redirect: 'manual', ...options });
}

// Server lokal menolak dengan 404; Cloudflare WAF mengembalikan 403.
function denied(response) {
  return response.status === 403 || response.status === 404;
}

async function main() {
  console.log('App origin');
  const app = await get(`${APP}/`);
  assert(app.status === 200, 'app root merespons 200');
  const csp = app.headers.get('content-security-policy') || '';
  assert(/frame-ancestors 'none'/.test(csp), 'app CSP memblokir framing');
  assert(/script-src 'self'/.test(csp), 'app CSP hanya mengizinkan script self');
  assert(!/'unsafe-eval'/.test(csp), 'app CSP tidak mengizinkan unsafe-eval');
  assert(csp.includes(RUNTIME), 'app CSP mengizinkan origin runtime');
  assert(app.headers.get('x-content-type-options') === 'nosniff', 'app nosniff');
  assert(app.headers.get('x-frame-options') === 'DENY', 'app X-Frame-Options DENY');
  assert(/strict-origin-when-cross-origin/.test(app.headers.get('referrer-policy') || ''), 'app Referrer-Policy');
  assert(/camera=\(\)/.test(app.headers.get('permissions-policy') || ''), 'app Permissions-Policy');
  assert(/frame-src/.test(csp), 'app CSP memiliki frame-src');

  const appHtml = await app.text();
  assert(/name="godot-runtime-origin"/.test(appHtml), 'meta origin runtime ada');
  assert(appHtml.includes(RUNTIME.replace(/^https?:/, '')), 'meta runtime dev menunjuk origin terisolasi');

  const productionMatch = appHtml.match(/data-production="([^"]+)"/);
  assert(Boolean(productionMatch), 'meta origin runtime production ada');
  if (productionMatch) {
    let productionOrigin = '';
    try {
      productionOrigin = new URL(productionMatch[1]).origin;
    } catch (error) {
      /* URL tidak valid */
    }
    assert(/^https:\/\//.test(productionMatch[1]), 'origin runtime production memakai HTTPS');
    assert(Boolean(productionOrigin) && productionOrigin !== APP, 'origin runtime production terpisah dari app');
    assert(
      !/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(productionMatch[1]),
      'origin runtime production bukan loopback'
    );
  }
  assert(/data-production-host="[^"]+"/.test(appHtml), 'host app production terkonfigurasi');

  const appHead = await get(`${APP}/`, { method: 'HEAD' });
  assert(appHead.status === 200, 'HEAD app root didukung');

  const appPost = await get(`${APP}/`, { method: 'POST' });
  assert(appPost.status === 405, 'POST ditolak di app origin');

  console.log('Runtime origin');
  const host = await get(`${RUNTIME}/godot-runner/host.html`);
  assert(host.status === 200, 'runtime host merespons 200');
  const runtimeCsp = host.headers.get('content-security-policy') || '';
  assert(/frame-ancestors 'self'/.test(runtimeCsp), 'runtime CSP mengizinkan wrapper self');
  assert(runtimeCsp.includes(APP), 'runtime CSP mengizinkan app sebagai ancestor');
  assert(/wasm-unsafe-eval/.test(runtimeCsp), 'runtime CSP mengizinkan WebAssembly');
  assert(!/'unsafe-eval'/.test(runtimeCsp), 'runtime CSP tidak mengizinkan unsafe-eval');
  assert(host.headers.get('x-content-type-options') === 'nosniff', 'runtime nosniff');
  assert(!host.headers.get('x-frame-options'), 'runtime tidak memakai XFO yang konflik');
  assert(/no-referrer/.test(host.headers.get('referrer-policy') || ''), 'runtime Referrer-Policy no-referrer');

  const build = await get(`${RUNTIME}/godot-runner/build/index.html`);
  assert(build.status === 200, 'build Godot tersedia di runtime origin');
  const wasm = await get(`${RUNTIME}/godot-runner/build/index.wasm`, { method: 'HEAD' });
  assert(wasm.status === 200, 'wasm tersedia');
  assert(wasm.headers.get('content-type') === 'application/wasm', 'wasm MIME application/wasm');
  const pck = await get(`${RUNTIME}/godot-runner/build/index.pck`, { method: 'HEAD' });
  assert(pck.status === 200, 'pck tersedia');
  assert(/application\/octet-stream/.test(pck.headers.get('content-type') || ''), 'pck MIME octet-stream');

  console.log('Path traversal & origin separation');
  assert(denied(await get(`${APP}/.git/HEAD`)), '.git ditolak di app origin');
  assert(denied(await get(`${APP}/README.md`)), 'source README tidak diekspos');
  assert(denied(await get(`${APP}/godot-runner/build/index.html`)), 'runtime tidak diekspos di app origin');
  assert(denied(await get(`${APP}/assets/%2e%2e/README.md`)), 'encoded traversal ditolak');
  assert(denied(await get(`${APP}/assets/../README.md`)), 'traversal ditolak');
  assert(denied(await get(`${RUNTIME}/index.html`)), 'app tidak diekspos di runtime origin');
  assert(denied(await get(`${RUNTIME}/assets/js/app.js`)), 'assets app tidak diekspos di runtime origin');
  assert(denied(await get(`${RUNTIME}/.git/HEAD`)), '.git ditolak di runtime origin');

  if (failures > 0) {
    console.error(`\n${failures} pemeriksaan keamanan gagal.`);
    process.exit(1);
  }
  console.log('\nSemua pemeriksaan keamanan lulus.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
