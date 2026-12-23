/* Plantilla Bodegón: pasillos, buscador, ofertas de la semana, productos dibujados con precio de
   hablador, tamaños (¼ kg, ½ kg, 1 kg), pedido con medidor de delivery gratis y envío por WhatsApp. */
EU.alListo(function (sitio) {
  "use strict";
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {}, ofrecerRepetir() {} };
  const ofertas = EU.promos || {
    calcular: () => ({ monto: 0, texto: "" }), lineas: () => [],
    caja: () => Object.assign(document.createElement("div"), { hidden: true, actualizar() {} }),
  };
  const envio = EU.envio || null;
  const c = sitio.c;
  const P = EU.plantilla || {};
  const $ = (s) => document.querySelector(s);
  const esc = EU.esc;
  const usd = EU.usd;
  const tr = (s) => (EU.t ? EU.t(s) : s);
  const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const normalizar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const LINEA = "----------------------------------------";

  /* ───────── Dibujos de los empaques (cuando el producto no tiene foto) ───────── */
  const DIB = new Map((P.dibujos || []).map((d) => [d[0], d]));
  const B = 'stroke="#000" stroke-opacity=".16" stroke-width="1.5"';
  const sombra = (d, o) => `<path d="${d}" fill="#000" opacity="${o || ".12"}"/>`;
  const luz = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w / 2}" fill="#fff" opacity=".38"/>`;
  const dientes = (x1, x2, y, paso, alto, color) => { let d = `M${x1} ${y}`; for (let x = x1; x < x2; x += paso) d += `l${paso / 2} ${-alto}l${paso / 2} ${alto}`; return `<path d="${d}z" fill="${color}"/>`; };
  const FORMAS = {
    bolsa: (a, b, k) => `${dientes(25, 75, 20, 5, 4, k)}<rect x="25" y="19" width="50" height="8" fill="${k}"/>
      <path d="M23 26h54l4 60q-31 6-62 0z" fill="${a}" ${B}/><path d="M21.8 44h56.4l1.5 22H20.3z" fill="${b}"/>
      <circle cx="50" cy="55" r="7.5" fill="${a}"/><circle cx="50" cy="55" r="3.5" fill="${k}"/>${sombra("M67 26h10l4 60q-6 1.3-13 1.8z")}${luz(29, 30, 5, 50)}`,
    caja: (a, b, k) => `<path d="M24 20l12-6h40l-12 6z" fill="${a}"/><path d="M24 20l12-6h40l-12 6z" fill="#fff" opacity=".35"/>
      <rect x="24" y="20" width="40" height="70" fill="${a}" ${B}/><path d="M64 20l12-6v70l-12 6z" fill="${a}"/>${sombra("M64 20l12-6v70l-12 6z", ".2")}
      <rect x="24" y="40" width="40" height="26" fill="${b}"/><path d="M64 40l12-6v26l-12 6z" fill="${b}"/>${sombra("M64 40l12-6v26l-12 6z", ".2")}
      <circle cx="44" cy="53" r="8" fill="${k}"/>${luz(28, 24, 4.5, 60)}`,
    botella: (a, b, k) => `<rect x="42.5" y="7" width="15" height="10" rx="2.5" fill="${k}" ${B}/>
      <path d="M44 17h12v7q0 4 6 8 10 6 10 16v36q0 7-7 7H35q-7 0-7-7V48q0-10 10-16 6-4 6-8z" fill="${a}" ${B}/>
      <rect x="28" y="54" width="44" height="22" fill="${b}"/><circle cx="50" cy="65" r="5" fill="${a}"/>${sombra("M60 30q12 7 12 18v36q0 7-7 7h-5z")}${luz(33, 40, 5, 44)}`,
    carton: (a, b, k) => `<rect x="39" y="14" width="12" height="6" fill="${a}" ${B}/><path d="M28 36l17-16 17 16z" fill="${a}" ${B}/>
      <path d="M45 20l10-6 17 16-10 6z" fill="${a}" ${B}/>${sombra("M45 20l10-6 17 16-10 6z", ".08")}
      <rect x="28" y="36" width="34" height="54" fill="${a}" ${B}/><path d="M62 36l10-6v54l-10 6z" fill="${a}" ${B}/>${sombra("M62 36l10-6v54l-10 6z", ".18")}
      <rect x="28" y="50" width="34" height="26" fill="${b}"/><path d="M28 72q8-6 17 0t17 0v4H28z" fill="${k}"/><path d="M62 50l10-6v26l-10 6z" fill="${b}"/>${sombra("M62 50l10-6v26l-10 6z", ".18")}${luz(31, 40, 4, 46)}`,
    lata: (a, b, k) => `<rect x="30" y="16" width="40" height="74" rx="5" fill="${a}" ${B}/><rect x="30" y="40" width="40" height="26" fill="${b}"/>
      <circle cx="50" cy="53" r="6" fill="${k}"/><ellipse cx="50" cy="17" rx="20" ry="4" fill="#CDD4DB" ${B}/><ellipse cx="50" cy="17" rx="13" ry="2.4" fill="#A9B3BD"/>
      ${sombra("M60 16h5q5 0 5 5v64q0 5-5 5h-5z", ".16")}${luz(35, 23, 4.5, 60)}`,
    latabaja: (a, b, k) => `<rect x="18" y="52" width="64" height="34" rx="6" fill="${a}" ${B}/><rect x="18" y="60" width="64" height="18" fill="${b}"/>
      <path d="M42 69q8-6 16 0-8 6-16 0zM58 69l6-4v8z" fill="${k}"/><ellipse cx="50" cy="52" rx="32" ry="8" fill="#DDE3E9" ${B}/><ellipse cx="50" cy="52" rx="25" ry="5.5" fill="#C3CBD3"/>
      <path d="M31 50q4-4 9 0" stroke="#8F9AA5" stroke-width="2.5" fill="none" stroke-linecap="round"/>${sombra("M70 56h6q6 0 6 6v18q0 6-6 6h-6z")}`,
    frasco: (a, b, k) => `<rect x="30" y="17" width="40" height="14" rx="3" fill="${k}" ${B}/>
      <path d="M31 31h38q7 0 7 8v43q0 9-9 9H33q-9 0-9-9V39q0-8 7-8z" fill="${a}" ${B}/><rect x="24" y="48" width="52" height="26" fill="${b}"/>
      <circle cx="50" cy="61" r="7" fill="${k}"/>${sombra("M62 31h7q7 0 7 8v43q0 9-9 9h-5z")}${luz(29, 36, 5, 48)}`,
    barra: (a, b, k) => `<path d="M16 50l12-10h56l-12 10z" fill="${a}" ${B}/><path d="M16 50l12-10h56l-12 10z" fill="#fff" opacity=".35"/>
      <rect x="16" y="50" width="56" height="30" fill="${a}" ${B}/><path d="M72 50l12-10v30l-12 10z" fill="${a}" ${B}/>${sombra("M72 50l12-10v30l-12 10z", ".18")}
      <rect x="16" y="58" width="56" height="12" fill="${b}"/><path d="M72 58l12-10v12l-12 10z" fill="${b}"/>${sombra("M72 58l12-10v12l-12 10z", ".18")}<circle cx="44" cy="64" r="3.5" fill="${k}"/>`,
    queso: (a, b, k) => `<path d="M16 54l22-16h46l-22 16z" fill="${a}" ${B}/><path d="M16 54h46v30H16z" fill="${b}" ${B}/><path d="M62 54l22-16v30L62 84z" fill="${k}" ${B}/>
      <path d="M20 90l16-24 16 24z" fill="${a}" ${B}/>${sombra("M36 66l16 24H38z", ".08")}<circle cx="30" cy="62" r="2" fill="${k}"/><circle cx="48" cy="72" r="2.5" fill="${k}"/>`,
    jamon: (a, b, k) => `<ellipse cx="26" cy="60" rx="12" ry="17" fill="${k}"/><rect x="26" y="43" width="40" height="34" fill="${k}"/>
      <path d="M38 43v34M50 43v34" stroke="#fff" stroke-opacity=".55" stroke-width="1.6"/><ellipse cx="66" cy="60" rx="12" ry="17" fill="${a}" ${B}/>
      <ellipse cx="66" cy="60" rx="9" ry="13.5" fill="none" stroke="${b}" stroke-width="2.2"/>
      <ellipse cx="40" cy="83" rx="18" ry="7.5" fill="${a}" ${B}/><ellipse cx="40" cy="83" rx="13.5" ry="5" fill="none" stroke="${b}" stroke-width="1.8"/>${luz(30, 47, 22, 4)}`,
    huevos: (a, b, k) => `<ellipse cx="31" cy="48" rx="9" ry="11.5" fill="${b}" ${B}/><ellipse cx="50" cy="46" rx="9" ry="11.5" fill="${b}" ${B}/><ellipse cx="69" cy="48" rx="9" ry="11.5" fill="${b}" ${B}/>
      <path d="M14 54q9 7 18 0 9 7 18 0 9 7 18 0 9 7 18 0l-6 32H20z" fill="${a}" ${B}/><path d="M32 60v24M50 60v24M68 60v24" stroke="${k}" stroke-width="1.6"/>
      ${sombra("M72 58q6-1 14-4l-6 32h-8z", ".1")}<rect x="26" y="40" width="3" height="8" rx="1.5" fill="#fff" opacity=".6"/>`,
    vaso: (a, b, k) => `<rect x="27" y="19" width="46" height="7" rx="2" fill="#D9DEE3" ${B}/><path d="M30 26h40l-5 64H35z" fill="${a}" ${B}/>
      <path d="M31.4 44h37.2l-1.8 24H33.2z" fill="${b}"/><circle cx="50" cy="56" r="6" fill="#fff"/><circle cx="50" cy="56" r="2.6" fill="${k}"/>${sombra("M60 26h10l-5 64h-7z", ".1")}`,
    pan: (a, b, k) => `<path d="M20 52q0-24 30-24t30 24v32q0 6-6 6H26q-6 0-6-6z" fill="${a}" ${B}/><path d="M27 54q0-17 23-17t23 17v30H27z" fill="${b}"/>
      <circle cx="40" cy="58" r="1.6" fill="${a}" opacity=".6"/><circle cx="56" cy="66" r="1.6" fill="${a}" opacity=".6"/><circle cx="46" cy="76" r="1.6" fill="${a}" opacity=".6"/>
      <rect x="44" y="22" width="12" height="7" rx="2" fill="${k}"/>${sombra("M68 34q12 6 12 18v32q0 6-6 6h-6z", ".1")}`,
    canilla: (a, b, k) => `<g transform="rotate(-24 50 56)"><rect x="6" y="45" width="88" height="22" rx="11" fill="${a}" ${B}/>
      <path d="M24 49l8 13M40 49l8 13M56 49l8 13M72 49l7 11" stroke="${b}" stroke-width="3.6" stroke-linecap="round"/>
      <rect x="10" y="58" width="80" height="8" rx="4" fill="${k}" opacity=".45"/>${luz(16, 48, 66, 3)}</g>`,
    chocolate: (a, b, k) => `<g transform="rotate(-12 50 56)"><rect x="56" y="34" width="26" height="42" rx="2" fill="${k}" ${B}/>
      <rect x="58" y="36" width="22" height="38" fill="${a}"/><path d="M69 36v38M58 49h22M58 62h22" stroke="#000" stroke-opacity=".25" stroke-width="1.5"/>
      <rect x="16" y="32" width="46" height="46" rx="3" fill="${b}" ${B}/><rect x="16" y="49" width="46" height="12" fill="#fff" opacity=".85"/><rect x="24" y="53" width="26" height="4" rx="2" fill="${b}"/>${luz(20, 36, 36, 3)}</g>`,
    galletas: (a, b, k) => `<path d="M14 50l-6-3v22l6-3z" fill="${a}"/><rect x="12" y="42" width="68" height="32" rx="14" fill="${a}" ${B}/>
      <rect x="30" y="42" width="22" height="32" fill="${k}"/><circle cx="41" cy="58" r="7" fill="${b}"/><ellipse cx="80" cy="58" rx="8" ry="16" fill="${b}" ${B}/>
      <ellipse cx="80" cy="58" rx="5" ry="11" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="1.5"/>${luz(18, 46, 56, 4)}`,
    snack: (a, b, k) => `<path d="M26 18h48l-2 7q6 30 0 58l2 7H26l2-7q-6-28 0-58z" fill="${a}" ${B}/>${sombra("M26 18h48v7H26zM26 83h48v7H26z")}
      <ellipse cx="50" cy="54" rx="16" ry="13" fill="${b}"/><path d="M39 57q11-14 22-2-9 11-22 2z" fill="${k}"/>${luz(33, 30, 5, 46)}`,
    papel: (a, b) => `<rect x="30" y="24" width="24" height="34" rx="3" fill="#EEEEEE" ${B}/><rect x="54" y="24" width="24" height="34" rx="3" fill="#E6E6E6" ${B}/>
      <rect x="22" y="44" width="28" height="44" rx="3" fill="${a}" ${B}/><rect x="50" y="44" width="28" height="44" rx="3" fill="${a}" ${B}/>
      <ellipse cx="36" cy="44" rx="14" ry="5" fill="#F4F4F4" ${B}/><ellipse cx="64" cy="44" rx="14" ry="5" fill="#F4F4F4" ${B}/>
      <ellipse cx="36" cy="44" rx="4.5" ry="1.8" fill="#C9BBA8"/><ellipse cx="64" cy="44" rx="4.5" ry="1.8" fill="#C9BBA8"/><rect x="22" y="60" width="56" height="13" fill="${b}"/>${sombra("M64 44h14v44H64z", ".08")}`,
    jabon: (a, b, k) => `<rect x="16" y="44" width="68" height="36" rx="17" fill="${a}" ${B}/><rect x="21" y="46" width="58" height="18" rx="9" fill="#fff" opacity=".35"/>
      <ellipse cx="50" cy="62" rx="15" ry="7.5" fill="none" stroke="${k}" stroke-width="2.6" opacity=".7"/>
      <circle cx="74" cy="34" r="6" fill="${b}" ${B}/><circle cx="62" cy="26" r="4" fill="${b}" ${B}/><circle cx="80" cy="22" r="3" fill="${b}" ${B}/>`,
    tubo: (a, b, k) => `<g transform="rotate(-20 50 56)"><rect x="8" y="44" width="8" height="24" rx="1.5" fill="${a}" ${B}/>
      <path d="M14 46h56l10 6v8l-10 6H14z" fill="${a}" ${B}/><rect x="30" y="46" width="24" height="20" fill="${b}"/><rect x="80" y="49" width="10" height="14" rx="2" fill="${k}" ${B}/>${luz(18, 49, 48, 3)}</g>`,
    otro: (a, b, k) => `<rect x="33" y="10" width="11" height="30" rx="4" fill="#2E9E44"/><circle cx="58" cy="26" r="10" fill="${k}"/><path d="M55 16q3-4 7-2" stroke="#2E7D32" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M24 34h52l4 54H20z" fill="${a}" ${B}/><path d="M24 34h52v7H24z" fill="${b}"/>${sombra("M64 34h12l4 54H68z", ".1")}<path d="M38 50q12 8 24 0" stroke="${b}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  };
  const ALTO = { botella: 1.08, carton: 1, caja: 1, bolsa: 0.96, papel: 0.92, frasco: 0.86, lata: 0.86, vaso: 0.84, snack: 0.92, otro: 0.96 };
  const datosDibujo = (id) => DIB.get(id) || DIB.get("otro") || ["otro", "", "otro", "#C8955C", "#A87440", "#E2231A"];
  const dentroDibujo = (id) => { const d = datosDibujo(id); return (FORMAS[d[2]] || FORMAS.otro)(d[3], d[4], d[5]); };
  const svgDibujo = (id, conSombra) => `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${conSombra !== false ? '<ellipse cx="50" cy="93" rx="30" ry="4.5" fill="#000" opacity=".12"/>' : ""}${dentroDibujo(id)}</svg>`;
  const fotoDe = (p) => (EU.miniatura || EU.url)(p.foto);
  const imagenHTML = (p) => { const f = fotoDe(p); return f ? `<img src="${esc(f)}" alt="" loading="lazy">` : svgDibujo(p.dibujo); };

  /* ───────── Catálogo ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const CATS = (c.catalogo.categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 30)).map((k) => ({ id: String(k.id), nombre: limpiar(k.nombre, 30), dibujo: k.dibujo || "otro", nota: limpiar(k.nota, 120) }));
  const CAT = new Map(CATS.map((k) => [k.id, k]));
  const PRODUCTOS = (c.catalogo.productos || []).filter((p) => p && p.id && limpiar(p.nombre, 60) && CAT.has(String(p.cat))).map((p) => {
    const pres = (Array.isArray(p.presentaciones) ? p.presentaciones : []).filter((x) => Array.isArray(x) && limpiar(x[0], 30))
      .map((x) => ({ nombre: limpiar(x[0], 30), precio: leerPrecio(x[1]) })).filter((x) => x.precio > 0);
    const precio = pres.length ? Math.min.apply(null, pres.map((x) => x.precio)) : leerPrecio(p.precio);
    const antes = pres.length <= 1 ? leerPrecio(p.antes) : 0;
    return { id: String(p.id), cat: String(p.cat), nombre: limpiar(p.nombre, 60), desc: limpiar(p.desc, 160), dibujo: p.dibujo || (CAT.get(String(p.cat)) || {}).dibujo || "otro",
      foto: p.foto || "", pres, precio, antes: antes > precio ? antes : 0, destacado: !!p.destacado, sugerido: !!p.sugerido, agotado: !!p.agotado || !(precio > 0) };
  });
  const POR_ID = new Map(PRODUCTOS.map((p) => [p.id, p]));
  const varios = (p) => p.pres.length > 1;
  const medidaDe = (p) => (p.pres.length === 1 ? p.pres[0].nombre : "");
  const opcionUnica = (p) => (p.pres.length === 1 ? p.pres[0].nombre : "");
  const precioDe = (p, op) => { const x = p.pres.find((y) => y.nombre === op); return x ? x.precio : p.precio; };
  const claveStock = (id, op) => EU.stock.clave("catalogo.productos", id, op || "");
  const nombreLinea = (p, op) => p.nombre + (op ? " (" + op + ")" : "");
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en la tienda" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:bodegon:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const carrito = new Map(); // "id|tamaño" → { id, op, cant }
  const k = (id, op) => id + "|" + (op || "");
  const yo = memoria.datos() || {};
  const guardado = ss.leer(CLAVE) || {};
  (Array.isArray(guardado.lineas) ? guardado.lineas : []).forEach((l) => {
    const p = l && POR_ID.get(String(l.id));
    if (!p || p.agotado) return;
    const op = varios(p) ? (p.pres.some((x) => x.nombre === l.op) ? l.op : "") : opcionUnica(p);
    if (varios(p) && !op) return;
    const cant = EU.stock.tope(claveStock(p.id, op), Math.min(99, Math.floor(Number(l.cant) || 0)));
    if (cant > 0) carrito.set(k(p.id, op), { id: p.id, op, cant });
  });
  let tipo = TIPOS.some((t) => t.id === guardado.tipo) ? guardado.tipo : TIPOS.some((t) => t.id === yo.tipo) ? yo.tipo : (TIPOS[0] || {}).id || "llevar";
  let pago = guardado.pago || yo.pago || "";
  const guardar = () => ss.poner(CLAVE, { lineas: [...carrito.values()], tipo, pago });

  const lineas = () => [...carrito.values()].map((l) => Object.assign({ p: POR_ID.get(l.id) }, l)).filter((l) => l.p);
  const cuenta = () => lineas().reduce((s, l) => s + l.cant, 0);
  const subtotal = () => redondear(lineas().reduce((s, l) => s + l.cant * precioDe(l.p, l.op), 0));
  const enCarrito = (id) => lineas().filter((l) => l.id === id).reduce((s, l) => s + l.cant, 0);
  const esDelivery = () => tipo === "delivery";
  const delivery = () => (esDelivery() && cuenta() ? EU.costoDelivery(subtotal()) : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => redondear(subtotal() - descuento().monto + delivery());

  function cambiar(id, op, delta) {
    const p = POR_ID.get(id);
    if (!p || p.agotado) return false;
    const llave = k(id, op), antes = carrito.has(llave) ? carrito.get(llave).cant : 0;
    const n = Math.max(0, Math.min(99, antes + delta));
    if (delta > 0 && !EU.stock.alcanza(claveStock(id, op), n, nombreLinea(p, op))) return false;
    if (n > 0) carrito.set(llave, { id, op, cant: n }); else carrito.delete(llave);
    guardar();
    // Con una hoja abierta el cliente ya ve su pedido cambiar: el aviso solo taparía la lista
    if (delta > 0 && !antes && $("#hoja").hidden && $("#hoja-tam").hidden) toast(tr("Agregado al pedido"));
    if (delta > 0) EU.mascotaBrinca();
    actualizar(id);
    return true;
  }

  /* ───────── Precio de hablador: $1²⁰, 1,20 €, $1.900 ───────── */
  function tagHTML(n, chico) {
    const t = usd(n);
    const m = /^(-?)(\$?)([\d.]+?)(?:([.,])(\d{2}))?(\s?€)?$/.exec(t);
    if (!m) return `<span class="tag${chico ? " chico" : ""}">${esc(t)}</span>`;
    const [, signo, mon, ent, , dec, eur] = m;
    return `<span class="tag${chico ? " chico" : ""}" role="img" aria-label="${esc(t)}">${mon ? `<small class="mon">${mon}</small>` : ""}${signo}${esc(ent)}${dec ? `<small class="dec">${dec}</small>` : ""}${eur ? `<small class="dec">€</small>` : ""}</span>`;
  }
  const bsHTML = (n) => (EU.tasa() > 0 ? `<span class="medida">${esc(EU.bs(n))}</span>` : "");

  /* ───────── Portada ───────── */
  const n = c.negocio;
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const logo = (EU.miniatura || EU.url)(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  else $("#logo").textContent = sitio.nombre.replace(/^(bodeg[oó]n|abasto|minimercado|bodega)\s+/i, "").trim().charAt(0).toUpperCase() || "B";
  const portada = c.portada || {};
  if (limpiar(portada.nota, 40)) { $("#nota-portada").textContent = limpiar(portada.nota, 40); $("#nota-portada").hidden = false; }
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado span").textContent = e.texto;
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);
  if (GRATIS > 0) { $("#hablador-txt").textContent = "en compras desde " + EU.dineroCorto(GRATIS); $("#hablador").hidden = false; }

  /* La repisa dibujada: los productos sin foto, parados sobre la tabla, con sus habladores */
  const estante = $("#estante");
  if (portada.estante === false) estante.hidden = true;
  else {
    const vistos = new Set(), orden = [];
    const porCat = CATS.map((cat) => PRODUCTOS.filter((p) => p.cat === cat.id && !fotoDe(p)));
    for (let i = 0; i < 12; i++) porCat.forEach((lista) => { const p = lista[i]; if (p && !vistos.has(p.dibujo)) { vistos.add(p.dibujo); orden.push(p.dibujo); } });
    // Con pocos dibujos se rellena la repisa con la familia del negocio: una tienda de limpieza no muestra harina ni huevos
    const LIMPIEZA = ["detergente", "lavaplatos", "cloro", "suavizante", "papel", "jabon", "crema", "champu", "panales"];
    const propios = orden.length ? orden : CATS.map((cat) => cat.dibujo).filter((d) => d && d !== "otro");
    const deLimpieza = propios.length && propios.filter((d) => LIMPIEZA.includes(d)).length * 2 > propios.length;
    const relleno = deLimpieza ? LIMPIEZA : ["harina", "aceite", "leche", "cafe", "refresco", "huevos", "detergente", "galletas", "queso", "papel", "agua", "pasta"];
    const muestra = orden.length >= 4 ? orden : orden.concat(relleno.filter((d) => !orden.includes(d)));
    const dibujarEstante = () => {
      const W = estante.clientWidth, H = estante.clientHeight;
      if (!W || !H) return;
      const tabla = H - 16, s = Math.min(H * 0.86, 118), paso = s * 0.74;
      let x = -s * 0.12, i = 0, piezas = "", tags = "";
      while (x < W + s * 0.2) {
        const id = muestra[i % muestra.length], d = datosDibujo(id), f = ALTO[d[2]] || 0.82, t = s * f;
        piezas += `<svg x="${x.toFixed(1)}" y="${(tabla - t * 0.92).toFixed(1)}" width="${t.toFixed(1)}" height="${t.toFixed(1)}" viewBox="0 0 100 100">${dentroDibujo(id)}</svg>`;
        if (i % 3 === 1) tags += `<rect x="${(x + t * 0.3).toFixed(1)}" y="${tabla + 3}" width="${Math.round(t * 0.42)}" height="11" rx="1.5" style="fill:var(--amarillo)"/><rect x="${(x + t * 0.3).toFixed(1)}" y="${tabla + 3}" width="3" height="11" style="fill:var(--rojo-hondo)"/>`;
        x += paso * (0.9 + ((i * 37) % 5) / 25);
        i++;
      }
      estante.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><rect width="${W}" height="${tabla}" fill="#000" opacity=".16"/>
        ${piezas}<rect y="${tabla}" width="${W}" height="16" fill="#8A5A30"/><rect y="${tabla}" width="${W}" height="4" fill="#B98552"/>${tags}</svg>`;
    };
    dibujarEstante();
    if ("ResizeObserver" in window) { const roEstante = new ResizeObserver(dibujarEstante); roEstante.observe(estante); }
  }

  /* ───────── Pasillos y tarjetas ───────── */
  const CON_PRODUCTOS = CATS.filter((cat) => PRODUCTOS.some((p) => p.cat === cat.id));
  $("#chips").innerHTML = CON_PRODUCTOS.map((cat, i) => `<button class="chip" type="button" data-cat="${esc(cat.id)}" aria-pressed="${i === 0}">${svgDibujo(cat.dibujo, false)}<span>${esc(cat.nombre)}</span></button>`).join("");

  function controlHTML(p) {
    if (p.agotado) return `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`;
    if (varios(p)) {
      const n = enCarrito(p.id);
      return n ? `<button class="agregar suave" type="button" data-tam="${esc(p.id)}">${esc(tr("En tu pedido") + ": " + n)}</button>`
        : `<button class="agregar" type="button" data-tam="${esc(p.id)}">${tr("Elegir tamaño")}</button>`;
    }
    const op = opcionUnica(p), cant = (carrito.get(k(p.id, op)) || {}).cant || 0;
    if (!cant) return `<button class="agregar" type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}"><span aria-hidden="true">+</span> ${tr("Agregar")}</button>`;
    return `<div class="paso"><button type="button" data-menos="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Uno menos") + ": " + p.nombre)}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Uno más") + ": " + p.nombre)}">+</button></div>`;
  }
  function tarjeta(p) {
    const quedan = !p.agotado && !varios(p) ? EU.stock.etiqueta(claveStock(p.id, opcionUnica(p))) : "";
    const pct = p.antes ? Math.round((1 - p.precio / p.antes) * 100) : 0;
    return `<article class="prod${p.agotado ? " agotado" : ""}" data-pid="${esc(p.id)}" data-eu-producto>
      <div class="prod-img">${imagenHTML(p)}${pct >= 1 ? `<span class="cinta">-${pct}%</span>` : ""}</div>
      <div class="prod-info">
        <h3>${esc(p.nombre)}</h3>
        ${medidaDe(p) ? `<span class="medida">${esc(medidaDe(p))}</span>` : varios(p) ? `<span class="medida">${esc(p.pres.map((x) => x.nombre).join(" · "))}</span>` : ""}
        ${quedan ? `<span class="eu-quedan">${esc(quedan)}</span>` : ""}
        <div class="precio-fila">${varios(p) ? `<span class="desde">${tr("desde")}</span>` : ""}${tagHTML(p.precio)}${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s>` : ""}</div>
        ${bsHTML(p.precio)}
      </div>
      <div class="prod-acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div>
    </article>`;
  }
  function pintarTienda() {
    const destacados = PRODUCTOS.filter((p) => p.destacado && !p.agotado).slice(0, 12);
    $("#ofertas").hidden = !destacados.length;
    $("#ofertas-t").textContent = limpiar((c.menu || {}).tituloOfertas, 30) || "Ofertas de la semana";
    $("#fila-ofertas").innerHTML = destacados.map(tarjeta).join("");
    $("#secciones").innerHTML = CON_PRODUCTOS.map((cat) => {
      const lista = PRODUCTOS.filter((p) => p.cat === cat.id);
      return `<section class="bloque" id="pasillo-${esc(cat.id)}" aria-label="${esc(cat.nombre)}">
        <div class="bloque-h">${svgDibujo(cat.dibujo, false)}<div><h2>${esc(cat.nombre)}</h2>${cat.nota ? `<p>${esc(cat.nota)}</p>` : ""}</div></div>
        <div class="rejilla">${lista.map(tarjeta).join("")}</div></section>`;
    }).join("") || `<p class="vacio"><b>${tr("Pronto publicaremos nuestros productos.")}</b></p>`;
  }
  function refrescarTarjetas(id) {
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => { el.innerHTML = controlHTML(POR_ID.get(id)); });
  }

  /* ───────── Buscador ───────── */
  const conBuscador = (c.menu || {}).buscador !== false && PRODUCTOS.length > 0;
  $("#abrir-buscar").hidden = !conBuscador;
  function abrirBuscador(si) {
    $("#buscar-caja").hidden = !si;
    $("#chips").hidden = si;
    $("#abrir-buscar").hidden = si || !conBuscador;
    if (si) { $("#buscar").focus(); return; }
    $("#buscar").value = "";
    filtrar("");
  }
  function filtrar(texto) {
    const q = normalizar(texto).trim();
    $("#resultados").hidden = !q;
    $("#secciones").hidden = !!q;
    if (!q) { $("#ofertas").hidden = !PRODUCTOS.some((p) => p.destacado && !p.agotado); return; }
    $("#ofertas").hidden = true;
    const palabras = q.split(/\s+/);
    const lista = PRODUCTOS.filter((p) => { const t = normalizar([p.nombre, p.desc, (CAT.get(p.cat) || {}).nombre, p.pres.map((x) => x.nombre).join(" ")].join(" ")); return palabras.every((w) => t.includes(w)); });
    const titulo = limpiar(texto, 40);
    $("#resultados").innerHTML = `<section class="bloque"><div class="bloque-h"><h2>${esc("Resultados para “" + titulo + "”")}</h2><span class="cuantos">${lista.length}</span></div>`
      + (lista.length ? `<div class="rejilla">${lista.map(tarjeta).join("")}</div>` : `<p class="vacio"><b>${esc("No encontramos “" + titulo + "”")}</b>${tr("Escríbelo en tu pedido, en «¿Algo que no está en la lista?», y te decimos si lo tenemos.")}</p>`) + "</section>";
  }
  let buscarT;
  $("#abrir-buscar").addEventListener("click", () => abrirBuscador(true));
  $("#buscar-cerrar").addEventListener("click", () => abrirBuscador(false));
  $("#buscar").addEventListener("input", (e) => { clearTimeout(buscarT); buscarT = setTimeout(() => filtrar(e.target.value), 120); });
  $("#buscar").addEventListener("keydown", (e) => { if (e.key === "Escape") abrirBuscador(false); if (e.key === "Enter") e.target.blur(); });

  /* ───────── Medidor del delivery gratis ───────── */
  const CAMION = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 3h14v11H1zM15 7h5l4 4v3h-9z"/><circle cx="6" cy="16" r="2.5" fill="var(--tarjeta)"/><circle cx="19" cy="16" r="2.5" fill="var(--tarjeta)"/></svg>';
  const CHEQUE = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="10" r="9"/><path d="M8.5 10.2l3 3 6-6.4"/></svg>';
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
    el.querySelector(".med-txt").innerHTML = (e.listo ? CHEQUE : CAMION) + `<span>${esc(e.texto)}</span>`;
    el.querySelector(".pista i").style.width = e.pct.toFixed(1) + "%";
  }

  /* ───────── Barra fija ───────── */
  function pintarBarra(saltar) {
    const u = cuenta();
    $("#cuenta").textContent = u;
    $("#total-barra").textContent = u ? usd(total()) : "";
    $("#barra").classList.toggle("vacia", !u);
    $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u + " · " + usd(total()) : ""));
    pintarMedidor($("#medidor-barra"), estadoGratis());
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }

  /* ───────── Hoja del pedido ───────── */
  function pintarSugeridos(e) {
    const caja = $("#sugeridos");
    const lista = e && !e.listo && cuenta() && esDelivery() ? PRODUCTOS.filter((p) => p.sugerido && !p.agotado && !enCarrito(p.id)).slice(0, 8) : [];
    caja.hidden = !lista.length;
    if (!lista.length) return;
    $("#sug-t").textContent = "Agrega " + usd(e.falta) + " más y el delivery es gratis";
    $("#sug-fila").innerHTML = lista.map((p) => {
      const x = p.pres.slice().sort((a, b) => a.precio - b.precio)[0], op = x ? x.nombre : "", precio = x ? x.precio : p.precio;
      return `<div class="sug">${fotoDe(p) ? `<img src="${esc(fotoDe(p))}" alt="" loading="lazy">` : svgDibujo(p.dibujo, false)}<b>${esc(nombreLinea(p, op))}</b>
        <div class="fila">${tagHTML(precio, true)}<button class="mas" type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}">+</button></div></div>`;
    }).join("");
  }
  function pintarLineas() {
    $("#lineas").innerHTML = lineas().map((l) => {
      const u = precioDe(l.p, l.op);
      return `<div class="linea"><div class="mini-img">${imagenHTML(l.p)}</div>
        <div><h4>${esc(l.p.nombre)}</h4><span class="sub">${esc((l.op ? l.op + " · " : "") + usd(u))}</span></div>
        <div class="der"><b>${esc(usd(u * l.cant))}</b><div class="paso mini"><button type="button" data-menos="${esc(l.id)}" data-op="${esc(l.op)}" aria-label="${esc(tr("Uno menos") + ": " + l.p.nombre)}">−</button><span class="num">${l.cant}</span><button type="button" data-mas="${esc(l.id)}" data-op="${esc(l.op)}" aria-label="${esc(tr("Uno más") + ": " + l.p.nombre)}">+</button></div></div></div>`;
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
    if (EU.tasa() > 0) filas.push(`<div class="bs"><span>${esc(EU.bs(total()))}</span></div>`);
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
    const e = estadoGratis();
    pintarMedidor($("#medidor-hoja"), e);
    pintarSugeridos(e);
    pintarLineas();
    $("#campo-dir").hidden = !esDelivery();
    const enc = document.getElementById("campo-enc");
    if (enc) enc.hidden = tipo !== "encomienda";
    pintarPago();
    cupon.actualizar();
    pintarCuentas();
  }
  function actualizar(id) {
    if (id) refrescarTarjetas(id);
    pintarBarra(!!id);
    pintarHoja();
    const tamAbierta = !$("#hoja-tam").hidden && $("#hoja-tam").dataset.pid;
    if (tamAbierta) pintarTamanos(POR_ID.get(tamAbierta));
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
  function cerrar(hoja, velo, desdeAtras) {
    if (hoja.hidden) return;
    hoja.hidden = true; velo.hidden = true;
    if ($("#hoja").hidden && $("#hoja-tam").hidden) { document.body.style.overflow = ""; if (abiertaCon && abiertaCon.focus) abiertaCon.focus({ preventScroll: true }); abiertaCon = null; }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === hoja.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  let propios = 0; // los «atrás» que hace la página al cerrar con el botón: no deben cerrar la otra hoja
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

  /* Hoja de tamaños (charcutería por peso, huevos, refrescos…) */
  function pintarTamanos(p) {
    if (!p) return;
    $("#tam-t").textContent = p.nombre;
    $("#tam-b").innerHTML = `<div class="tam-cab"><div class="mini-img">${imagenHTML(p)}</div><div><b>${tr("Elige el tamaño")}</b>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}</div></div>
      <div class="tamanos">${p.pres.map((x) => {
        const cant = (carrito.get(k(p.id, x.nombre)) || {}).cant || 0, clave = claveStock(p.id, x.nombre), sin = EU.stock.de(clave) === 0;
        const quedan = sin ? "" : EU.stock.etiqueta(clave);
        return `<div class="tamano${sin ? " agotada" : ""}"><b>${esc(x.nombre)}</b><div class="der">${sin ? `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`
          : cant ? `<div class="paso"><button type="button" data-menos="${esc(p.id)}" data-op="${esc(x.nombre)}" aria-label="${esc(tr("Uno menos") + ": " + nombreLinea(p, x.nombre))}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" data-op="${esc(x.nombre)}" aria-label="${esc(tr("Uno más") + ": " + nombreLinea(p, x.nombre))}">+</button></div>`
          : `<button class="agregar" type="button" data-mas="${esc(p.id)}" data-op="${esc(x.nombre)}" aria-label="${esc(tr("Agregar") + ": " + nombreLinea(p, x.nombre))}">+ ${tr("Agregar")}</button>`}</div>
          <div>${tagHTML(x.precio, true)}${quedan ? ` <span class="eu-quedan">${esc(quedan)}</span>` : ""}</div></div>`;
      }).join("")}</div>`;
  }
  function abrirTamanos(id) {
    const p = POR_ID.get(id);
    if (!p || p.agotado) return;
    $("#hoja-tam").dataset.pid = id;
    pintarTamanos(p);
    abrir($("#hoja-tam"), $("#velo-tam"));
  }

  /* ───────── Datos de quien compra ───────── */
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
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200), extra = limpiar($("#extra").value, 200);
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 🛒",
      "*Código:* " + cod,
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
      "*Entrega:* " + (t ? t.nombre : ""),
    ].concat(esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map((l) => "- " + l.cant + "x " + nombreLinea(l.p, l.op) + " - " + usd(l.cant * precioDe(l.p, l.op))),
      extra ? ["", "*También necesito:* " + extra] : [],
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
    const usos = lineas().map((l) => ({ clave: claveStock(l.id, l.op), cantidad: l.cant, nombre: nombreLinea(l.p, l.op) }));
    if (!EU.stock.revisar(usos)) { e.preventDefault(); return; }
    const cod = codigo(), url = EU.wa(mensaje(cod)), t = TIPOS.find((x) => x.id === tipo);
    e.currentTarget.href = url; // el navegador abre WhatsApp con este enlace al terminar el clic
    EU.registrarPedido({
      items: lineas().map((l) => ({ nombre: nombreLinea(l.p, l.op), cantidad: l.cant, precio: precioDe(l.p, l.op), clave: claveStock(l.id, l.op) })),
      total: total(), tipo: t && t.nombre, pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: nombreLinea(l.p, l.op), cantidad: l.cant })), total: total(), datos: { lineas: lineas().map((l) => ({ id: l.id, op: l.op, cant: l.cant })), tipo } },
    });
    setTimeout(() => mostrarListo(cod, url), 0);
  }
  function mostrarListo(cod, url) {
    $("#pedido-lleno").hidden = true;
    const caja = $("#pedido-listo");
    caja.hidden = false;
    caja.innerHTML = `${svgDibujo("otro")}<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.")}</p>
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${tr("Abrir WhatsApp otra vez")}</a>
      <button class="seguir" type="button" id="otra-compra">${tr("Empezar otra compra")}</button></div>`;
    $("#otra-compra").addEventListener("click", () => {
      const ids = new Set(lineas().map((l) => l.id));
      carrito.clear(); $("#notas").value = ""; $("#extra").value = "";
      guardar();
      ids.forEach((id) => refrescarTarjetas(id));
      caja.hidden = true;
      cerrarPedido();
      actualizar();
      toast(tr("Listo para otra compra"));
    });
  }

  /* ───────── Eventos ───────── */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-mas],[data-menos],[data-tam],[data-cat],[data-cerrar],[data-cerrar-tam],#ver-pedido,#velo,#velo-tam,#of-ant,#of-sig");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-tam" || el.hasAttribute("data-cerrar-tam")) { cerrar($("#hoja-tam"), $("#velo-tam")); return; }
    if (el.id === "ver-pedido") { abrirPedido(); return; }
    if (el.id === "of-ant" || el.id === "of-sig") { const f = $("#fila-ofertas"); f.scrollBy({ left: (el.id === "of-sig" ? 1 : -1) * f.clientWidth * 0.8, behavior: EU.reducido ? "auto" : "smooth" }); return; }
    if (el.dataset.tam) { abrirTamanos(el.dataset.tam); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, el.dataset.op || "", 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, el.dataset.op || "", -1); return; }
    if (el.dataset.cat) {
      const sec = document.getElementById("pasillo-" + el.dataset.cat);
      if ($("#buscar-caja").hidden === false) abrirBuscador(false);
      if (sec) sec.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" });
    }
  });
  $("#fila-ofertas").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const f = e.currentTarget; f.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * f.clientWidth * 0.8, behavior: EU.reducido ? "auto" : "smooth" });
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
  function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1400); }

  /* Pasillo activo al bajar */
  if ("IntersectionObserver" in window) {
    const obsPasillos = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = en.target.id.replace("pasillo-", "");
        document.querySelectorAll(".chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === id)));
        const act = document.querySelector(`.chip[data-cat="${CSS.escape(id)}"]`);
        if (act) act.parentElement.scrollTo({ left: act.offsetLeft - act.parentElement.offsetLeft - 8, behavior: EU.reducido ? "auto" : "smooth" });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    setTimeout(() => document.querySelectorAll("#secciones .bloque").forEach((s) => obsPasillos.observe(s)), 0);
  }

  /* ───────── Información y arranque ───────── */
  $("#info").innerHTML = EU.htmlInfo({ titulo: "El bodegón", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(" · ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  pintarTienda();
  pintarBarra(false);
  memoria.rellenar({ nombre: $("#cliente"), direccion: $("#direccion") });
  if (EU.sellos) EU.sellos.montar($("#cliente")); // la casilla de la tarjeta de sellos, si el dueño la encendió
  memoria.ofrecerRepetir((datos) => {
    if (cuenta()) return 0;
    let cuantos = 0;
    (Array.isArray(datos && datos.lineas) ? datos.lineas : []).forEach((l) => {
      const p = l && POR_ID.get(String(l.id));
      if (!p || p.agotado) return;
      const op = varios(p) ? (p.pres.some((x) => x.nombre === l.op) ? l.op : "") : opcionUnica(p);
      if (varios(p) && !op) return;
      const cant = EU.stock.tope(claveStock(p.id, op), Math.min(99, Math.floor(Number(l.cant) || 0)));
      if (cant > 0) { carrito.set(k(p.id, op), { id: p.id, op, cant }); cuantos++; }
    });
    if (!cuantos) return 0;
    if (TIPOS.some((t) => t.id === datos.tipo)) { tipo = datos.tipo; const r = document.getElementById("t-" + tipo); if (r) r.checked = true; }
    guardar();
    pintarTienda();
    actualizar();
    abrirPedido();
    return cuantos;
  });
  textosPropios();

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Delivery gratis": ["Free delivery", "Entrega grátis", "Consegna gratuita"], "Pasillos del bodegón": ["Store aisles", "Corredores da loja", "Corsie del negozio"],
      "Buscar un producto": ["Search for a product", "Buscar um produto", "Cerca un prodotto"], "Busca harina, queso, refresco…": ["Search flour, cheese, soda…", "Busque farinha, queijo, refrigerante…", "Cerca farina, formaggio, bibite…"],
      "Cerrar": ["Close", "Fechar", "Chiudi"], "Ofertas de la semana": ["Deals of the week", "Ofertas da semana", "Offerte della settimana"],
      "Ver ofertas anteriores": ["See previous deals", "Ver ofertas anteriores", "Vedi offerte precedenti"], "Ver más ofertas": ["See more deals", "Ver mais ofertas", "Vedi altre offerte"],
      "El bodegón": ["The store", "A loja", "Il negozio"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"],
      "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"], "Para completar tu compra": ["To complete your order", "Para completar sua compra", "Per completare l'ordine"],
      "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en la tienda": ["I'll buy in the store", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: María González": ["E.g. Mary Smith", "Ex.: Maria Silva", "Es.: Maria Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "¿Algo que no está en la lista?": ["Something that's not on the list?", "Algo que não está na lista?", "Qualcosa che non è nella lista?"],
      "Ej: 2 plátanos maduros, 1 kg de tomates": ["E.g. 2 ripe plantains, 1 kg of tomatoes", "Ex.: 2 bananas-da-terra maduras, 1 kg de tomates", "Es.: 2 platani maturi, 1 kg di pomodori"],
      "Si lo tenemos, te lo sumamos y te confirmamos el precio por WhatsApp.": ["If we have it, we'll add it and confirm the price on WhatsApp.", "Se tivermos, somamos e confirmamos o preço pelo WhatsApp.", "Se ce l'abbiamo, lo aggiungiamo e ti confermiamo il prezzo su WhatsApp."],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: queso cortado en rebanadas finas": ["E.g. cheese cut in thin slices", "Ex.: queijo cortado em fatias finas", "Es.: formaggio tagliato a fette sottili"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir comprando": ["Keep shopping", "Continuar comprando", "Continua a comprare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega productos con el botón rojo.": ["Add products with the red button.", "Adicione produtos com o botão vermelho.", "Aggiungi prodotti con il pulsante rosso."],
      "Elige el tamaño": ["Choose the size", "Escolha o tamanho", "Scegli la misura"], "Elegir tamaño": ["Choose size", "Escolher tamanho", "Scegli misura"], "Listo": ["Done", "Pronto", "Fatto"],
      "En tu pedido": ["In your order", "No seu pedido", "Nel tuo ordine"], "Agregar": ["Add", "Adicionar", "Aggiungi"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"],
      "Agotado": ["Sold out", "Esgotado", "Esaurito"], "desde": ["from", "a partir de", "da"], "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Productos": ["Products", "Produtos", "Prodotti"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"], "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos un producto.": ["Add at least one product.", "Adicione pelo menos um produto.", "Aggiungi almeno un prodotto."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otra compra": ["Start another order", "Começar outra compra", "Inizia un altro ordine"], "Listo para otra compra": ["Ready for another order", "Pronto para outra compra", "Pronto per un altro ordine"],
      "Pronto publicaremos nuestros productos.": ["We'll publish our products soon.", "Em breve publicaremos nossos produtos.", "Presto pubblicheremo i nostri prodotti."],
      "Escríbelo en tu pedido, en «¿Algo que no está en la lista?», y te decimos si lo tenemos.": ["Write it in your order, under “Something that's not on the list?”, and we'll tell you if we have it.", "Escreva no seu pedido, em «Algo que não está na lista?», e dizemos se temos.", "Scrivilo nell'ordine, in «Qualcosa che non è nella lista?», e ti diciamo se ce l'abbiamo."],
      "Abierto todos los días": ["Open every day", "Aberto todos os dias", "Aperto tutti i giorni"], "Tu bodegón de confianza": ["Your trusted neighborhood store", "Seu mercadinho de confiança", "Il tuo negozio di fiducia"],
      "Cortamos al momento.": ["Sliced to order.", "Cortamos na hora.", "Affettiamo al momento."], "Pan del día.": ["Fresh bread daily.", "Pão do dia.", "Pane del giorno."], "Se entregan frías.": ["Delivered cold.", "Entregues geladas.", "Consegnate fredde."],
      "Víveres": ["Groceries", "Mercearia", "Alimentari"], "Charcutería": ["Deli", "Frios", "Salumeria"], "Lácteos y huevos": ["Dairy and eggs", "Laticínios e ovos", "Latticini e uova"], "Panadería": ["Bakery", "Padaria", "Panetteria"],
      "Bebidas": ["Drinks", "Bebidas", "Bevande"], "Chucherías": ["Snacks and sweets", "Guloseimas", "Snack e dolci"], "Limpieza": ["Cleaning", "Limpeza", "Pulizia"], "Cuidado personal": ["Personal care", "Cuidados pessoais", "Cura personale"],
    };
    const PAT = [
      [/^Te faltan (\$[\d.,]+|[\d.,]+ €) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (\$[\d.,]+|[\d.,]+ €)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^en compras desde (\$[\d.,]+|[\d.,]+ €)$/, ["on orders from $1", "em compras a partir de $1", "per ordini da $1"]],
      [/^Agrega (\$[\d.,]+|[\d.,]+ €) más y el delivery es gratis$/, ["Add $1 more and delivery is free", "Adicione mais $1 e a entrega é grátis", "Aggiungi $1 e la consegna è gratuita"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|En tu pedido): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Resultados para “(.+)”$/, ["Results for “$1”", "Resultados para “$1”", "Risultati per “$1”"]],
      [/^No encontramos “(.+)”$/, ["We couldn't find “$1”", "Não encontramos “$1”", "Non abbiamo trovato “$1”"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
