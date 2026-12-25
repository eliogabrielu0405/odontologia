/* Motor de las páginas de los clientes.
   Carga los datos del negocio, aplica el tema, las animaciones y los avisos,
   y entrega todo a la plantilla con EU.alListo(function (sitio) { ... }). */
(function () {
  "use strict";
  const C = window.EU_CONFIG;
  const K = window.EU_CATALOGOS;
  const EU = (window.EU = window.EU || {});
  // Si falta una parte del código común o quedó una copia vieja (sin las texturas, lo último que se le sumó),
  // la página baja todo de nuevo y se recarga sola una vez (core/fallas.js) en vez de quedarse en blanco.
  if (!C || !K || !K.texturas) {
    if (!(EU.recargarUnaVez && EU.recargarUnaVez("", true)) && EU.reportarFalla) {
      if (EU.avisarQueNoBajo) EU.avisarQueNoBajo(); // se lo dice al cliente, con «Intentar de nuevo»
      EU.reportarFalla("Código común incompleto", (!C ? "sin config " : "") + (!K ? "sin catalogos" : !K.texturas ? "catalogos viejo" : ""));
    }
    EU.alListo = () => {}; // la plantilla no arranca a medias ni anota otra falla
    return;
  }
  const BASE = C.supabaseUrl.replace(/\/+$/, "");
  const PLANTILLA = document.documentElement.dataset.plantilla;
  const P = (window.EU_PLANTILLAS || {})[PLANTILLA] || { defaults: K.contenidoBase };
  const params = new URLSearchParams(location.search);
  const enPanel = params.get("vista") === "borrador" && window.parent !== window;
  // En las demos, ?prueba=Nombre muestra la plantilla con el nombre del negocio de quien la mira
  // (lo usa "Mira tu negocio aquí" de la portada). Solo cambia el nombre, nunca una página real.
  const nombrePrueba = String(params.get("prueba") || "").replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  EU.reducido = reducido;
  EU.enPanel = enPanel;
  EU.plantilla = P;

  /* ---------- Seguridad: todo lo que escribe el cliente pasa por aquí ---------- */
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  EU.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ESC[c]);
  EU.url = (u) => {
    u = String(u || "").trim();
    if (!u) return "";
    if (/^\/(?!\/)/.test(u)) return u;
    try { const x = new URL(u); return x.protocol === "https:" || x.protocol === "http:" ? x.href : ""; } catch (_) { return ""; }
  };
  // Versión chica (400 px) de las fotos que suben los dueños: "foto-g.webp" viene con "foto-p.webp".
  // Las listas del menú usan la chica (se descarga 4 o 5 veces menos); las vistas grandes, la original.
  const RE_GRANDE = /-g\.(webp|jpe?g|png)$/i;
  EU.miniatura = (u) => { const x = EU.url(u); return RE_GRANDE.test(x) ? x.replace(RE_GRANDE, "-p.$1") : x; };
  // Si la chica no carga (no debería pasar), se pide la grande. Un logo que no carga del todo (su foto ya no
  // existe) se esconde: mejor el espacio vacío que una imagen rota arriba de la página.
  document.addEventListener("error", (e) => {
    const im = e.target;
    if (!im || im.tagName !== "IMG") return;
    if (im.dataset.euGrande || !/-p\.(webp|jpe?g|png)$/i.test(im.currentSrc || im.src)) {
      if (im.hasAttribute("data-eu-logo")) im.style.visibility = "hidden";
      return;
    }
    im.dataset.euGrande = "1";
    e.stopPropagation();
    im.removeAttribute("srcset");
    im.src = (im.currentSrc || im.src).replace(/-p\.(webp|jpe?g|png)$/i, "-g.$1");
  }, true);
  EU.color = (h) => K.color.valido(h) || "";
  EU.soloNumeros = (s) => String(s || "").replace(/\D+/g, "");

  /* ---------- País del negocio ----------
     Cada página trabaja con el país de su negocio (negocio.pais, core/catalogos.js): la moneda, el
     teléfono y la zona horaria. Las muestras usan el país de quien las mira: ?pais=, el que eligió en
     la portada o el de la zona horaria de su teléfono. Solo Venezuela usa bolívares y la tasa del BCV. */
  const zonaTel = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) { return ""; } })();
  const esPais = (id) => K.paises.some((p) => p.id === id);
  EU.paisVisitante = function () {
    const q = String(params.get("pais") || "").toUpperCase();
    if (esPais(q)) return q;
    try { const g = localStorage.getItem("eu:pais"); if (esPais(g)) return g; } catch (_) { /* sin almacenamiento */ }
    return K.paisPorZona(zonaTel) || "VE";
  };
  EU.pais = K.pais("VE");
  EU.zona = EU.pais.zona;
  // Día de la semana y minutos del día donde está el negocio (el horario es de su hora local)
  const SEMANA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  EU.ahora = function () {
    try {
      const x = {};
      new Intl.DateTimeFormat("en-US", { timeZone: EU.zona, hourCycle: "h23", weekday: "short", hour: "2-digit", minute: "2-digit" })
        .formatToParts(new Date()).forEach((p) => { x[p.type] = p.value; });
      const dia = SEMANA.indexOf(x.weekday);
      if (dia >= 0) return { dia, min: (Number(x.hour) % 24) * 60 + Number(x.minute) };
    } catch (_) { /* zona desconocida: la hora del teléfono */ }
    const d = new Date();
    return { dia: d.getDay(), min: d.getHours() * 60 + d.getMinutes() };
  };
  EU.hoyISO = () => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: EU.zona }).format(new Date()); } catch (_) { return new Date().toISOString().slice(0, 10); } };
  // El momento (milisegundos) de la hora «min» (minutos desde la medianoche) del día «AAAA-MM-DD» en la zona del
  // negocio. Las citas se arman con esto y no con la hora del teléfono: quien reserva desde otro país ve y aparta
  // la hora del negocio (las 9 am de Caracas son las 9 am de Caracas aunque el teléfono esté en Madrid).
  // Un solo formateador por zona: armarlo es lo lento y la agenda pide cientos de horas a la vez
  let fmtDesfase = null, zonaDesfase = null;
  const desfaseZona = (t) => {
    if (zonaDesfase !== EU.zona) {
      fmtDesfase = new Intl.DateTimeFormat("en-US", { timeZone: EU.zona, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
      zonaDesfase = EU.zona;
    }
    const x = {};
    fmtDesfase.formatToParts(new Date(t)).forEach((p) => { x[p.type] = p.value; });
    return Math.round((Date.UTC(+x.year, +x.month - 1, +x.day, +x.hour % 24, +x.minute) - Math.floor(t / 60000) * 60000) / 60000);
  };
  EU.instante = function (dia, min) {
    const [y, m, d] = String(dia).slice(0, 10).split("-").map(Number);
    const local = Date.UTC(y, m - 1, d, 0, Number(min) || 0);
    try {
      const t = local - desfaseZona(local) * 60000;
      return local - desfaseZona(t) * 60000; // otra vez, por si ese día cambia la hora (horario de verano)
    } catch (_) { return new Date(y, m - 1, d, 0, Number(min) || 0).getTime(); } // zona desconocida: la del teléfono
  };

  /* ---------- Dinero ---------- */
  const fmtBs = new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  // En la moneda del país del negocio: $8.50, $8.500 (pesos), 8,50 €. Se llama usd por costumbre.
  EU.usd = (n) => K.dinero(n, EU.pais);
  EU.dinero = EU.usd;
  // Con el código de la moneda, para el total del mensaje: «$8.50 USD», «$8.500 CLP», «8,50 €»
  EU.conMoneda = (n) => EU.usd(n) + (EU.pais.moneda === "EUR" ? "" : " " + EU.pais.moneda);
  // Sin centavos cuando el monto es entero: $8, $8.50, $8.500, 8 €
  EU.dineroCorto = (n) => K.dinero(n, EU.pais, true);
  // Un monto escrito por el dueño en un texto («8.500» en pesos es ocho mil quinientos)
  EU.leerDinero = (v) => K.leerDinero(v, EU.pais);
  EU.tasa = () => { if (!EU.pais.bcv) return 0; const t = EU.sitio && Number(EU.sitio.c.tasa && EU.sitio.c.tasa.valor); return t > 0 ? t : 0; };
  EU.bs = (n) => (EU.tasa() > 0 ? "Bs " + fmtBs.format((Number(n) || 0) * EU.tasa()) : "");
  EU.bsNumero = (n) => fmtBs.format((Number(n) || 0) * EU.tasa());
  EU.fmtBs = fmtBs;

  /* ---------- WhatsApp ---------- */
  EU.whatsapp = () => EU.soloNumeros(EU.sitio && EU.sitio.c.negocio.whatsapp);
  // Si el cliente vio la página en otro idioma, el mensaje (que queda en español) lo dice al final
  EU.wa = (texto) => {
    const i = EU.idiomaInfo;
    const nota = i && i.id !== "es" ? "\n\n🌐 El cliente vio la página en " + i.enEspanol + "." : "";
    if (EU.sellos) texto = EU.sellos.enMensaje(texto); // el pedido lleva el número de su tarjeta (core/sellos.js)
    return "https://wa.me/" + EU.whatsapp() + "?text=" + encodeURIComponent(texto + nota);
  };
  EU.telefonoVisible = () => {
    const n = EU.sitio.c.negocio;
    return n.telefono || K.telefonoVisible(EU.whatsapp());
  };

  /* ---------- Horario ---------- */
  const aMin = (h) => { const [a, b] = String(h).split(":").map(Number); return a * 60 + (b || 0); };
  EU.hora = (h) => {
    let [a, b] = String(h).split(":").map(Number);
    a = a % 24;
    const ap = a >= 12 ? "pm" : "am", hh = a % 12 || 12;
    return hh + (b ? ":" + String(b).padStart(2, "0") : "") + " " + ap;
  };
  // Abre y cierra a la misma hora (00:00 a 00:00, o hasta las 24:00): abierto todo el día
  const todoElDia = (v) => aMin(v[0]) % 1440 === aMin(v[1]) % 1440;
  EU.estado = function () {
    const c = EU.sitio.c;
    if (c.hoy.cerrado) return { abierto: false, texto: "Cerrado por hoy" };
    // Farmacia de turno: abierta toda la noche aunque el horario diga otra cosa (el dueño lo apaga al terminar)
    if (c.hoy.deTurno) return { abierto: true, texto: "De turno: abierto las 24 horas", turno: true };
    const H = c.negocio.horario || {};
    const dia = (d) => { const v = H[d] || H[String(d)]; return Array.isArray(v) && v.length === 2 && v[0] && v[1] ? v : null; };
    const ahora = EU.ahora(), d = ahora.dia, m = ahora.min;
    const ayer = dia((d + 6) % 7);
    if (ayer && aMin(ayer[1]) <= aMin(ayer[0]) && m < aMin(ayer[1])) return { abierto: true, texto: "Abierto hasta las " + EU.hora(ayer[1]) };
    const hoy = dia(d);
    if (hoy && todoElDia(hoy)) return { abierto: true, texto: "Abierto las 24 horas" };
    if (hoy) {
      const a = aMin(hoy[0]), z = aMin(hoy[1]);
      const abierto = z > a ? m >= a && m < z : m >= a || m < z;
      if (abierto) return { abierto: true, texto: "Abierto hasta las " + EU.hora(hoy[1]) };
      if (m < a) return { abierto: false, texto: "Cerrado, abre hoy a las " + EU.hora(hoy[0]) };
    }
    for (let i = 1; i <= 7; i++) {
      const n = dia((d + i) % 7);
      if (n) return { abierto: false, texto: "Cerrado, abre " + (i === 1 ? "mañana" : "el " + K.dias[(d + i) % 7].toLowerCase()) + " a las " + EU.hora(n[0]) };
    }
    return { abierto: false, texto: "Cerrado" };
  };

  /* ---------- Formas de pago ---------- */
  const conDatos = (m) => (m.datos || []).filter((d) => d && d[0] && String(d[1] || "").trim());
  EU.pagos = {
    // tipo: "delivery" usa los marcados para delivery; cualquier otro, los del local
    disponibles(tipo) { return (EU.sitio.c.pagos || []).filter((m) => m && m.nombre && (tipo === "delivery" || tipo === "encomienda" ? m.delivery !== false : m.local !== false)); },
    html(tipo, elegido, nombre = "eu-pago") {
      const lista = EU.pagos.disponibles(tipo);
      if (!lista.length) return "";
      return '<fieldset class="eu-pago"><legend>Forma de pago</legend><div class="eu-pago-opciones">' +
        lista.map((m) => `<label class="eu-pago-op"><input type="radio" name="${nombre}" value="${EU.esc(m.id)}"${m.id === elegido ? " checked" : ""}><span>${EU.esc(m.nombre)}</span></label>`).join("") +
        "</div></fieldset>";
    },
    // etiqueta: lo que se paga ahora si no es el total (la panadería cobra un «Abono» para apartar)
    detalle(id, total, etiqueta) {
      const m = (EU.sitio.c.pagos || []).find((x) => x.id === id);
      if (!m) return "";
      const filas = [];
      if (total > 0) {
        const k = etiqueta || "Monto";
        if (m.bs && EU.tasa() > 0) filas.push([k, EU.bs(total), EU.bsNumero(total)]);
        else filas.push([k, EU.usd(total) + (EU.tasa() > 0 && id === "efectivo" ? " · " + EU.bs(total) : ""), id === "efectivo" ? null : K.montoSimple(total, EU.pais)]);
      }
      conDatos(m).forEach((d) => filas.push([d[0], d[1], d[1]]));
      return `<div class="eu-pago-detalle"><b>${EU.esc(m.nombre)}</b>` +
        filas.map(([k, v, copiar]) => `<div class="eu-pago-fila"><span>${EU.esc(k)}</span><code>${EU.esc(v)}</code>${copiar != null ? `<button type="button" data-eu-copiar="${EU.esc(copiar)}">Copiar</button>` : ""}</div>`).join("") +
        (m.nota ? `<p>${EU.esc(m.nota)}</p>` : "") + "</div>";
    },
    lineas(id, total, etiqueta) {
      const m = (EU.sitio.c.pagos || []).find((x) => x.id === id);
      const out = [];
      if (m) out.push("Pago: " + m.nombre);
      if (EU.tasa() > 0 && total > 0) out.push((etiqueta || "Total en bolívares") + ": " + EU.bs(total) + " (tasa " + fmtBs.format(EU.tasa()) + ")");
      return out;
    },
  };
  /* ---------- Delivery: precio fijo o según la distancia ----------
     El dueño elige en su panel (pedidos.envio). Por distancia: marca dónde está su local y pone su
     tabla (hasta 10 km $1, hasta 20 km $2…). Quien compra comparte su ubicación (GPS o mapa) y se
     calcula la distancia en línea recta por 1,3, para acercarla a lo que se recorre por la calle.
     La ubicación queda solo en su teléfono. En los dos modos, si la comparte, el mensaje lleva el
     enlace de Google Maps para el repartidor. Las cuentas y el mapa están en core/mapa.js (EU.geo). */
  const POR_CALLE = 1.3;
  const fijoDelivery = () => Math.max(0, Number(EU.sitio.c.pedidos.delivery) || 0);
  const claveUbicacion = () => "eu:ubicacion:" + ((EU.sitio && EU.sitio.slug) || "demo-" + PLANTILLA);
  EU.envio = {
    conf() { return (EU.sitio && EU.sitio.c.pedidos && EU.sitio.c.pedidos.envio) || {}; },
    tramos() {
      return (EU.envio.conf().tramos || []).map((t) => ({ hasta: Number(t && t.hasta) || 0, precio: Math.max(0, Number(t && t.precio) || 0) }))
        .filter((t) => t.hasta > 0).sort((a, b) => a.hasta - b.hasta);
    },
    local() { const p = EU.envio.conf().local; return EU.geo && EU.geo.valido(p) ? EU.geo.punto(p.lat, p.lng) : null; },
    porDistancia() { return EU.envio.conf().modo === "distancia" && !!EU.envio.local() && EU.envio.tramos().length > 0; },
    ubicacion() {
      try { const p = JSON.parse(localStorage.getItem(claveUbicacion()) || "null"); return EU.geo && EU.geo.valido(p) ? EU.geo.punto(p.lat, p.lng) : null; }
      catch (_) { return null; }
    },
    ponerUbicacion(p) {
      try {
        if (p && EU.geo && EU.geo.valido(p)) localStorage.setItem(claveUbicacion(), JSON.stringify(EU.geo.punto(p.lat, p.lng)));
        else localStorage.removeItem(claveUbicacion());
      } catch (_) { /* sin almacenamiento */ }
    },
    km() {
      const u = EU.envio.ubicacion(), l = EU.envio.local();
      return u && l ? Math.round(EU.geo.distanciaKm(l, u) * POR_CALLE * 10) / 10 : null;
    },
    /* { distancia, km, precio, sinUbicacion, fuera, max } */
    estado() {
      if (!EU.envio.porDistancia()) return { distancia: false, km: null, precio: fijoDelivery() };
      const km = EU.envio.km();
      if (km == null) return { distancia: true, km: null, precio: 0, sinUbicacion: true };
      const ts = EU.envio.tramos(), t = ts.find((x) => km <= x.hasta);
      return t ? { distancia: true, km, precio: t.precio } : { distancia: true, km, precio: 0, fuera: true, max: ts[ts.length - 1].hasta };
    },
    tabla() { return EU.envio.tramos().map((t) => "hasta " + String(t.hasta).replace(".", ",") + " km " + EU.usd(t.precio)).join(", "); },
    // Texto fijo debajo de "Delivery" en cada plantilla
    nota() {
      if (EU.envio.porDistancia()) return "El delivery depende de la distancia: " + EU.envio.tabla() + ".";
      return fijoDelivery() ? "El delivery cuesta " + EU.usd(fijoDelivery()) + "." : String(EU.sitio.c.pedidos.notaDelivery || "");
    },
    /* Delivery gratis desde un monto (pedidos.gratisDesde; lo ofrecen las plantillas con P.deliveryGratis).
       Cuenta lo que suman los productos, antes de descuentos. Fuera de la zona de delivery no aplica:
       ese costo se confirma por WhatsApp. */
    gratisDesde() { return Math.max(0, Number(EU.sitio && EU.sitio.c.pedidos && EU.sitio.c.pedidos.gratisDesde) || 0); },
    esGratis(subtotal) { const g = EU.envio.gratisDesde(); return g > 0 && (Number(subtotal) || 0) >= g && !EU.envio.estado().fuera; },
    faltaParaGratis(subtotal) { const g = EU.envio.gratisDesde(); return g > 0 ? Math.max(0, Math.round((g - (Number(subtotal) || 0)) * 100) / 100) : 0; },
    // Líneas para el mensaje de WhatsApp
    lineas() {
      const u = EU.envio.ubicacion();
      if (!u) return [];
      const e = EU.envio.estado();
      const out = ["*Ubicación:* " + EU.geo.enlace(u) + (e.km != null ? " (a unos " + String(e.km).replace(".", ",") + " km)" : "")];
      if (e.fuera) out.push("_Fuera de la zona de delivery: el costo se confirma por WhatsApp._");
      return out;
    },
    /* Recuadro para quien compra, dentro de la parte de "Dirección". alCambiar: la plantilla vuelve
       a pintar su pedido (el costo del delivery cambió). */
    caja({ alCambiar } = {}) {
      const caja = document.createElement("div");
      caja.className = "eu-envio";
      if (!EU.geo) { caja.hidden = true; return caja; }
      let error = "", ocupado = false;
      const avisar = () => { pintar(); if (alCambiar) alCambiar(); };
      const boton = (texto, clase, fn) => { const b = document.createElement("button"); b.type = "button"; b.className = clase; b.textContent = texto; b.disabled = ocupado; b.addEventListener("click", fn); return b; };
      const gps = () => {
        ocupado = true; error = ""; pintar();
        EU.geo.miUbicacion().then((p) => { EU.envio.ponerUbicacion(p); }, (e) => { error = e.message; })
          .finally(() => { ocupado = false; avisar(); });
      };
      const mapa = () => {
        const l = EU.envio.local();
        EU.geo.elegir({ inicio: EU.envio.ubicacion() || l, titulo: "¿Dónde te llevamos el pedido?", ayuda: "Toca el mapa o arrastra el marcador hasta tu casa o el lugar de entrega." })
          .then((p) => { if (p) { EU.envio.ponerUbicacion(p); error = ""; avisar(); } });
      };
      function pintar() {
        const e = EU.envio.estado(), u = EU.envio.ubicacion();
        caja.replaceChildren();
        const p = document.createElement("p");
        p.className = "eu-envio-txt";
        p.setAttribute("role", "status");
        const acc = document.createElement("div");
        acc.className = "eu-envio-acc";
        if (!u) {
          p.textContent = ocupado ? "Buscando tu ubicación…"
            : e.distancia ? "El delivery depende de la distancia. Comparte tu ubicación para calcularlo."
            : "Opcional: comparte tu ubicación para que el repartidor llegue más fácil.";
          acc.append(boton("📍 Usar mi ubicación", "eu-envio-si", gps), boton("Marcarla en el mapa", "eu-envio-mapa", mapa));
        } else {
          const km = e.km != null ? String(e.km).replace(".", ",") : "";
          if (e.fuera) p.textContent = `📍 Estás a unos ${km} km, fuera de nuestra zona de delivery (hasta ${String(e.max).replace(".", ",")} km). Puedes enviar tu pedido y te confirmamos el costo por WhatsApp.`;
          else if (e.distancia) { p.textContent = `📍 Estás a unos ${km} km. Delivery: `; const b = document.createElement("b"); b.textContent = EU.usd(e.precio); p.append(b); }
          else p.textContent = "📍 Listo: le enviamos tu ubicación al repartidor.";
          acc.append(boton("Cambiarla en el mapa", "eu-envio-mapa", mapa), boton("Quitar", "eu-envio-quitar", () => { EU.envio.ponerUbicacion(null); avisar(); }));
        }
        caja.append(p, acc);
        if (error) { const er = document.createElement("p"); er.className = "eu-envio-error"; er.setAttribute("role", "alert"); er.textContent = error; caja.append(er); }
      }
      pintar();
      return caja;
    },
  };
  /* ---------- Envío por encomienda (MRW, Zoom, Tealca…) ----------
     Solo sale si el dueño lo prende en su panel (pedidos.encomienda.activa) y la plantilla lo
     tiene (P.encomienda). Es una forma de entrega más: quien compra elige la empresa y escribe
     los datos para el envío; todo va en el mensaje de WhatsApp y el negocio lo confirma por ahí.
     El costo del envío no se suma al total: se paga al retirar (cobro a destino) o se confirma por WhatsApp.
     Los datos quedan solo en el teléfono de quien compra, para no escribirlos otra vez. */
  const POR_DEFECTO_ENC = { VE: ["MRW", "Zoom", "Tealca", "Domesa"] };
  const claveEnc = () => "eu:encomienda:" + ((EU.sitio && EU.sitio.slug) || "demo-" + PLANTILLA);
  let cajaEnc = null;
  EU.encomienda = {
    conf() { const e = EU.sitio && EU.sitio.c.pedidos && EU.sitio.c.pedidos.encomienda; return e && typeof e === "object" ? e : {}; },
    activa() { return !!(P.encomienda && EU.encomienda.conf().activa === true); },
    empresas() {
      const propias = String(EU.encomienda.conf().empresas || "").split(/[,;\n]/).map((x) => x.trim().slice(0, 30)).filter(Boolean);
      return [...new Set(propias.length ? propias : POR_DEFECTO_ENC[EU.pais.id] || [])].slice(0, 8);
    },
    tipo() { return { id: "encomienda", nombre: "Envío por encomienda" }; },
    aDestino() { return EU.encomienda.conf().cobro !== "pedido"; },
    // Lo que sale en la cuenta en lugar del precio del envío
    costo() { return EU.encomienda.aDestino() ? "Cobro a destino" : "Se confirma por WhatsApp"; },
    nota() {
      const n = String(EU.encomienda.conf().nota || "").trim().slice(0, 160);
      return n || (EU.encomienda.aDestino() ? "Enviamos a todo el país. El envío lo pagas al retirar en la agencia." : "Enviamos a todo el país. Te confirmamos el costo del envío por WhatsApp.");
    },
    datos() { try { const d = JSON.parse(localStorage.getItem(claveEnc()) || "null"); return d && typeof d === "object" ? d : {}; } catch (_) { return {}; } },
    // Cuadro con los datos del envío. La plantilla lo pone después de la dirección y lo muestra solo con «encomienda»
    caja({ alCambiar } = {}) {
      const d = EU.encomienda.datos(), emp = EU.encomienda.empresas(), pais = EU.pais;
      const el = (tag, attrs = {}, texto) => { const x = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) x.setAttribute(k, v === true ? "" : v); if (texto != null) x.textContent = texto; return x; };
      const caja = el("div", { class: "eu-enc", id: "campo-enc", hidden: true });
      const guardar = () => { try { localStorage.setItem(claveEnc(), JSON.stringify(EU.encomienda.leer())); } catch (_) { /* sin almacenamiento */ } };
      const campo = (id, etiqueta, attrs, opcional) => {
        const c = el("div", { class: "campo" });
        const l = el("label", { for: id }, etiqueta);
        if (opcional) l.append(el("span", { class: "eu-enc-opc" }, " (opcional)"));
        const i = el("input", Object.assign({ id, type: "text", autocomplete: "off" }, attrs));
        i.value = String(d[id.replace("enc-", "")] || "").slice(0, 120);
        i.addEventListener("input", guardar);
        c.append(l, i);
        caja.append(c);
        return i;
      };
      if (emp.length) {
        const f = el("fieldset", { class: "eu-enc-empresas" });
        f.append(el("legend", {}, "¿Por cuál empresa te lo enviamos?"));
        const seg = el("div", { class: "seg", id: "enc-empresas" });
        emp.forEach((n, i) => {
          const r = el("input", { type: "radio", name: "enc-empresa", id: "enc-e" + i, value: n });
          if (d.empresa === n) r.checked = true;
          r.addEventListener("change", () => { guardar(); if (alCambiar) alCambiar(); });
          seg.append(r, el("label", { for: "enc-e" + i }, n));
        });
        f.append(seg);
        caja.append(f);
      } else campo("enc-empresa", "Empresa de envíos", { maxlength: 30, placeholder: "Ej: la que prefieras" });
      campo("enc-recibe", "Nombre de quien recibe", { maxlength: 60, placeholder: "Si no eres tú", autocomplete: "name" }, true);
      campo("enc-documento", (pais.documento || "Documento") + " de quien recibe", { maxlength: 20, placeholder: pais.docEjemplo ? "Ej: " + pais.docEjemplo : "", inputmode: pais.docNumerico ? "numeric" : null });
      campo("enc-telefono", "Teléfono de quien recibe", { type: "tel", maxlength: 20, placeholder: pais.ejemploTel ? "Ej: " + pais.ejemploTel : "", autocomplete: "tel" });
      campo("enc-destino", pais.id === "VE" ? "Estado y ciudad" : "Ciudad", { maxlength: 80, placeholder: pais.id === "VE" ? "Ej: Lara, Barquisimeto" : "" });
      campo("enc-agencia", "Agencia donde lo retiras", { maxlength: 120, placeholder: "Nombre o dirección de la agencia" });
      caja.append(el("p", { class: "ayuda eu-enc-nota" }, EU.encomienda.nota()));
      cajaEnc = caja;
      return caja;
    },
    leer() {
      const c = cajaEnc, v = (id) => { const x = c && c.querySelector("#" + id); return x ? String(x.value || "").replace(/\s+/g, " ").trim().slice(0, 120) : ""; };
      const r = c && c.querySelector('input[name="enc-empresa"]:checked');
      return { empresa: r ? r.value : v("enc-empresa"), recibe: v("enc-recibe"), documento: v("enc-documento"), telefono: v("enc-telefono"), destino: v("enc-destino"), agencia: v("enc-agencia") };
    },
    // [mensaje, campo] con lo primero que falta, o null
    falta() {
      const c = cajaEnc, d = EU.encomienda.leer();
      if (!c) return null;
      if (!d.empresa) return ["Elige la empresa de envíos.", c.querySelector('input[name="enc-empresa"], #enc-empresa')];
      if (!d.documento) return [EU.pais.id === "VE" ? "Escribe la cédula de quien recibe." : "Escribe el documento de quien recibe.", c.querySelector("#enc-documento")];
      if (d.telefono.replace(/\D/g, "").length < 7) return ["Escribe el teléfono de quien recibe.", c.querySelector("#enc-telefono")];
      if (!d.destino) return [EU.pais.id === "VE" ? "Escribe el estado y la ciudad." : "Escribe la ciudad.", c.querySelector("#enc-destino")];
      if (!d.agencia) return ["Escribe la agencia donde lo retiras.", c.querySelector("#enc-agencia")];
      return null;
    },
    // Líneas para el mensaje de WhatsApp
    lineas() {
      const d = EU.encomienda.leer();
      return [
        "*Envío por:* " + d.empresa,
        d.recibe ? "*Recibe:* " + d.recibe : null,
        "*" + (EU.pais.documento || "Documento") + ":* " + d.documento,
        "*Teléfono:* " + d.telefono,
        "*Destino:* " + d.destino,
        "*Agencia:* " + d.agencia,
        "*Costo del envío:* _" + (EU.encomienda.aDestino() ? "cobro a destino" : "por confirmar") + "_",
      ].filter(Boolean);
    },
  };
  // Con el subtotal de los productos, aplica el delivery gratis (si el negocio lo tiene)
  EU.costoDelivery = (subtotal) => (subtotal != null && EU.envio.esGratis(subtotal) ? 0 : EU.envio.estado().precio);

  /* ---------- Registro de pedidos para las estadísticas del panel del dueño ----------
     Cada plantilla lo llama justo antes de abrir WhatsApp. Solo guarda productos, total,
     tipo de entrega y forma de pago. Si falla, el pedido sigue su camino igual. */
  EU.registrarPedido = function ({ items = [], total = 0, tipo = "", pago = "", stock: usos = [] } = {}) {
    try {
      const s = EU.sitio;
      if (!s || s.demo || !s.id || enPanel) return;
      // Lo que descuenta del stock: la clave de cada producto y, aparte, lo que la plantilla mande en «stock»
      // (adicionales, ingredientes de un armado…)
      const stock = [];
      const sumarStock = (clave, cantidad) => {
        if (!clave || EU.stock.de(clave) == null) return;
        const n = Math.max(1, Math.round(Number(cantidad) || 1)), x = stock.find((y) => y.clave === clave);
        if (x) x.cantidad += n; else stock.push({ clave: String(clave).slice(0, 200), cantidad: n });
      };
      (items || []).forEach((it) => { if (it) sumarStock(it.clave, it.cantidad); });
      (usos || []).forEach((u) => { if (u) sumarStock(u.clave, u.cantidad); });
      const lista = (items || []).filter((it) => it && String(it.nombre || "").trim()).slice(0, 60).map((it) => ({
        nombre: String(it.nombre).trim().slice(0, 120),
        cantidad: Math.max(1, Math.round(Number(it.cantidad) || 1)),
        precio: Math.max(0, Math.round((Number(it.precio) || 0) * 100) / 100),
      }));
      if (!lista.length) return;
      const metodo = (s.c.pagos || []).find((m) => m && m.id === pago);
      const datos = {
        p_sitio: s.id, p_items: lista, p_total: Math.max(0, Math.round((Number(total) || 0) * 100) / 100),
        p_tipo: String(tipo || "").slice(0, 40) || null, p_pago: String((metodo && metodo.nombre) || pago || "").slice(0, 60) || null,
      };
      if (stock.length) datos.p_stock = stock.slice(0, 60);
      if (EU.tasa() > 0) datos.p_tasa = EU.tasa(); // para el cierre del día en bolívares
      if (EU.vendedores) Object.assign(datos, EU.vendedores.datos()); // quién trajo al cliente (core/vendedores.js)
      if (EU.sellos) Object.assign(datos, EU.sellos.datos()); // su sello por confirmar (core/sellos.js)
      // Si el cliente toca "enviar" dos veces con el mismo pedido, cuenta una sola vez
      const huella = JSON.stringify([lista, datos.p_total, datos.p_tipo].concat(datos.p_sellos ? [datos.p_sellos.tel] : []));
      try {
        const clave = "eu:pedido:" + s.id;
        const antes = JSON.parse(sessionStorage.getItem(clave) || "null");
        if (antes && antes.h === huella && Date.now() - antes.t < 10 * 60000) return;
        sessionStorage.setItem(clave, JSON.stringify({ h: huella, t: Date.now() }));
      } catch (_) { /* sin almacenamiento: se registra igual */ }
      fetch(BASE + "/rest/v1/rpc/eu_registrar_pedido", {
        method: "POST", keepalive: true,
        headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" },
        body: JSON.stringify(datos),
      }).catch(() => { /* sin conexión: no pasa nada */ });
      if (datos.p_sellos) EU.sellos.enviado();
      // Lo pedido ya no está disponible en esta página (si vuelve a pedir, no se pasa del stock)
      stock.forEach((x) => { if (STOCK.has(x.clave)) STOCK.set(x.clave, Math.max(0, STOCK.get(x.clave) - x.cantidad)); });
    } catch (_) { /* las estadísticas nunca deben estorbar un pedido */ }
  };

  /* ---------- Stock de productos ----------
     El dueño pone en su panel cuántas unidades tiene (tabla eu_stock, una fila por producto, o por
     talla o presentación) y cada pedido enviado las descuenta en la base de datos. Sin fila = sin
     límite. En 0 el producto (o la talla) sale agotado. Cada plantilla dice en P.stock qué listas
     llevan stock y, si las hay, sus variantes. La plantilla usa la clave «ruta|id|variante»:
     EU.stock.alcanza(clave, cantidadEnElCarrito, nombre) antes de sumar uno más, EU.stock.etiqueta(clave)
     para el «Quedan 3» y manda la clave con cada producto a EU.registrarPedido. */
  const STOCK = new Map();
  const DIARIO = new Set(); // las claves que vuelven solas cada día (el pan de hoy)
  const limpiaVar = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, 30);
  let avisoStockT;
  function avisoStock(texto) {
    let el = document.querySelector(".eu-aviso-stock");
    if (!el) { el = document.createElement("div"); el.className = "eu-aviso-stock"; el.setAttribute("role", "status"); document.body.append(el); }
    el.textContent = texto; el.hidden = false;
    clearTimeout(avisoStockT); avisoStockT = setTimeout(() => { el.hidden = true; }, 2600);
  }
  EU.stock = {
    clave(ruta, id, variante) { const v = limpiaVar(variante); return ruta + "|" + id + (v ? "|" + v : ""); },
    // Unidades que quedan; null = el dueño no lleva la cuenta de eso
    de(clave) { return STOCK.has(clave) ? STOCK.get(clave) : null; },
    // ¿Puede tener «cantidad» en total en su pedido? Si no, avisa cuántas quedan.
    alcanza(clave, cantidad, nombre) {
      const n = this.de(clave);
      if (n == null || cantidad <= n) return true;
      const q = nombre ? " de " + nombre : "";
      avisoStock(n <= 0 ? "Se acabó" + (nombre ? " " + nombre : "") : n === 1 ? "Solo queda 1" + q : "Solo quedan " + n + q);
      return false;
    },
    tope(clave, cantidad) { const n = this.de(clave); return n == null ? cantidad : Math.max(0, Math.min(cantidad, n)); },
    // ¿Vuelve sola cada día a su cantidad? (la panadería dice «Se acabó por hoy» en vez de «Agotado»)
    diario(clave) { return DIARIO.has(clave); },
    // Antes de enviar: ¿alcanza para todo el pedido? usos = [{ clave, cantidad, nombre }]
    revisar(usos) {
      const suma = new Map();
      (usos || []).forEach((u) => { if (!u || !u.clave) return; const x = suma.get(u.clave) || { cantidad: 0, nombre: u.nombre }; x.cantidad += Math.max(0, Number(u.cantidad) || 0); suma.set(u.clave, x); });
      for (const [clave, x] of suma) if (!this.alcanza(clave, x.cantidad, x.nombre)) return false;
      return true;
    },
    etiqueta(clave) {
      const n = this.de(clave);
      const cfg = (EU.sitio && EU.sitio.c.stock) || {};
      const umbral = cfg.aviso === "" || cfg.aviso == null || isNaN(Number(cfg.aviso)) ? 5 : Number(cfg.aviso);
      return n != null && n > 0 && n <= umbral ? (n === 1 ? "Queda 1" : "Quedan " + n) : "";
    },
    avisar: avisoStock,
  };
  // Cuántas hay hoy de una fila de eu_stock: lo que vuelve solo cada día («diario») arranca cada día con
  // esa cantidad aunque nadie haya pedido todavía, y lo vencido no se vende (cuenta como 0).
  EU.stockDeHoy = (f, hoy) => K.stockDeHoy(f, hoy || EU.hoyISO());
  // Pone el stock en el contenido: en 0 el producto queda agotado y la talla en «agotadas»
  function aplicarStock(c, filas) {
    STOCK.clear();
    DIARIO.clear();
    const hoy = EU.hoyISO();
    (Array.isArray(filas) ? filas : []).forEach((f) => {
      if (!f || !f.clave) return;
      STOCK.set(String(f.clave), EU.stockDeHoy(f, hoy));
      if (f.diario != null) DIARIO.add(String(f.clave));
    });
    if (!STOCK.size) return;
    (P.stock || []).forEach((def) => {
      const lista = String(def.ruta).split(".").reduce((o, k) => (o == null ? undefined : o[k]), c);
      if (!Array.isArray(lista)) return;
      lista.forEach((it) => {
        if (!it || it.id == null) return;
        const vars = def.variantes ? (def.variantes(it, c) || []).map((v) => limpiaVar(v && typeof v === "object" ? v.id : v)).filter(Boolean) : [];
        if (!vars.length) { if (EU.stock.de(EU.stock.clave(def.ruta, it.id)) === 0) it.agotado = true; return; }
        let cero = 0;
        vars.forEach((v) => {
          if (EU.stock.de(EU.stock.clave(def.ruta, it.id, v)) !== 0) return;
          cero++;
          if (Array.isArray(it.agotadas) && it.agotadas.indexOf(v) < 0) it.agotadas.push(v);
        });
        if (cero === vars.length) it.agotado = true;
      });
    });
  }

  /* ---------- Promociones y cupones ----------
     El dueño las pone en su panel (c.promos): un descuento para todos, sin código, y cupones con
     código. Al cliente se le aplica el que más le convenga (no se suman). Cada plantilla pide el
     descuento con EU.promos.calcular(subtotal), lo resta del total, lo muestra en el pedido y lo
     agrega al mensaje con EU.promos.lineas(subtotal). La casilla del cupón la arma EU.promos.caja. */
  const vigente = (x) => x && (!/^\d{4}-\d{2}-\d{2}$/.test(String(x.hasta || "")) || String(x.hasta) >= EU.hoyISO());
  const normCodigo = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  const redondo = (n) => Math.round(n * 100) / 100;
  const claveCupon = () => "eu:cupon:" + ((EU.sitio && EU.sitio.slug) || "demo-" + PLANTILLA);
  const cuponLeer = () => { try { return normCodigo(sessionStorage.getItem(claveCupon())); } catch (_) { return ""; } };
  const cuponPoner = (v) => { try { if (v) sessionStorage.setItem(claveCupon(), v); else sessionStorage.removeItem(claveCupon()); } catch (_) { /* nada */ } };
  EU.promos = {
    auto() {
      const a = ((EU.sitio && EU.sitio.c.promos) || {}).auto || {};
      return a.activa && Number(a.valor) > 0 && vigente(a) ? a : null;
    },
    cupones() {
      return (((EU.sitio && EU.sitio.c.promos) || {}).cupones || []).filter((x) => x && x.activo !== false && normCodigo(x.codigo) && Number(x.valor) > 0 && vigente(x));
    },
    hayCupones() { return EU.promos.cupones().length > 0; },
    buscar(codigo) { const k = normCodigo(codigo); return k ? EU.promos.cupones().find((x) => normCodigo(x.codigo) === k) || null : null; },
    cuanto(r) { return r.tipo === "monto" ? EU.usd(Number(r.valor)) : Math.min(100, Number(r.valor)) + "%"; },
    monto(r, subtotal) {
      const v = Math.max(0, Number(r.valor) || 0);
      return redondo(Math.min(subtotal, r.tipo === "monto" ? v : (subtotal * Math.min(v, 100)) / 100));
    },
    codigo() { return cuponLeer(); },
    /* { monto, texto } del descuento que toca con este subtotal (monto 0 si ninguno) */
    calcular(subtotal) {
      subtotal = Math.max(0, Number(subtotal) || 0);
      let mejor = { monto: 0, texto: "" };
      if (!subtotal) return mejor;
      const a = EU.promos.auto();
      if (a && subtotal >= (Number(a.minimo) || 0)) mejor = { monto: EU.promos.monto(a, subtotal), texto: "Descuento " + EU.promos.cuanto(a) };
      const c = EU.promos.buscar(cuponLeer());
      if (c && subtotal >= (Number(c.minimo) || 0)) {
        const m = EU.promos.monto(c, subtotal);
        if (m > mejor.monto) mejor = { monto: m, texto: "Cupón " + normCodigo(c.codigo) + " (" + EU.promos.cuanto(c) + ")", codigo: normCodigo(c.codigo) };
      }
      return mejor;
    },
    lineas(subtotal) {
      const d = EU.promos.calcular(subtotal);
      return d.monto > 0 ? [`*${d.texto}:* -${EU.usd(d.monto)}`] : [];
    },
    /* Texto para anunciar el descuento para todos (tira de arriba) */
    anuncio() {
      const a = EU.promos.auto();
      if (!a) return "";
      const min = Number(a.minimo) || 0;
      let t = EU.promos.cuanto(a) + " de descuento en tu pedido" + (min > 0 ? " desde " + EU.usd(min) : "");
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(a.hasta || ""))) t += ", hasta el " + new Date(a.hasta + "T12:00:00").toLocaleDateString((EU.idiomaInfo && EU.idiomaInfo.locale) || "es-VE", { day: "numeric", month: "long" });
      return t;
    },
    /* La casilla "¿Tienes un cupón?". subtotal: función que da el subtotal de ahora; alCambiar: la
       plantilla vuelve a pintar sus totales. Devuelve el elemento (vacío si el negocio no tiene
       cupones); la plantilla llama a caja.actualizar() cada vez que cambia su pedido. */
    caja({ subtotal, alCambiar } = {}) {
      const caja = document.createElement("div");
      caja.className = "eu-cupon";
      caja.actualizar = () => {};
      if (!EU.promos.hayCupones()) { caja.hidden = true; return caja; }
      const sub = () => Math.max(0, Number(typeof subtotal === "function" ? subtotal() : 0) || 0);
      let abierto = false, error = "";
      function pintar() {
        const cod = cuponLeer(), c = EU.promos.buscar(cod);
        caja.replaceChildren();
        if (c) {
          const min = Number(c.minimo) || 0, s = sub(), d = EU.promos.calcular(s);
          const p = document.createElement("p");
          p.className = "eu-cupon-ok";
          p.setAttribute("role", "status");
          const b = document.createElement("b");
          b.textContent = "Cupón " + normCodigo(c.codigo);
          p.append(b, " ", s < min ? `aplica en pedidos desde ${EU.usd(min)}. Te faltan ${EU.usd(min - s)}.`
            : d.codigo === normCodigo(c.codigo) ? `aplicado: -${EU.usd(d.monto)}`
            : "aplicado, pero el descuento para todos te conviene más y es el que se usa.");
          const quitar = document.createElement("button");
          quitar.type = "button"; quitar.className = "eu-cupon-quitar"; quitar.textContent = "Quitar";
          quitar.addEventListener("click", () => { cuponPoner(""); abierto = true; error = ""; pintar(); if (alCambiar) alCambiar(); });
          p.append(" ", quitar);
          caja.append(p);
          return;
        }
        if (cod) cuponPoner(""); // un cupón que ya no existe o venció
        if (!abierto) {
          const b = document.createElement("button");
          b.type = "button"; b.className = "eu-cupon-abrir"; b.textContent = "¿Tienes un cupón de descuento?";
          b.addEventListener("click", () => { abierto = true; pintar(); const i = caja.querySelector("input"); if (i) i.focus(); });
          caja.append(b);
          return;
        }
        const f = document.createElement("div");
        f.className = "eu-cupon-fila";
        const id = "eu-cupon-" + Math.random().toString(36).slice(2, 8);
        const lab = document.createElement("label");
        lab.htmlFor = id; lab.textContent = "Cupón de descuento";
        const inp = document.createElement("input");
        inp.id = id; inp.type = "text"; inp.maxLength = 24; inp.autocomplete = "off"; inp.autocapitalize = "characters"; inp.spellcheck = false;
        inp.placeholder = "Escribe el código"; inp.setAttribute("enterkeyhint", "done");
        const ok = document.createElement("button");
        ok.type = "button"; ok.textContent = "Aplicar";
        const aplicar = () => {
          const c2 = EU.promos.buscar(inp.value);
          if (!c2) { error = inp.value.trim() ? "Ese cupón no existe o ya venció." : "Escribe el código del cupón."; pintar(); const i = caja.querySelector("input"); if (i) { i.value = inp.value; i.focus(); } return; }
          cuponPoner(normCodigo(c2.codigo)); error = ""; pintar(); if (alCambiar) alCambiar();
        };
        ok.addEventListener("click", aplicar);
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); aplicar(); } });
        f.append(inp, ok);
        caja.append(lab, f);
        if (error) {
          const e = document.createElement("p");
          e.className = "eu-cupon-error"; e.setAttribute("role", "alert"); e.textContent = error;
          inp.setAttribute("aria-invalid", "true");
          caja.append(e);
        }
      }
      caja.actualizar = () => { if (cuponLeer()) pintar(); };
      pintar();
      return caja;
    },
  };

  /* ---------- Visitas ----------
     Cada teléfono cuenta una visita por página y por día (lo recuerda en el teléfono). No se envía
     nada de la persona. El teléfono donde el dueño tiene abierto su panel no cuenta, para que sus
     propias visitas no inflen el número. */
  function contarVisita(s) {
    try {
      if (!s || s.demo || !s.id || enPanel) return;
      if (localStorage.getItem("eu:panel")) return;
      const hoy = EU.hoyISO();
      const clave = "eu:visita:" + s.id;
      if (localStorage.getItem(clave) === hoy) return;
      localStorage.setItem(clave, hoy);
      fetch(BASE + "/rest/v1/rpc/eu_registrar_visita", {
        method: "POST", keepalive: true,
        headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" },
        body: JSON.stringify({ p_sitio: s.id }),
      }).catch(() => { /* sin conexión: no pasa nada */ });
    } catch (_) { /* las visitas nunca deben estorbar la página */ }
  }

  /* ---------- Quien compra: sus datos y su último pedido ----------
     Se guardan solo en el teléfono de quien compra (localStorage), uno por negocio. Nunca viajan a la
     base de datos. Así, la próxima vez su nombre y su dirección ya están escritos y le ofrecemos
     repetir lo que pidió. Cada plantilla decide cómo se guarda su carrito ("datos") y cómo se
     vuelve a armar (la función que le pasa a ofrecerRepetir). */
  const texto = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  const almacen = {
    leer(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento: no pasa nada */ } },
    quitar(k) { try { localStorage.removeItem(k); } catch (_) { /* nada */ } },
  };
  const claveCliente = () => "eu:cliente:" + ((EU.sitio && EU.sitio.slug) || "demo-" + PLANTILLA);
  EU.cliente = {
    datos() {
      const d = almacen.leer(claveCliente()) || {};
      return { nombre: texto(d.nombre, 80), direccion: texto(d.direccion, 240), tipo: texto(d.tipo, 30), pago: texto(d.pago, 60) };
    },
    ultimo() {
      const u = almacen.leer(claveCliente() + ":ultimo");
      return u && Array.isArray(u.resumen) && u.resumen.length && u.datos ? u : null;
    },
    /* Se llama al enviar el pedido. pedido = { resumen: [{ nombre, cantidad }], total, datos } */
    recordar({ nombre, direccion, tipo, pago, pedido } = {}) {
      if (enPanel) return;
      const antes = EU.cliente.datos();
      almacen.poner(claveCliente(), {
        nombre: texto(nombre, 80) || antes.nombre, direccion: texto(direccion, 240) || antes.direccion,
        tipo: texto(tipo, 30) || antes.tipo, pago: texto(pago, 60) || antes.pago,
      });
      if (pedido && Array.isArray(pedido.resumen) && pedido.resumen.length) {
        almacen.poner(claveCliente() + ":ultimo", {
          fecha: Date.now(),
          resumen: pedido.resumen.slice(0, 30).map((r) => ({ nombre: texto(r.nombre, 120), cantidad: Math.max(1, Math.round(Number(r.cantidad) || 1)) })),
          total: Math.max(0, Number(pedido.total) || 0),
          datos: pedido.datos,
        });
      }
    },
    olvidar() {
      almacen.quitar(claveCliente()); almacen.quitar(claveCliente() + ":ultimo"); EU.envio.ponerUbicacion(null);
      try { localStorage.removeItem(claveEnc()); } catch (_) { /* sin almacenamiento */ }
      if (cajaEnc) cajaEnc.querySelectorAll("input").forEach((i) => { if (i.type === "radio") i.checked = false; else i.value = ""; });
    },

    /* Escribe el nombre y la dirección guardados en los campos vacíos, y pone debajo del nombre
       un aviso con el botón para borrarlos (por si el teléfono es compartido). */
    rellenar(campos = {}) {
      if (enPanel) return;
      const d = EU.cliente.datos();
      let puso = false;
      [["nombre", campos.nombre], ["direccion", campos.direccion]].forEach(([k, el]) => {
        if (el && d[k] && !String(el.value || "").trim()) {
          el.value = d[k];
          el.dispatchEvent(new Event("input", { bubbles: true }));
          puso = true;
        }
      });
      if (!puso || !campos.nombre) return;
      const nota = document.createElement("p");
      nota.className = "eu-recordado";
      nota.innerHTML = 'Pusimos los datos de tu último pedido. <button type="button">Borrarlos</button>';
      nota.querySelector("button").addEventListener("click", () => {
        EU.cliente.olvidar();
        [campos.nombre, campos.direccion].forEach((el) => { if (el) { el.value = ""; el.dispatchEvent(new Event("input", { bubbles: true })); } });
        nota.textContent = "Listo, borramos tus datos de este teléfono.";
        setTimeout(() => nota.remove(), 3500);
        if (campos.nombre) campos.nombre.focus();
      });
      campos.nombre.insertAdjacentElement("afterend", nota);
    },

    /* Si hay un pedido anterior, muestra arriba "¿Lo mismo de la otra vez?" con el botón Repetir.
       restaurar(datos) vuelve a armar el carrito con lo que siga disponible y devuelve cuántos
       productos pudo agregar. La plantilla lo llama solo si su carrito está vacío. */
    ofrecerRepetir(restaurar) {
      if (enPanel || typeof restaurar !== "function") return;
      const u = EU.cliente.ultimo();
      if (!u) return;
      const lista = u.resumen.slice(0, 3).map((r) => (r.cantidad > 1 ? r.cantidad + " " : "") + r.nombre).join(", ") + (u.resumen.length > 3 ? " y " + (u.resumen.length - 3) + " más" : "");
      const tira = document.createElement("div");
      tira.className = "eu-tira eu-tira-repetir";
      tira.setAttribute("role", "region");
      tira.setAttribute("aria-label", "Tu último pedido");
      tira.innerHTML = '<span class="eu-repetir-txt"><b>¿Lo mismo de la otra vez?</b> <span></span></span>' +
        '<span class="eu-repetir-acc"><button type="button" class="eu-repetir-si">Repetir pedido</button><button type="button" class="eu-repetir-no" aria-label="No, gracias">×</button></span>';
      tira.querySelector(".eu-repetir-txt span").textContent = lista;
      tira.querySelector(".eu-repetir-no").addEventListener("click", () => tira.remove());
      tira.querySelector(".eu-repetir-si").addEventListener("click", () => {
        let n = 0;
        try { n = Number(restaurar(u.datos)) || 0; } catch (_) { n = 0; }
        tira.setAttribute("role", "status");
        tira.textContent = n > 0
          ? "Listo, agregamos tu último pedido" + (n < u.resumen.length ? " (lo que sigue disponible)" : "") + ". Revísalo y envíalo."
          : "Lo que pediste la otra vez ya no está disponible. Mira el menú de hoy.";
        setTimeout(() => tira.remove(), 5000);
      });
      let caja = document.querySelector(".eu-tiras");
      if (!caja) {
        caja = document.createElement("div");
        caja.className = "eu-tiras";
        const lugar = document.querySelector("[data-eu-avisos]");
        if (lugar) lugar.appendChild(caja); else document.body.prepend(caja);
      }
      caja.prepend(tira);
    },
  };

  /* ---------- Redes sociales ---------- */
  // Aceptan "@usuario", "usuario" o el enlace del perfil. Devuelve solo las que tienen algo.
  const NO_ES_USUARIO = ["channel", "c", "user", "profile.php", "pages", "groups", "share", "p", "reel", "watch", "people"];
  EU.redes = function () {
    const n = (EU.sitio && EU.sitio.c.negocio) || {};
    return (K.redes || []).map((r) => {
      const v = String(n[r.id] || "").trim();
      if (!v) return null;
      let href = "", usuario = "";
      if (/^(https?:\/\/|www\.)/i.test(v) || /^[\w-]+(\.[\w-]+)+\//.test(v)) {
        href = EU.url(/^https?:/i.test(v) ? v : "https://" + v);
        if (!href) return null;
        try {
          const seg = new URL(href).pathname.split("/").filter(Boolean)[0] || "";
          if (/^@?[\w.-]+$/.test(seg) && !NO_ES_USUARIO.includes(seg.toLowerCase())) usuario = seg.replace(/^@/, "");
        } catch (_) { /* enlace raro: se muestra sin usuario */ }
      } else {
        usuario = v.replace(/^@+/, "").replace(/\s+/g, "");
        if (!usuario) return null;
        href = r.base + encodeURIComponent(usuario);
      }
      return { id: r.id, nombre: r.nombre, corto: r.corto || r.nombre, href, usuario };
    }).filter(Boolean);
  };
  // Fila de botones de redes. Instagram muestra el @ porque es por donde más los buscan.
  EU.htmlRedes = function ({ titulo = "" } = {}) {
    let lista = EU.redes(), muestra = false;
    if (!lista.length && EU.sitio && EU.sitio.demo && !enPanel) {
      lista = [{ id: "instagram", corto: "Instagram", usuario: "tunegocio" }, { id: "tiktok", corto: "TikTok" }, { id: "facebook", corto: "Facebook" }];
      muestra = true;
    }
    if (!lista.length) return "";
    const boton = (r) => {
      const dentro = `<b>${EU.esc(r.corto)}</b>${r.id === "instagram" && r.usuario ? `<small>@${EU.esc(r.usuario)}</small>` : ""}`;
      return muestra
        ? `<span class="eu-red-pill">${dentro}</span>`
        : `<a class="eu-red-pill" href="${EU.esc(r.href)}" target="_blank" rel="noopener">${dentro}</a>`;
    };
    return (titulo ? `<span class="eu-redes-tit">${EU.esc(titulo)}</span>` : "") + lista.map(boton).join("");
  };
  EU.pintarRedes = function (raiz = document) {
    raiz.querySelectorAll("[data-eu-redes]").forEach((el) => {
      el.innerHTML = EU.htmlRedes({ titulo: el.getAttribute("data-eu-redes") || "" });
    });
  };

  /* ---------- Bloque "El local": horario, dirección, redes y pagos ---------- */
  EU.htmlInfo = function ({ titulo = "El local", redes: conRedes = true } = {}) {
    const c = EU.sitio.c, n = c.negocio, est = EU.estado();
    const hoy = EU.ahora().dia;
    const H = n.horario || {};
    const filasHorario = [1, 2, 3, 4, 5, 6, 0].map((d) => {
      const v = H[d] || H[String(d)];
      const txt = Array.isArray(v) && v[0] ? (todoElDia(v) ? "24 horas" : EU.hora(v[0]) + " a " + EU.hora(v[1])) : "Cerrado";
      return `<div class="${d === hoy ? "eu-hoy" : ""}"><span>${K.dias[d]}</span><span>${txt}</span></div>`;
    }).join("");
    const dir = [n.direccion, n.ciudad].filter(Boolean).join(", ");
    const mapa = EU.url(n.mapa) || (dir ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(dir) : "");
    const redes = !conRedes ? "" : EU.redes().map((r) =>
      `<a class="eu-red" href="${EU.esc(r.href)}" target="_blank" rel="noopener"><b>${EU.esc(r.nombre)}</b><span>${EU.esc(r.usuario ? "@" + r.usuario : "Ver perfil")}</span></a>`).join("");
    const pagos = (c.pagos || []).filter((m) => m && m.nombre).map((m) => `<span class="eu-chip">${EU.esc(m.nombre)}</span>`).join("");
    return `<section class="eu-info" aria-label="${EU.esc(titulo)}">
      <div class="eu-info-col"><h3>Horario</h3><p class="eu-estado ${est.abierto ? "abierto" : "cerrado"}">${EU.esc(est.texto)}</p><div class="eu-horario">${filasHorario}</div></div>
      ${dir ? `<div class="eu-info-col"><h3>Dónde estamos</h3><p>${EU.esc(dir)}</p>${n.referencia ? `<p class="eu-suave">${EU.esc(n.referencia)}</p>` : ""}${mapa ? `<a class="eu-boton-sec" href="${EU.esc(mapa)}" target="_blank" rel="noopener">Cómo llegar</a>` : ""}</div>` : ""}
      ${pagos ? `<div class="eu-info-col"><h3>Formas de pago</h3><div class="eu-chips">${pagos}</div>${EU.tasa() > 0 ? `<p class="eu-suave">Tasa del día: Bs ${fmtBs.format(EU.tasa())} por dólar</p>` : ""}</div>` : ""}
      ${redes || EU.whatsapp() ? `<div class="eu-info-col"><h3>Contacto</h3>${EU.whatsapp() ? `<a class="eu-red" href="${EU.esc(EU.wa("*Hola, " + EU.sitio.nombre + "* 👋 Vi tu página y tengo una pregunta:"))}" target="_blank" rel="noopener"><b>WhatsApp</b><span>${EU.esc(EU.telefonoVisible())}</span></a>` : ""}${redes}</div>` : ""}
    </section>`;
  };

  /* ---------- Datos del negocio ---------- */
  function identificar(soloDireccion) {
    const n = soloDireccion ? "" : (params.get("n") || params.get("negocio") || "").trim().toLowerCase();
    if (n) return { slug: n };
    const host = location.hostname.toLowerCase();
    /* Las direcciones gratis de Cloudflare, Vercel y Netlify son de la plataforma, no de un cliente. */
    if (!host || host === "localhost" || host === "127.0.0.1" || /\.((workers|pages)\.dev|vercel\.app|netlify\.app)$/.test(host)) return null;
    if (C.dominioBase) {
      if (host === C.dominioBase || host === "www." + C.dominioBase) return null;
      if (host.endsWith("." + C.dominioBase)) {
        const sub = host.slice(0, -(C.dominioBase.length + 1));
        return sub && !sub.includes(".") && !["www", "app", "panel", "admin"].includes(sub) ? { slug: sub } : null;
      }
    }
    return { dominio: host.replace(/^www\./, "") };
  }
  EU.identificar = identificar;

  /* En la dirección del negocio (alele.tiendo.store o su dominio propio) la barra muestra solo eso:
     la página llega a /t/plantilla/?n=alele y aquí se deja en «/», sin el nombre de la plantilla ni ?n=.
     Los archivos de las plantillas van con rutas completas (/core/…, /t/…), así que nada se rompe. */
  (function limpiarDireccion() {
    if (!/^\/t\//.test(location.pathname) || !history.replaceState) return;
    const q = new URLSearchParams(location.search);
    const n = (q.get("n") || q.get("negocio") || "").trim().toLowerCase();
    q.delete("n"); q.delete("negocio");
    const id = identificar(true);
    if (!id || (id.slug && n && n !== id.slug)) return;
    // Para Google: la dirección buena de esta página es la del negocio, no /t/plantilla/?n=
    let can = document.querySelector('link[rel="canonical"]');
    if (!can) { can = document.createElement("link"); can.rel = "canonical"; document.head.appendChild(can); }
    can.href = location.origin + "/";
    const resto = q.toString();
    try { history.replaceState(history.state, "", "/" + (resto ? "?" + resto : "") + location.hash); } catch (_) { /* se queda como está */ }
  })();

  function pedirBorrador() {
    return new Promise((ok) => {
      const t = setTimeout(() => { removeEventListener("message", f); ok(null); }, 6000);
      function f(e) {
        if (e.origin !== location.origin || !e.data || e.data.tipo !== "eu:borrador") return;
        removeEventListener("message", f);
        clearTimeout(t);
        ok(e.data.sitio || null);
      }
      addEventListener("message", f);
      parent.postMessage({ tipo: "eu:pedir-borrador" }, location.origin);
    });
  }

  async function cargar() {
    if (enPanel) {
      const b = await pedirBorrador();
      if (b) return b;
    }
    const id = identificar();
    if (!id) return { demo: true };
    const clave = "eu:sitio:" + (id.slug || id.dominio);
    try {
      const g = JSON.parse(sessionStorage.getItem(clave));
      sessionStorage.removeItem(clave);
      if (g && Date.now() - g.t < 15000 && g.sitio && "con_marca" in g.sitio) return g.sitio;
    } catch (_) { /* sin almacenamiento */ }
    const filtro = id.slug ? "slug=eq." + encodeURIComponent(id.slug) : "dominio=eq." + encodeURIComponent(id.dominio);
    const pedir = (conStock) => fetch(BASE + "/rest/v1/eu_sitios?select=id,slug,nombre,plantilla,contenido,actualizado" + (conStock ? ",con_marca,eu_stock(clave,cantidad,diario,dia,vence)" : "") + "&estado=eq.activo&limit=1&" + filtro, {
      headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey },
      cache: "no-store",
    });
    let res = await pedir(true);
    if (!res.ok && res.status >= 400 && res.status < 500) res = await pedir(false);
    if (!res.ok) throw new Error("http " + res.status);
    const filas = await res.json();
    return filas[0] || null;
  }

  /* ---------- Pantallas de "no disponible" ---------- */
  function pantalla(tipo) {
    document.documentElement.classList.add("eu-sin-pagina");
    const txt = {
      "no-disponible": ["Esta página no está disponible", "Si eres el dueño del negocio, escríbele a Tiendo."],
      "sin-red": ["No pudimos cargar la página", "Revisa tu conexión a internet y vuelve a intentar."],
    }[tipo];
    document.body.innerHTML = `<main class="eu-pantalla"><h1>${txt[0]}</h1><p>${txt[1]}</p>${tipo === "sin-red" ? '<button type="button" onclick="location.reload()">Intentar de nuevo</button>' : ""}</main>`;
    document.title = txt[0];
  }

  /* ---------- Tema ---------- */
  EU.aplicarTema = function (tema) {
    const raiz = document.documentElement;
    (EU._varsTema || []).forEach((v) => raiz.style.removeProperty(v));
    EU._varsTema = [];
    const poner = (vars) => { for (const [k, v] of Object.entries(vars || {})) { if (!v) continue; raiz.style.setProperty(k, v); EU._varsTema.push(k); } };
    const temas = P.temas || [];
    const preset = temas.find((t) => t.id === tema.preset) || temas[0];
    let modo = tema.modo || (preset && preset.modo) || "";
    if (preset && preset !== temas[0]) poner(preset.vars);
    const col = tema.colores || {};
    const limpios = { principal: EU.color(col.principal), acento: EU.color(col.acento), fondo: EU.color(col.fondo) };
    if ((limpios.principal || limpios.acento || limpios.fondo) && P.colorear) {
      poner(P.colorear(limpios, K.color));
      if (limpios.fondo) modo = K.color.luz(limpios.fondo) > 0.35 ? "light" : "dark";
    }
    if (modo === "claro") modo = "light";
    if (modo === "oscuro") modo = "dark";
    if (modo === "light" || modo === "dark") raiz.dataset.theme = modo; else delete raiz.dataset.theme;
    const f = K.fuentes.find((x) => x.id === tema.fuente && x.css);
    if (f && P.varFuente) {
      if (!document.getElementById("eu-fuente-" + f.id)) {
        const l = document.createElement("link");
        l.rel = "stylesheet"; l.id = "eu-fuente-" + f.id;
        l.href = "https://fonts.googleapis.com/css2?family=" + f.css + "&display=swap";
        document.head.appendChild(l);
      }
      [].concat(P.varFuente).forEach((v) => { raiz.style.setProperty(v, f.familia); EU._varsTema.push(v); });
    }
    // Forma de los botones: cada plantilla dice cuáles son sus botones de texto (P.botones, selectores CSS)
    const radio = K.formasBoton.find((x) => x.id === tema.botones && x.radio);
    let estilo = document.getElementById("eu-botones");
    if (radio && P.botones) {
      if (!estilo) { estilo = document.createElement("style"); estilo.id = "eu-botones"; document.head.appendChild(estilo); }
      estilo.textContent = `:is(${P.botones},.eu-boton-sec){border-radius:${radio.radio}!important}`;
      raiz.dataset.euBotones = radio.id;
    } else {
      if (estilo) estilo.remove();
      delete raiz.dataset.euBotones;
    }
    // Cómo se ve el menú: lista, cuadrícula de fotos grandes o tarjetas (solo las que la plantilla tiene)
    const vista = (P.vistas || []).includes(tema.vista) ? tema.vista : "";
    if (vista) raiz.dataset.euVista = vista; else delete raiz.dataset.euVista;
    // En «Tarjetas» la foto ocupa todo el ancho: la copia chica (400 px) se ve borrosa, se usa la original
    if (vista === "tarjetas") fotosGrandes();
    else if (EU._obsFotos) { EU._obsFotos.disconnect(); EU._obsFotos = null; }
    // Textura de fondo: una capa fija detrás de todo el contenido (las fotos y tarjetas la tapan)
    textura((K.texturas || []).find((x) => x.id === tema.textura && (x.img || x.plano)));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && limpios.principal) meta.content = limpios.principal;
  };

  // Nombres largos: donde sale el nombre del negocio, la letra se achica sola hasta que quepa.
  // En una línea (barras de arriba, con «…»): hasta 72 % para que se lea entero. En varias líneas:
  // hasta 3 líneas y sin palabras que se salgan del recuadro, sin bajar del 55 % ni de 16 px.
  EU.ajustarNombres = function () {
    const s = EU.sitio;
    const nombres = [s && s.nombre, s && s.c && s.c.negocio && s.c.negocio.nombre].map((x) => String(x || "").trim()).filter(Boolean);
    if (!nombres.length) return;
    const lista = [];
    for (const el of document.body.querySelectorAll("h1, h2, b, strong, p, span, div, a")) {
      if (el.dataset.euNombreFijo != null) continue;
      if (el.children.length || !nombres.includes(el.textContent.trim())) continue;
      for (const k of ["font-size", "max-width", "white-space", "display", "-webkit-line-clamp", "-webkit-box-orient", "line-height", "overflow-wrap"]) el.style.removeProperty(k);
      if (el.getClientRects().length) lista.push(el);
    }
    for (const el of lista) {
      const cs = getComputedStyle(el);
      const base = parseFloat(cs.fontSize) || 16;
      const sale = () => el.scrollWidth > el.clientWidth + 1;
      if (/nowrap|pre/.test(cs.whiteSpace)) {
        // Una línea: se achica justo lo que haga falta; si ni así cabe, pasa a dos líneas
        if (!sale()) continue;
        const min = Math.max(13, base * 0.72);
        const justo = Math.floor(base * (el.clientWidth / el.scrollWidth) * 10) / 10;
        if (justo >= min) { el.style.fontSize = justo + "px"; if (!sale()) continue; }
        el.style.fontSize = Math.max(13, base * 0.82).toFixed(1) + "px";
        Object.assign(el.style, { whiteSpace: "normal", display: "-webkit-box", webkitLineClamp: "2", webkitBoxOrient: "vertical", lineHeight: "1.15" });
        continue;
      }
      // Varias líneas: un tope en «ch» encoge el recuadro junto con la letra, así que se suelta primero
      const lineas = (fs) => { const lh = parseFloat(getComputedStyle(el).lineHeight); return el.getBoundingClientRect().height / (lh > 0 ? lh : fs * 1.2); };
      const mal = (fs) => sale() || lineas(fs) > 3.4;
      if (!mal(base)) continue;
      if (/ch$/.test(el.style.maxWidth || "") || /\d/.test(cs.maxWidth)) el.style.maxWidth = "none";
      const min = Math.max(16, base * 0.55);
      let fs = base;
      while (fs > min && mal(fs)) { fs = Math.max(min, fs * 0.93); el.style.fontSize = fs.toFixed(1) + "px"; }
      if (sale()) el.style.overflowWrap = "anywhere";
    }
  };
  let ajusteNombres = 0;
  const reajustarNombres = () => { clearTimeout(ajusteNombres); ajusteNombres = setTimeout(() => { try { EU.ajustarNombres(); } catch (_) { /* nada */ } }, 120); };
  addEventListener("resize", reajustarNombres);

  // «Secciones de la página»: el dueño cambia el orden de las secciones de su plantilla (P.bloques)
  // o esconde las que no usa. Cada sección movible ocupa uno de los «puestos» originales de las
  // movibles, así lo que no se puede mover (buscador, resultados) queda donde estaba.
  // La primera vez se busca con su selector y se marca, porque al moverlas «main > .blk» ya no es la misma
  EU.bloques = () => (P.bloques || []).map((b) => {
    const el = document.querySelector('[data-eu-bloque="' + b.id + '"]') || document.querySelector(b.sel || "#" + b.id);
    if (el) el.dataset.euBloque = b.id;
    return { ...b, el };
  }).filter((b) => b.el);
  function ordenarBloques(c) {
    const conf = (c && c.bloques) || {};
    const orden = Array.isArray(conf.orden) ? conf.orden : [];
    const ocultas = Array.isArray(conf.ocultas) ? conf.ocultas : [];
    const lista = EU.bloques();
    if (!lista.length) return;
    lista.forEach((b, i) => { b.i = i; });
    // Ocultar (las fijas nunca) y quitar del menú los enlaces que llevan a una sección oculta
    lista.forEach((b) => {
      const oculta = !b.fija && ocultas.includes(b.id);
      b.el.classList.toggle("eu-bloque-oculto", oculta);
      if (b.el.id) document.querySelectorAll('a[href="#' + b.el.id + '"]').forEach((a) => a.classList.toggle("eu-bloque-oculto", oculta));
    });
    if (!orden.length) return;
    const pos = (b) => { const k = orden.indexOf(b.id); return k < 0 ? orden.length + b.i : k; };
    // Se ordena por padre: solo se intercambian secciones hermanas
    const padres = new Map();
    lista.forEach((b) => { const p = b.el.parentNode; if (!padres.has(p)) padres.set(p, []); padres.get(p).push(b); });
    padres.forEach((grupo) => {
      if (grupo.length < 2) return;
      const deseado = grupo.slice().sort((a, b) => pos(a) - pos(b) || a.i - b.i);
      if (deseado.every((b, i) => b === grupo[i])) return;
      const marcas = grupo.map((b) => { const m = document.createComment(""); b.el.before(m); return m; });
      marcas.forEach((m, i) => m.replaceWith(deseado[i].el));
    });
  }

  function textura(t) {
    const raiz = document.documentElement;
    let capa = document.getElementById("eu-textura");
    const cuerpo = document.body;
    if (cuerpo && cuerpo.dataset.euFondoLibre) { cuerpo.style.removeProperty("background-color"); delete cuerpo.dataset.euFondoLibre; }
    if (!t || !cuerpo) {
      if (capa) capa.remove();
      delete raiz.dataset.euTextura;
      return;
    }
    // «Sin dibujo»: sin capa; el CSS de data-eu-textura quita el dibujo que trae la plantilla (puntos, manchas)
    if (!t.img) {
      if (capa) capa.remove();
      raiz.dataset.euTextura = t.id;
      return;
    }
    if (!capa) {
      capa = document.createElement("div");
      capa.id = "eu-textura"; capa.setAttribute("aria-hidden", "true");
      capa.style.cssText = "position:fixed;inset:0;z-index:-1;pointer-events:none;background-repeat:repeat";
      document.body.prepend(capa);
    }
    raiz.dataset.euTextura = t.id;
    capa.style.backgroundImage = 'url("' + t.img + '")';
    capa.style.backgroundSize = t.tam;
    // En fondo oscuro la textura aclara (screen); en claro oscurece (multiply)
    const tono = () => {
      // Si la página y el cuerpo tienen el mismo fondo, el del cuerpo taparía la capa: se deja ver el de la página
      if (cuerpo.dataset.euFondoLibre) { cuerpo.style.removeProperty("background-color"); delete cuerpo.dataset.euFondoLibre; }
      const bc = getComputedStyle(cuerpo).backgroundColor, hc = getComputedStyle(raiz).backgroundColor;
      if (bc === hc && !/rgba\(.*,\s*0\)|transparent/.test(hc)) { cuerpo.style.setProperty("background-color", "transparent", "important"); cuerpo.dataset.euFondoLibre = "1"; }
      const fondo = (el) => { const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g); return m && (m[3] === undefined || +m[3] > 0) ? m : null; };
      const c = fondo(document.body) || fondo(raiz) || ["255", "255", "255"];
      const oscuro = (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 < 0.4;
      capa.style.mixBlendMode = oscuro ? "screen" : "multiply";
      capa.style.filter = oscuro ? "invert(1)" : "";
      capa.style.opacity = String(oscuro ? t.oscuro : t.claro);
    };
    tono();
    if (!EU._tonoTextura && window.matchMedia) {
      EU._tonoTextura = true;
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { const c = EU.sitio && EU.sitio.c; if (c) EU.aplicarTema(c.tema || {}); });
    }
  }

  function fotosGrandes() {
    const CHICA = /-p\.(webp|jpe?g|png)$/i;
    const cambiar = () => document.querySelectorAll("[data-eu-producto] img").forEach((im) => {
      const s = im.getAttribute("src") || "";
      if (CHICA.test(s)) im.src = s.replace(CHICA, "-g.$1");
    });
    cambiar();
    // Las listas se vuelven a pintar al filtrar o buscar: se revisan las fotos nuevas una vez por cuadro
    if (!EU._obsFotos && document.body && "MutationObserver" in window) {
      let pendiente = false;
      EU._obsFotos = new MutationObserver(() => {
        if (pendiente) return;
        pendiente = true;
        requestAnimationFrame(() => { pendiente = false; cambiar(); });
      });
      EU._obsFotos.observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ---------- Fotos de portada que pasan solas (Apariencia → Fotos de portada) ----------
     Un recuadro con hasta 6 fotos del dueño debajo de la portada de la plantilla, o donde la plantilla
     diga con P.vitrina = { antes: "selector" } o { despues: "selector" }; P.vitrina = false lo apaga
     (las plantillas que ya tienen su propio banner de fotos). Pasan solas, se deslizan con el dedo,
     se pueden pausar, y no gastan nada mientras no se ven. Con «reducir movimiento» empiezan quietas. */
  function vitrina(c) {
    const conf = P.vitrina;
    if (conf === false) return;
    const v = c.vitrina || {};
    const fotos = (Array.isArray(v.fotos) ? v.fotos : []).map((u) => EU.url(u)).filter(Boolean).slice(0, 6);
    if (!fotos.length) return;
    const ref = document.querySelector((conf && (conf.antes || conf.despues)) || "[data-eu-portada]");
    if (!ref || !ref.parentNode) return;
    const el = (tag, cls, attrs) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
      return e;
    };
    const caja = el("section", "eu-vitrina", { "aria-label": "Fotos del negocio" });
    const marco = el("div", "eu-vitrina-marco");
    const imgs = fotos.map((u, i) => {
      const im = el("img", "eu-vitrina-foto" + (i ? "" : " activa"), { alt: "", decoding: "async", draggable: "false" });
      if (i) im.dataset.src = u; else im.src = u; // las demás se piden justo antes de salir
      im.addEventListener("error", () => im.classList.add("falla"));
      marco.appendChild(im);
      return im;
    });
    caja.appendChild(marco);
    ref.parentNode.insertBefore(caja, conf && conf.antes ? ref : ref.nextSibling);
    if (fotos.length < 2) return;

    const ctl = el("div", "eu-vitrina-ctl");
    const puntos = el("div", "eu-vitrina-puntos");
    const pausa = el("button", "eu-vitrina-pausa", { type: "button" });
    const bots = fotos.map((_, i) => {
      const b = el("button", "", { type: "button", "aria-label": "Foto " + (i + 1) + " de " + fotos.length });
      b.appendChild(el("i"));
      b.addEventListener("click", () => { ir(i); programar(); });
      puntos.appendChild(b);
      return b;
    });
    ctl.append(puntos, pausa);
    caja.appendChild(ctl);

    const ms = { lenta: 7000, rapida: 3500 }[v.velocidad] || 5000;
    let actual = 0, timer = 0, pausado = reducido, visible = true, encima = false;
    const cargar = (i) => { const im = imgs[i]; if (im && im.dataset.src) { im.src = im.dataset.src; delete im.dataset.src; } };
    function ir(i) {
      i = (i + fotos.length) % fotos.length;
      if (i === actual) return;
      cargar(i); cargar((i + 1) % fotos.length);
      imgs[actual].classList.remove("activa"); imgs[i].classList.add("activa");
      bots[actual].removeAttribute("aria-current"); bots[i].setAttribute("aria-current", "true");
      actual = i;
    }
    function programar() {
      clearTimeout(timer);
      if (!pausado && visible && !encima && !document.hidden) timer = setTimeout(() => { ir(actual + 1); programar(); }, ms);
    }
    function pintarPausa() {
      pausa.setAttribute("aria-label", pausado ? "Seguir pasando las fotos" : "Pausar las fotos");
      pausa.classList.toggle("en-pausa", pausado);
    }
    pausa.addEventListener("click", () => { pausado = !pausado; pintarPausa(); programar(); });
    // Deslizar con el dedo (o el ratón); el desplazamiento vertical de la página sigue igual
    let x0 = null;
    marco.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
    marco.addEventListener("pointerup", (e) => {
      if (x0 == null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) { ir(actual + (dx < 0 ? 1 : -1)); programar(); }
    });
    marco.addEventListener("pointercancel", () => { x0 = null; });
    caja.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      ir(actual + (e.key === "ArrowRight" ? 1 : -1));
      bots[actual].focus();
      programar();
    });
    // En la computadora, con el ratón encima se queda quieta
    caja.addEventListener("mouseenter", () => { encima = true; programar(); });
    caja.addEventListener("mouseleave", () => { encima = false; programar(); });
    document.addEventListener("visibilitychange", programar);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((ents) => { visible = ents[ents.length - 1].isIntersecting; programar(); }, { threshold: 0.25 }).observe(caja);
    }
    bots[0].setAttribute("aria-current", "true");
    cargar(1);
    pintarPausa();
    programar();
  }

  /* ---------- Avisos de arriba: cerrado, aviso del día y promoción ---------- */
  function tiras(c) {
    const lugar = document.querySelector("[data-eu-avisos]");
    const caja = document.createElement("div");
    caja.className = "eu-tiras";
    const est = EU.estado();
    let html = "";
    if (EU.sitio.demo && !enPanel) {
      html += EU.sitio.prueba
        ? `<div class="eu-tira eu-tira-demo">Así se vería la página de ${EU.esc(EU.sitio.nombre)}. <a href="/registro/?plantilla=${encodeURIComponent(PLANTILLA)}&amp;nombre=${encodeURIComponent(EU.sitio.nombre)}" target="_top">Créala gratis con tu menú</a></div>`
        : `<div class="eu-tira eu-tira-demo">Esta es una página de muestra de ${EU.esc(C.marca || "Tiendo")}. <a href="/registro/?plantilla=${encodeURIComponent(PLANTILLA)}">Pruébala gratis con tu negocio</a></div>`;
    }
    if (!est.abierto) html += `<div class="eu-tira eu-tira-cerrado" role="status"><b>${EU.esc(est.texto)}.</b> ${EU.esc((P.textosPanel && P.textosPanel.avisoCerrado) || "Puedes dejar tu pedido y te respondemos apenas abramos.")}</div>`;
    if (c.hoy.aviso) html += `<div class="eu-tira eu-tira-aviso" role="status">${EU.esc(c.hoy.aviso)}</div>`;
    const temp = K.temporada.find((t) => t.id === c.animaciones.temporada);
    const textoBanner = c.banner.texto || EU.promos.anuncio() || (temp && temp.saludo) || "";
    if (textoBanner) {
      const estilo = ["fijo", "desliza", "parpadea"].includes(c.banner.estilo) ? c.banner.estilo : "fijo";
      const t = EU.esc(textoBanner);
      html += estilo === "desliza" && !reducido
        ? `<div class="eu-tira eu-tira-promo eu-desliza" aria-label="${t}"><div class="eu-desliza-pista" aria-hidden="true">${("<span>" + t + "</span>").repeat(6)}</div></div>`
        : `<div class="eu-tira eu-tira-promo eu-${estilo}">${t}</div>`;
    }
    const idiomas = selectorIdiomas(c);
    if (!html && !idiomas) return;
    caja.innerHTML = html;
    if (idiomas) caja.prepend(idiomas);
    if (lugar) lugar.appendChild(caja);
    else document.body.prepend(caja);
  }

  /* Barra delgada para cambiar de idioma (core/idiomas.js). El dueño la puede ocultar en Apariencia;
     igual la página sale en el idioma del teléfono de quien la abre. */
  function selectorIdiomas(c) {
    if (enPanel || !EU.idiomas || (c.idiomas && c.idiomas.mostrar === false)) return null;
    const barra = document.createElement("nav");
    barra.className = "eu-tira eu-tira-idioma";
    barra.setAttribute("aria-label", "Idioma · Language");
    barra.setAttribute("data-no-traducir", "");
    const globo = document.createElement("span");
    globo.textContent = "🌐"; globo.setAttribute("aria-hidden", "true");
    barra.append(globo);
    EU.idiomas.forEach((l) => {
      const b = document.createElement("button");
      b.type = "button"; b.lang = l.id; b.textContent = l.nombre;
      if (l.id === EU.idioma) b.setAttribute("aria-current", "true");
      b.addEventListener("click", () => {
        if (l.id === EU.idioma) return;
        try { localStorage.setItem("eu:idioma", l.id); } catch (_) { /* sin almacenamiento */ }
        const u = new URL(location.href);
        u.searchParams.set("lang", l.id);
        location.replace(u.toString());
      });
      barra.append(b);
    });
    return barra;
  }

  /* ---------- Animaciones ---------- */
  const PARTICULAS = {
    petalos: { n: 16, clase: "petalo" },
    confeti: { n: 22, clase: "confeti" },
    nieve: { n: 18, clase: "copo" },
    corazones: { n: 12, clase: "corazon", texto: "♥" },
    burbujas: { n: 14, clase: "burbuja", sube: true },
    estrellas: { n: 16, clase: "estrella", fijas: true, texto: "✦" },
  };
  function lluvia(caja, tipo, emojis, cuantos) {
    const def = PARTICULAS[tipo] || { n: 14, clase: "emoji" };
    const lista = tipo === "emojis" ? Array.from(emojis || "🍕").filter((ch) => ch.trim()) : null;
    const capa = document.createElement("div");
    capa.className = "eu-particulas eu-p-" + tipo;
    capa.setAttribute("aria-hidden", "true");
    const total = cuantos || def.n;
    for (let i = 0; i < total; i++) {
      const s = document.createElement("span");
      s.className = "eu-p " + def.clase;
      if (lista && lista.length) s.textContent = lista[i % lista.length];
      else if (def.texto) s.textContent = def.texto;
      s.style.left = ((i * 61 + 7) % 100) + "%";
      if (def.fijas) s.style.top = ((i * 37 + 13) % 90) + "%";
      s.style.setProperty("--d", (def.fijas ? 2 + (i % 4) : 7 + (i % 6) * 1.6) + "s");
      s.style.setProperty("--r", -((i * 1.37) % 9).toFixed(2) + "s");
      s.style.setProperty("--x", ((i % 2 ? 1 : -1) * (10 + (i % 5) * 9)) + "px");
      s.style.setProperty("--s", (0.6 + (i % 4) * 0.18).toFixed(2));
      if (tipo === "confeti") s.style.background = ["var(--eu-principal,#e11)", "var(--eu-acento,#fc0)", "#2bb673", "#3a7bd5", "#ff8fb1"][i % 5];
      capa.appendChild(s);
    }
    caja.appendChild(capa);
    return capa;
  }

  function animaciones(c) {
    const a = c.animaciones || {}, raiz = document.documentElement;
    raiz.classList.add("eu-logo-" + (a.logo || "ninguna"), "eu-boton-" + (a.boton || "ninguna"));
    if (reducido) return;
    const portada = document.querySelector("[data-eu-portada]");
    if (portada && a.portada && a.portada !== "ninguna" && (PARTICULAS[a.portada] || a.portada === "emojis")) {
      portada.classList.add("eu-con-particulas");
      lluvia(portada, a.portada, a.emoji);
    }
    const temp = { navidad: ["nieve"], anonuevo: ["confeti"], carnaval: ["confeti"], sanvalentin: ["corazones"], madres: ["emojis", "🌸🌷💐"], halloween: ["emojis", "🎃🦇👻"] }[a.temporada];
    if (temp) {
      const capa = document.createElement("div");
      capa.className = "eu-temporada eu-t-" + a.temporada;
      document.body.appendChild(capa);
      lluvia(capa, temp[0], temp[1], 14);
    }
    if (a.productos && a.productos !== "ninguna" && "IntersectionObserver" in window) {
      const tipo = a.productos;
      const io = new IntersectionObserver((ents) => {
        let k = 0;
        ents.forEach((en) => {
          if (!en.isIntersecting) return;
          const el = en.target;
          el.style.transitionDelay = Math.min(k++, 5) * 60 + "ms";
          el.classList.add("eu-visto");
          setTimeout(() => { el.style.transitionDelay = ""; }, 900);
          io.unobserve(en.target);
        });
      }, { rootMargin: "0px 0px -8% 0px" });
      const marcar = (raizBusqueda) => raizBusqueda.querySelectorAll("[data-eu-producto]:not(.eu-rev)").forEach((el) => { el.classList.add("eu-rev", "eu-rev-" + tipo); io.observe(el); });
      marcar(document);
      new MutationObserver(() => marcar(document)).observe(document.body, { childList: true, subtree: true });
    }
  }

  /* ---------- Mascota bailarina ----------
     El dueño elige el personaje y el baile en su panel. Las plantillas con un lugar propio para ella
     lo marcan con data-eu-mascota; en las demás sale flotando en una esquina. */
  EU.mascota = function () {
    const M = window.EU_MASCOTAS, s = EU.sitio;
    if (!M || !s) return null;
    const a = s.c.animaciones || {};
    let personaje = a.personaje || (a.mascota === false ? "ninguna" : P.mascota || (s.demo && !enPanel ? P.mascotaDemo : "") || "ninguna");
    if (!M.existe(personaje)) personaje = "ninguna";
    return { personaje, baile: M.hayBaile(a.baile) ? a.baile : "meneo" };
  };
  EU.pintarMascotas = function () {
    const m = EU.mascota(), M = window.EU_MASCOTAS, raiz = document.documentElement;
    if (!m || m.personaje === "ninguna") { raiz.classList.add("eu-sin-mascota"); return; }
    let lugares = [...document.querySelectorAll("[data-eu-mascota]")];
    if (!lugares.length) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "eu-mascota-flota"; b.setAttribute("data-eu-mascota", "");
      b.setAttribute("aria-label", "Mascota bailarina, tócala para que salte");
      document.body.appendChild(b);
      lugares = [b];
    }
    lugares.forEach((el) => {
      el.classList.add("eu-mascota", "eu-baile-" + m.baile);
      if (el instanceof SVGElement) { el.setAttribute("viewBox", "0 0 200 220"); el.innerHTML = M.interior(m.personaje); }
      else el.innerHTML = M.svg(m.personaje);
    });
  };
  // Tres saltos de fiesta: al tocarla y cuando el cliente agrega algo al pedido
  EU.mascotaBrinca = function () {
    document.querySelectorAll("[data-eu-mascota]").forEach((el) => {
      el.classList.remove("eu-m-brinca"); void el.getBoundingClientRect(); el.classList.add("eu-m-brinca");
      clearTimeout(el._euBrinca); el._euBrinca = setTimeout(() => el.classList.remove("eu-m-brinca"), 1600);
    });
  };
  document.addEventListener("click", (e) => { if (e.target.closest("button[data-eu-mascota]:not([data-dancer])")) EU.mascotaBrinca(); });

  /* ---------- Copiar datos de pago ---------- */
  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-eu-copiar]");
    if (!b) return;
    const txt = b.dataset.euCopiar;
    const viejo = b.textContent;
    try { await navigator.clipboard.writeText(txt); b.textContent = "Copiado"; }
    catch (_) { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling || b); const s = getSelection(); s.removeAllRanges(); s.addRange(r); b.textContent = "Mantén presionado"; }
    setTimeout(() => { b.textContent = viejo; }, 1600);
  });

  /* ---------- Vista previa dentro del panel ---------- */
  if (enPanel) {
    addEventListener("message", (e) => {
      if (e.origin !== location.origin || !e.data) return;
      if (e.data.tipo === "eu:recargar") {
        try { sessionStorage.setItem("eu:scroll", String(scrollY)); } catch (_) { /* nada */ }
        location.reload();
      }
      if (e.data.tipo === "eu:tema" && EU.sitio) { EU.aplicarTema(e.data.tema); reajustarNombres(); }
    });
    // Los enlaces de la vista previa no deben sacar al cliente del panel
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (a && /^https?:/i.test(a.getAttribute("href")) && !a.href.startsWith(location.origin)) { e.preventDefault(); }
    }, true);
  }

  /* ---------- «Hecho con Tiendo» (plan Básico y prueba; las páginas Pro no lo llevan) ----------
     Enlace a la portada con el usuario del negocio: si alguien se registra desde ahí, el negocio gana
     un mes gratis cuando el invitado pague (ver sql/2026-12-03_marca_referidos.sql). */
  function pieTiendo(sitio) {
    if (sitio.con_marca === false || document.querySelector(".eu-hecho")) return;
    const base = "https://" + (C.dominioBase || "tiendo.store") + "/";
    const ref = sitio.slug ? "?origen=pagina-" + encodeURIComponent(sitio.slug) + "&ref=" + encodeURIComponent(sitio.slug) : "?origen=demo-" + encodeURIComponent(PLANTILLA || "");
    const pie = document.createElement("div");
    pie.className = "eu-hecho";
    pie.innerHTML = '<a href="' + base + ref + '" target="_blank" rel="noopener"><span class="eu-hecho-marca"><img src="/img/favicon.svg" alt="" width="20" height="20">Hecho con <b>' + EU.esc(C.marca || "Tiendo") + '</b></span><span class="eu-hecho-cta">Crea la página de tu negocio gratis</span></a>';
    document.body.appendChild(pie);
  }

  /* ---------- Para Google: descripción y ficha de negocio local (schema.org) ---------- */
  /* La muestra de una plantilla en Google: que salga como la plantilla de Tiendo para ese tipo de
     negocio («Página de pedidos para areperas…»), no como un negocio inventado. */
  function datosDeLaMuestra() {
    try {
      const marca = C.marca || "Tiendo";
      const nicho = String(P.nombre || PLANTILLA || "").trim();
      document.title = "Página de pedidos por WhatsApp: plantilla " + nicho + " · " + marca;
      // Frases enteras de la descripción de la plantilla, sin cortar a media palabra
      let desc = "";
      String(P.descripcion || "").replace(/\s+/g, " ").trim().split(/(?<=\.)\s+/).forEach((f) => { if (!desc || (desc + " " + f).length <= 160) desc = desc ? desc + " " + f : f; });
      if (desc && !/[.!?]$/.test(desc)) desc += ".";
      let m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); }
      m.content = (desc ? desc + " " : "") + "Pruébala gratis con tu negocio.";
      let can = document.querySelector('link[rel="canonical"]');
      if (!can) { can = document.createElement("link"); can.rel = "canonical"; document.head.appendChild(can); }
      can.href = "https://" + (C.dominioBase ? "www." + C.dominioBase : location.host) + "/t/" + PLANTILLA + "/";
    } catch (_) { /* sin datos para buscadores */ }
  }

  function datosParaBuscadores(sitio) {
    try {
      const c = sitio.c, n = c.negocio || {};
      const desc = String(n.descripcion || n.eslogan || (P.descripcion || "")).replace(/\s+/g, " ").trim().slice(0, 160)
        || sitio.nombre + (n.ciudad ? " en " + n.ciudad : "") + ". Haz tu pedido por WhatsApp.";
      let m = document.querySelector('meta[name="description"]');
      if (!m) { m = document.createElement("meta"); m.name = "description"; document.head.appendChild(m); }
      m.content = desc;
      const DIAS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const H = n.horario || {};
      const horas = DIAS.map((d, i) => { const v = H[i] || H[String(i)]; return Array.isArray(v) && v[0] && v[1] ? { "@type": "OpeningHoursSpecification", dayOfWeek: d, opens: v[0], closes: v[1] } : null; }).filter(Boolean);
      const tel = EU.soloNumeros(n.whatsapp || n.telefono || "");
      const ficha = {
        "@context": "https://schema.org", "@type": P.tipoNegocio || "LocalBusiness",
        name: sitio.nombre, description: desc, url: location.origin + "/",
        image: EU.url(n.logo) || undefined, telephone: tel ? "+" + tel : undefined,
        address: n.direccion || n.ciudad ? { "@type": "PostalAddress", streetAddress: n.direccion || undefined, addressLocality: n.ciudad || undefined, addressCountry: EU.pais.id } : undefined,
        openingHoursSpecification: horas.length ? horas : undefined,
        sameAs: ["instagram", "tiktok", "facebook"].map((r) => n[r]).filter((x) => /^https?:\/\//.test(String(x || ""))) || undefined,
      };
      const s = document.createElement("script");
      s.type = "application/ld+json";
      s.textContent = JSON.stringify(ficha).replace(/</g, "\\u003c");
      document.head.appendChild(s);
    } catch (_) { /* nunca debe estorbar la página */ }
  }

  /* ---------- Arranque ---------- */
  const pendientes = [];
  EU.alListo = (fn) => { if (EU.sitio && EU._listo) fn(EU.sitio); else pendientes.push(fn); };

  /* ---------- Tasa BCV automática ----------
     Si el dueño la tiene encendida (c.tasa.auto, encendida de entrada), la página usa la tasa del BCV
     de /api/tasa (una consulta compartida, guardada en el caché de Vercel). Si no responde a tiempo,
     usa la última que vio este teléfono (hasta 3 días) o la que el dueño puso a mano. */
  function pedirTasaBCV() {
    try { const g = JSON.parse(sessionStorage.getItem("eu:tasa-bcv") || "null"); if (g && g.valor > 0 && Date.now() - g.t < 20 * 60000) return Promise.resolve(g); } catch (_) { /* nada */ }
    return fetch("/api/tasa", { headers: { accept: "application/json" } }).then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (!d || !(Number(d.valor) > 0)) return null;
      const t = { valor: Number(d.valor), fecha: String(d.fecha || ""), fuente: String(d.fuente || "BCV"), t: Date.now() };
      try { sessionStorage.setItem("eu:tasa-bcv", JSON.stringify(t)); localStorage.setItem("eu:tasa-bcv", JSON.stringify(t)); } catch (_) { /* nada */ }
      return t;
    }).catch(() => null);
  }
  function ultimaTasaBCV() {
    try { const g = JSON.parse(localStorage.getItem("eu:tasa-bcv") || "null"); return g && g.valor > 0 && Date.now() - g.t < 3 * 86400000 ? g : null; } catch (_) { return null; }
  }

  let yendo = false;
  async function iniciar() {
    // Mientras carga, la pestaña no dice el nombre de la plantilla («Bodegón»): sale el enlace del negocio
    if (!enPanel && identificar()) document.title = "";
    let datos;
    // La tasa del BCV va en paralelo con la carga del negocio cuando quien mira está en Venezuela
    let tasaBCV = zonaTel === "America/Caracas" ? pedirTasaBCV() : null;
    try { datos = await cargar(); }
    catch (_) { pantalla("sin-red"); return; }
    if (datos === null) { pantalla("no-disponible"); return; }
    const sitio = datos.demo
      ? { id: null, slug: null, nombre: (!enPanel && nombrePrueba) || P.nombreDemo || P.nombre || "Mi negocio", plantilla: PLANTILLA, demo: true, prueba: !enPanel && !!nombrePrueba, contenido: {} }
      : datos;
    if (sitio.plantilla && PLANTILLA && sitio.plantilla !== PLANTILLA && !enPanel) {
      yendo = true; // se queda escondida mientras abre la plantilla del negocio
      location.replace("/t/" + encodeURIComponent(sitio.plantilla) + "/" + location.search);
      return;
    }
    // El país del negocio (las páginas de antes de los países son de Venezuela); la muestra, el de quien la mira
    const neg = (sitio.contenido && sitio.contenido.negocio) || {};
    EU.pais = K.pais(sitio.demo && !enPanel ? EU.paisVisitante() : neg.pais || "VE");
    EU.zona = K.zonaDe(EU.pais, neg.zona);
    document.documentElement.dataset.pais = EU.pais.id;
    // Los datos de muestra de la plantilla, en la moneda y con las formas de pago del país
    sitio.c = K.combinar(K.defaultsDelPais(P, P.defaults || K.contenidoBase, EU.pais), sitio.contenido || {});
    if (!sitio.demo) aplicarStock(sitio.c, sitio.eu_stock);
    if (EU.pais.bcv && sitio.c.tasa && sitio.c.tasa.auto !== false) {
      const t = (await Promise.race([tasaBCV || pedirTasaBCV(), new Promise((ok) => setTimeout(() => ok(null), 2000))])) || ultimaTasaBCV();
      if (t) Object.assign(sitio.c.tasa, { valor: t.valor, fecha: t.fecha, bcv: true });
    }
    if (EU.traducirContenido) EU.traducirContenido(sitio.c); // nombres y descripciones que el dueño tradujo
    // En la muestra, los pedidos de prueba llegan al WhatsApp de Tiendo
    if (sitio.demo && !EU.soloNumeros(sitio.c.negocio.whatsapp)) sitio.c.negocio.whatsapp = C.whatsappMarca || "";
    EU.sitio = sitio;
    document.title = sitio.nombre + (sitio.c.negocio.eslogan ? " · " + sitio.c.negocio.eslogan : "");
    EU.aplicarTema(sitio.c.tema || {});
    tiras(sitio.c);
    try { vitrina(sitio.c); } catch (err) { console.error(err); }
    contarVisita(sitio);
    if (params.get("cupon") && EU.promos.buscar(params.get("cupon"))) cuponPoner(normCodigo(params.get("cupon")));
    EU._listo = true;
    for (const fn of pendientes.splice(0)) {
      try { fn(sitio); } catch (err) { console.error(err); }
    }
    try { ordenarBloques(sitio.c); } catch (err) { console.error(err); }
    try { EU.ajustarNombres(); } catch (err) { console.error(err); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reajustarNombres);
    EU.pintarRedes();
    EU.pintarMascotas();
    pieTiendo(sitio);
    if (!sitio.demo && !enPanel) datosParaBuscadores(sitio);
    else if (sitio.demo && !enPanel && !sitio.prueba) datosDeLaMuestra();
    animaciones(sitio.c);
    if (enPanel) {
      try {
        const y = Number(sessionStorage.getItem("eu:scroll"));
        sessionStorage.removeItem("eu:scroll");
        if (y) requestAnimationFrame(() => scrollTo(0, y));
      } catch (_) { /* nada */ }
      parent.postMessage({ tipo: "eu:montado" }, location.origin);
    }
  }
  /* La página se muestra cuando ya está armada con los datos del negocio (core/sitio.css la esconde mientras
     tanto). También si algo falló a medias: mejor verla que dejarla en blanco. */
  const arrancar = () => iniciar().finally(() => { if (!yendo) document.documentElement.classList.add("eu-listo"); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", arrancar);
  else setTimeout(arrancar, 0);
})();
