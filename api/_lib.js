// Utilidades compartidas de las funciones serverless (Vercel, Node).
// Variables de entorno: DATABASE_URL (Neon), ADMIN_PASSWORD, SESSION_SECRET.
const crypto = require('crypto');
const { neon } = require('@neondatabase/serverless');

let _sql;
const sql = () => _sql || (_sql = neon(process.env.DATABASE_URL));

const COLS = ['posts', 'plans', 'products', 'facilities', 'trainers'];
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

function send(res, status, body, headers) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  for (const [k, v] of Object.entries(headers || {})) res.setHeader(k, v);
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null && req.body !== '') {
    return typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  }
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 4_000_000) throw new Error('BODY_GRANDE'); chunks.push(c); }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

// Solo JSON: un formulario de otro sitio (text/plain) no puede mandar pedidos ni intentos de entrada sin preflight CORS.
const isJson = (req) => /^application\/json\b/i.test(String(req.headers['content-type'] || ''));

const query = (req) => Object.fromEntries(new URL(req.url, 'http://x').searchParams);

/* ---------- sesión del administrador (cookie firmada HMAC, sin datos personales) ---------- */
const COOKIE = 'tf_admin';
const TTL = 7 * 24 * 3600; // 7 días
// La llave incluye la contraseña: al cambiar ADMIN_PASSWORD se cierran todas las sesiones abiertas.
const sign = (v) => crypto.createHmac('sha256', (process.env.SESSION_SECRET || '') + '|' + crypto.createHash('sha256').update(process.env.ADMIN_PASSWORD || '').digest('hex')).update(v).digest('base64url');
function makeToken() { const exp = String(Math.floor(Date.now() / 1000) + TTL); return exp + '.' + sign(exp); }
function isAdmin(req) {
  const m = String(req.headers.cookie || '').match(/(?:^|;\s*)tf_admin=([^;]+)/);
  if (!m || !process.env.SESSION_SECRET) return false;
  const [exp, sig] = m[1].split('.');
  if (!exp || !sig) return false;
  const good = sign(exp);
  const a = Buffer.from(sig), g = Buffer.from(good);
  if (a.length !== g.length || !crypto.timingSafeEqual(a, g)) return false;
  return Number(exp) > Date.now() / 1000;
}
const secure = (req) => (String(req.headers['x-forwarded-proto'] || '').includes('https') ? '; Secure' : '');
const sessionCookie = (req) => `${COOKIE}=${makeToken()}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${TTL}${secure(req)}`;
const clearCookie = (req) => `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure(req)}`;
function passwordOk(p) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real) return false;
  const a = crypto.createHash('sha256').update(String(p || '')).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

/* ---------- formas de datos que espera el navegador ---------- */
const rowItem = (r) => Object.assign({}, r.data, { id: r.id });
const rowOrder = (r) => ({
  id: r.id, num: String(r.num).padStart(4, '0'), customer: r.customer, note: r.note,
  items: r.items, total: Number(r.total), status: r.status, stockDone: r.stock_done, demo: !!r.demo,
  date: new Date(r.created_at).toISOString(), deliveredAt: r.delivered_at ? new Date(r.delivered_at).toISOString() : null
});
const rowSale = (r) => ({ id: r.id, date: new Date(r.created_at).toISOString(), concept: r.concept, amount: Number(r.amount), method: r.method });

async function loadContent(all) {
  const db = sql();
  const [st, rows] = await Promise.all([
    db`select data from settings where id = 1`,
    db`select col, id, data from items order by col, sort, updated_at desc`
  ]);
  const out = { settings: st[0] ? st[0].data : {}, posts: [], plans: [], products: [], facilities: [], trainers: [] };
  for (const r of rows) {
    const it = rowItem(r);
    // al público solo lo visible
    if (!all && (r.col === 'posts' || r.col === 'plans' || r.col === 'products') && !it.active) continue;
    out[r.col].push(it);
  }
  return out;
}

const ipHash = (req) => crypto.createHash('sha256').update(String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim() + (process.env.SESSION_SECRET || '')).digest('hex').slice(0, 24);

module.exports = { isJson, ipHash, sql, send, readBody, query, isAdmin, sessionCookie, clearCookie, passwordOk, rowItem, rowOrder, rowSale, loadContent, COLS, ID_RE };
