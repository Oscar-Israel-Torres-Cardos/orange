// Carga el contenido inicial (js/defaults.js) en Neon. Uso: npm run seed
// Solo inserta si la base está vacía; con --force reemplaza ajustes y contenido (no toca pedidos ni ventas).
require('./env');
const { Pool } = require('@neondatabase/serverless');
const DEF = require('../js/defaults.js');

(async () => {
  const force = process.argv.includes('--force');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const c = await pool.connect();
  try {
    const n = (await c.query('select count(*)::int as n from items')).rows[0].n;
    if (n && !force) { console.log(`La base ya tiene ${n} elementos; no se cargó nada (usa --force para reemplazar).`); return; }
    await c.query('begin');
    if (force) await c.query('delete from items');
    await c.query('insert into settings (id, data) values (1, $1) on conflict (id) do update set data = excluded.data, updated_at = now()', [DEF.settings]);
    for (const col of ['posts', 'plans', 'products', 'facilities', 'trainers']) {
      for (const [i, it] of DEF[col].entries()) {
        const { id, ...data } = it;
        await c.query('insert into items (col, id, sort, data) values ($1, $2, $3, $4)', [col, id, i, data]);
      }
    }
    await c.query('commit');
    const r = await c.query('select col, count(*)::int as n from items group by col order by col');
    console.log('Contenido cargado:', r.rows.map((x) => `${x.col}=${x.n}`).join(', '));
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally { c.release(); await pool.end(); }
})().catch((e) => { console.error(e.message); process.exit(1); });
