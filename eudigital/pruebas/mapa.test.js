/* Mapa del sitio para Google (middleware.js): las páginas de Tiendo con la dirección que no redirige
   (www.tiendo.store) y cada negocio en su subdominio o en su dominio propio. Sin navegador. */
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
        igual(locs.slice(0, 4), ["https://www.tiendo.store/", "https://www.tiendo.store/registro/", "https://www.tiendo.store/terminos/", "https://www.tiendo.store/privacidad/"], "las páginas de Tiendo");
        afirmar(locs.includes("https://www.tiendo.store/t/bodegon/"), "las demos van con www");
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
];
