/* Páginas públicas y admin: tasa del BCV, «Hecho con Tiendo», entrada por el subdominio (la portada),
   registro de fallas, portada en dos idiomas y en un teléfono pequeño, registro con campaña e invitación, y la sección Fallas. */
"use strict";
const { RAIZ, contexto, supabase, errores, sesionAdmin, afirmar, igual, sinErrores, sinCortes } = require("./lib/comun");
const fs = require("fs");
const path = require("path");

// Abre una página de negocio con su contenido y lo que devuelve la base
async function abrirNegocio(base, url, contenido, extra, opCtx) {
  const ctx = await contexto(opCtx);
  const consultas = [], pedidos = [], fallas = [];
  await supabase(ctx, ({ url: u, cuerpo }) => {
    if (u.includes("/rpc/eu_registrar_pedido")) { pedidos.push(cuerpo); return { status: 204, body: "" }; }
    if (u.includes("/rpc/eu_reportar_falla")) { fallas.push(cuerpo); return { status: 204, body: "" }; }
    if (u.includes("/rpc/")) return { body: null };
    if (u.includes("eu_sitios")) { consultas.push(u.split("select=")[1].split("&")[0]); return { body: [Object.assign({ id: "s-1", slug: "prueba", nombre: "Prueba", plantilla: "sushi", contenido, actualizado: "2026-12-01" }, extra)] }; }
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + url, { waitUntil: "networkidle" }); await p.waitForTimeout(900);
  return { ctx, p, errs, consultas, pedidos, fallas };
}

module.exports = [
  {
    nombre: "Dirección del negocio: www.tiendo.store/?n= pasa a prueba.tiendo.store y la barra queda sin /t/plantilla ni ?n=",
    fn: async () => {
      const ctx = await contexto();
      // tiendo.store y sus subdominios servidos con los archivos de aquí, como en Vercel
      await ctx.route(/^https:\/\/([a-z0-9-]+\.)?tiendo\.store\//, (r) => {
        let ruta = decodeURIComponent(new URL(r.request().url()).pathname);
        let archivo = path.join(RAIZ, ruta);
        try { if (fs.statSync(archivo).isDirectory()) archivo = path.join(archivo, "index.html"); } catch (_) { /* no existe */ }
        if (!fs.existsSync(archivo)) return r.fulfill({ status: 404, body: "no existe" });
        const ext = path.extname(archivo);
        r.fulfill({ status: 200, contentType: { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp" }[ext] || "application/octet-stream", body: fs.readFileSync(archivo) });
      });
      const pedidas = [];
      await supabase(ctx, ({ url: u }) => {
        if (u.includes("eu_sitios")) { pedidas.push(u); return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba Sushi", plantilla: "sushi", contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: "2026-12-01", con_marca: true, eu_stock: [] }] }; }
        return { body: null };
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.goto("https://www.tiendo.store/?n=Prueba&cupon=AMIGO10#menu", { waitUntil: "networkidle" }); await p.waitForTimeout(900);
      igual(p.url(), "https://prueba.tiendo.store/?cupon=AMIGO10#menu", "la barra muestra el nombre del negocio, con el cupón");
      afirmar(pedidas.some((u) => u.includes("slug=eq.prueba")), "busca el negocio por el subdominio");
      igual(await p.evaluate(() => document.documentElement.dataset.plantilla), "sushi", "abre su plantilla");
      afirmar(/Prueba Sushi/.test(await p.locator("body").innerText()), "con el nombre del negocio");
      afirmar(await p.locator(".eu-hecho").count() === 1, "«Hecho con Tiendo» queda al final");
      igual(await p.evaluate(() => (document.querySelector('link[rel="canonical"]') || {}).href), "https://prueba.tiendo.store/", "para Google, la dirección del negocio");
      // Recargar la dirección limpia vuelve a la misma página
      await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(700);
      igual(p.url(), "https://prueba.tiendo.store/?cupon=AMIGO10#menu", "al recargar sigue igual");
      igual(await p.evaluate(() => document.documentElement.dataset.plantilla), "sushi", "y sigue en la plantilla");
      sinErrores(errs, "dirección del negocio");
      await ctx.close();
    },
  },
  {
    nombre: "Tasa: usa la del BCV, respeta la tasa a mano y, si el BCV no responde, usa la del dueño",
    async fn(base) {
      let x = await abrirNegocio(base, "/t/sushi/?n=prueba", { negocio: { whatsapp: "584141234567" }, tasa: { valor: 40, fecha: "2026-11-01" } }, { con_marca: true, eu_stock: [] });
      igual(await x.p.evaluate(() => EU.tasa()), 52.3421, "tasa automática del BCV");
      afirmar(/Bs 418,74/.test(await x.p.locator(".precio small").first().textContent()), "precio en bolívares con la tasa del BCV");
      sinErrores(x.errs); await x.ctx.close();
      x = await abrirNegocio(base, "/t/sushi/?n=prueba", { negocio: { whatsapp: "584141234567" }, tasa: { valor: 40, fecha: "2026-11-01", auto: false } }, { con_marca: true, eu_stock: [] });
      igual(await x.p.evaluate(() => EU.tasa()), 40, "tasa a mano");
      await x.ctx.close();
      x = await abrirNegocio(base, "/t/sushi/?n=prueba", { negocio: { whatsapp: "584141234567" }, tasa: { valor: 41.5, fecha: "2026-11-01" } }, { con_marca: true, eu_stock: [] }, { tasa: null });
      igual(await x.p.evaluate(() => EU.tasa()), 41.5, "sin BCV: la del dueño");
      await x.ctx.close();
    },
  },
  {
    nombre: "«Hecho con Tiendo»: sale en Básico y prueba, no en Premium",
    async fn(base) {
      for (const [marca, esperado] of [[true, 1], [false, 0]]) {
        const x = await abrirNegocio(base, "/t/pizzeria/?n=prueba", { negocio: { whatsapp: "584141234567" } }, { plantilla: "pizzeria", con_marca: marca, eu_stock: [] });
        igual(await x.p.locator(".eu-hecho").count(), esperado, "pie con con_marca=" + marca);
        if (esperado) igual(await x.p.locator(".eu-hecho a").getAttribute("href"), "https://tiendo.store/?origen=pagina-prueba&ref=prueba", "enlace con el usuario del negocio");
        sinErrores(x.errs); await x.ctx.close();
      }
    },
  },
  {
    nombre: "Entrada por el subdominio (la portada): pasa la marca y el stock a la plantilla en una sola consulta",
    async fn(base) {
      const x = await abrirNegocio(base, "/?n=prueba", { negocio: { whatsapp: "584141234567" } }, { con_marca: false, eu_stock: [{ clave: "catalogo.productos|r1", cantidad: 0 }] });
      await x.p.waitForTimeout(600);
      afirmar(x.p.url().endsWith("/t/sushi/?n=prueba"), "lleva a la plantilla: " + x.p.url());
      igual(x.consultas, ["id,slug,nombre,plantilla,contenido,actualizado,con_marca,eu_stock(clave,cantidad,diario,dia,vence)"], "una sola consulta, completa");
      igual(await x.p.locator(".eu-hecho").count(), 0, "Premium sin la marca");
      afirmar(await x.p.evaluate(() => !!(EU.sitio.c.catalogo.productos.find((i) => i.id === "r1") || {}).agotado), "stock aplicado");
      sinErrores(x.errs); await x.ctx.close();
    },
  },
  {
    nombre: "Enlace de un negocio: antes de abrir su página no baja lo de la portada; las traducciones de la plataforma solo fuera del español",
    async fn(base) {
      // Qué scripts pide cada página (por su Referer), sin contar los de la página a la que salta después
      const scriptsDe = async (pedidos, ruta) => (await Promise.all(pedidos)).filter((x) => {
        try { const ref = new URL(x.ref); return ref.pathname === ruta && /\.js$/.test(new URL(x.url).pathname); } catch (_) { return false; }
      }).map((x) => new URL(x.url).pathname).sort();
      const abrir = async (idioma, url) => {
        const ctx = await contexto({ idioma });
        const pedidos = [];
        ctx.on("request", (r) => pedidos.push(r.headerValue("referer").then((ref) => ({ url: r.url(), ref }))));
        await supabase(ctx, ({ url: u }) => (u.includes("eu_sitios") ? { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba", plantilla: "sushi", contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: "2026-12-01", con_marca: false, eu_stock: [] }] } : { body: null }));
        const p = await ctx.newPage(), errs = errores(p);
        await p.goto(base + url, { waitUntil: "networkidle" }); await p.waitForTimeout(700);
        return { ctx, p, errs, pedidos };
      };
      for (const [idioma, lang] of [["es-VE", "es"], ["en-US", "en"]]) {
        // El cliente abre el enlace del negocio: solo idiomas, config y fallas, que la plantilla también usa
        let x = await abrir(idioma, "/?n=prueba");
        afirmar(x.p.url().endsWith("/t/sushi/?n=prueba"), "lleva a la plantilla: " + x.p.url());
        igual(await scriptsDe(x.pedidos, "/"), ["/core/config.js", "/core/fallas.js", "/core/idiomas.js"], "scripts antes de abrir la página del negocio (" + lang + ")");
        sinErrores(x.errs, "enlace del negocio " + lang); await x.ctx.close();
        // La portada sí baja lo suyo; las traducciones de la plataforma, solo si no está en español
        x = await abrir(idioma, "/");
        const portada = await scriptsDe(x.pedidos, "/");
        igual(portada.includes("/core/idiomas-plataforma.js"), lang !== "es", "traducciones de la plataforma en la portada (" + lang + ")");
        ["/core/medir.js", "/core/catalogos.js", "/t/repuestos/datos.js", "/core/portada.js"].forEach((s) => afirmar(portada.includes(s), "la portada carga " + s));
        afirmar(await x.p.locator("#portada").isVisible(), "la portada se ve");
        afirmar((await x.p.locator("#boletos").innerText()).length > 50, "planes pintados");
        sinErrores(x.errs, "portada " + lang); await x.ctx.close();
        // El registro, igual
        x = await abrir(idioma, "/registro/" + (lang === "es" ? "" : "?lang=" + lang));
        igual((await scriptsDe(x.pedidos, "/registro/")).includes("/core/idiomas-plataforma.js"), lang !== "es", "traducciones de la plataforma en el registro (" + lang + ")");
        sinErrores(x.errs, "registro " + lang); await x.ctx.close();
      }
    },
  },
  {
    nombre: "Fallas: se anotan solas, sin el ruido de la red ni el código que meten otras apps, y sin datos de la dirección",
    async fn(base) {
      const x = await abrirNegocio(base, "/t/sushi/?n=prueba&prueba=Juan+Perez", {}, { con_marca: true, eu_stock: [] });
      // Una falla de la página: un archivo de la página, con su dirección en la pila
      await x.p.route("**/core/falla-de-prueba.js", (r) => r.fulfill({ contentType: "text/javascript",
        body: "setTimeout(function () { var o; o.precio; }, 0); Promise.reject(new Error('Algo raro en una promesa'));" }));
      await x.p.evaluate(() => {
        const s = document.createElement("script");
        s.src = "/core/falla-de-prueba.js";
        document.body.appendChild(s);
        // El código que mete el navegador de otra app: su pila solo dice «<anonymous>»
        setTimeout(() => { window.puenteDeOtraApp.llamar(); }, 0);
        Promise.reject(new TypeError("Failed to fetch"));
        setTimeout(() => { throw new Error("ResizeObserver loop limit exceeded"); }, 20);
        Promise.reject(Object.assign(new Error("Tu sesión venció"), { status: 401 }));
        Promise.reject(new Error("Otra cosa de la app de afuera"));
      });
      await x.p.waitForTimeout(800);
      const msjs = x.fallas.map((f) => f.p_mensaje).sort();
      igual(msjs, ["Algo raro en una promesa", "Uncaught TypeError: Cannot read properties of undefined (reading 'precio')"], "solo las fallas reales");
      x.fallas.forEach((f) => { igual(f.p_url.split("8")[0] !== "", true, "url"); afirmar(!/prueba=/.test(f.p_url), "la dirección no lleva datos: " + f.p_url); igual([f.p_donde, f.p_plantilla, f.p_sitio], ["pagina", "sushi", "s-1"], "dónde pasó"); });
      await x.ctx.close();
    },
  },
  {
    nombre: "Portada en español e inglés, con el botón de WhatsApp y la oferta «Te creamos tu página web gratis»",
    async fn(base) {
      for (const [idioma, titulo] of [["es-VE", "Tu negocio en línea, con los pedidos y las citas directo a tu WhatsApp"], ["en-US", "Your business online, with orders and appointments straight to your WhatsApp"]]) {
        const ctx = await contexto({ idioma });
        await supabase(ctx, () => ({ body: null }));
        const p = await ctx.newPage(), errs = errores(p);
        await p.goto(base + "/" + (idioma === "en-US" ? "?lang=en" : ""), { waitUntil: "networkidle" }); await p.waitForTimeout(600);
        igual(await p.locator("h1").innerText(), titulo, "título");
        afirmar((await p.locator(".ld-flotante").getAttribute("href")).startsWith("https://wa.me/"), "botón flotante de WhatsApp");
        const oferta = p.locator("#armamos");
        igual(await oferta.locator("h2").innerText(), idioma === "en-US" ? "We'll create your website for free" : "Te creamos tu página web gratis", "la oferta");
        igual(await oferta.locator("a").evaluateAll((l) => l.map((a) => a.href.startsWith("https://wa.me/584146428665?text=") && a.href.includes("gratis"))), [true, true], "el botón y el número abren WhatsApp con el mensaje");
        igual((await oferta.locator("[data-wa-visible]").innerText()).trim(), "0414-642-8665", "se ve el número");
        afirmar(/≈ Bs/.test(await p.locator("#boletos").innerText()), "precios de los planes en bolívares");
        sinErrores(errs, "la portada " + idioma);
        await ctx.close();
      }
    },
  },
  {
    nombre: "Portada: «Descargar app» se ve arriba e instala con un toque; donde no se puede, muestra los pasos",
    async fn(base) {
      // 1) Navegador que deja instalar (Android, Chrome): el permiso llega antes de que carguen los scripts
      let ctx = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
      await supabase(ctx, () => ({ body: null }));
      await ctx.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          const e = new Event("beforeinstallprompt", { cancelable: true });
          e.prompt = () => { window.__pidioInstalar = (window.__pidioInstalar || 0) + 1; };
          e.userChoice = Promise.resolve({ outcome: "accepted" });
          dispatchEvent(e);
        });
      });
      let p = await ctx.newPage(); let errs = errores(p);
      await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
      const arriba = p.locator(".ld-cab [data-instalar]");
      afirmar(await arriba.isVisible(), "el botón está en la cabecera");
      igual((await arriba.innerText()).trim(), "Descargar app", "texto del botón");
      const caja = await arriba.boundingBox();
      afirmar(caja.y + caja.height < 140 && caja.width >= 140, "se ve arriba y grande en el teléfono: " + JSON.stringify(caja));
      await arriba.click(); await p.waitForTimeout(400);
      igual(await p.evaluate(() => window.__pidioInstalar || 0), 1, "un toque abre la ventana de instalar del teléfono");
      afirmar(/Busca el ícono de Tiendo/.test(await p.locator(".ld-aviso").innerText()), "avisa que ya quedó instalada");
      igual(await p.locator("#eu-instalar").count(), 0, "no abre la ventana de pasos");
      afirmar(await p.locator(".ld-app-insignia").count() === 1, "también está la insignia debajo del botón de prueba");
      sinErrores(errs, "portada con instalar");
      await ctx.close();
      // 2) iPhone o navegador sin instalación directa: el toque muestra los pasos
      ctx = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
      await supabase(ctx, () => ({ body: null }));
      p = await ctx.newPage(); errs = errores(p);
      await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
      await p.locator(".ld-cab [data-instalar]").click(); await p.waitForTimeout(300);
      afirmar(await p.locator("#eu-instalar").isVisible(), "abre la ventana con los pasos");
      afirmar((await p.locator("#eu-instalar ol li").count()) >= 2, "con los pasos para instalarla");
      sinErrores(errs, "portada sin instalar directo");
      await ctx.close();
    },
  },
  {
    nombre: "Portada y registro en un teléfono de 360 px: nada se sale de lado ni queda cortado en los 4 idiomas, y el idioma se cambia tocando 🌐",
    async fn(base) {
      for (const [idioma, lang] of [["es-VE", ""], ["en-US", "en"], ["pt-BR", "pt"], ["it-IT", "it"]]) {
        // Sin animaciones de entrada, para que todo lo que aparece al bajar ya esté a la vista y se pueda medir
        const ctx = await contexto({ idioma, extra: { viewport: { width: 360, height: 740 }, screen: { width: 360, height: 800 }, reducedMotion: "reduce" } });
        await supabase(ctx, () => ({ body: null }));
        const p = await ctx.newPage(), errs = errores(p);
        const cod = (lang || "es").toUpperCase();
        await p.goto(base + "/registro/" + (lang ? "?lang=" + lang : ""), { waitUntil: "networkidle" }); await p.waitForTimeout(400);
        await sinCortes(p, "el registro en «" + cod + "»");
        igual(await p.locator(".rg-cab .eu-idioma-cod").innerText(), cod, "código del idioma en el selector compacto del registro");
        await p.goto(base + "/" + (lang ? "?lang=" + lang : ""), { waitUntil: "networkidle" }); await p.waitForTimeout(500);
        await sinCortes(p, "la portada en «" + cod + "»");
        igual(await p.locator(".ld-cab .eu-idioma-cod").innerText(), cod, "código del idioma en el selector compacto");
        sinErrores(errs, "la portada y el registro a 360 px en " + idioma);
        if (!lang) {
          // El select va invisible encima del 🌐: al tocarlo sale la lista del teléfono
          const tocado = await p.evaluate(() => { const r = document.querySelector(".ld-cab .eu-idioma-sel").getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return e && e.tagName; });
          igual(tocado, "SELECT", "al tocar el 🌐 se toca la lista de idiomas");
          await Promise.all([p.waitForURL(/lang=en/), p.locator(".ld-cab select").selectOption("en")]);
          await p.waitForLoadState("networkidle");
          igual(await p.locator("h1").innerText(), "Your business online, with orders and appointments straight to your WhatsApp", "cambió a inglés");
        }
        await ctx.close();
      }
    },
  },
  {
    nombre: "Registro: guarda de qué anuncio llegó y quién lo invitó",
    async fn(base) {
      const ctx = await contexto();
      const rpcs = [];
      await supabase(ctx, ({ url, cuerpo }) => {
        if (url.includes("/rpc/")) rpcs.push(url.split("/rpc/")[1].split("?")[0] + (cuerpo && (cuerpo.p_campana || cuerpo.p_ref) ? " " + (cuerpo.p_campana || cuerpo.p_ref) : ""));
        if (url.includes("eu_usuario_libre")) return { body: true };
        if (url.includes("eu_planes_publicos")) return { body: null };
        if (url.includes("/auth/v1/token")) return { body: { access_token: "x", refresh_token: "y", expires_in: 3600, user: { id: "u1", email: "a@clientes.eudigital.invalid" } } };
        return { body: {} };
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.goto(base + "/?origen=instagram&ref=donjuan", { waitUntil: "networkidle" });
      await p.locator('a[href^="/registro/"]').first().click(); await p.waitForURL(/registro/); await p.waitForTimeout(800);
      await p.locator("input[name=plantilla]").first().check({ force: true });
      // La ficha de una plantilla que no es Premium no debe decir «null» donde iría el aviso de Premium
      const ficha = await p.locator(".rg-vista").innerText();
      afirmar(ficha.length > 20 && !/\bnull\b/.test(ficha), "la ficha de la plantilla no dice «null»: " + ficha.slice(0, 90));
      await p.fill("#nombre", "Arepas Mary"); await p.fill("#usuario", "arepasmary"); await p.fill("#whatsapp", "04141234567"); await p.fill("#clave", "clave-segura-123");
      await p.waitForTimeout(500);
      await p.getByRole("button", { name: /Crear mi página/ }).click(); await p.waitForTimeout(2500);
      afirmar(rpcs.includes("eu_registrarse"), "se registró");
      afirmar(rpcs.includes("eu_marcar_campana instagram"), "guarda la campaña: " + rpcs.join(", "));
      afirmar(rpcs.includes("eu_marcar_referido donjuan"), "guarda quién lo invitó: " + rpcs.join(", "));
      sinErrores(errs, "el registro");
      await ctx.close();
    },
  },
  {
    nombre: "Portada: si la red corta catalogos.js se pide otra vez y las plantillas no se rompen; si nunca llega, se dice",
    async fn(base) {
      for (const cortes of [1, 99]) {
        const ctx = await contexto();
        const fallas = [];
        await supabase(ctx, ({ url, cuerpo }) => {
          if (url.includes("/rpc/eu_reportar_falla")) { fallas.push(cuerpo); return { body: null }; }
          return { body: url.includes("/rpc/") ? null : [] };
        });
        let pedidos = 0;
        await ctx.route("**/core/catalogos.js*", (r) => (++pedidos <= cortes ? r.abort("connectionreset") : r.continue()));
        const p = await ctx.newPage();
        const fallasJs = [];
        p.on("pageerror", (e) => fallasJs.push(e.message));
        await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(cortes === 1 ? 1500 : 3500);
        igual(fallasJs, [], "sin fallas de las plantillas (" + cortes + ")");
        igual(fallas.length, 0, "nada en Fallas (" + cortes + ")");
        if (cortes === 1) {
          igual(pedidos, 2, "se pidió otra vez");
          afirmar(await p.locator("#portada").isVisible(), "la portada se ve");
          afirmar(await p.evaluate(() => Object.keys(window.EU_PLANTILLAS || {}).length) >= 22, "con las 22 plantillas");
        } else {
          igual(pedidos, 3, "lo intentó tres veces");
          igual((await p.locator("h1").first().innerText()).trim(), "No pudimos cargar la página", "lo dice");
          afirmar(await p.getByRole("button", { name: "Intentar de nuevo" }).isVisible(), "con Intentar de nuevo");
        }
        await ctx.close();
      }
    },
  },
  {
    nombre: "Página de un negocio: si no baja una parte del código común o quedó una copia vieja, se recarga sola una vez y abre",
    async fn(base) {
      for (const [archivo, como] of [["sitio.js", "corte"], ["catalogos.js", "corte"], ["catalogos.js", "viejo"]]) {
        const ctx = await contexto();
        const fallas = [];
        await supabase(ctx, ({ url, cuerpo }) => {
          if (url.includes("/rpc/eu_reportar_falla")) { fallas.push(cuerpo); return { body: null }; }
          return { body: url.includes("/rpc/") ? null : [] };
        });
        let vez = 0;
        await ctx.route("**/core/" + archivo + "*", async (r) => {
          if (vez++ > 0) return r.continue();
          if (como === "corte") return r.abort("connectionreset");
          const res = await r.fetch();
          return r.fulfill({ response: res, body: (await res.text()) + "\nwindow.EU_CATALOGOS.texturas = undefined;" });
        });
        const p = await ctx.newPage();
        let cargas = 0;
        p.on("framenavigated", (f) => { if (f === p.mainFrame()) cargas++; });
        await p.goto(base + "/t/burgers/", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
        igual(cargas, 2, "se recargó una vez (" + archivo + " " + como + ")");
        afirmar(await p.evaluate(() => !!(window.EU && EU._listo)), "la página arrancó (" + archivo + " " + como + ")");
        igual(fallas.length, 0, "nada en Fallas (" + archivo + " " + como + ")");
        await ctx.close();
      }
    },
  },
  {
    nombre: "Página de un negocio y registro: con una copia vieja guardada en el teléfono baja la nueva sola; si sigue vieja, lo dice en vez de quedar en blanco",
    async fn(base) {
      const http = require("http");
      await Promise.all([["/t/neon/", "guardada"], ["/registro/", "guardada"], ["/t/neon/", "siempre"]].map(async ([ruta, como]) => {
        // Un servidor de paso que entrega la primera vez un catalogos.js viejo que el navegador guarda por un día (sin
        // interceptar la red: Playwright apaga la copia guardada del navegador cuando intercepta)
        let vez = 0;
        const paso = http.createServer(async (q, s) => {
          if (q.url.includes("/rest/v1/")) { s.writeHead(200, { "content-type": "application/json" }); return s.end("null"); }
          const x = await fetch(base + q.url), tipo = { "content-type": x.headers.get("content-type") || "text/plain" };
          if (q.url.startsWith("/core/catalogos.js") && (como === "siempre" || vez++ === 0)) {
            s.writeHead(200, { ...tipo, "cache-control": "public, max-age=86400" });
            return s.end((await x.text()) + "\nwindow.EU_CATALOGOS.texturas = undefined; window.EU_CATALOGOS.pais = undefined;");
          }
          // La base de datos también es este servidor: aquí no hay Supabase simulado y nada debe llegar a la de verdad
          if (q.url.startsWith("/core/config.js")) {
            const texto = (await x.text()).replace(/https:\/\/[a-z0-9]+\.supabase\.co/g, "http://" + q.headers.host);
            s.writeHead(200, { ...tipo, "cache-control": "no-store" }); return s.end(texto);
          }
          s.writeHead(x.status, { ...tipo, "cache-control": "public, max-age=0, must-revalidate" }); s.end(Buffer.from(await x.arrayBuffer()));
        });
        await new Promise((ok) => paso.listen(0, "127.0.0.1", ok));
        const aqui = "http://127.0.0.1:" + paso.address().port, ctx = await contexto(), de = ruta + " " + como;
        await ctx.unrouteAll();
        const p = await ctx.newPage(); let cargas = 0; const fallas = [], deVerdad = [];
        p.on("framenavigated", (f) => { if (f === p.mainFrame()) cargas++; });
        p.on("request", (q) => { if (q.url().includes("supabase.co")) deVerdad.push(q.url()); if (q.url().includes("eu_reportar_falla")) fallas.push(JSON.parse(q.postData())); });
        await p.goto(aqui + ruta, { waitUntil: "load" }).catch(() => { /* la recarga corta la primera visita */ });
        await p.waitForTimeout(3500);
        igual(deVerdad, [], "nada llega a la base de verdad");
        igual(cargas, 2, "se recargó una vez (" + de + ")");
        const aviso = await p.getByRole("button", { name: "Intentar de nuevo" }).count();
        if (como === "guardada") {
          afirmar(await p.evaluate(() => !!EU_CATALOGOS.texturas && typeof EU_CATALOGOS.pais === "function"), "bajó la copia nueva (" + de + ")");
          igual([aviso, fallas.length], [0, 0], "sin aviso y sin fallas (" + de + ")");
        } else {
          igual([aviso, fallas.map((f) => f.p_detalle)], [1, ["catalogos viejo"]], "lo dice y anota una (" + de + ")");
          await p.getByRole("button", { name: "Intentar de nuevo" }).click({ timeout: 3000 }); await p.waitForTimeout(1500);
          igual(cargas, 3, "el botón vuelve a intentar");
        }
        await ctx.close(); paso.close();
      }));
    },
  },
  {
    nombre: "Registro, panel, afiliados y vendedores: si la red corta un archivo común se recargan solos; si tampoco baja, lo dicen y anotan una sola falla",
    async fn(base) {
      const casos = [["registro", 1], ["registro", 99], ["panel", 1], ["panel", 99], ["afiliados", 1], ["vendedores", 1]];
      await Promise.all(casos.map(async ([pag, cortes]) => {
        const ctx = await contexto(), fallas = [], de = pag + " " + cortes;
        await supabase(ctx, ({ url, cuerpo }) => {
          if (url.includes("/rpc/eu_reportar_falla")) { fallas.push(cuerpo); return { body: null }; }
          return { body: url.includes("/rpc/") ? null : [] };
        });
        let vez = 0, cargas = 0;
        const archivo = pag === "vendedores" ? "util.js" : "catalogos.js";
        await ctx.route("**/core/" + archivo + "*", (r) => (vez++ < cortes ? r.abort("connectionreset") : r.continue()));
        const p = await ctx.newPage();
        await p.addInitScript(() => { window.__euFallasLocal = true; });
        p.on("framenavigated", (f) => { if (f === p.mainFrame()) cargas++; });
        await p.goto(base + "/" + pag + "/", { waitUntil: "load" }).catch(() => { /* la recarga corta la primera visita */ });
        await p.waitForTimeout(3000);
        igual(cargas, 2, "se recargó una sola vez (" + de + ")");
        const boton = p.getByRole("button", { name: "Intentar de nuevo" });
        if (cortes === 1) {
          igual([fallas.length, await boton.count()], [0, 0], "nada en Fallas y sin aviso (" + de + ")");
          if (pag === "registro") igual(await p.locator("input[name=plantilla]").count(), 28, "las 28 plantillas para elegir");
        } else {
          igual(fallas.map((f) => [f.p_mensaje, f.p_detalle]), [["No bajó un archivo de la página, ni recargando", "/core/catalogos.js"]], "una sola falla, y clara (" + de + ")");
          afirmar(await boton.isVisible(), "lo dice, con Intentar de nuevo (" + de + ")");
        }
        await ctx.close();
      }));
      // Un bloqueador de anuncios que corta medir.js no molesta a nadie
      const ctx = await contexto(); await supabase(ctx, () => ({ body: null }));
      await ctx.route("**/core/medir.js*", (r) => r.abort());
      const p = await ctx.newPage(); let cargas = 0;
      p.on("framenavigated", (f) => { if (f === p.mainFrame()) cargas++; });
      await p.goto(base + "/registro/", { waitUntil: "load" }); await p.waitForTimeout(800);
      igual([cargas, await p.locator("[role=alert]", { hasText: "No pudimos cargar" }).count()], [1, 0], "sin medir.js abre igual"); await ctx.close();
    },
  },
  {
    nombre: "Registro: una falla técnica de la base sale en palabras claras y se anota en Fallas; los avisos normales se muestran tal cual",
    async fn(base) {
      const ctx = await contexto();
      let respuesta = { status: 400, body: { code: "55000", message: 'record "v_creador" is not assigned yet', details: null, hint: null } };
      const fallas = [];
      await supabase(ctx, ({ url, cuerpo }) => {
        if (url.includes("/rpc/eu_registrarse")) return respuesta;
        if (url.includes("/rpc/eu_reportar_falla")) { fallas.push(cuerpo); return { body: null }; }
        if (url.includes("eu_usuario_libre")) return { body: true };
        if (url.includes("eu_planes_publicos")) return { body: null };
        return { body: {} };
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.goto(base + "/registro/", { waitUntil: "networkidle" });
      await p.locator("input[name=plantilla]").first().check({ force: true });
      await p.fill("#nombre", "Repuestos El Tigre"); await p.fill("#usuario", "repuestoseltigre"); await p.fill("#whatsapp", "04141234567"); await p.fill("#clave", "clave-segura-123");
      await p.waitForTimeout(500);
      const boton = p.getByRole("button", { name: /Crear mi página/ });
      await boton.click(); await p.waitForTimeout(1200);
      const aviso = p.locator("p.banda.rojo[role=alert]");
      const texto = await aviso.innerText();
      afirmar(/falla de nuestro lado/.test(texto), "mensaje claro: " + texto);
      afirmar(!/record|assigned|v_creador/.test(texto), "sin el texto técnico: " + texto);
      igual(fallas.length, 1, "se anotó en Fallas");
      afirmar(/^Registro: record "v_creador"/.test(fallas[0].p_mensaje) && /55000/.test(fallas[0].p_detalle), "con el detalle técnico: " + JSON.stringify(fallas[0]));
      afirmar(!/04141234567|clave-segura/.test(JSON.stringify(fallas[0])), "sin datos de la persona");
      afirmar(await boton.isEnabled(), "se puede intentar de nuevo");
      respuesta = { status: 400, body: { code: "P0001", message: "Ese usuario ya está en uso. Prueba con otro.", details: null, hint: null } };
      await boton.click(); await p.waitForTimeout(1200);
      igual((await aviso.innerText()).trim(), "Ese usuario ya está en uso. Prueba con otro.", "aviso normal tal cual");
      igual(fallas.length, 1, "un aviso normal no se anota como falla");
      sinErrores(errs, "el registro con falla");
      await ctx.close();
    },
  },
  {
    nombre: "Admin: aviso de fallas en el resumen, sección Fallas y «Ya está resuelta»",
    async fn(base) {
      const ctx = await contexto({ escritorio: true });
      const borradas = [], ahora = Date.now();
      const FALLAS = [
        { id: 1, donde: "pagina", plantilla: "sushi", sitio_id: "s1", mensaje: "Cannot read properties of undefined (reading 'precio')", detalle: "TypeError\n    at pintar (https://tiendo.store/t/sushi/app.js:120:15)", url: "https://tiendo.store/t/sushi/?n=prueba", navegador: "Chrome 131 · Android", veces: 14, primera: new Date(ahora - 3 * 86400000).toISOString(), ultima: new Date(ahora - 3600000).toISOString() },
        { id: 2, donde: "panel", plantilla: null, sitio_id: null, mensaje: "Algo raro", detalle: null, url: "https://tiendo.store/panel/", navegador: "Safari 17 · iPhone/iPad", veces: 1, primera: new Date(ahora - 5 * 86400000).toISOString(), ultima: new Date(ahora - 5 * 86400000).toISOString() },
      ];
      await supabase(ctx, ({ url, metodo }) => {
        if (url.includes("/rpc/eu_es_admin")) return { body: true };
        if (url.includes("/rpc/")) return { body: [] };
        if (url.includes("eu_fallas") && metodo === "DELETE") { borradas.push(url.split("eu_fallas?")[1]); return { body: [] }; }
        if (url.includes("eu_fallas")) return { body: FALLAS };
        if (url.includes("eu_sitios")) return { body: [{ id: "s1", slug: "prueba", nombre: "Prueba", plantilla: "sushi", estado: "activo", creado: new Date(ahora - 20 * 86400000).toISOString(), actualizado: new Date().toISOString() }] };
        if (url.includes("eu_ajustes")) return { body: [{ id: "eu", datos: { registroAbierto: true } }] };
        return { body: [] };
      });
      const a = await ctx.newPage(), errs = errores(a);
      await sesionAdmin(a);
      await a.goto(base + "/admin/", { waitUntil: "networkidle" }); await a.waitForTimeout(1200);
      afirmar(/Fallas\s*1/.test(await a.locator(".adm-nav-in").innerText()), "número en la pestaña Fallas");
      afirmar(await a.locator('section.hoja:has-text("1 falla en las últimas 24 horas")').count(), "aviso en el resumen");
      await a.getByRole("button", { name: "Ver las fallas" }).click(); await a.waitForTimeout(500);
      igual(await a.locator(".falla").count(), 2, "dos fallas");
      await a.locator(".falla").first().getByRole("button", { name: "Ya está resuelta" }).click(); await a.waitForTimeout(500);
      igual(borradas, ["id=eq.1"], "se borra la resuelta");
      igual(await a.locator(".falla").count(), 1, "queda una");
      sinErrores(errs, "el admin");
      await ctx.close();
    },
  },
  {
    nombre: "Admin: filtros «Sin editar» y «Abandonadas» en Clientes",
    async fn(base) {
      const ctx = await contexto({ escritorio: true });
      const ahora = Date.now(), dia = 86400000, iso = (ms) => new Date(ms).toISOString();
      const SITIOS = [
        // No la tocó: se registró hace 10 días y no cambió nada → sin editar y abandonada (en prueba)
        { id: "s1", slug: "nada", nombre: "Sin Tocar", plantilla: "sushi", estado: "activo", creado: iso(ahora - 10 * dia), actualizado: iso(ahora - 10 * dia + 30000), logo: null, fotos: 0 },
        // La tocó pero sin logo ni fotos, ayer → sin editar, no abandonada
        { id: "s2", slug: "poco", nombre: "Poco Editada", plantilla: "sushi", estado: "activo", creado: iso(ahora - 3 * dia), actualizado: iso(ahora - dia), logo: "", fotos: 0 },
        // Con logo y fotos, cambiada hoy → ninguna de las dos
        { id: "s3", slug: "lista", nombre: "Bien Armada", plantilla: "sushi", estado: "activo", creado: iso(ahora - 30 * dia), actualizado: iso(ahora - 3600000), logo: "https://x/logo.webp", fotos: 6 },
        // Con fotos pero sin cambios hace 20 días y en prueba → abandonada, no sin editar
        { id: "s4", slug: "vieja", nombre: "Abandonada Vieja", plantilla: "sushi", estado: "activo", creado: iso(ahora - 40 * dia), actualizado: iso(ahora - 20 * dia), logo: "https://x/l.webp", fotos: 3 },
      ];
      await supabase(ctx, ({ url }) => {
        if (url.includes("/rpc/eu_es_admin")) return { body: true };
        if (url.includes("/rpc/")) return { body: [] };
        if (url.includes("eu_sitios")) return { body: SITIOS };
        if (url.includes("eu_cuentas")) return { body: SITIOS.map((x) => ({ sitio_id: x.id, plan: x.id === "s3" ? "basico" : "prueba", vence: iso(ahora + 5 * dia) })) };
        if (url.includes("eu_ajustes")) return { body: [{ id: "eu", datos: { registroAbierto: true } }] };
        return { body: [] };
      });
      const a = await ctx.newPage(), errs = errores(a);
      await sesionAdmin(a);
      await a.goto(base + "/admin/#clientes", { waitUntil: "networkidle" }); await a.waitForTimeout(1200);
      const nombres = () => a.locator(".ficha b").allInnerTexts();
      await a.locator('.chip[data-f="sineditar"]').click(); await a.waitForTimeout(300);
      igual((await nombres()).sort(), ["Poco Editada", "Sin Tocar"], "sin editar");
      afirmar(/Sin editar \(2\)/.test(await a.locator('.chip[data-f="sineditar"]').innerText()), "el número en el botón");
      afirmar(await a.locator('.ficha:has-text("Sin Tocar") .sello:has-text("Sin tocar")').count(), "sello «Sin tocar»");
      afirmar(await a.locator('.ficha:has-text("Poco Editada") .sello:has-text("Poco editada")').count(), "sello «Poco editada»");
      await a.locator('.chip[data-f="abandonadas"]').click(); await a.waitForTimeout(300);
      igual(await nombres(), ["Abandonada Vieja", "Sin Tocar"], "abandonadas, la más vieja primero");
      afirmar(/hace 20 días/.test(await a.locator(".ficha").first().innerText()), "dice hace cuántos días fue el último cambio");
      sinErrores(errs, "el admin");
      await ctx.close();
    },
  },
  {
    nombre: "Admin: actividad de hoy (entraron al panel, cambiaron su página, visitas), la ficha con su última entrada y visitas, y los filtros «Entraron hoy» y «Más visitas»",
    async fn(base) {
      const ctx = await contexto({ escritorio: true });
      // A las 3 de la tarde en Venezuela: «hace 20 minutos» siempre cae hoy, corra la prueba a la hora que corra
      const hoyVE = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Caracas" }).format(new Date());
      const ahora = Date.parse(hoyVE + "T15:00:00-04:00"), dia = 86400000, iso = (ms) => new Date(ms).toISOString();
      const SITIOS = [
        { id: "s1", slug: "activa", nombre: "Entró Hoy", plantilla: "sushi", estado: "activo", creado: iso(ahora - 9 * dia), actualizado: iso(ahora - 5 * 60000), logo: "x", fotos: 4 },
        { id: "s2", slug: "visitada", nombre: "Muy Visitada", plantilla: "sushi", estado: "activo", creado: iso(ahora - 9 * dia), actualizado: iso(ahora - 3 * dia), logo: "x", fotos: 4 },
        { id: "s2b", slug: "visitada-2", nombre: "Segunda de Visitada", plantilla: "sushi", estado: "activo", principal: "s2", creado: iso(ahora - 9 * dia), actualizado: iso(ahora - 4 * dia) },
        { id: "s3", slug: "quieta", nombre: "Sin Visitas", plantilla: "sushi", estado: "activo", creado: iso(ahora - 9 * dia), actualizado: iso(ahora - 6 * dia), logo: "x", fotos: 4 },
      ];
      const ACT = [
        { sitio_id: "s1", ultimo_panel: iso(ahora - 20 * 60000), visitas_hoy: 3, visitas_7: 10, visitas_total: 12 },
        { sitio_id: "s2", ultimo_panel: iso(ahora - 3 * dia), visitas_hoy: 40, visitas_7: 300, visitas_total: 400 },
        { sitio_id: "s2b", ultimo_panel: iso(ahora - 3 * dia), visitas_hoy: 2, visitas_7: 20, visitas_total: 34 },
        { sitio_id: "s3", ultimo_panel: null, visitas_hoy: 0, visitas_7: 0, visitas_total: 0 },
      ];
      await supabase(ctx, ({ url }) => {
        if (url.includes("/rpc/eu_es_admin")) return { body: true };
        if (url.includes("/rpc/eu_admin_actividad")) return { body: ACT };
        if (url.includes("/rpc/")) return { body: [] };
        if (url.includes("eu_sitios")) return { body: SITIOS };
        if (url.includes("eu_cuentas")) return { body: SITIOS.map((x) => ({ sitio_id: x.id, plan: "basico", vence: iso(ahora + 20 * dia) })) };
        if (url.includes("eu_ajustes")) return { body: [{ id: "eu", datos: { registroAbierto: true } }] };
        return { body: [] };
      });
      const a = await ctx.newPage(), errs = errores(a);
      await a.clock.setFixedTime(new Date(ahora));
      await sesionAdmin(a);
      await a.goto(base + "/admin/", { waitUntil: "networkidle" }); await a.waitForTimeout(1200);
      const act = a.locator("section.hoja", { has: a.locator("h2", { hasText: "Actividad de hoy" }) });
      afirmar(await act.count(), "sale «Actividad de hoy» en el resumen");
      const txt = await act.innerText();
      afirmar(/1\s*Entraron al panel/.test(txt), "1 entró hoy: " + txt);
      afirmar(/1\s*Cambiaron su página/.test(txt), "1 cambió hoy");
      afirmar(/45\s*Visitas a todas las páginas/.test(txt), "visitas de hoy de todas las páginas (3 + 40 + 2)");
      afirmar(/Más visitadas hoy: Muy Visitada \(42\), Entró Hoy \(3\)/.test(txt), "las más visitadas, sumando las páginas de la cuenta: " + txt);
      afirmar(/Entró al panel: hace 20 minutos/.test(txt), "la ficha dice cuándo entró");
      afirmar(/Último cambio: hace 5 minutos/.test(txt), "y cuándo cambió su página");
      afirmar(/Visitas: 3 hoy, 10 en 7 días, 12 visitas en total/.test(txt), "y sus visitas");
      await a.locator(".adm-nav-in button", { hasText: "Clientes" }).click(); await a.waitForTimeout(300);
      const nombres = () => a.locator(".ficha > span:first-child > b").allInnerTexts();
      await a.locator('.chip[data-f="entraronhoy"]').click(); await a.waitForTimeout(300);
      igual(await nombres(), ["Entró Hoy"], "«Entraron hoy»");
      afirmar(/Entraron hoy \(1\)/.test(await a.locator('.chip[data-f="entraronhoy"]').innerText()), "con su número");
      await a.locator('.chip[data-f="visitas"]').click(); await a.waitForTimeout(300);
      igual(await nombres(), ["Muy Visitada", "Entró Hoy"], "«Más visitas», de más a menos y sin las que no tienen");
      const muy = await a.locator(".ficha").first().innerText();
      afirmar(/434 visitas en total/.test(muy), "la cuenta suma sus dos páginas: " + muy);
      afirmar(/Entró al panel: hace 3 días/.test(muy), "hace 3 días");
      await a.locator('.chip[data-f="todos"]').click(); await a.waitForTimeout(300);
      afirmar(/Entró al panel: nunca/.test(await a.locator('.ficha:has-text("Sin Visitas")').innerText()), "la que nunca entró dice «nunca»");
      sinErrores(errs, "el admin");
      await ctx.close();
    },
  },
];
