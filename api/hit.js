// POST /api/hit — registra estadísticas anónimas (totales por día, hora del centro de México). Sin cookies ni datos personales.
// Siempre responde 204: nunca afecta al visitante. No cuenta al dueño con sesión, robots ni envíos raros.
const { sql, isAdmin, ID_RE, ipHash } = require('./_lib');

const VIEWS = ['home', 'reparacion', 'tienda', 'novedades', 'contacto', 'noticia'];
const WA = ['cotizador', 'asistente', 'cta', 'reparaciones', 'tienda', 'producto', 'pedido', 'tecnico', 'nota', 'contacto', 'pie', 'otro'];
const REF = ['google', 'facebook', 'instagram', 'tiktok', 'whatsapp', 'directo', 'otro'];
// robots conocidos (sin «bot» suelto: hay celulares reales como CUBOT_X50)
const BOT = /(googlebot|bingbot|yandexbot|duckduckbot|baiduspider|applebot|petalbot|ahrefsbot|semrushbot|mj12bot|dotbot|telegrambot|twitterbot|slackbot|discordbot|linkedinbot|facebookexternalhit|facebookcatalog|whatsapp\/|bytespider|gptbot|claudebot|ccbot|amazonbot|crawler|spider|slurp|headlesschrome|lighthouse|pagespeed|curl\/|wget\/|python-requests|python-urllib|node-fetch|axios\/|go-http-client)/i;
// tope por conexión y día, en memoria de cada instancia (mejor esfuerzo: alto, para no afectar a quienes comparten la IP de datos móviles)
const CAP = new Map(); let capDay = '';
function capOk(req, kind, n) {
  const day = new Date().toISOString().slice(0, 10); if (day !== capDay || CAP.size > 50000) { CAP.clear(); capDay = day; }
  const k = ipHash(req) + kind, used = CAP.get(k) || 0, max = kind === 'view' ? 3000 : 600;
  if (used + n > max) return false; CAP.set(k, used + n); return true;
}

function valid(kind, key) {
  if (kind === 'visit') return key === 'all';
  if (kind === 'goal') return key === 'contacto';
  if (kind === 'view') return VIEWS.includes(key);
  if (kind === 'wa') return WA.includes(key);
  if (kind === 'ref') return REF.includes(key);
  if (kind === 'prod') return ID_RE.test(key) && key.length <= 40;
  if (kind === 'hora') return key === 'x';   // la hora (0–23, centro de México) la pone el servidor
  if (kind === 'disp') return key === 'movil' || key === 'compu';
  return false;
}

async function rawBody(req) {
  if (typeof req.body === 'string') return req.body.slice(0, 8193);
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return JSON.stringify(req.body).slice(0, 8193);
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 8192) return ''; chunks.push(c); }
  return Buffer.concat(chunks).toString('utf8');
}

module.exports = async (req, res) => {
  res.statusCode = 204; res.setHeader('Cache-Control', 'no-store');
  try {
    const ua = String(req.headers['user-agent'] || ''), origin = String(req.headers.origin || ''), host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
    if (req.method !== 'POST' || !ua || isAdmin(req) || BOT.test(ua)) return res.end();
    // solo desde la propia página (sin Origin, u Origin «null», se acepta)
    const h1 = host.split(',')[0].trim().toLowerCase().replace(/:(443|80)$/, '');
    if (origin && origin !== 'null' && h1) { let oh = ''; try { oh = new URL(origin).host.toLowerCase(); } catch (e) {} if (oh !== h1) return res.end(); }
    const raw = await rawBody(req); if (!raw || raw.length > 8192) return res.end();
    const b = JSON.parse(raw), list = Array.isArray(b && b.e) ? b.e.slice(0, 30) : [];
    const agg = new Map();
    for (const ev of list) {
      if (!Array.isArray(ev)) continue;
      const kind = String(ev[0] || ''), key = String(ev[1] || ''), n = Math.min(20, Math.max(1, parseInt(ev[2], 10) || 1));
      if (!valid(kind, key)) continue;
      const k = kind + '\u0000' + key; agg.set(k, Math.min(20, (agg.get(k) || 0) + n));
    }
    if (!agg.size) return res.end();
    const rows = [...agg].map(([k, n]) => { const [kind, key] = k.split('\u0000'); return { kind, key, n }; }).filter((r) => capOk(req, r.kind, r.n));
    if (!rows.length) return res.end();
    // un solo envío a la base; los productos deben existir (activos u ocultos)
    await sql()`insert into stats_daily (day, kind, key, n)
      select (now() at time zone 'America/Mexico_City')::date, e.kind,
        case when e.kind = 'hora' then extract(hour from now() at time zone 'America/Mexico_City')::int::text else e.key end, e.n
      from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as e(kind text, key text, n int)
      where e.kind <> 'prod' or exists (select 1 from items i where i.col = 'products' and i.id = e.key)
      on conflict (day, kind, key) do update set n = stats_daily.n + excluded.n`;
  } catch (e) { console.error('hit', e.message); }
  res.end();
};
