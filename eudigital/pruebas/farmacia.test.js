/* Farmacia: cada departamento es una página con su dirección y «atrás» vuelve al inicio; los más vendidos los
   marca el dueño; los carteles de promoción rebajan solos el precio (en la tarjeta, el pedido y el mensaje) y se
   quitan al vencer; con récipe se pide enviando la foto en Venezuela y en España o EE. UU. dice «Consultar»; los
   controlados solo en la farmacia; la farmacia de turno; el genérico más económico; sin departamentos, todo en
   una sola página; y lo vencido sale agotado mientras el panel avisa lo que está por vencer. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const visible = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.closest("[hidden]"); }, sel);
const tocar = (p, sel, veces) => p.evaluate(([s, n]) => { for (let i = 0; i < n; i++) document.querySelector(s).click(); }, [sel, veces || 1]);
const escribir = (p, sel, v) => p.evaluate(([s, v]) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); }, [sel, v]);
// Los productos, departamentos o secciones que hay en un lugar de la página, en orden
const ids = (p, sel) => p.evaluate((s) => [...document.querySelectorAll(s)].map((e) => e.dataset.pid || e.dataset.ir || e.id), sel);
const hash = (p) => p.evaluate(() => location.hash);
const elegirPago = (p) => p.evaluate(() => { const r = document.querySelector("#pago input[type=radio]:not([disabled])"); if (r) r.click(); });
// El día de hoy donde está la farmacia (Venezuela)
const hoyVE = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Caracas" });

async function abrir(base, contenido, opc) {
  opc = opc || {};
  const ctx = await contexto(opc.escritorio ? { escritorio: true } : {});
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (opc.alPedir) opc.alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) {
      const c = Object.assign({ negocio: { whatsapp: "584141234567" }, animaciones: { productos: "ninguna" } }, contenido);
      return { body: [{ id: "s-1", slug: "prueba", nombre: "Farmacia Prueba", plantilla: "farmacia", contenido: c, actualizado: "2026-12-04", con_marca: false, eu_stock: opc.stock || [] }] };
    }
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.goto(base + "/t/farmacia/?n=prueba" + (opc.idioma ? "&lang=" + opc.idioma : "") + (opc.hash || ""), { waitUntil: "networkidle" });
  await p.waitForTimeout(800);
  return { ctx, p, errs, enviados };
}
// El último día del mes que viene n meses después de hoy (los envases dicen «VENCE 03/2027»)
const finDeMes = (n) => { const [y, m] = hoyVE().split("-").map(Number); return new Date(Date.UTC(y, m - 1 + n + 1, 0)).toISOString().slice(0, 10); };
const diasHasta = (iso) => Math.round((Date.parse(iso + "T00:00:00Z") - Date.parse(hoyVE() + "T00:00:00Z")) / 86400000);
const cartel = (id, titulo, enlace, descuento, extra) => Object.assign({ id, titulo, detalle: "", enlace, descuento, hasta: "", color: "#F2B21B", dibujo: "otro", foto: "", activo: true }, extra);

module.exports = [
  {
    nombre: "Farmacia: cada departamento es una página con su dirección y «atrás» vuelve al inicio",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, {});
      igual(await ids(p, "#lista-deptos .depto"), ["medicinas", "personal", "cabello", "maquillaje", "bebes", "snacks", "mascotas", "salud"], "los departamentos del inicio");
      afirmar(await visible(p, "#deptos") && await visible(p, "#recipe"), "el inicio muestra los departamentos y «¿Tienes un récipe?»");
      afirmar(!(await visible(p, "#secciones")) && !(await visible(p, "#depto-cab")), "el inicio no muestra las secciones de productos");
      igual(await p.evaluate(() => document.querySelector("#chips [data-inicio]").getAttribute("aria-current")), "page", "«Inicio» marcado");
      // Entrar a Mascotas
      await tocar(p, '#lista-deptos [data-ir="mascotas"]'); await p.waitForTimeout(300);
      igual(await hash(p), "#mascotas", "la dirección del departamento");
      igual(await p.evaluate(() => document.title), "Mascotas · Farmacia Prueba", "el título de la pestaña");
      igual(await texto(p, "#depto-t"), "Mascotas", "el título del departamento");
      afirmar(/7 productos/.test(await texto(p, "#depto-cab")), "cuántos productos tiene: " + await texto(p, "#depto-cab"));
      igual(await ids(p, "#secciones .bloque"), ["cat-perros", "cat-gatos", "cat-cuidado-mascotas"], "sus categorías");
      afirmar(!(await visible(p, "#deptos")) && !(await visible(p, "#top")) && !(await visible(p, "#recipe")), "sin lo del inicio");
      afirmar(await visible(p, "#otros") && !(await ids(p, "#lista-otros .depto")).includes("mascotas"), "abajo, los otros departamentos");
      igual(await p.evaluate(() => document.querySelector('#chips [data-ir="mascotas"]').getAttribute("aria-current")), "page", "su botón de arriba marcado");
      afirmar(await p.evaluate(() => document.activeElement && document.activeElement.id === "depto-t"), "el lector de pantalla llega al título del departamento");
      // «Atrás» del teléfono vuelve al inicio y «adelante» al departamento
      await p.goBack(); await p.waitForTimeout(400);
      igual(await hash(p), "", "atrás: sin la dirección del departamento");
      afirmar(await visible(p, "#deptos") && !(await visible(p, "#secciones")), "atrás vuelve al inicio");
      await p.goForward(); await p.waitForTimeout(400);
      igual(await texto(p, "#depto-t"), "Mascotas", "adelante vuelve al departamento");
      // El botón «Inicio» de arriba
      await tocar(p, "#chips [data-inicio]"); await p.waitForTimeout(300);
      afirmar(await visible(p, "#deptos") && (await hash(p)) === "", "«Inicio» vuelve al inicio");
      sinErrores(errs, "la farmacia por departamentos");
      await ctx.close();
      // Un enlace compartido abre directo en el departamento; una dirección que no existe abre el inicio
      const b = await abrir(base, {}, { hash: "#snacks" });
      igual(await texto(b.p, "#depto-t"), "Snacks y bebidas", "abre directo en el departamento");
      igual(await ids(b.p, "#secciones .bloque"), ["cat-snacks", "cat-bebidas"], "con sus categorías");
      sinErrores(b.errs, "la farmacia abierta en un departamento");
      await b.ctx.close();
      const c = await abrir(base, {}, { hash: "#no-existe" });
      afirmar(await visible(c.p, "#deptos") && !(await visible(c.p, "#depto-cab")), "una dirección que no existe abre el inicio");
      await c.ctx.close();
    },
  },
  {
    nombre: "Farmacia: los más vendidos los marca el dueño, el buscador busca en todos los departamentos y el genérico más económico",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, {});
      // En el orden de la lista del dueño y con su puesto
      const top = await p.evaluate(() => [...document.querySelectorAll("#fila-top .prod")].map((a) => a.dataset.pid + ":" + a.querySelector(".rango").textContent));
      igual(top, ["d1:1", "g1:2", "e2:3", "p5:4", "h1:5", "m4:6", "b1:7", "s1:8", "k1:9"], "los más vendidos");
      igual(await texto(p, '#fila-top [data-pid="g1"] .sello.top'), null, "en su fila no repite el sello");
      igual(await texto(p, '#fila-ofertas [data-pid="g1"] .sello.top'), "Más vendido", "en otra fila lleva el sello «Más vendido»");
      // El buscador: por nombre, componente, síntoma o departamento, desde cualquier página
      await tocar(p, '#lista-deptos [data-ir="mascotas"]'); await p.waitForTimeout(300);
      await escribir(p, "#buscar", "loratadina"); await p.waitForTimeout(400);
      afirmar(await visible(p, "#resultados") && !(await visible(p, "#depto-cab")) && !(await visible(p, "#secciones")), "los resultados reemplazan la página del departamento");
      igual(await ids(p, "#resultados .prod"), ["g1"], "por nombre");
      await escribir(p, "#buscar", "acetaminofen"); await p.waitForTimeout(400);
      const acet = await ids(p, "#resultados .prod");
      afirmar(["d1", "d2", "d4"].every((x) => acet.includes(x)), "por componente, sin tilde: " + acet);
      await escribir(p, "#buscar", "fiebre"); await p.waitForTimeout(400);
      const fiebre = await ids(p, "#resultados .prod");
      afirmar(fiebre.includes("d1") && fiebre.includes("d3"), "por síntoma: " + fiebre);
      await escribir(p, "#buscar", "mascotas"); await p.waitForTimeout(400);
      igual(await ids(p, "#resultados .prod"), ["k1", "k2", "k3", "k4", "k5", "k6", "k7"], "por departamento");
      await tocar(p, "#buscar-borrar"); await p.waitForTimeout(300);
      afirmar(await visible(p, "#depto-cab") && !(await visible(p, "#resultados")), "al borrar vuelve a la página donde estaba");
      // El de marca ofrece el genérico más económico (misma forma y concentración); el jarabe infantil no
      await tocar(p, '#chips [data-ir="medicinas"]'); await p.waitForTimeout(300);
      igual(await texto(p, '#secciones [data-pid="d2"] .equiv'), "Genérico desde $1.10", "el de marca muestra el genérico");
      igual(await texto(p, '#secciones [data-pid="d4"] .equiv'), null, "un jarabe no se cambia por tabletas");
      await tocar(p, '#secciones [data-pid="d2"] .equiv'); await p.waitForTimeout(300);
      igual(await p.evaluate(() => [...document.querySelectorAll("#ficha-b .equivalentes .equi")].map((b) => b.dataset.ficha)), ["d1", "d4"], "con el mismo componente, de la más económica a la más cara");
      sinErrores(errs, "los más vendidos y el buscador");
      await ctx.close();
    },
  },
  {
    nombre: "Farmacia: los carteles de promoción rebajan solos el precio en la tarjeta, el pedido y el mensaje",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, {}, { alPedir: (c) => pedidos.push(c) });
      igual(await p.evaluate(() => [...document.querySelectorAll("#lista-promos .promo h3")].map((h) => h.textContent)), ["20% en snacks", "15% en comida para perros", "Semana del cabello"], "los carteles, en el orden del dueño");
      igual(await p.evaluate(() => [...document.querySelectorAll("#lista-promos .promo")].map((x) => (x.querySelector(".promo-pct") || {}).textContent || "")), ["-20%", "-15%", ""], "el % de cada cartel");
      afirmar(await p.evaluate(() => !!(document.querySelector("#top").compareDocumentPosition(document.querySelector("#promos")) & Node.DOCUMENT_POSITION_FOLLOWING)), "los carteles salen abajo, después de los más vendidos");
      igual(await p.evaluate(() => Object.fromEntries([...document.querySelectorAll("#lista-deptos .depto")].map((d) => [d.dataset.ir, (d.querySelector(".depto-promo") || {}).textContent || ""]))),
        { medicinas: "", personal: "", cabello: "Promo", maquillaje: "", bebes: "", snacks: "Hasta -20%", mascotas: "Hasta -15%", salud: "" }, "las etiquetas de los departamentos");
      // «Ver productos» lleva a su categoría, dentro de su departamento
      await tocar(p, "#lista-promos .promo-ver"); await p.waitForTimeout(500);
      igual(await hash(p), "#snacks", "el cartel lleva a Snacks y bebidas");
      // Galletas: $1.90 → $1.52, con la cinta y el precio de antes tachado; las bebidas no entran
      igual(await texto(p, '#secciones [data-pid="s1"] .precio'), "$1.52", "precio rebajado");
      igual(await texto(p, '#secciones [data-pid="s1"] .antes'), "$1.90", "precio de antes");
      igual(await texto(p, '#secciones [data-pid="s1"] .cinta'), "-20%", "la cinta");
      igual(await texto(p, '#secciones [data-pid="s6"] .antes'), null, "las bebidas no tienen la promoción de los snacks");
      // Con varias presentaciones, cada una rebajada
      await tocar(p, '#secciones [data-pid="s3"] [data-ficha]'); await p.waitForTimeout(300);
      afirmar(/\$0\.96\s*\$1\.20/.test(await texto(p, "#ficha-opciones .opcion")), "la bolsa pequeña rebajada: " + await texto(p, "#ficha-opciones .opcion"));
      await tocar(p, '#ficha-opciones [data-mas="s3"][data-op="Bolsa 45 g"]'); await p.waitForTimeout(200);
      await p.keyboard.press("Escape"); await p.waitForTimeout(300);
      await tocar(p, '#secciones [data-mas="s1"]'); await p.waitForTimeout(200);
      igual(await texto(p, "#total-barra"), "$4.48", "productos rebajados + delivery");
      // El pedido y el mensaje llevan el precio rebajado
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      afirmar(/\$1\.52\s*\$1\.90/.test(await texto(p, "#lineas")), "la línea con el precio de antes tachado: " + await texto(p, "#lineas"));
      await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1, casa 2"); await elegirPago(p);
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length, "no abrió WhatsApp");
      const msj = new URL(enviados[0]).searchParams.get("text") || "";
      ["*¡Nuevo pedido en Farmacia Prueba!* 💊", "- 1x Papas fritas clásicas (Bolsa 45 g) - $0.96 (promo -20%)", "- 1x Galletas con chispas de chocolate (Paquete 150 g) - $1.52 (promo -20%)",
        "*Productos:* $2.48", "*Total a pagar:* $4.48"].forEach((t) => afirmar(msj.includes(t), "el mensaje debía decir «" + t + "»:\n" + msj));
      afirmar(pedidos.length === 1 && Number(pedidos[0].p_total) === 4.48, "registra el pedido con la rebaja: " + JSON.stringify(pedidos[0] && pedidos[0].p_total));
      sinErrores(errs, "la farmacia con carteles");
      await ctx.close();
    },
  },
  {
    nombre: "Farmacia: un cartel vencido o apagado no sale ni rebaja; el que vence hoy sí; los de récipe nunca se rebajan",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, { carteles: { activo: true, titulo: "Promociones", lista: [
        cartel("a", "Vencida", "c:snacks", 20, { hasta: "2026-01-01" }),
        cartel("b", "Apagada", "c:perros", 30, { activo: false }),
        cartel("c", "Hoy último día", "c:bebidas", 10, { hasta: hoyVE() }),
        cartel("d", "Tensión controlada", "c:cronicos", 10),
      ] } });
      igual(await p.evaluate(() => [...document.querySelectorAll("#lista-promos .promo h3")].map((h) => h.textContent)), ["Hoy último día", "Tensión controlada"], "solo los vigentes y encendidos");
      igual(await p.evaluate(() => [...document.querySelectorAll("#lista-promos .promo")].map((x) => (x.querySelector(".promo-pct") || {}).textContent || "")), ["-10%", ""], "sin % en el cartel de productos con récipe");
      afirmar(/^Hasta el \d{1,2} de [a-z]+$/.test(await texto(p, "#lista-promos .promo-hasta")), "dice hasta cuándo: " + await texto(p, "#lista-promos .promo-hasta"));
      igual(await p.evaluate(() => Object.fromEntries([...document.querySelectorAll("#lista-deptos .depto")].map((d) => [d.dataset.ir, (d.querySelector(".depto-promo") || {}).textContent || ""]))),
        { medicinas: "Promo", personal: "", cabello: "", maquillaje: "", bebes: "", snacks: "Hasta -10%", mascotas: "", salud: "" }, "las etiquetas de los departamentos");
      await tocar(p, '#chips [data-ir="snacks"]'); await p.waitForTimeout(300);
      igual(await texto(p, '#secciones [data-pid="s1"] .precio'), "$1.90", "el vencido no rebaja");
      igual(await texto(p, '#secciones [data-pid="s6"] .precio'), "$1.44", "el de hoy rebaja: $1.60 − 10%");
      await tocar(p, '#chips [data-ir="mascotas"]'); await p.waitForTimeout(300);
      igual(await texto(p, '#secciones [data-pid="k2"] .precio'), "$9.20", "el apagado no rebaja");
      await tocar(p, '#chips [data-ir="medicinas"]'); await p.waitForTimeout(300);
      igual(await texto(p, '#secciones [data-pid="c1"] .precio'), "$4.20", "los de récipe no se rebajan");
      igual(await texto(p, '#secciones [data-pid="c1"] .antes'), null, "ni salen con precio tachado");
      sinErrores(errs, "los carteles vencidos");
      await ctx.close();
    },
  },
  {
    nombre: "Farmacia: con récipe se pide enviando la foto; en España y EE. UU. dice «Consultar»; los controlados, solo en la farmacia",
    async fn(base) {
      // Venezuela: se agrega, pide confirmar el récipe y el mensaje lo avisa
      const { ctx, p, errs, enviados } = await abrir(base, {});
      await tocar(p, '#chips [data-ir="medicinas"]'); await p.waitForTimeout(300);
      igual(await texto(p, '#secciones [data-pid="c1"] .sello.rx'), "℞Con récipe", "el sello");
      await tocar(p, '#secciones [data-mas="c1"]'); await p.waitForTimeout(200);
      igual(await texto(p, "#cuenta"), "1", "se agrega al pedido");
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
      afirmar(await visible(p, "#caja-rx") && /Losartán potásico 50 mg/.test(await texto(p, "#rx-txt")), "pide confirmar el récipe");
      await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await elegirPago(p);
      await p.click("#enviar"); await p.waitForTimeout(300);
      igual(await texto(p, "#error"), "Confirma que tienes el récipe médico.", "sin confirmar el récipe no se envía");
      afirmar(!enviados.length, "no debía abrir WhatsApp");
      await p.evaluate(() => document.querySelector("#rx-ok").click());
      await p.click("#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length, "no abrió WhatsApp");
      const msj = new URL(enviados[0]).searchParams.get("text") || "";
      afirmar(msj.includes("⚕️ *Con récipe:* Losartán potásico 50 mg") && msj.includes("Envío la foto del récipe por este chat"), "el mensaje avisa del récipe:\n" + msj);
      sinErrores(errs, "la farmacia con récipe");
      await ctx.close();
      // El dueño apaga los pedidos con récipe: «Consultar» por WhatsApp
      const off = await abrir(base, { farmacia: { recetas: false } });
      afirmar(await visible(off.p, "#recipe"), "sigue el botón para cotizar el récipe");
      await tocar(off.p, '#chips [data-ir="medicinas"]'); await off.p.waitForTimeout(300);
      afirmar(await off.p.$('[data-ctl="c1"] a.consultar') && !(await off.p.$('[data-ctl="c1"] [data-mas]')), "con los pedidos con récipe apagados dice «Consultar»");
      await off.ctx.close();
      // España y EE. UU.: la ley no deja vender por internet lo que necesita receta
      for (const [pais, wa] of [["ES", "34612345678"], ["US", "13055551234"]]) {
        const x = await abrir(base, { negocio: { whatsapp: wa, pais } });
        afirmar(!(await visible(x.p, "#recipe")), "sin «Cotiza tu receta» en " + pais);
        await tocar(x.p, '#chips [data-ir="medicinas"]'); await x.p.waitForTimeout(300);
        igual(await texto(x.p, '#secciones [data-pid="c1"] .sello.rx'), "℞Con receta", "en " + pais + " es receta");
        const enlace = await x.p.evaluate(() => { const a = document.querySelector('[data-ctl="c1"] a.consultar'); return a ? decodeURIComponent(a.href) : ""; });
        afirmar(/wa\.me/.test(enlace) && /receta médica/.test(enlace), "«Consultar» por WhatsApp en " + pais + ": " + enlace);
        afirmar(!(await x.p.$('[data-ctl="c1"] [data-mas]')) && await x.p.$('[data-ctl="d2"] [data-mas]'), "en " + pais + " los de venta libre sí se piden");
        sinErrores(x.errs, "la farmacia en " + pais);
        await x.ctx.close();
      }
      // Los controlados salen en la página, pero no se piden; ni ellos ni los de récipe van a «Los más vendidos»
      const prod = (id, nombre, receta) => ({ id, cat: "dolor", nombre, componente: "", lab: "Lab", dibujo: "caja-azul", presentaciones: [["Caja x 30 tabletas", 5]], receta, masVendido: true, destacado: true });
      const ctl = await abrir(base, { catalogo: { productos: [prod("z1", "Clonazepam 2 mg", "controlado"), prod("z2", "Losartán 50 mg", "si"), prod("z3", "Ibuprofeno 400 mg", "no")] } });
      igual(await ids(ctl.p, "#fila-top .prod"), ["z3"], "los más vendidos: nunca los de récipe ni los controlados");
      igual(await ids(ctl.p, "#fila-ofertas .prod"), ["z3"], "las ofertas tampoco");
      await tocar(ctl.p, '#chips [data-ir="medicinas"]'); await ctl.p.waitForTimeout(300);
      igual(await texto(ctl.p, '#secciones [data-ctl="z1"]'), "Solo en la farmacia", "el controlado no se pide por la página");
      igual(await texto(ctl.p, '#secciones [data-pid="z1"] .sello.ctl'), "Controlado", "su sello");
      sinErrores(ctl.errs, "la farmacia con controlados");
      await ctl.ctx.close();
    },
  },
  {
    nombre: "Farmacia: de turno la cruz parpadea y dice que atiende las 24 horas",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, { hoy: { deTurno: true } });
      igual(await texto(p, "#letrero-txt"), "De turno", "la cruz dice de turno");
      afirmar(await p.evaluate(() => document.querySelector("#letrero").classList.contains("turno") && document.querySelector("#estado").classList.contains("turno")), "la cruz parpadea de turno");
      igual(await texto(p, "#estado span"), "De turno: abierto las 24 horas", "el estado");
      sinErrores(errs, "la farmacia de turno");
      await ctx.close();
    },
  },
  {
    nombre: "Farmacia sin departamentos: las categorías una debajo de otra, con sus carteles",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, { catalogo: { departamentos: [] } });
      afirmar(!(await visible(p, "#deptos")) && await visible(p, "#secciones"), "sin departamentos, todo en el inicio");
      igual((await ids(p, "#secciones .bloque")).length, 21, "las 21 categorías");
      igual(await p.evaluate(() => document.querySelectorAll("#chips [data-cat]").length), 21, "un botón por categoría");
      afirmar(!(await p.$("#chips [data-inicio]")), "sin botón «Inicio»");
      igual(await p.evaluate(() => [...document.querySelectorAll("#lista-promos .promo")].map((x) => { const b = x.querySelector(".promo-ver"); return b ? b.dataset.cat : ""; })), ["snacks", "perros", ""], "los carteles llevan a su categoría (el del departamento ya no tiene a dónde)");
      igual(await texto(p, '#cat-snacks [data-pid="s1"] .precio'), "$1.52", "la rebaja sigue");
      await p.evaluate(() => { location.hash = "mascotas"; }); await p.waitForTimeout(300);
      afirmar(await visible(p, "#secciones") && !(await visible(p, "#depto-cab")), "una dirección de departamento no cambia nada");
      sinErrores(errs, "la farmacia sin departamentos");
      await ctx.close();
    },
  },
  {
    nombre: "Farmacia en inglés: departamentos, más vendidos, carteles y el título de la pestaña",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, {}, { idioma: "en" });
      igual(await texto(p, '#lista-deptos [data-ir="mascotas"] .depto-nombre'), "Pets", "el departamento");
      igual(await texto(p, '#lista-deptos [data-ir="snacks"] .depto-promo'), "Up to -20%", "la etiqueta de la promoción");
      igual(await texto(p, "#top-t"), "Best sellers", "los más vendidos");
      igual(await texto(p, "#lista-promos .promo h3"), "20% off snacks", "el cartel");
      igual(await texto(p, "#chips [data-inicio]"), "Home", "el botón «Inicio»");
      await tocar(p, '#lista-deptos [data-ir="mascotas"]'); await p.waitForTimeout(400);
      igual(await p.evaluate(() => document.title), "Pets · Farmacia Prueba", "el título de la pestaña");
      igual(await texto(p, "#depto-t"), "Pets", "el título del departamento");
      afirmar(/7 products/.test(await texto(p, "#depto-cab")), "cuántos productos: " + await texto(p, "#depto-cab"));
      sinErrores(errs, "la farmacia en inglés");
      await ctx.close();
    },
  },
  {
    nombre: "Panel de la farmacia: departamentos, categorías por departamento y un cartel con descuento para un departamento",
    async fn(base) {
      const ctx = await contexto();
      const guardados = [];
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") guardados.push(q.cuerpo);
        return basePanel(q, "farmacia");
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      const pestana = (t) => p.locator(".pnl-nav-in button").filter({ hasText: new RegExp("^" + t + "$") }).first().click();
      await pestana("Productos"); await p.waitForTimeout(500);
      const cuerpo = await p.locator("main").innerText();
      afirmar(/Departamentos\s*\(8\)/.test(cuerpo), "la lista de departamentos");
      afirmar(/Mascotas\s*\(3\)/.test(cuerpo) && /Medicinas\s*\(6\)/.test(cuerpo), "las categorías agrupadas por departamento");
      await pestana("Carteles de promoción"); await p.waitForTimeout(500);
      await p.getByText("15% en comida para perros", { exact: true }).first().click(); await p.waitForTimeout(500);
      const enlace = p.getByLabel("¿Qué productos promociona?");
      igual(await enlace.inputValue(), "c:perros", "el cartel apunta a la categoría");
      await enlace.selectOption("d:mascotas");
      const pct = p.getByLabel("Descuento automático");
      await pct.fill("25"); await pct.dispatchEvent("input"); await pct.dispatchEvent("change");
      await p.getByRole("button", { name: "Listo" }).click(); await p.waitForTimeout(300);
      await p.getByRole("button", { name: "Guardar" }).click(); await p.waitForTimeout(1200);
      const ultimo = guardados.filter((c) => c && c.contenido).pop();
      afirmar(ultimo, "guardó la página");
      const x = (((ultimo.contenido.carteles || {}).lista) || []).find((y) => y.id === "promo-perros");
      afirmar(x && x.enlace === "d:mascotas" && Number(x.descuento) === 25, "guarda el cartel: " + JSON.stringify(x));
      sinErrores(errs, "el panel de la farmacia");
      await ctx.close();
    },
  },
  {
    nombre: "Farmacia: lo vencido sale agotado (y de los más vendidos); el panel avisa «Por vencer», guarda «Vence» y descarga el inventario",
    async fn(base) {
      const fs = require("fs"), os = require("os"), path = require("path");
      const { leerZip } = require("./lib/zip");
      const pronto = finDeMes(1), dias = diasHasta(pronto);
      // 1) La página: el acetaminofén genérico (d1, el más vendido) y el ibuprofeno (d3) con el lote vencido
      const stock = [
        { clave: "catalogo.productos|d1|Caja x 10 tabletas", cantidad: 6, vence: "2026-01-31" },
        { clave: "catalogo.productos|d1|Caja x 20 tabletas", cantidad: 4, vence: "2025-11-30" },
        { clave: "catalogo.productos|d3|Caja x 10 tabletas", cantidad: 5, vence: "2026-01-31" },
        { clave: "catalogo.productos|h1|Frasco 400 ml", cantidad: 8, vence: pronto },
      ];
      let { ctx, p, errs } = await abrir(base, {}, { stock });
      igual(await ids(p, "#fila-top .prod"), ["g1", "e2", "p5", "h1", "m4", "b1", "s1", "k1"], "el vencido sale de los más vendidos");
      await tocar(p, '#chips [data-ir="medicinas"]'); await p.waitForTimeout(300);
      afirmar(await p.evaluate(() => document.querySelector('#secciones [data-pid="d3"]').classList.contains("agotado")), "el ibuprofeno vencido sale agotado");
      igual(await texto(p, '#secciones [data-pid="d3"] button.agregar'), "Agotado", "botón del vencido");
      afirmar(!(await p.evaluate(() => document.querySelector('#secciones [data-pid="d2"] .equiv'))), "no ofrece el genérico vencido como «Genérico desde»");
      await tocar(p, '#chips [data-ir="cabello"]'); await p.waitForTimeout(300);
      afirmar(await p.evaluate(() => !!document.querySelector('#secciones [data-pid="h1"] [data-mas]')), "lo que vence en unas semanas se sigue vendiendo");
      sinErrores(errs, "la farmacia con vencidos");
      await ctx.close();

      // 2) El panel: «Por vencer» en Hoy, el estado de cada fila, el valor sin lo vencido, cambiar «Vence» y el Excel
      let filas = [
        { clave: "catalogo.productos|d3|Caja x 10 tabletas", cantidad: 5, diario: null, dia: hoyVE(), vence: "2026-01-31" },
        { clave: "catalogo.productos|h1|Frasco 400 ml", cantidad: 8, diario: null, dia: hoyVE(), vence: pronto },
        { clave: "catalogo.productos|s1|Paquete 150 g", cantidad: 20, diario: null, dia: hoyVE(), vence: "2028-12-31" },
      ];
      const cambios = [];
      ctx = await contexto();
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_stock")) {
          if (q.metodo === "GET") return { body: filas };
          const k = (/clave=eq\.([^&]+)/.exec(q.url) || [])[1];
          if (q.metodo === "PATCH") { cambios.push(k + " → " + q.cuerpo.vence); filas = filas.map((f) => (f.clave === k ? Object.assign({}, f, q.cuerpo) : f)); return { body: filas.filter((f) => f.clave === k) }; }
          return { body: [] };
        }
        return basePanel(q, "farmacia");
      });
      p = await ctx.newPage(); errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1300);
      const tarjeta = p.locator('section.hoja:has(h2:text-is("Por vencer"))');
      const enHoy = (await tarjeta.innerText()).replace(/\s+/g, " ");
      afirmar(new RegExp("Ibuprofeno 400 mg · Caja x 10 tabletas Vencido Champú anticaspa · Frasco 400 ml Vence en " + dias + " días").test(enHoy), "«Por vencer» en Hoy: " + enHoy);
      afirmar(!/Galletas/.test(enHoy) && /Lo vencido no se vende en tu página/.test(enHoy), "solo lo que vence pronto, y explica lo vencido");
      await tarjeta.getByRole("button", { name: "Ver el stock" }).click(); await p.waitForTimeout(600);
      const resumen = (await p.locator(".stock-resumen").innerText()).replace(/\s+/g, " ");
      afirmar(/Llevas la cuenta de 3 productos · 0 agotados · 1 vencido/.test(resumen), "resumen del stock: " + resumen);
      afirmar(/Valor del inventario: \$85\.20 · a precio de venta, sin lo vencido/.test(resumen), "el valor no cuenta lo vencido (8 × $5.90 + 20 × $1.90): " + resumen);
      const fila = (nombre) => p.locator(".stock-fila", { has: p.getByLabel("Unidades de " + nombre, { exact: true }) });
      igual(await fila("Ibuprofeno 400 mg · Caja x 10 tabletas").locator(".chip-estado").innerText(), "Vencido", "estado del vencido");
      igual(await fila("Champú anticaspa · Frasco 400 ml").locator(".chip-estado").innerText(), "Vence en " + dias + " días", "estado de lo que vence pronto");
      igual(await p.getByLabel("Mes en que vence Galletas con chispas de chocolate · Paquete 150 g").inputValue(), "12", "el mes guardado");
      igual(await p.getByLabel("Año en que vence Galletas con chispas de chocolate · Paquete 150 g").inputValue(), "2028", "el año guardado");
      // Cambiar el vencimiento de las galletas a marzo de 2027: se guarda solo, el último día de ese mes
      await p.getByLabel("Mes en que vence Galletas con chispas de chocolate · Paquete 150 g").selectOption("3"); await p.waitForTimeout(500);
      await p.getByLabel("Año en que vence Galletas con chispas de chocolate · Paquete 150 g").selectOption("2027"); await p.waitForTimeout(700);
      igual(cambios, ["catalogo.productos|s1|Paquete 150 g → 2028-03-31", "catalogo.productos|s1|Paquete 150 g → 2027-03-31"], "fechas guardadas");
      // El Excel del inventario
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "eu-inv-"));
      const [d] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Descargar inventario (Excel)" }).click()]);
      igual(d.suggestedFilename(), "inventario-prueba-" + hoyVE() + ".xlsx", "nombre del Excel");
      await d.saveAs(path.join(tmp, "i.xlsx"));
      const hoja = leerZip(new Uint8Array(fs.readFileSync(path.join(tmp, "i.xlsx"))))["xl/worksheets/sheet1.xml"];
      fs.rmSync(tmp, { recursive: true, force: true });
      const celdas = (hoja.match(/<t xml:space="preserve">[^<]*<\/t>|<v>[^<]*<\/v>/g) || []).map((x) => x.replace(/<[^>]+>/g, ""));
      const desde = (n) => celdas.slice(celdas.indexOf(n), celdas.indexOf(n) + 6);
      igual(celdas.slice(0, 11), ["Inventario · Negocio de Prueba", "Al " + await p.evaluate(() => EU.fecha(EU.hoyISO(), true)) + ". Valor a precio de venta (lo vencido no se vende: vale 0).",
        "Producto", "Presentación", "Unidades hoy", "Vence", "Precio (USD)", "Valor (USD)", "Acetaminofén 500 mg", "Caja x 10 tabletas", "Sin límite"], "encabezado del inventario");
      igual(desde("Ibuprofeno 400 mg"), ["Ibuprofeno 400 mg", "Caja x 10 tabletas", "5", "01/2026 (vencido)", "1.6", "0"], "el vencido vale 0");
      igual(desde("Champú anticaspa"), ["Champú anticaspa", "Frasco 400 ml", "8", pronto.slice(5, 7) + "/" + pronto.slice(0, 4), "5.9", "47.2"], "lo que vence pronto");
      igual(celdas.slice(-2), ["Total", "85.2"], "el total sin lo vencido");
      sinErrores(errs, "el panel de la farmacia");
      await ctx.close();
    },
  },
];
