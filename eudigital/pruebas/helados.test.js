/* Heladería: arriba se elige «Al detal» (por unidad, con sabor y toppings) o «Al mayor» (por caja). Al mayor salen
   los precios por caja con lo que sale cada unidad, se esconden los toppings, aparece lo que solo se vende al
   mayor (la tina de 5 litros), hay un pedido mínimo y el mensaje de WhatsApp dice «AL MAYOR». Al pasar el pedido
   de un modo al otro se quita lo que no se vende ahí, y el stock descuenta las unidades de cada caja. */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
const enMenu = (p) => p.evaluate(() => [...document.querySelectorAll("#menu .seccion .producto[data-pid]")].map((e) => e.dataset.pid));
const mensaje = (url) => decodeURIComponent(new URL(url).searchParams.get("text") || "");

async function abrir(base, contenido, op) {
  op = op || {};
  const ctx = await contexto({ extra: { viewport: { width: op.ancho || 360, height: 780 }, reducedMotion: "reduce" } });
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (op.alPedir) op.alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Heladería Prueba", plantilla: "helados", contenido, actualizado: "2026-12-14", con_marca: false, eu_stock: op.stock || [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.clock.setFixedTime(new Date("2026-12-14T15:00:00-04:00")); // lunes 3 pm: abierto
  await p.goto(base + "/t/helados/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  return { ctx, p, errs, enviados };
}

async function llenarYEnviar(p) {
  await tocar(p, "#barra-pedido"); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll(".pedido button")].find((x) => /Continuar/.test(x.textContent)); if (b) b.click(); });
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    const poner = (s, v) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
    poner('input[id^="nombre-"]', "Carmen");
    const llevar = document.querySelector('.tipo[data-tipo="llevar"]'); if (llevar) llevar.click();
  });
  await p.waitForTimeout(200);
  await p.evaluate(() => { const b = document.querySelector(".bloque-pagos .pago:not([disabled])"); if (b) b.click(); });
  await p.waitForTimeout(200);
}

module.exports = [
  {
    nombre: "Heladería: al detal con sabor y topping, al mayor por caja con pedido mínimo, stock por caja y el mensaje «AL MAYOR»",
    async fn(base) {
      const pedidos = [];
      const contenido = { negocio: { whatsapp: "584141234567" }, mayor: { activo: true, minimo: 60 } };
      const stock = [{ clave: "catalogo.productos|bo1", cantidad: 30 }];
      const { ctx, p, errs, enviados } = await abrir(base, contenido, { stock, alPedir: (c) => pedidos.push(c) });
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      afirmar(await p.isVisible("#modo"), "se ve «Al detal / Al mayor»");
      igual(await p.getAttribute('.modo-boton[data-modo="detal"]', "aria-checked"), "true", "empieza al detal");
      afirmar(await p.isHidden("#aviso-mayor"), "sin aviso de mayor al detal");
      afirmar(!(await p.evaluate(() => !!document.querySelector(".eu-mesa, [data-eu-mesa]"))), "sin mesa giratoria");

      // Al detal: precio por unidad, toppings y sin la tina que solo se vende al mayor
      let ids = await enMenu(p);
      afirmar(ids.includes("tp1") && ids.includes("pa1"), "al detal salen los toppings");
      afirmar(!ids.includes("ti3"), "la tina de 5 litros no sale al detal");
      afirmar(/^\$0\.80/.test(await texto(p, '#menu .producto[data-pid="pa1"] .precio')), "la paleta a $0.80 al detal");

      // Bombón con lluvia de colores (al detal se puede) y una paleta de fresa
      await tocar(p, '#menu .producto[data-pid="bo1"]'); await p.waitForTimeout(300);
      igual(await texto(p, ".personalizar fieldset legend span"), "¿Le pones topping?", "pregunta por el topping");
      await tocar(p, '.extra[data-extra="tp1"] .mas'); await p.waitForTimeout(150);
      await tocar(p, ".personalizar .boton.rojo"); await p.waitForTimeout(400);
      await tocar(p, '#menu .producto[data-pid="pa1"]'); await p.waitForTimeout(300);
      igual(await texto(p, ".personalizar fieldset legend span"), "Elige el sabor", "pide el sabor");
      await tocar(p, '.chip-opcion[data-op="Fresa"]'); await p.waitForTimeout(100);
      await tocar(p, ".personalizar .boton.rojo"); await p.waitForTimeout(400);
      igual(await texto(p, "#barra-pedido .barra-textos small"), "2 productos", "dos productos al detal");
      afirmar(/\$2\.60/.test(await texto(p, "#barra-pedido")), "bombón con topping y paleta: $2.60");

      // Al mayor: precios por caja, sin toppings, con la tina; el pedido pasa sin el topping
      await tocar(p, '.modo-boton[data-modo="mayor"]'); await p.waitForTimeout(500);
      igual(await p.getAttribute('.modo-boton[data-modo="mayor"]', "aria-checked"), "true", "cambió a «Al mayor»");
      afirmar(await p.isVisible("#aviso-mayor"), "aparece el aviso de mayor");
      afirmar(/Pedido mínimo: \$60\.00/.test(await texto(p, "#aviso-mayor")), "dice el pedido mínimo");
      ids = await enMenu(p);
      afirmar(!ids.some((x) => /^tp/.test(x)), "al mayor no salen los toppings");
      afirmar(ids.includes("ti3"), "al mayor sale la tina de 5 litros");
      afirmar(!ids.includes("co1"), "la barquilla sencilla no se vende al mayor");
      const precioPaleta = await texto(p, '#menu .producto[data-pid="pa1"] .precio');
      afirmar(/^\$14\.00/.test(precioPaleta) && /Caja de 24/.test(precioPaleta) && /Sale a \$0\.58 c\/u/.test(precioPaleta), "la caja de paletas con lo que sale cada una: " + precioPaleta);
      igual((await texto(p, '#menu .producto[data-pid="ti3"]')).split("Tina de 5 litros").length - 1, 1, "la unidad no repite el nombre de la tina");
      igual(await texto(p, "#barra-pedido .barra-textos small"), "2 cajas · faltan $18.00", "las cajas y lo que falta para el mínimo");
      afirmar(/\$42\.00/.test(await texto(p, "#barra-pedido")), "caja de bombones y de paletas: $42, sin el topping");

      // Stock: el bombón tiene 30 unidades y cada caja trae 24, no alcanza para dos cajas
      await tocar(p, '#menu .producto[data-pid="bo1"]'); await p.waitForTimeout(400);
      afirmar(/\$42\.00/.test(await texto(p, "#barra-pedido")), "no deja una segunda caja de bombones sin stock");

      // Con lo que falta para el mínimo no se envía
      await llenarYEnviar(p);
      afirmar(await p.isVisible(".pedido .faltan-mayor"), "la barra de lo que falta en el pedido");
      afirmar(/Te faltan \$18\.00/.test(await texto(p, ".pedido .faltan-mayor")), "dice cuánto falta");
      igual(await p.evaluate(() => [...document.querySelectorAll(".pedido .tipo")].map((b) => b.dataset.tipo).join()), "delivery,llevar", "al mayor no hay «Comer aquí»");
      await tocar(p, ".pedido a.boton.verde"); await p.waitForTimeout(500);
      igual(enviados.length, 0, "no se abre WhatsApp debajo del mínimo");
      afirmar(/pedido mínimo al mayor es de \$60\.00\. Te faltan \$18\.00/.test(await texto(p, ".pedido .falta")), "explica el mínimo");
      await p.keyboard.press("Escape"); await p.waitForTimeout(400);

      // Una tina completa el mínimo y se envía
      await tocar(p, '#menu .producto[data-pid="ti3"]'); await p.waitForTimeout(300);
      igual(await texto(p, ".personalizar fieldset legend span"), "Elige el sabor de la caja", "el sabor de lo que va al mayor");
      await tocar(p, '.chip-opcion[data-op="Coco"]'); await p.waitForTimeout(100);
      await tocar(p, ".personalizar .boton.rojo"); await p.waitForTimeout(400);
      igual(await texto(p, "#barra-pedido .barra-textos small"), "3 cajas", "ya no falta nada");
      await llenarYEnviar(p);
      afirmar(await p.isHidden(".pedido .faltan-mayor").catch(() => true), "sin barra de lo que falta");
      await tocar(p, ".pedido a.boton.verde"); await p.waitForTimeout(800);
      igual(enviados.length, 1, "se abrió WhatsApp");
      const m = mensaje(enviados[0]);
      afirmar(m.includes("*¡Nuevo pedido AL MAYOR en Heladería Prueba!* 📦"), "el título dice AL MAYOR:\n" + m);
      afirmar(m.includes("*Venta:* Al mayor"), "la línea de venta al mayor");
      afirmar(/Caja de 24 · Paleta de agua \(Fresa\)/.test(m), "la caja de paletas con su sabor");
      afirmar(/Caja de 24 · Bombón de chocolate/.test(m) && !/Lluvia/.test(m), "la caja de bombones sin el topping");
      afirmar(/Tina de 5 litros \(Coco\)/.test(m) && !/Tina de 5 litros · Tina/.test(m), "la tina sin repetir la unidad");
      afirmar(/\$64\.00/.test(m), "el total de $64");
      igual(pedidos.length, 1, "se registró el pedido");
      afirmar(pedidos[0].p_items.some((x) => x.nombre === "Caja de 24 · Bombón de chocolate" && x.precio === 28), "el registro con el nombre de la caja");
      igual((pedidos[0].p_stock || []).find((x) => x.clave === "catalogo.productos|bo1"), { clave: "catalogo.productos|bo1", cantidad: 24 }, "el stock descuenta las 24 unidades de la caja");
      sinErrores(errs, "la heladería");
      await ctx.close();
    },
  },
  {
    nombre: "Heladería: sin ventas al mayor no sale el selector; «Empezar en al mayor» y el modo se recuerdan; en inglés",
    async fn(base) {
      // El dueño apagó las ventas al mayor
      let a = await abrir(base, { negocio: { whatsapp: "584141234567" }, mayor: { activo: false } });
      afirmar(await a.p.isHidden("#modo"), "sin ventas al mayor no hay selector");
      afirmar(!(await enMenu(a.p)).includes("ti3"), "lo que es solo al mayor no sale");
      sinErrores(a.errs, "sin mayor"); await a.ctx.close();
      // Empieza en «Al mayor» y a 1280 px
      a = await abrir(base, { negocio: { whatsapp: "584141234567" }, mayor: { activo: true, empezar: true } }, { ancho: 1280 });
      igual(await a.p.getAttribute('.modo-boton[data-modo="mayor"]', "aria-checked"), "true", "abre en «Al mayor»");
      afirmar(await a.p.isVisible("#aviso-mayor"), "con el aviso");
      igual(await a.p.evaluate(() => document.documentElement.scrollWidth), 1280, "nada se sale de lado en la computadora");
      // Al recargar sigue en el modo elegido
      await a.p.evaluate(() => document.querySelector('.modo-boton[data-modo="detal"]').click()); await a.p.waitForTimeout(300);
      await a.p.reload({ waitUntil: "networkidle" }); await a.p.waitForTimeout(600);
      igual(await a.p.getAttribute('.modo-boton[data-modo="detal"]', "aria-checked"), "true", "recuerda el modo al recargar");
      // Con el teclado: la flecha cambia de modo
      await a.p.focus('.modo-boton[data-modo="detal"]'); await a.p.keyboard.press("ArrowRight"); await a.p.waitForTimeout(300);
      igual(await a.p.getAttribute('.modo-boton[data-modo="mayor"]', "aria-checked"), "true", "la flecha pasa a «Al mayor»");
      igual(await a.p.evaluate(() => document.activeElement.dataset.modo), "mayor", "el foco sigue al modo");
      sinErrores(a.errs, "empezar al mayor"); await a.ctx.close();
      // En inglés
      a = await abrir(base, { negocio: { whatsapp: "584141234567" }, idiomas: { activo: true } });
      await a.p.evaluate(() => { const b = [...document.querySelectorAll("button, a")].find((x) => x.textContent.trim() === "English"); if (b) b.click(); });
      await a.p.waitForTimeout(600);
      afirmar(/Retail/.test(await texto(a.p, "#modo")) && /Wholesale/.test(await texto(a.p, "#modo")), "el selector en inglés: " + await texto(a.p, "#modo"));
      await a.p.evaluate(() => document.querySelector('.modo-boton[data-modo="mayor"]').click()); await a.p.waitForTimeout(400);
      afirmar(/Minimum order/.test(await texto(a.p, "#aviso-mayor")), "el mínimo en inglés: " + await texto(a.p, "#aviso-mayor"));
      afirmar(/each/.test(await texto(a.p, '#menu .producto[data-pid="pa1"] .precio')), "lo que sale cada una en inglés");
      sinErrores(a.errs, "en inglés"); await a.ctx.close();
    },
  },
];
