/* Tarjeta de sellos (sql/2026-12-22c_sellos.sql). Quien compra escribe su WhatsApp al pedir y ese pedido le deja un
   sello por confirmar; cuando el dueño lo confirma en su panel, queda puesto. Al llenar la tarjeta, gana el premio.
   Si el dueño no la tiene encendida, aquí no cambia nada: ni tira, ni casilla, ni datos.
   - EU.tarjetaSellos(datos): el dibujo de la tarjeta. Lo usan la página y la vista previa del panel.
   - Cada plantilla llama a EU.sellos.montar(campo del nombre, { tel, despues }) al armar su formulario. «tel» es el
     campo del teléfono si la plantilla ya lo pide (citas, lavadoras); si no, la casilla trae el suyo, opcional.
     «total» es una función con lo que va sumando, en las plantillas que no usan EU.promos (para la compra mínima).
     «cita: true» en las que reservan una hora: los textos dicen «cita» y no «pedido».
   - core/sitio.js hace el resto: EU.registrarPedido manda datos() y EU.wa pasa el pedido por enMensaje().
     Las citas que se apartan en la agenda (core/agenda.js) avisan con cita(id).
   La tarjeta se ve con una llave al azar que vive en este teléfono: nadie ve la de otro escribiendo su número. */
(function () {
  "use strict";
  const EU = (window.EU = window.EU || {}), C = window.EU_CONFIG, K = window.EU_CATALOGOS;
  const tr = (t) => (EU.t ? EU.t(t) : t);
  // f("Llevas {a} de {n}", { a: 4, n: 10 }): se traduce la frase entera y después se ponen los datos
  const f = (t, v) => tr(t).replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? "" : String(v[k])));
  function h(tag, atr, ...hijos) {
    const e = document.createElement(tag);
    Object.entries(atr || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else if (k === "class") e.className = v;
      else e.setAttribute(k, v === true ? "" : v);
    });
    e.append(...hijos.flat().filter((x) => x != null && x !== false));
    return e;
  }
  const limpio = (v, max) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, max);

  /* ---------- El dibujo ---------- */
  // d = { negocio, meta, sellos, pendientes, emoji, premio, nuevos } · nuevos: cuántos caen con animación
  EU.tarjetaSellos = function (d) {
    const meta = Math.min(20, Math.max(3, Math.round(Number(d.meta) || 10))), puestos = Math.min(meta, Math.max(0, Number(d.sellos) || 0));
    const espera = Math.min(meta - puestos, Math.max(0, Number(d.pendientes) || 0)), nuevos = Math.max(0, Number(d.nuevos) || 0);
    const fila = meta <= 4 ? meta : meta === 6 || meta === 9 ? 3 : meta <= 8 ? 4 : meta % 4 === 0 && meta % 5 ? 4 : 5;
    const huecos = Array.from({ length: meta }, (_, i) => {
      const puesto = i < puestos, esp = !puesto && i < puestos + espera, ultimo = i === meta - 1;
      const cae = puesto ? i >= puestos - nuevos : esp && d.nuevoEspera && i === puestos + espera - 1;
      return h("li", { class: "eu-sel-hueco" + (puesto ? " puesto" : esp ? " espera" : ultimo ? " regalo" : "") + (cae ? " nuevo" : ""), style: "--giro:" + [-9, 6, -4, 11, -13][i % 5] + "deg" },
        puesto || esp ? h("i", {}, d.emoji || "⭐") : ultimo ? h("i", {}, "🎁") : String(i + 1));
    });
    return h("div", { class: "eu-sel eu-sel-carton", role: "img", "data-no-traducir": "", "aria-label": f("Tarjeta de sellos: {a} de {n}. Premio: {p}", { a: puestos, n: meta, p: d.premio }) },
      h("div", { class: "eu-sel-lomo" }, h("b", {}, d.negocio), h("span", {}, puestos + " / " + meta)),
      h("ul", { class: "eu-sel-huecos", style: "--sel-fila:" + fila + ";margin:0" }, huecos),
      h("p", { class: "eu-sel-gana" }, tr("Premio:") + " ", h("b", {}, d.premio)));
  };
  if (!EU.alListo || !C) return; // en el panel solo hace falta el dibujo

  /* ---------- La tarjeta en la página ---------- */
  let sitio = null, reglas = null, tarjeta = null, clave = "", memoria = {}, neto = null, tira = null, dialogo = null, pedida = 0, tocado = false, avisado = false, porVolver = "", deLaCita = false, preguntado = false;
  const cajas = [];
  const leer = () => { try { return JSON.parse(localStorage.getItem(clave) || "null") || {}; } catch (_) { return {}; } };
  const guardar = (d) => { Object.assign(memoria, d); try { localStorage.setItem(clave, JSON.stringify(memoria)); } catch (_) { /* sin almacenamiento */ } };
  function llave() {
    if (!/^[0-9a-f]{32}$/.test(memoria.llave || "")) guardar({ llave: [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("") });
    return memoria.llave;
  }
  const rpc = (nombre, datos) => fetch(C.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/rpc/" + nombre, {
    method: "POST", headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify(datos),
  }).then((r) => { if (!r.ok) throw new Error("sellos " + r.status); return r.status === 204 ? null : r.json(); });

  // Las plantillas con citas hablan de citas
  const deCitas = () => cajas.some((x) => x.cita) || !!(EU.plantilla && EU.plantilla.agenda);
  const trC = (pedido, cita) => tr(deCitas() ? cita : pedido), fC = (pedido, cita, v) => f(deCitas() ? cita : pedido, v);
  const completo = (t) => { const w = K.telefono(t, EU.pais); return w && K.telefonoCompleto(w, EU.pais) && w.length >= 8 && w.length <= 15 ? w : ""; };
  const metaDe = () => (tarjeta ? tarjeta.meta : reglas.meta);
  const premioListo = () => (tarjeta && tarjeta.premios[0]) || "";
  const vale = () => (reglas.doble && !(tarjeta && (tarjeta.total || tarjeta.pendientes)) ? 2 : 1); // el primer pedido puede valer 2
  // Lo que lleva el pedido, sin el envío. null: todavía no se sabe (o el precio es a convenir)
  const llevado = () => { const x = cajas.find((y) => y.total); return x ? Number(x.total()) || null : neto; };
  const alcanza = () => { const n = llevado(); return n == null || n >= reglas.minimo; };
  // Dónde está el teléfono: el campo de la plantilla, el de Vendedores o el de la casilla
  const campoTel = (x) => x.tel || document.getElementById("ven-tel") || x.propio;
  const ajeno = (x) => campoTel(x) !== x.propio;
  // ¿Esta casilla ya tiene lo que hace falta para guardar el sello?
  const lista = (x) => (!ajeno(x) || x.si.checked) && !!completo(campoTel(x).value);
  const viva = () => cajas.find((x) => x.nodo && x.nodo.isConnected && x.nodo.offsetParent) || cajas.find((x) => x.nodo && x.nodo.isConnected) || null;
  // El número con el que se suma este pedido, o "" si no quiere o falta algo
  function telefono() {
    const x = reglas && viva();
    return x && alcanza() && lista(x) ? completo(campoTel(x).value) : "";
  }

  /* La casilla del formulario */
  function armarCaja(x) {
    const id = "eu-sel-" + Math.random().toString(36).slice(2, 8);
    x.titulo = h("b", {}); x.detalle = h("span", {}); x.barra = h("i", {});
    x.propio = h("input", { class: "eu-sel-tel", id, type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 20, enterkeyhint: "done", placeholder: EU.pais.ejemploTel });
    x.propio.value = memoria.tel || "";
    x.si = h("input", { type: "checkbox" }); x.si.checked = !!memoria.si;
    x.quieroPremio = h("input", { type: "checkbox" }); x.textoPremio = h("span", {});
    x.mal = h("p", { class: "eu-sel-mal", role: "alert", hidden: true }, tr("Revisa el número: le faltan cifras."));
    x.suyo = h("div", {}, h("label", { class: "eu-sel-et", for: id }, tr("Escribe tu WhatsApp para recibir tu sello")), x.propio);
    x.conAjeno = h("label", { class: "eu-sel-si" }, x.si, h("span", {}, tr("Sí, guarda mi sello con mi WhatsApp")));
    x.filaPremio = h("label", { class: "eu-sel-si" }, x.quieroPremio, x.textoPremio);
    x.estado = h("p", { class: "eu-sel-estado", role: "status" });
    x.nodo = h("div", { class: "eu-sel eu-sel-caja", role: "group", "aria-label": tr("Tarjeta de sellos"), "data-no-traducir": "" },
      h("div", { class: "eu-sel-cab" }, h("span", { class: "eu-sel-sello", "aria-hidden": "true" }, reglas.emoji), h("div", {}, x.titulo, x.detalle)),
      h("div", { class: "eu-sel-barra", "aria-hidden": "true" }, x.barra), x.filaPremio, x.suyo, x.conAjeno, x.mal, x.estado,
      h("p", { class: "eu-sel-chico" }, f("{negocio} guarda tu nombre y tu número solo para tu tarjeta. La borras cuando quieras.", { negocio: sitio.nombre }) + " ",
        h("a", { href: "https://" + (C.dominioBase || "tiendo.store") + "/privacidad/#sellos", target: "_blank", rel: "noopener" }, tr("Privacidad"))));
    x.propio.addEventListener("input", () => { x.mal.hidden = true; x.nodo.classList.remove("falta"); x.propio.removeAttribute("aria-invalid"); cajas.forEach((y) => { if (y !== x && y.propio) y.propio.value = x.propio.value; }); });
    x.propio.addEventListener("blur", () => { const falta = x.propio.value.trim() && !completo(x.propio.value); if (x.nodo.classList.contains("falta")) return; x.mal.hidden = !falta; if (falta) x.mal.textContent = tr("Revisa el número: le faltan cifras."); if (falta) x.propio.setAttribute("aria-invalid", "true"); });
    x.propio.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); x.propio.blur(); } });
    x.si.addEventListener("change", () => cajas.forEach((y) => { if (y.si) y.si.checked = x.si.checked; }));
    x.quieroPremio.addEventListener("change", () => cajas.forEach((y) => { if (y.quieroPremio) y.quieroPremio.checked = x.quieroPremio.checked; }));
    const lugar = x.despues || x.nombre.closest("label") || x.nombre.parentElement || x.nombre;
    lugar.after(x.nodo);
  }
  function pintarCajas() {
    if (!reglas) return;
    cajas.forEach((x) => {
      if (!x.nodo) armarCaja(x);
      const n = metaDe(), a = tarjeta ? tarjeta.sellos : 0, van = Math.min(n, a + (tarjeta ? tarjeta.pendientes : 0)), si = alcanza();
      const despues = Math.min(n, van + (si ? vale() : 0));
      x.titulo.textContent = !si ? f("Te faltan {m} para ganar tu sello", { m: EU.usd(reglas.minimo - llevado()) })
        : despues >= n ? trC("¡Con este pedido llenas tu tarjeta!", "¡Con esta cita llenas tu tarjeta!") : vale() === 2 ? trC("¡Este pedido vale 2 sellos!", "¡Esta cita vale 2 sellos!") : trC("Gana 1 sello con este pedido", "Gana 1 sello con esta cita");
      x.detalle.textContent = (van ? f("Llevas {a} de {n}.", { a: van, n }) + " " : "") + f("Con {n} ganas: {p}", { n, p: reglas.premio });
      x.barra.style.width = Math.max(4, (despues / n) * 100) + "%";
      const p = premioListo();
      x.filaPremio.hidden = !p; x.textoPremio.textContent = "🎁 " + fC("Quiero mi premio en este pedido: {p}", "Quiero mi premio en esta cita: {p}", { p });
      if (!p) x.quieroPremio.checked = false;
      x.suyo.hidden = !si || ajeno(x); x.conAjeno.hidden = !si || !ajeno(x);
      if (ajeno(x)) x.mal.hidden = true;
      pintarEstado(x);
    });
  }
  // Debajo del número: si el sello ya va con el pedido o si todavía falta algo
  function pintarEstado(x) {
    const va = lista(x), texto = va ? "✓ " + trC("Listo, tu sello va con este pedido.", "Listo, tu sello va con esta cita.")
      : ajeno(x) ? trC("Si no la marcas, el pedido sale sin sello.", "Si no la marcas, la cita queda sin sello.") : tr("Sin tu WhatsApp, el pedido sale sin sello.");
    x.estado.hidden = !alcanza() || (!va && x.nodo.classList.contains("falta")); x.estado.classList.toggle("va", va);
    if (x.estado.textContent !== texto) x.estado.textContent = texto;
    if (va) { x.mal.hidden = true; x.nodo.classList.remove("falta"); }
  }
  /* Nadie pide sin saberlo: si toca enviar y el sello quedó sin guardar, la casilla se lo dice una vez. El segundo toque
     envía igual, y a quien no lo quiso no se le vuelve a preguntar en 30 días. Un fallo aquí nunca frena un pedido. */
  const ENVIAR = "#enviar, #sendWa, #btnRes, #waBtn, [data-eu-boton]";
  function preguntar(e) {
    try {
      const b = reglas && !preguntado && e.target.closest && e.target.closest(ENVIAR);
      if (!b || b.closest(".eu-sel") || b.disabled || b.getAttribute("aria-disabled") === "true") return;
      const x = viva();
      if (!x || !x.nodo.offsetParent || !alcanza() || lista(x) || Date.now() - (memoria.no || 0) < 30 * 864e5) return;
      if (!x.nombre.value.trim() || (ajeno(x) && !completo(campoTel(x).value))) return; // le falta algo del pedido: eso lo dice la plantilla
      // Tiene que ser el botón del mismo formulario, y no «Agregar» u otro de la página
      const hoja = x.nodo.closest('dialog, [role="dialog"], [aria-modal="true"], form, section');
      if (!/^(enviar|sendWa|btnRes|waBtn)$/.test(b.id) && !(hoja && hoja.contains(b))) return;
      preguntado = true;
      e.preventDefault(); e.stopImmediatePropagation();
      const campo = ajeno(x) ? x.si : x.propio;
      x.mal.textContent = tr(ajeno(x) ? "¿Guardamos tu sello? Marca la casilla. Si no lo quieres, toca el botón otra vez."
        : x.propio.value.trim() ? "A tu número le faltan cifras. Complétalo, o toca el botón otra vez para pedir sin sello." : "¿Guardamos tu sello? Escribe tu WhatsApp. Si no lo quieres, toca el botón otra vez.");
      x.mal.hidden = false; x.nodo.classList.add("falta"); x.estado.hidden = true;
      x.nodo.scrollIntoView({ block: "center", behavior: EU.reducido ? "auto" : "smooth" });
      campo.focus({ preventScroll: true });
    } catch (_) { /* el pedido sigue su camino */ }
  }

  /* La tira de arriba */
  function pintarTira() {
    if (!reglas) return;
    if (!tira) {
      tira = h("div", { class: "eu-tira eu-sel eu-sel-tira", role: "region", "aria-label": tr("Tarjeta de sellos"), "data-no-traducir": "" });
      let caja = document.querySelector(".eu-tiras");
      if (!caja) { caja = h("div", { class: "eu-tiras" }); const l = document.querySelector("[data-eu-avisos]"); if (l) l.appendChild(caja); else document.body.prepend(caja); }
      caja.append(tira);
    }
    const p = premioListo(), n = metaDe();
    tira.classList.toggle("premio", !!p);
    tira.replaceChildren(
      h("span", { class: "eu-sel-dice" }, p ? "🎁 " + f("¡Tienes un premio! {p}", { p })
        : reglas.emoji + " " + (tarjeta ? f("Llevas {a} de {n} sellos para: {p}", { a: tarjeta.sellos, n, p: reglas.premio }) : f("Junta {n} sellos y gana: {p}", { n, p: reglas.premio }))),
      h("button", { type: "button", onclick: () => abrir(p ? "premio" : "ver") }, tr(p ? "Pedir mi premio" : tarjeta ? "Ver mi tarjeta" : "Cómo funciona")));
  }

  /* La hoja. modo: ver · enviado (acaba de pedir) · cita (acaba de apartarla) · sello (el dueño le puso uno) · premio */
  function abrir(modo, nuevos) {
    if (dialogo) dialogo.remove();
    const p = premioListo(), n = metaDe(), a = tarjeta ? tarjeta.sellos : 0, pend = tarjeta ? tarjeta.pendientes : 0, faltan = Math.max(0, n - a);
    if (modo === "premio" && !p) modo = "ver";
    const enviado = modo === "enviado" || modo === "cita";
    const titulo = modo === "premio" ? (tarjeta.premios.length > 1 ? f("¡Tienes {n} premios!", { n: tarjeta.premios.length }) : tr("¡Llenaste tu tarjeta!"))
      : enviado ? tr("¡Vas por tu sello!") : modo === "sello" ? tr(nuevos > 1 ? "¡Ganaste sellos nuevos!" : "¡Ganaste un sello!") : tarjeta ? tr("Tu tarjeta de sellos") : trC("Gana premios por comprar", "Gana premios por venir");
    const texto = modo === "premio" ? tr("Muestra esta pantalla en el negocio o pídelo por WhatsApp.")
      : modo === "cita" ? f("Cuando {negocio} te atienda, el sello queda puesto aquí.", { negocio: sitio.nombre })
      : modo === "enviado" ? f("Envía el mensaje en WhatsApp. Cuando {negocio} confirme tu pedido, el sello queda puesto aquí.", { negocio: sitio.nombre })
      : tarjeta ? (faltan === 1 ? tr("¡Te falta 1 sello para tu premio!") : f("Te faltan {n} sellos para tu premio.", { n: faltan })) + (pend ? " " + f(pend === 1 ? "Tienes 1 por confirmar." : "Tienes {n} por confirmar.", { n: pend }) : "")
      : fC("Cada pedido te acerca a tu premio en {negocio}.", "Cada cita te acerca a tu premio en {negocio}.", { negocio: sitio.nombre });
    const h2 = h("h2", { id: "eu-sel-titulo", tabindex: "-1" }, titulo);
    const cerrar = () => dialogo && dialogo.close();
    const extra = [reglas.minimo > 0 ? fC("Cuentan los pedidos desde {m}.", "Cuentan las citas desde {m}.", { m: EU.usd(reglas.minimo) }) : "", reglas.doble && !(tarjeta && tarjeta.total) ? trC("¡Tu primer pedido vale 2 sellos!", "¡Tu primera cita vale 2 sellos!") : ""].filter(Boolean).join(" ");
    const pasos = modo === "ver" && !p ? [h("ol", { class: "eu-sel-pasos" },
      h("li", {}, h("span", {}, trC("Haz tu pedido y escribe tu WhatsApp en la casilla de los sellos.", "Reserva tu cita y marca la casilla de los sellos."))),
      h("li", {}, h("span", {}, fC("Cuando {negocio} confirme tu pedido, te pone el sello.", "Cuando {negocio} te atienda, te pone el sello.", { negocio: sitio.nombre }))),
      h("li", {}, h("span", {}, f("Al llegar a {n} sellos, tu premio es gratis.", { n })))), extra ? h("p", { class: "eu-sel-texto" }, h("b", {}, extra)) : null] : null;
    const dentro = h("div", { class: "eu-sel-dentro" }, h("button", { class: "eu-sel-cerrar", type: "button", "aria-label": tr("Cerrar"), onclick: cerrar }, "×"), h2,
      modo === "premio" ? tarjeta.premios.map((x) => h("p", { class: "eu-sel-premio" }, h("i", { "aria-hidden": "true" }, "🎁"), x)) : null,
      h("p", { class: "eu-sel-texto" }, texto),
      // El premio se celebra con la tarjeta llena; debajo dice cómo va la nueva
      EU.tarjetaSellos(modo === "premio" ? { negocio: sitio.nombre, meta: n, sellos: n, emoji: reglas.emoji, premio: p }
        : { negocio: sitio.nombre, meta: n, sellos: a, pendientes: pend, emoji: reglas.emoji, premio: reglas.premio, nuevos: modo === "sello" ? nuevos : 0, nuevoEspera: enviado }),
      modo === "premio" ? h("p", { class: "eu-sel-texto" }, a > 0 ? f("Tu tarjeta nueva ya lleva {a} de {n}.", { a, n }) : tr("Ya tienes una tarjeta nueva para tu próximo premio.")) : null,
      pasos,
      modo === "premio" && EU.whatsapp() ? h("a", { class: "eu-sel-boton wa", target: "_blank", rel: "noopener", href: EU.wa("*¡Hola, " + sitio.nombre + "!* 🎉\nLlené mi tarjeta de sellos y gané: *" + p + "*" + (completo(memoria.tel) ? "\n*Mi tarjeta:* " + K.telefonoVisible(completo(memoria.tel)) : "") + "\n¿Cómo lo recibo?") }, tr("Pedir mi premio por WhatsApp")) : null,
      h("button", { class: modo === "premio" ? "eu-sel-borrar" : "eu-sel-boton", type: "button", onclick: cerrar }, tr(enviado ? "¡Listo!" : !tarjeta ? "Quiero mi primer sello" : deCitas() ? "Cerrar" : "Seguir comprando")),
      modo === "ver" && tarjeta ? botonBorrar(cerrar) : null,
      modo === "premio" || modo === "sello" ? papelitos() : null);
    dialogo = h("dialog", { class: "eu-sel eu-sel-hoja", "aria-labelledby": "eu-sel-titulo", "data-no-traducir": "", onclick: (e) => { if (e.target === dialogo) cerrar(); } }, dentro);
    const este = dialogo;
    este.addEventListener("keydown", (e) => e.stopPropagation()); // «Escape» cierra esta hoja y no la del pedido que está detrás
    este.addEventListener("close", () => { este.remove(); if (dialogo === este) dialogo = null; });
    document.body.append(este);
    if (este.showModal) este.showModal(); else este.setAttribute("open", "");
    h2.focus({ preventScroll: true }); este.scrollTop = 0;
  }
  // Borrar pide confirmar con un segundo toque: no se puede deshacer
  function botonBorrar(cerrar) {
    let seguro = false;
    const b = h("button", { class: "eu-sel-borrar", type: "button", onclick: async () => {
      if (!seguro) { seguro = true; b.textContent = tr("¿Seguro? Pierdes tus sellos y premios. Toca otra vez para borrar."); return; }
      b.disabled = true;
      try {
        await rpc("eu_sellos_borrar", { p_sitio: sitio.id, p_llave: llave() });
        memoria = {}; guardar({}); tarjeta = null;
        cajas.forEach((x) => { if (x.propio) { x.propio.value = ""; x.si.checked = false; } });
        pintar(); cerrar(); aviso("✓", tr("Listo, borramos tu tarjeta."));
      } catch (_) { b.disabled = false; seguro = false; b.textContent = tr("No se pudo borrar. Intenta de nuevo."); }
    } }, tr("Borrar mi tarjeta"));
    return b;
  }
  function papelitos() {
    if (EU.reducido) return null;
    const colores = ["#e4572e", "#f3a712", "#29a36a", "#2a6fdb", "#c13c8f"];
    return h("div", { class: "eu-sel-papelitos", "aria-hidden": "true" }, Array.from({ length: 26 }, (_, i) =>
      h("i", { style: `left:${(i * 37) % 100}%;background:${colores[i % 5]};--dura:${(1.9 + ((i * 7) % 10) / 8).toFixed(2)}s;--espera:${(((i * 13) % 9) / 14 + 0.5).toFixed(2)}s;--lado:${((i * 29) % 90) - 45}px;--vueltas:${360 + ((i * 53) % 540)}deg` })));
  }
  let relojAviso = 0;
  function aviso(emoji, texto) {
    document.querySelectorAll(".eu-sel-toast").forEach((x) => x.remove());
    const n = h("div", { class: "eu-sel eu-sel-toast", role: "status", "data-no-traducir": "" }, h("i", { "aria-hidden": "true" }, emoji), h("span", {}, texto));
    document.body.append(n);
    clearTimeout(relojAviso); relojAviso = setTimeout(() => n.remove(), 3600);
  }
  const pintar = () => { pintarTira(); pintarCajas(); };

  /* Lo que contesta la base */
  function recibir(r) {
    if (!r || typeof r !== "object" || !r.activo || !limpio(r.premio, 80)) return false;
    reglas = { meta: Number(r.meta) || 10, premio: limpio(r.premio, 80), emoji: limpio(r.emoji, 16) || "⭐", minimo: Math.max(0, Number(r.minimo) || 0), doble: !!r.doble };
    const t = r.tarjeta;
    tarjeta = t ? { sellos: Number(t.sellos) || 0, meta: Number(t.meta) || reglas.meta, pendientes: Number(t.pendientes) || 0, total: Number(t.total) || 0, ganados: Number(t.ganados) || 0, premios: (Array.isArray(t.premios) ? t.premios : []).map((x) => limpio(x, 80)).filter(Boolean) } : null;
    return true;
  }
  // ¿Le pusieron sellos desde la última vez que miró? Se celebra una sola vez.
  function celebrar() {
    const total = tarjeta ? tarjeta.total : 0, ganados = tarjeta ? tarjeta.ganados : 0, nuevos = total - (memoria.total || 0), premio = ganados > (memoria.ganados || 0) && premioListo();
    if (total !== (memoria.total || 0) || ganados !== (memoria.ganados || 0)) guardar({ total, ganados });
    if (nuevos <= 0) return false;
    const tapado = [...document.querySelectorAll('dialog[open], [aria-modal="true"]')].some((x) => x.offsetParent || x.open);
    if (tapado) aviso(reglas.emoji, tr(premio ? "¡Llenaste tu tarjeta!" : nuevos > 1 ? "¡Ganaste sellos nuevos!" : "¡Ganaste un sello!"));
    else abrir(premio ? "premio" : "sello", nuevos);
    return true;
  }
  async function pedir(codigo) {
    pedida = Date.now();
    const r = await rpc("eu_sellos_pagina", Object.assign({ p_sitio: sitio.id, p_llave: memoria.llave || null }, codigo ? { p_codigo: codigo } : {}));
    return recibir(r);
  }

  EU.sellos = {
    montar(nombre, op) { if (!nombre || !(sitio || !EU.sitio)) return; cajas.push(Object.assign({ nombre }, op)); if (reglas) pintarCajas(); },
    // Lo que se suma al pedido que se guarda (EU.registrarPedido)
    datos() {
      if (deLaCita) { deLaCita = false; return {}; } // la cita también se anota en Ventas: es un solo sello
      const tel = telefono();
      if (!tel) { if (preguntado) guardar({ no: Date.now() }); return {}; }
      const x = viva(), nombre = limpio(x.nombre.value, 60);
      guardar({ tel: campoTel(x).value.trim().slice(0, 20), si: true });
      return { p_sellos: { tel, llave: llave(), nombre } };
    },
    // El pedido ya salió: un sello por confirmar, y la hoja lo celebra cuando la persona vuelve de WhatsApp
    enviado(cita) {
      tarjeta = tarjeta || { sellos: 0, meta: reglas.meta, pendientes: 0, total: 0, ganados: 0, premios: [] };
      tarjeta.pendientes += vale();
      pintar();
      porVolver = cita ? "cita" : "enviado";
      if (cita) return; // la plantilla muestra «tu hora quedó apartada» con su botón de WhatsApp: no se tapa
      setTimeout(() => { if (porVolver && document.visibilityState === "visible") { porVolver = ""; abrir("enviado"); } }, 1500);
    },
    cita(id) {
      deLaCita = false;
      const d = this.datos();
      if (!d.p_sellos || !id) return;
      deLaCita = true;
      rpc("eu_sello_cita", { p_sitio: sitio.id, p_cita: id, p_sellos: d.p_sellos }).then(() => this.enviado(true)).catch(() => { /* la cita ya quedó apartada */ });
    },
    // El mensaje del pedido (no los de «tengo una pregunta») lleva el número de la tarjeta debajo del nombre
    enMensaje(texto) {
      const tel = telefono(), x = reglas && viva(), premio = x && x.quieroPremio.checked ? premioListo() : "";
      if (!tel && !premio) return texto;
      return String(texto).replace(/^(?:(\*)?(?:Cliente|Nombre|Titular):\*? |👤 ).*$/m, (linea, negrita) => {
        const n = (t) => (negrita ? "*" + t + "*" : t);
        return linea + (tel ? "\n🎟️ " + n("Tarjeta de sellos:") + " " + K.telefonoVisible(tel) : "") + (premio ? "\n🎁 " + n("Quiero mi premio:") + " " + premio : "");
      });
    },
  };

  // Cambió lo que lleva el pedido: la casilla al día, y con el primer producto que ya da sello se le cuenta (una vez)
  let porMirar = false, antes = null;
  function cambio() {
    if (!reglas || porMirar) return;
    porMirar = true;
    setTimeout(() => {
      porMirar = false;
      const n = llevado();
      if (n === antes) return;
      antes = n; pintarCajas();
      if (!tocado || avisado || !(n > 0) || !alcanza() || dialogo) return;
      avisado = true;
      const meta = metaDe(), van = (tarjeta ? tarjeta.sellos + tarjeta.pendientes : 0) + vale(), v = { a: van, n: meta };
      aviso(reglas.emoji, van >= meta ? trC("¡Con este pedido llenas tu tarjeta!", "¡Con esta cita llenas tu tarjeta!")
        : !telefono() ? (vale() === 2 ? trC("¡Gana 2 sellos con este pedido! Te los guardamos con tu WhatsApp.", "¡Gana 2 sellos con esta cita! Te los guardamos con tu WhatsApp.")
          : trC("¡Gana un sello con este pedido! Te lo guardamos con tu WhatsApp.", "¡Gana un sello con esta cita! Te lo guardamos con tu WhatsApp."))
        : vale() === 2 ? fC("¡Este pedido te da 2 sellos! Vas a llegar a {a} de {n}.", "¡Esta cita te da 2 sellos! Vas a llegar a {a} de {n}.", v)
        : fC("¡Este pedido te da un sello! Vas a llegar a {a} de {n}.", "¡Esta cita te da un sello! Vas a llegar a {a} de {n}.", v));
    }, 60);
  }
  // Cuánto lleva sin el envío: cada plantilla con promociones lo pregunta aquí cada vez que cambia. En las demás
  // («total»), que no avisan, se mira después de cada toque.
  if (EU.promos) {
    const calcular = EU.promos.calcular;
    EU.promos.calcular = function (subtotal) {
      const r = calcular.apply(EU.promos, arguments);
      neto = Math.max(0, Math.round(((Number(subtotal) || 0) - (Number(r && r.monto) || 0)) * 100) / 100);
      cambio();
      return r;
    };
  }
  ["pointerdown", "keydown"].forEach((e) => addEventListener(e, () => { tocado = true; }, { capture: true, passive: true }));
  addEventListener("click", preguntar, true);
  ["input", "change"].forEach((e) => document.addEventListener(e, () => { if (reglas) cajas.forEach((x) => { if (x.nodo) pintarEstado(x); }); }));
  ["click", "change"].forEach((e) => document.addEventListener(e, () => { if (cajas.some((x) => x.total)) cambio(); }));

  EU.alListo(function (s) {
    if (!s || s.demo || !s.id || EU.enPanel) return;
    sitio = s; clave = "eu:sellos:" + s.slug; memoria = leer();
    const u = new URL(location.href), codigo = /^[0-9a-f]{20}$/.test(u.searchParams.get("sello") || "") ? u.searchParams.get("sello") : "";
    if (codigo) { u.searchParams.delete("sello"); history.replaceState(history.state, "", u.toString()); llave(); }
    pedir(codigo).then((hay) => {
      if (!hay) return;
      return new Promise((ok) => { const l = h("link", { rel: "stylesheet", href: "/core/sellos.css", onload: ok, onerror: ok }); document.head.append(l); }).then(() => {
        if (EU.idiomaAgregar) EU.idiomaAgregar(IDIOMAS);
        pintar();
        if (EU.cliente && EU.cliente.olvidar) {
          const olvidar = EU.cliente.olvidar;
          EU.cliente.olvidar = function () { olvidar.apply(this, arguments); guardar({ tel: "", si: false, no: 0 }); cajas.forEach((x) => { if (x.propio) { x.propio.value = ""; x.si.checked = false; } }); };
        }
        document.addEventListener("eu:tel", pintarCajas); // Vendedores puso su campo del WhatsApp
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState !== "visible") return;
          if (porVolver) { const modo = porVolver; porVolver = ""; setTimeout(() => abrir(modo), 350); return; }
          if (tarjeta && tarjeta.pendientes && Date.now() - pedida > 30000) pedir().then((si) => { if (si) { pintar(); celebrar(); } }).catch(() => { /* sin conexión */ });
        });
        setTimeout(() => { if (!celebrar() && codigo) abrir("ver"); }, 700);
      });
    }).catch(() => { /* sin conexión o sin la función en la base: la página sigue igual */ });
  });

  const IDIOMAS = {
    "Tarjeta de sellos": ["Stamp card", "Cartão de selos", "Tessera a timbri"],
    "Tarjeta de sellos: {a} de {n}. Premio: {p}": ["Stamp card: {a} of {n}. Reward: {p}", "Cartão de selos: {a} de {n}. Prêmio: {p}", "Tessera a timbri: {a} di {n}. Premio: {p}"],
    "Premio:": ["Reward:", "Prêmio:", "Premio:"],
    "Revisa el número: le faltan cifras.": ["Check the number: some digits are missing.", "Confira o número: faltam dígitos.", "Controlla il numero: mancano delle cifre."],
    "Escribe tu WhatsApp para recibir tu sello": ["Enter your WhatsApp to get your stamp", "Escreva seu WhatsApp para receber seu selo", "Scrivi il tuo WhatsApp per ricevere il timbro"],
    "Listo, tu sello va con este pedido.": ["Done, your stamp goes with this order.", "Pronto, seu selo vai com este pedido.", "Fatto, il timbro parte con questo ordine."],
    "Listo, tu sello va con esta cita.": ["Done, your stamp goes with this visit.", "Pronto, seu selo vai com esta visita.", "Fatto, il timbro è legato a questo appuntamento."],
    "Sin tu WhatsApp, el pedido sale sin sello.": ["Without your WhatsApp, the order goes without a stamp.", "Sem o seu WhatsApp, o pedido sai sem selo.", "Senza il tuo WhatsApp, l'ordine parte senza timbro."],
    "Si no la marcas, el pedido sale sin sello.": ["If you don't tick it, the order goes without a stamp.", "Se você não marcar, o pedido sai sem selo.", "Se non la spunti, l'ordine parte senza timbro."],
    "Si no la marcas, la cita queda sin sello.": ["If you don't tick it, the visit won't earn a stamp.", "Se você não marcar, a visita fica sem selo.", "Se non la spunti, l'appuntamento resta senza timbro."],
    "¿Guardamos tu sello? Marca la casilla. Si no lo quieres, toca el botón otra vez.": ["Save your stamp? Tick the box. If you don't want it, tap the button again.", "Guardamos seu selo? Marque a caixa. Se não quiser, toque no botão de novo.", "Salviamo il timbro? Spunta la casella. Se non lo vuoi, tocca di nuovo il pulsante."],
    "¿Guardamos tu sello? Escribe tu WhatsApp. Si no lo quieres, toca el botón otra vez.": ["Save your stamp? Enter your WhatsApp. If you don't want it, tap the button again.", "Guardamos seu selo? Escreva seu WhatsApp. Se não quiser, toque no botão de novo.", "Salviamo il timbro? Scrivi il tuo WhatsApp. Se non lo vuoi, tocca di nuovo il pulsante."],
    "A tu número le faltan cifras. Complétalo, o toca el botón otra vez para pedir sin sello.": ["Your number is missing digits. Complete it, or tap the button again to order without a stamp.", "Faltam dígitos no seu número. Complete, ou toque no botão de novo para pedir sem selo.", "Al tuo numero mancano delle cifre. Completalo, o tocca di nuovo il pulsante per ordinare senza timbro."],
    "¡Gana un sello con este pedido! Te lo guardamos con tu WhatsApp.": ["Earn a stamp with this order! We save it with your WhatsApp.", "Ganhe um selo com este pedido! Guardamos com o seu WhatsApp.", "Guadagna un timbro con questo ordine! Lo salviamo con il tuo WhatsApp."],
    "¡Gana un sello con esta cita! Te lo guardamos con tu WhatsApp.": ["Earn a stamp with this visit! We save it with your WhatsApp.", "Ganhe um selo com esta visita! Guardamos com o seu WhatsApp.", "Guadagna un timbro con questo appuntamento! Lo salviamo con il tuo WhatsApp."],
    "¡Gana 2 sellos con este pedido! Te los guardamos con tu WhatsApp.": ["Earn 2 stamps with this order! We save them with your WhatsApp.", "Ganhe 2 selos com este pedido! Guardamos com o seu WhatsApp.", "Guadagna 2 timbri con questo ordine! Li salviamo con il tuo WhatsApp."],
    "¡Gana 2 sellos con esta cita! Te los guardamos con tu WhatsApp.": ["Earn 2 stamps with this visit! We save them with your WhatsApp.", "Ganhe 2 selos com esta visita! Guardamos com o seu WhatsApp.", "Guadagna 2 timbri con questo appuntamento! Li salviamo con il tuo WhatsApp."],
    "Sí, guarda mi sello con mi WhatsApp": ["Yes, save my stamp with my WhatsApp", "Sim, guarde meu selo com meu WhatsApp", "Sì, salva il mio timbro con il mio WhatsApp"],
    "{negocio} guarda tu nombre y tu número solo para tu tarjeta. La borras cuando quieras.": ["{negocio} keeps your name and number only for your card. Delete it anytime.", "{negocio} guarda seu nome e seu número só para o seu cartão. Apague quando quiser.", "{negocio} conserva nome e numero solo per la tua tessera. La cancelli quando vuoi."],
    "Privacidad": ["Privacy", "Privacidade", "Privacy"],
    "Te faltan {m} para ganar tu sello": ["Add {m} more to earn your stamp", "Faltam {m} para ganhar seu selo", "Ti mancano {m} per il timbro"],
    "¡Con este pedido llenas tu tarjeta!": ["This order completes your card!", "Com este pedido você completa o cartão!", "Con questo ordine completi la tessera!"],
    "¡Este pedido vale 2 sellos!": ["This order is worth 2 stamps!", "Este pedido vale 2 selos!", "Questo ordine vale 2 timbri!"],
    "Gana 1 sello con este pedido": ["Earn 1 stamp with this order", "Ganhe 1 selo com este pedido", "Guadagna 1 timbro con questo ordine"],
    "Llevas {a} de {n}.": ["You have {a} of {n}.", "Você tem {a} de {n}.", "Ne hai {a} su {n}."],
    "Con {n} ganas: {p}": ["Get {n} and win: {p}", "Com {n} você ganha: {p}", "Con {n} vinci: {p}"],
    "Quiero mi premio en este pedido: {p}": ["I want my reward with this order: {p}", "Quero meu prêmio neste pedido: {p}", "Voglio il mio premio in questo ordine: {p}"],
    "¡Tienes un premio! {p}": ["You have a reward! {p}", "Você tem um prêmio! {p}", "Hai un premio! {p}"],
    "Llevas {a} de {n} sellos para: {p}": ["You have {a} of {n} stamps for: {p}", "Você tem {a} de {n} selos para: {p}", "Hai {a} timbri su {n} per: {p}"],
    "Junta {n} sellos y gana: {p}": ["Collect {n} stamps and win: {p}", "Junte {n} selos e ganhe: {p}", "Raccogli {n} timbri e vinci: {p}"],
    "Pedir mi premio": ["Claim my reward", "Pedir meu prêmio", "Ritira il premio"],
    "Ver mi tarjeta": ["See my card", "Ver meu cartão", "Vedi la tessera"],
    "Cómo funciona": ["How it works", "Como funciona", "Come funziona"],
    "¡Tienes {n} premios!": ["You have {n} rewards!", "Você tem {n} prêmios!", "Hai {n} premi!"],
    "¡Llenaste tu tarjeta!": ["You completed your card!", "Você completou o cartão!", "Hai completato la tessera!"],
    "Tu tarjeta nueva ya lleva {a} de {n}.": ["Your new card already has {a} of {n}.", "Seu novo cartão já tem {a} de {n}.", "La nuova tessera ha già {a} su {n}."],
    "Ya tienes una tarjeta nueva para tu próximo premio.": ["You already have a new card for your next reward.", "Você já tem um cartão novo para o próximo prêmio.", "Hai già una tessera nuova per il prossimo premio."],
    "¡Vas por tu sello!": ["Your stamp is on its way!", "Seu selo está a caminho!", "Il tuo timbro è in arrivo!"],
    "¡Ganaste sellos nuevos!": ["You earned new stamps!", "Você ganhou selos novos!", "Hai guadagnato nuovi timbri!"],
    "¡Ganaste un sello!": ["You earned a stamp!", "Você ganhou um selo!", "Hai guadagnato un timbro!"],
    "Tu tarjeta de sellos": ["Your stamp card", "Seu cartão de selos", "La tua tessera a timbri"],
    "Gana premios por comprar": ["Win rewards for buying", "Ganhe prêmios ao comprar", "Vinci premi acquistando"],
    "Muestra esta pantalla en el negocio o pídelo por WhatsApp.": ["Show this screen at the store or claim it on WhatsApp.", "Mostre esta tela na loja ou peça pelo WhatsApp.", "Mostra questa schermata in negozio o richiedilo su WhatsApp."],
    "Envía el mensaje en WhatsApp. Cuando {negocio} confirme tu pedido, el sello queda puesto aquí.": ["Send the message on WhatsApp. When {negocio} confirms your order, the stamp appears here.", "Envie a mensagem no WhatsApp. Quando {negocio} confirmar seu pedido, o selo aparece aqui.", "Invia il messaggio su WhatsApp. Quando {negocio} conferma l'ordine, il timbro appare qui."],
    "Cuando {negocio} te atienda, el sello queda puesto aquí.": ["After your visit to {negocio}, the stamp appears here.", "Quando {negocio} atender você, o selo aparece aqui.", "Dopo la tua visita da {negocio}, il timbro appare qui."],
    "¡Te falta 1 sello para tu premio!": ["Just 1 stamp to go for your reward!", "Falta só 1 selo para o seu prêmio!", "Ti manca solo 1 timbro per il premio!"],
    "Te faltan {n} sellos para tu premio.": ["{n} stamps to go for your reward.", "Faltam {n} selos para o seu prêmio.", "Ti mancano {n} timbri per il premio."],
    "Tienes 1 por confirmar.": ["1 is waiting to be confirmed.", "Você tem 1 por confirmar.", "Ne hai 1 da confermare."],
    "Tienes {n} por confirmar.": ["{n} are waiting to be confirmed.", "Você tem {n} por confirmar.", "Ne hai {n} da confermare."],
    "Cada pedido te acerca a tu premio en {negocio}.": ["Every order brings you closer to your reward at {negocio}.", "Cada pedido deixa você mais perto do prêmio em {negocio}.", "Ogni ordine ti avvicina al premio da {negocio}."],
    "Cuentan los pedidos desde {m}.": ["Orders from {m} count.", "Contam os pedidos a partir de {m}.", "Valgono gli ordini da {m}."],
    "¡Tu primer pedido vale 2 sellos!": ["Your first order is worth 2 stamps!", "Seu primeiro pedido vale 2 selos!", "Il primo ordine vale 2 timbri!"],
    "Haz tu pedido y escribe tu WhatsApp en la casilla de los sellos.": ["Place your order and enter your WhatsApp in the stamps box.", "Faça seu pedido e escreva seu WhatsApp na caixa dos selos.", "Fai l'ordine e scrivi il tuo WhatsApp nel riquadro dei timbri."],
    "Cuando {negocio} confirme tu pedido, te pone el sello.": ["When {negocio} confirms your order, you get the stamp.", "Quando {negocio} confirmar seu pedido, você ganha o selo.", "Quando {negocio} conferma l'ordine, ricevi il timbro."],
    "Al llegar a {n} sellos, tu premio es gratis.": ["At {n} stamps, your reward is free.", "Ao chegar a {n} selos, seu prêmio é grátis.", "A {n} timbri, il premio è gratis."],
    "Cerrar": ["Close", "Fechar", "Chiudi"],
    "Pedir mi premio por WhatsApp": ["Claim my reward on WhatsApp", "Pedir meu prêmio pelo WhatsApp", "Richiedi il premio su WhatsApp"],
    "Seguir comprando": ["Keep shopping", "Continuar comprando", "Continua gli acquisti"],
    "¡Listo!": ["Got it!", "Pronto!", "Fatto!"],
    "Quiero mi primer sello": ["I want my first stamp", "Quero meu primeiro selo", "Voglio il mio primo timbro"],
    "Borrar mi tarjeta": ["Delete my card", "Apagar meu cartão", "Cancella la mia tessera"],
    "¿Seguro? Pierdes tus sellos y premios. Toca otra vez para borrar.": ["Are you sure? You'll lose your stamps and rewards. Tap again to delete.", "Tem certeza? Você perde seus selos e prêmios. Toque de novo para apagar.", "Sicuro? Perdi timbri e premi. Tocca di nuovo per cancellare."],
    "Listo, borramos tu tarjeta.": ["Done, your card was deleted.", "Pronto, apagamos seu cartão.", "Fatto, abbiamo cancellato la tessera."],
    "No se pudo borrar. Intenta de nuevo.": ["Couldn't delete it. Try again.", "Não foi possível apagar. Tente de novo.", "Impossibile cancellare. Riprova."],
    "¡Este pedido te da 2 sellos! Vas a llegar a {a} de {n}.": ["This order earns you 2 stamps! You'll be at {a} of {n}.", "Este pedido dá 2 selos! Você vai chegar a {a} de {n}.", "Questo ordine ti dà 2 timbri! Arriverai a {a} su {n}."],
    "¡Con esta cita llenas tu tarjeta!": ["This visit completes your card!", "Com esta visita você completa o cartão!", "Con questo appuntamento completi la tessera!"],
    "¡Esta cita vale 2 sellos!": ["This visit is worth 2 stamps!", "Esta visita vale 2 selos!", "Questo appuntamento vale 2 timbri!"],
    "Gana 1 sello con esta cita": ["Earn 1 stamp with this visit", "Ganhe 1 selo com esta visita", "Guadagna 1 timbro con questo appuntamento"],
    "Quiero mi premio en esta cita: {p}": ["I want my reward on this visit: {p}", "Quero meu prêmio nesta visita: {p}", "Voglio il mio premio in questo appuntamento: {p}"],
    "Gana premios por venir": ["Win rewards for coming back", "Ganhe prêmios ao vir", "Vinci premi a ogni visita"],
    "Cada cita te acerca a tu premio en {negocio}.": ["Every visit brings you closer to your reward at {negocio}.", "Cada visita deixa você mais perto do prêmio em {negocio}.", "Ogni appuntamento ti avvicina al premio da {negocio}."],
    "Cuentan las citas desde {m}.": ["Visits from {m} count.", "Contam as visitas a partir de {m}.", "Valgono gli appuntamenti da {m}."],
    "¡Tu primera cita vale 2 sellos!": ["Your first visit is worth 2 stamps!", "Sua primeira visita vale 2 selos!", "Il primo appuntamento vale 2 timbri!"],
    "Reserva tu cita y marca la casilla de los sellos.": ["Book your visit and tick the stamps box.", "Marque seu horário e marque a caixa dos selos.", "Prenota e spunta la casella dei timbri."],
    "Cuando {negocio} te atienda, te pone el sello.": ["After your visit to {negocio}, you get the stamp.", "Quando {negocio} atender você, você ganha o selo.", "Dopo la tua visita da {negocio}, ricevi il timbro."],
    "¡Esta cita te da 2 sellos! Vas a llegar a {a} de {n}.": ["This visit earns you 2 stamps! You'll be at {a} of {n}.", "Esta visita dá 2 selos! Você vai chegar a {a} de {n}.", "Questo appuntamento ti dà 2 timbri! Arriverai a {a} su {n}."],
    "¡Esta cita te da un sello! Vas a llegar a {a} de {n}.": ["This visit earns you a stamp! You'll be at {a} of {n}.", "Esta visita dá um selo! Você vai chegar a {a} de {n}.", "Questo appuntamento ti dà un timbro! Arriverai a {a} su {n}."],
    "¡Este pedido te da un sello! Vas a llegar a {a} de {n}.": ["This order earns you a stamp! You'll be at {a} of {n}.", "Este pedido dá um selo! Você vai chegar a {a} de {n}.", "Questo ordine ti dà un timbro! Arriverai a {a} su {n}."],
  };
})();
