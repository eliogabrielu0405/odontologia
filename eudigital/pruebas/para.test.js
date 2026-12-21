/* Páginas de presentación (/para/<plantilla>/): están al día con tools/para.js, traen su video, la demo de
   verdad se carga en español y con el nombre que escribe el dueño, los capítulos llevan el video a su momento,
   los precios salen de la base y nada se sale de lado en un teléfono de 360 px.
   Y en el panel, la tarjeta de visitas de un negocio que todavía no tiene visitas no muestra «null». */
"use strict";
const fs = require("fs"), path = require("path");
const { RAIZ, contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores, sinCortes } = require("./lib/comun");
const { PAGINAS } = require("../tools/para.js");

module.exports = [
  {
    nombre: "Páginas de presentación: al día, con video, demo con tu nombre, capítulos y precios",
    async fn(base) {
      // La portada enlaza «Mira cómo se usa en video» a cada página: la lista GUIAS de core/portada.js tiene que estar al día
      const guias = /const GUIAS = \[([^\]]*)\]/.exec(fs.readFileSync(path.join(RAIZ, "core", "portada.js"), "utf8"));
      afirmar(guias, "core/portada.js: falta la lista GUIAS");
      igual(guias[1].replace(/["\s]/g, "").split(",").sort().join(","), Object.keys(PAGINAS).sort().join(","), "GUIAS de core/portada.js = las páginas de tools/para.js");
      for (const id of Object.keys(PAGINAS)) {
        const dir = path.join(RAIZ, "para", id);
        for (const f of ["index.html", "tutorial.mp4", "portada.jpg"]) afirmar(fs.existsSync(path.join(dir, f)), id + ": falta para/" + id + "/" + f);
        afirmar(fs.statSync(path.join(dir, "tutorial.mp4")).size < 9e6, id + ": el video pesa demasiado");

        const ctx = await contexto({ extra: { viewport: { width: 360, height: 780 }, reducedMotion: "reduce" } });
        await supabase(ctx, ({ url }) => {
          if (url.includes("/rpc/eu_planes_publicos")) return { body: { precios: { basico: { mensual: 12, anual: 120 }, premium: { mensual: 19, anual: 190 } }, diasPrueba: 20 } };
          if (url.includes("eu_sitios")) return { body: [] };
          return { body: [] };
        });
        const p = await ctx.newPage(), errs = errores(p);
        await p.goto(base + "/para/" + id + "/", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
        afirmar((await p.title()).includes(PAGINAS[id].nombre), id + ": el título lleva el nombre de la plantilla");
        igual(await p.getAttribute('meta[property="og:image"]', "content"), "https://www.tiendo.store/t/" + id + "/compartir.jpg", id + ": imagen para compartir");
        igual(await p.textContent('[data-precio="basico"]'), "$12", id + ": precio del Básico desde la base");
        igual(await p.textContent('[data-precio="premium"]'), "$19", id + ": precio del Pro desde la base");
        igual(await p.textContent("[data-dias]"), "20", id + ": días de prueba desde la base");

        // La demo se carga sola, en español
        await p.waitForFunction(() => { const f = document.getElementById("pa-demo"); return f && !f.hidden && f.src; });
        const src = new URL(await p.getAttribute("#pa-demo", "src"), base);
        igual(src.pathname, "/t/" + id + "/", id + ": la demo es la plantilla");
        igual(src.searchParams.get("lang"), "es", id + ": la demo va en español");

        // Con el nombre del negocio: la demo y los botones de registro lo llevan
        await p.fill("#pa-nombre-campo", "Perros Doña Ana");
        await p.click("#pa-nombre button[type=submit]"); await p.waitForTimeout(300);
        const src2 = new URL(await p.getAttribute("#pa-demo", "src"), base);
        igual(src2.searchParams.get("prueba"), "Perros Doña Ana", id + ": la demo lleva el nombre");
        const regs = await p.$$eval("[data-crear]", (as) => as.map((a) => a.getAttribute("href")));
        afirmar(regs.length >= 3, id + ": hay botones para crear la página");
        for (const r of regs) {
          const u = new URL(r, base);
          igual([u.pathname, u.searchParams.get("plantilla"), u.searchParams.get("nombre")], ["/registro/", id, "Perros Doña Ana"], id + ": el registro trae la plantilla y el nombre");
        }

        // Los capítulos llevan el video a su momento
        const caps = await p.$$eval("[data-t]", (bs) => bs.map((b) => Number(b.dataset.t)));
        afirmar(caps.length >= 4 && caps.every((t, i) => i === 0 || t > caps[i - 1]), id + ": capítulos en orden");
        await p.evaluate(() => { const v = document.getElementById("pa-video"); v.muted = true; v.preload = "auto"; v.load(); });
        await p.waitForFunction(() => document.getElementById("pa-video").readyState >= 1, null, { timeout: 15000 });
        const dura = await p.evaluate(() => document.getElementById("pa-video").duration);
        afirmar(dura > caps[caps.length - 1], id + ": el último capítulo cae dentro del video (" + dura + " s)");
        await p.locator("[data-t]").nth(2).click(); await p.waitForTimeout(500);
        const t = await p.evaluate(() => document.getElementById("pa-video").currentTime);
        afirmar(Math.abs(t - caps[2]) < 1.5, id + ": el tercer capítulo lleva el video a " + caps[2] + " s (está en " + t + ")");
        await p.evaluate(() => document.getElementById("pa-video").pause());

        await sinCortes(p, "para/" + id + " a 360 px");
        sinErrores(errs, "para/" + id);
        await ctx.close();

        // Lo que está publicado es lo que arma tools/para.js
        const antes = fs.readFileSync(path.join(dir, "index.html"), "utf8");
        const { execFileSync } = require("child_process");
        execFileSync(process.execPath, [path.join(RAIZ, "tools", "para.js"), id]);
        igual(fs.readFileSync(path.join(dir, "index.html"), "utf8") === antes, true, id + ": para/" + id + "/index.html no está al día: corre node tools/para.js " + id);
      }
    },
  },
  {
    nombre: "Panel: la tarjeta de visitas sin visitas no dice «null»",
    async fn(base) {
      const ctx = await contexto();
      await supabase(ctx, (q) => basePanel(q, "burgers"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      const txt = await p.evaluate(() => { const c = document.querySelector(".visitas-hoy"); return c && !c.hidden ? c.textContent : null; });
      afirmar(txt && txt.includes("Todavía nadie ha abierto tu enlace"), "se ve la tarjeta de visitas en cero: " + txt);
      afirmar(!/null/.test(txt), "la tarjeta no dice «null»: " + txt);
      sinErrores(errs, "panel");
      await ctx.close();
    },
  },
];
