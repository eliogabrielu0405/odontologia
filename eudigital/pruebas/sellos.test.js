/* Tarjeta de sellos: la página de cada plantilla (core/sellos.js) y el panel del dueño (panel/sellos.js).
   Las reglas de la base se prueban aparte, en sellos-base.test.js. */
"use strict";
const { contexto, supabase, errores, sesionPanel, seccion, basePanel, afirmar, igual, sinErrores, bordes } = require("./lib/comun");
const { HOJAS } = require("./lib/hojas");

const GRUPOS = [
  ["agropecuaria", "arepera", "barberia", "bodegon", "boutique", "burgers", "delicias"],
  ["detodito", "helados", "lavadoras", "lavanderia", "licoreria", "maquillaje", "motos"],
  ["neon", "panaderia", "personalizados", "pizzeria", "producto", "repuestos"],
  ["restaurante", "salon", "sushi", "tecnologia", "unas", "viajes"],
];
const CITAS = ["barberia", "maquillaje", "salon", "unas"];
const REGLAS = { activo: true, meta: 10, premio: "Una hamburguesa clásica gratis", emoji: "🍔", minimo: 0, doble: false, tarjeta: null };
const tarjeta = (sellos, mas) => Object.assign({ puesta: true, sellos, meta: 10, pendientes: 0, total: sellos, premios: [], ganados: 0 }, mas);

// La página de un negocio con la tarjeta encendida (o lo que conteste «sellos»). memoria: lo que recuerda el teléfono
async function pagina(base, plantilla, op) {
  op = Object.assign({ sellos: REGLAS }, op);
  const ctx = await contexto({ extra: Object.assign({ viewport: { width: 390, height: 844 } }, op.extra) });
  const x = { ctx, llamadas: [], sellos: op.sellos };
  await supabase(ctx, ({ url, cuerpo }) => {
    const m = /\/rpc\/(\w+)/.exec(url);
    if (m) x.llamadas.push([m[1], cuerpo]);
    if (m && m[1] === "eu_sellos_pagina") return x.sellos && x.sellos.status ? x.sellos : { body: x.sellos };
    if (m && m[1] === "eu_reservar_cita") return { body: JSON.stringify("cita-1") };
    if (m && m[1] === "eu_horas_ocupadas") return { body: [] };
    if (m && m[1] === "eu_vendedor_pagina") return { body: op.vendedores || { activo: false } };
    if (m) return { status: 204, body: "" };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Burger House", plantilla, contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: "2026-12-22", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = (x.p = await ctx.newPage()); x.errs = errores(p); p.setDefaultTimeout(8000); p.setDefaultNavigationTimeout(30000);
  await p.addInitScript((memoria) => {
    if (memoria && !localStorage.getItem("eu:sellos:prueba")) localStorage.setItem("eu:sellos:prueba", JSON.stringify(memoria));
    window.__wa = [];
    window.open = (u) => { window.__wa.push(decodeURIComponent(u)); return { closed: false, focus() {}, location: {} }; };
    window.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest('a[href*="wa.me"]'); if (a && !e.defaultPrevented) { window.__wa.push(decodeURIComponent(a.href)); e.preventDefault(); } });
  }, op.memoria || null);
  x.ir = async (mas) => { await p.goto(base + "/t/" + plantilla + "/?n=prueba" + (mas || ""), { waitUntil: "networkidle" }); await p.waitForTimeout(500); };
  await x.ir(op.busqueda);
  x.de = (f) => x.llamadas.filter((l) => l[0] === f).map((l) => l[1]);
  return x;
}
// Abre la hoja del pedido con algo adentro, como lo haría quien compra
async function abrirPedido(p, plantilla) {
  await p.evaluate(() => { const b = [...document.querySelectorAll("button")].find((y) => /18 años/.test(y.textContent) && y.offsetParent); if (b) b.click(); });
  await p.mouse.click(2, 400); await p.waitForTimeout(200);
  const H = HOJAS[plantilla];
  if (H) { await H.abrir(p); await p.waitForTimeout(500); if (H.paso2) { await H.paso2(p); await p.waitForTimeout(700); } }
}
// Llena todos los datos. tel: lo que escribe en la casilla de los sellos ("" = no la toca)
async function llenar(p, tel) {
  for (let v = 0; v < 3; v++) {
    await p.evaluate((tel) => {
      const pon = (e, t) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "value").set.call(e, t); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
      const todos = (s, t) => document.querySelectorAll(s).forEach((e) => pon(e, t));
      todos('#cliente, #cName, #nom, #f-nombre, #c-nombre, input[id^="nombre-"]', "Carla Pérez"); todos("#tel, #c-telefono, #ven-tel", "0414-5551122"); todos("#doc", "12345678");
      todos('#direccion, #dir, #f-direccion, #cAddr, input[id^="dir-"]', "Calle 1");
      const caja = [...document.querySelectorAll(".eu-sel-caja")].find((c) => c.offsetParent), num = caja && caja.querySelector(".eu-sel-tel");
      if (caja && tel) { if (num.offsetParent) pon(num, tel); else { const c = [...caja.querySelectorAll(".eu-sel-si")].pop().querySelector("input"); if (!c.checked) c.click(); } }
      // Una opción de cada grupo a la vista: la forma de pago, el día, la hora
      const g = new Set();
      document.querySelectorAll('input[type="radio"]').forEach((r) => { const l = r.closest("label"); if (!r.name || r.disabled || g.has(r.name) || !(r.offsetParent || (l && l.offsetParent))) return; g.add(r.name); if (![...document.getElementsByName(r.name)].some((y) => y.checked)) r.click(); });
      const G = "[role=group], .pagos, .zonas, .horas, .dias, .chips, fieldset";
      [...document.querySelectorAll(G)].filter((y) => y.offsetParent && !y.closest(".eu-sel")).forEach((y) => {
        const b = [...y.querySelectorAll("button[aria-pressed], button[aria-checked]")].filter((z) => z.offsetParent && !z.disabled && z.closest(G) === y);
        if (b.length > 1 && !b.some((z) => z.getAttribute("aria-pressed") === "true" || z.getAttribute("aria-checked") === "true")) b[0].click();
      });
    }, tel);
    await p.waitForTimeout(200);
  }
}
async function enviar(p) {
  await p.evaluate(() => {
    const c = [...document.querySelectorAll('#enviar, #sendWa, #btnRes, #waBtn, a[href*="wa.me"], button')].filter((x) => x.offsetParent && !x.disabled && !x.closest(".eu-sel") && /enviar|apartar mi hora/i.test(x.textContent));
    const b = c.find((x) => /^(enviar|sendWa|btnRes|waBtn)$/.test(x.id)) || c[c.length - 1]; if (b) b.click();
  });
  await p.waitForTimeout(600);
  // Las citas: primero se aparta la hora y después sale el aviso por WhatsApp
  await p.evaluate(() => { const a = [...document.querySelectorAll('a[href*="wa.me"]')].find((x) => x.offsetParent && /aviso/i.test(x.textContent)); if (a) a.click(); });
  await p.waitForTimeout(200);
  return p.evaluate(() => window.__wa[window.__wa.length - 1] || "");
}
const oculta = (p, si) => p.evaluate((si) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (si ? "hidden" : "visible") }); document.dispatchEvent(new Event("visibilitychange")); }, si);
const hoja = (p) => p.locator(".eu-sel-hoja");
const cerrada = (p) => hoja(p).waitFor({ state: "detached" });

/* La base del panel, con memoria */
function basePrueba(plantilla, op) {
  const b = Object.assign({ permitido: true, reglas: null, pendientes: [], premios: [], tarjetas: [], llamadas: [], pedidos: [] }, op);
  const RE = { activo: true, meta: 10, premio: "Una hamburguesa clásica gratis", emoji: "🍔", minimo: 0, doble: false };
  if (b.reglas === true) b.reglas = RE;
  const sumar = (tel, nombre, n, id) => {
    let t = b.tarjetas.find((y) => y.telefono === tel); if (!t) b.tarjetas.unshift(t = { id: "t" + (b.tarjetas.length + 1), telefono: tel, nombre, sellos: 0, meta: b.reglas.meta, codigo: "ab".repeat(10), ultimo: new Date().toISOString(), premios: 0, entregados: 0 });
    t.sellos += n; let gano = null;
    if (t.sellos >= t.meta) { t.sellos -= t.meta; t.premios++; gano = b.reglas.premio; b.premios.push({ id: 70 + b.premios.length, premio: gano, ganado: new Date().toISOString(), telefono: tel, nombre: t.nombre, codigo: t.codigo }); }
    return Object.assign({ sello: id, gano }, t);
  };
  b.manejar = (q) => {
    const m = /\/rpc\/(eu_sello\w*|eu_pedido_estado|eu_pedidos_lista|eu_reporte)/.exec(q.url), c = q.cuerpo || {};
    if (!m) return op && op.base ? op.base(q) : basePanel(q, plantilla, { plan: b.permitido ? "premium" : "basico" });
    if (!/^eu_(sellos_panel|reporte|pedidos_lista)/.test(m[1])) b.llamadas.push([m[1], c]);
    switch (m[1]) {
      case "eu_sellos_panel": return { body: { permitido: b.permitido, reglas: b.reglas, pendientes: b.pendientes, premios: b.premios,
        tarjetas: b.tarjetas.filter((t) => !c.p_buscar || (t.nombre || "").toLowerCase().includes(c.p_buscar.toLowerCase()) || t.telefono.includes(c.p_buscar)), cifras: { tarjetas: b.tarjetas.length, sellos_mes: 12, entregados: 2 } } };
      case "eu_sellos_guardar": b.reglas = { activo: c.p_activo, meta: c.p_meta, premio: c.p_premio, emoji: c.p_emoji, minimo: c.p_minimo, doble: c.p_doble }; return { status: 204, body: "" };
      case "eu_sello_confirmar": {
        const i = b.pendientes.findIndex((y) => y.id === c.p_id);
        if (c.p_dar) { const x = b.pendientes.splice(i, 1)[0]; b.dado = x; return { body: sumar(x.telefono, x.nombre, 1, x.id) }; }
        if (i >= 0) b.pendientes.splice(i, 1); else { b.tarjetas.shift(); if (b.dado) b.pendientes.unshift(b.dado); }
        return { body: null };
      }
      case "eu_sello_mano": return { body: sumar(c.p_telefono, c.p_nombre, c.p_cantidad, 99) };
      case "eu_sellos_premio": if (c.p_entregado) b.quitado = b.premios.splice(b.premios.findIndex((y) => y.id === c.p_id), 1)[0]; else b.premios.push(b.quitado); return { status: 204, body: "" };
      case "eu_sellos_tarjeta_borrar": b.tarjetas = b.tarjetas.filter((t) => t.id !== c.p_id); return { status: 204, body: "" };
      default: return basePanel(q, plantilla, { plan: "premium" });
    }
  };
  return b;
}
const pendiente = (id, tel, nombre, mas) => Object.assign({ id, pedido: id + 100, creado: new Date().toISOString(), telefono: tel, nombre, total: 12.5, tipo: "Delivery", items: [{ nombre: "Clásica doble", cantidad: 2 }], lleva: null, meta: null }, mas);
async function panel(base, b, op) {
  const ctx = await contexto({ extra: Object.assign({ viewport: { width: 390, height: 844 } }, op && op.extra) });
  await supabase(ctx, b.manejar);
  const p = await ctx.newPage(), errs = errores(p); p.setDefaultTimeout(8000); p.setDefaultNavigationTimeout(30000);
  await sesionPanel(p);
  await p.goto(base + "/panel/" + ((op && op.busqueda) || ""), { waitUntil: "networkidle" });
  return { ctx, p, errs };
}
const quieto = (p) => p.waitForTimeout(400);

module.exports = [
  ...GRUPOS.map((grupo, i) => ({
    nombre: "Sellos en las plantillas (" + (i + 1) + " de 4: " + grupo.join(", ") + "): la casilla, el pedido con su sello, el mensaje y la tarjeta al volver",
    async fn(base) {
      const cola = grupo.slice();
      const uno = async (t) => {
        const x = await pagina(base, t, { sellos: Object.assign({}, REGLAS, { tarjeta: tarjeta(4) }), memoria: { total: 4, ganados: 0 } }), { p } = x;
        afirmar(/Llevas 4 de 10 sellos para: Una hamburguesa/.test(await p.locator(".eu-sel-tira").innerText()), t + ": la tira de arriba");
        await abrirPedido(p, t);
        const caja = p.locator(".eu-sel-caja:visible");
        igual(await caja.count(), 1, t + ": una sola casilla a la vista");
        afirmar(new RegExp(CITAS.includes(t) ? "Gana 1 sello con esta cita" : "Gana 1 sello con este pedido").test(await caja.innerText()) && /Llevas 4 de 10\./.test(await caja.innerText()), t + ": lo que dice la casilla: " + (await caja.innerText()));
        const b = await bordes(p); igual([b.cortados, b.deLado], [[], []], t + ": nada cortado");
        // Sin guardar el sello, el primer toque no envía: la casilla lo dice y pone el cursor donde va
        await llenar(p, ""); afirmar(/sin sello\./.test(await caja.locator(".eu-sel-estado").innerText()), t + ": dice que va sin sello");
        igual([await enviar(p), x.de("eu_registrar_pedido").length + x.de("eu_reservar_cita").length], ["", 0], t + ": el primer toque avisa y no envía");
        afirmar(/¿Guardamos tu sello\?/.test(await caja.locator(".eu-sel-mal").innerText()) && await caja.evaluate((c) => c.contains(document.activeElement)), t + ": el aviso, con el cursor en la casilla");
        const a = await bordes(p); igual([a.cortados, a.deLado], [[], []], t + ": el aviso sin cortes");
        await llenar(p, "0414 555 1122");
        afirmar(/Listo, tu sello va con est/.test(await caja.locator(".eu-sel-estado").innerText()) && !(await caja.locator(".eu-sel-mal").isVisible()), t + ": con el número dice que ya va");
        const m = await enviar(p);
        const pedidos = x.de("eu_registrar_pedido"), citas = x.de("eu_sello_cita");
        igual(pedidos.length, 1, t + ": un pedido");
        const s = CITAS.includes(t) ? citas[0] && citas[0].p_sellos : pedidos[0].p_sellos;
        afirmar(s && s.tel === "584145551122" && s.nombre === "Carla Pérez" && /^[0-9a-f]{32}$/.test(s.llave), t + ": el sello que se manda: " + JSON.stringify(s));
        igual([citas.length, CITAS.includes(t) && "p_sellos" in pedidos[0]], [CITAS.includes(t) ? 1 : 0, false], t + ": un solo sello, por la cita o por el pedido");
        const l = m.split("\n"), n = l.findIndex((y) => /Carla Pérez/.test(y));
        afirmar(/^🎟️ \*?Tarjeta de sellos:\*? 0414-5551122$/.test(l[n + 1] || "") && m.split("Tarjeta de sellos").length === 2, t + ": el mensaje lleva el número una vez, debajo del nombre: " + m.slice(0, 500));
        await oculta(p, true); await oculta(p, false); await p.waitForTimeout(700);
        afirmar(/¡Vas por tu sello!/.test(await hoja(p).innerText()), t + ": la tarjeta al volver");
        igual([await hoja(p).locator(".puesto").count(), await hoja(p).locator(".espera").count()], [4, 1], t + ": 4 puestos y 1 por confirmar");
        const c = await bordes(p); igual([c.cortados, c.deLado], [[], []], t + ": la tarjeta sin cortes");
        await hoja(p).locator(".eu-sel-boton").last().click(); await cerrada(p);
        sinErrores(x.errs, t); await x.ctx.close();
      };
      await Promise.all([1, 2, 3].map(async () => { while (cola.length) await uno(cola.shift()); }));
    },
  })),
  {
    nombre: "Sellos apagados, sin respuesta, en la demostración o si la persona no quiere: la página y el pedido quedan como siempre",
    async fn(base) {
      await Promise.all([["burgers", { activo: false }], ["delicias", { status: 500, body: { message: "x" } }], ["barberia", { status: 404, body: { message: "no existe" } }], ["boutique", null]].map(async ([t, sellos]) => {
        const x = await pagina(base, t, { sellos }), { p } = x;
        await abrirPedido(p, t); await llenar(p, "0414 555 1122");
        igual(await p.locator(".eu-sel").count(), 0, t + ": no sale nada de los sellos");
        const m = await enviar(p);
        igual([x.de("eu_registrar_pedido").length, x.de("eu_sello_cita").length], [1, 0], t + ": el pedido se manda");
        afirmar(!("p_sellos" in x.de("eu_registrar_pedido")[0]) && !/sellos/i.test(m) && m.includes("Carla Pérez"), t + ": sin nada de sellos: " + m.slice(0, 200));
        igual(await p.evaluate(() => localStorage.getItem("eu:sellos:prueba")), null, t + ": no guarda nada en el teléfono");
        sinErrores(x.errs, t); await x.ctx.close();
      }));
      // Encendida, pero la persona no escribe su número (o le faltan cifras)
      await Promise.all([["burgers", ""], ["sushi", "0414 55"], ["salon", ""]].map(async ([t, tel]) => {
        const x = await pagina(base, t), { p } = x;
        await abrirPedido(p, t); await llenar(p, tel);
        igual(await enviar(p), "", t + ": le avisa antes de enviar");
        afirmar((tel ? /le faltan cifras\. Complétalo/ : /¿Guardamos tu sello\?/).test(await p.locator(".eu-sel-mal:visible").innerText()), t + ": qué le falta");
        const m = await enviar(p); await p.waitForTimeout(1200);
        igual([x.de("eu_registrar_pedido").length, x.de("eu_sello_cita").length, "p_sellos" in x.de("eu_registrar_pedido")[0]], [1, 0, false], t + ": el pedido sale sin sello");
        afirmar(!/Tarjeta de sellos/.test(m), t + ": el mensaje no la nombra"); igual(await hoja(p).count(), 0, t + ": sin tarjeta");
        // La próxima vez no se le vuelve a preguntar: envía al primer toque
        await p.evaluate(() => sessionStorage.clear()); x.llamadas.length = 0; await x.ir(); await abrirPedido(p, t); await llenar(p, "");
        afirmar(await enviar(p), t + ": otro día envía a la primera"); igual(x.de("eu_registrar_pedido").length, 1, t + ": y el pedido se anota");
        sinErrores(x.errs, t); await x.ctx.close();
      }));
      // Si falta el nombre, eso va primero y lo dice la plantilla; el aviso del sello queda para después
      const f = await pagina(base, "neon"); await abrirPedido(f.p, "neon"); await enviar(f.p);
      afirmar(await f.p.locator("#error").isVisible() && !(await f.p.locator(".eu-sel-caja.falta").count()), "primero lo que falta del pedido"); await llenar(f.p, "");
      igual(await enviar(f.p), "", "después, el sello"); igual(await f.p.locator(".eu-sel-caja.falta").count(), 1, "con su aviso"); await f.ctx.close();
      const d = await pagina(base, "burgers", {}); d.llamadas.length = 0;
      await d.p.goto(base + "/t/burgers/", { waitUntil: "networkidle" }); await d.p.waitForTimeout(400);
      igual([d.de("eu_sellos_pagina").length, await d.p.locator(".eu-sel").count()], [0, 0], "la demostración no tiene sellos"); await d.ctx.close();
    },
  },
  {
    nombre: "Sellos: cómo funciona, el aviso del primer producto, la compra mínima y el primer pedido doble",
    async fn(base) {
      const x = await pagina(base, "bodegon", { sellos: Object.assign({}, REGLAS, { minimo: 20, doble: true }) }), { p } = x;
      afirmar(/Junta 10 sellos y gana: Una hamburguesa/.test(await p.locator(".eu-sel-tira").innerText()), "la tira de quien no tiene tarjeta");
      await p.locator(".eu-sel-tira button").click();
      const t = await hoja(p).innerText();
      for (const y of ["Gana premios por comprar", "escribe tu WhatsApp", "Al llegar a 10 sellos", "Cuentan los pedidos desde $20.00", "Tu primer pedido vale 2 sellos"]) afirmar(t.includes(y), "falta «" + y + "»: " + t);
      igual(await hoja(p).locator(".eu-sel-borrar").count(), 0, "sin tarjeta no hay nada que borrar");
      await p.keyboard.press("Escape"); await cerrada(p);
      await abrirPedido(p, "bodegon");
      afirmar(/Te faltan \$[\d.]+ para ganar tu sello/.test(await p.locator(".eu-sel-caja").innerText()), "por debajo del mínimo dice cuánto falta");
      igual([await p.locator(".eu-sel-toast").count(), await p.locator(".eu-sel-tel:visible").count()], [0, 0], "todavía no gana: ni aviso ni pide el número");
      await p.evaluate(async () => { const b = () => [...document.querySelectorAll("#hoja [data-mas], #hoja .mas, #hoja button")].find((y) => y.offsetParent && (y.textContent.trim() === "+" || /sumar|más|agregar/i.test(y.getAttribute("aria-label") || ""))); for (let i = 0; i < 40 && b() && !document.querySelector(".eu-sel-toast"); i++) { b().click(); await new Promise((r) => setTimeout(r, 90)); } });
      afirmar(/¡Gana 2 sellos con este pedido! Te los guardamos/.test(await p.locator(".eu-sel-toast").innerText()), "el aviso al llegar al mínimo");
      afirmar(/¡Este pedido vale 2 sellos!/.test(await p.locator(".eu-sel-caja").innerText()), "la casilla");
      await llenar(p, "0414 555 1122"); await enviar(p);
      afirmar(x.de("eu_registrar_pedido")[0].p_sellos, "el pedido lleva su sello");
      await p.waitForTimeout(1300); igual(await hoja(p).locator(".espera").count(), 2, "2 por confirmar");
      sinErrores(x.errs, "bodegon"); await x.ctx.close();
    },
  },
  {
    nombre: "Sellos: el sello nuevo se celebra una vez, el premio se pide por WhatsApp o en el pedido, el enlace del dueño abre la tarjeta y se puede borrar",
    async fn(base) {
      let x = await pagina(base, "burgers", { sellos: Object.assign({}, REGLAS, { tarjeta: tarjeta(5) }), memoria: { llave: "a".repeat(32), tel: "0414-5551122", si: true, total: 4, ganados: 0 } }), { p } = x;
      igual(x.de("eu_sellos_pagina")[0], { p_sitio: "s-1", p_llave: "a".repeat(32) }, "pregunta con su llave");
      await p.waitForTimeout(600);
      afirmar(/¡Ganaste un sello!/.test(await hoja(p).innerText()) && /Te faltan 5 sellos/.test(await hoja(p).innerText()), "celebra el sello nuevo");
      igual([await hoja(p).locator(".puesto").count(), await hoja(p).locator(".nuevo").count()], [5, 1], "el quinto cae");
      await x.ir(); await p.waitForTimeout(700); igual(await hoja(p).count(), 0, "la segunda visita ya no lo celebra");
      // Llega el premio mientras tiene la página abierta en otra cosa
      x.sellos = Object.assign({}, REGLAS, { tarjeta: tarjeta(0, { total: 10, ganados: 1, premios: [REGLAS.premio] }) });
      await x.ir(); await p.waitForTimeout(700);
      afirmar(/¡Llenaste tu tarjeta!/.test(await hoja(p).innerText()), "celebra el premio");
      igual([await hoja(p).locator(".puesto").count(), /Ya tienes una tarjeta nueva/.test(await hoja(p).innerText())], [10, true], "con la tarjeta llena, y cuenta que ya empezó otra");
      await hoja(p).locator(".eu-sel-boton.wa").click();
      const m = await p.evaluate(() => window.__wa.pop());
      afirmar(m.includes("/584141234567?") && m.includes("Llené mi tarjeta de sellos y gané: *Una hamburguesa clásica gratis*") && m.includes("0414-5551122"), "el mensaje del premio: " + m);
      await p.keyboard.press("Escape");
      afirmar(/¡Tienes un premio!/.test(await p.locator(".eu-sel-tira.premio").innerText()), "la tira lo recuerda");
      await abrirPedido(p, "burgers");
      igual(await p.locator(".eu-sel-tel").inputValue(), "0414-5551122", "recuerda el número");
      await p.locator(".eu-sel-si", { hasText: "Quiero mi premio" }).click(); await llenar(p, "0414-5551122");
      const pedido = await enviar(p);
      afirmar(/🎁 \*Quiero mi premio:\* Una hamburguesa clásica gratis/.test(pedido), "el pedido dice que quiere su premio: " + pedido.slice(0, 400));
      sinErrores(x.errs, "burgers"); await x.ctx.close();

      // Otro teléfono, con el enlace que le mandó el dueño
      x = await pagina(base, "sushi", { sellos: Object.assign({}, REGLAS, { tarjeta: tarjeta(3) }), busqueda: "&sello=" + "ab".repeat(10) }); p = x.p;
      const q = x.de("eu_sellos_pagina")[0];
      afirmar(q.p_codigo === "ab".repeat(10) && /^[0-9a-f]{32}$/.test(q.p_llave), "manda el código y su llave: " + JSON.stringify(q));
      afirmar(!p.url().includes("sello="), "el código no se queda en la dirección"); await p.waitForTimeout(600);
      igual(await hoja(p).count(), 1, "abre su tarjeta"); await p.keyboard.press("Escape");
      await p.locator(".eu-sel-tira button").click();
      const borrar = hoja(p).locator(".eu-sel-borrar"); await borrar.click(); igual(x.de("eu_sellos_borrar").length, 0, "pide confirmar");
      afirmar(/¿Seguro\?/.test(await borrar.innerText()), "con aviso"); await borrar.click(); await p.waitForTimeout(400);
      igual(x.de("eu_sellos_borrar"), [{ p_sitio: "s-1", p_llave: q.p_llave }], "la borra");
      afirmar(/Junta 10 sellos/.test(await p.locator(".eu-sel-tira").innerText()), "y vuelve a empezar"); igual(await p.evaluate(() => localStorage.getItem("eu:sellos:prueba")), "{}", "sin rastro en el teléfono");
      sinErrores(x.errs, "sushi"); await x.ctx.close();
    },
  },
  {
    nombre: "Sellos con los vendedores prendidos: usa el mismo WhatsApp, con su permiso aparte",
    async fn(base) {
      await Promise.all(["neon", "boutique", "tecnologia"].map(async (t) => {
        const x = await pagina(base, t, { vendedores: { activo: true, vendedor: { v: "ana", nombre: "Ana" } } }), { p } = x;
        await abrirPedido(p, t);
        igual([await p.locator("#ven-tel:visible").count(), await p.locator(".eu-sel-tel:visible").count()], [1, 0], t + ": un solo campo de WhatsApp");
        await llenar(p, "si"); const m = await enviar(p), d = x.de("eu_registrar_pedido")[0];
        igual([d.p_sellos.tel, d.p_vendedor], ["584145551122", "ana"], t + ": el sello y el vendedor");
        afirmar(/Tarjeta de sellos/.test(m) && /Vendedor:\*? Ana/.test(m), t + ": el mensaje lleva los dos: " + m.slice(0, 500));
        sinErrores(x.errs, t); await x.ctx.close();
      }));
    },
  },
  {
    nombre: "Sellos a 360 px en los 4 idiomas: la página sin cortes ni español suelto",
    async fn(base) {
      const ES = /\b(sellos?|Llevas|pedido|cita|Premio:|Tu WhatsApp|Privacidad|Seguir comprando|Borrar|Cerrar|hamburguesa te)\b/i;
      await Promise.all(["es", "en", "pt", "it"].map(async (cod) => {
        for (const t of ["burgers", "salon"]) {
          const x = await pagina(base, t, { busqueda: "&lang=" + cod, extra: { viewport: { width: 360, height: 740 } }, memoria: { total: 7, ganados: 0 }, sellos: Object.assign({}, REGLAS, { premio: "Combo Família XXL", minimo: 1, doble: true, tarjeta: tarjeta(8, { total: 28, ganados: 2, pendientes: 1, premios: ["Combo Família XXL", "Combo Família XXL"] }) }) }), { p } = x;
          const mirar = async (que, sel) => {
            const r = await bordes(p); igual([r.cortados, r.deLado, r.ancho <= r.pantalla], [[], [], true], que + " de " + t + " en " + cod);
            const s = await p.locator(sel).first().innerText(); afirmar(!/\{\w+\}/.test(s), "una llave sin poner: " + s);
            if (cod === "en") afirmar(!ES.test(s), "español suelto: " + s);
          };
          await p.waitForTimeout(500); await mirar("el premio", ".eu-sel-hoja"); await p.keyboard.press("Escape"); await mirar("la tira", ".eu-sel-tira");
          x.sellos = Object.assign({}, x.sellos, { tarjeta: tarjeta(8, { total: 28, ganados: 2, pendientes: 1 }) }); await x.ir("&lang=" + cod);
          await p.locator(".eu-sel-tira button").click(); await mirar("la tarjeta", ".eu-sel-hoja"); await p.keyboard.press("Escape");
          await abrirPedido(p, t); await mirar("la casilla", ".eu-sel-caja:visible");
          sinErrores(x.errs, t + " en " + cod); await x.ctx.close();
        }
      }));
    },
  },
  {
    nombre: "Panel → Sellos: apagada de entrada, se arma con vista previa, se enciende, se cambian las reglas y se apaga",
    async fn(base) {
      for (const t of ["farmacia", "consultorio"]) { const x = await panel(base, basePrueba(t)); igual(await x.p.locator(".pnl-nav-in button", { hasText: "Sellos" }).count(), 0, "en " + t + " no sale"); await x.ctx.close(); }
      const b = basePrueba("burgers"), x = await panel(base, b), { p } = x;
      await seccion(p, "Sellos"); await quieto(p);
      afirmar(/Haz que tus clientes vuelvan/.test(await p.locator(".sel").innerText()), "explica para qué sirve");
      await p.getByRole("button", { name: "Activar mi tarjeta" }).click();
      igual([await p.locator(".sel-form .error-campo").innerText(), b.llamadas.length], ["Escribe qué se gana tu cliente.", 0], "sin premio no se activa");
      await p.fill("#sel-premio", "Una clásica gratis"); afirmar(/Una clásica gratis/.test(await p.locator(".sel-muestra").innerText()), "la vista previa cambia al escribir");
      await p.getByRole("button", { name: "Un sello menos" }).click(); await p.getByRole("button", { name: "Un sello menos" }).click();
      igual(await p.locator(".sel-muestra .eu-sel-hueco").count(), 8, "8 sellos en la vista previa");
      await p.locator(".sel-emojis button", { hasText: "🍕" }).click(); await p.fill("#sel-minimo", "5,50"); await p.locator("#sel-doble").click();
      await p.getByRole("button", { name: "Activar mi tarjeta" }).click(); await quieto(p);
      igual(b.llamadas, [["eu_sellos_guardar", { p_sitio: "s1", p_activo: true, p_meta: 8, p_premio: "Una clásica gratis", p_emoji: "🍕", p_minimo: 5.5, p_doble: true }]], "lo que se guarda");
      const t = await p.locator(".sel").innerText();
      for (const y of ["Todavía nadie tiene sellos", "Cuéntales a tus clientes", "Con 8 sellos ganas: Una clásica gratis", "Cada pedido desde $5.50", "Tu primer pedido vale 2 sellos"]) afirmar(t.includes(y), "falta «" + y + "»: " + t);
      await p.locator("summary", { hasText: "Cambiar el premio y las reglas" }).click();
      igual([await p.inputValue("#sel-premio"), await p.inputValue("#sel-minimo"), await p.locator("#sel-doble").isChecked()], ["Una clásica gratis", "5,5", true], "trae lo guardado");
      await p.fill("#sel-minimo", ""); await p.getByRole("button", { name: "Guardar cambios" }).click(); await quieto(p);
      igual(b.reglas.minimo, 0, "sin mínimo");
      await p.locator("summary", { hasText: "Cambiar el premio y las reglas" }).click(); await p.getByRole("button", { name: "Apagar la tarjeta" }).click(); await p.getByRole("button", { name: "Sí, apagar" }).click(); await quieto(p);
      igual([b.reglas.activo, b.reglas.premio], [false, "Una clásica gratis"], "apagada, con sus reglas guardadas");
      igual(await p.locator("#sel-premio").inputValue(), "Una clásica gratis", "lista para volver a encenderla");
      sinErrores(x.errs, "el panel"); await x.ctx.close();
    },
  },
  {
    nombre: "Panel → Sellos: dar, deshacer, premio ganado y entregado, sello a mano, buscar, casi ganan, borrar y el recordatorio de Hoy",
    async fn(base) {
      const T = (id, tel, nombre, sellos, mas) => Object.assign({ id, telefono: tel, nombre, sellos, meta: 10, codigo: "cd".repeat(10), ultimo: new Date().toISOString(), premios: 0, entregados: 0 }, mas);
      const b = basePrueba("burgers", { reglas: true, pendientes: [pendiente(1, "584145551122", "Carla Pérez", { lleva: 9, meta: 10 }), pendiente(2, "584241112233", null)], tarjetas: [T("a", "584145551122", "Carla Pérez", 9), T("c", "584161234567", "Luis Gómez", 2)] });
      const x = await panel(base, b), { p } = x, ultima = () => b.llamadas[b.llamadas.length - 1];
      const aviso = p.locator(".resumen-hoy", { hasText: "Tarjeta de sellos" });
      afirmar(/2 sellos por confirmar/.test(await aviso.innerText()), "Hoy lo recuerda"); await aviso.getByRole("button", { name: "Dar sellos" }).click(); await quieto(p);
      const pend = p.locator("#sel-pendientes");
      afirmar(/Carla Pérez/.test(await pend.innerText()) && /Lleva 9 de 10/.test(await pend.innerText()) && /0424-1112233/.test(await pend.innerText()) && /Su primer sello/.test(await pend.innerText()), "los pendientes: " + (await pend.innerText()));
      await pend.locator("#sel-p-2").getByRole("button", { name: "Dar sello", exact: true }).click(); await quieto(p);
      igual(ultima(), ["eu_sello_confirmar", { p_id: 2, p_dar: true }], "dar");
      afirmar(/0424-1112233 ya tiene 1 de 10 sellos/.test(await pend.innerText()), "queda dicho");
      let wa = decodeURIComponent(await pend.locator('.sel-hecho a[href*="wa.me"]').getAttribute("href"));
      afirmar(wa.startsWith("https://wa.me/584241112233?") && wa.includes("Ya tienes *1 de 10* sellos") && wa.includes("Te faltan 9") && wa.includes("sello=" + "ab".repeat(10)), "el aviso al cliente: " + wa);
      await pend.locator(".sel-hecho").getByRole("button", { name: "Deshacer" }).click(); await quieto(p);
      igual([ultima(), await pend.locator("#sel-p-2").count()], [["eu_sello_confirmar", { p_id: 2, p_dar: false }], 1], "deshacer");
      await pend.locator("#sel-p-2").getByRole("button", { name: "No dar sello" }).click(); await quieto(p);
      igual(ultima(), ["eu_sello_confirmar", { p_id: 2, p_dar: false, p_descartar: true }], "no dar");
      await pend.locator("#sel-p-1").getByRole("button", { name: "Dar sello", exact: true }).click(); await quieto(p);
      afirmar(/¡Carla Pérez llenó su tarjeta!/.test(await pend.innerText()) && /Ganó: Una hamburguesa/.test(await pend.innerText()), "ganó");
      const prem = p.locator("#sel-premios"); afirmar(/1 premio por entregar/.test(await prem.innerText()), "el premio por entregar");
      await prem.getByRole("button", { name: "Ya lo entregué" }).click(); await quieto(p);
      igual(ultima(), ["eu_sellos_premio", { p_id: 70, p_entregado: true }], "entregado"); afirmar(/Le entregaste su premio a Carla Pérez/.test(await prem.innerText()), "queda dicho");
      await prem.getByRole("button", { name: "Deshacer" }).click(); await quieto(p); igual(ultima()[1], { p_id: 70, p_entregado: false }, "y se deshace");
      // A mano
      await p.locator("summary", { hasText: "Dar un sello a mano" }).click(); const mano = p.locator(".plegable", { has: p.locator("#sel-m-tel") });
      await p.fill("#sel-m-tel", "0412 33"); await mano.getByRole("button", { name: "Dar sello" }).click();
      igual(await mano.locator(".error-campo").innerText(), "Escribe el WhatsApp completo del cliente.", "número incompleto");
      await p.fill("#sel-m-tel", "0412 333 4455"); await p.fill("#sel-m-nombre", "José"); await p.selectOption("#sel-m-n", "3"); await mano.getByRole("button", { name: "Dar sello" }).click(); await quieto(p);
      igual(ultima(), ["eu_sello_mano", { p_sitio: "s1", p_telefono: "584123334455", p_nombre: "José", p_cantidad: 3 }], "a mano");
      // Clientes: casi ganan, buscar y borrar
      for (let i = 0; i < 6; i++) b.tarjetas.push(T("z" + i, "58416000000" + i, "Cliente " + i, i === 0 ? 8 : 1));
      await seccion(p, "Hoy"); await seccion(p, "Sellos"); await quieto(p);
      const cli = p.locator(".hoja", { has: p.locator("#sel-buscar") });
      await cli.locator(".chip-filtro", { hasText: "Casi ganan (1)" }).click(); igual(await cli.locator(".rep-pedido").count(), 1, "casi ganan");
      await cli.locator(".chip-filtro", { hasText: "Todos" }).click();
      await p.locator("#sel-buscar").pressSequentially("luis"); await p.waitForTimeout(700);
      igual([await cli.locator(".rep-pedido").count(), await p.evaluate(() => document.activeElement.id)], [1, "sel-buscar"], "busca sin perder el cursor");
      await cli.getByRole("button", { name: "Borrar" }).click(); await p.getByRole("button", { name: "Sí, borrar" }).click(); await quieto(p);
      igual(ultima(), ["eu_sellos_tarjeta_borrar", { p_id: "c" }], "borrar"); afirmar(/No encontramos a nadie/.test(await cli.innerText()), "ya no está");
      sinErrores(x.errs, "el panel"); await x.ctx.close();
    },
  },
  {
    nombre: "Panel → Sellos con el plan Básico explica que viene con Pro; si la base falla, deja intentar de nuevo; y en Ventas se ve qué pedido trae sello",
    async fn(base) {
      let x = await panel(base, basePrueba("burgers", { permitido: false, tarjetas: [{}] }));
      await seccion(x.p, "Sellos"); await quieto(x.p);
      igual([await x.p.locator("#sel-premio").count(), await x.p.locator(".eu-sel-carton").count()], [0, 1], "enseña la tarjeta, sin formulario");
      await x.p.getByRole("button", { name: "Ver el plan Pro" }).click(); await quieto(x.p);
      igual(await x.p.locator(".pnl-titulo h1").innerText(), "Mi suscripción", "lleva a la suscripción"); sinErrores(x.errs, "Básico"); await x.ctx.close();

      let falla = true; const b = basePrueba("burgers", { reglas: true, pendientes: [pendiente(1, "584145551122", "Carla Pérez")] }), y = b.manejar;
      const pedido = (id) => ({ id, creado: new Date().toISOString(), total: 12.5, tipo: "Delivery", pago: "Efectivo", estado: "nuevo", tasa: null, items: [{ nombre: "Clásica doble", cantidad: 2, precio: 6.25 }] });
      b.manejar = (q) => {
        if (falla && q.url.includes("eu_sellos_panel")) return { status: 500, body: { message: "x" } };
        if (q.url.includes("/rpc/eu_reporte")) return { body: { total: 25, pedidos: 2, bs: 0, con_tasa: 0, cancelados: 0, pendientes: 2, entregados: 0, serie: [], pagos: [], tipos: [], top: [], visitas: 5, hay_pedidos: true } };
        if (/eu_pedidos\?/.test(q.url)) return { body: [pedido(101), pedido(102)] };
        return y(q);
      };
      x = await panel(base, b); const { p } = x;
      await seccion(p, "Sellos"); await quieto(p); falla = false; await p.getByRole("button", { name: "Intentar de nuevo" }).click(); await quieto(p);
      igual(await p.locator("#sel-pendientes").count(), 1, "carga al intentar de nuevo");
      await seccion(p, "Ventas"); await quieto(p);
      igual([await p.locator(".rep-pedido").count(), await p.locator(".rep-pedido", { hasText: "Trae un sello" }).count()], [2, 1], "el pedido que trae sello");
      await p.locator(".rep-pedido", { hasText: "Trae un sello" }).getByRole("button", { name: "Entregado" }).click(); await quieto(p);
      igual(b.llamadas.pop(), ["eu_pedido_estado", { p_id: 101, p_estado: "listo" }], "entregado");
      afirmar(/Carla Pérez ya tiene su sello/.test(await p.locator("body").innerText()), "avisa que el sello se puso solo");
      sinErrores(x.errs, "Ventas"); await x.ctx.close();
    },
  },
  {
    nombre: "Panel → Sellos en un salón: habla de citas, y «Ya vino» en la Agenda avisa que el sello se puso solo",
    async fn(base) {
      const ini = new Date(Date.now() + 3600000), cita = { id: "c-1", sitio_id: "s1", inicio: ini.toISOString(), fin: new Date(ini.getTime() + 1800000).toISOString(), recurso: "", recurso_nombre: "", servicio: "Corte", cliente: "Carla Pérez", telefono: "04145551122", nota: "", datos: {}, estado: "confirmada", origen: "pagina" };
      const otra = Object.assign({}, cita, { id: "c-2", cliente: "Luis Gómez" }), cambios = [];
      const b = basePrueba("salon", { reglas: true, pendientes: [pendiente(1, "584145551122", "Carla Pérez", { cita: "c-1", pedido: null, inicio: cita.inicio, tipo: null, items: null, total: null })], base: (q) => {
        if (!q.url.includes("eu_citas")) return basePanel(q, "salon", { plan: "premium" });
        if (q.metodo === "PATCH") { cambios.push([/id=eq\.([\w-]+)/.exec(q.url)[1], q.cuerpo.estado]); if (q.url.includes("c-1")) b.pendientes = []; }
        return { body: q.metodo === "GET" && !q.url.includes("fin=lt") ? [cita, otra] : [] };
      } });
      const x = await panel(base, b), { p } = x;
      await seccion(p, "Sellos"); await quieto(p);
      const s = await p.locator(".sel").innerText();
      afirmar(/Carla Pérez/.test(s) && /Ya vino/.test(s) && !/undefined|null|NaN/.test(s), "la cita por confirmar: " + s);
      afirmar(!/en Ventas/.test(s), "no habla de pedidos ni de Ventas");
      await seccion(p, "Agenda"); await p.waitForTimeout(700);
      for (const [quien, sello] of [["Luis Gómez", false], ["Carla Pérez", true]]) {
        const c = p.locator(".cita-fila", { hasText: quien }).last();
        const boton = c.getByRole("button", { name: /Ya vino/ }); if (!(await boton.count())) await c.click();
        await p.locator(".cita-fila", { hasText: quien }).last().getByRole("button", { name: /Ya vino/ }).click(); await p.waitForTimeout(250);
        igual(/ya tiene su sello/.test(await p.locator("body").innerText()), sello, quien + (sello ? ": avisa del sello" : ": no traía sello"));
      }
      igual(cambios, [["c-2", "atendida"], ["c-1", "atendida"]], "las dos quedan atendidas");
      sinErrores(x.errs, "la Agenda"); await x.ctx.close();
    },
  },
  {
    nombre: "Panel → Sellos a 360 px en los 4 idiomas: sin cortes ni español suelto",
    async fn(base) {
      const ES = /\b(sellos?|Dar|premios? por|Tus clientes|Casi ganan|tarjeta|Cuéntales|Cambiar|Cómo se usa|Ya lo entregué|Deshacer|Ver los)\b/i;
      await Promise.all(["es", "en", "pt", "it"].map(async (cod) => {
        for (const [t, activa] of [["burgers", true], ["salon", true], ["burgers", false]]) {
          const b = basePrueba(t, { reglas: activa ? { activo: true, meta: 20, premio: "Combo Família XXL", emoji: "🍔", minimo: 1250.5, doble: true } : null, premios: [{ id: 70, premio: "Combo Família XXL", ganado: new Date().toISOString(), telefono: "584145551122", nombre: "Maximiliana Rodríguez Hernández", codigo: "x" }],
            pendientes: [pendiente(1, "584145551122", "Maximiliana Rodríguez Hernández", { lleva: 19, meta: 20, total: 12500.5 }), pendiente(2, "584241112233", null, { cita: "c-1", pedido: null, inicio: new Date().toISOString() })],
            tarjetas: Array.from({ length: 7 }, (_, i) => ({ id: "t" + i, telefono: "58414555112" + i, nombre: "Maximiliana Rodríguez Hernández", sellos: 19 - i, meta: 20, codigo: "x", ultimo: new Date().toISOString(), premios: i, entregados: 0 })) });
          const x = await panel(base, b, { extra: { viewport: { width: 360, height: 740 } }, busqueda: "?lang=" + cod }), { p } = x;
          await p.locator(".pnl-nav-in button").filter({ hasText: /^(Sellos|Stamps|Selos|Timbri)$/ }).click(); await p.waitForTimeout(600);
          await p.locator(".sel details").evaluateAll((l) => l.forEach((e) => { e.open = true; }));
          if (activa) { await p.locator("#sel-p-1 .btn-verde").click(); await quieto(p); }
          const r = await bordes(p); igual([r.cortados, r.deLado, r.ancho <= r.pantalla], [[], [], true], "el panel de " + t + " en " + cod);
          const s = await p.locator(".sel").evaluate((e) => { const c = e.cloneNode(true); c.querySelectorAll(".sel-mensaje").forEach((y) => y.remove()); return c.textContent; });
          afirmar(!/\{\w+\}/.test(s), "una llave sin poner: " + s); if (cod === "en") afirmar(!ES.test(s), "español suelto: «" + (ES.exec(s) || [])[0] + "» en " + s);
          sinErrores(x.errs, "el panel en " + cod); await x.ctx.close();
        }
      }));
    },
  },
];
