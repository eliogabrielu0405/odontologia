/* La versión en inglés: lo que el traductor de la página tiene que dejar bien. Las plantillas suman sus
   textos después de la primera pasada y su traducción gana a la general; los patrones generales no tocan
   frases del dueño; la portada, el registro y el título de la pestaña (que el panel y el registro cambian
   después de cargar); y lo que se lee en voz alta en la boutique y la arepera. */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

async function abrir(base, url, plantilla) {
  const ctx = await contexto({ idioma: "en-US" });
  await supabase(ctx, ({ url: u }) => {
    if (u.includes("/rpc/")) return { body: null };
    if (plantilla && u.includes("eu_sitios")) {
      return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba", plantilla, contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: "2026-12-01", con_marca: false, eu_stock: [] }] };
    }
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + url, { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  return { ctx, p, errs };
}
const textos = (p) => p.evaluate(() => {
  const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const t = w.currentNode.nodeValue.replace(/\s+/g, " ").trim(); if (t) out.push(t); }
  return out;
});

module.exports = [
  {
    nombre: "Inglés en las plantillas: gana la traducción de la plantilla y no se tocan frases del dueño",
    async fn(base) {
      // Bodegón: «Ej: …» lo traduce primero el patrón general («E.g. 2 plátanos…»); al sumar la plantilla
      // sus textos, se vuelve a traducir desde el español y gana la suya
      let x = await abrir(base, "/t/bodegon/?n=prueba&lang=en", "bodegon");
      const ph = await x.p.evaluate(() => [...document.querySelectorAll("[placeholder]")].map((e) => e.getAttribute("placeholder")));
      afirmar(ph.includes("E.g. 2 ripe plantains, 1 kg of tomatoes"), "nota del pedido con la traducción de la plantilla: " + ph.join(" | "));
      afirmar(!ph.some((t) => /plátanos/.test(t)), "sin «plátanos» a medio traducir");
      sinErrores(x.errs, "bodegón"); await x.ctx.close();

      // Repuestos: la línea de la tasa del día (no tiene patrón propio: la traduce el general)
      x = await abrir(base, "/t/repuestos/?n=prueba&lang=en", "repuestos");
      const pie = await x.p.locator("#pie").innerText();
      afirmar(/Today's rate: Bs [\d.,]+ per dollar/.test(pie), "tasa del día en inglés: " + pie);
      sinErrores(x.errs, "repuestos"); await x.ctx.close();

      // Restaurante: el título se parte (la última palabra va en cursiva), así que se traduce antes de partirlo
      x = await abrir(base, "/t/restaurante/?n=prueba&lang=en", "restaurante");
      igual((await x.p.locator("#esp-t").textContent()).replace(/\s+/g, " ").trim(), "Made for sharing.", "título de los especiales");
      igual((await x.p.locator("#carta-t").textContent()).replace(/\s+/g, " ").trim(), "Order whatever you crave.", "título de la carta");
      sinErrores(x.errs, "restaurante"); await x.ctx.close();

      // Maquillaje: «Con …» es para nombres («Con Andrés»), no para la descripción de un servicio
      x = await abrir(base, "/t/maquillaje/?n=prueba&lang=en", "maquillaje");
      const lista = await textos(x.p);
      afirmar(lista.some((t) => t.includes("Con pinza y acabado con gel.")), "la descripción del dueño sigue igual");
      afirmar(!lista.some((t) => /With pinza/.test(t)), "sin «With pinza…»");
      sinErrores(x.errs, "maquillaje"); await x.ctx.close();
    },
  },
  {
    nombre: "Inglés en la portada, el registro y el panel: catálogo de plantillas, planes y título de la pestaña",
    async fn(base) {
      let x = await abrir(base, "/?lang=en");
      igual(await x.p.title(), "Tiendo: your WhatsApp ordering page", "título de la portada");
      let lista = await textos(x.p);
      afirmar(lista.some((t) => t.startsWith("Your signature dishes pass one by one over a round table")), "descripción de la plantilla de restaurante");
      afirmar(lista.includes("Ideal for bakeries, pastry shops and dessert shops."), "para quién es la panadería");
      afirmar(lista.includes("Liquor store ★"), "plantilla Premium con su estrella");
      const nota = await x.p.locator("#nota-planes").innerText();
      afirmar(/pages included/.test(nota) && !/páginas/.test(nota), "nota de los planes en inglés: " + nota);
      afirmar(lista.some((t) => /^\d+ pages included, each with its own link\. More pages for .+ a month each$/.test(t)), "punto del plan Premium");
      sinErrores(x.errs, "la portada"); await x.ctx.close();

      x = await abrir(base, "/registro/?lang=en");
      igual(await x.p.title(), "Create your page for free · Tiendo", "título del registro (lo pone registro.js después de cargar)");
      lista = await textos(x.p);
      afirmar(lista.includes("Bakeries, pastry shops and dessert shops"), "plantillas del registro en inglés");
      sinErrores(x.errs, "el registro"); await x.ctx.close();

      x = await abrir(base, "/panel/?lang=en");
      igual(await x.p.title(), "Log in to your page", "título del panel (lo pone panel.js después de cargar)");
      await x.ctx.close();
    },
  },
  {
    nombre: "Inglés en lo que se lee en voz alta: vista 360 de la boutique y botones de la arepera",
    async fn(base) {
      const x = await abrir(base, "/t/boutique/?n=prueba&lang=en", "boutique");
      igual(await x.p.locator(".cinta").first().getAttribute("aria-valuetext"), "Front view", "vista de la prenda");
      const r = await x.p.evaluate(() => [
        "Agregar Queso de año, $2.00. Llevas 2", "Queso de año, agotado", "M, agotada", "Vestido Coqueta, negro, vista de espalda",
        "Lunes a sábado, de 9 am a 6 pm.", "Tasa BCV del 3 de diciembre: 52,34 Bs. por dólar.", "En 1 L y 2 L.",
      ].map((s) => EU.t(s)));
      igual(r, [
        "Add Queso de año, $2.00. You have 2", "Queso de año, sold out", "M, sold out", "Vestido Coqueta, negro, back view",
        "Monday to Saturday, 9 am to 6 pm.", "BCV rate for December 3: Bs 52,34 per dollar.", "In 1 L and 2 L.",
      ], "frases armadas por las plantillas");
      sinErrores(x.errs, "boutique"); await x.ctx.close();
    },
  },
];
