/* Plantilla Barbería: página con estilo de barbería clásica. Banner con fotos, carta de servicios con
   precio y duración, reserva de cita (el cliente elige los servicios, el barbero, el día y la hora y la
   reserva llega por WhatsApp), galería de cortes, barberos con sus días de trabajo, el local,
   opiniones y preguntas frecuentes. Aquí están los datos de fábrica, los temas y lo que el dueño
   puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/barberia/img/";
  const foto = (n) => IMG + "fotos/" + n + "-g.webp";
  const corte = (n) => IMG + "cortes/" + n + "-g.webp";
  const ICONOS = [
    { id: "tijera", nombre: "Tijera (corte)" }, { id: "maquina", nombre: "Máquina (degradado)" }, { id: "navaja", nombre: "Navaja (afeitado)" },
    { id: "barba", nombre: "Barba" }, { id: "combo", nombre: "Estrella (combo)" }, { id: "cejas", nombre: "Cejas" },
    { id: "tinte", nombre: "Gota (tinte)" }, { id: "nino", nombre: "Carita (niños)" }, { id: "toalla", nombre: "Toalla caliente" },
    { id: "peine", nombre: "Peine (peinado)" }, { id: "mascarilla", nombre: "Mascarilla" }, { id: "diseno", nombre: "Rayo (diseño)" },
  ];
  const DIAS = [{ id: "1", nombre: "Lun" }, { id: "2", nombre: "Mar" }, { id: "3", nombre: "Mié" }, { id: "4", nombre: "Jue" }, { id: "5", nombre: "Vie" }, { id: "6", nombre: "Sáb" }, { id: "0", nombre: "Dom" }];
  const HORAS = [{ id: "", nombre: "Sin descanso" }].concat(Array.from({ length: 33 }, (_, i) => {
    const m = 6 * 60 + i * 30, hh = Math.floor(m / 60), mm = m % 60;
    const id = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    return { id, nombre: (hh % 12 || 12) + (mm ? ":" + mm : "") + (hh >= 12 ? " pm" : " am") };
  }));
  const serv = (id, cat, nombre, icono, precio, duracion, extra) => Object.assign({
    id, cat, nombre, icono, precio, duracion, desde: false, desc: "", destacado: false, foto: "",
  }, extra || {});

  const P = {
    id: "barberia",
    nombre: "Barbería",
    rubro: "Barbería",
    descripcion: "Una página con estilo de barbería clásica: carta de servicios con precios, tus cortes en fotos, tus barberos y reservas con día y hora que te llegan por WhatsApp.",
    ideal: "Barberías y peluquerías para hombres",
    puntos: ["Reserva de cita: servicios, barbero, día y hora", "Carta de servicios con precio y duración", "Galería de cortes y fotos del local", "Cada barbero con sus días de trabajo"],
    mascotas: ["poste", "estrella"], // las que salen primero en el panel
    mascota: "",
    sinPromos: true,
    sinTipos: true,
    agenda: true, // la página aparta las horas y el dueño las ve en «Agenda»
    tipoNegocio: "HairSalon", // para Google (schema.org)
    textosPanel: {
      pedidos: "Estadísticas", pedidosIntro: "Cuántas reservas te mandan desde tu página y los servicios más pedidos.",
      whatsapp: "WhatsApp que recibe las reservas", cerrado: "Hoy no abrimos", pasoCatalogo: "Pon tus servicios y precios",
      avisoCerrado: "Puedes reservar tu cita y te respondemos apenas abramos.",
      boton: "Reserva tu cita por WhatsApp", escanea: "Escanea y reserva tu cita", compartir: "Reserva tu cita aquí:", frase: "Reserva tu corte en línea y te confirmamos por WhatsApp.",
    },
    nombreDemo: "Barbería El Clásico",
    vistaPrevia: "/t/barberia/vista.webp",
    varFuente: "--f-titulos",
    botones: ".boton:not(.wa-ico)", // los botones de texto que cambian con «Forma de los botones»
    vitrina: false, // sin «Fotos de portada»: ya tiene su propio banner de fotos
    galeria: ["local", "polo", "silla", "espera", "herramientas", "productos"].map((n) => ({ src: foto(n), nombre: n }))
      .concat(["fade", "pompadour", "rizos", "barba", "largo", "nino"].map((n) => ({ src: corte(n), nombre: "corte " + n })))
      .concat(["carlos", "andres", "valeria"].map((n) => ({ src: IMG + "equipo/" + n + "-g.webp", nombre: n }))),
    temas: [
      { id: "clasica", nombre: "Clásica", muestra: ["#121010", "#C9A24A", "#C21F2B"], modo: "dark" },
      { id: "vintage", nombre: "Vintage", muestra: ["#F4ECDD", "#8E1F24", "#1D3E7A"], modo: "light",
        vars: { "--fondo": "#F4ECDD", "--tarjeta": "#FFFAF0", "--tinta": "#1E1712", "--gris": "#6B5D50", "--linea": "#E2D5C0", "--principal": "#8E1F24", "--principal-hondo": "#6E1418",
          "--sobre-principal": "#FFFFFF", "--acento": "#1D3E7A", "--suave": "#EDE2CF", "--campo": "#FFFDF7", "--cabecera": "#1E1712", "--oro": "#7B6024", "--oro-claro": "#C9A24A", "--oro-fondo": "#9C7A2E" } },
      { id: "urbana", nombre: "Urbana", muestra: ["#0E0F11", "#F2B33D", "#2B2E33"], modo: "dark",
        vars: { "--fondo": "#0E0F11", "--tarjeta": "#17191C", "--linea": "#2B2E33", "--suave": "#1E2125", "--principal": "#F2B33D", "--principal-hondo": "#FFC95C", "--sobre-principal": "#141414", "--acento": "#E5484D", "--oro": "#F2B33D", "--cabecera": "#08090A" } },
      { id: "blanca", nombre: "Blanca", muestra: ["#FFFFFF", "#111111", "#C9A24A"], modo: "light",
        vars: { "--fondo": "#FAFAF8", "--tarjeta": "#FFFFFF", "--tinta": "#121212", "--gris": "#5E5E5E", "--linea": "#E7E5E0", "--principal": "#121212", "--principal-hondo": "#333333",
          "--sobre-principal": "#FFFFFF", "--acento": "#C21F2B", "--suave": "#F1EFEA", "--campo": "#FFFFFF", "--cabecera": "#121212", "--oro": "#846724", "--oro-claro": "#C9A24A", "--oro-fondo": "#A8832E" } },
      { id: "poste", nombre: "Poste", muestra: ["#FFFFFF",  "#B3202A",  "#1D3E7A"], modo: "light",
        vars: { "--fondo": "#F7F8FA", "--tarjeta": "#FFFFFF", "--tinta": "#14171F", "--gris": "#5A5F6B", "--linea": "#E1E4EA", "--principal": "#B3202A", "--principal-hondo": "#8A161E", "--sobre-principal": "#FFFFFF", "--acento": "#1D3E7A", "--suave": "#EEF0F4", "--campo": "#FFFFFF", "--cabecera": "#142C58", "--oro": "#1D3E7A", "--oro-claro": "#F2F4F8", "--oro-fondo": "#C9D4EA" } },
      { id: "carbon", nombre: "Carbón", muestra: ["#121212",  "#D08A4E",  "#2A2A2A"], modo: "dark",
        vars: { "--fondo": "#121212", "--tarjeta": "#1C1C1C", "--linea": "#2E2E2E", "--suave": "#222222", "--principal": "#D08A4E", "--principal-hondo": "#E5A36B", "--sobre-principal": "#161210", "--acento": "#E5484D", "--oro": "#D08A4E", "--cabecera": "#0A0A0A" } },
      { id: "menta", nombre: "Menta fresca", muestra: ["#F2FAF6",  "#0F6B4E",  "#161616"], modo: "light",
        vars: { "--fondo": "#F2FAF6", "--tarjeta": "#FFFFFF", "--tinta": "#111A16", "--gris": "#52625B", "--linea": "#D6EAE0", "--principal": "#0F6B4E", "--principal-hondo": "#0A4F39", "--sobre-principal": "#FFFFFF", "--acento": "#161616", "--suave": "#E3F2EA", "--campo": "#FFFFFF", "--cabecera": "#161616", "--oro": "#0F6B4E", "--oro-claro": "#9FE0C4", "--oro-fondo": "#9FE0C4" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) { v["--principal"] = c.principal; v["--sobre-principal"] = col.sobre(c.principal); v["--principal-hondo"] = col.mezclar(c.principal, "#ffffff", 0.18); v["--oro"] = c.principal; v["--oro-claro"] = c.principal; v["--oro-fondo"] = c.principal; }
      if (c.acento) v["--acento"] = c.acento;
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--fondo"] = c.fondo;
        v["--tarjeta"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.06) : "#ffffff";
        v["--tinta"] = oscuro ? "#F3E9D8" : "#1E1712";
        v["--gris"] = oscuro ? "#B3A795" : "#6B5D50";
        v["--linea"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.14 : 0.1);
        v["--suave"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.09 : 0.05);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.25) : "#ffffff";
      }
      return v;
    },
    secciones: [
      {
        id: "servicios", titulo: "Servicios", intro: "Tu carta de servicios con precio y duración. Tus clientes los eligen al reservar.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", prefijoId: "cat", maximo: 10,
            ayuda: "Agrupan tus servicios en la carta (Cortes, Barba, Combos…).",
            nuevo: { nombre: "Nueva categoría" },
            campos: [{ tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true }] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Servicios", item: "servicio", titulo: "nombre", precio: "precio", prefijoId: "s",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Servicio nuevo", icono: "tijera", precio: 5, duracion: 30, desde: false, desc: "", destacado: false, foto: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 50, requerido: true },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "selector", clave: "icono", etiqueta: "Ícono", opciones: ICONOS },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "interruptor", clave: "desde", etiqueta: "Es precio «desde»", ayuda: "Para servicios que cambian según el largo del cabello. Sale «Desde $…»." },
              { tipo: "numero", clave: "duracion", etiqueta: "Cuánto dura", min: 5, max: 300, sufijo: "min", ayuda: "Al reservar se suman las duraciones y solo se ofrecen las horas en que cabe todo antes de cerrar." },
              { tipo: "area", clave: "desc", etiqueta: "Qué incluye", max: 200 },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacarlo", ayuda: "Sale con la marca «El más pedido»." },
            ] },
        ],
      },
      {
        id: "fotos", titulo: "Fotos y barberos", intro: "Tus cortes, tu local y quiénes cortan.",
        campos: [
          { tipo: "fotos", ruta: "portada.fotos", etiqueta: "Fotos del banner", maximo: 6, max: 1800,
            ayuda: "Las fotos grandes de arriba. Si subes varias, van cambiando solas. Mejor horizontales." },
          { tipo: "fotos", ruta: "trabajos.fotos", etiqueta: "Fotos de tus cortes", maximo: 24, max: 1400,
            ayuda: "Tus mejores trabajos. Mejor verticales (como para Instagram). Tus clientes las tocan para verlas en grande." },
          { tipo: "texto", ruta: "trabajos.titulo", etiqueta: "Título de los cortes", max: 40, placeholder: "Nuestros cortes" },
          { tipo: "fotos", ruta: "local.fotos", etiqueta: "Fotos del local", maximo: 12, max: 1600, ayuda: "Las sillas, la sala de espera, los productos que vendes…" },
          { tipo: "pares", ruta: "portada.datos", etiqueta: "Datos que dan confianza", max: 4, boton: "Agregar dato", placeholderA: "Ej: +8", placeholderB: "Ej: años cortando",
            ayuda: "Salen debajo del banner en números grandes." },
          { tipo: "lista", ruta: "equipo.barberos", etiqueta: "Barberos", item: "barbero", titulo: "nombre", foto: "foto", sub: "cargo", prefijoId: "br", maximo: 12,
            ayuda: "Si hay más de uno, el cliente elige con quién quiere su cita.",
            nuevo: { nombre: "Nombre", cargo: "Barbero", instagram: "", desc: "", foto: "", dias: ["1", "2", "3", "4", "5", "6"] },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 800, cubre: true, galeria: true, ayuda: "Una foto de frente, mejor cuadrada." },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, placeholder: "Ej: Carlos" },
              { tipo: "texto", clave: "cargo", etiqueta: "Especialidad", max: 50, placeholder: "Ej: Degradados y diseños" },
              { tipo: "multi", clave: "dias", etiqueta: "Días que trabaja", opciones: DIAS, minimo: 1, ayuda: "Si el cliente lo elige, solo ve esos días." },
              { tipo: "texto", clave: "instagram", etiqueta: "Instagram (opcional)", max: 60, usuario: true, placeholder: "Ej: @carlosbarber" },
              { tipo: "area", clave: "desc", etiqueta: "Sobre él o ella", max: 220 },
            ] },
        ],
      },
      {
        id: "reservas", titulo: "Reservas", intro: "Cómo te reservan desde tu página.",
        campos: [
          { tipo: "nota", texto: "Las horas salen de tu horario de atención (Mi negocio → Horario) y de los días de cada barbero. La reserva te llega por WhatsApp y tú la confirmas." },
          { tipo: "interruptor", ruta: "citas.activa", etiqueta: "Recibir reservas", ayuda: "Si lo apagas, el botón «Reservar» abre un chat de WhatsApp normal." },
          { tipo: "selector", ruta: "citas.intervalo", etiqueta: "Cada cuánto hay una hora disponible", si: { ruta: "citas.activa" },
            opciones: [15, 20, 30, 40, 45, 60].map((n) => ({ id: n, nombre: "Cada " + n + " minutos" })) },
          { tipo: "selector", ruta: "citas.anticipacion", etiqueta: "Con cuánta anticipación", si: { ruta: "citas.activa" },
            opciones: [{ id: 0, nombre: "Desde ya" }, { id: 1, nombre: "1 hora antes" }, { id: 2, nombre: "2 horas antes" }, { id: 4, nombre: "4 horas antes" }, { id: 24, nombre: "Desde mañana" }] },
          { tipo: "numero", ruta: "citas.dias", etiqueta: "Hasta cuántos días adelante", min: 3, max: 60, sufijo: "días", si: { ruta: "citas.activa" } },
          { tipo: "selector", ruta: "citas.descansoDesde", etiqueta: "Descanso: desde", opciones: HORAS, si: { ruta: "citas.activa" }, ayuda: "En ese rato no se ofrecen horas." },
          { tipo: "selector", ruta: "citas.descansoHasta", etiqueta: "Descanso: hasta", opciones: HORAS, si: { ruta: "citas.activa" } },
          { tipo: "area", ruta: "citas.nota", etiqueta: "Nota para el cliente", max: 200, filas: 2, si: { ruta: "citas.activa" }, placeholder: "Ej: Tolerancia de 10 minutos. Si no puedes venir, avísanos." },
        ],
      },
      {
        id: "confianza", titulo: "Opiniones y preguntas", intro: "Lo que dicen tus clientes y las dudas de siempre.",
        campos: [
          { tipo: "lista", ruta: "opiniones", etiqueta: "Opiniones de clientes", item: "opinión", titulo: "nombre", prefijoId: "op", maximo: 12,
            nuevo: { nombre: "Nombre del cliente", desc: "", estrellas: 5, tratamiento: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true },
              { tipo: "area", clave: "desc", etiqueta: "Lo que dijo", max: 280 },
              { tipo: "numero", clave: "estrellas", etiqueta: "Estrellas", min: 1, max: 5 },
              { tipo: "texto", clave: "tratamiento", etiqueta: "Servicio (opcional)", max: 40, placeholder: "Ej: Fade con diseño" },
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
      { id: "servicios", nombre: "La carta de servicios", fija: true },
      { id: "cortes", nombre: "Nuestros cortes" },
      { id: "barberos", nombre: "Los barberos" },
      { id: "local", nombre: "El local" },
      { id: "opiniones", nombre: "Lo que dicen" },
      { id: "preguntas", nombre: "Dudas" },
      { id: "llamado", nombre: "¿Te toca corte?", sel: "main > div.envoltura" },
      { id: "contacto", nombre: "Visítanos" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.etiqueta", etiqueta: "Frase pequeña sobre el nombre", max: 40, placeholder: "Ej: Barbería clásica · desde 2016" },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en el banner", max: 50, placeholder: "Ej: Cada 10 cortes, el siguiente es gratis", ayuda: "Una frase corta en una pastilla. Déjala vacía para quitarla." },
      { tipo: "interruptor", ruta: "portada.cambiar", etiqueta: "Las fotos del banner cambian solas" },
      { tipo: "interruptor", ruta: "portada.polo", etiqueta: "Franja de barbería (rojo, blanco y azul)", ayuda: "La franja de rayas debajo del banner y en los títulos." },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Cortes con estilo, a la antigua",
      descripcion: "Cortes, degradados, barba con toalla caliente y afeitado con navaja. Reserva tu hora en línea y te confirmamos por WhatsApp.",
      direccion: "Calle Comercio, local 12, frente a la plaza",
      horario: { 0: ["09:00", "14:00"], 1: ["09:00", "20:00"], 2: ["09:00", "20:00"], 3: ["09:00", "20:00"], 4: ["09:00", "20:00"], 5: ["09:00", "21:00"], 6: ["08:00", "21:00"] },
    },
    pedidos: { tipos: ["llevar"] },
    pagos: [
      { id: "pagomovil", nombre: "Pago Móvil", datos: [["Banco", ""], ["Teléfono", ""], ["Cédula", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: true },
      { id: "efectivo", nombre: "Efectivo", datos: [], nota: "Dólares o bolívares.", delivery: true, local: true, bs: false },
      { id: "zelle", nombre: "Zelle", datos: [["Correo", ""], ["Titular", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: false },
      { id: "punto", nombre: "Punto de venta", datos: [], nota: "Tarjeta de débito o crédito en el local.", delivery: true, local: true, bs: true },
    ],
    animaciones: { portada: "ninguna", productos: "subir", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: {
      etiqueta: "Barbería clásica · desde 2016", nota: "Cada 10 cortes, el siguiente es gratis", cambiar: true, polo: true,
      fotos: [foto("local"), foto("polo"), foto("silla")],
      datos: [["+8", "años cortando"], ["+15.000", "cortes hechos"], ["30 min", "por corte, sin apuro"]],
    },
    trabajos: { titulo: "Nuestros cortes", fotos: ["fade", "pompadour", "rizos", "barba", "largo", "nino"].map(corte) },
    local: { fotos: ["local", "espera", "herramientas", "productos", "silla"].map(foto) },
    equipo: {
      barberos: [
        { id: "br-1", nombre: "Carlos", cargo: "Degradados y diseños", instagram: "", foto: IMG + "equipo/carlos-g.webp", dias: ["1", "2", "3", "4", "5", "6"],
          desc: "12 años de experiencia. El rey del fade y los diseños con máquina." },
        { id: "br-2", nombre: "Andrés", cargo: "Barba y afeitado clásico", instagram: "", foto: IMG + "equipo/andres-g.webp", dias: ["2", "3", "4", "5", "6", "0"],
          desc: "Toalla caliente, navaja y perfilado al detalle." },
        { id: "br-3", nombre: "Valeria", cargo: "Cortes con tijera y color", instagram: "", foto: IMG + "equipo/valeria-g.webp", dias: ["1", "3", "5", "6"],
          desc: "Cortes clásicos con tijera, mechas y tintes." },
      ],
    },
    citas: { activa: true, intervalo: 30, anticipacion: 1, dias: 14, descansoDesde: "", descansoHasta: "",
      nota: "Tolerancia de 10 minutos. Si no puedes venir, avísanos para darle tu hora a otro cliente." },
    catalogo: {
      categorias: [
        { id: "cortes", nombre: "Cortes" },
        { id: "barba", nombre: "Barba y afeitado" },
        { id: "combos", nombre: "Combos" },
        { id: "extras", nombre: "Extras" },
      ],
      productos: [
        serv("s1", "cortes", "Corte clásico", "tijera", 6, 30, { desc: "Tijera y máquina, lavado y peinado." }),
        serv("s2", "cortes", "Fade / degradado", "maquina", 8, 40, { destacado: true, desc: "Bajo, medio o alto, con acabado a navaja." }),
        serv("s3", "cortes", "Corte con diseño", "diseno", 10, 45, { desc: "Fade con líneas o figura a tu gusto." }),
        serv("s4", "cortes", "Corte de niño", "nino", 5, 30, { desc: "Hasta 12 años." }),
        serv("s5", "barba", "Perfilado de barba", "barba", 4, 20, { desc: "Contorno, rebaje y aceite." }),
        serv("s6", "barba", "Barba con toalla caliente", "toalla", 6, 30, { desc: "Toalla caliente, navaja y bálsamo." }),
        serv("s7", "barba", "Afeitado clásico con navaja", "navaja", 7, 30, { desc: "Espuma, toalla caliente y afeitado al ras." }),
        serv("s8", "combos", "Corte + barba", "combo", 12, 60, { destacado: true, desc: "El combo más pedido: corte a elección y barba completa." }),
        serv("s9", "combos", "Combo VIP", "combo", 18, 75, { desc: "Corte, barba con toalla caliente, cejas y mascarilla." }),
        serv("s10", "extras", "Cejas", "cejas", 2, 10, { desc: "Perfilado con navaja." }),
        serv("s11", "extras", "Mascarilla negra", "mascarilla", 4, 15, { desc: "Limpieza de puntos negros." }),
        serv("s12", "extras", "Tinte o mechas", "tinte", 15, 60, { desde: true, desc: "Según el largo y el color." }),
        serv("s13", "extras", "Lavado y peinado", "peine", 3, 15, { desc: "Con cera, pomada o gel." }),
      ],
    },
    opiniones: [
      { id: "op-1", nombre: "Luis M.", desc: "El mejor fade de la ciudad. Puntuales con la hora y el ambiente es brutal.", estrellas: 5, tratamiento: "Fade / degradado" },
      { id: "op-2", nombre: "Gabriel T.", desc: "La barba con toalla caliente es otro nivel. Salgo como nuevo cada vez.", estrellas: 5, tratamiento: "Barba con toalla caliente" },
      { id: "op-3", nombre: "Ana R.", desc: "Llevo a mi hijo desde los 4 años. Paciencia total y siempre queda feliz.", estrellas: 5, tratamiento: "Corte de niño" },
    ],
    preguntas: [
      { id: "pr-1", nombre: "¿Tengo que reservar o puedo llegar?", desc: "Puedes llegar, pero con reserva no esperas. Elige tu hora en «Reservar» y te confirmamos por WhatsApp." },
      { id: "pr-2", nombre: "¿Qué pasa si llego tarde?", desc: "Tenemos 10 minutos de tolerancia. Después de eso, te atendemos en el siguiente espacio libre." },
      { id: "pr-3", nombre: "¿Cortan a niños?", desc: "Sí, desde pequeñitos. El corte de niño es hasta 12 años." },
      { id: "pr-4", nombre: "¿Cómo puedo pagar?", desc: "Pago Móvil, efectivo, Zelle y punto de venta." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).barberia = P;
})();
