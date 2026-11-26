// /api/video-token — emite el permiso para que el navegador del administrador suba un video
// directo a Vercel Blob (los videos no pasan por esta función: pesan más de lo que admite).
// Solo con sesión de administrador válida. Tipos y tamaño limitados.
const { handleUpload } = require('@vercel/blob/client');
const { send, readBody, isAdmin } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Método no permitido' });
  let body;
  try { body = await readBody(req); } catch (e) { return send(res, 400, { error: 'Solicitud no válida' }); }
  try {
    const out = await handleUpload({
      body, request: req,
      // La sesión se exige solo al pedir el permiso. El aviso «subida terminada» lo manda Vercel sin cookie.
      onBeforeGenerateToken: async (pathname) => {
        if (!isAdmin(req)) { const e = new Error('Sesión expirada. Vuelve a entrar.'); e.status = 401; throw e; }
        // fotos del local: solo JPG/WebP ligeros en la carpeta team/
        if (/^team\//.test(String(pathname))) return { allowedContentTypes: ['image/jpeg', 'image/webp'], maximumSizeInBytes: 2 * 1024 * 1024, addRandomSuffix: true };
        if (!/^portada\//.test(String(pathname))) { const e = new Error('Carpeta no permitida'); e.status = 400; throw e; }
        return { allowedContentTypes: ['video/mp4'], maximumSizeInBytes: 25 * 1024 * 1024, addRandomSuffix: true };
      }
      // sin onUploadCompleted: no se necesita aviso de Vercel (falla en vistas previas protegidas)
    });
    send(res, 200, out, { 'Cache-Control': 'no-store' });
  } catch (e) {
    if (!e.status) console.error('video-token', e.message);
    send(res, e.status || 400, { error: e.status ? e.message : 'No se pudo preparar la subida' });
  }
};
