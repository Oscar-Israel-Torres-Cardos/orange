# Una sola vez: adapta los textos y colecciones del panel de Titanes Fitness a Orange.
import re, sys
p = 'js/admin.js'; s = open(p, encoding='utf-8').read()
R = [
 ("/* Titanes Fitness — panel de administración.", "/* Orange · Taller de celulares — panel de administración (base: Titanes Fitness)."),
 ("catálogo, planes, publicaciones, equipo,", "catálogo, reparaciones, publicaciones, taller y técnicos,"),
 ("img: 'assets/real/neon-logo.jpg', desc: '', stock: 0,", "img: 'assets/prod/accesorios.svg', desc: '', stock: 0,"),
 ("""    planes: { key: 'plans', title: 'Planes', one: 'plan', sub: (p) => `${money(p.price)}${p.per}${p.active ? '' : ' · oculto'}`, name: (p) => 'Plan ' + p.name,
      blank: () => ({ id: DB.uid('pl'), name: 'Nuevo', sub: '', price: 0, per: '/mes', perks: [], featured: false, active: true, pending: false }),
      fields: [['name', 'Nombre', 'text'], ['sub', 'Subtítulo', 'text'], ['price', 'Precio ($)', 'number'], ['per', 'Periodo (/mes, /semana, /visita)', 'text'], ['perks', 'Beneficios (uno por línea)', 'lines', 'full'], ['featured', 'Marcar como destacado', 'switch'], ['active', 'Visible', 'switch'], ['pending', 'Mostrar etiqueta «ejemplo» (precio por confirmar)', 'switch']] },""",
  """    planes: { key: 'plans', title: 'Reparaciones', one: 'reparación', sub: (p) => `${p.price > 0 ? 'desde ' + money(p.price) : 'precio según modelo'} · ${(p.devices || []).join(', ') || 'todos los equipos'}${p.active ? '' : ' · oculta'}`, name: (p) => p.name,
      blank: () => ({ id: DB.uid('r'), name: 'Nueva reparación', icon: 'sistema', devices: ['Celular', 'Tablet', 'Laptop'], sub: '', price: 0, per: '', time: '', perks: [], featured: false, active: true, pending: false }),
      fields: [['name', 'Falla o servicio (ej. Pantalla)', 'text'], ['icon', 'Icono', 'repicon'], ['sub', 'Síntomas (cómo lo describe el cliente)', 'text', 'full'], ['devices', 'Equipos (uno por línea: Celular, Tablet, Laptop)', 'lines', '', 'Vacío = aparece para los tres.'], ['price', 'Precio desde ($) · 0 = «Precio según modelo»', 'number'], ['time', 'Tiempo estimado (ej. 1 a 2 horas)', 'text'], ['perks', 'Qué incluye (uno por línea)', 'lines', 'full'], ['featured', 'Marcar como «Lo más pedido»', 'switch'], ['active', 'Visible', 'switch'], ['pending', 'Mostrar etiqueta «por confirmar»', 'switch']] },"""),
 ("cover: 'assets/real/letrero.jpg'", "cover: 'assets/prod/celular.svg'"),
 ("title: 'Instalaciones', one: 'área'", "title: 'Taller', one: 'área'"),
 ("name: 'Nueva área', desc: '', img: 'assets/real/area-general.jpg', icon: 'dumbbell'", "name: 'Nueva área', desc: '', img: 'assets/prod/refacciones.svg', icon: 'wrench'"),
 ("title: 'Equipo', one: 'integrante'", "title: 'Técnicos', one: 'técnico'"),
 ("name: 'Nuevo integrante', role: 'Coach', bio: '', img: 'assets/entrenadora.jpg'", "name: 'Nuevo técnico', role: 'Técnico', bio: '', img: 'assets/mascota/s-celular.webp'"),
 ("['planes', 'Planes', 'users']", "['planes', 'Reparaciones', 'wrench']"),
 ("['lugar', 'Instalaciones y equipo', 'dumbbell']", "['lugar', 'Taller y técnicos', 'users']"),
 ("""const ics = [['dumbbell', 'Pesas'], ['kettle', 'Pesa rusa'], ['bolt', 'Energía / cardio'], ['cup', 'Bebida'], ['users', 'Personas'], ['shield', 'Escudo']];""",
  """const ics = [['wrench', 'Herramienta'], ['phone', 'Celular'], ['laptop', 'Laptop'], ['bolt', 'Energía'], ['users', 'Personas'], ['shield', 'Escudo']];"""),
 ("""    } else if (type === 'icon') {""",
  """    } else if (type === 'repicon') {
      const ics = [['pantalla', 'Pantalla'], ['bateria', 'Batería'], ['carga', 'Carga / puerto'], ['agua', 'Agua'], ['camara', 'Cámara'], ['audio', 'Bocina / micrófono'], ['sistema', 'Sistema / placa'], ['teclado', 'Teclado']];
      inner = `<select data-f="${k}">${ics.map(([c, n]) => `<option value="${c}" ${c === v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
    } else if (type === 'icon') {"""),
 ("// Titanes Team: cada foto", "// Fotos del local: cada foto"),
 ("darte información del gimnasio", "darte información de la tienda"),
 ("unirme: 'Botón «Únete»', cta: 'Sección final de la página', planes: 'Planes',", "cotizador: 'Cotizador de reparación', asistente: 'Asistente (mascota)', cta: 'Sección final de la página', reparaciones: 'Reparaciones',"),
 ("coach: 'Coaches',", "tecnico: 'Técnicos',"),
 ("flotante: 'Botón verde flotante',", ""),
 ("{ home: 'Inicio', planes: 'Planes', tienda: 'Tienda', instalaciones: 'Instalaciones', contacto: 'Contacto', noticia: 'Publicaciones' }", "{ home: 'Inicio', reparacion: 'Reparación', tienda: 'Tienda', novedades: 'Novedades', contacto: 'Contacto', noticia: 'Publicaciones' }"),
 ("(productos o planes).", "(productos o reparaciones)."),
 ("Agrega los productos que vendes en el gimnasio.", "Agrega los productos que vendes en la tienda."),
 ("planes: '#/planes', instalaciones: '#/instalaciones', entrenadores: '#/instalaciones' }", "planes: '#/reparacion', instalaciones: '#/reparacion', entrenadores: '#/reparacion' }"),
 ("head('Instalaciones y equipo', 'Áreas del gimnasio y personas que se muestran en la página.')", "head('Taller y técnicos', 'Fotos del taller y personas que se muestran en la página de Reparación. Si no agregas nada, no se muestra.')"),
 ("const SEC_TEXTS = [['novedades', 'Novedades (inicio)'], ['planes', 'Planes (inicio)'], ['tienda', 'Tienda (inicio)'], ['instalaciones', 'Instalaciones'], ['team', 'Titanes Team'], ['equipo', 'Equipo'],",
  "const SEC_TEXTS = [['diagnostico', 'Cotizador «¿Qué le pasó a tu equipo?»'], ['proceso', 'Proceso de reparación'], ['planes', 'Reparaciones (tarjetas)'], ['tienda', 'Tienda (inicio)'], ['novedades', 'Novedades'], ['instalaciones', 'Taller'], ['team', 'Fotos del local'], ['equipo', 'Técnicos'],"),
 ("{ novedades: 'Novedades (carrusel)', planes: 'Planes', tienda: 'Tienda destacada', instalaciones: 'Instalaciones', team: 'Titanes Team (fotos del ambiente)', entrenadores: 'Equipo', ubicacion: 'Ubicación y horarios' }",
  "{ diagnostico: 'Cotizador de reparación', proceso: 'Proceso de reparación', tienda: 'Tienda destacada', novedades: 'Novedades (carrusel)', instalaciones: 'Taller (si tiene fotos)', team: 'Fotos del local', entrenadores: 'Técnicos (si hay)', ubicacion: 'Ubicación y horarios' }"),
 ("['name', 'Nombre del gimnasio', 'text', 'full']", "['name', 'Nombre de la tienda', 'text', 'full'], ['tagline', 'Texto bajo el nombre (ej. Taller de celulares)', 'text', 'full']"),
 ("[['inicio', 'Inicio'], ['planes', 'Planes'], ['tienda', 'Tienda'], ['instalaciones', 'Instalaciones y equipo'], ['contacto', 'Contacto']]", "[['inicio', 'Inicio'], ['planes', 'Reparación'], ['tienda', 'Tienda'], ['contacto', 'Contacto y franja final']]"),
 ("Una foto del gimnasio relacionada con la sección.", "Una foto de la tienda relacionada con la sección."),
 ("sobre una foto del gimnasio.", "(la mascota u otra figura sin fondo)."),
 ("panel('Titanes Team · fotos del ambiente'", "panel('Fotos del local'"),
 ("Si salen socios, que hayan aceptado aparecer; evita fotos donde se identifique a menores.", "Si salen clientes, que hayan aceptado aparecer; evita fotos donde se identifique a menores."),
 ("['hero.title1', 'Título · línea 1 (blanca)', 'text'], ['hero.title2', 'Título · línea 2 (color de acento)', 'text']",
  "['hero.title1', 'Título · línea 1', 'text'], ['hero.title2', 'Título · línea 2', 'text'], ['hero.title3', 'Título · palabra grande en naranja', 'text'], ['hero.image', 'Mascota de la portada (sin fondo)', 'image?', 'full'], ['hero.checks', 'Lista con palomitas (una por línea, máximo 4)', 'lines', 'full']"),
 ("'Botón principal (lleva a Planes)'", "'Botón principal (lleva a Reparación)'"),
 ("['hero.pills', 'Distintivos (uno por línea, máximo 5)', 'lines', 'full']", "['hero.pills', 'Tarjetas bajo la portada (una por línea, «Título|texto», máximo 4)', 'lines', 'full']"),
 ("Usa solo datos reales del gimnasio", "Usa solo datos reales de la tienda"),
 ("['texts.featuredRibbon', 'Cinta del plan destacado', 'text'], ['texts.plansNote', 'Nota bajo los planes', 'text', 'full']",
  "['texts.featuredRibbon', 'Cinta de la reparación destacada', 'text'], ['texts.plansNote', 'Nota bajo el cotizador', 'text', 'full'], ['texts.assistantHi', 'Saludo del asistente (mascota)', 'text', 'full'], ['steps', 'Pasos del proceso (uno por línea, «Título|texto», máximo 4)', 'lines', 'full']"),
 ("['plans', 'Planes y precios', 'Se borran todos.', false]", "['plans', 'Reparaciones y precios', 'Se borran todas.', false]"),
 ("['facilities', 'Instalaciones y equipo',", "['facilities', 'Taller y técnicos',"),
 ("ni las fotos de Titanes Team.", "ni las fotos del local."),
 ("'WhatsApp del gimnasio (con lada, sin +; ej. 529991234567)'", "'WhatsApp de la tienda (con lada, sin +; ej. 529991234567)'"),
 ("'El nombre del gimnasio no puede quedar vacío'", "'El nombre de la tienda no puede quedar vacío'"),
]
miss = []
for a, b in R:
    if a not in s: miss.append(a[:90]); continue
    s = s.replace(a, b)
# lista de imágenes del sitio para elegir sin subir
s = re.sub(r"const ASSETS = \[.*?\]\.map\(\(n\) => `assets/real/\$\{n\}\.jpg`\)\.concat\(\[[^\]]*\]\);",
  "const ASSETS = ['celular', 'pantalla', 'tablet', 'laptop', 'audifonos', 'bocina', 'funda', 'mica', 'cargador', 'cable', 'usb', 'memoria', 'reloj', 'bateria', 'refacciones', 'accesorios'].map((n) => `assets/prod/${n}.svg`).concat(['mascota-saluda-760', 'mascota-pulgar-760'].map((n) => `assets/mascota/${n}.webp`));", s, flags=re.S)
open(p, 'w', encoding='utf-8').write(s)
print('faltaron:', miss)
for w in ['gimnasio', 'Titanes', 'socio', 'FITBAR', 'oach', 'assets/real']:
    for m in re.finditer(w, s): print(w, s[max(0, m.start()-60):m.start()+60].replace('\n', ' '))
