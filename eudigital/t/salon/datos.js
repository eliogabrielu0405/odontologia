/* Plantilla Salón de belleza: la agenda de recepción de un salón completo. Arriba, la tapa fucsia con el
   nombre en relieve; debajo, la página de hoy con una columna por estilista y sus horas libres escritas a
   mano; al lado, la lista de precios con una pestaña de color por área (peluquería, color, uñas, cejas,
   faciales, maquillaje y paquetes). La clienta elige varios servicios, con quién (solo salen quienes hacen
   lo que eligió) y la hora. Aquí están los datos de fábrica, los temas y lo que el dueño edita en su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/salon/img/";
  const foto = (carpeta, n) => IMG + carpeta + "/" + n + "-g.webp";
  const DIAS = [{ id: "1", nombre: "Lun" }, { id: "2", nombre: "Mar" }, { id: "3", nombre: "Mié" }, { id: "4", nombre: "Jue" }, { id: "5", nombre: "Vie" }, { id: "6", nombre: "Sáb" }, { id: "0", nombre: "Dom" }];
  const HORAS = [{ id: "", nombre: "Sin descanso" }].concat(Array.from({ length: 35 }, (_, i) => {
    const m = 5 * 60 + i * 30, hh = Math.floor(m / 60), mm = m % 60;
    const id = String(hh).padStart(2, "0") + ":" + String(mm).padStart(2, "0");
    return { id, nombre: (hh % 12 || 12) + (mm ? ":" + mm : "") + (hh >= 12 ? " pm" : " am") };
  }));
  const serv = (id, cat, nombre, precio, duracion, extra) => Object.assign({
    id, cat, nombre, precio, duracion, desde: false, desc: "", destacado: false,
  }, extra || {});
  const trabajo = (id, n, nombre, area) => ({ id, nombre, area, foto: foto("trabajos", n) });

  const P = {
    id: "salon",
    nombre: "Salón de belleza",
    rubro: "Salón de belleza",
    descripcion: "La agenda de recepción de tu salón en el teléfono: las horas libres de hoy de cada estilista, tu lista de precios con una pestaña de color por área y la reserva de varios servicios a la vez, solo con quien hace lo que tu clienta eligió. La cita te llega por WhatsApp.",
    ideal: "Salones de belleza, peluquerías y spas con varias áreas",
    puntos: ["Las horas libres de hoy de cada estilista, a la vista", "Lista de precios con una pestaña de color por área", "Al reservar solo sale quien hace lo que eligió tu clienta", "Abono para apartar la hora, si tú lo pides"],
    mascotas: ["espejo", "labial", "estrella"], // las que salen primero en el panel
    mascota: "",
    sinPromos: true,
    sinTipos: true,
    agenda: true, // la página aparta las horas y el dueño las ve en «Agenda»
    tipoNegocio: "BeautySalon", // para Google (schema.org)
    textosPanel: {
      pedidos: "Estadísticas", pedidosIntro: "Cuántas reservas te mandan desde tu página y los servicios más pedidos.",
      whatsapp: "WhatsApp que recibe las reservas", cerrado: "Hoy no atendemos", pasoCatalogo: "Pon tus áreas, servicios y precios",
      avisoCerrado: "Puedes reservar tu cita y te respondemos apenas abramos.",
      boton: "Reserva tu cita por WhatsApp", escanea: "Escanea y reserva tu cita", compartir: "Reserva tu cita en el salón aquí:", frase: "Elige tus servicios, con quién y a qué hora, y aparta tu cita en línea.",
    },
    nombreDemo: "Carolina Salón & Spa",
    vistaPrevia: "/t/salon/vista.webp",
    varFuente: "--f-titulos",
    botones: ".boton:not(.wa-ico)", // los botones de texto que cambian con «Forma de los botones»
    vitrina: false, // sin «Fotos de portada»: ya tiene su propio banner de fotos
    galeria: ["recepcion", "sillon", "salon"].map((n) => ({ src: foto("portada", n), nombre: "portada " + n }))
      .concat(["peluqueria", "color", "unas", "cejas", "faciales", "maquillaje", "pies"].map((n) => ({ src: foto("areas", n), nombre: "área " + n })))
      .concat(["balayage", "corte", "ondas", "secado", "tinte", "pestanas", "facial", "pedicura"].map((n) => ({ src: foto("trabajos", n), nombre: "trabajo " + n })))
      .concat(["sala", "entrada", "recepcion", "espejos", "sillon", "tocador"].map((n) => ({ src: foto("local", n), nombre: "salón " + n })))
      .concat(["carolina", "gabriela", "jose"].map((n) => ({ src: foto("equipo", n), nombre: n }))),
    temas: [
      { id: "fucsia", nombre: "Fucsia", muestra: ["#C2185B", "#FFFFFF", "#1F3A8A"], modo: "light" },
      { id: "turquesa", nombre: "Turquesa", muestra: ["#0E6B70", "#FFFFFF", "#E8B84A"], modo: "light",
        vars: { "--tapa": "#0E6B70", "--tapa-honda": "#094C50", "--sobre-tapa": "#EFFFFD", "--sobre-tapa-2": "#C4E9E5",
          "--mesa": "#EEF6F5", "--mesa-2": "#DCECEA", "--linea": "#CCE0DD", "--tinta": "#10292A", "--tinta-2": "#44605F",
          "--rotulador": "#0B6166", "--boton": "#0E6B70", "--boton-hondo": "#0A5559", "--sobre-boton": "#FFFFFF", "--hoja-2": "#F3FAF9",
          "--cinta": "#E8B84A", "--sobre-cinta": "#2B1E05", "--sombra-c": "rgba(9,60,62,.22)", "--borde-ui": "#7A9293" } },
      { id: "vino", nombre: "Vino", muestra: ["#6E1531", "#FFFFFF", "#C9A25C"], modo: "light",
        vars: { "--tapa": "#6E1531", "--tapa-honda": "#4E0D22", "--sobre-tapa": "#FFF0F2", "--sobre-tapa-2": "#F2C9D2",
          "--mesa": "#F8F1EF", "--mesa-2": "#EFE2DE", "--linea": "#E5D3CF", "--tinta": "#2B1118", "--tinta-2": "#6A4B52",
          "--rotulador": "#8A1C3E", "--boton": "#6E1531", "--boton-hondo": "#5A1028", "--sobre-boton": "#FFFFFF", "--hoja-2": "#FCF6F5",
          "--cinta": "#C9A25C", "--sobre-cinta": "#2B1E05", "--sombra-c": "rgba(70,14,32,.24)", "--borde-ui": "#9C8589" } },
      { id: "noche", nombre: "Noche", muestra: ["#241119", "#E7C77A", "#FF8FB8"], modo: "dark",
        vars: { "--tapa": "#241119", "--tapa-honda": "#170A10", "--sobre-tapa": "#F3DDA6", "--sobre-tapa-2": "#D9C29A",
          "--mesa": "#120D10", "--mesa-2": "#1A1317", "--linea": "#3A2C33", "--tinta": "#F7EEF2", "--tinta-2": "#CDB8C2",
          "--hoja": "#1E171A", "--hoja-2": "#261D21", "--renglon": "#3B4866", "--margen": "#8A3C46", "--sobre-hoja": "#F4EBEF", "--sobre-hoja-2": "#C9B6BF", "--linea-hoja": "#3A2E33",
          "--boligrafo": "#A9C1FF", "--rotulador": "#FF8FB8", "--boton": "#F48FB1", "--boton-hondo": "#F7A8C3", "--sobre-boton": "#2A0A18",
          "--cinta": "#E7C77A", "--sobre-cinta": "#2B1E05", "--sombra-c": "rgba(0,0,0,.55)", "--lapiz": "#A99DA3", "--borde-ui": "#7A6871" } },
      { id: "champana", nombre: "Champaña", muestra: ["#7A5A24",  "#FFFFFF",  "#E8D3A8"], modo: "light",
        vars: { "--tapa": "#7A5A24", "--tapa-honda": "#5A4219", "--sobre-tapa": "#FFF8EA", "--sobre-tapa-2": "#EBDDBE", "--mesa": "#FBF7EF", "--mesa-2": "#F2EADA", "--linea": "#E7DCC6", "--tinta": "#2A2010", "--tinta-2": "#685A42", "--rotulador": "#7A5A24", "--boton": "#7A5A24", "--boton-hondo": "#634920", "--sobre-boton": "#FFFFFF", "--hoja-2": "#FDFAF4", "--cinta": "#E8D3A8", "--sobre-cinta": "#2B1E05", "--sombra-c": "rgba(70,50,14,.22)", "--borde-ui": "#9A8D74" } },
      { id: "coral", nombre: "Coral", muestra: ["#B8452E",  "#FFFFFF",  "#5E6B7A"], modo: "light",
        vars: { "--tapa": "#B8452E", "--tapa-honda": "#8E3322", "--sobre-tapa": "#FFF3EF", "--sobre-tapa-2": "#F6D2C8", "--mesa": "#FBF4F1", "--mesa-2": "#F3E5DF", "--linea": "#E9D6CE", "--tinta": "#2A1712", "--tinta-2": "#6A5049", "--rotulador": "#A63C27", "--boton": "#B03F29", "--boton-hondo": "#8E3322", "--sobre-boton": "#FFFFFF", "--hoja-2": "#FDF8F6", "--cinta": "#5E6B7A", "--sobre-cinta": "#FFFFFF", "--sombra-c": "rgba(90,30,18,.22)", "--borde-ui": "#9C8780" } },
      { id: "esmeralda", nombre: "Esmeralda", muestra: ["#0F241D",  "#E3C27A",  "#5FD3A2"], modo: "dark",
        vars: { "--tapa": "#0F241D", "--tapa-honda": "#081610", "--sobre-tapa": "#F0DCA6", "--sobre-tapa-2": "#D2C29A", "--mesa": "#0B1813", "--mesa-2": "#11211A", "--linea": "#24392F", "--tinta": "#EEF6F1", "--tinta-2": "#B3C8BC", "--hoja": "#13241D", "--hoja-2": "#192D25", "--renglon": "#2F4A5E", "--margen": "#7A4A3C", "--sobre-hoja": "#EEF6F1", "--sobre-hoja-2": "#B3C8BC", "--linea-hoja": "#2A3E35", "--boligrafo": "#A9C1FF", "--rotulador": "#5FD3A2", "--boton": "#5FD3A2", "--boton-hondo": "#82E0B8", "--sobre-boton": "#06140E", "--cinta": "#E3C27A", "--sobre-cinta": "#2B1E05", "--sombra-c": "rgba(0,0,0,.55)", "--lapiz": "#9CADA4", "--borde-ui": "#6E8379" } },
    ],
    // Los colores del dueño: «principal» es la tapa, los botones y la tinta de las horas; «acento», la cinta
    // marcapáginas; «fondo», el escritorio donde está la agenda. La hoja acompaña al escritorio: blanca de día
    // y oscura de noche, como en el tema «Noche». Cada tinta se mide contra lo que tiene debajo.
    colorear(c, col) {
      const v = {};
      const contraste = (a, b) => { const x = col.luz(a), y = col.luz(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const leer = (n, def) => {
        let x = def;
        try { x = getComputedStyle(document.documentElement).getPropertyValue(n).trim() || def; } catch (_) { /* fuera de la página */ }
        return /^#[0-9a-f]{6}$/i.test(x) ? x : def;
      };
      // Oscurece (o aclara, sobre fondo oscuro) un color hasta que se lea a 4.6:1
      const legible = (x, sobre) => {
        const oscura = col.luz(sobre) < 0.35;
        for (let k = 0; k <= 0.8; k += 0.1) { const y = k ? col.mezclar(x, oscura ? "#ffffff" : "#000000", k) : x; if (contraste(y, sobre) >= 4.6) return y; }
        return oscura ? "#FFFFFF" : "#000000";
      };
      let hoja = leer("--hoja", "#FFFFFF"), mesa = leer("--mesa", "#FBF1F4");
      if (c.principal) {
        const sobre = col.sobre(c.principal);
        v["--tapa"] = c.principal; v["--tapa-honda"] = col.mezclar(c.principal, "#000000", 0.3);
        v["--sobre-tapa"] = sobre; v["--sobre-tapa-2"] = col.mezclar(sobre, c.principal, 0.14);
        v["--boton"] = c.principal; v["--sobre-boton"] = sobre; v["--boton-hondo"] = col.mezclar(c.principal, "#000000", 0.16);
      }
      if (c.acento) { v["--cinta"] = c.acento; v["--sobre-cinta"] = col.sobre(c.acento); }
      if (c.fondo) {
        const oscuro = !(col.luz(c.fondo) > 0.35); // el mismo corte que usa EU.aplicarTema para el modo oscuro
        mesa = c.fondo;
        v["--mesa"] = c.fondo;
        v["--mesa-2"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.07 : 0.05);
        v["--linea"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.2 : 0.11);
        v["--tinta"] = oscuro ? "#F7F2F4" : "#22161B";
        v["--tinta-2"] = oscuro ? "#D6C9CF" : "#5C4B53";
        if (oscuro) {
          hoja = col.mezclar(c.fondo, "#ffffff", 0.06);
          Object.assign(v, { "--hoja": hoja, "--hoja-2": col.mezclar(c.fondo, "#ffffff", 0.1), "--linea-hoja": col.mezclar(c.fondo, "#ffffff", 0.17),
            "--renglon": col.mezclar(hoja, "#8FA6E8", 0.3), "--margen": col.mezclar(hoja, "#E36B6B", 0.5),
            "--sobre-hoja": "#F4EEF1", "--sobre-hoja-2": "#C9BEC3", "--boligrafo": "#A9C1FF", "--lapiz": "#A99DA3",
            "--borde-ui": col.mezclar(hoja, "#ffffff", 0.42), "--sombra-c": "rgba(0,0,0,.55)" });
        } else {
          hoja = "#FFFFFF";
          Object.assign(v, { "--hoja": hoja, "--hoja-2": col.mezclar(col.mezclar(c.fondo, "#ffffff", 0.5), "#000000", 0.02),
            "--linea-hoja": col.mezclar(c.fondo, "#000000", 0.08), "--renglon": "#B4C8E8", "--margen": "#E36B6B",
            "--sobre-hoja": "#22161B", "--sobre-hoja-2": "#5C4B53", "--boligrafo": "#1F3A8A", "--lapiz": "#766A70", "--borde-ui": "#8F8489" });
        }
      }
      // El rotulador (horas libres, palomitas, enlaces) se lee sobre la hoja; su gemelo, sobre el escritorio
      if (c.principal || c.fondo) {
        const base = c.principal || leer("--rotulador", "#C2185B");
        v["--rotulador"] = legible(base, hoja);
        v["--rotulador-mesa"] = legible(base, mesa);
      }
      return v;
    },
    secciones: [
      {
        id: "servicios", titulo: "Áreas y servicios", intro: "Cada área es una pestaña de color en tu agenda, con sus servicios y precios.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Áreas (pestañas)", item: "área", titulo: "nombre", muestra: "color", prefijoId: "cat", maximo: 10,
            ayuda: "Cada área es una pestaña de color: Peluquería, Color, Uñas, Cejas…",
            nuevo: { nombre: "Área nueva", color: "#F4A6C0", foto: "", desc: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 24, requerido: true, ayuda: "Corto se lee mejor en la pestaña. Ej: Peluquería." },
              { tipo: "color", clave: "color", etiqueta: "Color de la pestaña", ayuda: "La letra se pone sola en blanco o negro para que se lea." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto del área", max: 1200, galeria: true, ayuda: "Sale al abrir la pestaña. Mejor horizontal." },
              { tipo: "area", clave: "desc", etiqueta: "Qué hacen en esta área", max: 140 },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Servicios", item: "servicio", titulo: "nombre", precio: "precio", prefijoId: "s",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Servicio nuevo", precio: 10, duracion: 45, desde: false, desc: "", destacado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, placeholder: "Ej: Corte de dama" },
              { tipo: "selector", clave: "cat", etiqueta: "Área", opciones: { desde: "catalogo.categorias" } },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "interruptor", clave: "desde", etiqueta: "Es precio «desde»", ayuda: "Para servicios que cambian según el largo del cabello o el diseño. Sale «desde $…»." },
              { tipo: "numero", clave: "duracion", etiqueta: "Cuánto dura", min: 5, max: 480, sufijo: "min", ayuda: "Al reservar se suman las duraciones y solo se ofrecen las horas en que cabe todo." },
              { tipo: "area", clave: "desc", etiqueta: "Qué incluye", max: 160 },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacarlo", ayuda: "Sale con la nota «el más pedido» escrita a mano." },
            ] },
        ],
      },
      {
        id: "fotos", titulo: "Fotos y equipo", intro: "La foto de tu tapa, tus trabajos, tu salón y quién atiende.",
        campos: [
          { tipo: "fotos", ruta: "portada.fotos", etiqueta: "Fotos de la tapa", maximo: 4, max: 1600,
            ayuda: "Salen pegadas en la tapa de tu agenda. Si subes varias, van cambiando solas. Mejor horizontales." },
          { tipo: "texto", ruta: "trabajos.titulo", etiqueta: "Título de tus trabajos", max: 40, placeholder: "Nuestros trabajos" },
          { tipo: "lista", ruta: "trabajos.lista", etiqueta: "Trabajos", item: "trabajo", titulo: "nombre", foto: "foto", prefijoId: "tr", maximo: 24,
            ayuda: "Fotos de cortes, colores, uñas o cejas que hicieron ustedes. Mejor verticales.",
            nuevo: { nombre: "Trabajo nuevo", foto: "", area: "" },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 1200, galeria: true, ayuda: "Sin foto, el trabajo no sale en la página." },
              { tipo: "texto", clave: "nombre", etiqueta: "Qué es", max: 40, requerido: true, placeholder: "Ej: Balayage miel" },
              { tipo: "selector", clave: "area", etiqueta: "Área", opciones: { desde: "catalogo.categorias" }, ayuda: "Sale con el color de esa pestaña." },
            ] },
          { tipo: "fotos", ruta: "local.fotos", etiqueta: "Fotos del salón", maximo: 12, max: 1600, ayuda: "La entrada, la recepción, los puestos, el lavacabezas…" },
          { tipo: "pares", ruta: "portada.datos", etiqueta: "Datos que dan confianza", max: 3, boton: "Agregar dato", placeholderA: "Ej: 12 años", placeholderB: "Ej: arreglando a Valencia",
            ayuda: "Salen como sellos junto a las fotos del salón." },
          { tipo: "lista", ruta: "equipo.personas", etiqueta: "Quién atiende", item: "persona", titulo: "nombre", foto: "foto", sub: "cargo", prefijoId: "p", maximo: 8,
            ayuda: "Cada persona tiene su columna en la página de hoy. Al reservar, solo sale para lo que hace.",
            nuevo: { nombre: "Nombre", cargo: "Estilista", areas: [], instagram: "", desc: "", foto: "", dias: ["1", "2", "3", "4", "5", "6"] },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 800, cubre: true, galeria: true, ayuda: "Una foto de frente, mejor cuadrada." },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, placeholder: "Ej: Carolina" },
              { tipo: "texto", clave: "cargo", etiqueta: "Especialidad", max: 50, placeholder: "Ej: Estilista y colorista" },
              { tipo: "multi", clave: "areas", etiqueta: "Qué hace", opciones: { desde: "catalogo.categorias" },
                ayuda: "Al reservar, solo sale para los servicios de estas áreas. Si no marcas ninguna, sale para todo." },
              { tipo: "multi", clave: "dias", etiqueta: "Días que trabaja", opciones: DIAS, minimo: 1, ayuda: "Si tu clienta la elige, solo ve esos días." },
              { tipo: "texto", clave: "instagram", etiqueta: "Instagram (opcional)", max: 60, usuario: true, placeholder: "Ej: @carolinasalon" },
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
          { tipo: "interruptor", ruta: "citas.foto", etiqueta: "Tu clienta puede subir una foto de referencia", si: { ruta: "citas.activa" },
            ayuda: "Al reservar puede subir una foto del corte, el color o las uñas que quiere. Te llega a tu Agenda junto con la cita; solo la ves tú y se borra sola a los 60 días." },
          { tipo: "area", ruta: "citas.nota", etiqueta: "Nota para tu clienta", max: 200, filas: 2, si: { ruta: "citas.activa" }, placeholder: "Ej: Si vienes a color, no te laves el cabello ese día." },
          { tipo: "grupo", etiqueta: "Abono para apartar", si: { ruta: "citas.activa" },
            campos: [
              { tipo: "interruptor", ruta: "abono.activo", etiqueta: "Pedir abono para apartar la cita", ayuda: "Al reservar, tu clienta ve cuánto abonar y tus datos de pago. Te envía la captura por WhatsApp." },
              { tipo: "selector", ruta: "abono.tipo", etiqueta: "El abono es", si: { ruta: "abono.activo" }, opciones: [{ id: "porcentaje", nombre: "Un porcentaje" }, { id: "monto", nombre: "Un monto fijo" }] },
              { tipo: "numero", ruta: "abono.porcentaje", etiqueta: "Porcentaje del total", min: 5, max: 100, sufijo: "%", si: { ruta: "abono.tipo", igual: "porcentaje" } },
              { tipo: "dinero", ruta: "abono.monto", etiqueta: "Monto del abono", si: { ruta: "abono.tipo", igual: "monto" } },
              { tipo: "area", ruta: "abono.nota", etiqueta: "Condiciones del abono", max: 220, filas: 2, si: { ruta: "abono.activo" }, placeholder: "Ej: Si cancelas con 24 horas de anticipación, te lo pasamos a otro día." },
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
              { tipo: "texto", clave: "tratamiento", etiqueta: "Servicio (opcional)", max: 40, placeholder: "Ej: Balayage" },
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
      { id: "inicio", nombre: "Reserva tu hora", fija: true },
      { id: "equipo", nombre: "El equipo" },
      { id: "trabajos", nombre: "Nuestros trabajos" },
      { id: "salon", nombre: "El salón" },
      { id: "opiniones", nombre: "Lo que dicen" },
      { id: "preguntas", nombre: "Preguntas frecuentes" },
      { id: "llamado", nombre: "¿Te arreglamos esta semana?", sel: "main > .llamado" },
      { id: "contacto", nombre: "Visítanos" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.etiqueta", etiqueta: "Frase pequeña junto a tu nombre", max: 40, placeholder: "Ej: Salón de belleza y spa", ayuda: "Sale en la barra de arriba, debajo del nombre." },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Nota pegada en la tapa", max: 40, placeholder: "Ej: ¡Abrimos los domingos!", ayuda: "Una frase corta escrita a mano en una nota adhesiva junto a la foto. Déjala vacía para quitarla." },
      { tipo: "interruptor", ruta: "portada.cambiar", etiqueta: "Las fotos de la tapa cambian solas" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Cabello, color, uñas, cejas y piel: todo tu arreglo en un solo lugar",
      descripcion: "Un salón completo en El Viñedo: peluquería, color, uñas, cejas y pestañas, faciales y maquillaje. Elige tus servicios, con quién y a qué hora, y aparta tu cita en línea.",
      direccion: "Av. Principal de El Viñedo, Edif. Las Acacias, PB, local 3",
      horario: { 0: ["09:00", "14:00"], 1: ["08:30", "19:00"], 2: ["08:30", "19:00"], 3: ["08:30", "19:00"], 4: ["08:30", "19:00"], 5: ["08:30", "19:30"], 6: ["08:00", "18:00"] },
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
      etiqueta: "Salón de belleza y spa", nota: "¡Abrimos los domingos!", cambiar: true,
      fotos: ["recepcion", "sillon"].map((n) => foto("portada", n)),
      datos: [["12 años", "arreglando a Valencia"], ["3", "estilistas en el salón"], ["4,9", "estrellas de nuestras clientas"]],
    },
    trabajos: {
      titulo: "Nuestros trabajos",
      lista: [
        trabajo("tr-1", "balayage", "Balayage miel", "color"), trabajo("tr-2", "ondas", "Ondas suaves", "peluqueria"),
        trabajo("tr-3", "pestanas", "Pestañas pelo a pelo", "cejas"), trabajo("tr-4", "corte", "Corte con capas", "peluqueria"),
        trabajo("tr-5", "facial", "Limpieza facial", "faciales"), trabajo("tr-6", "tinte", "Tinte sin amoníaco", "color"),
        trabajo("tr-7", "pedicura", "Pedicura spa", "unas"), trabajo("tr-8", "secado", "Secado con brushing", "peluqueria"),
      ],
    },
    local: { fotos: ["sala", "entrada", "recepcion"].map((n) => foto("local", n)) },
    equipo: {
      personas: [
        { id: "p-1", nombre: "Carolina", cargo: "Estilista y colorista", areas: ["peluqueria", "color", "maquillaje", "paquetes"], instagram: "",
          foto: foto("equipo", "carolina"), dias: ["1", "2", "3", "4", "5", "6"],
          desc: "Quince años entre tijeras y tintes. Balayage, cortes con forma y el color exacto de tu foto." },
        { id: "p-2", nombre: "Gabriela", cargo: "Uñas, cejas y faciales", areas: ["unas", "cejas", "faciales", "maquillaje", "paquetes"], instagram: "",
          foto: foto("equipo", "gabriela"), dias: ["2", "3", "4", "5", "6", "0"],
          desc: "Manos de seda: tus uñas, tus cejas y una limpieza facial que te deja nueva." },
        { id: "p-3", nombre: "José", cargo: "Cortes de caballero y niños", areas: ["peluqueria"], instagram: "",
          foto: foto("equipo", "jose"), dias: ["1", "2", "4", "5", "6"],
          desc: "Degradados, cortes clásicos y perfilado de barba. Los niños salen contentos." },
      ],
    },
    citas: { activa: true, intervalo: 30, anticipacion: 2, dias: 30, descansoDesde: "", descansoHasta: "", foto: true,
      nota: "Si vienes a color, no te laves el cabello ese día. Llega 10 minutos antes de tu hora." },
    abono: { activo: true, tipo: "porcentaje", porcentaje: 20, monto: 5,
      nota: "El abono se descuenta del total. Si cancelas con 24 horas de anticipación, te lo pasamos a otro día." },
    catalogo: {
      categorias: [
        { id: "peluqueria", nombre: "Peluquería", color: "#FF8A73", foto: foto("areas", "peluqueria"), desc: "Cortes, secados, peinados y tratamientos para todo tipo de cabello." },
        { id: "color", nombre: "Color", color: "#8E4A9E", foto: foto("areas", "color"), desc: "Tintes, mechas y balayage con productos sin amoníaco." },
        { id: "unas", nombre: "Uñas y pies", color: "#B9A7E6", foto: foto("areas", "unas"), desc: "Manicura, semipermanente, acrílicas y pedicura spa." },
        { id: "cejas", nombre: "Cejas y pestañas", color: "#2BA59A", foto: foto("areas", "cejas"), desc: "Diseño, laminado, lifting y extensiones pelo a pelo." },
        { id: "faciales", nombre: "Faciales", color: "#8FDCC2", foto: foto("areas", "faciales"), desc: "Limpiezas profundas e hidratación para que tu piel respire." },
        { id: "maquillaje", nombre: "Maquillaje", color: "#F4A6C0", foto: foto("areas", "maquillaje"), desc: "Social, de novia y de graduación, con o sin peinado." },
        { id: "paquetes", nombre: "Paquetes", color: "#E8B84A", foto: foto("areas", "pies"), desc: "Varios servicios juntos a mejor precio: novias, quince, spa y más." },
      ],
      productos: [
        serv("s1", "peluqueria", "Corte de dama", 12, 45, { destacado: true, desc: "Lavado, corte y secado con la forma que quieras." }),
        serv("s2", "peluqueria", "Lavado y secado", 10, 40, { desde: true, desc: "Liso o con ondas. El precio depende del largo." }),
        serv("s3", "peluqueria", "Peinado de fiesta", 25, 60, { desde: true, desc: "Recogidos, trenzas u ondas para tu evento." }),
        serv("s4", "peluqueria", "Keratina", 60, 180, { desde: true, desc: "Liso, brillo y sin frizz hasta por 4 meses." }),
        serv("s5", "peluqueria", "Hidratación capilar", 18, 45, { desc: "Mascarilla y vapor para el cabello reseco." }),
        serv("s6", "peluqueria", "Corte de caballero", 8, 30, { desc: "Con máquina o tijera, y perfilado." }),
        serv("s7", "peluqueria", "Corte de niño", 6, 25, { desc: "Hasta 12 años." }),
        serv("s8", "color", "Tinte completo", 30, 120, { desde: true, desc: "De raíz a puntas, con tinte sin amoníaco." }),
        serv("s9", "color", "Retoque de raíz", 20, 90, { desc: "Para cubrir canas o la raíz que creció." }),
        serv("s10", "color", "Balayage", 70, 210, { desde: true, destacado: true, desc: "Aclarado a mano alzada, natural y sin líneas." }),
        serv("s11", "color", "Mechas", 45, 150, { desde: true, desc: "Con gorro o papel, según el efecto que quieras." }),
        serv("s12", "color", "Matizado", 15, 40, { desc: "Quita el tono amarillo o naranja del rubio." }),
        serv("s13", "unas", "Manicura", 8, 40, { desc: "Limado, cutícula y esmalte normal." }),
        serv("s14", "unas", "Semipermanente", 15, 50, { destacado: true, desc: "Brillo que dura hasta 3 semanas." }),
        serv("s15", "unas", "Acrílicas", 25, 120, { desde: true, desc: "El largo y la forma que quieras." }),
        serv("s16", "unas", "Pedicura spa", 18, 60, { desc: "Remojo, exfoliación, mascarilla y masaje." }),
        serv("s17", "cejas", "Diseño de cejas", 8, 30, { desc: "Con pinza o hilo, según tu rostro." }),
        serv("s18", "cejas", "Laminado de cejas", 20, 45, { desc: "Peinadas y con volumen por 6 semanas." }),
        serv("s19", "cejas", "Pestañas pelo a pelo", 35, 120, { destacado: true, desc: "Extensiones una a una, efecto natural o volumen." }),
        serv("s20", "cejas", "Lifting de pestañas", 25, 60, { desc: "Curva y tinte para tus pestañas naturales." }),
        serv("s21", "faciales", "Limpieza facial profunda", 30, 75, { destacado: true, desc: "Extracción, exfoliación, mascarilla e hidratación." }),
        serv("s22", "faciales", "Hidratación facial", 25, 60, { desc: "Para piel seca o cansada: sales con la cara luminosa." }),
        serv("s23", "faciales", "Depilación de rostro", 10, 20, { desc: "Con cera: bozo, mentón y patillas." }),
        serv("s24", "maquillaje", "Maquillaje social", 25, 60, { desc: "Para fiestas, grados y eventos." }),
        serv("s25", "maquillaje", "Maquillaje y peinado", 45, 120, { destacado: true, desc: "El combo completo para tu evento." }),
        serv("s26", "maquillaje", "Maquillaje de novia", 80, 120, { desde: true, desc: "Con prueba previa incluida." }),
        serv("s27", "paquetes", "Día de spa", 55, 150, { destacado: true, desc: "Limpieza facial, pedicura spa e hidratación capilar." }),
        serv("s28", "paquetes", "Mamá e hija", 40, 120, { desc: "Corte o secado y manicura para las dos." }),
        serv("s29", "paquetes", "Quinceañera", 90, 240, { desde: true, desc: "Peinado, maquillaje y uñas para tu fiesta." }),
        serv("s30", "paquetes", "Día de novia", 150, 300, { desde: true, desc: "Peinado, maquillaje, manicura y pedicura el día de tu boda." }),
      ],
    },
    opiniones: [
      { id: "op-1", nombre: "Mariana G.", desc: "Le mostré a Carolina la foto del balayage que quería y salí con ese color exacto. Me explicó todo y el cabello quedó suavecito.", estrellas: 5, tratamiento: "Balayage" },
      { id: "op-2", nombre: "Luisana P.", desc: "Hicimos el día de spa con mi mamá. Gabriela es un amor: la limpieza facial es buenísima y la pedicura, ni se diga.", estrellas: 5, tratamiento: "Día de spa" },
      { id: "op-3", nombre: "Andrés R.", desc: "José nos corta el pelo a mí y a mis dos hijos. Reservo por la página, llego a la hora y no espero.", estrellas: 5, tratamiento: "Corte de caballero" },
      { id: "op-4", nombre: "Daniela M.", desc: "Peinado y maquillaje para mi graduación y me duró toda la noche. Puntuales y muy profesionales.", estrellas: 5, tratamiento: "Maquillaje y peinado" },
    ],
    preguntas: [
      { id: "pr-1", nombre: "¿Puedo reservar varios servicios en la misma cita?", desc: "Sí. Elige todos los que quieras: se suman el tiempo y el precio, y te apartamos el tiempo completo en la agenda." },
      { id: "pr-2", nombre: "¿Cómo elijo con quién me atiendo?", desc: "Al reservar solo te mostramos a quienes hacen lo que elegiste. También puedes tocar una hora libre en la página de hoy, debajo del nombre de cada estilista." },
      { id: "pr-3", nombre: "¿Cuánto tengo que abonar para apartar?", desc: "El 20% del total, por Pago Móvil o Zelle. El resto lo pagas el día de tu cita; si cancelas con 24 horas, te lo pasamos a otro día." },
      { id: "pr-4", nombre: "¿Por qué algunos precios dicen «desde»?", desc: "En color, keratina y peinados el precio final depende del largo y el grosor del cabello. Te lo confirmamos antes de empezar." },
      { id: "pr-5", nombre: "¿Atienden a hombres y niños?", desc: "Sí. Tenemos cortes de caballero y de niño, y perfilado de barba." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).salon = P;
})();
