/* Genera api/_conocimiento.js (lo que la IA sabe del taller) desde docs/asistente-ia.md: la versión compacta de
   docs/asistente-contexto.md (Parte I + lo útil de la Parte II), sin datos de contacto ni horario (esos vienen del panel).
   Si cambia el archivo de la dueña, actualiza también docs/asistente-ia.md.
   Uso: node tools/conocimiento.js   (también genera js/guia-datos.js para el modo guiado) */
const fs = require('fs'), path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const full = R('docs/asistente-contexto.md');
const txt = R('docs/asistente-ia.md').trim();
fs.writeFileSync(path.join(__dirname, '..', 'api', '_conocimiento.js'),
  '// GENERADO con node tools/conocimiento.js — no editar a mano (editar docs/asistente-ia.md).\nmodule.exports = ' + JSON.stringify(txt) + ';\n');
console.log('api/_conocimiento.js:', txt.length, 'caracteres');

// Modo guiado (sin IA): árboles de diagnóstico de las tablas del archivo (secciones 6.1–6.7 y 8.3) → js/guia-datos.js
const fams = [];
const re = /^### (6\.[1-7]|8\.3) (.+)$/gm; let m;
while ((m = re.exec(full))) {
  const start = m.index, end = full.indexOf('\n### ', start + 5) > 0 ? full.indexOf('\n### ', start + 5) : full.length;
  const body = full.slice(start, Math.min(end, full.indexOf('\n## ', start + 5) > 0 ? full.indexOf('\n## ', start + 5) : end));
  const pre = (body.match(/Preguntas clave:([\s\S]*?)\n\n/) || [])[1];
  const rows = body.split('\n').filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l) && !/^\|\s*Síntoma/.test(l)).map((l) => {
    const c = l.split('|').slice(1, -1).map((x) => x.trim());
    const split = (t) => (/;/.test(t) ? t.split(/;\s*/) : [t]).filter((x) => x && x !== '—').map((x) => x.replace(/\*\*/g, '').trim()).filter(Boolean);
    if (m[1] === '8.3') { const has = /Causas:/.test(c[1]); const [q, k] = has ? c[1].split(/Causas:\s*/) : ['', c[1]]; return { s: c[0], c: (k || '').split(/,\s*/).map((x) => x.trim()).filter(Boolean), q: (q || '').trim(), r: [] }; }
    return { s: c[0].replace(/\*\*/g, ''), c: split(c[1] || ''), r: split(c[2] || '') };
  });
  fams.push({ id: m[1], t: m[2].replace(/:.*/, '').trim(), q: pre ? pre.replace(/\s+/g, ' ').trim() : '', rows });
}
fs.writeFileSync(path.join(__dirname, '..', 'js', 'guia-datos.js'),
  '/* GENERADO con node tools/conocimiento.js desde docs/asistente-contexto.md — no editar a mano. */\nwindow.TF_GUIA = ' + JSON.stringify(fams) + ';\n');
console.log('js/guia-datos.js:', fams.map((f) => f.id + ' ' + f.rows.length).join(', '));
