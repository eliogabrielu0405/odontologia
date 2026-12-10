/* Agenda de citas (Consultorio, Barbería y las de belleza): apartar una hora en la página (y el aviso al dueño), la
   Agenda del panel y los avisos de citas nuevas en el teléfono del dueño. La hora del navegador queda fija. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const t = (dia, hh, mm) => new Date(dia + "T" + String(hh).padStart(2, "0") + ":" + String(mm || 0).padStart(2, "0") + ":00-04:00").toISOString();
// Una foto chiquita (16×16) para la foto de inspiración
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGO8ZpzDQApgIkn1qIZRDUNKAwCoHAGVHD7WpAAAAABJRU5ErkJggg==", "base64");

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
    nombre: "«unas»: apartar con foto de inspiración (primero la cita; después la foto, con el número de la cita, en eu-ideas)",
    async fn(base) {
      const ctx = await contexto();
      const pasos = [];
      let reserva = null, subida = null;
      await supabase(ctx, ({ url, metodo, cuerpo, req }) => {
        if (url.includes("/rpc/eu_horas_ocupadas")) return { body: [] };
        if (url.includes("/rpc/eu_reservar_cita")) { pasos.push("reservar"); reserva = cuerpo; return { body: JSON.stringify("0b8f6c2e-0000-4000-8000-0000000000aa") }; }
        if (url.includes("/storage/v1/object/eu-ideas/")) {
          pasos.push("foto");
          const cab = req.headers();
          subida = { ruta: url.split("/storage/v1/object/")[1], metodo, tipo: cab["content-type"], upsert: cab["x-upsert"], bytes: (req.postDataBuffer() || Buffer.alloc(0)).length };
          return { body: { Key: "eu-ideas/" + subida.ruta } };
        }
        if (url.includes("/functions/v1/eu-avisos")) return { body: { enviados: 1 } };
        if (url.includes("/rpc/")) return { body: null };
        if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba uñas", plantilla: "unas", contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: new Date().toISOString(), con_marca: true }] };
        return { body: [] };
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.clock.setFixedTime(new Date("2026-11-30T16:10:00-04:00"));
      await p.goto(base + "/t/unas/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      await p.locator('[data-elegir="s1"]').click();
      await p.locator("#dock-reservar").click(); await p.waitForTimeout(600);
      await p.locator("#c-foto").setInputFiles({ name: "idea.png", mimeType: "image/png", buffer: PNG }); await p.waitForTimeout(800);
      afirmar(await p.locator(".foto-propia").count(), "debía mostrar la foto elegida en la hoja");
      await p.locator(".dia:not([disabled])").nth(1).click(); await p.waitForTimeout(200);
      await p.locator(".hora:not([disabled])").first().click();
      await p.fill("#c-nombre", "Mariangel Rivas"); await p.fill("#c-telefono", "0414 555 1234");
      await p.locator("#cita-pie .boton").first().click(); await p.waitForTimeout(1200);
      afirmar(/quedó apartada/i.test(await p.locator(".listo").innerText()), "debía confirmar que la hora quedó apartada");
      igual(pasos, ["reservar", "foto"], "primero se aparta la cita y después se sube la foto");
      igual(reserva.p_datos.foto, "webp", "la cita dice que trae una foto WebP");
      igual(subida.ruta, "eu-ideas/s-1/0b8f6c2e-0000-4000-8000-0000000000aa.webp", "la foto va con el número de la cita");
      igual([subida.metodo, subida.tipo, subida.upsert], ["POST", "image/webp", "false"], "se sube una sola vez, como WebP");
      afirmar(subida.bytes > 0, "la foto llega con su contenido");
      const wa = decodeURIComponent(await p.locator("#cita-pie a.boton.wa").getAttribute("href"));
      afirmar(wa.includes("Subí mi foto de inspiración con la cita"), "el WhatsApp dice que la foto ya va con la cita: " + wa.slice(0, 160));
      sinErrores(errs, "unas");
      await ctx.close();
    },
  },
  {
    nombre: "«maquillaje»: a domicilio con zona y recargo, hora del evento (le recomienda a qué hora empezar) y el traslado apartado",
    async fn(base) {
      const ctx = await contexto();
      let reserva = null;
      await supabase(ctx, ({ url, cuerpo }) => {
        if (url.includes("/rpc/eu_horas_ocupadas")) return { body: [] };
        if (url.includes("/rpc/eu_reservar_cita")) { reserva = cuerpo; return { body: JSON.stringify("0b8f6c2e-0000-4000-8000-0000000000bb") }; }
        if (url.includes("/functions/v1/eu-avisos")) return { body: { enviados: 1 } };
        if (url.includes("/rpc/")) return { body: null };
        if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba maquillaje", plantilla: "maquillaje", contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: new Date().toISOString(), con_marca: true }] };
        return { body: [] };
      });
      const p = await ctx.newPage(), errs = errores(p);
      // Lunes 30 nov, 4:10 pm: con 12 horas de anticipación, la primera hora es el martes 1 dic
      await p.clock.setFixedTime(new Date("2026-11-30T16:10:00-04:00"));
      await p.goto(base + "/t/maquillaje/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      await p.locator('[data-elegir="s3"]').click(); // Glam de noche: $35, 75 minutos
      await p.locator("#dock-reservar").click(); await p.waitForTimeout(600);
      await p.locator(".op-lugar", { hasText: "A domicilio" }).click(); await p.waitForTimeout(200);
      await p.selectOption("#c-zona", "z-2"); // Resto de la ciudad: +$10
      await p.fill("#c-direccion", "Urb. El Viñedo, calle 3, casa 12");
      await p.locator(".dia:not([disabled])").first().click(); await p.waitForTimeout(200);
      await p.selectOption("#c-evento", String(19 * 60)); await p.waitForTimeout(200); // el evento es a las 7:00 pm
      // A domicilio termina 30 minutos antes del evento: 75 minutos de maquillaje → empezar a las 5:00 pm
      const ayuda = await p.locator(".campo.evento + .ayuda-paso").innerText();
      afirmar(/de las 7 pm, te recomendamos empezar a las 5 pm\./.test(ayuda), "debía recomendar empezar a las 5 pm: " + ayuda);
      igual(await p.locator('.hora[aria-pressed="true"]').count(), 1, "la hora recomendada queda elegida");
      await p.fill("#c-nombre", "Andrea Méndez"); await p.fill("#c-telefono", "0414 555 1234");
      await p.locator("#cita-pie .boton").first().click(); await p.waitForTimeout(1000);
      afirmar(/quedó apartada/i.test(await p.locator(".listo").innerText()), "debía confirmar que la hora quedó apartada");
      igual(reserva.p_inicio, "2026-12-01T21:00:00.000Z", "empieza el martes a las 5:00 pm (hora de Caracas)");
      igual((Date.parse(reserva.p_fin) - Date.parse(reserva.p_inicio)) / 60000, 105, "aparta 75 minutos de maquillaje + 30 de traslado");
      const d = reserva.p_datos;
      igual([d.lugar, d.zona, d.recargo, d.direccion, d.evento, d.total, d.minutos, d.abono],
        ["domicilio", "Resto de la ciudad", 10, "Urb. El Viñedo, calle 3, casa 12", "19:00", 45, 105, 13.5], "la cita guarda el domicilio, el evento y el abono (30 %)");
      const [usd10, usdAbono] = await p.evaluate(() => [EU.usd(10), EU.usd(13.5)]);
      const wa = decodeURIComponent(await p.locator("#cita-pie a.boton.wa").getAttribute("href"));
      afirmar(wa.includes("*Lugar:* A domicilio — Resto de la ciudad (+" + usd10 + ")"), "el WhatsApp dice el lugar y el recargo: " + wa.slice(0, 300));
      afirmar(wa.includes("*Mi evento es a las:* 7 pm") && wa.includes("*Abono para apartar:* " + usdAbono), "y la hora del evento y el abono: " + wa.slice(0, 400));
      sinErrores(errs, "maquillaje");
      await ctx.close();
    },
  },
  {
    nombre: "«salon»: servicios de dos áreas en una cita; en «¿Quién te atiende?» solo sale quien hace las dos",
    async fn(base) {
      const ctx = await contexto();
      let reserva = null;
      await supabase(ctx, ({ url, cuerpo }) => {
        if (url.includes("/rpc/eu_horas_ocupadas")) return { body: [] };
        if (url.includes("/rpc/eu_reservar_cita")) { reserva = cuerpo; return { body: JSON.stringify("0b8f6c2e-0000-4000-8000-0000000000cc") }; }
        if (url.includes("/functions/v1/eu-avisos")) return { body: { enviados: 1 } };
        if (url.includes("/rpc/")) return { body: null };
        if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba salón", plantilla: "salon", contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: new Date().toISOString(), con_marca: true }] };
        return { body: [] };
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.clock.setFixedTime(new Date("2026-11-30T16:10:00-04:00"));
      await p.goto(base + "/t/salon/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      await p.locator('[data-elegir="s1"]').first().click(); // Corte de dama (Peluquería): 45 minutos
      await p.locator("#tab-color").click(); await p.waitForTimeout(200);
      await p.locator('[data-elegir="s9"]').first().click(); // Retoque de raíz (Color): 90 minutos
      await p.locator("#dock-reservar").click(); await p.waitForTimeout(600);
      // Carolina hace peluquería y color; Gabriela no hace peluquería y José no hace color
      const quienes = p.locator('[role="group"][aria-label="¿Quién te atiende?"] .opcion');
      igual(await quienes.allInnerTexts(), ["Quien esté libre", "Carolina"], "solo quien hace las dos áreas");
      afirmar(await p.getByText("Solo salen quienes hacen lo que elegiste.").count(), "debía explicar por qué salen menos");
      await quienes.nth(1).click(); await p.waitForTimeout(200);
      await p.locator(".dia:not([disabled])").first().click(); await p.waitForTimeout(200);
      await p.locator(".hora:not([disabled])").first().click();
      await p.fill("#c-nombre", "Rosa Pérez"); await p.fill("#c-telefono", "0414 555 1234");
      await p.locator("#cita-pie .boton").first().click(); await p.waitForTimeout(1000);
      afirmar(/quedó apartada/i.test(await p.locator(".listo").innerText()), "debía confirmar que la hora quedó apartada");
      igual([reserva.p_recurso, reserva.p_recurso_nombre, reserva.p_servicio], ["p-1", "Carolina", "Corte de dama + Retoque de raíz"], "con Carolina, los dos servicios");
      igual((Date.parse(reserva.p_fin) - Date.parse(reserva.p_inicio)) / 60000, 135, "aparta 45 + 90 minutos");
      igual([reserva.p_datos.total, reserva.p_datos.minutos], [32, 135], "total y duración");
      sinErrores(errs, "salon");
      await ctx.close();
    },
  },
  {
    nombre: "Reserva desde un teléfono en otra zona horaria (Madrid): se ve y se aparta la hora del negocio, con horario de verano",
    async fn(base) {
      // El cliente tiene el teléfono en Madrid (5 horas adelante) y los negocios están en Caracas:
      // lunes 30 nov, 4:10 pm en Caracas (9:10 pm en Madrid). El dueño bloqueó de 5:30 a 6:30 pm.
      const ctx = await contexto({ extra: { timezoneId: "Europe/Madrid" } });
      let reserva = null, plantilla = "barberia";
      await supabase(ctx, ({ url, cuerpo }) => {
        if (url.includes("/rpc/eu_horas_ocupadas")) return { body: [{ inicio: t("2026-11-30", 17, 30), fin: t("2026-11-30", 18, 30), recurso: "", bloqueo: true }] };
        if (url.includes("/rpc/eu_reservar_cita")) { reserva = cuerpo; return { body: JSON.stringify("0b8f6c2e-0000-4000-8000-0000000000ee") }; }
        if (url.includes("/functions/v1/eu-avisos")) return { body: { enviados: 1 } };
        if (url.includes("/rpc/")) return { body: null };
        if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba " + plantilla, plantilla, contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: new Date().toISOString(), con_marca: true }] };
        return { body: [] };
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.clock.setFixedTime(new Date("2026-11-30T16:10:00-04:00"));
      await p.goto(base + "/t/barberia/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      await p.locator('[data-elegir="s2"]').click(); // 40 minutos
      await p.locator("[data-agendar]").first().click(); await p.waitForTimeout(700);
      afirmar(!(await p.locator(".dia").first().isDisabled()), "hoy lunes todavía se puede reservar: en Caracas son las 4:10 pm aunque en Madrid sean las 9:10 pm");
      await p.locator(".dia").first().click(); await p.waitForTimeout(200);
      const horas = await p.locator(".hora").evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, " ") + (e.disabled ? "✗" : "")));
      igual(horas.slice(0, 3), ["5:30 pm✗", "6 pm✗", "6:30 pm"], "las horas son las de Caracas y el bloqueo del dueño tapa las suyas");
      await p.locator(".hora:not([disabled])").first().click();
      await p.fill("#c-nombre", "Ana Prueba"); await p.fill("#c-telefono", "0414 555 1234");
      await p.locator("#cita-pie .boton").first().click(); await p.waitForTimeout(900);
      afirmar(/quedó apartada/i.test(await p.locator(".listo").innerText()), "debía confirmar que la hora quedó apartada");
      igual([reserva.p_inicio, reserva.p_fin], ["2026-11-30T22:30:00.000Z", "2026-11-30T23:10:00.000Z"], "se aparta de 6:30 a 7:10 pm de Caracas");
      sinErrores(errs, "barberia");

      // Uñas (el motor de belleza): el martes a las 9 am de Caracas
      plantilla = "unas"; reserva = null;
      await p.goto(base + "/t/unas/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(500);
      await p.locator('[data-elegir="s1"]').click();
      await p.locator("#dock-reservar").click(); await p.waitForTimeout(600);
      await p.locator(".dia:not([disabled])").first().click(); await p.waitForTimeout(200);
      igual((await p.locator(".hora:not([disabled])").first().innerText()).trim(), "9 am", "abre a las 9 am de Caracas");
      await p.locator(".hora:not([disabled])").first().click();
      await p.fill("#c-nombre", "Ana Prueba"); await p.fill("#c-telefono", "0414 555 1234");
      await p.locator("#cita-pie .boton").first().click(); await p.waitForTimeout(900);
      igual(reserva && reserva.p_inicio, "2026-12-01T13:00:00.000Z", "se aparta el martes a las 9 am de Caracas");

      // La hora del negocio con horario de verano: un negocio en España el día que se atrasa la hora (25 oct)
      igual(await p.evaluate(() => { EU.zona = "Europe/Madrid"; return [EU.instante("2026-10-24", 600), EU.instante("2026-10-25", 600), EU.instante("2026-10-25", 60), EU.instante("2027-03-28", 600)].map((x) => new Date(x).toISOString()); }),
        ["2026-10-24T08:00:00.000Z", "2026-10-25T09:00:00.000Z", "2026-10-24T23:00:00.000Z", "2027-03-28T08:00:00.000Z"], "10 am antes y después del cambio de hora");
      sinErrores(errs, "unas");
      await ctx.close();
    },
  },
  {
    nombre: "Panel (salón): la cita trae domicilio, dirección con mapa, hora del evento, diseño, abono y la foto de inspiración",
    async fn(base) {
      const ctx = await contexto();
      const HOY = "2026-12-01", ID = "c9f0a1b2-0000-4000-8000-000000000009";
      const citas = [{ id: ID, sitio_id: "s1", inicio: t(HOY, 15), fin: t(HOY, 17), recurso: "p-1", recurso_nombre: "Carolina", servicio: "Maquillaje social + Peinado de fiesta",
        cliente: "Valentina Ríos", telefono: "04141234567", nota: "",
        datos: { total: 55, minutos: 120, lugar: "domicilio", zona: "Altamira", recargo: 8, direccion: "Av. Luis Roche, Edif. Sol, piso 4", evento: "19:30", diseno: "Francesa con brillo", foto: "webp", abono: 15, pago: "Pago móvil" },
        estado: "pendiente", origen: "pagina" }];
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_citas")) return { body: q.metodo === "GET" ? citas : [] };
        return basePanel(q, "salon");
      });
      const descargas = [];
      await ctx.route(/\/storage\/v1\/object\/authenticated\/eu-ideas\//, (r) => {
        descargas.push({ ruta: decodeURIComponent(r.request().url()).split("/storage/v1/object/authenticated/")[1], sesion: r.request().headers().authorization });
        r.fulfill({ status: 200, contentType: "image/png", body: PNG });
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.clock.setFixedTime(new Date(HOY + "T10:00:00-04:00"));
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await p.locator(".pnl-nav-in button").filter({ hasText: "Agenda" }).first().click(); await p.waitForTimeout(600);
      const fila = p.locator('.cita-fila:has-text("Valentina Ríos")');
      const txt = (await fila.innerText()).replace(/\s+/g, " ");
      const recargo = await p.evaluate(() => EU.usd(8)), abono = await p.evaluate(() => EU.usd(15));
      for (const x of ["Con Carolina", "A domicilio · Altamira · Recargo " + recargo, "Av. Luis Roche, Edif. Sol, piso 4", "Diseño: Francesa con brillo", "Abono " + abono + " · Pago móvil"]) afirmar(txt.includes(x), "falta «" + x + "» en la cita: " + txt);
      afirmar(/Evento a las 7:30/.test(txt), "falta la hora del evento: " + txt);
      igual(await fila.locator("a.cita-dir").getAttribute("href"), "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Av. Luis Roche, Edif. Sol, piso 4"), "la dirección abre el mapa");
      await fila.getByRole("button", { name: "Ver foto de inspiración" }).click(); await p.waitForTimeout(700);
      igual(descargas.map((d) => d.ruta), ["eu-ideas/s1/" + ID + ".webp"], "la foto se pide con el número de la cita");
      igual(descargas[0].sesion, "Bearer x", "con la sesión del dueño (el depósito es privado)");
      afirmar(await p.locator("img.foto-idea").evaluate((img) => img.complete && img.naturalWidth > 0), "se ve la foto");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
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
  {
    nombre: "Panel con el teléfono en otra zona horaria (dueño de viaje en Madrid): la Agenda va con la hora del local",
    async fn(base) {
      // Martes 1 dic, 9:00 pm en Caracas: en Madrid ya es miércoles 2 a las 2:00 am
      const ctx = await contexto({ extra: { timezoneId: "Europe/Madrid" } });
      const HOY = "2026-12-01", MANANA = "2026-12-02";
      const citas = [
        { id: "c1", sitio_id: "s1", inicio: t(HOY, 21, 30), fin: t(HOY, 22), recurso: "", recurso_nombre: "", servicio: "Consulta y evaluación", cliente: "María Pérez", telefono: "04141234567", nota: "", datos: {}, estado: "pendiente", origen: "pagina" },
        { id: "c2", sitio_id: "s1", inicio: t(MANANA, 9), fin: t(MANANA, 9, 45), recurso: "", recurso_nombre: "", servicio: "Limpieza dental", cliente: "José Gómez", telefono: "04121112233", nota: "", datos: {}, estado: "confirmada", origen: "pagina" },
      ];
      const posts = [];
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_citas")) {
          if (q.metodo === "POST") { posts.push(q.cuerpo); return { body: q.cuerpo }; }
          return { body: q.metodo === "GET" && !q.url.includes("fin=lt") ? citas : [] };
        }
        return basePanel(q, "consultorio", { plan: "premium" });
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.clock.setFixedTime(new Date(HOY + "T21:00:00-04:00"));
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      afirmar(/1 cita hoy/.test(await p.locator('section.hoja:has(h2:text-is("Agenda de hoy"))').innerText()), "«Agenda de hoy» cuenta la de las 9:30 pm de hoy en Caracas");
      await p.locator(".pnl-nav-in button").filter({ hasText: "Agenda" }).first().click(); await p.waitForTimeout(600);
      igual(await p.locator(".agenda-dia h2").allInnerTexts(), ["Hoy · martes, 1 de diciembre", "Mañana · miércoles, 2 de diciembre"], "los días son los del local");
      igual(await p.locator(".cita-fila .cita-hora b").allInnerTexts(), ["9:30 pm", "9 am"], "las horas son las del local");
      // Una cita a mano el miércoles a las 10:00 y un bloqueo del sábado entero (abre de 8 am a 12 m)
      await p.getByRole("button", { name: "Agregar una cita" }).click(); await p.waitForTimeout(300);
      igual(await p.locator("#ag-dia").getAttribute("min"), HOY, "se puede agregar desde hoy en Caracas");
      await p.fill("#ag-cliente", "Carlos Díaz"); await p.fill("#ag-dia", MANANA); await p.fill("#ag-hora", "10:00");
      await p.locator('[role=dialog] button:has-text("Agregar a la agenda"), .modal button:has-text("Agregar a la agenda")').first().click(); await p.waitForTimeout(800);
      igual(posts[0] && posts[0][0].inicio, t(MANANA, 10), "la cita se guarda a las 10:00 de Caracas");
      await p.getByRole("button", { name: "Bloquear horas" }).click(); await p.waitForTimeout(300);
      await p.fill("#ag-dia", "2026-12-05"); await p.fill("#ag-hasta-dia", "2026-12-05"); await p.check("#ag-todo");
      await p.locator('[role=dialog] button:has-text("Bloquear"), .modal button:has-text("Bloquear")').last().click(); await p.waitForTimeout(800);
      igual(posts[1] && posts[1].map((b) => [b.inicio, b.fin]), [[t("2026-12-05", 8), t("2026-12-05", 12)]], "el sábado se bloquea de 8 am a 12 m de Caracas");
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
