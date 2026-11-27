/* Vista local SIN base de datos: sirve el sitio y simula /api/site y /api/order con js/defaults.js.
   Solo para revisar diseño y flujos en la computadora. El sitio real usa scripts/dev-server.js + Neon.
   Uso: node tools/vista-local.js [puerto]  →  http://localhost:4180   (PRECIOS=1 pone precios de prueba) */
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = Number(process.argv[2]) || 4180;
const DEF = JSON.parse(JSON.stringify(require('../js/defaults.js')));
if (process.env.PRECIOS) DEF.products.forEach((p, i) => { p.price = 99 + i * 50; }); // solo para probar el carrito
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
// mismos encabezados que en producción (vercel.json → «/(.*)»), para que la prueba detecte si la CSP bloquea algo
const HDRS = Object.assign({}, ...((require('../vercel.json').headers || []).filter((h) => h.source === '/(.*)').flatMap((h) => h.headers).map((h) => ({ [h.key]: h.value }))));
let num = 100; const ORD = [];
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/site') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify(DEF)); }
  if (u.pathname === '/api/hit') { res.writeHead(204); return res.end(); }
  // panel simulado en memoria (contraseña: admin). Solo para revisar pantallas y flujos; no valida como el servidor real.
  if (u.pathname === '/api/auth') {
    const json = (o, h) => { res.writeHead(200, Object.assign({ 'Content-Type': 'application/json' }, h || {})); res.end(JSON.stringify(o)); };
    if (req.method === 'GET') return json({ admin: /vl_admin=1/.test(req.headers.cookie || '') });
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
      let d = {}; try { d = JSON.parse(b || '{}'); } catch (e) {}
      if (d.action === 'logout') return json({ ok: true }, { 'Set-Cookie': 'vl_admin=; Path=/; Max-Age=0' });
      if (d.password === 'admin') return json({ ok: true }, { 'Set-Cookie': 'vl_admin=1; Path=/' });
      res.writeHead(401, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: 'Contraseña incorrecta' }));
    }); return;
  }
  if (u.pathname === '/api/admin') {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
      let d = {}; try { d = JSON.parse(b || '{}'); } catch (e) {} const ok = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
      if (!/vl_admin=1/.test(req.headers.cookie || '')) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'Inicia sesión' })); }
      if (d.action === 'data' || d.action === 'backup') return ok(Object.assign({}, DEF, { orders: ORD, sales: [] }));
      if (d.action === 'settings') { DEF.settings = d.settings; return ok({ ok: true, settings: d.settings }); }
      if (d.action === 'save') { const L = DEF[d.col], i = L.findIndex((x) => x.id === d.item.id); if (i >= 0) L[i] = d.item; else L.push(d.item); return ok({ ok: true, item: d.item }); }
      if (d.action === 'delete') { DEF[d.col] = DEF[d.col].filter((x) => x.id !== d.id); return ok({ ok: true }); }
      if (d.action === 'stats') { const z = { visit: 0, goal: 0, wa: 0, view: 0, orders: 0 }, hoy = new Date().toISOString().slice(0, 10); return ok({ days: d.days || 7, since: hoy, today: hoy, compare: { cur: z, prev: z }, cur: z, prev: z, perDay: [], views: [], wa: [], ref: [], prod: [], hora: [], disp: [] }); }
      return ok({ ok: true });
    }); return;
  }
  if (u.pathname === '/api/order' && req.method === 'POST') {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
      let d = {}; try { d = JSON.parse(b || '{}'); } catch (e) {}
      const items = (d.items || []).map((i) => { const p = DEF.products.find((x) => x.id === i.id); return p && { id: i.id, q: i.q, name: p.name, price: p.price }; }).filter(Boolean);
      const o = { id: 'o' + (++num), num, customer: d.customer, note: d.note, items, total: items.reduce((a, i) => a + i.price * i.q, 0), status: 'nuevo', created_at: new Date().toISOString() };
      ORD.unshift(o); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o));
    }); return;
  }
  let f; try { f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname))); } catch (e) { res.writeHead(400); return res.end('no'); }
  // solo archivos del sitio: nada fuera de la carpeta, ni ocultos (.git, .env), ni código del servidor
  const rel = f.slice(ROOT.length).split(path.sep);
  if (!f.startsWith(ROOT + path.sep) || rel.some((x) => x.startsWith('.')) || ['api', 'scripts', 'db', 'node_modules', 'tools', 'tests'].includes(rel[1]) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }, HDRS)); fs.createReadStream(f).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log('Orange (vista local) en http://localhost:' + PORT));
