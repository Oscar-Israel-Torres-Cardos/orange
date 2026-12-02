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
  const save = () => { C.at = Date.now(); try { sessionStorage.setItem('tf_chat', JSON.stringify(C)); } catch (e) { try { sessionStorage.setItem('tf_chat', JSON.stringify(Object.assign({}, C, { ph: [] }))); } catch (e2) {} if (C.ph && C.ph.some(Boolean) && !C.phWarn) { C.phWarn = true; TF.toast('No recargues la página: tus fotos se perderían'); } } };
  // fotos de un mensaje (arreglo de índices en C.ph; las quitadas quedan en null)
  const phIds = (m) => (m.ph == null ? [] : [].concat(m.ph)), phLive = (m) => phIds(m).filter((k) => C.ph && C.ph[k]);
  function reset() {
    let sinIA = false; try { sinIA = !!sessionStorage.getItem('tf_guiado'); } catch (e) {}
    C = { m: [], mode: sinIA ? 'guiado' : 'ia', g: {}, diag: null, busy: false, ph: [] }; // ph: fotos del cliente (data URL, máx. 3)
    const hi = String(tx().assistantHi || '¡Hola! Soy Orange, tu asistente virtual.').trim();
    bot(`${hi} ${tx().asisAsk || ''}`.trim(), [
      { t: 'Diagnosticar mi equipo', a: 'start' }, { t: 'Rastrear mi equipo', a: 'go', v: '#/rastreo' },
      { t: 'Ver accesorios', a: 'go', v: '#/tienda' }, { t: 'Hablar por WhatsApp', a: 'wa' }
    ]);
  }
  const botQ = (t, ch, ex) => bot(t, ch, ex);
  function bot(text, chips, extra) { C.m.push(Object.assign({ r: 'b', t: text, chips: chips || [] }, extra || {})); }
  // Sugerencias de productos: solo se muestran al momento si el cliente pidió accesorios; si no, se guardan
  // y se ofrecen al final, después de registrar su folio (para no interrumpir el diagnóstico ni la agenda).
  const ACC = /funda|mica|cargador|cable|aud[ií]fono|bocina|power ?bank|memoria|usb|accesorio|smartwatch/i;
  // «cuánto cuesta cambiar la bocina» o «el cargador no sirve» son reparación, no compra
  const REP = /\b(cambi\w*|repar\w*|arregl\w*|compon\w*)\b|\bno (sirve|funciona|carga|suena|jala|prende|se escucha)\b/;
  const PIDE = { test: (t) => { t = nrm(t); return ACC.test(t) && !REP.test(t) && (/\b(venden|vendes|tienen|tienes|manejan|maneja|busco|quiero|necesito|comprar?|precio|cuanto)\b|^\W*hay\b/.test(t) || t.trim().split(/\s+/).length <= 3); } };
  const keep = (ids) => { C.sug = [...new Set([].concat(C.sug || [], ids || []))].slice(0, 3); };
  function user(text) { C.m.forEach((m) => { m.chips = []; }); C.m.push({ r: 'u', t: text }); }

  const waMsg = () => {
    const d = C.diag, g = C.g || {};
    if (d) return `Hola, vengo del asistente de ${S().name || 'Orange'}.\nEquipo: ${[d.type, d.brand, d.model].filter(Boolean).join(' ')}\nFalla: ${d.issue || ''}`;
    const eq = [g.dev, g.model && g.model !== 'Modelo por confirmar' ? g.model : ''].filter(Boolean).join(' ');
    return `Hola, vengo del asistente de ${S().name || 'Orange'}${g.precio ? ' y quiero una cotización' : ''}.` + (eq ? `\nEquipo: ${eq}` : '') + (g.note ? `\nLo que pasa: ${g.note}` : '');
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
    const falla = String(d.issue || '').split(' · ')[0].slice(0, 70);
    return `<div class="ch-diag"><span class="ch-k">${ic('search')} Tu diagnóstico</span>
      <b>${esc([d.type, d.brand, d.model].filter(Boolean).join(' · '))}</b>${falla && !String(d.summary || '').toLowerCase().startsWith(falla.toLowerCase()) ? `<p class="ch-falla">${esc(falla)}</p>` : ''}
      ${d.summary ? `<p>${esc(d.summary)}</p>` : ''}
      ${(d.probable || []).length ? `<p class="ch-sub">Causas probables</p><ul>${d.probable.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      ${(d.checks || []).length ? `<p class="ch-sub">En el taller se revisa</p><ul>${d.checks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
      <div class="ch-tags">${d.price ? `<span class="ch-price">${ic('tag')} ${esc(d.price)}</span>` : ''}${urg ? `<span class="u-${esc(d.urgency)}">${esc(urg)}</span>` : ''}${d.est ? `<span>${ic('clock')} ${esc(d.est)}</span>` : ''}</div>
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
      <div class="ch-days" role="radiogroup" aria-label="Día">${sl.map((d, i) => `<button type="button" role="radio" aria-checked="${i === A.day}" tabindex="${i === A.day ? 0 : -1}" data-t="ag-day" data-v="${i}">${esc(d.label)}</button>`).join('')}</div>
      <div class="ch-times" role="radiogroup" aria-label="Hora">${day ? day.times.map((t, k) => `<button type="button" role="radio" aria-checked="${A.t === t.iso}" tabindex="${A.t === t.iso || (!A.t && k === 0) ? 0 : -1}" data-t="ag-time" data-v="${t.iso}">${hhmm(t.m)}</button>`).join('') : ''}
        <button type="button" role="radio" aria-checked="${A.t === 'libre'}" tabindex="${A.t === 'libre' || (!A.t && !(day && day.times.length)) ? 0 : -1}" data-t="ag-time" data-v="libre">Paso cuando pueda</button></div>` : ''}
      <button class="btn block" type="submit">${ic('check')} Registrar mi folio</button></form>`;
  }
  function folioCard(m) {
    const link = trackUrl(m.token);
    const msg = `Hola, registré mi equipo en el asistente de ${S().name || 'Orange'}.\nFolio: *${m.folio}*${m.name ? '\nNombre: ' + m.name : ''}${m.eq ? '\nEquipo: ' + m.eq : ''}${m.issue ? '\nFalla: ' + m.issue : ''}\nCita: ${m.appt ? when(m.appt) : 'paso cuando pueda'}${m.nph ? `\nFotos: ${m.nph} (ya están en tu folio)` : ''}\nRastreo: ${link}`;
    return `<div class="ch-folio"><span class="ch-k">${ic('check')} Folio registrado</span><b class="fol">${esc(m.folio)}</b>
      <p>${esc(tx().folioOk || '')}</p>${m.nph ? `<p class="ch-sub">${ic('camera')} ${m.nph === 1 ? 'Tu foto ya está' : `Tus ${m.nph} fotos ya están`} en el folio</p>` : ''}${m.appt ? `<p class="ch-sub">${ic('clock')} ${esc(when(m.appt))}</p>` : ''}
      <a class="btn sm block" target="_blank" rel="noopener" href="${esc(TF.waUrl(msg, true))}">${ic('wa')} Mandar mi folio por WhatsApp</a>
      <a class="btn-soft sm block" href="#/rastreo/${esc(m.token)}" data-t="close">${ic('search')} Ver mi rastreo</a></div>`;
  }
  let shown = 0; // mensajes ya dibujados: solo los nuevos se animan
  function msgHtml(m, i) {
    const nw = i >= shown ? ' new' : '';
    if (m.r === 'u') { const live = phLive(m); if (phIds(m).length && !live.length && !m.t) return '';
      const done = C.m.some((x) => x.folio);
      const imgs = live.map((k) => `<span class="ch-phw"><img class="ch-photo" src="${esc(C.ph[k])}" alt="Foto que enviaste">${done ? '' : `<button type="button" class="ch-phx" data-t="ph-del" data-v="${k}" aria-label="Quitar esta foto">${ic('x')}</button>`}</span>`).join('');
      return `<div class="ch-m u${nw}">${imgs}${m.t ? `<p>${esc(m.t)}</p>` : ''}</div>`; }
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
    shown = C.m.length; camState();
    // lector de pantalla: se anuncia solo lo último que dijo el asistente (no toda la conversación)
    const live = $('#ch-live'), lastB = C.m[C.m.length - 1];
    if (live) live.textContent = C.busy ? 'Escribiendo…' : prev !== shown && lastB && lastB.r === 'b' ? (lastB.t || (lastB.folio ? 'Folio ' + lastB.folio + ' registrado' : '')) : live.textContent;
    const inp = $('#ch-in'); if (inp) { inp.placeholder = C.mode === 'guiado' && C.g.step === 'model' ? 'Ej. Samsung A54, iPhone 13…' : 'Escribe tu mensaje…'; }
    box.insertAdjacentHTML('beforeend', '<button type="button" class="ch-more" data-t="ch-more" tabindex="-1" aria-hidden="true" aria-label="Ver lo de abajo" title="Ver lo de abajo">' + ic('arrow') + '</button>');
    if (scroll !== false) requestAnimationFrame(() => {
      // Respuesta nueva del asistente más alta que la ventana del chat (diagnóstico, folio, productos): se muestra desde su
      // inicio, como ChatGPT o Claude, para que se lea el diagnóstico y no solo el botón del final. Lo corto baja al final.
      const msgs = box.querySelectorAll(':scope > .ch-m'), first = prev < shown ? [...msgs].slice(prev).find((el) => el.classList.contains('b') && !el.classList.contains('typing')) : null;
      const top = first ? first.offsetTop - 12 : 0;
      if (first && box.scrollHeight - top > box.clientHeight) box.scrollTo({ top, behavior: reduce() ? 'auto' : 'smooth' });
      else box.scrollTop = box.scrollHeight;
      moreBtn();
    });
    save();
  }
  // pastilla «Ver lo de abajo»: aparece mientras quede contenido sin ver debajo
  function moreBtn() {
    const box = $('#ch-list'), b = box && $('.ch-more', box); if (!b) return;
    const on = box.scrollHeight - box.scrollTop - box.clientHeight > 48;
    b.classList.toggle('on', on); b.tabIndex = on ? 0 : -1; b.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  document.addEventListener('scroll', (e) => { if (e.target && e.target.id === 'ch-list') moreBtn(); }, true);

  // ---- modo IA ----
  async function ask(text, ph) {
    if (C.mode === 'guiado') return guidedText(text);
    user(text); if (ph != null) C.m[C.m.length - 1].ph = ph;
    C.busy = true; paint();
    const conv = C; // si mientras tanto empiezan otra plática, esta respuesta se descarta
    // la foto va con su mensaje (el servidor solo se la pasa a la IA en el turno en que se manda)
    // la foto viaja solo en el turno en que se manda; en los siguientes va una marca vacía (el servidor solo cuenta
    // cuántas hubo), así no se vuelve a subir con los datos del teléfono del cliente
    // las fotos que la IA no alcanzó a ver (falló) no se marcan como vistas: van solo como texto
    const sel = C.m.filter((m) => (m.r === 'u' || m.r === 'b') && (m.t || phLive(m).length || m.seen)).slice(-16);
    const hist = sel.map((m, i) => { const L = phLive(m), o = { role: m.r === 'u' ? 'user' : 'assistant', content: m.t || '' };
      if (L.length && i === sel.length - 1) o.images = L.map((k) => C.ph[k]);
      else if (L.length && m.seen) o.images = L.map(() => '');
      else if (m.seen && !L.length && !o.content) o.content = '(Mandé una foto.)';
      else if (L.length && !o.content) o.content = '(Mandé una foto para el técnico.)';
      return o; });
    const r = await post('/api/asistente', { messages: hist });
    if (C !== conv) return;
    C.busy = false;
    if (r.ok && r.j && r.j.reply) {
      const j = r.j; if (j.diag) C.diag = j.diag;
      const um = sel[sel.length - 1]; if (um && um.r === 'u') um.seen = true;
      const chips = (j.chips || []).filter((t) => !/agend/i.test(t)).map((t) => ({ t, a: 'send' }));
      if (j.ready) chips.unshift({ t: 'Agendar revisión', a: 'agenda' });
      chips.push({ t: 'Hablar por WhatsApp', a: 'wa' });
      const now = PIDE.test(text); if (!now) keep(j.products);
      bot(j.reply, chips.slice(0, 5), { products: now ? j.products : [], diag: j.ready ? j.diag : null });
    } else if (r.status === 429) {
      bot(r.j.error || 'Muchos mensajes seguidos. Escríbenos por WhatsApp.', [{ t: 'Hablar por WhatsApp', a: 'wa' }]);
    } else if (ph != null) {
      // la foto no se pudo revisar (sin IA o sin conexión): se queda en la plática y le llega al técnico con el folio
      if (r.status === 503 || (r.j && r.j.fallback)) { C.mode = 'guiado'; try { sessionStorage.setItem('tf_guiado', '1'); } catch (e) {} C.g = C.pref && C.pref.dev ? { dev: C.pref.dev, fam: C.pref.fam || null, row: null } : {}; }
      bot('¡Gracias! Tu foto le llega al técnico junto con tu folio. ¿Qué le pasa a tu equipo? Escríbelo con tus palabras.', [{ t: 'Hablar por WhatsApp', a: 'wa' }]);
    } else if (!(r.status === 503 || (r.j && r.j.fallback))) {
      C.m.pop(); // se quita su mensaje para que lo vuelva a mandar tal cual
      bot(r.status === 0 ? 'Parece que se fue el internet. Revisa tu conexión y vuelve a enviarlo.' : 'No alcancé a responder. ¿Me lo mandas otra vez?', [{ t: text, a: 'send' }, { t: 'Hablar por WhatsApp', a: 'wa' }]);
    } else {
      // sin IA: se sigue con el diagnóstico guiado sin perder lo que ya escribió
      C.mode = 'guiado'; try { sessionStorage.setItem('tf_guiado', '1'); } catch (e) {}
      C.g = C.pref && C.pref.dev ? { dev: C.pref.dev, fam: C.pref.fam || null, row: null } : {};
      C.m.pop(); paint(false); guidedText(text); return;
    }
    paint();
  }

  // ---- modo guiado (sin IA, gratis) con el conocimiento del taller (docs/asistente-contexto.md) ----
  // Mismo método del archivo: ficha (equipo, modelo) → familia del síntoma → síntoma → golpe o agua → causas probables
  // en orden y qué se revisa en el taller. Lo que el cliente escribe se interpreta por palabras clave (como los bots de
  // reglas de WhatsApp): avisos de seguridad primero, preguntas frecuentes, y equipo/modelo/síntoma si se reconocen.
  const nrm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const GUIA = () => window.TF_GUIA || [];
  const EXTRA = [
    { id: 'agua', t: 'Se mojó', rows: [{ s: 'Se mojó o le cayó líquido', c: ['Corrosión en placa y conectores', 'Cortos por humedad', 'Componentes sulfatados'], r: ['Desarme', 'limpieza ultrasónica', 'revisión de cortos y componentes sulfatados'] }] },
    { id: 'fisico', t: 'Golpe o caída', rows: [{ s: 'Golpe fuerte o marco doblado', c: ['Marco doblado que presiona pantalla, batería o placa', 'Daño interno escondido'], r: ['Enderezar o cambiar el marco según el modelo', 'revisar que no haya daño interno'] }] }
  ];
  // por familia: nombre corto, palabras clave, consejo para el cliente (del archivo), categorías de la tienda y reparación del catálogo
  const META = {
    '6.1': { t: 'No enciende o no carga', kw: ['prende', 'enciende', 'carga', 'cargar', 'cargador', 'pila', 'muerto', 'apaga'], tip: 'La mitad de los «no carga» son el puerto sucio o el cable: si puedes, prueba con otro cable y cargador.', cats: ['Cargadores y cables', 'Power banks'], plan: /carga/ },
    '6.2': { t: 'Pantalla y touch', kw: ['pantalla', 'touch', 'tactil', 'cristal', 'display', 'mica', 'lineas', 'manchas', 'estrell', 'rota', 'quebr'], tip: 'Hay pantalla original y genérica: cambian el color, el brillo, el touch y la duración, y por eso cambia el precio.', cats: ['Micas', 'Fundas'], plan: /pantalla/ },
    '6.3': { t: 'Batería', kw: ['bateria', 'pila', 'dura', 'descarga', 'infl', 'hinch', 'porcentaje'], tip: '', cats: ['Power banks', 'Cargadores y cables'], plan: /bater/ },
    '6.4': { t: 'Audio (micrófono, bocina)', kw: ['microfono', 'escuchan', 'escucho', 'bocina', 'audio', 'auricular', 'suena', 'sonido', 'llamadas', 'volumen'], tip: '¿Falla en llamadas, en notas de voz o en las dos? Eso indica cuál micrófono es.', cats: ['Audífonos', 'Bocinas'], plan: /micr|audio|bocina/ },
    '6.5': { t: 'Cámara', kw: ['camara', 'fotos', 'enfoca', 'borros', 'flash', 'lente'], tip: '', cats: [], plan: /c[aá]mara/ },
    '6.6': { t: 'Señal, WiFi o Bluetooth', kw: ['senal', 'servicio', 'wifi', 'bluetooth', 'red\\b', 'sim\\b', 'datos', 'compania', 'liberar', 'liberacion'], tip: 'Si el IMEI está reportado como robado o extraviado, el taller no lo puede liberar.', cats: [], plan: /liber/ },
    '6.7': { t: 'Software (lento, se reinicia, contraseña)', kw: ['lento', 'traba', 'reinicia', 'logo', 'bucle', 'virus', 'contrasena', 'patron', 'pin\\b', 'cuenta', 'google', 'icloud', 'actualiza', 'bloque'], tip: 'Ojo: el flasheo borra los datos, así que respalda antes si puedes.', cats: [], plan: /flash|sistema/ },
    agua: { t: 'Se mojó', kw: ['moj', 'agua\\b', 'liquido', 'cayo al', 'lluvia', 'refresco', 'humedad'], tip: 'No lo prendas ni lo cargues y tráelo lo antes posible al taller: entre más rápido se limpie, más se salva. No sirve el arroz ni la secadora. En daño por agua no se garantiza que quede al 100 %.', cats: ['Fundas'], plan: null },
    fisico: { t: 'Golpe o caída', kw: ['golpe', 'cayo', 'caida', 'doblado', 'marco'], tip: 'Un marco doblado puede presionar la pantalla, la batería o la placa; en el taller se revisa que no haya daño escondido.', cats: ['Fundas', 'Micas'], plan: null },
    '8.3': { t: 'Laptop', kw: ['laptop', 'compu', 'computadora', 'netbook', 'teclado', 'windows', 'ventilador'], tip: 'No damos precios de laptops por chat: cada modelo cambia la refacción.', cats: [], plan: /laptop|teclado/ }
  };
  const fams = (dev) => (dev === 'Laptop' ? GUIA().filter((f) => f.id === '8.3') : GUIA().filter((f) => f.id !== '8.3').concat(EXTRA));
  const famById = (id) => GUIA().concat(EXTRA).find((f) => f.id === id);
  const devChips = () => ['Celular', 'Tablet', 'Laptop'].map((t) => ({ t, a: 'g-dev', v: t }));
  const BRANDS = ['samsung', 'iphone', 'apple', 'xiaomi', 'redmi', 'poco', 'motorola', 'moto', 'huawei', 'honor', 'oppo', 'realme', 'zte', 'vivo', 'nokia', 'lg', 'lenovo', 'hp', 'dell', 'acer', 'asus', 'ipad', 'macbook', 'alcatel', 'infinix', 'tecno'];
  const STOP = new Set(['que', 'muy', 'con', 'los', 'las', 'del', 'por', 'para', 'pero', 'sin', 'una', 'uno', 'nada', 'solo', 'sola', 'esta', 'este', 'tiene', 'mas', 'como', 'cuando', 'todo', 'algo', 'cel', 'celular', 'telefono']);
  const words = (t) => nrm(t).replace(/[^a-z0-9ñ ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

  // Lo que se reconoce en un texto libre
  function read(text, dev) {
    const t = nrm(text), out = {};
    if (/laptop|compu|computadora|netbook|macbook/.test(t)) out.dev = 'Laptop';
    else if (/tablet|ipad/.test(t)) out.dev = 'Tablet';
    else if (/celular|telefono|movil|smartphone|iphone|samsung|xiaomi|redmi|motorola|huawei|oppo|honor|realme|\bcel\b/.test(t)) out.dev = 'Celular';
    const ws = nrm(text).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    const bi = ws.findIndex((w) => BRANDS.includes(w));
    if (bi >= 0) { const mw = []; for (const w of ws.slice(bi, bi + 3)) { if (/^(se|le|no|ya|que|mi|con|y|la|el|lo|me|es|de|del|al|esta|tiene|su|un|una)$/.test(w)) break; mw.push(w); } if (mw.length > 1 || /\d/.test(mw[0] || '')) out.model = mw.join(' ').replace(/\b\w/g, (c) => c.toUpperCase()); }
    // Samsung Galaxy con solo letra y número («la pantalla de un A32»)
    if (!out.model) { const gx = t.match(/\b(?:galaxy\s+)?([asm])\s?(\d{2,3})\b/); if (gx && !/\b\d{2,3}\s?(mah|gb|w|v|%|hrs?|horas|min|dias)\b/.test(t)) { out.model = 'Samsung ' + gx[1].toUpperCase() + gx[2]; out.dev = out.dev || 'Celular'; } }
    out.safety = /infl[oa]|hinch|levant[oa] la (tapa|pantalla)|se levanto|abombad/.test(t) ? 'bateria' : /humo|(olor|huele) a quemado|exploto|chispa|se quemo/.test(t) ? 'humo' : /moj|\bagua\b|liquido|lluvia|cayo al (agua|bano|escusado)/.test(t) ? 'agua' : '';
    out.hit = out.safety === 'agua' ? 'agua' : /cay|golpe|caida|doblad/.test(t) ? 'golpe' : '';
    out.rule6 = /robad|reportad|extraviad|garantia de (fabrica|la marca|marca)|(esta|sigue) en garantia (de|con) (la marca|fabrica|el fabricante)/.test(t);
    // síntoma: el renglón de la tabla que más palabras comparte (más las palabras clave de su familia)
    const tw = new Set(words(text));
    let best = null;
    for (const f of fams(dev || out.dev)) {
      const kw = (META[f.id] || {}).kw || [];
      const fk = kw.filter((k) => new RegExp('\\b' + k).test(t)).length;
      for (const r of f.rows) { const n = words(r.s).filter((w) => tw.has(w)).length, sc = n * 2 + fk; if (sc > (best ? best.sc : 1)) best = { f: f.id, r: f.rows.indexOf(r), sc, n }; }
    }
    if (best) { out.fam = best.f; out.row = best.n >= 2 ? best.r : null; }
    if (out.safety === 'bateria') { const f = GUIA().find((x) => x.id === '6.3'); const i = f ? f.rows.findIndex((r) => /tapa|levant/i.test(r.s)) : -1; out.fam = '6.3'; out.row = i >= 0 ? i : null; }
    return out;
  }
  // Preguntas frecuentes (reglas de oro y frases del archivo; datos del panel)
  const tel = (n) => { const d = String(n || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : ''; };
  function faq(text, sym) {
    const t = nrm(text), st = S(), rep = tel(st.waRepair || st.wa) || 'en Contacto', acc = tel(st.wa) || 'en Contacto';
    const hrs = (st.hours || []).map((h) => `${h.d}: ${h.h}`).join('; ');
    if (/cuanto (cuesta|sale|cobran|es)|precio|costo|cotiza/.test(t)) { if (C.g) C.g.precio = true; return `El precio depende de la marca, el modelo y de lo que salga en la revisión física. En el WhatsApp de cotizaciones (${rep}) te lo dan exacto.`; }
    if (/garantia/.test(t)) return `La garantía la confirma el taller según la reparación. Pregúntala en el WhatsApp de cotizaciones (${rep}).`;
    if (/cuanto (tiempo|tarda|se tardan)|cuando (esta|estara|queda)|para cuando|que tan rapido/.test(t)) return 'Los tiempos los confirma el taller según el modelo y si hay refacción disponible. Si ya dejaste tu equipo, en «Rastreo» ves en qué va.';
    if (/horario|a que hora|abren|cierran|abierto/.test(t)) return hrs ? `Nuestro horario: ${hrs}.` : `Pregunta el horario por WhatsApp${rep ? ' (' + rep + ')' : ''}.`;
    if (/donde (estan|queda|se ubican)|direccion|ubicacion|como llego/.test(t)) return st.address ? `Estamos en ${st.address}${st.addressRef ? ' (' + st.addressRef + ')' : ''}.` : 'La dirección está en la sección Contacto.';
    if (/\b(pagos?|pagar|pago con)\b|aceptan tarjeta|con tarjeta|tarjeta de (credito|debito)|transferencia|efectivo/.test(t)) return st.payments || 'Aceptamos tarjeta y transferencias.';
    if (/(puedo|les?|me pueden|para) (llamar|marcar)|numero (de telefono|para llamar)|telefono (de|del) (taller|tienda)|contestan (el telefono|llamadas)/.test(t)) return `${st.waOnly || 'Solo atendemos por WhatsApp, no respondemos llamadas.'} Reparaciones: ${rep} · accesorios: ${acc}.`;
    if (/domicilio|envio|\ba casa\b/.test(t)) return `Eso lo confirma el taller por WhatsApp (${rep}).`;
    if (/olvid\w* (el |mi )?(patron|pin|contrasena|clave)/.test(t)) return 'Si olvidaste tu patrón, PIN o contraseña, se desbloquea en el taller presentando comprobante de que el equipo es tuyo (ticket, caja o factura). Ojo: puede borrar los datos.';
    if (/cuenta (de )?google|icloud|frp|cuenta bloqueada/.test(t)) return 'El bloqueo de cuenta Google o iCloud solo lo quita el dueño con sus datos; el taller no quita cuentas de otra persona. Si olvidaste tu patrón o PIN, se desbloquea con comprobante de que el equipo es tuyo.';
    if (/liberar|liberacion|compania|operador/.test(t)) return 'Hacemos liberaciones si el IMEI no está reportado y el equipo no tiene adeudo con la compañía. El técnico confirma si aplica para tu modelo.';
    if (/respald|mis fotos|contactos|(perder|borra\w*) (mis |los )?datos/.test(t)) return 'Te recomendamos respaldar tus fotos, contactos y chats antes: algunas reparaciones pueden borrar datos y el taller no se hace responsable de la información sin respaldo.';
    if (/funda|mica|cargador|cable|audifono|bocina|power ?bank|memoria|accesorio/.test(t) && (!sym || /\b(venden|vendes|tienen|tienes|manejan|busco|quiero|necesito|comprar?)\b/.test(t))) return `Te dejo lo que tenemos en la tienda. Para confirmar modelo y existencias, escribe al WhatsApp de accesorios (${acc}).`;
    return '';
  }
  const prodsFor = (cats, text) => {
    const t = nrm(text || '');
    const want = /funda/.test(t) ? ['Fundas'] : /mica/.test(t) ? ['Micas'] : /cargador|cable/.test(t) ? ['Cargadores y cables'] : /audifono/.test(t) ? ['Audífonos'] : /bocina/.test(t) ? ['Bocinas'] : /power ?bank/.test(t) ? ['Power banks'] : /memoria|usb/.test(t) ? ['Memorias y USB'] : cats || [];
    return TF.DB.data.products.filter((x) => x.active && x.stock > 0 && want.includes(x.cat)).slice(0, 3).map((x) => x.id);
  };
  const SAFE = {
    bateria: '⚠️ Si la batería se infló, no lo cargues ni lo uses y tráelo al taller hoy: una batería inflada es peligrosa (riesgo de incendio).',
    humo: '⚠️ Desconéctalo y no lo uses. Si echa humo o huele a quemado, déjalo lejos de cosas que se quemen y tráelo al taller.',
    agua: '⚠️ No lo prendas ni lo cargues, y tráelo lo antes posible: entre más rápido se limpie, más se salva. El arroz y la secadora no sirven.'
  };

  // Siguiente pregunta según lo que ya se sabe (equipo → familia → síntoma → modelo → golpe/agua → resultado)
  function nextStep() {
    // si preguntó el precio, cada pregunta del diagnóstico ofrece también cotizar por WhatsApp
    const g = C.g, bot = (t, ch, ex) => botQ(t, (ch || []).concat((g.precio || g.safety) && !(ch || []).some((c) => c.a === 'wa') ? [{ t: g.precio ? 'Cotizar por WhatsApp' : 'Hablar por WhatsApp', a: 'wa' }] : []), ex);
    if (g.rule6) { bot('En ese caso (equipo en garantía de fábrica o que pudo ser reportado) el técnico tiene que valorarlo antes de recibirlo. Escríbele por WhatsApp y te dice qué procede.', [{ t: 'Hablar por WhatsApp', a: 'wa' }, { t: 'Empezar otra consulta', a: 'new' }]); g.step = 'done'; return; }
    if (!g.dev) { bot('¿Qué equipo es?', devChips()); g.step = 'dev'; return; }
    if (!g.fam) { bot('¿Qué tipo de falla tiene?', fams(g.dev).map((f) => ({ t: (META[f.id] || {}).t || f.t, a: 'g-fam', v: f.id })).concat([{ t: 'Otra falla', a: 'g-fam', v: 'otro' }])); g.step = 'fam'; return; }
    const f = famById(g.fam);
    if (g.fam !== 'otro' && f && g.row == null) {
      if (f.rows.length === 1) g.row = 0;
      else { bot('¿Cuál se parece más a lo que le pasa?', f.rows.map((r, i) => ({ t: r.s, a: 'g-row', v: i })).concat([{ t: 'Otra cosa', a: 'g-row', v: -1 }])); g.step = 'row'; return; }
    }
    if (!g.model) { bot('¿Qué marca y modelo es? Lo ves en Ajustes → Acerca del teléfono, o en la caja. Escríbelo abajo.', [{ t: 'No lo sé', a: 'g-model', v: '' }]); g.step = 'model'; return; }
    if (!g.hit && !['agua', 'fisico'].includes(g.fam)) { bot('¿Se cayó, se mojó o le pasó algo antes de fallar?', [{ t: 'Se cayó o se golpeó', a: 'g-hit', v: 'golpe' }, { t: 'Se mojó', a: 'g-hit', v: 'agua' }, { t: 'No, nada de eso', a: 'g-hit', v: 'no' }]); g.step = 'hit'; return; }
    gResult();
  }
  function gResult() {
    const g = C.g, f = famById(g.fam), r = f && g.row != null && g.row >= 0 ? f.rows[g.row] : null, meta = META[g.fam] || {};
    const plan = meta.plan ? TF.DB.data.plans.find((p) => p.active && meta.plan.test(nrm(p.name + ' ' + (p.icon || '')))) : null;
    const [brand, ...rest] = g.model === 'Modelo por confirmar' ? [''] : String(g.model || '').trim().split(/\s+/);
    const causes = r ? r.c.slice() : [];
    if (g.hit === 'agua' && g.fam !== 'agua') causes.unshift('Humedad o corrosión por el líquido');
    if (g.hit === 'golpe' && g.fam !== 'fisico') causes.unshift('Daño interno por el golpe');
    const d = { type: g.dev || 'Otro', brand: brand || '', model: rest.join(' '), issue: [r ? r.s : (meta.t || 'Otra falla'), g.note].filter(Boolean).join(' · '),
      summary: r ? `${r.s}.${g.hit === 'agua' && g.fam !== 'agua' ? ' Se mojó.' : g.hit === 'golpe' ? ' Tuvo un golpe.' : ''}` : 'Revisión general del equipo en el taller.',
      probable: causes.slice(0, 3), checks: r ? r.r.slice(0, 4) : [], urgency: g.hit === 'agua' || g.fam === 'agua' || g.safety ? 'alta' : g.fam === '6.1' ? 'media' : 'baja',
      est: (plan && plan.time) || '', service: plan ? plan.id : '', price: plan ? (plan.price > 0 ? `Desde ${money(plan.price)}${plan.pending ? ' (por confirmar)' : ''}` : 'Precio según modelo') : '' };
    C.diag = d;
    const tips = [g.hit === 'agua' && g.fam !== 'agua' ? 'En daño por agua no se garantiza que quede al 100 %.' : '', meta.tip, g.fam === '6.7' && r && /cuenta|google|icloud/i.test(r.s) ? 'El taller no quita cuentas de otra persona: solo el dueño con sus datos.' : ''].filter(Boolean).join(' ');
    const prods = prodsFor(meta.cats, g.note);
    bot(`Listo, este es tu diagnóstico base. El diagnóstico definitivo te lo da el técnico al revisarlo en físico.${tips ? ' ' + tips : ''}`, [{ t: 'Hablar por WhatsApp', a: 'wa' }, { t: 'Tengo otra pregunta', a: 'g-ask' }], { diag: d }); // «Agendar» ya va como botón en la tarjeta
    keep(prods);
    g.step = 'done';
  }
  // Texto libre en modo guiado: seguridad → preguntas frecuentes → equipo/modelo/síntoma
  function guidedText(text) {
    user(text);
    const g = C.g, k = read(text, g.dev), ans = k.rule6 ? '' : faq(text, !!k.fam);
    // 1) seguridad primero (batería inflada, humo, agua)
    if (k.safety && g.safety !== k.safety) { g.safety = k.safety; bot(SAFE[k.safety], []); }
    // 2) regla 6: garantía de fábrica o equipo reportado → lo valora el técnico
    if (k.rule6) { g.rule6 = true; nextStep(); paint(); return; }
    // 3) lo que se reconoce: equipo, modelo, golpe/agua, síntoma
    if (!g.dev && k.dev) g.dev = k.dev;
    // «Es un iPhone 13» → «iPhone 13»: se quitan palabras de relleno antes de separar marca y modelo
    const limpio = (t) => String(t || '').trim().replace(/^((es|un|una|mi (?=celular|cel|telefono|teléfono|equipo|modelo)|tengo|el|la|de|del|celular|cel|telefono|teléfono|equipo|modelo|marca)\b[\s,:]*)+/i, '').trim().slice(0, 60);
    if (g.step === 'model' && !k.fam && !ans) g.model = limpio(text) || String(text).trim().slice(0, 60);
    else if (k.model && !g.model) g.model = limpio(k.model) || k.model;
    if (!g.hit && k.hit) g.hit = k.hit;
    const nuevo = k.fam && (!g.fam || ['dev', 'fam', 'row', 'done'].includes(g.step));
    if (nuevo) { g.fam = g.dev === 'Laptop' && k.fam !== '8.3' ? '8.3' : k.fam; g.row = g.fam === k.fam ? k.row : null; }
    if (!(k.model && !k.fam && g.step === 'model') && !(k.model && !k.fam && ['fam', 'row'].includes(g.step))) g.note = [g.note, text].filter(Boolean).join(' · ').slice(0, 300);
    // 4) pregunta frecuente: se responde y, si además habló de una falla, se sigue con el diagnóstico
    if (ans) {
      const acc = ACC.test(nrm(text)) ? prodsFor([], text) : [], pide = PIDE.test(text) || /^Te dejo lo que tenemos/.test(ans);
      const p = pide ? acc : []; if (!pide) keep(acc);
      if (!nuevo || g.step === 'done') { bot(ans, g.step === 'done' ? [{ t: 'Agendar revisión', a: 'agenda' }, { t: 'Hablar por WhatsApp', a: 'wa' }] : [{ t: 'Diagnosticar mi equipo', a: 'g-go' }, { t: 'Hablar por WhatsApp', a: 'wa' }], { products: p }); paint(); return; }
      bot(ans, [], { products: p });
    }
    if (g.step === 'done' && !nuevo) { bot('Lo anoto para el técnico. ¿Agendamos tu revisión?', [{ t: 'Agendar revisión', a: 'agenda' }, { t: 'Hablar por WhatsApp', a: 'wa' }]); if (C.diag) C.diag.issue = [C.diag.issue, text].filter(Boolean).join(' · ').slice(0, 300); paint(); return; }
    const soloModelo = !!k.model && !k.fam; // contestó con el modelo: se anota y se repite la pregunta pendiente
    if (g.step === 'fam' && !g.fam && !soloModelo) g.fam = 'otro';
    if (g.step === 'row' && g.row == null && !nuevo && !soloModelo) g.row = -1;
    if (soloModelo && ['fam', 'row'].includes(g.step)) bot(`Anotado: ${g.model}. Ahora dime qué le pasa (elige la opción más parecida):`, []);
    // «sí» sin decir qué pasó: se vuelve a preguntar con botones; «no», «nada» u otra cosa cuentan como «no»
    if (g.step === 'hit' && !g.hit && !/^\W*(si|sip|aja|simon|claro)\b/.test(nrm(text))) g.hit = 'no';
    nextStep(); paint();
  }

  function chip(c) {
    if (!c) return;
    switch (c.a) {
      case 'go': close(); location.hash = c.v; return;
      case 'start':
        user(c.t);
        if (C.mode === 'guiado') { C.g = {}; nextStep(); paint(); return; }
        bot('¡Va! Cuéntame: ¿qué equipo es, qué marca y modelo, y qué le pasa?', [{ t: 'Se me rompió la pantalla', a: 'send' }, { t: 'No carga', a: 'send' }, { t: 'Se mojó', a: 'send' }, { t: 'Se calienta mucho', a: 'send' }]);
        paint(); return;
      case 'send': ask(c.t); return;
      case 'new': reset(); shown = 0; paint(); return;
      case 'agenda': user(c.t); agenda(); return;
      case 'g-dev': user(c.t); C.g.dev = c.v; if (c.v === 'Laptop' && C.g.fam && C.g.fam !== '8.3') { C.g.fam = '8.3'; C.g.row = null; } else if (c.v !== 'Laptop' && C.g.fam === '8.3') { C.g.fam = null; C.g.row = null; } nextStep(); paint(); return;
      case 'g-fam': user(c.t); C.g.fam = c.v; C.g.row = c.v === 'otro' ? -1 : null; nextStep(); paint(); return;
      case 'g-row': user(c.t); C.g.row = c.v; nextStep(); paint(); return;
      case 'g-model': user(c.t || 'No lo sé'); C.g.model = c.v || 'Modelo por confirmar'; nextStep(); paint(); return;
      case 'g-hit': user(c.t); C.g.hit = c.v; if (c.v === 'agua' && !C.g.safety) { C.g.safety = 'agua'; bot(SAFE.agua, []); } nextStep(); paint(); return;
      case 'g-go': user(c.t); C.g.step = ''; nextStep(); paint(); return;
      case 'g-ask': user(c.t); bot('Claro, pregúntame: precio, horario, garantía, contraseñas, liberación o lo que necesites.', []); paint(); return;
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
    // el error se muestra junto al campo (como en el carrito), no en un aviso lejos
    const err = (el, msg) => { form.querySelectorAll('.ch-err').forEach((x) => x.remove()); form.querySelectorAll('[aria-invalid]').forEach((x) => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }); if (!el) return; el.setAttribute('aria-invalid', 'true'); const e = document.createElement('small'); e.className = 'ch-err'; e.id = 'ch-err-' + el.name; e.setAttribute('role', 'alert'); e.textContent = msg; el.setAttribute('aria-describedby', e.id); el.closest('label').after(e); el.focus(); };
    if (!A.n) { err(form.n, 'Escribe tu nombre'); return; }
    if (!/^\d{10}$/.test(A.p)) { err(form.p, 'Escribe tu WhatsApp a 10 dígitos'); return; }
    err(null);
    const d = C.diag || {};
    const issue = d.issue || C.m.filter((m) => m.r === 'u' && m.t && !/^(Agendar revisión|Hablar por WhatsApp)$/.test(m.t)).map((m) => m.t).slice(-3).join(' · ') || 'Revisión general';
    const btn = form.querySelector('[type="submit"]'); btn.disabled = true; btn.textContent = 'Registrando…';
    const conv = C;
    const r = await post('/api/taller', { action: 'crear', website: form.website.value, customer: A.n, phone: A.p, issue,
      device: { type: d.type || C.g.dev || 'Otro', brand: d.brand || '', model: d.model || (C.g.model && C.g.model !== 'Modelo por confirmar' ? C.g.model : '') },
      appt: A.t && A.t !== 'libre' ? A.t : null, photos: phList(),
      ai: C.diag ? Object.assign({}, C.diag, { mode: C.mode, products: (C.sug && C.sug.length ? C.sug : (C.m.slice().reverse().find((m) => m.products && m.products.length) || {}).products) || [] }) : null });
    if (!r.ok) { btn.disabled = false; btn.textContent = 'Registrar mi folio'; TF.toast(r.j.error || 'No se registró. Intenta de nuevo'); return; }
    saveFolio({ folio: r.j.folio, token: r.j.token, at: new Date().toISOString() });
    if (C !== conv) return; // empezó otra plática mientras se registraba: el folio queda guardado en «Mis folios»
    C.m.forEach((m) => { if (m.form) delete m.form; });
    const again = [{ t: tx().chatAgain || 'Empezar otra consulta', a: 'new' }], sug = (C.sug || []).filter((id) => { const p = TF.findP(id); return p && p.active && p.stock > 0; });
    const eqTxt = [d.type || C.g.dev, d.brand, d.model || C.g.model || ''].filter((x) => x && x !== 'Modelo por confirmar').join(' ');
    bot('', sug.length ? [] : again, { folio: r.j.folio, token: r.j.token, appt: A.t && A.t !== 'libre' ? A.t : null, name: A.n, eq: eqTxt, issue: issue.slice(0, 160), nph: typeof r.j.photos === 'number' ? r.j.photos : phList().length });
    if (sug.length) bot(tx().chatSug || 'Mientras tanto, por si te sirve para tu equipo:', again, { products: sug });
    C.sug = [];
    C.ag = null; paint();
  }

  // ---- fotos del equipo (como WhatsApp: se elige o se toma la foto y se manda sola) ----
  // Se reducen en el teléfono a ~1024 px en JPEG (~100-200 KB): suben rápido con datos y cuestan poco a la IA.
  const MAX_PH = 3;
  function shrink(file) {
    return new Promise((ok, no) => {
      const url = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(url);
        const out = (max, q) => { const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * s)); c.height = Math.max(1, Math.round(im.naturalHeight * s));
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
        let u = out(1024, 0.72); if (u.length > 400000) u = out(800, 0.6); if (u.length > 466000) return no(new Error('grande'));
        ok(u);
      };
      im.onerror = () => { URL.revokeObjectURL(url); no(new Error('foto')); };
      im.src = url;
    });
  }
  const phList = () => (C.ph || []).filter(Boolean).slice(0, MAX_PH);
  const phLeft = () => MAX_PH - phList().length;
  // botón de cámara: atenuado al llegar a 3 y con contador «1/3» (como un contador de adjuntos)
  function camState() {
    const b = $('.ch-cam'); if (!b) return;
    const n = phList().length, done = C.m.some((x) => x.folio), full = n >= MAX_PH || done;
    b.setAttribute('aria-disabled', String(full));
    b.title = done ? 'Tu folio ya está registrado' : full ? `Ya enviaste ${MAX_PH} fotos` : 'Enviar una foto de tu equipo';
    b.setAttribute('aria-label', done ? 'Tu folio ya está registrado' : full ? `Ya enviaste ${MAX_PH} fotos` : `Enviar una foto de tu equipo${n ? ` (${n} de ${MAX_PH})` : ''}`);
    let k = b.querySelector('.ch-camn'); if (n && !done) { if (!k) { k = document.createElement('span'); k.className = 'ch-camn'; k.setAttribute('aria-hidden', 'true'); b.append(k); } k.textContent = `${n}/${MAX_PH}`; } else if (k) k.remove();
  }
  function pickPhoto() {
    if (C.busy) return;
    if (C.m.some((x) => x.folio)) { TF.toast('Tu folio ya está registrado. Si quieres mandar más fotos, mándalas por WhatsApp'); return; }
    if (phLeft() <= 0) { TF.toast(`Ya mandaste ${MAX_PH} fotos: con eso basta`); return; }
    const f = $('#ch-file'); if (f) { f.value = ''; f.click(); }
  }
  async function gotPhoto(files) {
    if (C.m.some((x) => x.folio)) return;
    files = Array.from(files || []).filter((f) => /^image\//.test(f.type || 'image/')).slice(0, Math.max(0, phLeft()));
    if (!files.length) return;
    const conv = C; let urls = [];
    for (const f of files) { try { urls.push(await shrink(f)); } catch (e) { TF.toast('No pude abrir esa foto. Prueba con otra'); } }
    if (C !== conv) return;
    if (C.busy || C.m.some((x) => x.folio)) { TF.toast('No se pudo agregar la foto. Inténtalo de nuevo'); return; }
    urls = urls.slice(0, Math.max(0, phLeft())); // pudo llegar otra selección mientras se reducían
    if (!urls.length) return;
    const ids = urls.map((u) => { C.ph = (C.ph || []).concat(u); return C.ph.length - 1; });
    if (C.mode !== 'guiado') return ask('', ids);
    // modo guiado: la pregunta que estaba abierta (opciones o formulario) pasa al acuse para no repetir el diagnóstico
    const last = C.m[C.m.length - 1], pend = last && last.r === 'b' ? { chips: (last.chips || []).slice(), form: last.form } : null;
    user(''); C.m[C.m.length - 1].ph = ids;
    bot((tx().chatPhOk || '¡Gracias! Llevas {n} de 3 fotos; le llegan al técnico junto con tu folio.').replace(/\{n\}/g, phList().length), pend ? pend.chips : [], pend && pend.form ? { form: pend.form } : null);
    if (pend && pend.form && last) delete last.form;
    paint();
  }
  function delPhoto(k) {
    if (!C.ph || !C.ph[k] || C.m.some((x) => x.folio)) return;
    C.ph[k] = null; shown = Math.min(shown, C.m.length); paint(false); TF.toast('Foto quitada');
  }

  // ---- panel del asistente (se dibuja dentro de .asis-pop) ----
  function pop() {
    return `<div class="ch-hd"><img src="${TF.STK('celular')}" alt=""><div><b>${esc(S().name || 'Orange')}</b><span><i class="dot"></i>Asistente · responde al instante</span></div>
      <button type="button" class="ch-new" data-t="reset">${ic('plus')} ${esc(tx().chatNew || 'Nueva')}</button>
      <button type="button" class="ch-x" data-a="asis" aria-label="Cerrar">${ic('x')}</button></div>
      <div class="ch-list" id="ch-list" role="log" aria-live="off" tabindex="-1" aria-label="Conversación"></div><span class="sr" id="ch-live" aria-live="polite"></span>
      <p class="ch-note">${ic('lock')} ${esc(tx().chatPhNote || 'Puedes mandar hasta 3 fotos de tu equipo. Que no salgan contraseñas ni datos personales.')}</p>
      <form class="ch-bar" data-t="send"><button type="button" class="ch-cam" data-t="ch-photo" aria-label="Enviar una foto de tu equipo" title="Enviar una foto de tu equipo">${ic('camera')}</button><input type="file" id="ch-file" accept="image/*" multiple hidden tabindex="-1"><input id="ch-in" autocomplete="off" maxlength="500" placeholder="Escribe tu mensaje…" aria-label="Mensaje para el asistente"><button class="ch-send" type="submit" aria-label="Enviar">${ic('arrow')}</button></form>`;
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
    return `${TF.phCompact(x.k, x.t, x.s, TF.STK('lentes'))}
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
      <ol class="trk-tl" aria-label="Avance de tu reparación">${CLIENT.map((s, i) => { const h = hist(s), st = i < cur ? (h || i === 0 ? 'done' : 'skip') : i === cur ? 'on' : '';
        return `<li class="${st}"${i === cur ? ' aria-current="step"' : ''}><span class="dotc">${st === 'done' ? ic('check') : ic(ST_IC[s])}</span><div><b>${esc(stLbl(s))}${st === 'skip' ? '<span class="sr-only"> (no fue necesaria)</span>' : ''}</b>${h && st && st !== 'skip' ? `<span>${esc(fmt(h.at, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</span>` : ''}${h && h.note && st && st !== 'skip' ? `<p>${esc(h.note)}</p>` : ''}</div></li>`; }).join('')}</ol>
      ${info.length ? `<div class="trk-info">${info.map(([i, k, v]) => `<div><span>${i} ${esc(k)}</span><p>${esc(v)}</p></div>`).join('')}</div>` : ''}
      <div class="trk-ctas">${wa}<button type="button" class="btn-soft" data-t="refresh">${ic('arrow')} Actualizar</button></div>
      <p class="trk-upd mono">Actualizado ${esc(fmt(r.updated || r.date, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</p></article>`;
  }
  let last = null, poll = 0, pollQ = '', seq = 0;
  async function track(q, bg) {
    const out = $('#trk-out'); if (!out) return;
    const my = ++seq; // solo cuenta la respuesta de la consulta más reciente
    if (!last || JSON.stringify(last.q) !== JSON.stringify(q)) out.innerHTML = '<div class="trk-load"><i></i></div>';
    const r = await post('/api/taller', Object.assign({ action: 'rastrear' }, q));
    if (!$('#trk-out') || my !== seq) return;
    // refresco automático con falla pasajera (sin internet, 429, 5xx): se conserva la tarjeta y se reintenta en la siguiente vuelta
    if (!r.ok && bg && last && r.status !== 404) return;
    if (!r.ok) { clearInterval(poll); poll = 0; pollQ = ''; out.innerHTML = `<div class="trk-err" data-r><img src="${TF.STK('duda')}" alt=""><p>${esc(r.j.error || 'No pudimos consultar tu folio.')}</p><a class="btn-soft sm" target="_blank" rel="noopener" href="${esc(TF.waUrl('Hola, quiero saber cómo va mi reparación pero no encuentro mi folio.', true))}">${ic('wa')} ¿Perdiste tu folio? Pregúntanos por WhatsApp</a></div>`; last = null; return; }
    last = { q, r: r.j };
    out.innerHTML = result(r.j);
    if (r.j && q.token) saveFolio({ folio: r.j.folio, token: q.token, at: new Date().toISOString() });
    // se actualiza sola cada minuto mientras la página esté a la vista
    if (!poll || pollQ !== JSON.stringify(q)) {
      clearInterval(poll); pollQ = JSON.stringify(q);
      poll = setInterval(() => { if (!$('#trk-out')) return clearInterval(poll); if (!document.hidden && last) track(last.q, true); }, 90000);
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
      case 'ch-photo': pickPhoto(); break;
      case 'ph-del': delPhoto(+el.dataset.v); break;
      case 'asis-from': openWith(el.dataset.dev, el.dataset.id); break;
      case 'refresh': if (last) track(last.q); break;
      case 'ch-more': { const box = $('#ch-list'); if (box) box.scrollTo({ top: box.scrollHeight, behavior: reduce() ? 'auto' : 'smooth' }); if (document.activeElement === el) { const i = $('#ch-in'); if (i) i.focus({ preventScroll: true }); } break; } // el botón se oculta: el foco pasa a escribir
    }
  });
  // con el teclado abierto la lista baja al último mensaje (la pregunta no queda escondida)
  document.addEventListener('focusin', (e) => { if (e.target && e.target.id === 'ch-in') setTimeout(() => { const b = $('#ch-list'); if (b) b.scrollTop = b.scrollHeight; }, 300); });
  document.addEventListener('change', (e) => { if (e.target && e.target.id === 'ch-file') gotPhoto(e.target.files); });
  // folio: el «OR-» ya está fijo a la izquierda; si lo escriben o lo pegan completo («OR-0045») se quita para que no salga doble
  document.addEventListener('input', (e) => { const el = e.target; if (!el || el.name !== 'f' || !el.closest('.trk-form')) return; const v = el.value.replace(/\D/g, ''); if (v !== el.value) el.value = v; });
  // grupos de día y hora: flechas eligen la opción anterior/siguiente (patrón de radiogroup) y el foco la sigue
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('.ch-days [role="radio"], .ch-times [role="radio"]'); if (!el) return;
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], end = { Home: 'first', End: 'last' }[e.key];
    if (!dir && !end) return;
    e.preventDefault();
    const all = [...el.parentElement.querySelectorAll('[role="radio"]')], i = all.indexOf(el);
    const nx = end === 'first' ? all[0] : end === 'last' ? all[all.length - 1] : all[(i + dir + all.length) % all.length];
    const t = nx.dataset.t, v = nx.dataset.v;
    if (t === 'ag-day') { C.ag.day = +v; C.ag.t = ''; } else C.ag.t = v;
    keepForm(); paint(false);
    const again = $(`.ch-form [data-t="${t}"][data-v="${v}"]`); if (again) again.focus({ preventScroll: true });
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
      if (!/^\d{4}$/.test(t)) { TF.toast('Faltan 4 dígitos del teléfono'); f.t.focus(); return; }
      track({ folio: n, tel: t });
    }
  });

  // Desde «¿Qué le pasó a tu equipo?»: abre el chat con equipo y falla ya elegidos (la IA o el modo guiado siguen desde el modelo)
  function openWith(dev, id) {
    const p = TF.DB.data.plans.find((x) => x.id === id);
    const a = $('#asis'); if (a && !a.classList.contains('open')) { const b = $('.asis-btn', a); if (b) b.click(); }
    reset(); shown = C.m.length;
    const fam = !p ? null : dev === 'Laptop' ? '8.3' : (Object.keys(META).find((k) => META[k].plan && k !== '8.3' && META[k].plan.test(nrm(p.name + ' ' + (p.icon || '')))) || (/compon|chip/.test(nrm(p.name + p.icon)) ? '6.1' : null));
    C.pref = { dev, id: p ? id : 'otro', fam };
    const text = `Mi ${String(dev || 'equipo').toLowerCase()}: ${p ? p.name.toLowerCase() : 'tiene otra falla'}`;
    if (C.mode === 'guiado') { user(text); C.g = { dev, fam: fam || (p ? null : 'otro'), row: p ? null : -1 }; nextStep(); paint(); } else ask(text);
  }
  TF.taller = { pop, opened, page, after, myFolios, openWith };
})();
