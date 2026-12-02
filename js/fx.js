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
  if (G && ST) G.registerPlugin(ST); if (G && Split) G.registerPlugin(Split);
  // antes de que llegue /api/site se usan los ajustes de la visita anterior (tf_fx), para no animar si el dueño lo apagó
  const cachedFx = () => { try { return JSON.parse(localStorage.getItem('tf_fx') || '{}') || {}; } catch (e) { return {}; } };
  const opts = () => Object.assign({ intro: true, motion: true, cursor: true }, TF.DB.data ? (TF.DB.data.settings || {}).fx || {} : cachedFx());
  // también se apaga con «Pausar animaciones» del pie de página (TF.quieto, guardado en este navegador)
  const on = () => !!(G && ST) && !reduce.matches && opts().motion !== false && !(TF.quieto && TF.quieto());
  const EO = 'expo.out';

  let ctx = null, lenis = null, cleanups = [], introActive = false, heroTl = null, busy = false;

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

  /* ---------- portada ---------- */
  function heroAnim() {
    const hero = $('.hero'); if (!hero) return;
    const tl = G.timeline({ paused: true, defaults: { ease: EO } });
    // por palabras y letras (nunca se parte una palabra); el renglón grande con degradado entra completo
    const lines = $$('.hero-title .ln > span:not(.big)', hero), big = $('.hero-title .big', hero);
    if (Split && lines.length) {
      const sp = new Split(lines, { type: 'words,chars' });
      tl.from(sp.chars, { yPercent: 115, rotate: 6, duration: 0.7, stagger: 0.016 }, 0.05);
    }
    if (big) tl.from(big, { yPercent: 105, rotate: 4, duration: 0.8 }, 0.2);
    // en total ~1 s: el botón principal ya se puede tocar al segundo (antes 1.4 s más la intro)
    // la portada de carrusel no tiene fondo animado, piso ni productos flotando: solo se anima lo que existe
    const has = (q) => !!hero.querySelector(q);
    if (has('.hero-blob')) tl.from('.hero-blob', { scale: 0.85, opacity: 0, duration: 1.1 }, 0);
    if (has('.stage-floor')) tl.from('.stage-floor', { scaleX: 0.6, opacity: 0, duration: 0.7 }, 0.2);
    if (has('.flo')) tl.from('.flo', { y: 24, scale: 0.85, opacity: 0, duration: 0.6, stagger: 0.06 }, 0.35);
    tl.from('.mascot-in', { y: 50, scale: 0.94, opacity: 0, duration: 0.9 }, 0.1)
      .from($$('[data-h]', hero), { y: 16, opacity: 0, duration: 0.6, stagger: 0.05, clearProps: 'transform,opacity', onStart: () => hero.querySelectorAll('[data-h]').forEach((e) => e.classList.add('rv-wait')), onComplete: () => hero.querySelectorAll('[data-h]').forEach((e) => e.classList.remove('rv-wait')) }, 0.25);
    heroTl = tl;
    if (!introActive) tl.play();
    heroProgress(hero);
  }
  // parallax SIN estado: el progreso se calcula siempre desde scrollY (no queda pegado tras resize/pestaña oculta)
  let heroOff = null;
  function heroProgress(hero) {
    if (heroOff) heroOff();
    let rf = 0, lastHp = 0;
    const calc = () => {
      rf = 0;
      // primero todas las lecturas de diseño y después las escrituras (así no se fuerza un recálculo por cuadro)
      const h = hero.offsetHeight || 1, y = Math.max(0, window.scrollY || window.pageYOffset || 0), hp = Math.min(1, y / h);
      const ctas = hero.querySelector('.hero-ctas'), hd = $('.hdr');
      // el texto solo se desvanece cuando sus botones ya van saliendo por arriba (no mientras están a media pantalla;
      // en celular la portada es muy alta y con --hp se opacaban al quedar centrados). Se toma el borde real del
      // encabezado (sube al ocultarse) y se descuenta el desplazamiento propio del texto (--hp anterior × 60 px).
      const b = ctas ? ctas.getBoundingClientRect().bottom + lastHp * 60 : 0;
      const top = hd ? Math.max(0, hd.getBoundingClientRect().bottom) : 0, zone = Math.max(120, window.innerHeight * 0.22);
      hero.style.setProperty('--hp', hp.toFixed(4)); lastHp = hp;
      hero.style.setProperty('--cf', ctas ? Math.min(1, Math.max(0, (top + zone - b) / zone)).toFixed(4) : '0');
    };
    const req = () => { if (!rf) rf = requestAnimationFrame(calc); };
    ['scroll', 'resize', 'pageshow', 'orientationchange'].forEach((ev) => window.addEventListener(ev, req, { passive: true }));
    document.addEventListener('visibilitychange', req);
    heroOff = () => { ['scroll', 'resize', 'pageshow', 'orientationchange'].forEach((ev) => window.removeEventListener(ev, req)); document.removeEventListener('visibilitychange', req); if (rf) cancelAnimationFrame(rf); heroOff = null; };
    cleanups.push(() => heroOff && heroOff());
    calc();
  }
  function headings() {
    if (!Split) return;
    $$('.split').forEach((h) => {
      if (h.closest('.hero')) return;
      const sp = new Split(h, { type: 'words,chars', wordsClass: 'split-w' }); // .split-w (no .sw, que es el interruptor del panel): una palabra nunca se parte entre renglones
      G.from(sp.chars, { yPercent: 105, opacity: 0, duration: 0.6, ease: EO, stagger: 0.014, scrollTrigger: { trigger: h, start: 'top 90%', once: true } });
    });
  }
  function reveals() {
    const els = $$('[data-r]').filter((e) => !e.closest('.hero'));
    if (!els.length) return;
    // mientras entran, sin transición CSS de transform (si no, la suaviza cuadro por cuadro y se ve tarde)
    els.forEach((e) => e.classList.add('rv-wait'));
    G.set(els, { y: 16, opacity: 0 });
    ST.batch(els, { start: 'top 92%', once: true, onEnter: (b) => G.to(b, { y: 0, opacity: 1, duration: 0.5, ease: EO, stagger: 0.05, overwrite: 'auto', clearProps: 'transform', onComplete: () => b.forEach((e) => e.classList.remove('rv-wait')) }) });
    cleanups.push(() => els.forEach((e) => e.classList.remove('rv-wait')));
    // las .page-h de páginas interiores aparecen al entrar (no esperan scroll)
    const ph = $$('.page-h [data-h]'); if (ph.length) G.from(ph, { y: 14, opacity: 0, duration: 0.55, ease: EO, stagger: 0.06, delay: 0.1 });
    const pa = $('.page-art'); if (pa) G.from(pa, { y: 30, opacity: 0, scale: 0.94, duration: 0.7, ease: EO, delay: 0.15 });
  }
  function images() {
    $$('.fac-img, .tr-img, .post-img').forEach((w, i) => {
      const st = { trigger: w, start: 'top 88%', once: true };
      G.fromTo(w, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power3.out', delay: (i % 3) * 0.06, scrollTrigger: st });
      const im = w.querySelector('img'); if (im) G.fromTo(im, { scale: 1.12 }, { scale: 1, duration: 0.9, ease: EO, delay: (i % 3) * 0.06, scrollTrigger: st });
    });
  }
  // la tienda (hoja clara) «sube» como una tarjeta al entrar
  function sheet() {
    $$('.sheet').forEach((s) => G.fromTo(s, { y: 60, scale: 0.97 }, { y: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'top 55%', scrub: 0.6 } }));
  }
  // proceso: el paso a la mitad de la pantalla manda el estado del celular (roto → desarmado → pieza nueva → armado y listo)
  function proceso() {
    const steps = $$('#steps .step'); if (!steps.length) return;
    // las propuestas (data-v) arrancan en 0 = celular roto en reposo, y la escena 1 se reproduce al llegar a la sección
    const min = $('#pp') && $('#pp').dataset.v ? 0 : 1;
    TF.setStep(min);
    // cada paso se activa al cruzar su borde superior la línea del 62 % y se regresa al anterior al volver a subir;
    // así un deslizamiento rápido con el dedo nunca se salta un paso (onToggle fallaba si el paso pasaba entero en un cuadro)
    steps.forEach((s) => { const n = +s.dataset.s; ST.create({ trigger: s, start: 'top 62%', onEnter: () => TF.setStep(n), onLeaveBack: () => TF.setStep(Math.max(min, n - 1)) }); });
  }
  // anuncio del asistente: los mensajes del chat entran uno tras otro al aparecer la tarjeta (CSS hace el movimiento)
  function asisPromo() {
    const c = $('.ap-card'); if (!c) return;
    c.classList.add('ap-wait');
    ST.create({ trigger: c, start: 'top 70%', once: true, onEnter: () => c.classList.add('ap-in') });
  }
  function counters() {
    $$('[data-count]').forEach((el) => {
      const n = Number(el.dataset.count), pre = el.dataset.pre || '', suf = el.dataset.suf || '';
      if (!isFinite(n)) return;
      const o = { v: 0 }; el.textContent = pre + '0' + suf;
      G.to(o, { v: n, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true }, onUpdate: () => { el.textContent = pre + Math.round(o.v) + suf; } });
    });
  }
  function tickerVelocity() {
    // la cinta se inclina con la velocidad del scroll (sensación de inercia)
    const tracks = $$('.ticker'); if (!tracks.length) return;
    const setters = tracks.map((t) => G.quickTo(t.querySelector('.ticker-skew') || t, 'skewX', { duration: 0.5, ease: 'power3' }));
    let idle = 0;
    ST.create({ onUpdate: (self) => { const v = G.utils.clamp(-10, 10, self.getVelocity() / -260); setters.forEach((s) => s(v)); clearTimeout(idle); idle = setTimeout(() => setters.forEach((s) => s(0)), 180); } });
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
    document.documentElement.classList.toggle('no-neon', opts().cursor === false);
    if (!on()) { stopLenis(); TF.setStep(4); return; }
    startLenis();
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    try {
      ctx = G.context(() => { heroAnim(); headings(); reveals(); images(); sheet(); proceso(); asisPromo(); counters(); tickerVelocity(); });
    } catch (e) {
      // ante cualquier error de animación, se muestra el contenido sin efectos
      if (ctx) ctx.revert(); ctx = null; console.warn('fx', e);
      $$('.ap-wait').forEach((c) => c.classList.remove('ap-wait')); // los mensajes del anuncio nunca quedan ocultos
      if (heroTl) heroTl.progress(1);
      TF.setStep(4); document.documentElement.classList.add('no-fx');
    }
    // las imágenes cambian la altura al cargar: recalcular disparadores
    $$('#app img').forEach((im) => { if (!im.complete) im.addEventListener('load', refreshSoon, { once: true }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshSoon);
  }

  /* ---------- intro: «cargando batería» con la mascota (una vez por sesión) ---------- */
  // Arranca sin esperar a /api/site: la batería se llena mientras cargan los datos y la página se descubre
  // solo cuando ya está dibujada (ready). Devuelve { ready }.
  function intro() {
    const none = { ready() {} };
    const el = $('#intro'); if (!el) return none;
    const skip = document.documentElement.classList.contains('no-intro') || !on() || opts().intro === false || /^#\/admin/.test(location.hash);
    if (skip) { el.remove(); document.documentElement.classList.add('no-intro'); return none; }
    introActive = true;
    try { sessionStorage.setItem('tf_intro', '1'); } catch (e) {}
    const s = (TF.DB.data || {}).settings || (window.TF_DEFAULTS || {}).settings || {};
    const lg = $('#intro-logo');
    // con el logo de Orange incluido en el sitio se conserva la naranja que se dibuja; un logo subido sale tal cual
    const raw = TF.safeUrl(s.logo), src = raw === 'assets/logo-orange.webp' ? '' : TF.fresh(raw);
    // la naranja «se dibuja»: contorno trazado en barrido, relleno de abajo hacia arriba y circuitos que se encienden.
    // Las tres capas salen de la misma imagen del logo (assets/logo-anim); al terminar queda el logo exacto.
    if (lg) lg.innerHTML = src ? `<img src="${TF.esc(src)}" alt="">`
      : '<div class="lg-draw"><img class="lg-c" src="assets/logo-anim/contorno.webp?v=3" alt=""><img class="lg-f" src="assets/logo-mark-256.webp?v=2" alt=""><img class="lg-k" src="assets/logo-anim/circuitos.webp" alt=""></div>';
    const city = $('#intro-city'); if (city) city.textContent = 'Cargando';
    const num = $('#intro-n'), n = { v: 0 };
    const done = () => { el.remove(); introActive = false; document.documentElement.classList.add('no-intro'); };
    const END = src ? 0.9 : 1.1; // el dibujo de la naranja pide 0.2 s más (antes 1.3/1.6 s: se sentía lento en cada visita)
    const tl = G.timeline({ onComplete: done });
    if (src) tl.from('#intro-logo img', { y: 30, scale: 0.85, opacity: 0, duration: 0.7, ease: EO }, 0);
    else {
      // barrido del contorno: polígono desde el centro del cuerpo (44 %, 64 %), empieza en el tallo (−100°) y gira en sentido horario
      const c = $('#intro-logo .lg-c'), sw = { a: 0 };
      const sweep = () => { const pts = ['44% 64%']; const a0 = -100, a1 = a0 + sw.a;
        for (let t = a0; t < a1; t += 8) pts.push(`${(44 + 220 * Math.cos(t * Math.PI / 180)).toFixed(1)}% ${(64 + 220 * Math.sin(t * Math.PI / 180)).toFixed(1)}%`);
        pts.push(`${(44 + 220 * Math.cos(a1 * Math.PI / 180)).toFixed(1)}% ${(64 + 220 * Math.sin(a1 * Math.PI / 180)).toFixed(1)}%`);
        if (c) c.style.clipPath = sw.a >= 360 ? 'none' : `polygon(${pts.join(',')})`; };
      sweep();
      G.set('#intro-logo .lg-f', { clipPath: 'inset(100% 0% 0% 0%)' });
      G.set('#intro-logo .lg-k', { clipPath: 'inset(100% 100% 0% 0%)' });
      tl.from('#intro-logo .lg-draw', { y: 16, opacity: 0, duration: 0.45, ease: EO }, 0)
        .to(sw, { a: 360, duration: 0.55, ease: 'power2.inOut', onUpdate: sweep }, 0.05)
        .to('#intro-logo .lg-f', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: 'power2.out' }, 0.4)
        .to('#intro-logo .lg-c', { opacity: 0, duration: 0.2, ease: 'power2.out' }, 0.7)
        .to('#intro-logo .lg-k', { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.25, ease: 'expo.out' }, 0.7)
        // el brillo se apaga antes de END: los circuitos ya están en el logo, así el cuadro final es el logo exacto
        .to('#intro-logo .lg-k', { opacity: 0, duration: 0.15, ease: 'power2.out' }, 0.93);
    }
    tl.to(n, { v: 100, duration: END - 0.2, ease: 'power2.inOut', onUpdate: () => { if (num) num.textContent = Math.round(n.v) + '%'; } }, 0.1)
      .to('#intro-bar', { scaleX: 1, duration: END - 0.2, ease: 'power2.inOut' }, 0.1)
      .addPause(END)
      .to('.intro-in', { y: -16, opacity: 0, duration: 0.25, ease: 'power3.out' }, END)
      .to(el, { clipPath: 'circle(0% at 50% 50%)', duration: 0.5, ease: 'power3.out' }, END)
      .add(() => { introActive = false; if (heroTl) heroTl.play(); }, END);
    // tocar o presionar una tecla la acelera (nadie se queda esperando la animación)
    const hurry = () => tl.timeScale(3);
    el.addEventListener('pointerdown', hurry, { once: true }); window.addEventListener('keydown', hurry, { once: true });
    let listo = false;
    return { ready() { if (listo) return; listo = true; if (tl.paused()) tl.play(); else tl.removePause(END); } };
  }

  /* ---------- cortinilla entre páginas (naranja con la mascota) ---------- */
  function go(fn) {
    const w = $('#wipe');
    const admin = /^#\/admin/.test(location.hash) || document.body.classList.contains('is-admin');
    if (busy === 'in') return; // la cortinilla aún cubre: al cubrir se dibuja la ruta vigente (location.hash)
    if (!on() || !w || admin || busy) { fn(); return; }
    busy = 'in';
    // en celular (toque) no hay cortinilla: un fundido corto de la página (120 + 160 ms) se siente inmediato
    if (window.matchMedia('(pointer: coarse)').matches) {
      const app = $('#app');
      G.timeline({ onComplete: () => { busy = false; G.set(app, { clearProps: 'opacity' }); } })
        .to(app, { opacity: 0, duration: 0.12, ease: 'power2.out' })
        .add(() => { busy = 'out'; try { fn(); } catch (e) { console.error(e); } })
        .to(app, { opacity: 1, duration: 0.16, ease: 'power2.out' });
      return;
    }
    // computadora: cortinilla naranja, 0.6 s en total (antes 1.1 s)
    G.timeline({ onComplete: () => { busy = false; G.set(w, { display: 'none' }); } })
      .set(w, { display: 'block', clipPath: 'circle(0% at 100% 0%)' })
      .to(w, { clipPath: 'circle(150% at 100% 0%)', duration: 0.28, ease: 'power3.inOut' })
      .add(() => { busy = 'out'; try { fn(); } catch (e) { console.error(e); } })
      .to(w, { clipPath: 'circle(0% at 0% 100%)', duration: 0.32, ease: 'power3.out' });
  }

  function scrollTo(el) {
    if (lenis) lenis.scrollTo(el, { offset: -90, duration: 0.8 });
    else { const y = el.getBoundingClientRect().top + window.scrollY - 80; window.scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' }); }
  }

  // menú de celular abierto: la página de atrás no se desplaza
  function lock(on) { if (lenis) { if (on) lenis.stop(); else lenis.start(); } }

  TF.fx = { page, intro, go, scrollTo, grid, lock };
})();
