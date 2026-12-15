/* Asistente IA del panel del dueño: un chat donde le escribe a la IA o le manda fotos de su menú, catálogo o
   lista de precios. La IA contesta y propone productos para agregar, cambiar o quitar, y fotos para hacer
   (función eu-ia, acciones «chat» y «foto»). Nada cambia hasta que el dueño lo confirma, todo se puede
   deshacer y, como el resto del panel, sale en la página cuando toca Guardar.
   Es un tipo de campo del editor (core/campos.js lo suma con EU.tiposExtra): { tipo: "iaAsistente" }.
   Trabaja sobre la lista principal de productos de la plantilla, o sobre las que ella diga (EU.listasAsistente). */
(function () {
  "use strict";
  const EU = window.EU;
  const K = window.EU_CATALOGOS;
  if (!EU || !EU.h) return;
  const h = EU.h;

  const ICONO_ENVIAR = '<svg class="ia-icono" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6v6.5L15 12 3.4 13.9z"/></svg>';
  const sinAcento = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
  const dinero = (n) => (EU.dinero ? EU.dinero(n) : "$" + Number(n).toFixed(2));
  const tr = (t) => (EU.t ? EU.t(t) : t);
  // Los avisos de la base que dicen que ya no queda cupo (no tiene caso seguir pidiendo)
  const HABLA_DE_DISENO = /\b(logo|logotipo|disen|colou?r|apariencia|tema|letra|estilo|design|marca)/;
  const SIN_CUPO = /^(Ya usaste|Tu plan no incluye|Llegaste al límite|La IA está en pausa|Tu cuenta está suspendida)/;

  /* Las listas donde trabaja el asistente. Si la plantilla las dice (P.asistente: [{ ruta, fotos? }], como la
     arepera con sus rellenos y bebidas), esas, aunque no tengan precio o descripción. Si no, una sola: la de
     productos con precio y descripción (la del catálogo si tiene varias). [] si no tiene ninguna. */
  const descDe = (c) => c.campos.find((x) => x && (x.clave === "desc" || x.clave === "descripcion") && (x.tipo === "area" || x.tipo === "texto")) || null;
  EU.listasAsistente = function (P) {
    const todas = [];
    ((P && P.secciones) || []).forEach((s) => (s.campos || []).forEach((c) => {
      if (c && c.tipo === "lista" && Array.isArray(c.campos)) todas.push({ def: c, desc: descDe(c), seccion: s.id });
    }));
    if (P && Array.isArray(P.asistente)) {
      return P.asistente.map((a) => { const l = todas.find((x) => x.def.ruta === a.ruta); return l ? Object.assign({}, l, { fotos: a.fotos !== false }) : null; }).filter(Boolean);
    }
    const listas = todas.filter((l) => l.def.precio && l.desc);
    const una = listas.find((l) => l.def.ruta === "catalogo.productos") || listas[0];
    return una ? [una] : [];
  };
  EU.listaAsistente = (P) => EU.listasAsistente(P)[0] || null;
  function buscarLista(P, ruta) {
    for (const s of (P && P.secciones) || []) for (const c of s.campos || []) if (c && c.tipo === "lista" && c.ruta === ruta) return c;
    return null;
  }
  function aArchivo(im) {
    const bin = atob(im.datos), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new File([u], "foto-ia." + (im.mime === "image/png" ? "png" : im.mime === "image/webp" ? "webp" : "jpg"), { type: im.mime });
  }

  /* Recorta de una foto que mandó el dueño el cuadro donde está un producto ([arriba, izquierda, abajo, derecha]
     de 0 a 1000, como lo da la IA), con un borde chiquito por si el cuadro quedó justo. Devuelve un JPEG. */
  async function recortar(file, rec, max) {
    const bmp = await createImageBitmap(file);
    try {
      const W = bmp.width, H = bmp.height;
      const [y0, x0, y1, x1] = rec;
      const bx = (x1 - x0) * 0.01, by = (y1 - y0) * 0.01;
      const sx = Math.max(0, (x0 - bx) / 1000 * W), sy = Math.max(0, (y0 - by) / 1000 * H);
      const sw = Math.min(W, (x1 + bx) / 1000 * W) - sx, sh = Math.min(H, (y1 + by) / 1000 * H) - sy;
      if (!(sw > 8 && sh > 8)) throw new Error("recorte vacío");
      const k = Math.min(1, (max || 1200) / Math.max(sw, sh));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(bmp, sx, sy, sw, sh, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.9));
      if (!blob) throw new Error("no se pudo recortar");
      return new File([blob], "foto-catalogo.jpg", { type: "image/jpeg" });
    } finally { if (bmp.close) bmp.close(); }
  }

  /* El diseño de la página para la IA: las opciones de esta plantilla y lo que tiene puesto. Lo que en el panel
     no tiene id («La de la plantilla», «Liso», «Como el teléfono») va como «normal». */
  const NORMAL = "normal";
  function opcionesApariencia(P) {
    const ops = (l) => (l || []).map((o) => ({ id: o.id ? String(o.id) : NORMAL, nombre: String(o.nombre || o.id || "") }));
    return {
      tema: (P.temas || []).map((t) => ({ id: String(t.id), nombre: String(t.nombre || t.id) })),
      fuente: ops(K && K.fuentes),
      botones: P.botones ? ops(K && K.formasBoton) : [],
      vista: (P.vistas || []).length ? ops(K && K.vistasMenu).filter((o) => o.id === NORMAL || P.vistas.includes(o.id)) : [],
      textura: ops(K && K.texturas),
    };
  }
  function aparienciaParaIA(P, raiz) {
    const t = EU.obtener(raiz, "tema") || {};
    const col = t.colores || {};
    return {
      opciones: opcionesApariencia(P),
      actual: { tema: t.preset || ((P.temas || [])[0] || {}).id || "", fuente: t.fuente || NORMAL, botones: P.botones ? t.botones || NORMAL : "",
        vista: (P.vistas || []).length ? t.vista || NORMAL : "", textura: t.textura || NORMAL, modo: t.modo || "telefono",
        principal: col.principal || "", acento: col.acento || "", fondo: col.fondo || "" },
    };
  }

  // La conversación de cada página (y de cada lista) sigue ahí al cambiar de sección del panel (se borra al cerrarlo)
  const CHATS = new Map();
  const ELEGIDA = new Map(); // la lista que eligió el dueño en cada página, si la plantilla tiene varias

  function asistente(A) {
    const op = A.op;
    const listas = EU.listasAsistente(op.plantilla);
    if (!op.ia || !listas.length) {
      return h("div", { class: "campo asis", "data-tipo": "iaAsistente" }, h("p", { class: "ayuda" }, "El asistente trabaja con tu lista de productos, y tu plantilla no tiene una."));
    }
    if (listas.length === 1) return chat(A, listas[0]);
    // Varias listas (la arepera: rellenos y bebidas): se elige con cuál trabajar, cada una con su conversación
    const pagina = (op.idPagina && op.idPagina()) || "pagina";
    const caja = h("div", { class: "asis-listas" });
    const cambiar = h("div", { class: "segmento asis-elegir", role: "group", "aria-label": "Con qué lista trabaja el asistente" });
    const poner = (ruta) => {
      const L = listas.find((l) => l.def.ruta === ruta) || listas[0];
      ELEGIDA.set(pagina, L.def.ruta);
      Array.from(cambiar.children).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ruta === L.def.ruta)));
      caja.replaceChildren(chat(A, L));
    };
    listas.forEach((l) => cambiar.append(h("button", { type: "button", "data-ruta": l.def.ruta, onclick: () => poner(l.def.ruta) }, l.def.etiqueta || l.def.item || "Lista")));
    poner(ELEGIDA.get(pagina));
    return h("div", { class: "campo asis-varias" }, cambiar, caja);
  }

  function chat(A, L) {
    const op = A.op, raiz = A.raiz;
    const el = h("div", { class: "campo asis", "data-tipo": "iaAsistente" });

    /* ---------- La lista y sus campos ---------- */
    const def = L.def;
    const item = def.item || "producto", items_ = item + "s";
    // prenda, cosa, pizza: «las prendas», «estas pizzas», «Agregadas»
    const fem = def.genero ? def.genero === "f" : /a$/.test(item);
    const los = fem ? "las" : "los", estos = fem ? "estas" : "estos";
    const tituloClave = def.titulo || "nombre";
    // Los rellenos de la arepera no tienen precio propio ni descripción: eso no se propone ni se muestra
    const conPrecio = !!def.precio;
    const precioClave = typeof def.precio === "string" ? def.precio : "precio";
    const descClave = L.desc ? L.desc.clave : "";
    const maxDesc = L.desc ? L.desc.max || (L.desc.tipo === "texto" ? 200 : 300) : 200;
    const descDe_ = (it) => (descClave ? String((it && it[descClave]) || "") : "");
    const camposLista = (def.campos || []).filter(Boolean);
    const defNombre = camposLista.find((c) => c.clave === tituloClave);
    const maxNombre = (defNombre && defNombre.max) || 80;
    const catDef = camposLista.find((c) => c.tipo === "selector" && (c.clave === "cat" || c.clave === "categoria" || (def.agrupar && c.clave === def.agrupar.clave)));
    const desdeCat = (catDef && ((catDef.opciones && catDef.opciones.desde) || (def.agrupar && def.agrupar.desde))) || "";
    const listaCat = desdeCat ? buscarLista(op.plantilla, desdeCat) : null; // para crear las categorías que falten
    // O un grupo escrito a mano (las bebidas de la arepera: «Refrescos», «Jugos naturales»)
    const grupoDef = !catDef && def.agrupar && !def.agrupar.desde ? camposLista.find((c) => c.clave === def.agrupar.clave && c.tipo === "texto") : null;
    const catClave = catDef ? catDef.clave : grupoDef ? grupoDef.clave : "";
    const palabraCat = grupoDef ? "grupo" : "categoría";
    const fotoDef = camposLista.find((c) => c.tipo === "foto" && c.clave === (def.foto || "foto"))
      || camposLista.find((c) => c.tipo === "foto" && c.clave !== "fotoMesa") || camposLista.find((c) => c.tipo === "fotos");
    // Fotos con IA: no donde la plantilla pide fotos sin fondo (los rellenos que caen sobre la arepa)
    const fotosIA = !!fotoDef && L.fotos !== false;
    const moneda = String((EU.pais && EU.pais.moneda) || "USD").toUpperCase();
    const items = () => { let a = EU.obtener(raiz(), def.ruta); if (!Array.isArray(a)) { a = []; EU.poner(raiz(), def.ruta, a); } return a; };
    const porId = (id) => items().find((it) => it && String(it.id) === String(id));
    const categorias = () => {
      if (catDef) return A.opcionesDe(catDef);
      if (!grupoDef) return [];
      const vistos = new Set();
      return items().map((it) => String((it && it[grupoDef.clave]) || "").trim()).filter((g) => g && !vistos.has(sinAcento(g)) && vistos.add(sinAcento(g))).map((g) => ({ id: g, nombre: g }));
    };
    const nombreCat = (id) => { const o = categorias().find((c) => c.id === String(id)); return o ? o.nombre : ""; };
    const fotoDe = (it) => { const v = it && fotoDef ? it[fotoDef.clave] : ""; return Array.isArray(v) ? v.find(Boolean) || "" : v || ""; };
    const nombreDe = (it) => String((it && it[tituloClave]) || "").trim();
    // El precio se copia solo si está en la moneda en que el negocio escribe sus precios (en Venezuela, dólares)
    const sirve = (x) => x.precio != null && (!x.moneda || x.moneda === moneda);
    const avisarCambio = () => A.cambio(def);

    /* La conversación (E) vive aparte de lo que se ve: si el dueño cambia de sección mientras la IA contesta, al
       volver la respuesta ya está ahí. E.vista es lo que se ve ahora; E.ocupado, si la IA está trabajando. */
    const idPagina = () => (op.idPagina && op.idPagina()) || "pagina";
    const clave = idPagina();
    const enSuPagina = () => idPagina() === clave; // el panel puede haber pasado a otra página del dueño
    const claveChat = clave + "|" + def.ruta;
    let E = CHATS.get(claveChat);
    if (!E) { E = { mensajes: [], adjuntos: [], borrador: "", ocupado: false, pensando: "" }; CHATS.set(claveChat, E); }
    const nodos = new WeakMap(); // mensaje → su burbuja en pantalla

    /* ---------- Lo que se ve ---------- */
    const saldo = h("div", { class: "asis-saldo", hidden: true });
    const btnNuevo = h("button", { class: "btn btn-plano btn-chico", type: "button", hidden: true }, "Empezar de nuevo");
    const cab = h("div", { class: "asis-cab" }, saldo, btnNuevo);
    const log = h("div", { class: "asis-chat", role: "log", "aria-live": "polite", "aria-label": "Conversación con el asistente" });
    const texto = h("textarea", { class: "entrada asis-texto", rows: 1, maxlength: 8000, placeholder: "Escribe tu mensaje", "aria-label": "Tu mensaje para el asistente" });
    texto.value = E.borrador;
    const archivo = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
    const btnFotos = h("button", { class: "btn btn-sec btn-chico btn-ia", type: "button", "aria-label": "Adjuntar fotos de tu menú o catálogo" }, h("span", { class: "ia-ico", html: A.ICONO_FOTO }), h("span", {}, "Fotos"));
    const pista = h("span", { class: "asis-pista" }, "Hasta 4 fotos de tu menú, catálogo o productos");
    const btnEnviar = h("button", { class: "btn btn-chico asis-enviar", type: "submit" }, h("span", {}, "Enviar"), h("span", { class: "ia-ico", html: ICONO_ENVIAR }));
    const adjuntos = h("div", { class: "asis-adjuntos" });
    const nota = h("p", { class: "ia-nota mal", role: "alert", hidden: true });
    const form = h("form", { class: "asis-form", novalidate: true }, adjuntos, texto, h("div", { class: "asis-barra" }, btnFotos, archivo, pista, btnEnviar), nota);
    const espera = h("p", { class: "ayuda" }, h("span", { class: "punto-carga" }), "Preparando tu asistente");
    cab.hidden = true; log.hidden = true; form.hidden = true;
    el.append(espera, cab, log, form);

    const cupo = (tipo) => { const s = op.ia.saldo(); const t = (s && s[tipo]) || {}; return { limite: Number(t.limite) || 0, quedan: A.quedanDe(s, tipo) }; };
    const fotosOk = () => fotosIA && cupo("foto").limite > 0;
    const menuOk = () => cupo("menu").limite > 0;

    // Esta vista pasa a ser la que se ve de la conversación (las respuestas que lleguen se pintan aquí)
    const vista = { pintarLog, pintarSaldo, repintar };
    E.vista = vista;

    op.ia.estado().then((s) => {
      espera.remove();
      if (!A.iaLista(s)) {
        el.append(h("p", { class: "banda ambar" }, s && s.lista && !s.activa
          ? "La IA está en pausa por ahora. Prueba más tarde."
          : "La IA todavía no está lista. Prueba más tarde."));
        return;
      }
      cab.hidden = false; log.hidden = false; form.hidden = false;
      pintarSaldo(); pintarAdjuntos(); pintarLog(); ajustarAlto();
    });

    // Lo que le queda este mes: mensajes (los textos con IA), lecturas de fotos de menú y fotos hechas
    function pintarSaldo() {
      const s = op.ia.saldo();
      if (!s) return;
      const pastilla = (tipo, uno, varios) => {
        const c = cupo(tipo);
        if (!(c.limite > 0)) return null;
        return h("span", { class: "asis-cupo" + (c.quedan ? "" : " agotado"), title: c.quedan + " de " + c.limite }, c.quedan + " " + (c.quedan === 1 ? uno : varios));
      };
      saldo.replaceChildren(h("span", { class: "asis-saldo-etq" }, "Te quedan este mes:"), ...[
        pastilla("texto", "mensaje", "mensajes"),
        pastilla("menu", "lectura de fotos", "lecturas de fotos"),
        fotosIA ? pastilla("foto", "foto con IA", "fotos con IA") : null,
      ].filter(Boolean));
      saldo.hidden = false;
      btnFotos.hidden = !menuOk(); pista.hidden = !menuOk();
      btnNuevo.hidden = !E.mensajes.length;
    }

    /* ---------- Escribir y adjuntar ---------- */
    function ajustarAlto() { texto.style.height = "auto"; texto.style.height = Math.min(texto.scrollHeight + 3, Math.round(innerHeight * 0.4)) + "px"; }
    function mostrarNota(t) { nota.textContent = t; nota.hidden = !t; }
    function agregarAdjuntos(lista) {
      const fotos = lista.filter((f) => f && /^image\//.test(f.type));
      if (!fotos.length) return;
      if (!menuOk()) { mostrarNota("Tu plan no incluye leer fotos con IA."); return; }
      const libres = 4 - E.adjuntos.length;
      if (fotos.length > libres) EU.aviso(libres > 0 ? "Puedes mandar hasta 4 fotos por mensaje." : "Ya tienes 4 fotos en este mensaje.", true);
      fotos.slice(0, Math.max(0, libres)).forEach((f) => E.adjuntos.push({ file: f, url: URL.createObjectURL(f) }));
      mostrarNota("");
      pintarAdjuntos();
      texto.focus();
    }
    function pintarAdjuntos() {
      adjuntos.replaceChildren(...E.adjuntos.map((a, i) => h("div", { class: "asis-adjunto" },
        h("img", { src: a.url, alt: "Foto " + (i + 1) + " para el asistente" }),
        h("button", { class: "foto-quitar", type: "button", "aria-label": "Quitar foto " + (i + 1), onclick: () => { URL.revokeObjectURL(a.url); E.adjuntos.splice(i, 1); pintarAdjuntos(); } }, "×"))));
      adjuntos.hidden = !E.adjuntos.length;
    }
    function prellenar(t) { texto.value = t; E.borrador = t; ajustarAlto(); texto.focus(); texto.setSelectionRange(t.length, t.length); }

    texto.addEventListener("input", () => { E.borrador = texto.value; ajustarAlto(); if (!nota.hidden) mostrarNota(""); });
    // En la computadora, Enter envía (Mayúscula + Enter hace otra línea). En el teléfono, Enter es otra línea.
    texto.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(hover: hover) and (pointer: fine)").matches) { e.preventDefault(); enviar(); }
    });
    texto.addEventListener("paste", (e) => {
      const fotos = Array.from((e.clipboardData && e.clipboardData.files) || []).filter((f) => /^image\//.test(f.type));
      if (fotos.length) { e.preventDefault(); agregarAdjuntos(fotos); }
    });
    form.addEventListener("dragover", (e) => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files")) { e.preventDefault(); form.classList.add("soltar"); } });
    form.addEventListener("dragleave", () => form.classList.remove("soltar"));
    form.addEventListener("drop", (e) => { e.preventDefault(); form.classList.remove("soltar"); agregarAdjuntos(Array.from((e.dataTransfer && e.dataTransfer.files) || [])); });
    form.addEventListener("submit", (e) => { e.preventDefault(); enviar(); });
    btnFotos.addEventListener("click", () => archivo.click());
    archivo.addEventListener("change", () => { const fs = Array.from(archivo.files || []); archivo.value = ""; agregarAdjuntos(fs); });
    btnNuevo.addEventListener("click", () => { E.mensajes = []; pintarLog(); pintarSaldo(); texto.focus(); });

    /* ---------- El catálogo que ve la IA ---------- */
    function catalogo() {
      return {
        item, max: maxDesc, moneda, categorias: categorias().map((c) => c.nombre).filter(Boolean),
        productos: items().filter((it) => it && it.id != null && nombreDe(it)).slice(0, 300).map((it) => ({
          id: String(it.id), nombre: nombreDe(it), precio: conPrecio ? Number(it[precioClave]) || 0 : null,
          categoria: catClave ? nombreCat(it[catClave]) : "", desc: descDe_(it).slice(0, 140), foto: !!fotoDe(it),
        })),
      };
    }

    /* ---------- Enviar un mensaje ---------- */
    const ver = () => E.vista || vista; // lo que se ve ahora de esta conversación
    async function enviar(forzado) {
      if (E.ocupado) { mostrarNota("Espera a que la IA termine lo que está haciendo."); return; }
      const fotos = E.adjuntos.slice();
      let t = String(forzado != null ? tr(forzado) : texto.value).trim();
      if (!t && !fotos.length) { texto.focus(); return; }
      // Solo fotos: el mensaje va en el idioma del panel (la IA contesta en el idioma en que se le escribe)
      if (!t) t = tr("Agrega " + los + " " + items_ + (fotos.length === 1 ? " de esta foto." : " de estas fotos."));
      const tipo = fotos.length ? "menu" : "texto";
      const s = op.ia.saldo();
      if (s && !A.quedanDe(s, tipo)) { mostrarNota(tipo === "menu" ? A.textoCupo(s, "menu") : A.textoSaldo(s)); return; }
      mostrarNota("");
      // Lo que ya se dijeron (sin los errores), para que la IA siga la conversación
      const historial = E.mensajes.filter((m) => !m.error).slice(-11).map((m) => ({ rol: m.rol === "yo" ? "dueno" : "ia", texto: m.texto }));
      E.mensajes.push({ rol: "yo", texto: t, fotos: fotos.map((f) => f.url), archivos: fotos.map((f) => f.file) });
      if (forzado == null) { texto.value = ""; E.borrador = ""; ajustarAlto(); }
      E.adjuntos = []; pintarAdjuntos();
      E.ocupado = true;
      E.pensando = fotos.length ? (fotos.length === 1 ? "Leyendo tu foto" : "Leyendo tus fotos") : "Pensando";
      pintarLog();
      try {
        const imagenes = [];
        for (const f of fotos) imagenes.push(await A.imagenParaIA(f.file, 1600, false));
        // Si habla del diseño, el logo que ya subió va como una foto más (para sacar sus colores y su estilo)
        let logoFoto = 0;
        const logo = EU.url(EU.obtener(raiz(), "negocio.logo") || "");
        if (logo && imagenes.length < 4 && menuOk() && (!op.ia.saldo() || A.quedanDe(op.ia.saldo(), "menu")) && HABLA_DE_DISENO.test(sinAcento(t))) {
          try { imagenes.push(await A.imagenParaIA(logo, 512, true)); logoFoto = imagenes.length; } catch (_) { /* sin el logo */ }
        }
        const r = await op.ia.pedir("chat", { mensajes: historial.concat([{ rol: "dueno", texto: t }]), imagenes, logoFoto, catalogo: catalogo(),
          apariencia: aparienciaParaIA(op.plantilla || {}, raiz()), guia: op.guia ? op.guia() : "" });
        // Lo que propone se arma al pintarlo, con la lista de ese momento (la de esta página). Las fotos del
        // mensaje se guardan para recortar de ahí las de los productos.
        E.mensajes.push({ rol: "ia", texto: String((r && r.respuesta) || "").trim() || tr("Listo."), r: r || {}, archivos: fotos.map((f) => f.file) });
      } catch (e) {
        E.mensajes.push({ rol: "ia", texto: (e && e.message) || A.NO_RESPONDIO, error: true });
      } finally {
        E.ocupado = false; E.pensando = "";
        ver().pintarLog(); ver().pintarSaldo();
      }
    }
    function reintentar(mErr) {
      const i = E.mensajes.indexOf(mErr), yo = E.mensajes[i - 1];
      if (E.ocupado || i < 1 || !yo || yo.rol !== "yo") return;
      E.mensajes.splice(i - 1, 2);
      E.adjuntos = (yo.archivos || []).map((f) => ({ file: f, url: URL.createObjectURL(f) }));
      texto.value = yo.texto; E.borrador = yo.texto; ajustarAlto();
      pintarAdjuntos();
      enviar();
    }

    /* ---------- Lo que propone la IA ---------- */
    // Filas de fotos para hacer: van marcadas solo las que alcanzan con lo que le queda este mes
    function filasFoto(ids, yaMarcadas) {
      let libres = Math.max(0, cupo("foto").quedan - yaMarcadas);
      return ids.map((id) => ({ id: String(id), sel: libres-- > 0, estado: "" }));
    }
    function hayCambio(it, c) {
      return (c.nombre && c.nombre !== nombreDe(it)) || (conPrecio && c.precio != null && Number(c.precio) !== Number(it[precioClave])) || (descClave && c.descripcion && c.descripcion !== descDe_(it));
    }
    // La foto del catálogo de un producto: hay que tener la foto del mensaje y dónde ponerla
    const conRecorte = (m, x) => !!(fotoDef && x && x.recorte && x.imagen && m.archivos && m.archivos[x.imagen - 1]);
    function propuestas(r, m) {
      const p = {};
      const a = items();
      if ((r.agregar || []).length) {
        const ya = new Set(a.map((it) => sinAcento(nombreDe(it))));
        const caben = def.maximo ? Math.max(0, def.maximo - a.length) : Infinity;
        let marcados = 0;
        p.agregar = { estado: "nueva", filas: r.agregar.map((x) => {
          const repetido = ya.has(sinAcento(x.nombre)), sel = !repetido && marcados < caben;
          if (sel) marcados++;
          return { x, sel, repetido };
        }) };
      }
      (r.agregar || []).forEach((x) => { if (!conRecorte(m, x)) { delete x.recorte; delete x.imagen; } });
      (r.cambiar || []).forEach((c) => { if (!conRecorte(m, c)) { delete c.recorte; delete c.imagen; } });
      const cambios = (r.cambiar || []).filter((c) => { const it = porId(c.id); return it && (hayCambio(it, c) || c.recorte); });
      if (cambios.length) p.cambiar = { estado: "nueva", filas: cambios.map((c) => ({ c, sel: true })) };
      const quitar = (r.quitar || []).filter((id) => porId(id));
      if (quitar.length) p.quitar = { estado: "nueva", filas: quitar.map((id) => ({ id: String(id), sel: true })) };
      const fotos = fotosIA ? (r.fotos || []).filter((id) => porId(id)) : [];
      if (fotos.length && cupo("foto").limite > 0) p.fotos = { estado: "nueva", idea: "", filas: filasFoto(fotos, 0) };
      if (r.apariencia && Object.keys(r.apariencia).length) p.apariencia = { estado: "nueva", v: r.apariencia };
      return Object.keys(p).length ? p : null;
    }

    // Agregar: los productos marcados, con su precio, descripción y categoría (si no existe, se crea)
    function crearCategoria(nombre) {
      let lista = EU.obtener(raiz(), listaCat.ruta);
      if (!Array.isArray(lista)) { lista = []; EU.poner(raiz(), listaCat.ruta, lista); } // todavía no tiene ninguna
      if (listaCat.maximo && lista.length >= listaCat.maximo) return null;
      let id;
      do { id = (listaCat.prefijoId || "cat") + "-" + EU.claveAzar(5); } while (lista.some((c) => c && c.id === id));
      const c = Object.assign(EU.clonar(listaCat.nuevo || {}), { id });
      c[listaCat.titulo || "nombre"] = nombre;
      lista.push(c);
      return id;
    }
    function aplicarAgregar(pr) {
      const a = items();
      const caben = def.maximo ? Math.max(0, def.maximo - a.length) : Infinity;
      const hechos = [], catsNuevas = [], conFoto = [], recortes = [];
      const catIdDe = (nombre) => {
        const n = sinAcento(nombre);
        const o = n && categorias().find((c) => sinAcento(c.nombre) === n);
        if (o) return o.id;
        if (n && listaCat) { const id = crearCategoria(String(nombre).trim()); if (id) { catsNuevas.push(id); return id; } }
        if (n && grupoDef) return String(nombre).trim().slice(0, grupoDef.max || 30); // un grupo nuevo es solo su nombre
        const primera = categorias()[0];
        return primera ? primera.id : null;
      };
      pr.filas.forEach((f) => {
        if (!f.sel || hechos.length >= caben) return;
        let id;
        do { id = (def.prefijoId || "i") + "-" + EU.claveAzar(5); } while (a.some((y) => y && y.id === id));
        const it = EU.clonar(def.nuevo || {});
        // Como un producto nuevo hecho a mano: el precio de muestra ya en la moneda del país
        if (EU.pais && EU.pais.factor !== 1 && K) K.escalarPrecios(it, K.rutasDeCampos(def.campos), EU.pais);
        it.id = id;
        it[tituloClave] = String(f.x.nombre).slice(0, maxNombre);
        if (conPrecio && sirve(f.x)) it[precioClave] = f.x.precio;
        if (descClave) it[descClave] = String(f.x.descripcion || "").slice(0, maxDesc);
        if (fotoDef) it[fotoDef.clave] = fotoDef.tipo === "fotos" ? [] : "";
        if (catClave) { const c = catIdDe(f.x.categoria); if (c != null) it[catClave] = c; }
        camposLista.forEach((c) => { if (c.tipo === "selector" && c !== catDef && it[c.clave] == null) { const o = A.opcionesDe(c)[0]; if (o) it[c.clave] = o.id; } });
        if (def.alFinal === false) a.unshift(it); else a.push(it);
        hechos.push(id);
        if (f.x.recorte) recortes.push({ id, imagen: f.x.imagen, recorte: f.x.recorte });
        else if (f.x.foto) conFoto.push(id);
      });
      Object.assign(pr, { estado: "hecha", hechos, catsNuevas, golpe: true, recortes });
      avisarCambio();
      return conFoto;
    }
    function deshacerAgregar(pr) {
      const a = items();
      for (let i = a.length - 1; i >= 0; i--) if (a[i] && pr.hechos.includes(a[i].id)) a.splice(i, 1);
      // Las categorías que se crearon, si ya nadie las usa
      const lista = listaCat && EU.obtener(raiz(), listaCat.ruta);
      if (Array.isArray(lista)) {
        for (let i = lista.length - 1; i >= 0; i--) {
          const c = lista[i];
          if (c && pr.catsNuevas.includes(c.id) && !a.some((it) => it && String(it[catDef.clave]) === String(c.id))) lista.splice(i, 1);
        }
      }
      Object.assign(pr, { estado: "nueva", hechos: [], catsNuevas: [] });
      avisarCambio();
    }
    // Cambiar: nombre, precio o descripción. Se guarda lo de antes para deshacer.
    function aplicarCambiar(pr) {
      pr.registro = []; pr.recortes = [];
      pr.filas.forEach((f) => {
        const it = f.sel && porId(f.c.id);
        if (!it) return;
        const antes = {}, despues = {};
        const poner = (k, v) => { antes[k] = it[k]; despues[k] = v; it[k] = v; };
        if (f.c.nombre && f.c.nombre !== nombreDe(it)) poner(tituloClave, String(f.c.nombre).slice(0, maxNombre));
        if (conPrecio && f.c.precio != null && Number(f.c.precio) !== Number(it[precioClave])) poner(precioClave, f.c.precio);
        if (descClave && f.c.descripcion && f.c.descripcion !== descDe_(it)) poner(descClave, String(f.c.descripcion).slice(0, maxDesc));
        if (Object.keys(despues).length || f.c.recorte) pr.registro.push({ id: it.id, antes, despues });
        if (f.c.recorte) pr.recortes.push({ id: it.id, imagen: f.c.imagen, recorte: f.c.recorte });
      });
      Object.assign(pr, { estado: "hecha", golpe: true });
      avisarCambio();
    }
    function deshacerCambiar(pr) {
      (pr.registro || []).forEach((r) => {
        const it = porId(r.id);
        if (it) Object.keys(r.despues).forEach((k) => { if (it[k] === r.despues[k]) it[k] = r.antes[k]; });
      });
      Object.assign(pr, { estado: "nueva", registro: [] });
      avisarCambio();
    }
    // Quitar: se guarda dónde estaba cada uno para volver a ponerlo
    function aplicarQuitar(pr) {
      const a = items();
      const minimo = def.minimo || 0;
      pr.quitados = [];
      pr.filas.forEach((f) => {
        if (!f.sel || a.length <= minimo) return;
        const i = a.findIndex((it) => it && String(it.id) === f.id);
        if (i > -1) pr.quitados.push({ i, it: a.splice(i, 1)[0] });
      });
      Object.assign(pr, { estado: "hecha", golpe: true });
      avisarCambio();
    }
    function deshacerQuitar(pr) {
      const a = items();
      (pr.quitados || []).slice().reverse().forEach((q) => { if (!a.some((it) => it && it.id === q.it.id)) a.splice(Math.min(q.i, a.length), 0, q.it); });
      Object.assign(pr, { estado: "nueva", quitados: [] });
      avisarCambio();
    }
    /* Las fotos que vienen del catálogo o de la foto que mandó el dueño: se recortan aquí mismo, se suben como
       las fotos del panel y se ponen en su producto. Si era un cambio, lo de antes queda para Deshacer. */
    async function ponerRecortes(m, pr) {
      const lista = (pr.recortes || []).slice();
      pr.subidas = { total: lista.length, listas: 0, fallas: 0 };
      ver().repintar(m);
      for (const r of lista) {
        try {
          if (!enSuPagina()) throw new Error("otra página");
          const archivo = await recortar(m.archivos[r.imagen - 1], r.recorte, fotoDef.max || 1000);
          const url = await op.subirFoto(archivo, { max: fotoDef.max || 1000 });
          const it = enSuPagina() && porId(r.id);
          if (!it || pr.estado !== "hecha") continue; // lo quitó o deshizo mientras subía
          const v = it[fotoDef.clave];
          const nuevo = fotoDef.tipo === "fotos" ? [url].concat(Array.isArray(v) ? v : []).slice(0, fotoDef.maximo || 12) : url;
          const reg = (pr.registro || []).find((x) => x.id === r.id);
          if (reg) { reg.antes[fotoDef.clave] = v; reg.despues[fotoDef.clave] = nuevo; }
          it[fotoDef.clave] = nuevo;
          pr.subidas.listas++;
          avisarCambio();
        } catch (e) {
          pr.subidas.fallas++;
        }
        ver().repintar(m);
      }
    }
    function lineaSubidas(pr) {
      const s = pr.subidas;
      if (!s || !s.total) return null;
      const van = s.listas + s.fallas;
      if (van < s.total) return h("p", { class: "ayuda" }, h("span", { class: "punto-carga" }), "Poniendo las fotos de tu catálogo (" + van + " de " + s.total + ")");
      return h("p", { class: s.fallas ? "banda ambar" : "ayuda" },
        s.listas ? h("span", {}, s.listas === 1 ? "1 foto puesta desde tus fotos." : s.listas + " fotos puestas desde tus fotos.") : null, s.listas && s.fallas ? " " : null,
        s.fallas ? h("span", {}, s.fallas === 1 ? "1 foto no se pudo poner: pónsela a mano en tu lista." : s.fallas + " fotos no se pudieron poner: pónselas a mano en tu lista.") : null);
    }
    // La parte de la foto donde está un producto, chiquita, para verla antes de confirmar
    function miniRecorte(m, x) {
      const img = h("img", { alt: "" });
      const caja = h("span", { class: "asis-foto-mini" }, img);
      x._mini = x._mini || recortar(m.archivos[x.imagen - 1], x.recorte, 160).then((f) => URL.createObjectURL(f)).catch(() => "");
      x._mini.then((u) => { if (u) img.src = u; else caja.remove(); });
      return caja;
    }

    // Fotos: una por una, cada una se sube como las fotos del panel y se pone en su producto
    async function hacerFotos(m, pr) {
      if (E.ocupado) return;
      E.ocupado = true;
      pr.estado = "haciendo";
      const cambiada = "Cambiaste de página antes de que terminara.";
      try {
        for (const f of pr.filas) {
          if (!f.sel || f.estado === "lista" || f.estado === "quitada") continue;
          if (!enSuPagina()) { Object.assign(f, { estado: "error", error: cambiada }); continue; }
          const it = porId(f.id);
          if (!it) { Object.assign(f, { estado: "error", error: "Ya no está en tu lista." }); continue; }
          const s = op.ia.saldo();
          if (s && !A.quedanDe(s, "foto")) { Object.assign(f, { estado: "error", error: A.textoCupo(s, "foto") }); break; }
          f.estado = "haciendo"; ver().repintar(m);
          try {
            const r = await op.ia.pedir("foto", { nombre: nombreDe(it), categoria: catClave ? nombreCat(it[catClave]) : "", descripcion: descDe_(it), idea: pr.idea || "" });
            if (!r || !r.imagen || !r.imagen.datos) throw new Error(A.NO_RESPONDIO);
            if (!enSuPagina()) throw new Error(cambiada);
            const nueva = aArchivo(r.imagen);
            const url = await op.subirFoto(nueva, { max: fotoDef.max || 1000 });
            const actual = enSuPagina() && porId(f.id);
            if (!actual) throw new Error(enSuPagina() ? "Ya no está en tu lista." : cambiada);
            f.local = URL.createObjectURL(nueva); // se ve al instante, sin esperar a que cargue de internet
            const v = actual[fotoDef.clave];
            f.antes = fotoDef.tipo === "fotos" ? (Array.isArray(v) ? v.slice() : []) : v || "";
            actual[fotoDef.clave] = fotoDef.tipo === "fotos" ? [url].concat(f.antes).slice(0, fotoDef.maximo || 12) : url;
            Object.assign(f, { estado: "lista", url, error: "" });
            avisarCambio();
          } catch (e) {
            Object.assign(f, { estado: "error", error: (e && e.message) || A.NO_RESPONDIO });
            if (SIN_CUPO.test(f.error)) break;
          } finally { ver().pintarSaldo(); ver().repintar(m); }
        }
      } finally {
        pr.estado = "hecha"; pr.golpe = pr.filas.some((f) => f.estado === "lista");
        E.ocupado = false;
        ver().repintar(m); ver().pintarLog(true);
      }
    }
    function quitarFoto(m, f) {
      const it = porId(f.id);
      if (it) {
        const v = it[fotoDef.clave];
        if (fotoDef.tipo === "fotos" ? Array.isArray(v) && v[0] === f.url : v === f.url) it[fotoDef.clave] = f.antes;
      }
      Object.assign(f, { estado: "quitada" });
      avisarCambio();
      repintar(m);
    }

    /* ---------- Las burbujas ---------- */
    const avatar = () => h("span", { class: "asis-avatar", html: A.ICONO_IA });
    // quieto: sin bajar hasta el último mensaje (cuando solo cambia el estado del botón de enviar)
    function pintarLog(quieto) {
      if (!enSuPagina()) return; // esta vista ya es de otra página del dueño
      if (quieto === true) { btnEnviar.disabled = E.ocupado; btnNuevo.hidden = !E.mensajes.length || E.ocupado; return; }
      const lista = [];
      if (!E.mensajes.length) lista.push(bienvenida());
      E.mensajes.forEach((m) => { const n = burbuja(m); nodos.set(m, n); lista.push(n); });
      if (E.pensando) lista.push(h("div", { class: "asis-msg ia" }, avatar(), h("div", { class: "asis-globo asis-pensando" },
        h("span", { class: "asis-puntos", "aria-hidden": "true" }, h("i"), h("i"), h("i")), h("span", {}, E.pensando))));
      log.replaceChildren(...lista);
      btnNuevo.hidden = !E.mensajes.length || E.ocupado;
      btnEnviar.disabled = E.ocupado;
      if (E.mensajes.length && log.isConnected) { const u = log.lastElementChild; if (u && u.scrollIntoView) u.scrollIntoView({ block: "nearest", behavior: EU.reducido ? "auto" : "smooth" }); }
    }
    function repintar(m) {
      if (!enSuPagina()) return;
      const viejo = nodos.get(m);
      if (!viejo || !viejo.isConnected) return;
      const nuevo = burbuja(m);
      nodos.set(m, nuevo);
      viejo.replaceWith(nuevo);
    }
    function bienvenida() {
      const a = items();
      const faltanDesc = descClave ? a.filter((it) => it && nombreDe(it) && !descDe_(it).trim()).length : 0;
      // «con nombre, precio y descripción»; en los rellenos de la arepera, «con nombre y tipo»
      const datos = ["nombre", conPrecio ? "precio" : "", descClave ? "descripción" : "", !conPrecio && !descClave && catClave ? (catDef && catDef.etiqueta ? catDef.etiqueta.toLowerCase() : palabraCat) : ""].filter(Boolean);
      const con = datos.length > 1 ? datos.slice(0, -1).join(", ") + " y " + datos[datos.length - 1] : datos[0];
      const tambien = fotosOk() ? (conPrecio ? " También cambio precios y hago fotos." : " También cambio nombres y hago fotos.")
        : conPrecio ? (descClave ? " También cambio precios y descripciones." : " También cambio precios y nombres.") : " También cambio nombres y quito " + los + " que ya no tienes.";
      const faltanFoto = fotosOk() ? a.filter((it) => it && nombreDe(it) && !fotoDe(it)).length : 0;
      const idea = (t, fn) => h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: fn }, t);
      return h("div", { class: "asis-msg ia" }, avatar(), h("div", { class: "asis-globo" },
        h("p", {}, (menuOk() ? "Hola. Mándame fotos de tu menú o lista de precios, o escríbeme tus " + items_ + ", y " + los + " agrego con " + con + "."
          : "Hola. Escríbeme tus " + items_ + " y " + los + " agrego con " + con + ".") + tambien),
        h("p", {}, "Nada cambia en tu página hasta que lo confirmes y toques Guardar."),
        h("div", { class: "asis-ideas" }, ...[
          menuOk() ? idea("Agregar desde fotos de mi menú", () => archivo.click()) : null,
          idea("Escribir una lista de " + items_, () => prellenar(tr("Agrega " + estos + " " + items_ + ":") + "\n")),
          faltanDesc ? idea("Escribir las descripciones que faltan", () => enviar("Escribe las descripciones que faltan.")) : null,
          faltanFoto ? idea("Hacer fotos de " + los + " que no tienen", () => enviar("Haz fotos de " + los + " " + items_ + " que no tienen foto.")) : null,
          a.length && conPrecio ? idea("Cambiar precios", () => prellenar(tr("Sube todos los precios un 10%"))) : null,
          menuOk() && (op.plantilla && (op.plantilla.temas || []).length) ? idea("Diseñar mi página con mi logo", () => enviar("Diseña mi página según mi logo.")) : null,
        ].filter(Boolean))));
    }
    function burbuja(m) {
      if (m.rol === "yo") {
        return h("div", { class: "asis-msg yo" }, h("div", { class: "asis-globo" },
          (m.fotos || []).length ? h("div", { class: "asis-fotos" }, m.fotos.map((u, i) => h("img", { src: u, alt: "Foto " + (i + 1) + " que mandaste" }))) : null,
          h("p", { "data-no-traducir": "" }, m.texto)));
      }
      // Lo que propone la IA se arma la primera vez que se pinta, contra la lista de esta página
      if (m.r) { m.p = propuestas(m.r, m) || {}; m.r = null; }
      // Lo que escribió la IA ya viene en el idioma del dueño; los avisos de falla son nuestros y se traducen
      const globo = h("div", { class: "asis-globo" + (m.error ? " mal" : "") }, h("p", m.error ? {} : { "data-no-traducir": "" }, m.texto));
      if (m.error) globo.append(h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => reintentar(m) }, "Volver a intentar")));
      const p = m.p || {};
      if (p.agregar) globo.append(tarjetaAgregar(m, p.agregar));
      if (p.cambiar) globo.append(tarjetaCambiar(m, p.cambiar));
      if (p.quitar) globo.append(tarjetaQuitar(m, p.quitar));
      if (p.fotos) globo.append(tarjetaFotos(m, p.fotos));
      const tap = p.apariencia ? tarjetaApariencia(m, p.apariencia) : null;
      if (tap) globo.append(tap);
      return h("div", { class: "asis-msg ia" }, avatar(), globo);
    }
    // Lo que ya se hizo: un sello de goma (golpea una sola vez), qué pasó y Deshacer
    function selloDe(pr, texto) {
      const s = h("span", { class: "sello verde" + (pr.golpe && !EU.reducido ? " golpe" : "") }, texto);
      pr.golpe = false;
      return s;
    }
    function hecha(pr, sello, textoHecho, deshacer, extra) {
      return h("div", { class: "asis-prop hecha" },
        h("div", { class: "asis-hecho" }, selloDe(pr, sello), h("p", {}, textoHecho)),
        h("div", { class: "acciones" }, deshacer ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: deshacer }, "Deshacer") : null, extra || null));
    }
    // Una casilla por fila; «tope» es cuántas se pueden marcar
    function casillas(pr, filas, tope, alContar) {
      return filas.map(({ f, cuerpo, deshabilitada }) => {
        if (deshabilitada) f.sel = false;
        const c = h("input", { type: "checkbox", checked: !!f.sel, disabled: !!deshabilitada });
        c.addEventListener("change", () => {
          if (c.checked && pr.filas.filter((x) => x.sel).length >= tope) { c.checked = false; EU.aviso(tope === 1 ? "Solo cabe 1 más en tu lista." : "Solo caben " + tope + " más en tu lista.", true); return; }
          f.sel = c.checked; alContar();
        });
        return h("label", { class: "ia-sugerencia" }, c, cuerpo);
      });
    }
    const detalle = (...partes) => h("span", { class: "asis-detalle" }, ...partes.filter(Boolean));
    const verLista = () => (op.irA ? h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => op.irA(L.seccion) }, "Ver mi lista") : null);

    function tarjetaAgregar(m, pr) {
      if (pr.estado === "hecha") {
        const n = pr.hechos.length;
        const s = n === 1 ? "" : "s";
        const t = hecha(pr, (fem ? "Agregada" : "Agregado") + s, (n === 1 ? "Agregaste 1 " + item : "Agregaste " + n + " " + items_)
          + ". Revísal" + (fem ? "a" : "o") + s + " y toca Guardar para que " + (n === 1 ? "salga" : "salgan") + " en tu página.", () => {
          const quitados = pr.hechos.slice();
          deshacerAgregar(pr);
          // Las fotos propuestas para los que se acaban de quitar ya no van
          const fp = m.p.fotos;
          if (fp && fp.estado === "nueva") { fp.filas = fp.filas.filter((f) => !quitados.includes(f.id)); if (!fp.filas.length) delete m.p.fotos; }
          pr.subidas = null;
          repintar(m);
        }, verLista());
        const l = lineaSubidas(pr);
        if (l) t.insertBefore(l, t.lastChild);
        return t;
      }
      if (pr.estado === "descartada") return h("p", { class: "asis-descartada" }, "No agregaste " + estos + " " + items_ + ".");
      const caben = def.maximo ? Math.max(0, def.maximo - items().length) : Infinity;
      const boton = h("button", { class: "btn btn-chico", type: "button" });
      const contar = () => { const n = pr.filas.filter((f) => f.sel).length; boton.textContent = "Agregar " + n; boton.disabled = !n; };
      const existentes = new Set(categorias().map((c) => sinAcento(c.nombre)));
      const nuevas = Array.from(new Set(pr.filas.map((f) => String(f.x.categoria || "").trim()).filter((c) => c && (listaCat || grupoDef) && !existentes.has(sinAcento(c)))));
      const sinPrecio = conPrecio ? pr.filas.filter((f) => !sirve(f.x)).length : 0;
      const conFotos = pr.filas.filter((f) => f.x.recorte).length;
      const filas = casillas(pr, pr.filas.map((f) => ({ f, cuerpo: h("span", { class: f.x.recorte ? "asis-con-foto" : null },
        f.x.recorte ? miniRecorte(m, f.x) : null,
        h("b", { "data-no-traducir": "" }, f.x.nombre),
        detalle(!conPrecio ? null : sirve(f.x) ? h("span", { class: "asis-precio" }, dinero(f.x.precio)) : h("span", { class: "asis-ya" }, "Sin precio"),
          f.x.categoria ? h("span", { class: "asis-cat", "data-no-traducir": "" }, f.x.categoria) : null,
          f.repetido ? h("span", { class: "asis-ya" }, "Ya está en tu lista") : null),
        descClave && f.x.descripcion ? h("span", { "data-no-traducir": "" }, f.x.descripcion) : null) })), caben, contar);
      boton.addEventListener("click", () => {
        const conFoto = aplicarAgregar(pr);
        if (pr.recortes.length) ponerRecortes(m, pr);
        // Los nuevos que la IA marcó para foto se suman a las fotos para hacer
        if (conFoto.length && fotosOk()) {
          const fp = m.p.fotos;
          if (!fp) m.p.fotos = { estado: "nueva", idea: "", filas: filasFoto(conFoto, 0) };
          else if (fp.estado === "nueva") fp.filas.push(...filasFoto(conFoto.filter((id) => !fp.filas.some((f) => f.id === id)), fp.filas.filter((f) => f.sel).length));
        }
        repintar(m);
      });
      contar();
      const n = pr.filas.length;
      return h("div", { class: "asis-prop" },
        h("div", { class: "asis-prop-cab" }, h("b", {}, n === 1 ? "1 " + item + " para agregar" : n + " " + items_ + " para agregar")),
        h("div", { class: "ia-sugerencias" }, filas),
        ...[
          caben < n ? h("p", { class: "banda ambar" }, caben === 1 ? "Solo cabe 1 más en tu lista." : "Solo caben " + caben + " más en tu lista.") : null,
          conFotos ? h("p", { class: "ayuda" }, conFotos === 1 ? "Lleva la foto que sale en lo que mandaste." : conFotos + " llevan la foto que sale en lo que mandaste.") : null,
          sinPrecio ? h("p", { class: "banda ambar" }, sinPrecio === 1 ? "1 no trae precio o lo trae en otra moneda: pónselo después de agregarlo." : sinPrecio + " no traen precio o lo traen en otra moneda: pónselo después de agregarlos.") : null,
          nuevas.length ? h("p", { class: "ayuda" }, (grupoDef ? (nuevas.length === 1 ? "Se crea el grupo " : "Se crean los grupos ") : nuevas.length === 1 ? "Se crea la categoría " : "Se crean las categorías ")
            + nuevas.map((c) => "«" + c + "»").join(", ").replace(/, («[^«]*»)$/, " y $1") + ".") : null,
        ].filter(Boolean),
        h("div", { class: "acciones" }, boton, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { pr.estado = "descartada"; repintar(m); } }, "Ahora no")));
    }

    function tarjetaCambiar(m, pr) {
      if (pr.estado === "hecha") {
        const n = (pr.registro || []).length;
        const t = hecha(pr, "Cambiado", n === 1 ? "Cambiaste 1 " + item + ". Toca Guardar para que se vea en tu página." : "Cambiaste " + n + " " + items_ + ". Toca Guardar para que se vean en tu página.", () => { deshacerCambiar(pr); pr.subidas = null; repintar(m); }, verLista());
        const l = lineaSubidas(pr);
        if (l) t.insertBefore(l, t.lastChild);
        return t;
      }
      if (pr.estado === "descartada") return h("p", { class: "asis-descartada" }, "No hiciste estos cambios.");
      const boton = h("button", { class: "btn btn-chico", type: "button", onclick: () => { aplicarCambiar(pr); repintar(m); if (pr.recortes.length) ponerRecortes(m, pr); } });
      const contar = () => { const n = pr.filas.filter((f) => f.sel).length; boton.textContent = n === 1 ? "Hacer 1 cambio" : "Hacer " + n + " cambios"; boton.disabled = !n; };
      const filas = casillas(pr, pr.filas.map((f) => {
        const it = porId(f.c.id);
        if (!it) return { f, deshabilitada: true, cuerpo: h("span", {}, h("b", {}, "Ya no está en tu lista")) };
        const lineas = [];
        if (f.c.nombre && f.c.nombre !== nombreDe(it)) lineas.push(h("span", { class: "asis-cambio" }, h("span", {}, "Nombre:"), " ", h("s", { "data-no-traducir": "" }, nombreDe(it)), " → ", h("span", { class: "nuevo", "data-no-traducir": "" }, f.c.nombre)));
        if (conPrecio && f.c.precio != null && Number(f.c.precio) !== Number(it[precioClave])) lineas.push(h("span", { class: "asis-cambio" }, h("span", {}, "Precio:"), " ", h("s", {}, dinero(Number(it[precioClave]) || 0)), " → ", h("b", {}, dinero(f.c.precio))));
        if (descClave && f.c.descripcion && f.c.descripcion !== descDe_(it)) lineas.push(h("span", { class: "asis-cambio" }, h("span", {}, "Descripción nueva:"), " ", h("span", { class: "nuevo", "data-no-traducir": "" }, f.c.descripcion)));
        if (f.c.recorte) lineas.push(h("span", { class: "asis-cambio asis-con-foto" }, h("span", {}, fotoDe(it) ? "Foto nueva (reemplaza la que tiene):" : "Foto nueva:"), " ", miniRecorte(m, f.c)));
        return { f, cuerpo: h("span", {}, h("b", { "data-no-traducir": "" }, nombreDe(it)), ...lineas) };
      }), Infinity, contar);
      contar();
      const n = pr.filas.length;
      return h("div", { class: "asis-prop" },
        h("div", { class: "asis-prop-cab" }, h("b", {}, n === 1 ? "1 cambio" : n + " cambios")),
        h("div", { class: "ia-sugerencias" }, filas),
        h("div", { class: "acciones" }, boton, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { pr.estado = "descartada"; repintar(m); } }, "Ahora no")));
    }

    function tarjetaQuitar(m, pr) {
      if (pr.estado === "hecha") {
        const n = (pr.quitados || []).length;
        return hecha(pr, "Quitado", n === 1 ? "Quitaste 1 " + item + ". Toca Guardar para que ya no salga en tu página." : "Quitaste " + n + " " + items_ + ". Toca Guardar para que ya no salgan en tu página.", () => { deshacerQuitar(pr); repintar(m); }, verLista());
      }
      if (pr.estado === "descartada") return h("p", { class: "asis-descartada" }, "No quitaste nada.");
      const boton = h("button", { class: "btn btn-peligro btn-chico", type: "button", onclick: () => { aplicarQuitar(pr); repintar(m); } });
      const contar = () => { const n = pr.filas.filter((f) => f.sel).length; boton.textContent = "Quitar " + n; boton.disabled = !n; };
      const filas = casillas(pr, pr.filas.map((f) => {
        const it = porId(f.id);
        return it ? { f, cuerpo: h("span", {}, h("b", { "data-no-traducir": "" }, nombreDe(it)), conPrecio ? detalle(h("span", { class: "asis-precio" }, dinero(Number(it[precioClave]) || 0))) : null) }
          : { f, deshabilitada: true, cuerpo: h("span", {}, h("b", {}, "Ya no está en tu lista")) };
      }), Infinity, contar);
      contar();
      const n = pr.filas.length;
      return h("div", { class: "asis-prop" },
        h("div", { class: "asis-prop-cab" }, h("b", {}, n === 1 ? "1 " + item + " para quitar" : n + " " + items_ + " para quitar")),
        h("div", { class: "ia-sugerencias" }, filas),
        h("div", { class: "acciones" }, boton, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { pr.estado = "descartada"; repintar(m); } }, "Ahora no")));
    }

    function tarjetaFotos(m, pr) {
      if (pr.estado === "descartada") return h("p", { class: "asis-descartada" }, "No hiciste estas fotos.");
      const c = cupo("foto");
      const listas = pr.filas.filter((f) => f.estado === "lista").length;
      const filas = pr.filas.map((f) => {
        const it = porId(f.id);
        const mini = h("span", { class: "asis-foto-mini" + (f.estado === "haciendo" ? " haciendo" : "") },
          f.estado === "lista" ? h("img", { src: f.local || (EU.miniatura || EU.url)(f.url), alt: "" }) : fotoDe(it) ? h("img", { src: (EU.miniatura || EU.url)(fotoDe(it)), alt: "" }) : null);
        const estado = f.estado === "haciendo" ? h("span", { class: "asis-detalle" }, h("span", {}, "Haciendo la foto"))
          : f.estado === "lista" ? h("span", { class: "asis-detalle" }, h("span", {}, "Lista y puesta en tu " + item))
          : f.estado === "quitada" ? h("span", { class: "asis-detalle" }, h("span", {}, "Quitaste esta foto"))
          : f.estado === "error" ? h("span", { class: "asis-error" }, f.error)
          : fotoDe(it) ? h("span", { class: "asis-detalle" }, h("span", {}, "Reemplaza la foto que tiene")) : null;
        const accion = f.estado === "lista" ? h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => quitarFoto(m, f) }, "Quitar") : null;
        if (pr.estado === "nueva") {
          const cb = h("input", { type: "checkbox", checked: !!f.sel && !!it, disabled: !it });
          cb.addEventListener("change", () => { f.sel = cb.checked; contar(); });
          return h("label", { class: "ia-sugerencia asis-foto-fila" }, cb, mini, h("span", {}, h("b", { "data-no-traducir": "" }, it ? nombreDe(it) : tr("Ya no está en tu lista")), estado));
        }
        return h("div", { class: "asis-foto-fila hecha" }, mini, h("span", {}, h("b", { "data-no-traducir": "" }, it ? nombreDe(it) : ""), estado), accion);
      });
      if (pr.estado !== "nueva") {
        const hecho = pr.estado === "hecha";
        const fallas = hecho && pr.filas.some((f) => f.estado === "error") && c.quedan > 0;
        return h("div", { class: "asis-prop" + (hecho ? " hecha" : "") },
          hecho && listas
            ? h("div", { class: "asis-hecho" }, selloDe(pr, listas === 1 ? "Foto lista" : "Fotos listas"),
                h("p", {}, listas === 1 ? "1 foto puesta. Toca Guardar para que se vea en tu página." : listas + " fotos puestas. Toca Guardar para que se vean en tu página."))
            : h("div", { class: "asis-prop-cab" }, h("b", {}, hecho ? "No salieron las fotos" : "Haciendo las fotos"), h("span", { class: "ia-saldo", "data-cupo": "foto" }, A.textoCupo(op.ia.saldo(), "foto"))),
          h("div", { class: "asis-fotos-lista" }, filas),
          h("p", { class: "ayuda" }, "Son fotos de muestra hechas con IA. Si tienes la foto real de tu " + item + ", úsala: tus clientes confían más."),
          hecho && (listas || fallas) ? h("div", { class: "acciones" },
            fallas ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => hacerFotos(m, pr) }, "Volver a intentar") : null,
            listas ? verLista() : null) : null);
      }
      const boton = h("button", { class: "btn btn-chico btn-ia", type: "button" }, h("span", { class: "ia-ico", html: A.ICONO_IA }), h("span", {}));
      const contar = () => {
        const n = pr.filas.filter((f) => f.sel && porId(f.id)).length;
        boton.lastChild.textContent = n === 1 ? "Hacer 1 foto" : "Hacer " + n + " fotos";
        boton.disabled = !n || E.ocupado;
      };
      const idea = h("input", { class: "entrada", type: "text", maxlength: 200, value: pr.idea || "", placeholder: "Ej: sobre una mesa de madera" });
      idea.addEventListener("input", () => { pr.idea = idea.value; });
      boton.addEventListener("click", () => {
        const n = pr.filas.filter((f) => f.sel && porId(f.id)).length;
        if (c.quedan < n) { EU.aviso(c.quedan === 1 ? "Te queda 1 foto con IA este mes: marca solo una." : c.quedan ? "Te quedan " + c.quedan + " fotos con IA este mes: marca menos." : A.textoCupo(op.ia.saldo(), "foto"), true); return; }
        hacerFotos(m, pr);
      });
      contar();
      const n = pr.filas.length;
      return h("div", { class: "asis-prop" },
        h("div", { class: "asis-prop-cab" }, h("b", {}, n === 1 ? "1 foto para hacer" : n + " fotos para hacer"), h("span", { class: "ia-saldo", "data-cupo": "foto" }, A.textoCupo(op.ia.saldo(), "foto"))),
        h("div", { class: "asis-fotos-lista" }, filas),
        h("label", { class: "asis-idea" }, h("span", { class: "ayuda" }, "Cómo quieres las fotos (opcional)"), idea),
        h("p", { class: "ayuda" }, "Son fotos de muestra hechas con IA. Si tienes la foto real de tu " + item + ", úsala: tus clientes confían más."),
        h("div", { class: "acciones" }, boton, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { pr.estado = "descartada"; repintar(m); } }, "Ahora no")));
    }

    /* El diseño que propone la IA: tema, colores, letra, botones, vista del menú, textura y claro u oscuro.
       Se ve en la vista previa al aplicarlo y se puede deshacer. */
    function tarjetaApariencia(m, pr) {
      const P = op.plantilla || {};
      const O = opcionesApariencia(P);
      const v = pr.v;
      const nombreOp = (k, id) => { const o = (O[k] || []).find((x) => x.id === id); return o ? o.nombre : ""; };
      const MODOS = { claro: "Siempre claro", oscuro: "Siempre oscuro", telefono: "Como el teléfono" };
      const colores = ["principal", "acento", "fondo"].filter((k) => v[k]);
      const quitaColores = v.tema && !colores.length && ["principal", "acento", "fondo"].some((k) => EU.obtener(raiz(), "tema.colores." + k));
      const lineas = [
        v.tema && nombreOp("tema", v.tema) ? ["Tema", nombreOp("tema", v.tema)] : null,
        colores.length ? ["Colores", h("span", { class: "asis-colores" }, colores.map((k) => h("span", { class: "asis-color", title: v[k], style: "background:" + v[k] })))] : null,
        quitaColores ? ["Colores propios", "Se quitan para que se vea el tema"] : null,
        v.fuente && nombreOp("fuente", v.fuente) ? ["Letra de los títulos", nombreOp("fuente", v.fuente)] : null,
        v.botones && nombreOp("botones", v.botones) ? ["Botones", nombreOp("botones", v.botones)] : null,
        v.vista && nombreOp("vista", v.vista) ? ["Cómo se ve el menú", nombreOp("vista", v.vista)] : null,
        v.textura && nombreOp("textura", v.textura) ? ["Textura del fondo", nombreOp("textura", v.textura)] : null,
        v.modo && MODOS[v.modo] ? ["Claro u oscuro", MODOS[v.modo]] : null,
      ].filter(Boolean);
      if (!lineas.length) return null;
      const avisarTema = () => A.cambio({ ruta: "tema.preset", tipo: "temas" });
      if (pr.estado === "hecha") {
        return hecha(pr, "Aplicado", "Cambiaste el diseño. Míralo en la vista previa y toca Guardar para que salga en tu página.", () => {
          EU.poner(raiz(), "tema", pr.antes); avisarTema(); Object.assign(pr, { estado: "nueva" }); repintar(m);
        }, op.irA ? h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => op.irA("apariencia") }, "Ver Apariencia") : null);
      }
      if (pr.estado === "descartada") return h("p", { class: "asis-descartada" }, "No cambiaste el diseño.");
      const aplicar = () => {
        const t = EU.obtener(raiz(), "tema");
        pr.antes = EU.clonar(t && typeof t === "object" ? t : {});
        const val = (x) => (x === NORMAL || x === "telefono" ? "" : x);
        if (v.tema) EU.poner(raiz(), "tema.preset", v.tema);
        if (colores.length) colores.forEach((k) => EU.poner(raiz(), "tema.colores." + k, v[k]));
        else if (quitaColores) EU.poner(raiz(), "tema.colores", {});
        [["fuente", "fuente"], ["botones", "botones"], ["vista", "vista"], ["textura", "textura"], ["modo", "modo"]].forEach(([k, ruta]) => {
          if (v[k] && (k === "modo" ? MODOS[v[k]] : nombreOp(k, v[k]))) EU.poner(raiz(), "tema." + ruta, val(v[k]));
        });
        Object.assign(pr, { estado: "hecha", golpe: true });
        avisarTema();
        repintar(m);
      };
      return h("div", { class: "asis-prop" },
        h("div", { class: "asis-prop-cab" }, h("b", {}, "Diseño para tu página")),
        h("div", { class: "asis-diseno" }, lineas.map(([k, val]) => h("p", { class: "asis-cambio" }, h("span", {}, k + ":"), " ", typeof val === "string" ? h("b", {}, val) : val))),
        h("div", { class: "acciones" },
          h("button", { class: "btn btn-chico", type: "button", onclick: aplicar }, "Aplicar diseño"),
          h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { pr.estado = "descartada"; repintar(m); } }, "Ahora no")));
    }

    return el;
  }

  EU.tiposExtra = EU.tiposExtra || [];
  EU.tiposExtra.push((A) => ({ iaAsistente: () => asistente(A) }));
})();
