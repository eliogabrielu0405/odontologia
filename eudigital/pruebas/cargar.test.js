/* «Cargar varios» y «Cambiar precios» en las listas del panel (core/leer-listas.js y core/cargar.js).
   Los archivos de pruebas/archivos están hechos con openpyxl y python-docx, comprimidos como los de Excel y Word. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, afirmar, igual, contexto, supabase, errores, sesionPanel, basePanel, sinErrores, seccion } = require("./lib/comun");

const ARCHIVO = (n) => path.join(__dirname, "archivos", n);
const BODEGON = {
  negocio: { whatsapp: "584141234567" },
  catalogo: {
    categorias: [{ id: "c1", nombre: "Víveres", dibujo: "otro", nota: "" }],
    productos: [
      { id: "p1", cat: "c1", nombre: "Harina de maíz 1 kg La Lucha", desc: "Precocida.", precio: 1, antes: 2, presentaciones: [], dibujo: "otro", foto: "" },
      { id: "p2", cat: "c1", nombre: "Queso llanero", desc: "", precio: 4, antes: 0, presentaciones: [["1 kg", "8.00"], ["500 g", "4.00"]], dibujo: "otro", foto: "" },
      { id: "p3", cat: "c1", nombre: "Café molido", desc: "", precio: 3, antes: 0, presentaciones: [], dibujo: "otro", foto: "" },
    ],
  },
};
async function abrir(base, plantilla, contenido, op) {
  const ctx = await contexto(op), guardados = [];
  await supabase(ctx, (q) => {
    if (q.metodo === "PATCH" && q.url.includes("/eu_sitios")) guardados.push(q.cuerpo);
    if (op && op.ia && q.url.includes("/functions/v1/eu-ia")) return { body: op.ia };
    return basePanel(q, plantilla, { contenido });
  });
  const p = await ctx.newPage(), errs = errores(p);
  p.setDefaultTimeout(8000);
  await sesionPanel(p);
  await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
  await seccion(p, (op && op.seccion) || "Productos"); await p.waitForTimeout(400);
  return { ctx, p, errs, guardados, modal: p.locator("dialog.modal") };
}
const texto = async (l) => (await l.innerText()).replace(/\s+/g, " ").trim();
const guardar = async (s) => { await s.p.getByRole("button", { name: "Guardar", exact: true }).first().click(); await s.p.waitForTimeout(1000); return s.guardados.filter((c) => c && c.contenido).pop().contenido; };
const lector = async (fn) => {
  const ctx = await contexto(), p = await ctx.newPage();
  await p.route("http://lector.prueba/**", (r) => r.fulfill({ contentType: "text/html", body: "<body></body>" }));
  await p.goto("http://lector.prueba/");
  for (const f of ["idiomas", "config", "catalogos", "util", "leer-listas"]) await p.addScriptTag({ content: fs.readFileSync(path.join(RAIZ, "core", f + ".js"), "utf8") });
  try {
    await fn({
      archivo: (n, d) => p.evaluate(async ([n, d]) => { try { const u = Uint8Array.from(atob(d), (c) => c.charCodeAt(0)); return EU.productosDeBloques(await EU.leerLista(new File([u], n))).productos; } catch (e) { return e.message; } }, [n, d.toString("base64")]),
      pegado: (t) => p.evaluate((t) => EU.productosDeBloques(EU.leerTextoLista(t)).productos, t),
    });
  } finally { await ctx.close(); }
};
const corto = (l) => l.map((x) => [x.nombre, x.precio || (x.bs ? "bs" : 0), x.categoria]);

module.exports = [
  {
    nombre: "Leer listas: un Excel con título, secciones, costo, bolívares y total; un Word con tabla y texto",
    fn: () => lector(async (L) => {
      const x = await L.archivo("lista.xlsx", fs.readFileSync(ARCHIVO("lista-bodega.xlsx")));
      igual(corto(x), [["Harina de maíz 1 kg", 1.2, "VÍVERES"], ["Arroz blanco 1 kg", 1.5, "VÍVERES"], ["Refresco 2 L", 2.1, "BEBIDAS"], ["Malta", 0, "BEBIDAS"], ["Refresco 2 L", 2.1, "BEBIDAS"]],
        "el precio de venta en dólares (ni el costo ni el de bolívares), sin el título, el total ni la hoja oculta");
      igual(x[0].codigo, "1001", "el código"); igual(x[0].marca, "La Lucha", "la marca");
      const w = await L.archivo("menu.docx", fs.readFileSync(ARCHIVO("menu-word.docx")));
      igual(corto(w), [["Clásica", 4, "Hamburguesas"], ["Doble carne", 6.5, "Hamburguesas"], ["Limonada fría", 2, "BEBIDAS"], ["Café con leche", 1.5, "BEBIDAS"]], "el título de arriba es la categoría");
      igual([w[0].desc, w[3].desc], ["Carne, queso y tomate", "Hecho con leche entera"], "las descripciones");
    }),
  },
  {
    nombre: "Leer listas: lo que se pega de WhatsApp o de Excel, y los archivos que no se pueden leer",
    fn: () => lector(async (L) => {
      igual(corto(await L.pegado("*🍔 HAMBURGUESAS*\n\n✅ *Clásica* 4$\nCarne y queso\n✅ *Doble* 6$\n\n🥤 *Bebidas:*\n1. Refresco 1.5 L: 1,5\n2) Jugo - 2 usd\n- Agua ref 1")),
        [["Clásica", 4, "HAMBURGUESAS"], ["Doble", 6, "HAMBURGUESAS"], ["Refresco 1.5 L", 1.5, "Bebidas"], ["Jugo", 2, "Bebidas"], ["Agua", 1, "Bebidas"]], "de WhatsApp");
      igual(corto(await L.pegado("Pasta 2$ / Bs 105\nQueso Bs 400\nCombo 2 $5\nPan....0,80\n$3 Malta\n7 Up 2L 2,5 $")),
        [["Pasta", 2, ""], ["Queso", "bs", ""], ["Combo 2", 5, ""], ["Pan", 0.8, ""], ["Malta", 3, ""], ["7 Up 2L", 2.5, ""]], "precios escritos de varias formas");
      igual(corto(await L.pegado("Producto\tPrecio\nHarina\t1,2\nArroz\t1,5")), [["Harina", 1.2, ""], ["Arroz", 1.5, ""]], "copiado de Excel");
      igual(corto(await L.archivo("l.csv", Buffer.from("Producto;Precio;Categoría\n\"Piña; grande\";1,20;Fruta\nLimón;0,50;Fruta\n", "latin1"))), [["Piña; grande", 1.2, "Fruta"], ["Limón", 0.5, "Fruta"]], "un .csv de Excel en español");
      afirmar(/versión vieja de Excel/.test(await L.archivo("l.xls", Buffer.from("d0cf11e0a1b11ae100", "hex"))), "un .xls viejo lo explica");
      afirmar(/PDF/.test(await L.archivo("l.pdf", Buffer.from("%PDF-1.4 x"))), "un PDF lo explica");
      afirmar(/dañado/.test(await L.archivo("l.xlsx", fs.readFileSync(ARCHIVO("lista-bodega.xlsx")).subarray(0, 900))), "un Excel cortado lo explica");
    }),
  },
  {
    nombre: "Cargar varios: subir el Excel, revisar, agregar, cambiar el precio de lo que ya está, deshacer y guardar",
    fn: async (base) => {
      const s = await abrir(base, "bodegon", BODEGON), { p, modal } = s;
      const caja = p.locator(".carga").first();
      await caja.getByRole("button", { name: "Cargar varios" }).click();
      igual(await modal.getByRole("button", { name: "Usar una foto" }).count(), 0, "sin IA no ofrece la foto");
      await modal.locator('input[type="file"]').setInputFiles(ARCHIVO("lista-bodega.xlsx")); await p.waitForTimeout(600);
      igual(await texto(modal.locator("h2")), "Revisa tu lista", "la revisión");
      const t = await texto(modal);
      afirmar(/Nuevos \(3\)/.test(t) && /Ya los tienes y cambian \(1\)/.test(t), "lo nuevo y lo que cambia: " + t.slice(0, 300));
      afirmar(/A 1 le falta el precio/.test(t) && /1 estaba repetido/.test(t), "avisa del que no trae precio y del repetido");
      const btn = modal.locator(".modal-pie .btn").last();
      igual(await texto(btn), "Agregar 2 y cambiar 1", "el botón");
      const malta = modal.locator(".carga-fila", { hasText: "Malta" });
      await malta.locator("input[type=checkbox]").click(); afirmar(!(await malta.locator("input[type=checkbox]").isChecked()), "sin precio no se puede marcar");
      await malta.locator("input.entrada").fill("0,75"); afirmar(await malta.locator("input[type=checkbox]").isChecked(), "al ponerle precio se marca");
      igual(await texto(btn), "Agregar 3 y cambiar 1", "lo suma");
      afirmar(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll("dialog .carga-fila")].every((f) => f.scrollWidth <= f.clientWidth + 1)), "cabe en el teléfono");
      await btn.click(); await p.waitForTimeout(400);
      afirmar(/Listo: agregaste 3 y cambiaste 1\./.test(await texto(caja.locator(".carga-nota"))), "lo dice");
      await caja.getByRole("button", { name: "Deshacer" }).click(); await p.waitForTimeout(300);
      igual(await p.locator(".lista .fila", { hasText: "Refresco 2 L" }).count(), 0, "deshacer quita lo agregado");
      await caja.getByRole("button", { name: "Cargar varios" }).click();
      await modal.locator('input[type="file"]').setInputFiles(ARCHIVO("lista-bodega.xlsx")); await p.waitForTimeout(600);
      await modal.locator(".modal-pie .btn").last().click(); await p.waitForTimeout(400);
      const c = (await guardar(s)).catalogo;
      igual(c.categorias.map((x) => x.nombre), ["Víveres", "Bebidas"], "crea la categoría que falta, una sola vez");
      igual(c.productos.map((x) => [x.nombre, x.precio, x.desc]), [["Harina de maíz 1 kg La Lucha", 1.2, "Precocida."], ["Queso llanero", 4, ""], ["Café molido", 3, ""], ["Arroz blanco 1 kg", 1.5, ""], ["Refresco 2 L", 2.1, ""]], "los productos");
      igual([c.productos[3].cat, c.productos[4].cat], ["c1", c.categorias[1].id], "cada uno en su categoría");
      sinErrores(s.errs, "el panel"); await s.ctx.close();
    },
  },
  {
    nombre: "Cargar varios: pegar la lista, corregir una columna, y bajar la lista en Excel y volverla a subir",
    fn: async (base) => {
      const s = await abrir(base, "bodegon", BODEGON), { p, modal } = s;
      const cargar = p.locator(".carga").first().getByRole("button", { name: "Cargar varios" });
      await cargar.click();
      await modal.getByRole("button", { name: "Leer la lista" }).click();
      afirmar(await modal.getByText("Pega primero tu lista.").isVisible(), "vacío lo dice");
      await modal.locator("textarea").fill("Mantequilla\tDe vaca\t9\t2,5\nCrema\tLigera\t8\t1,5");
      await modal.getByRole("button", { name: "Leer la lista" }).click(); await p.waitForTimeout(300);
      const precios = () => modal.locator(".carga-fila input.entrada").evaluateAll((l) => l.map((x) => x.value));
      igual(await precios(), ["2.50", "1.50"], "sin títulos toma la última columna");
      await modal.locator("summary").click();
      await modal.locator(".carga-col select").nth(2).selectOption("precio"); await p.waitForTimeout(200);
      igual(await precios(), ["9.00", "8.00"], "el dueño corrige la columna");
      await modal.getByRole("button", { name: "Cancelar" }).click();
      await cargar.click();
      const [bajada] = await Promise.all([p.waitForEvent("download"), modal.getByRole("button", { name: "Baja tu lista en Excel" }).click()]);
      afirmar(/\.xlsx$/.test(bajada.suggestedFilename()), "baja un .xlsx");
      const d = fs.readFileSync(await bajada.path());
      await modal.locator('input[type="file"]').setInputFiles({ name: "mi-lista.xlsx", mimeType: "", buffer: d }); await p.waitForTimeout(500);
      const t = await texto(modal);
      afirmar(/3 ya están igual en tu lista\./.test(t) && !/Nuevos/.test(t), "subida igual no cambia nada: " + t);
      sinErrores(s.errs, "el panel"); await s.ctx.close();
    },
  },
  {
    nombre: "Cambiar precios: subir 10%, bajar 20% a una categoría, redondear y deshacer",
    fn: async (base) => {
      const con = JSON.parse(JSON.stringify(BODEGON));
      con.catalogo.categorias.push({ id: "c2", nombre: "Bebidas", dibujo: "otro", nota: "" });
      con.catalogo.productos.push({ id: "p4", cat: "c2", nombre: "Malta", desc: "", precio: 1, antes: 0, presentaciones: [], dibujo: "otro", foto: "" });
      const s = await abrir(base, "bodegon", con), { p, modal } = s;
      const caja = p.locator(".carga").first(), abrirP = () => caja.getByRole("button", { name: "Cambiar precios" }).click();
      const btn = modal.locator(".modal-pie .btn").last();
      await abrirP();
      igual(await texto(btn), "Cambiar 4 precios", "todos");
      afirmar(/\$3\.00 \$3\.30/.test(await texto(modal.locator(".carga-fila", { hasText: "Café" }))), "se ve el antes y el después");
      await modal.locator("#precios-pct").fill("0"); afirmar(await btn.isDisabled() && await modal.getByText("Escribe un número entre 1 y 500.").isVisible(), "0% no vale");
      await modal.getByRole("button", { name: "10%" }).click(); await btn.click(); await p.waitForTimeout(300);
      afirmar(/Listo: subiste 10% a 4\./.test(await texto(caja.locator(".carga-nota"))), "lo dice");
      await caja.getByRole("button", { name: "Deshacer" }).click();
      await abrirP(); await btn.click();
      await abrirP(); await modal.getByRole("button", { name: "Bajar precios" }).click(); await modal.getByRole("button", { name: "20%" }).click();
      await modal.locator("#precios-cat").selectOption("c2"); await modal.locator("#precios-red").selectOption("0.5");
      igual(await texto(btn), "Cambiar 1 precio", "solo la categoría"); await btn.click(); await p.waitForTimeout(300);
      const l = (await guardar(s)).catalogo.productos;
      igual(l.map((x) => [x.precio, x.antes]), [[1.1, 2.2], [4.4, 0], [3.3, 0], [1, 0]], "precio y precio de antes; la malta bajó de 1.10 a 0.88 y se redondeó a 1.00");
      igual(l[1].presentaciones, [["1 kg", "8.80"], ["500 g", "4.40"]], "y el de cada presentación");
      sinErrores(s.errs, "el panel"); await s.ctx.close();
    },
  },
  {
    nombre: "Cargar varios: con IA ofrece la foto; en inglés sale traducido; todas las plantillas con lista la tienen",
    fn: async (base) => {
      const ia = { lista: true, activa: true, plan: "basico", texto: { usados: 0, limite: 50 }, menu: { usados: 0, limite: 4 }, colores: { usados: 0, limite: 5 } };
      const s = await abrir(base, "bodegon", BODEGON, { ia });
      await s.p.locator(".carga").first().getByRole("button", { name: "Cargar varios" }).click();
      const [elegir] = await Promise.all([s.p.waitForEvent("filechooser"), s.modal.getByRole("button", { name: "Usar una foto" }).click()]);
      afirmar(elegir, "abre la foto que lee la IA"); sinErrores(s.errs, "con IA"); await s.ctx.close();

      const en = await contexto({ idioma: "en-US" });
      await supabase(en, (q) => basePanel(q, "bodegon", { contenido: BODEGON }));
      const p = await en.newPage(); await sesionPanel(p);
      await p.goto(base + "/panel/?lang=en", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      const r = await p.evaluate(() => { const P = EU_PLANTILLAS, faltan = []; for (const id in P) for (const c of P[id].secciones.flatMap((x) => x.campos || [])) if (c && c.ruta === "catalogo.productos" && !EU.herramientasLista({ def: c, plantilla: P[id], raiz: () => ({}), items: () => [], opcionesDe: () => [], alCambiar() {} })) faltan.push(id); return { idioma: EU.idioma, faltan }; });
      igual(r, { idioma: "en", faltan: [] }, "en inglés, y ninguna plantilla sin la herramienta");
      const malos = await p.evaluate(async () => {
        const out = [], hay = (t) => { if (/[éóúñ¿¡]|\b(el|la|los|las|tu|de|precio|lista|cambiar|subir|toca|sube|falta|está)\b/i.test(t)) out.push(t); };
        const P = EU_PLANTILLAS.bodegon, def = P.secciones.flatMap((x) => x.campos || []).find((c) => c && c.ruta === "catalogo.productos");
        const datos = { catalogo: { categorias: [{ id: "c1", nombre: "A" }, { id: "c2", nombre: "B" }], productos: [{ id: "1", cat: "c1", nombre: "X", precio: 1, desc: "" }, { id: "2", cat: "c2", nombre: "Y", precio: 2, desc: "" }, { id: "3", cat: "c2", nombre: "Z", precio: 2, presentaciones: [["k", "2"]] }] } };
        const e = EU.herramientasLista({ def, plantilla: P, raiz: () => datos, items: () => datos.catalogo.productos, opcionesDe: () => datos.catalogo.categorias, alCambiar() {}, foto: () => () => {} });
        document.body.append(e);
        const ver = async () => { await new Promise((r) => setTimeout(r, 250)); const d = document.querySelector("dialog.modal[open]"); (d || e).querySelectorAll("*").forEach((n) => { if (n.closest("[data-no-traducir]")) return; n.childNodes.forEach((x) => { if (x.nodeType === 3 && x.data.trim()) hay(x.data.trim()); }); ["aria-label", "placeholder"].forEach((a) => { if (n.getAttribute(a)) hay(n.getAttribute(a)); }); }); return d; };
        const [b1, b2] = e.querySelectorAll("button");
        b1.click(); let d = await ver();
        d.querySelector("textarea").value = "Name\tPrice\nX\t3\nZ\t9\nNew\t\nOther\tBs 5\nOk\t2\nOk\t2\nY\t2"; [...d.querySelectorAll("button")].pop();
        [...d.querySelectorAll(".carga-op:last-of-type button")].pop().click(); d = await ver();
        [...d.querySelectorAll(".modal-pie button")].pop().click(); await ver();
        b2.click(); d = await ver(); [...d.querySelectorAll(".modal-pie button")].pop().click(); await ver();
        return out;
      });
      igual(malos, [], "nada queda en español");
      await en.close();
    },
  },
];
