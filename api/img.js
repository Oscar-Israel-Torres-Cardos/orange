// GET /api/img?id=… — sirve fotos subidas desde el panel (inmutables: cada subida tiene id nuevo).
const { sql, send, query, ID_RE } = require('./_lib');

module.exports = async (req, res) => {
  const { id } = query(req);
  if (!ID_RE.test(id || '')) return send(res, 400, { error: 'id no válido' });
  try {
    const r = await sql()`select mime, encode(data, 'base64') as b64 from images where id = ${id}`;
    if (!r.length) return send(res, 404, { error: 'No encontrada' });
    const buf = Buffer.from(r[0].b64, 'base64');
    res.statusCode = 200;
    res.setHeader('Content-Type', r[0].mime);
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.end(buf);
  } catch (e) {
    console.error('img', e);
    send(res, 500, { error: 'Error' });
  }
};
