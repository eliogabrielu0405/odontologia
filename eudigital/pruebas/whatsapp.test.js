/* Ningún enlace de WhatsApp de la página abre el chat vacío: el del pie («Contacto») y el número de la portada
   llevan un saludo con el nombre del negocio, para que el dueño sepa que el cliente viene de su página. Los
   enlaces que arman su mensaje al tocarlos (pedido, reserva, «Preguntar») tienen el número vacío hasta ese
   momento («https://wa.me/») y aquí no cuentan: esos los miden las pruebas de cada plantilla. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, contexto, supabase, afirmar } = require("./lib/comun");

const PLANTILLAS = fs.readdirSync(path.join(RAIZ, "t")).filter((d) => fs.existsSync(path.join(RAIZ, "t", d, "index.html"))).sort();

module.exports = [{
  nombre: "WhatsApp: en las " + PLANTILLAS.length + " plantillas, los enlaces con el número ya puesto llevan un mensaje",
  async fn(base) {
    const malos = [];
    for (const id of PLANTILLAS) {
      const ctx = await contexto();
      await supabase(ctx, () => ({ body: null }));
      const p = await ctx.newPage();
      await p.goto(base + "/t/" + id + "/", { waitUntil: "networkidle" });
      await p.waitForTimeout(300);
      const vacios = await p.evaluate(() => [...document.querySelectorAll('a[href*="wa.me/"]')]
        .map((a) => ({ a, u: (() => { try { return new URL(a.href); } catch (_) { return null; } })() }))
        .filter(({ u }) => u && /\d{6,}/.test(u.pathname) && !(u.searchParams.get("text") || "").trim())
        .map(({ a }) => (a.id ? "#" + a.id : "a." + String(a.className).split(" ")[0]) + " «" + (a.innerText || "").trim().replace(/\s+/g, " ").slice(0, 30) + "»"));
      const pie = await p.evaluate(() => { const a = document.querySelector("a.eu-red[href*='wa.me']"); return a ? new URL(a.href).searchParams.get("text") : null; });
      if (pie !== null && !pie.includes("Hola")) malos.push(id + ": el WhatsApp del pie no saluda (" + pie + ")");
      vacios.forEach((v) => malos.push(id + ": " + v));
      await ctx.close();
    }
    afirmar(!malos.length, "enlaces de WhatsApp sin mensaje: " + malos.slice(0, 6).join(" | "));
  },
}];
