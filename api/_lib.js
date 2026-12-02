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

/* ---------- taller: folios de reparación ---------- */
// Etapas en orden (mismo patrón que RepairDesk/RepairShopr). «cancelado» queda fuera del avance.
// «refaccion» se muestra como «Esperando componente». El cliente solo rastrea desde que deja el equipo (CLIENT_STAGES).
const STAGES = ['agendado', 'recibido', 'diagnostico', 'refaccion', 'reparacion', 'listo', 'entregado'];
const CLIENT_STAGES = ['recibido', 'diagnostico', 'refaccion', 'reparacion', 'listo', 'entregado'];
const folio = (n) => 'OR-' + String(n).padStart(4, '0');
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const iso = (d) => (d ? new Date(d).toISOString() : null);
// la etapa «autorización» se quitó (28-nov): un folio que la tenga se trata como «en diagnóstico»
const stOf = (s) => (s === 'autorizacion' ? 'diagnostico' : s);
// Vista completa para el panel
const rowRepair = (r) => ({
  id: r.id, num: r.num, folio: folio(r.num), token: r.token, customer: r.customer, phone: r.phone, device: r.device || {},
  issue: r.issue, ai: r.ai || null, appt: iso(r.appt), apptOk: r.appt_ok, status: stOf(r.status), history: r.history || [],
  finalDiag: r.final_diag, quote: r.quote == null ? null : Number(r.quote), quoteNote: r.quote_note, eta: iso(r.eta),
  notes: r.notes, channel: r.channel, demo: !!r.demo, date: iso(r.created_at), updated: iso(r.updated_at)
});
// Nombre de pila para saludos y avisos: «Don Chucho Pech» → «Don Chucho» (no solo «Don»)
const firstName = (n) => { const w = String(n || '').trim().split(/\s+/); return (/^(don|doña|dona|sr|sra|srta|señor|señora|lic|ing|dr|dra|profe?|mtro|mtra)\.?$/i.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0]) || ''; };
// Vista pública del rastreo: sin teléfono, sin notas privadas, solo el nombre de pila
const publicRepair = (r) => ({
  folio: folio(r.num), name: firstName(r.customer), device: r.device || {}, issue: r.issue,
  status: stOf(r.status), history: (r.history || []).map((h) => Object.assign({}, h, { s: stOf(h.s) })).filter((h) => CLIENT_STAGES.includes(h.s)).map((h) => ({ s: h.s, at: h.at, note: h.note || '' })),
  appt: iso(r.appt), apptOk: r.appt_ok, finalDiag: r.final_diag, quote: r.quote == null ? null : Number(r.quote),
  quoteNote: r.quote_note, eta: iso(r.eta), date: iso(r.created_at), updated: iso(r.updated_at),
  base: r.ai && r.ai.summary ? { summary: r.ai.summary, est: r.ai.est || '' } : null
});

// Avisos por WhatsApp con CallMeBot (gratis, uso personal). Números y claves viven en private_kv «notify»:
// [{name, phone, key, on}]. Nunca detiene la operación: si falla, el folio ya quedó en el panel.
async function notify(text, ms) {
  let list = [];
  try { const r = await sql()`select v from private_kv where k = 'notify'`; list = (r[0] && Array.isArray(r[0].v) ? r[0].v : []).filter((x) => x && x.on !== false && x.phone && x.key); } catch (e) { return []; }
  return Promise.all(list.slice(0, 5).map(async (x) => {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 6500); // la función dura máx. 10 s
    try {
      const u = 'https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent('+' + x.phone) + '&apikey=' + encodeURIComponent(x.key) + '&text=' + encodeURIComponent(text);
      const r = await fetch(u, { signal: ac.signal });
      return { name: x.name || x.phone, ok: r.ok };
    } catch (e) { return { name: x.name || x.phone, ok: false }; } finally { clearTimeout(t); }
  }));
}

// Fotos del cliente (asistente): data URL JPEG/WebP, ≤ 350 KB, y que el contenido sea de verdad JPEG/WebP (no solo la etiqueta).
function photoData(u) {
  const m = /^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(u || ''));
  if (!m || m[2].length > 820000) return null;
  const buf = Buffer.from(m[2], 'base64');
  if (!buf.length || buf.length > 350000) return null;
  const jpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff, webp = buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP';
  if (m[1] === 'image/jpeg' ? !jpg : !webp) return null;
  return { mime: m[1], buf, url: u };
}
module.exports = { photoData, firstName, STAGES, CLIENT_STAGES, folio, str, rowRepair, publicRepair, notify, isJson, ipHash, sql, send, readBody, query, isAdmin, sessionCookie, clearCookie, passwordOk, rowItem, rowOrder, rowSale, loadContent, COLS, ID_RE };
