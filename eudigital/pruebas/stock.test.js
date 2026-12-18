/* Stock en las 15 plantillas que venden productos: en 0 sale agotado, con 2 muestra «Quedan 2», no deja
   pedir el tercero (avisa «Solo quedan 2…») y el pedido manda lo que hay que descontar. */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

// Llenar formularios y tocar sin depender de qué hoja está abierta
const escribir = (p, sel, v) => p.evaluate(([sel, v]) => { document.querySelectorAll(sel).forEach((i) => { i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }); }, [sel, v]);
const tocar = (p, sel) => p.evaluate((sel) => { const e = document.querySelector(sel); if (e) e.click(); return !!e; }, sel);
const marcarTodo = (p) => p.evaluate(() => {
  const nombres = new Set([...document.querySelectorAll("input[type=radio]")].map((r) => r.name));
  nombres.forEach((n) => { if (document.querySelector('input[type=radio][name="' + n + '"]:checked')) return; const r = [...document.querySelectorAll('input[type=radio][name="' + n + '"]')].find((x) => !x.disabled); if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); r.click(); } });
});
const tres = async (p, accion) => { for (let i = 0; i < 3; i++) { await accion(); await p.waitForTimeout(250); } };

// Cómo agregar 3 del producto con stock 2 y enviar el pedido en cada plantilla
const PASOS = {
  async sushi(p, el) {
    await tres(p, () => tocar(p, `[data-ctl="${el[0].dos.id}"] [data-add]`));
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async burgers(p, el) {
    await tres(p, () => tocar(p, `[data-acc="${el[0].dos.id}"] [data-mas]`));
    await tocar(p, "[data-tipo]"); await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await p.evaluate(() => document.getElementById("form").requestSubmit());
  },
  async delicias(p, el) { await menu(p, el); },
  async helados(p, el) { await menu(p, el); },
  async licoreria(p, el) { await menu(p, el); },
  async pizzeria(p, el) {
    await tres(p, () => p.evaluate((n) => { const c = [...document.querySelectorAll("#menuGrid .card")].find((x) => x.querySelector("h3").textContent === n); c.querySelector("[data-add]").click(); }, el[0].dos.nombre));
    await p.waitForTimeout(700);
    await escribir(p, "#cName", "Ana"); await escribir(p, "#cAddr", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#waBtn");
  },
  async arepera(p, el) {
    await tocar(p, '[data-cat="__bebidas"]'); await p.waitForTimeout(300);
    await tres(p, () => tocar(p, `.drink[data-drink="${el[0].dos.id}"] .add`));
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#sendWa");
  },
  async boutique(p, el) {
    const d = el[0].dos;
    await p.waitForTimeout(1200);
    await p.evaluate((id) => { location.hash = id; }, d.id); await p.waitForTimeout(800);
    await p.evaluate((t) => { const b = [...document.querySelectorAll("#ficha-tallas .talla")].find((x) => x.textContent === t); if (b) b.click(); }, d.v);
    await tres(p, () => tocar(p, "#agregar"));
    await escribir(p, "#f-nombre", "Ana"); await escribir(p, "#f-direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async lavadoras(p, el) {
    await tocar(p, '[data-modo="productos"]'); await p.waitForTimeout(300);
    await tres(p, () => tocar(p, `[data-ext-mas="${el[0].dos.id}"]`));
    await tocar(p, "#zonas [data-z]");
    const f = new Date(Date.now() + 86400000);
    await escribir(p, "#inicio", f.toISOString().slice(0, 11) + "10:00"); await escribir(p, "#nom", "Ana Pérez"); await escribir(p, "#tel", "04141234567"); await escribir(p, "#dir", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#btnRes");
  },
  async bodegon(p, el) {
    await tres(p, () => tocar(p, `[data-mas="${el[0].dos.id}"]`));
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async farmacia(p, el) {
    // Con departamentos, el producto está en la página de su departamento (los botones de arriba)
    const id = el[0].dos.id;
    await p.evaluate((id) => {
      const c = EU.sitio.c.catalogo, x = c.productos.find((y) => y.id === id), cat = x && c.categorias.find((y) => y.id === x.cat);
      const b = cat && document.querySelector(`#chips [data-ir="${cat.depto}"]`);
      if (b) b.click();
    }, id);
    await p.waitForTimeout(300);
    await tres(p, () => tocar(p, `#secciones [data-mas="${id}"]`));
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async repuestos(p, el) {
    // Los aceites van por presentación (1 L, galón): se eligen en la hoja de presentaciones
    const d = el[0].dos;
    await tocar(p, `#secciones [data-tam="${d.id}"]`); await p.waitForTimeout(400);
    await tres(p, () => tocar(p, `#tam-b [data-mas="${d.id}"][data-op="${d.v}"]`));
    await tocar(p, "[data-cerrar-tam]"); await p.waitForTimeout(300);
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async tecnologia(p, el) {
    // Los celulares van por capacidad (128 GB, 256 GB): se eligen en la hoja del equipo; los colores comparten el stock
    const d = el[0].dos;
    await tocar(p, `#secciones [data-elegir="${d.id}"]`); await p.waitForTimeout(400);
    await tres(p, () => tocar(p, `#tam-b [data-mas="${d.id}"][data-ver="${d.v}"]`));
    await tocar(p, "[data-cerrar-tam]"); await p.waitForTimeout(300);
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async detodito(p, el) {
    await tres(p, () => tocar(p, `#lista [data-mas="${el[0].dos.id}"]`));
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async agropecuaria(p, el) {
    await tres(p, () => tocar(p, `#lista [data-mas="${el[0].dos.id}"]`));
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async motos(p, el) {
    await tres(p, () => tocar(p, `#lista [data-mas="${el[0].dos.id}"]`));
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async neon(p, el) {
    // Con talla se elige en el foco de la pieza; sin talla (las gorras), con el botón del catálogo
    const d = el[0].dos;
    if (d.v) {
      await tocar(p, `#lista [data-ver="${d.id}"]`); await p.waitForTimeout(500);
      await tres(p, async () => { await tocar(p, `#tallas [data-talla="${d.v}"]`); await tocar(p, "#agregar"); });
      await tocar(p, "[data-cerrar-cosa]"); await p.waitForTimeout(300);
    } else await tres(p, () => tocar(p, `#lista [data-mas="${d.id}"]`));
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async viajes(p, el) {
    // La salida se abre en su ficha; con 2 puestos, el tercer pasajero ya no se suma
    await tocar(p, `#sellos [data-salida="${el[0].dos.id}"]`); await p.waitForTimeout(500);
    await tres(p, () => tocar(p, '#ficha-b [data-pax="adultos"][data-d="1"]'));
    await tocar(p, "#reservar"); await p.waitForTimeout(500);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#doc", "V-1234567"); await escribir(p, "#otros", "Luis"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async producto(p, el) {
    // Cada «Lo quiero» agrega 1 del color elegido; el tercero ya no alcanza
    await tres(p, async () => { await tocar(p, `#colores [data-op="${el[0].dos.id}"]`); await tocar(p, "#quiero"); });
    await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
  async panaderia(p, el) {
    await tres(p, () => tocar(p, `[data-mas="${el[0].dos.id}"]`));
    await tocar(p, "#ver-pedido"); await p.waitForTimeout(400);
    await escribir(p, "#cliente", "Ana"); await escribir(p, "#direccion", "Calle 1"); await marcarTodo(p);
    await tocar(p, "#enviar");
  },
};
async function menu(p, el) {
  const d = el[0].dos;
  await tres(p, async () => {
    await tocar(p, `.producto[data-pid="${d.id}"]`); await p.waitForTimeout(300);
    if (await p.locator(".personalizar").count()) {
      if (d.v) await tocar(p, `.chip-opcion[data-op="${d.v}"]`); else await tocar(p, ".chip-opcion:not([disabled])");
      await p.waitForTimeout(100);
      await tocar(p, ".personalizar .boton.rojo");
    }
  });
  await p.keyboard.press("Escape"); await p.waitForTimeout(300);
  await tocar(p, "#barra-pedido"); await p.waitForTimeout(500);
  await p.evaluate(() => { const b = [...document.querySelectorAll(".pedido button")].find((x) => /Continuar/.test(x.textContent)); if (b) b.click(); });
  await p.waitForTimeout(400);
  await escribir(p, 'input[id^="nombre-"]', "Ana"); await escribir(p, 'input[id^="dir-"]', "Calle 1"); await marcarTodo(p);
  await p.evaluate(() => { const b = [...document.querySelectorAll(".bloque-pagos button, .pago, [data-pago]")].find((x) => !x.disabled); if (b) b.click(); });
  await tocar(p, ".pedido a.boton.verde");
}

module.exports = Object.keys(PASOS).map((plantilla) => ({
  nombre: "Stock en «" + plantilla + "»: agotado, «Quedan 2», tope y descuento en el pedido",
  async fn(base) {
    const ctx = await contexto();
    // 1) Qué productos hay en la demostración (y sus variantes: tallas, presentaciones, tamaños)
    await supabase(ctx, () => ({ body: null }));
    const p0 = await ctx.newPage();
    await p0.goto(base + "/t/" + plantilla + "/", { waitUntil: "networkidle" });
    const listas = await p0.evaluate(() => {
      const P = window.EU_PLANTILLAS[document.documentElement.dataset.plantilla], c = EU.sitio.c;
      return (P.stock || []).map((def) => {
        const lista = def.ruta.split(".").reduce((o, k) => o && o[k], c) || [];
        const nom = (x) => (def.nombreDe ? def.nombreDe(x) : x.nombre); // las salidas de viajes no tienen nombre: es su ruta
        return { ruta: def.ruta, items: lista.filter((x) => x && x.id && nom(x) && !x.agotado && (x.precio == null || Number(x.precio) > 0 || x.presentaciones))
          .map((x) => ({ id: x.id, nombre: nom(x), vars: def.variantes ? (def.variantes(x, c) || []).map((v) => (typeof v === "object" ? v.id : v)) : [] })) };
      });
    });
    await p0.close();
    afirmar(listas.length && listas[0].items.length >= 2, "la plantilla no tiene productos con stock");
    const filas = [], elegidos = [];
    listas.forEach((l) => {
      const [a, b] = l.items;
      if (a) { (a.vars.length ? a.vars.map((v) => l.ruta + "|" + a.id + "|" + v) : [l.ruta + "|" + a.id]).forEach((clave) => filas.push({ clave, cantidad: 0 })); elegidos.push({ ruta: l.ruta, cero: a }); }
      if (b) { const v = b.vars[0]; filas.push({ clave: l.ruta + "|" + b.id + (v ? "|" + v : ""), cantidad: 2 }); elegidos[elegidos.length - 1].dos = Object.assign({ v }, b); }
    });
    // 2) La página «real» con ese stock
    await ctx.unroute(/supabase\.co/);
    const pedidos = [];
    await supabase(ctx, ({ url, cuerpo }) => {
      if (url.includes("/rpc/eu_registrar_pedido")) { pedidos.push(cuerpo); return { status: 204, body: "" }; }
      if (url.includes("/rpc/")) return { body: null };
      if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Prueba " + plantilla, plantilla, contenido: { negocio: { whatsapp: "584141234567" } }, actualizado: new Date().toISOString(), con_marca: true, eu_stock: url.includes("eu_stock") ? filas : undefined }] };
      return { body: [] };
    });
    const p = await ctx.newPage(), errs = errores(p);
    await p.goto(base + "/t/" + plantilla + "/?n=prueba", { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    const estado = await p.evaluate((el) => el.map((x) => ({
      cero: !!((x.ruta.split(".").reduce((o, k) => o && o[k], EU.sitio.c) || []).find((i) => i.id === x.cero.id) || {}).agotado,
      dos: EU.stock.de(EU.stock.clave(x.ruta, x.dos.id, x.dos.v)), etiqueta: EU.stock.etiqueta(EU.stock.clave(x.ruta, x.dos.id, x.dos.v)),
    })), elegidos);
    estado.forEach((e, i) => {
      afirmar(e.cero, elegidos[i].cero.nombre + " debía salir agotado");
      igual(e.dos, 2, "stock de " + elegidos[i].dos.nombre);
      igual(e.etiqueta, "Quedan 2", "etiqueta de pocas unidades");
    });
    await PASOS[plantilla](p, elegidos);
    await p.waitForTimeout(700);
    afirmar(/Solo quedan 2/.test(await p.locator(".eu-aviso-stock").textContent().catch(() => "")), "no avisó «Solo quedan 2» al pedir el tercero");
    afirmar(pedidos.length >= 1, "no se registró el pedido");
    const clave = elegidos[0].ruta + "|" + elegidos[0].dos.id + (elegidos[0].dos.v ? "|" + elegidos[0].dos.v : "");
    const desc = (pedidos[0].p_stock || []).find((x) => x.clave === clave);
    afirmar(desc && desc.cantidad === 2, "el pedido debía descontar 2 de " + clave + " y mandó " + JSON.stringify(pedidos[0].p_stock));
    igual(pedidos[0].p_tasa, 52.3421, "el pedido guarda la tasa del BCV");
    sinErrores(errs, plantilla);
    await ctx.close();
  },
}));
