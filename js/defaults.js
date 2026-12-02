/* Orange Accesorios Acanceh — contenido inicial y valores por defecto de TODO lo editable desde el panel.
   - En el navegador: los ajustes guardados en la base se combinan sobre estos (si falta una llave nueva, se usa la de aquí).
   - En Node (scripts/seed.js): se usa para cargar la base por primera vez.
   Datos del negocio: brief del 26-nov-2026 (PLAN_DE_TRABAJO.md §2). El negocio NO publica precios: todo va en 0
   («Precio según modelo» / «Consultar precio») y se cotiza por WhatsApp.
   Tienda y novedades SIN ejemplos (decisión del dueño, 29-nov-2026): se cargan desde el panel. Lo no confirmado lleva pending / hoursPending. */
(function (root) {
  const DEFAULTS = {
    "settings": {
      "name": "Orange",
      "tagline": "Accesorios y reparación · Acanceh",
      "city": "Acanceh, Yucatán",
      "wa": "529994469278",
      "waRepair": "529994090309",
      "waOnly": "Solo atendemos por WhatsApp, no respondemos llamadas.",
      "payments": "Aceptamos pagos con tarjeta y transferencias.",
      "address": "Calle 21 x 26 y 28, Centro, Acanceh, Yucatán, C.P. 97380",
      "addressRef": "Al ladito del Six Sol, a media cuadra del Oxxo Acanceh.",
      "coords": "20.81393,-89.45716",
      "mapsUrl": "https://maps.app.goo.gl/kNRKCCShMMkfcmTR6",
      "facebook": "https://www.facebook.com/profile.php?id=61574602543462",
      "instagram": "",
      "email": "",
      "tz": "America/Merida",
      "teamPhotos": [],
      "hours": [
        { "d": "Lunes a domingo", "h": "10:00 am – 9:30 pm" }
      ],
      "hoursPending": false,
      "categories": [
        "Fundas", "Micas", "Cargadores y cables", "Audífonos", "Bocinas", "Memorias y USB",
        "Power banks", "Soportes", "Celulares", "Tablets", "Laptops", "Smartwatch",
        "Cámaras WiFi", "Iluminación LED", "Auto y radio", "Hogar y más"
      ],
      "catArt": {
        "Fundas": "https://images.unsplash.com/photo-1535157412991-2ef801c1748b?w=240&h=240&fit=crop&auto=format&q=70",
        "Micas": "https://images.unsplash.com/photo-1544228865-7d73678c0f28?w=240&h=240&fit=crop&auto=format&q=70",
        "Cargadores y cables": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=240&h=240&fit=crop&auto=format&q=70",
        "Audífonos": "https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?w=240&h=240&fit=crop&auto=format&q=70",
        "Bocinas": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=240&h=240&fit=crop&auto=format&q=70",
        "Memorias y USB": "https://images.unsplash.com/photo-1632488507420-64f41ca8dd59?w=240&h=240&fit=crop&auto=format&q=70",
        "Power banks": "https://images.unsplash.com/photo-1760708825913-65a50b3dc39b?w=240&h=240&fit=crop&auto=format&q=70",
        "Soportes": "https://images.unsplash.com/photo-1692764449235-6c46b86ec252?w=240&h=240&fit=crop&auto=format&q=70",
        "Celulares": "https://images.unsplash.com/photo-1523206489230-c012c64b2b48?w=240&h=240&fit=crop&auto=format&q=70",
        "Tablets": "https://images.unsplash.com/photo-1561154464-82e9adf32764?w=240&h=240&fit=crop&auto=format&q=70",
        "Laptops": "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=240&h=240&fit=crop&auto=format&q=70",
        "Smartwatch": "https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=240&h=240&fit=crop&auto=format&q=70",
        "Cámaras WiFi": "https://images.unsplash.com/photo-1549109926-58f039549485?w=240&h=240&fit=crop&auto=format&q=70",
        "Iluminación LED": "https://images.unsplash.com/photo-1572249930263-64fc5bbdb14b?w=240&h=240&fit=crop&auto=format&q=70",
        "Auto y radio": "https://images.unsplash.com/photo-1592570714618-15e2d4719c6c?w=240&h=240&fit=crop&auto=format&q=70",
        "Hogar y más": "https://images.unsplash.com/photo-1519558260268-cde7e03a0152?w=240&h=240&fit=crop&auto=format&q=70"
      },
      "sections": {
        "diagnostico": true,
        "asisPromo": true,
        "proceso": true,
        "nuevos": true,
        "tienda": true,
        "novedades": true,
        "instalaciones": true,
        "entrenadores": true,
        "team": false,
        "ubicacion": true
      },
      "theme": { "accent": "#FF7A1A", "bg": "#0B0B0D", "surface": "#1A1A1F" },
      "logo": "assets/logo-orange.webp", // logo incluido en el sitio; si se reemplaza el archivo con el mismo nombre, súmalo a FRESH en app.js y cambia el ?v= de su precarga (la caché de /assets dura 7 días)
      "announce": { "on": false, "text": "Solo atendemos por WhatsApp · no respondemos llamadas" },
      "hero": {
        "kicker": "Orange Accesorios · Acanceh, Yucatán",
        "title1": "Tu celular",
        "title2": "en las mejores",
        "title3": "manos",
        "sub": "Reparamos celulares y laptops, y tenemos los accesorios y gadgets que buscas. Tu tienda de confianza.",
        "checks": ["Reparación de celulares y laptops", "Fundas, micas, audífonos y más", "Pago con tarjeta y transferencia"],
        "image": "assets/mascota/mascota-pulgar-760.webp",
        "bgImage": "",
        "btn1": "Cotiza tu reparación",
        "btn2": "Ver tienda",
        "floats": ["assets/flota/celular.webp", "assets/flota/audifonos-tws.webp", "assets/flota/camara.webp", "assets/flota/bocina.webp", "assets/flota/audifonos.webp"],
        "video": "",
        "videoMobile": ""
      },
      "texts": {
        "repAll": "Ver los {n} precios",
        "heroCar": { "label": "Novedades y avisos", "more": "Ver más" },
        "asisPromo": { "k": "Asistente de Orange", "badge": "Nuevo", "t": "Diagnóstico inteligente para tu equipo", "s": "Cuéntale a nuestro asistente qué le pasa a tu celular, tablet o laptop. Te orienta sobre la falla, te dice qué incluye la reparación y agenda tu revisión en el taller.", "points": ["Disponible a cualquier hora", "Sin descargar nada", "Agenda tu revisión en segundos"], "btn": "Probar el asistente", "btn2": "Prefiero WhatsApp", "wa": "Hola, quiero cotizar una reparación.", "chat": ["Mi celular ya no carga 😩", "Puede ser el centro de carga o el cable. ¿Qué marca y modelo es?", "Listo, te agendo la revisión ✅"] },
        "diagnostico": { "k": "Diagnóstico al instante", "t": "¿Qué le pasó a tu equipo?", "s": "Elige tu equipo y la falla, y nuestro asistente te da un diagnóstico base y agenda tu revisión." },
        "proceso": { "k": "Así trabajamos", "t": "De roto a como nuevo", "s": "", "tags": ["Cristal dañado", "Batería", "Placa", "Cristal nuevo"], "ok": "¡Como nuevo!", "chat": ["Se me estrelló la pantalla 😩 ¿cuánto sale?", "Dinos tu modelo y te cotizamos antes de reparar 👍"] },
        "planes": { "k": "Servicio técnico", "t": "Reparaciones", "s": "Celulares, tablets y laptops. El precio depende de la marca y el modelo: te cotizamos por WhatsApp." },
        "tienda": { "k": "Todo lo que necesitas en un solo lugar", "t": "Explora nuestra tienda", "s": "" },
        "nuevos": { "k": "Recién llegado", "t": "Lo nuevo", "s": "Desliza para ver lo último que llegó a la tienda y al taller." },
        "novedades": { "k": "Noticias y consejos", "t": "Novedades", "s": "Lo que va llegando a la tienda y consejos para cuidar tu equipo." },
        "instalaciones": { "k": "Donde pasa la magia", "t": "Nuestro taller", "s": "" },
        "team": { "k": "Así es Orange", "t": "Orange en fotos", "s": "" },
        "equipo": { "k": "Quien repara tu equipo", "t": "Nuestro equipo", "s": "Escríbenos directo por WhatsApp." },
        "ubicacion": { "k": "Pásale, pásale", "t": "Ubicación y horario", "s": "" },
        "pagePlanes": { "k": "Celulares · tablets · laptops", "t": "Reparación", "s": "Pantallas, centros de carga, micrófonos, liberaciones, flasheos y reparación a nivel componente." },
        "pageTienda": { "k": "Accesorios y gadgets", "t": "Tienda", "s": "Arma tu pedido y envíalo por WhatsApp. Te confirmamos disponibilidad." },
        "pageInst": { "k": "Donde pasa la magia", "t": "El taller", "s": "" },
        "pageContacto": { "k": "Pásale, pásale", "t": "Contacto", "s": "Estamos en el centro de Acanceh. Atendemos solo por WhatsApp." },
        "plansNote": "¿No ves la falla de tu equipo?",
        "orderNote": "Te confirmamos disponibilidad por WhatsApp. Pagas con tarjeta o transferencia.",
        "orderSent": "Último paso: toca Enviar en WhatsApp",
        "orderWa": "Se abrió WhatsApp con tu pedido ya escrito. Toca Enviar para que te lo confirmemos.",
        "orderRetry": "¿No se abrió? Abrir WhatsApp",
        "join": "Cotiza tu reparación",
        "fbFollow": "Síguenos en Facebook",
        "fbNote": "Avisos, ofertas y novedades",
        "featuredRibbon": "Lo más pedido",
        "nwProd": "Nuevo",
        "nwRep": "Nuevo servicio",
        "stats": { "k": "Orange en números", "t": "Tu tienda de confianza", "s": "" },
        "cta2": "Pásale a la tienda o escríbenos por WhatsApp y te ayudamos.",
        "assistantHi": "¡Hola! Soy Orange, tu asistente virtual. ¿En qué te ayudo?",
        "asisAsk": "Cuéntame qué le pasa a tu equipo y te doy un diagnóstico rápido.",
        "asisDisclaimer": "Diagnóstico orientativo: el diagnóstico final y la cotización oficial te los damos en el taller.",
        "rastreo": { "k": "Rastrea tu equipo", "t": "¿Cómo va mi reparación?", "s": "Escribe tu folio y los últimos 4 dígitos de tu teléfono. Lo ves en tiempo real, como un paquete." },
        "asisCta": "Diagnosticar con el asistente",
        "asisCtaNote": "El asistente te pregunta el modelo, te da un diagnóstico base y agenda tu revisión. ¿Prefieres hablar con alguien?",
        "chatNew": "Nueva",
        "chatAgain": "Empezar otra consulta",
        "chatPhOk": "¡Gracias! Llevas {n} de 3 fotos; le llegan al técnico junto con tu folio.",
        "chatPhNote": "Puedes mandar hasta 3 fotos de tu equipo. Que no salgan contraseñas ni datos personales.",
        "chatSug": "Mientras tanto, por si te sirve para tu equipo:",
        "trkWait": "Aún no recibimos tu equipo",
        "trkWaitSub": "Tu folio se activa cuando lo dejes en el taller. Aquí verás cada avance.",
        "folioOk": "¡Listo! Tu folio quedó registrado. Tráenos tu equipo y presenta este folio en el mostrador.",
        "dgWa": "Cotizar por WhatsApp",
        "closedNote": "Escríbenos por WhatsApp y te respondemos en cuanto abramos.",
        "trust": "5.0 en Google · 3 reseñas",
        "shopAsk": { "k": "Modelo de tu celular (opcional)", "t": "Pregúntanos por WhatsApp", "s": "Estamos subiendo el catálogo. Elige una categoría y te decimos qué tenemos para tu equipo, con precio y disponibilidad." },
        "shopAskMsg": "Hola, ¿tienen {categoria} para mi {modelo}?",
        "shopAskMsgNoModel": "Hola, ¿tienen {categoria}? ¿Qué opciones y precios manejan?",
        "newsEmpty": { "t": "Pronto, novedades", "s": "Aquí publicaremos lo que va llegando a la tienda y consejos para cuidar tu equipo. Mientras tanto, síguenos en Facebook o pregúntanos por WhatsApp." }
      },
      "steps": [
        "Cotización|Nos escribes por WhatsApp con el modelo y la falla, y te decimos el precio antes de reparar.",
        "Diagnóstico|Revisamos tu equipo en el taller para encontrar la falla real.",
        "Reparación|Cambiamos la pieza o reparamos a nivel componente.",
        "Entrega|Te avisamos por WhatsApp cuando está listo para que pases por él."
      ],
      "cta": { "title": "¿Tu celular necesita ayuda?", "btn": "Cotiza por WhatsApp", "bgImage": "" },
      "footer": { "slogan": "Tu tienda de confianza. Reparación de celulares y laptops, accesorios y gadgets en Acanceh, Yucatán.", "privacy": "" },
      "seo": {
        "title": "Orange Accesorios Acanceh · Reparación de celulares y accesorios",
        "description": "Reparación de celulares y laptops en Acanceh, Yucatán: pantallas, centros de carga, liberaciones y más. Fundas, micas, audífonos, bocinas, power banks y gadgets. Cotiza por WhatsApp."
      },
      "pageBg": "",
      "bgs": { "pageReparacion": "", "pageTienda": "", "pageNovedades": "", "pageContacto": "", "pageRastreo": "", "nuevos": "", "asistente": "", "proceso": "", "diagnostico": "", "planes": "", "instalaciones": "", "ubicacion": "", "cta": "" },
      "artBg": { "planes": "", "tienda": "", "instalaciones": "", "contacto": "" },
      "art": {
        "footer": "assets/mascota/mascota-celular.webp",
        "asistente": "assets/mascota/s-celular.webp",
        "inicio": "assets/mascota/mascota-pulgar-760.webp",
        "planes": "assets/mascota/mascota-pulgar-760.webp",
        "tienda": "assets/mascota/s-lentes.webp",
        "instalaciones": "assets/mascota/mascota-pulgar-760.webp",
        "contacto": "assets/mascota/mascota-saluda-760.webp",
        "cta": "assets/mascota/s-corazon.webp",
        "nuevos": "assets/mascota/s-sorpresa.webp",
        "p1": "assets/mascota/s-sorpresa.webp",
        "p2": "assets/mascota/s-duda.webp",
        "p3": "assets/mascota/s-celular.webp",
        "p4": "assets/mascota/s-emocion.webp"
      },
      "marquee": ["Pantallas y touch", "Centros de carga", "Liberaciones", "Fundas", "Micas", "Audífonos", "Bocinas", "Power banks", "Laptops"],
      "stats": ["5.0|Calificación en Google", "2019|Reparando celulares desde", "730+|Seguidores en Facebook"],
      "fx": { "intro": true, "motion": true, "cursor": true },
      "taller": {
        "kb": "",
        "stages": {
          "agendado": "Cita agendada", "recibido": "Recibido en el taller", "diagnostico": "En diagnóstico",
          "refaccion": "Esperando componente", "reparacion": "En reparación",
          "listo": "¡Listo para recoger!", "entregado": "Entregado"
        },
        "stageSub": {
          "agendado": "Te esperamos en el taller el día de tu cita.", "recibido": "Tu equipo ya está con nosotros.",
          "diagnostico": "El técnico está revisando qué tiene.",
          "refaccion": "Pedimos el componente para tu equipo.", "reparacion": "Manos a la obra: estamos reparando tu equipo.",
          "listo": "Pasa por él en nuestro horario.", "entregado": "¡Gracias por tu confianza!"
        }
      }
    },
    "posts": [],
    "plans": [
      { "id": "r1", "name": "Pantalla y touch", "icon": "pantalla", "devices": ["Celular", "Tablet", "Laptop"], "sub": "Cristal roto, touch que no responde, manchas o pantalla en negro", "price": 0, "per": "", "time": "", "perks": ["Cambio de pantalla y touch", "Cotización por WhatsApp antes de reparar"], "featured": true, "active": true, "pending": false },
      { "id": "r2", "name": "Centro de carga", "icon": "carga", "devices": ["Celular", "Tablet", "Laptop"], "sub": "No carga, carga lento o hay que mover el cable", "price": 0, "per": "", "time": "", "perks": ["Cambio de centro de carga", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r3", "name": "Micrófono", "icon": "audio", "devices": ["Celular", "Tablet", "Laptop"], "sub": "En las llamadas no te escuchan o se oye bajito", "price": 0, "per": "", "time": "", "perks": ["Cambio de micrófono", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r4", "name": "Liberación y desbloqueo", "icon": "candado", "devices": ["Celular", "Tablet"], "sub": "Equipo bloqueado o que no acepta tu compañía", "price": 0, "per": "", "time": "", "perks": ["Liberaciones y desbloqueos", "Pregunta si aplica para tu modelo"], "featured": false, "active": true, "pending": false },
      { "id": "r5", "name": "Flasheo", "icon": "sistema", "devices": ["Celular", "Tablet"], "sub": "Se traba, se reinicia solo o se quedó en el logo", "price": 0, "per": "", "time": "", "perks": ["Reinstalación del sistema", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r6", "name": "Nivel componente", "icon": "chip", "devices": ["Celular", "Tablet", "Laptop"], "sub": "No enciende o falla la placa: reparamos el componente dañado", "price": 0, "per": "", "time": "", "perks": ["Reparación a nivel componente", "Requiere revisión del equipo"], "featured": false, "active": true, "pending": false },
      { "id": "r8", "name": "Batería", "icon": "bateria", "devices": ["Celular", "Tablet"], "sub": "Se descarga rápido, se apaga solo o la batería está inflada", "price": 0, "per": "", "time": "", "perks": ["Cambio de batería", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r9", "name": "Cámara", "icon": "camara", "devices": ["Celular"], "sub": "Fotos borrosas, cámara en negro o que no enfoca", "price": 0, "per": "", "time": "", "perks": ["Cambio de cámara", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r10", "name": "Bocina y auricular", "icon": "audio", "devices": ["Celular"], "sub": "No se oye en las llamadas o el sonido sale bajito o distorsionado", "price": 0, "per": "", "time": "", "perks": ["Cambio de bocina y auricular", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r11", "name": "Botones", "icon": "chip", "devices": ["Celular"], "sub": "El botón de encendido o de volumen no responde o está hundido", "price": 0, "per": "", "time": "", "perks": ["Reparación de botones", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r7", "name": "Laptop", "icon": "teclado", "devices": ["Laptop"], "sub": "Laptops y netbooks: cuéntanos qué le pasa", "price": 0, "per": "", "time": "", "perks": ["Reparación de laptops y netbooks", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false }
    ],
    "products": [],
    "facilities": [],
    "trainers": []
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = DEFAULTS;
  else root.TF_DEFAULTS = DEFAULTS;
})(typeof window !== 'undefined' ? window : globalThis);
