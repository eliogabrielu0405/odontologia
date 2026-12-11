/* Video de presentación: graba todas las escenas en crudo2/ y escribe escenas2.json */
const fs = require("fs"), path = require("path");
const N = require("./nucleo.js");
const { servidor } = require("/home/user/eu-digital-solution/pruebas/lib/comun.js");
const { chromium } = require("playwright");
const { escena, panelSupa, CONTENIDO, SITIO } = N;
const PAG = "/__video/paginas/";

const PLANTILLAS = [
  ["arepera", "Arepera", "Comida", "Arepera Doña Rosa"], ["pizzeria", "Pizzería", "Comida", "Pizzería La Nonna"], ["burgers", "Burgers y perros", "Comida", "Burger El Gocho"],
  ["sushi", "Sushi", "Comida", "Sushi Caracas"], ["delicias", "Delicias", "Comida", "Delicias de Mamá"], ["restaurante", "Restaurante", "Comida", "Restaurante El Ávila"],
  ["panaderia", "Panadería", "Comida", "Panadería La Espiga"], ["bodegon", "Bodegón", "Tiendas", "Bodegón La Esquina"], ["farmacia", "Farmacia", "Tiendas", "Farmacia San Rafael"],
  ["licoreria", "Licorería", "Tiendas", "Licorería El Brindis"], ["boutique", "Boutique", "Tiendas", "Boutique Valentina"], ["repuestos", "Repuestos y lubricantes", "Tiendas", "Repuestos La Pista"],
  ["lavadoras", "Alquiler de lavadoras", "Tiendas", "Lavadoras Express"], ["barberia", "Barbería", "Con citas", "Barbería El Corte"], ["salon", "Salón de belleza", "Con citas", "Salón Glamour"],
  ["unas", "Uñas", "Con citas", "Uñas Bellas"], ["maquillaje", "Maquillaje", "Con citas", "Makeup by Andrea"], ["consultorio", "Consultorio", "Con citas", "Consultorio Sonrisa"],
];

let ventasSupa;
const ESCENAS = [];
for (const [id, nombre, grupo, negocio] of PLANTILLAS) {
  ESCENAS.push(["tpl-" + id, { supa: (q) => {
      if (q.url.includes("eu_sitios")) return { body: [{ id: "s-" + id, slug: "demo-" + id, nombre: negocio, plantilla: id, estado: "activo", actualizado: N.AHORA.toISOString(), contenido: { negocio: { nombre: negocio, whatsapp: "584141234567" } }, con_marca: true, eu_stock: [] }] };
      return { body: [] };
    } }, async (a) => {
    await a.p.goto(a.url + "/t/" + id + "/?n=demo-" + id, { waitUntil: "networkidle" }); await a.espera(2200);
    await a.p.screenshot({ path: path.join(__dirname, "paginas", "tpl-" + id + ".jpg"), type: "jpeg", quality: 82 });
    a.empezar(); a.letrero(nombre, grupo);
    await a.espera(900); await a.bajar(520, 2000); await a.espera(600);
  }]);
}
ESCENAS.push(
  ["intro", { completa: true }, async (a) => {
    await a.p.goto(a.url + PAG + "intro.html", { waitUntil: "networkidle" }); await a.p.evaluate(() => document.fonts.ready); await a.espera(1200);
    a.empezar(); await a.p.evaluate(() => document.documentElement.classList.add("go"));
    await a.espera(21000);
  }],
  ["inicio", { sesion: true, supa: (q) => ventasSupa(q) }, async (a) => {
    await a.p.goto(a.url + PAG + "inicio.html", { waitUntil: "networkidle" }); await a.p.evaluate(() => document.fonts.ready); await a.espera(800);
    a.empezar(); a.letrero("Tu app, en tu teléfono", "Se instala como cualquier app");
    await a.espera(1800);
    await a.tocar("#tiendo", 0); await a.p.waitForURL(/panel/); await a.p.waitForLoadState("networkidle"); await a.espera(1600);
    a.letrero("Abres y ves tu día", "Lo que vendiste, la tasa del BCV y tus pedidos");
    await a.espera(2200); await a.bajar(420, 2200); await a.espera(1800); await a.bajar(900, 2200); await a.espera(2200);
  }],
  ["registro", {}, async (a) => {
    await a.p.goto(a.url + "/registro/", { waitUntil: "networkidle" }); await a.espera(1000);
    a.empezar(); a.letrero("Crea tu página", "Elige tu plantilla");
    await a.espera(1200);
    await a.tocar('label:has(input[name="plantilla"][value="arepera"])', 800);
    await a.bajar("#nombre", 1000);
    a.letrero("Escribe tu negocio y tu WhatsApp", "En minutos ya estás en línea");
    await a.escribir("#nombre", "Arepera Doña Rosa");
    await a.escribir("#whatsapp", "0414 123 4567");
    await a.escribir("#clave", "rosa2026");
    await a.bajar('button[type="submit"]', 900);
    a.letrero("15 días gratis", "Sin tarjeta");
    await a.espera(2400);
  }],
  ["panel", { sesion: true, supa: (q) => ventasSupa(q) }, async (a) => {
    await a.p.goto(a.url + "/panel/", { waitUntil: "networkidle" }); await a.espera(1300);
    a.empezar(); await a.tocar(a.nav("Precios"), 900);
    a.letrero("Cambia todo tú mismo", "Tus precios en dólares: los bolívares salen solos");
    const precio = a.p.locator(".pnl-editor input").nth(1);
    await precio.click(); await precio.press("Control+A"); await precio.pressSequentially("4.00", { delay: 120 }); await a.espera(1000);
    await a.tocar(a.nav("Rellenos"), 900);
    a.letrero("Tus productos y tus fotos", "Nombre, foto y precio de cada uno");
    await a.espera(800); await a.bajar(420, 1500); await a.espera(1300);
  }],
  ["apariencia", { sesion: true, supa: (q) => ventasSupa(q) }, async (a) => {
    await a.p.goto(a.url + "/panel/", { waitUntil: "networkidle" }); await a.espera(1200);
    await a.nav("Apariencia").scrollIntoViewIfNeeded(); await a.nav("Apariencia").click(); await a.espera(1000);
    a.empezar(); a.letrero("La apariencia, a tu gusto", "Un montón de temas de colores");
    await a.espera(900);
    for (const t of ["Budare", "Llanero", "Tricolor"]) await a.tocar(a.p.locator("button.tema", { hasText: t }), 1300);
    const campo = (t) => a.p.locator(".pnl-editor .campo", { hasText: t }).last();
    a.letrero("O los colores de tu marca", "Escribe el color y listo");
    const cp = campo("Color principal"); await cp.scrollIntoViewIfNeeded();
    const bt = cp.locator("button", { hasText: "Elegir color" }); if (await bt.count()) await a.tocar(bt, 400);
    await a.escribir('.pnl-editor input[aria-label="Color principal en código"]', "#C8202F"); await a.espera(700);
    a.letrero("Cambia la letra de los títulos", "Y ponla clara u oscura");
    const sel = async (t, v) => { const s = campo(t).locator("select"); await s.scrollIntoViewIfNeeded(); await a.espera(250); await s.tap().catch(() => {}); await a.espera(350); await s.selectOption(v); await a.p.keyboard.press("Escape").catch(() => {}); await a.espera(900); };
    await sel("Letra de los títulos", "pacifico");
    await a.tocar(campo("Claro u oscuro").locator("button", { hasText: "Siempre claro" }), 900);
    a.letrero("Una cinta con tu promoción", "Y animaciones que llaman la atención");
    await a.escribir('.pnl-editor .campo:has(label:text-is("Texto")) input', "¡Martes de 2x1 en tequeños!");
    await sel("Movimiento", "desliza");
    a.letrero("Una mascota que baila", "Cuando tu cliente agrega algo al pedido");
    await a.tocar(a.p.locator(".mascota-op", { hasText: "Tequeño" }), 900);
    await sel("Baile", "salsa");
    a.letrero("¿Llegó diciembre?", "Le pones nieve y un saludo navideño");
    await sel("Decoración de temporada", "navidad");
    a.letrero("Y lo ves en vivo", "Mientras lo cambias");
    await a.tocar(a.p.getByRole("button", { name: "Vista previa" }), 2600);
    await a.espera(1500);
    const fr = a.p.frameLocator(".pnl-vista iframe").first();
    await a.p.evaluate(() => { const f = document.querySelector(".pnl-vista iframe"); if (f && f.contentWindow) f.contentWindow.scrollTo({ top: 520, behavior: "smooth" }); }).catch(() => {});
    await a.espera(3200);
  }],
  ["compartir", { sesion: true, supa: (q) => ventasSupa(q) }, async (a) => {
    await a.p.goto(a.url + "/panel/", { waitUntil: "networkidle" }); await a.espera(1200);
    a.empezar(); await a.tocar(a.nav("Compartir"), 1000);
    a.letrero("Comparte tu enlace", "Instagram, estados y grupos de WhatsApp");
    await a.espera(1800); await a.bajar(380, 1400); await a.espera(1200);
    a.letrero("Y tu código QR", "Para el mostrador, tus mesas y volantes");
    await a.bajar(1100, 1800); await a.espera(2200);
  }],
  ["cliente", { supa: (q) => {
      if (q.url.includes("eu_sitios")) return { body: [Object.assign({}, SITIO, { contenido: CONTENIDO, con_marca: true, eu_stock: [] })] };
      if (q.url.includes("eu_registrar_pedido")) return { body: 1042 };
      return { body: [] };
    } }, async (a) => {
    await a.p.goto(a.url + "/t/arepera/?n=arepera-rosa", { waitUntil: "networkidle" }); await a.espera(1800);
    a.empezar(); a.letrero("Tu cliente arma su pedido", "Como le provoque, desde su teléfono");
    await a.espera(1000);
    await a.tocar("#tab-quesos", 700);
    await a.tocar(a.p.locator(".ing").nth(1), 900);
    await a.tocar("#add", 1300);
    await a.tocar("#tab-__bebidas", 800);
    await a.tocar(".drink .add", 900);
    await a.tocar("#openOrder", 1200);
    a.letrero("Para llevar o delivery", "Cómo paga y el total en $ y en Bs");
    await a.escribir("#cliente", "Carlos");
    const pm = a.p.locator("#pago label.eu-pago-op").filter({ hasText: "Pago Móvil" }).first();
    await a.tocar(pm, 200); await pm.locator("input").check({ force: true }); await a.espera(800);
    await a.bajar("#sendWa", 1200); await a.espera(900);
    a.letrero("Y te llega completito a tu WhatsApp", "Sin notas de voz confusas, sin errores");
    a.p.context().on("page", (x) => x.close().catch(() => {}));
    await a.tocar("#sendWa", 900);
    await a.p.goto(await a.p.getAttribute("#sendWa", "href")); await a.espera(3600);
  }],
  ["ventas", { sesion: true, supa: (q) => ventasSupa(q) }, async (a) => {
    await a.p.goto(a.url + "/panel/", { waitUntil: "networkidle" }); await a.espera(1200);
    a.empezar(); await a.tocar(a.nav("Ventas"), 1200);
    a.letrero("Mira cuánto vendiste", "Por día, por semana y por mes");
    await a.espera(1400);
    await a.tocar(a.p.getByRole("button", { name: "Semana", exact: true }), 1500);
    await a.tocar(a.p.getByRole("button", { name: "Mes", exact: true }), 1100);
    await a.tocar(a.p.getByRole("button", { name: "Anterior" }), 1500);
    await a.bajar(650, 1600); a.letrero("Y lo que más se vende", "Para saber qué promocionar");
    await a.espera(2400);
  }],
  ["mosaico", { completa: true }, async (a) => {
    await a.p.goto(a.url + PAG + "mosaico.html", { waitUntil: "networkidle" }); await a.p.evaluate(() => document.fonts.ready); await a.espera(1000);
    a.empezar(); await a.p.evaluate(() => document.documentElement.classList.add("go"));
    await a.espera(6000);
  }],
  ["cierre", { completa: true }, async (a) => {
    await a.p.goto(a.url + PAG + "cierre.html", { waitUntil: "networkidle" }); await a.p.evaluate(() => document.fonts.ready); await a.espera(1000);
    a.empezar(); await a.p.evaluate(() => document.documentElement.classList.add("go"));
    await a.espera(12000);
  }],
);

(async () => {
  const srv = await servidor();
  const nav = await chromium.launch({ args: ["--disable-features=site-per-process,IsolateOrigins", "--disable-site-isolation-trials"] });
  N.set(srv, nav);
  const { pedidos, reporte } = N.datosDeVentas();
  ventasSupa = panelSupa((q) => {
    if (q.url.includes("/rpc/eu_reporte")) return { body: reporte(q.cuerpo) };
    if (q.url.includes("eu_pedidos")) { const g = /creado=gte\.([^&]+)&creado=lt\.([^&]+)/.exec(q.url); if (g) return { body: pedidos.filter((x) => Date.parse(x.creado) >= Date.parse(g[1]) && Date.parse(x.creado) < Date.parse(g[2])).sort((a, b) => b.creado.localeCompare(a.creado)) }; }
    return null;
  });
  const f = path.join(__dirname, "escenas2.json");
  const salida = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  for (const [n, op, fn] of ESCENAS) { const r = await escena(n, op, fn); if (r) { salida[n] = r; fs.writeFileSync(f, JSON.stringify(salida, null, 1)); console.log(n, r.dura.toFixed(1) + " s"); } }
  await nav.close(); await srv.cerrar();
})();
