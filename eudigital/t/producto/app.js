/* Plantilla Producto estrella: un solo producto. La foto grande sobre su escenario de color, el precio,
   los colores o modelos, los precios por cantidad y «Lo quiero». Abajo los beneficios, cómo se usa,
   qué trae la caja, las entregas y las preguntas. El pedido sale por WhatsApp. */
EU.alListo(function (sitio) {
  "use strict";
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {}, ofrecerRepetir() {} };
  const ofertas = EU.promos || {
    calcular: () => ({ monto: 0, texto: "" }), lineas: () => [],
    caja: () => Object.assign(document.createElement("div"), { hidden: true, actualizar() {} }),
  };
  const envio = EU.envio || null;
  const c = sitio.c;
  const $ = (s) => document.querySelector(s);
  const esc = EU.esc;
  const usd = EU.usd;
  const tr = (s) => (EU.t ? EU.t(s) : s);
  const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const LINEA = "----------------------------------------";
  const WA_ICONO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';
  const SIN_FOTO = '<span class="sin-foto"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M6 15 24 7l18 8v18l-18 8-18-8z"/><path d="m6 15 18 8 18-8M24 23v18"/></svg></span>';
  const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICONOS = {
    rayo: ic('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
    bateria: ic('<rect x="2.5" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6.5 10.5v3M10 10.5v3M13.5 10.5v3"/>'),
    escudo: ic('<path d="M12 3 4 6v6c0 4.5 3.3 8 8 9 4.7-1 8-4.5 8-9V6z"/>'),
    gota: ic('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
    hoja: ic('<path d="M5 19C5 10 11 5 20 4c0 9-5 15-14 15z"/><path d="m5 19 7-7"/>'),
    reloj: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    maleta: ic('<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>'),
    corazon: ic('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
    estrella: ic('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
    check: ic('<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.8 2.8L16 10"/>'),
    caja: ic('<path d="m3 7 9-4 9 4v10l-9 4-9-4z"/><path d="m3 7 9 4 9-4M12 11v10"/>'),
    sol: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  };
  const CAMION = ic('<path d="M2 6h11v10H2zM13 9h4.5L21 12.5V16h-8"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>');
  const TIENDA = ic('<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM9 20v-5h6v5"/>');
  const PAQUETE = ic('<path d="m3 7 9-4 9 4v10l-9 4-9-4z"/><path d="m3 7 9 4 9-4M12 11v10M7.5 5l9 4"/>');
  const PAGO = ic('<rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 10h19M6 15h4"/>');
  const RELOJ = ICONOS.reloj;
  const VISTO = ICONOS.check;

  /* ───────── El producto ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const pr = c.producto || {};
  const PROD = {
    nombre: limpiar(pr.nombre, 60) || sitio.nombre,
    frase: limpiar(pr.frase, 90),
    precio: leerPrecio(pr.precio),
    fotos: (Array.isArray(pr.fotos) ? pr.fotos : []).map((u) => EU.url(u)).filter(Boolean).slice(0, 10),
    desc: limpiar(pr.desc, 600),
    tituloOp: limpiar(pr.tituloOpciones, 20) || "Color",
  };
  PROD.antes = leerPrecio(pr.antes) > PROD.precio ? leerPrecio(pr.antes) : 0;
  const color = (v) => (/^#[0-9a-f]{3,8}$/i.test(String(v || "").trim()) ? String(v).trim() : "");
  const OPS = (Array.isArray(pr.opciones) ? pr.opciones : []).filter((o) => o && o.id != null && limpiar(o.nombre, 24)).slice(0, 12)
    .map((o) => ({ id: String(o.id), nombre: limpiar(o.nombre, 24), color: color(o.color), foto: EU.url(o.foto) || "", agotado: !!o.agotado }));
  const OP = new Map(OPS.map((o) => [o.id, o]));
  const TODO_AGOTADO = !!pr.agotado || !(PROD.precio > 0) || (OPS.length > 0 && OPS.every((o) => o.agotado));
  // Precios por cantidad: [{ cantidad, precio }] más el de una unidad; el mejor precio para n unidades
  const PACKS = (Array.isArray(pr.packs) ? pr.packs : []).map((k) => ({ id: String(k.id || ""), cantidad: Math.floor(Number(k.cantidad) || 0), precio: leerPrecio(k.precio), etiqueta: limpiar(k.etiqueta, 20) }))
    .filter((k) => k.cantidad >= 2 && k.cantidad <= 50 && k.precio > 0 && k.precio < k.cantidad * PROD.precio)
    .sort((a, b) => a.cantidad - b.cantidad)
    .filter((k, i, a) => a.findIndex((x) => x.cantidad === k.cantidad) === i);
  function costo(n) {
    n = Math.max(0, Math.floor(n));
    const mejor = [0];
    for (let i = 1; i <= n; i++) {
      let m = mejor[i - 1] + PROD.precio;
      PACKS.forEach((k) => { if (k.cantidad <= i) m = Math.min(m, mejor[i - k.cantidad] + k.precio); });
      mejor.push(redondear(m));
    }
    return mejor[n];
  }
  const ahorroDe = (n) => redondear(n * PROD.precio - costo(n));
  const claveStock = (opId) => (opId ? EU.stock.clave("producto.opciones", opId) : "");
  const chica = (u) => (EU.miniatura || EU.url)(u);
  const nombreOp = (opId) => { const o = OP.get(opId); return PROD.nombre + (o ? " (" + o.nombre + ")" : ""); };
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en la tienda" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;
  const titulos = c.titulos || {};
  const TXT_BOTON = limpiar(titulos.boton, 24) || "Lo quiero";

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:producto:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const carrito = new Map(); // opción ("" sin opciones) → cantidad
  const yo = memoria.datos() || {};
  const guardado = ss.leer(CLAVE) || {};
  const opValida = (id) => (OPS.length ? OP.has(id) && !OP.get(id).agotado : id === "");
  function meterLinea(l) {
    if (!l || TODO_AGOTADO) return false;
    const id = String(l.id == null ? "" : l.id);
    if (!opValida(id)) return false;
    const cant = EU.stock.tope(claveStock(id), Math.min(99, Math.floor(Number(l.cant) || 0)));
    if (cant > 0) { carrito.set(id, cant); return true; }
    return false;
  }
  (Array.isArray(guardado.lineas) ? guardado.lineas : []).forEach(meterLinea);
  let tipo = TIPOS.some((t) => t.id === guardado.tipo) ? guardado.tipo : TIPOS.some((t) => t.id === yo.tipo) ? yo.tipo : (TIPOS[0] || {}).id || "llevar";
  let pago = guardado.pago || yo.pago || "";
  let opSel = OPS.length ? ((OPS.find((o) => o.id === guardado.op && !o.agotado) || OPS.find((o) => !o.agotado) || OPS[0]).id) : "";
  let cantSel = PACKS.length ? 1 : 1;
  const guardar = () => ss.poner(CLAVE, { lineas: [...carrito].map(([id, cant]) => ({ id, cant })), tipo, pago, op: opSel });

  const lineas = () => [...carrito].map(([id, cant]) => ({ id, cant, op: OP.get(id) || null }));
  const cuenta = () => lineas().reduce((s, l) => s + l.cant, 0);
  const sinPacks = () => redondear(cuenta() * PROD.precio);
  const subtotal = () => costo(cuenta());
  const esDelivery = () => tipo === "delivery";
  const delivery = () => (esDelivery() && cuenta() ? EU.costoDelivery(subtotal()) : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => redondear(subtotal() - descuento().monto + delivery());
  const bsTexto = (n) => (EU.tasa() > 0 ? EU.bs(n) : "");

  function cambiar(id, delta, sinAviso) {
    if (TODO_AGOTADO || !opValida(id)) return false;
    const antes = carrito.get(id) || 0;
    const n = Math.max(0, Math.min(99, antes + delta));
    if (delta > 0 && !EU.stock.alcanza(claveStock(id), n, nombreOp(id))) return false;
    if (n > 0) carrito.set(id, n); else carrito.delete(id);
    guardar();
    if (delta > 0 && !sinAviso && $("#hoja").hidden) toast(tr("Agregado al pedido"));
    if (delta > 0) EU.mascotaBrinca();
    actualizar(true);
    return true;
  }

  /* ───────── Cabecera ───────── */
  const n = c.negocio;
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const logo = chica(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  else $("#logo").textContent = sitio.nombre.replace(/^(la|el|los|las|tienda)\s+/i, "").trim().charAt(0).toUpperCase() || "P";
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado .largo").textContent = e.texto;
    $("#estado .corto").textContent = tr(e.abierto ? "Abierto" : "Cerrado");
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* ───────── La foto sobre su escenario ───────── */
  const fotoBase = PROD.fotos[0] || "";
  let fotosVista = [];
  function fotosDe(opId) {
    const o = OP.get(opId), lista = PROD.fotos.slice();
    if (o && o.foto) { if (lista.length) lista[0] = o.foto; else lista.push(o.foto); }
    return lista;
  }
  function pintarFotos() {
    fotosVista = fotosDe(opSel);
    const alt = (i) => PROD.nombre + (OP.get(opSel) && i === 0 ? ", " + OP.get(opSel).nombre : "") + (fotosVista.length > 1 ? " (" + (i + 1) + "/" + fotosVista.length + ")" : "");
    $("#fotos").innerHTML = fotosVista.length
      ? fotosVista.map((u, i) => `<figure><img src="${esc(u)}" alt="${esc(alt(i))}" data-zoom="${i}" loading="${i ? "lazy" : "eager"}" decoding="async"${i ? "" : ' fetchpriority="high"'}></figure>`).join("")
      : `<figure>${SIN_FOTO}</figure>`;
    const varias = fotosVista.length > 1;
    $("#puntos").innerHTML = varias ? fotosVista.map((_, i) => `<button type="button" data-ir="${i}" aria-label="${esc(tr("Foto") + " " + (i + 1))}" aria-current="${i === 0}"></button>`).join("") : "";
    $("#miniaturas").innerHTML = varias ? fotosVista.map((u, i) => `<button type="button" data-ir="${i}" aria-label="${esc(tr("Foto") + " " + (i + 1))}" aria-current="${i === 0}"><img src="${esc(chica(u))}" alt="" loading="lazy"></button>`).join("") : "";
    $("#foto-ant").hidden = $("#foto-sig").hidden = !varias;
    $("#fotos").scrollLeft = 0;
  }
  const fotoActual = () => { const el = $("#fotos"); return el.clientWidth ? Math.round(el.scrollLeft / el.clientWidth) : 0; };
  function irAFoto(i) {
    const el = $("#fotos"), max = Math.max(0, fotosVista.length - 1);
    i = Math.max(0, Math.min(max, i));
    el.scrollTo({ left: i * el.clientWidth, behavior: EU.reducido ? "auto" : "smooth" });
  }
  let fotoT;
  $("#fotos").addEventListener("scroll", () => {
    clearTimeout(fotoT);
    fotoT = setTimeout(() => {
      const i = fotoActual();
      document.querySelectorAll("#puntos [data-ir], #miniaturas [data-ir]").forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.ir) === i)));
    }, 60);
  }, { passive: true });
  $("#fotos").addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); irAFoto(fotoActual() + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); irAFoto(fotoActual() - 1); }
  });
  $("#foto-ant").addEventListener("click", () => irAFoto(fotoActual() - 1));
  $("#foto-sig").addEventListener("click", () => irAFoto(fotoActual() + 1));
  function pintarEscena() {
    const o = OP.get(opSel);
    const con = !!(o && o.color);
    if (con) document.documentElement.style.setProperty("--tinte", o.color);
    else document.documentElement.style.removeProperty("--tinte");
    $("#escena").classList.toggle("con-tinte", con);
  }
  // El sello del descuento en la esquina de la foto
  if (PROD.antes && !TODO_AGOTADO) {
    $("#sello-arriba").textContent = tr("Ahorra");
    $("#sello-pct").textContent = Math.round((1 - PROD.precio / PROD.antes) * 100) + "%";
    $("#sello").hidden = false;
  }

  /* ───────── La caja de compra ───────── */
  $("#producto-t").textContent = PROD.nombre;
  if (PROD.frase) { $("#frase").textContent = PROD.frase; $("#frase").hidden = false; }
  $("#precio").textContent = usd(PROD.precio);
  if (PROD.antes) { $("#antes").textContent = usd(PROD.antes); $("#antes").hidden = false; $("#ahorro").textContent = tr("Ahorras") + " " + usd(PROD.antes - PROD.precio); $("#ahorro").hidden = false; }
  if (bsTexto(PROD.precio)) { $("#bs").textContent = bsTexto(PROD.precio); $("#bs").hidden = false; }
  $("#agotado").hidden = !TODO_AGOTADO;
  $("#opciones-t").textContent = PROD.tituloOp;

  function pintarColores() {
    $("#opciones-caja").hidden = OPS.length < 2 && !(OPS.length === 1 && OPS[0].color);
    const o = OP.get(opSel);
    $("#opcion-nombre").textContent = o ? o.nombre + (o.agotado ? " · " + tr("Agotado") : "") : "";
    $("#colores").innerHTML = OPS.map((x) => `<button class="color${x.agotado ? " sin" : ""}" type="button" data-op="${esc(x.id)}" aria-pressed="${x.id === opSel}" style="--c:${esc(x.color || "var(--hoja-2)")}" aria-label="${esc(x.nombre + (x.agotado ? ", " + tr("Agotado") : ""))}"><i aria-hidden="true"></i>${esc(x.nombre)}</button>`).join("");
  }
  const quedanDe = (id) => (id || !OPS.length ? EU.stock.etiqueta(claveStock(id)) : "");
  function pintarPacks() {
    const hay = PACKS.length > 0 && !TODO_AGOTADO;
    $("#packs-caja").hidden = !hay;
    $("#cant-caja").hidden = hay || TODO_AGOTADO;
    $("#quedan").textContent = quedanDe(opSel);
    if (hay) {
      const filas = [{ cantidad: 1, precio: PROD.precio, etiqueta: "" }].concat(PACKS);
      $("#packs").style.setProperty("--n", filas.length);
      $("#packs").classList.toggle("muchos", filas.length > 3);
      $("#packs").innerHTML = filas.map((k) => {
        const ahorra = redondear(k.cantidad * PROD.precio - k.precio);
        return `<button class="pack" type="button" data-cant="${k.cantidad}" aria-pressed="${cantSel === k.cantidad}">
          ${k.etiqueta ? `<span class="eti">${esc(k.etiqueta)}</span>` : ""}
          <span class="cuantos">${esc(k.cantidad === 1 ? tr("1 unidad") : k.cantidad + " " + tr("unidades"))}</span>
          <span class="total">${esc(usd(k.precio))}</span>
          ${k.cantidad > 1 ? `<span class="cu">${esc(usd(k.precio / k.cantidad) + " " + tr("c/u"))}</span>` : `<span class="cu">${esc(tr("Precio normal"))}</span>`}
          ${ahorra > 0 ? `<span class="ahorra">${esc(tr("Ahorras") + " " + usd(ahorra))}</span>` : ""}</button>`;
      }).join("");
    }
    $("#cant").textContent = cantSel;
  }
  function pintarQuiero() {
    const b = $("#quiero");
    b.disabled = TODO_AGOTADO || (OPS.length > 0 && (!OP.get(opSel) || OP.get(opSel).agotado));
    $("#quiero-txt").textContent = TODO_AGOTADO ? tr("Agotado") : b.disabled ? tr("Este color está agotado") : tr(TXT_BOTON);
    $("#quiero-total").textContent = b.disabled ? "" : usd(costo(cantSel));
    $("#preguntar-txt").textContent = TODO_AGOTADO ? tr("Preguntar cuándo llega") : tr("Preguntar por WhatsApp");
  }
  function elegirOp(id) {
    if (!OP.has(id) || id === opSel) return;
    opSel = id;
    guardar();
    pintarColores(); pintarEscena(); pintarFotos(); pintarPacks(); pintarQuiero(); pintarBarra();
  }
  function quiero() {
    if ($("#quiero").disabled) return;
    const id = OPS.length ? opSel : "";
    const antes = carrito.get(id) || 0;
    if (!EU.stock.alcanza(claveStock(id), antes + cantSel, nombreOp(id))) return;
    carrito.set(id, Math.min(99, antes + cantSel));
    guardar();
    EU.mascotaBrinca();
    actualizar(true);
    abrirPedido();
  }

  /* ───────── Confianza: lo que ofrece, debajo del botón ───────── */
  const confianza = [];
  if (OFRECE_DELIVERY) confianza.push([CAMION, GRATIS > 0 ? "Delivery gratis desde " + EU.dineroCorto(GRATIS) : "Delivery"]);
  if (EU.encomienda.activa()) confianza.push([PAQUETE, "Envíos a todo el país"]);
  if (TIPOS.some((t) => t.id === "llevar" || t.id === "aqui")) confianza.push([TIENDA, "Retiro en tienda"]);
  if (limpiar(c.garantia, 300)) confianza.push([ICONOS.escudo, "Con garantía"]);
  const pagos = (c.pagos || []).filter((m) => m && m.nombre).map((m) => limpiar(m.nombre, 30));
  if (pagos.length) confianza.push([PAGO, pagos.slice(0, 2).join(", ") + (pagos.length > 2 ? " " + tr("y más") : "")]);
  $("#confianza").innerHTML = confianza.slice(0, 4).map(([i, t]) => `<li>${i}<span>${esc(tr(t))}</span></li>`).join("");

  /* ───────── Secciones de abajo ───────── */
  const BEN = (Array.isArray(c.beneficios) ? c.beneficios : []).filter((b) => b && limpiar(b.titulo, 40)).slice(0, 8);
  $("#beneficios").hidden = !BEN.length;
  $("#beneficios-t").textContent = limpiar(titulos.beneficios, 40) || tr("Por qué te va a encantar");
  $("#beneficios-l").style.setProperty("--cols", BEN.length % 3 === 0 || BEN.length > 6 && BEN.length % 4 ? 3 : Math.min(4, BEN.length));
  $("#beneficios-l").innerHTML = BEN.map((b) => `<li><span class="ico">${ICONOS[b.icono] || ICONOS.check}</span><b>${esc(limpiar(b.titulo, 40))}</b>${limpiar(b.texto, 140) ? `<p>${esc(limpiar(b.texto, 140))}</p>` : ""}</li>`).join("");
  $("#detalle").hidden = !PROD.desc;
  $("#desc").textContent = PROD.desc;
  const PASOS = (Array.isArray(c.pasos) ? c.pasos : []).filter((s) => s && limpiar(s.titulo, 40)).slice(0, 5);
  $("#pasos").hidden = !PASOS.length;
  $("#pasos-t").textContent = limpiar(titulos.pasos, 40) || tr("Así de fácil se usa");
  $("#pasos-l").innerHTML = PASOS.map((s) => `<li><b>${esc(limpiar(s.titulo, 40))}</b>${limpiar(s.texto, 140) ? `<p>${esc(limpiar(s.texto, 140))}</p>` : ""}</li>`).join("");
  const INC = (Array.isArray(c.incluye) ? c.incluye : []).map((x) => limpiar(x && typeof x === "object" ? x.nombre : x, 60)).filter(Boolean).slice(0, 10);
  const GAR = limpiar(c.garantia, 300);
  $("#incluye-caja").hidden = !INC.length;
  $("#incluye-l").innerHTML = INC.map((t) => `<li>${VISTO}<span>${esc(t)}</span></li>`).join("");
  $("#garantia-caja").hidden = !GAR;
  $("#garantia").textContent = GAR;
  $("#incluye").hidden = !INC.length && !GAR;

  function pintarEntregas() {
    const items = [];
    if (OFRECE_DELIVERY) {
      const nota = (envio ? envio.nota() : "") || limpiar(c.pedidos.notaDelivery, 160);
      const gratis = GRATIS > 0 ? tr("Gratis en compras desde") + " " + EU.dineroCorto(GRATIS) + ". " : "";
      items.push(`<li><span class="ent-t">${CAMION}${esc(tr("Delivery"))}</span><p>${esc(gratis + tr(nota || "Te llevamos el pedido a tu casa."))}</p></li>`);
    }
    if (EU.encomienda.activa()) {
      const emp = EU.encomienda.empresas();
      items.push(`<li><span class="ent-t">${PAQUETE}${esc(tr("Envíos a todo el país"))}</span><p>${esc(tr(EU.encomienda.nota()))}</p>${emp.length ? `<div class="emp">${emp.map((x) => `<span>${esc(x)}</span>`).join("")}</div>` : ""}</li>`);
    }
    if (TIPOS.some((t) => t.id === "llevar" || t.id === "aqui")) {
      const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
      items.push(`<li><span class="ent-t">${TIENDA}${esc(tr("Retiro en tienda"))}</span><p>${esc(dir ? tr("Pasa a buscarlo en") + " " + dir + "." : tr("Pasa a buscarlo. Te damos la dirección por WhatsApp."))}</p></li>`);
    }
    $("#entregas-l").innerHTML = items.join("");
    const tiempo = limpiar((c.entregas || {}).tiempo, 200);
    $("#tiempo").innerHTML = tiempo ? RELOJ + `<span>${esc(tiempo)}</span>` : "";
    $("#tiempo").hidden = !tiempo;
    $("#entregas").hidden = !items.length && !tiempo;
  }
  pintarEntregas();

  const PREG = (Array.isArray(c.preguntas) ? c.preguntas : []).filter((q) => q && limpiar(q.nombre, 100)).slice(0, 12);
  $("#preguntas").hidden = !PREG.length;
  $("#preguntas-l").innerHTML = PREG.map((q) => `<details><summary>${esc(limpiar(q.nombre, 100))}</summary>${limpiar(q.desc, 400) ? `<p>${esc(limpiar(q.desc, 400))}</p>` : ""}</details>`).join("");

  /* ───────── Preguntar por WhatsApp ───────── */
  function enlacePregunta(e, texto) {
    if (EU.enPanel) { e.preventDefault(); toast(tr("En la vista previa no se envían mensajes.")); return; }
    e.currentTarget.href = EU.wa(texto);
  }
  $("#preguntar").addEventListener("click", (e) => {
    const o = OP.get(opSel);
    enlacePregunta(e, ["*Hola, " + sitio.nombre + "* 👋", "Me interesa: *" + PROD.nombre + "*" + (o ? " (" + o.nombre + ")" : "") + " - " + usd(PROD.precio), TODO_AGOTADO || (o && o.agotado) ? "¿Cuándo les llega?" : "Tengo una pregunta:"].join("\n"));
  });
  $("#otra-pregunta").addEventListener("click", (e) => enlacePregunta(e, ["*Hola, " + sitio.nombre + "* 👋", "Tengo una pregunta sobre *" + PROD.nombre + "*:"].join("\n")));

  /* ───────── Barra fija ───────── */
  let botonVisible = true;
  function pintarBarra(saltar) {
    const u = cuenta();
    const mostrar = u > 0 || (!botonVisible && !$("#quiero").disabled);
    $("#barra").classList.toggle("fuera", !mostrar);
    $("#barra").setAttribute("aria-hidden", String(!mostrar));
    $("#ver-pedido").tabIndex = mostrar ? 0 : -1;
    if (u > 0) {
      $("#barra-precio").textContent = usd(total());
      $("#barra-sub").textContent = u === 1 ? PROD.nombre : u + " " + tr("unidades") + (ahorroDe(u) > 0 ? " · " + tr("Ahorras") + " " + usd(ahorroDe(u)) : "");
      $("#cuenta").hidden = false; $("#cuenta").textContent = u;
      $("#ver-txt").textContent = tr("Ver mi pedido");
      $("#ver-pedido").classList.remove("sin-badge");
      $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + ": " + u + " · " + usd(total()));
    } else {
      $("#barra-precio").textContent = usd(costo(cantSel));
      const o = OP.get(opSel);
      $("#barra-sub").textContent = PROD.nombre + (o ? " · " + o.nombre : "");
      $("#cuenta").hidden = true;
      $("#ver-txt").textContent = tr(TXT_BOTON);
      $("#ver-pedido").classList.add("sin-badge");
      $("#ver-pedido").setAttribute("aria-label", tr(TXT_BOTON) + ": " + PROD.nombre);
    }
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { botonVisible = es[0].isIntersecting; pintarBarra(); }).observe($("#quiero"));
  }

  /* ───────── La hoja del pedido ───────── */
  function pintarLineas() {
    $("#lineas").innerHTML = lineas().map((l) => {
      const foto = (l.op && l.op.foto) || fotoBase;
      const sub = l.op ? `<i style="--c:${esc(l.op.color || "var(--hoja-2)")}"></i>${esc(l.op.nombre)} · ${esc(usd(PROD.precio))}` : esc(usd(PROD.precio));
      return `<div class="linea"><div class="mini-img">${foto ? `<img src="${esc(chica(foto))}" alt="" loading="lazy">` : SIN_FOTO}</div>
        <div><h4>${esc(PROD.nombre)}</h4><span class="sub">${sub}</span></div>
        <div class="der"><b class="num">${esc(usd(PROD.precio * l.cant))}</b><div class="paso mini"><button type="button" data-menos="${esc(l.id)}" aria-label="${esc(tr("Uno menos") + ": " + nombreOp(l.id))}">−</button><span class="num">${l.cant}</span><button type="button" data-mas="${esc(l.id)}" aria-label="${esc(tr("Uno más") + ": " + nombreOp(l.id))}">+</button></div></div></div>`;
    }).join("");
    const otros = OPS.filter((o) => !o.agotado && !carrito.has(o.id));
    $("#otro-color").hidden = !otros.length;
    $("#otro-color").innerHTML = otros.length ? `<span>${esc(tr("Agregar otro") + " " + PROD.tituloOp.toLowerCase() + ":")}</span>` + otros.map((o) => `<button class="color" type="button" data-mas="${esc(o.id)}" style="--c:${esc(o.color || "var(--hoja-2)")}"><i aria-hidden="true"></i>${esc(o.nombre)}</button>`).join("") : "";
  }
  function pintarCuentas() {
    const u = cuenta(), s = subtotal(), d = descuento(), filas = [`<div><span>${esc(u + " " + tr(u === 1 ? "unidad" : "unidades"))}</span><b>${esc(usd(sinPacks()))}</b></div>`];
    if (sinPacks() - s > 0.004) filas.push(`<div class="menos"><span>${tr("Precio por cantidad")}</span><span>-${esc(usd(sinPacks() - s))}</span></div>`);
    if (d.monto > 0) filas.push(`<div class="menos"><span>${esc(d.texto)}</span><span>-${esc(usd(d.monto))}</span></div>`);
    if (esDelivery()) {
      const normal = envio ? envio.estado().precio : 0;
      if (envio && envio.esGratis(s)) filas.push(`<div class="gratis"><span>${tr("Delivery")}</span><span>${normal > 0 ? `<s>${esc(usd(normal))}</s>` : ""}${tr("Gratis")}</span></div>`);
      else filas.push(`<div><span>${tr("Delivery")}</span><b>${delivery() > 0 ? esc(usd(delivery())) : tr("Se confirma por WhatsApp")}</b></div>`);
    }
    if (tipo === "encomienda") filas.push(`<div><span>${tr("Envío")}</span><b>${tr(EU.encomienda.costo())}</b></div>`);
    filas.push(`<div class="total"><span>${tr("Total")}</span><strong class="num">${esc(usd(total()))}</strong></div>`);
    if (EU.tasa() > 0) filas.push(`<div class="bs-total"><span>${esc(EU.bs(total()))}</span></div>`);
    $("#cuentas").innerHTML = filas.join("");
  }
  function pintarPago() {
    const disp = EU.pagos.disponibles(tipo);
    if (!disp.some((m) => m.id === pago)) pago = "";
    $("#pago").innerHTML = EU.pagos.html(tipo, pago, "pago");
    $("#pago-detalle").innerHTML = pago ? EU.pagos.detalle(pago, total()) : "";
  }
  function pintarHoja() {
    if ($("#hoja").hidden || !$("#pedido-listo").hidden) return;
    const hay = cuenta() > 0;
    $("#pedido-lleno").hidden = !hay;
    $("#pedido-vacio").hidden = hay;
    if (!hay) return;
    pintarLineas();
    $("#campo-dir").hidden = !esDelivery();
    const enc = document.getElementById("campo-enc");
    if (enc) enc.hidden = tipo !== "encomienda";
    pintarPago();
    cupon.actualizar();
    pintarCuentas();
  }
  function actualizar(saltar) {
    pintarBarra(!!saltar);
    pintarHoja();
  }

  /* Abrir y cerrar la hoja y el visor (con «atrás» del teléfono) */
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
    el.hidden = true; if (velo) velo.hidden = true;
    if ($("#hoja").hidden && $("#visor").hidden) { document.body.style.overflow = ""; if (abiertaCon && abiertaCon.focus) abiertaCon.focus({ preventScroll: true }); abiertaCon = null; }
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
  function abrirVisor(i) {
    const u = fotosVista[i];
    if (!u) return;
    $("#visor-img").src = u;
    $("#visor-img").alt = PROD.nombre;
    abrir($("#visor"), null);
  }
  const cerrarVisor = () => cerrar($("#visor"), null);

  /* ───────── Datos de quien compra y envío ───────── */
  $("#tipos-caja").hidden = TIPOS.length < 2;
  $("#tipos").innerHTML = TIPOS.map((t) => `<input type="radio" name="tipo" id="t-${t.id}" value="${t.id}"${t.id === tipo ? " checked" : ""}><label for="t-${t.id}">${tr(t.nombre)}</label>`).join("");
  $("#nota-delivery").textContent = envio ? envio.nota() : c.pedidos.notaDelivery || "";
  if (envio) $("#campo-dir").append(envio.caja({ alCambiar: () => actualizar() }));
  if (EU.encomienda.activa()) $("#campo-dir").after(EU.encomienda.caja());
  const cupon = ofertas.caja({ subtotal, alCambiar: () => actualizar() });
  $("#pago").before(cupon);
  if (!EU.estado().abierto) { $("#cerrado").textContent = EU.estado().texto + ". " + tr("Puedes enviar tu pedido y te respondemos apenas abramos."); $("#cerrado").hidden = false; }

  function falta() {
    if (!cuenta()) return ["Agrega al menos una unidad.", null];
    if (!limpiar($("#cliente").value, 60)) return ["Escribe tu nombre para el pedido.", $("#cliente")];
    if (esDelivery() && !limpiar($("#direccion").value, 200)) return ["Escribe la dirección de entrega.", $("#direccion")];
    if (tipo === "encomienda") { const fe = EU.encomienda.falta(); if (fe) return fe; }
    if (EU.pagos.disponibles(tipo).length && !pago) return ["Elige cómo vas a pagar.", $("#pago input")];
    return null;
  }
  function codigo() {
    const letras = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let azar;
    try { azar = Array.from(crypto.getRandomValues(new Uint8Array(4))); } catch (_) { azar = [0, 0, 0, 0].map(() => Math.floor(Math.random() * 256)); }
    return azar.map((b) => letras[b % letras.length]).join("");
  }
  function mensaje(cod) {
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200), u = cuenta();
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    const ahorro = redondear(sinPacks() - s);
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 🛍️",
      "*Código:* " + cod,
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
      "*Entrega:* " + (t ? t.nombre : ""),
    ].concat(esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map((l) => "- " + l.cant + "x " + nombreOp(l.id) + " - " + usd(l.cant * PROD.precio)),
      [LINEA, "*Unidades:* " + u],
      ahorro > 0 ? ["*Precio por cantidad:* -" + usd(ahorro)] : [],
      ["*Subtotal:* " + usd(s)],
      ofertas.lineas(s),
      lineaDelivery,
      ["*Total a pagar:* " + EU.conMoneda(total())],
      EU.pagos.lineas(pago, total()),
      [LINEA],
      nota ? ["📝 *Notas:* " + nota, LINEA] : [],
      ["¡Quedo a la espera de su confirmación!"]).join("\n");
  }
  function enviar(e) {
    const f = falta();
    if (f) { e.preventDefault(); $("#error").textContent = tr(f[0]); $("#error").hidden = false; if (f[1]) f[1].focus(); return; }
    if (EU.enPanel) { e.preventDefault(); $("#error").textContent = tr("En la vista previa no se envían pedidos."); $("#error").hidden = false; return; }
    const usos = lineas().map((l) => ({ clave: claveStock(l.id), cantidad: l.cant, nombre: nombreOp(l.id) }));
    if (!EU.stock.revisar(usos)) { e.preventDefault(); return; }
    const cod = codigo(), url = EU.wa(mensaje(cod)), t = TIPOS.find((x) => x.id === tipo);
    e.currentTarget.href = url;
    const u = cuenta(), unidad = u ? redondear(subtotal() / u) : PROD.precio; // con precio por cantidad, cada una sale al promedio
    EU.registrarPedido({
      items: lineas().map((l) => ({ nombre: nombreOp(l.id), cantidad: l.cant, precio: unidad, clave: claveStock(l.id) })),
      total: total(), tipo: t && t.nombre, pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: nombreOp(l.id), cantidad: l.cant })), total: total(), datos: { lineas: lineas().map((l) => ({ id: l.id, cant: l.cant })), tipo } },
    });
    setTimeout(() => mostrarListo(cod, url), 0);
  }
  function mostrarListo(cod, url) {
    $("#pedido-lleno").hidden = true;
    const caja = $("#pedido-listo");
    caja.hidden = false;
    caja.innerHTML = `<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.")}</p>
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${tr("Abrir WhatsApp otra vez")}</a>
      <button class="seguir" type="button" id="otra-compra">${tr("Empezar otro pedido")}</button></div>`;
    $("#otra-compra").addEventListener("click", () => {
      carrito.clear(); $("#notas").value = "";
      guardar();
      caja.hidden = true;
      cerrarPedido();
      actualizar();
      toast(tr("Listo para otro pedido"));
    });
  }

  /* ───────── Eventos ───────── */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-mas],[data-menos],[data-op],[data-cant],[data-ir],[data-zoom],[data-cerrar],#ver-pedido,#velo,#quiero,#cant-mas,#cant-menos,#visor,#visor-cerrar");
    if (!el) return;
    if (el.id === "visor-cerrar" || (el.id === "visor" && e.target === el)) { cerrarVisor(); return; }
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "quiero") { quiero(); return; }
    if (el.id === "ver-pedido") { if (cuenta()) abrirPedido(); else quiero(); return; }
    if (el.id === "cant-mas") { cantSel = Math.min(99, cantSel + 1); pintarPacks(); pintarQuiero(); pintarBarra(); return; }
    if (el.id === "cant-menos") { cantSel = Math.max(1, cantSel - 1); pintarPacks(); pintarQuiero(); pintarBarra(); return; }
    if (el.dataset.zoom != null) { abrirVisor(Number(el.dataset.zoom)); return; }
    if (el.dataset.ir != null) { irAFoto(Number(el.dataset.ir)); return; }
    if (el.dataset.op != null) { elegirOp(el.dataset.op); return; }
    if (el.dataset.cant != null) { cantSel = Number(el.dataset.cant) || 1; pintarPacks(); pintarQuiero(); pintarBarra(); return; }
    if (el.dataset.mas != null) { cambiar(el.dataset.mas, 1, true); return; }
    if (el.dataset.menos != null) { cambiar(el.dataset.menos, -1); return; }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#visor").hidden) cerrarVisor();
    else if (!$("#hoja").hidden) cerrarPedido();
  });
  $("#enviar").addEventListener("click", enviar);
  $("#form").addEventListener("submit", (e) => e.preventDefault());
  $("#form").addEventListener("change", (e) => {
    if (e.target.name === "pago") { pago = e.target.value; guardar(); $("#error").hidden = true; pintarHoja(); pintarBarra(); return; }
    if (e.target.name === "tipo") { tipo = e.target.value; guardar(); $("#error").hidden = true; pintarHoja(); pintarBarra(); }
  });
  $("#form").addEventListener("input", () => { $("#error").hidden = true; });

  let toastT;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1500); }

  /* ───────── Información y arranque ───────── */
  $("#info-l").innerHTML = EU.htmlInfo({ titulo: "Contacto", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  textosPropios();
  pintarColores();
  pintarEscena();
  pintarFotos();
  pintarPacks();
  pintarQuiero();
  pintarBarra(false);
  memoria.rellenar({ nombre: $("#cliente"), direccion: $("#direccion") });
  if (EU.sellos) EU.sellos.montar($("#cliente")); // la casilla de la tarjeta de sellos, si el dueño la encendió
  memoria.ofrecerRepetir((datos) => {
    if (cuenta()) return 0;
    let cuantos = 0;
    (Array.isArray(datos && datos.lineas) ? datos.lineas : []).forEach((l) => { if (meterLinea(l)) cuantos++; });
    if (!cuantos) return 0;
    if (TIPOS.some((t) => t.id === datos.tipo)) { tipo = datos.tipo; const r = document.getElementById("t-" + tipo); if (r) r.checked = true; }
    guardar();
    actualizar();
    abrirPedido();
    return cuantos;
  });

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Lo quiero": ["I want it", "Eu quero", "Lo voglio"], "Abierto": ["Open", "Aberto", "Aperto"], "Cerrado": ["Closed", "Fechado", "Chiuso"], "Color": ["Color", "Cor", "Colore"], "Modelo": ["Model", "Modelo", "Modello"], "Talla": ["Size", "Tamanho", "Taglia"], "Aroma": ["Scent", "Aroma", "Profumo"],
      "Elige cuántas": ["Choose how many", "Escolha quantas", "Scegli quante"], "Cantidad": ["Quantity", "Quantidade", "Quantità"], "1 unidad": ["1 unit", "1 unidade", "1 unità"], "unidad": ["unit", "unidade", "unità"], "unidades": ["units", "unidades", "unità"],
      "c/u": ["each", "cada", "cad."], "Precio normal": ["Regular price", "Preço normal", "Prezzo normale"], "Ahorras": ["You save", "Você economiza", "Risparmi"], "Ahorra": ["Save", "Economize", "Risparmia"],
      "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Este color está agotado": ["This color is sold out", "Esta cor está esgotada", "Questo colore è esaurito"],
      "Está agotado. Pregúntanos cuándo llega.": ["It's sold out. Ask us when it's back.", "Está esgotado. Pergunte quando chega.", "È esaurito. Chiedici quando torna."],
      "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"], "Preguntar cuándo llega": ["Ask when it's back", "Perguntar quando chega", "Chiedi quando torna"],
      "Foto": ["Photo", "Foto", "Foto"], "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"], "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"], "Fotos del producto": ["Product photos", "Fotos do produto", "Foto del prodotto"], "Foto en grande": ["Large photo", "Foto ampliada", "Foto grande"],
      "Delivery": ["Delivery", "Entrega", "Consegna"], "Envíos a todo el país": ["Nationwide shipping", "Envio para todo o país", "Spedizioni in tutto il paese"], "Retiro en tienda": ["Store pickup", "Retirada na loja", "Ritiro in negozio"], "Con garantía": ["With warranty", "Com garantia", "Con garanzia"], "y más": ["and more", "e mais", "e altro"],
      "Por qué te va a encantar": ["Why you'll love it", "Por que você vai amar", "Perché ti piacerà"], "Sobre el producto": ["About the product", "Sobre o produto", "Sul prodotto"], "Así de fácil se usa": ["This easy to use", "Fácil assim de usar", "Così facile da usare"],
      "Qué trae la caja": ["What's in the box", "O que vem na caixa", "Cosa c'è nella scatola"], "Garantía": ["Warranty", "Garantia", "Garanzia"], "Entregas y envíos": ["Delivery and shipping", "Entregas e envios", "Consegne e spedizioni"],
      "Gratis en compras desde": ["Free on orders from", "Grátis em compras a partir de", "Gratis per ordini da"], "Te llevamos el pedido a tu casa.": ["We bring your order to your home.", "Levamos o pedido até sua casa.", "Ti portiamo l'ordine a casa."],
      "Pasa a buscarlo en": ["Pick it up at", "Retire em", "Ritiralo in"], "Pasa a buscarlo. Te damos la dirección por WhatsApp.": ["Pick it up. We'll send you the address on WhatsApp.", "Retire na loja. Enviamos o endereço pelo WhatsApp.", "Ritiralo. Ti diamo l'indirizzo su WhatsApp."],
      "Formas de pago": ["Payment methods", "Formas de pagamento", "Metodi di pagamento"], "Preguntas frecuentes": ["Frequently asked questions", "Perguntas frequentes", "Domande frequenti"], "¿Otra pregunta? Escríbenos": ["Another question? Message us", "Outra pergunta? Escreva para nós", "Un'altra domanda? Scrivici"],
      "Contacto": ["Contact", "Contato", "Contatti"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"],
      "Cerrar": ["Close", "Fechar", "Chiudi"], "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en la tienda": ["I'll buy at the store", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: María Pérez": ["E.g. Mary Smith", "Ex.: Maria Silva", "Es.: Maria Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: es para regalo": ["E.g. it's a gift", "Ex.: é para presente", "Es.: è un regalo"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir mirando": ["Keep browsing", "Continuar olhando", "Continua a guardare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Elige tu color y toca «Lo quiero».": ["Choose your color and tap “I want it”.", "Escolha sua cor e toque em «Eu quero».", "Scegli il colore e tocca «Lo voglio»."],
      "Agregar otro": ["Add another", "Adicionar outra", "Aggiungi un altro"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"], "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Precio por cantidad": ["Quantity price", "Preço por quantidade", "Prezzo per quantità"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "Agrega al menos una unidad.": ["Add at least one unit.", "Adicione pelo menos uma unidade.", "Aggiungi almeno un'unità."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Batidos donde estés": ["Smoothies wherever you are", "Vitaminas onde você estiver", "Frullati ovunque tu sia"],
    };
    const PAT = [
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Uno menos|Uno más|Ver mi pedido|Lo quiero|Foto): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Foto (\d+)$/, ["Photo $1", "Foto $1", "Foto $1"]],
      [/^Delivery gratis desde (.+)$/, ["Free delivery from $1", "Entrega grátis a partir de $1", "Consegna gratuita da $1"]],
      [/^Ahorras (.+)$/, ["You save $1", "Você economiza $1", "Risparmi $1"]],
      [/^(\d+) unidades$/, ["$1 units", "$1 unidades", "$1 unità"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
