/* Ningún botón ni enlace de la página queda tapado por otra cosa (en un teléfono de 360 px). Así pasó en
   Viajes: la lista de destinos quedaba encima de los botones de Avión y Autobús, y el cliente tocaba la lista.
   Se baja la página de a media pantalla y se mira qué hay en el centro de cada botón: tiene que ser el botón
   mismo. No cuentan las barras fijas (la de «Ver mi pedido», el botón de WhatsApp), que tapan a propósito
   mientras uno baja, ni lo que está fuera de la parte visible de una fila que se desliza. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, contexto, supabase, afirmar } = require("./lib/comun");

const PLANTILLAS = fs.readdirSync(path.join(RAIZ, "t")).filter((d) => fs.existsSync(path.join(RAIZ, "t", d, "index.html"))).sort();

async function tapados(p) {
  return p.evaluate(() => {
    const fijo = (el) => { for (let a = el; a && a !== document.documentElement; a = a.parentElement) { const o = getComputedStyle(a); if (o.position === "fixed" || o.position === "sticky") return true; } return false; };
    const nom = (el) => (el.id ? "#" + el.id : el.tagName.toLowerCase() + (typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/)[0] : "")) + " «" + (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 25) + "»";
    const out = [], H = innerHeight, W = innerWidth;
    for (const el of document.querySelectorAll("button, a[href], select, input:not([type=hidden]), [role=button], summary")) {
      const b = el.getBoundingClientRect();
      if (b.width < 4 || b.height < 4 || b.top < 60 || b.bottom > H - 110 || b.left < 0 || b.right > W) continue;
      const o = getComputedStyle(el);
      if (o.visibility === "hidden" || o.opacity === "0" || el.closest("[hidden],[inert],[aria-hidden=true]")) continue;
      let c = { l: b.left, r: b.right, t: b.top, b: b.bottom };
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (/(auto|scroll|hidden|clip)/.test(s.overflowX + s.overflowY)) { const r = a.getBoundingClientRect(); c = { l: Math.max(c.l, r.left), r: Math.min(c.r, r.right), t: Math.max(c.t, r.top), b: Math.min(c.b, r.bottom) }; }
      }
      if (c.r - c.l < 8 || c.b - c.t < 8) continue;
      const hit = document.elementFromPoint((c.l + c.r) / 2, (c.t + c.b) / 2);
      if (!hit || el.contains(hit) || hit.contains(el) || fijo(hit)) continue;
      if ((hit.closest("label") && hit.closest("label").contains(el)) || (el.tagName === "INPUT" && hit.tagName === "LABEL")) continue;
      out.push(nom(el) + " tapado por " + nom(hit));
    }
    return out;
  });
}

module.exports = PLANTILLAS.map((id) => ({
  nombre: "En «" + id + "», a 360 px, ningún botón queda tapado por otra cosa",
  async fn(base) {
    const ctx = await contexto({ extra: { viewport: { width: 360, height: 760 }, screen: { width: 360, height: 800 }, reducedMotion: "reduce" } });
    await supabase(ctx, () => ({ body: null }));
    const p = await ctx.newPage();
    await p.goto(base + "/t/" + id + "/", { waitUntil: "networkidle" });
    await p.waitForTimeout(300);
    const malos = new Set();
    const alto = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < alto; y += 380) {
      await p.evaluate((y) => window.scrollTo(0, y), y);
      await p.waitForTimeout(60);
      (await tapados(p)).forEach((m) => malos.add(m));
    }
    await ctx.close();
    afirmar(!malos.size, "hay botones tapados: " + [...malos].slice(0, 4).join(" | "));
  },
}));
