/* Restaurante: la mesa con los platos insignia (al bajar cambia de plato y «Pedir plato» lo suma), los
   especiales, la carta con buscador sin tildes y filtros, el cambio Bs ⇄ $, el pedido por WhatsApp, la
   portada sencilla cuando el dueño apaga la mesa y los campos del plato insignia en el panel. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const visible = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.closest("[hidden]"); }, sel);

async function abrir(base, contenido, op) {
  op = op || {};
  const ctx = await contexto(op.contexto);
  const enviados = [], pedidos = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { pedidos.push(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: contenido ? [{ id: "s-1", slug: "prueba", nombre: "Fogón de Prueba", plantilla: "restaurante", contenido, actualizado: "2026-12-09", con_marca: false, eu_stock: [] }] : null };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/restaurante/" + (contenido ? "?n=prueba" : ""), { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  return { ctx, p, errs, enviados, pedidos };
}

module.exports = [
  {
    nombre: "Restaurante: la mesa pasa de plato al bajar, «Pedir plato» lo suma y el precio va en Bs con referencia en $",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base);
      igual(await p.locator("#mesa .mesa-plato").count(), 5, "cinco platos insignia sobre la mesa");
      igual(await texto(p, ".mesa-nombre"), "Brasa Burger", "el primer plato");
      igual(await texto(p, ".mesa-precio b"), "Bs 444,91", "precio en bolívares (8,50 × 52,3421)");
      igual(await texto(p, ".mesa-precio small"), "Ref $8.50", "referencia en dólares");
      igual(await p.locator("#mesa .mesa-plato").first().locator(".mesa-ing").count(), 4, "cuatro ingredientes flotan junto al plato");
      // Bajar un tramo: segundo plato
      await p.evaluate(() => { const m = document.querySelectorAll(".mesa-marca")[1]; const s = document.getElementById("mesa"); scrollTo(0, scrollY + s.getBoundingClientRect().top - parseFloat(getComputedStyle(s.querySelector(".mesa-fija")).top) + m.offsetTop); });
      await p.waitForTimeout(700);
      igual(await texto(p, ".mesa-nombre"), "Pizza de la casa", "al bajar cambia de plato");
      igual(await texto(p, ".mesa-cont .num"), "02", "contador");
      await p.click(".mesa-pedir"); await p.waitForTimeout(300);
      igual(await texto(p, "#bolsaN"), "1", "«Pedir plato» suma al pedido");
      afirmar(/Pizza de la casa/.test(await texto(p, "#avisoFlota")), "avisa qué se sumó");
      afirmar(!(await visible(p, "#barra")), "la barra del pedido no tapa la mesa");
      // Cambiar a dólares con la tasa de arriba
      await p.click("#tasa"); await p.waitForTimeout(200);
      igual(await texto(p, ".mesa-precio b"), "$12.00", "con un toque los precios pasan a dólares");
      igual(await texto(p, ".mesa-precio small"), "Bs 628,11", "y la referencia queda en bolívares");
      afirmar(/\$/.test(await texto(p, "#lista .precio b")), "la carta también cambia");
      sinErrores(errs, "el restaurante");
      await ctx.close();
    },
  },
  {
    nombre: "Restaurante: carta con filtros y buscador sin tildes; especiales al pedido; el mensaje de WhatsApp",
    async fn(base) {
      const { ctx, p, errs, enviados, pedidos } = await abrir(base, { negocio: { whatsapp: "584141234567" } });
      igual(await texto(p, '[data-filtro="destacados"]'), "★ Destacados 5", "filtro de destacados con su cuenta");
      igual(await p.locator("#lista .plato").count(), 5, "arranca en destacados");
      await p.click('[data-filtro="pizzas"]'); await p.waitForTimeout(200);
      igual(await p.locator("#lista .plato").count(), 6, "seis pizzas");
      await p.fill("#buscar", "champinon"); await p.waitForTimeout(300);
      igual(await p.locator("#lista .plato h3").allTextContents().then((l) => l.map((x) => x.trim())), ["Pizza de la casa", "Vegetariana"], "encuentra «champiñón» escrito sin tilde");
      afirmar(/2 platos con «champinon»/.test(await texto(p, "#resultado")), "dice cuántos encontró");
      await p.fill("#buscar", "xyz"); await p.waitForTimeout(300);
      afirmar(/No encontramos/.test(await texto(p, "#lista")), "mensaje cuando no hay nada");
      await p.click("#limpiar"); await p.waitForTimeout(200);
      // Un especial y dos tequeños
      await p.click('#espPista [data-mas="esp-combo"]');
      await p.click('[data-filtro="compartir"]'); await p.waitForTimeout(150);
      await p.click('#lista [data-mas="tequenos"]'); await p.click('#lista [data-mas="tequenos"]');
      igual(await texto(p, "#bolsaN"), "3", "tres en el pedido");
      await p.click("#bolsa"); await p.waitForTimeout(300);
      await p.evaluate(() => {
        const poner = (s, v) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
        document.querySelector('[data-tipo="llevar"]').click();
        poner("#cliente", "Luis");
        const r = document.querySelector('#pago input[type=radio]:not([disabled])'); if (r) r.click();
      });
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length, "no abrió WhatsApp");
      const msj = decodeURIComponent(new URL(enviados[0]).searchParams.get("text") || "");
      for (const x of ["*¡Nuevo pedido en Fogón de Prueba!*", "*Tipo:* Para llevar", "- 1x Combo Brasa para dos - $19.00", "- 2x Tequeños (12) - $12.00", "*Total a pagar:* $31.00"]) afirmar(msj.includes(x), "falta «" + x + "» en el mensaje:\n" + msj);
      igual(pedidos.length, 1, "registra el pedido");
      sinErrores(errs, "el restaurante");
      await ctx.close();
    },
  },
  {
    nombre: "Restaurante: con la mesa apagada empieza con el nombre; sin insignias tampoco hay mesa; agotado no se pide",
    async fn(base) {
      const a = await abrir(base, { negocio: { whatsapp: "584141234567", descripcion: "Cocina de la abuela" }, portada: { mesa: false } });
      afirmar(!(await visible(a.p, "#mesa")), "sin mesa");
      afirmar(await visible(a.p, "#inicio"), "portada sencilla");
      igual(await texto(a.p, "#inicioNombre"), "Fogón de Prueba", "con el nombre");
      sinErrores(a.errs, "el restaurante sin mesa");
      await a.ctx.close();
      const b = await abrir(base, {
        negocio: { whatsapp: "584141234567" },
        especiales: { ver: false },
        catalogo: { categorias: [{ id: "c1", nombre: "Platos" }], productos: [
          { id: "x1", cat: "c1", nombre: "Pabellón", desc: "Caraotas, tajadas y carne mechada", precio: 7, foto: "", agotado: true },
          { id: "x2", cat: "c1", nombre: "Asado negro", desc: "", precio: 9, foto: "" }] },
      });
      afirmar(!(await visible(b.p, "#mesa")), "sin platos insignia no hay mesa");
      afirmar(!(await visible(b.p, "#especiales")), "especiales apagados");
      igual(await texto(b.p, '[data-filtro="todo"]'), "Todo 2", "sin destacados, el filtro es «Todo»");
      afirmar(await b.p.locator('#lista [data-mas="x1"]').isDisabled(), "el agotado no se puede pedir");
      igual(await texto(b.p, '#lista .plato .ft'), "P", "sin foto sale la inicial del plato");
      sinErrores(b.errs, "el restaurante sin insignias");
      await b.ctx.close();
    },
  },
  {
    nombre: "Panel (restaurante): el plato insignia muestra sus campos (foto desde arriba, frase e ingredientes que flotan)",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "restaurante"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await p.locator(".pnl-nav-in button").filter({ hasText: "Carta" }).first().click(); await p.waitForTimeout(500);
      await p.getByText("Brasa Burger", { exact: true }).first().click(); await p.waitForTimeout(400);
      afirmar(await p.getByText("Ingredientes que flotan").first().isVisible(), "el insignia muestra los ingredientes que flotan");
      afirmar(await p.getByText("Foto vista desde arriba").first().isVisible(), "y la foto vista desde arriba");
      igual(await p.locator('.chips .chip[aria-pressed="true"]').count() >= 4, true, "con sus cuatro ingredientes marcados");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
];
