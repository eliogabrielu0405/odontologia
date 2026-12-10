/* Cada plantilla abre su demostración sin fallas de JavaScript, con contenido y sin salirse de lado en un teléfono de 360 px. */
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
    // En un teléfono pequeño (360 px, el ancho de muchos Android) nada se sale de lado. Las pruebas bloquean
    // las fuentes de Google, así que esto también cubre los segundos en que la página usa letras de reemplazo.
    await p.setViewportSize({ width: 360, height: 740 });
    await p.waitForTimeout(300);
    const [ancho, pantalla] = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    afirmar(ancho <= pantalla + 1, "a 360 px la página se sale de lado: mide " + ancho + " px");
    sinErrores(errs, id);
    await ctx.close();
  },
}));
