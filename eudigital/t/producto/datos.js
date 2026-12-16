/* Plantilla Producto estrella: una página para vender UN solo producto.
   Arriba la foto grande sobre un escenario de color (cambia con el color que elige el cliente), el precio,
   los colores o modelos y los precios por cantidad (1 por $25, 2 por $45…). Debajo los beneficios, cómo
   se usa, qué trae la caja, las entregas (delivery, retiro y encomiendas), la garantía y las preguntas.
   El cliente arma su pedido y lo envía por WhatsApp. Aquí están los datos de fábrica, los temas y lo que
   el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/producto/img/";
  const f = (n) => IMG + n + "-g.webp";

  // Íconos de los beneficios (los dibuja app.js)
  const ICONOS = [
    { id: "rayo", nombre: "Rayo (potencia, rapidez)" }, { id: "bateria", nombre: "Batería" }, { id: "escudo", nombre: "Escudo (seguro, resistente)" },
    { id: "gota", nombre: "Gota (líquidos, lavable)" }, { id: "hoja", nombre: "Hoja (natural)" }, { id: "reloj", nombre: "Reloj (ahorra tiempo)" },
    { id: "maleta", nombre: "Maletín (para llevar)" }, { id: "corazon", nombre: "Corazón" }, { id: "estrella", nombre: "Estrella" },
    { id: "check", nombre: "Visto bueno" }, { id: "caja", nombre: "Caja" }, { id: "sol", nombre: "Sol" },
  ];

  const CLARO = { "--suelo": "#FFFFFF", "--hoja": "#FFFFFF", "--hoja-2": "#F2F4F3", "--texto": "#12201A", "--gris": "#4D5A54", "--regla": "#DDE3E0" };
  const OSCURO = { "--suelo": "#0E1116", "--hoja": "#171B22", "--hoja-2": "#20262F", "--texto": "#F1F3F6", "--gris": "#AAB2BE", "--regla": "#2E3542", "--cabeza": "#0A0C10" };

  const P = {
    id: "producto",
    nombre: "Producto estrella",
    rubro: "Un solo producto",
    descripcion: "Una página para vender un solo producto: la foto grande, el precio, los colores y los precios por cantidad (lleva 2 y ahorra). Abajo los beneficios, cómo se usa, qué trae la caja, las entregas y encomiendas a todo el país y las preguntas de siempre. Tu cliente pide por WhatsApp.",
    ideal: "Quien vende un solo producto por Instagram o TikTok: licuadoras portátiles, fajas, cremas, perfumes, gadgets, termos, lámparas",
    puntos: ["La foto grande y el precio, sin distraer con otros productos", "Colores o modelos con su foto", "Precios por cantidad: lleva 2 y ahorra", "Beneficios, entregas, encomiendas y preguntas frecuentes"],
    mascotas: ["cesta"],
    mascota: "",
    encomienda: true, // ofrece «Envío por encomienda» si el dueño lo prende en Entregas y pagos
    deliveryGratis: true,
    vitrina: false, // las fotos del producto ya son la portada
    tipoNegocio: "Store",
    nombreDemo: "Batí",
    vistaPrevia: "/t/producto/vista.webp",
    varFuente: "--f-titulos",
    botones: ".quiero, .agregar, .wa, .ver, .seguir, .enviar, .pack",
    vistas: [],
    galeria: [],
    iconos: ICONOS,
    textosPanel: {
      pasoCatalogo: "Pon tu producto: nombre, fotos, precio, colores y precios por cantidad",
      boton: "Mira el producto", escanea: "Escanea y mira el producto", compartir: "Mira este producto:", frase: "Elige tu color y pide por WhatsApp.",
    },
    temas: [
      { id: "menta", nombre: "Menta", muestra: ["#0F3D2E", "#CDEFE0", "#FF5A3C"], modo: "light" },
      { id: "fresa", nombre: "Fresa", muestra: ["#A3123C", "#FFDCE2", "#FFD23F"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#A3123C", "--principal-hondo": "#82102F", "--sobre-principal": "#FFFFFF", "--escena": "#FFDCE2", "--acento": "#FFD23F", "--sobre-acento": "#2A1A00", "--texto": "#241016", "--gris": "#5E4A50", "--hoja-2": "#F7F0F1", "--regla": "#EBDDE0", "--cabeza": "#2A0E17" }) },
      { id: "lavanda", nombre: "Lavanda", muestra: ["#3B2A8C", "#E4DDFB", "#FF7A45"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#3B2A8C", "--principal-hondo": "#2E2070", "--sobre-principal": "#FFFFFF", "--escena": "#E4DDFB", "--acento": "#FF7A45", "--sobre-acento": "#2A1204", "--texto": "#1A1630", "--gris": "#545068", "--hoja-2": "#F3F1FA", "--regla": "#E0DCEE", "--cabeza": "#1A1438" }) },
      { id: "limon", nombre: "Limón", muestra: ["#1F3A0E", "#EEF3A6", "#1F3A0E"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#1F3A0E", "--principal-hondo": "#152A09", "--sobre-principal": "#F4F9C8", "--escena": "#EEF3A6", "--acento": "#1F3A0E", "--sobre-acento": "#EEF3A6", "--texto": "#18220F", "--gris": "#4E5A44", "--hoja-2": "#F5F7EA", "--regla": "#E1E6CF", "--cabeza": "#16260A" }) },
      { id: "arena", nombre: "Arena", muestra: ["#2B2118", "#EFE4D2", "#C2410C"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#2B2118", "--principal-hondo": "#1C150F", "--sobre-principal": "#FFFFFF", "--escena": "#EFE4D2", "--acento": "#C2410C", "--sobre-acento": "#FFFFFF", "--texto": "#241B14", "--gris": "#5C5148", "--hoja-2": "#F6F1EA", "--regla": "#E6DCCD", "--cabeza": "#1E1712" }) },
      { id: "medianoche", nombre: "Medianoche (oscuro)", muestra: ["#7CF0C0", "#1F2633", "#FFD23F"], modo: "dark",
        vars: Object.assign({}, OSCURO, { "--principal": "#7CF0C0", "--principal-hondo": "#5FD9A8", "--sobre-principal": "#0B2018", "--escena": "#1F2633", "--acento": "#FFD23F", "--sobre-acento": "#221A00" }) },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--principal"] = c.principal;
        v["--sobre-principal"] = col.sobre(c.principal);
        v["--principal-hondo"] = col.mezclar(c.principal, "#000000", 0.2);
      }
      if (c.acento) {
        v["--acento"] = c.acento;
        v["--sobre-acento"] = col.sobre(c.acento);
      }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--escena"] = c.fondo;
        if (oscuro) Object.assign(v, OSCURO, { "--escena": c.fondo, "--suelo": col.mezclar(c.fondo, "#000000", 0.35), "--hoja": col.mezclar(c.fondo, "#000000", 0.18) });
      }
      return v;
    },
    agotados: [{ ruta: "producto.opciones", titulo: "Colores o modelos" }],
    stock: [{ ruta: "producto.opciones", titulo: "Colores o modelos" }],
    secciones: [
      {
        id: "producto", titulo: "Tu producto", intro: "El nombre, las fotos, el precio, los colores o modelos y los precios por cantidad.",
        campos: [
          { tipo: "texto", ruta: "producto.nombre", etiqueta: "Nombre del producto", max: 60, requerido: true, placeholder: "Ej: Licuadora portátil recargable" },
          { tipo: "texto", ruta: "producto.frase", etiqueta: "Frase corta debajo del nombre", max: 90, placeholder: "Ej: Tu batido en 30 segundos, donde estés" },
          { tipo: "fotos", ruta: "producto.fotos", etiqueta: "Fotos del producto", maximo: 10, max: 1600,
            ayuda: "La primera es la grande. Mejor cuadradas, con el producto centrado y el fondo liso. Las demás: en uso, detalles, la caja." },
          { tipo: "dinero", ruta: "producto.precio", etiqueta: "Precio de una unidad" },
          { tipo: "dinero", ruta: "producto.antes", etiqueta: "Precio de antes (opcional)", ayuda: "Sale tachado al lado del precio. Déjalo en 0 si no está en oferta." },
          { tipo: "area", ruta: "producto.desc", etiqueta: "Descripción", max: 600, placeholder: "Qué es, para qué sirve y por qué lo van a querer." },
          { tipo: "interruptor", ruta: "producto.agotado", etiqueta: "Agotado", ayuda: "Se sigue viendo, pero no se puede pedir. Sale «Preguntar cuándo llega»." },
          { tipo: "texto", ruta: "producto.tituloOpciones", etiqueta: "Cómo se llaman las opciones", max: 20, placeholder: "Color", ayuda: "Ej: Color, Modelo, Talla, Aroma. Sale arriba de los botones." },
          { tipo: "lista", ruta: "producto.opciones", etiqueta: "Colores o modelos", item: "opción", titulo: "nombre", fotoDe: "foto", prefijoId: "o", maximo: 12, muestra: "color",
            ayuda: "Si tu producto viene de un solo tipo, deja una sola o bórralas todas. Con el stock prendido, cada una lleva su cantidad.",
            nuevo: { nombre: "Nuevo color", color: "#9AA5A0", foto: "", agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 24, requerido: true, placeholder: "Ej: Rosado" },
              { tipo: "color", clave: "color", etiqueta: "Color del botón", ayuda: "El circulito que toca el cliente. También pinta el fondo de la foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto de este color (opcional)", max: 1600, ayuda: "Sale cuando el cliente elige este color. Mejor del mismo tamaño que la foto principal." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado" },
            ] },
          { tipo: "lista", ruta: "producto.packs", etiqueta: "Precios por cantidad (opcional)", item: "precio", titulo: "etiqueta", prefijoId: "k", maximo: 5,
            ayuda: "Ej: 2 unidades por $45 en vez de $50. La página suma solo el mejor precio para lo que el cliente pide, aunque mezcle colores.",
            nuevo: { cantidad: 2, precio: 0, etiqueta: "" },
            campos: [
              { tipo: "numero", clave: "cantidad", etiqueta: "Cantidad", min: 2, max: 50, sufijo: "unidades" },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio por todas" },
              { tipo: "texto", clave: "etiqueta", etiqueta: "Etiqueta (opcional)", max: 20, placeholder: "Ej: El más pedido" },
            ] },
        ],
      },
      {
        id: "detalles", titulo: "Beneficios y detalles", intro: "Lo que convence: los beneficios, cómo se usa, qué trae, la garantía y las preguntas de siempre.",
        campos: [
          { tipo: "lista", ruta: "beneficios", etiqueta: "Beneficios", item: "beneficio", titulo: "titulo", prefijoId: "b", maximo: 8,
            nuevo: { icono: "check", titulo: "Nuevo beneficio", texto: "" },
            campos: [
              { tipo: "selector", clave: "icono", etiqueta: "Dibujo", opciones: ICONOS },
              { tipo: "texto", clave: "titulo", etiqueta: "Beneficio", max: 40, requerido: true, placeholder: "Ej: Carga por USB" },
              { tipo: "area", clave: "texto", etiqueta: "Explicación corta (opcional)", max: 140, placeholder: "Ej: Con el cargador del teléfono. Una carga da para 15 batidos." },
            ] },
          { tipo: "lista", ruta: "pasos", etiqueta: "Cómo se usa (pasos)", item: "paso", titulo: "titulo", prefijoId: "s", maximo: 5,
            nuevo: { titulo: "Nuevo paso", texto: "" },
            campos: [
              { tipo: "texto", clave: "titulo", etiqueta: "Paso", max: 40, requerido: true, placeholder: "Ej: Agrega la fruta" },
              { tipo: "area", clave: "texto", etiqueta: "Explicación (opcional)", max: 140 },
            ] },
          { tipo: "lista", ruta: "incluye", etiqueta: "Qué trae la caja", item: "cosa", titulo: "nombre", prefijoId: "i", maximo: 10,
            nuevo: { nombre: "" },
            campos: [{ tipo: "texto", clave: "nombre", etiqueta: "Qué trae", max: 60, requerido: true, placeholder: "Ej: Cable de carga USB-C" }] },
          { tipo: "area", ruta: "garantia", etiqueta: "Garantía (opcional)", max: 300, placeholder: "Ej: 3 meses de garantía por defectos de fábrica." },
          { tipo: "area", ruta: "entregas.tiempo", etiqueta: "Cuánto tarda en llegar (opcional)", max: 200, placeholder: "Ej: Delivery el mismo día. Encomiendas de 24 a 72 horas.",
            ayuda: "Sale en «Entregas y envíos», junto a lo que ofreces en Entregas y pagos (delivery, retiro y encomiendas)." },
          { tipo: "lista", ruta: "preguntas", etiqueta: "Preguntas frecuentes", item: "pregunta", titulo: "nombre", prefijoId: "pr", maximo: 12,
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
      { id: "beneficios", nombre: "Beneficios" },
      { id: "detalle", nombre: "Descripción" },
      { id: "pasos", nombre: "Cómo se usa" },
      { id: "incluye", nombre: "Qué trae la caja y garantía" },
      { id: "entregas", nombre: "Entregas y envíos" },
      { id: "preguntas", nombre: "Preguntas frecuentes" },
      { id: "info", nombre: "Contacto y dirección", fija: true },
    ],
    apariencia: [
      { tipo: "texto", ruta: "titulos.beneficios", etiqueta: "Título de los beneficios", max: 40, placeholder: "Por qué te va a encantar" },
      { tipo: "texto", ruta: "titulos.pasos", etiqueta: "Título de los pasos", max: 40, placeholder: "Así de fácil se usa" },
      { tipo: "texto", ruta: "titulos.boton", etiqueta: "Texto del botón de comprar", max: 24, placeholder: "Lo quiero" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Batidos donde estés",
      descripcion: "Licuadora portátil recargable. Pídela por WhatsApp: delivery en la ciudad y envíos a todo el país.",
      direccion: "Av. principal, C. C. Las Palmas, local 12",
      horario: { 0: null, 1: ["09:00", "19:00"], 2: ["09:00", "19:00"], 3: ["09:00", "19:00"], 4: ["09:00", "19:00"], 5: ["09:00", "19:00"], 6: ["10:00", "16:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 3, gratisDesde: 0, notaDelivery: "El delivery depende de la zona. Te lo confirmamos por WhatsApp.",
      encomienda: { activa: true, empresas: "", cobro: "destino", nota: "Despachamos de lunes a viernes. El envío lo pagas al retirar en la agencia." } },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    titulos: { beneficios: "", pasos: "", boton: "" },
    producto: {
      nombre: "Licuadora portátil recargable",
      frase: "Tu batido en 30 segundos, donde estés",
      fotos: [f("principal"), f("uso"), f("cuchillas"), f("carga"), f("bolso")],
      precio: 25, antes: 32,
      desc: "Licúa frutas, hielo picado, proteína y avena en segundos. Es pequeña, cabe en el bolso y se carga con el mismo cable del teléfono. El vaso se lava fácil y sirve para tomar directo de ahí.",
      agotado: false,
      tituloOpciones: "Color",
      opciones: [
        { id: "menta", nombre: "Menta", color: "#7FD1B0", foto: "", agotado: false },
        { id: "rosado", nombre: "Rosado", color: "#F2A0B8", foto: f("rosado"), agotado: false },
        { id: "negro", nombre: "Negro", color: "#2A2D31", foto: f("negro"), agotado: false },
        { id: "azul", nombre: "Azul", color: "#7DB3E8", foto: f("azul"), agotado: false },
      ],
      packs: [
        { id: "k2", cantidad: 2, precio: 45, etiqueta: "El más pedido" },
        { id: "k3", cantidad: 3, precio: 63, etiqueta: "Para regalar" },
      ],
    },
    beneficios: [
      { id: "b1", icono: "rayo", titulo: "Licúa en 30 segundos", texto: "Seis cuchillas de acero para frutas, hielo picado y proteína." },
      { id: "b2", icono: "bateria", titulo: "Carga por USB", texto: "Con el cargador del teléfono. Una carga da para unos 15 batidos." },
      { id: "b3", icono: "maleta", titulo: "Cabe en el bolso", texto: "Para el gimnasio, la oficina o el carro." },
      { id: "b4", icono: "gota", titulo: "Se lava en segundos", texto: "Agua, una gota de jabón y la enciendes. Listo." },
      { id: "b5", icono: "escudo", titulo: "Segura", texto: "Solo funciona con el vaso bien cerrado." },
      { id: "b6", icono: "hoja", titulo: "Vaso sin BPA", texto: "Para tomar directo, sin pasar a otro vaso." },
    ],
    pasos: [
      { id: "s1", titulo: "Agrega tus ingredientes", texto: "Fruta, leche o agua, sin pasar la línea del vaso." },
      { id: "s2", titulo: "Cierra y enciende", texto: "Dos toques al botón y empieza a licuar." },
      { id: "s3", titulo: "Tómalo de una vez", texto: "Directo del vaso. Luego enjuágala con agua." },
    ],
    incluye: [
      { id: "i1", nombre: "Licuadora portátil de 380 ml" },
      { id: "i2", nombre: "Cable de carga USB-C" },
      { id: "i3", nombre: "Tapa para llevar con asa" },
      { id: "i4", nombre: "Manual en español" },
    ],
    garantia: "3 meses de garantía por defectos de fábrica. Si llega con algún problema, te la cambiamos.",
    entregas: { tiempo: "Delivery el mismo día si pides antes de las 3 pm. Encomiendas de 24 a 72 horas hábiles." },
    preguntas: [
      { id: "pr1", nombre: "¿Pica hielo?", desc: "Sí, hielo picado o en cubitos pequeños con un poco de líquido. Los cubos grandes enteros no." },
      { id: "pr2", nombre: "¿Cuánto dura la batería?", desc: "Una carga completa (unas 3 horas) da para unos 15 batidos." },
      { id: "pr3", nombre: "¿Hacen envíos a todo el país?", desc: "Sí, por MRW, Zoom o Tealca. Pagas el envío al retirar en la agencia." },
      { id: "pr4", nombre: "¿Puedo pedir colores distintos?", desc: "Claro. En tu pedido eliges cuántas de cada color y el precio por cantidad se aplica igual." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).producto = P;
})();
