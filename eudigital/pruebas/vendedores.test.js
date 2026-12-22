/* Vendedores (core/vendedores.js, panel/vendedores.js y /vendedores/): apagado no cambia nada; activado, el
   enlace ?v= deja el pedido a nombre del vendedor y pide el WhatsApp del cliente; el dueño agrega, cobra y quita;
   y el vendedor solo mira. Las reglas de la base (quién se queda con el cliente, topes, códigos) están en
   sql/2026-12-22b_vendedores.sql. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, seccion, afirmar, igual, sinErrores, bordes } = require("./lib/comun");

const PLANTILLAS = ["neon", "tecnologia", "boutique"];

// Una página real de la plantilla. respuesta: lo que contesta eu_vendedor_pagina
async function pagina(base, plantilla, busqueda, respuesta, op) {
  const ctx = await contexto({ extra: Object.assign({ viewport: { width: 390, height: 844 } }, op && op.extra) });
  const pedidos = [], preguntas = [];
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_vendedor_pagina")) { preguntas.push(cuerpo); return typeof respuesta === "function" ? respuesta(cuerpo) : { body: respuesta }; }
    if (url.includes("/rpc/eu_registrar_pedido")) { pedidos.push(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba", plantilla, contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: "2026-12-22", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  p.setDefaultTimeout(8000);
  await p.addInitScript(() => {
    window.__wa = [];
    window.open = (u) => { window.__wa.push(decodeURIComponent(u)); return { closed: false, focus() {}, location: {} }; };
    // Los que son enlaces: cuentan solo si la plantilla no los frenó (faltaba un dato)
    window.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest('a[href*="wa.me"], a[href*="whatsapp"]'); if (a && !e.defaultPrevented) { window.__wa.push(decodeURIComponent(a.href)); e.preventDefault(); } });
  });
  await p.goto(base + "/t/" + plantilla + "/?n=prueba" + busqueda, { waitUntil: "networkidle" });
  await p.waitForTimeout(plantilla === "boutique" ? 1500 : 500);
  return { ctx, p, errs, pedidos, preguntas };
}
async function llenar(p, plantilla) {
  if (plantilla === "boutique") {
    await p.evaluate(() => { location.hash = EU.sitio.c.catalogo.productos[1].id; }); await p.waitForTimeout(800);
    await p.locator("#ficha-tallas .talla:not([disabled])").first().click(); await p.locator("#agregar").click(); await p.waitForTimeout(500);
    if (await p.locator("#carrito").isHidden()) await p.locator("#ficha-carrito").click();
  } else {
    await p.locator(plantilla === "neon" ? "#lista [data-mas]" : "#secciones [data-mas]").first().evaluate((b) => b.click());
    await p.waitForTimeout(200); await p.locator("#ver-pedido").click();
  }
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const s = (id, v) => { const e = document.querySelector(id); if (e) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); } };
    s("#cliente", "Carla"); s("#f-nombre", "Carla"); s("#direccion", "Calle 1"); s("#f-direccion", "Calle 1");
    // Una opción de cada grupo a la vista (la forma de pago, por ejemplo)
    const g = new Set();
    document.querySelectorAll('input[type="radio"]').forEach((r) => { if (!r.name || r.disabled || g.has(r.name) || !r.offsetParent) return; g.add(r.name); if (![...document.getElementsByName(r.name)].some((x) => x.checked)) r.click(); });
  });
}
const enviar = async (p) => { await p.evaluate(() => document.querySelector("#enviar").click()); await p.waitForTimeout(600); };
const mensajes = (p) => p.evaluate(() => window.__wa);

/* La base del panel, con memoria: lo que hace cada función sobre los vendedores y las ventas de prueba */
function baseVendedores(plantilla, op) {
  const b = Object.assign({ permitido: true, activo: false, vendedores: [], ventas: [], llamadas: [] }, op);
  b.manejar = (q) => {
    const m = /\/rpc\/(eu_vend\w+|eu_venta_\w+|eu_pedido_estado)/.exec(q.url), c = q.cuerpo || {};
    if (!m) return basePanel(q, plantilla, { plan: b.permitido ? "premium" : "basico" });
    if (m[1] !== "eu_vendedores_panel") b.llamadas.push([m[1], c]);
    const v = b.vendedores.find((x) => x.id === (c.p_id || c.p_vendedor)), x = b.ventas.find((y) => y.id === (c.p_pedido || c.p_id));
    switch (m[1]) {
      case "eu_vendedores_panel": {
        const de = (id, f) => b.ventas.filter((y) => y.vendedor_id === id && f(y)), s = (l, f) => l.reduce((t, y) => t + f(y), 0);
        return { body: { permitido: b.permitido, activo: b.activo && b.permitido, mes: c.p_mes || new Date().toISOString().slice(0, 7), maximo: 10, ventas: b.ventas,
          vendedores: b.vendedores.map((y) => { const co = de(y.id, (z) => z.cobrado), pe = de(y.id, (z) => !z.cobrado);
            return Object.assign({ clientes: 1, cobradas: co.length, vendido: s(co, (z) => z.base), ganado: s(co, (z) => (z.base * z.comision) / 100), pendientes: pe.length, por_cobrar: s(pe, (z) => z.base) }, y); }) } };
      }
      case "eu_vendedores_activar": b.activo = c.p_activo; return { status: 204, body: "" };
      case "eu_vendedor_guardar": {
        if (c.p_id) { Object.assign(v, { nombre: c.p_nombre, comision: c.p_comision }); return { body: JSON.stringify(c.p_id) }; }
        if (b.vendedores.length >= 10) return { status: 400, body: { message: "Ya tienes 10 vendedores, que es el máximo" } };
        const n = b.vendedores.length + 1;
        b.vendedores.push({ id: "v" + n, nombre: c.p_nombre, etiqueta: "v" + n, codigo: "K7QM3XH" + (n % 10), comision: c.p_comision, activo: true });
        return { body: JSON.stringify("v" + n) };
      }
      case "eu_vendedor_quitar": b.vendedores = b.vendedores.filter((y) => y !== v); return { status: 204, body: "" };
      case "eu_vendedor_codigo_nuevo": v.codigo = "NUEV2345"; return { body: JSON.stringify("NUEV2345") };
      case "eu_venta_cobrada": x.cobrado = c.p_cobrada ? new Date().toISOString() : null; return { status: 204, body: "" };
      case "eu_venta_vendedor": x.vendedor_id = c.p_vendedor; return { status: 204, body: "" };
      case "eu_venta_anotar": b.ventas.unshift({ id: 90, creado: new Date().toISOString(), cobrado: new Date().toISOString(), total: c.p_monto, base: c.p_monto, comision: v.comision, tipo: "Anotada a mano", vendedor_id: v.id, items: [{ nombre: c.p_nota, cantidad: 1 }] }); return { body: 90 };
      case "eu_pedido_estado": b.ventas = b.ventas.filter((y) => y !== x); return { status: 204, body: "" };
      default: return { body: null };
    }
  };
  return b;
}
const venta = (id, vendedor, base, mas) => Object.assign({ id, creado: new Date().toISOString(), cobrado: null, total: base + 3, base, comision: 10, canal: "ig", tipo: "Delivery", vendedor_id: vendedor, items: [{ nombre: "Gorra negra", cantidad: 2 }] }, mas);
const ANA = { id: "v1", nombre: "Ana Pérez", etiqueta: "ana", codigo: "K7QM3XHP", comision: 10, activo: true };
const LUIS = { id: "v2", nombre: "Luis Alberto Rodríguez González", etiqueta: "luis", codigo: "ABCD2345", comision: 7.5, activo: true };

async function panel(base, b, op) {
  const ctx = await contexto({ extra: Object.assign({ viewport: { width: 390, height: 844 } }, op && op.extra) });
  await supabase(ctx, b.manejar);
  const p = await ctx.newPage(), errs = errores(p);
  p.setDefaultTimeout(8000);
  await sesionPanel(p);
  await p.goto(base + "/panel/" + ((op && op.busqueda) || ""), { waitUntil: "networkidle" });
  return { ctx, p, errs };
}
const quieto = (p) => p.waitForTimeout(450);

module.exports = [
  ...PLANTILLAS.map((plantilla) => ({
    nombre: "Vendedores en «" + plantilla + "»: el pedido sale a nombre de quien trajo al cliente y pide su WhatsApp",
    async fn(base) {
      const x = await pagina(base, plantilla, "&v=ana-ig", { activo: true, vendedor: { v: "ana", nombre: "Ana Pérez" } });
      igual(x.preguntas[0], { p_sitio: "s-1", p_guardado: null, p_enlace: "ana-ig" }, "lo que se le pregunta a la base");
      await llenar(x.p, plantilla);
      afirmar(await x.p.locator("#ven-tel").isVisible(), "falta el campo del WhatsApp");
      await enviar(x.p);
      igual(x.pedidos.length, 0, "sin el WhatsApp no se manda");
      igual((await mensajes(x.p)).length, 0, "sin el WhatsApp no se abre el chat");
      await x.p.fill("#ven-tel", "0414-555 1122");
      await enviar(x.p);
      igual(x.pedidos.length, 1, "pedidos anotados");
      igual([x.pedidos[0].p_vendedor, x.pedidos[0].p_cliente], ["ana-ig", "0414-555 1122"], "vendedor y teléfono del pedido");
      const m = (await mensajes(x.p)).pop() || "";
      afirmar(/Vendedor:\*? Ana Pérez \(Instagram\)/.test(m) && /WhatsApp:\*? 0414-555 1122/.test(m), "el mensaje no dice el vendedor o el teléfono: " + m.slice(0, 400));
      // Vuelve otro día por el enlace normal: el teléfono recuerda quién lo trajo y su número
      await x.p.goto(base + "/t/" + plantilla + "/?n=prueba", { waitUntil: "networkidle" }); await x.p.waitForTimeout(500);
      igual([x.preguntas[1].p_guardado, x.preguntas[1].p_enlace], ["ana-ig", null], "la segunda visita manda el que recuerda");
      igual(await x.p.locator("#ven-tel").inputValue(), "0414-555 1122", "recuerda el WhatsApp");
      igual((await bordes(x.p)).cortados, [], "nada cortado");
      sinErrores(x.errs, plantilla); await x.ctx.close();
    },
  })),
  {
    nombre: "Vendedores apagado, en una demostración o sin respuesta de la base: la página y el pedido quedan como siempre",
    async fn(base) {
      await Promise.all([["neon", { body: { activo: false } }], ["tecnologia", { status: 500, body: { message: "x" } }], ["boutique", { body: [] }]].map(async ([plantilla, r]) => {
        const x = await pagina(base, plantilla, "&v=ana-ig", () => r);
        await llenar(x.p, plantilla);
        igual(await x.p.locator("#ven-tel").count(), 0, plantilla + ": no debía salir el campo");
        await enviar(x.p);
        igual(x.pedidos.length, 1, plantilla + ": el pedido se manda");
        afirmar(!("p_cliente" in x.pedidos[0]), plantilla + ": no se manda el teléfono");
        afirmar(!/Vendedor:/.test((await mensajes(x.p)).pop() || "Vendedor:"), plantilla + ": el mensaje no nombra a nadie");
        sinErrores(x.errs, plantilla); await x.ctx.close();
      }));
      const d = await pagina(base, "neon", "", { activo: true, vendedor: null });
      await d.p.goto(base + "/t/neon/?v=ana", { waitUntil: "networkidle" });
      igual(d.preguntas.length, 1, "la demostración no pregunta por vendedores");
      igual(await d.p.locator("#ven-tel").count(), 0, "la demostración no pide el WhatsApp");
      await d.ctx.close();
    },
  },
  {
    nombre: "Panel → Vendedores: solo en ropa y tecnología, apagado de entrada; se activa, se agregan, se cobra y se quita",
    async fn(base) {
      let x = await panel(base, baseVendedores("sushi"));
      igual(await x.p.locator(".pnl-nav-in button", { hasText: "Vendedores" }).count(), 0, "en sushi no sale");
      await x.ctx.close();

      const b = baseVendedores("neon");
      x = await panel(base, b); const { p } = x;
      await seccion(p, "Vendedores"); await quieto(p);
      igual(await p.locator("#ven-activo").isChecked(), false, "apagado de entrada");
      igual(await p.locator(".ven-agregar").count(), 0, "apagado no deja agregar");
      await p.locator("#ven-activo").click(); await quieto(p);
      igual(b.activo, true, "quedó activado");
      await p.getByRole("button", { name: "Agregar vendedor" }).click();
      igual(await p.locator(".ven-agregar .error-campo").innerText(), "Escribe el nombre del vendedor.", "sin nombre");
      await p.fill("#ven-nombre", "Ana Pérez"); await p.fill("#ven-com", "150"); await p.getByRole("button", { name: "Agregar vendedor" }).click();
      igual(await p.locator(".ven-agregar .error-campo").innerText(), "Escribe la comisión, de 0 a 100.", "comisión imposible");
      await p.fill("#ven-com", "7,5"); await p.getByRole("button", { name: "Agregar vendedor" }).click(); await quieto(p);
      igual(b.llamadas.pop()[1], { p_sitio: "s1", p_id: null, p_nombre: "Ana Pérez", p_comision: 7.5 }, "lo que se guarda");
      afirmar(/K7QM-3XH1/.test(await p.locator(".ven-codigo").innerText()), "el código a la vista");
      const wa = decodeURIComponent(await p.locator('.ven-fila a[href*="wa.me"]').getAttribute("href"));
      afirmar(wa.includes("v=v1") && wa.includes("v=v1-ig") && wa.includes("/vendedores/") && wa.includes("K7QM-3XH1"), "el mensaje lleva enlaces, página y código: " + wa);
      // Hasta 10
      for (let i = 2; i <= 10; i++) b.vendedores.push(Object.assign({}, ANA, { id: "v" + i, nombre: "V" + i, etiqueta: "v" + i }));
      await seccion(p, "Hoy"); await seccion(p, "Vendedores"); await quieto(p);
      igual(await p.locator(".ven-agregar").count(), 0, "con 10 ya no se agrega");
      afirmar((await p.locator(".ven").innerText()).includes("Ya tienes 10 vendedores"), "avisa del máximo");
      sinErrores(x.errs, "el panel"); await x.ctx.close();
    },
  },
  {
    nombre: "Panel → Vendedores: cobrar, corregir, anotar a mano, dar a un vendedor, código nuevo, quitar y Excel",
    async fn(base) {
      const b = baseVendedores("tecnologia", { activo: true, vendedores: [ANA, LUIS].map((v) => Object.assign({}, v)), ventas: [venta(1, "v1", 50), venta(2, "v2", 20, { comision: 7.5, canal: null }), venta(3, null, 30, { base: null, comision: null, canal: null })] });
      const x = await panel(base, b), { p } = x, ultima = () => b.llamadas[b.llamadas.length - 1];
      afirmar(/2 ventas por cobrar \(\$70\.00\)/.test(await p.locator(".resumen-hoy", { hasText: "vendedores" }).innerText()), "en Hoy recuerda lo que falta por cobrar");
      await seccion(p, "Vendedores"); await quieto(p);
      await p.locator("#ven-por-cobrar").getByRole("button", { name: "Ya la cobré" }).first().click(); await quieto(p);
      igual(ultima(), ["eu_venta_cobrada", { p_pedido: 1, p_cobrada: true }], "cobrar");
      igual(await p.locator("#ven-v1 .ven-gana b").innerText(), "$5.00", "la comisión de Ana");
      // Un pedido sin vendedor pasa a Luis
      await p.locator(".chip-filtro", { hasText: "Sin vendedor" }).click();
      await p.locator('select[aria-label="Vendedor de esta venta"]').last().selectOption("v2"); await quieto(p);
      igual(ultima(), ["eu_venta_vendedor", { p_pedido: 3, p_vendedor: "v2" }], "dar la venta a Luis");
      // Deshacer lo cobrado va dentro de «Corregir»
      await p.locator(".rep-pedido", { hasText: "Cobrada" }).locator("summary").click();
      await p.getByRole("button", { name: "No está cobrada" }).click(); await quieto(p);
      igual(ultima(), ["eu_venta_cobrada", { p_pedido: 1, p_cobrada: false }], "deshacer");
      // A mano
      await p.locator("summary", { hasText: "Anotar una venta a mano" }).click();
      await p.getByRole("button", { name: "Anotar venta" }).click();
      igual(await p.locator(".plegable .error-campo").innerText(), "Escribe el monto de la venta.", "sin monto");
      await p.fill("#ven-an-monto", "45,50"); await p.fill("#ven-an-nota", "2 forros"); await p.getByRole("button", { name: "Anotar venta" }).click(); await quieto(p);
      igual(ultima(), ["eu_venta_anotar", { p_vendedor: "v1", p_monto: 45.5, p_nota: "2 forros" }], "anotar a mano");
      const [baja] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Descargar Excel" }).click()]);
      afirmar(/^vendedores-prueba-\d{4}-\d\d\.xlsx$/.test(baja.suggestedFilename()), "nombre del Excel: " + baja.suggestedFilename());
      // Código nuevo y quitar, pasando sus clientes
      await p.locator("#ven-v1").getByRole("button", { name: "Editar", exact: true }).click();
      await p.getByRole("button", { name: "Cambiar su código" }).click(); await quieto(p);
      afirmar(/NUEV-2345/.test(await p.locator("#ven-v1 .ven-codigo").innerText()), "el código nuevo a la vista");
      await p.locator("#ven-v1").getByRole("button", { name: "Editar", exact: true }).click();
      await p.getByRole("button", { name: "Quitar vendedor" }).click(); await p.selectOption("#ven-pasar", "v2"); await p.getByRole("button", { name: "Sí, quitar" }).click(); await quieto(p);
      igual(ultima(), ["eu_vendedor_quitar", { p_id: "v1", p_pasar_a: "v2" }], "quitar y pasar sus clientes");
      igual(await p.locator("#ven-v1").count(), 0, "ya no está");
      sinErrores(x.errs, "el panel"); await x.ctx.close();
    },
  },
  {
    nombre: "Panel → Vendedores con el plan Básico: explica que viene con Pro; y si la base falla, deja intentar de nuevo",
    async fn(base) {
      const b = baseVendedores("tecnologia", { permitido: false }), x = await panel(base, b);
      await seccion(x.p, "Vendedores"); await quieto(x.p);
      igual(await x.p.locator("#ven-activo").count(), 0, "sin interruptor en Básico");
      await x.p.getByRole("button", { name: "Ver el plan Pro" }).click(); await quieto(x.p);
      igual(await x.p.locator(".pnl-titulo h1").innerText(), "Mi suscripción", "lleva a la suscripción");
      sinErrores(x.errs, "el panel Básico"); await x.ctx.close();

      let falla = true; const c = baseVendedores("neon", { activo: true }), y = c.manejar;
      c.manejar = (q) => (falla && q.url.includes("eu_vendedores_panel") ? { status: 500, body: { message: "x" } } : y(q));
      const z = await panel(base, c);
      await seccion(z.p, "Vendedores"); await quieto(z.p);
      falla = false; await z.p.getByRole("button", { name: "Intentar de nuevo" }).click(); await quieto(z.p);
      igual(await z.p.locator(".ven-agregar").count(), 1, "carga al intentar de nuevo");
      sinErrores(z.errs, "el panel con falla"); await z.ctx.close();
    },
  },
  {
    nombre: "/vendedores/: entra con su código, solo mira, el teléfono lo recuerda y sale si el código cambió",
    async fn(base) {
      let vale = true; const pedidas = [];
      const d = (mes) => ({ nombre: "Ana Pérez", comision: 10, etiqueta: "ana", mes, negocio: "Moda Caracas", slug: "moda", pais: "VE", zona: "America/Caracas", activo: true,
        totales: { cobradas: 1, vendido: 38, ganado: 3.8, pendientes: 1, por_ganar: 1.8 },
        ventas: [{ fecha: new Date().toISOString(), monto: 18, comision: 1.8, cobrada: false, canal: "ig", mano: false, items: [{ nombre: "Gorra", cantidad: 1 }] }, { fecha: new Date().toISOString(), monto: 38, comision: 3.8, cobrada: true, canal: null, mano: true, items: [{ nombre: "2 franelas", cantidad: 1 }] }] });
      const ctx = await contexto({ extra: { viewport: { width: 390, height: 844 } } });
      await supabase(ctx, ({ url, cuerpo }) => { if (!url.includes("/rpc/eu_vendedor_ver")) return { body: [] }; pedidas.push(cuerpo); return { body: vale && cuerpo.p_codigo === "K7QM3XHP" ? d(cuerpo.p_mes || new Date().toISOString().slice(0, 7)) : null }; });
      const p = await ctx.newPage(), errs = errores(p); p.setDefaultTimeout(8000);
      await p.goto(base + "/vendedores/", { waitUntil: "networkidle" });
      const entrar = async (c) => { await p.fill("#codigo", ""); await p.locator("#codigo").pressSequentially(c); await p.getByRole("button", { name: "Ver mis ventas" }).click(); await quieto(p); };
      await entrar("k7q"); igual(pedidas.length, 0, "un código corto no se manda");
      await entrar("zzzz2222"); afirmar(/no sirve/.test(await p.locator(".error-campo").innerText()), "avisa que no sirve");
      await entrar("k7qm3xhp");
      const t = await p.locator("main").innerText();
      afirmar(t.includes("Ana Pérez") && t.includes("Moda Caracas") && t.includes("$3.80") && t.includes("$1.80"), "sus cuentas: " + t.slice(0, 300));
      igual(await p.locator("main input, main select, main textarea").count(), 0, "no hay nada que escribir ni cambiar");
      igual((await p.locator("main button").allInnerTexts()).map((x) => x.trim()).filter((x, i, l) => l.indexOf(x) === i), ["‹", "›", "Copiar", "Actualizar", "Salir"], "los únicos botones");
      await p.getByRole("button", { name: "Mes anterior" }).click(); await quieto(p);
      afirmar(/^\d{4}-\d\d$/.test(pedidas[pedidas.length - 1].p_mes || ""), "pide el mes anterior");
      afirmar(await p.getByRole("button", { name: "Mes siguiente" }).isEnabled(), "puede volver");
      await p.reload({ waitUntil: "networkidle" });
      afirmar(/Ana Pérez/.test(await p.locator("h1").innerText()), "recuerda el código");
      vale = false; await p.reload({ waitUntil: "networkidle" });
      afirmar(/ya no sirve/.test(await p.locator(".error-campo").innerText()), "con el código cambiado pide el nuevo");
      igual(await p.evaluate(() => localStorage.getItem("eu:vendedor-codigo")), null, "y olvida el viejo");
      sinErrores(errs, "la página del vendedor"); await ctx.close();
    },
  },
  {
    nombre: "Vendedores a 360 px en los 4 idiomas: el panel y la página del vendedor sin cortes ni español suelto",
    async fn(base) {
      const ES = /\b(Vendedores|Tus vendedores|Ya la cobré|Por cobrar|Corregir|Comisiones|Mandar datos|Enlaces|Tu comisión|Tus enlaces|Ventas cobradas|cobrada|Sin vendedor|Hola|Ver las)\b/;
      await Promise.all(["es", "en", "pt", "it"].map(async (cod) => {
        const op = { extra: { viewport: { width: 360, height: 740 } }, busqueda: "?lang=" + cod };
        const b = baseVendedores("neon", { activo: true, vendedores: [ANA, LUIS].map((v) => Object.assign({}, v)), ventas: [venta(1, "v2", 1250), venta(2, "v1", 38, { cobrado: new Date().toISOString() }), venta(3, null, 30, { base: null, comision: null, canal: null })] });
        const x = await panel(base, b, op), { p } = x;
        await p.locator(".pnl-nav-in button").nth(3).click(); await p.waitForTimeout(700);
        const mirar = async (que) => { const r = await bordes(p); igual([r.cortados, r.deLado, r.ancho <= r.pantalla], [[], [], true], que + " en " + cod); };
        await p.locator(".ven details").evaluateAll((l) => l.forEach((e) => { e.open = true; })); await mirar("la sección");
        const suelto = (t) => (cod === "es" || cod === "pt" ? null : (ES.exec(t) || [])[0]);
        const t = await p.locator(".ven").innerText();
        afirmar(!suelto(t), "español suelto en " + cod + ": " + suelto(t)); afirmar(!/\{\w\}/.test(t), "quedó una llave sin poner: " + t);
        await p.locator("#ven-v2 .acciones button").first().click(); await quieto(p); await mirar("los enlaces"); await p.keyboard.press("Escape");
        await p.locator("#ven-v2 .acciones button").nth(1).click(); await quieto(p); await mirar("editar");
        sinErrores(x.errs, "el panel en " + cod); await x.ctx.close();

        const ctx = await contexto(op);
        await supabase(ctx, ({ url }) => (url.includes("eu_vendedor_ver") ? { body: { nombre: LUIS.nombre, comision: 7.5, etiqueta: "luis", mes: "2026-12", negocio: "Moda y Calzado Caracas", slug: "moda", pais: "VE", zona: "America/Caracas", activo: false, totales: { cobradas: 12, vendido: 11250.5, ganado: 843.79, pendientes: 3, por_ganar: 93.75 }, ventas: [{ fecha: "2026-12-20T15:00:00Z", monto: 1250, comision: 93.75, cobrada: false, canal: "ig", items: [{ nombre: "Chaqueta varsity negra con mangas blancas", cantidad: 12 }] }] } } : { body: [] }));
        const q = await ctx.newPage(), errs = errores(q);
        await q.goto(base + "/vendedores/" + op.busqueda, { waitUntil: "networkidle" });
        let r = await bordes(q); igual([r.cortados, r.deLado], [[], []], "la entrada en " + cod);
        await q.fill("#codigo", "ABCD-2345"); await q.locator("form .btn").click(); await quieto(q);
        r = await bordes(q); igual([r.cortados, r.deLado], [[], []], "sus ventas en " + cod);
        const s = await q.locator("main").innerText(); afirmar(!suelto(s), "español suelto en la página del vendedor, " + cod + ": " + suelto(s));
        sinErrores(errs, "la página del vendedor en " + cod); await ctx.close();
      }));
    },
  },
];
