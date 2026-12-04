/* Bodegón: el delivery gratis desde un monto. El medidor cuenta lo que falta, al llegar el delivery sale
   gratis en la cuenta y en el mensaje de WhatsApp, en 0 se cobra siempre, el monto se lleva a la moneda de
   cada país y el dueño lo cambia en «Entregas y pagos». */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const visible = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.closest("[hidden]"); }, sel);
const tocar = (p, sel, veces) => p.evaluate(([s, n]) => { for (let i = 0; i < n; i++) document.querySelector(s).click(); }, [sel, veces || 1]);

// Una página de bodegón «real» (con su usuario) y el contenido que puso el dueño
async function abrir(base, contenido, alPedir) {
  const ctx = await contexto();
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (alPedir) alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Bodegón Prueba", plantilla: "bodegon", contenido, actualizado: "2026-12-04", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/bodegon/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}

module.exports = [
  {
    nombre: "Bodegón: delivery gratis desde $10, el medidor, las sugerencias y el mensaje de WhatsApp",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" } }, (c) => pedidos.push(c));
      afirmar(await visible(p, "#hablador"), "el hablador del delivery gratis en la portada");
      igual(await texto(p, "#hablador-txt"), "en compras desde $10", "monto del hablador");
      igual(await texto(p, "#medidor-barra .med-txt"), "Delivery gratis en compras desde $10", "medidor con el carrito vacío");
      // Un arroz de $1.40: faltan $8.60 y el delivery ($1.50) se cobra
      await tocar(p, '[data-mas="v2"]'); await p.waitForTimeout(200);
      igual(await texto(p, "#medidor-barra .med-txt"), "Te faltan $8.60 para el delivery gratis", "lo que falta");
      igual(await texto(p, "#total-barra"), "$2.90", "productos + delivery");
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      afirmar(await visible(p, "#sugeridos"), "sugiere productos para llegar");
      igual(await texto(p, "#sug-t"), "Agrega $8.60 más y el delivery es gratis", "título de las sugerencias");
      afirmar(/Delivery\s*\$1\.50/.test(await texto(p, "#cuentas")), "cobra el delivery: " + await texto(p, "#cuentas"));
      // Ocho arroces ($11.20): delivery gratis
      await tocar(p, '#lineas [data-mas="v2"]', 7); await p.waitForTimeout(300);
      igual(await texto(p, "#medidor-hoja .med-txt"), "¡Ya tienes delivery gratis!", "medidor lleno");
      afirmar(await p.evaluate(() => document.querySelector("#medidor-hoja").classList.contains("listo")), "el medidor se marca listo");
      afirmar(!(await visible(p, "#sugeridos")), "ya no sugiere productos");
      afirmar(/Delivery\s*\$1\.50\s*Gratis/.test(await texto(p, "#cuentas")), "el delivery sale gratis (con el precio normal tachado): " + await texto(p, "#cuentas"));
      igual(await texto(p, "#total-barra"), "$11.20", "el total ya no suma el delivery");
      igual(await p.evaluate(() => [EU.costoDelivery(11.2), EU.costoDelivery(9.99), EU.costoDelivery()]), [0, 1.5, 1.5], "EU.costoDelivery con y sin el monto");
      // Enviar
      await p.evaluate(() => {
        const poner = (s, v) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
        poner("#cliente", "Ana"); poner("#direccion", "Calle 1, casa 2");
        const r = document.querySelector('#pago input[type=radio]:not([disabled])'); if (r) r.click();
      });
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length, "no abrió WhatsApp");
      const msj = decodeURIComponent(new URL(enviados[0]).searchParams.get("text") || "");
      afirmar(msj.includes("*Delivery:* Gratis (compra desde $10)"), "el mensaje dice que el delivery es gratis:\n" + msj);
      afirmar(/\*Total a pagar:\* \$11\.20/.test(msj), "el total del mensaje:\n" + msj);
      afirmar(msj.includes("- 8x Arroz blanco (1 kg) - $11.20") || msj.includes("- 8x Arroz blanco - $11.20"), "la línea del arroz:\n" + msj);
      afirmar(pedidos.length === 1 && Number(pedidos[0].p_total) === 11.2, "registra el pedido sin delivery: " + JSON.stringify(pedidos[0] && pedidos[0].p_total));
      sinErrores(errs, "el bodegón");
      await ctx.close();
    },
  },
  {
    nombre: "Bodegón: en 0 se cobra siempre el delivery; en Chile el monto va en pesos",
    async fn(base) {
      // El dueño lo apagó: ni hablador ni medidor, y el delivery se cobra aunque compre mucho
      const a = await abrir(base, { negocio: { whatsapp: "584141234567" }, pedidos: { gratisDesde: 0 } });
      afirmar(!(await visible(a.p, "#hablador")), "sin hablador");
      afirmar(!(await visible(a.p, "#medidor-barra")), "sin medidor");
      await tocar(a.p, '[data-mas="v2"]', 10); await a.p.waitForTimeout(200);
      igual(await texto(a.p, "#total-barra"), "$15.50", "10 arroces + delivery");
      await tocar(a.p, "#ver-pedido"); await a.p.waitForTimeout(400);
      afirmar(!/Gratis/.test(await texto(a.p, "#cuentas")), "el delivery no sale gratis");
      afirmar(!(await visible(a.p, "#sugeridos")), "sin sugerencias");
      // Pasa a buscarlo: no hay delivery que mostrar
      await a.p.evaluate(() => document.querySelector("#t-llevar").click()); await a.p.waitForTimeout(200);
      afirmar(!/Delivery/.test(await texto(a.p, "#cuentas")), "sin delivery al pasar a buscarlo");
      igual(await texto(a.p, "#total-barra"), "$14.00", "solo los productos");
      sinErrores(a.errs, "el bodegón sin delivery gratis");
      await a.ctx.close();
      // Chile: el monto de muestra pasa a pesos y el medidor cuenta en pesos
      const b = await abrir(base, { negocio: { whatsapp: "56912345678", pais: "CL" } });
      const umbral = await b.p.evaluate(() => EU.envio.gratisDesde());
      afirmar(umbral >= 5000 && umbral % 100 === 0, "el monto en pesos chilenos: " + umbral);
      igual(await texto(b.p, "#hablador-txt"), "en compras desde " + (await b.p.evaluate((u) => EU.dineroCorto(u), umbral)), "hablador en pesos");
      afirmar(/^en compras desde \$\d{1,2}\.\d{3}$/.test(await texto(b.p, "#hablador-txt")), "pesos con punto de miles: " + await texto(b.p, "#hablador-txt"));
      afirmar(!/\bBs\b/.test(await b.p.locator("body").innerText()), "en Chile no salen bolívares");
      sinErrores(b.errs, "el bodegón de Chile");
      await b.ctx.close();
    },
  },
  {
    nombre: "Panel del bodegón: «Delivery gratis desde» en Entregas y pagos (y no sale en otras plantillas)",
    async fn(base) {
      const ctx = await contexto();
      const guardados = [];
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") guardados.push(q.cuerpo);
        return basePanel(q, "bodegon", { contenido: { negocio: { whatsapp: "584141234567" }, pedidos: { delivery: 2, gratisDesde: 15 } } });
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await p.locator(".pnl-nav-in button").filter({ hasText: /^Entregas y pagos$/ }).first().click(); await p.waitForTimeout(500);
      const campo = p.getByLabel("Delivery gratis desde");
      afirmar(/^15([.,]00)?$/.test(await campo.inputValue()), "el monto guardado: " + await campo.inputValue());
      await campo.fill("20"); await campo.dispatchEvent("input"); await campo.dispatchEvent("change"); await p.waitForTimeout(300);
      await p.getByRole("button", { name: "Guardar" }).click(); await p.waitForTimeout(1200);
      const ultimo = guardados.filter((c) => c && c.contenido).pop();
      afirmar(ultimo, "guardó la página");
      igual(ultimo.contenido.pedidos.gratisDesde, 20, "guarda el nuevo monto");
      sinErrores(errs, "el panel del bodegón");
      await ctx.close();
      // Otra plantilla no ofrece el campo
      const ctx2 = await contexto();
      await supabase(ctx2, (q) => basePanel(q, "sushi"));
      const p2 = await ctx2.newPage();
      await sesionPanel(p2);
      await p2.goto(base + "/panel/", { waitUntil: "networkidle" }); await p2.waitForTimeout(1200);
      await p2.locator(".pnl-nav-in button").filter({ hasText: /^Entregas y pagos$/ }).first().click(); await p2.waitForTimeout(500);
      igual(await p2.getByLabel("Delivery gratis desde").count(), 0, "el sushi no tiene delivery gratis por monto");
      await ctx2.close();
    },
  },
];
