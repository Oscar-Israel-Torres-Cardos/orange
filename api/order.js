// POST /api/order — crea un pedido. El cliente solo manda {customer, note, items:[{id,q}]};
// precios y total se calculan en la base (función create_order).
const { sql, send, readBody, ipHash } = require('./_lib');

const MSG = {
  NOMBRE: 'Escribe tu nombre (máximo 60 caracteres).',
  NOTAS: 'Las notas son demasiado largas (máximo 300 caracteres).',
  ARTICULOS: 'Tu pedido está vacío o tiene demasiados artículos.',
  CANTIDAD: 'Revisa las cantidades del pedido.'
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  let b;
  try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Solicitud no válida' }); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return send(res, 400, { error: 'Solicitud no válida' });
  // campo trampa: las personas no lo ven; los robots lo llenan
  if (b.website) return send(res, 400, { error: 'Solicitud no válida' });
  // se agrupan líneas repetidas del mismo producto para validar el stock con la cantidad total
  const qty = new Map();
  for (const i of Array.isArray(b.items) ? b.items.slice(0, 60) : []) {
    if (!i || typeof i !== 'object') return send(res, 400, { error: MSG.ARTICULOS });
    const id = String(i.id || '').slice(0, 40), q = Math.floor(Number(i.q));
    if (!Number.isFinite(q) || q < 1 || q > 99) return send(res, 400, { error: MSG.CANTIDAD });
    qty.set(id, (qty.get(id) || 0) + q);
  }
  const items = [...qty].map(([id, q]) => ({ id, q }));
  if (items.some((i) => i.q > 99)) return send(res, 400, { error: MSG.CANTIDAD });
  const ip = ipHash(req);
  try {
    // límite simple anti-abuso: 8 pedidos por 10 minutos desde la misma conexión
    const n = await sql()`select count(*)::int as n from orders where ip_hash = ${ip} and created_at > now() - interval '10 minutes'`;
    if (n[0].n >= 8) return send(res, 429, { error: 'Demasiados pedidos seguidos. Espera unos minutos o escríbenos por WhatsApp.' });
    const r = await sql()`select create_order(${String(b.customer || '').slice(0, 200)}, ${String(b.note || '').slice(0, 1000)}, ${JSON.stringify(items)}::jsonb, ${ip}) as o`;
    const o = r[0].o;
    send(res, 200, { id: o.id, num: String(o.num).padStart(4, '0'), total: Number(o.total), items: o.items });
  } catch (e) {
    const m = String(e.message || '');
    const code = (m.match(/(NOMBRE|NOTAS|ARTICULOS|CANTIDAD|NO_DISPONIBLE)(?::(.*))?/) || []);
    if (code[1] === 'NO_DISPONIBLE') return send(res, 409, { error: `«${code[2] || 'Un producto'}» ya no está disponible en esa cantidad. Revisa tu pedido.`, code: 'NO_DISPONIBLE' });
    if (MSG[code[1]]) return send(res, 400, { error: MSG[code[1]] });
    console.error('order', e);
    send(res, 500, { error: 'No se pudo registrar el pedido. Inténtalo de nuevo.' });
  }
};
