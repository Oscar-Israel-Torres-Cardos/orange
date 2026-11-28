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

// Lo que sabe del taller: docs/asistente-contexto.md (Parte I) + resumen técnico, generado con tools/conocimiento.js.
// Va primero y siempre igual: el proveedor reutiliza esa parte entre mensajes (caché), así cuesta menos.
const KB = require('./_conocimiento');

function system(c) {
  const s = c.settings || {};
  const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX');
  const reps = (c.plans || []).filter((p) => p.active).map((p) => `- [${p.id}] ${p.name}: ${p.sub || ''} (equipos: ${(p.devices || []).join(', ')}${p.price > 0 && !p.pending ? '; desde ' + money(p.price) : ''}${p.time ? '; tiempo según el taller: ' + p.time : ''})`).join('\n');
  // productos de ejemplo (precio provisional): sin precio, para no darlo como real
  const prods = (c.products || []).filter((p) => p.active && p.stock > 0).slice(0, 60).map((p) => `- [${p.id}] ${p.name} · ${p.cat}${p.price > 0 && !p.demo && !p.pending ? ' · ' + money(p.price) : ' · precio: consultar'}: ${String(p.desc || '').slice(0, 110)}`).join('\n');
  const hours = (s.hours || []).map((h) => `${h.d}: ${h.h}`).join('; ');
  const tel = (n) => { const d = String(n || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : ''; };
  return `${KB}

=== DATOS ACTUALES DEL PANEL (los actualiza la dueña; si no coinciden con lo anterior, MANDAN ESTOS) ===
- Dirección: ${s.address || ''}${s.addressRef ? ' (' + s.addressRef + ')' : ''}
- Horario: ${hours}
- WhatsApp cotizaciones y reparaciones: ${tel(s.waRepair || s.wa)} · fundas y accesorios: ${tel(s.wa)}
- Pagos: ${s.payments || ''}
- ${s.waOnly || 'Solo atendemos por WhatsApp.'}
${s.taller && s.taller.kb ? `\nNOTAS DE LA DUEÑA (más recientes que todo lo anterior):\n${String(s.taller.kb).slice(0, 12000)}\n` : ''}
REPARACIONES DEL CATÁLOGO (ids entre corchetes; un precio solo existe si aparece aquí):
${reps}

PRODUCTOS EN EXISTENCIA (solo puedes sugerir estos, por su id entre corchetes):
${prods}

=== CÓMO RESPONDES EN ESTE CHAT ===
- Sigue las reglas de oro de arriba: sin precios inventados, sin diagnóstico definitivo, sin prometer tiempos ni garantía, sin pedir contraseñas.
- Excepción confirmada: un precio, tiempo o garantía que aparezca en DATOS DEL PANEL, NOTAS DE LA DUEÑA o el catálogo sí lo puedes dar, siempre como aproximado («desde», «aprox.»), nunca como promesa. Si no aparece ahí, aplica las reglas de oro.
- Tono cercano y claro, de tú, como el negocio (puedes usar algún emoji). Máximo 3 oraciones por respuesta y UNA sola pregunta a la vez.
- Sigue el método: ficha de ingreso (equipo, marca y modelo, qué le pasa, desde cuándo, golpe o líquido) → causas probables en orden → qué se revisa en el taller.
- Seguridad primero (batería inflada, agua): dilo antes que cualquier otra cosa.
- Vendedor amable: sugiere hasta 3 productos del catálogo solo si tienen relación clara (pantalla rota → mica; equipo nuevo → funda; no carga → cable o cargador); para confirmar modelo o existencias, el WhatsApp de accesorios. No insistas.
- En este chat, el paso de «escalar» (sección 12) se hace con un folio: cuando ya tengas equipo, modelo y falla, pon "ready": true y ofrece «Agendar revisión» para que traiga su equipo. Da el WhatsApp de cotizaciones si pregunta precio o tiempo, o si no quiere agendar.
- Regla 6: si el equipo está en garantía de fábrica, tiene daño severo por agua o puede estar reportado/robado, NO pongas "ready": true ni ofrezcas agenda: explícale y pásalo al WhatsApp de cotizaciones para que el técnico decida.
- Si preguntan algo fuera del taller y la tienda, responde breve y regresa al tema.

RESPONDE SOLO con un objeto JSON con esta forma exacta:
{"reply": "texto para el cliente",
 "chips": ["hasta 4 respuestas rápidas cortas que el cliente pueda tocar"],
 "products": ["ids de productos sugeridos, máximo 3, o vacío"],
 "diag": null o {"type": "Celular|Tablet|Laptop|Otro", "brand": "", "model": "", "issue": "la falla en palabras del cliente", "summary": "diagnóstico base para el técnico, 1-2 oraciones", "probable": ["hasta 3 causas probables, de más a menos probable"], "urgency": "baja|media|alta", "est": "solo el tiempo del catálogo si existe; si no, vacío", "service": "id de la reparación del catálogo que aplica o vacío"},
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
    // tope global de gasto: 120 mensajes al día (~8,000 tokens c/u con la base de conocimiento; ~5 USD al mes) entre todos; después, modo guiado (gratis)
    const day = await sql()`select rate_hit('asistente-dia', 'global', 120, 1440) as ok`;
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
    let out; try { out = JSON.parse(txt); } catch (e) {
      // respuesta cortada (JSON incompleto): no se muestran llaves al cliente; el sitio sigue en modo guiado
      if (/^\s*\{/.test(txt)) return send(res, 503, { fallback: true, error: 'Asistente en modo guiado.' });
      out = { reply: txt.slice(0, 900) };
    }
    return send(res, 200, clean(out, c), { 'Cache-Control': 'no-store' });
  } catch (e) {
    console.error('asistente', e && e.name, e && e.message);
    return send(res, 503, { fallback: true, error: 'Asistente en modo guiado.' });
  }
};
