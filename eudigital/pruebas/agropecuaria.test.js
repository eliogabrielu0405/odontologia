/* Agropecuaria: banner con foto, la franja con la hora de cierre (abierto, por cerrar y cerrado), lo más vendido,
   la lista por categoría con la presentación de cada producto, el buscador, la ficha, lo agotado y el pedido por
   WhatsApp con la presentación en el mensaje. En el panel, cada producto tiene su presentación y «Más vendido». */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
const enLista = (p) => p.evaluate(() => [...document.querySelectorAll("#lista .fila[data-pid]")].map((e) => e.dataset.pid));

async function abrir(base, contenido, op) {
  op = op || {};
  const ctx = await contexto(op.ancho ? { extra: { viewport: { width: op.ancho, height: 780 } } } : undefined);
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (op.alPedir) op.alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Agropecuaria Prueba", plantilla: "agropecuaria", contenido, actualizado: "2026-12-13", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  if (op.hora) await p.clock.setFixedTime(new Date(op.hora));
  await p.goto(base + "/t/agropecuaria/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}
const mensaje = (url) => decodeURIComponent(new URL(url).searchParams.get("text") || "");

module.exports = [
  {
    nombre: "Agropecuaria: hora de cierre, lo más vendido, lista por categoría, buscador, ficha y pedido por WhatsApp",
    async fn(base) {
      const pedidos = [];
      // Lunes 4:30 pm en Caracas: abierto hasta las 5 pm y faltan 30 minutos
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" } }, { ancho: 360, hora: "2026-12-14T16:30:00-04:00", alPedir: (c) => pedidos.push(c) });
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      igual(await texto(p, "#hora-t"), "Abierto hasta las 5 pm", "la hora de cierre bajo el banner");
      igual(await texto(p, "#hora-sub"), "Cierra en 30 min", "avisa que está por cerrar");
      afirmar(await p.evaluate(() => !document.querySelector("#franja").classList.contains("cerrada")), "la franja abierta");
      igual(await texto(p, "#nombre"), "Agropecuaria Prueba", "el nombre en el banner");
      afirmar(await p.evaluate(() => /banner-p\.webp/.test(document.querySelector("#banner-foto").currentSrc)), "la foto del banner en el teléfono es la chica");
      afirmar(!(await p.evaluate(() => !!document.querySelector(".eu-mesa, [data-eu-mesa]"))), "sin mesa giratoria");
      // Lo más vendido: los destacados que hay, sin lo agotado
      igual(await p.evaluate(() => [...document.querySelectorAll("#carril [data-pid]")].map((e) => e.dataset.pid).join()), "p1,p2,p3,p4,p6,p8", "lo más vendido");
      // La lista agrupada por categoría, con la presentación, y lo agotado al final de su grupo
      igual((await enLista(p)).length, 13, "los 13 productos");
      igual(await p.evaluate(() => [...document.querySelectorAll("#lista .cat-t")].map((e) => e.textContent).join("|")), "Alimento animal|Semillas y siembra|Fertilizantes y fumigación|Herramientas y ferretería|Veterinaria", "los grupos");
      igual(await texto(p, '#lista .fila[data-pid="p1"] .pres'), "Saco de 40 kg", "la presentación");
      afirmar(await p.evaluate(() => document.querySelector('#lista [data-ctl="p12"] button').disabled), "lo agotado no se pide");
      igual(await texto(p, "#productos-n"), "12 disponibles", "cuenta lo disponible");
      // Categoría y buscador (por una palabra del dueño)
      await tocar(p, '.chip[data-cat="veterinaria"]'); await p.waitForTimeout(300);
      igual((await enLista(p)).join(), "p13", "Veterinaria deja solo lo suyo");
      igual(await texto(p, "#productos-t"), "Veterinaria", "el título es la categoría");
      await p.fill("#buscar", "concentrado"); await p.waitForTimeout(500);
      igual((await enLista(p)).join(), "p1", "encuentra el alimento por «concentrado»");
      await p.fill("#buscar", "40 kg"); await p.waitForTimeout(500);
      igual((await enLista(p)).sort().join(), "p1,p2,p4", "busca por la presentación");
      await p.fill("#buscar", "zzz nada"); await p.waitForTimeout(500);
      afirmar(/No encontramos/.test(await texto(p, "#lista")), "dice que no lo encontró");
      igual(await p.inputValue("#busco"), "zzz nada", "lo buscado pasa a «¿No encuentras…?»");
      await tocar(p, "#buscar-cerrar"); await p.waitForTimeout(300);
      // Ficha
      await tocar(p, '#lista [data-ver="p3"]'); await p.waitForTimeout(400);
      afirmar(await p.isVisible("#hoja-cosa"), "se abre la ficha");
      afirmar(/\$32/.test(await texto(p, "#cosa-b .antes")), "el precio de antes tachado");
      await tocar(p, '#cosa-b [data-mas="p3"]'); await p.waitForTimeout(200);
      await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      afirmar(await p.isHidden("#hoja-cosa"), "Escape cierra la ficha");
      igual(await texto(p, '#carril [data-ctl="p3"] .paso span'), "1", "lo más vendido también lo muestra");
      // Otro desde lo más vendido y el pedido
      await tocar(p, '#carril [data-mas="p1"]'); await tocar(p, '#lista [data-mas="p1"]'); await p.waitForTimeout(200);
      igual(await texto(p, "#cuenta"), "3", "tres productos en el pedido");
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      await p.evaluate(() => {
        const poner = (s, v) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
        poner("#cliente", "José"); poner("#direccion", "Finca La Esperanza");
        const r = document.querySelector("#pago input[type=radio]:not([disabled])"); if (r) r.click();
      });
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length >= 1, "abrió WhatsApp");
      const m = mensaje(enviados[enviados.length - 1]);
      afirmar(/2x Alimento para ganado de engorde \(Saco de 40 kg\) - \$48/.test(m), "el alimento con su presentación: " + m);
      afirmar(/1x Perrarina para perro adulto \(Saco de 20 kg\) - \$28/.test(m), "la perrarina en el mensaje");
      afirmar(/Total a pagar:\*? \$81/.test(m), "el total con delivery: " + m);
      igual(pedidos.length, 1, "se registró el pedido");
      afirmar(await p.isVisible("#pedido-listo"), "pantalla de listo");
      sinErrores(errs, "la página de agropecuaria");
      await ctx.close();
    },
  },
  {
    nombre: "Agropecuaria: cerrado, foto propia del banner, sin buscador y sin más vendidos",
    async fn(base) {
      const productos = [{ id: "a", cat: "x", nombre: "Sal mineral", presentacion: "Saco de 25 kg", precio: 10 }];
      // Domingo: cerrado, abre el lunes
      const { ctx, p, errs } = await abrir(base, { menu: { buscador: false }, portada: { foto: "/t/agropecuaria/img/heno-g.webp", nota: "" }, catalogo: { categorias: [{ id: "x", nombre: "Sales" }], productos } }, { hora: "2026-12-13T11:00:00-04:00" });
      afirmar(await p.evaluate(() => document.querySelector("#franja").classList.contains("cerrada")), "la franja cerrada");
      afirmar(/^Cerrado, abre mañana a las 7 am$/.test(await texto(p, "#hora-t")), "abre mañana: " + await texto(p, "#hora-t"));
      afirmar(/Puedes dejar tu pedido/.test(await texto(p, "#hora-sub")), "puede dejar el pedido");
      afirmar(await p.isHidden(".eu-tira-cerrado"), "el aviso de cerrado no se repite");
      afirmar(await p.isHidden("#nota-portada"), "sin aviso en la franja");
      igual(await p.getAttribute("#banner-foto", "src"), "/t/agropecuaria/img/heno-g.webp", "la foto propia en el banner");
      afirmar(await p.isHidden("#buscador"), "sin buscador");
      afirmar(await p.isHidden("#vendidos"), "sin más vendidos si no hay destacados");
      afirmar(await p.isHidden("#cats"), "una sola categoría: sin botones de categorías");
      igual(await texto(p, '#lista .fila[data-pid="a"] .pres'), "Saco de 25 kg", "el producto del dueño");
      sinErrores(errs, "agropecuaria con ajustes");
      await ctx.close();
    },
  },
  {
    nombre: "Panel de agropecuaria: productos por categoría con su presentación y «Más vendido»",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "agropecuaria"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await p.locator(".pnl-nav-in button").filter({ hasText: /^Tus productos$/ }).first().click(); await p.waitForTimeout(500);
      afirmar(await p.getByText(/^Alimento animal \(5\)$/).first().isVisible(), "los productos agrupados por categoría");
      await p.getByText("Alimento para ganado de engorde", { exact: true }).first().click(); await p.waitForTimeout(400);
      igual(await p.getByLabel("Presentación").first().inputValue(), "Saco de 40 kg", "la presentación del producto");
      afirmar(await p.getByText("Más vendido", { exact: true }).first().isVisible(), "el interruptor de más vendido");
      sinErrores(errs, "el panel de agropecuaria");
      await ctx.close();
    },
  },
];
