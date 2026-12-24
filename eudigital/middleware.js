/* Vista previa al compartir un enlace (WhatsApp, Facebook, Instagram, Telegram, X…).
   Esos servicios leen la página sin ejecutar JavaScript, así que cuando el que pide es uno de
   sus robots se le responde una página corta con el nombre, la descripción y la imagen del
   negocio. Las personas siguen de largo hacia la página normal. */

export const config = { matcher: ["/", "/t/:plantilla", "/t/:plantilla/", "/registro", "/registro/", "/sitemap.xml"] };

// Robots que arman vistas previas de enlaces. No incluye buscadores (esos sí ejecutan la página)
// ni navegadores dentro de apps como Instagram o Facebook, que son personas.
const ROBOTS = /WhatsApp|facebookexternalhit|Facebot|meta-externalagent|Twitterbot|TelegramBot|Slackbot|Discordbot|LinkedInBot|Pinterestbot|SkypeUriPreview|redditbot|Embedly|Iframely|Cardyb|vkShare/i;

// Las que tienen página de presentación (para/<plantilla>/): van en el mapa para Google. Las revisa pruebas/mapa.test.js
const PRESENTACIONES = ["agropecuaria", "arepera", "bodegon", "boutique", "burgers", "delicias", "detodito", "helados", "licoreria", "neon", "panaderia", "pizzeria", "restaurante", "sushi", "tecnologia", "unas"];

const PLANTILLAS = {
  pizzeria: { nombre: "Pizzería", texto: "Página de pedidos para pizzerías: el cliente arma su pizza y te llega el pedido por WhatsApp." },
  arepera: { nombre: "Arepera", texto: "Página de pedidos para areperas: el cliente arma su arepa y te llega el pedido por WhatsApp." },
  burgers: { nombre: "Burgers y perros", texto: "Página de pedidos para hamburguesas y perros calientes, con pedidos directo a tu WhatsApp." },
  delicias: { nombre: "Delicias", texto: "Menú moderno de comida rápida con buscador, opciones y adicionales, y pedidos directo a tu WhatsApp." },
  sushi: { nombre: "Sushi", texto: "Página de pedidos para sushi, con carrito y pedidos directo a tu WhatsApp." },
  licoreria: { nombre: "Licorería", texto: "Catálogo de licorería con precio por presentación, combos y pedidos directo a tu WhatsApp." },
  consultorio: { nombre: "Consultorio", texto: "Página para consultorios dentales: tratamientos con precios, presupuesto al instante y citas por WhatsApp." },
  barberia: { nombre: "Barbería", texto: "Página para barberías: carta de servicios, cortes en fotos, barberos y reservas con día y hora por WhatsApp." },
  restaurante: { nombre: "Restaurante", texto: "Página para restaurantes: tus platos insignia girando sobre la mesa, especiales, carta con buscador y precios en bolívares con referencia en dólares. Pedidos por WhatsApp." },
  maquillaje: { nombre: "Maquillaje", texto: "Página para maquilladoras: looks con foto y precio, a domicilio con recargo por zona, hora del evento y citas que tu clienta aparta sola." },
  unas: { nombre: "Uñas", texto: "Página para salones de uñas: servicios con su color y precio, galería de diseños, foto de inspiración y citas que tu clienta aparta sola." },
  salon: { nombre: "Salón de belleza", texto: "Página para salones de belleza: peluquería, uñas y más, con tus estilistas, varios servicios en una cita y sus horas libres." },
  repuestos: { nombre: "Repuestos y lubricantes", texto: "Página para repuesteras y lubricadoras: aceites, filtros, repuestos y servicios por sección, con código, precio y buscador. Pedidos por WhatsApp." },
  tecnologia: { nombre: "Tecnología y celulares", texto: "Página para tiendas de celulares: tu cliente elige su marca y ve solo los teléfonos, forros y cargadores que le sirven, con colores, capacidades y precio en dólares y bolívares. Pedidos y servicio técnico por WhatsApp." },
  motos: { nombre: "Motos", texto: "Tienda de repuestos y accesorios para motos. El cliente elige su moto y ve solo lo que le sirve, con fotos, código y precio en dólares y bolívares. Pedidos por WhatsApp." },
  agropecuaria: { nombre: "Agropecuaria", texto: "Página para agropecuarias y ventas de alimento animal: la hora de cierre a la vista, lo más vendido y los productos con su presentación y precio en dólares y bolívares. Pedidos por WhatsApp." },
  producto: { nombre: "Producto estrella", texto: "Página para vender un solo producto: la foto grande, el precio, los colores y los precios por cantidad. Beneficios, entregas, encomiendas y preguntas. Pedidos por WhatsApp." },
  neon: { nombre: "Vitrina Neón", texto: "Tienda urbana de gorras, zapatos y ropa: una pared iluminada en neón con tus piezas en repisas, todo el catálogo abajo con tallas y precio en dólares y bolívares. Pedidos por WhatsApp." },
  viajes: { nombre: "Viajes y turismo", texto: "Agencia de viajes: salidas en avión, autobús o ferry con su fecha, hora, precio y puestos; paquetes y full days con lo que incluyen. El cliente arma su reserva y la manda por WhatsApp." },
  lavanderia: { nombre: "Lavandería", texto: "Página para lavanderías: las máquinas con cuánta ropa cabe y su precio, el lavado por kilo y una calculadora que le dice al cliente cuántas máquinas necesita. Pedidos por WhatsApp." },
  personalizados: { nombre: "Personalizados", texto: "Página para talleres de sublimación, estampados y reconocimientos: diseños listos para elegir con su color, y un estudio donde el cliente sube su logo, escribe sus textos y ve cómo queda. Pedidos por WhatsApp." },
  helados: { nombre: "Heladería", texto: "Página para heladerías y ventas de helados al detal y al mayor: el cliente elige cómo compra, ve el precio por unidad o por caja, y pide con sabores y toppings. Pedidos por WhatsApp." },
  detodito: { nombre: "Detodito", texto: "Página para vender de todo: muebles, venta de garaje, plantas o lo que sea. Tus categorías, varias fotos por cosa, detalles y precio en dólares y bolívares. Pedidos por WhatsApp." },
  lavadoras: { nombre: "Alquiler de lavadoras", texto: "Alquiler de lavadoras por horas: precio al instante, marcas y reservas por WhatsApp." },
  bodegon: { nombre: "Bodegón", texto: "Bodegón y víveres: precios de anaquel, ofertas de la semana, delivery gratis desde un monto y pedidos directo a tu WhatsApp." },
  farmacia: { nombre: "Farmacia", texto: "Farmacia por departamentos: medicinas, cuidado personal, bebés y mascotas, con récipe, promociones y pedidos directo a tu WhatsApp." },
  panaderia: { nombre: "Panadería", texto: "Panadería y pastelería: pan del día, tortas por encargo que el cliente arma y ve, pasapalos para fiestas y pedidos por WhatsApp." },
  boutique: { nombre: "Boutique", texto: "Catálogo de ropa con tallas y colores, y pedidos directo a tu WhatsApp." },
};
// Respaldo por si no se puede leer core/config.js (son los mismos datos públicos de ese archivo)
const RESPALDO = {
  supabaseUrl: "https://rbssbogagijomskbzezv.supabase.co",
  supabaseKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJic3Nib2dhZ2lqb21za2J6ZXp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzNzEwMDQsImV4cCI6MjEwOTk0NzAwNH0.RXKETjReiRIfCdTiwPDEBgWCfXW-X7S8vXIA4Thq6w4",
  dominioBase: "tiendo.store", marca: "Tiendo",
};

const seguir = () => new Response(null, { headers: { "x-middleware-next": "1" } });

export default async function middleware(request) {
  if (new URL(request.url).pathname === "/sitemap.xml") {
    try { return await mapaDelSitio(request); } catch (_) { return new Response("", { status: 503 }); }
  }
  const ua = request.headers.get("user-agent") || "";
  if (!ROBOTS.test(ua)) return seguir();
  try { return await vistaPrevia(request); }
  catch (_) { return seguir(); }
}

async function leerConfig(origen) {
  try {
    const r = await fetch(origen + "/core/config.js", { headers: { "user-agent": "eu-vista-previa" } });
    if (!r.ok) return RESPALDO;
    const t = await r.text();
    const dato = (k) => { const m = t.match(new RegExp(k + '\\s*:\\s*"([^"]*)"')); return m ? m[1] : null; };
    const c = { supabaseUrl: dato("supabaseUrl"), supabaseKey: dato("supabaseKey"), dominioBase: dato("dominioBase") || "", marca: dato("marca") || RESPALDO.marca };
    return c.supabaseUrl && c.supabaseKey ? c : RESPALDO;
  } catch (_) { return RESPALDO; }
}

function esPlataforma(host, C) {
  if (!host || host === "localhost" || host === "127.0.0.1") return true;
  if (/\.((workers|pages)\.dev|vercel\.app|netlify\.app)$/.test(host)) return true;
  return !!C.dominioBase && (host === C.dominioBase || host === "www." + C.dominioBase);
}

async function vistaPrevia(request) {
  const url = new URL(request.url);
  const host = url.hostname.toLowerCase();
  const origen = url.protocol + "//" + url.host;
  const C = await leerConfig(origen);
  const m = url.pathname.match(/^\/t\/([a-z0-9-]+)\/?$/);
  const plantilla = m ? m[1] : "";
  const n = (url.searchParams.get("n") || url.searchParams.get("negocio") || "").trim().toLowerCase();

  // ¿De qué negocio es esta dirección?
  let filtro = "";
  if (/^[a-z0-9-]{1,40}$/.test(n)) filtro = "slug=eq." + n;
  else if (!plantilla && !esPlataforma(host, C)) {
    const base = C.dominioBase;
    if (base && host.endsWith("." + base)) {
      const sub = host.slice(0, -(base.length + 1));
      if (/^[a-z0-9-]{1,40}$/.test(sub) && !["www", "app", "panel", "admin"].includes(sub)) filtro = "slug=eq." + sub;
    } else filtro = "dominio=eq." + encodeURIComponent(host.replace(/^www\./, ""));
  }

  if (filtro) {
    const api = C.supabaseUrl.replace(/\/+$/, "");
    const r = await fetch(api + "/rest/v1/eu_sitios?select=slug,nombre,plantilla,dominio,negocio:contenido->negocio,compartir:contenido->compartir&estado=eq.activo&limit=1&" + filtro, {
      headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey },
    });
    // Si la base no responde bien no se sabe si el negocio existe: el robot sigue a la página normal en vez
    // de llevarse «Página no disponible», que WhatsApp y Facebook guardan por días como vista del enlace
    if (!r.ok) throw new Error("eu_sitios " + r.status);
    const filas = await r.json();
    const s = filas && filas[0];
    if (!s) {
      return responder({
        titulo: "Página no disponible", descripcion: "Esta página de pedidos no está disponible en este momento.",
        url: url.href, sitio: C.marca, abrir: "/index.html" + url.search, noindex: true, cache: 120,
      });
    }
    const neg = s.negocio || {};
    const comp = s.compartir || {};
    const tarjeta = https(comp.imagen);
    const logo = https(neg.logo);
    const catalogo = s.plantilla === "boutique";
    // La dirección que se guarda en la vista previa: la del negocio (alele.tiendo.store), no la de Tiendo
    const pagina = s.dominio ? "https://" + s.dominio + "/"
      : C.dominioBase && (host === C.dominioBase || host.endsWith("." + C.dominioBase)) ? "https://" + s.slug + "." + C.dominioBase + "/"
      : origen + "/?n=" + encodeURIComponent(s.slug);
    return responder({
      titulo: String(s.nombre || "").trim() || "Haz tu pedido",
      descripcion: limpiar(neg.eslogan) || limpiar(neg.descripcion) || (catalogo ? "Mira el catálogo y haz tu pedido por WhatsApp." : "Mira el menú y haz tu pedido por WhatsApp."),
      imagen: tarjeta || logo, ancho: tarjeta ? 1200 : 0, alto: tarjeta ? 630 : 0, tipoImagen: tarjeta ? "image/jpeg" : "",
      url: pagina, sitio: String(s.nombre || C.marca),
      abrir: "/t/" + encodeURIComponent(s.plantilla) + "/index.html?n=" + encodeURIComponent(s.slug), cache: 300,
    });
  }

  if (/^\/registro\/?$/.test(url.pathname)) {
    return responder({
      titulo: "Crea tu página de pedidos y pruébala gratis",
      descripcion: "Eliges la plantilla, pones los datos de tu negocio y tu página queda en línea. Sin tarjeta: al terminar la prueba eliges tu plan.",
      imagen: origen + "/img/compartir.jpg", ancho: 1200, alto: 630, tipoImagen: "image/jpeg",
      url: origen + "/registro/", sitio: C.marca, abrir: "/registro/index.html" + url.search, cache: 3600,
    });
  }

  if (plantilla && PLANTILLAS[plantilla]) {
    const p = PLANTILLAS[plantilla];
    return responder({
      titulo: "Plantilla " + p.nombre + " · " + C.marca, descripcion: p.texto,
      imagen: origen + "/t/" + plantilla + "/compartir.jpg", ancho: 1200, alto: 630, tipoImagen: "image/jpeg",
      url: origen + "/t/" + plantilla + "/", sitio: C.marca, abrir: "/t/" + plantilla + "/index.html", cache: 3600,
    });
  }

  return responder({
    titulo: C.marca + ": tu página de pedidos por WhatsApp",
    descripcion: "Tu menú o tu catálogo en línea, con pedidos directo a tu WhatsApp. Pruébala gratis: cambias precios, fotos y la tasa del día desde tu teléfono.",
    imagen: origen + "/img/compartir.jpg", ancho: 1200, alto: 630, tipoImagen: "image/jpeg",
    url: origen + "/", sitio: C.marca, abrir: "/index.html", cache: 3600,
  });
}

function https(u) {
  try { const x = new URL(String(u || "")); return x.protocol === "https:" ? x.href : ""; } catch (_) { return ""; }
}
function limpiar(t) { return String(t || "").replace(/\s+/g, " ").trim().slice(0, 200); }
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const e = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ESC[c]);

function responder({ titulo, descripcion, imagen, ancho, alto, tipoImagen, url, sitio, abrir, noindex, cache }) {
  const img = imagen
    ? `<meta property="og:image" content="${e(imagen)}">
<meta property="og:image:secure_url" content="${e(imagen)}">${tipoImagen ? `
<meta property="og:image:type" content="${tipoImagen}">` : ""}${ancho ? `
<meta property="og:image:width" content="${ancho}">
<meta property="og:image:height" content="${alto}">` : ""}
<meta property="og:image:alt" content="${e(titulo)}">
<meta name="twitter:image" content="${e(imagen)}">` : "";
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(titulo)}</title>
<meta name="description" content="${e(descripcion)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_VE">
<meta property="og:site_name" content="${e(sitio)}">
<meta property="og:title" content="${e(titulo)}">
<meta property="og:description" content="${e(descripcion)}">
<meta property="og:url" content="${e(url)}">
${img}
<meta name="twitter:card" content="${imagen && ancho ? "summary_large_image" : "summary"}">
<meta name="twitter:title" content="${e(titulo)}">
<meta name="twitter:description" content="${e(descripcion)}">
<link rel="canonical" href="${e(url)}">${noindex ? `
<meta name="robots" content="noindex">` : ""}
</head>
<body>
<h1>${e(titulo)}</h1>
<p>${e(descripcion)}</p>
<p><a href="${e(abrir)}">Abrir la página</a></p>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=" + (cache || 300), "x-eu-vista": "1" },
  });
}

/* Mapa del sitio para Google: la portada, el registro, las demos y las páginas en línea de los
   negocios (en su subdominio o su dominio propio). Se arma en cada pedido y se guarda 6 horas. */
async function mapaDelSitio(request) {
  const url = new URL(request.url);
  const origen = url.protocol + "//" + url.host;
  const C = await leerConfig(origen);
  // Las páginas de Tiendo van siempre con www.tiendo.store: tiendo.store (sin www) redirige, y Google no
  // indexa direcciones que redirigen.
  const base = C.dominioBase ? "https://www." + C.dominioBase : origen;
  const urls = [base + "/", base + "/registro/", base + "/afiliados/", base + "/terminos/", base + "/privacidad/"]
    .concat(PRESENTACIONES.map((p) => base + "/para/" + p + "/"), Object.keys(PLANTILLAS).map((p) => base + "/t/" + p + "/"));
  try {
    const r = await fetch(C.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/eu_sitios?select=slug,dominio,actualizado&estado=eq.activo&order=actualizado.desc&limit=5000",
      { headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey } });
    if (r.ok) (await r.json()).forEach((s) => {
      if (s.dominio) urls.push({ loc: "https://" + s.dominio + "/", mod: s.actualizado });
      else if (s.slug && C.dominioBase) urls.push({ loc: "https://" + s.slug + "." + C.dominioBase + "/", mod: s.actualizado });
    });
  } catch (_) { /* sin la lista de negocios, al menos las páginas de la plataforma */ }
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) => typeof u === "string" ? "  <url><loc>" + esc(u) + "</loc></url>"
      : "  <url><loc>" + esc(u.loc) + "</loc>" + (u.mod ? "<lastmod>" + esc(String(u.mod).slice(0, 10)) + "</lastmod>" : "") + "</url>").join("\n") +
    "\n</urlset>\n";
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=21600" } });
}
