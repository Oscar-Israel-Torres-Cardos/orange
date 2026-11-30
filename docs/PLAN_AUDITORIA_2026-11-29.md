# Auditoría y plan de trabajo — 29-nov-2026

Fuentes: auditoría de QA independiente (QA-01…22), retroalimentación del cliente (rol de la dueña) y propuesta del
diseñador web (D-01…27, con las skills UI UX Pro Max y Emil Kowalski). Informes completos en el scratchpad de la sesión.

## Decisiones del dueño (29-nov)
- Horario: **lunes a domingo, 10:00 a 21:30** (sitio, pie, JSON-LD, asistente).
- **Quitar los ejemplos**: productos con precio/foto de ejemplo y publicaciones de ejemplo. La tienda muestra las categorías y
  lleva a WhatsApp mientras no haya productos reales.
- **Agregar servicios**: batería, cámara, bocina/auricular y botones (vienen en `docs/asistente-contexto.md`).

## Tanda A — Servidor, datos y pruebas (responsable: orquestador)
| Id | Qué | Origen |
|---|---|---|
| A1 | Bloqueo de rastreo por folio con candado (`rate_hit` antes de buscar) | QA-01 |
| A2 | `/api/site` ya no expone la base de conocimiento privada | QA-02 |
| A3 | Respaldo completo incluye folios del taller | QA-03 |
| A4 | Tope diario de IA por conexión, para que uno solo no la apague para todos | QA-06 |
| A5 | Tope global de folios por hora (protege los avisos por WhatsApp) | QA-09 |
| A6 | Horario 10:00–21:30 en defaults, JSON-LD e índice | Dueño |
| A7 | Sin productos/publicaciones de ejemplo; 4 servicios nuevos | Dueño |
| A8 | Prueba: ignorar 503/404 esperados; productos de prueba solo en la vista local | QA-22 |
| A9 | Caché larga para JS/CSS con `?v=`; JSON-LD `paymentAccepted` | QA-20/21 |

## Tanda B — Asistente y rastreo (`js/taller.js`, responsable: orquestador)
| Id | Qué | Origen |
|---|---|---|
| B1 | «no carga» + modelo: el modelo no sustituye al síntoma | Cliente D5 |
| B2 | «¿cuánto cuesta…?» ofrece botón de WhatsApp con el caso armado | Cliente D5 |
| B3 | Al registrar folio, botón principal «Mandar por WhatsApp» con folio, nombre, equipo, falla y cita | Cliente D6 |
| B4 | Saludo con nombre de pila real (no «Don») | Cliente |
| B5 | «¿Se cayó o se mojó?» guarda el «sí» | QA-15 |
| B6 | Rastreo: reanuda el refresco tras error y descarta respuestas viejas | QA-13/14 |

## Tanda C — Interfaz y experiencia (responsable: diseñador web)
D-01 botón principal visible sin desplazar · D-02 WhatsApp como botón en el cotizador · D-03 títulos sin cortes ·
D-04 ficha de producto sin desborde · D-05 aviso que no tapa «Enviar pedido» · D-06 intro ≤1 s y saltable ·
D-07 cortinilla ≤300 ms · D-08 cotizador tras la portada · D-09 «Cerrado · abrimos mañana» · D-10 bloque de confianza sin
inventar datos · D-11 objetivos táctiles ≥44 px · D-12 botón del asistente sin tapar · D-13 barra «Ver pedido» ·
D-14/15 etiquetas visibles e iconos correctos · D-16 celular del proceso sin tapar texto · D-19 rastreo legible (sticker
tapa el título) · D-20 WhatsApp en menú de celular · D-21/22 movimiento más corto · QA-04/16 foco atrapado en diálogos ·
QA-17/18 etiquetas y flechas · búsqueda que ofrece WhatsApp con el modelo escrito · estado vacío de la tienda.

## Tanda D — Verificación
1. `npm run check` + `node tests/recorrido.js` (vista local con `PRECIOS=1`) sin fallas.
2. QA independiente revisa el diff completo; se corrige lo que encuentre.
3. El cliente repite su recorrido de aceptación: funda A32, cotizar pantalla, «no carga», «se me mojó», rastrear folio,
   cambiar precio, mover folio a «Listo».

## Pendiente del dueño (no se inventa)
Garantía · ¿se usa el 999 433 3042? · ¿hay envíos? · fotos reales de productos y fachada · reseñas para el bloque de confianza ·
quitar los ejemplos de la base en producción (Panel → «Quitar ejemplos») al publicar.

## Resultado (30-nov-2026)
- Publicado en producción (https://orange-cell.vercel.app): commits a98b39a (servidor, asistente, datos), c4783ee (dominio
  canónico) y d39ea32 (interfaz). Base de producción: 8 productos y 3 publicaciones de ejemplo borrados (quedan los 10
  productos reales de la dueña), horario 10:00–21:30, 4 servicios nuevos.
- QA independiente: 3 rondas → **APROBADO**. Cliente: visto bueno (su «Debe» pendiente, botón fijo de WhatsApp, resuelto).
- `tests/recorrido.js`: «Todo bien» en 1440 px, 390 px, movimiento reducido y panel.
- Pendientes no bloqueantes: restaurar respaldo no recupera folios (QA-03); la intro aún espera a `/api/site` (QA-05);
  rutas con `#` (solo la portada se indexa, QA-21); «Salir» del panel no invalida el token (QA-10); estadísticas
  inflables (QA-11/12); la búsqueda no entiende «funda A32» si el producto no dice el modelo; texto de la portada de
  Reparación sin «batería» (se cambia en el panel); garantía, envíos y el 999 433 3042 siguen por confirmar con la dueña.
