/* Motor compartido de las plantillas de belleza (Maquillaje, Uñas y Salón).
   Cada plantilla pinta su propio mundo (el espejo del camerino, la pared de esmaltes, la agenda de
   recepción) y usa este motor para lo que comparten:
   - Elegir uno o varios servicios: se suman el precio y la duración.
   - La hoja de reserva, con pasos según la plantilla: servicios; diseño de la galería y foto de
     inspiración (uñas y salón); en el estudio o a domicilio con recargo por zona (maquillaje); ¿con
     quién? (en el salón solo salen quienes hacen lo elegido); el día; la hora (con la hora del evento
     en maquillaje); los datos del cliente y el abono para apartar, si el dueño lo pide.
   - Las horas libres salen del horario, el descanso, la anticipación, los días de cada persona y lo
     ya apartado (core/agenda.js). La cita se aparta en la agenda y se avisa por WhatsApp.
   - Visor de fotos, galerías, preguntas, información, la barra de abajo y los textos en otros idiomas.
   Todo lo que escribe el dueño se pinta con textContent (los pagos los arma EU.pagos, que escapa todo). */
(function () {
  "use strict";
  const EU = (window.EU = window.EU || {});

  EU.belleza = function (sitio, cfg) {
    cfg = cfg || {};
    const c = sitio.c;
    const $ = (id) => document.getElementById(id);
    const usd = EU.usd;
    const tr = (s) => (EU.t ? EU.t(s) : s);
    const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
    const sinMovimiento = () => EU.reducido || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const LOCALE = (EU.idiomaInfo && EU.idiomaInfo.locale) || "es-VE";
    const memoria = EU.cliente || { datos: () => ({}), recordar() {} };
    const T = Object.assign({
      pasoServicios: "¿Qué te vas a hacer?", pasoDiseno: "Tu diseño", pasoFoto: "¿Tienes una foto de referencia?", pasoLugar: "¿Dónde te atendemos?",
      conQuien: "¿Con quién?", notaLabel: "Nota para el salón", notaEjemplo: "Ej: es mi primera vez", enEstudio: "En el estudio",
      errorDireccion: "Escribe la dirección donde te atendemos.", agenda: "Ya está en nuestra agenda. Envíanos el aviso por WhatsApp y te confirmamos.",
      reservar: "Reservar mi cita",
    }, cfg.textos || {});
    try { history.scrollRestoration = "manual"; } catch (_) { /* nada */ }
    textosComunes();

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

    /* Íconos: trazos propios y de Lucide (licencia ISC), todos con el mismo grosor. Son textos fijos del código. */
    const TRAZOS = Object.assign({
      brocha: '<path d="M3 21c2.6 0 4.6-.7 6-2.2l1.2-1.2-3-3-1.3 1.3C4.5 17.3 4 19.2 3 21Z"/><path d="m10.2 17.6 9.9-9.9a2.1 2.1 0 0 0-3-3l-9.9 9.9"/>',
      labial: '<path d="M8 12.5h8v8.5H8z"/><path d="M9.5 12.5V7.8L14.5 4v8.5"/>',
      pestanas: '<path d="M2.5 13s3.5-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.5 5.5-9.5 5.5S2.5 13 2.5 13Z"/><circle cx="12" cy="13" r="2.4"/><path d="M12 7.5V4.5M7.6 8.6 6 6.2M16.4 8.6 18 6.2"/>',
      cejas: '<path d="M2.5 11c2-3 5-3.5 8-2"/><path d="M21.5 11c-2-3-5-3.5-8-2"/><circle cx="7" cy="15" r="2"/><circle cx="17" cy="15" r="2"/>',
      una: '<path d="M8 21.5V10a4 4 0 0 1 8 0v11.5"/><path d="M10 10.8a2 2 0 0 1 4 0V15h-4Z"/>',
      esmalte: '<rect x="6.5" y="10" width="11" height="11.5" rx="2.5"/><path d="M9.5 10V6.8h5V10M10.6 6.8V2.5h2.8v4.3"/>',
      pie: '<path d="M8.8 21.5c-2.4 0-3.3-1.9-3.3-4.3 0-2.9 1.6-4.6 1.6-8C7.1 6.3 8.4 4.5 10.4 4.5s3.2 2 3.2 4.3c0 2.1-.6 3.4 0 5.4s1.6 2.9 1.6 4.4c0 1.9-2 2.9-3.4 2.9Z"/><path d="M16.8 5.2h.01M18.9 7.6h.01M19.8 10.6h.01"/>',
      secador: '<path d="M3.5 9a5.5 5.5 0 0 1 5.5-5.5h5a4.2 4.2 0 0 1 0 8.4h-1.3L11.3 21H7.8L8.6 14.4A5.5 5.5 0 0 1 3.5 9Z"/><path d="M18.5 6h2.5M18.5 9.5h2.5"/><circle cx="9" cy="9" r="1.6"/>',
      tijera: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
      tinte: '<path d="M12 2.5s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/><path d="M9 14a3 3 0 0 0 3 3"/>',
      ondas: '<path d="M3.5 7c2-2 4 2 6 0s4 2 6 0 3.5-1 5 0M3.5 12c2-2 4 2 6 0s4 2 6 0 3.5-1 5 0M3.5 17c2-2 4 2 6 0s4 2 6 0 3.5-1 5 0"/>',
      cara: '<path d="M4 9c0-3 4-5.5 8-5.5S20 6 20 9v4c0 4-4 7.5-8 7.5S4 17 4 13Z"/><path d="M8.5 10h1M14.5 10h1M9.5 15c1.5 1 3.5 1 5 0"/>',
      flor: '<path d="M12 21c-4-1-7-4-7-9 3 0 5 1.5 7 4 2-2.5 4-4 7-4 0 5-3 8-7 9Z"/><path d="M12 16c-1.5-2-2-4-1-7 .4-1.4 1-2.5 1-4 0 1.5.6 2.6 1 4 1 3 .5 5-1 7Z"/>',
      regalo: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8.5h14V12M12 8v12.5M12 8c-1.6-3-5-3.8-5-1.5S10.2 8 12 8Zm0 0c1.6-3 5-3.8 5-1.5S13.8 8 12 8Z"/>',
      cera: '<path d="M4.5 15.5 15.5 4.5l4 4-11 11Z"/><path d="m8 12 4 4M11 9l4 4"/>',
      peine: '<rect x="2.5" y="7" width="19" height="4" rx="1"/><path d="M5 11v6M8 11v6M11 11v6M14 11v6M17 11v6M20 11v4"/>',
      corona: '<path d="M3.5 18.5h17M4.5 18.5 3.5 8.5l4.8 3.8L12 5.5l3.7 6.8 4.8-3.8-1 10"/>',
      anillo: '<circle cx="12" cy="15" r="6"/><path d="m9.6 4.8 2.4-2.3 2.4 2.3L12 8.5Z"/>',
      camara: '<path d="M3 8.5a2 2 0 0 1 2-2h2.5L9 4h6l1.5 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><circle cx="12" cy="13" r="3.5"/>',
      birrete: '<path d="M2 9.5 12 5l10 4.5L12 14Z"/><path d="M6 11.5V16c3 2.5 9 2.5 12 0v-4.5M22 9.5V14"/>',
      brillo: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7Z"/><path d="M19 15.5c.3 2 .9 2.7 2.5 3-1.6.3-2.2 1-2.5 3-.3-2-.9-2.7-2.5-3 1.6-.3 2.2-1 2.5-3Z"/>',
      copa: '<path d="M8 3h8l-.5 6a3.5 3.5 0 0 1-7 0Z"/><path d="M12 12.5V20M8.5 20.5h7"/>',
      casa: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/><path d="M10 20v-5.5h4V20"/>',
      pin: '<path d="M12 21.5s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12Z"/><circle cx="12" cy="9.5" r="2.5"/>',
      imagen: '<rect x="3" y="3.5" width="18" height="17" rx="3"/><circle cx="9" cy="9.5" r="2"/><path d="m21 15-5-5L5 20.5"/>',
      billete: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 9.5v5M18 9.5v5"/>',
      corazon: '<path d="M12 20.5s-8-4.7-8-10.5a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 10.5-8 10.5Z"/>',
      calendario: '<rect x="3" y="4.5" width="18" height="16" rx="3"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/>',
      reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      mas: '<path d="M12 5v14M5 12h14"/>',
      check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
      x: '<path d="M18 6 6 18M6 6l12 12"/>',
      izq: '<path d="m15 18-6-6 6-6"/>',
      der: '<path d="m9 18 6-6-6-6"/>',
      estrella: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5-4.8-4.6 6.6-.9Z"/>',
      insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".6"/>',
    }, cfg.trazos || {});
    const icono = (n, extra) => {
      const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      s.setAttribute("viewBox", "0 0 24 24");
      s.setAttribute("class", "svg" + (extra ? " " + extra : ""));
      s.setAttribute("aria-hidden", "true");
      s.innerHTML = TRAZOS[n] || TRAZOS[cfg.icono] || TRAZOS.brillo;
      return s;
    };

    /* ───────── Datos ───────── */
    const CATS = (c.catalogo && c.catalogo.categorias || []).filter((k) => k && k.id && limpiar(k.nombre, 40));
    const SERVS = (c.catalogo && c.catalogo.productos || []).filter((t) => t && t.id && limpiar(t.nombre, 60) && CATS.some((k) => k.id === t.cat));
    const EQUIPO = (c.equipo && c.equipo.personas || []).filter((d) => d && d.id && limpiar(d.nombre, 40));
    const CITA = Object.assign({ activa: true, intervalo: 30, anticipacion: 2, dias: 30, descansoDesde: "", descansoHasta: "", nota: "", evento: true, foto: true }, c.citas || {});
    const ABONO = Object.assign({ activo: false, tipo: "porcentaje", porcentaje: 30, monto: 10, nota: "" }, c.abono || {});
    const DOM = Object.assign({ activo: false, estudio: true, recargo: 0, traslado: 30, zonas: [], nota: "" }, c.domicilio || {});
    const ZONAS = (Array.isArray(DOM.zonas) ? DOM.zonas : []).filter((z) => z && z.id && limpiar(z.nombre, 40));
    const DISENOS = cfg.diseno ? ((c.disenos && c.disenos.lista) || []).filter((d) => d && d.id && limpiar(d.nombre, 50) && EU.url(d.foto)) : [];
    const conLugar = !!cfg.lugar && DOM.activo === true;
    const soloDomicilio = conLugar && DOM.estudio === false;
    const conEvento = !!cfg.evento && CITA.evento !== false;
    const conFoto = !!cfg.foto && CITA.foto !== false;
    const reservas = CITA.activa !== false;
    const buscar = (id) => SERVS.find((t) => t.id === id);
    const precio = (t) => Math.max(0, Number(t && t.precio) || 0);
    const dur = (t) => Math.max(0, Math.round(Number(t && t.duracion) || 0));
    // La duración para leer: «50 min», «1 h», «2 h 50 min»
    const durTexto = (min) => {
      min = Math.max(0, Math.round(Number(min) || 0));
      if (!min) return "";
      const hh = Math.floor(min / 60), mm = min % 60;
      return hh ? hh + " h" + (mm ? " " + mm + " min" : "") : mm + " min";
    };
    const dinero = (n) => Math.max(0, Number(n) || 0);
    const redondear = (n) => (EU.pais && EU.pais.decimales === 0 ? Math.round(n) : Math.round(n * 100) / 100);
    const iniciales = (n) => limpiar(n, 60).split(" ").filter(Boolean).slice(0, 2).map((x) => x[0].toUpperCase()).join("");
    const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    const diasDe = (p) => (Array.isArray(p && p.dias) && p.dias.length ? p.dias.map(String) : ["0", "1", "2", "3", "4", "5", "6"]);
    const areasDe = (p) => (Array.isArray(p && p.areas) && p.areas.length ? p.areas.map(String) : null);
    const CUPO = Math.max(1, EQUIPO.length); // un turno por persona a la vez
    const elegidos = new Set();
    const cita = { persona: "", dia: "", hora: null, todos: false, lugar: soloDomicilio ? "domicilio" : "estudio", zona: "", evento: null, diseno: "", foto: null, fotoSubida: false, fotoFallo: false, pago: "", apartada: false };
    const oyentes = [], oyentesAgenda = [];
    const avisarCambio = () => oyentes.forEach((f) => { try { f(); } catch (_) { /* nada */ } });

    const catsElegidas = () => [...new Set([...elegidos].map((id) => (buscar(id) || {}).cat).filter(Boolean))];
    const zonaElegida = () => ZONAS.find((z) => z.id === cita.zona);
    const aDomicilio = () => conLugar && cita.lugar === "domicilio";
    const recargo = () => (aDomicilio() ? (ZONAS.length ? dinero(zonaElegida() && zonaElegida().recargo) : dinero(DOM.recargo)) : 0);
    const disenoElegido = () => DISENOS.find((d) => d.id === cita.diseno);
    const extraDiseno = () => dinero(disenoElegido() && disenoElegido().precio);
    const subtotal = () => [...elegidos].reduce((s, id) => s + precio(buscar(id)), 0);
    const totalPrecio = () => redondear(subtotal() + recargo() + extraDiseno());
    const totalDur = () => [...elegidos].reduce((s, id) => s + dur(buscar(id)), 0);
    const traslado = () => (aDomicilio() ? Math.max(0, Math.min(240, Math.round(Number(DOM.traslado) || 0))) : 0);
    const hayDesde = () => [...elegidos].some((id) => (buscar(id) || {}).desde);
    const intervalo = () => Math.max(10, Math.min(120, Number(CITA.intervalo) || 30));
    const durServicio = () => Math.max(intervalo(), totalDur());
    const largoCita = () => Math.max(intervalo(), totalDur() + traslado());
    const pagoElegido = () => (c.pagos || []).find((m) => m && m.id === cita.pago);
    function abono() {
      if (ABONO.activo !== true) return 0;
      const t = totalPrecio();
      if (t <= 0) return 0;
      if (ABONO.tipo === "monto") return Math.min(t, redondear(dinero(ABONO.monto)));
      return redondear((t * Math.max(0, Math.min(100, Number(ABONO.porcentaje) || 0))) / 100);
    }
    const nombresElegidos = () => [...elegidos].map((id) => buscar(id)).filter(Boolean).map((t) => t.nombre);

    /* ───────── Elegir servicios y diseño desde la página ───────── */
    function alternar(id) {
      if (!buscar(id)) return;
      if (elegidos.has(id)) elegidos.delete(id); else { elegidos.add(id); avisar("Agregado a tu reserva"); }
      actualizarElegidos();
    }
    function elegirDiseno(id) {
      const d = DISENOS.find((x) => x.id === id);
      cita.diseno = d && cita.diseno !== id ? id : "";
      if (cita.diseno) avisar("Diseño elegido");
      actualizarElegidos();
    }
    function actualizarElegidos() {
      document.querySelectorAll("[data-elegir]").forEach((b) => {
        const dentro = elegidos.has(b.dataset.elegir);
        b.setAttribute("aria-pressed", String(dentro));
        if (b.dataset.nombre) b.setAttribute("aria-label", (dentro ? tr("Quitar de mi reserva") : tr("Agregar a mi reserva")) + ": " + b.dataset.nombre);
      });
      document.querySelectorAll("[data-diseno]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.diseno === cita.diseno)));
      const btn = $("dock-reservar");
      if (btn) {
        if (elegidos.size) {
          reemplazar(btn, h("span", { class: "elegidos" }, h("span", null, tr("Reservar") + " · " + (hayDesde() ? tr("desde") + " " : "") + usd(totalPrecio())),
            h("small", null, elegidos.size + " " + (elegidos.size === 1 ? tr("servicio") : tr("servicios")) + (totalDur() ? " · " + durTexto(totalDur()) : ""))));
          btn.classList.add("con-elegidos");
        } else { reemplazar(btn, tr(T.reservar)); btn.classList.remove("con-elegidos"); }
      }
      if ($("dock")) $("dock").classList.toggle("vacio", !elegidos.size);
      if (hojaAbierta) { pintarServicios(); pintarDiseno(); }
      avisarCambio();
    }

    /* ───────── Fotos, galerías y visor ───────── */
    // Las fotos vienen en dos tamaños («-p» chica y «-g» grande): con «sizes», el teléfono elige la que
    // necesita según su pantalla; sin «sizes», va la chica.
    const RE_G = /-g\.(webp|jpe?g|png)$/i;
    function imagen(u, sizes, props) {
      const url = EU.url(u);
      const p = Object.assign({ alt: "", loading: "lazy", decoding: "async" }, props || {});
      if (sizes && RE_G.test(url)) { p.sizes = sizes; p.srcset = url.replace(RE_G, "-p.$1") + " 400w, " + url + " 1000w"; p.src = url.replace(RE_G, "-p.$1"); }
      else p.src = sizes ? url : (EU.miniatura || EU.url)(url);
      return h("img", p);
    }
    function galeria(idSeccion, idCont, fotos, max, opciones) {
      const o = opciones || {};
      if (!fotos.length) { if ($(idSeccion)) $(idSeccion).hidden = true; return false; }
      if ($(idSeccion)) $(idSeccion).hidden = false;
      const visibles = fotos.slice(0, max);
      reemplazar($(idCont), visibles.map((u, i) => h("button", { type: "button", class: o.clase || null, "aria-label": tr("Ver foto") + " " + (i + 1), onclick: () => abrirVisor(fotos, i) },
        o.sizes ? imagen(u, o.sizes) : h("img", { src: o.grande && i === 0 ? u : (EU.miniatura || EU.url)(u), alt: "", loading: "lazy", decoding: "async" }),
        i === visibles.length - 1 && fotos.length > visibles.length ? h("span", { class: "mas" }, "+" + (fotos.length - visibles.length)) : null)));
      return true;
    }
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

    /* ───────── Opiniones, preguntas e información ───────── */
    const opiniones = () => (c.opiniones || []).filter((o) => o && limpiar(o.nombre, 40) && limpiar(o.desc, 300)).map((o) => ({
      nombre: limpiar(o.nombre, 40), texto: limpiar(o.desc, 300), servicio: limpiar(o.tratamiento, 40), estrellas: Math.max(1, Math.min(5, Math.round(Number(o.estrellas) || 5))),
    }));
    const estrellas = (n) => h("span", { class: "estrellas", role: "img", "aria-label": n + " / 5" }, [1, 2, 3, 4, 5].map((k) => icono("estrella", k > n ? "apagada" : "")));
    function pintarPreguntas() {
      const preguntas = (c.preguntas || []).filter((p) => p && limpiar(p.nombre, 120) && limpiar(p.desc, 420));
      if (!preguntas.length || !$("lista-preguntas")) return;
      $("preguntas").hidden = false;
      reemplazar($("lista-preguntas"), preguntas.map((p) => h("details", null, h("summary", null, h("span", null, limpiar(p.nombre, 120)), icono("mas")), h("p", null, limpiar(p.desc, 420)))));
    }
    function pintarInfo(titulo) {
      if ($("info")) $("info").innerHTML = EU.htmlInfo({ titulo: titulo || "El local" }); // EU.htmlInfo escapa todo lo del dueño
      const dir = [c.negocio.direccion, c.negocio.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
      if ($("pie")) reemplazar($("pie"), h("b", null, sitio.nombre), dir ? h("br") : null, dir, EU.tasa() > 0 ? [h("br"), tr("Tasa del día") + ": Bs " + EU.fmtBs.format(EU.tasa())] : null);
    }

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
      setTimeout(() => { if (!hojaAbierta) { hoja.hidden = true; $("velo").hidden = true; } }, sinMovimiento() ? 0 : 300);
      if (!visor) document.body.style.overflow = "";
      if (!desdeAtras) salirHistorial();
      if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll: true });
    }
    $("velo").addEventListener("click", () => cerrarHoja());
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-cerrar]")) { cerrarHoja(); return; }
      const ag = e.target.closest("[data-agendar]");
      if (ag) abrirCita({ persona: ag.dataset.persona || "", lugar: ag.dataset.lugar || "", servicio: ag.dataset.servicio || "", ir: ag.dataset.ir || "" });
    });
    document.addEventListener("keydown", (e) => {
      if (visor) { if (e.key === "Escape") cerrarVisor(); else if (e.key === "ArrowLeft") visor._ir(-1); else if (e.key === "ArrowRight") visor._ir(1); return; }
      if (e.key === "Escape" && hojaAbierta) cerrarHoja();
    });
    let toastT;
    function avisar(t) {
      const el = $("toast");
      if (!el) return;
      el.textContent = tr(t); el.hidden = false;
      el.classList.toggle("arriba", !!hojaAbierta);
      clearTimeout(toastT);
      toastT = setTimeout(() => { el.hidden = true; }, 1900);
    }

    /* ───────── Datos guardados del cliente ───────── */
    const CLAVE = "eu:cliente-" + (cfg.plantilla || "belleza") + ":" + (sitio.slug || "demo");
    const guardado = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}") || {}; } catch (_) { return {}; } };
    const guardar = (d) => { if (EU.enPanel) return; try { localStorage.setItem(CLAVE, JSON.stringify(Object.assign(guardado(), d))); } catch (_) { /* sin almacenamiento */ } };

    /* ───────── Días y horas disponibles ───────── */
    const aMin = (x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(x || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
    const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
    const textoHora = (m) => EU.hora(hhmm(m));
    const claveDia = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const desdeClave = (k) => { const [a, m, d] = k.split("-").map(Number); return new Date(a, m - 1, d); };
    const fmt = (o, loc) => new Intl.DateTimeFormat(loc || LOCALE, o);
    function horarioDe(dia) { const H = c.negocio.horario || {}; const v = H[dia] || H[String(dia)]; return Array.isArray(v) && v[0] && v[1] ? v : null; }
    // Quiénes pueden atender lo elegido: en el salón, solo quienes hacen esas áreas
    function candidatos() {
      if (!cfg.areas) return EQUIPO;
      const cats = catsElegidas();
      return EQUIPO.filter((p) => { const a = areasDe(p); return !a || cats.every((k) => a.includes(k)); });
    }
    function horasDe(fecha, duracion, persona) {
      const dsem = String(fecha.getDay());
      let quienes = null; // con «Quien esté libre» en el salón: alguien que haga lo elegido y trabaje ese día
      if (persona) { if (!diasDe(persona).includes(dsem)) return []; }
      else if (cfg.areas && EQUIPO.length) {
        const cs = candidatos();
        if (cs.length) { quienes = cs.filter((p) => diasDe(p).includes(dsem)); if (!quienes.length) return []; }
      }
      const v = horarioDe(fecha.getDay());
      if (!v) return [];
      if (claveDia(fecha) === EU.hoyISO() && c.hoy && c.hoy.cerrado) return [];
      const a = aMin(v[0]);
      let z = aMin(v[1]);
      if (a == null || z == null) return [];
      if (z <= a) z = 24 * 60;
      const paso = intervalo();
      const largo = Math.max(paso, duracion || 0);
      const dd = aMin(CITA.descansoDesde), dh = aMin(CITA.descansoHasta);
      const conDescanso = dd != null && dh != null && dh > dd;
      const limite = Date.now() + Math.max(0, Number(CITA.anticipacion) || 0) * 3600000;
      const out = [];
      for (let m = a; m + largo <= z; m += paso) {
        if (conDescanso && m < dh && m + largo > dd) continue;
        const t = EU.instante(claveDia(fecha), m); // la hora del negocio, no la del teléfono
        if (t < limite) continue;
        const f = t + largo * 60000;
        const libre = !EU.agenda ? true : persona ? EU.agenda.libre(t, f, persona.id, CUPO)
          : quienes ? quienes.some((p) => EU.agenda.libre(t, f, p.id, CUPO)) : EU.agenda.libre(t, f, "", CUPO);
        out.push({ m, libre });
      }
      return out;
    }
    const cuantosDias = () => Math.max(3, Math.min(120, Math.round(Number(CITA.dias) || 30)));
    function diasDisponibles() {
      const hoy = desdeClave(EU.hoyISO()), p = EQUIPO.find((x) => x.id === cita.persona); // hoy donde está el negocio
      return Array.from({ length: cuantosDias() }, (_, i) => {
        const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
        const horas = horasDe(d, largoCita(), p);
        return { fecha: d, clave: claveDia(d), horas, libres: horas.filter((x) => x.libre).length };
      });
    }
    // La primera hora libre (para «Próxima cita libre» en la portada)
    function proximaLibre(idPersona) {
      if (!reservas) return null;
      const hoy = desdeClave(EU.hoyISO()), p = EQUIPO.find((x) => x.id === idPersona);
      for (let i = 0; i < cuantosDias(); i++) {
        const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
        const x = horasDe(d, intervalo(), p).find((y) => y.libre);
        if (x) return { fecha: d, clave: claveDia(d), m: x.m };
      }
      return null;
    }
    function horasDelDia(fecha, idPersona) { return horasDe(fecha, intervalo(), EQUIPO.find((x) => x.id === idPersona)); }
    // «Hoy, 3:30 pm», «Mañana, 9:00 am» o «sáb 13 dic, 10:00 am», en el idioma de la página
    function cuandoTexto(fecha, m) {
      const hoy = desdeClave(EU.hoyISO()), man = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);
      const rel = (n) => { try { const s = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" }).format(n, "day"); return s.charAt(0).toUpperCase() + s.slice(1); } catch (_) { return n ? "Mañana" : "Hoy"; } };
      const dia = claveDia(fecha) === claveDia(hoy) ? rel(0) : claveDia(fecha) === claveDia(man) ? rel(1)
        : fmt({ weekday: "short", day: "numeric", month: "short" }).format(fecha).replace(/\./g, "");
      return dia + (m != null ? ", " + textoHora(m) : "");
    }
    function cargarAgenda(forzar) {
      if (!EU.agenda || !EU.agenda.activa) return Promise.resolve();
      return EU.agenda.cargar(cuantosDias(), forzar).then(() => oyentesAgenda.forEach((f) => { try { f(); } catch (_) { /* nada */ } }));
    }

    /* ───────── Hoja de reserva ───────── */
    const refs = {};
    $("cita-cuerpo").addEventListener("input", () => armarEnlace());

    function abrirCita(opc) {
      opc = opc || {};
      if (!reservas) {
        if (EU.enPanel) { avisar("En la vista previa no se envían mensajes."); return; }
        // Sin reservas en línea: el mensaje lleva lo que la clienta ya eligió en la lista y con quién
        const ids = [...elegidos].concat(opc.servicio && !elegidos.has(opc.servicio) ? [opc.servicio] : []);
        const nombres = ids.map(buscar).filter(Boolean).map((t) => limpiar(t.nombre, 60));
        const quien = EQUIPO.find((x) => x.id === opc.persona);
        window.open(EU.wa("Hola, quisiera reservar una cita en " + sitio.nombre + (nombres.length ? " para " + nombres.join(", ") : "")
          + (quien ? " con " + limpiar(quien.nombre, 40) : "") + "."), "_blank", "noopener");
        return;
      }
      if (opc.persona && EQUIPO.some((p) => p.id === opc.persona)) cita.persona = opc.persona;
      if (conLugar && (opc.lugar === "domicilio" || (opc.lugar === "estudio" && !soloDomicilio))) cita.lugar = opc.lugar;
      if (opc.servicio && buscar(opc.servicio) && !elegidos.has(opc.servicio)) { elegidos.add(opc.servicio); actualizarElegidos(); }
      if (opc.dia) { cita.dia = opc.dia; cita.hora = opc.hora != null ? opc.hora : null; }
      pintarCita();
      abrirHoja();
      cargarAgenda().then(() => pintarDias());
      // data-ir="diseno": abre la hoja en el paso del diseño y la foto de inspiración
      if (opc.ir === "diseno" && refs.diseno) setTimeout(() => { if (hojaAbierta && refs.diseno.isConnected) (refs.diseno.closest(".paso") || refs.diseno).scrollIntoView({ block: "start", behavior: sinMovimiento() ? "auto" : "smooth" }); }, 340);
    }
    function marcar(grupo, actual) { grupo.querySelectorAll("[aria-pressed]").forEach((b) => b.setAttribute("aria-pressed", String(b === actual))); }
    const irA = (el) => { if (el) el.scrollIntoView({ block: "center", behavior: sinMovimiento() ? "auto" : "smooth" }); };

    function pintarCita() {
      const g = guardado(), rec = memoria.datos ? memoria.datos() : {};
      if (!EQUIPO.some((p) => p.id === cita.persona)) cita.persona = "";
      let n = 1;
      const titulo = (t) => h("p", { class: "paso-t" }, h("span", { class: "n" }, String(n++)), tr(t));
      const paso = (t, ...cuerpo) => h("div", { class: "paso" }, titulo(t), cuerpo);
      refs.servicios = h("div", { class: "elegir", role: "group", "aria-label": tr("Servicios") });
      refs.totales = h("div", null);
      // Sin servicios publicados todavía: no hay lista que elegir; la clienta lo cuenta en la nota
      const sinServicios = !SERVS.length;
      const pasos = sinServicios ? [] : [paso(T.pasoServicios, refs.servicios, refs.totales)];
      refs.diseno = null; refs.lugar = null; refs.persona = null; refs.abono = null;
      if (cfg.diseno && (DISENOS.length || conFoto)) { refs.diseno = h("div", null); pasos.push(paso(T.pasoDiseno, refs.diseno)); }
      else if (conFoto) { refs.diseno = h("div", null); pasos.push(paso(T.pasoFoto, refs.diseno)); }
      if (conLugar) {
        refs.lugar = h("div", null);
        refs.direccion = h("textarea", { class: "entrada", id: "c-direccion", maxlength: 240, rows: 2, autocomplete: "street-address", placeholder: tr("Urbanización, calle, casa o edificio y un punto de referencia"), value: g.direccion || "" });
        refs.direccion.addEventListener("input", () => { refs.direccion.classList.remove("error"); ocultarError(); });
        pasos.push(paso(T.pasoLugar, refs.lugar));
      }
      if (EQUIPO.length > 1) { refs.persona = h("div", null); pasos.push(paso(T.conQuien, refs.persona)); }
      refs.mes = h("p", { class: "mes", "aria-live": "polite" });
      refs.dias = h("div", { class: "dias", role: "group", "aria-label": tr("Elige el día") });
      refs.horas = h("div", null);
      pasos.push(paso("Elige el día", refs.mes, refs.dias), paso("Elige la hora", refs.horas));
      refs.nombre = h("input", { class: "entrada", id: "c-nombre", type: "text", autocomplete: "name", maxlength: 80, placeholder: tr("Nombre y apellido"), value: g.nombre || rec.nombre || "" });
      refs.telefono = h("input", { class: "entrada", id: "c-telefono", type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 20, placeholder: tr("Ej: " + EU.pais.ejemploTel), value: g.telefono || "" });
      refs.nota = h("textarea", { class: "entrada", id: "c-nota", maxlength: 300, rows: 2, placeholder: tr(T.notaEjemplo) });
      [refs.nombre, refs.telefono].forEach((el) => el.addEventListener("input", () => { el.classList.remove("error"); ocultarError(); }));
      pasos.push(paso("Tus datos",
        h("div", { class: "campo" }, h("label", { for: "c-nombre" }, tr("Tu nombre")), refs.nombre),
        h("div", { class: "campo" }, h("label", { for: "c-telefono" }, tr("Teléfono (WhatsApp)")), refs.telefono),
        h("div", { class: "campo" }, h("label", { for: "c-nota" }, sinServicios ? tr("¿Qué te quieres hacer?") : [tr(T.notaLabel), " ", h("span", { class: "opc" }, tr("(opcional)"))]), refs.nota)));
      if (ABONO.activo === true) { refs.abono = h("div", null); pasos.push(paso("Abono para apartar", refs.abono)); }
      refs.resumen = h("div", null);
      reemplazar($("cita-cuerpo"), pasos, refs.resumen);
      // Tarjeta de sellos, si el dueño la encendió: el teléfono es el de la cita
      if (EU.sellos) EU.sellos.montar(refs.nombre, { tel: refs.telefono, despues: refs.telefono.closest(".campo"), total: totalPrecio, cita: true });
      refs.error = h("p", { class: "error-hoja", role: "alert", hidden: true });
      refs.enviar = h("a", { class: "boton wa ancho", href: "https://wa.me/" + EU.whatsapp(), target: "_blank", rel: "noopener", "data-eu-boton": "", onclick: enviar }, icono("calendario"), h("span", null, tr("Reservar por WhatsApp")));
      refs.apartar = h("button", { class: "boton ancho", type: "button", "data-eu-boton": "", onclick: apartar }, icono("calendario"), h("span", null, tr("Apartar mi hora")));
      reemplazar($("cita-pie"), refs.error, EU.agenda && EU.agenda.activa ? refs.apartar : refs.enviar);
      pintarServicios(); pintarDiseno(); pintarLugar(); pintarAbono();
      if (sinServicios) { pintarPersonas(); pintarDias(); }
    }

    function pintarServicios() {
      if (!refs.servicios || !refs.servicios.isConnected) return;
      // Primero los elegidos y los destacados; el resto con «Ver todos», agrupados por categoría
      const orden = SERVS.filter((t) => elegidos.has(t.id)).concat(SERVS.filter((t) => !elegidos.has(t.id) && t.destacado), SERVS.filter((t) => !elegidos.has(t.id) && !t.destacado));
      // cfg.muestra(t): un dibujito propio de la plantilla junto al nombre (el frasco de esmalte en Uñas)
      const fila = (t) => h("button", { class: "op-serv", type: "button", "aria-pressed": String(elegidos.has(t.id)), onclick: () => alternar(t.id) },
        h("span", { class: "marca-c" }, icono("check")),
        typeof cfg.muestra === "function" ? cfg.muestra(t) : null,
        h("span", { class: "t" }, h("b", null, t.nombre), h("span", null, durTexto(dur(t)) + (limpiar(t.desc, 80) ? (dur(t) ? " · " : "") + limpiar(t.desc, 80) : ""))),
        h("span", { class: "p" }, (t.desde ? tr("desde") + " " : "") + usd(precio(t))));
      if (cita.todos || orden.length <= 6) {
        reemplazar(refs.servicios, CATS.filter((k) => SERVS.some((t) => t.cat === k.id)).map((k) => [
          CATS.length > 1 && orden.length > 6 ? h("p", { class: "franja-t" }, limpiar(k.nombre, 40)) : null, SERVS.filter((t) => t.cat === k.id).map(fila)]));
      } else {
        const visibles = orden.slice(0, Math.max(5, elegidos.size + 2));
        reemplazar(refs.servicios, visibles.map(fila),
          h("button", { class: "ver-mas", type: "button", onclick: () => { cita.todos = true; pintarServicios(); } }, tr("Ver todos los servicios") + " (" + orden.length + ")"));
      }
      pintarTotales();
      pintarPersonas();
      pintarDias();
    }
    function pintarTotales() {
      if (!refs.totales || !refs.totales.isConnected) return;
      if (!elegidos.size) { reemplazar(refs.totales); pintarAbono(); return; }
      const filas = [];
      const extra = (txt, n) => filas.push(h("div", { class: "fila-extra" }, h("span", null, txt), h("span", null, "+" + usd(n))));
      if (recargo() > 0) extra(tr("A domicilio") + (zonaElegida() ? " · " + limpiar(zonaElegida().nombre, 40) : ""), recargo());
      if (extraDiseno() > 0) extra(tr("Diseño") + " · " + limpiar(disenoElegido().nombre, 50), extraDiseno());
      reemplazar(refs.totales, h("div", { class: "totales" }, filas,
        h("div", { class: "fila-total" }, h("span", null, (hayDesde() ? tr("Total desde") : tr("Total")) + (totalDur() ? " · " + durTexto(totalDur()) : "")), h("b", null, usd(totalPrecio())))));
      pintarAbono();
    }
    function pintarPersonas() {
      if (!refs.persona || !refs.persona.isConnected) return;
      const cs = candidatos();
      if (cita.persona && !cs.some((p) => p.id === cita.persona)) cita.persona = "";
      const ops = [{ id: "", nombre: tr("Quien esté libre") }].concat(cs);
      reemplazar(refs.persona,
        h("div", { class: "segmento", role: "group", "aria-label": tr(T.conQuien) }, ops.map((p) => h("button", { class: "opcion", type: "button", "aria-pressed": String(cita.persona === p.id),
          onclick: (e) => { cita.persona = p.id; marcar(e.currentTarget.parentNode, e.currentTarget); pintarDias(); } },
          p.id ? (EU.url(p.foto) ? h("img", { src: (EU.miniatura || EU.url)(p.foto), alt: "" }) : h("span", { class: "ini", "aria-hidden": "true" }, iniciales(p.nombre))) : null, p.nombre))),
        cfg.areas && elegidos.size && cs.length < EQUIPO.length
          ? h("p", { class: "ayuda-paso" }, cs.length ? tr("Solo salen quienes hacen lo que elegiste.") : tr("Para lo que elegiste te atiende quien esté libre.")) : null);
    }
    function pintarDiseno() {
      if (!refs.diseno || !refs.diseno.isConnected) return;
      const partes = [];
      if (DISENOS.length) {
        const ops = [{ id: "", nombre: tr("Sin diseño") }].concat(DISENOS);
        partes.push(h("div", { class: "disenos-hoja", role: "group", "aria-label": tr("Diseños") }, ops.map((d) => h("button", { class: "op-diseno", type: "button", "aria-pressed": String(cita.diseno === d.id),
          onclick: () => { cita.diseno = d.id; actualizarElegidos(); pintarTotales(); armarEnlace(); } },
          d.id ? h("img", { src: (EU.miniatura || EU.url)(d.foto), alt: "", loading: "lazy" }) : h("span", { class: "sin" }, icono("x")),
          h("span", { class: "nom" }, d.id ? limpiar(d.nombre, 50) : d.nombre), dinero(d.precio) ? h("small", null, "+" + usd(dinero(d.precio))) : null))));
      }
      if (conFoto) {
        if (cita.foto) {
          partes.push(h("div", { class: "foto-propia" }, h("img", { src: cita.foto.url, alt: tr("Tu foto de inspiración") }),
            h("div", null, h("b", null, tr("Tu foto de inspiración")), h("span", null, tr("Le llega junto con tu cita.")),
              h("button", { class: "enlace", type: "button", onclick: () => { quitarFoto(); pintarDiseno(); } }, tr("Quitar foto")))));
        } else {
          const entrada = h("input", { type: "file", accept: "image/*", id: "c-foto", class: "oculto", onchange: elegirFoto });
          partes.push(h("label", { class: "subir-foto", for: "c-foto" }, icono("camara"),
            h("span", null, h("b", null, tr(cfg.diseno ? "Subir mi foto de inspiración" : "Subir una foto de lo que quieres")), h("small", null, tr("Opcional. Una foto o captura de lo que te gusta."))), entrada));
        }
      }
      reemplazar(refs.diseno, partes);
      const sel = refs.diseno.querySelector('.op-diseno[aria-pressed="true"]');
      if (sel && cita.diseno) requestAnimationFrame(() => { const p = sel.parentNode; p.scrollLeft = Math.max(0, sel.offsetLeft - p.offsetLeft - 18); });
    }
    function quitarFoto() { if (cita.foto && cita.foto.url) { try { URL.revokeObjectURL(cita.foto.url); } catch (_) { /* nada */ } } cita.foto = null; cita.fotoSubida = false; armarEnlace(); }
    // La foto se achica en el teléfono (900 px, WebP) antes de subirla: llega rápido y pesa poco
    async function achicar(archivo, max, calidad) {
      const url = URL.createObjectURL(archivo);
      try {
        const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
        const k = Math.min(1, max / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round(img.naturalWidth * k)), alto = Math.max(1, Math.round(img.naturalHeight * k));
        const lienzo = document.createElement("canvas"); lienzo.width = w; lienzo.height = alto;
        lienzo.getContext("2d").drawImage(img, 0, 0, w, alto);
        const aBlob = (tipo, q) => new Promise((ok) => lienzo.toBlob((b) => ok(b), tipo, q));
        let b = await aBlob("image/webp", calidad);
        if (!b || b.type !== "image/webp") b = await aBlob("image/jpeg", calidad);
        return b;
      } finally { URL.revokeObjectURL(url); }
    }
    async function elegirFoto(e) {
      const archivo = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!archivo) return;
      if (!/^image\//.test(archivo.type || "image/")) { avisar("Elige una foto (JPG, PNG o WebP)."); return; }
      try {
        let b = await achicar(archivo, 900, 0.8);
        if (b && b.size > 900 * 1024) b = await achicar(archivo, 700, 0.7);
        if (!b) throw new Error("sin foto");
        quitarFoto();
        cita.foto = { blob: b, url: URL.createObjectURL(b) };
        pintarDiseno(); armarEnlace();
      } catch (_) { avisar("No pudimos abrir esa foto. Prueba con otra."); }
    }
    // Solo en páginas publicadas y con la cita ya apartada: la foto se guarda con el número de la cita
    // (eu-ideas/<página>/<cita>.webp) en un depósito privado que solo ve el dueño. La base de datos acepta
    // una sola foto por cita y solo en los primeros minutos después de apartarla.
    const extFoto = () => (cita.foto && cita.foto.blob.type === "image/webp" ? "webp" : "jpg");
    async function subirFoto(idCita) {
      const C = window.EU_CONFIG || {}, BASE = String(C.supabaseUrl || "").replace(/\/+$/, "");
      if (!cita.foto || !idCita || !BASE || !EU.agenda || !EU.agenda.activa) return false;
      const ext = extFoto();
      try {
        const r = await fetch(BASE + "/storage/v1/object/eu-ideas/" + sitio.id + "/" + encodeURIComponent(String(idCita)) + "." + ext, {
          method: "POST", headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": ext === "webp" ? "image/webp" : "image/jpeg", "x-upsert": "false" }, body: cita.foto.blob,
        });
        return r.ok;
      } catch (_) { return false; }
    }
    function pintarLugar() {
      if (!refs.lugar || !refs.lugar.isConnected) return;
      const dir = limpiar(c.negocio.direccion, 140);
      const ops = [];
      if (!soloDomicilio) ops.push({ id: "estudio", ico: "pin", t: tr(T.enEstudio), s: dir || tr("En nuestro local") });
      ops.push({ id: "domicilio", ico: "casa", t: tr("A domicilio"),
        s: ZONAS.length ? tr("Recargo según tu zona") : dinero(DOM.recargo) ? tr("Recargo") + " +" + usd(dinero(DOM.recargo)) : tr("Sin recargo") });
      let zona = null;
      if (aDomicilio() && ZONAS.length) {
        refs.zona = h("select", { class: "entrada", id: "c-zona", onchange: (e) => { cita.zona = e.target.value; e.target.classList.remove("error"); ocultarError(); pintarTotales(); armarEnlace(); } },
          h("option", { value: "", disabled: true, selected: !zonaElegida() }, tr("Elige tu zona")),
          ZONAS.map((z) => h("option", { value: z.id, selected: z.id === cita.zona }, limpiar(z.nombre, 40) + (dinero(z.recargo) ? " (+" + usd(dinero(z.recargo)) + ")" : ""))));
        zona = h("div", { class: "campo" }, h("label", { for: "c-zona" }, tr("Tu zona")), refs.zona);
      }
      reemplazar(refs.lugar,
        ops.length > 1 ? h("div", { class: "lugares", role: "group", "aria-label": tr(T.pasoLugar) }, ops.map((o) => h("button", { class: "op-lugar", type: "button", "aria-pressed": String(cita.lugar === o.id),
          onclick: () => { cita.lugar = o.id; ocultarError(); pintarLugar(); pintarTotales(); pintarDias(); } }, icono(o.ico), h("span", null, h("b", null, o.t), h("small", null, o.s))))) : null,
        aDomicilio() ? [zona,
          h("div", { class: "campo" }, h("label", { for: "c-direccion" }, tr("Dirección")), refs.direccion),
          limpiar(DOM.nota, 220) ? h("p", { class: "ayuda-paso" }, limpiar(DOM.nota, 220)) : null] : null);
    }
    function pintarAbono() {
      if (!refs.abono || !refs.abono.isConnected) return;
      const ab = abono();
      const pagos = EU.pagos ? EU.pagos.disponibles("local") : [];
      if (!pagos.some((m) => m.id === cita.pago)) cita.pago = pagos.length ? pagos[0].id : "";
      if (!(ab > 0)) {
        reemplazar(refs.abono, h("p", { class: "ayuda-paso" }, tr(SERVS.length ? "Elige tus servicios para ver cuánto es el abono." : "Te decimos cuánto es el abono al confirmar tu cita.")));
        return;
      }
      const t = totalPrecio();
      const texto = SERVS.length && ab >= t ? tr("Esta cita se paga completa para apartarla.")
        : ABONO.tipo === "monto" ? tr("Para apartar tu cita se abona") + " " + usd(ab) + ". " + tr("El resto lo pagas el día de tu cita.")
          : tr("Para apartar tu cita se abona") + " " + usd(ab) + " (" + Math.round(Number(ABONO.porcentaje) || 0) + "%). " + tr("El resto lo pagas el día de tu cita.");
      const caja = h("div", { class: "abono-pagos" });
      caja.innerHTML = (pagos.length ? EU.pagos.html("local", cita.pago, "pago-abono") : "") + (cita.pago ? EU.pagos.detalle(cita.pago, ab, "Abono") : ""); // EU.pagos escapa todo
      caja.addEventListener("change", (e) => { if (e.target && e.target.name === "pago-abono") { cita.pago = e.target.value; pintarAbono(); armarEnlace(); } });
      reemplazar(refs.abono, h("div", { class: "abono-monto" }, icono("billete"), h("p", null, texto)), caja,
        limpiar(ABONO.nota, 220) ? h("p", { class: "ayuda-paso" }, limpiar(ABONO.nota, 220)) : null);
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
    const margenEvento = () => (aDomicilio() ? 30 : 60); // en el estudio hace falta tiempo para llegar al evento
    function pintarHoras(d) {
      if (!d) {
        reemplazar(refs.horas, h("p", { class: "sin-horas" }, tr("No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio.")));
        pintarResumen(); return;
      }
      const partes = [];
      let lista = d.horas, ideal = null;
      if (conEvento) {
        refs.evento = h("select", { class: "entrada", id: "c-evento", onchange: (e) => { cita.evento = e.target.value === "" ? null : Number(e.target.value); cita.hora = null; pintarHoras(d); } },
          h("option", { value: "", selected: cita.evento == null }, tr("No tengo evento a una hora fija")),
          Array.from({ length: 36 }, (_, i) => 6 * 60 + i * 30).map((m) => h("option", { value: String(m), selected: cita.evento === m }, textoHora(m))));
        partes.push(h("div", { class: "campo evento" }, h("label", { for: "c-evento" }, icono("copa"), tr("¿A qué hora es tu evento?")), refs.evento));
        if (cita.evento != null) {
          const limite = cita.evento - margenEvento();
          lista = d.horas.filter((x) => x.m + durServicio() <= limite);
          const libres = lista.filter((x) => x.libre);
          ideal = libres.length ? libres[libres.length - 1].m : null;
          if (ideal != null && cita.hora == null) cita.hora = ideal;
          partes.push(h("p", { class: "ayuda-paso" }, ideal != null
            ? tr("Para llegar a tiempo a tu evento de las") + " " + textoHora(cita.evento) + ", " + tr("te recomendamos empezar a las") + " " + textoHora(ideal) + "."
            : tr("Ese día no hay horas que terminen a tiempo para tu evento. Elige otro día o escríbenos por WhatsApp.")));
        }
      }
      const grupo = (titulo, l) => l.length ? [h("p", { class: "franja-t" }, icono("reloj"), tr(titulo)),
        h("div", { class: "horas", role: "group", "aria-label": tr(titulo) }, l.map((x) => h("button", { class: "hora" + (x.libre ? "" : " ocupada") + (x.m === ideal ? " ideal" : ""), type: "button", disabled: !x.libre,
          "aria-pressed": String(cita.hora === x.m), "aria-label": textoHora(x.m) + (x.libre ? "" : ". " + tr("Ocupada")) + (x.m === ideal ? ". " + tr("Recomendada") : ""),
          onclick: (e) => { cita.hora = x.m; refs.horas.querySelectorAll(".hora").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); ocultarError(); pintarResumen(); } }, textoHora(x.m))))] : null;
      partes.push(grupo("Mañana", lista.filter((x) => x.m < 720)), grupo("Tarde", lista.filter((x) => x.m >= 720 && x.m < 1080)), grupo("Noche", lista.filter((x) => x.m >= 1080)));
      reemplazar(refs.horas, partes);
      pintarResumen();
    }
    function pintarResumen() {
      if (!refs.resumen) return;
      const partes = [];
      if (cita.dia && cita.hora != null) {
        const p = EQUIPO.find((x) => x.id === cita.persona);
        partes.push(h("div", { class: "resumen-cita" }, icono("calendario"),
          h("div", null, h("b", null, fmt({ weekday: "long", day: "numeric", month: "long" }).format(desdeClave(cita.dia)) + " · " + textoHora(cita.hora)),
            elegidos.size ? h("span", null, nombresElegidos().join(" + ")) : null,
            p ? h("span", null, tr("Con") + " " + p.nombre) : null,
            aDomicilio() ? h("span", null, tr("A domicilio")) : null)));
      }
      if (limpiar(CITA.nota, 220)) partes.push(h("p", { class: "nota-cita" }, limpiar(CITA.nota, 220)));
      reemplazar(refs.resumen, partes);
      armarEnlace();
    }
    function ocultarError() { if (refs.error) refs.error.hidden = true; }

    function mensaje() {
      const p = EQUIPO.find((x) => x.id === cita.persona);
      let m = (cfg.emoji ? cfg.emoji + " " : "") + "*Reserva — " + sitio.nombre + "*\n\n";
      if (cita.apartada) m += "✅ *Ya aparté esta hora en la agenda de la página.*\n\n";
      m += "*Cliente:* " + limpiar(refs.nombre && refs.nombre.value, 80) + "\n";
      if (limpiar(refs.telefono && refs.telefono.value, 20)) m += "*Teléfono:* " + limpiar(refs.telefono.value, 20) + "\n";
      if (elegidos.size) m += "*Servicios:*\n" + [...elegidos].map((id) => { const t = buscar(id); return "• " + t.nombre + " — " + (t.desde ? "desde " : "") + usd(precio(t)); }).join("\n") + "\n";
      const ds = disenoElegido();
      if (ds) m += "*Diseño:* " + limpiar(ds.nombre, 50) + (extraDiseno() ? " (+" + usd(extraDiseno()) + ")" : "") + "\n";
      if (cita.foto) m += cita.fotoSubida ? "📷 Subí mi foto de inspiración con la cita.\n" : "📷 Tengo una foto de inspiración, te la envío por aquí.\n";
      if (conLugar) {
        if (aDomicilio()) {
          const z = zonaElegida();
          m += "*Lugar:* A domicilio" + (z ? " — " + limpiar(z.nombre, 40) : "") + (recargo() ? " (+" + usd(recargo()) + ")" : "") + "\n";
          if (limpiar(refs.direccion && refs.direccion.value, 240)) m += "*Dirección:* " + limpiar(refs.direccion.value, 240) + "\n";
        } else m += "*Lugar:* " + T.enEstudio + "\n";
      }
      if (elegidos.size) m += "*Total: " + (hayDesde() ? "desde " : "") + usd(totalPrecio()) + "*" + (totalDur() ? " (" + durTexto(totalDur()) + ")" : "") + "\n";
      if (EQUIPO.length > 1) m += "*Con:* " + (p ? p.nombre : "Quien esté libre") + "\n";
      if (cita.dia) m += "*Día:* " + fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }, "es-VE").format(desdeClave(cita.dia)) + "\n";
      if (cita.hora != null) m += "*Hora:* " + textoHora(cita.hora) + (cita.apartada ? " a " + textoHora(cita.hora + largoCita()) : "") + "\n";
      if (conEvento && cita.evento != null) m += "*Mi evento es a las:* " + textoHora(cita.evento) + "\n";
      const ab = abono();
      if (ab > 0) {
        const pg = pagoElegido();
        m += "*Abono para apartar:* " + usd(ab) + (pg ? " — " + pg.nombre : "") + "\n";
        if (EU.tasa() > 0 && pg && pg.bs) m += "Abono en bolívares: " + EU.bs(ab) + " (tasa " + EU.fmtBs.format(EU.tasa()) + ")\n";
      }
      const nota = limpiar(refs.nota && refs.nota.value, 300);
      if (nota) m += "\n*Nota:* " + nota + "\n";
      m += ab > 0 ? "\n_Te envío la captura del abono por aquí. Quedo pendiente de la confirmación._" : cita.apartada ? "\n_Quedo pendiente de la confirmación._" : "\n_Reserva enviada desde la página. Quedo pendiente de la confirmación._";
      return m;
    }
    function armarEnlace() { if (refs.enviar) refs.enviar.href = EU.wa(mensaje()); }
    function error(texto, el) {
      refs.error.textContent = tr(texto); refs.error.hidden = false;
      if (el) { el.classList.add("error"); irA(el); if (el.focus) el.focus({ preventScroll: true }); }
    }
    function faltaAlgo() {
      if (SERVS.length && !elegidos.size) { error("Elige al menos un servicio."); irA(refs.servicios); return true; }
      if (aDomicilio()) {
        if (ZONAS.length && !zonaElegida()) { error("Elige tu zona.", refs.zona); return true; }
        if (limpiar(refs.direccion.value, 240).length < 8) { error(T.errorDireccion, refs.direccion); return true; }
      }
      if (!cita.dia) { error("No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio."); return true; }
      if (cita.hora == null) { error("Elige la hora de tu cita."); irA(refs.horas); return true; }
      if (limpiar(refs.nombre.value, 80).length < 2) { error("Escribe tu nombre.", refs.nombre); return true; }
      // Completo como se escribe en el país del negocio (en Venezuela, 0414 123 4567)
      if (refs.telefono.value.replace(/\D/g, "").length < EU.pais.digitosTel) { error("Escribe tu teléfono completo, por ejemplo " + EU.pais.ejemploTel + ".", refs.telefono); return true; }
      if (!SERVS.length && limpiar(refs.nota.value, 300).length < 3) { error("Cuéntanos en la nota qué te quieres hacer.", refs.nota); return true; }
      return false;
    }
    function datosCita(foto) {
      const d = { total: totalPrecio(), desde: hayDesde(), minutos: largoCita() };
      if (conLugar) {
        d.lugar = aDomicilio() ? "domicilio" : "estudio";
        if (aDomicilio()) { const z = zonaElegida(); if (z) d.zona = limpiar(z.nombre, 40); d.recargo = recargo(); d.direccion = limpiar(refs.direccion.value, 240); }
      }
      if (conEvento && cita.evento != null) d.evento = hhmm(cita.evento);
      const ds = disenoElegido();
      if (ds) d.diseno = limpiar(ds.nombre, 50);
      if (foto) d.foto = foto;
      const ab = abono();
      if (ab > 0) { d.abono = ab; const pg = pagoElegido(); if (pg) d.pago = limpiar(pg.nombre, 40); }
      return d;
    }
    function recordarCliente() {
      EU.registrarPedido({ items: [...elegidos].map((id) => { const t = buscar(id); return { nombre: t.nombre, cantidad: 1, precio: precio(t) }; }), total: totalPrecio(), tipo: "Reserva" });
      memoria.recordar({ nombre: refs.nombre.value });
      guardar({ nombre: limpiar(refs.nombre.value, 80), telefono: limpiar(refs.telefono.value, 20), direccion: refs.direccion ? limpiar(refs.direccion.value, 240) : guardado().direccion });
    }
    function enviar(e) {
      if (faltaAlgo()) { e.preventDefault(); return; }
      if (EU.enPanel) { e.preventDefault(); avisar("En la vista previa no se envían mensajes."); return; }
      armarEnlace();
      recordarCliente();
      setTimeout(listo, 400);
    }
    // Con agenda: primero se aparta la hora en la base de datos, después se sube la foto (con el número de
    // la cita) y al final se avisa por WhatsApp
    async function apartar() {
      if (faltaAlgo()) return;
      const ini = new Date(EU.instante(cita.dia, cita.hora));
      const fin = new Date(ini.getTime() + largoCita() * 60000);
      const p = EQUIPO.find((x) => x.id === cita.persona);
      const boton = refs.apartar, txt = boton.lastChild;
      boton.disabled = true;
      txt.textContent = tr("Apartando tu hora…");
      let id;
      try {
        id = await EU.agenda.reservar({
          p_sitio: sitio.id, p_inicio: ini.toISOString(), p_fin: fin.toISOString(), p_recurso: cita.persona || "", p_recurso_nombre: p ? p.nombre : "",
          p_servicio: nombresElegidos().join(" + "), p_cliente: limpiar(refs.nombre.value, 80), p_telefono: limpiar(refs.telefono.value, 20),
          p_nota: limpiar(refs.nota.value, 300), p_capacidad: CUPO, p_datos: datosCita(cita.foto ? extFoto() : ""),
        });
      } catch (err) {
        boton.disabled = false; txt.textContent = tr("Apartar mi hora");
        if (EU.agenda.esOcupada(err)) {
          await EU.agenda.cargar(cuantosDias(), true);
          cita.hora = null; pintarDias();
          error("Esa hora ya se ocupó. Elige otra, por favor.");
        } else if (err.red) {
          error("No pudimos apartar la hora en línea. Envía tu reserva por WhatsApp y te confirmamos.");
          reemplazar($("cita-pie"), refs.error, refs.enviar);
          armarEnlace();
        } else error(err.message);
        return;
      }
      cita.apartada = true;
      if (cita.foto) { txt.textContent = tr("Subiendo tu foto…"); cita.fotoSubida = await subirFoto(id); cita.fotoFallo = !cita.fotoSubida; }
      recordarCliente();
      listo();
    }
    function listo() {
      const p = EQUIPO.find((x) => x.id === cita.persona);
      const apartada = !!cita.apartada, ab = abono(), pg = pagoElegido();
      armarEnlace();
      reemplazar($("cita-cuerpo"), h("div", { class: "listo" }, h("div", { class: "ok" }, icono("check")),
        h("h3", null, apartada ? tr("¡Tu hora quedó apartada!") : tr("¡Reserva lista!")),
        h("p", null, apartada ? tr(T.agenda) : tr("Te abrimos WhatsApp con tu reserva. Envíala y te confirmamos la hora.")),
        ab > 0 ? h("p", { class: "listo-abono" }, icono("billete"), h("span", null, tr("Para confirmar, envía el abono de") + " " + usd(ab) + (pg ? " (" + pg.nombre + ")" : "") + " " + tr("y la captura por WhatsApp."))) : null,
        cita.foto && apartada && cita.fotoFallo ? h("p", { class: "listo-abono" }, icono("camara"), h("span", null, tr("Tu foto no se pudo subir. Envíala por WhatsApp junto con el aviso."))) : null,
        h("div", { class: "resumen-cita" }, icono("calendario"),
          h("div", null, h("b", null, fmt({ weekday: "long", day: "numeric", month: "long" }).format(desdeClave(cita.dia)) + " · " + textoHora(cita.hora)),
            h("span", null, nombresElegidos().join(" + ")), p ? h("span", null, tr("Con") + " " + p.nombre) : null))));
      reemplazar($("cita-pie"),
        h("a", { class: "boton wa ancho", href: refs.enviar.href, target: "_blank", rel: "noopener" }, h("span", null, apartada ? tr("Enviar aviso por WhatsApp") : tr("Abrir WhatsApp otra vez"))),
        h("button", { class: "boton sec ancho", type: "button", "data-cerrar": "" }, h("span", null, tr("Listo"))));
      elegidos.clear(); cita.hora = null; cita.apartada = false; cita.diseno = ""; cita.evento = null; quitarFoto(); cita.fotoFallo = false;
      actualizarElegidos();
      cargarAgenda();
    }

    // Barra de abajo y botón de WhatsApp
    if ($("dock-wa")) { if (EU.whatsapp()) $("dock-wa").href = EU.wa("Hola, quisiera información sobre " + sitio.nombre + "."); else $("dock-wa").hidden = true; }
    document.querySelectorAll(".eu-mascota-flota").forEach((el) => el.remove());
    setTimeout(() => { actualizarElegidos(); cargarAgenda(); }, 0);

    /* ───────── Textos comunes en otros idiomas ───────── */
    function textosComunes() {
      if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
      const D = {
        "Reservar": ["Book", "Reservar", "Prenota"], "Reservar mi cita": ["Book my appointment", "Reservar meu horário", "Prenota il mio appuntamento"],
        "Cerrar": ["Close", "Fechar", "Chiudi"], "Abierto ahora": ["Open now", "Aberto agora", "Aperto ora"], "Foto": ["Photo", "Foto", "Foto"],
        "Desde": ["From", "A partir de", "Da"], "desde": ["from", "a partir de", "da"], "El más pedido": ["Most popular", "O mais pedido", "Il più richiesto"],
        "Quitar de mi reserva": ["Remove from my booking", "Tirar da minha reserva", "Togli dalla prenotazione"], "Agregar a mi reserva": ["Add to my booking", "Adicionar à minha reserva", "Aggiungi alla prenotazione"],
        "Agregado a tu reserva": ["Added to your booking", "Adicionado à sua reserva", "Aggiunto alla prenotazione"], "servicio": ["service", "serviço", "servizio"], "servicios": ["services", "serviços", "servizi"],
        "Ver foto": ["View photo", "Ver foto", "Vedi foto"], "Foto anterior": ["Previous photo", "Foto anterior", "Foto precedente"], "Foto siguiente": ["Next photo", "Próxima foto", "Foto successiva"], "Fotos": ["Photos", "Fotos", "Foto"],
        "Días que trabaja": ["Working days", "Dias de trabalho", "Giorni di lavoro"], "Reservar con": ["Book with", "Reservar com", "Prenota con"],
        "Lun": ["Mon", "Seg", "Lun"], "Mar": ["Tue", "Ter", "Mar"], "Mié": ["Wed", "Qua", "Mer"], "Jue": ["Thu", "Qui", "Gio"], "Vie": ["Fri", "Sex", "Ven"], "Sáb": ["Sat", "Sáb", "Sab"], "Dom": ["Sun", "Dom", "Dom"],
        "Tasa del día": ["Today's rate", "Taxa do dia", "Tasso del giorno"], "En la vista previa no se envían mensajes.": ["Messages aren't sent from the preview.", "Na pré-visualização não se enviam mensagens.", "Dall'anteprima non si inviano messaggi."],
        "¿Qué te vas a hacer?": ["What would you like?", "O que você vai fazer?", "Cosa ti fai?"], "¿Con quién?": ["With whom?", "Com quem?", "Con chi?"], "Quien esté libre": ["Whoever is free", "Quem estiver livre", "Chi è libero"],
        "Elige el día": ["Choose the day", "Escolha o dia", "Scegli il giorno"], "Elige la hora": ["Choose the time", "Escolha a hora", "Scegli l'ora"],
        "Nombre y apellido": ["First and last name", "Nome e sobrenome", "Nome e cognome"], "Tus datos": ["Your details", "Seus dados", "I tuoi dati"], "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"],
        "(opcional)": ["(optional)", "(opcional)", "(facoltativo)"], "Reservar por WhatsApp": ["Book on WhatsApp", "Reservar pelo WhatsApp", "Prenota su WhatsApp"],
        "Teléfono (WhatsApp)": ["Phone (WhatsApp)", "Telefone (WhatsApp)", "Telefono (WhatsApp)"], "Ej: 0414 123 4567": ["E.g. 0414 123 4567", "Ex: 0414 123 4567", "Es: 0414 123 4567"],
        "Apartar mi hora": ["Book my time", "Reservar meu horário", "Prenota il mio orario"], "Apartando tu hora…": ["Booking your time…", "Reservando seu horário…", "Prenotazione in corso…"],
        "Subiendo tu foto…": ["Uploading your photo…", "Enviando sua foto…", "Caricamento della foto…"],
        "Ocupada": ["Taken", "Ocupado", "Occupato"], "Recomendada": ["Recommended", "Recomendado", "Consigliato"], "Esa hora ya se ocupó. Elige otra, por favor.": ["That time was just taken. Please choose another.", "Esse horário acabou de ser ocupado. Escolha outro, por favor.", "Quell'orario è stato appena preso. Scegline un altro, per favore."],
        "Escribe tu teléfono completo, por ejemplo 0414 123 4567.": ["Enter your full phone number, e.g. 0414 123 4567.", "Escreva seu telefone completo, por exemplo 0414 123 4567.", "Scrivi il numero completo, ad esempio 0414 123 4567."],
        "No pudimos apartar la hora en línea. Envía tu reserva por WhatsApp y te confirmamos.": ["We couldn't book the time online. Send your booking on WhatsApp and we'll confirm.", "Não conseguimos reservar o horário online. Envie sua reserva pelo WhatsApp e confirmamos.", "Non siamo riusciti a prenotare online. Invia la prenotazione su WhatsApp e ti confermiamo."],
        "¡Tu hora quedó apartada!": ["Your time is booked!", "Seu horário está reservado!", "Il tuo orario è prenotato!"],
        "Ya está en nuestra agenda. Envíanos el aviso por WhatsApp y te confirmamos.": ["It's in our schedule. Send us the notice on WhatsApp and we'll confirm.", "Já está na nossa agenda. Envie o aviso pelo WhatsApp e confirmamos.", "È nella nostra agenda. Inviaci l'avviso su WhatsApp e ti confermiamo."],
        "Enviar aviso por WhatsApp": ["Send notice on WhatsApp", "Enviar aviso pelo WhatsApp", "Invia avviso su WhatsApp"], "Ver todos los servicios": ["See all services", "Ver todos os serviços", "Vedi tutti i servizi"],
        "Total desde": ["Total from", "Total a partir de", "Totale da"], "Total": ["Total", "Total", "Totale"], "Sin horas disponibles": ["No times available", "Sem horários disponíveis", "Nessun orario disponibile"],
        "No hay horas disponibles en los próximos días. Escríbenos por WhatsApp y te buscamos un espacio.": ["No times available in the coming days. Message us on WhatsApp and we'll find you a slot.", "Não há horários nos próximos dias. Fale conosco pelo WhatsApp e encontramos um espaço.", "Nessun orario nei prossimi giorni. Scrivici su WhatsApp e ti troviamo uno spazio."],
        "Mañana": ["Morning", "Manhã", "Mattina"], "Tarde": ["Afternoon", "Tarde", "Pomeriggio"], "Noche": ["Evening", "Noite", "Sera"], "Con": ["With", "Com", "Con"],
        "Elige al menos un servicio.": ["Choose at least one service.", "Escolha pelo menos um serviço.", "Scegli almeno un servizio."],
        "¿Qué te quieres hacer?": ["What would you like done?", "O que você quer fazer?", "Cosa vorresti fare?"],
        "Te decimos cuánto es el abono al confirmar tu cita.": ["We'll tell you the deposit when we confirm your appointment.", "Informamos o valor do sinal ao confirmar seu horário.", "Ti diremo l'acconto quando confermiamo l'appuntamento."],
        "Cuéntanos en la nota qué te quieres hacer.": ["Tell us in the note what you'd like done.", "Conte na nota o que você quer fazer.", "Scrivi nella nota cosa vorresti fare."],"Elige la hora de tu cita.": ["Choose the time of your appointment.", "Escolha a hora do seu horário.", "Scegli l'ora dell'appuntamento."],
        "Escribe tu nombre.": ["Enter your name.", "Escreva seu nome.", "Scrivi il tuo nome."], "¡Reserva lista!": ["Booking ready!", "Reserva pronta!", "Prenotazione pronta!"],
        "Te abrimos WhatsApp con tu reserva. Envíala y te confirmamos la hora.": ["We opened WhatsApp with your booking. Send it and we'll confirm the time.", "Abrimos o WhatsApp com sua reserva. Envie e confirmamos o horário.", "Ti abbiamo aperto WhatsApp con la prenotazione. Inviala e ti confermiamo l'orario."],
        "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Listo": ["Done", "Pronto", "Fatto"], "Servicios": ["Services", "Serviços", "Servizi"],
        "A domicilio": ["At your home", "Em domicílio", "A domicilio"], "Diseño": ["Design", "Design", "Design"], "Diseños": ["Designs", "Designs", "Design"], "Sin diseño": ["No design", "Sem design", "Senza design"],
        "Diseño elegido": ["Design chosen", "Design escolhido", "Design scelto"], "Tu foto de inspiración": ["Your inspiration photo", "Sua foto de inspiração", "La tua foto di ispirazione"],
        "Le llega junto con tu cita.": ["It's sent along with your appointment.", "Ela vai junto com o seu horário.", "Arriva insieme all'appuntamento."], "Quitar foto": ["Remove photo", "Tirar foto", "Togli foto"],
        "Subir mi foto de inspiración": ["Upload my inspiration photo", "Enviar minha foto de inspiração", "Carica la mia foto di ispirazione"], "Subir una foto de lo que quieres": ["Upload a photo of what you want", "Enviar uma foto do que você quer", "Carica una foto di ciò che vuoi"],
        "Opcional. Una foto o captura de lo que te gusta.": ["Optional. A photo or screenshot of what you like.", "Opcional. Uma foto ou captura do que você gosta.", "Facoltativo. Una foto o uno screenshot di ciò che ti piace."],
        "Elige una foto (JPG, PNG o WebP).": ["Choose a photo (JPG, PNG or WebP).", "Escolha uma foto (JPG, PNG ou WebP).", "Scegli una foto (JPG, PNG o WebP)."], "No pudimos abrir esa foto. Prueba con otra.": ["We couldn't open that photo. Try another one.", "Não conseguimos abrir essa foto. Tente outra.", "Non siamo riusciti ad aprire la foto. Provane un'altra."],
        "En nuestro local": ["At our place", "No nosso espaço", "Nel nostro locale"], "Recargo según tu zona": ["Surcharge by area", "Taxa conforme sua região", "Supplemento in base alla zona"], "Recargo": ["Surcharge", "Taxa", "Supplemento"], "Sin recargo": ["No surcharge", "Sem taxa", "Senza supplemento"],
        "Elige tu zona": ["Choose your area", "Escolha sua região", "Scegli la tua zona"], "Tu zona": ["Your area", "Sua região", "La tua zona"], "Dirección": ["Address", "Endereço", "Indirizzo"], "Elige tu zona.": ["Choose your area.", "Escolha sua região.", "Scegli la tua zona."],
        "Urbanización, calle, casa o edificio y un punto de referencia": ["Neighborhood, street, house or building and a landmark", "Bairro, rua, casa ou prédio e um ponto de referência", "Quartiere, via, casa o palazzo e un punto di riferimento"],
        "Abono para apartar": ["Deposit to book", "Sinal para reservar", "Acconto per prenotare"], "Elige tus servicios para ver cuánto es el abono.": ["Choose your services to see the deposit.", "Escolha seus serviços para ver o sinal.", "Scegli i servizi per vedere l'acconto."],
        "Esta cita se paga completa para apartarla.": ["This appointment is paid in full to book it.", "Este horário é pago por completo para reservar.", "Questo appuntamento si paga per intero per prenotarlo."],
        "Para apartar tu cita se abona": ["To book your appointment, the deposit is", "Para reservar seu horário, o sinal é de", "Per prenotare l'appuntamento, l'acconto è di"], "El resto lo pagas el día de tu cita.": ["You pay the rest on the day of your appointment.", "O restante você paga no dia do seu horário.", "Il resto lo paghi il giorno dell'appuntamento."],
        "Para confirmar, envía el abono de": ["To confirm, send the deposit of", "Para confirmar, envie o sinal de", "Per confermare, invia l'acconto di"], "y la captura por WhatsApp.": ["and the screenshot on WhatsApp.", "e o comprovante pelo WhatsApp.", "e lo screenshot su WhatsApp."],
        "Tu foto no se pudo subir. Envíala por WhatsApp junto con el aviso.": ["Your photo couldn't be uploaded. Send it on WhatsApp with the notice.", "Sua foto não pôde ser enviada. Mande pelo WhatsApp junto com o aviso.", "Non è stato possibile caricare la foto. Inviala su WhatsApp con l'avviso."],
        "No tengo evento a una hora fija": ["No event at a set time", "Não tenho evento em hora marcada", "Nessun evento a un'ora fissa"], "¿A qué hora es tu evento?": ["What time is your event?", "A que horas é seu evento?", "A che ora è il tuo evento?"],
        "Para llegar a tiempo a tu evento de las": ["To be on time for your event at", "Para chegar a tempo ao seu evento das", "Per arrivare in tempo al tuo evento delle"], "te recomendamos empezar a las": ["we suggest starting at", "recomendamos começar às", "ti consigliamo di iniziare alle"],
        "Ese día no hay horas que terminen a tiempo para tu evento. Elige otro día o escríbenos por WhatsApp.": ["That day there are no times that finish before your event. Choose another day or message us on WhatsApp.", "Nesse dia não há horários que terminem a tempo do seu evento. Escolha outro dia ou fale conosco pelo WhatsApp.", "Quel giorno non ci sono orari che finiscono in tempo per l'evento. Scegli un altro giorno o scrivici su WhatsApp."],
        "Solo salen quienes hacen lo que elegiste.": ["Only those who do what you chose are shown.", "Só aparecem quem faz o que você escolheu.", "Compare solo chi fa ciò che hai scelto."], "Para lo que elegiste te atiende quien esté libre.": ["For what you chose, whoever is free will attend you.", "Para o que você escolheu, quem estiver livre te atende.", "Per ciò che hai scelto ti segue chi è libero."],
        "Próxima cita libre": ["Next free appointment", "Próximo horário livre", "Prossimo appuntamento libero"], "Sin horas libres por ahora": ["No free times for now", "Sem horários livres por enquanto", "Nessun orario libero per ora"],
        "Escríbenos por WhatsApp": ["Message us on WhatsApp", "Fale conosco pelo WhatsApp", "Scrivici su WhatsApp"], "Preguntas frecuentes": ["Frequently asked questions", "Perguntas frequentes", "Domande frequenti"],
        "Puedes reservar tu cita y te respondemos apenas abramos.": ["You can book your appointment and we'll reply as soon as we open.", "Você pode reservar seu horário e responderemos assim que abrirmos.", "Puoi prenotare e ti risponderemo appena apriamo."],
      };
      const PAT = [
        [/^Reservar con (.+)$/, ["Book with $1", "Reservar com $1", "Prenota con $1"]],
        [/^Con ([A-ZÁÉÍÓÚÑ][\wáéíóúñü.'-]*(?: (?:(?:de|del|la|las|los|y) )*[A-ZÁÉÍÓÚÑ][\wáéíóúñü.'-]*)*)$/, ["With $1", "Com $1", "Con $1"]], // solo nombres («Con Andrés»), no las descripciones («Con pinza y gel»)
        [/^Foto (\d+)$/, ["Photo $1", "Foto $1", "Foto $1"]],
        [/^Ver foto (\d+)$/, ["View photo $1", "Ver foto $1", "Vedi foto $1"]],
        [/^Reservar · (desde )?(.+)$/, (m) => ["Book · ", "Reservar · ", "Prenota · "][EU.idiomaCol] + (m[1] ? ["from ", "a partir de ", "da "][EU.idiomaCol] : "") + m[2]],
        [/^(\d+) servicios?( · (?:\d+ h(?: \d+ min)?|\d+ min))?$/, (m) => m[1] + " " + (m[1] === "1" ? ["service", "serviço", "servizio"] : ["services", "serviços", "servizi"])[EU.idiomaCol] + (m[2] || "")],
        [/^desde (\D{0,4}\d[\d.,]*(?: ?\D{1,4})?)$/, ["from $1", "a partir de $1", "da $1"]], // solo precios («desde $15»)
        [/^Total( desde)? · (\d+ h(?: \d+ min)?|\d+ min)$/, (m) => (m[1] ? ["Total from", "Total a partir de", "Totale da"] : ["Total", "Total", "Totale"])[EU.idiomaCol] + " · " + m[2]],
        [/^Ver todos los servicios \((\d+)\)$/, ["See all services ($1)", "Ver todos os serviços ($1)", "Vedi tutti i servizi ($1)"]],
        [/^Tasa del día: (.+)$/, ["Today's rate: $1", "Taxa do dia: $1", "Tasso del giorno: $1"]],
        [/^(Quitar de mi reserva|Agregar a mi reserva): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
        [/^A domicilio · (.+)$/, ["At your home · $1", "Em domicílio · $1", "A domicilio · $1"]],
        [/^Diseño · (.+)$/, ["Design · $1", "Design · $1", "Design · $1"]],
        [/^Recargo \+(.+)$/, ["Surcharge +$1", "Taxa +$1", "Supplemento +$1"]],
      ];
      EU.idiomaAgregar(D, PAT);
    }

    return {
      c, h, poner, reemplazar, icono, limpiar, tr, usd, $, avisar, iniciales, diasDe, areasDe, DIAS_CORTOS, sinMovimiento,
      CATS, SERVS, EQUIPO, CITA, ABONO, DOM, ZONAS, DISENOS, reservas, conLugar, conFoto,
      buscar, precio, dur, durTexto, elegidos, alternar, elegirDiseno, get diseno() { return cita.diseno; },
      abrirCita, abrirVisor, galeria, imagen, opiniones, estrellas, pintarPreguntas, pintarInfo,
      proximaLibre, horasDelDia, cuandoTexto, textoHora, claveDia, desdeClave, fmt,
      alCambiar: (f) => oyentes.push(f), alAgenda: (f) => oyentesAgenda.push(f),
    };
  };
})();
