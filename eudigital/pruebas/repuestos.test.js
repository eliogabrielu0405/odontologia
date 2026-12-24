/* Repuestos y lubricantes: el cliente elige su carro (pestaña de la marca y fila del modelo), la página arma el
   cambio de aceite con su viscosidad, litros y filtro, las tablas muestran solo lo que le sirve, el carro queda
   recordado y sale escrito en el pedido de WhatsApp. En el panel, los carros se agrupan por marca y cada
   repuesto marca a qué carros les sirve. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores, seccion } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const hay = (p, sel) => p.evaluate((s) => !!document.querySelector(s), sel);
const tocar = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);

async function abrir(base, contenido, alPedir) {
  const ctx = await contexto();
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (alPedir) alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Repuestos Prueba", plantilla: "repuestos", contenido, actualizado: "2026-12-09", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/repuestos/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}
const mensaje = (url) => decodeURIComponent(new URL(url).searchParams.get("text") || "");
async function enviar(p) {
  await p.evaluate(() => {
    const poner = (s, v) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
    poner("#cliente", "Carlos"); poner("#direccion", "Av. Bolívar, casa 12");
    const r = document.querySelector("#pago input[type=radio]:not([disabled])"); if (r) r.click();
  });
  await p.click("#enviar"); await p.waitForTimeout(800);
}

const alternar = (p) => p.evaluate(() => { const c = [...document.querySelectorAll(".campo")].find((x) => /^Buscar por carro/.test(x.textContent.trim())); c.querySelector("input[type=checkbox]").click(); });

module.exports = [
  {
    nombre: "Repuestos: elegir el Corolla arma el cambio de aceite, filtra las tablas y el carro sale en el pedido",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" }, menu: { carros: true } }, (c) => pedidos.push(c));
      // Sin carro: todo el catálogo, las marcas como pestañas y los modelos de la primera
      afirmar(/^\d+ repuestos$/.test(await texto(p, ".pag-modelo")), "sin carro muestra el catálogo: " + await texto(p, ".pag-modelo"));
      afirmar(await hay(p, '#pestanas [data-marca="Chevrolet"]'), "pestaña de Chevrolet");
      afirmar(await hay(p, '#secciones [data-pid="f2"]'), "sin carro sale el filtro de los Chevrolet");
      // Toyota → Corolla 1.8
      await tocar(p, '[data-marca="Toyota"]'); await p.waitForTimeout(200);
      await tocar(p, '[data-carro="v-corolla"]'); await p.waitForTimeout(700);
      igual(await texto(p, ".pag-modelo"), "Toyota Corolla", "la página del carro");
      igual(await texto(p, ".ac-visc"), "5W-30", "el aceite que lleva");
      afirmar(/4,2 litros/.test(await texto(p, ".aceite")), "los litros: " + await texto(p, ".aceite"));
      afirmar(/\$45\.50/.test(await texto(p, ".ac-total")), "galón + 1 L + filtro = $45.50: " + await texto(p, ".ac-total"));
      afirmar(!(await hay(p, '#secciones [data-pid="f2"]')), "el filtro de los Chevrolet ya no sale");
      afirmar(await hay(p, '#secciones [data-pid="f1"]'), "el filtro FA-101 del Corolla sí");
      afirmar(/El que lleva tu Corolla/.test(await texto(p, '#secciones [data-pid="l1"]')), "marca el aceite 5W-30 como el suyo");
      afirmar(/Para motores que piden 10W-30/.test(await texto(p, '#secciones [data-pid="l2"]')), "el 10W-30 dice para qué motores es");
      // Ver todo y volver
      await tocar(p, "#ver-todo"); await p.waitForTimeout(300);
      afirmar(await hay(p, '#secciones [data-pid="f2"]'), "«Ver todo el catálogo» muestra todo");
      await tocar(p, "#ver-todo"); await p.waitForTimeout(300);
      afirmar(!(await hay(p, '#secciones [data-pid="f2"]')), "y vuelve a lo de su carro");
      // El cambio de aceite completo al pedido
      await tocar(p, "[data-cambio]"); await p.waitForTimeout(300);
      igual(await texto(p, "#cuenta"), "3", "tres líneas: galón, litro y filtro");
      igual(await texto(p, "#total-barra"), "$47.50", "cambio de aceite + delivery");
      // Queda recordado al volver a abrir la página
      await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(700);
      igual(await texto(p, ".pag-modelo"), "Toyota Corolla", "recuerda el carro");
      // Un aceite que no es el suyo: aviso en el pedido
      await tocar(p, '#secciones [data-pid="l2"] [data-tam]'); await p.waitForTimeout(300);
      await tocar(p, "#tam-b [data-mas]"); await p.waitForTimeout(200);
      await tocar(p, "[data-cerrar-tam]"); await p.waitForTimeout(300);
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      afirmar(/Ojo: tu Corolla 1\.8 lleva 5W-30 y en el pedido hay 10W-30/.test(await texto(p, "#mi-carro")), "avisa del aceite equivocado: " + await texto(p, "#mi-carro"));
      await enviar(p);
      afirmar(enviados.length, "no abrió WhatsApp");
      const msj = mensaje(enviados[0]);
      afirmar(msj.includes("*Mi carro:* Toyota Corolla 1.8 (2009-2014)"), "el carro en el mensaje:\n" + msj);
      afirmar(msj.includes("- 1x Filtro de aceite FA-101 - $4.50") || /Filtro de aceite.*\$4\.50/.test(msj), "el filtro en el mensaje:\n" + msj);
      afirmar(pedidos.length === 1, "registra el pedido");
      sinErrores(errs, "la página de repuestos");
      await ctx.close();
    },
  },
  {
    nombre: "Repuestos: un carro que no está en la lista se escribe a mano y va en la pregunta y en el pedido",
    async fn(base) {
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" }, menu: { carros: true } });
      await tocar(p, "#otro-btn"); await p.waitForTimeout(200);
      await p.fill("#otro-txt", "Toyota Terios 1.3 2005");
      await p.press("#otro-txt", "Enter"); await p.waitForTimeout(500);
      igual(await texto(p, ".pag-modelo"), "Toyota Terios 1.3 2005", "la página con su carro");
      afirmar(/para tu Toyota Terios 1\.3 2005/.test(await texto(p, "#pregunta-p")), "la pregunta nombra su carro");
      // Una búsqueda sin resultados pasa a la pregunta
      await tocar(p, "#abrir-buscar"); await p.fill("#buscar", "bomba de gasolina"); await p.waitForTimeout(400);
      afirmar(/No encontramos/.test(await texto(p, "#resultados")), "dice que no lo encontró");
      igual(await p.inputValue("#busco"), "bomba de gasolina", "y lo copia en la pregunta");
      await p.fill("#buscar", "fa-101"); await p.waitForTimeout(400);
      afirmar(await hay(p, '#resultados [data-pid="f1"]'), "busca por código");
      await tocar(p, "#buscar-cerrar"); await p.waitForTimeout(200);
      await tocar(p, '#secciones [data-pid="l7"] [data-mas]'); await p.waitForTimeout(200);
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      await enviar(p);
      afirmar(enviados.length, "no abrió WhatsApp");
      afirmar(mensaje(enviados[0]).includes("*Mi carro:* Toyota Terios 1.3 2005"), "el carro escrito en el mensaje:\n" + mensaje(enviados[0]));
      sinErrores(errs, "la página con un carro escrito a mano");
      await ctx.close();
    },
  },
  {
    nombre: "Panel de repuestos: carros agrupados por marca y los carros de cada repuesto",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "repuestos"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await seccion(p, /^Carros$/); await p.waitForTimeout(500);
      await alternar(p); await p.waitForTimeout(400);
      afirmar(await p.getByText(/^Chevrolet \(3\)$/).first().isVisible(), "el grupo de Chevrolet con sus 3 carros");
      await p.getByText("Corolla", { exact: true }).first().click(); await p.waitForTimeout(400);
      afirmar(await p.getByText("Aceite que lleva").first().isVisible(), "el campo del aceite del carro");
      await p.getByRole("button", { name: "Listo" }).first().click(); await p.waitForTimeout(400);
      await seccion(p, /^Repuestos$/); await p.waitForTimeout(500);
      await p.getByText("Pastillas de freno delanteras", { exact: true }).first().click(); await p.waitForTimeout(400);
      afirmar(await p.getByText("A qué carros les sirve").first().isVisible(), "el campo de los carros del repuesto");
      afirmar(await p.getByText("Toyota Corolla 1.8", { exact: true }).first().isVisible(), "los carros como opciones");
      sinErrores(errs, "el panel de repuestos");
      await ctx.close();
    },
  },
  {
    nombre: "Repuestos: secciones con foto, buscador siempre a la vista, banner editable y sin salirse a 360 px",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, { negocio: { whatsapp: "584141234567" }, portada: { titulo: "Todo para tu camioneta" } });
      igual(await texto(p, "#portada-t"), "Todo para tu camioneta", "el título del banner sale del panel");
      // Cada sección es un cuadro con su foto de fábrica y cuántos repuestos tiene
      const tiles = await p.evaluate(() => [...document.querySelectorAll("#tiles .tile")].map((t) => ({ cat: t.dataset.cat, img: (t.querySelector("img") || {}).getAttribute ? t.querySelector("img").getAttribute("src") : "", txt: t.textContent.replace(/\s+/g, " ").trim() })));
      igual(tiles.length, 9, "nueve secciones");
      afirmar(tiles.every((t) => /\/t\/repuestos\/img\/.+-p\.webp$/.test(t.img)), "todas con foto: " + JSON.stringify(tiles.map((t) => t.img)));
      afirmar(/^Frenos ?6 repuestos$/.test(tiles.find((t) => t.cat === "frenos").txt), "frenos con su cuenta: " + tiles.find((t) => t.cat === "frenos").txt);
      await p.evaluate(() => Promise.all([...document.querySelectorAll("#tiles img")].map((im) => { im.loading = "eager"; return im.decode().catch(() => null); })));
      afirmar(await p.evaluate(() => [...document.querySelectorAll("#tiles img")].every((im) => im.naturalWidth > 0)), "las fotos cargan");
      await p.click('#tiles [data-cat="frenos"]'); await p.waitForTimeout(900);
      afirmar(await p.evaluate(() => { const r = document.getElementById("seccion-frenos").getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight / 2; }), "el cuadro lleva a la tabla de frenos");
      // El buscador queda pegado arriba al bajar
      afirmar(await p.evaluate(() => { const r = document.getElementById("buscar").getBoundingClientRect(); return r.top >= 0 && r.bottom <= 120; }), "el buscador sigue a la vista al bajar");
      await p.fill("#buscar", "fa-101"); await p.waitForTimeout(600);
      afirmar(await p.isVisible("#buscar-cerrar"), "sale el botón para borrar");
      afirmar(await hay(p, '#resultados [data-pid="f1"]') && await p.isHidden("#secciones") && await p.isHidden("#indice"), "solo los resultados");
      await p.click("#buscar-cerrar"); await p.waitForTimeout(300);
      afirmar(await p.isHidden("#resultados") && await p.isVisible("#secciones") && await p.isHidden("#buscar-cerrar"), "borrar vuelve al catálogo");
      // Teléfono chico: nada se sale de lado
      await p.setViewportSize({ width: 360, height: 780 }); await p.waitForTimeout(400);
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
      afirmar(ancho <= 360, "a 360 px la página mide " + ancho);
      sinErrores(errs, "repuestos"); await ctx.close();
    },
  },
  {
    nombre: "Repuestos: de fábrica no hay lista de carros y el cliente escribe el suyo en el pedido",
    async fn(base) {
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" } });
      for (const s of ["#busca", "#promo", ".banner [data-cambiar-carro]"]) afirmar(await p.isHidden(s), "no debe verse " + s);
      afirmar(!(await hay(p, "#secciones .apl")), "ningún repuesto dice a qué carros aplica");
      afirmar(!/elige tu carro/i.test(await p.evaluate(() => document.body.innerText)), "nada pide elegir el carro");
      afirmar(await hay(p, '#secciones [data-pid="f1"]') && await hay(p, '#secciones [data-pid="f2"]'), "sale todo el catálogo");
      afirmar(await p.isVisible("#ver-catalogo"), "el banner lleva a los repuestos");
      igual(await texto(p, '#secciones [data-pid="f1"] .desc'), "Para Corolla, Yaris y Hilux.", "la muestra dice a qué carros les sirve");
      afirmar(await hay(p, "#destacados"), "y lo más pedido");
      for (const w of [360, 720, 1100, 1300]) {
        await p.setViewportSize({ width: w, height: 800 }); await p.waitForTimeout(250);
        const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
        afirmar(ancho <= w, "a " + w + " px la página mide " + ancho);
      }
      await tocar(p, '#secciones [data-pid="f1"] [data-mas]'); await p.waitForTimeout(200);
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      await p.fill("#carro-txt", "Toyota Terios 1.3 2005");
      await tocar(p, '#lineas [data-mas]'); await p.waitForTimeout(200);
      igual(await p.inputValue("#carro-txt"), "Toyota Terios 1.3 2005", "sumar otro no borra el carro escrito");
      await enviar(p);
      afirmar(enviados.length, "no abrió WhatsApp");
      afirmar(mensaje(enviados[0]).includes("*Mi carro:* Toyota Terios 1.3 2005"), "el carro en el mensaje:\n" + mensaje(enviados[0]));
      sinErrores(errs, "repuestos sin carros"); await ctx.close();
    },
  },
  {
    nombre: "Panel de repuestos: apagar «Buscar por carro» esconde la lista y los campos de carros, y prenderlo los devuelve",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "repuestos"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      const grupo = () => p.getByText(/^Chevrolet \(3\)$/).first().isVisible();
      await seccion(p, /^Carros$/); await p.waitForTimeout(500);
      afirmar(!(await grupo()), "apagado de fábrica");
      await alternar(p); await p.waitForTimeout(400);
      afirmar(await grupo(), "prenderlo muestra la lista");
      await alternar(p); await p.waitForTimeout(400);
      afirmar(!(await grupo()), "apagado esconde la lista");
      afirmar(await p.evaluate(() => [...document.querySelectorAll(".hoja")].every((x) => !x.offsetParent || x.innerText.trim())), "no queda un cuadro vacío");
      await seccion(p, /^Repuestos$/); await p.waitForTimeout(500);
      await p.getByText("Pastillas de freno delanteras", { exact: true }).first().click(); await p.waitForTimeout(400);
      for (const t of ["A qué carros les sirve", "Le sirve a cualquier carro", "Para el cambio de aceite"]) afirmar(!(await p.getByText(t, { exact: true }).first().isVisible()), "no pide «" + t + "»");
      await p.getByRole("button", { name: "Listo", exact: true }).first().click(); await p.waitForTimeout(400);
      await seccion(p, /^Carros$/); await p.waitForTimeout(500);
      await alternar(p); await p.waitForTimeout(400);
      afirmar(await grupo(), "prenderlo devuelve la lista completa");
      sinErrores(errs, "el panel de repuestos"); await ctx.close();
    },
  },
];
