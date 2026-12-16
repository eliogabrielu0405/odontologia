/* Plantilla Consultorio: banner con fotos, tratamientos con precios, presupuesto, agenda de citas,
   galería del consultorio con visor, equipo, opiniones y preguntas frecuentes.
   La cita y el presupuesto se envían por WhatsApp: el paciente elige el día y la hora entre las que
   salen del horario de atención, y el consultorio le confirma. Todo lo que escribe el dueño se
   pinta con textContent (nunca se interpreta como código). */
EU.alListo(function (sitio) {
  "use strict";
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {} };
  const c = sitio.c;
  // Títulos que el dueño cambió (panel → Títulos de la página). Si cambió «Tratamientos» (ej. «Servicios»),
  // los botones dicen «Ver servicios», «Agregar más servicios»… El texto del dueño va tal cual, sin traducir.
  const TIT = c.titulos || {};
  const PALABRA = String(TIT.tratEtiqueta == null ? "" : TIT.tratEtiqueta).replace(/\s+/g, " ").trim().slice(0, 40).toLowerCase();
  const conPalabra = (frase) => (PALABRA ? frase.replace("tratamientos", PALABRA) : tr(frase));
  const $ = (id) => document.getElementById(id);
  const usd = EU.usd;
  // Si el dueño cambió la palabra «cita» (ej. «asesoría»), los textos de la página la usan en su lugar.
  // Solo con la página en español (en otros idiomas sale la traducción de «cita»). Mejor una palabra femenina: reunión, consulta, sesión…
  const CITA_P = (EU.idioma || "es") !== "es" ? "" : String(TIT.cita == null ? "" : TIT.cita).replace(/[^\p{L} ]/gu, "").replace(/\s+/g, " ").trim().slice(0, 30).toLowerCase();
  const RE_CITA = /\b([Cc])ita(s?)\b/g;
  const conCita = (s) => (CITA_P ? String(s).replace(RE_CITA, (_, C, pl) => (C === "C" ? CITA_P[0].toUpperCase() + CITA_P.slice(1) : CITA_P) + (pl ? "s" : "")) : s);
  const tr = (s) => (CITA_P && RE_CITA.test(s) ? (RE_CITA.lastIndex = 0, conCita(s)) : (EU.t ? EU.t(s) : s));
  if (CITA_P) {
    // Los textos fijos de la página (botones «Agendar cita», títulos…)
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (RE_CITA.test(n.nodeValue)) { RE_CITA.lastIndex = 0; n.nodeValue = conCita(n.nodeValue); }
    document.querySelectorAll("[aria-label]").forEach((el) => { el.setAttribute("aria-label", conCita(el.getAttribute("aria-label"))); });
    document.title = conCita(document.title);
  }
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const sinMovimiento = () => EU.reducido || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LOCALE = (EU.idiomaInfo && EU.idiomaInfo.locale) || "es-VE";
  try { history.scrollRestoration = "manual"; } catch (_) { /* nada */ }

  textosPropios();

  /* ───────── Construir HTML sin innerHTML ───────── */
  const aplanar = (x, out) => { if (Array.isArray(x)) x.forEach((y) => aplanar(y, out)); else if (x != null && x !== false && x !== "") out.push(x); return out; };
  function poner(el, ...hijos) { aplanar(hijos, []).forEach((x) => el.appendChild(x instanceof Node ? x : document.createTextNode(String(x)))); return el; }
  function reemplazar(el, ...hijos) { while (el.firstChild) el.removeChild(el.firstChild); return poner(el, ...hijos); }
  function h(etiqueta, props, ...hijos) {
    const el = document.createElement(etiqueta);
    Object.keys(props || {}).forEach((k) => {
      const v = props[k];
      if (v == null || v === false) return;
      if (k === "class") el.className = v;
      else if (k.indexOf("on") === 0 && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "dataset") Object.assign(el.dataset, v);
      else if (k in el && typeof v !== "string") el[k] = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    return poner(el, hijos);
  }

  /* Íconos: trazos propios y de Lucide (licencia ISC). Son textos fijos del código, nunca datos de clientes. */
  const DIENTE = '<path d="M7.2 3C5 3 3.6 4.8 3.6 7.2c0 2 .8 3.2 1.3 5 .5 1.9.6 4.3 1.2 6.4.4 1.4 1 2.4 1.9 2.4 1.5 0 1.3-4.6 4-4.6s2.5 4.6 4 4.6c.9 0 1.5-1 1.9-2.4.6-2.1.7-4.5 1.2-6.4.5-1.8 1.3-3 1.3-5C20.4 4.8 19 3 16.8 3 15 3 14 4 12 4S9 3 7.2 3Z"/>';
  const TRAZOS = {
    diente: DIENTE,
    limpieza: '<path d="M4 20 14.5 9.5"/><rect x="13" y="3" width="8" height="5" rx="1.5" transform="rotate(45 17 5.5)"/><path d="M15.5 2.8v-1M18 3.5l.6-.8M19.8 5.4l.9-.4"/>',
    brillo: DIENTE + '<path d="M19 1.5v3M17.5 3h3"/>',
    resina: DIENTE + '<circle cx="12" cy="9.5" r="2.4"/>',
    brackets: '<rect x="2.5" y="8" width="5" height="8" rx="1.5"/><rect x="9.5" y="8" width="5" height="8" rx="1.5"/><rect x="16.5" y="8" width="5" height="8" rx="1.5"/><path d="M1.5 12h21"/>',
    implante: '<path d="M7 3h10c0 3-1 5-5 5S7 6 7 3Z"/><path d="M9 10h6M9.5 13h5M10 16h4M10.5 19h3M12 8v14"/>',
    corona: '<path d="M4 9 7 5l5 4 5-4 3 4-2 9H6Z"/><path d="M6 18h12v2.5H6z"/>',
    conducto: DIENTE + '<path d="M10.5 9v8M13.5 9v8"/>',
    extraccion: '<path d="M8 3c0 5 1 8 4 10 3-2 4-5 4-10"/><path d="M12 13v8M9 21h6"/>',
    ninos: DIENTE + '<path d="M9.5 9v.5M14.5 9v.5M9.5 12.5c1.4 1.3 3.6 1.3 5 0"/>',
    protesis: '<path d="M3 9c0 6 4 10 9 10s9-4 9-10"/><path d="M3 9c3 2 6 3 9 3s6-1 9-3"/><path d="M8 11.5v3M12 12v3.5M16 11.5v3"/>',
    encias: '<path d="M3 8c3 3 6 4 9 4s6-1 9-4"/><path d="M5 10.5c0 4 1.5 7 3 7s2-3 4-3 2.5 3 4 3 3-3 3-7"/>',
    radiografia: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 8.5c-1.3 0-2 1-2 2.3 0 2.3 1.2 2.7 1.5 5.7.1.8.4 1 .8 1 .9 0 .5-2.8 2.7-2.8s1.8 2.8 2.7 2.8c.4 0 .7-.2.8-1 .3-3 1.5-3.4 1.5-5.7 0-1.3-.7-2.3-2-2.3-1.1 0-1.6.6-3 .6s-1.9-.6-3-.6Z"/>',
    escudo: '<path d="M12 2.5 4 5.5v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10v-6Z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    urgencia: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7.5v9M7.5 12h9"/>',
    calendario: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    menos: '<path d="M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    izq: '<path d="m15 18-6-6 6-6"/>',
    der: '<path d="m9 18 6-6-6-6"/>',
    lista: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.5"/>',
    estrella: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9Z"/>',
    usuario: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  };
  const icono = (n, extra) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("class", "svg" + (extra ? " " + extra : ""));
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = TRAZOS[n] || TRAZOS.diente;
    return s;
  };

  /* ───────── Datos ───────── */
  const CATS = (c.catalogo && c.catalogo.categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 40));
  const TRATS = (c.catalogo && c.catalogo.productos || []).filter((t) => t && t.id && limpiar(t.nombre, 80) && CATS.some((k) => k.id === t.cat));
  const DOCS = (c.equipo && c.equipo.doctores || []).filter((d) => d && d.id && limpiar(d.nombre, 60));
  const CITA = Object.assign({ activa: true, intervalo: 30, anticipacion: 2, dias: 21, descansoDesde: "", descansoHasta: "", cedula: true, nota: "" }, c.citas || {});
  const PRESU = Object.assign({ activo: true, nota: "", financiamiento: "" }, c.presupuesto || {});
  const PORTADA = Object.assign({ etiqueta: "", nota: "", cambiar: true, fotos: [], datos: [] }, c.portada || {});
  const buscar = (id) => TRATS.find((t) => t.id === id);
  const precio = (t) => Math.max(0, Number(t && t.precio) || 0);
  const nombreCat = (id) => (CATS.find((k) => k.id === id) || {}).nombre || "";
  const iniciales = (n) => limpiar(n, 60).replace(/^(dra?|lic|od)\.?\s+/i, "").split(" ").filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
  const presupuesto = new Map(); // id del tratamiento → cantidad

  /* ───────── Cabecera ───────── */
  const logo = (EU.miniatura || EU.url)(c.negocio.logo);
  reemplazar($("marca"),
    logo ? h("img", { class: "marca-logo", src: logo, alt: "", "data-eu-logo": "" }) : h("span", { class: "marca-ico", "aria-hidden": "true" }, icono("diente")),
    h("span", { class: "marca-txt" }, h("b", null, sitio.nombre), h("span", null, limpiar(PORTADA.etiqueta, 40) || tr("Consultorio odontológico"))));
  const cab = $("cabecera");
  const sombraCab = () => cab.classList.toggle("con-sombra", scrollY > 8);
  addEventListener("scroll", sombraCab, { passive: true });
  sombraCab();

  /* ───────── Banner ───────── */
  const fotosBanner = (PORTADA.fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 6);
  let fotoActual = 0, temporizador = null;
  fotosBanner.forEach((u, i) => {
    $("banner-fotos").appendChild(h("img", { class: "banner-foto" + (i === 0 ? " activa" : ""), src: u, alt: "", loading: i === 0 ? "eager" : "lazy", fetchpriority: i === 0 ? "high" : null, decoding: "async" }));
  });
  function mostrarFoto(i) {
    const fotos = $("banner-fotos").children;
    if (!fotos.length) return;
    fotoActual = (i + fotos.length) % fotos.length;
    [...fotos].forEach((f, k) => f.classList.toggle("activa", k === fotoActual));
    [...$("banner-puntos").children].forEach((b, k) => b.setAttribute("aria-current", String(k === fotoActual)));
  }
  function reiniciarTiempo() {
    clearInterval(temporizador);
    if (fotosBanner.length > 1 && PORTADA.cambiar !== false && !sinMovimiento()) temporizador = setInterval(() => { if (!document.hidden) mostrarFoto(fotoActual + 1); }, 5500);
  }
  if (fotosBanner.length > 1) {
    fotosBanner.forEach((_, i) => $("banner-puntos").appendChild(h("button", { type: "button", "aria-label": tr("Foto") + " " + (i + 1), "aria-current": String(i === 0), onclick: () => { mostrarFoto(i); reiniciarTiempo(); } })));
    // Deslizar con el dedo para cambiar de foto
    let x0 = null;
    const banner = $("inicio");
    banner.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    banner.addEventListener("touchend", (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) { mostrarFoto(fotoActual + (dx < 0 ? 1 : -1)); reiniciarTiempo(); }
    }, { passive: true });
    reiniciarTiempo();
  }
  const est = EU.estado();
  reemplazar($("pildoras"),
    h("span", { class: "pildora" + (est.abierto ? "" : " cerrado") }, h("span", { class: "punto", "aria-hidden": "true" }), est.abierto ? tr("Abierto ahora") : est.texto),
    limpiar(PORTADA.nota, 60) ? h("span", { class: "pildora nota" }, limpiar(PORTADA.nota, 60)) : null);
  $("etiqueta").textContent = limpiar(PORTADA.etiqueta, 40);
  $("etiqueta").hidden = !limpiar(PORTADA.etiqueta, 40);
  $("nombre").textContent = sitio.nombre;
  $("eslogan").textContent = limpiar(c.negocio.eslogan, 80);
  $("eslogan").hidden = !limpiar(c.negocio.eslogan, 80);
  $("descripcion").textContent = limpiar(c.negocio.descripcion, 260);
  $("descripcion").hidden = !limpiar(c.negocio.descripcion, 260);

  /* Datos de confianza */
  const datos = (PORTADA.datos || []).filter((p) => Array.isArray(p) && limpiar(p[0], 12) && limpiar(p[1], 40)).slice(0, 4);
  if (datos.length) {
    $("confianza").hidden = false;
    $("datos").style.setProperty("--n", datos.length);
    reemplazar($("datos"), datos.map((p) => h("div", { class: "dato" }, h("b", null, limpiar(p[0], 12)), h("span", null, limpiar(p[1], 40)))));
  }

  /* ───────── Tratamientos ───────── */
  let filtro = "";
  const conTrats = CATS.filter((k) => TRATS.some((t) => t.cat === k.id));
  function pintarChips() {
    if (conTrats.length < 2) { $("chips").hidden = true; return; }
    reemplazar($("chips"), [{ id: "", nombre: tr("Todos") }].concat(conTrats).map((k) =>
      h("button", { class: "chip", type: "button", "aria-pressed": String(filtro === k.id), onclick: () => { filtro = k.id; pintarChips(); pintarTrats(); } }, k.nombre)));
  }
  function precioHTML(t, conBs) {
    return h("div", { class: "precio" },
      t.desde ? h("small", null, tr("Desde")) : null,
      h("b", null, usd(precio(t))), limpiar(t.unidad, 24) ? h("span", { class: "unidad" }, limpiar(t.unidad, 24)) : null,
      conBs && EU.tasa() > 0 ? h("span", { class: "bs" }, EU.bs(precio(t))) : null);
  }
  function botonPresu(t) {
    const dentro = presupuesto.has(t.id);
    return h("button", { class: "btn-ico", type: "button", "aria-pressed": String(dentro), "data-presu": t.id,
      "aria-label": dentro ? tr("Quitar del presupuesto") : tr("Agregar al presupuesto"), title: dentro ? tr("Quitar del presupuesto") : tr("Agregar al presupuesto"),
      onclick: () => alternarPresu(t.id) }, icono(dentro ? "check" : "mas"));
  }
  function tarjeta(t) {
    const foto = (EU.miniatura || EU.url)(t.foto);
    const dur = Math.round(Number(t.duracion) || 0);
    return h("article", { class: "trat", "data-eu-producto": "" },
      foto ? h("img", { class: "trat-foto", src: foto, alt: "", loading: "lazy" }) : null,
      foto && t.destacado ? h("span", { class: "marca-top marca-foto" }, tr("Más pedido")) : null,
      h("div", { class: "trat-cuerpo" },
        t.destacado ? h("span", { class: "marca-top" }, tr("Más pedido")) : null,
        h("div", { class: "trat-arriba" },
          foto ? null : h("span", { class: "trat-ico" }, icono(t.icono)),
          h("div", null, h("h3", null, t.nombre),
            h("div", { class: "meta" }, dur > 0 ? h("span", null, icono("reloj"), dur + " min") : null, h("span", null, nombreCat(t.cat))))),
        limpiar(t.desc, 260) ? h("p", { class: "desc" }, limpiar(t.desc, 260)) : null,
        h("div", { class: "trat-pie" }, precioHTML(t, true),
          h("div", { class: "trat-acc" },
            PRESU.activo !== false ? botonPresu(t) : null,
            h("button", { class: "boton chico", type: "button", onclick: () => abrirCita({ trat: t.id }) }, tr("Agendar"))))));
  }
  function pintarTrats() {
    const lista = TRATS.filter((t) => !filtro || t.cat === filtro);
    const orden = lista.filter((t) => t.destacado).concat(lista.filter((t) => !t.destacado));
    reemplazar($("lista-trat"), orden.length ? orden.map(tarjeta) : h("p", { class: "vacio" }, conPalabra("Pronto publicaremos nuestros tratamientos.")));
    if (EU.revelar) EU.revelar($("lista-trat"));
  }
  if (PRESU.activo === false) $("sub-trat").textContent = tr("Mira los precios y agenda tu cita en un minuto.");

  /* ───────── Galería y visor ───────── */
  const fotosCons = (c.consultorio && c.consultorio.fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 16);
  if (fotosCons.length) {
    $("consultorio").hidden = false;
    if (limpiar(c.consultorio.titulo, 40)) $("t-cons").textContent = limpiar(c.consultorio.titulo, 40);
    const visibles = fotosCons.slice(0, 6);
    reemplazar($("galeria"), visibles.map((u, i) => h("button", { type: "button", "aria-label": tr("Ver foto") + " " + (i + 1), onclick: () => abrirVisor(i) },
      h("img", { src: i === 0 ? u : (EU.miniatura || EU.url)(u), alt: "", loading: "lazy" }),
      i === visibles.length - 1 && fotosCons.length > visibles.length ? h("span", { class: "mas" }, "+" + (fotosCons.length - visibles.length)) : null)));
  } else $("nav-consultorio").hidden = true;

  let visor = null, visorI = 0;
  function abrirVisor(i) {
    visorI = i;
    const img = h("img", { alt: "" });
    const cuenta = h("span", { "aria-live": "polite" });
    const ir = (d) => { visorI = (visorI + d + fotosCons.length) % fotosCons.length; pintar(); };
    const pintar = () => { img.src = fotosCons[visorI]; cuenta.textContent = (visorI + 1) + " / " + fotosCons.length; };
    const cuerpo = h("div", { class: "visor-cuerpo" }, img,
      fotosCons.length > 1 ? h("button", { class: "flecha izq", type: "button", "aria-label": tr("Foto anterior"), onclick: () => ir(-1) }, icono("izq")) : null,
      fotosCons.length > 1 ? h("button", { class: "flecha der", type: "button", "aria-label": tr("Foto siguiente"), onclick: () => ir(1) }, icono("der")) : null);
    let x0 = null;
    cuerpo.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    cuerpo.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1); }, { passive: true });
    cuerpo.addEventListener("click", (e) => { if (e.target === cuerpo) cerrarVisor(); });
    visor = h("div", { class: "visor", role: "dialog", "aria-modal": "true", "aria-label": tr("Fotos del consultorio") },
      h("div", { class: "visor-cab" }, cuenta, h("button", { class: "cerrar-v", type: "button", "aria-label": tr("Cerrar"), onclick: () => cerrarVisor() }, icono("x"))),
      cuerpo);
    visor._ir = ir;
    document.body.appendChild(visor);
    document.body.style.overflow = "hidden";
    pintar();
    visor.querySelector(".cerrar-v").focus();
    entrarHistorial();
  }
  function cerrarVisor(desdeAtras) {
    if (!visor) return;
    visor.remove(); visor = null;
    if (!hojaAbierta) document.body.style.overflow = "";
    if (!desdeAtras) salirHistorial();
  }

  /* ───────── Equipo, opiniones y preguntas ───────── */
  if (DOCS.length) {
    $("equipo").hidden = false;
    $("lista-equipo").classList.toggle("tres", DOCS.length >= 3);
    reemplazar($("lista-equipo"), DOCS.map((d) => {
      const f = (EU.miniatura || EU.url)(d.foto);
      return h("article", { class: "doctor" },
        f ? h("img", { class: "doctor-foto", src: f, alt: d.nombre, loading: "lazy" }) : h("span", { class: "doctor-ini", "aria-hidden": "true" }, iniciales(d.nombre)),
        h("div", null,
          h("h3", null, d.nombre),
          limpiar(d.cargo, 60) ? h("p", { class: "cargo" }, limpiar(d.cargo, 60)) : null,
          limpiar(d.credenciales, 80) ? h("span", { class: "cred" }, limpiar(d.credenciales, 80)) : null,
          limpiar(d.desc, 280) ? h("p", { class: "bio" }, limpiar(d.desc, 280)) : null,
          DOCS.length > 1 && CITA.activa !== false ? h("button", { class: "boton sec chico", type: "button", onclick: () => abrirCita({ doc: d.id }) }, tr("Agendar con") + " " + d.nombre) : null));
    }));
  } else $("nav-equipo").hidden = true;

  const opiniones = (c.opiniones || []).filter((o) => o && limpiar(o.nombre, 40) && limpiar(o.desc, 300));
  if (opiniones.length) {
    $("opiniones").hidden = false;
    reemplazar($("lista-opiniones"), opiniones.map((o) => {
      const n = Math.max(1, Math.min(5, Math.round(Number(o.estrellas) || 5)));
      return h("figure", { class: "opinion" },
        h("div", { class: "estrellas", role: "img", "aria-label": n + " / 5" }, [1, 2, 3, 4, 5].map((k) => icono("estrella", k > n ? "apagada" : ""))),
        h("blockquote", null, "“" + limpiar(o.desc, 300) + "”"),
        h("figcaption", { class: "quien" }, h("span", { class: "avatar", "aria-hidden": "true" }, iniciales(o.nombre) || "★"),
          h("span", null, h("b", null, limpiar(o.nombre, 40)), limpiar(o.tratamiento, 40) ? h("span", null, limpiar(o.tratamiento, 40)) : null)));
    }));
  }
  const preguntas = (c.preguntas || []).filter((p) => p && limpiar(p.nombre, 120) && limpiar(p.desc, 420));
  if (preguntas.length) {
    $("preguntas").hidden = false;
    reemplazar($("lista-preguntas"), preguntas.map((p) => h("details", null, h("summary", null, h("span", null, limpiar(p.nombre, 120)), icono("mas")), h("p", null, limpiar(p.desc, 420)))));
  }

  /* ───────── Información y pie ───────── */
  $("info").innerHTML = EU.htmlInfo({ titulo: limpiar((c.titulos || {}).contacto, 50) || "El consultorio" }); // EU.htmlInfo escapa todo lo del dueño

  /* ───────── Títulos que el dueño cambió (Títulos de la página). Vacío = el de la plantilla ───────── */
  [["ey-trat", "tratEtiqueta", 40], ["nav-trat", "tratEtiqueta", 40], ["nav-consultorio", "navCons", 24], ["t-trat", "trat", 70], ["sub-trat", "tratSub", 160],
    ["ey-cons", "consEtiqueta", 40], ["sub-cons", "consSub", 160],
    ["ey-equipo", "equipoEtiqueta", 40], ["t-equipo", "equipo", 70],
    ["ey-op", "opEtiqueta", 40], ["t-op", "op", 70],
    ["ey-preg", "pregEtiqueta", 40], ["t-preg", "preg", 70],
    ["t-llamado", "llamado", 70], ["llamado-txt", "llamadoSub", 160],
    ["t-info", "contacto", 50]].forEach(([id, clave, max]) => {
    const v = limpiar(TIT[clave], max);
    if (v && $(id)) { $(id).textContent = v; }
  });
  const dir = [c.negocio.direccion, c.negocio.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  reemplazar($("pie"), h("b", null, sitio.nombre), dir ? h("br") : null, dir, EU.tasa() > 0 ? [h("br"), tr("Tasa del día") + ": Bs " + EU.fmtBs.format(EU.tasa())] : null);

  /* ───────── Hojas: abrir, cerrar y el botón Atrás del teléfono ───────── */
  let hojaAbierta = null, entradas = 0, ultimoFoco = null;
  function entrarHistorial() { if (EU.enPanel) return; try { history.pushState({ euHoja: true }, ""); entradas++; } catch (_) { /* nada */ } }
  function salirHistorial() { if (entradas > 0) { entradas--; ignorarPop++; history.back(); } }
  let ignorarPop = 0;
  addEventListener("popstate", () => {
    if (ignorarPop) { ignorarPop--; return; }
    if (entradas > 0) entradas--;
    if (visor) cerrarVisor(true);
    else if (hojaAbierta) cerrarHoja(true);
  });
  function abrirHoja(id) {
    const hoja = $(id);
    if (hojaAbierta === hoja) return;
    const cambio = !!hojaAbierta;
    if (hojaAbierta) { hojaAbierta.classList.remove("abierta"); hojaAbierta.hidden = true; }
    else { ultimoFoco = document.activeElement; entrarHistorial(); }
    hojaAbierta = hoja;
    $("velo").hidden = false;
    hoja.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => { $("velo").classList.add("abierto"); hoja.classList.add("abierta"); });
    hoja.querySelector(".hoja-cuerpo").scrollTop = 0;
    setTimeout(() => { const f = hoja.querySelector(".cerrar"); if (f && !cambio) f.focus({ preventScroll: true }); }, 60);
  }
  function cerrarHoja(desdeAtras) {
    const hoja = hojaAbierta;
    if (!hoja) return;
    hojaAbierta = null;
    hoja.classList.remove("abierta");
    $("velo").classList.remove("abierto");
    setTimeout(() => { if (hojaAbierta !== hoja) hoja.hidden = true; if (!hojaAbierta) $("velo").hidden = true; }, sinMovimiento() ? 0 : 280);
    if (!visor) document.body.style.overflow = "";
    if (!desdeAtras) salirHistorial();
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll: true });
  }
  $("velo").addEventListener("click", () => cerrarHoja());
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-cerrar]")) { cerrarHoja(); return; }
    const ag = e.target.closest("[data-agendar]");
    if (ag) abrirCita({});
  });
  document.addEventListener("keydown", (e) => {
    if (visor) {
      if (e.key === "Escape") cerrarVisor();
      else if (e.key === "ArrowLeft") visor._ir(-1);
      else if (e.key === "ArrowRight") visor._ir(1);
      return;
    }
    if (e.key === "Escape" && hojaAbierta) cerrarHoja();
  });

  let toastT;
  function avisar(t) {
    const el = $("toast");
    el.textContent = tr(t); el.hidden = false;
    el.classList.toggle("arriba", !!hojaAbierta);
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.hidden = true; }, 2200);
  }

  /* ───────── Datos guardados del paciente ───────── */
  const CLAVE = "eu:paciente:" + (sitio.slug || "demo-consultorio");
  const guardado = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (_) { return {}; } };
  const guardar = (d) => { if (EU.enPanel) return; try { localStorage.setItem(CLAVE, JSON.stringify(Object.assign(guardado(), d))); } catch (_) { /* sin almacenamiento */ } };

  /* ───────── Agenda: días y horas disponibles ───────── */
  const aMin = (x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(x || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const textoHora = (m) => EU.hora(String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
  const claveDia = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const desdeClave = (k) => { const [a, m, d] = k.split("-").map(Number); return new Date(a, m - 1, d); };
  function horarioDe(dia) {
    const H = c.negocio.horario || {};
    const v = H[dia] || H[String(dia)];
    return Array.isArray(v) && v[0] && v[1] ? v : null;
  }
  const CUPO = Math.max(1, DOCS.length); // un turno por doctor a la vez
  const pasoCitas = () => Math.max(10, Math.min(240, Number(CITA.intervalo) || 30));
  // Cuánto ocupa la cita: la duración del tratamiento elegido o, si no tiene, un turno
  const duracionCita = () => { const t = buscar(cita.trat); const d = t ? Math.round(Number(t.duracion) || 0) : 0; return Math.max(pasoCitas(), Math.min(480, d || 0)); };
  function horasDe(fecha) {
    const v = horarioDe(fecha.getDay());
    if (!v) return [];
    if (claveDia(fecha) === EU.hoyISO() && c.hoy && c.hoy.cerrado) return [];
    const a = aMin(v[0]);
    let z = aMin(v[1]);
    if (a == null || z == null) return [];
    if (z <= a) z = 24 * 60; // si cierra después de medianoche, las citas llegan hasta las 12
    const paso = pasoCitas(), dur = duracionCita();
    const dd = aMin(CITA.descansoDesde), dh = aMin(CITA.descansoHasta);
    const conDescanso = dd != null && dh != null && dh > dd;
    const limite = Date.now() + Math.max(0, Number(CITA.anticipacion) || 0) * 3600000;
    const out = [];
    for (let m = a; m + dur <= z; m += paso) {
      if (conDescanso && m < dh && m + dur > dd) continue;
      const t = EU.instante(claveDia(fecha), m); // la hora del negocio, no la del teléfono
      if (t < limite) continue;
      out.push({ m, libre: !EU.agenda || EU.agenda.libre(t, t + dur * 60000, cita.doc, CUPO) });
    }
    return out;
  }
  function diasDisponibles() {
    const n = Math.max(3, Math.min(90, Math.round(Number(CITA.dias) || 21)));
    const hoy = desdeClave(EU.hoyISO()); // hoy donde está el negocio
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
      const horas = horasDe(d);
      return { fecha: d, clave: claveDia(d), horas, libres: horas.filter((x) => x.libre).length };
    });
  }

  /* ───────── Hoja de la cita ───────── */
  const cita = { trat: "", doc: "", dia: "", hora: null, primera: "", enviada: false };
  const fmt = (o, loc) => new Intl.DateTimeFormat(loc || LOCALE, o);
  const nombreTrat = (id) => (id === "urgencia" ? "Urgencia (tengo dolor)" : id === "otro" ? "Otro motivo" : id === "presupuesto" ? "Evaluación para mi presupuesto" : (buscar(id) || {}).nombre || "");
  let refsCita = {};
  $("cita-cuerpo").addEventListener("input", () => armarEnlaceCita());

  function abrirCita(opc) {
    if (CITA.activa === false) {
      const u = EU.wa(conCita("Hola, quisiera agendar una cita en ") + sitio.nombre + ".");
      if (EU.enPanel) { avisar("En la vista previa no se envían mensajes."); return; }
      window.open(u, "_blank", "noopener");
      return;
    }
    cita.enviada = false;
    if (opc.trat) cita.trat = opc.trat;
    if (opc.doc) cita.doc = opc.doc;
    if (opc.nota != null) cita.notaExtra = opc.nota; else delete cita.notaExtra;
    pintarCita();
    abrirHoja("hoja-cita");
    if (EU.agenda && EU.agenda.activa) EU.agenda.cargar(CITA.dias).then(() => pintarDias());
  }

  function pintarCita() {
    const dias = diasDisponibles();
    if (!dias.some((d) => d.clave === cita.dia && d.libres)) { const p = dias.find((d) => d.libres); cita.dia = p ? p.clave : ""; cita.hora = null; }
    const g = guardado(), recordado = memoria.datos ? memoria.datos() : {};

    // 1. Motivo
    const sel = h("select", { class: "entrada", id: "c-trat", onchange: () => { cita.trat = sel.value; sel.classList.remove("error"); pintarDias(); } },
      h("option", { value: "" }, tr("Elige el motivo de tu cita")),
      presupuesto.size ? h("option", { value: "presupuesto" }, tr("Evaluación para mi presupuesto")) : null,
      conTrats.map((k) => h("optgroup", { label: k.nombre }, TRATS.filter((t) => t.cat === k.id).map((t) => h("option", { value: t.id }, t.nombre)))),
      h("optgroup", { label: tr("Otros") }, h("option", { value: "urgencia" }, tr("Urgencia (tengo dolor)")), h("option", { value: "otro" }, tr("Otro motivo"))));
    sel.value = cita.trat;
    if (sel.value !== cita.trat) cita.trat = "";

    // 2. Doctor
    const docs = DOCS.length > 1 ? h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, "2"), tr("¿Con quién?")),
      h("div", { class: "segmento", id: "c-docs", role: "group", "aria-label": tr("¿Con quién?") },
        [{ id: "", nombre: tr("Con quien esté disponible") }].concat(DOCS).map((d) => h("button", { class: "opcion", type: "button", "aria-pressed": String(cita.doc === d.id),
          onclick: (e) => { cita.doc = d.id; e.currentTarget.parentNode.querySelectorAll(".opcion").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); pintarDias(); } },
          d.foto && EU.url(d.foto) ? h("img", { src: (EU.miniatura || EU.url)(d.foto), alt: "" }) : null, d.nombre)))) : null;
    if (!DOCS.some((d) => d.id === cita.doc)) cita.doc = "";
    let n = DOCS.length > 1 ? 3 : 2;

    // 3. Día y 4. hora
    refsCita.mes = h("p", { class: "mes", "aria-live": "polite" });
    refsCita.dias = h("div", { class: "dias", role: "group", "aria-label": tr("Elige el día") });
    refsCita.horas = h("div", null);
    const pasoDia = h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr("Elige el día")), refsCita.mes, refsCita.dias);
    const pasoHora = h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr("Elige la hora")), refsCita.horas);

    // 5. Datos del paciente
    refsCita.nombre = h("input", { class: "entrada", id: "c-nombre", type: "text", autocomplete: "name", maxlength: 80, placeholder: tr("Nombre y apellido"), value: g.nombre || recordado.nombre || "" });
    // El teléfono y el documento de identidad como se usan en el país del consultorio (EU.pais)
    refsCita.telefono = h("input", { class: "entrada", id: "c-telefono", type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 20, placeholder: tr("Ej: " + EU.pais.ejemploTel), value: g.telefono || "" });
    refsCita.cedula = CITA.cedula !== false ? h("input", { class: "entrada", id: "c-cedula", type: "text", inputmode: EU.pais.docNumerico ? "numeric" : "text", autocomplete: "off",
      maxlength: EU.pais.docNumerico ? 12 : 20, placeholder: tr("Ej: " + EU.pais.docEjemplo), value: g.cedula || "" }) : null;
    refsCita.nota = h("textarea", { class: "entrada", id: "c-nota", maxlength: 300, placeholder: tr("Ej: me duele una muela del lado derecho") });
    if (cita.notaExtra) refsCita.nota.value = cita.notaExtra;
    const primera = h("div", { class: "segmento", role: "group", "aria-label": tr("¿Es tu primera vez con nosotros?") },
      [["si", "Sí"], ["no", "No"]].map(([v, t]) => h("button", { class: "opcion", type: "button", "aria-pressed": String(cita.primera === v),
        onclick: (e) => { cita.primera = v; e.currentTarget.parentNode.querySelectorAll(".opcion").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); } }, tr(t))));
    [refsCita.nombre, refsCita.telefono, refsCita.cedula].forEach((el) => el && el.addEventListener("input", () => { el.classList.remove("error"); ocultarError(); }));

    refsCita.resumen = h("div", null);
    reemplazar($("cita-cuerpo"),
      h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, "1"), h("label", { for: "c-trat" }, tr("¿Qué necesitas?"))), sel),
      docs, pasoDia, pasoHora,
      h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr("Tus datos")),
        h("div", { class: "campo" }, h("label", { for: "c-nombre" }, tr("Nombre del paciente")), refsCita.nombre),
        h("div", { class: "campo" }, h("label", { for: "c-telefono" }, tr("Teléfono (WhatsApp)")), refsCita.telefono),
        refsCita.cedula ? h("div", { class: "campo" }, h("label", { for: "c-cedula" }, tr(EU.pais.documento)), refsCita.cedula) : null,
        h("div", { class: "campo" }, h("span", { class: "lb" }, tr("¿Es tu primera vez con nosotros?")), primera),
        h("div", { class: "campo" }, h("label", { for: "c-nota" }, tr("Nota para el doctor"), " ", h("span", { class: "opc" }, tr("(opcional)"))), refsCita.nota)),
      refsCita.resumen);
    refsCita.error = h("p", { class: "error-hoja", role: "alert", hidden: true });
    refsCita.enviar = h("a", { class: "boton wa ancho", href: "https://wa.me/" + EU.whatsapp(), target: "_blank", rel: "noopener", "data-eu-boton": "", onclick: enviarCita },
      icono("calendario"), tr("Solicitar cita por WhatsApp"));
    refsCita.apartar = h("button", { class: "boton ancho", type: "button", "data-eu-boton": "", onclick: apartarCita }, icono("calendario"), tr("Apartar mi hora"));
    reemplazar($("cita-pie"), refsCita.error, EU.agenda && EU.agenda.activa ? refsCita.apartar : refsCita.enviar);
    pintarDias(dias);
    pintarResumen();
  }
  function pintarDias(dias) {
    if (!refsCita.dias || !refsCita.dias.isConnected) return;
    dias = dias || diasDisponibles();
    if (!dias.some((d) => d.clave === cita.dia && d.libres)) { const p = dias.find((d) => d.libres); cita.dia = p ? p.clave : ""; }
    const dsem = fmt({ weekday: "short" }), dmes = fmt({ month: "short" });
    reemplazar(refsCita.dias, dias.map((d) => h("button", {
      class: "dia", type: "button", disabled: !d.libres, "aria-pressed": String(d.clave === cita.dia),
      "aria-label": fmt({ weekday: "long", day: "numeric", month: "long" }).format(d.fecha) + (d.libres ? "" : ". " + tr("Sin horas disponibles")),
      onclick: () => { cita.dia = d.clave; cita.hora = null; pintarDias(dias); pintarResumen(); },
    }, h("small", null, dsem.format(d.fecha).replace(".", "")), h("b", null, String(d.fecha.getDate())), h("i", null, dmes.format(d.fecha).replace(".", "")))));
    const elegido = dias.find((d) => d.clave === cita.dia);
    refsCita.mes.textContent = elegido ? fmt({ weekday: "long", day: "numeric", month: "long" }).format(elegido.fecha) : "";
    const btn = refsCita.dias.querySelector('[aria-pressed="true"]');
    if (btn) requestAnimationFrame(() => { refsCita.dias.scrollLeft = Math.max(0, btn.offsetLeft - refsCita.dias.offsetLeft - 18); });
    if (elegido && cita.hora != null && !elegido.horas.some((x) => x.m === cita.hora && x.libre)) cita.hora = null;
    pintarHoras(elegido);
    pintarResumen();
  }
  function pintarHoras(d) {
    if (!d) { reemplazar(refsCita.horas, h("p", { class: "sin-horas" }, tr("No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio."))); return; }
    const manana = d.horas.filter((x) => x.m < 12 * 60), tarde = d.horas.filter((x) => x.m >= 12 * 60);
    const grupo = (titulo, lista) => lista.length ? [h("p", { class: "franja-t" }, icono("reloj"), tr(titulo)),
      h("div", { class: "horas", role: "group", "aria-label": tr(titulo) }, lista.map((x) => h("button", { class: "hora" + (x.libre ? "" : " ocupada"), type: "button", disabled: !x.libre,
        "aria-pressed": String(cita.hora === x.m), "aria-label": textoHora(x.m) + (x.libre ? "" : ". " + tr("Ocupada")),
        onclick: (e) => { cita.hora = x.m; refsCita.horas.querySelectorAll(".hora").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); ocultarError(); pintarResumen(); } }, textoHora(x.m))))] : null;
    reemplazar(refsCita.horas, grupo("Mañana", manana), grupo("Tarde", tarde));
  }
  function pintarResumen() {
    if (!refsCita.resumen) return;
    const partes = [];
    if (cita.dia && cita.hora != null) {
      const f = desdeClave(cita.dia);
      partes.push(h("div", { class: "resumen-cita" }, icono("calendario"),
        h("div", null, h("b", null, fmt({ weekday: "long", day: "numeric", month: "long" }).format(f) + " · " + textoHora(cita.hora)),
          cita.trat ? h("span", null, tr(nombreTrat(cita.trat))) : null,
          cita.doc ? h("span", null, (DOCS.find((d) => d.id === cita.doc) || {}).nombre) : null)));
    }
    if (limpiar(CITA.nota, 220)) partes.push(h("p", { class: "nota-cita" }, limpiar(CITA.nota, 220)));
    reemplazar(refsCita.resumen, partes);
    armarEnlaceCita();
  }
  function ocultarError() { if (refsCita.error) refsCita.error.hidden = true; }
  function mensajeCita() {
    const f = cita.dia ? desdeClave(cita.dia) : null;
    const t = buscar(cita.trat);
    const doc = DOCS.find((d) => d.id === cita.doc);
    let m = (CITA_P ? "📅 *" : "🦷 *") + conCita("Solicitud de cita — ") + sitio.nombre + "*\n\n";
    if (cita.apartada) m += "✅ *Ya aparté esta hora en la agenda de la página.*\n\n";
    m += "*Paciente:* " + limpiar(refsCita.nombre.value, 80) + "\n";
    if (limpiar(refsCita.telefono && refsCita.telefono.value, 20)) m += "*Teléfono:* " + limpiar(refsCita.telefono.value, 20) + "\n";
    if (refsCita.cedula && limpiar(refsCita.cedula.value, 20)) m += "*" + EU.pais.documento + ":* " + limpiar(refsCita.cedula.value, 20) + "\n";
    if (cita.primera) m += "*Primera vez:* " + (cita.primera === "si" ? "Sí" : "No") + "\n";
    m += "*Motivo:* " + nombreTrat(cita.trat) + (t ? " (" + (t.desde ? "desde " : "") + usd(precio(t)) + ")" : "") + "\n";
    if (DOCS.length > 1) m += "*Con:* " + (doc ? doc.nombre : "Quien esté disponible") + "\n";
    if (f) m += "*Día:* " + fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }, "es-VE").format(f) + "\n";
    if (cita.hora != null) m += "*Hora:* " + textoHora(cita.hora) + (cita.apartada ? " a " + textoHora(cita.hora + duracionCita()) : "") + "\n";
    if (cita.trat === "presupuesto" && presupuesto.size) {
      m += "\n*Mi presupuesto:*\n" + lineasPresu().join("\n") + "\n";
    }
    const nota = limpiar(refsCita.nota.value, 300);
    if (nota) m += "\n*Nota:* " + nota + "\n";
    m += cita.apartada ? "\n_Quedo atento(a) a la confirmación._" : "\n_Solicitud enviada desde la página. Quedo atento(a) a la confirmación._";
    return m;
  }
  function armarEnlaceCita() { if (refsCita.enviar) refsCita.enviar.href = EU.wa(mensajeCita()); }
  function errorCita(texto, el) {
    refsCita.error.textContent = tr(texto);
    refsCita.error.hidden = false;
    if (el) { el.classList.add("error"); el.scrollIntoView({ block: "center", behavior: sinMovimiento() ? "auto" : "smooth" }); if (el.focus) el.focus({ preventScroll: true }); }
  }
  // Devuelve true si falta algo (y lo muestra)
  function faltaAlgo() {
    if (!cita.trat) { errorCita("Elige el motivo de tu cita.", $("c-trat")); return true; }
    if (!cita.dia) { errorCita("No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio."); return true; }
    if (cita.hora == null) { errorCita("Elige la hora de tu cita."); refsCita.horas.scrollIntoView({ block: "center", behavior: sinMovimiento() ? "auto" : "smooth" }); return true; }
    if (limpiar(refsCita.nombre.value, 80).length < 3) { errorCita("Escribe el nombre del paciente.", refsCita.nombre); return true; }
    if (refsCita.telefono.value.replace(/\D/g, "").length < EU.pais.digitosTel) { errorCita("Escribe tu teléfono completo, por ejemplo " + EU.pais.ejemploTel + ".", refsCita.telefono); return true; }
    if (refsCita.cedula && EU.pais.id === "VE") {
      const ced = limpiar(refsCita.cedula.value, 14).replace(/^[VEJvej][-\s.]*/, "").replace(/\./g, "");
      if (!/^\d{5,10}$/.test(ced)) { errorCita(ced ? "Revisa la cédula: escribe solo los números." : "Escribe la cédula del paciente.", refsCita.cedula); return true; }
    } else if (refsCita.cedula) {
      // DNI, RUT (con su K), DUI, NIE, pasaporte…: sin puntos, guiones ni espacios
      const doc = limpiar(refsCita.cedula.value, 20).replace(/[\s.\-]/g, "");
      const ok = EU.pais.docNumerico ? /^\d{5,12}$/.test(doc) : /^[0-9A-Za-z]{4,20}$/.test(doc);
      if (!ok) { errorCita(!doc ? "Escribe el documento de identidad del paciente." : EU.pais.docNumerico ? "Revisa el documento: escribe solo los números." : "Revisa el documento de identidad del paciente.", refsCita.cedula); return true; }
    }
    return false;
  }
  function recordarPaciente() {
    const t = buscar(cita.trat);
    EU.registrarPedido({ items: [{ nombre: conCita("Cita: ") + nombreTrat(cita.trat), cantidad: 1, precio: t ? precio(t) : 0 }], total: t ? precio(t) : 0, tipo: "Cita" });
    memoria.recordar({ nombre: refsCita.nombre.value });
    guardar({ nombre: limpiar(refsCita.nombre.value, 80), telefono: limpiar(refsCita.telefono.value, 20), cedula: refsCita.cedula ? limpiar(refsCita.cedula.value, 20) : "" });
  }
  function enviarCita(e) {
    if (faltaAlgo()) { e.preventDefault(); return; }
    if (EU.enPanel) { e.preventDefault(); avisar("En la vista previa no se envían mensajes."); return; }
    armarEnlaceCita();
    recordarPaciente();
    setTimeout(mostrarCitaEnviada, 400);
  }
  // Con agenda: primero se aparta la hora en la base de datos, después se avisa por WhatsApp
  async function apartarCita() {
    if (faltaAlgo()) return;
    const ini = new Date(EU.instante(cita.dia, cita.hora));
    const fin = new Date(ini.getTime() + duracionCita() * 60000);
    const t = buscar(cita.trat), doc = DOCS.find((d) => d.id === cita.doc);
    const boton = refsCita.apartar;
    boton.disabled = true; boton.lastChild.textContent = tr("Apartando tu hora…");
    try {
      await EU.agenda.reservar({
        p_sitio: sitio.id, p_inicio: ini.toISOString(), p_fin: fin.toISOString(), p_recurso: cita.doc || "", p_recurso_nombre: doc ? doc.nombre : "",
        p_servicio: nombreTrat(cita.trat), p_cliente: limpiar(refsCita.nombre.value, 80), p_telefono: limpiar(refsCita.telefono.value, 20),
        p_nota: limpiar(refsCita.nota.value, 300), p_capacidad: CUPO,
        p_datos: { cedula: refsCita.cedula ? limpiar(refsCita.cedula.value, 20) : "", primera: cita.primera, precio: t ? precio(t) : null, desde: !!(t && t.desde), minutos: duracionCita() },
      });
      cita.apartada = true;
      recordarPaciente();
      mostrarCitaApartada();
    } catch (err) {
      boton.disabled = false; boton.lastChild.textContent = tr("Apartar mi hora");
      if (EU.agenda.esOcupada(err)) {
        await EU.agenda.cargar(CITA.dias, true);
        cita.hora = null; pintarDias();
        errorCita("Esa hora ya se ocupó. Elige otra, por favor.");
      } else if (err.red) {
        // Sin conexión con la agenda: que igual pueda pedir la cita por WhatsApp
        errorCita("No pudimos apartar la hora en línea. Envía tu solicitud por WhatsApp y te confirmamos.");
        reemplazar($("cita-pie"), refsCita.error, refsCita.enviar);
        armarEnlaceCita();
      } else errorCita(err.message);
    }
  }
  function mostrarCitaApartada() {
    const f = desdeClave(cita.dia);
    armarEnlaceCita();
    const href = refsCita.enviar.href;
    reemplazar($("cita-cuerpo"), h("div", { class: "listo" }, h("div", { class: "ok" }, icono("check")),
      h("h3", null, tr("¡Tu hora quedó apartada!")),
      h("p", null, tr("Ya está en la agenda del consultorio. Envíanos el aviso por WhatsApp y te confirmamos.")),
      h("div", { class: "resumen-cita", style: "text-align:left;margin-top:18px" }, icono("calendario"),
        h("div", null, h("b", null, fmt({ weekday: "long", day: "numeric", month: "long" }).format(f) + " · " + textoHora(cita.hora)), h("span", null, tr(nombreTrat(cita.trat)))))));
    reemplazar($("cita-pie"),
      h("a", { class: "boton wa ancho", href, target: "_blank", rel: "noopener" }, tr("Enviar aviso por WhatsApp")),
      h("button", { class: "boton sec ancho", type: "button", "data-cerrar": "" }, tr("Listo")));
    cita.hora = null; cita.apartada = false;
  }
  function mostrarCitaEnviada() {
    const f = desdeClave(cita.dia);
    reemplazar($("cita-cuerpo"), h("div", { class: "listo" }, h("div", { class: "ok" }, icono("check")),
      h("h3", null, tr("¡Solicitud lista!")),
      h("p", null, tr("Te abrimos WhatsApp con tu solicitud. Envíala y te confirmamos la cita lo antes posible.")),
      h("div", { class: "resumen-cita", style: "text-align:left;margin-top:18px" }, icono("calendario"),
        h("div", null, h("b", null, fmt({ weekday: "long", day: "numeric", month: "long" }).format(f) + " · " + textoHora(cita.hora)), h("span", null, tr(nombreTrat(cita.trat)))))));
    reemplazar($("cita-pie"),
      h("a", { class: "boton wa ancho", href: refsCita.enviar.href, target: "_blank", rel: "noopener" }, tr("Abrir WhatsApp otra vez")),
      h("button", { class: "boton sec ancho", type: "button", "data-cerrar": "" }, tr("Listo")));
    cita.hora = null;
  }

  /* ───────── Presupuesto ───────── */
  function alternarPresu(id) {
    if (presupuesto.has(id)) { presupuesto.delete(id); avisar("Quitado del presupuesto"); }
    else { presupuesto.set(id, 1); avisar("Agregado a tu presupuesto"); }
    actualizarPresu();
  }
  function totalPresu() { return [...presupuesto].reduce((s, [id, n]) => s + precio(buscar(id)) * n, 0); }
  const hayDesde = () => [...presupuesto.keys()].some((id) => (buscar(id) || {}).desde);
  function lineasPresu() {
    return [...presupuesto].map(([id, n]) => { const t = buscar(id); return "• " + n + " x " + t.nombre + (limpiar(t.unidad, 24) ? " (" + limpiar(t.unidad, 24) + ")" : "") + " — " + (t.desde ? "desde " : "") + usd(precio(t) * n); });
  }
  function actualizarPresu() {
    document.querySelectorAll("[data-presu]").forEach((b) => {
      const t = buscar(b.dataset.presu);
      if (t) b.replaceWith(botonPresu(t));
    });
    const n = [...presupuesto.values()].reduce((a, b) => a + b, 0);
    const btn = $("dock-presu");
    btn.hidden = !presupuesto.size;
    if (presupuesto.size) {
      reemplazar(btn, h("span", { style: "display:inline-flex;align-items:center;gap:8px" }, h("span", { class: "cuenta" }, String(n)), tr("Presupuesto")), h("span", null, usd(totalPresu())));
      btn.setAttribute("aria-label", tr("Ver tu presupuesto") + ": " + usd(totalPresu()));
    }
    $("dock-wa").hidden = !!presupuesto.size || !EU.whatsapp();
    if (hojaAbierta === $("hoja-presu")) pintarPresu();
  }
  function pintarPresu() {
    if (!presupuesto.size) {
      reemplazar($("presu-cuerpo"), h("div", { class: "listo" }, h("div", { class: "ok" }, icono("lista")), h("h3", null, tr("Tu presupuesto está vacío")),
        h("p", null, conPalabra("Toca el botón + en los tratamientos que te interesan y aquí ves el total."))));
      reemplazar($("presu-pie"), h("button", { class: "boton ancho", type: "button", onclick: irATratamientos }, conPalabra("Ver tratamientos")));
      return;
    }
    const nombre = h("input", { class: "entrada", id: "p-nombre", type: "text", autocomplete: "name", maxlength: 80, placeholder: tr("Nombre y apellido"), value: guardado().nombre || (memoria.datos ? memoria.datos().nombre : "") || "" });
    const total = totalPresu();
    reemplazar($("presu-cuerpo"),
      [...presupuesto].map(([id, n]) => {
        const t = buscar(id);
        return h("div", { class: "linea" }, h("span", { class: "linea-ico" }, icono(t.icono)),
          h("div", { class: "linea-txt" }, h("b", null, t.nombre), h("span", null, (t.desde ? tr("Desde") + " " : "") + usd(precio(t)) + (limpiar(t.unidad, 24) ? " " + limpiar(t.unidad, 24) : ""))),
          h("div", { class: "linea-der" }, h("strong", null, usd(precio(t) * n)),
            h("div", { class: "paso-num" },
              h("button", { type: "button", "aria-label": n > 1 ? tr("Uno menos") : tr("Quitar del presupuesto"), onclick: () => { if (n > 1) presupuesto.set(id, n - 1); else presupuesto.delete(id); actualizarPresu(); } }, icono("menos")),
              h("span", { "aria-live": "polite" }, String(n)),
              h("button", { type: "button", "aria-label": tr("Uno más"), disabled: n >= 32, onclick: () => { presupuesto.set(id, Math.min(32, n + 1)); actualizarPresu(); } }, icono("mas")))));
      }),
      h("button", { class: "agregar-mas", type: "button", onclick: irATratamientos }, icono("mas"), conPalabra("Agregar más tratamientos")),
      h("div", { class: "total" }, h("span", null, hayDesde() ? tr("Total desde") : tr("Total estimado")), h("strong", null, usd(total))),
      EU.tasa() > 0 ? h("p", { class: "total-bs" }, EU.bs(total)) : null,
      limpiar(PRESU.nota, 220) ? h("p", { class: "aviso-presu" }, icono("info"), h("span", null, limpiar(PRESU.nota, 220))) : null,
      limpiar(PRESU.financiamiento, 140) ? h("p", { class: "aviso-presu" }, icono("calendario"), h("span", null, limpiar(PRESU.financiamiento, 140))) : null,
      h("div", { class: "campo", style: "margin-top:16px" }, h("label", { for: "p-nombre" }, tr("Tu nombre")), nombre));
    const enviar = h("a", { class: "boton wa ancho", href: "https://wa.me/" + EU.whatsapp(), target: "_blank", rel: "noopener", "data-eu-boton": "", onclick: (e) => {
      if (limpiar(nombre.value, 80).length < 3) { e.preventDefault(); nombre.classList.add("error"); nombre.focus(); avisar("Escribe tu nombre para el presupuesto."); return; }
      if (EU.enPanel) { e.preventDefault(); avisar("En la vista previa no se envían mensajes."); return; }
      enviar.href = EU.wa(mensajePresu(nombre.value));
      EU.registrarPedido({ items: [...presupuesto].map(([id, k]) => { const t = buscar(id); return { nombre: t.nombre, cantidad: k, precio: precio(t) }; }), total: totalPresu(), tipo: "Presupuesto" });
      memoria.recordar({ nombre: nombre.value });
      guardar({ nombre: limpiar(nombre.value, 80) });
      setTimeout(() => avisar("Te abrimos WhatsApp con tu presupuesto."), 300);
    } }, tr("Enviar presupuesto por WhatsApp"));
    nombre.addEventListener("input", () => { nombre.classList.remove("error"); enviar.href = EU.wa(mensajePresu(nombre.value)); });
    enviar.href = EU.wa(mensajePresu(nombre.value));
    reemplazar($("presu-pie"), enviar,
      CITA.activa !== false ? h("button", { class: "boton sec ancho", type: "button", onclick: () => abrirCita({ trat: "presupuesto" }) }, icono("calendario"), tr("Agendar una evaluación")) : null);
  }
  function mensajePresu(nombre) {
    let m = "📋 *Presupuesto — " + sitio.nombre + "*\n\n";
    m += "*Paciente:* " + limpiar(nombre, 80) + "\n\n";
    m += lineasPresu().join("\n") + "\n\n";
    m += "*" + (hayDesde() ? "Total desde" : "Total estimado") + ": " + usd(totalPresu()) + "*";
    if (EU.tasa() > 0) m += "\n(" + EU.bs(totalPresu()) + ")";
    if (limpiar(PRESU.nota, 220)) m += "\n\n_" + limpiar(PRESU.nota, 220) + "_";
    m += "\n\n¿Me pueden dar más información?";
    return m;
  }
  function irATratamientos() {
    if (hojaAbierta) cerrarHoja();
    setTimeout(() => $("tratamientos").scrollIntoView({ behavior: sinMovimiento() ? "auto" : "smooth" }), 120);
  }
  $("dock-presu").addEventListener("click", () => { pintarPresu(); abrirHoja("hoja-presu"); });
  if (EU.whatsapp()) $("dock-wa").href = EU.wa("Hola, quisiera información sobre " + sitio.nombre + ".");
  else $("dock-wa").hidden = true;
  if (PRESU.activo === false) $("ver-presu").textContent = conPalabra("Ver tratamientos");
  else if (PALABRA) $("ver-presu").textContent = conPalabra("Ver tratamientos y precios");
  if (limpiar(TIT.boton, 40)) $("ver-presu").textContent = limpiar(TIT.boton, 40);

  pintarChips();
  pintarTrats();
  actualizarPresu();
  // Botón de mascota que pone el motor de la página: este consultorio no la usa
  document.querySelectorAll(".eu-mascota-flota").forEach((el) => el.remove());

  /* ───────── Textos propios en otros idiomas ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar) return;
    const D = {
      "Tratamientos": ["Treatments", "Tratamentos", "Trattamenti"],
      "Consultorio": ["Clinic", "Consultório", "Studio"],
      "Equipo": ["Team", "Equipe", "Team"],
      "Contacto": ["Contact", "Contato", "Contatti"],
      "Agendar cita": ["Book appointment", "Agendar consulta", "Prenota visita"],
      "Agendar": ["Book", "Agendar", "Prenota"],
      "Ver tratamientos y precios": ["See treatments and prices", "Ver tratamentos e preços", "Vedi trattamenti e prezzi"],
      "Ver tratamientos": ["See treatments", "Ver tratamentos", "Vedi trattamenti"],
      "Cuidamos tu sonrisa de principio a fin": ["We care for your smile from start to finish", "Cuidamos do seu sorriso do início ao fim", "Ci prendiamo cura del tuo sorriso dall'inizio alla fine"],
      "Mira los precios, agenda tu cita o arma tu presupuesto en un minuto.": ["See prices, book your appointment or build your estimate in a minute.", "Veja os preços, agende sua consulta ou monte seu orçamento em um minuto.", "Guarda i prezzi, prenota la visita o crea il tuo preventivo in un minuto."],
      "Mira los precios y agenda tu cita en un minuto.": ["See prices and book your appointment in a minute.", "Veja os preços e agende sua consulta em um minuto.", "Guarda i prezzi e prenota la visita in un minuto."],
      "Nuestro espacio": ["Our space", "Nosso espaço", "Il nostro spazio"],
      "Conoce el consultorio": ["Visit our clinic", "Conheça o consultório", "Scopri lo studio"],
      "Un espacio cómodo, limpio y con equipos modernos. Toca una foto para verla en grande.": ["A comfortable, clean space with modern equipment. Tap a photo to enlarge it.", "Um espaço confortável, limpo e com equipamentos modernos. Toque numa foto para ampliá-la.", "Uno spazio comodo, pulito e con attrezzature moderne. Tocca una foto per ingrandirla."],
      "Nuestro equipo": ["Our team", "Nossa equipe", "Il nostro team"],
      "Profesionales que te escuchan": ["Professionals who listen to you", "Profissionais que escutam você", "Professionisti che ti ascoltano"],
      "Opiniones": ["Reviews", "Avaliações", "Recensioni"],
      "Lo que dicen nuestros pacientes": ["What our patients say", "O que dizem nossos pacientes", "Cosa dicono i nostri pazienti"],
      "Preguntas frecuentes": ["Frequently asked questions", "Perguntas frequentes", "Domande frequenti"],
      "Resolvemos tus dudas": ["We answer your questions", "Tiramos suas dúvidas", "Rispondiamo ai tuoi dubbi"],
      "¿Agendamos tu próxima cita?": ["Shall we book your next appointment?", "Vamos agendar sua próxima consulta?", "Prenotiamo la tua prossima visita?"],
      "Elige el día y la hora. Te confirmamos por WhatsApp.": ["Choose the day and time. We'll confirm on WhatsApp.", "Escolha o dia e a hora. Confirmamos pelo WhatsApp.", "Scegli giorno e ora. Ti confermiamo su WhatsApp."],
      "El consultorio": ["The clinic", "O consultório", "Lo studio"],
      "Escríbenos por WhatsApp": ["Message us on WhatsApp", "Fale conosco pelo WhatsApp", "Scrivici su WhatsApp"],
      "Tu presupuesto": ["Your estimate", "Seu orçamento", "Il tuo preventivo"],
      "Cerrar": ["Close", "Fechar", "Chiudi"],
      "Consultorio odontológico": ["Dental clinic", "Consultório odontológico", "Studio dentistico"],
      "Abierto ahora": ["Open now", "Aberto agora", "Aperto ora"],
      "Foto": ["Photo", "Foto", "Foto"],
      "Todos": ["All", "Todos", "Tutti"],
      "Desde": ["From", "A partir de", "Da"],
      "Más pedido": ["Most requested", "Mais pedido", "Più richiesto"],
      "Agregar al presupuesto": ["Add to estimate", "Adicionar ao orçamento", "Aggiungi al preventivo"],
      "Quitar del presupuesto": ["Remove from estimate", "Tirar do orçamento", "Togli dal preventivo"],
      "Pronto publicaremos nuestros tratamientos.": ["We'll publish our treatments soon.", "Em breve publicaremos nossos tratamentos.", "Presto pubblicheremo i nostri trattamenti."],
      "Ver foto": ["View photo", "Ver foto", "Vedi foto"],
      "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"],
      "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"],
      "Fotos del consultorio": ["Clinic photos", "Fotos do consultório", "Foto dello studio"],
      "Agendar con": ["Book with", "Agendar com", "Prenota con"],
      "Tasa del día": ["Today's rate", "Taxa do dia", "Tasso del giorno"],
      "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "Elige el motivo de tu cita": ["Choose the reason for your visit", "Escolha o motivo da consulta", "Scegli il motivo della visita"],
      "Evaluación para mi presupuesto": ["Assessment for my estimate", "Avaliação para meu orçamento", "Valutazione per il mio preventivo"],
      "Otros": ["Other", "Outros", "Altro"],
      "Urgencia (tengo dolor)": ["Emergency (I'm in pain)", "Urgência (estou com dor)", "Urgenza (ho dolore)"],
      "Otro motivo": ["Other reason", "Outro motivo", "Altro motivo"],
      "¿Con quién?": ["With whom?", "Com quem?", "Con chi?"],
      "Con quien esté disponible": ["Whoever is available", "Com quem estiver disponível", "Con chi è disponibile"],
      "Elige el día": ["Choose the day", "Escolha o dia", "Scegli il giorno"],
      "Elige la hora": ["Choose the time", "Escolha a hora", "Scegli l'ora"],
      "Teléfono (WhatsApp)": ["Phone (WhatsApp)", "Telefone (WhatsApp)", "Telefono (WhatsApp)"], "Ej: 0414 123 4567": ["E.g. 0414 123 4567", "Ex: 0414 123 4567", "Es: 0414 123 4567"],
      "Apartar mi hora": ["Book my time", "Reservar meu horário", "Prenota il mio orario"], "Apartando tu hora…": ["Booking your time…", "Reservando seu horário…", "Prenotazione in corso…"],
      "Ocupada": ["Taken", "Ocupado", "Occupato"], "Esa hora ya se ocupó. Elige otra, por favor.": ["That time was just taken. Please choose another.", "Esse horário acabou de ser ocupado. Escolha outro, por favor.", "Quell'orario è stato appena preso. Scegline un altro, per favore."],
      "Escribe tu teléfono completo, por ejemplo 0414 123 4567.": ["Enter your full phone number, e.g. 0414 123 4567.", "Escreva seu telefone completo, por exemplo 0414 123 4567.", "Scrivi il numero completo, ad esempio 0414 123 4567."],
      "No pudimos apartar la hora en línea. Envía tu solicitud por WhatsApp y te confirmamos.": ["We couldn't book the time online. Send your request on WhatsApp and we'll confirm.", "Não conseguimos reservar o horário online. Envie sua solicitação pelo WhatsApp e confirmamos.", "Non siamo riusciti a prenotare online. Invia la richiesta su WhatsApp e ti confermiamo."],
      "¡Tu hora quedó apartada!": ["Your time is booked!", "Seu horário está reservado!", "Il tuo orario è prenotato!"],
      "Ya está en la agenda del consultorio. Envíanos el aviso por WhatsApp y te confirmamos.": ["It's in the clinic's schedule. Send us the notice on WhatsApp and we'll confirm.", "Já está na agenda do consultório. Envie o aviso pelo WhatsApp e confirmamos.", "È nell'agenda dello studio. Inviaci l'avviso su WhatsApp e ti confermiamo."],
      "Enviar aviso por WhatsApp": ["Send notice on WhatsApp", "Enviar aviso pelo WhatsApp", "Invia avviso su WhatsApp"],
      "Nombre y apellido": ["First and last name", "Nome e sobrenome", "Nome e cognome"],
      "Ej: 12345678": ["E.g. 12345678", "Ex: 12345678", "Es: 12345678"],
      "Ej: me duele una muela del lado derecho": ["E.g. a molar on the right side hurts", "Ex: dói um dente do lado direito", "Es: mi fa male un molare a destra"],
      "¿Es tu primera vez con nosotros?": ["Is this your first visit with us?", "É sua primeira vez conosco?", "È la tua prima volta da noi?"],
      "Sí": ["Yes", "Sim", "Sì"],
      "No": ["No", "Não", "No"],
      "¿Qué necesitas?": ["What do you need?", "Do que você precisa?", "Di cosa hai bisogno?"],
      "Tus datos": ["Your details", "Seus dados", "I tuoi dati"],
      "Nombre del paciente": ["Patient's name", "Nome do paciente", "Nome del paziente"],
      "Cédula": ["ID number", "Documento de identidade", "Documento d'identità"],
      "Nota para el doctor": ["Note for the dentist", "Nota para o dentista", "Nota per il dentista"],
      "(opcional)": ["(optional)", "(opcional)", "(facoltativo)"],
      "Solicitar cita por WhatsApp": ["Request appointment on WhatsApp", "Pedir consulta pelo WhatsApp", "Richiedi visita su WhatsApp"],
      "Sin horas disponibles": ["No times available", "Sem horários disponíveis", "Nessun orario disponibile"],
      "No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio.": ["No times available in the coming days. Message us on WhatsApp and we'll find you a slot.", "Não há horários nos próximos dias. Fale conosco pelo WhatsApp e encontramos um espaço.", "Nessun orario nei prossimi giorni. Scrivici su WhatsApp e ti troviamo uno spazio."],
      "Mañana": ["Morning", "Manhã", "Mattina"],
      "Tarde": ["Afternoon", "Tarde", "Pomeriggio"],
      "Elige el motivo de tu cita.": ["Choose the reason for your visit.", "Escolha o motivo da consulta.", "Scegli il motivo della visita."],
      "Elige la hora de tu cita.": ["Choose the time of your appointment.", "Escolha a hora da consulta.", "Scegli l'ora della visita."],
      "Escribe el nombre del paciente.": ["Enter the patient's name.", "Escreva o nome do paciente.", "Scrivi il nome del paziente."],
      "Escribe la cédula del paciente.": ["Enter the patient's ID number.", "Escreva o documento do paciente.", "Scrivi il documento del paziente."],
      "Revisa la cédula: escribe solo los números.": ["Check the ID: numbers only.", "Confira o documento: só números.", "Controlla il documento: solo numeri."],
      // El documento de identidad en cada país (EU.pais.documento)
      "DNI o NIE": ["DNI or NIE", "DNI ou NIE", "DNI o NIE"],
      "Documento de identidad": ["ID document", "Documento de identidade", "Documento d'identità"],
      "licencia o pasaporte": ["driver's license or passport", "carteira de motorista ou passaporte", "patente o passaporto"],
      "Escribe el documento de identidad del paciente.": ["Enter the patient's ID document.", "Escreva o documento de identidade do paciente.", "Scrivi il documento d'identità del paziente."],
      "Revisa el documento: escribe solo los números.": ["Check the ID: numbers only.", "Confira o documento: só números.", "Controlla il documento: solo numeri."],
      "Revisa el documento de identidad del paciente.": ["Check the patient's ID document.", "Confira o documento de identidade do paciente.", "Controlla il documento d'identità del paziente."],
      "¡Solicitud lista!": ["Request ready!", "Pedido pronto!", "Richiesta pronta!"],
      "Te abrimos WhatsApp con tu solicitud. Envíala y te confirmamos la cita lo antes posible.": ["We opened WhatsApp with your request. Send it and we'll confirm your appointment as soon as possible.", "Abrimos o WhatsApp com seu pedido. Envie e confirmamos a consulta o quanto antes.", "Ti abbiamo aperto WhatsApp con la richiesta. Inviala e ti confermiamo la visita al più presto."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"],
      "Listo": ["Done", "Pronto", "Fatto"],
      "Quitado del presupuesto": ["Removed from estimate", "Tirado do orçamento", "Tolto dal preventivo"],
      "Agregado a tu presupuesto": ["Added to your estimate", "Adicionado ao seu orçamento", "Aggiunto al tuo preventivo"],
      "Presupuesto": ["Estimate", "Orçamento", "Preventivo"],
      "Ver tu presupuesto": ["See your estimate", "Ver seu orçamento", "Vedi il tuo preventivo"],
      "Tu presupuesto está vacío": ["Your estimate is empty", "Seu orçamento está vazio", "Il tuo preventivo è vuoto"],
      "Toca el botón + en los tratamientos que te interesan y aquí ves el total.": ["Tap + on the treatments you're interested in and see the total here.", "Toque em + nos tratamentos que te interessam e veja o total aqui.", "Tocca + sui trattamenti che ti interessano e qui vedi il totale."],
      "Uno menos": ["One less", "Um a menos", "Uno in meno"],
      "Uno más": ["One more", "Mais um", "Uno in più"],
      "Agregar más tratamientos": ["Add more treatments", "Adicionar mais tratamentos", "Aggiungi altri trattamenti"],
      "Total desde": ["Total from", "Total a partir de", "Totale da"],
      "Total estimado": ["Estimated total", "Total estimado", "Totale stimato"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"],
      "Escribe tu nombre para el presupuesto.": ["Enter your name for the estimate.", "Escreva seu nome para o orçamento.", "Scrivi il tuo nome per il preventivo."],
      "Te abrimos WhatsApp con tu presupuesto.": ["We opened WhatsApp with your estimate.", "Abrimos o WhatsApp com seu orçamento.", "Ti abbiamo aperto WhatsApp con il preventivo."],
      "Enviar presupuesto por WhatsApp": ["Send estimate on WhatsApp", "Enviar orçamento pelo WhatsApp", "Invia preventivo su WhatsApp"],
      "Agendar una evaluación": ["Book an assessment", "Agendar uma avaliação", "Prenota una valutazione"],
      "Secciones": ["Sections", "Seções", "Sezioni"],
      "Puedes pedir tu cita y te respondemos apenas abramos.": ["You can request your appointment and we'll reply as soon as we open.", "Você pode pedir sua consulta e responderemos assim que abrirmos.", "Puoi richiedere la visita e ti risponderemo appena apriamo."],
      "Fotos del banner": ["Banner photos", "Fotos do banner", "Foto del banner"],
      "Categorías de tratamientos": ["Treatment categories", "Categorias de tratamentos", "Categorie di trattamenti"],
    };
    const col = EU.idiomaCol;
    const PAT = [
      [/^Agendar con (.+)$/, ["Book with $1", "Agendar com $1", "Prenota con $1"]],
      [/^Foto (\d+)$/, ["Photo $1", "Foto $1", "Foto $1"]],
      [/^Ver foto (\d+)$/, ["View photo $1", "Ver foto $1", "Vedi foto $1"]],
      [/^Desde ((?:\$[\d.,]+|[\d.,]+ €).*)$/, ["From $1", "A partir de $1", "Da $1"]],
      [/^Ver tu presupuesto: (.+)$/, ["See your estimate: $1", "Ver seu orçamento: $1", "Vedi il tuo preventivo: $1"]],
      [/^Tasa del día: (.+)$/, ["Today's rate: $1", "Taxa do dia: $1", "Tasso del giorno: $1"]],
    ];
    if (col == null) return;
    EU.idiomaAgregar(D, PAT);
  }
});
