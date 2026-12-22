/* Personalizados («El drop del taller»): elegir un diseño y su color, con el nombre y el número de cada jugador;
   el precio por cantidad baja con todas las piezas del mismo producto; «Crea el tuyo» con logo (que no sale del
   teléfono), textos por los dos lados y tallas; el pedido por WhatsApp; y las medallas, trofeos y placas. */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = async (p, sel) => { await p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error("no está " + s); e.click(); }, sel); await p.waitForTimeout(120); };
const escribir = async (p, sel, v) => { await p.evaluate(([s, v]) => { const i = document.querySelector(s); if (!i) throw new Error("no está " + s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }, [sel, v]); await p.waitForTimeout(120); };
const mensaje = (url) => new URL(url).searchParams.get("text") || "";
const marcarPago = (p) => p.evaluate(() => { const r = [...document.querySelectorAll("#pago input[type=radio]")].find((x) => !x.disabled); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); r.click(); } });

async function abrir(base, contenido, op) {
  op = op || {};
  const ctx = await contexto({ extra: { viewport: { width: 360, height: 780 }, reducedMotion: "reduce" } });
  const enviados = [], salidas = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); else if (r.method() !== "GET") salidas.push((r.postData() || "").slice(0, 4000)); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (op.alPedir) op.alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Medallas Prueba", plantilla: "personalizados", contenido, actualizado: "2026-12-14", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  if (op.antes) await op.antes(ctx);
  const p = await ctx.newPage(), errs = errores(p);
  await p.clock.setFixedTime(new Date("2026-12-14T10:00:00-04:00")); // lunes 10 am: abierto
  await p.goto(base + "/t/personalizados/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  return { ctx, p, errs, enviados, salidas };
}

const dis = (id, nombre, producto, arte, precio, extra) => Object.assign({ id, nombre, producto, arte, diseno: "", foto: "", desc: "", precio, escalas: [], colores: ["rojo", "rey"], colores2: [], tallas: ["S", "M"], pide: "", sello: "", agotado: false }, extra || {});
const CONTENIDO = {
  negocio: { whatsapp: "584141234567" },
  catalogo: { productos: [
    dis("d1", "Franela de equipo", "franela", "equipo", 14, { escalas: [["3", "12"]] }),
    dis("d2", "Medalla de torneo", "medalla", "lugar", 4, { colores: ["dorado", "plateado"], colores2: ["rojo", "rey"], tallas: [], sello: "vendido" }),
    dis("d3", "Gorra vieja", "gorra", "parche", 12, { tallas: [], agotado: true }),
    dis("d4", "Taza con nombre", "taza", "cafe", 8, { colores: ["blanco"], tallas: [], pide: "Nombre para la taza" }),
  ] },
  taller: { aviso: "", productos: [
    { id: "x1", nombre: "Franela", tipo: "franela", precio: 12, espalda: 3, escalas: [["6", "10"]], colores: ["negro", "blanco"], colores2: [], tallas: ["S", "M", "L"], nota: "", agotado: false },
    { id: "x2", nombre: "Placa", tipo: "placa", precio: 25, espalda: 0, escalas: [["5", "20"]], colores: ["madera", "negro"], colores2: ["dorado", "plateado"], tallas: [], nota: "", agotado: false },
    { id: "x3", nombre: "Taza", tipo: "taza", precio: 7, espalda: 0, escalas: [], colores: ["blanco"], colores2: [], tallas: [], nota: "", agotado: true },
  ] },
};
// Un cuadrado rojo sobre blanco, como el logo de una foto
const LOGO = (p) => p.evaluate(() => { const c = document.createElement("canvas"); c.width = c.height = 200; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 200, 200); x.fillStyle = "#d62839"; x.fillRect(60, 60, 80, 80); return c.toDataURL("image/png").split(",")[1]; });

module.exports = [
  {
    nombre: "Personalizados: cada diseño se pinta del color que se toca; el agotado no se puede pedir (360 px)",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, CONTENIDO);
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      igual(await texto(p, "#nombre"), "Medallas Prueba", "el nombre arriba");
      igual(await p.evaluate(() => document.querySelectorAll("#grilla .pieza").length), 4, "los 4 diseños del dueño");
      const antes = await p.evaluate(() => document.querySelector('[data-pieza="d1"] .dibujo').innerHTML);
      await tocar(p, '[data-pieza="d1"] [data-color="rey"]');
      const luego = await p.evaluate(() => document.querySelector('[data-pieza="d1"] .dibujo').innerHTML);
      afirmar(antes !== luego && /#1E4FA3/i.test(luego), "al tocar azul rey, la franela se pinta de azul");
      const fuera = await p.evaluate(() => { const b = document.querySelector('[data-agregar="d3"]'); return b.disabled + " " + b.textContent.trim(); });
      igual(fuera, "true Agotado", "la gorra agotada sigue a la vista, apagada");
      sinErrores(errs, "personalizados");
      await ctx.close();
    },
  },
  {
    nombre: "Personalizados: nombre y número por franela sin cerrar la ficha, y el precio baja con todas las piezas del mismo diseño",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, CONTENIDO);
      await tocar(p, '[data-agregar="d1"]');
      afirmar(await p.isVisible("#ficha"), "se abre la ficha");
      await tocar(p, "#f-agregar");
      afirmar(/talla/i.test(await texto(p, "#f-error")), "pide la talla: " + (await texto(p, "#f-error")));
      for (const [talla, nombre, num] of [["M", "Castillo", "7"], ["S", "Rivas", "10"], ["M", "Peña", "9"]]) {
        await tocar(p, `#f-tallas [data-talla="${talla}"]`);
        await escribir(p, "#f-c-nombre", nombre); await escribir(p, "#f-c-numero", num);
        await tocar(p, "#f-agregar");
      }
      await tocar(p, "#ficha .cerrar"); await p.waitForTimeout(300);
      afirmar(/\$36\.00/.test(await texto(p, "#barra")), "3 franelas con 3 nombres llegan al precio de 3 o más: 3 × $12 = $36: " + (await texto(p, "#barra")));
      sinErrores(errs, "personalizados");
      await ctx.close();
    },
  },
  {
    nombre: "Personalizados: «Crea el tuyo» con logo, textos adelante y atrás y tallas; el logo no sale del teléfono y el pedido llega por WhatsApp",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados, salidas } = await abrir(base, CONTENIDO, { alPedir: (c) => pedidos.push(c) });
      await tocar(p, "#c-agregar");
      afirmar((await texto(p, "#c-error")).length > 5, "sin nada escrito explica qué falta: " + (await texto(p, "#c-error")));
      afirmar(await p.evaluate(() => { const b = document.querySelector('[data-prod="x3"]'); return b.disabled || b.getAttribute("aria-disabled") === "true"; }), "la taza agotada no se puede elegir");
      await p.setInputFiles("#archivo", { name: "escudo.png", mimeType: "image/png", buffer: Buffer.from(await LOGO(p), "base64") });
      await p.waitForTimeout(700);
      afirmar(await p.evaluate(() => !!document.querySelector("#vista image")), "el logo se ve estampado en la franela");
      afirmar(/Fondo quitado/.test(await texto(p, "#c-logo")), "y se le quitó el fondo blanco");
      await escribir(p, "#c-l1", "Los Tigres");
      await tocar(p, '#c-caras2 [data-cara="espalda"]');
      await escribir(p, "#c-l1", "Campeones"); await escribir(p, "#c-l2", "2026");
      await escribir(p, '[data-cant="t:M"]', "4"); await escribir(p, '[data-cant="t:L"]', "2");
      // 6 piezas: $10 cada una + $3 por la espalda = $13 × 6 = $78
      afirmar(/\$78\.00/.test(await texto(p, "#c-total")), "el total con el precio por cantidad y la espalda: " + (await texto(p, "#c-total")));
      await tocar(p, "#c-agregar"); await p.waitForTimeout(500);
      afirmar(await p.isVisible("#hoja"), "se abre el pedido");
      await tocar(p, "#t-llevar");
      await escribir(p, "#cliente", "Ana Pérez"); await marcarPago(p);
      await tocar(p, "#enviar"); await p.waitForTimeout(1200);
      afirmar(enviados.length >= 1, "abrió WhatsApp: " + (await texto(p, "#error")));
      const m = mensaje(enviados[enviados.length - 1]);
      for (const t of ["6x Franela", "M x4, L x2", "mi logo (escudo.png)", "Los Tigres", "Campeones", "2026", "Te mando mi logo", "$78.00"]) afirmar(m.includes(t), "el mensaje dice «" + t + "»: " + m);
      afirmar(/Falta mandar tu logo/.test(await texto(p, "#hoja")), "y al final le recuerda mandar el logo");
      igual(pedidos.length, 1, "se registró el pedido");
      afirmar(!salidas.some((x) => /data:image|base64|escudo/.test(x)), "el logo del cliente no se manda a ningún servidor");
      sinErrores(errs, "personalizados");
      await ctx.close();
    },
  },
  {
    nombre: "Personalizados: medallas con cinta y placas con chapa (reconocimientos), y el texto que pide el dueño",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, CONTENIDO);
      await tocar(p, '[data-agregar="d2"]');
      const f = await texto(p, "#ficha-datos");
      afirmar(/Cinta/.test(f), "la medalla deja elegir la cinta: " + f);
      afirmar(!(await p.evaluate(() => !!document.querySelector("#f-tallas [data-talla]"))), "y no pide talla");
      await tocar(p, "#ficha .cerrar"); await p.waitForTimeout(250);
      await tocar(p, '[data-agregar="d4"]');
      afirmar(/Nombre para la taza/.test(await texto(p, "#ficha-datos")), "sale el campo que puso el dueño");
      await tocar(p, "#f-agregar");
      afirmar(/Nombre para la taza/.test(await texto(p, "#f-error")), "y lo pide antes de agregar: " + (await texto(p, "#f-error")));
      await tocar(p, "#ficha .cerrar"); await p.waitForTimeout(250);
      await tocar(p, '[data-prod="x2"]');
      afirmar(/Color de la chapa/.test(await texto(p, "#c-cinta")), "la placa deja elegir la chapa: " + (await texto(p, "#c-cinta")));
      await escribir(p, "#c-l1", "María Pérez"); await escribir(p, "#c-cant input", "5");
      afirmar(/\$100\.00/.test(await texto(p, "#c-total")), "5 placas a $20 = $100: " + (await texto(p, "#c-total")));
      sinErrores(errs, "personalizados");
      await ctx.close();
    },
  },
  {
    nombre: "Personalizados: la franela con el diseño en la espalda sale puesta en el modelo, con el color y el nombre que se eligen; se puede apagar y, si la foto falla, vuelve el dibujo",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, CONTENIDO);
      const portada = () => p.evaluate(() => { const e = document.querySelector("#estrella"), t = e.querySelector(".puesto-tela"); return { modelo: !!e.querySelector(".puesto"), dibujo: !!e.querySelector(".dibujo"), tela: t ? getComputedStyle(t).backgroundColor : "", foto: (e.querySelector("[data-modelo]") || {}).naturalWidth || 0 }; });
      const a = await portada();
      afirmar(a.modelo && !a.dibujo && a.foto > 0, "la portada muestra la franela puesta en el modelo: " + JSON.stringify(a));
      await tocar(p, '#estrella-colores [data-color="rey"]'); await p.waitForTimeout(500);
      const [r, , b] = (await portada()).tela.match(/\d+/g).map(Number); // un poco más clara que el color puro: la luz de los pliegues la oscurece
      afirmar(b > 140 && r < 70, "la tela del modelo se pinta de azul rey: " + (await portada()).tela);
      await tocar(p, '[data-agregar="d1"]');
      await escribir(p, "#f-c-nombre", "Castillo");
      afirmar(/CASTILLO/i.test(await p.evaluate(() => document.querySelector("#ficha-ver .puesto .estampa-sola").textContent)), "en la ficha se lee el nombre escrito en la espalda del modelo");
      sinErrores(errs, "personalizados");
      await ctx.close();
      // apagado en el panel, y un diseño que va adelante: sale el dibujo
      for (const [caso, c] of [["apagado", Object.assign({}, CONTENIDO, { portada: { estrella: "d1", modelo: false } })], ["adelante", Object.assign({}, CONTENIDO, { catalogo: { productos: [dis("d1", "Franela", "franela", "equipo", 14, { lado: "frente" })] } })]]) {
        const q = await abrir(base, c);
        igual(await q.p.evaluate(() => !!document.querySelector("#estrella .dibujo") && !document.querySelector("#estrella .puesto")), true, caso + ": sale el dibujo de la franela");
        await q.ctx.close();
      }
      const f = await abrir(base, CONTENIDO, { antes: (x) => x.route(/img\/modelo\.webp/, (r) => r.abort()) });
      igual(await f.p.evaluate(() => !!document.querySelector("#estrella .dibujo")), true, "si la foto del modelo no carga, vuelve el dibujo");
      await f.ctx.close();
    },
  },
];
