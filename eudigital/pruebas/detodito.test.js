/* Detodito: el tablero de etiquetas para vender de todo. Las categorías filtran, el buscador encuentra por las
   palabras que pone el dueño, la ficha pasa las fotos con flechas, lo vendido sale sellado y no se pide, y el
   pedido llega por WhatsApp con las cosas y el total. En el panel, cada cosa tiene varias fotos y sus detalles. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = (p, sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
const enTablero = (p) => p.evaluate(() => [...document.querySelectorAll("#lista .etq[data-pid]")].map((e) => e.dataset.pid));

async function abrir(base, contenido, alPedir, ancho) {
  const ctx = await contexto(ancho ? { extra: { viewport: { width: ancho, height: 780 } } } : undefined);
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (alPedir) alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "La Venta Prueba", plantilla: "detodito", contenido, actualizado: "2026-12-12", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/detodito/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}
const mensaje = (url) => decodeURIComponent(new URL(url).searchParams.get("text") || "");

module.exports = [
  {
    nombre: "Detodito: categorías, buscador, ficha con varias fotos, vendido sellado y pedido por WhatsApp",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, { negocio: { whatsapp: "584141234567" } }, (c) => pedidos.push(c), 360);
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      // Lo destacado cuelga grande en la portada y primero en el tablero; lo vendido va al final con su sello
      afirmar(await p.evaluate(() => !!document.querySelector('#colgada .etq[data-pid="p1"]')), "el sillón destacado cuelga en la portada");
      const todo = await enTablero(p);
      igual(todo.length, 15, "están las 15 cosas");
      igual(todo[0], "p1", "lo destacado va primero");
      afirmar(todo.slice(-2).every((id) => ["p7", "p14"].includes(id)), "lo vendido va al final: " + todo.slice(-2));
      igual(await texto(p, '#lista .etq[data-pid="p7"] .sello'), "Vendido", "el sello de vendido");
      afirmar(await p.evaluate(() => document.querySelector('#lista [data-ctl="p7"] button').disabled), "lo vendido no se puede pedir");
      igual(await texto(p, "#tablero-n"), "13 disponibles", "cuenta lo disponible");
      // Categoría
      await tocar(p, '.chip[data-cat="plantas"]'); await p.waitForTimeout(300);
      igual((await enTablero(p)).sort().join(), "p10,p11", "Plantas deja solo las plantas");
      igual(await texto(p, "#tablero-t"), "Plantas", "el título es la categoría");
      // Buscador por una palabra del dueño («poltrona» no está en el nombre)
      await p.fill("#buscar", "poltrona"); await p.waitForTimeout(500);
      igual((await enTablero(p)).join(), "p1", "encuentra el sillón por «poltrona»");
      afirmar(await p.evaluate(() => document.querySelector('.chip[data-cat=""]').getAttribute("aria-pressed") === "true"), "buscar vuelve a «Todo»");
      await p.fill("#buscar", "zzz nada"); await p.waitForTimeout(500);
      afirmar(/No encontramos/.test(await texto(p, "#lista")), "dice que no lo encontró");
      igual(await p.inputValue("#busco"), "zzz nada", "lo buscado pasa a «¿No encuentras…?»");
      await tocar(p, "#buscar-cerrar"); await p.waitForTimeout(300);
      // Ficha con dos fotos
      await tocar(p, '#lista [data-ver="p1"]'); await p.waitForTimeout(500);
      afirmar(await p.isVisible("#hoja-cosa"), "se abre la ficha");
      igual(await p.evaluate(() => document.querySelectorAll("#fotos figure").length), 2, "las dos fotos");
      igual(await texto(p, "#gal-cuenta"), "1 / 2", "empieza en la primera");
      await tocar(p, ".gal-sig"); await p.waitForTimeout(900);
      igual(await texto(p, "#gal-cuenta"), "2 / 2", "la flecha pasa a la segunda");
      afirmar(/Medidas\s*78 × 80 × 85 cm/.test(await texto(p, ".detalles")), "los detalles del dueño");
      await tocar(p, '#cosa-b [data-mas="p1"]'); await p.waitForTimeout(200);
      igual(await texto(p, '#cosa-b [data-ctl="p1"] .paso span'), "1", "se agrega desde la ficha");
      await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      afirmar(await p.isHidden("#hoja-cosa"), "Escape cierra la ficha");
      igual(await texto(p, '#lista [data-ctl="p1"] .paso span'), "1", "el tablero también lo muestra");
      // Otra cosa y el pedido
      await tocar(p, '#lista [data-mas="p10"]'); await p.waitForTimeout(200);
      igual(await texto(p, "#cuenta"), "2", "dos cosas en el pedido");
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      await p.evaluate(() => {
        const poner = (s, v) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); };
        poner("#cliente", "Ana"); poner("#direccion", "Calle 5, casa 3");
        const r = document.querySelector("#pago input[type=radio]:not([disabled])"); if (r) r.click();
      });
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length >= 1, "abrió WhatsApp");
      const m = mensaje(enviados[enviados.length - 1]);
      afirmar(/1x Sillón de cuero con tachas - \$180/.test(m), "el sillón en el mensaje: " + m);
      afirmar(/1x Costilla de Adán en matero - \$22/.test(m), "la planta en el mensaje");
      afirmar(/Total a pagar:\*? \$205/.test(m), "el total con delivery: " + m);
      igual(pedidos.length, 1, "se registró el pedido");
      afirmar(await p.isVisible("#pedido-listo"), "pantalla de listo");
      sinErrores(errs, "la página de detodito");
      await ctx.close();
    },
  },
  {
    nombre: "Detodito: «Agotado» en vez de «Vendido», sin buscador y foto propia en la etiqueta grande",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, { menu: { vendido: "agotado", buscador: false }, portada: { foto: "/t/detodito/img/sofa-g.webp", titulo: "Muebles de segunda" } });
      igual(await texto(p, '#lista .etq[data-pid="p7"] .sello'), "Agotado", "el sello dice Agotado");
      afirmar(await p.isHidden("#buscador"), "sin buscador");
      igual(await texto(p, "#portada-t"), "Muebles de segunda", "el nicho del dueño en el título");
      igual(await p.getAttribute("#colgada img", "src"), "/t/detodito/img/sofa-g.webp", "la foto propia cuelga en la portada");
      sinErrores(errs, "detodito con ajustes");
      await ctx.close();
    },
  },
  {
    nombre: "Panel de detodito: categorías y cosas con varias fotos, detalles y palabras para buscar",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "detodito"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await p.locator(".pnl-nav-in button").filter({ hasText: /^Lo que vendes$/ }).first().click(); await p.waitForTimeout(500);
      afirmar(await p.getByText(/^Muebles \(5\)$/).first().isVisible(), "las cosas agrupadas por categoría");
      await p.getByText("Sillón de cuero con tachas", { exact: true }).first().click(); await p.waitForTimeout(400);
      igual(await p.locator(".fotos-rejilla .foto-mini").count(), 2, "las dos fotos del sillón");
      afirmar(await p.getByText("Detalles").first().isVisible(), "el campo de detalles");
      afirmar(await p.getByText("Palabras para buscar (opcional)").first().isVisible(), "las palabras para buscar");
      sinErrores(errs, "el panel de detodito");
      await ctx.close();
    },
  },
  {
    nombre: "Detodito al mayor: aviso con la compra mínima, «de a 100» y no deja enviar hasta llegar al mínimo",
    async fn(base) {
      const contenido = {
        negocio: { whatsapp: "584141234567" },
        mayor: { activo: true, minimo: 1000, monto: 0, nota: "Cajas con tu logo en 5 días." },
        catalogo: { categorias: [{ id: "cajas", nombre: "Cajas" }], productos: [{ id: "c1", cat: "cajas", nombre: "Caja kraft", precio: 0.5, paso: 100, fotos: [] }, { id: "c2", cat: "cajas", nombre: "Etiqueta", precio: 0.1, fotos: [] }] },
      };
      const { ctx, p, errs, enviados } = await abrir(base, contenido, null, 360);
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      afirmar(await p.isVisible("#mayor"), "sale el aviso de ventas al mayor");
      igual(await texto(p, "#mayor-min"), "Compra mínima: 1.000 unidades", "la compra mínima");
      afirmar(/de a 100/.test(await texto(p, '#lista .etq[data-pid="c1"]')), "dice que se vende de a 100");
      for (let i = 0; i < 3; i++) { await tocar(p, '#lista [data-mas="c1"]'); await p.waitForTimeout(150); }
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      igual(await texto(p, "#lineas .num"), "300", "cada toque suma 100");
      igual(await texto(p, "#minimo-hoja"), "Te faltan 700 unidades para la compra mínima", "dice cuánto falta");
      await p.evaluate(() => {
        const n = document.querySelector("#cliente"); n.value = "Ana"; n.dispatchEvent(new Event("input", { bubbles: true }));
        const r = document.querySelector("#t-llevar"); r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true }));
      });
      await p.evaluate(() => { const r = document.querySelector("#pago input:not([disabled])"); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); } });
      await tocar(p, "#enviar"); await p.waitForTimeout(400);
      igual(enviados.length, 0, "con 300 no se envía");
      afirmar(/700 unidades/.test(await texto(p, "#error")), "el error dice cuánto falta");
      for (let i = 0; i < 7; i++) { await tocar(p, '#lineas [data-mas="c1"]'); await p.waitForTimeout(100); }
      afirmar(/Ya llegaste/.test(await texto(p, "#minimo-hoja")), "llegó a la compra mínima");
      await tocar(p, "#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length >= 1, "con 1.000 sí se envía");
      const m = mensaje(enviados[0]);
      afirmar(/\*Venta:\* Al mayor/.test(m) && /1000x Caja kraft - \$500\.00/.test(m), "el mensaje dice al mayor y las 1000 cajas:\n" + m);
      sinErrores(errs, "detodito al mayor");
      await ctx.close();
    },
  },
];
