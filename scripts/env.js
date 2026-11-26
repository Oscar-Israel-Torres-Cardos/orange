// Carga .env.local (solo scripts locales; en Vercel las variables vienen del proyecto).
const fs = require('fs'), path = require('path');
const f = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(f)) {
  for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
