/* Cómo se abre en cada plantilla la hoja del pedido con algo adentro (o la de la cita) y cómo se ve abierta.
   Lo usan las pruebas de plantillas (que nada quede cortado a 360 px) y las de contraste.
   Lavadoras no tiene hoja: su formulario está en la página. */
"use strict";

// Tocar lo primero que se vea de ese tipo (como lo haría el cliente)
const tocar = (p, sel) => p.evaluate((sel) => {
  const e = [...document.querySelectorAll(sel)].find((x) => !x.disabled && x.offsetParent !== null) || document.querySelector(sel);
  if (e) e.click();
  return !!e;
}, sel);
const pausa = (p, ms) => p.waitForTimeout(ms || 300);
const enBarra = (agregar, barra) => async (p) => { await tocar(p, agregar); await pausa(p); await tocar(p, barra); };
const belleza = { abierta: "#hoja-cita.abierta", abrir: enBarra("[data-elegir], button.tomar", "#dock-reservar") };
const delMenu = {
  abierta: ".fondo-hoja .pedido",
  async abrir(p) {
    await tocar(p, ".producto[data-pid]"); await pausa(p);
    if (await p.locator(".personalizar").count()) { await tocar(p, ".chip-opcion:not([disabled])"); await tocar(p, ".personalizar .boton.rojo"); }
    await p.keyboard.press("Escape"); await pausa(p);
    await tocar(p, "#barra-pedido");
  },
  // El segundo paso: los datos del cliente, el pago y el botón de enviar
  async paso2(p) { await tocar(p, ".fondo-hoja .hoja-pie-fila .boton.rojo"); },
};
const HOJAS = {
  arepera: { abierta: "#sheet.on", async abrir(p) { await tocar(p, '[data-cat="__bebidas"]'); await pausa(p); await tocar(p, ".drink .add"); await pausa(p); await tocar(p, "#openOrder"); } },
  barberia: { abierta: "#hoja-cita.abierta", abrir: (p) => tocar(p, "#dock-reservar") },
  bodegon: { abierta: "#hoja:not([hidden])", abrir: enBarra("[data-mas]", "#ver-pedido") },
  boutique: {
    abierta: "#carrito:not([hidden])",
    async abrir(p) {
      // La ficha de la primera prenda que no esté agotada (se abre por el #id del enlace), su primera talla libre
      await pausa(p, 800);
      await p.evaluate(() => { const x = ((EU.sitio.c.catalogo || {}).productos || []).find((y) => y && y.id && !y.agotado); if (x) location.hash = x.id; });
      await pausa(p, 800);
      await p.evaluate(() => { const b = [...document.querySelectorAll("#ficha-tallas .talla")].find((x) => !x.disabled); if (b) b.click(); });
      await tocar(p, "#agregar"); await pausa(p, 400);
      if (!(await tocar(p, "#ficha-carrito"))) await tocar(p, "#abrir-carrito");
    },
  },
  burgers: { abierta: "#lado.abierto", abrir: enBarra(".agregar[data-mas]", "#barra") },
  consultorio: { abierta: "#hoja-cita.abierta", abrir: (p) => tocar(p, "[data-agendar]") },
  delicias: delMenu,
  helados: delMenu,
  producto: { abierta: "#hoja:not([hidden])", abrir: (p) => tocar(p, "#quiero") },
  detodito: { abierta: "#hoja:not([hidden])", abrir: enBarra("#lista [data-mas]", "#ver-pedido") },
  neon: { abierta: "#hoja:not([hidden])", abrir: enBarra("#lista [data-mas]", "#ver-pedido") },
  personalizados: { abierta: "#hoja:not([hidden])", async abrir(p) { await tocar(p, '[data-agregar="p3"]'); await pausa(p, 300); await tocar(p, "#f-agregar"); await pausa(p, 200); await tocar(p, "#ficha .cerrar"); await pausa(p, 300); await tocar(p, "#ver-pedido"); await pausa(p, 500); } },
  lavanderia: { abierta: "#hoja:not([hidden])", abrir: enBarra(".maq [data-maq]", "#ver-pedido") },
  viajes: { abierta: "#hoja:not([hidden])", async abrir(p) { await tocar(p, "#sellos [data-salida]"); await pausa(p, 500); await tocar(p, "#reservar"); await pausa(p, 500); } },
  agropecuaria: { abierta: "#hoja:not([hidden])", abrir: enBarra("#lista [data-mas]", "#ver-pedido") },
  motos: { abierta: "#hoja:not([hidden])", abrir: enBarra("#lista [data-mas]", "#ver-pedido") },
  farmacia: { abierta: "#hoja:not([hidden])", abrir: enBarra("[data-mas]", "#ver-pedido") },
  licoreria: delMenu,
  maquillaje: belleza,
  panaderia: { abierta: "#hoja:not([hidden])", abrir: enBarra("[data-mas]", "#ver-pedido") },
  pizzeria: { abierta: "#sheet:not([hidden])", async abrir(p) { await tocar(p, "#menuGrid .card [data-add]"); await pausa(p, 900); await tocar(p, "#cartBtn"); } },
  repuestos: { abierta: "#hoja:not([hidden])", abrir: enBarra("[data-mas]", "#ver-pedido") },
  restaurante: { abierta: "#lado.abierto", abrir: enBarra(".agregar[data-mas]", "#barra") },
  tecnologia: { abierta: "#hoja:not([hidden])", abrir: enBarra("#secciones [data-mas]", "#ver-pedido") },
  salon: belleza,
  sushi: { abierta: "#panel:not([hidden])", abrir: enBarra(".add[data-add]", "#abrir") },
  unas: belleza,
};

module.exports = { HOJAS, tocar, pausa };
