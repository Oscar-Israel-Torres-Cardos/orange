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

  async function api(path, body) {
    let r;
    try {
      r = await fetch(path, body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' }
        : { credentials: 'same-origin' });
    } catch (e) { const err = new Error('Sin conexión. Revisa tu internet e inténtalo de nuevo.'); err.status = 0; throw err; }
    let j = {};
    try { j = await r.json(); } catch (e) {}
    if (!r.ok) { const e = new Error(j.error || 'Ocurrió un error. Inténtalo de nuevo.'); e.status = r.status; e.code = j.code; throw e; }
    return j;
  }

  const db = {
    data: null,
    admin: false,
    offline: false,
    normalize(d) {
      d.settings = merge(DEF.settings, d.settings || {});
      d.categories = d.settings.categories;
      for (const k of ['posts', 'plans', 'products', 'facilities', 'trainers', 'orders', 'sales']) d[k] = d[k] || [];
      return d;
    },
    // fresh = saltar la caché del CDN (después de guardar en el panel o si cambió la disponibilidad)
    async load(fresh) {
      try { this.data = this.normalize(await api('/api/site' + (fresh ? '?t=' + Date.now() : ''))); this.offline = false; }
      catch (e) { this.data = this.normalize(clone(DEF)); this.offline = true; } // el sitio nunca queda en blanco
    },
    async loadAdmin() { this.data = this.normalize(await api('/api/admin', { action: 'data' })); this.admin = true; },
    api,
    merge,
    uid(p) { return p + Math.random().toString(36).slice(2, 10); }
  };
  window.TF_DB = db;
})();
