/* middleware.js, sin navegador:
   - Mapa del sitio para Google: las páginas de Tiendo con la dirección que no redirige (www.tiendo.store)
     y cada negocio en su subdominio o en su dominio propio.
   - Vista previa al compartir el enlace (WhatsApp, Facebook…): el nombre del negocio escapado y, si la
     base falla, la página normal en vez de «Página no disponible». */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const { RAIZ, afirmar, igual } = require("./lib/comun");

async function cargarMiddleware() {
  const tmp = path.join(os.tmpdir(), "eu-middleware-" + process.pid + "-" + Date.now() + ".mjs");
  fs.writeFileSync(tmp, fs.readFileSync(path.join(RAIZ, "middleware.js"), "utf8"));
  try { return await import(pathToFileURL(tmp).href); } finally { fs.rmSync(tmp, { force: true }); }
}

module.exports = [
  {
    nombre: "Mapa del sitio: las páginas de Tiendo con www (la dirección sin www redirige) y cada negocio en su subdominio",
    fn: async () => {
      const { default: middleware } = await cargarMiddleware();
      const original = globalThis.fetch;
      globalThis.fetch = async (url) => {
        url = String(url);
        if (url.endsWith("/core/config.js")) return new Response(fs.readFileSync(path.join(RAIZ, "core", "config.js"), "utf8"));
        if (url.includes("/rest/v1/eu_sitios")) {
          return new Response(JSON.stringify([
            { slug: "alele-makeup", dominio: null, actualizado: "2026-12-09T10:00:00Z" },
            { slug: "otro", dominio: "minegocio.com", actualizado: "2026-12-08T10:00:00Z" },
          ]));
        }
        return new Response("", { status: 404 });
      };
      try {
        const res = await middleware(new Request("https://www.tiendo.store/sitemap.xml"));
        const xml = await res.text();
        const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
        igual(locs.slice(0, 5), ["https://www.tiendo.store/", "https://www.tiendo.store/registro/", "https://www.tiendo.store/afiliados/", "https://www.tiendo.store/terminos/", "https://www.tiendo.store/privacidad/"], "las páginas de Tiendo");
        afirmar(locs.includes("https://www.tiendo.store/t/bodegon/"), "las demos van con www");
        const para = fs.readdirSync(path.join(RAIZ, "para")).filter((x) => fs.existsSync(path.join(RAIZ, "para", x, "index.html")));
        igual(locs.filter((u) => u.includes("/para/")).sort(), para.map((x) => "https://www.tiendo.store/para/" + x + "/").sort(), "todas las páginas de presentación");
        afirmar(!locs.some((u) => u.startsWith("https://tiendo.store/")), "ninguna dirección que redirige");
        afirmar(locs.includes("https://alele-makeup.tiendo.store/"), "un negocio en su subdominio");
        afirmar(locs.includes("https://minegocio.com/"), "un negocio con su dominio propio");
        afirmar(xml.includes("<lastmod>2026-12-09</lastmod>"), "con la fecha del último cambio");
        igual(res.headers.get("content-type"), "application/xml; charset=utf-8", "el tipo");
        // Pedido desde el subdominio de un negocio: las páginas de Tiendo igual van con www
        const otro = await (await middleware(new Request("https://alele-makeup.tiendo.store/sitemap.xml"))).text();
        afirmar(otro.includes("<loc>https://www.tiendo.store/registro/</loc>"), "desde un subdominio también con www");
        const robots = fs.readFileSync(path.join(RAIZ, "robots.txt"), "utf8");
        afirmar(/^Sitemap: https:\/\/www\.tiendo\.store\/sitemap\.xml$/m.test(robots), "robots.txt apunta al mapa con www");
      } finally { globalThis.fetch = original; }
    },
  },
  {
    nombre: "Vista previa al compartir: el nombre del negocio escapado; si la base falla, la página normal y no «Página no disponible»",
    fn: async () => {
      const { default: middleware } = await cargarMiddleware();
      const original = globalThis.fetch;
      let respuesta = () => new Response("[]"); // lo que contesta eu_sitios en cada caso
      const pedidas = [];
      globalThis.fetch = async (url) => {
        url = String(url);
        if (url.endsWith("/core/config.js")) return new Response(fs.readFileSync(path.join(RAIZ, "core", "config.js"), "utf8"));
        if (url.includes("/rest/v1/eu_sitios")) { pedidas.push(url); return respuesta(); }
        return new Response("", { status: 404 });
      };
      const pedir = (u, ua) => middleware(new Request(u, { headers: { "user-agent": ua || "WhatsApp/2.24.1 A" } }));
      try {
        // Una persona sigue de largo hacia la página, sin consultar la base
        const persona = await pedir("https://www.tiendo.store/?n=alele", "Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile");
        igual(persona.headers.get("x-middleware-next"), "1", "una persona sigue a la página");
        igual(pedidas.length, 0, "sin consultar la base");

        // El robot de WhatsApp: el nombre y el eslogan del negocio, escapados
        respuesta = () => new Response(JSON.stringify([{ slug: "alele", nombre: 'Alele "Make" <Up>', plantilla: "maquillaje", dominio: null,
          negocio: { eslogan: "Maquillaje & peinado" }, compartir: { imagen: "https://x.supabase.co/storage/v1/object/public/f/tarjeta.jpg" } }]));
        const wa = await pedir("https://www.tiendo.store/?n=Alele");
        const html = await wa.text();
        igual(wa.headers.get("x-eu-vista"), "1", "responde la vista previa");
        afirmar(pedidas[pedidas.length - 1].includes("slug=eq.alele"), "busca el negocio por su usuario en minúsculas");
        afirmar(html.includes('<meta property="og:title" content="Alele &quot;Make&quot; &lt;Up&gt;">'), "el nombre escapado: " + html.match(/og:title[^>]*>/));
        afirmar(html.includes('content="Maquillaje &amp; peinado"'), "el eslogan escapado");
        afirmar(html.includes('<meta property="og:url" content="https://alele.tiendo.store/">'), "la dirección del negocio");
        afirmar(html.includes('href="/t/maquillaje/index.html?n=alele"'), "el enlace para abrir la página");
        afirmar(!html.includes("noindex"), "se puede indexar");

        // Desde el subdominio del negocio
        await pedir("https://alele.tiendo.store/");
        afirmar(pedidas[pedidas.length - 1].includes("slug=eq.alele"), "el subdominio es el usuario");

        // El negocio no existe o no está activo: «no disponible» y sin indexar
        respuesta = () => new Response("[]");
        const nada = await (await pedir("https://www.tiendo.store/?n=noexiste")).text();
        afirmar(nada.includes("Página no disponible") && nada.includes('<meta name="robots" content="noindex">'), "no disponible y sin indexar");

        // La base responde con error o no hay red: la página normal, nunca «no disponible» (WhatsApp la guardaría días)
        respuesta = () => new Response('{"message":"upstream"}', { status: 503 });
        igual((await pedir("https://www.tiendo.store/?n=alele")).headers.get("x-middleware-next"), "1", "con la base caída sigue a la página normal");
        respuesta = () => { throw new TypeError("fetch failed"); };
        igual((await pedir("https://www.tiendo.store/?n=alele")).headers.get("x-middleware-next"), "1", "sin red, también");
      } finally { globalThis.fetch = original; }
    },
  },
];
