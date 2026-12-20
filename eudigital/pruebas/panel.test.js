/* Panel del dueño: la tasa del BCV en «Hoy», el stock, los reportes de ventas (con sus descargas) y las
   pestañas que corresponden a cada plantilla. La hora del navegador queda fija. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores, seccion } = require("./lib/comun");
const { leerZip } = require("./lib/zip");

const AHORA = Date.parse("2026-12-03T17:30:00-04:00"); // jueves

// Pedidos simulados de 40 días y un reporte calculado como lo hace la base (eu_reporte)
function datosDeVentas() {
  let semilla = 7;
  const rnd = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const MENU = [["Reina pepiada", 4], ["Pelúa", 4.5], ["Dominó", 3.5], ["Malta", 1.5], ["Jugo de parchita", 2], ["Tequeños (6)", 5]];
  const PAGOS = ["Pago Móvil", "Pago Móvil", "Efectivo", "Zelle", null], TIPOS = ["Delivery", "Para llevar", "Comer aquí"];
  const pedidos = [];
  let id = 1;
  for (let d = 40; d >= 0; d--) {
    const dia = new Date(AHORA - d * 86400000 - 4 * 3600000).toISOString().slice(0, 10);
    for (let j = 0, k = 3 + Math.floor(rnd() * 8); j < k; j++) {
      const creado = Date.parse(dia + "T00:00:00-04:00") + ((8 + Math.floor(rnd() * 13)) * 60 + Math.floor(rnd() * 60)) * 60000;
      if (creado > AHORA) continue;
      const items = [];
      for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) { const m = MENU[Math.floor(rnd() * MENU.length)]; items.push({ nombre: m[0], cantidad: 1 + Math.floor(rnd() * 3), precio: m[1] }); }
      pedidos.push({ id: id++, sitio_id: "s1", creado: new Date(creado).toISOString(), total: Math.round(items.reduce((s, x) => s + x.cantidad * x.precio, 0) * 100) / 100,
        tipo: TIPOS[Math.floor(rnd() * TIPOS.length)], pago: PAGOS[Math.floor(rnd() * PAGOS.length)], items,
        estado: d === 0 ? "nuevo" : rnd() < 0.08 ? "cancelado" : "listo", tasa: d > 35 ? null : 50 + (40 - d) * 0.08 });
    }
  }
  const local = (iso) => new Date(Date.parse(iso) - 4 * 3600000);
  function reporte(a) {
    const d0 = Date.parse(a.p_desde), d1 = Date.parse(a.p_hasta);
    const base = pedidos.filter((p) => Date.parse(p.creado) >= d0 && Date.parse(p.creado) < d1), v = base.filter((p) => p.estado !== "cancelado");
    const grupo = (f) => { const m = new Map(); v.forEach((p) => { const k = f(p), x = m.get(k) || { n: 0, t: 0, bs: 0, con_tasa: 0 }; x.n++; x.t += p.total; if (p.tasa) { x.bs += p.total * p.tasa; x.con_tasa++; } m.set(k, x); }); return [...m]; };
    const top = new Map();
    v.forEach((p) => p.items.forEach((it) => { const x = top.get(it.nombre) || { cantidad: 0, t: 0 }; x.cantidad += it.cantidad; x.t += it.cantidad * it.precio; top.set(it.nombre, x); }));
    const ant = a.p_ant_desde ? pedidos.filter((p) => p.estado !== "cancelado" && Date.parse(p.creado) >= Date.parse(a.p_ant_desde) && Date.parse(p.creado) < Date.parse(a.p_ant_hasta)) : [];
    return {
      total: Math.round(v.reduce((s, p) => s + p.total, 0) * 100) / 100, pedidos: v.length, bs: v.reduce((s, p) => s + (p.tasa ? p.total * p.tasa : 0), 0), con_tasa: v.filter((p) => p.tasa).length,
      cancelados: base.filter((p) => p.estado === "cancelado").length, pendientes: base.filter((p) => p.estado === "nuevo").length, entregados: base.filter((p) => p.estado === "listo").length,
      serie: grupo((p) => (a.p_por === "hora" ? String(local(p.creado).getUTCHours()) : local(p.creado).toISOString().slice(0, 10))).map(([k, x]) => ({ k, n: x.n, t: x.t })),
      pagos: grupo((p) => p.pago || "Sin indicar").map(([pago, x]) => ({ pago, n: x.n, t: x.t, bs: x.bs, con_tasa: x.con_tasa })).sort((x, y) => y.t - x.t),
      tipos: grupo((p) => p.tipo || "Sin indicar").map(([tipo, x]) => ({ tipo, n: x.n, t: x.t })),
      top: [...top].map(([nombre, x]) => ({ nombre, cantidad: x.cantidad, t: x.t })).sort((x, y) => y.cantidad - x.cantidad).slice(0, 10),
      visitas: 120, visitas_dias: {}, anterior: { total: ant.reduce((s, p) => s + p.total, 0), pedidos: ant.length }, hay_pedidos: true,
    };
  }
  return { pedidos, reporte };
}

module.exports = [
  {
    nombre: "Hoy: la tasa del BCV automática (y a mano al apagarla)",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "sushi"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      const campo = p.locator(".tasa-campo");
      afirmar(/\$1 = Bs 52,34 · BCV/.test(await campo.innerText()), "muestra la tasa del BCV: " + (await campo.innerText()));
      afirmar(await campo.locator(".tasa-manual").isHidden(), "con la tasa automática no se pide tasa a mano");
      await campo.locator('input[role="switch"]').click(); await p.waitForTimeout(200);
      afirmar(await campo.locator(".tasa-manual").isVisible(), "al apagarla aparece la tasa a mano");
      igual(await campo.locator(".tasa-manual input").inputValue(), "52,34", "arranca con la tasa de hoy");
      afirmar(/cambios sin guardar/i.test(await p.locator(".pnl-guardar").innerText()), "queda para guardar");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "Stock: cantidades que se guardan solas, «sin límite» y el ajuste de descontar",
    async fn(base) {
      const ctx = await contexto();
      let stock = [{ clave: "catalogo.productos|r1", cantidad: 0 }, { clave: "catalogo.productos|r2", cantidad: 3 }];
      const log = [];
      await supabase(ctx, (q) => {
        const { url, metodo, cuerpo } = q;
        if (url.includes("eu_stock")) {
          if (metodo === "GET") return { body: stock };
          if (metodo === "POST") { log.push("guardar " + cuerpo.clave + "=" + cuerpo.cantidad + (url.includes("on_conflict=sitio_id,clave") ? "" : " SIN on_conflict")); stock = stock.filter((x) => x.clave !== cuerpo.clave).concat([cuerpo]); return { body: [cuerpo] }; }
          if (metodo === "DELETE") { const k = /clave=eq\.([^&]+)/.exec(url)[1]; log.push("borrar " + k); stock = stock.filter((x) => x.clave !== k); return { body: [] }; }
        }
        if (url.includes("eu_sitios") && metodo === "PATCH" && cuerpo && cuerpo.contenido && cuerpo.contenido.stock) log.push("guardar página descontar=" + cuerpo.contenido.stock.descontar);
        return basePanel(q, "sushi");
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      afirmar(/California Roll[\s\S]*Agotado[\s\S]*Philadelphia Roll[\s\S]*Quedan 3/.test(await p.locator('section.hoja:has(h2:text-is("Stock bajo"))').innerText()), "tarjeta «Stock bajo» en Hoy");
      await seccion(p, /^Stock$/); await p.waitForTimeout(600);
      const filas = p.locator(".stock-fila");
      afirmar((await filas.count()) > 10, "lista de productos del menú");
      await filas.nth(0).locator("input").fill("12"); await p.waitForTimeout(1000);
      await filas.nth(1).locator("button").last().click(); await filas.nth(1).locator("button").last().click(); await p.waitForTimeout(1000);
      await filas.nth(2).locator("input").fill("1"); await p.waitForTimeout(100); await filas.nth(2).locator("button").first().click(); await p.waitForTimeout(1000);
      igual(await filas.nth(2).locator(".chip-estado").innerText(), "Agotado", "en 0 dice agotado");
      await filas.nth(0).locator("input").fill(""); await p.waitForTimeout(1000);
      await p.locator('label.interruptor:has-text("Descontar con cada pedido") input').click();
      await p.getByRole("button", { name: "Guardar" }).click(); await p.waitForTimeout(1200);
      igual(log.filter((x) => !x.includes("descontar=true")), ["guardar catalogo.productos|r1=12", "guardar catalogo.productos|r2=5", "guardar catalogo.productos|r3=0", "borrar catalogo.productos|r1", "guardar página descontar=false"], "lo que se guardó");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "Ventas: día, semana y mes, cierre por forma de pago, estados de los pedidos y descargas PDF y Excel",
    async fn(base) {
      const { pedidos, reporte } = datosDeVentas();
      const ctx = await contexto();
      const log = [];
      await supabase(ctx, (q) => {
        const { url, cuerpo } = q;
        if (url.includes("/rpc/eu_reporte")) return { body: reporte(cuerpo) };
        if (url.includes("/rpc/eu_pedido_estado")) { log.push(cuerpo.p_id + "→" + cuerpo.p_estado); pedidos.find((x) => x.id === cuerpo.p_id).estado = cuerpo.p_estado; return { body: null }; }
        if (url.includes("eu_pedidos")) { const g = /creado=gte\.([^&]+)&creado=lt\.([^&]+)/.exec(url); return { body: pedidos.filter((x) => Date.parse(x.creado) >= Date.parse(g[1]) && Date.parse(x.creado) < Date.parse(g[2])).sort((a, b) => b.creado.localeCompare(a.creado)) }; }
        return basePanel(q, "arepera");
      });
      const p = await ctx.newPage(), errs = errores(p);
      await p.clock.setFixedTime(new Date(AHORA));
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1300);
      const hoy = pedidos.filter((x) => x.creado >= "2026-12-03T04:00:00.000Z" && x.estado !== "cancelado");
      const totalHoy = "$" + hoy.reduce((s, x) => s + x.total, 0).toFixed(2);
      afirmar((await p.locator("section.resumen-hoy").innerText()).includes(totalHoy), "«Ventas de hoy» con " + totalHoy);
      await seccion(p, /^Ventas$/); await p.waitForTimeout(1200);
      afirmar(/Hoy, jueves, 3 de diciembre/i.test(await p.locator(".rep-titulo").innerText()), "título del día");
      const cifras = await p.locator(".rep-cifras").innerText();
      afirmar(cifras.includes(totalHoy) && cifras.includes(hoy.length + " por atender"), "cifras del día: " + cifras.replace(/\n/g, " | "));
      afirmar(/que ayer a esta hora/.test(cifras), "compara con ayer a esta hora");
      await p.locator(".rep-col").nth(4).click(); await p.waitForTimeout(200);
      afirmar(/\$/.test(await p.locator(".rep-tip").innerText()), "al tocar una barra sale el detalle");
      const cierre = p.locator('section.hoja:has(h2:text-is("Cierre del día"))');
      afirmar((await cierre.locator(".rep-fila").count()) >= 1 && (await cierre.locator(".rep-total").innerText()).includes(totalHoy), "cierre del día por forma de pago con el total " + totalHoy);
      // Marcar pedidos: uno entregado y otro que no se concretó
      await p.locator(".rep-pedido.estado-nuevo button.btn-verde").first().click(); await p.waitForTimeout(800);
      await p.locator(".rep-pedido.estado-nuevo button.btn-plano").first().click(); await p.waitForTimeout(800);
      afirmar(/Entregados \(1\)/.test(await p.locator(".rep-filtros").innerText()) && /No se concretaron \(1\)/.test(await p.locator(".rep-filtros").innerText()), "filtros con los estados");
      igual(log.map((x) => x.split("→")[1]), ["listo", "cancelado"], "estados guardados");
      // Semana y mes
      await p.getByRole("button", { name: "Semana", exact: true }).click(); await p.waitForTimeout(900);
      afirmar(/Esta semana/.test(await p.locator(".rep-titulo").innerText()), "vista semanal");
      igual(await p.locator(".rep-col").count(), 7, "siete barras en la semana");
      await p.getByRole("button", { name: "Mes", exact: true }).click(); await p.waitForTimeout(900);
      igual(await p.locator(".rep-col").count(), 31, "31 barras en diciembre");
      await p.getByRole("button", { name: "Anterior" }).click(); await p.waitForTimeout(900);
      afirmar(/noviembre de 2026/i.test(await p.locator(".rep-titulo").innerText()), "mes anterior");
      // Descargas del mes anterior
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "eu-rep-"));
      const [dx] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Descargar Excel" }).click()]);
      igual(dx.suggestedFilename(), "reporte-prueba-2026-11.xlsx", "nombre del Excel");
      await dx.saveAs(path.join(tmp, "r.xlsx"));
      const z = leerZip(new Uint8Array(fs.readFileSync(path.join(tmp, "r.xlsx"))));
      const nov = pedidos.filter((x) => x.creado >= "2026-11-01T04:00:00.000Z" && x.creado < "2026-12-01T04:00:00.000Z").length;
      igual((z["xl/worksheets/sheet2.xml"].match(/<row /g) || []).length, nov + 1, "la hoja Pedidos trae todos los pedidos de noviembre");
      const [dp] = await Promise.all([p.waitForEvent("download", { timeout: 60000 }), p.getByRole("button", { name: "Descargar PDF" }).click()]);
      await dp.saveAs(path.join(tmp, "r.pdf"));
      const pdf = fs.readFileSync(path.join(tmp, "r.pdf")).toString("latin1");
      afirmar(pdf.startsWith("%PDF-1.4") && Number(/\/Count (\d+)/.exec(pdf)[1]) >= 2, "PDF de varias páginas");
      fs.rmSync(tmp, { recursive: true, force: true });
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "Menú en 4 grupos: Mi día, Productos (o Servicios), Mi página y Mi cuenta; cada grupo muestra sus partes y recuerda la última",
    async fn(base) {
      for (const [plantilla, vendo, ancho] of [["pizzeria", "Productos", 390], ["consultorio", "Servicios", 360]]) {
        const ctx = await contexto({ extra: { viewport: { width: ancho, height: 800 } } });
        await supabase(ctx, (q) => basePanel(q, plantilla));
        const p = await ctx.newPage(), errs = errores(p);
        await sesionPanel(p);
        await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
        const g = p.locator(".pnl-grupos button");
        igual((await g.allInnerTexts()).map((x) => x.replace(/\d+$/, "").trim()).join(" | "), "Mi día | " + vendo + " | Mi página | Mi cuenta", plantilla + ": los 4 grupos");
        igual(await p.locator('.pnl-grupos button[aria-current="true"]').innerText(), "Mi día", "abre en Mi día");
        const partes = async () => (await p.locator(".pnl-nav-in").innerText()).split("\n").map((x) => x.replace(/\d+$/, "").trim()).filter(Boolean);
        afirmar((await partes()).includes("Hoy") && !(await partes()).includes("Apariencia"), "Mi día muestra solo lo suyo: " + (await partes()).join(", "));
        await g.nth(2).click(); await p.waitForTimeout(300);
        const pag = await partes();
        afirmar(["Mi negocio", "Apariencia", "Compartir"].every((x) => pag.includes(x)) && !pag.includes("Hoy"), "Mi página: " + pag.join(", "));
        igual(await p.locator(".pnl-titulo h1").innerText(), "Mi negocio", "el grupo abre su primera parte");
        await p.locator(".pnl-nav-in button", { hasText: "Apariencia" }).click(); await p.waitForTimeout(300);
        await g.nth(3).click(); await p.waitForTimeout(300);
        afirmar((await partes()).includes("Mi suscripción"), "Mi cuenta tiene la suscripción");
        await g.nth(2).click(); await p.waitForTimeout(300);
        igual(await p.locator(".pnl-titulo h1").innerText(), "Apariencia", "al volver a Mi página abre la última parte que usó");
        if (plantilla === "consultorio") {
          await g.nth(1).click(); await p.waitForTimeout(300);
          const serv = await partes();
          afirmar(serv.includes("Tratamientos") && !serv.includes("Opiniones y preguntas"), "Servicios: " + serv.join(", "));
          afirmar(pag.includes("Opiniones y preguntas"), "las opiniones van en Mi página");
        }
        igual(await p.evaluate(() => document.documentElement.scrollWidth), ancho, "sin salirse de lado a " + ancho + " px");
        for (const b of await g.all()) afirmar(await b.evaluate((e) => { const n = e.querySelector(".g-nombre"); return n.scrollWidth <= n.clientWidth; }), "el nombre del grupo cabe entero a " + ancho + " px");
        sinErrores(errs, plantilla);
        await ctx.close();
      }
    },
  },
  {
    nombre: "Pestañas según la plantilla: Pizzería con Ventas y Stock, Consultorio con Agenda y sin Stock",
    async fn(base) {
      for (const [plantilla, debe, noDebe] of [["pizzeria", ["Ventas", "Stock"], ["Agenda"]], ["consultorio", ["Agenda", "Estadísticas"], ["Stock"]]]) {
        const ctx = await contexto();
        await supabase(ctx, (q) => basePanel(q, plantilla));
        const p = await ctx.newPage(), errs = errores(p);
        await sesionPanel(p);
        await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
        const nav = [];
        for (const g of await p.locator(".pnl-grupos button").all()) {
          await g.click(); await p.waitForTimeout(150);
          nav.push(...(await p.locator(".pnl-nav-in").innerText()).split("\n").map((x) => x.replace(/\d+$/, "").trim()));
        }
        debe.forEach((x) => afirmar(nav.includes(x), plantilla + " debía tener «" + x + "»: " + nav.join(", ")));
        noDebe.forEach((x) => afirmar(!nav.includes(x), plantilla + " no debía tener «" + x + "»"));
        sinErrores(errs, plantilla);
        await ctx.close();
      }
    },
  },
  {
    nombre: "Página flotante en el teléfono: tu página chiquita mientras editas, se agranda, se oculta y vuelve",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "pizzeria"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      const mini = p.locator(".pnl-vista.mini");
      await seccion(p, "Apariencia"); await p.waitForTimeout(400);
      afirmar(await mini.isVisible(), "en Apariencia se ve la página flotante");
      const caja = await mini.boundingBox(), barra = await p.locator(".pnl-guardar").boundingBox();
      afirmar(caja.y + caja.height <= barra.y, "queda encima de la barra de guardar");
      // Tocarla la abre en grande; «Volver a editar» la deja chiquita otra vez
      await p.locator(".mini-ver").click();
      afirmar(await p.locator(".pnl-vista.abierta").isVisible(), "tocarla la abre en grande");
      await p.locator(".pnl-vista .vista-cab button").click();
      afirmar(await mini.isVisible(), "al volver a editar queda chiquita");
      // Ocultarla se recuerda; «Ver mi página» la trae de vuelta
      await p.locator(".mini-cerrar").click();
      afirmar(!(await mini.count()) && await p.locator(".mini-volver").isVisible(), "oculta, con el botón para traerla");
      await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      await seccion(p, "Apariencia"); await p.waitForTimeout(300);
      afirmar(!(await mini.count()), "sigue oculta al volver a entrar");
      await p.locator(".mini-volver").click();
      afirmar(await mini.isVisible(), "«Ver mi página» la trae de vuelta");
      // En lo que no es editar la página (Ventas, Compartir) no sale
      await seccion(p, "Compartir"); await p.waitForTimeout(300);
      afirmar(!(await mini.count()) && !(await p.locator(".mini-volver").isVisible()), "en Compartir no sale");
      sinErrores(errs, "página flotante");
      await ctx.close();
      // En la computadora sigue el teléfono de siempre al lado, sin la flotante
      const ctx2 = await contexto({ escritorio: true });
      await supabase(ctx2, (q) => basePanel(q, "pizzeria"));
      const p2 = await ctx2.newPage();
      await sesionPanel(p2);
      await p2.goto(base + "/panel/", { waitUntil: "networkidle" }); await p2.waitForTimeout(800);
      afirmar(await p2.locator(".pnl-vista").isVisible() && !(await p2.locator(".pnl-vista.mini").count()), "en la computadora, la vista de al lado");
      await ctx2.close();
    },
  },
  {
    nombre: "Hoy: las visitas a la página (en total, hoy, 7 días y el mes) y el panel anota que el dueño entró",
    async fn(base) {
      const ctx = await contexto({ extra: { viewport: { width: 390, height: 844 } } });
      let marcas = 0, visitas = { hoy: 7, semana: 65, mes: 420, historico: 1434 };
      await supabase(ctx, (q) => {
        if (q.url.includes("/rpc/eu_marcar_panel")) { marcas++; return { body: null }; }
        if (q.url.includes("/rpc/eu_resumen_pedidos")) return { body: { hoy: { n: 0, total: 0 }, semana: { n: 0, total: 0 }, mes: { n: 0, total: 0 }, mesPasado: { n: 0, total: 0 }, historico: 0, dias: [], top: [], tipos: {}, ultimos: [], visitas } };
        return basePanel(q, "detodito");
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      igual(marcas, 1, "al abrir, el panel anota la entrada una vez");
      const caja = p.locator(".visitas-hoy");
      await caja.waitFor();
      const txt = await caja.innerText();
      afirmar(/1\.434\s*visitas desde que abriste tu página/.test(txt), "el total grande: " + txt);
      afirmar(/Hoy\s*7/.test(txt) && /Últimos 7 días\s*65/.test(txt) && /Este mes\s*420/.test(txt), "hoy, 7 días y el mes");
      await caja.locator("button", { hasText: "Compartir mi enlace" }).click(); await p.waitForTimeout(300);
      igual(await p.locator(".pnl-titulo h1").innerText(), "Compartir", "el botón lleva a Compartir");
      // Sin visitas todavía: la invita a compartir
      visitas = {};
      await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(800);
      afirmar(/Todavía nadie ha abierto tu enlace/.test(await p.locator(".visitas-hoy").innerText()), "sin visitas, la invita a compartir");
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 390, "nada se sale de lado");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "Editar en el teléfono: la página flotante se aparta al escribir, Apariencia empieza por lo de la plantilla con letras y mascotas plegadas, y «Lo que vendes» tiene buscador",
    async fn(base) {
      const ctx = await contexto({ extra: { viewport: { width: 390, height: 844 } } });
      await supabase(ctx, (q) => basePanel(q, "detodito"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      // Apariencia: «Detalles de tu plantilla» primero; 6 letras y 9 mascotas a la vista, el resto con «Ver todas»
      await seccion(p, "Apariencia"); await p.waitForTimeout(500);
      igual(await p.locator(".pnl-editor .hoja-cab h2").first().innerText(), "Detalles de tu plantilla", "lo propio de la plantilla va primero");
      const vis = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((x) => !x.hidden).length, sel);
      const total = await p.evaluate(() => window.EU_CATALOGOS.fuentes.length);
      igual(await p.locator(".fuente-op").count(), total, "todas las letras siguen en la lista");
      igual(await vis(".fuente-op"), 6, "6 letras a la vista");
      igual(await vis(".mascota-op"), 9, "9 mascotas a la vista");
      await p.locator(".ver-todas", { hasText: "Ver todas las letras" }).click();
      igual(await vis(".fuente-op"), total, "«Ver todas las letras» las abre");
      await p.locator('.fuente-op[data-v="bungee"]').click(); await p.waitForTimeout(200);
      await p.locator(".ver-todas", { hasText: "Ver menos" }).click();
      igual(await vis(".fuente-op"), 7, "plegada otra vez, con la elegida a la vista");
      afirmar(await p.locator('.fuente-op[data-v="bungee"]').isVisible(), "la letra elegida se sigue viendo");
      // Al escribir en un campo, la página flotante se aparta; al salir, vuelve
      const opacidad = () => p.locator(".pnl-vista.mini").evaluate((x) => getComputedStyle(x).opacity);
      await p.locator(".pnl-editor input[type=text]").first().focus(); await p.waitForTimeout(300);
      igual(await opacidad(), "0", "escribiendo, la página flotante no tapa");
      await p.locator(".pnl-titulo h1").click(); await p.waitForTimeout(700);
      igual(await opacidad(), "1", "al salir del campo vuelve");
      // «Lo que vendes»: con más de 12 cosas sale el buscador; busca sin acentos y deja solo su categoría
      await seccion(p, "Lo que vendes"); await p.waitForTimeout(500);
      const lista = p.locator('[data-tipo="lista"]').filter({ has: p.locator(".lista-buscar:not([hidden])") });
      igual(await lista.count(), 1, "solo la lista larga tiene buscador (las 5 categorías no)");
      await lista.locator(".lista-buscar").fill("lampara"); await p.waitForTimeout(200);
      const r = await lista.evaluate((l) => ({
        filas: [...l.querySelectorAll(".lista > .fila")].filter((x) => !x.hidden).map((x) => x.querySelector("b").textContent),
        grupos: [...l.querySelectorAll(".lista-grupo")].filter((x) => !x.hidden).length }));
      igual(r.filas, ["Lámpara de mesa antigua", "Lámpara de pared con pantalla azul"], "«lampara» encuentra las lámparas");
      igual(r.grupos, 1, "solo la categoría donde están");
      await lista.locator(".lista-buscar").fill("zzz"); await p.waitForTimeout(200);
      afirmar(await lista.locator(".lista-vacia", { hasText: "No hay nada con ese nombre." }).isVisible(), "sin resultados lo dice");
      await lista.locator(".lista-buscar").fill(""); await p.waitForTimeout(200);
      igual(await lista.evaluate((l) => [...l.querySelectorAll(".lista > .fila")].filter((x) => !x.hidden).length), 15, "vacío, se ven todas");
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 390, "nada se sale de lado");
      sinErrores(errs, "editar en el teléfono");
      await ctx.close();
    },
  },
  {
    nombre: "Panel: el regalo de créditos de IA se avisa arriba hasta que el dueño toca «Entendido»",
    async fn(base) {
      const ctx = await contexto();
      const pedidos = [];
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_ia_regalos")) {
          pedidos.push(q.url);
          return { body: [{ id: 7, mensaje: "Te regalamos 20 textos con IA por las fallas que tuvo Gemini.", hasta: "2099-01-01T00:00:00+00:00" }] };
        }
        return basePanel(q, "sushi");
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      igual(pedidos.length, 1, "pide los regalos una vez");
      afirmar(/sitio_id=eq\./.test(pedidos[0]) && /hasta=gt\./.test(pedidos[0]), "solo los vigentes de su cuenta: " + pedidos[0]);
      const banda = p.locator(".banda-regalo");
      igual(await banda.count(), 1, "se ve el aviso");
      afirmar(/20 textos con IA/.test(await banda.innerText()), "con el mensaje del admin");
      await p.locator(".pnl-nav button").nth(1).click(); await p.waitForTimeout(200);
      igual(await banda.count(), 1, "sigue en otra sección");
      await banda.locator("button", { hasText: "Entendido" }).click(); await p.waitForTimeout(200);
      igual(await banda.count(), 0, "se quita al tocar Entendido");
      await p.reload({ waitUntil: "networkidle" }); await p.waitForTimeout(800);
      igual(await p.locator(".banda-regalo").count(), 0, "no vuelve a salir en este aparato");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "Guardar: si la página se guardó desde otro aparato, pregunta antes de reemplazar",
    async fn(base) {
      const ctx = await contexto();
      const T1 = "2026-12-03T20:00:00.123456+00:00", T2 = "2026-12-03T21:00:00.654321+00:00";
      const deAca = { negocio: { logo: "" } }, deAlla = { negocio: { logo: "https://x.supabase.co/storage/v1/object/public/eu-media/s1/logo-alla-g.webp" } };
      const parches = [], borrados = [];
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") {
          parches.push(decodeURIComponent(q.url.split("eu_sitios?")[1]));
          // La base solo guarda si «actualizado» es el de ahora (T2: lo guardó el otro aparato)
          return { body: q.url.includes(T2) ? [{ id: "s1", nombre: "Negocio de Prueba", contenido: q.cuerpo.contenido, actualizado: "2026-12-03T21:30:00+00:00" }] : [] };
        }
        if (q.url.includes("eu_sitios") && q.url.includes("select=nombre,contenido,actualizado")) return { body: [{ nombre: "Negocio de Prueba", contenido: deAlla, actualizado: T2 }] };
        if (q.url.includes("eu_sitios") && q.url.includes("select=contenido")) return { body: [{ contenido: deAca }] };
        if (q.url.includes("eu_sitios")) return { body: [{ id: "s1", slug: "prueba", nombre: "Negocio de Prueba", plantilla: "sushi", estado: "activo", actualizado: T1, dominio: null, principal: null, creado: T1 }] };
        if (q.url.includes("/storage/") && q.metodo === "DELETE") { borrados.push(q.cuerpo); return { body: [] }; }
        return basePanel(q, "sushi");
      });
      const p = await ctx.newPage(), errs = errores(p);
      const dialogos = [];
      let responder = false;
      p.on("dialog", (d) => { dialogos.push(d.message()); responder ? d.accept() : d.dismiss(); });
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      await p.locator('.tasa-campo input[role="switch"]').click(); await p.waitForTimeout(200);
      const boton = p.locator(".pnl-guardar button", { hasText: "Guardar" });
      // 1) Cancelar: no se guarda nada
      await boton.click(); await p.waitForTimeout(800);
      igual(dialogos.length, 1, "pregunta una vez");
      afirmar(/otro teléfono o computadora/.test(dialogos[0]), "explica que se guardó en otro aparato: " + dialogos[0]);
      igual(parches.length, 1, "solo el intento con la hora de cuando se abrió");
      afirmar(parches[0].includes("actualizado=eq." + T1), "guarda solo si nadie guardó antes: " + parches[0]);
      afirmar(/No se guardó/.test(await p.locator(".aviso-flota").innerText()), "avisa que no se guardó");
      afirmar(/cambios sin guardar/i.test(await p.locator(".pnl-guardar").innerText()), "los cambios siguen en pantalla");
      // 2) Aceptar: se guarda encima de lo de allá
      responder = true;
      await boton.click(); await p.waitForTimeout(1000);
      igual(dialogos.length, 2, "vuelve a preguntar");
      igual(parches.length, 3, "segundo intento y guardado con la hora nueva");
      afirmar(parches[2].includes("actualizado=eq." + T2), "guarda con la hora de lo último: " + parches[2]);
      afirmar(/Todo guardado/i.test(await p.locator(".pnl-guardar").innerText()), "queda guardado");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "Guía paso a paso: se abre sola en una página nueva y quita solo los ejemplos de la plantilla",
    async fn(base) {
      const ctx = await contexto({ extra: { viewport: { width: 390, height: 820 } } });
      const guardados = [];
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") {
          guardados.push(q.cuerpo);
          return { body: [{ id: "s1", nombre: "Negocio de Prueba", contenido: q.cuerpo.contenido, actualizado: new Date().toISOString() }] };
        }
        return basePanel(q, "boutique");
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      // Una página recién creada que nunca abrió la guía (sin «oculto»)
      await p.addInitScript(() => localStorage.setItem("eu:pasos:s1", "{}"));
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      igual(await p.locator(".guia-pasos li").count(), 5, "cinco pasos: negocio, lo que vende, colores, pagos y lista");
      igual((await p.locator(".pnl-titulo h1").innerText()).trim(), "Tu negocio", "empieza por el negocio");
      igual(await p.locator(".pnl-nav:visible").count(), 0, "en la guía no se ve el menú del panel");
      await p.getByRole("button", { name: "Seguir", exact: true }).click(); await p.waitForTimeout(300);
      igual((await p.locator(".guia-de").innerText()).trim(), "Paso 2 de 5", "pasa al paso 2");
      afirmar(/ejemplos de la plantilla/.test(await p.locator(".ejemplos").innerText()), "avisa que lo de abajo son ejemplos");
      // Deja elegir: con una foto (recomendado) o a mano; la IA no es obligatoria
      igual(await p.locator(".carga-elegir").count(), 1, "pregunta cómo quiere cargar lo que vende");
      afirmar(/Recomendado/.test(await p.locator(".carga-op.recomendada").innerText()), "la foto va como recomendación");
      await p.getByRole("button", { name: "Agregar a mano" }).click(); await p.waitForTimeout(400);
      igual(await p.locator(".carga-elegir").count(), 0, "eligió a mano: ya no insiste con la foto");
      const filas = () => p.locator('.pnl-editor .campo[data-tipo="lista"]').last().locator(".fila").count();
      const antes = await filas();
      afirmar(antes > 3, "la plantilla trae prendas de ejemplo: " + antes);
      // Agrega su primera prenda
      await p.locator('.pnl-editor .campo[data-tipo="lista"]').last().locator(":scope > .hoja-fila > .btn").click(); await p.waitForTimeout(300);
      await p.locator("dialog.modal input.entrada").first().fill("Vestido de la casa");
      await p.keyboard.press("Escape"); await p.waitForTimeout(400);
      igual(await p.locator(".ejemplos-oferta").count(), 1, "ofrece quitar los ejemplos");
      afirmar(/11 prendas de ejemplo/.test(await p.locator(".ejemplos-oferta").innerText()), "dice cuántos quedan: " + await p.locator(".ejemplos-oferta").innerText());
      await p.getByRole("button", { name: "Sí, quitarlos" }).click(); await p.waitForTimeout(300);
      igual(await filas(), 1, "queda solo la prenda del dueño");
      afirmar(/^Quitamos 11 prendas/.test(await p.locator(".ejemplos-banda").innerText()), "dice lo que quitó");
      // Deshacer: vuelven todas
      await p.getByRole("button", { name: "Deshacer" }).click(); await p.waitForTimeout(300);
      igual(await filas(), antes + 1, "vuelven los ejemplos con la suya");
      await p.getByRole("button", { name: "Sí, quitarlos" }).click(); await p.waitForTimeout(300);
      // Guardar y seguir: lo guardado lleva solo lo suyo
      await p.getByRole("button", { name: "Guardar y seguir" }).click(); await p.waitForTimeout(1200);
      // (al abrir, el panel guarda sola la tarjeta para compartir: ese guardado no lleva el nombre)
      const delDueno = guardados.filter((g) => g && "nombre" in g);
      igual(delDueno.length, 1, "guardó una vez");
      const cat = delDueno[0].contenido.catalogo || {};
      igual((cat.productos || []).map((x) => x.nombre), ["Vestido de la casa"], "en la página queda solo su prenda");
      const usadas = new Set((cat.productos || []).map((x) => x.categoria).filter(Boolean));
      afirmar((cat.categorias || []).every((c) => usadas.has(c.id)), "solo quedan las categorías que usa su prenda");
      igual((await p.locator(".guia-de").innerText()).trim(), "Paso 3 de 5", "sigue a los colores");
      // El último paso: lista de lo que falta y el enlace para compartir
      await p.locator(".guia-pasos li button").nth(4).click(); await p.waitForTimeout(300);
      const resumen = await p.locator(".guia-resumen").innerText();
      afirmar(/WhatsApp para los pedidos/.test(resumen) && /Formas de pago/.test(resumen), "dice lo que falta: " + resumen);
      afirmar(/1 prenda/.test(resumen), "cuenta lo que agregó: " + resumen);
      igual(await p.getByRole("button", { name: "Copiar enlace" }).count(), 1, "deja copiar el enlace");
      await p.getByRole("button", { name: "Ir a mi panel" }).click(); await p.waitForTimeout(400);
      igual(await p.locator(".guia-pasos").count(), 0, "sale de la guía");
      afirmar(await p.locator(".pnl-nav").isVisible(), "vuelve el menú del panel");
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 390, "nada se sale de lado");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "Página: mientras llegan los datos del negocio no se ve la plantilla de muestra",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => new Promise((ok) => setTimeout(() => {
        if (q.url.includes("eu_sitios")) ok({ body: [{ id: "s1", slug: "prueba", nombre: "Ferretería Azul", plantilla: "bodegon", contenido: {}, actualizado: new Date().toISOString(), con_marca: false, eu_stock: [] }] });
        else ok({ body: [] });
      }, 1200)));
      const p = await ctx.newPage(), errs = errores(p);
      await p.goto(base + "/t/bodegon/?n=prueba", { waitUntil: "commit" });
      await p.waitForTimeout(600);
      const visibles = () => p.evaluate(() => [...document.body.children].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility === "visible").length);
      igual(await visibles(), 0, "mientras carga no se ve nada de la plantilla");
      igual(await p.title(), "", "la pestaña no dice «Bodegón»");
      await p.waitForFunction(() => document.documentElement.classList.contains("eu-listo"), null, { timeout: 8000 });
      afirmar(await visibles() > 0, "al llegar los datos se ve la página");
      afirmar((await p.title()).startsWith("Ferretería Azul"), "y la pestaña dice el nombre del negocio");
      sinErrores(errs, "la página");
      await ctx.close();
    },
  },
  {
    nombre: "Página: un logo cuya foto ya no existe se esconde en vez de verse roto",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios")) return { body: [{ id: "s1", slug: "prueba", nombre: "Negocio de Prueba", plantilla: "detodito", contenido: { negocio: { logo: base + "/no-existe/logo-g.webp" } }, actualizado: new Date().toISOString(), con_marca: false, eu_stock: [] }] };
        return { body: [] };
      });
      const p = await ctx.newPage();
      await p.goto(base + "/t/detodito/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
      const logo = p.locator("img[data-eu-logo]").first();
      afirmar(await logo.count(), "la página pone el logo");
      igual(await logo.evaluate((im) => [im.dataset.euGrande || "", getComputedStyle(im).visibility]), ["1", "hidden"], "probó la grande y después lo escondió");
      await ctx.close();
    },
  },
];
