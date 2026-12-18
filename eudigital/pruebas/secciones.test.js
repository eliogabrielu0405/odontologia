/* Apariencia → Secciones de la página: el dueño cambia el orden de las secciones de su plantilla
   (P.bloques) o esconde las que no usa. Las «fijas» (catálogo, reservas) se mueven pero no se ocultan. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

async function abrir(base, plantilla, contenido, op = {}) {
  const ctx = await contexto(op.ctx);
  await supabase(ctx, ({ url }) => {
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Negocio Prueba", plantilla, contenido, actualizado: "2026-12-12", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/" + plantilla + "/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  return { ctx, p, errs };
}
// Las secciones movibles en el orden en que están en la página, y cuáles se ven
const estado = (p) => p.evaluate(() => EU.bloques()
  .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
  .map((b) => ({ id: b.id, fija: !!b.fija, ve: getComputedStyle(b.el).display !== "none" })));

const PLANTILLAS = ["agropecuaria", "barberia", "bodegon", "boutique", "consultorio", "delicias", "detodito", "farmacia", "helados", "lavadoras", "producto",
  "licoreria", "maquillaje", "motos", "neon", "panaderia", "repuestos", "restaurante", "salon", "tecnologia", "unas", "viajes"];

module.exports = [
  {
    nombre: "Secciones: en el salón se mueven, se ocultan (con su enlace del menú) y la reserva nunca se oculta",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, "salon", { bloques: { orden: ["contacto", "equipo"], ocultas: ["opiniones", "inicio"] } });
      const r = await estado(p);
      igual(r.slice(0, 3).map((b) => b.id), ["contacto", "equipo", "inicio"], "primero las elegidas y luego las demás en su orden");
      igual(r.find((b) => b.id === "opiniones").ve, false, "«Lo que dicen» oculta");
      igual(r.find((b) => b.id === "inicio").ve, true, "la reserva es fija: no se oculta");
      const enlaces = await p.evaluate(() => [...document.querySelectorAll('a[href="#opiniones"]')].map((a) => getComputedStyle(a).display));
      afirmar(enlaces.every((d) => d === "none"), "los enlaces a la sección oculta tampoco salen");
      igual(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "nada se sale de lado");
      sinErrores(errs, "salón con secciones");
      await ctx.close();
    },
  },
  {
    nombre: "Secciones: en las 19 plantillas, al revés y con todo oculto, solo quedan las fijas y sin errores",
    async fn(base) {
      const K = {};
      for (const t of PLANTILLAS) {
        // Lee la lista de la plantilla para pedir el orden al revés
        const lista = await (async () => {
          const x = await abrir(base, t, {});
          const r = await estado(x.p);
          sinErrores(x.errs, t + " sin cambios");
          await x.ctx.close();
          return r;
        })();
        afirmar(lista.length >= 2, t + ": tiene secciones para ordenar");
        // Delicias y licorería no tienen fija: su carta (las categorías) no entra en la lista
        if (!["delicias", "helados", "licoreria"].includes(t)) afirmar(lista.some((b) => b.fija), t + ": tiene al menos una fija");
        const ids = lista.map((b) => b.id);
        const { ctx, p, errs } = await abrir(base, t, { bloques: { orden: ids.slice().reverse(), ocultas: ids } });
        const r = await estado(p);
        igual(r.map((b) => b.id), ids.slice().reverse(), t + ": al revés");
        igual(r.filter((b) => b.ve).map((b) => b.id), r.filter((b) => b.fija).map((b) => b.id), t + ": solo se ven las fijas");
        sinErrores(errs, t + " ordenada");
        K[t] = true;
        await ctx.close();
      }
      igual(Object.keys(K).length, PLANTILLAS.length, "todas");
    },
  },
  {
    nombre: "Secciones en el panel: subir, bajar y apagar cambian la vista previa; sin la lista no sale la hoja",
    async fn(base) {
      const c = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
      await supabase(c, (q) => basePanel(q, "bodegon"));
      const p = await c.newPage(), e = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      await p.locator(".pnl-nav-in button", { hasText: "Apariencia" }).click(); await p.waitForTimeout(500);
      igual(await p.locator(".bloques-lista .bloque-nombre").allInnerTexts(), ["Ofertas de la semana", "Todos los productos\nSiempre visible"], "las dos secciones del bodegón");
      igual(await p.locator(".bloques-lista input[role=switch]:disabled").count(), 1, "la fija no se apaga");
      await p.locator('.bloque-mover[data-k="ofertas:abajo"]').click();
      igual(await p.locator(".bloques-lista .bloque").evaluateAll((x) => x.map((l) => l.dataset.id)), ["secciones", "ofertas"], "bajó en la lista");
      igual(await p.evaluate(() => document.activeElement && document.activeElement.dataset.k), "ofertas:arriba", "el foco sigue en la sección movida");
      await p.locator('.bloque[data-id="ofertas"] input[role=switch]').uncheck();
      const fr = () => p.frames().find((f) => /\/t\/bodegon\//.test(f.url()));
      await p.waitForFunction(() => {
        const f = document.querySelector("iframe"); const d = f && f.contentDocument;
        const o = d && d.getElementById("ofertas"), s = d && d.getElementById("secciones");
        return o && s && (s.compareDocumentPosition(o) & 4) && getComputedStyle(o).display === "none";
      }, null, { timeout: 8000 });
      afirmar(fr(), "la vista previa está");
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      await p.locator(".bloques-reiniciar").click();
      igual(await p.locator(".bloques-lista .bloque").evaluateAll((x) => x.map((l) => l.dataset.id)), ["ofertas", "secciones"], "vuelve al orden original");
      igual(await p.locator(".bloques-lista .bloque.apagado").count(), 0, "y todo se ve");
      sinErrores(e, "panel con secciones");
      await c.close();
      // Burgers no tiene secciones para ordenar: no sale la hoja
      const c2 = await contexto();
      await supabase(c2, (q) => basePanel(q, "burgers"));
      const p2 = await c2.newPage();
      await sesionPanel(p2);
      await p2.goto(base + "/panel/", { waitUntil: "networkidle" }); await p2.waitForTimeout(1000);
      await p2.locator(".pnl-nav-in button", { hasText: "Apariencia" }).click(); await p2.waitForTimeout(500);
      igual(await p2.locator(".bloques-lista").count(), 0, "burgers sin la hoja");
      await c2.close();
    },
  },
];
