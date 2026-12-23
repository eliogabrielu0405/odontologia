/* Plantilla Personalizados («El drop del taller»): diseños listos que se pintan del color que se toque y «Crea el
   tuyo», donde el cliente elige producto, color y tallas, sube su logo o foto, escribe sus textos y ve el boceto en
   vivo. El precio baja solo por cantidad. Todo sale por WhatsApp; el logo no se sube a ningún lado: queda en el
   teléfono del cliente y él lo manda por el chat (la página le prepara el boceto y el archivo para compartirlos).
   Los dibujos están en artes.js (EU_PERS). */
EU.alListo(function (sitio) {
  "use strict";
  textosPropios();
  const A = window.EU_PERS;
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {}, ofrecerRepetir() {} };
  const ofertas = EU.promos || {
    calcular: () => ({ monto: 0, texto: "" }), lineas: () => [],
    caja: () => Object.assign(document.createElement("div"), { hidden: true, actualizar() {} }),
  };
  const envio = EU.envio || null;
  const c = sitio.c, n = c.negocio;
  const $ = (s) => document.querySelector(s);
  const esc = EU.esc, usd = EU.usd;
  const tr = (s) => (EU.t ? EU.t(s) : s);
  const redondear = (x) => Math.round((Number(x) || 0) * 100) / 100;
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const lista = (x) => (Array.isArray(x) ? x : []);
  const LINEA = "----------------------------------------";
  const TOPE = 999;
  const chica = (u) => (EU.miniatura || EU.url)(u);
  const icono = (d, extra) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra || ""}>${d}</svg>`;
  const WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3Z"/></svg>';
  // El ícono de cada ventaja sale de sus palabras
  const ICONOS = [
    [/env[ií]o|pa[ií]s|delivery|entrega|domicilio/i, icono('<path d="M2 6h11v10H2zM13 9h4.500l3.500 3.500V16h-8z"/><circle cx="6.500" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>')],
    [/hora|d[ií]a|r[aá]pid|listo|tiempo/i, icono('<circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9.500 2h5"/>')],
    [/precio|descuento|mayor|barat|ahorr/i, icono('<path d="M3 12.500V4h8.500L21 13.500 13.500 21z"/><circle cx="7.800" cy="8.800" r="1.400"/>')],
    [/boceto|ves |vista|dise[ñn]o/i, icono('<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="2.800"/>')],
    [/pag|tarjeta|cuota/i, icono('<rect x="2.500" y="5" width="19" height="14" rx="2"/><path d="M2.500 9.800h19M6 15h4"/>')],
    [/pieza|m[ií]nimo|unidad|franela|ropa/i, icono('<path d="M8.500 3.500 3 6.200l2 5 2.300-.9V20.500h9.400V10.300l2.300.9 2-5-5.500-2.700a3.600 3.600 0 0 1-7 0z"/>')],
    [/taller|hecho|nuestro|calidad/i, icono('<path d="M4 20.500h16M6 20.500v-4h12v4M5 9.500h14M7 9.500V6.500a5 5 0 0 1 10 0v3M9 9.500v3.500h6V9.500"/>')],
  ];
  const CHECK = icono('<circle cx="12" cy="12" r="9"/><path d="m7.800 12.300 2.900 2.900 5.600-6"/>');
  const iconoDe = (t) => (ICONOS.find((x) => x[0].test(t)) || [0, CHECK])[1];

  /* ───────── Colores, diseños y productos del estudio ───────── */
  const leerPrecio = (v) => { const x = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(x) && x > 0 ? redondear(x) : 0; };
  const HEX = /^#[0-9a-f]{6}$/i;
  const COLORES = new Map(lista(c.colores).filter((k) => k && k.id && HEX.test(String(k.hex || ""))).map((k) => [String(k.id), { id: String(k.id), nombre: limpiar(k.nombre, 24) || "Color", hex: String(k.hex) }]));
  const NEGRO = { id: "", nombre: "", hex: "#1B1B1B" };
  const coloresDe = (ids) => lista(ids).map((i) => COLORES.get(String(i))).filter(Boolean);
  const color = (id) => COLORES.get(String(id)) || NEGRO;
  const escalasDe = (x) => lista(x).filter(Array.isArray).map((e) => [parseInt(String(e[0]).replace(/\D+/g, ""), 10) || 0, leerPrecio(e[1])]).filter((e) => e[0] > 1 && e[1] > 0).sort((a, b) => a[0] - b[0]);
  const tallasDe = (x) => [...new Set(lista(x).map((t) => limpiar(t, 10)).filter(Boolean))].slice(0, 12);
  const SEGUNDO = { medalla: "Cinta", placa: "Chapa" };
  const base = (p, tipo) => {
    const D = A.DIBUJOS[tipo] || A.DIBUJOS.franela, cols = coloresDe(p.colores);
    return { id: String(p.id), nombre: limpiar(p.nombre, 60), tipo, D, precio: leerPrecio(p.precio), escalas: escalasDe(p.escalas), colores: cols.length ? cols : [NEGRO],
      colores2: SEGUNDO[tipo] ? coloresDe(p.colores2) : [], tallas: tallasDe(p.tallas), agotado: !!p.agotado || !(leerPrecio(p.precio) > 0) };
  };
  const tipoDe = (t) => (A.DIBUJOS[t] ? t : "franela");
  const DISENOS = lista((c.catalogo || {}).productos).filter((p) => p && p.id && limpiar(p.nombre, 60)).map((p) => {
    const arte = A.ARTES[p.arte] ? p.arte : "", propia = EU.url(p.diseno);
    return Object.assign(base(p, tipoDe(p.producto)), { arte, propia, foto: EU.url(p.foto), desc: limpiar(p.desc, 300), pide: limpiar(p.pide, 40),
      lado: !(A.DIBUJOS[tipoDe(p.producto)] || {}).caras ? "" : p.lado === "frente" || p.lado === "espalda" ? p.lado : (!propia && arte && A.ARTES[arte].cara) || "frente", sello: ["nuevo", "vendido", "limitada"].includes(p.sello) ? p.sello : "",
      campos: !propia && arte ? A.ARTES[arte].campos || [] : [] });
  });
  const TALLER = lista((c.taller || {}).productos).filter((p) => p && p.id && limpiar(p.nombre, 30)).map((p) => Object.assign(base(p, tipoDe(p.tipo)), { espalda: leerPrecio(p.espalda), nota: limpiar(p.nota, 80) }));
  const DISENO = new Map(DISENOS.map((p) => [p.id, p])), PROD = new Map(TALLER.map((p) => [p.id, p]));
  const articulo = (l) => (l.clase === "c" ? PROD.get(l.id) : DISENO.get(l.id));
  // El precio de cada pieza según cuántas se piden de ese producto
  const precioPara = (p, cant) => p.escalas.reduce((v, e) => (cant >= e[0] ? e[1] : v), p.precio);
  const nombreTipo = (p) => p.D.nombre;
  const TIPOS = [
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "delivery", nombre: "Delivery" },
    { id: "aqui", nombre: "Compro en el local" },
  ].filter((t) => lista(c.pedidos.tipos).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const GRATIS = envio && TIPOS.some((t) => t.id === "delivery") ? envio.gratisDesde() : 0;

  /* ───────── Las imágenes del cliente (solo en este teléfono) ───────── */
  const CLAVE = "eu:personalizados:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } },
  };
  const IMAGENES = new Map(); // id → { src, limpia (sin fondo), aspecto, nombre, archivo }
  const SRC_OK = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
  Object.entries(ss.leer(CLAVE + ":img") || {}).forEach(([k, v]) => { if (v && SRC_OK.test(v.src)) IMAGENES.set(k, { src: v.src, limpia: SRC_OK.test(v.limpia || "") ? v.limpia : "", aspecto: Number(v.aspecto) || 1, nombre: limpiar(v.nombre, 60), archivo: null }); });
  function guardarImagenes() {
    const usadas = new Set();
    [estudio.caras, ...[...carrito.values()].map((l) => l.caras)].forEach((k) => k && ["frente", "espalda"].forEach((s) => k[s] && k[s].img && usadas.add(k[s].img)));
    const o = {};
    IMAGENES.forEach((v, k) => { if (usadas.has(k)) o[k] = { src: v.src, limpia: v.limpia, aspecto: v.aspecto, nombre: v.nombre }; });
    if (!ss.poner(CLAVE + ":img", o)) { try { sessionStorage.removeItem(CLAVE + ":img"); } catch (_) { /* nada */ } }
  }
  const cargar = (src) => new Promise((ok, mal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = mal; im.src = src; });
  async function leerImagen(archivo) {
    const url = URL.createObjectURL(archivo);
    try {
      const im = await cargar(url), w0 = im.naturalWidth || 600, h0 = im.naturalHeight || 600, k = Math.min(1, 720 / Math.max(w0, h0));
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w0 * k)); cv.height = Math.max(1, Math.round(h0 * k));
      const x = cv.getContext("2d", { willReadFrequently: true });
      x.drawImage(im, 0, 0, cv.width, cv.height);
      const d = x.getImageData(0, 0, cv.width, cv.height).data;
      let alfa = false;
      for (let i = 3; i < d.length; i += 4 * 7) if (d[i] < 250) { alfa = true; break; }
      return { src: cv.toDataURL(alfa ? "image/png" : "image/jpeg", 0.88), limpia: "", puede: !alfa && bordeParejo(d, cv.width, cv.height), aspecto: cv.width / cv.height, nombre: limpiar(archivo.name, 60) || "logo", archivo };
    } finally { URL.revokeObjectURL(url); }
  }
  // ¿El borde es de un solo color? (un logo sobre fondo blanco): entonces se le puede quitar
  function bordeParejo(d, w, h) {
    const px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const r = px(1, 1);
    const lejos = (p) => Math.abs(p[0] - r[0]) + Math.abs(p[1] - r[1]) + Math.abs(p[2] - r[2]) > 60;
    let malos = 0, todos = 0;
    for (let i = 0; i < 40; i++) { const x = Math.floor((w - 1) * i / 39), y = Math.floor((h - 1) * i / 39); [px(x, 0), px(x, h - 1), px(0, y), px(w - 1, y)].forEach((p) => { todos++; if (lejos(p)) malos++; }); }
    return malos / todos < 0.08;
  }
  // Quita el color del borde entrando desde las orillas (lo blanco de adentro del logo se queda)
  async function quitarFondo(img) {
    const im = await cargar(img.src), cv = document.createElement("canvas"), w = cv.width = im.naturalWidth, h = cv.height = im.naturalHeight, x = cv.getContext("2d", { willReadFrequently: true });
    x.drawImage(im, 0, 0);
    const D = x.getImageData(0, 0, w, h), d = D.data, r = [d[(w + 1) * 4], d[(w + 1) * 4 + 1], d[(w + 1) * 4 + 2]];
    const dist = (i) => Math.abs(d[i * 4] - r[0]) + Math.abs(d[i * 4 + 1] - r[1]) + Math.abs(d[i * 4 + 2] - r[2]);
    const visto = new Uint8Array(w * h), pila = [];
    const meter = (i) => { if (!visto[i] && dist(i) < 96) { visto[i] = 1; pila.push(i); } };
    for (let i = 0; i < w; i++) { meter(i); meter((h - 1) * w + i); }
    for (let j = 0; j < h; j++) { meter(j * w); meter(j * w + w - 1); }
    while (pila.length) {
      const i = pila.pop(), px = i % w;
      if (px > 0) meter(i - 1);
      if (px < w - 1) meter(i + 1);
      if (i >= w) meter(i - w);
      if (i < w * (h - 1)) meter(i + w);
    }
    for (let i = 0; i < w * h; i++) if (visto[i]) d[i * 4 + 3] = Math.min(255, Math.max(0, (dist(i) - 48) * 5));
    x.putImageData(D, 0, 0);
    return cv.toDataURL("image/png");
  }

  /* ───────── El estudio (estado) ───────── */
  const caraNueva = () => ({ img: "", sinFondo: false, arte: "", propia: "", valores: {}, lineas: ["", ""], letra: "bloque", tinta: "", lugar: "centro", tamano: 0.85 });
  const TINTAS = [["#FFFFFF", "Blanco"], ["#141414", "Negro"], ["#D4F53C", "Lima"], ["#F2C230", "Amarillo"], ["#F07A22", "Naranja"], ["#D62839", "Rojo"], ["#F2689F", "Rosado"], ["#2B6CD9", "Azul"], ["#2E8B57", "Verde"], ["#C99A2E", "Dorado"]];
  function caraDe(x) {
    const k = caraNueva();
    if (!x || typeof x !== "object") return k;
    k.img = limpiar(x.img, 20); k.sinFondo = !!x.sinFondo; k.arte = A.ARTES[x.arte] ? x.arte : ""; k.propia = EU.url(x.propia);
    Object.keys(x.valores || {}).slice(0, 6).forEach((v) => { k.valores[limpiar(v, 20)] = limpiar(x.valores[v], 60); });
    k.lineas = [limpiar(lista(x.lineas)[0], 24), limpiar(lista(x.lineas)[1], 28)];
    if (A.FUENTES[x.letra]) k.letra = x.letra;
    if (HEX.test(x.tinta || "")) k.tinta = x.tinta;
    k.lugar = x.lugar === "pecho" ? "pecho" : "centro";
    k.tamano = Math.max(0.4, Math.min(1, Number(x.tamano) || 0.85));
    return k;
  }
  const primero = TALLER.find((p) => !p.agotado) || TALLER[0] || null;
  let editando = "";
  const nuevoEstudio = (p) => ({ id: p ? p.id : "", color: p ? p.colores[0].id : "", color2: p && p.colores2[0] ? p.colores2[0].id : "", cara: "frente", caras: { frente: caraNueva(), espalda: caraNueva() }, tallas: {}, cant: 1, nota: "" });
  let estudio = nuevoEstudio(primero);
  const conAlgo = (k) => !!(k.img || k.arte || k.propia || k.lineas[0].trim() || k.lineas[1].trim());

  // Lo que hay que dibujar de un lado del diseño del cliente
  function dibujoCara(p, l, cara, op) {
    const k = l.caras[cara], im = k.img && IMAGENES.get(k.img), sinNada = !conAlgo(k), faltaImg = k.img && !im;
    return A.svg(Object.assign({
      tipo: p.tipo, color: color(l.color).hex, color2: l.color2 ? color(l.color2).hex : "", cara, libre: true,
      arte: k.img ? "" : k.arte, propia: k.img ? "" : k.propia, valores: k.valores,
      logo: im ? (k.sinFondo && im.limpia) || im.src : "", aspecto: im ? im.aspecto : 1,
      lineas: k.arte || k.propia ? [] : (sinNada && !(op && op.limpio)) || faltaImg ? ["Tu logo", "aquí"] : k.lineas, letra: sinNada || faltaImg ? "marcador" : k.letra, tinta: sinNada || p.D.metal ? "" : k.tinta,
      lugar: sinNada ? "centro" : k.lugar, tamano: sinNada ? 0.9 : k.tamano,
    }, op));
  }
  const dibujoDiseno = (p, col, col2, op) => A.svg(Object.assign({ tipo: p.tipo, color: color(col).hex, color2: col2 ? color(col2).hex : "", arte: p.arte, propia: p.propia, cara: p.lado, libre: true }, op));
  // Una franela con el diseño en la espalda se ve puesta en el modelo: la foto, la tela del color que se toque
  // (recortada a la franela), el estampado y la luz de los pliegues. El estampado va dos veces, debajo y encima
  // de la luz: así los pliegues lo oscurecen a medias, como la tinta de verdad
  let conModelo = (c.portada || {}).modelo !== false;
  const vaPuesto = (p) => conModelo && !!p && !p.foto && p.lado === "espalda" && (p.tipo === "franela" || p.tipo === "oversize") && !!(p.arte || p.propia);
  const telaDe = (hex) => { const l = A.luz(hex); return l < 0.03 ? A.mezclar(hex, "#ffffff", 0.1) : l < 0.09 ? A.mezclar(hex, "#ffffff", 0.07) : hex; };
  function puesto(p, col, op, caja) {
    const hex = color(col).hex, t = telaDe(hex), arte = A.estampa({ color: hex, arte: p.arte, propia: p.propia, valores: op && op.valores, uid: (op && op.uid) + "a" }), arte2 = arte.replaceAll((op && op.uid) + "a", (op && op.uid) + "b"), ya = caja && caja.querySelector(".puesto");
    if (ya) { // ya está en pantalla: solo cambian la tela y la tinta, sin volver a pedir la foto
      ya.querySelector(".puesto-tela").style.setProperty("--t", t);
      ya.querySelectorAll(".estampa-sola").forEach((x, i) => { x.outerHTML = i ? arte2 : arte; });
      if (op && op.etiqueta) ya.setAttribute("aria-label", op.etiqueta);
      return;
    }
    const html = `<span class="puesto"${op && op.etiqueta ? ` role="img" aria-label="${esc(op.etiqueta)}"` : ""}><span class="puesto-in"><img src="/t/personalizados/img/modelo.webp" alt="" width="900" height="1228" data-modelo fetchpriority="high"><i class="puesto-tela" style="--t:${t}"></i>${arte}<img class="puesto-luz" src="/t/personalizados/img/modelo-luz.webp" alt="">${arte2}</span></span>`;
    if (caja) caja.innerHTML = html;
  }
  const imagenDiseno = (p, col, op) => (p.foto ? `<img src="${esc((op && op.grande ? EU.url : chica)(p.foto))}" alt="${esc((op && op.etiqueta) || "")}"${op && op.lazy ? ' loading="lazy"' : ""}>` : dibujoDiseno(p, col, (p.colores2[0] || {}).id, op));

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const carrito = new Map();
  let serie = 0;
  const yo = memoria.datos() || {};
  const guardado = ss.leer(CLAVE) || {};
  // Una línea leída del almacenamiento o del estudio, revisada contra lo que se vende hoy
  function lineaValida(l) {
    if (!l || typeof l !== "object") return null;
    const p = articulo(l);
    if (!p || p.agotado) return null;
    const col = p.colores.some((k) => k.id === l.color) ? l.color : p.colores[0].id;
    const col2 = p.colores2.length ? (p.colores2.some((k) => k.id === l.color2) ? l.color2 : p.colores2[0].id) : "";
    const entero = (v) => Math.max(0, Math.min(TOPE, Math.floor(Number(v) || 0)));
    if (l.clase === "c") {
      const tallas = {};
      p.tallas.forEach((t) => { const q = entero((l.tallas || {})[t]); if (q) tallas[t] = q; });
      const cant = p.tallas.length ? Object.values(tallas).reduce((s, q) => s + q, 0) : entero(l.cant);
      if (!cant) return null;
      return { clase: "c", id: p.id, color: col, color2: col2, caras: { frente: caraDe((l.caras || {}).frente), espalda: caraDe((l.caras || {}).espalda) }, tallas, cant, nota: limpiar(l.nota, 200) };
    }
    const talla = p.tallas.length ? limpiar(l.talla, 10) : "";
    if (p.tallas.length && !p.tallas.includes(talla)) return null;
    const cant = entero(l.cant);
    if (!cant) return null;
    const valores = {};
    p.campos.forEach((f) => { const v = limpiar((l.valores || {})[f.clave], f.max); if (v) valores[f.clave] = v; });
    return { clase: "d", id: p.id, color: col, color2: col2, talla, valores, texto: p.pide ? limpiar(l.texto, 60) : "", cant };
  }
  const firma = (l) => (l.clase === "c" ? "c" + (++serie) + "-" + Date.now().toString(36) : ["d", l.id, l.color, l.color2, l.talla, JSON.stringify(l.valores), l.texto].join("|"));
  function meter(l) {
    const v = lineaValida(l);
    if (!v) return "";
    const k = firma(v), ya = carrito.get(k);
    if (ya) ya.cant = Math.min(TOPE, ya.cant + v.cant); else carrito.set(k, v);
    return k;
  }
  lista(guardado.lineas).forEach(meter);
  let tipo = TIPOS.some((t) => t.id === guardado.tipo) ? guardado.tipo : TIPOS.some((t) => t.id === yo.tipo) ? yo.tipo : (TIPOS[0] || {}).id || "llevar";
  let pago = guardado.pago || yo.pago || "";
  if (guardado.estudio && PROD.has(guardado.estudio.id) && !PROD.get(guardado.estudio.id).agotado) {
    const g = guardado.estudio, p = PROD.get(g.id);
    estudio = Object.assign(nuevoEstudio(p), {
      color: p.colores.some((k) => k.id === g.color) ? g.color : p.colores[0].id, color2: p.colores2.some((k) => k.id === g.color2) ? g.color2 : (p.colores2[0] || {}).id || "",
      caras: { frente: caraDe((g.caras || {}).frente), espalda: caraDe((g.caras || {}).espalda) }, nota: limpiar(g.nota, 200), cant: Math.max(1, Math.min(TOPE, Math.floor(Number(g.cant) || 1))),
    });
    p.tallas.forEach((t) => { const q = Math.floor(Number((g.tallas || {})[t]) || 0); if (q > 0) estudio.tallas[t] = Math.min(TOPE, q); });
  }
  const guardar = () => ss.poner(CLAVE, { lineas: [...carrito.values()], tipo, pago, estudio });

  const lineas = () => [...carrito].map(([k, l]) => ({ k, l, p: articulo(l) })).filter((x) => x.p);
  const cuenta = () => lineas().reduce((s, x) => s + x.l.cant, 0);
  const piezasDe = (clase, id, sin) => lineas().reduce((s, x) => s + (x.k !== sin && x.l.clase === clase && x.l.id === id ? x.l.cant : 0), 0);
  const extraEspalda = (p, caras) => (p.D.caras && conAlgo(caras.espalda) ? p.espalda : 0);
  const unidad = (x) => redondear(precioPara(x.p, piezasDe(x.l.clase, x.l.id)) + (x.l.clase === "c" ? extraEspalda(x.p, x.l.caras) : 0));
  const subtotal = () => redondear(lineas().reduce((s, x) => s + x.l.cant * unidad(x), 0));
  const esDelivery = () => tipo === "delivery";
  const delivery = () => (esDelivery() && cuenta() ? EU.costoDelivery(subtotal()) : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => redondear(subtotal() - descuento().monto + delivery());
  const piezas = (q) => q + (q === 1 ? " pieza" : " piezas");

  /* ───────── Portada ───────── */
  const portada = c.portada || {};
  $("#nombre").textContent = sitio.nombre;
  const logo = chica(n.logo);
  if (logo) {
    const im = document.createElement("img");
    im.className = "logo"; im.id = "logo"; im.src = logo; im.alt = "Logo de " + sitio.nombre; im.setAttribute("data-eu-logo", "");
    $("#logo").replaceWith(im);
  } else $("#logo").textContent = (sitio.nombre || "").trim().charAt(0);
  const renglones = lista(portada.titulo).map((t) => limpiar(t, 18)).filter(Boolean).slice(0, 3);
  $("#titular").innerHTML = (renglones.length ? renglones : ["Diseña.", "Estampa.", "Lúcelo."]).map((t) => `<span>${esc(tr(t))}</span>`).join("");
  $("#cartel-p").textContent = limpiar(portada.texto, 180);
  $("#cartel-p").hidden = !limpiar(portada.texto, 180);
  // El titular llena el ancho de su columna con el renglón más largo, sin pasarse de alto
  function ajustarTitular() {
    const t = $("#titular"), sps = [...t.children];
    t.style.fontSize = "100px";
    const largo = Math.max(1, ...sps.map((s) => { s.style.maxWidth = "none"; const w = s.offsetWidth; s.style.maxWidth = ""; return w; }));
    const ancha = innerWidth >= 900, tope = ancha ? Math.min(190, (innerHeight - 330) / sps.length) : Math.min(150, innerHeight * 0.36 / sps.length);
    t.style.fontSize = Math.max(38, Math.min(tope, (t.clientWidth * (ancha ? 0.97 : 0.985) / largo) * 100)).toFixed(1) + "px";
  }
  const ventajas = lista(portada.letreros).map((t) => limpiar(t, 40)).filter(Boolean).slice(0, 4);
  $("#ventajas").innerHTML = ventajas.map((t) => `<li>${iconoDe(t)}<span>${esc(tr(t))}</span></li>`).join("");
  $("#ventajas").hidden = !ventajas.length;
  $("#stickers").outerHTML = lista(portada.stickers).map((t) => limpiar(t, 34)).filter(Boolean).slice(0, 3).map((t) => `<b class="sticker">${tr(t).split(/(?<=[.!?]) /).map((x) => `<span>${esc(x)}</span>`).join("")}</b>`).join("");
  const estrella = DISENO.get(String(portada.estrella)) || DISENOS.find((p) => !p.agotado) || DISENOS[0] || null;
  const fotoPortada = EU.url(portada.foto);
  const colorDe = new Map(DISENOS.map((p) => [p.id, p.colores[0].id])); // el color que se ve en cada tarjeta
  function pintarEstrella() {
    const caja = $("#estrella");
    if (!estrella && !fotoPortada) { $("#escena").hidden = true; return; }
    const enModelo = !fotoPortada && vaPuesto(estrella);
    $("#escena").classList.toggle("con-modelo", enModelo);
    if (enModelo) puesto(estrella, colorDe.get(estrella.id), { uid: "estrella" }, caja);
    else caja.innerHTML = fotoPortada ? `<img src="${esc(fotoPortada)}" alt="" fetchpriority="high">` : estrella.foto ? `<img src="${esc(estrella.foto)}" alt="" fetchpriority="high">` : dibujoDiseno(estrella, colorDe.get(estrella.id), (estrella.colores2[0] || {}).id, { uid: "estrella" });
    if (!estrella) { caja.disabled = true; $("#escena-pie").hidden = true; $("#escena-precio").hidden = true; return; }
    caja.setAttribute("aria-label", tr("Ver") + ": " + estrella.nombre);
    const pinta = !fotoPortada && !estrella.foto && estrella.colores.length > 1;
    $("#escena-pie").hidden = !pinta;
    $("#estrella-colores").innerHTML = pinta ? muestras(estrella.colores.slice(0, 6), colorDe.get(estrella.id), "estrella") : "";
    $("#escena-precio").innerHTML = `<b>${esc(estrella.nombre)}</b> <span class="num">${esc(estrella.precio ? usd(estrella.precio) : "")}</span><button type="button" data-ver="${esc(estrella.id)}">${tr(estrella.agotado ? "Verlo" : "Lo quiero")}</button>`;
  }
  // Si la foto del modelo no carga, vuelve el dibujo
  document.addEventListener("error", (e) => { if (conModelo && e.target.matches && e.target.matches("[data-modelo]")) { conModelo = false; pintarEstrella(); if (F && !$("#ficha").hidden) pintarFichaVista(); } }, true);
  const muestras = (cols, sel, dato) => cols.map((k) => `<button class="muestra" type="button" style="--c:${k.hex}" data-color="${esc(k.id)}" data-de="${esc(dato)}" aria-pressed="${k.id === sel}" aria-label="${esc(tr(k.nombre || "Color"))}" title="${esc(tr(k.nombre || "Color"))}"></button>`).join("");

  /* ───────── Los diseños ───────── */
  const SELLO = { nuevo: "Nuevo", vendido: "Más vendido", limitada: "Limitada", agotado: "Agotado" };
  const MUESTRA = 12;
  let filtro = "", todos = false;
  const grupos = (() => {
    const g = A.GRUPOS.map(([id, nombre, tipos]) => ({ id, nombre, tipos })).filter((x) => DISENOS.some((p) => x.tipos.includes(p.tipo)));
    if (g.length > 1) return g;
    const t = [...new Set(DISENOS.map((p) => p.tipo))]; // un solo grupo: se filtra por producto (medalla, trofeo, placa)
    return t.length > 1 ? t.map((x) => ({ id: x, nombre: A.DIBUJOS[x].nombre, tipos: [x] })) : [];
  })();
  function pintarFiltros() {
    $("#filtros").hidden = grupos.length < 2;
    $("#filtros").innerHTML = [{ id: "", nombre: "Todos" }].concat(grupos).map((g) => `<button class="filtro" type="button" data-filtro="${esc(g.id)}" aria-pressed="${g.id === filtro}">${esc(tr(g.nombre))}</button>`).join("");
  }
  function piezaHTML(p) {
    const sello = p.agotado ? "agotado" : p.sello, col = colorDe.get(p.id), esc1 = p.escalas[p.escalas.length - 1];
    const cols = p.colores.length > 1 && !p.foto ? muestras(p.colores.slice(0, 5), col, p.id) + (p.colores.length > 5 ? `<span class="mas-colores num">+${p.colores.length - 5}</span>` : "") : "";
    return `<article class="pieza${p.agotado ? " fuera" : ""}" data-pieza="${esc(p.id)}">
      <button class="pieza-ver" type="button" data-ver="${esc(p.id)}" aria-label="${esc(tr("Ver") + ": " + p.nombre)}">${imagenDiseno(p, col, { uid: "t" + DISENOS.indexOf(p), lazy: true })}${sello ? `<span class="esquina ${sello}"><span>${tr(SELLO[sello])}</span></span>` : ""}</button>
      <h3>${esc(p.nombre)}</h3><p class="clase">${nombreTipo(p) === p.nombre ? "" : esc(tr(nombreTipo(p)))}</p>
      <p class="precio">${p.precio ? esc(usd(p.precio)) : ""}${esc1 && !p.agotado ? `<small>${esc(tr(esc1[0] + " o más: " + usd(esc1[1]) + " c/u"))}</small>` : ""}</p>
      <div class="muestras" role="group" aria-label="${tr("Color")}"${cols ? "" : ' style="min-height:0;margin:6px 0 8px"'}>${cols}</div>
      <button class="agregar" type="button" data-agregar="${esc(p.id)}"${p.agotado ? " disabled" : ""} aria-label="${esc(tr(p.agotado ? "Agotado" : "Agregar") + ": " + p.nombre)}">${tr(p.agotado ? "Agotado" : "Agregar")}</button></article>`;
  }
  function pintarDisenos() {
    const g = grupos.find((x) => x.id === filtro);
    const l = DISENOS.filter((p) => !g || g.tipos.includes(p.tipo)).sort((a, b) => a.agotado - b.agotado);
    const ver = todos || l.length <= MUESTRA + 2 ? l : l.slice(0, MUESTRA);
    $("#grilla").innerHTML = ver.map(piezaHTML).join("");
    if (!l.length) $("#grilla").outerHTML = `<p class="vacio-lista" id="grilla">${tr("Pronto pondremos aquí nuestros diseños. Mientras tanto, crea el tuyo.")}</p>`;
    $("#ver-mas").hidden = ver.length === l.length;
    $("#ver-mas").textContent = tr("Ver los " + l.length + " diseños");
  }
  function pintarColorTarjeta(id, col, boton) {
    const p = DISENO.get(id);
    if (!p) return;
    colorDe.set(id, col);
    const art = document.querySelector(`[data-pieza="${CSS.escape(id)}"]`);
    if (art && !p.foto) {
      art.querySelector(".pieza-ver .dibujo").outerHTML = imagenDiseno(p, col, { uid: "t" + DISENOS.indexOf(p) });
      art.querySelectorAll(".muestra").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.color === col)));
    }
    if (estrella && estrella.id === id) { $("#escena").classList.remove("estampando"); const enfocada = boton && boton.dataset.de === "estrella"; pintarEstrella(); if (enfocada) { const b = $(`#estrella-colores [data-color="${CSS.escape(col)}"]`); if (b) b.focus({ preventScroll: true }); } }
  }

  /* ───────── La ficha de un diseño ───────── */
  let F = null; // { p, color, color2, talla, valores, texto, cant }
  const escalasHTML = (p, cant) => (p.escalas.length ? [[1, p.precio]].concat(p.escalas).map((e, i, t) => { const va = cant >= e[0] && (!t[i + 1] || cant < t[i + 1][0]); return `<li${va ? ' class="va"' : ""}><span>${esc(tr(i ? "Desde " + e[0] : "1 pieza"))}</span><b>${esc(usd(e[1]))}</b></li>`; }).join("") : "");
  function pintarFichaVista() {
    const { p } = F;
    const ver = $("#ficha-ver"), op = { uid: "ficha", valores: F.valores, etiqueta: p.nombre + ", " + tr(color(F.color).nombre) };
    if (vaPuesto(p)) { if (ver.dataset.de !== p.id) ver.innerHTML = ""; puesto(p, F.color, op, ver); }
    else ver.innerHTML = p.foto ? `<img src="${esc(p.foto)}" alt="${esc(p.nombre)}">` : dibujoDiseno(p, F.color, F.color2, op);
    ver.dataset.de = p.id;
  }
  function pintarFichaPrecio() {
    const { p } = F, cant = F.cant + piezasDe("d", p.id), u = precioPara(p, cant), bs = EU.tasa() > 0 ? EU.bs(u * F.cant) : "";
    $("#f-precio").innerHTML = `${esc(p.precio ? usd(u) : "")}<small>${esc([tr("cada una"), bs].filter(Boolean).join(", "))}</small>`;
    $("#f-escalas").innerHTML = escalasHTML(p, cant);
    $("#f-cant").value = F.cant;
    $("#f-agregar").textContent = p.agotado ? tr("Agotado") : tr("Agregar") + " " + usd(redondear(u * F.cant));
  }
  function abrirFicha(id) {
    const p = DISENO.get(id);
    if (!p) return;
    F = { p, color: colorDe.get(id) || p.colores[0].id, color2: (p.colores2[0] || {}).id || "", talla: p.tallas.length === 1 ? p.tallas[0] : "", valores: {}, texto: "", cant: 1 };
    $("#ficha-t").textContent = p.nombre;
    const campo = (idc, etiqueta, ph, max, attrs) => `<div class="campo"><label for="${idc}">${esc(tr(etiqueta))}</label><input type="text" id="${idc}" maxlength="${max}" autocomplete="off" placeholder="${esc(tr("Ej: " + ph))}"${attrs}></div>`;
    $("#ficha-datos").innerHTML = `
      ${p.desc ? `<p class="desc" style="margin:0">${esc(p.desc)}</p>` : ""}
      <p class="ficha-precio" id="f-precio" aria-live="polite"></p>
      ${p.colores.length > 1 || p.colores[0].nombre ? `<div><span class="bloque-t">${tr("Color")}: <span id="f-color-n"></span></span><div class="muestras" id="f-colores" role="group" aria-label="${tr("Color")}">${muestras(p.colores, F.color, "ficha")}</div></div>` : ""}
      ${p.colores2.length ? `<div><span class="bloque-t">${tr(SEGUNDO[p.tipo])}: <span id="f-color2-n"></span></span><div class="muestras" id="f-colores2" role="group" aria-label="${tr(SEGUNDO[p.tipo])}">${muestras(p.colores2, F.color2, "ficha2")}</div></div>` : ""}
      ${p.tallas.length ? `<div><span class="bloque-t">${tr("Talla")}</span><div class="chips-t" id="f-tallas" role="group" aria-label="${tr("Talla")}">${p.tallas.map((t) => `<button type="button" data-talla="${esc(t)}" aria-pressed="${t === F.talla}">${esc(t)}</button>`).join("")}</div></div>` : ""}
      ${p.campos.map((f) => campo("f-c-" + f.clave, f.etiqueta, f.defecto, f.max, ` data-campo="${f.clave}"${f.solo ? ' inputmode="numeric"' : ""}`)).join("")}
      ${p.pide ? `<div class="campo"><label for="f-texto">${esc(p.pide)}</label><input type="text" id="f-texto" maxlength="60" autocomplete="off"></div>` : ""}
      <ul class="escalas" id="f-escalas"></ul>
      <div style="display:grid;gap:10px"><p class="error" id="f-error" role="alert" hidden></p>
      <div class="ficha-pie"><div class="paso"><button type="button" data-paso="ficha" data-d="-1" aria-label="${tr("Una menos")}">−</button><input type="number" inputmode="numeric" id="f-cant" min="1" max="${TOPE}" value="1" aria-label="${tr("Cantidad")}"><button type="button" data-paso="ficha" data-d="1" aria-label="${tr("Una más")}">+</button></div>
      <button class="btn btn-negro" type="button" id="f-agregar"${p.agotado ? " disabled" : ""}></button></div>
      ${TALLER.length ? `<button class="enlace" type="button" id="f-crea">${tr("¿Lo quieres con tu logo? Créalo a tu manera")}</button>` : ""}</div>`;
    pintarFichaVista(); pintarFichaPrecio(); nombresFicha();
    abrir($("#ficha"), $("#velo-ficha"));
  }
  function nombresFicha() {
    if ($("#f-color-n")) $("#f-color-n").textContent = tr(color(F.color).nombre);
    if ($("#f-color2-n")) $("#f-color2-n").textContent = tr(color(F.color2).nombre);
  }
  function agregarFicha() {
    const { p } = F, err = $("#f-error");
    const falla = (t, el) => { err.textContent = tr(t); err.hidden = false; if (el) el.focus(); };
    if (p.tallas.length && !F.talla) return falla("Elige una talla.", $("#f-tallas button"));
    const vacio = p.campos.find((f) => !limpiar(F.valores[f.clave], f.max));
    if (vacio) return falla("Completa: " + vacio.etiqueta, document.getElementById("f-c-" + vacio.clave));
    if (p.pide && !limpiar(F.texto, 60)) return falla("Completa: " + p.pide, $("#f-texto"));
    meter({ clase: "d", id: p.id, color: F.color, color2: F.color2, talla: F.talla, valores: F.valores, texto: F.texto, cant: F.cant });
    guardar();
    // Con nombre o número: se queda abierta para agregar el siguiente (un uniforme, una lista de invitados)
    if (p.campos.length || p.pide) {
      F.valores = {}; F.texto = "";
      $("#ficha-datos").querySelectorAll("input[type=text]").forEach((i) => { i.value = ""; });
      F.cant = 1; pintarFichaVista(); pintarFichaPrecio();
      toast(tr("Agregado. Puedes sumar otro nombre."));
    } else { cerrar($("#ficha"), $("#velo-ficha")); toast(tr("Agregado al pedido")); }
    EU.mascotaBrinca();
    actualizar(true);
  }

  /* ───────── Crea el tuyo ───────── */
  const prodEstudio = () => PROD.get(estudio.id);
  const caraActual = () => estudio.caras[estudio.cara];
  const cantEstudio = () => { const p = prodEstudio(); return p.tallas.length ? p.tallas.reduce((s, t) => s + (estudio.tallas[t] || 0), 0) : estudio.cant; };
  function cuentaEstudio() {
    const p = prodEstudio(), q = cantEstudio(), enPedido = piezasDe("c", p.id, editando), u = redondear(precioPara(p, Math.max(1, q + enPedido)) + extraEspalda(p, estudio.caras));
    return { p, q, enPedido, u, total: redondear(u * q), lista: redondear((p.precio + extraEspalda(p, estudio.caras)) * q) };
  }
  let cuadro = 0;
  const pintarVista = () => { cancelAnimationFrame(cuadro); cuadro = requestAnimationFrame(pintarVistaYa); };
  function pintarVistaYa() {
    const p = prodEstudio();
    $("#vista").innerHTML = dibujoCara(p, estudio, estudio.cara, { uid: "vista", etiqueta: tr("Así va quedando") + ": " + tr(p.nombre) + ", " + tr(color(estudio.color).nombre) });
    $("#v-nombre").textContent = tr(p.nombre);
    $("#v-color").textContent = [tr(color(estudio.color).nombre), estudio.color2 ? tr(SEGUNDO[p.tipo]) + " " + tr(color(estudio.color2).nombre).toLowerCase() : ""].filter(Boolean).join(", ");
  }
  const carasHTML = (p, extra) => [["frente", "Adelante"], ["espalda", "Atrás"]].map(([id, t]) => `<button type="button" data-cara="${id}" aria-pressed="${estudio.cara === id}">${tr(t)}${extra && id === "espalda" && p.espalda ? ` +${esc(usd(p.espalda))}` : ""}</button>`).join("");
  function pintarCaras() {
    const p = prodEstudio();
    $("#caras").hidden = !p.D.caras;
    $("#caras").innerHTML = p.D.caras ? carasHTML(p) : "";
    $("#c-caras2").innerHTML = p.D.caras ? `<div class="seg2" role="group" aria-label="${tr("Lado del estampado")}" style="margin-bottom:16px">${carasHTML(p, true)}</div>` : "";
  }
  function pintarProductos() {
    $("#prods").innerHTML = TALLER.map((p, i) => `<button class="prod" type="button" data-prod="${esc(p.id)}" aria-pressed="${p.id === estudio.id}"${p.agotado ? " disabled" : ""}>${A.svg({ tipo: p.tipo, color: p.colores[0].hex, color2: (p.colores2[0] || {}).hex, uid: "pr" + i })}<b>${esc(tr(p.nombre))}</b><small>${p.agotado ? tr("No disponible") : esc(tr("Desde " + usd(p.escalas.length ? p.escalas[p.escalas.length - 1][1] : p.precio)))}</small></button>`).join("");
  }
  function pintarColores() {
    const p = prodEstudio();
    $("#c-colores").innerHTML = muestras(p.colores, estudio.color, "crea");
    $("#c-color-n").innerHTML = `${esc(tr(color(estudio.color).nombre))} ${p.nota ? `<span>${esc(tr(p.nota))}</span>` : ""}`;
    $("#c-cinta").innerHTML = p.colores2.length ? `<p class="cinta-t">${tr(p.tipo === "placa" ? "Color de la chapa" : "Color de la cinta")}</p><div class="muestras" role="group" aria-label="${tr(SEGUNDO[p.tipo])}">${muestras(p.colores2, estudio.color2, "crea2")}</div>` : "";
  }
  // Los diseños de la tienda que sirven en este producto (los grabados, solo en metal)
  function artesPara(p) {
    const vistos = new Set();
    return DISENOS.filter((d) => {
      const k = d.propia || d.arte;
      if (!k || vistos.has(k) || (!d.propia && !!A.ARTES[d.arte].tintas === !!(p.D.metal && p.tipo !== "trofeo"))) return false;
      if (!d.propia && p.tipo === "trofeo") return false;
      vistos.add(k); return true;
    }).slice(0, 14);
  }
  const SUBIR = icono('<path d="M12 15.500V4M7.500 8 12 3.500 16.500 8M4 14.500V20h16v-5.500"/>');
  function pintarLogo() {
    const p = prodEstudio(), k = caraActual(), im = k.img && IMAGENES.get(k.img);
    let h = "";
    if (k.img) {
      h += `<div class="subido"><div class="th">${im ? `<img src="${esc((k.sinFondo && im.limpia) || im.src)}" alt="">` : ""}</div><div><b>${esc(im ? im.nombre : tr("Vuelve a subir tu logo"))}</b><small>${tr("No se sube a internet: lo mandas tú por WhatsApp.")}</small></div><button class="quitar" type="button" data-quitar-img>${tr("Quitar")}</button></div>`;
      if (im && (im.puede || im.limpia)) h += `<div class="seg2" style="margin-top:12px"><button type="button" data-fondo aria-pressed="${k.sinFondo}">${tr(k.sinFondo ? "Fondo quitado" : "Quitarle el fondo")}</button><button type="button" data-subir>${tr("Cambiar imagen")}</button></div>`;
    } else if (k.arte || k.propia) {
      h += `<div class="subido"><div class="th">${dibujoArte(k.arte, k.propia, p, 0)}</div><div><b>${esc(tr("Diseño de la tienda"))}</b><small>${tr("Lo estampamos en el producto que elegiste.")}</small></div><button class="quitar" type="button" data-quitar-arte>${tr("Quitar")}</button></div>`;
    } else {
      h += `<button class="subir" type="button" data-subir>${SUBIR}<span><b>${tr("Subir mi logo o foto")}</b><small>${tr("PNG, JPG o una foto de tu teléfono.")}</small></span></button>`;
      const l = artesPara(p);
      if (l.length) h += `<p class="o-usa">${tr("O usa uno de nuestros diseños")}</p><div class="usa-l">${l.map((d, i) => `<button type="button" data-usar="${esc(d.id)}" aria-pressed="false" aria-label="${esc(tr("Usar") + ": " + d.nombre)}">${dibujoArte(d.arte, d.propia, p, i + 1)}</button>`).join("")}</div>`;
    }
    if (conAlgo(k) && !(k.arte || k.propia)) {
      if (p.D.caras && estudio.cara === "frente") h += `<div class="seg2" role="group" aria-label="${tr("Dónde va")}" style="margin-top:16px"><button type="button" data-lugar="centro" aria-pressed="${k.lugar !== "pecho"}">${tr("Grande al centro")}</button><button type="button" data-lugar="pecho" aria-pressed="${k.lugar === "pecho"}">${tr("Pequeño en el pecho")}</button></div>`;
      h += `<div class="regla-tam"><label for="c-tam">${tr("Tamaño")}</label><input type="range" id="c-tam" min="40" max="100" step="5" value="${Math.round(k.tamano * 100)}"></div>`;
    }
    $("#c-logo").innerHTML = h;
  }
  function dibujoArte(arte, propia, p, i) {
    if (propia) return `<img src="${esc(chica(propia))}" alt="" loading="lazy">`;
    const a = A.ARTES[arte];
    if (!a) return "";
    const t = a.tintas ? { a: a.tintas.claro[0], b: a.tintas.claro[1], c: a.tintas.claro[2] || a.tintas.claro[1] } : { a: "#4A3B14", b: "#4A3B14", c: "#4A3B14" };
    return `<svg class="dibujo" viewBox="-14 -14 ${a.caja[0] + 28} ${a.caja[1] + 28}" aria-hidden="true">${a.dibujar(t, A.valoresDe(a, {}), "ar" + i)}</svg>`;
  }
  function pintarTextos() {
    const p = prodEstudio(), k = caraActual(), arte = k.arte && A.ARTES[k.arte];
    const tienda = !!(k.arte || k.propia), campos = arte ? arte.campos || [] : [];
    const caja = $("#c-textos");
    $("#c-textos-sub").textContent = tr(tienda ? (campos.length ? "Este diseño lleva estos datos:" : "Este diseño ya trae su texto. Si quieres escribir el tuyo, quítalo arriba.") : p.D.metal ? "Va grabado del color del metal." : p.D.caras ? (estudio.cara === "espalda" ? "Van atrás, debajo del logo si subiste uno." : "Van adelante, debajo del logo si subiste uno.") : "Van debajo del logo si subiste uno.");
    caja.hidden = tienda;
    $("#c-campos").hidden = !campos.length;
    $("#c-campos").innerHTML = campos.map((f) => `<div class="campo"><label for="c-c-${f.clave}">${esc(tr(f.etiqueta))}</label><input type="text" id="c-c-${f.clave}" data-campo-crea="${f.clave}" maxlength="${f.max}" autocomplete="off"${f.solo ? ' inputmode="numeric"' : ""} value="${esc(k.valores[f.clave] || "")}" placeholder="${esc(tr("Ej: " + f.defecto))}"></div>`).join("");
    $("#c-l1").value = k.lineas[0]; $("#c-l2").value = k.lineas[1];
    $("#c-letras").innerHTML = Object.entries(A.FUENTES).map(([id, f]) => `<button type="button" data-letra="${id}" aria-pressed="${k.letra === id}" style="font-family:'${f.familia}';${f.mayus ? "text-transform:uppercase;" : ""}${id === "clasica" ? "font-weight:700" : "font-weight:400"}">${esc(tr(f.nombre))}</button>`).join("");
    $("#c-tintas").innerHTML = p.D.metal ? "" : `<p class="cinta-t">${tr("Color de la letra")}</p><div class="muestras" role="group" aria-label="${tr("Color de la letra")}">${TINTAS.map(([h, nom]) => `<button class="muestra" type="button" style="--c:${h}" data-tinta="${h}" aria-pressed="${(k.tinta || (A.oscuro(color(estudio.color).hex) ? "#FFFFFF" : "#141414")) === h}" aria-label="${esc(tr(nom))}" title="${esc(tr(nom))}"></button>`).join("")}</div>`;
  }
  const pasoHTML = (dato, val, etiqueta, min) => `<div class="paso"><button type="button" data-paso="${esc(dato)}" data-d="-1" aria-label="${esc(tr("Una menos") + (etiqueta ? ": " + etiqueta : ""))}">−</button><input type="number" inputmode="numeric" min="${min}" max="${TOPE}" value="${val}" data-cant="${esc(dato)}" aria-label="${esc(tr("Cantidad") + (etiqueta ? ": " + etiqueta : ""))}"><button type="button" data-paso="${esc(dato)}" data-d="1" aria-label="${esc(tr("Una más") + (etiqueta ? ": " + etiqueta : ""))}">+</button></div>`;
  function pintarCantidades() {
    const p = prodEstudio();
    $("#c-cant").innerHTML = p.tallas.length ? `<div class="tallas">${p.tallas.map((t) => `<div class="talla-f"><b>${esc(t)}</b>${pasoHTML("t:" + t, estudio.tallas[t] || 0, t, 0)}</div>`).join("")}</div>` : `<div style="max-width:220px;display:grid">${pasoHTML("cant", estudio.cant, "", 1)}</div>`;
  }
  function pintarCuenta() {
    const k = cuentaEstudio();
    $("#v-total").textContent = usd(k.q ? k.total : k.u);
    $("#c-total").textContent = usd(k.total);
    $("#c-res").textContent = k.q ? tr(piezas(k.q) + " a " + usd(k.u) + " cada una") : tr("Pon cuántas quieres de cada talla");
    $("#c-escalas").innerHTML = escalasHTML(k.p, k.q + k.enPedido);
    const sig = k.p.escalas.find((e) => e[0] > k.q + k.enPedido), ah = redondear(k.lista - k.total);
    const aviso = ah > 0 ? "Te ahorras " + usd(ah) + " por la cantidad" : sig && k.q > 0 && sig[0] - k.q - k.enPedido <= 3 ? "Con " + piezas(sig[0] - k.q - k.enPedido) + " más, cada una baja a " + usd(redondear(sig[1] + extraEspalda(k.p, estudio.caras))) : "";
    $("#c-ahorro").textContent = tr(aviso); $("#c-ahorro").hidden = !aviso;
    $("#c-agregar").textContent = tr(editando ? "Guardar los cambios" : "Agregar a mi pedido");
  }
  function pintarEstudio() {
    if (!TALLER.length) return;
    pintarProductos(); pintarCaras(); pintarColores(); pintarLogo(); pintarTextos(); pintarCantidades(); pintarCuenta(); pintarVistaYa();
    $("#c-nota").value = estudio.nota;
  }
  const cambioEstudio = () => { $("#c-error").hidden = true; pintarVista(); pintarCuenta(); guardarLuego(); };
  let espera;
  const guardarLuego = () => { clearTimeout(espera); espera = setTimeout(guardar, 250); };
  function elegirProducto(id) {
    const p = PROD.get(id);
    if (!p || p.agotado) return;
    const antes = prodEstudio();
    estudio.id = id;
    if (!p.colores.some((k) => k.id === estudio.color)) estudio.color = p.colores[0].id;
    estudio.color2 = p.colores2.length ? (p.colores2.some((k) => k.id === estudio.color2) ? estudio.color2 : p.colores2[0].id) : "";
    if (!p.D.caras) { estudio.cara = "frente"; estudio.caras.espalda = caraNueva(); }
    // Un diseño de tela no va grabado en metal, ni al revés
    ["frente", "espalda"].forEach((s) => { const k = estudio.caras[s]; if (k.arte && !artesPara(p).some((d) => d.arte === k.arte)) { k.arte = ""; k.valores = {}; } });
    if (antes && antes.tallas.length && !p.tallas.length) estudio.cant = Math.max(1, cantAntes(antes));
    const t = {}; p.tallas.forEach((x) => { if (estudio.tallas[x]) t[x] = estudio.tallas[x]; }); estudio.tallas = t;
    const foco = document.activeElement && document.activeElement.dataset.prod;
    pintarEstudio(); guardar();
    if (foco) { const b = $(`[data-prod="${CSS.escape(id)}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  const cantAntes = (p) => p.tallas.reduce((s, t) => s + (estudio.tallas[t] || 0), 0);
  function irAlEstudio(tipoP, col) {
    const p = TALLER.find((x) => x.tipo === tipoP && !x.agotado) || primero;
    if (!p) return;
    if (p.id !== estudio.id) elegirProducto(p.id);
    if (col && p.colores.some((k) => k.id === col)) { estudio.color = col; pintarColores(); pintarTextos(); }
    cambioEstudio();
    $("#crea").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" });
  }
  async function subir(archivo) {
    if (!archivo) return;
    const falla = (t) => { $("#c-error").textContent = tr(t); $("#c-error").hidden = false; toast(tr(t)); };
    if (!/^image\//.test(archivo.type) || archivo.size > 30 * 1024 * 1024) return falla("Esa imagen no se puede abrir. Prueba con un JPG o PNG.");
    let im;
    try { im = await leerImagen(archivo); } catch (_) { return falla("Esa imagen no se puede abrir. Prueba con un JPG o PNG."); }
    const id = "i" + Date.now().toString(36) + (++serie), k = caraActual();
    IMAGENES.set(id, im);
    Object.assign(k, { img: id, arte: "", propia: "", valores: {}, sinFondo: false });
    if (im.puede) { try { im.limpia = await quitarFondo(im); k.sinFondo = true; } catch (_) { im.puede = false; } }
    guardarImagenes();
    pintarLogo(); pintarTextos(); cambioEstudio();
  }
  function agregarEstudio() {
    const p = prodEstudio(), falla = (t, el) => { $("#c-error").textContent = tr(t); $("#c-error").hidden = false; if (el) { el.scrollIntoView({ block: "center", behavior: EU.reducido ? "auto" : "smooth" }); el.focus({ preventScroll: true }); } };
    if (p.agotado) return falla("Este producto no está disponible por ahora. Elige otro.");
    if (!cantEstudio()) return falla("Pon cuántas quieres de cada talla.", $("#c-cant input"));
    const k = estudio.caras;
    if (!conAlgo(k.frente) && !(p.D.caras && conAlgo(k.espalda)) && !limpiar(estudio.nota, 200)) return falla("Sube tu logo, escribe un texto o cuéntanos en la nota qué quieres.", $("#c-logo button"));
    const copia = JSON.parse(JSON.stringify({ clase: "c", id: p.id, color: estudio.color, color2: estudio.color2, caras: k, tallas: estudio.tallas, cant: estudio.cant, nota: estudio.nota }));
    if (editando && carrito.has(editando)) { const v = lineaValida(copia); if (v) carrito.set(editando, v); }
    else meter(copia);
    editando = "";
    estudio = Object.assign(nuevoEstudio(p), { color: estudio.color, color2: estudio.color2 });
    guardar(); guardarImagenes(); pintarEstudio();
    EU.mascotaBrinca();
    actualizar(true);
    abrirPedido();
  }
  function editarLinea(k) {
    const l = carrito.get(k);
    if (!l || l.clase !== "c") return;
    editando = k;
    estudio = Object.assign({ cara: "frente" }, JSON.parse(JSON.stringify(l)));
    if (!conAlgo(estudio.caras.frente) && conAlgo(estudio.caras.espalda)) estudio.cara = "espalda";
    cerrarPedido();
    pintarEstudio();
    setTimeout(() => $("#crea").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" }), 60);
  }

  /* ───────── El boceto (una imagen para mandar por el chat) ───────── */
  const FUENTE64 = {};
  const aDatos = (blob) => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = mal; r.readAsDataURL(blob); });
  async function conFuentes(svg) {
    let css = "";
    for (const f of Object.values(A.FUENTES)) {
      if (!svg.includes("'" + f.familia + "'")) continue;
      if (!FUENTE64[f.archivo]) FUENTE64[f.archivo] = await fetch("/t/personalizados/fuentes/" + f.archivo + ".woff2").then((r) => r.blob()).then(aDatos);
      css += `@font-face{font-family:"${f.familia}";src:url(${FUENTE64[f.archivo]}) format("woff2");font-weight:${f.archivo === "cinzel" ? 700 : 400}}`;
    }
    // Las imágenes de la tienda se meten dentro del dibujo; las que no se puedan leer se quitan
    for (const u of [...new Set([...svg.matchAll(/<image href="([^"]+)"/g)].map((m) => m[1]))]) {
      if (u.startsWith("data:")) continue;
      let d = "";
      try { d = await fetch(u.replace(/&amp;/g, "&")).then((r) => (r.ok ? r.blob() : Promise.reject())).then(aDatos); } catch (_) { /* sin esa imagen */ }
      svg = svg.split(`href="${u}"`).join(`href="${d}"`);
    }
    return svg.replace("<svg ", '<svg width="1000" height="1120" ').replace(/(<svg [^>]*>)/, `$1<style>${css}</style>`);
  }
  async function hacerBoceto(l, p, cod) {
    const lados = p.D.caras && conAlgo(l.caras.espalda) ? (conAlgo(l.caras.frente) ? ["frente", "espalda"] : ["espalda"]) : ["frente"];
    const ims = [];
    for (const s of lados) ims.push(await cargar("data:image/svg+xml;charset=utf-8," + encodeURIComponent(await conFuentes(dibujoCara(p, l, s, { uid: "bo" + s, limpio: true })))));
    try { await Promise.all([document.fonts.load("60px 'P Anton'"), document.fonts.load("600 30px Chivo")]); } catch (_) { /* con la letra que haya */ }
    const cv = document.createElement("canvas"), W = cv.width = 1080, H = cv.height = 1350, x = cv.getContext("2d");
    const letra = (t, tam, max) => { x.font = `${tam}px 'P Anton', Impact, sans-serif`; while (tam > 20 && x.measureText(t).width > max) { tam -= 2; x.font = `${tam}px 'P Anton', Impact, sans-serif`; } };
    const lima = getComputedStyle(document.documentElement).getPropertyValue("--marcador").trim() || "#D4F53C";
    const pintar = () => {
      x.fillStyle = "#D9D8D3"; x.fillRect(0, 0, W, H);
      x.fillStyle = "#0A0A0A"; x.fillRect(0, 0, W, 124); x.fillRect(0, H - 246, W, 246);
      x.fillStyle = "#fff"; x.textBaseline = "alphabetic"; x.textAlign = "left"; letra(sitio.nombre.toUpperCase(), 60, 700); x.fillText(sitio.nombre.toUpperCase(), 48, 86);
      x.fillStyle = lima; x.textAlign = "right"; letra("BOCETO", 60, 280); x.fillText("BOCETO", W - 48, 86);
      if (ims.length > 1) ims.forEach((im, i) => x.drawImage(im, -14 + i * 540, 196, 568, 636)); else x.drawImage(ims[0], 130, 148, 820, 918);
      if (ims.length > 1) { x.fillStyle = "#0A0A0A"; x.textAlign = "center"; x.font = "700 32px Chivo, sans-serif"; x.fillText("Adelante", 270, 910); x.fillText("Atrás", 810, 910); }
      x.textAlign = "left"; x.fillStyle = "#fff";
      const tit = (p.nombre + " " + color(l.color).nombre).toUpperCase(); letra(tit, 64, 984); x.fillText(tit, 48, H - 158);
      x.font = "600 32px Chivo, sans-serif"; x.fillStyle = "#E4E2DB";
      const cant = piezas(l.cant || 1), tallas = Object.entries(l.tallas || {}).filter((t) => t[1]).map(([t, q]) => t + ": " + q).join("   ");
      x.fillText(cant + (tallas ? "   " + tallas : ""), 48, H - 100, 984);
      x.fillStyle = "#C4C2BB"; x.font = "500 27px Chivo, sans-serif";
      x.fillText((cod ? "Pedido " + cod + ". " : "") + "El tono final puede variar un poco.", 48, H - 48, 984);
    };
    pintar();
    await new Promise((ok) => setTimeout(ok, 140)); // Safari termina de cargar la letra después del primer dibujo
    pintar();
    return new Promise((ok, mal) => cv.toBlob((b) => (b ? ok(b) : mal(new Error("boceto"))), "image/jpeg", 0.9));
  }
  const nombreArchivo = (t) => (t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "boceto").slice(0, 40);
  function descargar(archivo) {
    const u = URL.createObjectURL(archivo), a = document.createElement("a");
    a.href = u; a.download = archivo.name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 20000);
  }
  async function compartirArchivos(archivos) {
    if (navigator.canShare && navigator.canShare({ files: archivos })) {
      try { await navigator.share({ files: archivos }); return "compartido"; } catch (e) { if (e && e.name === "AbortError") return "cancelado"; }
    }
    archivos.forEach((a, i) => setTimeout(() => descargar(a), i * 350));
    return "descargado";
  }
  async function guardarBoceto(boton) {
    const p = prodEstudio();
    if (!["frente", "espalda"].some((s) => conAlgo(estudio.caras[s]))) { $("#c-error").textContent = tr("Sube tu logo o escribe un texto para hacer el boceto."); $("#c-error").hidden = false; return; }
    const antes = boton.textContent;
    boton.disabled = true; boton.textContent = tr("Preparando…");
    try {
      const b = await hacerBoceto(Object.assign({}, estudio, { cant: cantEstudio() || 1 }), p, "");
      descargar(new File([b], "boceto-" + nombreArchivo(p.nombre) + ".jpg", { type: "image/jpeg" }));
      toast(tr("Boceto guardado"));
    } catch (e) { console.error(e); toast(tr("No se pudo hacer el boceto. Toma una captura de pantalla.")); }
    boton.disabled = false; boton.textContent = antes;
  }

  /* ───────── Barra fija y hoja del pedido ───────── */
  // Con el botón «Agregar a mi pedido» del estudio a la vista, la barra se aparta para no taparlo
  let cierreALaVista = false;
  if (window.IntersectionObserver) new IntersectionObserver((x) => { const antes = cierreALaVista; cierreALaVista = x[x.length - 1].isIntersecting; if (antes !== cierreALaVista) $("#barra").classList.toggle("fuera", !cuenta() || cierreALaVista); }, { rootMargin: "0px 0px -20px 0px" }).observe($("#c-agregar"));
  function pintarBarra(saltar) {
    const u = cuenta(), falta = u && GRATIS > 0 ? envio.faltaParaGratis(subtotal()) : 0;
    $("#cuenta").textContent = u; $("#bolsa-n").textContent = u; $("#bolsa-n").hidden = !u;
    $("#barra-precio").textContent = u ? usd(total()) : "";
    $("#barra-sub").textContent = !u ? "" : tr(falta > 0 ? "Te faltan " + usd(falta) + " para el delivery gratis" : piezas(u) + " en tu pedido");
    $("#barra").classList.toggle("fuera", !u || cierreALaVista);
    document.body.style.paddingBottom = u && innerWidth < 900 ? "0" : "";
    $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u + ", " + usd(total()) : ""));
    $("#bolsa").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u : ""));
    if (saltar && !EU.reducido) [$("#cuenta"), $("#bolsa-n")].forEach((b) => { b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); });
  }
  const resumenCara = (k, metal) => {
    const im = k.img && IMAGENES.get(k.img), t = k.lineas.filter((x) => x.trim()).map((x) => "“" + x.trim() + "”").join(" / ");
    const d = k.arte || k.propia ? DISENOS.find((x) => (k.propia ? x.propia === k.propia : x.arte === k.arte)) : null;
    const val = k.arte ? (A.ARTES[k.arte].campos || []).map((f) => f.etiqueta + ": " + (limpiar(k.valores[f.clave], f.max) || "por confirmar")).join(", ") : "";
    return [
      k.img ? "mi logo" + (im && im.nombre ? " (" + im.nombre + ")" : "") : "", d ? "diseño " + d.nombre : "", val,
      t ? "texto " + t + ", letra " + A.FUENTES[k.letra].nombre + (!metal && k.tinta ? " " + ((TINTAS.find((x) => x[0] === k.tinta) || [0, ""])[1] || "").toLowerCase() : "") : "",
      k.img || t ? (k.lugar === "pecho" ? "pequeño en el pecho" : k.tamano >= 0.8 ? "grande" : k.tamano >= 0.6 ? "mediano" : "pequeño") : "",
    ].filter(Boolean).join("; ");
  };
  const tallasTexto = (l) => Object.entries(l.tallas).map(([t, q]) => t + " x" + q).join(", ");
  function detalleLinea({ l, p }) { // en la hoja, en el idioma del cliente
    const col = [tr(color(l.color).nombre), l.color2 ? tr(SEGUNDO[p.tipo]) + " " + tr(color(l.color2).nombre).toLowerCase() : ""].filter(Boolean).join(", ");
    if (l.clase === "d") return [col, l.talla ? tr("Talla " + l.talla) : "", p.campos.map((f) => l.valores[f.clave]).filter(Boolean).join(", "), l.texto].filter(Boolean).join(". ");
    const lados = p.D.caras ? [conAlgo(l.caras.frente) ? tr("Adelante") : "", conAlgo(l.caras.espalda) ? tr("Atrás") : ""].filter(Boolean).join(" + ") : "";
    return [col, tallasTexto(l), lados, [].concat(l.caras.frente.lineas, l.caras.espalda.lineas).filter((x) => x.trim()).join(" / ")].filter(Boolean).join(". ");
  }
  const nombreLinea = ({ l, p }) => (l.clase === "c" ? tr(p.nombre) + " " + tr("a tu gusto") : p.nombre);
  function pintarLineas() {
    $("#lineas").innerHTML = lineas().map((x, i) => {
      const { l, p, k } = x, nom = nombreLinea(x), uid = "l" + i;
      const img = l.clase === "c" ? dibujoCara(p, l, !conAlgo(l.caras.frente) && conAlgo(l.caras.espalda) ? "espalda" : "frente", { uid }) : p.foto ? `<img src="${esc(chica(p.foto))}" alt="">` : dibujoDiseno(p, l.color, l.color2, { uid, valores: l.valores });
      const paso = l.clase === "c" && p.tallas.length ? `<button class="quita-l" type="button" data-editar="${esc(k)}">${tr("Cambiar")}</button>` : `<div class="paso"><button type="button" data-paso="l:${esc(k)}" data-d="-1" aria-label="${esc(tr("Una menos") + ": " + nom)}">−</button><input type="number" inputmode="numeric" min="0" max="${TOPE}" value="${l.cant}" data-cant="l:${esc(k)}" aria-label="${esc(tr("Cantidad") + ": " + nom)}"><button type="button" data-paso="l:${esc(k)}" data-d="1" aria-label="${esc(tr("Una más") + ": " + nom)}">+</button></div>`;
      return `<div class="linea"><div class="l-img">${img}</div><div><h4>${esc(nom)}</h4><p>${esc(detalleLinea(x))}</p></div>
        <div class="l-ctrl">${paso}${l.clase === "c" && !p.tallas.length ? `<button class="quita-l" type="button" data-editar="${esc(k)}">${tr("Cambiar")}</button>` : ""}<button class="quita-l" type="button" data-quitar="${esc(k)}" aria-label="${esc(tr("Quitar") + ": " + nom)}">${tr("Quitar")}</button><b class="num">${esc(usd(redondear(unidad(x) * l.cant)))}</b></div></div>`;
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
  function pintarHoja(sinLineas) {
    if ($("#hoja").hidden || !$("#pedido-listo").hidden) return;
    const hay = cuenta() > 0;
    $("#pedido-lleno").hidden = !hay; $("#pedido-vacio").hidden = hay;
    if (!hay) return;
    if (!sinLineas) pintarLineas();
    $("#campo-dir").hidden = !esDelivery();
    const enc = document.getElementById("campo-enc");
    if (enc) enc.hidden = tipo !== "encomienda";
    pintarPago(); cupon.actualizar(); pintarCuentas();
  }
  function actualizar(saltar) { pintarBarra(!!saltar); pintarHoja(); if (TALLER.length) pintarCuenta(); }

  /* Abrir y cerrar las hojas (con «atrás» del teléfono) */
  let abiertaCon = null, propios = 0;
  function abrir(hoja, velo) {
    if (!hoja.hidden) return;
    hoja.hidden = false; velo.hidden = false;
    document.body.style.overflow = "hidden";
    hoja.querySelector(".hoja-b").scrollTop = 0;
    try { history.pushState({ euHoja: hoja.id }, ""); } catch (_) { /* nada */ }
    abiertaCon = abiertaCon || document.activeElement;
    setTimeout(() => { const f = hoja.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  function cerrar(hoja, velo, desdeAtras) {
    if (hoja.hidden) return;
    hoja.hidden = true; velo.hidden = true;
    if ($("#hoja").hidden && $("#ficha").hidden) { document.body.style.overflow = ""; if (abiertaCon && abiertaCon.focus) abiertaCon.focus({ preventScroll: true }); abiertaCon = null; }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === hoja.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  addEventListener("popstate", () => {
    if (propios > 0) { propios--; return; }
    if (!$("#visor").hidden) { cerrarVisor(true); return; }
    if (!$("#hoja").hidden) cerrar($("#hoja"), $("#velo"), true);
    else if (!$("#ficha").hidden) cerrar($("#ficha"), $("#velo-ficha"), true);
  });
  function abrirPedido() { $("#pedido-listo").hidden = true; $("#error").hidden = true; abrir($("#hoja"), $("#velo")); pintarHoja(); }
  const cerrarPedido = () => cerrar($("#hoja"), $("#velo"));
  const cerrarFicha = () => cerrar($("#ficha"), $("#velo-ficha"));
  function verFoto(u) { $("#visor-img").src = u; $("#visor").hidden = false; document.body.style.overflow = "hidden"; try { history.pushState({ euHoja: "visor" }, ""); } catch (_) { /* nada */ } $("#visor-cerrar").focus(); }
  function cerrarVisor(desdeAtras) { if ($("#visor").hidden) return; $("#visor").hidden = true; document.body.style.overflow = ""; if (!desdeAtras) { try { if (history.state && history.state.euHoja === "visor") { propios++; history.back(); } } catch (_) { /* nada */ } } }

  /* ───────── Datos de quien compra y envío ───────── */
  $("#tipos-caja").hidden = TIPOS.length < 2;
  $("#tipos").innerHTML = TIPOS.map((t) => `<div style="position:relative;display:grid"><input type="radio" name="tipo" id="t-${t.id}" value="${t.id}"${t.id === tipo ? " checked" : ""}><label for="t-${t.id}">${tr(t.nombre)}</label></div>`).join("");
  $("#nota-delivery").textContent = envio ? envio.nota() : c.pedidos.notaDelivery || "";
  if (envio) $("#campo-dir").append(envio.caja({ alCambiar: () => actualizar() }));
  if (EU.encomienda.activa()) $("#campo-dir").after(EU.encomienda.caja());
  const cupon = ofertas.caja({ subtotal, alCambiar: () => actualizar() });
  $("#pago").before(cupon);
  if (!EU.estado().abierto) { $("#cerrado").textContent = EU.estado().texto + ". " + tr("Puedes mandar tu pedido y te respondemos apenas abramos."); $("#cerrado").hidden = false; }

  function falta() {
    if (!cuenta()) return ["Agrega al menos una pieza.", null];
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
  // Cómo se lee cada línea en el WhatsApp del dueño (siempre en español)
  function lineaMensaje(x) {
    const { l, p } = x, col = "Color: " + color(l.color).nombre + (l.color2 ? ", " + SEGUNDO[p.tipo].toLowerCase() + " " + color(l.color2).nombre.toLowerCase() : "");
    const cab = (nom) => "- *" + l.cant + "x " + nom + "* - " + usd(redondear(unidad(x) * l.cant)) + (l.cant > 1 ? " (" + usd(unidad(x)) + " c/u)" : "");
    if (l.clase === "d") return [cab(p.nombre + (p.nombre.toLowerCase().includes(p.D.nombre.split(" ")[0].toLowerCase()) ? "" : " (" + p.D.nombre + ")")), "  " + [col, l.talla ? "Talla: " + l.talla : ""].filter(Boolean).join(". ")]
      .concat(p.campos.map((f) => "  " + f.etiqueta.replace(/[¿?]/g, "") + ": " + (l.valores[f.clave] || "por confirmar")), p.pide && l.texto ? ["  " + p.pide + ": " + l.texto] : []);
    const lado = (s, t) => (conAlgo(l.caras[s]) ? ["  " + t + ": " + resumenCara(l.caras[s], p.D.metal)] : []);
    return [cab(p.nombre + " personalizada".replace(/a$/, /o$|r$|n$/i.test(p.nombre.split(" ")[0]) ? "o" : "a")), "  " + col].concat(Object.keys(l.tallas).length ? ["  Tallas: " + tallasTexto(l)] : [],
      lado("frente", p.D.caras ? "Adelante" : "Diseño"), p.D.caras ? lado("espalda", "Atrás") : [], l.nota ? ["  Nota: " + l.nota] : []);
  }
  const conLogo = () => lineas().some((x) => x.l.clase === "c" && ["frente", "espalda"].some((s) => x.l.caras[s].img));
  function mensaje(cod) {
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200);
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 👕", "*Código:* " + cod, LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60), "*Entrega:* " + (t ? t.nombre : ""),
    ].concat(esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"], ...lineas().map(lineaMensaje),
      conLogo() ? [LINEA, "📎 *Te mando mi logo por este chat.*"] : [],
      [LINEA, "*Subtotal:* " + usd(s)], ofertas.lineas(s), lineaDelivery,
      ["*Total a pagar:* " + EU.conMoneda(total())], EU.pagos.lineas(pago, total()), [LINEA],
      nota ? ["📝 *Notas:* " + nota, LINEA] : [], ["¡Quedo a la espera de su confirmación!"]).join("\n");
  }
  const nombreRegistro = ({ l, p }) => limpiar(l.clase === "c" ? p.nombre + " personalizado (" + [color(l.color).nombre, tallasTexto(l)].filter(Boolean).join(", ") + ")" : p.nombre + " (" + [color(l.color).nombre, l.talla ? "talla " + l.talla : "", Object.values(l.valores).join(" ")].filter(Boolean).join(", ") + ")", 120);
  function enviar(e) {
    const f = falta();
    if (f) { e.preventDefault(); $("#error").textContent = tr(f[0]); $("#error").hidden = false; if (f[1]) f[1].focus(); return; }
    if (EU.enPanel) { e.preventDefault(); $("#error").textContent = tr("En la vista previa no se envían pedidos."); $("#error").hidden = false; return; }
    const cod = codigo(), url = EU.wa(mensaje(cod)), t = TIPOS.find((x) => x.id === tipo), xs = lineas();
    e.currentTarget.href = url;
    EU.registrarPedido({ items: xs.map((x) => ({ nombre: nombreRegistro(x), cantidad: x.l.cant, precio: unidad(x) })), total: total(), tipo: t && t.nombre, pago });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: xs.map((x) => ({ nombre: nombreRegistro(x), cantidad: x.l.cant })), total: total(), datos: { lineas: xs.map((x) => x.l), tipo } },
    });
    setTimeout(() => mostrarListo(cod, url), 0);
  }
  function mostrarListo(cod, url) {
    $("#pedido-lleno").hidden = true;
    const caja = $("#pedido-listo"), propias = lineas().filter((x) => x.l.clase === "c" && ["frente", "espalda"].some((s) => conAlgo(x.l.caras[s])));
    caja.hidden = false;
    caja.innerHTML = `<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.")}</p>
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:18px">${propias.length ? `<div class="boceto"><h4>${tr(conLogo() ? "Falta mandar tu logo" : "Manda también tu boceto")}</h4><p>${tr("Compártelo en el mismo chat de WhatsApp, así lo estampamos igual a como lo viste.")}</p><button class="btn" type="button" id="compartir" disabled>${tr("Preparando…")}</button><div class="bajar" id="bajar"></div></div>` : ""}
      <a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${WA}<span>${tr("Abrir WhatsApp otra vez")}</span></a>
      <button class="seguir" type="button" id="otra-compra">${tr("Empezar otro pedido")}</button></div>`;
    $("#hoja .hoja-b").scrollTop = 0;
    if (propias.length) prepararArchivos(propias, cod);
    $("#otra-compra").addEventListener("click", () => {
      carrito.clear(); $("#notas").value = ""; guardar(); guardarImagenes();
      caja.hidden = true; cerrarPedido(); actualizar(); toast(tr("Listo para otro pedido"));
    });
  }
  async function prepararArchivos(propias, cod) {
    const archivos = [], puestas = new Set(), boton = $("#compartir");
    for (const [i, x] of propias.slice(0, 6).entries()) {
      try { archivos.push(new File([await hacerBoceto(x.l, x.p, cod)], "boceto-" + (i + 1) + "-" + nombreArchivo(x.p.nombre) + ".jpg", { type: "image/jpeg" })); } catch (e) { console.error(e); }
      for (const s of ["frente", "espalda"]) {
        const id = x.l.caras[s].img, im = id && IMAGENES.get(id);
        if (!im || puestas.has(id)) continue;
        puestas.add(id);
        if (im.archivo) archivos.push(im.archivo);
        else { try { const b = await fetch(im.src).then((r) => r.blob()); archivos.push(new File([b], nombreArchivo(im.nombre.replace(/\.\w+$/, "")) + (b.type === "image/png" ? ".png" : ".jpg"), { type: b.type })); } catch (_) { /* sin archivo */ } }
      }
    }
    if (!document.body.contains(boton)) return;
    if (!archivos.length) { boton.closest(".boceto").hidden = true; return; }
    const puede = !!(navigator.canShare && navigator.canShare({ files: archivos }));
    boton.disabled = false;
    boton.textContent = tr(puede ? (puestas.size ? "Mandar boceto y logo" : "Mandar mi boceto") : puestas.size ? "Descargar boceto y logo" : "Descargar mi boceto");
    boton.addEventListener("click", async () => { const r = await compartirArchivos(archivos); if (r === "descargado") toast(tr("Guardado. Adjúntalo en el chat.")); });
    $("#bajar").innerHTML = archivos.map((a, i) => `<button type="button" data-bajar="${i}">${tr(/^boceto-\d/.test(a.name) ? "Guardar el boceto" : "Guardar el logo")}</button>`).join("");
    if (!puede) $("#bajar").hidden = true;
    $("#bajar").addEventListener("click", (e) => { const b = e.target.closest("[data-bajar]"); if (b) descargar(archivos[Number(b.dataset.bajar)]); });
  }

  /* ───────── Cantidades (todas usan el mismo contador) ───────── */
  const tope = (v, min) => Math.max(min, Math.min(TOPE, Math.floor(Number(v) || 0)));
  function ponerCantidad(dato, v, delta) {
    if (dato === "ficha") { F.cant = tope(delta ? F.cant + delta : v, 1); pintarFichaPrecio(); return; }
    if (dato === "cant") { estudio.cant = tope(delta ? estudio.cant + delta : v, 1); valorEn("cant", estudio.cant); cambioCuenta(); return; }
    if (dato.startsWith("t:")) { const t = dato.slice(2); estudio.tallas[t] = tope(delta ? (estudio.tallas[t] || 0) + delta : v, 0); valorEn(dato, estudio.tallas[t]); cambioCuenta(); return; }
    if (dato.startsWith("l:")) {
      const k = dato.slice(2), l = carrito.get(k);
      if (!l) return;
      l.cant = tope(delta ? l.cant + delta : v, 0);
      if (!l.cant) { carrito.delete(k); if (editando === k) editando = ""; }
      const b = document.activeElement, sel = b && b.dataset.paso ? `[data-paso="${CSS.escape(b.dataset.paso)}"][data-d="${b.dataset.d}"]` : "";
      guardar(); actualizar(false);
      if (sel) { const x = $("#lineas " + sel) || $("#hoja .cerrar"); if (x) x.focus({ preventScroll: true }); }
    }
  }
  const valorEn = (dato, v) => { const i = $(`#c-cant [data-cant="${CSS.escape(dato)}"]`); if (i && Number(i.value) !== v) i.value = v; };
  const cambioCuenta = () => { $("#c-error").hidden = true; pintarCuenta(); guardarLuego(); };

  /* ───────── Eventos ───────── */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("button,.velo");
    if (!el || el.disabled) return;
    const d = el.dataset;
    if (el.id === "velo" || "cerrar" in d) { cerrarPedido(); return; }
    if (el.id === "velo-ficha" || "cerrarFicha" in d) { cerrarFicha(); return; }
    if (el.id === "visor-cerrar") { cerrarVisor(); return; }
    if (el.id === "ver-pedido" || el.id === "bolsa") { abrirPedido(); return; }
    if (el.id === "estrella") { if (estrella) abrirFicha(estrella.id); return; }
    if (el.id === "f-agregar") { agregarFicha(); return; }
    if (el.id === "f-crea") { const { p } = F, col = F.color; cerrarFicha(); setTimeout(() => irAlEstudio(p.tipo, col), 60); return; }
    if (el.id === "c-agregar") { agregarEstudio(); return; }
    if (el.id === "c-guardar") { guardarBoceto(el); return; }
    if (el.id === "ver-mas") { todos = true; const desde = $("#grilla").children.length; pintarDisenos(); const x = $("#grilla").children[desde]; if (x) x.querySelector("button").focus({ preventScroll: true }); return; }
    if (d.paso) { ponerCantidad(d.paso, 0, Number(d.d)); return; }
    if (d.color != null) {
      if (d.de === "ficha" || d.de === "ficha2") { if (d.de === "ficha") { F.color = d.color; colorDe.set(F.p.id, d.color); pintarColorTarjeta(F.p.id, d.color); } else F.color2 = d.color; marcar(el); pintarFichaVista(); nombresFicha(); return; }
      if (d.de === "crea") { estudio.color = d.color; marcar(el); $("#c-color-n").firstChild.textContent = tr(color(d.color).nombre) + " "; if (!caraActual().tinta) pintarTextos(); cambioEstudio(); return; }
      if (d.de === "crea2") { estudio.color2 = d.color; marcar(el); cambioEstudio(); return; }
      pintarColorTarjeta(d.de === "estrella" ? estrella.id : d.de, d.color, el);
      return;
    }
    if (d.ver) { abrirFicha(d.ver); return; }
    if (d.agregar) {
      const p = DISENO.get(d.agregar);
      if (p.tallas.length || p.campos.length || p.pide || p.colores2.length) { abrirFicha(p.id); return; }
      meter({ clase: "d", id: p.id, color: colorDe.get(p.id), cant: 1 }); guardar(); actualizar(true); toast(tr("Agregado al pedido")); EU.mascotaBrinca();
      return;
    }
    if (d.filtro != null) { filtro = d.filtro; todos = false; marcar(el); pintarDisenos(); return; }
    if (d.talla != null) { F.talla = d.talla; marcar(el); $("#f-error").hidden = true; return; }
    if (d.prod) { elegirProducto(d.prod); return; }
    if (d.cara) { const arriba = !!el.closest("#caras"); estudio.cara = d.cara; pintarCaras(); pintarLogo(); pintarTextos(); cambioEstudio(); const b = $(`${arriba ? "#caras" : "#c-caras2"} [data-cara="${d.cara}"]`); if (b) b.focus({ preventScroll: true }); return; }
    if ("subir" in d) { $("#archivo").click(); return; }
    if ("quitarImg" in d) { Object.assign(caraActual(), { img: "", sinFondo: false }); guardarImagenes(); pintarLogo(); cambioEstudio(); return; }
    if ("quitarArte" in d) { Object.assign(caraActual(), { arte: "", propia: "", valores: {} }); pintarLogo(); pintarTextos(); cambioEstudio(); return; }
    if ("fondo" in d) { const k = caraActual(); k.sinFondo = !k.sinFondo; pintarLogo(); cambioEstudio(); return; }
    if (d.usar) { const x = DISENO.get(d.usar); Object.assign(caraActual(), { arte: x.propia ? "" : x.arte, propia: x.propia, valores: {}, img: "" }); pintarLogo(); pintarTextos(); cambioEstudio(); return; }
    if (d.lugar) { caraActual().lugar = d.lugar; marcar(el); cambioEstudio(); return; }
    if (d.letra) { caraActual().letra = d.letra; marcar(el); cambioEstudio(); return; }
    if (d.tinta) { caraActual().tinta = d.tinta; marcar(el); cambioEstudio(); return; }
    if (d.editar) { editarLinea(d.editar); return; }
    if (d.quitar) { carrito.delete(d.quitar); if (editando === d.quitar) editando = ""; guardar(); guardarImagenes(); actualizar(false); const x = $("#hoja .cerrar"); if (x) x.focus({ preventScroll: true }); return; }
    if (d.foto != null) verFoto(d.foto);
  });
  // Marca el elegido de un grupo de botones
  function marcar(el) { el.parentElement.querySelectorAll("[aria-pressed]").forEach((b) => b.setAttribute("aria-pressed", String(b === el))); }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#visor").hidden) cerrarVisor();
    else if (!$("#hoja").hidden) cerrarPedido();
    else if (!$("#ficha").hidden) cerrarFicha();
  });
  const soloNumeros = (i) => { if (i.inputMode === "numeric" && i.type === "text") i.value = i.value.replace(/\D+/g, ""); };
  document.addEventListener("input", (e) => {
    const i = e.target, d = i.dataset || {};
    if (d.campo) { soloNumeros(i); F.valores[d.campo] = i.value; $("#f-error").hidden = true; pintarFichaVista(); return; }
    if (i.id === "f-texto") { F.texto = i.value; $("#f-error").hidden = true; return; }
    if (d.campoCrea) { soloNumeros(i); caraActual().valores[d.campoCrea] = i.value; cambioEstudio(); return; }
    if (i.id === "c-l1" || i.id === "c-l2") { const k = caraActual(), habia = conAlgo(k); k.lineas[i.id === "c-l1" ? 0 : 1] = i.value; if (habia !== conAlgo(k)) pintarLogo(); cambioEstudio(); return; }
    if (i.id === "c-tam") { caraActual().tamano = Number(i.value) / 100; cambioEstudio(); return; }
    if (i.id === "c-nota") { estudio.nota = i.value; $("#c-error").hidden = true; guardarLuego(); return; }
    if ((d.cant && !d.cant.startsWith("l:") && i.value !== "")) ponerCantidad(d.cant, i.value, 0);
    if (i.id === "f-cant" && i.value !== "") { F.cant = tope(i.value, 1); const v = i.value; pintarFichaPrecio(); i.value = v; }
  });
  document.addEventListener("change", (e) => {
    const i = e.target;
    if (i.id === "archivo") { const a = i.files && i.files[0]; subir(a).then(() => { i.value = ""; }); return; }
    if (i.id === "f-cant") { F.cant = tope(i.value, 1); pintarFichaPrecio(); return; }
    if (i.dataset && i.dataset.cant) { ponerCantidad(i.dataset.cant, i.value, 0); if (!i.value) i.value = i.dataset.cant === "cant" ? 1 : 0; }
  });
  // Mientras se escribe en el estudio, el dibujo se achica un poco para que quepa con el teclado
  const escribe = (i) => i && i.closest && i.closest("#estudio") && (i.type === "text" || i.tagName === "TEXTAREA");
  document.addEventListener("focusin", (e) => { if (escribe(e.target)) $("#estudio").classList.add("escribiendo"); });
  document.addEventListener("focusout", (e) => { if (escribe(e.target)) $("#estudio").classList.remove("escribiendo"); });
  $("#enviar").addEventListener("click", enviar);
  $("#form").addEventListener("submit", (e) => e.preventDefault());
  $("#form").addEventListener("change", (e) => {
    if (e.target.name === "pago") pago = e.target.value;
    else if (e.target.name === "tipo") tipo = e.target.value;
    else return;
    guardar(); $("#error").hidden = true; pintarHoja(true); pintarBarra();
  });
  $("#form").addEventListener("input", () => { $("#error").hidden = true; });

  let toastT;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1900); }
  // Un enlace con el código del diseño (…/#p1) lo abre de una vez
  function desdeEnlace() {
    let id = "";
    try { id = decodeURIComponent((location.hash || "").slice(1)); } catch (_) { id = ""; }
    if (id && DISENO.has(id) && $("#ficha").hidden) abrirFicha(id);
  }
  addEventListener("hashchange", desdeEnlace);

  /* ───────── Trabajos, preguntas, información y pie ───────── */
  const enlaceWa = (sel, texto) => { const a = $(sel); a.href = EU.wa(texto); a.addEventListener("click", (e) => { if (EU.enPanel) { e.preventDefault(); toast(tr("En la vista previa no se envían mensajes.")); } }); };
  const fotos = lista((c.trabajos || {}).fotos).map((u) => EU.url(u)).filter(Boolean).slice(0, 10);
  $("#pegadas").innerHTML = fotos.map((u, i) => `<button class="pegada" type="button" data-foto="${esc(u)}" aria-label="${esc(tr("Ver la foto en grande") + " " + (i + 1))}"><img src="${esc(chica(u))}" alt="" loading="lazy" width="440" height="550"></button>`).join("");
  $("#pegadas").hidden = !fotos.length;
  $("#trabajos-p").textContent = limpiar((c.trabajos || {}).texto, 220);
  $("#trabajos-p").hidden = !$("#trabajos-p").textContent;
  enlaceWa("#cotiza", "Hola " + sitio.nombre + ", quiero pedir un presupuesto para un trabajo personalizado.");
  const preguntas = lista(c.preguntas).filter((q) => q && limpiar(q.nombre, 120));
  $("#preguntas-l").innerHTML = preguntas.map((q) => `<details><summary>${esc(tr(limpiar(q.nombre, 120)))}</summary><p>${esc(tr(limpiar(q.desc, 500)))}</p></details>`).join("");
  $("#preguntas").hidden = !preguntas.length;
  enlaceWa("#otra-pregunta", "Hola " + sitio.nombre + ", tengo una pregunta.");
  const aviso = limpiar((c.taller || {}).aviso, 160);
  $("#c-aviso").textContent = aviso; $("#c-aviso").hidden = !aviso;
  $("#info-l").innerHTML = EU.htmlInfo({ titulo: "El taller", redes: false });
  const garantias = lista(c.garantias).map((t) => limpiar(t, 40)).filter(Boolean).slice(0, 3);
  $("#franja").innerHTML = garantias.map((t) => `<li>${iconoDe(t)}<span>${esc(tr(t))}</span></li>`).join("");
  $("#franja").hidden = !garantias.length;
  $("#pie-nombre").textContent = sitio.nombre;
  $("#pie").textContent = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  /* ───────── Arranque ───────── */
  if (!TALLER.length) { $("#crea").hidden = true; document.querySelectorAll('a[href="#crea"]').forEach((a) => { a.hidden = true; }); }
  if (!DISENOS.length) document.querySelectorAll('a[href="#disenos"]').forEach((a) => { a.hidden = true; });
  document.querySelectorAll(".nav a").forEach((a) => { const s = document.querySelector(a.getAttribute("href")); if (!s || s.hidden) a.hidden = true; });
  if (!EU.reducido && estrella && !fotoPortada && !estrella.foto) { const escena = $("#escena"); escena.classList.add("estampando"); setTimeout(() => escena.classList.remove("estampando"), 1700); }
  pintarEstrella();
  pintarFiltros();
  pintarDisenos();
  pintarEstudio();
  pintarBarra(false);
  ajustarTitular();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarTitular);
  let medida; addEventListener("resize", () => { clearTimeout(medida); medida = setTimeout(ajustarTitular, 120); });
  memoria.rellenar({ nombre: $("#cliente"), direccion: $("#direccion") });
  if (EU.sellos) EU.sellos.montar($("#cliente")); // la casilla de la tarjeta de sellos, si el dueño la encendió
  memoria.ofrecerRepetir((datos) => {
    if (cuenta()) return 0;
    let cuantos = 0;
    lista(datos && datos.lineas).forEach((l) => { if (meter(l)) cuantos++; });
    if (!cuantos) return 0;
    if (TIPOS.some((t) => t.id === datos.tipo)) { tipo = datos.tipo; const r = document.getElementById("t-" + tipo); if (r) r.checked = true; }
    guardar(); actualizar(); abrirPedido();
    return cuantos;
  });
  desdeEnlace();
  // Papel rasgado donde cambia el tono de una sección a otra (el dueño las puede ordenar)
  requestAnimationFrame(() => {
    let antes = "papel";
    [...document.querySelectorAll("#tienda > .sec")].filter((s) => s.offsetHeight).sort((a, b) => a.offsetTop - b.offsetTop).forEach((s) => {
      const tono = s.classList.contains("papel-sec") ? "papel" : "negro";
      s.classList.toggle("rasgo", tono !== antes); antes = tono;
    });
  });

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    EU.idiomaAgregar({
      // Portada
      "Diseños": ["Designs", "Modelos", "Design"], "Crea el tuyo": ["Create yours", "Crie o seu", "Crea il tuo"], "Trabajos": ["Our work", "Trabalhos", "Lavori"], "Preguntas": ["Questions", "Perguntas", "Domande"], "Secciones": ["Sections", "Seções", "Sezioni"],
      "Diseña.": ["Design it.", "Crie.", "Disegna."], "Estampa.": ["Print it.", "Estampe.", "Stampa."], "Lúcelo.": ["Wear it.", "Vista.", "Indossa."],
      "Ver diseños": ["See designs", "Ver modelos", "Vedi i design"], "Toca un color": ["Tap a color", "Toque uma cor", "Tocca un colore"], "Lo quiero": ["I want it", "Eu quero", "Lo voglio"], "Verlo": ["See it", "Ver", "Guardalo"], "Ver": ["See", "Ver", "Vedi"],
      "Franelas, tazas, gorras, medallas y placas con tu logo, tu nombre o tu idea. Desde una sola pieza.": ["T-shirts, mugs, caps, medals and plaques with your logo, your name or your idea. From a single piece.", "Camisetas, canecas, bonés, medalhas e placas com seu logo, seu nome ou sua ideia. A partir de uma peça.", "Magliette, tazze, cappellini, medaglie e targhe con il tuo logo, il tuo nome o la tua idea. Anche un solo pezzo."],
      "Estampado a tu pedido": ["Printed to order", "Estampado sob pedido", "Stampato su ordinazione"], "Sin mínimo de piezas": ["No minimum order", "Sem pedido mínimo", "Nessun minimo"], "Tu logo. Tu nombre. Tu idea.": ["Your logo. Your name. Your idea.", "Seu logo. Seu nome. Sua ideia.", "Il tuo logo. Il tuo nome. La tua idea."],
      "Desde 1 pieza": ["From 1 piece", "A partir de 1 peça", "Da 1 pezzo"], "Más piezas, mejor precio": ["More pieces, better price", "Mais peças, melhor preço", "Più pezzi, prezzo migliore"], "Listo en 48 horas": ["Ready in 48 hours", "Pronto em 48 horas", "Pronto in 48 ore"], "Envíos a todo el país": ["We ship nationwide", "Enviamos para todo o país", "Spedizioni in tutto il paese"],
      // Los diseños
      "Los diseños": ["The designs", "Os modelos", "I design"], "Toca un color para verlo pintado. Si lleva nombre, número o fecha, lo escribes al agregarlo.": ["Tap a color to see it painted. If it takes a name, number or date, you write it when you add it.", "Toque uma cor para ver pintado. Se leva nome, número ou data, você escreve ao adicionar.", "Tocca un colore per vederlo dipinto. Se ha un nome, un numero o una data, li scrivi quando lo aggiungi."],
      "Filtrar por producto": ["Filter by product", "Filtrar por produto", "Filtra per prodotto"], "Todos": ["All", "Todos", "Tutti"], "Franelas": ["T-shirts", "Camisetas", "Magliette"], "Suéteres": ["Hoodies", "Moletons", "Felpe"], "Tazas y termos": ["Mugs and tumblers", "Canecas e garrafas", "Tazze e termos"], "Gorras": ["Caps", "Bonés", "Cappellini"], "Medallas y trofeos": ["Medals and trophies", "Medalhas e troféus", "Medaglie e trofei"], "Regalos": ["Gifts", "Presentes", "Regali"],
      "Franela": ["T-shirt", "Camiseta", "Maglietta"], "Franela oversize": ["Oversized T-shirt", "Camiseta oversize", "Maglietta oversize"], "Oversize": ["Oversized", "Oversize", "Oversize"], "Suéter con capucha": ["Hoodie", "Moletom com capuz", "Felpa con cappuccio"], "Suéter": ["Hoodie", "Moletom", "Felpa"], "Taza": ["Mug", "Caneca", "Tazza"], "Termo": ["Tumbler", "Garrafa térmica", "Termos"], "Gorra": ["Cap", "Boné", "Cappellino"], "Medalla": ["Medal", "Medalha", "Medaglia"], "Trofeo": ["Trophy", "Troféu", "Trofeo"], "Placa": ["Plaque", "Placa", "Targa"], "Placa de reconocimiento": ["Recognition plaque", "Placa de homenagem", "Targa di riconoscimento"], "Cojín": ["Cushion", "Almofada", "Cuscino"], "Bolso": ["Tote bag", "Sacola", "Borsa"], "Bolso de tela": ["Tote bag", "Sacola de pano", "Borsa di tela"], "Llavero": ["Keychain", "Chaveiro", "Portachiavi"], "Cuadro o afiche": ["Framed print", "Quadro ou pôster", "Quadro o poster"], "Otro producto": ["Another product", "Outro produto", "Altro prodotto"],
      "Nuevo": ["New", "Novo", "Nuovo"], "Más vendido": ["Best seller", "Mais vendido", "Più venduto"], "Limitada": ["Limited", "Limitada", "Limitata"], "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Agregar": ["Add", "Adicionar", "Aggiungi"],
      "Pronto pondremos aquí nuestros diseños. Mientras tanto, crea el tuyo.": ["We'll put our designs here soon. Meanwhile, create your own.", "Em breve colocaremos nossos modelos aqui. Enquanto isso, crie o seu.", "Presto metteremo qui i nostri design. Intanto, crea il tuo."],
      // La ficha
      "Tu diseño": ["Your design", "Seu modelo", "Il tuo design"], "Color": ["Color", "Cor", "Colore"], "Talla": ["Size", "Tamanho", "Taglia"], "Cinta": ["Ribbon", "Fita", "Nastro"], "Chapa": ["Metal plate", "Chapa", "Lastra"], "cada una": ["each", "cada uma", "l'una"], "1 pieza": ["1 piece", "1 peça", "1 pezzo"],
      "Cantidad": ["Quantity", "Quantidade", "Quantità"], "Una menos": ["One less", "Uma a menos", "Uno in meno"], "Una más": ["One more", "Mais uma", "Uno in più"], "Elige una talla.": ["Choose a size.", "Escolha um tamanho.", "Scegli una taglia."],
      "¿Lo quieres con tu logo? Créalo a tu manera": ["Want it with your logo? Make it your way", "Quer com o seu logo? Crie do seu jeito", "Lo vuoi con il tuo logo? Crealo a modo tuo"], "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"], "Agregado. Puedes sumar otro nombre.": ["Added. You can add another name.", "Adicionado. Você pode somar outro nome.", "Aggiunto. Puoi aggiungere un altro nome."],
      "Año de la promo": ["Class year", "Ano da turma", "Anno della classe"], "Colegio o grupo": ["School or group", "Escola ou grupo", "Scuola o gruppo"], "Nombre": ["Name", "Nome", "Nome"], "Número": ["Number", "Número", "Numero"], "Años": ["Age", "Idade", "Anni"], "Puesto": ["Place", "Colocação", "Posto"], "Evento": ["Event", "Evento", "Evento"], "¿A quién?": ["For whom?", "Para quem?", "A chi?"], "Motivo": ["Reason", "Motivo", "Motivo"], "Fecha": ["Date", "Data", "Data"],
      "Ej: Por su dedicación y excelencia": ["E.g. For dedication and excellence", "Ex.: Por sua dedicação e excelência", "Es.: Per dedizione ed eccellenza"], "Ej: Diciembre 2026": ["E.g. December 2026", "Ex.: Dezembro 2026", "Es.: Dicembre 2026"], "Ej: 1er": ["E.g. 1st", "Ex.: 1º", "Es.: 1°"],
      // El estudio
      "Elige el producto, súbele tu logo o escribe tus textos y mira cómo queda. Pides por WhatsApp y te mandamos el boceto final.": ["Choose the product, upload your logo or write your text and see how it looks. Order on WhatsApp and we'll send you the final mockup.", "Escolha o produto, suba seu logo ou escreva seus textos e veja como fica. Peça pelo WhatsApp e enviamos a arte final.", "Scegli il prodotto, carica il tuo logo o scrivi i tuoi testi e guarda come viene. Ordini su WhatsApp e ti mandiamo la bozza finale."],
      "Lado del estampado": ["Print side", "Lado da estampa", "Lato della stampa"], "Adelante": ["Front", "Frente", "Davanti"], "Atrás": ["Back", "Costas", "Dietro"], "Así va quedando": ["How it looks so far", "Como está ficando", "Come sta venendo"],
      "1. Elige el producto": ["1. Choose the product", "1. Escolha o produto", "1. Scegli il prodotto"], "2. Elige el color": ["2. Choose the color", "2. Escolha a cor", "2. Scegli il colore"], "3. Ponle tu logo o foto": ["3. Add your logo or photo", "3. Coloque seu logo ou foto", "3. Aggiungi il tuo logo o una foto"], "4. Escribe tus textos": ["4. Write your text", "4. Escreva seus textos", "4. Scrivi i tuoi testi"], "5. ¿Cuántas quieres?": ["5. How many do you want?", "5. Quantas você quer?", "5. Quanti ne vuoi?"],
      "No disponible": ["Not available", "Indisponível", "Non disponibile"], "Color de la chapa": ["Plate color", "Cor da chapa", "Colore della lastra"], "Color de la cinta": ["Ribbon color", "Cor da fita", "Colore del nastro"],
      "Subir mi logo o foto": ["Upload my logo or photo", "Subir meu logo ou foto", "Carica il mio logo o una foto"], "PNG, JPG o una foto de tu teléfono.": ["PNG, JPG or a photo from your phone.", "PNG, JPG ou uma foto do seu celular.", "PNG, JPG o una foto dal tuo telefono."], "O usa uno de nuestros diseños": ["Or use one of our designs", "Ou use um dos nossos modelos", "O usa uno dei nostri design"], "Usar": ["Use", "Usar", "Usa"],
      "Vuelve a subir tu logo": ["Upload your logo again", "Suba seu logo de novo", "Carica di nuovo il tuo logo"], "No se sube a internet: lo mandas tú por WhatsApp.": ["It isn't uploaded: you send it yourself on WhatsApp.", "Não vai para a internet: você envia pelo WhatsApp.", "Non va su internet: lo mandi tu su WhatsApp."], "Quitar": ["Remove", "Remover", "Togli"], "Fondo quitado": ["Background removed", "Fundo removido", "Sfondo tolto"], "Quitarle el fondo": ["Remove background", "Remover o fundo", "Togli lo sfondo"], "Cambiar imagen": ["Change image", "Trocar imagem", "Cambia immagine"],
      "Diseño de la tienda": ["Shop design", "Modelo da loja", "Design del negozio"], "Lo estampamos en el producto que elegiste.": ["We print it on the product you chose.", "Estampamos no produto que você escolheu.", "Lo stampiamo sul prodotto che hai scelto."], "Dónde va": ["Placement", "Onde vai", "Dove va"], "Grande al centro": ["Large, centered", "Grande no centro", "Grande al centro"], "Pequeño en el pecho": ["Small, on the chest", "Pequeno no peito", "Piccolo sul petto"], "Tamaño": ["Size", "Tamanho", "Dimensione"],
      "Este diseño lleva estos datos:": ["This design takes these details:", "Este modelo leva estes dados:", "Questo design richiede questi dati:"], "Este diseño ya trae su texto. Si quieres escribir el tuyo, quítalo arriba.": ["This design already has its text. To write your own, remove it above.", "Este modelo já tem seu texto. Para escrever o seu, remova-o acima.", "Questo design ha già il suo testo. Per scrivere il tuo, toglilo sopra."], "Va grabado del color del metal.": ["Engraved in the color of the metal.", "Gravado na cor do metal.", "Inciso nel colore del metallo."],
      "Van atrás, debajo del logo si subiste uno.": ["They go on the back, below the logo if you uploaded one.", "Vão atrás, abaixo do logo se você subiu um.", "Vanno dietro, sotto il logo se ne hai caricato uno."], "Van adelante, debajo del logo si subiste uno.": ["They go on the front, below the logo if you uploaded one.", "Vão na frente, abaixo do logo se você subiu um.", "Vanno davanti, sotto il logo se ne hai caricato uno."], "Van debajo del logo si subiste uno.": ["They go below the logo if you uploaded one.", "Vão abaixo do logo se você subiu um.", "Vanno sotto il logo se ne hai caricato uno."],
      "Primera línea": ["First line", "Primeira linha", "Prima riga"], "Segunda línea": ["Second line", "Segunda linha", "Seconda riga"], "(opcional)": ["(optional)", "(opcional)", "(facoltativo)"], "Ej: Los Tigres": ["E.g. The Tigers", "Ex.: Os Tigres", "Es.: Le Tigri"], "Ej: Campeones 2026": ["E.g. Champions 2026", "Ex.: Campeões 2026", "Es.: Campioni 2026"], "Tipo de letra": ["Lettering", "Tipo de letra", "Carattere"], "Bloque": ["Block", "Bloco", "Blocco"], "Marcador": ["Marker", "Marcador", "Pennarello"], "Universitaria": ["College", "Universitária", "College"], "Firma": ["Script", "Assinatura", "Firma"], "Clásica": ["Classic", "Clássica", "Classica"], "Color de la letra": ["Text color", "Cor da letra", "Colore del testo"], "Tu logo": ["Your logo", "Seu logo", "Il tuo logo"],
      "Pon cuántas quieres de cada talla": ["Set how many you want of each size", "Informe quantas quer de cada tamanho", "Indica quanti ne vuoi per taglia"], "Pon cuántas quieres de cada talla.": ["Set how many you want of each size.", "Informe quantas quer de cada tamanho.", "Indica quanti ne vuoi per taglia."],
      "¿Algo más que debamos saber?": ["Anything else we should know?", "Algo mais que devemos saber?", "C'è altro che dobbiamo sapere?"], "Ej: cada franela lleva un nombre distinto, te paso la lista": ["E.g. each T-shirt has a different name, I'll send you the list", "Ex.: cada camiseta leva um nome diferente, envio a lista", "Es.: ogni maglietta ha un nome diverso, ti mando la lista"],
      "Agregar a mi pedido": ["Add to my order", "Adicionar ao meu pedido", "Aggiungi al mio ordine"], "Guardar los cambios": ["Save changes", "Salvar mudanças", "Salva le modifiche"], "Guardar boceto": ["Save mockup", "Salvar a arte", "Salva la bozza"], "Preparando…": ["Preparing…", "Preparando…", "Preparazione…"], "Boceto guardado": ["Mockup saved", "Arte salva", "Bozza salvata"], "No se pudo hacer el boceto. Toma una captura de pantalla.": ["The mockup couldn't be made. Take a screenshot.", "Não foi possível fazer a arte. Tire um print.", "Non è stato possibile creare la bozza. Fai uno screenshot."],
      "Te mandamos el boceto por WhatsApp y estampamos cuando lo apruebes.": ["We send you the mockup on WhatsApp and print once you approve it.", "Enviamos a arte pelo WhatsApp e estampamos quando você aprovar.", "Ti mandiamo la bozza su WhatsApp e stampiamo quando la approvi."], "Esa imagen no se puede abrir. Prueba con un JPG o PNG.": ["That image can't be opened. Try a JPG or PNG.", "Essa imagem não abre. Tente com um JPG ou PNG.", "Questa immagine non si apre. Prova con un JPG o PNG."], "Este producto no está disponible por ahora. Elige otro.": ["This product isn't available right now. Choose another.", "Este produto não está disponível agora. Escolha outro.", "Questo prodotto non è disponibile ora. Scegline un altro."], "Sube tu logo, escribe un texto o cuéntanos en la nota qué quieres.": ["Upload your logo, write some text or tell us what you want in the note.", "Suba seu logo, escreva um texto ou conte na nota o que você quer.", "Carica il tuo logo, scrivi un testo o dicci nella nota cosa vuoi."], "Sube tu logo o escribe un texto para hacer el boceto.": ["Upload your logo or write some text to make the mockup.", "Suba seu logo ou escreva um texto para fazer a arte.", "Carica il tuo logo o scrivi un testo per creare la bozza."],
      "Algodón o tela deportiva": ["Cotton or sports fabric", "Algodão ou tecido esportivo", "Cotone o tessuto sportivo"], "Algodón grueso": ["Heavy cotton", "Algodão grosso", "Cotone pesante"], "Con capucha y bolsillo": ["With hood and pocket", "Com capuz e bolso", "Con cappuccio e tasca"], "Cerámica de 11 oz": ["11 oz ceramic", "Cerâmica de 325 ml", "Ceramica da 325 ml"], "Acero de 20 oz": ["20 oz steel", "Aço de 590 ml", "Acciaio da 590 ml"], "Bordada o con parche": ["Embroidered or with a patch", "Bordado ou com patch", "Ricamato o con toppa"], "Metal de 5 cm con cinta": ["5 cm metal with ribbon", "Metal de 5 cm com fita", "Metallo da 5 cm con nastro"], "25 cm con chapa grabada": ["25 cm with engraved plate", "25 cm com chapa gravada", "25 cm con lastra incisa"], "Base de 20 x 25 cm": ["20 x 25 cm base", "Base de 20 x 25 cm", "Base da 20 x 25 cm"], "Dos caras": ["Two sides", "Dois lados", "Due lati"], "Lona resistente": ["Tough canvas", "Lona resistente", "Tela resistente"],
      // Colores
      "Negro": ["Black", "Preto", "Nero"], "Blanco": ["White", "Branco", "Bianco"], "Gris": ["Gray", "Cinza", "Grigio"], "Azul marino": ["Navy", "Azul-marinho", "Blu navy"], "Azul rey": ["Royal blue", "Azul royal", "Blu royal"], "Celeste": ["Light blue", "Azul-claro", "Celeste"], "Rojo": ["Red", "Vermelho", "Rosso"], "Vinotinto": ["Burgundy", "Vinho", "Bordeaux"], "Verde militar": ["Olive", "Verde-militar", "Verde militare"], "Arena": ["Sand", "Areia", "Sabbia"], "Rosado": ["Pink", "Rosa", "Rosa"], "Amarillo": ["Yellow", "Amarelo", "Giallo"], "Menta": ["Mint", "Menta", "Menta"], "Dorado": ["Gold", "Dourado", "Oro"], "Plateado": ["Silver", "Prateado", "Argento"], "Bronce": ["Bronze", "Bronze", "Bronzo"], "Madera": ["Wood", "Madeira", "Legno"], "Lima": ["Lime", "Limão", "Lime"], "Naranja": ["Orange", "Laranja", "Arancione"], "Azul": ["Blue", "Azul", "Blu"], "Verde": ["Green", "Verde", "Verde"],
      // Hecho para ti, así trabajamos, preguntas
      "Hecho para ti.": ["Made for you.", "Feito para você.", "Fatto per te."], "Pieza por pieza.": ["Piece by piece.", "Peça por peça.", "Pezzo per pezzo."], "Uniformes, promociones, torneos, empresas y regalos. Cuéntanos qué necesitas y te pasamos el precio.": ["Uniforms, graduations, tournaments, companies and gifts. Tell us what you need and we'll quote it.", "Uniformes, formaturas, torneios, empresas e presentes. Conte o que precisa e passamos o preço.", "Divise, diplomi, tornei, aziende e regali. Dicci cosa ti serve e ti facciamo il prezzo."], "Pedir un presupuesto": ["Ask for a quote", "Pedir um orçamento", "Chiedi un preventivo"], "Fotos de trabajos": ["Photos of our work", "Fotos de trabalhos", "Foto dei lavori"], "Ver la foto en grande": ["See the photo larger", "Ver a foto maior", "Vedi la foto in grande"], "Foto en grande": ["Large photo", "Foto ampliada", "Foto in grande"],
      "Así trabajamos": ["How we work", "Como trabalhamos", "Come lavoriamo"], "Elige o crea": ["Choose or create", "Escolha ou crie", "Scegli o crea"], "Un diseño listo, o el tuyo con tu logo y tus textos.": ["A ready design, or your own with your logo and text.", "Um modelo pronto, ou o seu com seu logo e seus textos.", "Un design pronto, o il tuo con logo e testi."], "Pide por WhatsApp": ["Order on WhatsApp", "Peça pelo WhatsApp", "Ordina su WhatsApp"], "El chat se abre con todo escrito. Mandas también tu logo.": ["The chat opens with everything written. Send your logo too.", "O chat abre com tudo escrito. Envie também seu logo.", "La chat si apre con tutto già scritto. Manda anche il tuo logo."], "Apruebas el boceto": ["Approve the mockup", "Aprove a arte", "Approvi la bozza"], "Te lo mandamos para que lo revises antes de estampar.": ["We send it to you to check before printing.", "Enviamos para você revisar antes de estampar.", "Te la mandiamo da controllare prima di stampare."], "Lo recibes": ["You get it", "Você recebe", "Lo ricevi"], "Lo buscas, te lo llevamos o te lo enviamos.": ["Pick it up, or we deliver or ship it.", "Você busca, entregamos ou enviamos.", "Lo ritiri, te lo portiamo o te lo spediamo."],
      "Preguntas frecuentes": ["Frequently asked questions", "Perguntas frequentes", "Domande frequenti"], "Hacer otra pregunta": ["Ask something else", "Fazer outra pergunta", "Fai un'altra domanda"],
      "¿Cuántas piezas tengo que pedir?": ["How many pieces do I have to order?", "Quantas peças preciso pedir?", "Quanti pezzi devo ordinare?"], "Desde una. Mientras más piezas pidas, menos cuesta cada una: el precio baja solo cuando pones la cantidad.": ["From one. The more you order, the less each one costs: the price drops by itself when you set the quantity.", "A partir de uma. Quanto mais peças, menos custa cada uma: o preço baixa sozinho ao informar a quantidade.", "Anche uno. Più ne ordini, meno costa ciascuno: il prezzo scende da solo quando indichi la quantità."],
      "¿Cómo mando mi logo?": ["How do I send my logo?", "Como envio meu logo?", "Come mando il mio logo?"], "En «Crea el tuyo» lo subes y ves cómo queda. Cuando mandes el pedido, compártelo por el mismo chat de WhatsApp. Si lo tienes en PNG o PDF, mejor.": ["Upload it in “Create yours” to see how it looks. When you send the order, share it in the same WhatsApp chat. PNG or PDF is best.", "Em «Crie o seu» você sobe e vê como fica. Ao enviar o pedido, compartilhe no mesmo chat do WhatsApp. PNG ou PDF é melhor.", "In «Crea il tuo» lo carichi e vedi come viene. Quando mandi l'ordine, condividilo nella stessa chat WhatsApp. Meglio in PNG o PDF."],
      "¿Puedo mezclar tallas y nombres?": ["Can I mix sizes and names?", "Posso misturar tamanhos e nomes?", "Posso mescolare taglie e nomi?"], "Sí. Pones cuántas quieres de cada talla. Si cada pieza lleva un nombre distinto, mándanos la lista por WhatsApp.": ["Yes. Set how many you want of each size. If each piece has a different name, send us the list on WhatsApp.", "Sim. Informe quantas quer de cada tamanho. Se cada peça leva um nome diferente, envie a lista pelo WhatsApp.", "Sì. Indica quanti ne vuoi per taglia. Se ogni pezzo ha un nome diverso, mandaci la lista su WhatsApp."],
      "¿Cuánto tarda?": ["How long does it take?", "Quanto demora?", "Quanto ci vuole?"], "Los pedidos pequeños salen en unas 48 horas después de aprobar el boceto. Para uniformes y eventos te damos la fecha al confirmar.": ["Small orders are ready about 48 hours after you approve the mockup. For uniforms and events we give you the date when we confirm.", "Pedidos pequenos ficam prontos em cerca de 48 horas após aprovar a arte. Para uniformes e eventos damos a data ao confirmar.", "I piccoli ordini sono pronti circa 48 ore dopo l'approvazione. Per divise ed eventi ti diamo la data alla conferma."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Dónde estamos": ["Where we are", "Onde estamos", "Dove siamo"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Ves el boceto antes": ["You see it first", "Você vê a arte antes", "Vedi prima la bozza"], "Pagas como prefieras": ["Pay the way you like", "Pague como preferir", "Paghi come preferisci"], "Hecho en nuestro taller": ["Made in our workshop", "Feito na nossa oficina", "Fatto nel nostro laboratorio"],
      // El pedido
      "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"], "Cerrar": ["Close", "Fechar", "Chiudi"], "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "a tu gusto": ["your way", "do seu jeito", "a modo tuo"], "Cambiar": ["Edit", "Mudar", "Modifica"], "¿Cómo lo recibes?": ["How do you want to get it?", "Como você recebe?", "Come lo ricevi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en el local": ["I'll buy at the shop", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: Ana Rodríguez": ["E.g. Jane Smith", "Ex.: Ana Silva", "Es.: Anna Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"], "Calle, casa o edificio y un punto de referencia": ["Street, house or building and a landmark", "Rua, casa ou prédio e um ponto de referência", "Via, casa o palazzo e un punto di riferimento"], "Notas": ["Notes", "Observações", "Note"], "Ej: lo necesito para el viernes": ["E.g. I need it by Friday", "Ex.: preciso para sexta-feira", "Es.: mi serve per venerdì"],
      "El delivery tiene un costo según la zona. A otras ciudades enviamos por encomienda.": ["Delivery cost depends on the area. We ship to other cities.", "A entrega tem um custo conforme a área. Para outras cidades enviamos por transportadora.", "La consegna ha un costo in base alla zona. Nelle altre città spediamo con corriere."],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir mirando": ["Keep browsing", "Continuar olhando", "Continua a guardare"], "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega un diseño listo o crea el tuyo con tu logo.": ["Add a ready design or create yours with your logo.", "Adicione um modelo pronto ou crie o seu com seu logo.", "Aggiungi un design pronto o crea il tuo con il logo."],
      "Subtotal": ["Subtotal", "Subtotal", "Subtotale"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Envío": ["Shipping", "Envio", "Spedizione"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "Agrega al menos una pieza.": ["Add at least one item.", "Adicione pelo menos uma peça.", "Aggiungi almeno un articolo."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."], "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."], "Puedes mandar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi mandare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."], "Falta mandar tu logo": ["Now send your logo", "Falta enviar seu logo", "Manca il tuo logo"], "Manda también tu boceto": ["Send your mockup too", "Envie também sua arte", "Manda anche la tua bozza"], "Compártelo en el mismo chat de WhatsApp, así lo estampamos igual a como lo viste.": ["Share it in the same WhatsApp chat so we print it just as you saw it.", "Compartilhe no mesmo chat do WhatsApp, assim estampamos igual ao que você viu.", "Condividilo nella stessa chat WhatsApp, così lo stampiamo come l'hai visto."],
      "Mandar boceto y logo": ["Send mockup and logo", "Enviar arte e logo", "Manda bozza e logo"], "Mandar mi boceto": ["Send my mockup", "Enviar minha arte", "Manda la mia bozza"], "Descargar boceto y logo": ["Download mockup and logo", "Baixar arte e logo", "Scarica bozza e logo"], "Descargar mi boceto": ["Download my mockup", "Baixar minha arte", "Scarica la mia bozza"], "Guardar el boceto": ["Save the mockup", "Salvar a arte", "Salva la bozza"], "Guardar el logo": ["Save the logo", "Salvar o logo", "Salva il logo"], "Guardado. Adjúntalo en el chat.": ["Saved. Attach it in the chat.", "Salvo. Anexe no chat.", "Salvato. Allegalo nella chat."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Sublimación, estampados y reconocimientos": ["Sublimation, printing and awards", "Sublimação, estampas e homenagens", "Sublimazione, stampe e riconoscimenti"],
      // Los diseños de muestra
      "Franela de equipo": ["Team T-shirt", "Camiseta de time", "Maglietta di squadra"], "Medalla de torneo": ["Tournament medal", "Medalha de torneio", "Medaglia da torneo"], "Taza Buenos Días": ["Buenos Días mug", "Caneca Buenos Días", "Tazza Buenos Días"], "Gorra No Pares": ["No Pares cap", "Boné No Pares", "Cappellino No Pares"], "Bolso Mar Caribe": ["Mar Caribe tote bag", "Sacola Mar Caribe", "Borsa Mar Caribe"], "Cojín Mar Caribe": ["Mar Caribe cushion", "Almofada Mar Caribe", "Cuscino Mar Caribe"],
      "Oversize de algodón grueso, hombro caído. Estampado grande en la espalda que aguanta el gimnasio y la lavadora.": ["Heavy cotton oversized tee with dropped shoulders. A big back print that survives the gym and the washer.", "Oversize de algodão grosso, ombro caído. Estampa grande nas costas que aguenta a academia e a máquina.", "Oversize in cotone pesante, spalla scesa. Stampa grande sulla schiena che regge palestra e lavatrice."],
      "Suéter con capucha, perchado por dentro. Letra a mano, como recién pintada.": ["Hoodie, brushed inside. Hand lettering, like fresh paint.", "Moletom com capuz, flanelado por dentro. Letra à mão, como recém-pintada.", "Felpa con cappuccio, garzata dentro. Scritta a mano, come appena dipinta."],
      "Taza de cerámica de 11 oz. Se puede lavar en lavaplatos y meter al microondas.": ["11 oz ceramic mug. Dishwasher and microwave safe.", "Caneca de cerâmica de 325 ml. Pode ir ao lava-louças e ao micro-ondas.", "Tazza in ceramica da 325 ml. Va in lavastoviglie e in microonde."],
      "Medalla de metal de 5 cm con cinta. Pones el puesto y el nombre de tu evento.": ["5 cm metal medal with ribbon. You set the place and the name of your event.", "Medalha de metal de 5 cm com fita. Você põe a colocação e o nome do evento.", "Medaglia in metallo da 5 cm con nastro. Metti il posto e il nome dell'evento."],
      "Tela deportiva con el nombre y el número de cada jugador atrás.": ["Sports fabric with each player's name and number on the back.", "Tecido esportivo com o nome e o número de cada jogador atrás.", "Tessuto sportivo con nome e numero di ogni giocatore dietro."],
      "Base de madera de 20 x 25 cm con chapa grabada. Escribe el nombre, el motivo y la fecha.": ["20 x 25 cm wooden base with an engraved plate. Write the name, the reason and the date.", "Base de madeira de 20 x 25 cm com chapa gravada. Escreva o nome, o motivo e a data.", "Base in legno da 20 x 25 cm con lastra incisa. Scrivi nome, motivo e data."],
      "La franela de la promoción, con el año y el nombre de tu colegio.": ["The class T-shirt, with the year and the name of your school.", "A camiseta da turma, com o ano e o nome da sua escola.", "La maglietta della classe, con l'anno e il nome della scuola."],
      "Gorra de gabardina con parche al frente y cierre ajustable.": ["Twill cap with a front patch and adjustable strap.", "Boné de gabardine com patch na frente e fecho ajustável.", "Cappellino in gabardine con toppa davanti e chiusura regolabile."],
      "Para el que siempre está. Algodón suave, corte recto.": ["For the one who's always there. Soft cotton, straight cut.", "Para quem está sempre lá. Algodão macio, corte reto.", "Per chi c'è sempre. Cotone morbido, taglio dritto."],
      "Bolso de lona para la playa, el mercado o la universidad.": ["Canvas tote for the beach, the market or class.", "Sacola de lona para a praia, a feira ou a faculdade.", "Borsa di tela per la spiaggia, il mercato o l'università."],
      "Con el nombre y la edad del cumpleañero. También para toda la familia.": ["With the birthday person's name and age. Also for the whole family.", "Com o nome e a idade do aniversariante. Também para toda a família.", "Con il nome e l'età del festeggiato. Anche per tutta la famiglia."],
      "Cojín de 40 x 40 cm con relleno. La funda se quita para lavarla.": ["40 x 40 cm cushion, filling included. The cover comes off for washing.", "Almofada de 40 x 40 cm com enchimento. A capa sai para lavar.", "Cuscino da 40 x 40 cm con imbottitura. La fodera si toglie per lavarla."],
    }, [
      [/^(\d+) o más: (.+) c\/u$/, ["$1 or more: $2 each", "$1 ou mais: $2 cada", "$1 o più: $2 l'uno"]],
      [/^Desde (\d+)$/, ["From $1", "A partir de $1", "Da $1"]],
      [/^Desde ([^\d\s]*\s?[\d.,]+.*)$/, ["From $1", "A partir de $1", "Da $1"]],
      [/^Ver los (\d+) diseños$/, ["See all $1 designs", "Ver os $1 modelos", "Vedi i $1 design"]],
      [/^(\d+) piezas? a (.+) cada una$/, ["$1 at $2 each", "$1 por $2 cada", "$1 a $2 l'uno"]],
      [/^Te ahorras (.+) por la cantidad$/, ["You save $1 with this quantity", "Você economiza $1 pela quantidade", "Risparmi $1 per la quantità"]],
      [/^Con (\d+) piezas? más, cada una baja a (.+)$/, ["Add $1 more and each one drops to $2", "Com mais $1, cada uma baixa para $2", "Con altri $1, l'uno scende a $2"]],
      [/^1 pieza en tu pedido$/, ["1 piece in your order", "1 peça no seu pedido", "1 pezzo nel tuo ordine"]],
      [/^(\d+) piezas en tu pedido$/, ["$1 pieces in your order", "$1 peças no seu pedido", "$1 pezzi nel tuo ordine"]],
      [/^Te faltan (.+) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Completa: (.+)$/, (m) => ["Fill in: ", "Preencha: ", "Completa: "][EU.idiomaCol] + EU.t(m[1])],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^Talla (.+)$/, ["Size $1", "Tamanho $1", "Taglia $1"]],
      [/^Ej: (.+)$/, ["E.g. $1", "Ex.: $1", "Es.: $1"]],
      [/^(Agregar|Agotado|Una menos|Una más|Cantidad|Quitar|Usar|Ver|Ver mi pedido|Así va quedando): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ]);
  }
});
