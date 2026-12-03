/* Medición de la publicidad de Tiendo: Google Analytics 4 y píxel de Meta (Facebook/Instagram).
   Solo se carga en la portada y el registro; nunca en las páginas de los
   negocios ni en el panel. No hace nada mientras los códigos de EU_CONFIG estén vacíos.
   - EU_CONFIG.ga4: «G-XXXXXXX» (Google Analytics → Administrar → Flujos de datos → Web).
   - EU_CONFIG.metaPixel: el número del píxel (Meta → Administrador de eventos).
   Además recuerda de dónde llegó la persona (?origen=instagram o utm_source=…) por 30 días, para
   guardarlo en su cuenta cuando se registra (EU.medir.campana()).
   Eventos: EU.medir.evento("crear_pagina" | "registro" | "whatsapp" | "ver_demo", { plantilla }). */
(function () {
  "use strict";
  const EU = (window.EU = window.EU || {});
  const C = window.EU_CONFIG || {};
  const GA = /^G-[A-Z0-9]{4,20}$/.test(String(C.ga4 || "")) ? C.ga4 : "";
  const PIXEL = /^\d{6,20}$/.test(String(C.metaPixel || "")) ? String(C.metaPixel) : "";
  const CLAVE = "eu:campana", REF = "eu:ref";

  // De dónde llegó: el primer origen gana por 30 días
  try {
    const q = new URLSearchParams(location.search);
    const v = [q.get("origen"), q.get("utm_source") && [q.get("utm_source"), q.get("utm_campaign")].filter(Boolean).join(":"), q.get("fbclid") && "facebook-anuncio", q.get("gclid") && "google-anuncio"].find(Boolean);
    const antes = JSON.parse(localStorage.getItem(CLAVE) || "null");
    if (v && !(antes && Date.now() - antes.t < 30 * 86400000)) localStorage.setItem(CLAVE, JSON.stringify({ v: String(v).slice(0, 60), t: Date.now() }));
    // Quién lo invitó (?ref=usuario del negocio): gana un mes cuando este pague
    const r = String(q.get("ref") || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
    if (r.length >= 3) localStorage.setItem(REF, JSON.stringify({ v: r, t: Date.now() }));
  } catch (_) { /* sin almacenamiento */ }

  function cargar(src) { const s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }
  if (GA) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", GA, { anonymize_ip: true });
    cargar("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA));
  }
  if (PIXEL) {
    const f = (window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); });
    if (!window._fbq) window._fbq = f;
    f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
    cargar("https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", PIXEL);
    window.fbq("track", "PageView");
  }

  // Nombre del evento en Google → evento estándar de Meta
  const META = { crear_pagina: "Lead", registro: "CompleteRegistration", whatsapp: "Contact", ver_demo: "ViewContent" };
  EU.medir = {
    activo: !!(GA || PIXEL),
    evento(nombre, datos) {
      try {
        if (GA && window.gtag) window.gtag("event", nombre === "registro" ? "sign_up" : nombre, Object.assign({ transport_type: "beacon" }, datos || {}));
        if (PIXEL && window.fbq) { if (META[nombre]) window.fbq("track", META[nombre], datos || {}); else window.fbq("trackCustom", nombre, datos || {}); }
      } catch (_) { /* medir nunca debe estorbar */ }
    },
    referido() { try { const x = JSON.parse(localStorage.getItem(REF) || "null"); return x && x.v && Date.now() - x.t < 30 * 86400000 ? x.v : ""; } catch (_) { return ""; } },
    campana() { try { const x = JSON.parse(localStorage.getItem(CLAVE) || "null"); return x && x.v ? x.v : ""; } catch (_) { return ""; } },
  };

  // Clics que interesan en la portada: crear página, ver una demo y escribir por WhatsApp
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (/^\/registro\//.test(href)) EU.medir.evento("crear_pagina", { plantilla: (href.match(/plantilla=([a-z]+)/) || [])[1] || "" });
    else if (/wa\.me|api\.whatsapp\.com/.test(href)) EU.medir.evento("whatsapp");
    else if (/^\/t\/[a-z]+\//.test(href)) EU.medir.evento("ver_demo", { plantilla: href.split("/")[2] });
  }, true);
})();
