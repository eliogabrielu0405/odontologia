/* Plantilla Lavandería («Vidriera del local»). Arriba el toldo y la vidriera con el logo pintado, letras de vinil,
   calcomanías de precio y burbujas que nacen bajo el dedo o el mouse. Adentro, las máquinas dibujadas como frentes
   de lavadora (cuánta ropa cabe, minutos y precio), la calculadora «¿Cuántas máquinas necesito?», el lavado con
   servicio por kilo y por pieza, cómo funciona, fotos del local, preguntas y dónde queda. El pedido sale por
   WhatsApp con las máquinas, los kilos, los extras, cuándo viene el cliente y cómo paga. */
EU.alListo(function (sitio) {
  "use strict";
  const P = (window.EU_PLANTILLAS || {}).lavanderia || {};
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {}, ofrecerRepetir() {} };
  const c = sitio.c;
  const $ = (s) => document.querySelector(s);
  const esc = EU.esc;
  const usd = EU.usd;
  const tr = (s) => (EU.t ? EU.t(s) : s);
  const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const entero = (v, min, max) => Math.max(min, Math.min(max, Math.floor(Number(v) || 0)));
  const LINEA = "----------------------------------------";
  const corto = (v) => (EU.dineroCorto ? EU.dineroCorto(v) : usd(v));
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const ic = (d, w) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONO = {
    franela: ic('<path d="M8.5 3.5 4 6l1.8 4 2.2-1V20h8V9l2.2 1L20 6l-4.5-2.5a3.5 3.5 0 0 1-7 0z"/>'),
    pantalon: ic('<path d="M7 3h10l1.5 18h-4.2L12 10l-2.3 11H5.5z"/><path d="M7 6.5h10"/>'),
    toalla: ic('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M5 15.5h14M5 17.8h14"/>'),
    sabana: ic('<path d="M3.5 8.5c3-2 5-2 8.5 0s5.5 2 8.5 0v9c-3 2-5 2-8.5 0s-5.5-2-8.5 0z"/>'),
    edredon: ic('<rect x="3.5" y="5" width="17" height="14" rx="3"/><path d="M3.5 12h17M12 5v14"/>'),
    prenda: ic('<path d="M12 4a2 2 0 1 1 2 2c-1 0-2 .6-2 1.6V8M12 8l-8.5 6.5c-.7.6-.3 1.5.6 1.5h15.8c.9 0 1.3-.9.6-1.5z"/>'),
    check: ic('<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 10"/>'),
    gota: ic('<path d="M12 3.5s6 6.6 6 10.8a6 6 0 0 1-12 0C6 10.1 12 3.5 12 3.5z"/>'),
    burbujas: ic('<circle cx="9" cy="14" r="5"/><circle cx="16.5" cy="7.5" r="3.5"/><circle cx="18" cy="16" r="2"/>'),
    camion: ic('<path d="M3 6.5h11v9H3zM14 9.5h3.8l3.2 3.3v2.7h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17.5" cy="17" r="2"/>'),
    reloj: ic('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  };
  const WA_ICONO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';
  const iconoPrenda = (nombre) => {
    const t = limpiar(nombre, 40).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (/franel|camis|blus|polo|chemis/.test(t)) return ICONO.franela;
    if (/pantal|jean|short|blue/.test(t)) return ICONO.pantalon;
    if (/toall|pano/.test(t)) return ICONO.toalla;
    if (/saban|mantel|cortin/.test(t)) return ICONO.sabana;
    if (/edred|cobij|manta|colch/.test(t)) return ICONO.edredon;
    return ICONO.prenda;
  };

  /* ───────── Las máquinas ───────── */
  const TIPO_OK = { lavadora: 1, super: 1, secadora: 1 };
  const MAQ = (Array.isArray(c.maquinas) ? c.maquinas : []).filter((m) => m && m.id != null && limpiar(m.nombre, 30)).slice(0, 12).map((m, i) => ({
    id: String(m.id), tipo: TIPO_OK[m.tipo] ? m.tipo : "lavadora", nombre: limpiar(m.nombre, 30), num: i + 1,
    franelas: entero(m.franelas, 0, 200), edredones: entero(m.edredones, 0, 10), capacidad: limpiar(m.capacidad, 60),
    precio: leerPrecio(m.precio), minutos: entero(m.minutos, 0, 240), nota: limpiar(m.nota, 80),
    destacado: !!m.destacado, agotado: !!m.agotado,
  }));
  const MAQ_ID = new Map(MAQ.map((m) => [m.id, m]));
  const lava = (m) => m.tipo !== "secadora";
  // Las prendas de la calculadora: cuántas caben en una carga (la lavadora más pequeña)
  const PRENDAS = (Array.isArray(c.prendas) ? c.prendas : []).filter((p) => p && p.id != null && limpiar(p.nombre, 24)).slice(0, 8).map((p) => ({
    id: String(p.id), nombre: limpiar(p.nombre, 24), porCarga: entero(p.porCarga, 1, 100) || 1,
    kilos: Math.max(0, Math.min(10, Number(p.kilos) || 0)),
  }));
  const lavadoras = MAQ.filter((m) => m.tipo === "lavadora" && m.franelas > 0);
  const C0 = lavadoras.length ? Math.min(...lavadoras.map((m) => m.franelas)) : 12; // franelas de una carga
  const vale = (p) => C0 / p.porCarga; // una prenda, en franelas
  const minus = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const plural = (n, uno, varios) => (n === 1 ? uno : varios);
  function capacidadDe(m) {
    if (m.capacidad) return m.capacidad;
    if (m.tipo === "super" && m.edredones > 0) return tr(m.edredones === 1 ? "Cabe 1 edredón matrimonial" : "Caben " + m.edredones + " edredones matrimoniales");
    if (!m.franelas) return "";
    const [a, b] = PRENDAS;
    const parte = (p) => Math.floor(m.franelas / vale(p) + 1e-9) + " " + minus(p.nombre);
    const txt = a ? parte(a) + (b ? " " + tr("o") + " " + parte(b) : "") : m.franelas + " " + tr("franelas");
    return (m.tipo === "secadora" ? tr("Seca hasta") : tr("Caben")) + " " + txt;
  }
  const maxFranelas = Math.max(1, ...MAQ.map((m) => m.franelas));

  /* ───────── Servicio, piezas, extras y domicilio ───────── */
  const S = c.servicio || {};
  const SERV = S.activo !== false && leerPrecio(S.precioKilo) > 0;
  const PKILO = leerPrecio(S.precioKilo);
  const MINIMO = entero(S.minimo, 0, 50);
  const PIEZAS = (Array.isArray(c.piezas) ? c.piezas : []).filter((p) => p && p.id != null && limpiar(p.nombre, 40)).slice(0, 16)
    .map((p) => ({ id: String(p.id), nombre: limpiar(p.nombre, 40), precio: leerPrecio(p.precio), nota: limpiar(p.nota, 60), agotado: !!p.agotado }));
  const PZ_ID = new Map(PIEZAS.map((p) => [p.id, p]));
  let kiloSel = Math.max(1, MINIMO);
  const EXT = (Array.isArray(c.extras) ? c.extras : []).filter((x) => x && x.id != null && limpiar(x.nombre, 30)).slice(0, 10)
    .map((x) => ({ id: String(x.id), nombre: limpiar(x.nombre, 30), precio: leerPrecio(x.precio), por: x.por === "pedido" ? "pedido" : "carga" }));
  const EXT_ID = new Map(EXT.map((x) => [x.id, x]));
  const D = c.domicilio || {};
  const DOMI = !!D.activo;
  const PDOMI = leerPrecio(D.precio);

  /* ───────── El pedido (se guarda en este teléfono mientras lo arma) ───────── */
  const CLAVE = "eu:lavanderia:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const vacio = () => ({ m: {}, kilos: 0, p: {}, extras: [], entrega: "local", dia: "hoy", fecha: "" });
  function validar(x) {
    const out = vacio();
    if (!x || typeof x !== "object") return out;
    Object.keys(x.m || {}).forEach((id) => { const m = MAQ_ID.get(id); const n = entero(x.m[id], 0, 20); if (m && !m.agotado && n) out.m[id] = n; });
    if (SERV) out.kilos = entero(x.kilos, 0, 100);
    if (out.kilos && out.kilos < Math.max(1, MINIMO)) out.kilos = Math.max(1, MINIMO);
    Object.keys(x.p || {}).forEach((id) => { const p = PZ_ID.get(id); const n = entero(x.p[id], 0, 20); if (p && !p.agotado && n) out.p[id] = n; });
    out.extras = (Array.isArray(x.extras) ? x.extras : []).map(String).filter((id, i, a) => EXT_ID.has(id) && a.indexOf(id) === i);
    out.entrega = x.entrega === "domicilio" && DOMI ? "domicilio" : "local";
    out.dia = ["hoy", "manana", "otro"].includes(x.dia) ? x.dia : "hoy";
    out.fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(x.fecha || "")) && x.fecha >= EU.hoyISO() ? x.fecha : "";
    return out;
  }
  const guardado = ss.leer(CLAVE) || {};
  let ped = validar(guardado.ped);
  let pago = guardado.pago || (memoria.datos() || {}).pago || "";
  const guardar = () => ss.poner(CLAVE, { ped, pago });

  const lavadas = () => Object.keys(ped.m).reduce((s, id) => s + (lava(MAQ_ID.get(id)) ? ped.m[id] : 0), 0);
  const hayServicio = () => ped.kilos > 0 || Object.keys(ped.p).length > 0;
  const hayAlgo = () => Object.keys(ped.m).length > 0 || hayServicio();
  const extrasVisibles = () => EXT.filter((x) => (x.por === "carga" ? lavadas() > 0 : hayAlgo()));
  const domicilio = () => DOMI && hayServicio() && ped.entrega === "domicilio";
  const kilosCobrados = () => (ped.kilos ? Math.max(ped.kilos, MINIMO) : 0);
  const costoKilos = () => redondear(kilosCobrados() * PKILO);
  function lineasCosto() {
    const out = [];
    Object.keys(ped.m).forEach((id) => { const m = MAQ_ID.get(id); if (m) out.push({ nombre: m.nombre, cantidad: ped.m[id], precio: m.precio, total: redondear(m.precio * ped.m[id]) }); });
    if (ped.kilos) out.push({ nombre: tr("Lavado por kilo") + " (" + ped.kilos + " kg)", cantidad: 1, precio: costoKilos(), total: costoKilos() });
    Object.keys(ped.p).forEach((id) => { const p = PZ_ID.get(id); if (p) out.push({ nombre: p.nombre, cantidad: ped.p[id], precio: p.precio, total: redondear(p.precio * ped.p[id]) }); });
    extrasVisibles().filter((x) => ped.extras.includes(x.id)).forEach((x) => {
      const n = x.por === "carga" ? lavadas() : 1;
      out.push({ nombre: x.nombre, cantidad: n, precio: x.precio, total: redondear(x.precio * n) });
    });
    if (domicilio()) out.push({ nombre: tr("Buscar y llevar"), cantidad: 1, precio: PDOMI, total: PDOMI });
    return out;
  }
  const total = () => redondear(lineasCosto().reduce((s, l) => s + l.total, 0));
  const piezasTotal = () => Object.keys(ped.m).reduce((s, id) => s + ped.m[id], 0) + Object.keys(ped.p).reduce((s, id) => s + ped.p[id], 0) + (ped.kilos ? 1 : 0);

  /* ───────── La vidriera ───────── */
  const n = c.negocio;
  const PORT = c.portada || {};
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const portadaTxt = limpiar(PORT.texto, 120);
  if (portadaTxt) { $("#portada-txt").textContent = portadaTxt; $("#portada-txt").hidden = false; }
  const fotoDetras = EU.url(PORT.foto) || "";
  if (fotoDetras) $("#detras").src = fotoDetras; else $("#detras").remove();
  const logo = EU.url(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  else $("#logo").textContent = sitio.nombre.replace(/^(lavander[ií]a|lavado|lavamatic|lavaseco)\s+(de\s+)?/i, "").trim().charAt(0).toUpperCase() || "L";
  const LETREROS = (Array.isArray(PORT.letreros) ? PORT.letreros : []).map((x) => limpiar(x, 32)).filter(Boolean).slice(0, 3);
  const icLetrero = [ICONO.burbujas, ICONO.gota, ICONO.edredon];
  if (LETREROS.length) {
    $("#letreros").innerHTML = LETREROS.map((t, i) => `<li>${icLetrero[i]}<span>${esc(t)}</span></li>`).join("");
    $("#letreros").hidden = false;
  }
  // Las calcomanías de precio: el lavado más barato y el precio por kilo
  const baratas = MAQ.filter((m) => lava(m) && !m.agotado && m.precio > 0).map((m) => m.precio);
  const calcos = [];
  if (baratas.length) calcos.push(`<p class="calco"><span><small>${esc(tr("Lavado desde"))}</small><b class="num">${esc(corto(Math.min(...baratas)))}</b></span></p>`);
  if (SERV) calcos.push(`<p class="calco${calcos.length ? " dos" : ""}"><span><small>${esc(tr("Por kilo"))}</small><b class="num">${esc(corto(PKILO))}</b></span></p>`);
  if (calcos.length) { $("#calcos").innerHTML = calcos.join(""); $("#calcos").hidden = false; }
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado .largo").textContent = e.texto;
    $("#estado .corto").textContent = tr(e.abierto ? "Abierto" : "Cerrado");
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* ───────── Las máquinas: frentes de lavadora ───────── */
  const TEE = "M-12 -8l7-5h10l7 5-4 7-3-2v15h-10v-15l-3 2z"; // una franela, centrada en 0,0
  function puertaSVG(m) {
    if (m.tipo === "secadora") {
      let pts = "";
      for (let r = 0; r < 3; r++) for (let k = 0; k < 10 + r * 6; k++) { const a = (k / (10 + r * 6)) * Math.PI * 2, d = 18 + r * 12; pts += `<circle cx="${(50 + Math.cos(a) * d).toFixed(1)}" cy="${(50 + Math.sin(a) * d).toFixed(1)}" r="1.6"/>`; }
      return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" style="fill:var(--puerta-2)"/><g style="fill:var(--puerta)">${pts}</g>
        <path d="${TEE}" transform="translate(58 58) rotate(28) scale(1.5)" style="fill:var(--agua);stroke:var(--vidrio);stroke-width:1.2;stroke-linejoin:round"/>
        <path d="M32 30v12q0 6 6 6h6" transform="rotate(-20 38 40)" style="fill:none;stroke:var(--toldo);stroke-width:7;stroke-linecap:round;stroke-linejoin:round"/></svg>`;
    }
    if (m.tipo === "super") {
      return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" style="fill:var(--puerta)"/><path d="M0 52q25-8 50 0t50 0v48H0z" style="fill:var(--puerta-2)"/>
        <g transform="rotate(-14 50 58)"><rect x="20" y="40" width="60" height="36" rx="8" style="fill:var(--papel);stroke:var(--agua);stroke-width:4"/><path d="M20 58h60M40 40v36M60 40v36" style="stroke:var(--agua);stroke-width:2.5;stroke-dasharray:4 4"/></g>
        <g style="fill:none;stroke:#fff;stroke-width:2.4"><circle cx="70" cy="22" r="5"/><circle cx="80" cy="34" r="3"/><circle cx="62" cy="30" r="2.2"/></g></svg>`;
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" style="fill:var(--puerta)"/><path d="M0 56q25-8 50 0t50 0v44H0z" style="fill:var(--puerta-2)"/>
      <path d="${TEE}" transform="translate(44 64) rotate(-22) scale(1.55)" style="fill:var(--agua);stroke:var(--vidrio);stroke-width:1.2;stroke-linejoin:round"/>
      <path d="M62 50v12q0 6 6 6h6" transform="rotate(24 68 60)" style="fill:none;stroke:var(--toldo);stroke-width:7;stroke-linecap:round;stroke-linejoin:round"/>
      <g style="fill:none;stroke:#fff;stroke-width:2.4"><circle cx="70" cy="28" r="5"/><circle cx="80" cy="40" r="3"/><circle cx="62" cy="38" r="2.2"/></g></svg>`;
  }
  function htmlControl(cant, attr, id, nombre, deshab) {
    if (deshab) return `<button class="agregar" type="button" disabled>${esc(tr("Fuera de servicio"))}</button>`;
    const i = ` data-id="${esc(id)}"`;
    if (!cant) return `<button class="agregar" type="button" ${attr}="1"${i} aria-label="${esc(tr("Agregar") + ": " + nombre)}">${esc(tr("Agregar"))}</button>`;
    return `<div class="paso"><button type="button" ${attr}="-1"${i} aria-label="${esc(tr("Uno menos") + ": " + nombre)}">−</button><span aria-live="polite">${cant}</span><button class="mas" type="button" ${attr}="1"${i} aria-label="${esc(tr("Uno más") + ": " + nombre)}"${cant >= 20 ? " disabled" : ""}>+</button></div>`;
  }
  function pintarMaquinas() {
    $("#maquinas-l").innerHTML = MAQ.map((m) => {
      const d = (0.5 + 0.3 * (m.franelas || maxFranelas * 0.6) / maxFranelas).toFixed(2);
      const cap = capacidadDe(m);
      return `<article class="maq${m.agotado ? " fuera" : ""}" data-t="${m.tipo}" data-maq-card="${esc(m.id)}" style="--d:${d}">
        ${m.destacado && !m.agotado ? `<span class="pedida">${esc(tr("La más pedida"))}</span>` : ""}
        <div class="maq-panel"><b class="maq-num">${esc(tr("Nº") + " " + m.num)}</b><span class="maq-perilla" aria-hidden="true"></span><span class="maq-luz" aria-hidden="true"></span></div>
        <div class="maq-puerta">${puertaSVG(m)}</div>
        ${m.precio > 0 ? `<span class="precio-calco num" aria-hidden="true"><span>${esc(corto(m.precio))}<small>${esc(tr("el ciclo"))}</small></span></span>` : ""}
        <h3>${esc(m.nombre)}</h3>
        ${cap ? `<p class="cap">${m.tipo === "super" && m.edredones && !m.capacidad ? ICONO.edredon : iconoPrenda(PRENDAS[0] ? PRENDAS[0].nombre : "franela")}<span>${esc(cap)}</span></p>` : ""}
        ${m.minutos ? `<p class="maq-min">${esc(m.minutos + " " + tr("minutos"))}${m.precio > 0 ? `<span class="largo">, ${esc(usd(m.precio) + " " + tr("el ciclo"))}</span>` : ""}</p>` : ""}
        ${m.nota ? `<p class="maq-nota">${esc(m.nota)}</p>` : ""}
        ${m.agotado ? `<p class="maq-nota"><b>${esc(tr("Fuera de servicio"))}</b></p>` : ""}
        <div class="maq-pie">${htmlControl(ped.m[m.id] || 0, "data-maq", m.id, m.nombre, m.agotado)}</div>
      </article>`;
    }).join("");
    const ext = EXT.filter((x) => x.precio > 0);
    $("#tambien").hidden = !ext.length;
    $("#tambien").innerHTML = ext.length ? esc(tr("También tenemos")) + ": " + ext.map((x) => `<span><b>${esc(x.nombre)}</b> ${esc(corto(x.precio))} ${esc(tr(x.por === "carga" ? "por lavada" : "por pedido"))}</span>`).join("") : "";
  }

  /* ───────── ¿Cuántas máquinas necesito? ───────── */
  let calc = {}; // { idPrenda: cantidad, edredones: n }
  let secar = true;
  const supers = MAQ.filter((m) => m.tipo === "super" && !m.agotado && m.edredones > 0);
  const secadora = MAQ.filter((m) => m.tipo === "secadora" && !m.agotado).sort((a, b) => b.franelas - a.franelas)[0] || null;
  const usables = lavadoras.filter((m) => !m.agotado);
  function calcular() {
    let U = PRENDAS.reduce((s, p) => s + (calc[p.id] || 0) * vale(p), 0);
    const E = calc.edredones || 0;
    const lista = new Map();
    const sumar = (m, k) => { if (k > 0) lista.set(m.id, (lista.get(m.id) || 0) + k); };
    let sinMaquina = false;
    if (E) {
      const sp = supers.slice().sort((a, b) => (a.precio / a.edredones) - (b.precio / b.edredones))[0];
      if (sp) sumar(sp, Math.ceil(E / sp.edredones)); else U += E * C0;
    }
    if (U > 0) {
      if (!usables.length) sinMaquina = true;
      else {
        // La combinación más barata de lavadoras que cubre toda la ropa (en medias franelas)
        const T = Math.ceil(U * 2 - 1e-9), caps = usables.map((m) => m.franelas * 2);
        const peso = (m) => (m.precio > 0 ? m.precio : 0) + 0.001;
        const best = new Float64Array(T + 1), elige = new Int16Array(T + 1);
        for (let x = 1; x <= T; x++) {
          best[x] = Infinity;
          usables.forEach((m, i) => { const v = peso(m) + best[Math.max(0, x - caps[i])]; if (v < best[x] - 1e-9) { best[x] = v; elige[x] = i; } });
        }
        for (let x = T; x > 0;) { const i = elige[x]; sumar(usables[i], 1); x = Math.max(0, x - caps[i]); }
      }
    }
    // Secadoras: cada carga lavada pasa por la secadora (una carga grande puede necesitar dos)
    let sec = 0;
    if (secar && secadora) {
      lista.forEach((k, id) => { const m = MAQ_ID.get(id); const cap = secadora.franelas || m.franelas || 1; sec += k * Math.max(1, Math.ceil((m.franelas || cap) / cap - 1e-9)); });
      sumar(secadora, sec);
    }
    const maquinas = [...lista].map(([id, k]) => ({ m: MAQ_ID.get(id), k })).sort((a, b) => (lava(b.m) - lava(a.m)) || (b.m.franelas - a.m.franelas));
    const costo = redondear(maquinas.reduce((s, x) => s + x.m.precio * x.k, 0));
    const kilos = PRENDAS.reduce((s, p) => s + (calc[p.id] || 0) * p.kilos, 0) + E * 2.5;
    return { maquinas, costo, kilos: Math.round(kilos * 10) / 10, vacio: U <= 0 && !E, sinMaquina };
  }
  function pintarCalc() {
    const sec = $("#calculadora");
    if (!PRENDAS.length || (!usables.length && !supers.length)) { sec.hidden = true; return; }
    $("#cabe").innerHTML = PRENDAS.map((p) => `<div>${iconoPrenda(p.nombre)}<b class="num">${p.porCarga}</b><span>${esc(p.nombre)}</span></div>`).join("")
      + (supers[0] ? `<div>${ICONO.edredon}<b class="num">${supers[0].edredones}</b><span>${esc(tr("Edredones en la súper"))}</span></div>` : "");
    const fila = (id, nombre, sub, cant) => `<div class="prenda"><span><b>${esc(nombre)}</b><small>${esc(sub)}</small></span>
      <div class="paso"><button type="button" data-calc="${esc(id)}" data-d="-1" aria-label="${esc(tr("Uno menos") + ": " + nombre)}"${cant ? "" : " disabled"}>−</button><span aria-live="polite">${cant}</span><button class="mas" type="button" data-calc="${esc(id)}" data-d="1" aria-label="${esc(tr("Uno más") + ": " + nombre)}"${cant >= 99 ? " disabled" : ""}>+</button></div></div>`;
    $("#prendas").innerHTML = PRENDAS.map((p) => fila(p.id, p.nombre, tr(p.porCarga + " = 1 carga"), calc[p.id] || 0)).join("")
      + (supers[0] ? fila("edredones", tr("Edredones matrimoniales"), tr(supers[0].edredones + " = 1 súper lavadora"), calc.edredones || 0) : "");
    $("#secar-caja").hidden = !secadora;
    pintarResultado();
  }
  function mini(m) {
    const fill = m.tipo === "secadora" ? "var(--toldo)" : "var(--agua)";
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="3" width="30" height="34" rx="5" style="fill:#fff"/><path d="M5 10h30" style="stroke:var(--vidrio);stroke-width:1.5;stroke-opacity:.3"/><circle cx="20" cy="23" r="${m.tipo === "super" ? 10 : 8.5}" style="fill:${fill}"/><circle cx="20" cy="23" r="${m.tipo === "super" ? 10 : 8.5}" style="fill:none;stroke:var(--vidrio);stroke-width:2"/><circle cx="11" cy="6.6" r="1.6" style="fill:var(--vidrio)"/></svg>`;
  }
  let ultimo = null;
  function pintarResultado() {
    const r = calcular();
    ultimo = r;
    const caja = $("#resultado");
    if (r.vacio) {
      caja.innerHTML = `<div class="res-in"><h3>${esc(tr("Lo que necesitas"))}</h3><p class="res-vacio">${esc(tr("Suma tu ropa con los botones + y aquí ves qué máquinas usar y cuánto pagas."))}</p></div>`;
      return;
    }
    const kiloTxt = SERV && r.kilos > 0 ? (() => { const k = Math.max(MINIMO, Math.ceil(r.kilos)); return `<p class="res-kilo">${esc(tr("O te la lavamos nosotros: unos"))} <b>${esc(k + " kg")}</b>, ${esc(tr("cerca de"))} <b>${esc(usd(redondear(k * PKILO)))}</b>.</p>`; })() : "";
    caja.innerHTML = `<div class="res-in"><h3>${esc(tr("Lo que necesitas"))}</h3>
      ${r.sinMaquina ? `<p class="res-vacio">${esc(tr("Pregúntanos por WhatsApp qué máquina te conviene."))}</p>` : `<div class="res-maqs">${r.maquinas.map((x) => `<span class="res-maq">${mini(x.m)}<span><b class="num">${x.k}</b> ${esc(x.m.nombre)}</span></span>`).join("")}</div>`}
      ${r.costo > 0 ? `<div class="res-total"><span>${esc(tr("Pagas en máquinas"))}</span><div><strong class="num">${esc(usd(r.costo))}</strong>${EU.tasa() > 0 ? `<small>${esc(EU.bs(r.costo))}</small>` : ""}</div></div>` : ""}
      ${r.maquinas.length ? `<button class="calc-agregar" type="button" id="calc-agregar">${esc(tr("Agregar estas máquinas al pedido"))}</button>` : ""}
      ${kiloTxt}${kiloTxt ? `<button class="calc-kilo" type="button" id="calc-kilo">${esc(tr("Mejor que me la laven"))}</button>` : ""}</div>`;
  }

  /* ───────── Lavado con servicio ───────── */
  function pintarServicio() {
    const hayPiezas = PIEZAS.length > 0;
    $("#servicio").hidden = !SERV && !hayPiezas;
    $("#kilo").hidden = !SERV;
    if (SERV) {
      const inc = (Array.isArray(S.incluye) ? S.incluye : []).map((x) => limpiar(x, 30)).filter(Boolean).slice(0, 6);
      const tiempo = limpiar(S.tiempo, 40), txt = limpiar(S.texto, 200);
      const k = ped.kilos || Math.max(1, MINIMO);
      $("#kilo").innerHTML = `<div class="kilo-precio"><p class="calco"><span><small>${esc(tr("El kilo"))}</small><b class="num">${esc(corto(PKILO))}</b></span></p>
          <p>${esc(tr("Lavado, secado y doblado"))}${tiempo || MINIMO ? `<small>${esc([tiempo, MINIMO ? tr("Mínimo " + MINIMO + " kg") : ""].filter(Boolean).join(". "))}</small>` : ""}</p></div>
        ${inc.length ? `<ul class="incluye">${inc.map((t) => `<li>${ICONO.check}<span>${esc(t)}</span></li>`).join("")}</ul>` : ""}
        ${txt ? `<p class="kilo-txt">${esc(txt)}</p>` : ""}
        <div class="kilo-arma">
          <div class="kilo-fila"><span><b>${esc(tr("¿Cuántos kilos traes?"))}</b><small>${esc(tr("Se confirma al pesarla"))}</small></span>
            <div class="paso"><button type="button" data-kilos="-1" aria-label="${esc(tr("Un kilo menos"))}"${k <= Math.max(1, MINIMO) ? " disabled" : ""}>−</button><span class="num" id="kilos-n" aria-live="polite">${k} kg</span><button class="mas" type="button" data-kilos="1" aria-label="${esc(tr("Un kilo más"))}"${k >= 100 ? " disabled" : ""}>+</button></div></div>
          <button class="kilo-agregar" type="button" id="kilo-agregar"></button>
        </div>`;
      kiloSel = k;
      kiloBoton();
    }
    $("#piezas-caja").hidden = !hayPiezas && !DOMI;
    $("#piezas-caja h3").hidden = !hayPiezas;
    $("#piezas").innerHTML = PIEZAS.map((p) => `<div class="pieza${p.agotado ? " fuera" : ""}"><div><b>${esc(p.nombre)}</b>${p.nota ? `<small>${esc(p.nota)}</small>` : ""}</div>
      <span class="pz-precio num">${p.precio > 0 ? esc(corto(p.precio)) : ""}</span><div class="pz-ctrl">${htmlControl(ped.p[p.id] || 0, "data-pieza", p.id, p.nombre, p.agotado)}</div></div>`).join("");
    $("#domicilio").hidden = !DOMI;
    if (DOMI) $("#domicilio").innerHTML = `${ICONO.camion}<div><b>${esc(tr("Buscamos y llevamos tu ropa"))}${PDOMI > 0 ? " " + esc("+" + corto(PDOMI)) : " " + esc(tr("gratis"))}</b><span>${esc(limpiar(D.texto, 80) || tr("Pídelo al mandar tu pedido."))}</span></div>`;
  }
  // El botón de los kilos con su precio: «Agregar al pedido ($4,50)»
  const kiloBoton = () => { const b = $("#kilo-agregar"); if (b) b.innerHTML = `${esc(tr(ped.kilos ? "Actualizar en mi pedido" : "Agregar al pedido"))} <span class="num">(${esc(usd(redondear(Math.max(kiloSel, MINIMO) * PKILO)))})</span>`; };

  /* ───────── Cómo funciona ───────── */
  if (!MAQ.length && SERV) { $("#paso3-t").textContent = tr("Déjanos la ropa o te la buscamos"); }
  else if (MAQ.length && !SERV && !PIEZAS.length) { $("#paso3-t").textContent = tr("Ven a lavar"); $("#paso3").textContent = tr("Tu máquina te espera. Si hay cola, te avisamos."); }

  /* ───────── Fotos del local ───────── */
  const FOTOS = (Array.isArray((c.local || {}).fotos) ? c.local.fotos : []).map((u) => EU.url(u)).filter(Boolean).slice(0, 8);
  $("#fotos").hidden = !FOTOS.length;
  $("#fotos-l").innerHTML = FOTOS.map((u, i) => `<button type="button" data-zoom="${esc(u)}" aria-label="${esc(tr("Ver foto") + " " + (i + 1))}"><img src="${esc((EU.miniatura || EU.url)(u))}" alt="" loading="lazy" decoding="async"></button>`).join("");
  document.querySelector(".flechas").hidden = FOTOS.length < 2;
  function moverFotos(d) {
    const el = $("#fotos-l"), b = el.querySelector("button");
    if (!b) return;
    el.scrollBy({ left: d * (b.getBoundingClientRect().width + 12), behavior: EU.reducido ? "auto" : "smooth" });
  }

  /* ───────── Preguntas e información ───────── */
  const PREG = (Array.isArray(c.preguntas) ? c.preguntas : []).filter((q) => q && limpiar(q.nombre, 100)).slice(0, 12);
  $("#preguntas").hidden = !PREG.length;
  $("#preguntas-l").innerHTML = PREG.map((q) => `<details><summary>${esc(limpiar(q.nombre, 100))}</summary>${limpiar(q.desc, 400) ? `<p>${esc(limpiar(q.desc, 400))}</p>` : ""}</details>`).join("");
  $("#info-l").innerHTML = EU.htmlInfo({ titulo: "El local", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pin-txt").textContent = limpiar(n.direccion, 60) || sitio.nombre;
  $("#pie-nombre").textContent = sitio.nombre;
  $("#pie").textContent = dir;
  if (EU.tasa() > 0) $("#pie").append(dir ? document.createElement("br") : "", "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  /* ───────── La hoja del pedido ───────── */
  const nombreLinea = (l) => (l.cantidad > 1 ? l.cantidad + " x " : "") + l.nombre;
  function pintarLineas() {
    const filas = [];
    Object.keys(ped.m).forEach((id) => {
      const m = MAQ_ID.get(id); if (!m) return;
      filas.push(`<div class="linea"><span class="l-ic">${mini(m)}</span><div><h4>${esc(m.nombre)}</h4><p>${esc([capacidadDe(m), m.minutos ? m.minutos + " " + tr("minutos") : ""].filter(Boolean).join(". "))}</p></div>
        <div class="l-ctrl">${htmlControl(ped.m[id], "data-maq", id, m.nombre, false)}<b>${m.precio > 0 ? esc(usd(m.precio * ped.m[id])) : esc(tr("Por confirmar"))}</b></div></div>`);
    });
    if (ped.kilos) filas.push(`<div class="linea"><span class="l-ic">${ICONO.gota}</span><div><h4>${esc(tr("Lavado por kilo"))}</h4><p>${esc(tr("Unos") + " " + ped.kilos + " kg" + (MINIMO > ped.kilos ? ". " + tr("Mínimo " + MINIMO + " kg") : "") + ". " + tr("Se confirma al pesarla"))}</p></div>
      <div class="l-ctrl"><div class="paso"><button type="button" data-kl="-1" aria-label="${esc(tr("Un kilo menos"))}">−</button><span class="num" aria-live="polite">${ped.kilos} kg</span><button class="mas" type="button" data-kl="1" aria-label="${esc(tr("Un kilo más"))}"${ped.kilos >= 100 ? " disabled" : ""}>+</button></div><b>${esc(usd(costoKilos()))}</b></div></div>`);
    Object.keys(ped.p).forEach((id) => {
      const p = PZ_ID.get(id); if (!p) return;
      filas.push(`<div class="linea"><span class="l-ic">${iconoPrenda(p.nombre)}</span><div><h4>${esc(p.nombre)}</h4>${p.nota ? `<p>${esc(p.nota)}</p>` : ""}</div>
        <div class="l-ctrl">${htmlControl(ped.p[id], "data-pieza", id, p.nombre, false)}<b>${p.precio > 0 ? esc(usd(p.precio * ped.p[id])) : esc(tr("Por confirmar"))}</b></div></div>`);
    });
    $("#lineas").innerHTML = filas.join("");
  }
  function pintarExtras() {
    const ex = extrasVisibles();
    $("#extras-caja").hidden = !ex.length;
    $("#extras").innerHTML = ex.map((x) => `<label class="opcion"><input type="checkbox" data-extra="${esc(x.id)}"${ped.extras.includes(x.id) ? " checked" : ""}><i aria-hidden="true"></i><span>${esc(x.nombre)}<small>${esc(x.por === "carga" ? tr(lavadas() === 1 ? "Para 1 lavada" : "Para " + lavadas() + " lavadas") : tr("Una vez por pedido"))}</small></span><b>${x.precio > 0 ? "+" + esc(corto(x.precio * (x.por === "carga" ? lavadas() : 1))) : esc(tr("Gratis"))}</b></label>`).join("");
    const conEntrega = DOMI && hayServicio();
    $("#entrega-caja").hidden = !conEntrega;
    if (!conEntrega) ped.entrega = "local";
    $("#entrega").innerHTML = conEntrega ? [["local", tr("La llevo yo al local"), "", tr("Gratis")], ["domicilio", tr("Búsquenla en mi casa"), limpiar(D.texto, 80), PDOMI > 0 ? "+" + corto(PDOMI) : tr("Gratis")]]
      .map(([v, t, s, p]) => `<label class="opcion"><input type="radio" name="entrega" value="${v}"${ped.entrega === v ? " checked" : ""}><i aria-hidden="true"></i><span>${esc(t)}${s ? `<small>${esc(s)}</small>` : ""}</span><b>${esc(p)}</b></label>`).join("") : "";
    $("#campo-dir").hidden = !domicilio();
    $("#cuando-t").textContent = tr(domicilio() ? "¿Cuándo la buscamos?" : Object.keys(ped.m).length ? "¿Cuándo vienes?" : "¿Cuándo la traes?");
    const dias = [["hoy", tr("Hoy")], ["manana", tr("Mañana")], ["otro", tr("Otro día")]];
    $("#dias").innerHTML = dias.map(([v, t]) => `<button class="dia" type="button" data-dia="${v}" aria-pressed="${ped.dia === v}">${esc(t)}</button>`).join("")
      + (ped.dia === "otro" ? `<input type="date" id="fecha" min="${EU.hoyISO()}" value="${esc(ped.fecha)}" aria-label="${esc(tr("Elige el día"))}">` : "");
  }
  function pintarCuentas() {
    const filas = lineasCosto().map((l) => `<div><span>${esc(nombreLinea(l))}</span><b>${l.precio > 0 ? esc(usd(l.total)) : esc(tr("Por confirmar"))}</b></div>`);
    filas.push(`<div class="total"><span>${esc(tr("Total"))}</span><strong class="num">${esc(usd(total()))}</strong></div>`);
    if (EU.tasa() > 0 && total() > 0) filas.push(`<div class="suave"><span>${esc(EU.bs(total()))}</span></div>`);
    if (ped.kilos) filas.push(`<div class="suave"><span>${esc(tr("El lavado por kilo se confirma al pesar la ropa"))}</span></div>`);
    $("#cuentas").innerHTML = filas.join("");
  }
  const tipoPago = () => (domicilio() ? "delivery" : "llevar");
  function pintarPago() {
    const disp = EU.pagos.disponibles(tipoPago());
    if (!disp.some((m) => m.id === pago)) pago = "";
    $("#pago").innerHTML = EU.pagos.html(tipoPago(), pago, "pago");
    $("#pago-detalle").innerHTML = pago ? EU.pagos.detalle(pago, total()) : "";
  }
  function pintarHoja() {
    if ($("#hoja").hidden || !$("#pedido-listo").hidden) return;
    const hay = hayAlgo();
    $("#pedido-lleno").hidden = !hay;
    $("#pedido-vacio").hidden = hay;
    if (!hay) return;
    pintarLineas();
    pintarExtras();
    pintarPago();
    pintarCuentas();
  }
  function actualizar(saltar) {
    guardar();
    pintarMaquinas();
    pintarServicio();
    pintarBarra(!!saltar);
    pintarHoja();
  }

  /* ───────── Barra fija ───────── */
  let fachadaVisible = true;
  function pintarBarra(saltar) {
    const hay = hayAlgo();
    const escritorio = matchMedia("(min-width: 900px)").matches;
    const mostrar = hay || (!escritorio && !fachadaVisible);
    $("#barra").classList.toggle("fuera", !mostrar);
    $("#barra").setAttribute("aria-hidden", String(!mostrar));
    $("#ver-pedido").tabIndex = mostrar ? 0 : -1;
    if (hay) {
      $("#barra-precio").textContent = usd(total());
      const k = piezasTotal();
      $("#barra-sub").textContent = tr(k === 1 ? "1 servicio en tu pedido" : k + " servicios en tu pedido");
      $("#cuenta").hidden = false; $("#cuenta").textContent = k;
      $("#ver-txt").textContent = tr("Ver mi pedido");
      $("#ver-pedido").classList.remove("sin-badge");
      $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + ": " + usd(total()));
    } else {
      $("#barra-precio").textContent = tr("¿Tienes dudas?");
      $("#barra-sub").textContent = tr("Te respondemos por WhatsApp");
      $("#cuenta").hidden = true;
      $("#ver-txt").textContent = tr("Escríbenos");
      $("#ver-pedido").classList.add("sin-badge");
      $("#ver-pedido").setAttribute("aria-label", tr("Escríbenos por WhatsApp"));
    }
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }
  addEventListener("resize", () => pintarBarra());
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { es.forEach((x) => { fachadaVisible = x.isIntersecting; }); pintarBarra(); }, { threshold: 0.15 }).observe($(".fachada"));
  }

  /* ───────── Abrir y cerrar (con «atrás» del teléfono) ───────── */
  let abiertaCon = null, propios = 0;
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
    if (velo) velo.hidden = true;
    if ($("#visor").hidden && $("#hoja").hidden) { document.body.style.overflow = ""; if (abiertaCon && abiertaCon.focus) abiertaCon.focus({ preventScroll: true }); abiertaCon = null; }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === el.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  addEventListener("popstate", () => {
    if (propios > 0) { propios--; return; }
    if (!$("#visor").hidden) cerrar($("#visor"), null, true);
    else if (!$("#hoja").hidden) cerrar($("#hoja"), $("#velo"), true);
  });
  function abrirPedido() {
    $("#pedido-listo").hidden = true;
    $("#error").hidden = true;
    abrir($("#hoja"), $("#velo"));
    pintarHoja();
  }
  const cerrarPedido = () => cerrar($("#hoja"), $("#velo"));

  /* ───────── Enviar el pedido ───────── */
  if (!EU.estado().abierto) { $("#cerrado").textContent = EU.estado().texto + ". " + tr("Puedes mandar tu pedido y te respondemos apenas abramos."); $("#cerrado").hidden = false; }
  function falta() {
    if (!hayAlgo()) return ["Agrega una máquina o el lavado por kilo.", null];
    if (ped.dia === "otro" && !ped.fecha) return ["Elige el día.", $("#fecha")];
    if (domicilio() && !limpiar($("#direccion").value, 200)) return ["Escribe la dirección para buscar la ropa.", $("#direccion")];
    if (!limpiar($("#cliente").value, 60)) return ["Escribe tu nombre.", $("#cliente")];
    if (EU.pagos.disponibles(tipoPago()).length && !pago) return ["Elige cómo vas a pagar.", $("#pago input")];
    return null;
  }
  function codigo() {
    const letras = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let azar;
    try { azar = Array.from(crypto.getRandomValues(new Uint8Array(4))); } catch (_) { azar = [0, 0, 0, 0].map(() => Math.floor(Math.random() * 256)); }
    return azar.map((b) => letras[b % letras.length]).join("");
  }
  const idioma = () => ({ en: "en-US", pt: "pt-BR", it: "it-IT" }[EU.idioma] || "es-VE");
  const fechaLarga = (iso) => { try { const [y, m, d] = iso.split("-").map(Number); return new Intl.DateTimeFormat(idioma(), { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(new Date(Date.UTC(y, m - 1, d, 12))); } catch (_) { return iso; } };
  const cuandoTxt = () => (ped.dia === "otro" ? fechaLarga(ped.fecha) : ped.dia === "manana" ? "mañana" : "hoy") + (limpiar($("#hora").value, 20) ? ", " + limpiar($("#hora").value, 20) : "");
  function mensaje(cod) {
    const nota = limpiar($("#notas").value, 200);
    const cuerpo = lineasCosto().map((l) => "- " + (l.cantidad > 1 ? l.cantidad + " x " : "") + l.nombre + (l.precio > 0 ? " = " + usd(l.total) : " (_por confirmar_)"));
    const quien = domicilio() ? "*Buscar la ropa en:* " + limpiar($("#direccion").value, 200) : hayServicio() && !Object.keys(ped.m).length ? "*Entrega:* la llevo yo al local" : "";
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 🫧",
      "*Código:* " + cod,
      LINEA,
      "*Nombre:* " + limpiar($("#cliente").value, 60),
      "*" + (domicilio() ? "Cuándo buscarla" : Object.keys(ped.m).length ? "Cuándo voy" : "Cuándo la llevo") + ":* " + cuandoTxt(),
    ].concat(quien ? [quien] : [], [LINEA], cuerpo,
      ped.kilos ? ["_El lavado por kilo se confirma al pesar la ropa._"] : [],
      [LINEA, "*Total:* " + EU.conMoneda(total())],
      EU.pagos.lineas(pago, total()),
      [LINEA],
      nota ? ["📝 *Notas:* " + nota, LINEA] : [],
      ["¡Gracias!"]).join("\n");
  }
  function enviar(e) {
    const f = falta();
    if (f) { e.preventDefault(); $("#error").textContent = tr(f[0]); $("#error").hidden = false; if (f[1]) f[1].focus(); return; }
    if (EU.enPanel) { e.preventDefault(); $("#error").textContent = tr("En la vista previa no se envían pedidos."); $("#error").hidden = false; return; }
    const cod = codigo(), url = EU.wa(mensaje(cod));
    e.currentTarget.href = url;
    const ls = lineasCosto();
    EU.registrarPedido({ items: ls.map((l) => ({ nombre: l.nombre, cantidad: l.cantidad, precio: l.precio })), total: total(), tipo: domicilio() ? "Delivery" : "En el local", pago });
    memoria.recordar({
      nombre: $("#cliente").value, tipo: domicilio() ? "delivery" : "llevar", pago, direccion: domicilio() ? $("#direccion").value : undefined,
      pedido: { resumen: ls.map((l) => ({ nombre: l.nombre, cantidad: l.cantidad })), total: total(), datos: { ped: JSON.parse(JSON.stringify(ped)) } },
    });
    setTimeout(() => mostrarListo(cod, url), 0);
  }
  function mostrarListo(cod, url) {
    $("#pedido-lleno").hidden = true;
    const caja = $("#pedido-listo");
    caja.hidden = false;
    caja.innerHTML = `<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te confirmemos.")}</p>
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${WA_ICONO}<span>${tr("Abrir WhatsApp otra vez")}</span></a>
      <button class="seguir" type="button" id="otro-pedido">${tr("Empezar otro pedido")}</button></div>`;
    $("#otro-pedido").addEventListener("click", () => {
      ped = vacio(); $("#notas").value = ""; $("#hora").value = "";
      caja.hidden = true;
      cerrarPedido();
      actualizar();
      toast(tr("Listo para otro pedido"));
    });
  }

  /* ───────── Preguntar por WhatsApp ───────── */
  const hola = "*Hola, " + sitio.nombre + "* 👋";
  function enlacePregunta(e, texto) {
    if (EU.enPanel) { e.preventDefault(); toast(tr("En la vista previa no se envían mensajes.")); return; }
    const a = e.target.closest("a"); if (a) a.href = EU.wa(texto);
  }
  function abrirChat(texto) {
    if (EU.enPanel) { toast(tr("En la vista previa no se envían mensajes.")); return; }
    const a = document.createElement("a");
    a.href = EU.wa(texto); a.target = "_blank"; a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ───────── Visor de fotos ───────── */
  function abrirVisor(src) {
    if (!src) return;
    $("#visor-img").src = src; $("#visor-img").alt = tr("Foto del local");
    abrir($("#visor"), null);
  }

  /* ───────── Eventos ───────── */
  const cambiar = (obj, id, d) => { const v = entero((obj[id] || 0) + d, 0, 20); if (v) obj[id] = v; else delete obj[id]; };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-maq],[data-pieza],[data-calc],[data-kilos],[data-kl],[data-dia],[data-zoom],[data-mover],#reiniciar,#calc-agregar,#calc-kilo,#kilo-agregar,#otro,[data-cerrar],#velo,#ver-pedido,#visor,#visor-cerrar,#hero-wa,#otra-pregunta");
    if (!el) return;
    if (el.id === "visor-cerrar" || (el.id === "visor" && e.target === el)) { cerrar($("#visor"), null); return; }
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.dataset.maq != null) {
      const m = MAQ_ID.get(el.dataset.id);
      if (!m || m.agotado) return;
      const d = Number(el.dataset.maq);
      cambiar(ped.m, m.id, d);
      actualizar(d > 0);
      if (d > 0 && ped.m[m.id] === 1) toast(tr("Agregada") + ": " + m.nombre);
      return;
    }
    if (el.dataset.pieza != null) {
      const p = PZ_ID.get(el.dataset.id);
      if (!p || p.agotado) return;
      const d = Number(el.dataset.pieza);
      cambiar(ped.p, p.id, d);
      actualizar(d > 0);
      return;
    }
    if (el.dataset.calc != null) {
      const id = el.dataset.calc, d = Number(el.dataset.d) || 0;
      calc[id] = Math.max(0, Math.min(99, (calc[id] || 0) + d));
      const fila = el.closest(".paso");
      fila.querySelector("span").textContent = calc[id];
      fila.querySelector('[data-d="-1"]').disabled = calc[id] <= 0;
      fila.querySelector('[data-d="1"]').disabled = calc[id] >= 99;
      pintarResultado();
      return;
    }
    if (el.id === "reiniciar") { calc = {}; pintarCalc(); return; }
    if (el.id === "calc-agregar" && ultimo) {
      ultimo.maquinas.forEach((x) => { if (!x.m.agotado) ped.m[x.m.id] = Math.min(20, (ped.m[x.m.id] || 0) + x.k); });
      actualizar(true);
      toast(tr("Máquinas agregadas a tu pedido"));
      return;
    }
    if (el.id === "calc-kilo" && ultimo) {
      ped.kilos = Math.min(100, Math.max(Math.max(1, MINIMO), Math.ceil(ultimo.kilos)));
      actualizar(true);
      toast(tr("Lavado por kilo agregado"));
      return;
    }
    if (el.dataset.kilos != null) {
      kiloSel = Math.max(Math.max(1, MINIMO), Math.min(100, kiloSel + Number(el.dataset.kilos)));
      $("#kilos-n").textContent = kiloSel + " kg";
      el.parentNode.querySelector('[data-kilos="-1"]').disabled = kiloSel <= Math.max(1, MINIMO);
      el.parentNode.querySelector('[data-kilos="1"]').disabled = kiloSel >= 100;
      kiloBoton();
      return;
    }
    if (el.id === "kilo-agregar") { const nuevo = !ped.kilos; ped.kilos = kiloSel; actualizar(true); toast(tr(nuevo ? "Lavado por kilo agregado" : "Kilos actualizados")); return; }
    if (el.dataset.kl != null) {
      const v = ped.kilos + Number(el.dataset.kl);
      ped.kilos = v < Math.max(1, MINIMO) ? 0 : Math.min(100, v);
      if (ped.kilos) kiloSel = ped.kilos;
      actualizar();
      return;
    }
    if (el.dataset.dia != null) { ped.dia = el.dataset.dia; if (ped.dia !== "otro") ped.fecha = ""; guardar(); pintarExtras(); $("#error").hidden = true; if (ped.dia === "otro") { const f = $("#fecha"); if (f) f.focus(); } return; }
    if (el.dataset.zoom != null) { abrirVisor(el.dataset.zoom); return; }
    if (el.dataset.mover != null) { moverFotos(Number(el.dataset.mover)); return; }
    if (el.id === "otro") { cerrarPedido(); setTimeout(() => { const s = document.getElementById("maquinas"); if (s) s.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" }); }, 60); return; }
    if (el.id === "ver-pedido") { if (hayAlgo()) abrirPedido(); else abrirChat([hola, "Tengo una pregunta sobre la lavandería:"].join("\n")); return; }
    if (el.id === "hero-wa") { enlacePregunta(e, [hola, "Quiero lavar mi ropa. ¿Me dan información?"].join("\n")); return; }
    if (el.id === "otra-pregunta") { enlacePregunta(e, [hola, "Tengo una pregunta:"].join("\n")); return; }
  });
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.id === "secar") { secar = t.checked; pintarResultado(); return; }
    if (t.dataset && t.dataset.extra != null) {
      const id = t.dataset.extra;
      ped.extras = ped.extras.filter((x) => x !== id);
      if (t.checked) ped.extras.push(id);
      guardar(); pintarBarra(); pintarCuentas(); pintarPago();
      return;
    }
    if (t.name === "entrega") { ped.entrega = t.value === "domicilio" ? "domicilio" : "local"; guardar(); pintarBarra(); pintarHoja(); return; }
    if (t.id === "fecha") { ped.fecha = /^\d{4}-\d{2}-\d{2}$/.test(t.value) && t.value >= EU.hoyISO() ? t.value : ""; guardar(); $("#error").hidden = true; }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (!$("#visor").hidden) cerrar($("#visor"), null); else if (!$("#hoja").hidden) cerrarPedido(); return; }
    if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && e.target.id === "fotos-l") { e.preventDefault(); moverFotos(e.key === "ArrowRight" ? 1 : -1); }
  });
  $("#enviar").addEventListener("click", enviar);
  $("#form").addEventListener("submit", (e) => e.preventDefault());
  $("#form").addEventListener("change", (e) => {
    if (e.target.name === "pago") { pago = e.target.value; guardar(); $("#error").hidden = true; pintarPago(); }
  });
  $("#form").addEventListener("input", () => { $("#error").hidden = true; });

  let toastT;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1600); }

  /* ───────── Burbujas en la vidriera ─────────
     Nacen bajo el dedo o el mouse y suben con un leve vaivén. Al abrir la página sube una tanda desde abajo
     (el único movimiento que no pide nadie). Se apagan con «reducir movimiento» y fuera de la pantalla. */
  function burbujas() {
    const cv = $("#burbujas"), caja = $("#vidrio");
    if (!cv || !cv.getContext || EU.reducido) { if (cv) cv.remove(); return; }
    const ctx = cv.getContext("2d");
    const TOPE = 70;
    let W = 0, H = 0, dpr = 1, lista = [], corriendo = false, visible = true, ultX = -99, ultY = -99;
    function medir() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = caja.clientWidth; H = caja.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function nueva(x, y, grande) {
      if (lista.length >= TOPE) lista.shift();
      const r = (grande ? 10 : 5) + Math.random() * (grande ? 22 : 14);
      lista.push({ x, y, r, vy: 0.45 + Math.random() * 0.9 + (12 / r) * 0.15, fase: Math.random() * 6.28, amp: 0.25 + Math.random() * 0.55, vida: 0, max: 160 + Math.random() * 160, h: Math.random() * 360 });
    }
    function dibujar(b, a) {
      ctx.globalAlpha = a;
      const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.1, b.x, b.y, b.r);
      g.addColorStop(0, "rgba(255,255,255,0.02)"); g.addColorStop(0.8, "rgba(255,255,255,0.06)"); g.addColorStop(1, "rgba(255,255,255,0.22)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
      // El borde tornasol: tres arcos de colores que giran con la burbuja
      ctx.lineWidth = Math.max(1, b.r * 0.08);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = "hsla(" + ((b.h + i * 120 + b.vida) % 360) + ",85%,78%,0.85)";
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, b.fase + i * 2.094, b.fase + i * 2.094 + 2.2); ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = Math.max(1.2, b.r * 0.1); ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r * 0.66, 3.6, 4.4); ctx.stroke();
    }
    function paso() {
      if (!visible || !lista.length) { corriendo = false; ctx.clearRect(0, 0, W, H); return; }
      ctx.clearRect(0, 0, W, H);
      lista = lista.filter((b) => {
        b.vida++;
        b.y -= b.vy;
        b.x += Math.sin(b.fase + b.vida * 0.045) * b.amp;
        const a = Math.min(1, b.vida / 12) * Math.min(1, (b.max - b.vida) / 40);
        if (a <= 0 || b.y < -b.r * 2) return false;
        dibujar(b, a);
        return true;
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(paso);
    }
    const arrancar = () => { if (!corriendo && visible) { corriendo = true; requestAnimationFrame(paso); } };
    function enPunto(cx, cy, cuantas, grande) {
      const r = caja.getBoundingClientRect();
      const x = cx - r.left, y = cy - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      for (let i = 0; i < cuantas; i++) nueva(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 12, grande);
      arrancar();
    }
    function mover(cx, cy) {
      if (Math.hypot(cx - ultX, cy - ultY) < 16) return;
      ultX = cx; ultY = cy;
      enPunto(cx, cy, 1 + (Math.random() < 0.35 ? 1 : 0), false);
    }
    caja.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.pointerType === "pen") mover(e.clientX, e.clientY); }, { passive: true });
    caja.addEventListener("pointerdown", (e) => enPunto(e.clientX, e.clientY, 6, true), { passive: true });
    caja.addEventListener("touchmove", (e) => { const t = e.touches[0]; if (t) mover(t.clientX, t.clientY); }, { passive: true });
    medir();
    addEventListener("resize", medir);
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) arrancar(); }).observe(caja);
    // La tanda de bienvenida: sube desde el borde de abajo de la vidriera
    for (let i = 0; i < 16; i++) setTimeout(() => { nueva(W * (0.08 + Math.random() * 0.84), H + 10 + Math.random() * 30, i % 3 === 0); arrancar(); }, 250 + i * 110);
  }

  /* ───────── Arranque ───────── */
  textosPropios();
  pintarMaquinas();
  pintarCalc();
  pintarServicio();
  pintarBarra(false);
  burbujas();
  memoria.rellenar({ nombre: $("#cliente"), direccion: $("#direccion") });
  if (EU.sellos) EU.sellos.montar($("#cliente"), { total: () => redondear(total() - (domicilio() ? PDOMI : 0)) }); // la casilla de la tarjeta de sellos, si el dueño la encendió
  memoria.ofrecerRepetir((datos) => {
    if (hayAlgo()) return 0;
    const v = validar(datos && datos.ped);
    const cuantos = Object.keys(v.m).length + Object.keys(v.p).length + (v.kilos ? 1 : 0);
    if (!cuantos) return 0;
    ped = Object.assign(v, { dia: "hoy", fecha: "" });
    actualizar();
    abrirPedido();
    return cuantos;
  });

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const T = {
      "Abierto": ["Open", "Aberto", "Aperto"], "Cerrado": ["Closed", "Fechado", "Chiuso"],
      "Pide por WhatsApp": ["Order on WhatsApp", "Peça pelo WhatsApp", "Ordina su WhatsApp"], "Ver precios": ["See prices", "Ver preços", "Vedi prezzi"],
      "Lavado desde": ["Wash from", "Lavagem a partir de", "Lavaggio da"], "Por kilo": ["Per kilo", "Por quilo", "Al chilo"], "El kilo": ["Per kilo", "O quilo", "Al chilo"],
      "Lava tú mismo": ["Do it yourself", "Lave você mesmo", "Lava da te"], "Elige la máquina según cuánta ropa traes. Pagas por cada ciclo.": ["Pick the machine by how much laundry you bring. You pay per cycle.", "Escolha a máquina conforme a quantidade de roupa. Você paga por ciclo.", "Scegli la macchina in base a quanti panni porti. Paghi a ciclo."],
      "Nº": ["No.", "Nº", "N."], "el ciclo": ["per cycle", "o ciclo", "a ciclo"], "minutos": ["minutes", "minutos", "minuti"], "La más pedida": ["Most popular", "A mais pedida", "La più richiesta"],
      "Fuera de servicio": ["Out of order", "Fora de serviço", "Fuori servizio"], "Agregar": ["Add", "Adicionar", "Aggiungi"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"],
      "Caben": ["Fits", "Cabem", "Contiene"], "Seca hasta": ["Dries up to", "Seca até", "Asciuga fino a"], "o": ["or", "ou", "o"], "franelas": ["T-shirts", "camisetas", "magliette"],
      "Cabe 1 edredón matrimonial": ["Fits 1 double comforter", "Cabe 1 edredom de casal", "Contiene 1 piumone matrimoniale"],
      "También tenemos": ["We also have", "Também temos", "Abbiamo anche"], "por lavada": ["per wash", "por lavagem", "a lavaggio"], "por pedido": ["per order", "por pedido", "a ordine"],
      "¿Cuántas máquinas necesito?": ["How many machines do I need?", "Quantas máquinas eu preciso?", "Quante macchine mi servono?"],
      "Cuenta tu ropa y te decimos qué máquinas usar y cuánto pagas. No hace falta pesarla.": ["Count your clothes and we'll tell you which machines to use and what you'll pay. No need to weigh them.", "Conte suas roupas e dizemos quais máquinas usar e quanto paga. Não precisa pesar.", "Conta i tuoi capi e ti diciamo quali macchine usare e quanto paghi. Non serve pesarli."],
      "Reiniciar": ["Reset", "Reiniciar", "Azzera"], "En una carga caben:": ["One load fits:", "Em uma carga cabem:", "In un carico entrano:"], "También voy a secar": ["I'll dry too", "Também vou secar", "Asciugo anche"],
      "Edredones en la súper": ["Comforters in the jumbo", "Edredons na super", "Piumoni nella super"], "Edredones matrimoniales": ["Double comforters", "Edredons de casal", "Piumoni matrimoniali"],
      "Lo que necesitas": ["What you need", "O que você precisa", "Quello che ti serve"], "Suma tu ropa con los botones + y aquí ves qué máquinas usar y cuánto pagas.": ["Add your clothes with the + buttons and see which machines to use and what you'll pay.", "Some suas roupas com os botões + e veja quais máquinas usar e quanto paga.", "Aggiungi i capi con i pulsanti + e vedi quali macchine usare e quanto paghi."],
      "Pagas en máquinas": ["You pay for machines", "Você paga em máquinas", "Paghi di macchine"], "Agregar estas máquinas al pedido": ["Add these machines to my order", "Adicionar essas máquinas ao pedido", "Aggiungi queste macchine all'ordine"],
      "O te la lavamos nosotros: unos": ["Or we wash it for you: about", "Ou nós lavamos: cerca de", "Oppure la laviamo noi: circa"], "cerca de": ["about", "cerca de", "circa"], "Mejor que me la laven": ["I'd rather you wash it", "Prefiro que lavem", "Preferisco che la laviate voi"],
      "Pregúntanos por WhatsApp qué máquina te conviene.": ["Ask us on WhatsApp which machine suits you.", "Pergunte pelo WhatsApp qual máquina convém.", "Chiedici su WhatsApp quale macchina ti conviene."],
      "Te la lavamos nosotros": ["We wash it for you", "Nós lavamos para você", "La laviamo noi"], "Déjala aquí y te la entregamos lavada, seca y doblada.": ["Drop it off and we'll hand it back washed, dried and folded.", "Deixe aqui e entregamos lavada, seca e dobrada.", "Lasciala qui e te la restituiamo lavata, asciutta e piegata."],
      "Lavado, secado y doblado": ["Washed, dried and folded", "Lavada, seca e dobrada", "Lavato, asciugato e piegato"], "¿Cuántos kilos traes?": ["How many kilos are you bringing?", "Quantos quilos você traz?", "Quanti chili porti?"], "Se confirma al pesarla": ["Confirmed when weighed", "Confirmado ao pesar", "Si conferma alla pesata"],
      "Un kilo menos": ["One kilo less", "Um quilo a menos", "Un chilo in meno"], "Un kilo más": ["One more kilo", "Mais um quilo", "Un chilo in più"], "Agregar al pedido": ["Add to order", "Adicionar ao pedido", "Aggiungi all'ordine"], "Actualizar en mi pedido": ["Update my order", "Atualizar no pedido", "Aggiorna l'ordine"],
      "Por pieza": ["Per item", "Por peça", "A capo"], "Buscamos y llevamos tu ropa": ["We pick up and deliver your laundry", "Buscamos e entregamos sua roupa", "Ritiriamo e consegniamo i tuoi capi"], "gratis": ["free", "grátis", "gratis"], "Pídelo al mandar tu pedido.": ["Ask for it when you send your order.", "Peça ao enviar seu pedido.", "Chiedilo quando invii l'ordine."],
      "Cómo funciona": ["How it works", "Como funciona", "Come funziona"], "Elige tu máquina o el lavado por kilo": ["Choose your machine or wash by the kilo", "Escolha sua máquina ou a lavagem por quilo", "Scegli la macchina o il lavaggio al chilo"],
      "Usa la calculadora si no sabes cuántas máquinas necesitas.": ["Use the calculator if you're not sure how many machines you need.", "Use a calculadora se não souber quantas máquinas precisa.", "Usa il calcolatore se non sai quante macchine ti servono."],
      "Manda tu pedido por WhatsApp": ["Send your order on WhatsApp", "Envie seu pedido pelo WhatsApp", "Invia l'ordine su WhatsApp"], "Se abre el chat con todo escrito. Solo tocas enviar.": ["The chat opens with everything written. Just tap send.", "O chat abre com tudo escrito. É só tocar em enviar.", "La chat si apre con tutto scritto. Tocca solo invia."],
      "Ven a lavar o déjanos la ropa": ["Come wash or drop off your laundry", "Venha lavar ou deixe a roupa", "Vieni a lavare o lasciaci i capi"], "Te avisamos por WhatsApp cuando esté lista.": ["We'll message you on WhatsApp when it's ready.", "Avisamos pelo WhatsApp quando estiver pronta.", "Ti avvisiamo su WhatsApp quando è pronta."],
      "Ven a lavar": ["Come wash", "Venha lavar", "Vieni a lavare"], "Tu máquina te espera. Si hay cola, te avisamos.": ["Your machine is waiting. If there's a line, we'll let you know.", "Sua máquina espera. Se houver fila, avisamos.", "La tua macchina ti aspetta. Se c'è coda, ti avvisiamo."], "Déjanos la ropa o te la buscamos": ["Drop off your laundry or we'll pick it up", "Deixe a roupa ou buscamos", "Lasciaci i capi o li ritiriamo"],
      "El local": ["Our place", "O local", "Il locale"], "Fotos del local": ["Photos of the place", "Fotos do local", "Foto del locale"], "Foto del local": ["Photo of the place", "Foto do local", "Foto del locale"], "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"], "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"],
      "Preguntas frecuentes": ["Frequently asked questions", "Perguntas frequentes", "Domande frequenti"], "¿Otra pregunta? Escríbenos": ["Another question? Message us", "Outra pergunta? Escreva para nós", "Un'altra domanda? Scrivici"], "Dónde estamos": ["Where we are", "Onde estamos", "Dove siamo"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"],
      "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "¿Tienes dudas?": ["Any questions?", "Tem dúvidas?", "Hai domande?"], "Te respondemos por WhatsApp": ["We reply on WhatsApp", "Respondemos pelo WhatsApp", "Ti rispondiamo su WhatsApp"], "Escríbenos": ["Message us", "Escreva", "Scrivici"], "Escríbenos por WhatsApp": ["Message us on WhatsApp", "Escreva pelo WhatsApp", "Scrivici su WhatsApp"],
      "1 servicio en tu pedido": ["1 service in your order", "1 serviço no pedido", "1 servizio nell'ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"], "+ Agregar algo más": ["+ Add something else", "+ Adicionar algo mais", "+ Aggiungi altro"],
      "Agrega": ["Add", "Adicione", "Aggiungi"], "(opcional)": ["(optional)", "(opcional)", "(facoltativo)"], "Para 1 lavada": ["For 1 wash", "Para 1 lavagem", "Per 1 lavaggio"], "Una vez por pedido": ["Once per order", "Uma vez por pedido", "Una volta per ordine"], "Gratis": ["Free", "Grátis", "Gratis"],
      "¿Cómo nos das la ropa?": ["How will you get us the laundry?", "Como nos entrega a roupa?", "Come ci dai i capi?"], "La llevo yo al local": ["I'll bring it in", "Eu levo ao local", "La porto io al locale"], "Búsquenla en mi casa": ["Pick it up at my home", "Busquem em casa", "Ritiratela a casa mia"],
      "Dirección para buscar la ropa": ["Pickup address", "Endereço para buscar a roupa", "Indirizzo per il ritiro"], "Calle, casa o edificio y un punto de referencia": ["Street, house or building and a landmark", "Rua, casa ou prédio e um ponto de referência", "Via, casa o palazzo e un punto di riferimento"],
      "¿Cuándo vienes?": ["When are you coming?", "Quando você vem?", "Quando vieni?"], "¿Cuándo la buscamos?": ["When should we pick it up?", "Quando buscamos?", "Quando la ritiriamo?"], "¿Cuándo la traes?": ["When will you bring it?", "Quando você traz?", "Quando la porti?"],
      "Hoy": ["Today", "Hoje", "Oggi"], "Mañana": ["Tomorrow", "Amanhã", "Domani"], "Otro día": ["Another day", "Outro dia", "Un altro giorno"], "Elige el día": ["Choose the day", "Escolha o dia", "Scegli il giorno"], "Elige el día.": ["Choose the day.", "Escolha o dia.", "Scegli il giorno."],
      "Hora aproximada (opcional)": ["Approximate time (optional)", "Hora aproximada (opcional)", "Ora indicativa (facoltativa)"], "Ej: 4 de la tarde": ["E.g. 4 pm", "Ex.: 4 da tarde", "Es.: alle 16"], "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Para saber de quién es la ropa": ["So we know whose laundry it is", "Para saber de quem é a roupa", "Per sapere di chi sono i capi"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: ropa blanca aparte, sin suavizante": ["E.g. whites separate, no softener", "Ex.: roupa branca separada, sem amaciante", "Es.: bianchi a parte, senza ammorbidente"],
      "Total": ["Total", "Total", "Totale"], "Por confirmar": ["To be confirmed", "A confirmar", "Da confermare"], "Lavado por kilo": ["Wash by the kilo", "Lavagem por quilo", "Lavaggio al chilo"], "Buscar y llevar": ["Pickup and delivery", "Buscar e entregar", "Ritiro e consegna"], "Unos": ["About", "Cerca de", "Circa"],
      "El lavado por kilo se confirma al pesar la ropa": ["The wash by the kilo is confirmed when the laundry is weighed", "A lavagem por quilo é confirmada ao pesar a roupa", "Il lavaggio al chilo si conferma alla pesata"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir mirando": ["Keep browsing", "Continuar olhando", "Continua a guardare"], "Cerrar": ["Close", "Fechar", "Chiudi"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega una máquina o el lavado por kilo.": ["Add a machine or the wash by the kilo.", "Adicione uma máquina ou a lavagem por quilo.", "Aggiungi una macchina o il lavaggio al chilo."],
      "Escribe la dirección para buscar la ropa.": ["Enter the pickup address.", "Escreva o endereço para buscar a roupa.", "Scrivi l'indirizzo per il ritiro."], "Escribe tu nombre.": ["Enter your name.", "Escreva seu nome.", "Scrivi il tuo nome."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "Puedes mandar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con l'ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Agregada": ["Added", "Adicionada", "Aggiunta"], "Máquinas agregadas a tu pedido": ["Machines added to your order", "Máquinas adicionadas ao pedido", "Macchine aggiunte all'ordine"], "Lavado por kilo agregado": ["Wash by the kilo added", "Lavagem por quilo adicionada", "Lavaggio al chilo aggiunto"], "Kilos actualizados": ["Kilos updated", "Quilos atualizados", "Chili aggiornati"],
      "Foto en grande": ["Large photo", "Foto ampliada", "Foto grande"], "Ver foto": ["View photo", "Ver foto", "Vedi foto"],
      "Lavadora pequeña": ["Small washer", "Lavadora pequena", "Lavatrice piccola"], "Lavadora grande": ["Large washer", "Lavadora grande", "Lavatrice grande"], "Súper lavadora": ["Jumbo washer", "Super lavadora", "Super lavatrice"], "Secadora": ["Dryer", "Secadora", "Asciugatrice"],
      "Franelas": ["T-shirts", "Camisetas", "Magliette"], "Pantalones": ["Pants", "Calças", "Pantaloni"], "Toallas grandes": ["Large towels", "Toalhas grandes", "Asciugamani grandi"], "Sábanas": ["Sheets", "Lençóis", "Lenzuola"],
      "Autoservicio": ["Self-service", "Autoatendimento", "Self-service"], "Lavado por kilo ": ["Wash by the kilo", "Lavagem por quilo", "Lavaggio al chilo"], "Edredones y cobijas": ["Comforters and blankets", "Edredons e cobertores", "Piumoni e coperte"],
      "Lavandería de autoservicio": ["Self-service laundromat", "Lavanderia self-service", "Lavanderia self-service"],
      "Lava, seca y llévatela doblada. Máquinas grandes para toda la ropa de la semana.": ["Wash, dry and take it home folded. Big machines for the whole week's laundry.", "Lave, seque e leve dobrada. Máquinas grandes para a roupa da semana toda.", "Lava, asciuga e portala via piegata. Macchine grandi per il bucato di tutta la settimana."],
      "Agua fría o tibia": ["Cold or warm water", "Água fria ou morna", "Acqua fredda o tiepida"], "Para la ropa de toda la semana": ["For the whole week's laundry", "Para a roupa da semana toda", "Per il bucato di tutta la settimana"], "Edredones, cobijas y cortinas": ["Comforters, blankets and curtains", "Edredons, cobertores e cortinas", "Piumoni, coperte e tende"], "Seca la carga de una lavadora grande": ["Dries a large washer load", "Seca a carga de uma lavadora grande", "Asciuga il carico di una lavatrice grande"],
      "Jabón": ["Detergent", "Sabão", "Detersivo"], "Suavizante": ["Softener", "Amaciante", "Ammorbidente"], "Bolsa para llevar": ["Carry bag", "Sacola", "Borsa per portare"],
      "Lista en 24 horas": ["Ready in 24 hours", "Pronta em 24 horas", "Pronta in 24 ore"], "Lavado": ["Washing", "Lavagem", "Lavaggio"], "Secado": ["Drying", "Secagem", "Asciugatura"], "Doblado": ["Folding", "Dobra", "Piegatura"], "Jabón y suavizante": ["Detergent and softener", "Sabão e amaciante", "Detersivo e ammorbidente"],
      "Edredón matrimonial": ["Double comforter", "Edredom de casal", "Piumone matrimoniale"], "Edredón king": ["King comforter", "Edredom king", "Piumone king"], "Cobija": ["Blanket", "Cobertor", "Coperta"], "Planchado de camisa": ["Shirt ironing", "Passar camisa", "Stiratura camicia"], "Listo en 48 horas": ["Ready in 48 hours", "Pronto em 48 horas", "Pronto in 48 ore"],
      "En la zona y sus alrededores": ["In the area and nearby", "Na região e arredores", "In zona e dintorni"],
    };
    const PAT = [
      [/^Caben (\d+) edredones matrimoniales$/, ["Fits $1 double comforters", "Cabem $1 edredons de casal", "Contiene $1 piumoni matrimoniali"]],
      [/^(\d+) = 1 carga$/, ["$1 = 1 load", "$1 = 1 carga", "$1 = 1 carico"]],
      [/^(\d+) = 1 súper lavadora$/, ["$1 = 1 jumbo washer", "$1 = 1 super lavadora", "$1 = 1 super lavatrice"]],
      [/^Mínimo (\d+) kg$/, ["Minimum $1 kg", "Mínimo $1 kg", "Minimo $1 kg"]],
      [/^Para (\d+) lavadas$/, ["For $1 washes", "Para $1 lavagens", "Per $1 lavaggi"]],
      [/^(\d+) servicios en tu pedido$/, ["$1 services in your order", "$1 serviços no pedido", "$1 servizi nell'ordine"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice dell'ordine: $1"]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|Agregada): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Ver foto (\d+)$/, ["View photo $1", "Ver foto $1", "Vedi foto $1"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(T, PAT);
  }
});
