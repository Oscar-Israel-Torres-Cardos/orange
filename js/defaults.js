/* Orange Accesorios Acanceh — contenido inicial y valores por defecto de TODO lo editable desde el panel.
   - En el navegador: los ajustes guardados en la base se combinan sobre estos (si falta una llave nueva, se usa la de aquí).
   - En Node (scripts/seed.js): se usa para cargar la base por primera vez.
   Datos del negocio: brief del 26-nov-2026 (PLAN_DE_TRABAJO.md §2). El negocio NO publica precios: todo va en 0
   («Precio según modelo» / «Consultar precio») y se cotiza por WhatsApp.
   Productos de la tienda: precios y fotos DE EJEMPLO (fotos libres de Pexels, licencia sin atribución) hasta cargar los reales. Lo no confirmado lleva pending / hoursPending. */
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
        { "d": "Lunes a domingo", "h": "10:00 am – 10:00 pm" }
      ],
      "hoursPending": false,
      "categories": [
        "Fundas", "Micas", "Cargadores y cables", "Audífonos", "Bocinas", "Memorias y USB",
        "Power banks", "Soportes", "Celulares", "Tablets", "Laptops", "Smartwatch",
        "Cámaras WiFi", "Iluminación LED", "Auto y radio", "Hogar y más"
      ],
      "catArt": {
        "Fundas": "assets/prod/funda.svg",
        "Micas": "assets/prod/mica.svg",
        "Cargadores y cables": "assets/prod/cargador.svg",
        "Audífonos": "assets/prod/audifonos.svg",
        "Bocinas": "assets/prod/bocina.svg",
        "Memorias y USB": "assets/prod/memoria.svg",
        "Power banks": "assets/prod/powerbank.svg",
        "Soportes": "assets/prod/soporte.svg",
        "Celulares": "assets/prod/celular.svg",
        "Tablets": "assets/prod/tablet.svg",
        "Laptops": "assets/prod/laptop.svg",
        "Smartwatch": "assets/prod/reloj.svg",
        "Cámaras WiFi": "assets/prod/camara.svg",
        "Iluminación LED": "assets/prod/lampara.svg",
        "Auto y radio": "assets/prod/radio.svg",
        "Hogar y más": "assets/prod/accesorios.svg"
      },
      "sections": {
        "diagnostico": true,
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
      "logo": "",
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
        "pills": [
          "Servicio técnico|Hasta nivel componente",
          "Cotiza por WhatsApp|Sin llamadas, sin vueltas",
          "Tarjeta y transferencia|Formas de pago",
          "En Acanceh|Calle 21 x 26 y 28"
        ],
        "video": "",
        "videoMobile": ""
      },
      "texts": {
        "diagnostico": { "k": "Diagnóstico al instante", "t": "¿Qué le pasó a tu equipo?", "s": "Elige tu equipo y la falla, y nuestro asistente te da un diagnóstico base y agenda tu revisión." },
        "proceso": { "k": "Así trabajamos", "t": "De roto a como nuevo", "s": "" },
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
        "orderSent": "¡Listo! Tu pedido va por WhatsApp.",
        "orderWa": "Te llevamos a WhatsApp con tu pedido ya escrito: solo toca enviar para que te lo confirmemos.",
        "orderRetry": "¿No se abrió? Abrir WhatsApp",
        "join": "Cotiza tu reparación",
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
        "chatSug": "Mientras tanto, por si te sirve para tu equipo:",
        "trkWait": "Aún no recibimos tu equipo",
        "trkWaitSub": "Tu folio se activa cuando lo dejes en el taller. Aquí verás cada avance.",
        "folioOk": "¡Listo! Tu folio quedó registrado. Tráenos tu equipo y presenta este folio en el mostrador."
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
      "artBg": { "planes": "", "tienda": "", "instalaciones": "", "contacto": "" },
      "art": {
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
    "posts": [
      {
        "id": "p1", "title": "Orange ya está en línea", "tag": "Novedad", "cover": "assets/prod/celular.svg",
        "excerpt": "Ve los accesorios desde tu celular, arma tu pedido y confírmalo por WhatsApp.",
        "body": "Ahora puedes ver lo que tenemos en la tienda desde la página.\n\nAgrega lo que necesitas al pedido, escribe tu nombre y envíalo por WhatsApp. Te confirmamos disponibilidad.\n\nPara reparaciones, usa el cotizador: eliges el equipo y la falla, y nos mandas el modelo.",
        "date": "2026-11-26", "active": true, "demo": true
      },
      {
        "id": "p2", "title": "¿Se mojó tu celular? Qué hacer (y qué no)", "tag": "Consejo", "cover": "assets/prod/pantalla.svg",
        "excerpt": "Apágalo, no lo cargues y no lo metas al arroz. Escríbenos lo antes posible.",
        "body": "Lo primero: apágalo y no intentes cargarlo. La corriente con humedad es lo que más daña la placa.\n\nSécalo por fuera con un paño, quita la funda y la charola de la SIM.\n\nEl arroz no saca la humedad de adentro y deja polvo en los puertos. Escríbenos por WhatsApp para revisarlo cuanto antes.",
        "date": "2026-11-20", "active": true, "demo": true
      },
      {
        "id": "p3", "title": "Fundas para iPhone y Samsung", "tag": "Accesorios", "cover": "assets/prod/funda.svg",
        "excerpt": "De silicón, MagSafe, con glitter y de personajes. Pregunta por tu modelo.",
        "body": "Tenemos fundas de silicón para iPhone 11, 12, 13 y 14 y para Samsung S24, S25 y S26 Ultra, además de MagSafe, con glitter y de personajes.\n\nLas de uso rudo son bajo consulta. Escríbenos con tu modelo exacto y te decimos qué hay.",
        "date": "2026-11-12", "active": true, "demo": true
      }
    ],
    "plans": [
      { "id": "r1", "name": "Pantalla y touch", "icon": "pantalla", "devices": ["Celular", "Tablet", "Laptop"], "sub": "Cristal roto, touch que no responde, manchas o pantalla en negro", "price": 0, "per": "", "time": "", "perks": ["Cambio de pantalla y touch", "Cotización por WhatsApp antes de reparar"], "featured": true, "active": true, "pending": false },
      { "id": "r2", "name": "Centro de carga", "icon": "carga", "devices": ["Celular", "Tablet", "Laptop"], "sub": "No carga, carga lento o hay que mover el cable", "price": 0, "per": "", "time": "", "perks": ["Cambio de centro de carga", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r3", "name": "Micrófono", "icon": "audio", "devices": ["Celular", "Tablet", "Laptop"], "sub": "En las llamadas no te escuchan o se oye bajito", "price": 0, "per": "", "time": "", "perks": ["Cambio de micrófono", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r4", "name": "Liberación y desbloqueo", "icon": "candado", "devices": ["Celular", "Tablet"], "sub": "Equipo bloqueado o que no acepta tu compañía", "price": 0, "per": "", "time": "", "perks": ["Liberaciones y desbloqueos", "Pregunta si aplica para tu modelo"], "featured": false, "active": true, "pending": false },
      { "id": "r5", "name": "Flasheo", "icon": "sistema", "devices": ["Celular", "Tablet"], "sub": "Se traba, se reinicia solo o se quedó en el logo", "price": 0, "per": "", "time": "", "perks": ["Reinstalación del sistema", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false },
      { "id": "r6", "name": "Nivel componente", "icon": "chip", "devices": ["Celular", "Tablet", "Laptop"], "sub": "No enciende o falla la placa: reparamos el componente dañado", "price": 0, "per": "", "time": "", "perks": ["Reparación a nivel componente", "Requiere revisión del equipo"], "featured": false, "active": true, "pending": false },
      { "id": "r7", "name": "Laptop", "icon": "teclado", "devices": ["Laptop"], "sub": "Laptops y netbooks: cuéntanos qué le pasa", "price": 0, "per": "", "time": "", "perks": ["Reparación de laptops y netbooks", "Cotización por WhatsApp antes de reparar"], "featured": false, "active": true, "pending": false }
    ],
    "products": [
      { "id": "x1", "name": "Funda de silicón", "cat": "Fundas", "price": 149, "img": "https://images.pexels.com/photos/374140/pexels-photo-374140.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Para iPhone 11 a 14 y Samsung S24, S25 y S26 Ultra. También MagSafe, con glitter y de personajes. Pregunta por tu modelo.", "stock": 10, "stockPending": true, "active": true, "featured": true, "isNew": true, "demo": true },
      { "id": "x2", "name": "Mica templada", "cat": "Micas", "price": 99, "img": "https://images.pexels.com/photos/7742507/pexels-photo-7742507.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Protege la pantalla de golpes y rayones. Pregunta por tu modelo.", "stock": 10, "stockPending": true, "active": true, "featured": true, "isNew": false, "demo": true },
      { "id": "x3", "name": "Mica de hidrogel", "cat": "Micas", "price": 149, "img": "https://images.pexels.com/photos/24503721/pexels-photo-24503721.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Mica flexible de hidrogel. Pregunta por tu modelo.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x4", "name": "Cargador y cable", "cat": "Cargadores y cables", "price": 199, "img": "https://images.pexels.com/photos/3921630/pexels-photo-3921630.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Cargadores, cables y adaptadores USB-C, micro-USB y Lightning.", "stock": 10, "stockPending": true, "active": true, "featured": true, "isNew": false, "demo": true },
      { "id": "x5", "name": "Audífonos inalámbricos", "cat": "Audífonos", "price": 349, "img": "https://images.pexels.com/photos/33298188/pexels-photo-33298188.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Audífonos y auriculares, también con cancelación de ruido (ANC/ENC).", "stock": 10, "stockPending": true, "active": true, "featured": true, "isNew": false, "demo": true },
      { "id": "x6", "name": "Bocina Bluetooth", "cat": "Bocinas", "price": 399, "img": "https://images.pexels.com/photos/3779780/pexels-photo-3779780.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Bocinas portátiles e impermeables.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x7", "name": "Memoria SD", "cat": "Memorias y USB", "price": 179, "img": "https://images.pexels.com/photos/175449/pexels-photo-175449.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Más espacio para fotos y videos. Pregunta por las capacidades.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x8", "name": "Memoria USB", "cat": "Memorias y USB", "price": 149, "img": "https://images.pexels.com/photos/5882581/pexels-photo-5882581.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Para llevar tus archivos a todos lados.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x9", "name": "Power bank 20,000 mAh", "cat": "Power banks", "price": 499, "img": "https://images.pexels.com/photos/4072683/pexels-photo-4072683.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Cargador portátil con cables integrados y carga rápida.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": true, "demo": true },
      { "id": "x10", "name": "Soporte para auto y moto", "cat": "Soportes", "price": 169, "img": "https://images.pexels.com/photos/7738879/pexels-photo-7738879.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Lleva tu celular a la vista mientras manejas.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x11", "name": "Smartwatch AMOLED", "cat": "Smartwatch", "price": 699, "img": "https://images.pexels.com/photos/1682821/pexels-photo-1682821.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Pantalla AMOLED y resistente al agua.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": true, "demo": true },
      { "id": "x12", "name": "Tablet Android con teclado", "cat": "Tablets", "price": 2499, "img": "https://images.pexels.com/photos/12863738/pexels-photo-12863738.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Incluye teclado y mouse inalámbrico. Pregunta por los modelos.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x13", "name": "Celulares", "cat": "Celulares", "price": 2999, "img": "https://images.pexels.com/photos/11297769/pexels-photo-11297769.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Pregunta por los modelos disponibles.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x14", "name": "Laptops y netbooks", "cat": "Laptops", "price": 5999, "img": "https://images.pexels.com/photos/8534385/pexels-photo-8534385.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Venta y reparación. Pregunta por los modelos disponibles.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x15", "name": "Cámara WiFi inteligente", "cat": "Cámaras WiFi", "price": 549, "img": "https://images.pexels.com/photos/24347621/pexels-photo-24347621.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Vigila tu casa o negocio desde el celular.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x16", "name": "Lámpara solar LED", "cat": "Iluminación LED", "price": 299, "img": "assets/prod/lampara.svg", "desc": "Lámparas solares, de emergencia, reflectores y focos recargables.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x17", "name": "Autoestéreo MP3", "cat": "Auto y radio", "price": 449, "img": "https://images.pexels.com/photos/12032743/pexels-photo-12032743.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "Reproductores MP3 para auto y radios.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true },
      { "id": "x18", "name": "Controles y soportes para TV", "cat": "Hogar y más", "price": 149, "img": "https://images.pexels.com/photos/6159686/pexels-photo-6159686.jpeg?auto=compress&cs=tinysrgb&w=600", "desc": "También mochilas, juguetes y accesorios para computadora.", "stock": 10, "stockPending": true, "active": true, "featured": false, "isNew": false, "demo": true }
    ],
    "facilities": [],
    "trainers": []
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = DEFAULTS;
  else root.TF_DEFAULTS = DEFAULTS;
})(typeof window !== 'undefined' ? window : globalThis);
