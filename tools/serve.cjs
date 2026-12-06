/* Server statis development dengan dua origin: app (4173) dan Godot runtime (4174). */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = fs.realpathSync(path.resolve(__dirname, '..'));
const APP_PORT = Number(process.env.PORT || 4173);
const RUNTIME_PORT = Number(process.env.RUNTIME_PORT || 4174);
const APP_ORIGINS = [`http://localhost:${APP_PORT}`, `http://127.0.0.1:${APP_PORT}`];
const RUNTIME_ORIGINS = [`http://localhost:${RUNTIME_PORT}`, `http://127.0.0.1:${RUNTIME_PORT}`];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
  '.pck': 'application/octet-stream'
};

const APP_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data:",
  "connect-src 'self' https://fonts.googleapis.com https://fonts.gstatic.com",
  `frame-src 'self' ${RUNTIME_ORIGINS.join(' ')}`
].join('; ');

const RUNTIME_CSP = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  `frame-ancestors 'self' ${APP_ORIGINS.join(' ')}`,
  "form-action 'none'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self' blob:",
  "frame-src 'self'",
  "media-src 'self' blob:"
].join('; ');

const PERMISSIONS_POLICY = 'camera=(), microphone=(), geolocation=(), payment=(), usb=()';

function headersFor(role) {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-XSS-Protection': '0',
    'Referrer-Policy': role === 'app' ? 'strict-origin-when-cross-origin' : 'no-referrer',
    'Permissions-Policy': PERMISSIONS_POLICY,
    // Runtime sengaja boleh di-frame oleh app pada origin berbeda (dikontrol CSP).
    'Cross-Origin-Resource-Policy': role === 'app' ? 'same-origin' : 'cross-origin',
    'Content-Security-Policy': role === 'app' ? APP_CSP : RUNTIME_CSP
  };
  if (role === 'app') {
    headers['X-Frame-Options'] = 'DENY';
    headers['Cross-Origin-Opener-Policy'] = 'same-origin';
  }
  return headers;
}

function isAllowed(rel, role) {
  if (!rel || rel === '..' || rel.startsWith('../') || path.isAbsolute(rel)) return false;
  if (rel.split('/').some((segment) => segment.startsWith('.'))) return false;

  if (role === 'app') {
    return rel === 'index.html' || rel.startsWith('assets/');
  }
  return rel === 'godot-runner/host.html' || rel.startsWith('godot-runner/build/');
}

function send(res, status, headers, body, method) {
  res.writeHead(status, headers);
  if (method === 'HEAD') res.end();
  else res.end(body);
}

function replyError(res, status, role, method) {
  const headers = Object.assign(
    { 'Content-Type': 'text/plain; charset=utf-8' },
    headersFor(role)
  );
  if (status === 405) headers.Allow = 'GET, HEAD';
  send(res, status, headers, status === 404 ? 'Not found' : 'Forbidden', method);
}

function handle(req, res, role) {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    replyError(res, 405, role, method);
    return;
  }

  let urlPath;
  try {
    urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (error) {
    replyError(res, 400, role, method);
    return;
  }
  if (!urlPath || urlPath.includes('\0')) {
    replyError(res, 400, role, method);
    return;
  }
  if (urlPath === '/') urlPath = '/index.html';

  const filePath = path.resolve(ROOT, `.${urlPath}`);
  const rel = path.relative(ROOT, filePath).split(path.sep).join('/');
  if (!isAllowed(rel, role)) {
    replyError(res, 404, role, method);
    return;
  }

  fs.realpath(filePath, (realError, realPath) => {
    if (realError) {
      replyError(res, 404, role, method);
      return;
    }
    const realRel = path.relative(ROOT, realPath).split(path.sep).join('/');
    if (!isAllowed(realRel, role)) {
      replyError(res, 404, role, method);
      return;
    }

    fs.readFile(realPath, (readError, data) => {
      if (readError) {
        replyError(res, 404, role, method);
        return;
      }
      const headers = Object.assign(
        {
          'Content-Type': TYPES[path.extname(realPath).toLowerCase()] || 'application/octet-stream',
          'Content-Length': data.length
        },
        headersFor(role)
      );
      send(res, 200, headers, data, method);
    });
  });
}

function start(port, role) {
  const server = http.createServer((req, res) => handle(req, res, role));
  server.on('error', (error) => {
    console.error(`[${role}] gagal listen di ${port}: ${error.message}`);
    process.exitCode = 1;
  });
  server.listen(port, () => {
    console.log(`GodotQuest ${role}: http://localhost:${port}`);
  });
  return server;
}

start(APP_PORT, 'app');
start(RUNTIME_PORT, 'runtime');
