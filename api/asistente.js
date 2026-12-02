// POST /api/asistente — asistente con IA (Vercel AI Gateway). Cuerpo: {messages:[{role:'user'|'assistant', content}]}.
// Responde JSON validado: {reply, chips[], products[], diag|null, ready}. Si la IA no está disponible
// (sin saldo, error o tiempo agotado) responde 503 {fallback:true} y el sitio sigue en modo guiado.
// Patrón de los bots de atención con IA: reglas + datos reales del negocio en el mensaje de sistema, respuesta
// estructurada que el sitio valida, y traspaso a una persona (folio + WhatsApp) cuando ya hay información suficiente.
const { send, readBody, ipHash, isJson, loadContent, sql, str, photoData } = require('./_lib');

const MODEL = process.env.AI_MODEL || 'google/gemini-2.5-flash-lite';
const URL = 'https://ai-gateway.vercel.sh/v1/chat/completions';
const URG = ['baja', 'media', 'alta'];
const TYPES = ['Celular', 'Tablet', 'Laptop', 'Otro'];

let cache = null, cacheAt = 0;
async function content() {
  if (cache && Date.now() - cacheAt < 60e3) return cache;
  cache = await loadContent(false); cacheAt = Date.now(); return cache;
}

// Lo que sabe del taller: docs/asistente-ia.md (versión compacta de docs/asistente-contexto.md), generado con tools/conocimiento.js.
// Va primero y siempre igual: el proveedor reutiliza esa parte entre mensajes (caché), así cuesta menos.
const KB = require('./_conocimiento');

function system(c) {
  const s = c.settings || {};
  const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX');
  const reps = (c.plans || []).filter((p) => p.active).map((p) => `- [${p.id}] ${p.name}: ${p.sub || ''} (equipos: ${(p.devices || []).join(', ')}${p.price > 0 && !p.pending ? '; desde ' + money(p.price) : ''}${p.time ? '; tiempo según el taller: ' + p.time : ''})`).join('\n');
  // productos de ejemplo (precio provisional): sin precio, para no darlo como real
  const prods = (c.products || []).filter((p) => p.active && p.stock > 0).slice(0, 60).map((p) => `[${p.id}] ${p.name} · ${p.cat}${p.price > 0 && !p.demo && !p.pending ? ' · ' + money(p.price) : ''}${p.desc ? ' · ' + String(p.desc).slice(0, 60) : ''}`).join('\n');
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

PRODUCTOS EN EXISTENCIA (solo sugiere estos, por su id; sin precio = «consultar»):
${prods}

=== CÓMO RESPONDES EN ESTE CHAT ===
- Conversa como un técnico experto y amable: lee todo lo que ya dijo el cliente, no repitas preguntas ya contestadas y no vuelvas a saludar después del primer mensaje.
- Breve: máximo 3 oraciones y UNA sola pregunta por mensaje (la más útil para afinar el diagnóstico según el árbol).
- Aporta algo en cada respuesta: una causa probable, un consejo práctico o qué se revisa; no solo preguntes.
- Seguridad primero (batería inflada, agua, humo): dilo antes que cualquier otra cosa.
- Un precio, tiempo o garantía solo existe si aparece en DATOS DEL PANEL, NOTAS DE LA DUEÑA o el catálogo (única excepción a las reglas 1, 3 y 7); dalo como aproximado («desde», «aprox.»), nunca como promesa. Si no aparece, el WhatsApp de cotizaciones.
- Vendedor sin presionar: sugiere hasta 3 productos del catálogo solo con relación clara (pantalla → mica o funda; no carga → cable o cargador; equipo nuevo → funda). No insistas.
- Cuando ya tengas equipo, marca y modelo y la falla, arma el diagnóstico ("diag") y pon "ready": true para ofrecer «Agendar revisión» (el técnico recibe el caso con folio). Si pregunta precio o tiempo, o no quiere agendar, dale el WhatsApp de cotizaciones.
- Regla 5 (garantía de fábrica, agua severa, reportado/robado): sin "ready" ni agenda; explícale y pásalo al WhatsApp de cotizaciones.
- Fotos: si el cliente manda una foto, di en 1 oración qué daño VISIBLE se nota (cristal roto, puerto sucio o quemado, batería inflada, humedad, mensaje en pantalla) y úsalo en el diagnóstico ("diag.summary" y "probable"). Si no se distingue bien, dilo y pide otra foto con más luz. No inventes lo que no se ve: una falla interna (no enciende, no carga sin daño visible) no se confirma con foto. Si la foto no es de un equipo, dilo con amabilidad y sigue con el diagnóstico.
- Fuera del taller y la tienda: responde breve y regresa al tema.
- "chips" son RESPUESTAS que el cliente tocaría para contestar tu pregunta, escritas como él las diría y que respondan exactamente lo que preguntaste (p. ej. a «¿se cayó o se mojó?» → "Se cayó", "Se mojó", "Ninguna de las dos"; a «¿qué modelo es?» → "No sé el modelo"). Nunca escribas chips como preguntas. Máximo 4, de 1 a 4 palabras.

RESPONDE SOLO con un objeto JSON con esta forma exacta:
{"reply": "texto para el cliente",
 "chips": ["respuestas del cliente a tu pregunta, máximo 4"],
 "products": ["ids de productos sugeridos, máximo 3, o vacío"],
 "diag": null o {"type": "Celular|Tablet|Laptop|Otro", "brand": "", "model": "", "issue": "la falla en palabras del cliente", "summary": "diagnóstico base para el técnico, 1-2 oraciones", "probable": ["hasta 3 causas probables, de más a menos probable"], "checks": ["hasta 4 cosas que se revisan en el taller"], "urgency": "baja|media|alta", "est": "solo el tiempo del catálogo si existe; si no, vacío", "service": "id de la reparación del catálogo que aplica o vacío"},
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
      checks: (Array.isArray(d.checks) ? d.checks : []).map((x) => str(x, 120)).filter(Boolean).slice(0, 4),
      urgency: URG.includes(d.urgency) ? d.urgency : '', est: str(d.est, 60), service: reps.has(d.service) ? d.service : ''
    };
    if (!d.summary && !d.issue) d = null;
  }
  return {
    reply: str(o.reply, 900) || '¿Me cuentas un poco más de tu equipo?',
    chips: (Array.isArray(o.chips) ? o.chips : []).map((x) => str(x, 40).replace(/[¿?]/g, '').trim()).filter(Boolean).slice(0, 4),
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
  const raw = (b && Array.isArray(b.messages) ? b.messages : []).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string').slice(-16);
  // Fotos: solo se mandan a la IA las del ÚLTIMO mensaje del cliente (máx. 3, validadas); las anteriores quedan como texto
  // («ya viste N foto(s)»), así cada foto se cobra una vez y no en todos los turnos siguientes.
  const msgs = raw.map((m, i) => {
    const text = m.content.slice(0, 600), imgs = m.role === 'user' && Array.isArray(m.images) ? m.images.slice(0, 3) : [];
    if (!imgs.length) return { role: m.role, content: text };
    if (i !== raw.length - 1) return { role: 'user', content: `${text}${text ? ' ' : ''}(Antes te mandé ${imgs.length} foto${imgs.length > 1 ? 's' : ''} de mi equipo; ya la${imgs.length > 1 ? 's' : ''} viste.)`.trim() };
    const ok = imgs.map(photoData).filter(Boolean);
    if (!ok.length) return { role: 'user', content: text || 'Te quise mandar una foto pero no se pudo.' };
    return { role: 'user', content: [{ type: 'text', text: text || `Te mando ${ok.length > 1 ? ok.length + ' fotos' : 'una foto'} de mi equipo.` }].concat(ok.map((p) => ({ type: 'image_url', image_url: { url: p.url } }))) };
  });
  while (msgs.length && msgs[0].role === 'assistant') msgs.shift(); // la conversación empieza con el cliente (el saludo ya está en las reglas)
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return send(res, 400, { error: 'Escribe tu mensaje.' });
  const auth = process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (!auth) return send(res, 503, { fallback: true, error: 'Asistente en modo guiado.' });
  try {
    const ip = ipHash(req);
    const ok = await sql()`select rate_hit('asistente', ${ip}, 40, 10) as ok`;
    if (!ok[0].ok) return send(res, 429, { error: 'Muchos mensajes seguidos. Espera unos minutos o escríbenos por WhatsApp.' });
    // tope global de gasto: 120 mensajes al día (~4,500 tokens c/u con la base de conocimiento; dentro del crédito gratuito de AI Gateway) entre todos; después, modo guiado (gratis)
    // tope diario por conexión (25): una sola persona no puede gastar el tope de todos; pasado el suyo, sigue en modo guiado
    const mine = await sql()`select rate_hit('asistente-ipdia', ${ip}, 25, 1440) as ok`;
    if (!mine[0].ok) return send(res, 503, { fallback: true, error: 'Asistente en modo guiado.' });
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
