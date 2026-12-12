/* Que el texto se lea: cada letra contra su fondo llega al contraste mínimo de WCAG AA (4.5 a 1; 3 a 1 en
   letra grande), medido con axe-core, la misma revisión de accesibilidad que usan las herramientas de los
   navegadores. En la portada, el registro, el panel y cada plantilla: en claro y en oscuro, con cada tema
   guardado de Apariencia y con la hoja del pedido (o de la cita) abierta. Los colores que el dueño escoge
   a mano no se miden: esos los decide él. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, contexto, supabase, afirmar, basePanel, sesionPanel } = require("./lib/comun");
const { HOJAS, pausa } = require("./lib/hojas");

const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const PLANTILLAS = fs.readdirSync(path.join(RAIZ, "t")).filter((d) => fs.existsSync(path.join(RAIZ, "t", d, "index.html"))).sort();
const NOMBRE_TEMA = { light: "claro", dark: "oscuro" };

// Los textos con poco contraste dentro de «donde» (o en toda la página), como «texto» #color sobre #fondo = 3.2
async function pocoContraste(p, donde) {
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(AXE);
  return p.evaluate(async (donde) => {
    const raiz = (donde && document.querySelector(donde)) || document;
    const r = await window.axe.run(raiz, { runOnly: { type: "rule", values: ["color-contrast"] }, resultTypes: ["violations"] });
    const out = [];
    for (const v of r.violations) for (const n of v.nodes) {
      const d = (n.any[0] && n.any[0].data) || {};
      const el = document.querySelector(n.target[0]);
      const txt = el ? (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 30) : "";
      out.push("«" + txt + "» " + d.fgColor + " sobre " + d.bgColor + " = " + d.contrastRatio + " (mínimo " + d.expectedContrastRatio + ")");
    }
    return out;
  }, donde || null);
}
const anotar = (malos, donde, lista) => { if (lista.length) malos.push(donde + ": " + lista.length + " con poco contraste, como " + lista.slice(0, 2).join(" y ")); };
const revisar = (malos) => afirmar(!malos.length, malos.slice(0, 4).join(" · "));
// Pone el tema y espera a que los colores terminen de pasar: con «reducir movimiento», core/belleza.css deja
// una transición cortísima en todo, y a medio camino quedaban letras del tema anterior sobre el fondo del nuevo
const aplicarTema = async (p, preset) => {
  await p.evaluate((preset) => EU.aplicarTema(preset ? { preset } : {}), preset);
  await p.evaluate(() => new Promise((listo) => {
    const hasta = Date.now() + 3000;
    const cuadro = (f) => requestAnimationFrame(() => requestAnimationFrame(f));
    const mirar = () => {
      const corre = document.getAnimations().some((a) => a instanceof CSSTransition && a.playState === "running");
      if (corre && Date.now() < hasta) setTimeout(mirar, 50); else cuadro(listo);
    };
    cuadro(mirar);
  }));
  await pausa(p, 150);
};

module.exports = [
  {
    nombre: "Contraste del texto en la portada, el registro y el panel, en claro y en oscuro",
    async fn(base) {
      const malos = [];
      for (const tema of ["light", "dark"]) {
        for (const [nombre, url] of [["la portada", "/"], ["el registro", "/registro/"], ["la página de afiliados", "/afiliados/"]]) {
          const ctx = await contexto({ extra: { colorScheme: tema, reducedMotion: "reduce" } });
          await supabase(ctx, () => ({ body: [] }));
          const p = await ctx.newPage();
          await p.goto(base + url, { waitUntil: "networkidle" }); await pausa(p, 500);
          anotar(malos, nombre + " en " + NOMBRE_TEMA[tema], await pocoContraste(p));
          await ctx.close();
        }
        const ctx = await contexto({ extra: { colorScheme: tema, reducedMotion: "reduce" } });
        await supabase(ctx, (q) => basePanel(q, "consultorio", { plan: "premium" }));
        const p = await ctx.newPage(); await sesionPanel(p);
        await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await pausa(p, 1200);
        anotar(malos, "el panel en " + NOMBRE_TEMA[tema], await pocoContraste(p));
        await ctx.close();
      }
      revisar(malos);
    },
  },
  ...PLANTILLAS.map((id) => ({
    nombre: "Contraste del texto en «" + id + "»: en claro, en oscuro, con cada tema guardado y con la hoja abierta",
    async fn(base) {
      const malos = [], hoja = HOJAS[id];
      let temas = [], fijo = false;
      for (const tema of ["light", "dark"]) {
        // Si el primer tema de la plantilla dice si es claro u oscuro, el teléfono no lo cambia: basta una vez
        if (tema === "dark" && fijo) break;
        const ctx = await contexto({ extra: { colorScheme: tema, reducedMotion: "reduce" } });
        await supabase(ctx, () => ({ body: [] }));
        const p = await ctx.newPage();
        await p.goto(base + "/t/" + id + "/", { waitUntil: "networkidle" }); await pausa(p, 500);
        if (tema === "light") {
          const info = await p.evaluate(() => { const t = (EU.plantilla && EU.plantilla.temas) || []; return { ids: t.map((x) => x.id), fijo: !!(t[0] && t[0].modo) }; });
          temas = info.ids; fijo = info.fijo;
        }
        // En claro se miden también los otros temas guardados (cada uno trae su modo); en oscuro, el de siempre
        const variantes = [null].concat(tema === "light" ? temas.slice(1) : []);
        const donde = (preset) => (preset ? "el tema «" + preset + "»" : "el tema de siempre en " + NOMBRE_TEMA[tema]);
        for (const preset of variantes) {
          if (preset) await aplicarTema(p, preset);
          anotar(malos, donde(preset) + ", la página", await pocoContraste(p));
        }
        if (hoja) {
          await aplicarTema(p, null);
          await hoja.abrir(p); await pausa(p, 600);
          if (!(await p.locator(hoja.abierta).first().isVisible().catch(() => false))) malos.push("en " + NOMBRE_TEMA[tema] + " no se abrió la hoja (" + hoja.abierta + ")");
          else for (const paso of hoja.paso2 ? [1, 2] : [1]) {
            if (paso === 2) { await aplicarTema(p, null); await hoja.paso2(p); await pausa(p, 500); }
            for (const preset of variantes) {
              await aplicarTema(p, preset);
              anotar(malos, donde(preset) + ", la hoja" + (paso === 2 ? " (segundo paso)" : ""), await pocoContraste(p, hoja.abierta));
            }
          }
        }
        await ctx.close();
      }
      revisar(malos);
    },
  })),
];
