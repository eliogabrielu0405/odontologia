/* Plantilla Tecnología y celulares: la tienda azul noche con acciones amarillas. Arriba la franja con el
   horario, el delivery, la dirección y la tasa; luego el banner de la promoción (recibimos tu usado), los
   cuadros de las marcas que ruedan (el cliente toca la suya y el catálogo se queda con lo que le sirve) y la
   repisa «Lo más buscado» con las categorías al lado. Cada producto con su precio en $ y en Bs; los teléfonos
   se eligen por capacidad y color (el dibujo toma el color). La orden de servicio técnico, la cotización del
   usado y el pedido salen por WhatsApp. */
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
  const hexValido = (h) => (/^#[0-9a-f]{6}$/i.test(String(h || "").trim()) ? String(h).trim() : "");
  const LINEA = "----------------------------------------";
  const CHEQUE = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.4 5.6 10.4 11.5 3.8"/></svg>';
  const ESCUDO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.6 13.4 3.6v4.1c0 3.2-2.3 5.6-5.4 6.7-3.1-1.1-5.4-3.5-5.4-6.7V3.6z"/><path d="M5.6 8.1 7.3 9.8l3.2-3.4" stroke-linecap="round"/></svg>';
  const CARRITO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 3.5h2.6l2.4 11.2h10.7l2.2-8H6.3"/><circle cx="9.5" cy="19.3" r="1.5"/><circle cx="17" cy="19.3" r="1.5"/></svg>';
  const FLECHA = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 10h12M11 5l5 5-5 5"/></svg>';
  const CUADRITOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>';

  /* Íconos de línea de las categorías (los botones de «Categorías») */
  const LLAVE = '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3.6 17.1a1.9 1.9 0 0 0 2.7 2.7l5.7-5.7a4 4 0 0 0 5.1-5.4l-2.5 2.5-2.4-.4-.4-2.4z"/>';
  const AUDIF = '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6.5" rx="1.6"/><rect x="17" y="14" width="4" height="6.5" rx="1.6"/>';
  const ICONOS = {
    tel: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    tablet: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M11 16.5h2"/>',
    forro: '<rect x="6.5" y="2.5" width="11" height="19" rx="3"/><rect x="8.6" y="4.6" width="3.8" height="5.4" rx="1.3"/>',
    vidrio: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M9.2 8.6 12.6 5.2M9.2 12.8l5.6-5.6"/>',
    camara: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9.5" cy="9.5" r="2"/><circle cx="14.5" cy="14.5" r="2"/>',
    cargador: '<path d="M9 2.5v4M15 2.5v4"/><rect x="6" y="6.5" width="12" height="11" rx="2.5"/><path d="M12 17.5v4"/>',
    cable: '<path d="M7 3v4M17 17v4"/><rect x="5" y="7" width="4" height="5" rx="1"/><rect x="15" y="12" width="4" height="5" rx="1"/><path d="M7 12c0 5 10 0 10 0"/>',
    bateria: '<rect x="3" y="7" width="16" height="10" rx="2.5"/><path d="M21 10.5v3M7 12h6"/>',
    carro: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2"/><path d="M3.8 10.5h6.3M13.9 10.5h6.3M12 14v6.5"/>',
    audifonos: AUDIF, diadema: AUDIF,
    corneta: '<rect x="3" y="6.5" width="18" height="11" rx="5.5"/><circle cx="9" cy="12" r="2.4"/><circle cx="15" cy="12" r="2.4"/>',
    reloj: '<rect x="6.5" y="6" width="11" height="12" rx="3"/><path d="M9 6V2.5h6V6M9 18v3.5h6V18M12 9.5V12l1.6 1"/>',
    memoria: '<path d="M8 2.5h7l3 3v16H8z"/><path d="M10.5 2.5v3.5M13 2.5v3.5"/>',
    pantalla: LLAVE, pila: LLAVE, pin: LLAVE, software: LLAVE, gota: LLAVE,
    otro: '<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9"/>',
  };
  const icono = (id) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[/^tel-/.test(id) ? "tel" : id] || ICONOS.otro}</svg>`;

  /* ───────── Dibujos (cuando no hay foto). Los teléfonos llevan el color elegido en --cuerpo ─────────
     Cada teléfono se dibuja de frente y de espalda (52 × 108), con las cámaras de su estilo. */
  const lente = (x, y, r) => `<circle class="lente" cx="${x}" cy="${y}" r="${r}"/><circle class="lente-in" cx="${x}" cy="${y}" r="${(r * 0.45).toFixed(1)}"/>`;
  const CAMARAS = {
    "tel-columna": lente(12, 14, 5) + lente(12, 27, 5) + lente(12, 40, 5) + '<circle class="flash" cx="23" cy="14" r="2"/>',
    "tel-cuadro": '<rect class="isla" x="5" y="5" width="25" height="25" rx="7"/>' + lente(12.5, 12.5, 4.6) + lente(22.5, 22.5, 4.6) + '<circle class="flash" cx="23" cy="12" r="1.8"/><circle class="cam" cx="12.5" cy="23" r="1.1"/>',
    "tel-redondo": '<circle class="isla" cx="26" cy="24" r="15"/>' + lente(20, 18, 4.4) + lente(32, 18, 4.4) + lente(20, 30, 4) + '<circle class="flash" cx="32" cy="30" r="2"/>',
  };
  const espalda = (estilo) => `<rect class="boton" x="-1.6" y="26" width="1.6" height="12" rx=".8"/><rect class="boton" x="-1.6" y="42" width="1.6" height="7" rx=".8"/><rect class="espalda" width="52" height="108" rx="9"/><path class="luz" d="M18 0h12L0 70V42z"/>${CAMARAS[estilo] || CAMARAS["tel-columna"]}`;
  const frente = () => `<rect class="boton" x="52" y="26" width="1.6" height="12" rx=".8"/><rect class="marco" width="52" height="108" rx="9"/><rect class="pant" x="2.6" y="2.6" width="46.8" height="102.8" rx="7"/><path class="ola" d="M2.6 62C18 50 32 74 49.4 58V98.4a7 7 0 0 1-7 7H9.6a7 7 0 0 1-7-7z"/><path class="ola2" d="M2.6 80C20 68 34 94 49.4 78V98.4a7 7 0 0 1-7 7H9.6a7 7 0 0 1-7-7z"/><rect class="hora" x="17" y="22" width="18" height="5" rx="2.5"/><rect class="hora2" x="20" y="30" width="12" height="2.4" rx="1.2"/><circle class="cam" cx="26" cy="7.5" r="1.8"/>`;
  const PAR_TEL = (estilo) => `<ellipse class="sombra" cx="70" cy="115" rx="50" ry="3.2"/><g transform="translate(22 10) scale(.96)">${frente()}</g><g transform="translate(64 3) scale(1.03)">${espalda(estilo)}</g>`;
  const DIB = {
    "tel-columna": () => PAR_TEL("tel-columna"),
    "tel-cuadro": () => PAR_TEL("tel-cuadro"),
    "tel-redondo": () => PAR_TEL("tel-redondo"),
    tablet: () => `<rect class="c" x="8" y="18" width="84" height="64" rx="8"/><rect class="v" x="14" y="24" width="72" height="52" rx="3"/><circle class="s" cx="50" cy="21" r="1.2"/>`,
    forro: () => `<rect class="c" x="26" y="8" width="48" height="84" rx="11"/><rect class="f" x="31" y="13" width="18" height="26" rx="6"/><path class="n" d="M74 30v12M74 48v6" stroke-width="3"/>`,
    vidrio: () => `<rect class="v" x="32" y="14" width="44" height="80" rx="9"/><rect class="v" x="24" y="6" width="44" height="80" rx="9"/><path class="n" d="M31 24 44 13M31 38 58 14"/><rect class="s" x="40" y="10" width="12" height="2.6" rx="1.3"/>`,
    camara: () => `<rect class="v" x="20" y="20" width="60" height="60" rx="16"/><circle class="k" cx="38" cy="38" r="9"/><circle class="k" cx="62" cy="38" r="9"/><circle class="k" cx="38" cy="62" r="9"/><circle class="s" cx="62" cy="62" r="3"/>`,
    cargador: () => `<rect class="s" x="38" y="10" width="5" height="18" rx="1.4"/><rect class="s" x="57" y="10" width="5" height="18" rx="1.4"/><rect class="c" x="25" y="26" width="50" height="56" rx="9"/><rect class="f" x="41" y="62" width="18" height="7" rx="3.5"/>`,
    cable: () => `<path class="g" d="M30 26C30 62 70 40 70 74"/><rect class="k" x="23" y="8" width="14" height="20" rx="3"/><rect class="s" x="27" y="2" width="6" height="7" rx="2"/><rect class="k" x="63" y="72" width="14" height="20" rx="3"/><rect class="s" x="67" y="91" width="6" height="7" rx="2"/>`,
    bateria: () => `<rect class="c" x="14" y="26" width="72" height="48" rx="10"/><circle class="t" cx="30" cy="62" r="3"/><circle class="t" cx="40" cy="62" r="3"/><circle class="t" cx="50" cy="62" r="3"/><circle class="f" cx="60" cy="62" r="3"/><rect class="f" x="70" y="40" width="10" height="5" rx="2.5"/><path class="n" d="M28 40h22"/>`,
    carro: () => `<path class="c" d="M40 10h20v14l7 10v44q0 8-8 8H41q-8 0-8-8V34l7-10z"/><rect class="f" x="42" y="44" width="16" height="6" rx="3"/><rect class="f" x="42" y="58" width="16" height="6" rx="3"/><path class="n" d="M36 86h28"/>`,
    audifonos: () => `<rect class="c" x="20" y="34" width="60" height="44" rx="21"/><path class="n" d="M21 52h58"/><circle class="t" cx="50" cy="64" r="2.6"/><path class="k" d="M36 34V20q0-6 6-6t6 6v14M52 34V20q0-6 6-6t6 6v14"/>`,
    diadema: () => `<path class="g" d="M24 56V44a26 26 0 0 1 52 0v12"/><rect class="c" x="14" y="50" width="20" height="34" rx="9"/><rect class="c" x="66" y="50" width="20" height="34" rx="9"/>`,
    corneta: () => `<rect class="c" x="16" y="30" width="68" height="44" rx="22"/><circle class="f" cx="38" cy="52" r="12"/><circle class="f" cx="62" cy="52" r="12"/><circle class="s" cx="38" cy="52" r="3"/><circle class="s" cx="62" cy="52" r="3"/>`,
    reloj: () => `<rect class="c" x="38" y="4" width="24" height="22" rx="4"/><rect class="c" x="38" y="74" width="24" height="22" rx="4"/><rect class="k" x="28" y="22" width="44" height="56" rx="12"/><rect class="v" x="33" y="27" width="34" height="46" rx="8"/><path class="n" d="M50 40v10l6 4"/><rect class="s" x="71.5" y="40" width="3" height="10" rx="1.4"/>`,
    memoria: () => `<path class="c" d="M30 14h30l10 10v62H30z"/><path class="t" d="M36 14v14M42 14v14M48 14v14M54 14v14"/><rect class="f" x="36" y="50" width="28" height="20" rx="3"/>`,
    pantalla: () => `<rect class="k" x="26" y="6" width="48" height="88" rx="9"/><rect class="v" x="30" y="12" width="40" height="76" rx="4"/><path class="n" d="M38 12l8 22-10 10 14 12-6 14 12 18M46 34l12-6M50 56l14 4"/>`,
    pila: () => `<rect class="k" x="28" y="16" width="44" height="74" rx="7"/><rect class="s" x="42" y="10" width="16" height="7" rx="2"/><path class="t" d="M54 30 40 56h12l-6 22 16-30H50z"/>`,
    pin: () => `<rect class="k" x="14" y="36" width="44" height="28" rx="6"/><rect class="f" x="24" y="45" width="24" height="10" rx="5"/><rect class="c" x="62" y="42" width="24" height="16" rx="4"/><path class="g" d="M86 50h10"/><path class="n" d="M58 50h4"/>`,
    software: () => `<rect class="k" x="26" y="6" width="48" height="88" rx="9"/><rect class="v" x="30" y="12" width="40" height="76" rx="4"/><path class="n" d="M60 44a11 11 0 1 1-4-8M57 30v7h-7" stroke-width="3"/>`,
    gota: () => `<rect class="k" x="20" y="20" width="40" height="72" rx="8"/><rect class="v" x="24" y="26" width="32" height="60" rx="3"/><path class="t" d="M72 8q12 16 12 24a12 12 0 0 1-24 0q0-8 12-24z"/>`,
    otro: () => `<path class="k" d="M16 34l14-12h56l-14 12z"/><rect class="k" x="16" y="34" width="56" height="52"/><path class="f" d="M72 34l14-12v52l-14 12z"/><path class="t" d="M38 34l14-12h10l-14 12z"/><rect class="t" x="38" y="34" width="10" height="20"/>`,
  };
  const esTel = (id) => /^tel-/.test(id);
  const svgDibujo = (id, hex) => {
    const d = DIB[id] ? id : "otro";
    return `<svg class="dib${esTel(d) ? " par" : " cuadrado"}" viewBox="${esTel(d) ? "0 0 140 120" : "0 0 100 100"}"${hex ? ` style="--cuerpo:${esc(hex)}"` : ""} aria-hidden="true" focusable="false">${DIB[d]()}</svg>`;
  };
  const fotoDe = (p) => (EU.miniatura || EU.url)(p.foto);
  const imagenHTML = (p, hex) => { const f = fotoDe(p); return f ? `<img src="${esc(f)}" alt="" loading="lazy">` : svgDibujo(p.dibujo, hex); };

  /* ───────── Marcas, secciones y productos ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const MARCAS = ((c.catalogo || {}).marcas || []).filter((m) => m && m.id && limpiar(m.nombre, 20)).map((m) => ({ id: String(m.id), nombre: limpiar(m.nombre, 20), logo: m.logo || "", color: hexValido(m.color) }));
  const POR_MARCA = new Map(MARCAS.map((m) => [m.id, m]));
  const CATS = ((c.catalogo || {}).categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 30)).map((k) => ({ id: String(k.id), nombre: limpiar(k.nombre, 30), dibujo: k.dibujo || "otro", nota: limpiar(k.nota, 120) }));
  const CAT = new Map(CATS.map((k) => [k.id, k]));
  const CONDICIONES = { nuevo: "Nuevo", comonuevo: "Como nuevo", usado: "Usado" };
  const PRODUCTOS = ((c.catalogo || {}).productos || []).filter((p) => p && p.id && limpiar(p.nombre, 60) && CAT.has(String(p.cat))).map((p) => {
    const vers = (Array.isArray(p.versiones) ? p.versiones : []).filter((x) => Array.isArray(x) && limpiar(x[0], 30))
      .map((x) => ({ nombre: limpiar(x[0], 30), precio: leerPrecio(x[1]) })).filter((x) => x.precio > 0);
    const precio = vers.length ? Math.min.apply(null, vers.map((x) => x.precio)) : leerPrecio(p.precio);
    const antes = vers.length <= 1 ? leerPrecio(p.antes) : 0;
    const colores = (Array.isArray(p.colores) ? p.colores : []).filter((x) => x && limpiar(x.nombre, 24)).slice(0, 8)
      .map((x, i) => ({ id: String(x.id || "c" + i), nombre: limpiar(x.nombre, 24), hex: hexValido(x.hex) || "#7A7F8A" }));
    const detalles = (Array.isArray(p.detalles) ? p.detalles : []).filter((x) => Array.isArray(x) && limpiar(x[0], 24) && limpiar(x[1], 40)).slice(0, 4).map((x) => [limpiar(x[0], 24), limpiar(x[1], 40)]);
    return { id: String(p.id), cat: String(p.cat), nombre: limpiar(p.nombre, 60), desc: limpiar(p.desc, 160),
      dibujo: p.dibujo || (CAT.get(String(p.cat)) || {}).dibujo || "otro", foto: p.foto || "", vers, precio, antes: antes > precio ? antes : 0,
      universal: !!p.universal, marcas: (Array.isArray(p.marcas) ? p.marcas : []).map(String).filter((id) => POR_MARCA.has(id)),
      condicion: CONDICIONES[p.condicion] ? p.condicion : "", estado: limpiar(p.estado, 40), garantia: limpiar(p.garantia, 24),
      colores, detalles, servicio: !!p.servicio, destacado: !!p.destacado, agotado: !!p.agotado || !(precio > 0) };
  });
  const POR_ID = new Map(PRODUCTOS.map((p) => [p.id, p]));
  const SERVICIOS = PRODUCTOS.filter((p) => p.servicio);
  const varias = (p) => p.vers.length > 1;
  const conHoja = (p) => varias(p) || p.colores.length > 1; // se elige en la hoja del equipo
  const versionUnica = (p) => (p.vers.length === 1 ? p.vers[0].nombre : "");
  const precioDe = (p, ver) => { const x = p.vers.find((y) => y.nombre === ver); return x ? x.precio : p.precio; };
  const claveStock = (id, ver) => EU.stock.clave("catalogo.productos", id, ver || "");
  const colorDe = (p, id) => p.colores.find((x) => x.id === id) || null;
  const nombreLinea = (p, ver, col) => p.nombre + [ver, (colorDe(p, col) || {}).nombre].filter(Boolean).map((x) => " " + x).join(",");
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en la tienda" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ───────── La marca del cliente (se recuerda en este teléfono) ───────── */
  const CLAVE_MARCA = "eu:tecnologia:marca:" + (sitio.slug || "demo");
  const ls = {
    leer(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (_) { /* sin almacenamiento */ } },
  };
  let marca = (function () { const g = ls.leer(CLAVE_MARCA); return g && POR_MARCA.has(String(g)) ? String(g) : ""; })();
  const marcaElegida = () => POR_MARCA.get(marca) || null;
  const leSirve = (p, m) => !m || p.universal || p.marcas.includes(m);
  const visiblesDe = (m) => PRODUCTOS.filter((p) => leSirve(p, m));
  const colorVisto = new Map(); // el color que el cliente tocó en cada tarjeta

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:tecnologia:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const carrito = new Map(); // "id|versión|color" → { id, ver, col, cant }
  const k = (id, ver, col) => id + "|" + (ver || "") + "|" + (col || "");
  const yo = memoria.datos() || {};
  const guardado = ss.leer(CLAVE) || {};
  const enStock = (id, ver) => [...carrito.values()].filter((l) => l.id === id && (l.ver || "") === (ver || "")).reduce((s, l) => s + l.cant, 0);
  function meterLinea(l) {
    const p = l && POR_ID.get(String(l.id));
    if (!p || p.agotado || p.servicio) return false;
    const ver = varias(p) ? (p.vers.some((x) => x.nombre === l.ver) ? l.ver : "") : versionUnica(p);
    if (varias(p) && !ver) return false;
    const col = p.colores.length ? (colorDe(p, l.col) ? l.col : p.colores[0].id) : "";
    const cant = EU.stock.tope(claveStock(p.id, ver), Math.min(99, Math.floor(Number(l.cant) || 0)) + enStock(p.id, ver)) - enStock(p.id, ver);
    if (cant > 0) { carrito.set(k(p.id, ver, col), { id: p.id, ver, col, cant }); return true; }
    return false;
  }
  (Array.isArray(guardado.lineas) ? guardado.lineas : []).forEach(meterLinea);
  let tipo = TIPOS.some((t) => t.id === guardado.tipo) ? guardado.tipo : TIPOS.some((t) => t.id === yo.tipo) ? yo.tipo : (TIPOS[0] || {}).id || "llevar";
  let pago = guardado.pago || yo.pago || "";
  const guardar = () => ss.poner(CLAVE, { lineas: [...carrito.values()], tipo, pago });

  const lineas = () => [...carrito.values()].map((l) => Object.assign({ p: POR_ID.get(l.id) }, l)).filter((l) => l.p);
  const cuenta = () => lineas().reduce((s, l) => s + l.cant, 0);
  const subtotal = () => redondear(lineas().reduce((s, l) => s + l.cant * precioDe(l.p, l.ver), 0));
  const enCarrito = (id) => lineas().filter((l) => l.id === id).reduce((s, l) => s + l.cant, 0);
  const esDelivery = () => tipo === "delivery";
  const delivery = () => (esDelivery() && cuenta() ? EU.costoDelivery(subtotal()) : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => redondear(subtotal() - descuento().monto + delivery());

  function cambiar(id, ver, col, delta, callado) {
    const p = POR_ID.get(id);
    if (!p || p.agotado || p.servicio) return false;
    const llave = k(id, ver, col), antes = carrito.has(llave) ? carrito.get(llave).cant : 0;
    const n = Math.max(0, Math.min(99, antes + delta));
    // Los colores de una misma capacidad comparten el stock
    if (delta > 0 && !EU.stock.alcanza(claveStock(id, ver), enStock(id, ver) - antes + n, p.nombre + (ver ? " " + ver : ""))) return false;
    if (n > 0) carrito.set(llave, { id, ver, col, cant: n }); else carrito.delete(llave);
    guardar();
    if (!callado && delta > 0 && !antes && $("#hoja").hidden && $("#hoja-tam").hidden) toast(tr("Agregado al pedido"));
    if (delta > 0) EU.mascotaBrinca();
    actualizar(id);
    return true;
  }

  const bsTexto = (n) => (EU.tasa() > 0 ? EU.bs(n) : "");

  /* ───────── El letrero ───────── */
  const n = c.negocio;
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const logo = (EU.miniatura || EU.url)(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  else $("#logo").textContent = sitio.nombre.replace(/^(celulares|tecnolog[ií]a|accesorios|tienda|servicio t[eé]cnico)\s+(y\s+\S+\s+)?/i, "").trim().charAt(0).toUpperCase() || "T";
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  const tasaLarga = () => (EU.tasa() > 0 ? "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar" : "");
  function textoDelivery() {
    if (!OFRECE_DELIVERY) return TIPOS.some((t) => t.id === "llevar") ? "Pasa a buscarlo a la tienda." : "";
    if (GRATIS > 0) return "Delivery gratis desde " + EU.dineroCorto(GRATIS);
    if (envio && envio.porDistancia()) return "Delivery según la distancia";
    const fijo = Math.max(0, Number(c.pedidos.delivery) || 0);
    return fijo > 0 ? "Delivery " + usd(fijo) : "Delivery a domicilio";
  }
  function horarioHoy() {
    const H = n.horario || {}, d = EU.ahora().dia, v = H[d] || H[String(d)];
    return Array.isArray(v) && v[0] && v[1] ? "Horario de hoy: " + EU.hora(v[0]) + " a " + EU.hora(v[1]) : "Hoy no abrimos";
  }

  /* La franja de arriba: abierto o cerrado, el delivery, la dirección, la tasa y el idioma */
  function pintarEstado() {
    const e = EU.estado(), texto = tr(e.texto);
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado span").textContent = texto;
    const f = $("#franja-datos .f-estado");
    if (f) { f.textContent = texto; f.classList.toggle("cerrado", !e.abierto); }
  }
  function pintarFranja() {
    const items = [["f-estado", ""], ["f-envio", tr(textoDelivery())], ["f-dir", dir]].filter((x) => x[0] === "f-estado" || x[1]);
    $("#franja-datos").replaceChildren(...items.map((x) => Object.assign(document.createElement("li"), { className: x[0], textContent: x[1] })));
    if (EU.tasa() > 0) {
      $("#tasa-t").textContent = innerWidth < 760 ? "$1 = Bs " + EU.fmtBs.format(EU.tasa()) : tr(tasaLarga());
      $("#tasa").title = tr(tasaLarga());
      $("#tasa").hidden = false;
    }
    // La barra de idiomas de la plataforma pasa a la franja, con el código del idioma (ES, EN, PT, IT)
    const idi = document.querySelector("[data-eu-avisos] .eu-tira-idioma");
    if (idi) {
      idi.querySelectorAll("button[lang]").forEach((b) => { b.title = b.textContent; b.setAttribute("aria-label", b.textContent); b.textContent = b.lang.slice(0, 2).toUpperCase(); });
      $("#franja-der").append(idi);
      const caja = document.querySelector("[data-eu-avisos] .eu-tiras");
      if (caja && !caja.children.length) caja.remove();
    }
  }

  /* La cabecera: las partes de la tienda (computadora) y el botón del pedido */
  function pintarNav() {
    const tel = CATS.find((k) => esTel(k.dibujo)), acc = CATS.find((k) => !esTel(k.dibujo) && k.id !== "servicio" && !PRODUCTOS.every((p) => p.cat !== k.id || p.servicio));
    const links = [["#portada", tr("Inicio"), ""]];
    if (tel) links.push(["#seccion-" + tel.id, tel.nombre, tel.id]);
    if (acc) links.push(["#seccion-" + acc.id, tr("Accesorios"), acc.id]);
    if ((c.servicio || {}).activo !== false) links.push(["#orden", tr("Servicio técnico"), ""]);
    links.push(["#info-zona", tr("Dónde estamos"), ""]);
    $("#nav").innerHTML = links.map((l) => `<a href="${esc(l[0])}"${l[2] ? ` data-cat="${esc(l[2])}"` : ""}>${esc(l[1])}</a>`).join("");
  }
  const medirCabeza = () => document.documentElement.style.setProperty("--alto-cab", $("#portada").offsetHeight + "px");

  /* El banner de la promoción: el texto del dueño y los teléfonos de la tienda dibujados en sus colores */
  const promo = Object.assign({ activo: true, titulo: "", texto: "", boton: "", destino: "cambio", foto: "" }, c.promo || {});
  const croma = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return Math.max.apply(null, v) - Math.min.apply(null, v); };
  function colorVivo(p) {
    const lista = p.colores.map((x) => x.hex).filter(Boolean);
    return lista.sort((a, b) => croma(b) - croma(a))[0] || "#2B2E33";
  }
  function filaTelefonos() {
    const tels = PRODUCTOS.filter((p) => esTel(p.dibujo) && !p.agotado && !p.foto).sort((a, b) => (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0));
    const RESPALDO = [["tel-columna", "#25324F"], ["tel-cuadro", "#C9B26B"], ["tel-redondo", "#2E4E6E"], ["tel-columna", "#7FA88B"]];
    const usados = new Set();
    const elegir = (i) => {
      const p = tels.find((x) => !usados.has(x.id) && !usados.has("c:" + colorVivo(x))) || tels[i % (tels.length || 1)];
      if (!p) return RESPALDO[i];
      usados.add(p.id); usados.add("c:" + colorVivo(p));
      return [p.dibujo, colorVivo(p)];
    };
    // [estilo, color, x, altura, de frente]
    const lugares = [[46, 186, false], [152, 212, true], [272, 236, false], [402, 198, true]];
    const piso = 292;
    return `<svg class="dib" viewBox="0 0 540 300" aria-hidden="true" focusable="false"><ellipse class="sombra" cx="276" cy="${piso + 2}" rx="250" ry="7"/>${lugares.map((l, i) => {
      const t = elegir(i), s = l[1] / 108, y = piso - l[1];
      return `<g style="--cuerpo:${esc(t[1])}" transform="translate(${l[0]} ${y.toFixed(1)}) scale(${s.toFixed(3)})">${l[2] ? frente() : espalda(t[0])}</g>`;
    }).join("")}</svg>`;
  }
  function pintarPromo() {
    const t = limpiar(promo.titulo, 70);
    $("#promo-zona").hidden = promo.activo === false || !t;
    if ($("#promo-zona").hidden) return;
    $("#promo-t").textContent = t;
    const p = limpiar(promo.texto, 160);
    $("#promo-p").textContent = p; $("#promo-p").hidden = !p;
    $("#promo-btn-t").textContent = limpiar(promo.boton, 30) || tr("Cotizar mi teléfono");
    $("#promo-btn").href = promo.destino === "catalogo" ? "#tienda-zona" : "#orden";
    const foto = (EU.miniatura || EU.url)(promo.foto);
    $("#promo-fig").innerHTML = foto ? `<img src="${esc(foto)}" alt="">` : filaTelefonos();
  }

  /* ───────── Las marcas que ruedan (como los platos destacados) ───────── */
  const vista = $("#vista-marcas"), riel = $("#marcas");
  const RODAR = (c.menu || {}).rodar !== false;
  const cuantos = (m) => visiblesDe(m).filter((p) => !p.agotado).length;
  const textoCuantos = (x) => x + " " + tr(x === 1 ? "producto" : "productos");
  // El cuadro de la marca: su logo (si el dueño lo sube) o la inicial sobre el color de la marca
  const PALETA = ["#3C5A99", "#2F6F5E", "#8A3B5A", "#7A5A1F", "#3E4A5C", "#5A3E8A"];
  const tintaSobre = (hex) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.36 ? "#121826" : "#FFFFFF"; };
  function cuadroMarca(m, i) {
    if (!m.id) return `<span class="mono" aria-hidden="true">${CUADRITOS}</span>`;
    const logoM = m.logo ? (EU.miniatura || EU.url)(m.logo) : "";
    if (logoM) return `<span class="mono" aria-hidden="true"><img src="${esc(logoM)}" alt="" loading="lazy"></span>`;
    const fondo = m.color || PALETA[i % PALETA.length];
    const letra = /^i[A-Z]/.test(m.nombre) ? "i" : m.nombre.charAt(0).toUpperCase();
    return `<span class="mono" style="--m:${esc(fondo)};--m-t:${tintaSobre(fondo)}" aria-hidden="true">${esc(letra)}</span>`;
  }
  function placa(m, copia, i) {
    return `<button class="placa${m.id ? "" : " todas"}" type="button" data-marca="${esc(m.id)}" aria-pressed="${marca === m.id}"${copia ? ' tabindex="-1" aria-hidden="true"' : ""}>${cuadroMarca(m, i)}<span class="placa-t"><b>${esc(m.id ? m.nombre : tr("Todas"))}</b><small>${esc(textoCuantos(cuantos(m.id)))}</small></span></button>`;
  }
  const LISTA_PLACAS = () => [{ id: "", nombre: "Todas" }].concat(MARCAS);
  function pintarMarcas() {
    const lista = LISTA_PLACAS();
    riel.innerHTML = lista.map((m, i) => placa(m, false, i)).join("") + (RODAR && !EU.reducido ? `<span class="copia" aria-hidden="true">${lista.map((m, i) => placa(m, true, i)).join("")}</span>` : "");
    medir();
  }
  function refrescarPlacas() { riel.querySelectorAll(".placa").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.marca === marca))); }
  $("#marcas-zona").hidden = !MARCAS.length;

  // Ruedan con una animación de CSS (suave, sin trabar); al tocarlas se quedan quietas y se pueden deslizar
  let anchoSet = 0, rodando = false, enPantalla = true, reanudarT = 0, quieto = false;
  function medir() {
    const copia = riel.querySelector(".copia .placa"), primera = riel.querySelector(".placa");
    anchoSet = copia && primera ? copia.offsetLeft - primera.offsetLeft : 0;
    riel.style.setProperty("--ancho-set", anchoSet + "px");
    riel.style.setProperty("--dur", Math.max(14, anchoSet / 34).toFixed(1) + "s");
  }
  const sobra = () => anchoSet > vista.clientWidth - 40; // si todas caben, no ruedan
  const puedeRodar = () => RODAR && !EU.reducido && !marca && !quieto && anchoSet > 0 && sobra();
  function desplazamiento() {
    const m = getComputedStyle(riel).transform;
    if (!m || m === "none") return 0;
    const v = m.match(/matrix(3d)?\(([^)]+)\)/);
    if (!v) return 0;
    const nums = v[2].split(",").map(Number);
    return -(v[1] ? nums[12] : nums[4]) || 0;
  }
  function parar(hasta) {
    clearTimeout(reanudarT);
    if (rodando) {
      const x = desplazamiento();
      vista.classList.remove("rodando", "pausa");
      rodando = false;
      vista.scrollLeft = anchoSet > 0 ? x % anchoSet : x;
    }
    if (hasta !== "siempre" && RODAR && !marca) reanudarT = setTimeout(rodar, 7000);
  }
  function rodar() {
    if (!puedeRodar() || rodando) return;
    const x = anchoSet > 0 ? vista.scrollLeft % anchoSet : 0, dur = parseFloat(riel.style.getPropertyValue("--dur")) || 30;
    riel.style.setProperty("--retraso", (-(x / anchoSet) * dur).toFixed(2) + "s");
    vista.scrollLeft = 0;
    vista.classList.add("rodando");
    vista.classList.toggle("pausa", !enPantalla || document.hidden);
    rodando = true;
  }
  ["pointerdown", "wheel", "touchstart"].forEach((ev) => vista.addEventListener(ev, () => parar(), { passive: true }));
  vista.addEventListener("focusin", () => parar());
  vista.addEventListener("mouseenter", () => { if (rodando) vista.classList.add("pausa"); });
  vista.addEventListener("mouseleave", () => { if (rodando && enPantalla) vista.classList.remove("pausa"); });
  document.addEventListener("visibilitychange", () => { if (rodando) vista.classList.toggle("pausa", document.hidden || !enPantalla); });
  if ("IntersectionObserver" in window) new IntersectionObserver((ents) => { enPantalla = ents[0].isIntersecting; if (rodando) vista.classList.toggle("pausa", !enPantalla); }).observe(vista);
  addEventListener("resize", () => { const r = rodando; if (r) parar("siempre"); medir(); if (r || (!quieto && !marca)) rodar(); });
  function moverRiel(dir) {
    parar();
    const paso = (riel.querySelector(".placa") || { offsetWidth: 152 }).offsetWidth + 12;
    vista.scrollBy({ left: dir * paso * 2, behavior: EU.reducido ? "auto" : "smooth" });
  }
  $("#rueda-ant").addEventListener("click", () => moverRiel(-1));
  $("#rueda-sig").addEventListener("click", () => moverRiel(1));
  function mostrarPlaca() {
    const b = riel.querySelector(`.placa[data-marca="${CSS.escape(marca)}"]:not([tabindex])`);
    if (b) vista.scrollTo({ left: Math.max(0, b.offsetLeft - riel.offsetLeft), behavior: EU.reducido ? "auto" : "smooth" });
  }

  function pintarElegida() {
    const m = marcaElegida(), el = $("#elegida");
    el.hidden = !m;
    if (!m) { el.innerHTML = ""; return; }
    const x = cuantos(m.id);
    el.innerHTML = `<span>${esc(tr("Lo que le sirve a tu"))} <b>${esc(m.nombre)}</b>: ${esc(textoCuantos(x))}</span><button type="button" data-marca="">${tr("Ver todas las marcas")}</button>`;
  }
  function elegirMarca(id, desdeToque) {
    marca = POR_MARCA.has(id) ? id : "";
    ls.poner(CLAVE_MARCA, marca);
    refrescarPlacas();
    pintarElegida();
    if (marca) { parar("siempre"); quieto = true; mostrarPlaca(); } else { quieto = false; if (desdeToque) reanudarT = setTimeout(rodar, 4000); }
    abrirBuscador(false);
    pintarTienda(desdeToque);
    pintarOrden();
    if (desdeToque) {
      const ancla = $("#elegida").hidden ? $("#indice") : $("#elegida");
      const r = ancla.getBoundingClientRect();
      if (r.top > innerHeight * 0.62) ancla.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
    }
  }

  /* ───────── La repisa: secciones y tarjetas de producto ───────── */
  function precioHTML(p) {
    if (p.agotado) return `<p class="p-agot">${tr("Agotado")}</p>`;
    const desde = varias(p) || p.servicio;
    const bs = bsTexto(p.precio);
    return `<p class="p-precio"><b>${desde ? `<small>${tr("desde")}</small>` : ""}${esc(usd(p.precio))}</b>${p.antes ? `<s>${esc(usd(p.antes))}</s>` : ""}${bs ? `<span class="bs">${esc(bs)}</span>` : ""}</p>`;
  }
  function sirveHTML(p) {
    const m = marcaElegida();
    if (!m || esTel(p.dibujo) || p.servicio) return "";
    if (p.universal) return `<span class="etq sirve">${CHEQUE}${esc(tr("Sirve para todas"))}</span>`;
    if (p.marcas.includes(m.id)) return `<span class="etq sirve">${CHEQUE}${esc(tr("Para tu") + " " + m.nombre)}</span>`;
    return "";
  }
  const pedirTxt = () => CARRITO + `<span>${tr("Pedir")}</span>`;
  function controlHTML(p) {
    if (p.servicio) return `<button class="pedir suave" type="button" data-cotizar="${esc(p.id)}">${tr("Cotizar")}</button>`;
    if (p.agotado) return `<button class="pedir" type="button" disabled>${tr("Agotado")}</button>`;
    if (conHoja(p)) {
      const cant = enCarrito(p.id);
      return cant ? `<button class="pedir suave" type="button" data-elegir="${esc(p.id)}">${esc(tr("En tu pedido") + ": " + cant)}</button>`
        : `<button class="pedir" type="button" data-elegir="${esc(p.id)}" aria-label="${esc(tr("Pedir") + ": " + p.nombre)}">${pedirTxt()}</button>`;
    }
    const ver = versionUnica(p), col = p.colores.length ? p.colores[0].id : "", cant = (carrito.get(k(p.id, ver, col)) || {}).cant || 0;
    const att = `data-ver="${esc(ver)}" data-col="${esc(col)}"`;
    if (!cant) return `<button class="pedir" type="button" data-mas="${esc(p.id)}" ${att} aria-label="${esc(tr("Pedir") + ": " + p.nombre)}">${pedirTxt()}</button>`;
    return `<div class="paso"><button type="button" data-menos="${esc(p.id)}" ${att} aria-label="${esc(tr("Uno menos") + ": " + p.nombre)}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" ${att} aria-label="${esc(tr("Uno más") + ": " + p.nombre)}">+</button></div>`;
  }
  function puntosHTML(p) {
    if (p.colores.length < 2) return "";
    const vis = colorVisto.get(p.id) || p.colores[0].id;
    return `<div class="puntos" role="group" aria-label="${esc(tr("Colores de") + " " + p.nombre)}">${p.colores.map((x) => `<button class="punto" type="button" data-punto="${esc(p.id)}" data-col="${esc(x.id)}" aria-pressed="${x.id === vis}" aria-label="${esc(tr("Color") + ": " + x.nombre)}" title="${esc(x.nombre)}"><i style="--muestra:${esc(x.hex)}"></i></button>`).join("")}</div>`;
  }
  function tarjeta(p, i) {
    const quedan = !p.agotado && !p.servicio && !varias(p) ? EU.stock.etiqueta(claveStock(p.id, versionUnica(p))) : "";
    const vis = colorDe(p, colorVisto.get(p.id)) || p.colores[0];
    const sellos = [p.condicion ? `<span class="sello${p.condicion === "nuevo" ? " nuevo" : ""}">${tr(CONDICIONES[p.condicion])}</span>` : "", p.antes ? `<span class="sello oferta">${tr("Oferta")}</span>` : ""].join("");
    const meta = [p.vers.map((x) => x.nombre).join(" / "), p.estado || (p.desc && !esTel(p.dibujo) ? p.desc : "")].filter(Boolean);
    const pie = [p.garantia ? `<span class="etq">${ESCUDO}${esc(tr("Garantía") + " " + p.garantia)}</span>` : "", sirveHTML(p), quedan ? `<span class="eu-quedan">${esc(quedan)}</span>` : ""].join("");
    return `<li><article class="prod${p.agotado ? " agotado" : ""}" data-pid="${esc(p.id)}" data-eu-producto style="--i:${Math.min(i, 9)}">
      <div class="p-img" data-img="${esc(p.id)}">${imagenHTML(p, vis && vis.hex)}${sellos ? `<div class="sellos">${sellos}</div>` : ""}</div>
      <div class="p-cuerpo">
        <h3>${esc(p.nombre)}</h3>
        ${meta.map((x) => `<p class="p-meta">${esc(x)}</p>`).join("")}
        ${precioHTML(p)}${puntosHTML(p)}
        ${pie ? `<div class="p-pie">${pie}</div>` : ""}
        <div class="p-acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div>
      </div>
    </article></li>`;
  }
  const pared = (lista) => `<ul class="repisa">${lista.map(tarjeta).join("")}</ul>`;
  let CON_PRODUCTOS = [];
  function pintarTienda(recolgar) {
    const m = marcaElegida(), lista = visiblesDe(marca);
    CON_PRODUCTOS = CATS.filter((cat) => lista.some((p) => p.cat === cat.id));
    $("#chips").innerHTML = CON_PRODUCTOS.map((cat, i) => `<button class="chip" type="button" data-cat="${esc(cat.id)}" aria-pressed="${i === 0}">${icono(cat.dibujo)}<span>${esc(cat.nombre)}</span></button>`).join("");
    const destacados = !m ? PRODUCTOS.filter((p) => p.destacado && !p.agotado).slice(0, 8) : [];
    const titulo = limpiar((c.menu || {}).tituloOfertas, 30) || tr("Lo más buscado");
    const total = lista.filter((p) => !p.agotado).length;
    const secciones = $("#secciones");
    secciones.innerHTML = (destacados.length ? `<section class="bloque" id="destacados" aria-labelledby="t-destacados"><div class="bloque-h"><h2 id="t-destacados">${esc(titulo)}</h2>${CON_PRODUCTOS.length ? `<button class="ver-todos" type="button" data-cat="${esc(CON_PRODUCTOS[0].id)}">${esc(tr("Ver todos") + " (" + total + ")")}${FLECHA}</button>` : ""}</div>${pared(destacados)}</section>` : "")
      + (CON_PRODUCTOS.map((cat) => {
        const items = lista.filter((p) => p.cat === cat.id);
        return `<section class="bloque" id="seccion-${esc(cat.id)}" aria-labelledby="t-${esc(cat.id)}">
          <div class="bloque-h"><h2 id="t-${esc(cat.id)}">${esc(cat.nombre)}</h2>${cat.nota ? `<p>${esc(cat.nota)}</p>` : ""}<span class="cuantos">${esc(textoCuantos(items.length))}</span></div>
          ${pared(items)}</section>`;
      }).join("") || `<p class="vacio"><b>${m ? esc(tr("Todavía no tenemos productos para") + " " + m.nombre) : tr("Pronto publicaremos nuestros productos.")}</b>${tr("Escríbenos abajo y te decimos si lo conseguimos.")}</p>`);
    if (recolgar && !EU.reducido) { secciones.classList.remove("recolocar"); void secciones.offsetWidth; secciones.classList.add("recolocar"); setTimeout(() => secciones.classList.remove("recolocar"), 1500); }
    observarSecciones();
  }
  function refrescarControles(id) {
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => { el.innerHTML = controlHTML(POR_ID.get(id)); });
  }
  // Tocar un color pinta el dibujo del teléfono en esa tarjeta
  function verColor(id, col) {
    const p = POR_ID.get(id), x = p && colorDe(p, col);
    if (!x) return;
    colorVisto.set(id, col);
    document.querySelectorAll(`[data-punto="${CSS.escape(id)}"]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.col === col)));
    document.querySelectorAll(`[data-img="${CSS.escape(id)}"] svg`).forEach((s) => s.style.setProperty("--cuerpo", x.hex));
  }

  /* ───────── Buscador: nombre, capacidad, color o marca ───────── */
  // Siempre a la vista en la cabecera; al escribir, el banner y las marcas se apartan y salen los resultados
  const conBuscador = (c.menu || {}).buscador !== false && PRODUCTOS.length > 0;
  $("#buscador").hidden = !conBuscador;
  function abrirBuscador(si) {
    if (si) { $("#buscar").focus(); return; }
    if (!$("#buscar").value) return;
    $("#buscar").value = "";
    filtrar("");
  }
  function filtrar(texto) {
    const q = normalizar(texto).trim();
    const antes = document.body.classList.contains("buscando");
    $("#resultados").hidden = !q;
    $("#secciones").hidden = !!q;
    $("#buscar-cerrar").hidden = !q;
    document.body.classList.toggle("buscando", !!q);
    if (!!q !== antes) requestAnimationFrame(() => { const r = $("#tienda-zona").getBoundingClientRect(); if (q && r.top < 0) $("#tienda-zona").scrollIntoView({ block: "start" }); });
    if (!q) return;
    const palabras = q.split(/\s+/);
    const lista = PRODUCTOS.filter((p) => {
      const t = normalizar([p.nombre, p.desc, p.estado, (CAT.get(p.cat) || {}).nombre, p.vers.map((x) => x.nombre).join(" "), p.colores.map((x) => x.nombre).join(" "),
        p.universal ? "" : p.marcas.map((id) => POR_MARCA.get(id).nombre).join(" "), p.condicion ? CONDICIONES[p.condicion] : ""].join(" "));
      return palabras.every((w) => t.includes(w) || t.replace(/[^a-z0-9 ]/g, "").includes(w.replace(/[^a-z0-9]/g, "")));
    });
    const titulo = limpiar(texto, 40);
    $("#resultados").innerHTML = `<section class="bloque"><div class="bloque-h"><h2 class="cabecera">${esc("Resultados para “" + titulo + "”")}</h2><span class="cuantos">${esc(textoCuantos(lista.length))}</span></div>`
      + (lista.length ? pared(lista) : `<p class="vacio"><b>${esc("No encontramos “" + titulo + "”")}</b>${tr("Escríbenos abajo y te decimos si lo tenemos.")}</p>`) + "</section>";
    if (!lista.length) { motivo("busco"); $("#o-texto").value = limpiar(texto, 200); }
  }
  let buscarT;
  $("#abrir-buscar").addEventListener("click", () => abrirBuscador(true));
  $("#buscar-cerrar").addEventListener("click", () => abrirBuscador(false));
  $("#buscar").addEventListener("input", (e) => { clearTimeout(buscarT); buscarT = setTimeout(() => filtrar(e.target.value), 120); });
  $("#buscar").addEventListener("keydown", (e) => { if (e.key === "Escape") abrirBuscador(false); if (e.key === "Enter") e.target.blur(); });
  $("#buscador").addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(buscarT); filtrar($("#buscar").value); });

  /* ───────── Orden de servicio técnico (o «busco algo que no veo») por WhatsApp ───────── */
  const serv = c.servicio || {};
  const CON_SERVICIO = serv.activo !== false;
  const FALLA_OTRA = "Otra falla";
  function pintarOrden() {
    $("#o-marca").innerHTML = `<option value="">${tr("Elige la marca")}</option>` + MARCAS.map((m) => `<option value="${esc(m.id)}"${m.id === marca ? " selected" : ""}>${esc(m.nombre)}</option>`).join("") + `<option value="__otra">${tr("Otra marca")}</option>`;
  }
  const fallas = SERVICIOS.map((p) => ({ id: p.id, nombre: p.nombre })).concat([{ id: "__otra", nombre: FALLA_OTRA }]);
  $("#fallas").innerHTML = fallas.map((f, i) => `<input type="checkbox" name="falla" id="falla-${i}" value="${esc(f.id)}"><label for="falla-${i}">${esc(f.id === "__otra" ? tr(FALLA_OTRA) : f.nombre)}</label>`).join("");
  if (limpiar(serv.nota, 80)) $("#orden-nota").textContent = limpiar(serv.nota, 80);
  // Reparar, dar el usado como parte de pago o preguntar por algo que no está: el dueño apaga los dos primeros
  const CON_CAMBIO = serv.cambio !== false;
  const MOTIVOS = ["reparar", "cambio", "busco"].filter((x) => x === "busco" || (x === "reparar" ? CON_SERVICIO : CON_CAMBIO));
  ["reparar", "cambio", "busco"].forEach((x) => { const no = !MOTIVOS.includes(x); $("#m-" + x).hidden = no; $(`label[for="m-${x}"]`).hidden = no; });
  function motivo(m) {
    if (!MOTIVOS.includes(m)) m = MOTIVOS[0];
    const busco = m === "busco", cambio = m === "cambio";
    ["reparar", "cambio", "busco"].forEach((x) => { $("#m-" + x).checked = x === m; });
    $("#fallas-caja").hidden = m !== "reparar";
    $("#o-texto-l").textContent = busco ? tr("¿Qué buscas?") : cambio ? tr("¿Cómo está tu teléfono? (opcional)") : tr("Cuéntanos más (opcional)");
    $("#o-texto").placeholder = busco ? tr("Ej: forro para Galaxy A25 o un iPhone 12 usado") : cambio ? tr("Ej: sin rayas, batería al 85 %, con su caja") : tr("Ej: se cayó y la pantalla quedó negra");
    $("#o-enviar-t").textContent = busco ? tr("Preguntar por WhatsApp") : cambio ? tr("Cotizar mi usado por WhatsApp") : tr("Cotizar por WhatsApp");
    $("#o-error").hidden = true;
  }
  if (MOTIVOS.length < 2) {
    $("#motivos").hidden = true;
    $("#orden-t").textContent = tr("¿No ves lo que buscas?");
    $("#orden-nota").textContent = tr("Escríbenos y te decimos si lo tenemos, con precio.");
  } else if (!CON_SERVICIO) {
    $("#orden-t").textContent = tr("Cotiza tu usado");
    $("#orden-nota").textContent = tr("Te decimos cuánto vale tu teléfono y cuánto te falta para el nuevo.");
  }
  motivo(MOTIVOS[0]);
  $("#motivos").addEventListener("change", (e) => { if (e.target.name === "motivo") motivo(e.target.value); });
  function equipoOrden() {
    const v = $("#o-marca").value, m = POR_MARCA.get(v), modelo = limpiar($("#o-modelo").value, 40);
    return [m ? m.nombre : "", modelo].filter(Boolean).join(" ");
  }
  function mensajeOrden() {
    const eq = equipoOrden(), texto = limpiar($("#o-texto").value, 200);
    if ($("#m-busco").checked) return ["*Hola, " + sitio.nombre + "* 👋", "Estoy buscando: *" + texto + "*", eq ? "Para mi teléfono: *" + eq + "*" : "", "¿Lo tienen? ¿Cuánto cuesta?"].filter(Boolean).join("\n");
    if ($("#m-cambio").checked) return ["*Hola, " + sitio.nombre + "* 👋", "*Quiero dar mi usado como parte de pago* 🔄", "*Mi equipo:* " + eq, texto ? "*Cómo está:* " + texto : "", "¿Cuánto me dan por él?"].filter(Boolean).join("\n");
    const marcadas = [...document.querySelectorAll('#fallas input:checked')].map((i) => { const f = fallas.find((x) => x.id === i.value); return f ? (f.id === "__otra" ? FALLA_OTRA : f.nombre) : ""; }).filter(Boolean);
    return ["*Hola, " + sitio.nombre + "* 👋", "*Orden de servicio técnico* 🔧", "*Equipo:* " + (eq || "Sin decir"), marcadas.length ? "*Falla:* " + marcadas.join(", ") : "", texto ? "*Detalle:* " + texto : "", "¿Cuánto cuesta y cuánto tarda?"].filter(Boolean).join("\n");
  }
  function errorOrden(t, foco) { $("#o-error").textContent = tr(t); $("#o-error").hidden = false; if (foco) foco.focus(); }
  $("#o-enviar").addEventListener("click", (e) => {
    const busco = $("#m-busco").checked;
    if (busco && !limpiar($("#o-texto").value, 200)) { e.preventDefault(); errorOrden("Escribe qué buscas.", $("#o-texto")); return; }
    if ($("#m-cambio").checked && !equipoOrden()) { e.preventDefault(); errorOrden("Dinos la marca o el modelo de tu teléfono.", $("#o-marca")); return; }
    if (!busco && !equipoOrden()) { e.preventDefault(); errorOrden("Dinos la marca o el modelo de tu teléfono.", $("#o-marca")); return; }
    if (!busco && !document.querySelector("#fallas input:checked") && !limpiar($("#o-texto").value, 200)) { e.preventDefault(); errorOrden("Marca qué le pasa o cuéntanos en el recuadro.", $("#fallas input")); return; }
    if (EU.enPanel) { e.preventDefault(); errorOrden("En la vista previa no se envían mensajes."); return; }
    e.currentTarget.href = EU.wa(mensajeOrden());
  });
  $("#ticket").addEventListener("input", () => { $("#o-error").hidden = true; });
  $("#ticket").addEventListener("change", () => { $("#o-error").hidden = true; });
  $("#ticket").addEventListener("submit", (e) => e.preventDefault());
  function cotizar(id) {
    motivo("reparar");
    document.querySelectorAll("#fallas input").forEach((i) => { if (i.value === id) i.checked = true; });
    if (marca && !$("#o-marca").value) $("#o-marca").value = marca;
    $("#orden").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
    setTimeout(() => $(!$("#o-marca").value ? "#o-marca" : "#o-modelo").focus({ preventScroll: true }), 450);
  }
  // El botón del banner: lleva a la orden con «Dar mi usado» (o «Reparar») marcado, o al catálogo
  $("#promo-btn").addEventListener("click", (e) => {
    e.preventDefault();
    if (promo.destino === "catalogo") { ($("#secciones .bloque") || $("#tienda-zona")).scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" }); return; }
    motivo(promo.destino === "reparar" ? "reparar" : "cambio");
    if (marca && !$("#o-marca").value) $("#o-marca").value = marca;
    $("#orden").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
  });

  /* ───────── Medidor del delivery gratis ───────── */
  const CAMION = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 3h14v11H1zM15 7h5l4 4v3h-9z"/><circle cx="6" cy="16" r="2.5"/><circle cx="19" cy="16" r="2.5"/></svg>';
  const LISTO = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="10" r="9"/><path d="M8.5 10.2l3 3 6-6.4"/></svg>';
  function estadoGratis() {
    if (!(GRATIS > 0)) return null;
    const s = subtotal(), falta = envio.faltaParaGratis(s);
    let texto;
    if (!s) texto = "Delivery gratis en compras desde " + EU.dineroCorto(GRATIS);
    else if (falta > 0) texto = "Te faltan " + usd(falta) + " para el delivery gratis";
    else if (envio.estado().fuera) texto = "El delivery gratis es dentro de nuestra zona";
    else texto = "¡Ya tienes delivery gratis!";
    return { texto, falta, listo: s > 0 && falta <= 0 && !envio.estado().fuera, pct: Math.min(100, (s / GRATIS) * 100) };
  }
  function pintarMedidor(el, e) {
    el.hidden = !e;
    if (!e) return;
    el.classList.toggle("listo", e.listo);
    el.querySelector(".med-txt").innerHTML = (e.listo ? LISTO : CAMION) + `<span>${esc(e.texto)}</span>`;
    el.querySelector(".pista i").style.width = e.pct.toFixed(1) + "%";
  }

  /* ───────── Barra fija ───────── */
  function pintarBarra(saltar) {
    const u = cuenta();
    $("#cuenta").textContent = u;
    $("#cuenta-cab").textContent = u;
    $("#cuenta-cab").hidden = !u;
    $("#ver-pedido-cab").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u + ", " + usd(total()) : ""));
    $("#total-barra").textContent = u ? usd(total()) : "";
    $("#barra").classList.toggle("vacia", !u);
    $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u + ", " + usd(total()) : ""));
    pintarMedidor($("#medidor-barra"), estadoGratis());
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }

  /* ───────── Hoja del pedido ───────── */
  const pasoHTML = (l, nombre, mini) => `<div class="paso${mini ? " mini" : ""}"><button type="button" data-menos="${esc(l.id)}" data-ver="${esc(l.ver)}" data-col="${esc(l.col)}" aria-label="${esc(tr("Uno menos") + ": " + nombre)}">−</button><span class="num">${l.cant}</span><button type="button" data-mas="${esc(l.id)}" data-ver="${esc(l.ver)}" data-col="${esc(l.col)}" aria-label="${esc(tr("Uno más") + ": " + nombre)}">+</button></div>`;
  function pintarLineas() {
    $("#lineas").innerHTML = lineas().map((l) => {
      const u = precioDe(l.p, l.ver), col = colorDe(l.p, l.col);
      const sub = [l.ver, col && col.nombre, l.p.condicion ? tr(CONDICIONES[l.p.condicion]) : "", usd(u)].filter(Boolean).join(", ");
      return `<div class="linea"><div class="mini-img">${imagenHTML(l.p, col && col.hex)}</div>
        <div><h4>${esc(l.p.nombre)}</h4><span class="sub">${esc(sub)}</span></div>
        <div class="der"><b>${esc(usd(u * l.cant))}</b>${pasoHTML(l, nombreLinea(l.p, l.ver, l.col), true)}</div></div>`;
    }).join("");
  }
  function pintarCuentas() {
    const s = subtotal(), d = descuento(), filas = [`<div><span>${tr("Productos")}</span><b>${esc(usd(s))}</b></div>`];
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
    if ($("#hoja").hidden) return;
    const hay = cuenta() > 0;
    if (!$("#pedido-listo").hidden) return;
    $("#pedido-lleno").hidden = !hay;
    $("#pedido-vacio").hidden = hay;
    if (!hay) return;
    pintarMedidor($("#medidor-hoja"), estadoGratis());
    pintarLineas();
    const m = marcaElegida();
    if (m && !limpiar($("#para-tel").value, 40)) $("#para-tel").placeholder = tr("Ej:") + " " + m.nombre + "…";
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
    const abierta = !$("#hoja-tam").hidden && $("#hoja-tam").dataset.pid;
    if (abierta) pintarEquipo(POR_ID.get(abierta));
  }

  /* Abrir y cerrar las hojas (con «atrás» del teléfono) */
  let abiertaCon = null;
  function abrir(hoja, velo, foco) {
    hoja.hidden = false; velo.hidden = false;
    document.body.style.overflow = "hidden";
    try { history.pushState({ euHoja: hoja.id }, ""); } catch (_) { /* nada */ }
    abiertaCon = abiertaCon || document.activeElement;
    setTimeout(() => { const f = foco || hoja.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  let propios = 0; // los «atrás» que hace la página al cerrar con el botón: no deben cerrar la otra hoja
  function cerrar(hoja, velo, desdeAtras) {
    if (hoja.hidden) return;
    hoja.hidden = true; velo.hidden = true;
    if ($("#hoja").hidden && $("#hoja-tam").hidden) { document.body.style.overflow = ""; if (abiertaCon && abiertaCon.focus) abiertaCon.focus({ preventScroll: true }); abiertaCon = null; }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === hoja.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  addEventListener("popstate", () => {
    if (propios > 0) { propios--; return; }
    if (!$("#hoja-tam").hidden) cerrar($("#hoja-tam"), $("#velo-tam"), true);
    else if (!$("#hoja").hidden) cerrar($("#hoja"), $("#velo"), true);
  });
  function abrirPedido() {
    $("#pedido-listo").hidden = true;
    $("#error").hidden = true;
    abrir($("#hoja"), $("#velo"));
    pintarHoja();
  }
  const cerrarPedido = () => cerrar($("#hoja"), $("#velo"));

  /* Hoja del equipo: color y capacidad (o largo, o tamaño) */
  const colorHoja = new Map();
  function pintarEquipo(p) {
    if (!p) return;
    const col = colorDe(p, colorHoja.get(p.id)) || p.colores[0] || null;
    const vers = p.vers.length ? p.vers : [{ nombre: "", precio: p.precio }];
    $("#tam-t").textContent = p.nombre;
    const datos = [p.condicion ? [tr("Condición"), tr(CONDICIONES[p.condicion])] : null, p.estado ? [tr("Cómo está"), p.estado] : null, p.garantia ? [tr("Garantía"), p.garantia] : null]
      .filter(Boolean).concat(p.detalles);
    $("#tam-b").innerHTML = `<div class="eq-cab"><div class="eq-img" data-img="${esc(p.id)}">${imagenHTML(p, col && col.hex)}</div><div><b>${esc(tr(varias(p) ? "Elige el color y la capacidad" : "Elige el color"))}</b>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}</div></div>
      ${datos.length ? `<dl class="datos">${datos.map((d) => `<dt>${esc(d[0])}</dt><dd>${esc(d[1])}</dd>`).join("")}</dl>` : ""}
      ${p.colores.length > 1 ? `<fieldset><legend>${tr("Color")}${col ? ": " + esc(col.nombre) : ""}</legend><div class="colores">${p.colores.map((x, i) => `<input type="radio" name="color-eq" id="ce-${i}" value="${esc(x.id)}"${col && x.id === col.id ? " checked" : ""}><label for="ce-${i}"><i style="--muestra:${esc(x.hex)}"></i>${esc(x.nombre)}</label>`).join("")}</div></fieldset>` : ""}
      <div class="versiones">${vers.map((x) => {
        const l = { id: p.id, ver: x.nombre, col: col ? col.id : "", cant: (carrito.get(k(p.id, x.nombre, col ? col.id : "")) || {}).cant || 0 };
        const clave = claveStock(p.id, x.nombre), sin = EU.stock.de(clave) === 0, quedan = sin ? "" : EU.stock.etiqueta(clave), nombre = nombreLinea(p, x.nombre, l.col), bs = bsTexto(x.precio);
        return `<div class="version${sin ? " agotada" : ""}"><b class="v-nom">${esc(x.nombre || tr("Precio"))}</b><div class="der">${sin ? `<button class="pedir" type="button" disabled>${tr("Agotado")}</button>`
          : l.cant ? pasoHTML(l, nombre) : `<button class="pedir" type="button" data-mas="${esc(p.id)}" data-ver="${esc(x.nombre)}" data-col="${esc(l.col)}" aria-label="${esc(tr("Agregar") + ": " + nombre)}">${tr("Agregar")}</button>`}</div>
          <div><span class="v-pre">${esc(usd(x.precio))}</span>${bs ? ` <span class="bs">${esc(bs)}</span>` : ""}${quedan ? ` <span class="eu-quedan">${esc(quedan)}</span>` : ""}</div></div>`;
      }).join("")}</div>`;
  }
  function abrirEquipo(id) {
    const p = POR_ID.get(id);
    if (!p || p.agotado) return;
    if (!colorHoja.has(id) && colorVisto.has(id)) colorHoja.set(id, colorVisto.get(id));
    $("#hoja-tam").dataset.pid = id;
    pintarEquipo(p);
    abrir($("#hoja-tam"), $("#velo-tam"));
  }
  $("#tam-b").addEventListener("change", (e) => {
    if (e.target.name !== "color-eq") return;
    const id = $("#hoja-tam").dataset.pid;
    colorHoja.set(id, e.target.value);
    verColor(id, e.target.value);
    pintarEquipo(POR_ID.get(id));
    const r = document.querySelector(`#tam-b input[value="${CSS.escape(e.target.value)}"]`); if (r) r.focus();
  });

  /* ───────── Datos de quien compra ───────── */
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
    if (!cuenta()) return ["Agrega al menos un producto.", null];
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
  function lineaMensaje(l) {
    const extra = [l.p.condicion ? CONDICIONES[l.p.condicion] : "", l.p.garantia ? "garantía " + l.p.garantia : ""].filter(Boolean).join(", ");
    return "- " + l.cant + "x " + nombreLinea(l.p, l.ver, l.col) + (extra ? " (" + extra + ")" : "") + " - " + usd(l.cant * precioDe(l.p, l.ver));
  }
  function mensaje(cod) {
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200), tel = limpiar($("#para-tel").value, 40);
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 📱",
      "*Código:* " + cod,
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
    ].concat(vendedores ? vendedores.lineas() : [], tel ? ["*Para mi teléfono:* " + tel] : [],
      ["*Entrega:* " + (t ? t.nombre : "")],
      esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map(lineaMensaje),
      [LINEA, "*Productos:* " + usd(s)],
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
    if (f) {
      e.preventDefault();
      $("#error").textContent = tr(f[0]); $("#error").hidden = false;
      if (f[1]) f[1].focus();
      return;
    }
    if (EU.enPanel) { e.preventDefault(); $("#error").textContent = tr("En la vista previa no se envían pedidos."); $("#error").hidden = false; return; }
    const usos = lineas().map((l) => ({ clave: claveStock(l.id, l.ver), cantidad: l.cant, nombre: l.p.nombre + (l.ver ? " " + l.ver : "") }));
    if (!EU.stock.revisar(usos)) { e.preventDefault(); return; }
    const cod = codigo(), url = EU.wa(mensaje(cod)), t = TIPOS.find((x) => x.id === tipo);
    e.currentTarget.href = url; // el navegador abre WhatsApp con este enlace al terminar el clic
    EU.registrarPedido({
      items: lineas().map((l) => ({ nombre: nombreLinea(l.p, l.ver, l.col), cantidad: l.cant, precio: precioDe(l.p, l.ver), clave: claveStock(l.id, l.ver) })),
      total: total(), tipo: t && t.nombre, pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: nombreLinea(l.p, l.ver, l.col), cantidad: l.cant })), total: total(), datos: { lineas: lineas().map((l) => ({ id: l.id, ver: l.ver, col: l.col, cant: l.cant })), tipo } },
    });
    setTimeout(() => mostrarListo(cod, url), 0);
  }
  function mostrarListo(cod, url) {
    $("#pedido-lleno").hidden = true;
    const caja = $("#pedido-listo");
    caja.hidden = false;
    caja.innerHTML = `${svgDibujo("tel-columna", "#2E4E6E")}<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.")}</p>
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${tr("Abrir WhatsApp otra vez")}</a>
      <button class="seguir" type="button" id="otra-compra">${tr("Empezar otro pedido")}</button></div>`;
    $("#otra-compra").addEventListener("click", () => {
      const ids = new Set(lineas().map((l) => l.id));
      carrito.clear(); $("#notas").value = "";
      guardar();
      ids.forEach((id) => refrescarControles(id));
      caja.hidden = true;
      cerrarPedido();
      actualizar();
      toast(tr("Listo para otro pedido"));
    });
  }

  /* ───────── Eventos ───────── */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-mas],[data-menos],[data-elegir],[data-cat],[data-cerrar],[data-cerrar-tam],[data-marca],[data-punto],[data-cotizar],#ver-pedido,#ver-pedido-cab,#velo,#velo-tam");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-tam" || el.hasAttribute("data-cerrar-tam")) { cerrar($("#hoja-tam"), $("#velo-tam")); return; }
    if (el.id === "ver-pedido" || el.id === "ver-pedido-cab") { abrirPedido(); return; }
    if (el.dataset.marca != null) { const id = el.dataset.marca === marca ? "" : el.dataset.marca; elegirMarca(id, true); return; }
    if (el.dataset.punto) { verColor(el.dataset.punto, el.dataset.col); return; }
    if (el.dataset.cotizar) { cotizar(el.dataset.cotizar); return; }
    if (el.dataset.elegir) { abrirEquipo(el.dataset.elegir); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, el.dataset.ver || "", el.dataset.col || "", 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, el.dataset.ver || "", el.dataset.col || "", -1); return; }
    if (el.dataset.cat) {
      if (el.tagName === "A") e.preventDefault();
      if (document.body.classList.contains("buscando")) abrirBuscador(false);
      const sec = document.getElementById("seccion-" + el.dataset.cat);
      if (sec) sec.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" });
    }
  });
  // Flechas entre las marcas
  riel.addEventListener("keydown", (e) => {
    const sig = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!sig) return;
    const reales = [...riel.querySelectorAll(".placa:not([tabindex])")], i = reales.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const b = reales[(i + sig + reales.length) % reales.length];
    b.focus();
    vista.scrollTo({ left: Math.max(0, b.offsetLeft - riel.offsetLeft - 16), behavior: "auto" });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#hoja-tam").hidden) cerrar($("#hoja-tam"), $("#velo-tam"));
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

  /* Sección activa al bajar */
  let obsSecciones = null;
  function observarSecciones() {
    if (!("IntersectionObserver" in window)) return;
    if (!obsSecciones) obsSecciones = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = en.target.id.replace("seccion-", "");
        document.querySelectorAll(".chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === id)));
        const act = document.querySelector(`.chip[data-cat="${CSS.escape(id)}"]`);
        if (act) act.parentElement.scrollTo({ left: act.offsetLeft - act.parentElement.offsetLeft - 8, behavior: EU.reducido ? "auto" : "smooth" });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    obsSecciones.disconnect();
    setTimeout(() => document.querySelectorAll("#secciones .bloque[id^='seccion-']").forEach((s) => obsSecciones.observe(s)), 0);
  }

  /* ───────── Información y arranque ───────── */
  $("#info").innerHTML = EU.htmlInfo({ titulo: "La tienda", redes: false });
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), tr(tasaLarga()));

  // La franja fija de abajo (computadora): dónde está, el delivery, la tasa y el horario de hoy
  function pintarPieFijo() {
    const items = [];
    if (dir) { const b = document.createElement("b"); b.textContent = tr("Dónde estamos") + ":"; items.push([b, " " + dir]); }
    if (textoDelivery()) items.push([tr(textoDelivery())]);
    if (tasaLarga()) items.push([tr(tasaLarga())]);
    items.push([tr(horarioHoy())]);
    $("#pie-fijo-l").replaceChildren(...items.map((x) => { const li = document.createElement("li"); li.append(...x); return li; }));
    $("#pie-fijo").hidden = false;
  }

  textosPropios(); // antes de pintar: los textos armados («Para tu Samsung») salen ya traducidos
  pintarFranja();
  pintarEstado();
  setInterval(pintarEstado, 60000);
  pintarNav();
  pintarPromo();
  pintarPieFijo();
  pintarMarcas();
  pintarElegida();
  pintarTienda(false);
  pintarOrden();
  pintarBarra(false);
  // Al abrir, la placa «Todas» se ve completa un momento antes de que empiecen a rodar
  if (marca) { quieto = true; requestAnimationFrame(mostrarPlaca); } else { requestAnimationFrame(medir); reanudarT = setTimeout(rodar, 1800); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { const r = rodando; if (r) parar("siempre"); medir(); if (r) rodar(); medirCabeza(); });
  medirCabeza();
  let anchoAntes = innerWidth;
  addEventListener("resize", () => {
    medirCabeza();
    if ((anchoAntes < 760) !== (innerWidth < 760) && EU.tasa() > 0) $("#tasa-t").textContent = innerWidth < 760 ? "$1 = Bs " + EU.fmtBs.format(EU.tasa()) : tr(tasaLarga());
    anchoAntes = innerWidth;
  });
  memoria.rellenar({ nombre: $("#cliente"), direccion: $("#direccion") });
  if (EU.sellos) EU.sellos.montar($("#cliente")); // la casilla de la tarjeta de sellos, si el dueño la encendió
  memoria.ofrecerRepetir((datos) => {
    if (cuenta()) return 0;
    let cuantosOk = 0;
    (Array.isArray(datos && datos.lineas) ? datos.lineas : []).forEach((l) => { if (meterLinea(l)) cuantosOk++; });
    if (!cuantosOk) return 0;
    if (TIPOS.some((t) => t.id === datos.tipo)) { tipo = datos.tipo; const r = document.getElementById("t-" + tipo); if (r) r.checked = true; }
    guardar();
    pintarTienda(false);
    actualizar();
    abrirPedido();
    return cuantosOk;
  });

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "¿De qué marca es tu teléfono?": ["What brand is your phone?", "De que marca é seu celular?", "Di che marca è il tuo telefono?"],
      "Marcas anteriores": ["Previous brands", "Marcas anteriores", "Marche precedenti"], "Más marcas": ["More brands", "Mais marcas", "Altre marche"],
      "Dónde estamos": ["Where we are", "Onde estamos", "Dove siamo"], "Horario, pagos y cómo llegar": ["Hours, payments and directions", "Horário, pagamentos e como chegar", "Orari, pagamenti e come arrivare"],
      "También puedes pasar a buscarlo.": ["You can also pick it up.", "Você também pode vir buscar.", "Puoi anche passare a ritirarlo."], "Pasa a buscarlo a la tienda.": ["Pick it up at the store.", "Venha buscar na loja.", "Passa a ritirarlo in negozio."],
      "Todas": ["All", "Todas", "Tutte"], "producto": ["product", "produto", "prodotto"], "productos": ["products", "produtos", "prodotti"],
      "Lo que le sirve a tu": ["What fits your", "O que serve no seu", "Cosa va bene per il tuo"], "Ver todas las marcas": ["See all brands", "Ver todas as marcas", "Vedi tutte le marche"],
      "Buscar un producto": ["Search for a product", "Buscar um produto", "Cerca un prodotto"], "Busca A15, forro, cargador, 128 GB…": ["Search A15, case, charger, 128 GB…", "Busque A15, capinha, carregador, 128 GB…", "Cerca A15, cover, caricatore, 128 GB…"],
      "Cerrar": ["Close", "Fechar", "Chiudi"], "Secciones": ["Sections", "Seções", "Sezioni"],
      "Lo más buscado": ["Most wanted", "Os mais procurados", "I più cercati"], "desde": ["from", "a partir de", "da"], "Agotado": ["Sold out", "Esgotado", "Esaurito"],
      "Nuevo": ["New", "Novo", "Nuovo"], "Como nuevo": ["Like new", "Seminovo", "Come nuovo"], "Usado": ["Used", "Usado", "Usato"], "Oferta": ["Sale", "Oferta", "Offerta"],
      "Versiones": ["Versions", "Versões", "Versioni"], "Garantía": ["Warranty", "Garantia", "Garanzia"], "Sirve para todas": ["Fits all brands", "Serve em todas", "Va bene per tutte"], "Para tu": ["For your", "Para seu", "Per il tuo"],
      "Colores de": ["Colors of", "Cores de", "Colori di"], "Color": ["Color", "Cor", "Colore"], "Cotizar": ["Get a quote", "Orçar", "Preventivo"], "Elegir": ["Choose", "Escolher", "Scegli"],
      "En tu pedido": ["In your order", "No seu pedido", "Nel tuo ordine"], "Agregar": ["Add", "Adicionar", "Aggiungi"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"],
      "Todavía no tenemos productos para": ["We don't have products yet for", "Ainda não temos produtos para", "Non abbiamo ancora prodotti per"], "Pronto publicaremos nuestros productos.": ["We'll publish our products soon.", "Em breve publicaremos nossos produtos.", "Presto pubblicheremo i nostri prodotti."],
      "Escríbenos abajo y te decimos si lo conseguimos.": ["Write to us below and we'll tell you if we can get it.", "Escreva abaixo e dizemos se conseguimos.", "Scrivici sotto e ti diciamo se lo troviamo."],
      "Escríbenos abajo y te decimos si lo tenemos.": ["Write to us below and we'll tell you if we have it.", "Escreva abaixo e dizemos se temos.", "Scrivici sotto e ti diciamo se ce l'abbiamo."],
      "Orden de servicio": ["Service order", "Ordem de serviço", "Ordine di assistenza"], "¿Qué necesitas?": ["What do you need?", "Do que você precisa?", "Di cosa hai bisogno?"],
      "Reparar mi teléfono": ["Repair my phone", "Consertar meu celular", "Riparare il mio telefono"], "Busco algo que no veo": ["I'm looking for something I don't see", "Procuro algo que não vejo", "Cerco qualcosa che non vedo"],
      "Marca": ["Brand", "Marca", "Marca"], "Modelo": ["Model", "Modelo", "Modello"], "Ej: Galaxy A15": ["E.g. Galaxy A15", "Ex.: Galaxy A15", "Es.: Galaxy A15"],
      "¿Qué le pasa?": ["What's wrong with it?", "O que ele tem?", "Che problema ha?"], "Cuéntanos más (opcional)": ["Tell us more (optional)", "Conte mais (opcional)", "Raccontaci di più (facoltativo)"],
      "Ej: se cayó y la pantalla quedó negra": ["E.g. it fell and the screen went black", "Ex.: caiu e a tela ficou preta", "Es.: è caduto e lo schermo è nero"],
      "Cotizar por WhatsApp": ["Get a quote on WhatsApp", "Orçar pelo WhatsApp", "Preventivo su WhatsApp"], "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"],
      "¿Qué buscas?": ["What are you looking for?", "O que você procura?", "Cosa cerchi?"], "Ej: forro para Galaxy A25 o un iPhone 12 usado": ["E.g. a Galaxy A25 case or a used iPhone 12", "Ex.: capinha para Galaxy A25 ou um iPhone 12 usado", "Es.: cover per Galaxy A25 o un iPhone 12 usato"],
      "Elige la marca": ["Choose the brand", "Escolha a marca", "Scegli la marca"], "Otra marca": ["Other brand", "Outra marca", "Altra marca"], "Otra falla": ["Something else", "Outro problema", "Altro guasto"],
      "¿No ves lo que buscas?": ["Don't see what you're looking for?", "Não vê o que procura?", "Non vedi quello che cerchi?"], "Escríbenos y te decimos si lo tenemos, con precio.": ["Write to us and we'll tell you if we have it, with the price.", "Escreva e dizemos se temos, com o preço.", "Scrivici e ti diciamo se ce l'abbiamo, con il prezzo."],
      "Revisión gratis. Te damos el precio exacto por WhatsApp.": ["Free check-up. We'll give you the exact price on WhatsApp.", "Avaliação grátis. Damos o preço exato pelo WhatsApp.", "Controllo gratuito. Ti diamo il prezzo esatto su WhatsApp."],
      "Escribe qué buscas.": ["Write what you're looking for.", "Escreva o que procura.", "Scrivi cosa cerchi."], "Dinos la marca o el modelo de tu teléfono.": ["Tell us your phone's brand or model.", "Diga a marca ou o modelo do seu celular.", "Dicci la marca o il modello del tuo telefono."],
      "Marca qué le pasa o cuéntanos en el recuadro.": ["Tick what's wrong or tell us in the box.", "Marque o problema ou conte no quadro.", "Segna il problema o raccontacelo nel riquadro."],
      "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "La tienda": ["The store", "A loja", "Il negozio"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"],
      "¿Para qué teléfono es?": ["Which phone is it for?", "Para qual celular é?", "Per quale telefono è?"], "Ej: Samsung Galaxy A15": ["E.g. Samsung Galaxy A15", "Ex.: Samsung Galaxy A15", "Es.: Samsung Galaxy A15"], "Ej:": ["E.g.", "Ex.:", "Es.:"],
      "Así te confirmamos que el forro, el vidrio o el cargador le sirven.": ["So we can confirm the case, screen protector or charger fits.", "Assim confirmamos que a capinha, a película ou o carregador servem.", "Così ti confermiamo che cover, vetro o caricatore vanno bene."],
      "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en la tienda": ["I'll buy in the store", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: María Pérez": ["E.g. Mary Smith", "Ex.: Maria Silva", "Es.: Maria Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: lo paso a buscar en la tarde": ["E.g. I'll pick it up in the afternoon", "Ex.: vou buscar à tarde", "Es.: passo a ritirarlo nel pomeriggio"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir viendo": ["Keep browsing", "Continuar vendo", "Continua a guardare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega productos con el botón «Agregar».": ["Add products with the “Add” button.", "Adicione produtos com o botão «Adicionar».", "Aggiungi prodotti con il pulsante «Aggiungi»."],
      "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"], "Productos": ["Products", "Produtos", "Prodotti"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"],
      "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"], "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"],
      "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos un producto.": ["Add at least one product.", "Adicione pelo menos um produto.", "Aggiungi almeno un prodotto."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Listo": ["Done", "Pronto", "Fatto"], "Elige": ["Choose", "Escolha", "Scegli"], "Elige el color y la capacidad": ["Choose the color and capacity", "Escolha a cor e a capacidade", "Scegli colore e capacità"], "Elige el color": ["Choose the color", "Escolha a cor", "Scegli il colore"],
      "Condición": ["Condition", "Condição", "Condizione"], "Cómo está": ["Condition notes", "Como está", "Com'è"], "Precio": ["Price", "Preço", "Prezzo"],
      "Celulares, accesorios y servicio técnico": ["Phones, accessories and repairs", "Celulares, acessórios e assistência técnica", "Cellulari, accessori e assistenza"], "Recibimos tu usado como parte de pago": ["We take your used phone as part payment", "Aceitamos seu usado como parte do pagamento", "Accettiamo il tuo usato come parte del pagamento"],
      "Celulares": ["Phones", "Celulares", "Cellulari"], "Forros y vidrios": ["Cases and screen protectors", "Capinhas e películas", "Cover e vetri"], "Cargadores y cables": ["Chargers and cables", "Carregadores e cabos", "Caricatori e cavi"],
      "Audífonos y cornetas": ["Headphones and speakers", "Fones e caixas de som", "Cuffie e casse"], "Relojes y más": ["Watches and more", "Relógios e mais", "Orologi e altro"], "Servicio técnico": ["Repairs", "Assistência técnica", "Assistenza tecnica"],
      "Nuevos y usados, con garantía.": ["New and used, with warranty.", "Novos e usados, com garantia.", "Nuovi e usati, con garanzia."], "El vidrio te lo ponemos gratis en la tienda.": ["We put the screen protector on for free in the store.", "Colocamos a película grátis na loja.", "Il vetro te lo montiamo gratis in negozio."],
      "Revisión gratis. El precio final depende del modelo.": ["Free check-up. The final price depends on the model.", "Avaliação grátis. O preço final depende do modelo.", "Controllo gratuito. Il prezzo finale dipende dal modello."],
      "Inicio": ["Home", "Início", "Home"], "Accesorios": ["Accessories", "Acessórios", "Accessori"], "Categorías": ["Categories", "Categorias", "Categorie"],
      "Partes de la tienda": ["Store sections", "Partes da loja", "Sezioni del negozio"], "Datos de la tienda": ["Store details", "Dados da loja", "Dati del negozio"],
      "Pedir": ["Order", "Pedir", "Ordina"], "Delivery a domicilio": ["Home delivery", "Entrega em domicílio", "Consegna a domicilio"], "Delivery según la distancia": ["Delivery priced by distance", "Entrega conforme a distância", "Consegna in base alla distanza"],
      "Hoy no abrimos": ["We're closed today", "Hoje não abrimos", "Oggi siamo chiusi"],
      "Busca celulares, forros, cargadores, marcas…": ["Search phones, cases, chargers, brands…", "Busque celulares, capinhas, carregadores, marcas…", "Cerca cellulari, cover, caricatori, marche…"],
      "Cotizar mi teléfono": ["Get a quote for my phone", "Avaliar meu celular", "Valuta il mio telefono"], "Dar mi usado como parte de pago": ["Trade in my used phone", "Dar meu usado como parte do pagamento", "Dare il mio usato come parte del pagamento"],
      "¿Cómo está tu teléfono? (opcional)": ["What condition is your phone in? (optional)", "Como está seu celular? (opcional)", "Com'è il tuo telefono? (facoltativo)"],
      "Ej: sin rayas, batería al 85 %, con su caja": ["E.g. no scratches, battery at 85%, with its box", "Ex.: sem riscos, bateria em 85 %, com a caixa", "Es.: senza graffi, batteria all'85 %, con la scatola"],
      "Cotizar mi usado por WhatsApp": ["Get a trade-in quote on WhatsApp", "Avaliar meu usado pelo WhatsApp", "Valuta il mio usato su WhatsApp"], "Cotiza tu usado": ["Get a quote for your used phone", "Avalie seu usado", "Valuta il tuo usato"],
      "Te decimos cuánto vale tu teléfono y cuánto te falta para el nuevo.": ["We'll tell you what your phone is worth and how much more you need for the new one.", "Dizemos quanto vale seu celular e quanto falta para o novo.", "Ti diciamo quanto vale il tuo telefono e quanto ti manca per il nuovo."],
      "Trae tu teléfono actual y llévate uno nuevo. Te decimos en el momento cuánto vale.": ["Bring your current phone and take home a new one. We'll tell you on the spot what it's worth.", "Traga seu celular atual e leve um novo. Dizemos na hora quanto ele vale.", "Porta il tuo telefono attuale e portati a casa uno nuovo. Ti diciamo subito quanto vale."],
      "Toca «Pedir» en un producto para agregarlo.": ["Tap “Order” on a product to add it.", "Toque em «Pedir» num produto para adicioná-lo.", "Tocca «Ordina» su un prodotto per aggiungerlo."],
    };
    const PAT = [
      [/^Te faltan (\$[\d.,]+|[\d.,]+ €) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (\$[\d.,]+|[\d.,]+ €)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Agregar|Pedir|Uno menos|Uno más|Ver mi pedido|En tu pedido|Color|Colores de): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Ver todos \((\d+)\)$/, ["See all ($1)", "Ver todos ($1)", "Vedi tutti ($1)"]],
      [/^Delivery (\$[\d.,]+|[\d.,]+ €)$/, ["Delivery $1", "Entrega $1", "Consegna $1"]],
      [/^Delivery gratis desde (\$[\d.,]+|[\d.,]+ €)$/, ["Free delivery from $1", "Entrega grátis a partir de $1", "Consegna gratuita da $1"]],
      [/^Horario de hoy: (.+) a (.+)$/, ["Today's hours: $1 to $2", "Horário de hoje: $1 às $2", "Orario di oggi: $1 - $2"]],
      [/^(\d+) (productos?)$/, (m) => m[1] + " " + EU.t(m[2])],
      [/^Garantía (.+)$/, (m) => EU.t("Garantía") + " " + m[1]],
      [/^Resultados para “(.+)”$/, ["Results for “$1”", "Resultados para “$1”", "Risultati per “$1”"]],
      [/^No encontramos “(.+)”$/, ["We couldn't find “$1”", "Não encontramos “$1”", "Non abbiamo trovato “$1”"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
