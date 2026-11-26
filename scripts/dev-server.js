// Servidor local que imita Vercel: archivos estáticos + /api/<nombre> → api/<nombre>.js
// Uso: npm run dev  (puerto 3000 o PORT)
require('./env');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.mp4': 'video/mp4', '.md': 'text/plain; charset=utf-8' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const m = url.pathname.match(/^\/api\/([a-z-]+)$/);
  if (m) {
    const f = path.join(ROOT, 'api', m[1] + '.js');
    if (!fs.existsSync(f)) { res.statusCode = 404; return res.end('no existe'); }
    try { delete require.cache[require.resolve(f)]; await require(f)(req, res); } catch (e) { console.error(e); res.statusCode = 500; res.end('error'); }
    return;
  }
  let p = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
  if (!p) p = 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || /(^|[/\\])(api|scripts|db|node_modules)([/\\]|$)|\.env/.test(p) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.statusCode = 404; return res.end('No encontrado');
  }
  res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
  // rangos de bytes (el navegador los pide para video)
  const size = fs.statSync(file).size, rg = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  res.setHeader('Accept-Ranges', 'bytes');
  if (rg) {
    let a = rg[1] ? +rg[1] : size - (+rg[2] || 0), b = rg[1] && rg[2] ? Math.min(+rg[2], size - 1) : size - 1;
    if (!rg[1]) a = Math.max(0, a);
    if (a > b || a >= size) { res.statusCode = 416; res.setHeader('Content-Range', `bytes */${size}`); return res.end(); }
    res.statusCode = 206; res.setHeader('Content-Range', `bytes ${a}-${b}/${size}`); res.setHeader('Content-Length', b - a + 1);
    return fs.createReadStream(file, { start: a, end: b }).pipe(res);
  }
  res.setHeader('Content-Length', size);
  fs.createReadStream(file).pipe(res);
}).listen(process.env.PORT || 3000, () => console.log('http://localhost:' + (process.env.PORT || 3000)));
