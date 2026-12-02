// POST /api/taller — funciones públicas del taller (sin sesión).
//   {action:'crear', customer, phone, device:{type,brand,model}, issue, ai, appt}  → crea un folio (lo usa el asistente)
//   {action:'rastrear', folio, tel}  ó  {action:'rastrear', token}                 → estatus para el cliente
// Límites por conexión: 5 folios por hora y 20 consultas de rastreo cada 10 minutos (evita adivinar folios).
const { sql, send, readBody, ipHash, isJson, str, folio, publicRepair, notify, firstName, photoData } = require('./_lib');
// El aviso al técnico se manda DESPUÉS de responder al cliente (waitUntil de Vercel): el folio sale al instante
// y CallMeBot tiene hasta ~6.5 s para contestar. Sin el paquete (vista local) se espera normal.
let waitUntil = (p) => p; try { ({ waitUntil } = require('@vercel/functions')); } catch (e) {}

const TYPES = ['Celular', 'Tablet', 'Laptop', 'Otro'];
const URG = ['baja', 'media', 'alta'];

// Diagnóstico base del asistente: solo campos conocidos y acotados.
function cleanAi(a) {
  if (!a || typeof a !== 'object') return null;
  const out = {
    summary: str(a.summary, 600),
    probable: (Array.isArray(a.probable) ? a.probable : []).map((x) => str(x, 120)).filter(Boolean).slice(0, 3),
    checks: (Array.isArray(a.checks) ? a.checks : []).map((x) => str(x, 120)).filter(Boolean).slice(0, 4),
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
      if (!ok[0].ok) return send(res, 429, { error: 'Varios registros seguidos. Escríbenos por WhatsApp' });
      // tope global contra abuso desde muchas conexiones: 60 folios GUARDADOS en la última hora (cuentan los reales, no los
      // intentos). Un taller de pueblo registra unos pocos al día: nunca estorba al uso normal.
      const recent = await db`select count(*)::int as n from repairs where created_at > now() - interval '60 minutes'`;
      if (recent[0].n >= 60) return send(res, 429, { error: 'Muchos registros ahora. Escríbenos por WhatsApp' });
      const ai = cleanAi(b.ai);
      const hist = JSON.stringify([{ s: 'agendado', at: new Date().toISOString(), note: '' }]);
      const r = await db`insert into repairs (customer, phone, device, issue, ai, appt, history, ip_hash)
        values (${customer}, ${phone}, ${JSON.stringify(device)}::jsonb, ${issue}, ${ai ? JSON.stringify(ai) : null}::jsonb, ${appt}, ${hist}::jsonb, ${ip})
        returning id, num, token`;
      const f = folio(r[0].num);
      // fotos del asistente (máx. 3, ya validadas): se guardan con el folio para el técnico. Si alguna falla, el folio sigue.
      const photos = (Array.isArray(b.photos) ? b.photos : []).slice(0, 3).map(photoData).filter(Boolean);
      // Topes para que nadie llene la base (plan gratis de Neon: 0.5 GB): 6 fotos al día por conexión,
      // ~50 MB al día entre todos y ~200 MB guardados en total. Si se pasa, el folio se registra sin fotos.
      let nPh = 0;
      if (photos.length) {
        // fotos de folios cancelados hace más de una semana: se liberan antes de medir el espacio
        try { await db`delete from repair_photos p using repairs r where p.repair_id = r.id and r.status = 'cancelado' and coalesce((select max((h->>'at')::timestamptz) from jsonb_array_elements(r.history) h where h->>'s' = 'cancelado'), r.updated_at) < now() - interval '7 days'`; } catch (e) { console.error('limpieza fotos', e.message); }
        try {
          const cap = await db`select coalesce((select sum(octet_length(data)) from repair_photos where created_at > now() - interval '24 hours'), 0)::bigint as day,
            coalesce((select sum(octet_length(data)) from repair_photos), 0)::bigint as total`;
          if (Number(cap[0].day) < 50e6 && Number(cap[0].total) < 200e6) {
            for (const p of photos) {
              const okp = await db`select rate_hit('foto', ${ip}, 6, 1440) as ok`; if (!okp[0].ok) break;
              await db`insert into repair_photos (repair_id, mime, data) values (${r[0].id}, ${p.mime}, decode(${p.buf.toString('base64')}, 'base64'))`; nPh++;
            }
          }
        } catch (e) { console.error('fotos', e.message); }
      }
      // aviso al técnico (no detiene la respuesta más de ~4 s; si falla, el folio ya está en el panel)
      const when = appt ? new Date(appt).toLocaleString('es-MX', { timeZone: 'America/Merida', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'sin cita';
      const eq = [device.type, device.brand, device.model].filter(Boolean).join(' ');
      // al servicio de avisos solo va el nombre de pila (el teléfono y lo demás se ven en el panel)
      waitUntil(notify(`🍊 Nuevo folio ${f}\n${firstName(customer)}\n${eq}\nFalla: ${issue.slice(0, 160)}${ai && ai.summary ? '\nDiagnóstico base: ' + ai.summary.slice(0, 220) : ''}\nCita: ${when}${nPh ? `\n📷 ${nPh} foto${nPh > 1 ? 's' : ''} en el panel` : ''}`).catch(() => {}));
      return send(res, 200, { folio: f, token: r[0].token, photos: nPh });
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
        // contra adivinar desde muchas conexiones: tras 8 intentos fallidos, ese folio se bloquea 1 hora (el enlace privado sigue sirviendo)
        // El intento se registra ANTES de buscar y con candado (rate_hit): consultas simultáneas no pueden saltarse el tope.
        const okF = await db`select rate_hit('rastreo-f', ${String(n)}, 8, 60) as ok`;
        if (!okF[0].ok) return send(res, 429, { error: 'Ese folio tuvo varios intentos con datos equivocados. Usa el enlace que te mandamos por WhatsApp o escríbenos.' });
        r = await db`select * from repairs where num = ${n} and right(phone, 4) = ${tel} and status <> 'cancelado'`;
        // si los datos coinciden, ese intento no cuenta como fallido
        if (r.length) await db`delete from rate_hits where ctid = (select ctid from rate_hits where kind = 'rastreo-f' and ip_hash = ${String(n)} order by at desc limit 1)`;
      }
      if (!r.length) return send(res, 404, { error: 'No encontramos ese folio con esos datos. Revisa el folio y los 4 dígitos.' });
      return send(res, 200, publicRepair(r[0]), { 'Cache-Control': 'no-store' });
    }

    return send(res, 400, { error: 'Acción no válida' });
  } catch (e) {
    console.error('taller', e);
    return send(res, 500, { error: 'No se pudo. Intenta de nuevo o escríbenos por WhatsApp' });
  }
};
