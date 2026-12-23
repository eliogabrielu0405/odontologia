/* Plantilla Detodito: el tablero perforado con una etiqueta de cartón por cosa (foto, nombre y precio sellado).
   Filtra por categoría o busca; toca una cosa y ve todas sus fotos y detalles. El pedido sale por WhatsApp. */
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
  const SIN_FOTO = '<span class="sin"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M8 18 24 9l16 9v20L24 47 8 38z" transform="translate(0 -4)"/><path d="M8 14l16 9 16-9M24 23v20"/></svg></span>';
  const WA_ICONO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';

  /* ───────── Categorías y cosas ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const CATS = ((c.catalogo || {}).categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 30)).map((k) => ({ id: String(k.id), nombre: limpiar(k.nombre, 30), foto: k.foto || "" }));
  const CAT = new Map(CATS.map((k) => [k.id, k]));
  const COSAS = ((c.catalogo || {}).productos || []).filter((p) => p && p.id && limpiar(p.nombre, 60)).map((p) => {
    const precio = leerPrecio(p.precio), antes = leerPrecio(p.antes);
    const fotos = (Array.isArray(p.fotos) ? p.fotos : [p.foto]).map((u) => EU.url(u)).filter(Boolean).slice(0, 8);
    const detalles = (Array.isArray(p.detalles) ? p.detalles : []).filter(Array.isArray).map((x) => [limpiar(x[0], 30), limpiar(x[1], 80)]).filter((x) => x[0] && x[1]).slice(0, 6);
    return { id: String(p.id), cat: CAT.has(String(p.cat)) ? String(p.cat) : "", nombre: limpiar(p.nombre, 60), precio, antes: antes > precio ? antes : 0, fotos, detalles,
      desc: limpiar(p.desc, 300), palabras: (Array.isArray(p.palabras) ? p.palabras : []).map((w) => limpiar(w, 30)).filter(Boolean).slice(0, 10),
      destacado: !!p.destacado, agotado: !!p.agotado || !(precio > 0), paso: Math.max(1, Math.min(10000, Math.floor(Number(p.paso) || 1))) };
  });
  // Primero lo destacado, después lo que hay, y al final lo vendido
  const orden = (p) => (p.agotado ? 2 : p.destacado ? 0 : 1);
  const LISTA = COSAS.map((p, i) => [p, i]).sort((a, b) => orden(a[0]) - orden(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const POR_ID = new Map(COSAS.map((p) => [p.id, p]));
  const menu = c.menu || {};
  const PALABRA_VENDIDO = menu.vendido === "agotado" ? "Agotado" : "Vendido";
  const claveStock = (id) => EU.stock.clave("catalogo.productos", id, "");
  /* Ventas al mayor: compra mínima en unidades y/o en dinero, y cosas que se venden de a varias (de a 100) */
  const MAYOR = (() => {
    const m = c.mayor || {};
    if (!m.activo) return null;
    const unidades = Math.max(0, Math.min(1000000, Math.floor(Number(m.minimo) || 0))), monto = leerPrecio(m.monto);
    return { unidades, monto, nota: limpiar(m.nota, 220) };
  })();
  const TOPE = MAYOR ? 99999 : 99;
  const pasoDe = (p) => (MAYOR ? p.paso : 1);
  const miles = (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  function faltaMayor() {
    if (!MAYOR) return "";
    const u = cuenta(), s = subtotal();
    if (MAYOR.unidades && u < MAYOR.unidades) return "Te faltan " + miles(MAYOR.unidades - u) + " unidades para la compra mínima";
    if (MAYOR.monto && s < MAYOR.monto) return "Te faltan " + usd(redondear(MAYOR.monto - s)) + " para la compra mínima";
    return "";
  }
  function textoMinimo() {
    if (!MAYOR) return "";
    const partes = [];
    if (MAYOR.unidades) partes.push(miles(MAYOR.unidades) + " " + (MAYOR.unidades === 1 ? "unidad" : "unidades"));
    if (MAYOR.monto) partes.push(EU.dineroCorto(MAYOR.monto));
    return partes.length ? "Compra mínima: " + partes.join(" y ") : "";
  }
  const chica = (u) => (EU.miniatura || EU.url)(u);
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en el local" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:detodito:" + (sitio.slug || "demo");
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
    const cant = EU.stock.tope(claveStock(p.id), Math.min(TOPE, Math.floor(Number(l.cant) || 0)));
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
    const n = Math.max(0, Math.min(TOPE, antes + delta * pasoDe(p)));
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
  else $("#logo").textContent = sitio.nombre.replace(/^(la|el|los|las|tienda|venta)\s+(de\s+)?/i, "").trim().charAt(0).toUpperCase() || "D";
  const portada = c.portada || {};
  if (limpiar(portada.nota, 40)) { $("#nota-portada").textContent = limpiar(portada.nota, 40); $("#nota-portada").hidden = false; }
  $("#portada-t").textContent = limpiar(portada.titulo, 50) || tr("De todo un poco");
  const textoPortada = limpiar(portada.texto, 160) || limpiar(n.descripcion, 160);
  if (textoPortada) { $("#portada-p").textContent = textoPortada; $("#portada-p").hidden = false; }
  function medirCabeza() {
    const m = $("#marca"), cab = $("#cabeza");
    if (m && cab) cab.style.setProperty("--sube-movil", (innerWidth < 1000 && !$("#buscador").hidden ? m.offsetHeight + 24 : 0) + "px");
  }
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado").classList.toggle("abierto", !!e.abierto);
    $("#estado span").textContent = e.texto;
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* ───────── La etiqueta de cartón ───────── */
  function controlHTML(p) {
    if (p.agotado) return `<button class="agregar" type="button" disabled>${tr(PALABRA_VENDIDO)}</button>`;
    const cant = carrito.get(p.id) || 0;
    if (!cant) return `<button class="agregar" type="button" data-mas="${esc(p.id)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}">${tr("Agregar")}</button>`;
    return `<div class="paso"><button type="button" data-menos="${esc(p.id)}" aria-label="${esc(tr("Uno menos") + ": " + p.nombre)}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" aria-label="${esc(tr("Uno más") + ": " + p.nombre)}">+</button></div>`;
  }
  function ventanaHTML(p, grande) {
    const f = p.fotos[0];
    const img = f ? `<img src="${esc(grande ? f : chica(f))}" alt="" loading="${grande ? "eager" : "lazy"}" decoding="async">` : SIN_FOTO;
    const varias = p.fotos.length > 1 ? `<span class="cuantas">${FOTOS_ICONO}${p.fotos.length}</span>` : "";
    const rebaja = p.antes && !p.agotado ? `<span class="rebaja">${tr("Rebaja")}</span>` : "";
    const sello = p.agotado ? `<span class="sello">${tr(PALABRA_VENDIDO)}</span>` : "";
    return `<button class="ventana" type="button" data-ver="${esc(p.id)}" aria-label="${esc(tr("Ver fotos") + ": " + p.nombre)}">${img}${varias}${rebaja}${sello}</button>`;
  }
  const deAHTML = (p) => (pasoDe(p) > 1 ? `<span class="de-a">${esc(tr("Se vende de a " + miles(pasoDe(p))))}</span>` : "");
  const preciosHTML = (p) => `<div class="precios"><b class="precio">${esc(usd(p.precio))}${pasoDe(p) > 1 ? ` <small>${tr("c/u")}</small>` : ""}</b>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s>` : ""}${bsHTML(p.precio)}</div>${deAHTML(p)}`;
  function etiqueta(p) {
    const quedan = !p.agotado ? EU.stock.etiqueta(claveStock(p.id)) : "";
    return `<li><article class="etq${p.agotado ? " vendida" : ""}" data-pid="${esc(p.id)}" data-eu-producto><div class="carton">
      ${ventanaHTML(p)}<h3><button type="button" data-ver="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      ${quedan ? `<span class="eu-quedan">${esc(quedan)}</span>` : ""}${preciosHTML(p)}
      <div class="acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div></div></article></li>`;
  }

  /* La etiqueta grande de la portada: la foto del dueño o la primera cosa destacada */
  function pintarColgada() {
    const caja = $("#colgada");
    const p = LISTA.find((x) => x.destacado && !x.agotado && x.fotos.length) || LISTA.find((x) => !x.agotado && x.fotos.length);
    const foto = portada.foto ? EU.url(portada.foto) : "";
    if (foto) {
      caja.innerHTML = `<div class="etq grande"><div class="carton"><div class="ventana" style="cursor:default"><img src="${esc(foto)}" alt="" fetchpriority="high"></div>
        <h3>${esc(sitio.nombre)}</h3>${n.eslogan ? `<p style="margin:0;color:var(--gris-carton);font-weight:600">${esc(n.eslogan)}</p>` : ""}</div></div>`;
    } else if (p) {
      caja.innerHTML = `<article class="etq grande" data-pid="${esc(p.id)}" data-eu-producto><div class="carton">${ventanaHTML(p, true)}
        <h3>${esc(p.nombre)}</h3>${preciosHTML(p)}
        <div class="acc"><button class="ver-fotos" type="button" data-ver="${esc(p.id)}">${tr(p.fotos.length > 1 ? "Ver fotos" : "Ver más")}</button><div data-ctl="${esc(p.id)}">${controlHTML(p)}</div></div></div></article>`;
    }
    caja.hidden = !(foto || p);
  }

  /* ───────── Categorías y tablero ───────── */
  let cat = "";
  const fotoCat = (k) => {
    if (k.foto) return chica(k.foto);
    const p = LISTA.find((x) => x.cat === k.id && x.fotos.length);
    return p ? chica(p.fotos[0]) : "";
  };
  const CON_COSAS = CATS.filter((k) => COSAS.some((p) => p.cat === k.id));
  function pintarChips() {
    $("#cats").hidden = CON_COSAS.length < 2;
    const chip = (id, nombre, foto, cuantos) => `<button class="chip" type="button" data-cat="${esc(id)}" aria-pressed="${cat === id}">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : `<span class="letra" aria-hidden="true">${esc(nombre.charAt(0).toUpperCase())}</span>`}<span>${esc(nombre)}</span><small class="num">${cuantos}</small></button>`;
    $("#chips").innerHTML = chip("", tr("Todo"), "", COSAS.length) + CON_COSAS.map((k) => chip(k.id, k.nombre, fotoCat(k), COSAS.filter((p) => p.cat === k.id).length)).join("");
  }
  const tituloTodo = () => limpiar(menu.tituloTodo, 30) || tr("Todo lo que hay");
  let busqueda = "";
  function coincide(p, palabras) {
    const t = normalizar([p.nombre, p.desc, (CAT.get(p.cat) || {}).nombre, p.palabras.join(" "), p.detalles.map((x) => x.join(" ")).join(" ")].join(" "));
    return palabras.every((w) => t.includes(w));
  }
  function pintarTablero() {
    const q = normalizar(busqueda).trim();
    let lista = LISTA, titulo = tituloTodo();
    if (q) { const pal = q.split(/\s+/); lista = LISTA.filter((p) => coincide(p, pal)); titulo = "Resultados para “" + limpiar(busqueda, 40) + "”"; }
    else if (cat) { lista = LISTA.filter((p) => p.cat === cat); titulo = (CAT.get(cat) || {}).nombre || titulo; }
    $("#tablero-t").textContent = tr(titulo);
    const disp = lista.filter((p) => !p.agotado).length;
    $("#tablero-n").textContent = lista.length ? disp + " " + tr(disp === 1 ? "disponible" : "disponibles") : "";
    $("#lista").innerHTML = lista.length ? lista.map(etiqueta).join("")
      : `<li style="grid-column:1/-1"><p class="vacio" style="width:100%"><b>${esc(q ? tr("No encontramos “" + limpiar(busqueda, 40) + "”") : tr("Pronto colgaremos lo que tenemos."))}</b>${tr("Pregúntanos abajo y te decimos si lo tenemos.")}</p></li>`;
    if (q && !lista.length) $("#busco").value = limpiar(busqueda, 200);
  }
  function refrescarControles(id) {
    const p = POR_ID.get(id);
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => { el.innerHTML = controlHTML(p); });
  }

  /* ───────── Buscador ───────── */
  const conBuscador = menu.buscador !== false && COSAS.length > 0;
  $("#buscador").hidden = !conBuscador;
  medirCabeza();
  addEventListener("resize", medirCabeza);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirCabeza);
  let buscarT;
  const irAlTablero = () => $("#tablero").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
  function buscar(texto, bajar) {
    const antes = !!normalizar(busqueda).trim();
    busqueda = texto;
    const hay = !!normalizar(texto).trim();
    if (hay && cat) { cat = ""; pintarChips(); }
    pintarTablero();
    if (bajar || (hay && !antes)) irAlTablero();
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

  /* ───────── ¿No encuentras lo que buscas? ───────── */
  $("#preguntar").addEventListener("click", (e) => {
    const busco = limpiar($("#busco").value, 200);
    if (!busco) { e.preventDefault(); $("#pregunta-error").textContent = tr("Escribe qué estás buscando."); $("#pregunta-error").hidden = false; $("#busco").focus(); return; }
    if (EU.enPanel) { e.preventDefault(); $("#pregunta-error").textContent = tr("En la vista previa no se envían mensajes."); $("#pregunta-error").hidden = false; return; }
    e.currentTarget.href = EU.wa(["*Hola, " + sitio.nombre + "* 👋", "Estoy buscando: *" + busco + "*", "¿Lo tienen? ¿Cuánto cuesta?"].join("\n"));
  });
  $("#busco").addEventListener("input", () => { $("#pregunta-error").hidden = true; });

  /* ───────── Ficha de la cosa: fotos que se pasan con el dedo y detalles ───────── */
  let fichaId = "";
  function pintarFicha(p) {
    $("#cosa-t").textContent = p.nombre;
    const fotos = p.fotos.length ? p.fotos : [""];
    const k = CAT.get(p.cat);
    $("#cosa-b").innerHTML = `<div class="ficha">
      <div class="galeria">
        <div class="gal-marco"><div class="fotos" id="fotos" tabindex="0" aria-label="${esc(tr("Fotos"))}">${fotos.map((u, i) => `<figure>${u ? `<img src="${esc(u)}" alt="${esc(p.nombre + " (" + (i + 1) + "/" + fotos.length + ")")}" ${i ? 'loading="lazy"' : ""} decoding="async">` : SIN_FOTO}</figure>`).join("")}</div>
        ${fotos.length > 1 ? `<button class="gal-ant" type="button" data-gal="-1" aria-label="${esc(tr("Foto anterior"))}">${IZQ}</button><button class="gal-sig" type="button" data-gal="1" aria-label="${esc(tr("Foto siguiente"))}">${DER}</button><span class="gal-cuenta num" id="gal-cuenta">1 / ${fotos.length}</span>` : ""}</div>
        ${fotos.length > 1 ? `<div class="miniaturas">${fotos.map((u, i) => `<button type="button" data-foto="${i}" aria-label="${esc(tr("Foto") + " " + (i + 1))}" aria-current="${i === 0}"><img src="${esc(chica(u))}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
      </div>
      <div class="ficha-info">
        <div class="ficha-precio"><b class="precio">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s><span class="rebaja">${tr("Rebaja")}</span>` : ""}${bsHTML(p.precio)}</div>
        ${p.agotado ? `<p class="vendida-nota">${esc(tr(PALABRA_VENDIDO === "Vendido" ? "Ya se vendió. Pregúntanos si tenemos algo parecido." : "Está agotado. Pregúntanos cuándo llega."))}</p>` : ""}
        ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}
        ${p.detalles.length || k ? `<dl class="detalles">${k ? `<dt>${tr("Categoría")}</dt><dd>${esc(k.nombre)}</dd>` : ""}${p.detalles.map((x) => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>` : ""}
        <div class="ficha-acc"><div data-ctl="${esc(p.id)}">${controlHTML(p)}</div>
          <a class="wa" id="preguntar-cosa" href="https://wa.me/" target="_blank" rel="noopener">${WA_ICONO}${tr("Preguntar por esta")}</a></div>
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
      e.currentTarget.href = EU.wa(["*Hola, " + sitio.nombre + "* 👋", "Me interesa: *" + p.nombre + "* (" + usd(p.precio) + ")", p.agotado ? "¿Tienen algo parecido?" : "¿Sigue disponible?"].join("\n"));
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
    fichaId = id;
    pintarFicha(p);
    abrir($("#hoja-cosa"), $("#velo-cosa"));
  }

  /* ───────── Medidor del delivery gratis ───────── */
  const CAMION = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 3h14v11H1zM15 7h5l4 4v3h-9z"/><circle cx="6" cy="16" r="2.5" fill="var(--cabeza)"/><circle cx="19" cy="16" r="2.5" fill="var(--cabeza)"/></svg>';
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
      <div><h4>${esc(l.p.nombre)}</h4><span class="sub">${esc(usd(l.p.precio))}</span></div>
      <div class="der"><b>${esc(usd(l.p.precio * l.cant))}</b><div class="paso mini"><button type="button" data-menos="${esc(l.id)}" aria-label="${esc(tr("Uno menos") + ": " + l.p.nombre)}">−</button><span class="num">${l.cant}</span><button type="button" data-mas="${esc(l.id)}" aria-label="${esc(tr("Uno más") + ": " + l.p.nombre)}">+</button></div></div></div>`).join("");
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
    const fm = faltaMayor();
    $("#minimo-hoja").hidden = !MAYOR || !textoMinimo();
    $("#minimo-hoja").classList.toggle("listo", !fm);
    $("#minimo-hoja").textContent = tr(fm || "¡Ya llegaste a la compra mínima!");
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
  function abrir(hoja, velo) {
    hoja.hidden = false; velo.hidden = false;
    document.body.style.overflow = "hidden";
    try { history.pushState({ euHoja: hoja.id }, ""); } catch (_) { /* nada */ }
    abiertaCon = abiertaCon || document.activeElement;
    setTimeout(() => { const f = hoja.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  function cerrar(hoja, velo, desdeAtras) {
    if (hoja.hidden) return;
    hoja.hidden = true; velo.hidden = true;
    if ($("#hoja").hidden && $("#hoja-cosa").hidden) { document.body.style.overflow = ""; if (abiertaCon && abiertaCon.focus) abiertaCon.focus({ preventScroll: true }); abiertaCon = null; }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === hoja.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  addEventListener("popstate", () => {
    if (propios > 0) { propios--; return; }
    if (!$("#hoja").hidden) cerrar($("#hoja"), $("#velo"), true);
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
    if (!cuenta()) return ["Agrega al menos una cosa.", null];
    const fm = faltaMayor();
    if (fm) return [fm + ".", null];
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
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200);
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 🛍️",
      "*Código:* " + cod,
    ].concat(MAYOR ? ["*Venta:* Al mayor 📦"] : [], [
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
      "*Entrega:* " + (t ? t.nombre : ""),
    ]).concat(esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map((l) => "- " + l.cant + "x " + l.p.nombre + " - " + usd(l.cant * l.p.precio)),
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
    const el = e.target.closest("[data-mas],[data-menos],[data-ver],[data-cat],[data-gal],[data-foto],[data-cerrar],[data-cerrar-cosa],#ver-pedido,#velo,#velo-cosa");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-cosa" || el.hasAttribute("data-cerrar-cosa")) { cerrarFicha(); return; }
    if (el.id === "ver-pedido") { abrirPedido(); return; }
    if (el.dataset.ver) { abrirFicha(el.dataset.ver); return; }
    if (el.dataset.gal) { irFoto(Number(el.dataset.gal)); return; }
    if (el.dataset.foto != null) { verFoto(Number(el.dataset.foto)); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, -1); return; }
    if (el.dataset.cat != null) {
      cat = el.dataset.cat;
      if (busqueda) { busqueda = ""; $("#buscar").value = ""; $("#buscar-cerrar").hidden = true; }
      pintarChips();
      pintarTablero();
      const t = $("#tablero").getBoundingClientRect().top;
      if (t < 0 || t > innerHeight * 0.6) irAlTablero();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#hoja").hidden) cerrarPedido();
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

  /* ───────── Aviso de ventas al mayor ───────── */
  if (MAYOR && (textoMinimo() || MAYOR.nota)) {
    $("#mayor").hidden = false;
    $("#mayor-min").textContent = tr(textoMinimo());
    $("#mayor-min").hidden = !textoMinimo();
    if (MAYOR.nota) { $("#mayor-nota").textContent = MAYOR.nota; $("#mayor-nota").hidden = false; }
  }

  /* ───────── Información y arranque ───────── */
  $("#info").innerHTML = EU.htmlInfo({ titulo: "Visítanos", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  textosPropios();
  pintarColgada();
  pintarChips();
  pintarTablero();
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
    pintarTablero();
    pintarColgada();
    actualizar();
    abrirPedido();
    return cuantos;
  });

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "De todo un poco": ["A little of everything", "Um pouco de tudo", "Un po' di tutto"], "Ver todo lo que hay": ["See everything", "Ver tudo", "Vedi tutto"], "¿Buscas algo?": ["Looking for something?", "Procurando algo?", "Cerchi qualcosa?"],
      "Buscar": ["Search", "Buscar", "Cerca"], "¿Qué estás buscando?": ["What are you looking for?", "O que você procura?", "Cosa stai cercando?"], "Borrar": ["Clear", "Apagar", "Cancella"],
      "Categorías": ["Categories", "Categorias", "Categorie"], "Todo": ["All", "Tudo", "Tutto"], "Todo lo que hay": ["Everything we have", "Tudo o que temos", "Tutto quello che c'è"],
      "disponible": ["available", "disponível", "disponibile"], "disponibles": ["available", "disponíveis", "disponibili"],
      "Vendido": ["Sold", "Vendido", "Venduto"], "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Rebaja": ["Sale", "Promoção", "Saldo"],
      "Ver fotos": ["See photos", "Ver fotos", "Vedi foto"], "Ver más": ["See more", "Ver mais", "Vedi di più"], "Fotos": ["Photos", "Fotos", "Foto"], "Foto": ["Photo", "Foto", "Foto"],
      "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"], "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"], "Categoría": ["Category", "Categoria", "Categoria"],
      "Preguntar por esta": ["Ask about this", "Perguntar por este", "Chiedi di questo"],
      "Ya se vendió. Pregúntanos si tenemos algo parecido.": ["It's already sold. Ask us if we have something similar.", "Já foi vendido. Pergunte se temos algo parecido.", "È già venduto. Chiedici se abbiamo qualcosa di simile."],
      "Está agotado. Pregúntanos cuándo llega.": ["It's sold out. Ask us when it's back.", "Está esgotado. Pergunte quando chega.", "È esaurito. Chiedici quando torna."],
      "Pronto colgaremos lo que tenemos.": ["We'll post what we have soon.", "Em breve publicaremos o que temos.", "Presto pubblicheremo quello che abbiamo."],
      "Pregúntanos abajo y te decimos si lo tenemos.": ["Ask us below and we'll tell you if we have it.", "Pergunte abaixo e dizemos se temos.", "Chiedici sotto e ti diciamo se ce l'abbiamo."],
      "¿No encuentras lo que buscas?": ["Can't find what you're looking for?", "Não encontra o que procura?", "Non trovi quello che cerchi?"],
      "Escríbenos qué necesitas y te decimos si lo tenemos, con fotos y precio.": ["Tell us what you need and we'll let you know if we have it, with photos and price.", "Diga o que precisa e respondemos se temos, com fotos e preço.", "Scrivici cosa ti serve e ti diciamo se ce l'abbiamo, con foto e prezzo."],
      "Ej: Una mesa de noche": ["E.g. A nightstand", "Ex.: Um criado-mudo", "Es.: Un comodino"], "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"],
      "Escribe qué estás buscando.": ["Write what you're looking for.", "Escreva o que procura.", "Scrivi cosa stai cercando."], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"],
      "Cerrar": ["Close", "Fechar", "Chiudi"], "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en el local": ["I'll buy at the shop", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: Ana Rodríguez": ["E.g. Jane Smith", "Ex.: Ana Silva", "Es.: Anna Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: el sillón lo busco el sábado": ["E.g. I'll pick up the armchair on Saturday", "Ex.: busco a poltrona no sábado", "Es.: la poltrona la ritiro sabato"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir mirando": ["Keep browsing", "Continuar olhando", "Continua a guardare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega cosas con el botón «Agregar».": ["Add items with the “Add” button.", "Adicione itens com o botão «Adicionar».", "Aggiungi articoli con il pulsante «Aggiungi»."],
      "Agregar": ["Add", "Adicionar", "Aggiungi"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"], "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Subtotal": ["Subtotal", "Subtotal", "Subtotale"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"], "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos una cosa.": ["Add at least one item.", "Adicione pelo menos um item.", "Aggiungi almeno un articolo."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Muebles, casa y cosas lindas": ["Furniture, home and lovely things", "Móveis, casa e coisas lindas", "Mobili, casa e cose belle"], "Entregamos en toda la ciudad": ["We deliver all over the city", "Entregamos em toda a cidade", "Consegniamo in tutta la città"],
      "Muebles, cosas de la casa, plantas y música. Todo revisado, con fotos reales y el precio a la vista.": ["Furniture, home goods, plants and music. Everything checked, with real photos and the price in plain sight.", "Móveis, coisas da casa, plantas e música. Tudo revisado, com fotos reais e o preço à vista.", "Mobili, cose per la casa, piante e musica. Tutto controllato, con foto reali e il prezzo in vista."],
      "Ventas al mayor": ["Wholesale", "Vendas no atacado", "Vendita all'ingrosso"], "c/u": ["each", "cada", "cad."],
      "¡Ya llegaste a la compra mínima!": ["You've reached the minimum order!", "Você já atingiu a compra mínima!", "Hai raggiunto l'ordine minimo!"],
      "Muebles": ["Furniture", "Móveis", "Mobili"], "Para la casa": ["For the home", "Para a casa", "Per la casa"], "Plantas": ["Plants", "Plantas", "Piante"], "Música y libros": ["Music and books", "Música e livros", "Musica e libri"],
    };
    const PAT = [
      [/^Te faltan (\$[\d.,]+|[\d.,]+ €) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (\$[\d.,]+|[\d.,]+ €)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|Ver fotos): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Resultados para “(.+)”$/, ["Results for “$1”", "Resultados para “$1”", "Risultati per “$1”"]],
      [/^No encontramos “(.+)”$/, ["We couldn't find “$1”", "Não encontramos “$1”", "Non abbiamo trovato “$1”"]],
      [/^Te faltan ([\d.]+) unidades para la compra mínima(\.?)$/, ["$1 more units for the minimum order$2", "Faltam $1 unidades para a compra mínima$2", "Ti mancano $1 unità per l'ordine minimo$2"]],
      [/^Te faltan (\$[\d.,]+|[\d.,]+ €) para la compra mínima(\.?)$/, ["$1 more for the minimum order$2", "Faltam $1 para a compra mínima$2", "Ti mancano $1 per l'ordine minimo$2"]],
      [/^Compra mínima: (.+)$/, (m) => [["Minimum order: ", "Compra mínima: ", "Ordine minimo: "][EU.idiomaCol] || "Compra mínima: "] + m[1].replace(/ unidades?/, [" units", " unidades", " unità"][EU.idiomaCol] || "$&").replace(" y ", [" and ", " e ", " e "][EU.idiomaCol] || " y ")],
      [/^Se vende de a ([\d.]+)$/, ["Sold in packs of $1", "Vendido de $1 em $1", "Venduto a gruppi di $1"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
