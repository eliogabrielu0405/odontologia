/* Plantilla Repuestos y lubricantes: el cliente elige su carro (pestaña de la marca y fila del modelo),
   ve el aceite que lleva con los litros y el cambio completo armado (aceite + filtro), y las tablas de
   repuestos muestran solo lo que le sirve. El pedido sale por WhatsApp con su carro escrito. */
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
  const viscosidad = (t) => normalizar(t).replace(/[^0-9w]/g, ""); // «5W-30», «5w30» y «5W 30» son lo mismo
  const LINEA = "----------------------------------------";
  const FLECHA = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 2.5 9.5 7 5 11.5"/></svg>';
  const CHEQUE = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 7.4 5.6 10.4 11.5 3.8"/></svg>';
  const EQUIS = '<svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8"/></svg>';

  /* ───────── Dibujos a línea de los repuestos (cuando no hay foto) ─────────
     k: pieza (blanco con línea), t: plano teñido, n: solo línea, g: línea gruesa, s: tinta sólida, h: rayado */
  const DIB = {
    aceite: () => `<rect class="k" x="41" y="9" width="16" height="9" rx="2"/><path class="k" d="M39 18h20v6l11 9v51q0 6-6 6H34q-6 0-6-6V33l11-9z"/>
      <rect class="h" x="62" y="36" width="5" height="47"/><rect class="t" x="31" y="46" width="30" height="26" rx="2"/><path class="n" d="M36 54h20M36 61h13"/>`,
    galon: () => `<path class="n" d="M56 25V16q0-4 4-4h10q4 0 4 4v20"/><rect class="k" x="27" y="14" width="15" height="10" rx="2"/>
      <path class="k" d="M20 34q0-10 10-10h34l12 12v48q0 6-6 6H26q-6 0-6-6z"/><rect class="h" x="69" y="40" width="4" height="44"/>
      <rect class="t" x="25" y="48" width="40" height="28" rx="2"/><path class="n" d="M31 56h26M31 63h18"/>`,
    liquido: () => `<rect class="t" x="40" y="10" width="20" height="18" rx="3"/><path class="n" d="M44 14v10M50 14v10M56 14v10"/>
      <path class="k" d="M35 28h30v56q0 6-6 6H41q-6 0-6-6z"/><rect class="h" x="58" y="32" width="4" height="54"/><path class="n" d="M40 52h18M40 59h12"/>`,
    spray: () => `<rect class="k" x="45" y="7" width="10" height="7" rx="1.5"/><path class="t" d="M36 31q0-17 14-17t14 17z"/>
      <rect class="k" x="34" y="31" width="32" height="58" rx="4"/><rect class="h" x="59" y="35" width="4" height="50"/><path class="n" d="M34 40h32M34 80h32"/>
      <rect class="t" x="39" y="48" width="18" height="24" rx="2"/>`,
    filtroaceite: () => `<rect class="k" x="25" y="30" width="50" height="56" rx="6"/><rect class="h" x="64" y="34" width="6" height="48"/>
      <rect class="t" x="25" y="44" width="50" height="22"/><path class="n" d="M31 72v10M38 73v10M45 73v10M52 73v10M59 73v10"/>
      <ellipse class="k" cx="50" cy="28" rx="25" ry="8"/><ellipse class="s" cx="50" cy="28" rx="7" ry="2.6"/><circle class="s" cx="34" cy="28" r="1.6"/><circle class="s" cx="66" cy="28" r="1.6"/><circle class="s" cx="50" cy="22.5" r="1.6"/>`,
    filtroaire: () => `<path class="k" d="M12 52v10l38 16 38-16V52"/><path class="h" d="M50 68v10l38-16V52z"/>
      <path class="t" d="M12 52l38-16 38 16-38 16z"/>
      <path class="n" d="M20 55.5 58 39.5M28 59 66 43M36 62.5 74 46.5M44 66 82 50"/>`,
    filtrogas: () => `<rect class="k" x="10" y="46" width="16" height="8" rx="2"/><rect class="k" x="74" y="46" width="16" height="8" rx="2"/>
      <rect class="k" x="24" y="34" width="52" height="32" rx="8"/><rect class="t" x="38" y="34" width="24" height="32"/><rect class="h" x="24" y="59" width="52" height="5"/>
      <path class="n" d="M43 50h14M52 45l5 5-5 5"/>`,
    pastillas: () => `<path class="k" d="M12 40q8-18 38-18t38 18l-6 9q-32-14-64 0z"/><path class="t" d="M20 45q30-13 60 0l-4 11q-26-10-52 0z"/>
      <path class="k" d="M12 64q8-18 38-18t38 18l-6 9q-32-14-64 0z"/><path class="t" d="M20 69q30-13 60 0l-4 11q-26-10-52 0z"/><circle class="s" cx="17" cy="41" r="2"/><circle class="s" cx="17" cy="65" r="2"/>`,
    bandas: () => `<path class="k" d="M16 50a34 34 0 0 1 68 0h-9a25 25 0 0 0-50 0z"/><path class="t" d="M22 50a28 28 0 0 1 56 0h-3a25 25 0 0 0-50 0z"/>
      <path class="k" d="M16 58a34 34 0 0 0 68 0h-9a25 25 0 0 1-50 0z"/><path class="t" d="M22 58a28 28 0 0 0 56 0h-3a25 25 0 0 1-50 0z"/>
      <path class="n" d="M30 54q3-3 6 0t6 0 6 0 6 0 6 0 6 0"/>`,
    disco: () => `<ellipse class="k" cx="50" cy="52" rx="38" ry="34"/><path class="h" d="M50 18a38 34 0 0 1 38 34h-6a32 28 0 0 0-32-28z"/>
      <ellipse class="n" cx="50" cy="52" rx="31" ry="27.5"/><ellipse class="t" cx="50" cy="52" rx="17" ry="15"/><ellipse class="k" cx="50" cy="52" rx="6" ry="5.3"/>
      <circle class="s" cx="50" cy="42" r="2"/><circle class="s" cx="59.5" cy="49" r="2"/><circle class="s" cx="56" cy="60" r="2"/><circle class="s" cx="44" cy="60" r="2"/><circle class="s" cx="40.5" cy="49" r="2"/>
      <circle class="n" cx="30" cy="36" r="1.6"/><circle class="n" cx="70" cy="68" r="1.6"/><circle class="n" cx="26" cy="58" r="1.6"/><circle class="n" cx="74" cy="46" r="1.6"/><circle class="n" cx="44" cy="79" r="1.6"/><circle class="n" cx="56" cy="25" r="1.6"/>`,
    bujia: () => `<rect class="k" x="45" y="5" width="10" height="9" rx="2"/><path class="k" d="M42 14h16l2 25H40z"/><path class="n" d="M41.5 21h17M41 27h18M40.6 33h19"/>
      <path class="t" d="M35 39h30v13H35z"/><path class="n" d="M45 39v13M55 39v13"/><rect class="k" x="42" y="52" width="16" height="22"/>
      <path class="n" d="M42 57l16-2M42 62l16-2M42 67l16-2M42 72l16-2"/><path class="n" d="M50 74v9M45 87h10"/>`,
    cables: () => `<path class="g" d="M22 18q4 30 8 50M40 16q0 32 4 52M58 16q2 30 0 52M76 18q-2 30-8 50"/>
      <rect class="t" x="24" y="66" width="12" height="20" rx="3"/><rect class="t" x="38" y="66" width="12" height="20" rx="3"/><rect class="t" x="52" y="66" width="12" height="20" rx="3"/><rect class="t" x="66" y="66" width="12" height="20" rx="3"/>
      <rect class="k" x="16" y="10" width="68" height="10" rx="3"/>`,
    bobina: () => `<rect class="k" x="32" y="10" width="34" height="18" rx="3"/><rect class="t" x="62" y="14" width="16" height="10" rx="2"/>
      <rect class="k" x="43" y="28" width="14" height="48"/><rect class="h" x="52" y="30" width="4" height="44"/><path class="n" d="M43 38h14M43 48h14M43 58h14"/>
      <path class="t" d="M40 76h20l-3 16H43z"/>`,
    amortiguador: () => `<circle class="k" cx="50" cy="12" r="7"/><circle class="s" cx="50" cy="12" r="2.4"/><rect class="k" x="47" y="19" width="6" height="17"/>
      <rect class="k" x="39" y="34" width="22" height="10" rx="2"/><rect class="t" x="37" y="44" width="26" height="40" rx="3"/><rect class="h" x="55" y="46" width="5" height="36"/>
      <circle class="k" cx="50" cy="90" r="7"/><circle class="s" cx="50" cy="90" r="2.4"/>`,
    terminal: () => `<rect class="k" x="8" y="45" width="46" height="11" rx="2"/><path class="n" d="M14 45v11M20 45v11M26 45v11M32 45v11"/>
      <circle class="k" cx="66" cy="50" r="17"/><rect class="h" x="56" y="57" width="20" height="7"/><path class="t" d="M56 37q10-14 20 0z"/><rect class="k" x="62" y="17" width="8" height="18" rx="1.5"/><path class="n" d="M62 23h8M62 28h8"/>`,
    meseta: () => `<path class="k" d="M14 70q-4-14 10-18l42-20q10-4 16 4l6 8q4 8-4 12L34 80q-16 6-20-10z"/><path class="h" d="M30 74l50-22-2-5-50 22z"/>
      <circle class="t" cx="24" cy="66" r="9"/><circle class="k" cx="24" cy="66" r="3.5"/><circle class="t" cx="76" cy="40" r="9"/><circle class="k" cx="76" cy="40" r="3.5"/>
      <circle class="k" cx="54" cy="58" r="6"/><circle class="s" cx="54" cy="58" r="2"/>`,
    correa: () => `<path class="k" d="M14 52q0-26 36-26t36 26-36 26-36-26zm8 0q0 19 28 19t28-19-28-19-28 19z" fill-rule="evenodd"/>
      <path class="n" d="M18 52q0-22 32-22t32 22-32 22-32-22" stroke-dasharray="3 4"/><path class="t" d="M44 26h12v8H44z"/>`,
    bomba: () => `<path class="k" d="M14 44q0-14 16-14h22l12 10v28q0 8-8 8H26q-12 0-12-12z"/><rect class="h" x="16" y="62" width="44" height="6"/>
      <rect class="k" x="62" y="46" width="8" height="12"/><circle class="t" cx="76" cy="52" r="15"/><circle class="k" cx="76" cy="52" r="6"/>
      <circle class="s" cx="76" cy="42" r="1.8"/><circle class="s" cx="85" cy="56" r="1.8"/><circle class="s" cx="67" cy="56" r="1.8"/><circle class="s" cx="22" cy="38" r="2"/><circle class="s" cx="46" cy="36" r="2"/>`,
    termostato: () => `<path class="n" d="M36 46l4 34M64 46l-4 34M40 80h20"/><path class="n" d="M44 52l12 4-12 4 12 4-12 4 12 4"/>
      <ellipse class="k" cx="50" cy="44" rx="32" ry="10"/><ellipse class="t" cx="50" cy="44" rx="13" ry="4.4"/><rect class="t" x="46" y="80" width="8" height="10" rx="2"/>`,
    bateria: () => `<rect class="t" x="27" y="16" width="9" height="8" rx="1"/><rect class="t" x="58" y="16" width="9" height="8" rx="1"/>
      <path class="k" d="M16 34l12-10h56l-12 10z"/><rect class="k" x="16" y="34" width="56" height="52"/><path class="h" d="M72 34l12-10v52l-12 10z"/><path class="n" d="M72 34l12-10v52l-12 10z"/>
      <rect class="t" x="16" y="48" width="56" height="18"/><path class="n" d="M26 57h8M30 53v8M58 57h8"/>`,
    bombillo: () => `<path class="k" d="M40 16q-11 6-11 22t11 24h20q11-8 11-24t-11-22z"/><path class="n" d="M44 30q6 6 12 0M44 42q6-5 12 0M50 30v12"/>
      <circle class="s" cx="50" cy="13" r="3"/><rect class="t" x="38" y="62" width="24" height="9"/><rect class="k" x="31" y="71" width="38" height="5" rx="1"/><path class="g" d="M42 77v12M50 77v12M58 77v12"/>`,
    plumilla: () => `<g transform="rotate(-20 50 50)"><rect class="k" x="6" y="44" width="88" height="9" rx="3"/><rect class="t" x="8" y="53" width="84" height="5" rx="2"/>
      <rect class="k" x="40" y="36" width="20" height="9" rx="2"/><path class="n" d="M16 44v-4h68v4"/></g>`,
    triangulo: () => `<path class="t" d="M50 12 90 82H10z"/><path class="k" d="M50 34 72 72H28z"/><path class="n" d="M30 82l-8 8M70 82l8 8"/>`,
    llave: () => `<g transform="rotate(-38 50 50)"><rect class="k" x="26" y="44" width="46" height="12" rx="4"/><rect class="h" x="30" y="51" width="38" height="4"/>
      <circle class="k" cx="18" cy="50" r="12"/><circle class="t" cx="18" cy="50" r="5.5"/>
      <path class="k" d="M70 40h8q12 0 14 10t-14 10h-8v-7h9q5 0 5-3t-5-3h-9z"/></g>`,
    escaner: () => `<rect class="k" x="26" y="10" width="48" height="66" rx="8"/><rect class="t" x="32" y="18" width="36" height="26" rx="2"/>
      <path class="n" d="M36 36l7-7 6 5 7-9 7 6"/><circle class="s" cx="40" cy="54" r="3"/><circle class="s" cx="50" cy="54" r="3"/><circle class="s" cx="60" cy="54" r="3"/>
      <rect class="h" x="34" y="62" width="32" height="7" rx="2"/><path class="n" d="M50 76v8q0 6 8 6h10"/><rect class="k" x="68" y="85" width="14" height="10" rx="2"/>`,
    otro: () => `<path class="k" d="M16 34l14-12h56l-14 12z"/><rect class="k" x="16" y="34" width="56" height="52"/><path class="h" d="M72 34l14-12v52l-14 12z"/><path class="n" d="M72 34l14-12v52l-14 12z"/>
      <path class="t" d="M38 34l14-12h10l-14 12z"/><rect class="t" x="38" y="34" width="10" height="20"/>`,
  };
  const svgDibujo = (id) => `<svg class="dib" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${(DIB[id] || DIB.otro)()}</svg>`;
  const fotoDe = (p) => (EU.miniatura || EU.url)(p.foto);
  const imagenHTML = (p) => { const f = fotoDe(p); return f ? `<img src="${esc(f)}" alt="" loading="lazy">` : svgDibujo(p.dibujo); };
  /* Fotos de las secciones: la que sube el dueño, o la de fábrica que va con el dibujo de la sección */
  const IMG = "/t/repuestos/img/";
  const FOTO_DIB = { aceite: "lubricantes", galon: "lubricantes", liquido: "lubricantes", spray: "accesorios", filtroaceite: "filtros", filtroaire: "filtros",
    filtrogas: "filtros", pastillas: "frenos", bandas: "frenos", disco: "frenos", bujia: "encendido", cables: "encendido", bobina: "encendido",
    amortiguador: "suspension", terminal: "suspension", meseta: "suspension", correa: "motor", bomba: "motor", termostato: "motor",
    bateria: "electrico", bombillo: "electrico", plumilla: "accesorios", triangulo: "accesorios", llave: "taller", escaner: "taller" };
  function fotoCat(cat) {
    if (cat.foto) { const g = EU.url(cat.foto); return g ? { chica: (EU.miniatura || EU.url)(cat.foto) || g, grande: g } : null; }
    const f = FOTO_DIB[cat.dibujo];
    return f ? { chica: IMG + f + "-p.webp", grande: IMG + f + "-g.webp" } : null;
  }
  const imgCat = (f, sizes) => `<img src="${esc(f.chica)}" srcset="${esc(f.chica)} 400w, ${esc(f.grande)} 1200w" sizes="${sizes}" alt="" loading="lazy" decoding="async">`;

  /* ───────── Carros, secciones y repuestos ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  // El dueño puede apagar «Buscar por carro» (panel → Carros): la página queda sin lista de carros ni «le sirve a…»
  const CON_CARROS = !!(c.menu || {}).carros;
  const VEHICULOS = (CON_CARROS ? (c.catalogo || {}).vehiculos || [] : []).filter((v) => v && v.id && limpiar(v.modelo, 30)).map((v) => ({
    id: String(v.id), marca: limpiar(v.marca, 24) || "Otras", modelo: limpiar(v.modelo, 30), motor: limpiar(v.motor, 16), anos: limpiar(v.anos, 20),
    aceite: limpiar(v.aceite, 12), litros: Math.max(0, Math.min(20, Number(v.litros) || 0)),
  }));
  const POR_VEH = new Map(VEHICULOS.map((v) => [v.id, v]));
  const MARCAS = [...new Set(VEHICULOS.map((v) => v.marca))];
  const cortoCarro = (v) => [v.modelo, v.motor].filter(Boolean).join(" ");
  const nombreCarro = (v) => [v.marca, v.modelo, v.motor].filter(Boolean).join(" ");
  const litrosTxt = (n) => String(Math.round(n * 100) / 100).replace(".", ",");

  const CATS = ((c.catalogo || {}).categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 30)).map((k) => ({ id: String(k.id), nombre: limpiar(k.nombre, 30), dibujo: k.dibujo || "otro", nota: limpiar(k.nota, 120), foto: k.foto || "" }));
  const CAT = new Map(CATS.map((k) => [k.id, k]));
  const PRODUCTOS = ((c.catalogo || {}).productos || []).filter((p) => p && p.id && limpiar(p.nombre, 60) && CAT.has(String(p.cat))).map((p) => {
    const pres = (Array.isArray(p.presentaciones) ? p.presentaciones : []).filter((x) => Array.isArray(x) && limpiar(x[0], 30))
      .map((x) => ({ nombre: limpiar(x[0], 30), precio: leerPrecio(x[1]) })).filter((x) => x.precio > 0);
    const precio = pres.length ? Math.min.apply(null, pres.map((x) => x.precio)) : leerPrecio(p.precio);
    const antes = pres.length <= 1 ? leerPrecio(p.antes) : 0;
    const vehiculos = (Array.isArray(p.vehiculos) ? p.vehiculos : []).map(String).filter((id) => POR_VEH.has(id));
    return { id: String(p.id), cat: String(p.cat), nombre: limpiar(p.nombre, 60), codigo: limpiar(p.codigo, 24), desc: limpiar(p.desc, 160),
      dibujo: p.dibujo || (CAT.get(String(p.cat)) || {}).dibujo || "otro", foto: p.foto || "", pres, precio, antes: antes > precio ? antes : 0,
      universal: !!p.universal, vehiculos, rol: p.rol === "aceite" || p.rol === "filtro" ? p.rol : "", viscosidad: limpiar(p.viscosidad, 12),
      destacado: !!p.destacado, agotado: !!p.agotado || !(precio > 0) };
  });
  const POR_ID = new Map(PRODUCTOS.map((p) => [p.id, p]));
  const varios = (p) => p.pres.length > 1;
  const opcionUnica = (p) => (p.pres.length === 1 ? p.pres[0].nombre : "");
  const precioDe = (p, op) => { const x = p.pres.find((y) => y.nombre === op); return x ? x.precio : p.precio; };
  const claveStock = (id, op) => EU.stock.clave("catalogo.productos", id, op || "");
  const nombreLinea = (p, op) => p.nombre + (p.codigo ? " " + p.codigo : "") + (op ? " (" + op + ")" : "");
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en la tienda" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ───────── El carro del cliente (se recuerda en este teléfono) ───────── */
  const CLAVE_CARRO = "eu:repuestos:carro:" + (sitio.slug || "demo");
  const ls = {
    leer(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (_) { /* sin almacenamiento */ } },
  };
  let carro = null; // { id } o { otro: "Toyota Terios 1.3" }
  (function () {
    const g = ls.leer(CLAVE_CARRO);
    if (g && g.id && POR_VEH.has(String(g.id))) carro = { id: String(g.id) };
    else if (g && limpiar(g.otro, 60)) carro = { otro: limpiar(g.otro, 60) };
  })();
  const elegido = () => (carro && carro.id ? POR_VEH.get(carro.id) : null);
  const textoCarro = () => { const v = elegido(); return v ? nombreCarro(v) + (v.anos ? " (" + v.anos + ")" : "") : carro && carro.otro ? carro.otro : ""; };
  const leSirveA = (p, v) => !v || p.universal || p.vehiculos.includes(v.id);
  let marca = (elegido() || {}).marca || MARCAS[0] || "";
  let verTodo = false;

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:repuestos:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const carrito = new Map(); // "id|presentación" → { id, op, cant }
  const k = (id, op) => id + "|" + (op || "");
  const yo = memoria.datos() || {};
  const guardado = ss.leer(CLAVE) || {};
  function meterLinea(l) {
    const p = l && POR_ID.get(String(l.id));
    if (!p || p.agotado) return false;
    const op = varios(p) ? (p.pres.some((x) => x.nombre === l.op) ? l.op : "") : opcionUnica(p);
    if (varios(p) && !op) return false;
    const cant = EU.stock.tope(claveStock(p.id, op), Math.min(99, Math.floor(Number(l.cant) || 0)));
    if (cant > 0) { carrito.set(k(p.id, op), { id: p.id, op, cant }); return true; }
    return false;
  }
  (Array.isArray(guardado.lineas) ? guardado.lineas : []).forEach(meterLinea);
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

  function cambiar(id, op, delta, callado) {
    const p = POR_ID.get(id);
    if (!p || p.agotado) return false;
    const llave = k(id, op), antes = carrito.has(llave) ? carrito.get(llave).cant : 0;
    const n = Math.max(0, Math.min(99, antes + delta));
    if (delta > 0 && !EU.stock.alcanza(claveStock(id, op), n, nombreLinea(p, op))) return false;
    if (n > 0) carrito.set(llave, { id, op, cant: n }); else carrito.delete(llave);
    guardar();
    if (!callado && delta > 0 && !antes && $("#hoja").hidden && $("#hoja-tam").hidden) toast(tr("Agregado al pedido"));
    if (delta > 0) EU.mascotaBrinca();
    actualizar(id);
    return true;
  }

  const bsHTML = (n) => (EU.tasa() > 0 ? `<span class="bs">${esc(EU.bs(n))}</span>` : "");

  /* ───────── Tapa ───────── */
  const n = c.negocio;
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const logo = (EU.miniatura || EU.url)(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  else $("#logo").textContent = sitio.nombre.replace(/^(repuestos?|autoperiquitos?|lubricantes|lubricadora|auto ?partes)\s+(y\s+\S+\s+)?/i, "").trim().charAt(0).toUpperCase() || "R";
  const portada = c.portada || {};
  if (limpiar(portada.nota, 40)) { $("#nota-portada").textContent = limpiar(portada.nota, 40); $("#nota-portada").hidden = false; }
  if (limpiar(portada.titulo, 60)) $("#portada-t").textContent = limpiar(portada.titulo, 60);
  const fotoPortada = portada.foto ? EU.url(portada.foto) : "";
  if (fotoPortada) { const im = $("#portada-foto"); im.removeAttribute("srcset"); im.src = fotoPortada; }
  // El buscador se queda pegado arriba al bajar: en el teléfono sube el nombre y queda solo la barra de búsqueda
  function medirCabeza() {
    const m = $("#marca"), cab = $("#cabeza");
    if (m && cab) cab.style.setProperty("--sube-movil", (innerWidth < 1000 ? m.offsetHeight + 26 : 0) + "px");
  }
  medirCabeza();
  addEventListener("resize", medirCabeza);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(medirCabeza);
  const imgLogo = $("img#logo"); if (imgLogo) imgLogo.addEventListener("load", medirCabeza);
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado").classList.toggle("abierto", !!e.abierto);
    $("#estado span").textContent = e.texto;
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* ───────── ¿Qué carro tienes? Pestañas de marcas y filas de modelos ───────── */
  function pintarPestanas() {
    $("#pestanas").innerHTML = MARCAS.map((m) => {
      const tiene = elegido() && elegido().marca === m && m !== marca;
      return `<button class="pestana" type="button" role="tab" data-marca="${esc(m)}" aria-selected="${m === marca}" aria-controls="modelos">${esc(m)}${tiene ? '<span class="uno" aria-label="Tu carro"></span>' : ""}</button>`;
    }).join("");
  }
  function pintarModelos() {
    const v = elegido();
    $("#modelos").innerHTML = VEHICULOS.filter((x) => x.marca === marca).map((x) => `<li><button class="modelo" type="button" data-carro="${esc(x.id)}" aria-pressed="${!!v && v.id === x.id}"
      aria-label="${esc(nombreCarro(x) + (x.anos ? ", " + x.anos : ""))}"><b>${esc(x.modelo)}</b><span class="num">${esc(x.motor)}</span><span class="anos num">${esc(x.anos)}</span><span class="visc">${esc(x.aceite)}</span>${FLECHA}</button></li>`).join("")
      || `<li class="vacio"><b>${tr("Pronto agregaremos los carros que atendemos.")}</b></li>`;
    $("#modelos").setAttribute("aria-label", marca);
  }
  $("#busca").hidden = !VEHICULOS.length;
  document.querySelector(".cuerpo").classList.toggle("sin-carros", !VEHICULOS.length);
  $("#tienda").classList.toggle("sin-aplica", !CON_CARROS);
  if (!VEHICULOS.length) $("#portada-p").textContent = tr("Busca lo que necesitas, mira el precio y pide por WhatsApp.");
  $("#ver-catalogo").hidden = !!VEHICULOS.length;
  document.querySelectorAll(".banner [data-cambiar-carro]").forEach((b) => { b.hidden = !VEHICULOS.length; });
  $("#pestanas").hidden = MARCAS.length < 2;
  const conPromo = VEHICULOS.length > 0 && PRODUCTOS.some((p) => p.rol === "aceite" && !p.agotado);
  $("#promo").hidden = !conPromo;
  $("#portada").classList.toggle("sin-promo", !conPromo);

  function elegirCarro(nuevo, desdeToque) {
    carro = nuevo;
    verTodo = false;
    ls.poner(CLAVE_CARRO, carro);
    if (elegido()) marca = elegido().marca;
    pintarPestanas();
    pintarModelos();
    pintarPagina(desdeToque);
    pintarTienda();
    pintarHoja();
    pintarPregunta();
    if (desdeToque) {
      const pag = $("#pagina");
      if (innerWidth < 1000) pag.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
    }
  }

  /* ───────── El cambio de aceite del carro: aceite con su viscosidad, litros y filtro ───────── */
  const litrosDe = (nombre) => { const m = /(\d+(?:[.,]\d+)?)\s*(l|lt|lts|litros?)\b/i.exec(nombre || ""); return m ? Number(m[1].replace(",", ".")) : 0; };
  function planAceite(v) {
    if (!v || !v.aceite) return null;
    const quiere = viscosidad(v.aceite);
    const aceite = PRODUCTOS.find((p) => p.rol === "aceite" && !p.agotado && viscosidad(p.viscosidad) === quiere) || null;
    const filtro = PRODUCTOS.find((p) => p.rol === "filtro" && !p.agotado && !p.universal && p.vehiculos.includes(v.id))
      || PRODUCTOS.find((p) => p.rol === "filtro" && !p.agotado && p.universal) || null;
    const partes = [];
    if (aceite) {
      const tamanos = aceite.pres.map((x) => ({ op: x.nombre, precio: x.precio, litros: litrosDe(x.nombre) }))
        .filter((x) => x.litros > 0 && EU.stock.de(claveStock(aceite.id, x.op)) !== 0).sort((a, b) => b.litros - a.litros);
      const falta = v.litros > 0 ? v.litros : 0;
      if (!tamanos.length) {
        // Sin litros en las presentaciones: un envase de la más barata
        partes.push({ p: aceite, op: aceite.pres.length ? aceite.pres[0].nombre : "", cant: 1 });
      } else if (!falta) {
        partes.push({ p: aceite, op: tamanos[0].op, cant: 1 });
      } else {
        // La combinación más barata de envases grandes y chicos que llegue a los litros
        const grande = tamanos[0], chico = tamanos[tamanos.length - 1];
        let mejor = null;
        for (let g = 0; g <= Math.ceil(falta / grande.litros); g++) {
          const resto = Math.max(0, falta - g * grande.litros - 0.001);
          const ch = grande === chico ? 0 : Math.ceil(resto / chico.litros);
          if (grande === chico && resto > 0) continue;
          const costo = g * grande.precio + ch * chico.precio;
          if (!mejor || costo < mejor.costo - 0.001) mejor = { g, ch, costo };
        }
        if (mejor && mejor.g) partes.push({ p: aceite, op: grande.op, cant: mejor.g });
        if (mejor && mejor.ch) partes.push({ p: aceite, op: chico.op, cant: mejor.ch });
      }
    }
    if (filtro) partes.push({ p: filtro, op: opcionUnica(filtro), cant: 1 });
    const totalPlan = redondear(partes.reduce((s, x) => s + x.cant * precioDe(x.p, x.op), 0));
    return { v, aceite, filtro, partes, total: totalPlan };
  }
  function cajaAceite(v) {
    const plan = planAceite(v);
    if (!plan) return "";
    const spec = `<div class="ac-spec">${svgDibujo("aceite")}<span>${tr("Lleva aceite")}</span><b class="ac-visc">${esc(v.aceite)}</b>
      ${v.litros > 0 ? `<span class="ac-litros">${esc(litrosTxt(v.litros) + " " + tr("litros con filtro"))}</span>` : ""}</div>`;
    if (!plan.aceite) {
      return `<div class="aceite">${spec}<div class="ac-cuerpo"><h3>${esc(tr("El cambio de aceite de tu") + " " + v.modelo)}</h3>
        <p class="ac-nota">${esc("Pregúntanos por el aceite " + v.aceite + " y te decimos el precio.")}</p>
        <div class="ac-pie"><button class="btn-naranja" type="button" data-preguntar="${esc("Aceite " + v.aceite + (v.litros ? " (" + litrosTxt(v.litros) + " L)" : "") + " y filtro de aceite")}">${tr("Preguntar por el aceite")}</button></div></div></div>`;
    }
    return `<div class="aceite">${spec}<div class="ac-cuerpo"><h3>${esc(tr("El cambio de aceite de tu") + " " + v.modelo)}</h3>
      <ul class="ac-lista">${plan.partes.map((x) => `<li><span class="x">${x.cant}×</span><span>${esc(x.op ? x.op : x.p.nombre)}<small>${esc(x.op ? x.p.nombre : x.p.codigo || "")}</small></span><span class="pr">${esc(usd(x.cant * precioDe(x.p, x.op)))}</span></li>`).join("")}</ul>
      ${plan.filtro ? "" : `<p class="ac-nota">${tr("El filtro de tu carro no está en la página: pregúntanos por él.")}</p>`}
      <div class="ac-pie"><div class="ac-total">${tr("Cambio completo")}<b>${esc(usd(plan.total))}</b>${EU.tasa() > 0 ? `<small>${esc(EU.bs(plan.total))}</small>` : ""}</div>
        <button class="btn-naranja" type="button" data-cambio="${esc(v.id)}">${tr("Agregar el cambio de aceite")}</button></div></div></div>`;
  }

  /* ───────── La página abierta: el carro elegido o todo el catálogo ───────── */
  function cuantosLeSirven(v) { return PRODUCTOS.filter((p) => !p.agotado && leSirveA(p, v)).length; }
  function pintarPagina(animar) {
    const v = elegido(), pag = $("#pagina");
    let html;
    if (v) {
      const nSirven = cuantosLeSirven(v);
      html = `<div class="pag-cab"><div><h2 class="pag-modelo"><span class="pag-marca">${esc(v.marca)}</span> ${esc(v.modelo)}</h2></div>
        <p class="pag-detalle">${esc(v.motor ? tr("Motor") + " " + v.motor : "")}${v.anos ? ` <span>${esc(v.anos)}</span>` : ""}</p></div>
        ${cajaAceite(v)}
        <p class="pag-cuenta"><span><b>${nSirven}</b> ${esc(nSirven === 1 ? tr("repuesto le sirve a tu") : tr("repuestos le sirven a tu"))} ${esc(cortoCarro(v))}</span>
        <button class="enlace" type="button" id="ver-todo">${verTodo ? tr("Ver solo lo de mi carro") : tr("Ver todo el catálogo")}</button>
        <button class="enlace" type="button" data-cambiar-carro>${tr("Cambiar de carro")}</button></p>`;
    } else if (VEHICULOS.length && carro && carro.otro) {
      html = `<div class="pag-cab"><div><h2 class="pag-modelo">${esc(carro.otro)}</h2></div></div>
        <p class="pag-cuenta"><span>${tr("No lo tenemos en la lista: te mostramos todo el catálogo. Si no ves tu repuesto, pregúntanos abajo.")}</span>
        <button class="enlace" type="button" data-cambiar-carro>${tr("Cambiar de carro")}</button></p>`;
    } else {
      const total = PRODUCTOS.filter((p) => !p.agotado).length;
      html = `<div class="pag-cab todo"><div><h2 class="pag-modelo">${esc(total + " " + (total === 1 ? tr("repuesto") : tr("repuestos")))}</h2></div></div>
        <p class="pag-cuenta"><span>${VEHICULOS.length ? tr("Es todo el catálogo. Elige tu carro y te mostramos solo lo que le sirve, con el aceite que lleva.") : tr("Busca por sección o escribe lo que necesitas.")}</span></p>`;
    }
    pag.innerHTML = html;
    if (animar && !EU.reducido) { pag.classList.remove("voltea"); void pag.offsetWidth; pag.classList.add("voltea"); }
  }

  /* ───────── Índice de secciones y tablas ───────── */
  function aplicaHTML(p) {
    if (!CON_CARROS) return "";
    const v = elegido();
    // Un aceite «sirve» por su viscosidad, no por el modelo: el que pide el motor del carro elegido va marcado
    if (p.rol === "aceite" && p.viscosidad) {
      if (v && v.aceite && viscosidad(v.aceite) === viscosidad(p.viscosidad)) return `<span class="apl sirve">${CHEQUE}${esc(tr("El que lleva tu") + " " + cortoCarro(v))}</span>`;
      return `<span class="apl">${esc(tr("Para motores que piden"))} <span class="nw">${esc(p.viscosidad)}</span></span>`;
    }
    if (p.universal) return `<span class="apl">${tr("Le sirve a cualquier carro")}</span>`;
    if (v && p.vehiculos.includes(v.id)) return `<span class="apl sirve">${CHEQUE}${esc(tr("Le sirve a tu") + " " + cortoCarro(v))}</span>`;
    if (!p.vehiculos.length) return "";
    const nombres = p.vehiculos.map((id) => { const x = POR_VEH.get(id); return x.modelo + (x.motor ? " " + x.motor : ""); });
    const vistos = nombres.slice(0, 3).join(", ");
    return `<span class="apl">${esc(tr("Aplica a") + " " + vistos + (nombres.length > 3 ? " " + tr("y") + " " + (nombres.length - 3) + " " + tr("más") : ""))}</span>`;
  }
  function controlHTML(p) {
    if (p.agotado) return `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`;
    if (varios(p)) {
      const cant = enCarrito(p.id);
      return cant ? `<button class="agregar suave" type="button" data-tam="${esc(p.id)}">${esc(tr("En tu pedido") + ": " + cant)}</button>`
        : `<button class="agregar" type="button" data-tam="${esc(p.id)}">${tr("Elegir")}</button>`;
    }
    const op = opcionUnica(p), cant = (carrito.get(k(p.id, op)) || {}).cant || 0;
    if (!cant) return `<button class="agregar" type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}">${tr("Agregar")}</button>`;
    return `<div class="paso"><button type="button" data-menos="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Uno menos") + ": " + p.nombre)}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Uno más") + ": " + p.nombre)}">+</button></div>`;
  }
  function fila(p) {
    const quedan = !p.agotado && !varios(p) ? EU.stock.etiqueta(claveStock(p.id, opcionUnica(p))) : "";
    const medida = p.pres.length ? p.pres.map((x) => x.nombre).join(", ") : "";
    const cod = p.codigo ? `<span class="cod">${tr("Código")} <b>${esc(p.codigo)}</b></span>` : "";
    const apl = aplicaHTML(p);
    return `<li><article class="fila${p.agotado ? " agotado" : ""}" data-pid="${esc(p.id)}" data-eu-producto>
      <div class="f-dib">${imagenHTML(p)}</div>
      <div class="f-nom"><h3>${esc(p.nombre)}</h3>${medida ? `<span class="cod">${esc(medida)}</span>` : ""}${p.desc ? `<p class="desc">${esc(p.desc)}</p>` : ""}${cod}${apl}${quedan ? `<span class="eu-quedan">${esc(quedan)}</span>` : ""}</div>
      <div class="f-cod num">${esc(p.codigo || "")}</div>
      <div class="f-apl">${apl}</div>
      <div class="f-pre">${p.antes ? `<span class="oferta">${tr("Oferta")}</span>` : ""}${varios(p) ? `<span class="desde">${tr("desde")}</span>` : ""}<b class="precio">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s>` : ""}${bsHTML(p.precio)}</div>
      <div class="f-acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div>
    </article></li>`;
  }
  function tarjeta(p) {
    const medida = p.pres.length ? p.pres.map((x) => x.nombre).join(", ") : "";
    return `<li><article class="tarjeta${p.agotado ? " agotado" : ""}" data-pid="${esc(p.id)}" data-eu-producto>
      <div class="t-img">${imagenHTML(p)}</div>
      <div class="t-cuerpo">${p.codigo ? `<span class="cod">${tr("Código")} <b>${esc(p.codigo)}</b></span>` : ""}<h3>${esc(p.nombre)}</h3>${medida ? `<span class="cod">${esc(medida)}</span>` : ""}${aplicaHTML(p)}
        <div class="t-pie"><div class="f-pre">${p.antes ? `<span class="oferta">${tr("Oferta")}</span>` : ""}${varios(p) ? `<span class="desde">${tr("desde")}</span>` : ""}<b class="precio">${esc(usd(p.precio))}</b>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s>` : ""}${bsHTML(p.precio)}</div>
        <div class="f-acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div></div></div>
    </article></li>`;
  }
  function pintarTiles(lista) {
    const cats = CON_PRODUCTOS, n = cats.length, filas = Math.max(1, Math.ceil(n / 5));
    const caja = $("#tiles");
    $("#cats").hidden = n < 2;
    caja.style.setProperty("--col", Math.max(1, Math.ceil(n / filas)));
    caja.style.setProperty("--col-t", Math.min(3, Math.max(1, n)));
    caja.innerHTML = cats.map((cat) => {
      const f = fotoCat(cat), cuantos = lista.filter((p) => p.cat === cat.id).length;
      return `<button class="tile${f ? "" : " sin-foto"}" type="button" data-cat="${esc(cat.id)}">${f ? imgCat(f, "(min-width:1000px) 20vw, (min-width:760px) 33vw, 50vw") : svgDibujo(cat.dibujo)}<b>${esc(cat.nombre)}</b><span>${cuantos} ${tr(cuantos === 1 ? "repuesto" : "repuestos")}</span></button>`;
    }).join("");
  }
  const caraCat = (cat) => { const f = fotoCat(cat); return `<span class="cara">${f ? `<img src="${esc(f.chica)}" alt="" loading="lazy" decoding="async">` : svgDibujo(cat.dibujo)}</span>`; };
  const CAB = `<div class="cab-tabla" aria-hidden="true"><span></span><span>${tr("Repuesto")}</span><span>${tr("Código")}</span><span>${tr("Aplica a")}</span><span class="d">${tr("Precio")}</span><span></span></div>`;
  const tabla = (lista) => `${CAB}<ul class="filas">${lista.map(fila).join("")}</ul>`;
  const visibles = () => { const v = elegido(); return PRODUCTOS.filter((p) => verTodo || leSirveA(p, v)); };
  let CON_PRODUCTOS = [];
  function pintarTienda() {
    const v = elegido(), lista = visibles();
    CON_PRODUCTOS = CATS.filter((cat) => lista.some((p) => p.cat === cat.id));
    $("#chips").innerHTML = CON_PRODUCTOS.map((cat, i) => `<button class="chip" type="button" data-cat="${esc(cat.id)}" aria-pressed="${i === 0}">${svgDibujo(cat.dibujo)}<span>${esc(cat.nombre)}</span></button>`).join("");
    const destacados = !v && !(VEHICULOS.length && carro && carro.otro) ? PRODUCTOS.filter((p) => p.destacado && !p.agotado).slice(0, 8) : [];
    const titulo = limpiar((c.menu || {}).tituloOfertas, 30) || tr("Lo más pedido");
    pintarTiles(lista);
    $("#secciones").innerHTML = (destacados.length ? `<section class="bloque" id="destacados" aria-label="${esc(titulo)}"><div class="bloque-h"><div><h2>${esc(titulo)}</h2></div></div><ul class="tarjetas">${destacados.map(tarjeta).join("")}</ul></section>` : "")
      + (CON_PRODUCTOS.map((cat) => {
        const filas = lista.filter((p) => p.cat === cat.id);
        return `<section class="bloque" id="seccion-${esc(cat.id)}" aria-label="${esc(cat.nombre)}">
          <div class="bloque-h">${caraCat(cat)}<div><h2>${esc(cat.nombre)}</h2>${cat.nota ? `<p>${esc(cat.nota)}</p>` : ""}</div><span class="cuantos">${filas.length} ${tr(filas.length === 1 ? "repuesto" : "repuestos")}</span></div>
          ${tabla(filas)}</section>`;
      }).join("") || `<p class="vacio"><b>${v ? esc(tr("Todavía no tenemos repuestos marcados para tu") + " " + cortoCarro(v)) : tr("Pronto publicaremos nuestros repuestos.")}</b>${tr("Pregúntanos abajo y te decimos si lo conseguimos.")}</p>`);
    observarSecciones();
  }
  function refrescarControles(id) {
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => { el.innerHTML = controlHTML(POR_ID.get(id)); });
  }

  /* ───────── Buscador: nombre, código, viscosidad o carro ───────── */
  const conBuscador = (c.menu || {}).buscador !== false && PRODUCTOS.length > 0;
  $("#buscador").hidden = !conBuscador;
  let buscando = false, buscarT;
  const verResultados = () => $("#resultados").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
  function limpiarBusqueda(enfocar) {
    clearTimeout(buscarT);
    $("#buscar").value = "";
    $("#buscar-cerrar").hidden = true;
    filtrar("");
    if (enfocar) $("#buscar").focus();
  }
  function filtrar(texto) {
    const q = normalizar(texto).trim();
    const antes = buscando;
    buscando = !!q;
    $("#resultados").hidden = !q;
    $("#secciones").hidden = !!q;
    $("#indice").hidden = !!q;
    if (!q) return;
    const palabras = q.split(/\s+/);
    const lista = PRODUCTOS.filter((p) => {
      const t = normalizar([p.nombre, p.codigo, p.desc, p.viscosidad, (CAT.get(p.cat) || {}).nombre, p.pres.map((x) => x.nombre).join(" "),
        p.vehiculos.map((id) => nombreCarro(POR_VEH.get(id))).join(" ")].join(" "));
      return palabras.every((w) => t.includes(w) || t.replace(/[^a-z0-9 ]/g, "").includes(w.replace(/[^a-z0-9]/g, "")));
    });
    const titulo = limpiar(texto, 40);
    $("#resultados").innerHTML = `<section class="bloque"><div class="bloque-h"><div><h2>${esc("Resultados para “" + titulo + "”")}</h2></div><span class="cuantos">${lista.length} ${tr(lista.length === 1 ? "repuesto" : "repuestos")}</span></div>`
      + (lista.length ? tabla(lista) : `<p class="vacio"><b>${esc("No encontramos “" + titulo + "”")}</b>${tr("Pregúntanos abajo y te decimos si lo tenemos.")}</p>`) + "</section>";
    if (!lista.length) $("#busco").value = limpiar(texto, 200);
    if (!antes) verResultados(); // al empezar a escribir, la página baja a los resultados
  }
  $("#abrir-buscar").addEventListener("click", () => {
    const t = $("#buscar").value;
    if (normalizar(t).trim()) { filtrar(t); verResultados(); } else $("#buscar").focus();
  });
  $("#buscar-cerrar").addEventListener("click", () => limpiarBusqueda(true));
  $("#buscar").addEventListener("input", (e) => {
    $("#buscar-cerrar").hidden = !e.target.value;
    clearTimeout(buscarT); buscarT = setTimeout(() => filtrar(e.target.value), 120);
  });
  $("#buscar").addEventListener("keydown", (e) => {
    if (e.key === "Escape") limpiarBusqueda(false);
    if (e.key === "Enter") { e.preventDefault(); clearTimeout(buscarT); filtrar(e.target.value); e.target.blur(); if (buscando) verResultados(); }
  });

  /* ───────── ¿No encuentras tu repuesto? Pregunta por WhatsApp con el carro escrito ───────── */
  function mensajePregunta(busco) {
    return [
      "*Hola, " + sitio.nombre + "* 👋",
      "Estoy buscando: *" + busco + "*",
      textoCarro() ? "Para mi carro: *" + textoCarro() + "*" : "",
      "¿Lo tienen? ¿Cuánto cuesta?",
    ].filter(Boolean).join("\n");
  }
  $("#preguntar").addEventListener("click", (e) => {
    const busco = limpiar($("#busco").value, 200);
    if (!busco) { e.preventDefault(); $("#pregunta-error").textContent = tr("Escribe qué repuesto buscas."); $("#pregunta-error").hidden = false; $("#busco").focus(); return; }
    if (EU.enPanel) { e.preventDefault(); $("#pregunta-error").textContent = tr("En la vista previa no se envían mensajes."); $("#pregunta-error").hidden = false; return; }
    e.currentTarget.href = EU.wa(mensajePregunta(busco));
  });
  $("#busco").addEventListener("input", () => { $("#pregunta-error").hidden = true; });
  function pintarPregunta() {
    const t = textoCarro();
    $("#pregunta-p").textContent = t ? "Escríbenos qué necesitas para tu " + t + " y te decimos si lo tenemos, con precio." : tr("Escríbenos qué necesitas y te decimos si lo tenemos, con precio.");
  }

  /* ───────── Medidor del delivery gratis ───────── */
  const CAMION = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 3h14v11H1zM15 7h5l4 4v3h-9z"/><circle cx="6" cy="16" r="2.5" fill="var(--papel)"/><circle cx="19" cy="16" r="2.5" fill="var(--papel)"/></svg>';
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
    $("#total-barra").textContent = u ? usd(total()) : "";
    $("#barra").classList.toggle("vacia", !u);
    $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u + " · " + usd(total()) : ""));
    pintarMedidor($("#medidor-barra"), estadoGratis());
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }

  /* ───────── Hoja del pedido ───────── */
  function pintarLineas() {
    $("#lineas").innerHTML = lineas().map((l) => {
      const u = precioDe(l.p, l.op);
      return `<div class="linea"><div class="mini-img">${imagenHTML(l.p)}</div>
        <div><h4>${esc(l.p.nombre)}</h4><span class="sub">${esc([l.op, l.p.codigo, usd(u)].filter(Boolean).join(" · "))}</span></div>
        <div class="der"><b>${esc(usd(u * l.cant))}</b><div class="paso mini"><button type="button" data-menos="${esc(l.id)}" data-op="${esc(l.op)}" aria-label="${esc(tr("Uno menos") + ": " + l.p.nombre)}">−</button><span class="num">${l.cant}</span><button type="button" data-mas="${esc(l.id)}" data-op="${esc(l.op)}" aria-label="${esc(tr("Uno más") + ": " + l.p.nombre)}">+</button></div></div></div>`;
    }).join("");
  }
  // Como en el mostrador: si el aceite del pedido no es el que pide el motor del carro, se avisa antes de enviar
  function avisoAceite() {
    const v = elegido();
    if (!v || !v.aceite) return "";
    const quiere = viscosidad(v.aceite);
    const otros = [...new Set(lineas().filter((l) => l.p.rol === "aceite" && l.p.viscosidad && viscosidad(l.p.viscosidad) !== quiere).map((l) => l.p.viscosidad))];
    if (!otros.length) return "";
    return `<p class="ojo">${esc(tr("Ojo: tu") + " " + cortoCarro(v) + " " + tr("lleva") + " " + v.aceite + " " + tr("y en el pedido hay") + " " + otros.join(", ") + ".")}</p>`;
  }
  function pintarMiCarro() {
    if (!VEHICULOS.length) { // sin lista de carros: lo escribe, si quiere
      if (!$("#carro-txt")) {
        $("#mi-carro").innerHTML = `<div class="campo"><label for="carro-txt">${tr("¿Para qué carro es? (opcional)")}</label><input type="text" id="carro-txt" maxlength="60" placeholder="Ej: Toyota Terios 1.3 2005" autocomplete="off"></div>`;
        $("#carro-txt").value = textoCarro();
        $("#carro-txt").addEventListener("input", (e) => {
          const t = limpiar(e.target.value, 60);
          carro = t ? { otro: t } : null;
          ls.poner(CLAVE_CARRO, carro);
          pintarPregunta();
        });
      }
      return;
    }
    const t = textoCarro();
    $("#mi-carro").innerHTML = t ? `<div class="mi-carro"><div><span>${tr("Para tu carro")}</span><br>${esc(t)}</div><button class="enlace" type="button" data-cambiar-carro>${tr("Cambiar")}</button></div>${avisoAceite()}`
      : VEHICULOS.length ? `<div class="mi-carro"><div><span>${tr("¿Para qué carro es?")}</span><br>${tr("Elígelo y lo ponemos en el pedido.")}</div><button class="enlace" type="button" data-cambiar-carro>${tr("Elegir")}</button></div>` : "";
  }
  function pintarCuentas() {
    const s = subtotal(), d = descuento(), filas = [`<div><span>${tr("Repuestos")}</span><b>${esc(usd(s))}</b></div>`];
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
    pintarMiCarro();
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

  /* Hoja de presentaciones (aceites por litro o galón) */
  function pintarTamanos(p) {
    if (!p) return;
    $("#tam-t").textContent = p.nombre;
    $("#tam-b").innerHTML = `<div class="tam-cab"><div class="mini-img">${imagenHTML(p)}</div><div><b>${tr("Elige la presentación")}</b>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}</div></div>
      <div class="tamanos">${p.pres.map((x) => {
        const cant = (carrito.get(k(p.id, x.nombre)) || {}).cant || 0, clave = claveStock(p.id, x.nombre), sin = EU.stock.de(clave) === 0;
        const quedan = sin ? "" : EU.stock.etiqueta(clave);
        return `<div class="tamano${sin ? " agotada" : ""}"><b>${esc(x.nombre)}</b><div class="der">${sin ? `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`
          : cant ? `<div class="paso"><button type="button" data-menos="${esc(p.id)}" data-op="${esc(x.nombre)}" aria-label="${esc(tr("Uno menos") + ": " + nombreLinea(p, x.nombre))}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" data-op="${esc(x.nombre)}" aria-label="${esc(tr("Uno más") + ": " + nombreLinea(p, x.nombre))}">+</button></div>`
          : `<button class="agregar" type="button" data-mas="${esc(p.id)}" data-op="${esc(x.nombre)}" aria-label="${esc(tr("Agregar") + ": " + nombreLinea(p, x.nombre))}">${tr("Agregar")}</button>`}</div>
          <div><b class="precio">${esc(usd(x.precio))}</b> ${bsHTML(x.precio)}${quedan ? ` <span class="eu-quedan">${esc(quedan)}</span>` : ""}</div></div>`;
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
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200), extra = limpiar($("#extra").value, 200);
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 🔧",
      "*Código:* " + cod,
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
    ].concat(textoCarro() ? ["*Mi carro:* " + textoCarro()] : [],
      ["*Entrega:* " + (t ? t.nombre : "")],
      esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map((l) => "- " + l.cant + "x " + nombreLinea(l.p, l.op) + " - " + usd(l.cant * precioDe(l.p, l.op))),
      extra ? ["", "*También necesito:* " + extra] : [],
      [LINEA, "*Repuestos:* " + usd(s)],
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
    caja.innerHTML = `${svgDibujo("llave")}<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.")}</p>
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${tr("Abrir WhatsApp otra vez")}</a>
      <button class="seguir" type="button" id="otra-compra">${tr("Empezar otro pedido")}</button></div>`;
    $("#otra-compra").addEventListener("click", () => {
      const ids = new Set(lineas().map((l) => l.id));
      carrito.clear(); $("#notas").value = ""; $("#extra").value = "";
      guardar();
      ids.forEach((id) => refrescarControles(id));
      caja.hidden = true;
      cerrarPedido();
      actualizar();
      toast(tr("Listo para otro pedido"));
    });
  }

  /* ───────── Eventos ───────── */
  function irAlBuscador() {
    cerrarPedido();
    const destino = $("#busca");
    if (destino) destino.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "start" });
    const b = document.querySelector('.modelo[aria-pressed="true"]') || document.querySelector(".modelo");
    if (b) setTimeout(() => b.focus({ preventScroll: true }), 350);
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-mas],[data-menos],[data-tam],[data-cat],[data-cerrar],[data-cerrar-tam],[data-marca],[data-carro],[data-cambio],[data-cambiar-carro],[data-preguntar],#ver-pedido,#velo,#velo-tam,#ver-todo,#otro-btn");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-tam" || el.hasAttribute("data-cerrar-tam")) { cerrar($("#hoja-tam"), $("#velo-tam")); return; }
    if (el.id === "ver-pedido") { abrirPedido(); return; }
    if (el.id === "otro-btn") { $("#otro-caja").hidden = false; el.hidden = true; $("#otro-txt").focus(); return; }
    if (el.id === "ver-todo") { verTodo = !verTodo; pintarPagina(false); pintarTienda(); return; }
    if (el.dataset.marca != null) { marca = el.dataset.marca; pintarPestanas(); pintarModelos(); if (innerWidth >= 1000) { const b = document.querySelector(".modelo"); if (b) b.focus({ preventScroll: true }); } return; }
    if (el.dataset.carro) { elegirCarro(el.dataset.carro === (carro && carro.id) ? null : { id: el.dataset.carro }, true); return; }
    if (el.hasAttribute("data-cambiar-carro")) { irAlBuscador(); return; }
    if (el.dataset.preguntar) { $("#busco").value = el.dataset.preguntar; $("#pregunta").scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth", block: "center" }); return; }
    if (el.dataset.cambio) {
      const plan = planAceite(POR_VEH.get(el.dataset.cambio));
      if (!plan || !plan.partes.length) return;
      let ok = 0;
      plan.partes.forEach((x) => { if (cambiar(x.p.id, x.op, x.cant, true)) ok++; });
      if (ok) toast(tr("Agregaste el cambio de aceite"));
      return;
    }
    if (el.dataset.tam) { abrirTamanos(el.dataset.tam); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, el.dataset.op || "", 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, el.dataset.op || "", -1); return; }
    if (el.dataset.cat) {
      const sec = document.getElementById("seccion-" + el.dataset.cat);
      if ($("#buscar").value) limpiarBusqueda(false);
      if (sec) sec.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" });
    }
  });
  $("#otro-caja").addEventListener("submit", (e) => {
    e.preventDefault();
    const t = limpiar($("#otro-txt").value, 60);
    if (!t) { $("#otro-txt").focus(); return; }
    elegirCarro({ otro: t }, true);
    $("#otro-caja").hidden = true; $("#otro-btn").hidden = false;
  });
  // Flechas entre pestañas de marcas
  $("#pestanas").addEventListener("keydown", (e) => {
    const sig = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!sig) return;
    e.preventDefault();
    const i = Math.max(0, MARCAS.indexOf(marca)), j = (i + sig + MARCAS.length) % MARCAS.length;
    marca = MARCAS[j]; pintarPestanas(); pintarModelos();
    const b = document.querySelector(`.pestana[data-marca="${CSS.escape(marca)}"]`); if (b) b.focus();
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
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(", ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  textosPropios(); // antes de pintar: los textos armados («Le sirve a tu Corolla») salen ya traducidos
  pintarPestanas();
  pintarModelos();
  pintarPagina(false);
  pintarTienda();
  pintarPregunta();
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
      "¿Qué carro tienes?": ["What car do you drive?", "Qual é o seu carro?", "Che auto hai?"],
      "Elige la marca y el modelo, y te mostramos lo que le sirve.": ["Pick the make and model and we'll show you what fits.", "Escolha a marca e o modelo e mostramos o que serve.", "Scegli marca e modello e ti mostriamo cosa va bene."],
      "Modelo": ["Model", "Modelo", "Modello"], "Motor": ["Engine", "Motor", "Motore"], "Años": ["Years", "Anos", "Anni"], "Aceite": ["Oil", "Óleo", "Olio"],
      "Mi carro no está en la lista": ["My car isn't on the list", "Meu carro não está na lista", "La mia auto non è nella lista"], "Listo": ["Done", "Pronto", "Fatto"],
      "Marcas de carros": ["Car makes", "Marcas de carros", "Marche di auto"], "Secciones": ["Sections", "Seções", "Sezioni"],
      "Buscar un repuesto": ["Search for a part", "Buscar uma peça", "Cerca un ricambio"], "Busca filtro, pastillas, código…": ["Search filter, brake pads, code…", "Busque filtro, pastilhas, código…", "Cerca filtro, pastiglie, codice…"],
      "Cerrar": ["Close", "Fechar", "Chiudi"], "Lleva aceite": ["Takes oil", "Usa óleo", "Usa olio"], "litros con filtro": ["liters with filter", "litros com filtro", "litri con filtro"],
      "El cambio de aceite de tu": ["The oil change for your", "A troca de óleo do seu", "Il cambio olio della tua"], "Cambio completo": ["Full change", "Troca completa", "Cambio completo"],
      "Agregar el cambio de aceite": ["Add the oil change", "Adicionar a troca de óleo", "Aggiungi il cambio olio"], "Agregaste el cambio de aceite": ["Oil change added", "Troca de óleo adicionada", "Cambio olio aggiunto"],
      "Preguntar por el aceite": ["Ask about the oil", "Perguntar pelo óleo", "Chiedi dell'olio"], "El filtro de tu carro no está en la página: pregúntanos por él.": ["Your car's filter isn't listed: ask us about it.", "O filtro do seu carro não está na página: pergunte para nós.", "Il filtro della tua auto non è in elenco: chiedicelo."],
      "repuestos le sirven a tu": ["parts fit your", "peças servem no seu", "ricambi vanno bene per la tua"], "repuesto le sirve a tu": ["part fits your", "peça serve no seu", "ricambio va bene per la tua"],
      "Ver todo el catálogo": ["See the whole catalog", "Ver todo o catálogo", "Vedi tutto il catalogo"], "Ver solo lo de mi carro": ["Only parts for my car", "Só o do meu carro", "Solo per la mia auto"], "Cambiar de carro": ["Change car", "Trocar de carro", "Cambia auto"],
      "Tu carro": ["Your car", "Seu carro", "La tua auto"], "Todo el catálogo": ["Whole catalog", "Todo o catálogo", "Tutto il catalogo"], "repuestos": ["parts", "peças", "ricambi"], "repuesto": ["part", "peça", "ricambio"],
      "No lo tenemos en la lista: te mostramos todo el catálogo. Si no ves tu repuesto, pregúntanos abajo.": ["It's not on our list, so here's the whole catalog. If you don't see your part, ask us below.", "Não está na lista: mostramos todo o catálogo. Se não vir sua peça, pergunte abaixo.", "Non è nella lista: ti mostriamo tutto il catalogo. Se non vedi il ricambio, chiedici sotto."],
      "Es todo el catálogo. Elige tu carro y te mostramos solo lo que le sirve, con el aceite que lleva.": ["This is the whole catalog. Pick your car and we'll show only what fits, with the oil it takes.", "Este é todo o catálogo. Escolha seu carro e mostramos só o que serve, com o óleo que ele usa.", "Questo è tutto il catalogo. Scegli la tua auto e ti mostriamo solo cosa va bene, con l'olio che usa."],
      "Busca por sección o escribe lo que necesitas.": ["Browse by section or type what you need.", "Navegue por seção ou escreva o que precisa.", "Cerca per sezione o scrivi cosa ti serve."],
      "Le sirve a cualquier carro": ["Fits any car", "Serve em qualquer carro", "Va bene per qualsiasi auto"], "Le sirve a tu": ["Fits your", "Serve no seu", "Va bene per la tua"], "El que lleva tu": ["Right one for your", "O certo para o seu", "Quello giusto per la tua"], "Ojo: tu": ["Heads up: your", "Atenção: seu", "Attenzione: la tua"], "lleva": ["takes", "leva", "usa"], "y en el pedido hay": ["and your order has", "e no pedido tem", "e nell'ordine c'è"], "Para motores que piden": ["For engines that take", "Para motores que pedem", "Per motori che richiedono"], "Aplica a": ["Fits", "Serve em", "Compatibile con"], "y": ["and", "e", "e"], "más": ["more", "mais", "altre"],
      "Repuesto": ["Part", "Peça", "Ricambio"], "Código": ["Code", "Código", "Codice"], "Precio": ["Price", "Preço", "Prezzo"], "Oferta": ["Sale", "Oferta", "Offerta"],
      "Lo más pedido": ["Most ordered", "Os mais pedidos", "I più richiesti"], "Elegir": ["Choose", "Escolher", "Scegli"], "Elige la presentación": ["Choose the size", "Escolha a embalagem", "Scegli il formato"],
      "¿No encuentras tu repuesto?": ["Can't find your part?", "Não encontra sua peça?", "Non trovi il ricambio?"], "Escríbenos qué necesitas y te decimos si lo tenemos, con precio.": ["Tell us what you need and we'll let you know if we have it, with the price.", "Diga o que precisa e respondemos se temos, com o preço.", "Scrivici cosa ti serve e ti diciamo se ce l'abbiamo, con il prezzo."],
      "Ej: Bomba de gasolina": ["E.g. Fuel pump", "Ex.: Bomba de combustível", "Es.: Pompa benzina"], "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"], "Escribe qué repuesto buscas.": ["Write which part you're looking for.", "Escreva qual peça procura.", "Scrivi quale ricambio cerchi."],
      "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "¿Qué repuesto buscas?": ["Which part are you looking for?", "Que peça você procura?", "Che ricambio cerchi?"], "Escribe tu carro: marca, modelo y año": ["Type your car: make, model and year", "Escreva seu carro: marca, modelo e ano", "Scrivi la tua auto: marca, modello e anno"],
      "Pregúntanos abajo y te decimos si lo tenemos.": ["Ask us below and we'll tell you if we have it.", "Pergunte abaixo e dizemos se temos.", "Chiedici sotto e ti diciamo se ce l'abbiamo."], "Pregúntanos abajo y te decimos si lo conseguimos.": ["Ask us below and we'll tell you if we can get it.", "Pergunte abaixo e dizemos se conseguimos.", "Chiedici sotto e ti diciamo se lo troviamo."],
      "Pronto publicaremos nuestros repuestos.": ["We'll publish our parts soon.", "Em breve publicaremos nossas peças.", "Presto pubblicheremo i nostri ricambi."], "Pronto agregaremos los carros que atendemos.": ["We'll add the cars we serve soon.", "Em breve adicionaremos os carros que atendemos.", "Presto aggiungeremo le auto che seguiamo."],
      "La tienda": ["The store", "A loja", "Il negozio"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"], "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"],
      "Para tu carro": ["For your car", "Para seu carro", "Per la tua auto"], "¿Para qué carro es?": ["Which car is it for?", "Para qual carro é?", "Per quale auto è?"], "Elígelo y lo ponemos en el pedido.": ["Pick it and we'll add it to the order.", "Escolha e colocamos no pedido.", "Sceglila e la mettiamo nell'ordine."], "Cambiar": ["Change", "Trocar", "Cambia"],
      "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Compro en la tienda": ["I'll buy in the store", "Compro na loja", "Compro in negozio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: Carlos Pérez": ["E.g. John Smith", "Ex.: Carlos Silva", "Es.: Carlo Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "¿Algo más que necesites?": ["Anything else you need?", "Precisa de mais alguma coisa?", "Ti serve altro?"], "Ej: 4 tornillos de rueda": ["E.g. 4 wheel bolts", "Ex.: 4 parafusos de roda", "Es.: 4 bulloni ruota"],
      "Si lo tenemos, te lo sumamos y te confirmamos el precio por WhatsApp.": ["If we have it, we'll add it and confirm the price on WhatsApp.", "Se tivermos, somamos e confirmamos o preço pelo WhatsApp.", "Se ce l'abbiamo, lo aggiungiamo e ti confermiamo il prezzo su WhatsApp."],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: lo paso a buscar en la tarde": ["E.g. I'll pick it up in the afternoon", "Ex.: vou buscar à tarde", "Es.: passo a ritirarlo nel pomeriggio"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir buscando": ["Keep looking", "Continuar procurando", "Continua a cercare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega repuestos con el botón «Agregar».": ["Add parts with the “Add” button.", "Adicione peças com o botão «Adicionar».", "Aggiungi ricambi con il pulsante «Aggiungi»."],
      "En tu pedido": ["In your order", "No seu pedido", "Nel tuo ordine"], "Agregar": ["Add", "Adicionar", "Aggiungi"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"],
      "Agotado": ["Sold out", "Esgotado", "Esaurito"], "desde": ["from", "a partir de", "da"], "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Repuestos": ["Parts", "Peças", "Ricambi"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"], "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos un repuesto.": ["Add at least one part.", "Adicione pelo menos uma peça.", "Aggiungi almeno un ricambio."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otro pedido": ["Start another order", "Começar outro pedido", "Inizia un altro ordine"], "Listo para otro pedido": ["Ready for another order", "Pronto para outro pedido", "Pronto per un altro ordine"],
      "Repuestos y lubricantes": ["Auto parts and lubricants", "Peças e lubrificantes", "Ricambi e lubrificanti"], "Cambio de aceite mientras esperas": ["Oil change while you wait", "Troca de óleo enquanto você espera", "Cambio olio mentre aspetti"],
      "Lubricantes": ["Lubricants", "Lubrificantes", "Lubrificanti"], "Filtros": ["Filters", "Filtros", "Filtri"], "Frenos": ["Brakes", "Freios", "Freni"], "Encendido": ["Ignition", "Ignição", "Accensione"],
      "Suspensión y dirección": ["Suspension and steering", "Suspensão e direção", "Sospensioni e sterzo"], "Correas y enfriamiento": ["Belts and cooling", "Correias e arrefecimento", "Cinghie e raffreddamento"],
      "Eléctrico": ["Electrical", "Elétrica", "Elettrico"], "Accesorios y limpieza": ["Accessories and cleaning", "Acessórios e limpeza", "Accessori e pulizia"], "Taller": ["Workshop", "Oficina", "Officina"],
      "Aceites de motor por litro y por galón.": ["Engine oil by the liter and by the gallon.", "Óleo de motor por litro e por galão.", "Olio motore al litro e al gallone."], "Te las instalamos aquí mismo.": ["We'll install them right here.", "Instalamos aqui mesmo.", "Te le montiamo qui."],
      "Traes tu carro y lo hacemos en el local.": ["Bring your car and we'll do it here.", "Traga seu carro e fazemos aqui.", "Porta l'auto e lo facciamo qui."],
      "El repuesto exacto para tu carro": ["The right part for your car", "A peça certa para o seu carro", "Il ricambio giusto per la tua auto"],
      "Elige tu carro y te mostramos lo que le sirve, con el aceite que lleva y su precio.": ["Pick your car and we'll show you what fits, with the oil it takes and the price.", "Escolha seu carro e mostramos o que serve, com o óleo que ele usa e o preço.", "Scegli la tua auto e ti mostriamo cosa va bene, con l'olio che usa e il prezzo."],
      "Buscar por mi carro": ["Search by my car", "Buscar pelo meu carro", "Cerca per la mia auto"], "¿No lo encuentras?": ["Can't find it?", "Não encontra?", "Non lo trovi?"],
      "Cambio de aceite completo": ["Full oil change", "Troca de óleo completa", "Cambio olio completo"],
      "Elige tu carro: te armamos el aceite con sus litros y el filtro que le sirve.": ["Pick your car: we'll put together the oil, how many liters, and the filter that fits.", "Escolha seu carro: montamos o óleo com os litros e o filtro que serve.", "Scegli la tua auto: ti prepariamo l'olio con i litri e il filtro giusto."],
      "Busca lo que necesitas, mira el precio y pide por WhatsApp.": ["Find what you need, check the price and order on WhatsApp.", "Busque o que precisa, veja o preço e peça pelo WhatsApp.", "Cerca quello che ti serve, guarda il prezzo e ordina su WhatsApp."],
      "¿Para qué carro es? (opcional)": ["Which car is it for? (optional)", "Para qual carro é? (opcional)", "Per quale auto è? (facoltativo)"],
      "Cerámicas, no hacen ruido.": ["Ceramic, no squealing.", "De cerâmica, não fazem barulho.", "In ceramica, non fanno rumore."],
      "Para motores con muchos kilómetros.": ["For high-mileage engines.", "Para motores com muitos quilômetros.", "Per motori con molti chilometri."],
      "El de la cabina: quita el polvo y el mal olor del aire.": ["The cabin one: removes dust and bad smells from the air.", "O da cabine: tira a poeira e o mau cheiro do ar.", "Quello dell'abitacolo: toglie polvere e cattivi odori dall'aria."],
      "Con 12 meses de garantía.": ["12-month warranty.", "Com 12 meses de garantia.", "Con 12 mesi di garanzia."],
      "Dinos el carro y te damos la medida exacta.": ["Tell us your car and we'll give you the exact size.", "Diga qual é o carro e damos a medida exata.", "Dicci l'auto e ti diamo la misura esatta."],
      "El aceite y el filtro van aparte.": ["Oil and filter are charged separately.", "O óleo e o filtro são cobrados à parte.", "Olio e filtro si pagano a parte."],
      "Te decimos qué falla tiene el carro.": ["We'll tell you what's wrong with your car.", "Dizemos qual é o defeito do carro.", "Ti diciamo che guasto ha l'auto."],
      "Ver repuestos": ["See parts", "Ver peças", "Vedi i ricambi"],
      "Elegir mi carro": ["Pick my car", "Escolher meu carro", "Scegli la mia auto"], "Compra por sección": ["Shop by section", "Compre por seção", "Acquista per sezione"], "Borrar": ["Clear", "Apagar", "Cancella"],
    };
    const PAT = [
      // «Cerámicas, no hacen ruido. Para Corolla, Yaris y otros.»
      [/^(?:(.+\.) )?Para ([A-Z]\w*(?:, [A-Z]\w*)*)(?: y (otros|[A-Z]\w*))?\.$/, (m) => {
        const col = EU.idiomaCol, y = [" and ", " e ", " e "][col], otros = ["others", "outros", "altre"][col];
        return (m[1] ? EU.t(m[1]) + " " : "") + ["For ", "Para ", "Per "][col] + m[2] + (m[3] ? y + (m[3] === "otros" ? otros : m[3]) : "") + ".";
      }],
      [/^Te faltan (\$[\d.,]+|[\d.,]+ €) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (\$[\d.,]+|[\d.,]+ €)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|En tu pedido): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Resultados para “(.+)”$/, ["Results for “$1”", "Resultados para “$1”", "Risultati per “$1”"]],
      [/^No encontramos “(.+)”$/, ["We couldn't find “$1”", "Não encontramos “$1”", "Non abbiamo trovato “$1”"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
