/* Vista local SIN base de datos: sirve el sitio y simula /api/site y /api/order con js/defaults.js.
   Solo para revisar diseño y flujos en la computadora. El sitio real usa scripts/dev-server.js + Neon.
   Uso: node tools/vista-local.js [puerto]  →  http://localhost:4180   (PRECIOS=1 carga productos y publicaciones de prueba) */
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = Number(process.argv[2]) || 4180;
const DEF = JSON.parse(JSON.stringify(require('../js/defaults.js')));
// PRECIOS=1: productos y publicaciones DE PRUEBA (tests/datos-prueba.js) para probar tienda, carrito y novedades.
// Sin PRECIOS se ve el sitio tal como queda sin cargar nada (tienda y novedades vacías).
if (process.env.PRECIOS) { const T = require('../tests/datos-prueba.js'); DEF.products = T.products.map((p, i) => Object.assign({}, p, { price: 99 + i * 50 })); DEF.posts = T.posts; }
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
// mismos encabezados que en producción (vercel.json → «/(.*)»), para que la prueba detecte si la CSP bloquea algo
const HDRS = Object.assign({}, ...((require('../vercel.json').headers || []).filter((h) => h.source === '/(.*)').flatMap((h) => h.headers).map((h) => ({ [h.key]: h.value }))));
let num = 100; const ORD = [];
// taller simulado en memoria (folios, rastreo, avisos). IA=1 simula respuestas del asistente; sin IA=1, modo guiado.
let rnum = 41; const REP = []; let NOTIFY = []; const PH = {}; let phn = 0; const IMG = {}; let imgn = 0; // fotos del cliente en memoria
const firstName = (n) => { const w = String(n || '').trim().split(/\s+/); return (/^(don|doña|dona|sr|sra|srta|señor|señora|lic|ing|dr|dra|profe?|mtro|mtra)\.?$/i.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0]) || ''; };
const folio = (n) => 'OR-' + String(n).padStart(4, '0');
const pub = (r) => ({ folio: folio(r.num), name: firstName(r.customer), device: r.device, issue: r.issue, status: r.status === 'autorizacion' ? 'diagnostico' : r.status, history: r.history.filter((h) => h.s !== 'agendado' && h.s !== 'cancelado'), appt: r.appt, apptOk: r.apptOk, finalDiag: r.finalDiag || '', quote: r.quote == null ? null : r.quote, quoteNote: r.quoteNote || '', eta: r.eta || null, date: r.date, updated: r.updated, base: r.ai && r.ai.summary ? { summary: r.ai.summary, est: r.ai.est || '' } : null });
const body = (req, cb) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { let d = {}; try { d = JSON.parse(b || '{}'); } catch (e) {} cb(d); }); };
const jsend = (res, st, o) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  // flyers de prueba como si fueran imágenes subidas desde el panel (/api/img?id=…)
  if (u.pathname === '/api/img' && process.env.PRECIOS && /^flyer-\d$/.test(u.searchParams.get('id') || '')) { const f = path.join(ROOT, 'tests', 'flyers', u.searchParams.get('id') + '.webp'); if (!fs.existsSync(f)) { res.writeHead(404); return res.end('no'); } res.writeHead(200, { 'Content-Type': 'image/webp' }); return res.end(fs.readFileSync(f)); }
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
  // fotos del cliente (simuladas en memoria): GET /api/admin?photo=<id> solo con sesión
  if (u.pathname === '/api/img' && IMG[u.searchParams.get('id')]) { const p = IMG[u.searchParams.get('id')]; res.writeHead(200, { 'Content-Type': p.mime }); return res.end(p.buf); }
  if (u.pathname === '/api/admin' && req.method === 'GET') {
    if (!/vl_admin=1/.test(req.headers.cookie || '')) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'Inicia sesión' })); }
    const p = PH[u.searchParams.get('photo') || ''];
    if (!p) { res.writeHead(404, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'Esa foto ya se borró' })); }
    res.writeHead(200, { 'Content-Type': p.mime, 'Cache-Control': 'private, no-store' }); return res.end(p.buf);
  }
  if (u.pathname === '/api/admin') {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
      let d = {}; try { d = JSON.parse(b || '{}'); } catch (e) {} const ok = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
      if (!/vl_admin=1/.test(req.headers.cookie || '')) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'Inicia sesión' })); }
      if (d.action === 'data' || d.action === 'backup') return ok(Object.assign({}, DEF, { orders: ORD, sales: [], repairs: REP }));
      if (d.action === 'repairSave') { const x = d.repair || {}; const now = new Date().toISOString(); let r = x.id && REP.find((y) => y.id === x.id);
        if (x.quote === '' || x.quote == null) x.quote = null; else x.quote = Number(x.quote);
        if (r) Object.assign(r, x, { updated: now }); else { r = Object.assign({ id: 'r' + (++rnum), num: rnum, folio: folio(rnum), token: require('crypto').randomBytes(16).toString('hex'), status: x.status || 'recibido', history: [{ s: x.status || 'recibido', at: now, note: '' }], channel: 'mostrador', date: now, updated: now, ai: null }, x, { id: 'r' + rnum }); REP.unshift(r); }
        return ok({ repair: r }); }
      if (d.action === 'repairStage') { const r = REP.find((y) => y.id === d.id); if (!r) return ok({ error: 'no' }); r.status = d.status; if (d.status === 'entregado') { (r.photos || []).forEach((id) => delete PH[id]); r.photos = []; } r.history = r.history.concat([{ s: d.status, at: new Date().toISOString(), note: d.note || '' }]); if (d.status !== 'agendado') r.apptOk = true; return ok({ repair: r }); }
      if (d.action === 'repairDel') { const i = REP.findIndex((y) => y.id === d.id); if (i >= 0) REP.splice(i, 1); return ok({ ok: true }); }
      if (d.action === 'notifyGet') return ok({ list: NOTIFY.map((x) => ({ name: x.name, phone: x.phone, on: x.on, hasKey: true, keyEnd: String(x.key).slice(-2) })) });
      if (d.action === 'notifySave') { NOTIFY = (d.list || []).map((x) => Object.assign({}, x, { key: x.key || '123456' })); return ok({ ok: true, list: NOTIFY.map((x) => ({ name: x.name, phone: x.phone, on: x.on !== false, hasKey: true, keyEnd: String(x.key).slice(-2) })) }); }
      if (d.action === 'notifyTest') return ok({ results: NOTIFY.map((x) => ({ name: x.name || x.phone, ok: true })) });
      // fotos del panel (en memoria): se sirven en /api/img?id=vl<n>, igual que las de la base
      if (d.action === 'upload') { const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(d.dataUrl || '')); if (!m) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'Imagen no válida' })); } const buf = Buffer.from(m[2], 'base64'); if (buf.length > 1500000) { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: 'La imagen es demasiado pesada' })); } const id = 'vl' + (++imgn); IMG[id] = { mime: m[1], buf }; return ok({ url: '/api/img?id=' + id }); }
      if (d.action === 'settings') { DEF.settings = d.settings; return ok({ ok: true, settings: d.settings }); }
      if (d.action === 'save') { const L = DEF[d.col], i = L.findIndex((x) => x.id === d.item.id); if (i >= 0) L[i] = d.item; else L.push(d.item); return ok({ ok: true, item: d.item }); }
      if (d.action === 'delete') { DEF[d.col] = DEF[d.col].filter((x) => x.id !== d.id); return ok({ ok: true }); }
      if (d.action === 'stats') { const z = { visit: 0, goal: 0, wa: 0, view: 0, orders: 0 }, hoy = new Date().toISOString().slice(0, 10); return ok({ days: d.days || 7, since: hoy, today: hoy, compare: { cur: z, prev: z }, cur: z, prev: z, perDay: [], views: [], wa: [], ref: [], prod: [], hora: [], disp: [] }); }
      return ok({ ok: true });
    }); return;
  }
  if (u.pathname === '/api/asistente' && req.method === 'POST') return body(req, (d) => {
    if (!process.env.IA) return jsend(res, 503, { fallback: true, error: 'Asistente en modo guiado.' });
    const lastU = (d.messages || []).filter((x) => x.role === 'user').pop() || {};
    if (Array.isArray(lastU.images) && lastU.images.length) return jsend(res, 200, { reply: 'En la foto se ve el cristal estrellado en la esquina. Parece daño en la pantalla (display o touch). ¿Qué marca y modelo es?', chips: ['iPhone 13', 'Samsung A54', 'No sé el modelo'], products: [], diag: null, ready: false });
    const m = (d.messages || []).filter((x) => x.role === 'user').map((x) => x.content).join(' ').toLowerCase();
    const listo = /iphone|samsung|xiaomi|motorola/.test(m) && /pantalla|carga|bater|micr/.test(m);
    jsend(res, 200, listo ? { reply: 'Por lo que me cuentas, parece daño en la pantalla (display o touch). Suele quedar en 1 a 2 horas. Te recomiendo una mica templada para protegerla. ¿Agendamos tu revisión?', chips: ['Agendar revisión', 'Tengo otra duda'], products: ['x2', 'x1'],
      diag: { type: 'Celular', brand: 'Apple', model: 'iPhone 13', issue: 'Se le rompió la pantalla', summary: 'Probable daño en display y touch por caída.', probable: ['Display roto', 'Touch dañado'], urgency: 'media', est: '1 a 2 horas', service: 'r1' }, ready: true }
      : { reply: '¡Claro! ¿Qué equipo es y qué marca y modelo tiene?', chips: ['Celular', 'Tablet', 'Laptop'], products: [], diag: null, ready: false });
  });
  if (u.pathname === '/api/taller' && req.method === 'POST') return body(req, (d) => {
    if (d.action === 'crear') {
      const phone = String(d.phone || '').replace(/\D/g, '');
      if (!d.customer) return jsend(res, 400, { error: 'Escribe tu nombre.' });
      if (!/^\d{10}$/.test(phone)) return jsend(res, 400, { error: 'Escribe tu WhatsApp a 10 dígitos.' });
      const now = new Date().toISOString();
      const r = { id: 'r' + (++rnum), num: rnum, folio: folio(rnum), token: require('crypto').randomBytes(16).toString('hex'), customer: d.customer, phone, device: d.device || {}, issue: d.issue || '', ai: d.ai || null, appt: d.appt || null, apptOk: false, status: 'agendado', history: [{ s: 'agendado', at: now, note: '' }], finalDiag: '', quote: null, quoteNote: '', eta: null, notes: '', channel: 'asistente', date: now, updated: now };
      // fotos del asistente: mismas reglas que el servidor (JPEG/WebP, ≤ 350 KB, máx. 3)
      r.photos = (Array.isArray(d.photos) ? d.photos : []).slice(0, 3).map((x) => /^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(x || ''))).filter(Boolean)
        .map((mm) => ({ mime: mm[1], buf: Buffer.from(mm[2], 'base64') })).filter((p) => p.buf.length && p.buf.length <= 600000)
        .map((p) => { const id = 'ph' + (++phn); PH[id] = p; return id; });
      REP.unshift(r); return jsend(res, 200, { folio: folio(r.num), token: r.token, photos: (r.photos || []).length });
    }
    if (d.action === 'rastrear') {
      const r = d.token ? REP.find((x) => x.token === d.token) : REP.find((x) => x.num === Number(String(d.folio || '').replace(/\D/g, '')) && x.phone.slice(-4) === String(d.tel || ''));
      return r ? jsend(res, 200, pub(r)) : jsend(res, 404, { error: 'No encontramos ese folio con esos datos. Revisa el folio y los 4 dígitos.' });
    }
    jsend(res, 400, { error: 'Acción no válida' });
  });
  if (u.pathname === '/api/order' && req.method === 'POST') {
    let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
      let d = {}; try { d = JSON.parse(b || '{}'); } catch (e) {}
      const items = (d.items || []).map((i) => { const p = DEF.products.find((x) => x.id === i.id); return p && { id: i.id, q: i.q, name: p.name, price: p.price }; }).filter(Boolean);
      const o = { id: 'o' + (++num), num, customer: d.customer, note: d.note, items, total: items.reduce((a, i) => a + i.price * i.q, 0), status: 'nuevo', date: new Date().toISOString() };
      ORD.unshift(o); res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o));
    }); return;
  }
  let f; try { f = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname))); } catch (e) { res.writeHead(400); return res.end('no'); }
  // solo archivos del sitio: nada fuera de la carpeta, ni ocultos (.git, .env), ni código del servidor
  const rel = f.slice(ROOT.length).split(path.sep);
  if (!f.startsWith(ROOT + path.sep) || rel.some((x) => x.startsWith('.')) || ['api', 'scripts', 'db', 'node_modules', 'tools', 'tests'].includes(rel[1]) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('no'); }
  res.writeHead(200, Object.assign({ 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }, HDRS)); fs.createReadStream(f).pipe(res);
}).listen(PORT, '127.0.0.1', () => console.log('Orange (vista local) en http://localhost:' + PORT));
