/* Plantilla Consultorio: página profesional para odontólogos. Banner con fotos, tratamientos con
   precios, presupuesto al instante, agenda de citas (el paciente elige día y hora y la solicitud
   llega por WhatsApp), fotos del consultorio, equipo, opiniones y preguntas frecuentes.
   Aquí están los datos de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/consultorio/img/";
  const foto = (n) => IMG + "fotos/" + n + "-g.webp";
  const ICONOS = [
    { id: "diente", nombre: "Diente (consulta)" }, { id: "limpieza", nombre: "Cepillo (limpieza)" }, { id: "brillo", nombre: "Diente que brilla (blanqueamiento)" },
    { id: "resina", nombre: "Diente con empaste (resina)" }, { id: "brackets", nombre: "Brackets (ortodoncia)" }, { id: "implante", nombre: "Implante" },
    { id: "corona", nombre: "Corona" }, { id: "conducto", nombre: "Raíz (endodoncia)" }, { id: "extraccion", nombre: "Pinza (extracción)" },
    { id: "ninos", nombre: "Diente feliz (niños)" }, { id: "protesis", nombre: "Prótesis" }, { id: "encias", nombre: "Encías" },
    { id: "radiografia", nombre: "Radiografía" }, { id: "escudo", nombre: "Escudo (prevención)" }, { id: "urgencia", nombre: "Urgencia" },
  ];
  // Horas cada media hora para el descanso del mediodía
  const HORAS = [{ id: "", nombre: "Sin descanso" }].concat(Array.from({ length: 33 }, (_, i) => {
    const m = 6 * 60 + i * 30, hh = Math.floor(m / 60), mm = m % 60;
    const id = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    return { id, nombre: (hh % 12 || 12) + (mm ? ":" + mm : "") + (hh >= 12 ? " pm" : " am") };
  }));
  const trat = (id, cat, nombre, icono, precio, extra) => Object.assign({
    id, cat, nombre, icono, precio, desde: false, unidad: "", duracion: 30, desc: "", destacado: false, foto: "",
  }, extra || {});

  const P = {
    id: "consultorio",
    nombre: "Consultorio",
    rubro: "Consultorio odontológico",
    descripcion: "Una página profesional para tu consultorio dental: banner con las fotos de tu consultorio, tratamientos con precios, presupuesto al instante y citas con día y hora que te llegan por WhatsApp.",
    ideal: "Odontólogos, ortodoncistas y clínicas dentales",
    puntos: ["Agenda de citas: el paciente elige día y hora", "Presupuesto al instante con tus precios", "Banner y galería con las fotos de tu consultorio", "Tu equipo, opiniones y preguntas frecuentes"],
    mascotas: ["muela", "estrella"], // las que salen primero en el panel
    mascota: "",
    sinPromos: true,
    sellos: false, // sin tarjeta de sellos: en salud no se guarda quién viene ni cuántas veces
    sinTipos: true,
    agenda: true, // la página aparta las horas y el dueño las ve en «Agenda»
    tipoNegocio: "Dentist", // para Google (schema.org)
    textosPanel: {
      pedidos: "Estadísticas", pedidosIntro: "Cuántas citas y presupuestos te piden desde tu página y lo más pedido.",
      whatsapp: "WhatsApp que recibe las citas", cerrado: "Hoy no atendemos", pasoCatalogo: "Pon tus tratamientos y precios",
      avisoCerrado: "Puedes pedir tu cita y te respondemos apenas abramos.",
      boton: "Agenda tu cita por WhatsApp", escanea: "Escanea y agenda tu cita", compartir: "Agenda tu cita aquí:", frase: "Agenda tu cita en línea y te confirmamos por WhatsApp.",
    },
    nombreDemo: "Clínica Dental Aura",
    vistaPrevia: "/t/consultorio/vista.webp",
    varFuente: "--f-titulos",
    botones: ".boton:not(.wa-ico)", // los botones de texto que cambian con «Forma de los botones»
    vitrina: false, // sin «Fotos de portada»: ya tiene su propio banner de fotos
    galeria: ["sala", "recepcion", "espera", "equipos", "rayos", "esterilizacion", "sonrisa"].map((n) => ({ src: foto(n), nombre: n }))
      .concat([{ src: IMG + "equipo/doctora-g.webp", nombre: "doctora" }, { src: IMG + "equipo/doctor-g.webp", nombre: "doctor" }]),
    temas: [
      { id: "clinico", nombre: "Clínico", muestra: ["#FFFFFF", "#167C80", "#8FD5CB"], modo: "light" },
      { id: "azul", nombre: "Azul confianza", muestra: ["#FFFFFF", "#1F5FBF", "#9CC3F5"], modo: "light",
        vars: { "--principal": "#1F5FBF", "--principal-hondo": "#164A96", "--acento": "#9CC3F5", "--suave": "#EEF4FD", "--suave-2": "#DCE8FA", "--cabecera": "#0F2547", "--tinta": "#14233A" } },
      { id: "estetica", nombre: "Estética", muestra: ["#FFFBFA", "#B4546F", "#F2C9C0"], modo: "light",
        vars: { "--fondo": "#FFFBFA", "--principal": "#B4546F", "--principal-hondo": "#8E3D55", "--acento": "#F2C9C0", "--suave": "#FBEFEE", "--suave-2": "#F6E0DE", "--cabecera": "#3B1E28", "--tinta": "#2E1A21", "--gris": "#7A6168", "--linea": "#F0E1DF" } },
      { id: "noche", nombre: "Noche", muestra: ["#0C1A20", "#4FC3B5", "#239B9B"], modo: "dark",
        vars: { "--fondo": "#0C1A20", "--tarjeta": "#132630", "--tinta": "#EAF4F3", "--gris": "#9DB4B8", "--linea": "#22404A", "--principal": "#4FC3B5", "--principal-hondo": "#7ED8CD",
          "--sobre-principal": "#062024", "--acento": "#239B9B", "--suave": "#112A31", "--suave-2": "#173640", "--cabecera": "#06121A", "--campo": "#0B171C" } },
      { id: "menta", nombre: "Menta", muestra: ["#FFFFFF",  "#0F7A6A",  "#A6E3D4"], modo: "light",
        vars: { "--principal": "#0F7A6A", "--principal-hondo": "#0B5E52", "--acento": "#A6E3D4", "--suave": "#EDF8F5", "--suave-2": "#D9F0EA", "--cabecera": "#0B3B34", "--tinta": "#11302B" } },
      { id: "lavanda", nombre: "Lavanda", muestra: ["#FCFBFF",  "#5B4BA8",  "#CFC6F0"], modo: "light",
        vars: { "--fondo": "#FCFBFF", "--principal": "#5B4BA8", "--principal-hondo": "#46388A", "--acento": "#CFC6F0", "--suave": "#F2EFFB", "--suave-2": "#E4DFF6", "--cabecera": "#241C4A", "--tinta": "#1E1A33", "--gris": "#5F5A75", "--linea": "#E6E1F3" } },
      { id: "infantil", nombre: "Infantil", muestra: ["#FFFDF2",  "#1F6FB2",  "#FFD54F"], modo: "light",
        vars: { "--fondo": "#FFFDF2", "--principal": "#1F6FB2", "--principal-hondo": "#17568B", "--acento": "#FFD54F", "--suave": "#EEF6FD", "--suave-2": "#DCEBFA", "--cabecera": "#123A61", "--tinta": "#14273D", "--gris": "#56606E", "--linea": "#E8E4D2" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--principal"] = c.principal;
        v["--sobre-principal"] = col.sobre(c.principal);
        v["--principal-hondo"] = col.mezclar(c.principal, "#000000", 0.22);
        v["--cabecera"] = col.mezclar(c.principal, "#000000", 0.7);
      }
      if (c.acento) { v["--acento"] = c.acento; v["--suave-2"] = col.mezclar(c.acento, "#ffffff", 0.7); }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--fondo"] = c.fondo;
        v["--tarjeta"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--tinta"] = oscuro ? "#EAF4F3" : "#13303B";
        v["--gris"] = oscuro ? "#9DB4B8" : "#5D737B";
        v["--linea"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.16 : 0.08);
        v["--suave"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : (c.principal || "#167C80"), oscuro ? 0.06 : 0.06);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.25) : "#ffffff";
      }
      return v;
    },
    secciones: [
      {
        id: "tratamientos", titulo: "Tratamientos", intro: "Lo que haces, con su precio. Tus pacientes los agendan o los suman a un presupuesto.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", prefijoId: "cat", maximo: 10,
            ayuda: "Son los botones de arriba de tus tratamientos (General, Estética, Ortodoncia…).",
            nuevo: { nombre: "Nueva categoría" },
            campos: [{ tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true }] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Tratamientos", item: "tratamiento", titulo: "nombre", precio: "precio", prefijoId: "t",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Tratamiento nuevo", icono: "diente", precio: 20, desde: false, unidad: "", duracion: 30, desc: "", destacado: false, foto: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "selector", clave: "icono", etiqueta: "Ícono", opciones: ICONOS, ayuda: "Sale en la tarjeta del tratamiento si no le pones foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto (opcional)", max: 900, cubre: true, galeria: true, ayuda: "Si le pones foto, sale en vez del ícono. Mejor horizontal." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "interruptor", clave: "desde", etiqueta: "Es precio «desde»", ayuda: "Para tratamientos que cambian según el caso. La página muestra «Desde $…»." },
              { tipo: "texto", clave: "unidad", etiqueta: "Se cobra…", max: 24, placeholder: "Ej: por pieza, mensual, por arcada", ayuda: "Opcional. Sale al lado del precio." },
              { tipo: "numero", clave: "duracion", etiqueta: "Cuánto dura la cita", min: 10, max: 480, sufijo: "min", ayuda: "Sale en la tarjeta. Las horas de la agenda se separan según la duración de cada cita que pongas en «Citas»." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 240 },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacarlo", ayuda: "Sale primero y con una marca de «Más pedido»." },
            ] },
        ],
      },
      {
        id: "consultorio", titulo: "Fotos y equipo", intro: "Las fotos del banner y de tu consultorio, y quiénes atienden.",
        campos: [
          { tipo: "fotos", ruta: "portada.fotos", etiqueta: "Fotos del banner", maximo: 6, max: 1800,
            ayuda: "Las fotos grandes de arriba. Si subes varias, van cambiando solas. Mejor horizontales: la fachada, la sala, tu equipo atendiendo." },
          { tipo: "fotos", ruta: "consultorio.fotos", etiqueta: "Fotos del consultorio", maximo: 16, max: 1600,
            ayuda: "Salen en «Conoce el consultorio». Tus pacientes las tocan para verlas en grande: recepción, sala de espera, sillón, equipos, esterilización…" },
          { tipo: "texto", ruta: "consultorio.titulo", etiqueta: "Título de las fotos", max: 40, placeholder: "Conoce el consultorio" },
          { tipo: "pares", ruta: "portada.datos", etiqueta: "Datos que dan confianza", max: 4, boton: "Agregar dato", placeholderA: "Ej: +12", placeholderB: "Ej: años de experiencia",
            ayuda: "Salen debajo del banner en números grandes. Ej: «+12» años de experiencia, «+4.000» pacientes atendidos." },
          { tipo: "lista", ruta: "equipo.doctores", etiqueta: "Equipo", item: "doctor", titulo: "nombre", foto: "foto", sub: "cargo", prefijoId: "dr", maximo: 12,
            ayuda: "Si hay más de uno, el paciente puede elegir con quién quiere la cita.",
            nuevo: { nombre: "Dra. Nombre Apellido", cargo: "Odontóloga general", credenciales: "", desc: "", foto: "" },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 800, cubre: true, galeria: true, ayuda: "Una foto de frente, mejor cuadrada." },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 50, requerido: true, placeholder: "Ej: Dra. Andrea Rivas" },
              { tipo: "texto", clave: "cargo", etiqueta: "Especialidad", max: 50, placeholder: "Ej: Ortodoncista" },
              { tipo: "texto", clave: "credenciales", etiqueta: "Estudios o registro", max: 70, placeholder: "Ej: UCV · COV 12.345" },
              { tipo: "area", clave: "desc", etiqueta: "Sobre el doctor", max: 260 },
            ] },
        ],
      },
      {
        id: "citas", titulo: "Citas y presupuestos", intro: "Cómo te piden citas y presupuestos desde tu página.",
        campos: [
          { tipo: "nota", texto: "Las horas que ve el paciente salen de tu horario de atención (Mi negocio → Horario). La cita te llega por WhatsApp como solicitud y tú se la confirmas." },
          { tipo: "interruptor", ruta: "citas.activa", etiqueta: "Recibir solicitudes de cita", ayuda: "Si lo apagas, el botón «Agendar cita» abre un chat de WhatsApp normal." },
          { tipo: "selector", ruta: "citas.intervalo", etiqueta: "Cada cuánto hay una hora disponible", si: { ruta: "citas.activa" },
            opciones: [15, 20, 30, 40, 45, 60, 90].map((n) => ({ id: n, nombre: "Cada " + n + " minutos" })) },
          { tipo: "selector", ruta: "citas.anticipacion", etiqueta: "Con cuánta anticipación", si: { ruta: "citas.activa" },
            opciones: [{ id: 0, nombre: "Desde ya" }, { id: 1, nombre: "1 hora antes" }, { id: 2, nombre: "2 horas antes" }, { id: 4, nombre: "4 horas antes" }, { id: 24, nombre: "Desde mañana" }, { id: 48, nombre: "Desde pasado mañana" }] },
          { tipo: "numero", ruta: "citas.dias", etiqueta: "Hasta cuántos días adelante", min: 3, max: 90, sufijo: "días", si: { ruta: "citas.activa" } },
          { tipo: "selector", ruta: "citas.descansoDesde", etiqueta: "Descanso del mediodía: desde", opciones: HORAS, si: { ruta: "citas.activa" }, ayuda: "En ese rato no se ofrecen horas." },
          { tipo: "selector", ruta: "citas.descansoHasta", etiqueta: "Descanso del mediodía: hasta", opciones: HORAS, si: { ruta: "citas.activa" } },
          { tipo: "interruptor", ruta: "citas.cedula", etiqueta: "Pedir la cédula del paciente", si: { ruta: "citas.activa" } },
          { tipo: "area", ruta: "citas.nota", etiqueta: "Nota para el paciente", max: 200, filas: 2, si: { ruta: "citas.activa" }, placeholder: "Ej: Llega 10 minutos antes y trae tus radiografías." },
          { tipo: "interruptor", ruta: "presupuesto.activo", etiqueta: "Presupuesto en línea", ayuda: "El paciente suma tratamientos, ve el total y te lo envía por WhatsApp." },
          { tipo: "area", ruta: "presupuesto.nota", etiqueta: "Aviso del presupuesto", max: 200, filas: 2, si: { ruta: "presupuesto.activo" } },
          { tipo: "texto", ruta: "presupuesto.financiamiento", etiqueta: "Planes de pago (opcional)", max: 120, si: { ruta: "presupuesto.activo" }, placeholder: "Ej: Ortodoncia con inicial y cuotas mensuales" },
        ],
      },
      {
        id: "confianza", titulo: "Opiniones y preguntas", intro: "Lo que dicen tus pacientes y las dudas de siempre.",
        campos: [
          { tipo: "lista", ruta: "opiniones", etiqueta: "Opiniones de pacientes", item: "opinión", titulo: "nombre", prefijoId: "op", maximo: 12,
            nuevo: { nombre: "Nombre del paciente", desc: "", estrellas: 5, tratamiento: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, ayuda: "Pide permiso al paciente. Puedes poner solo el nombre y la inicial del apellido." },
              { tipo: "area", clave: "desc", etiqueta: "Lo que dijo", max: 280 },
              { tipo: "numero", clave: "estrellas", etiqueta: "Estrellas", min: 1, max: 5 },
              { tipo: "texto", clave: "tratamiento", etiqueta: "Tratamiento (opcional)", max: 40, placeholder: "Ej: Ortodoncia" },
            ] },
          { tipo: "lista", ruta: "preguntas", etiqueta: "Preguntas frecuentes", item: "pregunta", titulo: "nombre", prefijoId: "pr", maximo: 15,
            nuevo: { nombre: "¿Pregunta?", desc: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Pregunta", max: 100, requerido: true },
              { tipo: "area", clave: "desc", etiqueta: "Respuesta", max: 400 },
            ] },
        ],
      },
      {
        id: "titulos", titulo: "Títulos de la página", intro: "Cambia los títulos de cada parte de tu página para que hablen de tu negocio. Si dejas uno vacío, sale el que trae la plantilla.",
        campos: [
          { tipo: "texto", ruta: "titulos.tratEtiqueta", etiqueta: "Tratamientos: frase pequeña", max: 40, placeholder: "Tratamientos", ayuda: "Sale encima del título, en el menú de arriba y en los botones («Ver servicios», «Agregar más servicios»). Ej: «Servicios»." },
          { tipo: "texto", ruta: "titulos.boton", etiqueta: "Botón del banner", max: 40, placeholder: "Ver tratamientos y precios", ayuda: "El botón que sale sobre las fotos de arriba y lleva a tus tratamientos. Ej: «Ver servicios y precios»." },
          { tipo: "texto", ruta: "titulos.cita", etiqueta: "Palabra en vez de «cita»", max: 30, placeholder: "cita", ayuda: "Cambia «cita» en toda la página: botones, cuadro de agendar y el mensaje de WhatsApp. Usa una palabra como «asesoría», «consulta», «reunión» o «sesión»." },
          { tipo: "texto", ruta: "titulos.trat", etiqueta: "Tratamientos: título", max: 70, placeholder: "Cuidamos tu sonrisa de principio a fin" },
          { tipo: "area", ruta: "titulos.tratSub", etiqueta: "Tratamientos: texto debajo", max: 160, filas: 2, placeholder: "Mira los precios, agenda tu cita o arma tu presupuesto en un minuto." },
          { tipo: "texto", ruta: "titulos.consEtiqueta", etiqueta: "Fotos del consultorio: frase pequeña", max: 40, placeholder: "Nuestro espacio", ayuda: "El título grande de esta parte se cambia en «Fotos y equipo»." },
          { tipo: "texto", ruta: "titulos.navCons", etiqueta: "Fotos del consultorio: nombre en el menú de arriba", max: 24, placeholder: "Consultorio", ayuda: "El menú de arriba se ve en la computadora. Ej: «La oficina»." },
          { tipo: "area", ruta: "titulos.consSub", etiqueta: "Fotos del consultorio: texto debajo", max: 160, filas: 2, placeholder: "Un espacio cómodo, limpio y con equipos modernos. Toca una foto para verla en grande." },
          { tipo: "texto", ruta: "titulos.equipoEtiqueta", etiqueta: "Equipo: frase pequeña", max: 40, placeholder: "Nuestro equipo" },
          { tipo: "texto", ruta: "titulos.equipo", etiqueta: "Equipo: título", max: 70, placeholder: "Profesionales que te escuchan" },
          { tipo: "texto", ruta: "titulos.opEtiqueta", etiqueta: "Opiniones: frase pequeña", max: 40, placeholder: "Opiniones" },
          { tipo: "texto", ruta: "titulos.op", etiqueta: "Opiniones: título", max: 70, placeholder: "Lo que dicen nuestros pacientes", ayuda: "Ej: «Lo que dicen nuestros clientes»." },
          { tipo: "texto", ruta: "titulos.pregEtiqueta", etiqueta: "Preguntas: frase pequeña", max: 40, placeholder: "Preguntas frecuentes" },
          { tipo: "texto", ruta: "titulos.preg", etiqueta: "Preguntas: título", max: 70, placeholder: "Resolvemos tus dudas" },
          { tipo: "texto", ruta: "titulos.llamado", etiqueta: "Cuadro de agendar: título", max: 70, placeholder: "¿Agendamos tu próxima cita?" },
          { tipo: "area", ruta: "titulos.llamadoSub", etiqueta: "Cuadro de agendar: texto", max: 160, filas: 2, placeholder: "Elige el día y la hora. Te confirmamos por WhatsApp." },
          { tipo: "texto", ruta: "titulos.contacto", etiqueta: "Horario y dirección: título", max: 50, placeholder: "El consultorio", ayuda: "Ej: «La agencia», «Nuestra oficina»." },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "tratamientos", nombre: "Tratamientos", fija: true },
      { id: "consultorio", nombre: "Conoce el consultorio" },
      { id: "equipo", nombre: "El equipo" },
      { id: "opiniones", nombre: "Lo que dicen los pacientes" },
      { id: "preguntas", nombre: "Preguntas" },
      { id: "llamado", nombre: "¿Agendamos tu próxima cita?", sel: "main > div.envoltura" },
      { id: "contacto", nombre: "El consultorio" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.etiqueta", etiqueta: "Frase pequeña sobre el nombre", max: 40, placeholder: "Ej: Odontología integral" },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en el banner", max: 50, placeholder: "Ej: Primera consulta con 20% de descuento", ayuda: "Una frase corta en una pastilla. Déjala vacía para quitarla." },
      { tipo: "interruptor", ruta: "portada.cambiar", etiqueta: "Las fotos del banner cambian solas" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Sonrisas sanas, atención de confianza",
      descripcion: "Odontología general, estética y ortodoncia con equipos modernos. Agenda tu cita en línea y te confirmamos por WhatsApp.",
      direccion: "Av. Principal, Centro Profesional, piso 2, consultorio 4",
      horario: { 0: null, 1: ["08:00", "18:00"], 2: ["08:00", "18:00"], 3: ["08:00", "18:00"], 4: ["08:00", "18:00"], 5: ["08:00", "17:00"], 6: ["08:00", "12:00"] },
    },
    pedidos: { tipos: ["llevar"] },
    pagos: [
      { id: "pagomovil", nombre: "Pago Móvil", datos: [["Banco", ""], ["Teléfono", ""], ["Cédula", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: true },
      { id: "efectivo", nombre: "Efectivo", datos: [], nota: "Dólares o bolívares.", delivery: true, local: true, bs: false },
      { id: "zelle", nombre: "Zelle", datos: [["Correo", ""], ["Titular", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: false },
      { id: "punto", nombre: "Punto de venta", datos: [], nota: "Tarjeta de débito o crédito en el consultorio.", delivery: true, local: true, bs: true },
    ],
    animaciones: { portada: "ninguna", productos: "subir", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: {
      etiqueta: "Odontología integral", nota: "Primera consulta con 20% de descuento", cambiar: true,
      fotos: [foto("sala"), foto("recepcion"), foto("sonrisa")],
      datos: [["+12", "años de experiencia"], ["+4.000", "pacientes atendidos"], ["Lun a Sáb", "con cita previa"]],
    },
    consultorio: { titulo: "Conoce el consultorio", fotos: ["recepcion", "espera", "sala", "rayos", "equipos", "esterilizacion"].map(foto) },
    equipo: {
      doctores: [
        { id: "dr-1", nombre: "Dra. Andrea Rivas", cargo: "Odontóloga general y estética", credenciales: "UCV · COV 12.345", foto: IMG + "equipo/doctora-g.webp",
          desc: "Más de 12 años cuidando sonrisas. Especialista en estética dental, blanqueamientos y carillas." },
        { id: "dr-2", nombre: "Dr. Luis Méndez", cargo: "Ortodoncista", credenciales: "LUZ · Especialista en Ortodoncia", foto: IMG + "equipo/doctor-g.webp",
          desc: "Brackets metálicos, estéticos y alineadores. Tratamientos para niños, jóvenes y adultos." },
      ],
    },
    citas: { activa: true, intervalo: 30, anticipacion: 2, dias: 21, descansoDesde: "12:00", descansoHasta: "14:00", cedula: true,
      nota: "Te confirmamos la cita por WhatsApp. Llega 10 minutos antes y trae tus radiografías si las tienes." },
    presupuesto: { activo: true, nota: "Precios referenciales. El presupuesto final se confirma después de la evaluación.", financiamiento: "Ortodoncia e implantes con inicial y cuotas mensuales." },
    catalogo: {
      categorias: [
        { id: "general", nombre: "General" },
        { id: "estetica", nombre: "Estética" },
        { id: "ortodoncia", nombre: "Ortodoncia" },
        { id: "especialidades", nombre: "Especialidades" },
      ],
      productos: [
        trat("t1", "general", "Consulta y evaluación", "diente", 15, { duracion: 30, destacado: true, desc: "Revisión completa, diagnóstico y plan de tratamiento a tu medida." }),
        trat("t2", "general", "Limpieza dental", "limpieza", 30, { duracion: 45, destacado: true, desc: "Profilaxis con ultrasonido, pulido y flúor. Recomendada cada 6 meses." }),
        trat("t3", "general", "Resina (empaste)", "resina", 35, { desde: true, unidad: "por pieza", duracion: 45, desc: "Restauración del color del diente para caries pequeñas y medianas." }),
        trat("t4", "general", "Extracción simple", "extraccion", 30, { desde: true, unidad: "por pieza", duracion: 30, desc: "Con anestesia local y todas las indicaciones para tu recuperación." }),
        trat("t5", "general", "Radiografía panorámica", "radiografia", 25, { duracion: 15, desc: "Vista completa de dientes, raíces y maxilares." }),
        trat("t6", "general", "Odontopediatría", "ninos", 20, { duracion: 30, desc: "Consulta para los más pequeños, con paciencia y cariño." }),
        trat("t7", "estetica", "Blanqueamiento en consultorio", "brillo", 180, { duracion: 60, destacado: true, desc: "Hasta varios tonos más blanco en una sesión, con protección de encías." }),
        trat("t8", "estetica", "Carillas de resina", "brillo", 80, { desde: true, unidad: "por pieza", duracion: 60, desc: "Corrigen forma, color y pequeñas separaciones." }),
        trat("t9", "estetica", "Diseño de sonrisa", "escudo", 50, { duracion: 45, desc: "Estudio con fotos y simulación de cómo quedaría tu sonrisa." }),
        trat("t10", "ortodoncia", "Brackets metálicos", "brackets", 350, { desde: true, unidad: "inicial", duracion: 60, desc: "Instalación de brackets. Incluye estudio y plan de tratamiento." }),
        trat("t11", "ortodoncia", "Control de ortodoncia", "brackets", 40, { unidad: "mensual", duracion: 30, desc: "Ajuste mensual de tus brackets." }),
        trat("t12", "ortodoncia", "Alineadores transparentes", "escudo", 900, { desde: true, duracion: 45, desc: "Casi invisibles y removibles. Primero hacemos una evaluación." }),
        trat("t13", "especialidades", "Endodoncia", "conducto", 150, { desde: true, unidad: "por pieza", duracion: 90, desc: "Tratamiento de conducto para salvar el diente y quitar el dolor." }),
        trat("t14", "especialidades", "Implante dental", "implante", 900, { desde: true, unidad: "por pieza", duracion: 90, desc: "Reemplaza un diente perdido de forma fija y natural." }),
        trat("t15", "especialidades", "Corona de porcelana", "corona", 250, { desde: true, unidad: "por pieza", duracion: 60, desc: "Protege y devuelve la forma a un diente muy dañado." }),
        trat("t16", "especialidades", "Prótesis dental", "protesis", 300, { desde: true, duracion: 60, desc: "Fija o removible, a la medida de tu boca." }),
      ],
    },
    opiniones: [
      { id: "op-1", nombre: "María G.", desc: "Excelente atención. Me explicaron todo con paciencia y el blanqueamiento quedó bellísimo. El consultorio es impecable.", estrellas: 5, tratamiento: "Blanqueamiento" },
      { id: "op-2", nombre: "José R.", desc: "Llevé a mis dos hijos y salieron felices. Muy puntuales con la cita y súper amables.", estrellas: 5, tratamiento: "Odontopediatría" },
      { id: "op-3", nombre: "Carolina P.", desc: "Terminé mi ortodoncia y no puedo dejar de sonreír. Me dieron facilidades de pago.", estrellas: 5, tratamiento: "Ortodoncia" },
    ],
    preguntas: [
      { id: "pr-1", nombre: "¿Cómo agendo una cita?", desc: "Toca «Agendar cita», elige el tratamiento, el día y la hora, y envíanos la solicitud por WhatsApp. Te respondemos para confirmarla." },
      { id: "pr-2", nombre: "¿El presupuesto en línea es el precio final?", desc: "Es una referencia. El precio final lo confirmamos en la consulta de evaluación, según lo que necesite cada paciente." },
      { id: "pr-3", nombre: "¿Atienden urgencias?", desc: "Sí. Escríbenos por WhatsApp y te damos la primera hora disponible." },
      { id: "pr-4", nombre: "¿Qué formas de pago aceptan?", desc: "Pago Móvil, efectivo, Zelle y punto de venta. Para tratamientos largos tenemos planes de pago." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).consultorio = P;
})();
