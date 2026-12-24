/* Lo que lee Google de la portada, y que no se le pegue a la página de un negocio */
"use strict";
const fs = require("fs"), path = require("path");
const { contexto, supabase, errores, afirmar, igual, sinErrores } = require("./lib/comun");
const RAIZ = path.join(__dirname, "..");
const leer = (p) => p.evaluate(() => ({ can: [...document.querySelectorAll('link[rel="canonical"]')].map((e) => e.href), og: [...document.querySelectorAll('meta[property="og:image"]')].map((e) => e.content),
  ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((e) => JSON.parse(e.textContent)), iconos: [...document.querySelectorAll('link[rel="icon"]')].map((e) => e.getAttribute("href")) }));

module.exports = [
  {
    nombre: "Google: la portada dice su dirección, su foto, su nombre y su logo, y todas las páginas tienen el ícono en PNG",
    async fn(base) {
      const ctx = await contexto(); await supabase(ctx, () => ({ body: [] }));
      const p = await ctx.newPage(), errs = errores(p);
      await p.goto(base + "/", { waitUntil: "networkidle" });
      const d = await leer(p);
      igual([d.can, d.og, d.iconos[0]], [["https://www.tiendo.store/"], ["https://www.tiendo.store/img/compartir.jpg"], "/img/icono-192.png"], "la portada");
      const g = d.ld[0]["@graph"];
      igual([g[0].name, g[0].logo, g[1]["@type"]], ["Tiendo", "https://www.tiendo.store/img/icono-512.png", "WebSite"], "el nombre y el logo");
      const redes = ["https://www.tiktok.com/@tiendo_store", "https://www.instagram.com/tiendo_store/"];
      igual([g[0].sameAs, await p.locator(".ld-redes a").evaluateAll((l) => l.map((x) => x.href))], [redes, redes], "las redes de Tiendo, en el pie y para Google");
      for (const f of ["favicon.ico", "img/icono-192.png", "img/icono-512.png", "img/compartir.jpg"]) afirmar(fs.existsSync(path.join(RAIZ, f)), "falta " + f);
      const paginas = ["index.html", "registro/index.html", "afiliados/index.html"].concat(...["t", "para"].map((c) => fs.readdirSync(path.join(RAIZ, c)).map((x) => c + "/" + x + "/index.html").filter((x) => fs.existsSync(path.join(RAIZ, x)))));
      igual(paginas.filter((x) => !fs.readFileSync(path.join(RAIZ, x), "utf8").includes('rel="icon" href="/img/icono-192.png"')), [], "páginas sin el ícono en PNG");
      sinErrores(errs, "la portada"); await ctx.close();
      // La dirección de un negocio: nada de Tiendo en sus datos
      const c2 = await contexto(); await supabase(c2, () => ({ body: [] }));
      const n = await c2.newPage(); await n.goto(base + "/?n=noexiste", { waitUntil: "networkidle" });
      const e = await leer(n); igual([e.can.includes("https://www.tiendo.store/"), e.og, e.ld], [false, [], []], "un negocio no sale como Tiendo"); await c2.close();
    },
  },
];
