/* La campanita del panel del dueño: las funciones nuevas y los premios que Tiendo escribe en su administrador
   (admin/novedades.js). El número es lo que no ha leído. Al abrirla se marca todo como leído, en la cuenta: si
   entra desde otro teléfono ya no le sale. En «Hoy» hay además una franja hasta que la abra.
   Datos: eu_novedades_mias y eu_novedades_vistas (sql/2026-12-23_novedades.sql). Si no contestan, la campanita
   queda sin número y el panel sigue igual.
   El panel la usa con EU.panelNovedades.boton(ctx), .cargar(ctx) y .franja(ctx), con ctx = { S, api, irA, hay }. */
(function () {
  "use strict";
  const EU = window.EU, h = EU.h, N = EU.novedades;
  const tr = (x) => (EU.t ? EU.t(x) : x);
  const f = (x, v) => tr(x).replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? "" : String(v[k])));
  const CAMPANA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 21.2a2.2 2.2 0 0 0 4 0"/></svg>';
  const FRESCO = 10 * 60000;
  let refs = null; // { boton, cuenta, franja } de la pantalla actual

  const lista = (S) => (S.nov && S.nov.cuenta === S.principal.id ? S.nov.lista : []);
  const nuevas = (S) => lista(S).filter((n) => n.nueva);

  function boton(ctx) {
    const cuenta = h("span", { class: "nov-cuenta", hidden: true, "aria-hidden": "true" });
    const b = h("button", { class: "nov-boton", type: "button", onclick: () => abrir(ctx) });
    b.innerHTML = CAMPANA;
    b.append(cuenta);
    refs = { boton: b, cuenta, franja: null };
    pintarNumero(ctx.S);
    return b;
  }
  function pintarNumero(S) {
    if (!refs) return;
    const n = nuevas(S).length, antes = refs.cuenta.textContent;
    refs.cuenta.textContent = n > 9 ? "9+" : n ? String(n) : "";
    refs.cuenta.hidden = !n;
    refs.boton.setAttribute("aria-label", !n ? tr("Novedades") : f(n === 1 ? "Novedades: 1 sin leer" : "Novedades: {n} sin leer", { n }));
    refs.boton.classList.toggle("con-nuevas", !!n && refs.cuenta.textContent !== antes);
  }

  async function cargar(ctx, quieto) {
    const S = ctx.S, cuenta = S.principal.id;
    if (quieto && S.nov && S.nov.cuenta === cuenta && Date.now() - S.nov.t < FRESCO) return;
    try {
      const r = await ctx.api.rpc("eu_novedades_mias", { p_sitio: S.sitio.id });
      if (!S.principal || S.principal.id !== cuenta) return;
      S.nov = { cuenta, t: Date.now(), lista: (Array.isArray(r) ? r : []).filter((n) => n && n.id && n.titulo) };
    } catch (_) { return; /* es un extra: el panel sigue igual */ }
    pintarNumero(S);
    if (refs && refs.franja) refs.franja.poner();
  }

  // A dónde lleva el botón: una sección que esta página sí tiene, o un enlace
  function accion(ctx, n, cerrar) {
    const a = String(n.boton || "");
    if (/^https:\/\//.test(a)) return h("a", { class: "btn btn-chico", href: a, target: "_blank", rel: "noopener" }, "Ver más");
    if (!a || !ctx.hay(a)) return null;
    return h("button", { class: "btn btn-chico", type: "button", onclick: () => { cerrar(); ctx.irA(a); } }, "Ir a verlo");
  }

  function abrir(ctx) {
    const S = ctx.S;
    const pintar = (m) => {
      const todas = lista(S);
      m.cuerpo.replaceChildren(todas.length
        ? h("div", { class: "nov-lista" }, todas.map((n) => N.tarjeta(n, { boton: accion(ctx, n, m.cerrar), encuesta: (nivel, mensaje, fin) => contestar(ctx, n, nivel, mensaje, fin) })))
        : h("div", { class: "nov-vacia" }, h("b", {}, "Todavía no hay novedades"), h("p", { class: "suave" }, "Aquí te avisamos de las funciones nuevas y de los premios que te damos.")));
    };
    EU.modal({ titulo: "Novedades de Tiendo", construir: (m) => { pintar(m); if (!S.nov) cargar(ctx).then(() => { if (m.d.open) { pintar(m); leidas(ctx); } }); } });
    leidas(ctx);
  }
  // La encuesta: se guarda y, cuando terminó de contestar, a Tiendo le llega un aviso al teléfono
  async function contestar(ctx, n, nivel, mensaje, fin) {
    const S = ctx.S, sitio = S.sitio.id;
    await ctx.api.rpc("eu_encuesta_responder", { p_id: n.id, p_sitio: sitio, p_nivel: nivel, p_mensaje: mensaje });
    if (S.nov) S.nov.lista = S.nov.lista.map((x) => (x.id === n.id ? Object.assign({}, x, { respuesta: { nivel, mensaje } }) : x));
    if (fin && window.EU_CONFIG.avisos) ctx.api.funcion("eu-avisos", { accion: "encuesta", encuesta: n.id, sitio }).catch(() => { /* sin aviso: igual sale en el administrador */ });
  }
  // Las marca leídas; en la lista abierta siguen con su «Nuevo» para que se vea cuáles eran
  function leidas(ctx) {
    const S = ctx.S, ids = nuevas(S).map((n) => n.id);
    if (!ids.length) return;
    S.nov.lista = S.nov.lista.map((n) => Object.assign({}, n, { nueva: false }));
    pintarNumero(S);
    if (refs && refs.franja) refs.franja.poner();
    ctx.api.rpc("eu_novedades_vistas", { p_sitio: S.sitio.id, p_ids: ids }).catch(() => { /* la próxima vez le vuelven a salir */ });
  }

  /* En «Hoy», mientras haya algo sin leer */
  function franja(ctx) {
    const S = ctx.S, caja = h("div", { class: "nov-franja", role: "status", hidden: true });
    const poner = () => {
      const l = nuevas(S);
      caja.hidden = !l.length;
      if (!l.length) return caja.replaceChildren();
      const n = l.find((x) => x.tipo === "premio") || l[0], premios = l.filter((x) => x.tipo === "premio").length;
      caja.classList.toggle("nov-premio", n.tipo === "premio");
      caja.replaceChildren(h("span", { class: "nov-emoji", "aria-hidden": "true", "data-no-traducir": "" }, N.emojiDe(n)),
        h("p", {}, h("span", {}, l.length === 1 ? (premios ? "Tienes un premio de Tiendo" : n.tipo === "encuesta" ? "Tiendo quiere saber de ti" : "Hay algo nuevo en Tiendo")
          : f(premios ? "Tienes {n} avisos de Tiendo, con premio" : "Hay {n} novedades en Tiendo", { n: l.length })), h("b", { "data-no-traducir": "" }, n.titulo)),
        h("button", { class: "btn btn-chico", type: "button", onclick: () => abrir(ctx) }, "Ver"));
    };
    if (refs) refs.franja = { poner };
    poner();
    return caja;
  }

  EU.panelNovedades = { boton, cargar, franja };
})();
