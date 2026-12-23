/* Plantilla Vitrina Neón: la pared de una tienda de calle de noche. Arriba, tres repisas flotantes con su luz
   (por defecto gorras, zapatos y ropa colgada de un tubo de neón); tocar una pieza la saca de la pared a un foco
   con su precio y sus tallas. Abajo, todo el catálogo en nichos iluminados, con categorías y buscador.
   El pedido (con la talla de cada pieza) sale por WhatsApp. */
EU.alListo(function (sitio) {
  "use strict";
  textosPropios();
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {}, ofrecerRepetir() {} };
  const ofertas = EU.promos || {
    calcular: () => ({ monto: 0, texto: "" }), lineas: () => [],
    caja: () => Object.assign(document.createElement("div"), { hidden: true, actualizar() {} }),
  };
  const envio = EU.envio || null;
  const P = (window.EU_PLANTILLAS || {}).neon || {};
  const c = sitio.c;
  const $ = (s) => document.querySelector(s);
  const esc = EU.esc;
  const usd = EU.usd;
  const tr = (s) => (EU.t ? EU.t(s) : s);
  const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const normalizar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const LINEA = "----------------------------------------";
  const chica = (u) => (EU.miniatura || EU.url)(u);
  const IZQ = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6"/></svg>';
  const DER = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.5 4l6 6-6 6"/></svg>';
  const FLECHA = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
  const SIN_FOTO = '<span class="sin"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13.5a4 4 0 1 1 5.4 3.8c-.9.3-1.4 1.1-1.4 2V21"/><path d="M24 21 6.5 33.2c-1.3.9-.7 2.8.9 2.8h33.2c1.6 0 2.2-1.9.9-2.8z"/></svg></span>';
  const WA_ICONO = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';

  /* ───────── Categorías y piezas ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const limpiaTalla = (t) => limpiar(t, 10);
  const tallasDe = typeof P.tallasDe === "function" ? P.tallasDe : () => [];
  const CATS = ((c.catalogo || {}).categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 30))
    .map((k) => ({ id: String(k.id), nombre: limpiar(k.nombre, 30), foto: k.foto || "", forma: k.forma === "tubo" ? "tubo" : "repisa" }));
  const CAT = new Map(CATS.map((k) => [k.id, k]));
  const COSAS = ((c.catalogo || {}).productos || []).filter((p) => p && p.id && limpiar(p.nombre, 60)).map((p) => {
    const precio = leerPrecio(p.precio), antes = leerPrecio(p.antes);
    const fotos = (Array.isArray(p.fotos) ? p.fotos : [p.foto]).map((u) => EU.url(u)).filter(Boolean).slice(0, 6);
    const detalles = (Array.isArray(p.detalles) ? p.detalles : []).filter(Array.isArray).map((x) => [limpiar(x[0], 30), limpiar(x[1], 80)]).filter((x) => x[0] && x[1]).slice(0, 6);
    const tallas = tallasDe(p);
    // Las tallas que no hay: las que marca el dueño y las que el stock dejó en 0
    const agotadas = new Set((Array.isArray(p.agotadas) ? p.agotadas : []).map(limpiaTalla).filter((t) => tallas.includes(t)));
    const ninguna = tallas.length > 0 && tallas.every((t) => agotadas.has(t));
    return { id: String(p.id), cat: CAT.has(String(p.cat)) ? String(p.cat) : "", nombre: limpiar(p.nombre, 60), precio, antes: antes > precio ? antes : 0, fotos, detalles,
      desc: limpiar(p.desc, 300), palabras: (Array.isArray(p.palabras) ? p.palabras : []).map((w) => limpiar(w, 30)).filter(Boolean).slice(0, 10),
      tallas, agotadas, nuevo: !!p.nuevo, destacado: !!p.destacado, agotado: !!p.agotado || !(precio > 0) || ninguna };
  });
  // Primero lo destacado, después lo que hay, y al final lo agotado
  const orden = (p) => (p.agotado ? 2 : p.destacado ? 0 : 1);
  const LISTA = COSAS.map((p, i) => [p, i]).sort((a, b) => orden(a[0]) - orden(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const POR_ID = new Map(COSAS.map((p) => [p.id, p]));
  const menu = c.menu || {};
  const claveStock = (id, talla) => EU.stock.clave("catalogo.productos", id, talla || "");
  const conTalla = (nombre, talla) => nombre + (talla ? " (talla " + talla + ")" : "");
  const rebajaPct = (p) => Math.max(1, Math.round((1 - p.precio / p.antes) * 100));
  const TOPE = 99;
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en el local" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ¿La foto trae fondo? Las recortadas (PNG o WebP sin fondo) flotan solas con la luz; las que traen fondo
     salen en una caja de luz. Se mira el borde de la foto chica una sola vez por foto. */
  const FONDO = new Map(); // url → true (con fondo) / false (recortada)
  const MIRANDO = new Map();
  function mirarFondo(url) {
    if (FONDO.has(url)) return Promise.resolve(FONDO.get(url));
    if (/\.jpe?g(\?|#|$)/i.test(url)) { FONDO.set(url, true); return Promise.resolve(true); }
    if (!MIRANDO.has(url)) {
      MIRANDO.set(url, new Promise((listo) => {
        const fin = (v) => { FONDO.set(url, v); listo(v); };
        const im = new Image();
        im.crossOrigin = "anonymous";
        im.decoding = "async";
        im.onload = () => {
          try {
            const L = 24, cv = document.createElement("canvas");
            cv.width = L; cv.height = L;
            const cx = cv.getContext("2d", { willReadFrequently: true });
            cx.drawImage(im, 0, 0, L, L);
            const d = cx.getImageData(0, 0, L, L).data;
            let borde = 0, opaco = 0;
            for (let y = 0; y < L; y++) {
              for (let x = 0; x < L; x++) {
                if (x && y && x < L - 1 && y < L - 1) continue;
                borde++;
                if (d[(y * L + x) * 4 + 3] > 235) opaco++;
              }
            }
            fin(opaco / borde > 0.85);
          } catch (_) { fin(false); }
        };
        im.onerror = () => fin(false);
        im.src = url;
      }));
    }
    return MIRANDO.get(url);
  }
  function marcarFondos(raiz) {
    (raiz || document).querySelectorAll("[data-fondo]").forEach((el) => {
      const url = el.getAttribute("data-fondo");
      const poner = (v) => { const caja = el.closest(".pieza, .nicho, figure"); if (caja) caja.classList.toggle("con-fondo", !!v); };
      if (FONDO.has(url)) poner(FONDO.get(url)); else mirarFondo(url).then(poner);
    });
  }
  const claseFondo = (u) => (u && FONDO.get(u) ? " con-fondo" : "");

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:neon:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const carrito = new Map(); // "id|talla" → { id, talla, cant }
  const claveLinea = (id, talla) => id + "|" + (talla || "");
  const yo = memoria.datos() || {};
  const guardado = ss.leer(CLAVE) || {};
  function meterLinea(l) {
    const p = l && POR_ID.get(String(l.id));
    if (!p || p.agotado) return false;
    const talla = p.tallas.length ? limpiaTalla(l.talla) : "";
    if (p.tallas.length && (!p.tallas.includes(talla) || p.agotadas.has(talla))) return false;
    const cant = EU.stock.tope(claveStock(p.id, talla), Math.min(TOPE, Math.floor(Number(l.cant) || 0)));
    if (cant > 0) { carrito.set(claveLinea(p.id, talla), { id: p.id, talla, cant }); return true; }
    return false;
  }
  (Array.isArray(guardado.lineas) ? guardado.lineas : []).forEach(meterLinea);
  let tipo = TIPOS.some((t) => t.id === guardado.tipo) ? guardado.tipo : TIPOS.some((t) => t.id === yo.tipo) ? yo.tipo : (TIPOS[0] || {}).id || "llevar";
  let pago = guardado.pago || yo.pago || "";
  const guardar = () => ss.poner(CLAVE, { lineas: [...carrito.values()].map((l) => ({ id: l.id, talla: l.talla, cant: l.cant })), tipo, pago });

  const lineas = () => [...carrito].map(([k, l]) => ({ k, id: l.id, talla: l.talla, cant: l.cant, p: POR_ID.get(l.id) })).filter((l) => l.p);
  const cuenta = () => lineas().reduce((s, l) => s + l.cant, 0);
  const cantDe = (id) => lineas().reduce((s, l) => s + (l.id === id ? l.cant : 0), 0);
  const subtotal = () => redondear(lineas().reduce((s, l) => s + l.cant * l.p.precio, 0));
  const esDelivery = () => tipo === "delivery";
  const delivery = () => (esDelivery() && cuenta() ? EU.costoDelivery(subtotal()) : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => redondear(subtotal() - descuento().monto + delivery());

  function cambiar(id, talla, delta) {
    const p = POR_ID.get(id);
    if (!p || p.agotado) return false;
    talla = p.tallas.length ? limpiaTalla(talla) : "";
    if (p.tallas.length && (!p.tallas.includes(talla) || p.agotadas.has(talla))) return false;
    const k = claveLinea(id, talla), antes = (carrito.get(k) || {}).cant || 0;
    const n = Math.max(0, Math.min(TOPE, antes + delta));
    if (delta > 0 && !EU.stock.alcanza(claveStock(id, talla), n, conTalla(p.nombre, talla))) return false;
    if (n > 0) carrito.set(k, { id, talla, cant: n }); else carrito.delete(k);
    guardar();
    if (delta > 0 && !antes && $("#hoja").hidden && $("#hoja-cosa").hidden) toast(tr("Agregado al pedido"));
    if (delta > 0) EU.mascotaBrinca();
    actualizar(id);
    return true;
  }
  const bsHTML = (n) => (EU.tasa() > 0 ? `<span class="bs num">${esc(EU.bs(n))}</span>` : "");

  /* ───────── El letrero y la franja de arriba ───────── */
  const n = c.negocio;
  const portada = c.portada || {};
  $("#nombre").textContent = limpiar(portada.titulo, 40) || sitio.nombre;
  const logo = chica(n.logo);
  if (logo) {
    const im = document.createElement("img");
    im.className = "logo"; im.id = "logo"; im.src = logo; im.alt = "Logo de " + sitio.nombre;
    im.setAttribute("data-eu-logo", "");
    $("#nombre").before(im);
  }
  // El letrero no parte palabras: si una no cabe, se achica la letra hasta que quepa
  function ajustarLetrero() {
    const h = $("#nombre");
    h.style.fontSize = "";
    let tam = parseFloat(getComputedStyle(h).fontSize) || 40, vueltas = 0;
    while (h.scrollWidth > h.clientWidth + 1 && tam > 20 && vueltas++ < 40) { tam -= 2; h.style.fontSize = tam + "px"; }
  }
  ajustarLetrero();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarLetrero);
  let letreroT;
  addEventListener("resize", () => { clearTimeout(letreroT); letreroT = setTimeout(ajustarLetrero, 120); });
  if (limpiar(portada.nota, 40)) { $("#nota-portada").textContent = limpiar(portada.nota, 40); $("#nota-portada").hidden = false; }
  const textoPortada = limpiar(portada.texto, 160) || limpiar(n.descripcion, 160);
  if (textoPortada) { $("#portada-p").textContent = textoPortada; $("#portada-p").hidden = false; }
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado").classList.toggle("abierto", !!e.abierto);
    $("#estado span").textContent = e.texto;
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* ───────── La pared: tres repisas con su luz ───────── */
  // Cada repisa muestra una categoría (la que el dueño eligió en Apariencia). Si la que eligió ya no existe,
  // toma otra que tenga piezas; vacía ("") es que la quiere sin repisa.
  const CON_COSAS = CATS.filter((k) => COSAS.some((p) => p.cat === k.id && !p.agotado));
  const REPISAS = (() => {
    const pared = c.pared || {}, pos = ["arriba", "medio", "abajo"];
    const pedidas = new Set(pos.map((x) => String(pared[x] == null ? "" : pared[x])).filter((id) => CAT.has(id)));
    const usadas = new Set(), lista = [];
    pos.forEach((x) => {
      const v = pared[x];
      let id = v == null || (String(v) !== "" && !CAT.has(String(v))) ? null : String(v);
      if (id === null) { const k = CON_COSAS.find((y) => !usadas.has(y.id) && !pedidas.has(y.id)); id = k ? k.id : ""; }
      if (!id || usadas.has(id)) return;
      const hay = LISTA.filter((p) => p.cat === id && !p.agotado);
      const piezas = hay.filter((p) => p.fotos.length).concat(hay.filter((p) => !p.fotos.length)).slice(0, 4);
      if (!piezas.length) return;
      usadas.add(id);
      lista.push({ k: CAT.get(id), piezas, total: COSAS.filter((p) => p.cat === id).length });
    });
    return lista;
  })();
  function piezaHTML(p) {
    const u = p.fotos[0] ? chica(p.fotos[0]) : "";
    return `<li><button class="pieza${claseFondo(u)}" type="button" data-ver="${esc(p.id)}" aria-label="${esc(p.nombre + ", " + usd(p.precio))}">
      <span class="pz-foto"${u ? ` data-fondo="${esc(u)}"` : ""}>${u ? `<img src="${esc(u)}" alt="" decoding="async">` : SIN_FOTO}</span>
      <span class="pz-precio num">${esc(usd(p.precio))}</span></button></li>`;
  }
  function bahiaHTML(r, i) {
    const k = r.k, tubo = k.forma === "tubo";
    return `<div class="bahia ${tubo ? "tubo" : "repisa"}" style="--i:${i}">
      <span class="techo" aria-hidden="true"></span><span class="led" aria-hidden="true"></span>
      <div class="bahia-h"><h2>${esc(k.nombre)}</h2>
        <button class="ver-cat" type="button" data-ir-cat="${esc(k.id)}" aria-label="${esc(tr("Ver todo en " + k.nombre))}">${tr("Ver todo")}<small class="num">${r.total}</small>${FLECHA}</button></div>
      ${tubo ? '<span class="tubo-neon" aria-hidden="true"></span>' : ""}
      <ul class="piezas">${r.piezas.map(piezaHTML).join("")}</ul>
      ${tubo ? "" : '<span class="tabla" aria-hidden="true"></span>'}
    </div>`;
  }
  function pintarPared() {
    const caja = $("#bahias");
    if (!REPISAS.length) { caja.innerHTML = `<p class="pared-vacia">${esc(tr("Pronto pondremos aquí lo que tenemos."))}</p>`; return; }
    const ultima = REPISAS[REPISAS.length - 1].k.forma;
    caja.innerHTML = REPISAS.map(bahiaHTML).join("") + (ultima === "repisa" ? `<span class="led led-final" aria-hidden="true" style="--i:${REPISAS.length}"></span>` : "");
    marcarFondos(caja);
  }

  /* ───────── El catálogo: nichos iluminados ───────── */
  function tallasResumen(p) {
    if (!p.tallas.length) return "";
    return p.tallas.length === 1 ? "Talla " + p.tallas[0] : "Tallas " + p.tallas[0] + " a " + p.tallas[p.tallas.length - 1];
  }
  function controlHTML(p) {
    if (p.agotado) return `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`;
    const cant = cantDe(p.id);
    if (p.tallas.length) {
      return `<button class="agregar" type="button" data-ver="${esc(p.id)}" aria-label="${esc(tr("Elegir talla") + ": " + p.nombre)}">${tr("Elegir talla")}${cant ? `<span class="cuantos num">${cant}</span>` : ""}</button>`;
    }
    if (!cant) return `<button class="agregar" type="button" data-mas="${esc(p.id)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}">${tr("Agregar")}</button>`;
    return `<div class="paso"><button type="button" data-menos="${esc(p.id)}" aria-label="${esc(tr("Uno menos") + ": " + p.nombre)}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" aria-label="${esc(tr("Uno más") + ": " + p.nombre)}">+</button></div>`;
  }
  function nichoHTML(p) {
    const u = p.fotos[0] ? chica(p.fotos[0]) : "";
    const marcas = p.agotado ? [`<span class="marca agotada">${tr("Agotado")}</span>`]
      : [p.antes ? `<span class="marca rebaja num">-${rebajaPct(p)}%</span>` : "", p.nuevo ? `<span class="marca nueva">${tr("Nuevo")}</span>` : ""].filter(Boolean);
    const quedan = !p.agotado && !p.tallas.length ? EU.stock.etiqueta(claveStock(p.id, "")) : "";
    const res = tallasResumen(p);
    return `<li><article class="cosa${p.agotado ? " agotada" : ""}" data-pid="${esc(p.id)}" data-eu-producto>
      <button class="nicho${claseFondo(u)}" type="button" data-ver="${esc(p.id)}" aria-label="${esc(tr("Ver de cerca") + ": " + p.nombre)}">
        <span class="nicho-foto"${u ? ` data-fondo="${esc(u)}"` : ""}>${u ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async">` : SIN_FOTO}</span>
        ${marcas.length ? `<span class="marcas">${marcas.join("")}</span>` : ""}</button>
      <h3><button type="button" data-ver="${esc(p.id)}">${esc(p.nombre)}</button></h3>
      ${res ? `<p class="tallas-res">${esc(tr(res))}</p>` : ""}${quedan ? `<span class="eu-quedan">${esc(quedan)}</span>` : ""}
      <div class="precios"><b class="precio num">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes num">${esc(usd(p.antes))}</s>` : ""}${bsHTML(p.precio)}</div>
      <div class="acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div></article></li>`;
  }
  let cat = "";
  const fotoCat = (k) => {
    if (EU.url(k.foto)) return chica(k.foto);
    const p = LISTA.find((x) => x.cat === k.id && x.fotos.length);
    return p ? chica(p.fotos[0]) : "";
  };
  const CATS_LISTA = CATS.filter((k) => COSAS.some((p) => p.cat === k.id));
  function pintarChips() {
    $("#cats").hidden = CATS_LISTA.length < 2;
    const chip = (id, nombre, foto, cuantos) => `<button class="chip${foto ? "" : " sola"}" type="button" data-cat="${esc(id)}" aria-pressed="${cat === id}">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : ""}<span>${esc(nombre)}</span><small class="num">${cuantos}</small></button>`;
    $("#chips").innerHTML = chip("", tr("Todo"), "", COSAS.length) + CATS_LISTA.map((k) => chip(k.id, k.nombre, fotoCat(k), COSAS.filter((p) => p.cat === k.id).length)).join("");
  }
  const tituloTodo = () => limpiar(menu.tituloTodo, 30) || tr("Todo el catálogo");
  let busqueda = "";
  function coincide(p, palabras) {
    const t = normalizar([p.nombre, p.desc, (CAT.get(p.cat) || {}).nombre, p.palabras.join(" "), p.tallas.join(" "), p.detalles.map((x) => x.join(" ")).join(" ")].join(" "));
    return palabras.every((w) => t.includes(w));
  }
  function pintarCatalogo() {
    const q = normalizar(busqueda).trim();
    let lista = LISTA, titulo = tituloTodo();
    if (q) { const pal = q.split(/\s+/); lista = LISTA.filter((p) => coincide(p, pal)); titulo = "Resultados para “" + limpiar(busqueda, 40) + "”"; }
    else if (cat) { lista = LISTA.filter((p) => p.cat === cat); titulo = (CAT.get(cat) || {}).nombre || titulo; }
    $("#todo-t").textContent = tr(titulo);
    const disp = lista.filter((p) => !p.agotado).length;
    $("#todo-n").textContent = lista.length ? disp + " " + tr(disp === 1 ? "disponible" : "disponibles") : "";
    $("#lista").innerHTML = lista.length ? lista.map(nichoHTML).join("")
      : `<li class="vacio-li"><p class="vacio"><b>${esc(q ? tr("No encontramos “" + limpiar(busqueda, 40) + "”") : tr("Pronto pondremos aquí lo que tenemos."))}</b>${tr("Pregúntanos abajo y te decimos si lo tenemos.")}</p></li>`;
    if (q && !lista.length) $("#busco").value = limpiar(busqueda, 200);
    marcarFondos($("#lista"));
  }
  function refrescarControles(id) {
    const p = POR_ID.get(id);
    if (!p) return;
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => { el.innerHTML = controlHTML(p); });
    if (ficha && ficha.id === id && !$("#hoja-cosa").hidden) pintarEnPedido(p, false);
  }
  const irAlCatalogo = () => $("#catalogo").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
  function elegirCat(id, bajar) {
    cat = CAT.has(id) ? id : "";
    if (busqueda) { busqueda = ""; $("#buscar").value = ""; $("#buscar-cerrar").hidden = true; }
    pintarChips();
    pintarCatalogo();
    const t = $("#catalogo").getBoundingClientRect().top;
    if (bajar || t < 0 || t > innerHeight * 0.6) irAlCatalogo();
  }

  /* ───────── Buscador ───────── */
  const conBuscador = menu.buscador !== false && COSAS.length > 0;
  $("#buscador").hidden = !conBuscador;
  let buscarT;
  function buscar(texto, bajar) {
    const antes = !!normalizar(busqueda).trim();
    busqueda = texto;
    const hay = !!normalizar(texto).trim();
    if (hay && cat) { cat = ""; pintarChips(); }
    pintarCatalogo();
    if (bajar || (hay && !antes)) irAlCatalogo();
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

  /* ───────── ¿No encuentras tu talla o modelo? ───────── */
  $("#preguntar").addEventListener("click", (e) => {
    const busco = limpiar($("#busco").value, 200);
    if (!busco) { e.preventDefault(); $("#pregunta-error").textContent = tr("Escribe qué estás buscando."); $("#pregunta-error").hidden = false; $("#busco").focus(); return; }
    if (EU.enPanel) { e.preventDefault(); $("#pregunta-error").textContent = tr("En la vista previa no se envían mensajes."); $("#pregunta-error").hidden = false; return; }
    e.currentTarget.href = EU.wa(["*Hola, " + sitio.nombre + "* 👋", "Estoy buscando: *" + busco + "*", "¿Lo tienen? ¿En qué tallas y a cuánto?"].join("\n"));
  });
  $("#busco").addEventListener("input", () => { $("#pregunta-error").hidden = true; });

  /* ───────── El foco: la pieza sale de la pared con su precio y sus tallas ───────── */
  let ficha = null; // { id, talla, origen }
  function tallaHTML(p, t, enFoco) {
    const fuera = p.agotadas.has(t);
    return `<button class="talla num" type="button" role="radio" data-talla="${esc(t)}" aria-checked="${ficha.talla === t}" tabindex="${t === enFoco ? 0 : -1}"${fuera ? ` disabled aria-label="${esc(tr("Talla") + " " + t + ", " + tr("agotada"))}"` : ""}>${esc(t)}</button>`;
  }
  function pintarFicha() {
    const p = POR_ID.get(ficha.id);
    $("#cosa-t").textContent = p.nombre;
    const fotos = p.fotos.length ? p.fotos : [""];
    const k = CAT.get(p.cat);
    const enFoco = ficha.talla || p.tallas.find((t) => !p.agotadas.has(t)) || "";
    $("#cosa-b").innerHTML = `<div class="ficha${p.agotado ? " agotada" : ""}">
      <div class="galeria">
        <div class="escenario"><span class="foco" aria-hidden="true"></span>
          <div class="fotos" id="fotos" tabindex="0" aria-label="${esc(tr("Fotos"))}">${fotos.map((u, i) => {
            const ch = u ? chica(u) : "";
            return `<figure${ch ? ` data-fondo="${esc(ch)}"` : ""}${claseFondo(ch) ? ' class="con-fondo"' : ""}>${u ? `<img src="${esc(i ? u : ch)}"${i ? "" : ` data-grande="${esc(u)}"`} alt="${esc(p.nombre + (fotos.length > 1 ? " (" + (i + 1) + "/" + fotos.length + ")" : ""))}"${i ? ' loading="lazy"' : ""} decoding="async">` : SIN_FOTO}</figure>`;
          }).join("")}</div>
          ${fotos.length > 1 ? `<button class="gal-ant" type="button" data-gal="-1" aria-label="${esc(tr("Foto anterior"))}">${IZQ}</button><button class="gal-sig" type="button" data-gal="1" aria-label="${esc(tr("Foto siguiente"))}">${DER}</button><span class="gal-cuenta num" id="gal-cuenta">1 / ${fotos.length}</span>` : ""}
        </div>
        ${fotos.length > 1 ? `<div class="miniaturas">${fotos.map((u, i) => `<button type="button" data-foto="${i}" aria-label="${esc(tr("Foto") + " " + (i + 1))}" aria-current="${i === 0}"><img src="${esc(chica(u))}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
      </div>
      <div class="ficha-info">
        <div class="ficha-precio"><b class="precio num">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes num">${esc(usd(p.antes))}</s><span class="marca rebaja num">-${rebajaPct(p)}%</span>` : ""}${bsHTML(p.precio)}</div>
        ${p.agotado ? `<p class="agotada-nota">${esc(tr("Se agotó. Pregúntanos cuándo vuelve."))}</p>` : ""}
        ${!p.agotado && p.tallas.length ? `<div class="tallas-caja"><h3 id="tallas-t">${tr("Elige tu talla")}</h3>
          <div class="tallas" id="tallas" role="radiogroup" aria-labelledby="tallas-t">${p.tallas.map((t) => tallaHTML(p, t, enFoco)).join("")}</div>
          <p class="talla-nota" id="talla-nota" hidden></p></div>` : ""}
        ${p.agotado ? "" : `<p class="error" id="ficha-error" role="alert" hidden></p>
          <button class="agregar-ficha" type="button" id="agregar">${tr("Agregar al pedido")}</button>
          <div class="en-pedido" id="en-pedido" role="status" hidden></div>`}
        <a class="wa sec" id="preguntar-cosa" href="https://wa.me/" target="_blank" rel="noopener">${WA_ICONO}${tr(p.agotado ? "Preguntar cuándo vuelve" : "Preguntar por WhatsApp")}</a>
        ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}
        ${p.detalles.length || k ? `<dl class="detalles">${k ? `<dt>${tr("Categoría")}</dt><dd>${esc(k.nombre)}</dd>` : ""}${p.detalles.map((x) => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>` : ""}
      </div></div>`;
    const caja = $("#fotos");
    if (fotos.length > 1) {
      let t;
      caja.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(marcarFoto, 60); }, { passive: true });
      caja.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { e.preventDefault(); irFoto(-1); } if (e.key === "ArrowRight") { e.preventDefault(); irFoto(1); } });
      marcarFoto();
    }
    const grupo = $("#tallas");
    if (grupo) grupo.addEventListener("keydown", (e) => tallasConFlechas(e, p));
    $("#preguntar-cosa").addEventListener("click", (e) => {
      if (EU.enPanel) { e.preventDefault(); toast(tr("En la vista previa no se envían mensajes.")); return; }
      const talla = ficha.talla ? " en talla " + ficha.talla : "";
      e.currentTarget.href = EU.wa(["*Hola, " + sitio.nombre + "* 👋", "Me interesa: *" + p.nombre + "*" + talla + " (" + usd(p.precio) + ")", p.agotado ? "¿Cuándo vuelve a llegar?" : "¿Sigue disponible?"].join("\n"));
    });
    pintarNotaTalla(p);
    pintarEnPedido(p, false);
    marcarFondos($("#cosa-b"));
  }
  // La foto de la pared ya está descargada: el foco abre con ella y la cambia por la grande al tenerla
  function subirCalidad() {
    document.querySelectorAll("#fotos img[data-grande]").forEach((im) => {
      const g = im.getAttribute("data-grande");
      im.removeAttribute("data-grande");
      if (!g || im.getAttribute("src") === g) return;
      const pre = new Image(), poner = () => { if (im.isConnected) im.src = g; };
      if (pre.decode) { pre.src = g; pre.decode().then(poner, () => { /* se queda la chica */ }); } else { pre.onload = poner; pre.src = g; }
    });
  }
  function elegirTalla(t, enfocar) {
    const p = ficha && POR_ID.get(ficha.id);
    if (!p || !p.tallas.includes(t) || p.agotadas.has(t)) return;
    ficha.talla = t;
    document.querySelectorAll("#tallas .talla").forEach((b) => {
      const si = b.dataset.talla === t;
      b.setAttribute("aria-checked", String(si));
      b.tabIndex = si ? 0 : -1;
      if (si && enfocar) b.focus();
    });
    $("#ficha-error").hidden = true;
    pintarNotaTalla(p);
  }
  function tallasConFlechas(e, p) {
    const sig = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!sig) return;
    e.preventDefault();
    const libres = p.tallas.filter((t) => !p.agotadas.has(t));
    if (!libres.length) return;
    const actual = libres.indexOf(ficha.talla || (document.activeElement && document.activeElement.dataset.talla));
    elegirTalla(libres[(actual + sig + libres.length) % libres.length], true);
  }
  function pintarNotaTalla(p) {
    const el = $("#talla-nota");
    if (!el) return;
    const partes = [];
    if (ficha.talla) {
      const q = EU.stock.etiqueta(claveStock(p.id, ficha.talla));
      if (q) partes.push(tr(q.replace(/^(Quedan \d+|Queda 1)$/, "$1 en talla " + ficha.talla)) + ".");
    }
    if (p.agotadas.size) partes.push(tr("Las tallas tachadas están agotadas."));
    el.textContent = partes.join(" ");
    el.hidden = !partes.length;
  }
  function pintarEnPedido(p, recien) {
    const el = $("#en-pedido");
    if (!el) return;
    const cant = cantDe(p.id);
    el.hidden = !cant;
    if (!cant) return;
    el.innerHTML = `<span>${esc(tr("Tienes " + cant + " en tu pedido"))}</span><button class="ir-pedido" type="button" data-abrir-pedido>${tr("Ver mi pedido")}</button>`;
    if (recien && !EU.reducido) { el.classList.remove("prende"); void el.offsetWidth; el.classList.add("prende"); }
  }
  function agregarDesdeFicha() {
    const p = ficha && POR_ID.get(ficha.id);
    if (!p || p.agotado) return;
    if (p.tallas.length && !ficha.talla) {
      const er = $("#ficha-error");
      er.textContent = tr("Elige tu talla para agregarla al pedido.");
      er.hidden = false;
      const b = $("#tallas .talla:not([disabled])");
      if (b) b.focus();
      return;
    }
    if (cambiar(p.id, ficha.talla, 1)) pintarEnPedido(p, true);
  }
  const fotoActual = () => { const caja = $("#fotos"); return caja ? Math.round(caja.scrollLeft / Math.max(1, caja.clientWidth)) : 0; };
  function marcarFoto() {
    const caja = $("#fotos"); if (!caja) return;
    const cuantas = caja.children.length, i = Math.max(0, Math.min(cuantas - 1, fotoActual()));
    if ($("#gal-cuenta")) $("#gal-cuenta").textContent = (i + 1) + " / " + cuantas;
    const a = $(".gal-ant"), s = $(".gal-sig");
    if (a) a.disabled = i === 0;
    if (s) s.disabled = i === cuantas - 1;
    document.querySelectorAll(".miniaturas button").forEach((b, j) => b.setAttribute("aria-current", String(j === i)));
  }
  function verFoto(i) {
    const caja = $("#fotos"); if (!caja) return;
    caja.scrollTo({ left: i * caja.clientWidth, behavior: EU.reducido ? "auto" : "smooth" });
  }
  const irFoto = (d) => verFoto(fotoActual() + d);

  // La foto de donde sale la pieza (la de la pared o la del nicho), si está a la vista
  function aLaVista(im) {
    if (!im || !im.isConnected || !im.complete || !im.naturalWidth) return false;
    const r = im.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < innerHeight;
  }
  function origenDe(id, desde) {
    const candidatos = [];
    if (desde && desde.querySelector) candidatos.push(desde.querySelector("img"));
    const art = desde && desde.closest && desde.closest("[data-pid]");
    if (art) candidatos.push(art.querySelector(".nicho img"));
    document.querySelectorAll(`.pieza[data-ver="${CSS.escape(id)}"] img, .cosa[data-pid="${CSS.escape(id)}"] .nicho img`).forEach((im) => candidatos.push(im));
    return candidatos.find(aLaVista) || null;
  }
  const conTransicion = () => !EU.reducido && typeof document.startViewTransition === "function";
  function abrirFicha(id, desde) {
    const p = POR_ID.get(id);
    if (!p) return;
    const yaAbierta = !$("#hoja-cosa").hidden;
    const img = yaAbierta ? null : origenDe(id, desde);
    const libres = p.tallas.filter((t) => !p.agotadas.has(t));
    const hacer = () => {
      ficha = { id, talla: libres.length === 1 ? libres[0] : "", origen: img };
      pintarFicha();
      if (!yaAbierta) abrir($("#hoja-cosa"), $("#velo-cosa"));
    };
    if (!img || !conTransicion()) { $("#hoja-cosa").classList.remove("sin-entrada"); hacer(); subirCalidad(); return; }
    $("#hoja-cosa").classList.add("sin-entrada");
    img.style.viewTransitionName = "pieza";
    let vt;
    try {
      vt = document.startViewTransition(async () => {
        img.style.viewTransitionName = "";
        hacer();
        const d = $("#fotos img");
        if (d) {
          d.style.viewTransitionName = "pieza";
          await Promise.race([d.decode ? d.decode().catch(() => {}) : null, new Promise((r) => setTimeout(r, 180))]);
        }
      });
    } catch (_) { img.style.viewTransitionName = ""; if ($("#hoja-cosa").hidden) hacer(); subirCalidad(); return; }
    vt.finished.catch(() => {}).then(() => { const d = $("#fotos img"); if (d) d.style.viewTransitionName = ""; subirCalidad(); });
  }
  // Al cerrar, la pieza vuelve a su sitio en la pared (si se ve y está en la primera foto)
  function cerrarFicha(desdeAtras) {
    const hoja = $("#hoja-cosa");
    if (hoja.hidden) return;
    const id = ficha && ficha.id;
    const destino = id ? [ficha.origen].concat(origenDe(id, null)).find(aLaVista) : null;
    const d = $("#fotos img");
    if (!destino || !d || !conTransicion() || fotoActual() !== 0) { cerrar(hoja, $("#velo-cosa"), desdeAtras); return; }
    d.style.viewTransitionName = "pieza";
    try {
      const vt = document.startViewTransition(() => {
        d.style.viewTransitionName = "";
        cerrar(hoja, $("#velo-cosa"), desdeAtras);
        destino.style.viewTransitionName = "pieza";
      });
      vt.finished.catch(() => {}).then(() => { destino.style.viewTransitionName = ""; });
    } catch (_) { d.style.viewTransitionName = ""; cerrar(hoja, $("#velo-cosa"), desdeAtras); }
  }

  /* ───────── Medidor del delivery gratis ───────── */
  const CAMION = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 3h14v11H1zM15 7h5l4 4v3h-9z"/><circle cx="6" cy="16" r="2.5" fill="var(--nicho)"/><circle cx="19" cy="16" r="2.5" fill="var(--nicho)"/></svg>';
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
    $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u + ", " + usd(total()) : ""));
    pintarMedidor($("#medidor-barra"), estadoGratis());
    $("#barra").hidden = !u && $("#medidor-barra").hidden;
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }
  function pintarLineas() {
    $("#lineas").innerHTML = lineas().map((l) => {
      const f = l.p.fotos[0], nombre = conTalla(l.p.nombre, l.talla);
      return `<div class="linea"><div class="mini-img">${f ? `<img src="${esc(chica(f))}" alt="" loading="lazy">` : SIN_FOTO}</div>
      <div><h4>${esc(l.p.nombre)}</h4><span class="sub num">${l.talla ? esc(tr("Talla " + l.talla)) + ", " : ""}${esc(usd(l.p.precio))}</span></div>
      <div class="der"><b class="num">${esc(usd(l.p.precio * l.cant))}</b><div class="paso mini"><button type="button" data-linea-menos="${esc(l.k)}" aria-label="${esc(tr("Uno menos") + ": " + nombre)}">−</button><span class="num">${l.cant}</span><button type="button" data-linea-mas="${esc(l.k)}" aria-label="${esc(tr("Uno más") + ": " + nombre)}">+</button></div></div></div>`;
    }).join("");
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
    else if (!$("#hoja-cosa").hidden) cerrarFicha(true);
  });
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

  const vendedores = EU.vendedores || null; // core/vendedores.js: solo si el dueño los prendió
  if (vendedores) vendedores.montar($("#cliente").closest(".campo"));
  function falta() {
    if (!cuenta()) return ["Agrega al menos una pieza.", null];
    if (!limpiar($("#cliente").value, 60)) return ["Escribe tu nombre para el pedido.", $("#cliente")];
    if (vendedores) { const fv = vendedores.falta(); if (fv) return fv; }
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
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
    ].concat(vendedores ? vendedores.lineas() : [], ["*Entrega:* " + (t ? t.nombre : "")], esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map((l) => "- " + l.cant + "x " + conTalla(l.p.nombre, l.talla) + " - " + usd(l.cant * l.p.precio)),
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
    const usos = lineas().map((l) => ({ clave: claveStock(l.id, l.talla), cantidad: l.cant, nombre: conTalla(l.p.nombre, l.talla) }));
    if (!EU.stock.revisar(usos)) { e.preventDefault(); return; }
    const cod = codigo(), url = EU.wa(mensaje(cod)), t = TIPOS.find((x) => x.id === tipo);
    e.currentTarget.href = url;
    EU.registrarPedido({
      items: lineas().map((l) => ({ nombre: conTalla(l.p.nombre, l.talla), cantidad: l.cant, precio: l.p.precio, clave: claveStock(l.id, l.talla) })),
      total: total(), tipo: t && t.nombre, pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: conTalla(l.p.nombre, l.talla), cantidad: l.cant })), total: total(), datos: { lineas: lineas().map((l) => ({ id: l.id, talla: l.talla, cant: l.cant })), tipo } },
    });
    setTimeout(() => mostrarListo(cod, url), 0);
  }
  function mostrarListo(cod, url) {
    $("#pedido-lleno").hidden = true;
    const caja = $("#pedido-listo");
    caja.hidden = false;
    caja.innerHTML = `<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.")}</p>
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${WA_ICONO}${tr("Abrir WhatsApp otra vez")}</a>
      <button class="seguir" type="button" id="otra-compra">${tr("Empezar otro pedido")}</button></div>`;
    $("#otra-compra").addEventListener("click", () => {
      const ids = [...new Set([...carrito.values()].map((l) => l.id))];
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
    const el = e.target.closest("[data-mas],[data-menos],[data-linea-mas],[data-linea-menos],[data-ver],[data-cat],[data-ir-cat],[data-talla],[data-gal],[data-foto],[data-cerrar],[data-cerrar-cosa],[data-abrir-pedido],#agregar,#ver-pedido,#velo,#velo-cosa");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-cosa" || el.hasAttribute("data-cerrar-cosa")) { cerrarFicha(); return; }
    if (el.id === "ver-pedido") { abrirPedido(); return; }
    if (el.hasAttribute("data-abrir-pedido")) { cerrar($("#hoja-cosa"), $("#velo-cosa")); abrirPedido(); return; }
    if (el.id === "agregar") { agregarDesdeFicha(); return; }
    if (el.dataset.talla != null) { if (!el.disabled) elegirTalla(el.dataset.talla, false); return; }
    if (el.dataset.ver) { abrirFicha(el.dataset.ver, el); return; }
    if (el.dataset.gal) { irFoto(Number(el.dataset.gal)); return; }
    if (el.dataset.foto != null) { verFoto(Number(el.dataset.foto)); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, "", 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, "", -1); return; }
    if (el.dataset.lineaMas || el.dataset.lineaMenos) {
      const l = carrito.get(el.dataset.lineaMas || el.dataset.lineaMenos);
      if (l) cambiar(l.id, l.talla, el.dataset.lineaMas ? 1 : -1);
      return;
    }
    if (el.dataset.irCat != null) { elegirCat(el.dataset.irCat, true); return; }
    if (el.dataset.cat != null) elegirCat(el.dataset.cat, false);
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

  // Un enlace con el código de la pieza (…/#g1) la abre de una vez
  function desdeEnlace() {
    let id = "";
    try { id = decodeURIComponent((location.hash || "").slice(1)); } catch (_) { id = ""; }
    if (id && POR_ID.has(id) && $("#hoja-cosa").hidden) abrirFicha(id, null);
  }
  addEventListener("hashchange", desdeEnlace);

  /* ───────── Información y arranque ───────── */
  $("#info").innerHTML = EU.htmlInfo({ titulo: "Visítanos", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  pintarPared();
  pintarChips();
  pintarCatalogo();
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
    pintarCatalogo();
    actualizar();
    abrirPedido();
    return cuantos;
  });
  desdeEnlace();

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Ver todo el catálogo": ["See the whole catalog", "Ver todo o catálogo", "Vedi tutto il catalogo"], "Ver todo": ["See all", "Ver tudo", "Vedi tutto"],
      "Todo el catálogo": ["The whole catalog", "Todo o catálogo", "Tutto il catalogo"], "Todo": ["All", "Tudo", "Tutto"],
      "Pronto pondremos aquí lo que tenemos.": ["We'll put what we have here soon.", "Em breve colocaremos aqui o que temos.", "Presto metteremo qui quello che abbiamo."],
      "disponible": ["available", "disponível", "disponibile"], "disponibles": ["available", "disponíveis", "disponibili"],
      "Agotado": ["Sold out", "Esgotado", "Esaurito"], "agotada": ["sold out", "esgotado", "esaurita"], "Nuevo": ["New", "Novo", "Nuovo"],
      "Ver de cerca": ["See up close", "Ver de perto", "Guarda da vicino"], "Elegir talla": ["Choose size", "Escolher tamanho", "Scegli la taglia"],
      "Elige tu talla": ["Choose your size", "Escolha seu tamanho", "Scegli la tua taglia"], "Talla": ["Size", "Tamanho", "Taglia"],
      "Agregar al pedido": ["Add to order", "Adicionar ao pedido", "Aggiungi all'ordine"], "Agregar": ["Add", "Adicionar", "Aggiungi"],
      "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"], "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Elige tu talla para agregarla al pedido.": ["Choose your size to add it to your order.", "Escolha seu tamanho para adicioná-lo ao pedido.", "Scegli la taglia per aggiungerlo all'ordine."],
      "Las tallas tachadas están agotadas.": ["Crossed-out sizes are sold out.", "Os tamanhos riscados estão esgotados.", "Le taglie barrate sono esaurite."],
      "Se agotó. Pregúntanos cuándo vuelve.": ["Sold out. Ask us when it's back.", "Esgotou. Pergunte quando volta.", "Esaurito. Chiedici quando torna."],
      "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"], "Preguntar cuándo vuelve": ["Ask when it's back", "Perguntar quando volta", "Chiedi quando torna"],
      "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Fotos": ["Photos", "Fotos", "Foto"], "Foto": ["Photo", "Foto", "Foto"],
      "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"], "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"], "Categoría": ["Category", "Categoria", "Categoria"],
      "Buscar": ["Search", "Buscar", "Cerca"], "¿Qué estás buscando?": ["What are you looking for?", "O que você procura?", "Cosa stai cercando?"], "Borrar": ["Clear", "Apagar", "Cancella"],
      "Categorías": ["Categories", "Categorias", "Categorie"],
      "¿No encuentras tu talla o modelo?": ["Can't find your size or style?", "Não encontra seu tamanho ou modelo?", "Non trovi la tua taglia o il modello?"],
      "Escríbenos qué buscas y te decimos si lo tenemos, con fotos, tallas y precio.": ["Tell us what you're looking for and we'll let you know if we have it, with photos, sizes and price.", "Diga o que procura e respondemos se temos, com fotos, tamanhos e preço.", "Scrivici cosa cerchi e ti diciamo se ce l'abbiamo, con foto, taglie e prezzo."],
      "Ej: Gorra negra sin logo, o un zapato talla 45": ["E.g. A plain black cap, or a size 45 shoe", "Ex.: Boné preto sem logo, ou um tênis tamanho 45", "Es.: Cappellino nero senza logo, o una scarpa numero 45"],
      "Escribe qué estás buscando.": ["Write what you're looking for.", "Escreva o que procura.", "Scrivi cosa stai cercando."], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "Pregúntanos abajo y te decimos si lo tenemos.": ["Ask us below and we'll tell you if we have it.", "Pergunte abaixo e dizemos se temos.", "Chiedici sotto e ti diciamo se ce l'abbiamo."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"],
      "Cerrar": ["Close", "Fechar", "Chiudi"], "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en el local": ["I'll buy at the shop", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: Ana Rodríguez": ["E.g. Jane Smith", "Ex.: Ana Silva", "Es.: Anna Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: la gorra es para regalo": ["E.g. the cap is a gift", "Ex.: o boné é para presente", "Es.: il cappellino è un regalo"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir mirando": ["Keep browsing", "Continuar olhando", "Continua a guardare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"],
      "Toca una pieza de la pared o del catálogo y agrégala.": ["Tap an item on the wall or in the catalog and add it.", "Toque uma peça da parede ou do catálogo e adicione.", "Tocca un articolo sulla parete o nel catalogo e aggiungilo."],
      "Subtotal": ["Subtotal", "Subtotal", "Subtotale"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Envío": ["Shipping", "Envio", "Spedizione"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"], "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos una pieza.": ["Add at least one item.", "Adicione pelo menos uma peça.", "Aggiungi almeno un articolo."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Gorras, zapatos y ropa urbana": ["Caps, sneakers and streetwear", "Bonés, tênis e roupa urbana", "Cappellini, scarpe e abbigliamento urbano"], "Envíos a todo el país": ["We ship nationwide", "Enviamos para todo o país", "Spedizioni in tutto il paese"],
      "Gorras, zapatos y ropa urbana. Toca una pieza para verla de cerca y elegir tu talla.": ["Caps, sneakers and streetwear. Tap an item to see it up close and choose your size.", "Bonés, tênis e roupa urbana. Toque numa peça para vê-la de perto e escolher seu tamanho.", "Cappellini, scarpe e abbigliamento urbano. Tocca un articolo per vederlo da vicino e scegliere la taglia."],
      "Gorras, zapatos deportivos y ropa urbana. Toca lo que te guste, elige tu talla y pide por WhatsApp.": ["Caps, sneakers and streetwear. Tap what you like, choose your size and order on WhatsApp.", "Bonés, tênis e roupa urbana. Toque no que gostar, escolha seu tamanho e peça pelo WhatsApp.", "Cappellini, sneaker e abbigliamento urbano. Tocca ciò che ti piace, scegli la taglia e ordina su WhatsApp."],
      "Gorras": ["Caps", "Bonés", "Cappellini"], "Zapatos": ["Shoes", "Calçados", "Scarpe"], "Ropa": ["Clothing", "Roupas", "Abbigliamento"], "Accesorios": ["Accessories", "Acessórios", "Accessori"],
    };
    const PAT = [
      [/^Te faltan (\$[\d.,]+|[\d.,]+ €) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (\$[\d.,]+|[\d.,]+ €)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|Ver de cerca|Elegir talla): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Ver todo en (.+)$/, (m) => [["See everything in ", "Ver tudo em ", "Vedi tutto in "][EU.idiomaCol] || "Ver todo en "] + EU.t(m[1])],
      [/^Resultados para “(.+)”$/, ["Results for “$1”", "Resultados para “$1”", "Risultati per “$1”"]],
      [/^No encontramos “(.+)”$/, ["We couldn't find “$1”", "Não encontramos “$1”", "Non abbiamo trovato “$1”"]],
      [/^Tallas (.+) a (.+)$/, ["Sizes $1 to $2", "Tamanhos $1 a $2", "Taglie da $1 a $2"]],
      [/^Talla (.+)$/, ["Size $1", "Tamanho $1", "Taglia $1"]],
      [/^Quedan (\d+) en talla (.+)$/, ["Only $1 left in size $2", "Restam $1 no tamanho $2", "Ne restano $1 nella taglia $2"]],
      [/^Queda 1 en talla (.+)$/, ["Only 1 left in size $1", "Resta 1 no tamanho $1", "Ne resta 1 nella taglia $1"]],
      [/^Tienes (\d+) en tu pedido$/, ["You have $1 in your order", "Você tem $1 no seu pedido", "Ne hai $1 nel tuo ordine"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
