# Plan de trabajo — «prompt diseño» (1-dic-2026)

Fuente: `prompt diseño.docx` (Oscar) + capturas adjuntas (portada con carrusel + tarjeta lateral; hueco grande entre
secciones). Método: el de siempre (memoria `orange-metodo-qa`): plan → QA del plan → corrección → diseñador web (UI UX Pro
Max + Emil Kowalski, estándares 2026) → cliente (adolescente y adulto joven) → QA final → publicar (push a `main`).

## 0. Lo que pide el documento
1. **Portada**: quitar la tarjeta derecha («Tu celular en las mejores manos» + «Cotiza tu reparación» + «Ver tienda»);
   esas acciones ya están en el encabezado, el botón fijo de WhatsApp y las secciones de abajo. Todo ese espacio pasa al
   **carrusel de novedades**, con el estilo del carrusel principal de **Mercado Libre**.
2. **Mascota** encimada al carrusel de forma armónica (izquierda o derecha) o flotando en una esquina sin estorbar; si no
   queda armónica, al final de la página donde se aprecie.
3. **Menos espacio vacío** entre secciones.
4. **Facebook visible, con su logotipo** (es la única red del negocio). Hoy es un texto en el pie y un botón gris en Contacto.

## 1. Referencia: carrusel principal de Mercado Libre
(La página rechaza lectores automáticos — 403 —; se toma el patrón público conocido.)
- Banner **a todo lo ancho**, alto contenido (no ocupa toda la pantalla), imagen que **se funde con el fondo** de la página
  con un degradado inferior.
- **Flechas a los lados**, grandes y discretas, que aparecen al pasar el mouse (siempre con el teclado); en celular no hay
  flechas: se desliza con el dedo.
- **Puntos al centro, abajo**; el activo es más largo.
- Avance automático que se detiene al tocar.
- Lo que sigue **se monta un poco sobre el borde inferior** del banner (sin huecos).

## 2. Decisiones de diseño
| Id | Qué | Cómo |
|---|---|---|
| H1 | Carrusel a todo lo ancho | Se elimina `.hc-side`. Cada diapositiva: el flyer completo (16:9, sin recortar el texto del flyer) centrado, y a los lados **la misma imagen desenfocada y oscurecida** (relleno ambiental) para cubrir todo el ancho, como el banner de ML. Alto: `min(16:9 del ancho útil, 62svh, 600px)`. Degradado inferior hacia `--bg`. |
| H2 | Controles estilo ML | Flechas laterales de 44×64 px al borde, aparecen con hover/foco (solo `hover:hover and pointer:fine`); puntos centrados abajo con barra de progreso naranja (se conserva); en celular sin flechas, deslizar + puntos. Leyenda («chip» + título + «Ver más») abajo a la izquierda dentro del flyer en PC; barra debajo en celular (como ahora). |
| H3 | Mascota | Encimada en la **esquina inferior derecha** del carrusel, saliendo un poco por debajo (se «sienta» sobre el borde), con su flotado de siempre (`.mascot-wrap` > `.mascot-in` > img). En celular, más pequeña, sobre la esquina de la barra de leyenda. No tapa flechas, puntos ni «Ver más». Si en la revisión visual estorba, va al llamado final. |
| H4 | Título para buscadores y lectores | El `<h1>` se conserva oculto visualmente (`.sr-only`) con el título de la portada; el estado «Abierto/Cerrado» sigue en Ubicación y horario. |
| H5 | Portada clásica | Sin publicaciones activas, la portada clásica no cambia (tiene sus botones). |
| E1 | Espaciado | Escala única más corta: `.sec` de `clamp(72px,10vw,130px)` a `clamp(44px,6vw,84px)`; cifras, llamado final, pie y separación de la cinta en proporción. Revisión con medidas antes/después (1440 y 390 px). |
| F1 | Icono de Facebook | Logotipo «f» de Facebook (trazo propio en SVG, sin librerías). |
| F2 | Dónde | (a) encabezado: botón redondo junto a buscar/carrito (PC y celular); (b) menú de celular: fila «Síguenos en Facebook»; (c) Contacto: botón con logo y color de marca; (d) llamado final: botón «Síguenos»; (e) pie: botón con logo; (f) cifra «730+ seguidores en Facebook» enlaza a la página. Texto editable desde el panel (`texts.fbFollow`). Solo aparece si `settings.facebook` tiene una dirección válida. |

## 3. Auditoría y errores
- `npm run check` + `tests/recorrido.js` (PC 1440, celular 390, movimiento reducido, panel).
- QA independiente revisa el diff y el sitio (accesibilidad, desborde, foco, carrusel, animaciones según Emil).
- Corregir todo lo que encuentren el diseñador, el cliente y QA.

## 4. Pruebas que se agregan / cambian
- La portada con publicaciones **no** tiene `.hc-side` ni botones; el carrusel ocupa el ancho útil (≥ 95 % de la ventana en PC).
- La mascota está dentro del carrusel y no tapa flechas, puntos ni «Ver más» (cajas sin intersección).
- Hay enlace de Facebook con icono en el encabezado, Contacto, llamado final y pie.
- Sin desborde horizontal en 390 px.

## 5. Publicación
Subir `?v=` de `app.js` y `styles.css` en `index.html`, commit en español y push a `main` (Vercel despliega). Revisar el sitio
vivo (https://orange-cell.vercel.app) tras el despliegue.

## 6. Cambios sobre el plan (tras QA, diseñador, cliente y revisión de Oscar)
- **Portada (Oscar, 1-dic):** sin ficha ni marco. El flyer cubre **todo el ancho de la pantalla** (alto: la primera pantalla;
  si es más bajo que su 16:9 se recorta sobre todo abajo) y se **difumina abajo** hacia el fondo, como Mercado Libre. Flechas
  pegadas a las orillas; leyenda, estado del local, puntos y mascota sobre el difuminado. Se quitó el relleno desenfocado
  lateral (ya no hace falta). En celular el flyer va completo (16:9) y la leyenda debajo, sin caja. El panel avisa: «deja el
  texto importante en la mitad de arriba».
- **Facebook:** monocromo (negro + naranja), sin botón en el llamado final (es de una sola acción: WhatsApp); sí en
  Novedades y en cada nota. La cifra cuyo texto menciona «Facebook» enlaza a la página (funciona con los datos que ya hay
  en la base; sin sufijos especiales). Textos `texts.fbFollow` y `texts.fbNote` en el panel.
- **«Cotiza» en celular (QP-14 / C-03):** el botón del encabezado vuelve a verse entre 701 y 960 px; en celular (≤700) no
  cabe, y por pedido de Oscar no se repone en la portada. Quedan el botón fijo de WhatsApp y el asistente. **Pendiente de
  decisión de Oscar.**
- Pedido: la pantalla final muestra el número y la «Ref.» que va en el WhatsApp; aviso «Listo: X en tu pedido».
- Carrusel: paso medido en la página, sin desplazamiento suave con movimiento reducido, se reacomoda al cambiar de tamaño.
- **Portada, versión final (Oscar, 1-dic):** carrusel más bajo para que las fichas de «Lo nuevo» se vean en la primera
  pantalla en PC (alto `min(clamp(300px, 100svh − encabezado − 360px, 600px), 56.25vw)`). El flyer va **completo** (16:9)
  al centro y a los lados la misma imagen desenfocada llena el ancho; sus orillas se funden (sin marco) y abajo se difumina.
  Sobre el aviso **solo «Ver más»** (sin etiquetas ni título). Franja de 48 px debajo: «Ver más» a la izquierda, puntos al
  centro, estado a la derecha junto a la mascota. «Lo nuevo» compacto en PC. En celular y tableta vertical (≤900 px, o
  ≤1100 px en vertical) el flyer va a todo lo ancho, «Ver más» debajo, estado a la izquierda y puntos a la derecha.
- **«Cotiza» en celular:** Oscar decidió dejarlo sin botón en la portada; el del encabezado se queda.
- QA independiente: 7 rondas → **APROBADO**. `tests/recorrido.js`: «Todo bien».
