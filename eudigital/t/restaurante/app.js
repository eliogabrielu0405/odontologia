/* Plantilla Restaurante: mesa de platos insignia, especiales, carta con buscador y pedido por WhatsApp. */
EU.alListo(function (sitio) {
  "use strict";
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {}, ofrecerRepetir() {} };
  const ofertas = EU.promos || {
    calcular: () => ({ monto: 0, texto: "" }), lineas: () => [],
    caja: () => Object.assign(document.createElement("div"), { hidden: true, actualizar() {} }),
  };
  const envio = EU.envio || null;
  const c = sitio.c;
  const $ = (id) => document.getElementById(id);
  const esc = EU.esc, usd = EU.usd;
  const tr = (x) => (EU.t ? EU.t(x) : x); // los textos de fábrica en el idioma de quien visita
  textosPropios(); // antes de pintar: los títulos se parten en dos (la última palabra en cursiva) y ya no se podrían traducir
  const LINEA = "----------------------------------------";
  const NOTA_MAX = 200;
  const guarda = (tipo) => ({
    get(k) { try { return window[tipo].getItem(k); } catch (_) { return null; } },
    set(k, v) { try { window[tipo].setItem(k, v); } catch (_) { /* sin almacenamiento */ } },
  });
  const ss = guarda("sessionStorage"), ls = guarda("localStorage");
  // «Pide lo que se te antoje.» → la última palabra en cursiva y de color
  const titulo = (t) => {
    const p = String(t || "").trim().split(/\s+/);
    if (p.length < 2) return esc(t || "");
    const ult = p.pop();
    return esc(p.join(" ")) + " <em>" + esc(ult) + "</em>";
  };
  const sinTildes = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  /* ---------- Carta y especiales desde los datos del negocio ---------- */
  const CATS = (c.catalogo.categorias || []).filter((k) => k && k.id && k.nombre);
  const limpio = (ruta) => (p) => Object.assign({}, p, { precio: Math.max(0, Number(p.precio) || 0), _ruta: ruta });
  const PRODS = (c.catalogo.productos || []).filter((p) => p && p.id && p.nombre && CATS.some((k) => k.id === p.cat)).map(limpio("catalogo.productos"));
  const E = c.especiales || {};
  const ESPS = E.ver === false ? [] : (E.lista || []).filter((p) => p && p.id && p.nombre).map(limpio("especiales.lista"));
  const TODO = PRODS.concat(ESPS);
  const buscarItem = (id) => TODO.find((p) => p.id === id);
  const sePuede = (p) => !!p && p.precio > 0 && !p.agotado;
  const claveStock = (id) => { const p = buscarItem(id); return EU.stock.clave(p ? p._ruta : "catalogo.productos", id); };
  const INSIGNIA = PRODS.filter((p) => p.insignia).slice(0, 8);
  const TIPOS = [
    { id: "aqui", nombre: "Comer aquí", icono: "i-cubiertos" },
    { id: "llevar", nombre: "Para llevar", icono: "i-bolsa" },
    { id: "delivery", nombre: "Delivery", icono: "i-moto" },
  ];
  const tiposOfrecidos = (c.pedidos.tipos || []).map((id) => TIPOS.find((t) => t.id === id)).filter(Boolean);
  if (!tiposOfrecidos.length) tiposOfrecidos.push(TIPOS[1]);

  /* ---------- Bolívares o dólares ----------
     Con tasa del BCV los precios salen en Bs con la referencia en $; un toque en la tasa los invierte.
     Sin tasa (o fuera de Venezuela) sale solo la moneda del país. */
  const hayTasa = () => EU.tasa() > 0;
  let moneda = ls.get("eu:moneda") === "usd" ? "usd" : "bs";
  const precio = (n) => {
    if (!(n > 0)) return { grande: "Precio por confirmar", chico: "", sin: true };
    if (!hayTasa()) return { grande: usd(n), chico: "" };
    return moneda === "bs" ? { grande: EU.bs(n), chico: "Ref " + usd(n) } : { grande: usd(n), chico: EU.bs(n) };
  };
  const precioHTML = (n) => { const p = precio(n); return `<p class="precio${p.sin ? " sin" : ""}"><b>${esc(p.grande)}</b>${p.chico ? `<small>${esc(p.chico)}</small>` : ""}</p>`; };

  /* ---------- Estado del pedido (sobrevive si la página se recarga) ---------- */
  const CLAVE = "eu:restaurante:" + (sitio.slug || "demo");
  const guardado = (() => { try { return JSON.parse(ss.get(CLAVE) || "null"); } catch (_) { return null; } })() || {};
  const qty = {};
  Object.entries(guardado.qty || {}).forEach(([id, n]) => { const k = EU.stock.tope(claveStock(id), Math.min(99, Math.floor(n))); if (sePuede(buscarItem(id)) && k > 0) qty[id] = k; });
  const hayDestacados = INSIGNIA.length > 0;
  let filtro = guardado.filtro && (guardado.filtro === "destacados" ? hayDestacados : CATS.some((k) => k.id === guardado.filtro)) ? guardado.filtro : hayDestacados ? "destacados" : "todo";
  let consulta = "";
  let tipo = tiposOfrecidos.some((t) => t.id === guardado.tipo) ? guardado.tipo : tiposOfrecidos[0].id;
  let pago = "";
  const guardar = () => ss.set(CLAVE, JSON.stringify({ qty, filtro, tipo }));
  const lineas = () => TODO.filter((p) => qty[p.id]).map((p) => Object.assign({}, p, { cant: qty[p.id] }));
  const cuenta = () => lineas().reduce((s, l) => s + l.cant, 0);
  const subtotal = () => lineas().reduce((s, l) => s + l.cant * l.precio, 0);
  const delivery = () => (tipo === "delivery" && cuenta() ? EU.costoDelivery() : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => subtotal() - descuento().monto + delivery();
  const cupon = ofertas.caja({ subtotal, alCambiar: () => renderPedido() });
  $("pago").before(cupon);

  /* ---------- Barra de arriba ---------- */
  const n = c.negocio;
  $("nombre").textContent = sitio.nombre;
  const logo = (EU.miniatura || EU.url)(n.logo);
  if (logo) {
    const im = new Image();
    im.alt = ""; im.decoding = "async"; im.src = logo;
    im.onerror = () => { $("logo").hidden = true; };
    $("logo").append(im); $("logo").hidden = false;
  }
  const dir = [n.direccion, n.ciudad].filter(Boolean).join(", ");
  const mapa = EU.url(n.mapa) || (dir ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(dir) : "");
  if (mapa) $("mapa").href = mapa;
  else { $("mapa").removeAttribute("target"); $("mapa").href = "#visita"; }

  function pintarTasa() {
    $("tasa").hidden = !hayTasa();
    if (!hayTasa()) return;
    $("tasaValor").textContent = EU.fmtBs.format(EU.tasa());
    $("tasa").querySelectorAll("[data-m]").forEach((s) => { if (s.dataset.m === moneda) s.setAttribute("data-activa", ""); else s.removeAttribute("data-activa"); });
    $("tasa").setAttribute("aria-label", moneda === "bs" ? "Precios en bolívares. Tocar para verlos en dólares" : "Precios en dólares. Tocar para verlos en bolívares");
  }

  const conSonido = !(c.carta && c.carta.sonido === false);
  let sonido = conSonido && ls.get("eu:sonido") !== "no";
  $("sonido").hidden = !conSonido;
  const pintarSonido = () => { $("sonido").setAttribute("aria-pressed", String(sonido)); $("sonido").setAttribute("aria-label", sonido ? "Apagar sonido" : "Prender sonido"); };
  pintarSonido();
  $("sonido").addEventListener("click", () => { sonido = !sonido; ls.set("eu:sonido", sonido ? "si" : "no"); pintarSonido(); if (sonido && EU.tic) EU.tic(); });

  /* ---------- Portada: la mesa con los platos insignia ---------- */
  const conMesa = !(c.portada && c.portada.mesa === false) && INSIGNIA.length > 0 && EU.mesa;
  let mesa = { refrescar() {} };
  if (conMesa) {
    const aro = String((c.portada && c.portada.aro) || "").trim() || [sitio.nombre, n.ciudad || n.eslogan].filter(Boolean).join(" · ");
    mesa = EU.mesa($("mesa"), {
      platos: INSIGNIA.map((p) => ({
        id: p.id, nombre: p.nombre, linea: p.linea || p.etiqueta || "",
        detalles: String(p.detalles || "").split(",").map((d) => d.trim()).filter(Boolean),
        foto: EU.url(p.fotoMesa) || EU.url(p.foto), ing: Array.isArray(p.ing) ? p.ing : [], disponible: sePuede(p),
      })),
      aro, titulo: (c.portada && c.portada.titulo) || "Platos insignia",
      precio: (p) => precio((buscarItem(p.id) || {}).precio),
      textoPedir: "Pedir plato", textoAgotado: "Agotado hoy",
      sonido: () => sonido,
      alPedir: (p) => { if (p) sumar(p.id, 1, true); },
    });
  } else {
    $("mesa").hidden = true;
    $("inicio").hidden = false;
    $("inicioKicker").textContent = n.eslogan || "";
    $("inicioKicker").hidden = !n.eslogan;
    $("inicioNombre").innerHTML = titulo(sitio.nombre);
    $("inicioTxt").textContent = n.descripcion || "";
  }

  // Mientras la mesa ocupa la pantalla, la barra del pedido no tapa el botón «Pedir plato» (el carrito de arriba sigue a mano)
  let mesaEnPantalla = false;
  if (conMesa && "IntersectionObserver" in window) {
    new IntersectionObserver((es) => { mesaEnPantalla = es[0].isIntersecting; renderPedido(); }, { rootMargin: "0px 0px -35% 0px" }).observe($("mesa"));
  }

  /* ---------- Especiales de la casa ---------- */
  const iconoMas = `<svg class="ic"><use href="#i-mas"/></svg>`;
  const iconoMenos = `<svg class="ic"><use href="#i-menos"/></svg>`;
  const cantidadHTML = (id, k, nombre) => `<div class="cant"><button type="button" data-menos="${esc(id)}" aria-label="Quitar uno de ${esc(nombre)}">${iconoMenos}</button><b>${k}</b><button type="button" data-mas="${esc(id)}" aria-label="Agregar otro ${esc(nombre)}">${iconoMas}</button></div>`;
  function accionHTML(p) {
    const k = qty[p.id] || 0;
    if (k > 0) return cantidadHTML(p.id, k, p.nombre);
    const txt = p.agotado ? "Agotado" : p.precio > 0 ? `${iconoMas}Agregar` : "Pronto";
    return `<button class="agregar" type="button" data-mas="${esc(p.id)}"${sePuede(p) ? "" : " disabled"} aria-label="${esc(p.agotado ? p.nombre + ": agotado" : "Agregar " + p.nombre)}">${txt}</button>`;
  }
  const quedan = (p) => (!p.agotado && EU.stock.etiqueta(claveStock(p.id)) ? `<span class="eu-quedan">${esc(EU.stock.etiqueta(claveStock(p.id)))}</span>` : "");

  function renderEspeciales() {
    $("especiales").hidden = !ESPS.length;
    if (!ESPS.length) return;
    $("esp-t").innerHTML = titulo(tr(E.titulo || "Especiales de la casa"));
    $("espTxt").textContent = E.texto || "";
    $("espTxt").hidden = !E.texto;
    $("espPista").innerHTML = ESPS.map((p, i) => {
      const foto = EU.url(p.foto);
      return `<article class="esp${p.agotado ? " agotado" : ""}" data-eu-producto>
        <div class="esp-top">${p.etiqueta ? `<span class="pastilla">${esc(p.etiqueta)}</span>` : "<span></span>"}<span>${String(i + 1).padStart(2, "0")}</span></div>
        <div class="esp-foto">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}</div>
        <h3 class="nom">${titulo(p.nombre)}</h3>
        ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}${quedan(p)}
        <div class="esp-pie">${precioHTML(p.precio)}<div data-acc="${esc(p.id)}">${accionHTML(p)}</div></div>
      </article>`;
    }).join("");
    $("especiales").querySelector(".flechas").hidden = ESPS.length < 4;
  }
  $("especiales").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pasar]");
    if (!b) return;
    const pista = $("espPista");
    pista.scrollBy({ left: Number(b.dataset.pasar) * pista.clientWidth * 0.9, behavior: EU.reducido ? "auto" : "smooth" });
  });

  /* ---------- Carta: filtros, buscador y lista ---------- */
  const CK = c.carta || {};
  $("cartaKicker").textContent = CK.kicker || "Nuestra carta";
  $("carta-t").innerHTML = titulo(tr(CK.titulo || "Nuestra carta"));
  $("cartaTxt").textContent = CK.texto || "";
  $("cartaTxt").hidden = !CK.texto;
  const nombreCat = (id) => ((CATS.find((k) => k.id === id) || {}).nombre || "");
  const texto = PRODS.map((p) => sinTildes([p.nombre, p.desc, p.etiqueta, nombreCat(p.cat), p.detalles].join(" ")));

  function renderFiltros() {
    const op = [];
    if (hayDestacados) op.push({ id: "destacados", nombre: "★ Destacados", n: INSIGNIA.length });
    CATS.forEach((k) => { const cuantos = PRODS.filter((p) => p.cat === k.id).length; if (cuantos) op.push({ id: k.id, nombre: k.nombre, n: cuantos }); });
    if (!hayDestacados) op.unshift({ id: "todo", nombre: "Todo", n: PRODS.length });
    $("filtros").innerHTML = op.map((o) => `<button class="filtro" type="button" data-filtro="${esc(o.id)}" aria-pressed="${!consulta && o.id === filtro}">${esc(o.nombre)} <small>${o.n}</small></button>`).join("");
  }
  function visibles() {
    const q = sinTildes(consulta.trim());
    if (q) return PRODS.filter((p, i) => q.split(/\s+/).every((w) => texto[i].includes(w)));
    if (filtro === "destacados") return INSIGNIA;
    if (filtro === "todo") return PRODS;
    return PRODS.filter((p) => p.cat === filtro);
  }
  function renderLista() {
    const items = visibles();
    const q = consulta.trim();
    $("resultado").textContent = q ? (items.length ? `${items.length} ${items.length === 1 ? "plato" : "platos"} con «${q}»` : "") : "";
    $("resultado").hidden = !q;
    if (!items.length) {
      $("lista").innerHTML = `<li class="vacio">${q ? `No encontramos «${esc(q)}». Prueba con otro plato o ingrediente.` : "Pronto publicaremos la carta."}</li>`;
      return;
    }
    $("lista").innerHTML = items.map((p) => {
      const foto = (EU.miniatura || EU.url)(p.foto);
      return `<li class="plato${p.agotado ? " agotado" : ""}" data-eu-producto>
        <div class="ft" aria-hidden="true">${esc((p.nombre || "?").charAt(0))}${foto ? `<img src="${esc(foto)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ""}</div>
        <div>
          <h3>${esc(p.nombre)}${p.etiqueta ? `<span class="pastilla">${esc(p.etiqueta)}</span>` : ""}</h3>
          ${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}${quedan(p)}
          <div class="plato-pie">${precioHTML(p.precio)}<div data-acc="${esc(p.id)}">${accionHTML(p)}</div></div>
        </div>
      </li>`;
    }).join("");
    // Las fotos de abajo de la carta pintan con el resto de la página; no hay que calcularlas antes
  }
  let tBusca;
  $("buscar").addEventListener("input", () => {
    consulta = $("buscar").value.slice(0, 60);
    $("limpiar").hidden = !consulta;
    clearTimeout(tBusca);
    tBusca = setTimeout(() => { renderFiltros(); renderLista(); }, 90);
  });
  $("buscar").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("buscar").blur(); } });
  $("limpiar").addEventListener("click", () => { $("buscar").value = ""; consulta = ""; $("limpiar").hidden = true; renderFiltros(); renderLista(); $("buscar").focus(); });

  /* ---------- Visita y pie ---------- */
  $("info").innerHTML = EU.htmlInfo({ titulo: "Visítanos" });
  $("pieNombre").innerHTML = titulo(sitio.nombre);
  $("pieTxt").textContent = [dir, "© " + new Date().getFullYear()].filter(Boolean).join(" · ");

  /* ---------- Pedido ---------- */
  $("tipos").innerHTML = tiposOfrecidos.map((t) =>
    `<button class="tipo" type="button" data-tipo="${t.id}" aria-pressed="${t.id === tipo}"><svg class="ic"><use href="#${t.icono}"/></svg>${t.nombre}</button>`).join("");
  $("tipos").style.gridTemplateColumns = `repeat(${tiposOfrecidos.length},minmax(0,1fr))`;
  $("tipos").closest("fieldset").hidden = tiposOfrecidos.length < 2;
  $("notaDelivery").textContent = envio ? envio.nota() : EU.costoDelivery() ? `El delivery cuesta ${usd(EU.costoDelivery())}.` : (c.pedidos.notaDelivery || "");
  if (envio) $("campoDir").append(envio.caja({ alCambiar: () => renderPedido() }));
  const est = EU.estado();
  if (!est.abierto) { $("cerrado").textContent = est.texto + ". Puedes enviar tu pedido y te respondemos apenas abramos."; $("cerrado").hidden = false; }

  function falta() {
    if (!cuenta()) return "";
    if (!$("cliente").value.trim()) return "Escribe tu nombre para confirmar.";
    if (tipo === "delivery" && !$("direccion").value.trim()) return "Escribe la dirección del delivery.";
    if (EU.pagos.disponibles(tipo).length && !pago) return "Elige cómo vas a pagar.";
    return "";
  }
  function renderPago() {
    if (!EU.pagos.disponibles(tipo).some((m) => m.id === pago)) pago = "";
    $("pago").innerHTML = EU.pagos.html(tipo, pago, "pago");
    $("pagoDetalle").innerHTML = pago ? EU.pagos.detalle(pago, total()) : "";
  }
  function renderEstadoEnvio() {
    const f = falta();
    $("enviar").disabled = !cuenta() || !!f;
    $("falta").textContent = f; $("falta").hidden = !f;
  }
  function renderPedido() {
    const ls2 = lineas();
    const linea = (nombre, monto) => { const p = precio(monto); return `<div class="txt"><b>${esc(nombre)}</b><span>${esc(p.grande)}${p.chico ? " · " + esc(p.chico) : ""}</span></div>`; };
    $("cuenta").textContent = cuenta();
    $("lineas").innerHTML = ls2.length
      ? `<ul>${ls2.map((l) => `<li>${linea(l.nombre, l.cant * l.precio)}${cantidadHTML(l.id, l.cant, l.nombre)}<button class="borrar" type="button" data-borrar="${esc(l.id)}" aria-label="Quitar ${esc(l.nombre)} del pedido"><svg class="ic"><use href="#i-basura"/></svg></button></li>`).join("")}${delivery() ? `<li>${linea("Delivery", delivery())}</li>` : ""}${descuento().monto ? `<li class="descuento"><div class="txt"><b>${esc(descuento().texto)}</b><span>-${usd(descuento().monto)}</span></div></li>` : ""}</ul>`
      : `<p class="ped-vacio">Tu mesa está vacía. Elige algo de la carta.</p>`;
    const t = precio(total());
    $("total").textContent = total() > 0 ? t.grande : usd(0);
    $("totalOtro").textContent = total() > 0 ? t.chico : "";
    $("campoDir").hidden = tipo !== "delivery";
    document.querySelectorAll("[data-tipo]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo)));
    renderPago();
    renderEstadoEnvio();
    cupon.actualizar();
    const k = cuenta();
    $("bolsaN").textContent = k;
    $("bolsa").setAttribute("aria-label", `Ver pedido, ${k} ${k === 1 ? "plato" : "platos"}`);
    $("barraN").textContent = k; $("barraTotal").textContent = total() > 0 ? t.grande : "";
    $("barra").hidden = !k || $("lado").classList.contains("abierto") || mesaEnPantalla;
    guardar();
  }
  function actualizarItem(id) {
    const p = buscarItem(id);
    if (!p) return;
    document.querySelectorAll(`[data-acc="${CSS.escape(id)}"]`).forEach((caja) => { caja.innerHTML = accionHTML(p); });
  }
  let avisoT;
  function aviso(t) { const el = $("avisoFlota"); el.textContent = t; el.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => { el.hidden = true; }, 2000); }
  function sumar(id, d, conAviso) {
    const p = buscarItem(id);
    if (!p) return;
    if (d > 0 && !sePuede(p)) return;
    if (d > 0 && !EU.stock.alcanza(claveStock(id), (qty[id] || 0) + d, p.nombre)) return;
    const k = (qty[id] || 0) + d;
    if (k > 0) qty[id] = Math.min(99, k); else delete qty[id];
    if (d > 0) {
      if (sonido && EU.tic) EU.tic(660);
      const b = $("bolsa"); b.classList.remove("brinca"); void b.offsetWidth; b.classList.add("brinca");
      if (conAviso) aviso(`${p.nombre} en tu pedido`);
    }
    actualizarItem(id);
    renderPedido();
  }

  function mensaje() {
    const t = tiposOfrecidos.find((x) => x.id === tipo) || TIPOS[1];
    const nota = $("notas").value.replace(/\s+/g, " ").trim().slice(0, NOTA_MAX);
    return [
      `*¡Nuevo pedido en ${sitio.nombre}!* 🍽️`,
      LINEA,
      `*Cliente:* ${$("cliente").value.trim()}`,
      `*Tipo:* ${t.nombre}`,
      ...(tipo === "delivery" ? [`*Dirección:* ${$("direccion").value.trim()}`, ...(envio ? envio.lineas() : [])] : []),
      LINEA,
      "*Detalle del pedido:*",
      ...lineas().map((l) => `- ${l.cant}x ${l.nombre} - ${usd(l.cant * l.precio)}`),
      ...(delivery() ? [`- Delivery - ${usd(delivery())}`] : []),
      ...ofertas.lineas(subtotal()),
      LINEA,
      `*Total a pagar:* ${EU.conMoneda(total())}`,
      ...EU.pagos.lineas(pago, total()),
      ...(tipo === "delivery" && !EU.costoDelivery() ? ["_(más costo de delivery)_"] : []),
      LINEA,
      ...(nota ? [`📝 *Notas para la cocina:* ${nota}`, LINEA] : []),
      "¡Quedo a la espera de su confirmación!",
    ].join("\n");
  }

  let enfocado = null;
  function abrir() {
    enfocado = document.activeElement;
    $("lado").classList.add("abierto"); $("barra").hidden = true;
    document.documentElement.style.overflow = "hidden";
    $("cerrar").focus();
  }
  function cerrar() {
    $("lado").classList.remove("abierto");
    document.documentElement.style.overflow = "";
    renderPedido();
    if (enfocado && enfocado.focus) enfocado.focus({ preventScroll: true });
  }

  /* ---------- Cambiar de moneda: se repintan todos los precios ---------- */
  function repintarPrecios() { pintarTasa(); renderEspeciales(); renderLista(); renderPedido(); mesa.refrescar(); }
  $("tasa").addEventListener("click", () => { moneda = moneda === "bs" ? "usd" : "bs"; ls.set("eu:moneda", moneda); repintarPrecios(); });

  /* ---------- Eventos ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-filtro],[data-mas],[data-menos],[data-borrar],[data-tipo]");
    if (!b) return;
    if (b.dataset.filtro) {
      filtro = b.dataset.filtro;
      if (consulta) { consulta = ""; $("buscar").value = ""; $("limpiar").hidden = true; }
      renderFiltros(); renderLista(); guardar();
      return;
    }
    if (b.dataset.mas) { sumar(b.dataset.mas, 1); return; }
    if (b.dataset.menos) { sumar(b.dataset.menos, -1); return; }
    if (b.dataset.borrar) { delete qty[b.dataset.borrar]; actualizarItem(b.dataset.borrar); renderPedido(); return; }
    if (b.dataset.tipo) { tipo = b.dataset.tipo; renderPedido(); }
  });
  $("bolsa").addEventListener("click", abrir);
  $("barra").addEventListener("click", abrir);
  $("cerrar").addEventListener("click", cerrar);
  $("lado").addEventListener("click", (e) => { if (e.target === $("lado")) cerrar(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("lado").classList.contains("abierto")) cerrar(); });
  $("form").addEventListener("input", (e) => {
    if (e.target.id === "notas") $("contador").textContent = `${e.target.value.length}/${NOTA_MAX}`;
    renderEstadoEnvio();
  });
  $("form").addEventListener("change", (e) => { if (e.target.name === "pago") { pago = e.target.value; renderPago(); renderEstadoEnvio(); } });
  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = falta();
    if (!cuenta() || f) { renderEstadoEnvio(); return; }
    if (EU.enPanel) { aviso("En la vista previa no se envían pedidos."); return; }
    if (!EU.stock.revisar(lineas().map((l) => ({ clave: claveStock(l.id), cantidad: l.cant, nombre: l.nombre })))) return;
    const t = tiposOfrecidos.find((x) => x.id === tipo) || TIPOS[1];
    EU.registrarPedido({ items: lineas().map((l) => ({ nombre: l.nombre, cantidad: l.cant, precio: l.precio, clave: claveStock(l.id) })), total: total(), tipo: t && t.nombre, pago });
    memoria.recordar({
      nombre: $("cliente").value, direccion: $("direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: l.nombre, cantidad: l.cant })), total: total(), datos: { qty: Object.assign({}, qty), tipo } },
    });
    window.open(EU.wa(mensaje()), "_blank", "noopener");
  });

  /* ---------- Quien ya pidió aquí: sus datos y «Repetir pedido» ---------- */
  const yo = memoria.datos();
  if (!guardado.tipo && tiposOfrecidos.some((t) => t.id === yo.tipo)) tipo = yo.tipo;
  if (EU.pagos.disponibles(tipo).some((m) => m.id === yo.pago)) pago = yo.pago;

  pintarTasa();
  renderEspeciales();
  renderFiltros();
  renderLista();
  renderPedido();
  memoria.rellenar({ nombre: $("cliente"), direccion: $("direccion") });
  if (EU.sellos) EU.sellos.montar($("cliente")); // la casilla de la tarjeta de sellos, si el dueño la encendió
  if (!cuenta()) {
    memoria.ofrecerRepetir((datos) => {
      let k = 0;
      Object.entries((datos && datos.qty) || {}).forEach(([id, m]) => {
        const cuantos = EU.stock.tope(claveStock(id), Math.min(99, Math.floor(m)));
        if (sePuede(buscarItem(id)) && cuantos > 0) { qty[id] = cuantos; k++; }
      });
      if (!k) return 0;
      if (tiposOfrecidos.some((t) => t.id === datos.tipo)) tipo = datos.tipo;
      renderEspeciales(); renderLista(); renderPedido(); abrir();
      return k;
    });
  }
  // La tasa del BCV puede llegar un momento después de pintar la página
  let tasaVista = EU.tasa();
  const vigilar = setInterval(() => { if (EU.tasa() !== tasaVista) { tasaVista = EU.tasa(); repintarPrecios(); } }, 1500);
  setTimeout(() => clearInterval(vigilar), 15000);

  /* ---------- Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ---------- */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Ir al inicio": ["Go to top", "Ir ao início", "Torna all'inizio"], "Cambiar moneda de los precios": ["Change the price currency", "Mudar a moeda dos preços", "Cambia la valuta dei prezzi"],
      "Sonido": ["Sound", "Som", "Suono"], "Apagar sonido": ["Turn sound off", "Desligar o som", "Disattiva il suono"], "Prender sonido": ["Turn sound on", "Ligar o som", "Attiva il suono"],
      "Ver la carta": ["See the menu", "Ver o cardápio", "Vedi il menù"], "Especiales de la casa": ["House specials", "Especiais da casa", "Specialità della casa"],
      "Anterior": ["Previous", "Anterior", "Precedente"], "Siguiente": ["Next", "Próximo", "Successivo"],
      "Nuestra carta": ["Our menu", "Nosso cardápio", "Il nostro menù"], "Busca un plato o ingrediente": ["Search for a dish or ingredient", "Busque um prato ou ingrediente", "Cerca un piatto o un ingrediente"],
      "Buscar en la carta": ["Search the menu", "Buscar no cardápio", "Cerca nel menù"], "Borrar búsqueda": ["Clear search", "Limpar busca", "Cancella la ricerca"],
      "Categorías de la carta": ["Menu categories", "Categorias do cardápio", "Categorie del menù"], "★ Destacados": ["★ Featured", "★ Destaques", "★ In evidenza"],
      "Pronto": ["Soon", "Em breve", "Presto"], "Pronto publicaremos la carta.": ["We'll publish our menu soon.", "Em breve publicaremos o cardápio.", "Presto pubblicheremo il menù."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"],
      // «Te guardamos <em>la mesa.</em>» y «Tu <em>pedido</em>»: cada pedazo por separado
      "Te guardamos": ["We'll save you", "Guardamos", "Ti teniamo"], "la mesa.": ["a table.", "sua mesa.", "il tavolo."],
      "Tu": ["Your", "Seu", "Il tuo"], "pedido": ["order", "pedido", "ordine"],
      "Cómo lo quieres": ["How you want it", "Como você quer", "Come lo vuoi"], "Total": ["Total", "Total", "Totale"],
      "Ej: término medio, sin cebolla, salsas aparte": ["E.g. medium, no onion, sauces on the side", "Ex.: ao ponto, sem cebola, molhos à parte", "Es.: media cottura, senza cipolla, salse a parte"],
      "Tu mesa está vacía. Elige algo de la carta.": ["Your table is empty. Pick something from the menu.", "Sua mesa está vazia. Escolha algo do cardápio.", "Il tuo tavolo è vuoto. Scegli qualcosa dal menù."],
      "Precios en bolívares. Tocar para verlos en dólares": ["Prices in bolívares. Tap to see them in dollars", "Preços em bolívares. Toque para vê-los em dólares", "Prezzi in bolívares. Tocca per vederli in dollari"],
      "Precios en dólares. Tocar para verlos en bolívares": ["Prices in dollars. Tap to see them in bolívares", "Preços em dólares. Toque para vê-los em bolívares", "Prezzi in dollari. Tocca per vederli in bolívares"],
      // Lo que trae la plantilla de fábrica (si el dueño lo cambia, sale como lo escribió)
      "Hechos para compartir.": ["Made for sharing.", "Feitos para compartilhar.", "Fatti per condividere."],
      "Combos y promociones de la semana, para la mesa o para la casa. Con un toque se suman a tu pedido.": ["This week's combos and deals, for the table or for home. One tap adds them to your order.", "Combos e promoções da semana, para a mesa ou para casa. Com um toque entram no seu pedido.", "Combo e promozioni della settimana, al tavolo o a casa. Con un tocco si aggiungono al tuo ordine."],
      "Pide lo que se te antoje.": ["Order whatever you crave.", "Peça o que der vontade.", "Ordina quello che ti va."],
      "De la brasa a la mesa: hamburguesas, pizzas de horno de piedra, arroces y pastas. Busca por plato o por ingrediente.": ["From the grill to your table: burgers, stone-oven pizzas, rice dishes and pasta. Search by dish or by ingredient.", "Da brasa para a mesa: hambúrgueres, pizzas de forno a lenha, arrozes e massas. Busque por prato ou por ingrediente.", "Dalla brace alla tavola: hamburger, pizze al forno a pietra, risi e paste. Cerca per piatto o per ingrediente."],
      "Para compartir": ["For sharing", "Para compartilhar", "Da condividere"], "Solo martes": ["Tuesdays only", "Só às terças", "Solo il martedì"], "Mediodía": ["Lunchtime", "Meio-dia", "Mezzogiorno"],
    };
    const PAT = [
      [/^(\d+) platos? con «(.+)»$/, (m) => m[1] + " " + (m[1] === "1" ? ["dish", "prato", "piatto"] : ["dishes", "pratos", "piatti"])[EU.idiomaCol] + [" matching «", " com «", " con «"][EU.idiomaCol] + m[2] + "»"],
      [/^No encontramos «(.+)»\. Prueba con otro plato o ingrediente\.$/, ["We couldn't find «$1». Try another dish or ingredient.", "Não encontramos «$1». Tente outro prato ou ingrediente.", "Non abbiamo trovato «$1». Prova con un altro piatto o ingrediente."]],
      [/^Ver pedido, (\d+) platos?$/, (m) => ["View order, ", "Ver pedido, ", "Vedi ordine, "][EU.idiomaCol] + m[1] + " " + (m[1] === "1" ? ["dish", "prato", "piatto"] : ["dishes", "pratos", "piatti"])[EU.idiomaCol]],
      [/^(.+): agotado$/, ["$1: sold out", "$1: esgotado", "$1: esaurito"]],
      [/^(.+) en tu pedido$/, ["$1 added to your order", "$1 no seu pedido", "$1 nel tuo ordine"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
