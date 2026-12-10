/* Plantilla Salón de belleza: la agenda de recepción. Arriba, la tapa de laca con el nombre en relieve, si
   está abierto y la foto pegada (cambia sola) con su nota adhesiva. Debajo, las anillas y la página del
   día: una columna por estilista con sus próximas horas libres escritas a mano, que se tocan para
   apartarlas, y flechas para pasar de día. Al lado (debajo en el teléfono), la lista de precios con una
   pestaña de color por área: cada servicio es un renglón con su casilla en el margen. Después, el equipo
   en fichas con clip, los trabajos pegados en una tira, el salón con sus sellos, el libro de visitas, las
   preguntas y la contratapa. La reserva, las horas libres, el abono y el aviso por WhatsApp los hace el
   motor compartido (core/belleza.js). Todo lo que escribe el dueño se pinta con textContent. */
EU.alListo(function (sitio) {
  "use strict";
  textosPropios();
  const COL = window.EU_CATALOGOS.color;
  const OSCURA = "#22121A";
  const PALETA = ["#FF8A73", "#8E4A9E", "#B9A7E6", "#2BA59A", "#8FDCC2", "#F4A6C0", "#E8B84A", "#7FB3E8", "#F2B880", "#A7C957"];
  const contraste = (a, b) => { const x = COL.luz(a), y = COL.luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const largo6 = (x) => { const s = String(x || "").trim(); return /^#[0-9a-f]{3}$/i.test(s) ? "#" + s.slice(1).split("").map((d) => d + d).join("") : s; };

  // El color de cada pestaña lo elige el dueño (solo se acepta #rrggbb o #rgb). La letra va en blanco o en
  // tinta oscura, la que más se lea; si ninguna llega a 4,5:1, el color se oscurece o aclara un poco.
  const AREAS = ((sitio.c.catalogo && sitio.c.catalogo.categorias) || []).filter((k) => k && k.id);
  const pares = {};
  function parDe(id) {
    if (pares[id]) return pares[id];
    const i = Math.max(0, AREAS.findIndex((k) => k.id === id));
    let fondo = COL.valido(largo6(AREAS[i] && AREAS[i].color)) || PALETA[i % PALETA.length];
    const blanca = contraste(fondo, "#FFFFFF") >= contraste(fondo, OSCURA), tinta = blanca ? "#FFFFFF" : OSCURA;
    for (let n = 0; n < 14 && contraste(fondo, tinta) < 4.6; n++) fondo = COL.mezclar(fondo, blanca ? "#000000" : "#FFFFFF", 0.08);
    return (pares[id] = { fondo, tinta });
  }
  function pintarArea(el, id) {
    const p = parDe(id);
    el.style.setProperty("--area", p.fondo);
    el.style.setProperty("--sobre-area", p.tinta);
    return el;
  }
  // La pestañita de color del área junto a cada servicio en la hoja de reserva
  function tabMini(t) {
    const s = document.createElement("span");
    s.className = "tab-mini";
    s.setAttribute("aria-hidden", "true");
    return pintarArea(s, t.cat);
  }

  const B = EU.belleza(sitio, {
    plantilla: "salon", emoji: "✨", icono: "tijera", areas: true, foto: true, muestra: tabMini,
    trazos: {
      casilla: '<path d="M4.6 4.3c4.9-.6 9.9-.5 14.9-.2.5 5.2.5 10.4.1 15.6-5.1.4-10.2.4-15.3.1-.5-5.2-.4-10.4.3-15.5Z"/>',
      palomita: '<path d="M3.6 12.9c2 1.3 3.6 3.3 4.9 5.9 2.7-5.8 6.7-10.7 12-14.9"/>',
    },
    textos: {
      pasoServicios: "¿Qué te vas a hacer?", conQuien: "¿Quién te atiende?",
      notaLabel: "Nota para el salón", notaEjemplo: "Ej: largo de tu cabello, si es tu primera vez, alergias",
      agenda: "Ya está en la agenda del salón. Envíanos el aviso por WhatsApp y te confirmamos.",
    },
  });
  const { c, h, reemplazar, icono, limpiar, tr, usd, $ } = B;
  const PORTADA = Object.assign({ etiqueta: "", nota: "", cambiar: true, fotos: [], datos: [] }, c.portada || {});
  const LOCALE = (EU.idiomaInfo && EU.idiomaInfo.locale) || "es-VE";
  const ORDEN_DIAS = ["1", "2", "3", "4", "5", "6", "0"];
  const enMovimiento = () => !B.sinMovimiento() && !EU.enPanel;
  const comportamiento = () => (B.sinMovimiento() ? "auto" : "smooth");
  const MQ = matchMedia("(min-width:1100px)");
  const ancha = () => MQ.matches;
  const miniatura = (u) => (EU.miniatura || EU.url)(u);
  const lista = (xs) => { try { return new Intl.ListFormat(LOCALE, { style: "long", type: "conjunction" }).format(xs); } catch (_) { return xs.join(", "); } };
  // El clip de la ficha del equipo (alto y delgado, por eso no usa la caja de 24 de los íconos)
  function clip() {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 16 44");
    s.setAttribute("class", "svg");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = '<path d="M11 13v20.5a3.5 3.5 0 0 1-7 0V7.5a5 5 0 0 1 10 0V31"/>';
    return h("span", { class: "clip", "aria-hidden": "true" }, s);
  }

  /* ───────── Cabecera ───────── */
  const logo = miniatura(c.negocio.logo);
  reemplazar($("marca"),
    logo ? h("img", { class: "marca-logo", src: logo, alt: "", "data-eu-logo": "" }) : h("span", { class: "marca-ico", "aria-hidden": "true" }, icono("tijera")),
    h("span", { class: "marca-txt" }, h("b", null, sitio.nombre), h("span", null, limpiar(PORTADA.etiqueta, 40) || tr("Salón de belleza"))));

  /* ───────── La tapa: nombre, si está abierto, la foto pegada y la nota ───────── */
  $("nombre").textContent = sitio.nombre;
  const eslogan = limpiar(c.negocio.eslogan, 90);
  $("eslogan").textContent = eslogan;
  $("eslogan").hidden = !eslogan;
  function pintarEstado() {
    const est = EU.estado();
    reemplazar($("estado-fila"), h("span", { class: "estado" + (est.abierto ? "" : " cerrado") }, h("span", { class: "punto", "aria-hidden": "true" }), est.texto));
  }
  pintarEstado();

  const FOTOS = (PORTADA.fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 4);
  let actual = 0, reloj = null;
  FOTOS.forEach((u, i) => $("fotos").appendChild(B.imagen(u, "(min-width:1100px) 390px, (min-width:600px) 210px, 108px",
    { class: i === 0 ? "activa" : null, loading: i === 0 ? "eager" : "lazy", fetchpriority: i === 0 ? "high" : null })));
  function mostrar(i) {
    actual = i;
    [...$("fotos").children].forEach((im, k) => im.classList.toggle("activa", k === i));
    [...$("puntos").children].forEach((b, k) => b.setAttribute("aria-current", String(k === i)));
  }
  const pasar = (d) => { if (FOTOS.length > 1) mostrar((actual + d + FOTOS.length) % FOTOS.length); };
  function reiniciar() {
    clearInterval(reloj);
    if (FOTOS.length > 1 && PORTADA.cambiar !== false && !B.sinMovimiento()) reloj = setInterval(() => { if (!document.hidden) pasar(1); }, 5200);
  }
  if (FOTOS.length > 1) {
    $("puntos").hidden = false;
    reemplazar($("puntos"), FOTOS.map((_, i) => h("button", { type: "button", "aria-label": tr("Foto") + " " + (i + 1), "aria-current": String(i === 0),
      onclick: () => { mostrar(i); reiniciar(); } })));
  }
  $("ver-foto").addEventListener("click", () => { if (FOTOS.length) B.abrirVisor(FOTOS, actual); });
  let x0 = null;
  const marco = document.querySelector(".foto-marco");
  marco.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  marco.addEventListener("touchend", (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) { pasar(dx < 0 ? 1 : -1); reiniciar(); }
  }, { passive: true });
  reiniciar();

  const nota = limpiar(PORTADA.nota, 40);
  $("postit").textContent = nota;
  $("postit").hidden = !nota;
  if (!FOTOS.length) {
    $("foto-col").hidden = true;
    // Sin fotos, la nota se pega junto al nombre
    if (nota) { $("postit").classList.add("suelta"); document.querySelector(".tapa-txt").appendChild($("postit")); }
  }

  /* ───────── La página del día: una columna por estilista ───────── */
  const COLS = B.EQUIPO.length ? B.EQUIPO : [null];
  const ULTIMO = B.reservas ? Math.max(3, Math.min(120, Math.round(Number(B.CITA.dias) || 30))) - 1 : 13;
  const N = () => (ancha() ? 7 : 4); // renglones por columna
  const fechaDe = (i) => { const [a, m, d] = EU.hoyISO().split("-").map(Number); return new Date(a, m - 1, d + i); }; // desde hoy donde está el negocio
  const abreEse = (f, i) => {
    const H = c.negocio.horario || {}, v = H[f.getDay()] || H[String(f.getDay())];
    return Array.isArray(v) && !!v[0] && !!v[1] && !(i === 0 && c.hoy && c.hoy.cerrado);
  };
  const trabajaEse = (p, f) => !p || B.diasDe(p).includes(String(f.getDay()));
  const libresDe = (p, f) => B.horasDelDia(f, p ? p.id : "").filter((x) => x.libre);
  // La próxima hora libre después del día que se ve (de esa persona, o de quien esté libre)
  function proximaDesde(p, i) {
    for (let j = i + 1; j <= Math.max(ULTIMO, i + 1); j++) {
      const f = fechaDe(j), x = libresDe(p, f)[0];
      if (x) return { f, clave: B.claveDia(f), m: x.m };
    }
    return null;
  }
  function modelo(i) {
    const f = fechaDe(i), n = N();
    if (!abreEse(f, i)) return { f, cerrado: true, prox: B.reservas ? proximaDesde(null, i) : null };
    return {
      f, cols: COLS.map((p) => {
        const trabaja = trabajaEse(p, f);
        if (!B.reservas) return { p, tipo: trabaja ? "trabaja" : "descansa" };
        if (!trabaja) return { p, tipo: "descansa", prox: proximaDesde(p, i) };
        const horas = B.horasDelDia(f, p ? p.id : ""), libres = horas.filter((x) => x.libre).map((x) => x.m);
        if (!libres.length) return { p, tipo: horas.length ? "llena" : i === 0 ? "tarde" : "sin", prox: proximaDesde(p, i) };
        const cupo = p ? n : n * 2, ver = libres.length > cupo ? libres.slice(0, cupo - 1) : libres;
        return { p, tipo: "libres", horas: ver, mas: libres.length - ver.length };
      }),
    };
  }
  // Cuál es el primer día con horas libres (si hoy ya no quedan, la página abre en mañana)
  function primerDia() {
    for (let i = 0; i <= Math.min(14, ULTIMO); i++) {
      const f = fechaDe(i);
      if (!abreEse(f, i)) continue;
      if (!B.reservas || COLS.some((p) => trabajaEse(p, f) && libresDe(p, f).length)) return i;
    }
    return 0;
  }
  function cabeza(p, idN) {
    if (!p) return h("div", { class: "col-cab" }, h("span", { class: "col-cara" }), h("p", { class: "col-nom", id: idN }, tr("Horas libres")));
    const nombre = limpiar(p.nombre, 40), cargo = limpiar(p.cargo, 60), a = B.areasDe(p);
    const areas = a ? B.CATS.filter((k) => a.includes(k.id)) : B.CATS;
    return h("div", { class: "col-cab" },
      h("div", { class: "col-cara" },
        EU.url(p.foto) ? h("img", { class: "col-foto", src: miniatura(p.foto), alt: "", decoding: "async" }) : h("span", { class: "col-ini", "aria-hidden": "true" }, B.iniciales(nombre)),
        h("span", { class: "col-meta" },
          h("span", { class: "col-areas", "aria-hidden": "true" }, areas.slice(0, 8).map((k) => pintarArea(h("i"), k.id))),
          cargo ? h("span", { class: "col-cargo" }, cargo) : null)),
      h("p", { class: "col-nom", id: idN }, nombre));
  }
  function pintarTitulo(f) {
    const rel = dia <= 1;
    const nom = rel ? B.cuandoTexto(f) : B.fmt({ weekday: "long" }).format(f);
    $("dia-nom").textContent = nom.charAt(0).toUpperCase() + nom.slice(1);
    const corta = B.fmt(rel ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" }).format(f).replace(/\./g, "");
    const larga = B.fmt(rel ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "long" }).format(f);
    reemplazar($("dia-fecha"), h("span", { class: "corta" }, corta), h("span", { class: "larga" }, larga));
    $("dia-ant").disabled = dia <= 0;
    $("dia-sig").disabled = dia >= ULTIMO;
  }
  const TXT = { descansa: "Descansa", llena: "Agenda llena", tarde: "Ya no quedan horas", sin: "Sin horas", trabaja: "Atiende" };
  let dia = primerDia(), firmaHoy = "";
  // Pinta la página del día; sin «forzar», solo si cambió algo (una hora que pasó o que se ocupó)
  function pintarHoy(forzar) {
    const m = modelo(dia);
    const firma = dia + "|" + N() + "|" + JSON.stringify(m, (k, v) => (k === "p" ? (v ? v.id : "") : v));
    if (!forzar && firma === firmaHoy) return;
    firmaHoy = firma;
    pintarTitulo(m.f);
    const activo = document.activeElement, foco = activo && $("columnas").contains(activo) ? activo.dataset.foco : null;
    let k = 0;
    const tinta = (txt) => h("span", { class: "tinta", style: "--i:" + k++ }, txt);
    const renglon = (cls, txt) => h("li", null, h("p", { class: cls }, tr(txt)));
    const idP = (p) => (p ? p.id : "");
    const siguiente = (p, x, titulo) => (x
      ? [renglon("prox-t", titulo), h("li", { class: "dos" }, h("button", { class: "proxima-c", type: "button", "data-foco": "prox-" + idP(p),
        onclick: () => B.abrirCita({ persona: idP(p), dia: x.clave, hora: x.m }) }, tinta(B.cuandoTexto(x.f)), " ", tinta(B.textoHora(x.m))))]
      : [renglon("prox-t", "Sin horas libres por ahora")]);
    if (m.cerrado) {
      reemplazar($("columnas"), h("div", { class: "hoy-vacia" }, h("ul", { class: "libres" },
        renglon("descansa", dia === 0 ? "Hoy el salón está cerrado." : "Ese día el salón está cerrado."),
        B.reservas ? siguiente(null, m.prox, "Próxima hora libre:") : null)));
    } else {
      const clave = B.claveDia(m.f);
      reemplazar($("columnas"), m.cols.map((x) => {
        const p = x.p, idN = "cn-" + (p ? p.id : "todos"), items = [];
        if (x.tipo === "libres") {
          x.horas.forEach((hm) => items.push(h("li", null, h("button", { class: "libre", type: "button", "data-foco": idP(p) + "@" + hm,
            onclick: () => B.abrirCita({ persona: idP(p), dia: clave, hora: hm }) }, tinta(B.textoHora(hm))))));
          if (x.mas > 0) items.push(h("li", null, h("button", { class: "mas-horas", type: "button", "data-foco": "mas-" + idP(p),
            onclick: () => B.abrirCita({ persona: idP(p), dia: clave }) }, tinta(tr("+" + x.mas + " más")))));
        } else {
          items.push(renglon(x.tipo === "trabaja" ? "descansa trabaja" : "descansa", TXT[x.tipo]));
          if (B.reservas) items.push(siguiente(p, x.prox, "Próxima libre:"));
        }
        return h("div", { class: "col" + (p ? "" : " ancha"), role: "group", "aria-labelledby": idN }, cabeza(p, idN), h("ul", { class: "libres" }, items));
      }));
    }
    if (foco) {
      const b = [...$("columnas").querySelectorAll("[data-foco]")].find((x) => x.dataset.foco === foco) || $("columnas").querySelector("button");
      if (b) b.focus({ preventScroll: true });
    }
  }
  if (!B.reservas) $("hoy-ayuda").textContent = tr("Escríbenos para apartar tu hora.");
  // Sin servicios publicados, la pista de «elígelos en la lista de precios» no lleva a nada
  if (!B.SERVS.length) $("hoy-pie-txt").hidden = true;
  // La nota del salón para la clienta, escrita a mano en los renglones libres de la página (en la computadora)
  const notaCita = B.reservas ? limpiar(B.CITA.nota, 220) : "";
  if (notaCita) { reemplazar($("nota-hoy"), h("b", null, tr("Recuerda:")), " ", notaCita); $("nota-hoy").hidden = false; }
  $("t-hoy").setAttribute("aria-live", "polite");
  pintarHoy(true);
  function irDia(i) {
    i = Math.max(0, Math.min(ULTIMO, i));
    if (i === dia) return;
    dia = i;
    pintarHoy(true);
    escribir();
  }
  $("dia-ant").addEventListener("click", () => { irDia(dia - 1); if ($("dia-ant").disabled) $("dia-sig").focus(); });
  $("dia-sig").addEventListener("click", () => { irDia(dia + 1); if ($("dia-sig").disabled) $("dia-ant").focus(); });

  // El momento: las horas libres se escriben a mano, una tras otra, cuando la página se ve (y al pasar de día).
  // Si la agenda en línea está cargando, se espera a tenerla (máximo un instante) para escribir lo cierto.
  let agendaLista = !(EU.agenda && EU.agenda.activa), pendiente = false, relojTinta = null;
  function escribir() {
    const el = $("columnas");
    el.classList.remove("por-escribir");
    if (!enMovimiento()) return;
    el.classList.remove("escribir");
    void el.offsetWidth;
    el.classList.add("escribir");
    clearTimeout(relojTinta);
    relojTinta = setTimeout(() => el.classList.remove("escribir"), 1000 + el.querySelectorAll(".tinta").length * 55);
  }
  const pedirEscribir = () => { if (agendaLista) escribir(); else pendiente = true; };
  function agendaCargada() {
    if (agendaLista) return;
    agendaLista = true;
    if (pendiente) { pendiente = false; escribir(); }
  }
  if (enMovimiento() && "IntersectionObserver" in window) {
    $("columnas").classList.add("por-escribir");
    const io = new IntersectionObserver((ents) => {
      if (!ents.some((e) => e.isIntersecting)) return;
      io.disconnect();
      pedirEscribir();
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.1 });
    io.observe($("columnas"));
    setTimeout(agendaCargada, 900);
  }
  B.alAgenda(() => { pintarHoy(false); agendaCargada(); });
  // Las horas que ya pasaron se borran solas
  setInterval(() => { if (!document.hidden) { pintarEstado(); pintarHoy(false); } }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { pintarEstado(); pintarHoy(false); } });

  /* ───────── La lista de precios con sus pestañas de colores ───────── */
  const pest = $("pestanas");
  const conServs = B.CATS.filter((k) => B.SERVS.some((t) => t.cat === k.id));
  const deLaCat = (id) => B.SERVS.filter((t) => t.cat === id);
  let areaActiva = conServs.length ? conServs[0].id : "";
  function renglonServicio(t) {
    const nombre = limpiar(t.nombre, 60), d = B.dur(t), desc = limpiar(t.desc, 160), meta = d || desc;
    return h("button", { class: "renglon", type: "button", "data-elegir": t.id, "data-eu-producto": "", "aria-pressed": String(B.elegidos.has(t.id)),
      "aria-labelledby": "rn-" + t.id + " rp-" + t.id, "aria-describedby": meta ? "rm-" + t.id : null, onclick: () => B.alternar(t.id) },
    h("span", { class: "casilla", "aria-hidden": "true" }, icono("casilla"), icono("palomita", "palomita")),
    h("span", { class: "r-nom", id: "rn-" + t.id }, h("b", null, nombre), t.destacado ? h("span", { class: "r-nota" }, tr("el más pedido")) : null),
    h("span", { class: "r-precio", id: "rp-" + t.id }, t.desde ? h("small", null, tr("desde")) : null, usd(B.precio(t))),
    meta ? h("span", { class: "r-meta", id: "rm-" + t.id }, d ? h("b", null, B.durTexto(d)) : null, d && desc ? " · " : null, desc) : null);
  }
  function pintarPanel() {
    const panel = $("panel-area"), k = conServs.find((x) => x.id === areaActiva);
    if (!k) return;
    panel.setAttribute("aria-labelledby", "tab-" + k.id);
    pintarArea(panel, k.id);
    $("servicios").style.setProperty("--area-activa", parDe(k.id).fondo);
    const nombre = limpiar(k.nombre, 40), desc = limpiar(k.desc, 140), foto = EU.url(k.foto);
    const quienes = B.EQUIPO.filter((p) => { const a = B.areasDe(p); return !a || a.includes(k.id); });
    reemplazar(panel,
      h("div", { class: "area-cab" + (foto ? "" : " sin-foto") },
        h("div", { class: "area-txt" },
          h("h3", { class: "area-nom", id: "an-" + k.id }, nombre),
          desc ? h("p", { class: "area-desc" }, desc) : null,
          quienes.length && B.EQUIPO.length > 1 ? h("p", { class: "lo-hacen" },
            h("span", { class: "caras", "aria-hidden": "true" }, quienes.slice(0, 4).map((p) => (EU.url(p.foto)
              ? h("img", { src: miniatura(p.foto), alt: "", loading: "lazy", decoding: "async" }) : h("span", null, B.iniciales(p.nombre))))),
            h("span", { class: "lo-txt" }, tr(quienes.length === 1 ? "Te atiende" : "Te atienden"), " ",
              h("b", null, lista(quienes.map((p) => limpiar(p.nombre, 40).split(" ")[0]))))) : null),
        foto ? h("figure", { class: "area-foto" }, h("span", { class: "washi", "aria-hidden": "true" }),
          B.imagen(foto, "(min-width:1100px) 180px, (min-width:600px) 190px, 116px")) : null),
      h("div", { class: "renglones", role: "group", "aria-labelledby": "an-" + k.id }, deLaCat(k.id).map(renglonServicio)));
  }
  // Cuántos servicios de cada área van elegidos: un numerito en la pestaña
  function contar() {
    [...pest.children].forEach((b) => {
      const n = [...B.elegidos].filter((id) => (B.buscar(id) || {}).cat === b.dataset.area).length;
      const vis = b.querySelector(".pt-cuenta"), lector = b.querySelector(".solo-lector");
      vis.hidden = !n;
      vis.textContent = n ? String(n) : "";
      lector.textContent = n ? tr("(" + n + (n === 1 ? " elegido)" : " elegidos)")) : "";
    });
  }
  function mostrarPestana(tab) {
    if (!tab || ancha()) return;
    const izq = tab.offsetLeft - 6, der = tab.offsetLeft + tab.offsetWidth + 6;
    if (izq < pest.scrollLeft) pest.scrollTo({ left: izq, behavior: comportamiento() });
    else if (der > pest.scrollLeft + pest.clientWidth) pest.scrollTo({ left: der - pest.clientWidth, behavior: comportamiento() });
  }
  function elegirArea(id, foco) {
    if (!conServs.some((k) => k.id === id)) return;
    const cambia = id !== areaActiva;
    areaActiva = id;
    [...pest.children].forEach((b) => { const si = b.dataset.area === id; b.setAttribute("aria-selected", String(si)); b.tabIndex = si ? 0 : -1; });
    const tab = document.getElementById("tab-" + id);
    if (foco && tab) tab.focus({ preventScroll: true });
    mostrarPestana(tab);
    if (cambia) pintarPanel();
  }
  // En la computadora las pestañas cuelgan del borde derecho: la hoja crece si hacen falta más que el contenido
  function altoIndice() {
    pest.setAttribute("aria-orientation", ancha() ? "vertical" : "horizontal");
    $("servicios").style.minHeight = ancha() && !pest.hidden ? (pest.offsetHeight + 60) + "px" : "";
  }
  if (conServs.length) {
    reemplazar(pest, conServs.map((k) => pintarArea(h("button", { class: "pestana", type: "button", role: "tab", id: "tab-" + k.id, "data-area": k.id,
      "aria-controls": "panel-area", "aria-selected": String(k.id === areaActiva), tabindex: k.id === areaActiva ? "0" : "-1", onclick: () => elegirArea(k.id) },
    h("span", null, limpiar(k.nombre, 24)), h("span", { class: "pt-cuenta", "aria-hidden": "true", hidden: true }), h("span", { class: "solo-lector" })), k.id)));
    pest.addEventListener("keydown", (e) => {
      const tabs = [...pest.children], i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      let j = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") j = (i + 1) % tabs.length;
      else if (e.key === "ArrowLeft" || e.key === "ArrowUp") j = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = tabs.length - 1;
      if (j == null) return;
      e.preventDefault();
      elegirArea(tabs[j].dataset.area, true);
    });
    pintarPanel();
    contar();
    B.alCambiar(contar);
    if ("ResizeObserver" in window) new ResizeObserver(altoIndice).observe(pest);
    altoIndice();
  } else {
    pest.hidden = true;
    $("panel-area").removeAttribute("role");
    reemplazar($("panel-area"), h("p", { class: "carta-vacia" }, tr("Pronto publicaremos nuestros servicios.")));
  }
  const alCambiarAncho = () => { pintarHoy(false); altoIndice(); };
  if (MQ.addEventListener) MQ.addEventListener("change", alCambiarAncho); else MQ.addListener(alCambiarAncho);

  /* ───────── El equipo: fichas con la foto sujeta con un clip ───────── */
  function usuarioIg(x) {
    const u = limpiar(x, 80).replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
    return /^[A-Za-z0-9._]{1,30}$/.test(u) ? u : "";
  }
  if (B.EQUIPO.length) {
    $("equipo").hidden = false;
    const n = B.EQUIPO.length, GIROS = ["-1.1deg", ".8deg", "-.4deg", "1.2deg"];
    $("lista-equipo").className = "tarjetas" + (n === 1 ? " uno" : n === 3 || n >= 5 ? " tres" : "");
    reemplazar($("lista-equipo"), B.EQUIPO.map((p, i) => {
      const nombre = limpiar(p.nombre, 40), cargo = limpiar(p.cargo, 60), bio = limpiar(p.desc, 220), dias = B.diasDe(p), ig = usuarioIg(p.instagram), a = B.areasDe(p);
      const areas = a ? B.CATS.filter((k) => a.includes(k.id)) : [];
      const trabaja = ORDEN_DIAS.filter((d) => dias.includes(d)).map((d) => tr(B.DIAS_CORTOS[Number(d)]));
      return h("article", { class: "tarjeta-p", style: "--giro:" + GIROS[i % GIROS.length] },
        h("div", { class: "tp-cab" },
          h("div", { class: "tp-foto" }, clip(), EU.url(p.foto) ? B.imagen(p.foto, "(min-width:720px) 116px, 96px") : h("span", { class: "tp-ini", "aria-hidden": "true" }, B.iniciales(nombre))),
          h("div", null, h("h3", { class: "tp-nom" }, nombre), cargo ? h("p", { class: "tp-cargo" }, cargo) : null)),
        h("ul", { class: "chips-a", "aria-label": tr("Lo que hace") }, areas.length
          ? areas.map((k) => pintarArea(h("li", { class: "chip-a" }, limpiar(k.nombre, 24)), k.id))
          : h("li", { class: "chip-a todo" }, tr("Todo el salón"))),
        bio ? h("p", { class: "tp-bio" }, bio) : null,
        h("p", { class: "solo-lector" }, tr("Días que trabaja") + ": " + trabaja.join(", ")),
        h("ul", { class: "dias-p", "aria-hidden": "true" }, ORDEN_DIAS.map((d) => h("li", { class: dias.includes(d) ? "si" : null }, tr(B.DIAS_CORTOS[Number(d)])))),
        h("div", { class: "tp-acc" },
          h("button", { class: "boton chico", type: "button", "data-agendar": "", "data-persona": p.id }, tr("Reservar con") + " " + nombre.split(" ")[0]),
          ig ? h("a", { class: "ig", href: "https://www.instagram.com/" + ig + "/", target: "_blank", rel: "noopener" }, icono("insta"), "@" + ig) : null));
    }));
  } else $("nav-equipo").hidden = true;

  /* ───────── Los trabajos: fotos pegadas en una tira que se desliza ───────── */
  const TRAB = ((c.trabajos && c.trabajos.lista) || []).filter((x) => x && x.id && limpiar(x.nombre, 40) && EU.url(x.foto));
  const tituloTrab = limpiar(c.trabajos && c.trabajos.titulo, 40);
  if (tituloTrab) $("t-trab").textContent = tituloTrab;
  if (TRAB.length) {
    $("trabajos").hidden = false;
    const fotos = TRAB.map((x) => EU.url(x.foto)), GIROS = ["-1.6deg", "1.1deg", "-.5deg", "1.5deg", "-1deg"];
    reemplazar($("tira"), TRAB.map((x, i) => {
      const nombre = limpiar(x.nombre, 40), k = B.CATS.find((a) => a.id === x.area);
      return h("figure", { class: "pegada", role: "listitem", style: "--giro:" + GIROS[i % GIROS.length] },
        h("span", { class: "washi", "aria-hidden": "true" }),
        h("button", { class: "ver", type: "button", "aria-label": tr("Ver foto") + ": " + nombre, onclick: () => B.abrirVisor(fotos, i) },
          B.imagen(x.foto, "(min-width:900px) 250px, 64vw")),
        h("figcaption", null, h("b", null, nombre), k ? pintarArea(h("span", { class: "chip-a" }, limpiar(k.nombre, 24)), k.id) : null));
    }));
    const tira = $("tira"), ant = $("tira-ant"), sig = $("tira-sig");
    const paso = () => { const p = tira.querySelector(".pegada"); return p ? p.offsetWidth + 20 : 280; };
    ant.addEventListener("click", () => tira.scrollBy({ left: -paso(), behavior: comportamiento() }));
    sig.addEventListener("click", () => tira.scrollBy({ left: paso(), behavior: comportamiento() }));
    let tic = 0;
    const bordes = () => { tic = 0; ant.disabled = tira.scrollLeft <= 4; sig.disabled = tira.scrollLeft + tira.clientWidth >= tira.scrollWidth - 4; };
    const pedir = () => { if (!tic) tic = requestAnimationFrame(bordes); };
    tira.addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    bordes();
    // Con el teclado: las flechas pasan de una foto a otra
    tira.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const botones = [...tira.querySelectorAll(".ver")], i = botones.indexOf(document.activeElement);
      if (i < 0) return;
      e.preventDefault();
      const b = botones[Math.max(0, Math.min(botones.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))];
      b.focus({ preventScroll: true });
      b.closest(".pegada").scrollIntoView({ inline: "start", block: "nearest", behavior: comportamiento() });
    });
  } else $("nav-trabajos").hidden = true;

  /* ───────── El salón: descripción, sellos y fotos ───────── */
  const desc = limpiar(c.negocio.descripcion, 280);
  $("descripcion").textContent = desc;
  $("descripcion").hidden = !desc;
  const datos = (PORTADA.datos || []).filter((p) => Array.isArray(p) && limpiar(p[0], 12) && limpiar(p[1], 40)).slice(0, 3);
  if (datos.length) {
    $("sellos").hidden = false;
    const GIROS = ["-6deg", "4deg", "-2deg"];
    reemplazar($("sellos"), datos.map((p, i) => h("li", { class: "sello", style: "--giro:" + GIROS[i] }, h("b", null, limpiar(p[0], 12)), h("span", null, limpiar(p[1], 40)))));
  }
  const fotosSalon = ((c.local && c.local.fotos) || []).map((u) => EU.url(u)).filter(Boolean);
  $("galeria-salon").hidden = !B.galeria("", "galeria-salon", fotosSalon, 5, { sizes: "(min-width:760px) 50vw, 100vw" });
  $("salon").hidden = !fotosSalon.length && !desc && !datos.length;

  /* ───────── El libro de visitas, las preguntas y la información ───────── */
  const ops = B.opiniones().slice(0, matchMedia("(min-width:900px)").matches ? 6 : 4);
  if (ops.length) {
    $("opiniones").hidden = false;
    reemplazar($("lista-opiniones"), ops.map((o) => h("figure", { class: "op-e" },
      B.estrellas(o.estrellas),
      h("blockquote", null, o.texto),
      h("figcaption", null, h("b", { class: "firma" }, o.nombre), o.servicio ? h("span", null, o.servicio) : null))));
  }
  B.pintarPreguntas();
  if (EU.whatsapp()) $("preg-wa").href = EU.wa("Hola, tengo una pregunta sobre " + sitio.nombre + ".");
  else $("preg-otra").hidden = true;
  B.pintarInfo("El salón");

  /* ───────── Textos de esta plantilla en otros idiomas ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    EU.idiomaAgregar({
      "Hoy": ["Today", "Hoje", "Oggi"], "Recuerda:": ["Remember:", "Lembre-se:", "Ricorda:"], "Equipo": ["Team", "Equipe", "Team"], "Trabajos": ["Our work", "Trabalhos", "Lavori"], "Contacto": ["Contact", "Contato", "Contatti"],
      "Secciones": ["Sections", "Seções", "Sezioni"], "Salón de belleza": ["Beauty salon", "Salão de beleza", "Salone di bellezza"], "Fotos de la tapa": ["Cover photos", "Fotos da capa", "Foto di copertina"],
      "Toca una hora libre para apartarla.": ["Tap a free time to book it.", "Toque num horário livre para reservá-lo.", "Tocca un orario libero per prenotarlo."],
      "Escríbenos para apartar tu hora.": ["Message us to book your time.", "Fale conosco para reservar seu horário.", "Scrivici per prenotare il tuo orario."],
      "Día anterior": ["Previous day", "Dia anterior", "Giorno precedente"], "Día siguiente": ["Next day", "Dia seguinte", "Giorno successivo"],
      "¿Varios servicios a la vez?": ["Several services at once?", "Vários serviços de uma vez?", "Più servizi insieme?"],
      "Elígelos en la lista de precios": ["Pick them in the price list", "Escolha-os na lista de preços", "Sceglili nel listino prezzi"],
      "Horas libres": ["Free times", "Horários livres", "Orari liberi"], "Descansa": ["Day off", "Folga", "Riposo"], "Agenda llena": ["Fully booked", "Agenda cheia", "Agenda piena"],
      "Ya no quedan horas": ["No times left", "Não restam horários", "Non restano orari"], "Sin horas": ["No times", "Sem horários", "Nessun orario"],
      "Atiende": ["Working", "Atende", "In servizio"], "Próxima libre:": ["Next free:", "Próximo livre:", "Prossimo libero:"],
      "Próxima hora libre:": ["Next free time:", "Próximo horário livre:", "Prossimo orario libero:"],
      "Hoy el salón está cerrado.": ["The salon is closed today.", "Hoje o salão está fechado.", "Oggi il salone è chiuso."],
      "Ese día el salón está cerrado.": ["The salon is closed that day.", "Nesse dia o salão está fechado.", "Quel giorno il salone è chiuso."],
      "Áreas del salón": ["Salon areas", "Áreas do salão", "Aree del salone"], "Servicios y precios": ["Services and prices", "Serviços e preços", "Servizi e prezzi"],
      "Elige uno o varios: se suman el precio y el tiempo.": ["Choose one or several: the price and time add up.", "Escolha um ou vários: o preço e o tempo se somam.", "Scegline uno o più: prezzo e tempo si sommano."],
      "el más pedido": ["most popular", "o mais pedido", "il più richiesto"], "Te atiende": ["With", "Com", "Con"], "Te atienden": ["With", "Com", "Con"],
      "Pronto publicaremos nuestros servicios.": ["We'll publish our services soon.", "Em breve publicaremos nossos serviços.", "Presto pubblicheremo i nostri servizi."],
      "El equipo": ["The team", "A equipe", "Il team"],
      "Toca «Reservar» en su ficha y te atiende quien elijas.": ["Tap «Book» on a card and the person you choose will take care of you.", "Toque em «Reservar» na ficha e quem você escolher te atende.", "Tocca «Prenota» sulla scheda e ti segue chi scegli."],
      "Lo que hace": ["What they do", "O que faz", "Cosa fa"], "Todo el salón": ["Everything in the salon", "Todo o salão", "Tutto il salone"],
      "Nuestros trabajos": ["Our work", "Nossos trabalhos", "I nostri lavori"], "Trabajos anteriores": ["Previous work", "Trabalhos anteriores", "Lavori precedenti"], "Más trabajos": ["More work", "Mais trabalhos", "Altri lavori"],
      "El salón": ["The salon", "O salão", "Il salone"], "Lo que dicen": ["What they say", "O que dizem", "Cosa dicono"], "¿Tienes otra duda?": ["Any other question?", "Tem outra dúvida?", "Hai un'altra domanda?"],
      "¿Te arreglamos esta semana?": ["Shall we get you ready this week?", "Vamos te arrumar esta semana?", "Ti facciamo bella questa settimana?"],
      "Elige tus servicios, con quién y a qué hora, y aparta tu cita en línea.": ["Choose your services, who with and what time, and book your appointment online.", "Escolha seus serviços, com quem e a que horas, e reserve seu horário online.", "Scegli i servizi, con chi e a che ora, e prenota online."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Reserva tu cita": ["Book your appointment", "Reserve seu horário", "Prenota il tuo appuntamento"],
      "¿Quién te atiende?": ["Who will take care of you?", "Quem vai te atender?", "Chi ti segue?"], "Nota para el salón": ["Note for the salon", "Nota para o salão", "Nota per il salone"],
      "Ej: largo de tu cabello, si es tu primera vez, alergias": ["E.g. your hair length, if it's your first time, allergies", "Ex: comprimento do cabelo, se é sua primeira vez, alergias", "Es: lunghezza dei capelli, se è la prima volta, allergie"],
      "¿Tienes una foto de referencia?": ["Do you have a reference photo?", "Tem uma foto de referência?", "Hai una foto di riferimento?"],
      "Ya está en la agenda del salón. Envíanos el aviso por WhatsApp y te confirmamos.": ["It's in the salon's schedule. Send us the notice on WhatsApp and we'll confirm.", "Já está na agenda do salão. Envie o aviso pelo WhatsApp e confirmamos.", "È nell'agenda del salone. Inviaci l'avviso su WhatsApp e ti confermiamo."],
    }, [
      [/^\+(\d+) más$/, ["+$1 more", "+$1 mais", "+$1 altri"]],
      [/^\((\d+) elegidos?\)$/, (m) => "(" + m[1] + " " + (m[1] === "1" ? ["chosen", "escolhido", "scelto"] : ["chosen", "escolhidos", "scelti"])[EU.idiomaCol] + ")"],
      [/^Ver foto: (.+)$/, ["View photo: $1", "Ver foto: $1", "Vedi foto: $1"]],
      [/^Días que trabaja: (.+)$/, (m) => ["Working days: ", "Dias de trabalho: ", "Giorni di lavoro: "][EU.idiomaCol] + m[1]],
    ]);
  }
});
