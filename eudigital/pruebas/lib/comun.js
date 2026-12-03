/* Ayudas compartidas por las pruebas: servidor de archivos, navegador, Supabase simulado y afirmaciones.
   Nada aquí toca la base de datos real: todas las llamadas a Supabase se responden con datos de prueba. */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");

const RAIZ = path.resolve(__dirname, "..", "..");
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon",
  ".woff2": "font/woff2", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml",
};

/* ---------- Servidor de archivos (como Vercel: una carpeta sirve su index.html) ---------- */
function servidor() {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      let ruta = decodeURIComponent(new URL(req.url, "http://x").pathname);
      let archivo = path.normalize(path.join(RAIZ, ruta));
      if (!archivo.startsWith(RAIZ)) { res.writeHead(403); return res.end(); }
      try { if (fs.statSync(archivo).isDirectory()) archivo = path.join(archivo, "index.html"); } catch (_) { /* no existe */ }
      fs.readFile(archivo, (err, datos) => {
        if (err) { res.writeHead(404, { "content-type": "text/plain" }); return res.end("no existe"); }
        res.writeHead(200, { "content-type": TIPOS[path.extname(archivo).toLowerCase()] || "application/octet-stream", "cache-control": "no-store" });
        res.end(datos);
      });
    });
    srv.listen(0, "127.0.0.1", () => ok({ url: "http://127.0.0.1:" + srv.address().port, cerrar: () => new Promise((r) => srv.close(r)) }));
  });
}

/* ---------- Navegador (uno para todas las pruebas) ---------- */
let navegadorCompartido = null;
async function navegador() {
  if (!navegadorCompartido) navegadorCompartido = await require("playwright").chromium.launch();
  return navegadorCompartido;
}
async function cerrarNavegador() { if (navegadorCompartido) await navegadorCompartido.close(); navegadorCompartido = null; }

// Contexto de teléfono (o escritorio) con lo externo apagado: fuentes, WhatsApp y la tasa del BCV simulada
async function contexto(op) {
  op = op || {};
  const { devices } = require("playwright");
  const b = await navegador();
  const base = op.escritorio ? { viewport: { width: 1280, height: 900 } } : devices["Pixel 7"];
  const ctx = await b.newContext(Object.assign({}, base, { locale: op.idioma || "es-VE", timezoneId: "America/Caracas", acceptDownloads: true }, op.extra || {}));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|googletagmanager\.com|facebook\.net|connect\.facebook/, (r) => r.abort());
  await ctx.route(/wa\.me|api\.whatsapp\.com/, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<p>WhatsApp</p>" }));
  if (op.tasa !== false) {
    await ctx.route(/\/api\/tasa/, (r) => (op.tasa === null
      ? r.fulfill({ status: 503, contentType: "application/json", body: "{}" })
      : r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(op.tasa || { valor: 52.3421, fecha: "2026-12-03", fuente: "BCV" }) })));
  }
  return ctx;
}

// Supabase simulado: manejador({ url, metodo, cuerpo, req }) → { body, status } (sin respuesta: [])
async function supabase(ctx, manejador) {
  await ctx.route(/supabase\.co/, async (r) => {
    const req = r.request();
    let cuerpo = null;
    try { cuerpo = JSON.parse(req.postData() || "null"); } catch (_) { cuerpo = req.postData(); }
    let res = null;
    try { res = await manejador({ url: decodeURIComponent(req.url()), metodo: req.method(), cuerpo, req }); } catch (e) { res = { status: 500, body: { message: String(e) } }; }
    res = res || {};
    const body = "body" in res ? res.body : [];
    await r.fulfill({ status: res.status || 200, contentType: "application/json", body: typeof body === "string" ? body : JSON.stringify(body) });
  });
}

// Fallas de JavaScript de la página (las de recursos que no cargan no cuentan)
function errores(pagina) {
  const lista = [];
  pagina.on("pageerror", (e) => lista.push(e.message));
  return lista;
}

async function sesionPanel(pagina) {
  await pagina.addInitScript(() => {
    localStorage.setItem("eu:panel", JSON.stringify({ token: "x", refresco: "y", vence: Date.now() + 3600e3, uid: "u1", correo: "prueba@clientes.eudigital.invalid" }));
    localStorage.setItem("eu:pasos:s1", JSON.stringify({ oculto: true }));
  });
}
async function sesionAdmin(pagina) {
  await pagina.addInitScript(() => sessionStorage.setItem("eu:admin", JSON.stringify({ token: "x", refresco: "y", vence: Date.now() + 3600e3, uid: "a1", correo: "admin@x" })));
}

// Respuestas de base para que el panel abra la página «s1» con la plantilla indicada
function basePanel({ url, metodo }, plantilla, extra) {
  const ahora = new Date().toISOString();
  if (url.includes("/rpc/eu_resumen_pedidos")) return { body: { hoy: { n: 0, total: 0 }, semana: { n: 0, total: 0 }, mes: { n: 0, total: 0 }, mesPasado: { n: 0, total: 0 }, historico: 0, dias: [], top: [], tipos: {}, ultimos: [], visitas: {} } };
  if (url.includes("/rpc/eu_reporte")) return { body: { total: 0, pedidos: 0, bs: 0, con_tasa: 0, cancelados: 0, pendientes: 0, entregados: 0, serie: [], pagos: [], tipos: [], top: [], visitas: 0, visitas_dias: {}, anterior: { total: 0, pedidos: 0 }, hay_pedidos: false } };
  if (url.includes("/rpc/")) return { body: [] };
  if (url.includes("/functions/v1/")) return { body: {} };
  if (url.includes("eu_sitios") && metodo === "PATCH") return { body: [{ id: "s1" }] };
  if (url.includes("eu_sitios") && url.includes("select=contenido")) return { body: [{ contenido: (extra && extra.contenido) || {} }] };
  if (url.includes("eu_sitios")) return { body: [{ id: "s1", slug: "prueba", nombre: "Negocio de Prueba", plantilla, estado: "activo", actualizado: ahora, dominio: null, principal: null, creado: ahora }] };
  if (url.includes("eu_cuentas")) return { body: [{ sitio_id: "s1", estado: "activa", plan: (extra && extra.plan) || "basico", vence: "2027-12-15", prueba_hasta: null }] };
  return { body: [] };
}

/* ---------- Afirmaciones ---------- */
function afirmar(condicion, mensaje) { if (!condicion) throw new Error(mensaje || "falló la afirmación"); }
function igual(real, esperado, mensaje) {
  const a = JSON.stringify(real), b = JSON.stringify(esperado);
  if (a !== b) throw new Error((mensaje || "no es igual") + ": se esperaba " + b + " y llegó " + a);
}
function sinErrores(lista, donde) { if (lista.length) throw new Error("fallas de JavaScript en " + (donde || "la página") + ": " + lista.join(" | ")); }
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = { RAIZ, servidor, navegador, cerrarNavegador, contexto, supabase, errores, sesionPanel, sesionAdmin, basePanel, afirmar, igual, sinErrores, esperar };
