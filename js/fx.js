/* Orange — capa de movimiento (GSAP + ScrollTrigger + SplitText + Lenis, servidos desde /vendor). Base: Titanes Fitness.
   Reglas: solo transform/opacity/clip-path; entradas con ease-out fuerte (nunca ease-in, nunca desde escala 0);
   todo se apaga con «reducir movimiento» del sistema o con Panel → Apariencia → Efectos. Si algo falla, el contenido
   queda visible tal cual (las animaciones nunca ocultan contenido sin poder mostrarlo). */
(function () {
  const TF = window.TF; if (!TF) return;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const G = window.gsap, ST = window.ScrollTrigger, Split = window.SplitText;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (G && ST) G.registerPlugin(ST); if (G && Split) G.registerPlugin(Split);
  const opts = () => Object.assign({ intro: true, motion: true, cursor: true }, ((TF.DB.data || {}).settings || {}).fx || {});
  const on = () => !!(G && ST) && !reduce.matches && opts().motion !== false;
  const EO = 'expo.out';

  let ctx = null, lenis = null, cleanups = [], introActive = false, heroTl = null, busy = false, cur = null;

  /* ---------- scroll suave (solo escritorio con rueda; en táctil se usa el nativo) ---------- */
  const raf = (t) => { if (lenis) lenis.raf(t * 1000); };
  function startLenis() {
    if (lenis || !window.Lenis || !on()) return;
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ST.update);
    G.ticker.add(raf); G.ticker.lagSmoothing(0);
  }
  function stopLenis() { if (!lenis) return; G.ticker.remove(raf); lenis.destroy(); lenis = null; }

  /* ---------- barra de progreso + encabezado que se oculta al bajar ---------- */
  let lastY = 0, ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      const p = $('#prog'); if (p) p.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
      const hd = $('.hdr');
      if (hd) {
        hd.classList.toggle('scrolled', y > 40);
        const open = $('#nav') && $('#nav').classList.contains('open');
        if (!open && Math.abs(y - lastY) > 4) hd.classList.toggle('hide', y > lastY && y > 320);
      }
      lastY = y;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- cursor (solo mouse) ---------- */
  function cursorInit() {
    if (cur || !G || !fine.matches || !on() || opts().cursor === false) return;
    cur = document.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true'); cur.innerHTML = '<i></i><b></b>';
    document.body.appendChild(cur);
    const dot = cur.firstChild, ring = cur.lastChild;
    const dx = G.quickTo(dot, 'x', { duration: 0.08 }), dy = G.quickTo(dot, 'y', { duration: 0.08 });
    const rx = G.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = G.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      cur.classList.add('on'); dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      cur.classList.toggle('hov', !!(e.target.closest && e.target.closest('a,button,[role=button],input,select,textarea,label')));
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => cur.classList.remove('on'));
  }

  /* ---------- luz que sigue al puntero (tarjetas de reparación y botones principales) ---------- */
  document.addEventListener('pointermove', (e) => {
    if (!e.target.closest) return;
    const c = e.target.closest('[data-spot]');
    if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    const b = e.target.closest('.btn');
    if (b) { const r = b.getBoundingClientRect(); b.style.setProperty('--bx', (e.clientX - r.left) + 'px'); b.style.setProperty('--by', (e.clientY - r.top) + 'px'); }
  }, { passive: true });

  /* ---------- portada ---------- */
  function heroAnim() {
    const hero = $('.hero'); if (!hero) return;
    const tl = G.timeline({ paused: true, defaults: { ease: EO } });
    // por palabras y letras (nunca se parte una palabra); el renglón grande con degradado entra completo
    const lines = $$('.hero-title .ln > span:not(.big)', hero), big = $('.hero-title .big', hero);
    if (Split && lines.length) {
      const sp = new Split(lines, { type: 'words,chars' });
      tl.from(sp.chars, { yPercent: 115, rotate: 6, duration: 1, stagger: 0.025 }, 0.05);
    }
    if (big) tl.from(big, { yPercent: 105, rotate: 4, duration: 1.1 }, 0.35);
    tl.from('.hero-blob', { scale: 0.85, opacity: 0, duration: 1.6 }, 0)
      .from('.mascot-in', { y: 70, scale: 0.92, opacity: 0, duration: 1.2 }, 0.2)
      .from('.stage-floor', { scaleX: 0.6, opacity: 0, duration: 1 }, 0.3)
      .from('.tile', { y: 30, scale: 0.8, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.6)
      .from('.wink i', { scaleY: 0.4, opacity: 0, duration: 0.5, stagger: 0.06 }, 1)
      .from($$('[data-h]', hero), { y: 24, opacity: 0, duration: 0.85, stagger: 0.06, clearProps: 'transform,opacity', onStart: () => hero.querySelectorAll('[data-h]').forEach((e) => e.classList.add('rv-wait')), onComplete: () => hero.querySelectorAll('[data-h]').forEach((e) => e.classList.remove('rv-wait')) }, 0.4);
    heroTl = tl;
    if (!introActive) tl.play();
    heroProgress(hero);
    stageParallax(hero);
  }
  // parallax SIN estado: el progreso se calcula siempre desde scrollY (no queda pegado tras resize/pestaña oculta)
  let heroOff = null;
  function heroProgress(hero) {
    if (heroOff) heroOff();
    let rf = 0;
    const calc = () => {
      rf = 0;
      const h = hero.offsetHeight || 1, y = Math.max(0, window.scrollY || window.pageYOffset || 0);
      hero.style.setProperty('--hp', Math.min(1, y / h).toFixed(4));
    };
    const req = () => { if (!rf) rf = requestAnimationFrame(calc); };
    ['scroll', 'resize', 'pageshow', 'orientationchange'].forEach((ev) => window.addEventListener(ev, req, { passive: true }));
    document.addEventListener('visibilitychange', req);
    heroOff = () => { ['scroll', 'resize', 'pageshow', 'orientationchange'].forEach((ev) => window.removeEventListener(ev, req)); document.removeEventListener('visibilitychange', req); if (rf) cancelAnimationFrame(rf); heroOff = null; };
    cleanups.push(() => heroOff && heroOff());
    calc();
  }
  // la mascota y los mosaicos siguen al puntero en sentidos opuestos (profundidad); solo con mouse
  function stageParallax(hero) {
    if (!fine.matches) return;
    const m = $('[data-mascot]', hero), t = $('[data-tiles]', hero); if (!m || !t) return;
    const mx = G.quickTo(m, 'x', { duration: 0.9, ease: 'power3' }), my = G.quickTo(m, 'y', { duration: 0.9, ease: 'power3' }), mr = G.quickTo(m, 'rotate', { duration: 0.9, ease: 'power3' });
    const tx = G.quickTo(t, 'x', { duration: 1.1, ease: 'power3' }), ty = G.quickTo(t, 'y', { duration: 1.1, ease: 'power3' });
    const mv = (e) => { const r = hero.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5; mx(nx * 18); my(ny * 12); mr(nx * 3); tx(nx * -30); ty(ny * -22); };
    const lv = () => { mx(0); my(0); mr(0); tx(0); ty(0); };
    hero.addEventListener('pointermove', mv); hero.addEventListener('pointerleave', lv);
    cleanups.push(() => { hero.removeEventListener('pointermove', mv); hero.removeEventListener('pointerleave', lv); });
  }
  function headings() {
    if (!Split) return;
    $$('.split').forEach((h) => {
      if (h.closest('.hero')) return;
      const sp = new Split(h, { type: 'words,chars' });
      G.from(sp.chars, { yPercent: 105, opacity: 0, duration: 0.8, ease: EO, stagger: 0.014, scrollTrigger: { trigger: h, start: 'top 90%', once: true } });
    });
  }
  function reveals() {
    const els = $$('[data-r]').filter((e) => !e.closest('.hero'));
    if (!els.length) return;
    // mientras entran, sin transición CSS de transform (si no, la suaviza cuadro por cuadro y se ve tarde)
    els.forEach((e) => e.classList.add('rv-wait'));
    G.set(els, { y: 40, opacity: 0 });
    ST.batch(els, { start: 'top 92%', once: true, onEnter: (b) => G.to(b, { y: 0, opacity: 1, duration: 0.9, ease: EO, stagger: 0.06, overwrite: 'auto', clearProps: 'transform', onComplete: () => b.forEach((e) => e.classList.remove('rv-wait')) }) });
    cleanups.push(() => els.forEach((e) => e.classList.remove('rv-wait')));
    // las .page-h de páginas interiores aparecen al entrar (no esperan scroll)
    const ph = $$('.page-h [data-h]'); if (ph.length) G.from(ph, { y: 20, opacity: 0, duration: 0.8, ease: EO, stagger: 0.08, delay: 0.15 });
    const pa = $('.page-art'); if (pa) G.from(pa, { y: 50, opacity: 0, scale: 0.92, duration: 1.1, ease: EO, delay: 0.2 });
  }
  function images() {
    $$('.fac-img, .tr-img, .post-img').forEach((w, i) => {
      const st = { trigger: w, start: 'top 88%', once: true };
      G.fromTo(w, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut', delay: (i % 3) * 0.08, scrollTrigger: st });
      const im = w.querySelector('img'); if (im) G.fromTo(im, { scale: 1.25 }, { scale: 1, duration: 1.6, ease: EO, delay: (i % 3) * 0.08, scrollTrigger: st });
    });
  }
  // la tienda (hoja clara) «sube» como una tarjeta al entrar
  function sheet() {
    $$('.sheet').forEach((s) => G.fromTo(s, { y: 60, scale: 0.97 }, { y: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 55%', scrub: 0.6 } }));
  }
  // proceso: el paso a la mitad de la pantalla manda el estado del celular (estrellado → escaneo → cotización → reparado)
  function proceso() {
    const steps = $$('#steps .step'); if (!steps.length) return;
    TF.setStep(1);
    steps.forEach((s) => ST.create({ trigger: s, start: 'top 62%', end: 'bottom 62%', onToggle: (self) => { if (self.isActive) TF.setStep(+s.dataset.s); } }));
  }
  function counters() {
    $$('[data-count]').forEach((el) => {
      const n = Number(el.dataset.count), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
      if (!isFinite(n)) return;
      const o = { v: 0 }; el.textContent = pre + '0' + suf;
      G.to(o, { v: n, duration: 1.6, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true }, onUpdate: () => { el.textContent = pre + Math.round(o.v) + suf; } });
    });
  }
  function tickerVelocity() {
    // la cinta se inclina con la velocidad del scroll (sensación de inercia)
    const tracks = $$('.ticker'); if (!tracks.length) return;
    const setters = tracks.map((t) => G.quickTo(t.querySelector('.ticker-skew') || t, 'skewX', { duration: 0.5, ease: 'power3' }));
    let idle = 0;
    ST.create({ onUpdate: (self) => { const v = G.utils.clamp(-10, 10, self.getVelocity() / -260); setters.forEach((s) => s(v)); clearTimeout(idle); idle = setTimeout(() => setters.forEach((s) => s(0)), 180); } });
  }
  function magnetic() {
    if (!fine.matches) return;
    $$('.mag').forEach((b) => {
      const xTo = G.quickTo(b, 'x', { duration: 0.5, ease: 'power3' }), yTo = G.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
      const mv = (e) => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * 0.2); yTo((e.clientY - r.top - r.height / 2) * 0.3); };
      const lv = () => { xTo(0); yTo(0); };
      b.addEventListener('pointermove', mv); b.addEventListener('pointerleave', lv);
    });
  }
  // al filtrar la tienda, las tarjetas nuevas entran escalonadas (30 ms) en lugar de aparecer de golpe
  function grid() {
    if (!on()) return;
    const cards = $$('#grid .card'); if (!cards.length) return;
    G.fromTo(cards, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: EO, stagger: 0.03, clearProps: 'transform,opacity' });
    if (ST) ST.refresh();
  }

  let refreshT = 0;
  const refreshSoon = () => { clearTimeout(refreshT); refreshT = setTimeout(() => ST && ST.refresh(), 150); };

  function page(key) {
    cleanups.forEach((f) => { try { f(); } catch (e) {} }); cleanups = [];
    if (ctx) { ctx.revert(); ctx = null; }
    heroTl = null;
    if (key === 'admin') { stopLenis(); return; }
    lastY = 0; onScroll();
    document.documentElement.classList.toggle('no-fx', !on());
    if (!on()) { stopLenis(); TF.setStep(4); return; }
    startLenis(); cursorInit();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    try {
      ctx = G.context(() => { heroAnim(); headings(); reveals(); images(); sheet(); proceso(); counters(); tickerVelocity(); magnetic(); });
    } catch (e) {
      // ante cualquier error de animación, se muestra el contenido sin efectos
      if (ctx) ctx.revert(); ctx = null; console.warn('fx', e);
      if (heroTl) heroTl.progress(1);
      TF.setStep(4); document.documentElement.classList.add('no-fx');
    }
    // las imágenes cambian la altura al cargar: recalcular disparadores
    $$('#app img').forEach((im) => { if (!im.complete) im.addEventListener('load', refreshSoon, { once: true }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshSoon);
  }

  /* ---------- intro: «cargando batería» con la mascota (una vez por sesión) ---------- */
  function intro() {
    const el = $('#intro'); if (!el) return;
    const skip = document.documentElement.classList.contains('no-intro') || !on() || opts().intro === false || /^#\/admin/.test(location.hash);
    if (skip) { el.remove(); document.documentElement.classList.add('no-intro'); return; }
    introActive = true;
    try { sessionStorage.setItem('tf_intro', '1'); } catch (e) {}
    const s = TF.DB.data.settings || {};
    const lg = $('#intro-logo');
    if (lg) { const src = TF.safeUrl(s.logo); lg.innerHTML = src ? `<img src="${TF.esc(src)}" alt="">` : `<img src="assets/logo-mark-256.webp" alt=""><b>${TF.esc(s.name || 'Orange')}</b>`; }
    const city = $('#intro-city'); if (city) city.textContent = 'Cargando';
    const num = $('#intro-n'), n = { v: 0 };
    const done = () => { el.remove(); introActive = false; document.documentElement.classList.add('no-intro'); };
    G.timeline({ onComplete: done })
      .from('#intro-logo img', { y: 30, scale: 0.85, opacity: 0, duration: 0.7, ease: EO }, 0)
      .from('#intro-logo b', { y: 16, opacity: 0, duration: 0.6, ease: EO }, 0.12)
      .to(n, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => { if (num) num.textContent = Math.round(n.v) + '%'; } }, 0.1)
      .to('#intro-bar', { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0.1)
      .to('.intro-in', { y: -24, opacity: 0, duration: 0.4, ease: 'power2.out' }, 1.3)
      .to(el, { clipPath: 'circle(0% at 50% 50%)', duration: 0.8, ease: 'expo.inOut' }, 1.3)
      .add(() => { introActive = false; if (heroTl) heroTl.play(); }, 1.5);
  }

  /* ---------- cortinilla entre páginas (naranja con la mascota) ---------- */
  function go(fn) {
    const w = $('#wipe');
    const admin = /^#\/admin/.test(location.hash) || document.body.classList.contains('is-admin');
    if (busy === 'in') return; // la cortinilla aún cubre: al cubrir se dibuja la ruta vigente (location.hash)
    if (!on() || !w || admin || busy) { fn(); return; }
    busy = 'in';
    G.timeline({ onComplete: () => { busy = false; G.set(w, { display: 'none' }); } })
      .set(w, { display: 'block', clipPath: 'circle(0% at 100% 0%)' })
      .to(w, { clipPath: 'circle(150% at 100% 0%)', duration: 0.5, ease: 'expo.inOut' })
      .add(() => { busy = 'out'; try { fn(); } catch (e) { console.error(e); } })
      .to(w, { clipPath: 'circle(0% at 0% 100%)', duration: 0.55, ease: 'expo.inOut' }, '+=0.05');
  }

  function scrollTo(el) {
    if (lenis) lenis.scrollTo(el, { offset: -90, duration: 1.1 });
    else { const y = el.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' }); }
  }

  // menú de celular abierto: la página de atrás no se desplaza
  function lock(on) { if (lenis) { if (on) lenis.stop(); else lenis.start(); } }

  TF.fx = { page, intro, go, scrollTo, grid, lock };
})();
