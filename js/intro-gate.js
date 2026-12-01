/* Se carga en <head> antes de pintar: decide si se muestra la intro «cargando batería».
   Solo al entrar por la portada (quien llega de un enlace a la tienda o a una nota va directo). Nunca en la segunda visita de la sesión, con «reducir movimiento», en el panel o si el dueño la apagó
   (tf_fx guarda los ajustes de efectos de la visita anterior). Archivo aparte para no usar scripts en línea (CSP). */
(function () {
  var d = document.documentElement;
  try {
    var fx = JSON.parse(localStorage.getItem('tf_fx') || '{}') || {};
    if (sessionStorage.getItem('tf_intro') || matchMedia('(prefers-reduced-motion: reduce)').matches || !/^(#\/?)?$/.test(location.hash) || fx.intro === false || fx.motion === false) d.classList.add('no-intro');
    if (fx.cursor === false) d.classList.add('no-neon');
  } catch (e) { d.classList.add('no-intro'); }
})();
