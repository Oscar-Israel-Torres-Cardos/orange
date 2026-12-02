/* Orange · Taller de celulares — sitio público (vanilla JS + router por hash). Base: Titanes Fitness.
   Todo texto, color, imagen y logo sale de settings (editable en el panel); los pedidos se registran en el servidor.
   Colecciones: plans = reparaciones · products = tienda · posts = novedades · facilities = taller · trainers = técnicos. */
(function () {
  const DB = window.TF_DB;
  const TF = (window.TF = { DB, cat: 'Todos', cart: [], timers: [], dg: { dev: 'Celular', id: null, model: '' } });

  /* ---------- utilidades ---------- */
  const P = {
    phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2',
    tablet: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM11 17h2',
    laptop: 'M4 5h16v10H4zM2 19h20M9 19l.5-1h5l.5 1',
    buds: 'M7 4a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3 3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM8 13v7M17 4a3 3 0 0 0-3 3v3a3 3 0 0 0 3 3 3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zM16 13v7',
    plug: 'M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5',
    case: 'M8 2h8a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zM8 5h4v4H8z',
    wrench: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z', // llave de Lucide
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
    truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    headset: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1zM17 19c0 1.5-2 2-4 2',
    spark: 'M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z',
    cart: 'M3 4h2l2.4 11h10.2L20 7H6M9 20.5h.01M17 20.5h.01',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3',
    check: 'M20 6L9 17l-5-5',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
    bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
    pin: 'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    x: 'M6 6l12 12M18 6L6 18', menu: 'M4 7h16M4 12h16M4 17h16',
    chevL: 'M15 6l-6 6 6 6', chevR: 'M9 6l6 6-6 6', plus: 'M12 5v14M5 12h14',
    info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
    home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
    tag: 'M3 12V3h9l9 9-9 9zM7.5 7.5h.01',
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    box: 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
    coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.300 1.800 3 2 3 .8 3 2-1.300 2-3 2c-1.400 0-2.500-.5-3-1.500M12 6v2M12 16v2',
    brush: 'M18 3l3 3-9 9-3-3zM9 12c-3 0-5 2-5 5 0 2 1 3 3 3 3 0 5-2 5-5',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    dash: 'M3 3h8v10H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 15h8v6H3z',
    chart: 'M4 20V11M10 20V5M16 20v-6M21 20H3',
    users: 'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M21 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    dumbbell: 'M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11',
    battery: 'M3 7h15a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM22 11v2M5 10h10v4H5z',
    chat: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
    lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
    crack: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM10 6l2 4-3 3 3 3M12 10l3 1',
    drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11zM9.5 15a2.5 2.5 0 0 0 2.5 2.5',
    camera: 'M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    speaker: 'M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11',
    chip: 'M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
    keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M7 14h10',
    card: 'M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM3 10h18M7 15h4',
    star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6L2.2 9.4l6.1-.8z',
    pause: 'M8 5v14M16 5v14', play: 'M7 5l12 7-12 7z'
  };
  // logotipo de Facebook (círculo con la «f», versión monocroma permitida por Meta; trazo de Simple Icons, CC0)
  const FB_D = 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z';
  const ic = (n, c) => n === 'fb' ? `<svg class="ico ${c || ''}" viewBox="0 0 24 24" style="fill:currentColor;stroke:none" aria-hidden="true"><path d="${FB_D}"/></svg>` : n === 'wa'
    ? `<svg class="ico ${c || ''}" viewBox="0 0 24 24" style="fill:currentColor;stroke:none" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm5.2 13.9c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8 0-1.4.7-2 1-2.3.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.3.4c-.1.2-.2.3 0 .6.2.3.8 1.3 1.8 2.1 1.2 1 2.2 1.4 2.5 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.8-.1 1.4z"/></svg>`
    : `<svg class="ico ${c || ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || ''}"/></svg>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 2 });
  const S = () => DB.data.settings;
  // rep = número de cotizaciones y reparaciones (si la tienda lo capturó); si no, el general.
  const waUrl = (text, rep) => `https://wa.me/${(rep && /^\d{12,13}$/.test(S().waRepair || '') ? S().waRepair : S().wa)}?text=${encodeURIComponent(text)}`;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const fmtDate = (d) => { const x = new Date(d + 'T12:00:00'); return isNaN(x) ? '' : x.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }); };
  // Solo enlaces http(s)/mailto/relativos: evita «javascript:» capturado en el panel.
  const safeUrl = (u) => { const s = String(u || '').trim(); return /^(https?:|mailto:|#|assets\/|\/api\/img\?id=|data:image\/)/i.test(s) ? s : ''; };
  // Imágenes que se reemplazaron conservando el nombre (logo nuevo y mascota «saluda», 27-nov). /assets/ tiene caché
  // de 7 días: ?v= obliga al navegador a bajar la nueva. En la base se guardan las rutas limpias; la versión se pone al pintar.
  const FRESH = { 'assets/flota/celular.webp': 2, 'assets/logo-mark.png': 2, 'assets/logo-orange-acanceh.png': 2,
    'assets/mascota/mascota-saluda-420.webp': 2, 'assets/mascota/mascota-saluda-760.webp': 2 };
  const fresh = (u) => (typeof u === 'string' && FRESH[u] ? `${u}?v=${FRESH[u]}` : u);
  // Imagen editable: solo rutas permitidas (evita inyectar URLs raras desde datos).
  const okImg = (u) => { const s = safeUrl(u); return s && !/['"()<>\\\s]/.test(s) ? fresh(s) : ''; };
  const img = (u, fb) => esc(okImg(u) || fb || 'assets/prod/accesorios.svg');
  const STK = (n) => `assets/mascota/s-${n}.webp`; // stickers de la mascota: emocion · duda · celular · corazon · sorpresa · lentes
  // Textos de secciones editables con respaldo a los valores por defecto.
  const T = (k) => Object.assign({ k: '', t: '', s: '' }, (S().texts || {})[k]);
  const two = (x) => { const i = String(x).indexOf('|'); return i < 0 ? [String(x).trim(), ''] : [String(x).slice(0, i).trim(), String(x).slice(i + 1).trim()]; };
  // Símbolo del logo de Orange Acanceh (naranja con circuito) + nombre, cuando no hay logo completo subido.
  const fruit = () => `<img class="fruit" src="assets/logo-mark-96.webp?v=2" srcset="assets/logo-mark-96.webp?v=2 1x, assets/logo-mark-256.webp?v=2 2x" alt="" width="38" height="46">`;
  // logotipo (como en el diseño del cliente): naranja grande a la izquierda y, a su derecha, el nombre en Orbitron
  // con la frase debajo, alineados a la izquierda y del mismo ancho. La naranja es decorativa (alt vacío).
  const wordmark = (name) => `<b class="wm">${esc(String(name || 'Orange'))}</b>`;
  const logoHtml = (sub) => { const s = S(), t = sub || s.tagline || ''; return okImg(s.logo) ? `<img class="logo-img" src="${img(s.logo)}" alt="${esc(s.name || 'Orange')}"${s.logo === 'assets/logo-orange.webp' ? ' width="480" height="274"' : ''}>` : `<span class="lt">${fruit()}<span class="lt-txt">${wordmark(s.name)}${t ? `<small>${esc(t)}</small>` : ''}</span></span>`; };
  const findP = (id) => DB.data.products.find((x) => x.id === id);
  // Precio 0 = «Consultar precio»: se muestra, pero no se agrega al pedido hasta que la tienda capture el precio.
  const sellable = (p) => !DB.offline && !!p && p.active && p.price > 0 && Math.floor(Number(p.stock) || 0) > 0;
  // existencias a la vista (como Mercado Libre): «12 disponibles», «+50 disponibles» si hay muchas; con 3 o menos se
  // resalta; sin piezas el producto se sigue viendo pero no se puede agregar («Sin existencias por ahora»).
  // Si en el panel la existencia sigue «sin confirmar» no se publica un número que no es real: solo «Disponible».
  const stockN = (p) => Math.max(0, Math.floor(Number(p.stock) || 0));
  const stockTx = (p) => { const n = stockN(p);
    if (n <= 0) return 'Sin existencias por ahora';
    if (p.stockPending) return 'Disponible';
    return n === 1 ? '¡Último disponible!' : n <= 3 ? `¡Últimas ${n} disponibles!` : n > 50 ? '+50 disponibles' : `${n} disponibles`; };
  const stockCls = (p) => { const n = stockN(p); return n <= 0 ? 'stk out' : !p.stockPending && n <= 3 ? 'stk low' : 'stk'; };
  const pzs = (n) => (n === 1 ? '1 disponible' : `${n} disponibles`);
  const inCart = (id) => { const it = TF.cart.find((i) => i.id === id); return it ? it.q : 0; };
  // en la tarjeta: texto corto («Sin existencias») y sin línea si la existencia está sin confirmar (no aporta en la cuadrícula)
  const stockCard = (p) => (stockN(p) <= 0 ? `<span class="stk out">Sin existencias</span>` : p.stockPending ? '' : `<span class="${stockCls(p)}">${stockTx(p)}</span>`);
  // ¿Hay catálogo en línea? Sin productos, la tienda pregunta por WhatsApp por categoría (no se ve rota).
  const hasShop = () => DB.data.products.some((p) => p.active);
  const askPriceUrl = (p) => waUrl('Hola, ¿qué precio tiene ' + p.name + '?');
  Object.assign(TF, { ic, esc, money, S, waUrl, $, $$, fmtDate, safeUrl, fresh, img, okImg, logoHtml, T: (k) => T(k), STK: (n) => STK(n), findP: (id) => findP(id), forDev: (d) => forDev(d), repIc: (p) => repIc(p), facLink: (f) => facLink(f) });

  // Avisos breves (palabras de acción). quiet = sin aviso visible: solo se anuncia al lector de pantalla.
  function toast(msg, quiet) {
    if (quiet) { const l = $('#sr-live'); if (l) { l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 50); } return; }
    const t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2200);
  }
  TF.toast = toast;
  // aviso solo para lectores de pantalla (región «polite» fija en la página: se lee aunque el pedido se vuelva a dibujar)
  function announce(msg) { let r = $('#sr-live'); if (!r) { r = document.createElement('div'); r.id = 'sr-live'; r.className = 'sr'; r.setAttribute('aria-live', 'polite'); document.body.appendChild(r); } r.textContent = ''; setTimeout(() => { r.textContent = msg; }, 60); }
  // Diálogo abierto (ficha, carrito, aviso de privacidad): la página de atrás queda «inert» (sin foco ni lector
  // de pantalla), así el Tab no se escapa detrás del velo (QA-04). html.ov-on oculta el botón del asistente.
  function setInert(on) { const a = $('#app'); if (a) a.inert = !!on; document.documentElement.classList.toggle('ov-on', !!on); }

  // theme opcional = vista previa sin guardar (Apariencia); sin argumento usa lo guardado.
  const HEX = /^#[0-9a-f]{6}$/i;
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const lum = (h) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const shade = (h, d) => '#' + rgb(h).map((v) => Math.max(0, Math.min(255, v + d)).toString(16).padStart(2, '0')).join('');
  function applyTheme(theme) {
    const t = Object.assign({}, S().theme, theme || {});
    const a = HEX.test(t.accent || '') ? t.accent : '#FF7A1A';
    // fondo siempre oscuro (el diseño es negro + acento): se limita la luminosidad
    const bg = HEX.test(t.bg || '') && lum(t.bg) < 0.25 ? t.bg : '#0B0B0D';
    const sf = HEX.test(t.surface || '') && lum(t.surface) < 0.35 ? t.surface : shade(bg, 15);
    const st = document.documentElement.style;
    st.setProperty('--accent', a); st.setProperty('--glow', shade(a, 45)); st.setProperty('--hot', shade(a, -22));
    st.setProperty('--accent-ink', lum(a) > 0.5 ? '#111' : '#fff');
    st.setProperty('--bg', bg); st.setProperty('--s1', shade(bg, 7)); st.setProperty('--s2', sf); st.setProperty('--s3', shade(sf, 10));
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = bg;
  }
  // SEO editable: título, descripción y datos de negocio (JSON-LD) a partir de los ajustes.
  function applySeo(title) {
    const s = S(), seo = s.seo || {};
    document.title = title ? `${title} · ${s.name || 'Orange'}` : (seo.title || s.name);
    const md = document.querySelector('meta[name="description"]'); if (md && seo.description) md.content = seo.description;
    let ld = document.getElementById('ld'); if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'ld'; document.head.appendChild(ld); }
    ld.textContent = JSON.stringify(bizLd());
  }
  // Ficha del negocio para Google (schema.org). Solo datos confirmados: sin horario mientras sea de ejemplo
  // y sin calificaciones propias (Google ignora las reseñas que publica el mismo negocio).
  const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const hhmm = (m) => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  function hoursSpec() {
    const s = S(); if (s.hoursPending) return undefined;
    const out = [];
    for (const h of s.hours || []) {
      if (!h || /cerrad/i.test(h.h || '')) continue;
      const p = String(h.h || '').split(/\s*[–—]\s*|\s+-\s+|(?<=\d|m|\.)\s*-\s*(?=\d)|\s+a\s+/), a = toMin(p[0]), b = toMin(p[1]), days = dayIdx(h.d);
      if (a == null || b == null || !days.size) continue;
      out.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: [...days].sort().map((i) => DOW[i]), opens: hhmm(a), closes: b === 0 ? '23:59' : hhmm(b) });
    }
    return out.length ? out : undefined;
  }
  function bizLd() {
    const s = S(), seo = s.seo || {}, home = location.origin + '/';
    const geo = (() => { const m = String(s.coords || '').split(','); return m.length === 2 && isFinite(+m[0]) && isFinite(+m[1]) ? { '@type': 'GeoCoordinates', latitude: +m[0], longitude: +m[1] } : undefined; })();
    const cp = (n, t) => (n ? { '@type': 'ContactPoint', telephone: '+' + n, contactType: t + ' (WhatsApp)', availableLanguage: 'es' } : null);
    return {
      '@context': 'https://schema.org', '@type': ['MobilePhoneStore', 'ElectronicsStore'], '@id': home + '#negocio',
      name: s.name, description: seo.description, url: home, image: home + 'assets/og.jpg?v=2', logo: home + 'assets/icon-512.png?v=2',
      address: { '@type': 'PostalAddress', streetAddress: String(s.address || '').split(',').slice(0, 2).join(',').trim() || undefined, addressLocality: String(s.city || '').split(',')[0].trim() || undefined, addressRegion: String(s.city || '').split(',')[1] ? String(s.city).split(',')[1].trim() : undefined, postalCode: (String(s.address || '').match(/\b\d{5}\b/) || [])[0], addressCountry: 'MX' },
      geo, hasMap: safeUrl(s.mapsUrl) ? s.mapsUrl : undefined,
      telephone: s.wa ? '+' + s.wa : undefined,
      contactPoint: [cp(s.wa, 'ventas de accesorios'), cp(s.waRepair, 'reparaciones')].filter(Boolean),
      paymentAccepted: s.payments || undefined, currenciesAccepted: 'MXN',
      openingHoursSpecification: hoursSpec(),
      sameAs: [s.facebook, s.instagram].filter((x) => safeUrl(x))
    };
  }
  TF.applyTheme = applyTheme;

  /* ---------- carrito ---------- */
  const loadCart = () => { try { TF.cart = JSON.parse(localStorage.getItem('tf_cart') || '[]'); } catch (e) { TF.cart = []; } };
  const saveCart = () => { try { localStorage.setItem('tf_cart', JSON.stringify(TF.cart)); } catch (e) {} };
  // Quita del carrito lo que ya no se puede pedir (borrado, oculto o agotado) y limita la cantidad al stock.
  function cleanCart() {
    TF.cart = TF.cart.filter((i) => { const p = findP(i.id); return sellable(p) && i.q > 0; });
    TF.cart.forEach((i) => { i.q = Math.min(Math.floor(i.q) || 0, stockN(findP(i.id))); });
    saveCart();
  }
  const cartCount = () => TF.cart.reduce((a, i) => a + i.q, 0);
  const cartTotal = () => TF.cart.reduce((a, i) => { const p = findP(i.id); return a + (p ? p.price * i.q : 0); }, 0);
  function addToCart(id, q) {
    const p = findP(id); if (!sellable(p)) return;
    const it = TF.cart.find((i) => i.id === id);
    const want = (it ? it.q : 0) + (q || 1);
    const qty = Math.min(want, stockN(p)), had = it ? it.q : 0;
    if (it) it.q = qty; else TF.cart.push({ id, q: qty });
    saveCart(); updateCartBadge();
    // el encabezado se oculta al bajar: al agregar algo vuelve a mostrarse para que se vea el carrito
    const hd = $('.hdr'); if (hd) hd.classList.remove('hide');
    const bn = $('#cart-n'); if (bn) { bn.classList.remove('bump'); void bn.offsetWidth; bn.classList.add('bump'); }
    // avisos breves: al agregar no sale texto (salta el número y el botón dice «Agregado»); solo se avisa si ya no hay más
    if (qty < want) toast(maxMsg()); else toast('Agregado al pedido', true);
    // el botón de la tarjeta confirma un momento «✓ Agregado» (como Mercado Libre/Amazon)
    if (qty > had) $$(`.card [data-a="add"][data-id="${CSS.escape(String(id))}"]`).forEach((b) => {
      clearTimeout(b._ok); if (!b._txt) b._txt = b.innerHTML;
      b.innerHTML = `${ic('check')} Agregado`; b.classList.add('ok');
      b._ok = setTimeout(() => { b.innerHTML = b._txt; b._txt = null; b.classList.remove('ok'); }, 1600);
    });
  }
  // aviso cuando ya no caben más piezas: dice qué pasó, no solo un número
  const maxMsg = () => 'No hay más piezas';
  function updateCartBadge() {
    const c = cartCount(), n = $('#cart-n'); if (n) { n.textContent = c; n.style.display = c ? 'grid' : 'none'; }
    // burbuja del pedido: sale solo cuando el encabezado (con su carrito) se esconde al bajar; así nunca hay dos carritos a la vista
    const b = $('#asis-cart');
    if (b) {
      const was = !b.hidden; b.hidden = !c;
      const bn = $('#asis-cart-n', b); if (bn) bn.textContent = c > 99 ? '99+' : c;
      b.setAttribute('aria-label', `Ver tu pedido: ${c} ${c === 1 ? 'pieza' : 'piezas'}, ${money(cartTotal())}`);
      b.title = `Tu pedido · ${money(cartTotal())}`;
      if (c && was) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
    }
  }
  function renderCart() {
    const d = $('#drawer');
    // conservar lo que el cliente ya escribió al cambiar cantidades
    const n0 = $('#c-name'), t0 = $('#c-note');
    if (n0) TF._cname = n0.value; if (t0) TF._cnote = t0.value;
    cleanCart(); updateCartBadge();
    const rows = TF.cart.map((i) => {
      const p = findP(i.id); if (!p) return '';
      return `<div class="ci"><img src="${img(p.img)}" alt=""><div class="t"><b>${esc(p.name)}</b><span>${money(p.price)} c/u</span></div>
        <div class="qty"><button data-a="qty" data-id="${i.id}" data-d="-1" aria-label="Menos">−</button><span>${i.q}</span><button data-a="qty" data-id="${i.id}" data-d="1" aria-label="Más" ${i.q >= p.stock ? `disabled title="Solo hay ${pzs(p.stock)}"` : ''}>+</button></div></div>`;
    }).join('');
    // producto recién quitado: aviso arriba de la lista con «Deshacer» (desaparece al cerrar el pedido o con el siguiente cambio)
    const un = TF._undo && findP(TF._undo.id);
    const undo = un ? `<div class="ci-undo"><span>Quitaste <b>${esc(un.name)}</b></span><button type="button" class="btn-soft sm" data-a="undo-rm" aria-label="Deshacer: volver a agregar ${esc(un.name)}">Deshacer</button></div>` : '';
    d.innerHTML = `<header><h3>Tu pedido</h3><button class="btn-soft sm" data-a="close-cart" aria-label="Cerrar">${ic('x')}</button></header>
      <div class="items">${undo}${rows || `<div class="empty"><img src="${STK('duda')}" alt=""><b style="color:var(--text)">Tu pedido está vacío</b><span>Explora la tienda y agrega lo que necesitas.</span><a class="btn sm" href="#/tienda" data-a="close-cart">Ir a la tienda ${ic('arrow', 'ico-go')}</a></div>`}</div>
      ${TF.cart.length ? `<footer>
        <div class="tot"><span>Total</span><span>${money(cartTotal())}</span></div>
        <input id="c-web" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hp">
        <label class="fl" for="c-name">Tu nombre</label>
        <input id="c-name" placeholder="Ej. Ana" autocomplete="name" maxlength="60" aria-describedby="c-name-err" value="${esc(TF._cname || '')}">
        <p class="f-err" id="c-name-err" role="alert" hidden>Escribe tu nombre para el pedido.</p>
        <label class="fl" for="c-note">Notas para la tienda <span>(opcional)</span></label>
        <textarea id="c-note" placeholder="Modelo de tu celular, color, hora para recoger…" maxlength="300" style="min-height:64px">${esc(TF._cnote || '')}</textarea>
        <a class="btn block" data-a="send-order" href="${esc(waUrl('Hola, quiero hacer un pedido en ' + (S().name || 'Orange') + '.'))}" target="_blank" rel="noopener">${ic('wa')} Enviar pedido por WhatsApp</a>
        <small style="color:var(--muted)">${esc(S().texts.orderNote || '')}</small></footer>` : ''}`;
  }
  // Atrás (gesto o botón) cierra la ficha o el carrito en lugar de salir de la página: al abrir se guarda un paso en el historial
  // el paso se recuerda en memoria (no en history.state, que sobrevive a recargas y a «Adelante»)
  let ovPushed = false, ovBacking = false;
  try { if (history.state && history.state.ov) history.replaceState(null, '', location.href); } catch (e) {}
  function ovPush() { if (ovPushed) return; try { history.pushState({ ov: 1 }, '', location.href); ovPushed = true; } catch (e) {} }
  window.addEventListener('popstate', () => { if (ovBacking) { ovBacking = false; return; } if ($('#ov-modal.on') || $('#ov-cart.on')) closeOv(true); else ovPushed = false; });
  // al abrir el pedido se quita el aviso que ya estaba («Listo: … en tu pedido»): taparía el botón de enviar
  function openCart() { TF._undo = null; const tt = $('#toast'); if (tt) { clearTimeout(toast._t); tt.classList.remove('on'); } ovPush(); TF._from = document.activeElement; renderCart(); $('#ov-cart').classList.add('on'); setInert(true); setTimeout(() => { const b = $('#drawer header button'); if (b) b.focus({ preventScroll: true }); }, 30); }
  // cierra modal y carrito y regresa el foco a donde estaba
  function closeOv(fromPop) { const back = fromPop !== true && ovPushed; ovPushed = false; if (back) { ovBacking = true; try { history.back(); } catch (e) { ovBacking = false; } } $('#ov-modal').classList.remove('on'); $('#ov-cart').classList.remove('on'); setInert(false); const f = TF._privFrom || TF._from; TF._privFrom = TF._from = null; const vis = (x) => x && x.focus && document.contains(x) && !x.hidden && x.getClientRects().length > 0 && getComputedStyle(x).visibility !== 'hidden'; const g = vis(f) ? f : $('.hdr [data-a="open-cart"]') || $('#main'); if (g && g.focus) g.focus({ preventScroll: true }); }
  // Mensaje del pedido con los precios del catálogo (el servidor los vuelve a calcular al registrarlo).
  function orderMsg(name, note, num, ref) {
    const lines = TF.cart.map((i) => { const p = findP(i.id); return p ? `• ${i.q} x ${p.name} (${money(p.price)})` : ''; }).filter(Boolean).join('\n');
    // un solo identificador para el cliente y la tienda: la referencia (el número interno del pedido queda en el panel)
    return `Hola, quiero hacer un pedido en ${S().name || 'Orange'}.${ref ? `\n*Pedido ${ref}*` : ''}\n${lines}\n*Total: ${money(cartTotal())}*\nNombre: ${name}${note ? '\nNotas: ' + note : ''}`;
  }
  // Un solo toque: el botón ES el enlace a WhatsApp (así iPhone y Android abren la app directo) y, en ese mismo
  // toque, el pedido se registra en segundo plano (keepalive: termina aunque el navegador pase a WhatsApp).
  // El pedido salió por WhatsApp pero el servidor no le dio número: pantalla honesta, sin número, y carrito vacío.
  function sentNoNum(extra) {
    const m = TF._lastMsg || '';
    TF.cart = []; TF._cname = ''; TF._cnote = ''; saveCart(); updateCartBadge();
    if (extra) DB.load(true).catch(() => {});
    const d = $('#drawer'); if (!d) return;
    d.innerHTML = `<header><h3>${TF._lastRef ? 'Pedido ' + esc(TF._lastRef) : 'Tu pedido'}</h3><button class="btn-soft sm" data-a="close-cart" aria-label="Cerrar">${ic('x')}</button></header>
      <div class="items done"><img src="${STK('corazon')}" alt=""><p><b>${esc(S().texts.orderSent || 'Último paso: toca Enviar en WhatsApp')}</b></p><p style="color:var(--muted)">${esc((extra ? extra.trim() + ' ' : '') + (S().texts.orderWa || ''))}</p></div>
      <footer><a class="btn-soft block" id="wa-send" target="_blank" rel="noopener" href="${esc(waUrl(m))}">${ic('wa')} ${esc(S().texts.orderRetry || '¿No se abrió? Abrir WhatsApp')}</a></footer>`;
  }
  function sendOrder(e, el) {
    const stop = () => { if (e) e.preventDefault(); };
    if (TF.enVista && TF.enVista()) { stop(); toast('Vista previa: no se envía'); return; }
    const name = ($('#c-name').value || '').trim();
    if (!name) { stop(); const ni = $('#c-name'), er = $('#c-name-err'); ni.setAttribute('aria-invalid', 'true'); if (er) er.hidden = false; ni.focus(); return; }
    const note = ($('#c-note').value || '').trim();
    const before = cartCount(); cleanCart();
    if (!TF.cart.length || cartCount() !== before) { stop(); renderCart(); toast('Revisa tu pedido'); return; }
    if (TF._sending) { stop(); return; }
    // referencia corta que va en el mensaje de WhatsApp y en las notas del pedido: la tienda los relaciona en el panel
    // (el número de pedido lo da el servidor después, y WhatsApp debe abrirse en el mismo toque para que el celular lance la app)
    const ref = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
    const msg = orderMsg(name, note, null, ref); TF._lastMsg = msg; TF._lastRef = ref;
    if (el) el.href = waUrl(msg); // el navegador lee el href después de este manejador: abre WhatsApp con el pedido en el mismo toque
    // estadística: el pedido ya va a WhatsApp aunque el servidor tarde o falle (el listener en captura vio href="#")
    ST.add('wa', 'pedido'); ST.goal(); ST.flush();
    TF._sending = true;
    const items = TF.cart.map((i) => ({ id: i.id, q: i.q }));
    const body = JSON.stringify({ customer: name, note: [note.slice(0, 285), 'Pedido ' + ref].filter(Boolean).join(' · ') /* la base acepta 300 caracteres */, website: ($('#c-web') || {}).value || '', items });
    const ac = window.AbortController ? new AbortController() : null, t = ac ? setTimeout(() => ac.abort(), 15000) : 0;
    fetch('/api/order', Object.assign({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body, credentials: 'same-origin', keepalive: true }, ac ? { signal: ac.signal } : {}))
      .then((r) => r.json().catch(() => ({})).then((j) => ({ r, j })))
      .then(({ r, j }) => {
        if (r.ok && j.num) {
          const m = orderMsg(name, note, j.num, ref);
          TF.cart = []; TF._cname = ''; TF._cnote = ''; saveCart(); updateCartBadge();
          $('#drawer').innerHTML = `<header><h3>Pedido ${esc(ref)}</h3><button class="btn-soft sm" data-a="close-cart" aria-label="Cerrar">${ic('x')}</button></header>
            <div class="items done"><img src="${STK('corazon')}" alt=""><p><b>${esc(S().texts.orderSent || 'Último paso: toca Enviar en WhatsApp')}</b></p><p style="color:var(--muted)">${esc(S().texts.orderWa || '')}</p>
            <div class="tot"><span>Total</span><span>${money(j.total)}</span></div></div>
            <footer><a class="btn-soft block" id="wa-send" target="_blank" rel="noopener" href="${esc(waUrl(m))}">${ic('wa')} ${esc(S().texts.orderRetry || '¿No se abrió? Abrir WhatsApp')}</a>
            <small style="color:var(--muted)">${esc(S().texts.orderNote || '')}</small></footer>`;
          return;
        }
        // el pedido ya va en camino por WhatsApp: se vacía el carrito para no mandarlo dos veces
        sentNoNum(j.code === 'NO_DISPONIBLE' ? (j.error || '').replace(/Revisa tu pedido\.?/, '') + ' Te confirmamos por WhatsApp qué sí tenemos.' : '');
      })
      .catch(() => sentNoNum('')) // sin conexión o tiempo agotado: el mensaje de WhatsApp ya lleva el pedido completo
      .finally(() => { clearTimeout(t); TF._sending = false; });
  }


  /* ---------- modal producto ---------- */
  function openProduct(id) {
    const p = findP(id); if (!p) return;
    ST.add('prod', p.id);
    const ya = inCart(p.id), libre = Math.max(0, stockN(p) - ya);
    TF._q = 1; TF._qmax = Math.max(1, libre);
    $('#modal').setAttribute('aria-label', p.name); $('#modal').classList.toggle('out', stockN(p) <= 0);
    $('#modal').innerHTML = `<button class="xbtn" data-a="close-modal" aria-label="Cerrar">${ic('x')}</button>
      <img src="${img(p.img)}" alt="${esc(p.name)}">
      <div class="bd"><span class="kicker">${esc(p.cat)}</span><h3>${esc(p.name)}</h3>
        <div class="mp" style="font-size:${p.price > 0 ? 40 : 26}px">${p.price > 0 ? money(p.price) : 'Consultar precio'}</div>
        <p class="md">${esc(p.desc)}</p>
        ${stockN(p) <= 0 || p.price <= 0 || (p.stockPending && !ya) ? `<p class="${stockCls(p)} m-stk">${stockN(p) <= 0 ? 'Sin existencias por ahora' : stockTx(p)}</p>` : ''}
        ${p.price > 0 && stockN(p) > 0 && libre <= 0 ? `<p class="stk m-stk">Ya tienes en tu pedido ${ya === 1 ? 'la única pieza disponible' : `las ${ya} piezas disponibles`}.</p><button class="btn" data-a="modal-cart">${ic('cart')} Ver mi pedido</button>` : ''}
        ${p.price > 0 && libre > 0 ? `<p class="m-qlbl">Cantidad${p.stockPending ? '' : ` <span class="${stockCls(p).replace('stk', 'q')}">(${stockN(p) === 1 ? '¡Último disponible!' : stockN(p) > 50 && !ya ? '+50 disponibles' : pzs(libre)})</span>`}${ya ? ` <small>· ya tienes ${ya} en tu pedido</small>` : ''}</p><div class="m-row"><div class="qty"><button data-a="mq" data-d="-1" aria-label="Menos" disabled>−</button><span id="mq">1</span><button data-a="mq" data-d="1" aria-label="Más" ${libre <= 1 ? 'disabled' : ''}>+</button></div>
          <button class="btn" data-a="add-modal" data-id="${p.id}">${ic('cart')} Agregar al pedido</button></div>` : ''}
        ${stockN(p) <= 0 ? `<a class="btn m-wa" target="_blank" rel="noopener" href="${waUrl('Hola, ¿cuándo vuelve a llegar ' + p.name + '?')}">${ic('wa')} Preguntar cuándo vuelve</a>` : `<a class="${p.price > 0 ? 'btn-soft' : 'btn'} m-wa" target="_blank" rel="noopener" href="${p.price > 0 ? waUrl('Hola, quiero información de: ' + p.name + ' (' + money(p.price) + ')') : askPriceUrl(p)}">${ic('wa')} ${p.price > 0 ? 'Pedir información' : 'Consultar precio'} por WhatsApp</a>`}
      </div>`;
    ovPush(); TF._from = document.activeElement; $('#ov-modal').classList.add('on'); setInert(true); setTimeout(() => { const x = $('#modal .xbtn'); if (x) x.focus({ preventScroll: true }); }, 30);
  }

  // Aviso de privacidad (texto editable en Apariencia → Pie de página). {nombre} y {direccion} se llenan solos.
  function openPrivacy() {
    const s = S(), t = String((s.footer || {}).privacy || '').trim().replace(/\{nombre\}/gi, () => s.name || '').replace(/\{direcci[oó]n\}/gi, () => s.address || '');
    $('#modal').setAttribute('aria-label', 'Aviso de privacidad');
    $('#modal').innerHTML = `<button class="xbtn" data-a="close-modal" aria-label="Cerrar">${ic('x')}</button>
      <div class="bd priv"><h3>Aviso de privacidad</h3>${t.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('')}</div>`;
    ovPush(); TF._privFrom = document.activeElement; $('#ov-modal').classList.add('on'); setInert(true); const x = $('#modal .xbtn'); if (x) x.focus({ preventScroll: true });
  }

  /* ---------- secciones públicas ---------- */
  // Encabezado de sección con textos editables (Apariencia → Textos de secciones).
  // .split = el título se anima por letras (js/fx.js); data-r = aparece al hacer scroll.
  const secHead = (key, right) => { const x = T(key); return `<div class="sec-h" data-r><div><span class="kicker"><i class="kdot"></i>${esc(x.k)}</span><h2 class="display split">${esc(x.t)}</h2>${x.s ? `<p>${esc(x.s)}</p>` : ''}</div>${right || ''}</div>`; };

  // Mascotas incluidas: en celulares con pantalla normal basta la versión de 420 px (las subidas desde el panel van tal cual).
  const M_W = { pulgar: 605, saluda: 656 };
  // las expresiones pequeñas (stickers) miden 240 px: se limitan a un tamaño mediano para que no se vean borrosas
  const isStk = (u) => /assets\/mascota\/s-[a-z]+\.webp$/.test(String(u || ''));
  const artImg = (key, fb) => okImg((S().art || {})[key]) || fb;
  const mSrcset = (src, sizes) => { const m = String(src || '').match(/^assets\/mascota\/mascota-(pulgar|saluda)-760\.webp(\?v=\d+)?$/); return m ? ` srcset="${fresh(`assets/mascota/mascota-${m[1]}-420.webp`)} 420w, ${src} ${M_W[m[1]]}w" sizes="${sizes}"` : ''; };
  // ¿Abierto ahora? Se calcula con la hora de México a partir de los horarios editables.
  // Acepta «10:00 am – 8:00 pm», «10:00 - 20:00», «Lunes a viernes», «Lun–Vie», «Cerrado».
  const DAYS = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
  const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const toMin = (t) => {
    const m = norm(t).replace(/\./g, '').replace(/\s+/g, '').match(/^(\d{1,2})(?::(\d{2}))?(am|pm|hrs|h)?$/);
    if (!m) return null; let h = +m[1]; const mi = +m[2] || 0; if (h > 24 || mi > 59) return null;
    if (m[3] === 'pm' && h < 12) h += 12; if (m[3] === 'am' && h === 12) h = 0;
    return (h % 24) * 60 + mi;
  };
  function dayIdx(label) {
    const t = norm(label), found = [], re = /[a-z]+/g; let m;
    while ((m = re.exec(t))) { const w = m[0]; if (w.length < 3) continue; const i = DAYS.findIndex((d) => d.startsWith(w.slice(0, 3)) && (d.startsWith(w) || w.startsWith(d))); if (i >= 0) found.push({ i, s: m.index, e: m.index + w.length }); }
    const out = new Set();
    for (let k = 0; k < found.length; k++) {
      const a = found[k], b = found[k + 1];
      if (b && /^\s*(a|al|-|–|—)\s*$/.test(t.slice(a.e, b.s))) { let i = a.i; for (let n = 0; n < 7; n++) { out.add(i); if (i === b.i) break; i = (i + 1) % 7; } k++; } else out.add(a.i);
    }
    return out;
  }
  // Horario de un día (0 = domingo) en minutos: {a, b} o null si cierra o no se reconoce. Lo usa la agenda del asistente.
  function hoursFor(d) {
    for (const h of S().hours || []) {
      if (!h || !String(h.d || '').trim() || !String(h.h || '').trim() || !dayIdx(h.d).has(d)) continue;
      if (/cerrad/i.test(h.h)) return null;
      const p = String(h.h).split(/\s*[–—]\s*|\s+-\s+|(?<=\d|m|\.)\s*-\s*(?=\d)|\s+a\s+/);
      const a = toMin(p[0]), b = toMin(p[1]);
      return a == null || b == null ? null : { a, b: b <= a ? 1440 : b };
    }
    return null;
  }
  TF.hoursFor = hoursFor;
  function openStatus() {
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: S().tz || 'America/Mexico_City', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      const get = (k) => (parts.find((p) => p.type === k) || {}).value;
      const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')), m = (+get('hour') % 24) * 60 + +get('minute');
      if (d < 0 || !isFinite(m)) return null;
      const rows = (S().hours || []).map((h, idx) => {
        if (!h || !String(h.d || '').trim() || !String(h.h || '').trim()) return null;
        if (/cerrad/i.test(h.h)) return { idx, days: dayIdx(h.d), closed: true };
        const p = String(h.h).split(/\s*[–—]\s*|\s+-\s+|(?<=\d|m|\.)\s*-\s*(?=\d)|\s+a\s+/);
        const a = toMin(p[0]), b0 = toMin(p[1]);
        return { idx, days: dayIdx(h.d), a, b: a == null || b0 == null ? null : b0 <= a ? b0 + 1440 : b0, open: String(p[0] || '').trim(), close: String(p[1] || '').trim() };
      }).filter((r) => r && r.days.size);
      if (!rows.length) return null; // no se reconocen los días: mejor no mostrar nada que mostrar algo falso
      const y = rows.find((r) => !r.closed && r.days.has((d + 6) % 7) && r.b > 1440 && m + 1440 < r.b); // horario de ayer que cruza la medianoche
      if (y) return { today: -1, open: true, label: 'Abierto ahora · cierra ' + y.close };
      const r = rows.find((x) => x.days.has(d));
      // cerrado: siempre decir cuándo abrimos (mañana, o el siguiente día con horario), nunca solo «cerrado»
      const next = () => {
        for (let k = 1; k <= 7; k++) {
          const dd = (d + k) % 7, n = rows.find((x) => x.days.has(dd));
          if (n && !n.closed && n.a != null) return 'Cerrado · abrimos ' + (k === 1 ? 'mañana' : 'el ' + DIAS[dd]) + ' ' + n.open;
        }
        return 'Cerrado por hoy';
      };
      if (!r || r.closed) return { today: r ? r.idx : -1, open: false, label: next() };
      if (r.a == null || r.b == null) return null;
      if (m >= r.a && m < r.b) return { today: r.idx, open: true, label: 'Abierto ahora · cierra ' + r.close };
      return { today: r.idx, open: false, label: m < r.a ? 'Cerrado · hoy abrimos ' + r.open : next() };
    } catch (e) { return null; }
  }

  /* portada: título en 3 renglones, mascota con mosaicos flotantes y distintivos */
  function hero() {
    const s = S(), h = s.hero || {}, st = openStatus();
    const checks = (h.checks || []).filter(Boolean).slice(0, 4);
    const art = okImg(h.image) || okImg((s.art || {}).inicio);
    const bg = okImg(h.bgImage);
    // con publicaciones activas, la portada es compacta y dinámica: carrusel de flyers + tarjeta de marca
    const posts = activePosts().slice(0, 6);
    if (posts.length) return heroCar(s, h, st, art, posts);
    return `<section class="hero"><div class="hero-bg"${bg ? ` style="background-image:linear-gradient(rgba(11,11,13,.7),rgba(11,11,13,.85)),url('${esc(bg)}');background-size:cover;background-position:center"` : ''}><div class="hero-grid"></div></div><div class="hero-blob" aria-hidden="true"></div>
      <div class="wrap hero-in"><div class="hero-copy">
        ${st && !s.hoursPending ? `<div class="live-w" data-h><div class="live ${st.open ? 'on' : ''}"><i></i>${esc(st.label)}</div>${!st.open && (s.texts || {}).closedNote ? `<p class="live-note">${esc(s.texts.closedNote)}</p>` : ''}</div>` : ''}
        ${h.kicker ? `<span class="kicker" data-h><i class="kdot"></i>${esc(h.kicker)}</span>` : ''}
        <h1 class="display hero-title"><span class="ln"><span>${esc(h.title1)}</span></span>${h.title2 ? `<span class="ln"><span>${esc(h.title2)}</span></span>` : ''}${h.title3 ? `<span class="ln"><span class="big">${esc(h.title3)}</span></span>` : ''}</h1>
        ${h.sub ? `<p class="hero-sub" data-h>${esc(h.sub)}</p>` : ''}
        ${checks.length ? `<ul class="checks" data-h>${checks.map((c) => `<li><span class="ck">${ic('check')}</span>${esc(c)}</li>`).join('')}</ul>` : ''}
        <div class="hero-ctas" data-h>${h.btn1 ? `<a class="btn" href="#/reparacion" data-a="go-diag">${esc(h.btn1)} ${ic('arrow', 'ico-go')}</a>` : ''}${h.btn2 ? `<a class="btn-soft" href="#/tienda">${esc(h.btn2)}</a>` : ''}</div>
      </div>
      ${art ? `<div class="hero-stage" aria-hidden="true"><div class="stage-floor"></div><div class="stage-ring"></div><div class="stage-dots">${'<i></i>'.repeat(8)}</div>
        <div class="mascot-wrap" data-mascot><div class="mascot-in"><img class="hero-mascot" src="${esc(art)}"${mSrcset(art, '(max-width: 700px) 60vw, 450px')} alt="" fetchpriority="high" decoding="async"></div></div>
        <div class="tiles" data-tiles>${(h.floats || []).map(okImg).filter(Boolean).slice(0, 5).map((u, i) => `<span class="flo f${i + 1}"><img class="flo-in" src="${esc(u)}" alt="" decoding="async"></span>`).join('')}</div></div>` : ''}
      </div>
    </section>`;
  }
  /* Portada dinámica (1-dic, estilo del carrusel principal de Mercado Libre): los flyers de Novedades llenan todo el
     ancho de la pantalla, sin ficha ni marco (flyer completo al centro y la misma imagen desenfocada a los lados), y se
     difuminan abajo. Flechas en las orillas, puntos al centro, estado del local y mascota; sobre el flyer solo «Ver más»
     (sin etiquetas: el flyer ya trae su texto). Las acciones (cotizar, tienda, WhatsApp) ya están en el encabezado, el botón fijo y las secciones de abajo;
     el título queda para buscadores y lectores de pantalla. Reutiliza #car / initCarousel. */
  function heroCar(s, h, st, art, posts) {
    const n = posts.length, k = (s.texts || {}).heroCar || {};
    const title = [h.title1, h.title2, h.title3].filter(Boolean).join(' ');
    return `<section class="hero hc">${title ? `<h1 class="sr-only hero-title">${esc(title)}</h1>` : ''}
      <div class="hc-car car" id="car" role="region" aria-roledescription="carrusel" aria-label="${esc(k.label || 'Novedades y avisos')}" data-h>
        <div class="car-track" id="car-track">${posts.map((p, i) => `<a class="hc-slide${okImg(p.wide) ? ' has-wide' : ''}" href="#/noticia/${esc(p.id)}" aria-label="${esc((p.tag ? p.tag + ': ' : '') + p.title)} (${i + 1} de ${n})"><img class="hc-amb" src="${img(p.cover)}" alt="" loading="lazy" decoding="async"><picture>${okImg(p.wide) ? `<source media="(min-width: 1101px), (min-width: 901px) and (orientation: landscape)" srcset="${esc(okImg(p.wide))}">` : ''}<img class="hc-img" src="${img(p.cover)}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></picture><span class="hc-cap"><span class="more">${esc(k.more || 'Ver más')} ${ic('arrow')}</span></span></a>`).join('')}</div>
        ${n > 1 ? `<button type="button" class="hc-arr prev" data-a="car" data-d="-1" aria-label="Aviso anterior">${ic('chevL')}</button><button type="button" class="hc-arr next" data-a="car" data-d="1" aria-label="Aviso siguiente">${ic('chevR')}</button>
        <div class="dots hc-dots" id="dots">${posts.map((_, i) => `<button type="button" data-a="car-go" data-i="${i}" class="${i ? '' : 'on'}" aria-current="${i ? 'false' : 'true'}" aria-label="Aviso ${i + 1} de ${n}"></button>`).join('')}</div>` : ''}
        ${st && !s.hoursPending ? `<div class="live hc-live ${st.open ? 'on' : ''}"><i></i>${esc(st.label)}</div>` : ''}
        ${art ? `<div class="hc-m" aria-hidden="true"><div class="mascot-wrap" data-mascot><div class="mascot-in"><img class="hero-mascot" src="${esc(art)}"${mSrcset(art, '(max-width: 900px) 116px, 180px')} alt="" decoding="async"></div></div></div>` : ''}
      </div></section>`;
  }
  // Cinta en movimiento con palabras de marca (editable). Se duplica para que el ciclo no tenga cortes.
  // Cinta en movimiento con palabras y datos breves de marca (editable en Apariencia › Cinta y cifras).
  // Se duplica para que el ciclo no tenga cortes.
  function ticker(alt) {
    const w = (S().marquee || []).filter(Boolean);
    if (!w.length) return '';
    const run = w.map((x) => `<span>${esc(x)}</span><i>${ic('spark')}</i>`).join('');
    // misma velocidad aunque haya más frases (la animación recorre un porcentaje fijo del ancho)
    const dur = Math.max(38, Math.round(38 * w.length / 9));
    return `<div class="ticker${alt ? ' alt' : ''}" aria-hidden="true"><div class="ticker-skew"><div class="ticker-track" style="animation-duration:${dur}s">${run}${run}${run}${run}</div></div></div>`;
  }

  /* anuncio del asistente inteligente (en la portada, en lugar del cotizador): lo presenta como novedad e invita a usarlo */
  function secAsisPromo() {
    const x = Object.assign({ points: [], chat: [] }, (S().texts || {}).asisPromo);
    if (!x.t) return '';
    const pts = (x.points || []).filter(Boolean).slice(0, 4), chat = (x.chat || []).filter(Boolean).slice(0, 3);
    return `<section class="sec ap" id="asistente-nuevo"><div class="wrap"><div class="ap-card" data-r>
      <div class="ap-copy">${x.badge || x.k ? `<div class="ap-top">${x.badge ? `<span class="ap-badge">${ic('spark')} ${esc(x.badge)}</span>` : ''}${x.k ? `<span class="kicker"><i class="kdot"></i>${esc(x.k)}</span>` : ''}</div>` : ''}
        <h2 class="display split">${esc(x.t)}</h2>${x.s ? `<p class="ap-sub">${esc(x.s)}</p>` : ''}
        ${pts.length ? `<ul class="ap-pts">${pts.map((t) => `<li><span class="ck">${ic('check')}</span>${esc(t)}</li>`).join('')}</ul>` : ''}
        <div class="ap-ctas"><button type="button" class="btn" data-a="asis-go">${ic('chat')} ${esc(x.btn || 'Probar el asistente')}</button>${x.btn2 ? `<a class="btn-soft" target="_blank" rel="noopener" href="${esc(waUrl(x.wa || 'Hola, quiero cotizar una reparación.', true))}">${ic('wa')} ${esc(x.btn2)}</a>` : ''}</div></div>
      <div class="ap-art" aria-hidden="true"><div class="ap-glow"></div>
        ${chat.length ? `<div class="ap-chat">${chat.map((t, i) => `<div class="ap-msg ${i % 2 ? 'them' : 'me'}" style="--i:${i}">${esc(t)}</div>`).join('')}</div>` : ''}
        <img class="ap-m" src="${esc(artImg('asistente', STK('celular')))}" alt="" loading="lazy" decoding="async"></div>
    </div></div></section>`;
  }

  /* cotizador en 3 toques: equipo → falla → mandar el modelo por WhatsApp (datos: colección «plans») */
  const DEVS = [['Celular', 'phone'], ['Tablet', 'tablet'], ['Laptop', 'laptop']];
  const repairs = () => DB.data.plans.filter((p) => p.active);
  // «celular», «Celulares», «CELULAR» cuentan igual (por si se capturó a mano)
  const forDev = (dev) => repairs().filter((p) => !Array.isArray(p.devices) || !p.devices.length || p.devices.some((d) => norm(d).slice(0, 5) === norm(dev).slice(0, 5)));
  const REP = { candado: ['lock', 'celular'], chip: ['chip', 'refacciones'], pantalla: ['crack', 'pantalla'], bateria: ['battery', 'bateria'], carga: ['plug', 'cable'], agua: ['drop', 'celular'], camara: ['camera', 'celular'], audio: ['speaker', 'bocina'], sistema: ['chip', 'refacciones'], teclado: ['keyboard', 'laptop'] };
  // ícono distinto por falla aunque compartan tipo (micrófono ≠ bocina, flasheo ≠ placa, botones)
  const REP_NAME = [[/micro/, 'headset'], [/bocina|auricular/, 'speaker'], [/flash|software|sistema/, 'gear'], [/boton/, 'dash']];
  const repIc = (p) => { const n = norm(p.name); const m = REP_NAME.find(([r]) => r.test(n)); return m ? m[1] : (REP[p.icon] || ['wrench'])[0]; };
  const artOf = (p) => okImg(p.img) || `assets/prod/${(REP[p.icon] || [0, 'refacciones'])[1]}.svg`;
  const priceLbl = (p) => (p.price > 0 ? `Desde ${money(p.price)}${p.per ? ' ' + p.per : ''}` : 'Precio según modelo');
  function diagIssues() {
    const list = forDev(TF.dg.dev);
    if (TF.dg.id && !list.some((p) => p.id === TF.dg.id)) TF.dg.id = null;
    return list.map((p) => `<button type="button" class="issue" data-a="dg-issue" data-id="${esc(p.id)}" aria-pressed="${TF.dg.id === p.id}"><span class="ii">${ic(repIc(p))}</span>${esc(p.name)}</button>`).join('')
      + `<button type="button" class="issue" data-a="dg-issue" data-id="otro" aria-pressed="${TF.dg.id === 'otro'}"><span class="ii">${ic('chat')}</span>Otra falla</button>`;
  }
  function diagMsg() {
    const p = repairs().find((x) => x.id === TF.dg.id), m = String(TF.dg.model || '').trim();
    return `Hola, quiero cotizar una reparación en ${S().name || 'Orange'}.\nEquipo: ${TF.dg.dev}\nFalla: ${p ? p.name : 'Otra (te cuento)'}${m ? '\nMarca y modelo: ' + m : ''}`;
  }
  function diagOut() {
    if (!TF.dg.id) return `<div class="diag-swap"><div class="diag-empty"><img class="stk" src="${STK('duda')}" alt=""><b style="color:var(--text);font-size:18px">¿Qué le pasa a tu ${esc(TF.dg.dev.toLowerCase())}?</b><span>Elige la falla y te decimos qué incluye la reparación.</span></div></div>`;
    const p = repairs().find((x) => x.id === TF.dg.id);
    const name = p ? p.name : 'Otra falla', sub = p ? p.sub : 'Cuéntanos qué pasa y te orientamos.';
    return `<div class="diag-swap"><img class="stk" src="${STK(p ? 'emocion' : 'celular')}" alt="">
      <h3>${esc(name)}${p && p.pending ? '<span class="tbc" title="Precio por confirmar con la tienda">por confirmar</span>' : ''}</h3><p class="ds">${esc(sub)}</p>
      <div class="meta"><span class="chip hot">${ic('tag')} ${esc(p ? priceLbl(p) : 'Requiere diagnóstico')}</span>${p && p.time ? `<span class="chip">${ic('clock')} ${esc(p.time)}</span>` : ''}<span class="chip">${ic(DEVS.find((d) => d[0] === TF.dg.dev)[1])} ${esc(TF.dg.dev)}</span></div>
      ${p && (p.perks || []).length ? `<ul>${p.perks.map((x) => `<li>${ic('check')}<span>${esc(x)}</span></li>`).join('')}</ul>` : ''}
      <div class="dg-ctas"><a class="btn block" id="dg-wa" target="_blank" rel="noopener" href="${esc(waUrl(diagMsg(), true))}">${ic('wa')} ${esc(S().texts.dgWa || 'Cotizar por WhatsApp')}</a>
      <button type="button" class="btn-soft block" data-t="asis-from" data-dev="${esc(TF.dg.dev)}" data-id="${esc(TF.dg.id)}">${ic('chat')} ${esc(S().texts.asisCta || 'Diagnosticar con el asistente')}</button></div>
      ${S().texts.asisCtaNote ? `<p class="dg-alt">${esc(String(S().texts.asisCtaNote).replace(/\s*¿Prefieres hablar con alguien\?\s*$/, ''))}</p>` : ''}</div>`;
  }
  function secDiag() {
    if (!repairs().length) return '';
    const di = DEVS.findIndex((d) => d[0] === TF.dg.dev);
    return `<section class="sec diag" id="diagnostico"><div class="wrap">${secHead('diagnostico')}
      <div class="diag-box" data-r><div class="diag-in">
        <p class="diag-lbl" id="dg-l1"><b>1</b>Tu equipo</p>
        <div class="devs" role="radiogroup" aria-labelledby="dg-l1" style="--i:${di}"><span class="pill-ind" aria-hidden="true"></span>${DEVS.map(([d, i]) => `<button type="button" class="dev" role="radio" aria-checked="${TF.dg.dev === d}" tabindex="${TF.dg.dev === d ? 0 : -1}" data-a="dg-dev" data-d="${d}">${ic(i)}${d}</button>`).join('')}</div>
        <p class="diag-lbl"><b>2</b>¿Qué falla?</p>
        <div class="issues" id="dg-issues">${diagIssues()}</div></div>
        <div class="diag-out" id="dg-out" aria-live="polite">${diagOut()}</div></div>
      ${S().texts.plansNote ? `<p class="plans-note" data-r>${esc(S().texts.plansNote)} <a class="y" target="_blank" rel="noopener" href="${esc(waUrl('Hola, mi equipo tiene una falla que no aparece en la página.', true))}">Escríbenos por WhatsApp</a>.</p>` : ''}</div></section>`;
  }

  /* proceso: vista explotada en 3D. El celular estrellado se desarma (diagnóstico), cambia la pieza (reparación)
     y se vuelve a armar como nuevo (entrega). fx.js marca el paso activo; sin animaciones se ve armado y listo. */
  function secProceso() {
    const steps = (S().steps || []).filter(Boolean).slice(0, 4).map(two);
    if (!steps.length) return '';
    const cracks = ['M60 120 L95 170 L80 215 L120 260', 'M95 170 L150 185 L175 150', 'M80 215 L40 250 L30 300', 'M120 260 L170 300 L160 360 L200 400', 'M120 260 L90 320 L110 380', 'M150 185 L200 210'];
    const crk = `<svg class="pp-cracks" viewBox="0 0 240 470" preserveAspectRatio="none">${cracks.map((d) => `<path d="${d}"/>`).join('')}</svg>`;
    return `<section class="sec proc" id="proceso"><div class="wrap">${secHead('proceso')}
      <div class="proc-grid"><div class="proc-phone-wrap v2" aria-hidden="true">${ppCapas(crk)}</div>
      <ol class="steps" id="steps"><span class="rail" aria-hidden="true"></span>${steps.map(([t, d], i) => `<li class="step${i ? '' : ' on'}" data-s="${i + 1}"><span class="num">${String(i + 1).padStart(2, '0')}</span><div><h3>${esc(t)}</h3>${d ? `<p>${esc(d)}</p>` : ''}</div></li>`).join('')}</ol></div></div></section>`;
  }
  // capas: cuerpo, placa, batería, pantalla y cristal (roto y nuevo); etiquetas editables en Apariencia › Textos de secciones
  function ppCapas(crk) {
    // «-» en una línea deja esa etiqueta vacía sin recorrer las demás
    const x = T('proceso'), tg = [0, 1, 2, 3].map((i) => { const v = String(((x.tags || [])[i]) || '').trim(); return v === '-' ? '' : v; });
    // paso 1 (cotización): conversación de WhatsApp en la pantalla; editable en Apariencia › Textos de secciones
    const cm = (x.chat || []).map((v) => String(v || '').trim()).filter(Boolean).slice(0, 2);
    const chat = cm.length ? `<div class="x-chat"><div class="xc-h">${ic('wa')}<b>${esc(S().name || 'Orange')}</b></div>${cm.map((m, i) => `<p class="xb ${i ? 'them' : 'me'}">${esc(m)}</p>`).join('')}</div>` : '';
    const board = `<svg viewBox="0 0 90 185" preserveAspectRatio="none"><g fill="none" stroke="currentColor" stroke-width=".8" opacity=".75"><path d="M10 20 H40 V50 H70"/><path d="M15 70 H55 V95"/><path d="M20 120 H65 V150 H30"/><path d="M75 30 V120"/></g><rect x="22" y="38" width="26" height="26" rx="3"/><rect x="52" y="78" width="18" height="14" rx="2"/><rect x="14" y="132" width="20" height="20" rx="2"/><rect x="55" y="140" width="14" height="22" rx="2"/></svg>`;
    return `<div class="pp v2" id="pp" data-step="0" data-v="2"><div class="x-stage">
      <div class="x-l x-back"><span class="x-cam"></span></div>
      <div class="x-l x-board">${board}</div>
      <div class="x-l x-bat"><div>${ic('battery')}<b>${esc(tg[1])}</b></div></div>
      <div class="x-l x-disp"><div class="pp-wall"></div>${chat}<div class="x-ok"><div class="okc">${ic('check')}</div><b>${esc(x.ok || '¡Como nuevo!')}</b><div class="pp-bat">${ic('battery')} 100%</div></div></div>
      <div class="x-l x-glass x-old">${crk}</div>
      <div class="x-l x-glass x-new"></div>
      <span class="x-l x-notch"></span>
    </div>
    ${tg[0] ? `<span class="x-tag t1 bad">${ic('x')} ${esc(tg[0])}</span>` : ''}${tg[1] ? `<span class="x-tag t2">${ic('check')} ${esc(tg[1])}</span>` : ''}${tg[2] ? `<span class="x-tag t3">${ic('check')} ${esc(tg[2])}</span>` : ''}${tg[3] ? `<span class="x-tag t4 new">${ic('wrench')} ${esc(tg[3])}</span>` : ''}
    <span class="pp-glow"></span></div>`;
  }
  TF.setStep = (n) => { const pp = $('#pp'); if (pp) pp.dataset.step = n; $$('#steps .step').forEach((s) => s.classList.toggle('on', +s.dataset.s <= n)); const st = $('#steps'); if (st) st.style.setProperty('--rail', Math.max(0, (n - 1) / Math.max(1, $$('#steps .step').length - 1))); };

  /* reparaciones en tarjetas (página Reparación) */
  // Lista de precios compacta (filas con flecha): cada falla abre el cotizador de arriba con esa falla ya elegida.
  function repairCard(p, i) {
    const priced = p.price > 0;
    return `<button type="button" class="rep-row${p.featured ? ' feat' : ''}" data-a="nw-rep" data-id="${esc(p.id)}" data-r style="--i:${i}"><span class="rr-ic">${ic(repIc(p))}</span>
      <span class="rr-tx"><b>${esc(p.name)}${p.featured ? `<span class="rr-hot">${esc(S().texts.featuredRibbon || 'Lo más pedido')}</span>` : ''}</b>${p.sub ? `<small>${esc(p.sub)}</small>` : ''}</span>
      <span class="rr-pr${priced ? '' : ' ask'}">${esc(priced ? priceLbl(p) : 'Según modelo')}${p.pending ? '<span class="tbc" title="Precio por confirmar con la tienda">por confirmar</span>' : ''}${p.time ? `<small>${esc(p.time)}</small>` : ''}</span>${ic('chevR', 'rr-go')}</button>`;
  }
  function secPlanes(full) {
    const pls = repairs();
    if (!pls.length) return full ? emptyBox('Pronto publicaremos nuestros servicios de reparación.', 'Hola, quiero cotizar una reparación.') : '';
    return `<section class="sec alt sec-planes" id="planes"><div class="wrap">${secHead('planes')}<div class="rep-list${full && pls.length > 6 ? ' short' : ''}" id="rep-list">${pls.map(repairCard).join('')}</div>${full && pls.length > 6 ? `<button type="button" class="btn-soft rep-all" data-a="rep-all">${esc((S().texts.repAll || 'Ver los {n} precios').replace('{n}', pls.length))} ${ic('chevR', 'rot90')}</button>` : ''}</div></section>`;
  }

  /* tienda */
  function prodCard(p) {
    const out = stockN(p) <= 0;
    return `<div class="card ${out ? 'out' : ''}" data-r><div class="ph" data-a="open-product" data-id="${p.id}" role="button" tabindex="0" aria-label="Ver ${esc(p.name)}">${!out && p.isNew ? '<span class="new">Nuevo</span>' : ''}<img src="${img(p.img)}" alt="${esc(p.name)}" loading="lazy">${out ? '' : `<span class="ph-cta">${ic('plus')}</span>`}</div>
      <div class="bd"><span class="cat">${esc(p.cat)}</span><h4 data-a="open-product" data-id="${p.id}">${esc(p.name)}</h4><div class="pr${p.price > 0 ? '' : ' ask'}">${p.price > 0 ? money(p.price) : 'Consultar precio'}</div>${stockCard(p)}
      <div class="row">${p.price > 0 ? `<button class="btn sm" data-a="add" data-id="${p.id}" ${out ? 'disabled' : ''}>${ic('cart')} ${out ? 'Agotado' : 'Agregar'}</button>` : `<a class="btn sm" target="_blank" rel="noopener" href="${askPriceUrl(p)}">${ic('wa')} Consultar</a>`}
      <a class="btn-soft sm" target="_blank" rel="noopener" title="Pedir información" aria-label="Pedir información de ${esc(p.name)} por WhatsApp" href="${esc(waUrl('Hola, quiero información de: ' + p.name))}">${ic('wa')}</a></div></div></div>`;
  }
  function listProducts(full) {
    let list = DB.data.products.filter((p) => p.active);
    if (full) {
      if (TF.cat !== 'Todos') list = list.filter((p) => p.cat === TF.cat);
      // por palabras: «funda iphone» encuentra la funda que dice «para iPhone»; sin acentos y sin importar plural/singular
      const words = norm(TF.q || '').split(/[^a-z0-9ñ]+/).filter((w) => w.length > 1 && !['de', 'la', 'el', 'para', 'con', 'y', 'los', 'las', 'un', 'una'].includes(w)).map((w) => (w.length > 4 ? w.replace(/(es|s)$/, '') : w));
      const SYN = { protector: 'mica', auricular: 'audifono', cargador: 'cable', bocinita: 'bocina', bateria: 'power', carcasa: 'funda', cubierta: 'funda' };
      const hit = (p, ws) => { const hay = norm(p.name + ' ' + p.cat + ' ' + p.desc); return ws.every((w) => hay.includes(w) || (SYN[w] && hay.includes(SYN[w]))); };
      if (words.length) {
        let r = list.filter((p) => hit(p, words));
        // «funda iphone 13»: si no hay nada exacto, se busca sin los números de modelo (resultado cercano)
        const sinNum = words.filter((w) => !/\d/.test(w)), sinPant = sinNum.filter((w) => w !== 'pantalla');
        if (!r.length && sinNum.length && sinNum.length < words.length) r = list.filter((p) => hit(p, sinNum));
        if (!r.length && sinPant.length && sinPant.length < sinNum.length) r = list.filter((p) => hit(p, sinPant));
        list = r;
      }
      // los de «Consultar precio» (0) van al final en ambos órdenes
      const key = (p) => (p.price > 0 ? p.price : null);
      if (TF.sort === 'menor' || TF.sort === 'mayor') list.sort((a, b) => { const x = key(a), y = key(b); if (x === null || y === null) return (x === null) - (y === null); return TF.sort === 'menor' ? x - y : y - x; });
    } else list = list.filter((p) => p.featured).slice(0, 4);
    return list;
  }
  // aviso amable cuando una sección todavía no tiene contenido (la página nunca se ve rota)
  const emptyBox = (msg, wa) => `<section class="sec"><div class="wrap"><div class="empty-box" data-r><img src="${STK('duda')}" alt=""><p>${esc(msg)}</p><a class="btn" target="_blank" rel="noopener" href="${esc(waUrl(wa))}">${ic('wa')} Escríbenos por WhatsApp</a></div></div></section>`;
  // Sin resultados: se ofrece WhatsApp con lo buscado ya escrito (puede que sí lo tengamos en el local).
  function gridEmpty() {
    const q = String(TF.q || '').trim(), cat = TF.cat !== 'Todos' ? TF.cat : '';
    const msg = q ? `Hola, busco ${q}${cat ? ' (' + lc(cat) + ')' : ''}. ¿Lo tienen?` : cat ? `Hola, ¿qué tienen en ${lc(cat)}?` : 'Hola, busco un producto que no encuentro en la tienda.';
    return `<div class="empty-msg" style="grid-column:1/-1"><img class="stk" src="${STK('duda')}" alt=""><p>${q ? `No encontramos «${esc(q)}» en la tienda en línea, pero puede que sí lo tengamos en el local.` : 'Por ahora no hay productos en esta categoría.'}</p>
      <a class="btn sm" target="_blank" rel="noopener" href="${esc(waUrl(msg))}">${ic('wa')} ${q ? 'Preguntar por «' + esc(q.length > 24 ? q.slice(0, 24) + '…' : q) + '»' : 'Preguntar por WhatsApp'}</a></div>`;
  }
  const gridHtml = (full) => listProducts(full).map(prodCard).join('') || gridEmpty();
  const lc = (c) => { const s = String(c || ''); return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s; };
  // Categorías como mosaicos con ilustración (en el inicio enlazan a la tienda; en la tienda filtran).
  const catArt = (c) => okImg((S().catArt || {})[c]) || 'assets/prod/accesorios.svg';
  // Si la foto externa no carga, se cambia por la ilustración local (nunca un icono roto).
  document.addEventListener('error', (e) => { const t = e.target; if (t && t.tagName === 'IMG' && t.classList.contains('ph')) { t.classList.remove('ph'); t.src = 'assets/prod/accesorios.svg'; } }, true);
  // Foto real (no ilustración .svg): se recorta en círculo para que todas se vean parejas.
  const catImg = (c) => { const u = catArt(c); return `<img src="${esc(u)}" alt="" loading="lazy" draggable="false"${/\.svg(\?|$)/i.test(u) ? '' : ' class="ph"'}>`; };
  const catsHtml = (full) => (full ? ['Todos'] : []).concat(DB.data.categories).map((c) => {
    const inner = c === 'Todos' ? `<span class="all">${ic('grid')}</span>${esc(c)}` : `${catImg(c)}${esc(c)}`;
    return full ? `<button type="button" class="cat-t ${TF.cat === c ? 'on' : ''}" data-a="cat" data-c="${esc(c)}" aria-pressed="${TF.cat === c}">${inner}</button>` : `<a class="cat-t" href="#/tienda/${encodeURIComponent(c)}" draggable="false">${inner}</a>`;
  }).join('');
  // Riel horizontal con flechas (computadora) y desvanecido en las orillas; ver initRail.
  const rail = (id, label, inner, cls) => `<div class="hrail hrail-${cls}" data-r><button type="button" class="hr-btn prev" aria-controls="${id}" aria-label="${esc(label)} anteriores" hidden>${ic('chevL')}</button>
      <div class="hr-t ${cls}" id="${id}" role="group" aria-label="${esc(label)}">${inner}</div>
      <button type="button" class="hr-btn next" aria-controls="${id}" aria-label="${esc(label)} siguientes" hidden>${ic('chevR')}</button></div>`;
  // Tienda sin catálogo en línea: cada categoría abre el WhatsApp de accesorios con la pregunta ya escrita
  // («¿tienen fundas para mi Samsung A32?»). El modelo es opcional y se agrega a todos los enlaces al escribirlo.
  function askMsg(c) {
    const x = S().texts || {}, m = String(TF.askModel || '').trim();
    const t = m ? (x.shopAskMsg || 'Hola, ¿tienen {categoria} para mi {modelo}?') : (x.shopAskMsgNoModel || 'Hola, ¿tienen {categoria}? ¿Qué opciones y precios manejan?');
    return t.replace(/\{categoria\}/gi, () => lc(c)).replace(/\{modelo\}/gi, () => m); // función: el texto del cliente no se interpreta ($&, $1…)
  }
  const askCat = (c) => `<a class="cat-t ask" target="_blank" rel="noopener" draggable="false" data-ask="${esc(c)}" href="${esc(waUrl(askMsg(c)))}">${catImg(c)}<span class="ask-n">${esc(c)}</span><span class="ask-go">${ic('wa')} Preguntar</span></a>`;
  function shopAsk(full) {
    const x = Object.assign({ k: 'Modelo de tu celular (opcional)', t: 'Pregúntanos por WhatsApp', s: 'Estamos subiendo el catálogo. Elige una categoría y te decimos qué tenemos para tu equipo, con precio y disponibilidad.' }, (S().texts || {}).shopAsk);
    const cats = DB.data.categories.map(askCat).join('');
    return `<section class="sec sheet on-paper shop-ask${full ? ' full' : ''}" id="tienda"><div class="wrap">${full ? '' : secHead('tienda')}
      <div class="ask-box" data-r><img class="stk" src="${STK('celular')}" alt=""><div class="ask-tx"><h3>${esc(x.t)}</h3><p>${esc(x.s)}</p></div>
        <div class="ask-model"><label for="s-model">${esc(x.k)}</label><input id="s-model" type="text" autocomplete="off" maxlength="40" placeholder="Ej. Samsung A32" value="${esc(TF.askModel || '')}"></div></div>
      ${full ? `<div class="ask-grid" id="ask-grid" data-r>${cats}</div>` : rail('ask-grid', 'Categorías', cats, 'cats')}
      <p class="ask-alt" data-r>¿No ves lo que buscas? <a class="y" target="_blank" rel="noopener" href="${esc(waUrl('Hola, busco un accesorio. ¿Me ayudan?'))}">Escríbenos por WhatsApp</a>.</p></div></section>`;
  }
  function secTienda(full) {
    const cats = ['Todos'].concat(DB.data.categories);
    if (!cats.includes(TF.cat)) TF.cat = 'Todos';
    if (!hasShop()) return DB.data.categories.length ? shopAsk(full) : (full ? emptyBox('Estamos preparando la tienda en línea. Mientras tanto, pregúntanos por lo que buscas.', 'Hola, quiero saber qué productos tienen disponibles.') : '');
    const feat = full ? '' : listProducts(false);
    return `<section class="sec sheet on-paper${full ? ' full' : ''}" id="tienda"><div class="wrap">${full ? '' : secHead('tienda', `<a class="btn-soft" href="#/tienda" data-r>Ver toda la tienda ${ic('arrow', 'ico-go')}</a>`)}
      ${rail('tabs', 'Categorías', catsHtml(full), 'cats')}
      ${full ? `<div class="shop-tools"><label class="search">${ic('search')}<input id="s-q" type="search" placeholder="Buscar micas, cargadores, fundas…" value="${esc(TF.q || '')}" aria-label="Buscar productos"></label>
      <select id="s-sort" aria-label="Ordenar"><option value="">Más relevantes</option><option value="menor" ${TF.sort === 'menor' ? 'selected' : ''}>Menor precio</option><option value="mayor" ${TF.sort === 'mayor' ? 'selected' : ''}>Mayor precio</option></select></div>` : ''}
      ${full || feat.length ? `<div class="grid4" id="grid">${full ? gridHtml(true) : feat.map(prodCard).join('')}</div>` : ''}</div></section>`;
  }

  /* «Lo nuevo»: carrusel deslizable justo debajo de la portada con productos y reparaciones marcados como «Nuevo»
     (patrón de riel horizontal con snap de tiendas como Mercado Libre / Material «carousel»; sin autoavance) */
  function nuevos() {
    const prods = DB.data.products.filter((p) => p.active && p.isNew && p.stock > 0).map((p) => ({ t: 'p', p }));
    const reps = repairs().filter((p) => p.isNew).map((p) => ({ t: 'r', p }));
    return reps.concat(prods).slice(0, 12);
  }
  function nwCard({ t, p }) {
    const x = S().texts || {};
    if (t === 'r') return `<button type="button" class="nw-card" data-a="nw-rep" data-id="${esc(p.id)}"><span class="nw-ph rep"><img src="${esc(artOf(p))}" alt="" loading="lazy"></span>
      <span class="nw-bd"><span class="nw-tag">${esc(x.nwRep || 'Nuevo servicio')}</span><b>${esc(p.name)}</b><span class="nw-pr">${esc(priceLbl(p))}</span></span></button>`;
    return `<button type="button" class="nw-card" data-a="open-product" data-id="${esc(p.id)}"><span class="nw-ph"><img src="${img(p.img)}" alt="" loading="lazy"></span>
      <span class="nw-bd"><span class="nw-tag">${esc(x.nwProd || 'Nuevo')} · ${esc(p.cat)}</span><b>${esc(p.name)}</b><span class="nw-pr">${p.price > 0 ? money(p.price) : 'Consultar precio'}</span></span></button>`;
  }
  function secNuevos() {
    const list = nuevos();
    if (!list.length) return '';
    // las flechas se generan siempre que haya 2 o más y se muestran solo si el riel se desborda (initNuevos)
    const nm = artImg('nuevos', STK('sorpresa'));
    return `<section class="sec nw" id="lo-nuevo"><div class="wrap"><img class="nw-m${isStk(nm) ? ' is-stk' : ''}" src="${esc(nm)}" alt="" loading="lazy" decoding="async" data-r>${secHead('nuevos', list.length > 1 ? `<div class="nw-nav" data-r hidden><button type="button" aria-controls="nw-track" aria-label="Anterior">${ic('chevL')}</button><button type="button" aria-controls="nw-track" aria-label="Siguiente">${ic('chevR')}</button></div>` : '')}
      <div class="nw-track hr-t" id="nw-track" role="group" aria-label="${esc(T('nuevos').t || 'Lo nuevo')}" data-r>${list.map(nwCard).join('')}</div></div></section>`;
  }
  function initNuevos() {
    const tr = $('#nw-track'), nav = $('.nw-nav'); if (!tr) return;
    const [prev, next] = nav ? $$('button', nav) : [];
    initRail(tr, prev, next, nav);
  }
  /* Rieles horizontales (categorías, «Lo nuevo», novedades). En celular: deslizamiento táctil nativo con snap.
     En computadora: flechas (deshabilitadas en los extremos), trackpad/rueda horizontal (Lenis no la toma),
     Mayús + rueda, arrastre con el mouse (soltar tras arrastrar no dispara el clic) y teclado (← → Inicio Fin).
     Las orillas se desvanecen mientras haya más contenido de ese lado (clases at-s / at-e en el riel). */
  const RAILS = []; // filas activas con su listener de resize (en cada ruta se sueltan las que salieron de la página)
  function initRail(tr, prev, next, nav, opt) {
    if (!tr || tr._rail) return; tr._rail = true;
    const o = opt || {};
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-fx');
    const gap = () => parseFloat(getComputedStyle(tr).columnGap) || 12;
    const pad = () => parseFloat(getComputedStyle(tr).scrollPaddingLeft) || 0;
    const items = () => Array.from(tr.children);
    // el elemento con foco (teclado) queda completo, lejos de las flechas y del desvanecido de las orillas
    const inView = (c, m) => { const a = c.getBoundingClientRect(), b = tr.getBoundingClientRect(); if (a.left < b.left + m) tr.scrollLeft -= b.left + m - a.left; else if (a.right > b.right - m) tr.scrollLeft += a.right - (b.right - m); };
    tr.addEventListener('focusin', (e) => { const c = [...tr.children].find((x) => x.contains(e.target)); if (c) inView(c, 56); });
    // al llegar por un enlace a una categoría, su chip activo se ve desde el inicio
    requestAnimationFrame(() => { const on = tr.querySelector(':scope > .on'); if (on) inView(on, 16); });
    const upd = () => {
      if (!document.body.contains(tr)) { window.removeEventListener('resize', upd); return; }
      const max = tr.scrollWidth - tr.clientWidth, x = tr.scrollLeft, over = max > 2;
      tr.classList.toggle('over', over); tr.classList.toggle('at-s', x <= 2); tr.classList.toggle('at-e', x >= max - 2);
      if (nav) nav.hidden = !over;
      [prev, next].forEach((b, i) => { if (!b) return; if (!nav) b.hidden = !over; b.disabled = i ? x >= max - 2 : x <= 2; });
    };
    // una «página»: las tarjetas completas que caben (mínimo una)
    const page = () => { const c = tr.firstElementChild, w = c ? c.offsetWidth + gap() : 200; return o.loop ? tr.clientWidth + gap() : Math.max(w, Math.floor((tr.clientWidth - pad()) / w) * w); };
    const go = (d) => tr.scrollBy({ left: d * page(), behavior: still() ? 'auto' : 'smooth' });
    if (prev && !o.loop) prev.addEventListener('click', () => go(-1));
    if (next && !o.loop) next.addEventListener('click', () => go(1));
    // trackpad horizontal: que lo desplace el navegador (Lenis lo tomaría como scroll vertical de la página)
    tr.addEventListener('wheel', (e) => {
      if (tr.scrollWidth <= tr.clientWidth + 2) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.lenisStopPropagation = true; return; }
      if (e.shiftKey && e.deltaY) { e.preventDefault(); e.lenisStopPropagation = true; tr.scrollLeft += e.deltaY; }
    }, { passive: false });
    // arrastre con el mouse (en táctil el navegador ya desliza)
    let id = null, sx = 0, sl = 0, moved = false;
    tr.addEventListener('dragstart', (e) => e.preventDefault());
    tr.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || tr.scrollWidth <= tr.clientWidth + 2) return;
      id = e.pointerId; sx = e.clientX; sl = tr.scrollLeft; moved = false;
    });
    tr.addEventListener('pointermove', (e) => {
      if (id !== e.pointerId) return;
      const dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 6) { moved = true; try { tr.setPointerCapture(id); } catch (_) {} tr.classList.add('drag'); }
      if (moved) { e.preventDefault(); tr.scrollLeft = sl - dx; }
    });
    const end = (e) => {
      if (id !== e.pointerId) return; id = null;
      if (!moved) return;
      tr._dragged = true; setTimeout(() => { tr._dragged = false; }, 60);
      // se acomoda a la tarjeta más cercana con el mismo movimiento suave y después vuelve el snap
      const x = tr.scrollLeft + pad(), its = items();
      let best = 0; its.forEach((c) => { if (Math.abs(c.offsetLeft - x) < Math.abs(its[best].offsetLeft - x)) best = its.indexOf(c); });
      const left = its[best] ? Math.max(0, its[best].offsetLeft - pad()) : tr.scrollLeft;
      tr.scrollTo({ left, behavior: still() ? 'auto' : 'smooth' });
      setTimeout(() => tr.classList.remove('drag'), still() ? 0 : 380);
    };
    tr.addEventListener('pointerup', end); tr.addEventListener('pointercancel', end);
    // al soltar tras arrastrar no se abre la tarjeta ni el enlace
    tr.addEventListener('click', (e) => { if (tr._dragged) { e.preventDefault(); e.stopPropagation(); tr._dragged = false; } }, true);
    // teclado: con el foco en una tarjeta, ← → pasan a la anterior/siguiente; Inicio y Fin a los extremos
    tr.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) || e.altKey || e.ctrlKey || e.metaKey) return;
      const its = items(), cur = its.findIndex((c) => c === e.target || c.contains(e.target));
      if (cur < 0) return;
      const n = e.key === 'Home' ? 0 : e.key === 'End' ? its.length - 1 : cur + (e.key === 'ArrowRight' ? 1 : -1);
      const el = its[Math.max(0, Math.min(its.length - 1, n))]; if (!el || el === its[cur]) return;
      e.preventDefault();
      const f = el.matches('a,button,[tabindex]') ? el : el.querySelector('a,button,[tabindex]');
      if (f) { f.focus({ preventScroll: true }); el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: still() ? 'auto' : 'smooth' }); }
    });
    tr.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd, { passive: true }); RAILS.push({ tr, upd });
    $$('img', tr).forEach((im) => { if (!im.complete) im.addEventListener('load', upd, { once: true }); });
    upd(); requestAnimationFrame(upd);
  }
  function initRails() {
    for (let i = RAILS.length - 1; i >= 0; i--) if (!document.body.contains(RAILS[i].tr)) { window.removeEventListener('resize', RAILS[i].upd); RAILS.splice(i, 1); }
    // tras «Pausar/Activar animaciones» (recarga): el foco vuelve al mismo botón
    // viene de una tarjeta de «Lo nuevo» del inicio: baja al resultado del cotizador con la falla ya elegida
    try { if (sessionStorage.getItem('tf_dgscroll')) { sessionStorage.removeItem('tf_dgscroll'); setTimeout(() => { const o = $('#dg-out') || $('#diagnostico'); if (o) (TF.fx ? TF.fx.scrollTo(o) : o.scrollIntoView({ block: 'start' })); }, 350); } } catch (e) {}
    try { if (sessionStorage.getItem('tf_qfocus')) { sessionStorage.removeItem('tf_qfocus'); setTimeout(() => { const q = $('[data-a="quieto"]'); if (q) { q.scrollIntoView({ block: 'center' }); q.focus({ preventScroll: true }); } }, 400); } } catch (e) {}
    $$('.hrail').forEach((r) => initRail($('.hr-t', r), $('.hr-btn.prev', r), $('.hr-btn.next', r)));
    initNuevos();
    const car = $('#car-track'); if (car) initRail(car, null, null, null, { loop: true });
  }
  // tarjeta de servicio nuevo: abre el cotizador con esa falla ya elegida
  function nwRep(id) {
    const p = repairs().find((x) => x.id === id); if (!p) return;
    const dev = DEVS.map((d) => d[0]).find((d) => !Array.isArray(p.devices) || !p.devices.length || p.devices.some((x) => norm(x).slice(0, 5) === norm(d).slice(0, 5))) || TF.dg.dev;
    TF.dg.dev = dev; TF.dg.id = id;
    const sec = $('#diagnostico');
    if (!sec) { try { sessionStorage.setItem('tf_dgscroll', '1'); } catch (e) {} location.hash = '#/reparacion'; return; }
    sec.outerHTML = secDiag();
    const o = $('#dg-out') || $('#diagnostico');
    if (o) { (TF.fx ? TF.fx.scrollTo(o) : o.scrollIntoView({ block: 'start' })); o.tabIndex = -1; o.focus({ preventScroll: true }); } // el foco va al resultado, no se queda en la lista
  }

  /* novedades */
  const activePosts = () => DB.data.posts.filter((p) => p.active).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  function secNovedades() {
    const posts = activePosts();
    if (!posts.length) return '';
    return `<section class="sec" id="novedades"><div class="wrap">${secHead('novedades', `<a class="btn-soft" href="#/novedades" data-r>Ver todas ${ic('arrow', 'ico-go')}</a>`)}
      <div class="car" id="car" data-r><div class="car-track" id="car-track">${posts.map((p, i) => `
        <a class="slide" href="#/noticia/${esc(p.id)}"><img src="${img(p.cover)}" alt="" ${i ? 'loading="lazy"' : ''}><div class="in"><h3 class="display">${esc(p.title)}</h3><p>${esc(p.excerpt)}</p><span class="more">Leer más ${ic('arrow')}</span></div><span class="idx mono">${String(i + 1).padStart(2, '0')} / ${String(posts.length).padStart(2, '0')}</span></a>`).join('')}</div>
        ${posts.length > 1 ? `<div class="car-nav"><button data-a="car" data-d="-1" aria-label="Anterior">${ic('chevL')}</button><button data-a="car" data-d="1" aria-label="Siguiente">${ic('chevR')}</button></div>` : ''}</div>
      ${posts.length > 1 ? `<div class="dots" id="dots">${posts.map((_, i) => `<button data-a="car-go" data-i="${i}" class="${i ? '' : 'on'}" aria-label="Novedad ${i + 1}"></button>`).join('')}</div>` : ''}</div></section>`;
  }
  function postsGrid() {
    const posts = activePosts();
    if (!posts.length) {
      // estado vacío digno: qué habrá aquí y a dónde ir mientras tanto (Facebook, WhatsApp, tienda)
      const x = Object.assign({ t: 'Pronto, novedades', s: 'Aquí publicaremos lo que va llegando a la tienda y consejos para cuidar tu equipo. Mientras tanto, síguenos en Facebook o pregúntanos por WhatsApp.' }, (S().texts || {}).newsEmpty), fb = safeUrl(S().facebook);
      return `<section class="sec news-empty"><div class="wrap"><div class="empty-box" data-r><img src="${STK('lentes')}" alt=""><h2 class="display">${esc(x.t)}</h2><p>${esc(x.s)}</p>
        <div class="btns">${fb ? `<a class="btn" target="_blank" rel="noopener" href="${esc(fb)}">${ic('fb')} ${esc(fbTx())}</a>` : ''}<a class="${fb ? 'btn-soft' : 'btn'}" target="_blank" rel="noopener" href="${esc(waUrl('Hola, ¿qué novedades tienen?'))}">${ic('wa')} Pregúntanos por WhatsApp</a><a class="btn-soft" href="#/tienda">Ver la tienda</a></div></div></div></section>`;
    }
    return `<section class="sec"><div class="wrap"><div class="posts">${posts.map((p) => `<a class="pcard" data-r href="#/noticia/${esc(p.id)}"><div class="pi"><img src="${img(p.cover)}" alt="" loading="lazy"></div><div class="pb"><div class="pt"><time>${fmtDate(p.date)}</time></div><h3>${esc(p.title)}</h3><p>${esc(p.excerpt)}</p></div></a>`).join('')}</div>${fbUrl() ? `<div class="news-fb" data-r><p>${esc(fbNote())}</p><a class="fb-btn" target="_blank" rel="noopener" href="${esc(fbUrl())}">${ic('fb')} ${esc(fbTx())}</a></div>` : ''}</div></section>`;
  }

  // Taller en mosaico (bento): la primera ocupa el doble. Solo aparece si el administrador agrega fotos.
  function secInstalaciones() {
    if (!DB.data.facilities.length) return '';
    return `<section class="sec alt" id="instalaciones"><div class="wrap">${secHead('instalaciones')}
      <div class="bento">${DB.data.facilities.map((f, i) => {
        const L = facLink(f), inner = `<div class="fac-img" data-par><img src="${img(f.img)}" alt="${esc(f.name)}" loading="lazy" decoding="async"></div><div class="in"><span class="fac-ic">${ic(f.icon || 'wrench')}</span><div><h4>${esc(f.name)}</h4><p>${esc(f.desc)}</p><span class="fac-go">${L.type === 'tienda' ? 'Ir a la tienda' : (facPhotos(f).length > 1 ? 'Ver galería · ' + facPhotos(f).length + ' fotos' : 'Ver foto')} ${ic('arrow')}</span></div></div>`;
        return L.type === 'tienda' ? `<a class="fac${i === 0 ? ' big' : ''}" href="#/tienda${L.cat ? '/' + encodeURIComponent(L.cat) : ''}">${inner}</a>` : `<button type="button" class="fac${i === 0 ? ' big' : ''}" data-a="gal" data-id="${esc(f.id)}" aria-label="Ver fotos de ${esc(f.name)}">${inner}</button>`;
      }).join('')}</div></div></section>`;
  }
  // A dónde lleva cada área: galería de fotos o sección de la tienda.
  function facLink(f) {
    const cats = DB.data.categories || [];
    if (f.link === 'tienda') return { type: 'tienda', cat: cats.includes(f.linkCat) ? f.linkCat : '' };
    return { type: 'galeria' };
  }
  const facPhotos = (f) => [f.img].concat(f.gallery || []).filter((u, i, a) => okImg(u) && a.indexOf(u) === i);
  /* visor de fotos accesible (<dialog>: foco atrapado, Esc, Atrás cierra) */
  const LB = { list: [], i: 0, name: '' };
  function lbShow() {
    const d = $('#lb'); if (!d) return;
    const u = LB.list[LB.i], n = LB.list.length;
    d.querySelector('.lb-img').src = okImg(u) || 'assets/prod/accesorios.svg'; d.querySelector('.lb-img').alt = LB.name + ' · foto ' + (LB.i + 1) + ' de ' + n;
    d.querySelector('.lb-cap').textContent = LB.name + (n > 1 ? ' · ' + (LB.i + 1) + ' / ' + n : '');
    d.classList.toggle('one', n < 2);
    [LB.list[(LB.i + 1) % n], LB.list[(LB.i - 1 + n) % n]].forEach((x) => { const p = new Image(); p.src = okImg(x) || ''; });
  }
  function lbOpen(f, list, start) {
    LB.list = list || facPhotos(f); LB.name = f.name; LB.i = Math.min(start || 0, Math.max(0, LB.list.length - 1)); if (!LB.list.length) return;
    let d = $('#lb');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'lb'; d.setAttribute('aria-label', 'Galería de fotos'); d.setAttribute('data-lenis-prevent', '');
      d.innerHTML = `<button type="button" class="lb-x" data-a="lb-close" aria-label="Cerrar galería">${ic('x')}</button><button type="button" class="lb-n lb-p" data-a="lb-prev" aria-label="Foto anterior">‹</button><figure><img class="lb-img" alt=""><figcaption class="lb-cap mono"></figcaption></figure><button type="button" class="lb-n lb-s" data-a="lb-next" aria-label="Foto siguiente">›</button>`;
      d.addEventListener('close', () => { document.documentElement.classList.remove('lb-open'); if (history.state && history.state.lb) history.back(); });
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
      d.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') lbGo(1); else if (e.key === 'ArrowLeft') lbGo(-1); });
      let x0 = 0; d.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
      d.addEventListener('touchend', (e) => { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) lbGo(dx < 0 ? 1 : -1); });
      document.body.appendChild(d);
    }
    lbShow(); document.documentElement.classList.add('lb-open'); history.pushState({ lb: 1 }, ''); d.showModal();
  }
  const lbGo = (dir) => { const n = LB.list.length; if (n < 2) return; LB.i = (LB.i + dir + n) % n; lbShow(); };
  window.addEventListener('popstate', () => { const d = $('#lb'); if (d && d.open) d.close(); });
  function secEntrenadores() {
    if (!DB.data.trainers.length) return '';
    return `<section class="sec" id="entrenadores"><div class="wrap">${secHead('equipo')}
      <div class="trainers">${DB.data.trainers.map((t) => `<div class="tr" data-r><div class="tr-img"><img src="${img(t.img)}" alt="${esc(t.name)}" loading="lazy"></div><div class="bd"><div class="role">${esc(t.role)}</div><h4>${esc(t.name)}</h4><p>${esc(t.bio)}</p>
        <a class="btn-soft sm" target="_blank" rel="noopener" href="${esc(waUrl('Hola, quiero contactar con ' + t.name + ' de ' + S().name + '.'))}">${ic('wa')} Hablar con ${esc(String(t.name).split(' ')[0])}</a></div></div>`).join('')}</div></div></section>`;
  }
  // Fotos del local: miniaturas ligeras con carga diferida; al tocar se abre la foto grande.
  function secTeam() {
    const ph = (S().teamPhotos || []).filter((p) => p && okImg(p.u));
    if (!ph.length) return '';
    return `<section class="sec team" id="team"><div class="wrap">${secHead('team')}
      <div class="team-grid">${ph.slice(0, 8).map((p, i) => `<button type="button" class="team-i" data-a="team-lb" data-i="${i}" aria-label="${i === 7 && ph.length > 8 ? 'Ver todas las fotos (' + ph.length + ')' : 'Ver foto ' + (i + 1) + ' de ' + ph.length + (p.a ? ': ' + esc(p.a) : '')}"><img src="${img(p.t || p.u)}" alt="${esc(p.a || '')}" loading="lazy" decoding="async">${i === 7 && ph.length > 8 ? `<span class="team-more">+${ph.length - 7}<small>Ver todas</small></span>` : ''}</button>`).join('')}</div></div></section>`;
  }
  // Dos WhatsApp: tienda (settings.wa) y reparaciones (settings.waRepair). Número legible a partir del guardado.
  const fmtTel = (n) => { const d = String(n || '').replace(/\D/g, '').slice(-10); return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d; };
  const waRows = () => { const s = S(); return [[fmtTel(s.wa), 'Fundas y accesorios', false, 'Hola, quiero información de un accesorio.']].concat(s.waRepair && s.waRepair !== s.wa ? [[fmtTel(s.waRepair), 'Cotizaciones y reparaciones', true, 'Hola, quiero cotizar una reparación.']] : []); };
  // Facebook (la única red del negocio): enlace y texto editables desde el panel; si no hay dirección válida no se muestra
  const fbUrl = () => safeUrl(S().facebook);
  const fbTx = () => String((S().texts || {}).fbFollow || '').trim() || 'Síguenos en Facebook';
  const fbNote = () => String((S().texts || {}).fbNote || '').trim() || 'Avisos, ofertas y novedades';
  // Mapa embebido de Google con las coordenadas guardadas (solo números: nunca una URL capturada a mano).
  const mapSrc = () => { const m = String(S().coords || '').match(/^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/); return m ? `https://www.google.com/maps?q=${m[1]},${m[2]}&z=17&output=embed` : ''; };
  function secUbicacion(noHead) {
    const s = S(), st = openStatus();
    return `<section class="sec alt" id="contacto"><div class="wrap">${noHead ? '' : secHead('ubicacion')}
      <div class="loc"><div class="box" data-r><h3>Horarios${s.hoursPending ? '<span class="tbc" title="Horario de ejemplo, por confirmar con la tienda">ejemplo</span>' : ''}</h3>
        ${st && !s.hoursPending ? `<div class="live ${st.open ? 'on' : ''}"><i></i>${esc(st.label)}</div>` : ''}
        <div class="hrs">${s.hours.map((h, i) => `<div class="${st && st.today === i ? 'today' : ''}"><span>${esc(h.d)}</span><span>${esc(h.h)}</span></div>`).join('')}</div>
        <h3 style="margin-top:26px">Contacto</h3>
        <p class="addr">${ic('pin')} <span>${esc(s.address)}${s.addressRef ? `<small>${esc(s.addressRef)}</small>` : ''}</span></p>
        ${s.email ? `<p style="margin-bottom:14px"><a class="y" href="mailto:${esc(s.email)}">${esc(s.email)}</a></p>` : ''}
        <div class="wa-list">${waRows().map(([n, l, rep, msg]) => `<a class="wa-row" target="_blank" rel="noopener" href="${esc(waUrl(msg, rep))}"><span class="wi">${ic('wa')}</span><span><b>${esc(l)}</b><small>${esc(n)}</small></span>${ic('chevR')}</a>`).join('')}</div>
        ${s.waOnly ? `<p class="wa-only">${ic('info')} ${esc(s.waOnly)}</p>` : ''}
        <div class="btns">${fbUrl() ? `<a class="fb-btn" target="_blank" rel="noopener" href="${esc(fbUrl())}">${ic('fb')} ${esc(fbTx())}</a>` : ''}
        ${safeUrl(s.instagram) ? `<a class="btn-soft sm" target="_blank" rel="noopener" href="${esc(safeUrl(s.instagram))}">Instagram</a>` : ''}</div>
        ${s.payments ? `<p class="pay">${ic('coin')} ${esc(s.payments)}</p>` : ''}</div>
        <div class="map${mapSrc() ? ' has-embed' : ''}" data-r>${mapSrc() ? `<iframe class="map-embed" src="${esc(mapSrc())}" title="Mapa: ${esc(s.name)} en ${esc(s.city || '')}" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>` : ''}<div class="map-in"><span class="map-pin">${ic('pin')}</span><h3 class="display">${esc(s.city || '')}</h3><p>${esc(s.address)}</p>${safeUrl(s.mapsUrl) ? `<a class="btn sm" target="_blank" rel="noopener" href="${esc(safeUrl(s.mapsUrl))}">Cómo llegar ${ic('arrow', 'ico-go')}</a>` : ''}</div></div></div></div></section>`;
  }

  // Cifras editables («valor|texto»): el número se anima al aparecer (data-count), salvo los años («desde 2019»
  // no debe pasar por «desde 1956»). Debajo, la calificación de Google con enlace al mapa (sin reseñas inventadas).
  function secStats() {
    const rows = (S().stats || []).map(two).filter((x) => x[0] && x[1]).slice(0, 6);
    if (!rows.length) return '';
    const x = T('stats'), trust = String((S().texts || {}).trust || '').trim(), maps = safeUrl(S().mapsUrl);
    return `<section class="stats"><div class="wrap">${x.k || x.t ? `<div class="stats-h" data-r><span class="kicker"><i class="kdot"></i>${esc(x.k)}</span><h2 class="display split">${esc(x.t)}</h2></div>` : ''}
      <div class="stats-g">${rows.map(([v, l]) => { const m = String(v).match(/^(\D*)(\d+)(.*)$/); const cnt = m && !(+m[2] >= 1900 && +m[2] <= 2100 && !m[1] && !m[3]); const fbl = /facebook/i.test(l) && fbUrl(), lb = l, tg = fbl ? 'a' : 'div'; // la cifra de seguidores lleva a la página
        return `<${tg} class="stat${fbl ? ' stat-fb' : ''}" data-r${fbl ? ` href="${esc(fbl)}" target="_blank" rel="noopener"` : ''}><b class="display"${cnt ? ` data-count="${m[2]}" data-pre="${esc(m[1])}" data-suf="${esc(m[3])}"` : ''}>${esc(v)}</b><span>${esc(lb)}</span></${tg}>`; }).join('')}</div>
      ${trust && maps ? `<a class="trust" data-r target="_blank" rel="noopener" href="${esc(maps)}"><span class="stars" aria-hidden="true">${ic('star').repeat(5)}</span><b>${esc(trust)}</b><span class="tg">Ver en Google ${ic('arrow', 'ico-go')}</span></a>` : ''}</div></section>`;
  }

  const cta = () => {
    const c = S().cta || {};
    if (!c.title && !c.btn) return '';
    const m = artImg('cta', STK('corazon'));
    return `<section class="cta">${ticker(true)}<div class="wrap"><div class="cta-card" data-r><div><h2 class="display split">${esc(c.title)}</h2>${S().texts.cta2 ? `<p class="cta-sub">${esc(S().texts.cta2)}</p>` : ''}${c.btn ? `<a class="btn" target="_blank" rel="noopener" href="${esc(waUrl('Hola, necesito ayuda con mi equipo.', true))}">${ic('wa')} ${esc(c.btn)}</a>` : ''}</div><div class="cta-m${isStk(m) ? ' is-stk' : ''}" aria-hidden="true"><img src="${esc(m)}"${mSrcset(m, '(max-width: 700px) 45vw, 270px')} alt="" loading="lazy"></div></div></div></section>`;
  };
  const ART_KEY = { pagePlanes: 'planes', pageTienda: 'tienda', pageInst: 'instalaciones', pageContacto: 'contacto' };
  /* Encabezado compacto de páginas internas: el contenido es lo primero que se ve. Título moderado y la mascota en
     pequeño con un globo que da la indicación de uso (la descripción editable de la página). */
  const pageHead = (key, fk, ft, fs) => { const k = ART_KEY[key], x = T(key), a = (k && okImg((S().art || {})[k])) || STK('celular'); return phCompact(x.k || fk || '', x.t || ft || '', x.s || fs || '', a); };
  const phCompact = (k, t, tip, a) => `<div class="page-h ph-c"><div class="wrap"><div class="ph-t">${k ? `<span class="kicker" data-h><i class="kdot"></i>${esc(k)}</span>` : ''}<h1 class="display split">${esc(t)}</h1></div>${tip || a ? `<div class="ph-help" data-h>${tip ? `<p class="ph-bub">${esc(tip)}</p>` : ''}${a ? `<img class="ph-m" src="${esc(a)}" alt="" decoding="async">` : ''}</div>` : ''}</div></div>`;
  TF.phCompact = phCompact;

  function pHome() {
    const sc = S().sections;
    // portada → «Lo nuevo» (venta) → anuncio del asistente → cinta con datos breves → proceso; confianza y ubicación antes del llamado final
    return hero() + (sc.nuevos !== false ? secNuevos() : '') + (sc.asisPromo !== false ? secAsisPromo() : '') + ticker() + (sc.proceso ? secProceso() : '') + (sc.tienda ? secTienda(false) : '') + secStats() + (sc.instalaciones ? secInstalaciones() : '') + (sc.team ? secTeam() : '') + (sc.entrenadores ? secEntrenadores() : '') + (sc.ubicacion ? secUbicacion() : '') + (sc.novedades && !activePosts().length ? secNovedades() : '') + cta();
  }
  const pReparacion = () => pageHead('pagePlanes') + secDiag() + secProceso() + secPlanes(true) + secInstalaciones() + secEntrenadores() + cta();
  const pTienda = () => pageHead('pageTienda') + secTienda(true) + cta();
  const pNovedades = () => pageHead('novedades', 'Lo nuevo en Orange', 'Novedades') + postsGrid() + cta();
  const pContacto = () => pageHead('pageContacto') + secUbicacion(true) + secTeam(); // un solo encabezado: el de la página
  function pNoticia(id) {
    const p = DB.data.posts.find((x) => x.id === id && x.active);
    if (!p) return pageHead('_', 'Ups', 'No encontrada') + `<div class="wrap" style="padding:40px 24px"><a class="btn-soft" href="#/">Volver al inicio</a></div>`;
    return `<article class="post"><a class="back" href="#/novedades">${ic('chevL')} Novedades</a><div class="post-meta"><time>${fmtDate(p.date)}</time></div><h1 class="display split">${esc(p.title)}</h1>
      <div class="post-img" data-r><img src="${img(p.cover)}" alt=""></div>${String(p.body || p.excerpt || '').split(/\n\n+/).map((x) => `<p data-r>${esc(x)}</p>`).join('')}
      ${(() => { const rep = /taller|repar|servicio/i.test(norm((p.tag || '') + ' ' + p.title)); return `<div class="btns" style="margin-top:24px"><a class="btn" target="_blank" rel="noopener" href="${esc(waUrl('Hola, vi la nota «' + p.title + '» y quiero más información.', rep))}">${ic('wa')} ${rep ? 'Cotizar por WhatsApp' : 'Pedir información'}</a>${rep ? '<a class="btn-soft" href="#/reparacion">Ver reparaciones</a>' : '<a class="btn-soft" href="#/tienda">Ir a la tienda</a>'}</div>`; })()}${(() => { const all = activePosts(), k = all.findIndex((x) => x.id === p.id), nx = all.length > 1 ? all[(k + 1) % all.length] : null; return nx ? `<a class="post-next" href="#/noticia/${esc(nx.id)}"><span class="pn-img"><img src="${img(nx.cover)}" alt="" loading="lazy"></span><span class="pn-tx"><small>Siguiente nota</small><b>${esc(nx.title)}</b></span>${ic('chevR')}</a>` : ''; })()}${fbUrl() ? `<div class="news-fb post-fb"><p>${esc(fbNote())}</p><a class="fb-btn" target="_blank" rel="noopener" href="${esc(fbUrl())}">${ic('fb')} ${esc(fbTx())}</a></div>` : ''}</article>`;
  }

  /* asistente: la mascota abre atajos (reparar, tienda, precios, otra duda) */
  // Asistente: el botón flotante abre el chat (js/taller.js dibuja la conversación).
  function asistente() {
    const s = S();
    return `<div class="asis" id="asis"><div class="asis-pop" id="asis-pop" data-lenis-prevent role="dialog" aria-label="Asistente de ${esc(s.name)}">${TF.taller ? TF.taller.pop() : ''}</div>
      <span class="asis-peek" aria-hidden="true">¿Te ayudo?</span>
      <button type="button" class="asis-btn" data-a="asis" aria-expanded="false" aria-controls="asis-pop" aria-label="Abrir asistente"><img src="${STK('celular')}" alt=""></button></div>
      <button type="button" class="asis-cart" id="asis-cart" data-a="open-cart" aria-haspopup="dialog" hidden>${ic('cart')}<span class="ac-n" id="asis-cart-n" aria-hidden="true">0</span></button>`;
  }
  function asisToggle(force) {
    const a = $('#asis'); if (!a) return;
    const open = force === undefined ? !a.classList.contains('open') : force;
    a.classList.toggle('open', open); a.classList.remove('peek'); if (!open) document.documentElement.classList.remove('fab-off', 'ftr-in');
    const b = $('.asis-btn', a); if (b) b.setAttribute('aria-expanded', open);
    document.documentElement.classList.toggle('asis-on', open); // en celular el chat ocupa la pantalla: no se desplaza la página de atrás
    asisInert(open);
    if (open) { try { sessionStorage.setItem('tf_asis', '1'); } catch (e) {} if (TF.taller) TF.taller.opened(); }
    else if (a.contains(document.activeElement) && b) b.focus({ preventScroll: true }); // al cerrar, el foco regresa al botón
  }
  // en celular el chat es de pantalla completa (diálogo modal): lo de atrás queda inert para que el Tab no se escape
  function asisInert(open) {
    const full = open && matchMedia('(max-width:560px)').matches;
    $$('#app > .hdr, #app > main, #app > .ftr').forEach((el) => { el.inert = full; });
  }
  // Saludo breve una sola vez por sesión (primera visita), nunca con movimiento reducido. Espera 12 s y no sale
  // si el cotizador o el proceso están a la vista (taparía los pasos o el resultado).
  function asisPeek() {
    try { if (sessionStorage.getItem('tf_asis')) return; sessionStorage.setItem('tf_asis', '1'); } catch (e) { return; }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('no-fx')) return;
    const busy = () => ['#diagnostico', '#proceso'].some((s) => { const el = $(s); if (!el) return false; const r = el.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; });
    TF.timers.push(setTimeout(() => { const a = $('#asis'); if (a && !a.classList.contains('open') && !busy() && !document.documentElement.classList.contains('ov-on')) { a.classList.add('peek'); TF.timers.push(setTimeout(() => a.classList.remove('peek'), 5000)); } }, 12000));
  }
  // Botones flotantes (WhatsApp y asistente): se apartan al bajar leyendo y cuando el pie está a la vista, y vuelven al subir
  // (patrón de Material: el botón flotante no debe tapar el contenido que se está leyendo)
  (() => {
    let ly = 0, tk = false, ftrIn = false;
    const set = () => { const y = window.scrollY; const down = y > ly + 4 && y > 320, up = y < ly - 4; const h = document.documentElement; if (down) h.classList.add('fab-off'); else if (up || y < 320) h.classList.remove('fab-off'); h.classList.toggle('ftr-in', ftrIn && y > 320); ly = y; tk = false; };
    window.addEventListener('scroll', () => { if (!tk) { tk = true; requestAnimationFrame(set); } }, { passive: true });
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { es.forEach((e) => { ftrIn = e.isIntersecting; }); set(); }, { threshold: 0.05 }); TF.watchFtr = () => { io.disconnect(); const f = $('.ftr'); if (f) io.observe(f); }; }
  })();
  // El botón verde de WhatsApp se esconde mientras haya otro botón o enlace de WhatsApp a la vista (tarjetas de la tienda,
  // filas de contacto, «Pedir información» de una nota): ese ya hace lo mismo y así el flotante no tapa textos ni botones.
  (() => {
    if (!('IntersectionObserver' in window)) return;
    const vis = new Set(), h = document.documentElement;
    const io = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }); h.classList.toggle('wa-near', vis.size > 0); }, { threshold: 0.6 });
    // al volver a medir no se quita la clase: la primera respuesta del observador la ajusta (si no, el botón se asomaba un cuadro)
    const scan = () => { io.disconnect(); vis.clear(); const m = $('#main'); const ls = m ? $$('a[href^="https://wa.me"]', m) : []; if (!ls.length) h.classList.remove('wa-near'); ls.forEach((a) => io.observe(a)); };
    let t = 0; const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 120); });
    TF.watchWa = () => { mo.disconnect(); scan(); const m = $('#main'); if (m) mo.observe(m, { childList: true, subtree: true }); };
  })();
  // Pausar animaciones (WCAG 2.2.2): cinta, mascota flotando, carrusel y scroll suave. Se guarda en este navegador.
  const quieto = () => { try { return localStorage.getItem('tf_quieto') === '1'; } catch (e) { return false; } };
  TF.quieto = quieto;

  function shell(inner, route) {
    const s = S(), tx = s.texts || {}, shop = hasShop();
    const nav = [['#/', 'Inicio', 'home'], ['#/reparacion', 'Reparación', 'reparacion'], ['#/tienda', 'Tienda', 'tienda'], ['#/rastreo', 'Rastreo', 'rastreo'], ['#/novedades', 'Novedades', 'novedades'], ['#/contacto', 'Contacto', 'contacto']];
    const on = (k) => (route === k || (k === 'novedades' && route === 'noticia') ? 'on' : '');
    const an = s.announce || {};
    return `<button type="button" class="skip-link" data-a="skip">Saltar al contenido</button><div class="progress" aria-hidden="true"><i id="prog"></i></div>
    <header class="hdr over">${DB.offline ? '<div class="announce off">No pudimos cargar la información actualizada. Revisa tu conexión o escríbenos por WhatsApp.</div>' : an.on && an.text ? `<div class="announce">${esc(an.text)}</div>` : ''}<div class="wrap"><a href="#/" class="logo" aria-label="${esc(s.name)} — inicio">${logoHtml()}</a>
      <nav class="nav" id="nav">${nav.map((n, i) => `<a href="${n[0]}" class="${on(n[2])}" style="--i:${i}"${on(n[2]) ? ' aria-current="page"' : ''}>${n[1]}</a>`).join('')}
        <div class="nav-wa" style="--i:${nav.length}">${waRows().map(([n, l, rep, msg]) => `<a class="nav-wr" target="_blank" rel="noopener" href="${esc(waUrl(msg, rep))}"><span class="wi">${ic('wa')}</span><span><b>${esc(l)}</b><small>${esc(n)}</small></span>${ic('chevR')}</a>`).join('')}${fbUrl() ? `<a class="nav-wr fb" target="_blank" rel="noopener" href="${esc(fbUrl())}"><span class="wi">${ic('fb')}</span><span><b>${esc(fbTx())}</b><small>${esc(fbNote())}</small></span>${ic('chevR')}</a>` : ''}</div></nav>
      <div class="hdr-actions">${fbUrl() ? `<a class="ibtn fb-h" target="_blank" rel="noopener" href="${esc(fbUrl())}" aria-label="${esc(fbTx())} (se abre en otra pestaña)">${ic('fb')}</a>` : ''}${shop || cartCount() ? `<a class="ibtn" href="#/tienda" data-a="go-search" aria-label="Buscar en la tienda">${ic('search')}</a>
        <button class="ibtn" data-a="open-cart" aria-label="Ver pedido">${ic('cart')}<span class="n" id="cart-n" style="display:none">0</span></button>` : ''}
        ${tx.join ? `<a class="btn sm join" href="#/reparacion" data-a="go-diag">${esc(tx.join)} ${ic('arrow', 'ico-go')}</a>` : ''}
        <button class="burger" data-a="burger" aria-label="Menú" aria-expanded="false" aria-controls="nav"><span></span><span></span></button></div></div></header>
    <main id="main" tabindex="-1">${inner}</main>
    <footer class="ftr"><div class="wrap"><div class="ftr-top"><div><div class="logo">${logoHtml()}</div><p class="ftr-slogan">${esc((s.footer || {}).slogan)}</p>${fbUrl() ? `<a class="fb-btn" target="_blank" rel="noopener" href="${esc(fbUrl())}">${ic('fb')} ${esc(fbTx())}</a>` : ''}</div>
      <div><h5 class="mono">Explora</h5>${nav.map((n) => `<a href="${n[0]}">${n[1]}</a>`).join('')}</div>
      <div><h5 class="mono">Horario</h5>${(s.hours || []).map((h) => `<p>${esc(h.d)}<br><span>${esc(h.h)}</span></p>`).join('')}</div>
      <div><h5 class="mono">Visítanos</h5><p>${esc(s.address)}${s.addressRef ? `<br><span>${esc(s.addressRef)}</span>` : ''}</p>${waRows().map(([n, l, rep, msg]) => `<a class="y" target="_blank" rel="noopener" href="${esc(waUrl(msg, rep))}">WhatsApp ${esc(l.toLowerCase())} · <span class="nowrap">${esc(n)}</span></a>`).join('')}${s.waOnly ? `<p><span>${esc(s.waOnly)}</span></p>` : ''}${s.payments ? `<p><span>${esc(s.payments)}</span></p>` : ''}${safeUrl(s.instagram) ? `<a target="_blank" rel="noopener" href="${esc(safeUrl(s.instagram))}">Instagram</a>` : ''}</div></div>
      <div class="ftr-mid"><div class="ftr-word" aria-hidden="true">${esc(s.name || 'Orange')}</div>${(() => { const u = okImg((s.art || {}).footer); return u ? `<img class="ftr-m" src="${esc(u)}"${/^assets\/mascota\/mascota-celular\.webp(\?v=\d+)?$/.test(u) ? ` srcset="${fresh('assets/mascota/mascota-celular-272.webp')} 272w, ${esc(u)} 543w" sizes="(max-width: 640px) 82px, 158px"` : ''} alt="" aria-hidden="true" loading="lazy" decoding="async">` : ''; })()}</div>
      <div class="ftr-bot"><span>© ${new Date().getFullYear()} ${esc(s.name)}</span>${String((s.footer || {}).privacy || '').trim() ? '<button type="button" class="lnk" data-a="privacidad">Aviso de privacidad</button>' : ''}<button type="button" class="lnk" data-a="quieto" aria-pressed="${quieto()}">${quieto() ? 'Activar animaciones' : 'Pausar animaciones'}</button><a href="#/admin">Acceso administrador</a></div></div></footer>
    <a class="wa-fab" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp" href="${esc(route === 'rastreo' ? waUrl(`Hola, quiero saber cómo va mi reparación.`, true) : route === 'tienda'
      ? waUrl(`Hola, vengo de la página de ${S().name || 'Orange'}. Busco un accesorio.`)
      : waUrl(`Hola, vengo de la página de ${S().name || 'Orange'}. Quiero cotizar una reparación.`, true))}">${ic('wa')}</a>
    ${asistente()}`;
  }

  /* Fondos de secciones (Apariencia › Fondos de secciones): una imagen o flyer detrás del encabezado de cada página
     y de las secciones principales. Se oscurece del lado del texto y se funde con la página para que todo se lea. */
  const BG_PAGE = { reparacion: 'pageReparacion', tienda: 'pageTienda', novedades: 'pageNovedades', contacto: 'pageContacto', rastreo: 'pageRastreo' };
  const BG_SEC = { nuevos: '#lo-nuevo', asistente: '#asistente-nuevo', proceso: '#proceso', diagnostico: '#diagnostico', planes: '#planes', instalaciones: '#instalaciones', ubicacion: '#contacto', cta: '.cta' };
  function applyBgs(route) {
    const b = S().bgs || {};
    const put = (el, u) => { const url = okImg(u); if (!el || !url) return; el.classList.add('has-bg'); const d = document.createElement('div'); d.className = 'sec-bgimg'; d.setAttribute('aria-hidden', 'true'); d.style.backgroundImage = `url("${url.replace(/"/g, '%22')}")`; el.prepend(d); };
    if (BG_PAGE[route]) put($('main .page-h'), b[BG_PAGE[route]]);
    Object.keys(BG_SEC).forEach((k) => put($('main ' + BG_SEC[k]), b[k]));
  }

  /* ---------- carrusel ---------- */
  function initCarousel() {
    const tr = $('#car-track'); if (!tr) return;
    const dots = $$('#dots button');
    // paso real entre avisos (ancho + hueco), medido en la página: no depende de un hueco fijo en el CSS
    const slides = [...tr.children];
    const step = () => (slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : tr.clientWidth) || tr.clientWidth || 1;
    const idx = () => Math.max(0, Math.min(slides.length - 1, Math.round(tr.scrollLeft / step())));
    TF._idx = idx;
    // solo el aviso a la vista se enfoca con Tab; los demás se alcanzan con las flechas o los puntos
    const vis = (i) => slides.forEach((el, k) => { const on = k === i || el === document.activeElement; el.tabIndex = k === i ? 0 : -1; el.setAttribute('aria-hidden', on ? 'false' : 'true'); });
    vis(0);
    tr.addEventListener('scroll', () => { const i = idx(); dots.forEach((d, k) => { d.classList.toggle('on', k === i); d.setAttribute('aria-current', k === i ? 'true' : 'false'); }); vis(i); }, { passive: true });
    const calm = () => (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || quieto() || document.documentElement.classList.contains('no-fx');
    const go = (i) => tr.scrollTo({ left: i * step(), behavior: calm() ? 'auto' : 'smooth' });
    // QA-F07: al cambiar el tamaño de la ventana (o girar la tablet) el aviso actual queda completo
    let cur = 0; tr.addEventListener('scroll', () => { cur = idx(); }, { passive: true });
    const onRs = () => { if (!tr.isConnected) { window.removeEventListener('resize', onRs); return; } tr.scrollTo({ left: cur * step(), behavior: 'auto' }); };
    window.addEventListener('resize', onRs, { passive: true });
    TF._go = go; TF._n = Math.max(1, dots.length);
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Avance automático (patrón de Swiper/Amazon): cambia solo cada 6.5 s en computadora, celular y tableta. Lo marca la
    // barra de progreso del punto activo: al terminar su animación pasa al siguiente aviso, así el tiempo siempre coincide
    // con lo que se ve. Se pausa (sin detenerse para siempre) con el puntero encima o el foco dentro (CSS) y mientras se
    // toca o arrastra, y retoma 4 s después de soltar. Con «reducir movimiento» o «Pausar animaciones» no avanza solo.
    const car = $('#car');
    // al soltar se escucha en toda la ventana: si se presiona sobre el carrusel y se suelta fuera, igual retoma
    const holdOn = () => { clearTimeout(holdOn._t); if (car) car.classList.add('paused'); window.addEventListener('pointerup', holdOff, { once: true }); window.addEventListener('pointercancel', holdOff, { once: true }); };
    const holdOff = () => { clearTimeout(holdOn._t); holdOn._t = setTimeout(() => { if (car) car.classList.remove('paused'); }, 4000); };
    tr.addEventListener('pointerdown', holdOn, { passive: true });
    tr.addEventListener('touchend', holdOff, { passive: true });
    // un toque justo cuando el carrusel avanza solo no abre el aviso que va saliendo
    let lastAuto = 0; tr.addEventListener('click', (e) => { if (performance.now() - lastAuto < 450) { e.preventDefault(); e.stopPropagation(); } }, true);
    // la rueda solo pausa si es un desplazamiento lateral del carrusel (no al bajar por la página con el puntero encima)
    tr.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { holdOn(); holdOff(); } }, { passive: true });
    const dotsBox = $('.hc-dots', car || document);
    if (dots.length > 1 && dotsBox) dotsBox.addEventListener('animationend', (e) => {
      if (e.animationName !== 'hc-prog' || !e.target.classList.contains('on') || calm() || reduce) return;
      // con la pestaña oculta no avanza: queda pendiente y avanza al volver (si no, la barra se quedaba llena y se detenía)
      if (document.hidden) { due = true; return; }
      if (car && car.classList.contains('paused')) return;
      lastAuto = performance.now(); const nx = (idx() + 1) % dots.length;
      // del último al primero se salta sin desplazamiento suave (si no, pasaba por todos los puntos)
      if (nx === 0) tr.scrollTo({ left: 0, behavior: 'auto' }); else go(nx);
    });
    let due = false;
    const onVis = () => { if (!tr.isConnected) { document.removeEventListener('visibilitychange', onVis); return; } if (!document.hidden && due) { due = false; go((idx() + 1) % dots.length); } };
    document.addEventListener('visibilitychange', onVis);
    if (dots.length < 2 || reduce || quieto() || document.documentElement.classList.contains('no-fx')) { if (car) car.classList.add('stopped'); }
  }

  /* ---------- router ---------- */
  const TITLES = { reparacion: 'Reparación', tienda: 'Tienda', novedades: 'Novedades', contacto: 'Contacto', rastreo: 'Rastrea tu equipo' };
  function route() {
    const h = location.hash || '#/';
    const app = $('#app');
    $('#ov-modal').classList.remove('on'); $('#ov-cart').classList.remove('on'); setInert(false);
    document.documentElement.classList.remove('asis-on'); // si regresan con «atrás» con el chat abierto, la página vuelve a desplazarse
    // detener carrusel/temporizadores anteriores siempre (también al entrar al panel) y reaplicar el tema guardado
    TF.timers.forEach((t) => { clearInterval(t); clearTimeout(t); }); TF.timers = [];
    applyTheme();
    if (h.startsWith('#/admin')) {
      salirVista(); document.body.classList.add('is-admin'); if (TF.fx) TF.fx.page('admin');
      if (TF.admin && TF.admin.render) { TF.admin.render(app, h); return; }
      app.innerHTML = '<div class="loading">Cargando panel…</div>';
      loadAdmin().then(() => { if (location.hash.startsWith('#/admin')) TF.admin.render(app, location.hash); })
        .catch(() => { app.innerHTML = '<div class="loading">No se pudo cargar el panel. Revisa tu conexión y recarga la página.</div>'; });
      return;
    }
    document.body.classList.remove('is-admin');
    // al salir del panel se vuelve a leer el contenido público (puede haber cambios recién guardados)
    if (DB.admin) { DB.admin = false; app.innerHTML = '<div class="loading">Cargando…</div>'; DB.load(true).then(() => { cleanCart(); route(); }); return; }
    const [, r0, arg] = h.split('/');
    const r = r0 === 'planes' ? 'reparacion' : r0 === 'instalaciones' ? 'reparacion' : r0; // rutas heredadas
    let page, key = r || 'home';
    switch (r) {
      case 'reparacion': page = pReparacion(); break;
      case 'tienda': if (arg) { try { TF.cat = decodeURIComponent(arg); } catch (_) { TF.cat = 'Todos'; } } else TF.cat = 'Todos'; page = pTienda(); break;
      case 'novedades': page = pNovedades(); break;
      case 'contacto': page = pContacto(); break;
      case 'noticia': page = pNoticia(arg); key = 'noticia'; break;
      case 'rastreo': page = TF.taller ? TF.taller.page(arg) : pHome(); key = TF.taller ? 'rastreo' : 'home'; break;
      default: page = pHome(); key = 'home';
    }
    app.innerHTML = shell(page, key);
    const post = key === 'noticia' && DB.data.posts.find((x) => x.id === arg);
    applySeo(post ? post.title : TITLES[key]);
    if (key === 'rastreo' && TF.taller) TF.taller.after(arg);
    applyBgs(key); if (TF.watchFtr) TF.watchFtr(); if (TF.watchWa) TF.watchWa(); document.documentElement.classList.remove('fab-off');
    updateCartBadge(); initCarousel(); initRails(); fitHero(); measureTop(); asisPeek(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitHero);
    if (TF._focusSearch) { TF._focusSearch = false; const q = $('#s-q'); if (q) setTimeout(() => q.focus({ preventScroll: true }), 650); }
    // estadística: una vista por página dibujada (no cuenta panel ni vista previa)
    if (['home', 'reparacion', 'tienda', 'novedades', 'contacto', 'noticia', 'rastreo'].includes(key)) { ST.visita(); ST.add('view', key); }
    window.scrollTo(0, 0);
    if (TF.fx) TF.fx.page(key); else TF.setStep(4);
  }
  TF.route = route;
  // El título de portada se ajusta a su columna: cada renglón cabe completo y ninguna palabra se parte.
  function fitHero() {
    const t = $('.hero-title'); if (!t) return;
    t.style.fontSize = '';
    const w = t.clientWidth, lines = $$('.ln > span', t);
    const max = Math.max(0, ...lines.map((l) => l.scrollWidth));
    if (w > 0 && max > w) t.style.fontSize = Math.floor(parseFloat(getComputedStyle(t).fontSize) * (w / max) * 0.97) + 'px';
  }
  TF.fitHero = fitHero;
  // altura real del encabezado (con el aviso, que puede ocupar 2 renglones en celular): la usan portada y encabezados de página
  function measureTop() { const h = $('.hdr'); if (h) document.documentElement.style.setProperty('--top', h.offsetHeight + 'px'); }
  window.addEventListener('resize', () => requestAnimationFrame(measureTop));
  let fitT; window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fitHero, 120); });

  /* ---------- eventos ---------- */
  document.addEventListener('click', (e) => {
    if (e.target.classList && e.target.classList.contains('ov')) { closeOv(); return; }
    // tocar fuera del asistente lo cierra
    const as = $('#asis'); if (as && as.classList.contains('open') && !e.target.closest('#asis')) asisToggle(false);
    if (e.target.closest('[data-asis-go]')) { asisToggle(false); if (/#\/reparacion/.test(e.target.closest('a').getAttribute('href')) && /^#\/reparacion/.test(location.hash)) { const d = $('#diagnostico'); if (d && TF.fx) TF.fx.scrollTo(d); } }
    const el = e.target.closest('[data-a]'); if (!el) return;
    const a = el.dataset.a, id = el.dataset.id;
    switch (a) {
      case 'burger': { const o = $('#nav').classList.toggle('open'); el.setAttribute('aria-expanded', o); document.documentElement.classList.toggle('menu-open', o); if (TF.fx && TF.fx.lock) TF.fx.lock(o); break; }
      case 'open-cart': openCart(); break;
      case 'modal-cart': closeOv(); setTimeout(openCart, 260); break; // de la ficha al pedido: primero se cierra la ficha
      case 'undo-rm': { const u = TF._undo; TF._undo = null; const ok = u && sellable(findP(u.id)) && !TF.cart.some((i) => i.id === u.id);
        if (ok) { TF.cart.splice(Math.min(u.at, TF.cart.length), 0, { id: u.id, q: 1 }); saveCart(); updateCartBadge(); }
        renderCart();
        if (u && !ok) toast('Ese producto ya no está disponible');
        // el foco regresa al «−» del producto que volvió (o a cerrar el pedido)
        const f = (ok && $(`#drawer [data-a="qty"][data-id="${u.id}"][data-d="-1"]`)) || $('#drawer header button'); if (f) f.focus({ preventScroll: true }); break; }
      // «Ir a la tienda» dentro del carrito: se cierra sin regresar en el historial y se va a la tienda
      case 'close-cart': { const h = el.getAttribute('href'); if (el.tagName === 'A' && h && h.startsWith('#/')) { e.preventDefault(); ovPushed = false; closeOv(true); if (location.hash !== h) location.replace(h); } else closeOv(); break; }
      case 'close-modal': closeOv(); break;
      case 'privacidad': openPrivacy(); break;
      case 'open-product': openProduct(id); break;
      case 'add': addToCart(id, 1); break;
      case 'mq': { TF._q = Math.min(TF._qmax || 1, Math.max(1, (TF._q || 1) + Number(el.dataset.d))); $('#mq').textContent = TF._q;
        // el «+» y el «−» se apagan en los topes (como Mercado Libre): no parecen activos cuando ya no hacen nada
        const [mn, mx] = $$('#modal [data-a="mq"]'); if (mn) mn.disabled = TF._q <= 1; if (mx) mx.disabled = TF._q >= (TF._qmax || 1); break; }
      case 'add-modal': addToCart(id, TF._q || 1); closeOv(); break; // QA-16: el foco regresa a la tarjeta
      case 'go-diag': { const d = $('#diagnostico'); if (d) { /* el cotizador está en esta página: se baja a él */ e.preventDefault(); if (TF.fx) TF.fx.scrollTo(d); else d.scrollIntoView(); const f = $('.dev[aria-checked="true"]', d) || $('.dev', d); if (f) setTimeout(() => f.focus({ preventScroll: true }), 500); } break; }
      case 'quieto': { let q = !quieto(); try { localStorage.setItem('tf_quieto', q ? '1' : '0'); } catch (_) { q = false; } toast(q ? 'Animaciones en pausa' : 'Animaciones activadas');
        // si hay algo escrito en un campo no se recarga (se perdería): se aplica lo que se puede y lo demás al recargar
        const typed = $$('input:not([type=hidden]):not([type=checkbox]), textarea').some((f) => f.value && f.value.trim());
        if (typed) { document.documentElement.classList.toggle('no-fx', q); break; }
        try { sessionStorage.setItem('tf_qfocus', '1'); } catch (_) {} setTimeout(() => location.reload(), 500); break; }
      case 'qty': {
        const it = TF.cart.find((i) => i.id === id), p = findP(id);
        if (it) {
          const d = Number(el.dataset.d);
          if (d > 0 && p && it.q >= p.stock) { toast(maxMsg()); break; }
          TF._undo = null;
          it.q += d; if (it.q <= 0) { TF._undo = { id, at: TF.cart.indexOf(it) }; TF.cart = TF.cart.filter((i) => i.id !== id); }
          saveCart(); updateCartBadge(); renderCart();
          if (TF._undo) { const u = $('#drawer [data-a="undo-rm"]'); if (u) u.focus({ preventScroll: true }); announce(`Quitaste ${p ? p.name : 'el producto'} del pedido. Puedes deshacerlo.`); }
        }
        break;
      }
      case 'go-search': if (/^#\/tienda/.test(location.hash)) { e.preventDefault(); const q = $('#s-q'); if (q) { if (TF.fx) TF.fx.scrollTo(q.closest('.shop-tools')); q.focus({ preventScroll: true }); } } else TF._focusSearch = true; break;
      case 'dg-dev': {
        TF.dg.dev = el.dataset.d;
        const box = el.closest('.devs'); box.style.setProperty('--i', DEVS.findIndex((d) => d[0] === TF.dg.dev));
        $$('.dev', box).forEach((b) => { b.setAttribute('aria-checked', b === el); b.tabIndex = b === el ? 0 : -1; });
        const had = TF.dg.id; $('#dg-issues').innerHTML = diagIssues(); if (had !== TF.dg.id || had) $('#dg-out').innerHTML = diagOut();
        break;
      }
      case 'dg-issue': {
        TF.dg.id = TF.dg.id === id ? null : id;
        $$('#dg-issues .issue').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === TF.dg.id));
        $('#dg-out').innerHTML = diagOut(); ST.add('diag', id);
        // en celular el resultado queda debajo: se acerca para que se vea
        if (TF.dg.id && window.innerWidth < 960) { const o = $('#dg-out'); if (o) (TF.fx ? TF.fx.scrollTo(o) : o.scrollIntoView({ behavior: 'smooth', block: 'start' })); }
        break;
      }
      case 'asis': asisToggle(); break;
      case 'asis-go': asisToggle(true); break;
      case 'rep-all': { const l = $('#rep-list'); if (l) { l.classList.remove('short'); el.remove(); const r = l.querySelectorAll('.rep-row')[6]; if (r) r.focus(); } break; }
      case 'skip': { const m = $('#main'); if (m) { m.focus({ preventScroll: true }); m.scrollIntoView({ block: 'start' }); } break; }
      case 'gal': { const f = DB.data.facilities.find((x) => x.id === el.dataset.id); if (f) lbOpen(f); break; }
      case 'team-lb': { const ph = (S().teamPhotos || []).filter((p) => p && okImg(p.u)); lbOpen({ name: T('team').t || 'Fotos' }, ph.map((p) => p.u), Number(el.dataset.i) || 0); break; }
      case 'lb-close': { const d = $('#lb'); if (d) d.close(); break; }
      case 'lb-prev': lbGo(-1); break;
      case 'lb-next': lbGo(1); break;
      case 'send-order': sendOrder(e, el); break;
      case 'cat': { if (el.getAttribute('aria-pressed') === 'true') break; TF.cat = el.dataset.c; try { history.replaceState(null, '', '#/tienda' + (TF.cat === 'Todos' ? '' : '/' + encodeURIComponent(TF.cat))); } catch (e) {} const tb = $('#tabs'); $$('.cat-t', tb).forEach((b) => { const on = b.dataset.c === TF.cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $('#grid').innerHTML = gridHtml(true); if (TF.fx && TF.fx.grid) TF.fx.grid(); break; }
      case 'car': { const tr = $('#car-track'); if (!tr || !TF._n || !TF._idx) break; const i = TF._idx(); TF._go((i + Number(el.dataset.d) + TF._n) % TF._n); break; }
      case 'nw': { const tr = $('#nw-track'), c = tr && tr.firstElementChild; if (!c) break; const still = matchMedia('(prefers-reduced-motion: reduce)').matches || (S().fx || {}).motion === false; tr.scrollBy({ left: Number(el.dataset.d) * (c.offsetWidth + 14) * (innerWidth > 900 ? 2 : 1), behavior: still ? 'auto' : 'smooth' }); break; }
      case 'nw-rep': nwRep(id); break;
      case 'car-go': if (TF._go) TF._go(Number(el.dataset.i)); break;
      default: if (TF.admin && TF.admin.click) TF.admin.click(el, a, e);
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.id === 's-q') { TF.q = e.target.value; $('#grid').innerHTML = gridHtml(true); }
    if (e.target.id === 'dg-model') { TF.dg.model = e.target.value; const w = $('#dg-wa'); if (w) w.href = waUrl(diagMsg(), true); }
    // tienda sin catálogo: el modelo escrito se agrega a la pregunta de cada categoría
    if (e.target.id === 's-model') { TF.askModel = e.target.value; $$('[data-ask]').forEach((a) => { a.href = waUrl(askMsg(a.dataset.ask)); }); }
    if (e.target.id === 'c-name' && e.target.value.trim()) { e.target.removeAttribute('aria-invalid'); const er = $('#c-name-err'); if (er) er.hidden = true; }
  });
  document.addEventListener('change', (e) => { if (e.target.id === 's-sort') { TF.sort = e.target.value; $('#grid').innerHTML = gridHtml(true); return; } if (TF.admin && TF.admin.change) TF.admin.change(e); });
  document.addEventListener('keydown', (e) => {
    // elementos no-botón con role="button" (foto del producto) se activan con Enter/Espacio
    if ((e.key === 'Enter' || e.key === ' ') && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.dataset.a) { e.preventDefault(); e.target.click(); return; }
    // QA-18: grupo de opciones del cotizador (role=radiogroup): las flechas cambian la opción, un solo Tab entra y sale
    if (/^Arrow(Left|Right|Up|Down)$/.test(e.key) && e.target.classList && e.target.classList.contains('dev')) {
      const all = $$('.dev', e.target.closest('.devs')), i = all.indexOf(e.target), d = /Right|Down/.test(e.key) ? 1 : -1;
      const n = all[(i + d + all.length) % all.length]; e.preventDefault(); all.forEach((b) => { b.tabIndex = b === n ? 0 : -1; }); n.focus(); n.click(); return;
    }
    // QA-04: con la ficha o el carrito abiertos el Tab da vuelta dentro del diálogo
    if (e.key === 'Tab') {
      const ov = $('#ov-modal.on #modal') || $('#ov-cart.on #drawer');
      if (ov) {
        const f = $$('a[href],button:not([disabled]),input,textarea,select,[tabindex]:not([tabindex="-1"])', ov).filter((x) => x.offsetParent !== null);
        if (f.length) { const a = f[0], z = f[f.length - 1]; if (!ov.contains(document.activeElement)) { e.preventDefault(); a.focus(); } else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
      }
    }
    if (e.key === 'Escape') {
      const as = $('#asis'); if (as && as.classList.contains('open')) { asisToggle(false); const b = $('.asis-btn'); if (b) b.focus(); return; }
      const nav = $('#nav'); if (nav && nav.classList.contains('open')) { nav.classList.remove('open'); document.documentElement.classList.remove('menu-open'); if (TF.fx && TF.fx.lock) TF.fx.lock(false); const b = $('.burger'); if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); } }
      if ($('#ov-modal').classList.contains('on') || $('#ov-cart').classList.contains('on')) closeOv();
    }
  });
  // cambio de página con cortinilla (js/fx.js); sin animaciones, cambia directo
  // el panel puede frenar la salida (cambios sin guardar o subida en curso)
  window.addEventListener('hashchange', () => { if (TF.leaveGuard && !TF.leaveGuard()) return; const n = $('#nav'); if (n) n.classList.remove('open'); document.documentElement.classList.remove('menu-open'); if (TF.fx && TF.fx.lock) TF.fx.lock(false); TF.fx ? TF.fx.go(route) : route(); });

  // Vista previa desde el panel: muestra cambios SIN GUARDAR solo en esta pestaña. No toca la base ni a otros visitantes.
  // El borrador pasa de localStorage a sessionStorage de esta pestaña (no queda guardado en el navegador).
  const ES_VISTA = /[?&]vista=1\b/.test(location.search);
  let VISTA = (() => {
    if (!ES_VISTA) return null;
    try {
      let v = JSON.parse(localStorage.getItem('tf_vista') || 'null');
      if (v) { localStorage.removeItem('tf_vista'); sessionStorage.setItem('tf_vista', JSON.stringify(v)); }
      else v = JSON.parse(sessionStorage.getItem('tf_vista') || 'null');
      return v && Date.now() - v.t < 3 * 3600 * 1000 ? v : null;
    } catch (e) { return null; }
  })();
  function applyVista() {
    if (!VISTA) return;
    if (VISTA.settings) { DB.data.settings = DB.normalize({ settings: VISTA.settings }).settings; DB.data.categories = DB.data.settings.categories; }
    if (VISTA.post) { const i = DB.data.posts.findIndex((p) => p.id === VISTA.post.id); const p = Object.assign({}, VISTA.post, { active: true }); if (i >= 0) DB.data.posts[i] = p; else DB.data.posts.unshift(p); }
  }
  // al entrar al panel desde esta pestaña la vista previa termina: se vuelve a ver lo guardado
  function salirVista() {
    if (!ES_VISTA || !VISTA && !document.documentElement.classList.contains('is-vista')) return;
    VISTA = null; document.documentElement.classList.remove('is-vista');
    const b = document.querySelector('.vista-bar'); if (b) b.remove();
    try { sessionStorage.removeItem('tf_vista'); } catch (e) {}
  }
  TF.enVista = () => !!VISTA;
  // ---------- Estadísticas anónimas (sin cookies ni datos personales): totales por día ----------
  // No cuenta: vista previa, panel, ni el navegador donde el dueño inició sesión (marca tf_nocount).
  const ST = (() => {
    let q = {};
    const off = () => { try { return ES_VISTA || /^#\/admin/.test(location.hash) || localStorage.getItem('tf_nocount') === '1'; } catch (e) { return true; } };
    const add = (kind, key) => { if (off()) return; const k = kind + '|' + key; q[k] = (q[k] || 0) + 1; if (kind !== 'visit') try { if (sessionStorage.getItem('tf_v')) sessionStorage.setItem('tf_v', String(Date.now())); } catch (e) {} };
    function flush() {
      const ev = Object.keys(q).map((k) => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1), q[k]]; });
      q = {}; if (!ev.length) return;
      const body = JSON.stringify({ e: ev.slice(0, 30) });
      try { if (!(navigator.sendBeacon && navigator.sendBeacon('/api/hit', new Blob([body], { type: 'text/plain' })))) fetch('/api/hit', { method: 'POST', body, keepalive: true }).catch(() => {}); } catch (e) {}
    }
    // en celular, al tocar WhatsApp la página pasa a segundo plano: ahí se envía (no esperar a «salir»)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
    addEventListener('pagehide', flush);
    setInterval(flush, 15000);
    // una visita = sesión; termina tras 30 min sin actividad (como Google Analytics).
    const SES = 30 * 60 * 1000;
    function visita() {
      const now = Date.now();
      try { const last = Number(sessionStorage.getItem('tf_v') || 0); sessionStorage.setItem('tf_v', String(now)); if (last && now - last < SES) return; sessionStorage.removeItem('tf_g'); } catch (e) { return; }
      let ref = 'directo';
      const de = ((location.search.match(/[?&]de=([a-z]+)/i) || [])[1] || '').toLowerCase(), ua = navigator.userAgent, r = document.referrer;
      const MAP = { wa: 'whatsapp', whatsapp: 'whatsapp', fb: 'facebook', facebook: 'facebook', ig: 'instagram', instagram: 'instagram', google: 'google', tt: 'tiktok', tiktok: 'tiktok' };
      let otra = false; try { otra = sessionStorage.getItem('tf_s1') === '1'; sessionStorage.setItem('tf_s1', '1'); } catch (e) {}
      if (de) ref = MAP[de] || 'otro';
      else if (otra) ref = 'directo';
      else if (/FBAN|FBAV|FB_IAB/.test(ua)) ref = 'facebook';
      else if (/Instagram/.test(ua)) ref = 'instagram';
      else if (r) { try { const h = new URL(r).hostname; if (h !== location.hostname) ref = /google\./.test(h) ? 'google' : /facebook\.|fb\.|messenger/.test(h) ? 'facebook' : /instagram\./.test(h) ? 'instagram' : /whatsapp|wa\.me/.test(h) ? 'whatsapp' : /tiktok\./.test(h) ? 'tiktok' : 'otro'; } catch (e) {} }
      if (de) try { history.replaceState(history.state, '', location.pathname + location.search.replace(/([?&])de=[a-z]+&?/i, '$1').replace(/[?&]$/, '') + location.hash); } catch (e) {}
      add('visit', 'all'); add('ref', ref);
      add('hora', 'x');
      add('disp', matchMedia('(pointer:coarse)').matches || /Mobi|Android|iPhone|iPad/i.test(ua) ? 'movil' : 'compu');
    }
    // «escribió»: una sola vez por sesión, al primer toque de WhatsApp o al primer pedido
    const goal = () => { try { if (sessionStorage.getItem('tf_g')) return; sessionStorage.setItem('tf_g', '1'); sessionStorage.setItem('tf_v', String(Date.now())); } catch (e) { return; } add('goal', 'contacto'); };
    // de qué botón de WhatsApp viene el clic
    const lugar = (a) => {
      const L = [['#wa-send', 'pedido'], ['#ov-modal', 'producto'], ['#dg-out', 'cotizador'], ['#asis', 'asistente'], ['.ftr', 'pie'], ['.tr', 'tecnico'], ['.post', 'nota'], ['.cta', 'cta'], ['#planes', 'reparaciones'], ['#tienda', 'tienda'], ['#contacto', 'contacto']];
      for (const [sel, k] of L) if (a.closest(sel)) return k;
      return 'otro';
    };
    document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="https://wa.me"]'); if (a && !off() && a.dataset.a !== 'send-order') { /* el pedido se cuenta en sendOrder, solo si pasa las validaciones */ add('wa', lugar(a)); goal(); flush(); } }, true);
    return { add, flush, visita, goal, off };
  })();
  TF.ST = ST;
  // El panel (js/admin.js + css/admin.css, ~100 KB) solo se descarga al entrar a #/admin.
  let adminP = null;
  function loadAdmin() {
    if (TF.admin && TF.admin.render) return Promise.resolve();
    return adminP || (adminP = new Promise((ok, bad) => {
      let css = Promise.resolve();
      if (!document.querySelector('link[data-admin-css]')) {
        const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/admin.css?v=8'; l.setAttribute('data-admin-css', '');
        css = new Promise((r) => { l.onload = r; l.onerror = r; }); document.head.appendChild(l);
      }
      const js = new Promise((r, x) => { const sc = document.createElement('script'); sc.src = '/js/admin.js?v=25'; sc.onload = r; sc.onerror = () => { sc.remove(); x(new Error('admin')); }; document.head.appendChild(sc); });
      Promise.all([js, css]).then(ok, (e) => { adminP = null; bad(e); });
    }));
  }
  TF.start = async function () {
    if (ES_VISTA && !/^#\/admin/.test(location.hash)) {
      document.documentElement.classList.add('no-intro', 'is-vista');
      const _load = DB.load.bind(DB); DB.load = async (f) => { await _load(f); applyVista(); };
      const bar = document.createElement('div'); bar.className = 'vista-bar';
      bar.innerHTML = VISTA
        ? `<span><b>Vista previa</b> · <span class="largo">Así se verá al guardar. Todavía no se ha publicado nada.</span><span class="corto">sin publicar</span></span><button type="button" data-cerrar>Cerrar</button>`
        : `<span><b>No se encontró la vista previa.</b> Vuelve al panel y pulsa «Vista previa» otra vez.</span><button type="button" data-cerrar>Cerrar</button>`;
      bar.querySelector('[data-cerrar]').addEventListener('click', () => window.close());
      document.body.prepend(bar);
    }
    // «Ver en la página» desde el panel pide datos frescos (sin la caché de unos segundos)
    const fresco = /[?&]fresco=1\b/.test(location.search);
    if (fresco) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
    // la intro arranca ya (no espera a la base) y se retira cuando la página está dibujada;
    // si fx.js no cargó o falla, se quita aquí para que el sitio nunca quede tapado
    let intro = null;
    try { if (TF.fx) intro = TF.fx.intro(); else throw 0; } catch (e) { const i = $('#intro'); if (i) i.remove(); }
    await DB.load(fresco); loadCart(); cleanCart(); applyTheme();
    route();
    try { if (intro) intro.ready(); } catch (e) { const i = $('#intro'); if (i) i.remove(); }
  };
})();
