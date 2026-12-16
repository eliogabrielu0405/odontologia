/* Producto estrella: una página para un solo producto. Se elige el color (cambia la foto), la cantidad o un
   precio por cantidad («2 por $45»), y los colores distintos suman para el precio por cantidad. El mensaje de
   WhatsApp dice cuántas de cada color, las unidades y lo que se ahorra. Con encomienda sale «Envío a otra ciudad». */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error("no está " + s); e.click(); }, sel);
const mensaje = (url) => decodeURIComponent(new URL(url).searchParams.get("text") || "");

async function abrir(base, contenido, op) {
  op = op || {};
  const ctx = await contexto({ extra: { viewport: { width: op.ancho || 360, height: 780 }, reducedMotion: "reduce" } });
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (op.alPedir) op.alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Batidos Prueba", plantilla: "producto", contenido, actualizado: "2026-12-16", con_marca: false, eu_stock: op.stock || [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.clock.setFixedTime(new Date("2026-12-14T15:00:00-04:00")); // lunes 3 pm: abierto
  await p.goto(base + "/t/producto/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  return { ctx, p, errs, enviados };
}

module.exports = [
  {
    nombre: "Producto estrella: color con su foto, precios por cantidad que suman entre colores y el mensaje de WhatsApp",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" } }, { alPedir: (c) => pedidos.push(c) });
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      afirmar(/Licuadora/.test(await texto(p, "#producto-t")), "sale el nombre del producto");
      igual(await p.locator("#packs [data-cant]").count(), 3, "1 unidad, 2 y 3 unidades");
      afirmar(!(await p.evaluate(() => !!document.querySelector(".eu-mesa, [data-eu-mesa]"))), "sin mesa giratoria");

      // El color cambia la primera foto y el escenario
      const antes = await p.evaluate(() => document.querySelector("#fotos img").getAttribute("src"));
      await tocar(p, '#colores [data-op="rosado"]'); await p.waitForTimeout(200);
      const despues = await p.evaluate(() => document.querySelector("#fotos img").getAttribute("src"));
      afirmar(antes !== despues && /rosado/.test(despues), "el rosado pone su foto (" + despues + ")");
      igual(await texto(p, "#colores [aria-pressed=true]"), "Rosado", "queda marcado el rosado");

      // El precio por cantidad y el contador: 5 unidades = 3 por $63 + 2 por $45
      await tocar(p, '#packs [data-cant="2"]'); await p.waitForTimeout(100);
      igual(await texto(p, "#quiero-total"), "$45.00", "2 unidades por $45");
      await p.evaluate(() => { const b = document.querySelector("#cant-mas"); if (b) for (let i = 0; i < 3; i++) b.click(); });
      await p.waitForTimeout(100);
      if (await p.isVisible("#cant-caja")) igual(await texto(p, "#quiero-total"), "$108.00", "5 unidades: $63 + $45");
      await tocar(p, '#packs [data-cant="2"]'); await p.waitForTimeout(100);

      // «Lo quiero» con 2 rosadas, y en la hoja una negra más: 3 unidades por $63 aunque sean de colores distintos
      await tocar(p, "#quiero"); await p.waitForTimeout(500);
      afirmar(await p.isVisible("#hoja"), "se abre la hoja del pedido");
      await tocar(p, '#otro-color [data-mas="negro"]'); await p.waitForTimeout(200);
      const cuentas = await texto(p, "#cuentas");
      afirmar(/3 unidades/.test(cuentas), "dice 3 unidades: " + cuentas);
      afirmar(/-\s*\$12\.00/.test(cuentas), "descuenta $12 por cantidad: " + cuentas);
      afirmar(/Delivery\s*\$3\.00\s*Total\s*\$66\.00/.test(cuentas), "con delivery: $63 + $3 = $66: " + cuentas);

      // Envío a otra ciudad (encomienda) como forma de entrega
      const tipos = await p.evaluate(() => [...document.querySelectorAll('#tipos input[name="tipo"]')].map((i) => i.value));
      afirmar(tipos.includes("encomienda"), "se puede pedir por encomienda: " + tipos.join(", "));

      // Pasar a buscarlo, nombre, pago y enviar
      await p.evaluate(() => {
        const r = document.querySelector("#t-llevar"); r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true }));
        const n = document.querySelector("#cliente"); n.value = "Carmen"; n.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await p.waitForTimeout(200);
      await p.evaluate(() => { const r = document.querySelector('#pago input[name="pago"]:not([disabled])'); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } });
      await p.waitForTimeout(200);
      await tocar(p, "#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length >= 1, "se abrió WhatsApp");
      const m = mensaje(enviados[0]);
      afirmar(/2x [^\n]*Rosado/.test(m), "2 rosadas en el mensaje:\n" + m);
      afirmar(/1x [^\n]*Negro/.test(m), "1 negra en el mensaje:\n" + m);
      afirmar(/\*Unidades:\* 3/.test(m), "las unidades en el mensaje");
      afirmar(/\*Precio por cantidad:\* -\$12\.00/.test(m), "el ahorro en el mensaje");
      afirmar(/\*Total a pagar:\* \$63\.00/.test(m), "el total en el mensaje:\n" + m);
      afirmar(pedidos.length === 1, "se registró el pedido");
      igual(Number(pedidos[0].p_total), 63, "el pedido guarda el total con el precio por cantidad");
      sinErrores(errs, "producto");
      await ctx.close();
    },
  },
  {
    nombre: "Producto estrella: color agotado no deja pedir, sin colores ni precios por cantidad funciona igual",
    async fn(base) {
      const contenido = {
        negocio: { whatsapp: "584141234567" },
        producto: { nombre: "Faja reductora", precio: 30, antes: 0, fotos: [], opciones: [], packs: [] },
      };
      const { ctx, p, errs } = await abrir(base, contenido, { stock: [] });
      afirmar(await p.isHidden("#opciones-caja"), "sin colores no sale el selector");
      afirmar(await p.isHidden("#packs-caja"), "sin precios por cantidad no salen las tarjetas");
      igual(await texto(p, "#producto-t"), "Faja reductora", "el nombre propio");
      await tocar(p, "#quiero"); await p.waitForTimeout(500);
      afirmar(/\$30\.00/.test(await texto(p, "#cuentas")), "1 faja por $30");
      sinErrores(errs, "producto sin opciones");
      await ctx.close();

      // Con stock 0 en el negro: sale agotado y «Lo quiero» no deja pedirlo
      const s = await abrir(base, { negocio: { whatsapp: "584141234567" } }, { stock: [{ clave: "producto.opciones|negro", cantidad: 0 }] });
      await tocar(s.p, '#colores [data-op="negro"]'); await s.p.waitForTimeout(200);
      afirmar(await s.p.evaluate(() => document.querySelector("#quiero").disabled), "con el negro agotado el botón no deja pedir");
      afirmar(/agotado/i.test(await texto(s.p, "#quiero-txt")), "dice que está agotado");
      sinErrores(s.errs, "producto agotado");
      await s.ctx.close();
    },
  },
];
