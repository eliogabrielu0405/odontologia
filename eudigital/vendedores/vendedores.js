/* La página del vendedor (www.tiendo.store/vendedores/): escribe el código que le dio el dueño y ve sus ventas del
   mes, lo que lleva de comisión y sus enlaces. No hay nada que se pueda cambiar: la única función que usa es
   eu_vendedor_ver (sql/2026-12-22b_vendedores.sql), que solo lee y nunca trae datos de clientes ni de otros
   vendedores. El código queda en este teléfono hasta que toca «Salir». */
(function () {
  "use strict";
  const EU = window.EU, h = EU.h, app = document.getElementById("app");
  const api = EU.crearApi({ llave: "eu:vendedor-mira", almacen: "sesion" }); // sin sesión: entra con el código
  const LLAVE = "eu:vendedor-codigo";
  const tr = (x) => (EU.t ? EU.t(x) : x);
  const f = (x, v) => tr(x).replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? "" : String(v[k])));
  const locale = () => (EU.idioma && EU.idioma !== "es" && EU.idiomaInfo ? EU.idiomaInfo.locale : "es-VE");
  const dinero = (n) => EU.usd(Number(n) || 0);
  const pct = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace(".", ",") + "%";
  const dia = (iso) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short", timeZone: EU.zona });
  const moverMes = (m, n) => { const d = new Date(m + "-01T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
  const nombreMes = (m) => new Date(m + "-15T12:00:00Z").toLocaleDateString(locale(), { month: "long", year: "numeric", timeZone: "UTC" });
  const CANALES = { ig: "Instagram", fb: "Facebook", tt: "TikTok", wa: "WhatsApp" };
  const limpio = (c) => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  const conGuion = (c) => (c.length > 4 ? c.slice(0, 4) + "-" + c.slice(4) : c);
  const memoria = {
    leer() { try { return limpio(localStorage.getItem(LLAVE)); } catch (_) { return ""; } },
    poner(c) { try { if (c) localStorage.setItem(LLAVE, c); else localStorage.removeItem(LLAVE); } catch (_) { /* sin almacenamiento */ } },
  };
  let codigo = "", mes = null, turno = 0;

  const ver = (m) => api.rpc("eu_vendedor_ver", { p_codigo: codigo, p_mes: m || null });
  const cabecera = () => h("header", { class: "vd-cab" }, h("div", { class: "marca-eu" }, h("img", { src: "/img/favicon.svg", alt: "", width: 34, height: 34 }), "Tiendo"), EU.selectorIdiomas ? EU.selectorIdiomas() : null);
  const pantalla = (...n) => app.replaceChildren(h("div", { class: "vd" }, cabecera(), h("main", { class: "vd-main" }, n)));

  /* ---------- Entrar ---------- */
  function entrar(aviso) {
    const inp = h("input", { class: "entrada codigo-entrada", id: "codigo", type: "text", maxlength: 12, autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "XXXX-XXXX", value: conGuion(codigo), "aria-describedby": "codigo-ayuda" });
    const error = h("p", { class: "error-campo", role: "alert", hidden: !aviso }, aviso || "");
    const b = h("button", { class: "btn btn-ancho", type: "submit" }, "Ver mis ventas");
    // El guion se pone solo; al borrar o escribir en el medio no se mueve el cursor
    inp.addEventListener("input", () => {
      error.hidden = true; inp.removeAttribute("aria-invalid");
      if (inp.selectionStart === inp.value.length) inp.value = conGuion(limpio(inp.value));
    });
    pantalla(h("section", { class: "hoja vd-entrar" },
      h("div", { class: "hoja-cab" }, h("h1", {}, "Mira tus ventas"), h("p", { id: "codigo-ayuda" }, "Escribe el código que te mandó el dueño del negocio.")),
      h("form", { class: "campos", novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        const mal = (t) => { error.textContent = t; error.hidden = false; inp.setAttribute("aria-invalid", "true"); inp.focus(); };
        const c = limpio(inp.value);
        if (c.length < 8) { mal("El código tiene 8 letras y números. Revísalo."); return; }
        b.disabled = true; b.textContent = "Buscando";
        codigo = c; mes = null;
        try {
          const d = await ver(null);
          if (!d || typeof d !== "object" || Array.isArray(d)) mal("Ese código no sirve. Revísalo o pídele uno nuevo al dueño del negocio.");
          else { memoria.poner(c); pintar(d); return; }
        } catch (err) { mal(err.message || "No pudimos entrar. Intenta de nuevo."); }
        b.disabled = false; b.textContent = "Ver mis ventas";
      } }, h("div", { class: "campo" }, h("label", { for: "codigo" }, "Tu código"), inp, error), b)));
    if (matchMedia("(pointer: fine)").matches) inp.focus();
  }
  function salir() { memoria.poner(""); codigo = ""; mes = null; entrar(); window.scrollTo(0, 0); }

  /* ---------- Sus ventas ---------- */
  async function cargar(m, control) {
    const yo = ++turno;
    if (control) control.disabled = true;
    try {
      const d = await ver(m);
      if (yo !== turno) return;
      if (!d || typeof d !== "object" || Array.isArray(d)) { memoria.poner(""); entrar("Tu código cambió o ya no sirve. Pídele el nuevo al dueño del negocio."); return; }
      pintar(d);
    } catch (err) {
      if (yo !== turno) return;
      if (control) { control.disabled = false; aviso(err.message); return; }
      pantalla(h("section", { class: "hoja vd-entrar" }, h("p", { class: "banda rojo", role: "alert" }, err.message || "No pudimos cargar tus ventas."),
        h("div", { class: "acciones" }, h("button", { class: "btn", type: "button", onclick: () => cargar(m) }, "Intentar de nuevo"), h("button", { class: "btn btn-plano", type: "button", onclick: salir }, "Usar otro código"))));
    }
  }
  function aviso(t) {
    document.querySelectorAll(".aviso-flota").forEach((x) => x.remove());
    const a = h("div", { class: "aviso-flota mal", role: "alert" }, t); document.body.append(a); setTimeout(() => a.remove(), 4200);
  }

  function pintar(d) {
    EU.ponerPais(d.pais || "VE", d.zona);
    mes = d.mes;
    const t = d.totales || {}, ventas = Array.isArray(d.ventas) ? d.ventas : [];
    const pend = ventas.filter((v) => !v.cobrada), cobradas = ventas.filter((v) => v.cobrada), n = Number(t.cobradas) || 0, p = Number(t.pendientes) || 0;
    const actual = EU.hoyISO().slice(0, 7);
    const nav = h("div", { class: "rep-nav" },
      h("button", { class: "rep-flecha", type: "button", "aria-label": tr("Mes anterior"), onclick: (e) => cargar(moverMes(mes, -1), e.currentTarget) }, "‹"),
      h("h2", { class: "rep-titulo primera-mayus", "data-no-traducir": "" }, nombreMes(mes)),
      h("button", { class: "rep-flecha", type: "button", "aria-label": tr("Mes siguiente"), disabled: mes >= actual, onclick: (e) => cargar(moverMes(mes, 1), e.currentTarget) }, "›"));
    const cuantas = (k) => f(k === 1 ? "1 venta cobrada" : "{n} ventas cobradas", { n: k });
    const lista = (l) => h("div", {}, l.map((v) => h("article", { class: "vd-venta" },
      h("div", {}, h("span", { class: "vd-que", "data-no-traducir": "" }, (Array.isArray(v.items) ? v.items : []).map((i) => (v.mano ? "" : i.cantidad + " ") + i.nombre).join(", ")),
        h("span", { class: "vd-meta" }, dia(v.fecha), CANALES[v.canal] ? h("span", { "data-no-traducir": "" }, CANALES[v.canal]) : null)),
      h("div", { class: "vd-num" }, h("b", { "data-no-traducir": "" }, dinero(v.monto)), h("span", { class: "suave chico" }, f("ganas {m}", { m: dinero(v.comision) }))))));
    const base = EU.enlaceNegocio(d.slug), enlace = (c) => base + (base.includes("?") ? "&" : "?") + "v=" + d.etiqueta + (c ? "-" + c : "");
    const fila = (titulo, ayuda, c) => {
      const b = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar");
      b.addEventListener("click", () => EU.copiar(enlace(c), b));
      return h("div", { class: "ven-enlace" }, h("div", {}, h("b", {}, titulo), h("span", { class: "suave chico" }, ayuda)), b);
    };
    pantalla(
      h("div", { class: "vd-quien" }, h("h1", {}, tr("Hola") + ", ", h("span", { "data-no-traducir": "" }, d.nombre)), h("p", {}, tr("Tus ventas en") + " ", h("b", { "data-no-traducir": "" }, d.negocio))),
      d.activo ? null : h("p", { class: "banda ambar" }, "El negocio apagó las ventas por vendedor: tus enlaces no te suman ventas por ahora."),
      h("section", { class: "hoja" }, nav,
        h("dl", { class: "vd-cuenta" },
          h("div", {}, h("dt", {}, cuantas(n)), h("dd", { "data-no-traducir": "" }, dinero(t.vendido))),
          h("div", { class: "vd-total" }, h("dt", {}, "Tu comisión"), h("dd", { "data-no-traducir": "" }, dinero(t.ganado)))),
        p ? h("p", { class: "banda ambar vd-falta" }, h("span", {}, f(p === 1 ? "1 venta por cobrar. Cuando el cliente pague, ganas" : "{n} ventas por cobrar. Cuando los clientes paguen, ganas", { n: p })), h("b", { "data-no-traducir": "" }, dinero(t.por_ganar))) : null,
        h("p", { class: "ayuda" }, f("Tu comisión hoy es de {p}, sobre los productos y sin contar el envío. El pago lo acuerdas con el negocio.", { p: pct(d.comision) }))),
      pend.length ? h("section", { class: "hoja" }, h("h2", {}, "Por cobrar"), lista(pend)) : null,
      h("section", { class: "hoja" }, h("h2", {}, "Ventas cobradas"), cobradas.length ? lista(cobradas) : h("p", { class: "suave" }, mes >= actual ? "Todavía no tienes ventas cobradas este mes. Comparte tu enlace para que empiecen a llegar." : "Ese mes no tuviste ventas cobradas.")),
      d.activo ? h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Tus enlaces para vender"), h("p", {}, "Quien entra por aquí y pide queda como tu cliente.")),
        h("div", { class: "ven-enlaces" }, fila("General", "Sirve para todo"), fila("Instagram", "Para tu biografía y tus historias", "ig"), fila("Facebook", "Para tus publicaciones y Marketplace", "fb"), fila("TikTok", "Para tu perfil", "tt"), fila("Tus clientes", "Para mandarlo por WhatsApp", "wa"))) : null,
      h("div", { class: "vd-pie" }, h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: (e) => cargar(mes, e.currentTarget) }, "Actualizar"), h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: salir }, "Salir")));
  }

  codigo = memoria.leer();
  if (codigo) cargar(null); else entrar();
})();
