#!/usr/bin/env node
/* Corre todas las pruebas de Tiendo: node pruebas/correr.js [palabra]
   Con una palabra, solo los archivos cuyo nombre la contiene (por ejemplo: node pruebas/correr.js stock).
   Cada archivo *.test.js exporta una lista de pruebas: [{ nombre, fn(base) }], donde base es la dirección
   del servidor local de la página. Sale con código 1 si alguna falla (así lo ve GitHub). */
"use strict";
const fs = require("fs");
const path = require("path");
const { servidor, cerrarNavegador } = require("./lib/comun");

const REINTENTOS = process.env.CI ? 1 : 0;

(async () => {
  const filtro = (process.argv[2] || "").toLowerCase();
  const archivos = fs.readdirSync(__dirname).filter((f) => f.endsWith(".test.js") && f.toLowerCase().includes(filtro)).sort();
  if (!archivos.length) { console.log("No hay pruebas que coincidan con «" + filtro + "»."); process.exit(1); }
  const srv = await servidor();
  const fallas = [];
  let total = 0;
  const inicio = Date.now();
  for (const archivo of archivos) {
    console.log("\n" + archivo);
    let lista;
    try { lista = require(path.join(__dirname, archivo)); }
    catch (e) { fallas.push(archivo + ": no se pudo cargar: " + e.message); console.log("  ✗ no se pudo cargar: " + e.message); continue; }
    for (const prueba of lista) {
      total++;
      const t0 = Date.now();
      // En GitHub (máquinas más lentas y compartidas) una prueba que falla se repite una vez antes de
      // darla por mala, para no mandar alarmas falsas; si pasa al segundo intento queda anotado.
      for (let intento = 1; ; intento++) {
        try {
          let reloj;
          try { await Promise.race([prueba.fn(srv.url), new Promise((_, no) => { reloj = setTimeout(() => no(new Error("tardó más de 90 segundos")), 90000); })]); }
          finally { clearTimeout(reloj); }
          console.log("  ✓ " + prueba.nombre + "  (" + ((Date.now() - t0) / 1000).toFixed(1) + " s" + (intento > 1 ? ", al segundo intento" : "") + ")");
          break;
        } catch (e) {
          if (intento <= REINTENTOS) { console.log("  ↻ " + prueba.nombre + ": falló una vez (" + (e && e.message ? e.message.split("\n")[0] : e) + "), se repite"); continue; }
          fallas.push(archivo + " › " + prueba.nombre + ": " + (e && e.message ? e.message.split("\n")[0] : e));
          console.log("  ✗ " + prueba.nombre + "\n      " + (e && e.message ? e.message.split("\n").slice(0, 3).join("\n      ") : e));
          break;
        }
      }
    }
  }
  await cerrarNavegador();
  await srv.cerrar();
  console.log("\n" + (total - fallas.length) + " de " + total + " pruebas pasaron en " + Math.round((Date.now() - inicio) / 1000) + " s.");
  if (fallas.length) console.log("\nFallaron:\n- " + fallas.join("\n- "));
  process.exit(fallas.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
