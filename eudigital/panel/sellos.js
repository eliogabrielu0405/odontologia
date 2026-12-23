/* Tarjeta de sellos en el panel del dueño (todas las plantillas menos Farmacia y Consultorio: sellos: false en su
   datos.js). Apagada de entrada: el dueño dice cuántos sellos y qué se gana, ve cómo queda y la enciende.
   - Por confirmar: los pedidos que traen un sello. «Dar sello» lo pone; también lo pone «Entregado» en Ventas.
   - Premios por entregar: quien llenó la tarjeta. «Ya lo entregué» lo cierra.
   - Tus clientes: cuántos sellos lleva cada uno, sumar a mano lo que se vende en el local y avisar por WhatsApp.
   Datos: eu_sellos_panel y las demás funciones de sql/2026-12-22c_sellos.sql. El dibujo es el de core/sellos.js.
   El panel la usa con EU.panelSellos.pintar(ctx) y .tarjetaHoy(ctx), con ctx = { S, api, irA }. */
(function () {
  "use strict";
  const EU = window.EU, h = EU.h, K = window.EU_CATALOGOS;
  const tr = (x) => (EU.t ? EU.t(x) : x);
  const f = (x, v) => tr(x).replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? "" : String(v[k])));
  const suyo = (tag, clase, texto) => h(tag, { class: clase || null, "data-no-traducir": "" }, texto);
  const dinero = (n) => EU.usd(Number(n) || 0);
  const locale = () => (EU.idioma && EU.idioma !== "es" && EU.idiomaInfo ? EU.idiomaInfo.locale : "es-VE");
  const dia = (iso) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short", timeZone: EU.zona });
  const tel = (t) => K.telefonoVisible(t);
  const quien = (x) => x.nombre || tel(x.telefono);
  const EMOJIS = ["⭐", "🍔", "🍕", "🌭", "🫓", "🍣", "🍦", "🥐", "☕", "🍺", "🛒", "👕", "💇", "💅", "💄", "🧺", "🔧", "📱", "✈️", "❤️"];
  const EMOJI_DE = { burgers: "🍔", pizzeria: "🍕", arepera: "🫓", sushi: "🍣", helados: "🍦", panaderia: "🥐", licoreria: "🍺", bodegon: "🛒", detodito: "🛒", boutique: "👕", barberia: "💇", salon: "💇", unas: "💅",
    maquillaje: "💄", lavanderia: "🧺", lavadoras: "🧺", motos: "🔧", repuestos: "🔧", tecnologia: "📱", viajes: "✈️" };
  const COMIDA = ["burgers", "pizzeria", "arepera", "sushi", "helados", "panaderia", "restaurante", "delicias"], CITAS = ["barberia", "salon", "unas", "maquillaje"];
  const ideas = (id) => (COMIDA.includes(id) ? ["Un combo gratis", "Una bebida gratis", "Un postre gratis", "Delivery gratis"]
    : CITAS.includes(id) ? ["Un servicio gratis", "50% en tu próxima cita", "Un tratamiento gratis"] : ["Un producto gratis", "20% de descuento", "Envío gratis"]);

  const conCitas = (S) => !!(S.P && S.P.agenda);
  const enlace = (S, codigo) => { const e = EU.enlaceNegocio(S.sitio.slug); return codigo ? e + (e.includes("?") ? "&" : "?") + "sello=" + codigo : e; };
  const wa = (numero, texto) => "https://wa.me/" + (numero || "") + "?text=" + encodeURIComponent(texto);
  // Lo que se le escribe al cliente va en español, como el resto de los mensajes del negocio
  function mensajeCliente(S, r, t, gano) {
    const hola = "¡Hola" + (t.nombre ? " " + t.nombre.split(" ")[0] : "") + "! ";
    const faltan = t.meta - t.sellos;
    return hola + (gano || t.premios ? "🎉 Llenaste tu tarjeta de sellos en *" + S.nombre + "* y ganaste: *" + (gano || r.premio) + "*. Dinos cuándo lo quieres."
      : "Ya tienes *" + t.sellos + " de " + t.meta + "* sellos en *" + S.nombre + "* " + r.emoji + " " + (faltan === 1 ? "Te falta solo 1" : "Te faltan " + faltan) + " para ganar: *" + r.premio + "*.") +
      "\n\nMira tu tarjeta aquí:\n" + enlace(S, t.codigo);
  }
  const mensajeTodos = (S, r) => r.emoji + " *¡Ahora en " + S.nombre + (conCitas(S) ? " tus citas tienen premio!*\n\nCada cita" : " tus pedidos tienen premio!*\n\nCada pedido") + (r.minimo > 0 ? " desde " + dinero(r.minimo) : "") + " te da un sello. Con " + r.meta + " sellos ganas: *" + r.premio + "*" +
    (r.doble ? (conCitas(S) ? "\n\nTu primera cita vale 2 sellos." : "\n\nTu primer pedido vale 2 sellos.") : "") + (conCitas(S) ? "\n\nReserva aquí y marca la casilla para guardar tu sello:\n" : "\n\nPide aquí y escribe tu WhatsApp para guardar tu sello:\n") + enlace(S);

  async function traer(ctx, buscar) {
    const d = await ctx.api.rpc("eu_sellos_panel", { p_sitio: ctx.S.sitio.id, p_buscar: buscar || null });
    if (!d || typeof d !== "object" || !Array.isArray(d.pendientes)) throw new Error(tr("Intenta de nuevo en un momento."));
    d.premios = d.premios || []; d.tarjetas = d.tarjetas || []; d.cifras = d.cifras || {};
    return d;
  }

  function pintar(ctx) {
    const S = ctx.S;
    if (!S.sel || S.sel.sitio !== S.sitio.id) S.sel = { sitio: S.sitio.id, hechos: [], buscar: "", casi: false, todas: false };
    const V = S.sel, cont = h("div", { class: "ven sel" });
    const vigente = () => S.seccion === "sellos" && S.sel === V && document.body.contains(cont);
    const args = (x) => Object.assign({ p_sitio: S.sitio.id }, x);

    async function cargar(quieto) {
      const buscar = V.buscar;
      if (!quieto) cont.replaceChildren(h("section", { class: "hoja" }, h("p", { class: "suave" }, h("span", { class: "punto-carga" }), "Cargando tu tarjeta de sellos")));
      try {
        const d = await traer(ctx, buscar);
        if (V.buscar !== buscar) return;
        V.datos = d; S.selHoy = null;
      } catch (err) {
        if (!vigente()) return;
        if (quieto && V.datos) { EU.aviso(err.message, true); return; }
        cont.replaceChildren(h("section", { class: "hoja" }, h("p", { class: "banda rojo" }, tr("No pudimos cargar tu tarjeta de sellos.") + " " + (err.message || "")),
          h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => cargar(false) }, "Intentar de nuevo"))));
        return;
      }
      if (vigente()) armar();
    }
    async function hacer(control, funcion, datos, aviso) {
      if (control) control.disabled = true;
      try {
        const r = await ctx.api.rpc(funcion, datos);
        await cargar(true);
        if (aviso) EU.aviso(aviso);
        return { ok: true, r };
      } catch (err) {
        if (control) control.disabled = false;
        EU.aviso(err.message || tr("No se pudo guardar."), true);
        return { ok: false };
      }
    }

    function armar() {
      const d = V.datos, r = d.reglas;
      // Mientras el dueño escribe en las reglas, lo nuevo que llega no le borra lo escrito
      const foco = document.activeElement && cont.contains(document.activeElement) ? document.activeElement.id : "", pos = foco === "sel-buscar" ? document.activeElement.selectionStart : null;
      if (!d.permitido) cont.replaceChildren(sinPlan(d));
      else if (!r || !r.activo) cont.replaceChildren(...apagada(d));
      else cont.replaceChildren(...[d.pendientes.length || V.hechos.length ? hojaPendientes(d, r) : null, d.premios.length || V.entregado ? hojaPremios(d, r) : null, hojaClientes(d, r), hojaMano(r), hojaCompartir(r), hojaReglas(r), hojaAyuda()].filter(Boolean));
      const el = foco && document.getElementById(foco);
      if (el && cont.contains(el)) { el.focus({ preventScroll: true }); if (pos != null) el.setSelectionRange(pos, pos); }
    }

    /* Plan Básico: qué es y cómo tenerla */
    function sinPlan(d) {
      return h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "La tarjeta de sellos viene con el plan Pro"),
          h("p", {}, "Cada pedido le da un sello a tu cliente. Al llenar la tarjeta gana un premio que eliges tú, y así vuelve a comprarte.")),
        h("div", { class: "sel-muestra" }, dibujo({ meta: 10, premio: d.reglas && d.reglas.premio ? d.reglas.premio : tr(ideas(S.P.id)[0]), emoji: (d.reglas && d.reglas.emoji) || EMOJI_DE[S.P.id] || "⭐" })),
        Number(d.cifras.tarjetas) ? h("p", { class: "suave" }, "Las tarjetas de tus clientes quedan guardadas: vuelven al pasar a Pro.") : null,
        h("div", { class: "acciones" }, h("button", { class: "btn", type: "button", onclick: () => { S.pago = { plan: "premium", ciclo: "mensual" }; ctx.irA("suscripcion"); } }, "Ver el plan Pro")));
    }
    const dibujo = (r) => {
      const n = EU.tarjetaSellos({ negocio: S.nombre, meta: r.meta, sellos: Math.max(1, Math.round(r.meta * 0.6)), emoji: r.emoji, premio: r.premio || "…" });
      // Con los colores de su página, que está abierta en la vista previa
      try {
        const o = getComputedStyle(document.querySelector(".telefono iframe").contentDocument.documentElement);
        ["--eu-principal", "--eu-sobre-principal"].forEach((v) => { const c = o.getPropertyValue(v).trim(); if (c) n.style.setProperty(v, c); });
      } catch (_) { /* todavía no carga: queda con el color de siempre */ }
      return n;
    };

    function apagada(d) {
      const n = Number(d.cifras.tarjetas) || 0;
      return [h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Haz que tus clientes vuelvan"), h("p", {}, "Es la tarjeta de cartón de siempre, pero en tu página: cada pedido da un sello y al llenarla hay premio.")),
        n ? h("p", { class: "banda azul" }, f(n === 1 ? "1 cliente tiene su tarjeta guardada: vuelve al activar." : "{n} clientes tienen su tarjeta guardada: vuelven al activar.", { n })) : null,
        pasos()),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Arma tu tarjeta")), formulario(d.reglas, false))];
    }
    const pasos = () => (conCitas(S) ? h("ol", { class: "ven-pasos" },
      h("li", {}, "Tu cliente aparta su cita y marca que quiere guardar su sello con su WhatsApp. Es opcional."),
      h("li", {}, "La cita entra en tu Agenda como siempre y aquí aparece su sello por confirmar."),
      h("li", {}, "Cuando lo atiendas, toca «Ya vino» en la Agenda y el sello se pone solo. También puedes tocar «Dar sello» aquí."),
      h("li", {}, "Al llenar la tarjeta, tu cliente y tú ven el premio. Se lo das y tocas «Ya lo entregué»."))
      : h("ol", { class: "ven-pasos" },
      h("li", {}, "Tu cliente hace su pedido y escribe su WhatsApp para guardar su sello. Es opcional."),
      h("li", {}, "El pedido te llega por WhatsApp como siempre y aquí aparece su sello por confirmar."),
      h("li", {}, "Cuando te pague, tocas «Dar sello». Si marcas el pedido como entregado en Ventas, se pone solo."),
      h("li", {}, "Al llenar la tarjeta, tu cliente y tú ven el premio. Se lo das y tocas «Ya lo entregué».")));

    /* Cuántos sellos y qué se gana. Con la vista previa al lado, que cambia mientras escribe */
    function formulario(r, activa) {
      const b = V.borrador = V.borrador || Object.assign({ meta: 10, premio: "", emoji: EMOJI_DE[S.P.id] || "⭐", minimo: 0, doble: false }, r || {});
      const muestra = h("div", { class: "sel-muestra" });
      const refrescar = () => muestra.replaceChildren(dibujo(b));
      const nMeta = h("b", { class: "sel-meta", "data-no-traducir": "", "aria-live": "polite" }, String(b.meta));
      const mover = (n) => () => { b.meta = Math.min(20, Math.max(3, b.meta + n)); nMeta.textContent = String(b.meta); menos.disabled = b.meta <= 3; mas.disabled = b.meta >= 20; refrescar(); };
      const menos = h("button", { class: "btn btn-sec sel-paso", type: "button", "aria-label": tr("Un sello menos"), disabled: b.meta <= 3 }, "−"), mas = h("button", { class: "btn btn-sec sel-paso", type: "button", "aria-label": tr("Un sello más"), disabled: b.meta >= 20 }, "+");
      menos.addEventListener("click", mover(-1)); mas.addEventListener("click", mover(1));
      const premio = h("input", { class: "entrada", type: "text", id: "sel-premio", maxlength: 80, autocomplete: "off", value: b.premio, placeholder: tr("Ej: Una hamburguesa clásica gratis") });
      const error = h("p", { class: "error-campo", role: "alert", hidden: true });
      premio.addEventListener("input", () => { b.premio = premio.value; error.hidden = true; premio.removeAttribute("aria-invalid"); refrescar(); });
      const euro = EU.pais && EU.pais.moneda === "EUR", simbolo = (EU.pais && EU.pais.simbolo) || "$";
      const minimo = h("input", { type: "text", inputmode: "decimal", id: "sel-minimo", maxlength: 12, autocomplete: "off", placeholder: "0", value: b.minimoTxt != null ? b.minimoTxt : b.minimo > 0 ? String(b.minimo).replace(".", ",") : "" });
      minimo.addEventListener("input", () => { b.minimoTxt = minimo.value; error.hidden = true; });
      const doble = h("input", { type: "checkbox", role: "switch", id: "sel-doble", checked: !!b.doble });
      doble.addEventListener("change", () => { b.doble = doble.checked; });
      const emojis = h("div", { class: "sel-emojis", role: "group", "aria-label": tr("Dibujo del sello") }, [...new Set([b.emoji].concat(EMOJIS))].slice(0, 20).map((e) =>
        h("button", { type: "button", "data-no-traducir": "", "aria-pressed": String(e === b.emoji), onclick: (ev) => { b.emoji = e; emojis.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === ev.currentTarget))); refrescar(); } }, e)));
      const enviar = h("button", { class: "btn", type: "submit" }, activa ? "Guardar cambios" : "Activar mi tarjeta");
      refrescar();
      return h("form", { class: "sel-form", novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        const p = premio.value.replace(/\s+/g, " ").trim(), min = minimo.value.trim() ? EU.leerDinero(minimo.value) : 0;
        const falta = p.length < 3 ? ["Escribe qué se gana tu cliente.", premio] : !(min >= 0) ? ["Revisa la compra mínima.", minimo] : null;
        if (falta) { error.textContent = tr(falta[0]); error.hidden = false; falta[1].setAttribute("aria-invalid", "true"); falta[1].focus(); return; }
        const x = await hacer(enviar, "eu_sellos_guardar", args({ p_activo: true, p_meta: b.meta, p_premio: p, p_emoji: b.emoji, p_minimo: min, p_doble: !!b.doble }), tr(activa ? "Cambios guardados." : "¡Listo! Tu tarjeta de sellos ya está en tu página."));
        if (x.ok) { V.borrador = null; V.reglas = false; armar(); if (!activa) scrollTo({ top: 0 }); }
      } },
        h("div", { class: "sel-campos" },
          h("div", { class: "campo" }, h("label", { for: "sel-premio" }, "¿Qué se gana tu cliente?"), premio,
            h("div", { class: "sel-ideas" }, ideas(S.P.id).map((t) => h("button", { class: "chip-filtro", type: "button", onclick: () => { premio.value = b.premio = t; error.hidden = true; refrescar(); } }, t))), error),
          h("div", { class: "campo" }, h("span", { class: "sel-et" }, "¿Con cuántos sellos?"), h("div", { class: "sel-cuantos" }, menos, nMeta, mas), h("p", { class: "ayuda" }, "Entre 6 y 10 funciona bien: se ve cerca y no te sale caro.")),
          h("div", { class: "campo" }, h("span", { class: "sel-et" }, "Dibujo del sello"), emojis),
          h("div", { class: "campo" }, h("label", { for: "sel-minimo" }, "Compra mínima para ganar un sello (opcional)"),
            h("div", { class: "con-prefijo" }, euro ? null : h("span", {}, simbolo), minimo, euro ? h("span", { class: "der" }, "€") : null), h("p", { class: "ayuda" }, "Sin contar el envío. Vacío: todos los pedidos dan sello.")),
          h("label", { class: "interruptor", for: "sel-doble" }, h("span", { class: "txt" }, h("b", {}, "El primer pedido vale 2 sellos"), h("span", { class: "suave chico" }, "Anima a empezar la tarjeta.")), doble)),
        h("div", { class: "sel-ver" }, h("p", { class: "suave chico" }, "Así la ve tu cliente"), muestra, activa ? h("p", { class: "ayuda" }, "Quien ya empezó su tarjeta conserva la cantidad de sellos que tenía, o la nueva si es menor. Los premios ganados no cambian.") : null, h("div", { class: "acciones" }, enviar)));
    }

    /* La tarea de todos los días */
    const items = (x) => (Array.isArray(x.items) ? x.items : []).map((it) => it.cantidad + " " + it.nombre).join(", ");
    function avisar(r, t, gano) { return h("a", { class: "btn btn-verde btn-chico", href: wa(t.telefono, mensajeCliente(S, r, t, gano)), target: "_blank", rel: "noopener" }, "Avisarle por WhatsApp"); }
    async function dar(b, funcion, datos, x) {
      const r = await hacer(b, funcion, datos);
      if (!r.ok) return false;
      if (r.r && r.r.telefono) { V.hechos = [Object.assign({ que: x && x.items ? items(x) : "" }, r.r)].concat(V.hechos.filter((y) => y.telefono !== r.r.telefono)).slice(0, 5); armar(); }
      return true;
    }
    function filaHecho(r, t) {
      return h("article", { class: "rep-pedido sel-hecho", role: "status" },
        h("p", {}, h("b", {}, t.gano ? f("🎉 ¡{c} llenó su tarjeta!", { c: quien(t) }) : f("✓ {c} ya tiene {a} de {n} sellos", { c: quien(t), a: t.sellos, n: t.meta })), t.gano ? h("span", { class: "sel-linea" }, f("Ganó: {p}", { p: t.gano })) : null),
        h("div", { class: "acciones" }, avisar(r, t, t.gano),
          h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: async (e) => {
            const x = await hacer(e.currentTarget, "eu_sello_confirmar", { p_id: t.sello, p_dar: false }, tr("Sello quitado."));
            if (x.ok) { V.hechos = V.hechos.filter((y) => y !== t); armar(); }
          } }, "Deshacer")));
    }
    function hojaPendientes(d, r) {
      const l = d.pendientes, ver = V.todas ? l : l.slice(0, 10);
      return h("section", { class: "hoja", id: "sel-pendientes" },
        h("div", { class: "hoja-cab" }, h("h2", {}, l.length ? f(l.length === 1 ? "1 sello por confirmar" : "{n} sellos por confirmar", { n: l.length }) : tr("Sellos al día")),
          l.length ? h("p", {}, conCitas(S) ? "Cuando atiendas la cita, toca «Dar sello». Si tocas «Ya vino» en la Agenda, se pone solo." : "Cuando te paguen el pedido, toca «Dar sello».") : null),
        h("div", { class: "rep-pedidos" }, V.hechos.map((t) => filaHecho(r, t)), ver.map((x) => h("article", { class: "rep-pedido", id: "sel-p-" + x.id },
          h("div", { class: "rep-pedido-cab" }, suyo("b", "sel-quien", quien(x)), h("span", { class: "chip-estado ambar" }, x.meta ? f("Lleva {a} de {n}", { a: x.lleva, n: x.meta }) : tr("Su primer sello")), h("b", { class: "rep-pedido-total", "data-no-traducir": "" }, x.total == null ? "" : dinero(x.total))),
          suyo("p", "rep-pedido-items", items(x)),
          h("p", { class: "suave chico", "data-no-traducir": "" }, [x.inicio ? f("Cita del {d}", { d: dia(x.inicio) }) : dia(x.creado), x.nombre ? tel(x.telefono) : ""].filter(Boolean).join(" · ")),
          h("div", { class: "acciones" },
            h("button", { class: "btn btn-verde btn-chico", type: "button", onclick: (e) => dar(e.currentTarget, "eu_sello_confirmar", { p_id: x.id, p_dar: true }, x) }, "Dar sello"),
            h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: (e) => hacer(e.currentTarget, "eu_sello_confirmar", { p_id: x.id, p_dar: false, p_descartar: true }, tr("Listo, ese pedido no da sello.")) }, "No dar sello"))))),
        ver.length < l.length ? h("button", { class: "btn btn-plano", type: "button", onclick: () => { V.todas = true; armar(); } }, f("Ver los {n}", { n: l.length })) : null);
    }
    function hojaPremios(d, r) {
      const l = d.premios, e0 = V.entregado;
      return h("section", { class: "hoja", id: "sel-premios" },
        h("div", { class: "hoja-cab" }, h("h2", {}, l.length ? f(l.length === 1 ? "1 premio por entregar" : "{n} premios por entregar", { n: l.length }) : tr("Premios al día"))),
        h("div", { class: "rep-pedidos" },
          e0 ? h("article", { class: "rep-pedido sel-hecho", role: "status" }, h("p", {}, h("b", {}, f("✓ Le entregaste su premio a {c}", { c: quien(e0) }))), h("div", { class: "acciones" },
            h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: async (e) => { const x = await hacer(e.currentTarget, "eu_sellos_premio", { p_id: e0.id, p_entregado: false }); if (x.ok) { V.entregado = null; armar(); } } }, "Deshacer"))) : null,
          l.map((x) => h("article", { class: "rep-pedido" },
            h("div", { class: "rep-pedido-cab" }, suyo("b", "sel-quien", quien(x)), h("span", { class: "suave chico rep-pedido-total", "data-no-traducir": "" }, dia(x.ganado))),
            suyo("p", "rep-pedido-items", "🎁 " + x.premio),
            h("div", { class: "acciones" },
              h("button", { class: "btn btn-verde btn-chico", type: "button", onclick: async (e) => { const y = await hacer(e.currentTarget, "eu_sellos_premio", { p_id: x.id, p_entregado: true }); if (y.ok) { V.entregado = x; armar(); } } }, "Ya lo entregué"),
              h("a", { class: "btn btn-sec btn-chico", href: wa(x.telefono, mensajeCliente(S, r, { nombre: x.nombre, codigo: x.codigo, premios: 1 }, x.premio)), target: "_blank", rel: "noopener" }, "Escribirle"))))));
    }

    /* Los clientes y sus tarjetas */
    let reloj = 0;
    function hojaClientes(d, r) {
      const n = Number(d.cifras.tarjetas) || 0;
      const cab = h("div", { class: "hoja-cab" }, h("h2", {}, "Tus clientes"));
      if (!n && !V.buscar) return h("section", { class: "hoja" }, cab, h("p", { class: "suave" }, "Todavía nadie tiene sellos. Cuéntales a tus clientes con el mensaje de abajo: el próximo pedido ya les puede dar uno."));
      const casi = d.tarjetas.filter((t) => t.meta - t.sellos <= 2), lista = V.casi ? casi : d.tarjetas, ver = V.verMas ? lista : lista.slice(0, 20);
      const buscar = h("input", { class: "entrada", type: "search", id: "sel-buscar", maxlength: 40, autocomplete: "off", value: V.buscar, placeholder: tr("Busca por nombre o teléfono"), "aria-label": tr("Busca por nombre o teléfono") });
      buscar.addEventListener("input", () => { clearTimeout(reloj); reloj = setTimeout(() => { V.buscar = buscar.value.trim(); V.verMas = false; cargar(true); }, 350); });
      const filtro = (id, t) => h("button", { class: "chip-filtro", type: "button", "aria-pressed": String(V.casi === id), onclick: () => { V.casi = id; V.verMas = false; armar(); } }, t);
      return h("section", { class: "hoja" }, cab,
        h("div", { class: "cifras tres" },
          h("div", { class: "cifra" }, h("span", {}, "Con tarjeta"), h("b", { "data-no-traducir": "" }, String(n))),
          h("div", { class: "cifra" }, h("span", {}, "Sellos este mes"), h("b", { "data-no-traducir": "" }, String(Number(d.cifras.sellos_mes) || 0))),
          h("div", { class: "cifra" }, h("span", {}, "Premios entregados"), h("b", { "data-no-traducir": "" }, String(Number(d.cifras.entregados) || 0)))),
        n > 5 || V.buscar ? buscar : null,
        casi.length && casi.length < d.tarjetas.length ? h("div", { class: "rep-filtros", role: "group", "aria-label": tr("Qué clientes ver") }, filtro(false, tr("Todos")), filtro(true, f("Casi ganan ({n})", { n: casi.length }))) : null,
        lista.length ? h("div", { class: "rep-pedidos" }, ver.map((t) => fichaCliente(r, t))) : h("p", { class: "suave" }, "No encontramos a nadie con ese dato."),
        ver.length < lista.length ? h("button", { class: "btn btn-plano", type: "button", onclick: () => { V.verMas = true; armar(); } }, f("Ver los {n}", { n: lista.length })) : null);
    }
    function fichaCliente(r, t) {
      return h("article", { class: "rep-pedido" },
        h("div", { class: "rep-pedido-cab" }, suyo("b", "sel-quien", quien(t)), t.premios ? h("span", { class: "chip-estado verde" }, t.premios === 1 ? tr("Tiene un premio") : f("Tiene {n} premios", { n: t.premios })) : null, h("b", { class: "rep-pedido-total" }, f("{a} de {n}", { a: t.sellos, n: t.meta }))),
        h("div", { class: "rep-pista", "aria-hidden": "true" }, h("i", { style: "width:" + Math.round((t.sellos / t.meta) * 100) + "%" })),
        t.nombre ? suyo("p", "suave chico", tel(t.telefono)) : null,
        h("div", { class: "acciones" },
          h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: (e) => dar(e.currentTarget, "eu_sello_mano", args({ p_telefono: t.telefono, p_nombre: t.nombre || null, p_cantidad: 1 })).then(irAHecho) }, "Sumar 1 sello"),
          h("a", { class: "btn btn-sec btn-chico", href: wa(t.telefono, mensajeCliente(S, r, t)), target: "_blank", rel: "noopener" }, "Mandarle su tarjeta"),
          h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => borrar(t) }, "Borrar")));
    }
    const irAHecho = (ok) => { const el = ok && document.getElementById("sel-pendientes"); if (el) el.scrollIntoView({ block: "start", behavior: "smooth" }); };
    function borrar(t) {
      EU.modal({ titulo: f("Borrar la tarjeta de {c}", { c: quien(t) }), construir: (m) => {
        m.cuerpo.append(h("p", {}, "Se borran sus sellos, sus premios y sus datos. No se puede deshacer."));
        const si = h("button", { class: "btn btn-peligro lleno", type: "button", onclick: async () => {
          const r = await hacer(si, "eu_sellos_tarjeta_borrar", { p_id: t.id }, tr("Tarjeta borrada."));
          if (r.ok) { V.hechos = V.hechos.filter((y) => y.telefono !== t.telefono); m.cerrar(); armar(); }
        } }, "Sí, borrar");
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), si);
      } });
    }

    /* Lo que se vende en el local */
    function hojaMano() {
      const M = V.mano = V.mano || { tel: "", nombre: "", n: 1 };
      const t = h("input", { class: "entrada", type: "tel", inputmode: "tel", id: "sel-m-tel", maxlength: 20, autocomplete: "off", value: M.tel, placeholder: EU.pais.ejemploTel }), nom = h("input", { class: "entrada", type: "text", id: "sel-m-nombre", maxlength: 60, autocomplete: "off", value: M.nombre, placeholder: tr("Ej: Ana Pérez") });
      const cu = h("select", { class: "entrada", id: "sel-m-n" }, Array.from({ length: 10 }, (_, i) => h("option", { value: i + 1, "data-no-traducir": "" }, String(i + 1)))); cu.value = String(M.n);
      const error = h("p", { class: "error-campo", role: "alert", hidden: true });
      t.addEventListener("input", () => { M.tel = t.value; error.hidden = true; t.removeAttribute("aria-invalid"); }); nom.addEventListener("input", () => { M.nombre = nom.value; }); cu.addEventListener("change", () => { M.n = Number(cu.value); });
      const b = h("button", { class: "btn btn-sec", type: "submit" }, "Dar sello");
      return h("section", { class: "hoja" }, h("details", { class: "plegable", open: !!V.manoAbierta, ontoggle: (e) => { V.manoAbierta = e.currentTarget.open; } },
        h("summary", {}, "Dar un sello a mano"),
        h("form", { class: "campos", novalidate: true, onsubmit: async (e) => {
          e.preventDefault();
          const w = K.telefono(t.value, EU.pais);
          if (!w || !K.telefonoCompleto(w, EU.pais)) { error.textContent = tr("Escribe el WhatsApp completo del cliente."); error.hidden = false; t.setAttribute("aria-invalid", "true"); t.focus(); return; }
          const ok = await dar(b, "eu_sello_mano", args({ p_telefono: w, p_nombre: nom.value.trim() || null, p_cantidad: Number(cu.value) }));
          if (ok) { V.mano = null; V.manoAbierta = false; armar(); irAHecho(true); }
        } },
          h("p", { class: "ayuda" }, "Para quien compra en tu local, te escribe directo o pidió sin escribir su WhatsApp en la casilla. Pídele permiso para guardar su número."),
          h("div", { class: "campo" }, h("label", { for: "sel-m-tel" }, "WhatsApp del cliente"), t),
          h("div", { class: "campo" }, h("label", { for: "sel-m-nombre" }, "Nombre (opcional)"), nom),
          h("div", { class: "campo sel-m-n" }, h("label", { for: "sel-m-n" }, "Sellos"), cu), error, h("div", { class: "acciones" }, b))));
    }

    function hojaCompartir(r) {
      const texto = mensajeTodos(S, r), copiar = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar mensaje");
      copiar.addEventListener("click", () => EU.copiar(texto, copiar));
      return h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Cuéntales a tus clientes"), h("p", {}, "Mándalo por WhatsApp o ponlo en tus estados.")),
        suyo("p", "sel-mensaje", texto.replace(/\*/g, "")),
        h("div", { class: "acciones" }, h("a", { class: "btn btn-verde btn-chico", href: wa("", texto), target: "_blank", rel: "noopener" }, "Mandar por WhatsApp"), copiar));
    }
    function hojaReglas(r) {
      const apagar = h("button", { class: "btn btn-peligro btn-chico", type: "button", onclick: () => EU.modal({ titulo: "Apagar la tarjeta de sellos", construir: (m) => {
        m.cuerpo.append(h("p", {}, "Tu página deja de mostrarla. Los sellos y premios de tus clientes quedan guardados y vuelven si la activas de nuevo."));
        const si = h("button", { class: "btn btn-peligro lleno", type: "button", onclick: async () => {
          const x = await hacer(si, "eu_sellos_guardar", args({ p_activo: false, p_meta: r.meta, p_premio: r.premio, p_emoji: r.emoji, p_minimo: r.minimo, p_doble: r.doble }), tr("Tarjeta de sellos apagada."));
          if (x.ok) { V.borrador = null; m.cerrar(); armar(); }
        } }, "Sí, apagar");
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), si);
      } }) }, "Apagar la tarjeta");
      return h("section", { class: "hoja" }, h("details", { class: "plegable", open: !!V.reglas, ontoggle: (e) => { V.reglas = e.currentTarget.open; } }, h("summary", {}, "Cambiar el premio y las reglas"),
        formulario(r, true), h("div", { class: "ven-aparte" }, h("div", { class: "acciones" }, apagar))));
    }
    function hojaAyuda() {
      return h("section", { class: "hoja" }, h("details", { class: "plegable", open: !!V.ayuda, ontoggle: (e) => { V.ayuda = e.currentTarget.open; } }, h("summary", {}, "Cómo se usa"), h("div", { class: "campos" }, pasos(),
        h("p", { class: "ayuda" }, "Nadie se da sellos solo: cada uno lo confirmas tú. Antes de darlo, mira que el número sea el de quien te escribió. Tu cliente ve su tarjeta en el teléfono con el que pidió. Si cambia de teléfono, toca «Mandarle su tarjeta» y la abre con ese enlace."))));
    }

    if (V.datos) { setTimeout(() => { if (vigente()) cargar(true); }, 0); armar(); } else setTimeout(() => cargar(false), 0);
    return [cont];
  }

  /* ---------- En «Hoy»: solo si hay algo que hacer ---------- */
  function tarjetaHoy(ctx) {
    const S = ctx.S;
    if (!S.P || S.P.sellos === false || !S.sitio) return null;
    const caja = h("section", { class: "hoja", hidden: true });
    const mostrar = (d) => {
      const a = d.permitido && d.reglas && d.reglas.activo ? d.pendientes.length : 0, p = d.permitido && d.reglas && d.reglas.activo ? d.premios.length : 0;
      if (!a && !p) return;
      caja.replaceChildren(h("div", { class: "hoja-fila" }, h("h2", {}, "Tarjeta de sellos"),
        h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => ctx.irA("sellos") }, a ? "Dar sellos" : "Ver premios")),
        h("p", { class: "banda ambar" }, [a ? f(a === 1 ? "1 sello por confirmar" : "{n} sellos por confirmar", { n: a }) : "", p ? f(p === 1 ? "1 premio por entregar" : "{n} premios por entregar", { n: p }) : ""].filter(Boolean).join(" · ")));
      caja.classList.add("resumen-hoy"); caja.hidden = false;
    };
    const sitio = S.sitio.id;
    if (S.selHoy && S.selHoy.sitio === sitio && Date.now() - S.selHoy.t < 60000) mostrar(S.selHoy.d);
    else traer(ctx).then((d) => { S.selHoy = { sitio, t: Date.now(), d }; mostrar(d); }).catch(() => { /* la tarjeta es un extra */ });
    return caja;
  }

  /* ---------- En «Ventas»: qué pedidos traen un sello por confirmar ---------- */
  // Se pregunta una vez al abrir la lista. Si no contesta, la lista sale sin esos datos.
  async function preparar(ctx) {
    const S = ctx.S;
    if (!S.P || S.P.sellos === false || !S.sitio) return;
    try { S.selVentas = { sitio: S.sitio.id, d: await traer(ctx) }; S.selHoy = null; } catch (_) { S.selVentas = null; }
  }
  function delPedido(S, id) {
    const v = S.selVentas, d = v && S.sitio && v.sitio === S.sitio.id ? v.d : null;
    return (d && d.permitido && d.reglas && d.reglas.activo && d.pendientes.find((x) => x.pedido === id || x.cita === id)) || null;
  }
  const avisoEntregado = (x) => EU.aviso(f("Listo. {c} ya tiene su sello.", { c: quien(x) }));

  EU.panelSellos = { pintar, tarjetaHoy, preparar, delPedido, avisoEntregado };
})();
