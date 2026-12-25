/* Novedades de Tiendo: cómo se ve un aviso (una función nueva o un premio). Lo usan la campanita del panel del
   dueño (panel/novedades.js) y la vista previa del administrador (admin/novedades.js), para que los dos muestren
   lo mismo. Los estilos están en core/panel.css. */
(function () {
  "use strict";
  const EU = window.EU, h = EU.h;
  const tr = (x) => (EU.t ? EU.t(x) : x);
  const f = (x, v) => tr(x).replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? "" : String(v[k])));
  const locale = () => (EU.idioma && EU.idioma !== "es" && EU.idiomaInfo ? EU.idiomaInfo.locale : "es-VE");
  // Una fecha sola («2027-01-12») o un momento, en el idioma del panel
  function dia(x, conAnio) {
    const solo = String(x).length === 10, d = new Date(solo ? x + "T12:00:00Z" : x);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(locale(), { day: "numeric", month: "long", year: conAnio ? "numeric" : undefined, timeZone: solo ? "UTC" : EU.zona });
  }
  const NOMBRES = { texto: ["1 texto", "{n} textos"], menu: ["1 lectura de menú", "{n} lecturas de menú"], colores: ["1 propuesta de colores", "{n} propuestas de colores"], foto: ["1 foto", "{n} fotos"] };
  // Lo que de verdad se le sumó a la cuenta, en palabras
  function regalos(premio) {
    const p = premio || {}, r = [];
    if (p.dias > 0) {
      const n = Number(p.dias);
      r.push(f(n === 1 ? "Te sumamos 1 día gratis." : "Te sumamos {n} días gratis.", { n }) + (p.vence ? " " + f("Tu fecha de corte pasó al {f}.", { f: dia(p.vence, true) }) : ""));
    }
    if (p.ia) {
      const partes = Object.keys(NOMBRES).filter((k) => Number(p.ia[k]) > 0).map((k) => f(NOMBRES[k][Number(p.ia[k]) === 1 ? 0 : 1], { n: Number(p.ia[k]) }));
      if (partes.length) r.push(f("Créditos de IA de más: {x}.", { x: partes.join(", ") }) + (p.ia.hasta ? " " + f("Valen hasta el {f}.", { f: dia(p.ia.hasta) }) : ""));
    }
    return r;
  }
  const emojiDe = (n) => n.emoji || (n.tipo === "premio" ? "🎁" : n.tipo === "encuesta" ? "💬" : "✨");
  // Lo que se puede contestar en una encuesta
  const NIVELES = [{ id: "mal", nombre: "Mal", emoji: "😞" }, { id: "regular", nombre: "Regular", emoji: "😐" }, { id: "bien", nombre: "Bien", emoji: "😊" }];
  /* La encuesta: tres caras y, con Mal o Regular, en qué se puede mejorar. enviar(nivel, mensaje, fin) la guarda; «fin» dice
     que ya terminó de contestar. Lo que toca se guarda de una vez: si cierra sin escribir, igual se sabe cómo le va.
     Sin «enviar» es la muestra del administrador. */
  function encuesta(n, enviar) {
    const caja = h("div", { class: "enc" });
    let ocupado = false;
    const botones = (elegido) => h("div", { class: "enc-niveles", role: "group", "aria-label": tr("¿Cómo te va?") }, NIVELES.map((x) =>
      h("button", { type: "button", class: "enc-nivel enc-" + x.id, "aria-pressed": String(x.id === elegido), disabled: !enviar, onclick: () => tocar(x.id) },
        h("span", { "aria-hidden": "true", "data-no-traducir": "" }, x.emoji), h("b", {}, x.nombre))));
    const error = () => h("p", { class: "error-campo", role: "alert", hidden: true });
    async function guardar(nivel, mensaje, fin, err) {
      if (ocupado) return false;
      ocupado = true; err.hidden = true;
      try { await enviar(nivel, mensaje, fin); n.respuesta = { nivel, mensaje }; return true; }
      catch (e) { err.textContent = tr(e.message); err.hidden = false; return false; }
      finally { ocupado = false; }
    }
    async function tocar(nivel) {
      const err = caja.querySelector(".error-campo"), antes = n.respuesta || {};
      const mensaje = nivel === "bien" ? "" : antes.mensaje || "";
      caja.querySelectorAll(".enc-nivel").forEach((b) => b.setAttribute("aria-pressed", String(b.classList.contains("enc-" + nivel))));
      if (await guardar(nivel, mensaje, nivel === "bien", err)) { if (nivel === "bien") gracias(); else preguntar(); }
      else if (!err.hidden) caja.querySelectorAll(".enc-nivel").forEach((b) => b.setAttribute("aria-pressed", String(b.classList.contains("enc-" + antes.nivel))));
    }
    function preguntar() {
      const r = n.respuesta, err = error(), id = "enc-" + n.id;
      const area = h("textarea", { class: "entrada", id, rows: 4, maxlength: 600, placeholder: tr("Cuéntanos qué te cuesta o qué te hace falta") });
      area.value = r.mensaje;
      const b = h("button", { class: "btn", type: "submit" }, "Enviar");
      caja.replaceChildren(botones(r.nivel), h("form", { class: "enc-mejorar", onsubmit: async (e) => {
        e.preventDefault();
        const t = area.value.trim();
        if (!t) { err.textContent = tr("Escribe en qué podemos mejorar."); err.hidden = false; area.focus(); return; }
        b.disabled = true;
        if (await guardar(n.respuesta.nivel, t, true, err)) gracias(); else b.disabled = false;
      } }, h("label", { for: id }, "¿En qué podemos mejorar?"), area, err, b));
      area.focus();
    }
    function gracias() {
      const x = NIVELES.find((y) => y.id === n.respuesta.nivel);
      caja.replaceChildren(h("div", { class: "enc-gracias", role: "status" }, h("p", {}, h("b", {}, "¡Gracias por contestar!")),
        h("p", { class: "suave" }, h("span", { "aria-hidden": "true", "data-no-traducir": "" }, x.emoji + " "), h("span", {}, x.nombre), n.respuesta.mensaje ? h("span", { "data-no-traducir": "" }, " · " + n.respuesta.mensaje) : null),
        h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => caja.replaceChildren(botones(n.respuesta.nivel), error()) }, "Cambiar mi respuesta")));
    }
    // Contestó Mal o Regular y cerró sin escribir: se le vuelve a preguntar
    if (enviar && n.respuesta && (n.respuesta.nivel === "bien" || n.respuesta.mensaje)) gracias();
    else if (enviar && n.respuesta) { preguntar(); caja.querySelector("textarea").blur(); }
    else caja.replaceChildren(botones(""), error());
    return caja;
  }

  // op.boton: el botón ya hecho (o null). op.encuesta: cómo se guarda lo que contesta, o null si es la muestra
  function tarjeta(n, op) {
    const premio = n.tipo === "premio", dado = regalos(n.premio), nivel = (op && op.nivel) || "h3";
    return h("article", { class: "nov" + (premio ? " nov-premio" : "") + (n.nueva ? " nov-nueva" : "") },
      h("span", { class: "nov-emoji", "aria-hidden": "true", "data-no-traducir": "" }, emojiDe(n)),
      h("div", { class: "nov-cuerpo" },
        h("p", { class: "nov-arriba" }, h("span", {}, premio ? "Premio" : n.tipo === "encuesta" ? "Encuesta" : "Novedad"), n.publicado ? h("time", { datetime: n.publicado, "data-no-traducir": "" }, dia(n.publicado)) : null,
          n.nueva ? h("span", { class: "nov-marca" }, "Nuevo") : null),
        h(nivel, { "data-no-traducir": "" }, n.titulo || ""),
        n.texto ? h("p", { class: "nov-texto", "data-no-traducir": "" }, n.texto) : null,
        dado.length ? h("p", { class: "nov-dado" }, dado.map((x) => h("span", {}, x))) : null,
        n.tipo === "encuesta" && op && op.encuesta !== undefined ? encuesta(n, op.encuesta) : null,
        op && op.boton ? h("div", { class: "acciones" }, op.boton) : null));
  }

  EU.novedades = { tarjeta, regalos, emojiDe, dia, NIVELES };
})();
