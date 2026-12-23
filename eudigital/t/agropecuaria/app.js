/* Plantilla Agropecuaria: banner del campo, franja con la hora de cierre, lo más vendido y la lista
   de productos por categoría con su presentación. Toca un producto para ver su foto y su descripción.
   El pedido sale por WhatsApp. */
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
  const SACO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M4 2.5h8l-1 2.2 1.6 2.3v5.2c0 1-.8 1.8-1.8 1.8H5.2c-1 0-1.8-.8-1.8-1.8V7l1.6-2.3z"/><path d="M5 4.7h6"/></svg>';
  const MAS = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M10 4v12M4 10h12"/></svg>';
  const SIN_FOTO = '<span class="sin"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true"><path d="M14 8h20l-2.5 5.5L35.5 19v17a4 4 0 0 1-4 4h-15a4 4 0 0 1-4-4V19l4-5.5z"/><path d="M16.5 13.5h15"/></svg></span>';
  const CAMION = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 3h14v11H1zM15 7h5l4 4v3h-9z"/><circle cx="6" cy="16" r="2.5" fill="currentColor"/><circle cx="19" cy="16" r="2.5" fill="currentColor"/></svg>';
  const WA_ICONO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';

  /* ───────── Categorías y productos ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const CATS = ((c.catalogo || {}).categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 30)).map((k) => ({ id: String(k.id), nombre: limpiar(k.nombre, 30) }));
  const CAT = new Map(CATS.map((k) => [k.id, k]));
  const PRODS = ((c.catalogo || {}).productos || []).filter((p) => p && p.id && limpiar(p.nombre, 60)).map((p) => {
    const precio = leerPrecio(p.precio), antes = leerPrecio(p.antes);
    const foto = EU.url(p.foto || (Array.isArray(p.fotos) ? p.fotos[0] : "")) || "";
    return { id: String(p.id), cat: CAT.has(String(p.cat)) ? String(p.cat) : "", nombre: limpiar(p.nombre, 60), pres: limpiar(p.presentacion, 30),
      precio, antes: antes > precio ? antes : 0, foto, desc: limpiar(p.desc, 240),
      palabras: (Array.isArray(p.palabras) ? p.palabras : []).map((w) => limpiar(w, 30)).filter(Boolean).slice(0, 10),
      destacado: !!p.destacado, agotado: !!p.agotado || !(precio > 0) };
  });
  // En cada categoría, lo que hay primero y lo agotado al final
  const LISTA = PRODS.map((p, i) => [p, i]).sort((a, b) => (a[0].agotado ? 1 : 0) - (b[0].agotado ? 1 : 0) || a[1] - b[1]).map((x) => x[0]);
  const POR_ID = new Map(PRODS.map((p) => [p.id, p]));
  const VENDIDOS = PRODS.filter((p) => p.destacado && !p.agotado).slice(0, 8);
  const menu = c.menu || {};
  const claveStock = (id) => EU.stock.clave("catalogo.productos", id, "");
  const chica = (u) => (EU.miniatura || EU.url)(u);
  const nombreLargo = (p) => p.nombre + (p.pres ? " (" + p.pres + ")" : "");
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en el local" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:agropecuaria:" + (sitio.slug || "demo");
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

  /* ───────── Banner y franja de la hora ───────── */
  const n = c.negocio;
  const portada = c.portada || {};
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const logo = chica(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  else $("#logo").textContent = sitio.nombre.replace(/^(la|el|los|las|agropecuaria|agro|tienda|venta)\s+(de\s+)?/i, "").trim().charAt(0).toUpperCase() || "A";
  const fotoBanner = portada.foto ? EU.url(portada.foto) : "";
  if (fotoBanner) { const img = $("#banner-foto"); img.removeAttribute("srcset"); img.removeAttribute("sizes"); img.src = fotoBanner; img.classList.add("propia"); }
  const nota = limpiar(portada.nota, 50);
  if (nota) { $("#nota-portada").innerHTML = CAMION + `<span>${esc(nota)}</span>`; $("#nota-portada").hidden = false; }

  const aMin = (h) => { const [a, b] = String(h).split(":").map(Number); return a * 60 + (b || 0); };
  // Minutos que faltan para cerrar hoy (solo si está abierto con el horario normal de hoy)
  function faltaParaCerrar(e) {
    if (!e.abierto || e.turno || c.hoy.deTurno) return null;
    const H = n.horario || {}, ahora = EU.ahora(), hoy = H[ahora.dia] || H[String(ahora.dia)];
    if (!Array.isArray(hoy) || !hoy[0] || !hoy[1]) return null;
    const a = aMin(hoy[0]), z0 = aMin(hoy[1]);
    if (a % 1440 === z0 % 1440) return null;
    const z = z0 > a ? z0 : z0 + 1440, m = ahora.min < a && z0 <= a ? ahora.min + 1440 : ahora.min;
    const falta = z - m;
    return falta > 0 && falta <= 60 ? falta : null;
  }
  function pintarHora() {
    const e = EU.estado();
    $("#franja").classList.toggle("cerrada", !e.abierto);
    $("#hora-t").textContent = e.texto;
    const f = faltaParaCerrar(e);
    const sub = f ? "Cierra en " + f + " min" : !e.abierto ? tr("Puedes dejar tu pedido y te respondemos apenas abramos.") : "";
    $("#hora-sub").textContent = sub;
    $("#hora-sub").hidden = !sub;
  }
  pintarHora();
  setInterval(pintarHora, 60000);

  /* ───────── Producto: foto, presentación, precio y botón ───────── */
  function controlHTML(p) {
    if (p.agotado) return `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`;
    const cant = carrito.get(p.id) || 0;
    if (!cant) return `<button class="agregar" type="button" data-mas="${esc(p.id)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}">${MAS}${tr("Agregar")}</button>`;
    return `<div class="paso"><button type="button" data-menos="${esc(p.id)}" aria-label="${esc(tr("Uno menos") + ": " + p.nombre)}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" aria-label="${esc(tr("Uno más") + ": " + p.nombre)}">+</button></div>`;
  }
  function fotoHTML(p, grande) {
    const img = p.foto ? `<img src="${esc(grande ? p.foto : chica(p.foto))}" alt="" loading="${grande ? "eager" : "lazy"}" decoding="async">` : SIN_FOTO;
    const marca = p.agotado ? `<span class="marca-agotado">${tr("Agotado")}</span>` : p.antes ? `<span class="oferta">${tr("Oferta")}</span>` : "";
    if (grande) return `<div class="foto">${img}${marca}</div>`;
    return `<button class="foto" type="button" data-ver="${esc(p.id)}" aria-label="${esc(tr("Ver producto") + ": " + p.nombre)}">${img}${marca}</button>`;
  }
  const presHTML = (p) => (p.pres ? `<p class="pres">${SACO}<span>${esc(p.pres)}</span></p>` : "");
  const preciosHTML = (p) => `<div class="precios"><b class="precio">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s>` : ""}${bsHTML(p.precio)}</div>`;
  const quedanHTML = (p) => { const q = !p.agotado ? EU.stock.etiqueta(claveStock(p.id)) : ""; return q ? `<span class="eu-quedan">${esc(q)}</span>` : ""; };
  function fila(p) {
    return `<li><article class="fila${p.agotado ? " agotada" : ""}" data-pid="${esc(p.id)}" data-eu-producto>
      ${fotoHTML(p)}<div class="txt"><h3><button type="button" data-ver="${esc(p.id)}">${esc(p.nombre)}</button></h3>${presHTML(p)}${quedanHTML(p)}</div>
      ${preciosHTML(p)}<div class="acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div></article></li>`;
  }
  function tarjeta(p) {
    return `<li><article class="tv" data-pid="${esc(p.id)}" data-eu-producto>${fotoHTML(p)}
      <h3><button type="button" data-ver="${esc(p.id)}">${esc(p.nombre)}</button></h3>${presHTML(p)}${preciosHTML(p)}
      <div class="acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div></article></li>`;
  }

  /* ───────── Lo más vendido ───────── */
  function pintarVendidos() {
    $("#vendidos").hidden = !VENDIDOS.length;
    $("#vendidos-t").textContent = limpiar(menu.tituloVendidos, 30) || tr("Lo más vendido");
    $("#carril").innerHTML = VENDIDOS.map(tarjeta).join("");
  }

  /* ───────── Categorías y lista ───────── */
  let cat = "";
  const CON_PRODS = CATS.filter((k) => PRODS.some((p) => p.cat === k.id));
  function pintarChips() {
    $("#cats").hidden = CON_PRODS.length < 2;
    const chip = (id, nombre) => `<button class="chip" type="button" data-cat="${esc(id)}" aria-pressed="${cat === id}">${esc(nombre)}</button>`;
    $("#chips").innerHTML = chip("", tr("Todo")) + CON_PRODS.map((k) => chip(k.id, k.nombre)).join("");
  }
  const tituloTodo = () => limpiar(menu.tituloTodo, 30) || tr("Todos los productos");
  let busqueda = "";
  function coincide(p, palabras) {
    const t = normalizar([p.nombre, p.pres, p.desc, (CAT.get(p.cat) || {}).nombre, p.palabras.join(" ")].join(" "));
    return palabras.every((w) => t.includes(w));
  }
  const grupoHTML = (titulo, lista) => `<div class="grupo">${titulo ? `<h3 class="cat-t">${esc(titulo)}</h3>` : ""}<ul class="filas">${lista.map(fila).join("")}</ul></div>`;
  function pintarLista() {
    const q = normalizar(busqueda).trim();
    let html = "", vistos = [], titulo = tituloTodo();
    if (q) {
      const pal = q.split(/\s+/);
      vistos = LISTA.filter((p) => coincide(p, pal));
      titulo = "Resultados para “" + limpiar(busqueda, 40) + "”";
      if (vistos.length) html = grupoHTML("", vistos);
    } else {
      const grupos = (cat ? CON_PRODS.filter((k) => k.id === cat) : CON_PRODS).map((k) => [k.nombre, LISTA.filter((p) => p.cat === k.id)]);
      const sueltos = cat ? [] : LISTA.filter((p) => !p.cat);
      if (sueltos.length) grupos.push([CON_PRODS.length ? tr("Otros productos") : "", sueltos]);
      if (cat) titulo = (CAT.get(cat) || {}).nombre || titulo;
      vistos = grupos.flatMap((g) => g[1]);
      // Con una sola categoría a la vista, el título de la sección ya la nombra
      html = grupos.map((g) => grupoHTML(grupos.length > 1 ? g[0] : "", g[1])).join("");
    }
    $("#productos-t").textContent = tr(titulo);
    const disp = vistos.filter((p) => !p.agotado).length;
    $("#productos-n").textContent = vistos.length ? disp + " " + tr(disp === 1 ? "disponible" : "disponibles") : "";
    $("#lista").innerHTML = html || `<p class="vacio"><b>${esc(q ? tr("No encontramos “" + limpiar(busqueda, 40) + "”") : tr("Pronto pondremos nuestros productos."))}</b>${tr("Pregúntanos abajo y te decimos si lo tenemos.")}</p>`;
    if (q && !vistos.length) $("#busco").value = limpiar(busqueda, 200);
  }
  function refrescarControles(id) {
    const p = POR_ID.get(id);
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => { el.innerHTML = controlHTML(p); });
  }
  // La fila de categorías se queda arriba al bajar: una línea fina la separa de la lista
  function marcarPegada() {
    const el = $("#cats");
    if (el.hidden) return;
    const top = parseFloat(getComputedStyle(el).top) || 0;
    el.classList.toggle("pegada", el.getBoundingClientRect().top <= top + 1 && $("#lista").getBoundingClientRect().top < top + el.offsetHeight + 4);
  }
  addEventListener("scroll", marcarPegada, { passive: true });

  /* ───────── Buscador ───────── */
  const conBuscador = menu.buscador !== false && PRODS.length > 0;
  $("#buscador").hidden = !conBuscador;
  let buscarT;
  const irALista = () => $("#productos").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
  function buscar(texto, bajar) {
    const antes = !!normalizar(busqueda).trim();
    busqueda = texto;
    const hay = !!normalizar(texto).trim();
    if (hay && cat) { cat = ""; pintarChips(); }
    pintarLista();
    if (bajar || (hay && !antes)) irALista();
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

  /* ───────── Ficha del producto ───────── */
  function pintarFicha(p) {
    $("#cosa-t").textContent = p.nombre;
    const k = CAT.get(p.cat);
    $("#cosa-b").innerHTML = `<div class="ficha${p.agotado ? " agotada" : ""}">${fotoHTML(p, true)}
      <div class="ficha-info">
        ${presHTML(p)}
        <div class="ficha-precio"><b class="precio">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s>` : ""}${bsHTML(p.precio)}</div>
        ${p.agotado ? `<p class="agotado-nota">${tr("Está agotado. Pregúntanos cuándo llega.")}</p>` : ""}
        ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}
        ${k ? `<p class="ayuda">${esc(tr("Categoría") + ": " + k.nombre)}</p>` : ""}
        <div class="ficha-acc"><div data-ctl="${esc(p.id)}">${controlHTML(p)}</div>
          <a class="wa" id="preguntar-cosa" href="https://wa.me/" target="_blank" rel="noopener">${WA_ICONO}${tr("Preguntar por este producto")}</a></div>
      </div></div>`;
    $("#preguntar-cosa").addEventListener("click", (e) => {
      if (EU.enPanel) { e.preventDefault(); toast(tr("En la vista previa no se envían mensajes.")); return; }
      e.currentTarget.href = EU.wa(["*Hola, " + sitio.nombre + "* 👋", "Me interesa: *" + nombreLargo(p) + "* (" + usd(p.precio) + ")", p.agotado ? "¿Cuándo les llega?" : "¿Lo tienen disponible?"].join("\n"));
    });
  }
  function abrirFicha(id) {
    const p = POR_ID.get(id);
    if (!p) return;
    pintarFicha(p);
    abrir($("#hoja-cosa"), $("#velo-cosa"));
  }

  /* ───────── Medidor del delivery gratis ───────── */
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
    $("#lineas").innerHTML = lineas().map((l) => `<div class="linea"><div class="mini-img">${l.p.foto ? `<img src="${esc(chica(l.p.foto))}" alt="" loading="lazy">` : SIN_FOTO}</div>
      <div><h4>${esc(l.p.nombre)}</h4><span class="sub">${esc((l.p.pres ? l.p.pres + ", " : "") + usd(l.p.precio))}</span></div>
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
    if (!cuenta()) return ["Agrega al menos un producto.", null];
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
      "*¡Nuevo pedido en " + sitio.nombre + "!* 🌾",
      "*Código:* " + cod,
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
      "*Entrega:* " + (t ? t.nombre : ""),
    ].concat(esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map((l) => "- " + l.cant + "x " + nombreLargo(l.p) + " - " + usd(l.cant * l.p.precio)),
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
      items: lineas().map((l) => ({ nombre: nombreLargo(l.p), cantidad: l.cant, precio: l.p.precio, clave: claveStock(l.id) })),
      total: total(), tipo: t && t.nombre, pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: nombreLargo(l.p), cantidad: l.cant })), total: total(), datos: { lineas: lineas().map((l) => ({ id: l.id, cant: l.cant })), tipo } },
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
    const el = e.target.closest("[data-mas],[data-menos],[data-ver],[data-cat],[data-cerrar],[data-cerrar-cosa],#ver-pedido,#velo,#velo-cosa");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-cosa" || el.hasAttribute("data-cerrar-cosa")) { cerrarFicha(); return; }
    if (el.id === "ver-pedido") { abrirPedido(); return; }
    if (el.dataset.ver) { abrirFicha(el.dataset.ver); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, -1); return; }
    if (el.dataset.cat != null) {
      cat = el.dataset.cat;
      if (busqueda) { busqueda = ""; $("#buscar").value = ""; $("#buscar-cerrar").hidden = true; }
      pintarChips();
      pintarLista();
      const t = $("#productos").getBoundingClientRect().top;
      if (t < 0 || t > innerHeight * 0.6) irALista();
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

  /* ───────── Información y arranque ───────── */
  $("#info").innerHTML = EU.htmlInfo({ titulo: "Visítanos", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  textosPropios();
  pintarVendidos();
  pintarChips();
  pintarLista();
  pintarBarra(false);
  marcarPegada();
  memoria.rellenar({ nombre: $("#cliente"), direccion: $("#direccion") });
  if (EU.sellos) EU.sellos.montar($("#cliente")); // la casilla de la tarjeta de sellos, si el dueño la encendió
  memoria.ofrecerRepetir((datos) => {
    if (cuenta()) return 0;
    let cuantos = 0;
    (Array.isArray(datos && datos.lineas) ? datos.lineas : []).forEach((l) => { if (meterLinea(l)) cuantos++; });
    if (!cuantos) return 0;
    if (TIPOS.some((t) => t.id === datos.tipo)) { tipo = datos.tipo; const r = document.getElementById("t-" + tipo); if (r) r.checked = true; }
    guardar();
    pintarVendidos();
    pintarLista();
    actualizar();
    abrirPedido();
    return cuantos;
  });

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Lo más vendido": ["Best sellers", "Mais vendidos", "I più venduti"], "Todos los productos": ["All products", "Todos os produtos", "Tutti i prodotti"], "Otros productos": ["Other products", "Outros produtos", "Altri prodotti"],
      "Buscar": ["Search", "Buscar", "Cerca"], "Busca alimento, semillas, herramientas…": ["Search feed, seeds, tools…", "Busque ração, sementes, ferramentas…", "Cerca mangimi, semi, attrezzi…"], "Borrar": ["Clear", "Apagar", "Cancella"],
      "Categorías": ["Categories", "Categorias", "Categorie"], "Todo": ["All", "Tudo", "Tutto"],
      "disponible": ["available", "disponível", "disponibile"], "disponibles": ["available", "disponíveis", "disponibili"],
      "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Oferta": ["Sale", "Oferta", "Offerta"], "Ver producto": ["See product", "Ver produto", "Vedi prodotto"], "Categoría": ["Category", "Categoria", "Categoria"],
      "Preguntar por este producto": ["Ask about this product", "Perguntar por este produto", "Chiedi di questo prodotto"],
      "Está agotado. Pregúntanos cuándo llega.": ["It's sold out. Ask us when it's back.", "Está esgotado. Pergunte quando chega.", "È esaurito. Chiedici quando torna."],
      "Pronto pondremos nuestros productos.": ["We'll post our products soon.", "Em breve publicaremos nossos produtos.", "Presto pubblicheremo i nostri prodotti."],
      "Pregúntanos abajo y te decimos si lo tenemos.": ["Ask us below and we'll tell you if we have it.", "Pergunte abaixo e dizemos se temos.", "Chiedici sotto e ti diciamo se ce l'abbiamo."],
      "¿No encuentras lo que buscas?": ["Can't find what you're looking for?", "Não encontra o que procura?", "Non trovi quello che cerchi?"],
      "Escríbenos qué necesitas y te decimos si lo tenemos y a qué precio.": ["Tell us what you need and we'll let you know if we have it and the price.", "Diga o que precisa e respondemos se temos e o preço.", "Scrivici cosa ti serve e ti diciamo se ce l'abbiamo e il prezzo."],
      "Ej: Sal mineral para ganado": ["E.g. Mineral salt for cattle", "Ex.: Sal mineral para gado", "Es.: Sale minerale per bestiame"], "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"],
      "Escribe qué estás buscando.": ["Write what you're looking for.", "Escreva o que procura.", "Scrivi cosa stai cercando."], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"],
      "Cerrar": ["Close", "Fechar", "Chiudi"], "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en el local": ["I'll buy at the shop", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: José Pérez": ["E.g. John Smith", "Ex.: José Silva", "Es.: Giuseppe Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Finca o casa, sector, punto de referencia": ["Farm or house, area, landmark", "Fazenda ou casa, bairro, ponto de referência", "Fattoria o casa, zona, punto di riferimento"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: paso a buscar los sacos en camioneta": ["E.g. I'll pick up the sacks with my truck", "Ex.: busco os sacos de caminhonete", "Es.: passo a ritirare i sacchi col furgone"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir mirando": ["Keep browsing", "Continuar olhando", "Continua a guardare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega productos con el botón «Agregar».": ["Add products with the “Add” button.", "Adicione produtos com o botão «Adicionar».", "Aggiungi prodotti con il pulsante «Aggiungi»."],
      "Agregar": ["Add", "Adicionar", "Aggiungi"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"], "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Subtotal": ["Subtotal", "Subtotal", "Subtotale"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"], "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos un producto.": ["Add at least one product.", "Adicione pelo menos um produto.", "Aggiungi almeno un prodotto."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Todo para tu finca y tus animales": ["Everything for your farm and your animals", "Tudo para sua fazenda e seus animais", "Tutto per la tua fattoria e i tuoi animali"], "Llevamos a fincas cercanas": ["We deliver to nearby farms", "Entregamos em fazendas próximas", "Consegniamo alle fattorie vicine"],
      "Alimento animal": ["Animal feed", "Ração animal", "Mangimi"], "Semillas y siembra": ["Seeds and planting", "Sementes e plantio", "Semi e semina"], "Fertilizantes y fumigación": ["Fertilizers and spraying", "Fertilizantes e pulverização", "Fertilizzanti e irrorazione"],
      "Herramientas y ferretería": ["Tools and hardware", "Ferramentas e ferragens", "Attrezzi e ferramenta"], "Veterinaria": ["Veterinary", "Veterinária", "Veterinaria"],
    };
    const PAT = [
      [/^Te faltan (\$[\d.,]+|[\d.,]+ €) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (\$[\d.,]+|[\d.,]+ €)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|Ver producto): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Categoría: (.+)$/, ["Category: $1", "Categoria: $1", "Categoria: $1"]],
      [/^Cierra en (\d+) min$/, ["Closes in $1 min", "Fecha em $1 min", "Chiude tra $1 min"]],
      [/^Resultados para “(.+)”$/, ["Results for “$1”", "Resultados para “$1”", "Risultati per “$1”"]],
      [/^No encontramos “(.+)”$/, ["We couldn't find “$1”", "Não encontramos “$1”", "Non abbiamo trovato “$1”"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
