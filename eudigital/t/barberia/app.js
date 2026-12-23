/* Plantilla Barbería: banner con fotos, carta de servicios, reserva (servicios, barbero, día y hora),
   galería de cortes y del local con visor, barberos con sus días, opiniones y preguntas frecuentes.
   La reserva llega por WhatsApp: el cliente elige uno o varios servicios, se suman el precio y la
   duración, y solo se ofrecen las horas en que cabe todo (según el horario, el descanso, la
   anticipación y los días del barbero). Todo lo que escribe el dueño se pinta con textContent. */
EU.alListo(function (sitio) {
  "use strict";
  const memoria = EU.cliente || { datos: () => ({}), recordar() {} };
  const c = sitio.c;
  const $ = (id) => document.getElementById(id);
  const usd = EU.usd;
  const tr = (s) => (EU.t ? EU.t(s) : s);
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
      else if (k in el && typeof v !== "string") el[k] = v;
      else el.setAttribute(k, v === true ? "" : v);
    });
    return poner(el, hijos);
  }

  /* Íconos: trazos propios y de Lucide (licencia ISC). Son textos fijos del código. */
  const TRAZOS = {
    tijera: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
    maquina: '<rect x="7" y="7" width="10" height="15" rx="4"/><path d="M6 3h12v4H6zM9 3V1.5M12 3V1.5M15 3V1.5M10 12h4"/>',
    navaja: '<path d="M3 15 15 3l3 3L6 18H3Z"/><path d="M15 15l6 6M12 18l3-3"/>',
    barba: '<path d="M5 6c0 9 3 15 7 15s7-6 7-15"/><path d="M5 6c2 4 4 5 7 5s5-1 7-5"/><path d="M9.5 14.5c1.5 1 3.5 1 5 0"/>',
    combo: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9Z"/>',
    cejas: '<path d="M2.5 11c2-3 5-3.5 8-2"/><path d="M21.5 11c-2-3-5-3.5-8-2"/><circle cx="7" cy="15" r="2"/><circle cx="17" cy="15" r="2"/>',
    tinte: '<path d="M12 2.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/><path d="M9 14a3 3 0 0 0 3 3"/>',
    nino: '<circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5c2 2 5 2 7 0M9 9.5v.5M15 9.5v.5M9 3.5c1 1.5 3 2 5 1"/>',
    toalla: '<path d="M4 6h16v12H4z"/><path d="M4 14h16M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3M16 3c0 1.5 1 1.5 1 3"/>',
    peine: '<rect x="2.5" y="7" width="19" height="4" rx="1"/><path d="M5 11v6M8 11v6M11 11v6M14 11v6M17 11v6M20 11v4"/>',
    mascarilla: '<path d="M4 9c0-3 4-5.5 8-5.5S20 6 20 9v4c0 4-4 7.5-8 7.5S4 17 4 13Z"/><path d="M8.5 10h1M14.5 10h1M9.5 15c1.5 1 3.5 1 5 0"/>',
    diseno: '<path d="M13 2 4 14h7l-1 8 9-12h-7Z"/>',
    calendario: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
    reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    izq: '<path d="m15 18-6-6 6-6"/>',
    der: '<path d="m9 18 6-6-6-6"/>',
    estrella: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9Z"/>',
    insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
  };
  const icono = (n, extra) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("class", "svg" + (extra ? " " + extra : ""));
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = TRAZOS[n] || TRAZOS.tijera;
    return s;
  };

  /* ───────── Datos ───────── */
  const CATS = (c.catalogo && c.catalogo.categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 40));
  const SERVS = (c.catalogo && c.catalogo.productos || []).filter((t) => t && t.id && limpiar(t.nombre, 60) && CATS.some((k) => k.id === t.cat));
  const BARBEROS = (c.equipo && c.equipo.barberos || []).filter((d) => d && d.id && limpiar(d.nombre, 40));
  const CITA = Object.assign({ activa: true, intervalo: 30, anticipacion: 1, dias: 14, descansoDesde: "", descansoHasta: "", nota: "" }, c.citas || {});
  const PORTADA = Object.assign({ etiqueta: "", nota: "", cambiar: true, polo: true, fotos: [], datos: [] }, c.portada || {});
  const buscar = (id) => SERVS.find((t) => t.id === id);
  const precio = (t) => Math.max(0, Number(t && t.precio) || 0);
  const dur = (t) => Math.max(0, Math.round(Number(t && t.duracion) || 0));
  const iniciales = (n) => limpiar(n, 60).split(" ").filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
  const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const diasDe = (b) => (Array.isArray(b && b.dias) && b.dias.length ? b.dias.map(String) : ["0", "1", "2", "3", "4", "5", "6"]);
  const elegidos = new Set(); // servicios elegidos para la reserva
  if (PORTADA.polo === false) document.documentElement.classList.add("sin-polo");

  /* ───────── Cabecera ───────── */
  const logo = (EU.miniatura || EU.url)(c.negocio.logo);
  reemplazar($("marca"),
    logo ? h("img", { class: "marca-logo", src: logo, alt: "", "data-eu-logo": "" }) : h("span", { class: "marca-ico", "aria-hidden": "true" }, icono("tijera")),
    h("span", { class: "marca-txt" }, h("b", null, sitio.nombre), h("span", null, limpiar(PORTADA.etiqueta, 40) || tr("Barbería"))));

  /* ───────── Banner ───────── */
  const fotosBanner = (PORTADA.fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 6);
  let fotoActual = 0, temporizador = null;
  fotosBanner.forEach((u, i) => $("banner-fotos").appendChild(h("img", { class: "banner-foto" + (i === 0 ? " activa" : ""), src: u, alt: "", loading: i === 0 ? "eager" : "lazy", fetchpriority: i === 0 ? "high" : null, decoding: "async" })));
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
    let x0 = null;
    $("inicio").addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    $("inicio").addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) { mostrarFoto(fotoActual + (dx < 0 ? 1 : -1)); reiniciarTiempo(); } }, { passive: true });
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
  const datos = (PORTADA.datos || []).filter((p) => Array.isArray(p) && limpiar(p[0], 12) && limpiar(p[1], 40)).slice(0, 4);
  if (datos.length) {
    $("confianza").hidden = false;
    $("datos").style.setProperty("--n", datos.length);
    reemplazar($("datos"), datos.map((p) => h("div", { class: "dato" }, h("b", null, limpiar(p[0], 12)), h("span", null, limpiar(p[1], 40)))));
  }

  /* ───────── Carta de servicios ───────── */
  const conServs = CATS.filter((k) => SERVS.some((t) => t.cat === k.id));
  function botonElegir(t) {
    const dentro = elegidos.has(t.id);
    return h("button", { class: "btn-ico", type: "button", "aria-pressed": String(dentro), "data-elegir": t.id,
      "aria-label": (dentro ? tr("Quitar de mi reserva") : tr("Agregar a mi reserva")) + ": " + t.nombre,
      onclick: () => alternar(t.id) }, icono(dentro ? "check" : "mas"));
  }
  function filaServ(t) {
    return h("div", { class: "serv", "data-eu-producto": "" },
      h("span", { class: "serv-ico" }, icono(t.icono)),
      h("div", { class: "serv-txt" },
        h("div", { class: "serv-fila" }, h("b", null, t.nombre), h("span", { class: "guia", "aria-hidden": "true" }),
          h("span", { class: "precio" }, t.desde ? h("small", null, tr("Desde")) : null, usd(precio(t)))),
        h("div", { class: "serv-meta" }, dur(t) ? h("span", null, icono("reloj"), dur(t) + " min") : null,
          EU.tasa() > 0 ? h("span", null, EU.bs(precio(t))) : null, t.destacado ? h("span", { class: "top" }, tr("El más pedido")) : null),
        limpiar(t.desc, 200) ? h("p", { class: "serv-desc" }, limpiar(t.desc, 200)) : null),
      CITA.activa !== false ? botonElegir(t) : null);
  }
  reemplazar($("carta"), conServs.length ? conServs.map((k) => h("div", { class: "carta-grupo" }, h("h3", null, k.nombre), SERVS.filter((t) => t.cat === k.id).map(filaServ)))
    : h("p", { class: "vacio" }, tr("Pronto publicaremos nuestros servicios.")));
  function alternar(id) {
    if (elegidos.has(id)) elegidos.delete(id); else { elegidos.add(id); avisar("Agregado a tu reserva"); }
    actualizarElegidos();
  }
  const totalPrecio = () => [...elegidos].reduce((s, id) => s + precio(buscar(id)), 0);
  const totalDur = () => [...elegidos].reduce((s, id) => s + dur(buscar(id)), 0);
  const hayDesde = () => [...elegidos].some((id) => (buscar(id) || {}).desde);
  function actualizarElegidos() {
    document.querySelectorAll("[data-elegir]").forEach((b) => { const t = buscar(b.dataset.elegir); if (t) b.replaceWith(botonElegir(t)); });
    const btn = $("dock-reservar");
    if (elegidos.size) {
      reemplazar(btn, h("span", { class: "elegidos", style: "display:flex" }, h("span", null, tr("Reservar") + " · " + (hayDesde() ? tr("desde") + " " : "") + usd(totalPrecio())),
        h("small", null, elegidos.size + " " + (elegidos.size === 1 ? tr("servicio") : tr("servicios")) + (totalDur() ? " · " + totalDur() + " min" : ""))));
      btn.classList.add("elegidos");
    } else { reemplazar(btn, tr("Reservar mi cita")); btn.classList.remove("elegidos"); }
    $("dock").classList.toggle("vacio", !elegidos.size);
    if (hojaAbierta) pintarServicios();
  }

  /* ───────── Galerías y visor ───────── */
  function galeria(idSeccion, idCont, fotos, max, chica) {
    if (!fotos.length) { $(idSeccion).hidden = true; return false; }
    $(idSeccion).hidden = false;
    const visibles = fotos.slice(0, max);
    reemplazar($(idCont), visibles.map((u, i) => h("button", { type: "button", "aria-label": tr("Ver foto") + " " + (i + 1), onclick: () => abrirVisor(fotos, i) },
      h("img", { src: chica(u, i), alt: "", loading: "lazy" }),
      i === visibles.length - 1 && fotos.length > visibles.length ? h("span", { class: "mas" }, "+" + (fotos.length - visibles.length)) : null)));
    return true;
  }
  const fotosCortes = (c.trabajos && c.trabajos.fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 24);
  if (limpiar(c.trabajos && c.trabajos.titulo, 40)) $("t-cortes").textContent = limpiar(c.trabajos.titulo, 40);
  if (!galeria("cortes", "galeria-cortes", fotosCortes, 12, (u) => (EU.miniatura || EU.url)(u))) $("nav-cortes").hidden = true;
  galeria("local", "galeria-local", (c.local && c.local.fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 12), 6, (u, i) => (i === 0 ? u : (EU.miniatura || EU.url)(u)));

  let visor = null;
  function abrirVisor(fotos, i) {
    let k = i;
    const img = h("img", { alt: "" });
    const cuenta = h("span", { "aria-live": "polite" });
    const ir = (d) => { k = (k + d + fotos.length) % fotos.length; pintar(); };
    const pintar = () => { img.src = fotos[k]; cuenta.textContent = (k + 1) + " / " + fotos.length; };
    const cuerpo = h("div", { class: "visor-cuerpo" }, img,
      fotos.length > 1 ? h("button", { class: "flecha izq", type: "button", "aria-label": tr("Foto anterior"), onclick: () => ir(-1) }, icono("izq")) : null,
      fotos.length > 1 ? h("button", { class: "flecha der", type: "button", "aria-label": tr("Foto siguiente"), onclick: () => ir(1) }, icono("der")) : null);
    let x0 = null;
    cuerpo.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    cuerpo.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) ir(dx < 0 ? 1 : -1); }, { passive: true });
    cuerpo.addEventListener("click", (e) => { if (e.target === cuerpo) cerrarVisor(); });
    visor = h("div", { class: "visor", role: "dialog", "aria-modal": "true", "aria-label": tr("Fotos") },
      h("div", { class: "visor-cab" }, cuenta, h("button", { class: "cerrar-v", type: "button", "aria-label": tr("Cerrar"), onclick: () => cerrarVisor() }, icono("x"))), cuerpo);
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

  /* ───────── Barberos, opiniones y preguntas ───────── */
  if (BARBEROS.length) {
    $("barberos").hidden = false;
    reemplazar($("lista-barberos"), BARBEROS.map((b) => {
      const f = (EU.miniatura || EU.url)(b.foto);
      const dias = diasDe(b);
      const ig = limpiar(b.instagram, 60).replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "");
      return h("article", { class: "barbero" },
        f ? h("img", { class: "barbero-foto", src: f, alt: b.nombre, loading: "lazy" }) : h("span", { class: "barbero-ini", "aria-hidden": "true" }, iniciales(b.nombre)),
        h("div", { class: "barbero-cuerpo" },
          h("h3", null, b.nombre),
          limpiar(b.cargo, 60) ? h("p", { class: "cargo" }, limpiar(b.cargo, 60)) : null,
          h("div", { class: "dias-b", "aria-label": tr("Días que trabaja") }, [1, 2, 3, 4, 5, 6, 0].map((d) => h("span", { class: dias.includes(String(d)) ? "si" : "" }, tr(DIAS_CORTOS[d])))),
          limpiar(b.desc, 240) ? h("p", { class: "bio" }, limpiar(b.desc, 240)) : null,
          h("div", { class: "acc" },
            CITA.activa !== false ? h("button", { class: "boton chico", type: "button", onclick: () => abrirCita({ barbero: b.id }) }, tr("Reservar con") + " " + b.nombre) : null,
            /^[A-Za-z0-9._]{1,30}$/.test(ig) ? h("a", { class: "ig", href: "https://www.instagram.com/" + ig, target: "_blank", rel: "noopener" }, icono("insta"), "@" + ig) : null)));
    }));
  } else $("nav-barberos").hidden = true;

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
  $("info").innerHTML = EU.htmlInfo({ titulo: "El local" }); // EU.htmlInfo escapa todo lo del dueño
  const dir = [c.negocio.direccion, c.negocio.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  reemplazar($("pie"), h("b", null, sitio.nombre), dir ? h("br") : null, dir, EU.tasa() > 0 ? [h("br"), tr("Tasa del día") + ": Bs " + EU.fmtBs.format(EU.tasa())] : null);

  /* ───────── Hoja: abrir, cerrar y el botón Atrás ───────── */
  let hojaAbierta = null, entradas = 0, ignorarPop = 0, ultimoFoco = null;
  function entrarHistorial() { if (EU.enPanel) return; try { history.pushState({ euHoja: true }, ""); entradas++; } catch (_) { /* nada */ } }
  function salirHistorial() { if (entradas > 0) { entradas--; ignorarPop++; history.back(); } }
  addEventListener("popstate", () => {
    if (ignorarPop) { ignorarPop--; return; }
    if (entradas > 0) entradas--;
    if (visor) cerrarVisor(true);
    else if (hojaAbierta) cerrarHoja(true);
  });
  function abrirHoja() {
    const hoja = $("hoja-cita");
    if (hojaAbierta) return;
    ultimoFoco = document.activeElement; entrarHistorial();
    $("toast").hidden = true;
    hojaAbierta = hoja;
    $("velo").hidden = false; hoja.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => { $("velo").classList.add("abierto"); hoja.classList.add("abierta"); });
    hoja.querySelector(".hoja-cuerpo").scrollTop = 0;
    setTimeout(() => { const f = hoja.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function cerrarHoja(desdeAtras) {
    const hoja = hojaAbierta;
    if (!hoja) return;
    hojaAbierta = null;
    hoja.classList.remove("abierta"); $("velo").classList.remove("abierto");
    setTimeout(() => { if (!hojaAbierta) { hoja.hidden = true; $("velo").hidden = true; } }, sinMovimiento() ? 0 : 280);
    if (!visor) document.body.style.overflow = "";
    if (!desdeAtras) salirHistorial();
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll: true });
  }
  $("velo").addEventListener("click", () => cerrarHoja());
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-cerrar]")) { cerrarHoja(); return; }
    if (e.target.closest("[data-agendar]")) abrirCita({});
  });
  document.addEventListener("keydown", (e) => {
    if (visor) { if (e.key === "Escape") cerrarVisor(); else if (e.key === "ArrowLeft") visor._ir(-1); else if (e.key === "ArrowRight") visor._ir(1); return; }
    if (e.key === "Escape" && hojaAbierta) cerrarHoja();
  });
  let toastT;
  function avisar(t) {
    const el = $("toast");
    el.textContent = tr(t); el.hidden = false;
    el.classList.toggle("arriba", !!hojaAbierta);
    clearTimeout(toastT);
    toastT = setTimeout(() => { el.hidden = true; }, 1800);
  }

  /* ───────── Datos guardados del cliente ───────── */
  const CLAVE = "eu:cliente-barberia:" + (sitio.slug || "demo-barberia");
  const guardado = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (_) { return {}; } };
  const guardar = (d) => { if (EU.enPanel) return; try { localStorage.setItem(CLAVE, JSON.stringify(Object.assign(guardado(), d))); } catch (_) { /* sin almacenamiento */ } };

  /* ───────── Días y horas disponibles ───────── */
  const aMin = (x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(x || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const textoHora = (m) => EU.hora(String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
  const claveDia = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const desdeClave = (k) => { const [a, m, d] = k.split("-").map(Number); return new Date(a, m - 1, d); };
  function horarioDe(dia) { const H = c.negocio.horario || {}; const v = H[dia] || H[String(dia)]; return Array.isArray(v) && v[0] && v[1] ? v : null; }
  function horasDe(fecha, duracion, barbero) {
    if (barbero && !diasDe(barbero).includes(String(fecha.getDay()))) return [];
    const v = horarioDe(fecha.getDay());
    if (!v) return [];
    if (claveDia(fecha) === EU.hoyISO() && c.hoy && c.hoy.cerrado) return [];
    const a = aMin(v[0]);
    let z = aMin(v[1]);
    if (a == null || z == null) return [];
    if (z <= a) z = 24 * 60;
    const paso = Math.max(10, Math.min(120, Number(CITA.intervalo) || 30));
    const largo = Math.max(paso, duracion || 0);
    const dd = aMin(CITA.descansoDesde), dh = aMin(CITA.descansoHasta);
    const conDescanso = dd != null && dh != null && dh > dd;
    const limite = Date.now() + Math.max(0, Number(CITA.anticipacion) || 0) * 3600000;
    const out = [];
    for (let m = a; m + largo <= z; m += paso) {
      if (conDescanso && m < dh && m + largo > dd) continue;
      const t = EU.instante(claveDia(fecha), m); // la hora del negocio, no la del teléfono
      if (t < limite) continue;
      out.push({ m, libre: !EU.agenda || EU.agenda.libre(t, t + largo * 60000, barbero ? barbero.id : "", CUPO) });
    }
    return out;
  }
  const CUPO = Math.max(1, BARBEROS.length); // un turno por barbero a la vez
  const largoCita = () => Math.max(Math.max(10, Math.min(120, Number(CITA.intervalo) || 30)), totalDur() || 0);
  function diasDisponibles() {
    const n = Math.max(3, Math.min(60, Math.round(Number(CITA.dias) || 14)));
    const hoy = desdeClave(EU.hoyISO()), b = BARBEROS.find((x) => x.id === cita.barbero); // hoy donde está el negocio
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
      const horas = horasDe(d, totalDur(), b);
      return { fecha: d, clave: claveDia(d), horas, libres: horas.filter((x) => x.libre).length };
    });
  }

  /* ───────── Hoja de reserva ───────── */
  const cita = { barbero: "", dia: "", hora: null, todos: false };
  const fmt = (o, loc) => new Intl.DateTimeFormat(loc || LOCALE, o);
  const refs = {};
  $("cita-cuerpo").addEventListener("input", () => armarEnlace());

  function abrirCita(opc) {
    if (CITA.activa === false) {
      if (EU.enPanel) { avisar("En la vista previa no se envían mensajes."); return; }
      window.open(EU.wa("Hola, quisiera reservar una cita en " + sitio.nombre + "."), "_blank", "noopener");
      return;
    }
    if (opc.barbero) cita.barbero = opc.barbero;
    pintarCita();
    abrirHoja();
    if (EU.agenda && EU.agenda.activa) EU.agenda.cargar(CITA.dias).then(() => pintarDias());
  }
  function marcar(grupo, actual) { grupo.querySelectorAll("[aria-pressed]").forEach((b) => b.setAttribute("aria-pressed", String(b === actual))); }

  function pintarCita() {
    const g = guardado(), rec = memoria.datos ? memoria.datos() : {};
    if (!BARBEROS.some((b) => b.id === cita.barbero)) cita.barbero = "";
    refs.servicios = h("div", { class: "elegir", role: "group", "aria-label": tr("Servicios") });
    refs.totales = h("div", null);
    let n = 1;
    const pasoServ = h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr("¿Qué te vas a hacer?")), refs.servicios, refs.totales);
    const pasoBarb = BARBEROS.length > 1 ? h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr("¿Con quién?")),
      h("div", { class: "segmento", role: "group", "aria-label": tr("¿Con quién?") },
        [{ id: "", nombre: tr("El que esté libre") }].concat(BARBEROS).map((b) => h("button", { class: "opcion", type: "button", "aria-pressed": String(cita.barbero === b.id),
          onclick: (e) => { cita.barbero = b.id; marcar(e.currentTarget.parentNode, e.currentTarget); pintarDias(); } },
          b.foto && EU.url(b.foto) ? h("img", { src: (EU.miniatura || EU.url)(b.foto), alt: "" }) : null, b.nombre)))) : null;
    refs.mes = h("p", { class: "mes", "aria-live": "polite" });
    refs.dias = h("div", { class: "dias", role: "group", "aria-label": tr("Elige el día") });
    refs.horas = h("div", null);
    const pasoDia = h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr("Elige el día")), refs.mes, refs.dias);
    const pasoHora = h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr("Elige la hora")), refs.horas);
    refs.nombre = h("input", { class: "entrada", id: "c-nombre", type: "text", autocomplete: "name", maxlength: 80, placeholder: tr("Nombre y apellido"), value: g.nombre || rec.nombre || "" });
    refs.telefono = h("input", { class: "entrada", id: "c-telefono", type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 20, placeholder: tr("Ej: " + EU.pais.ejemploTel), value: g.telefono || "" });
    refs.nota = h("textarea", { class: "entrada", id: "c-nota", maxlength: 300, placeholder: tr("Ej: quiero el fade bajo con raya al lado") });
    [refs.nombre, refs.telefono].forEach((el) => el.addEventListener("input", () => { el.classList.remove("error"); ocultarError(); }));
    refs.resumen = h("div", null);
    reemplazar($("cita-cuerpo"), pasoServ, pasoBarb, pasoDia, pasoHora,
      h("div", { class: "paso" }, h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr("Tus datos")),
        h("div", { class: "campo" }, h("label", { for: "c-nombre" }, tr("Tu nombre")), refs.nombre),
        h("div", { class: "campo" }, h("label", { for: "c-telefono" }, tr("Teléfono (WhatsApp)")), refs.telefono),
        h("div", { class: "campo" }, h("label", { for: "c-nota" }, tr("Nota para el barbero"), " ", h("span", { class: "opc" }, tr("(opcional)"))), refs.nota)),
      refs.resumen);
    // Tarjeta de sellos, si el dueño la encendió: el teléfono es el de la cita
    if (EU.sellos) EU.sellos.montar(refs.nombre, { tel: refs.telefono, despues: refs.telefono.closest(".campo"), total: totalPrecio, cita: true });
    refs.error = h("p", { class: "error-hoja", role: "alert", hidden: true });
    refs.enviar = h("a", { class: "boton wa ancho", href: "https://wa.me/" + EU.whatsapp(), target: "_blank", rel: "noopener", "data-eu-boton": "", onclick: enviar }, icono("calendario"), tr("Reservar por WhatsApp"));
    refs.apartar = h("button", { class: "boton ancho", type: "button", "data-eu-boton": "", onclick: apartar }, icono("calendario"), tr("Apartar mi hora"));
    reemplazar($("cita-pie"), refs.error, EU.agenda && EU.agenda.activa ? refs.apartar : refs.enviar);
    pintarServicios();
  }
  function pintarServicios() {
    if (!refs.servicios || !refs.servicios.isConnected) return;
    // Primero los elegidos y los destacados; el resto con «Ver todos»
    const orden = SERVS.filter((t) => elegidos.has(t.id)).concat(SERVS.filter((t) => !elegidos.has(t.id) && t.destacado), SERVS.filter((t) => !elegidos.has(t.id) && !t.destacado));
    const visibles = cita.todos || orden.length <= 6 ? orden : orden.slice(0, Math.max(5, elegidos.size + 2));
    reemplazar(refs.servicios, visibles.map((t) => h("button", { class: "op-serv", type: "button", "aria-pressed": String(elegidos.has(t.id)), onclick: () => { alternar(t.id); } },
      h("span", { class: "marca-c" }, icono("check")),
      h("span", { class: "t" }, h("b", null, t.nombre), h("span", null, (dur(t) ? dur(t) + " min" : "") + (limpiar(t.desc, 80) ? (dur(t) ? " · " : "") + limpiar(t.desc, 80) : ""))),
      h("span", { class: "p" }, (t.desde ? tr("desde") + " " : "") + usd(precio(t))))),
      visibles.length < orden.length ? h("button", { class: "ver-mas", type: "button", onclick: () => { cita.todos = true; pintarServicios(); } }, tr("Ver todos los servicios") + " (" + orden.length + ")") : null);
    reemplazar(refs.totales, elegidos.size ? h("div", { class: "totales" }, h("span", null, (hayDesde() ? tr("Total desde") : tr("Total")) + (totalDur() ? " · " + totalDur() + " min" : "")), h("b", null, usd(totalPrecio()))) : null);
    pintarDias();
  }
  function pintarDias() {
    if (!refs.dias || !refs.dias.isConnected) return;
    const dias = diasDisponibles();
    if (!dias.some((d) => d.clave === cita.dia && d.libres)) { const p = dias.find((d) => d.libres); cita.dia = p ? p.clave : ""; }
    const dsem = fmt({ weekday: "short" }), dmes = fmt({ month: "short" });
    reemplazar(refs.dias, dias.map((d) => h("button", {
      class: "dia", type: "button", disabled: !d.libres, "aria-pressed": String(d.clave === cita.dia),
      "aria-label": fmt({ weekday: "long", day: "numeric", month: "long" }).format(d.fecha) + (d.libres ? "" : ". " + tr("Sin horas disponibles")),
      onclick: () => { cita.dia = d.clave; pintarDias(); },
    }, h("small", null, dsem.format(d.fecha).replace(".", "")), h("b", null, String(d.fecha.getDate())), h("i", null, dmes.format(d.fecha).replace(".", "")))));
    const elegido = dias.find((d) => d.clave === cita.dia);
    refs.mes.textContent = elegido ? fmt({ weekday: "long", day: "numeric", month: "long" }).format(elegido.fecha) : "";
    const btn = refs.dias.querySelector('[aria-pressed="true"]');
    if (btn) requestAnimationFrame(() => { refs.dias.scrollLeft = Math.max(0, btn.offsetLeft - refs.dias.offsetLeft - 18); });
    if (elegido && cita.hora != null && !elegido.horas.some((x) => x.m === cita.hora && x.libre)) cita.hora = null;
    pintarHoras(elegido);
  }
  function pintarHoras(d) {
    if (!d) { reemplazar(refs.horas, h("p", { class: "sin-horas" }, tr("No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio."))); pintarResumen(); return; }
    const grupo = (titulo, lista) => lista.length ? [h("p", { class: "franja-t" }, icono("reloj"), tr(titulo)),
      h("div", { class: "horas", role: "group", "aria-label": tr(titulo) }, lista.map((x) => h("button", { class: "hora" + (x.libre ? "" : " ocupada"), type: "button", disabled: !x.libre,
        "aria-pressed": String(cita.hora === x.m), "aria-label": textoHora(x.m) + (x.libre ? "" : ". " + tr("Ocupada")),
        onclick: (e) => { cita.hora = x.m; refs.horas.querySelectorAll(".hora").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); ocultarError(); pintarResumen(); } }, textoHora(x.m))))] : null;
    reemplazar(refs.horas, grupo("Mañana", d.horas.filter((x) => x.m < 720)), grupo("Tarde", d.horas.filter((x) => x.m >= 720 && x.m < 1080)), grupo("Noche", d.horas.filter((x) => x.m >= 1080)));
    pintarResumen();
  }
  function pintarResumen() {
    if (!refs.resumen) return;
    const partes = [];
    if (cita.dia && cita.hora != null) {
      const b = BARBEROS.find((x) => x.id === cita.barbero);
      partes.push(h("div", { class: "resumen-cita" }, icono("calendario"),
        h("div", null, h("b", null, fmt({ weekday: "long", day: "numeric", month: "long" }).format(desdeClave(cita.dia)) + " · " + textoHora(cita.hora)),
          elegidos.size ? h("span", null, [...elegidos].map((id) => buscar(id).nombre).join(" + ")) : null,
          b ? h("span", null, tr("Con") + " " + b.nombre) : null)));
    }
    if (limpiar(CITA.nota, 220)) partes.push(h("p", { class: "nota-cita" }, limpiar(CITA.nota, 220)));
    reemplazar(refs.resumen, partes);
    armarEnlace();
  }
  function ocultarError() { if (refs.error) refs.error.hidden = true; }
  function mensaje() {
    const b = BARBEROS.find((x) => x.id === cita.barbero);
    let m = "💈 *Reserva — " + sitio.nombre + "*\n\n";
    if (cita.apartada) m += "✅ *Ya aparté esta hora en la agenda de la página.*\n\n";
    m += "*Cliente:* " + limpiar(refs.nombre && refs.nombre.value, 80) + "\n";
    if (limpiar(refs.telefono && refs.telefono.value, 20)) m += "*Teléfono:* " + limpiar(refs.telefono.value, 20) + "\n";
    if (elegidos.size) {
      m += "*Servicios:*\n" + [...elegidos].map((id) => { const t = buscar(id); return "• " + t.nombre + " — " + (t.desde ? "desde " : "") + usd(precio(t)); }).join("\n") + "\n";
      m += "*Total: " + (hayDesde() ? "desde " : "") + usd(totalPrecio()) + "*" + (totalDur() ? " (" + totalDur() + " min)" : "") + "\n";
    }
    if (BARBEROS.length > 1) m += "*Barbero:* " + (b ? b.nombre : "El que esté libre") + "\n";
    if (cita.dia) m += "*Día:* " + fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }, "es-VE").format(desdeClave(cita.dia)) + "\n";
    if (cita.hora != null) m += "*Hora:* " + textoHora(cita.hora) + (cita.apartada ? " a " + textoHora(cita.hora + largoCita()) : "") + "\n";
    const nota = limpiar(refs.nota && refs.nota.value, 300);
    if (nota) m += "\n*Nota:* " + nota + "\n";
    m += cita.apartada ? "\n_Quedo atento a la confirmación._" : "\n_Reserva enviada desde la página. Quedo atento a la confirmación._";
    return m;
  }
  function armarEnlace() { if (refs.enviar) refs.enviar.href = EU.wa(mensaje()); }
  function error(texto, el) {
    refs.error.textContent = tr(texto); refs.error.hidden = false;
    if (el) { el.classList.add("error"); el.scrollIntoView({ block: "center", behavior: sinMovimiento() ? "auto" : "smooth" }); if (el.focus) el.focus({ preventScroll: true }); }
  }
  function faltaAlgo() {
    if (!elegidos.size) { error("Elige al menos un servicio."); refs.servicios.scrollIntoView({ block: "center", behavior: sinMovimiento() ? "auto" : "smooth" }); return true; }
    if (!cita.dia) { error("No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio."); return true; }
    if (cita.hora == null) { error("Elige la hora de tu cita."); refs.horas.scrollIntoView({ block: "center", behavior: sinMovimiento() ? "auto" : "smooth" }); return true; }
    if (limpiar(refs.nombre.value, 80).length < 2) { error("Escribe tu nombre.", refs.nombre); return true; }
    // Completo como se escribe en el país del negocio (en Venezuela, 0414 123 4567)
    if (refs.telefono.value.replace(/\D/g, "").length < EU.pais.digitosTel) { error("Escribe tu teléfono completo, por ejemplo " + EU.pais.ejemploTel + ".", refs.telefono); return true; }
    return false;
  }
  function recordarCliente() {
    EU.registrarPedido({ items: [...elegidos].map((id) => { const t = buscar(id); return { nombre: t.nombre, cantidad: 1, precio: precio(t) }; }), total: totalPrecio(), tipo: "Reserva" });
    memoria.recordar({ nombre: refs.nombre.value });
    guardar({ nombre: limpiar(refs.nombre.value, 80), telefono: limpiar(refs.telefono.value, 20) });
  }
  function enviar(e) {
    if (faltaAlgo()) { e.preventDefault(); return; }
    if (EU.enPanel) { e.preventDefault(); avisar("En la vista previa no se envían mensajes."); return; }
    armarEnlace();
    recordarCliente();
    setTimeout(listo, 400);
  }
  // Con agenda: primero se aparta la hora en la base de datos, después se avisa por WhatsApp
  async function apartar() {
    if (faltaAlgo()) return;
    const ini = new Date(EU.instante(cita.dia, cita.hora));
    const fin = new Date(ini.getTime() + largoCita() * 60000);
    const b = BARBEROS.find((x) => x.id === cita.barbero);
    const boton = refs.apartar;
    boton.disabled = true; boton.lastChild.textContent = tr("Apartando tu hora…");
    try {
      await EU.agenda.reservar({
        p_sitio: sitio.id, p_inicio: ini.toISOString(), p_fin: fin.toISOString(), p_recurso: cita.barbero || "", p_recurso_nombre: b ? b.nombre : "",
        p_servicio: [...elegidos].map((id) => buscar(id).nombre).join(" + "), p_cliente: limpiar(refs.nombre.value, 80), p_telefono: limpiar(refs.telefono.value, 20),
        p_nota: limpiar(refs.nota.value, 300), p_capacidad: CUPO,
        p_datos: { total: totalPrecio(), desde: hayDesde(), minutos: largoCita() },
      });
      cita.apartada = true;
      recordarCliente();
      listo();
    } catch (err) {
      boton.disabled = false; boton.lastChild.textContent = tr("Apartar mi hora");
      if (EU.agenda.esOcupada(err)) {
        await EU.agenda.cargar(CITA.dias, true);
        cita.hora = null; pintarDias();
        error("Esa hora ya se ocupó. Elige otra, por favor.");
      } else if (err.red) {
        error("No pudimos apartar la hora en línea. Envía tu reserva por WhatsApp y te confirmamos.");
        reemplazar($("cita-pie"), refs.error, refs.enviar);
        armarEnlace();
      } else error(err.message);
    }
  }
  function listo() {
    const b = BARBEROS.find((x) => x.id === cita.barbero);
    const apartada = !!cita.apartada;
    armarEnlace();
    reemplazar($("cita-cuerpo"), h("div", { class: "listo" }, h("div", { class: "ok" }, icono("check")),
      h("h3", null, apartada ? tr("¡Tu hora quedó apartada!") : tr("¡Reserva lista!")),
      h("p", null, apartada ? tr("Ya está en la agenda de la barbería. Envíanos el aviso por WhatsApp y te confirmamos.") : tr("Te abrimos WhatsApp con tu reserva. Envíala y te confirmamos la hora.")),
      h("div", { class: "resumen-cita", style: "text-align:left;margin-top:18px" }, icono("calendario"),
        h("div", null, h("b", null, fmt({ weekday: "long", day: "numeric", month: "long" }).format(desdeClave(cita.dia)) + " · " + textoHora(cita.hora)),
          h("span", null, [...elegidos].map((id) => buscar(id).nombre).join(" + ")), b ? h("span", null, tr("Con") + " " + b.nombre) : null))));
    reemplazar($("cita-pie"),
      h("a", { class: "boton wa ancho", href: refs.enviar.href, target: "_blank", rel: "noopener" }, apartada ? tr("Enviar aviso por WhatsApp") : tr("Abrir WhatsApp otra vez")),
      h("button", { class: "boton sec ancho", type: "button", "data-cerrar": "" }, tr("Listo")));
    elegidos.clear(); cita.hora = null; cita.apartada = false;
    actualizarElegidos();
  }

  if (EU.whatsapp()) $("dock-wa").href = EU.wa("Hola, quisiera información sobre " + sitio.nombre + ".");
  else $("dock-wa").hidden = true;
  actualizarElegidos();
  document.querySelectorAll(".eu-mascota-flota").forEach((el) => el.remove());

  /* ───────── Textos propios en otros idiomas ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      "Servicios": ["Services", "Serviços", "Servizi"], "Cortes": ["Cuts", "Cortes", "Tagli"], "Barberos": ["Barbers", "Barbeiros", "Barbieri"], "Contacto": ["Contact", "Contato", "Contatti"],
      "Reservar": ["Book", "Reservar", "Prenota"], "Reservar mi cita": ["Book my appointment", "Reservar meu horário", "Prenota il mio appuntamento"],
      "Ver servicios y precios": ["See services and prices", "Ver serviços e preços", "Vedi servizi e prezzi"],
      "La carta": ["The menu", "O cardápio", "Il listino"],
      "Toca + en lo que quieras y reserva tu hora con todo junto.": ["Tap + on what you want and book your time with everything together.", "Toque em + no que quiser e reserve seu horário com tudo junto.", "Tocca + su ciò che vuoi e prenota l'orario con tutto insieme."],
      "Trabajos": ["Our work", "Trabalhos", "Lavori"], "Nuestros cortes": ["Our cuts", "Nossos cortes", "I nostri tagli"],
      "El equipo": ["The team", "A equipe", "Il team"], "Los barberos": ["The barbers", "Os barbeiros", "I barbieri"],
      "Ven a vernos": ["Come see us", "Venha nos ver", "Vieni a trovarci"], "El local": ["The shop", "O salão", "Il locale"],
      "Opiniones": ["Reviews", "Avaliações", "Recensioni"], "Lo que dicen": ["What they say", "O que dizem", "Cosa dicono"],
      "Preguntas frecuentes": ["Frequently asked questions", "Perguntas frequentes", "Domande frequenti"], "Dudas": ["Questions", "Dúvidas", "Dubbi"],
      "¿Te toca corte?": ["Time for a cut?", "Hora de cortar?", "È ora di un taglio?"],
      "Elige tu barbero, el día y la hora. Te confirmamos por WhatsApp.": ["Choose your barber, day and time. We'll confirm on WhatsApp.", "Escolha seu barbeiro, o dia e a hora. Confirmamos pelo WhatsApp.", "Scegli barbiere, giorno e ora. Ti confermiamo su WhatsApp."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Escríbenos por WhatsApp": ["Message us on WhatsApp", "Fale conosco pelo WhatsApp", "Scrivici su WhatsApp"],
      "Cerrar": ["Close", "Fechar", "Chiudi"], "Barbería": ["Barbershop", "Barbearia", "Barberia"], "Abierto ahora": ["Open now", "Aberto agora", "Aperto ora"], "Foto": ["Photo", "Foto", "Foto"],
      "Desde": ["From", "A partir de", "Da"], "desde": ["from", "a partir de", "da"], "El más pedido": ["Most popular", "O mais pedido", "Il più richiesto"],
      "Quitar de mi reserva": ["Remove from my booking", "Tirar da minha reserva", "Togli dalla prenotazione"], "Agregar a mi reserva": ["Add to my booking", "Adicionar à minha reserva", "Aggiungi alla prenotazione"],
      "Pronto publicaremos nuestros servicios.": ["We'll publish our services soon.", "Em breve publicaremos nossos serviços.", "Presto pubblicheremo i nostri servizi."],
      "Agregado a tu reserva": ["Added to your booking", "Adicionado à sua reserva", "Aggiunto alla prenotazione"], "servicio": ["service", "serviço", "servizio"], "servicios": ["services", "serviços", "servizi"],
      "Ver foto": ["View photo", "Ver foto", "Vedi foto"], "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"], "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"], "Fotos": ["Photos", "Fotos", "Foto"],
      "Días que trabaja": ["Working days", "Dias de trabalho", "Giorni di lavoro"], "Reservar con": ["Book with", "Reservar com", "Prenota con"],
      "Lun": ["Mon", "Seg", "Lun"], "Mar": ["Tue", "Ter", "Mar"], "Mié": ["Wed", "Qua", "Mer"], "Jue": ["Thu", "Qui", "Gio"], "Vie": ["Fri", "Sex", "Ven"], "Sáb": ["Sat", "Sáb", "Sab"], "Dom": ["Sun", "Dom", "Dom"],
      "Tasa del día": ["Today's rate", "Taxa do dia", "Tasso del giorno"], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
      "¿Qué te vas a hacer?": ["What would you like?", "O que você vai fazer?", "Cosa ti fai?"], "¿Con quién?": ["With whom?", "Com quem?", "Con chi?"], "El que esté libre": ["Whoever is free", "Quem estiver livre", "Chi è libero"],
      "Elige el día": ["Choose the day", "Escolha o dia", "Scegli il giorno"], "Elige la hora": ["Choose the time", "Escolha a hora", "Scegli l'ora"],
      "Nombre y apellido": ["First and last name", "Nome e sobrenome", "Nome e cognome"], "Ej: quiero el fade bajo con raya al lado": ["E.g. low fade with a side part", "Ex: quero o degradê baixo com risca do lado", "Es: sfumatura bassa con riga di lato"],
      "Tus datos": ["Your details", "Seus dados", "I tuoi dati"], "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Nota para el barbero": ["Note for the barber", "Nota para o barbeiro", "Nota per il barbiere"], "(opcional)": ["(optional)", "(opcional)", "(facoltativo)"],
      "Reservar por WhatsApp": ["Book on WhatsApp", "Reservar pelo WhatsApp", "Prenota su WhatsApp"],
      "Teléfono (WhatsApp)": ["Phone (WhatsApp)", "Telefone (WhatsApp)", "Telefono (WhatsApp)"], "Ej: 0414 123 4567": ["E.g. 0414 123 4567", "Ex: 0414 123 4567", "Es: 0414 123 4567"],
      "Apartar mi hora": ["Book my time", "Reservar meu horário", "Prenota il mio orario"], "Apartando tu hora…": ["Booking your time…", "Reservando seu horário…", "Prenotazione in corso…"],
      "Ocupada": ["Taken", "Ocupado", "Occupato"], "Esa hora ya se ocupó. Elige otra, por favor.": ["That time was just taken. Please choose another.", "Esse horário acabou de ser ocupado. Escolha outro, por favor.", "Quell'orario è stato appena preso. Scegline un altro, per favore."],
      "Escribe tu teléfono completo, por ejemplo 0414 123 4567.": ["Enter your full phone number, e.g. 0414 123 4567.", "Escreva seu telefone completo, por exemplo 0414 123 4567.", "Scrivi il numero completo, ad esempio 0414 123 4567."],
      "No pudimos apartar la hora en línea. Envía tu reserva por WhatsApp y te confirmamos.": ["We couldn't book the time online. Send your booking on WhatsApp and we'll confirm.", "Não conseguimos reservar o horário online. Envie sua reserva pelo WhatsApp e confirmamos.", "Non siamo riusciti a prenotare online. Invia la prenotazione su WhatsApp e ti confermiamo."],
      "¡Tu hora quedó apartada!": ["Your time is booked!", "Seu horário está reservado!", "Il tuo orario è prenotato!"],
      "Ya está en la agenda de la barbería. Envíanos el aviso por WhatsApp y te confirmamos.": ["It's in the barbershop's schedule. Send us the notice on WhatsApp and we'll confirm.", "Já está na agenda da barbearia. Envie o aviso pelo WhatsApp e confirmamos.", "È nell'agenda della barberia. Inviaci l'avviso su WhatsApp e ti confermiamo."],
      "Enviar aviso por WhatsApp": ["Send notice on WhatsApp", "Enviar aviso pelo WhatsApp", "Invia avviso su WhatsApp"], "Ver todos los servicios": ["See all services", "Ver todos os serviços", "Vedi tutti i servizi"],
      "Total desde": ["Total from", "Total a partir de", "Totale da"], "Total": ["Total", "Total", "Totale"], "Sin horas disponibles": ["No times available", "Sem horários disponíveis", "Nessun orario disponibile"],
      "No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio.": ["No times available in the coming days. Message us on WhatsApp and we'll find you a slot.", "Não há horários nos próximos dias. Fale conosco pelo WhatsApp e encontramos um espaço.", "Nessun orario nei prossimi giorni. Scrivici su WhatsApp e ti troviamo uno spazio."],
      "Mañana": ["Morning", "Manhã", "Mattina"], "Tarde": ["Afternoon", "Tarde", "Pomeriggio"], "Noche": ["Evening", "Noite", "Sera"], "Con": ["With", "Com", "Con"],
      "Elige al menos un servicio.": ["Choose at least one service.", "Escolha pelo menos um serviço.", "Scegli almeno un servizio."], "Elige la hora de tu cita.": ["Choose the time of your appointment.", "Escolha a hora do seu horário.", "Scegli l'ora dell'appuntamento."],
      "Escribe tu nombre.": ["Enter your name.", "Escreva seu nome.", "Scrivi il tuo nome."], "¡Reserva lista!": ["Booking ready!", "Reserva pronta!", "Prenotazione pronta!"],
      "Te abrimos WhatsApp con tu reserva. Envíala y te confirmamos la hora.": ["We opened WhatsApp with your booking. Send it and we'll confirm the time.", "Abrimos o WhatsApp com sua reserva. Envie e confirmamos o horário.", "Ti abbiamo aperto WhatsApp con la prenotazione. Inviala e ti confermiamo l'orario."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Listo": ["Done", "Pronto", "Fatto"],
      "Secciones": ["Sections", "Seções", "Sezioni"], "Fotos del banner": ["Banner photos", "Fotos do banner", "Foto del banner"],
      "Puedes reservar tu cita y te respondemos apenas abramos.": ["You can book your appointment and we'll reply as soon as we open.", "Você pode reservar seu horário e responderemos assim que abrirmos.", "Puoi prenotare e ti risponderemo appena apriamo."],
    };
    const PAT = [
      [/^Reservar con (.+)$/, ["Book with $1", "Reservar com $1", "Prenota con $1"]],
      [/^Con ([A-ZÁÉÍÓÚÑ][\wáéíóúñü.'-]*(?: (?:(?:de|del|la|las|los|y) )*[A-ZÁÉÍÓÚÑ][\wáéíóúñü.'-]*)*)$/, ["With $1", "Com $1", "Con $1"]], // solo nombres («Con Andrés»), no las descripciones («Con pinza y gel»)
      [/^Foto (\d+)$/, ["Photo $1", "Foto $1", "Foto $1"]],
      [/^Ver foto (\d+)$/, ["View photo $1", "Ver foto $1", "Vedi foto $1"]],
      [/^Reservar · (desde )?(\$[\d.,]+|[\d.,]+ €)$/, (m) => ["Book · ", "Reservar · ", "Prenota · "][EU.idiomaCol] + (m[1] ? ["from ", "a partir de ", "da "][EU.idiomaCol] : "") + m[2]],
      [/^(\d+) servicios?( · \d+ min)?$/, (m) => m[1] + " " + (m[1] === "1" ? ["service", "serviço", "servizio"] : ["services", "serviços", "servizi"])[EU.idiomaCol] + (m[2] || "")],
      [/^desde (\$[\d.,]+|[\d.,]+ €)$/, ["from $1", "a partir de $1", "da $1"]],
      [/^Total( desde)? · (\d+) min$/, (m) => (m[1] ? ["Total from", "Total a partir de", "Totale da"] : ["Total", "Total", "Totale"])[EU.idiomaCol] + " · " + m[2] + " min"],
      [/^Ver todos los servicios \((\d+)\)$/, ["See all services ($1)", "Ver todos os serviços ($1)", "Vedi tutti i servizi ($1)"]],
      [/^Tasa del día: (.+)$/, ["Today's rate: $1", "Taxa do dia: $1", "Tasso del giorno: $1"]],
      [/^(Quitar de mi reserva|Agregar a mi reserva): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
