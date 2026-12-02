/* Orange · Taller de celulares — panel de administración (base: Titanes Fitness).
   Todo se guarda en el servidor (/api/admin). Alcance deliberadamente simple: pedidos, ventas básicas,
   catálogo, reparaciones, publicaciones, taller y técnicos, apariencia completa del sitio y ajustes de contacto. */
(function () {
  const TF = window.TF, DB = TF.DB, { ic, esc, money, $, $$ } = TF;
  const A = (TF.admin = {});

  const localDay = (d) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const D = () => DB.data;
  // nombre de pila para saludos: «Don Chucho Pech» → «Don Chucho» (mismo criterio que api/_lib.js)
  const firstName = (n) => { const w = String(n || '').trim().split(/\s+/); return (/^(don|doña|dona|sr|sra|srta|señor|señora|lic|ing|dr|dra|profe?|mtro|mtra)\.?$/i.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0]) || ''; };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const pid = (k) => 'pv-' + String(k).replace(/[^A-Za-z0-9_-]/g, '_');
  // Fotos incluidas en el sitio (sugerencias del campo de imagen). También se pueden subir fotos nuevas.
  const ASSETS = ['celular', 'pantalla', 'tablet', 'laptop', 'audifonos', 'bocina', 'funda', 'mica', 'cargador', 'cable', 'usb', 'memoria', 'reloj', 'bateria', 'refacciones', 'accesorios'].map((n) => `assets/prod/${n}.svg`).concat(['mascota-saluda-760', 'mascota-pulgar-760', 's-emocion', 's-sorpresa', 's-lentes', 's-duda', 's-corazon', 's-celular'].map((n) => `assets/mascota/${n}.webp`)).concat(['assets/logo-orange-acanceh.png', 'assets/logo-mark.png']);

  /* ---------- colecciones editables ---------- */
  const COLS = {
    productos: { key: 'products', title: 'Productos', one: 'producto', sub: (p) => `${p.cat} · ${p.price > 0 ? money(p.price) : 'consultar precio'}${p.pending ? ' (provisional)' : ''} · ${p.stockPending ? 'existencia sin confirmar' : 'stock ' + p.stock}${p.active ? '' : ' · oculto'}`, name: (p) => p.name, img: (p) => p.img,
      blank: () => ({ id: DB.uid('x'), name: 'Nuevo producto', cat: D().categories[0], price: 0, img: 'assets/prod/accesorios.svg', desc: '', stock: 0, active: true, featured: false, isNew: true, pending: false }),
      fields: [['name', 'Nombre', 'text', 'full'], ['cat', 'Categoría', 'cat'], ['price', 'Precio ($) · 0 = «Consultar precio»', 'number'], ['stock', 'Existencia (stock)', 'number', '', 'Escribe la cantidad real. Si cambias el número se confirma sola; si ya es la correcta, apaga «Existencia sin confirmar».'], ['stockPending', 'Existencia sin confirmar', 'switch'], ['img', 'Foto', 'image', 'full'], ['desc', 'Descripción', 'textarea', 'full'], ['active', 'Visible en la tienda', 'switch'], ['featured', 'Destacado en inicio', 'switch'], ['isNew', 'Etiqueta «Nuevo» (sale en el carrusel «Lo nuevo»)', 'switch'], ['pending', 'Precio provisional (recordatorio para confirmarlo)', 'switch']] },
    planes: { key: 'plans', title: 'Reparaciones', one: 'reparación', sub: (p) => `${p.price > 0 ? 'desde ' + money(p.price) : 'precio según modelo'} · ${(p.devices || []).join(', ') || 'todos los equipos'}${p.active ? '' : ' · oculta'}`, name: (p) => p.name,
      blank: () => ({ id: DB.uid('r'), name: 'Nueva reparación', icon: 'sistema', devices: ['Celular', 'Tablet', 'Laptop'], sub: '', price: 0, per: '', time: '', perks: [], featured: false, active: true, pending: false }),
      fields: [['name', 'Falla o servicio (ej. Pantalla)', 'text'], ['icon', 'Icono', 'repicon'], ['sub', 'Síntomas (cómo lo describe el cliente)', 'text', 'full'], ['devices', 'Equipos', 'devices', 'full'], ['price', 'Precio desde ($) · 0 = «Precio según modelo»', 'number'], ['time', 'Tiempo estimado (ej. 1 a 2 horas)', 'text'], ['perks', 'Qué incluye (uno por línea)', 'lines', 'full'], ['featured', 'Marcar como «Lo más pedido»', 'switch'], ['isNew', 'Servicio nuevo (sale en el carrusel «Lo nuevo»)', 'switch'], ['active', 'Visible', 'switch'], ['pending', 'Mostrar etiqueta «por confirmar»', 'switch']] },
    publicaciones: { key: 'posts', title: 'Publicaciones', one: 'publicación', sub: (p) => `${p.tag || ''} · ${p.date}${p.active ? '' : ' · oculta'}`, name: (p) => p.title, img: (p) => p.cover,
      blank: () => ({ id: DB.uid('p'), title: 'Nueva publicación', tag: 'Novedad', cover: 'assets/prod/celular.svg', excerpt: '', body: '', active: true, date: localDay(new Date()) }),
      fields: [['title', 'Título', 'text', 'full'], ['tag', 'Etiqueta', 'text'], ['date', 'Fecha', 'date'], ['cover', 'Flyer o portada (horizontal 16:9, ej. 1600 × 900; sale en el carrusel del inicio)', 'image', 'full'], ['wide', 'Banner ancho para computadora (opcional; horizontal 4:1, 2400 × 600; texto y producto al centro, dentro del 70 % del ancho, porque las orillas pueden recortarse; en celular se usa el flyer)', 'image?', 'full'], ['bare', 'El flyer ya trae su texto (en computadora no se pone el título encima)', 'switch', 'full'], ['excerpt', 'Resumen (se ve en el carrusel)', 'textarea', 'full'], ['body', 'Nota completa (separa párrafos con una línea en blanco)', 'textarea', 'full'], ['active', 'Publicada', 'switch']] },
    instalaciones: { key: 'facilities', title: 'Taller', one: 'área', sub: (p) => p.desc, name: (p) => p.name, img: (p) => p.img,
      blank: () => ({ id: DB.uid('f'), name: 'Nueva área', desc: '', img: 'assets/prod/refacciones.svg', icon: 'wrench', link: 'galeria', gallery: [] }),
      fields: [['name', 'Nombre', 'text'], ['icon', 'Icono', 'icon'], ['img', 'Foto principal', 'image', 'full'], ['desc', 'Descripción', 'textarea', 'full'], ['link', 'Al tocar esta área, el visitante…', 'link', 'full'], ['gallery', 'Fotos de la galería (hasta 12)', 'gallery', 'full', 'Se muestran después de la foto principal. Si no agregas fotos, solo se verá la principal.']] },
    entrenadores: { key: 'trainers', title: 'Técnicos', one: 'técnico', sub: (p) => p.role, name: (p) => p.name, img: (p) => p.img,
      blank: () => ({ id: DB.uid('t'), name: 'Nuevo técnico', role: 'Técnico', bio: '', img: 'assets/mascota/s-celular.webp' }),
      fields: [['name', 'Nombre', 'text'], ['role', 'Puesto', 'text'], ['img', 'Foto', 'image', 'full'], ['bio', 'Descripción corta', 'textarea', 'full']] }
  };

  const NAV = [['resumen', 'Resumen', 'dash'], ['pedidos', 'Pedidos', 'list'], ['taller', 'Taller', 'wrench'], ['ventas', 'Ventas', 'coin'], ['productos', 'Productos', 'tag'], ['planes', 'Reparaciones', 'wrench'], ['publicaciones', 'Publicaciones', 'box'], ['lugar', 'Taller y técnicos', 'users'], ['estadisticas', 'Estadísticas', 'chart'], ['apariencia', 'Apariencia', 'brush'], ['ajustes', 'Ajustes', 'gear']];

  /* ---------- helpers de formulario ---------- */
  const getPath = (o, k) => k.split('.').reduce((a, x) => (a == null ? a : a[x]), o);
  const setPath = (o, k, v) => { const ks = k.split('.'); let c = o; ks.slice(0, -1).forEach((x) => { if (!c[x] || typeof c[x] !== 'object') c[x] = {}; c = c[x]; }); c[ks[ks.length - 1]] = v; };

  const galHtml = (list) => list.map((u, i) => `<div class="gal-i"><img src="${esc(TF.safeUrl(u) || 'data:,')}" alt=""><button type="button" class="gal-x" data-a="adm-gal-del" data-i="${i}" aria-label="Quitar foto ${i + 1}">${ic('trash')}</button></div>`).join('') || '<p class="hint" style="padding:0">Todavía no hay fotos extra. La foto principal siempre se muestra primero.</p>';
  const teamHtml = (list) => list.map((p, i) => `<div class="gal-i"><img src="${esc(TF.safeUrl(p.t || p.u) || 'data:,')}" alt=""><button type="button" class="gal-x" data-a="adm-team-del" data-i="${i}" aria-label="Quitar foto ${i + 1}">${ic('trash')}</button>${i ? `<button type="button" class="gal-l" data-a="adm-team-left" data-i="${i}" aria-label="Mover la foto ${i + 1} antes">‹</button>` : ''}</div>`).join('') || '<p class="hint" style="padding:0">Todavía no hay fotos. Agrega fotos del local, del taller o de lanzamientos.</p>';
  const statRow = (v, t) => `<div class="statrow"><input class="s-v" placeholder="Cifra (ej. $60)" maxlength="20" value="${esc(v || '')}" aria-label="Cifra"><input class="s-t" placeholder="Texto (ej. Por visita)" maxlength="60" value="${esc(t || '')}" aria-label="Texto de la cifra"><button type="button" class="ab soft sm" data-a="adm-stat-del" aria-label="Quitar cifra">${ic('trash')}</button></div>`;
  // marca la pantalla como «con cambios sin guardar»
  const markDirty = () => { A.dirty = true; const b = $('#savebar'); if (b) { b.classList.add('dirty'); const t = $('#savebar-t'); if (t) t.textContent = 'Cambios sin guardar'; } };

  function field(f, v) {
    const [k, label, type, full, hint] = f;
    const cls = 'f' + (full ? ' full' : '');
    const h = hint ? `<small class="fh">${hint}</small>` : '';
    if (type === 'switch') return `<div class="f full" style="grid-column:auto"><label class="sw"><span>${label}</span><input type="checkbox" data-f="${k}" data-t="bool" ${v ? 'checked' : ''}><i></i></label></div>`;
    let inner;
    if (type === 'textarea') inner = `<textarea data-f="${k}"${k === 'taller.kb' ? ' maxlength="12000" style="min-height:220px"' : ''}>${esc(v)}</textarea>`;
    else if (type === 'lines') inner = `<textarea data-f="${k}" data-t="lines">${esc((v || []).join('\n'))}</textarea>`;
    else if (type === 'cat') inner = `<select data-f="${k}">${D().categories.map((c) => `<option ${c === v ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>`;
    else if (type.startsWith('select:')) inner = `<select data-f="${k}">${type.slice(7).split(',').map((c) => `<option ${c === v ? 'selected' : ''}>${c}</option>`).join('')}</select>`;
    else if (type === 'color') inner = `<input type="color" data-f="${k}" data-t="color" value="${esc(v || '#000000')}">`;
    else if (type === 'image' || type === 'image?') {
      const opt = type === 'image?', ok = !!TF.safeUrl(v), tp = /^logo$|^art\.|^hero\.image$|^hero\.floats\./.test(k);
      inner = `<div class="pick"><div class="pick-img${tp ? ' tp' : ''}"><img src="${esc(ok ? TF.safeUrl(v) : 'data:,')}" alt="" id="${pid(k)}" ${ok ? '' : 'hidden'}><span class="pick-empty" id="${pid(k)}-e" ${ok ? 'hidden' : ''}>Sin imagen</span></div><div class="pick-act"><input type="hidden" data-f="${k}" value="${esc(v)}"><label class="ab sm upl" id="${pid(k)}-l">${ic('plus')} <span>${ok ? 'Cambiar foto' : 'Subir foto'}</span><input type="file" accept="image/jpeg,image/png,image/webp" data-a-file="${k}" hidden></label>${opt ? `<button type="button" class="ab soft sm" data-a="adm-clear-img" data-k="${k}">Quitar</button>` : ''}</div></div>`;
    } else if (type === 'devices') {
      const cur = Array.isArray(v) ? v : [];
      inner = `<input type="hidden" data-f="${k}" data-t="json" id="dev-val" value="${esc(JSON.stringify(cur))}"><div class="dev-sw">${['Celular', 'Tablet', 'Laptop'].map((d) => `<label class="sw"><span>${d}</span><input type="checkbox" data-dev="${d}" ${!cur.length || cur.includes(d) ? 'checked' : ''}><i></i></label>`).join('')}</div>`;
    } else if (type === 'repicon') {
      const ics = [['pantalla', 'Pantalla'], ['candado', 'Liberación / desbloqueo'], ['chip', 'Componente / placa'], ['bateria', 'Batería'], ['carga', 'Carga / puerto'], ['agua', 'Agua'], ['camara', 'Cámara'], ['audio', 'Bocina / micrófono'], ['sistema', 'Sistema / placa'], ['teclado', 'Teclado']];
      inner = `<select data-f="${k}">${ics.map(([c, n]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    } else if (type === 'icon') {
      const ics = [['wrench', 'Herramienta'], ['phone', 'Celular'], ['laptop', 'Laptop'], ['bolt', 'Energía'], ['users', 'Personas'], ['shield', 'Escudo']];
      inner = `<select data-f="${k}">${ics.map(([c, n]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    } else if (type === 'link') {
      const it = A.curItem || {}, cats = D().categories, L = TF.facLink ? TF.facLink(it) : { type: v || 'galeria', cat: it.linkCat };
      inner = `<select data-f="link" id="lnk">${[['galeria', 'Abre una galería de fotos'], ['tienda', 'Lleva a una sección de la tienda']].map(([c, n]) => `<option value="${c}" ${L.type === c ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <div id="lnk-cat" ${L.type === 'tienda' ? '' : 'hidden'} style="margin-top:8px"><select data-f="linkCat" aria-label="Sección de la tienda"><option value="">Toda la tienda</option>${cats.map((c) => `<option ${c === L.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>`;
    } else if (type === 'gallery') {
      const list = Array.isArray(v) ? v : [];
      inner = `<textarea hidden data-f="${k}" data-t="lines" id="gal-val">${esc(list.join('\n'))}</textarea><div class="gal" id="gal-grid">${galHtml(list)}</div><label class="ab sm upl" id="gal-add" ${list.length >= 12 ? 'hidden' : ''}>${ic('plus')} Agregar fotos<input type="file" accept="image/jpeg,image/png,image/webp" multiple data-a-gal hidden></label>`;
    } else if (type === 'teamphotos') {
      const list = Array.isArray(v) ? v : [];
      inner = `<textarea hidden data-f="${k}" data-t="json" id="team-val">${esc(JSON.stringify(list))}</textarea><div class="gal" id="team-grid">${teamHtml(list)}</div>
        <label class="ab sm upl" id="team-add" ${list.length >= 40 ? 'hidden' : ''}>${ic('plus')} Agregar fotos<input type="file" accept="image/jpeg,image/png,image/webp" multiple data-a-team hidden></label>`;
    } else if (type === 'stats') {
      const rows = (Array.isArray(v) ? v : []).map((x) => String(x).split('|'));
      inner = `<div id="stat-rows" data-f="${k}" data-t="statrows">${rows.map((r) => statRow(r[0], r.slice(1).join('|'))).join('')}</div><button type="button" class="ab soft sm" data-a="adm-stat-add">${ic('plus')} Agregar cifra</button>`;
    } else if (type === 'video') {
      const ok = !!TF.safeUrl(v);
      inner = `<div class="pick"><div class="pick-img vid"><video id="${pid(k)}" ${ok ? `src="${esc(TF.safeUrl(v))}"` : ''} muted playsinline controls preload="metadata" ${ok ? '' : 'hidden'}></video><span class="pick-empty" id="${pid(k)}-e" ${ok ? 'hidden' : ''}>Sin video</span></div><div class="pick-act"><input type="hidden" data-f="${k}" data-t="video" value="${esc(v)}"><label class="ab sm upl" id="${pid(k)}-l">${ic('plus')} <span>${ok ? 'Cambiar video' : 'Subir video'}</span><input type="file" accept="video/mp4" data-a-video="${k}" hidden></label><button type="button" class="ab soft sm" data-a="adm-clear-vid" data-k="${k}">Quitar</button></div><div class="vprog" id="${pid(k)}-p" hidden><i></i><span></span></div></div>`;
    } else inner = `<input data-f="${k}" data-t="${type}" type="${type === 'number' ? 'number' : type === 'date' ? 'date' : 'text'}" ${type === 'number' ? `step="${k === 'stock' ? 1 : 'any'}" min="0" inputmode="decimal"` : ''} value="${esc(v)}">`;
    return `<div class="${cls}"><label>${label}</label>${inner}${h}</div>`;
  }
  function readForm(root, obj) {
    $$('[data-f]', root).forEach((el) => {
      const k = el.dataset.f, t = el.dataset.t;
      let v;
      if (t === 'bool') v = el.checked;
      else if (t === 'number') { const n = Number(el.value || 0); v = Number.isFinite(n) && n > 0 ? (k === 'stock' ? Math.floor(n) : Math.round(n * 100) / 100) : 0; }
      else if (t === 'json') { try { v = JSON.parse(el.value || '[]'); } catch (e) { v = []; } }
      else if (t === 'statrows') v = $$('.statrow', el).map((r) => [$('.s-v', r).value.trim(), $('.s-t', r).value.trim()]).filter((x) => x[0] && x[1] && !x[0].includes('|')).slice(0, 6).map((x) => x[0] + '|' + x[1]);
      else if (t === 'lines') v = el.value.split('\n').map((x) => x.trim()).filter(Boolean);
      else v = el.value.trim();
      setPath(obj, k, v);
    });
    return obj;
  }
  // Comprime en el navegador antes de subir (fotos de celular pesan varios MB).
  // reduce una foto a JPEG con la calidad indicada (para miniaturas)
  function compressQ(file, max, q) {
    return new Promise((ok, bad) => {
      const im = new Image(), u = URL.createObjectURL(file);
      im.onerror = () => { URL.revokeObjectURL(u); bad(new Error('No se pudo leer la imagen')); };
      im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', q)); };
      im.src = u;
    });
  }
  function compress(file, max, png) {
    return new Promise((ok, bad) => {
      const r = new FileReader();
      r.onerror = () => bad(new Error('No se pudo leer la imagen'));
      r.onload = () => {
        const im = new Image();
        im.onerror = () => bad(new Error('No se pudo leer la imagen'));
        im.onload = () => {
          // PNG (con transparencia): se reduce de tamaño hasta que quepa en el límite del servidor
          for (const f of png ? [1, 0.8, 0.62, 0.48] : [1]) {
            const s = Math.min(1, (max * f) / Math.max(im.width, im.height));
            const c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
            c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            // WebP: la mitad de peso que JPEG con la misma calidad y conserva la transparencia. Si el navegador no
            // sabe crear WebP (Safari viejo devuelve PNG), se usa JPEG o PNG como antes.
            const w = c.toDataURL('image/webp', png ? 0.95 : 0.8); // logos y figuras: casi sin pérdida para no manchar los bordes
            if (/^data:image\/webp/.test(w) && w.length * 0.75 < 1.35e6) return ok(w);
            const u = png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.82);
            if (!png || u.length * 0.75 < 1.35e6) return ok(u);
          }
          bad(new Error('La imagen pesa demasiado. Usa una versión más pequeña e inténtalo de nuevo.'));
        };
        im.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }
  // refleja en pantalla la foto elegida (miniatura, texto del botón y valor guardado)
  function setPick(k, url) {
    const inp = $(`[data-f="${k}"]`), pv = $('#' + pid(k)), em = $('#' + pid(k) + '-e'), lb = $('#' + pid(k) + '-l span');
    const u = url ? TF.safeUrl(url) : '';
    if (inp) inp.value = url || '';
    if (pv) { pv.hidden = !u; if (u) pv.src = u; }
    if (em) em.hidden = !!u; if (lb) lb.textContent = u ? 'Cambiar foto' : 'Subir foto';
  }
  function setVid(k, url) {
    const inp = $(`[data-f="${k}"]`), pv = $('#' + pid(k)), em = $('#' + pid(k) + '-e'), lb = $('#' + pid(k) + '-l span');
    const u = url ? TF.safeUrl(url) : '';
    if (inp) inp.value = url || '';
    if (pv) { pv.hidden = !u; if (u) pv.src = u; else pv.removeAttribute('src'); }
    if (em) em.hidden = !!u; if (lb) lb.textContent = u ? 'Cambiar video' : 'Subir video';
  }
  // Sube un video MP4 directo a Vercel Blob (no pasa por nuestras funciones: pesan demasiado)
  async function uploadVideo(k, f) {
    const MB = 1048576, bar = $('#' + pid(k) + '-p'), fill = bar && $('i', bar), txt = bar && $('span', bar);
    const prog = (p, m) => { if (!bar) return; bar.hidden = false; fill.style.setProperty('--p', p + '%'); txt.textContent = m; };
    if (!/^video\/mp4$/.test(f.type) && !/\.mp4$/i.test(f.name)) { TF.toast('Ese archivo no es un video compatible. Si es de iPhone, guárdalo como «Más compatible» (Ajustes › Cámara › Formatos) e inténtalo de nuevo.'); return; }
    if (f.size > 25 * MB) { TF.toast('Pesa ' + (f.size / MB).toFixed(1) + ' MB. El máximo es 25 MB: comprímelo o recórtalo a unos 10 segundos.'); return; }
    // comprobar que el navegador lo puede reproducir (evita subir HEVC/H.265 que no se ve en muchos celulares)
    const okPlay = await new Promise((res) => {
      const v = document.createElement('video'), u = URL.createObjectURL(f); let done = false;
      const end = (r) => { if (done) return; done = true; URL.revokeObjectURL(u); res(r); };
      v.muted = true; v.preload = 'metadata'; v.onloadedmetadata = () => end(v.videoWidth > 0); v.onerror = () => end(false); setTimeout(() => end(true), 8000); v.src = u;
    });
    if (!okPlay) { TF.toast('Este video no se puede reproducir en todos los celulares. Guárdalo de nuevo como video «Más compatible» e inténtalo otra vez.'); return; }
    if (f.size > 12 * MB && !confirm('Este video pesa ' + (f.size / MB).toFixed(1) + ' MB y tardará en cargar en celulares. Lo ideal es menos de 8 MB. ¿Subirlo de todos modos?')) return;
    const prev = ($(`[data-f="${k}"]`) || {}).value || '';
    try { if (!(await DB.api('/api/auth')).admin) { TF.toast('Tu sesión expiró. Vuelve a entrar.'); A.authed = false; redo(); return; } } catch (e) { TF.toast('Sin conexión. Inténtalo de nuevo.'); return; }
    A.uploading = (A.uploading || 0) + 1; prog(0, 'Preparando…');
    try {
      if (!window.TFBlob) await new Promise((ok, bad) => { const sc = document.createElement('script'); sc.src = '/vendor/blob-client.min.js'; sc.onload = ok; sc.onerror = () => bad(new Error('No se pudo cargar el módulo de subida')); document.head.appendChild(sc); });
      const b = await window.TFBlob.upload('portada/' + k.replace(/\W+/g, '-') + '.mp4', f, { access: 'public', handleUploadUrl: '/api/video-token', contentType: 'video/mp4', multipart: f.size > 8 * MB, onUploadProgress: (e) => prog(Math.round(e.percentage), 'Subiendo… ' + Math.round(e.percentage) + '%') });
      setVid(k, b.url); markDirty();
      if (/\.public\.blob\.vercel-storage\.com\//.test(prev)) (A.oldVids = A.oldVids || []).push(prev);   // se borra al guardar
      prog(100, 'Listo. Recuerda guardar.');
    } catch (err) {
      const m = String(err.message || '');
      TF.toast(/client token/i.test(m) ? 'No se pudo autorizar la subida. Vuelve a entrar al panel e inténtalo otra vez.' : /too large|size/i.test(m) ? 'El video pesa demasiado (máx. 25 MB).' : 'No se pudo subir el video. Revisa tu conexión e inténtalo de nuevo.');
      if (bar) bar.hidden = true;
    } finally { A.uploading--; }
  }
  // Fotos subidas a Blob que no se llegaron a guardar: se borran al descartar los cambios (el servidor no borra nada que esté en uso)
  function descartarSubidas(alSalir) {
    const l = A.pendingBlobs || []; A.pendingBlobs = []; if (!l.length) return;
    l.forEach((url) => { try { fetch('/api/admin', { method: 'POST', keepalive: !!alSalir, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'videoDel', url }) }).catch(() => {}); } catch (e) {} });
  }
  window.addEventListener('pagehide', () => descartarSubidas(true));
  const getTeam = () => { try { return JSON.parse(($('#team-val') || {}).value || '[]'); } catch (e) { return []; } };
  function setTeam(list, focus) { const t = $('#team-val'); if (!t) return; t.value = JSON.stringify(list); $('#team-grid').innerHTML = teamHtml(list); $('#team-add').hidden = list.length >= 40; if (focus) { const b = $(focus); if (b) b.focus(); } }
  // carga el módulo de subida directa a Vercel Blob (el mismo de los videos)
  async function blobLib() {
    if (!window.TFBlob) await new Promise((ok, bad) => { const sc = document.createElement('script'); sc.src = '/vendor/blob-client.min.js'; sc.onload = ok; sc.onerror = () => bad(new Error('No se pudo cargar el módulo de subida')); document.head.appendChild(sc); });
    return window.TFBlob;
  }
  // Fotos del local: cada foto se sube en dos tamaños (miniatura para la cuadrícula y grande para el visor)
  async function uploadTeam(files) {
    if (A.teamBusy) { TF.toast('Espera a que terminen de subir las fotos anteriores'); return; }
    A.teamBusy = true; A.uploading = (A.uploading || 0) + 1; let added = 0;
    try {
      try { if (!(await DB.api('/api/auth')).admin) { TF.toast('Tu sesión expiró. Vuelve a entrar.'); A.authed = false; redo(); return; } } catch (e) { TF.toast('Sin conexión. Inténtalo de nuevo.'); return; }
      const B = await blobLib(), toBlob = async (u) => { const [h, b64] = String(u).split(','), bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: (h.match(/^data:([^;]+)/) || [])[1] || 'image/jpeg' }); }; // sin fetch(data:): la CSP no lo permite
      for (let n = 0; n < files.length; n++) {
        const f = files[n];
        if (!$('#team-val')) break;
        if (getTeam().length >= 40) { TF.toast('Máximo 40 fotos'); break; }
        if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { TF.toast('«' + f.name + '» no es una foto compatible'); continue; }
        TF.toast('Subiendo foto ' + (n + 1) + ' de ' + files.length + '…');
        const big = await toBlob(await compress(f, 1600, false)), small = await toBlob(await compressQ(f, 560, 0.72));
        const opts = (x) => ({ access: 'public', handleUploadUrl: '/api/video-token', contentType: x.type }), ext = (x) => (x.type === 'image/webp' ? 'webp' : 'jpg');
        const rs = await Promise.allSettled([B.upload('team/foto.' + ext(big), big, opts(big)), B.upload('team/mini.' + ext(small), small, opts(small))]);
        const urls = rs.filter((r) => r.status === 'fulfilled').map((r) => r.value.url);
        A.pendingBlobs = (A.pendingBlobs || []).concat(urls);   // subidas sin guardar: se borran si se descartan los cambios
        if (urls.length < 2) throw new Error('subida incompleta');
        if (!$('#team-val')) break;
        setTeam(getTeam().concat({ u: urls[0], t: urls[1], a: '' })); markDirty(); added++;
      }
      if (added) TF.toast(added === 1 ? 'Foto lista. Recuerda guardar.' : added + ' fotos listas. Recuerda guardar.');
    } catch (err) { TF.toast('No se pudo subir la foto. Revisa tu conexión e inténtalo de nuevo.'); }
    finally { A.uploading--; A.teamBusy = false; }
  }
  function setGal(list) { $('#gal-val').value = list.join('\n'); $('#gal-grid').innerHTML = galHtml(list); $('#gal-add').hidden = list.length >= 12; }
  const listHref = (name) => (name === 'instalaciones' || name === 'entrenadores' ? '#/admin/lugar' : '#/admin/' + name);
  const redo = () => A.render($('#app'), location.hash);

  // Llamada al servidor con manejo de sesión vencida y bloqueo de doble clic.
  const call_quiet = (body) => DB.api('/api/admin', body).catch(() => null);
  async function call(body, okMsg) {
    if (A.busy) return null;
    A.busy = true; document.body.classList.add('busy');
    try {
      const r = await DB.api('/api/admin', body);
      if (okMsg) TF.toast(okMsg);
      return r;
    } catch (e) {
      TF.toast(e.message);
      if (e.status === 401) { A.authed = false; DB.admin = false; redo(); }
      return null;
    } finally { A.busy = false; document.body.classList.remove('busy'); }
  }

  /* ---------- ventas ---------- */
  function sales() {
    const o = D().orders.filter((x) => x.status === 'entregado' && !x.demo).map((x) => ({ date: x.deliveredAt || x.date, concept: `Pedido #${x.num} · ${x.customer}`, amount: x.total, method: 'pedido web', src: 'pedido' }));
    const m = D().sales.map((x) => ({ date: x.date, concept: x.concept, amount: x.amount, method: x.method, src: 'mostrador', id: x.id }));
    return o.concat(m).sort((a, b) => b.date.localeCompare(a.date));
  }
  const sum = (l) => l.reduce((a, x) => a + x.amount, 0);

  /* ---------- vistas ---------- */
  const head = (t, lead, right) => `<div class="toolbar"><div class="grow"><h1>${t}</h1><div class="lead" style="margin:0">${lead || ''}</div></div>${right || ''}</div>`;

  function vResumen() {
    const l = sales(), today = localDay(new Date()), month = today.slice(0, 7);
    const nuevos = D().orders.filter((o) => o.status === 'nuevo' && !o.demo);
    const low = D().products.filter((p) => p.active && !p.stockPending && p.stock <= 5);
    const demoO = D().orders.filter((o) => o.demo).length, demoI = ['products', 'posts', 'plans', 'trainers', 'facilities'].reduce((a, k) => a + D()[k].filter((x) => x.demo).length, 0);
    const sinStock = D().products.filter((p) => p.stockPending);
    const prov = D().products.filter((p) => p.pending);
    return head('Resumen', 'Lo importante del día.') + `<div id="res-st">${resStats()}</div><div class="kpis">
      <div class="kpi"><small>Pedidos nuevos</small><b>${nuevos.length}</b></div>
      <div class="kpi"><small>Ventas de hoy</small><b>${money(sum(l.filter((x) => localDay(x.date) === today)))}</b></div>
      <div class="kpi"><small>Ventas del mes</small><b>${money(sum(l.filter((x) => localDay(x.date).startsWith(month))))}</b></div>
      <div class="kpi"><small>Stock bajo (≤5)</small><b>${low.length}</b></div></div>
      ${primerosPasos({ demoO, demoI, sinStock: sinStock.length, prov: prov.length })}
      <div class="panel"><h3>Pedidos por atender</h3>${nuevos.slice(0, 5).map(orderRow).join('') || '<p class="hint" style="padding:14px">No hay pedidos nuevos. Cuando alguien envíe un pedido desde la tienda aparecerá aquí.</p>'}</div>
      <div class="panel"><h3>Stock bajo</h3>${low.map((p) => `<a class="rowi" href="#/admin/productos/${p.id}"><img src="${TF.img(p.img)}" alt=""><div class="t"><b>${esc(p.name)}</b><span>Quedan ${p.stock}</span></div><span class="chev">${ic('chevR')}</span></a>`).join('') || '<p class="hint" style="padding:14px">Todo con stock suficiente.</p>'}</div>`;
  }
  // ---------- Estadísticas ----------
  const PRIV_EJ = "{nombre}, con domicilio en {direccion}, es responsable del uso de tus datos personales.\n\n¿Qué datos usamos? Solo los que tú nos compartes al escribirnos o al hacer un pedido por WhatsApp: tu nombre, tu número y lo que nos pidas.\n\n¿Para qué? Para responderte, preparar y entregar tu pedido y darte información de la tienda. No los vendemos ni los compartimos con nadie.\n\nEstadísticas: esta página cuenta visitas de forma anónima (sin cookies ni datos personales) para saber qué secciones se ven más.\n\nPuedes pedirnos en cualquier momento ver, corregir o borrar tus datos, o dejar de recibir mensajes, escribiéndonos por WhatsApp o en recepción.";
  const ST_WA = { menu: 'Menú', cotizador: 'Cotizador de reparación', asistente: 'Asistente (mascota)', cta: 'Sección final de la página', reparaciones: 'Reparaciones', tienda: 'Tienda', producto: 'Ficha de producto', pedido: 'Envío de pedido', tecnico: 'Técnicos', nota: 'Publicaciones', contacto: 'Contacto', pie: 'Pie de página',  otro: 'Otros' };
  const ST_REF = { google: 'Google', facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', whatsapp: 'WhatsApp', directo: 'Directo (enlace guardado o sin origen)', otro: 'Otros sitios' };
  const ST_VIEW = { home: 'Inicio', reparacion: 'Reparación', tienda: 'Tienda', novedades: 'Novedades', contacto: 'Contacto', noticia: 'Publicaciones' };
  // cifras guardadas 2 minutos; después se vuelven a pedir (o al reiniciar/quitar pedidos)
  const statsDe = (d) => { const s = A.stats && A.stats[d]; return s && Date.now() - s._t < 120000 ? s : null; };
  A.statsClear = () => { A.stats = {}; A.statsErr = {}; };
  async function cargarStats(days) {
    if (A.statsLoading) return; A.statsLoading = true; A.statsErr = A.statsErr || {}; A.statsErr[days] = false;
    try { const r = await DB.api('/api/admin', { action: 'stats', days }); r._t = Date.now(); A.stats = A.stats || {}; A.stats[days] = r; }
    catch (e) { A.statsErr[days] = true; }
    finally { A.statsLoading = false; }
    if (location.hash.startsWith('#/admin/estadisticas')) { A.keepScroll = true; redo(); }
    else { const el = $('#res-st'); if (el) el.innerHTML = resStats(); }
  }
  // tarjeta corta del Resumen (se carga sola en segundo plano)
  function resStats() {
    const s = statsDe(7) || (A.stats && A.stats[7]);
    if (!statsDe(7) && !A.statsLoading && !(A.statsErr || {})[7]) setTimeout(() => cargarStats(7), 0);
    if (!s) return '';
    return `<div class="panel"><a class="rowi" href="#/admin/estadisticas"><span class="ck st-ic">${ic('chart')}</span><div class="t"><b>Últimos 7 días</b><span>${s.cur.visit} ${s.cur.visit === 1 ? 'visita' : 'visitas'} · ${s.cur.goal} ${s.cur.goal === 1 ? 'persona te contactó' : 'personas te contactaron'} · ${s.cur.orders} ${s.cur.orders === 1 ? 'pedido' : 'pedidos'}</span></div><span class="chev">${ic('chevR')}</span></a></div>`;
  }
  const cambio = (c, p) => {
    if (p < 3) return '';   // con muy pocos datos un porcentaje engaña
    const d = Math.round(((c - p) / p) * 100);
    return d === 0 ? '<span class="dl">Igual que antes</span>' : `<span class="dl ${d > 0 ? 'up' : 'down'}" title="Días completos (sin hoy) contra el mismo número de días anteriores">${d > 0 ? '▲' : '▼'} ${Math.abs(d)} % (días completos, sin hoy)</span>`;
  };
  const barras = (rows, label, extra) => {
    const max = Math.max(1, ...rows.map((r) => r.n));
    return rows.length ? rows.map((r) => `<div class="hb"><div class="hb-t">${extra ? extra(r) : ''}<span>${esc(label(r))}</span><b>${r.n}</b></div><i style="--w:${Math.round((r.n / max) * 100)}%"></i></div>`).join('') : '<p class="hint" style="padding:0">Todavía no hay datos en este periodo.</p>';
  };
  function grafica(s) {
    const map = Object.fromEntries((s.perDay || []).map((r) => [r.day, r])), out = [], end = new Date(s.today + 'T12:00:00');
    for (let i = s.days - 1; i >= 0; i--) { const d = new Date(end); d.setDate(d.getDate() - i); const k = d.toISOString().slice(0, 10); out.push({ k, v: (map[k] || {}).visit || 0 }); }
    const max = Math.max(1, ...out.map((x) => x.v)), W = 100 / out.length, f = (k) => new Date(k + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });
    return `<svg class="st-chart" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label="Visitas por día, máximo ${max}">${out.map((x, i) => `<rect x="${(i * W + W * 0.12).toFixed(2)}" y="${(40 - (x.v / max) * 38).toFixed(2)}" width="${(W * 0.76).toFixed(2)}" height="${Math.max(0.4, (x.v / max) * 38).toFixed(2)}" rx="0.6"><title>${f(x.k)}: ${x.v} visitas</title></rect>`).join('')}</svg>
      <div class="st-ax"><span>${f(out[0].k)}</span><span>${out.some((x) => x.v) ? 'Día con más visitas: ' + max : 'Sin visitas en este periodo'}</span><span>${f(out[out.length - 1].k)}</span></div>`;
  }
  // visitas por hora del día (hora del centro de México): sirve para saber cuándo publicar
  function horas(rows) {
    const v = Array.from({ length: 24 }, (_, i) => ((rows.find((r) => Number(r.key) === i) || {}).n || 0)), max = Math.max(...v);
    if (!max) return '<p class="hint" style="padding:0">Todavía no hay datos en este periodo.</p>';
    const hh = (i) => `${i % 12 || 12} ${i < 12 ? 'a. m.' : 'p. m.'}`, best = v.indexOf(max);
    return `<svg class="st-chart st-hr" viewBox="0 0 96 30" preserveAspectRatio="none" role="img" aria-label="Visitas por hora; más visitas a las ${hh(best)}">${v.map((n, i) => `<rect x="${(i * 4 + 0.5).toFixed(1)}" y="${(30 - (n / max) * 28).toFixed(2)}" width="3" height="${Math.max(0.4, (n / max) * 28).toFixed(2)}" rx="0.5"${i === best ? ' class="hi"' : ''}><title>${hh(i)}: ${n}</title></rect>`).join('')}</svg>
      <div class="st-ax"><span>12 a. m.</span><span>12 p. m.</span><span>11 p. m.</span></div>
      <p class="hint" style="padding:8px 0 0">Más visitas cerca de las <b>${hh(best)}</b>: buen momento para publicar en tus redes.</p>`;
  }
  function vEstadisticas() {
    const days = A.statsDays || 7, s = statsDe(days);
    let nocount = false; try { nocount = localStorage.getItem('tf_nocount') === '1'; } catch (e) {}
    const rango = `<div class="seg">${[7, 30, 90].map((d) => `<button type="button" class="ab ${d === days ? 'solid' : 'soft'} sm" data-a="adm-st-days" data-d="${d}">${d} días</button>`).join('')}</div>`;
    const h = head('Estadísticas', 'Cuántas personas visitan tu página y qué hacen. Sin datos personales.', rango);
    if (!s) {
      if ((A.statsErr || {})[days]) return h + `<div class="panel"><p class="hint" style="padding:14px">No se pudieron cargar las estadísticas.</p><div class="toolbar" style="padding:0 14px 14px"><button class="ab soft" data-a="adm-st-retry">Reintentar</button></div></div>`;
      if (!A.statsLoading) setTimeout(() => cargarStats(days), 0);
      return h + '<div class="panel"><p class="hint" style="padding:14px">Cargando estadísticas…</p></div>';
    }
    const c = s.cur, cien = c.visit ? Math.round((c.goal / c.visit) * 100) : 0, cc = s.compare || { cur: {}, prev: {} };
    // solo se compara cuando hay datos de todo el periodo anterior (si no, «▲ 133 %» engaña)
    const prevIni = new Date(new Date(s.today + 'T12:00:00').getTime() - 2 * s.days * 864e5), comparable = s.since && new Date(s.since + 'T12:00:00') <= prevIni;
    const vs = (k) => (comparable || k === 'orders' ? cambio(cc.cur[k] || 0, cc.prev[k] || 0) : '');
    const prods = (s.prod || []).map((r) => { const x = D().products.find((q) => q.id === r.key); return Object.assign({ name: x ? x.name : '(eliminado)', img: x ? x.img : '' }, r); });
    const ini = s.since ? new Date(s.since + 'T12:00:00') : null, desde = new Date(new Date(s.today + 'T12:00:00').getTime() - (s.days - 1) * 864e5);
    const inicio = !ini ? '<p class="hint st-since">Todavía no hay visitas registradas. Las cifras aparecerán en cuanto alguien entre a la página.</p>'
      : ini > desde ? `<p class="hint st-since">Las estadísticas empezaron a contarse el ${ini.toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}.</p>` : '';
    return h + inicio + `<div class="kpis st-kpis">
        <div class="kpi"><small>Visitas</small><b>${c.visit}</b>${vs('visit')}</div>
        <div class="kpi"><small>Personas que te contactaron</small><b>${c.goal}</b><span class="dl">${c.visit ? `Por WhatsApp o con un pedido. De cada 100 visitas, ${cien} te contactaron.` : 'Por WhatsApp o con un pedido.'}</span>${vs('goal')}</div>
        <div class="kpi"><small>Pedidos de la tienda</small><b>${c.orders}</b><span class="dl">Sin contar cancelados ni de prueba.</span>${vs('orders')}</div>
      </div>
      <div class="panel"><h3>Visitas por día</h3><div style="padding:0 14px 14px">${grafica(s)}</div></div>
      <div class="st-cols">
        <div class="panel"><h3>Productos más vistos</h3><div class="hbs">${barras(prods, (r) => r.name, (r) => r.img && TF.safeUrl(r.img) ? `<img src="${esc(TF.safeUrl(r.img))}" alt="">` : '')}</div></div>
        <div class="panel"><h3>De dónde llegan</h3><div class="hbs">${barras(s.ref || [], (r) => ST_REF[r.key] || r.key)}</div>
          <p class="hint">Consejo: al compartir tu página agrega <b>?de=fb</b>, <b>?de=ig</b> o <b>?de=wa</b> al final del enlace para saber de dónde llegan.</p></div>
        <div class="panel"><h3>Dónde tocan WhatsApp</h3><div class="hbs">${barras(s.wa || [], (r) => ST_WA[r.key] || r.key)}</div></div>
        <div class="panel"><h3>¿A qué hora te visitan?</h3><div style="padding:0 14px 14px">${horas(s.hora || [])}</div></div>
        <div class="panel"><h3>Desde dónde ven tu página</h3><div class="hbs">${barras(s.disp || [], (r) => (r.key === 'movil' ? 'Celular' : 'Computadora'))}</div></div>
        <div class="panel"><h3>Secciones más vistas</h3><div class="hbs">${barras(s.views || [], (r) => ST_VIEW[r.key] || r.key)}</div><p class="hint">Incluye volver atrás y recargar la página.</p></div>
      </div>
      <div class="panel"><div class="frm" style="padding-top:14px"><div class="f full" style="grid-column:auto"><label class="sw"><span>No contar mis visitas en este dispositivo<small style="display:block;font-weight:400;color:var(--muted)">Se activa automáticamente al entrar al panel. Revisa que esté activo en tu celular y en tu computadora.</small></span><input type="checkbox" data-a-nocount ${nocount ? 'checked' : ''}><i></i></label></div></div>
      <p class="hint">Se cuentan visitas, no personas: si alguien entra dos veces en días distintos, cuenta dos. No se guardan datos personales ni se usan cookies.</p></div>`;
  }
  // Pasos medibles para dejar la página lista; la tarjeta desaparece cuando todos están hechos.
  const pl = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
  function primerosPasos(c) {
    const st = D().settings, plansProv = D().plans.filter((p) => p.pending).length;
    const steps = [
      { ok: !(c.demoO + c.demoI), t: 'Quitar los datos de ejemplo', s: `${[c.demoO ? pl(c.demoO, 'pedido de prueba', 'pedidos de prueba') : '', c.demoI ? pl(c.demoI, 'elemento de ejemplo', 'elementos de ejemplo') : ''].filter(Boolean).join(' y ')}. No cuentan en ventas.`, btn: '<button class="ab solid sm" data-a="adm-demo-clear">Quitar ejemplos</button>' },
      { ok: !c.sinStock, t: 'Capturar la existencia real de los productos', s: `${pl(c.sinStock, 'producto', 'productos')} con existencia sin confirmar.`, href: '#/admin/productos' },
      { ok: !(c.prov + plansProv), t: 'Confirmar precios', s: `${pl(c.prov + plansProv, 'precio provisional', 'precios provisionales')} (productos o reparaciones).`, href: c.prov ? '#/admin/productos' : '#/admin/planes' },
      { ok: !!st.wa && (st.hours || []).length > 0 && !st.hoursPending, t: 'Revisar contacto y horarios', s: 'WhatsApp, dirección y horarios reales.', href: '#/admin/ajustes' },
      { ok: D().products.some((p) => p.active), t: 'Tener al menos un producto en la tienda', s: 'Agrega los productos que vendes en la tienda.', href: '#/admin/productos/nuevo' }
    ];
    const done = steps.filter((x) => x.ok).length;
    if (done === steps.length) return '';
    return `<div class="panel steps"><h3>Para dejar la página lista <small class="muted">${done} de ${steps.length}</small></h3>${steps.map((x) => x.ok
      ? `<div class="rowi done"><span class="ck">${ic('check')}</span><div class="t"><b>${x.t}</b></div></div>`
      : x.btn ? `<div class="rowi"><span class="ck"></span><div class="t"><b>${x.t}</b><span>${x.s}</span></div>${x.btn}</div>`
      : `<a class="rowi" href="${x.href}"><span class="ck"></span><div class="t"><b>${x.t}</b><span>${x.s}</span></div><span class="chev">${ic('chevR')}</span></a>`).join('')}</div>`;
  }
  // referencia que el cliente ve en su pantalla y en su WhatsApp («Pedido U58J»); viene al final de las notas del pedido
  const oRef = (o) => ((String(o.note || '').match(/(?:Pedido|Ref\.) ([A-Z0-9]{4})\s*$/) || [])[1] || '');
  const oName = (o) => (oRef(o) ? `Pedido ${oRef(o)} · #${o.num}` : `Pedido #${o.num}`);
  const orderRow = (o) => `<a class="rowi" href="#/admin/pedidos/${o.id}"><div class="t"><b>${oName(o)} · ${esc(o.customer)}${o.demo ? '<span class="bdg">Prueba</span>' : ''}</b><span>${new Date(o.date).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })} · ${o.items.reduce((a, i) => a + i.q, 0)} artículos</span></div><b>${money(o.total)}</b><span class="st ${o.status}">${o.status}</span><span class="chev">${ic('chevR')}</span></a>`;

  function vPedidos(id) {
    if (id) {
      const o = D().orders.find((x) => x.id === id); if (!o) return head('Pedido no encontrado', '', `<a class="ab soft" href="#/admin/pedidos">${ic('chevL')} Volver</a>`);
      return head(oName(o), `${esc(o.customer)} · ${new Date(o.date).toLocaleString('es-MX')}`, `<a class="ab soft" href="#/admin/pedidos">${ic('chevL')} Volver</a>`) +
        `<div class="panel"><div class="tscroll"><table class="t"><tr><th>Artículo</th><th>Cant.</th><th>Precio</th><th>Importe</th></tr>${o.items.map((i) => `<tr><td>${esc(i.name)}</td><td>${i.q}</td><td>${money(i.price)}</td><td>${money(i.price * i.q)}</td></tr>`).join('')}<tr><td colspan="3"><b>Total</b></td><td><b>${money(o.total)}</b></td></tr></table></div></div>
        ${o.note ? `<div class="panel"><p style="padding:14px"><span style="color:var(--muted)">Notas del cliente:</span> ${esc(o.note)}</p></div>` : ''}
        <div class="panel"><h3>Estado</h3><div class="toolbar" style="padding:8px 14px 14px">${['nuevo', 'confirmado', 'entregado', 'cancelado'].map((s) => `<button class="ab ${o.status === s ? 'solid' : 'soft'}" data-a="adm-status" data-id="${o.id}" data-s="${s}">${s}</button>`).join('')}</div>
        <p class="hint">Al marcarlo «Entregado» se suma a tus ventas y se descuenta de la existencia. Si después le cambias el estado, todo se regresa. Para avisarle al cliente, escríbele por WhatsApp.</p></div>
        <div class="panel"><h3>Otras acciones</h3><div class="frm" style="padding-top:0">
          <div class="f full" style="grid-column:auto"><label class="sw"><span>Es un pedido de prueba<small style="display:block;font-weight:400;color:var(--muted)">No cuenta en ventas y se quita con «Quitar ejemplos».</small></span><input type="checkbox" data-a-demo="${o.id}" ${o.demo ? 'checked' : ''}><i></i></label></div>
          <div class="f full"><button class="ab danger" data-a="adm-order-del" data-id="${o.id}">Eliminar pedido</button><small class="fh">${o.status === 'entregado' ? 'Como ya estaba entregado, sus existencias se devuelven al eliminarlo.' : 'Se borra por completo.'}</small></div></div></div>`;
    }
    return head('Pedidos', 'Los pedidos que llegan desde la tienda.', `<button class="ab soft" data-a="adm-refresh">Actualizar</button>`) + `<div class="panel">${D().orders.map(orderRow).join('') || '<p class="hint" style="padding:14px">Aún no hay pedidos. Cuando un cliente envíe uno desde la tienda aparecerá aquí.</p>'}</div>`;
  }


  /* ---------- taller: folios de reparación (tablero por etapas, como RepairDesk/RepairShopr) ---------- */
  const STG = ['agendado', 'recibido', 'diagnostico', 'refaccion', 'reparacion', 'listo', 'entregado'];
  const stLbl = (st) => ((D().settings.taller || {}).stages || {})[st] || (st === 'cancelado' ? 'Cancelado' : st);
  const reps = () => D().repairs || [];
  // Fechas del taller siempre en la hora de la tienda (ajustes → zona horaria), sin importar la del dispositivo
  const TZ = () => D().settings.tz || 'America/Mexico_City';
  const dt = (d, o) => (d ? new Date(d).toLocaleString('es-MX', Object.assign({ timeZone: TZ(), day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }, o || {})) : '');
  const tzOff = (d) => { const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ(), year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(d); const g = (k) => +(p.find((x) => x.type === k) || {}).value; return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - Math.floor(d.getTime() / 6e4) * 6e4; };
  const ago = (d) => { const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 60000)); return m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Math.round(m / 1440)} d`; };
  const devTxt = (r) => [r.device && r.device.type, r.device && r.device.brand, r.device && r.device.model].filter(Boolean).join(' · ') || 'Equipo';
  const toLocalInput = (d) => { if (!d) return ''; const x = new Date(d); return new Date(x.getTime() + tzOff(x)).toISOString().slice(0, 16); };
  // «AAAA-MM-DDTHH:MM» escrito en hora de la tienda → instante real
  const fromLocalInput = (v) => { if (!v) return null; const g = new Date(v + ':00Z'); if (isNaN(g)) return null; return new Date(g.getTime() - tzOff(new Date(g.getTime() - tzOff(g)))).toISOString(); };
  const nextSt = (st) => (STG.indexOf(st) < 0 ? undefined : STG[STG.indexOf(st) + 1]);
  const trackLink = (r) => location.origin + '/#/rastreo/' + r.token;
  const waClient = (r, txt) => `https://wa.me/52${r.phone}?text=${encodeURIComponent(txt)}`;
  const nuevosTaller = () => reps().filter((r) => r.status === 'agendado' && !r.apptOk && !r.demo).length;
  // Lista compacta (patrón de RepairDesk/RepairShopr «Tickets»): filtros por etapa con conteo, búsqueda y cambio de etapa
  // en la misma fila (adelante o atrás). Pensada para cientos de folios: 50 por página.
  const TL_F = [['activos', 'Activos'], ['agendado', 'Citas'], ['recibido', 'Recibidos'], ['diagnostico', 'Diagnóstico'], ['refaccion', 'Componente'], ['reparacion', 'Reparación'], ['listo', 'Listos'], ['entregado', 'Entregados'], ['cancelado', 'Cancelados'], ['todos', 'Todos']];
  const tlMatch = (r, f) => (f === 'todos' ? true : f === 'activos' ? r.status !== 'entregado' && r.status !== 'cancelado' : r.status === f);
  function tlList() {
    const f = A.tf || 'activos', q = (A.tq || '').toLowerCase().trim(), n = A.tn || 50;
    const l = reps().filter((r) => tlMatch(r, f) && (!q || [r.folio, r.customer, r.phone, devTxt(r), r.issue].join(' ').toLowerCase().includes(q)))
      .sort((x, y) => new Date(y.updated || y.date) - new Date(x.updated || x.date));
    const when = (r) => r.status === 'agendado' && r.appt ? `<span class="${r.apptOk ? '' : 'warn'}">${esc(dt(r.appt, { weekday: 'short' }))}${r.apptOk ? '' : ' · confirmar'}</span>` : r.eta && !['entregado', 'cancelado'].includes(r.status) ? `<span>Entrega ${esc(dt(r.eta, { weekday: 'short' }))}</span>` : '';
    const rows = l.slice(0, n).map((r) => `<div class="tl-row"><a class="tl-main" href="#/admin/taller/${r.id}"><b class="tl-f">${esc(r.folio)}${(r.photos || []).length ? `<span class="tl-ph" title="${r.photos.length} foto${r.photos.length === 1 ? '' : 's'} del cliente" aria-label="${r.photos.length} foto${r.photos.length === 1 ? '' : 's'}">${ic('camera')}${r.photos.length}</span>` : ''}</b>
        <span class="tl-c">${esc(r.customer)}</span><span class="tl-d">${esc(devTxt(r))}${r.issue ? ` · <i>${esc(r.issue)}</i>` : ''}</span><span class="tl-w">${when(r)}</span><span class="tl-u">${ago(r.updated || r.date)}</span></a>
      <select class="tl-st st-${esc(r.status)}" data-rep-st="${r.id}" aria-label="Etapa de ${esc(r.folio)}">${STG.concat(['cancelado']).map((st) => `<option value="${st}" ${st === r.status ? 'selected' : ''}>${esc(stLbl(st))}</option>`).join('')}</select></div>`).join('');
    return (rows || `<p class="hint" style="padding:14px">${q ? 'Sin resultados para esa búsqueda.' : 'No hay folios en esta vista.'}</p>`)
      + (l.length > n ? `<div class="frm"><div class="f full rowbtns"><button class="ab soft" data-a="adm-tl-more">Mostrar más (${l.length - n})</button></div></div>` : '');
  }
  function vTaller(id) {
    if (id === 'avisos') return vAvisos();
    if (id) return vFolio(id);
    const f = A.tf || 'activos', list = reps();
    return head('Taller', 'Folios del asistente y de mostrador. Cambia la etapa desde la lista; el cliente la ve en su rastreo.',
      `<a class="ab soft" href="#/admin/taller/avisos">${ic('chat')} Avisos</a><button class="ab soft" data-a="adm-refresh">Actualizar</button><a class="ab solid" href="#/admin/taller/nuevo">${ic('plus')} Folio de mostrador</a>`) +
      `<div class="tl-bar"><div class="tl-chips" role="group" aria-label="Filtrar por etapa">${TL_F.map(([k, t]) => { const c = list.filter((r) => tlMatch(r, k)).length; return `<button aria-pressed="${f === k}" data-a="adm-tf" data-v="${k}">${t}<span>${c}</span></button>`; }).join('')}</div>
        <input id="tl-q" type="search" placeholder="Buscar folio, cliente, teléfono o modelo" value="${esc(A.tq || '')}" aria-label="Buscar en el taller"></div>
      <div class="panel tl" id="tl-list">${tlList()}</div>`;
  }
  function vFolio(id) {
    const isNew = id === 'nuevo';
    const r = isNew ? { id: '', customer: '', phone: '', device: { type: 'Celular' }, issue: '', status: 'recibido', history: [], channel: 'mostrador' } : reps().find((x) => x.id === id);
    if (!r) return head('Folio no encontrado', '', `<a class="ab soft" href="#/admin/taller">${ic('chevL')} Volver</a>`);
    const cur = STG.indexOf(r.status), nx = nextSt(r.status), ai = r.ai;
    const prods = ai && (ai.products || []).map((pid) => (D().products.find((p) => p.id === pid) || {}).name).filter(Boolean);
    const msgSt = `Hola ${firstName(r.customer)}, te escribimos de ${D().settings.name} sobre tu equipo (folio ${r.folio}): ${stLbl(r.status)}.\nSíguelo aquí: ${isNew ? '' : trackLink(r)}`;
    return head(isNew ? 'Nuevo folio de mostrador' : `${esc(r.folio)} · ${esc(r.customer)}`, isNew ? 'Para equipos que llegan directo al taller, sin pasar por el asistente.' : `${esc(devTxt(r))} · ${r.channel === 'mostrador' ? 'mostrador' : 'asistente'} · ${esc(dt(r.date))}`, `<a class="ab soft" href="#/admin/taller">${ic('chevL')} Volver</a>`) +
      (isNew ? '' : `<div class="panel"><h3>Etapa</h3><div class="stg">${STG.map((st, i) => `<button class="${i < cur ? 'done' : i === cur ? 'on' : ''}" data-a="adm-rep-stage" data-id="${r.id}" data-s="${st}" aria-pressed="${i === cur}"><i>${i < cur ? ic('check') : i + 1}</i>${esc(stLbl(st))}</button>`).join('')}</div>
        <div class="frm" style="padding-top:4px"><div class="f full"><label for="rep-note">Nota para el cliente al cambiar de etapa (opcional, la ve en su rastreo)</label><input id="rep-note" maxlength="300" placeholder="Ej. Ya llegó la pantalla, la colocamos hoy."></div>
        <div class="f full rowbtns">${nx ? `<button class="ab solid" data-a="adm-rep-stage" data-id="${r.id}" data-s="${nx}">${ic('arrow')} Avanzar a «${esc(stLbl(nx))}»</button>` : ''}
          <a class="ab soft" target="_blank" rel="noopener" href="${esc(waClient(r, msgSt))}">${ic('wa')} Avisar al cliente</a>
          <button class="ab soft" data-a="adm-copy" data-v="${esc(trackLink(r))}">${ic('box')} Copiar enlace de rastreo</button></div></div></div>`) +
      (ai ? `<div class="panel aibox"><h3>${ic('spark')} Diagnóstico base ${ai.mode === 'guiado' ? '(guiado)' : 'del asistente'}</h3><div style="padding:0 16px 14px"><p>${esc(ai.summary || '')}</p>${(ai.probable || []).length ? `<ul>${ai.probable.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${(ai.checks || []).length ? `<p class="muted">Revisar: ${ai.checks.map(esc).join(' · ')}</p>` : ''}
        <p class="muted">${[ai.urgency ? 'Urgencia: ' + ai.urgency : '', ai.est ? 'Tiempo aprox.: ' + ai.est : '', prods && prods.length ? 'Le sugerimos: ' + prods.join(', ') : ''].filter(Boolean).map(esc).join(' · ')}</p></div></div>` : '') +
      // fotos que mandó el cliente en el asistente: se ven y se descargan aquí; se borran al marcar «Entregado»
      ((r.photos || []).length ? `<div class="panel"><h3>${ic('camera')} Fotos del cliente</h3><div class="rep-ph">${r.photos.map((pid, i) => `<figure><a href="/api/admin?photo=${encodeURIComponent(pid)}" target="_blank" rel="noopener" aria-label="Ver foto ${i + 1} en grande"><img src="/api/admin?photo=${encodeURIComponent(pid)}" alt="Foto ${i + 1} del cliente" loading="lazy"></a><a class="ab soft sm" href="/api/admin?photo=${encodeURIComponent(pid)}" download="${esc(r.folio)}-foto-${i + 1}.jpg">${ic('download')} Descargar</a></figure>`).join('')}</div>
        <p class="hint">Se borran solas al marcar el folio como «Entregado» (o una semana después de cancelarlo). Descárgalas antes si las vas a necesitar.</p></div>` : '') +
      `<div class="panel"><h3>Datos</h3><div class="frm" id="rep" data-id="${esc(r.id)}">
        <div class="f"><label>Cliente</label><input id="r-customer" maxlength="60" value="${esc(r.customer)}"></div>
        <div class="f"><label>WhatsApp del cliente (10 dígitos)</label><input id="r-phone" inputmode="numeric" maxlength="14" value="${esc(r.phone)}"></div>
        <div class="f"><label>Equipo</label><select id="r-type">${['Celular', 'Tablet', 'Laptop', 'Otro'].map((t) => `<option ${((r.device || {}).type || 'Celular') === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="f"><label>Marca y modelo</label><div style="display:flex;gap:8px"><input id="r-brand" placeholder="Marca" maxlength="40" value="${esc((r.device || {}).brand || '')}"><input id="r-model" placeholder="Modelo" maxlength="60" value="${esc((r.device || {}).model || '')}"></div></div>
        <div class="f full"><label>Falla que reporta el cliente</label><textarea id="r-issue" maxlength="600">${esc(r.issue)}</textarea></div>
        <div class="f full"><label>Diagnóstico del técnico (lo ve el cliente)</label><textarea id="r-final" maxlength="1000" placeholder="Qué encontraste al revisarlo">${esc(r.finalDiag || '')}</textarea></div>
        <div class="f"><label>Cotización oficial ($) · vacío = aún no</label><input id="r-quote" type="number" min="0" step="any" value="${r.quote == null ? '' : r.quote}"></div>
        <div class="f"><label>Detalle de la cotización (lo ve el cliente)</label><input id="r-qnote" maxlength="300" value="${esc(r.quoteNote || '')}" placeholder="Ej. Incluye pantalla original y mica"></div>
        <div class="f"><label>Cita para traer el equipo</label><input id="r-appt" type="datetime-local" value="${toLocalInput(r.appt)}"></div>
        <div class="f"><label>Entrega estimada</label><input id="r-eta" type="datetime-local" value="${toLocalInput(r.eta)}"></div>
        <div class="f full" style="grid-column:auto"><label class="sw"><span>Cita confirmada<small style="display:block;font-weight:400;color:var(--muted)">El cliente ve «Cita confirmada» en su rastreo.</small></span><input type="checkbox" id="r-apptok" ${r.apptOk ? 'checked' : ''}><i></i></label></div>
        <div class="f full"><label>Notas privadas del técnico (el cliente NO las ve)</label><textarea id="r-notes" maxlength="2000" placeholder="Piezas, contraseña de desbloqueo, accesorios que dejó…">${esc(r.notes || '')}</textarea></div>
        <div class="f full rowbtns"><button class="ab solid" data-a="adm-rep-save">${ic('check')} ${isNew ? 'Crear folio' : 'Guardar datos'}</button></div></div></div>` +
      (isNew ? '' : `<div class="panel"><h3>Historial</h3>${(r.history || []).slice().reverse().map((h) => `<div class="rowi"><div class="t"><b>${esc(stLbl(h.s))}</b><span>${esc(dt(h.at))}${h.note ? ' · ' + esc(h.note) : ''}</span></div></div>`).join('')}</div>
        <div class="panel"><h3>Otras acciones</h3><div class="frm" style="padding-top:0"><div class="f full rowbtns">${r.status !== 'cancelado' ? `<button class="ab soft" data-a="adm-rep-stage" data-id="${r.id}" data-s="cancelado">Cancelar folio</button>` : ''}<button class="ab danger" data-a="adm-rep-del" data-id="${r.id}">Eliminar folio</button></div>
          <small class="fh" style="padding:0 2px">Cancelado: el cliente ya no puede rastrearlo. Eliminar lo borra por completo.</small></div></div>`);
  }
  // Avisos por WhatsApp al técnico (CallMeBot). Las claves se guardan en el servidor y nunca se muestran completas.
  function vAvisos() {
    const l = A.notify;
    if (A.notifyErr) return head('Avisos por WhatsApp', 'No se pudieron cargar los números guardados.', `<a class="ab soft" href="#/admin/taller">${ic('chevL')} Volver</a>`) + '<div class="panel"><div class="frm"><div class="f full rowbtns"><button class="ab solid" data-a="adm-nt-retry">Reintentar</button></div></div></div>';
    if (!l) { call_quiet({ action: 'notifyGet' }).then((r) => { if (r && r.list) { A.notify = r.list; A.notifyErr = false; } else A.notifyErr = true; if (location.hash === '#/admin/taller/avisos') redo(); }); return head('Avisos por WhatsApp', 'Cargando…', ''); }
    return head('Avisos por WhatsApp', 'Cada folio nuevo del asistente le llega por WhatsApp a quien pongas aquí (por ejemplo, el técnico).', `<a class="ab soft" href="#/admin/taller">${ic('chevL')} Volver</a>`) +
      `<div class="panel"><h3>Cómo activarlo (una sola vez, desde el celular que recibirá los avisos)</h3><ol class="howto">
        <li>Guarda en contactos el número de CallMeBot: <b>+34 684 78 37 08</b>.</li>
        <li>Mándale por WhatsApp: <b>I allow callmebot to send me messages</b></li>
        <li>Te contesta con tu <b>apikey</b>. Escríbela abajo junto con ese número y guarda.</li>
        <li>Toca «Enviar prueba» para confirmar que llega.</li></ol>
        <p class="hint">CallMeBot es un servicio gratuito para uso personal (no es de Meta). Si un día falla, los folios siguen llegando a este panel.</p></div>
      <div class="panel"><h3>Números que reciben avisos</h3><div id="nt">${l.map((x, i) => `<div class="frm ntrow" data-i="${i}">
        <div class="f"><label>Nombre</label><input class="n-name" maxlength="40" value="${esc(x.name)}" placeholder="Ej. Técnico"></div>
        <div class="f"><label>WhatsApp con lada (52 + 10 dígitos)</label><input class="n-phone" inputmode="numeric" maxlength="13" value="${esc(x.phone)}" placeholder="529991234567"></div>
        <div class="f"><label>Clave (apikey)</label><input class="n-key" autocomplete="off" maxlength="40" placeholder="${x.hasKey ? '•••••' + esc(x.keyEnd) + ' (deja vacío para conservarla)' : 'Ej. 123456'}"></div>
        <div class="f" style="align-self:end"><label class="sw"><span>Activo</span><input type="checkbox" class="n-on" ${x.on ? 'checked' : ''}><i></i></label></div>
        <div class="f full rowbtns"><button class="ab danger sm" data-a="adm-nt-del" data-i="${i}">${ic('trash')} Quitar</button></div></div>`).join('') || '<p class="hint" style="padding:14px">Aún no hay números.</p>'}</div>
        <div class="frm" style="padding-top:0"><div class="f full rowbtns"><button class="ab soft" data-a="adm-nt-add">${ic('plus')} Agregar número</button><button class="ab solid" data-a="adm-nt-save">${ic('check')} Guardar</button><button class="ab soft" data-a="adm-nt-test">${ic('wa')} Enviar prueba</button></div></div></div>`;
  }
  const ntRead = () => $$('.ntrow').map((row) => ({ name: $('.n-name', row).value, phone: $('.n-phone', row).value.replace(/\D/g, ''), key: $('.n-key', row).value.trim(), on: $('.n-on', row).checked }));

  function vVentas() {
    const l = sales(), today = localDay(new Date()), month = today.slice(0, 7);
    return head('Ventas', 'Lo que se ha vendido en la tienda en línea y en mostrador.', `<button class="ab soft" data-a="adm-csv">Descargar para Excel</button>`) + `<div class="kpis" style="grid-template-columns:repeat(3,1fr)">
      <div class="kpi"><small>Hoy</small><b>${money(sum(l.filter((x) => localDay(x.date) === today)))}</b></div>
      <div class="kpi"><small>Este mes</small><b>${money(sum(l.filter((x) => localDay(x.date).startsWith(month))))}</b></div>
      <div class="kpi"><small>Total registrado</small><b>${money(sum(l))}</b></div></div>
      <div class="panel"><h3>Venta rápida de mostrador</h3><div class="frm qs" id="qs">
        <div class="f"><label>Concepto</label><input id="qs-c" maxlength="120" placeholder="Ej. Playera + batido"></div>
        <div class="f"><label>Monto ($)</label><input id="qs-a" type="number" min="0" step="any"></div>
        <div class="f"><label>Forma de pago</label><select id="qs-m"><option>efectivo</option><option>transferencia</option><option>tarjeta</option></select></div>
        <div class="f" style="align-self:end"><button class="ab solid" data-a="adm-sale-add">${ic('plus')} Registrar</button></div></div></div>
      <div class="panel"><h3>Movimientos</h3><div class="tscroll"><table class="t"><tr><th>Fecha</th><th>Concepto</th><th>Pago</th><th>Monto</th><th></th></tr>${l.slice(0, 60).map((x) => `<tr><td>${localDay(x.date)}</td><td>${esc(x.concept)}</td><td>${esc(x.method)}</td><td>${money(x.amount)}</td><td>${x.src === 'mostrador' ? `<button class="ab danger sm" data-a="adm-sale-del" data-id="${x.id}" aria-label="Eliminar venta">${ic('trash')}</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" style="color:var(--muted)">Sin ventas registradas todavía.</td></tr>'}</table></div></div>`;
  }

  // Dónde se ve cada cosa en la página pública (solo lo publicado/visible)
  const verHref = (name, o) => {
    if (o.active === false) return '';
    const m = { productos: '#/tienda' + (o.cat ? '/' + encodeURIComponent(o.cat) : ''), publicaciones: '#/noticia/' + encodeURIComponent(o.id), planes: '#/reparacion', instalaciones: '#/reparacion', entrenadores: '#/reparacion' }[name];
    return m ? '/?fresco=1' + m : '';
  };
  // Abre la página en otra pestaña con cambios SIN GUARDAR (se guardan solo en este navegador)
  function abrirVista(data, hash) {
    try { localStorage.setItem('tf_vista', JSON.stringify(Object.assign({ t: Date.now() }, data))); }
    catch (e) { TF.toast('No se pudo preparar la vista previa en este navegador'); return; }
    // siempre la misma pestaña de vista previa: al volver a pulsar se actualiza en lugar de abrir otra
    const w = window.open('/?vista=1' + hash, 'tf_vista');
    if (!w) TF.toast('Permite las ventanas emergentes para ver la vista previa');
  }
  function vCol(name, id) {
    const c = COLS[name], list = D()[c.key];
    if (id) {
      if (id === 'nuevo' && (!A.draft || A.draft.col !== name)) A.draft = { col: name, o: c.blank() };
      const o = list.find((x) => x.id === id) || (id === 'nuevo' ? A.draft.o : null);
      A.curItem = o;
      if (!o) return head('No encontrado', '', `<a class="ab soft" href="${listHref(name)}">${ic('chevL')} Volver</a>`);
      return head(id === 'nuevo' ? `Nuevo ${c.one}` : esc(c.name(o)), '', `<a class="ab soft" href="${listHref(name)}">${ic('chevL')} Volver</a>`) +
        `<div class="panel" id="form" data-col="${name}" data-id="${o.id}" data-new="${id === 'nuevo' ? 1 : 0}"><div class="frm">${c.fields.map((f) => field(f, o[f[0]])).join('')}</div>
        <div class="toolbar" style="padding:6px 14px 14px"><button class="ab solid" data-a="adm-save">Guardar</button>${name === 'publicaciones' ? '<button class="ab soft" data-a="adm-vista-post">Vista previa</button>' : ''}${id !== 'nuevo' && verHref(name, o) ? `<a class="ab soft" target="_blank" rel="noopener" href="${verHref(name, o)}">Ver en la página</a>` : ''}<span class="grow"></span>${id === 'nuevo' ? '' : `<button class="ab danger" data-a="adm-del">Eliminar</button>`}</div></div>`;
    }
    const q = (A.q || '').toLowerCase();
    const filt = name === 'productos' && q ? list.filter((p) => (p.name + ' ' + p.cat + (p.pending ? ' provisional' : '')).toLowerCase().includes(q)) : list;
    return head(c.title, name === 'productos' ? 'Escribe «provisional» en el buscador para ver los precios por confirmar.' : '', `${name === 'productos' ? `<input id="adm-q" placeholder="Buscar producto…" value="${esc(A.q || '')}" style="width:220px">` : ''}<a class="ab solid" href="#/admin/${name}/nuevo">${ic('plus')} Nuevo</a>`) +
      `<div class="panel">${filt.map((o) => `<a class="rowi" href="#/admin/${name}/${o.id}">${c.img ? `<img src="${TF.img(c.img(o))}" alt="">` : ''}<div class="t"><b>${esc(c.name(o))}</b><span>${esc(c.sub(o))}</span></div><span class="chev">${ic('chevR')}</span></a>`).join('') || '<p class="hint" style="padding:14px">Nada por aquí todavía.</p>'}</div>`;
  }

  function vLugar() {
    return head('Taller y técnicos', 'Fotos del taller y personas que se muestran en la página de Reparación. Si no agregas nada, no se muestra.') + ['instalaciones', 'entrenadores'].map((n) => `<div class="panel"><div class="toolbar" style="padding:12px 14px 0"><h3 class="grow" style="padding:0">${COLS[n].title}</h3><a class="ab" href="#/admin/${n}/nuevo">${ic('plus')} Agregar</a></div>${D()[COLS[n].key].map((o) => `<a class="rowi" href="#/admin/${n}/${o.id}"><img src="${TF.img(COLS[n].img(o))}" alt=""><div class="t"><b>${esc(COLS[n].name(o))}</b><span>${esc(COLS[n].sub(o))}</span></div><span class="chev">${ic('chevR')}</span></a>`).join('')}</div>`).join('');
  }

  // Apariencia: TODO lo visual y los textos fijos del sitio.
  const SEC_TEXTS = [['nuevos', 'Carrusel «Lo nuevo» (debajo de la portada)'], ['diagnostico', 'Cotizador «¿Qué le pasó a tu equipo?» (página Reparación)'], ['proceso', 'Proceso de reparación'], ['planes', 'Reparaciones (tarjetas)'], ['tienda', 'Tienda (inicio)'], ['novedades', 'Novedades'], ['instalaciones', 'Taller'], ['team', 'Fotos del local'], ['equipo', 'Técnicos'], ['ubicacion', 'Ubicación y horarios'], ['pagePlanes', 'Página «Reparación»'], ['pageTienda', 'Página «Tienda»'], ['pageContacto', 'Página «Contacto»']];
  function vApariencia() {
    const s = D().settings, g = (k) => getPath(s, k);
    const F = (f) => field(f, g(f[0]));
    const secs = { nuevos: 'Carrusel «Lo nuevo» (productos y servicios con etiqueta «Nuevo»)', asisPromo: 'Anuncio del asistente inteligente', proceso: 'Proceso de reparación', tienda: 'Tienda destacada', novedades: 'Novedades (carrusel)', instalaciones: 'Taller (si tiene fotos)', team: 'Fotos del local', entrenadores: 'Técnicos (si hay)', ubicacion: 'Ubicación y horarios' };
    const presets = ['#FF7A1A', '#FFC20E', '#E11D2E', '#22C55E', '#3B82F6', '#A855F7'];
    const acc = String(g('theme.accent') || '#FF7A1A');
    const panel = (t, inner, lead) => `<div class="panel"><h3>${t}</h3>${lead ? `<p class="hint">${lead}</p>` : ''}<div class="frm">${inner}</div></div>`;
    return head('Apariencia', 'Logo, colores, fotos y textos de la página. Los cambios se ven en la página al pulsar «Guardar cambios».') + `<div id="look">
      ${panel('Identidad', [['logo', 'Logo (PNG o WebP sin fondo)', 'image?', 'full', 'Se ve en el encabezado, el pie y el panel; al tocarlo lleva al inicio. Si lo quitas se usa el logo de Orange que viene con el sitio.'], ['name', 'Nombre de la tienda', 'text', 'full', 'No se muestra junto al logo: se usa en el título de la página, en Google, en el pie y en los mensajes de WhatsApp.']].map(F).join(''))}
      ${panel('Colores', `<div class="f full"><label>Color de acento</label><div class="colorrow">${presets.map((c) => `<button type="button" data-a="adm-accent" data-c="${c}" class="${acc.toLowerCase() === c.toLowerCase() ? 'on' : ''}" style="background:${c}" aria-label="${c}"></button>`).join('')}<input type="color" data-f="theme.accent" data-t="color" data-theme="accent" value="${esc(acc)}" aria-label="Color personalizado"></div></div>
        <div class="f"><label>Fondo de la página</label><input type="color" data-f="theme.bg" data-t="color" data-theme="bg" value="${esc(g('theme.bg') || '#0A0A0A')}"><small class="fh">Se recomienda un tono muy oscuro.</small></div>
        <div class="f"><label>Fondo de tarjetas</label><input type="color" data-f="theme.surface" data-t="color" data-theme="surface" value="${esc(g('theme.surface') || '#1B1B1B')}"></div>
        <div class="f full"><button type="button" class="ab soft sm" data-a="adm-theme-default">Volver a los colores originales</button></div>`, 'Vista previa al instante.')}
      ${panel('Imagen grande de cada sección', [['inicio', 'Inicio'], ['planes', 'Página Reparación'], ['tienda', 'Página Tienda'], ['contacto', 'Página Contacto'], ['cta', 'Franja final (todas las páginas)'], ['nuevos', 'Carrusel «Lo nuevo»'], ['footer', 'Pie de página (esquina inferior derecha; vacío = sin figura)']].map(([k, n]) => `<div class="f full grp"><b>${n}</b></div>` + [[`art.${k}`, 'Figura recortada (imagen sin fondo)', 'image?', 'full']].map(F).join('')).join(''), 'Cada sección muestra la mascota u otra figura sin fondo. Si la imagen pesa mucho, el panel la reduce solo. Las expresiones pequeñas (s-…) miden 240 px y se muestran a tamaño mediano; para verlas más grandes y nítidas, sube una versión de 500 px o más.')}
      ${panel('Ilustración de cada categoría', D().categories.map((c) => F([`catArt.${c}`, c, 'image?', ''])).join(''), 'Se ve en los mosaicos de categorías del inicio y de la tienda. Las fotos se recortan en círculo (usa una foto cuadrada con el producto al centro). Sin imagen se usa una ilustración genérica.')}
      ${panel('Fotos del local', F(['teamPhotos', 'Fotos', 'teamphotos', 'full']), 'Se muestran en la portada, en este orden. Usa el bote para quitar una foto y ‹ para moverla antes. Si salen clientes, que hayan aceptado aparecer; evita fotos donde se identifique a menores.')}
      ${panel('Portada (inicio)', [['hero.kicker', 'Texto pequeño superior', 'text', 'full'], ['hero.title1', 'Título · línea 1', 'text'], ['hero.title2', 'Título · línea 2', 'text'], ['hero.title3', 'Título · palabra grande en naranja', 'text'], ['hero.image', 'Mascota de la portada (sin fondo)', 'image?', 'full'], ['hero.floats.0', 'Producto flotando 1 (foto sin fondo; vacío = sin producto)', 'image?'], ['hero.floats.1', 'Producto flotando 2 (foto sin fondo; vacío = sin producto)', 'image?'], ['hero.floats.2', 'Producto flotando 3 (foto sin fondo; vacío = sin producto)', 'image?'], ['hero.floats.3', 'Producto flotando 4 (foto sin fondo; vacío = sin producto)', 'image?'], ['hero.floats.4', 'Producto flotando 5 (foto sin fondo; vacío = sin producto)', 'image?'], ['hero.checks', 'Lista con palomitas (una por línea, máximo 4)', 'lines', 'full'], ['hero.sub', 'Frase bajo el título', 'text', 'full'], ['hero.btn1', 'Botón principal (lleva a Reparación)', 'text'], ['hero.btn2', 'Botón secundario (lleva a Tienda)', 'text'], ['hero.bgImage', 'Foto de fondo de la portada (opcional; se oscurece)', 'image?', 'full']].map(F).join(''))}
      ${panel('Cinta y cifras', [['marquee', 'Palabras y frases de la cinta en movimiento (una por línea)', 'lines', 'full', 'Puedes poner datos breves como formas de pago o la dirección. Vacío = sin cinta.'], ['texts.stats.k', 'Cifras · texto pequeño', 'text'], ['texts.stats.t', 'Cifras · título', 'text'], ['stats', 'Cifras', 'stats', 'full', 'Escribe la cifra y su texto. Usa solo datos reales de la tienda y actualízalos si cambian. Si el texto menciona Facebook, la cifra lleva a la página de Facebook.'], ['texts.cta2', 'Frase bajo el título de la franja final', 'text', 'full']].map(F).join(''))}
      ${panel('Efectos y animaciones', [['fx.motion', 'Animaciones al navegar y hacer scroll', 'switch'], ['fx.intro', 'Pantalla de bienvenida (1 vez por visita)', 'switch'], ['fx.cursor', 'Brillo neón al pasar el mouse o seleccionar', 'switch']].map(F).join(''), 'En los teléfonos que tienen las animaciones desactivadas, se apagan solas.')}
      ${panel('Aviso superior', [['announce.on', 'Mostrar barra de aviso arriba de la página', 'switch'], ['announce.text', 'Texto del aviso', 'text', 'full']].map(F).join(''), 'Úsala para promociones o avisos (p. ej. horario especial).')}
      ${panel('Anuncio del asistente (inicio)', [['texts.asisPromo.badge', 'Etiqueta (ej. Nuevo)', 'text'], ['texts.asisPromo.k', 'Texto pequeño', 'text'], ['texts.asisPromo.t', 'Título', 'text', 'full'], ['texts.asisPromo.s', 'Descripción', 'text', 'full'], ['texts.asisPromo.points', 'Ventajas con palomita (una por línea, máximo 4)', 'lines', 'full'], ['texts.asisPromo.btn', 'Botón que abre el asistente', 'text'], ['texts.asisPromo.btn2', 'Botón de WhatsApp (vacío = sin botón)', 'text'], ['texts.asisPromo.wa', 'Mensaje de WhatsApp de ese botón', 'text', 'full'], ['texts.asisPromo.chat', 'Mensajes de ejemplo del chat (uno por línea, máximo 3; alternan cliente y asistente)', 'lines', 'full'], ['art.asistente', 'Figura del anuncio (imagen sin fondo; vacío = mascota)', 'image?', 'full']].map(F).join(''), 'Presenta el asistente como novedad e invita a usarlo. Se apaga en «Secciones del inicio».')}
      ${panel('Carrusel de la portada', [['texts.heroCar.label', 'Nombre del carrusel (lo leen los lectores de pantalla)', 'text'], ['texts.heroCar.more', 'Texto del enlace en cada flyer', 'text']].map(F).join(''), 'Muestra las publicaciones activas de Novedades (la más reciente primero). Sube los flyers en Novedades como «Flyer o portada» (horizontal 16:9, ideal 1920×1080). Se ven completos al centro y la misma imagen, desenfocada, llena los lados; la orilla de abajo se difumina con el fondo y en la esquina inferior izquierda va «Ver más»: deja esas orillas sin texto importante. Si no hay publicaciones, la portada vuelve al diseño clásico con título grande, palomitas y productos flotando.')}
      ${panel('Fondos de secciones', [['bgs.pageReparacion', 'Página Reparación · encabezado'], ['bgs.pageTienda', 'Página Tienda · encabezado'], ['bgs.pageNovedades', 'Página Novedades · encabezado'], ['bgs.pageContacto', 'Página Contacto · encabezado'], ['bgs.pageRastreo', 'Página Rastreo · encabezado'], ['bgs.nuevos', 'Inicio · «Lo nuevo»'], ['bgs.asistente', 'Inicio · anuncio del asistente'], ['bgs.proceso', 'Proceso de reparación'], ['bgs.diagnostico', 'Cotizador (página Reparación)'], ['bgs.planes', 'Reparaciones (tarjetas)'], ['bgs.instalaciones', 'Taller'], ['bgs.ubicacion', 'Ubicación y horarios'], ['bgs.cta', 'Franja final (todas las páginas)']].map(([k, n]) => F([k, n, 'image?', ''])).join(''), 'Imagen o flyer horizontal (ej. 1920 × 1080). Se oscurece del lado del texto y se funde con la página para que todo se lea. Vacío = sin fondo.')}
      ${panel('Textos de secciones', SEC_TEXTS.map(([k, n]) => `<div class="f full grp"><b>${n}</b></div>` + [[`texts.${k}.k`, 'Texto pequeño', 'text'], [`texts.${k}.t`, 'Título', 'text'], [`texts.${k}.s`, 'Descripción (opcional)', 'text', 'full']].concat(k === 'proceso' ? [['texts.proceso.tags', 'Etiquetas del celular (4 líneas, en orden: pieza dañada, batería, placa, pieza nueva; escribe «-» para dejar una sin etiqueta)', 'lines', 'full'], ['texts.proceso.ok', 'Texto en la pantalla al terminar', 'text'], ['texts.proceso.chat', 'Chat de WhatsApp en la pantalla del paso 1 (2 líneas: lo que escribe el cliente y lo que responde Orange; vacío = sin chat)', 'lines', 'full']] : []).map(F).join('')).join(''))}
      ${panel('Otros textos', [['texts.join', 'Botón del encabezado', 'text'], ['texts.fbFollow', 'Botón de Facebook (encabezado, menú, contacto, pie y novedades)', 'text'], ['texts.fbNote', 'Facebook · frase junto al botón (menú y novedades)', 'text'], ['texts.featuredRibbon', 'Cinta de la reparación destacada', 'text'], ['texts.repAll', 'Botón «Ver los {n} precios» de Reparación ({n} = cuántas hay)', 'text'], ['texts.nwProd', 'Etiqueta de productos en «Lo nuevo»', 'text'], ['texts.nwRep', 'Etiqueta de servicios en «Lo nuevo»', 'text'], ['texts.plansNote', 'Nota bajo el cotizador', 'text', 'full'], ['texts.assistantHi', 'Saludo del asistente (mascota)', 'text', 'full'], ['steps', 'Pasos del proceso (uno por línea, «Título|texto», máximo 4)', 'lines', 'full'], ['texts.orderNote', 'Nota del pedido (carrito)', 'text', 'full']].map(F).join(''))}
      ${panel('Base de conocimiento del asistente', F(['taller.kb', 'Lo que el asistente debe saber de tu taller', 'textarea', 'full', 'Preguntas frecuentes con su respuesta, precios aproximados por modelo, tiempos, garantía, políticas, marcas que no trabajan… Escríbelo como se lo explicarías a un empleado nuevo (máximo 12,000 caracteres). Solo lo usa el asistente con IA.']), '')}
      ${panel('Asistente, folios y rastreo', [['texts.asisAsk', 'Invitación del asistente (después del saludo)', 'text', 'full'], ['texts.asisCta', 'Botón de la sección de diagnóstico', 'text'], ['texts.chatNew', 'Botón «nueva conversación»', 'text'], ['texts.chatPhNote', 'Aviso de fotos sobre la barra del asistente', 'text', 'full'], ['texts.chatPhOk', 'Respuesta al recibir una foto · {n} = cuántas lleva', 'text', 'full'], ['texts.asisCtaNote', 'Nota bajo el botón de diagnóstico', 'text', 'full'], ['texts.chatAgain', 'Opción después de registrar el folio', 'text'], ['texts.chatSug', 'Sugerencia de productos al terminar de agendar', 'text', 'full'], ['texts.trkWait', 'Rastreo de una cita · título', 'text'], ['texts.trkWaitSub', 'Rastreo de una cita · texto', 'text', 'full'], ['texts.asisDisclaimer', 'Aviso bajo el diagnóstico base', 'text', 'full'], ['texts.folioOk', 'Mensaje al registrar un folio', 'text', 'full'],
        ['texts.rastreo.k', 'Rastreo · texto pequeño', 'text'], ['texts.rastreo.t', 'Rastreo · título', 'text'], ['texts.rastreo.s', 'Rastreo · descripción', 'text', 'full'],
        ['texts.orderSent', 'Pedido enviado · título', 'text'], ['texts.orderRetry', 'Pedido · botón de respaldo', 'text'], ['texts.orderWa', 'Pedido enviado · explicación', 'text', 'full'],
        ['texts.dgWa', 'Cotizador · botón de WhatsApp', 'text'], ['texts.closedNote', 'Nota cuando está cerrado', 'text', 'full'], ['texts.trust', 'Cifras · calificación en Google (vacío = no se muestra)', 'text', 'full'],
        ['texts.shopAsk.t', 'Tienda sin productos · título', 'text'], ['texts.shopAsk.k', 'Tienda sin productos · campo del modelo', 'text'], ['texts.shopAsk.s', 'Tienda sin productos · texto', 'text', 'full'],
        ['texts.shopAskMsg', 'Tienda sin productos · mensaje con modelo ({categoria}, {modelo})', 'text', 'full'], ['texts.shopAskMsgNoModel', 'Tienda sin productos · mensaje sin modelo ({categoria})', 'text', 'full'],
        ['texts.newsEmpty.t', 'Novedades vacías · título', 'text'], ['texts.newsEmpty.s', 'Novedades vacías · texto', 'text', 'full']].map(F).join('')
        + STG.map((k, i) => `<div class="f full grp"><b>Etapa ${i + 1}</b></div>` + [[`taller.stages.${k}`, 'Nombre de la etapa', 'text'], [`taller.stageSub.${k}`, 'Lo que lee el cliente', 'text']].map(F).join('')).join(''), 'Las etapas son las del tablero del Taller y las ve el cliente en su rastreo.')}
      ${panel('Llamado final', [['cta.title', 'Título de la franja final', 'text', 'full'], ['cta.btn', 'Botón de la franja final (abre WhatsApp de reparaciones)', 'text']].map(F).join(''))}
      ${panel('Pie de página y Google', [['footer.slogan', 'Eslogan del pie de página', 'text', 'full'], ['footer.privacy', 'Aviso de privacidad', 'textarea', 'full', 'Se abre desde el pie de página. Si lo dejas vacío no se muestra. {nombre} y {direccion} se llenan solos. Revisa que el texto diga lo que de verdad hace tu negocio.'], ['seo.title', 'Título en Google y pestaña del navegador', 'text', 'full'], ['seo.description', 'Descripción en Google', 'textarea', 'full']].map(F).join('') + '<div class="f full"><button type="button" class="ab soft sm" data-a="adm-priv-ej">Escribir aviso de privacidad de ejemplo</button></div>')}
      <div class="panel"><h3>Secciones del inicio</h3><div style="padding:6px 14px 14px;display:grid;gap:8px">${Object.keys(secs).map((k) => `<label class="sw"><span>${secs[k]}</span><input type="checkbox" data-sec="${k}" ${s.sections[k] ? 'checked' : ''}><i></i></label>`).join('')}</div></div>
      <div class="toolbar" style="padding:4px 0 90px"><button class="ab danger" data-a="adm-look-reset">Restablecer apariencia y textos originales</button></div>
      <div class="savebar" id="savebar"><span id="savebar-t">Sin cambios por guardar</span><span class="grow"></span><button class="ab soft" data-a="adm-vista-look">Vista previa</button><button class="ab solid" data-a="adm-save-look">Guardar cambios</button></div></div>`;
  }

  // Reiniciar: deja la página limpia para que el dueño cargue lo suyo (evita confundir datos de ejemplo con reales)
  const RESET = [
    ['pedidos', 'Pedidos y ventas', 'Se borran todos (también las ventas de mostrador). Los pedidos vuelven a empezar en #0001.', false],
    ['products', 'Productos de la tienda', 'Se borran todos, con su existencia (stock).', false],
    ['posts', 'Publicaciones (Novedades)', 'Se borran todas.', false],
    ['plans', 'Reparaciones y precios', 'Se borran todas.', false],
    ['trainers', 'Técnicos', 'Se borran todas las personas del equipo.', false],
    ['facilities', 'Taller', 'Se borran todas las áreas y sus galerías.', false],
    ['stats', 'Estadísticas de visitas', 'Se borran todas las cifras de visitas y clics.', false],
    ['apariencia', 'Apariencia y textos', 'Logo, colores, fotos de portada y textos vuelven a los originales. No toca contacto, horarios ni las fotos del local.', false]
  ];
  function vReiniciar() {
    const n = (k) => k === 'pedidos' ? D().orders.length + D().sales.length : k === 'apariencia' ? null : (D()[k] || []).length;
    const ok = A.backupOk && Date.now() - A.backupOk < 30 * 60 * 1000;
    return head('Reiniciar la página', 'Borra lo que elijas para empezar en limpio. Lo que no marques se queda como está.', `<a class="ab soft" href="#/admin/ajustes">${ic('chevL')} Volver</a>`) + `
      <div class="panel"><h3>Paso 1 · Descarga un respaldo</h3><p class="hint">Es una copia de todo lo actual (productos, pedidos, ventas, textos). Con ella puedes deshacer el reinicio. Guárdala en un lugar seguro: incluye nombres y notas de tus clientes.</p>
      <div class="toolbar" style="padding:4px 14px 14px"><button class="ab ${ok ? 'soft' : 'solid'}" data-a="adm-backup">${ok ? ic('check') + ' Respaldo descargado · descargar otro' : 'Descargar respaldo'}</button></div></div>
      <div class="panel ${ok ? '' : 'off'}" id="rst"><h3>Paso 2 · Elige qué borrar</h3>${ok ? '' : '<p class="hint">Primero descarga el respaldo (paso 1).</p>'}<div class="frm" style="padding-top:0">
      ${RESET.map(([k, t, d, on]) => { const c = n(k); return `<div class="f full" style="grid-column:auto"><label class="sw"><span>${t}${c != null ? ` <small class="muted">(${c})</small>` : ''}<small style="display:block;font-weight:400;color:var(--muted)">${d}</small></span><input type="checkbox" data-rst="${k}" ${on ? 'checked' : ''} ${ok ? '' : 'disabled'}><i></i></label></div>`; }).join('')}
      <div class="f full"><label for="rst-ok">Para confirmar escribe <b>REINICIAR</b></label><input id="rst-ok" autocomplete="off" autocapitalize="characters" placeholder="REINICIAR" ${ok ? '' : 'disabled'}></div>
      <div class="f full toolbar"><button class="ab danger" data-a="adm-reset" ${ok ? '' : 'disabled'}>Reiniciar ahora</button></div></div></div>
      <div class="panel ${ok ? '' : 'off'}"><h3>Restaurar un respaldo</h3><p class="hint">Si reiniciaste o quitaste algo por error, sube aquí el respaldo que descargaste (se llama <b>respaldo-orange</b> con la fecha). La página vuelve a quedar como estaba en ese momento. ${ok ? '' : 'Antes descarga un respaldo de lo actual (paso 1).'}</p>
      <div class="toolbar" style="padding:4px 14px 14px"><label class="ab soft upl ${ok ? '' : 'off'}">${ic('plus')} Elegir respaldo<input type="file" accept="application/json,.json,text/plain" data-a-restore hidden ${ok ? '' : 'disabled'}></label></div></div>`;
  }
  // Respaldo COMPLETO generado por el servidor (todos los pedidos y ventas, sin límites).
  async function downloadBackup() {
    const d = await DB.api('/api/admin', { action: 'backup' });
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'respaldo-orange-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 120000);
    return d;
  }
  function vAjustes() {
    const s = D().settings;
    return head('Ajustes', 'Datos de contacto que usa toda la página.', `<button class="ab solid" data-a="adm-save-set">Guardar</button>`) + `<div class="panel" id="set"><div class="frm">
      ${[['wa', 'WhatsApp de fundas y accesorios (con lada, sin +; ej. 529991234567)', 'text', 'full'], ['waRepair', 'WhatsApp de cotizaciones y reparaciones (vacío = el mismo)', 'text', 'full'], ['waOnly', 'Aviso de atención (ej. «Solo atendemos por WhatsApp»)', 'text', 'full'], ['payments', 'Formas de pago', 'text', 'full'], ['address', 'Dirección', 'text', 'full'], ['addressRef', 'Referencias para llegar', 'text', 'full'], ['city', 'Ciudad (se muestra en el mapa)', 'text'], ['coords', 'Coordenadas del mapa (latitud,longitud)', 'text'], ['mapsUrl', 'Enlace de Google Maps', 'text', 'full'], ['facebook', 'Facebook', 'text'], ['instagram', 'Instagram', 'text'], ['email', 'Correo', 'text']].map((f) => field(f, s[f[0]])).join('')}
      <div class="f full"><label>Horarios (deja una fila vacía para quitarla; usa la última para agregar)</label>${s.hours.concat([{ d: '', h: '' }]).map((h, i) => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px"><input data-hd="${i}" value="${esc(h.d)}" placeholder="Días (ej. Sábado)" aria-label="Días"><input data-hh="${i}" value="${esc(h.h)}" placeholder="Horario (ej. 8:00 – 14:00)" aria-label="Horario"></div>`).join('')}</div>
      ${field(['hoursPending', 'Mostrar etiqueta «ejemplo» en horarios', 'switch'], s.hoursPending)}
      <div class="f full grp"><b>Reiniciar la página</b></div>
      <div class="f full"><a class="rowi" href="#/admin/reiniciar"><div class="t"><b>Reiniciar la página</b><span>Borrar pedidos, productos u otros datos para empezar en limpio. Con respaldo para deshacer.</span></div><span class="chev">${ic('chevR')}</span></a></div>
      <div class="f full"><label>Categorías de la tienda (una por línea)</label><textarea id="cats">${esc(D().categories.join('\n'))}</textarea></div></div></div>`;
  }

  /* ---------- render ---------- */
  const loading = (msg) => `<div class="login"><div class="box" style="text-align:center"><p style="color:var(--muted)">${msg || 'Cargando…'}</p></div></div>`;
  A.render = async function (app, h) {
    const parts = h.split('/'); const sec = parts[2] || 'resumen', id = parts[3];
    if (A.authed === undefined) {
      app.innerHTML = loading();
      try { A.authed = (await DB.api('/api/auth')).admin; } catch (e) { A.authed = false; }
      if (location.hash !== h) return;
    }
    if (!A.authed) {
      app.innerHTML = `<div class="login"><div class="box"><div class="logo" style="margin-bottom:18px">${TF.logoHtml('ADMIN')}</div>
        <p style="color:var(--muted);margin-bottom:14px">Panel de administración de ${esc(D().settings.name)}.</p>
        <form data-a="noop"><input id="pin" type="password" autocomplete="current-password" placeholder="Contraseña" style="margin-bottom:12px"><button class="ab solid" style="width:100%;justify-content:center" data-a="adm-login">Entrar</button></form>
        <p style="margin-top:14px"><a href="#/" class="y">← Volver al sitio</a></p></div></div>`;
      const fm = app.querySelector('.login form'); if (fm) fm.addEventListener('submit', (e) => e.preventDefault());
      const p = $('#pin'); if (p) { p.focus(); p.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); A.click(null, 'adm-login'); } }); }
      return;
    }
    if (!DB.admin) {
      app.innerHTML = loading('Cargando panel…');
      try { await DB.loadAdmin(); } catch (e) {
        if (e.status === 401) { A.authed = false; return A.render(app, h); }
        app.innerHTML = loading(esc(e.message) + ` <br><br><button class="ab solid" data-a="adm-refresh">Reintentar</button>`); return;
      }
      if (location.hash !== h) return;
      TF.applyTheme();
    }
    if (!(sec === 'productos' || sec === 'planes' || sec === 'publicaciones' || sec === 'instalaciones' || sec === 'entrenadores') || id !== 'nuevo') A.draft = null;
    let body;
    if (sec === 'resumen') body = vResumen(); else if (sec === 'pedidos') body = vPedidos(id); else if (sec === 'taller') body = vTaller(id); else if (sec === 'ventas') body = vVentas();
    else if (COLS[sec]) body = vCol(sec, id); else if (sec === 'lugar') body = vLugar(); else if (sec === 'apariencia') body = vApariencia(); else if (sec === 'reiniciar') body = vReiniciar(); else if (sec === 'estadisticas') body = vEstadisticas(); else body = vAjustes();
    const active = COLS[sec] && (sec === 'instalaciones' || sec === 'entrenadores') ? 'lugar' : sec;
    const nuevos = D().orders.filter((o) => o.status === 'nuevo' && !o.demo).length;
    app.innerHTML = `<datalist id="assets">${ASSETS.map((a) => `<option value="${a}">`).join('')}</datalist><div class="adm"><aside class="adm-side"><div class="logo">${TF.logoHtml('PANEL')}</div>
      ${NAV.map((n) => `<a href="#/admin/${n[0]}" class="${active === n[0] ? 'on' : ''}">${ic(n[2])} ${n[1]}${n[0] === 'pedidos' && nuevos ? ` <span class="st nuevo" style="margin-left:auto">${nuevos}</span>` : ''}${n[0] === 'taller' && nuevosTaller() ? ` <span class="st nuevo" style="margin-left:auto">${nuevosTaller()}</span>` : ''}</a>`).join('')}
      <span class="sp"></span><a href="#/">${ic('home')} Ver sitio</a><a href="#/admin" data-a="adm-logout">${ic('out')} Salir</a></aside><main class="adm-main">${body}</main></div>`;
    const tq = $('#tl-q'); if (tq) tq.addEventListener('input', () => { A.tq = tq.value; A.tn = 50; const l = $('#tl-list'); if (l) l.innerHTML = tlList(); });
    const q = $('#adm-q'); if (q) q.addEventListener('input', () => { A.q = q.value; const pos = q.selectionStart; A.render(app, h).then(() => { const n = $('#adm-q'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }); });
    A.dirty = false; descartarSubidas();
    if (!A.keepScroll) window.scrollTo(0, 0);
    A.keepScroll = false;
  };

  const themeFromForm = () => { const t = {}; $$('[data-theme]').forEach((i) => (t[i.dataset.theme] = i.value)); return t; };

  A.click = async function (el, a, e) {
    if (e && el && el.closest('form') && a !== 'noop') e.preventDefault();
    switch (a) {
      case 'adm-login': {
        const pw = $('#pin').value;
        if (!pw) { TF.toast('Escribe la contraseña'); return; }
        try { await DB.api('/api/auth', { action: 'login', password: pw }); } catch (err) { TF.toast(err.message); $('#pin').select(); return; }
        A.authed = true; DB.admin = false;
        try { localStorage.setItem('tf_nocount', '1'); } catch (e) {}   // tus visitas en este navegador no cuentan en Estadísticas
        if (location.hash === '#/admin/resumen') redo(); else location.hash = '#/admin/resumen';
        break;
      }
      case 'adm-logout':
        if (e) e.preventDefault();
        try { await DB.api('/api/auth', { action: 'logout' }); } catch (err) {}
        A.authed = false; A.dirty = false; location.hash = '#/';
        break;
      case 'adm-refresh': if (A.uploading) { TF.toast('Espera a que termine de subir el archivo'); break; } if (A.dirty && !confirm('Hay cambios sin guardar. ¿Actualizar y perderlos?')) break; DB.admin = false; redo(); break;
      case 'adm-save': {
        if (A.uploading) { TF.toast('Espera a que termine de subir la foto'); return; }
        const f = $('#form'), c = COLS[f.dataset.col], list = D()[c.key];
        const draft = readForm(f, {});
        const label = draft.name != null ? draft.name : draft.title;
        if (label != null && !String(label).trim()) { TF.toast('El nombre/título no puede quedar vacío'); return; }
        const cur = list.find((x) => x.id === f.dataset.id) || (A.draft && A.draft.o.id === f.dataset.id ? A.draft.o : c.blank());
        const item = Object.assign(clone(cur), draft, { id: f.dataset.id });
        // si no se cambió el stock, el servidor conserva el actual (pudo bajar por una entrega en otro dispositivo)
        const stockEdited = c.key === 'products' && Number(draft.stock) !== Number(cur.stock);
        if (stockEdited) item.stockPending = false;
        delete item.demo; // lo que el dueño edita ya es suyo
        const r = await call({ action: 'save', col: c.key, item, stockEdited }, 'Guardado'); if (!r) return;
        const i = list.findIndex((x) => x.id === r.item.id);
        if (i >= 0) list[i] = r.item; else list.unshift(r.item);
        try { localStorage.removeItem('tf_vista'); } catch (e) {}
        A.draft = null; A.dirty = false; location.hash = listHref(f.dataset.col);
        break;
      }
      case 'adm-del': {
        const f = $('#form'), c = COLS[f.dataset.col];
        if (!confirm(`¿Eliminar este ${c.one}? No se puede deshacer.`)) return;
        if (!(await call({ action: 'delete', col: c.key, id: f.dataset.id }, 'Eliminado'))) return;
        D()[c.key] = D()[c.key].filter((x) => x.id !== f.dataset.id);
        A.dirty = false; location.hash = listHref(f.dataset.col);
        break;
      }
      case 'adm-status': {
        const o = D().orders.find((x) => x.id === el.dataset.id), s = el.dataset.s;
        if (!o || o.status === s) return;
        if (s === 'entregado' && !o.stockDone) {
          const short = o.items.filter((i) => { const p = D().products.find((x) => x.id === i.id); return p && p.stock < i.q; });
          if (short.length && !confirm(`No hay stock suficiente de: ${short.map((i) => i.name).join(', ')}. ¿Marcar como entregado de todos modos?`)) return;
        } else if (o.status === 'entregado' && o.stockDone) {
          if (!confirm('Este pedido ya se entregó. Si cambias el estado, se devuelve el stock y se quita la venta. ¿Continuar?')) return;
        }
        A.statsClear(); if (!(await call({ action: 'status', id: o.id, status: s }, 'Pedido ' + s))) return;
        // el servidor ajustó stock y pedido: se recarga todo para mostrar lo real
        DB.admin = false; A.keepScroll = true; redo();
        break;
      }
      case 'adm-tf': A.tf = el.dataset.v; A.tn = 50; A.keepScroll = true; redo(); break;
      case 'adm-tl-more': A.tn = (A.tn || 50) + 50; $('#tl-list').innerHTML = tlList(); break;
      case 'adm-copy': { const v = el.dataset.v; try { await navigator.clipboard.writeText(v); TF.toast('Enlace copiado'); } catch (err) { prompt('Copia el enlace:', v); } break; }
      case 'adm-rep-stage': {
        const r = reps().find((x) => x.id === el.dataset.id), st = el.dataset.s; if (!r || r.status === st) return;
        if (st === 'cancelado' && !confirm('¿Cancelar este folio? El cliente ya no podrá rastrearlo.')) return;
        const gap = STG.indexOf(r.status) < 0 ? 0 : STG.indexOf(st) - STG.indexOf(r.status);
        const nPh = (r.photos || []).length;
        if (st === 'entregado' && !confirm(`¿Marcar ${r.folio} como entregado al cliente?${nPh ? `\n\nSe borrarán ${nPh === 1 ? 'la foto' : `las ${nPh} fotos`} que mandó el cliente. Descárgala${nPh === 1 ? '' : 's'} antes si la${nPh === 1 ? '' : 's'} necesitas.` : ''}`)) return;
        if (st !== 'entregado' && gap > 1 && !confirm(`¿Pasar ${r.folio} directo a «${stLbl(st)}»? Se saltan ${gap - 1} etapa(s).`)) return;
        const note = ($('#rep-note') || {}).value || '';
        const res = await call({ action: 'repairStage', id: r.id, status: st, note }, `${r.folio}: ${stLbl(st)}`); if (!res || !res.repair) return;
        Object.assign(r, res.repair); A.keepScroll = true; redo();
        break;
      }
      case 'adm-rep-save': {
        const f = $('#rep'), v = (k) => ($('#r-' + k) || {}).value || '';
        const loc = fromLocalInput;
        const body = { id: f.dataset.id || undefined, customer: v('customer').trim(), phone: v('phone').replace(/\D/g, ''), issue: v('issue'), device: { type: v('type'), brand: v('brand'), model: v('model') },
          finalDiag: v('final'), quote: v('quote'), quoteNote: v('qnote'), appt: loc(v('appt')), eta: loc(v('eta')), apptOk: !!($('#r-apptok') || {}).checked, notes: v('notes') };
        if (!body.customer) { TF.toast('Escribe el nombre del cliente'); return; }
        if (!/^\d{10}$/.test(body.phone.replace(/^52(?=\d{10}$)/, ''))) { TF.toast('WhatsApp del cliente a 10 dígitos'); return; }
        const res = await call({ action: 'repairSave', repair: body }, body.id ? 'Guardado' : 'Folio creado'); if (!res || !res.repair) return;
        const list = D().repairs, i = list.findIndex((x) => x.id === res.repair.id);
        if (i >= 0) list[i] = res.repair; else list.unshift(res.repair);
        A.dirty = false; if (body.id) { A.keepScroll = true; redo(); } else location.hash = '#/admin/taller/' + res.repair.id;
        break;
      }
      case 'adm-rep-del': {
        if (!confirm('¿Eliminar este folio por completo? No se puede deshacer.')) return;
        if (!(await call({ action: 'repairDel', id: el.dataset.id }, 'Folio eliminado'))) return;
        D().repairs = reps().filter((x) => x.id !== el.dataset.id); A.dirty = false; location.hash = '#/admin/taller';
        break;
      }
      case 'adm-nt-retry': A.notify = null; A.notifyErr = false; redo(); break;
      case 'adm-nt-add': A.notify = ntRead().map((x, i) => Object.assign({}, A.notify[i] || {}, x, { hasKey: (A.notify[i] || {}).hasKey, keyEnd: (A.notify[i] || {}).keyEnd })).concat([{ name: '', phone: '52', on: true }]); A.keepScroll = true; redo(); break;
      case 'adm-nt-del': A.notify = ntRead().map((x, i) => Object.assign({}, A.notify[i] || {}, x)).filter((_, i) => i !== +el.dataset.i); A.keepScroll = true; redo(); break;
      case 'adm-nt-save': {
        const res = await call({ action: 'notifySave', list: ntRead() }, 'Avisos guardados'); if (!res) return;
        A.notify = res.list; A.dirty = false; A.keepScroll = true; redo(); break;
      }
      case 'adm-nt-test': {
        const res = await call({ action: 'notifyTest' }); if (!res) return;
        const l = res.results || [];
        TF.toast(!l.length ? 'Primero guarda al menos un número activo' : l.map((x) => `${x.name}: ${x.ok ? 'enviado' : 'no llegó (revisa número y clave)'}`).join(' · '));
        break;
      }
      case 'adm-sale-del': {
        if (!confirm('¿Eliminar esta venta de mostrador?')) return;
        if (!(await call({ action: 'saleDel', id: el.dataset.id }, 'Venta eliminada'))) return;
        D().sales = D().sales.filter((x) => x.id !== el.dataset.id); redo();
        break;
      }
      case 'adm-sale-add': {
        const c = $('#qs-c').value.trim(), m = Number($('#qs-a').value);
        if (!c || !(m > 0) || !Number.isFinite(m)) { TF.toast('Escribe concepto y monto'); return; }
        const r = await call({ action: 'saleAdd', concept: c, amount: m, method: $('#qs-m').value }, 'Venta registrada'); if (!r) return;
        D().sales.unshift(r.sale); redo();
        break;
      }
      case 'adm-csv': {
        const rows = [['fecha', 'concepto', 'pago', 'monto']].concat(sales().map((x) => [localDay(x.date), x.concept, x.method, x.amount]));
        // celdas que empiezan con = + - @ se neutralizan para que Excel no las ejecute como fórmula
        const cell = (v) => { let t = String(v); if (/^[=+\-@]/.test(t) && typeof v !== 'number') t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
        const csv = rows.map((r) => r.map(cell).join(',')).join('\n');
        const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
        const l = document.createElement('a'); l.href = url; l.download = 'ventas-orange.csv'; document.body.appendChild(l); l.click(); l.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000); break;
      }
      case 'adm-clear-img': setPick(el.dataset.k, ''); markDirty(); break;
      case 'adm-clear-vid': { const pv = ($(`[data-f="${el.dataset.k}"]`) || {}).value || ''; if (/\.public\.blob\.vercel-storage\.com\//.test(pv)) (A.oldVids = A.oldVids || []).push(pv); setVid(el.dataset.k, ''); const b = $('#' + pid(el.dataset.k) + '-p'); if (b) b.hidden = true; markDirty(); break; }
      case 'adm-team-del': { const l = getTeam(), i = Number(el.dataset.i), p = l[i]; if (!p) break; l.splice(i, 1); setTeam(l, `#team-grid [data-a="adm-team-del"][data-i="${Math.min(i, l.length - 1)}"]`); [p.u, p.t].forEach((x) => { if (/\.public\.blob\.vercel-storage\.com\//.test(x || '')) (A.oldVids = A.oldVids || []).push(x); }); markDirty(); break; }
      case 'adm-team-left': { const l = getTeam(), i = Number(el.dataset.i); if (i < 1) break; [l[i - 1], l[i]] = [l[i], l[i - 1]]; setTeam(l, `#team-grid [data-a="adm-team-left"][data-i="${Math.max(1, i - 1)}"]`); markDirty(); break; }
      case 'adm-priv-ej': { const t = $('[data-f="footer.privacy"]'); if (!t) break; if (t.value.trim() && !confirm('¿Reemplazar el aviso actual por el de ejemplo?')) break; t.value = PRIV_EJ; t.focus(); markDirty(); TF.toast('Revisa el texto, ajústalo y pulsa «Guardar cambios»'); break; }
      case 'adm-stat-add': { const r = $('#stat-rows'); if (r.children.length >= 6) { TF.toast('Máximo 6 cifras (es lo que muestra la página)'); break; } r.insertAdjacentHTML('beforeend', statRow('', '')); r.lastElementChild.querySelector('input').focus(); markDirty(); break; }
      case 'adm-stat-del': el.closest('.statrow').remove(); markDirty(); break;
      case 'adm-gal-del': { const t = $('#gal-val'), l = t.value.split('\n').filter(Boolean); l.splice(Number(el.dataset.i), 1); setGal(l); markDirty(); break; }
      // vista previa: no toca los ajustes hasta «Guardar cambios»
      case 'adm-accent': $('[data-theme="accent"]').value = el.dataset.c; TF.applyTheme(themeFromForm()); $$('.colorrow button').forEach((b) => b.classList.toggle('on', b === el)); markDirty(); break;
      case 'adm-theme-default': { const t = window.TF_DEFAULTS.settings.theme; ['accent', 'bg', 'surface'].forEach((k) => ($(`[data-theme="${k}"]`).value = t[k])); TF.applyTheme(themeFromForm()); markDirty(); break; }
      case 'adm-vista-look': {
        if (A.uploading) { TF.toast('Espera a que termine de subir el archivo'); return; }
        const s = readForm($('#look'), clone(D().settings));
        $$('[data-sec]').forEach((i) => (s.sections[i.dataset.sec] = i.checked));
        abrirVista({ settings: s }, '#/');
        break;
      }
      case 'adm-vista-post': {
        if (A.uploading) { TF.toast('Espera a que termine de subir la foto'); return; }
        const f = $('#form'), list = D().posts, cur = list.find((x) => x.id === f.dataset.id) || (A.draft ? A.draft.o : {});
        const post = Object.assign(clone(cur), readForm(f, {}), { id: f.dataset.id });
        if (!String(post.title || '').trim()) { TF.toast('Escribe primero el título'); break; }
        abrirVista({ post }, '#/noticia/' + encodeURIComponent(post.id));
        break;
      }
      case 'adm-save-look': {
        if (A.uploading) { TF.toast('Espera a que termine de subir la foto'); return; }
        const bad = $$('.statrow').filter((r) => { const v = $('.s-v', r).value.trim(), t = $('.s-t', r).value.trim(); return (v || t) && (!v || !t || v.includes('|') || t.includes('|')); });
        if (bad.length) { TF.toast('Completa la cifra y su texto (sin el signo «|») o quita esa fila'); $('input', bad[0]).focus(); return; }
        const s = readForm($('#look'), clone(D().settings));
        if (!String(s.name || '').trim()) { TF.toast('El nombre de la tienda no puede quedar vacío'); return; }
        $$('[data-sec]').forEach((i) => (s.sections[i.dataset.sec] = i.checked));
        const r = await call({ action: 'settings', settings: s }, 'Apariencia guardada. Abre «Ver sitio» para revisarla.');
        if (!r) { TF.applyTheme(); return; }
        A.pendingBlobs = [];
        try { localStorage.removeItem('tf_vista'); } catch (e) {}
        D().settings = DB.normalize({ settings: r.settings }).settings; TF.applyTheme(); A.keepScroll = true;
        { const use = [r.settings.hero.video, r.settings.hero.videoMobile]; for (const u of (A.oldVids || [])) if (!use.includes(u)) call_quiet({ action: 'videoDel', url: u }); A.oldVids = []; }
        redo();
        break;
      }
      case 'adm-look-reset': {
        if (A.uploading) { TF.toast('Espera a que termine de subir el archivo'); break; }
        if (!confirm('Se restablecen logo, colores, fotos de portada y todos los textos a los originales. Contacto, horarios, productos y pedidos no cambian. ¿Continuar?')) return;
        const def = window.TF_DEFAULTS.settings, s = clone(D().settings);
        ['name', 'tagline', 'logo', 'theme', 'hero', 'steps', 'catArt', 'announce', 'texts', 'cta', 'footer', 'seo', 'sections', 'pageBg', 'art', 'artBg', 'bgs', 'marquee', 'stats', 'fx'].forEach((k) => (s[k] = clone(def[k])));
        const oldV = [D().settings.hero.video, D().settings.hero.videoMobile].filter(Boolean).concat(A.oldVids || []);
        const r = await call({ action: 'settings', settings: s }, 'Apariencia restablecida'); if (!r) return;
        oldV.forEach((u) => call_quiet({ action: 'videoDel', url: u })); A.oldVids = [];
        D().settings = DB.normalize({ settings: r.settings }).settings; TF.applyTheme(); redo();
        break;
      }
      case 'adm-st-days': A.statsDays = Number(el.dataset.d) || 7; A.keepScroll = true; redo(); break;
      case 'adm-st-retry': A.statsErr = {}; redo(); break;
      case 'adm-backup': try { el.disabled = true; await downloadBackup(); A.backupOk = Date.now(); TF.toast('Respaldo descargado. Revisa tu carpeta de Descargas.'); A.keepScroll = true; redo(); } catch (e) { TF.toast('No se pudo descargar el respaldo: ' + e.message); el.disabled = false; } break;
      case 'adm-demo-clear': {
        const dO = D().orders.filter((o) => o.demo).length, dI = ['products', 'posts', 'plans', 'trainers', 'facilities'].reduce((a, k) => a + D()[k].filter((x) => x.demo).length, 0);
        if (!confirm(`Se quitarán ${pl(dO, 'pedido de prueba', 'pedidos de prueba')}${dI ? ' y ' + pl(dI, 'elemento marcado como ejemplo', 'elementos marcados como ejemplo') : ''}. Si alguno estaba entregado, sus existencias se devuelven. ¿Continuar?`)) break;
        A.statsClear(); const r = await call({ action: 'demoClear' }, 'Ejemplos quitados'); if (!r) break;
        DB.data = DB.normalize(r); redo();
        break;
      }
      case 'adm-order-del': {
        const o = D().orders.find((x) => x.id === el.dataset.id); if (!o) break;
        if (!confirm(`¿Eliminar el pedido #${o.num} de ${o.customer}?${o.status === 'entregado' && !o.demo ? `\n\nEstá entregado: su venta de ${money(o.total)} se quitará de Ventas y sus existencias se devolverán.` : ''}\n\nNo se puede deshacer.`)) break;
        A.statsClear(); const r = await call({ action: 'orderDel', id: o.id }, 'Pedido eliminado'); if (!r) break;
        DB.data = DB.normalize(r); A.dirty = false; location.hash = '#/admin/pedidos';
        break;
      }
      case 'adm-reset': {
        if (A.uploading) { TF.toast('Espera a que termine de subir el archivo'); break; }
        const parts = $$('[data-rst]').filter((i) => i.checked).map((i) => i.dataset.rst);
        if (!parts.length) { TF.toast('Elige al menos una opción'); break; }
        if (($('#rst-ok').value || '').trim().toUpperCase() !== 'REINICIAR') { TF.toast('Escribe REINICIAR para confirmar'); $('#rst-ok').focus(); break; }
        if (!(A.backupOk && Date.now() - A.backupOk < 30 * 60 * 1000)) { TF.toast('Primero descarga el respaldo (paso 1)'); A.keepScroll = true; redo(); break; }
        const names = RESET.filter((r) => parts.includes(r[0])).map((r) => '• ' + r[1]).join('\n');
        if (!confirm('Se borrará:\n' + names + '\n\nPara deshacerlo necesitarás el respaldo que descargaste. ¿Continuar?')) break;
        el.disabled = true;
        A.statsClear(); const r = await call({ action: 'reset', parts, confirm: 'REINICIAR' }, 'Listo: la página quedó reiniciada'); el.disabled = false;
        if (!r) break;
        DB.data = DB.normalize(r); TF.applyTheme(); location.hash = '#/admin/resumen';
        break;
      }
      case 'adm-save-set': {
        const s = clone(D().settings);
        const cats = $('#cats').value.split('\n').map((x) => x.trim()).filter(Boolean).filter((x, i, arr) => arr.indexOf(x) === i);
        const used = [...new Set(D().products.map((p) => p.cat))].filter((c) => !cats.includes(c));
        if (!cats.length) { TF.toast('Debe haber al menos una categoría'); return; }
        if (used.length) { TF.toast(`La categoría «${used[0]}» tiene productos. Cámbialos de categoría antes de quitarla.`); return; }
        const wa = $('[data-f="wa"]').value.replace(/\D/g, '');
        if (wa.length < 12 || wa.length > 13) { TF.toast('WhatsApp: escribe lada de país + 10 dígitos (ej. 529991234567)'); return; }
        const links = {};
        for (const k of ['facebook', 'instagram', 'mapsUrl']) {
          let v = $(`[data-f="${k}"]`).value.trim();
          if (v && !/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
          if (v && !TF.safeUrl(v)) { TF.toast(`Enlace no válido en ${k}`); return; }
          links[k] = v;
        }
        readForm($('#set'), s); s.wa = wa; Object.assign(s, links);
        s.hours = $$('[data-hd]').map((i) => ({ d: i.value.trim(), h: ($(`[data-hh="${i.dataset.hd}"]`).value || '').trim() })).filter((x) => x.d || x.h);
        s.categories = cats;
        const r = await call({ action: 'settings', settings: s }, 'Ajustes guardados'); if (!r) return;
        D().settings = DB.normalize({ settings: r.settings }).settings; D().categories = D().settings.categories; redo();
        break;
      }
    }
  };

  A.change = async function (e) {
    const t = e.target, d = t.dataset || {};
    if (d.repSt) { // etapa desde la lista del taller: adelante o atrás
      const r = reps().find((x) => x.id === d.repSt); if (!r) return;
      if (t.value === 'cancelado' && !confirm('¿Cancelar este folio? El cliente ya no podrá rastrearlo.')) { t.value = r.status; return; }
      // entregado desde la lista: mismo aviso que en el folio si hay fotos del cliente (se borran)
      const nPh = (r.photos || []).length;
      if (t.value === 'entregado' && nPh && !confirm(`¿Marcar ${r.folio} como entregado?\n\nSe borrarán ${nPh === 1 ? 'la foto' : `las ${nPh} fotos`} que mandó el cliente. Descárgala${nPh === 1 ? '' : 's'} antes si la${nPh === 1 ? '' : 's'} necesitas.`)) { t.value = r.status; return; }
      const res = await call({ action: 'repairStage', id: r.id, status: t.value, note: '' }, `${r.folio}: ${stLbl(t.value)}`);
      if (!res || !res.repair) { t.value = r.status; return; }
      Object.assign(r, res.repair); A.keepScroll = true; await redo(); const sel = $(`[data-rep-st="${r.id}"]`); if (sel) sel.focus({ preventScroll: true }); return;
    }
    // equipos de una reparación: los interruptores llenan el campo oculto (sin ninguno = aparece en los tres)
    if (d.dev) { const v = $('#dev-val'); if (v) { v.value = JSON.stringify($$('[data-dev]').filter((x) => x.checked).map((x) => x.dataset.dev)); markDirty(); } return; }
    if (d.aFile) {
      const k = d.aFile, f = t.files[0]; if (!f) return;
      t.value = '';
      if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { TF.toast('Elige una foto JPG, PNG o WebP'); return; }
      const keepAlpha = /^logo$|^art\.|^hero\.image$|^hero\.floats\./.test(k);   // logo, figuras de sección, mascota y productos flotantes de la portada conservan la transparencia
      const prev = ($(`[data-f="${k}"]`) || {}).value || '';
      A.uploading = (A.uploading || 0) + 1; TF.toast('Subiendo foto…');
      try {
        const data = await compress(f, keepAlpha ? (k === 'logo' ? 800 : 1400) : k === 'wide' ? 2400 : /hero|bg|cover|pageBg|artBg/i.test(k) ? 1600 : 1200, keepAlpha && f.type !== 'image/jpeg');
        setPick(k, data);                                   // vista previa inmediata
        const r = await DB.api('/api/admin', { action: 'upload', dataUrl: data });
        setPick(k, r.url); markDirty();
        TF.toast('Foto lista. Recuerda guardar.');
      } catch (err) {
        TF.toast(err.message || 'No se pudo subir la foto'); setPick(k, prev);
        if (err.status === 401) { A.authed = false; redo(); }
      } finally { A.uploading--; }
    } else if (d.aGal !== undefined) {
      const files = [...t.files]; t.value = ''; if (!files.length) return;
      if (!$('#gal-val')) return;
      const cur = () => ($('#gal-val') ? $('#gal-val').value.split('\n').filter(Boolean) : []);
      A.uploading = (A.uploading || 0) + 1;
      try {
        for (const f of files) {
          if (cur().length >= 12) { TF.toast('Máximo 12 fotos por área'); break; }
          if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { TF.toast('«' + f.name + '» no es JPG, PNG o WebP'); continue; }
          TF.toast('Subiendo ' + (files.indexOf(f) + 1) + ' de ' + files.length + '…');
          const r = await DB.api('/api/admin', { action: 'upload', dataUrl: await compress(f, 1600, false) });
          setGal(cur().concat(r.url)); markDirty();
        }
        TF.toast('Fotos listas. Recuerda guardar.');
      } catch (err) {
        TF.toast(err.message || 'No se pudo subir la foto'); if (err.status === 401) { A.authed = false; redo(); }
      } finally { A.uploading--; }
    } else if (d.aNocount !== undefined) {
      try { if (t.checked) localStorage.setItem('tf_nocount', '1'); else localStorage.removeItem('tf_nocount'); } catch (e) {}
      TF.toast(t.checked ? 'Tus visitas en este dispositivo no se cuentan' : 'Tus visitas en este dispositivo sí se cuentan');
    } else if (d.aTeam !== undefined) {
      const files = [...t.files]; t.value = ''; if (files.length) uploadTeam(files);
    } else if (d.aRestore !== undefined) {
      const f = t.files[0]; t.value = ''; if (!f) return;
      if (A.uploading) { TF.toast('Espera a que termine de subir el archivo'); return; }
      let data; try { data = JSON.parse(await f.text()); } catch (err) { TF.toast('Ese archivo no es un respaldo válido'); return; }
      if (!data || !data.settings || !Array.isArray(data.products)) { TF.toast('Ese archivo no es un respaldo de este panel'); return; }
      const when = data.fecha ? new Date(data.fecha).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : 'fecha desconocida';
      if (!(A.backupOk && Date.now() - A.backupOk < 30 * 60 * 1000)) { TF.toast('Primero descarga un respaldo de lo actual (paso 1)'); return; }
      if (!confirm(`¿Restaurar el respaldo del ${when}?\n\n${data.products.length} productos · ${(data.orders || []).length} pedidos · ${(data.sales || []).length} ventas · ${(data.posts || []).length} publicaciones\n\nTodo lo actual se reemplaza por lo del respaldo. Si alguna foto se borró después de esa fecha, ya no se podrá recuperar.`)) return;
      A.statsClear(); const r = await call({ action: 'restore', data }, 'Respaldo restaurado'); if (!r) return;
      DB.data = DB.normalize(r); TF.applyTheme(); location.hash = '#/admin/resumen';
    } else if (d.aDemo) {
      const r = await call({ action: 'orderDemo', id: d.aDemo, demo: t.checked }, t.checked ? 'Marcado como prueba' : 'Ya no es prueba');
      if (r) { DB.data = DB.normalize(r); A.keepScroll = true; redo(); } else t.checked = !t.checked;
    } else if (d.aVideo) {
      const f = t.files[0]; t.value = ''; if (f) uploadVideo(d.aVideo, f);
    } else if (d.theme) { TF.applyTheme(themeFromForm()); if (d.theme === 'accent') $$('.colorrow button').forEach((b) => b.classList.remove('on')); }
    else if (d.f === 'link') { const c = $('#lnk-cat'); if (c) c.hidden = t.value !== 'tienda'; }
  };

  // el aviso «cambios sin guardar» se activa al escribir o elegir algo en un formulario del panel
  ['input', 'change'].forEach((ev) => document.addEventListener(ev, (e) => { if (e.target.closest && e.target.closest('#look, #form, #set') && !e.target.matches('[data-a-file],[data-a-gal],[data-a-video],[data-a-demo],[data-a-restore],[data-a-team],[data-a-nocount]')) markDirty(); }));
  // botón «atrás» del celular o cambio de dirección: mismo aviso que los enlaces del panel
  let lastHash = location.hash, reverting = false;
  TF.leaveGuard = () => {
    if (reverting) { reverting = false; lastHash = location.hash; return false; }
    const from = lastHash;
    if (from.startsWith('#/admin') && location.hash !== from && (A.uploading || (A.dirty && !confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')))) {
      if (A.uploading) TF.toast('Espera a que termine de subir el archivo');
      reverting = true; location.hash = from; return false;
    }
    if (location.hash !== from) A.dirty = false;
    lastHash = location.hash; return true;
  };
  window.addEventListener('beforeunload', (e) => { if (A.dirty && location.hash.startsWith('#/admin')) { e.preventDefault(); e.returnValue = ''; } });
  // salir a otra pantalla del panel con cambios sin guardar pide confirmación
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#/"]');
    if (!a || !location.hash.startsWith('#/admin') || a.getAttribute('href') === location.hash) return;
    if (A.uploading) { e.preventDefault(); e.stopImmediatePropagation(); TF.toast('Espera a que termine de subir el archivo'); return; }
    if (A.dirty && !confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')) { e.preventDefault(); e.stopImmediatePropagation(); }
    else A.dirty = false;
  }, true);
})();
