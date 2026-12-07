/* Panadería: el cliente arma su torta y la ve dibujada, elige el día y la hora de entrega de lo encargado,
   paga un abono para apartar y todo sale en el mensaje de WhatsApp. El dueño apaga las tortas o lo de
   fiestas desde el panel, el pan del día dice «Se acabó por hoy» y las palabras cambian con el país. */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const visible = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.closest("[hidden]"); }, sel);
const tocar = (p, sel, veces) => p.evaluate(([s, n]) => { for (let i = 0; i < n; i++) document.querySelector(s).click(); }, [sel, veces || 1]);
const escribir = (p, sel, v) => p.evaluate(([s, v]) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); }, [sel, v]);
// El día de hoy donde está la panadería (Venezuela)
const hoyVE = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Caracas" });

async function abrir(base, contenido, opc) {
  opc = opc || {};
  const ctx = await contexto(opc.escritorio ? { escritorio: true } : {});
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (opc.alPedir) opc.alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Panadería Prueba", plantilla: "panaderia", contenido: Object.assign({ negocio: { whatsapp: "584141234567" } }, contenido), actualizado: "2026-12-04", con_marca: false, eu_stock: url.includes("eu_stock") ? opc.stock || [] : undefined }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/panaderia/?n=prueba" + (opc.idioma ? "&lang=" + opc.idioma : ""), { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}

module.exports = [
  {
    nombre: "Panadería: armar una torta, el día y la hora de entrega, el abono y el mensaje de WhatsApp",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, {}, { alPedir: (c) => pedidos.push(c) });
      afirmar(await visible(p, "#tortas"), "la banda «Arma tu torta»");
      afirmar(await visible(p, '.chip[data-ir="tortas"]'), "el botón «Tortas» arriba");
      afirmar(await visible(p, "#calc"), "la calculadora de fiestas");
      // La calculadora: 20 invitados → torta de 1 kg y 200 pasapalos (10 por invitado)
      afirmar(/Torta de 1 kg/.test(await texto(p, "#calc-res")) && /200 pasapalos/.test(await texto(p, "#calc-res")), "la calculadora: " + await texto(p, "#calc-res"));
      await tocar(p, '[data-inv="5"]', 4); await p.waitForTimeout(150);
      afirmar(/Torta de 2 kg/.test(await texto(p, "#calc-res")) && /400 pasapalos/.test(await texto(p, "#calc-res")) && /4 cientos/.test(await texto(p, "#calc-res")), "con 40 invitados: " + await texto(p, "#calc-res"));
      // Más invitados que la torta más grande: dos tortas
      await escribir(p, "#invitados", "100"); await p.waitForTimeout(150);
      afirmar(/2 tortas de 3 kg/.test(await texto(p, "#calc-res")) && /120 porciones/.test(await texto(p, "#calc-res")), "con 100 invitados: " + await texto(p, "#calc-res"));
      // Armar: 2 kg ($45) de chocolate, relleno de fresa (+$2), ganache (+$4), fresas (+$4) y velitas (+$1)
      await tocar(p, "#armar"); await p.waitForTimeout(400);
      afirmar(await visible(p, "#hoja-torta"), "se abre el armador");
      await p.evaluate(() => {
        const elegir = (n, v) => document.querySelector(`#torta-form input[name="${n}"][value="${v}"]`).click();
        elegir("t-tam", "tam-dos"); elegir("t-sab", "sab-chocolate"); elegir("t-rel", "rel-fresa"); elegir("t-cub", "cub-ganache");
        elegir("t-ext", "ext-fresas"); elegir("t-ext", "ext-velas");
      });
      await escribir(p, "#t-msj", "Feliz cumple, Ana"); await p.waitForTimeout(200);
      igual(await texto(p, "#torta-precio"), "$56.00", "precio de la torta");
      igual(await texto(p, "#torta-abono"), "Abono para apartar: $28.00", "abono de la torta");
      igual(await texto(p, "#t-msj-cuenta"), "17/30", "cuenta las letras del mensaje");
      afirmar(await p.evaluate(() => /Feliz cumple, Ana/.test(document.querySelector("#torta-svg text").textContent)), "el mensaje se ve escrito en la torta");
      afirmar(await p.evaluate(() => document.querySelectorAll('#torta-form .sel').length === 6), "marca las 6 opciones elegidas");
      await tocar(p, "#torta-agregar"); await p.waitForTimeout(300);
      afirmar(!(await visible(p, "#hoja-torta")), "se cierra el armador");
      igual(await texto(p, "#cuenta"), "1", "una torta en el pedido");
      igual(await texto(p, "#total-barra"), "$57.50", "torta + delivery");
      // El pedido pide el día y la hora
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      afirmar(await visible(p, "#cuando"), "«¿Para cuándo lo quieres?»");
      igual(await texto(p, "#cuando-nota"), "Las tortas y lo que se encarga necesitan 2 días de anticipación.", "la nota de anticipación");
      afirmar(await p.evaluate(() => document.querySelectorAll('#dias .dia[aria-pressed="true"]').length === 1 && document.querySelectorAll("#horas .hora").length > 0), "elige el primer día con horas");
      // Nada antes de 48 horas desde ahora
      const primero = await p.evaluate(() => document.querySelector('#dias .dia[aria-pressed="true"]').dataset.dia);
      afirmar(primero > hoyVE() || primero === hoyVE(), "primer día " + primero);
      afirmar(primero >= new Date(Date.now() + 86400000).toLocaleDateString("en-CA", { timeZone: "America/Caracas" }), "el primer día respeta la anticipación: " + primero);
      afirmar(/Abono para apartar \(50%\)\s*\$28\.00/.test(await texto(p, "#cuentas")) && /Resta al recibir\s*\$29\.50/.test(await texto(p, "#cuentas")), "abono y resto: " + await texto(p, "#cuentas"));
      // Sin la hora no deja enviar
      await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1, casa 2");
      await p.evaluate(() => { const r = document.querySelector('#pago input[type=radio]:not([disabled])'); if (r) r.click(); });
      await p.click("#enviar"); await p.waitForTimeout(300);
      igual(await texto(p, "#error"), "Elige para cuándo lo quieres: el día y la hora.", "pide la hora");
      afirmar(!enviados.length, "no debía abrir WhatsApp sin la hora");
      await p.evaluate(() => document.querySelector("#horas .hora").click()); await p.waitForTimeout(200);
      afirmar(await p.evaluate(() => document.querySelectorAll('#horas .hora[aria-pressed="true"]').length === 1), "marca la hora");
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length, "no abrió WhatsApp");
      const msj = new URL(enviados[0]).searchParams.get("text") || ""; // ya viene decodificado (lleva «50%»)
      [
        "*¡Nuevo pedido en Panadería Prueba!* 🎂", "*Para el:* ", "- 1x Torta 2 kg (40 porciones) - $56.00", "   Bizcocho: Chocolate", "   Relleno: Fresa",
        "   Cubierta: Ganache de chocolate", "   Decoración: Fresas frescas, Velitas", "   Mensaje: «Feliz cumple, Ana»",
        "*Abono para apartar (50%):* $28.00", "*Resta al recibir:* $29.50", "foto de referencia",
      ].forEach((t) => afirmar(msj.includes(t), "el mensaje debía decir «" + t + "»:\n" + msj));
      afirmar(pedidos.length === 1 && Number(pedidos[0].p_total) === 57.5, "registra el pedido: " + JSON.stringify(pedidos[0] && pedidos[0].p_total));
      afirmar(await visible(p, "#pedido-listo") && /envía el abono de \$28\.00/.test(await texto(p, "#pedido-listo")), "recuerda el abono al final");
      sinErrores(errs, "la panadería");
      await ctx.close();
    },
  },
  {
    nombre: "Panadería: cambiar una torta ya agregada y la vista previa del dueño",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, {}, { escritorio: true });
      await tocar(p, "#armar"); await p.waitForTimeout(300);
      await tocar(p, "#torta-agregar"); await p.waitForTimeout(300);
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(300);
      afirmar(/Torta 1 kg/.test(await texto(p, "#lineas")), "la torta por defecto es de 1 kg: " + await texto(p, "#lineas"));
      // «Cambiar» abre el armador con la torta y guarda los cambios en la misma línea
      await tocar(p, "[data-editar-torta]"); await p.waitForTimeout(300);
      igual(await texto(p, "#torta-agregar"), "Guardar cambios", "el botón al cambiar");
      await p.evaluate(() => document.querySelector('#torta-form input[name="t-tam"][value="tam-tres"]').click()); await p.waitForTimeout(150);
      await tocar(p, "#torta-agregar"); await p.waitForTimeout(300);
      igual(await texto(p, "#cuenta"), "1", "sigue siendo una torta");
      afirmar(/Torta 3 kg/.test(await texto(p, "#lineas")) && /60 porciones/.test(await texto(p, "#lineas")), "cambió el tamaño: " + await texto(p, "#lineas"));
      // Dos iguales con el «+»; con el «−» hasta 0 se va del pedido
      await tocar(p, "#lineas [data-mas]"); await p.waitForTimeout(150);
      igual(await texto(p, "#cuenta"), "2", "dos tortas");
      await tocar(p, "#lineas [data-menos]", 1); await p.waitForTimeout(150);
      await tocar(p, "#lineas [data-menos]", 1); await p.waitForTimeout(150);
      afirmar(await visible(p, "#pedido-vacio"), "el pedido queda vacío");
      afirmar(!(await visible(p, "#cuando")), "sin encargos no pide el día");
      sinErrores(errs, "la panadería en computadora");
      await ctx.close();
    },
  },
  {
    nombre: "Panadería: el dueño apaga las tortas y lo de fiestas",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, { tortas: { activo: false }, fiestas: { activo: false } });
      afirmar(!(await visible(p, "#tortas")), "sin la banda de tortas");
      afirmar(!(await p.$('.chip[data-ir="tortas"]')), "sin el botón «Tortas»");
      afirmar(!(await p.$("#calc")), "sin la calculadora de fiestas");
      for (const id of ["pasapalos", "fiesta", "combos"]) afirmar(!(await p.$("#cat-" + id)), "sin la categoría de fiesta «" + id + "»");
      for (const id of ["pan", "salados", "dulces", "postres", "bebidas"]) afirmar(await p.$("#cat-" + id), "queda la categoría «" + id + "»");
      sinErrores(errs, "la panadería sin tortas ni fiestas");
      await ctx.close();
      // Solo las tortas apagadas: lo de fiestas sigue y la calculadora no ofrece torta
      const b = await abrir(base, { tortas: { activo: false } });
      afirmar(await visible(b.p, "#calc") && !/Torta/.test(await texto(b.p, "#calc-res")), "la calculadora sin torta: " + await texto(b.p, "#calc-res"));
      afirmar(await b.p.$("#cat-pasapalos"), "siguen los pasapalos");
      sinErrores(b.errs, "la panadería sin tortas");
      await b.ctx.close();
    },
  },
  {
    nombre: "Panadería: «Se acabó por hoy» en el pan del día y el encargo de pasapalos",
    async fn(base) {
      const stock = [
        { clave: "catalogo.productos|pn2|Unidad", cantidad: 0, diario: 30, dia: hoyVE() }, // hoy se vendió todo
        { clave: "catalogo.productos|pn4|Unidad", cantidad: 0, diario: 20, dia: "2026-01-01" }, // de otro día: vuelve a 20
        { clave: "catalogo.productos|s3|Unidad", cantidad: 0 }, // sin cantidad diaria: agotado
      ];
      const { ctx, p, errs } = await abrir(base, {}, { stock });
      igual(await texto(p, '[data-ctl="pn2"]'), "Se acabó por hoy", "el pan del día agotado hoy");
      igual(await texto(p, '[data-ctl="s3"]'), "Agotado", "el producto sin cantidad diaria");
      igual(await p.evaluate(() => EU.stock.de("catalogo.productos|pn4|Unidad")), 20, "otro día vuelve a su cantidad diaria");
      // Medio ciento de tequeños de fiesta: se encargan con 1 día y piden el abono de lo encargado
      igual(await texto(p, '#cat-pasapalos [data-pid="f1"] .anticipa'), "Encárgalo 1 día antes", "el aviso en la tarjeta");
      await tocar(p, '[data-ficha="f1"]'); await p.waitForTimeout(300);
      afirmar(/1 día de anticipación/.test(await texto(p, "#ficha-b .nota-encargo")), "la ficha avisa del encargo");
      await tocar(p, '#ficha-opciones [data-mas="f1"][data-op="Medio ciento"]'); await p.waitForTimeout(200);
      await p.keyboard.press("Escape"); await p.waitForTimeout(200);
      await tocar(p, '[data-mas="pn1"][data-op="Unidad"]').catch(() => null);
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      igual(await texto(p, "#cuando-nota"), "Lo que se encarga necesita 1 día de anticipación.", "la nota sin tortas");
      afirmar(/Abono para apartar \(50%\)\s*\$9\.00/.test(await texto(p, "#cuentas")), "el abono es la mitad de lo encargado: " + await texto(p, "#cuentas"));
      sinErrores(errs, "la panadería con stock");
      await ctx.close();
    },
  },
  {
    nombre: "Panadería: «tarta» en España, «pasabocas» en Colombia y la página en inglés",
    async fn(base) {
      const es = await abrir(base, { negocio: { whatsapp: "34612345678", pais: "ES" } });
      igual(await texto(es.p, "#tortas-t"), "Arma tu tarta", "título en España");
      igual(await texto(es.p, "#armar"), "Armar mi tarta", "botón en España");
      afirmar(/canapés/i.test(await texto(es.p, "#cat-t-pasapalos")), "los pasapalos en España: " + await texto(es.p, "#cat-t-pasapalos"));
      afirmar(/€/.test(await texto(es.p, '[data-pid="pn2"] .precio')), "precios en euros");
      sinErrores(es.errs, "la panadería en España");
      await es.ctx.close();
      const co = await abrir(base, { negocio: { whatsapp: "573001234567", pais: "CO" } });
      igual(await texto(co.p, "#tortas-t"), "Arma tu torta", "en Colombia es torta");
      afirmar(/Pasabocas/.test(await texto(co.p, "#cat-t-pasapalos")), "pasabocas en Colombia: " + await texto(co.p, "#cat-t-pasapalos"));
      sinErrores(co.errs, "la panadería en Colombia");
      await co.ctx.close();
      const en = await abrir(base, {}, { idioma: "en" });
      igual(await texto(en.p, "#tortas-t"), "Build your cake", "en inglés");
      igual(await texto(en.p, '[data-ctl="pn2"]'), "+ Add", "el botón en inglés");
      afirmar(/Today's bread/.test(await texto(en.p, "#cat-t-pan")), "la categoría en inglés: " + await texto(en.p, "#cat-t-pan"));
      sinErrores(en.errs, "la panadería en inglés");
      await en.ctx.close();
    },
  },
];
