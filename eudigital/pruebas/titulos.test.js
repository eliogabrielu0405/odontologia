/* Títulos de la página (consultorio): el dueño cambia los títulos fijos de la plantilla desde el panel.
   Vacío = el título de la plantilla. Sirve cuando la plantilla la usa otro tipo de negocio (una agencia, etc.). */
"use strict";
const { contexto, supabase, errores, igual, sinErrores } = require("./lib/comun");

async function abrir(base, contenido) {
  const ctx = await contexto();
  await supabase(ctx, ({ url }) => {
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Agencia Prueba", plantilla: "consultorio", contenido, actualizado: "2026-12-16", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/consultorio/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
  return { ctx, p, errs };
}
const leer = (p) => p.evaluate(() => Object.fromEntries(["nav-trat", "ey-trat", "t-trat", "sub-trat", "ey-op", "t-op", "t-llamado", "llamado-txt", "t-info"]
  .map((id) => [id, document.getElementById(id).textContent.trim()])));

module.exports = [
  {
    nombre: "Títulos: el consultorio usa los títulos que pone el dueño y, si están vacíos, los de la plantilla",
    async fn(base) {
      let x = await abrir(base, {});
      let t = await leer(x.p);
      igual(t["t-trat"], "Cuidamos tu sonrisa de principio a fin", "sin cambios: título de la plantilla");
      igual(t["t-op"], "Lo que dicen nuestros pacientes", "sin cambios: opiniones de la plantilla");
      igual(t["t-info"], "El consultorio", "sin cambios: horario y dirección");
      sinErrores(x.errs, "consultorio sin títulos"); await x.ctx.close();

      x = await abrir(base, { titulos: { tratEtiqueta: "Servicios", trat: "Hacemos crecer tu negocio", tratSub: "Mira los planes y agenda una asesoría.",
        opEtiqueta: "Clientes", op: "Lo que dicen nuestros clientes", llamado: "¿Agendamos tu asesoría?", llamadoSub: "Elige el día y la hora.",
        contacto: "La agencia", equipo: "  ", preg: "<b>Dudas</b>" } });
      t = await leer(x.p);
      igual(t, { "nav-trat": "Servicios", "ey-trat": "Servicios", "t-trat": "Hacemos crecer tu negocio", "sub-trat": "Mira los planes y agenda una asesoría.",
        "ey-op": "Clientes", "t-op": "Lo que dicen nuestros clientes", "t-llamado": "¿Agendamos tu asesoría?", "llamado-txt": "Elige el día y la hora.",
        "t-info": "La agencia" }, "con los títulos del dueño");
      igual(await x.p.evaluate(() => document.getElementById("t-equipo").textContent), "Profesionales que te escuchan", "solo espacios = el de la plantilla");
      igual(await x.p.evaluate(() => [document.getElementById("t-preg").textContent, document.querySelectorAll("#t-preg b").length]), ["<b>Dudas</b>", 0], "el texto del dueño no se vuelve HTML");
      sinErrores(x.errs, "consultorio con títulos"); await x.ctx.close();
    },
  },
];
