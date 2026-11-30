// Minimal static server for Azure App Service (Linux). Serves the Vite build under BASE_PATH.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE_PATH = '/ej2-syncfusion-ads-dashboard';
const ROOT = resolve(fileURLToPath(new URL('./dist', import.meta.url)));
const PORT = process.env.PORT || process.env.WEBSITES_PORT || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'X-Content-Type-Options': 'nosniff', ...headers });
  res.end(body);
}

function serveFile(req, res, file, cache) {
  res.writeHead(200, {
    'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Length': statSync(file).size,
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
}

createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method Not Allowed', { Allow: 'GET, HEAD' });

  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return send(res, 400, 'Bad Request');
  }
  let path;
  try {
    path = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, 'Bad Request');
  }

  // Health probe for App Service / load balancer.
  if (path === '/healthz') return send(res, 200, 'ok');

  // Redirect "/" and "/base" to "/base/" (relative, so it works behind the load balancer's host).
  if (path === '/' || path === BASE_PATH) return send(res, 301, '', { Location: BASE_PATH + '/' + url.search });

  if (!path.startsWith(BASE_PATH + '/')) return send(res, 404, 'Not Found');

  const rel = path.slice(BASE_PATH.length + 1);
  const file = normalize(join(ROOT, rel));
  if (file !== ROOT && !file.startsWith(ROOT + sep)) return send(res, 403, 'Forbidden');

  if (rel && existsSync(file) && statSync(file).isFile()) {
    // Vite emits content-hashed files under assets/, safe to cache long-term.
    return serveFile(req, res, file, rel.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'no-cache');
  }

  // A missing file with an extension is a real 404; anything else falls back to the SPA shell.
  if (extname(rel)) return send(res, 404, 'Not Found');
  const index = join(ROOT, 'index.html');
  if (!existsSync(index)) return send(res, 500, 'Build output missing. Run "npm run build".');
  serveFile(req, res, index, 'no-cache');
}).listen(PORT, () => console.log(`Serving ${BASE_PATH}/ on port ${PORT}`));
