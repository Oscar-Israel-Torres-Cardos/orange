// POST /api/admin — acciones del panel (requiere sesión). Cuerpo: {action, ...}.
//   data · save {col,item} · delete {col,id} · status {id,status} · saleAdd {concept,amount,method}
//   saleDel {id} · settings {settings} · upload {dataUrl}
const { sql, send, readBody, isAdmin, query, rowItem, rowOrder, rowSale, loadContent, COLS, ID_RE, STAGES, rowRepair, str, notify } = require('./_lib');

const DEF = require('../js/defaults.js');
let waitUntil = (p) => p; try { ({ waitUntil } = require('@vercel/functions')); } catch (e) {}
// Fotos de productos, novedades y sitio: van al almacén Blob (archivos aparte, servidos por la red de Vercel) cuando está
// conectado; si no, se guardan en la base como antes. Así la base queda solo para datos.
const BLOB = () => !!process.env.BLOB_READ_WRITE_TOKEN;
// Limpieza (máx. 1 vez al día): borra del almacén las fotos de img/ que ya no usa ningún producto, novedad ni ajuste.
// Solo las de más de 180 días: una foto recién subida y aún sin guardar, o la de un respaldo de los últimos meses, no se
// toca (con fotos WebP de ~100 KB, 1 GB alcanza de sobra). Si hay miles por borrar y se acaba el tiempo, sigue al otro día.
async function blobClean(db) {
  if (!BLOB()) return;
  try {
    const ok = await db`select rate_hit('blob-clean', 'sitio', 1, 1440) as ok`; if (!ok[0].ok) return;
    const t = (await db`select coalesce(string_agg(data::text, ' '), '') as t from (select data from settings union all select data from items
      ) x`)[0].t;
    const { list, del } = require('@vercel/blob'), gone = [];
    let cursor;
    do {
      const r = await list({ prefix: 'img/', cursor, limit: 1000 });
      for (const bl of r.blobs) if (!t.includes(bl.url) && Date.now() - new Date(bl.uploadedAt).getTime() > 180 * 864e5) gone.push(bl.url);
      cursor = r.hasMore ? r.cursor : null;
    } while (cursor);
    for (let i = 0; i < gone.length; i += 500) await del(gone.slice(i, i + 500));
    if (gone.length) console.log('blob-clean', gone.length);
  } catch (e) { console.error('blob-clean', e.message); }
}
const METHODS = ['efectivo', 'transferencia', 'tarjeta'];
const EXTRA_KEYS = {}; // llaves opcionales sin valor por defecto en DEF

// Ajustes: solo llaves conocidas y con el mismo tipo que el valor por defecto (un JSON raro no rompe el sitio).
function cleanSettings(input) {
  const walk = (def, v, depth) => {
    if (typeof def === 'string') return typeof v === 'string' ? v.slice(0, 2000) : undefined;
    if (typeof def === 'boolean') return typeof v === 'boolean' ? v : undefined;
    if (typeof def === 'number') return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
    if (Array.isArray(def)) {
      if (!Array.isArray(v)) return undefined;
      const sample = def[0];
      if (sample && typeof sample === 'object') return v.filter((x) => x && typeof x === 'object' && !Array.isArray(x)).slice(0, 20).map((x) => walk(sample, x, depth + 1)).filter(Boolean);
      return v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 300)).slice(0, 50);
    }
    if (def && typeof def === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
      const out = {};
      for (const k of Object.keys(def)) { const r = walk(def[k], v[k], depth + 1); out[k] = r === undefined ? JSON.parse(JSON.stringify(def[k])) : r; }
      return out;
    }
    return undefined;
  };
  const out = walk(Object.assign({}, DEF.settings, EXTRA_KEYS), input, 0);
  // video de portada: solo archivos del sitio o de nuestro almacén Blob
  for (const k of ['video', 'videoMobile']) if (out.hero && out.hero[k] && !urlOk(out.hero[k])) out.hero[k] = '';
  // figuras y fondos de sección: solo archivos del sitio, fotos guardadas o nuestro Blob
  for (const g of ['art', 'artBg', 'bgs']) for (const k of Object.keys(out[g] || {})) if (out[g][k] && !urlOk(out[g][k])) out[g][k] = '';
  // productos flotando en la portada: solo archivos del sitio, fotos guardadas o nuestro Blob; máximo 5
  if (out.hero && Array.isArray(out.hero.floats)) out.hero.floats = out.hero.floats.filter((u) => u && urlOk(u)).slice(0, 5);
  // Fotos del local: solo fotos del sitio, guardadas o de nuestro Blob; máximo 40
  const rawTeam = input && Array.isArray(input.teamPhotos) ? input.teamPhotos : null;
  out.teamPhotos = rawTeam ? rawTeam.filter((p) => p && typeof p.u === 'string' && urlOk(p.u) && (p.t == null || (typeof p.t === 'string' && urlOk(p.t))))
    .map((p) => ({ u: p.u, t: typeof p.t === 'string' && p.t ? p.t : p.u, a: typeof p.a === 'string' ? p.a.slice(0, 120) : '' })).slice(0, 40) : out.teamPhotos;
  // el aviso de privacidad puede ser más largo que otros textos
  if (input && input.footer && typeof input.footer.privacy === 'string') out.footer.privacy = input.footer.privacy.slice(0, 10000);
  // base de conocimiento del asistente (preguntas frecuentes, precios, garantía…): hasta 12,000 caracteres
  if (input && input.taller && typeof input.taller.kb === 'string') out.taller.kb = input.taller.kb.slice(0, 12000);
  out.wa = String(out.wa || '').replace(/\D/g, '');
  if (!/^\d{12,13}$/.test(out.wa)) throw new Error('VALIDACION:WhatsApp: lada de país + 10 dígitos (ej. 529991234567)');
  // ilustración por categoría: solo categorías vigentes y rutas permitidas
  const ca = (input && input.catArt && typeof input.catArt === 'object') ? input.catArt : {};
  out.catArt = {}; for (const c of out.categories) { const u = typeof ca[c] === 'string' ? ca[c] : ''; if (u && urlOk(u)) out.catArt[c] = u.slice(0, 600); }
  // WhatsApp de reparaciones: opcional; vacío = se usa el general
  out.waRepair = String(out.waRepair || '').replace(/\D/g, '');
  if (out.waRepair && !/^\d{12,13}$/.test(out.waRepair)) throw new Error('VALIDACION:WhatsApp de reparaciones: lada de país + 10 dígitos (ej. 529991234567), o déjalo vacío');
  // coordenadas del mapa: «latitud,longitud» o vacío
  out.coords = String(out.coords || '').replace(/\s+/g, '');
  if (out.coords && !/^-?\d{1,2}\.\d+,-?\d{1,3}\.\d+$/.test(out.coords)) throw new Error('VALIDACION:Coordenadas del mapa: «latitud,longitud» (ej. 20.81393,-89.45716), o déjalas vacías');
  if (!out.categories.length) throw new Error('VALIDACION:Debe haber al menos una categoría');
  if (!String(out.name).trim()) throw new Error('VALIDACION:El nombre de la tienda no puede quedar vacío');
  return out;
}

// URLs aceptadas para fotos/videos subidos: carpeta del sitio, imágenes guardadas o Vercel Blob (https).
// Bancos de fotos libres (Unsplash, Pexels) también se aceptan: así el panel no borra las fotos de categorías al guardar.
const urlOk = (u) => /^(assets\/[\w\-./]+|\/api\/img\?id=[\w-]+|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[^\s"'<>]+|https:\/\/images\.(unsplash|pexels)\.com\/[\w\-./]+(\?[\w=&%.\-]*)?)$/i.test(String(u));

// Limpia un elemento editable: solo tipos simples, textos acotados, números válidos.
function clean(col, item) {
  const out = {};
  for (const [k, v] of Object.entries(item || {})) {
    if (k === 'id' || !/^[A-Za-z][A-Za-z0-9_]{0,30}$/.test(k)) continue;
    if (typeof v === 'string') out[k] = v.slice(0, k === 'body' ? 20000 : 2000);
    else if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (Array.isArray(v)) out[k] = v.filter((x) => typeof x === 'string').map((x) => x.slice(0, 300)).slice(0, 30);
  }
  if (col === 'facilities') {
    // sin «link» guardado el sitio lo deduce por el nombre (FITBAR → Bebidas); no se fuerza un valor
    if (out.link !== undefined) { if (out.link === 'tienda' || out.link === 'galeria') {} else delete out.link; }
    if (out.link === 'tienda' && out.linkCat) out.linkCat = String(out.linkCat).slice(0, 60); else delete out.linkCat;
    if (out.gallery) out.gallery = out.gallery.filter(urlOk).slice(0, 12);
  }
  if (col === 'products' || col === 'plans') out.price = Math.max(0, Math.round(Number(out.price || 0) * 100) / 100);
  if (col === 'products') out.stock = Math.max(0, Math.floor(Number(out.stock || 0)));
  const label = col === 'posts' ? out.title : out.name;
  if (!label || !String(label).trim()) throw new Error('VALIDACION:El nombre o título no puede quedar vacío');
  return out;
}

async function adminData() {
  const db = sql();
  // fotos de folios cancelados: se borran solas una semana después de cancelarlos (cuenta desde la etapa
  // «cancelado» del historial, no desde la última edición). Si no existe la tabla, el panel carga igual.
  const cleanup = (async () => { try { await db`delete from repair_photos p using repairs r where p.repair_id = r.id and r.status = 'cancelado' and coalesce((select max((h->>'at')::timestamptz) from jsonb_array_elements(r.history) h where h->>'s' = 'cancelado'), r.updated_at) < now() - interval '7 days'`; } catch (e) { console.error('limpieza fotos', e.message); } })();
  const [content, orders, sales, repairs] = await Promise.all([
    loadContent(true),
    // todos los pedidos abiertos y los más recientes; los entregados completos para que Ventas no se trunque
    db`select * from orders where status in ('nuevo', 'confirmado') or status = 'entregado' or created_at > now() - interval '120 days' order by created_at desc limit 5000`,
    db`select * from sales order by created_at desc limit 2000`,
    // taller: todo lo abierto y lo cerrado de los últimos 120 días
    db`select * from repairs where status not in ('entregado', 'cancelado') or updated_at > now() - interval '120 days' order by created_at desc limit 3000`,
    cleanup,
  ]);
  return Object.assign(content, { orders: orders.map(rowOrder), sales: sales.map(rowSale), repairs: await withPhotos(db, repairs.map(rowRepair)) });
}

// Fotos del cliente de cada folio: solo los ids (la imagen se pide aparte con GET ?photo=<id>).
async function withPhotos(db, reps) {
  if (!reps.length) return reps;
  let rows = [];
  try { rows = await db`select id, repair_id from repair_photos where repair_id = any(${reps.map((r) => r.id)}) order by created_at`; } catch (e) { rows = []; }
  const by = {}; rows.forEach((p) => { (by[p.repair_id] = by[p.repair_id] || []).push(p.id); });
  return reps.map((r) => Object.assign(r, { photos: by[r.id] || [] }));
}

module.exports = async (req, res) => {
  // GET /api/admin?photo=<id> — foto que mandó el cliente; solo con sesión del panel y nunca en caché compartida
  if (req.method === 'GET') {
    if (!isAdmin(req)) return send(res, 401, { error: 'Sesión expirada. Vuelve a entrar.' });
    const id = String(query(req).photo || '');
    if (!ID_RE.test(id)) return send(res, 400, { error: 'Foto no válida' });
    try {
      const r = await sql()`select mime, encode(data, 'base64') as b64 from repair_photos where id = ${id}`;
      if (!r.length) return send(res, 404, { error: 'Esa foto ya se borró' });
      const buf = Buffer.from(r[0].b64, 'base64');
      res.statusCode = 200;
      res.setHeader('Content-Type', r[0].mime); res.setHeader('Content-Length', buf.length);
      res.setHeader('Cache-Control', 'private, no-store'); res.setHeader('X-Content-Type-Options', 'nosniff');
      return res.end(buf);
    } catch (e) { return send(res, 500, { error: 'No se pudo cargar la foto' }); }
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (!isAdmin(req)) return send(res, 401, { error: 'Sesión expirada. Vuelve a entrar.' });
  let b;
  try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Solicitud no válida o demasiado grande' }); }
  const db = sql();
  try {
    switch (b.action) {
      case 'data':
        return send(res, 200, await adminData(), { 'Cache-Control': 'no-store' });

      case 'orderDel': {
        if (!ID_RE.test(String(b.id || ''))) return send(res, 400, { error: 'Pedido no válido' });
        await db`select delete_order(${b.id})`;
        return send(res, 200, await adminData());
      }
      case 'orderDemo': {
        if (!ID_RE.test(String(b.id || ''))) return send(res, 400, { error: 'Pedido no válido' });
        await db`update orders set demo = ${!!b.demo} where id = ${b.id}`;
        return send(res, 200, await adminData());
      }
      case 'demoClear': {
        await db`select clear_demo()`;
        return send(res, 200, await adminData());
      }

      case 'stats': {
        // Estadísticas del periodo (7/30/90 días) y del periodo anterior, en hora del centro de México.
        const days = [7, 30, 90].includes(Number(b.days)) ? Number(b.days) : 7;
        await db`delete from stats_daily where day < (now() at time zone 'America/Mexico_City')::date - 400`;   // limpieza: solo al abrir Estadísticas
        // comparación justa: días completos (sin hoy) contra el mismo número de días anteriores
        const cmp = await db`with t as (select (now() at time zone 'America/Mexico_City')::date as hoy)
          select case when day >= hoy - ${days}::int then 'cur' else 'prev' end as p, kind, sum(n)::int as n
          from stats_daily, t where day < hoy and day >= hoy - ${days * 2}::int and kind in ('visit','goal') group by 1, 2`;
        const cmpO = await db`with t as (select (now() at time zone 'America/Mexico_City')::date as hoy), o as (select (created_at at time zone 'America/Mexico_City')::date as d from orders where not demo and status <> 'cancelado')
          select case when d >= hoy - ${days}::int then 'cur' else 'prev' end as p, count(*)::int as n from o, t where d < hoy and d >= hoy - ${days * 2}::int group by 1`;
        const [tot, perDay, tops, ord, first] = await Promise.all([
          db`with t as (select (now() at time zone 'America/Mexico_City')::date as hoy)
             select case when day > hoy - ${days}::int then 'cur' else 'prev' end as p, kind, sum(n)::int as n
             from stats_daily, t where day > hoy - ${days * 2}::int and kind in ('visit','goal','wa','view') group by 1, 2`,
          db`with t as (select (now() at time zone 'America/Mexico_City')::date as hoy)
             select to_char(day, 'YYYY-MM-DD') as day, sum(n) filter (where kind = 'visit')::int as visit, sum(n) filter (where kind = 'goal')::int as goal
             from stats_daily, t where day > hoy - ${days}::int and kind in ('visit','goal') group by day order by day`,
          db`with t as (select (now() at time zone 'America/Mexico_City')::date as hoy)
             select kind, key, sum(n)::int as n from stats_daily, t where day > hoy - ${days}::int and kind in ('view','wa','ref','prod','hora','disp') group by 1, 2 order by n desc`,
          db`with t as (select (now() at time zone 'America/Mexico_City')::date as hoy)
             select case when (created_at at time zone 'America/Mexico_City')::date > hoy - ${days}::int then 'cur' else 'prev' end as p, count(*)::int as n
             from orders, t where not demo and status <> 'cancelado' and (created_at at time zone 'America/Mexico_City')::date > hoy - ${days * 2}::int group by 1`,
          db`select to_char(min(day), 'YYYY-MM-DD') as d, to_char((now() at time zone 'America/Mexico_City')::date, 'YYYY-MM-DD') as hoy from stats_daily`
        ]);
        const pick = (p, k) => (tot.find((r) => r.p === p && r.kind === k) || {}).n || 0;
        const per = (p) => ({ visit: pick(p, 'visit'), goal: pick(p, 'goal'), wa: pick(p, 'wa'), view: pick(p, 'view'), orders: (ord.find((r) => r.p === p) || {}).n || 0 });
        const top = (k, max) => tops.filter((r) => r.kind === k).slice(0, max).map((r) => ({ key: r.key, n: r.n }));
        const cv = (p, k) => (cmp.find((r) => r.p === p && r.kind === k) || {}).n || 0, co = (p) => (cmpO.find((r) => r.p === p) || {}).n || 0;
        const compare = { cur: { visit: cv('cur', 'visit'), goal: cv('cur', 'goal'), orders: co('cur') }, prev: { visit: cv('prev', 'visit'), goal: cv('prev', 'goal'), orders: co('prev') } };
        return send(res, 200, { days, since: first[0].d, today: first[0].hoy, compare, cur: per('cur'), prev: per('prev'), perDay, views: top('view', 8), wa: top('wa', 13), ref: top('ref', 6), prod: top('prod', 8), hora: top('hora', 24), disp: top('disp', 2) }, { 'Cache-Control': 'no-store' });
      }

      case 'backup': {
        // Respaldo COMPLETO (sin límites): contenido, todos los pedidos, todas las ventas y todos los folios del taller.
        const [content, orders, sales, repairs] = await Promise.all([loadContent(true), db`select * from orders order by num`, db`select * from sales order by created_at`, db`select * from repairs order by num`]);
        return send(res, 200, Object.assign(content, { orders: orders.map(rowOrder), sales: sales.map(rowSale), repairs: repairs.map(rowRepair), fecha: new Date().toISOString(), tipo: 'respaldo-orange' }), { 'Cache-Control': 'no-store' });
      }

      case 'restore': {
        // Restaura un respaldo descargado desde el panel. Todo se valida antes; luego se reemplaza en una sola transacción.
        const d = b.data, V = (m) => { throw new Error('VALIDACION:' + m); };
        if (!d || typeof d !== 'object' || !d.settings || typeof d.settings !== 'object' || Array.isArray(d.settings) || !Array.isArray(d.products)) V('El archivo no es un respaldo de este panel');
        const date = (v, def) => (v && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : def);
        const curS = ((await db`select data from settings where id = 1`)[0] || {}).data || {};
        // respaldo anterior a «Fotos del local»: se conservan las fotos actuales (no se cambian por las de ejemplo)
        const settings = cleanSettings(Array.isArray(d.settings.teamPhotos) ? d.settings : Object.assign({}, d.settings, { teamPhotos: curS.teamPhotos || [], sections: Object.assign({}, d.settings.sections || {}, { team: !!((curS.sections || {}).team ?? true) }) }));
        const q = [db`delete from items`];
        for (const col of COLS) {
          const list = Array.isArray(d[col]) ? d[col] : [];
          if (list.length > 500) V('El respaldo tiene demasiados elementos');
          const seen = new Set();
          list.forEach((it, i) => {
            if (!it || typeof it !== 'object' || !ID_RE.test(String(it.id || '')) || seen.has(it.id)) V('El respaldo tiene un elemento no válido o repetido');
            seen.add(it.id);
            const data = clean(col, it);
            q.push(db`insert into items (col, id, sort, data) values (${col}, ${String(it.id)}, ${i}, ${JSON.stringify(data)}::jsonb)`);
          });
        }
        const orders = Array.isArray(d.orders) ? d.orders : [];
        if (orders.length > 20000) V('El respaldo tiene demasiados pedidos');
        const ids = new Set(), nums = new Set(); let maxNum = 0;
        const rows = orders.map((o) => {
          const num = Number(o && o.num), st = String(o && o.status), total = Number(o && o.total);
          if (!o || !ID_RE.test(String(o.id || '')) || ids.has(o.id) || !Number.isInteger(num) || num < 1 || num > 99999999 || nums.has(num)
            || !['nuevo', 'confirmado', 'entregado', 'cancelado'].includes(st) || !Number.isFinite(total) || total < 0 || total > 99999999 || !Array.isArray(o.items) || o.items.length > 60) V('El respaldo tiene un pedido no válido');
          ids.add(o.id); nums.add(num); maxNum = Math.max(maxNum, num);
          // cada línea con forma estricta (lo que se muestra en el panel sale de aquí)
          const items = o.items.map((it) => {
            const q = Number(it && it.q), price = Number(it && it.price), taken = it && it.taken != null ? Number(it.taken) : null;
            if (!it || typeof it.name !== 'string' || !Number.isInteger(q) || q < 1 || q > 99 || !Number.isFinite(price) || price < 0 || price > 9999999 || (taken !== null && (!Number.isInteger(taken) || taken < 0 || taken > q))) V('El respaldo tiene un artículo de pedido no válido');
            const line = { id: String(it.id || '').slice(0, 40), name: it.name.slice(0, 120), price, q };
            if (taken !== null) line.taken = taken;
            return line;
          });
          // las existencias del respaldo ya reflejan lo entregado: solo un pedido entregado cuenta como descontado
          return { id: o.id, num, customer: String(o.customer || '').slice(0, 200), note: String(o.note || '').slice(0, 1000), items, total, st, done: st === 'entregado', demo: !!o.demo, created: date(o.date, new Date().toISOString()), delivered: st === 'entregado' ? date(o.deliveredAt, null) : null };
        });
        const sales = Array.isArray(d.sales) ? d.sales : [];
        if (sales.length > 50000) V('El respaldo tiene demasiadas ventas');
        const sids = new Set();
        for (const x of sales) {
          const amt = Number(x && x.amount);
          if (!x || !ID_RE.test(String(x.id || '')) || sids.has(x.id) || !Number.isFinite(amt) || amt <= 0 || amt > 99999999) V('El respaldo tiene una venta no válida');
          sids.add(x.id);
        }
        q.push(db`delete from orders`);
        for (const o of rows) q.push(db`insert into orders (id, num, customer, note, items, total, status, stock_done, demo, created_at, delivered_at)
          values (${o.id}, ${o.num}, ${o.customer}, ${o.note}, ${JSON.stringify(o.items)}::jsonb, ${o.total}, ${o.st}, ${o.done}, ${o.demo}, ${o.created}, ${o.delivered})`);
        // la numeración sigue después del mayor número conocido (nunca baja)
        q.push(db`select setval('order_num_seq', greatest(${maxNum}, (select coalesce(max(num), 0) from orders), 1), ${maxNum > 0})`);
        q.push(db`delete from sales`);
        for (const x of sales) q.push(db`insert into sales (id, concept, amount, method, created_at) values (${x.id}, ${String(x.concept || 'Venta').slice(0, 120) || 'Venta'}, ${Number(x.amount)}, ${METHODS.includes(x.method) ? x.method : 'efectivo'}, ${date(x.date, new Date().toISOString())})`);
        q.push(db`update settings set data = ${JSON.stringify(settings)}::jsonb, updated_at = now() where id = 1`);
        await db.transaction(q);
        // fotos del local en Blob que ya no usa nadie después de restaurar
        const keep = new Set(settings.teamPhotos.flatMap((p) => [p.u, p.t]));
        const gone = (curS.teamPhotos || []).flatMap((p) => [p.u, p.t]).filter((x) => /\.public\.blob\.vercel-storage\.com\/team\//.test(x || '') && !keep.has(x));
        if (gone.length) { try { await require('@vercel/blob').del(gone); } catch (e) { console.error('restore del', e.message); } }
        return send(res, 200, await adminData());
      }

      case 'reset': {
        // Reinicia la página: borra lo elegido. Todo o nada (una sola transacción).
        if (b.confirm !== 'REINICIAR') return send(res, 400, { error: 'Escribe REINICIAR para confirmar' });
        const P = new Set((Array.isArray(b.parts) ? b.parts : []).map(String));
        const OK = ['pedidos', 'products', 'posts', 'plans', 'trainers', 'facilities', 'apariencia', 'stats'];
        if (![...P].some((x) => OK.includes(x))) return send(res, 400, { error: 'Elige al menos una opción' });
        const q = [];
        // pedidos: los de prueba entregados devuelven sus existencias; los reales entregados no (esa mercancía sí salió)
        if (P.has('stats')) q.push(db`delete from stats_daily`);
        if (P.has('pedidos')) q.push(db`select delete_order(id) from orders where demo`, db`delete from orders`, db`delete from sales`, db`select setval('order_num_seq', 1, false)`);
        const cols = ['products', 'posts', 'plans', 'trainers', 'facilities'].filter((c) => P.has(c));
        for (const c of cols) q.push(db`delete from items where col = ${c}`);
        if (P.has('apariencia')) {
          const cur = (await db`select data from settings where id = 1`)[0];
          const s = Object.assign({}, cur ? cur.data : {});
          for (const k of ['name', 'tagline', 'logo', 'theme', 'hero', 'steps', 'catArt', 'announce', 'texts', 'cta', 'footer', 'seo', 'sections', 'pageBg', 'art', 'artBg', 'bgs', 'marquee', 'stats', 'fx']) s[k] = JSON.parse(JSON.stringify(DEF.settings[k]));
          q.push(db`update settings set data = ${JSON.stringify(s)}::jsonb, updated_at = now() where id = 1`);
        }
        await db.transaction(q);
        return send(res, 200, await adminData());
      }

      case 'save': {
        if (!COLS.includes(b.col)) return send(res, 400, { error: 'Colección no válida' });
        const id = String((b.item && b.item.id) || '');
        if (!ID_RE.test(id)) return send(res, 400, { error: 'Identificador no válido' });
        const data = clean(b.col, b.item);
        // Si el admin no tocó el stock, se conserva el de la base (otro dispositivo pudo descontarlo mientras tanto).
        const keepStock = b.col === 'products' && b.stockEdited !== true;
        // los nuevos aparecen primero
        const r = await db`insert into items (col, id, sort, data)
          values (${b.col}, ${id}, (select coalesce(min(sort), 0) - 1 from items where col = ${b.col}), ${JSON.stringify(data)}::jsonb)
          on conflict (col, id) do update set
            data = case when ${keepStock} and items.data ? 'stock' then excluded.data || jsonb_build_object('stock', items.data -> 'stock') else excluded.data end,
            updated_at = now()
          returning id, data`;
        waitUntil(blobClean(db));
        return send(res, 200, { item: rowItem(r[0]) });
      }

      case 'delete': {
        if (!COLS.includes(b.col) || !ID_RE.test(String(b.id || ''))) return send(res, 400, { error: 'Datos no válidos' });
        await db`delete from items where col = ${b.col} and id = ${b.id}`;
        waitUntil(blobClean(db));
        return send(res, 200, { ok: true });
      }

      case 'reorder': {
        if (!COLS.includes(b.col) || !Array.isArray(b.ids)) return send(res, 400, { error: 'Datos no válidos' });
        const ids = b.ids.filter((x) => ID_RE.test(String(x))).slice(0, 500);
        await db.transaction(ids.map((id, i) => db`update items set sort = ${i} where col = ${b.col} and id = ${id}`));
        return send(res, 200, { ok: true });
      }

      case 'status': {
        if (!ID_RE.test(String(b.id || ''))) return send(res, 400, { error: 'Pedido no válido' });
        const r = await db`select set_order_status(${b.id}, ${String(b.status || '')}) as o`;
        const o = r[0].o;
        return send(res, 200, { order: rowOrder(Object.assign({}, o, { created_at: o.created_at, delivered_at: o.delivered_at })) });
      }

      /* ---------- taller ---------- */
      case 'repairSave': {
        // Crea (folio de mostrador) o actualiza los datos de un folio. La etapa se cambia con repairStage.
        const r0 = b.repair && typeof b.repair === 'object' ? b.repair : {};
        const d = r0.device && typeof r0.device === 'object' ? r0.device : {};
        const phone = String(r0.phone || '').replace(/\D/g, '').replace(/^52(?=\d{10}$)/, '');
        const f = {
          customer: str(r0.customer, 60), phone, issue: str(r0.issue, 600),
          device: JSON.stringify({ type: ['Celular', 'Tablet', 'Laptop', 'Otro'].includes(d.type) ? d.type : 'Otro', brand: str(d.brand, 40), model: str(d.model, 60) }),
          finalDiag: str(r0.finalDiag, 1000), quoteNote: str(r0.quoteNote, 300), notes: str(r0.notes, 2000),
          quote: r0.quote === '' || r0.quote == null || !(Number(r0.quote) >= 0) ? null : Math.round(Number(r0.quote) * 100) / 100,
          appt: r0.appt && !Number.isNaN(Date.parse(r0.appt)) ? new Date(r0.appt).toISOString() : null,
          apptOk: !!r0.apptOk, eta: r0.eta && !Number.isNaN(Date.parse(r0.eta)) ? new Date(r0.eta).toISOString() : null
        };
        if (!f.customer) return send(res, 400, { error: 'Escribe el nombre del cliente' });
        if (!/^\d{10}$/.test(f.phone)) return send(res, 400, { error: 'Teléfono del cliente a 10 dígitos' });
        if (f.quote != null && f.quote > 1e6) return send(res, 400, { error: 'Revisa la cotización' });
        let r;
        if (r0.id) {
          if (!ID_RE.test(String(r0.id))) return send(res, 400, { error: 'Folio no válido' });
          r = await db`update repairs set customer = ${f.customer}, phone = ${f.phone}, issue = ${f.issue}, device = ${f.device}::jsonb,
            final_diag = ${f.finalDiag}, quote = ${f.quote}, quote_note = ${f.quoteNote}, notes = ${f.notes}, appt = ${f.appt}, appt_ok = ${f.apptOk},
            eta = ${f.eta}, updated_at = now() where id = ${r0.id} returning *`;
          if (!r.length) return send(res, 404, { error: 'Ese folio ya no existe' });
        } else {
          // folio de mostrador: el equipo ya está en el taller
          const st = STAGES.includes(r0.status) ? r0.status : 'recibido';
          const hist = JSON.stringify([{ s: st, at: new Date().toISOString(), note: '' }]);
          r = await db`insert into repairs (customer, phone, device, issue, final_diag, quote, quote_note, notes, appt, appt_ok, eta, status, history, channel)
            values (${f.customer}, ${f.phone}, ${f.device}::jsonb, ${f.issue}, ${f.finalDiag}, ${f.quote}, ${f.quoteNote}, ${f.notes}, ${f.appt}, ${f.apptOk}, ${f.eta}, ${st}, ${hist}::jsonb, 'mostrador')
            returning *`;
        }
        return send(res, 200, { repair: (await withPhotos(db, [rowRepair(r[0])]))[0] });
      }
      case 'repairStage': {
        // Avanza o regresa la etapa y la anota en el historial (con nota opcional visible para el cliente).
        if (!ID_RE.test(String(b.id || ''))) return send(res, 400, { error: 'Folio no válido' });
        const st = String(b.status || '');
        if (!STAGES.includes(st) && st !== 'cancelado') return send(res, 400, { error: 'Etapa no válida' });
        const h = JSON.stringify([{ s: st, at: new Date().toISOString(), note: str(b.note, 300) }]);
        const r = await db`update repairs set status = ${st}, history = history || ${h}::jsonb, updated_at = now(),
          appt_ok = case when ${st} <> 'agendado' then true else appt_ok end where id = ${b.id} returning *`;
        if (!r.length) return send(res, 404, { error: 'Ese folio ya no existe' });
        // entregado: las fotos del cliente se borran (el técnico ya las guardó en su computadora si las necesita)
        if (st === 'entregado') { try { await db`delete from repair_photos where repair_id = ${b.id}`; } catch (e) { console.error('fotos del', e.message); } }
        return send(res, 200, { repair: (await withPhotos(db, [rowRepair(r[0])]))[0] });
      }
      case 'repairDel': {
        if (!ID_RE.test(String(b.id || ''))) return send(res, 400, { error: 'Folio no válido' });
        await db`delete from repairs where id = ${b.id}`;
        return send(res, 200, { ok: true });
      }
      case 'notifyGet': {
        const r = await db`select v from private_kv where k = 'notify'`;
        // la clave se devuelve enmascarada: el panel solo la reemplaza, nunca la muestra completa
        const list = (r[0] && Array.isArray(r[0].v) ? r[0].v : []).map((x) => ({ name: x.name || '', phone: x.phone || '', on: x.on !== false, hasKey: !!x.key, keyEnd: String(x.key || '').slice(-2) }));
        return send(res, 200, { list }, { 'Cache-Control': 'no-store' });
      }
      case 'notifySave': {
        const cur = ((await db`select v from private_kv where k = 'notify'`)[0] || {}).v || [];
        const inp = Array.isArray(b.list) ? b.list.slice(0, 5) : [];
        const list = [];
        for (const x of inp) {
          if (!x || typeof x !== 'object') continue;
          const phone = String(x.phone || '').replace(/\D/g, '');
          if (!/^\d{12,13}$/.test(phone)) return send(res, 400, { error: 'Número con lada de país + 10 dígitos (ej. 529991234567)' });
          const old = cur.find((c) => c.phone === phone) || {};
          const key = typeof x.key === 'string' && x.key.trim() ? x.key.trim().slice(0, 40) : old.key || '';
          if (!/^[A-Za-z0-9_-]{3,40}$/.test(key)) return send(res, 400, { error: 'Falta la clave (apikey) de CallMeBot de ' + phone });
          list.push({ name: str(x.name, 40), phone, key, on: x.on !== false });
        }
        await db`insert into private_kv (k, v) values ('notify', ${JSON.stringify(list)}::jsonb) on conflict (k) do update set v = excluded.v, updated_at = now()`;
        return send(res, 200, { ok: true, list: list.map((x) => ({ name: x.name, phone: x.phone, on: x.on, hasKey: true, keyEnd: x.key.slice(-2) })) });
      }
      case 'notifyTest': {
        const r = await notify('🍊 Prueba de avisos de Orange: si lees esto, los folios nuevos te llegarán aquí.', 8000);
        return send(res, 200, { results: r });
      }

      case 'saleAdd': {
        const concept = String(b.concept || '').trim().slice(0, 120);
        const amount = Math.round(Number(b.amount) * 100) / 100;
        const method = METHODS.includes(b.method) ? b.method : 'efectivo';
        if (!concept || !(amount > 0) || amount > 1e7) return send(res, 400, { error: 'Escribe concepto y monto' });
        const r = await db`insert into sales (concept, amount, method) values (${concept}, ${amount}, ${method}) returning *`;
        return send(res, 200, { sale: rowSale(r[0]) });
      }

      case 'saleDel': {
        if (!ID_RE.test(String(b.id || ''))) return send(res, 400, { error: 'Venta no válida' });
        await db`delete from sales where id = ${b.id}`;
        return send(res, 200, { ok: true });
      }

      case 'settings': {
        if (!b.settings || typeof b.settings !== 'object' || Array.isArray(b.settings)) return send(res, 400, { error: 'Ajustes no válidos' });
        const s = cleanSettings(b.settings);
        const json = JSON.stringify(s);
        if (json.length > 200000) return send(res, 400, { error: 'Los ajustes son demasiado grandes' });
        await db`insert into settings (id, data) values (1, ${json}::jsonb)
          on conflict (id) do update set data = excluded.data, updated_at = now()`;
        waitUntil(blobClean(db));
        return send(res, 200, { ok: true, settings: s });
      }

      case 'upload': {
        const m = String(b.dataUrl || '').match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
        if (!m) return send(res, 400, { error: 'Imagen no válida (usa JPG, PNG o WebP)' });
        const bytes = Buffer.from(m[2], 'base64');
        if (bytes.length > 1500000) return send(res, 400, { error: 'La imagen es demasiado pesada' });
        // el contenido debe ser de verdad la imagen que dice ser (no solo la etiqueta)
        const sig = { 'image/jpeg': bytes[0] === 0xff && bytes[1] === 0xd8, 'image/png': bytes.slice(0, 4).toString('hex') === '89504e47', 'image/webp': bytes.slice(0, 4).toString() === 'RIFF' && bytes.slice(8, 12).toString() === 'WEBP' }[m[1]];
        if (!sig) return send(res, 400, { error: 'Imagen no válida (usa JPG, PNG o WebP)' });
        if (BLOB()) {
          try {
            const { put } = require('@vercel/blob'), ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[m[1]];
            const up = await put('img/foto.' + ext, bytes, { access: 'public', contentType: m[1], addRandomSuffix: true, cacheControlMaxAge: 31536000, abortSignal: AbortSignal.timeout(4000) }); // sin esperar reintentos largos: si tarda, va a la base
            return send(res, 200, { url: up.url });
          } catch (e) { console.error('upload blob', e.message); } // si el almacén falla, se guarda en la base como antes
        }
        const r = await db`insert into images (mime, data) values (${m[1]}, decode(${m[2]}, 'base64')) returning id`;
        return send(res, 200, { url: '/api/img?id=' + r[0].id });
      }

      case 'videoDel': {
        // borra del almacén un video o una foto de Fotos del local que ya no se usa (solo nuestro propio almacén Blob)
        const u = String(b.url || '');
        if (!/^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[^\s"'<>]+$/i.test(u)) return send(res, 200, { ok: true, skipped: true });
        let path = ''; try { path = new URL(u).pathname; } catch (e) {}
        if (!/^\/(portada|team)\//.test(path)) return send(res, 200, { ok: true, skipped: true });
        const cur = (await db`select data from settings where id=1`)[0]; const sd = (cur && cur.data) || {}, h = sd.hero || {};
        if (u === h.video || u === h.videoMobile) return send(res, 200, { ok: true, skipped: true });   // sigue en uso
        if ((sd.teamPhotos || []).some((p) => p && (p.u === u || p.t === u))) return send(res, 200, { ok: true, skipped: true });
        try { await require('@vercel/blob').del(u); } catch (e) { console.error('videoDel', e.message); return send(res, 200, { ok: true, skipped: true }); }
        return send(res, 200, { ok: true });
      }

      default:
        return send(res, 400, { error: 'Acción no válida' });
    }
  } catch (e) {
    const msg = String(e.message || '');
    if (msg.startsWith('VALIDACION:')) return send(res, 400, { error: msg.slice(11) });
    if (/NO_EXISTE/.test(msg)) return send(res, 404, { error: 'El pedido no existe' });
    if (/ESTADO/.test(msg)) return send(res, 400, { error: 'Estado no válido' });
    console.error('admin', b && b.action, e);
    send(res, 500, { error: 'No se pudo guardar. Inténtalo de nuevo.' });
  }
};
