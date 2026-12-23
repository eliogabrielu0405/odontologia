/* Plantilla Lavandería («Vidriera del local»): la página es la vidriera de la lavandería vista desde la acera.
   Arriba el toldo a rayas y el vidrio con el logo pintado en grande, letras de vinil y calcomanías de precio;
   adentro, las máquinas en fila (lavadora pequeña, grande, súper lavadora para edredones y secadora) con
   cuánta ropa cabe, el lavado con servicio por kilo y por pieza, la calculadora «¿Cuántas máquinas necesito?»,
   fotos del local, dónde queda y preguntas. El cliente arma su pedido y lo manda por WhatsApp.
   Aquí están los datos de fábrica, los colores de vidrio y lo que el dueño edita desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/lavanderia/img/";
  const f = (n) => IMG + n + "-g.webp";

  const TIPOS = [
    { id: "lavadora", nombre: "Lavadora" },
    { id: "super", nombre: "Súper lavadora (edredones)" },
    { id: "secadora", nombre: "Secadora" },
  ];
  const nombreMaquina = (m) => (m && String(m.nombre || "").trim()) || "Máquina";

  // Los colores del vidrio: cambia el vidrio; el toldo, el vinil y la calcomanía se quedan
  const vidrio = (v, hondo) => ({ "--vidrio": v, "--vidrio-hondo": hondo, "--accion": v });

  const P = {
    id: "lavanderia",
    nombre: "Lavandería",
    rubro: "Lavanderías de autoservicio y por kilo",
    descripcion: "Tu lavandería como una vidriera: el logo en grande, tus máquinas con cuánta ropa cabe y su precio, el lavado con servicio por kilo y una calculadora que le dice al cliente cuántas máquinas necesita. Te piden por WhatsApp.",
    ideal: "Lavanderías de autoservicio, lavado por kilo, tintorerías y lavado de edredones",
    puntos: ["Máquinas con su capacidad: «12 franelas o 6 pantalones»", "Lavado con servicio por kilo y por pieza", "Calculadora: cuántas máquinas necesita el cliente", "Fotos del local, mapa y horario"],
    mascotas: ["lavadora", "estrella", "sol"], // las que salen primero en el panel
    mascota: "",
    sinTipos: true,
    vitrina: false, // la vidriera ya es la portada
    tipoNegocio: "DryCleaningOrLaundry",
    nombreDemo: "Lavandería Burbujas",
    vistaPrevia: "/t/lavanderia/vista.webp",
    varFuente: "--f-titulos",
    botones: ".agregar, .enviar, .seguir, .ver, .calc-agregar, .btn-wa, .btn-ver, .kilo-agregar",
    vistas: [],
    galeria: ["local", "servicio", "carga", "doblado", "pasillo", "rincon", "colores", "entrega", "ropa"].map((n) => ({ src: f(n), nombre: n })),
    tipos: TIPOS,
    textosPanel: {
      pedidos: "Mis pedidos", pedidosIntro: "Los pedidos de lavado que te mandan desde tu página.",
      whatsapp: "WhatsApp que recibe los pedidos", pasoCatalogo: "Pon tus máquinas con su precio y tu lavado por kilo",
      avisoCerrado: "Puedes mandar tu pedido y te respondemos apenas abramos.",
      boton: "Mira nuestros precios", escanea: "Escanea y pide tu lavado", compartir: "Mira los precios de nuestra lavandería:", frase: "Elige tu máquina o el lavado por kilo y pide por WhatsApp.",
    },
    temas: [
      { id: "petroleo", nombre: "Vidrio verde petróleo", muestra: ["#0E3A3D", "#F3F6F5", "#FFD447"], modo: "light" },
      { id: "azul", nombre: "Vidrio azul noche", muestra: ["#13284A", "#F2F5F9", "#FFD447"], modo: "light",
        vars: Object.assign(vidrio("#13284A", "#0A1830"), { "--azulejo": "#F2F5F9", "--junta": "#D6DEE9" }) },
      { id: "vinotinto", nombre: "Vidrio vinotinto", muestra: ["#4A1626", "#F7F3F3", "#FFD447"], modo: "light",
        vars: Object.assign(vidrio("#4A1626", "#2E0C17"), { "--azulejo": "#F7F3F3", "--junta": "#E6D9DB" }) },
      { id: "grafito", nombre: "Vidrio grafito", muestra: ["#23272B", "#F4F4F2", "#FFD447"], modo: "light",
        vars: Object.assign(vidrio("#23272B", "#141618"), { "--azulejo": "#F4F4F2", "--junta": "#DDDDD8" }) },
      { id: "noche", nombre: "Noche (oscuro)", muestra: ["#0B2E31", "#0E1819", "#FFD447"], modo: "dark",
        vars: {
          "--vidrio": "#0B2E31", "--vidrio-hondo": "#061D1F", "--azulejo": "#0E1819", "--junta": "#1C2B2C", "--papel": "#142224",
          "--tinta": "#E7F0EF", "--gris": "#A7BAB8", "--regla": "#2A3C3E", "--accion": "#FFD447", "--sobre-accion": "#1A1400",
          "--agua": "#6FC3CE", "--puerta": "#1D3A3E", "--puerta-2": "#2C5459",
        } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        // El vidrio: un color claro se oscurece hasta que el vinil blanco se lea encima
        let t = c.principal;
        for (let i = 0; i < 12 && col.luz(t) > 0.1; i++) t = col.mezclar(t, "#000000", 0.18);
        v["--vidrio"] = t;
        v["--vidrio-hondo"] = col.mezclar(t, "#000000", 0.35);
        v["--accion"] = t;
        v["--sobre-accion"] = col.sobre(t);
      }
      if (c.acento) {
        // La calcomanía: siempre clara, con letra oscura encima
        let a = c.acento;
        for (let i = 0; i < 12 && col.luz(a) < 0.5; i++) a = col.mezclar(a, "#ffffff", 0.16);
        v["--calco"] = a;
        v["--sobre-calco"] = col.sobre(a);
      }
      if (c.fondo) {
        if (col.luz(c.fondo) < 0.25) {
          const h = c.fondo;
          Object.assign(v, { "--azulejo": h, "--junta": col.mezclar(h, "#ffffff", 0.08), "--papel": col.mezclar(h, "#ffffff", 0.06),
            "--tinta": "#EAF2F1", "--gris": "#ABBDBB", "--regla": col.mezclar(h, "#ffffff", 0.18), "--puerta": col.mezclar(h, "#ffffff", 0.1), "--puerta-2": col.mezclar(h, "#ffffff", 0.2) });
        } else {
          let h = c.fondo;
          for (let i = 0; i < 12 && col.luz(h) < 0.82; i++) h = col.mezclar(h, "#ffffff", 0.22);
          Object.assign(v, { "--azulejo": h, "--junta": col.mezclar(h, "#000000", 0.09), "--papel": col.mezclar(h, "#ffffff", 0.7) });
        }
      }
      return v;
    },
    agotados: [
      { ruta: "maquinas", titulo: "Máquinas fuera de servicio", nombreDe: nombreMaquina, ayuda: "Enciende la máquina que está dañada o en mantenimiento. En la página sale con «Fuera de servicio» y no se puede pedir." },
      { ruta: "piezas", titulo: "Lavado por pieza" },
    ],
    secciones: [
      {
        id: "maquinas", titulo: "Máquinas", intro: "Las máquinas de autoservicio: el cliente lava él mismo y paga por ciclo. Cada una sale como el frente de una lavadora con cuánta ropa le cabe y su precio.",
        campos: [
          { tipo: "lista", ruta: "maquinas", etiqueta: "Tus máquinas", item: "máquina", tituloDe: nombreMaquina, precio: "precio", prefijoId: "m", maximo: 12,
            nuevo: { tipo: "lavadora", nombre: "Lavadora", franelas: 12, edredones: 0, capacidad: "", precio: 0, minutos: 40, nota: "", destacado: false, agotado: false },
            campos: [
              { tipo: "selector", clave: "tipo", etiqueta: "Tipo de máquina", opciones: TIPOS },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Lavadora grande" },
              { tipo: "numero", clave: "franelas", etiqueta: "¿Cuántas franelas le caben?", min: 0, max: 200, ayuda: "Con esto la página calcula sola cuántos pantalones o toallas caben y cuántas máquinas necesita el cliente. Déjalo en 0 en la secadora si no quieres mostrarlo." },
              { tipo: "numero", clave: "edredones", etiqueta: "¿Cuántos edredones matrimoniales le caben?", min: 0, max: 10, ayuda: "Solo para la súper lavadora. Déjalo en 0 en las demás." },
              { tipo: "texto", clave: "capacidad", etiqueta: "Capacidad con tus palabras (opcional)", max: 60, placeholder: "Ej: 12 franelas o 6 pantalones", ayuda: "Si lo dejas vacío, se escribe solo con los números de arriba." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio por ciclo" },
              { tipo: "numero", clave: "minutos", etiqueta: "Minutos que dura el ciclo", min: 0, max: 240, sufijo: "min" },
              { tipo: "texto", clave: "nota", etiqueta: "Nota (opcional)", max: 80, placeholder: "Ej: Agua caliente o fría" },
              { tipo: "interruptor", clave: "destacado", etiqueta: "La más pedida", ayuda: "Sale con una calcomanía «La más pedida»." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Fuera de servicio", ayuda: "Sigue a la vista, pero no se puede pedir." },
            ] },
          { tipo: "lista", ruta: "prendas", etiqueta: "Calculadora: cuánto cabe", item: "prenda", titulo: "nombre", prefijoId: "pr", maximo: 8,
            ayuda: "Las prendas de la calculadora «¿Cuántas máquinas necesito?». Di cuántas caben en tu lavadora más pequeña (una carga).",
            nuevo: { nombre: "Prenda", porCarga: 12, kilos: 0.3 },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Prenda", max: 24, requerido: true, placeholder: "Ej: Franelas" },
              { tipo: "numero", clave: "porCarga", etiqueta: "¿Cuántas caben en una carga?", min: 1, max: 100, ayuda: "En tu lavadora más pequeña. Ej: 12 franelas, 6 pantalones, 4 toallas grandes." },
              { tipo: "numero", clave: "kilos", etiqueta: "Peso aproximado de una (kilos)", decimal: true, min: 0, max: 10, ayuda: "Para calcular el lavado por kilo. Ej: una franela pesa 0,2 kg." },
            ] },
          { tipo: "lista", ruta: "extras", etiqueta: "Extras", item: "extra", titulo: "nombre", precio: "precio", prefijoId: "x", maximo: 10,
            ayuda: "Lo que el cliente puede sumar: jabón, suavizante, cloro, bolsa…",
            nuevo: { nombre: "Extra nuevo", precio: 0, por: "carga" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Jabón" },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "selector", clave: "por", etiqueta: "Se cobra", opciones: [{ id: "carga", nombre: "Por cada lavada" }, { id: "pedido", nombre: "Una vez por pedido" }] },
            ] },
        ],
      },
      {
        id: "servicio", titulo: "Lavado con servicio", intro: "Cuando el cliente deja la ropa y ustedes la lavan, la secan y la doblan. Se cobra por kilo y, si quieres, también por pieza (edredones, cobijas, planchado).",
        campos: [
          { tipo: "interruptor", ruta: "servicio.activo", etiqueta: "Ofrecer lavado con servicio", ayuda: "Si lo apagas, en la página solo salen las máquinas de autoservicio." },
          { tipo: "dinero", ruta: "servicio.precioKilo", etiqueta: "Precio por kilo" },
          { tipo: "numero", ruta: "servicio.minimo", etiqueta: "Mínimo de kilos", min: 0, max: 50, sufijo: "kg", ayuda: "Ponlo en 0 si no hay mínimo." },
          { tipo: "texto", ruta: "servicio.tiempo", etiqueta: "Cuándo está lista", max: 40, placeholder: "Ej: Lista en 24 horas" },
          { tipo: "etiquetas", ruta: "servicio.incluye", etiqueta: "Incluye", max: 6, largo: 30, placeholder: "Ej: Doblado" },
          { tipo: "area", ruta: "servicio.texto", etiqueta: "Texto (opcional)", max: 200, placeholder: "Ej: Tráela en una bolsa, la pesamos delante de ti." },
          { tipo: "lista", ruta: "piezas", etiqueta: "Lavado por pieza", item: "pieza", titulo: "nombre", precio: "precio", prefijoId: "pz", maximo: 16,
            nuevo: { nombre: "Pieza nueva", precio: 0, nota: "", agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Pieza", max: 40, requerido: true, placeholder: "Ej: Edredón matrimonial" },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio por pieza" },
              { tipo: "texto", clave: "nota", etiqueta: "Nota (opcional)", max: 60, placeholder: "Ej: Listo en 48 horas" },
              { tipo: "interruptor", clave: "agotado", etiqueta: "No disponible por ahora" },
            ] },
          { tipo: "interruptor", ruta: "domicilio.activo", etiqueta: "Buscamos y llevamos la ropa", ayuda: "El cliente puede pedir que le busquen la ropa en su casa." },
          { tipo: "dinero", ruta: "domicilio.precio", etiqueta: "Precio de buscar y llevar", ayuda: "Ponlo en 0 si es gratis." },
          { tipo: "texto", ruta: "domicilio.texto", etiqueta: "Zona (opcional)", max: 80, placeholder: "Ej: Solo en la zona centro" },
        ],
      },
      {
        id: "local", titulo: "El local", grupo: "pagina", intro: "Las fotos de tu lavandería y las preguntas de siempre.",
        campos: [
          { tipo: "fotos", ruta: "local.fotos", etiqueta: "Fotos del local", max: 1600, maximo: 8, ayuda: "Hasta 8: la entrada, las máquinas, la zona de doblado. Mejor horizontales." },
          { tipo: "lista", ruta: "preguntas", etiqueta: "Preguntas frecuentes", item: "pregunta", titulo: "nombre", prefijoId: "q", maximo: 12,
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
      { id: "maquinas", nombre: "Máquinas de autoservicio", fija: true },
      { id: "calculadora", nombre: "¿Cuántas máquinas necesito?" },
      { id: "servicio", nombre: "Lavado con servicio" },
      { id: "como", nombre: "Cómo funciona" },
      { id: "fotos", nombre: "Fotos del local" },
      { id: "preguntas", nombre: "Preguntas frecuentes" },
      { id: "info", nombre: "Dónde estamos", fija: true },
    ],
    apariencia: [
      { tipo: "foto", ruta: "portada.foto", etiqueta: "Foto detrás del vidrio", max: 1600, cubre: true, galeria: true, ayuda: "Una foto de adentro de tu local. Se ve detrás del vidrio, oscurecida para que se lea el nombre." },
      { tipo: "etiquetas", ruta: "portada.letreros", etiqueta: "Letreros del vidrio", max: 3, largo: 32, placeholder: "Ej: Autoservicio", ayuda: "Hasta 3 renglones cortos, como las letras de vinil de una vidriera." },
      { tipo: "texto", ruta: "portada.texto", etiqueta: "Texto debajo del nombre", max: 120, placeholder: "Lava, seca y listo…" },
    ],
  };
  P.nombreMaquina = nombreMaquina;

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Lavandería de autoservicio",
      descripcion: "Lavadoras pequeñas y grandes, súper lavadora para edredones y secadoras. También te la lavamos por kilo. Pide por WhatsApp.",
      direccion: "Av. Principal, local 3, al lado de la farmacia",
      horario: { 0: ["08:00", "14:00"], 1: ["07:00", "19:00"], 2: ["07:00", "19:00"], 3: ["07:00", "19:00"], 4: ["07:00", "19:00"], 5: ["07:00", "19:00"], 6: ["07:00", "19:00"] },
    },
    pedidos: { tipos: ["llevar", "delivery"], delivery: 0 },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { foto: f("local"), letreros: ["Autoservicio", "Lavado por kilo", "Edredones y cobijas"], texto: "Lava, seca y llévatela doblada. Máquinas grandes para toda la ropa de la semana." },
    maquinas: [
      { id: "m1", tipo: "lavadora", nombre: "Lavadora pequeña", franelas: 12, edredones: 0, capacidad: "", precio: 3, minutos: 35, nota: "Agua fría o tibia", destacado: false, agotado: false },
      { id: "m2", tipo: "lavadora", nombre: "Lavadora grande", franelas: 24, edredones: 0, capacidad: "", precio: 5, minutos: 40, nota: "Para la ropa de toda la semana", destacado: true, agotado: false },
      { id: "m3", tipo: "super", nombre: "Súper lavadora", franelas: 40, edredones: 2, capacidad: "", precio: 8, minutos: 50, nota: "Edredones, cobijas y cortinas", destacado: false, agotado: false },
      { id: "m4", tipo: "secadora", nombre: "Secadora", franelas: 24, edredones: 0, capacidad: "", precio: 3, minutos: 30, nota: "Seca la carga de una lavadora grande", destacado: false, agotado: false },
    ],
    prendas: [
      { id: "pr1", nombre: "Franelas", porCarga: 12, kilos: 0.2 },
      { id: "pr2", nombre: "Pantalones", porCarga: 6, kilos: 0.6 },
      { id: "pr3", nombre: "Toallas grandes", porCarga: 4, kilos: 0.7 },
      { id: "pr4", nombre: "Sábanas", porCarga: 4, kilos: 0.6 },
    ],
    extras: [
      { id: "x1", nombre: "Jabón", precio: 0.5, por: "carga" },
      { id: "x2", nombre: "Suavizante", precio: 0.5, por: "carga" },
      { id: "x3", nombre: "Bolsa para llevar", precio: 0.3, por: "pedido" },
    ],
    servicio: { activo: true, precioKilo: 1.5, minimo: 3, tiempo: "Lista en 24 horas", incluye: ["Lavado", "Secado", "Doblado", "Jabón y suavizante"], texto: "Tráela en una bolsa: la pesamos delante de ti y te avisamos por WhatsApp cuando esté lista." },
    piezas: [
      { id: "pz1", nombre: "Edredón matrimonial", precio: 10, nota: "Listo en 48 horas", agotado: false },
      { id: "pz2", nombre: "Edredón king", precio: 12, nota: "Listo en 48 horas", agotado: false },
      { id: "pz3", nombre: "Cobija", precio: 6, nota: "", agotado: false },
      { id: "pz4", nombre: "Planchado de camisa", precio: 1, nota: "", agotado: false },
    ],
    domicilio: { activo: true, precio: 2, texto: "En la zona y sus alrededores" },
    local: { fotos: [f("servicio"), f("doblado"), f("carga"), f("pasillo"), f("entrega")] },
    preguntas: [
      { id: "q1", nombre: "¿Tengo que traer jabón?", desc: "No hace falta. Aquí lo vendemos por carga, o puedes traer el tuyo." },
      { id: "q2", nombre: "¿Cuánto tarda una lavada?", desc: "Entre 35 y 50 minutos según la máquina, y unos 30 minutos más en la secadora. Puedes esperar aquí o ir y volver." },
      { id: "q3", nombre: "¿Lavan edredones?", desc: "Sí. La súper lavadora es para edredones y cobijas, o te lo lavamos nosotros por pieza." },
      { id: "q4", nombre: "¿Cómo funciona el lavado por kilo?", desc: "Dejas la ropa, la pesamos delante de ti y te la entregamos lavada, seca y doblada. Te avisamos por WhatsApp cuando esté lista." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).lavanderia = P;
})();
