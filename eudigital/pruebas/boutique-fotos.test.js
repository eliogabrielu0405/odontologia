/* Boutique: las fotos de cada prenda.
   - En el panel, «Fotos de la prenda» sale apenas se abre la prenda (antes estaba escondida dentro de cada color).
   - En la página, las fotos de la prenda salen en la tarjeta, en la portada y en la ficha, para todos los colores;
     si un color tiene sus propias fotos, al elegir ese color mandan esas. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAGUlEQVR4nGO8ZpzDQApgIkn1qIZRDUNKAwCoHAGVHD7WpAAAAABJRU5ErkJggg==", "base64");
const GENERAL = "/t/salon/img/portada/salon-g.webp";
const DEL_COLOR = "/t/barberia/img/fotos/local-g.webp";

module.exports = [
  {
    nombre: "Boutique: las fotos de la prenda salen en la tarjeta, la portada y la ficha; las de un color mandan al elegirlo",
    async fn(base) {
      const ctx = await contexto();
      // Fotos de fábrica cambiadas antes de que arranque la página: el Vestido Coqueta (el de la portada) con una
      // foto de la prenda, y el Vestido Aurora con una foto general y otra solo para su segundo color.
      await ctx.addInitScript(([GENERAL, DEL_COLOR]) => {
        const real = {};
        window.EU_PLANTILLAS = new Proxy(real, { set(o, k, P) {
          if (k === "boutique") {
            const ps = P.defaults.catalogo.productos;
            ps.find((x) => x.id === "vestido-coqueta").fotos = [GENERAL];
            const aurora = ps.find((x) => x.id === "vestido-aurora");
            aurora.fotos = [GENERAL];
            aurora.colores[1].fotos = [DEL_COLOR];
          }
          o[k] = P; return true;
        } });
      }, [GENERAL, DEL_COLOR]);
      await supabase(ctx, () => ({ body: [] }));
      const p = await ctx.newPage(), errs = errores(p);
      await p.goto(base + "/t/boutique/", { waitUntil: "load" });
      await p.waitForFunction(() => document.querySelectorAll('.tarjeta a[href="#vestido-coqueta"] img[src]').length > 0, null, { timeout: 15000 });

      const r = await p.evaluate(() => ({
        tarjeta: document.querySelector('.tarjeta a[href="#vestido-coqueta"] img').getAttribute("src"),
        portada: (document.querySelector("#probador-destacado .foto360") || {}).src || "",
      }));
      igual(r.tarjeta, "/t/salon/img/portada/salon-p.webp", "la tarjeta usa la versión chica de la foto de la prenda");
      afirmar(r.portada.endsWith(GENERAL), "la portada muestra la foto de la prenda y no el 3D: " + r.portada);

      // Ficha del Vestido Aurora: primer color con la foto general, segundo color con la suya
      await p.locator('.tarjeta a[href="#vestido-aurora"]').first().click();
      await p.waitForFunction(() => { const i = document.querySelector("#ficha:not([hidden]) .foto360"); return i && i.getAttribute("src"); }, null, { timeout: 8000 });
      const fotoFicha = () => p.evaluate(() => document.querySelector("#ficha .foto360").getAttribute("src"));
      igual(await fotoFicha(), GENERAL, "la ficha empieza con la foto de la prenda");
      const colores = p.locator('#ficha .muestra[role="radio"]');
      afirmar((await colores.count()) >= 2, "la ficha tiene botones de color");
      await colores.nth(1).click(); await p.waitForTimeout(400);
      igual(await fotoFicha(), DEL_COLOR, "el color con fotos propias muestra las suyas");
      await colores.nth(0).click(); await p.waitForTimeout(400);
      igual(await fotoFicha(), GENERAL, "al volver al primer color vuelve la foto de la prenda");
      sinErrores(errs, "la boutique");
      await ctx.close();
    },
  },
  {
    nombre: "Panel de la Boutique: «Fotos de la prenda» sale al abrir la prenda, sube la foto, pone la miniatura y se guarda",
    async fn(base) {
      const ctx = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
      let guardado = null; const subidas = [];
      await supabase(ctx, (q) => {
        if (q.url.includes("/storage/v1/object/eu-media/")) { subidas.push(q.url.split("/storage/v1/object/eu-media/")[1]); return { body: { Key: "ok" } }; }
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") guardado = q.cuerpo;
        return basePanel(q, "boutique");
      });
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" });
      await p.locator(".pnl-nav-in button").first().waitFor();
      await p.locator(".pnl-nav-in button", { hasText: /^Prendas$/ }).click(); await p.waitForTimeout(400);
      await p.getByText("Vestido Coqueta", { exact: true }).first().click(); await p.waitForTimeout(500);

      // El campo está a la vista en el editor de la prenda, justo después de la descripción
      const orden = await p.evaluate(() => [...document.querySelectorAll("dialog[open] legend, dialog[open] label, .hoja-abierta legend, .hoja-abierta label, [aria-modal] legend, [aria-modal] label")]
        .map((e) => e.textContent.trim().split("\n")[0]).filter(Boolean));
      const iDesc = orden.findIndex((t) => /^Descripción/.test(t)), iFotos = orden.indexOf("Fotos de la prenda");
      afirmar(iFotos > -1, "el editor de la prenda tiene «Fotos de la prenda»: " + orden.join(" / "));
      afirmar(iFotos > iDesc && iFotos - iDesc <= 2, "«Fotos de la prenda» va después de la descripción");
      afirmar(orden.includes("Fotos solo de este color") === false, "las fotos de cada color siguen dentro del color, no en la prenda");

      const campo = p.locator("fieldset", { has: p.locator("legend", { hasText: /^Fotos de la prenda$/ }) }).first();
      await campo.locator('input[type="file"]').setInputFiles({ name: "vestido.png", mimeType: "image/png", buffer: PNG });
      await p.waitForFunction(() => [...document.querySelectorAll("fieldset")].some((f) => /^Fotos de la prenda/.test((f.querySelector("legend") || {}).textContent || "") && f.querySelector(".foto-mini img")), null, { timeout: 8000 });
      afirmar(subidas.length >= 1 && subidas.every((s) => s.startsWith("s1/")), "la foto se sube a la carpeta del negocio: " + subidas.join(", "));

      // Al cerrar el editor, la fila de la prenda muestra la foto como miniatura
      await p.getByRole("button", { name: "Listo" }).last().click(); await p.waitForTimeout(400);
      const mini = await p.evaluate(() => {
        const fila = [...document.querySelectorAll("button, li, .fila")].find((e) => e.querySelector(".fila-mini") && /Vestido Coqueta/.test(e.textContent));
        const img = fila && fila.querySelector(".fila-mini img");
        return img ? img.getAttribute("src") : "";
      });
      afirmar(/eu-media\/s1\/.+-p\.\w+$/.test(mini), "la miniatura es la versión chica de la foto subida: " + mini);

      await p.getByRole("button", { name: "Guardar" }).last().click();
      await p.waitForFunction(() => /Todo guardado/.test(document.body.innerText), null, { timeout: 8000 });
      const prenda = guardado && guardado.contenido && guardado.contenido.catalogo.productos.find((x) => x.id === "vestido-coqueta");
      afirmar(prenda && Array.isArray(prenda.fotos) && prenda.fotos.length === 1 && /-g\.\w+$/.test(prenda.fotos[0]), "se guarda la foto en la prenda: " + JSON.stringify(prenda && prenda.fotos));
      igual(await p.evaluate(() => document.documentElement.scrollWidth), 360, "el panel no se sale de lado a 360 px");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
];
