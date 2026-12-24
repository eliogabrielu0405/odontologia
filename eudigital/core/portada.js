/* Portada de Tiendo: plantillas con su descripción, planes con sus precios, formas de pago e instalar la app.
   Primero se pinta con los valores de siempre y después con los de verdad (precios, días de prueba,
   formas de pago y si el registro está abierto), que se cambian en el panel de administración. */
(function () {
  "use strict";
  const C = window.EU_CONFIG;
  const EU = window.EU;
  const K = window.EU_CATALOGOS;
  const P = window.EU_PLANTILLAS || {};
  // Plantillas que ya tienen su página de presentación con video (/para/<plantilla>/, hechas con tools/para.js)
  const GUIAS = ["burgers", "neon", "detodito", "boutique", "unas", "pizzeria", "arepera", "licoreria", "bodegon", "delicias", "helados", "restaurante", "sushi", "panaderia", "agropecuaria", "tecnologia"];
  const guia = (k) => GUIAS.indexOf(k) >= 0 ? "/para/" + k + "/" : "";
  const iconoPlay = () => { const sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("aria-hidden", "true");
    const c = document.createElementNS("http://www.w3.org/2000/svg", "path"); c.setAttribute("d", "M8 5.5v13l11-6.5z"); sv.appendChild(c); return sv; };
  const ORDEN = ["pizzeria", "arepera", "burgers", "delicias", "helados", "restaurante", "sushi", "panaderia", "boutique", "personalizados", "neon", "licoreria", "bodegon", "farmacia", "repuestos", "motos", "tecnologia", "detodito", "producto", "agropecuaria", "consultorio", "barberia", "maquillaje", "unas", "salon", "lavadoras", "lavanderia", "viajes"];
  const METODOS_BASE = ["Pago Móvil", "Zelle", "Binance", "Efectivo"];
  let pl = EU.planes.leer();
  let ciclo = "mensual";

  /* ---------- País de quien la mira ----------
     El que llega en el enlace (?pais=CO, para los anuncios de cada país), el que eligió antes o el de
     la zona horaria de su teléfono. Cambia los ejemplos y los textos a su moneda; los precios de los
     planes van siempre en dólares. Los bolívares y la tasa del BCV solo salen para Venezuela. */
  const esPais = (x) => K.paises.some((p) => p.id === x);
  let pais = K.pais((() => {
    const q = String(new URLSearchParams(location.search).get("pais") || "").toUpperCase();
    if (esPais(q)) { try { localStorage.setItem("eu:pais", q); } catch (_) { /* sin almacenamiento */ } return q; }
    try { const g = localStorage.getItem("eu:pais"); if (esPais(g)) return g; } catch (_) { /* sin almacenamiento */ }
    let zona = "";
    try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (_) { /* sin zona */ }
    return K.paisPorZona(zona) || "VE";
  })());
  EU.pais = pais;

  function el(tag, props, ...hijos) {
    const e = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === "class") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    });
    hijos.flat().forEach((x) => { if (x != null && x !== false) e.append(x.nodeType ? x : String(x)); });
    return e;
  }
  const todos = (sel) => document.querySelectorAll(sel);
  const dinero = EU.planes.dinero;
  const waNumero = () => pl.whatsapp || String(C.whatsappMarca || "").replace(/\D+/g, "");
  const enlaceWa = (texto) => "https://wa.me/" + waNumero() + "?text=" + encodeURIComponent(texto);
  // El WhatsApp de Tiendo: 0414-642-8665 en Venezuela; desde otro país, con el código (+58 414-642-8665)
  const telVisible = () => {
    const d = waNumero();
    if (/^58\d{10}$/.test(d)) { const n = d.slice(2); return (pais.bcv ? "0" + n.slice(0, 3) : "+58 " + n.slice(0, 3)) + "-" + n.slice(3, 6) + "-" + n.slice(6); }
    return d.length === 11 && d.startsWith("0") ? d.slice(0, 4) + "-" + d.slice(4, 7) + "-" + d.slice(7) : K.telefonoVisible(d);
  };
  // Con el registro abierto, los botones llevan al registro; cerrado, a escribirnos por WhatsApp
  const destino = (plantilla, nombre) => {
    if (pl.registroAbierto) {
      const q = new URLSearchParams();
      if (plantilla) q.set("plantilla", plantilla);
      if (nombre) q.set("nombre", nombre);
      if (codigoCreador) q.set("codigo", codigoCreador);
      q.set("pais", pais.id);
      return { href: "/registro/?" + q, target: null };
    }
    return { href: enlaceWa("Hola, quiero una página de pedidos para " + (nombre ? "mi negocio " + nombre : "mi negocio") + (plantilla && P[plantilla] ? " con la plantilla " + P[plantilla].nombre : "") + "."), target: "_blank" };
  };
  // Código de creador que llega en el enlace de la portada (?codigo=): se lleva al registro
  const codigoCreador = (() => {
    let c = String(new URLSearchParams(location.search).get("codigo") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
    try { if (c) sessionStorage.setItem("eu:codigo", c); else c = sessionStorage.getItem("eu:codigo") || ""; } catch (_) { /* nada */ }
    return c;
  })();
  // Nombre que la persona escribió en "Mira tu negocio aquí": las demos y los botones lo llevan
  let nombreMira = "";
  // Las demos se ven con los precios y las formas de pago del país elegido
  const demo = (k) => "/t/" + k + "/?" + (nombreMira ? "prueba=" + encodeURIComponent(nombreMira) + "&" : "") + "pais=" + pais.id;

  /* ---------- Plantillas ---------- */
  function pintarPlantillas() {
    const cont = document.getElementById("lista-plantillas");
    cont.replaceChildren(...ORDEN.filter((k) => P[k]).map((k) => {
      const t = P[k];
      const d = destino(k, nombreMira);
      return el("article", { class: "ld-pl" },
        el("a", { class: "ld-pl-foto", href: demo(k), "aria-label": "Ver la demo de " + t.nombre },
          el("img", { src: t.vistaPrevia, alt: "Vista de la plantilla " + t.nombre, loading: "lazy", width: "390", height: "640" })),
        el("div", { class: "ld-pl-txt" },
          el("h3", {}, t.nombre, t.premium ? el("span", { class: "premium-pill" }, "★ Pro") : null),
          el("p", { class: "ld-pl-desc" }, t.descripcion),
          t.premium ? el("p", { class: "ld-pl-ideal" }, "Incluida en el plan Pro. Puedes probarla gratis.") : null,
          t.ideal ? el("p", { class: "ld-pl-ideal" }, "Ideal para " + t.ideal.charAt(0).toLowerCase() + t.ideal.slice(1) + ".") : null,
          Array.isArray(t.puntos) && t.puntos.length ? el("ul", { class: "plan-puntos" }, t.puntos.map((x) => el("li", {}, x))) : null,
          guia(k) ? el("a", { class: "ld-pl-guia", href: guia(k) }, iconoPlay(), "Mira cómo se usa en video") : null,
          el("div", { class: "acciones" },
            el("a", { class: "btn btn-sec btn-chico", href: demo(k) }, nombreMira ? "Ver con mi nombre" : "Ver demo"),
            el("a", { class: "btn btn-chico", href: d.href, target: d.target, rel: d.target ? "noopener" : null },
              pl.registroAbierto ? "Probar esta gratis" : "Pedir esta"))));
    }));
  }

  /* ---------- Mira tu negocio aquí ----------
     La persona escribe el nombre de su negocio, elige una plantilla y la ve al instante dentro del
     teléfono, con su nombre (la demo recibe ?prueba=Nombre). La demo de verdad solo se carga cuando
     toca "Ver mi página"; antes se muestra la foto de la plantilla, que pesa poco. */
  function mira() {
    const form = document.getElementById("mira-form");
    if (!form) return;
    const entrada = document.getElementById("mira-nombre");
    const img = document.getElementById("mira-img"), marco = document.getElementById("mira-frame");
    const acciones = document.getElementById("mira-acciones"), crear = document.getElementById("mira-crear"), abrir = document.getElementById("mira-abrir");
    const titulo = document.getElementById("mira-tel-titulo");
    const tel = document.querySelector(".mira-tel");
    let elegida = P.burgers ? "burgers" : ORDEN.find((k) => P[k]);
    let viva = false;
    document.getElementById("mira-plantillas").replaceChildren(...ORDEN.filter((k) => P[k]).map((k) =>
      el("label", { class: "mira-chip" },
        el("input", { type: "radio", name: "mira-pl", value: k, checked: k === elegida, onchange: () => { elegida = k; viva ? ver(false) : foto(); } }),
        el("span", {}, P[k].nombre + (P[k].premium ? " ★" : "")))));
    const enlaceGuia = document.getElementById("mira-guia");
    function ponerGuia() { if (!enlaceGuia) return; const g = guia(elegida); enlaceGuia.hidden = !g; if (g) { enlaceGuia.href = g; enlaceGuia.lastChild.textContent = "Mira cómo se usa " + P[elegida].nombre + " en video"; } }
    function foto() { img.src = P[elegida].vistaPrevia; img.alt = "Vista de la plantilla " + P[elegida].nombre; titulo.textContent = "Plantilla " + P[elegida].nombre; ponerGuia(); }
    function ver(desplazar) {
      nombreMira = entrada.value.replace(/\s+/g, " ").trim().slice(0, 40);
      viva = true;
      const url = demo(elegida);
      if (marco.getAttribute("src") !== url) marco.src = url;
      marco.hidden = false; img.hidden = true; document.getElementById("mira-pista").hidden = true;
      titulo.textContent = nombreMira ? "Así se vería " + nombreMira : "Plantilla " + P[elegida].nombre;
      abrir.href = url;
      const d = destino(elegida, nombreMira);
      crear.href = d.href;
      if (d.target) { crear.target = d.target; crear.rel = "noopener"; } else { crear.removeAttribute("target"); crear.removeAttribute("rel"); }
      crear.textContent = pl.registroAbierto ? (nombreMira ? "Crear " + nombreMira + " gratis" : "Crear mi página gratis") : "Pedir mi página";
      acciones.hidden = false;
      ponerGuia();
      pintarPlantillas();
      if (desplazar && tel.getBoundingClientRect().top > innerHeight * 0.5) tel.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    }
    form.addEventListener("submit", (e) => { e.preventDefault(); ver(true); });
    foto();
    // Si ya está viendo su página y cambia de país, se vuelve a abrir con la moneda nueva
    recargarMira = () => { if (viva) ver(false); };
  }
  let recargarMira = () => {};

  /* ---------- Planes ---------- */
  // En Venezuela, el precio también en bolívares a la tasa del BCV de hoy (si responde; si no, solo en dólares)
  let tasaHoy = 0, tasaPedida = false;
  const fmtBs = new Intl.NumberFormat("es-VE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function pedirTasa() {
    if (tasaPedida || !pais.bcv) return;
    tasaPedida = true;
    fetch("/api/tasa", { headers: { accept: "application/json" } }).then((r) => (r.ok ? r.json() : null))
      .then((t) => { if (t && Number(t.valor) > 0) { tasaHoy = Number(t.valor); pintarPlanes(false); } }).catch(() => { /* solo en dólares */ });
  }
  const conBs = () => pais.bcv && tasaHoy > 0;
  const enBs = (usd) => (conBs() ? "≈ Bs " + fmtBs.format(Math.round(usd * tasaHoy * 100) / 100) : "");
  function boleto(id, animar) {
    const premium = id === "premium";
    const d = destino();
    let precio, unidad, equiv = "", sello = null, para, puntos;
    if (id === "prueba") {
      precio = "Gratis"; unidad = "por " + pl.diasPrueba + " días"; para = "Para conocerla con tu menú, sin pagar nada.";
      puntos = ["Una plantilla de tu elección", "Tu página en línea con su propio enlace", pais.bcv ? "El panel completo: precios, fotos y tasa del día" : "El panel completo: precios, fotos y horarios", "Sin tarjeta: al terminar eliges tu plan"];
    } else {
      const info = EU.planes.lista(pl).find((x) => x.id === id);
      const mes = EU.planes.precio(pl, id, "mensual"), anio = EU.planes.precio(pl, id, "anual"), ahorro = EU.planes.ahorro(pl, id);
      para = info.para; puntos = info.puntos;
      if (ciclo === "anual") {
        precio = dinero(anio); unidad = "al año";
        equiv = "Te queda en " + dinero(Math.round((anio / 12) * 100) / 100) + " al mes." + (conBs() ? " " + enBs(anio) + " al año, a la tasa BCV de hoy." : "");
        if (ahorro > 0) sello = el("span", { class: "sello verde" + (animar ? " golpe" : "") }, "Ahorras " + dinero(ahorro));
      } else {
        precio = dinero(mes); unidad = "al mes";
        equiv = (conBs() ? enBs(mes) + " al mes, a la tasa BCV de hoy. " : "") + (ahorro > 0 ? "O " + dinero(anio) + " pagando el año." : "");
      }
    }
    return el("div", { class: "boleto-sombra" },
      el("article", { class: "boleto" + (premium ? " boleto-premium" : ""), "aria-label": id === "prueba" ? "Prueba gratis" : "Plan " + EU.planes.nombres[id] },
        sello,
        el("h3", {}, id === "prueba" ? "Prueba gratis" : EU.planes.nombres[id]),
        el("p", { class: "boleto-para" }, para),
        el("div", { class: "boleto-precio" }, el("b", {}, precio), el("span", {}, unidad)),
        el("p", { class: "boleto-equiv" }, equiv),
        el("hr", { class: "boleto-corte" }),
        el("ul", { class: "plan-puntos" }, puntos.map((x) => el("li", {}, x))),
        el("a", { class: "btn" + (id === "prueba" ? " btn-wa" : ""), href: d.href, target: d.target, rel: d.target ? "noopener" : null },
          !pl.registroAbierto ? "Pedir mi página" : id === "prueba" ? "Empezar gratis" : "Empezar con la prueba")));
  }
  function pintarPlanes(animar) {
    document.getElementById("boletos").replaceChildren(...["prueba", "basico", "premium"].map((id) => boleto(id, animar)));
    todos("[data-ciclo]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ciclo === ciclo)));
    const mayor = Math.max(EU.planes.ahorro(pl, "basico"), EU.planes.ahorro(pl, "premium"));
    document.getElementById("ahorro-anual").textContent = mayor > 0 ? "Pagando el año ahorras hasta " + dinero(mayor) + "." : "";
    document.getElementById("nota-planes").textContent = pl.registroAbierto
      ? "Todos empiezan con la prueba gratis. Durante la prueba o al terminar, eliges Básico o Pro en tu panel, en Mi suscripción. Con Pro tienes " + pl.maxPaginas + " páginas incluidas, una por sucursal o por marca, y más por " + dinero(EU.planes.precio(pl, "extra", "mensual")) + " al mes cada una."
      : "Escríbenos y te creamos tu página con el plan que elijas. Con Pro tienes " + pl.maxPaginas + " páginas incluidas y más por " + dinero(EU.planes.precio(pl, "extra", "mensual")) + " al mes cada una.";
  }
  todos("[data-ciclo]").forEach((b) => b.addEventListener("click", () => {
    if (ciclo === b.dataset.ciclo) return;
    ciclo = b.dataset.ciclo;
    pintarPlanes(ciclo === "anual");
  }));

  /* ---------- Formas de pago (las de pagarle a Tiendo; Pago Móvil y los bolívares, solo en Venezuela) ---------- */
  function pintarMetodos() {
    const lista = EU.planes.metodosDelPais(pl.metodos.length ? pl.metodos : METODOS_BASE, pais);
    document.getElementById("metodos").replaceChildren(...lista.map((m) => el("li", {}, el("span", {}, m), el("span", {}, "Aceptado"))));
    const nota = document.getElementById("nota-bs");
    if (nota) nota.hidden = !pais.bcv;
  }

  /* ---------- Lo que cambia con el país ---------- */
  // El pedido de ejemplo del encabezado: en Venezuela, la arepera con su total en bolívares;
  // en los demás, una hamburguesería con los precios en su moneda y su forma de pago más común.
  function pintarTicket() {
    const t = document.getElementById("ticket");
    if (!t) return;
    const ve = !!pais.bcv;
    const x = ve ? { negocio: "Arepera Doña Rosa", items: [["Reina pepiada", 2, 4], ["Malta", 1, 1.5]], pago: "Pago Móvil" }
      : { negocio: "Hamburguesas La Esquina", items: [["Hamburguesa clásica", 2, 6], ["Papas fritas", 1, 2.5]], pago: (K.pagosDe(pais).find((m) => m.datos.length) || { nombre: "Efectivo" }).nombre };
    const monto = (usd) => K.precioMuestra(usd, pais);
    const lineas = x.items.map(([n, c, u]) => [c + " x " + n, monto(u) * c]).concat([["Delivery", monto(2)]]);
    const total = lineas.reduce((s, l) => s + l[1], 0);
    const linea = (a, b, fuerte) => el("div", { class: "linea" + (fuerte ? " total" : "") }, fuerte ? el("b", {}, a) : el("span", {}, a), fuerte ? el("b", {}, b) : el("span", {}, b));
    t.replaceChildren(...[
      el("div", { class: "de" }, el("i", {}), "WhatsApp, hace un momento"),
      el("div", {}, el("b", {}, "Nuevo pedido: " + x.negocio)),
      el("div", {}, "Cliente: María G."),
      el("div", {}, "Tipo: Delivery"),
      el("hr", {}),
      ...lineas.map(([a, b]) => linea(a, K.dinero(b, pais))),
      el("hr", {}),
      linea("Total", K.dinero(total, pais), true),
      el("div", {}, "Pago: " + x.pago),
      ve ? el("div", {}, "En bolívares: Bs 419,75") : null,
      el("span", { class: "sello verde grande" }, "Recibido"),
    ].filter(Boolean));
  }
  const PAGAR_VE = "Pagas en dólares o en bolívares a la tasa del día. Los datos para pagar están en tu panel, en ";
  const PAGAR_OTRO = "Pagas el plan en dólares. Los datos para pagar están en tu panel, en ";
  function pintarPais() {
    const ve = !!pais.bcv;
    const poner = (id, texto) => { const x = document.getElementById(id); if (x && x.dataset.es !== texto) { x.textContent = texto; x.dataset.es = texto; } };
    poner("hero-sub", "Elige una plantilla, ponle tus precios y tus fotos, y compártela. Tus clientes arman el pedido o apartan su cita y te llega listo al WhatsApp, con el total en " +
      (ve ? "dólares y en bolívares" : pais.monedaNombre) + ". Sin comisiones.");
    poner("ld-pais-nota", ve ? "Tu página muestra los precios en dólares y en bolívares, con la tasa del BCV de cada día."
      : "Tu página trabaja en " + pais.monedaNombre + " (" + pais.moneda + "). Lo puedes cambiar después.");
    poner("v-pedido", ve ? "El pedido llega completo a tu WhatsApp: productos, total en $ y Bs, entrega y forma de pago." : "El pedido llega completo a tu WhatsApp: productos, total, entrega y forma de pago.");
    poner("paso-prueba", ve ? "Cambias precios, fotos y la tasa del día desde tu panel, y la compartes con tus clientes." : "Cambias precios, fotos y horarios desde tu panel, y la compartes con tus clientes.");
    const li = document.getElementById("li-tasa");
    if (li) li.hidden = !ve;
    // «Cómo pagas»: solo cambia la primera frase (lo demás lleva «Mi suscripción» en negrita)
    const pagar = document.getElementById("pagar-txt");
    if (pagar && pagar.firstChild && pagar.firstChild.nodeType === 3) {
      const texto = ve ? PAGAR_VE : PAGAR_OTRO;
      if (pagar.dataset.es !== texto) { pagar.firstChild.nodeValue = texto; pagar.dataset.es = texto; }
    }
    pintarTicket();
    document.querySelectorAll('#ld-pais-chips input').forEach((r) => { r.checked = r.value === pais.id; });
  }
  // ¿Dónde está tu negocio? Las 9 banderas en el encabezado
  function selectorPais() {
    const caja = document.getElementById("ld-pais");
    if (!caja) return;
    document.getElementById("ld-pais-chips").replaceChildren(...K.paises.map((p) =>
      el("label", { class: "mira-chip" },
        el("input", { type: "radio", name: "ld-pais", value: p.id, onchange: () => elegirPais(p.id) }),
        el("span", {}, el("i", { "aria-hidden": "true" }, p.bandera), p.nombre))));
    caja.hidden = false;
  }
  function elegirPais(id) {
    if (id === pais.id) return;
    pais = K.pais(id);
    EU.pais = pais;
    try { localStorage.setItem("eu:pais", id); } catch (_) { /* sin almacenamiento */ }
    if (EU.medir) EU.medir.evento("elegir_pais", { pais: id });
    pedirTasa();
    pintarTodo(false);
    recargarMira();
  }

  /* ---------- Textos que dependen de los ajustes ---------- */
  function pintarTextos() {
    todos("[data-dias]").forEach((x) => { x.textContent = String(pl.diasPrueba); });
    todos("[data-max]").forEach((x) => { x.textContent = String(pl.maxPaginas); });
    todos("[data-extra]").forEach((x) => { x.textContent = dinero(EU.planes.precio(pl, "extra", "mensual")); });
    todos("[data-wa-visible]").forEach((x) => { x.textContent = telVisible(); });
    todos("[data-wa]").forEach((a) => { a.href = enlaceWa("Hola, quiero saber más de las páginas de pedidos."); });
    todos("[data-wa-texto]").forEach((a) => { a.href = enlaceWa(a.getAttribute("data-wa-texto")); });
    // «Te la armamos»: el precio sale si lo pusiste en core/config.js (precioArmado)
    const pa = document.getElementById("precio-armado");
    if (pa && C.precioArmado) { pa.textContent = "Desde " + C.precioArmado + ", una sola vez."; pa.hidden = false; }
    const d = destino();
    todos("[data-cta=registro]").forEach((a) => {
      a.href = d.href;
      if (d.target) { a.target = d.target; a.rel = "noopener"; a.textContent = "Pedir mi página por WhatsApp"; }
    });
    document.getElementById("nota-hero").textContent = pl.registroAbierto
      ? "Sin tarjeta y sin contrato. Tu página queda en línea apenas te registras."
      : "Escríbenos y te creamos tu página. Al principio la pruebas " + pl.diasPrueba + " días gratis.";
  }

  /* ---------- Descargar (instalar) la app ----------
     Con un toque: donde el navegador lo permite (Android, Chrome y Edge en la computadora) sale de una vez
     la ventanita de instalar. Donde no se puede (iPhone, navegadores dentro de Instagram o Facebook) se
     abren los pasos. */
  function avisoInstalada() {
    const t = document.createElement("p");
    t.className = "ld-aviso"; t.setAttribute("role", "status");
    t.textContent = "Listo. Busca el ícono de Tiendo en tu pantalla de inicio.";
    document.body.append(t);
    setTimeout(() => t.remove(), 6000);
  }
  todos("[data-instalar]").forEach((b) => b.addEventListener("click", async () => {
    const app = EU.app;
    if (!app) { location.href = "/panel/"; return; }
    if (!app.lista) { app.abrir(); return; }
    const r = await app.instalar();
    if (r === "ok") avisoInstalada();
    else if (r === "manual") app.abrir();
  }));

  function pintarTodo(animar) {
    pintarPais();
    pintarTextos();
    pintarPlantillas();
    pintarPlanes(animar);
    pintarMetodos();
  }
  selectorPais();
  pintarTodo(false);
  pedirTasa();
  mira();
  // Selector de idioma de la plataforma (core/idiomas.js) en el encabezado, al lado del logo en el teléfono
  const nav = document.querySelector(".ld-cab nav");
  if (nav && EU.selectorIdiomas) nav.before(EU.selectorIdiomas());

  const base = String(C.supabaseUrl || "").replace(/\/+$/, "");
  if (base) {
    fetch(base + "/rest/v1/rpc/eu_planes_publicos", {
      method: "POST", body: "{}",
      headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" },
    }).then((r) => (r.ok ? r.json() : null)).then((datos) => {
      if (!datos) return;
      pl = EU.planes.leer(datos);
      pintarTodo(false);
    }).catch(() => { /* sin conexión con la base: quedan los valores de siempre */ });
  }
})();
