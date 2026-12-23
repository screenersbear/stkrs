// THE ENGINE'S LITTLE WEB SERVER, on this Mac only (127.0.0.1). It serves the window's page and answers it. Every
// /api call carries the key the app was given at start, so nothing else on the Mac can flip a switch.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { shouldSqueeze } from './logic/squeeze.mjs';
import { addressOf, fileIn } from './logic/web-path.mjs';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon' };

export const sendJson = (res, code, body) => {
  res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
};

const readBody = (req) => new Promise((done) => {
  let text = '';
  req.on('data', (chunk) => { text += chunk; if (text.length > 30_000_000) req.destroy(); }); // a 20 MB file, as base64
  req.on('end', () => { try { done(JSON.parse(text || '{}')); } catch { done({}); } });
});

const worldOf = (req) => /(?:^|;\s*)bw-world=([a-f0-9]{16})/.exec(req.headers.cookie ?? '')?.[1] ?? '';

// routes: { 'GET /api/state': (body) => answer, ... }. An answer is { code?, body } or a plain object (200).
// routesFor (demo only): each browser gets its own made-up world, kept by a cookie, so browser tests running side by
// side never change each other's scraps.
export function startServer({ uiDir, routes, routesFor, token, port = 0, onReady }) {
  const server = createServer(async (req, res) => {
    const url = addressOf(req.url);
    if (!url) return sendJson(res, 404, { ok: false });
    const key = `${req.method} ${url.pathname}`;
    if (url.pathname.startsWith('/api/')) {
      // A photo shown in the page can't send a header, so a file may carry the key in its address (?k=) instead.
      const given = req.headers['x-bw-token'] ?? (key === 'GET /api/file' ? url.searchParams.get('k') : null);
      if (token && given !== token) return sendJson(res, 403, { ok: false, error: 'Wrong key.' });
      const route = (routesFor ? routesFor(worldOf(req)) : routes)[key];
      if (!route) return sendJson(res, 404, { ok: false, error: 'No such call.' });
      try {
        const got = await route(req.method === 'POST' ? await readBody(req) : Object.fromEntries(url.searchParams));
        if (got?.raw) {
          res.writeHead(200, { 'content-type': got.type, 'cache-control': 'private, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' });
          return res.end(got.raw);
        }
        return got && 'body' in got ? sendJson(res, got.code ?? 200, got.body) : sendJson(res, 200, got);
      } catch (error) {
        return sendJson(res, 500, { ok: false, error: String(error?.message ?? error) });
      }
    }
    const file = fileIn(uiDir, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!file) return sendJson(res, 404, { ok: false });
    try {
      const data = await readFile(file);
      const head = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' };
      if (routesFor && file.endsWith('index.html') && !worldOf(req)) head['set-cookie'] = `bw-world=${randomBytes(8).toString('hex')}; Path=/; SameSite=Strict`;
      head.vary = 'accept-encoding';
      const squeeze = shouldSqueeze(req.headers['accept-encoding'], head['content-type']);
      if (squeeze) head['content-encoding'] = 'gzip';
      res.writeHead(200, head);
      res.end(squeeze ? gzipSync(data) : data);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
    }
  });
  // When the port asked for is taken (another copy still closing), take any free one rather than not start.
  server.once('error', (error) => {
    if (error.code === 'EADDRINUSE' && port !== 0) server.listen(0, '127.0.0.1');
    else throw error;
  });
  server.on('listening', () => onReady?.(server.address().port));
  server.listen(port, '127.0.0.1');
  return server;
}
