/* Un Postgres de verdad que vive en la memoria de la prueba (PGlite), para probar las funciones de la
   carpeta sql tal como están escritas. Las demás pruebas simulan Supabase y no ven fallas de la base. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ } = require("./comun");

async function nuevaBase() {
  // Otras pruebas (paises, unidades) ponen globalThis.window para cargar código de la página; PGlite lo ve
  // y se cree en un navegador. Mientras arranca se esconde y después se devuelve tal cual estaba.
  const ventana = Object.getOwnPropertyDescriptor(globalThis, "window");
  delete globalThis.window;
  try {
    const { PGlite } = await import("@electric-sql/pglite");
    const db = new PGlite();
    await db.waitReady;
    return db;
  } finally {
    if (ventana) Object.defineProperty(globalThis, "window", ventana);
  }
}

const archivosSql = () => fs.readdirSync(path.join(RAIZ, "sql")).filter((f) => f.endsWith(".sql")).sort();
const leerSql = (f) => fs.readFileSync(path.join(RAIZ, "sql", f), "utf8");

// La versión más nueva de una función tal como está en sql/: desde «create or replace function <nombre>(»
// hasta el «$$;» que cierra su cuerpo.
function funcionSql(nombre) {
  const marca = "create or replace function " + nombre + "(";
  for (const f of archivosSql().reverse()) {
    const sql = leerSql(f);
    const i = sql.lastIndexOf(marca);
    if (i < 0) continue;
    const fin = sql.indexOf("$$;", i);
    if (fin < 0) throw new Error("la función " + nombre + " de " + f + " no termina en «$$;»");
    return sql.slice(i, fin + 3);
  }
  throw new Error("no se encontró la función " + nombre + " en sql/");
}

module.exports = { nuevaBase, funcionSql, archivosSql, leerSql };
