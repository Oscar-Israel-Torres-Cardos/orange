/* Prueba de uso real (Playwright) contra la vista local: node tools/vista-local.js con PRECIOS=1, luego
   node tests/recorrido.js [url]. Recorre portada, cotizador, tienda + pedido, asistente, novedades, panel y movimiento reducido,
   en computadora (1440 px) y celular (390 px). Falla si hay errores de JS o desborde horizontal. */
const { chromium } = require('playwright');
const path = require('path');
const URL0 = process.argv[2] || 'http://localhost:4180';
let fallas = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fallas++; };

async function sitio(b, nombre, vp, extra) {
  console.log(`\n${nombre} (${vp.width} px)`);
  const ctx = await b.newContext(Object.assign({ viewport: vp }, extra || {}));
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && !/^Failed to load resource/.test(m.text()) && errs.push(m.text()));
  // respuestas fallidas: se revisan por dirección. Esperadas: 503 del asistente (IA apagada en local) y 404 del rastreo (folio equivocado a propósito)
  p.on('response', (r) => { const u = r.url(); if (r.status() >= 400 && !(/\/api\/(asistente|taller)$/.test(u) && [400, 404, 429, 503].includes(r.status()))) errs.push(r.status() + ' ' + u); });
  const desborde = () => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await p.goto(URL0 + '/#/'); await p.waitForSelector('.hero-title'); await p.waitForTimeout(2600);
  ok(await p.locator('.hero-title').evaluate((e) => /manos/i.test(e.textContent)), 'portada con título');
  ok(await p.locator('.hero-mascot').isVisible(), 'mascota visible');
  ok((await desborde()) <= 0, 'sin desborde horizontal en inicio');

  // portada: «Lo nuevo» va justo debajo de la portada, las fichas ya no están (sus datos se escriben en la cinta) y el anuncio abre el asistente
  ok(await p.evaluate(() => { const h = document.querySelector('.hero'); const n = h && h.nextElementSibling; return !!n && n.id === 'lo-nuevo'; }), '«Lo nuevo» debajo de la portada');
  ok(await p.locator('.hero .feats').count() === 0 && await p.locator('.tk-info, .tk-list').count() === 0, 'sin fichas: los datos breves se escriben en la cinta');
  ok(await p.locator('#diagnostico').count() === 0, 'sin cotizador en el inicio');
  // portada dinámica: carrusel con los flyers de Novedades (lo más nuevo primero) y tarjeta de marca con los botones
  // 2-dic: el logo de Orange (imagen) va en el encabezado, sin texto al lado, y lleva al inicio
  ok(await p.locator('.hdr .logo img.logo-img').evaluate((i) => i.complete && i.naturalWidth > 0) && await p.locator('.hdr .logo .wm, .hdr .logo small').count() === 0 && await p.locator('.hdr .logo').getAttribute('href') === '#/', 'logo de imagen en el encabezado, sin texto, enlaza al inicio');
  ok(await p.locator('.hero.hc .hc-slide').count() === 4 && /cambio de pantalla/i.test(await p.locator('.hc-slide').first().getAttribute('aria-label')), 'carrusel de novedades en la portada');
  // 1-dic: el carrusel ocupa todo el ancho (sin tarjeta lateral) y la mascota se sienta en su esquina sin tapar controles
  ok(await p.locator('.hc-side, .hero.hc .hero-ctas').count() === 0 && await p.locator('.hero .flo').count() === 0, 'portada sin tarjeta lateral ni productos flotantes');
  ok(await p.evaluate(() => document.querySelector('.hc-car').getBoundingClientRect().width >= window.innerWidth * 0.95), 'carrusel a todo lo ancho');
  ok(await p.evaluate(() => { const m = document.querySelector('.hc-m'); if (!m) return false; const a = m.getBoundingClientRect(); const hit = (e) => { if (!e) return false; const b = e.getBoundingClientRect(); return b.width && !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom); };
    return document.querySelector('.hc-car').contains(m) && ![...document.querySelectorAll('.hc-dots button, .hc-arr')].some(hit) && !hit(document.querySelector('.hc-slide .more')); }), 'mascota en el carrusel sin tapar flechas, puntos ni «Ver más»');
  ok(await p.locator('#novedades').count() === 0, 'sin carrusel de novedades repetido más abajo');
  // 2-dic: el carrusel cambia solo en todos los dispositivos (sin «reducir movimiento»); bajar con la rueda encima no lo detiene
  { const quiet = await p.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
    const at = () => p.evaluate(() => [...document.querySelectorAll('.hc-dots button')].findIndex((d) => d.classList.contains('on')));
    await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(300);
    if (p.viewportSize().width > 900) { const bb = await p.locator('.hc-car').boundingBox(); await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.wheel(0, 40); await p.mouse.move(5, 5); await p.evaluate(() => scrollTo(0, 0)); }
    const a0 = await at(); await p.waitForTimeout(7200); const a1 = await at();
    ok(quiet ? a1 === a0 : a1 !== a0, quiet ? 'con «reducir movimiento» el carrusel no avanza solo' : 'el carrusel cambia solo (' + a0 + ' → ' + a1 + ')'); }
  // carrusel: los puntos y las flechas cambian de aviso (el paso se mide en la página, no con un hueco fijo)
  await p.click('.hc-dots button:nth-child(3)'); await p.waitForTimeout(900);
  ok(await p.locator('.hc-dots button:nth-child(3)').getAttribute('aria-current') === 'true', 'el punto 3 lleva al aviso 3');
  if (vp.width > 700) {
    await p.hover('#car', { position: { x: 30, y: 60 } }); await p.click('.hc-arr.next'); await p.waitForTimeout(900);
    ok(await p.locator('.hc-dots button:nth-child(4)').getAttribute('aria-current') === 'true', 'la flecha «siguiente» avanza');
    await p.focus('.hc-arr.prev');
    ok(await p.locator('.hc-arr.prev').evaluate((e) => getComputedStyle(e).opacity === '1'), 'la flecha se ve al llegar con el teclado');
  } else ok(await p.locator('.hc-arr').first().isHidden(), 'en celular sin flechas (se desliza)');
  // Facebook con su logotipo: encabezado (si cabe), pie y contacto
  ok(await p.locator('.ftr .fb-btn svg').count() === 1 && await p.locator('#contacto .fb-btn svg').count() === 1, 'Facebook con logotipo en contacto y pie');
  ok(vp.width < 384 || await p.locator('.hdr .fb-h').isVisible(), 'Facebook en el encabezado');
  await p.locator('#asistente-nuevo').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
  await p.click('[data-a="asis-go"]'); await p.waitForTimeout(500);
  ok(await p.locator('.asis').evaluate((e) => e.classList.contains('open')), 'el anuncio abre el asistente');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);

  // cotizador (página Reparación): equipo → falla → modelo → enlace de WhatsApp con todo
  await p.goto(URL0 + '/#/reparacion'); await p.waitForTimeout(1500);
  await p.locator('#diagnostico').scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await p.click('.dev[data-d="Tablet"]');
  ok(await p.locator('.dev[data-d="Tablet"]').getAttribute('aria-checked') === 'true', 'elige Tablet');
  ok(await p.locator('.issue', { hasText: 'Laptop' }).count() === 0, 'la falla de laptop no aparece para tablet');
  await p.click('.issue:has-text("Centro de carga")'); await p.waitForTimeout(400);
  const href = decodeURIComponent(await p.getAttribute('#dg-wa', 'href'));
  ok(/Equipo: Tablet/.test(href) && /Falla: Centro de carga/.test(href) && /wa\.me\/529994090309/.test(href), 'cotización por WhatsApp como alternativa');
  // la sección lleva al asistente con equipo y falla ya elegidos (sin IA en local: pregunta directo el modelo)
  await p.click('[data-t="asis-from"]'); await p.waitForTimeout(900);
  ok(await p.locator('.asis').evaluate((e) => e.classList.contains('open')) && /parece más|marca y modelo/i.test(await p.locator('#ch-list').innerText()), 'diagnóstico lleva al asistente y sigue con el síntoma o el modelo');
  await p.click('.ch-new'); await p.waitForTimeout(200);
  ok((await p.locator('#ch-list .ch-m').count()) === 1, 'botón «Nueva» reinicia la plática');
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  await p.click('.issue[data-id="otro"]'); ok(/Otra falla/.test(await p.locator('#dg-out').innerText()), 'opción «Otra falla»');

  // tienda: filtro, búsqueda, carrito y pedido
  await p.goto(URL0 + '/#/tienda'); await p.waitForTimeout(1500);
  await p.click('.cat-t[data-c="Fundas"]'); await p.waitForTimeout(500);
  const cats = await p.locator('#grid .card .cat').allInnerTexts();
  ok(cats.length >= 1 && cats.every((c) => /fundas/i.test(c)), 'filtro por categoría (' + cats.length + ')');
  await p.click('.cat-t[data-c="Todos"]'); await p.fill('#s-q', 'hidrogel'); await p.waitForTimeout(300);
  ok(await p.locator('#grid .card').count() === 1, 'búsqueda «hidrogel»');
  await p.fill('#s-q', 'funda iphone'); await p.waitForTimeout(300);
  ok(await p.locator('#grid .card').count() >= 1, 'búsqueda por palabras «funda iphone»');
  await p.fill('#s-q', ''); await p.waitForTimeout(300);
  await p.locator('#grid .card [data-a="add"]').first().click();
  await p.locator('#grid .card [data-a="add"]').nth(1).click();
  ok(await p.locator('#cart-n').innerText() === '2', 'contador del carrito');
  ok((await desborde()) <= 0, 'sin desborde en tienda');
  // dic-2026: piezas disponibles como Mercado Libre; agotado visible pero no seleccionable; burbuja del pedido junto al asistente
  const stk = (id) => p.locator(`#grid .card:has([data-id="${id}"]) .stk`).first().innerText();
  ok(await stk('x1') === '+50 disponibles' && await stk('x2') === '24 disponibles', 'piezas disponibles en la tarjeta (+50 y 24)');
  ok(await stk('x3') === '¡Últimas 2 disponibles!' && await stk('x5') === '¡Último disponible!', 'últimas piezas resaltadas');
  ok(await p.locator('#grid .card:has([data-id="x4"]) .stk').count() === 0, 'existencia sin confirmar: sin número en la tarjeta');
  ok(await p.locator('#grid .card.out:has([data-id="x7"])').count() === 1 && await p.locator('#grid .card [data-a="add"][data-id="x7"]').isDisabled() && await stk('x7') === 'Sin existencias' && /Agotado/.test(await p.locator('#grid .card [data-a="add"][data-id="x7"]').innerText()), 'agotado visible, sin poder agregarse');
  await p.locator('#grid .card .ph[data-id="x7"]').click(); await p.waitForTimeout(500);
  ok(/Sin existencias por ahora/.test(await p.locator('#modal .m-stk').innerText()) && await p.locator('#modal .qty').count() === 0 && await p.locator('#modal [data-a="add-modal"]').count() === 0 && /cuándo vuelve/i.test(await p.locator('#modal .m-wa').innerText()), 'ficha del agotado: se ve, sin cantidad ni botón activo');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await p.locator('#grid .card .ph[data-id="x2"]').click(); await p.waitForTimeout(500);
  ok(/Cantidad \(23 disponibles\) · ya tienes 1 en tu pedido/.test(await p.locator('#modal .m-qlbl').innerText()) && await p.locator('#modal .m-stk').count() === 0, 'ficha: «Cantidad (23 disponibles) · ya tienes 1 en tu pedido», sin repetirlo');
  ok(await p.locator('#modal [data-a="mq"][data-d="-1"]').isDisabled(), 'el «−» empieza apagado en 1');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  ok(!(await p.locator('#asis-cart').isVisible()), 'con el encabezado a la vista no hay segunda burbuja de carrito');
  await p.evaluate(() => document.querySelector('.hdr').classList.add('hide')); await p.waitForTimeout(400);
  ok(await p.locator('#asis-cart').isVisible() && await p.locator('#asis-cart-n').innerText() === '2' && /2 piezas/.test(await p.locator('#asis-cart').getAttribute('aria-label')), 'al esconderse el encabezado sale la burbuja del pedido con su número');
  await p.click('#asis-cart'); await p.waitForTimeout(500);
  ok(await p.locator('#ov-cart').evaluate((e) => e.classList.contains('on')) && await p.locator('#asis-cart').isHidden(), 'la burbuja abre el pedido y se esconde mientras está abierto');
  // error reportado (dic-2026): al cerrar el pedido el foco quedaba en el encabezado y la burbuja no volvía
  await p.locator('#drawer header [data-a="close-cart"]').click(); await p.waitForTimeout(500);
  ok(await p.locator('#asis-cart').isVisible(), 'al cerrar el pedido la burbuja regresa');
  for (let k = 0; k < 4; k++) { await p.mouse.wheel(0, -300); await p.waitForTimeout(120); }
  await p.waitForTimeout(400);
  for (let k = 0; k < 6; k++) { await p.mouse.wheel(0, 300); await p.waitForTimeout(120); }
  await p.waitForTimeout(600);
  ok(await p.locator('#asis-cart').isVisible(), 'después de subir y bajar la burbuja vuelve a salir');
  // con teclado, el encabezado escondido sale al recibir el foco (antes .hdr.hide ganaba por orden)
  await p.focus('.hdr .logo'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!document.activeElement.closest('.hdr') && document.querySelector('.hdr').classList.contains('hide') && document.querySelector('.hdr').getBoundingClientRect().bottom > 10), 'con Tab el encabezado escondido vuelve a verse');
  await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(500);
  await p.click('#asis-cart'); await p.waitForTimeout(500);
  { const n0 = await p.locator('#drawer .ci').count(); await p.locator('#drawer [data-a="qty"][data-d="-1"]').first().click(); await p.waitForTimeout(300);
    ok(await p.locator('#drawer .ci').count() === n0 - 1 && /Quitaste/.test(await p.locator('#drawer .ci-undo').innerText()), 'al quitar un producto aparece «Deshacer»');
    await p.click('#drawer [data-a="undo-rm"]'); await p.waitForTimeout(300);
    ok(await p.locator('#drawer .ci').count() === n0 && await p.locator('#drawer .ci-undo').count() === 0 && await p.evaluate(() => document.activeElement && document.activeElement.dataset.a === 'qty'), '«Deshacer» lo regresa al pedido y el foco vuelve a su fila'); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  // el encabezado se oculta al bajar; como haría una persona, se sube un poco para que vuelva a aparecer
  await p.mouse.wheel(0, -600); await p.waitForTimeout(500);
  await p.click('[data-a="open-cart"]'); await p.waitForTimeout(500);
  await p.click('[data-a="send-order"]'); ok(/nombre/i.test(await p.locator('#c-name-err').innerText()) && await p.locator('#c-name-err').isVisible(), 'pide nombre antes de enviar');
  await p.fill('#c-name', 'Prueba'); await p.fill('#c-note', 'iPhone 13');
  // un solo toque: se abre la pestaña de WhatsApp con el pedido ya escrito (sin segundo botón)
  await p.context().route(/https:\/\/(wa\.me|api\.whatsapp\.com)\//, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: 'whatsapp' })); // sin salir a internet
  const [pop] = await Promise.all([p.context().waitForEvent('page', { timeout: 8000 }).catch(() => null), p.click('[data-a="send-order"]')]);
  await p.waitForSelector('#wa-send');
  if (pop) await pop.waitForURL(/wa\.me|whatsapp/, { timeout: 8000 }).catch(() => {});
  ok(!!pop && /wa\.me\/529994469278/.test(decodeURIComponent(pop.url())) && /Nombre: Prueba/.test(decodeURIComponent(pop.url())) && /Pedido [A-Z0-9]{4}/.test(decodeURIComponent(pop.url())), 'un toque abre WhatsApp con el pedido y su referencia');
  const popUrl = pop ? pop.url() : '';
  if (pop) await pop.close().catch(() => {});
  const wa = decodeURIComponent(await p.getAttribute('#wa-send', 'href'));
  ok(/wa\.me\/529994469278/.test(wa), 'pedido va al WhatsApp de accesorios');
  ok(!/Pedido #\d+/.test(wa) && /Pedido [A-Z0-9]{4}/.test(wa) && /Nombre: Prueba/.test(wa) && /iPhone 13/.test(wa), 'pedido registrado con mensaje de WhatsApp');
  ok(/^Pedido [A-Z0-9]{4}$/.test((await p.locator('#drawer header h3').innerText()).trim()) && /Último paso/.test(await p.locator('#drawer .done').innerText()), 'pantalla final: un solo identificador y «Último paso»');
  { const r1 = (decodeURIComponent(popUrl).match(/Pedido ([A-Z0-9]{4})/) || [])[1], r2 = (wa.match(/Pedido ([A-Z0-9]{4})/) || [])[1]; ok(!!r1 && r1 === r2, 'la misma referencia en el primer WhatsApp y en «¿No se abrió?»'); }
  await p.keyboard.press('Escape');

  // producto sin precio: modal con «Consultar precio»
  // asistente (antes se sube: al bajar, el asistente se esconde)
  for (let k = 0; k < 4; k++) { await p.mouse.wheel(0, -400); await p.waitForTimeout(120); }
  await p.waitForTimeout(500);
  await p.click('.asis-btn'); await p.waitForTimeout(300);
  ok(await p.locator('.asis').evaluate((e) => e.classList.contains('open')), 'abre asistente');
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  ok(!(await p.locator('.asis').evaluate((e) => e.classList.contains('open'))), 'Esc cierra asistente');
  // diagnóstico con el asistente (sin IA en la vista local → modo guiado) hasta registrar un folio y rastrearlo
  await p.click('.asis-btn'); await p.waitForTimeout(300); await p.click('.ch-new'); await p.waitForTimeout(200);
  await p.fill('#ch-in', 'a mi Samsung se le infló la batería'); await p.press('#ch-in', 'Enter'); await p.waitForTimeout(800);
  ok(/no lo cargues/.test(await p.locator('#ch-list').innerText()), 'modo guiado: aviso de seguridad por batería inflada');
  await p.click('.ch-new'); await p.waitForTimeout(200);
  await p.fill('#ch-in', '¿a qué hora abren?'); await p.press('#ch-in', 'Enter'); await p.waitForTimeout(500);
  ok(/horario/i.test(await p.locator('#ch-list').innerText()), 'modo guiado: responde preguntas frecuentes');
  await p.click('.ch-new'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  await p.click('.asis-btn'); await p.waitForTimeout(300);
  await p.click('.ch-chips .chip:has-text("Diagnosticar")'); await p.waitForTimeout(300);
  await p.fill('#ch-in', 'Mi celular no carga'); await p.press('#ch-in', 'Enter'); await p.waitForTimeout(800);
  ok(/parece más/.test(await p.locator('#ch-list').innerText()), 'sin IA: modo guiado entiende «celular» y «no carga» y pregunta el síntoma');
  await p.click('.ch-chips .chip:has-text("No prende nada")'); await p.waitForTimeout(250);
  ok(/marca y modelo/.test(await p.locator('#ch-list').innerText()), 'modo guiado pide el modelo');
  await p.fill('#ch-in', 'Samsung A54'); await p.press('#ch-in', 'Enter'); await p.waitForTimeout(250);
  await p.click('.ch-chips .chip:has-text("nada de eso")'); await p.waitForTimeout(400);
  ok(/En el taller se revisa/.test(await p.locator('.ch-diag').innerText()), 'diagnóstico con lo que se revisa en el taller');
  ok(await p.locator('.ch-diag').isVisible() && /Samsung/.test(await p.locator('.ch-diag').innerText()), 'diagnóstico base con el equipo');
  ok(await p.locator('#ch-list .ch-prods').count() === 0, 'sin sugerencias de productos durante el diagnóstico');
  // 2-dic: foto del equipo desde el chat (se reduce en el teléfono y le llega al técnico con el folio)
  await p.setInputFiles('#ch-file', path.join(__dirname, 'foto-equipo.jpg')); await p.waitForTimeout(900);
  ok(await p.locator('#ch-list .ch-m.u .ch-photo').count() === 1 && await p.locator('#ch-list .ch-m.u .ch-photo').evaluate((i) => i.naturalWidth > 0 && i.naturalWidth <= 1024), 'la foto se ve en la plática, ya reducida (máx. 1024 px)');
  ok(/técnico/.test(await p.locator('#ch-list > .ch-m.b').last().innerText()), 'el asistente confirma que la foto le llega al técnico');
  ok(await p.locator('#ch-list .ch-diag').count() === 1 && !/parece más|marca y modelo/.test(await p.locator('#ch-list > .ch-m.b').last().innerText()), 'la foto no repite el diagnóstico ni la pregunta');
  ok(await p.locator('.ch-note').isVisible() && /contraseñas/.test(await p.locator('.ch-note').innerText()), 'aviso fijo de privacidad sobre la barra');
  ok((await p.locator('.ch-cam .ch-camn').innerText().catch(() => '')) === '1/3', 'contador de fotos en la cámara (1/3)');
  await p.setInputFiles('#ch-file', [path.join(__dirname, 'foto-equipo.jpg'), path.join(__dirname, 'foto-equipo.jpg'), path.join(__dirname, 'foto-equipo.jpg')]); await p.waitForTimeout(1500);
  ok(await p.locator('#ch-list .ch-photo').count() === 3 && await p.locator('.ch-cam').getAttribute('aria-disabled') === 'true', 'varias fotos a la vez, con tope de 3 y cámara atenuada');
  await p.locator('#ch-list .ch-phx').last().click(); await p.waitForTimeout(300);
  ok(await p.locator('#ch-list .ch-photo').count() === 2 && (await p.locator('.ch-cam .ch-camn').innerText()) === '2/3' && await p.locator('.ch-cam').getAttribute('aria-disabled') === 'false', 'se puede quitar una foto antes del folio');
  await p.locator('#ch-list .ch-diag [data-t="agenda"]').last().click(); await p.waitForTimeout(300);
  await p.fill('.ch-form [name="n"]', 'Prueba Folio'); await p.fill('.ch-form [name="p"]', '9991112233');
  await p.click('.ch-times button:has-text("Paso cuando pueda")'); await p.click('.ch-form [type="submit"]'); await p.waitForTimeout(900);
  const fol = (await p.locator('.ch-folio .fol').innerText().catch(() => '')).trim();
  ok(/^OR-\d{4}$/.test(fol), 'registra folio desde el asistente (' + fol + ')');
  ok(/Tus 2 fotos/.test(await p.locator('.ch-folio').innerText()) && /Fotos%3A%202/.test(await p.locator('.ch-folio a[href*="wa.me"]').getAttribute('href')) && await p.locator('#ch-list .ch-phx').count() === 0, 'el folio y su WhatsApp dicen cuántas fotos llegaron');
  { const n0 = await p.locator('#ch-list .ch-photo').count(); await p.setInputFiles('#ch-file', path.join(__dirname, 'foto-equipo.jpg')); await p.waitForTimeout(900);
    ok(await p.locator('.ch-cam').getAttribute('aria-disabled') === 'true' && await p.locator('#ch-list .ch-photo').count() === n0, 'con el folio registrado ya no se aceptan fotos que no llegarían'); }
  ok(await p.locator('#ch-list > .ch-m:last-of-type .ch-prods').count() === 1 && await p.locator('#ch-list .ch-prods').count() === 1, 'productos sugeridos solo al final, después del folio');
  await p.click('.ch-folio a:has-text("rastreo")'); await p.waitForTimeout(1500);
  ok(/#\/rastreo\/[a-f0-9]{32}/.test(p.url()) && /Aún no recibimos/.test(await p.locator('.trk-card h2').innerText().catch(() => '')) && await p.locator('.trk-tl').count() === 0, 'la cita no se rastrea: avisa que se activa al dejar el equipo');
  ok((await desborde()) <= 0, 'sin desborde en Rastreo');
  await p.goto(URL0 + '/#/rastreo'); await p.waitForTimeout(1000);
  await p.fill('.trk-form [name="f"]', fol.replace(/\D/g, '')); await p.fill('.trk-form [name="t"]', '0000'); await p.click('.trk-form [type="submit"]'); await p.waitForTimeout(700);
  ok(await p.locator('.trk-err').count() === 1, 'folio con dígitos equivocados no se muestra');
  await p.fill('.trk-form [name="t"]', '2233'); await p.click('.trk-form [type="submit"]'); await p.waitForTimeout(700);
  ok(await p.locator('.trk-card').count() === 1, 'rastreo con folio + 4 dígitos');
  await p.goto(URL0 + '/#/reparacion'); await p.waitForTimeout(1500);
  ok(await p.locator('.rep-row').count() === 11 && (await desborde()) <= 0, 'Reparación con 11 filas y sin desborde');
  await p.click('.rep-row[data-id="r2"]'); await p.waitForTimeout(900);
  ok(/centro de carga/i.test(await p.locator('#dg-out').innerText()), 'una fila de la lista abre el cotizador con esa falla');
  ok(await p.locator('.rep-row:visible').count() === 6, 'lista de precios corta (6 a la vista)');
  await p.click('[data-a="rep-all"]'); await p.waitForTimeout(300);
  ok(await p.locator('.rep-row:visible').count() === 11 && await p.locator('[data-a="rep-all"]').count() === 0, '«Ver los precios» muestra todas');

  // novedades y nota
  await p.goto(URL0 + '/#/novedades'); await p.waitForTimeout(1200);
  ok(await p.locator('.pcard').count() === 4, 'página de novedades');
  ok(await p.locator('.pcard .post-tag, .post-tag').count() === 0 && await p.locator('.pcard').first().evaluate((e) => getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)'), 'publicaciones abiertas, sin ficha ni etiqueta (solo fecha)');
  await p.locator('.pcard').first().click(); await p.waitForTimeout(1500);
  ok(await p.locator('.post h1').isVisible(), 'abre nota completa');
  await p.goto(URL0 + '/#/contacto'); await p.waitForTimeout(1200);
  ok(await p.locator('.hrs div').count() === 1 && (await desborde()) <= 0, 'contacto con horario');
  ok(await p.evaluate(() => document.documentElement.classList.contains('wa-near')) && await p.locator('.wa-fab').evaluate((e) => getComputedStyle(e).visibility === 'hidden'), 'el WhatsApp flotante se esconde si ya hay botones de WhatsApp a la vista');
  ok(await p.locator('.wa-row').count() === 2 && /529994469278/.test(await p.locator('.wa-row').first().getAttribute('href')), 'dos WhatsApp (accesorios y reparaciones)');
  ok(await p.locator('iframe.map-embed').count() === 1, 'mapa embebido');

  // menú de celular
  if (vp.width < 900) {
    // como un visitante real: baja por la página y sube un poco para que reaparezca el encabezado
    await p.mouse.wheel(0, 1400); await p.waitForTimeout(500); await p.mouse.wheel(0, -300); await p.waitForTimeout(600);
    await p.click('.burger'); await p.waitForTimeout(400);
    ok(await p.locator('#nav').evaluate((e) => e.classList.contains('open')), 'abre menú');
    const nb = await p.locator('#nav').boundingBox();
    ok(nb && nb.height >= vp.height - 2 && nb.y <= 1, 'menú ocupa toda la pantalla después de hacer scroll (' + (nb ? Math.round(nb.height) : 0) + ' px)');
    await p.click('#nav a:has-text("Tienda")'); await p.waitForTimeout(1500);
    ok(/#\/tienda/.test(p.url()) && !(await p.locator('#nav').evaluate((e) => e.classList.contains('open'))), 'menú navega y se cierra');
  }
  // pie de página: la mascota no tapa la palabra grande ni los textos de las columnas
  {
    const f = await p.evaluate(() => { const m = document.querySelector('.ftr-m'), w = document.querySelector('.ftr-word'), top = document.querySelector('.ftr-top'); if (!m) return null;
      const r = m.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(w); const tw = rg.getBoundingClientRect(), tt = top.getBoundingClientRect();
      const cruza = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      return { palabra: cruza(r, tw), columnas: r.top < tt.bottom - 1 }; });
    if (f) ok(!f.palabra && !f.columnas, 'mascota del pie sin tapar textos' + (f.palabra ? ' (tapa la palabra)' : '') + (f.columnas ? ' (tapa columnas)' : ''));
  }
  ok(!errs.length, 'sin errores de JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

async function panel(b) {
  console.log('\nPanel');
  const ctx = await b.newContext({ viewport: { width: 1280, height: 860 } });
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(URL0 + '/#/admin'); await p.waitForTimeout(800);
  await p.fill('input[type=password]', 'admin'); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
  ok(await p.locator('.adm-side').isVisible(), 'entra al panel');
  // pedidos: la tienda ve la misma referencia que el cliente («Pedido XXXX») junto al número interno
  await p.goto(URL0 + '/#/admin/pedidos'); await p.waitForTimeout(800);
  { const t = await p.locator('.rowi b').allInnerTexts(); ok(t.length === 0 || t.some((x) => /Pedido [A-Z0-9]{4} · #\d+/.test(x)), 'pedidos con la referencia del cliente en el panel (' + t.length + ')'); }
  await p.goto(URL0 + '/#/admin/planes'); await p.waitForTimeout(800);
  ok(await p.locator('.rowi').count() === 11, 'lista de reparaciones');
  await p.locator('.rowi', { hasText: 'Pantalla' }).first().click(); await p.waitForTimeout(800);
  ok(await p.locator('select[data-f="icon"]').count() === 1, 'campo de icono de reparación');
  await p.fill('input[data-f="price"]', '350'); await p.fill('input[data-f="time"]', '1 a 2 horas');
  await p.click('[data-a="adm-save"]'); await p.waitForTimeout(1200);
  await p.goto(URL0 + '/#/reparacion'); await p.waitForTimeout(1800);
  ok(/Desde \$350/.test(await p.locator('.rep-row', { hasText: 'Pantalla' }).innerText()), 'precio guardado se ve en la página');
  // foto de producto: se comprime en WebP antes de subir (la mitad de peso que JPEG)
  await p.goto(URL0 + '/#/admin/productos'); await p.waitForTimeout(800);
  await p.locator('.rowi').first().click(); await p.waitForTimeout(800);
  { const inp = p.locator('input[data-a-file]').first(), k = await inp.getAttribute('data-a-file');
    await inp.setInputFiles(path.join(__dirname, 'foto-equipo.jpg')); await p.waitForTimeout(1500);
    const v = await p.locator(`[data-f="${k}"]`).inputValue();
    const info = await p.evaluate((u) => fetch(u).then((r) => r.blob()).then((b) => ({ t: b.type, n: b.size })), v);
    ok(/^\/api\/img\?id=/.test(v) && info.t === 'image/webp' && info.n < 200000, 'foto de producto subida en WebP (' + Math.round(info.n / 1024) + ' KB)'); }
  p.once('dialog', (d) => d.accept()); // se sale sin guardar la foto de prueba
  await p.goto(URL0 + '/#/admin/apariencia'); await p.waitForTimeout(1000);
  await p.goto(URL0 + '/#/admin/ajustes'); await p.waitForTimeout(800);
  ok(await p.locator('[data-f="waRepair"]').count() === 1 && await p.locator('[data-f="coords"]').count() === 1, 'ajustes con segundo WhatsApp y mapa');
  await p.goto(URL0 + '/#/admin/apariencia'); await p.waitForTimeout(1000);
  ok(await p.locator('[data-f="hero.title3"]').count() === 1 && await p.locator('[data-f="texts.assistantHi"]').count() === 1, 'apariencia con campos nuevos');
  // taller: los folios del asistente llegan al tablero y el avance se ve en el rastreo del cliente
  await p.goto(URL0 + '/#/admin/taller'); await p.waitForTimeout(900);
  const [rid, tok] = await p.evaluate(() => { const r = window.TF.DB.data.repairs[0] || {}; return [r.id, r.token]; });
  ok(await p.locator('.tl-row').count() >= 1, 'lista compacta del taller');
  await p.locator(`select[data-rep-st="${rid}"]`).selectOption('reparacion'); await p.waitForTimeout(700);
  await p.locator(`select[data-rep-st="${rid}"]`).selectOption('recibido'); await p.waitForTimeout(700);
  await p.fill('#tl-q', 'zzzz-no-existe'); await p.waitForTimeout(200);
  ok(await p.locator('.tl-row').count() === 0, 'búsqueda en el taller'); await p.fill('#tl-q', '');
  await p.goto(URL0 + '/#/admin/taller/' + rid); await p.waitForTimeout(600);
  await p.fill('#r-quote', '850'); await p.fill('#r-final', 'Centro de carga dañado'); await p.click('[data-a="adm-rep-save"]'); await p.waitForTimeout(700);
  const pub = await p.evaluate((t) => fetch('/api/taller', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'rastrear', token: t }) }).then((r) => r.json()), tok);
  ok(pub.status === 'recibido' && pub.quote === 850 && pub.history.every((h) => h.s !== 'agendado'), 'etapa adelante y atrás; el cliente ve la etapa y la cotización, sin la cita');
  // fotos del cliente: se ven en el folio y se borran al marcarlo «Entregado»
  { const ph = await p.evaluate(() => (window.TF.DB.data.repairs.find((r) => (r.photos || []).length) || {}));
    ok(!!ph.id, 'el folio del asistente trae la foto del cliente');
    if (ph.id) {
      await p.goto(URL0 + '/#/admin/taller/' + ph.id); await p.waitForTimeout(800);
      ok(await p.locator('.rep-ph img').count() === ph.photos.length && await p.locator('.rep-ph img').first().evaluate((i) => i.complete && i.naturalWidth > 0) && await p.locator('.rep-ph a[download]').count() === ph.photos.length, 'fotos del cliente en el folio, con botón para descargar');
      p.once('dialog', (d) => { ok(/Se borrar/.test(d.message()), 'aviso antes de entregar: se borran las fotos'); d.accept(); });
      await p.click(`[data-a="adm-rep-stage"][data-s="entregado"]`); await p.waitForTimeout(900);
      const st = await p.evaluate((u) => fetch(u, { cache: 'no-store' }).then((r) => r.status), '/api/admin?photo=' + ph.photos[0]);
      ok(await p.locator('.rep-ph img').count() === 0 && st === 404, 'al entregar se borran las fotos');
    } }
  await p.goto(URL0 + '/#/admin/taller/avisos'); await p.waitForTimeout(600);
  await p.click('[data-a="adm-nt-add"]'); await p.locator('.n-phone').last().fill('529991234567'); await p.locator('.n-key').last().fill('123456'); await p.click('[data-a="adm-nt-save"]'); await p.waitForTimeout(600);
  ok(/•••••56/.test(await p.locator('.n-key').last().getAttribute('placeholder')), 'avisos guardados sin mostrar la clave');
  ok(!errs.length, 'panel sin errores' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}

(async () => {
  const b = await chromium.launch();
  await sitio(b, 'Computadora', { width: 1440, height: 900 });
  await sitio(b, 'Celular', { width: 390, height: 844 }, { hasTouch: true, isMobile: true });
  await sitio(b, 'Movimiento reducido', { width: 1024, height: 768 }, { reducedMotion: 'reduce' });
  await panel(b);
  await b.close();
  console.log(fallas ? `\n${fallas} falla(s)` : '\nTodo bien');
  process.exit(fallas ? 1 : 0);
})();
