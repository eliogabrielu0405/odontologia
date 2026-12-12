/* «Quiero ser afiliado» (/afiliados/): la persona se inscribe sola, elige su código y le sale su enlace.
   Supabase simulado: condiciones, código libre o tomado, y la inscripción (con un error de la base). */
"use strict";
const { contexto, supabase, errores, sesionAdmin, afirmar, igual, sinErrores, sinCortes } = require("./lib/comun");

function base(op) {
  op = op || {};
  const enviados = [];
  return {
    enviados,
    manejador({ url, cuerpo }) {
      if (url.includes("/rpc/eu_condiciones_afiliados")) return { body: op.cerrado ? { inscripcion: false, descuento: 10, basico: 2, premium: 2.5 } : { inscripcion: true, descuento: 15, basico: 3, premium: 4 } };
      if (url.includes("/rpc/eu_codigo_libre")) return { body: cuerpo.p_codigo !== "MARIA" };
      if (url.includes("/rpc/eu_quiero_ser_afiliado")) {
        enviados.push(cuerpo);
        if (cuerpo.p_codigo === "MARIA") return { status: 400, body: { code: "P0001", message: "Ese código ya lo tiene otra persona. Prueba con otro." } };
        return { body: { id: "c1", codigo: cuerpo.p_codigo, descuento: 15, basico: 3, premium: 4 } };
      }
      return { body: [] };
    },
  };
}

module.exports = [
  {
    nombre: "Afiliados: muestra lo que se gana, propone el código, avisa si está tomado y entrega el enlace (360 px)",
    async fn(url) {
      const ctx = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
      try {
        const b = base();
        await supabase(ctx, (r) => b.manejador(r));
        const p = await ctx.newPage();
        const fallas = errores(p);
        await p.goto(url + "/afiliados/");
        await p.getByRole("heading", { name: "Gana dinero recomendando Tiendo" }).waitFor();
        await p.getByText("$3", { exact: true }).waitFor();
        afirmar(await p.getByText("15% de descuento").count() || await p.getByText("15%", { exact: true }).count(), "descuento de los ajustes");
        await sinCortes(p, "Afiliados en 360 px");

        await p.fill("#af-nombre", "María Pérez");
        igual(await p.inputValue("#af-codigo"), "MARIA", "código propuesto con el nombre");
        await p.getByText("MARIA ya lo tiene otra persona").waitFor();
        await p.fill("#af-whatsapp", "0414 123 4567");
        await p.getByRole("button", { name: "Quiero mi código" }).click();
        await p.getByText("Ese código ya lo tiene otra persona. Prueba con otro.").waitFor();

        await p.fill("#af-codigo", "maria pz-2");
        igual(await p.inputValue("#af-codigo"), "MARIAPZ2", "código limpio en mayúsculas");
        await p.getByText("¡MARIAPZ2 está libre!").waitFor();
        await p.getByRole("button", { name: "Quiero mi código" }).click();
        await p.getByText("¡Listo, María! Este es tu código").waitFor();
        igual(b.enviados.length, 2, "dos intentos");
        igual(b.enviados[1], { p_nombre: "María Pérez", p_whatsapp: "0414 123 4567", p_codigo: "MARIAPZ2" }, "lo que se envía");
        await p.getByText("/registro/?codigo=MARIAPZ2").waitFor();
        const wa = await p.getByRole("link", { name: "Compartir por WhatsApp" }).getAttribute("href");
        afirmar(decodeURIComponent(wa).includes("MARIAPZ2") && decodeURIComponent(wa).includes("15%"), "el mensaje lleva el código y el descuento");
        await sinCortes(p, "Código listo en 360 px");
        sinErrores(fallas, "afiliados");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Afiliados: con la inscripción cerrada en Ajustes no se muestra el formulario",
    async fn(url) {
      const ctx = await contexto();
      try {
        await supabase(ctx, (r) => base({ cerrado: true }).manejador(r));
        const p = await ctx.newPage();
        const fallas = errores(p);
        await p.goto(url + "/afiliados/");
        await p.getByText("Por ahora no estamos sumando afiliados").waitFor();
        igual(await p.locator("#af-nombre").count(), 0, "sin formulario");
        sinErrores(fallas, "afiliados cerrado");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Admin: el afiliado que se inscribió solo sale de primero como «Nuevo», cuenta en la pestaña y se marca revisado",
    async fn(url) {
      const ctx = await contexto({ escritorio: true });
      try {
        const cambios = [], ahora = new Date().toISOString();
        await supabase(ctx, ({ url: u, metodo, cuerpo }) => {
          if (u.includes("/rpc/eu_es_admin")) return { body: true };
          if (u.includes("/rpc/")) return { body: [] };
          if (u.includes("eu_creadores") && metodo === "PATCH") { cambios.push([u.split("eu_creadores?")[1], cuerpo]); return { body: [] }; }
          if (u.includes("eu_creadores")) return { body: [
            { id: "c0", nombre: "Viejo Conocido", codigo: "VIEJO10", whatsapp: "584140000000", activo: true, origen: "admin", revisado: true, creado: ahora },
            { id: "c1", nombre: "María Pérez", codigo: "MARIAPZ", whatsapp: "584141234567", activo: true, origen: "inscripcion", revisado: false, creado: ahora }] };
          if (u.includes("eu_sitios")) return { body: [{ id: "s1", slug: "prueba", nombre: "Prueba", plantilla: "sushi", estado: "activo", creado: ahora, actualizado: ahora }] };
          if (u.includes("eu_cuentas")) return { body: [{ sitio_id: "s1", estado: "activa", plan: "basico", telefono: "04141234567", creador_id: "c1" }] };
          if (u.includes("eu_ajustes")) return { body: [{ id: "eu", datos: { registroAbierto: true } }] };
          return { body: [] };
        });
        const a = await ctx.newPage(), errs = errores(a);
        await sesionAdmin(a);
        await a.goto(url + "/admin/", { waitUntil: "networkidle" }); await a.waitForTimeout(1000);
        afirmar(/Creadores\s*1/.test(await a.locator(".adm-nav-in").innerText()), "número en la pestaña Creadores");
        await a.locator(".adm-nav-in").getByText("Creadores").click(); await a.waitForTimeout(400);
        const primera = a.locator("article.hoja").first();
        afirmar((await primera.innerText()).includes("María Pérez"), "la nueva va de primera");
        await primera.getByText("Nuevo: se inscribió solo").waitFor();
        await primera.getByText("tiene su mismo WhatsApp").waitFor();
        await a.getByText("Página para hacerse afiliado").waitFor();
        await primera.getByRole("button", { name: "Marcar revisado" }).click(); await a.waitForTimeout(400);
        igual(cambios, [["id=eq.c1", { revisado: true }]], "se guarda revisado");
        igual(await a.getByText("Nuevo: se inscribió solo").count(), 0, "ya no sale «Nuevo»");
        sinErrores(errs, "el admin");
      } finally { await ctx.close(); }
    },
  },
];
