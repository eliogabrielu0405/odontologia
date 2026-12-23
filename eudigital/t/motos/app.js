/* Plantilla Motos: el mostrador de repuestos. El cliente elige su moto en «¿Qué moto tienes?» y la tienda
   muestra solo lo que le sirve; filtra por sección o busca por nombre o código; toca un repuesto y ve sus
   fotos y detalles. El pedido sale por WhatsApp con la moto del cliente escrita. */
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
  const normalizar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const LINEA = "----------------------------------------";
  const FOTOS_ICONO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="1.5" y="4" width="10" height="9.5" rx="1.5"/><path d="M4.5 4V2.5h10v9.5H11.5"/></svg>';
  const IZQ = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>';
  const DER = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4l6 6-6 6"/></svg>';
  const CHECK = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10" cy="10" r="8.2"/><path d="M6.4 10.3l2.4 2.4 4.8-5"/></svg>';
  const EQUIS = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8"/></svg>';
  const RUEDA = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7.6"/><circle cx="10" cy="10" r="2.2"/><path d="M10 2.4v5.4M10 12.2v5.4M2.4 10h5.4M12.2 10h5.4"/></svg>';
  // Una pieza mecánica genérica para lo que no tiene foto: una tuerca
  const SIN_FOTO = '<span class="sin"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M24 5 40.5 14.5v19L24 43 7.5 33.5v-19z"/><circle cx="24" cy="24" r="7.5"/></svg></span>';
  const WA_ICONO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';
  // Íconos de los servicios y de los puntos fuertes (se reparten en orden)
  const ICONOS = [
    '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13.5" cy="13.5" r="8.5"/><path d="M20 20l7.5 7.5"/></svg>',
    '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 4.5a6.5 6.5 0 0 0-6.2 8.5L4.5 22.8a3 3 0 0 0 4.2 4.2l9.8-9.8a6.5 6.5 0 0 0 8.5-6.2l-4 1.5-3.5-3.5 1.5-4z"/></svg>',
    '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 8h16v13h-16zM18.5 12.5h6l4.5 4.5v4h-10.5"/><circle cx="8" cy="23" r="2.8"/><circle cx="23" cy="23" r="2.8"/></svg>',
    '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3.5 26.5 7.5v7.5c0 6.5-4.5 11.2-10.5 13.5C10 26.2 5.5 21.5 5.5 15V7.5z"/><path d="M11 16l3.5 3.5L21 13"/></svg>',
  ];

  /* ───────── Motos, secciones y repuestos ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const cat_ = c.catalogo || {};
  const MOTOS = (cat_.motos || []).filter((m) => m && m.id && limpiar(m.nombre, 40)).map((m) => ({ id: String(m.id), nombre: limpiar(m.nombre, 40) }));
  const MOTO = new Map(MOTOS.map((m) => [m.id, m]));
  const CATS = (cat_.categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 30)).map((k) => ({ id: String(k.id), nombre: limpiar(k.nombre, 30), foto: k.foto || "" }));
  const CAT = new Map(CATS.map((k) => [k.id, k]));
  const PIEZAS = (cat_.productos || []).filter((p) => p && p.id && limpiar(p.nombre, 60)).map((p) => {
    const precio = leerPrecio(p.precio), antes = leerPrecio(p.antes);
    const fotos = (Array.isArray(p.fotos) ? p.fotos : [p.foto]).map((u) => EU.url(u)).filter(Boolean).slice(0, 6);
    const detalles = (Array.isArray(p.detalles) ? p.detalles : []).filter(Array.isArray).map((x) => [limpiar(x[0], 30), limpiar(x[1], 80)]).filter((x) => x[0] && x[1]).slice(0, 6);
    const motos = (Array.isArray(p.motos) ? p.motos : []).map(String).filter((id) => MOTO.has(id));
    return { id: String(p.id), cat: CAT.has(String(p.cat)) ? String(p.cat) : "", nombre: limpiar(p.nombre, 60), codigo: limpiar(p.codigo, 24), precio, antes: antes > precio ? antes : 0, fotos, detalles,
      desc: limpiar(p.desc, 240), universal: !!p.universal || (!motos.length && !MOTOS.length), motos,
      destacado: !!p.destacado, agotado: !!p.agotado || !(precio > 0) };
  });
  const orden = (p) => (p.agotado ? 2 : p.destacado ? 0 : 1);
  const LISTA = PIEZAS.map((p, i) => [p, i]).sort((a, b) => orden(a[0]) - orden(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const POR_ID = new Map(PIEZAS.map((p) => [p.id, p]));
  const menu = c.menu || {};
  const claveStock = (id) => EU.stock.clave("catalogo.productos", id, "");
  const chica = (u) => (EU.miniatura || EU.url)(u);
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en el local" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ───────── La moto del cliente (se recuerda en este teléfono) ───────── */
  const ls = {
    leer(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (_) { /* sin almacenamiento */ } },
  };
  const CLAVE_MOTO = "eu:motos:moto:" + (sitio.slug || "demo");
  let moto = MOTO.has(String(ls.leer(CLAVE_MOTO) || "")) ? String(ls.leer(CLAVE_MOTO)) : "";
  const sirve = (p, m) => p.universal || (m ? p.motos.includes(m) : false);
  const nombresMotos = (p) => p.motos.map((id) => (MOTO.get(id) || {}).nombre).filter(Boolean);

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:motos:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const carrito = new Map(); // id → cantidad
  const yo = memoria.datos() || {};
  const guardado = ss.leer(CLAVE) || {};
  function meterLinea(l) {
    const p = l && POR_ID.get(String(l.id));
    if (!p || p.agotado) return false;
    const cant = EU.stock.tope(claveStock(p.id), Math.min(99, Math.floor(Number(l.cant) || 0)));
    if (cant > 0) { carrito.set(p.id, cant); return true; }
    return false;
  }
  (Array.isArray(guardado.lineas) ? guardado.lineas : []).forEach(meterLinea);
  let tipo = TIPOS.some((t) => t.id === guardado.tipo) ? guardado.tipo : TIPOS.some((t) => t.id === yo.tipo) ? yo.tipo : (TIPOS[0] || {}).id || "llevar";
  let pago = guardado.pago || yo.pago || "";
  const guardar = () => ss.poner(CLAVE, { lineas: [...carrito].map(([id, cant]) => ({ id, cant })), tipo, pago });

  const lineas = () => [...carrito].map(([id, cant]) => ({ id, cant, p: POR_ID.get(id) })).filter((l) => l.p);
  const cuenta = () => lineas().reduce((s, l) => s + l.cant, 0);
  const subtotal = () => redondear(lineas().reduce((s, l) => s + l.cant * l.p.precio, 0));
  const esDelivery = () => tipo === "delivery";
  const delivery = () => (esDelivery() && cuenta() ? EU.costoDelivery(subtotal()) : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => redondear(subtotal() - descuento().monto + delivery());

  function cambiar(id, delta) {
    const p = POR_ID.get(id);
    if (!p || p.agotado) return false;
    const antes = carrito.get(id) || 0;
    const n = Math.max(0, Math.min(99, antes + delta));
    if (delta > 0 && !EU.stock.alcanza(claveStock(id), n, p.nombre)) return false;
    if (n > 0) carrito.set(id, n); else carrito.delete(id);
    guardar();
    if (delta > 0 && !antes && $("#hoja").hidden && $("#hoja-cosa").hidden) toast(tr("Agregado al pedido"));
    if (delta > 0) EU.mascotaBrinca();
    actualizar(id);
    return true;
  }
  const bsHTML = (n) => (EU.tasa() > 0 ? `<span class="bs">${esc(EU.bs(n))}</span>` : "");

  /* ───────── Cabecera y portada ───────── */
  const n = c.negocio;
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const logo = chica(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  else $("#logo").textContent = sitio.nombre.replace(/^(moto\s*)?(repuestos|partes|motopartes|tienda|la|el)\s+(de\s+)?/i, "").trim().charAt(0).toUpperCase() || "M";
  $("#wa-cabeza").addEventListener("click", (e) => {
    if (EU.enPanel) { e.preventDefault(); toast(tr("En la vista previa no se envían mensajes.")); return; }
    const m = MOTO.get(moto);
    e.currentTarget.href = EU.wa(["*Hola, " + sitio.nombre + "* 👋", m ? "Tengo una *" + m.nombre + "* y necesito un repuesto." : "Necesito información sobre un repuesto."].join("\n"));
  });
  const portada = c.portada || {};
  if (limpiar(portada.nota, 40)) { $("#nota-portada").textContent = limpiar(portada.nota, 40); $("#nota-portada").hidden = false; }
  $("#portada-t1").textContent = limpiar(portada.titulo, 32) || tr("Todo para tu moto.");
  const t2 = limpiar(portada.titulo2, 32);
  $("#portada-t2").textContent = t2;
  $("#portada-t2").hidden = !t2;
  const textoPortada = limpiar(portada.texto, 180) || limpiar(n.descripcion, 180);
  if (textoPortada) { $("#portada-p").textContent = textoPortada; $("#portada-p").hidden = false; }
  if (portada.foto && EU.url(portada.foto)) $("#portada-img").src = EU.url(portada.foto);
  function medirCabeza() {
    const m = $("#marca"), cab = $("#cabeza");
    if (m && cab) cab.style.setProperty("--sube-movil", (innerWidth < 1000 && !$("#buscador").hidden ? m.offsetHeight + 20 : 0) + "px");
  }
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado").classList.toggle("abierto", !!e.abierto);
    $("#estado span").textContent = e.texto;
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* ───────── La placa «¿Qué moto tienes?» ───────── */
  function pintarPlaca() {
    $("#placa").hidden = !MOTOS.length;
    if (!MOTOS.length) return;
    $("#moto").innerHTML = `<option value="">${esc(tr("Elige tu moto"))}</option>` + MOTOS.map((m) => `<option value="${esc(m.id)}"${m.id === moto ? " selected" : ""}>${esc(m.nombre)}</option>`).join("");
    const m = MOTO.get(moto);
    $("#placa").classList.toggle("elegida", !!m);
    $("#quitar-moto").hidden = !m;
    $("#tu-moto").hidden = !m;
    if (m) {
      const cuantos = PIEZAS.filter((p) => sirve(p, moto)).length;
      $("#tu-moto").innerHTML = CHECK + `<span>${esc(cuantos + " " + tr(cuantos === 1 ? "repuesto le sirve a tu moto" : "repuestos le sirven a tu moto"))}</span>`;
    }
    if (m && !limpiar($("#pregunta-moto").value, 60)) $("#pregunta-moto").value = m.nombre;
  }
  function elegirMoto(id, bajar) {
    moto = MOTO.has(id) ? id : "";
    ls.poner(CLAVE_MOTO, moto || null);
    pintarPlaca();
    pintarTienda();
    pintarHoja();
    if (bajar && moto) irATienda();
  }
  $("#moto").addEventListener("change", (e) => elegirMoto(e.target.value, true));
  $("#quitar-moto").addEventListener("click", () => { $("#pregunta-moto").value = ""; elegirMoto(""); $("#moto").focus(); });

  /* ───────── Tarjeta del repuesto ───────── */
  function controlHTML(p) {
    if (p.agotado) return `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`;
    const cant = carrito.get(p.id) || 0;
    if (!cant) return `<button class="agregar" type="button" data-mas="${esc(p.id)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}">${tr("Agregar")}</button>`;
    return `<div class="paso"><button type="button" data-menos="${esc(p.id)}" aria-label="${esc(tr("Uno menos") + ": " + p.nombre)}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" aria-label="${esc(tr("Uno más") + ": " + p.nombre)}">+</button></div>`;
  }
  function sirveHTML(p) {
    const m = MOTO.get(moto);
    if (m && sirve(p, moto)) return `<span class="sirve si">${CHECK}${esc(tr(p.universal ? "Le sirve a cualquier moto" : "Le sirve a tu moto"))}</span>`;
    if (p.universal) return `<span class="sirve">${RUEDA}${esc(tr("Para cualquier moto"))}</span>`;
    const nombres = nombresMotos(p);
    if (!nombres.length) return "";
    return `<span class="sirve" title="${esc(nombres.join(", "))}">${RUEDA}${esc(nombres[0] + (nombres.length > 1 ? " +" + (nombres.length - 1) : ""))}</span>`;
  }
  function fotoHTML(p) {
    const f = p.fotos[0];
    const img = f ? `<img src="${esc(chica(f))}" alt="" loading="lazy" decoding="async">` : SIN_FOTO;
    const varias = p.fotos.length > 1 ? `<span class="cuantas">${FOTOS_ICONO}${p.fotos.length}</span>` : "";
    const oferta = p.antes && !p.agotado ? `<span class="oferta">${tr("Oferta")}</span>` : "";
    const sello = p.agotado ? `<span class="agotado-sello">${tr("Agotado")}</span>` : "";
    return `<button class="foto" type="button" data-ver="${esc(p.id)}" aria-label="${esc(tr("Ver fotos") + ": " + p.nombre)}">${img}${varias}${oferta}${sello}</button>`;
  }
  const preciosHTML = (p) => `<div class="precios"><b class="precio">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s>` : ""}${bsHTML(p.precio)}</div>`;
  function tarjeta(p) {
    const quedan = !p.agotado ? EU.stock.etiqueta(claveStock(p.id)) : "";
    return `<li><article class="pieza${p.agotado ? " sin-stock" : ""}" data-pid="${esc(p.id)}" data-eu-producto>${fotoHTML(p)}
      <div class="pieza-b">${sirveHTML(p)}<h3><button type="button" data-ver="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      ${quedan ? `<span class="eu-quedan">${esc(quedan)}</span>` : ""}${preciosHTML(p)}
      <div class="acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div></div></article></li>`;
  }

  /* ───────── Secciones y tienda ───────── */
  let cat = "";
  const fotoCat = (k) => {
    if (k.foto) return chica(k.foto);
    const p = LISTA.find((x) => x.cat === k.id && x.fotos.length);
    return p ? chica(p.fotos[0]) : "";
  };
  const CON_PIEZAS = CATS.filter((k) => PIEZAS.some((p) => p.cat === k.id));
  function pintarCats() {
    $("#secciones").hidden = CON_PIEZAS.length < 2;
    $("#cats").innerHTML = CON_PIEZAS.map((k) => {
      const f = fotoCat(k), cuantos = PIEZAS.filter((p) => p.cat === k.id).length;
      return `<li><button class="cat" type="button" data-cat="${esc(k.id)}" aria-pressed="${cat === k.id}">${f ? `<img src="${esc(f)}" alt="" loading="lazy">` : ""}<span>${esc(k.nombre)}<small class="num">${esc(cuantos + " " + tr(cuantos === 1 ? "repuesto" : "repuestos"))}</small></span></button></li>`;
    }).join("");
  }
  const tituloTodo = () => limpiar(menu.tituloTodo, 30) || tr("Repuestos y accesorios");
  let busqueda = "";
  function coincide(p, palabras) {
    const t = normalizar([p.nombre, p.codigo, p.desc, (CAT.get(p.cat) || {}).nombre, nombresMotos(p).join(" "), p.detalles.map((x) => x.join(" ")).join(" ")].join(" "));
    return palabras.every((w) => t.includes(w));
  }
  function pintarFiltros() {
    const m = MOTO.get(moto), k = CAT.get(cat), chips = [];
    if (m) chips.push(`<button class="filtro" type="button" data-quitar="moto" aria-label="${esc(tr("Quitar") + ": " + m.nombre)}">${esc(tr("Moto"))}: <b>${esc(m.nombre)}</b>${EQUIS}</button>`);
    if (k) chips.push(`<button class="filtro" type="button" data-quitar="cat" aria-label="${esc(tr("Quitar") + ": " + k.nombre)}">${esc(tr("Sección"))}: <b>${esc(k.nombre)}</b>${EQUIS}</button>`);
    $("#filtros").innerHTML = chips.join("");
    $("#filtros").hidden = !chips.length;
  }
  function pintarTienda() {
    const q = normalizar(busqueda).trim();
    let lista = LISTA, titulo = tituloTodo();
    if (moto) lista = lista.filter((p) => sirve(p, moto));
    if (q) { const pal = q.split(/\s+/); lista = lista.filter((p) => coincide(p, pal)); titulo = "Resultados para “" + limpiar(busqueda, 40) + "”"; }
    else if (cat) { lista = lista.filter((p) => p.cat === cat); titulo = (CAT.get(cat) || {}).nombre || titulo; }
    $("#tienda-t").textContent = tr(titulo);
    const disp = lista.filter((p) => !p.agotado).length;
    const m = MOTO.get(moto);
    $("#tienda-n").textContent = !lista.length ? "" : m ? disp + " " + tr(disp === 1 ? "disponible para" : "disponibles para") + " " + m.nombre : disp + " " + tr(disp === 1 ? "disponible" : "disponibles");
    pintarFiltros();
    $("#lista").innerHTML = lista.length ? lista.map(tarjeta).join("")
      : `<li style="grid-column:1/-1"><p class="vacio" style="width:100%"><b>${esc(q ? tr("No encontramos “" + limpiar(busqueda, 40) + "”") : m ? tr("Todavía no tenemos repuestos cargados para tu moto") : tr("Pronto subiremos nuestros repuestos"))}</b>${tr("Pregúntanos abajo y te decimos si lo tenemos.")}</p></li>`;
    if (q && !lista.length) $("#busco").value = limpiar(busqueda, 200);
  }
  function refrescarControles(id) {
    const p = POR_ID.get(id);
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => { el.innerHTML = controlHTML(p); });
  }

  /* ───────── Buscador ───────── */
  const conBuscador = menu.buscador !== false && PIEZAS.length > 0;
  $("#buscador").hidden = !conBuscador;
  medirCabeza();
  addEventListener("resize", medirCabeza);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirCabeza);
  let buscarT;
  const irATienda = () => $("#tienda").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
  function buscar(texto, bajar) {
    const antes = !!normalizar(busqueda).trim();
    busqueda = texto;
    const hay = !!normalizar(texto).trim();
    if (hay && cat) { cat = ""; pintarCats(); }
    pintarTienda();
    if (bajar || (hay && !antes)) irATienda();
  }
  $("#buscar").addEventListener("input", (e) => {
    $("#buscar-cerrar").hidden = !e.target.value;
    clearTimeout(buscarT); buscarT = setTimeout(() => buscar(e.target.value), 140);
  });
  $("#buscar").addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.target.value = ""; $("#buscar-cerrar").hidden = true; buscar(""); }
    if (e.key === "Enter") { e.preventDefault(); clearTimeout(buscarT); buscar(e.target.value, true); e.target.blur(); }
  });
  $("#abrir-buscar").addEventListener("click", () => { const t = $("#buscar").value; if (normalizar(t).trim()) buscar(t, true); else $("#buscar").focus(); });
  $("#buscar-cerrar").addEventListener("click", () => { $("#buscar").value = ""; $("#buscar-cerrar").hidden = true; buscar(""); $("#buscar").focus(); });

  /* ───────── ¿No ves tu repuesto? ───────── */
  $("#preguntar").addEventListener("click", (e) => {
    const busco = limpiar($("#busco").value, 200), m = limpiar($("#pregunta-moto").value, 60);
    if (!busco) { e.preventDefault(); $("#pregunta-error").textContent = tr("Escribe qué repuesto necesitas."); $("#pregunta-error").hidden = false; $("#busco").focus(); return; }
    if (EU.enPanel) { e.preventDefault(); $("#pregunta-error").textContent = tr("En la vista previa no se envían mensajes."); $("#pregunta-error").hidden = false; return; }
    e.currentTarget.href = EU.wa(["*Hola, " + sitio.nombre + "* 👋", "Estoy buscando: *" + busco + "*"].concat(m ? ["Para mi moto: *" + m + "*"] : [], ["¿Lo tienen? ¿Cuánto cuesta?"]).join("\n"));
  });
  $("#busco").addEventListener("input", () => { $("#pregunta-error").hidden = true; });

  /* ───────── Ficha del repuesto: fotos que se pasan con el dedo y detalles ───────── */
  function pintarFicha(p) {
    $("#cosa-t").textContent = p.nombre;
    const fotos = p.fotos.length ? p.fotos : [""];
    const k = CAT.get(p.cat), nombres = nombresMotos(p);
    const compat = p.universal ? `<p class="compat"><b>${tr("A qué motos les sirve")}</b>${tr("Le sirve a cualquier moto.")}</p>`
      : nombres.length ? `<p class="compat"><b>${tr("A qué motos les sirve")}</b>${esc(nombres.join(", "))}</p>` : "";
    $("#cosa-b").innerHTML = `<div class="ficha">
      <div class="galeria-f">
        <div class="gal-marco"><div class="fotos" id="fotos" tabindex="0" aria-label="${esc(tr("Fotos"))}">${fotos.map((u, i) => `<figure>${u ? `<img src="${esc(u)}" alt="${esc(p.nombre + " (" + (i + 1) + "/" + fotos.length + ")")}" ${i ? 'loading="lazy"' : ""} decoding="async">` : SIN_FOTO}</figure>`).join("")}</div>
        ${fotos.length > 1 ? `<button class="gal-ant" type="button" data-gal="-1" aria-label="${esc(tr("Foto anterior"))}">${IZQ}</button><button class="gal-sig" type="button" data-gal="1" aria-label="${esc(tr("Foto siguiente"))}">${DER}</button><span class="gal-cuenta num" id="gal-cuenta">1 / ${fotos.length}</span>` : ""}</div>
        ${fotos.length > 1 ? `<div class="miniaturas">${fotos.map((u, i) => `<button type="button" data-foto="${i}" aria-label="${esc(tr("Foto") + " " + (i + 1))}" aria-current="${i === 0}"><img src="${esc(chica(u))}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
      </div>
      <div class="ficha-info">
        ${sirveHTML(p)}
        <div class="ficha-precio"><b class="precio">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s><span class="oferta">${tr("Oferta")}</span>` : ""}${bsHTML(p.precio)}</div>
        ${p.agotado ? `<p class="agotado-nota">${esc(tr("Está agotado. Pregúntanos cuándo llega."))}</p>` : ""}
        ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}
        ${compat}
        ${p.detalles.length || k || p.codigo ? `<dl class="detalles">${p.codigo ? `<dt>${tr("Código")}</dt><dd>${esc(p.codigo)}</dd>` : ""}${k ? `<dt>${tr("Sección")}</dt><dd>${esc(k.nombre)}</dd>` : ""}${p.detalles.map((x) => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>` : ""}
        <div class="ficha-acc"><div data-ctl="${esc(p.id)}">${controlHTML(p)}</div>
          <a class="wa" id="preguntar-cosa" href="https://wa.me/" target="_blank" rel="noopener">${WA_ICONO}${tr("Preguntar por este")}</a></div>
      </div></div>`;
    const caja = $("#fotos");
    if (fotos.length > 1) {
      let t;
      caja.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(marcarFoto, 60); }, { passive: true });
      caja.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { e.preventDefault(); irFoto(-1); } if (e.key === "ArrowRight") { e.preventDefault(); irFoto(1); } });
      marcarFoto();
    }
    $("#preguntar-cosa").addEventListener("click", (e) => {
      if (EU.enPanel) { e.preventDefault(); toast(tr("En la vista previa no se envían mensajes.")); return; }
      const m = MOTO.get(moto);
      e.currentTarget.href = EU.wa(["*Hola, " + sitio.nombre + "* 👋", "Me interesa: *" + p.nombre + "*" + (p.codigo ? " (" + p.codigo + ")" : "") + " - " + usd(p.precio)]
        .concat(m ? ["Para mi moto: *" + m.nombre + "*"] : [], [p.agotado ? "¿Cuándo les llega?" : "¿Lo tienen disponible?"]).join("\n"));
    });
  }
  const fotoActual = () => { const caja = $("#fotos"); return caja ? Math.round(caja.scrollLeft / Math.max(1, caja.clientWidth)) : 0; };
  function marcarFoto() {
    const caja = $("#fotos"); if (!caja) return;
    const total = caja.children.length, i = Math.max(0, Math.min(total - 1, fotoActual()));
    if ($("#gal-cuenta")) $("#gal-cuenta").textContent = (i + 1) + " / " + total;
    const a = $(".gal-ant"), s = $(".gal-sig");
    if (a) a.disabled = i === 0;
    if (s) s.disabled = i === total - 1;
    document.querySelectorAll(".miniaturas button").forEach((b, j) => b.setAttribute("aria-current", String(j === i)));
  }
  function verFoto(i) {
    const caja = $("#fotos"); if (!caja) return;
    caja.scrollTo({ left: i * caja.clientWidth, behavior: EU.reducido ? "auto" : "smooth" });
  }
  const irFoto = (d) => verFoto(fotoActual() + d);
  function abrirFicha(id) {
    const p = POR_ID.get(id);
    if (!p) return;
    pintarFicha(p);
    abrir($("#hoja-cosa"), $("#velo-cosa"));
  }

  /* ───────── Servicios y galería del taller ───────── */
  const SERVICIOS = (Array.isArray(c.servicios) ? c.servicios : []).filter((s) => s && limpiar(s.titulo, 40)).slice(0, 6);
  $("#servicios").hidden = !SERVICIOS.length;
  $("#nav-servicios").hidden = !SERVICIOS.length;
  $("#servicios-l").innerHTML = SERVICIOS.map((s, i) => `<li class="servicio">${ICONOS[i % ICONOS.length]}<h3>${esc(limpiar(s.titulo, 40))}</h3>${limpiar(s.texto, 140) ? `<p>${esc(limpiar(s.texto, 140))}</p>` : ""}</li>`).join("");
  const FOTOS_TALLER = ((c.taller || {}).fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 8);
  $("#galeria-sec").hidden = !FOTOS_TALLER.length;
  $("#nav-galeria").hidden = !FOTOS_TALLER.length;
  $("#galeria").innerHTML = FOTOS_TALLER.map((u, i) => `<li><button type="button" data-visor="${i}" aria-label="${esc(tr("Ver foto") + " " + (i + 1))}"><img src="${esc(i === 0 ? u : chica(u))}" alt="" loading="lazy" decoding="async"></button></li>`).join("");
  function abrirVisor(i) {
    const u = FOTOS_TALLER[i];
    if (!u) return;
    $("#visor-img").src = u;
    abrir($("#visor"), null);
  }
  const cerrarVisor = () => cerrar($("#visor"), null);

  /* ───────── Medidor del delivery gratis ───────── */
  const CAMION = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 3h14v11H1zM15 7h5l4 4v3h-9z"/><circle cx="6" cy="16" r="2.5" fill="#0A0A0A"/><circle cx="19" cy="16" r="2.5" fill="#0A0A0A"/></svg>';
  const LISTO = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="10" r="9"/><path d="M8.5 10.2l3 3 6-6.4"/></svg>';
  function estadoGratis() {
    if (!(GRATIS > 0)) return null;
    const s = subtotal(), falta = envio.faltaParaGratis(s);
    let texto;
    if (!s) texto = "Delivery gratis en compras desde " + EU.dineroCorto(GRATIS);
    else if (falta > 0) texto = "Te faltan " + usd(falta) + " para el delivery gratis";
    else if (envio.estado().fuera) texto = "El delivery gratis es dentro de nuestra zona";
    else texto = "¡Ya tienes delivery gratis!";
    return { texto, listo: s > 0 && falta <= 0 && !envio.estado().fuera, pct: Math.min(100, (s / GRATIS) * 100) };
  }
  function pintarMedidor(el, e) {
    el.hidden = !e;
    if (!e) return;
    el.classList.toggle("listo", e.listo);
    el.querySelector(".med-txt").innerHTML = (e.listo ? LISTO : CAMION) + `<span>${esc(tr(e.texto))}</span>`;
    el.querySelector(".pista i").style.width = e.pct.toFixed(1) + "%";
  }

  /* ───────── Barra fija y hoja del pedido ───────── */
  function pintarBarra(saltar) {
    const u = cuenta();
    $("#cuenta").textContent = u;
    $("#total-barra").textContent = u ? usd(total()) : "";
    $("#barra").classList.toggle("vacia", !u);
    $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u + " · " + usd(total()) : ""));
    pintarMedidor($("#medidor-barra"), estadoGratis());
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }
  function pintarLineas() {
    $("#lineas").innerHTML = lineas().map((l) => `<div class="linea"><div class="mini-img">${l.p.fotos[0] ? `<img src="${esc(chica(l.p.fotos[0]))}" alt="" loading="lazy">` : SIN_FOTO}</div>
      <div><h4>${esc(l.p.nombre)}</h4><span class="sub">${esc(usd(l.p.precio))}${l.p.codigo ? " · " + esc(l.p.codigo) : ""}</span></div>
      <div class="der"><b>${esc(usd(l.p.precio * l.cant))}</b><div class="paso mini"><button type="button" data-menos="${esc(l.id)}" aria-label="${esc(tr("Uno menos") + ": " + l.p.nombre)}">−</button><span class="num">${l.cant}</span><button type="button" data-mas="${esc(l.id)}" aria-label="${esc(tr("Uno más") + ": " + l.p.nombre)}">+</button></div></div></div>`).join("");
  }
  function pintarParaMoto() {
    const m = MOTO.get(moto), el = $("#para-moto");
    el.hidden = !m;
    if (!m) return;
    const noSirven = lineas().filter((l) => !sirve(l.p, moto));
    el.innerHTML = `${esc(tr("Para tu moto"))}: <b>${esc(m.nombre)}</b>` + (noSirven.length ? `<br>${esc(tr("Revisa: no tenemos marcado que le sirva") + ": " + noSirven.map((l) => l.p.nombre).join(", "))}` : "");
  }
  function pintarCuentas() {
    const s = subtotal(), d = descuento(), filas = [`<div><span>${tr("Subtotal")}</span><b>${esc(usd(s))}</b></div>`];
    if (d.monto > 0) filas.push(`<div><span>${esc(d.texto)}</span><b>-${esc(usd(d.monto))}</b></div>`);
    if (esDelivery()) {
      const normal = envio ? envio.estado().precio : 0;
      if (envio && envio.esGratis(s)) filas.push(`<div class="gratis"><span>${tr("Delivery")}</span><span>${normal > 0 ? `<s>${esc(usd(normal))}</s>` : ""}${tr("Gratis")}</span></div>`);
      else filas.push(`<div><span>${tr("Delivery")}</span><b>${delivery() > 0 ? esc(usd(delivery())) : tr("Se confirma por WhatsApp")}</b></div>`);
    }
    if (tipo === "encomienda") filas.push(`<div><span>${tr("Envío")}</span><b>${tr(EU.encomienda.costo())}</b></div>`);
    filas.push(`<div class="total"><span>${tr("Total")}</span><strong>${esc(usd(total()))}</strong></div>`);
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
    pintarMedidor($("#medidor-hoja"), estadoGratis());
    pintarParaMoto();
    pintarLineas();
    $("#campo-dir").hidden = !esDelivery();
    const enc = document.getElementById("campo-enc");
    if (enc) enc.hidden = tipo !== "encomienda";
    pintarPago();
    cupon.actualizar();
    pintarCuentas();
  }
  function actualizar(id) {
    if (id) refrescarControles(id);
    pintarBarra(!!id);
    pintarHoja();
  }

  /* Abrir y cerrar las hojas (con «atrás» del teléfono) */
  let abiertaCon = null, propios = 0;
  const HOJAS = () => [$("#hoja"), $("#hoja-cosa"), $("#visor")];
  function abrir(hoja, velo) {
    hoja.hidden = false; if (velo) velo.hidden = false;
    document.body.style.overflow = "hidden";
    try { history.pushState({ euHoja: hoja.id }, ""); } catch (_) { /* nada */ }
    abiertaCon = abiertaCon || document.activeElement;
    setTimeout(() => { const f = hoja.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  function cerrar(hoja, velo, desdeAtras) {
    if (hoja.hidden) return;
    hoja.hidden = true; if (velo) velo.hidden = true;
    if (HOJAS().every((h) => h.hidden)) { document.body.style.overflow = ""; if (abiertaCon && abiertaCon.focus) abiertaCon.focus({ preventScroll: true }); abiertaCon = null; }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === hoja.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  addEventListener("popstate", () => {
    if (propios > 0) { propios--; return; }
    if (!$("#hoja").hidden) cerrar($("#hoja"), $("#velo"), true);
    else if (!$("#visor").hidden) cerrar($("#visor"), null, true);
    else if (!$("#hoja-cosa").hidden) cerrar($("#hoja-cosa"), $("#velo-cosa"), true);
  });
  const cerrarFicha = () => cerrar($("#hoja-cosa"), $("#velo-cosa"));
  function abrirPedido() {
    $("#pedido-listo").hidden = true;
    $("#error").hidden = true;
    abrir($("#hoja"), $("#velo"));
    pintarHoja();
  }
  const cerrarPedido = () => cerrar($("#hoja"), $("#velo"));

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
    if (!cuenta()) return ["Agrega al menos un repuesto.", null];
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
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200), m = MOTO.get(moto);
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 🏍️",
      "*Código:* " + cod,
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
    ].concat(m ? ["*Para mi moto:* " + m.nombre] : [], ["*Entrega:* " + (t ? t.nombre : "")],
      esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map((l) => "- " + l.cant + "x " + l.p.nombre + (l.p.codigo ? " (" + l.p.codigo + ")" : "") + " - " + usd(l.cant * l.p.precio)),
      [LINEA, "*Subtotal:* " + usd(s)],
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
    const usos = lineas().map((l) => ({ clave: claveStock(l.id), cantidad: l.cant, nombre: l.p.nombre }));
    if (!EU.stock.revisar(usos)) { e.preventDefault(); return; }
    const cod = codigo(), url = EU.wa(mensaje(cod)), t = TIPOS.find((x) => x.id === tipo);
    e.currentTarget.href = url;
    EU.registrarPedido({
      items: lineas().map((l) => ({ nombre: l.p.nombre, cantidad: l.cant, precio: l.p.precio, clave: claveStock(l.id) })),
      total: total(), tipo: t && t.nombre, pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: l.p.nombre, cantidad: l.cant })), total: total(), datos: { lineas: lineas().map((l) => ({ id: l.id, cant: l.cant })), tipo } },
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
      const ids = [...carrito.keys()];
      carrito.clear(); $("#notas").value = "";
      guardar();
      ids.forEach(refrescarControles);
      caja.hidden = true;
      cerrarPedido();
      actualizar();
      toast(tr("Listo para otro pedido"));
    });
  }

  /* ───────── Eventos ───────── */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-mas],[data-menos],[data-ver],[data-cat],[data-gal],[data-foto],[data-visor],[data-quitar],[data-cerrar],[data-cerrar-cosa],[data-cerrar-visor],#ver-pedido,#velo,#velo-cosa");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-cosa" || el.hasAttribute("data-cerrar-cosa")) { cerrarFicha(); return; }
    if (el.hasAttribute("data-cerrar-visor")) { cerrarVisor(); return; }
    if (el.id === "ver-pedido") { abrirPedido(); return; }
    if (el.dataset.ver) { abrirFicha(el.dataset.ver); return; }
    if (el.dataset.gal) { irFoto(Number(el.dataset.gal)); return; }
    if (el.dataset.foto != null) { verFoto(Number(el.dataset.foto)); return; }
    if (el.dataset.visor != null) { abrirVisor(Number(el.dataset.visor)); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, -1); return; }
    if (el.dataset.quitar === "moto") { $("#pregunta-moto").value = ""; elegirMoto(""); return; }
    if (el.dataset.quitar === "cat") { cat = ""; pintarCats(); pintarTienda(); return; }
    if (el.dataset.cat != null) {
      cat = cat === el.dataset.cat ? "" : el.dataset.cat;
      if (busqueda) { busqueda = ""; $("#buscar").value = ""; $("#buscar-cerrar").hidden = true; }
      pintarCats();
      pintarTienda();
      const t = $("#tienda").getBoundingClientRect().top;
      if (cat && (t < 0 || t > innerHeight * 0.6)) irATienda();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#hoja").hidden) cerrarPedido();
    else if (!$("#visor").hidden) cerrarVisor();
    else if (!$("#hoja-cosa").hidden) cerrarFicha();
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
  $("#info").innerHTML = EU.htmlInfo({ titulo: "Visítanos", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  textosPropios();
  pintarPlaca();
  pintarCats();
  pintarTienda();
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
    pintarTienda();
    actualizar();
    abrirPedido();
    return cuantos;
  });

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Todo para tu moto.": ["Everything for your bike.", "Tudo para sua moto.", "Tutto per la tua moto."], "Todo para tu camino.": ["Everything for your ride.", "Tudo para o seu caminho.", "Tutto per la tua strada."],
      "Potencia para tu camino": ["Power for your ride", "Potência para o seu caminho", "Potenza per la tua strada"], "Enviamos a todo el país": ["We ship nationwide", "Enviamos para todo o país", "Spediamo in tutto il paese"],
      "Repuestos y accesorios para que tu moto siga rodando. Elige tu moto y te mostramos lo que le sirve, con foto y precio.": ["Parts and accessories to keep your bike rolling. Pick your bike and we'll show you what fits, with photo and price.", "Peças e acessórios para sua moto continuar rodando. Escolha sua moto e mostramos o que serve, com foto e preço.", "Ricambi e accessori per far girare la tua moto. Scegli la tua moto e ti mostriamo cosa va bene, con foto e prezzo."],
      "¿Qué moto tienes?": ["Which bike do you ride?", "Qual é a sua moto?", "Che moto hai?"], "Elígela y te mostramos solo lo que le sirve.": ["Pick it and we'll show only what fits.", "Escolha e mostramos só o que serve.", "Sceglila e ti mostriamo solo ciò che va bene."],
      "Elige tu moto": ["Choose your bike", "Escolha sua moto", "Scegli la tua moto"], "Quitar": ["Remove", "Remover", "Togli"], "Tu moto": ["Your bike", "Sua moto", "La tua moto"],
      "repuesto le sirve a tu moto": ["part fits your bike", "peça serve na sua moto", "ricambio va bene per la tua moto"], "repuestos le sirven a tu moto": ["parts fit your bike", "peças servem na sua moto", "ricambi vanno bene per la tua moto"],
      "Ver repuestos": ["See parts", "Ver peças", "Vedi ricambi"], "¿No ves tu repuesto?": ["Can't see your part?", "Não vê sua peça?", "Non vedi il tuo ricambio?"],
      "Compra por sección": ["Shop by section", "Compre por seção", "Compra per sezione"], "repuesto": ["part", "peça", "ricambio"], "repuestos": ["parts", "peças", "ricambi"],
      "Repuestos y accesorios": ["Parts and accessories", "Peças e acessórios", "Ricambi e accessori"], "disponible": ["available", "disponível", "disponibile"], "disponibles": ["available", "disponíveis", "disponibili"],
      "disponible para": ["available for", "disponível para", "disponibile per"], "disponibles para": ["available for", "disponíveis para", "disponibili per"],
      "Moto": ["Bike", "Moto", "Moto"], "Sección": ["Section", "Seção", "Sezione"], "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Oferta": ["Sale", "Oferta", "Offerta"],
      "Le sirve a tu moto": ["Fits your bike", "Serve na sua moto", "Va bene per la tua moto"], "Le sirve a cualquier moto": ["Fits any bike", "Serve em qualquer moto", "Va bene per qualsiasi moto"],
      "Para cualquier moto": ["For any bike", "Para qualquer moto", "Per qualsiasi moto"], "y más": ["and more", "e mais", "e altre"],
      "Ver fotos": ["See photos", "Ver fotos", "Vedi foto"], "Fotos": ["Photos", "Fotos", "Foto"], "Foto": ["Photo", "Foto", "Foto"], "Ver foto": ["See photo", "Ver foto", "Vedi foto"],
      "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"], "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"], "Código": ["Code", "Código", "Codice"],
      "A qué motos les sirve": ["Which bikes it fits", "Em quais motos serve", "Per quali moto va bene"], "Le sirve a cualquier moto.": ["Fits any bike.", "Serve em qualquer moto.", "Va bene per qualsiasi moto."],
      "Preguntar por este": ["Ask about this", "Perguntar por este", "Chiedi di questo"], "Está agotado. Pregúntanos cuándo llega.": ["It's sold out. Ask us when it's back.", "Está esgotado. Pergunte quando chega.", "È esaurito. Chiedici quando torna."],
      "Todavía no tenemos repuestos cargados para tu moto": ["We don't have parts listed for your bike yet", "Ainda não temos peças cadastradas para sua moto", "Non abbiamo ancora ricambi per la tua moto"],
      "Pronto subiremos nuestros repuestos": ["We'll post our parts soon", "Em breve publicaremos nossas peças", "Presto pubblicheremo i nostri ricambi"],
      "Pregúntanos abajo y te decimos si lo tenemos.": ["Ask us below and we'll tell you if we have it.", "Pergunte abaixo e dizemos se temos.", "Chiedici sotto e ti diciamo se ce l'abbiamo."],
      "Busca un repuesto o código": ["Search a part or code", "Busque uma peça ou código", "Cerca un ricambio o codice"], "Buscar": ["Search", "Buscar", "Cerca"], "Borrar": ["Clear", "Apagar", "Cancella"],
      "Dinos qué necesitas y para qué moto. Te respondemos por WhatsApp si lo tenemos, con foto y precio.": ["Tell us what you need and for which bike. We'll reply on WhatsApp if we have it, with photo and price.", "Diga o que precisa e para qual moto. Respondemos pelo WhatsApp se temos, com foto e preço.", "Dicci cosa ti serve e per quale moto. Ti rispondiamo su WhatsApp se ce l'abbiamo, con foto e prezzo."],
      "¿Qué repuesto necesitas?": ["Which part do you need?", "Qual peça você precisa?", "Di quale ricambio hai bisogno?"], "Ej: Bomba de freno delantera": ["E.g. Front brake master cylinder", "Ex.: Cilindro mestre do freio dianteiro", "Es.: Pompa freno anteriore"],
      "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"], "Escribe qué repuesto necesitas.": ["Write which part you need.", "Escreva qual peça você precisa.", "Scrivi di quale ricambio hai bisogno."],
      "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "Te ayudamos": ["We help you", "Ajudamos você", "Ti aiutiamo"], "Nuestro taller": ["Our workshop", "Nossa oficina", "La nostra officina"], "Repuestos": ["Parts", "Peças", "Ricambi"], "Servicios": ["Services", "Serviços", "Servizi"], "Galería": ["Gallery", "Galeria", "Galleria"], "Contacto": ["Contact", "Contato", "Contatti"],
      "Te ayudamos a encontrarlo": ["We help you find it", "Ajudamos você a encontrar", "Ti aiutiamo a trovarlo"], "Te lo instalamos": ["We install it", "Instalamos para você", "Te lo montiamo"],
      "Mándanos la foto de la pieza vieja o la placa de tu moto y te decimos cuál es.": ["Send us a photo of the old part or your bike's plate and we'll tell you which one it is.", "Mande a foto da peça velha ou da placa da sua moto e dizemos qual é.", "Mandaci la foto del pezzo vecchio o della targa della tua moto e ti diciamo qual è."],
      "Trae tu moto: pastillas, kit de arrastre y cambio de aceite el mismo día.": ["Bring your bike: brake pads, chain kit and oil change the same day.", "Traga sua moto: pastilhas, kit de transmissão e troca de óleo no mesmo dia.", "Porta la tua moto: pastiglie, kit trasmissione e cambio olio in giornata."],
      "Motorizado en la ciudad y encomienda al resto del país, bien embalado.": ["Courier in the city and parcel service to the rest of the country, well packed.", "Motoboy na cidade e encomenda para o resto do país, bem embalado.", "Corriere in città e spedizione nel resto del paese, ben imballato."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Escríbenos por WhatsApp": ["Message us on WhatsApp", "Fale conosco no WhatsApp", "Scrivici su WhatsApp"],
      "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"], "Cerrar": ["Close", "Fechar", "Chiudi"],
      "Para tu moto": ["For your bike", "Para sua moto", "Per la tua moto"], "Revisa: no tenemos marcado que le sirva": ["Check: not marked as fitting", "Confira: não está marcado como compatível", "Controlla: non è segnato come compatibile"],
      "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en el local": ["I'll buy at the shop", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: Carlos Pérez": ["E.g. John Smith", "Ex.: Carlos Silva", "Es.: Carlo Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: lo paso buscando a las 4 pm": ["E.g. I'll pick it up at 4 pm", "Ex.: busco às 16h", "Es.: passo a ritirarlo alle 16"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir mirando": ["Keep browsing", "Continuar olhando", "Continua a guardare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega repuestos con el botón «Agregar».": ["Add parts with the “Add” button.", "Adicione peças com o botão «Adicionar».", "Aggiungi ricambi con il pulsante «Aggiungi»."],
      "Agregar": ["Add", "Adicionar", "Aggiungi"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"], "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Subtotal": ["Subtotal", "Subtotal", "Subtotale"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"], "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos un repuesto.": ["Add at least one part.", "Adicione pelo menos uma peça.", "Aggiungi almeno un ricambio."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Frenos": ["Brakes", "Freios", "Freni"], "Transmisión": ["Drivetrain", "Transmissão", "Trasmissione"], "Motor y aceite": ["Engine and oil", "Motor e óleo", "Motore e olio"], "Luces y eléctrico": ["Lights and electrical", "Luzes e elétrica", "Luci e impianto elettrico"], "Cauchos": ["Tires", "Pneus", "Pneumatici"], "Accesorios": ["Accessories", "Acessórios", "Accessori"],
    };
    const PAT = [
      [/^Te faltan (\$[\d.,]+|[\d.,]+ €) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (\$[\d.,]+|[\d.,]+ €)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|Ver fotos|Quitar): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Resultados para “(.+)”$/, ["Results for “$1”", "Resultados para “$1”", "Risultati per “$1”"]],
      [/^No encontramos “(.+)”$/, ["We couldn't find “$1”", "Não encontramos “$1”", "Non abbiamo trovato “$1”"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
