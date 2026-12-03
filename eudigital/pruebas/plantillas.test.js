/* Cada plantilla abre su demostración sin fallas de JavaScript y con contenido. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, contexto, supabase, errores, afirmar, sinErrores } = require("./lib/comun");

const PLANTILLAS = fs.readdirSync(path.join(RAIZ, "t")).filter((d) => fs.existsSync(path.join(RAIZ, "t", d, "index.html"))).sort();

module.exports = PLANTILLAS.map((id) => ({
  nombre: "La demostración de «" + id + "» abre bien",
  async fn(base) {
    const ctx = await contexto();
    await supabase(ctx, () => ({ body: null }));
    const p = await ctx.newPage(), errs = errores(p);
    await p.goto(base + "/t/" + id + "/", { waitUntil: "networkidle" });
    await p.waitForTimeout(500);
    const largo = await p.evaluate(() => document.body.innerText.length);
    afirmar(largo > 300, "la página casi no tiene texto (" + largo + " letras)");
    afirmar(await p.evaluate(() => !!(window.EU && EU.sitio && EU.sitio.c)), "la página no terminó de arrancar");
    sinErrores(errs, id);
    await ctx.close();
  },
}));
