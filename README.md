# Orange · Taller de celulares — sitio web

Sitio de **Orange**: taller de reparación de celulares, tablets y laptops, y tienda de tecnología y accesorios
(micas, fundas, cables, cargadores, USB, memorias, refacciones, celulares, tablets, laptops, bocinas…).
Página pública con cotizador de reparación, tienda con pedido por WhatsApp y un panel donde se edita todo.

Base técnica reutilizada de **Titanes Fitness** (mismo servidor, panel, tienda y capa de movimiento), con diseño nuevo.

## Estructura
- `index.html`, `css/`, `js/` — sitio (HTML/CSS/JS sin framework, router por hash).
  - `js/app.js` sitio público · `js/fx.js` animaciones (GSAP + ScrollTrigger + SplitText + Lenis, en `vendor/`) · `js/admin.js` panel · `js/defaults.js` contenido inicial.
- `api/` — funciones serverless de Vercel (`site`, `order`, `auth`, `admin`, `img`, `hit`, `video-token`).
- `db/schema.sql` — esquema de Neon Postgres. `scripts/` — migrar, sembrar y servidor local real.
- `assets/mascota/` — mascota y stickers recortados del concepto · `assets/prod/` — ilustraciones de productos (provisionales).
- `tools/` — utilidades locales (vista sin base de datos, generador de ilustraciones). No se despliegan.
- `tests/recorrido.js` — prueba de uso real con Playwright.

## Ver el diseño sin base de datos
```bash
node tools/vista-local.js
```
Abre http://localhost:4180 (panel en `/#/admin`, contraseña `admin`). Simula la API en memoria. `PRECIOS=1` pone precios de prueba para usar el carrito.

## Prueba de uso real
```bash
PRECIOS=1 node tools/vista-local.js
```
```bash
node tests/recorrido.js
```
Recorre portada, cotizador, tienda y pedido, asistente, novedades, menú de celular y panel, en 1440 px, 390 px y con movimiento reducido.

## Sitio real (con base de datos)
```bash
npm install
```
Crea `.env.local` con `DATABASE_URL`, `ADMIN_PASSWORD` y `SESSION_SECRET`, y luego:
```bash
npm run migrate
```
```bash
npm run seed
```
```bash
npm run dev
```

## Variables de entorno (Vercel)
| Variable | Uso |
|---|---|
| `DATABASE_URL` | Conexión a Neon (pooler) |
| `ADMIN_PASSWORD` | Contraseña del panel |
| `SESSION_SECRET` | Firma de la cookie de sesión del panel |
| `BLOB_READ_WRITE_TOKEN` | (Opcional) videos y fotos grandes en Vercel Blob |

## Reglas del servidor
- El total del pedido se calcula en la base (`create_order`); el navegador solo manda id y cantidad.
- El stock se descuenta una sola vez al marcar el pedido como «entregado».
- El número de WhatsApp vive en los ajustes (`settings.wa`), nunca en el código.
