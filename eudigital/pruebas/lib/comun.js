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
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".mp4": "video/mp4",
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
        const tipo = TIPOS[path.extname(archivo).toLowerCase()] || "application/octet-stream";
        // Pedazos (Range), como Vercel: sin esto el navegador no puede adelantar un video
        const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
        if (r && (r[1] || r[2])) {
          const ini = r[1] ? Number(r[1]) : Math.max(0, datos.length - Number(r[2])), fin = r[1] && r[2] ? Math.min(Number(r[2]), datos.length - 1) : datos.length - 1;
          if (ini > fin || ini >= datos.length) { res.writeHead(416, { "content-range": "bytes */" + datos.length }); return res.end(); }
          res.writeHead(206, { "content-type": tipo, "cache-control": "no-store", "accept-ranges": "bytes", "content-range": "bytes " + ini + "-" + fin + "/" + datos.length, "content-length": fin - ini + 1 });
          return res.end(datos.subarray(ini, fin + 1));
        }
        res.writeHead(200, { "content-type": tipo, "cache-control": "no-store", "accept-ranges": "bytes" });
        res.end(datos);
      });
    });
    srv.listen(0, "127.0.0.1", () => ok({ url: "http://127.0.0.1:" + srv.address().port, cerrar: () => new Promise((r) => srv.close(r)) }));
  });
}

/* ---------- Navegador (uno para todas las pruebas) ----------
   En Linux usa la misma letra de sistema que GitHub (DejaVu Sans, ver letras-como-github.conf): así lo que
   se sale de la pantalla con esa letra ancha falla aquí también, antes de subir el cambio. */
let navegadorCompartido = null;
async function navegador() {
  if (!navegadorCompartido) {
    const env = Object.assign({}, process.env);
    if (process.platform === "linux" && !env.FONTCONFIG_FILE) env.FONTCONFIG_FILE = path.join(__dirname, "letras-como-github.conf");
    navegadorCompartido = await require("playwright").chromium.launch({ env });
  }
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
  await ctx.addInitScript(() => { window.__euFallasLocal = true; }); // las pruebas sí revisan lo que se anota (con el Supabase simulado)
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

/* ---------- Teléfono angosto: nada se sale de lado ni queda cortado por el borde ----------
   Que la página no se mueva de lado no basta: lo fijo (la barra de «Reservar» abajo, por ejemplo) se corta en
   el borde sin mover la página. Por eso también se mira cada elemento con texto o que se toca. No cuenta lo
   que está dentro de algo que se desliza o recorta (un carrusel) ni lo escondido. Y lo que tiene su propio
   scroll, como el cuerpo de la hoja del pedido, tampoco debe correrse de lado (salvo las filas que se deslizan
   a propósito y las tablas). Para ver lo que aparece al bajar (las animaciones de entrada), abrir el contexto
   con extra: { reducedMotion: "reduce" }. */
async function bordes(p) {
  return p.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const cruza = (b, izq, der) => b.width > 0 && b.height > 0 && ((b.right > der + 1 && b.left < der - 1) || (b.left < izq - 1 && b.right > izq + 1));
    const conTexto = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || /^(A|BUTTON|INPUT|SELECT|TEXTAREA|LABEL|IMG)$/.test(el.tagName);
    const escondido = (el) => { for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const o = getComputedStyle(a); if (o.visibility === "hidden" || o.opacity === "0" || o.display === "none") return true; } return false; };
    const nombre = (el) => { const r = el.getBoundingClientRect(); return "«" + (el.textContent || el.value || "").trim().replace(/\s+/g, " ").slice(0, 40) + "» (" + el.tagName.toLowerCase() + (typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/)[0] : "") + ", de " + Math.round(r.left) + " a " + Math.round(r.right) + " px)"; };
    const cortados = [], deLado = [];
    for (const el of document.querySelectorAll("body *")) {
      if (!cruza(el.getBoundingClientRect(), 0, W) || !conTexto(el)) continue;
      let tapado = false;
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(a).overflowX)) { tapado = true; break; }
      if (tapado || escondido(el) || [...el.children].some((h) => cruza(h.getBoundingClientRect(), 0, W))) continue;
      cortados.push(nombre(el));
    }
    for (const c of document.querySelectorAll("body *")) {
      const o = getComputedStyle(c);
      if (!/(auto|scroll)/.test(o.overflowX) || c.scrollWidth <= c.clientWidth + 1 || escondido(c)) continue;
      const fila = (/flex/.test(o.display) && /row/.test(o.flexDirection) && o.flexWrap === "nowrap") || (/grid/.test(o.display) && /column/.test(o.gridAutoFlow)) || o.whiteSpace === "nowrap";
      if (fila || c.querySelector(":scope > table, :scope > pre")) continue;
      const rc = c.getBoundingClientRect(), izq = rc.left + c.clientLeft, der = izq + c.clientWidth;
      const culpa = [...c.querySelectorAll("*")].filter((el) => cruza(el.getBoundingClientRect(), izq, der) && conTexto(el) && !escondido(el) && ![...el.children].some((h) => cruza(h.getBoundingClientRect(), izq, der)));
      deLado.push((c.id ? "#" + c.id : "." + String(c.className).trim().split(/\s+/)[0]) + " se corre " + (c.scrollWidth - c.clientWidth) + " px por " + (culpa.length ? culpa.slice(0, 2).map(nombre).join(" y ") : "algo sin texto"));
    }
    return { ancho: document.documentElement.scrollWidth, pantalla: W, cortados: [...new Set(cortados)].slice(0, 4), deLado: deLado.slice(0, 3) };
  });
}
async function sinCortes(p, donde) {
  const b = await bordes(p);
  afirmar(b.ancho <= b.pantalla + 1, donde + " se sale de lado: mide " + b.ancho + " px");
  afirmar(!b.cortados.length, donde + " queda cortado por el borde: " + b.cortados.join(" | "));
  afirmar(!b.deLado.length, donde + " tiene algo que se mueve de lado: " + b.deLado.join(" | "));
}

// El menú del panel va en 4 grupos (Mi día, Productos, Mi página, Mi cuenta) y cada grupo muestra solo sus
// partes: busca la sección (por texto o expresión) pasando por los grupos y la abre.
async function seccion(p, que) {
  const boton = () => p.locator(".pnl-nav-in button").filter({ hasText: que }).first();
  if (!(await boton().count())) {
    for (const g of await p.locator(".pnl-grupos button").all()) {
      await g.click(); await p.waitForTimeout(120);
      if (await boton().count()) break;
    }
  }
  await boton().click();
}

module.exports = { RAIZ, servidor, navegador, cerrarNavegador, contexto, supabase, errores, sesionPanel, sesionAdmin, seccion, basePanel, afirmar, igual, sinErrores, esperar, bordes, sinCortes };
