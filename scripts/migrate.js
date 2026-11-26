// Aplica db/schema.sql (idempotente). Uso: npm run migrate
require('./env');
const fs = require('fs'), path = require('path');
const { Pool } = require('@neondatabase/serverless');

(async () => {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const sql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  await pool.query(sql); // consulta simple: admite varias sentencias
  const r = await pool.query("select table_name from information_schema.tables where table_schema='public' order by 1");
  console.log('Tablas:', r.rows.map((x) => x.table_name).join(', '));
  await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
