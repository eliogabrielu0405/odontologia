/* Nombres largos: donde sale el nombre del negocio (portada, barra de arriba) la letra se achica sola
   para que se lea entero en un teléfono de 360 px. Un nombre corto queda como lo diseñó la plantilla. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, contexto, supabase, errores, afirmar, sinErrores } = require("./lib/comun");

const PLANTILLAS = fs.readdirSync(path.join(RAIZ, "t")).filter((t) => fs.existsSync(path.join(RAIZ, "t", t, "datos.js")));
const LARGO = "Distribuidora Multiservicios Hermanos Rodríguez";

async function abrir(base, plantilla, nombre) {
  const ctx = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
  await supabase(ctx, ({ url }) => {
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre, plantilla, contenido: { negocio: { nombre, whatsapp: "584141234567" } }, actualizado: "2026-12-15", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/" + plantilla + "/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
  return { ctx, p, errs };
}
// Cada lugar visible donde sale el nombre: si se sale de su recuadro o de la pantalla, y cuántas líneas ocupa
const medir = (p, nombre) => p.evaluate((nombre) => [...document.body.querySelectorAll("*")]
  .filter((e) => !e.children.length && e.textContent.trim() === nombre && e.getClientRects().length)
  .map((e) => {
    const b = e.getBoundingClientRect(), cs = getComputedStyle(e);
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
    const recortado = cs.webkitLineClamp !== "none" && cs.webkitLineClamp !== "" ; // dos líneas con «…» a propósito
    return { donde: e.tagName.toLowerCase() + (e.id ? "#" + e.id : ""), sale: e.scrollWidth > e.clientWidth + 1 && !recortado,
      fuera: b.right > innerWidth + 1 || b.left < -1, lineas: Math.round(b.height / lh), corto: /nowrap|pre/.test(cs.whiteSpace) && cs.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1,
      enLinea: e.style.fontSize };
  }), nombre);

module.exports = [
  {
    nombre: "Nombres largos: en las " + PLANTILLAS.length + " plantillas el nombre cabe a 360 px, sin salirse ni cortarse a medias",
    async fn(base) {
      const malos = [];
      for (const pl of PLANTILLAS) {
        const { ctx, p, errs } = await abrir(base, pl, LARGO);
        for (const m of await medir(p, LARGO)) {
          if (m.sale || m.fuera) malos.push(pl + " " + m.donde + ": se sale del recuadro");
          if (m.corto) malos.push(pl + " " + m.donde + ": cortado con «…» en una línea");
          if (m.lineas > 5) malos.push(pl + " " + m.donde + ": ocupa " + m.lineas + " líneas");
        }
        afirmar(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), pl + ": la página se sale de lado");
        sinErrores(errs, pl);
        await ctx.close();
      }
      afirmar(!malos.length, malos.join(" | "));
    },
  },
  {
    nombre: "Nombres largos: un nombre corto queda con la letra de la plantilla",
    async fn(base) {
      for (const pl of ["bodegon", "barberia", "restaurante"]) {
        const { ctx, p, errs } = await abrir(base, pl, "Casa Ana");
        const m = await medir(p, "Casa Ana");
        afirmar(m.length, pl + ": el nombre sale");
        afirmar(m.every((x) => !x.enLinea), pl + ": no se tocó la letra (" + m.map((x) => x.donde + " " + x.enLinea).join(", ") + ")");
        sinErrores(errs, pl);
        await ctx.close();
      }
    },
  },
];
