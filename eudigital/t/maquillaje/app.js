/* Plantilla Maquillaje: el espejo con bombillos (la foto, el nombre, el aviso metido en el marco y las
   placas con los datos), la mesa del tocador con la reserva y los looks con su banda de satén, lo que
   completa el look, a domicilio con recargo por zona, sus trabajos, quién maquilla (pases de camerino),
   el estudio, opiniones y preguntas. La reserva, las horas libres, la hora del evento, el abono y el
   aviso por WhatsApp los hace el motor compartido (core/belleza.js).
   Todo lo que escribe el dueño se pinta con textContent. */
EU.alListo(function (sitio) {
  "use strict";
  textosPropios();
  const B = EU.belleza(sitio, {
    plantilla: "maquillaje", emoji: "💄", icono: "brocha", lugar: true, evento: true,
    textos: {
      pasoServicios: "¿Qué look quieres?", pasoLugar: "¿Dónde te maquillamos?", conQuien: "¿Quién te maquilla?",
      notaLabel: "Nota para tu maquilladora", notaEjemplo: "Ej: piel grasa, alergias, color del vestido",
      enEstudio: "En el estudio", errorDireccion: "Escribe la dirección donde te maquillamos.",
      agenda: "Ya está en la agenda del estudio. Envíanos el aviso por WhatsApp y te confirmamos.",
    },
  });
  const { c, h, reemplazar, icono, limpiar, tr, usd, $ } = B;
  const PORTADA = Object.assign({ etiqueta: "", nota: "", cambiar: true, bombillos: true, fotos: [], datos: [] }, c.portada || {});
  const ANCHO = matchMedia("(min-width:1000px)");
  const ORDEN_DIAS = ["1", "2", "3", "4", "5", "6", "0"];
  const conLuz = PORTADA.bombillos !== false;

  /* ───────── Cabecera ───────── */
  const logo = (EU.miniatura || EU.url)(c.negocio.logo);
  reemplazar($("marca"),
    logo ? h("img", { class: "marca-logo", src: logo, alt: "", "data-eu-logo": "" }) : h("span", { class: "marca-ico", "aria-hidden": "true" }, icono("brocha")),
    h("span", { class: "marca-txt" }, h("b", null, sitio.nombre), h("span", null, limpiar(PORTADA.etiqueta, 40) || tr("Maquillaje"))));

  /* ───────── El espejo ───────── */
  const FOTOS = (PORTADA.fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 6);
  const camerino = $("inicio");
  const triple = () => FOTOS.length >= 3 && ANCHO.matches;
  // En el espejo de tres hojas, las hojas de los lados tienen la 2.ª y la 3.ª foto; la del centro, las demás
  const enCentro = () => FOTOS.map((_, i) => i).filter((i) => !triple() || (i !== 1 && i !== 2));
  let actual = 0, reloj = null;

  FOTOS.forEach((u, i) => $("fotos-espejo").appendChild(h("img", { class: i === 0 ? "activa" : null, src: u, alt: "",
    loading: i === 0 ? "eager" : "lazy", fetchpriority: i === 0 ? "high" : null, decoding: "async" })));
  if (FOTOS[1]) $("fotos-izq").appendChild(h("img", { class: "activa", src: FOTOS[1], alt: "", loading: "lazy", decoding: "async" }));
  if (FOTOS[2]) $("fotos-der").appendChild(h("img", { class: "activa", src: FOTOS[2], alt: "", loading: "lazy", decoding: "async" }));

  function mostrar(i) {
    actual = i;
    [...$("fotos-espejo").children].forEach((im, k) => im.classList.toggle("activa", k === i));
    [...$("puntos-espejo").children].forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.i) === i)));
  }
  function pasar(d) {
    const p = enCentro();
    if (p.length < 2) return;
    const k = Math.max(0, p.indexOf(actual));
    mostrar(p[(k + d + p.length) % p.length]);
  }
  function reiniciar() {
    clearInterval(reloj);
    if (enCentro().length > 1 && PORTADA.cambiar !== false && !B.sinMovimiento()) reloj = setInterval(() => { if (!document.hidden) pasar(1); }, 5600);
  }
  function pintarPuntos() {
    const p = enCentro();
    $("puntos-espejo").hidden = p.length < 2;
    reemplazar($("puntos-espejo"), p.length < 2 ? null : p.map((i, k) => h("button", {
      type: "button", "data-i": String(i), "aria-label": tr("Foto") + " " + (k + 1), "aria-current": String(i === actual),
      onclick: () => { mostrar(i); reiniciar(); },
    })));
  }
  let x0 = null;
  const centro = camerino.querySelector(".espejo.centro");
  centro.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  centro.addEventListener("touchend", (e) => {
    if (x0 == null) return;
    const dx = e.changedTouches[0].clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50) { pasar(dx < 0 ? 1 : -1); reiniciar(); }
  }, { passive: true });

  // Bombillos alrededor de cada hoja del espejo. Se encienden en orden: subiendo por la izquierda,
  // por arriba y bajando por la derecha; en las hojas de los lados, desde el centro hacia afuera.
  function fila(clase, n, orden) { return h("div", { class: "fila-b " + clase }, Array.from({ length: n }, (_, j) => h("span", { class: "bombillo", style: "--i:" + orden(j) }))); }
  function bombillos() {
    camerino.querySelectorAll(".bombillos").forEach((b) => b.remove());
    const ancho = ANCHO.matches;
    const arriba = ancho ? 8 : 7, lado = ancho ? 9 : 7;
    centro.appendChild(h("div", { class: "bombillos", "aria-hidden": "true" },
      fila("izq", lado, (j) => lado - 1 - j), fila("arriba", arriba, (j) => lado + j), fila("der", lado, (j) => lado + arriba + j)));
    if (!triple()) return;
    const base = lado * 2 + arriba, ar = 5, la = 8;
    camerino.querySelector(".lado.izq").appendChild(h("div", { class: "bombillos" }, fila("arriba", ar, (j) => base + (ar - 1 - j)), fila("izq", la, (j) => base + ar + j)));
    camerino.querySelector(".lado.der").appendChild(h("div", { class: "bombillos" }, fila("arriba", ar, (j) => base + j), fila("der", la, (j) => base + ar + j)));
  }
  function encender() {
    if (!conLuz) { camerino.classList.add("apagado"); return; }
    if (B.sinMovimiento() || EU.enPanel) { camerino.classList.add("encendidos"); return; }
    camerino.querySelectorAll(".vidrio").forEach((v) => v.appendChild(h("span", { class: "penumbra", "aria-hidden": "true" })));
    camerino.classList.add("encender");
    void camerino.offsetWidth; // que la penumbra se pinte antes de aclararse
    requestAnimationFrame(() => camerino.classList.add("encendidos"));
  }
  const fotosLado = (n) => { const l = camerino.querySelector(".lado." + n); if (l) l.hidden = !triple(); };
  function acomodar() {
    fotosLado("izq"); fotosLado("der");
    if (!enCentro().includes(actual)) mostrar(enCentro()[0] || 0);
    bombillos(); pintarPuntos(); reiniciar();
  }
  fotosLado("izq"); fotosLado("der");
  bombillos(); pintarPuntos(); reiniciar(); encender();
  if (ANCHO.addEventListener) ANCHO.addEventListener("change", acomodar); else if (ANCHO.addListener) ANCHO.addListener(acomodar);

  $("nombre").textContent = sitio.nombre;
  const eslogan = limpiar(c.negocio.eslogan, 90);
  $("eslogan").textContent = eslogan;
  $("eslogan").hidden = !eslogan;
  const nota = limpiar(PORTADA.nota, 50);
  $("nota-espejo").textContent = nota;
  $("nota-espejo").hidden = !nota;
  const datos = (PORTADA.datos || []).filter((p) => Array.isArray(p) && limpiar(p[0], 12) && limpiar(p[1], 40)).slice(0, 3);
  if (datos.length) {
    $("placas").hidden = false;
    reemplazar($("placas"), datos.map((p) => h("li", null, h("b", null, limpiar(p[0], 12)), h("span", null, limpiar(p[1], 40)))));
  }

  /* ───────── La mesa: si está abierto, la próxima hora libre y la descripción ───────── */
  function pintarEstado() {
    const est = EU.estado();
    const prox = B.reservas ? B.proximaLibre() : null;
    reemplazar($("estado-fila"),
      h("span", { class: "abierto" + (est.abierto ? "" : " cerrado") }, h("span", { class: "punto", "aria-hidden": "true" }), est.abierto ? tr("Abierto ahora") : est.texto),
      !B.reservas ? null : prox
        ? h("button", { class: "proxima", type: "button", onclick: () => B.abrirCita({ dia: prox.clave, hora: prox.m }) },
          icono("calendario"), h("span", null, tr("Próxima cita libre") + ":"), h("b", null, B.cuandoTexto(prox.fecha, prox.m)))
        : h("span", { class: "proxima" }, icono("calendario"), tr("Sin horas libres por ahora")));
  }
  pintarEstado();
  B.alAgenda(pintarEstado);
  const desc = limpiar(c.negocio.descripcion, 280);
  $("descripcion").textContent = desc;
  $("descripcion").hidden = !desc;

  /* ───────── Los looks y lo que los completa ───────── */
  const conServs = B.CATS.filter((k) => B.SERVS.some((t) => t.cat === k.id));
  const deLaCat = (k) => B.SERVS.filter((t) => t.cat === k.id);
  const todasConFoto = (k) => deLaCat(k).every((t) => EU.url(t.foto));
  const meta = (t) => [B.durTexto(B.dur(t)), limpiar(t.desc, 160)].filter(Boolean).join(" · ");
  const precio = (t) => [t.desde ? h("small", null, tr("desde")) : null, usd(B.precio(t))];
  function botonElegir(t, idNombre) {
    const dentro = B.elegidos.has(t.id);
    if (idNombre) {
      // Con texto a la vista: su nombre es «Elegir» y el look lo describe
      return h("button", { class: "tomar", type: "button", "data-elegir": t.id, "aria-pressed": String(dentro), "aria-describedby": idNombre, onclick: () => B.alternar(t.id) },
        h("span", { class: "no" }, tr("Elegir")), h("span", { class: "si" }, icono("check"), tr("Elegido")));
    }
    return h("button", { class: "tomar ico", type: "button", "data-elegir": t.id, "data-nombre": t.nombre, "aria-pressed": String(dentro),
      "aria-label": (dentro ? tr("Quitar de mi reserva") : tr("Agregar a mi reserva")) + ": " + t.nombre, onclick: () => B.alternar(t.id) },
    h("span", { class: "no" }, icono("mas")), h("span", { class: "si" }, icono("check")));
  }
  function tarjetaLook(t) {
    const id = "look-" + t.id;
    return h("article", { class: "look", "data-eu-producto": "" },
      h("figure", { class: "look-foto" },
        B.imagen(t.foto, "(min-width:1040px) 280px, (min-width:700px) 31vw, 74vw"),
        h("h3", { class: "banda", id }, t.nombre),
        t.destacado ? h("span", { class: "sello" }, tr("El más pedido")) : null,
        h("button", { class: "ver", type: "button", "aria-label": tr("Ver foto") + ": " + t.nombre, onclick: () => B.abrirVisor([EU.url(t.foto)], 0) })),
      h("div", { class: "look-pie" },
        h("div", { class: "look-txt" }, h("p", { class: "precio-g" }, precio(t)), meta(t) ? h("p", { class: "look-meta" }, meta(t)) : null),
        botonElegir(t, id)));
  }
  function filaExtra(t) {
    const foto = EU.url(t.foto);
    return h("li", { class: "extra", "data-eu-producto": "" },
      h("span", { class: "extra-ico", "aria-hidden": "true" }, foto ? B.imagen(t.foto, null, { class: "extra-mini" }) : icono(t.icono)),
      h("div", { class: "extra-txt" },
        h("p", { class: "extra-fila" },
          h("b", null, t.nombre, t.destacado ? h("span", { class: "marca-top" }, tr("El más pedido")) : null),
          h("span", { class: "guia", "aria-hidden": "true" }),
          h("span", { class: "precio-g" }, precio(t))),
        meta(t) ? h("p", { class: "extra-meta" }, meta(t)) : null),
      botonElegir(t));
  }
  function pintarCarta() {
    if (!conServs.length) { reemplazar($("carta"), h("p", { class: "carta-vacia" }, tr("Pronto publicaremos nuestros looks."))); return; }
    const conFotos = conServs.filter(todasConFoto), enFilas = conServs.filter((k) => !todasConFoto(k));
    reemplazar($("carta"),
      conFotos.map((k, i) => h("div", { class: "grupo", role: "group", "aria-label": limpiar(k.nombre, 40) },
        i ? h("h3", { class: "grupo-t" }, limpiar(k.nombre, 40)) : null,
        h("div", { class: "tira-looks" }, deLaCat(k).map(tarjetaLook)))),
      enFilas.length ? h("div", { class: "grupos-filas", style: conFotos.length ? null : "margin-top:0" }, enFilas.map((k) => h("div", { class: "grupo" },
        h("h3", { class: "grupo-t" }, limpiar(k.nombre, 40)), h("ul", { class: "filas" }, deLaCat(k).map(filaExtra))))) : null);
  }
  pintarCarta();

  /* ───────── A domicilio ───────── */
  if (B.conLugar) {
    $("domicilio").hidden = false;
    const notaDom = limpiar(B.DOM.nota, 220);
    $("dom-nota").textContent = notaDom;
    $("dom-nota").hidden = !notaDom;
    const dir = limpiar(c.negocio.direccion, 140);
    $("dom-estudio").textContent = B.DOM.estudio === false ? tr("Solo trabajamos a domicilio.") : tr("O ven al estudio") + (dir ? ": " + dir : "") + ".";
    const recargo = (n) => (Number(n) > 0 ? [h("span", { class: "signo" }, "+"), usd(Number(n))] : tr("Sin recargo"));
    const filas = B.ZONAS.length ? B.ZONAS.map((z) => [limpiar(z.nombre, 40), recargo(z.recargo)]) : [[tr("Recargo"), recargo(B.DOM.recargo)]];
    reemplazar($("lista-zonas"), filas.map((f) => h("li", null, h("span", null, f[0]), h("span", { class: "guia", "aria-hidden": "true" }), h("b", null, f[1]))));
  }

  /* ───────── Trabajos, equipo, estudio y opiniones ───────── */
  const TRAB = Object.assign({ titulo: "", fotos: [] }, c.trabajos || {});
  if (limpiar(TRAB.titulo, 40)) $("t-trab").textContent = limpiar(TRAB.titulo, 40);
  const fotosTrab = (TRAB.fotos || []).map((u) => EU.url(u)).filter(Boolean);
  if (!B.galeria("trabajos", "galeria-trabajos", fotosTrab, matchMedia("(min-width:760px)").matches ? 8 : 6, { sizes: "(min-width:760px) 25vw, 50vw" })) $("nav-trabajos").hidden = true;

  function usuarioIg(x) {
    const u = limpiar(x, 80).replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
    return /^[A-Za-z0-9._]{1,30}$/.test(u) ? u : "";
  }
  if (B.EQUIPO.length) {
    $("equipo").hidden = false;
    const n = B.EQUIPO.length;
    $("lista-equipo").className = "pases" + (n === 1 ? " uno" : n === 3 || n >= 5 ? " tres" : "");
    reemplazar($("lista-equipo"), B.EQUIPO.map((p) => {
      const nombre = limpiar(p.nombre, 40), dias = B.diasDe(p), ig = usuarioIg(p.instagram);
      const trabaja = ORDEN_DIAS.filter((d) => dias.includes(d)).map((d) => tr(B.DIAS_CORTOS[Number(d)]));
      return h("article", { class: "pase" },
        h("span", { class: "ranura", "aria-hidden": "true" }),
        EU.url(p.foto) ? B.imagen(p.foto, "(min-width:1040px) 360px, 108px", { class: "pase-foto" }) : h("span", { class: "pase-ini", "aria-hidden": "true" }, B.iniciales(nombre)),
        h("div", { class: "pase-txt" },
          h("h3", null, nombre),
          limpiar(p.cargo, 60) ? h("p", { class: "cargo" }, limpiar(p.cargo, 60)) : null,
          limpiar(p.desc, 220) ? h("p", { class: "bio" }, limpiar(p.desc, 220)) : null,
          h("p", { class: "solo-lector" }, tr("Días que trabaja") + ": " + trabaja.join(", ")),
          h("ul", { class: "dias-p", "aria-hidden": "true" }, ORDEN_DIAS.map((d) => h("li", { class: dias.includes(d) ? "si" : null }, tr(B.DIAS_CORTOS[Number(d)])))),
          h("div", { class: "pase-acc" },
            h("button", { class: "boton chico", type: "button", "data-agendar": "", "data-persona": p.id }, tr("Reservar con") + " " + nombre.split(" ")[0]),
            ig ? h("a", { class: "ig", href: "https://www.instagram.com/" + ig + "/", target: "_blank", rel: "noopener" }, icono("insta"), "@" + ig) : null)));
    }));
  } else $("nav-equipo").hidden = true;

  const fotosEst = ((c.local && c.local.fotos) || []).map((u) => EU.url(u)).filter(Boolean);
  B.galeria("estudio", "galeria-estudio", fotosEst, 5, { sizes: "(min-width:760px) 50vw, 100vw" });

  const ops = B.opiniones().slice(0, matchMedia("(min-width:900px)").matches ? 6 : 3);
  if (ops.length) {
    $("opiniones").hidden = false;
    reemplazar($("lista-opiniones"), ops.map((o) => h("figure", { class: "op" },
      h("blockquote", null, o.texto),
      h("figcaption", null, B.estrellas(o.estrellas), h("b", null, o.nombre), o.servicio ? h("span", null, o.servicio) : null))));
  }
  B.pintarPreguntas();
  if (EU.whatsapp()) $("preg-wa").href = EU.wa("Hola, tengo una pregunta sobre " + sitio.nombre + ".");
  else $("preg-otra").hidden = true;

  /* ───────── Llamado final e información ───────── */
  const tira = $("tira-bombillos");
  reemplazar(tira, Array.from({ length: Math.max(8, Math.min(28, Math.round(innerWidth / 48))) }, () => h("span", { class: "bombillo" })));
  if (conLuz) tira.classList.add("encendidos");
  const soloDomicilio = B.conLugar && B.DOM.estudio === false;
  if (soloDomicilio) $("t-info").textContent = tr("Contacto");
  B.pintarInfo(soloDomicilio ? "Contacto" : "El estudio");

  /* ───────── Textos de esta plantilla en otros idiomas ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    EU.idiomaAgregar({
      "Looks": ["Looks", "Looks", "Look"], "Trabajos": ["Our work", "Trabalhos", "Lavori"], "Quién maquilla": ["Artists", "Quem maquia", "Chi trucca"], "Contacto": ["Contact", "Contato", "Contatti"],
      "Secciones": ["Sections", "Seções", "Sezioni"], "Maquillaje": ["Makeup", "Maquiagem", "Trucco"], "Fotos del espejo": ["Mirror photos", "Fotos do espelho", "Foto dello specchio"],
      "Reservar y looks": ["Booking and looks", "Reserva e looks", "Prenotazione e look"], "Elige tu look": ["Choose your look", "Escolha seu look", "Scegli il tuo look"],
      "Toca «Elegir» en uno o varios y aparta tu cita con todo junto.": ["Tap «Choose» on one or more and book your appointment with everything together.", "Toque em «Escolher» em um ou vários e reserve seu horário com tudo junto.", "Tocca «Scegli» su uno o più e prenota l'appuntamento con tutto insieme."],
      "Elegir": ["Choose", "Escolher", "Scegli"], "Elegido": ["Chosen", "Escolhido", "Scelto"],
      "Pronto publicaremos nuestros looks.": ["We'll publish our looks soon.", "Em breve publicaremos nossos looks.", "Presto pubblicheremo i nostri look."],
      "Vamos a donde estés": ["We come to you", "Vamos até você", "Veniamo da te"], "Reservar a domicilio": ["Book at your place", "Reservar em domicílio", "Prenota a domicilio"],
      "Recargo por zona": ["Surcharge by area", "Taxa por região", "Supplemento per zona"], "Se suma al total cuando reservas.": ["It's added to the total when you book.", "É somada ao total quando você reserva.", "Si aggiunge al totale quando prenoti."],
      "O ven al estudio": ["Or come to the studio", "Ou venha ao estúdio", "Oppure vieni in studio"], "Solo trabajamos a domicilio.": ["We only work at your place.", "Só atendemos em domicílio.", "Lavoriamo solo a domicilio."],
      "Mis trabajos": ["My work", "Meus trabalhos", "I miei lavori"], "Toca una foto para verla en grande.": ["Tap a photo to see it larger.", "Toque em uma foto para ver maior.", "Tocca una foto per vederla in grande."],
      "Quién te maquilla": ["Your makeup artist", "Quem te maquia", "Chi ti trucca"], "El estudio": ["The studio", "O estúdio", "Lo studio"], "Lo que dicen": ["What they say", "O que dizem", "Cosa dicono"],
      "¿Tienes un evento?": ["Got an event?", "Tem um evento?", "Hai un evento?"],
      "Elige tu look, dinos a qué hora es tu evento y aparta tu cita.": ["Choose your look, tell us when your event is and book your appointment.", "Escolha seu look, diga a que horas é seu evento e reserve seu horário.", "Scegli il tuo look, dicci a che ora è l'evento e prenota l'appuntamento."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Reserva tu cita": ["Book your appointment", "Reserve seu horário", "Prenota il tuo appuntamento"],
      "¿Qué look quieres?": ["Which look would you like?", "Qual look você quer?", "Quale look vuoi?"], "¿Dónde te maquillamos?": ["Where should we do your makeup?", "Onde fazemos sua maquiagem?", "Dove ti trucchiamo?"],
      "¿Quién te maquilla?": ["Who does your makeup?", "Quem faz sua maquiagem?", "Chi ti trucca?"], "Nota para tu maquilladora": ["Note for your makeup artist", "Nota para sua maquiadora", "Nota per la tua truccatrice"],
      "Ej: piel grasa, alergias, color del vestido": ["E.g. oily skin, allergies, dress color", "Ex: pele oleosa, alergias, cor do vestido", "Es: pelle grassa, allergie, colore dell'abito"],
      "En el estudio": ["At the studio", "No estúdio", "In studio"], "Escribe la dirección donde te maquillamos.": ["Enter the address where we'll do your makeup.", "Escreva o endereço onde faremos sua maquiagem.", "Scrivi l'indirizzo dove ti trucchiamo."],
      "Ya está en la agenda del estudio. Envíanos el aviso por WhatsApp y te confirmamos.": ["It's in the studio's schedule. Send us the notice on WhatsApp and we'll confirm.", "Já está na agenda do estúdio. Envie o aviso pelo WhatsApp e confirmamos.", "È nell'agenda dello studio. Inviaci l'avviso su WhatsApp e ti confermiamo."],
      "Sin recargo": ["No surcharge", "Sem taxa", "Senza supplemento"], "Recargo": ["Surcharge", "Taxa", "Supplemento"],
      "¿Tienes otra duda?": ["Any other question?", "Tem outra dúvida?", "Hai un'altra domanda?"],
    }, [
      [/^O ven al estudio: (.+)\.$/, ["Or come to the studio: $1.", "Ou venha ao estúdio: $1.", "Oppure vieni in studio: $1."]],
      [/^Próxima cita libre:$/, ["Next free appointment:", "Próximo horário livre:", "Prossimo appuntamento libero:"]],
      [/^Ver foto: (.+)$/, ["View photo: $1", "Ver foto: $1", "Vedi foto: $1"]],
      [/^Días que trabaja: (.+)$/, (m) => ["Working days: ", "Dias de trabalho: ", "Giorni di lavoro: "][EU.idiomaCol] + m[1]],
    ]);
  }
});
