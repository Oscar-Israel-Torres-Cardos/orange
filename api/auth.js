// /api/auth — GET: ¿hay sesión? · POST {action:'login', password} | {action:'logout'}
const { send, readBody, isAdmin, sessionCookie, clearCookie, passwordOk, isJson, ipHash, sql } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method === 'GET') return send(res, 200, { admin: isAdmin(req) }, { 'Cache-Control': 'no-store' });
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  if (!isJson(req)) return send(res, 415, { error: 'Solicitud no válida' });
  let b;
  try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Solicitud no válida' }); }
  if (b.action === 'logout') return send(res, 200, { ok: true }, { 'Set-Cookie': clearCookie(req), 'Cache-Control': 'no-store' });
  if (b.action === 'login') {
    // máximo 5 intentos por conexión cada 15 minutos (se cuentan en la base, antes de revisar la contraseña)
    const ip = ipHash(req);
    let n = 0;
    try { n = (await sql()`select login_attempt(${ip}) as n`)[0].n; }
    catch (e) { console.error('login_attempt', e); return send(res, 503, { error: 'No se pudo revisar el acceso. Inténtalo en un momento.' }); }
    if (n > 5) return send(res, 429, { error: 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.' }, { 'Retry-After': '900' });
    if (passwordOk(b.password)) {
      try { await sql()`delete from login_attempts where ip_hash = ${ip}`; } catch (e) {}
      return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req), 'Cache-Control': 'no-store' });
    }
    await new Promise((r) => setTimeout(r, 700));
    return send(res, 401, { error: n >= 5 ? 'Contraseña incorrecta. Tendrás que esperar 15 minutos para volver a intentar.' : 'Contraseña incorrecta' });
  }
  send(res, 400, { error: 'Acción no válida' });
};
