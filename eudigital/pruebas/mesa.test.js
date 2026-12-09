/* La mesa giratoria en las plantillas de comida (burgers, delicias, sushi): apagada de fábrica; al prenderla
   en Apariencia pasan los productos insignia, «Agregar» los suma con el flujo propio de cada plantilla y la
   barra del pedido se aparta mientras la mesa ocupa la pantalla. El panel ofrece los campos. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { RAIZ, contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const oculto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !e || !!e.closest("[hidden]"); }, sel);

async function abrir(base, plantilla, contenido) {
  const ctx = await contexto();
  await supabase(ctx, ({ url }) => {
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: contenido ? [{ id: "s-1", slug: "prueba", nombre: "Cocina de Prueba", plantilla, contenido, actualizado: "2026-12-09", con_marca: false, eu_stock: [] }] : null };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/" + plantilla + "/" + (contenido ? "?n=prueba" : ""), { waitUntil: "networkidle" });
  await p.waitForTimeout(700);
  return { ctx, p, errs };
}

const CASOS = [
  { plantilla: "burgers", primero: "Perro Explosivo", cuenta: "#bolsaN", portada: "#hb" },
  { plantilla: "delicias", primero: "Hamburguesa Doble", hoja: true },
  { plantilla: "sushi", primero: "Tempura Roll", cuenta: "#cuenta" },
];

module.exports = [
  {
    nombre: "Mesa giratoria: apagada de fábrica en burgers, delicias y sushi",
    async fn(base) {
      for (const c of CASOS) {
        const { ctx, p, errs } = await abrir(base, c.plantilla);
        igual(await p.locator("#mesa").count(), 0, c.plantilla + ": sin mesa si el dueño no la prende");
        if (c.portada) afirmar(!(await oculto(p, c.portada)), c.plantilla + ": queda su portada de siempre");
        sinErrores(errs, c.plantilla);
        await ctx.close();
      }
    },
  },
  {
    nombre: "Mesa giratoria: al prenderla pasan los insignia y «Agregar» suma con el flujo de cada plantilla",
    async fn(base) {
      for (const c of CASOS) {
        const { ctx, p, errs } = await abrir(base, c.plantilla, { portada: { mesa: true, aro: "Prueba · Calabozo" } });
        igual(await p.locator("#mesa.mesa-tpl .mesa-plato").count(), 5, c.plantilla + ": cinco platos insignia");
        igual(await texto(p, "#mesa .mesa-nombre"), c.primero, c.plantilla + ": el primer insignia");
        afirmar(/PRUEBA · CALABOZO/.test(await texto(p, "#mesa .mesa-aro")), c.plantilla + ": el texto del borde sale del panel");
        afirmar(/^\$\d/.test(await texto(p, "#mesa .mesa-precio b")), c.plantilla + ": precio en dólares");
        afirmar(/^Bs /.test(await texto(p, "#mesa .mesa-precio small")), c.plantilla + ": y en bolívares a la tasa del día");
        if (c.portada) afirmar(await oculto(p, c.portada), c.plantilla + ": la mesa reemplaza la portada animada");
        afirmar(await p.evaluate(() => document.documentElement.classList.contains("mesa-a-la-vista")), c.plantilla + ": la barra del pedido se aparta");
        await p.click("#mesa .mesa-pedir", { force: true });
        await p.waitForTimeout(400);
        if (c.cuenta) igual(await texto(p, c.cuenta), "1", c.plantilla + ": «Agregar» lo suma al pedido");
        if (c.hoja) igual(await p.evaluate(() => { const h = document.querySelector('.hoja[role="dialog"]'); return h && h.getAttribute("aria-label"); }), "Elegir " + c.primero, c.plantilla + ": abre la hoja para elegir, como en el menú");
        // Al pasar la mesa vuelve la barra
        await p.evaluate(() => { const m = document.getElementById("mesa"); scrollTo(0, m.offsetTop + m.offsetHeight + 200); });
        await p.waitForTimeout(300);
        afirmar(!(await p.evaluate(() => document.documentElement.classList.contains("mesa-a-la-vista"))), c.plantilla + ": después de la mesa la barra vuelve");
        sinErrores(errs, c.plantilla + " con mesa");
        await ctx.close();
      }
    },
  },
  {
    nombre: "Mesa giratoria: sin insignias marcados salen los primeros con foto; sin fotos no hay mesa",
    async fn(base) {
      const productos = [
        { id: "a", cat: "hamburguesas", nombre: "Una", precio: 5, foto: "/t/burgers/img/productos/ham-normal.webp" },
        { id: "b", cat: "hamburguesas", nombre: "Otra", precio: 6, foto: "/t/burgers/img/productos/ham-doble.webp" },
        { id: "c", cat: "hamburguesas", nombre: "Sin foto", precio: 6, foto: "" },
      ];
      let r = await abrir(base, "burgers", { portada: { mesa: true }, catalogo: { categorias: [{ id: "hamburguesas", nombre: "Hamburguesas", emoji: "🍔" }], productos } });
      igual(await r.p.locator("#mesa .mesa-plato").count(), 2, "los que tienen foto");
      sinErrores(r.errs, "burgers sin insignias");
      await r.ctx.close();
      r = await abrir(base, "burgers", { portada: { mesa: true }, catalogo: { categorias: [{ id: "hamburguesas", nombre: "Hamburguesas", emoji: "🍔" }], productos: [productos[2]] } });
      igual(await r.p.locator("#mesa").count(), 0, "sin fotos no hay mesa");
      afirmar(!(await oculto(r.p, "#hb")), "y queda la portada de siempre");
      sinErrores(r.errs, "burgers sin fotos");
      await r.ctx.close();
    },
  },
  {
    nombre: "Mesa giratoria: el panel ofrece el interruptor y los campos del plato insignia",
    async fn() {
      // En una caja aparte, para no tocar lo que cargan las otras pruebas
      const caja = { window: {} };
      vm.createContext(caja);
      const correr = (r) => vm.runInContext(fs.readFileSync(path.join(RAIZ, r), "utf8"), caja, { filename: r });
      correr("core/catalogos.js");
      for (const t of ["burgers", "delicias", "sushi"]) {
        correr("t/" + t + "/datos.js");
        const P = caja.window.EU_PLANTILLAS[t];
        afirmar(P.apariencia.some((f) => f.ruta === "portada.mesa"), t + ": interruptor en Apariencia");
        const lista = P.secciones.flatMap((s) => s.campos || []).find((f) => f.ruta === "catalogo.productos");
        afirmar(lista && ["insignia", "fotoMesa", "linea", "detalles", "ing"].every((k) => lista.campos.some((f) => f.clave === k)), t + ": campos del plato insignia");
        igual(P.defaults.portada.mesa, false, t + ": apagada de fábrica");
      }
    },
  },
];
