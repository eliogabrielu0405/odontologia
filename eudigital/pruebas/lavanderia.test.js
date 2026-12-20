/* Lavandería («Vidriera del local»): las máquinas dicen cuánta ropa les cabe y su precio por ciclo; la calculadora
   reparte la ropa del cliente en las máquinas más baratas (y las secadoras) y las pasa al pedido; el lavado por kilo
   cobra el mínimo, los extras por carga se multiplican por las lavadas y, con «Buscamos y llevamos», pide la dirección. */
"use strict";
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");

const texto = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel);
const tocar = (p, sel) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error("no está " + s); e.click(); }, sel);
const escribir = (p, sel, v) => p.evaluate(([s, v]) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }, [sel, v]);
const marcar = (p, sel) => p.evaluate((s) => { const i = document.querySelector(s); if (!i) throw new Error("no está " + s); i.checked = true; i.dispatchEvent(new Event("change", { bubbles: true })); }, sel);
const mensaje = (url) => new URL(url).searchParams.get("text") || "";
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
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Burbujas Prueba", plantilla: "lavanderia", contenido, actualizado: "2026-12-14", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  await p.clock.setFixedTime(new Date("2026-12-14T10:00:00-04:00")); // lunes 10 am: abierto
  await p.goto(base + "/t/lavanderia/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  return { ctx, p, errs, enviados };
}

const maq = (id, tipo, nombre, franelas, precio, extra) => Object.assign({ id, tipo, nombre, franelas, edredones: 0, capacidad: "", precio, minutos: 40, nota: "", destacado: false, agotado: false }, extra || {});
const CONTENIDO = {
  negocio: { whatsapp: "584141234567" },
  maquinas: [
    maq("m1", "lavadora", "Lavadora pequeña", 12, 3),
    maq("m2", "lavadora", "Lavadora grande", 24, 5, { destacado: true }),
    maq("m3", "super", "Súper lavadora", 40, 8, { edredones: 2 }),
    maq("m4", "secadora", "Secadora", 24, 3),
    maq("m5", "lavadora", "Lavadora vieja", 12, 2, { agotado: true }), // la más barata, pero dañada: la calculadora no la usa
  ],
  prendas: [{ id: "pr1", nombre: "Franelas", porCarga: 12, kilos: 0.2 }, { id: "pr2", nombre: "Pantalones", porCarga: 6, kilos: 0.6 }],
  extras: [{ id: "x1", nombre: "Jabón", precio: 0.5, por: "carga" }, { id: "x2", nombre: "Bolsa", precio: 0.3, por: "pedido" }],
  servicio: { activo: true, precioKilo: 1.5, minimo: 3, tiempo: "Lista en 24 horas", incluye: ["Lavado", "Secado", "Doblado"], texto: "" },
  piezas: [{ id: "pz1", nombre: "Edredón matrimonial", precio: 10, nota: "", agotado: false }],
  domicilio: { activo: true, precio: 2, texto: "" },
};

module.exports = [
  {
    nombre: "Lavandería: cada máquina dice cuánta ropa le cabe y su precio; la fuera de servicio no se puede pedir (360 px)",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, CONTENIDO);
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      igual(await texto(p, "#nombre"), "Burbujas Prueba", "el nombre en la vidriera");
      afirmar(/\$3/.test(await texto(p, "#calcos")), "la calcomanía dice desde cuánto se lava: " + (await texto(p, "#calcos")));
      const caps = await p.evaluate(() => [...document.querySelectorAll("#maquinas-l .maq")].map((m) => m.textContent.replace(/\s+/g, " ")));
      afirmar(/Caben 12 franelas o 6 pantalones/.test(caps[0]), "la pequeña: " + caps[0]);
      afirmar(/Caben 24 franelas o 12 pantalones/.test(caps[1]) && /La más pedida/.test(caps[1]), "la grande, destacada: " + caps[1]);
      afirmar(/Caben 2 edredones matrimoniales/.test(caps[2]), "la súper dice sus edredones: " + caps[2]);
      afirmar(/Seca hasta 24 franelas/.test(caps[3]), "la secadora: " + caps[3]);
      const fuera = await p.evaluate(() => { const b = document.querySelector('[data-maq-card="m5"] .agregar'); return b && b.disabled && b.textContent.trim(); });
      igual(fuera, "Fuera de servicio", "la que está dañada sale apagada");
      await tocar(p, '.maq [data-maq="1"][data-id="m2"]'); await p.waitForTimeout(200);
      igual(await texto(p, '[data-maq-card="m2"] .paso span'), "1", "al agregar, el botón pasa a − 1 +");
      sinErrores(errs, "lavandería");
      await ctx.close();
    },
  },
  {
    nombre: "Lavandería: la calculadora reparte la ropa en las máquinas más baratas con sus secadoras, la pasa al pedido y se reinicia",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, CONTENIDO);
      const sumar = async (id, n) => { for (let i = 0; i < n; i++) await tocar(p, `#prendas [data-calc="${id}"][data-d="1"]`); };
      // 14 franelas + 5 pantalones = 24 franelas → una lavadora grande ($5) o dos pequeñas ($6): gana la grande
      await sumar("pr1", 14); await sumar("pr2", 5); await p.waitForTimeout(150);
      let r = await texto(p, "#resultado");
      afirmar(/1 Lavadora grande/.test(r) && !/Lavadora pequeña|Lavadora vieja/.test(r), "una lavadora grande: " + r);
      afirmar(/1 Secadora/.test(r) && /\$8\.00/.test(r), "con su secadora: $5 + $3 = $8: " + r);
      afirmar(/6 kg/.test(r) && /\$9\.00/.test(r), "y la opción por kilo: 14 × 0,2 + 5 × 0,6 = 5,8 → 6 kg ≈ $9: " + r);
      // Sin secar baja a $5
      await marcar(p, "#secar"); await p.evaluate(() => { const i = document.querySelector("#secar"); i.checked = false; i.dispatchEvent(new Event("change", { bubbles: true })); });
      await p.waitForTimeout(150);
      r = await texto(p, "#resultado");
      afirmar(!/Secadora/.test(r) && /\$5\.00/.test(r), "sin secar solo la lavadora: " + r);
      // Un edredón va a la súper
      await sumar("edredones", 1); await p.waitForTimeout(150);
      r = await texto(p, "#resultado");
      afirmar(/1 Súper lavadora/.test(r), "el edredón usa la súper lavadora: " + r);
      await tocar(p, "#calc-agregar"); await p.waitForTimeout(300);
      const ped = await p.evaluate(() => [...document.querySelectorAll(".maq .paso span")].map((s) => [s.closest(".maq").dataset.maqCard, s.textContent]));
      afirmar(ped.length >= 2 && ped.some((x) => x[0] === "m3"), "las máquinas quedan en el pedido: " + JSON.stringify(ped));
      afirmar(/\$/.test(await texto(p, "#barra-precio")), "la barra muestra el total");
      await tocar(p, "#reiniciar"); await p.waitForTimeout(150);
      afirmar(/Suma tu ropa/.test(await texto(p, "#resultado")), "Reiniciar deja la calculadora en cero");
      igual(await p.evaluate(() => [...document.querySelectorAll("#prendas .paso span")].map((s) => s.textContent)), ["0", "0", "0"], "los contadores en 0");
      sinErrores(errs, "lavandería");
      await ctx.close();
    },
  },
  {
    nombre: "Lavandería: lavado por kilo con mínimo, pieza, extras por carga y «Buscamos y llevamos» con dirección por WhatsApp",
    async fn(base) {
      const pedidos = [];
      const { ctx, p, errs, enviados } = await abrir(base, CONTENIDO, { alPedir: (c) => pedidos.push(c) });
      // El kilo empieza en el mínimo (3 kg) y no baja de ahí
      afirmar(/3 kg/.test(await texto(p, "#kilos-n")), "el kilo arranca en el mínimo: " + (await texto(p, "#kilos-n")));
      afirmar(await p.evaluate(() => document.querySelector('[data-kilos="-1"]').disabled), "no deja bajar del mínimo");
      await tocar(p, '[data-kilos="1"]'); await tocar(p, '[data-kilos="1"]'); await p.waitForTimeout(100);
      afirmar(/\$7\.50/.test(await texto(p, "#kilo-agregar")), "5 kg × $1,50 en el botón: " + (await texto(p, "#kilo-agregar")));
      await tocar(p, "#kilo-agregar");
      await tocar(p, '[data-pieza="1"][data-id="pz1"]');
      await tocar(p, '.maq [data-maq="1"][data-id="m1"]'); await tocar(p, '.maq [data-maq="1"][data-id="m1"]'); await p.waitForTimeout(200);
      await tocar(p, "#ver-pedido"); await p.waitForTimeout(500);
      afirmar(await p.isVisible("#hoja"), "se abre la hoja del pedido");
      await marcar(p, '#extras [data-extra="x1"]'); await marcar(p, '#extras [data-extra="x2"]');
      await marcar(p, 'input[name="entrega"][value="domicilio"]'); await p.waitForTimeout(200);
      // 2 × $3 + 5 kg × $1,50 + edredón $10 + jabón $0,50 × 2 lavadas + bolsa $0,30 + buscar y llevar $2 = $26.80
      afirmar(/\$26\.80/.test(await texto(p, "#cuentas")), "el total suma todo: " + (await texto(p, "#cuentas")));
      await escribir(p, "#cliente", "Ana Pérez"); await marcarPago(p);
      await tocar(p, "#enviar"); await p.waitForTimeout(200);
      afirmar(/dirección/.test(await texto(p, "#error")), "pide la dirección para buscar la ropa: " + (await texto(p, "#error")));
      await escribir(p, "#direccion", "Calle 5, casa 12");
      await tocar(p, "#enviar"); await p.waitForTimeout(800);
      afirmar(enviados.length >= 1, "abrió WhatsApp");
      const m = mensaje(enviados[enviados.length - 1]);
      afirmar(m.includes("Buscar la ropa en:* Calle 5, casa 12"), "el mensaje dice dónde buscar la ropa: " + m);
      afirmar(m.includes("2 x Lavadora pequeña") && /5 kg/.test(m) && m.includes("Edredón matrimonial"), "y lo que pidió: " + m);
      afirmar(m.includes("$26.80"), "y el total");
      afirmar(pedidos.length === 1, "se registró el pedido");
      igual(pedidos[0].p_tipo || (pedidos[0].p_pedido && pedidos[0].p_pedido.tipo), "Delivery", "como delivery");
      afirmar(await p.isVisible("#pedido-listo"), "muestra el pedido enviado");
      sinErrores(errs, "lavandería");
      await ctx.close();
    },
  },
];
