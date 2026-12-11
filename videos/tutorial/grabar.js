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
  const dir = path.join(__dirname, "crudo", nombre); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const ctx = await navegador.newContext({ viewport: { width: 432, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: "es-VE", timezoneId: "America/Caracas"});
  const tipos = { ".html": "text/html; charset=utf-8", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".webmanifest": "application/manifest+json", ".woff2": "font/woff2", ".ico": "image/x-icon" };
  await ctx.route(/^https:\/\/www\.tiendo\.store\//, (r) => {
    let ruta = decodeURIComponent(new URL(r.request().url()).pathname); let f = path.join(REPO, ruta);
    try { if (fs.statSync(f).isDirectory()) f = path.join(f, "index.html"); } catch (_) {}
    if (!f.startsWith(REPO) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: "no" });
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
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 864, maxHeight: 1560, everyNthFrame: 1 });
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
  require("child_process").execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", path.join(dir, "lista.txt"), "-vf", "fps=30,scale=864:1560:force_original_aspect_ratio=decrease,pad=864:1560:(ow-iw)/2:0:white,format=yuv420p", "-c:v", "libx264", "-crf", "16", archivo]);
  return { nombre, archivo, desde: 0, dura: fn2 - ini, cuadros: sel.length, letreros: marcas.letreros };
}

const panelSupa = (extra) => (q) => {
  if (extra) { const r = extra(q); if (r) return r; }
  if (q.url.includes("eu_sitios") && q.metodo === "PATCH") return { body: [{ id: "s1" }] };
  if (q.url.includes("eu_sitios") && q.url.includes("select=contenido")) return { body: [{ contenido: CONTENIDO }] };
  if (q.url.includes("eu_sitios")) return { body: [SITIO] };
  return basePanel(q, "arepera", { contenido: CONTENIDO });
};

const ESCENAS = [
  ["portada", {}, async (a) => {
    await a.p.goto(a.url + "/", { waitUntil: "networkidle" }); await a.espera(1200);
    a.empezar(); a.letrero("Entra a tiendo.store", "Desde tu teléfono o tu computadora");
    await a.espera(2600);
    await a.bajar("#plantillas", 1800); a.letrero("Hay una plantilla para cada negocio", "Comida, tiendas, salones, consultorios y más");
    await a.espera(3000);
    await a.bajar("#planes", 1800); a.letrero("Pruébala 15 días gratis", "Sin tarjeta");
    await a.espera(2800);
  }],
  ["registro", {}, async (a) => {
    await a.p.goto(a.url + "/registro/", { waitUntil: "networkidle" }); await a.espera(1000);
    a.empezar(); a.letrero("1. Crea tu página", "Toca «Probar gratis» y elige tu plantilla");
    await a.espera(1500);
    await a.tocar('label:has(input[name="plantilla"][value="arepera"])', 900);
    await a.bajar("#nombre", 1000);
    a.letrero("Escribe el nombre de tu negocio", "y el WhatsApp donde te llegan los pedidos");
    await a.escribir("#nombre", "Arepera Doña Rosa");
    await a.escribir("#whatsapp", "0414 123 4567");
    await a.escribir("#clave", "rosa2026");
    await a.bajar('button[type="submit"]', 900);
    a.letrero("Toca «Crear mi página gratis»", "Y tu página queda en línea al momento");
    await a.p.locator('button[type="submit"]').hover().catch(() => {});
    await a.espera(2600);
  }],
  ["panel", { sesion: true, supa: panelSupa() }, async (a) => {
    await a.p.goto(a.url + "/panel/", { waitUntil: "networkidle" }); await a.espera(1500);
    a.empezar(); a.letrero("2. Entra a tu panel", "Ahí cambias todo, sin saber de computación");
    await a.espera(2600);
    await a.tocar(a.nav("Precios"), 900);
    a.letrero("Pon tus precios", "En dólares: los bolívares salen solos con la tasa del BCV");
    const precio = a.p.locator(".pnl-editor input").nth(1);
    await precio.click(); await precio.press("Control+A"); await precio.pressSequentially("4.00", { delay: 120 }); await a.espera(1200);
    await a.tocar(a.nav("Rellenos"), 900);
    a.letrero("Cambia tus productos", "Nombre, foto y precio de cada uno");
    await a.espera(1200); await a.bajar(420, 1500); await a.espera(1600);
  }],
  ["apariencia", { sesion: true, supa: panelSupa() }, async (a) => {
    await a.p.goto(a.url + "/panel/", { waitUntil: "networkidle" }); await a.espera(1200);
    await a.nav("Apariencia").scrollIntoViewIfNeeded(); await a.nav("Apariencia").click(); await a.espera(1200);
    a.empezar(); a.letrero("3. Elige tus colores", "Abajo ves tu página mientras la cambias");
    await a.espera(1400);
    for (const t of ["Budare", "Tricolor", "Llanero", "Caribe"]) await a.tocar(a.p.locator("button.tema", { hasText: t }), 1500);
    a.letrero("Toca «Guardar»", "Y los cambios salen en tu página al momento");
    await a.tocar(a.p.getByRole("button", { name: "Guardar" }), 2200);
  }],
  ["compartir", { sesion: true, supa: panelSupa() }, async (a) => {
    await a.p.goto(a.url + "/panel/", { waitUntil: "networkidle" }); await a.espera(1200);
    a.empezar(); await a.tocar(a.nav("Compartir"), 1000);
    a.letrero("4. Comparte tu enlace", "En tu Instagram, tus estados y grupos de WhatsApp");
    await a.espera(2000); await a.bajar(380, 1400); await a.espera(2400);
  }],
  ["cliente", { supa: (q) => {
      if (q.url.includes("eu_sitios")) return { body: [Object.assign({}, SITIO, { contenido: CONTENIDO, con_marca: true, eu_stock: [] })] };
      if (q.url.includes("eu_registrar_pedido")) return { body: 1042 };
      return { body: [] };
    } }, async (a) => {
    await a.p.goto(a.url + "/t/arepera/?n=arepera-rosa", { waitUntil: "networkidle" }); await a.espera(1800);
    a.empezar(); a.letrero("5. Tus clientes piden solos", "Arman su pedido desde el teléfono");
    await a.espera(1200);
    await a.tocar("#tab-quesos", 700);
    await a.tocar(a.p.locator(".ing").nth(1), 900);
    await a.tocar("#add", 1300);
    await a.tocar("#tab-__bebidas", 800);
    await a.tocar(".drink .add", 900);
    await a.tocar("#openOrder", 1200);
    a.letrero("Escriben su nombre y cómo pagan", "Ven el total en dólares y en bolívares");
    await a.escribir("#cliente", "Carlos");
    const pm = a.p.locator("#pago label.eu-pago-op").filter({ hasText: "Pago Móvil" }).first();
    await a.tocar(pm, 200); await pm.locator("input").check({ force: true }); await a.espera(800);
    await a.bajar("#sendWa", 1200); await a.espera(900);
    a.letrero("Y el pedido te llega a tu WhatsApp", "Listo, con todo lo que pidieron");
    a.p.context().on("page", (x) => x.close().catch(() => {}));
    await a.tocar("#sendWa", 900);
    await a.p.goto(await a.p.getAttribute("#sendWa", "href")); await a.espera(2600);
    await a.espera(1500);
  }],
  ["ventas", { sesion: true, supa: null }, async (a) => {
    await a.p.goto(a.url + "/panel/", { waitUntil: "networkidle" }); await a.espera(1200);
    a.empezar(); await a.tocar(a.nav("Ventas"), 1200);
    a.letrero("6. Mira cuánto vendiste", "Por día, por semana y por mes");
    await a.espera(1600);
    await a.tocar(a.p.getByRole("button", { name: "Semana", exact: true }), 1600);
    await a.tocar(a.p.getByRole("button", { name: "Mes", exact: true }), 1200);
    await a.tocar(a.p.getByRole("button", { name: "Anterior" }), 1600);
    await a.bajar(600, 1600); a.letrero("Y lo que más se vende", "Para saber qué comprar y qué promocionar");
    await a.espera(2400);
  }],
];

(async () => {
  srv = await servidor(); navegador = await chromium.launch({ args: ["--disable-features=site-per-process,IsolateOrigins", "--disable-site-isolation-trials"] });
  const { pedidos, reporte } = datosDeVentas();
  ESCENAS.find((e) => e[0] === "ventas")[1].supa = panelSupa((q) => {
    if (q.url.includes("/rpc/eu_reporte")) return { body: reporte(q.cuerpo) };
    if (q.url.includes("eu_pedidos")) { const g = /creado=gte\.([^&]+)&creado=lt\.([^&]+)/.exec(q.url); if (g) return { body: pedidos.filter((x) => Date.parse(x.creado) >= Date.parse(g[1]) && Date.parse(x.creado) < Date.parse(g[2])).sort((a, b) => b.creado.localeCompare(a.creado)) }; }
    return null;
  });
  const f = path.join(__dirname, "escenas.json");
  const salida = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  for (const [n, op, fn] of ESCENAS) { const r = await escena(n, op, fn); if (r) { salida[n] = r; console.log(n, r.dura.toFixed(1) + " s", r.letreros.length, "letreros"); } }
  fs.writeFileSync(f, JSON.stringify(salida, null, 1));
  await navegador.close(); await srv.cerrar();
})();
