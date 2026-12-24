/* Conexiones: avisa al servidor que la persona tiene Sonrisas abierta (al entrar y cada pocos minutos, solo con la app en pantalla).
   El panel de administración lo usa para mostrar cuándo se conecta cada usuario. */
(function () {
  const EVERY_MS = 4 * 60000;
  let timer = null;
  let last = 0;
  const device = () => (/android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'telefono' : 'computadora');
  const ping = () => {
    if (!timer || document.visibilityState !== 'visible' || Date.now() - last < 60000) return;
    last = Date.now();
    // Sin conexión no pasa nada: se avisa en la próxima.
    Session.rpc('mark_visit', { p_device: device() }).catch(() => { last = 0; });
  };
  document.addEventListener('visibilitychange', ping);
  const stop = () => { clearInterval(timer); timer = null; last = 0; };
  const start = () => { if (timer) return; timer = setInterval(ping, EVERY_MS); ping(); };
  window.Presence = { start, stop };
})();
