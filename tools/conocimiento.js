/* Genera api/_conocimiento.js (lo que el asistente sabe del taller) a partir de:
   - docs/asistente-contexto.md, Parte I (secciones 1–13: datos del negocio, reglas y diagnóstico), y
   - docs/asistente-resumen-tecnico.md (resumen de la Parte II útil para clientes; la Parte II completa es para el técnico).
   Uso: node tools/conocimiento.js   (correrlo cada vez que se actualicen esos archivos) */
const fs = require('fs'), path = require('path');
const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const full = R('docs/asistente-contexto.md');
let p1 = full.slice(full.indexOf('## 1. Identidad del negocio'), full.indexOf('# PARTE II')).replace(/\n-{3,}\s*$/, '').trim();
const txt = p1 + '\n\n' + R('docs/asistente-resumen-tecnico.md').trim();
fs.writeFileSync(path.join(__dirname, '..', 'api', '_conocimiento.js'),
  '// GENERADO con node tools/conocimiento.js — no editar a mano (editar docs/asistente-*.md).\nmodule.exports = ' + JSON.stringify(txt) + ';\n');
console.log('api/_conocimiento.js:', txt.length, 'caracteres');
