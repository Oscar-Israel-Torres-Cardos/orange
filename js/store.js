/* Orange — capa de datos del navegador.
   Lee el contenido de /api/site (público) o /api/admin (panel, con sesión) y lo combina con
   js/defaults.js para que cualquier llave nueva tenga valor aunque aún no se haya guardado. */
(function () {
  const DEF = window.TF_DEFAULTS;
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  // Combina lo guardado sobre los valores por defecto; si un valor guardado no tiene el tipo esperado, gana el por defecto.
  const kind = (v) => (Array.isArray(v) ? 'array' : v === null ? 'null' : typeof v);
  function merge(base, over) {
    if (!isObj(base) || !isObj(over)) return over === undefined ? clone(base) : over;
    const out = clone(base);
    for (const k of Object.keys(over)) {
      if (base[k] === undefined) { out[k] = over[k]; continue; }
      if (kind(base[k]) !== kind(over[k])) continue;
      out[k] = isObj(base[k]) ? merge(base[k], over[k]) : over[k];
    }
    return out;
  }

  async function api(path, body, timeoutMs) {
    let r;
    const ac = timeoutMs && window.AbortController ? new AbortController() : null;
    const t = ac ? setTimeout(() => ac.abort(), timeoutMs) : 0;
    try {
      r = await fetch(path, Object.assign(body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' }
        : { credentials: 'same-origin' }, ac ? { signal: ac.signal } : {}));
    } catch (e) { clearTimeout(t); const err = new Error('Sin conexión. Revisa tu internet e inténtalo de nuevo.'); err.status = 0; throw err; }
    let j = {};
    try { j = await r.json(); } catch (e) {}
    clearTimeout(t);
    if (!r.ok) { const e = new Error(j.error || 'Ocurrió un error. Inténtalo de nuevo.'); e.status = r.status; e.code = j.code; throw e; }
    return j;
  }

  const db = {
    data: null,
    admin: false,
    offline: false,
    normalize(d) {
      // migración (27-nov): Tienda y Contacto estrenan expresión propia y la franja final deja de usar la imagen de Contacto.
      // Solo se cambia lo que sigue con el valor anterior por defecto; una imagen elegida por la dueña se respeta.
      const raw = d.settings || {}, art = raw.art, OLD = 'assets/mascota/mascota-pulgar-760.webp';
      if (art && typeof art === 'object') {
        if (art.cta === undefined && art.contacto && art.contacto !== OLD) art.cta = art.contacto;
        if (art.tienda === OLD) delete art.tienda;
        if (art.contacto === OLD) delete art.contacto;
      }
      // migración (28-nov): sin etapa «autorización»; «refacción» pasa a «componente» si no la había cambiado la dueña
      const tl = raw.taller;
      if (tl && typeof tl === 'object') {
        for (const g of ['stages', 'stageSub']) if (tl[g] && typeof tl[g] === 'object') delete tl[g].autorizacion;
        if (tl.stages && tl.stages.refaccion === 'Esperando refacción') delete tl.stages.refaccion;
        if (tl.stageSub && tl.stageSub.refaccion === 'Pedimos la pieza para tu equipo.') delete tl.stageSub.refaccion;
      }
      // migración (28-nov): la sección de diagnóstico ahora lleva al asistente (solo si seguía el texto original)
      const dgx = raw.texts && raw.texts.diagnostico;
      if (dgx && dgx.k === 'Cotiza en 3 toques') delete dgx.k;
      if (dgx && /mándanos tu cotización por WhatsApp/.test(dgx.s || '')) delete dgx.s;
      // migración (1-dic): el aviso final del pedido ya no dice «¡Listo!» (sonaba a que ya se había enviado)
      const tx = raw.texts;
      if (tx && tx.orderSent === '¡Listo! Tu pedido va por WhatsApp.') delete tx.orderSent;
      if (tx && tx.orderWa === 'Te llevamos a WhatsApp con tu pedido ya escrito: solo toca enviar para que te lo confirmemos.') delete tx.orderWa;
      // logo (2-dic): el logo de Orange viene incluido en el sitio; un logo vacío guardado antes usa ese en vez del texto
      if (raw.logo === '') delete raw.logo;
      d.settings = merge(DEF.settings, raw);
      d.categories = d.settings.categories;
      for (const k of ['posts', 'plans', 'products', 'facilities', 'trainers', 'orders', 'sales', 'repairs']) d[k] = d[k] || [];
      return d;
    },
    // fresh = saltar la caché del CDN (después de guardar en el panel o si cambió la disponibilidad)
    async load(fresh) {
      // 6 s como máximo (la base en reposo tarda en despertar); después se muestra el contenido por defecto
      try {
        this.data = this.normalize(await api('/api/site' + (fresh ? '?t=' + Date.now() : ''), null, 6000)); this.offline = false;
        try { localStorage.setItem('tf_fx', JSON.stringify(this.data.settings.fx || {})); } catch (e) {}
      }
      catch (e) { this.data = this.normalize(clone(DEF)); this.offline = true; } // el sitio nunca queda en blanco
    },
    async loadAdmin() { this.data = this.normalize(await api('/api/admin', { action: 'data' })); this.admin = true; },
    api,
    merge,
    uid(p) { return p + Math.random().toString(36).slice(2, 10); }
  };
  window.TF_DB = db;
})();
