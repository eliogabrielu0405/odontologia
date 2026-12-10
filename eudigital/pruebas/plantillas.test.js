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

// Tocar lo primero que se vea de ese tipo (como lo haría el cliente)
const tocar = (p, sel) => p.evaluate((sel) => {
  const e = [...document.querySelectorAll(sel)].find((x) => !x.disabled && x.offsetParent !== null) || document.querySelector(sel);
  if (e) e.click();
  return !!e;
}, sel);
const pausa = (p, ms) => p.waitForTimeout(ms || 300);
// Cómo se abre en cada plantilla la hoja del pedido con algo adentro (o la de la cita) y cómo se ve abierta.
// Lavadoras no tiene hoja: su formulario está en la página.
const enBarra = (agregar, barra) => async (p) => { await tocar(p, agregar); await pausa(p); await tocar(p, barra); };
const belleza = { abierta: "#hoja-cita.abierta", abrir: enBarra("[data-elegir], button.tomar", "#dock-reservar") };
const delMenu = {
  abierta: ".fondo-hoja .pedido",
  async abrir(p) {
    await tocar(p, ".producto[data-pid]"); await pausa(p);
    if (await p.locator(".personalizar").count()) { await tocar(p, ".chip-opcion:not([disabled])"); await tocar(p, ".personalizar .boton.rojo"); }
    await p.keyboard.press("Escape"); await pausa(p);
    await tocar(p, "#barra-pedido");
  },
  // El segundo paso: los datos del cliente, el pago y el botón de enviar
  async paso2(p) { await tocar(p, ".fondo-hoja .hoja-pie-fila .boton.rojo"); },
};
const HOJAS = {
  arepera: { abierta: "#sheet.on", async abrir(p) { await tocar(p, '[data-cat="__bebidas"]'); await pausa(p); await tocar(p, ".drink .add"); await pausa(p); await tocar(p, "#openOrder"); } },
  barberia: { abierta: "#hoja-cita.abierta", abrir: (p) => tocar(p, "#dock-reservar") },
  bodegon: { abierta: "#hoja:not([hidden])", abrir: enBarra("[data-mas]", "#ver-pedido") },
  boutique: {
    abierta: "#carrito:not([hidden])",
    async abrir(p) {
      // La ficha de la primera prenda que no esté agotada (se abre por el #id del enlace), su primera talla libre
      await pausa(p, 800);
      await p.evaluate(() => { const x = ((EU.sitio.c.catalogo || {}).productos || []).find((y) => y && y.id && !y.agotado); if (x) location.hash = x.id; });
      await pausa(p, 800);
      await p.evaluate(() => { const b = [...document.querySelectorAll("#ficha-tallas .talla")].find((x) => !x.disabled); if (b) b.click(); });
      await tocar(p, "#agregar"); await pausa(p, 400);
      if (!(await tocar(p, "#ficha-carrito"))) await tocar(p, "#abrir-carrito");
    },
  },
  burgers: { abierta: "#lado.abierto", abrir: enBarra(".agregar[data-mas]", "#barra") },
  consultorio: { abierta: "#hoja-cita.abierta", abrir: (p) => tocar(p, "[data-agendar]") },
  delicias: delMenu,
  farmacia: { abierta: "#hoja:not([hidden])", abrir: enBarra("[data-mas]", "#ver-pedido") },
  licoreria: delMenu,
  maquillaje: belleza,
  panaderia: { abierta: "#hoja:not([hidden])", abrir: enBarra("[data-mas]", "#ver-pedido") },
  pizzeria: { abierta: "#sheet:not([hidden])", async abrir(p) { await tocar(p, "#menuGrid .card [data-add]"); await pausa(p, 900); await tocar(p, "#cartBtn"); } },
  repuestos: { abierta: "#hoja:not([hidden])", abrir: enBarra("[data-mas]", "#ver-pedido") },
  restaurante: { abierta: "#lado.abierto", abrir: enBarra(".agregar[data-mas]", "#barra") },
  salon: belleza,
  sushi: { abierta: "#panel:not([hidden])", abrir: enBarra(".add[data-add]", "#abrir") },
  unas: belleza,
};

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
