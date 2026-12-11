/* Graba las escenas del video tutorial con la app real servida en local y Supabase simulado.
   Cada escena: un video .webm y sus marcas (inicio, fin, letreros) en escenas.json */
const fs = require("fs"), path = require("path");
const REPO = "/home/user/eu-digital-solution";
const { servidor, basePanel } = require(REPO + "/pruebas/lib/comun.js");
const { chromium } = require("playwright");
const AHORA = new Date("2026-12-03T17:30:00-04:00");
const SOLO = process.env.SOLO ? process.env.SOLO.split(",") : null;

// Ventas de ejemplo: la misma función de la prueba del panel
const src = fs.readFileSync(REPO + "/pruebas/panel.test.js", "utf8");
const fnSrc = src.slice(src.indexOf("function datosDeVentas()"), src.indexOf("module.exports"));
const datosDeVentas = new Function("AHORA", fnSrc + "; return datosDeVentas;")(AHORA.getTime());

const CONTENIDO = { negocio: { nombre: "Arepera Doña Rosa", whatsapp: "584141234567" } };
const SITIO = { id: "s1", slug: "arepera-rosa", nombre: "Arepera Doña Rosa", plantilla: "arepera", estado: "activo", actualizado: AHORA.toISOString(), dominio: null, principal: null, creado: AHORA.toISOString() };

const TOQUE = () => {
  try { localStorage.setItem("eu:app:luego", "1"); localStorage.setItem("eu:mayor:demo-licoreria", "si"); } catch (_) {}
  const abrir = window.open; window.open = function (u) { if (/wa\.me|whatsapp/.test(String(u))) { setTimeout(() => { location.href = u; }, 400); return { closed: false, focus() {}, location: {} }; } return abrir.apply(this, arguments); };
  addEventListener("pointerdown", (e) => {
    const d = document.createElement("div");
    d.style.cssText = `position:fixed;left:${e.clientX - 22}px;top:${e.clientY - 22}px;width:44px;height:44px;border-radius:50%;background:rgba(255,122,89,.45);border:3px solid rgba(255,122,89,.95);z-index:2147483647;pointer-events:none;transition:transform .5s ease-out,opacity .5s ease-out;transform:scale(.6)`;
    document.documentElement.appendChild(d);
    requestAnimationFrame(() => { d.style.transform = "scale(1.4)"; d.style.opacity = "0"; });
    setTimeout(() => d.remove(), 650);
  }, true);
  // Sin barras de desplazamiento en el video
  document.addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = "::-webkit-scrollbar{display:none}"; document.head.appendChild(s); });
};

const WA = (url) => {
  const t = new URL(url).searchParams.get("text") || "";
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])).replace(/\*([^*]+)\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
  return `<!doctype html><meta name=viewport content="width=device-width"><style>body{margin:0;font-family:system-ui,sans-serif;background:#efeae2;min-height:100vh}
  .cab{background:#075e54;color:#fff;padding:14px 16px;font-weight:700;font-size:17px;display:flex;gap:12px;align-items:center}.av{width:38px;height:38px;border-radius:50%;background:#FF7A59;display:grid;place-items:center;font-weight:800}
  .burbuja{margin:16px 12px 0 auto;max-width:82%;background:#d9fdd3;border-radius:10px 0 10px 10px;padding:10px 12px;font-size:14.5px;line-height:1.45;color:#111b21;box-shadow:0 1px 1px rgba(0,0,0,.12)}
  .pie{position:fixed;left:0;right:0;bottom:0;padding:10px;background:#f0f2f5;display:flex;gap:10px}.pie span{flex:1;background:#fff;border-radius:22px;padding:10px 14px;color:#8696a0}.pie b{width:42px;height:42px;border-radius:50%;background:#00a884;color:#fff;display:grid;place-items:center}</style>
  <div class=cab><div class=av>R</div>Arepera Doña Rosa</div><div class=burbuja>${esc(t)}</div><div class=pie><span>Mensaje</span><b>➤</b></div>`;
};

let srv, navegador;
async function escena(nombre, op, fn) {
  if (SOLO && !SOLO.includes(nombre)) return null;
  const dir = path.join(__dirname, "crudo2", nombre); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const completa = !!op.completa, VW = completa ? 540 : 432, VH = completa ? 960 : 780;
  const ctx = await navegador.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-VE", timezoneId: "America/Caracas"});
  const tipos = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".ico": "image/x-icon" };
  await ctx.route(/^https:\/\/www\.tiendo\.store\//, (r) => {
    let ruta = decodeURIComponent(new URL(r.request().url()).pathname);
    if (ruta.startsWith("/__video/")) { const g = path.join(__dirname, ruta.slice(9)); return fs.existsSync(g) ? r.fulfill({ status: 200, contentType: tipos[path.extname(g)] || "application/octet-stream", body: fs.readFileSync(g) }) : r.fulfill({ status: 404, body: "no" }); }
    let f = path.join(REPO, ruta);
    try { if (fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); } catch (_) {}
    if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: "no" });
    r.fulfill({ status: 200, contentType: tipos[path.extname(f)] || "application/octet-stream", body: fs.readFileSync(f) });
  });
  await ctx.addInitScript(TOQUE);
  await ctx.route(/\/api\/tasa/, (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ valor: 52.3421, fecha: "2026-12-03", fuente: "BCV" }) }));
  await ctx.route(/wa\.me|api\.whatsapp\.com/, (r) => r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: WA(r.request().url()) }));
  await ctx.route(/googletagmanager|facebook\.net|connect\.facebook/, (r) => r.abort());
  await ctx.route(/supabase\.co/, async (r) => {
    const req = r.request(); let cuerpo = null; try { cuerpo = JSON.parse(req.postData() || "null"); } catch (_) {}
    const res = (op.supa && op.supa({ url: decodeURIComponent(req.url()), metodo: req.method(), cuerpo })) || { body: [] };
    await r.fulfill({ status: res.status || 200, contentType: "application/json", body: JSON.stringify("body" in res ? res.body : []) });
  });
  if (op.sesion) await ctx.addInitScript(() => {
    localStorage.setItem("eu:panel", JSON.stringify({ token: "x", refresco: "y", vence: Date.now() + 3600e3, uid: "u1", correo: "rosa@clientes.eudigital.invalid" }));
    localStorage.setItem("eu:pasos:s1", JSON.stringify({ oculto: true }));
  });
  const p = await ctx.newPage(); const t0 = Date.now();
  const cdp = await ctx.newCDPSession(p); const cuadros = [];
  cdp.on("Page.screencastFrame", (f) => { cuadros.push({ t: f.metadata.timestamp, data: f.data }); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: VW * 2, maxHeight: VH * 2, everyNthFrame: 1 });
  await p.clock.setFixedTime(AHORA);
  const marcas = { letreros: [] }; let inicio = null;
  const api = {
    p, url: "https://www.tiendo.store",
    empezar() { inicio = Date.now(); },
    letrero(texto, sub) { marcas.letreros.push({ t: (Date.now() - inicio) / 1000, texto, sub: sub || "" }); },
    espera: (ms) => p.waitForTimeout(ms),
    async bajar(y, ms) { // desplazamiento suave hasta y (número o selector)
      await p.evaluate(async ({ y, ms }) => {
        const sc = document.scrollingElement; const desde = sc.scrollTop;
        const hasta = typeof y === "number" ? y : (document.querySelector(y).getBoundingClientRect().top + desde - 90);
        const t0 = performance.now();
        await new Promise((ok) => { const paso = (t) => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; sc.scrollTop = desde + (hasta - desde) * e; k < 1 ? requestAnimationFrame(paso) : ok(); }; requestAnimationFrame(paso); });
      }, { y, ms: ms || 1200 });
    },
    async tocar(sel, pausa) { const l = typeof sel === "string" ? p.locator(sel).first() : sel; await l.scrollIntoViewIfNeeded(); await p.waitForTimeout(250); await l.click(); await p.waitForTimeout(pausa ?? 700); },
    async escribir(sel, texto) { const l = p.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.click(); await l.fill(""); await l.pressSequentially(texto, { delay: 55 }); await p.waitForTimeout(350); },
    nav: (texto) => p.locator(".pnl-nav-in button").filter({ hasText: new RegExp("^" + texto + "$") }).first(),
  };
  try { await fn(api); } catch (e) { console.error("ESCENA", nombre, "FALLÓ:", e.message); await p.screenshot({ path: path.join(dir, "falla.png") }); }
  const fin = Date.now();
  await p.screenshot({ path: path.join(dir, "final.png") });
  await p.waitForTimeout(300); await cdp.send("Page.stopScreencast").catch(() => {}); await ctx.close();
  // Cuadros entre el inicio y el fin → lista para ffmpeg con la duración de cada uno
  const ini = inicio / 1000, fn2 = fin / 1000;
  let sel = cuadros.filter((c) => c.t >= ini && c.t <= fn2);
  const antes = cuadros.filter((c) => c.t < ini).pop(); if (antes) sel.unshift(Object.assign({}, antes, { t: ini }));
  let lista = "ffconcat version 1.0\n";
  sel.forEach((c, i) => { const n = "c" + String(i).padStart(5, "0") + ".jpg"; fs.writeFileSync(path.join(dir, n), Buffer.from(c.data, "base64"));
    const d = ((sel[i + 1] ? sel[i + 1].t : fn2) - c.t); lista += "file " + n + "\nduration " + Math.max(d, 0.001).toFixed(4) + "\n"; });
  if (sel.length) lista += "file " + "c" + String(sel.length - 1).padStart(5, "0") + ".jpg\n";
  fs.writeFileSync(path.join(dir, "lista.txt"), lista);
  const archivo = path.join(dir, "escena.mp4");
  require("child_process").execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(dir, "lista.txt"), "-vf", `fps=30,scale=${VW * 2}:${VH * 2}:force_original_aspect_ratio=decrease,pad=${VW * 2}:${VH * 2}:(ow-iw)/2:0:white,format=yuv420p`, "-c:v", "libx264", "-crf", "16", archivo]);
  return { nombre, completa, archivo, desde: 0, dura: fn2 - ini, cuadros: sel.length, letreros: marcas.letreros };
}

const panelSupa = (extra) => (q) => {
  if (extra) { const r = extra(q); if (r) return r; }
  if (q.url.includes("eu_sitios") && q.metodo === "PATCH") return { body: [{ id: "s1" }] };
  if (q.url.includes("eu_sitios") && q.url.includes("select=contenido")) return { body: [{ contenido: CONTENIDO }] };
  if (q.url.includes("eu_sitios")) return { body: [SITIO] };
  return basePanel(q, "arepera", { contenido: CONTENIDO });
};


module.exports = { escena, panelSupa, CONTENIDO, SITIO, AHORA, datosDeVentas, set: (a, b) => { srv = a; navegador = b; } };
