# CLAUDE.md — Orange (taller de celulares + tienda de tecnología)

Lee primero `PLAN_DE_TRABAJO.md` (alcance, datos del negocio, decisiones). Este archivo fija reglas de trabajo.

## Contexto
Sitio de **Orange**: los dos fuertes del negocio son (1) la **reparación** de celulares, tablets y laptops (sobre todo
celulares) y (2) la **venta** de accesorios y tecnología. Base técnica: repositorio de Titanes Fitness (mismo servidor,
panel y capa de animación). Tienda simple: pedido = nombre + notas + WhatsApp. Sin pagos en línea.

## Mapa del código
- Colecciones (nombres internos heredados, no se renombran para no tocar la base):
  `plans` = **reparaciones** (campos `icon`, `devices`, `time`, `price` «desde», `perks`) · `products` = tienda ·
  `posts` = novedades · `facilities` = taller (fotos) · `trainers` = técnicos. Taller y técnicos solo aparecen si tienen datos.
- Rutas públicas: `#/` · `#/reparacion` · `#/tienda[/Categoría]` · `#/novedades` · `#/noticia/<id>` · `#/contacto` · panel `#/admin`.
  `#/planes` e `#/instalaciones` redirigen a Reparación.
- Piezas propias de Orange: cotizador en 3 toques (`secDiag`), proceso con celular que se repara al hacer scroll
  (`secProceso` + `TF.setStep`, el paso lo marca `fx.js`), categorías con ilustración (`settings.catArt`), asistente con la mascota (`asistente()`).

## Comandos
- Vista sin base de datos: `node tools/vista-local.js` → http://localhost:4180 (panel: contraseña `admin`). `PRECIOS=1` para probar el carrito.
- Prueba de uso real: `node tests/recorrido.js` (con la vista local corriendo y `PRECIOS=1`).
- Validar JS: `npm run check`.
- Sitio real local: `npm run dev` (requiere `.env.local`).

## Reglas
1. **Responder y documentar en español.**
2. **No inventar datos del negocio.** Dirección, ciudad, WhatsApp, horarios y precios están marcados como pendientes en
   `PLAN_DE_TRABAJO.md §2`. Precio 0 = «Precio según modelo» / «Consultar precio». No publicar sin confirmarlos.
3. **Basarse en lo ya probado**: patrones de Titanes Fitness, sistemas de diseño conocidos. No reinventar.
4. **Diseño público:** negro + naranja (`--accent`), Nunito 900 en títulos, Plus Jakarta Sans en texto, JetBrains Mono en etiquetas;
   botones píldora con relleno (sin contorno); tienda en hoja clara. **Panel:** estilo Material/Fluent, botones de relleno suave
   sin contorno, tarjetas de fondo suave, filas con flecha, interruptores para sí/no.
5. **Movimiento** (criterios de Emil Kowalski): solo transform/opacity/clip-path; ease-out fuerte, nunca ease-in en interfaz;
   nunca desde escala 0; hover solo con `(hover:hover) and (pointer:fine)`; todo se apaga con «reducir movimiento» y desde el panel.
   No animes con CSS y con GSAP la misma propiedad del mismo elemento (por eso existen `.mascot-wrap` > `.mascot-in` > img).
6. **Móvil primero.** Sin desborde horizontal en 390 px (la prueba lo revisa).
7. **Textos editables desde el panel**, no escritos a mano en el código.
8. **Calidad (obligatorio en cada cambio):** (a) probar el flujo con uso real (`tests/recorrido.js` y revisión visual);
   (b) revisión contra el código por un agente de control de calidad, corrigiendo lo que encuentre.
9. **WhatsApp:** `https://wa.me/<número>?text=<mensaje codificado>`; el número vive en `settings.wa`.
