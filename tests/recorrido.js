/* Prueba de uso real (Playwright) contra la vista local: node tools/vista-local.js con PRECIOS=1, luego
   node tests/recorrido.js [url]. Recorre portada, cotizador, tienda + pedido, asistente, novedades, panel y movimiento reducido,
   en computadora (1440 px) y celular (390 px). Falla si hay errores de JS o desborde horizontal. */
const { chromium } = require('playwright');
const URL0 = process.argv[2] || 'http://localhost:4180';
let fallas = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fallas++; };

async function sitio(b, nombre, vp, extra) {
  console.log(`\n${nombre} (${vp.width} px)`);
  const ctx = await b.newContext(Object.assign({ viewport: vp }, extra || {}));
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  const desborde = () => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  await p.goto(URL0 + '/#/'); await p.waitForSelector('.hero-title'); await p.waitForTimeout(2600);
  ok(await p.locator('.hero-title').innerText().then((t) => /manos/i.test(t)), 'portada con título');
  ok(await p.locator('.hero-mascot').isVisible(), 'mascota visible');
  ok((await desborde()) <= 0, 'sin desborde horizontal en inicio');

  // cotizador: equipo → falla → modelo → enlace de WhatsApp con todo
  await p.locator('#diagnostico').scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await p.click('.dev[data-d="Tablet"]');
  ok(await p.locator('.dev[data-d="Tablet"]').getAttribute('aria-checked') === 'true', 'elige Tablet');
  ok(await p.locator('.issue', { hasText: 'Laptop' }).count() === 0, 'la falla de laptop no aparece para tablet');
  await p.click('.issue:has-text("Centro de carga")'); await p.waitForTimeout(400);
  await p.fill('#dg-model', 'Galaxy Tab A8');
  const href = decodeURIComponent(await p.getAttribute('#dg-wa', 'href'));
  ok(/Equipo: Tablet/.test(href) && /Falla: Centro de carga/.test(href) && /wa\.me\/529994090309/.test(href) && /Galaxy Tab A8/.test(href), 'mensaje de cotización completo');
  await p.click('.issue[data-id="otro"]'); ok(/Otra falla/.test(await p.locator('#dg-out').innerText()), 'opción «Otra falla»');

  // tienda: filtro, búsqueda, carrito y pedido
  await p.goto(URL0 + '/#/tienda'); await p.waitForTimeout(1500);
  await p.click('.cat-t[data-c="Fundas"]'); await p.waitForTimeout(500);
  const cats = await p.locator('#grid .card .cat').allInnerTexts();
  ok(cats.length >= 1 && cats.every((c) => /fundas/i.test(c)), 'filtro por categoría (' + cats.length + ')');
  await p.click('.cat-t[data-c="Todos"]'); await p.fill('#s-q', 'hidrogel'); await p.waitForTimeout(300);
  ok(await p.locator('#grid .card').count() === 1, 'búsqueda «hidrogel»');
  await p.fill('#s-q', ''); await p.waitForTimeout(300);
  await p.locator('#grid .card [data-a="add"]').first().click();
  await p.locator('#grid .card [data-a="add"]').nth(1).click();
  ok(await p.locator('#cart-n').innerText() === '2', 'contador del carrito');
  ok((await desborde()) <= 0, 'sin desborde en tienda');
  // el encabezado se oculta al bajar; como haría una persona, se sube un poco para que vuelva a aparecer
  await p.mouse.wheel(0, -600); await p.waitForTimeout(500);
  await p.click('[data-a="open-cart"]'); await p.waitForTimeout(500);
  await p.click('[data-a="send-order"]'); ok(/nombre/i.test(await p.locator('#toast').innerText()), 'pide nombre antes de enviar');
  await p.fill('#c-name', 'Prueba'); await p.fill('#c-note', 'iPhone 13'); await p.click('[data-a="send-order"]');
  await p.waitForSelector('#wa-send');
  const wa = decodeURIComponent(await p.getAttribute('#wa-send', 'href'));
  ok(/wa\.me\/529994469278/.test(wa), 'pedido va al WhatsApp de accesorios');
  ok(/Pedido #\d+/.test(wa) && /Nombre: Prueba/.test(wa) && /iPhone 13/.test(wa), 'pedido registrado con mensaje de WhatsApp');
  await p.keyboard.press('Escape');

  // producto sin precio: modal con «Consultar precio»
  // asistente
  await p.click('.asis-btn'); await p.waitForTimeout(300);
  ok(await p.locator('.asis').evaluate((e) => e.classList.contains('open')), 'abre asistente');
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  ok(!(await p.locator('.asis').evaluate((e) => e.classList.contains('open'))), 'Esc cierra asistente');
  await p.click('.asis-btn'); await p.click('.asis-ops a:has-text("Reparar")'); await p.waitForTimeout(1500);
  ok(/#\/reparacion/.test(p.url()) && await p.locator('.plan').count() === 7, 'asistente → Reparación con 7 tarjetas');
  ok((await desborde()) <= 0, 'sin desborde en Reparación');

  // novedades y nota
  await p.goto(URL0 + '/#/novedades'); await p.waitForTimeout(1200);
  ok(await p.locator('.pcard').count() === 3, 'página de novedades');
  await p.locator('.pcard').first().click(); await p.waitForTimeout(1500);
  ok(await p.locator('.post h1').isVisible(), 'abre nota completa');
  await p.goto(URL0 + '/#/contacto'); await p.waitForTimeout(1200);
  ok(await p.locator('.hrs div').count() === 1 && (await desborde()) <= 0, 'contacto con horario');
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
  await p.goto(URL0 + '/#/admin/planes'); await p.waitForTimeout(800);
  ok(await p.locator('.rowi').count() === 7, 'lista de reparaciones');
  await p.locator('.rowi', { hasText: 'Pantalla' }).first().click(); await p.waitForTimeout(800);
  ok(await p.locator('select[data-f="icon"]').count() === 1, 'campo de icono de reparación');
  await p.fill('input[data-f="price"]', '350'); await p.fill('input[data-f="time"]', '1 a 2 horas');
  await p.click('[data-a="adm-save"]'); await p.waitForTimeout(1200);
  await p.goto(URL0 + '/#/reparacion'); await p.waitForTimeout(1800);
  ok(/Desde \$350/.test(await p.locator('.plan', { hasText: 'Pantalla' }).innerText()), 'precio guardado se ve en la página');
  await p.goto(URL0 + '/#/admin/apariencia'); await p.waitForTimeout(1000);
  await p.goto(URL0 + '/#/admin/ajustes'); await p.waitForTimeout(800);
  ok(await p.locator('[data-f="waRepair"]').count() === 1 && await p.locator('[data-f="coords"]').count() === 1, 'ajustes con segundo WhatsApp y mapa');
  await p.goto(URL0 + '/#/admin/apariencia'); await p.waitForTimeout(1000);
  ok(await p.locator('[data-f="hero.title3"]').count() === 1 && await p.locator('[data-f="texts.assistantHi"]').count() === 1, 'apariencia con campos nuevos');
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
