/* Motos: el mostrador de repuestos. «¿Qué moto tienes?» deja solo lo que le sirve a esa moto (y se recuerda),
   las secciones filtran, el buscador encuentra por código, la ficha pasa las fotos y dice a qué motos les sirve,
   lo agotado no se pide, y el pedido llega por WhatsApp con la moto del cliente. En el panel: motos, repuestos y
   servicios con fotos del taller. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
const enTienda = (p) => p.evaluate(() => [...document.querySelectorAll("#lista .pieza[data-pid]")].map((e) => e.dataset.pid));

async function abrir(base, contenido, alPedir, ancho) {
  const ctx = await contexto(ancho ? { extra: { viewport: { width: ancho, height: 780 } } } : undefined);
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (alPedir) alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Motopartes Prueba", plantilla: "motos", contenido, actualizado: "2026-12-12", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/motos/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}
const mensaje = (url) => decodeURIComponent(new URL(url).searchParams.get("text") || "");

module.exports = [
  {
    nombre: "Motos: «¿Qué moto tienes?» filtra, secciones, buscador por código, ficha con fotos, agotado y pedido con la moto",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" } }, (c) => pedidos.push(c), 360);
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      const todo = await enTienda(p);
      igual(todo.length, 13, "están los 13 repuestos");
      igual(todo.slice(0, 4).join(), "p1,p3,p5,p8", "lo más pedido va primero");
      igual(todo[todo.length - 1], "p12", "lo agotado va al final");
      afirmar(await p.evaluate(() => document.querySelector('#lista [data-ctl="p12"] button').disabled), "lo agotado no se puede pedir");
      igual(await texto(p, "#tienda-n"), "12 disponibles", "cuenta lo disponible");
      // La moto del cliente
      await p.selectOption("#moto", "m1"); await p.waitForTimeout(500);
      const m1 = await enTienda(p);
      igual(m1.length, 10, "con la Bera SBR 150 quedan 10 (5 suyos y 5 para cualquier moto)");
      afirmar(!m1.includes("p4") && !m1.includes("p13"), "no salen los que no le sirven");
      igual(await texto(p, "#tienda-n"), "9 disponibles para Bera SBR 150", "cuenta lo de su moto");
      afirmar(await p.evaluate(() => document.querySelector("#placa").classList.contains("elegida")), "la placa queda marcada");
      igual(await texto(p, '#lista .pieza[data-pid="p1"] .sirve'), "Le sirve a tu moto", "la tarjeta lo dice");
      igual(await p.inputValue("#pregunta-moto"), "Bera SBR 150", "la moto pasa a «¿No ves tu repuesto?»");
      // Sección encima de la moto
      await tocar(p, '.cat[data-cat="frenos"]'); await p.waitForTimeout(300);
      igual((await enTienda(p)).sort().join(), "p1,p2", "Frenos de la Bera: pastillas y disco");
      igual(await p.locator("#filtros .filtro").count(), 2, "dos filtros que se pueden quitar");
      await tocar(p, '#filtros [data-quitar="cat"]'); await p.waitForTimeout(300);
      igual((await enTienda(p)).length, 10, "quitar la sección deja la moto");
      // Buscador por código
      await p.fill("#buscar", "ka-428"); await p.waitForTimeout(500);
      igual((await enTienda(p)).join(), "p3", "encuentra el kit por su código");
      await p.fill("#buscar", "zzz nada"); await p.waitForTimeout(500);
      afirmar(/No encontramos/.test(await texto(p, "#lista")), "dice que no lo encontró");
      igual(await p.inputValue("#busco"), "zzz nada", "lo buscado pasa a «¿No ves tu repuesto?»");
      await tocar(p, "#buscar-cerrar"); await p.waitForTimeout(300);
      // Ficha con dos fotos
      await tocar(p, '#lista [data-ver="p3"]'); await p.waitForTimeout(500);
      afirmar(await p.isVisible("#hoja-cosa"), "se abre la ficha");
      igual(await p.evaluate(() => document.querySelectorAll("#fotos figure").length), 2, "las dos fotos");
      await tocar(p, ".gal-sig"); await p.waitForTimeout(900);
      igual(await texto(p, "#gal-cuenta"), "2 / 2", "la flecha pasa a la segunda");
      afirmar(/Código\s*KA-428/.test(await texto(p, ".detalles")), "el código en los detalles");
      afirmar(/Bera SBR 150, Empire Keeway Horse 150, Suzuki GN 125, Haojue DK 150/.test(await texto(p, ".compat")), "a qué motos les sirve");
      await tocar(p, '#cosa-b [data-mas="p3"]'); await p.waitForTimeout(200);
      await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      afirmar(await p.isHidden("#hoja-cosa"), "Escape cierra la ficha");
      // Otro repuesto y el pedido
      await tocar(p, '#lista [data-mas="p1"]'); await p.waitForTimeout(200);
      igual(await texto(p, "#cuenta"), "2", "dos repuestos en el pedido");
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      afirmar(/Para tu moto: Bera SBR 150/.test(await texto(p, "#para-moto")), "la hoja muestra su moto");
      await p.evaluate(() => {
        const poner = (s, v) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
        poner("#cliente", "Carlos"); poner("#direccion", "Calle 5, casa 3");
        const r = document.querySelector("#pago input[type=radio]:not([disabled])"); if (r) r.click();
      });
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length >= 1, "abrió WhatsApp");
      const m = mensaje(enviados[enviados.length - 1]);
      afirmar(/Para mi moto:\*? Bera SBR 150/.test(m), "la moto en el mensaje: " + m);
      afirmar(/1x Kit de arrastre 428 \(cadena, piñón y corona\) \(KA-428\) - \$32/.test(m), "el kit con su código");
      afirmar(/1x Pastillas de freno delanteras \(PF-150\) - \$9/.test(m), "las pastillas");
      afirmar(/Total a pagar:\*? \$43/.test(m), "el total con delivery: " + m);
      igual(pedidos.length, 1, "se registró el pedido");
      afirmar(await p.isVisible("#pedido-listo"), "pantalla de listo");
      // La moto se recuerda al volver
      await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(600);
      igual(await p.inputValue("#moto"), "m1", "recuerda la moto");
      igual((await enTienda(p)).length, 10, "y vuelve filtrada");
      sinErrores(errs, "la página de motos");
      await ctx.close();
    },
  },
  {
    nombre: "Motos: títulos y foto propios, sin servicios ni galería, sin buscador",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, { menu: { buscador: false }, servicios: [], taller: { fotos: [] },
        portada: { foto: "/t/motos/img/taller-g.webp", titulo: "Repuestos Yamaha", titulo2: "" } });
      afirmar(await p.isHidden("#buscador"), "sin buscador");
      igual(await texto(p, "#portada-t"), "Repuestos Yamaha", "el título del dueño, sin segunda línea");
      igual(await p.getAttribute("#portada-img", "src"), "/t/motos/img/taller-g.webp", "la foto propia en la portada");
      afirmar(await p.isHidden("#servicios") && await p.isHidden("#nav-servicios"), "sin servicios no sale la sección ni el enlace");
      afirmar(await p.isHidden("#galeria-sec") && await p.isHidden("#nav-galeria"), "sin fotos no sale la galería");
      sinErrores(errs, "motos con ajustes");
      await ctx.close();
    },
  },
  {
    nombre: "Panel de motos: motos, repuestos por sección con fotos y a qué motos les sirve, servicios y fotos",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "motos"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      const ir = async (t) => { await p.locator(".pnl-nav-in button").filter({ hasText: new RegExp("^" + t + "$") }).first().click(); await p.waitForTimeout(500); };
      await ir("Motos");
      afirmar(await p.getByText("Bera SBR 150", { exact: true }).first().isVisible(), "la lista de motos");
      await ir("Servicios y fotos");
      afirmar(await p.getByText("Fotos del local o del taller").first().isVisible(), "las fotos del taller");
      await ir("Repuestos");
      afirmar(await p.getByText(/^Motor y aceite \(4\)$/).first().isVisible(), "los repuestos agrupados por sección");
      await p.getByText("Kit de arrastre 428 (cadena, piñón y corona)", { exact: true }).first().click(); await p.waitForTimeout(400);
      igual(await p.locator(".fotos-rejilla .foto-mini").count(), 2, "las dos fotos del kit");
      afirmar(await p.getByText("A qué motos les sirve").first().isVisible(), "el campo de motos");
      afirmar(await p.getByText("Código o referencia (opcional)").first().isVisible(), "el código");
      sinErrores(errs, "el panel de motos");
      await ctx.close();
    },
  },
];
