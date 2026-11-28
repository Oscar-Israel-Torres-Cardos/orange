// POST /api/asistente — asistente con IA (Vercel AI Gateway). Cuerpo: {messages:[{role:'user'|'assistant', content}]}.
// Responde JSON validado: {reply, chips[], products[], diag|null, ready}. Si la IA no está disponible
// (sin saldo, error o tiempo agotado) responde 503 {fallback:true} y el sitio sigue en modo guiado.
// Patrón de los bots de atención con IA: reglas + datos reales del negocio en el mensaje de sistema, respuesta
// estructurada que el sitio valida, y traspaso a una persona (folio + WhatsApp) cuando ya hay información suficiente.
const { send, readBody, ipHash, isJson, loadContent, sql, str } = require('./_lib');

const MODEL = process.env.AI_MODEL || 'google/gemini-3.1-flash-lite';
const URL = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const URG = ['baja', 'media', 'alta'];
const TYPES = ['Celular', 'Tablet', 'Laptop', 'Otro'];

let cache = null, cacheAt = 0;
async function content() {
  if (cache && Date.now() - cacheAt < 60e3) return cache;
  cache = await loadContent(false); cacheAt = Date.now(); return cache;
}

function system(c) {
  const s = c.settings || {};
  const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX');
  const reps = (c.plans || []).filter((p) => p.active).map((p) => `- [${p.id}] ${p.name}: ${p.sub || ''} (equipos: ${(p.devices || []).join(', ')}; ${p.price > 0 ? 'desde ' + money(p.price) : 'precio según modelo'})`).join('\n');
  const prods = (c.products || []).filter((p) => p.active && p.stock > 0).slice(0, 60).map((p) => `- [${p.id}] ${p.name} · ${p.cat}${p.price > 0 ? ' · ' + money(p.price) : ''}: ${String(p.desc || '').slice(0, 110)}`).join('\n');
  const hours = (s.hours || []).map((h) => `${h.d}: ${h.h}`).join('; ');
  return `Eres «Orange», el asistente del taller de celulares y tienda de accesorios ${s.name || 'Orange'} en ${s.city || 'Acanceh, Yucatán'}.
Tus dos papeles: (1) asesor técnico básico: haces un diagnóstico GENERAL del equipo para que el técnico lo reciba con información; (2) vendedor amable: sugieres accesorios de la tienda que de verdad le sirvan.

DATOS DEL NEGOCIO (no inventes otros):
- Dirección: ${s.address || ''}${s.addressRef ? ' (' + s.addressRef + ')' : ''}
- Horario: ${hours}
- Pagos: ${s.payments || ''}
- Atención: ${s.waOnly || 'solo por WhatsApp'}
- El diagnóstico final y la cotización OFICIAL se dan en el taller, después de revisar el equipo.

${s.taller && s.taller.kb ? `INFORMACIÓN DEL TALLER (escrita por el dueño; úsala para responder, es la fuente más confiable):
${String(s.taller.kb).slice(0, 12000)}

` : ''}REPARACIONES QUE HACEMOS:
${reps}

PRODUCTOS DISPONIBLES (solo puedes sugerir estos, por su id entre corchetes):
${prods}

CÓMO CONVERSAR:
- Español de México, cálido y claro, de tú. Máximo 3 oraciones por respuesta. Una sola pregunta a la vez.
- Para diagnosticar necesitas: tipo de equipo (celular, tablet, laptop), marca y modelo, qué falla, desde cuándo y si hubo golpe, caída o líquido. Pregunta lo que falte.
- Da causas probables en lenguaje sencillo y un tiempo APROXIMADO de reparación. Nunca prometas precio ni resultado; di que la cotización oficial se da en el taller.
- Seguridad primero: batería inflada o calentamiento fuerte → que deje de usarlo y de cargarlo. Equipo mojado → apagarlo, no cargarlo, no meterlo al arroz.
- Sugiere hasta 3 productos solo cuando tengan relación (pantalla rota → mica; equipo nuevo → funda; no carga → cargador o cable). No insistas.
- Si preguntan algo fuera del taller y la tienda, responde breve y regresa al tema.
- Cuando ya tengas equipo, modelo y falla, pon "ready": true y ofrece agendar una revisión en el taller para dejar su folio.

RESPONDE SOLO con un objeto JSON con esta forma exacta:
{"reply": "texto para el cliente",
 "chips": ["hasta 4 respuestas rápidas cortas para que el cliente toque"],
 "products": ["ids de productos sugeridos, máximo 3, o vacío"],
 "diag": null o {"type": "Celular|Tablet|Laptop|Otro", "brand": "", "model": "", "issue": "la falla en palabras del cliente", "summary": "diagnóstico base para el técnico, 1-2 oraciones", "probable": ["hasta 3 causas probables"], "urgency": "baja|media|alta", "est": "tiempo aproximado, ej. 1 a 2 horas", "service": "id de la reparación que aplica o vacío"},
 "ready": false}`;
}

function clean(out, c) {
  const ids = new Set((c.products || []).filter((p) => p.active && p.stock > 0).slice(0, 60).map((p) => p.id));
  const reps = new Set((c.plans || []).filter((p) => p.active).map((p) => p.id));
  const o = out && typeof out === 'object' ? out : {};
  let d = o.diag && typeof o.diag === 'object' ? o.diag : null;
  if (d) {
    d = {
      type: TYPES.includes(d.type) ? d.type : 'Otro', brand: str(d.brand, 40), model: str(d.model, 60), issue: str(d.issue, 300),
      summary: str(d.summary, 400), probable: (Array.isArray(d.probable) ? d.probable : []).map((x) => str(x, 120)).filter(Boolean).slice(0, 3),
      urgency: URG.includes(d.urgency) ? d.urgency : '', est: str(d.est, 60), service: reps.has(d.service) ? d.service : ''
    };
    if (!d.summary && !d.issue) d = null;
  }
  return {
    reply: str(o.reply, 900) || '¿Me cuentas un poco más de tu equipo?',
    chips: (Array.isArray(o.chips) ? o.chips : []).map((x) => str(x, 40)).filter(Boolean).slice(0, 4),
    products: (Array.isArray(o.products) ? o.products : []).filter((x) => ids.has(x)).slice(0, 3),
    diag: d,
    ready: !!(o.ready && d)
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (!isJson(req)) return send(res, 415, { error: 'Solicitud no válida' });
  let b;
  try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Solicitud no válida' }); }
  const msgs = (b && Array.isArray(b.messages) ? b.messages : []).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-16).map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
  while (msgs.length && msgs[0].role === 'assistant') msgs.shift(); // la conversación empieza con el cliente (el saludo ya está en las reglas)
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return send(res, 400, { error: 'Escribe tu mensaje.' });
  const auth = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (!auth) return send(res, 503, { fallback: true, error: 'Asistente en modo guiado.' });
  try {
    const ok = await sql()`select rate_hit('asistente', ${ipHash(req)}, 40, 10) as ok`;
    if (!ok[0].ok) return send(res, 429, { error: 'Muchos mensajes seguidos. Espera unos minutos o escríbenos por WhatsApp.' });
    // tope global de gasto: 1,500 mensajes al día entre todos; después, modo guiado (gratis)
    const day = await sql()`select rate_hit('asistente-dia', 'global', 1500, 1440) as ok`;
    if (!day[0].ok) return send(res, 503, { fallback: true, error: 'Asistente en modo guiado.' });
    const c = await content();
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 8500); // la función dura máximo 10 s
    let r;
    try {
      r = await fetch(URL, {
        method: 'POST', signal: ac.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + auth },
        body: JSON.stringify({ model: MODEL, temperature: 0.4, max_tokens: 700, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: system(c) }].concat(msgs) })
      });
    } finally { clearTimeout(t); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { console.error('ia', r.status, JSON.stringify(j).slice(0, 300)); return send(res, 503, { fallback: true, error: 'Asistente en modo guiado.' }); }
    const txt = String((((j.choices || [])[0] || {}).message || {}).content || '').replace(/^```(?:json)?\s*|\s*```$/g, '');
    let out; try { out = JSON.parse(txt); } catch (e) { out = { reply: txt.slice(0, 900) }; }
    return send(res, 200, clean(out, c), { 'Cache-Control': 'no-store' });
  } catch (e) {
    console.error('asistente', e && e.name, e && e.message);
    return send(res, 503, { fallback: true, error: 'Asistente en modo guiado.' });
  }
};
