/* Vendedores en la página del negocio (Vitrina Neón, Boutique y Tecnología; sql/2026-12-22b_vendedores.sql).
   Cada vendedor comparte su enlace: ?v=ana, o ?v=ana-ig para saber que vino de Instagram. El teléfono de quien
   compra recuerda quién lo trajo (manda el primero) y el pedido sale a nombre de ese vendedor.
   Si el dueño no prendió los vendedores, aquí no cambia nada: ni campo nuevo ni datos.
   La plantilla llama a EU.vendedores.montar(campo del nombre), y al enviar a falta() y lineas().
   EU.registrarPedido (core/sitio.js) agrega solo los datos(). */
(function () {
  "use strict";
  const EU = window.EU, C = window.EU_CONFIG;
  if (!EU || !EU.alListo || !C) return;
  const CANALES = { ig: "Instagram", fb: "Facebook", tt: "TikTok", wa: "WhatsApp" };
  const tr = (t) => (EU.t ? EU.t(t) : t);
  const limpio = (v) => { const m = /^([a-z0-9]{1,24})(?:-(ig|fb|tt|wa))?$/.exec(String(v || "").trim().toLowerCase()); return m ? m[0] : ""; };
  const quien = (v) => v.split("-")[0];
  const numeros = (t) => String(t || "").replace(/\D/g, "");
  let clave = "", estado = { activo: false, v: "", nombre: "" }, ancla = null, conError = false, entrada = null;
  const leer = () => { try { return JSON.parse(localStorage.getItem(clave) || "null") || {}; } catch (_) { return {}; } };
  const guardar = (d) => { try { localStorage.setItem(clave, JSON.stringify(Object.assign(leer(), d))); } catch (_) { /* sin almacenamiento */ } };

  function poner() {
    if (!estado.activo || !ancla || entrada) return;
    entrada = Object.assign(document.createElement("input"), { type: "tel", id: "ven-tel", maxLength: 20, autocomplete: "tel", placeholder: EU.pais && EU.pais.id !== "VE" ? "" : "0414-1234567", value: String(leer().tel || "").slice(0, 20) });
    const etiqueta = Object.assign(document.createElement("label"), { htmlFor: "ven-tel", textContent: tr("Tu WhatsApp") });
    const caja = Object.assign(document.createElement("div"), { className: "campo", id: "campo-ven-tel" });
    caja.append(etiqueta, entrada);
    if (conError) caja.append(Object.assign(document.createElement("p"), { className: "error", id: "e-ven-tel", hidden: true }));
    ancla.after(caja);
    entrada.addEventListener("input", () => { const e = document.getElementById("e-ven-tel"); if (e) e.hidden = true; caja.dispatchEvent(new CustomEvent("eu:tel", { bubbles: true })); });
    caja.dispatchEvent(new CustomEvent("eu:tel", { bubbles: true }));
  }

  EU.vendedores = {
    montar(campoNombre, op) { ancla = campoNombre; conError = !!(op && op.error); poner(); },
    falta() { return entrada && (numeros(entrada.value).length < 7 || numeros(entrada.value).length > 15) ? ["Escribe tu número de WhatsApp.", entrada] : null; },
    // Lo que se suma al mensaje. Va en español, como todo el pedido.
    lineas(negrita) {
      const n = (t) => (negrita === false ? t : "*" + t + "*"), canal = CANALES[estado.v.split("-")[1]];
      return [].concat(entrada && entrada.value.trim() ? [n("WhatsApp:") + " " + entrada.value.trim().replace(/[^\d+()\s.-]/g, "").slice(0, 20)] : [],
        estado.activo && estado.nombre ? [n("Vendedor:") + " " + estado.nombre + (canal ? " (" + canal + ")" : "")] : []);
    },
    datos() {
      const d = {};
      if (estado.v) d.p_vendedor = estado.v;
      if (entrada && entrada.value.trim()) { d.p_cliente = entrada.value.trim().slice(0, 40); guardar({ tel: entrada.value.trim().slice(0, 20) }); }
      return d;
    },
  };

  EU.alListo(function (sitio) {
    if (!sitio || sitio.demo || !sitio.id || EU.enPanel) return;
    if (EU.idiomaAgregar) EU.idiomaAgregar({
      "Tu WhatsApp": ["Your WhatsApp", "Seu WhatsApp", "Il tuo WhatsApp"],
      "Escribe tu número de WhatsApp.": ["Enter your WhatsApp number.", "Escreva seu número de WhatsApp.", "Scrivi il tuo numero WhatsApp."],
    });
    clave = "eu:vendedor:" + sitio.slug;
    const antes = limpio(leer().v), enlace = limpio(new URLSearchParams(location.search).get("v"));
    // Mientras responde la base (o si no responde): el que ya recuerda este teléfono o el del enlace
    estado.v = antes && !(enlace && quien(enlace) === quien(antes) && enlace.includes("-")) ? antes : enlace || antes;
    if (EU.cliente && EU.cliente.olvidar) {
      const olvidar = EU.cliente.olvidar;
      EU.cliente.olvidar = function () { olvidar.apply(this, arguments); guardar({ tel: "" }); if (entrada) entrada.value = ""; };
    }
    fetch(C.supabaseUrl.replace(/\/+$/, "") + "/rest/v1/rpc/eu_vendedor_pagina", {
      method: "POST", headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_sitio: sitio.id, p_guardado: antes || null, p_enlace: enlace || null }),
    }).then((r) => (r.ok ? r.json() : null)).then((r) => {
      if (!r || typeof r !== "object" || Array.isArray(r)) return;
      if (!r.activo) { estado = { activo: false, v: "", nombre: "" }; return; }
      const v = r.vendedor && limpio(r.vendedor.v);
      if (!v) estado = { activo: true, v: "", nombre: "" };
      else {
        // El canal: el del enlace de hoy si es del mismo vendedor; si no, el de la vez que lo trajo
        const con = [enlace, antes].find((x) => x && quien(x) === v && x.includes("-"));
        estado = { activo: true, v: con || v, nombre: String(r.vendedor.nombre || "").slice(0, 40) };
        guardar({ v: estado.v });
      }
      poner();
    }).catch(() => { /* sin conexión: el pedido sigue igual */ });
  });
})();
