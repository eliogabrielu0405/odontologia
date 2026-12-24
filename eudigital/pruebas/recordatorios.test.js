/* Recordatorios en el panel (panel/recordatorios.js, plantilla Repuestos): anotar un servicio, a quién avisarle, el
   mensaje de WhatsApp, «Ya vino», corregir y borrar. Las reglas de la base están en recordatorios-base.test.js. */
"use strict";
const { contexto, supabase, errores, sesionPanel, seccion, basePanel, afirmar, igual, sinErrores, bordes } = require("./lib/comun");

const HOY = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Caracas" }).format(new Date());
const dia = (n) => new Date(Date.parse(HOY + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const largo = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("es-VE", { day: "numeric", month: "long", year: iso.slice(0, 4) === HOY.slice(0, 4) ? undefined : "numeric", timeZone: "UTC" });
const meses = (iso, n) => { const [a, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(a, m - 1 + n, Math.min(d, new Date(Date.UTC(a, m + n, 0)).getUTCDate()))).toISOString().slice(0, 10); };
const uno = (id, telefono, hace, en, mas) => Object.assign({ id, serie: id, telefono, nombre: null, vehiculo: null, servicio: "Cambio de aceite", fecha: dia(-hace), marca: null, proximo: dia(en), proxima_marca: null, avisado: null, antes: [] }, mas);
const CARLA = () => uno("r1", "584145551122", 95, -5, { nombre: "Carla Pérez", vehiculo: "Corolla 2015, placa AB123CD", marca: 85000, proxima_marca: 90000 });

/* La base del panel, con memoria */
function basePrueba(op) {
  const b = Object.assign({ permitido: true, abiertos: [], volvieron: 0, llamadas: [], plantilla: "repuestos" }, op);
  b.manejar = (q) => {
    const m = /\/rpc\/(eu_recordatorio\w+)/.exec(q.url), c = q.cuerpo || {};
    if (!m) return basePanel(q, b.plantilla, { plan: b.permitido ? "premium" : "basico", contenido: b.contenido });
    if (m[1] !== "eu_recordatorios_panel") b.llamadas.push([m[1], c]);
    if (b.falla) return { status: 400, body: { message: b.falla } };
    const x = b.abiertos.find((y) => y.id === c.p_id), orden = (l) => l.slice().sort((p, q) => (p.proximo < q.proximo ? -1 : 1));
    if (m[1] === "eu_recordatorios_panel") {
      b.busco = c;
      const t = (c.p_buscar || "").toLowerCase(), l = orden(b.abiertos).filter((y) => (!c.p_avisados || y.avisado) && [y.nombre, y.vehiculo, y.servicio, y.telefono].join(" ").toLowerCase().includes(t));
      return { body: { permitido: b.permitido, hoy: HOY, avisar: orden(b.abiertos).filter((y) => !y.avisado && y.proximo <= dia(7)), lista: l.slice(0, 200), encontrados: l.length,
        cifras: { total: b.abiertos.length, avisados: b.abiertos.filter((y) => y.avisado).length, volvieron: b.volvieron } } };
    }
    if (m[1] === "eu_recordatorio_avisado") { x.avisado = c.p_si ? new Date().toISOString() : null; return { status: 204, body: "" }; }
    if (m[1] === "eu_recordatorio_borrar") {
      b.abiertos = b.abiertos.filter((y) => y !== x);
      if (!c.p_todo && b.cerrado) { b.abiertos.push(b.cerrado); b.volvieron--; }
      return { status: 204, body: "" };
    }
    const datos = { telefono: c.p_telefono, nombre: c.p_nombre, vehiculo: c.p_vehiculo, servicio: c.p_servicio, fecha: c.p_fecha, marca: c.p_marca, proximo: c.p_proximo, proxima_marca: c.p_proxima_marca };
    if (x) Object.assign(x, datos);
    else {
      const a = b.abiertos.find((y) => y.id === c.p_anterior);
      if (a) { b.cerrado = a; b.volvieron++; b.abiertos = b.abiertos.filter((y) => y !== a); }
      b.abiertos.push(Object.assign({ id: c.p_id, serie: a ? a.serie : c.p_id, avisado: null, antes: a ? [{ fecha: a.fecha, marca: a.marca }].concat(a.antes) : [] }, datos));
    }
    return { body: JSON.stringify(c.p_id) };
  };
  return b;
}
async function panel(base, b, op) {
  const ctx = await contexto({ extra: Object.assign({ viewport: { width: 390, height: 844 } }, op && op.extra) });
  await supabase(ctx, b.manejar);
  const p = await ctx.newPage(), errs = errores(p);
  p.setDefaultTimeout(8000);
  await sesionPanel(p);
  // Los enlaces a WhatsApp se anotan y no se abren
  await p.addInitScript(() => { window.__wa = []; window.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest('a[href*="wa.me"]'); if (a) { window.__wa.push(decodeURIComponent(a.href)); e.preventDefault(); } }); });
  await p.goto(base + "/panel/" + ((op && op.busqueda) || ""), { waitUntil: "networkidle" });
  return { ctx, p, errs };
}
const quieto = (p) => p.waitForTimeout(450);
const escribir = (p, id, t) => p.locator("#rec-" + id).fill(t);
const valor = (p, id) => p.locator("#rec-" + id).inputValue();
const chip = (p, t) => p.locator(".rec-form .chip-filtro", { hasText: t }).click();
const guardar = async (p) => { await p.locator("dialog").getByRole("button", { name: "Guardar" }).click(); await quieto(p); };
const wa = (p) => p.evaluate(() => window.__wa.pop());

module.exports = [
  {
    nombre: "Recordatorios: el dueño anota el primer cambio de aceite y le manda la fecha al cliente",
    async fn(base) {
      const b = basePrueba(), { ctx, p, errs } = await panel(base, b);
      igual(await p.locator(".resumen-hoy:visible", { hasText: "Recordatorios" }).count(), 0, "en Hoy no sale si no hay a quién avisar");
      await seccion(p, "Recordatorios"); await quieto(p);
      await p.getByRole("button", { name: "Anotar el primero" }).click();
      igual([await valor(p, "servicio"), await valor(p, "fecha"), await valor(p, "proximo")], ["Cambio de aceite", HOY, meses(HOY, 3)], "viene listo para hoy y en 3 meses");
      afirmar(await p.locator("#rec-carros option").count() > 3, "propone los carros que ya cargó");
      // Sin el teléfono completo no guarda, y lo dice adentro del formulario
      await escribir(p, "tel", "0414-555"); await guardar(p);
      igual([b.llamadas.length, await p.locator("dialog [role=alert]").innerText()], [0, "Escribe el WhatsApp completo del cliente."], "falta el número");
      await escribir(p, "tel", "0414-5551122"); await escribir(p, "nombre", "Carla Pérez"); await escribir(p, "carro", "Corolla 2015");
      await chip(p, "6 meses"); igual(await valor(p, "proximo"), meses(HOY, 6), "6 meses");
      await escribir(p, "fecha", dia(-10)); igual(await valor(p, "proximo"), meses(dia(-10), 6), "cambia con la fecha del servicio");
      await escribir(p, "marca", "85.000"); await chip(p, "+5.000 km"); igual(await valor(p, "proxima"), "90.000", "el próximo kilometraje");
      await escribir(p, "marca", "86.000"); igual(await valor(p, "proxima"), "91.000", "sigue sumando si lo corrige");
      // Cerrar sin guardar no pierde lo escrito
      await p.locator("dialog .cerrar-x").click(); await p.getByRole("button", { name: "Anotar el primero" }).click();
      igual([await valor(p, "tel"), await valor(p, "marca")], ["0414-5551122", "86.000"], "lo escrito sigue ahí");
      await guardar(p);
      const [f, c] = b.llamadas.pop();
      afirmar(/^[0-9a-f-]{36}$/.test(c.p_id), "lleva su id"); delete c.p_id;
      igual([f, c], ["eu_recordatorio_guardar", { p_sitio: "s1", p_telefono: "584145551122", p_servicio: "Cambio de aceite", p_fecha: dia(-10), p_proximo: meses(dia(-10), 6), p_nombre: "Carla Pérez", p_vehiculo: "Corolla 2015", p_marca: 86000, p_proxima_marca: 91000, p_anterior: null }], "lo que se guarda");
      const s = await p.locator(".rec").innerText();
      afirmar(s.includes("✓ Anotado. A Carla Pérez le toca el " + largo(meses(dia(-10), 6))) && /Todo al día/.test(s) && /Corolla 2015/.test(s), "queda anotado: " + s);
      await p.getByRole("link", { name: "Mandarle la fecha" }).click();
      const t = await wa(p);
      afirmar(t.startsWith("https://wa.me/584145551122?text=¡Gracias por venir, Carla!") && t.includes("El próximo te toca el *" + largo(meses(dia(-10), 6)) + "* o a los *91.000 km*, lo que llegue primero.") && !/undefined|null|NaN/.test(t), t);
      // El siguiente formulario empieza limpio y con el mismo plazo
      await p.getByRole("button", { name: "Anotar un servicio" }).click();
      igual([await valor(p, "tel"), await valor(p, "carro"), await valor(p, "proximo")], ["", "", meses(HOY, 6)], "limpio");
      await escribir(p, "tel", "04145551122"); await p.locator("#rec-tel").blur();
      igual([await valor(p, "nombre"), await valor(p, "carro")], ["Carla Pérez", "Corolla 2015"], "reconoce al cliente");
      await p.locator("dialog .cerrar-x").click();
      await p.locator(".sel-hecho").getByRole("button", { name: "Deshacer" }).click(); await quieto(p);
      igual(b.abiertos.length, 0, "deshacer lo quita"); afirmar(/quedó como estaba/.test(await p.locator(".rec").innerText()), "lo dice");
      sinErrores(errs, "Recordatorios"); await ctx.close();
    },
  },
  {
    nombre: "Recordatorios: «Hoy» avisa, el mensaje sale con los datos del carro y «Ya vino» anota el siguiente con el mismo plazo",
    async fn(base) {
      const b = basePrueba({ abiertos: [CARLA(), uno("r2", "584241112233", 30, 3, { servicio: "Frenos" }), uno("r3", "584120000001", 0, 90, { nombre: "Luis" })] });
      const { ctx, p, errs } = await panel(base, b);
      await p.locator(".resumen-hoy", { hasText: "2 clientes por avisar" }).getByRole("button", { name: "Avisarles" }).click(); await quieto(p);
      igual(await p.locator("#rec-avisar .rec-ficha").evaluateAll((l) => l.map((e) => e.dataset.id)), ["r1", "r2"], "primero el que ya le tocaba");
      igual(await p.locator(".rec-ficha").count(), 3, "nadie sale repetido");
      const ficha = p.locator('[data-id="r1"]');
      afirmar(/Le tocaba hace 5 días/.test(await ficha.innerText()) && /85\.000 km/.test(await ficha.innerText()) && /Le toca en 3 días/.test(await p.locator('[data-id="r2"]').innerText()), "cuándo le toca");
      await ficha.getByRole("link", { name: "Avisarle por WhatsApp" }).click(); await quieto(p);
      let t = await wa(p);
      afirmar(t.startsWith("https://wa.me/584145551122?text=¡Hola Carla! Te escribimos de *Negocio de Prueba*.") && t.includes("Ya le toca servicio a tu *Corolla 2015, placa AB123CD*: *Cambio de aceite*.\nEl último fue el " + largo(dia(-95)) + ", con 85.000 km."), t);
      igual(b.llamadas.pop(), ["eu_recordatorio_avisado", { p_id: "r1", p_si: true }], "queda avisado");
      afirmar(/1 cliente por avisar/.test(await p.locator("#rec-avisar").innerText()) && /Avisado el/.test(await ficha.innerText()), "sale de por avisar");
      await p.getByRole("button", { name: "No lo envié" }).click(); await quieto(p);
      igual([b.llamadas.pop()[1].p_si, await p.locator("#rec-avisar .rec-ficha").count()], [false, 2], "vuelve a por avisar");
      // Sin nombre, sin carro y antes de la fecha
      await p.locator('[data-id="r2"]').getByRole("link", { name: "Avisarle por WhatsApp" }).click(); await quieto(p); t = await wa(p);
      afirmar(t.includes("text=¡Hola! Te escribimos") && t.includes("El *" + largo(dia(3)) + "* le toca servicio a tu vehículo: *Frenos*.") && !/undefined|null|NaN/.test(t), t);
      // Volver al panel un rato después trae lo nuevo
      b.abiertos.push(uno("r9", "584120000009", 90, 0, { nombre: "Nueva" }));
      await p.evaluate(() => { const ahora = Date.now; Date.now = () => ahora() + 700000; document.dispatchEvent(new Event("visibilitychange")); Date.now = ahora; }); await quieto(p);
      igual(await p.locator('#rec-avisar [data-id="r9"]').count(), 1, "al volver mira otra vez a quién le toca");
      // Volvió
      await ficha.getByRole("button", { name: "Ya vino" }).click();
      const plazo = Array.from({ length: 24 }, (_, i) => i + 1).find((n) => meses(dia(-95), n) === dia(-5));
      igual([await valor(p, "tel"), await valor(p, "carro"), await valor(p, "fecha"), await valor(p, "proximo"), await valor(p, "marca")], ["0414-5551122", "Corolla 2015, placa AB123CD", HOY, plazo ? meses(HOY, plazo) : dia(90), ""], "lo de la vez pasada, desde hoy");
      await escribir(p, "marca", "90200"); igual(await valor(p, "proxima"), "95.200", "los mismos 5.000 km"); await guardar(p);
      const c = b.llamadas.pop()[1]; igual([c.p_anterior, c.p_marca, c.p_proxima_marca], ["r1", 90200, 95200], "cierra el anterior");
      const nueva = p.locator(".rec-ficha", { hasText: "Carla Pérez" });
      await nueva.locator("summary").click();
      afirmar(/Antes vino:/.test(await nueva.innerText()) && /\(85\.000 km\)/.test(await nueva.innerText()), "el historial");
      await p.locator(".sel-hecho").getByRole("button", { name: "Deshacer" }).click(); await quieto(p);
      igual([b.llamadas.pop()[1].p_todo, await ficha.count()], [false, 1], "deshacer trae de vuelta el anterior");
      sinErrores(errs, "Recordatorios"); await ctx.close();
    },
  },
  {
    nombre: "Recordatorios: buscar, ver los ya avisados, corregir, borrar y qué pasa si la base falla",
    async fn(base) {
      const l = Array.from({ length: 24 }, (_, i) => uno("x" + i, "5841200000" + (10 + i), 10, 20 + i, { nombre: "Cliente " + i }));
      const b = basePrueba({ abiertos: [CARLA(), ...l, uno("av", "584149990000", 90, -1, { nombre: "Ya Avisado", avisado: new Date().toISOString() })] });
      const { ctx, p, errs } = await panel(base, b);
      await seccion(p, "Recordatorios"); await quieto(p);
      igual(await p.locator(".rec-ficha").count(), 21, "20 y el de arriba"); await p.getByRole("button", { name: "Ver los 25" }).click(); igual(await p.locator(".rec-ficha").count(), 26, "todos");
      await p.locator("#rec-buscar").pressSequentially("ab123", { delay: 30 }); await p.waitForTimeout(700);
      igual([b.busco.p_buscar, await p.evaluate(() => document.activeElement.id)], ["ab123", "rec-buscar"], "busca sin soltar el teclado");
      igual(await p.locator('.rec-ficha[data-id="r1"]').count(), 2, "al buscar sale también abajo");
      await p.locator("#rec-buscar").fill(""); await p.waitForTimeout(700);
      await p.getByRole("button", { name: "Ya avisados (1)" }).click(); await quieto(p);
      igual(await p.locator(".rec-ficha").evaluateAll((x) => x.map((e) => e.dataset.id)), ["r1", "av"], "solo los avisados");
      // Corregir
      const f = p.locator('[data-id="av"]'); await f.locator("summary").click(); await f.getByRole("button", { name: "Corregir" }).click();
      await escribir(p, "proximo", dia(-90)); await guardar(p); afirmar(/después del servicio/.test(await p.locator("dialog [role=alert]").innerText()), "la fecha no tiene sentido");
      await escribir(p, "proximo", dia(30)); b.falla = "Ese recordatorio ya no está abierto"; await guardar(p);
      igual([await p.locator("dialog [role=alert]").innerText(), await valor(p, "nombre")], ["Ese recordatorio ya no está abierto", "Ya Avisado"], "la falla sale en el formulario y no borra nada");
      b.falla = null; await guardar(p); igual([await p.locator("dialog").count(), b.llamadas.pop()[1].p_id, b.abiertos.find((y) => y.id === "av").proximo], [0, "av", dia(30)], "corregido");
      // Borrar
      await p.getByRole("button", { name: "Todos", exact: true }).click(); await quieto(p);
      const c = p.locator('[data-id="r1"]'); await c.locator("summary").click(); await c.getByRole("button", { name: "Borrar" }).click();
      await p.getByRole("button", { name: "Sí, borrar" }).click(); await quieto(p);
      igual([b.llamadas.pop(), await c.count()], [["eu_recordatorio_borrar", { p_id: "r1", p_todo: true }], 0], "borrado");
      sinErrores(errs, "Recordatorios"); await ctx.close();
    },
  },
  {
    nombre: "Recordatorios: con el plan Básico explica que viene con Pro, y las demás plantillas no lo tienen",
    async fn(base) {
      let x = await panel(base, basePrueba({ permitido: false, abiertos: [CARLA()] }));
      igual(await x.p.locator(".resumen-hoy:visible", { hasText: "Recordatorios" }).count(), 0, "en Hoy no sale");
      await seccion(x.p, "Recordatorios"); await quieto(x.p);
      const s = await x.p.locator(".rec").innerText();
      afirmar(/vienen con el plan Pro/.test(s) && /queda guardado/.test(s) && !/Carla/.test(s), s);
      await x.p.getByRole("button", { name: "Ver el plan Pro" }).click(); await quieto(x.p); igual(await x.p.locator(".pnl-titulo h1").innerText(), "Mi suscripción", "lleva a los planes");
      sinErrores(x.errs, "el Básico"); await x.ctx.close();
      const b = basePrueba({ plantilla: "burgers" }); x = await panel(base, b);
      igual([await x.p.locator(".pnl-nav-in button", { hasText: "Recordatorios" }).count(), b.busco], [0, undefined], "hamburguesas no lo tiene ni lo pide");
      sinErrores(x.errs, "hamburguesas"); await x.ctx.close();
    },
  },
  {
    nombre: "Recordatorios en Motos: habla de motos, propone las que atiende y los plazos son más cortos",
    async fn(base) {
      const b = basePrueba({ plantilla: "motos" }), { ctx, p, errs } = await panel(base, b);
      await seccion(p, "Recordatorios"); await quieto(p);
      afirmar(/su moto y cuándo/.test(await p.locator(".rec").innerText()), "los pasos");
      await p.getByRole("button", { name: "Anotar el primero" }).click();
      igual(await valor(p, "proximo"), meses(HOY, 1), "un mes de entrada");
      afirmar(await p.locator("#rec-carros option").count() > 3, "propone las motos");
      const s = await p.locator("dialog").innerText();
      afirmar(/Moto \(opcional\)/.test(s) && /Kit de arrastre/.test(s) && !/carro/i.test(s), s);
      await escribir(p, "tel", "0414-5551122"); await escribir(p, "carro", "Bera SBR 150"); await escribir(p, "marca", "12000"); await chip(p, "+2.000 km");
      igual(await valor(p, "proxima"), "14.000", "los kilómetros"); await guardar(p);
      igual(b.llamadas.pop()[1].p_vehiculo, "Bera SBR 150", "guardado");
      const r = await bordes(p); igual([r.cortados, r.deLado], [[], []], "sin cortes");
      sinErrores(errs, "Motos"); await ctx.close();
      const en = await panel(base, basePrueba({ plantilla: "motos" }), { extra: { viewport: { width: 360, height: 740 } }, busqueda: "?lang=en" });
      await en.p.locator(".pnl-nav-in button", { hasText: "Reminders" }).click(); await quieto(en.p); await en.p.locator(".rec .btn").first().click();
      const t = await en.p.locator("dialog").innerText(), q = await bordes(en.p);
      afirmar(/Motorcycle \(optional\)/.test(t) && /Chain and sprocket/.test(t) && !/opcional|arrastre|Mantenimiento/.test(t), t); igual([q.cortados, q.deLado], [[], []], "sin cortes en inglés");
      sinErrores(en.errs, "Motos en inglés"); await en.ctx.close();
    },
  },
  {
    nombre: "Recordatorios a 360 px en los 4 idiomas: sin cortes ni español suelto",
    async fn(base) {
      const ES = /\b(recordatorios?|Anotar|Avisarle|toca|tocaba|Ya vino|clientes?|Cómo se usa|Deshacer|Corregir|Borrar|Último|Próximo|opcional|cuándo|meses|año|Antes|días)\b/i;
      await Promise.all(["es", "en", "pt", "it"].map(async (cod) => {
        for (const lleno of [true, false]) {
          const largoNombre = "Maximiliana Rodríguez Hernández", carro = "Grand Cherokee Laredo 4x4, AB123CD";
          const b = basePrueba({ volvieron: 12, abiertos: lleno ? [0, 1, 2, 3, 4, 5].map((i) => uno("r" + i, "58414555112" + i, 95, [-40, -1, 0, 1, 6, 90][i], { nombre: largoNombre, vehiculo: carro, servicio: "Alineación y balanceo XL", marca: 1185000, proxima_marca: 1190000, antes: [{ fecha: dia(-200), marca: 1180000 }, { fecha: dia(-300), marca: null }] }))
            .concat(uno("av", "584140000000", 95, -2, { avisado: new Date().toISOString(), servicio: "X" })) : [] });
          const { ctx, p, errs } = await panel(base, b, { extra: { viewport: { width: 360, height: 740 } }, busqueda: "?lang=" + cod });
          await p.locator(".pnl-nav-in button").filter({ hasText: /^(Recordatorios|Reminders|Lembretes|Promemoria)$/ }).click(); await p.waitForTimeout(600);
          const revisar = async (donde, sel) => {
            await p.locator(sel + " details").evaluateAll((l) => l.forEach((e) => { e.open = true; }));
            const r = await bordes(p); igual([r.cortados, r.deLado, r.ancho <= r.pantalla], [[], [], true], donde + " en " + cod);
            const s = await p.locator(sel).evaluate((e) => { const c = e.cloneNode(true); c.querySelectorAll("datalist, input").forEach((y) => y.remove()); return c.textContent + " " + [...e.querySelectorAll("input")].map((i) => i.placeholder).join(" "); });
            afirmar(!/\{\w+\}|undefined|NaN/.test(s), donde + ", algo sin poner: " + s);
            if (cod === "en") afirmar(!ES.test(s), donde + ", español suelto: «" + (ES.exec(s) || [])[0] + "» en " + s);
          };
          await revisar("la sección", ".rec");
          if (lleno) { await p.locator('[data-id="r1"] .btn-verde').click(); await quieto(p); await revisar("al avisar", ".rec"); }
          await p.locator(lleno ? '[data-id="r0"] .ven-hacer > button' : ".rec .btn").first().click(); await p.waitForTimeout(300);
          await revisar("el formulario", "dialog");
          await p.locator("dialog .modal-pie .btn").last().click(); await quieto(p);
          await revisar("al guardar", lleno ? ".rec" : "dialog");
          sinErrores(errs, "Recordatorios en " + cod); await ctx.close();
        }
      }));
    },
  },
];
