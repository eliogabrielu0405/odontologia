/* Arma el video final: portada, 7 escenas con letreros y cierre. 1080x1920, 30 fps, sin audio (la voz la pone la dueña). */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const D = __dirname, OUT = path.join(D, "armado"); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
const E = JSON.parse(fs.readFileSync(path.join(D, "escenas.json"), "utf8"));
const ORDEN = ["portada", "registro", "panel", "apariencia", "compartir", "cliente", "ventas"];
const LOGO = fs.readFileSync(path.join(D, "logo.svg"), "utf8");
const ff = (args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);
const FUNDIDO = 0.35, INTRO = 3.2, CIERRE = 5.5;

const BASE = `<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&display=block" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;background:transparent;overflow:hidden}
body{font-family:"Atkinson Hyperlegible",sans-serif;color:#fff}
.marca{display:flex;align-items:center;gap:14px;font:800 34px/1 "Bricolage Grotesque",sans-serif;letter-spacing:-.01em}.marca svg{width:46px;height:46px;border-radius:11px}
h1{font:800 64px/1.04 "Bricolage Grotesque",sans-serif;letter-spacing:-.02em;text-wrap:balance}
.sub{font-size:36px;line-height:1.25;color:#BFE3E6;text-wrap:balance}</style>`;

function letreroHTML(titulo, sub) {
  // Fondo de marca con la ventana del teléfono transparente (864x1560 en x=108, y=330)
  return BASE + `<style>.capa{position:absolute;inset:0}
  .marco{position:absolute;left:96px;top:318px;width:888px;height:1584px;border-radius:62px;box-shadow:0 0 0 2000px #0E3B43;border:12px solid #071F24}
  .tope{position:absolute;left:64px;right:64px;top:44px;display:grid;gap:18px}
  .num{display:inline-grid;place-items:center;min-width:64px;height:64px;padding:0 14px;border-radius:32px;background:#FF7A59;color:#2A0E06;font:800 38px/1 "Bricolage Grotesque";margin-right:16px;vertical-align:6px}</style>
  <div class="capa"><div class="marco"></div><div class="tope"><div class="marca">${LOGO}tiendo</div>
  <h1>${titulo}</h1><p class="sub">${sub}</p></div></div>`;
}
const tarjeta = (html) => BASE + `<style>body{background:#0E3B43;display:grid;place-items:center;text-align:center}
.c{display:grid;gap:34px;justify-items:center;padding:0 90px}.c svg{width:220px;height:220px;border-radius:48px}
.precio{display:grid;gap:14px;margin-top:10px;padding:34px 44px;border-radius:36px;background:#123F48;border:2px solid #24606B}
.precio b{font:800 52px/1.1 "Bricolage Grotesque"}.url{font:800 72px/1 "Bricolage Grotesque";color:#FF7A59;letter-spacing:-.02em}</style><div class="c">${html}</div>`;

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  async function png(html, archivo) { await p.setContent(html, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: archivo, omitBackground: true }); }
  const titulo = (t) => { const m = /^(\d+)\.\s*(.*)$/.exec(t); return m ? `<span class="num">${m[1]}</span>${m[2]}` : t; };

  const segs = [];
  // Portada del video
  await png(tarjeta(`${LOGO}<h1 style="font-size:96px">Cómo usar Tiendo</h1><p class="sub" style="font-size:44px">Tu página con pedidos por WhatsApp, paso a paso</p>`), path.join(OUT, "intro.png"));
  ff(["-loop", "1", "-t", String(INTRO), "-i", path.join(OUT, "intro.png"), "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "16", path.join(OUT, "s00.mp4")]);
  segs.push({ f: path.join(OUT, "s00.mp4"), d: INTRO, nombre: "intro", letreros: [{ t: 0, texto: "Cómo usar Tiendo", sub: "Tu página con pedidos por WhatsApp, paso a paso" }] });

  for (const [i, n] of ORDEN.entries()) {
    const e = E[n], L = e.letreros, dur = e.dura;
    const ins = ["-i", e.archivo]; let filtro = `[0:v]pad=1080:1920:108:330:color=#0E3B43,setsar=1[v0]`; let ult = "v0";
    for (const [k, l] of L.entries()) {
      const f = path.join(OUT, `l${i}_${k}.png`); await png(letreroHTML(titulo(l.texto), l.sub), f);
      ins.push("-loop", "1", "-t", String(dur), "-i", f);
      const a = k === 0 ? 0 : l.t, z = L[k + 1] ? L[k + 1].t : dur + 1;
      filtro += `;[${ult}][${k + 1}:v]overlay=0:0:enable='between(t,${a.toFixed(3)},${(z - 0.001).toFixed(3)})'[v${k + 1}]`; ult = "v" + (k + 1);
    }
    const sal = path.join(OUT, `s${String(i + 1).padStart(2, "0")}.mp4`);
    ff([...ins, "-filter_complex", filtro, "-map", `[${ult}]`, "-t", dur.toFixed(3), "-r", "30", "-pix_fmt", "yuv420p", "-c:v", "libx264", "-crf", "17", sal]);
    segs.push({ f: sal, d: dur, nombre: n, letreros: L });
  }
  // Cierre
  await png(tarjeta(`${LOGO}<h1 style="font-size:92px">Pruébala 15 días gratis</h1><p class="sub" style="font-size:44px">Sin tarjeta. Tu página queda lista hoy.</p>
    <div class="precio"><b>Básico $12 al mes</b><b>Premium $20 al mes</b><p class="sub" style="font-size:32px">Precios de lanzamiento hasta marzo de 2027</p></div><p class="url">www.tiendo.store</p>`), path.join(OUT, "cierre.png"));
  ff(["-loop", "1", "-t", String(CIERRE), "-i", path.join(OUT, "cierre.png"), "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-crf", "16", path.join(OUT, "s99.mp4")]);
  segs.push({ f: path.join(OUT, "s99.mp4"), d: CIERRE, nombre: "cierre", letreros: [{ t: 0, texto: "Pruébala 15 días gratis", sub: "Básico $12 · Premium $20 al mes · www.tiendo.store" }] });
  await b.close();

  // Unir con fundidos cortos
  const ins = segs.flatMap((s) => ["-i", s.f]); let filtro = "", prev = "0:v", t = segs[0].d;
  const inicios = [0];
  for (let k = 1; k < segs.length; k++) {
    const off = t - FUNDIDO; inicios.push(off);
    filtro += `${k > 1 ? ";" : ""}[${prev}][${k}:v]xfade=transition=fade:duration=${FUNDIDO}:offset=${off.toFixed(3)}[x${k}]`; prev = "x" + k; t = off + segs[k].d;
  }
  const final = path.join(D, "tiendo-como-usar.mp4");
  ff([...ins, "-filter_complex", filtro + `;[${prev}]format=yuv420p[fin]`, "-map", "[fin]", "-r", "30", "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-movflags", "+faststart", final].map((x) => x));
  // Guion con tiempos para grabar la voz
  const mmss = (s) => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return m + ":" + r.toFixed(1).padStart(4, "0"); };
  const filas = [];
  segs.forEach((s, k) => s.letreros.forEach((l, j) => { const a = inicios[k] + (j === 0 ? 0 : l.t), z = s.letreros[j + 1] ? inicios[k] + s.letreros[j + 1].t : (segs[k + 1] ? inicios[k + 1] : t); filas.push({ a, z, l }); }));
  fs.writeFileSync(path.join(D, "tiempos.json"), JSON.stringify({ total: t, filas }, null, 1));
  console.log("listo", final, t.toFixed(1) + " s");
})();
