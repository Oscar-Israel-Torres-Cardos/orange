// /api/auth — GET: ¿hay sesión? · POST {action:'login', password} | {action:'logout'}
const { send, readBody, isAdmin, sessionCookie, clearCookie, passwordOk } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method === 'GET') return send(res, 200, { admin: isAdmin(req) }, { 'Cache-Control': 'no-store' });
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  let b;
  try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Solicitud no válida' }); }
  if (b.action === 'logout') return send(res, 200, { ok: true }, { 'Set-Cookie': clearCookie(req), 'Cache-Control': 'no-store' });
  if (b.action === 'login') {
    if (passwordOk(b.password)) return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req), 'Cache-Control': 'no-store' });
    await new Promise((r) => setTimeout(r, 700)); // frena intentos por fuerza bruta
    return send(res, 401, { error: 'Contraseña incorrecta' });
  }
  send(res, 400, { error: 'Acción no válida' });
};
