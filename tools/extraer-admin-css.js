/* Una sola vez: separa del CSS de Titanes las reglas del panel (clases que solo usa admin.js). */
const fs = require('fs');
const css = fs.readFileSync(process.argv[2], 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const adm = fs.readFileSync('js/admin.js', 'utf8'), pub = fs.readFileSync(process.argv[3], 'utf8');
const cls = (s) => new Set((s.match(/class(?:Name)?=\\?["'`]([^"'`]+)["'`]/g) || []).flatMap((m) => m.replace(/^[^"'`]+["'`]|["'`]$/g, '').split(/\s+/)).filter((c) => /^[a-z][\w-]*$/i.test(c)));
const A = cls(adm), P = cls(pub);
const only = new Set([...A].filter((c) => !P.has(c)).concat(['adm', 'login', 'frm', 'panel', 'rowi', 'kpis', 'kpi', 'toolbar', 'ab', 'chev', 'sw', 'hint', 'stat-', 'gal-', 'upl', 'pv']));
const isAdm = (sel) => /\bis-admin\b/.test(sel) || [...sel.matchAll(/\.([\w-]+)/g)].some((m) => only.has(m[1]) || [...only].some((o) => o.endsWith('-') && m[1].startsWith(o)));
let out = '', i = 0;
function block(s, start) { let d = 0; for (let k = start; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}') { d--; if (!d) return k; } } return s.length - 1; }
function walk(s) {
  let res = '', p = 0;
  while (p < s.length) {
    const o = s.indexOf('{', p); if (o < 0) break;
    const sel = s.slice(p, o).trim(), e = block(s, o), body = s.slice(o + 1, e);
    if (sel.startsWith('@media') || sel.startsWith('@supports')) { const inner = walk(body); if (inner.trim()) res += `${sel}{${inner}}\n`; }
    else if (sel.startsWith('@')) {}
    else { const keep = sel.split(',').filter(isAdm); if (keep.length) res += `${keep.join(',')}{${body.trim()}}\n`; }
    p = e + 1;
  }
  return res;
}
process.stdout.write('/* Orange — estilos del panel (heredados de Titanes; estilo Material/Fluent, botones de relleno suave sin contorno). */\n' + walk(css));
