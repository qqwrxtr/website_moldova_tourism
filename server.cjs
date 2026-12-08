// Lina's Tour: a small static server with no dependencies.
//   node server.cjs           then open http://localhost:3000
//   PORT=8080 node server.cjs
// The site uses ES modules and an external icon sprite, so it has to be served
// over http; opening the files straight from disk will not work. Everything is
// sent no-cache, so a reload always shows the files as they are on disk.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.woff2': 'font/woff2',
};
const PRIVATE = ['design', 'tools', 'node_modules', '.git'];

function send(res, status, file) {
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
  fs.createReadStream(file).pipe(res);
}

http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch (_) { res.writeHead(400).end(); return; }
  const file = path.normalize(path.join(ROOT, rel));
  const relPath = path.relative(ROOT, file);
  const parts = relPath.split(path.sep);
  // never serve outside the site, the tooling, dotfiles, or the root's own server files
  const rootFile = parts.length === 1 && /\.(js|json|md)$/i.test(relPath);
  if (relPath.startsWith('..') || path.isAbsolute(relPath) || PRIVATE.includes(parts[0]) || parts.some((p) => p.startsWith('.')) || rootFile) {
    send(res, 404, path.join(ROOT, '404.html'));
    return;
  }
  fs.stat(file, (err, st) => {
    if (!err && st.isDirectory()) {
      if (!rel.endsWith('/')) { res.writeHead(301, { Location: `${rel}/` }).end(); return; }
      const index = path.join(file, 'index.html');
      fs.access(index, (e) => (e ? send(res, 404, path.join(ROOT, '404.html')) : send(res, 200, index)));
      return;
    }
    if (err) { send(res, 404, path.join(ROOT, '404.html')); return; }
    send(res, 200, file);
  });
}).listen(PORT, () => console.log(`Lina's Tour: http://localhost:${PORT}`));
