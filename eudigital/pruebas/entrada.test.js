/* Entrar al panel y cambiar la contraseña con el código. El usuario se entiende aunque la persona escriba
   el nombre del negocio, pegue el enlace de su página o ponga su correo, y el aviso dice qué revisar.
   La base simulada tiene una sola cuenta: alele-makeup.
   También la sesión: una falla pasajera al renovarla no saca al dueño, un token que ya no sirve lo manda
   a entrar (sin abrir el panel a medias) y lo que no alcanzó a guardar queda en el teléfono. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores, seccion } = require("./lib/comun");

const DOMINIO = "@clientes.eudigital.invalid";
const CLAVE = "clave-buena-1", NUEVA = "clave-nueva-22", CODIGO = "K7QM3XHP9TAD";

function cuenta() {
  const S = { entradas: [], libres: [], recuperar: [], clave: CLAVE };
  S.manejar = (q) => {
    if (q.url.includes("/auth/v1/token?grant_type=password")) {
      S.entradas.push(q.cuerpo);
      return q.cuerpo.email === "alele-makeup" + DOMINIO && q.cuerpo.password === S.clave
        ? { body: { access_token: "t", refresh_token: "r", expires_in: 3600, user: { id: "u1", email: q.cuerpo.email } } }
        : { status: 400, body: { code: 400, error_code: "invalid_credentials", msg: "Invalid login credentials" } };
    }
    if (q.url.includes("/rpc/eu_usuario_libre")) {
      // Como la base: «libre» si está bien escrito y ninguna página lo tiene
      S.libres.push(q.cuerpo.p_usuario);
      return { body: /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/.test(q.cuerpo.p_usuario) && q.cuerpo.p_usuario !== "alele-makeup" };
    }
    if (q.url.includes("/rpc/eu_recuperar_clave")) {
      S.recuperar.push(q.cuerpo);
      const ok = q.cuerpo.p_usuario === "alele-makeup" && String(q.cuerpo.p_codigo).replace(/[^A-Za-z0-9]/g, "").toUpperCase() === CODIGO;
      if (ok) S.clave = q.cuerpo.p_clave;
      return { body: ok };
    }
    return basePanel(q, "bodegon");
  };
  return S;
}

async function abrir(base, S, ruta) {
  const ctx = await contexto();
  await supabase(ctx, S.manejar);
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + (ruta || "/panel/"), { waitUntil: "networkidle" });
  await p.waitForSelector("#usuario");
  return { ctx, p, errs };
}
// Envía el formulario y espera el aviso rojo (con el botón ya libre otra vez)
async function enviar(p) {
  await p.locator("form button[type=submit]").click();
  await p.waitForFunction(() => {
    const b = document.querySelector("form button[type=submit]"), e = document.querySelector("p.banda.rojo");
    return b && !b.disabled && e && !e.hidden && e.textContent.trim();
  }, null, { timeout: 8000 });
  return (await p.locator("p.banda.rojo").innerText()).replace(/\s+/g, " ").trim();
}
// En otro idioma el traductor cambia el texto justo después: se espera a que llegue el esperado
async function avisoEs(p, texto) {
  try { await p.waitForFunction((t) => (document.querySelector("p.banda.rojo") || {}).textContent === t, texto, { timeout: 4000 }); }
  catch (_) { igual((await p.locator("p.banda.rojo").textContent()), texto, "aviso"); }
}
// El panel con una sesión guardada en el teléfono (vence en ms desde ahora; negativo = ya vencida).
// Se siembra una sola vez por pestaña, para que recargar no la vuelva a poner.
async function abrirConSesion(base, manejar, sesion) {
  const ctx = await contexto();
  await supabase(ctx, manejar);
  const p = await ctx.newPage(), errs = errores(p);
  await p.addInitScript((s) => {
    if (sessionStorage.getItem("prueba:sembrada")) return;
    sessionStorage.setItem("prueba:sembrada", "1");
    localStorage.setItem("eu:panel", JSON.stringify({ token: s.token, refresco: s.refresco, vence: Date.now() + s.vence, uid: "u1", correo: "prueba@clientes.eudigital.invalid" }));
    localStorage.setItem("eu:pasos:s1", JSON.stringify({ oculto: true }));
  }, sesion);
  await p.goto(base + "/panel/", { waitUntil: "networkidle" });
  return { ctx, p, errs };
}
const DEMASIADOS = { status: 429, body: { code: 429, error_code: "over_request_rate_limit", msg: "Request rate limit reached" } };
const NO_SIRVE = { status: 400, body: { code: 400, error_code: "refresh_token_not_found", msg: "Invalid Refresh Token: Refresh Token Not Found" } };
const renovada = (token, refresco) => ({ body: { access_token: token, refresh_token: refresco, expires_in: 3600, user: { id: "u1", email: "prueba" + DOMINIO } } });
const autorizacion = (q) => q.req.headers().authorization || "";

module.exports = [
  {
    nombre: "Entrar: entiende el nombre del negocio, el enlace pegado y el correo, y dice qué revisar",
    fn: async (base) => {
      const S = cuenta();
      const { ctx, p, errs } = await abrir(base, S);
      try {
        igual(await p.locator("#usuario-ayuda").innerText(), "Es el que sale en el enlace de tu página: tu-usuario.tiendo.store", "la ayuda dice dónde está el usuario");
        igual(await p.locator("#usuario").getAttribute("aria-describedby"), "usuario-ayuda", "el campo apunta a su ayuda");

        igual(await enviar(p), "Escribe tu usuario y tu contraseña.", "vacío");
        igual(S.entradas.length, 0, "vacío no le pregunta a la base");

        await p.fill("#usuario", "Maria@Gmail.com"); await p.fill("#clave", "lo-que-sea");
        igual(await enviar(p), "Tu usuario no es tu correo: es el que sale en el enlace de tu página.", "el correo personal");
        igual(S.entradas[0].email, "maria@gmail.com", "un correo va tal cual");

        await p.fill("#usuario", "Alele Makup");
        igual(await enviar(p), "No hay ninguna página con el usuario «alele-makup». Revísalo en el enlace de tu página.", "un usuario que no existe");
        igual(S.entradas[1].email, "alele-makup" + DOMINIO, "el nombre del negocio se vuelve usuario");
        igual(S.libres, ["alele-makup"], "pregunta si alguna página tiene ese usuario");

        await p.fill("#usuario", "alele-makeup"); await p.fill("#clave", "mala");
        igual(await enviar(p), "El usuario o la contraseña no son correctos.", "la contraseña mala con un usuario que existe");

        await p.fill("#usuario", "https://tiendo.store/?n=alele-makeup&cupon=AMIGO10"); await p.fill("#clave", CLAVE);
        await p.locator("form button[type=submit]").click();
        // Abre el panel (una página recién creada y sin logo abre en la guía «Arma tu página», sin el menú)
        await p.locator(".pnl-nav-in:visible, .guia-pasos:visible").first().waitFor({ timeout: 8000 });
        igual(S.entradas[S.entradas.length - 1].email, "alele-makeup" + DOMINIO, "el enlace pegado se vuelve usuario");
        const guardada = await p.evaluate(() => JSON.parse(localStorage.getItem("eu:panel") || "null"));
        afirmar(guardada && guardada.token === "t" && guardada.uid === "u1", "la sesión queda guardada en el teléfono");
        sinErrores(errs, "la entrada");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Recuperar la contraseña: usa el usuario limpio, avisa si no hay página y entra con la nueva",
    fn: async (base) => {
      const S = cuenta();
      const { ctx, p, errs } = await abrir(base, S);
      try {
        await p.fill("#usuario", "Alele Makeup");
        await p.getByRole("button", { name: "Cámbiala con tu código" }).click();
        await p.waitForSelector("#r-usuario");
        igual(await p.inputValue("#r-usuario"), "alele-makeup", "llega el usuario ya limpio");
        igual(await p.locator("#r-usuario-ayuda").innerText(), "Es el que sale en el enlace de tu página: tu-usuario.tiendo.store", "la ayuda");
        const llenar = async (u, cod) => { await p.fill("#r-usuario", u); await p.fill("#r-codigo", cod); await p.fill("#r-clave", NUEVA); await p.fill("#r-repite", NUEVA); };

        await llenar("maria@gmail.com", "K7QM-3XHP-9TAD");
        igual(await enviar(p), "Tu usuario no es tu correo: es el que sale en el enlace de tu página.", "el correo personal");
        igual(S.recuperar.length, 0, "el correo no gasta uno de los intentos");

        await llenar("   ", "K7QM-3XHP-9TAD");
        igual(await enviar(p), "Escribe tu usuario.", "vacío");

        await llenar("Alele Makup", "K7QM-3XHP-9TAD");
        igual(await enviar(p), "No hay ninguna página con el usuario «alele-makup». Revísalo en el enlace de tu página.", "un usuario que no existe");
        igual(S.recuperar[0].p_usuario, "alele-makup", "manda el usuario limpio");

        await llenar("alele-makeup", "AAAA-BBBB-CCCC");
        igual(await enviar(p), "El usuario o el código no son correctos.", "el código malo");

        await llenar("https://alele-makeup.tiendo.store/", "k7qm-3xhp-9tad");
        await p.locator("form button[type=submit]").click();
        await p.locator(".pnl-nav-in:visible, .guia-pasos:visible").first().waitFor({ timeout: 8000 });
        igual(S.recuperar[S.recuperar.length - 1].p_usuario, "alele-makeup", "el enlace de la página se vuelve usuario");
        const ultima = S.entradas[S.entradas.length - 1];
        igual([ultima.email, ultima.password], ["alele-makeup" + DOMINIO, NUEVA], "entra con la contraseña nueva");
        sinErrores(errs, "recuperar la contraseña");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Entrar en inglés: la ayuda del usuario y los avisos nuevos salen traducidos",
    fn: async (base) => {
      const S = cuenta();
      const { ctx, p, errs } = await abrir(base, S, "/panel/?lang=en");
      try {
        igual(await p.locator("#usuario-ayuda").innerText(), "It's the one in your page's link: your-username.tiendo.store", "la ayuda");
        await p.fill("#usuario", "Alele Makup"); await p.fill("#clave", "x");
        await enviar(p);
        await avisoEs(p, "There's no page with the username “alele-makup”. Check it in your page's link.");
        await p.fill("#usuario", "maria@gmail.com");
        await enviar(p);
        await avisoEs(p, "Your username isn't your email: it's the one in your page's link.");
        sinErrores(errs, "la entrada en inglés");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Sesión (core/api.js): una falla pasajera no la cierra, un token que ya no sirve sí, y se usa la que renovó otra pestaña",
    fn: async (base) => {
      const ctx = await contexto();
      const S = { renovar: [], pedidos: [], alRenovar: () => NO_SIRVE };
      let p = null;
      await supabase(ctx, async (q) => {
        if (q.url.includes("grant_type=refresh_token")) { S.renovar.push(q.cuerpo.refresh_token); return S.alRenovar(q); }
        if (q.url.includes("/rest/v1/")) { S.pedidos.push(autorizacion(q)); return { body: [{ id: "s1" }] }; }
        return { body: [] };
      });
      p = await ctx.newPage();
      const errs = errores(p);
      try {
        await p.goto(base + "/panel/", { waitUntil: "networkidle" });
        const anonima = "Bearer " + await p.evaluate(() => window.EU_CONFIG.supabaseKey);
        // Cada caso: una sesión por vencer guardada en «eu:prueba», un cliente nuevo y una consulta
        const caso = async (exige, alRenovar, otra) => {
          S.renovar = []; S.pedidos = []; S.alRenovar = alRenovar;
          return p.evaluate(async ({ exige, otra }) => {
            localStorage.setItem("eu:prueba", JSON.stringify({ token: "viejo", refresco: "r1", vence: Date.now() + 30000, uid: "u1" }));
            const api = window.EU.crearApi({ llave: "eu:prueba", exigeSesion: exige });
            if (otra) localStorage.setItem("eu:prueba", JSON.stringify(Object.assign({ uid: "u1" }, otra, { vence: Date.now() + 3600e3 })));
            let error = null;
            try { await api.select("eu_sitios", "select=id"); } catch (e) { error = { mensaje: e.message, status: e.status }; }
            return { error, sesion: api.sesion, guardada: JSON.parse(localStorage.getItem("eu:prueba") || "null") };
          }, { exige, otra });
        };

        let r = await caso(true, () => DEMASIADOS);
        igual(r.error, { mensaje: "Demasiados intentos. Espera un minuto y vuelve a intentar.", status: 429 }, "demasiados intentos: avisa");
        igual(S.pedidos.length, 0, "demasiados intentos: no consulta como visitante");
        igual(r.guardada && r.guardada.refresco, "r1", "demasiados intentos: la sesión sigue guardada");

        r = await caso(true, () => ({ status: 503, body: { msg: "upstream" } }));
        igual(r.error, { mensaje: "No hay conexión. Revisa tu internet e intenta de nuevo.", status: 0 }, "servidor caído: avisa");
        igual(r.guardada && r.guardada.refresco, "r1", "servidor caído: la sesión sigue guardada");

        r = await caso(false, () => DEMASIADOS);
        igual(r.error, null, "en el registro (sin exigir sesión) la consulta sigue");
        igual(S.pedidos, [anonima], "y va como visitante");
        igual(r.guardada && r.guardada.refresco, "r1", "sin borrar la sesión");

        r = await caso(true, () => NO_SIRVE);
        igual(r.error, { mensaje: "Tu sesión venció. Vuelve a entrar.", status: 401 }, "token que ya no sirve: hay que entrar");
        igual(S.pedidos.length, 0, "token que ya no sirve: no consulta como visitante");
        igual([r.sesion, r.guardada], [null, null], "token que ya no sirve: la sesión se borra");

        r = await caso(true, () => NO_SIRVE, { token: "otra", refresco: "r2" });
        igual([r.error, S.renovar, S.pedidos], [null, [], ["Bearer otra"]], "otra pestaña ya la renovó: se usa esa sin gastar el token viejo");

        r = await caso(true, async () => {
          await p.evaluate(() => localStorage.setItem("eu:prueba", JSON.stringify({ token: "otra", refresco: "r2", vence: Date.now() + 3600e3, uid: "u1" })));
          return { status: 400, body: { code: 400, error_code: "refresh_token_already_used", msg: "Invalid Refresh Token: Already Used" } };
        });
        igual([r.error, S.pedidos, r.guardada && r.guardada.refresco], [null, ["Bearer otra"], "r2"], "la otra pestaña la renovó mientras tanto: no se borra y se usa esa");

        r = await caso(true, () => renovada("nuevo", "r3"));
        igual([r.error, S.renovar, S.pedidos, r.guardada.refresco], [null, ["r1"], ["Bearer nuevo"], "r3"], "renovación normal");
        sinErrores(errs, "la página");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Sesión en el panel: si el token ya no sirve, vuelve a entrar en vez de abrir el panel a medias",
    fn: async (base) => {
      const S = { visitante: 0 };
      const { ctx, p, errs } = await abrirConSesion(base, (q) => {
        if (q.url.includes("grant_type=refresh_token")) return NO_SIRVE;
        if (q.url.includes("/rest/v1/")) S.visitante++;
        return basePanel(q, "bodegon");
      }, { token: "viejo", refresco: "r1", vence: -1000 });
      try {
        await p.waitForSelector("#usuario", { timeout: 8000 });
        igual(await p.locator("p.banda.rojo").innerText(), "Tu sesión venció. Vuelve a entrar.", "el aviso");
        igual(S.visitante, 0, "no abre el panel como visitante");
        igual(await p.evaluate(() => localStorage.getItem("eu:panel")), null, "la sesión vieja se borró");
        sinErrores(errs, "el panel");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Sesión en el panel: con «demasiados intentos» no saca al dueño y «Intentar de nuevo» abre cuando se puede",
    fn: async (base) => {
      const S = { renovaciones: 0, visitante: 0, conToken: 0 };
      const { ctx, p, errs } = await abrirConSesion(base, (q) => {
        if (q.url.includes("grant_type=refresh_token")) return ++S.renovaciones === 1 ? DEMASIADOS : renovada("nuevo", "r2");
        if (q.url.includes("/rest/v1/")) { if (autorizacion(q) === "Bearer nuevo") S.conToken++; else S.visitante++; }
        return basePanel(q, "bodegon");
      }, { token: "viejo", refresco: "r1", vence: -1000 });
      try {
        await p.getByText("No pudimos abrir tu panel").waitFor({ timeout: 8000 });
        igual(await p.locator(".entrada-hoja p.suave").first().innerText(), "Demasiados intentos. Espera un minuto y vuelve a intentar.", "dice qué pasó");
        igual(S.visitante, 0, "no le pide nada a la base como visitante");
        igual(await p.evaluate(() => JSON.parse(localStorage.getItem("eu:panel")).refresco), "r1", "la sesión sigue guardada");
        await p.getByRole("button", { name: "Intentar de nuevo" }).click();
        await p.waitForSelector(".pnl-nav-in", { timeout: 8000 });
        afirmar(S.conToken > 0, "abre con la sesión renovada");
        igual(S.visitante, 0, "nada como visitante");
        sinErrores(errs, "el panel");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Guardar con la sesión vencida: lleva a entrar con el usuario puesto y, al volver, ofrece recuperar los cambios",
    fn: async (base) => {
      const FIJO = "2026-12-01T10:00:00.000Z"; // la página no cambió en la base mientras tanto
      const S = { viva: true, guardados: [] };
      const ctx = await contexto();
      await supabase(ctx, (q) => {
        if (q.url.includes("grant_type=refresh_token")) return NO_SIRVE;
        if (q.url.includes("grant_type=password")) return q.cuerpo.email === "prueba" + DOMINIO && q.cuerpo.password === CLAVE ? renovada("t2", "r2") : { status: 400, body: { error_code: "invalid_credentials" } };
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") {
          if (!S.viva) return { status: 401, body: { code: "PGRST301", message: "JWT expired" } };
          S.guardados.push(q.cuerpo); return { body: [{ id: "s1", actualizado: FIJO }] };
        }
        const r = basePanel(q, "bodegon", { contenido: { negocio: { whatsapp: "584141234567" }, pedidos: { delivery: 2, gratisDesde: 15 } } });
        if (q.url.includes("eu_sitios") && Array.isArray(r.body) && r.body[0] && r.body[0].actualizado) r.body[0].actualizado = FIJO;
        return r;
      });
      const p = await ctx.newPage(), errs = errores(p);
      try {
        await sesionPanel(p);
        await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
        const entregas = () => seccion(p, /^Entregas y pagos$/);
        await entregas(); await p.waitForTimeout(400);
        const campo = p.getByLabel("Delivery gratis desde");
        await campo.fill("20"); await campo.dispatchEvent("input"); await campo.dispatchEvent("change"); await p.waitForTimeout(300);
        S.viva = false; // el token venció en la base y ya no se puede renovar (por ejemplo, cambiaron la contraseña)
        await p.getByRole("button", { name: "Guardar" }).click();
        await p.waitForSelector("#usuario", { timeout: 8000 });
        igual(await p.locator("p.banda.rojo").innerText(), "Tu sesión venció. Vuelve a entrar: tus cambios quedan guardados en este teléfono.", "el aviso");
        igual(await p.inputValue("#usuario"), "prueba", "el usuario ya está puesto");
        const borrador = await p.evaluate(() => JSON.parse(localStorage.getItem("eu:borrador:s1") || "null"));
        igual(borrador && borrador.c.pedidos.gratisDesde, 20, "el cambio quedó en el teléfono");

        S.viva = true;
        await p.fill("#clave", CLAVE);
        await p.locator("form button[type=submit]").click();
        await p.getByRole("button", { name: "Recuperarlos" }).click({ timeout: 8000 });
        await entregas(); await p.waitForTimeout(400);
        afirmar(/^20([.,]00)?$/.test(await p.getByLabel("Delivery gratis desde").inputValue()), "el cambio volvió al editor");
        await p.getByRole("button", { name: "Guardar" }).click(); await p.waitForTimeout(1000);
        igual(S.guardados.length && S.guardados[S.guardados.length - 1].contenido.pedidos.gratisDesde, 20, "y se guarda");
        sinErrores(errs, "el panel");
      } finally { await ctx.close(); }
    },
  },
  {
    nombre: "Bienvenida del registro: le dice al negocio su usuario para entrar (también en inglés)",
    fn: async (base) => {
      for (const [ruta, texto] of [["/panel/?bienvenida=1", "Para entrar a este panel usa el usuario prueba y tu contraseña."],
        ["/panel/?bienvenida=1&lang=en", "To sign in to this panel, use the username prueba and your password."]]) {
        const ctx = await contexto();
        await supabase(ctx, (q) => basePanel(q, "bodegon"));
        const p = await ctx.newPage(), errs = errores(p);
        try {
          await sesionPanel(p);
          await p.goto(base + ruta, { waitUntil: "networkidle" });
          const linea = p.locator(".bienvenida-usuario");
          await linea.waitFor({ timeout: 8000 });
          await p.waitForFunction((t) => (document.querySelector(".bienvenida-usuario") || {}).textContent === t, texto, { timeout: 4000 }).catch(() => {});
          igual(await linea.textContent(), texto, "la línea del usuario en " + ruta);
          sinErrores(errs, "la bienvenida");
        } finally { await ctx.close(); }
      }
    },
  },
];
