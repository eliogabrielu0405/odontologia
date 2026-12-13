/* Plantilla Maquillaje: el camerino de una maquilladora. Espejo con bombillos y la foto de portada, los
   looks con su banda de satén (novia, quinceañera, graduación, noche…), lo que completa el look, a domicilio
   con recargo por zona, la hora del evento, el abono para apartar, sus trabajos, quién maquilla, el
   estudio, opiniones y preguntas. La reserva se aparta en la agenda y llega por WhatsApp. Aquí están los
   datos de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/maquillaje/img/";
  const foto = (carpeta, n) => IMG + carpeta + "/" + n + "-g.webp";
  const ICONOS = [
    { id: "brocha", nombre: "Brocha (maquillaje)" }, { id: "labial", nombre: "Labial" }, { id: "pestanas", nombre: "Pestañas" },
    { id: "cejas", nombre: "Cejas" }, { id: "ondas", nombre: "Ondas (peinado)" }, { id: "corona", nombre: "Corona (quince y miss)" },
    { id: "anillo", nombre: "Anillo (novias)" }, { id: "birrete", nombre: "Birrete (graduación)" }, { id: "camara", nombre: "Cámara (sesión de fotos)" },
    { id: "brillo", nombre: "Brillo (fantasía)" }, { id: "copa", nombre: "Copa (fiesta)" }, { id: "cara", nombre: "Cara (piel)" },
  ];
  const DIAS = [{ id: "1", nombre: "Lun" }, { id: "2", nombre: "Mar" }, { id: "3", nombre: "Mié" }, { id: "4", nombre: "Jue" }, { id: "5", nombre: "Vie" }, { id: "6", nombre: "Sáb" }, { id: "0", nombre: "Dom" }];
  const HORAS = [{ id: "", nombre: "Sin descanso" }].concat(Array.from({ length: 35 }, (_, i) => {
    const m = 5 * 60 + i * 30, hh = Math.floor(m / 60), mm = m % 60;
    const id = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    return { id, nombre: (hh % 12 || 12) + (mm ? ":" + mm : "") + (hh >= 12 ? " pm" : " am") };
  }));
  const serv = (id, cat, nombre, icono, precio, duracion, extra) => Object.assign({
    id, cat, nombre, icono, precio, duracion, desde: false, desc: "", destacado: false, foto: "",
  }, extra || {});

  const P = {
    id: "maquillaje",
    nombre: "Maquillaje",
    rubro: "Maquilladora",
    descripcion: "El camerino de tu estudio en el teléfono: tus looks con foto y precio, a domicilio con recargo por zona, la hora del evento de tu cliente, el abono para apartar y la agenda con tus horas libres. La reserva te llega por WhatsApp.",
    ideal: "Maquilladoras profesionales y estudios de maquillaje",
    puntos: ["Looks con foto, precio y duración: novia, quince, graduación, noche…", "En tu estudio o a domicilio, con recargo por zona", "La hora del evento: te recomienda a qué hora empezar", "Abono para apartar la fecha, si tú lo pides"],
    mascotas: ["labial", "espejo", "estrella"], // las que salen primero en el panel
    mascota: "",
    sinPromos: true,
    sinTipos: true,
    agenda: true, // la página aparta las horas y el dueño las ve en «Agenda»
    tipoNegocio: "BeautySalon", // para Google (schema.org)
    textosPanel: {
      pedidos: "Estadísticas", pedidosIntro: "Cuántas reservas te mandan desde tu página y los looks más pedidos.",
      whatsapp: "WhatsApp que recibe las reservas", cerrado: "Hoy no atendemos", pasoCatalogo: "Pon tus looks y precios",
      avisoCerrado: "Puedes reservar tu cita y te respondemos apenas abramos.",
      boton: "Reserva tu cita por WhatsApp", escanea: "Escanea y reserva tu cita", compartir: "Reserva tu cita aquí:", frase: "Elige tu look, dinos la hora de tu evento y aparta tu cita en línea.",
    },
    nombreDemo: "Daniela Rojas Makeup",
    vistaPrevia: "/t/maquillaje/vista.webp",
    varFuente: "--f-titulos",
    botones: ".boton:not(.wa-ico), .tomar:not(.ico)", // los botones de texto que cambian con «Forma de los botones»
    vitrina: false, // sin «Fotos de portada»: ya tiene su propio banner de fotos
    galeria: ["social", "noche", "novia", "quince", "graduacion", "editorial", "miss", "fantasia"].map((n) => ({ src: foto("looks", n), nombre: "look " + n }))
      .concat(["camerino", "quince", "estudio"].map((n) => ({ src: foto("portada", n), nombre: "portada " + n })))
      .concat(["brillos", "ahumado", "pecas", "quince-rojo", "quince-torta", "gala", "natural", "camerino-bn"].map((n) => ({ src: foto("trabajos", n), nombre: n })))
      .concat(["tocador", "brochas", "paleta", "mesa", "bombillos", "trabajando"].map((n) => ({ src: foto("estudio", n), nombre: "estudio " + n })))
      .concat(["daniela", "mariela"].map((n) => ({ src: foto("equipo", n), nombre: n }))),
    temas: [
      { id: "camerino", nombre: "Camerino", muestra: ["#2A1424", "#C9A25C", "#E8B4B8"], modo: "dark" },
      { id: "champana", nombre: "Champaña", muestra: ["#FBF2EE", "#8E5A2B", "#B0496B"], modo: "light",
        vars: { "--pared": "#FBF2EE", "--pared-2": "#FFFFFF", "--pared-3": "#F3E4DF", "--linea": "#E6D0CA", "--marfil": "#2A1424", "--marfil-2": "#6A4A5C",
          "--oro": "#8E5A2B", "--oro-hondo": "#74471F", "--sobre-oro": "#FFFFFF", "--rosa": "#B0496B", "--sobre-rosa": "#FFFFFF", "--mesa": "#F2D8D4", "--sobre-mesa": "#2A1424", "--sobre-mesa-2": "#664456",
          "--marco": "#3A1A30", "--cabecera": "#FBF2EE", "--brillo-oro": "#C9A25C", "--campo": "#FFFFFF", "--pase": "#3A1A30", "--sobre-pase": "#F8EDE4", "--sobre-pase-2": "#DCC7D1" } },
      { id: "noche", nombre: "Noche dorada", muestra: ["#100D0F", "#D9B36A", "#C2185B"], modo: "dark",
        vars: { "--pared": "#100D0F", "--pared-2": "#1C171A", "--pared-3": "#2A2327", "--linea": "#3A3036", "--marfil": "#F6EEE6", "--marfil-2": "#CDBFC6",
          "--oro": "#D9B36A", "--oro-hondo": "#E8C887", "--sobre-oro": "#1A1416", "--rosa": "#E68AA8", "--sobre-rosa": "#1A1416", "--mesa": "#2A2327", "--sobre-mesa": "#F6EEE6", "--sobre-mesa-2": "#CDBFC6",
          "--marco": "#070607", "--cabecera": "#100D0F", "--campo": "#0B090A", "--pase": "#F6EEE6", "--sobre-pase": "#1A1416", "--sobre-pase-2": "#5E4F56" } },
      { id: "nupcial", nombre: "Nupcial", muestra: ["#FFFFFF", "#9A5B63", "#C9A25C"], modo: "light",
        vars: { "--pared": "#FFFFFF", "--pared-2": "#FBF7F5", "--pared-3": "#F4ECE9", "--linea": "#E9DEDA", "--marfil": "#2B1D22", "--marfil-2": "#6B585E",
          "--oro": "#9A5B63", "--oro-hondo": "#7E4850", "--sobre-oro": "#FFFFFF", "--rosa": "#8E6A2E", "--sobre-rosa": "#FFFFFF", "--mesa": "#F6EEEC", "--sobre-mesa": "#2B1D22", "--sobre-mesa-2": "#6B585E",
          "--marco": "#E9DEDA", "--cabecera": "#FFFFFF", "--brillo-oro": "#D4B47A", "--campo": "#FFFFFF", "--pase": "#2B1D22", "--sobre-pase": "#FFFFFF", "--sobre-pase-2": "#D9CDD1" } },
      { id: "rosa", nombre: "Rosa empolvado", muestra: ["#FBF0F1",  "#111111",  "#C77B8B"], modo: "light",
        vars: { "--pared": "#FBF0F1", "--pared-2": "#FFFFFF", "--pared-3": "#F4E1E4", "--linea": "#EBD3D8", "--marfil": "#1E1418", "--marfil-2": "#66525A", "--oro": "#1E1418", "--oro-hondo": "#000000", "--sobre-oro": "#FFFFFF", "--rosa": "#A4505F", "--sobre-rosa": "#FFFFFF", "--mesa": "#F4E1E4", "--sobre-mesa": "#1E1418", "--sobre-mesa-2": "#66525A", "--marco": "#1E1418", "--cabecera": "#FBF0F1", "--brillo-oro": "#E3B5BF", "--campo": "#FFFFFF", "--pase": "#1E1418", "--sobre-pase": "#FBF0F1", "--sobre-pase-2": "#D9C5CB" } },
      { id: "glam", nombre: "Glam rojo", muestra: ["#0E0B0C",  "#E0313F",  "#D9B36A"], modo: "dark",
        vars: { "--pared": "#0E0B0C", "--pared-2": "#1A1516", "--pared-3": "#281F21", "--linea": "#3A2E31", "--marfil": "#F7EEEF", "--marfil-2": "#CFBFC2", "--oro": "#C9283A", "--oro-hondo": "#F25563", "--sobre-oro": "#FFFFFF", "--rosa": "#D9B36A", "--sobre-rosa": "#1A1416", "--mesa": "#281F21", "--sobre-mesa": "#F7EEEF", "--sobre-mesa-2": "#CFBFC2", "--marco": "#050404", "--cabecera": "#0E0B0C", "--campo": "#0A0809", "--pase": "#F7EEEF", "--sobre-pase": "#1A1416", "--sobre-pase-2": "#5E4F52" } },
      { id: "durazno", nombre: "Durazno", muestra: ["#FFF4EE",  "#7A4A2E",  "#F2A27E"], modo: "light",
        vars: { "--pared": "#FFF4EE", "--pared-2": "#FFFFFF", "--pared-3": "#F9E4D9", "--linea": "#EFD3C4", "--marfil": "#2E1C14", "--marfil-2": "#6E5244", "--oro": "#7A4A2E", "--oro-hondo": "#5E3722", "--sobre-oro": "#FFFFFF", "--rosa": "#B04F2E", "--sobre-rosa": "#FFFFFF", "--mesa": "#F9E4D9", "--sobre-mesa": "#2E1C14", "--sobre-mesa-2": "#6E5244", "--marco": "#3A2418", "--cabecera": "#FFF4EE", "--brillo-oro": "#F2A27E", "--campo": "#FFFFFF", "--pase": "#3A2418", "--sobre-pase": "#FFF4EE", "--sobre-pase-2": "#E2CBBE" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) { v["--oro"] = c.principal; v["--sobre-oro"] = col.sobre(c.principal); v["--oro-hondo"] = col.mezclar(c.principal, "#ffffff", 0.16); }
      if (c.acento) { v["--rosa"] = c.acento; v["--sobre-rosa"] = col.sobre(c.acento); }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--pared"] = c.fondo; v["--cabecera"] = c.fondo;
        v["--pared-2"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--pared-3"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.12 : 0.05);
        v["--linea"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.18 : 0.11);
        v["--marfil"] = oscuro ? "#F8EDE4" : "#2A1424";
        v["--marfil-2"] = oscuro ? "#DCC7D1" : "#664456";
        v["--mesa"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.1 : 0.06);
        v["--sobre-mesa"] = v["--marfil"]; v["--sobre-mesa-2"] = v["--marfil-2"];
        v["--marco"] = col.mezclar(c.fondo, "#000000", oscuro ? 0.4 : 0.8);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.3) : "#ffffff";
        v["--pase"] = oscuro ? "#F8EDE4" : "#2A1424";
        v["--sobre-pase"] = oscuro ? "#2A1424" : "#F8EDE4";
        v["--sobre-pase-2"] = oscuro ? "#664456" : "#DCC7D1";
      }
      return v;
    },
    secciones: [
      {
        id: "servicios", titulo: "Looks y servicios", intro: "Tus looks con foto, precio y duración. Tus clientes los eligen al reservar.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", prefijoId: "cat", maximo: 10,
            ayuda: "Agrupan tus servicios (Looks, Para completar, Clases…).",
            nuevo: { nombre: "Nueva categoría" },
            campos: [{ tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true }] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Looks y servicios", item: "servicio", titulo: "nombre", precio: "precio", foto: "foto", prefijoId: "s",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Look nuevo", icono: "brocha", precio: 25, duracion: 60, desde: false, desc: "", destacado: false, foto: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "foto", clave: "foto", etiqueta: "Foto del look", max: 1000, galeria: true,
                ayuda: "Con foto sale como look, con su banda de satén. Sin foto, sale en la lista (para extras como pestañas o peinado). Mejor vertical." },
              { tipo: "selector", clave: "icono", etiqueta: "Ícono (si no tiene foto)", opciones: ICONOS },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "interruptor", clave: "desde", etiqueta: "Es precio «desde»", ayuda: "Para servicios que cambian según lo que pida tu cliente. Sale «Desde $…»." },
              { tipo: "numero", clave: "duracion", etiqueta: "Cuánto dura", min: 5, max: 360, sufijo: "min", ayuda: "Al reservar se suman las duraciones y solo se ofrecen las horas en que cabe todo." },
              { tipo: "area", clave: "desc", etiqueta: "Qué incluye", max: 200 },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacarlo", ayuda: "Sale con la marca «El más pedido»." },
            ] },
        ],
      },
      {
        id: "fotos", titulo: "Fotos y equipo", intro: "El espejo de la portada, tus trabajos, tu estudio y quién maquilla.",
        campos: [
          { tipo: "fotos", ruta: "portada.fotos", etiqueta: "Fotos del espejo", maximo: 6, max: 1600,
            ayuda: "Salen dentro del espejo con bombillos, arriba de tu página. Si subes varias, van cambiando solas. Mejor verticales." },
          { tipo: "fotos", ruta: "trabajos.fotos", etiqueta: "Fotos de tus trabajos", maximo: 24, max: 1400,
            ayuda: "Tus mejores maquillajes. Mejor verticales. Tus clientes las tocan para verlas en grande." },
          { tipo: "texto", ruta: "trabajos.titulo", etiqueta: "Título de tus trabajos", max: 40, placeholder: "Mis trabajos" },
          { tipo: "fotos", ruta: "local.fotos", etiqueta: "Fotos del estudio", maximo: 12, max: 1600, ayuda: "Tu tocador, tus brochas, tu silla…" },
          { tipo: "pares", ruta: "portada.datos", etiqueta: "Datos que dan confianza", max: 3, boton: "Agregar dato", placeholderA: "Ej: +1.200", placeholderB: "Ej: novias y quinceañeras",
            ayuda: "Salen junto al espejo." },
          { tipo: "lista", ruta: "equipo.personas", etiqueta: "Quién maquilla", item: "persona", titulo: "nombre", foto: "foto", sub: "cargo", prefijoId: "p", maximo: 8,
            ayuda: "Si son varias, tu cliente elige con quién quiere su cita.",
            nuevo: { nombre: "Nombre", cargo: "Maquilladora", instagram: "", desc: "", foto: "", dias: ["1", "2", "3", "4", "5", "6"] },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 800, cubre: true, galeria: true, ayuda: "Una foto de frente, mejor cuadrada." },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, placeholder: "Ej: Daniela" },
              { tipo: "texto", clave: "cargo", etiqueta: "Especialidad", max: 50, placeholder: "Ej: Novias y quinceañeras" },
              { tipo: "multi", clave: "dias", etiqueta: "Días que trabaja", opciones: DIAS, minimo: 1, ayuda: "Si tu cliente la elige, solo ve esos días." },
              { tipo: "texto", clave: "instagram", etiqueta: "Instagram (opcional)", max: 60, usuario: true, placeholder: "Ej: @danielamakeup" },
              { tipo: "area", clave: "desc", etiqueta: "Sobre ella o él", max: 220 },
            ] },
        ],
      },
      {
        id: "domicilio", titulo: "A domicilio", intro: "Si vas a la casa, al salón de fiesta o al hotel de tu cliente.",
        campos: [
          { tipo: "interruptor", ruta: "domicilio.activo", etiqueta: "Maquillo a domicilio", ayuda: "Tu cliente elige si va a tu estudio o si vas tú, y escribe la dirección." },
          { tipo: "interruptor", ruta: "domicilio.estudio", etiqueta: "También atiendo en mi estudio", si: { ruta: "domicilio.activo" }, ayuda: "Apágalo si solo trabajas a domicilio." },
          { tipo: "lista", ruta: "domicilio.zonas", etiqueta: "Zonas y recargo", item: "zona", titulo: "nombre", precio: "recargo", prefijoId: "z", maximo: 12, si: { ruta: "domicilio.activo" },
            ayuda: "Tu cliente elige su zona y se suma su recargo. Si no pones zonas, se usa el recargo fijo de abajo.",
            nuevo: { nombre: "Zona nueva", recargo: 10 },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Zona", max: 40, requerido: true, placeholder: "Ej: Este de la ciudad" },
              { tipo: "dinero", clave: "recargo", etiqueta: "Recargo" },
            ] },
          { tipo: "dinero", ruta: "domicilio.recargo", etiqueta: "Recargo fijo (si no pones zonas)", si: { ruta: "domicilio.activo" } },
          { tipo: "numero", ruta: "domicilio.traslado", etiqueta: "Tiempo de traslado", min: 0, max: 240, sufijo: "min", si: { ruta: "domicilio.activo" },
            ayuda: "Se aparta en tu agenda después de cada cita a domicilio, para que te dé tiempo de llegar a la siguiente." },
          { tipo: "area", ruta: "domicilio.nota", etiqueta: "Nota para tu cliente", max: 220, filas: 2, si: { ruta: "domicilio.activo" }, placeholder: "Ej: Llevamos luz, silla y productos. Solo necesitamos una mesa y un enchufe." },
        ],
      },
      {
        id: "reservas", titulo: "Reservas y abono", intro: "Cómo te reservan desde tu página y el abono para apartar.",
        campos: [
          { tipo: "nota", texto: "Las horas salen de tu horario de atención (Mi negocio → Horario) y de los días de cada persona. La reserva te llega por WhatsApp y tú la confirmas." },
          { tipo: "interruptor", ruta: "citas.activa", etiqueta: "Recibir reservas", ayuda: "Si lo apagas, el botón «Reservar» abre un chat de WhatsApp normal." },
          { tipo: "interruptor", ruta: "citas.evento", etiqueta: "Preguntar la hora del evento", si: { ruta: "citas.activa" },
            ayuda: "Tu cliente pone a qué hora es su evento y la página le recomienda a qué hora empezar para que llegue a tiempo." },
          { tipo: "selector", ruta: "citas.intervalo", etiqueta: "Cada cuánto hay una hora disponible", si: { ruta: "citas.activa" },
            opciones: [15, 20, 30, 45, 60].map((n) => ({ id: n, nombre: "Cada " + n + " minutos" })) },
          { tipo: "selector", ruta: "citas.anticipacion", etiqueta: "Con cuánta anticipación", si: { ruta: "citas.activa" },
            opciones: [{ id: 0, nombre: "Desde ya" }, { id: 2, nombre: "2 horas antes" }, { id: 4, nombre: "4 horas antes" }, { id: 12, nombre: "12 horas antes" }, { id: 24, nombre: "Desde mañana" }, { id: 48, nombre: "Con 2 días" }] },
          { tipo: "numero", ruta: "citas.dias", etiqueta: "Hasta cuántos días adelante", min: 7, max: 120, sufijo: "días", si: { ruta: "citas.activa" }, ayuda: "Las novias apartan con meses: hasta 120 días." },
          { tipo: "selector", ruta: "citas.descansoDesde", etiqueta: "Descanso: desde", opciones: HORAS, si: { ruta: "citas.activa" }, ayuda: "En ese rato no se ofrecen horas." },
          { tipo: "selector", ruta: "citas.descansoHasta", etiqueta: "Descanso: hasta", opciones: HORAS, si: { ruta: "citas.activa" } },
          { tipo: "area", ruta: "citas.nota", etiqueta: "Nota para tu cliente", max: 200, filas: 2, si: { ruta: "citas.activa" }, placeholder: "Ej: Llega con la cara limpia y sin crema." },
          { tipo: "grupo", etiqueta: "Abono para apartar", si: { ruta: "citas.activa" },
            campos: [
              { tipo: "interruptor", ruta: "abono.activo", etiqueta: "Pedir abono para apartar la cita", ayuda: "Al reservar, tu cliente ve cuánto abonar y tus datos de pago. Te envía la captura por WhatsApp." },
              { tipo: "selector", ruta: "abono.tipo", etiqueta: "El abono es", si: { ruta: "abono.activo" }, opciones: [{ id: "porcentaje", nombre: "Un porcentaje" }, { id: "monto", nombre: "Un monto fijo" }] },
              { tipo: "numero", ruta: "abono.porcentaje", etiqueta: "Porcentaje del total", min: 5, max: 100, sufijo: "%", si: { ruta: "abono.tipo", igual: "porcentaje" } },
              { tipo: "dinero", ruta: "abono.monto", etiqueta: "Monto del abono", si: { ruta: "abono.tipo", igual: "monto" } },
              { tipo: "area", ruta: "abono.nota", etiqueta: "Condiciones del abono", max: 220, filas: 2, si: { ruta: "abono.activo" }, placeholder: "Ej: Si cancelas con 48 horas de anticipación, te lo devolvemos." },
            ] },
        ],
      },
      {
        id: "confianza", titulo: "Opiniones y preguntas", intro: "Lo que dicen tus clientas y las dudas de siempre.",
        campos: [
          { tipo: "lista", ruta: "opiniones", etiqueta: "Opiniones de clientes", item: "opinión", titulo: "nombre", prefijoId: "op", maximo: 12,
            nuevo: { nombre: "Nombre de la clienta", desc: "", estrellas: 5, tratamiento: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true },
              { tipo: "area", clave: "desc", etiqueta: "Lo que dijo", max: 280 },
              { tipo: "numero", clave: "estrellas", etiqueta: "Estrellas", min: 1, max: 5 },
              { tipo: "texto", clave: "tratamiento", etiqueta: "Look (opcional)", max: 40, placeholder: "Ej: Novia" },
            ] },
          { tipo: "lista", ruta: "preguntas", etiqueta: "Preguntas frecuentes", item: "pregunta", titulo: "nombre", prefijoId: "pr", maximo: 15,
            nuevo: { nombre: "¿Pregunta?", desc: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Pregunta", max: 100, requerido: true },
              { tipo: "area", clave: "desc", etiqueta: "Respuesta", max: 400 },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "mesa", nombre: "Elige tu look", sel: "main > .mesa", fija: true },
      { id: "domicilio", nombre: "Vamos a donde estés" },
      { id: "trabajos", nombre: "Mis trabajos" },
      { id: "equipo", nombre: "Quién te maquilla" },
      { id: "estudio", nombre: "El estudio" },
      { id: "opiniones", nombre: "Lo que dicen" },
      { id: "preguntas", nombre: "Preguntas frecuentes" },
      { id: "llamado", nombre: "¿Tienes un evento?", sel: "main > .llamado" },
      { id: "contacto", nombre: "Visítanos" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.etiqueta", etiqueta: "Frase pequeña junto a tu nombre", max: 40, placeholder: "Ej: Maquillaje profesional", ayuda: "Sale en la barra de arriba, debajo del nombre." },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso junto al espejo", max: 50, placeholder: "Ej: Novias 2027: aparta tu fecha", ayuda: "Una frase corta. Déjala vacía para quitarla." },
      { tipo: "interruptor", ruta: "portada.cambiar", etiqueta: "Las fotos del espejo cambian solas" },
      { tipo: "interruptor", ruta: "portada.bombillos", etiqueta: "Bombillos encendidos alrededor del espejo" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Tu mejor versión, para tu gran día",
      descripcion: "Maquillaje para novias, quinceañeras, graduaciones y fiestas. En mi estudio o a domicilio. Elige tu look, dime a qué hora es tu evento y aparta tu cita en línea.",
      direccion: "C.C. Las Acacias, piso 2, local 24",
      horario: { 0: ["07:00", "14:00"], 1: ["09:00", "19:00"], 2: ["09:00", "19:00"], 3: ["09:00", "19:00"], 4: ["09:00", "19:00"], 5: ["09:00", "19:00"], 6: ["06:00", "19:00"] },
    },
    pedidos: { tipos: ["llevar"] },
    pagos: [
      { id: "pagomovil", nombre: "Pago Móvil", datos: [["Banco", ""], ["Teléfono", ""], ["Cédula", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: true },
      { id: "zelle", nombre: "Zelle", datos: [["Correo", ""], ["Titular", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: false },
      { id: "efectivo", nombre: "Efectivo", datos: [], nota: "Dólares o bolívares, el día de tu cita.", delivery: true, local: true, bs: false },
      { id: "punto", nombre: "Punto de venta", datos: [], nota: "Tarjeta de débito o crédito en el estudio.", delivery: true, local: true, bs: true },
    ],
    animaciones: { portada: "ninguna", productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: {
      etiqueta: "Maquillaje profesional", nota: "Novias 2027: aparta tu fecha", cambiar: true, bombillos: true,
      fotos: ["camerino", "quince", "estudio"].map((n) => foto("portada", n)),
      datos: [["+1.200", "novias y quinceañeras"], ["10 años", "maquillando"], ["+40", "looks para elegir"]],
    },
    trabajos: { titulo: "Mis trabajos", fotos: ["quince-torta", "brillos", "gala", "ahumado", "quince-rojo", "natural", "pecas", "camerino-bn"].map((n) => foto("trabajos", n)) },
    local: { fotos: ["tocador", "bombillos", "brochas", "trabajando", "paleta", "mesa"].map((n) => foto("estudio", n)) },
    equipo: {
      personas: [
        { id: "p-1", nombre: "Daniela", cargo: "Novias, quinceañeras y misses", instagram: "", foto: foto("equipo", "daniela"), dias: ["1", "2", "3", "4", "5", "6"],
          desc: "Diez años maquillando novias, quinceañeras y candidatas a reina. Piel que dura toda la noche." },
        { id: "p-2", nombre: "Mariela", cargo: "Maquillaje social y peinados", instagram: "", foto: foto("equipo", "mariela"), dias: ["2", "3", "4", "5", "6", "0"],
          desc: "Ondas, recogidos y glam de noche. Tu look completo, de la piel al peinado." },
      ],
    },
    domicilio: {
      activo: true, estudio: true, recargo: 10, traslado: 30,
      zonas: [
        { id: "z-1", nombre: "Cerca del estudio (hasta 5 km)", recargo: 5 },
        { id: "z-2", nombre: "Resto de la ciudad", recargo: 10 },
        { id: "z-3", nombre: "Afueras, hoteles y quintas", recargo: 20 },
      ],
      nota: "Llevamos luz, silla y productos. Solo necesitamos una mesa y un enchufe cerca de una ventana.",
    },
    citas: { activa: true, intervalo: 30, anticipacion: 12, dias: 60, descansoDesde: "", descansoHasta: "", evento: true,
      nota: "Llega con la cara limpia y sin crema. Si tu evento cambia de hora, avísanos." },
    abono: { activo: true, tipo: "porcentaje", porcentaje: 30, monto: 15,
      nota: "Con el abono apartamos tu fecha. Si cancelas con 48 horas de anticipación, te lo devolvemos o lo pasamos a otro día." },
    catalogo: {
      categorias: [
        { id: "looks", nombre: "Looks" },
        { id: "completar", nombre: "Para completar" },
        { id: "clases", nombre: "Clases" },
      ],
      productos: [
        serv("s1", "looks", "Novia", "anillo", 90, 120, { desde: true, foto: foto("looks", "novia"), desc: "Piel de larga duración, pestañas y retoque para la fiesta." }),
        serv("s2", "looks", "Quinceañera", "corona", 45, 90, { destacado: true, foto: foto("looks", "quince"), desc: "Luminoso y juvenil, a juego con tu vestido. Pestañas incluidas." }),
        serv("s3", "looks", "Glam de noche", "copa", 35, 75, { destacado: true, foto: foto("looks", "noche"), desc: "Ojos ahumados, piel de porcelana y pestañas." }),
        serv("s4", "looks", "Graduación", "birrete", 30, 60, { foto: foto("looks", "graduacion"), desc: "Natural y luminoso, para la toga y las fotos." }),
        serv("s5", "looks", "Social", "brocha", 25, 60, { foto: foto("looks", "social"), desc: "Cumpleaños, bautizos y reuniones. Piel fresca y ojos definidos." }),
        serv("s6", "looks", "Miss y pasarela", "corona", 50, 90, { desde: true, foto: foto("looks", "miss"), desc: "Certámenes, desfiles y galas: cobertura total y brillo de escenario." }),
        serv("s7", "looks", "Sesión de fotos", "camara", 40, 90, { foto: foto("looks", "editorial"), desc: "Maquillaje editorial pensado para la cámara y las luces." }),
        serv("s8", "looks", "Fantasía y carnaval", "brillo", 35, 90, { desde: true, foto: foto("looks", "fantasia"), desc: "Color, brillos y pedrería para carnaval o fiestas temáticas." }),
        serv("s9", "completar", "Pestañas postizas", "pestanas", 5, 10, { desc: "Por tira o pelo a pelo." }),
        serv("s10", "completar", "Peinado", "ondas", 20, 45, { desde: true, desc: "Ondas, recogido o semirrecogido." }),
        serv("s11", "completar", "Perfilado de cejas", "cejas", 5, 15, { desc: "Con pinza y acabado con gel." }),
        serv("s12", "clases", "Clase de automaquillaje", "brocha", 35, 120, { desc: "Aprende a maquillarte con tus propios productos. Una persona." }),
      ],
    },
    opiniones: [
      { id: "op-1", nombre: "Andrea P.", desc: "Me maquilló para mi boda y aguantó la iglesia, la fiesta y el llanto. Las fotos quedaron bellísimas.", estrellas: 5, tratamiento: "Novia" },
      { id: "op-2", nombre: "Valentina G.", desc: "Mis quince fueron un sueño. Llegó a mi casa puntual y el maquillaje combinaba perfecto con el vestido.", estrellas: 5, tratamiento: "Quinceañera" },
      { id: "op-3", nombre: "Carolina M.", desc: "Le pedí un ahumado para una gala y salí sintiéndome otra. Ya aparté para la próxima.", estrellas: 5, tratamiento: "Glam de noche" },
    ],
    preguntas: [
      { id: "pr-1", nombre: "¿Con cuánto tiempo debo apartar?", desc: "Las novias y quinceañeras, apenas tengan la fecha: los sábados se llenan rápido. Para un maquillaje social, con unos días basta." },
      { id: "pr-2", nombre: "¿Cómo funciona a domicilio?", desc: "Eliges tu zona al reservar y se suma el recargo. Llevamos todo; solo necesitamos una mesa y un enchufe." },
      { id: "pr-3", nombre: "¿El abono se devuelve?", desc: "Si cancelas con 48 horas de anticipación, te lo devolvemos o lo pasamos a otra fecha." },
      { id: "pr-4", nombre: "¿Cuánto dura el maquillaje?", desc: "Usamos productos de larga duración y sellador: aguanta toda la noche, incluso con calor." },
      { id: "pr-5", nombre: "¿Cómo puedo pagar?", desc: "Pago Móvil, Zelle, efectivo y punto de venta." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).maquillaje = P;
})();
