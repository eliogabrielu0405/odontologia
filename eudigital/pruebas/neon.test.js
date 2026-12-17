/* Vitrina Neón: la pared de la entrada con tres repisas (gorras, zapatos y la ropa colgada de un tubo), cada pieza
   se abre en grande con su precio y sus tallas, las tallas agotadas salen tachadas y el pedido de WhatsApp lleva la
   talla. Desde Apariencia el dueño elige qué categoría va en cada repisa; si borró una, la repisa toma otra sola. */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error("no está " + s); e.click(); }, sel);
const escribir = (p, sel, v) => p.evaluate(([s, v]) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }, [sel, v]);
const mensaje = (url) => decodeURIComponent(new URL(url).searchParams.get("text") || "");
const marcarTodo = (p) => p.evaluate(() => {
  const nombres = new Set([...document.querySelectorAll("#hoja input[type=radio]")].map((r) => r.name));
  nombres.forEach((n) => { if (document.querySelector('input[type=radio][name="' + n + '"]:checked')) return; const r = [...document.querySelectorAll('input[type=radio][name="' + n + '"]')].find((x) => !x.disabled); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); r.click(); } });
});

async function abrir(base, contenido, op) {
  op = op || {};
  const ctx = await contexto({ extra: { viewport: { width: op.ancho || 360, height: 780 }, reducedMotion: "reduce" } });
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (op.alPedir) op.alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Neón Prueba", plantilla: "neon", contenido, actualizado: "2026-12-17", con_marca: false, eu_stock: op.stock || [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.clock.setFixedTime(new Date("2026-12-14T15:00:00-04:00")); // lunes 3 pm: abierto
  await p.goto(base + "/t/neon/?n=prueba" + (op.hash || ""), { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  return { ctx, p, errs, enviados };
}
const NEGOCIO = { negocio: { whatsapp: "584141234567" } };
const repisas = (p) => p.evaluate(() => [...document.querySelectorAll("#bahias .bahia")].map((b) => ({
  forma: b.classList.contains("tubo") ? "tubo" : "repisa", titulo: b.querySelector("h2").textContent.trim(),
  piezas: b.querySelectorAll(".piezas > li").length, precios: [...b.querySelectorAll(".pz-precio")].every((x) => /\$\d/.test(x.textContent)),
})));

module.exports = [
  {
    nombre: "Vitrina Neón: la pared de la entrada con 4 gorras, 4 zapatos y 4 prendas colgadas, sin salirse a 360 px",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, NEGOCIO);
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      igual(await texto(p, "#nombre"), "Neón Prueba", "el letrero lleva el nombre de la tienda");
      const r = await repisas(p);
      igual(r.map((x) => x.titulo), ["Gorras", "Zapatos", "Ropa"], "las tres repisas en orden");
      igual(r.map((x) => x.forma), ["repisa", "repisa", "tubo"], "la ropa cuelga de un tubo");
      igual(r.map((x) => x.piezas), [4, 4, 4], "4 piezas por repisa");
      afirmar(r.every((x) => x.precios), "cada pieza de la pared lleva su precio");
      // «Ver todo» de una repisa filtra el catálogo por esa categoría
      await tocar(p, '#bahias [data-ir-cat="zapatos"]'); await p.waitForTimeout(400);
      const ids = await p.evaluate(() => [...document.querySelectorAll("#lista .cosa")].map((c) => c.dataset.pid));
      afirmar(ids.length === 7 && ids.every((id) => /^z/.test(id)), "«Ver todo» de Zapatos deja los 7 zapatos: " + ids.join(","));
      igual(await p.getAttribute('#chips [data-cat="zapatos"]', "aria-pressed"), "true", "queda marcado el chip de Zapatos");
      sinErrores(errs, "neon");
      await ctx.close();
    },
  },
  {
    nombre: "Vitrina Neón: el zapato de la pared se abre en grande, pide la talla, tacha la agotada y el pedido lleva la talla",
    async fn(base) {
      const pedidos = [];
      const stock = [{ clave: "catalogo.productos|z1|40", cantidad: 3 }, { clave: "catalogo.productos|z1|41", cantidad: 0 }];
      const { ctx, p, errs, enviados } = await abrir(base, NEGOCIO, { stock, alPedir: (c) => pedidos.push(c) });
      await tocar(p, '#bahias .pieza[data-ver="z1"]'); await p.waitForTimeout(600);
      afirmar(await p.isVisible("#hoja-cosa"), "se abre el foco de la pieza");
      igual(await texto(p, "#cosa-t"), "Deportivo blanco clásico", "el foco lleva el nombre");
      igual(await texto(p, "#cosa-b .ficha-precio .precio"), "$48.00", "y el precio");
      const t41 = await p.evaluate(() => { const b = document.querySelector('#tallas [data-talla="41"]'); return { off: b.disabled, label: b.getAttribute("aria-label") }; });
      afirmar(t41.off && /agotada/.test(t41.label), "la talla 41 sin stock sale tachada y no se puede elegir: " + JSON.stringify(t41));

      // Sin talla no se agrega: avisa y lleva el foco a las tallas
      await tocar(p, "#agregar"); await p.waitForTimeout(200);
      afirmar(/Elige tu talla/.test(await texto(p, "#ficha-error")), "pide elegir la talla");
      afirmar(await p.isHidden("#en-pedido"), "no agregó nada sin talla");

      await tocar(p, '#tallas [data-talla="40"]'); await p.waitForTimeout(150);
      igual(await p.getAttribute('#tallas [data-talla="40"]', "aria-checked"), "true", "queda marcada la 40");
      afirmar(/Quedan 3 en talla 40/.test(await texto(p, "#talla-nota")), "avisa cuántas quedan de esa talla: " + (await texto(p, "#talla-nota")));
      await tocar(p, "#agregar"); await p.waitForTimeout(150);
      await tocar(p, "#agregar"); await p.waitForTimeout(250);
      afirmar(/Tienes 2 en tu pedido/.test(await texto(p, "#en-pedido")), "dice cuántos lleva: " + (await texto(p, "#en-pedido")));

      await tocar(p, "#en-pedido [data-abrir-pedido]"); await p.waitForTimeout(600);
      afirmar(await p.isVisible("#hoja"), "se abre la hoja del pedido");
      afirmar(await p.isHidden("#hoja-cosa"), "y se cierra el foco");
      afirmar(/Talla 40/.test(await texto(p, "#lineas")), "la línea del pedido dice la talla");
      await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
      await tocar(p, "#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length >= 1, "abrió WhatsApp");
      const m = mensaje(enviados[enviados.length - 1]);
      afirmar(m.includes("- 2x Deportivo blanco clásico (talla 40) - $96.00"), "el mensaje lleva la talla: " + m);
      afirmar(pedidos.length === 1, "se registró el pedido");
      const desc = (pedidos[0].p_stock || []).find((x) => x.clave === "catalogo.productos|z1|40");
      afirmar(desc && desc.cantidad === 2, "descuenta 2 de la talla 40: " + JSON.stringify(pedidos[0].p_stock));
      afirmar((pedidos[0].p_items || []).some((i) => /\(talla 40\)/.test(i.nombre || i.n || "")), "el reporte guarda la talla en el nombre: " + JSON.stringify(pedidos[0].p_items));
      sinErrores(errs, "neon");
      await ctx.close();
    },
  },
  {
    nombre: "Vitrina Neón: cada repisa se elige en Apariencia; vacía no sale y una categoría borrada toma otra",
    async fn(base) {
      const contenido = Object.assign({ pared: { arriba: "ropa", medio: "", abajo: "borrada" } }, NEGOCIO);
      const { ctx, p, errs } = await abrir(base, contenido);
      const r = await repisas(p);
      igual(r.map((x) => x.titulo), ["Ropa", "Gorras"], "la ropa arriba, la del medio vacía y la borrada pasa a Gorras");
      igual(r.map((x) => x.forma), ["tubo", "repisa"], "cada una con su forma");
      sinErrores(errs, "neon");
      await ctx.close();
    },
  },
  {
    nombre: "Vitrina Neón: el buscador entiende «cachucha», el enlace #z2 abre su pieza y lo agotado no se puede pedir",
    async fn(base) {
      const stock = ["36", "37", "38", "39", "40", "41", "42", "43", "44"].map((t) => ({ clave: "catalogo.productos|z1|" + t, cantidad: 0 }));
      const { ctx, p, errs } = await abrir(base, NEGOCIO, { stock, hash: "#z2" });
      afirmar(await p.isVisible("#hoja-cosa"), "el enlace con #z2 abre su pieza");
      igual(await texto(p, "#cosa-t"), "Zapato casual azul marino", "la pieza del enlace");
      afirmar(await p.evaluate(() => document.querySelector('#tallas [data-talla="44"]').disabled), "la talla 44 que el dueño marcó agotada sale tachada");
      await tocar(p, "[data-cerrar-cosa]"); await p.waitForTimeout(400);
      afirmar(await p.isHidden("#hoja-cosa"), "se cierra el foco");

      await escribir(p, "#buscar", "cachucha"); await p.waitForTimeout(400);
      const ids = await p.evaluate(() => [...document.querySelectorAll("#lista .cosa")].map((c) => c.dataset.pid));
      igual(ids.length, 5, "«cachucha» encuentra las 5 gorras (" + ids.join(",") + ")");
      afirmar(ids.every((id) => /^g/.test(id)), "solo gorras");

      // Sin ninguna talla, el deportivo blanco sale agotado: ni en la pared ni con botón para pedir
      await escribir(p, "#buscar", ""); await p.waitForTimeout(300);
      afirmar(!(await p.evaluate(() => !!document.querySelector('#bahias [data-ver="z1"]'))), "lo agotado no sale en la pared");
      const ctl = await p.evaluate(() => { const b = document.querySelector('.cosa[data-pid="z1"] .acc button'); return b ? { off: b.disabled, t: b.textContent.trim() } : null; });
      afirmar(ctl && ctl.off && /Agotado/.test(ctl.t), "en el catálogo dice Agotado y no deja pedir: " + JSON.stringify(ctl));
      sinErrores(errs, "neon");
      await ctx.close();
    },
  },
];
