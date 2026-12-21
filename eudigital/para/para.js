/* Páginas de presentación (/para/<plantilla>/): la demo con el nombre del negocio, los capítulos del
   video y los precios de verdad (los mismos que la portada, desde eu_planes_publicos). */
(function () {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const plantilla = document.body.dataset.plantilla;

  // Ponle tu nombre: la demo se recarga con ?prueba=Nombre y el botón de registro lo lleva
  const marco = $("#pa-demo"), foto = $("#pa-demo-foto"), forma = $("#pa-nombre"), campo = $("#pa-nombre-campo");
  const crear = document.querySelectorAll("[data-crear]");
  const abrir = $("#pa-abrir");
  function demo(nombre) {
    const q = new URLSearchParams({ lang: "es" });
    if (nombre) q.set("prueba", nombre);
    const s = q.toString();
    return "/t/" + plantilla + "/" + (s ? "?" + s : "");
  }
  function cargar(nombre) {
    if (!marco) return;
    marco.classList.add("cargando");
    marco.hidden = false;
    marco.src = demo(nombre);
    if (abrir) abrir.href = demo(nombre);
    const reg = "/registro/?plantilla=" + plantilla + (nombre ? "&nombre=" + encodeURIComponent(nombre) : "");
    crear.forEach((a) => { a.href = reg; });
  }
  if (marco) {
    marco.addEventListener("load", () => { marco.classList.remove("cargando"); if (foto) foto.hidden = true; });
    // La demo de verdad se carga cuando la página ya está lista, para no frenar lo primero que se ve
    const empezar = () => cargar("");
    if (document.readyState === "complete") setTimeout(empezar, 300); else addEventListener("load", () => setTimeout(empezar, 300));
  }
  if (forma) forma.addEventListener("submit", (e) => {
    e.preventDefault();
    const n = campo.value.trim().slice(0, 40);
    cargar(n);
    if (matchMedia("(max-width: 899px)").matches) $(".pa-tel").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  // Capítulos del video: tocar uno lleva el video a ese momento; el que se está viendo queda marcado
  const video = $("#pa-video"), caps = [...document.querySelectorAll("[data-t]")];
  if (video && caps.length) {
    caps.forEach((b) => b.addEventListener("click", () => {
      video.currentTime = Number(b.dataset.t) || 0;
      const p = video.play(); if (p && p.catch) p.catch(() => {});
    }));
    const marcar = () => {
      const t = video.currentTime; let actual = null;
      caps.forEach((b) => { if (t + 0.25 >= Number(b.dataset.t)) actual = b; });
      caps.forEach((b) => b.setAttribute("aria-current", b === actual && (t > 0 || !video.paused) ? "true" : "false"));
    };
    video.addEventListener("timeupdate", marcar);
    video.addEventListener("seeked", marcar);
  }

  // Precios de verdad
  const C = window.EU_CONFIG || {}, base = String(C.supabaseUrl || "").replace(/\/+$/, "");
  function pintar(pl) {
    const P = window.EU && EU.planes; if (!P) return;
    document.querySelectorAll("[data-precio]").forEach((el) => { el.textContent = P.dinero(P.precio(pl, el.dataset.precio, "mensual")); });
    document.querySelectorAll("[data-dias]").forEach((el) => { el.textContent = String(pl.diasPrueba); });
  }
  if (window.EU && EU.planes) pintar(EU.planes.leer({}));
  if (base && window.EU && EU.planes) {
    fetch(base + "/rest/v1/rpc/eu_planes_publicos", {
      method: "POST", body: "{}",
      headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" },
    }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) pintar(EU.planes.leer(d)); }).catch(() => { /* quedan los de siempre */ });
  }
})();
