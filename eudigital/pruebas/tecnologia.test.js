/* Tecnología y celulares: arriba ruedan las marcas; el cliente toca la suya y la pared se queda con los equipos
   de esa marca y los forros, vidrios y cargadores que le sirven (y lo que le sirve a cualquiera). El color que
   toca pinta el dibujo del teléfono, la capacidad se elige en la hoja del equipo, y la marca queda recordada y
   sale escrita en el pedido de WhatsApp. El servicio técnico se cotiza con una orden de servicio. En el panel,
   cada producto marca de qué marca es o a cuáles les sirve. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const hay = (p, sel) => p.evaluate((s) => !!document.querySelector(s), sel);
const tocar = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
const enPared = (p) => p.evaluate(() => [...new Set([...document.querySelectorAll("#secciones .prod[data-pid]")].map((e) => e.dataset.pid))]);

async function abrir(base, contenido, alPedir, url) {
  const ctx = await contexto();
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (alPedir) alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Celulares Prueba", plantilla: "tecnologia", contenido, actualizado: "2026-12-11", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + (url || "/t/tecnologia/?n=prueba"), { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}
const mensaje = (url) => decodeURIComponent(new URL(url).searchParams.get("text") || "");

module.exports = [
  {
    nombre: "Tecnología: tocar Samsung deja solo lo que le sirve, el color pinta el teléfono y la marca sale en el pedido",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" } }, (c) => pedidos.push(c));
      // Sin marca: «Lo más buscado» y toda la pared
      afirmar(await hay(p, '#secciones [data-pid="c4"]'), "sin marca sale el iPhone 15");
      afirmar(/Lo más buscado/.test(await texto(p, "#secciones")), "la fila de destacados");
      igual(await p.evaluate(() => document.querySelectorAll('#marcas .copia .placa[aria-hidden="true"][tabindex="-1"]').length > 0), true, "la copia del rodante no se lee ni se enfoca");
      // Samsung
      await tocar(p, '#marcas .placa[data-marca="samsung"]:not([tabindex])'); await p.waitForTimeout(600);
      afirmar(/Lo que le sirve a tu Samsung/.test(await texto(p, "#elegida")), "la tira de la marca elegida: " + await texto(p, "#elegida"));
      igual(await p.evaluate(() => document.querySelector('#marcas .placa[data-marca="samsung"]').getAttribute("aria-pressed")), "true", "la placa queda marcada");
      const pids = await enPared(p);
      afirmar(pids.includes("c1") && pids.includes("f1"), "el Galaxy A15 y su forro: " + pids);
      afirmar(!pids.includes("c4") && !pids.includes("f2") && !pids.includes("k2"), "nada que sea solo de iPhone: " + pids);
      afirmar(pids.includes("f5") && pids.includes("k1"), "lo que le sirve a cualquiera y el cargador tipo C: " + pids);
      afirmar(!/Lo más buscado/.test(await texto(p, "#secciones")), "con marca no salen los destacados");
      igual(await hay(p, "#vista-marcas.rodando"), false, "con una marca elegida las placas no ruedan");
      // El color pinta el dibujo del teléfono
      await p.evaluate(() => document.querySelector('#secciones .prod[data-pid="c1"] [data-punto="c1"][data-col="amarillo"]').click()); await p.waitForTimeout(200);
      igual(await p.evaluate(() => document.querySelector('#secciones [data-img="c1"] svg').style.getPropertyValue("--cuerpo").toUpperCase()), "#EFE3A0", "el teléfono en amarillo claro");
      // Hoja del equipo: el color elegido ya viene marcado; 256 GB al pedido
      await tocar(p, '#secciones [data-elegir="c1"]'); await p.waitForTimeout(500);
      igual(await p.evaluate(() => (document.querySelector('#hoja-tam input[name="color-eq"]:checked') || {}).value), "amarillo", "la hoja trae el color que tocó");
      await tocar(p, '#tam-b [data-mas="c1"][data-ver="256 GB"]'); await p.waitForTimeout(250);
      await tocar(p, "[data-cerrar-tam]"); await p.waitForTimeout(300);
      afirmar(/\$202\.00/.test(await texto(p, "#ver-pedido")), "la barra con el total ($199 + delivery $3): " + await texto(p, "#ver-pedido"));
      // Queda recordada al volver
      await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(800);
      afirmar(/Samsung/.test(await texto(p, "#elegida")), "recuerda la marca");
      // «Ver todas las marcas» devuelve la pared completa
      await tocar(p, '#elegida [data-marca=""]'); await p.waitForTimeout(500);
      afirmar((await enPared(p)).includes("c4"), "vuelve todo el catálogo");
      await tocar(p, '#marcas .placa[data-marca="samsung"]:not([tabindex])'); await p.waitForTimeout(500);
      // El pedido: el carrito sigue ahí y la marca va escrita
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      await p.evaluate(() => {
        const poner = (s, v) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
        poner("#cliente", "Carlos"); poner("#direccion", "Av. Bolívar, casa 12"); poner("#para-tel", "Galaxy A15");
        const r = document.querySelector("#pago input[type=radio]:not([disabled])"); if (r) r.click();
      });
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length, "no abrió WhatsApp");
      const msj = mensaje(enviados[0]);
      afirmar(msj.includes("*Para mi teléfono:* Galaxy A15"), "el teléfono en el mensaje:\n" + msj);
      afirmar(/1x Samsung Galaxy A15 256 GB, Amarillo claro .*\$199\.00/.test(msj), "capacidad y color en el mensaje:\n" + msj);
      igual(pedidos.length, 1, "registra el pedido");
      igual(pedidos[0].p_items[0].nombre, "Samsung Galaxy A15 256 GB, Amarillo claro", "el producto registrado");
      sinErrores(errs, "la página de tecnología");
      await ctx.close();
    },
  },
  {
    nombre: "Tecnología: las marcas ruedan solas, se detienen al tocarlas y el dueño puede dejarlas quietas",
    async fn(base) {
      let x = await abrir(base, { negocio: { whatsapp: "584141234567" } });
      await x.p.waitForTimeout(1600);
      igual(await hay(x.p, "#vista-marcas.rodando"), true, "ruedan al abrir");
      await x.p.dispatchEvent("#vista-marcas", "pointerdown"); await x.p.waitForTimeout(200);
      igual(await hay(x.p, "#vista-marcas.rodando"), false, "se detienen al tocarlas");
      sinErrores(x.errs, "el rodante"); await x.ctx.close();
      x = await abrir(base, { negocio: { whatsapp: "584141234567" }, menu: { rodar: false } });
      await x.p.waitForTimeout(2200);
      igual(await hay(x.p, "#vista-marcas.rodando"), false, "con «Las marcas ruedan solas» apagado no ruedan");
      igual(await x.p.evaluate(() => document.querySelectorAll("#marcas .copia").length), 0, "y no hay copia");
      sinErrores(x.errs, "el rodante quieto"); await x.ctx.close();
    },
  },
  {
    nombre: "Tecnología: «Cotizar» llena la orden de servicio y una búsqueda sin resultados pasa a «Busco algo que no veo»",
    async fn(base) {
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" } });
      await tocar(p, '#marcas .placa[data-marca="xiaomi"]:not([tabindex])'); await p.waitForTimeout(500);
      await tocar(p, '#secciones [data-cotizar="s1"]'); await p.waitForTimeout(700);
      igual(await p.evaluate(() => [...document.querySelectorAll("#fallas input:checked")].map((i) => i.value)), ["s1"], "marca el cambio de pantalla");
      igual(await p.inputValue("#o-marca"), "xiaomi", "con la marca que eligió");
      // Sin modelo ni marca no deja enviar
      await p.selectOption("#o-marca", ""); await p.click("#o-enviar"); await p.waitForTimeout(300);
      afirmar(/Dinos la marca o el modelo/.test(await texto(p, "#o-error")), "pide el equipo: " + await texto(p, "#o-error"));
      await p.selectOption("#o-marca", "xiaomi"); await p.fill("#o-modelo", "Redmi Note 12"); await p.fill("#o-texto", "Se cayó y no da imagen");
      await p.click("#o-enviar"); await p.waitForTimeout(700);
      afirmar(enviados.length, "no abrió WhatsApp");
      const msj = mensaje(enviados[enviados.length - 1]);
      afirmar(msj.includes("*Orden de servicio técnico*") && msj.includes("*Equipo:* Xiaomi Redmi Note 12") && msj.includes("*Falla:* Cambio de pantalla") && msj.includes("*Detalle:* Se cayó y no da imagen"), "la orden en el mensaje:\n" + msj);
      // Buscar algo que no hay
      await tocar(p, "#abrir-buscar"); await p.fill("#buscar", "lápiz óptico"); await p.waitForTimeout(400);
      afirmar(/No encontramos/.test(await texto(p, "#resultados")), "dice que no lo encontró");
      igual(await p.isChecked("#m-busco"), true, "la orden pasa a «Busco algo que no veo»");
      igual(await p.inputValue("#o-texto"), "lápiz óptico", "con lo que buscó");
      await p.fill("#buscar", "256 gb"); await p.waitForTimeout(400);
      afirmar(await hay(p, '#resultados [data-pid="c8"]'), "busca por capacidad");
      igual(await p.isVisible("#promo-zona"), false, "mientras busca, el banner se aparta");
      // El banner lleva a «Dar mi usado como parte de pago» y la cotización sale por WhatsApp
      await tocar(p, "#buscar-cerrar"); await p.waitForTimeout(300);
      igual(await p.isVisible("#promo-zona"), true, "al cerrar la búsqueda vuelve el banner");
      await tocar(p, "#promo-btn"); await p.waitForTimeout(600);
      igual(await p.isChecked("#m-cambio"), true, "el banner marca «Dar mi usado como parte de pago»");
      igual(await p.isVisible("#fallas-caja"), false, "sin la lista de fallas");
      await p.fill("#o-texto", "Sin rayas, con su caja"); await p.click("#o-enviar"); await p.waitForTimeout(700);
      const usado = mensaje(enviados[enviados.length - 1]);
      afirmar(usado.includes("*Quiero dar mi usado como parte de pago*") && usado.includes("*Mi equipo:* Xiaomi Redmi Note 12") && usado.includes("*Cómo está:* Sin rayas, con su caja"), "la cotización del usado:\n" + usado);
      sinErrores(errs, "la orden de servicio");
      await ctx.close();
    },
  },
  {
    nombre: "Panel de tecnología: marcas, y en cada producto a qué marcas les sirve, capacidades y colores",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "tecnologia"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await p.locator(".pnl-nav-in button").filter({ hasText: /^Marcas$/ }).first().click(); await p.waitForTimeout(500);
      afirmar(await p.getByText("Infinix", { exact: true }).first().isVisible(), "las marcas de la demostración");
      await p.locator(".pnl-nav-in button").filter({ hasText: /^Productos$/ }).first().click(); await p.waitForTimeout(500);
      await p.getByText("Forro antigolpes Galaxy A15", { exact: true }).first().click(); await p.waitForTimeout(400);
      afirmar(await p.getByText("De qué marca es o a cuáles les sirve").first().isVisible(), "el campo de las marcas del producto");
      afirmar(await p.getByText("Motorola", { exact: true }).first().isVisible(), "las marcas como opciones");
      afirmar(await p.getByRole("button", { name: "Agregar color" }).count() > 0, "los colores del producto");
      sinErrores(errs, "el panel de tecnología");
      await ctx.close();
    },
  },
];
