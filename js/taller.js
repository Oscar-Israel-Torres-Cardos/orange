/* Orange — taller en el sitio público: asistente inteligente (diagnóstico + vendedor) y rastreo de folios.
   - Asistente: conversa con /api/asistente (IA). Si la IA no está disponible, sigue en modo guiado con botones
     (mismas reparaciones del panel). Al tener equipo y falla ofrece agendar: crea un folio en /api/taller.
   - Rastreo (#/rastreo y #/rastreo/<enlace>): estatus real del folio, como una paquetería (patrón «pizza tracker»).
   Todo el texto visible sale de los ajustes del panel (settings.texts / settings.taller) con respaldo aquí. */
(function () {
  const TF = window.TF; if (!TF) return;
  const { $, $$, esc, ic, money } = TF;
  const S = () => TF.S();
  const tx = () => S().texts || {};
  const tz = () => S().tz || 'America/Mexico_City';
  const CLIENT = ['recibido', 'diagnostico', 'refaccion', 'reparacion', 'listo']; // lo que el cliente ve (el técnico maneja más)
  const ST_IC = { agendado: 'clock', recibido: 'box', diagnostico: 'search', refaccion: 'chip', reparacion: 'wrench', listo: 'check', entregado: 'spark' };
  const ST_M = { agendado: 'celular', recibido: 'sorpresa', diagnostico: 'lentes', refaccion: 'duda', reparacion: 'lentes', listo: 'emocion', entregado: 'corazon' };
  const stLbl = (s) => ((S().taller || {}).stages || {})[s] || s;
  const stSub = (s) => ((S().taller || {}).stageSub || {})[s] || '';
  const DEV_ART = { Celular: 'celular', Tablet: 'tablet', Laptop: 'laptop' };
  const fmt = (d, o) => { try { return new Date(d).toLocaleString('es-MX', Object.assign({ timeZone: tz() }, o)); } catch (e) { return ''; } };
  const when = (d) => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  const devName = (d) => [d && d.brand, d && d.model].filter(Boolean).join(' ') || (d && d.type) || 'Tu equipo';
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-fx');

  async function post(path, body) {
    const ac = window.AbortController ? new AbortController() : null, t = ac ? setTimeout(() => ac.abort(), 12000) : 0;
    try {
      const r = await fetch(path, Object.assign({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' }, ac ? { signal: ac.signal } : {}));
      const j = await r.json().catch(() => ({}));
      return { ok: r.ok, status: r.status, j };
    } catch (e) { return { ok: false, status: 0, j: { error: 'Sin conexión. Revisa tu internet e inténtalo de nuevo.' } }; } finally { clearTimeout(t); }
  }
  // folios de este navegador, para volver a rastrearlos sin escribir nada
  const myFolios = () => { try { return JSON.parse(localStorage.getItem('tf_folios') || '[]').filter((x) => x && /^[a-f0-9]{32}$/.test(x.token)).slice(0, 5); } catch (e) { return []; } };
  const saveFolio = (f) => { try { localStorage.setItem('tf_folios', JSON.stringify([f].concat(myFolios().filter((x) => x.token !== f.token)).slice(0, 5))); } catch (e) {} };
  const trackUrl = (token) => location.origin + '/#/rastreo/' + token;

  /* ==================== asistente ==================== */
  // Estado de la conversación (se conserva al cambiar de página durante la visita).
  let C = null;
  // la plática se conserva al cambiar de página; tras 30 min sin actividad empieza una nueva
  const load = () => { try { C = JSON.parse(sessionStorage.getItem('tf_chat') || 'null'); } catch (e) { C = null; } if (!C || !Array.isArray(C.m) || !C.at || Date.now() - C.at > 30 * 60e3) reset(); };
  const save = () => { try { C.at = Date.now(); sessionStorage.setItem('tf_chat', JSON.stringify(C)); } catch (e) {} };
  function reset() {
    C = { m: [], mode: 'ia', g: {}, diag: null, busy: false };
    const hi = String(tx().assistantHi || '¡Hola! Soy Orange, tu asistente virtual.').trim();
    bot(`${hi} ${tx().asisAsk || ''}`.trim(), [
      { t: 'Diagnosticar mi equipo', a: 'start' }, { t: 'Rastrear mi equipo', a: 'go', v: '#/rastreo' },
      { t: 'Ver accesorios', a: 'go', v: '#/tienda' }, { t: 'Hablar por WhatsApp', a: 'wa' }
    ]);
  }
  function bot(text, chips, extra) { C.m.push(Object.assign({ r: 'b', t: text, chips: chips || [] }, extra || {})); }
  function user(text) { C.m.forEach((m) => { m.chips = []; }); C.m.push({ r: 'u', t: text }); }

  const waMsg = () => {
    const d = C.diag;
    return `Hola, vengo del asistente de ${S().name || 'Orange'}.` + (d ? `\nEquipo: ${[d.type, d.brand, d.model].filter(Boolean).join(' ')}\nFalla: ${d.issue || ''}` : '');
  };

  function productCards(ids) {
    const list = (ids || []).map((id) => TF.findP(id)).filter((p) => p && p.active);
    if (!list.length) return '';
    return `<div class="ch-prods">${list.map((p) => {
      const sell = p.price > 0 && p.stock > 0 && !TF.DB.offline;
      return `<div class="ch-prod"><img src="${TF.img(p.img)}" alt="" loading="lazy"><b>${esc(p.name)}</b><span>${p.price > 0 ? money(p.price) : 'Consultar precio'}</span>
        ${sell ? `<button type="button" class="ch-add" data-a="add" data-id="${esc(p.id)}">${ic('plus')} Agregar</button>` : `<a class="ch-add" href="#/tienda/${encodeURIComponent(p.cat || '')}" data-t="close">Ver</a>`}</div>`;
    }).join('')}</div>`;
  }
  function diagCard(d) {
    if (!d) return '';
    const urg = { alta: 'Urgente', media: 'Pronto', baja: 'Sin prisa' }[d.urgency];
    return `<div class="ch-diag"><span class="ch-k">${ic('search')} Diagnóstico base</span>
      <b>${esc([d.type, d.brand, d.model].filter(Boolean).join(' · '))}</b>
      ${d.summary ? `<p>${esc(d.summary)}</p>` : ''}
      ${(d.probable || []).length ? `<ul>${d.probable.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="ch-tags">${urg ? `<span class="u-${esc(d.urgency)}">${esc(urg)}</span>` : ''}${d.est ? `<span>${ic('clock')} ${esc(d.est)}</span>` : ''}</div>
      <small>${esc(tx().asisDisclaimer || '')}</small>
      <button type="button" class="btn sm block" data-t="agenda">${ic('arrow')} Agendar revisión en el taller</button></div>`;
  }

  // agenda: próximos 7 días con horario y horas en punto (hoy, desde dentro de 1 hora)
  function slots() {
    const out = [], now = new Date(); now.setSeconds(0, 0); // sin segundos: la hora elegida se compara exacta
    const local = (d) => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: tz(), year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d); const g = (k) => (p.find((x) => x.type === k) || {}).value; return { y: g('year'), mo: g('month'), da: g('day'), wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')), min: +g('hour') * 60 + +g('minute') }; };
    // diferencia entre la hora del taller y UTC (Mérida no usa horario de verano, pero se calcula igual)
    const off = (d) => { const l = local(d); return Date.UTC(+l.y, +l.mo - 1, +l.da, Math.floor(l.min / 60), l.min % 60) - d.getTime(); };
    for (let i = 0; i < 8 && out.length < 6; i++) {
      const day = new Date(now.getTime() + i * 864e5), L = local(day), h = TF.hoursFor ? TF.hoursFor(L.wd) : { a: 600, b: 1200 };
      if (!h) continue;
      const times = [];
      for (let m = Math.ceil(h.a / 60) * 60; m <= h.b - 60; m += 60) {
        if (i === 0 && m < L.min + 60) continue;
        const utc = Date.UTC(+L.y, +L.mo - 1, +L.da, Math.floor(m / 60), m % 60) - off(day);
        times.push({ m, iso: new Date(utc).toISOString() });
      }
      if (times.length) out.push({ label: i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : fmt(day, { weekday: 'short', day: 'numeric' }), times });
    }
    return out;
  }
  const hhmm = (m) => { const h = Math.floor(m / 60), mi = m % 60; return `${((h + 11) % 12) + 1}:${String(mi).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  function agendaCard() {
    const sl = slots(), A = C.ag || (C.ag = { day: 0, t: '' });
    const day = sl[A.day] || sl[0];
    return `<form class="ch-form" data-t="agenda-form" novalidate><span class="ch-k">${ic('clock')} Agenda tu revisión</span>
      <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label>Tu nombre<input name="n" maxlength="60" autocomplete="name" required value="${esc(A.n || '')}"></label>
      <label>Tu WhatsApp (10 dígitos)<input name="p" inputmode="numeric" autocomplete="tel-national" maxlength="14" required value="${esc(A.p || '')}"></label>
      ${sl.length ? `<p class="ch-sub">¿Cuándo traes tu equipo?</p>
      <div class="ch-days" role="radiogroup" aria-label="Día">${sl.map((d, i) => `<button type="button" role="radio" aria-checked="${i === A.day}" data-t="ag-day" data-v="${i}">${esc(d.label)}</button>`).join('')}</div>
      <div class="ch-times" role="radiogroup" aria-label="Hora">${day ? day.times.map((t) => `<button type="button" role="radio" aria-checked="${A.t === t.iso}" data-t="ag-time" data-v="${t.iso}">${hhmm(t.m)}</button>`).join('') : ''}
        <button type="button" role="radio" aria-checked="${A.t === 'libre'}" data-t="ag-time" data-v="libre">Paso cuando pueda</button></div>` : ''}
      <button class="btn block" type="submit">${ic('check')} Registrar mi folio</button></form>`;
  }
  function folioCard(m) {
    const link = trackUrl(m.token);
    const msg = `Hola, registré mi equipo en el asistente de ${S().name || 'Orange'}.\nFolio: *${m.folio}*${m.appt ? '\nCita: ' + when(m.appt) : ''}\nRastreo: ${link}`;
    return `<div class="ch-folio"><span class="ch-k">${ic('check')} Folio registrado</span><b class="fol">${esc(m.folio)}</b>
      <p>${esc(tx().folioOk || '')}</p>${m.appt ? `<p class="ch-sub">${ic('clock')} ${esc(when(m.appt))}</p>` : ''}
      <a class="btn sm block" href="#/rastreo/${esc(m.token)}" data-t="close">${ic('search')} Ver mi rastreo</a>
      <a class="btn-soft sm block" target="_blank" rel="noopener" href="${esc(TF.waUrl(msg, true))}">${ic('wa')} Escribir por WhatsApp</a></div>`;
  }
  let shown = 0; // mensajes ya dibujados: solo los nuevos se animan
  function msgHtml(m, i) {
    const nw = i >= shown ? ' new' : '';
    if (m.r === 'u') return `<div class="ch-m u${nw}"><p>${esc(m.t)}</p></div>`;
    const last = i === C.m.length - 1;
    const chips = last && m.chips && m.chips.length ? `<div class="ch-chips">${m.chips.map((c, k) => c.a === 'wa'
      ? `<a class="chip" target="_blank" rel="noopener" href="${esc(TF.waUrl(waMsg(), true))}">${ic('wa')} ${esc(c.t)}</a>`
      : `<button type="button" class="chip" data-t="chip" data-v="${k}">${esc(c.t)}</button>`).join('')}</div>` : '';
    return `<div class="ch-m b${nw}"><img class="av" src="${TF.STK('celular')}" alt=""><div class="ch-b">${m.t ? `<p>${esc(m.t)}</p>` : ''}${diagCard(m.diag)}${productCards(m.products)}${m.form === 'agenda' && last ? agendaCard() : ''}${m.folio ? folioCard(m) : ''}${chips}</div></div>`;
  }
  function paint(scroll) {
    const box = $('#ch-list'); if (!box) return;
    const prev = shown;
    box.innerHTML = C.m.map(msgHtml).join('') + (C.busy ? '<div class="ch-m b typing new"><img class="av" src="' + TF.STK('celular') + '" alt=""><div class="ch-b"><i></i><i></i><i></i></div></div>' : '');
    shown = C.m.length;
    // lector de pantalla: se anuncia solo lo último que dijo el asistente (no toda la conversación)
    const live = $('#ch-live'), lastB = C.m[C.m.length - 1];
    if (live) live.textContent = C.busy ? 'Escribiendo…' : prev !== shown && lastB && lastB.r === 'b' ? (lastB.t || (lastB.folio ? 'Folio ' + lastB.folio + ' registrado' : '')) : live.textContent;
    const inp = $('#ch-in'); if (inp) { inp.placeholder = C.mode === 'guiado' && C.g.step === 'model' ? 'Ej. Samsung A54, iPhone 13…' : 'Escribe tu mensaje…'; }
    if (scroll !== false) requestAnimationFrame(() => { box.scrollTop = box.scrollHeight; });
    save();
  }

  // ---- modo IA ----
  async function ask(text) {
    if (C.mode === 'guiado') return guidedText(text);
    user(text); C.busy = true; paint();
    const conv = C; // si mientras tanto empiezan otra plática, esta respuesta se descarta
    const hist = C.m.filter((m) => (m.r === 'u' || m.r === 'b') && m.t).slice(-16).map((m) => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t }));
    const r = await post('/api/asistente', { messages: hist });
    if (C !== conv) return;
    C.busy = false;
    if (r.ok && r.j && r.j.reply) {
      const j = r.j; if (j.diag) C.diag = j.diag;
      const chips = (j.chips || []).filter((t) => !/agend/i.test(t)).map((t) => ({ t, a: 'send' }));
      if (j.ready) chips.unshift({ t: 'Agendar revisión', a: 'agenda' });
      chips.push({ t: 'Hablar por WhatsApp', a: 'wa' });
      bot(j.reply, chips.slice(0, 5), { products: j.products, diag: j.ready ? j.diag : null });
    } else if (r.status === 429) {
      bot(r.j.error || 'Muchos mensajes seguidos. Escríbenos por WhatsApp.', [{ t: 'Hablar por WhatsApp', a: 'wa' }]);
    } else if (!(r.status === 503 || (r.j && r.j.fallback))) {
      C.m.pop(); // se quita su mensaje para que lo vuelva a mandar tal cual
      bot(r.status === 0 ? 'Parece que se fue el internet. Revisa tu conexión y vuelve a enviarlo.' : 'No alcancé a responder. ¿Me lo mandas otra vez?', [{ t: text, a: 'send' }, { t: 'Hablar por WhatsApp', a: 'wa' }]);
    } else {
      // sin IA: se sigue con el diagnóstico guiado sin perder lo que ya escribió
      C.mode = 'guiado';
      if (C.pref && C.pref.dev) { C.g = { dev: C.pref.dev, id: C.pref.id }; bot('Te ayudo paso a paso.', []); askModel(); }
      else { C.g = { issueTxt: text }; bot('Te ayudo paso a paso. ¿Qué equipo es?', devChips()); C.g.step = 'dev'; }
    }
    paint();
  }

  // ---- modo guiado (sin IA): equipo → falla → modelo → golpe/agua → diagnóstico base ----
  const devChips = () => [['Celular', 'phone'], ['Tablet', 'tablet'], ['Laptop', 'laptop']].map(([t]) => ({ t, a: 'g-dev', v: t }));
  // En modo guiado también se puede escribir: el texto se usa según el paso en el que va.
  function guidedText(text) {
    user(text);
    const st = C.g.step;
    if (st === 'model') { C.g.model = text; askHit(); }
    else if (st === 'issue') { C.g.id = 'otro'; C.g.issueTxt = text; askModel(); }
    else if (st === 'hit') { C.g.issueTxt = [C.g.issueTxt, text].filter(Boolean).join(' · '); C.g.hit = /moj|agua|liquid/i.test(text) ? 'agua' : /cay|golpe|caída/i.test(text) ? 'golpe' : 'no'; guidedDiag(); }
    else if (st === 'done') { bot('Lo anoto para el técnico. ¿Agendamos tu revisión?', [{ t: 'Agendar revisión', a: 'agenda' }, { t: 'Hablar por WhatsApp', a: 'wa' }]); if (C.diag) C.diag.issue = [C.diag.issue, text].filter(Boolean).join(' · '); }
    else { C.g.issueTxt = [C.g.issueTxt, text].filter(Boolean).join(' · '); bot('¿Qué equipo es?', devChips()); C.g.step = 'dev'; }
    paint();
  }
  function askIssue() {
    const list = TF.forDev(C.g.dev);
    bot('¿Qué le pasa?', list.map((p) => ({ t: p.name, a: 'g-issue', v: p.id })).concat([{ t: 'Otra falla', a: 'g-issue', v: 'otro' }]));
    C.g.step = 'issue';
  }
  function askModel() { bot('¿Qué marca y modelo es? Escríbelo abajo.', []); C.g.step = 'model'; }
  function askHit() { bot('¿Tuvo un golpe, una caída o se mojó?', [{ t: 'Se cayó o se golpeó', a: 'g-hit', v: 'golpe' }, { t: 'Se mojó', a: 'g-hit', v: 'agua' }, { t: 'No, nada de eso', a: 'g-hit', v: 'no' }]); C.g.step = 'hit'; }
  // categorías de la tienda que suelen servir según la reparación (por el ícono de la reparación)
  const CAT_FOR = { pantalla: ['Micas', 'Fundas'], crack: ['Micas', 'Fundas'], carga: ['Cargadores y cables', 'Power banks'], plug: ['Cargadores y cables', 'Power banks'], bateria: ['Power banks', 'Cargadores y cables'], audio: ['Audífonos', 'Bocinas'], agua: ['Fundas'] };
  function guidedDiag() {
    const g = C.g, p = TF.DB.data.plans.find((x) => x.id === g.id);
    const [brand, ...rest] = String(g.model || '').trim().split(/\s+/);
    const issue = p ? p.name : (g.issueTxt || 'Otra falla');
    const extra = g.hit === 'agua' ? ' Como se mojó, apágalo y no lo cargues hasta que lo revisemos.' : g.hit === 'golpe' ? ' El golpe puede haber dañado piezas internas; lo revisamos completo.' : '';
    const d = { type: g.dev || 'Otro', brand: brand || '', model: rest.join(' '), issue: g.issueTxt && p ? `${p.name}: ${g.issueTxt}` : issue,
      summary: ((p && p.sub) || 'Revisión general del equipo.') + extra, probable: p && Array.isArray(p.perks) ? p.perks.slice(0, 2) : [],
      urgency: g.hit === 'agua' ? 'alta' : 'media', est: (p && p.time) || 'Te confirmamos en el taller', service: p ? p.id : '' };
    C.diag = d;
    const cats = CAT_FOR[(p && p.icon) || (g.hit === 'agua' ? 'agua' : '')] || [];
    const prods = TF.DB.data.products.filter((x) => x.active && x.stock > 0 && cats.includes(x.cat)).slice(0, 2).map((x) => x.id);
    bot(`Listo, aquí tienes un diagnóstico base.${prods.length ? ' También te dejo algo que te puede servir.' : ''}`, [{ t: 'Agendar revisión', a: 'agenda' }, { t: 'Hablar por WhatsApp', a: 'wa' }], { diag: d, products: prods });
    g.step = 'done';
  }

  function chip(c) {
    if (!c) return;
    switch (c.a) {
      case 'go': close(); location.hash = c.v; return;
      case 'start':
        user(c.t);
        if (C.mode === 'guiado') { bot('¿Qué equipo es?', devChips()); C.g = { step: 'dev' }; paint(); return; }
        bot('¡Va! Cuéntame: ¿qué equipo es, qué marca y modelo, y qué le pasa?', [{ t: 'Se me rompió la pantalla', a: 'send' }, { t: 'No carga', a: 'send' }, { t: 'Se mojó', a: 'send' }, { t: 'Se calienta mucho', a: 'send' }]);
        paint(); return;
      case 'send': ask(c.t); return;
      case 'new': reset(); shown = 0; paint(); return;
      case 'agenda': user(c.t); agenda(); return;
      case 'g-dev': user(c.t); C.g.dev = c.v; askIssue(); paint(); return;
      case 'g-issue': user(c.t); C.g.id = c.v; askModel(); paint(); return;
      case 'g-hit': user(c.t); C.g.hit = c.v; guidedDiag(); paint(); return;
    }
  }
  function agenda() {
    bot(C.diag ? 'Déjame tus datos y elige cuándo traes tu equipo. El técnico lo recibe ya con tu diagnóstico.' : 'Déjame tus datos y cuéntale al técnico qué le pasa a tu equipo.', [], { form: 'agenda' });
    paint();
    setTimeout(() => { const f = $('.ch-form [name="n"]'); if (f && !f.value) f.focus({ preventScroll: true }); }, 60);
  }
  async function submitAgenda(form) {
    const A = C.ag || (C.ag = {});
    A.n = form.n.value.trim(); A.p = form.p.value.replace(/\D/g, '').replace(/^52(?=\d{10}$)/, '');
    if (!A.n) { TF.toast('Escribe tu nombre'); form.n.focus(); return; }
    if (!/^\d{10}$/.test(A.p)) { TF.toast('Escribe tu WhatsApp a 10 dígitos'); form.p.focus(); return; }
    const d = C.diag || {};
    const issue = d.issue || C.m.filter((m) => m.r === 'u').map((m) => m.t).slice(-3).join(' · ') || 'Revisión general';
    const btn = form.querySelector('[type="submit"]'); btn.disabled = true; btn.textContent = 'Registrando…';
    const r = await post('/api/taller', { action: 'crear', website: form.website.value, customer: A.n, phone: A.p, issue,
      device: { type: d.type || C.g.dev || 'Otro', brand: d.brand || '', model: d.model || C.g.model || '' },
      appt: A.t && A.t !== 'libre' ? A.t : null,
      ai: C.diag ? Object.assign({}, C.diag, { mode: C.mode, products: (C.m.slice().reverse().find((m) => m.products && m.products.length) || {}).products || [] }) : null });
    if (!r.ok) { btn.disabled = false; btn.textContent = 'Registrar mi folio'; TF.toast(r.j.error || 'No pudimos registrar tu folio. Inténtalo de nuevo.'); return; }
    saveFolio({ folio: r.j.folio, token: r.j.token, at: new Date().toISOString() });
    C.m.forEach((m) => { if (m.form) delete m.form; });
    bot('', [{ t: tx().chatAgain || 'Empezar otra consulta', a: 'new' }], { folio: r.j.folio, token: r.j.token, appt: A.t && A.t !== 'libre' ? A.t : null });
    C.ag = null; paint();
  }

  // ---- panel del asistente (se dibuja dentro de .asis-pop) ----
  function pop() {
    return `<div class="ch-hd"><img src="${TF.STK('celular')}" alt=""><div><b>${esc(S().name || 'Orange')}</b><span><i class="dot"></i>Asistente · responde al instante</span></div>
      <button type="button" class="ch-new" data-t="reset">${ic('plus')} ${esc(tx().chatNew || 'Nueva')}</button>
      <button type="button" class="ch-x" data-a="asis" aria-label="Cerrar">${ic('x')}</button></div>
      <div class="ch-list" id="ch-list" role="log" aria-live="off" tabindex="-1" aria-label="Conversación"></div><span class="sr" id="ch-live" aria-live="polite"></span>
      <form class="ch-bar" data-t="send"><input id="ch-in" autocomplete="off" maxlength="500" placeholder="Escribe tu mensaje…" aria-label="Mensaje para el asistente"><button class="ch-send" type="submit" aria-label="Enviar">${ic('arrow')}</button></form>`;
  }
  function close() { const a = $('#asis'); if (a && a.classList.contains('open')) { const b = $('.asis-btn', a); if (b) b.click(); } }
  function opened() {
    if (!C || Date.now() - (C.at || 0) > 30 * 60e3) load(); shown = C.m.length; paint();
    const pop = $('#asis-pop'), full = window.matchMedia('(max-width:560px)').matches;
    if (pop) { if (full) pop.setAttribute('aria-modal', 'true'); else pop.removeAttribute('aria-modal'); }
    // computadora: directo a escribir; celular: al inicio de la conversación (sin abrir el teclado de golpe)
    setTimeout(() => { const t = window.matchMedia('(pointer:fine)').matches ? $('#ch-in') : $('#ch-list'); if (t) t.focus({ preventScroll: true }); }, 80);
  }
  // iPhone: el alto de pantalla no se encoge con el teclado; se usa el área visible real
  if (window.visualViewport) {
    const fit = () => document.documentElement.style.setProperty('--vvh', window.visualViewport.height + 'px');
    window.visualViewport.addEventListener('resize', fit); fit();
  }

  /* ==================== rastreo ==================== */
  function page(arg) {
    const x = Object.assign({ k: 'Rastrea tu equipo', t: '¿Cómo va mi reparación?', s: '' }, tx().rastreo || {});
    const mine = myFolios();
    return `<div class="page-h"><div class="wrap"><div><span class="kicker" data-h><i class="kdot"></i>${esc(x.k)}</span><h1 class="display split">${esc(x.t)}</h1>${x.s ? `<p data-h>${esc(x.s)}</p>` : ''}</div>
      <span class="page-art is-stk"><img src="${TF.STK('lentes')}" alt="" decoding="async"></span></div></div>
      <section class="sec trk"><div class="wrap">
        <form class="trk-form" data-t="track" data-r novalidate>
          <label><span>Folio</span><div class="trk-f"><i>OR-</i><input name="f" inputmode="numeric" maxlength="8" placeholder="0042" autocomplete="off" required></div></label>
          <label><span>Últimos 4 dígitos de tu teléfono</span><input name="t" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off" required></label>
          <button class="btn" type="submit">${ic('search')} Rastrear</button>
        </form>
        ${mine.length ? `<div class="trk-mine" data-r><span class="mono">Tus folios en este teléfono</span>${mine.map((f) => `<a class="chip" href="#/rastreo/${esc(f.token)}">${esc(f.folio)}</a>`).join('')}</div>` : ''}
        <div id="trk-out" aria-live="polite">${arg ? '<div class="trk-load"><i></i></div>' : ''}</div>
      </div></section>`;
  }
  // Rastreo para el cliente: solo las etapas que le importan, de arriba hacia abajo (como una paquetería).
  // La cita no se rastrea: el folio «se activa» cuando el equipo llega al taller.
  function result(r) {
    const msg = `Hola, quiero saber de mi equipo. Folio *${r.folio}*.`;
    const wa = `<a class="btn" target="_blank" rel="noopener" href="${esc(TF.waUrl(msg, true))}">${ic('wa')} Preguntar por WhatsApp</a>`;
    const art = DEV_ART[(r.device || {}).type] || 'celular';
    const top = (title, sub, icon, mascot) => `<div class="trk-top"><div class="trk-dev"><img src="assets/prod/${art}.svg" alt=""><span class="trk-badge">${ic(icon)}</span></div>
        <div class="trk-id"><span class="mono">${esc(r.folio)} · ${esc(devName(r.device))}</span><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
        <img class="trk-m" src="${TF.STK(mascot)}" alt=""></div>`;
    const lower = (t) => (r.name && t ? `${r.name}, ${t.charAt(0).toLowerCase()}${t.slice(1)}` : t);
    if (r.status === 'agendado') {
      return `<article class="trk-card st-agendado" data-r>${top(tx().trkWait || 'Aún no recibimos tu equipo', lower(tx().trkWaitSub || ''), 'clock', 'celular')}
        ${r.appt ? `<div class="trk-info"><div><span>${ic('clock')} ${r.apptOk ? 'Cita confirmada' : 'Cita propuesta'}</span><p>${esc(when(r.appt))}</p></div></div>` : ''}
        <div class="trk-ctas">${wa}</div></article>`;
    }
    if (r.status === 'cancelado') return `<article class="trk-card" data-r>${top('Folio cancelado', 'Escríbenos si tienes dudas.', 'x', 'duda')}<div class="trk-ctas">${wa}</div></article>`;
    const done = r.status === 'entregado', cur = done ? CLIENT.length : CLIENT.indexOf(r.status);
    const hist = (s) => (r.history || []).filter((h) => h.s === s).pop();
    const info = [
      r.eta && !done && r.status !== 'listo' ? [ic('clock'), 'Entrega estimada', when(r.eta)] : null,
      r.finalDiag ? [ic('wrench'), 'Diagnóstico del técnico', r.finalDiag] : null,
      r.quote != null ? [ic('coin'), 'Cotización', money(r.quote) + (r.quoteNote ? ` · ${r.quoteNote}` : '')] : null,
      r.base && !r.finalDiag ? [ic('search'), 'Diagnóstico inicial', r.base.summary] : null
    ].filter(Boolean);
    return `<article class="trk-card st-${esc(r.status)}" data-r>
      ${top(done ? 'Entregado' : stLbl(r.status), lower(done ? '¡gracias por tu confianza!' : stSub(r.status)), done ? 'spark' : ST_IC[r.status] || 'clock', done ? 'corazon' : ST_M[r.status] || 'celular')}
      <ol class="trk-tl" aria-label="Avance de tu reparación">${CLIENT.map((s, i) => { const h = hist(s), st = i < cur ? 'done' : i === cur ? 'on' : '';
        return `<li class="${st}"${i === cur ? ' aria-current="step"' : ''}><span class="dotc">${i < cur ? ic('check') : ic(ST_IC[s])}</span><div><b>${esc(stLbl(s))}</b>${h && st ? `<span>${esc(fmt(h.at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</span>` : ''}${h && h.note && st ? `<p>${esc(h.note)}</p>` : ''}</div></li>`; }).join('')}</ol>
      ${info.length ? `<div class="trk-info">${info.map(([i, k, v]) => `<div><span>${i} ${esc(k)}</span><p>${esc(v)}</p></div>`).join('')}</div>` : ''}
      <div class="trk-ctas">${wa}<button type="button" class="btn-soft" data-t="refresh">${ic('arrow')} Actualizar</button></div>
      <p class="trk-upd mono">Actualizado ${esc(fmt(r.updated || r.date, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</p></article>`;
  }
  let last = null, poll = 0, pollQ = '';
  async function track(q) {
    const out = $('#trk-out'); if (!out) return;
    if (!last || JSON.stringify(last.q) !== JSON.stringify(q)) out.innerHTML = '<div class="trk-load"><i></i></div>';
    const r = await post('/api/taller', Object.assign({ action: 'rastrear' }, q));
    if (!$('#trk-out')) return;
    if (!r.ok) { clearInterval(poll); out.innerHTML = `<div class="trk-err" data-r><img src="${TF.STK('duda')}" alt=""><p>${esc(r.j.error || 'No pudimos consultar tu folio.')}</p></div>`; last = null; return; }
    last = { q, r: r.j };
    out.innerHTML = result(r.j);
    if (r.j && q.token) saveFolio({ folio: r.j.folio, token: q.token, at: new Date().toISOString() });
    // se actualiza sola cada minuto mientras la página esté a la vista
    if (!poll || pollQ !== JSON.stringify(q)) {
      clearInterval(poll); pollQ = JSON.stringify(q);
      poll = setInterval(() => { if (!$('#trk-out')) return clearInterval(poll); if (!document.hidden && last) track(last.q); }, 90000);
      TF.timers.push(poll);
    }
  }
  function after(arg) {
    clearInterval(poll); poll = 0; pollQ = ''; last = null;
    if (arg && /^[a-f0-9]{32}$/.test(arg)) track({ token: arg });
    else if (arg) { const o = $('#trk-out'); if (o) o.innerHTML = ''; }
  }

  /* ==================== eventos ==================== */
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('[data-t]'); if (!el) return;
    switch (el.dataset.t) {
      case 'chip': { const m = C.m[C.m.length - 1]; chip(m && m.chips[+el.dataset.v]); break; }
      case 'agenda': user('Agendar revisión'); agenda(); break;
      case 'ag-day': C.ag.day = +el.dataset.v; C.ag.t = ''; keepForm(); paint(false); break;
      case 'ag-time': C.ag.t = el.dataset.v; keepForm(); paint(false); break;
      case 'reset': reset(); shown = 0; paint(); { const i = $('#ch-in'); if (i && window.matchMedia('(pointer:fine)').matches) i.focus({ preventScroll: true }); } break;
      case 'close': close(); break;
      case 'asis-from': openWith(el.dataset.dev, el.dataset.id); break;
      case 'refresh': if (last) track(last.q); break;
    }
  });
  // guarda lo escrito en la agenda antes de volver a dibujarla
  function keepForm() { const f = $('.ch-form'); if (f && C.ag) { C.ag.n = f.n.value; C.ag.p = f.p.value; } }
  document.addEventListener('submit', (e) => {
    const f = e.target; if (!f.dataset || !f.dataset.t) return;
    e.preventDefault();
    if (f.dataset.t === 'send') { const i = $('#ch-in'); const v = (i.value || '').trim(); if (!v || C.busy) return; i.value = ''; ask(v); }
    else if (f.dataset.t === 'agenda-form') submitAgenda(f);
    else if (f.dataset.t === 'track') {
      const n = f.f.value.replace(/\D/g, ''), t = f.t.value.replace(/\D/g, '');
      if (!n) { TF.toast('Escribe tu folio'); f.f.focus(); return; }
      if (!/^\d{4}$/.test(t)) { TF.toast('Escribe los últimos 4 dígitos de tu teléfono'); f.t.focus(); return; }
      track({ folio: n, tel: t });
    }
  });

  // Desde «¿Qué le pasó a tu equipo?»: abre el chat con equipo y falla ya elegidos (la IA o el modo guiado siguen desde el modelo)
  function openWith(dev, id) {
    const p = TF.DB.data.plans.find((x) => x.id === id);
    const a = $('#asis'); if (a && !a.classList.contains('open')) { const b = $('.asis-btn', a); if (b) b.click(); }
    reset(); shown = C.m.length;
    C.pref = { dev, id: p ? id : 'otro' };
    const text = `Mi ${String(dev || 'equipo').toLowerCase()}: ${p ? p.name.toLowerCase() : 'tiene otra falla'}`;
    if (C.mode === 'guiado') { user(text); C.g = { dev, id: C.pref.id }; askModel(); paint(); } else ask(text);
  }
  TF.taller = { pop, opened, page, after, myFolios, openWith };
})();
