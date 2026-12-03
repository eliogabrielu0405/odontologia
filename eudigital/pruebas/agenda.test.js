/* Agenda de citas (Consultorio y Barbería): apartar una hora en la página (y el aviso al dueño), la
   Agenda del panel y los avisos de citas nuevas en el teléfono del dueño. La hora del navegador queda fija. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const t = (dia, hh, mm) => new Date(dia + "T" + String(hh).padStart(2, "0") + ":" + String(mm || 0).padStart(2, "0") + ":00-04:00").toISOString();

function reservaEnPagina(plantilla) {
  return {
    nombre: "«" + plantilla + "»: apartar una hora (ocupadas tachadas, hora tomada al último segundo) y aviso al dueño",
    async fn(base) {
      const ctx = await contexto();
      // Mañana (1 dic) 9:00 ocupada en todos los profesionales y 13:00–15:00 bloqueado
      const ocupadas = [
        { inicio: t("2026-12-01", 9), fin: t("2026-12-01", 10), recurso: plantilla === "consultorio" ? "dr-1" : "br-1", bloqueo: false },
        { inicio: t("2026-12-01", 9), fin: t("2026-12-01", 10), recurso: "", bloqueo: false },
        { inicio: t("2026-12-01", 13), fin: t("2026-12-01", 15), recurso: "", bloqueo: true },
      ];
      if (plantilla === "barberia") ocupadas.push({ inicio: t("2026-12-01", 9), fin: t("2026-12-01", 10), recurso: "br-2", bloqueo: false });
      const reservas = [], avisos = [];
      await supabase(ctx, ({ url, cuerpo }) => {
        if (url.includes("/rpc/eu_horas_ocupadas")) return { body: ocupadas };
        if (url.includes("/rpc/eu_reservar_cita")) {
          reservas.push(cuerpo);
          if (reservas.length === 1) { // alguien la tomó justo antes
            ocupadas.push({ inicio: cuerpo.p_inicio, fin: cuerpo.p_fin, recurso: "", bloqueo: false }, { inicio: cuerpo.p_inicio, fin: cuerpo.p_fin, recurso: "x", bloqueo: false }, { inicio: cuerpo.p_inicio, fin: cuerpo.p_fin, recurso: "y", bloqueo: false });
            return { status: 400, body: { message: "Esa hora ya se ocupó. Elige otra, por favor." } };
          }
          return { body: JSON.stringify("0b8f6c2e-0000-4000-8000-000000000001") }; // como Supabase: el id entre comillas
        }
        if (url.includes("/functions/v1/eu-avisos")) { avisos.push(cuerpo); return { body: { enviados: 1 } }; }
        if (url.includes("/rpc/")) return { body: null };
        if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba " + plantilla, plantilla, contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: new Date().toISOString(), con_marca: true }] };
        return { body: [] };
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.clock.setFixedTime(new Date("2026-11-30T16:10:00-04:00"));
      await p.goto(base + "/t/" + plantilla + "/?n=prueba", { waitUntil: "networkidle" });
      await p.waitForTimeout(500);
      if (plantilla === "barberia") await p.locator('[data-elegir="s2"]').click();
      await p.locator("[data-agendar]").first().click(); await p.waitForTimeout(700);
      if (plantilla === "consultorio") await p.selectOption("#c-trat", "t2"); // limpieza, 45 minutos
      await p.locator(".dia:not([disabled])").nth(plantilla === "consultorio" ? 0 : 1).click(); await p.waitForTimeout(200);
      const horas = await p.locator(".hora").evaluateAll((els) => els.map((e) => e.innerText + (e.disabled ? "✗" : "")));
      afirmar(horas.some((x) => x.endsWith("✗")) && horas.some((x) => !x.endsWith("✗")), "debía haber horas ocupadas y libres: " + horas.join(" "));
      await p.locator(".hora:not([disabled])").first().click();
      await p.fill("#c-nombre", "Ana Prueba"); await p.fill("#c-telefono", "0414 555 1234");
      if (plantilla === "consultorio") await p.fill("#c-cedula", "18456789");
      await p.locator("#cita-pie .boton").first().click(); await p.waitForTimeout(800);
      afirmar(/ya se ocupó/.test(await p.locator(".error-hoja").innerText()), "debía avisar que la hora se ocupó");
      igual(await p.locator('.hora[aria-pressed="true"]').count(), 0, "la hora elegida se suelta");
      await p.locator(".hora:not([disabled])").first().click();
      await p.locator("#cita-pie .boton").first().click(); await p.waitForTimeout(900);
      afirmar(/quedó apartada/i.test(await p.locator(".listo").innerText()), "debía confirmar que la hora quedó apartada");
      igual(reservas.length, 2, "dos intentos de reserva");
      igual(reservas[1].p_telefono, "0414 555 1234", "teléfono del cliente");
      igual(reservas[1].p_capacidad, plantilla === "consultorio" ? 2 : 3, "cupo: un turno por profesional");
      igual(avisos, [{ accion: "cita", cita: "0b8f6c2e-0000-4000-8000-000000000001" }], "se pide el aviso al dueño de esa cita");
      sinErrores(errs, plantilla);
      await ctx.close();
    },
  };
}

module.exports = [
  reservaEnPagina("consultorio"),
  reservaEnPagina("barberia"),
  {
    nombre: "Panel: la Agenda confirma, cancela, quita bloqueos, agrega citas y bloquea días según el horario",
    async fn(base) {
      const ctx = await contexto();
      const HOY = "2026-12-01", MANANA = "2026-12-02", PASADO = "2026-12-03";
      let citas = [
        { id: "c1", sitio_id: "s1", inicio: t(HOY, 17), fin: t(HOY, 17, 30), recurso: "dr1", recurso_nombre: "Dra. Andrea Salas", servicio: "Consulta y evaluación", cliente: "María Pérez", telefono: "04141234567", nota: "Me duele una muela", datos: { cedula: "12345678", primera: "si", precio: 15 }, estado: "pendiente", origen: "pagina" },
        { id: "c2", sitio_id: "s1", inicio: t(MANANA, 9), fin: t(MANANA, 9, 45), recurso: "", recurso_nombre: "", servicio: "Limpieza dental", cliente: "José Gómez", telefono: "584121112233", nota: "", datos: { primera: "no", precio: 30 }, estado: "confirmada", origen: "pagina" },
        { id: "c3", sitio_id: "s1", inicio: t(MANANA, 12), fin: t(MANANA, 14), recurso: "", recurso_nombre: "", servicio: "", cliente: "Almuerzo", telefono: "", nota: "", datos: {}, estado: "bloqueo", origen: "panel" },
        { id: "c4", sitio_id: "s1", inicio: t(PASADO, 10), fin: t(PASADO, 10, 30), recurso: "dr1", recurso_nombre: "Dra. Andrea Salas", servicio: "Blanqueamiento", cliente: "Ana Ruiz", telefono: "04245556677", nota: "", datos: { precio: 120, desde: true }, estado: "pendiente", origen: "pagina" },
      ];
      const log = [];
      await supabase(ctx, (q) => {
        const { url, metodo, cuerpo } = q;
        if (url.includes("eu_citas")) {
          if (metodo === "GET") return { body: url.includes("fin=lt") ? [{ id: "p1", sitio_id: "s1", inicio: t("2026-11-28", 10), fin: t("2026-11-28", 10, 30), cliente: "Luis Mora", telefono: "04149998877", servicio: "Extracción simple", datos: {}, estado: "atendida", origen: "pagina" }] : citas };
          if (metodo === "PATCH") { const id = /id=eq\.([^&]+)/.exec(url)[1]; log.push("PATCH " + id + " " + cuerpo.estado); citas = citas.map((x) => (x.id === id ? Object.assign({}, x, cuerpo) : x)); return { body: [] }; }
          if (metodo === "DELETE") { const id = /id=eq\.([^&]+)/.exec(url)[1]; log.push("DELETE " + id); citas = citas.filter((x) => x.id !== id); return { body: [] }; }
          if (metodo === "POST") { log.push("POST"); cuerpo.forEach((f, i) => citas.push(Object.assign({ id: "n" + citas.length + i, datos: {} }, f))); citas.sort((a, b) => a.inicio.localeCompare(b.inicio)); return { body: cuerpo, filas: cuerpo }; }
        }
        return basePanel(q, "consultorio", { plan: "premium" });
      });
      const posts = [];
      ctx.on("request", (r) => { if (/eu_citas/.test(r.url()) && r.method() === "POST") posts.push(JSON.parse(r.postData())); });
      const p = await ctx.newPage(), errs = errores(p);
      await p.clock.setFixedTime(new Date(HOY + "T10:00:00-04:00"));
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      afirmar(/Agenda\s*2/.test(await p.locator(".pnl-nav-in").innerText()), "la pestaña Agenda muestra 2 por confirmar");
      afirmar(await p.locator('section.hoja:has(h2:text-is("Agenda de hoy"))').count(), "falta la tarjeta «Agenda de hoy» en Hoy");
      await p.locator(".pnl-nav-in button").filter({ hasText: "Agenda" }).first().click(); await p.waitForTimeout(600);
      const dias = await p.locator(".agenda-dia h2").allInnerTexts();
      afirmar(/^Hoy/.test(dias[0]) && /^Mañana/.test(dias[1]), "días agrupados: " + dias.join(" | "));
      const href = decodeURIComponent(await p.locator('.cita-fila:has-text("María Pérez") a:has-text("Confirmar por WhatsApp")').getAttribute("href"));
      afirmar(href.startsWith("https://wa.me/584141234567?text=Hola María Pérez, te confirmamos tu cita"), "mensaje de confirmación: " + href.slice(0, 90));
      await Promise.all([ctx.waitForEvent("page").then((pg) => pg.close()), p.locator('.cita-fila:has-text("María Pérez") a:has-text("Confirmar por WhatsApp")').click()]);
      await p.waitForTimeout(400);
      igual(await p.locator('.cita-fila:has-text("María Pérez") .chip-estado').innerText(), "Confirmada", "la cita queda confirmada");
      p.once("dialog", (d) => d.accept());
      await p.locator('.cita-fila:has-text("José Gómez") button:has-text("Cancelar")').click(); await p.waitForTimeout(400);
      await p.locator('.cita-fila:has-text("Almuerzo") button:has-text("Quitar el bloqueo")').click(); await p.waitForTimeout(400);
      igual(log.slice(0, 3), ["PATCH c1 confirmada", "PATCH c2 cancelada", "DELETE c3"], "cambios guardados");
      // Agregar una cita a mano
      await p.getByRole("button", { name: "Agregar una cita" }).click(); await p.waitForTimeout(300);
      await p.fill("#ag-cliente", "Carlos Díaz"); await p.fill("#ag-tel", "0414 222 3344");
      await p.selectOption("#ag-serv", { index: 2 });
      await p.fill("#ag-dia", MANANA); await p.fill("#ag-hora", "15:30");
      await p.locator('[role=dialog] button:has-text("Agregar a la agenda"), .modal button:has-text("Agregar a la agenda")').first().click(); await p.waitForTimeout(800);
      const nueva = posts[0][0];
      igual([nueva.cliente, nueva.telefono, nueva.estado, nueva.origen, nueva.inicio], ["Carlos Díaz", "584142223344", "confirmada", "panel", t(MANANA, 15, 30)], "cita agregada");
      // Bloquear varios días «todo el día» (según el horario; el domingo no abre)
      await p.getByRole("button", { name: "Bloquear horas" }).click(); await p.waitForTimeout(300);
      await p.fill("#ag-cliente", "Vacaciones"); await p.fill("#ag-dia", "2026-12-05"); await p.fill("#ag-hasta-dia", "2026-12-07"); await p.check("#ag-todo");
      await p.locator('[role=dialog] button:has-text("Bloquear"), .modal button:has-text("Bloquear")').last().click(); await p.waitForTimeout(800);
      const bloqueos = posts[1];
      afirmar(bloqueos.length === 2 && bloqueos.every((b) => b.estado === "bloqueo" && b.cliente === "Vacaciones"), "sábado y lunes bloqueados, el domingo no: " + JSON.stringify(bloqueos.map((b) => b.inicio)));
      await p.locator(".segmento button").nth(2).click(); await p.waitForTimeout(600);
      igual(await p.locator(".cita-fila .cita-cab b").allInnerTexts(), ["Luis Mora"], "citas pasadas");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  // La tarjeta de avisos en español y en inglés (el texto de la prueba sale en el idioma del panel)
  ...[
    { idioma: "es", url: "/panel/#agenda", pestana: "Agenda", invita: "Entérate al momento de cada cita nueva", activar: "Activar avisos", activado: "activados en este teléfono", probar: "Mandarme una prueba", apagar: "Desactivar", listo: "Listo: te avisaremos de cada cita nueva en este teléfono." },
    { idioma: "en", url: "/panel/?lang=en#agenda", pestana: "Schedule", invita: "Hear about every new appointment right away", activar: "Turn on notifications", activado: "New appointment notifications are on for this phone.", probar: "Send me a test", apagar: "Turn off", listo: "Done: we'll notify you of every new appointment on this phone." },
  ].map((T) => ({
    nombre: "Panel (" + T.idioma + "): activar, probar y desactivar los avisos de citas nuevas en el teléfono (y el aviso abre la Agenda)",
    async fn(base) {
      const ctx = await contexto();
      const log = [];
      await supabase(ctx, (q) => {
        const { url, metodo, cuerpo } = q;
        if (url.includes("/functions/v1/eu-avisos")) {
          log.push("función " + cuerpo.accion + (cuerpo.para ? " " + cuerpo.para : "") + (cuerpo.idioma ? " " + cuerpo.idioma : ""));
          if (cuerpo.accion === "clave") return { body: { clave: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM" } };
          return { body: { dispositivos: 1, enviados: 1 } };
        }
        if (url.includes("eu_avisos")) { log.push(metodo + " eu_avisos" + (url.includes("on_conflict=endpoint") ? " (on_conflict)" : "") + (cuerpo && cuerpo.rol ? " rol=" + cuerpo.rol : "")); return { body: metodo === "POST" ? [cuerpo] : [] }; }
        if (url.includes("eu_citas")) return { body: [] };
        return basePanel(q, "barberia");
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      // El permiso y la suscripción del navegador, simulados (Chromium sin pantalla no tiene servicio de avisos)
      await p.addInitScript(() => {
        let permiso = "default", sub = null;
        Object.defineProperty(Notification, "permission", { get: () => permiso });
        Notification.requestPermission = async () => (permiso = "granted");
        const falsa = { endpoint: "https://fcm.googleapis.com/fcm/send/prueba-panel", options: {}, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }; }, unsubscribe: async () => { sub = null; return true; } };
        PushManager.prototype.subscribe = async function () { sub = falsa; return falsa; };
        PushManager.prototype.getSubscription = async function () { return sub; };
      });
      await p.goto(base + T.url, { waitUntil: "networkidle" }); await p.waitForTimeout(1500);
      afirmar(await p.locator(".pnl-nav-in button[aria-current=page]").filter({ hasText: T.pestana }).count(), T.url + " abre la Agenda");
      const tarjeta = p.locator(".avisos-citas");
      afirmar((await tarjeta.innerText()).includes(T.invita), "invita a activar los avisos: " + (await tarjeta.innerText()));
      await tarjeta.getByRole("button", { name: T.activar }).click(); await p.waitForTimeout(1200);
      afirmar((await tarjeta.innerText()).includes(T.activado), "queda activado: " + (await tarjeta.innerText()));
      afirmar((await p.locator("body").innerText()).includes(T.listo), "aviso de «listo» traducido");
      await tarjeta.getByRole("button", { name: T.probar }).click(); await p.waitForTimeout(600);
      await tarjeta.getByRole("button", { name: T.apagar }).click(); await p.waitForTimeout(600);
      afirmar(await tarjeta.getByRole("button", { name: T.activar }).count(), "vuelve a ofrecer activarlos");
      igual(log, ["función clave", "POST eu_avisos (on_conflict) rol=dueno", "función prueba dueno " + T.idioma, "DELETE eu_avisos"], "pasos de los avisos");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  })),
];
