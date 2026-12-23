/* Plantilla Viajes y turismo («Pasaporte de viajero»). La tapa con el nombre de la agencia; en la hoja, cada salida
   es un sello de tinta (ruta, fecha, hora, precio y puestos que quedan) y cada paquete una visa con su foto.
   Tocar un sello o una visa abre su ficha: pasajeros (adultos y niños), extras y el total. La reserva sale por
   WhatsApp con lo que se paga para apartar; la agencia confirma los puestos. Abajo, «Cotiza tu boleto» para las
   rutas que no están en la lista, cómo reservar, los requisitos y las preguntas. */
EU.alListo(function (sitio) {
  "use strict";
  const P = (window.EU_PLANTILLAS || {}).viajes || {};
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {}, ofrecerRepetir() {} };
  const c = sitio.c;
  const $ = (s) => document.querySelector(s);
  const esc = EU.esc;
  const usd = EU.usd;
  const tr = (s) => (EU.t ? EU.t(s) : s);
  const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const LINEA = "----------------------------------------";
  const ic = (d, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONO = {
    avion: ic('<path d="M10.6 3.6 12 3l1.4.6v6l7.6 4.3v2l-7.6-2.1v4.3l2.2 1.6v1.6L12 20.4l-3.6.9v-1.6l2.2-1.6v-4.3L3 15.9v-2l7.6-4.3z"/>'),
    bus: ic('<rect x="4.5" y="3" width="15" height="15" rx="3"/><path d="M4.5 11h15M8 18v2.5M16 18v2.5M8 14.5h1M15 14.5h1"/>'),
    barco: ic('<path d="M4 14.5 5.8 18h12.4l1.8-3.5zM6.5 14.5V10h11v4.5M9.5 10V6.5h5V10"/><path d="M2.5 21c1.6 0 1.6-1 3.2-1s1.6 1 3.2 1 1.6-1 3.1-1 1.6 1 3.2 1 1.6-1 3.2-1 1.6 1 3.1 1"/>'),
    van: ic('<path d="M2.5 16.5v-8a2 2 0 0 1 2-2h10l4.5 4.5h1a1.5 1.5 0 0 1 1.5 1.5v4h-2M10 16.5h5M2.5 16.5H5"/><circle cx="7.5" cy="16.5" r="2"/><circle cx="17.5" cy="16.5" r="2"/><path d="M14.5 6.5V11H19"/>'),
    paquete: ic('<rect x="4" y="7" width="16" height="13" rx="2.5"/><path d="M9 7V4.5h6V7M4 12h16"/>'),
    check: ic('<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 10"/>'),
    x: ic('<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>'),
    ant: ic('<path d="M14.5 5 8 12l6.5 7"/>', 2.4),
    sig: ic('<path d="M9.5 5 16 12l-6.5 7"/>', 2.4),
  };
  const WA_ICONO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';
  const SIN_FOTO = '<span class="sin-foto"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M6 36 18 22l8 9 6-6 10 11z"/><circle cx="33" cy="15" r="4"/></svg></span>';
  const chica = (u) => (EU.miniatura || EU.url)(u);
  const corto = (v) => (EU.dineroCorto ? EU.dineroCorto(v) : usd(v)); // «$85» en los sellos y las visas
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const TIPOS = { avion: "Avión", bus: "Autobús", barco: "Ferry o lancha", van: "Van o carro" };

  /* ───────── Fechas y horas (en la zona del negocio) ───────── */
  const HOY = EU.hoyISO();
  const AHORA = EU.ahora().min;
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const idioma = () => ({ en: "en-US", pt: "pt-BR", it: "it-IT" }[EU.idioma] || "es-VE");
  const fecha = (iso, opc) => { try { const [y, m, d] = iso.split("-").map(Number); return new Intl.DateTimeFormat(idioma(), Object.assign({ timeZone: "UTC" }, opc)).format(new Date(Date.UTC(y, m - 1, d, 12))); } catch (_) { return iso; } };
  const fechaCorta = (iso) => fecha(iso, { weekday: "short", day: "numeric", month: "short" }).replace(/\./g, "");
  const fechaLarga = (iso) => fecha(iso, { weekday: "long", day: "numeric", month: "long" });
  const diaMes = (iso) => fecha(iso, { day: "numeric", month: "short" }).replace(/\./g, "");
  // «07:30», «7:30 pm», «19h30», «7 pm» → minutos del día (o null)
  function horaMin(h) {
    const t = String(h == null ? "" : h).trim().toLowerCase().replace(/[\s.]/g, "");
    const m = /^(\d{1,2})(?:[:h](\d{2}))?(am|pm|a|p|m)?$/.exec(t);
    if (!m) return null;
    let H = +m[1]; const M = m[2] ? +m[2] : 0;
    if (m[3] && m[3] !== "m") { if (H < 1 || H > 12) return null; H = (H % 12) + (m[3][0] === "p" ? 12 : 0); }
    return H < 24 && M < 60 ? H * 60 + M : null;
  }
  const hora = (min) => { if (min == null) return ""; const H = Math.floor(min / 60), M = min % 60; return ((H % 12) || 12) + ":" + String(M).padStart(2, "0") + " " + (H < 12 ? "am" : "pm"); };

  /* ───────── Las salidas ───────── */
  const codigoDe = (ciudad, dado) => {
    const d = limpiar(dado, 4).toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (d.length >= 2) return d;
    const p = limpiar(ciudad, 30).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z ]/g, " ").split(/\s+/)
      .filter((w) => w && !["DE", "DEL", "LA", "EL", "LOS", "LAS", "CIUDAD", "SAN", "SANTA"].includes(w));
    if (!p.length) return limpiar(ciudad, 3).toUpperCase() || "—";
    return p.length > 1 ? p[0].slice(0, 2) + p[p.length - 1][0] : p[0].slice(0, 3);
  };
  const SAL = (Array.isArray(c.salidas) ? c.salidas : []).filter((s) => s && s.id != null && (limpiar(s.origen, 30) || limpiar(s.destino, 30))).map((s) => {
    const f = ISO.test(String(s.fecha || "")) ? s.fecha : "";
    const fv = ISO.test(String(s.fechaVuelta || "")) && (!f || s.fechaVuelta >= f) ? s.fechaVuelta : "";
    return {
      id: String(s.id), tipo: TIPOS[s.tipo] ? s.tipo : "avion",
      origen: limpiar(s.origen, 30) || "—", destino: limpiar(s.destino, 30) || "—",
      oCod: codigoDe(s.origen, s.origenCod), dCod: codigoDe(s.destino, s.destinoCod),
      fecha: f, hm: horaMin(s.hora), llega: horaMin(s.llegada), vuelta: fv, hv: horaMin(s.horaVuelta),
      compania: limpiar(s.compania, 40), precio: leerPrecio(s.precio), precioNino: leerPrecio(s.precioNino),
      equipaje: limpiar(s.equipaje, 80), incluye: (Array.isArray(s.incluye) ? s.incluye : []).map((x) => limpiar(x, 40)).filter(Boolean).slice(0, 6),
      nota: limpiar(s.nota, 200), destacado: !!s.destacado, agotado: !!s.agotado,
    };
  })
    // Las que ya salieron se esconden solas (con la hora del negocio)
    .filter((s) => !s.fecha || s.fecha > HOY || (s.fecha === HOY && (s.hm == null || s.hm > AHORA)))
    .sort((a, b) => (b.destacado - a.destacado) || ((a.fecha || "9999") + String(a.hm == null ? 9999 : a.hm).padStart(4, "0") < (b.fecha || "9999") + String(b.hm == null ? 9999 : b.hm).padStart(4, "0") ? -1 : 1));
  const SAL_ID = new Map(SAL.map((s) => [s.id, s]));
  const rutaDe = (s) => s.origen + " → " + s.destino;
  const cuandoDe = (s) => (s.fecha ? fechaCorta(s.fecha) : tr("Fecha por confirmar")) + (s.hm != null ? " " + hora(s.hm) : "");

  /* ───────── Los paquetes ───────── */
  const fechasDe = P.fechasDe || (() => []);
  const PAQ = (Array.isArray(c.paquetes) ? c.paquetes : []).filter((p) => p && p.id != null && limpiar(p.nombre, 50)).map((p) => {
    const precio = leerPrecio(p.precio);
    const escritas = (Array.isArray(p.fechas) ? p.fechas : []).some((x) => limpiar(x, 20));
    return {
      id: String(p.id), tipo: p.tipo === "fullday" ? "fullday" : "paquete", nombre: limpiar(p.nombre, 50),
      destino: limpiar(p.destino, 40), duracion: limpiar(p.duracion, 30),
      fotos: (Array.isArray(p.fotos) ? p.fotos : []).map((u) => EU.url(u)).filter(Boolean).slice(0, 6),
      precio, precioNino: leerPrecio(p.precioNino), antes: leerPrecio(p.antes) > precio ? leerPrecio(p.antes) : 0,
      fechas: fechasDe(p, HOY), libre: !escritas, desc: limpiar(p.desc, 400),
      incluye: (Array.isArray(p.incluye) ? p.incluye : []).map((x) => limpiar(x, 60)).filter(Boolean).slice(0, 10),
      noIncluye: (Array.isArray(p.noIncluye) ? p.noIncluye : []).map((x) => limpiar(x, 60)).filter(Boolean).slice(0, 8),
      itin: (Array.isArray(p.itinerario) ? p.itinerario : []).filter(Array.isArray).map((x) => [limpiar(x[0], 30), limpiar(x[1], 80)]).filter((x) => x[0] || x[1]).slice(0, 8),
      destacado: !!p.destacado, agotado: !!p.agotado,
    };
  }).sort((a, b) => b.destacado - a.destacado);
  const PAQ_ID = new Map(PAQ.map((p) => [p.id, p]));

  /* ───────── Extras y reglas de la reserva ───────── */
  const EXT = (Array.isArray(c.extras) ? c.extras : []).filter((x) => x && x.id != null && limpiar(x.nombre, 40)).slice(0, 12)
    .map((x) => ({ id: String(x.id), nombre: limpiar(x.nombre, 40), precio: leerPrecio(x.precio), por: x.por === "viaje" ? "viaje" : "persona", para: ["salidas", "paquetes"].includes(x.para) ? x.para : "todo" }));
  const EXT_ID = new Map(EXT.map((x) => [x.id, x]));
  const extrasPara = (t) => EXT.filter((x) => x.para === "todo" || x.para === (t === "s" ? "salidas" : "paquetes"));
  const R = c.reserva || {};
  const ABONO = Math.max(0, Math.min(100, Math.round(Number(R.abono) || 0)));
  const PIDE_DOC = R.cedula !== false;
  const NOTA_RES = limpiar(R.nota, 200);
  const COT = c.cotiza || {};
  const COTIZA = COT.activo !== false;
  const titulos = c.titulos || {};

  /* ───────── Puestos (stock): «Quedan 4 puestos» y agotado en 0 ───────── */
  // En la página de muestra se ven unos puestos de ejemplo para que se entienda cómo sale
  const MUESTRA = sitio.demo ? { "salidas|s1": 6, "salidas|s4": 3 } : {};
  if (sitio.demo && PAQ[0] && PAQ[0].fechas[0]) MUESTRA[EU.stock.clave("paquetes", PAQ[0].id, PAQ[0].fechas[0].txt)] = 4;
  const puestos = (clave) => { if (!clave) return null; const n = EU.stock.de(clave); return n != null ? n : MUESTRA[clave] != null ? MUESTRA[clave] : null; };
  const umbral = () => { const a = Number((c.stock || {}).aviso); return Math.max(10, isFinite(a) ? a : 5); };
  const quedanTxt = (n, cupo) => (n == null || n <= 0 || n > umbral() ? "" : n === 1 ? tr(cupo ? "Queda 1 cupo" : "Queda 1 puesto") : tr("Quedan " + n + (cupo ? " cupos" : " puestos")));
  function alcanza(clave, cant, nombre) {
    if (!clave) return true;
    if (EU.stock.de(clave) != null) return EU.stock.alcanza(clave, cant, nombre);
    const n = MUESTRA[clave];
    if (n == null || cant <= n) return true;
    EU.stock.avisar(n <= 0 ? tr("Ya no hay puestos") : tr("Solo quedan " + n + " puestos"));
    return false;
  }
  const claveSalida = (s) => EU.stock.clave("salidas", s.id);
  const clavePaquete = (p, iso) => {
    if (p.libre) return EU.stock.clave("paquetes", p.id);
    const f = p.fechas.find((x) => x.iso === iso);
    return f ? EU.stock.clave("paquetes", p.id, f.txt) : "";
  };
  const salidaAgotada = (s) => s.agotado || puestos(claveSalida(s)) === 0;
  const fechaAgotada = (p, iso) => puestos(clavePaquete(p, iso)) === 0;
  const paqueteAgotado = (p) => p.agotado || (!p.libre && (!p.fechas.length || p.fechas.every((f) => fechaAgotada(p, f.iso)))) || (p.libre && puestos(clavePaquete(p)) === 0);

  /* ───────── La reserva (se guarda en este teléfono mientras arma el viaje) ───────── */
  const CLAVE = "eu:viajes:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  let res = [];
  const refDe = (it) => (it.t === "s" ? SAL_ID.get(it.id) : PAQ_ID.get(it.id));
  const pax = (it) => it.adultos + it.ninos;
  const precioNino = (x) => (x.precioNino > 0 ? x.precioNino : x.precio);
  const claveDe = (it) => { const x = refDe(it); return !x ? "" : it.t === "s" ? claveSalida(x) : clavePaquete(x, it.fecha); };
  function valido(it) {
    if (!it || (it.t !== "s" && it.t !== "p")) return null;
    const x = it.t === "s" ? SAL_ID.get(String(it.id)) : PAQ_ID.get(String(it.id));
    if (!x || (it.t === "s" ? salidaAgotada(x) : paqueteAgotado(x))) return null;
    const out = { t: it.t, id: x.id, fecha: "", adultos: Math.max(1, Math.min(20, Math.floor(Number(it.adultos) || 1))), ninos: Math.max(0, Math.min(20, Math.floor(Number(it.ninos) || 0))) };
    if (it.t === "p") {
      const f = String(it.fecha || "");
      if (x.libre ? !(ISO.test(f) && f >= HOY) : !x.fechas.some((y) => y.iso === f) || fechaAgotada(x, f)) return null;
      out.fecha = f;
    }
    const ok = new Set(extrasPara(it.t).map((e) => e.id));
    out.extras = (Array.isArray(it.extras) ? it.extras : []).map(String).filter((id, i, a) => ok.has(id) && a.indexOf(id) === i);
    return out;
  }
  const guardado = ss.leer(CLAVE) || {};
  (Array.isArray(guardado.res) ? guardado.res : []).forEach((it) => { const v = valido(it); if (v) res.push(v); });
  let pago = guardado.pago || (memoria.datos() || {}).pago || "";
  const guardar = () => ss.poner(CLAVE, { res, pago });
  function costoItem(it) {
    const x = refDe(it);
    if (!x) return 0;
    let s = it.adultos * x.precio + it.ninos * precioNino(x);
    it.extras.forEach((id) => { const e = EXT_ID.get(id); if (e) s += e.precio * (e.por === "persona" ? pax(it) : 1); });
    return redondear(s);
  }
  const total = () => redondear(res.reduce((s, it) => s + costoItem(it), 0));
  const totalPax = () => res.reduce((s, it) => s + pax(it), 0);
  const abono = () => (ABONO > 0 && ABONO < 100 ? redondear(total() * ABONO / 100) : 0);
  const sinPrecio = () => res.some((it) => { const x = refDe(it); return x && !(x.precio > 0); });
  const paxTxt = (a, n) => [tr(a === 1 ? "1 adulto" : a + " adultos"), n ? tr(n === 1 ? "1 niño" : n + " niños") : ""].filter(Boolean).join(", ");
  function nombreItem(it) {
    const x = refDe(it);
    if (!x) return "";
    if (it.t === "s") return limpiar(rutaDe(x) + ", " + cuandoDe(x), 120);
    return limpiar(x.nombre + " (" + diaMes(it.fecha) + ")", 120);
  }
  // Puestos que ya están en la reserva para esa salida o fecha (sin contar el que se está editando)
  const enReserva = (clave, salvo) => res.reduce((s, it) => s + (it !== salvo && claveDe(it) === clave ? pax(it) : 0), 0);

  /* ───────── La tapa ───────── */
  const n = c.negocio;
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const portadaTxt = limpiar((c.portada || {}).texto, 120);
  if (portadaTxt) { $("#portada-txt").textContent = portadaTxt; $("#portada-txt").hidden = false; }
  const logo = chica(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  else $("#logo").textContent = sitio.nombre.replace(/^(agencia|viajes|turismo|tours?)\s+(de\s+)?/i, "").trim().charAt(0).toUpperCase() || "V";
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado .largo").textContent = e.texto;
    $("#estado .corto").textContent = tr(e.abierto ? "Abierto" : "Cerrado");
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* ───────── Los sellos ───────── */
  let filtroTipo = "", filtroDestino = "";
  const tiposHay = Object.keys(TIPOS).filter((t) => SAL.some((s) => s.tipo === t));
  const destinos = [...new Set(SAL.map((s) => s.destino))].sort((a, b) => a.localeCompare(b, "es"));
  $("#salidas-t").textContent = limpiar(titulos.salidas, 30) || tr("Próximas salidas");
  $("#paquetes-t").textContent = limpiar(titulos.paquetes, 30) || tr("Paquetes y full days");
  function pintarFiltros() {
    const conTipos = tiposHay.length > 1, conDestino = destinos.length >= 4;
    $("#filtros").hidden = !conTipos && !conDestino;
    $("#chips").hidden = !conTipos;
    $("#chips").innerHTML = conTipos ? [`<button class="chip" type="button" data-tipo="" aria-pressed="${!filtroTipo}">${esc(tr("Todas"))}</button>`]
      .concat(tiposHay.map((t) => `<button class="chip" type="button" data-tipo="${t}" aria-pressed="${filtroTipo === t}">${ICONO[t]}${esc(tr(TIPOS[t]))}</button>`)).join("") : "";
    $("#destino-caja").hidden = !conDestino;
    if (conDestino) $("#destino").innerHTML = `<option value="">${esc(tr("Todos los destinos"))}</option>` + destinos.map((d) => `<option value="${esc(d)}"${d === filtroDestino ? " selected" : ""}>${esc(d)}</option>`).join("");
  }
  function htmlSello(s, i) {
    const ag = salidaAgotada(s), q = ag ? "" : quedanTxt(puestos(claveSalida(s)));
    const horas = s.hm != null ? hora(s.hm) + (s.llega != null ? " → " + hora(s.llega) : "") : "";
    const etiqueta = [tr(TIPOS[s.tipo]), rutaDe(s), s.fecha ? fechaLarga(s.fecha) : tr("Fecha por confirmar"), horas.replace("→", tr("llega")), s.precio > 0 ? usd(s.precio) + " " + tr("por adulto") : "", q, ag ? tr("Agotado") : ""].filter(Boolean).join(". ");
    return `<button class="sello${ag ? " agotado" : ""}" type="button" data-t="${s.tipo}" data-salida="${esc(s.id)}" style="--giro:${((i * 37) % 5 - 2) * 0.35}deg;--i:${Math.min(i, 8)}" aria-label="${esc(etiqueta)}">
      <span class="s-cuerpo">
        <span class="s-top">${ICONO[s.tipo]}<b>${esc(tr(TIPOS[s.tipo]))}</b>${s.compania ? `<span class="cia">${esc(s.compania)}</span>` : ""}${s.vuelta ? `<span class="iv">${esc(tr("Ida y vuelta"))}</span>` : ""}</span>
        <span class="s-ruta" aria-hidden="true"><b class="cod">${esc(s.oCod)}</b><span class="s-linea">${ICONO[s.tipo]}</span><b class="cod">${esc(s.dCod)}</b></span>
        <span class="s-ciudades" aria-hidden="true"><span>${esc(s.origen)}</span><span>${esc(s.destino)}</span></span>
        <span class="s-cuando" aria-hidden="true"><span class="s-fecha">${esc(s.fecha ? fechaCorta(s.fecha) : tr("Fecha por confirmar"))}</span>${horas ? `<span>${esc(horas)}</span>` : ""}</span>
        <span class="s-pie" aria-hidden="true"><span class="s-precio">${s.precio > 0 ? `<b>${esc(corto(s.precio))}</b><span>${esc(tr("por adulto"))}</span>` : `<span>${esc(tr("Pregunta el precio"))}</span>`}</span>${q ? `<span class="s-quedan">${esc(q)}</span>` : ""}</span>
      </span>${ag ? `<span class="s-agotado" aria-hidden="true">${esc(tr("Agotado"))}</span>` : ""}</button>`;
  }
  let primeraVez = true;
  function pintarSellos() {
    const lista = SAL.filter((s) => (!filtroTipo || s.tipo === filtroTipo) && (!filtroDestino || s.destino === filtroDestino));
    $("#sellos").innerHTML = lista.map(htmlSello).join("");
    $("#sellos").classList.toggle("entra", primeraVez && !EU.reducido && !EU.enPanel);
    primeraVez = false;
    const vacio = $("#salidas-vacio");
    vacio.hidden = lista.length > 0;
    if (!lista.length) {
      vacio.innerHTML = SAL.length
        ? `<b>${esc(tr("No hay salidas con ese filtro"))}</b><button class="chip" type="button" id="quitar-filtro">${esc(tr("Ver todas las salidas"))}</button>`
        : `<b>${esc(tr("Pronto publicamos nuevas salidas"))}</b>${esc(tr("Escríbenos y te decimos qué fechas tenemos."))}<br><a class="wa" href="https://wa.me/" data-preguntar="salidas" target="_blank" rel="noopener">${WA_ICONO}${esc(tr("Preguntar por WhatsApp"))}</a>`;
    }
  }

  /* ───────── Las visas ───────── */
  const MRZ = (t) => limpiar(t, 60).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]+/g, "<").replace(/^<|<$/g, "");
  function htmlVisa(p, i, todos) {
    const ag = paqueteAgotado(p);
    const prox = p.fechas.filter((f) => !fechaAgotada(p, f.iso)).slice(0, 4);
    const q = !ag && prox[0] ? quedanTxt(puestos(clavePaquete(p, prox[0].iso)), true) : "";
    const fechasTxt = p.libre ? tr("Tú eliges la fecha") : prox.length ? prox.map((f) => diaMes(f.iso)).join(", ") : tr("Pregunta por nuevas fechas");
    const tipo = tr(p.tipo === "fullday" ? "Full day" : "Paquete");
    const ancha = todos.length % 2 === 1 && i === 0;
    const mrz = ("V<" + MRZ(p.destino || p.nombre) + "<<" + MRZ(p.duracion || tipo) + "<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<").slice(0, 44);
    return `<button class="visa${ancha ? " ancha" : ""}${ag ? " agotado" : ""}" type="button" data-paquete="${esc(p.id)}">
      <span class="v-foto">${p.fotos[0] ? `<img src="${esc(i > 1 ? chica(p.fotos[0]) : p.fotos[0])}" alt="" loading="${i > 1 ? "lazy" : "eager"}" decoding="async">` : SIN_FOTO}
        <span class="v-tipo">${esc(ag ? tr("Agotado") : tipo)}</span>
        ${p.precio > 0 ? `<span class="v-precio"><small>${esc(tr("desde"))}</small><b>${esc(corto(p.precio))}</b>${p.antes ? `<s>${esc(corto(p.antes))}</s>` : ""}</span>` : ""}</span>
      <span class="v-datos">
        <span class="v-nombre">${esc(p.nombre)}</span>
        <span class="v-campos">
          ${p.destino ? `<span class="v-campo"><small>${esc(tr("Destino"))}</small><b>${esc(p.destino)}</b></span>` : ""}
          ${p.duracion ? `<span class="v-campo"><small>${esc(tr("Duración"))}</small><b>${esc(p.duracion)}</b></span>` : ""}
          <span class="v-campo todo"><small>${esc(tr(p.libre ? "Fecha" : "Próximas salidas"))}</small><b>${esc(fechasTxt)}${q ? ` <span class="quedan">(${esc(q)})</span>` : ""}</b></span>
        </span>
        <span class="v-mrz" aria-hidden="true">${esc(mrz)}</span>
      </span></button>`;
  }
  function pintarVisas() {
    $("#paquetes").hidden = !PAQ.length;
    $("#visas").innerHTML = PAQ.map(htmlVisa).join("");
  }

  /* ───────── La ficha de un viaje ───────── */
  let F = null; // { t, id, fecha, adultos, ninos, extras:Set, editando }
  function abrirFicha(t, id, previo) {
    const x = t === "s" ? SAL_ID.get(id) : PAQ_ID.get(id);
    if (!x) return;
    let fechaIni = "";
    if (t === "p" && !x.libre) { const f = x.fechas.find((y) => !fechaAgotada(x, y.iso)); fechaIni = f ? f.iso : ""; }
    F = { t, id, fecha: previo ? previo.fecha : fechaIni, adultos: previo ? previo.adultos : 1, ninos: previo ? previo.ninos : 0, extras: new Set(previo ? previo.extras : []), editando: previo || null };
    $("#ficha-t").textContent = t === "s" ? rutaDe(x) : x.nombre;
    pintarFicha();
    abrir($("#ficha"), $("#velo"));
    $("#ficha-b").scrollTop = 0;
  }
  function htmlPax(x) {
    const nino = precioNino(x), tope = 20;
    return `<fieldset><legend class="f-t">${esc(tr("¿Cuántos viajan?"))}</legend><div class="pax">
      <div class="pax-fila"><span><b>${esc(tr("Adultos"))}</b><small>${x.precio > 0 ? esc(corto(x.precio) + " " + tr("c/u")) : esc(tr("12 años o más"))}</small></span>
        <div class="paso"><button type="button" data-pax="adultos" data-d="-1" aria-label="${esc(tr("Un adulto menos"))}"${F.adultos <= 1 ? " disabled" : ""}>−</button><span aria-live="polite">${F.adultos}</span><button type="button" data-pax="adultos" data-d="1" aria-label="${esc(tr("Un adulto más"))}"${F.adultos >= tope ? " disabled" : ""}>+</button></div></div>
      <div class="pax-fila"><span><b>${esc(tr("Niños"))}</b><small>${esc(tr("De 2 a 11 años"))}${x.precio > 0 ? esc(", " + corto(nino) + " " + tr("c/u")) : ""}</small></span>
        <div class="paso"><button type="button" data-pax="ninos" data-d="-1" aria-label="${esc(tr("Un niño menos"))}"${F.ninos <= 0 ? " disabled" : ""}>−</button><span aria-live="polite">${F.ninos}</span><button type="button" data-pax="ninos" data-d="1" aria-label="${esc(tr("Un niño más"))}"${F.ninos >= tope ? " disabled" : ""}>+</button></div></div>
    </div></fieldset>`;
  }
  function htmlExtras() {
    const ex = extrasPara(F.t);
    if (!ex.length) return "";
    return `<fieldset><legend class="f-t">${esc(tr("Agrega a tu viaje"))} <span>${esc(tr("(opcional)"))}</span></legend><div class="extras">${ex.map((e) => `<label class="extra"><input type="checkbox" data-extra="${esc(e.id)}"${F.extras.has(e.id) ? " checked" : ""}><i aria-hidden="true"></i><span>${esc(e.nombre)}<small>${esc(tr(e.por === "persona" ? "Por persona" : "Por viaje"))}</small></span><b>${e.precio > 0 ? "+" + esc(corto(e.precio)) : esc(tr("Gratis"))}</b></label>`).join("")}</div></fieldset>`;
  }
  const itemFicha = () => ({ t: F.t, id: F.id, fecha: F.fecha, adultos: F.adultos, ninos: F.ninos, extras: [...F.extras] });
  function htmlTotal(x, agotada) {
    if (agotada) return `<a class="wa" href="https://wa.me/" data-preguntar="agotado" target="_blank" rel="noopener">${WA_ICONO}${esc(tr("Preguntar por otra fecha"))}</a>`;
    const it = itemFicha(), t = costoItem(it);
    return `<div class="f-total"><span>${esc(paxTxt(F.adultos, F.ninos))}</span><div><strong>${x.precio > 0 ? esc(usd(t)) : esc(tr("Por confirmar"))}</strong>${x.precio > 0 && EU.tasa() > 0 ? `<small>${esc(EU.bs(t))}</small>` : ""}</div></div>
      <button class="reservar" type="button" id="reservar"><span>${esc(tr(F.editando ? "Guardar cambios" : "Reservar"))}</span>${x.precio > 0 ? `<b>${esc(usd(t))}</b>` : ""}</button>
      <p class="error" id="f-error" role="alert" hidden></p>`;
  }
  function pintarFicha() {
    if (!F) return;
    const x = F.t === "s" ? SAL_ID.get(F.id) : PAQ_ID.get(F.id);
    if (!x) return;
    let h = "";
    if (F.t === "s") {
      const ag = salidaAgotada(x), q = ag ? "" : quedanTxt(puestos(claveSalida(x)));
      const filas = [
        [tr("Sale"), (x.fecha ? fechaLarga(x.fecha) : tr("Fecha por confirmar")) + (x.hm != null ? ", " + hora(x.hm) : ""), x.origen],
        x.llega != null ? [tr("Llega"), hora(x.llega) + (x.fecha && x.hm != null && x.llega < x.hm ? " (" + tr("al día siguiente") + ")" : ""), x.destino] : null,
        x.vuelta ? [tr("Regreso"), fechaLarga(x.vuelta) + (x.hv != null ? ", " + hora(x.hv) : ""), tr("Precio de ida y vuelta")] : null,
        x.compania ? [tr("Servicio"), x.compania] : null,
        x.equipaje ? [tr("Equipaje"), x.equipaje] : null,
        q ? [tr("Puestos"), q] : null,
      ].filter(Boolean);
      h += `<div class="f-sello" data-t="${x.tipo}"><span class="s-top">${ICONO[x.tipo]}<b>${esc(tr(TIPOS[x.tipo]))}</b>${x.vuelta ? `<span class="iv">${esc(tr("Ida y vuelta"))}</span>` : ""}</span>
        <span class="s-ruta" aria-hidden="true"><b class="cod">${esc(x.oCod)}</b><span class="s-linea">${ICONO[x.tipo]}</span><b class="cod">${esc(x.dCod)}</b></span>
        <span class="s-ciudades"><span>${esc(x.origen)}</span><span>${esc(x.destino)}</span></span></div>
        <dl class="f-datos">${filas.map((f) => `<div><dt>${esc(f[0])}</dt><dd>${esc(f[1])}${f[2] ? `<small>${esc(f[2])}</small>` : ""}</dd></div>`).join("")}</dl>
        ${x.incluye.length ? `<div><p class="f-t">${esc(tr("Incluye"))}</p><div class="pildoras">${x.incluye.map((t) => `<span>${esc(t)}</span>`).join("")}</div></div>` : ""}
        ${x.nota ? `<p class="f-nota">${esc(x.nota)}</p>` : ""}`;
      if (!ag) h += htmlPax(x) + htmlExtras();
      h += htmlTotal(x, ag);
    } else {
      const ag = paqueteAgotado(x);
      const varias = x.fotos.length > 1;
      h += x.fotos.length ? `<div class="f-galeria"><div class="f-fotos" id="f-fotos" tabindex="0" aria-label="${esc(tr("Fotos de") + " " + x.nombre)}">${x.fotos.map((u, i) => `<img src="${esc(u)}" alt="${esc(x.nombre + (varias ? " (" + (i + 1) + "/" + x.fotos.length + ")" : ""))}" data-zoom="${i}" loading="${i ? "lazy" : "eager"}" decoding="async">`).join("")}</div>
        ${varias ? `<button class="f-flecha izq" type="button" data-foto="-1" aria-label="${esc(tr("Foto anterior"))}">${ICONO.ant}</button><button class="f-flecha der" type="button" data-foto="1" aria-label="${esc(tr("Foto siguiente"))}">${ICONO.sig}</button>` : ""}</div>` : "";
      h += `<div class="pildoras"><span>${esc(tr(x.tipo === "fullday" ? "Full day" : "Paquete"))}</span>${x.duracion ? `<span>${esc(x.duracion)}</span>` : ""}${x.destino ? `<span>${esc(x.destino)}</span>` : ""}</div>`;
      if (x.precio > 0) h += `<div class="f-precio"><b>${esc(corto(x.precio))}</b>${x.antes ? `<s>${esc(corto(x.antes))}</s>` : ""}<span>${esc(tr("por persona"))}${x.precioNino > 0 && x.precioNino !== x.precio ? esc(", " + tr("niños") + " " + corto(x.precioNino)) : ""}</span></div>`;
      if (x.desc) h += `<p class="f-desc">${esc(x.desc)}</p>`;
      if (!ag) {
        if (x.libre) h += `<div class="campo"><label for="f-fecha" class="f-t" style="margin:0">${esc(tr("¿Qué día quieres ir?"))}</label><input type="date" id="f-fecha" min="${HOY}" value="${esc(F.fecha)}"></div>`;
        else h += `<fieldset><legend class="f-t">${esc(tr("Elige la fecha"))}</legend><div class="fechas">${x.fechas.map((f) => {
          const sin = fechaAgotada(x, f.iso), q = sin ? "" : quedanTxt(puestos(clavePaquete(x, f.iso)), true);
          return `<button class="fecha-op" type="button" data-fecha="${f.iso}" aria-pressed="${F.fecha === f.iso}"${sin ? " disabled" : ""}><span>${esc(fechaCorta(f.iso))}</span>${sin ? `<small>${esc(tr("Agotada"))}</small>` : q ? `<small>${esc(q)}</small>` : ""}</button>`;
        }).join("")}</div></fieldset>`;
      }
      if (x.incluye.length || x.noIncluye.length) {
        h += `<div class="dos-listas">${x.incluye.length ? `<div><p class="f-t">${esc(tr("Incluye"))}</p><ul class="lista-check">${x.incluye.map((t) => `<li>${ICONO.check}<span>${esc(t)}</span></li>`).join("")}</ul></div>` : ""}
          ${x.noIncluye.length ? `<div><p class="f-t">${esc(tr("No incluye"))}</p><ul class="lista-x">${x.noIncluye.map((t) => `<li>${ICONO.x}<span>${esc(t)}</span></li>`).join("")}</ul></div>` : ""}</div>`;
      }
      if (x.itin.length) h += `<div><p class="f-t">${esc(tr("Itinerario"))}</p><ol class="itin">${x.itin.map((d) => `<li>${d[0] ? `<b>${esc(d[0])}</b>` : ""}${d[1] ? `<span>${esc(d[1])}</span>` : ""}</li>`).join("")}</ol></div>`;
      if (!ag) h += htmlPax(x) + htmlExtras();
      h += htmlTotal(x, ag);
    }
    $("#ficha-b").innerHTML = h;
  }
  function pintarTotalFicha() {
    if (!F) return;
    const x = refDe(F);
    const t = costoItem(itemFicha());
    const st = $("#ficha-b .f-total strong"), sm = $("#ficha-b .f-total small"), sp = $("#ficha-b .f-total > span"), b = $("#reservar b");
    if (sp) sp.textContent = paxTxt(F.adultos, F.ninos);
    if (x && x.precio > 0) { if (st) st.textContent = usd(t); if (sm) sm.textContent = EU.bs(t); if (b) b.textContent = usd(t); }
  }
  function errorFicha(t) { const e = $("#f-error"); if (e) { e.textContent = tr(t); e.hidden = false; } }
  function reservar() {
    if (!F) return;
    const x = refDe(F);
    if (!x) return;
    if (F.t === "p") {
      if (x.libre) {
        const v = ($("#f-fecha") || {}).value || "";
        if (!ISO.test(v) || v < HOY) { errorFicha("Elige el día que quieres ir."); if ($("#f-fecha")) $("#f-fecha").focus(); return; }
        F.fecha = v;
      } else if (!F.fecha) { errorFicha("Elige la fecha del paquete."); return; }
    }
    const it = itemFicha();
    const clave = claveDe(it);
    if (!alcanza(clave, enReserva(clave, F.editando) + pax(it), nombreItem(it))) return;
    // El mismo viaje (misma salida o mismo paquete y fecha) no se repite: se reemplaza
    const previo = F.editando || res.find((r) => r.t === it.t && r.id === it.id && r.fecha === it.fecha);
    if (previo) res.splice(res.indexOf(previo), 1, it); else res.push(it);
    guardar();
    EU.mascotaBrinca();
    F = null;
    pasarAReserva();
  }

  /* ───────── La reserva ───────── */
  function pintarLineas() {
    $("#lineas").innerHTML = res.map((it, i) => {
      const x = refDe(it);
      if (!x) return "";
      const ex = it.extras.map((id) => (EXT_ID.get(id) || {}).nombre).filter(Boolean);
      const t = it.t === "s" ? x.tipo : "paquete";
      const sub = it.t === "s" ? cuandoDe(x) : fechaCorta(it.fecha);
      return `<div class="linea" data-t="${t}"><span class="ic">${ICONO[t]}</span>
        <div><h4>${esc(it.t === "s" ? rutaDe(x) : x.nombre)}</h4><p>${esc(sub)}</p><p>${esc(paxTxt(it.adultos, it.ninos))}${ex.length ? esc(". " + ex.join(", ")) : ""}</p></div>
        <div class="der"><b>${x.precio > 0 ? esc(usd(costoItem(it))) : esc(tr("Por confirmar"))}</b><button class="quitar" type="button" data-editar="${i}" aria-label="${esc(tr("Cambiar") + ": " + nombreItem(it))}">${esc(tr("Cambiar"))}</button><button class="quitar" type="button" data-quitar="${i}" aria-label="${esc(tr("Quitar") + ": " + nombreItem(it))}">${esc(tr("Quitar"))}</button></div></div>`;
    }).join("");
  }
  function pintarCuentas() {
    const filas = res.map((it) => { const x = refDe(it); return `<div><span>${esc(it.t === "s" ? x.oCod + " → " + x.dCod + ", " + paxTxt(it.adultos, it.ninos) : x.nombre)}</span><b>${x.precio > 0 ? esc(usd(costoItem(it))) : esc(tr("Por confirmar"))}</b></div>`; });
    filas.push(`<div class="total"><span>${esc(tr("Total"))}</span><strong class="num">${esc(usd(total()))}${sinPrecio() ? " + …" : ""}</strong></div>`);
    if (EU.tasa() > 0 && total() > 0) filas.push(`<div class="suave"><span>${esc(EU.bs(total()))}</span></div>`);
    if (abono() > 0) {
      filas.push(`<div class="abono"><span>${esc(tr("Para apartar") + " (" + ABONO + " %)")}</span><strong>${esc(usd(abono()))}</strong></div>`);
      filas.push(`<div class="suave"><span>${esc(tr("El resto") + ": " + usd(redondear(total() - abono())) + " " + tr("antes de viajar"))}</span></div>`);
    }
    $("#cuentas").innerHTML = filas.join("");
  }
  function pintarPago() {
    const disp = EU.pagos.disponibles("llevar");
    if (!disp.some((m) => m.id === pago)) pago = "";
    $("#pago").innerHTML = EU.pagos.html("llevar", pago, "pago");
    $("#pago-detalle").innerHTML = pago ? EU.pagos.detalle(pago, abono() || total(), abono() ? tr("Para apartar") : "") : "";
  }
  function pintarHoja() {
    if ($("#hoja").hidden || !$("#reserva-lista").hidden) return;
    const hay = res.length > 0;
    $("#reserva-llena").hidden = !hay;
    $("#reserva-vacia").hidden = hay;
    if (!hay) return;
    pintarLineas();
    $("#campo-doc").hidden = !PIDE_DOC;
    const p = totalPax();
    $("#campo-otros").hidden = p < 2;
    $("#otros-ayuda").textContent = p > 1 ? tr("Son " + p + " pasajeros en total. Escribe el nombre y la cédula de los otros " + (p - 1) + ".") : "";
    pintarPago();
    pintarCuentas();
  }
  function actualizar(saltar) { pintarBarra(!!saltar); pintarHoja(); }

  /* ───────── Barra fija ───────── */
  function pintarBarra(saltar) {
    const hay = res.length > 0;
    const cotizaVisible = COTIZA && !$("#cotiza").hidden && !$("#cotiza").classList.contains("eu-bloque-oculto");
    const escritorio = matchMedia("(min-width: 900px)").matches;
    const mostrar = hay || (cotizaVisible && !escritorio);
    $("#barra").classList.toggle("fuera", !mostrar);
    $("#barra").setAttribute("aria-hidden", String(!mostrar));
    $("#ver-reserva").tabIndex = mostrar ? 0 : -1;
    if (hay) {
      $("#barra-precio").textContent = usd(total()) + (sinPrecio() ? " + …" : "");
      $("#barra-sub").textContent = (res.length === 1 ? nombreItem(res[0]) : res.length + " " + tr("viajes")) + ", " + tr(totalPax() === 1 ? "1 pasajero" : totalPax() + " pasajeros");
      $("#cuenta").hidden = false; $("#cuenta").textContent = res.length;
      $("#ver-txt").textContent = tr("Ver mi reserva");
      $("#ver-reserva").classList.remove("sin-badge");
      $("#ver-reserva").setAttribute("aria-label", tr("Ver mi reserva") + ": " + usd(total()));
    } else {
      $("#barra-precio").textContent = tr("¿No ves tu ruta?");
      $("#barra-sub").textContent = tr("Te buscamos el mejor precio");
      $("#cuenta").hidden = true;
      $("#ver-txt").textContent = tr("Cotiza tu boleto");
      $("#ver-reserva").classList.add("sin-badge");
      $("#ver-reserva").setAttribute("aria-label", tr("Cotiza tu boleto"));
    }
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }
  addEventListener("resize", () => pintarBarra());

  /* ───────── Abrir y cerrar hojas (con «atrás» del teléfono) ───────── */
  let abiertaCon = null, propios = 0;
  const hojas = () => [$("#visor"), $("#ficha"), $("#hoja")];
  function abrir(el, velo) {
    el.hidden = false; if (velo) velo.hidden = false;
    document.body.style.overflow = "hidden";
    try { history.pushState({ euHoja: el.id }, ""); } catch (_) { /* nada */ }
    abiertaCon = abiertaCon || document.activeElement;
    setTimeout(() => { const f = el.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  function cerrar(el, velo, desdeAtras) {
    if (el.hidden) return;
    el.hidden = true;
    if (velo && $("#ficha").hidden && $("#hoja").hidden) velo.hidden = true;
    if (hojas().every((x) => x.hidden)) { document.body.style.overflow = ""; if (abiertaCon && abiertaCon.focus) abiertaCon.focus({ preventScroll: true }); abiertaCon = null; }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === el.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  addEventListener("popstate", () => {
    if (propios > 0) { propios--; return; }
    if (!$("#visor").hidden) cerrar($("#visor"), null, true);
    else if (!$("#ficha").hidden) cerrar($("#ficha"), $("#velo"), true);
    else if (!$("#hoja").hidden) cerrar($("#hoja"), $("#velo"), true);
  });
  // De una hoja a la otra (la ficha y la reserva) sin sumar otro «atrás»
  function pasar(de, a) {
    de.hidden = true;
    a.hidden = false; $("#velo").hidden = false;
    document.body.style.overflow = "hidden";
    try { history.replaceState({ euHoja: a.id }, ""); } catch (_) { /* nada */ }
    setTimeout(() => { const f = a.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  function pasarAReserva() {
    $("#reserva-lista").hidden = true;
    $("#error").hidden = true;
    pasar($("#ficha"), $("#hoja"));
    actualizar(true);
  }
  function abrirReserva() {
    $("#reserva-lista").hidden = true;
    $("#error").hidden = true;
    abrir($("#hoja"), $("#velo"));
    pintarHoja();
  }
  const cerrarFicha = () => { cerrar($("#ficha"), $("#velo")); F = null; };
  const cerrarReserva = () => cerrar($("#hoja"), $("#velo"));

  /* ───────── Enviar la reserva ───────── */
  if (!EU.estado().abierto) { $("#cerrado").textContent = EU.estado().texto + ". " + tr("Puedes mandar tu reserva y te respondemos apenas abramos."); $("#cerrado").hidden = false; }
  if (NOTA_RES) { $("#nota-reserva").textContent = NOTA_RES; $("#nota-reserva").hidden = false; }
  function falta() {
    if (!res.length) return ["Agrega al menos un viaje.", null];
    if (!limpiar($("#cliente").value, 60)) return ["Escribe el nombre de quien viaja.", $("#cliente")];
    if (PIDE_DOC && !limpiar($("#doc").value, 30)) return ["Escribe la cédula o el pasaporte para emitir el boleto.", $("#doc")];
    if (totalPax() > 1 && !limpiar($("#otros").value, 400)) return ["Escribe el nombre de los demás pasajeros.", $("#otros")];
    if (EU.pagos.disponibles("llevar").length && !pago) return ["Elige cómo vas a pagar.", $("#pago input")];
    return null;
  }
  function codigo() {
    const letras = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let azar;
    try { azar = Array.from(crypto.getRandomValues(new Uint8Array(4))); } catch (_) { azar = [0, 0, 0, 0].map(() => Math.floor(Math.random() * 256)); }
    return azar.map((b) => letras[b % letras.length]).join("");
  }
  function lineasViaje(it, i) {
    const x = refDe(it);
    const out = [];
    if (it.t === "s") {
      out.push("*Viaje " + (i + 1) + ":* " + x.origen + " (" + x.oCod + ") → " + x.destino + " (" + x.dCod + ")");
      out.push(TIPOS[x.tipo] + (x.compania ? ", " + x.compania : ""));
      out.push("Sale: " + (x.fecha ? fechaLarga(x.fecha) : "fecha por confirmar") + (x.hm != null ? ", " + hora(x.hm) : ""));
      if (x.llega != null) out.push("Llega: " + hora(x.llega));
      if (x.vuelta) out.push("Regreso: " + fechaLarga(x.vuelta) + (x.hv != null ? ", " + hora(x.hv) : "") + " (ida y vuelta)");
    } else {
      out.push("*Viaje " + (i + 1) + ":* " + x.nombre + (x.duracion ? " (" + x.duracion + ")" : ""));
      out.push("Fecha: " + fechaLarga(it.fecha));
    }
    out.push("Pasajeros: " + paxTxt(it.adultos, it.ninos));
    if (x.precio > 0) {
      out.push("- " + it.adultos + " x adulto " + usd(x.precio) + " = " + usd(it.adultos * x.precio));
      if (it.ninos) out.push("- " + it.ninos + " x niño " + usd(precioNino(x)) + " = " + usd(it.ninos * precioNino(x)));
    } else out.push("- Precio: _por confirmar_");
    it.extras.forEach((id) => {
      const e = EXT_ID.get(id);
      if (!e) return;
      const veces = e.por === "persona" ? pax(it) : 1;
      out.push("- " + e.nombre + (veces > 1 ? " x " + veces : "") + " = " + (e.precio > 0 ? usd(e.precio * veces) : "gratis"));
    });
    if (x.precio > 0) out.push("Subtotal: " + usd(costoItem(it)));
    return out;
  }
  function mensaje(cod) {
    const nota = limpiar($("#notas").value, 200), otros = limpiar($("#otros").value, 400), doc = limpiar($("#doc").value, 30);
    const cuerpo = [];
    res.forEach((it, i) => { cuerpo.push(...lineasViaje(it, i)); cuerpo.push(LINEA); });
    return [
      "*¡Nueva reserva en " + sitio.nombre + "!* ✈️",
      "*Código:* " + cod,
      LINEA,
      "*Titular:* " + limpiar($("#cliente").value, 60),
    ].concat(PIDE_DOC && doc ? ["*Cédula o pasaporte:* " + doc] : [],
      totalPax() > 1 && otros ? ["*Otros pasajeros:* " + otros] : [],
      [LINEA], cuerpo,
      ["*Pasajeros en total:* " + totalPax(), "*Total:* " + EU.conMoneda(total()) + (sinPrecio() ? " + lo que falta por confirmar" : "")],
      abono() > 0 ? ["*Para apartar (" + ABONO + " %):* " + EU.conMoneda(abono())] : [],
      EU.pagos.lineas(pago, abono() || total(), abono() ? "Para apartar en bolívares" : ""),
      [LINEA],
      nota ? ["📝 *Notas:* " + nota, LINEA] : [],
      ["¡Quedo a la espera de la confirmación de los puestos!"]).join("\n");
  }
  function enviar(e) {
    const f = falta();
    if (f) { e.preventDefault(); $("#error").textContent = tr(f[0]); $("#error").hidden = false; if (f[1]) f[1].focus(); return; }
    if (EU.enPanel) { e.preventDefault(); $("#error").textContent = tr("En la vista previa no se envían reservas."); $("#error").hidden = false; return; }
    const usos = res.map((it) => ({ clave: claveDe(it), cantidad: pax(it), nombre: nombreItem(it) })).filter((u) => u.clave && EU.stock.de(u.clave) != null);
    if (!EU.stock.revisar(usos)) { e.preventDefault(); return; }
    const cod = codigo(), url = EU.wa(mensaje(cod));
    e.currentTarget.href = url;
    EU.registrarPedido({
      items: res.map((it) => ({ nombre: nombreItem(it), cantidad: pax(it), precio: pax(it) ? redondear(costoItem(it) / pax(it)) : 0, clave: claveDe(it) })),
      total: total(), tipo: "Reserva", pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, tipo: "llevar", pago,
      pedido: { resumen: res.map((it) => ({ nombre: nombreItem(it), cantidad: pax(it) })), total: total(), datos: { res: res.map((it) => Object.assign({}, it)) } },
    });
    setTimeout(() => mostrarListo(cod, url), 0);
  }
  function mostrarListo(cod, url) {
    $("#reserva-llena").hidden = true;
    const caja = $("#reserva-lista");
    caja.hidden = false;
    caja.innerHTML = `<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu reserva. Toca enviar en el chat para que te confirmemos los puestos.")}</p>
      <p class="codigo">${esc(tr("Código de tu reserva") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${WA_ICONO}<span>${tr("Abrir WhatsApp otra vez")}</span></a>
      <button class="seguir" type="button" id="otra-reserva">${tr("Empezar otra reserva")}</button></div>`;
    $("#otra-reserva").addEventListener("click", () => {
      res = []; $("#notas").value = ""; $("#otros").value = "";
      guardar();
      caja.hidden = true;
      cerrarReserva();
      actualizar();
      toast(tr("Listo para otra reserva"));
    });
  }

  /* ───────── Cotiza tu boleto ───────── */
  $("#cotiza-txt").textContent = limpiar(COT.texto, 200) || tr("¿No ves tu ruta? Dinos a dónde vas y cuándo, y te buscamos el mejor precio.");
  $("#cotiza-txt").hidden = !$("#cotiza-txt").textContent;
  $("#q-transporte").innerHTML = [["", "Lo que salga mejor"]].concat(Object.entries(TIPOS)).map(([id, nom]) => `<option value="${id}">${esc(tr(nom))}</option>`).join("");
  $("#q-ida").min = HOY; $("#q-vuelta").min = HOY;
  $("#q-ida").addEventListener("change", () => { $("#q-vuelta").min = $("#q-ida").value || HOY; });
  if (!COTIZA) { $("#cotiza-pag").hidden = true; $(".libro").classList.add("solo"); $('[data-pestana="cotiza"]').hidden = true; }
  function cotizar(e) {
    const err = $("#q-error");
    const destino = limpiar($("#q-destino").value, 40), ida = $("#q-ida").value, vuelta = $("#q-vuelta").value;
    const fallo = (t, el) => { e.preventDefault(); err.textContent = tr(t); err.hidden = false; if (el) el.focus(); };
    if (!destino) return fallo("Escribe a dónde quieres ir.", $("#q-destino"));
    if (!ISO.test(ida) || ida < HOY) return fallo("Elige la fecha de ida.", $("#q-ida"));
    if (vuelta && vuelta < ida) return fallo("El regreso tiene que ser después de la ida.", $("#q-vuelta"));
    if (EU.enPanel) return fallo("En la vista previa no se envían mensajes.");
    err.hidden = true;
    const a = Math.max(1, Math.min(20, Math.floor(Number($("#q-adultos").value) || 1))), ni = Math.max(0, Math.min(20, Math.floor(Number($("#q-ninos").value) || 0)));
    const t = $("#q-transporte").value, nota = limpiar($("#q-notas").value, 200), origen = limpiar($("#q-origen").value, 40);
    const enlace = e.target.closest("a");
    if (enlace) enlace.href = EU.wa([
      "*Hola, " + sitio.nombre + "* 👋", "Quiero cotizar un boleto:", LINEA,
      origen ? "*Sale de:* " + origen : "", "*Va a:* " + destino, "*Ida:* " + fechaLarga(ida), "*Regreso:* " + (vuelta ? fechaLarga(vuelta) : "solo ida"),
      "*Pasajeros:* " + paxTxt(a, ni), "*Transporte:* " + (TIPOS[t] || "lo que salga mejor"), nota ? "*Notas:* " + nota : "", LINEA, "¡Gracias!",
    ].filter(Boolean).join("\n"));
  }

  /* ───────── Cómo reservar, requisitos y preguntas ───────── */
  if (ABONO === 0 || ABONO === 100) { $("#paso3-t").textContent = tr("Paga y recibe tu boleto"); }
  else $("#paso3-t").textContent = tr("Paga el " + ABONO + " % para apartar tu puesto");
  if (NOTA_RES) $("#paso3").textContent = NOTA_RES;
  const REQ = (Array.isArray(c.requisitos) ? c.requisitos : []).map((r) => limpiar(r && r.nombre, 140)).filter(Boolean).slice(0, 10);
  $("#requisitos").hidden = !REQ.length;
  $("#requisitos-l").innerHTML = REQ.map((t) => `<li>${ICONO.check}<span>${esc(t)}</span></li>`).join("");
  const PREG = (Array.isArray(c.preguntas) ? c.preguntas : []).filter((q) => q && limpiar(q.nombre, 100)).slice(0, 12);
  $("#preguntas").hidden = !PREG.length;
  $("#preguntas-l").innerHTML = PREG.map((q) => `<details><summary>${esc(limpiar(q.nombre, 100))}</summary>${limpiar(q.desc, 400) ? `<p>${esc(limpiar(q.desc, 400))}</p>` : ""}</details>`).join("");

  /* ───────── Preguntar por WhatsApp ───────── */
  function enlacePregunta(e, texto) {
    if (EU.enPanel) { e.preventDefault(); toast(tr("En la vista previa no se envían mensajes.")); return; }
    // El clic llega al documento (delegado): el enlace es el <a> tocado, no e.currentTarget
    const a = e.target.closest("a"); if (a) a.href = EU.wa(texto);
  }
  const hola = "*Hola, " + sitio.nombre + "* 👋";

  /* ───────── Pestañas: la de la sección que se está viendo ───────── */
  const PEST = ["salidas", "paquetes", "cotiza"];
  if (!PAQ.length) $('[data-pestana="paquetes"]').hidden = true;
  function marcarPestana(id) { document.querySelectorAll("[data-pestana]").forEach((a) => a.setAttribute("aria-current", String(a.dataset.pestana === id))); }
  if ("IntersectionObserver" in window) {
    const vistas = new Map();
    const obs = new IntersectionObserver((es) => {
      es.forEach((x) => vistas.set(x.target.id, x.isIntersecting ? x.intersectionRect.height : 0));
      let mejor = "", alto = 0;
      PEST.forEach((id) => { const a = vistas.get(id) || 0; if (a > alto) { alto = a; mejor = id; } });
      if (mejor) marcarPestana(mejor);
    }, { rootMargin: "-60px 0px -35% 0px", threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
    PEST.forEach((id) => { const el = document.getElementById(id); if (el) obs.observe(el); });
  }

  /* ───────── Visor de fotos ───────── */
  function abrirVisor(src, alt) {
    if (!src) return;
    $("#visor-img").src = src; $("#visor-img").alt = alt || "";
    abrir($("#visor"), null);
  }
  function moverFoto(d) {
    const el = $("#f-fotos");
    if (!el) return;
    const i = Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) + d;
    el.scrollTo({ left: Math.max(0, Math.min(el.children.length - 1, i)) * el.clientWidth, behavior: EU.reducido ? "auto" : "smooth" });
  }

  /* ───────── Eventos ───────── */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-salida],[data-paquete],[data-tipo],#quitar-filtro,[data-pax],[data-fecha],[data-foto],[data-zoom],#reservar,[data-quitar],[data-editar],#otro-viaje,[data-cerrar],#velo,#ver-reserva,#visor,#visor-cerrar,[data-preguntar],#cotizar,#otra-pregunta");
    if (!el) return;
    if (el.id === "visor-cerrar" || (el.id === "visor" && e.target === el)) { cerrar($("#visor"), null); return; }
    if (el.id === "velo") { if (!$("#ficha").hidden) cerrarFicha(); else cerrarReserva(); return; }
    if (el.hasAttribute("data-cerrar")) { if (el.closest("#ficha")) cerrarFicha(); else cerrarReserva(); return; }
    if (el.dataset.salida != null) { abrirFicha("s", el.dataset.salida); return; }
    if (el.dataset.paquete != null) { abrirFicha("p", el.dataset.paquete); return; }
    if (el.dataset.tipo != null) { filtroTipo = el.dataset.tipo; pintarFiltros(); pintarSellos(); return; }
    if (el.id === "quitar-filtro") { filtroTipo = ""; filtroDestino = ""; pintarFiltros(); pintarSellos(); return; }
    if (el.dataset.pax && F) {
      const k = el.dataset.pax, d = Number(el.dataset.d) || 0;
      const v = Math.max(k === "adultos" ? 1 : 0, Math.min(20, F[k] + d));
      if (d > 0) { const it = Object.assign(itemFicha(), { [k]: v }); const clave = claveDe(it); if (clave && !(F.t === "p" && !F.fecha) && !alcanza(clave, enReserva(clave, F.editando) + pax(it), nombreItem(it))) return; }
      F[k] = v;
      const fila = el.closest(".paso");
      fila.querySelector("span").textContent = v;
      fila.querySelector('[data-d="-1"]').disabled = v <= (k === "adultos" ? 1 : 0);
      fila.querySelector('[data-d="1"]').disabled = v >= 20;
      pintarTotalFicha();
      return;
    }
    if (el.dataset.fecha != null && F) {
      F.fecha = el.dataset.fecha;
      document.querySelectorAll("#ficha-b [data-fecha]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fecha === F.fecha)));
      const er = $("#f-error"); if (er) er.hidden = true;
      return;
    }
    if (el.dataset.foto != null) { moverFoto(Number(el.dataset.foto)); return; }
    if (el.dataset.zoom != null) { abrirVisor(el.currentSrc || el.src, el.alt); return; }
    if (el.id === "reservar") { reservar(); return; }
    if (el.dataset.quitar != null) { res.splice(Number(el.dataset.quitar), 1); guardar(); actualizar(); if (!res.length) pintarHoja(); return; }
    if (el.dataset.editar != null) {
      const it = res[Number(el.dataset.editar)], x = it && refDe(it);
      if (!x) return;
      F = { t: it.t, id: it.id, fecha: it.fecha, adultos: it.adultos, ninos: it.ninos, extras: new Set(it.extras), editando: it };
      $("#ficha-t").textContent = it.t === "s" ? rutaDe(x) : x.nombre;
      pintarFicha();
      pasar($("#hoja"), $("#ficha"));
      $("#ficha-b").scrollTop = 0;
      return;
    }
    if (el.id === "otro-viaje") { cerrarReserva(); setTimeout(() => { const s = document.getElementById("salidas"); if (s) s.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" }); }, 60); return; }
    if (el.id === "ver-reserva") {
      if (res.length) abrirReserva();
      else { const s = document.getElementById("cotiza"); if (s) s.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" }); setTimeout(() => { const q = $("#q-destino"); if (q) q.focus({ preventScroll: true }); }, 500); }
      return;
    }
    if (el.dataset.preguntar === "agotado" && F) {
      const x = refDe(F);
      enlacePregunta(e, [hola, "Vi que *" + (F.t === "s" ? rutaDe(x) + ", " + cuandoDe(x) : x.nombre) + "* está agotado.", "¿Tienen otra fecha?"].join("\n"));
      return;
    }
    if (el.dataset.preguntar === "salidas") { enlacePregunta(e, [hola, "¿Qué salidas tienen para los próximos días?"].join("\n")); return; }
    if (el.id === "otra-pregunta") { enlacePregunta(e, [hola, "Tengo una pregunta:"].join("\n")); return; }
    if (el.id === "cotizar") { cotizar(e); return; }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "destino") { filtroDestino = e.target.value; pintarSellos(); return; }
    if (e.target.dataset && e.target.dataset.extra != null && F) {
      if (e.target.checked) F.extras.add(e.target.dataset.extra); else F.extras.delete(e.target.dataset.extra);
      pintarTotalFicha();
      return;
    }
    if (e.target.id === "f-fecha" && F) { F.fecha = e.target.value; const er = $("#f-error"); if (er) er.hidden = true; }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("#visor").hidden) cerrar($("#visor"), null);
      else if (!$("#ficha").hidden) cerrarFicha();
      else if (!$("#hoja").hidden) cerrarReserva();
      return;
    }
    if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && e.target.id === "f-fotos") { e.preventDefault(); moverFoto(e.key === "ArrowRight" ? 1 : -1); }
  });
  $("#enviar").addEventListener("click", enviar);
  $("#form").addEventListener("submit", (e) => e.preventDefault());
  $("#cotiza-form").addEventListener("submit", (e) => e.preventDefault());
  $("#cotiza-form").addEventListener("input", () => { $("#q-error").hidden = true; });
  $("#form").addEventListener("change", (e) => {
    if (e.target.name === "pago") { pago = e.target.value; guardar(); $("#error").hidden = true; pintarPago(); }
  });
  $("#form").addEventListener("input", () => { $("#error").hidden = true; });

  let toastT;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1600); }

  /* ───────── Información, pie y arranque ───────── */
  $("#info-l").innerHTML = EU.htmlInfo({ titulo: "Nuestra oficina", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");
  // La zona de lectura del pasaporte (adorno): el nombre de la agencia y el año, en letras de máquina
  const yy = HOY.slice(2, 4);
  $("#mrz").innerHTML = esc(("P<" + (EU.pais && EU.pais.id ? EU.pais.id : "VE") + "<" + MRZ(sitio.nombre) + "<<" + MRZ(tr("Viajes y turismo")) + "<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<").slice(0, 60)) + "<br>" + esc(("RESERVAS<<" + yy + "<<" + MRZ(n.eslogan || "") + "<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<").slice(0, 60));

  textosPropios();
  pintarFiltros();
  pintarSellos();
  pintarVisas();
  pintarBarra(false);
  memoria.rellenar({ nombre: $("#cliente") });
  if (EU.sellos) EU.sellos.montar($("#cliente"), { total }); // la casilla de la tarjeta de sellos, si el dueño la encendió
  memoria.ofrecerRepetir((datos) => {
    if (res.length) return 0;
    let cuantos = 0;
    (Array.isArray(datos && datos.res) ? datos.res : []).forEach((it) => { const v = valido(it); if (v) { res.push(v); cuantos++; } });
    if (!cuantos) return 0;
    guardar();
    actualizar();
    abrirReserva();
    return cuantos;
  });

  // Un enlace con el código de la salida o del paquete (…/#p1) lo abre de una vez: así la agencia comparte un paquete
  function desdeEnlace() {
    let id = "";
    try { id = decodeURIComponent((location.hash || "").slice(1)); } catch (_) { id = ""; }
    if (!id || !$("#ficha").hidden || !$("#hoja").hidden) return;
    if (SAL_ID.has(id)) abrirFicha("s", id);
    else if (PAQ_ID.has(id)) abrirFicha("p", id);
  }
  addEventListener("hashchange", desdeEnlace);
  desdeEnlace();

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Abierto": ["Open", "Aberto", "Aperto"], "Cerrado": ["Closed", "Fechado", "Chiuso"], "Secciones": ["Sections", "Seções", "Sezioni"],
      "Salidas": ["Departures", "Partidas", "Partenze"], "Paquetes": ["Packages", "Pacotes", "Pacchetti"], "Cotiza": ["Quote", "Cotação", "Preventivo"],
      "Próximas salidas": ["Upcoming departures", "Próximas partidas", "Prossime partenze"], "Paquetes y full days": ["Packages and day trips", "Pacotes e passeios de um dia", "Pacchetti e gite di un giorno"],
      "Fechas y horas confirmadas con cada compañía. Toca un sello para reservar.": ["Dates and times confirmed with each carrier. Tap a stamp to book.", "Datas e horários confirmados com cada empresa. Toque num carimbo para reservar.", "Date e orari confermati con ogni compagnia. Tocca un timbro per prenotare."],
      "Toca una visa para ver qué incluye, el itinerario y las fechas.": ["Tap a visa to see what's included, the itinerary and the dates.", "Toque num visto para ver o que inclui, o roteiro e as datas.", "Tocca un visto per vedere cosa include, l'itinerario e le date."],
      "Avión": ["Plane", "Avião", "Aereo"], "Autobús": ["Bus", "Ônibus", "Autobus"], "Ferry o lancha": ["Ferry or boat", "Balsa ou lancha", "Traghetto o barca"], "Van o carro": ["Van or car", "Van ou carro", "Van o auto"],
      "Todas": ["All", "Todas", "Tutte"], "Todos los destinos": ["All destinations", "Todos os destinos", "Tutte le destinazioni"], "Transporte": ["Transport", "Transporte", "Trasporto"], "Destino": ["Destination", "Destino", "Destinazione"],
      "Ida y vuelta": ["Round trip", "Ida e volta", "Andata e ritorno"], "por adulto": ["per adult", "por adulto", "per adulto"], "por persona": ["per person", "por pessoa", "a persona"], "llega": ["arrives", "chega", "arriva"],
      "Fecha por confirmar": ["Date to be confirmed", "Data a confirmar", "Data da confermare"], "Pregunta el precio": ["Ask for the price", "Pergunte o preço", "Chiedi il prezzo"], "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Agotada": ["Sold out", "Esgotada", "Esaurita"],
      "Queda 1 puesto": ["1 seat left", "Resta 1 lugar", "Resta 1 posto"], "Queda 1 cupo": ["1 spot left", "Resta 1 vaga", "Resta 1 posto"], "Ya no hay puestos": ["No seats left", "Não há mais lugares", "Non ci sono più posti"],
      "No hay salidas con ese filtro": ["No departures match that filter", "Não há partidas com esse filtro", "Nessuna partenza con questo filtro"], "Ver todas las salidas": ["See all departures", "Ver todas as partidas", "Vedi tutte le partenze"],
      "Pronto publicamos nuevas salidas": ["New departures coming soon", "Em breve publicamos novas partidas", "Presto pubblichiamo nuove partenze"], "Escríbenos y te decimos qué fechas tenemos.": ["Message us and we'll tell you which dates we have.", "Escreva e diremos quais datas temos.", "Scrivici e ti diciamo quali date abbiamo."],
      "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"], "Preguntar por otra fecha": ["Ask for another date", "Perguntar por outra data", "Chiedi un'altra data"],
      "Paquete": ["Package", "Pacote", "Pacchetto"], "Full day": ["Day trip", "Passeio de um dia", "Gita di un giorno"], "desde": ["from", "a partir de", "da"], "Duración": ["Duration", "Duração", "Durata"], "Fecha": ["Date", "Data", "Data"],
"Tú eliges la fecha": ["You choose the date", "Você escolhe a data", "Scegli tu la data"], "Pregunta por nuevas fechas": ["Ask about new dates", "Pergunte por novas datas", "Chiedi nuove date"],
      "¿Cuántos viajan?": ["How many are traveling?", "Quantos vão viajar?", "Quanti viaggiano?"], "Adultos": ["Adults", "Adultos", "Adulti"], "Niños": ["Children", "Crianças", "Bambini"], "niños": ["children", "crianças", "bambini"], "c/u": ["each", "cada", "cad."],
      "12 años o más": ["12 years or older", "12 anos ou mais", "12 anni o più"], "De 2 a 11 años": ["Ages 2 to 11", "De 2 a 11 anos", "Da 2 a 11 anni"],
      "Un adulto menos": ["One adult less", "Um adulto a menos", "Un adulto in meno"], "Un adulto más": ["One more adult", "Mais um adulto", "Un adulto in più"], "Un niño menos": ["One child less", "Uma criança a menos", "Un bambino in meno"], "Un niño más": ["One more child", "Mais uma criança", "Un bambino in più"],
      "Agrega a tu viaje": ["Add to your trip", "Adicione à sua viagem", "Aggiungi al tuo viaggio"], "(opcional)": ["(optional)", "(opcional)", "(facoltativo)"], "Por persona": ["Per person", "Por pessoa", "A persona"], "Por viaje": ["Per trip", "Por viagem", "A viaggio"], "Gratis": ["Free", "Grátis", "Gratis"],
      "Por confirmar": ["To be confirmed", "A confirmar", "Da confermare"], "Reservar": ["Book", "Reservar", "Prenota"], "Guardar cambios": ["Save changes", "Salvar alterações", "Salva modifiche"],
      "Sale": ["Departs", "Sai", "Parte"], "Llega": ["Arrives", "Chega", "Arriva"], "Regreso": ["Return", "Volta", "Ritorno"], "Servicio": ["Service", "Serviço", "Servizio"], "Equipaje": ["Baggage", "Bagagem", "Bagaglio"], "Puestos": ["Seats", "Lugares", "Posti"],
      "al día siguiente": ["next day", "no dia seguinte", "il giorno dopo"], "Precio de ida y vuelta": ["Round-trip price", "Preço de ida e volta", "Prezzo andata e ritorno"], "Incluye": ["Includes", "Inclui", "Include"], "No incluye": ["Not included", "Não inclui", "Non include"], "Itinerario": ["Itinerary", "Roteiro", "Itinerario"],
      "¿Qué día quieres ir?": ["Which day do you want to go?", "Que dia você quer ir?", "Che giorno vuoi andare?"], "Elige la fecha": ["Choose the date", "Escolha a data", "Scegli la data"], "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"], "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"],
      "Elige el día que quieres ir.": ["Choose the day you want to go.", "Escolha o dia que quer ir.", "Scegli il giorno in cui vuoi andare."], "Elige la fecha del paquete.": ["Choose the package date.", "Escolha a data do pacote.", "Scegli la data del pacchetto."],
      "Tu reserva": ["Your booking", "Sua reserva", "La tua prenotazione"], "Ver mi reserva": ["View my booking", "Ver minha reserva", "Vedi la mia prenotazione"], "Cambiar": ["Change", "Alterar", "Cambia"], "Quitar": ["Remove", "Remover", "Rimuovi"], "+ Agregar otro viaje": ["+ Add another trip", "+ Adicionar outra viagem", "+ Aggiungi un altro viaggio"],
      "Nombre de quien viaja (titular)": ["Traveler's name (main passenger)", "Nome de quem viaja (titular)", "Nome di chi viaggia (titolare)"], "Como sale en la cédula o el pasaporte": ["As shown on the ID or passport", "Como está no documento ou passaporte", "Come sul documento o passaporto"],
      "Cédula o pasaporte": ["ID or passport", "Documento ou passaporte", "Documento o passaporto"], "Los demás pasajeros": ["Other passengers", "Os demais passageiros", "Gli altri passeggeri"], "Nombre y cédula de cada uno": ["Name and ID of each one", "Nome e documento de cada um", "Nome e documento di ciascuno"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: asiento de ventana, viajo con un bebé": ["E.g. window seat, traveling with a baby", "Ex.: janela, viajo com um bebê", "Es.: posto finestrino, viaggio con un neonato"],
      "Total": ["Total", "Total", "Totale"], "Para apartar": ["To hold your seat", "Para reservar", "Per bloccare il posto"], "El resto": ["The rest", "O restante", "Il resto"], "antes de viajar": ["before traveling", "antes de viajar", "prima di partire"],
      "Enviar reserva por WhatsApp": ["Send booking on WhatsApp", "Enviar reserva pelo WhatsApp", "Invia prenotazione su WhatsApp"], "Seguir mirando": ["Keep browsing", "Continuar olhando", "Continua a guardare"], "Cerrar": ["Close", "Fechar", "Chiudi"],
      "Todavía no tienes viajes": ["You don't have any trips yet", "Você ainda não tem viagens", "Non hai ancora viaggi"], "Toca un sello o una visa y elige cuántos viajan.": ["Tap a stamp or a visa and choose how many are traveling.", "Toque num carimbo ou visto e escolha quantos viajam.", "Tocca un timbro o un visto e scegli quanti viaggiano."],
      "Agrega al menos un viaje.": ["Add at least one trip.", "Adicione pelo menos uma viagem.", "Aggiungi almeno un viaggio."], "Escribe el nombre de quien viaja.": ["Enter the traveler's name.", "Escreva o nome de quem viaja.", "Scrivi il nome di chi viaggia."],
      "Escribe la cédula o el pasaporte para emitir el boleto.": ["Enter the ID or passport to issue the ticket.", "Escreva o documento ou passaporte para emitir a passagem.", "Scrivi il documento o passaporto per emettere il biglietto."], "Escribe el nombre de los demás pasajeros.": ["Enter the other passengers' names.", "Escreva o nome dos demais passageiros.", "Scrivi i nomi degli altri passeggeri."],
      "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."], "En la vista previa no se envían reservas.": ["Bookings aren't sent from the preview.", "Na pré-visualização não se enviam reservas.", "Dall'anteprima non si inviano prenotazioni."], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "Puedes mandar tu reserva y te respondemos apenas abramos.": ["You can send your booking and we'll reply as soon as we open.", "Você pode enviar sua reserva e respondemos assim que abrirmos.", "Puoi inviare la prenotazione e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu reserva. Toca enviar en el chat para que te confirmemos los puestos.": ["WhatsApp opened with your booking. Tap send in the chat so we can confirm your seats.", "O WhatsApp abriu com sua reserva. Toque em enviar no chat para confirmarmos os lugares.", "WhatsApp si è aperto con la prenotazione. Tocca invia nella chat per confermare i posti."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otra reserva": ["Start another booking", "Começar outra reserva", "Inizia un'altra prenotazione"], "Listo para otra reserva": ["Ready for another booking", "Pronto para outra reserva", "Pronto per un'altra prenotazione"],
      "¿No ves tu ruta?": ["Don't see your route?", "Não vê sua rota?", "Non vedi la tua tratta?"], "Te buscamos el mejor precio": ["We'll find you the best price", "Buscamos o melhor preço", "Ti troviamo il prezzo migliore"], "Cotiza tu boleto": ["Get a ticket quote", "Cote sua passagem", "Chiedi un preventivo"], "viajes": ["trips", "viagens", "viaggi"], "1 pasajero": ["1 passenger", "1 passageiro", "1 passeggero"],
      "¿No ves tu ruta? Dinos a dónde vas y cuándo, y te buscamos el mejor precio.": ["Don't see your route? Tell us where and when, and we'll find you the best price.", "Não vê sua rota? Diga para onde e quando, e buscamos o melhor preço.", "Non vedi la tua tratta? Dicci dove e quando, e ti troviamo il prezzo migliore."],
      "Sales de": ["From", "Saindo de", "Parti da"], "Vas a": ["To", "Para", "Vai a"], "Ida": ["Departure", "Ida", "Andata"], "Regreso (opcional)": ["Return (optional)", "Volta (opcional)", "Ritorno (facoltativo)"], "Cómo quieres viajar": ["How you want to travel", "Como quer viajar", "Come vuoi viaggiare"], "Algo más (opcional)": ["Anything else (optional)", "Algo mais (opcional)", "Altro (facoltativo)"],
      "Lo que salga mejor": ["Whatever is best", "O que for melhor", "Quello che conviene di più"], "Pedir precio por WhatsApp": ["Ask for a price on WhatsApp", "Pedir preço pelo WhatsApp", "Chiedi il prezzo su WhatsApp"], "Ej: Caracas": ["E.g. Caracas", "Ex.: Caracas", "Es.: Caracas"], "Ej: Bogotá": ["E.g. Bogotá", "Ex.: Bogotá", "Es.: Bogotá"],
      "Ej: viajo con mascota, prefiero en la mañana": ["E.g. traveling with a pet, I prefer mornings", "Ex.: viajo com pet, prefiro de manhã", "Es.: viaggio con un animale, preferisco la mattina"],
      "Escribe a dónde quieres ir.": ["Enter where you want to go.", "Escreva para onde quer ir.", "Scrivi dove vuoi andare."], "Elige la fecha de ida.": ["Choose the departure date.", "Escolha a data de ida.", "Scegli la data di andata."], "El regreso tiene que ser después de la ida.": ["The return must be after the departure.", "A volta tem que ser depois da ida.", "Il ritorno deve essere dopo l'andata."],
      "Cómo reservar": ["How to book", "Como reservar", "Come prenotare"], "Elige tu salida o paquete": ["Choose your departure or package", "Escolha sua partida ou pacote", "Scegli la partenza o il pacchetto"], "Toca el sello o la visa y mira la fecha, la hora y lo que incluye.": ["Tap the stamp or visa and check the date, time and what's included.", "Toque no carimbo ou visto e veja a data, a hora e o que inclui.", "Tocca il timbro o il visto e guarda data, ora e cosa include."],
      "Di cuántos viajan y manda tu reserva": ["Say how many are traveling and send your booking", "Diga quantos viajam e envie sua reserva", "Di' quanti viaggiano e invia la prenotazione"], "Se abre WhatsApp con todo listo. Solo tocas enviar.": ["WhatsApp opens with everything ready. Just tap send.", "O WhatsApp abre com tudo pronto. É só tocar em enviar.", "Si apre WhatsApp con tutto pronto. Tocca solo invia."],
      "Paga para apartar tu puesto": ["Pay to hold your seat", "Pague para reservar seu lugar", "Paga per bloccare il posto"], "Paga y recibe tu boleto": ["Pay and get your ticket", "Pague e receba sua passagem", "Paga e ricevi il biglietto"], "Te confirmamos el puesto y te mandamos el boleto.": ["We confirm your seat and send you the ticket.", "Confirmamos o lugar e enviamos a passagem.", "Ti confermiamo il posto e ti mandiamo il biglietto."],
      "Requisitos para viajar": ["Travel requirements", "Requisitos para viajar", "Requisiti per viaggiare"], "Preguntas frecuentes": ["Frequently asked questions", "Perguntas frequentes", "Domande frequenti"], "¿Otra pregunta? Escríbenos": ["Another question? Message us", "Outra pergunta? Escreva para nós", "Un'altra domanda? Scrivici"],
      "Boletos aéreos, de autobús y ferry con salidas confirmadas con la compañía. Paquetes y full days por todo el país.": ["Plane, bus and ferry tickets with departures confirmed with the carrier. Packages and day trips all over the country.", "Passagens aéreas, de ônibus e balsa com partidas confirmadas com a empresa. Pacotes e passeios de um dia por todo o país.", "Biglietti aerei, di autobus e traghetto con partenze confermate con la compagnia. Pacchetti e gite in tutto il paese."],
      "¿No ves tu ruta? Dinos a dónde vas y cuándo, y te buscamos el mejor precio con las compañías.": ["Don't see your route? Tell us where and when, and we'll find you the best price with the carriers.", "Não vê sua rota? Diga para onde e quando, e buscamos o melhor preço com as empresas.", "Non vedi la tua tratta? Dicci dove e quando, e ti troviamo il prezzo migliore con le compagnie."],
      "Te confirmamos el puesto por WhatsApp y te mandamos el boleto apenas se emita.": ["We confirm your seat on WhatsApp and send you the ticket as soon as it's issued.", "Confirmamos o lugar pelo WhatsApp e enviamos a passagem assim que for emitida.", "Ti confermiamo il posto su WhatsApp e ti mandiamo il biglietto appena emesso."],
      "Vuelo directo": ["Direct flight", "Voo direto", "Volo diretto"], "Bus ejecutivo": ["Executive bus", "Ônibus executivo", "Autobus executive"], "Bus directo": ["Direct bus", "Ônibus direto", "Autobus diretto"], "Avioneta": ["Light aircraft", "Avião de pequeno porte", "Aereo leggero"], "Van ejecutiva": ["Executive van", "Van executiva", "Van executive"],
      "Ferry, pasajero sin vehículo": ["Ferry, foot passenger", "Balsa, passageiro sem veículo", "Traghetto, passeggero senza veicolo"], "3 días y 2 noches": ["3 days, 2 nights", "3 dias e 2 noites", "3 giorni e 2 notti"], "4 días y 3 noches": ["4 days, 3 nights", "4 dias e 3 noites", "4 giorni e 3 notti"], "Un día": ["One day", "Um dia", "Un giorno"],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Nuestra oficina": ["Our office", "Nosso escritório", "Il nostro ufficio"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Foto en grande": ["Large photo", "Foto ampliada", "Foto grande"], "Viajes y turismo": ["Travel and tourism", "Viagens e turismo", "Viaggi e turismo"],
    };
    const PAT = [
      [/^Quedan (\d+) puestos$/, ["$1 seats left", "Restam $1 lugares", "Restano $1 posti"]],
      [/^Quedan (\d+) cupos$/, ["$1 spots left", "Restam $1 vagas", "Restano $1 posti"]],
      [/^Solo quedan (\d+) puestos$/, ["Only $1 seats left", "Só restam $1 lugares", "Restano solo $1 posti"]],
      [/^(\d+) adultos$/, ["$1 adults", "$1 adultos", "$1 adulti"]], [/^1 adulto$/, ["1 adult", "1 adulto", "1 adulto"]],
      [/^(\d+) niños$/, ["$1 children", "$1 crianças", "$1 bambini"]], [/^1 niño$/, ["1 child", "1 criança", "1 bambino"]],
      [/^(\d+) pasajeros$/, ["$1 passengers", "$1 passageiros", "$1 passeggeri"]],
      [/^Paga el (\d+) % para apartar tu puesto$/, ["Pay $1% to hold your seat", "Pague $1% para reservar seu lugar", "Paga il $1% per bloccare il posto"]],
      [/^Son (\d+) pasajeros en total\. Escribe el nombre y la cédula de los otros (\d+)\.$/, ["$1 passengers in total. Enter the name and ID of the other $2.", "São $1 passageiros no total. Escreva o nome e o documento dos outros $2.", "Sono $1 passeggeri in totale. Scrivi nome e documento degli altri $2."]],
      [/^Código de tu reserva: (\w+)$/, ["Your booking code: $1", "Código da sua reserva: $1", "Codice della prenotazione: $1"]],
      [/^(Ver mi reserva|Cambiar|Quitar): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Fotos de (.+)$/, ["Photos of $1", "Fotos de $1", "Foto di $1"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
