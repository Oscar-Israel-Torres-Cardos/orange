# Orange Accesorios Acanceh — Plan de trabajo del sitio web

> Estado (26-nov-2026): **sitio público y panel listos con los datos reales del brief** (`docs/BRIEF_NEGOCIO.md`),
> probados con la vista local. Falta: repositorio propio, base de datos (Neon), publicación en Vercel y confirmar
> con la dueña los datos de §2.2.

## 1. Objetivo
Página de alto impacto visual para el taller de celulares y tienda de accesorios **Orange** en Acanceh, Yucatán.
Dos puntos fuertes: **reparación** (celulares y laptops; también tablets) y **venta** de accesorios y gadgets.
Qué hace: cotizador de reparación por WhatsApp, proceso de reparación, tienda con carrito → pedido por WhatsApp,
novedades, ubicación con mapa, horario y un panel para editar todo. Fuera de alcance: pagos en línea, cuentas de clientes,
seguimiento de órdenes de reparación, envíos.

## 2. Datos del negocio (fuente: `docs/BRIEF_NEGOCIO.md`)
### 2.1 Usados en el sitio
| Dato | Valor |
|---|---|
| Nombre | Orange (Orange Accesorios Acanceh) · eslogan «Tu tienda de confianza» |
| Logo | Naranja entera con hoja de circuitos (nuevo, 27-nov-2026) junto al texto «Orange» (`assets/logo-mark*.webp`; versión suelta en `assets/logo-orange-acanceh.png`) |
| Dirección | Calle 21 x 26 y 28, Centro, Acanceh, Yucatán, C.P. 97380 · al ladito del Six Sol, a media cuadra del Oxxo |
| Mapa | 20.81393, -89.45716 · https://maps.app.goo.gl/kNRKCCShMMkfcmTR6 |
| WhatsApp fundas y accesorios | 999 446 9278 (`settings.wa`) — pedidos de la tienda |
| WhatsApp cotizaciones y reparaciones | 999 409 0309 (`settings.waRepair`) — cotizador, tarjetas y llamado final |
| Atención | Solo por WhatsApp, no responden llamadas (aviso superior y en contacto) |
| Facebook | https://www.facebook.com/profile.php?id=61574602543462 |
| Pago | Tarjeta y transferencias |
| Reparaciones | Pantalla y touch · centro de carga · micrófono · liberaciones y desbloqueos · flasheos · nivel componente · laptops |
| Tienda | Fundas, micas, cargadores y cables, audífonos, bocinas, memorias y USB, power banks, soportes, celulares, tablets, laptops, smartwatch, cámaras WiFi, iluminación LED, auto y radio, hogar y más |
| Cifras | 5.0 en Google (3 reseñas), reparando desde 2019 (DENUE), ~730 seguidores en Facebook |

### 2.2 Por confirmar con la dueña antes de publicar
- ~~Horario~~ (29-nov, confirmado por Oscar): **lunes a domingo, 10:00 am – 9:30 pm** (antes 10:00 pm).
- ~~Ejemplos~~ (29-nov, Oscar): **se quitan los productos y publicaciones de ejemplo**; la tienda muestra categorías que llevan a WhatsApp hasta cargar productos reales. Se agregan los servicios Batería, Cámara, Bocina y auricular, y Botones. Antes (histórico): por decisión de Oscar (26-nov) los 18 productos llevan **precios de ejemplo** y
  **fotos libres de Pexels** para que el carrito funcione sin consultar antes. Reemplazarlos por los reales desde el panel
  (siguen marcados `demo`; «Quitar ejemplos» los borra). Las reparaciones siguen en «Precio según modelo».
- ¿Se usa también el WhatsApp 999 433 3042? ¿Reparan tablets? (el cliente dijo que sí; el brief solo menciona celulares y laptops).
- Fotos reales de productos y del local (las ilustraciones son provisionales); logo en vector si existe.
- ~~Mascota en PNG sin fondo~~ (26-nov: llegaron limpias la mascota «pulgar» y los 6 stickers; la portada y la tienda
  usan ahora «pulgar»). Falta, si existe, la mascota «saluda» limpia y sin logo de Apple (hoy queda solo como opción en el panel).
- Cifras: actualizar seguidores y reseñas cuando cambien.
- Nombre de la dueña: no se muestra en el sitio.

## 3. Identidad visual
Negro `#0B0B0D` + naranja `#FF7A1A`, hoja clara `#F6F2EF` para la tienda. Nunito 900 (títulos), Plus Jakarta Sans (texto),
JetBrains Mono (etiquetas). Botones píldora con relleno, mosaicos de vidrio con brillo naranja, mascota protagonista.
Movimiento: brillo neón al pasar el mouse o seleccionar y latido leve en lo elegido; intro «cargando batería» con el logo, título letra por letra, mascota que flota (sin efectos que sigan al puntero: cansan la vista),
mosaicos flotantes, cinta que reacciona al scroll, celular estrellado que se repara al avanzar los pasos, tienda que sube
como tarjeta, cortinilla circular naranja entre páginas. Tono cercano («Pásale, pásale»).

## 4. Mapa del sitio
| Ruta | Contenido |
|---|---|
| `/` | Portada · cinta · cotizador · proceso · tienda · novedades · cifras · ubicación · llamado final |
| `/reparacion` | Cotizador · proceso · tarjetas de reparación |
| `/tienda` | Categorías con ilustración, búsqueda, orden, ficha, carrito → WhatsApp de accesorios |
| `/novedades`, `/noticia/<id>` | Publicaciones |
| `/contacto` | Horario, dirección y referencias, dos WhatsApp, mapa embebido, pagos |
| `/admin` | Panel |

## 5. Siguientes pasos
1. Crear el repositorio `orange` en GitHub y subir este proyecto.
2. Confirmar §2.2 con la dueña.
3. Base en Neon (`npm run migrate` + `npm run seed`) y proyecto en Vercel con las variables del README.
4. Cargar fotos y existencias reales desde el panel; quitar las publicaciones de ejemplo; dominio.

## 5.1 Hecho el 26-nov-2026
- Publicado en Vercel (https://orange-topaz-xi.vercel.app) con Neon (proyecto `orange`). Panel: contraseña en la variable `ADMIN_PASSWORD`.
- Recortes de la mascota limpios; mascota «pulgar» y stickers con los PNG del cliente.
- Brillo neón al pasar el mouse o seleccionar, en lugar de efectos que siguen al puntero.
- Ficha del negocio para Google (JSON-LD con horario, dirección, coordenadas y los dos WhatsApp), canonical, og:url, sitemap.
- Límite de intentos del panel (5 cada 15 min) y de pedidos (8 cada 10 min por conexión) dentro de la base. Si el pedido no se registra, se ofrece enviarlo directo por WhatsApp.
- Antes de publicar cambios de `db/schema.sql`: correr `npm run migrate` (o aplicarlos en Neon); el panel depende de `login_attempt`.
- CSP y HSTS; sin scripts en línea; scripts diferidos; el panel se descarga solo al entrar a `#/admin`.
- Fuentes alojadas en el sitio (sin Google Fonts); la intro ya no espera a la base (máx. 6 s de espera de datos).
- Cuando haya dominio propio: cambiar la dirección en `index.html` (canonical, og:url, og:image, JSON-LD), `robots.txt` y `sitemap.xml`.

## 5.2 Auditoría del 29-nov-2026
Ver `docs/PLAN_AUDITORIA_2026-11-29.md` (QA independiente + cliente + diseñador web).

## 6. Calidad
Cada cambio: prueba de uso real (`npm run prueba` con `PRECIOS=1 npm run vista`) + revisión visual en 1440 y 390 px +
revisión por un agente de control de calidad. Primera revisión de QA (26-nov-2026): 16 hallazgos, corregidos los
críticos e importantes (menú de celular tras scroll, estadísticas, ilustraciones por categoría, campos sin uso en el panel,
equipos como interruptores, animaciones encimadas, foco en diálogos, href escapados, vista local segura).

## Taller: asistente, folios y rastreo (28-nov-2026)
- **Asistente** (`js/taller.js`, `api/asistente.js`): chat con IA por Vercel AI Gateway (modelo `google/gemini-2.5-flash-lite`,
  cambiable con `AI_MODEL`). Diagnóstico general, sugerencias SOLO de productos reales y agenda de revisión → folio.
  Sin IA (sin crédito, error o tope de 120 mensajes al día) sigue en **modo guiado** con botones. Límite: 40 mensajes/10 min por conexión.
  **Pendiente del dueño:** registrar una tarjeta en Vercel (AI Gateway) para liberar los 5 USD gratis al mes; sin tarjeta responde 403.
- **Folios** (tabla `repairs`, `api/taller.js`): OR-0001… Etapas: agendado → recibido → diagnóstico → autorización → refacción →
  reparación → listo → entregado (o cancelado). Panel → **Taller**: tablero por etapas, detalle, cotización, entrega, notas privadas, historial.
- **Rastreo** (`#/rastreo`): folio + últimos 4 dígitos, o enlace privado `#/rastreo/<token>`. Tras 8 intentos fallidos el folio se bloquea 1 h.
- **Avisos** (Panel → Taller → Avisos): CallMeBot (gratis, uso personal). Número + apikey de cada quien; se guardan en `private_kv`, nunca en `/api/site`.
  Al aviso solo va folio, nombre de pila, equipo y falla.
- Textos del asistente, del rastreo y nombres de etapas: Panel → Apariencia → «Asistente, folios y rastreo».
- **Base de conocimiento** (28-nov): `docs/asistente-contexto.md` (archivo del dueño, fuente completa). La IA recibe su versión
  compacta `docs/asistente-ia.md` (~9 mil caracteres: reglas, servicios, método, árboles, seguridad; sin teléfonos ni horario,
  que vienen del panel) vía `api/_conocimiento.js`; el modo guiado usa las tablas del archivo completo (`js/guia-datos.js`).
  Regenerar ambos con `node tools/conocimiento.js`; si cambia el archivo del dueño, actualizar también la versión compacta.
  Prompt total ≈ 4 mil tokens por mensaje (antes ≈ 8.5 mil). Modelo `google/gemini-2.5-flash-lite` (crédito gratuito de AI Gateway). Notas rápidas de la dueña: Panel → Apariencia → Base de conocimiento.
