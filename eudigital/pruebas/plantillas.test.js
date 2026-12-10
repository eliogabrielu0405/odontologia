/* Cada plantilla abre su demostración sin fallas de JavaScript y con contenido. Y en un teléfono pequeño
   (360 px, el ancho de muchos Android), en los 4 idiomas, nada se sale de lado ni queda cortado por el borde,
   tampoco lo fijo, como la barra de «Reservar» de abajo; tampoco con la hoja del pedido (con algo adentro) o
   la de la cita abierta, que es donde el cliente termina de pedir. Las pruebas bloquean las fuentes de Google,
   así que esto también cubre los segundos en que la página usa la letra del sistema (en GitHub, DejaVu Sans,
   que es ancha: parecido a un teléfono con la letra agrandada). */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, contexto, supabase, errores, afirmar, sinErrores, sinCortes } = require("./lib/comun");

const PLANTILLAS = fs.readdirSync(path.join(RAIZ, "t")).filter((d) => fs.existsSync(path.join(RAIZ, "t", d, "index.html"))).sort();
const IDIOMAS = { "es-VE": "español", "en-US": "inglés", "pt-BR": "portugués", "it-IT": "italiano" };

// Cómo se abre la hoja del pedido (o de la cita) en cada plantilla: pruebas/lib/hojas.js
const { HOJAS, pausa } = require("./lib/hojas");

module.exports = PLANTILLAS.map((id) => ({
  nombre: "La demostración de «" + id + "» abre bien, también en 360 px y en los 4 idiomas, con la hoja abierta",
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
    // Sin animaciones de entrada, para que todo lo que aparece al bajar ya esté a la vista y se pueda medir
    const hoja = HOJAS[id];
    for (const [idioma, nombre] of Object.entries(IDIOMAS)) {
      const chico = await contexto({ idioma, extra: { viewport: { width: 360, height: 740 }, screen: { width: 360, height: 800 }, reducedMotion: "reduce" } });
      await supabase(chico, () => ({ body: null }));
      const q = await chico.newPage(), errsChico = errores(q);
      await q.goto(base + "/t/" + id + "/", { waitUntil: "networkidle" });
      await q.waitForTimeout(300);
      await sinCortes(q, "en " + nombre + ", a 360 px, la página");
      if (hoja) {
        await hoja.abrir(q); await pausa(q, 500);
        afirmar(await q.locator(hoja.abierta).first().isVisible(), "en " + nombre + " no se abrió la hoja (" + hoja.abierta + ")");
        await sinCortes(q, "en " + nombre + ", a 360 px, con la hoja abierta");
        if (hoja.paso2) { await hoja.paso2(q); await pausa(q, 500); await sinCortes(q, "en " + nombre + ", a 360 px, en el segundo paso de la hoja"); }
      }
      sinErrores(errsChico, id + " en " + nombre);
      await chico.close();
    }
  },
}));
