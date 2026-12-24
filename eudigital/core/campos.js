/* Editor de formularios a partir de una lista de campos.
   Cada plantilla describe lo que el cliente puede cambiar (datos.js) y este archivo
   arma los controles: textos, precios, fotos, listas, horarios, colores... */
(function () {
  "use strict";
  const EU = window.EU;
  const K = window.EU_CATALOGOS;
  const h = EU.h;
  let contadorId = 0;
  const nuevoId = (p) => (p || "c") + "-" + (++contadorId) + "-" + Math.random().toString(36).slice(2, 6);
  const FLECHA = '<svg class="flecha" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

  /* País del negocio (EU.pais, core/util.js). Los textos de ayuda están escritos para Venezuela: en
     otro país, «en dólares» y los montos de ejemplo ($20) pasan a su moneda (core/catalogos.js). */
  EU.textoPais = function (t) {
    const p = EU.pais;
    if (!p || p.id === "VE" || typeof t !== "string") return t;
    const x = K.textoDelPais(t, p);
    if (x !== t && EU.idiomaComo) EU.idiomaComo(t, x, (s) => K.textoDelPais(s, p));
    return x;
  };
  const TEXTOS_DEF = ["etiqueta", "ayuda", "placeholder", "placeholderA", "placeholderB", "texto"];
  const delPais = new WeakMap();
  function alPais(def) {
    const p = EU.pais;
    if (!p || p.id === "VE" || !def || typeof def !== "object") return def;
    const c = delPais.get(def);
    if (c && c._pais === p.id) return c;
    const x = Object.assign({}, def, { _pais: p.id });
    TEXTOS_DEF.forEach((k) => { if (typeof def[k] === "string") x[k] = EU.textoPais(def[k]); });
    delPais.set(def, x);
    return x;
  }
  // Donde el punto separa los miles (pesos y euros), «5.000» es cinco mil
  const conMiles = () => !!EU.pais && (EU.pais.decimales === 0 || EU.pais.moneda === "EUR");
  const leerNumero = (v) => {
    const s = String(v == null ? "" : v).trim();
    return conMiles() && /^-?\d{1,3}(\.\d{3})+$/.test(s) ? Number(s.replace(/\./g, "")) : EU.numero(s);
  };

  /* ---------- Avisos y ventanas ---------- */
  let avisoT;
  EU.aviso = function (texto, mal) {
    document.querySelectorAll(".aviso-flota").forEach((x) => x.remove());
    const a = h("div", { class: "aviso-flota" + (mal ? " mal" : ""), role: mal ? "alert" : "status" }, texto);
    document.body.append(a);
    clearTimeout(avisoT);
    avisoT = setTimeout(() => a.remove(), mal ? 4200 : 2400);
  };

  EU.modal = function ({ titulo, ancho, construir, alCerrar }) {
    const idT = nuevoId("t");
    const cuerpo = h("div", { class: "modal-cuerpo" });
    const pie = h("div", { class: "modal-pie" });
    const d = h("dialog", { class: "modal" + (ancho ? " ancho" : ""), "aria-labelledby": idT },
      h("div", { class: "modal-cab" }, h("h2", { id: idT }, titulo), h("button", { class: "cerrar-x", type: "button", "aria-label": "Cerrar", onclick: () => d.close() }, "×")),
      cuerpo, pie);
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    d.addEventListener("close", () => { d.remove(); if (alCerrar) alCerrar(); });
    document.body.append(d);
    const m = { d, cuerpo, pie, cerrar: () => { if (d.open) d.close(); }, titulo: (t) => { d.querySelector("h2").textContent = t; } };
    if (construir) construir(m);
    pie.hidden = !pie.childNodes.length;
    d.showModal();
    return m;
  };

  /* ---------- Editor ---------- */
  EU.crearEditor = function (op) {
    const raiz = op.raiz;
    const condicionales = [];

    const norm = (x) => (typeof x === "string" || typeof x === "number")
      ? { id: String(x), nombre: String(x) }
      // Se guarda el resto de la opción (familia de la letra, forma del botón, descripción) para las muestras
      : Object.assign({}, x, { id: x.id == null ? "" : String(x.id), nombre: String(x.nombre || x.titulo || x.talla || x.id || "") });
    function opcionesDe(def) {
      const o = def.opciones;
      if (Array.isArray(o)) return o.map(norm);
      // Opciones armadas con lo que hay en la página (ej: departamentos y categorías juntos)
      if (typeof o === "function") { let l = []; try { l = o(raiz()); } catch (_) { l = []; } return Array.isArray(l) ? l.filter((x) => x != null).map(norm) : []; }
      if (o && o.desde) { const l = EU.obtener(raiz(), o.desde); return Array.isArray(l) ? l.filter((x) => x != null && x !== "").map(norm) : []; }
      return [];
    }
    function enlace(def, obj) {
      const ruta = def.clave != null ? def.clave : def.ruta;
      if (ruta === "$nombre") return { get: () => op.nombre(), set: (v) => op.nombre(v) };
      const base = () => (obj || raiz());
      return { get: () => EU.obtener(base(), ruta), set: (v) => EU.poner(base(), ruta, v) };
    }
    function cambio(def, extra) {
      for (let i = condicionales.length - 1; i >= 0; i--) {
        const c = condicionales[i];
        if (!c.el.isConnected) { condicionales.splice(i, 1); continue; }
        c.el.hidden = !c.visible();
      }
      if (op.alCambiar) op.alCambiar(def, extra);
    }
    function caja(def, control, { legend } = {}) {
      const id = def._id || (def._id = nuevoId("f"));
      const etq = def.etiqueta ? (legend ? h("legend", {}, def.etiqueta) : h("label", { for: id }, def.etiqueta)) : null;
      const ayuda = def.ayuda ? h("p", { class: "ayuda", id: id + "-ayuda" }, def.ayuda) : null;
      const err = h("p", { class: "error-campo", role: "alert", hidden: true });
      const el = legend
        ? h("div", { class: "campo", "data-tipo": def.tipo }, h("fieldset", {}, etq, control, ayuda), err)
        : h("div", { class: "campo", "data-tipo": def.tipo }, etq, control, ayuda, err);
      el._error = (t) => { err.textContent = t || ""; err.hidden = !t; };
      return el;
    }
    const idDe = (def) => def._id || (def._id = nuevoId("f"));

    /* Muchas opciones (26 letras, 36 mascotas) alargan Apariencia varias pantallas en el teléfono: se ven las
       primeras `n` y un botón abre las demás. La elegida siempre se ve, aunque esté más abajo en la lista.
       cont._plegar se llama cada vez que cambia la elegida. */
    function plegar(cont, selector, n, textoAbrir) {
      const ops = () => [...cont.querySelectorAll(selector)];
      if (ops().length <= n + 2) return cont;
      let abierta = false;
      const boton = h("button", { class: "btn btn-sec btn-chico ver-todas", type: "button", "aria-expanded": "false" });
      cont._plegar = () => {
        ops().forEach((x, i) => { x.hidden = !abierta && i >= n && x.getAttribute("aria-pressed") !== "true"; });
        boton.textContent = abierta ? "Ver menos" : textoAbrir;
        boton.setAttribute("aria-expanded", String(abierta));
      };
      boton.addEventListener("click", () => {
        abierta = !abierta;
        cont._plegar();
        if (!abierta) cont.scrollIntoView({ block: "nearest" });
      });
      cont._plegar();
      return h("div", { class: "plegada" }, cont, boton);
    }

    /* ---------- IA en el panel (textos) ----------
       op.ia lo da el panel del dueño (panel/panel.js): estado() dice si la IA está lista y cuánto le queda
       este mes, pedir(accion, datos) le pide los textos a la función eu-ia. La IA solo escribe descripciones
       de productos y servicios (listas con precio) y respuestas de preguntas frecuentes. Nunca opiniones de
       clientes ni presentaciones del equipo: inventar eso sería engañar a los clientes. */
    const ICONO_IA = '<svg class="ia-icono" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10.5 2.5 12.6 8.4l5.9 2.1-5.9 2.1-2.1 5.9-2.1-5.9-5.9-2.1 5.9-2.1z"/><path fill="currentColor" d="m18.5 14.5 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z"/></svg>';
    const NO_RESPONDIO = "La IA no respondió esta vez. Intenta de nuevo; no se gastó de tu cupo.";
    function modoIA(def) {
      if (!op.ia || !def || !Array.isArray(def.campos)) return null;
      const desc = def.campos.find((c) => c && (c.clave === "desc" || c.clave === "descripcion") && (c.tipo === "area" || c.tipo === "texto"));
      if (!desc) return null;
      if (def.ruta === "preguntas") return { tipo: "preguntas", desc };
      return def.precio ? { tipo: "productos", desc } : null;
    }
    const iaLista = (s) => !!(s && s.lista && s.activa);
    function textoSaldo(s) {
      const t = (s && s.texto) || {};
      const limite = Number(t.limite) || 0, quedan = Math.max(0, limite - (Number(t.usados) || 0));
      if (quedan === 1) return "Te queda 1 de " + limite + " textos con IA este mes.";
      return quedan > 0 ? "Te quedan " + quedan + " de " + limite + " textos con IA este mes." : "Ya usaste los " + limite + " textos con IA de este mes. Se renuevan el día 1.";
    }
    const refrescarSaldos = () => { const s = op.ia && op.ia.saldo(); if (s) document.querySelectorAll(".ia-saldo").forEach((e) => { e.textContent = e.dataset.cupo ? textoCupo(s, e.dataset.cupo) : textoSaldo(s); }); };
    function botonIA() {
      const txt = h("span", {});
      const btn = h("button", { class: "btn btn-sec btn-chico btn-ia", type: "button" }, h("span", { class: "ia-ico", html: ICONO_IA }), txt);
      btn._texto = (t) => { txt.textContent = t; };
      btn._ocupado = (si) => { btn.disabled = si; if (si) { btn.setAttribute("aria-busy", "true"); txt.textContent = "Escribiendo…"; } else btn.removeAttribute("aria-busy"); };
      return btn;
    }
    // Cuántas lecturas de menú o propuestas de colores le quedan este mes
    function quedanDe(s, tipo) { const t = (s && s[tipo]) || {}; return Math.max(0, (Number(t.limite) || 0) - (Number(t.usados) || 0)); }
    function textoCupo(s, tipo) {
      const t = (s && s[tipo]) || {}, limite = Number(t.limite) || 0, quedan = quedanDe(s, tipo);
      const nombre = tipo === "menu" ? ["lectura de menú", "lecturas de menú"] : tipo === "foto" ? ["foto", "fotos"] : ["propuesta de colores", "propuestas de colores"];
      if (!limite) return "Tu plan no incluye " + nombre[1] + " con IA.";
      if (!quedan) return limite === 1 ? "Ya usaste la " + nombre[0] + " con IA de este mes. Se renueva el día 1." : "Ya usaste las " + limite + " " + nombre[1] + " con IA de este mes. Se renuevan el día 1.";
      return quedan === 1 ? "Te queda 1 " + nombre[0] + " con IA este mes." : "Te quedan " + quedan + " de " + limite + " " + nombre[1] + " con IA este mes.";
    }
    // Una foto (archivo o enlace) achicada para mandarla a la IA: JPEG (el menú) o PNG (el logo, que puede
    // tener partes transparentes). Devuelve { mime, datos } en base64.
    function imagenParaIA(fuente, max, png) {
      return new Promise((ok, mal) => {
        const img = new Image();
        let url = "";
        if (typeof fuente === "string") { img.crossOrigin = "anonymous"; url = fuente; }
        else url = URL.createObjectURL(fuente);
        img.onload = () => {
          try {
            const k = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
            const cv = document.createElement("canvas");
            cv.width = Math.max(1, Math.round((img.naturalWidth || 1) * k)); cv.height = Math.max(1, Math.round((img.naturalHeight || 1) * k));
            const cx = cv.getContext("2d");
            if (!png) { cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height); }
            cx.drawImage(img, 0, 0, cv.width, cv.height);
            const mime = png ? "image/png" : "image/jpeg";
            const datos = cv.toDataURL(mime, 0.85).split(",")[1] || "";
            if (typeof fuente !== "string") URL.revokeObjectURL(url);
            datos.length > 100 ? ok({ mime, datos }) : mal(new Error("vacía"));
          } catch (e) { mal(e); }
        };
        img.onerror = () => mal(new Error("No pudimos abrir esa foto. Prueba con otra en JPG o PNG."));
        img.src = url;
      });
    }
    const ICONO_FOTO = '<svg class="ia-icono" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9 4 7.2 6H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-3.2L15 4zm3 4.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/></svg>';
    // Lo que la IA necesita saber de un producto o servicio: nombre, categoría y los datos que el dueño ya
    // puso (presentaciones, código, ingredientes…), sin precios ni fotos.
    function datosParaIA(lista, it, descDef) {
      const campos = (lista.campos || []).filter(Boolean);
      const tituloClave = lista.titulo || "nombre";
      const cat = campos.find((c) => c.tipo === "selector" && (c.clave === "cat" || c.clave === "categoria" || (lista.agrupar && c.clave === lista.agrupar.clave)));
      const nombreDe = (c, v) => { const o = opcionesDe(c).find((x) => x.id === String(v)); return o ? o.nombre : ""; };
      const detalles = [];
      campos.forEach((c) => {
        if (c === cat || c === descDef || c.clave === descDef.clave || c.clave === tituloClave || /^(icono|dibujo|tapa)$/.test(c.clave)) return;
        const v = it[c.clave];
        let t = "";
        if (c.tipo === "texto" || c.tipo === "numero") t = v == null ? "" : String(v).trim();
        else if (c.tipo === "selector") t = nombreDe(c, v);
        else if (c.tipo === "multi") t = (Array.isArray(v) ? v : []).map((id) => nombreDe(c, id)).filter(Boolean).slice(0, 8).join(", ");
        else if (c.tipo === "etiquetas") t = (Array.isArray(v) ? v : []).map((x) => String(x).trim()).filter(Boolean).slice(0, 8).join(", ");
        else if (c.tipo === "pares") t = (Array.isArray(v) ? v : []).filter(Array.isArray).map((p) => (c.dinero ? String(p[0] || "") : [p[0], p[1]].filter(Boolean).join(": ")).trim()).filter(Boolean).slice(0, 6).join(", ");
        if (t && t !== "0") detalles.push((c.etiqueta || c.clave) + ": " + t.slice(0, 100));
      });
      return {
        id: String(it.id || ""), nombre: String(it[tituloClave] || "").trim(), categoria: cat ? nombreDe(cat, it[cat.clave]) : "",
        detalles: detalles.join(" · ").slice(0, 300), actual: String(it[descDef.clave] || "").trim(),
      };
    }
    // «Escribir con IA» debajo de una descripción o de la respuesta de una pregunta (def._ia lo pone la
    // lista al abrir el elemento). Lo escrito se puede deshacer.
    function iaEnCampo(def, b, control, el) {
      const x = def._ia, esPregunta = x.modo === "preguntas";
      const tituloClave = x.lista.titulo || "nombre";
      const btn = botonIA();
      const saldo = h("p", { class: "ia-saldo" });
      const nota = h("p", { class: "ia-nota", role: "status", hidden: true });
      const contador = el.querySelector(".contador");
      const fila = h("div", { class: "ia-fila" }, btn, contador);
      const caja = h("div", { class: "ia-campo", hidden: true }, fila, saldo, nota);
      if (contador) caja.hidden = false; // el contador de letras se ve aunque la IA no esté lista
      btn.hidden = true; saldo.hidden = true;
      el.insertBefore(caja, el.querySelector(".ayuda") || el.querySelector(".error-campo"));
      const rotular = () => btn._texto(String(b.get() || "").trim() ? "Mejorar con IA" : esPregunta ? "Escribir la respuesta con IA" : "Escribir con IA");
      const poner = (v) => { control.value = v; control.dispatchEvent(new Event("input")); };
      rotular();
      control.addEventListener("input", () => { if (!btn.disabled) rotular(); });
      op.ia.estado().then((s) => {
        if (!iaLista(s)) return;
        caja.hidden = false; btn.hidden = false; saldo.hidden = false; saldo.textContent = textoSaldo(s);
      });
      btn.addEventListener("click", async () => {
        const it = x.item;
        const titulo = String(it[tituloClave] || "").trim();
        if (!titulo || (x.lista.nuevo && titulo === String(x.lista.nuevo[tituloClave] || "").trim())) {
          el._error(esPregunta ? "Escribe primero la pregunta." : "Escribe primero el nombre."); return;
        }
        el._error("");
        nota.hidden = true; nota.classList.remove("mal");
        const antes = String(b.get() || "");
        const max = def.max || (def.tipo === "texto" ? 200 : 300);
        btn._ocupado(true);
        try {
          const r = esPregunta
            ? await op.ia.pedir("respuesta", { pregunta: titulo, actual: antes, max })
            : await op.ia.pedir("descripciones", { item: x.lista.item, max, productos: [datosParaIA(x.lista, it, def)] });
          const nuevo = esPregunta ? r && r.texto : r && r.textos && r.textos[0] && r.textos[0].texto;
          if (!nuevo) throw new Error(NO_RESPONDIO);
          poner(String(nuevo).slice(0, max));
          nota.replaceChildren("Escrito con IA: revísalo antes de guardar. ",
            h("button", { class: "btn-enlace", type: "button", onclick: () => { poner(antes); nota.hidden = true; control.focus(); } }, "Deshacer"));
          nota.hidden = false;
        } catch (e) {
          nota.textContent = (e && e.message) || NO_RESPONDIO; nota.classList.add("mal"); nota.hidden = false;
        } finally {
          btn._ocupado(false); rotular(); refrescarSaldos();
        }
      });
    }

    const TIPOS = {
      // Sacar los colores del logo con IA (Apariencia → Colores propios). Usa el logo que ya subió o una
      // foto que elija. Lo que propone se puede deshacer.
      iaColores() {
        const el = h("div", { class: "campo ia-campo", "data-tipo": "iaColores", hidden: true });
        if (!op.ia) return el;
        const btn = botonIA();
        btn._texto("Sacar los colores de mi logo con IA");
        const archivo = h("input", { type: "file", accept: "image/*", hidden: true });
        const saldo = h("p", { class: "ia-saldo", "data-cupo": "colores" });
        const nota = h("p", { class: "ia-nota", role: "status", hidden: true });
        el.append(h("div", { class: "ia-fila" }, btn, archivo), saldo, nota);
        const rutas = ["principal", "acento", "fondo"];
        const repintarColores = () => document.querySelectorAll(".campo-color").forEach((c) => c._repintar && c._repintar());
        op.ia.estado().then((s) => {
          if (!iaLista(s) || !(Number(s.colores && s.colores.limite) > 0)) return;
          el.hidden = false; saldo.textContent = textoCupo(s, "colores");
        });
        async function pedir(fuente) {
          nota.hidden = true; nota.classList.remove("mal");
          btn._ocupado(true); btn._texto("Mirando tu logo…");
          try {
            const imagen = await imagenParaIA(fuente, 512, true);
            const r = await op.ia.pedir("colores", { imagen });
            if (!r || !EU.color(r.principal)) throw new Error(NO_RESPONDIO);
            const antes = EU.clonar(EU.obtener(raiz(), "tema.colores") || {});
            rutas.forEach((k) => { if (EU.color(r[k])) EU.poner(raiz(), "tema.colores." + k, EU.color(r[k])); });
            cambio({ ruta: "tema.colores.principal" });
            repintarColores();
            nota.replaceChildren(h("span", {}, "Listo: tu página tiene los colores de tu logo. Mírala y cámbialos si quieres."), " ",
              h("button", { class: "btn-enlace", type: "button", onclick: () => {
                EU.poner(raiz(), "tema.colores", antes); cambio({ ruta: "tema.colores.principal" }); repintarColores(); nota.hidden = true;
              } }, "Deshacer"));
            nota.hidden = false;
          } catch (e) {
            nota.textContent = (e && e.message) || NO_RESPONDIO; nota.classList.add("mal"); nota.hidden = false;
          } finally {
            btn._ocupado(false); btn._texto("Sacar los colores de mi logo con IA");
            const s = op.ia.saldo(); if (s) saldo.textContent = textoCupo(s, "colores");
          }
        }
        btn.addEventListener("click", () => {
          const s = op.ia.saldo();
          if (s && !quedanDe(s, "colores")) { nota.textContent = textoCupo(s, "colores"); nota.classList.add("mal"); nota.hidden = false; return; }
          const logo = EU.url(EU.obtener(raiz(), "negocio.logo"));
          // Con logo subido se usa ese; si no se puede leer (o no hay), se pide una foto
          if (logo) pedir(logo).catch(() => archivo.click()); else archivo.click();
        });
        archivo.addEventListener("change", () => { const f = archivo.files && archivo.files[0]; archivo.value = ""; if (f) pedir(f); });
        return el;
      },

      nota(def) { return h("p", { class: "banda azul" }, def.texto || def.etiqueta || ""); },

      texto(def, obj) {
        const b = enlace(def, obj);
        const inp = h("input", { class: "entrada", type: "text", id: idDe(def), value: b.get() == null ? "" : String(b.get()), maxlength: def.max || 200, placeholder: def.placeholder || "", autocomplete: "off" });
        if (def.ayuda) inp.setAttribute("aria-describedby", idDe(def) + "-ayuda");
        if (def.usuario) { inp.setAttribute("autocapitalize", "none"); inp.setAttribute("autocorrect", "off"); inp.spellcheck = false; }
        const el = caja(def, inp);
        inp.addEventListener("input", () => { b.set(inp.value); el._error(""); cambio(def); });
        inp.addEventListener("blur", () => {
          const v = inp.value.trim();
          if (v !== inp.value) { inp.value = v; b.set(v); cambio(def); }
          if (def.requerido && !v) el._error("Este dato no puede quedar vacío.");
        });
        el._validar = () => (def.requerido && !String(b.get() || "").trim() ? (el._error("Este dato no puede quedar vacío."), false) : true);
        if (def._ia && op.ia) iaEnCampo(def, b, inp, el);
        return el;
      },

      telefono(def, obj) {
        const b = enlace(def, obj);
        // Ejemplo con el código del país del negocio: 584141234567, 56912345678, 5491123456789…
        const p = EU.pais || K.pais("VE");
        const ejemplo = K.telefono(p.ejemploTel, p);
        const inp = h("input", { class: "entrada num", type: "tel", inputmode: "tel", id: idDe(def), value: b.get() || "", maxlength: 20, placeholder: def.placeholder || ejemplo, autocomplete: "off" });
        const ver = h("p", { class: "equivale" });
        const el = caja(def, inp);
        el.insertBefore(ver, el.querySelector(".ayuda") || el.lastChild);
        const pintar = () => {
          const d = EU.soloNumeros(inp.value);
          if (!d) { ver.textContent = ""; return; }
          if (d.startsWith("0")) { ver.textContent = "Quítale el 0 del principio y ponle el código del país. Ej: " + (p.id === "VE" ? "58 414 1234567" : p.prefijo + " " + ejemplo.slice(p.prefijo.length)) + "."; return; }
          ver.textContent = "Los pedidos llegan a: " + (d.startsWith("58") && d.length === 12 ? "+" + d + " (" + EU.telefonoVisible(d) + ")" : EU.telefonoVisible(d));
        };
        inp.addEventListener("input", () => { b.set(EU.soloNumeros(inp.value)); pintar(); cambio(def); });
        inp.addEventListener("blur", () => { inp.value = EU.soloNumeros(inp.value); });
        pintar();
        return el;
      },

      area(def, obj) {
        const b = enlace(def, obj);
        const max = def.max || 300;
        const ta = h("textarea", { class: "entrada", id: idDe(def), rows: def.filas || 3, maxlength: max, placeholder: def.placeholder || "", value: b.get() || "" });
        const cont = h("span", { class: "contador", "aria-hidden": "true" });
        const pintar = () => { cont.textContent = ta.value.length + "/" + max; };
        ta.addEventListener("input", () => { b.set(ta.value); pintar(); cambio(def); });
        ta.addEventListener("blur", () => { const v = ta.value.trim(); if (v !== ta.value) { ta.value = v; b.set(v); pintar(); cambio(def); } });
        pintar();
        const el = caja(def, ta);
        el.insertBefore(cont, ta.nextSibling);
        if (def._ia && op.ia) iaEnCampo(def, b, ta, el);
        return el;
      },

      /* Un monto en la moneda del país del negocio: $8.50 (dólares), $8.500 (pesos, sin decimales),
         8,50 € (euros). Con def.usd va siempre en dólares (lo que se le paga a Tiendo). */
      dinero(def, obj) {
        const b = enlace(def, obj);
        const p = EU.pais || K.pais("VE");
        const enUsd = !!def.usd || p.moneda === "USD";
        const pesos = !enUsd && p.decimales === 0, euros = !enUsd && p.moneda === "EUR";
        const simbolo = enUsd ? (p.moneda === "USD" ? "$" : "US$") : p.simbolo;
        const mostrar = (n) => { n = Number(n) || 0; return pesos ? String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") : euros ? n.toFixed(2).replace(".", ",") : n.toFixed(2); };
        const leer = (v) => (enUsd ? EU.numero(v) : K.leerDinero(v, p));
        const redondear = (n) => (pesos ? Math.round(n) : Math.round(n * 100) / 100);
        const inp = h("input", { type: "text", inputmode: pesos ? "numeric" : "decimal", id: idDe(def), value: mostrar(b.get()), autocomplete: "off" });
        const equiv = h("p", { class: "equivale" });
        // Los bolívares, solo en Venezuela
        const pintarBs = () => {
          const t = p.bcv && !def.usd ? Number(EU.obtener(raiz(), "tasa.valor")) || 0 : 0;
          const n = Number(b.get()) || 0;
          equiv.textContent = t > 0 && n > 0 ? "Bs " + EU.fmtBs.format(n * t) + " con la tasa de hoy" : "";
        };
        inp.addEventListener("input", () => {
          const n = leer(inp.value);
          const ok = inp.value.trim() === "" || (Number.isFinite(n) && n >= 0);
          inp.setAttribute("aria-invalid", String(!ok));
          if (ok) { b.set(inp.value.trim() === "" ? 0 : redondear(n)); pintarBs(); cambio(def); }
        });
        inp.addEventListener("blur", () => { if (inp.getAttribute("aria-invalid") !== "true") inp.value = mostrar(b.get()); });
        inp.addEventListener("focus", () => { if (Number(leer(inp.value)) === 0) inp.select(); });
        pintarBs();
        const el = caja(def, euros ? h("div", { class: "con-prefijo" }, inp, h("span", { class: "der" }, "€")) : h("div", { class: "con-prefijo" }, h("span", {}, simbolo), inp));
        el.insertBefore(equiv, el.querySelector(".ayuda") || el.lastChild);
        return el;
      },

      numero(def, obj) {
        const b = enlace(def, obj);
        const inp = h("input", { type: "text", inputmode: def.decimal ? "decimal" : "numeric", id: idDe(def), value: String(b.get() == null ? "" : b.get()), autocomplete: "off" });
        const limitar = (n) => Math.min(def.max == null ? Infinity : def.max, Math.max(def.min == null ? -Infinity : def.min, n));
        inp.addEventListener("input", () => {
          const n = leerNumero(inp.value);
          const ok = Number.isFinite(n);
          inp.setAttribute("aria-invalid", String(!ok && inp.value.trim() !== ""));
          if (ok) { b.set(def.decimal ? n : Math.round(n)); cambio(def); }
        });
        inp.addEventListener("blur", () => {
          const n = limitar(Number(b.get()) || 0);
          b.set(def.decimal ? n : Math.round(n)); inp.value = String(b.get()); inp.setAttribute("aria-invalid", "false"); cambio(def);
        });
        const ctl = def.sufijo ? h("div", { class: "con-prefijo" }, inp, h("span", { class: "der" }, def.sufijo)) : (inp.className = "entrada num", inp);
        return caja(def, ctl);
      },

      /* Un punto en el mapa { lat, lng }: con la ubicación del teléfono, marcándolo en el mapa o
         pegando un enlace de Google Maps. Usa EU.geo (core/mapa.js). */
      ubicacion(def, obj) {
        const b = enlace(def, obj);
        const info = h("p", { class: "suave" });
        const error = h("p", { class: "error-campo", role: "alert", hidden: true });
        const mal = (t) => { error.textContent = t; error.hidden = false; };
        const poner = (p) => { b.set(EU.geo.punto(p.lat, p.lng)); error.hidden = true; pintar(); cambio(def); };
        const gps = h("button", { class: "btn btn-sec btn-chico", type: "button" }, def.textoGps || "Usar mi ubicación");
        const mapa = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Marcarlo en el mapa");
        const pegar = h("input", { class: "entrada", type: "text", id: idDe(def), autocomplete: "off", placeholder: "O pega aquí un enlace de Google Maps" });
        function pintar() {
          const p = b.get();
          if (EU.geo && EU.geo.valido(p)) info.replaceChildren("Guardado: ", h("a", { href: EU.geo.enlace(p), target: "_blank", rel: "noopener" }, "ver en Google Maps"), " (" + EU.geo.texto(p) + ")");
          else info.textContent = def.vacio || "Todavía no has marcado el punto.";
        }
        gps.addEventListener("click", () => {
          if (!EU.geo) return mal("No se pudo cargar el mapa. Recarga la página.");
          gps.disabled = true; gps.textContent = "Buscando…";
          EU.geo.miUbicacion().then(poner, (e) => mal(e.message)).finally(() => { gps.disabled = false; gps.textContent = def.textoGps || "Usar mi ubicación"; });
        });
        mapa.addEventListener("click", () => {
          if (!EU.geo) return mal("No se pudo cargar el mapa. Recarga la página.");
          const p = b.get();
          EU.geo.elegir({ inicio: EU.geo.valido(p) ? p : null, titulo: def.tituloMapa || "Marca el punto en el mapa" }).then((x) => { if (x) poner(x); });
        });
        pegar.addEventListener("change", () => {
          if (!pegar.value.trim()) return;
          const p = EU.geo && EU.geo.deTexto(pegar.value);
          if (p) { poner(p); pegar.value = ""; }
          else mal("No encontramos el punto en ese enlace. Si es un enlace corto (maps.app.goo.gl), ábrelo y copia el enlace largo de arriba, o márcalo en el mapa.");
        });
        pintar();
        return caja(def, h("div", { class: "campos" }, info, h("div", { class: "acciones" }, gps, mapa), pegar, error), { legend: true });
      },

      // Fecha (AAAA-MM-DD). Vacía = sin fecha
      fecha(def, obj) {
        const b = enlace(def, obj);
        const v = String(b.get() || "");
        const inp = h("input", { class: "entrada", type: "date", id: idDe(def), value: /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "" });
        inp.addEventListener("change", () => { b.set(/^\d{4}-\d{2}-\d{2}$/.test(inp.value) ? inp.value : ""); cambio(def); });
        return caja(def, inp);
      },

      interruptor(def, obj) {
        const b = enlace(def, obj);
        const inp = h("input", { type: "checkbox", role: "switch", checked: !!b.get() });
        inp.addEventListener("change", () => { b.set(inp.checked); cambio(def); });
        const el = h("div", { class: "campo", "data-tipo": "interruptor" },
          h("label", { class: "interruptor" + (def.peligro ? " peligro" : "") }, h("span", { class: "txt" }, h("b", {}, def.etiqueta), def.ayuda ? h("span", { class: "ayuda" }, def.ayuda) : null), inp));
        return el;
      },

      selector(def, obj) {
        const b = enlace(def, obj);
        const ops = opcionesDe(def);
        const actual = b.get() == null ? "" : String(b.get());
        const corto = ops.length && ops.length <= 3 && ops.every((o) => o.nombre.length <= 16) && !def.lista;
        if (corto) {
          const seg = h("div", { class: "segmento", role: "group", "aria-label": def.etiqueta || "" });
          const pintar = () => seg.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === String(b.get() == null ? "" : b.get()))));
          ops.forEach((o) => seg.append(h("button", { type: "button", "data-v": o.id, onclick: () => { b.set(o.id); pintar(); cambio(def); } }, o.nombre)));
          pintar();
          return caja(def, seg, { legend: true });
        }
        const sel = h("select", { class: "entrada", id: idDe(def) });
        if (!ops.some((o) => o.id === actual)) sel.append(h("option", { value: actual, disabled: true, selected: true }, ops.length ? "Elige una opción" : "No hay opciones todavía"));
        ops.forEach((o) => sel.append(h("option", { value: o.id, selected: o.id === actual }, o.nombre)));
        sel.addEventListener("change", () => { b.set(sel.value); cambio(def); });
        return caja(def, sel);
      },

      multi(def, obj) {
        const b = enlace(def, obj);
        const ops = opcionesDe(def);
        let arr = b.get();
        if (!Array.isArray(arr)) { arr = []; b.set(arr); }
        const chips = h("div", { class: "chips", role: "group", "aria-label": def.etiqueta || "" });
        const el = caja(def, chips, { legend: true });
        const pintar = () => chips.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", String(b.get().map(String).includes(x.dataset.v))));
        ops.forEach((o) => chips.append(h("button", {
          class: "chip", type: "button", "data-v": o.id,
          onclick: () => {
            const a = b.get().map(String);
            const i = a.indexOf(o.id);
            if (i > -1) {
              if (def.minimo && a.length <= def.minimo) { el._error("Deja al menos " + def.minimo + "."); return; }
              a.splice(i, 1);
            } else a.push(o.id);
            // se guarda en el mismo orden de las opciones
            b.set(ops.map((x) => x.id).filter((id) => a.includes(id)));
            el._error(""); pintar(); cambio(def);
          },
        }, o.nombre)));
        if (!ops.length) chips.append(h("p", { class: "ayuda" }, "Todavía no hay opciones para elegir."));
        pintar();
        return el;
      },

      color(def, obj) {
        const b = enlace(def, obj);
        const fila = h("div", { class: "color-fila" });
        const el = caja(def, fila);
        el.classList.add("campo-color");
        const pintar = () => {
          const v = EU.color(b.get());
          fila.replaceChildren();
          const pick = h("input", { type: "color", value: v || "#2a44c8", "aria-label": def.etiqueta || "Color" });
          const txt = h("input", { class: "entrada", type: "text", value: v ? v.toUpperCase() : "", placeholder: "#RRGGBB", maxlength: 7, "aria-label": (def.etiqueta || "Color") + " en código" });
          pick.addEventListener("input", () => { b.set(pick.value); txt.value = pick.value.toUpperCase(); cambio(def, { vivo: true }); });
          pick.addEventListener("change", () => { b.set(pick.value); cambio(def); if (!v) pintar(); });
          txt.addEventListener("change", () => {
            const c = EU.color(txt.value.startsWith("#") ? txt.value : "#" + txt.value);
            if (c) { b.set(c); pick.value = c; txt.value = c.toUpperCase(); cambio(def); if (!v) pintar(); }
            else if (!txt.value.trim() && def.opcional) { b.set(""); cambio(def); pintar(); }
            else txt.value = (EU.color(b.get()) || "").toUpperCase();
          });
          if (!v && def.opcional) {
            fila.append(h("span", { class: "muestra-vacia" }, "Sin"), h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { b.set(pick.value); cambio(def); pintar(); } }, "Elegir color"));
          } else {
            fila.append(pick, txt);
            if (def.opcional) fila.append(h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { b.set(""); cambio(def); pintar(); } }, "Quitar"));
          }
        };
        pintar();
        el._repintar = pintar;
        return el;
      },

      foto(def, obj) {
        const b = enlace(def, obj);
        const mini = h("div", { class: "foto-mini" + (def.forma === "redonda" ? " redonda" : "") + (def.cubre ? " cubre" : "") });
        const archivo = h("input", { type: "file", accept: "image/*", hidden: true });
        const btnSubir = h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => archivo.click() }, "Subir foto");
        const btnGaleria = def.galeria && op.galeria && op.galeria.length ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: elegirGaleria }, "Elegir de la plantilla") : null;
        const btnQuitar = h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { b.set(""); pintar(); cambio(def); } }, "Quitar");
        const el = caja(def, h("div", { class: "foto-fila" }, mini, h("div", { class: "acciones" }, btnSubir, btnGaleria, btnQuitar), archivo), { legend: true });
        function pintar(cargando) {
          const u = (EU.miniatura || EU.url)(b.get());
          mini.replaceChildren(u ? h("img", { src: u, alt: "" }) : h("span", {}, "Sin foto"));
          if (cargando) mini.append(h("span", { class: "cargando" }, "Subiendo"));
          btnQuitar.hidden = !u;
          btnSubir.textContent = u ? "Cambiar foto" : "Subir foto";
        }
        function elegirGaleria() {
          EU.modal({
            titulo: "Fotos de la plantilla", ancho: true,
            construir: (m) => {
              m.cuerpo.append(h("p", { class: "ayuda" }, "Toca una para usarla."),
                h("div", { class: "galeria" }, op.galeria.map((g) => h("button", { type: "button", onclick: () => { b.set(g.src); pintar(); cambio(def); m.cerrar(); } },
                  h("img", { src: g.src, alt: "", loading: "lazy" }), g.nombre))));
            },
          });
        }
        archivo.addEventListener("change", async () => {
          const f = archivo.files && archivo.files[0];
          archivo.value = "";
          if (!f) return;
          pintar(true);
          try { const url = await op.subirFoto(f, { max: def.max || 1000 }); b.set(url); cambio(def); EU.aviso("Foto lista. Recuerda guardar los cambios."); }
          catch (e) { EU.aviso(e.message || "No se pudo subir la foto.", true); }
          pintar();
        });
        pintar();
        return el;
      },

      fotos(def, obj) {
        const b = enlace(def, obj);
        if (!Array.isArray(b.get())) b.set([]);
        const rejilla = h("div", { class: "fotos-rejilla" });
        const archivo = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
        const btn = h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => archivo.click() }, "Agregar fotos");
        const estado = h("p", { class: "ayuda", "aria-live": "polite" });
        const el = caja(def, h("div", { class: "campos" }, rejilla, h("div", { class: "acciones" }, btn, archivo), estado), { legend: true });
        const maximo = def.maximo || 12;
        function pintar() {
          const a = b.get();
          rejilla.replaceChildren(...a.map((u, i) => h("div", { class: "foto-mini" },
            h("img", { src: EU.url(u), alt: "Foto " + (i + 1), loading: "lazy" }),
            h("button", { class: "foto-quitar", type: "button", "aria-label": "Quitar foto " + (i + 1), onclick: () => { a.splice(i, 1); pintar(); cambio(def); } }, "×"),
            a.length > 1 ? h("span", { class: "foto-mover" },
              i > 0 ? h("button", { type: "button", "aria-label": "Mover antes", onclick: () => { [a[i - 1], a[i]] = [a[i], a[i - 1]]; pintar(); cambio(def); } }, "‹") : null,
              i < a.length - 1 ? h("button", { type: "button", "aria-label": "Mover después", onclick: () => { [a[i + 1], a[i]] = [a[i], a[i + 1]]; pintar(); cambio(def); } }, "›") : null) : null)));
          if (!a.length) rejilla.append(h("p", { class: "ayuda" }, "Sin fotos."));
          btn.disabled = a.length >= maximo;
        }
        archivo.addEventListener("change", async () => {
          const fs = Array.from(archivo.files || []).slice(0, maximo - b.get().length);
          archivo.value = "";
          for (let i = 0; i < fs.length; i++) {
            estado.textContent = `Subiendo ${i + 1} de ${fs.length}`;
            try { const url = await op.subirFoto(fs[i], { max: def.max || 1000 }); b.get().push(url); pintar(); cambio(def); }
            catch (e) { EU.aviso(e.message || "No se pudo subir una foto.", true); }
          }
          estado.textContent = fs.length ? "Fotos listas. Recuerda guardar los cambios." : "";
        });
        pintar();
        return el;
      },

      etiquetas(def, obj) {
        const b = enlace(def, obj);
        if (!Array.isArray(b.get())) b.set([]);
        const chips = h("div", { class: "chips" });
        const inp = h("input", { class: "entrada", type: "text", maxlength: def.largo || 30, placeholder: def.placeholder || "Escribe y toca Agregar", "aria-label": "Nueva: " + (def.etiqueta || "") });
        const agregar = () => {
          const v = inp.value.trim();
          if (!v) return;
          const a = b.get();
          if (a.length >= (def.max || 20)) { el._error("Llegaste al máximo de " + (def.max || 20) + "."); return; }
          if (!a.includes(v)) a.push(v);
          inp.value = ""; el._error(""); pintar(); cambio(def);
        };
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); agregar(); } });
        const el = caja(def, h("div", { class: "campos" }, chips, h("div", { class: "fila-agregar" }, inp, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: agregar }, "Agregar"))), { legend: true });
        function pintar() {
          const a = b.get();
          chips.replaceChildren(...a.map((t, i) => h("span", { class: "chip" }, t, h("button", { class: "x", type: "button", "aria-label": "Quitar " + t, onclick: () => { a.splice(i, 1); pintar(); cambio(def); } }, "×"))));
          if (!a.length) chips.append(h("span", { class: "ayuda" }, "Ninguna todavía."));
        }
        pintar();
        return el;
      },

      pares(def, obj) {
        const b = enlace(def, obj);
        if (!Array.isArray(b.get())) b.set([]);
        const filas = h("div", { class: "pares" });
        const btn = h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { b.get().push(["", ""]); pintar(true); cambio(def); } }, def.boton || "Agregar dato");
        const el = caja(def, h("div", { class: "campos" }, filas, h("div", {}, btn)), { legend: true });
        function pintar(enfocar) {
          const a = b.get();
          filas.replaceChildren(...a.map((par, i) => {
            const k = h("input", { class: "entrada", type: "text", value: par[0] || "", maxlength: 30, placeholder: def.placeholderA || "Dato", "aria-label": "Nombre del dato " + (i + 1) });
            const v = h("input", { class: "entrada", type: "text", value: par[1] || "", maxlength: 80, placeholder: def.placeholderB || "Valor", "aria-label": "Valor del dato " + (i + 1) });
            k.addEventListener("input", () => { par[0] = k.value; cambio(def); });
            v.addEventListener("input", () => { par[1] = v.value; cambio(def); });
            return h("div", { class: "par" }, k, v, h("button", { class: "quitar", type: "button", "aria-label": "Quitar dato " + (i + 1), onclick: () => { a.splice(i, 1); pintar(); cambio(def); } }, "×"));
          }));
          if (!a.length) filas.append(h("p", { class: "ayuda" }, "Sin datos."));
          btn.disabled = a.length >= (def.max || 8);
          if (enfocar) { const ins = filas.querySelectorAll(".par input"); if (ins.length) ins[ins.length - 2].focus(); }
        }
        pintar();
        return el;
      },

      horario(def, obj) {
        const b = enlace(def, obj);
        if (!b.get() || typeof b.get() !== "object") b.set({});
        const cont = h("div", { class: "horario" });
        [1, 2, 3, 4, 5, 6, 0].forEach((d) => {
          const H = b.get();
          const v = Array.isArray(H[d]) && H[d][0] ? H[d] : null;
          const sw = h("input", { type: "checkbox", role: "switch", checked: !!v, "aria-label": K.dias[d] + " abierto" });
          const a = h("input", { type: "time", value: v ? v[0] : "09:00", "aria-label": K.dias[d] + " abre" });
          const z = h("input", { type: "time", value: v ? (v[1] === "24:00" ? "00:00" : v[1]) : "18:00", "aria-label": K.dias[d] + " cierra" });
          const horas = h("div", { class: "horas" }, a, h("span", { class: "suave" }, "a"), z);
          const cerrado = h("span", { class: "cerrado-txt" }, "Cerrado");
          const pintar = () => { horas.hidden = !sw.checked; cerrado.hidden = sw.checked; };
          const guardar = () => { b.get()[d] = sw.checked ? [a.value || "09:00", z.value || "18:00"] : null; pintar(); cambio(def); };
          sw.addEventListener("change", guardar); a.addEventListener("change", guardar); z.addEventListener("change", guardar);
          pintar();
          cont.append(h("div", { class: "dia" }, h("b", {}, K.dias[d]), h("label", { class: "interruptor" }, sw), h("div", {}, horas, cerrado)));
        });
        const el = caja(def, cont, { legend: true });
        return el;
      },

      tasa(def, obj) {
        const b = enlace(def, obj);
        if (!b.get() || typeof b.get() !== "object") b.set({ valor: 0, fecha: "", auto: true });
        const t = b.get();
        // Tasa del BCV automática (encendida de entrada) o la que pone el dueño a mano
        let bcvHoy = null;
        const sw = h("input", { type: "checkbox", role: "switch", checked: t.auto !== false });
        const bcv = h("p", { class: "equivale tasa-bcv" }, EU.t ? EU.t("Consultando la tasa del BCV…") : "Consultando la tasa del BCV…");
        const pintarBcv = () => {
          const loc = EU.idioma && EU.idioma !== "es" && EU.idiomaInfo ? EU.idiomaInfo.locale : "es-VE";
          const dia = bcvHoy && /^\d{4}-\d{2}-\d{2}$/.test(bcvHoy.fecha) ? new Date(bcvHoy.fecha + "T12:00:00Z").toLocaleDateString(loc, { day: "numeric", month: "long", timeZone: "UTC" }) : "";
          bcv.textContent = bcvHoy ? "$1 = Bs " + EU.fmtBs.format(bcvHoy.valor) + " · BCV" + (dia ? ", " + dia : "") + ". Tu página la usa sola y se actualiza cada día."
            : "Ahora no pudimos consultar el BCV. Mientras tanto, tu página usa la última tasa que tenía" + (b.get().valor > 0 ? " o la que pusiste a mano (Bs " + EU.fmtBs.format(b.get().valor) + ")." : ".");
        };
        if (EU.pedirTasaBCV) EU.pedirTasaBCV().then((x) => { bcvHoy = x; pintarBcv(); });
        const inp = h("input", { type: "text", inputmode: "decimal", id: idDe(def), value: t.valor ? EU.fmtBs.format(t.valor) : "", placeholder: "Ej: 36,50", autocomplete: "off" });
        const info = h("p", { class: "equivale" });
        const pintar = () => {
          const x = b.get();
          info.textContent = x.valor > 0 ? `$1 = Bs ${EU.fmtBs.format(x.valor)}. ${x.fecha === EU.hoyISO() ? "Actualizada hoy." : x.fecha ? "Actualizada el " + EU.fecha(x.fecha) + "." : ""}` : "Sin tasa: los precios se muestran solo en dólares.";
        };
        inp.addEventListener("input", () => {
          const n = EU.numero(inp.value);
          const ok = inp.value.trim() === "" || (Number.isFinite(n) && n >= 0);
          inp.setAttribute("aria-invalid", String(!ok));
          if (!ok) return;
          b.get().valor = inp.value.trim() === "" ? 0 : Math.round(n * 10000) / 10000;
          b.get().fecha = EU.hoyISO();
          pintar(); cambio(def);
        });
        inp.addEventListener("blur", () => { const x = b.get(); if (x.valor) inp.value = EU.fmtBs.format(x.valor); });
        pintar();
        const manual = h("div", { class: "tasa-manual" }, h("div", { class: "con-prefijo" }, h("span", {}, "Bs"), inp, h("span", { class: "der" }, "por $1")), info);
        const modo = () => { manual.hidden = b.get().auto !== false; bcv.hidden = !manual.hidden; };
        sw.addEventListener("change", () => {
          b.get().auto = sw.checked;
          // Al pasar a mano, arranca con la tasa del BCV de hoy para no empezar en blanco
          if (!sw.checked && !(b.get().valor > 0) && bcvHoy) { b.get().valor = bcvHoy.valor; b.get().fecha = EU.hoyISO(); inp.value = EU.fmtBs.format(bcvHoy.valor); pintar(); }
          modo(); cambio(def);
        });
        modo();
        const el = caja(def, h("div", { class: "tasa-campo" },
          h("label", { class: "interruptor" }, h("span", { class: "txt" }, h("b", {}, "Usar la tasa del BCV"), h("span", { class: "ayuda" }, "Se actualiza sola cada día. Apágala si prefieres poner tu propia tasa.")), sw),
          bcv, manual));
        return el;
      },

      // Mascota bailarina: una cuadrícula con todos los personajes bailando el baile elegido
      // (plegada: se ven las primeras y «Ver todas las mascotas» abre el resto)
      mascotas(def) {
        const M = window.EU_MASCOTAS, b = enlace(def);
        const baile = () => EU.obtener(op.raiz(), def.rutaBaile) || "meneo";
        const cont = h("div", { class: "mascotas", role: "group", "aria-label": def.etiqueta });
        // Primero las del negocio (P.mascotas: la botella en la licorería, la muela en el consultorio…)
        const sug = (op.plantilla && Array.isArray(op.plantilla.mascotas) ? op.plantilla.mascotas : []).filter((id) => M.existe(id));
        const orden = (x) => (sug.indexOf(x.id) < 0 ? sug.length : sug.indexOf(x.id));
        const opciones = [{ id: "ninguna", nombre: "Sin mascota" }, ...M.personajes.slice().sort((a, b) => orden(a) - orden(b))];
        const pintar = () => {
          cont.querySelectorAll(".mascota-op").forEach((x, i) => {
            x.setAttribute("aria-pressed", String((b.get() || "ninguna") === opciones[i].id));
            const d = x.querySelector(".eu-mascota"); if (d) d.className = "eu-mascota eu-baile-" + baile();
          });
          if (cont._plegar) cont._plegar();
        };
        opciones.forEach((o) => {
          const dibujo = h("span", { class: "eu-mascota", "aria-hidden": "true" });
          if (o.id === "ninguna") dibujo.className = "mascota-nada"; else dibujo.innerHTML = M.svg(o.id);
          cont.append(h("button", { class: "mascota-op", type: "button", onclick: () => { b.set(o.id); pintar(); cambio(def); } }, dibujo, h("span", {}, o.nombre)));
        });
        const envoltura = plegar(cont, ".mascota-op", 9, "Ver todas las mascotas");
        pintar();
        cont._repintar = pintar;
        return caja(def, envoltura, { legend: true });
      },

      /* Letra de los títulos: cada opción escrita con su propia letra (nombre del negocio de muestra).
         Las letras se piden a Google Fonts una sola vez, cuando se abre esta parte del panel. */
      fuentes(def) {
        const b = enlace(def);
        const ops = opcionesDe(def);
        if (!document.getElementById("eu-fuentes-panel")) {
          const fams = ops.filter((o) => o.css).map((o) => "family=" + o.css).join("&");
          if (fams) document.head.append(h("link", { rel: "stylesheet", id: "eu-fuentes-panel", href: "https://fonts.googleapis.com/css2?" + fams + "&display=swap" }));
        }
        const muestra = String((op.nombre && op.nombre()) || "").trim().slice(0, 22) || "Mi negocio";
        const cont = h("div", { class: "fuentes", role: "group", "aria-label": def.etiqueta || "" });
        const pintar = () => {
          cont.querySelectorAll(".fuente-op").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === String(b.get() || ""))));
          if (cont._plegar) cont._plegar();
        };
        ops.forEach((o) => {
          // «Lilita One: redonda y gruesa» se traduce entero y luego se parte en nombre y descripción
          const nombre = EU.t ? EU.t(o.nombre) : o.nombre;
          const i = nombre.indexOf(": ");
          const titulo = o.id && i > 0 ? nombre.slice(0, i) : nombre, desc = o.id && i > 0 ? nombre.slice(i + 2) : "";
          cont.append(h("button", { class: "fuente-op", type: "button", "data-v": o.id, "aria-label": nombre, "data-no-traducir": "", onclick: () => { b.set(o.id); pintar(); cambio(def); } },
            h("span", { class: "fuente-muestra", style: o.familia ? "font-family:" + o.familia : "" }, o.id ? muestra : "Aa"),
            h("span", { class: "fuente-nombre" }, titulo),
            desc ? h("span", { class: "fuente-desc" }, desc) : null));
        });
        const envoltura = plegar(cont, ".fuente-op", 6, "Ver todas las letras");
        pintar();
        return caja(def, envoltura, { legend: true });
      },

      // Forma de los botones: un botón de muestra con cada forma
      botones(def) {
        const b = enlace(def);
        const cont = h("div", { class: "formas", role: "group", "aria-label": def.etiqueta || "" });
        const pintar = () => cont.querySelectorAll(".forma-op").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === String(b.get() || ""))));
        opcionesDe(def).forEach((o) => cont.append(h("button", { class: "forma-op", type: "button", "data-v": o.id, onclick: () => { b.set(o.id); pintar(); cambio(def); } },
          h("span", { class: "forma-muestra" + (o.radio ? "" : " plantilla"), style: o.radio ? "border-radius:" + o.radio : "", "aria-hidden": "true" }, o.radio ? "Pedir" : "?"),
          h("span", {}, o.nombre))));
        pintar();
        return caja(def, cont, { legend: true });
      },

      // Textura del fondo: un cuadrito con cada textura
      texturas(def) {
        const b = enlace(def);
        const cont = h("div", { class: "formas texturas", role: "group", "aria-label": def.etiqueta || "" });
        const pintar = () => cont.querySelectorAll(".forma-op").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === String(b.get() || ""))));
        opcionesDe(def).forEach((o) => cont.append(h("button", { class: "forma-op", type: "button", "data-v": o.id, onclick: () => { b.set(o.id); pintar(); cambio(def); } },
          h("span", { class: "textura-muestra", "aria-hidden": "true" }, o.img ? h("i", { style: `background-image:url("${o.img}");background-size:${o.tam};opacity:${Math.min(1, o.claro * 1.6)}` }) : null),
          h("span", {}, o.nombre))));
        pintar();
        return caja(def, cont, { legend: true });
      },

      // Secciones de la página: subir, bajar u ocultar cada sección de la plantilla (P.bloques).
      // Guarda { orden: [ids], ocultas: [ids] } en def.ruta.
      bloques(def) {
        const lista = (op.plantilla && op.plantilla.bloques) || [];
        const bo = enlace({ ruta: def.ruta + ".orden" }), bx = enlace({ ruta: def.ruta + ".ocultas" });
        const t = (s) => (EU.t ? EU.t(s) : s);
        const cont = h("ol", { class: "bloques-lista" });
        const ordenados = () => {
          const o = Array.isArray(bo.get()) ? bo.get() : [];
          return lista.map((b, i) => ({ b, i, p: o.indexOf(b.id) < 0 ? o.length + i : o.indexOf(b.id) }))
            .sort((x, y) => x.p - y.p || x.i - y.i).map((x) => x.b);
        };
        const pintar = (foco) => {
          cont.replaceChildren();
          const ord = ordenados();
          const ocultas = Array.isArray(bx.get()) ? bx.get() : [];
          ord.forEach((b, i) => {
            const nombre = t(b.nombre);
            const visible = b.fija || !ocultas.includes(b.id);
            const mover = (d) => {
              const n = ord.map((x) => x.id);
              [n[i], n[i + d]] = [n[i + d], n[i]];
              bo.set(n);
              pintar(b.id + (d < 0 ? ":arriba" : ":abajo"));
              cambio(def);
            };
            const sw = h("input", { type: "checkbox", role: "switch", checked: visible, disabled: !!b.fija, "aria-label": t("Mostrar") + ": " + nombre, "data-no-traducir": "" });
            const li = h("li", { class: "bloque" + (visible ? "" : " apagado"), "data-id": b.id },
              h("span", { class: "bloque-nombre", "data-no-traducir": "" }, nombre, b.fija ? h("small", {}, t("Siempre visible")) : null),
              h("button", { type: "button", class: "bloque-mover", "data-k": b.id + ":arriba", disabled: i === 0, "aria-label": t("Subir") + ": " + nombre, "data-no-traducir": "", onclick: () => mover(-1) }, "↑"),
              h("button", { type: "button", class: "bloque-mover", "data-k": b.id + ":abajo", disabled: i === ord.length - 1, "aria-label": t("Bajar") + ": " + nombre, "data-no-traducir": "", onclick: () => mover(1) }, "↓"),
              h("label", { class: "interruptor" }, sw));
            sw.addEventListener("change", () => {
              const s = new Set(Array.isArray(bx.get()) ? bx.get() : []);
              if (sw.checked) s.delete(b.id); else s.add(b.id);
              bx.set([...s]);
              li.classList.toggle("apagado", !sw.checked);
              cambio(def);
            });
            cont.append(li);
          });
          if (foco) {
            const x = cont.querySelector('[data-k="' + foco + '"]');
            const otro = cont.querySelector('[data-k^="' + foco.split(":")[0] + ':"]:not([disabled])');
            ((x && !x.disabled) ? x : otro)?.focus();
          }
        };
        pintar();
        const reiniciar = h("button", { type: "button", class: "btn btn-plano btn-chico bloques-reiniciar", onclick: () => { bo.set([]); bx.set([]); pintar(); cambio(def); } }, "Volver al orden original");
        return caja(def, h("div", {}, cont, reiniciar), { legend: true });
      },

      // Cómo se ve el menú: un dibujito de cada vista
      vistas(def) {
        const b = enlace(def);
        const permitidas = (op.plantilla && op.plantilla.vistas) || [];
        const ops = opcionesDe(def).filter((o) => !o.id || permitidas.includes(o.id));
        const cont = h("div", { class: "vistas", role: "group", "aria-label": def.etiqueta || "" });
        const pintar = () => cont.querySelectorAll(".vista-op").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.v === String(b.get() || ""))));
        const dibujo = (id) => {
          const d = h("span", { class: "vista-dibujo v-" + (id || "plantilla"), "aria-hidden": "true" });
          const n = id === "lista" ? 3 : id === "cuadricula" ? 4 : id === "tarjetas" ? 1 : 0;
          for (let i = 0; i < n; i++) d.append(h("i", {}, h("b"), h("em")));
          if (!n) d.textContent = "★";
          return d;
        };
        ops.forEach((o) => cont.append(h("button", { class: "vista-op", type: "button", "data-v": o.id, onclick: () => { b.set(o.id); pintar(); cambio(def); } },
          dibujo(o.id), h("span", { class: "vista-nombre" }, o.nombre), o.desc ? h("span", { class: "vista-desc" }, o.desc) : null)));
        pintar();
        return caja(def, cont, { legend: true });
      },

      temas(def) {
        const temas = (op.plantilla && op.plantilla.temas) || [];
        const b = enlace({ ruta: "tema.preset" });
        const cont = h("div", { class: "temas", role: "group", "aria-label": "Temas" });
        const pintar = () => cont.querySelectorAll(".tema").forEach((x, i) => x.setAttribute("aria-pressed", String((b.get() || temas[0].id) === temas[i].id)));
        temas.forEach((t) => cont.append(h("button", { class: "tema", type: "button", onclick: () => { b.set(t.id); pintar(); cambio({ ruta: "tema.preset", tipo: "temas" }); } },
          h("span", { class: "tiras", "aria-hidden": "true" }, (t.muestra || []).map((c) => h("i", { style: "background:" + (EU.color(c) || "#ccc") }))), t.nombre)));
        pintar();
        return caja({ etiqueta: def.etiqueta || "Tema", ayuda: def.ayuda, tipo: "temas" }, cont, { legend: true });
      },

      agotados(def) {
        const lista = EU.obtener(raiz(), def.ruta);
        // def.nombreDe: para las listas sin «nombre» (las salidas de viajes se nombran por su ruta y fecha)
        const nom = (x) => String((def.nombreDe ? def.nombreDe(x) : x.nombre) || "").trim();
        const items = Array.isArray(lista) ? lista.filter((x) => x && nom(x)) : [];
        const cont = h("div", { class: "lista" });
        const buscar = items.length > 12 ? h("input", { class: "entrada", type: "search", placeholder: "Buscar por nombre", "aria-label": "Buscar en " + def.titulo }) : null;
        const filas = items.map((it) => {
          const sw = h("input", { type: "checkbox", role: "switch", checked: !!it.agotado, "aria-label": nom(it) + " agotado" });
          sw.addEventListener("change", () => { it.agotado = sw.checked; cambio(def); });
          const f = h("label", { class: "fila interruptor peligro", style: "grid-template-columns:minmax(0,1fr) auto" }, h("span", { class: "fila-txt" }, h("b", {}, nom(it))), sw);
          f._nombre = nom(it).toLowerCase();
          return f;
        });
        cont.append(...filas);
        if (!items.length) cont.append(h("p", { class: "lista-vacia" }, "No hay nada en esta lista todavía."));
        if (buscar) buscar.addEventListener("input", () => { const q = buscar.value.trim().toLowerCase(); filas.forEach((f) => { f.hidden = q && !f._nombre.includes(q); }); });
        return caja({ etiqueta: def.titulo, ayuda: def.ayuda || "Enciende lo que se acabó hoy. En la página sale como agotado.", tipo: "agotados" }, h("div", { class: "campos" }, buscar, cont), { legend: true });
      },

      // Como grupo, pero cerrado hasta que lo abren (para lo opcional, como las traducciones)
      plegable(def, obj) {
        return h("details", { class: "campo plegable", "data-tipo": "plegable" },
          h("summary", {}, def.etiqueta || "Más"),
          def.ayuda ? h("p", { class: "ayuda" }, def.ayuda) : null,
          campos(def.campos || [], obj));
      },

      grupo(def, obj) {
        return h("div", { class: "campo", "data-tipo": "grupo" },
          def.etiqueta ? h("h3", { style: "font-size:17px" }, def.etiqueta) : null,
          def.ayuda ? h("p", { class: "ayuda" }, def.ayuda) : null,
          campos(def.campos || [], obj));
      },

      lista(def, obj) {
        const b = enlace(def, obj);
        if (!Array.isArray(b.get())) b.set([]);
        const items = () => b.get();
        const contador = h("span", { class: "suave chico num" });
        const cont = h("div", { class: "lista" });
        const btnNuevo = h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => agregar() }, "Agregar " + (def.item || "uno"));
        const mia = modoIA(def);
        const barraIA = mia ? barraDeIA() : null;
        // Con más de 12, un buscador por nombre: deja solo lo que coincide (y las categorías donde está)
        const buscar = h("input", { class: "entrada lista-buscar", type: "search", placeholder: "Buscar por nombre", "aria-label": "Buscar en " + def.etiqueta, enterkeyhint: "search", hidden: true });
        const sinCoincidencias = h("p", { class: "lista-vacia", role: "status", hidden: true }, "No hay nada con ese nombre.");
        buscar.addEventListener("input", filtrar);
        // «Cargar varios» y «Cambiar precios» (core/cargar.js, solo en el panel del dueño)
        const herramientas = EU.herramientasLista ? EU.herramientasLista({
          def, plantilla: op.plantilla, raiz, items, opcionesDe,
          alCambiar: () => { pintar(); cambio(def); },
          foto: () => (barraIA && barraIA._foto ? barraIA._foto() : null),
        }) : null;
        const el = h("div", { class: "campo", "data-tipo": "lista" },
          h("div", { class: "hoja-fila" }, h("span", { class: "etq" }, def.etiqueta, " ", contador), btnNuevo),
          def.ayuda ? h("p", { class: "ayuda" }, def.ayuda) : null,
          herramientas,
          barraIA,
          buscar,
          cont,
          sinCoincidencias);
        const sinAcentos = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        function filtrar() {
          const q = sinAcentos(buscar.value).trim();
          let grupo = null, enGrupo = 0, total = 0;
          const cerrarGrupo = () => { if (grupo) grupo.hidden = !!q && !enGrupo; };
          for (const n of cont.children) {
            if (n.classList.contains("lista-grupo")) { cerrarGrupo(); grupo = n; enGrupo = 0; continue; }
            if (n._nombre == null) continue;
            const ver = !q || n._nombre.includes(q);
            n.hidden = !ver;
            if (ver) { enGrupo++; total++; }
          }
          cerrarGrupo();
          sinCoincidencias.hidden = !q || total > 0;
        }
        // IA de toda la lista: escribir las descripciones que faltan (hasta 10 de una vez, cuenta como un
        // texto) o proponer preguntas frecuentes nuevas para elegir cuáles agregar.
        function barraDeIA() {
          const clave = mia.desc.clave, tituloClave = def.titulo || "nombre";
          const btn = botonIA();
          const saldo = h("p", { class: "ia-saldo" });
          const nota = h("p", { class: "ia-nota", role: "status", hidden: true });
          // Leer un menú en foto (solo en las listas de productos con precio)
          const conMenu = mia.tipo === "productos";
          const archivoMenu = conMenu ? h("input", { type: "file", accept: "image/*", hidden: true }) : null;
          const btnMenu = conMenu ? botonIA() : null;
          if (btnMenu) { btnMenu.querySelector(".ia-ico").innerHTML = ICONO_FOTO; btnMenu._texto("Agregar desde una foto de tu menú o lista de precios"); btnMenu.hidden = true; }
          const saldoMenu = h("p", { class: "ia-saldo", "data-cupo": "menu", hidden: true });
          // El botón del menú y su cupo entran solo si el plan tiene lecturas de menú
          const filaIA = h("div", { class: "ia-fila" }, btn);
          const barra = h("div", { class: "ia-barra", hidden: true }, filaIA, saldo, nota);
          let lista = false, menuOk = false;
          const deFabrica = (it) => !!def.nuevo && String(it[tituloClave] || "").trim() === String(def.nuevo[tituloClave] || "").trim();
          const faltan = () => items().filter((it) => it && !String(it[clave] || "").trim() && String(it[tituloClave] || "").trim() && !deFabrica(it));
          barra._rotular = () => {
            let hay;
            if (mia.tipo === "preguntas") { hay = !def.maximo || items().length < def.maximo; btn._texto("Proponer preguntas con IA"); }
            else {
              const n = faltan().length;
              hay = n > 0;
              btn._texto(n > 10 ? "Escribir con IA 10 de las " + n + " descripciones que faltan" : n === 1 ? "Escribir con IA la descripción que falta" : "Escribir con IA las " + n + " descripciones que faltan");
            }
            btn.hidden = !hay;
            saldo.hidden = !hay;
            if (btnMenu) { btnMenu.hidden = !menuOk; saldoMenu.hidden = !menuOk; }
            barra.hidden = !lista || (!hay && !menuOk && nota.hidden);
          };
          op.ia.estado().then((s) => {
            lista = iaLista(s); if (lista) saldo.textContent = textoSaldo(s);
            menuOk = lista && conMenu && Number(s.menu && s.menu.limite) > 0;
            if (menuOk) { saldoMenu.textContent = textoCupo(s, "menu"); filaIA.append(btnMenu, archivoMenu); saldo.after(saldoMenu); }
            barra._rotular();
          });
          // Para «Cargar varios»: abre la foto si el plan tiene lecturas (si no, null y no se ofrece)
          barra._foto = () => (btnMenu && menuOk ? () => { btnMenu.click(); barra.scrollIntoView({ block: "center" }); } : null);
          if (btnMenu) {
            btnMenu.addEventListener("click", () => {
              const s = op.ia.saldo();
              if (s && !quedanDe(s, "menu")) { nota.textContent = textoCupo(s, "menu"); nota.classList.add("mal"); nota.hidden = false; return; }
              if (def.maximo && items().length >= def.maximo) { nota.textContent = "Tu lista ya está llena (máximo " + def.maximo + ")."; nota.classList.add("mal"); nota.hidden = false; return; }
              archivoMenu.click();
            });
            archivoMenu.addEventListener("change", async () => {
              const f = archivoMenu.files && archivoMenu.files[0];
              archivoMenu.value = "";
              if (!f) return;
              nota.hidden = true; nota.classList.remove("mal");
              btnMenu._ocupado(true); btnMenu._texto("Leyendo tu menú…");
              try {
                const imagen = await imagenParaIA(f, 1600, false);
                const cat = (def.campos || []).find((c) => c && c.tipo === "selector" && (c.clave === "cat" || c.clave === "categoria" || (def.agrupar && c.clave === def.agrupar.clave)));
                const categorias = cat ? opcionesDe(cat).map((o) => o.nombre).filter(Boolean) : [];
                const max = mia.desc.max || (mia.desc.tipo === "texto" ? 200 : 300);
                const r = await op.ia.pedir("menu", { imagen, item: def.item, categorias, max });
                const leidos = ((r && r.productos) || []).filter((p) => p && p.nombre);
                if (!leidos.length) throw new Error("No encontramos productos en esa foto. Prueba con una foto más cerca, derecha y con buena luz.");
                elegirProductos(leidos, cat);
              } catch (e) {
                nota.textContent = (e && e.message) || NO_RESPONDIO; nota.classList.add("mal"); nota.hidden = false;
              } finally {
                btnMenu._ocupado(false); btnMenu._texto("Agregar desde una foto de tu menú o lista de precios");
                const s = op.ia.saldo(); if (s) saldoMenu.textContent = textoCupo(s, "menu");
                barra._rotular();
              }
            });
          }
          btn.addEventListener("click", async () => {
            nota.hidden = true; nota.classList.remove("mal");
            btn._ocupado(true);
            try {
              if (mia.tipo === "preguntas") {
                const existentes = items().map((it) => String(it[tituloClave] || "").trim()).filter(Boolean);
                const servicios = (EU.obtener(raiz(), "catalogo.productos") || []).map((p) => String((p && p.nombre) || "").trim()).filter(Boolean).slice(0, 30);
                const r = await op.ia.pedir("preguntas", { existentes, servicios });
                const sugeridas = ((r && r.preguntas) || []).filter((p) => p && p.pregunta && p.respuesta);
                if (!sugeridas.length) throw new Error(NO_RESPONDIO);
                elegirPreguntas(sugeridas);
              } else {
                const lote = faltan().slice(0, 10);
                if (!lote.length) return;
                const max = mia.desc.max || (mia.desc.tipo === "texto" ? 200 : 300);
                const r = await op.ia.pedir("descripciones", { item: def.item, max, productos: lote.map((it) => datosParaIA(def, it, mia.desc)) });
                const escritos = [];
                ((r && r.textos) || []).forEach((t) => {
                  const it = lote.find((y) => String(y.id) === String(t && t.id));
                  if (it && t.texto && !String(it[clave] || "").trim()) { it[clave] = String(t.texto).slice(0, max); escritos.push({ it, texto: it[clave] }); }
                });
                if (!escritos.length) throw new Error(NO_RESPONDIO);
                nota.replaceChildren(escritos.length === 1 ? "Listo: 1 descripción escrita con IA. Revísala antes de guardar. " : "Listo: " + escritos.length + " descripciones escritas con IA. Revísalas antes de guardar. ",
                  h("button", { class: "btn-enlace", type: "button", onclick: () => {
                    escritos.forEach((e) => { if (e.it[clave] === e.texto) e.it[clave] = ""; });
                    nota.hidden = true; pintar(); cambio(def);
                  } }, "Deshacer"));
                nota.hidden = false;
                pintar(); cambio(def);
              }
            } catch (e) {
              nota.textContent = (e && e.message) || NO_RESPONDIO; nota.classList.add("mal"); nota.hidden = false;
            } finally {
              btn._ocupado(false); refrescarSaldos(); barra._rotular();
            }
          });
          return barra;
        }
        // Los productos que la IA leyó en la foto del menú: el dueño elige cuáles agregar. El precio se copia
        // solo si está en la moneda en que el negocio escribe sus precios (en Venezuela, dólares); si no,
        // queda el de un producto nuevo y se avisa para que lo cambie.
        function elegirProductos(leidos, cat) {
          const clave = mia.desc.clave, tituloClave = def.titulo || "nombre", precioClave = typeof def.precio === "string" ? def.precio : "precio";
          const moneda = String((EU.pais && EU.pais.moneda) || "USD").toUpperCase();
          const sirve = (p) => p.precio != null && (!p.moneda || p.moneda === moneda);
          const caben = def.maximo ? Math.max(0, def.maximo - items().length) : leidos.length;
          const ya = new Set(items().map((it) => String(it[tituloClave] || "").trim().toLowerCase()));
          const opcionesCat = cat ? opcionesDe(cat) : [];
          const sinAcento = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
          const catDe = (nombre) => { const n = sinAcento(nombre); const o = n && opcionesCat.find((x) => sinAcento(x.nombre) === n); return o ? o.id : null; };
          const dinero = (n) => (EU.dinero ? EU.dinero(n) : "$" + Number(n).toFixed(2));
          EU.modal({
            titulo: "Productos de tu menú",
            construir: (m) => {
              const casillas = leidos.map((p, i) => h("input", { type: "checkbox", checked: i < caben && !ya.has(p.nombre.toLowerCase()) }));
              const agregarBtn = h("button", { class: "btn", type: "button" });
              const contar = () => {
                const n = casillas.filter((c) => c.checked).length;
                agregarBtn.textContent = "Agregar " + n;
                agregarBtn.disabled = !n;
              };
              casillas.forEach((c) => c.addEventListener("change", () => {
                if (c.checked && casillas.filter((x) => x.checked).length > caben) { c.checked = false; EU.aviso(caben === 1 ? "Solo cabe 1 más en tu lista." : "Solo caben " + caben + " más en tu lista.", true); }
                contar();
              }));
              const sinPrecio = leidos.filter((p) => !sirve(p)).length;
              m.cuerpo.append(...[
                h("p", { class: "ayuda" }, "Esto es lo que la IA leyó en tu foto. Elige lo que quieras agregar y revisa nombres y precios antes de guardar."),
                caben < leidos.length ? h("p", { class: "banda ambar" }, caben === 1 ? "Solo cabe 1 más en tu lista." : "Solo caben " + caben + " más en tu lista.") : null,
                sinPrecio ? h("p", { class: "banda ambar" }, sinPrecio === 1 ? "1 no trae precio o lo trae en otra moneda: pónselo después de agregarlo." : sinPrecio + " no traen precio o lo traen en otra moneda: pónselo después de agregarlos.") : null,
                h("div", { class: "ia-sugerencias" }, leidos.map((p, i) => h("label", { class: "ia-sugerencia" }, casillas[i],
                  h("span", {}, h("b", {}, p.nombre + (sirve(p) ? " · " + dinero(p.precio) : "")), [p.categoria, p.descripcion].filter(Boolean).length ? h("span", {}, [p.categoria, p.descripcion].filter(Boolean).join(" · ")) : null))))].filter(Boolean));
              agregarBtn.addEventListener("click", () => {
                const a = items();
                let n = 0;
                leidos.forEach((p, i) => {
                  if (!casillas[i].checked || (def.maximo && a.length >= def.maximo)) return;
                  let id;
                  do { id = (def.prefijoId || "i") + "-" + EU.claveAzar(5); } while (a.some((y) => y.id === id));
                  const it = Object.assign(EU.clonar(def.nuevo || {}), { id });
                  it[tituloClave] = p.nombre;
                  if (sirve(p)) it[precioClave] = p.precio;
                  if (p.descripcion) it[clave] = p.descripcion;
                  const c = cat && catDe(p.categoria);
                  if (c != null) it[cat.clave] = c;
                  if (def.alFinal === false) a.unshift(it); else a.push(it);
                  n++;
                });
                m.cerrar();
                pintar(); cambio(def);
                EU.aviso((n === 1 ? "Agregaste 1 a tu lista." : "Agregaste " + n + " a tu lista.") + " Revísalos y recuerda guardar los cambios.");
              });
              contar();
              m.pie.append(h("div", { class: "acciones" }, h("button", { class: "btn btn-sec", type: "button", onclick: () => m.cerrar() }, "No agregar")), agregarBtn);
            },
          });
        }
        // Las preguntas que propuso la IA: el dueño elige cuáles agregar (sin pasarse del máximo de la lista)
        function elegirPreguntas(sugeridas) {
          const clave = mia.desc.clave, tituloClave = def.titulo || "nombre";
          const caben = def.maximo ? Math.max(0, def.maximo - items().length) : sugeridas.length;
          EU.modal({
            titulo: "Preguntas sugeridas",
            construir: (m) => {
              const casillas = sugeridas.map((_, i) => h("input", { type: "checkbox", checked: i < caben }));
              const agregarBtn = h("button", { class: "btn", type: "button" });
              const contar = () => {
                const n = casillas.filter((c) => c.checked).length;
                agregarBtn.textContent = n === 1 ? "Agregar 1 pregunta" : "Agregar " + n + " preguntas";
                agregarBtn.disabled = !n;
              };
              casillas.forEach((c) => c.addEventListener("change", () => {
                if (c.checked && casillas.filter((x) => x.checked).length > caben) { c.checked = false; EU.aviso(caben === 1 ? "Solo cabe 1 pregunta más." : "Solo caben " + caben + " preguntas más.", true); }
                contar();
              }));
              // append() escribiría «null»: la banda va solo si no caben todas
              m.cuerpo.append(...[
                h("p", { class: "ayuda" }, "Elige las que quieras agregar. Después puedes cambiarlas como cualquier otra."),
                caben < sugeridas.length ? h("p", { class: "banda ambar" }, caben === 1 ? "Solo cabe 1 pregunta más en tu lista." : "Solo caben " + caben + " preguntas más en tu lista.") : null,
                h("div", { class: "ia-sugerencias" }, sugeridas.map((p, i) => h("label", { class: "ia-sugerencia" }, casillas[i], h("span", {}, h("b", {}, p.pregunta), h("span", {}, p.respuesta)))))].filter(Boolean));
              agregarBtn.addEventListener("click", () => {
                const a = items();
                let n = 0;
                sugeridas.forEach((p, i) => {
                  if (!casillas[i].checked || (def.maximo && a.length >= def.maximo)) return;
                  let id;
                  do { id = (def.prefijoId || "i") + "-" + EU.claveAzar(5); } while (a.some((y) => y.id === id));
                  const it = Object.assign(EU.clonar(def.nuevo || {}), { id });
                  it[tituloClave] = p.pregunta; it[clave] = p.respuesta;
                  if (def.alFinal === false) a.unshift(it); else a.push(it);
                  n++;
                });
                m.cerrar();
                pintar(); cambio(def);
                EU.aviso((n === 1 ? "Agregaste 1 pregunta." : "Agregaste " + n + " preguntas.") + " Recuerda guardar los cambios.");
              });
              contar();
              m.pie.append(h("div", { class: "acciones" }, h("button", { class: "btn btn-sec", type: "button", onclick: () => m.cerrar() }, "No agregar")), agregarBtn);
            },
          });
        }
        const tituloDe = (it) => String(typeof def.tituloDe === "function" ? def.tituloDe(it) : it[def.titulo || "nombre"] || "").trim() || "Sin nombre";
        function miniDe(it) {
          // fotoDe: una ruta o varias (se usa la primera que tenga foto)
          const foto = (EU.miniatura || EU.url)(def.foto ? it[def.foto] : def.fotoDe ? [].concat(def.fotoDe).map((r) => EU.obtener(it, r)).find(Boolean) || "" : "");
          if (foto) return h("span", { class: "fila-mini" + (def.foto ? " contiene" : "") }, h("img", { src: foto, alt: "", loading: "lazy" }));
          if (def.muestra && EU.color(it[def.muestra])) return h("span", { class: "fila-mini", style: "background:" + EU.color(it[def.muestra]) });
          const letra = def.icono || it.emoji || it.kanji || tituloDe(it).slice(0, 1).toUpperCase();
          return h("span", { class: "fila-mini", "aria-hidden": "true" }, letra);
        }
        function subDe(it) {
          if (def.precio) return EU.usd(it[def.precio]);
          if (def.sub) return String(EU.obtener(it, def.sub) || "");
          return String(it.desc || it.descripcion || it.nota || it.detalle || "");
        }
        function grupos() {
          const a = items();
          const g = def.agrupar;
          if (!g) return null;
          let lista;
          if (g.desde) {
            lista = (EU.obtener(raiz(), g.desde) || []).filter((x) => x && x.id).map((x) => ({ id: String(x.id), nombre: String(x.nombre || x.id) }));
          } else {
            const vistos = [];
            a.forEach((it) => { const v = String(it[g.clave] || "").trim(); if (!vistos.includes(v)) vistos.push(v); });
            lista = vistos.map((v) => ({ id: v, nombre: v || "Sin grupo" }));
          }
          const conocidos = new Set(lista.map((x) => x.id));
          const huerfanos = a.filter((it) => !conocidos.has(String(it[g.clave] == null ? "" : it[g.clave]).trim()));
          const out = lista.map((x) => ({ id: x.id, nombre: x.nombre, items: a.filter((it) => String(it[g.clave] == null ? "" : it[g.clave]).trim() === x.id) }));
          if (huerfanos.length) out.push({ id: null, nombre: g.sinGrupo || "Sin categoría (edítalos y elige una)", items: huerfanos });
          return out;
        }
        function fila(it) {
          const f = h("button", { class: "fila", type: "button", onclick: () => editar(it) },
            miniDe(it),
            h("span", { class: "fila-txt" }, h("b", {}, tituloDe(it)), subDe(it) ? h("span", {}, subDe(it)) : null),
            h("span", { class: "fila-der" }, it.agotado ? h("span", { class: "etiqueta-agotado" }, "Agotado") : null, h("span", { html: FLECHA })));
          f._nombre = sinAcentos(tituloDe(it));
          return f;
        }
        function pintar() {
          const a = items();
          contador.textContent = "(" + a.length + ")";
          btnNuevo.disabled = !!def.maximo && a.length >= def.maximo;
          cont.replaceChildren();
          const gs = grupos();
          if (gs) {
            gs.forEach((g) => {
              if (!g.items.length && g.id === null) return;
              cont.append(h("div", { class: "lista-grupo" }, h("span", {}, g.nombre + " (" + g.items.length + ")"),
                g.id !== null && !btnNuevo.disabled ? h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => agregar(g.id) }, "Agregar aquí") : null));
              g.items.forEach((it) => cont.append(fila(it)));
            });
            if (!gs.length) cont.append(h("p", { class: "lista-vacia" }, "Primero crea una categoría."));
          } else {
            a.forEach((it) => cont.append(fila(it)));
          }
          if (!a.length && (!gs || gs.length)) cont.append(h("p", { class: "lista-vacia" }, "Todavía no hay nada aquí. Toca «Agregar " + (def.item || "uno") + "»."));
          if (barraIA) barraIA._rotular();
          if (herramientas) herramientas._rotular();
          buscar.hidden = a.length <= 12;
          if (buscar.hidden) buscar.value = "";
          filtrar();
        }
        function agregar(grupo) {
          const a = items();
          if (def.maximo && a.length >= def.maximo) return;
          const it = EU.clonar(def.nuevo || {});
          // El precio de muestra del elemento nuevo, en la moneda del país ($5 → $4.500 en Colombia)
          if (EU.pais && EU.pais.factor !== 1) K.escalarPrecios(it, K.rutasDeCampos(def.campos), EU.pais);
          let id;
          do { id = (def.prefijoId || "i") + "-" + EU.claveAzar(5); } while (a.some((x) => x.id === id));
          it.id = id;
          if (def.agrupar) {
            if (grupo != null) it[def.agrupar.clave] = grupo;
            else if (def.agrupar.desde) { const l = EU.obtener(raiz(), def.agrupar.desde) || []; if (l[0] && it[def.agrupar.clave] == null) it[def.agrupar.clave] = l[0].id; }
          }
          // los selectores con opciones de otra lista arrancan en la primera opción
          (def.campos || []).forEach((c) => {
            if (c.tipo === "selector" && it[c.clave] == null) { const ops = opcionesDe(c); if (ops[0]) it[c.clave] = ops[0].id; }
          });
          if (def.alFinal === false) a.unshift(it); else a.push(it);
          pintar();
          cambio(def);
          editar(it, true);
        }
        function editar(it, nuevo) {
          let formulario;
          EU.modal({
            titulo: (nuevo ? "Nuevo " : "Editar ") + (def.item || "elemento"),
            alCerrar: () => { pintar(); cambio(def); },
            construir: (m) => {
              // La descripción (o la respuesta de una pregunta) lleva el botón de IA cuando la lista lo permite
              const defs = mia ? (def.campos || []).map((c) => (c === mia.desc ? Object.assign({}, c, { _ia: { modo: mia.tipo, lista: def, item: it } }) : c)) : (def.campos || []);
              formulario = campos(defs, it);
              m.cuerpo.append(formulario);
              const a = items();
              const mover = (dir) => {
                const g = def.agrupar && def.agrupar.clave;
                let i = a.indexOf(it), j = i + dir;
                while (j >= 0 && j < a.length && g && String(a[j][g]) !== String(it[g])) j += dir;
                if (j < 0 || j >= a.length) { EU.aviso(dir < 0 ? "Ya está de primero." : "Ya está de último."); return; }
                a.splice(i, 1); a.splice(j, 0, it);
                cambio(def);
                EU.aviso(dir < 0 ? "Subió un puesto." : "Bajó un puesto.");
              };
              const btnBorrar = h("button", { class: "btn btn-peligro", type: "button", disabled: !!def.minimo && a.length <= def.minimo }, "Eliminar");
              btnBorrar.addEventListener("click", () => {
                const pieViejo = Array.from(m.pie.childNodes);
                m.pie.replaceChildren(h("div", { class: "confirmar", style: "width:100%" },
                  h("p", {}, "¿Eliminar «" + tituloDe(it) + "»? No se puede deshacer."),
                  h("div", { class: "acciones" },
                    h("button", { class: "btn btn-peligro lleno", type: "button", onclick: () => { const i = a.indexOf(it); if (i > -1) a.splice(i, 1); m.cerrar(); EU.aviso("Eliminado. Recuerda guardar los cambios."); } }, "Sí, eliminar"),
                    h("button", { class: "btn btn-sec", type: "button", onclick: () => m.pie.replaceChildren(...pieViejo) }, "No"))));
              });
              m.pie.append(
                h("div", { class: "acciones" }, btnBorrar,
                  a.length > 1 ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => mover(-1), "aria-label": "Mover arriba" }, "Subir") : null,
                  a.length > 1 ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => mover(1), "aria-label": "Mover abajo" }, "Bajar") : null),
                h("button", { class: "btn", type: "button", onclick: () => { if (validar(formulario)) m.cerrar(); } }, "Listo"));
            },
          });
        }
        pintar();
        el._repintar = pintar;
        return el;
      },
    };
    // Tipos de campo que vienen de otros archivos (ej: el asistente IA, core/asistente.js). Cada uno recibe lo
    // que necesita del editor y devuelve sus tipos.
    (EU.tiposExtra || []).forEach((sumar) => {
      Object.assign(TIPOS, sumar({
        op, raiz, opcionesDe, cambio, iaLista, textoSaldo, textoCupo, quedanDe, imagenParaIA, botonIA, refrescarSaldos,
        NO_RESPONDIO, ICONO_IA, ICONO_FOTO,
      }) || {});
    });

    function validar(contenedor) {
      let ok = true;
      contenedor.querySelectorAll(".campo").forEach((c) => { if (c._validar && !c.hidden && !c._validar()) ok = false; });
      if (!ok) { const e = contenedor.querySelector(".error-campo:not([hidden])"); if (e) e.scrollIntoView({ block: "center" }); }
      return ok;
    }

    function campo(def, obj) {
      def = alPais(def);
      const f = TIPOS[def.tipo];
      if (!f) return h("p", { class: "ayuda" }, "Campo desconocido: " + def.tipo);
      const el = f(def, obj);
      // «si» mira el mismo objeto del campo (en una lista, el producto); «siPagina», un ajuste de toda la página
      if (def.si || def.siPagina) {
        const cumple = (s, desde) => {
          if (!s) return true;
          const v = EU.obtener(desde, s.ruta);
          return s.igual !== undefined ? v === s.igual : s.distinto !== undefined ? v !== s.distinto : !!v;
        };
        const visible = () => cumple(def.si, obj || raiz()) && cumple(def.siPagina, raiz());
        el.hidden = !visible();
        condicionales.push({ el, visible });
      }
      return el;
    }
    function campos(defs, obj) {
      return h("div", { class: "campos" }, defs.filter(Boolean).map((d) => campo(d, obj)));
    }
    return { campo, campos, validar, opcionesDe };
  };
})();
