/* El orden y las palabras del panel: una barbería habla de reservas y no de pedidos, lo que es de la página va en
   «Mi página», los botones pequeños se pueden tocar con el dedo y la fecha pagada dice el año si no es este. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores, seccion } = require("./lib/comun");

async function panel(base, plantilla, op) {
  const c = await contexto({ extra: { viewport: { width: 390, height: 844 } } });
  await supabase(c, (q) => basePanel(q, plantilla, Object.assign({ plan: "premium" }, op)));
  const p = await c.newPage(), e = errores(p);
  await sesionPanel(p);
  await p.goto(base + "/panel/", { waitUntil: "load" });
  await p.waitForSelector(".pnl-nav-in button"); await p.waitForTimeout(500);
  return { c, p, e };
}
module.exports = [
  {
    nombre: "Panel: la barbería habla de reservas y los botones de las fotos caben en el dedo",
    async fn(base) {
      const { c, p, e } = await panel(base, "barberia");
      afirmar(!/pedido/i.test(await p.locator(".pnl-editor .banda.rojo, .pnl-editor .pasos").allInnerTexts().then((x) => x.join(" "))), "los avisos de Hoy no dicen pedidos");
      igual(await p.locator('textarea[placeholder*="perros calientes"]').count(), 0, "el ejemplo del aviso sirve para cualquier negocio");
      afirmar((await p.locator(".pnl-marca span").boundingBox()).height < 24, "el nombre de la plantilla va en una sola línea");
      await seccion(p, "Estadísticas"); await p.waitForTimeout(500);
      afirmar(/Todavía no te han llegado reservas/.test(await p.locator(".pnl-editor").innerText()), "estadísticas vacías: reservas");
      await seccion(p, "Fotos y barberos"); await p.waitForTimeout(400);
      const altos = await p.locator(".foto-mover button, .foto-quitar").evaluateAll((x) => x.map((b) => Math.min(b.offsetWidth, b.offsetHeight)));
      afirmar(altos.length > 5 && Math.min(...altos) >= 32, "botones de las fotos de 32 px o más: " + Math.min(...altos));
      sinErrores(e, "panel de barbería"); await c.close();
    },
  },
  {
    nombre: "Panel: las fotos y preguntas de lavandería y personalizados van en «Mi página»",
    async fn(base) {
      for (const [t, s] of [["lavanderia", "El local"], ["personalizados", "Trabajos y preguntas"]]) {
        const { c, p, e } = await panel(base, t);
        await p.locator(".pnl-grupos button", { hasText: "Mi página" }).click(); await p.waitForTimeout(300);
        igual(await p.locator(".pnl-nav-in button", { hasText: s }).count(), 1, t + ": " + s);
        sinErrores(e, t); await c.close();
      }
    },
  },
  {
    nombre: "Suscripción: «Pagada hasta» dice el año cuando no es este",
    async fn(base) {
      const { c, p } = await panel(base, "burgers");
      const [anio, esta, otra] = await p.evaluate(() => {
        const a = new Date().getFullYear() + 1;
        // Este año: solo se puede comprobar si faltan más de 5 días para que termine
        const fin = new Date().getFullYear() + "-12-31", queda = EU.diasHasta(fin) > 5;
        return [a, queda ? EU.estadoCuenta({}, { plan: "premium", vence: fin }).texto : "Pagada hasta el 31 de diciembre.", EU.estadoCuenta({}, { plan: "premium", vence: a + "-12-15" }).texto];
      });
      igual(esta, "Pagada hasta el 31 de diciembre.", "este año, sin año");
      igual(otra, "Pagada hasta el 15 de diciembre de " + anio + ".", "otro año, con año");
      await c.close();
    },
  },
  {
    nombre: "Guardar: lo que se escribe mientras un guardado va en camino no se da por guardado",
    async fn(base) {
      const c = await contexto(); const guardados = [];
      let version = 0;
      await supabase(c, async (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") {
          guardados.push(q.cuerpo);
          await new Promise((r) => setTimeout(r, 1500)); // internet lento
          return { body: [{ id: "s1", nombre: q.cuerpo.nombre || "Negocio de Prueba", contenido: q.cuerpo.contenido, actualizado: "2026-12-12T00:00:0" + (++version) }] };
        }
        return basePanel(q, "burgers");
      });
      const p = await c.newPage(), e = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "load" }); await p.waitForSelector(".pnl-nav-in button");
      await seccion(p, "Mi negocio");
      const frase = p.locator('.pnl-editor .campo', { hasText: "Frase corta" }).locator("input").first();
      const guardar = p.locator(".pnl-guardar button", { hasText: /^Guardar$/ });
      const enCamino = async (n) => { for (let i = 0; i < 60 && guardados.length < n; i++) await p.waitForTimeout(100); };
      await p.waitForTimeout(4000); // la tarjeta para compartir que se guarda sola al abrir
      const antes = guardados.length;
      await frase.fill("Uno"); await guardar.click(); await enCamino(antes + 1);
      await frase.fill("Dos"); await p.waitForTimeout(2200);
      igual(guardados.at(-1).contenido.negocio.eslogan, "Uno", "el primer guardado llevó lo que había");
      afirmar(await guardar.isEnabled(), "lo escrito después sigue pendiente por guardar");
      await guardar.click(); await enCamino(antes + 2); await p.waitForTimeout(1800);
      igual(guardados.at(-1).contenido.negocio.eslogan, "Dos", "y se guarda completo");
      sinErrores(e, "guardar"); await c.close();
    },
  },
];
