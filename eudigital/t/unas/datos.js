/* Plantilla Uñas: la pared de esmaltes de un salón de uñas. Cada servicio es un frasco de su color sobre
   una repisa de acrílico, con su etiqueta (nombre y precio); la clienta toca los que quiere. Después, la
   galería de diseños («Quiero este») o su propia foto de inspiración, quién la atiende, el salón,
   opiniones y preguntas. La reserva se aparta en la agenda y llega por WhatsApp. Aquí están los datos
   de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/unas/img/";
  const foto = (carpeta, n) => IMG + carpeta + "/" + n + "-g.webp";
  const TAPAS = [{ id: "negra", nombre: "Negra" }, { id: "blanca", nombre: "Blanca" }, { id: "dorada", nombre: "Dorada" }, { id: "plateada", nombre: "Plateada" }];
  const DIAS = [{ id: "1", nombre: "Lun" }, { id: "2", nombre: "Mar" }, { id: "3", nombre: "Mié" }, { id: "4", nombre: "Jue" }, { id: "5", nombre: "Vie" }, { id: "6", nombre: "Sáb" }, { id: "0", nombre: "Dom" }];
  const HORAS = [{ id: "", nombre: "Sin descanso" }].concat(Array.from({ length: 35 }, (_, i) => {
    const m = 5 * 60 + i * 30, hh = Math.floor(m / 60), mm = m % 60;
    const id = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    return { id, nombre: (hh % 12 || 12) + (mm ? ":" + mm : "") + (hh >= 12 ? " pm" : " am") };
  }));
  const serv = (id, cat, nombre, tono, tapa, precio, duracion, extra) => Object.assign({
    id, cat, nombre, tono, tapa, precio, duracion, desde: false, desc: "", destacado: false,
  }, extra || {});
  const dis = (id, n, nombre, precio) => ({ id, nombre, precio, foto: foto("disenos", n) });

  const P = {
    id: "unas",
    nombre: "Uñas",
    rubro: "Salón de uñas",
    descripcion: "Tu pared de esmaltes en el teléfono: cada servicio es un frasco de su color con su precio, tu galería de diseños para que te digan «quiero este», la foto de inspiración de tu clienta y la agenda con tus horas libres. La reserva te llega por WhatsApp.",
    ideal: "Manicuristas, nail bars y salones de uñas",
    puntos: ["Tus servicios como frascos de esmalte, con precio y duración", "Galería de diseños: tu clienta marca «Quiero este»", "Tu clienta sube su foto de inspiración al reservar", "Abono para apartar la hora, si tú lo pides"],
    mascotas: ["esmalte", "espejo", "corazon"], // las que salen primero en el panel
    mascota: "",
    sinPromos: true,
    sinTipos: true,
    agenda: true, // la página aparta las horas y el dueño las ve en «Agenda»
    tipoNegocio: "NailSalon", // para Google (schema.org)
    textosPanel: {
      pedidos: "Estadísticas", pedidosIntro: "Cuántas reservas te mandan desde tu página y los servicios más pedidos.",
      whatsapp: "WhatsApp que recibe las reservas", cerrado: "Hoy no atendemos", pasoCatalogo: "Pon tus servicios y precios",
      avisoCerrado: "Puedes reservar tu cita y te respondemos apenas abramos.",
      boton: "Reserva tu cita por WhatsApp", escanea: "Escanea y reserva tu cita", compartir: "Reserva tu cita de uñas aquí:", frase: "Elige tus servicios, marca tu diseño y aparta tu hora en línea.",
    },
    nombreDemo: "Yelitza Nails",
    vistaPrevia: "/t/unas/vista.webp",
    varFuente: "--f-titulos",
    botones: ".boton:not(.wa-ico), .quiero", // los botones de texto que cambian con «Forma de los botones»
    vitrina: false, // sin «Fotos de portada»: ya tiene su propio banner de fotos
    galeria: ["frances-joyas", "frances-rojo", "puntas-azules", "glitter-rosa", "hoja-verde", "cebra", "aurora", "floral", "jade", "lila", "nude-brillo", "dorado"]
      .map((n) => ({ src: foto("disenos", n), nombre: "diseño " + n }))
      .concat(["rojo", "muestras", "dorado"].map((n) => ({ src: foto("portada", n), nombre: "portada " + n })))
      .concat(["mesa", "lampara", "esmaltes", "muestrario", "uv", "colores", "noche", "pedicura"].map((n) => ({ src: foto("local", n), nombre: "salón " + n })))
      .concat(["yelitza", "kelly"].map((n) => ({ src: foto("equipo", n), nombre: n }))),
    temas: [
      { id: "laca", nombre: "Laca verde", muestra: ["#0F4A45", "#F4C9B8", "#B9A7E6"], modo: "dark" },
      { id: "nude", nombre: "Nude", muestra: ["#F5E4DB", "#0F4A45", "#C8102E"], modo: "light",
        vars: { "--pared": "#F5E4DB", "--pared-honda": "#ECD5CA", "--pared-2": "#FFFFFF", "--pared-3": "#F0DCD2", "--linea": "#DCC2B6",
          "--tinta": "#2E1A16", "--tinta-2": "#6B4C44", "--boton": "#0F4A45", "--boton-hondo": "#0A3532", "--sobre-boton": "#FFFFFF",
          "--sticker": "#C8102E", "--sobre-sticker": "#FFFFFF", "--sobre-acrilico": "#2E1A16", "--sobre-acrilico-2": "#6B4C44",
          "--cabecera": "#F5E4DB", "--campo": "#FFFFFF", "--banda": "#0F4A45", "--sobre-banda": "#F2FAF7", "--sobre-banda-2": "#BCD8D1" } },
      { id: "cereza", nombre: "Rojo cereza", muestra: ["#5C0E1E", "#F7D6CB", "#FFFFFF"], modo: "dark",
        vars: { "--pared": "#5C0E1E", "--pared-honda": "#430915", "--pared-2": "#6C1427", "--pared-3": "#7E1B31", "--linea": "#8B2C40",
          "--tinta": "#FFF4F1", "--tinta-2": "#F0CBC7", "--boton": "#F7D6CB", "--boton-hondo": "#FBE6DF", "--sobre-boton": "#430915",
          "--sticker": "#FFFFFF", "--sobre-sticker": "#5C0E1E", "--sobre-acrilico": "#430915", "--sobre-acrilico-2": "#7A3A45",
          "--cabecera": "#430915", "--campo": "#3A0812", "--banda": "#F7D6CB", "--sobre-banda": "#430915", "--sobre-banda-2": "#7A3A45" } },
      { id: "lila", nombre: "Lila cromo", muestra: ["#ECE6F8", "#221A3A", "#FF7A66"], modo: "light",
        vars: { "--pared": "#ECE6F8", "--pared-honda": "#DFD6F1", "--pared-2": "#FFFFFF", "--pared-3": "#E3DBF4", "--linea": "#CDC1E6",
          "--tinta": "#221A3A", "--tinta-2": "#574C74", "--boton": "#221A3A", "--boton-hondo": "#372B5A", "--sobre-boton": "#FFFFFF",
          "--sticker": "#FF7A66", "--sobre-sticker": "#221A3A", "--sobre-acrilico": "#221A3A", "--sobre-acrilico-2": "#574C74",
          "--cabecera": "#ECE6F8", "--campo": "#FFFFFF", "--banda": "#221A3A", "--sobre-banda": "#F4F0FC", "--sobre-banda-2": "#CFC6E6" } },
      { id: "coral", nombre: "Coral", muestra: ["#FFF1EC",  "#B33A22",  "#2E1A16"], modo: "light",
        vars: { "--pared": "#FFF1EC", "--pared-honda": "#FBE0D7", "--pared-2": "#FFFFFF", "--pared-3": "#FCE6DE", "--linea": "#F0CFC3", "--tinta": "#2E1A16", "--tinta-2": "#6E4C42", "--boton": "#B33A22", "--boton-hondo": "#8E2C18", "--sobre-boton": "#FFFFFF", "--sticker": "#2E1A16", "--sobre-sticker": "#FFFFFF", "--sobre-acrilico": "#2E1A16", "--sobre-acrilico-2": "#6E4C42", "--cabecera": "#FFF1EC", "--campo": "#FFFFFF", "--banda": "#9E3019", "--sobre-banda": "#FFF6F2", "--sobre-banda-2": "#F6D2C6" } },
      { id: "glitter", nombre: "Glitter", muestra: ["#0E0E12",  "#D7D9E0",  "#B9A7E6"], modo: "dark",
        vars: { "--pared": "#0E0E12", "--pared-honda": "#08080B", "--pared-2": "#18181E", "--pared-3": "#22222A", "--linea": "#33333D", "--tinta": "#F4F5F8", "--tinta-2": "#C3C5CE", "--boton": "#D7D9E0", "--boton-hondo": "#ECEDF1", "--sobre-boton": "#0E0E12", "--sticker": "#B9A7E6", "--sobre-sticker": "#0E0E12", "--sobre-acrilico": "#0E0E12", "--sobre-acrilico-2": "#4A4A55", "--cabecera": "#08080B", "--campo": "#0A0A0E", "--banda": "#D7D9E0", "--sobre-banda": "#0E0E12", "--sobre-banda-2": "#4A4A55" } },
      { id: "pastel", nombre: "Pastel", muestra: ["#F4FBF8",  "#5B3E8A",  "#F7C6D6"], modo: "light",
        vars: { "--pared": "#F4FBF8", "--pared-honda": "#E2F3EC", "--pared-2": "#FFFFFF", "--pared-3": "#E9F6F0", "--linea": "#CFE6DC", "--tinta": "#241A33", "--tinta-2": "#5A5068", "--boton": "#5B3E8A", "--boton-hondo": "#46306B", "--sobre-boton": "#FFFFFF", "--sticker": "#F7C6D6", "--sobre-sticker": "#241A33", "--sobre-acrilico": "#241A33", "--sobre-acrilico-2": "#5A5068", "--cabecera": "#F4FBF8", "--campo": "#FFFFFF", "--banda": "#5B3E8A", "--sobre-banda": "#F6F2FC", "--sobre-banda-2": "#D4C8E8" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) { v["--boton"] = c.principal; v["--sobre-boton"] = col.sobre(c.principal); v["--boton-hondo"] = col.mezclar(c.principal, "#ffffff", 0.16); }
      if (c.acento) { v["--sticker"] = c.acento; v["--sobre-sticker"] = col.sobre(c.acento); }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--pared"] = c.fondo;
        v["--pared-honda"] = col.mezclar(c.fondo, "#000000", oscuro ? 0.28 : 0.05);
        v["--cabecera"] = oscuro ? v["--pared-honda"] : c.fondo;
        v["--pared-2"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--pared-3"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.13 : 0.05);
        v["--linea"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.2 : 0.12);
        v["--tinta"] = oscuro ? "#F6FAF9" : "#1F1A1A";
        v["--tinta-2"] = oscuro ? "#D2DEDB" : "#5A5150";
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.3) : "#ffffff";
      }
      return v;
    },
    secciones: [
      {
        id: "servicios", titulo: "Servicios", intro: "Cada servicio sale como un frasco de esmalte en la pared, con su nombre y su precio en la etiqueta.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Repisas (categorías)", item: "repisa", titulo: "nombre", prefijoId: "cat", maximo: 10,
            ayuda: "Cada categoría es una repisa de la pared: Manos, Pies, Uñas esculpidas, Extras…",
            nuevo: { nombre: "Nueva repisa" },
            campos: [{ tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true }] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Servicios", item: "servicio", titulo: "nombre", precio: "precio", muestra: "tono", prefijoId: "s",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Servicio nuevo", tono: "#E3B6A0", tapa: "negra", precio: 10, duracion: 45, desde: false, desc: "", destacado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, ayuda: "Corto se lee mejor en la etiqueta del frasco. Ej: Semipermanente." },
              { tipo: "selector", clave: "cat", etiqueta: "Repisa", opciones: { desde: "catalogo.categorias" } },
              { tipo: "color", clave: "tono", etiqueta: "Color del esmalte", ayuda: "El color del frasco en tu pared." },
              { tipo: "selector", clave: "tapa", etiqueta: "Tapa del frasco", opciones: TAPAS },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "interruptor", clave: "desde", etiqueta: "Es precio «desde»", ayuda: "Para servicios que cambian según el largo o el diseño. Sale «desde $…»." },
              { tipo: "numero", clave: "duracion", etiqueta: "Cuánto dura", min: 5, max: 300, sufijo: "min", ayuda: "Al reservar se suman las duraciones y solo se ofrecen las horas en que cabe todo." },
              { tipo: "area", clave: "desc", etiqueta: "Qué incluye", max: 160 },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacarlo", ayuda: "Sale con la etiqueta «El más pedido» colgada del frasco." },
            ] },
        ],
      },
      {
        id: "disenos", titulo: "Diseños", intro: "Tu galería de diseños: tu clienta toca «Quiero este» y te llega con la reserva.",
        campos: [
          { tipo: "texto", ruta: "disenos.titulo", etiqueta: "Título de la galería", max: 40, placeholder: "Elige tu diseño" },
          { tipo: "lista", ruta: "disenos.lista", etiqueta: "Diseños", item: "diseño", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "d", maximo: 24,
            ayuda: "Fotos de diseños que tú haces. Mejor verticales.",
            nuevo: { nombre: "Diseño nuevo", precio: 0, foto: "" },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto del diseño", max: 1000, galeria: true, ayuda: "Sin foto, el diseño no sale en la galería." },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, placeholder: "Ej: Francés con joyas" },
              { tipo: "dinero", clave: "precio", etiqueta: "Cuánto suma al precio", ayuda: "Lo que cuesta el diseño aparte del servicio. En 0 no suma nada." },
            ] },
          { tipo: "interruptor", ruta: "citas.foto", etiqueta: "Tu clienta puede subir su foto de inspiración",
            ayuda: "Al reservar puede subir una foto de lo que quiere. Te llega a tu Agenda junto con la cita; solo la ves tú y se borra sola a los 60 días." },
        ],
      },
      {
        id: "fotos", titulo: "Fotos y equipo", intro: "La foto de tu portada, tu salón y quién atiende.",
        campos: [
          { tipo: "fotos", ruta: "portada.fotos", etiqueta: "Fotos de la portada", maximo: 4, max: 1600,
            ayuda: "Salen en la foto enmarcada junto a tu pared de esmaltes. Si subes varias, van cambiando solas. Mejor verticales." },
          { tipo: "pares", ruta: "portada.datos", etiqueta: "Datos que dan confianza", max: 3, boton: "Agregar dato", placeholderA: "Ej: +3.000", placeholderB: "Ej: manos consentidas",
            ayuda: "Salen al pie de la foto de la portada." },
          { tipo: "fotos", ruta: "local.fotos", etiqueta: "Fotos del salón", maximo: 12, max: 1600, ayuda: "Tu mesa, tus esmaltes, tu lámpara…" },
          { tipo: "lista", ruta: "equipo.personas", etiqueta: "Quién atiende", item: "persona", titulo: "nombre", foto: "foto", sub: "cargo", prefijoId: "p", maximo: 8,
            ayuda: "Si son varias, tu clienta elige con quién quiere su cita.",
            nuevo: { nombre: "Nombre", cargo: "Manicurista", instagram: "", desc: "", foto: "", dias: ["1", "2", "3", "4", "5", "6"] },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 800, cubre: true, galeria: true, ayuda: "Una foto de frente, mejor cuadrada." },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, placeholder: "Ej: Yelitza" },
              { tipo: "texto", clave: "cargo", etiqueta: "Especialidad", max: 50, placeholder: "Ej: Acrílicas y diseños a mano" },
              { tipo: "multi", clave: "dias", etiqueta: "Días que trabaja", opciones: DIAS, minimo: 1, ayuda: "Si tu clienta la elige, solo ve esos días." },
              { tipo: "texto", clave: "instagram", etiqueta: "Instagram (opcional)", max: 60, usuario: true, placeholder: "Ej: @yelitzanails" },
              { tipo: "area", clave: "desc", etiqueta: "Sobre ella o él", max: 220 },
            ] },
        ],
      },
      {
        id: "reservas", titulo: "Reservas y abono", intro: "Cómo te reservan desde tu página y el abono para apartar.",
        campos: [
          { tipo: "nota", texto: "Las horas salen de tu horario de atención (Mi negocio → Horario) y de los días de cada persona. La reserva te llega por WhatsApp y tú la confirmas." },
          { tipo: "interruptor", ruta: "citas.activa", etiqueta: "Recibir reservas", ayuda: "Si lo apagas, el botón «Reservar» abre un chat de WhatsApp normal." },
          { tipo: "selector", ruta: "citas.intervalo", etiqueta: "Cada cuánto hay una hora disponible", si: { ruta: "citas.activa" },
            opciones: [15, 20, 30, 45, 60].map((n) => ({ id: n, nombre: "Cada " + n + " minutos" })) },
          { tipo: "selector", ruta: "citas.anticipacion", etiqueta: "Con cuánta anticipación", si: { ruta: "citas.activa" },
            opciones: [{ id: 0, nombre: "Desde ya" }, { id: 1, nombre: "1 hora antes" }, { id: 2, nombre: "2 horas antes" }, { id: 4, nombre: "4 horas antes" }, { id: 24, nombre: "Desde mañana" }] },
          { tipo: "numero", ruta: "citas.dias", etiqueta: "Hasta cuántos días adelante", min: 7, max: 90, sufijo: "días", si: { ruta: "citas.activa" } },
          { tipo: "selector", ruta: "citas.descansoDesde", etiqueta: "Descanso: desde", opciones: HORAS, si: { ruta: "citas.activa" }, ayuda: "En ese rato no se ofrecen horas." },
          { tipo: "selector", ruta: "citas.descansoHasta", etiqueta: "Descanso: hasta", opciones: HORAS, si: { ruta: "citas.activa" } },
          { tipo: "area", ruta: "citas.nota", etiqueta: "Nota para tu clienta", max: 200, filas: 2, si: { ruta: "citas.activa" }, placeholder: "Ej: Si traes acrílico puesto, elige también «Retiro»." },
          { tipo: "grupo", etiqueta: "Abono para apartar", si: { ruta: "citas.activa" },
            campos: [
              { tipo: "interruptor", ruta: "abono.activo", etiqueta: "Pedir abono para apartar la cita", ayuda: "Al reservar, tu clienta ve cuánto abonar y tus datos de pago. Te envía la captura por WhatsApp." },
              { tipo: "selector", ruta: "abono.tipo", etiqueta: "El abono es", si: { ruta: "abono.activo" }, opciones: [{ id: "monto", nombre: "Un monto fijo" }, { id: "porcentaje", nombre: "Un porcentaje" }] },
              { tipo: "dinero", ruta: "abono.monto", etiqueta: "Monto del abono", si: { ruta: "abono.tipo", igual: "monto" } },
              { tipo: "numero", ruta: "abono.porcentaje", etiqueta: "Porcentaje del total", min: 5, max: 100, sufijo: "%", si: { ruta: "abono.tipo", igual: "porcentaje" } },
              { tipo: "area", ruta: "abono.nota", etiqueta: "Condiciones del abono", max: 220, filas: 2, si: { ruta: "abono.activo" }, placeholder: "Ej: Si cancelas con 24 horas de anticipación, te lo pasamos a otro día." },
            ] },
        ],
      },
      {
        id: "confianza", titulo: "Opiniones y preguntas", intro: "Lo que dicen tus clientas y las dudas de siempre.",
        campos: [
          { tipo: "lista", ruta: "opiniones", etiqueta: "Opiniones de clientas", item: "opinión", titulo: "nombre", prefijoId: "op", maximo: 12,
            nuevo: { nombre: "Nombre de la clienta", desc: "", estrellas: 5, tratamiento: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true },
              { tipo: "area", clave: "desc", etiqueta: "Lo que dijo", max: 280 },
              { tipo: "numero", clave: "estrellas", etiqueta: "Estrellas", min: 1, max: 5 },
              { tipo: "texto", clave: "tratamiento", etiqueta: "Servicio (opcional)", max: 40, placeholder: "Ej: Acrílicas" },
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
      { id: "inicio", nombre: "Elige tus servicios", fija: true },
      { id: "disenos", nombre: "Elige tu diseño" },
      { id: "equipo", nombre: "Quién te atiende" },
      { id: "salon", nombre: "El salón" },
      { id: "opiniones", nombre: "Lo que dicen" },
      { id: "preguntas", nombre: "Preguntas frecuentes" },
      { id: "llamado", nombre: "¿Te hacemos las uñas esta semana?", sel: "main > .llamado" },
      { id: "contacto", nombre: "Visítanos" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.etiqueta", etiqueta: "Frase pequeña junto a tu nombre", max: 40, placeholder: "Ej: Uñas y manicura", ayuda: "Sale en la barra de arriba, debajo del nombre." },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Calcomanía de la foto", max: 40, placeholder: "Ej: Diseños nuevos cada semana", ayuda: "Una frase corta pegada en la esquina de la foto. Déjala vacía para quitarla." },
      { tipo: "interruptor", ruta: "portada.cambiar", etiqueta: "Las fotos de la portada cambian solas" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Diseños que se notan, uñas que duran",
      descripcion: "Manicura, pedicura, semipermanente, acrílicas y polygel. Elige tus servicios en la pared, marca el diseño que te gusta o sube tu foto, y aparta tu hora en línea.",
      direccion: "C.C. Galerías del Este, nivel 1, local 12",
      horario: { 0: ["10:00", "15:00"], 1: ["09:00", "19:00"], 2: ["09:00", "19:00"], 3: ["09:00", "19:00"], 4: ["09:00", "19:00"], 5: ["09:00", "20:00"], 6: ["08:00", "19:00"] },
    },
    pedidos: { tipos: ["llevar"] },
    pagos: [
      { id: "pagomovil", nombre: "Pago Móvil", datos: [["Banco", ""], ["Teléfono", ""], ["Cédula", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: true },
      { id: "zelle", nombre: "Zelle", datos: [["Correo", ""], ["Titular", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: false },
      { id: "efectivo", nombre: "Efectivo", datos: [], nota: "Dólares o bolívares, el día de tu cita.", delivery: true, local: true, bs: false },
      { id: "punto", nombre: "Punto de venta", datos: [], nota: "Tarjeta de débito o crédito en el salón.", delivery: true, local: true, bs: true },
    ],
    animaciones: { portada: "ninguna", productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: {
      etiqueta: "Uñas y manicura", nota: "Diseños nuevos cada semana", cambiar: true,
      fotos: ["rojo", "muestras", "dorado"].map((n) => foto("portada", n)),
      datos: [["+3.000", "manos consentidas"], ["3 semanas", "dura el semipermanente"], ["+40", "diseños para elegir"]],
    },
    disenos: {
      titulo: "Elige tu diseño",
      lista: [
        dis("d1", "frances-joyas", "Francés con joyas", 5), dis("d2", "glitter-rosa", "Glitter rosa", 4), dis("d3", "puntas-azules", "Puntas azules", 3),
        dis("d4", "hoja-verde", "Hoja pintada a mano", 5), dis("d5", "aurora", "Aurora", 5), dis("d6", "frances-rojo", "Francés clásico", 3),
        dis("d7", "cebra", "Cebra y amarillo", 6), dis("d8", "floral", "Flores", 6), dis("d9", "nude-brillo", "Nude con brillo", 2),
        dis("d10", "jade", "Jade liso", 0), dis("d11", "lila", "Lila y glitter", 3),
      ],
    },
    local: { fotos: ["mesa", "esmaltes", "lampara", "muestrario", "uv", "colores", "noche", "pedicura"].map((n) => foto("local", n)) },
    equipo: {
      personas: [
        { id: "p-1", nombre: "Yelitza", cargo: "Acrílicas y diseños a mano", instagram: "", foto: foto("equipo", "yelitza"), dias: ["1", "2", "3", "4", "5", "6"],
          desc: "Doce años esculpiendo uñas. Si lo ves en una foto, ella lo pinta." },
        { id: "p-2", nombre: "Kelly", cargo: "Manicura rusa y pedicura spa", instagram: "", foto: foto("equipo", "kelly"), dias: ["2", "3", "4", "5", "6", "0"],
          desc: "Cutículas perfectas y pies de revista. Paciencia infinita con las primerizas." },
      ],
    },
    citas: { activa: true, intervalo: 30, anticipacion: 2, dias: 30, descansoDesde: "", descansoHasta: "", foto: true,
      nota: "Si traes acrílico o gel puesto, elige también «Retiro». Llega con las manos limpias y sin crema." },
    abono: { activo: true, tipo: "monto", porcentaje: 30, monto: 5,
      nota: "El abono se descuenta del total. Si cancelas con 24 horas de anticipación, te lo pasamos a otro día." },
    catalogo: {
      categorias: [
        { id: "manos", nombre: "Manos" },
        { id: "esculpidas", nombre: "Uñas esculpidas" },
        { id: "pies", nombre: "Pies" },
        { id: "extras", nombre: "Extras" },
      ],
      productos: [
        serv("s1", "manos", "Semipermanente", "#C8102E", "negra", 15, 50, { destacado: true, desc: "Esmalte en gel con brillo que dura hasta 3 semanas." }),
        serv("s2", "manos", "Manicura tradicional", "#F2C6BA", "blanca", 8, 40, { desc: "Limado, cutícula, hidratación y esmalte normal." }),
        serv("s3", "manos", "Manicura rusa", "#E3B6A0", "dorada", 20, 75, { desc: "Cutícula impecable con torno, en semipermanente." }),
        serv("s4", "manos", "Francés", "#F7F3EE", "blanca", 18, 60, { desc: "La punta blanca de siempre, en semipermanente." }),
        serv("s5", "esculpidas", "Acrílicas", "#F49AB4", "negra", 25, 120, { desde: true, destacado: true, desc: "El largo y la forma que quieras: cuadrada, almendra o coffin." }),
        serv("s6", "esculpidas", "Polygel", "#B9A7E6", "plateada", 28, 120, { desde: true, desc: "Más livianas que el acrílico, con acabado natural." }),
        serv("s7", "esculpidas", "Baño de gel", "#FF8A73", "negra", 18, 60, { desc: "Gel sobre tu uña natural para que crezca fuerte." }),
        serv("s8", "esculpidas", "Relleno", "#7FCFBB", "plateada", 18, 90, { desde: true, desc: "Mantenimiento de acrílico o polygel cada 3 semanas." }),
        serv("s9", "pies", "Pedicura tradicional", "#E8554E", "negra", 12, 50, { desc: "Limado, cutícula, exfoliación y esmalte." }),
        serv("s10", "pies", "Pedicura spa", "#3FA58E", "dorada", 20, 75, { desc: "Remojo, exfoliación, mascarilla y masaje de pies." }),
        serv("s11", "extras", "Decoración por uña", "#D9B44A", "dorada", 1, 5, { desde: true, desc: "Piedras, foil, stickers o pintado a mano." }),
        serv("s12", "extras", "Retiro de acrílico o gel", "#3A3A3C", "negra", 5, 30, { desc: "Sin limar de más ni dañar tu uña natural." }),
      ],
    },
    opiniones: [
      { id: "op-1", nombre: "Mariangel R.", desc: "Le mostré una foto de Pinterest y me las dejó idénticas. Tres semanas y el semipermanente sigue como el primer día.", estrellas: 5, tratamiento: "Semipermanente" },
      { id: "op-2", nombre: "Daniela F.", desc: "Primera vez con acrílicas y Yelitza me explicó todo. Livianas, finas y la forma almendra me quedó perfecta.", estrellas: 5, tratamiento: "Acrílicas" },
      { id: "op-3", nombre: "Oriana P.", desc: "La pedicura spa es mi premio de cada mes. Puntuales y todo muy limpio, se nota que esterilizan.", estrellas: 5, tratamiento: "Pedicura spa" },
    ],
    preguntas: [
      { id: "pr-1", nombre: "¿Cuánto dura el semipermanente?", desc: "Entre 2 y 3 semanas con brillo. Si se te levanta en los primeros 5 días, te lo arreglamos sin costo." },
      { id: "pr-2", nombre: "¿Puedo llevar mi propia foto de diseño?", desc: "Sí. Al reservar puedes subir tu foto de inspiración y la vemos antes de tu cita. También puedes elegir uno de nuestra galería." },
      { id: "pr-3", nombre: "¿Tengo que quitarme el esmalte antes?", desc: "Si es esmalte normal, no. Si traes acrílico, gel o semipermanente, elige también «Retiro» para que te apartemos el tiempo." },
      { id: "pr-4", nombre: "¿Esterilizan las herramientas?", desc: "Sí. Las herramientas de metal se esterilizan después de cada clienta y las limas son nuevas para ti." },
      { id: "pr-5", nombre: "¿Cómo puedo pagar?", desc: "Pago Móvil, Zelle, efectivo y punto de venta. El abono para apartar se descuenta del total." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).unas = P;
})();
