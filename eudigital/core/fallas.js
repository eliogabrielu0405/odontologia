/* Registro automático de fallas. Si algo se rompe en una página de un negocio, el panel, la portada,
   el registro o el admin, se anota en Supabase (eu_reportar_falla) para verlo en el admin, en
   «Fallas»: qué falló, dónde y en qué navegador. No manda datos personales ni lo que escriben.
   Se carga justo después de core/config.js. Ignora el ruido de la red, de las extensiones y del código que meten otras apps, y manda
   como mucho 5 fallas por visita. EU.reportarFalla(mensaje, detalle) sirve para anotar a mano. */
(function () {
  "use strict";
  const C = window.EU_CONFIG || {};
  if (!C.supabaseUrl || !C.supabaseKey || window.__euFallas) return;
  window.__euFallas = true;
  // Una copia abierta en la computadora de quien programa no anota nada en la lista real (las pruebas lo prenden con __euFallasLocal)
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const BASE = String(C.supabaseUrl).replace(/\/+$/, "");
  const RUIDO = /ResizeObserver loop|^Script error\.?$|Non-Error promise rejection|chrome-extension:|moz-extension:|safari-(web-)?extension:|webkit-masked-url|__gCrWeb|instantSearchSDKJSBridge|WebViewJavascriptBridge|ReactNativeWebView|_AutofillCallbackHandler|Load failed|Failed to fetch|NetworkError|network error|AbortError|The operation was aborted|Importing a module script failed|Sin conexión/i;
  /* Código que mete otra app (el navegador de dentro de una app, un lector, un traductor): su pila solo tiene
     líneas «<anonymous>:1:5803», sin ningún archivo de la página. Lo nuestro siempre trae la dirección. */
  const ajeno = (pila) => {
    const lineas = String(pila || "").split("\n").filter((l) => /^\s*at\s/.test(l));
    return lineas.length > 0 && lineas.every((l) => !/(https?|blob|file):/.test(l) && /<anonymous>/.test(l));
  };
  const vistos = new Set();
  let enviados = 0;

  function donde() {
    const p = location.pathname;
    if (p.startsWith("/panel")) return "panel";
    if (p.startsWith("/admin")) return "admin";
    if (p.startsWith("/registro")) return "registro";
    if (p.startsWith("/vendedores")) return "vendedores";
    if (p.startsWith("/t/") || document.documentElement.dataset.plantilla) return new URLSearchParams(location.search).get("vista") === "borrador" ? "vista previa" : "pagina";
    return "portada";
  }
  function navegador() {
    const ua = navigator.userAgent || "";
    const so = /Android/.test(ua) ? "Android" : /iPhone|iPad|iPod/.test(ua) ? "iPhone/iPad" : /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "Mac" : /Linux/.test(ua) ? "Linux" : "otro";
    const nav = /FBAN|FBAV|Instagram/.test(ua) ? "App de Facebook/Instagram" : /SamsungBrowser/.test(ua) ? "Samsung Internet" : /OPR\//.test(ua) ? "Opera"
      : /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "otro";
    const v = (ua.match(/(?:SamsungBrowser|Edg|OPR|CriOS|Chrome|FxiOS|Firefox|Version)\/(\d+)/) || [])[1];
    return nav + (v ? " " + v : "") + " · " + so;
  }
  function enviar(mensaje, detalle) {
    if (recargando || (LOCAL && !window.__euFallasLocal)) return;
    try {
      mensaje = String(mensaje == null ? "" : mensaje).trim();
      detalle = String(detalle == null ? "" : detalle);
      if (!mensaje || RUIDO.test(mensaje) || RUIDO.test(detalle)) return;
      const clave = mensaje + "|" + detalle.slice(0, 160);
      if (vistos.has(clave) || enviados >= 5) return;
      vistos.add(clave); enviados++;
      // La dirección sin datos: solo qué negocio era (?n=usuario), nunca lo demás
      const q = new URLSearchParams(location.search);
      const url = location.origin + location.pathname + (q.get("n") ? "?n=" + encodeURIComponent(q.get("n")) : "");
      const EU = window.EU || {};
      fetch(BASE + "/rest/v1/rpc/eu_reportar_falla", {
        method: "POST", keepalive: true,
        headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          p_donde: donde(), p_mensaje: mensaje.slice(0, 300), p_detalle: detalle.slice(0, 2000) || null, p_url: url.slice(0, 300),
          p_plantilla: (document.documentElement && document.documentElement.dataset.plantilla) || null,
          p_sitio: (EU.sitio && EU.sitio.id) || null, p_navegador: navegador(),
        }),
      }).catch(() => { /* sin conexión: no pasa nada */ });
    } catch (_) { /* el registro de fallas nunca debe causar otra */ }
  }
  /* Si el teléfono no alcanzó a bajar el código común (señal mala) o se quedó con una copia vieja de una parte,
     la página no arranca. En vez de dejarla en blanco, se recarga sola una vez por visita; si vuelve a fallar, se anota. */
  let recargando = false;
  // Chrome, al recargar, puede volver a usar su copia guardada de los archivos. Con una copia vieja primero se bajan
  // otra vez los que ya pidió la página (cache: "reload" reemplaza la copia guardada) y después se recarga.
  const recargarFresca = () => {
    const nuestros = [...document.scripts].map((x) => x.src).filter((u) => u && u.startsWith(location.origin + "/"));
    const bajar = nuestros.map((u) => fetch(u, { cache: "reload" }).then((x) => x.blob()).catch(() => { /* sin señal */ }));
    Promise.race([Promise.all(bajar), new Promise((ok) => setTimeout(ok, 8000))]).then(() => location.reload());
  };
  const recargarUnaVez = (parte, copiaVieja) => {
    if (recargando) return true;
    const llave = "eu:recargada" + (parte ? ":" + parte : "");
    try {
      if (sessionStorage.getItem(llave)) return false;
      sessionStorage.setItem(llave, "1");
    } catch (_) { return false; }
    recargando = true;
    if (copiaVieja) recargarFresca(); else location.reload();
    return true;
  };
  const INCOMPLETA = /EU\.alListo is not a function|EU is not defined|EU_(CONFIG|CATALOGOS)/;
  // Un archivo de código que no bajó (la señal se cortó): se recarga una vez antes de que falle lo demás. En el registro,
  // el panel y las otras páginas de Tiendo solo cuentan los archivos fijos, mientras la página abre: nunca se recarga con
  // alguien ya escribiendo. Si tampoco baja, se dice y se anota una sola falla. La portada tiene sus propios reintentos.
  const PARTE = (location.pathname.match(/^\/(registro|panel|afiliados|vendedores|admin)(\/|$)/) || [])[1];
  let faltaCodigo = false;
  let avisado = false;
  function avisarQueNoBajo() {
    if (!document.body) { addEventListener("DOMContentLoaded", avisarQueNoBajo); return; }
    if (avisado) return;
    avisado = true;
    const c = document.createElement("div");
    c.setAttribute("role", "alert");
    c.style.cssText = "visibility:visible!important;animation:none!important;position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483647;max-width:420px;margin:0 auto;padding:18px;border-radius:14px;background:#1C252E;color:#fff;font:16px/1.45 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)";
    // «!important»: en las páginas de los negocios, mientras cargan, todo lo demás está escondido (core/sitio.css)
    const t = document.createElement("b"), p = document.createElement("p"), b = document.createElement("button");
    t.textContent = "No pudimos cargar la página"; p.textContent = "Revisa tu conexión a internet y vuelve a intentar."; b.textContent = "Intentar de nuevo";
    p.style.cssText = "margin:4px 0 14px";
    b.type = "button"; b.style.cssText = "min-height:48px;width:100%;border:0;border-radius:10px;background:#FFB806;color:#1C252E;font:700 16px system-ui,sans-serif;cursor:pointer";
    b.onclick = () => { b.disabled = true; recargarFresca(); };
    c.append(t, p, b); document.body.append(c);
  }
  addEventListener("error", (e) => {
    const t = e && e.target;
    if (recargando || !t || t.tagName !== "SCRIPT" || !t.src || !t.src.startsWith(location.origin)) return;
    if (document.documentElement.dataset.plantilla) { recargarUnaVez(); return; }
    // medir.js lo cortan los bloqueadores de anuncios y no hace falta para usar la página
    if (!PARTE || faltaCodigo || document.readyState !== "loading" || /\/core\/medir\.js/.test(t.src) || recargarUnaVez(PARTE)) return;
    enviar("No bajó un archivo de la página, ni recargando", new URL(t.src).pathname);
    faltaCodigo = (window.EU = window.EU || {}).faltaCodigo = true;
    addEventListener("DOMContentLoaded", avisarQueNoBajo);
  }, true);
  addEventListener("error", (e) => {
    if (recargando || faltaCodigo) return;
    if (e && e.message && INCOMPLETA.test(e.message)) {
      if (recargarUnaVez("", true)) return;
      if (document.documentElement.dataset.plantilla) avisarQueNoBajo();
    }
    if (!e || !e.message) return; // una imagen o un archivo que no cargó: no es una falla del código
    if (e.filename && !e.filename.startsWith(location.origin)) return; // código de otros sitios (extensiones, anuncios)
    if (e.error && ajeno(e.error.stack)) return; // código que metió otra app
    enviar(e.message, (e.error && e.error.stack) || (e.filename || "") + ":" + (e.lineno || 0) + ":" + (e.colno || 0));
  });
  addEventListener("unhandledrejection", (e) => {
    const r = e && e.reason;
    if (r && r.status && r.status < 500) return; // respuestas normales del servidor (sesión vencida, datos inválidos…)
    if (r && ajeno(r.stack)) return;
    enviar(r && r.message ? r.message : String(r), r && r.stack);
  });
  (window.EU = window.EU || {}).reportarFalla = enviar;
  window.EU.recargarUnaVez = recargarUnaVez;
  window.EU.avisarQueNoBajo = avisarQueNoBajo;
})();
