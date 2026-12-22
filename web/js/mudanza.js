/* Sonrisas se mudó de la dirección de Cloudflare a la de Tiendo. Va primero en cada página.
   La sesión y lo que falte por guardar viven en el navegador, por dirección. Por eso en la vieja:
   - quien no tiene la sesión abierta pasa solo a la nueva (con el mismo enlace: ?ref=, #recuperar=…);
   - quien ya la usa sigue ahí sin cortes y ve un aviso para cambiarse cuando quiera. */
(function () {
  const HOME = 'https://sonrisas.tiendo.store';
  const old = location.hostname === 'sonrisas.eliogabrielu04.workers.dev';
  const LATER = 'sonrisas-mudanza-luego';
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

  // La app instalada no se redirige: al salir de su dirección mostraría la barra del navegador.
  if (old && !read('sonrisas-auth') && !standalone() && !/[?&]origen=play\b/.test(location.search)) {
    location.replace(HOME + location.pathname + location.search + location.hash);
  }

  const banner = () => {
    if (!old || Number(read(LATER)) > Date.now()) return '';
    return `<div class="banner banner-info" data-moved><div class="grow"><strong>Sonrisas tiene dirección nueva: sonrisas.tiendo.store.</strong> Entra con tu mismo correo y contraseña. Tus datos ya están ahí.${standalone() ? ' Luego instálala desde la dirección nueva y borra esta.' : ''}</div><a class="btn btn-sm" href="${HOME}/" data-moved-go>Ir a la nueva</a><button type="button" class="btn btn-sm" data-moved-later>Más tarde</button></div>`;
  };
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-moved-later]')) {
      try { localStorage.setItem(LATER, String(Date.now() + 3 * 864e5)); } catch { /* sin almacenamiento: vuelve a salir */ }
      e.target.closest('[data-moved]').remove();
    } else if (e.target.closest('[data-moved-go]') && window.DB && window.DB.pendingWrites()) {
      e.preventDefault();
      window.U.toast('Todavía hay cambios guardándose. Espera a que diga «Guardado» y vuelve a tocar.', 'error');
    }
  });

  /** Dirección para los enlaces que se comparten. */
  window.Moved = { origin: old ? HOME : location.origin, banner };
})();
