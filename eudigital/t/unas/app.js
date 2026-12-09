/* Plantilla Uñas: la pared de esmaltes. Arriba, el nombre, si está abierto y la próxima hora libre, y la
   foto del trabajo pegada con cinta (cambia sola), con su calcomanía y los datos que dan confianza.
   Debajo, las repisas: cada servicio es un frasco del color de su esmalte con su etiqueta impresa
   (nombre y precio), y se toca para elegirlo. Después, la galería de diseños («Quiero este») y la foto
   de inspiración, quién atiende, el salón, opiniones y preguntas. La reserva, las horas libres, el
   abono y el aviso por WhatsApp los hace el motor compartido (core/belleza.js).
   Todo lo que escribe el dueño se pinta con textContent. */
EU.alListo(function (sitio) {
  "use strict";
  textosPropios();
  const TAPAS = ["negra", "blanca", "dorada", "plateada"];
  const tapaDe = (t) => (TAPAS.includes(t && t.tapa) ? t.tapa : "negra");
  // El color del esmalte lo escribe el dueño: solo se acepta un color #rrggbb (o #rgb)
  const tonoDe = (t) => { const x = String((t && t.tono) || "").trim(); return /^#([0-9a-f]{3}){1,2}$/i.test(x) ? x : "#E3B6A0"; };
  // El frasquito junto a cada servicio en la hoja de reserva
  function miniFrasco(t) {
    const s = document.createElement("span");
    s.className = "mini-frasco";
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("data-tapa", tapaDe(t));
    s.style.setProperty("--tono", tonoDe(t));
    return s;
  }
  const B = EU.belleza(sitio, {
    plantilla: "unas", emoji: "💅", icono: "esmalte", diseno: true, foto: true, muestra: miniFrasco,
    textos: {
      pasoServicios: "¿Qué te vas a hacer?", pasoDiseno: "Tu diseño", conQuien: "¿Quién te atiende?",
      notaLabel: "Nota para tu manicurista", notaEjemplo: "Ej: largo, forma (almendra, cuadrada), si traes uñas puestas",
      agenda: "Ya está en la agenda del salón. Envíanos el aviso por WhatsApp y te confirmamos.",
    },
  });
  const { c, h, reemplazar, icono, limpiar, tr, usd, $ } = B;
  const PORTADA = Object.assign({ etiqueta: "", nota: "", cambiar: true, fotos: [], datos: [] }, c.portada || {});
  const ORDEN_DIAS = ["1", "2", "3", "4", "5", "6", "0"];
  const enMovimiento = () => !B.sinMovimiento() && !EU.enPanel;

  /* ───────── Cabecera ───────── */
  const logo = (EU.miniatura || EU.url)(c.negocio.logo);
  reemplazar($("marca"),
    logo ? h("img", { class: "marca-logo", src: logo, alt: "", "data-eu-logo": "" }) : h("span", { class: "marca-ico", "aria-hidden": "true" }, icono("esmalte")),
    h("span", { class: "marca-txt" }, h("b", null, sitio.nombre), h("span", null, limpiar(PORTADA.etiqueta, 40) || tr("Uñas y manicura"))));

  /* ───────── La pared: nombre, si está abierto y la próxima hora libre ───────── */
  $("nombre").textContent = sitio.nombre;
  const eslogan = limpiar(c.negocio.eslogan, 90);
  $("eslogan").textContent = eslogan;
  $("eslogan").hidden = !eslogan;
  function pintarEstado() {
    const est = EU.estado();
    const prox = B.reservas ? B.proximaLibre() : null;
    reemplazar($("estado-fila"),
      h("span", { class: "estado-hoy" + (est.abierto ? "" : " cerrado") }, h("span", { class: "punto", "aria-hidden": "true" }), est.abierto ? tr("Abierto ahora") : est.texto),
      !B.reservas ? null : prox
        ? h("button", { class: "proxima", type: "button", onclick: () => B.abrirCita({ dia: prox.clave, hora: prox.m }) },
          icono("calendario"), h("span", null, tr("Próxima cita libre") + ":"), h("b", null, B.cuandoTexto(prox.fecha, prox.m)))
        : h("span", { class: "proxima" }, icono("calendario"), tr("Sin horas libres por ahora")));
  }
  pintarEstado();
  B.alAgenda(pintarEstado);

  /* ───────── La foto pegada: cambia sola, se desliza y se abre en grande ───────── */
  const FOTOS = (PORTADA.fotos || []).map((u) => EU.url(u)).filter(Boolean).slice(0, 4);
  let actual = 0, reloj = null;
  if (!FOTOS.length) $("foto-col").hidden = true;
  FOTOS.forEach((u, i) => $("fotos").appendChild(B.imagen(u, "(min-width:900px) 440px, 56vw",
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
  $("calco").textContent = nota;
  $("calco").hidden = !nota;
  // Los datos, cada uno con una puntita de uña del color de un servicio
  const TONOS = [...new Set(B.SERVS.map(tonoDe))];
  const datos = (PORTADA.datos || []).filter((p) => Array.isArray(p) && limpiar(p[0], 12) && limpiar(p[1], 40)).slice(0, 3);
  if (datos.length) {
    $("datos-pie").hidden = false;
    reemplazar($("datos"), datos.map((p, i) => {
      const li = h("li", null, h("b", null, limpiar(p[0], 12)), " ", limpiar(p[1], 40));
      if (TONOS.length) li.style.setProperty("--tono-d", TONOS[(i * 2) % TONOS.length]);
      return li;
    }));
  }

  /* ───────── Las repisas ───────── */
  const conServs = B.CATS.filter((k) => B.SERVS.some((t) => t.cat === k.id));
  const deLaCat = (k) => B.SERVS.filter((t) => t.cat === k.id);
  function frasco(t) {
    const idFicha = "ficha-" + t.id, d = B.dur(t), desc = limpiar(t.desc, 160);
    const item = h("div", { class: "item", role: "listitem", "data-eu-producto": "" },
      h("button", { class: "frasco", type: "button", "data-elegir": t.id, "data-tapa": tapaDe(t), "aria-pressed": String(B.elegidos.has(t.id)),
        "aria-describedby": d || desc ? idFicha : null, onclick: () => B.alternar(t.id) },
        h("span", { class: "tapa", "aria-hidden": "true" }),
        h("span", { class: "cuello", "aria-hidden": "true" }),
        h("span", { class: "cuerpo" },
          h("span", { class: "etiqueta-f" },
            h("span", { class: "f-nombre" }, limpiar(t.nombre, 60)),
            h("span", { class: "f-precio" }, t.desde ? h("small", null, tr("desde")) : null, usd(B.precio(t)))),
          h("span", { class: "insignia", "aria-hidden": "true" }, icono("mas", "no"), icono("check", "si"))),
        t.destacado ? h("span", { class: "colgante" }, tr("El más pedido")) : null),
      d || desc ? h("p", { class: "ficha", id: idFicha }, d ? h("b", null, B.durTexto(d)) : null, d && desc ? " · " : null, desc) : null);
    item.style.setProperty("--tono", tonoDe(t));
    return item;
  }
  // Cuántos frascos caben por repisa según el ancho: 2 en el teléfono, 4 junto a la foto en la computadora
  const hueco = () => (matchMedia("(min-width:900px)").matches ? 18 : 14);
  const cuantas = () => { const w = $("carta").clientWidth || innerWidth - 36; return Math.max(2, Math.min(6, Math.floor((w + hueco()) / (138 + hueco())))); };
  let columnas = 0;
  function pintarCarta() {
    if (!conServs.length) { columnas = -1; reemplazar($("carta"), h("p", { class: "carta-vacia" }, tr("Pronto publicaremos nuestros servicios."))); return; }
    const n = cuantas();
    columnas = n;
    const activo = document.activeElement, foco = activo && activo.dataset ? activo.dataset.elegir : null;
    // Una repisa por categoría; «cols» es cuántos frascos caben a lo ancho (en una repisa compartida, solo los suyos)
    const grupo = (k, cols) => {
      const idT = "repisa-" + k.id, items = deLaCat(k), filas = [];
      for (let i = 0; i < items.length; i += cols) filas.push(items.slice(i, i + cols));
      return h("div", { class: "grupo", style: "--span:" + cols },
        h("h3", { class: "grupo-t", id: idT }, limpiar(k.nombre, 40)),
        h("div", { class: "repisas", role: "list", "aria-labelledby": idT }, filas.map((f) => h("div", { class: "repisa", role: "none", style: "--n:" + cols }, f.map(frasco)))));
    };
    // Dos categorías cortas que caben juntas van lado a lado (en la computadora, Pies y Extras), así no quedan repisas medio vacías
    const bloques = [];
    for (let i = 0; i < conServs.length; i++) {
      const a = conServs[i], b = conServs[i + 1], na = deLaCat(a).length, nb = b ? deLaCat(b).length : 0;
      if (b && na < n && nb < n && na + nb <= n) { bloques.push(h("div", { class: "grupo-par", style: "--n:" + n }, grupo(a, na), grupo(b, nb))); i++; }
      else bloques.push(grupo(a, n));
    }
    reemplazar($("carta"), bloques);
    if (foco) { const b = [...$("carta").querySelectorAll("[data-elegir]")].find((x) => x.dataset.elegir === foco); if (b) b.focus({ preventScroll: true }); }
  }
  pintarCarta();
  if ("ResizeObserver" in window) new ResizeObserver(() => { if (columnas > 0 && cuantas() !== columnas) pintarCarta(); }).observe($("carta"));

  // El momento: los frascos de la primera repisa bajan y se asientan cuando se ven (siempre visibles)
  (function asentar() {
    const primera = $("carta").querySelector(".repisas");
    if (!primera || !enMovimiento() || !("IntersectionObserver" in window)) return;
    const items = [...primera.querySelectorAll(".item")];
    items.forEach((el, i) => { el.style.setProperty("--i", String(i)); el.style.setProperty("--giro", (i % 2 ? 3 : -4) + "deg"); });
    const bajar = () => {
      items.forEach((el) => { el.classList.remove("en-alto"); el.classList.add("asentando"); });
      setTimeout(() => items.forEach((el) => { el.classList.remove("asentando"); el.style.removeProperty("--i"); el.style.removeProperty("--giro"); }), 900 + items.length * 60);
    };
    const r = primera.getBoundingClientRect();
    if (r.top < innerHeight * 0.85 && r.bottom > 0) { bajar(); return; }
    items.forEach((el) => el.classList.add("en-alto"));
    const io = new IntersectionObserver((ents) => {
      if (!ents.some((en) => en.isIntersecting)) return;
      io.disconnect();
      if (items[0].isConnected) bajar();
    }, { rootMargin: "0px 0px -18% 0px", threshold: 0.2 });
    io.observe(primera);
  })();

  /* ───────── Diseños: «Quiero este» y la foto propia ───────── */
  const DIS = B.DISENOS;
  const tituloDis = limpiar(c.disenos && c.disenos.titulo, 40);
  if (tituloDis) $("t-dis").textContent = tituloDis;
  if (DIS.length) {
    $("disenos").hidden = false;
    const fotosDis = DIS.map((d) => EU.url(d.foto));
    reemplazar($("galeria-disenos"), DIS.map((d, i) => {
      const idN = "diseno-" + d.id, nombre = limpiar(d.nombre, 50), extra = Math.max(0, Number(d.precio) || 0);
      return h("article", { class: "diseno", "data-eu-producto": "" },
        h("div", { class: "d-foto" },
          B.imagen(d.foto, "(min-width:1040px) 270px, (min-width:700px) 31vw, 46vw"),
          h("button", { class: "ver", type: "button", "aria-label": tr("Ver foto") + ": " + nombre, onclick: () => B.abrirVisor(fotosDis, i) })),
        h("h3", { id: idN }, nombre),
        h("p", { class: "d-precio" }, extra ? "+" + usd(extra) : tr("Sin costo extra")),
        h("button", { class: "quiero", type: "button", "data-diseno": d.id, "aria-pressed": String(B.diseno === d.id), "aria-describedby": idN, onclick: () => B.elegirDiseno(d.id) },
          h("span", { class: "no" }, tr("Quiero este")), h("span", { class: "si" }, icono("check"), tr("Elegido"))));
    }), B.conFoto ? h("div", { class: "idea" },
      h("span", { class: "idea-ico", "aria-hidden": "true" }, icono("camara")),
      h("h3", null, tr("¿Tienes tu propia idea?")),
      h("p", null, tr("Sube tu foto al reservar y la vemos antes de tu cita.")),
      h("button", { class: "boton chico contorno", type: "button", "data-agendar": "", "data-ir": "diseno" }, tr("Subir mi foto"))) : null);
    // En el teléfono se ven 6 y el resto con «Ver los … diseños»
    if (DIS.length > 6) {
      const gal = $("galeria-disenos"), ver = $("ver-disenos");
      gal.classList.add("recortado");
      // El botón va dentro de la galería, justo después del sexto diseño (antes de «¿Tienes tu propia idea?»)
      gal.insertBefore(ver, gal.querySelector(".idea"));
      ver.hidden = false;
      ver.textContent = tr("Ver los " + DIS.length + " diseños");
      ver.addEventListener("click", () => {
        $("galeria-disenos").classList.remove("recortado");
        ver.hidden = true;
        const siguiente = $("galeria-disenos").querySelectorAll("article.diseno")[6];
        if (siguiente) siguiente.querySelector(".quiero").focus();
      });
    }
  } else $("nav-disenos").hidden = true;

  /* ───────── Quién atiende ───────── */
  function usuarioIg(x) {
    const u = limpiar(x, 80).replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
    return /^[A-Za-z0-9._]{1,30}$/.test(u) ? u : "";
  }
  if (B.EQUIPO.length) {
    $("equipo").hidden = false;
    const n = B.EQUIPO.length;
    $("lista-equipo").className = "equipo-lista" + (n === 1 ? " uno" : n === 3 || n >= 5 ? " tres" : "");
    reemplazar($("lista-equipo"), B.EQUIPO.map((p) => {
      const nombre = limpiar(p.nombre, 40), dias = B.diasDe(p), ig = usuarioIg(p.instagram);
      const trabaja = ORDEN_DIAS.filter((d) => dias.includes(d)).map((d) => tr(B.DIAS_CORTOS[Number(d)]));
      return h("article", { class: "persona" },
        EU.url(p.foto) ? B.imagen(p.foto, "(min-width:700px) 132px, 96px", { class: "persona-foto" }) : h("span", { class: "persona-ini", "aria-hidden": "true" }, B.iniciales(nombre)),
        h("div", { class: "persona-txt" },
          h("h3", null, nombre),
          limpiar(p.cargo, 60) ? h("p", { class: "cargo" }, limpiar(p.cargo, 60)) : null,
          limpiar(p.desc, 220) ? h("p", { class: "bio" }, limpiar(p.desc, 220)) : null,
          h("p", { class: "solo-lector" }, tr("Días que trabaja") + ": " + trabaja.join(", ")),
          h("ul", { class: "dias-p", "aria-hidden": "true" }, ORDEN_DIAS.map((d) => h("li", { class: dias.includes(d) ? "si" : null }, tr(B.DIAS_CORTOS[Number(d)])))),
          h("div", { class: "persona-acc" },
            h("button", { class: "boton chico", type: "button", "data-agendar": "", "data-persona": p.id }, tr("Reservar con") + " " + nombre.split(" ")[0]),
            ig ? h("a", { class: "ig", href: "https://www.instagram.com/" + ig + "/", target: "_blank", rel: "noopener" }, icono("insta"), "@" + ig) : null)));
    }));
  } else $("nav-equipo").hidden = true;

  /* ───────── El salón, opiniones y preguntas ───────── */
  const desc = limpiar(c.negocio.descripcion, 280);
  $("descripcion").textContent = desc;
  $("descripcion").hidden = !desc;
  const fotosSalon = ((c.local && c.local.fotos) || []).map((u) => EU.url(u)).filter(Boolean);
  $("galeria-salon").hidden = !B.galeria("", "galeria-salon", fotosSalon, 5, { sizes: "(min-width:760px) 50vw, 100vw" });
  $("salon").hidden = !fotosSalon.length && !desc;

  const ops = B.opiniones().slice(0, matchMedia("(min-width:900px)").matches ? 6 : 3);
  if (ops.length) {
    $("opiniones").hidden = false;
    reemplazar($("lista-opiniones"), ops.map((o) => h("figure", { class: "op" },
      B.estrellas(o.estrellas),
      h("blockquote", null, o.texto),
      h("figcaption", null, h("b", null, o.nombre), o.servicio ? h("span", null, o.servicio) : null))));
  }
  B.pintarPreguntas();
  if (EU.whatsapp()) $("preg-wa").href = EU.wa("Hola, tengo una pregunta sobre " + sitio.nombre + ".");
  else $("preg-otra").hidden = true;

  /* ───────── Llamado final (su repisa de frasquitos) e información ───────── */
  const frasquitos = B.SERVS.map((t) => ({ tono: tonoDe(t), tapa: tapaDe(t) }));
  const cuantos = Math.max(8, Math.min(20, Math.round(innerWidth / 56)));
  reemplazar($("mini-repisa"), frasquitos.length ? Array.from({ length: cuantos }, (_, i) => {
    const x = frasquitos[i % frasquitos.length], s = h("span", { class: "mini", "data-tapa": x.tapa });
    s.style.setProperty("--tono", x.tono);
    return s;
  }) : null);
  B.pintarInfo("El salón");

  /* ───────── Textos de esta plantilla en otros idiomas ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    EU.idiomaAgregar({
      "Equipo": ["Team", "Equipe", "Team"], "Contacto": ["Contact", "Contato", "Contatti"], "Secciones": ["Sections", "Seções", "Sezioni"],
      "Uñas y manicura": ["Nails and manicure", "Unhas e manicure", "Unghie e manicure"], "Fotos de la portada": ["Cover photos", "Fotos da capa", "Foto di copertina"],
      "Elige tus servicios": ["Choose your services", "Escolha seus serviços", "Scegli i tuoi servizi"],
      "Toca los frascos que quieras: se suman el precio y el tiempo.": ["Tap the bottles you want: the price and time add up.", "Toque nos frascos que quiser: o preço e o tempo se somam.", "Tocca le boccette che vuoi: prezzo e tempo si sommano."],
      "Pronto publicaremos nuestros servicios.": ["We'll publish our services soon.", "Em breve publicaremos nossos serviços.", "Presto pubblicheremo i nostri servizi."],
      "Elige tu diseño": ["Choose your design", "Escolha seu design", "Scegli il tuo design"],
      "Marca «Quiero este» y lo vemos en tu cita.": ["Tap «I want this» and we'll do it at your appointment.", "Toque em «Quero este» e fazemos no seu horário.", "Tocca «Voglio questo» e lo facciamo al tuo appuntamento."],
      "Quiero este": ["I want this", "Quero este", "Voglio questo"], "Elegido": ["Chosen", "Escolhido", "Scelto"], "Sin costo extra": ["No extra cost", "Sem custo extra", "Senza costi extra"],
      "¿Tienes tu propia idea?": ["Have your own idea?", "Tem sua própria ideia?", "Hai una tua idea?"],
      "Sube tu foto al reservar y la vemos antes de tu cita.": ["Upload your photo when you book and we'll see it before your appointment.", "Envie sua foto ao reservar e a vemos antes do seu horário.", "Carica la tua foto quando prenoti e la vediamo prima dell'appuntamento."],
      "Subir mi foto": ["Upload my photo", "Enviar minha foto", "Carica la mia foto"],
      "Quién te atiende": ["Who takes care of you", "Quem te atende", "Chi si prende cura di te"], "El salón": ["The salon", "O salão", "Il salone"], "Lo que dicen": ["What they say", "O que dizem", "Cosa dicono"],
      "¿Tienes otra duda?": ["Any other question?", "Tem outra dúvida?", "Hai un'altra domanda?"],
      "¿Te hacemos las uñas esta semana?": ["Shall we do your nails this week?", "Vamos fazer suas unhas esta semana?", "Ti facciamo le unghie questa settimana?"],
      "Elige tus servicios, marca tu diseño y aparta tu hora en línea.": ["Choose your services, pick your design and book your time online.", "Escolha seus serviços, marque seu design e reserve seu horário online.", "Scegli i servizi, segna il design e prenota online."],
      "Visítanos": ["Visit us", "Visite-nos", "Vieni a trovarci"], "Reserva tu cita": ["Book your appointment", "Reserve seu horário", "Prenota il tuo appuntamento"],
      "Tu diseño": ["Your design", "Seu design", "Il tuo design"], "¿Quién te atiende?": ["Who will take care of you?", "Quem vai te atender?", "Chi ti segue?"],
      "Nota para tu manicurista": ["Note for your nail artist", "Nota para sua manicure", "Nota per la tua onicotecnica"],
      "Ej: largo, forma (almendra, cuadrada), si traes uñas puestas": ["E.g. length, shape (almond, square), if you're wearing nails", "Ex: comprimento, formato (amendoado, quadrado), se você está com unhas postiças", "Es: lunghezza, forma (mandorla, quadrata), se hai unghie applicate"],
      "Ya está en la agenda del salón. Envíanos el aviso por WhatsApp y te confirmamos.": ["It's in the salon's schedule. Send us the notice on WhatsApp and we'll confirm.", "Já está na agenda do salão. Envie o aviso pelo WhatsApp e confirmamos.", "È nell'agenda del salone. Inviaci l'avviso su WhatsApp e ti confermiamo."],
    }, [
      [/^Próxima cita libre:$/, ["Next free appointment:", "Próximo horário livre:", "Prossimo appuntamento libero:"]],
      [/^Ver foto: (.+)$/, ["View photo: $1", "Ver foto: $1", "Vedi foto: $1"]],
      [/^Ver los (\d+) diseños$/, ["See all $1 designs", "Ver os $1 designs", "Vedi tutti i $1 design"]],
      [/^Días que trabaja: (.+)$/, (m) => ["Working days: ", "Dias de trabalho: ", "Giorni di lavoro: "][EU.idiomaCol] + m[1]],
    ]);
  }
});
