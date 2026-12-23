/* Plantilla Lavadoras (basada en la página de CopoExpress): precios, perilla, calculadora con tarifa
   de noche por zona y reserva por WhatsApp. Todo sale de lo que el dueño edita en su panel:
   tarifas, zonas, marcas, condiciones, pasos, formas de pago y productos. Lo que escribe el dueño se
   pinta con textContent o pasa por EU.esc (nunca se interpreta como código). */
/* Logo de fábrica: lavadora con un copo de espuma en la ventana y líneas de velocidad. Texto fijo del código. */
const LOGO = `<svg width="40" height="40" viewBox="0 0 64 64" aria-hidden="true">
  <defs><clipPath id="lvl"><circle cx="37" cy="38" r="13"/></clipPath></defs>
  <path d="M3 28h9M1 36h11M4 44h8" stroke="#ffd23f" stroke-width="3.2" stroke-linecap="round"/>
  <rect x="14" y="6" width="46" height="54" rx="12" fill="#fff" stroke="#0a3a78" stroke-width="3"/>
  <path d="M14 18h46" stroke="#0a3a78" stroke-width="3"/>
  <circle cx="22" cy="12" r="2.2" fill="#1e88e5"/><circle cx="29" cy="12" r="2.2" fill="#1e88e5"/><rect x="44" y="10" width="11" height="4" rx="2" fill="#ffd23f"/>
  <circle cx="37" cy="38" r="15.5" fill="#e3f4ff" stroke="#0a3a78" stroke-width="3"/>
  <g clip-path="url(#lvl)"><path d="M22 40 q5-4 10 0 t10 0 t10 0 V54 H22Z" fill="#1e88e5"/><path d="M22 44 q5-3 10 0 t10 0 t10 0 V54 H22Z" fill="#0f6cc4"/></g>
  <g fill="#fff" stroke="#0a3a78" stroke-width="2"><circle cx="32" cy="35" r="5"/><circle cx="39.5" cy="32" r="6"/><circle cx="44" cy="37" r="4.2"/></g>
  <path d="M30 36h16" stroke="#fff" stroke-width="4"/>
  <circle cx="52" cy="26" r="2" fill="#5cc8f2"/></svg>`;

EU.alListo(function (sitio) {
  "use strict";
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {} };
  const c = sitio.c;
  const $ = (s) => document.querySelector(s);
  const esc = EU.esc;
  const tr = (s) => (EU.t ? EU.t(s) : s);
  const LOCALE = (EU.idiomaInfo && EU.idiomaInfo.locale) || "es-VE";
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const redondo = (n) => Math.round((+n || 0) * 100) / 100;
  const money = (n) => EU.dineroCorto(redondo(n)); // en la moneda del país: $8, $8.50, $8.500, 8 €

  textosPropios();

  /* ───────── Datos del dueño ───────── */
  const T = Object.assign({ hora: 1, minimo: 3, maximo: 72, nocheDesde: 19, nocheHasta: 7, extras: [] }, c.tarifas || {});
  const TARIFA = Math.max(0, Number(T.hora) || 0);
  const MIN = Math.max(1, Math.min(24, Math.round(Number(T.minimo) || 1)));
  const MAX = Math.max(MIN + 1, Math.min(168, Math.round(Number(T.maximo) || 72)));
  const N_INI = Math.max(0, Math.min(23, Math.round(Number(T.nocheDesde)))) || 0;
  const N_FIN = Math.max(0, Math.min(23, Math.round(Number(T.nocheHasta)))) || 0;
  const HAY_NOCHE = N_INI !== N_FIN;
  const ZONAS = (c.zonas || []).filter((z) => z && z.id && limpiar(z.nombre, 40));
  const MARCAS = (c.marcas || []).filter((m) => m && m.id && limpiar(m.nombre, 30));
  const OFERTAS = (c.ofertas || []).filter((o) => o && o.id && limpiar(o.nombre, 60));
  const VENTAS = Object.assign({ soloProductos: true, envio: 0 }, c.ventas || {});
  const PERMITE_SOLO = OFERTAS.some((o) => !o.agotado) && VENTAS.soloProductos !== false;
  const ENVIO = Math.max(0, Number(VENTAS.envio) || 0);
  let modo = "alquiler"; // o "productos": pedir productos sin alquilar lavadora
  const extras = new Map(); // productos que el cliente agrega a su reserva: id → cantidad
  const precioP = (o) => Math.max(0, Number(o && o.precio) || 0);
  const totalExtras = () => [...extras].reduce((t, [id, n]) => t + precioP(OFERTAS.find((o) => o.id === id)) * n, 0);
  const claveStock = (id) => EU.stock.clave("ofertas", id);
  const usosStock = () => [...extras].map(([id, n]) => ({ clave: claveStock(id), cantidad: n, nombre: (OFERTAS.find((x) => x.id === id) || {}).nombre }));
  const lineasExtras = () => [...extras].map(([id, n]) => { const o = OFERTAS.find((x) => x.id === id); return o ? { o, n, sub: redondo(precioP(o) * n) } : null; }).filter(Boolean);
  /* Dibujos de los productos (en el estilo de la página). Textos fijos del código. */
  const T_ = 'stroke="#0a3a78" stroke-width="2.5" stroke-linejoin="round"';
  const DIBUJO_PRODUCTO = {
    jabon: `<path d="M16 22h32v34a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3Z" fill="#fff" ${T_}/><path d="M16 22l5-9h22l5 9" fill="#ffd23f" ${T_}/><rect x="16" y="30" width="32" height="14" fill="#1e88e5" ${T_}/><circle cx="26" cy="37" r="3" fill="#fff"/><circle cx="34" cy="35" r="2" fill="#fff"/><circle cx="40" cy="39" r="2.4" fill="#fff"/><circle cx="46" cy="10" r="3" fill="#fff" ${T_}/><circle cx="52" cy="15" r="2" fill="#fff" ${T_}/>`,
    liquido: `<path d="M22 20h20l4 8v26a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V28Z" fill="#5cc8f2" ${T_}/><rect x="25" y="10" width="14" height="10" rx="2" fill="#0a3a78"/><path d="M42 26h6a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-4" fill="none" ${T_}/><rect x="22" y="34" width="20" height="14" rx="3" fill="#fff" ${T_}/><path d="M27 41h10" stroke="#1e88e5" stroke-width="3" stroke-linecap="round"/>`,
    suavizante: `<path d="M24 18h16v6c6 3 8 8 8 14v16a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V38c0-6 2-11 8-14Z" fill="#f7b5d0" ${T_}/><rect x="23" y="9" width="18" height="9" rx="3" fill="#e2558f" ${T_}/><circle cx="32" cy="42" r="8" fill="#fff" ${T_}/><g fill="#e2558f"><circle cx="32" cy="38.5" r="2.4"/><circle cx="35.5" cy="42" r="2.4"/><circle cx="32" cy="45.5" r="2.4"/><circle cx="28.5" cy="42" r="2.4"/></g><circle cx="32" cy="42" r="1.6" fill="#ffd23f"/>`,
    cloro: `<path d="M20 22c0-4 3-7 7-7h10c4 0 7 3 7 7v32a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4Z" fill="#fff" ${T_}/><rect x="26" y="8" width="12" height="8" rx="2" fill="#1e88e5" ${T_}/><path d="M44 24h4a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-4" fill="none" ${T_}/><rect x="20" y="32" width="24" height="14" fill="#1e88e5" ${T_}/><path d="M28 39h8M32 35v8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
    desinfectante: `<path d="M24 26h16l2 6v22a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V32Z" fill="#7ed6a5" ${T_}/><path d="M26 26v-6h12v6" fill="#fff" ${T_}/><path d="M26 14h18l-4 6H26Z" fill="#0a3a78"/><path d="M38 20l6 6" ${T_}/><path d="M48 12h4M48 16h6M48 20h4" stroke="#5cc8f2" stroke-width="2.5" stroke-linecap="round"/><rect x="25" y="36" width="14" height="10" rx="2" fill="#fff" ${T_}/>`,
    ganchos: `<path d="M8 20h48" stroke="#0a3a78" stroke-width="2.5" stroke-linecap="round"/><g transform="rotate(-8 22 36)"><rect x="18" y="16" width="8" height="36" rx="3" fill="#ffd23f" ${T_}/><circle cx="22" cy="34" r="3" fill="#fff" ${T_}/></g><g transform="rotate(8 42 36)"><rect x="38" y="16" width="8" height="36" rx="3" fill="#1e88e5" ${T_}/><circle cx="42" cy="34" r="3" fill="#fff" ${T_}/></g>`,
    bolsa: `<path d="M12 26h40l-4 28a4 4 0 0 1-4 3H20a4 4 0 0 1-4-3Z" fill="#ffd23f" ${T_}/><path d="M22 26c0-8 4-13 10-13s10 5 10 13" fill="none" ${T_}/><path d="M16 36h32M17 46h30" stroke="#0a3a78" stroke-width="2" opacity=".5"/><path d="M24 26c2-4 6-6 8-4s6 0 8 4" fill="#fff" ${T_}/>`,
    otro: `<path d="M32 10l5 14 14 5-14 5-5 14-5-14-14-5 14-5Z" fill="#ffd23f" ${T_}/><circle cx="48" cy="48" r="5" fill="#5cc8f2" ${T_}/><circle cx="16" cy="48" r="3" fill="#fff" ${T_}/>`,
  };
  const dibujoP = (o) => `<svg viewBox="0 0 64 64" aria-hidden="true">${DIBUJO_PRODUCTO[o.icono] || DIBUJO_PRODUCTO.otro}</svg>`;
  const PORTADA = Object.assign({ titulo: "", perilla: true, burbujas: true, lavadoras: true, datos: [] }, c.portada || {});
  const CLAVE = "eu:lavadoras:" + (sitio.slug || "demo");
  const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (_) { return {}; } };
  const guardar = (d) => { if (EU.enPanel) return; try { localStorage.setItem(CLAVE, JSON.stringify(Object.assign(leer(), d))); } catch (_) { /* nada */ } };
  const yo = leer();
  let zona = ZONAS.find((z) => z.id === yo.zona) || ZONAS[0] || null;
  let marca = "";
  let pago = (memoria.datos ? memoria.datos().pago : "") || "";
  const modoNoche = (z) => (z && HAY_NOCHE ? z.noche || "igual" : "igual");

  /* ───────── Cálculo del precio ───────── */
  const esNoche = (h) => (N_INI > N_FIN ? h >= N_INI || h < N_FIN : h >= N_INI && h < N_FIN);
  const sumarHoras = (d, h) => new Date(new Date(d).getTime() + h * 3600000);
  // Se cobra por hora empezada, con el mínimo. De noche, según la zona: mismo precio, otro precio o a convenir.
  function precio(ini, fin, z) {
    const ms = new Date(fin) - new Date(ini);
    if (!(ms > 0)) return null;
    const reales = Math.ceil(ms / 3600000 - 1e-9);
    const horas = Math.max(reales, MIN);
    let noche = 0;
    if (HAY_NOCHE) for (let i = 0; i < reales; i++) if (esNoche(sumarHoras(ini, i).getHours())) noche++;
    const modo = modoNoche(z);
    const total = redondo(modo === "tarifa" ? (horas - noche) * TARIFA + noche * Math.max(0, Number(z.precioNoche) || 0) : horas * TARIFA);
    return { horas, reales, noche: modo === "igual" ? 0 : noche, total, acordar: noche > 0 && modo === "acordar", minimo: reales < horas };
  }
  const hora12 = (h) => (h === 0 ? "12 am" : h < 12 ? h + " am" : h === 12 ? "12 pm" : h - 12 + " pm");
  const fdt = (d, loc) => new Date(d).toLocaleString(loc || LOCALE, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  /* ───────── Banner ───────── */
  const logo = (EU.miniatura || EU.url)(c.negocio.logo);
  $("#logo").innerHTML = logo ? `<img class="logo-img" src="${esc(logo)}" alt="" data-eu-logo>` : LOGO;
  $("#nombre").textContent = sitio.nombre;
  $("#nombreF").textContent = sitio.nombre;
  $("#eslogan").textContent = limpiar(c.negocio.eslogan, 60);
  $("#titulo").textContent = limpiar(PORTADA.titulo, 70) || ("Lavadora en tu casa por " + money(TARIFA) + " la hora");
  $("#lead").textContent = limpiar(c.negocio.descripcion, 240);
  $("#lead").hidden = !limpiar(c.negocio.descripcion, 240);
  const ICONOS_DATOS = [
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    '<path d="M5 12l5 5 9-10"/>',
    '<path d="M3 7h13v10H3zM16 10h3l2 3v4h-5"/><circle cx="7" cy="18" r="1.6"/><circle cx="17.5" cy="18" r="1.6"/>',
  ];
  const svgDato = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const datos = (Array.isArray(PORTADA.datos) ? PORTADA.datos : []).map((x) => limpiar(x, 60)).filter(Boolean).slice(0, 4);
  $("#datos").innerHTML = datos.map((d, i) => `<li>${svgDato(ICONOS_DATOS[[0, 1, 3, 2][i]])}<span>${esc(d)}</span></li>`).join("") +
    `<li>${svgDato('<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>')}<span>${esc("Mínimo " + MIN + (MIN === 1 ? " hora" : " horas") + ", desde " + money(TARIFA * MIN))}</span></li>`;
  if (PORTADA.burbujas !== false && !EU.reducido) {
    let html = "";
    for (let i = 0; i < 22; i++) {
      const t = 8 + Math.random() * 38;
      html += `<i style="left:${Math.random() * 100}%;width:${t}px;height:${t}px;animation-duration:${9 + Math.random() * 12}s;animation-delay:-${Math.random() * 18}s"></i>`;
    }
    $("#burbujas").innerHTML = html;
  }
  if (PORTADA.lavadoras === false) { $("#lavanderia").remove(); $("#banner").classList.add("sin-lavadoras"); }
  const conPerilla = PORTADA.perilla !== false;
  if (!conPerilla) { $("#perillaCard").remove(); $("#hero").classList.add("sin-perilla"); $("#heroAcc").hidden = false; }

  // Enlaces de WhatsApp de la barra y el botón flotante
  const linkWa = EU.whatsapp() ? EU.wa("Hola " + sitio.nombre + ", quiero información sobre el alquiler de lavadoras.") : "#reservar";
  ["#waTop", "#waFab"].forEach((id) => { $(id).href = linkWa; if (!EU.whatsapp()) $(id).removeAttribute("target"); });

  /* ───────── Precios como recibo ───────── */
  const fila = (t, sub, v, vsub) => `<div class="fila"><dt>${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ""}</dt><span class="lineas" aria-hidden="true"></span><dd class="num">${esc(v)}${vsub ? `<small>${esc(vsub)}</small>` : ""}</dd></div>`;
  const filas = [
    fila("Por hora", ZONAS.some((z) => modoNoche(z) !== "igual") ? "De día, en cualquier zona" : "En cualquier zona", money(TARIFA), EU.bs(TARIFA)),
    MIN > 1 ? fila("Mínimo " + MIN + " horas", "El alquiler más corto", money(TARIFA * MIN), EU.bs(TARIFA * MIN)) : "",
  ];
  ZONAS.forEach((z) => {
    if (modoNoche(z) === "tarifa") filas.push(fila("Hora de noche en " + limpiar(z.nombre, 40), "De " + hora12(N_INI) + " a " + hora12(N_FIN), money(z.precioNoche), EU.bs(z.precioNoche)));
    else if (modoNoche(z) === "acordar") filas.push(fila("Noche en " + limpiar(z.nombre, 40), "Lo acordamos contigo por WhatsApp", "A convenir"));
  });
  (Array.isArray(T.extras) ? T.extras : []).filter((p) => Array.isArray(p) && limpiar(p[0], 60) && limpiar(p[1], 30)).forEach((p) => {
    const v = limpiar(p[1], 30);
    // Un monto («5», «$5.50», «8.500» en pesos, «8,50 €») sale con el formato de la moneda; un texto, tal cual
    const n = /^(?:US)?\$?\s*\d[\d.,]*\s*€?$/.test(v) ? EU.leerDinero(v) : NaN;
    const esMonto = Number.isFinite(n);
    filas.push(fila(limpiar(p[0], 60), "", esMonto ? money(n) : v, esMonto ? EU.bs(n) : ""));
  });
  $("#precios").innerHTML = filas.join("");

  /* ───────── Formulario ───────── */
  const pad = (n) => String(n).padStart(2, "0");
  const aInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const sugerida = new Date(Date.now() + 30 * 60000); sugerida.setMinutes(0, 0, 0); sugerida.setHours(sugerida.getHours() + 1);
  $("#inicio").value = aInput(sugerida);
  $("#inicio").min = aInput(new Date(Date.now() - 15 * 60000));
  $("#horas").value = MIN; $("#horas").max = MAX;
  $("#tel").value = yo.telefono || "";

  function pintarZonas() {
    $("#zonaBox").hidden = ZONAS.length < 1;
    $("#zonas").innerHTML = ZONAS.map((z) => `<button type="button" aria-pressed="${zona && zona.id === z.id}" data-z="${esc(z.id)}">${esc(z.nombre)}</button>`).join("");
    const nota = zona ? limpiar(zona.nota, 80) : "";
    $("#zonaNota").textContent = nota; $("#zonaNota").hidden = !nota;
  }
  const COLORES = ["#0a3a78", "#e8664f", "#1c9d55", "#ffc93c", "#6b5bd6", "#2a9fd6"];
  const mini = (col) => `<svg viewBox="0 0 60 56" aria-hidden="true"><rect x="6" y="14" width="48" height="38" rx="9" fill="#fff" stroke="#0a3a78" stroke-width="2.5"/>
    <rect x="6" y="10" width="48" height="10" rx="5" fill="${col}" stroke="#0a3a78" stroke-width="2.5"/><circle cx="23" cy="35" r="9" fill="${col}" opacity=".85" stroke="#0a3a78" stroke-width="2.5"/>
    <circle cx="23" cy="35" r="4" fill="#eaf5ff"/><rect x="36" y="27" width="11" height="16" rx="4" fill="#eaf5ff" stroke="#0a3a78" stroke-width="2"/><circle cx="42" cy="15" r="2" fill="#0a3a78"/><circle cx="49" cy="15" r="2" fill="#0a3a78"/></svg>`;
  function pintarMarcas() {
    $("#marcaBox").hidden = !MARCAS.length || modo === "productos";
    if (!MARCAS.some((m) => m.id === marca)) marca = "";
    const card = (id, nombre, extra, lleno, col) => `<button type="button" class="${lleno ? "lleno" : ""}" aria-pressed="${id === marca}" data-m="${esc(id)}">${mini(col)}${esc(nombre)}${extra}</button>`;
    $("#marcas").innerHTML = card("", "Cualquiera", `<small>${esc("la que esté libre")}</small>`, false, "#1e88e5") +
      MARCAS.map((m, i) => card(m.id, m.nombre, (limpiar(m.detalle, 40) ? `<small class="det">${esc(limpiar(m.detalle, 40))}</small>` : "") + (m.agotado ? `<small>${esc("ocupadas ahora")}</small>` : ""),
        !!m.agotado, EU.color(m.color) || COLORES[i % COLORES.length])).join("");
  }
  function pintarPago() {
    const disp = EU.pagos.disponibles("delivery");
    if (!disp.some((m) => m.id === pago)) pago = "";
    $("#pago").innerHTML = EU.pagos.html("delivery", pago, "pago");
    const k = calcular();
    $("#pagoDetalle").innerHTML = pago ? EU.pagos.detalle(pago, modo === "productos" ? totalProductos() : k ? k.total + totalExtras() : 0) : "";
  }

  /* ───────── Perilla ───────── */
  const P_MAX = Math.min(12, MAX), P_ANG = 300;
  const angulo = (h) => -P_ANG / 2 + (Math.min(Math.max(h, 1), P_MAX) - 1) * (P_ANG / (P_MAX - 1));
  const horasActuales = () => Math.max(1, Math.min(MAX, parseInt($("#horas").value, 10) || 1));
  const fijarHoras = (h) => { $("#horas").value = Math.max(1, Math.min(MAX, h)); actualizar(); };
  if (conPerilla) {
    let marcas = "";
    for (let h = 1; h <= P_MAX; h++) {
      const a = (angulo(h) - 90) * Math.PI / 180, r1 = 104, r2 = h % 3 === 0 ? 116 : 112;
      marcas += `<line x1="${130 + r1 * Math.cos(a)}" y1="${130 + r1 * Math.sin(a)}" x2="${130 + r2 * Math.cos(a)}" y2="${130 + r2 * Math.sin(a)}" style="stroke:var(--rio)" stroke-width="${h % 3 === 0 ? 4 : 2.5}" stroke-linecap="round"/>`;
    }
    $("#marcasPerilla").innerHTML = marcas;
    $("#perilla").setAttribute("aria-valuemax", P_MAX);
    $("#pMenos").onclick = () => fijarHoras(horasActuales() - 1);
    $("#pMas").onclick = () => fijarHoras(horasActuales() + 1);
    const el = $("#perilla");
    el.addEventListener("keydown", (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); fijarHoras(horasActuales() + d); }
      if (e.key === "Home") { e.preventDefault(); fijarHoras(1); }
      if (e.key === "End") { e.preventDefault(); fijarHoras(P_MAX); }
    });
    const desdePuntero = (e) => {
      const r = el.getBoundingClientRect();
      let a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI + 90;
      if (a > 180) a -= 360;
      a = Math.max(-P_ANG / 2, Math.min(P_ANG / 2, a));
      fijarHoras(Math.round((a + P_ANG / 2) / (P_ANG / (P_MAX - 1))) + 1);
    };
    el.addEventListener("pointerdown", (e) => { el.setPointerCapture(e.pointerId); desdePuntero(e); });
    el.addEventListener("pointermove", (e) => { if (el.hasPointerCapture(e.pointerId)) desdePuntero(e); });
    // El botón flotante de WhatsApp se esconde mientras la perilla está a la vista (en el teléfono la tapaba)
    if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => $("#waFab").classList.toggle("oculto", en.isIntersecting), { threshold: 0.2 }).observe($("#perillaCard"));
  }
  function pintarPerilla(h, r) {
    if (!conPerilla) return;
    $("#aguja").style.transform = `rotate(${angulo(h)}deg)`;
    $("#pHoras").textContent = h; $("#pHorasTxt").textContent = h === 1 ? tr("hora") : tr("horas");
    $("#perilla").setAttribute("aria-valuenow", Math.min(h, P_MAX)); $("#perilla").setAttribute("aria-valuetext", h + " " + (h === 1 ? tr("hora") : tr("horas")));
    if (!r) return;
    const zn = zona ? limpiar(zona.nombre, 40) : "";
    $("#pTotal").textContent = r.acordar ? "desde " + money(r.total) : money(r.total);
    $("#pNota").textContent = r.acordar ? "noche en " + zn + ": a convenir" : r.minimo ? "se cobra el mínimo de " + MIN + " h" : r.noche ? r.noche + " h de noche" + (zn ? " en " + zn : "") : zn && ZONAS.some((z) => modoNoche(z) !== "igual") ? "de día en " + zn : "";
  }

  /* ───────── Calcular y armar el mensaje ───────── */
  function calcular() {
    const v = $("#inicio").value;
    const ini = v ? new Date(v) : null;
    const h = horasActuales();
    if (!ini || isNaN(ini)) return null;
    const fin = sumarHoras(ini, h);
    const r = precio(ini, fin, zona);
    return r && Object.assign({ ini, fin, h }, r);
  }
  function pintarExtras() {
    $("#extrasBox").hidden = !OFERTAS.length;
    $("#extras").innerHTML = OFERTAS.map((o) => {
      const n = extras.get(o.id) || 0, f = (EU.miniatura || EU.url)(o.foto), p = precioP(o);
      const ctl = o.agotado ? `<small class="mu">${esc("Agotado")}</small>`
        : n ? `<div class="mini-step"><button type="button" data-ext-menos="${esc(o.id)}" aria-label="${esc(tr("Uno menos") + ": " + o.nombre)}">−</button><span aria-live="polite">${n}</span><button type="button" data-ext-mas="${esc(o.id)}" aria-label="${esc(tr("Uno más") + ": " + o.nombre)}">+</button></div>`
        : `<button type="button" class="agregar" data-ext-mas="${esc(o.id)}" aria-label="${esc(tr("Agregar") + ": " + o.nombre)}">${esc("Agregar")}</button>`;
      return `<div class="extra${o.agotado ? " agotada" : ""}${n ? " dentro" : ""}"><span class="ico">${f ? `<img src="${esc(f)}" alt="" loading="lazy">` : dibujoP(o)}</span>` +
        `<div class="t"><b>${esc(o.nombre)}</b>${limpiar(o.desc, 160) ? `<small>${esc(limpiar(o.desc, 160))}</small>` : ""}<span class="p">${p ? esc(money(p)) : esc("A convenir")}</span>${p && EU.tasa() > 0 ? ` <small style="display:inline">${esc(EU.bs(p))}</small>` : ""}${!o.agotado && EU.stock.etiqueta(claveStock(o.id)) ? ` <span class="eu-quedan">${esc(EU.stock.etiqueta(claveStock(o.id)))}</span>` : ""}</div>${ctl}</div>`;
    }).join("");
  }
  function fechaEntrega() { const v = $("#inicio").value, d = v ? new Date(v) : null; return d && !isNaN(d) ? d : null; }
  function totalProductos() { const te = redondo(totalExtras()); return redondo(te + (te > 0 ? ENVIO : 0)); }
  function actualizarProductos() {
    const le = lineasExtras(), total = totalProductos(), n = le.reduce((a, x) => a + x.n, 0), f = fechaEntrega();
    $("#total").textContent = money(total);
    $("#detalle").innerHTML = esc(n ? n + (n === 1 ? " producto" : " productos") : "Agrega los productos que quieras") + (n && EU.tasa() > 0 ? "<br>" + esc(EU.bs(total)) : "");
    $("#lineasT").hidden = !le.length;
    $("#lineasT").innerHTML = le.map((x) => `<div><span>${esc(x.n + " × " + x.o.nombre)}</span><span>${esc(money(x.sub))}</span></div>`).join("") +
      (le.length && ENVIO ? `<div><span>${esc("Entrega")}</span><span>${esc(money(ENVIO))}</span></div>` : "");
    $("#hasta").textContent = f ? "Entrega: " + fdt(f) : "";
    $("#acordar").hidden = true;
    if (pago) $("#pagoDetalle").innerHTML = EU.pagos.detalle(pago, total);
    armar();
  }
  function ponerModo(m) {
    modo = m === "productos" && PERMITE_SOLO ? "productos" : "alquiler";
    const p = modo === "productos";
    document.querySelectorAll("[data-modo]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modo === modo)));
    $("#tReservar").textContent = p ? "Haz tu pedido" : "Reserva tu lavadora";
    $("#zonaT").textContent = p ? "¿Dónde te lo llevamos?" : "¿Dónde la llevamos?";
    $("#cuandoT").textContent = p ? "¿Cuándo te lo llevamos?" : "¿Cuándo y por cuánto tiempo?";
    $("#horasCol").hidden = p;
    $("#cuando").classList.toggle("solo-fecha", p);
    $("#extrasT").textContent = p ? "¿Qué productos quieres?" : "¿Le agregas algo?";
    $("#extrasInt").textContent = p ? "Te los llevamos a tu casa." + (ENVIO ? " La entrega cuesta " + money(ENVIO) + "." : "") : "Te lo llevamos junto con la lavadora y se suma al total.";
    $("#btnResTxt").textContent = p ? "Enviar pedido por WhatsApp" : "Enviar reserva por WhatsApp";
    $("#errorForm").hidden = true;
    pintarMarcas();
    actualizar();
  }
  function actualizar() {
    const k = calcular();
    pintarPerilla(horasActuales(), k);
    if (modo === "productos") { actualizarProductos(); return; }
    if (!k) { $("#total").textContent = "—"; $("#detalle").textContent = ""; $("#hasta").textContent = ""; $("#lineasT").hidden = true; armar(); return; }
    const te = redondo(totalExtras()), total = redondo(k.total + te);
    $("#hasta").textContent = "La retiramos " + fdt(k.fin);
    $("#total").textContent = k.acordar ? "desde " + money(total) : money(total);
    $("#detalle").innerHTML = esc(k.horas + " h" + (k.noche ? " (" + k.noche + " nocturnas)" : "")) + (EU.tasa() > 0 ? "<br>" + esc(EU.bs(total)) : "");
    const le = lineasExtras();
    $("#lineasT").hidden = !le.length;
    $("#lineasT").innerHTML = le.length ? `<div><span>${esc("Alquiler (" + k.horas + " h)")}</span><span>${esc(money(k.total))}</span></div>` +
      le.map((x) => `<div><span>${esc(x.n + " × " + x.o.nombre)}</span><span>${esc(money(x.sub))}</span></div>`).join("") : "";
    const notas = [];
    if (k.minimo) notas.push("El mínimo es de " + MIN + " horas: se cobran " + MIN + " h.");
    if (k.acordar) notas.push("Parte del alquiler es de noche en " + limpiar(zona.nombre, 40) + ": el precio final lo acordamos contigo por WhatsApp.");
    $("#acordar").hidden = !notas.length;
    $("#acordar").innerHTML = notas.map((n) => `<span>${esc(n)}</span>`).join(" ");
    if (pago) $("#pagoDetalle").innerHTML = EU.pagos.detalle(pago, total);
    armar();
  }
  function mensajeProductos() {
    const nombre = limpiar($("#nom").value, 80), tel = limpiar($("#tel").value, 30), dir = limpiar($("#dir").value, 200), nota = limpiar($("#nota").value, 300);
    const f = fechaEntrega(), total = totalProductos();
    const lineas = [
      "Hola " + sitio.nombre + " 👋, quiero pedir estos productos (sin alquilar lavadora).",
      "",
      "👤 " + nombre,
      "📞 " + tel,
      "📍 " + [zona ? zona.nombre : "", dir].filter(Boolean).join(" — "),
      f ? "🕐 Entrega: " + fdt(f, "es-VE") : null,
      "",
      "🧴 Productos:",
      ...lineasExtras().map((x) => "• " + x.n + " x " + x.o.nombre + " — " + (precioP(x.o) ? money(x.sub) : "a convenir")),
      totalExtras() && ENVIO ? "🚚 Entrega: " + money(ENVIO) : null,
      "",
      "💵 Total: " + money(total),
      ...EU.pagos.lineas(pago, total).map((l) => "💳 " + l),
      nota ? "📝 " + nota : null,
    ];
    return lineas.filter((x) => x !== null).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  function mensaje() {
    if (modo === "productos") return mensajeProductos();
    const k = calcular();
    const m = MARCAS.find((x) => x.id === marca);
    const nombre = limpiar($("#nom").value, 80), tel = limpiar($("#tel").value, 30), dir = limpiar($("#dir").value, 200), nota = limpiar($("#nota").value, 300);
    const lineas = [
      "Hola " + sitio.nombre + " 👋, quiero alquilar una lavadora.",
      "",
      "👤 " + nombre,
      "📞 " + tel,
      "📍 " + [zona ? zona.nombre : "", dir].filter(Boolean).join(" — "),
      MARCAS.length ? "🧺 Lavadora: " + (m ? m.nombre : "cualquier marca") : null,
      k ? "🕐 Desde: " + fdt(k.ini, "es-VE") : null,
      k ? "🕐 Hasta: " + fdt(k.fin, "es-VE") + " (" + k.h + " h)" : null,
      ...(lineasExtras().length ? ["", "🧴 También quiero:", ...lineasExtras().map((x) => "• " + x.n + " x " + x.o.nombre + " — " + (precioP(x.o) ? money(x.sub) : "a convenir")), ""] : []),
      k ? "💵 Total estimado: " + (k.acordar ? "a convenir (desde " + money(k.total + totalExtras()) + ")" : money(k.total + totalExtras())) +
        (totalExtras() ? " (alquiler " + money(k.total) + " + productos " + money(totalExtras()) + ")" : "") + (k.minimo ? " — mínimo " + MIN + " h" : "") : null,
      ...EU.pagos.lineas(pago, k ? k.total + totalExtras() : 0).map((l) => "💳 " + l),
      nota ? "📝 " + nota : null,
    ];
    return lineas.filter((x) => x !== null).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }
  function armar() { $("#btnRes").href = EU.wa(mensaje()); }
  function error(t, el) {
    $("#errorForm").textContent = tr(t); $("#errorForm").hidden = false;
    if (el) { el.focus(); el.scrollIntoView({ block: "center", behavior: EU.reducido ? "auto" : "smooth" }); }
  }

  document.addEventListener("click", (e) => {
    const z = e.target.closest("[data-z]");
    if (z) { zona = ZONAS.find((x) => x.id === z.dataset.z) || zona; guardar({ zona: zona && zona.id }); pintarZonas(); actualizar(); return; }
    const mb = e.target.closest("[data-m]");
    if (mb) {
      marca = mb.dataset.m;
      pintarMarcas(); armar();
      const info = MARCAS.find((m) => m.id === marca);
      if (info && info.agotado) avisar("Las " + info.nombre + " están alquiladas ahora; te confirmamos cuándo hay una libre");
      return;
    }
    const mo = e.target.closest("[data-modo]");
    if (mo) { ponerModo(mo.dataset.modo); return; }
    if (e.target.closest('#perillaCard a[href="#reservar"], #heroAcc a[href="#reservar"]') && modo !== "alquiler") ponerModo("alquiler");
    const em = e.target.closest("[data-ext-mas],[data-ext-menos]");
    if (em) {
      const id = em.dataset.extMas || em.dataset.extMenos, o = OFERTAS.find((x) => x.id === id);
      if (!o || o.agotado) return;
      const n = Math.max(0, Math.min(20, (extras.get(id) || 0) + (em.dataset.extMas ? 1 : -1)));
      if (em.dataset.extMas && !EU.stock.alcanza(claveStock(id), n, o.nombre)) return;
      if (n) extras.set(id, n); else extras.delete(id);
      pintarExtras(); actualizar();
      const otro = document.querySelector(em.dataset.extMas ? `[data-ext-mas="${CSS.escape(id)}"]` : `[data-ext-menos="${CSS.escape(id)}"],[data-ext-mas="${CSS.escape(id)}"]`);
      if (otro) otro.focus({ preventScroll: true });
      return;
    }
    const st = e.target.closest("[data-d]");
    if (st) { fijarHoras(horasActuales() + Number(st.dataset.d)); return; }
  });
  ["input", "change"].forEach((ev) => { $("#inicio").addEventListener(ev, actualizar); $("#horas").addEventListener(ev, actualizar); });
  $("#fRes").addEventListener("input", () => { $("#errorForm").hidden = true; armar(); });
  $("#fRes").addEventListener("change", (e) => { if (e.target.name === "pago") { pago = e.target.value; pintarPago(); armar(); } });
  $("#fRes").addEventListener("submit", (e) => e.preventDefault());
  $("#btnRes").addEventListener("click", (e) => {
    if (modo === "productos") {
      const f = fechaEntrega();
      if (ZONAS.length && !zona) { e.preventDefault(); return error("Elige la zona."); }
      if (!extras.size) { e.preventDefault(); error("Agrega al menos un producto."); $("#extrasBox").scrollIntoView({ block: "center", behavior: EU.reducido ? "auto" : "smooth" }); return; }
      if (!f) { e.preventDefault(); return error("Elige el día y la hora.", $("#inicio")); }
      if (f < new Date(Date.now() - 15 * 60000)) { e.preventDefault(); return error("La hora de entrega ya pasó.", $("#inicio")); }
      if (limpiar($("#nom").value, 80).length < 2) { e.preventDefault(); return error("Escribe tu nombre.", $("#nom")); }
      if ($("#tel").value.replace(/\D/g, "").length < 7) { e.preventDefault(); return error("Escribe tu teléfono.", $("#tel")); }
      if (EU.pagos.disponibles("delivery").length && !pago) { e.preventDefault(); return error("Elige cómo vas a pagar."); }
      if (EU.enPanel) { e.preventDefault(); avisar("En la vista previa no se envían pedidos."); return; }
      if (!EU.stock.revisar(usosStock())) { e.preventDefault(); return; }
      armar();
      EU.registrarPedido({
        stock: usosStock(),
        items: lineasExtras().map((x) => ({ nombre: x.o.nombre, cantidad: x.n, precio: precioP(x.o) })).concat(ENVIO ? [{ nombre: "Entrega", cantidad: 1, precio: ENVIO }] : []),
        total: totalProductos(), tipo: "Solo productos", pago,
      });
      memoria.recordar({ nombre: $("#nom").value, direccion: $("#dir").value, pago });
      guardar({ telefono: limpiar($("#tel").value, 30), zona: zona && zona.id });
      return;
    }
    const k = calcular();
    if (ZONAS.length && !zona) { e.preventDefault(); return error("Elige la zona."); }
    if (!k) { e.preventDefault(); return error("Elige el día y la hora.", $("#inicio")); }
    if (k.ini < new Date(Date.now() - 15 * 60000)) { e.preventDefault(); return error("La hora de entrega ya pasó.", $("#inicio")); }
    if (limpiar($("#nom").value, 80).length < 2) { e.preventDefault(); return error("Escribe tu nombre.", $("#nom")); }
    if ($("#tel").value.replace(/\D/g, "").length < 7) { e.preventDefault(); return error("Escribe tu teléfono.", $("#tel")); }
    if (EU.pagos.disponibles("delivery").length && !pago) { e.preventDefault(); return error("Elige cómo vas a pagar."); }
    if (EU.enPanel) { e.preventDefault(); avisar("En la vista previa no se envían pedidos."); return; }
    if (!EU.stock.revisar(usosStock())) { e.preventDefault(); return; }
    armar();
    const m = MARCAS.find((x) => x.id === marca);
    EU.registrarPedido({
      stock: usosStock(),
      items: [{ nombre: "Alquiler de lavadora" + (m ? " " + m.nombre : "") + " (" + k.horas + " h)", cantidad: 1, precio: k.total }]
        .concat(lineasExtras().map((x) => ({ nombre: x.o.nombre, cantidad: x.n, precio: precioP(x.o) }))),
      total: redondo(k.total + totalExtras()), tipo: zona ? zona.nombre : "Alquiler", pago,
    });
    memoria.recordar({ nombre: $("#nom").value, direccion: $("#dir").value, pago });
    guardar({ telefono: limpiar($("#tel").value, 30), zona: zona && zona.id });
  });

  let toastT;
  function avisar(t) { const el = $("#toast"); el.textContent = tr(t); el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 3000); }

  /* ───────── Otras secciones ───────── */
  const DIBUJOS = [
    '<rect x="72" y="8" width="58" height="112" rx="13" fill="#fff" stroke="#0a3a78" stroke-width="4"/><rect x="79" y="22" width="44" height="80" rx="5" fill="#eaf5ff"/><rect x="84" y="32" width="30" height="12" rx="6" fill="#1c9d55"/><rect x="88" y="52" width="30" height="12" rx="6" fill="#bfe0ff"/><rect x="84" y="72" width="24" height="12" rx="6" fill="#1c9d55"/><circle cx="148" cy="30" r="17" fill="#ffd23f" stroke="#0a3a78" stroke-width="3"/><path d="M140 30l5 5 10-10" stroke="#0a3a78" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    '<path d="M14 58h26M6 74h26M16 90h20" stroke="#1e88e5" stroke-width="4" stroke-linecap="round"/><rect x="50" y="36" width="70" height="74" rx="13" fill="#fff" stroke="#0a3a78" stroke-width="4"/><rect x="50" y="36" width="70" height="18" rx="9" fill="#1e88e5" stroke="#0a3a78" stroke-width="4"/><circle cx="74" cy="82" r="14" fill="#eaf5ff" stroke="#0a3a78" stroke-width="3"/><rect x="96" y="68" width="14" height="26" rx="5" fill="#eaf5ff" stroke="#0a3a78" stroke-width="3"/><path d="M128 30v80h34" stroke="#0a3a78" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="162" cy="112" r="9" fill="#ffd23f" stroke="#0a3a78" stroke-width="4"/>',
    '<path d="M100 14a8 8 0 1 1 8 8v6" stroke="#0a3a78" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M108 28L156 52H44Z" fill="none" stroke="#0a3a78" stroke-width="4" stroke-linejoin="round"/><path d="M68 44L54 56l10 12 8-6v42h56V62l8 6 10-12-14-12q-8 8-31 8t-31-8Z" fill="#ffd23f" stroke="#0a3a78" stroke-width="4" stroke-linejoin="round"/><circle cx="40" cy="96" r="6" fill="none" stroke="#1e88e5" stroke-width="3"/><circle cx="164" cy="90" r="9" fill="none" stroke="#1e88e5" stroke-width="3"/>',
  ];
  const pasos = (Array.isArray(c.pasos) ? c.pasos : []).filter((p) => Array.isArray(p) && limpiar(p[0], 60)).slice(0, 3);
  $("#comoBox").hidden = !pasos.length;
  $("#pasos").innerHTML = pasos.map((p, i) => `<li><svg viewBox="0 0 200 130" aria-hidden="true">${DIBUJOS[i]}</svg><div><b>${esc(limpiar(p[0], 60))}</b>${limpiar(p[1], 200) ? `<p>${esc(limpiar(p[1], 200))}</p>` : ""}</div></li>`).join("");
  const conds = (c.condiciones || []).map((x) => limpiar(x && x.nombre, 200)).filter(Boolean);
  const pagos = EU.pagos.disponibles("delivery");
  $("#condBox").hidden = !conds.length;
  $("#pagosBox").hidden = !pagos.length;
  $("#condPagos").hidden = !conds.length && !pagos.length;
  $("#cond").innerHTML = conds.map((t) => `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg><span>${esc(t)}</span></li>`).join("");
  $("#pagos").innerHTML = pagos.map((m) => EU.pagos.detalle(m.id, 0)).join("");
  $("#info").innerHTML = EU.htmlInfo({ titulo: "Horario y contacto" }); // EU.htmlInfo escapa todo lo del dueño
  const dir = [c.negocio.direccion, c.negocio.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pieTxt").textContent = [limpiar(c.negocio.eslogan, 60), dir].filter(Boolean).join(" · ");
  if (!EU.estado().abierto) { $("#cerradoNota").textContent = EU.estado().texto + ". " + tr("Puedes enviar tu reserva y te respondemos apenas podamos."); $("#cerradoNota").hidden = false; }

  pintarZonas();
  pintarMarcas();
  pintarExtras();
  $("#modoBox").hidden = !PERMITE_SOLO;
  if (PERMITE_SOLO && /^#?productos$/.test(location.hash)) ponerModo("productos");
  pintarPago();
  memoria.rellenar({ nombre: $("#nom"), direccion: $("#dir") });
  if (EU.sellos) EU.sellos.montar($("#nom"), { tel: $("#tel"), despues: $("#tel"), total: () => { const k = modo === "productos" ? null : calcular(); return redondo((k ? k.total : 0) + totalExtras()); } }); // la casilla de la tarjeta de sellos, si el dueño la encendió
  actualizar();
  document.querySelectorAll(".eu-mascota-flota").forEach((el) => el.remove());

  /* ───────── Textos propios en otros idiomas ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Escríbenos": ["Message us", "Fale conosco", "Scrivici"], "Escríbenos por WhatsApp": ["Message us on WhatsApp", "Fale conosco pelo WhatsApp", "Scrivici su WhatsApp"],
      "Gira la perilla": ["Turn the dial", "Gire o botão", "Gira la manopola"], "¿Cuántas horas necesitas la lavadora?": ["How many hours do you need the washer?", "Quantas horas você precisa da lavadora?", "Per quante ore ti serve la lavatrice?"],
      "Horas de alquiler": ["Rental hours", "Horas de aluguel", "Ore di noleggio"], "Una hora menos": ["One hour less", "Uma hora a menos", "Un'ora in meno"], "Una hora más": ["One more hour", "Mais uma hora", "Un'ora in più"],
      "hora": ["hour", "hora", "ora"], "horas": ["hours", "horas", "ore"], "Reservar estas horas": ["Book these hours", "Reservar estas horas", "Prenota queste ore"], "Reservar mi lavadora": ["Book my washer", "Reservar minha lavadora", "Prenota la mia lavatrice"],
      "Precios": ["Prices", "Preços", "Prezzi"], "Pagas solo las horas que usas, contadas desde que llega la lavadora.": ["You only pay for the hours you use, counted from when the washer arrives.", "Você paga só as horas que usa, contadas desde que a lavadora chega.", "Paghi solo le ore che usi, contate da quando arriva la lavatrice."],
      "Reserva tu lavadora": ["Book your washer", "Reserve sua lavadora", "Prenota la tua lavatrice"],
      "Completa estos datos y se abre WhatsApp con tu pedido escrito. Te confirmamos la hora de entrega.": ["Fill in these details and WhatsApp opens with your order written. We'll confirm the delivery time.", "Preencha estes dados e o WhatsApp abre com seu pedido escrito. Confirmamos a hora de entrega.", "Compila questi dati e si apre WhatsApp con l'ordine scritto. Ti confermiamo l'orario di consegna."],
      "¿Dónde la llevamos?": ["Where do we bring it?", "Onde levamos?", "Dove la portiamo?"], "¿Qué marca prefieres?": ["Which brand do you prefer?", "Qual marca você prefere?", "Quale marca preferisci?"],
      "¿Cuándo y por cuánto tiempo?": ["When and for how long?", "Quando e por quanto tempo?", "Quando e per quanto tempo?"], "Día y hora de entrega": ["Delivery day and time", "Dia e hora de entrega", "Giorno e ora di consegna"], "Horas": ["Hours", "Horas", "Ore"],
      "Tus datos": ["Your details", "Seus dados", "I tuoi dati"], "Nombre": ["Name", "Nome", "Nome"], "Teléfono": ["Phone", "Telefone", "Telefono"], "Dirección y punto de referencia": ["Address and landmark", "Endereço e ponto de referência", "Indirizzo e punto di riferimento"],
      "Nota (opcional)": ["Note (optional)", "Nota (opcional)", "Nota (facoltativa)"], "Ej: María Pérez": ["E.g. Mary Smith", "Ex: Maria Silva", "Es: Maria Rossi"], "Sector, calle, casa, referencia": ["Area, street, house, landmark", "Bairro, rua, casa, referência", "Zona, via, casa, riferimento"],
      "Enviar reserva por WhatsApp": ["Send booking on WhatsApp", "Enviar reserva pelo WhatsApp", "Invia prenotazione su WhatsApp"], "Solo tienes que tocar enviar en WhatsApp.": ["You just have to tap send on WhatsApp.", "Você só precisa tocar em enviar no WhatsApp.", "Devi solo toccare invia su WhatsApp."],
      "Total estimado": ["Estimated total", "Total estimado", "Totale stimato"], "También vendemos": ["We also sell", "Também vendemos", "Vendiamo anche"], "Cómo funciona": ["How it works", "Como funciona", "Come funziona"],
      "Condiciones": ["Conditions", "Condições", "Condizioni"], "Formas de pago": ["Payment methods", "Formas de pagamento", "Metodi di pagamento"], "Horario y contacto": ["Hours and contact", "Horário e contato", "Orari e contatti"], "Reservar ahora": ["Book now", "Reservar agora", "Prenota ora"],
      "Por hora": ["Per hour", "Por hora", "All'ora"], "De día, en cualquier zona": ["Daytime, any area", "De dia, em qualquer zona", "Di giorno, in qualsiasi zona"], "En cualquier zona": ["In any area", "Em qualquer zona", "In qualsiasi zona"],
      "El alquiler más corto": ["The shortest rental", "O aluguel mais curto", "Il noleggio più breve"], "Lo acordamos contigo por WhatsApp": ["We agree it with you on WhatsApp", "Combinamos com você pelo WhatsApp", "Lo concordiamo con te su WhatsApp"], "A convenir": ["To be agreed", "A combinar", "Da concordare"],
      "Cualquiera": ["Any", "Qualquer uma", "Qualsiasi"], "la que esté libre": ["whichever is free", "a que estiver livre", "quella libera"], "ocupadas ahora": ["busy right now", "ocupadas agora", "occupate ora"],
      "Zona": ["Area", "Zona", "Zona"], "¿Le agregas algo?": ["Add something?", "Quer adicionar algo?", "Aggiungi qualcosa?"],
      "Te lo llevamos junto con la lavadora y se suma al total.": ["We bring it with the washer and it's added to the total.", "Levamos junto com a lavadora e soma ao total.", "Te lo portiamo con la lavatrice e si somma al totale."],
      "Agregar": ["Add", "Adicionar", "Aggiungi"], "¿Qué necesitas?": ["What do you need?", "Do que você precisa?", "Di cosa hai bisogno?"],
      "Alquilar lavadora": ["Rent a washer", "Alugar lavadora", "Noleggiare lavatrice"], "Solo productos": ["Products only", "Só produtos", "Solo prodotti"],
      "¿Dónde te lo llevamos?": ["Where do we deliver?", "Onde entregamos?", "Dove te lo portiamo?"], "¿Cuándo te lo llevamos?": ["When do we deliver?", "Quando entregamos?", "Quando te lo portiamo?"],
      "¿Qué productos quieres?": ["Which products do you want?", "Quais produtos você quer?", "Quali prodotti vuoi?"], "Te los llevamos a tu casa.": ["We bring them to your home.", "Levamos até sua casa.", "Te li portiamo a casa."],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Agrega al menos un producto.": ["Add at least one product.", "Adicione pelo menos um produto.", "Aggiungi almeno un prodotto."],
      "Agrega los productos que quieras": ["Add the products you want", "Adicione os produtos que quiser", "Aggiungi i prodotti che vuoi"], "Entrega": ["Delivery", "Entrega", "Consegna"], "Haz tu pedido": ["Place your order", "Faça seu pedido", "Fai il tuo ordine"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"], "Marca": ["Brand", "Marca", "Marca"], "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Pedir": ["Order", "Pedir", "Ordina"],
      "Elige la zona.": ["Choose the area.", "Escolha a zona.", "Scegli la zona."], "Elige el día y la hora.": ["Choose the day and time.", "Escolha o dia e a hora.", "Scegli giorno e ora."], "La hora de entrega ya pasó.": ["That delivery time has passed.", "Esse horário de entrega já passou.", "L'orario di consegna è già passato."],
      "Escribe tu nombre.": ["Enter your name.", "Escreva seu nome.", "Scrivi il tuo nome."], "Escribe tu teléfono.": ["Enter your phone.", "Escreva seu telefone.", "Scrivi il tuo telefono."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu reserva y te respondemos apenas podamos.": ["You can send your booking and we'll reply as soon as we can.", "Você pode enviar sua reserva e responderemos assim que pudermos.", "Puoi inviare la prenotazione e ti risponderemo appena possibile."],
      "Puedes dejar tu reserva y te respondemos apenas podamos.": ["You can leave your booking and we'll reply as soon as we can.", "Você pode deixar sua reserva e responderemos assim que pudermos.", "Puoi lasciare la prenotazione e ti risponderemo appena possibile."],
      "Alquiler de lavadoras": ["Washer rental", "Aluguel de lavadoras", "Noleggio lavatrici"], "Todos los días, las 24 horas": ["Every day, 24 hours", "Todos os dias, 24 horas", "Tutti i giorni, 24 ore"], "Llevamos y buscamos la lavadora": ["We deliver and pick up the washer", "Levamos e buscamos a lavadora", "Portiamo e ritiriamo la lavatrice"],
    };
    const col = EU.idiomaCol;
    const PAT = [
      [/^Lavadora en tu casa por (\$[\d.,]+|[\d.,]+ €) la hora$/, ["A washer at your home for $1 an hour", "Lavadora na sua casa por $1 a hora", "Lavatrice a casa tua a $1 l'ora"]],
      [/^Mínimo (\d+) horas?, desde (\$[\d.,]+|[\d.,]+ €)$/, ["Minimum $1 hours, from $2", "Mínimo de $1 horas, a partir de $2", "Minimo $1 ore, da $2"]],
      [/^Mínimo (\d+) horas$/, ["Minimum $1 hours", "Mínimo de $1 horas", "Minimo $1 ore"]],
      [/^Hora de noche en (.+)$/, ["Night hour in $1", "Hora noturna em $1", "Ora notturna a $1"]],
      [/^Noche en (.+)$/, ["Night in $1", "Noite em $1", "Notte a $1"]],
      [/^De (\d+ [ap]m) a (\d+ [ap]m)$/, ["From $1 to $2", "Das $1 às $2", "Dalle $1 alle $2"]],
      [/^desde (\$[\d.,]+|[\d.,]+ €)$/, ["from $1", "a partir de $1", "da $1"]],
      [/^noche en (.+): a convenir$/, ["night in $1: to be agreed", "noite em $1: a combinar", "notte a $1: da concordare"]],
      [/^se cobra el mínimo de (\d+) h$/, ["the $1 h minimum applies", "cobra-se o mínimo de $1 h", "si paga il minimo di $1 h"]],
      [/^(\d+) h de noche en (.+)$/, ["$1 h at night in $2", "$1 h de noite em $2", "$1 h di notte a $2"]],
      [/^(\d+) h de noche$/, ["$1 h at night", "$1 h de noite", "$1 h di notte"]],
      [/^de día en (.+)$/, ["daytime in $1", "de dia em $1", "di giorno a $1"]],
      [/^(\d+) productos?$/, (m) => m[1] + " " + (m[1] === "1" ? ["product", "produto", "prodotto"] : ["products", "produtos", "prodotti"])[EU.idiomaCol]],
      [/^Entrega: (.+)$/, ["Delivery: $1", "Entrega: $1", "Consegna: $1"]],
      [/^Te los llevamos a tu casa\. La entrega cuesta (\$[\d.,]+|[\d.,]+ €)\.$/, ["We bring them to your home. Delivery costs $1.", "Levamos até sua casa. A entrega custa $1.", "Te li portiamo a casa. La consegna costa $1."]],
      [/^Alquiler \((\d+) h\)$/, ["Rental ($1 h)", "Aluguel ($1 h)", "Noleggio ($1 h)"]],
      [/^(Agregar|Uno menos|Uno más): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^La retiramos (.+)$/, ["We pick it up $1", "Retiramos $1", "La ritiriamo $1"]],
      [/^(\d+) h \((\d+) nocturnas\)$/, ["$1 h ($2 at night)", "$1 h ($2 noturnas)", "$1 h ($2 notturne)"]],
      [/^El mínimo es de (\d+) horas: se cobran (\d+) h\.$/, ["The minimum is $1 hours: $2 h are charged.", "O mínimo é de $1 horas: cobram-se $2 h.", "Il minimo è $1 ore: si pagano $2 h."]],
      [/^Parte del alquiler es de noche en (.+): el precio final lo acordamos contigo por WhatsApp\.$/, ["Part of the rental is at night in $1: we'll agree the final price on WhatsApp.", "Parte do aluguel é de noite em $1: combinamos o preço final pelo WhatsApp.", "Parte del noleggio è di notte a $1: il prezzo finale lo concordiamo su WhatsApp."]],
      [/^Las (.+) están alquiladas ahora; te confirmamos cuándo hay una libre$/, ["The $1 washers are rented right now; we'll tell you when one is free", "As $1 estão alugadas agora; avisamos quando houver uma livre", "Le $1 sono noleggiate ora; ti avvisiamo quando una è libera"]],
    ];
    if (col == null) return;
    EU.idiomaAgregar(D, PAT);
  }
});
