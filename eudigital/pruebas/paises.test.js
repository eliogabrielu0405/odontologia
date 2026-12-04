/* Países: el dinero y los teléfonos de cada país, la portada y el registro con el país de quien entra,
   las páginas en la moneda de su negocio y el panel de un negocio de Chile. Los bolívares, la tasa del
   BCV y el Pago Móvil solo salen en Venezuela. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, contexto, supabase, errores, sesionPanel, sesionAdmin, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const PLANTILLAS = fs.readdirSync(path.join(RAIZ, "t")).filter((d) => fs.existsSync(path.join(RAIZ, "t", d, "index.html"))).sort();
// Lo que solo puede salir en Venezuela
const VENEZOLANO = /\bBs\b|bol[íi]var|\bBCV\b|pago m[óo]vil/i;
const venezolano = (t) => (VENEZOLANO.exec(t) || [""])[0];

function catalogos() {
  globalThis.window = globalThis;
  if (!(globalThis.EU_CATALOGOS && globalThis.EU_CATALOGOS.paises)) require(path.join(RAIZ, "core", "catalogos.js"));
  return globalThis.EU_CATALOGOS;
}

// Una página de negocio con su contenido (como en paginas.test.js)
async function abrirNegocio(base, url, contenido) {
  const ctx = await contexto();
  await supabase(ctx, ({ url: u }) => {
    if (u.includes("/rpc/")) return { body: null };
    if (u.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba", plantilla: "sushi", contenido, actualizado: "2026-12-01", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + url, { waitUntil: "networkidle" }); await p.waitForTimeout(900);
  return { ctx, p, errs };
}

module.exports = [
  {
    nombre: "Países: dinero, montos escritos a mano y teléfonos de cada uno (sin navegador)",
    async fn() {
      const K = catalogos();
      igual(K.paises.map((p) => p.id), ["VE", "AR", "CL", "CO", "EC", "SV", "ES", "US", "PA"], "los 9 países");
      igual(K.paises.filter((p) => p.bcv).map((p) => p.id), ["VE"], "solo Venezuela con la tasa del BCV");
      igual([K.dinero(8.5, "VE"), K.dinero(8500, "CL"), K.dinero(1234567, "CO"), K.dinero(8.5, "ES"), K.dinero(1200, "ES"), K.dinero(8, "ES", true), K.dinero(8, "US", true), K.dinero(-3.5, "PA")],
        ["$8.50", "$8.500", "$1.234.567", "8,50 €", "1.200,00 €", "8 €", "$8", "-$3.50"], "montos en la moneda de cada país");
      igual([K.leerDinero("8.500", "CL"), K.leerDinero("8,5", "VE"), K.leerDinero("1.200", "ES"), K.leerDinero("12,50 €", "ES"), K.leerDinero("1,234.56", "US"), K.leerDinero("8.500,00", "AR")],
        [8500, 8.5, 1200, 12.5, 1234.56, 8500], "montos escritos por el dueño");
      igual([K.precioMuestra(8.5, "CL"), K.precioMuestra(8.5, "ES"), K.precioMuestra(4, "AR"), K.precioMuestra(4, "CO"), K.precioMuestra(2, "CL")], [8100, 8.5, 6000, 16000, 1900], "precios de muestra redondeados");
      const tel = [["0414 123 4567", "VE", "584141234567"], ["9 1234 5678", "CL", "56912345678"], ["+56 9 1234 5678", "CL", "56912345678"], ["011 15 2345 6789", "AR", "5491123456789"],
        ["11 2345 6789", "AR", "5491123456789"], ["+54 9 11 2345 6789", "AR", "5491123456789"], ["612 34 56 78", "ES", "34612345678"], ["305 123 4567", "US", "13051234567"],
        ["+1 305 123 4567", "CL", "13051234567"], ["099 123 4567", "EC", "593991234567"], ["6123 4567", "PA", "50761234567"], ["7123 4567", "SV", "50371234567"], ["300 123 4567", "CO", "573001234567"]];
      for (const [t, p, esperado] of tel) igual(K.telefono(t, p), esperado, "WhatsApp «" + t + "» en " + p);
      igual([K.telefonoCompleto("56912345678", "CL"), K.telefonoCompleto("5691234567", "CL"), K.telefonoCompleto("5491123456789", "AR"), K.telefonoCompleto("13051234567", "CL"),
        K.telefonoCompleto("1234567890123456", "US"), K.telefonoCompleto("584141234567", "VE")], [true, false, true, true, false, true], "números completos o con cifras de menos");
      igual([K.telefonoVisible("584141234567"), K.telefonoVisible("56912345678"), K.telefonoVisible("593991234567"), K.telefonoVisible("13051234567")],
        ["0414-1234567", "+56 912345678", "+593 991234567", "+1 3051234567"], "cómo se muestra un WhatsApp");
      igual(["America/Santiago", "Atlantic/Canary", "America/Argentina/Cordoba", "America/Chicago", "America/Indiana/Indianapolis", "Europe/Paris", "America/Caracas"].map(K.paisPorZona),
        ["CL", "ES", "AR", "US", "US", "", "VE"], "país por la zona horaria del teléfono");
      igual([K.zonaDe("US", "America/Chicago"), K.zonaDe("US", "Europe/Madrid"), K.zonaDe("CL", "America/Chicago")], ["America/Chicago", "America/New_York", "America/Santiago"], "zona horaria de un negocio");
      igual([K.textoDelPais("Delivery gratis desde $20", "ES"), K.textoDelPais("Delivery gratis desde $20", "CL"), K.textoDelPais("Pedir la cédula del paciente", "ES"), K.textoDelPais("Pedir la cédula del paciente", "CO"), K.textoDelPais("Precio en dólares", "VE")],
        ["Delivery gratis desde 20 €", "Delivery gratis desde $19.000", "Pedir el documento de identidad del paciente", "Pedir la cédula del paciente", "Precio en dólares"], "textos de ayuda llevados al país");
      for (const p of K.paises.filter((x) => !x.bcv)) {
        const pagos = K.pagosDe(p);
        afirmar(pagos.length >= 3 && pagos.every((m) => !m.bs && !VENEZOLANO.test(m.nombre)), "formas de pago de " + p.id + ": " + pagos.map((m) => m.nombre).join(", "));
      }
    },
  },
  {
    nombre: "Países: los datos de muestra pasan al país y, al cambiarlo, lo que el dueño cambió se queda (sin navegador)",
    async fn() {
      const K = catalogos();
      const P = {
        id: "prueba-paises",
        defaults: { catalogo: { productos: [{ id: "a", precio: 8.5 }, { id: "b", precio: 4 }] }, pedidos: { delivery: 2 }, tasa: { valor: 40, fecha: "2026-11-01" },
          negocio: { ciudad: "Caracas" }, pagos: K.contenidoBase.pagos, info: { texto: "Precios en dólares. Pago Móvil, efectivo, Zelle y punto de venta." } },
        secciones: [{ campos: [{ tipo: "lista", ruta: "catalogo.productos", campos: [{ tipo: "dinero", clave: "precio" }] }] }],
      };
      igual(K.defaultsDelPais(P, P.defaults, "VE"), P.defaults, "Venezuela queda igual");
      const cl = K.defaultsDelPais(P, P.defaults, "CL");
      igual([cl.catalogo.productos.map((x) => x.precio), cl.pedidos.delivery, cl.tasa, cl.negocio.ciudad], [[8100, 3800], 1900, { valor: 0, fecha: "", auto: false }, "Santiago"], "muestra de Chile");
      igual(cl.info.texto, "Precios en pesos chilenos. Transferencia, efectivo y tarjeta.", "textos de muestra con la moneda y los pagos de Chile");
      igual(cl.pagos.map((m) => m.id), ["transferencia", "efectivo", "tarjeta"], "formas de pago de Chile");
      // El dueño cambió el precio del producto «a»; lo demás sigue de fábrica
      const mio = JSON.parse(JSON.stringify(P.defaults));
      mio.catalogo.productos[0].precio = 9;
      const migrado = K.migrarPais(P, mio, "VE", "CL");
      igual(migrado.catalogo.productos.map((x) => x.precio), [9, 3800], "su precio se queda; el de muestra pasa a pesos");
      igual([migrado.pedidos.delivery, migrado.negocio.ciudad, migrado.tasa.valor], [1900, "Santiago", 0], "delivery, ciudad y sin tasa");
      igual(migrado.pagos.map((m) => m.id), ["transferencia", "efectivo", "tarjeta"], "formas de pago de fábrica pasan a las de Chile");
      const vuelta = K.migrarPais(P, migrado, "CL", "VE");
      igual([vuelta.catalogo.productos.map((x) => x.precio), vuelta.pedidos.delivery, vuelta.tasa.valor], [[9, 4], 2, 40], "de vuelta a Venezuela");
    },
  },
  {
    nombre: "Portada: el visitante elige su país; fuera de Venezuela no hay bolívares ni tasa del BCV",
    async fn(base) {
      const ctx = await contexto();
      const tasas = [];
      ctx.on("request", (r) => { if (r.url().includes("/api/tasa")) tasas.push(r.url()); });
      await supabase(ctx, () => ({ body: null }));
      const p = await ctx.newPage(), errs = errores(p);
      await p.goto(base + "/?pais=CL", { waitUntil: "networkidle" }); await p.waitForTimeout(600);
      afirmar(await p.locator("#ld-pais").isVisible(), "se ve «¿Dónde está tu negocio?»");
      igual(await p.locator("#ld-pais-chips input").count(), 9, "los 9 países para elegir");
      igual(await p.locator("#ld-pais-chips input:checked").getAttribute("value"), "CL", "llega con Chile marcado");
      for (const sel of ["#hero-sub", "#boletos", "#ticket", "#pagar-txt", "#ld-pais-nota"]) {
        const t = await p.locator(sel).innerText();
        igual(venezolano(t), "", "en Chile, " + sel + " sin nada de Venezuela");
      }
      afirmar(/US\$/.test(await p.locator("#boletos").innerText()), "los planes en dólares (US$)");
      const ticket = await p.locator("#ticket").innerText();
      afirmar(/\$15\.700/.test(ticket) && /Transferencia/.test(ticket), "pedido de muestra en pesos chilenos: " + ticket.replace(/\s+/g, " "));
      afirmar(await p.locator("#li-tasa").isHidden(), "sin «La tasa del día»");
      afirmar(await p.locator("#nota-bs").isHidden(), "sin la nota de los bolívares");
      afirmar((await p.locator('a[href^="/registro/"]').first().getAttribute("href")).includes("pais=CL"), "el registro llega con el país");
      igual(tasas.length, 0, "no pide la tasa del BCV");
      // Elige España: euros, y lo recuerda al volver
      await p.locator("#ld-pais-chips label").filter({ hasText: "España" }).click(); await p.waitForTimeout(300);
      afirmar(/16,50 €/.test(await p.locator("#ticket").innerText()), "pedido de muestra en euros");
      afirmar(/euros/.test(await p.locator("#hero-sub").innerText()), "el total en euros");
      afirmar((await p.locator('a[href^="/registro/"]').first().getAttribute("href")).includes("pais=ES"), "el registro con España");
      await p.goto(base + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(400);
      igual(await p.locator("#ld-pais-chips input:checked").getAttribute("value"), "ES", "recuerda el país elegido");
      igual(tasas.length, 0, "tampoco pide la tasa en España");
      // Venezuela: dólares y bolívares con la tasa del BCV
      await p.locator("#ld-pais-chips label").filter({ hasText: "Venezuela" }).click(); await p.waitForTimeout(600);
      afirmar(/≈ Bs/.test(await p.locator("#boletos").innerText()), "en Venezuela, los planes también en bolívares");
      afirmar(await p.locator("#li-tasa").isVisible(), "en Venezuela, «La tasa del día»");
      afirmar(/Bs 419,75/.test(await p.locator("#ticket").innerText()), "el pedido de muestra de Venezuela");
      afirmar(tasas.length > 0, "en Venezuela sí pide la tasa");
      sinErrores(errs, "la portada");
      await ctx.close();
    },
  },
  {
    nombre: "Registro: el país elegido, su zona horaria y el WhatsApp con el código del país",
    async fn(base) {
      const ctx = await contexto();
      let alta = null;
      await supabase(ctx, ({ url, cuerpo }) => {
        if (url.includes("/rpc/eu_registrarse")) { alta = cuerpo; return { body: {} }; }
        if (url.includes("eu_usuario_libre")) return { body: true };
        if (url.includes("eu_planes_publicos")) return { body: null };
        if (url.includes("/auth/v1/token")) return { body: { access_token: "x", refresh_token: "y", expires_in: 3600, user: { id: "u1", email: "a@clientes.eudigital.invalid" } } };
        return { body: {} };
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.goto(base + "/registro/?pais=CL", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
      igual(await p.locator("#pais").inputValue(), "CL", "llega con Chile elegido");
      afirmar(await p.locator("#zona").isHidden(), "Chile tiene una sola zona horaria");
      igual(await p.locator("#a-pais").innerText(), "Tu página trabaja en pesos chilenos (CLP). Lo puedes cambiar después.", "nota del país");
      igual(await p.locator("#whatsapp").getAttribute("placeholder"), "Ej: 9 1234 5678", "ejemplo de WhatsApp de Chile");
      igual(venezolano(await p.locator("body").innerText()), "", "sin nada de Venezuela");
      // Cambia a Estados Unidos y elige la zona del centro
      await p.locator("#pais").selectOption("US"); await p.waitForTimeout(200);
      afirmar(await p.locator("#zona").isVisible(), "Estados Unidos pide la zona horaria");
      await p.locator("#zona").selectOption("America/Chicago");
      await p.locator("input[name=plantilla]").first().check({ force: true });
      await p.fill("#nombre", "Tacos Don Pepe"); await p.fill("#usuario", "tacosdonpepe"); await p.fill("#whatsapp", "305 123 456"); await p.fill("#clave", "clave-segura-123");
      await p.waitForTimeout(500);
      await p.getByRole("button", { name: /Crear mi página/ }).click(); await p.waitForTimeout(600);
      igual(alta, null, "con una cifra de menos no se registra");
      afirmar(/305 123 4567/.test(await p.locator("#e-whatsapp").innerText()), "pide el WhatsApp completo con el ejemplo del país");
      await p.fill("#whatsapp", "(305) 123-4567"); await p.waitForTimeout(300);
      await p.getByRole("button", { name: /Crear mi página/ }).click(); await p.waitForTimeout(2500);
      afirmar(alta, "se registró");
      igual([alta.p_pais, alta.p_zona, alta.p_whatsapp], ["US", "America/Chicago", "13051234567"], "país, zona y WhatsApp con el código de Estados Unidos");
      igual(await p.evaluate(() => localStorage.getItem("eu:pais")), "US", "recuerda el país");
      sinErrores(errs, "el registro");
      await ctx.close();
    },
  },
  {
    nombre: "Página de un negocio de Chile y de España: su moneda y su hora, sin bolívares aunque tenga una tasa guardada",
    async fn(base) {
      let x = await abrirNegocio(base, "/t/sushi/?n=prueba", { negocio: { pais: "CL", whatsapp: "56912345678" }, tasa: { valor: 40, fecha: "2026-11-01" } });
      igual(await x.p.evaluate(() => [EU.pais.id, EU.zona, EU.tasa(), EU.bs(10), EU.conMoneda(8100), document.documentElement.dataset.pais]),
        ["CL", "America/Santiago", 0, "", "$8.100 CLP", "CL"], "Chile: pesos, su hora y sin tasa");
      const precio = await x.p.locator(".precio").first().innerText();
      afirmar(/^\$\d{1,3}(\.\d{3})+$/.test(precio.trim()), "precio en pesos chilenos: " + precio);
      igual(venezolano(await x.p.locator("body").innerText()), "", "la página de Chile sin nada de Venezuela");
      sinErrores(x.errs, "la página de Chile"); await x.ctx.close();
      x = await abrirNegocio(base, "/t/sushi/?n=prueba", { negocio: { pais: "ES", zona: "Atlantic/Canary", whatsapp: "34612345678" } });
      igual(await x.p.evaluate(() => [EU.pais.id, EU.zona, EU.tasa(), EU.conMoneda(8.5)]), ["ES", "Atlantic/Canary", 0, "8,50 €"], "España (Canarias): euros");
      afirmar(/€/.test(await x.p.locator(".precio").first().innerText()), "precio en euros");
      igual(venezolano(await x.p.locator("body").innerText()), "", "la página de España sin nada de Venezuela");
      sinErrores(x.errs, "la página de España"); await x.ctx.close();
      // Una página de antes de los países sigue en Venezuela, con bolívares
      x = await abrirNegocio(base, "/t/sushi/?n=prueba", { negocio: { whatsapp: "584141234567" } });
      igual(await x.p.evaluate(() => [EU.pais.id, EU.tasa()]), ["VE", 52.3421], "sin país: Venezuela con la tasa del BCV");
      afirmar(/Bs /.test(await x.p.locator(".precio small").first().innerText()), "precio también en bolívares");
      await x.ctx.close();
    },
  },
  {
    nombre: "Muestras de todas las plantillas en Chile y en España: su moneda, sin bolívares y sin fallas",
    async fn(base) {
      for (const pais of ["CL", "ES"]) {
        const ctx = await contexto();
        await supabase(ctx, () => ({ body: null }));
        for (const id of PLANTILLAS) {
          const p = await ctx.newPage(), errs = errores(p);
          await p.goto(base + "/t/" + id + "/?pais=" + pais, { waitUntil: "networkidle" }); await p.waitForTimeout(400);
          igual(await p.evaluate(() => EU.pais.id), pais, id + ": país de quien mira");
          const texto = await p.locator("body").innerText();
          igual(venezolano(texto), "", id + " en " + pais + " sin nada de Venezuela");
          if (pais === "CL") igual((/\$\d+\.\d{2}(?!\d)/.exec(texto) || [""])[0], "", id + " en Chile sin montos con centavos");
          else afirmar(/\d €/.test(texto), id + " en España con precios en euros");
          sinErrores(errs, id + " en " + pais);
          await p.close();
        }
        await ctx.close();
      }
    },
  },
  {
    nombre: "Panel de un negocio de Chile: sin la tasa del BCV, con «País y moneda» y los montos en pesos",
    async fn(base) {
      const ctx = await contexto();
      const guardados = [];
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") guardados.push(q.cuerpo);
        return basePanel(q, "sushi", { contenido: { negocio: { pais: "CL", whatsapp: "56912345678" }, pedidos: { delivery: 1900 } } });
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      igual(await p.locator(".tasa-campo").count(), 0, "en Chile no hay tasa del BCV");
      igual(await p.evaluate(() => [EU.pais.id, EU.zona]), ["CL", "America/Santiago"], "el panel trabaja con el país del negocio");
      await p.locator(".pnl-nav-in button").filter({ hasText: /^Entregas y pagos$/ }).first().click(); await p.waitForTimeout(500);
      igual(await p.getByLabel("Costo del delivery").inputValue(), "1.900", "el delivery en pesos, con punto de miles");
      igual(venezolano(await p.locator("main").innerText()), "", "«Entregas y pagos» sin nada de Venezuela");
      await p.locator(".pnl-nav-in button").filter({ hasText: /^Mi negocio$/ }).first().click(); await p.waitForTimeout(500);
      afirmar(await p.locator('section.hoja:has(h2:text-is("País y moneda"))').isVisible(), "hoja «País y moneda»");
      const pais = p.getByLabel("País de tu negocio");
      igual(await pais.inputValue(), "CL", "Chile elegido");
      igual(await p.locator("main input[type=tel]").first().inputValue(), "56912345678", "su WhatsApp");
      // Pasa a España: euros, zona horaria y aviso
      await pais.selectOption("ES"); await p.waitForTimeout(500);
      afirmar(/tu página trabaja en euros/.test(await p.locator("body").innerText()), "avisa que ahora trabaja en euros");
      igual(await p.getByLabel("Zona horaria").filter({ visible: true }).inputValue(), "Europe/Madrid", "España pide la zona horaria");
      igual(await p.evaluate(() => EU.pais.id), "ES", "el panel pasa a euros");
      await p.getByRole("button", { name: "Guardar" }).click(); await p.waitForTimeout(1200);
      const ultimo = guardados.filter((c) => c && c.contenido).pop();
      afirmar(ultimo, "guardó la página");
      igual([ultimo.contenido.negocio.pais, ultimo.contenido.negocio.zona], ["ES", "Europe/Madrid"], "guarda el país y la zona");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "Admin: la bandera y el país de cada cliente, «¿De qué país?» y crear un cliente de Chile",
    async fn(base) {
      const ctx = await contexto({ escritorio: true });
      const ahora = Date.now(), hace = (d) => new Date(ahora - d * 86400000).toISOString();
      let creado = null, consulta = "";
      const SITIOS = [
        { id: "s1", slug: "arepasmary", nombre: "Arepas Mary", plantilla: "arepera", estado: "activo", creado: hace(3), actualizado: hace(3), pais: null },
        { id: "s2", slug: "sushichile", nombre: "Sushi Chile", plantilla: "sushi", estado: "activo", creado: hace(2), actualizado: hace(2), pais: "CL" },
        { id: "s3", slug: "tacosmiami", nombre: "Tacos Miami", plantilla: "burgers", estado: "activo", creado: hace(1), actualizado: hace(1), pais: "US" },
      ];
      const CUENTAS = SITIOS.map((s, i) => ({ sitio_id: s.id, origen: "registro", plan: i === 1 ? "basico" : "prueba", ciclo: "mensual", estado: "activa", vence: "2026-12-20", creado: s.creado, idioma: "es", campana: i ? "instagram" : null }));
      await supabase(ctx, ({ url, cuerpo }) => {
        if (url.includes("/rpc/eu_es_admin")) return { body: true };
        if (url.includes("/rpc/eu_admin_crear_cliente")) { creado = cuerpo; return { body: "s9" }; }
        if (url.includes("/rpc/")) return { body: [] };
        if (url.includes("eu_sitios")) { consulta = url; return { body: SITIOS }; }
        if (url.includes("eu_cuentas")) return { body: CUENTAS };
        if (url.includes("eu_ajustes")) return { body: [{ id: "eu", datos: { registroAbierto: true } }] };
        return { body: [] };
      });
      const a = await ctx.newPage(), errs = errores(a);
      await sesionAdmin(a);
      await a.goto(base + "/admin/", { waitUntil: "networkidle" }); await a.waitForTimeout(1200);
      afirmar(consulta.includes("pais:contenido->negocio->>pais"), "trae el país de cada página: " + consulta);
      const porPais = await a.locator('.campanas:has(h3:text-is("¿De qué país? (últimos 30 días)")) tbody').innerText();
      for (const fila of [/🇻🇪 Venezuela\s+1\s+0/, /🇨🇱 Chile\s+1\s+1/, /🇺🇸 Estados Unidos\s+1\s+0/]) afirmar(fila.test(porPais), "registros por país (" + fila + "): " + porPais);
      afirmar(/🇨🇱 sushichile/.test(await a.locator(".ficha").filter({ hasText: "Sushi Chile" }).first().innerText()), "la bandera en la ficha");
      await a.locator(".ficha").filter({ hasText: "Sushi Chile" }).first().click(); await a.waitForTimeout(500);
      afirmar(/País: 🇨🇱 Chile\./.test(await a.locator("body").innerText()), "el país en los datos del cliente");
      await a.keyboard.press("Escape"); await a.waitForTimeout(300);
      // Un cliente nuevo de Chile, con el WhatsApp sin el código del país
      await a.locator(".adm-nav-in button").filter({ hasText: "Nuevo cliente" }).first().click(); await a.waitForTimeout(500);
      await a.getByLabel("Nombre del negocio").fill("Empanadas Santiago");
      await a.getByLabel("País del negocio").selectOption("CL");
      await a.getByLabel("WhatsApp donde recibe los pedidos").fill("9 1234 5678");
      await a.locator(".plantillas .plantilla").first().click();
      await a.getByRole("button", { name: "Crear página" }).click(); await a.waitForTimeout(1200);
      afirmar(creado, "se creó el cliente");
      const neg = creado.p_contenido.negocio;
      igual([neg.pais, neg.zona, neg.whatsapp], ["CL", "America/Santiago", "56912345678"], "con su país, su zona y el WhatsApp con el código de Chile");
      sinErrores(errs, "el admin");
      await ctx.close();
    },
  },
];
