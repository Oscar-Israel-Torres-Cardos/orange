// POST /api/taller — funciones públicas del taller (sin sesión).
//   {action:'crear', customer, phone, device:{type,brand,model}, issue, ai, appt}  → crea un folio (lo usa el asistente)
//   {action:'rastrear', folio, tel}  ó  {action:'rastrear', token}                 → estatus para el cliente
// Límites por conexión: 5 folios por hora y 20 consultas de rastreo cada 10 minutos (evita adivinar folios).
const { sql, send, readBody, ipHash, isJson, str, folio, publicRepair, notify } = require('./_lib');

const TYPES = ['Celular', 'Tablet', 'Laptop', 'Otro'];
const URG = ['baja', 'media', 'alta'];

// Diagnóstico base del asistente: solo campos conocidos y acotados.
function cleanAi(a) {
  if (!a || typeof a !== 'object') return null;
  const out = {
    summary: str(a.summary, 600),
    probable: (Array.isArray(a.probable) ? a.probable : []).map((x) => str(x, 120)).filter(Boolean).slice(0, 3),
    urgency: URG.includes(a.urgency) ? a.urgency : '',
    est: str(a.est, 60),
    service: /^[A-Za-z0-9_-]{1,40}$/.test(String(a.service || '')) ? String(a.service) : '',
    products: (Array.isArray(a.products) ? a.products : []).filter((x) => /^[A-Za-z0-9_-]{1,40}$/.test(String(x))).slice(0, 4),
    mode: a.mode === 'guiado' ? 'guiado' : 'ia'
  };
  return out.summary || out.probable.length ? out : null;
}

const phone10 = (p) => { const d = String(p || '').replace(/\D/g, ''); return d.length === 12 && d.startsWith('52') ? d.slice(2) : d; };

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (!isJson(req)) return send(res, 415, { error: 'Solicitud no válida' });
  let b;
  try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Solicitud no válida' }); }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return send(res, 400, { error: 'Solicitud no válida' });
  const db = sql(), ip = ipHash(req);
  try {
    if (b.action === 'crear') {
      if (b.website) return send(res, 400, { error: 'Solicitud no válida' }); // campo trampa
      const customer = str(b.customer, 60), phone = phone10(b.phone), issue = str(b.issue, 600);
      const d = b.device && typeof b.device === 'object' ? b.device : {};
      const device = { type: TYPES.includes(d.type) ? d.type : 'Otro', brand: str(d.brand, 40), model: str(d.model, 60) };
      if (!customer) return send(res, 400, { error: 'Escribe tu nombre.' });
      if (!/^\d{10}$/.test(phone)) return send(res, 400, { error: 'Escribe tu WhatsApp a 10 dígitos.' });
      if (issue.length < 3) return send(res, 400, { error: 'Cuéntanos qué le pasa a tu equipo.' });
      let appt = null;
      if (b.appt) {
        const t = new Date(String(b.appt)).getTime(), now = Date.now();
        if (Number.isFinite(t) && t > now + 15 * 60e3 && t < now + 31 * 864e5) appt = new Date(t).toISOString();
      }
      const ok = await db`select rate_hit('folio', ${ip}, 5, 60) as ok`;
      if (!ok[0].ok) return send(res, 429, { error: 'Ya registraste varios equipos seguidos. Escríbenos por WhatsApp y te ayudamos.' });
      const ai = cleanAi(b.ai);
      const hist = JSON.stringify([{ s: 'agendado', at: new Date().toISOString(), note: '' }]);
      const r = await db`insert into repairs (customer, phone, device, issue, ai, appt, history, ip_hash)
        values (${customer}, ${phone}, ${JSON.stringify(device)}::jsonb, ${issue}, ${ai ? JSON.stringify(ai) : null}::jsonb, ${appt}, ${hist}::jsonb, ${ip})
        returning num, token`;
      const f = folio(r[0].num);
      // aviso al técnico (no detiene la respuesta más de ~4 s; si falla, el folio ya está en el panel)
      const when = appt ? new Date(appt).toLocaleString('es-MX', { timeZone: 'America/Merida', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'sin cita';
      const eq = [device.type, device.brand, device.model].filter(Boolean).join(' ');
      await notify(`🍊 Nuevo folio ${f}\n${customer} · ${phone}\n${eq}\nFalla: ${issue.slice(0, 160)}${ai && ai.summary ? '\nDiagnóstico base: ' + ai.summary.slice(0, 220) : ''}\nCita: ${when}`).catch(() => {});
      return send(res, 200, { folio: f, token: r[0].token });
    }

    if (b.action === 'rastrear') {
      const ok = await db`select rate_hit('rastreo', ${ip}, 20, 10) as ok`;
      if (!ok[0].ok) return send(res, 429, { error: 'Demasiadas búsquedas seguidas. Espera unos minutos.' });
      let r = [];
      const token = String(b.token || '');
      if (token) {
        if (!/^[a-f0-9]{32}$/.test(token)) return send(res, 404, { error: 'Ese enlace no es válido.' });
        r = await db`select * from repairs where token = ${token} and status <> 'cancelado'`;
      } else {
        const n = Number(String(b.folio || '').replace(/\D/g, '')), tel = String(b.tel || '').replace(/\D/g, '');
        if (!n || !/^\d{4}$/.test(tel)) return send(res, 400, { error: 'Escribe tu folio y los últimos 4 dígitos de tu teléfono.' });
        r = await db`select * from repairs where num = ${n} and right(phone, 4) = ${tel} and status <> 'cancelado'`;
      }
      if (!r.length) return send(res, 404, { error: 'No encontramos ese folio con esos datos. Revisa el folio y los 4 dígitos.' });
      return send(res, 200, publicRepair(r[0]), { 'Cache-Control': 'no-store' });
    }

    return send(res, 400, { error: 'Acción no válida' });
  } catch (e) {
    console.error('taller', e);
    return send(res, 500, { error: 'No pudimos completar la solicitud. Inténtalo de nuevo o escríbenos por WhatsApp.' });
  }
};
