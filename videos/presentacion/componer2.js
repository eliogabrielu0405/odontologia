/* Video de presentación sincronizado con la voz (voz/voz.mp3, sin cortes). 1080x1920, 30 fps. */
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const { chromium } = require("playwright");
const D = __dirname, OUT = path.join(D, "armado2"); fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
const E = JSON.parse(fs.readFileSync(path.join(D, "escenas2.json"), "utf8"));
const LOGO = fs.readFileSync(path.join(D, "logo.svg"), "utf8");
const ff = (a) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...a]);
const FPS = 30, FIN = 139.2;

// Línea de tiempo según la voz (segundos)
const TPL = [["arepera", 35.8], ["pizzeria", 36.54], ["burgers", 37.36], ["sushi", 38.56], ["delicias", 39.18], ["restaurante", 39.92], ["panaderia", 40.74], ["bodegon", 42.86], ["farmacia", 43.6], ["licoreria", 44.34], ["boutique", 45.16], ["repuestos", 45.88], ["lavadoras", 47.32], ["barberia", 50.18], ["salon", 50.88], ["unas", 52.08], ["maquillaje", 52.62], ["consultorio", 53.26]];
const PLAN = [["intro", 0], ["inicio", 19.35], ["mosaico", 31.0], ...TPL.map(([id, t]) => ["tpl-" + id, t]), ["registro", 57.0], ["panel", 67.1], ["apariencia", 75.2], ["compartir", 98.85], ["cliente", 106.0], ["ventas", 121.6], ["cierre", 128.1]];

const BASE = `<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&family=Inter:wght@800&display=block" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1920px;background:transparent;overflow:hidden}body{font-family:"Atkinson Hyperlegible",sans-serif;color:#fff}
.marca{justify-self:start;display:flex;align-items:center;gap:10px;padding:6px 20px 6px 8px;border-radius:999px;background:#fff;color:#1C252E;font:800 34px/1 Inter,sans-serif;letter-spacing:-.03em}.marca svg{width:auto;height:54px}
h1{font:800 64px/1.04 "Bricolage Grotesque",sans-serif;letter-spacing:-.02em;text-wrap:balance}.sub{font-size:36px;line-height:1.25;color:#D5DCE3;text-wrap:balance}
.marco{position:absolute;left:96px;top:318px;width:888px;height:1584px;border-radius:62px;box-shadow:0 0 0 2000px #1C252E;border:12px solid #10161B}
.tope{position:absolute;left:64px;right:64px;top:44px;display:grid;gap:16px}
.grupo{display:inline-block;padding:6px 18px;border-radius:999px;font:700 30px/1.3 "Atkinson Hyperlegible";margin-left:14px;vertical-align:10px}
.cinta{position:absolute;left:0;right:0;top:0;height:12px;background:linear-gradient(90deg,#FFCC00 0 33.3%,#00247D 0 66.6%,#CF142B 0)}</style>`;
const COLOR = { Comida: "background:#FEB703;color:#1C252E", Tiendas: "background:#fff;color:#1C252E", "Con citas": "background:#1C252E;color:#FEB703;box-shadow:inset 0 0 0 3px #FEB703" };
const letrero = (t, sub, tpl) => BASE + `<div class="cinta"></div><div class="marco"></div><div class="tope"><div class="marca">${LOGO}Tiendo</div>` +
  (tpl ? `<h1 style="font-size:84px">${t}<span class="grupo" style="${COLOR[sub]}">${sub}</span></h1>` : `<h1>${t}</h1><p class="sub">${sub}</p>`) + `</div>`;

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const png = async (html, f) => { await p.setContent(html, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(100); await p.screenshot({ path: f, omitBackground: true }); };
  const lista = [];
  for (const [k, [n, t0]] of PLAN.entries()) {
    const t1 = PLAN[k + 1] ? PLAN[k + 1][1] : FIN;
    const frames = Math.round(t1 * FPS) - Math.round(t0 * FPS), T = frames / FPS;
    const e = E[n]; if (!e) throw new Error("falta escena " + n);
    const esTpl = n.startsWith("tpl-"), desde = esTpl ? 0.35 : 0;
    const F = e.dura - desde;
    const maxV = e.completa ? 1.12 : esTpl ? 1 : 1.6;
    const v = Math.min(Math.max(F / T, 1), maxV);
    const ins = ["-ss", desde.toFixed(2), "-i", e.archivo];
    let f = `[0:v]setpts=(PTS-STARTPTS)/${v.toFixed(4)},fps=${FPS},tpad=stop_mode=clone:stop_duration=${T + 1}`;
    f += e.completa ? `,scale=1080:1920,setsar=1[v0]` : `,pad=1080:1920:108:330:color=#1C252E,setsar=1[v0]`;
    let ult = "v0";
    if (!e.completa) {
      const L = e.letreros || [];
      for (const [j, l] of L.entries()) {
        const img = path.join(OUT, `l${k}_${j}.png`); await png(letrero(l.texto, l.sub, esTpl), img);
        ins.push("-loop", "1", "-i", img);
        const a = j === 0 ? 0 : l.t / v, z = L[j + 1] ? L[j + 1].t / v : T + 5;
        f += `;[${ult}][${j + 1}:v]overlay=0:0:enable='between(t,${a.toFixed(3)},${(z - 0.001).toFixed(3)})'[v${j + 1}]`; ult = "v" + (j + 1);
      }
    }
    const sal = path.join(OUT, `s${String(k).padStart(2, "0")}.mp4`);
    ff([...ins, "-filter_complex", f, "-map", `[${ult}]`, "-frames:v", String(frames), "-r", String(FPS), "-pix_fmt", "yuv420p", "-c:v", "libx264", "-crf", "17", "-preset", "medium", sal]);
    lista.push(`file '${sal}'`);
    console.log(n.padEnd(16), t0.toFixed(2), "→", t1.toFixed(2), "vel", v.toFixed(2));
  }
  await b.close();
  fs.writeFileSync(path.join(OUT, "lista.txt"), lista.join("\n"));
  const mudo = path.join(OUT, "mudo.mp4");
  ff(["-f", "concat", "-safe", "0", "-i", path.join(OUT, "lista.txt"), "-c", "copy", mudo]);
  const final = path.join(D, "tiendo-presentacion.mp4");
  ff(["-i", mudo, "-i", path.join(D, "voz", "voz.mp3"), "-filter_complex", `[1:a]loudnorm=I=-15:TP=-1.5:LRA=9,apad,atrim=0:${FIN},afade=t=out:st=${FIN - 0.8}:d=0.8[a];[0:v]fade=t=in:st=0:d=0.4,fade=t=out:st=${FIN - 0.6}:d=0.6[v]`,
    "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", final]);
  console.log("listo", final);
})();
