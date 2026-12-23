/* Plantilla Personalizados («El drop del taller»): para talleres de sublimación y estampado (franelas, suéteres,
   tazas, termos, gorras) y para tiendas de medallas, trofeos y placas. Arriba, el titular gigante y el producto
   estrella estampado, que se pinta del color que se toque; abajo los diseños listos sobre papel rasgado y «Crea el
   tuyo»: producto, color, tallas, logo o foto, textos y precio por cantidad, con el boceto a la vista. El pedido
   sale por WhatsApp y el logo del cliente nunca sale de su teléfono hasta que él lo manda por el chat.
   Aquí están los datos de fábrica, los temas y lo que el dueño edita. Los dibujos están en artes.js. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/personalizados/img/";
  const f = (n) => IMG + n + "-g.webp";

  const PRODUCTOS = [
    { id: "franela", nombre: "Franela" }, { id: "oversize", nombre: "Franela oversize" }, { id: "sueter", nombre: "Suéter con capucha" },
    { id: "taza", nombre: "Taza" }, { id: "termo", nombre: "Termo" }, { id: "gorra", nombre: "Gorra" },
    { id: "medalla", nombre: "Medalla" }, { id: "trofeo", nombre: "Trofeo" }, { id: "placa", nombre: "Placa de reconocimiento" },
    { id: "cojin", nombre: "Cojín" }, { id: "bolso", nombre: "Bolso de tela" }, { id: "llavero", nombre: "Llavero" }, { id: "lamina", nombre: "Cuadro o afiche" }, { id: "otro", nombre: "Otro producto" },
  ];
  const ARTES = [
    { id: "", nombre: "Ninguno (liso)" },
    { id: "modo", nombre: "Modo bestia" }, { id: "sinfiltro", nombre: "Sin filtro" }, { id: "papa", nombre: "Papá legendario" }, { id: "caribe", nombre: "Mar Caribe" },
    { id: "cafe", nombre: "Buenos días, pero primero café" }, { id: "parche", nombre: "Parche «No pares»" },
    { id: "promo", nombre: "Promoción (año y colegio)" }, { id: "equipo", nombre: "Equipo (nombre y número atrás)" }, { id: "cumple", nombre: "Feliz cumple (nombre y edad)" },
    { id: "lugar", nombre: "1er lugar (puesto y evento)" }, { id: "reconocimiento", nombre: "Reconocimiento (nombre y motivo)" },
  ];
  const LADOS = [{ id: "", nombre: "Como viene el diseño" }, { id: "frente", nombre: "Adelante" }, { id: "espalda", nombre: "En la espalda" }];
  const SELLOS = [{ id: "", nombre: "Sin etiqueta" }, { id: "nuevo", nombre: "Nuevo" }, { id: "vendido", nombre: "Más vendido" }, { id: "limitada", nombre: "Edición limitada" }];
  const ESCALAS = { tipo: "pares", clave: "escalas", etiqueta: "Precio por cantidad (opcional)", max: 4, dinero: true, boton: "Agregar precio por cantidad", placeholderA: "Desde. Ej: 12", placeholderB: "Precio de cada una. Ej: 9",
    ayuda: "Desde cuántas piezas y cuánto cuesta cada una. Ej: 12 y 9 = desde 12 piezas, $9 cada una. El precio baja solo." };

  // El marcador: el color de los botones, los subrayados y los stickers. Encima siempre va tinta negra
  const marcador = (m) => ({ "--lima": m, "--marcador": m });

  const P = {
    id: "personalizados",
    nombre: "Personalizados",
    rubro: "Sublimación, estampados y reconocimientos",
    descripcion: "Tu taller de estampados con sus diseños listos y un estudio donde el cliente crea el suyo: elige el producto y el color, sube su logo, escribe sus textos y ve cómo queda antes de pedir. Franelas, tazas, gorras, medallas, trofeos y placas.",
    ideal: "Sublimación, franelas personalizadas, tazas y termos, uniformes, medallas, trofeos y placas",
    puntos: ["Diseños listos que se pintan del color que toque el cliente", "«Crea el tuyo»: logo, textos, letra y color con el boceto en vivo", "Tallas por cantidad y precio que baja al pedir más", "El boceto y el logo te llegan por WhatsApp"],
    mascotas: ["bolsa", "estrella", "corazon"], // las que salen primero en el panel
    mascota: "",
    encomienda: true,
    deliveryGratis: true,
    vitrina: false, // el producto estrella ya es la portada
    tipoNegocio: "ClothingStore",
    nombreDemo: "Tinta Brava",
    vistaPrevia: "/t/personalizados/vista.webp",
    varFuente: "--f-titulos",
    botones: ".btn, .agregar, .enviar, .seguir, .ver",
    vistas: [],
    galeria: ["taller", "franela", "taza", "medalla"].map((n) => ({ src: f(n), nombre: n })),
    productos: PRODUCTOS, artes: ARTES, sellos: SELLOS,
    textosPanel: {
      pedidos: "Mis pedidos", pedidosIntro: "Los pedidos que te mandan desde tu página, con su diseño, color y tallas.",
      whatsapp: "WhatsApp que recibe los pedidos", pasoCatalogo: "Pon tus diseños y los productos que personalizas",
      avisoCerrado: "Puedes mandar tu pedido y te respondemos apenas abramos.",
      boton: "Crea tu diseño", escanea: "Escanea y crea el tuyo", compartir: "Mira nuestros diseños y crea el tuyo:", frase: "Elige un diseño o crea el tuyo con tu logo y pide por WhatsApp.",
    },
    temas: [
      { id: "lima", nombre: "Negro y lima", muestra: ["#000000", "#EEEDE8", "#D4F53C"], modo: "light" },
      { id: "oro", nombre: "Negro y dorado", muestra: ["#000000", "#F3EFE4", "#EBC04E"], modo: "light",
        vars: Object.assign(marcador("#EBC04E"), { "--papel": "#F3EFE4", "--concreto": "#DDD8CB" }) },
      { id: "naranja", nombre: "Negro y naranja", muestra: ["#000000", "#F1EEEA", "#FF9A3D"], modo: "light", vars: marcador("#FF9A3D") },
      { id: "celeste", nombre: "Azul noche y celeste", muestra: ["#071325", "#EDF1F5", "#62D9FF"], modo: "light",
        vars: Object.assign(marcador("#62D9FF"), { "--negro": "#071325", "--carbon": "#0E2038", "--carbon-2": "#1A2F4C", "--papel": "#EDF1F5", "--concreto": "#D3DAE1" }) },
      { id: "rosa", nombre: "Negro y rosado", muestra: ["#120A10", "#F6EFF2", "#FF9CC9"], modo: "light",
        vars: Object.assign(marcador("#FF9CC9"), { "--negro": "#120A10", "--carbon": "#21141D", "--carbon-2": "#34222D", "--papel": "#F6EFF2", "--concreto": "#E2D6DB" }) },
      { id: "noche", nombre: "Todo negro (oscuro)", muestra: ["#000000", "#161616", "#D4F53C"], modo: "dark",
        vars: {
          "--papel": "#161616", "--tarjeta": "#202020", "--tinta": "#F4F3EE", "--gris": "#B7B5AE", "--regla": "#3A3A38", "--concreto": "#CFCEC8",
          "--accion": "#D4F53C", "--sobre-accion": "#0A0A0A",
        } },
    ],
    colorear(c, col) {
      const v = {};
      // El marcador lleva tinta negra encima: un color oscuro se aclara hasta que se lea
      const claro = (h) => { let x = h; for (let i = 0; i < 14 && col.luz(x) < 0.36; i++) x = col.mezclar(x, "#ffffff", 0.14); return x; };
      if (c.principal) { v["--lima"] = claro(c.principal); v["--marcador"] = v["--lima"]; }
      if (c.acento) v["--marcador"] = claro(c.acento);
      if (c.fondo) {
        if (col.luz(c.fondo) < 0.25) {
          let h = c.fondo;
          for (let i = 0; i < 10 && col.luz(h) > 0.03; i++) h = col.mezclar(h, "#000000", 0.2);
          Object.assign(v, { "--papel": col.mezclar(h, "#ffffff", 0.05), "--tarjeta": col.mezclar(h, "#ffffff", 0.1), "--tinta": "#F4F3EE", "--gris": "#BDBBB4", "--regla": col.mezclar(h, "#ffffff", 0.24),
            "--negro": col.mezclar(h, "#000000", 0.35), "--carbon": h, "--carbon-2": col.mezclar(h, "#ffffff", 0.1), "--accion": v["--lima"] || "#D4F53C", "--sobre-accion": "#0A0A0A" });
        } else {
          let h = c.fondo;
          for (let i = 0; i < 12 && col.luz(h) < 0.8; i++) h = col.mezclar(h, "#ffffff", 0.22);
          Object.assign(v, { "--papel": h, "--concreto": col.mezclar(h, "#000000", 0.1), "--regla": col.mezclar(h, "#000000", 0.2) });
        }
      }
      return v;
    },
    agotados: [
      { ruta: "catalogo.productos", titulo: "Diseños", ayuda: "El diseño sigue a la vista con su marca, pero no se puede pedir." },
      { ruta: "taller.productos", titulo: "Productos de «Crea el tuyo»", ayuda: "Si se te acabaron las tazas, por ejemplo: sale marcado y no se puede elegir." },
    ],
    secciones: [
      {
        id: "disenos", titulo: "Diseños", intro: "Los diseños que ya tienes listos. Cada uno sale estampado en el producto y el cliente toca un color para verlo pintado. Puedes subir tu propio diseño (PNG sin fondo) o una foto del producto terminado.",
        campos: [
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Tus diseños", item: "diseño", titulo: "nombre", fotoDe: ["foto", "diseno"], precio: "precio", prefijoId: "p", maximo: 80,
            nuevo: { nombre: "Diseño nuevo", producto: "franela", arte: "", diseno: "", foto: "", desc: "", precio: 15, escalas: [], colores: ["negro", "blanco"], colores2: [], tallas: ["S", "M", "L", "XL"], pide: "", sello: "nuevo", agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 50, requerido: true, placeholder: "Ej: Franela Modo Bestia" },
              { tipo: "selector", clave: "producto", etiqueta: "¿Dónde va estampado?", opciones: PRODUCTOS },
              { tipo: "foto", clave: "diseno", etiqueta: "Tu diseño (PNG sin fondo)", max: 1000, galeria: false, ayuda: "Se estampa solo sobre el dibujo del producto y se ve en todos los colores. Si lo dejas vacío, sale el de abajo." },
              { tipo: "selector", clave: "arte", etiqueta: "O usa uno de los diseños de muestra", opciones: ARTES },
              { tipo: "selector", clave: "lado", etiqueta: "¿En qué lado va?", opciones: LADOS, ayuda: "Solo para franelas y suéteres. Una franela con el diseño en la espalda se ve puesta en un modelo al abrirla." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto del producto terminado (opcional)", max: 1200, galeria: true, ayuda: "Si la subes, sale tu foto en vez del dibujo. En esa foto el color no cambia." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 240, placeholder: "Ej: Algodón de 180 g, corte recto. Estampado que no se cuartea." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio de una pieza" },
              ESCALAS,
              { tipo: "multi", clave: "colores", etiqueta: "Colores", minimo: 1, opciones: { desde: "colores" }, ayuda: "Los que tienes de este producto. La lista de colores está más abajo." },
              { tipo: "multi", clave: "colores2", etiqueta: "Color de la cinta o de la chapa", opciones: { desde: "colores" }, ayuda: "Solo para medallas (la cinta) y placas (la chapa)." },
              { tipo: "etiquetas", clave: "tallas", etiqueta: "Tallas", max: 12, largo: 10, placeholder: "Ej: M", ayuda: "Escribe cada talla y toca Enter. Déjalo vacío si no lleva talla (tazas, medallas…)." },
              { tipo: "texto", clave: "pide", etiqueta: "¿Le pides un texto al cliente? (opcional)", max: 40, placeholder: "Ej: Nombre para la espalda", ayuda: "Sale un campo para que lo escriba. Los diseños de muestra con nombre, número o fecha ya lo piden solos." },
              { tipo: "selector", clave: "sello", etiqueta: "Etiqueta en la esquina", opciones: SELLOS },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado", ayuda: "Sigue a la vista, pero no se puede pedir." },
            ] },
          { tipo: "lista", ruta: "colores", etiqueta: "Lista de colores", item: "color", titulo: "nombre", prefijoId: "c", minimo: 1, maximo: 30, muestra: "hex",
            ayuda: "Los colores de tus telas, tazas, cintas y metales. Agrega los tuyos y después márcalos en cada producto.",
            nuevo: { nombre: "Color nuevo", hex: "#3E7C59" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre del color", max: 24, requerido: true, placeholder: "Ej: Verde manzana" },
              { tipo: "color", clave: "hex", etiqueta: "Color" },
            ] },
        ],
      },
      {
        id: "taller", titulo: "Crea el tuyo", intro: "El estudio donde el cliente arma su pedido con su logo o foto, sus textos y las tallas que necesita. Aquí dices qué productos personalizas y cuánto cuestan.",
        campos: [
          { tipo: "lista", ruta: "taller.productos", etiqueta: "Productos que personalizas", item: "producto", titulo: "nombre", precio: "precio", prefijoId: "t", maximo: 20,
            nuevo: { nombre: "Franela", tipo: "franela", precio: 12, espalda: 3, escalas: [], colores: ["negro", "blanco"], colores2: [], tallas: ["S", "M", "L", "XL"], nota: "", agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Franela de algodón" },
              { tipo: "selector", clave: "tipo", etiqueta: "Dibujo", opciones: PRODUCTOS },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio de una pieza (con el estampado de adelante)" },
              { tipo: "dinero", clave: "espalda", etiqueta: "Cuánto suma estampar también la espalda", ayuda: "Solo para franelas y suéteres. Ponlo en 0 si es gratis." },
              ESCALAS,
              { tipo: "multi", clave: "colores", etiqueta: "Colores", minimo: 1, opciones: { desde: "colores" }, ayuda: "La lista de colores está en «Diseños»." },
              { tipo: "multi", clave: "colores2", etiqueta: "Color de la cinta o de la chapa", opciones: { desde: "colores" }, ayuda: "Solo para medallas (la cinta) y placas (la chapa)." },
              { tipo: "etiquetas", clave: "tallas", etiqueta: "Tallas", max: 12, largo: 10, placeholder: "Ej: M", ayuda: "El cliente dice cuántas quiere de cada talla. Déjalo vacío si no lleva talla." },
              { tipo: "texto", clave: "nota", etiqueta: "Nota (opcional)", max: 80, placeholder: "Ej: Algodón de 180 g" },
              { tipo: "interruptor", clave: "agotado", etiqueta: "No disponible por ahora" },
            ] },
          { tipo: "texto", ruta: "taller.aviso", etiqueta: "Aviso debajo del total (opcional)", max: 140, placeholder: "Ej: Te mandamos el boceto antes de estampar." },
        ],
      },
      {
        id: "trabajos", titulo: "Trabajos y preguntas", grupo: "pagina", intro: "Las fotos de lo que has hecho y las preguntas de siempre.",
        campos: [
          { tipo: "fotos", ruta: "trabajos.fotos", etiqueta: "Fotos de tus trabajos", max: 1200, maximo: 10, ayuda: "Hasta 10. Salen pegadas con cinta en la banda «Hecho para ti»: tus pedidos terminados, tu taller, tus clientes con su franela." },
          { tipo: "texto", ruta: "trabajos.texto", etiqueta: "Texto de esa banda", max: 180, placeholder: "Ej: Uniformes, promociones, eventos y regalos." },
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
      { id: "disenos", nombre: "Los diseños", fija: true },
      { id: "crea", nombre: "Crea el tuyo", fija: true },
      { id: "trabajos", nombre: "Hecho para ti (fotos)" },
      { id: "como", nombre: "Así trabajamos" },
      { id: "preguntas", nombre: "Preguntas frecuentes" },
      { id: "info", nombre: "Dónde estamos", fija: true },
    ],
    apariencia: [
      { tipo: "etiquetas", ruta: "portada.titulo", etiqueta: "Titular gigante", max: 3, largo: 14, placeholder: "Ej: Diseña.", ayuda: "Hasta 3 renglones cortos, de una o dos palabras. El segundo sale con el color del marcador." },
      { tipo: "texto", ruta: "portada.texto", etiqueta: "Texto debajo del titular", max: 140, placeholder: "Franelas, tazas y reconocimientos con tu logo…" },
      { tipo: "selector", ruta: "portada.estrella", etiqueta: "Diseño de la portada", opciones: { desde: "catalogo.productos" }, ayuda: "Sale en grande arriba y el cliente lo pinta de otro color." },
      { tipo: "interruptor", ruta: "portada.modelo", etiqueta: "Mostrarlo puesto en el modelo", ayuda: "Si el diseño de la portada es una franela estampada en la espalda, sale puesta en una persona. Apágalo y sale el dibujo de la franela." },
      { tipo: "foto", ruta: "portada.foto", etiqueta: "Foto grande de la portada (opcional)", max: 1400, galeria: true, ayuda: "Si la subes, sale en vez del dibujo. Una foto sin fondo (PNG) queda mejor sobre el negro." },
      { tipo: "etiquetas", ruta: "portada.stickers", etiqueta: "Stickers de la portada", max: 3, largo: 28, placeholder: "Ej: Desde 1 pieza", ayuda: "Hasta 3 frases cortas pegadas alrededor del producto." },
      { tipo: "etiquetas", ruta: "portada.letreros", etiqueta: "Ventajas (con su ícono)", max: 4, largo: 28, placeholder: "Ej: Envíos a todo el país" },
      { tipo: "etiquetas", ruta: "garantias", etiqueta: "Franja de abajo", max: 3, largo: 34, placeholder: "Ej: Ves el boceto antes" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Sublimación, estampados y reconocimientos",
      descripcion: "Franelas, suéteres, tazas, gorras, medallas y placas con tu diseño. Elige uno listo o crea el tuyo con tu logo y pide por WhatsApp.",
      direccion: "Calle Comercio, local 12, frente a la plaza",
      horario: { 0: null, 1: ["09:00", "18:00"], 2: ["09:00", "18:00"], 3: ["09:00", "18:00"], 4: ["09:00", "18:00"], 5: ["09:00", "18:00"], 6: ["09:00", "14:00"] },
    },
    pedidos: { tipos: ["llevar", "delivery"], delivery: 3, gratisDesde: 0, notaDelivery: "El delivery tiene un costo según la zona. A otras ciudades enviamos por encomienda.", encomienda: { activa: true } },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: {
      titulo: ["Diseña.", "Estampa.", "Lúcelo."], texto: "Franelas, tazas, gorras, medallas y placas con tu logo, tu nombre o tu idea. Desde una sola pieza.",
      estrella: "p1", modelo: true, foto: "", stickers: ["Estampado a tu pedido", "Sin mínimo de piezas", "Tu logo. Tu nombre. Tu idea."],
      letreros: ["Desde 1 pieza", "Más piezas, mejor precio", "Listo en 48 horas", "Envíos a todo el país"],
    },
    colores: [
      { id: "negro", nombre: "Negro", hex: "#1B1B1B" }, { id: "blanco", nombre: "Blanco", hex: "#F4F4F1" }, { id: "gris", nombre: "Gris", hex: "#9A9A98" },
      { id: "marino", nombre: "Azul marino", hex: "#1F2A44" }, { id: "rey", nombre: "Azul rey", hex: "#1E4FA3" }, { id: "celeste", nombre: "Celeste", hex: "#9CC7E4" },
      { id: "rojo", nombre: "Rojo", hex: "#B3262B" }, { id: "vinotinto", nombre: "Vinotinto", hex: "#5A1F2B" }, { id: "militar", nombre: "Verde militar", hex: "#4B5132" },
      { id: "arena", nombre: "Arena", hex: "#E4D9C3" }, { id: "rosado", nombre: "Rosado", hex: "#F0B7C4" }, { id: "amarillo", nombre: "Amarillo", hex: "#F2C230" }, { id: "menta", nombre: "Menta", hex: "#9FD8C4" },
      { id: "dorado", nombre: "Dorado", hex: "#D4A73C" }, { id: "plateado", nombre: "Plateado", hex: "#C9CDD2" }, { id: "bronce", nombre: "Bronce", hex: "#B0713A" }, { id: "madera", nombre: "Madera", hex: "#8A5A33" },
    ],
    catalogo: {
      productos: [
        { id: "p1", nombre: "Modo Bestia", producto: "oversize", arte: "modo", diseno: "", foto: "", lado: "espalda", desc: "Oversize de algodón grueso, hombro caído. Estampado grande en la espalda que aguanta el gimnasio y la lavadora.", precio: 18, escalas: [["6", "16"], ["12", "14"]], colores: ["negro", "blanco", "militar", "rojo"], colores2: [], tallas: ["S", "M", "L", "XL"], pide: "", sello: "vendido", agotado: false },
        { id: "p2", nombre: "Sin Filtro", producto: "sueter", arte: "sinfiltro", diseno: "", foto: "", desc: "Suéter con capucha, perchado por dentro. Letra a mano, como recién pintada.", precio: 28, escalas: [["6", "25"]], colores: ["negro", "gris", "marino", "vinotinto"], colores2: [], tallas: ["S", "M", "L", "XL"], pide: "", sello: "nuevo", agotado: false },
        { id: "p3", nombre: "Taza Buenos Días", producto: "taza", arte: "cafe", diseno: "", foto: "", desc: "Taza de cerámica de 11 oz. Se puede lavar en lavaplatos y meter al microondas.", precio: 8, escalas: [["12", "6.5"]], colores: ["blanco", "celeste", "rosado"], colores2: [], tallas: [], pide: "", sello: "", agotado: false },
        { id: "p4", nombre: "Medalla de torneo", producto: "medalla", arte: "lugar", diseno: "", foto: "", desc: "Medalla de metal de 5 cm con cinta. Pones el puesto y el nombre de tu evento.", precio: 4, escalas: [["20", "3"], ["50", "2.4"]], colores: ["dorado", "plateado", "bronce"], colores2: ["rojo", "rey", "negro", "amarillo"], tallas: [], pide: "", sello: "vendido", agotado: false },
        { id: "p5", nombre: "Franela de equipo", producto: "franela", arte: "equipo", diseno: "", foto: "", desc: "Tela deportiva con el nombre y el número de cada jugador atrás.", precio: 14, escalas: [["7", "12"], ["12", "10"]], colores: ["rojo", "rey", "negro", "blanco", "amarillo"], colores2: [], tallas: ["10", "12", "14", "S", "M", "L", "XL"], pide: "", sello: "", agotado: false },
        { id: "p6", nombre: "Placa de reconocimiento", producto: "placa", arte: "reconocimiento", diseno: "", foto: "", desc: "Base de madera de 20 x 25 cm con chapa grabada. Escribe el nombre, el motivo y la fecha.", precio: 25, escalas: [["5", "22"]], colores: ["madera", "negro"], colores2: ["dorado", "plateado"], tallas: [], pide: "", sello: "", agotado: false },
        { id: "p7", nombre: "Promo 27", producto: "franela", arte: "promo", diseno: "", foto: "", desc: "La franela de la promoción, con el año y el nombre de tu colegio.", precio: 13, escalas: [["12", "10"], ["30", "8.5"]], colores: ["blanco", "marino", "vinotinto", "negro"], colores2: [], tallas: ["S", "M", "L", "XL"], pide: "", sello: "", agotado: false },
        { id: "p8", nombre: "Gorra No Pares", producto: "gorra", arte: "parche", diseno: "", foto: "", desc: "Gorra de gabardina con parche al frente y cierre ajustable.", precio: 12, escalas: [["12", "9.5"]], colores: ["negro", "arena", "marino", "militar"], colores2: [], tallas: [], pide: "", sello: "", agotado: false },
        { id: "p9", nombre: "Papá Legendario", producto: "franela", arte: "papa", diseno: "", foto: "", desc: "Para el que siempre está. Algodón suave, corte recto.", precio: 14, escalas: [], colores: ["marino", "negro", "vinotinto", "arena"], colores2: [], tallas: ["S", "M", "L", "XL", "XXL"], pide: "", sello: "", agotado: false },
        { id: "p10", nombre: "Bolso Mar Caribe", producto: "bolso", arte: "caribe", diseno: "", foto: "", desc: "Bolso de lona para la playa, el mercado o la universidad.", precio: 10, escalas: [["12", "8"]], colores: ["arena", "blanco", "negro"], colores2: [], tallas: [], pide: "", sello: "limitada", agotado: false },
        { id: "p11", nombre: "Feliz cumple", producto: "franela", arte: "cumple", diseno: "", foto: "", desc: "Con el nombre y la edad del cumpleañero. También para toda la familia.", precio: 13, escalas: [["4", "11"]], colores: ["negro", "blanco", "celeste", "rosado"], colores2: [], tallas: ["4", "6", "8", "10", "S", "M", "L", "XL"], pide: "", sello: "", agotado: false },
        { id: "p12", nombre: "Cojín Mar Caribe", producto: "cojin", arte: "caribe", diseno: "", foto: "", desc: "Cojín de 40 x 40 cm con relleno. La funda se quita para lavarla.", precio: 14, escalas: [], colores: ["blanco", "celeste", "menta"], colores2: [], tallas: [], pide: "", sello: "", agotado: false },
      ],
    },
    taller: {
      aviso: "Te mandamos el boceto por WhatsApp y estampamos cuando lo apruebes.",
      productos: [
        { id: "t1", nombre: "Franela", tipo: "franela", precio: 12, espalda: 3, escalas: [["6", "10.5"], ["12", "9"], ["30", "7.5"]], colores: ["negro", "blanco", "gris", "marino", "rey", "rojo", "vinotinto", "militar", "arena", "amarillo", "celeste", "rosado"], colores2: [], tallas: ["S", "M", "L", "XL", "XXL"], nota: "Algodón o tela deportiva", agotado: false },
        { id: "t2", nombre: "Oversize", tipo: "oversize", precio: 16, espalda: 4, escalas: [["6", "14"], ["12", "12"]], colores: ["negro", "blanco", "arena", "militar", "gris"], colores2: [], tallas: ["S", "M", "L", "XL"], nota: "Algodón grueso", agotado: false },
        { id: "t3", nombre: "Suéter", tipo: "sueter", precio: 25, espalda: 4, escalas: [["6", "22"], ["12", "20"]], colores: ["negro", "gris", "marino", "vinotinto", "blanco"], colores2: [], tallas: ["S", "M", "L", "XL"], nota: "Con capucha y bolsillo", agotado: false },
        { id: "t4", nombre: "Taza", tipo: "taza", precio: 7, espalda: 0, escalas: [["12", "5.5"], ["36", "4.5"]], colores: ["blanco", "negro", "rojo", "celeste", "rosado", "amarillo"], colores2: [], tallas: [], nota: "Cerámica de 11 oz", agotado: false },
        { id: "t5", nombre: "Termo", tipo: "termo", precio: 14, espalda: 0, escalas: [["12", "12"]], colores: ["blanco", "negro", "menta", "rosado", "plateado"], colores2: [], tallas: [], nota: "Acero de 20 oz", agotado: false },
        { id: "t6", nombre: "Gorra", tipo: "gorra", precio: 11, espalda: 0, escalas: [["12", "9"]], colores: ["negro", "blanco", "marino", "arena", "rojo"], colores2: [], tallas: [], nota: "Bordada o con parche", agotado: false },
        { id: "t7", nombre: "Medalla", tipo: "medalla", precio: 4, espalda: 0, escalas: [["20", "3"], ["50", "2.4"], ["100", "1.9"]], colores: ["dorado", "plateado", "bronce"], colores2: ["rojo", "rey", "amarillo", "negro", "blanco", "menta"], tallas: [], nota: "Metal de 5 cm con cinta", agotado: false },
        { id: "t8", nombre: "Trofeo", tipo: "trofeo", precio: 18, espalda: 0, escalas: [["5", "16"]], colores: ["dorado", "plateado", "bronce"], colores2: [], tallas: [], nota: "25 cm con chapa grabada", agotado: false },
        { id: "t9", nombre: "Placa", tipo: "placa", precio: 25, espalda: 0, escalas: [["5", "22"], ["10", "19"]], colores: ["madera", "negro"], colores2: ["dorado", "plateado"], tallas: [], nota: "Base de 20 x 25 cm", agotado: false },
        { id: "t10", nombre: "Llavero", tipo: "llavero", precio: 3, espalda: 0, escalas: [["12", "2"], ["50", "1.4"]], colores: ["blanco", "negro", "rojo", "amarillo", "menta"], colores2: [], tallas: [], nota: "Dos caras", agotado: false },
        { id: "t11", nombre: "Bolso", tipo: "bolso", precio: 9, espalda: 0, escalas: [["12", "7"]], colores: ["arena", "blanco", "negro"], colores2: [], tallas: [], nota: "Lona resistente", agotado: false },
      ],
    },
    trabajos: { fotos: [f("plancha"), f("reconocimientos"), f("regalos"), f("uniforme")], texto: "Uniformes, promociones, torneos, empresas y regalos. Cuéntanos qué necesitas y te pasamos el precio." },
    garantias: ["Ves el boceto antes", "Pagas como prefieras", "Hecho en nuestro taller"],
    preguntas: [
      { id: "q1", nombre: "¿Cuántas piezas tengo que pedir?", desc: "Desde una. Mientras más piezas pidas, menos cuesta cada una: el precio baja solo cuando pones la cantidad." },
      { id: "q2", nombre: "¿Cómo mando mi logo?", desc: "En «Crea el tuyo» lo subes y ves cómo queda. Cuando mandes el pedido, compártelo por el mismo chat de WhatsApp. Si lo tienes en PNG o PDF, mejor." },
      { id: "q3", nombre: "¿Puedo mezclar tallas y nombres?", desc: "Sí. Pones cuántas quieres de cada talla. Si cada pieza lleva un nombre distinto, mándanos la lista por WhatsApp." },
      { id: "q4", nombre: "¿Cuánto tarda?", desc: "Los pedidos pequeños salen en unas 48 horas después de aprobar el boceto. Para uniformes y eventos te damos la fecha al confirmar." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).personalizados = P;
})();
