/* Envío por encomienda (MRW, Zoom, Tealca…): apagado de fábrica; si el dueño lo prende en «Entregas y pagos»
   sale como otra forma de entrega en las tiendas. Quien compra elige la empresa y escribe cédula, teléfono,
   destino y agencia; todo va en el mensaje de WhatsApp, el envío no se suma al total y los datos se
   recuerdan en su teléfono. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const visible = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.closest("[hidden]"); }, sel);
const tocar = (p, sel, veces) => p.evaluate(([s, n]) => { for (let i = 0; i < n; i++) document.querySelector(s).click(); }, [sel, veces || 1]);
const poner = (p, valores) => p.evaluate((v) => {
  for (const [s, x] of Object.entries(v)) { const i = document.querySelector(s); i.value = x; i.dispatchEvent(new Event("input", { bubbles: true })); }
}, valores);

async function abrir(base, plantilla, contenido, op = {}) {
  const ctx = op.ctx || await contexto();
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  if (!op.ctx) {
    await supabase(ctx, ({ url }) => {
      if (url.includes("/rpc/eu_registrar_pedido")) return { status: 204, body: "" };
      if (url.includes("/rpc/")) return { body: null };
      if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Tienda Prueba", plantilla, contenido, actualizado: "2026-12-13", con_marca: false, eu_stock: [] }] };
      return { body: [] };
    });
  }
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/" + plantilla + "/?n=prueba" + (op.lang ? "&lang=" + op.lang : ""), { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}

module.exports = [
  {
    nombre: "Encomienda: apagada de fábrica, ni en las tiendas ni en las demás plantillas",
    async fn(base) {
      const a = await abrir(base, "bodegon", { negocio: { whatsapp: "584141234567" } });
      igual(await a.p.evaluate(() => [!!document.getElementById("t-encomienda"), !!document.getElementById("campo-enc"), EU.encomienda.activa()]), [false, false, false], "sin la opción");
      sinErrores(a.errs, "bodegón sin encomienda");
      await a.ctx.close();
      // Una plantilla de comida no la ofrece aunque el contenido la tenga prendida
      const b = await abrir(base, "burgers", { negocio: { whatsapp: "584141234567" }, pedidos: { encomienda: { activa: true } } });
      igual(await b.p.evaluate(() => [!!document.getElementById("t-encomienda"), EU.encomienda.activa()]), [false, false], "burgers no la tiene");
      sinErrores(b.errs, "burgers");
      await b.ctx.close();
    },
  },
  {
    nombre: "Encomienda en el Bodegón: elegir empresa, datos que faltan, mensaje de WhatsApp y datos recordados",
    async fn(base) {
      const contenido = { negocio: { whatsapp: "584141234567" }, pedidos: { encomienda: { activa: true, empresas: "MRW, Zoom", nota: "Despachamos lunes y jueves." } } };
      const { ctx, p, errs, enviados } = await abrir(base, "bodegon", contenido);
      await tocar(p, '[data-mas="v2"]', 2); await p.waitForTimeout(200);
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      afirmar(await visible(p, "#t-encomienda"), "sale «Envío por encomienda»");
      igual(await texto(p, 'label[for="t-encomienda"]'), "Envío por encomienda", "nombre de la opción");
      afirmar(!(await visible(p, "#campo-enc")), "el cuadro no sale hasta elegirla");
      await p.click('label[for="t-encomienda"]'); await p.waitForTimeout(300);
      afirmar(await visible(p, "#campo-enc"), "sale el cuadro de la encomienda");
      afirmar(!(await visible(p, "#campo-dir")), "la dirección de delivery se esconde");
      igual(await p.locator("#enc-empresas label").allInnerTexts(), ["MRW", "Zoom"], "las empresas del dueño");
      igual(await texto(p, ".eu-enc-nota"), "Despachamos lunes y jueves.", "la nota del dueño");
      afirmar(/Envío\s*Cobro a destino/.test(await texto(p, "#cuentas")), "el envío no se suma: " + await texto(p, "#cuentas"));
      igual(await texto(p, "#total-barra"), "$2.80", "solo los productos");
      // Lo que falta, en orden
      await poner(p, { "#cliente": "Ana Pérez" });
      const r = await p.evaluate(() => document.querySelector('#pago input[type=radio]:not([disabled])')); if (r) await p.evaluate(() => document.querySelector('#pago input[type=radio]:not([disabled])').click());
      await p.click("#enviar"); await p.waitForTimeout(300);
      igual(await texto(p, "#error"), "Elige la empresa de envíos.", "primero la empresa");
      await p.click('label[for="enc-e1"]');
      await p.click("#enviar"); await p.waitForTimeout(300);
      igual(await texto(p, "#error"), "Escribe la cédula de quien recibe.", "luego la cédula");
      await poner(p, { "#enc-documento": "12345678", "#enc-telefono": "123" });
      await p.click("#enviar"); await p.waitForTimeout(300);
      igual(await texto(p, "#error"), "Escribe el teléfono de quien recibe.", "un teléfono de verdad");
      await poner(p, { "#enc-telefono": "0414 555 1234", "#enc-destino": "Lara, Barquisimeto" });
      await p.click("#enviar"); await p.waitForTimeout(300);
      igual(await texto(p, "#error"), "Escribe la agencia donde lo retiras.", "y la agencia");
      afirmar(!enviados.length, "no abre WhatsApp con datos que faltan");
      await poner(p, { "#enc-agencia": "Zoom Av. Lara", "#enc-recibe": "Luis Pérez" });
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length, "abre WhatsApp");
      const msj = decodeURIComponent(new URL(enviados[0]).searchParams.get("text") || "");
      for (const l of ["*Entrega:* Envío por encomienda", "*Envío por:* Zoom", "*Recibe:* Luis Pérez", "*Cédula:* 12345678", "*Teléfono:* 0414 555 1234", "*Destino:* Lara, Barquisimeto", "*Agencia:* Zoom Av. Lara", "*Costo del envío:* _cobro a destino_"])
        afirmar(msj.includes(l), "el mensaje lleva «" + l + "»:\n" + msj);
      afirmar(!/\*Delivery:\*|\*Dirección:\*/.test(msj), "sin líneas de delivery:\n" + msj);
      afirmar(/\*Total a pagar:\* \$2\.80/.test(msj), "el total sin envío:\n" + msj);
      sinErrores(errs, "bodegón con encomienda");
      // Al volver, sus datos ya están escritos
      const b = await abrir(base, "bodegon", contenido, { ctx });
      await tocar(b.p, '[data-mas="v2"]'); await b.p.waitForTimeout(200);
      await tocar(b.p, "#ver-pedido"); await b.p.waitForTimeout(400);
      igual(await b.p.evaluate(() => [document.querySelector('input[name="tipo"]:checked').value, document.querySelector('input[name="enc-empresa"]:checked').value, document.querySelector("#enc-documento").value, document.querySelector("#enc-agencia").value]),
        ["encomienda", "Zoom", "12345678", "Zoom Av. Lara"], "recuerda la entrega y los datos del envío");
      sinErrores(b.errs, "bodegón al volver");
      await ctx.close();
    },
  },
  {
    nombre: "Encomienda en Tecnología: empresas de Venezuela por defecto, envío sumado al pedido y en inglés",
    async fn(base) {
      const contenido = { negocio: { whatsapp: "584141234567" }, pedidos: { encomienda: { activa: true, cobro: "pedido" } } };
      const { ctx, p, errs } = await abrir(base, "tecnologia", contenido, { lang: "en" });
      afirmar(await p.evaluate(() => !!document.getElementById("t-encomienda")), "sale la opción");
      igual(await texto(p, 'label[for="t-encomienda"]'), "Shipping by courier", "en inglés");
      igual(await p.evaluate(() => [...document.querySelectorAll("#enc-empresas label")].map((l) => l.textContent)), ["MRW", "Zoom", "Tealca", "Domesa"], "las de Venezuela si el dueño no puso ninguna");
      igual(await p.evaluate(() => [EU.encomienda.costo(), EU.encomienda.lineas().slice(-1)[0]]), ["Se confirma por WhatsApp", "*Costo del envío:* _por confirmar_"], "el costo se confirma por WhatsApp");
      igual(await texto(p, 'label[for="enc-documento"]'), "Recipient's ID number", "la cédula en inglés");
      sinErrores(errs, "tecnología con encomienda");
      await ctx.close();
    },
  },
  {
    nombre: "Panel: «Envíos por encomienda» en Entregas y pagos de las tiendas (y no en las de comida)",
    async fn(base) {
      for (const [plantilla, tiene] of [["detodito", true], ["burgers", false]]) {
        const ctx = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
        await supabase(ctx, (q) => basePanel(q, plantilla));
        const p = await ctx.newPage(), errs = errores(p);
        await sesionPanel(p);
        await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
        await p.locator(".pnl-nav-in button", { hasText: "Entregas y pagos" }).click(); await p.waitForTimeout(500);
        const sw = p.locator("label", { hasText: "Envíos por encomienda a todo el país" });
        igual(await sw.count() > 0, tiene, plantilla + (tiene ? " tiene" : " no tiene") + " el interruptor");
        if (tiene) {
          afirmar(!(await p.getByText("Empresas con las que envías").isVisible()), "las empresas salen al prenderlo");
          await sw.first().click(); await p.waitForTimeout(700);
          afirmar(await p.getByText("Empresas con las que envías").isVisible(), "al prenderlo salen las empresas");
          afirmar(await p.getByText("Quién paga el envío").isVisible(), "y quién paga");
          const fr = p.frames().find((f) => new RegExp("/t/" + plantilla + "/").test(f.url()));
          afirmar(fr, "hay vista previa");
          const ya = await fr.waitForFunction(() => !!document.getElementById("t-encomienda"), null, { timeout: 8000 }).then(() => true, () => false);
          igual(ya, true, "la vista previa ya la ofrece");
          igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
        }
        sinErrores(errs, "panel de " + plantilla);
        await ctx.close();
      }
    },
  },
];
