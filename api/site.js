// GET /api/site — contenido público (solo lo visible). Caché corta en el CDN.
const { send, loadContent } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { error: 'Método no permitido' });
  try {
    const data = await loadContent(false);
    // la base de conocimiento del asistente es privada (solo la usa /api/asistente en el servidor)
    if (data.settings && data.settings.taller) data.settings.taller = Object.assign({}, data.settings.taller, { kb: '' });
    send(res, 200, data, { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=60' });
  } catch (e) {
    console.error('site', e);
    send(res, 500, { error: 'No se pudo cargar el contenido' });
  }
};
