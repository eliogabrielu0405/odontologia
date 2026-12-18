/* Viajes y turismo («Pasaporte de viajero»): cada salida es un sello con su ruta, fecha, hora y precio; las que ya
   salieron no se ven. La reserva lleva pasajeros, extras y la parte para apartar, descuenta los puestos de la salida
   (o los cupos del paquete en esa fecha) y el mensaje de WhatsApp dice la hora acordada con la compañía. */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error("no está " + s); e.click(); }, sel);
const escribir = (p, sel, v) => p.evaluate(([s, v]) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }, [sel, v]);
const mensaje = (url) => new URL(url).searchParams.get("text") || ""; // ya viene decodificado (lleva «50 %»)
const marcarPago = (p) => p.evaluate(() => {
  const r = [...document.querySelectorAll("#pago input[type=radio]")].find((x) => !x.disabled);
  if (r) { r.checked = true; r.dispatchEvent(new Event("change", { bubbles: true })); r.click(); }
});

async function abrir(base, contenido, op) {
  op = op || {};
  const ctx = await contexto({ extra: { viewport: { width: op.ancho || 360, height: 780 }, reducedMotion: "reduce" } });
  const enviados = [];
  ctx.on("request", (r) => { if (/wa\.me|api\.whatsapp\.com/.test(r.url())) enviados.push(r.url()); });
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_registrar_pedido")) { if (op.alPedir) op.alPedir(cuerpo); return { status: 204, body: "" }; }
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Rumbo Prueba", plantilla: "viajes", contenido, actualizado: "2026-12-14", con_marca: false, eu_stock: op.stock || [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.clock.setFixedTime(new Date("2026-12-14T15:00:00-04:00")); // lunes 3 pm: abierto
  await p.goto(base + "/t/viajes/?n=prueba" + (op.hash || ""), { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  return { ctx, p, errs, enviados };
}

const sal = (id, tipo, o, oc, d, dc, fecha, hora, precio, extra) => Object.assign({
  id, tipo, origen: o, origenCod: oc, destino: d, destinoCod: dc, fecha, hora, llegada: "", fechaVuelta: "", horaVuelta: "",
  compania: "", precio, precioNino: 0, equipaje: "", incluye: [], nota: "", destacado: false, agotado: false,
}, extra || {});
const SALIDAS = [
  sal("a1", "avion", "Caracas", "CCS", "Porlamar", "PMV", "2026-12-18", "07:30", 85, { precioNino: 70, compania: "Vuelo directo", llegada: "08:15" }),
  sal("a2", "bus", "Caracas", "CCS", "Mérida", "MRD", "2026-12-14", "10:00", 38), // hoy, pero ya salió
  sal("a3", "barco", "Puerto La Cruz", "PLC", "Margarita", "MAR", "2026-12-10", "08:00", 25), // la semana pasada
  sal("a4", "bus", "Caracas", "CCS", "Puerto La Cruz", "PLC", "2026-12-14", "20:00", 18), // hoy en la noche
  sal("a5", "van", "Valencia", "VLN", "Cúcuta", "CUC", "2026-12-20", "22:00", 45, { destacado: true }),
];
const PAQUETE = {
  id: "b1", tipo: "fullday", nombre: "Full day Morrocoy", destino: "Tucacas", duracion: "Un día", fotos: [], precio: 45, precioNino: 35, antes: 0,
  fechas: ["16/12", "23/12", "2/12"], desc: "Un día de playa.", incluye: ["Transporte", "Lancha"], noIncluye: ["Bebidas"],
  itinerario: [["4:00 am", "Salida"]], destacado: false, agotado: false,
};
const CONTENIDO = {
  negocio: { whatsapp: "584141234567" },
  salidas: SALIDAS, paquetes: [PAQUETE],
  extras: [{ id: "x1", nombre: "Maleta extra", precio: 30, por: "persona", para: "salidas" }, { id: "x2", nombre: "Traslado", precio: 15, por: "viaje", para: "todo" }],
  reserva: { abono: 50, nota: "", cedula: true },
};

module.exports = [
  {
    nombre: "Viajes: los sellos salen con su ruta, fecha y hora; lo que ya salió no se ve y lo destacado va primero (360 px)",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, CONTENIDO);
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      igual(await texto(p, ".tapa .nombre"), "Rumbo Prueba", "la tapa del pasaporte lleva el nombre de la agencia");
      const ids = await p.evaluate(() => [...document.querySelectorAll("#sellos [data-salida]")].map((b) => b.dataset.salida));
      igual(ids, ["a5", "a4", "a1"], "sin las que ya salieron (a2 esta mañana, a3 la semana pasada); la destacada primero y luego por fecha y hora");
      const s1 = await p.evaluate(() => document.querySelector('#sellos [data-salida="a1"]').getAttribute("aria-label"));
      afirmar(/Caracas/.test(s1) && /Porlamar/.test(s1) && /7:30/.test(s1) && /\$85/.test(s1), "el sello dice ruta, hora y precio: " + s1);
      // El filtro por transporte deja solo esos sellos
      await tocar(p, '#chips [data-tipo="bus"]'); await p.waitForTimeout(300);
      const bus = await p.evaluate(() => [...document.querySelectorAll("#sellos [data-salida]")].filter((b) => getComputedStyle(b).display !== "none").map((b) => b.dataset.salida));
      igual(bus, ["a4"], "el chip Autobús deja solo el bus de esta noche");
      sinErrores(errs, "viajes");
      await ctx.close();
    },
  },
  {
    nombre: "Viajes: reservar una salida con niño y extras, pedir cédula y demás pasajeros, apartar el 50 % y descontar los puestos",
    async fn(base) {
      const pedidos = [];
      const stock = [{ clave: "salidas|a1", cantidad: 2 }];
      const { ctx, p, errs, enviados } = await abrir(base, CONTENIDO, { stock, alPedir: (c) => pedidos.push(c) });
      await tocar(p, '#sellos [data-salida="a1"]'); await p.waitForTimeout(500);
      afirmar(await p.isVisible("#ficha"), "se abre la ficha de la salida");
      afirmar(/Quedan 2 puestos/.test(await texto(p, "#ficha-b")), "avisa los puestos que quedan: " + (await texto(p, "#ficha-b")).slice(0, 200));
      // Tres pasajeros no caben en 2 puestos: el tercero no se suma
      const cuenta = () => p.evaluate(() => [...document.querySelectorAll("#ficha-b .paso span")].map((x) => Number(x.textContent)));
      await tocar(p, '#ficha-b [data-pax="adultos"][data-d="1"]'); await tocar(p, '#ficha-b [data-pax="ninos"][data-d="1"]'); await p.waitForTimeout(150);
      igual(await cuenta(), [2, 0], "con 2 puestos no deja sumar un tercer pasajero");
      await tocar(p, '#ficha-b [data-pax="adultos"][data-d="-1"]'); await tocar(p, '#ficha-b [data-pax="ninos"][data-d="1"]'); await p.waitForTimeout(150);
      igual(await cuenta(), [1, 1], "un adulto y un niño");
      await tocar(p, '#ficha-b [data-extra="x1"]'); await tocar(p, '#ficha-b [data-extra="x2"]'); await p.waitForTimeout(150);
      await tocar(p, "#reservar"); await p.waitForTimeout(600);
      afirmar(await p.isVisible("#hoja"), "se abre la hoja de la reserva");
      afirmar(await p.isHidden("#ficha"), "y se cierra la ficha");
      // 85 + 70 + maleta 30 x 2 + traslado 15 = 230; apartar 50 % = 115
      afirmar(/\$230\.00/.test(await texto(p, "#cuentas")), "el total suma pasajes y extras: " + (await texto(p, "#cuentas")));
      afirmar(/\$115\.00/.test(await texto(p, "#cuentas")), "y la parte para apartar es la mitad");

      await escribir(p, "#cliente", "Ana Pérez");
      await tocar(p, "#enviar"); await p.waitForTimeout(200);
      afirmar(/cédula o el pasaporte/.test(await texto(p, "#error")), "pide la cédula: " + (await texto(p, "#error")));
      await escribir(p, "#doc", "V-12345678");
      await tocar(p, "#enviar"); await p.waitForTimeout(200);
      afirmar(/demás pasajeros/.test(await texto(p, "#error")), "pide los demás pasajeros: " + (await texto(p, "#error")));
      await escribir(p, "#otros", "Luis Pérez (8 años)"); await marcarPago(p);
      await tocar(p, "#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length >= 1, "abrió WhatsApp");
      const m = mensaje(enviados[enviados.length - 1]);
      afirmar(m.includes("Caracas (CCS) → Porlamar (PMV)"), "el mensaje lleva la ruta: " + m);
      afirmar(/Sale: .*18.*, 7:30/.test(m), "y la fecha y hora acordadas: " + m);
      afirmar(m.includes("Cédula o pasaporte:* V-12345678") && m.includes("Luis Pérez (8 años)"), "y los pasajeros");
      afirmar(m.includes("$230.00") && m.includes("Para apartar (50 %):* $115.00"), "y el total con la parte para apartar");
      afirmar(pedidos.length === 1, "se registró la reserva");
      const desc = (pedidos[0].p_stock || []).find((x) => x.clave === "salidas|a1");
      afirmar(desc && desc.cantidad === 2, "descuenta 2 puestos de la salida: " + JSON.stringify(pedidos[0].p_stock));
      afirmar(await p.isVisible("#reserva-lista"), "muestra la reserva enviada");
      sinErrores(errs, "viajes");
      await ctx.close();
    },
  },
  {
    nombre: "Viajes: el paquete salta la fecha sin cupos, no muestra la que ya pasó y el enlace #b1 lo abre",
    async fn(base) {
      const stock = [{ clave: "paquetes|b1|16/12", cantidad: 0 }, { clave: "paquetes|b1|23/12", cantidad: 3 }];
      const { ctx, p, errs } = await abrir(base, CONTENIDO, { stock, hash: "#b1" });
      afirmar(await p.isVisible("#ficha"), "el enlace con #b1 abre el paquete");
      igual(await texto(p, "#ficha-t"), "Full day Morrocoy", "la ficha del paquete");
      const f = await p.evaluate(() => [...document.querySelectorAll("#ficha-b [data-fecha]")].map((b) => ({ f: b.dataset.fecha, off: b.disabled, on: b.getAttribute("aria-pressed") })));
      igual(f.map((x) => x.f), ["2026-12-16", "2026-12-23"], "el 2/12 ya pasó y no sale");
      igual(f.map((x) => x.off), [true, false], "el 16/12 sin cupos no se puede elegir");
      igual(f[1].on, "true", "queda elegida la primera fecha con cupos");
      afirmar(/Quedan 3 cupos/.test(await texto(p, "#ficha-b")), "avisa los cupos de esa fecha");
      sinErrores(errs, "viajes");
      await ctx.close();
    },
  },
  {
    nombre: "Viajes: «Cotiza tu boleto» manda la ruta, las fechas y los pasajeros por WhatsApp",
    async fn(base) {
      const { ctx, p, errs, enviados } = await abrir(base, CONTENIDO, { ancho: 1280 });
      await escribir(p, "#q-origen", "Maracaibo"); await escribir(p, "#q-destino", "Bogotá");
      await escribir(p, "#q-ida", "2026-12-28"); await escribir(p, "#q-adultos", "2");
      await tocar(p, "#cotizar"); await p.waitForTimeout(500);
      afirmar(enviados.length >= 1, "abrió WhatsApp");
      const m = mensaje(enviados[enviados.length - 1]);
      afirmar(m.includes("Maracaibo") && m.includes("Bogotá") && /28/.test(m), "el mensaje lleva la ruta y la fecha: " + m);
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 1280, "nada se sale de lado en la computadora");
      sinErrores(errs, "viajes");
      await ctx.close();
    },
  },
];
