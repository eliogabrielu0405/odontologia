/* La mesa: portada de platos insignia (ver core/mesa.css).
   EU.mesa(seccion, {
     platos: [{ id, nombre, linea, detalles: [], foto, recorte, ing: [ids], disponible }],
     aro: "TEXTO DEL BORDE", titulo: "Platos insignia",
     precio(plato) -> { grande, chico },   // cómo se escribe el precio (Bs y referencia en $)
     alPedir(plato), sonido() -> bool
   }) -> { irA(i), refrescar() }
   Por qué no se traba: el desplazamiento lo hace el navegador, la escena va fija con position:sticky
   y un solo requestAnimationFrame mueve con transform los platos que se ven (como mucho tres), solo
   mientras la portada está en pantalla y algo cambió. Los ingredientes flotan con CSS. */
(function () {
  "use strict";
  const EU = (window.EU = window.EU || {});
  const ING = "/core/img/ingredientes/";
  // Biblioteca de ingredientes que flotan junto al plato (está en catalogos.js para que el panel la ofrezca)
  EU.INGREDIENTES = (window.EU_CATALOGOS && window.EU_CATALOGOS.ingredientes) || [];
  const HAY = new Set(EU.INGREDIENTES.map((x) => x.id));
  // Dónde se ponen alrededor del plato (en % del plato) y cuánto se adelantan al moverse
  // (nunca debajo del plato, que ahí va el texto)
  const SITIOS = [
    { x: -4, y: 16, t: 25, k: .5, dur: 7.5 }, { x: 104, y: 10, t: 23, k: -.35, dur: 8.5 },
    { x: -2, y: 74, t: 20, k: -.55, dur: 6.5 }, { x: 102, y: 70, t: 21, k: .4, dur: 9 },
  ];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nombreHTML = (n) => {
    const p = String(n || "").trim().split(/\s+/);
    if (p.length < 2) return esc(n);
    const ult = p.pop();
    return esc(p.join(" ")) + " <em>" + esc(ult) + "</em>";
  };
  const reducido = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* Un clic suave (sin archivo de audio). El navegador solo deja sonar después de que la persona tocó
     algo en la página; antes, no suena y no pasa nada. */
  let ctxAudio = null;
  EU.tic = function (alto) {
    try {
      ctxAudio = ctxAudio || new (window.AudioContext || window.webkitAudioContext)();
      if (ctxAudio.state === "suspended") ctxAudio.resume();
      const t = ctxAudio.currentTime, o = ctxAudio.createOscillator(), g = ctxAudio.createGain(), f = alto || 880;
      o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + .09);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.06, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + .14);
      o.connect(g).connect(ctxAudio.destination); o.start(t); o.stop(t + .15);
    } catch (_) { /* sin sonido */ }
  };

  EU.mesa = function (sec, op) {
    const tr = (x) => (EU.t ? EU.t(x) : x); // los textos de fábrica en el idioma de quien visita
    const platos = (op.platos || []).filter((p) => p && p.foto).slice(0, 8);
    const N = platos.length;
    if (!N) { sec.hidden = true; return { irA() {}, refrescar() {} }; }
    sec.classList.add("mesa");
    sec.style.setProperty("--n", N);
    const aro = String(op.aro || "").trim().toUpperCase();
    const textoAro = aro ? Array(Math.max(2, Math.ceil(170 / (aro.length + 5)))).fill(aro).join("  ·  ") + "  ·  " : "";

    sec.innerHTML =
      platos.map((_, i) => `<span class="mesa-marca" style="top:calc(${i} * var(--tramo))" aria-hidden="true"></span>`).join("") +
      `<div class="mesa-fija">
        <div class="mesa-tabla" aria-hidden="true"></div>
        ${textoAro ? `<svg class="mesa-aro" viewBox="0 0 1000 1000" aria-hidden="true"><defs><path id="mesa-circulo" d="M500,500 m-462,0 a462,462 0 1,1 924,0 a462,462 0 1,1 -924,0"/></defs><text><textPath href="#mesa-circulo" textLength="2890" lengthAdjust="spacing">${esc(textoAro)}</textPath></text></svg>` : ""}
        <div class="mesa-escena">${platos.map((p, i) => `<figure class="mesa-plato${p.recorte ? " recorte" : ""}${p.sinLoza ? " sin-loza" : ""}" data-i="${i}" aria-hidden="${i ? "true" : "false"}">
          <div class="mesa-loza"></div>
          <img class="mesa-comida" alt="${esc(p.nombre)}" decoding="async" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} src="${esc(p.foto)}" draggable="false">
          ${(p.ing || []).filter((id) => HAY.has(id)).slice(0, 4).map((id, k) => { const s = SITIOS[k]; return `<span class="mesa-ing" data-k="${s.k}" style="--x:${s.x}%;--y:${s.y}%;--t:${s.t}%;--dur:${s.dur}s;--retraso:-${k * 1.7}s"><img src="${ING + id}.webp" alt="" decoding="async" loading="lazy" draggable="false"></span>`; }).join("")}
        </figure>`).join("")}</div>
        ${N > 1 ? `<div class="mesa-puntos" role="group" aria-label="${esc(tr(op.titulo || "Platos"))}">${platos.map((p, i) => `<button type="button" data-ir="${i}" aria-label="${esc(p.nombre)}"></button>`).join("")}</div>` : ""}
        <div class="mesa-info" aria-live="polite">
          <p class="mesa-cont"><span class="num">01</span><span class="mesa-barra"><i></i></span><span>${String(N).padStart(2, "0")}</span><span class="t">· ${esc(tr(op.titulo || "Platos insignia"))}</span></p>
          <div class="mesa-txt"></div>
        </div>
      </div>`;

    const fija = sec.querySelector(".mesa-fija");
    const figs = [...sec.querySelectorAll(".mesa-plato")];
    const ings = figs.map((f) => [...f.querySelectorAll(".mesa-ing")].map((el) => ({ el, k: Number(el.dataset.k) || 0 })));
    const svgAro = sec.querySelector(".mesa-aro");
    const puntos = [...sec.querySelectorAll("[data-ir]")];
    const txt = sec.querySelector(".mesa-txt"), num = sec.querySelector(".mesa-cont .num"), barra = sec.querySelector(".mesa-barra");
    let tramo = 1, ancho = 1, pd = 1, arriba = 0, ancha = false, objetivo = 0, visto = 0, actual = -1, raf = 0, enPantalla = true;

    const medir = () => {
      tramo = sec.querySelector(".mesa-marca:nth-of-type(2)") ? sec.querySelector(".mesa-marca:nth-of-type(2)").offsetTop : fija.offsetHeight;
      ancho = fija.clientWidth;
      pd = figs[0].offsetWidth;
      arriba = parseFloat(getComputedStyle(fija).top) || 0; // la escena se queda fija a esta altura
      ancha = !!(window.matchMedia && matchMedia("(min-width:900px)").matches); // texto a la izquierda, platos a la derecha
    };
    const leer = () => {
      const top = sec.getBoundingClientRect().top;
      objetivo = Math.min(N - 1, Math.max(0, (arriba - top) / Math.max(1, tramo)));
    };

    function pintarTexto(i) {
      const p = platos[i];
      const pr = op.precio ? op.precio(p) : { grande: "", chico: "" };
      txt.innerHTML = `<div class="cambia"><h2 class="mesa-nombre">${nombreHTML(p.nombre)}</h2>
        <p class="mesa-linea">${esc(p.linea || "")}</p>
        ${(p.detalles || []).length ? `<ul class="mesa-chips">${p.detalles.slice(0, 4).map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}
        <div class="mesa-pie"><p class="mesa-precio"><b>${esc(pr.grande)}</b>${pr.chico ? `<small>${esc(pr.chico)}</small>` : ""}</p>
        <button class="mesa-pedir" type="button" data-pedir="${esc(p.id)}"${p.disponible === false ? " disabled" : ""} data-eu-boton>${esc(tr(p.disponible === false ? (op.textoAgotado || "Agotado") : (op.textoPedir || "Pedir plato")))}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></button></div></div>`;
      num.textContent = String(i + 1).padStart(2, "0");
      puntos.forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
      figs.forEach((f, k) => f.setAttribute("aria-hidden", String(k !== i)));
    }

    const tic = () => { if (op.sonido && op.sonido()) EU.tic(); };

    function cuadro() {
      raf = 0;
      const suave = reducido() ? 1 : 0.22;
      visto += (objetivo - visto) * suave;
      if (Math.abs(objetivo - visto) < 0.0015) visto = objetivo;
      const paso = Math.min(ancho * 0.86, pd * 1.25 + 80);
      for (let i = 0; i < N; i++) {
        const d = i - visto, a = Math.abs(d), f = figs[i];
        if (a > 1.6) { if (f.style.visibility !== "hidden") f.style.visibility = "hidden"; continue; }
        if (f.style.visibility) f.style.visibility = "";
        // Teléfono: los platos pasan de derecha a izquierda. Computadora: suben por su columna, sin cruzar el texto.
        const x = ancha ? d * d * pd * 0.22 : d * paso, y = ancha ? d * pd * 1.1 : d * d * pd * 0.12, giro = d * (ancha ? 40 : 32), sc = 1 - Math.min(a, 1.4) * 0.16;
        f.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${giro.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        f.style.opacity = a > 1.15 ? Math.max(0, (1.6 - a) / 0.45).toFixed(3) : "1";
        for (const g of ings[i]) {
          const u = d * g.k * pd * 0.5, v = a * g.k * pd * -0.2;
          g.el.style.transform = `translate3d(${(ancha ? v : u).toFixed(1)}px,${(ancha ? u : v).toFixed(1)}px,0) rotate(${(-giro * 0.6).toFixed(2)}deg)`;
        }
      }
      if (svgAro) svgAro.style.setProperty("--giro", (-visto * 22).toFixed(2) + "deg");
      barra.style.setProperty("--avance", N > 1 ? (visto / (N - 1)).toFixed(3) : "1");
      const i = Math.round(objetivo);
      if (i !== actual) { if (actual !== -1) tic(); actual = i; pintarTexto(i); }
      if (visto !== objetivo && enPantalla) raf = requestAnimationFrame(cuadro);
    }
    const pedir = () => { if (!raf && enPantalla) raf = requestAnimationFrame(cuadro); };
    const alMover = () => { leer(); pedir(); };

    const irA = (i) => {
      i = Math.max(0, Math.min(N - 1, i));
      const y = window.scrollY + sec.getBoundingClientRect().top - arriba + i * tramo;
      window.scrollTo({ top: y, behavior: reducido() ? "auto" : "smooth" });
    };

    // Deslizar el plato de lado también cambia de plato; hacia arriba y abajo es el desplazamiento normal
    let ini = null;
    const escena = sec.querySelector(".mesa-escena");
    escena.addEventListener("pointerdown", (e) => { ini = { x: e.clientX, y: e.clientY }; }, { passive: true });
    escena.addEventListener("pointerup", (e) => {
      if (!ini) return;
      const dx = e.clientX - ini.x, dy = e.clientY - ini.y; ini = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) irA(Math.round(objetivo) + (dx < 0 ? 1 : -1));
    }, { passive: true });
    escena.addEventListener("pointercancel", () => { ini = null; }, { passive: true });
    puntos.forEach((b) => b.addEventListener("click", () => irA(Number(b.dataset.ir))));
    sec.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pedir]");
      if (b && op.alPedir) op.alPedir(platos.find((p) => String(p.id) === b.dataset.pedir));
    });
    sec.addEventListener("keydown", (e) => {
      if (!e.target.closest(".mesa-puntos")) return;
      if (e.key === "ArrowRight") { irA(actual + 1); e.preventDefault(); }
      if (e.key === "ArrowLeft") { irA(actual - 1); e.preventDefault(); }
    });

    // Solo trabaja mientras la portada se ve; los ingredientes dejan de flotar cuando no
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => {
        enPantalla = es[0].isIntersecting;
        sec.classList.toggle("quieta", !enPantalla);
        if (enPantalla) alMover();
      }).observe(sec);
    }
    addEventListener("scroll", alMover, { passive: true });
    addEventListener("resize", () => { medir(); alMover(); });
    medir(); leer(); visto = objetivo; cuadro();
    // Los demás platos se piden cuando la página ya cargó, para no competir con lo de arriba
    const resto = () => figs.forEach((f) => f.querySelectorAll('img[loading="lazy"]').forEach((im) => { im.loading = "eager"; }));
    if (document.readyState === "complete") setTimeout(resto, 300); else addEventListener("load", () => setTimeout(resto, 300), { once: true });

    return { irA, refrescar: () => { if (actual >= 0) pintarTexto(actual); }, medir: () => { medir(); alMover(); } };
  };

  /* La mesa en las otras plantillas de comida (burgers, delicias, sushi…). Se prende en el panel
     (Apariencia → «Mesa giratoria») y pasan los productos marcados como insignia; si no marcaron
     ninguno, los primeros cinco con foto. Cada plantilla le pone sus colores con las variables --m-*.
     EU.mesaEnPlantilla({ sitio, productos, antes, ocultar: [elementos], cabecera, sePuede(p), alPedir(p), precio(p) }) */
  EU.mesaEnPlantilla = function (op) {
    const c = op.sitio.c || {}, P = c.portada || {}, n = c.negocio || {};
    if (!P.mesa || !op.antes) return null;
    const foto = (p) => EU.url(p.fotoMesa) || EU.url(p.foto);
    const todos = (op.productos || []).filter((p) => p && foto(p));
    let lista = todos.filter((p) => p.insignia);
    if (!lista.length) lista = todos.filter((p) => !p.agotado).slice(0, 5);
    if (!lista.length) return null;

    const sec = document.createElement("section");
    sec.className = "mesa-tpl";
    sec.id = "mesa";
    sec.setAttribute("aria-label", P.titulo || "Platos insignia");
    op.antes.parentNode.insertBefore(sec, op.antes);
    (op.ocultar || []).forEach((el) => { if (el) el.hidden = true; });

    // La escena se queda fija justo debajo de la barra de arriba de la plantilla (si la barra va fija)
    const cab = op.cabecera;
    const ajustar = () => sec.style.setProperty("--cab", (cab && getComputedStyle(cab).position === "sticky" ? cab.offsetHeight : 0) + "px");
    ajustar();

    const sePuede = op.sePuede || ((p) => !p.agotado && p.precio > 0);
    const precio = op.precio || ((p) => (p.precio > 0
      ? { grande: EU.usd(p.precio), chico: EU.tasa() > 0 ? EU.bs(p.precio) : "" }
      : { grande: "Por confirmar", chico: "" }));
    const mesa = EU.mesa(sec, {
      platos: lista.map((p) => ({
        id: p.id, nombre: p.nombre, linea: p.linea || p.etiqueta || p.nota || "",
        detalles: String(p.detalles || "").split(",").map((d) => d.trim()).filter(Boolean),
        foto: foto(p), ing: Array.isArray(p.ing) ? p.ing : [], disponible: sePuede(p), _p: p,
      })),
      aro: String(P.aro || "").trim() || [op.sitio.nombre, n.ciudad || n.eslogan].filter(Boolean).join(" · "),
      titulo: P.titulo || "Platos insignia",
      precio: (x) => precio(x._p),
      textoPedir: "Agregar", textoAgotado: "Agotado hoy",
      alPedir: (x) => { if (x && op.alPedir) op.alPedir(x._p, sec.querySelector("[data-pedir]")); },
    });

    // Mientras la mesa ocupa la pantalla, la barra del pedido de la plantilla se aparta para no tapar «Pedir»
    const raiz = document.documentElement;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => raiz.classList.toggle("mesa-a-la-vista", es[0].isIntersecting), { rootMargin: "0px 0px -35% 0px" }).observe(sec);
    }
    if (cab && "ResizeObserver" in window) new ResizeObserver(() => { ajustar(); mesa.medir(); }).observe(cab);
    // La tasa del BCV puede llegar un momento después: entonces aparece el precio en bolívares
    let tasaVista = EU.tasa();
    const vigilar = setInterval(() => { if (EU.tasa() !== tasaVista) { tasaVista = EU.tasa(); mesa.refrescar(); } }, 1500);
    setTimeout(() => clearInterval(vigilar), 15000);
    return mesa;
  };
})();
