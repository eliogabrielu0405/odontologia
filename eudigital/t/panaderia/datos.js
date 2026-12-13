/* Plantilla Panadería: la vitrina de vidrio con el pan de la casa, el letrero «Pan caliente» que se
   enciende al salir cada hornada, pan del día con inventario que vuelve solo cada mañana, dulces,
   postres, café, tortas por encargo (el cliente la arma: tamaño, bizcocho, relleno, cubierta,
   decoración y mensaje, y la ve dibujada mientras la arma), lo de fiestas (pasapalos por ciento,
   velitas, cotillón y combos, con una calculadora por invitados) y el abono para apartar lo encargado.
   Las tortas y lo de fiestas se encienden y se apagan desde el panel.
   Aquí están los datos de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;

  /* Dibujos de los productos (la página los pinta cuando no hay foto): [id, nombre, forma, color, color 2, detalle] */
  const DIBUJOS = [
    ["canilla", "Canilla o pan largo", "canilla", "#D9944A", "#F6DDB0", "#A9672A"],
    ["campesino", "Pan campesino o redondo", "campesino", "#C27E3E", "#F3DDB5", "#8A5424"],
    ["molde", "Pan de molde", "molde", "#D9984F", "#FBEBCB", "#B07A3A"],
    ["integral", "Pan integral", "molde", "#8F5A2E", "#D7B48A", "#5E3A1C"],
    ["sobado", "Pan sobado o pan dulce", "sobado", "#DE9A4E", "#F6D8A8", "#B9772F"],
    ["pan-jamon", "Pan de jamón", "panjamon", "#C97D36", "#E98B92", "#4E7A3A"],
    ["cachito", "Cachito o croissant", "cachito", "#DE9A45", "#F4CF92", "#A8662A"],
    ["pastelito", "Pastelito de hojaldre", "pastelito", "#E9B76C", "#F8DFAE", "#B9792F"],
    ["empanada", "Empanada", "empanada", "#E6A43C", "#F6D08A", "#B8761E"],
    ["golfeado", "Golfeado", "golfeado", "#C98540", "#6E3410", "#FFFFFF"],
    ["dona", "Dona glaseada", "dona", "#DC9B55", "#F7B9CB", "#FFFFFF"],
    ["dona-choco", "Dona de chocolate", "dona", "#DC9B55", "#5A2E1A", "#F4C430"],
    ["cupcake", "Cupcake o ponquecito", "cupcake", "#F7C2D0", "#7EC8E3", "#D6456B"],
    ["porcion", "Porción de torta", "porcion", "#7A4326", "#E7A85A", "#5A2E1A"],
    ["tres-leches", "Tres leches", "tresleches", "#F3D9A0", "#FFF8EE", "#D6456B"],
    ["quesillo", "Quesillo o flan", "quesillo", "#F2C66B", "#9C4A12", "#FFFFFF"],
    ["marquesa", "Marquesa o postre frío", "marquesa", "#5A2E1A", "#EBD6B0", "#8A4B22"],
    ["milhojas", "Milhojas", "milhojas", "#E5B268", "#FFF3D6", "#FFFFFF"],
    ["galletas", "Galletas", "galletas", "#D9A15C", "#5A2E1A", "#F3D3A2"],
    ["besitos", "Dulces en capacillo", "besitos", "#F6E7CC", "#D6456B", "#FFFFFF"],
    ["torta", "Torta entera", "torta", "#FFF6EC", "#F4B6C6", "#D6456B"],
    ["cafe", "Café", "taza", "#FFFFFF", "#5A3216", "#D9A877"],
    ["chocolate", "Chocolate caliente", "taza", "#D6456B", "#5A2E1A", "#FFF1E0"],
    ["jugo", "Jugo natural", "vaso", "#FF9F1C", "#FFD27A", "#2E9E44"],
    ["malta", "Malta o refresco", "botella", "#3A2112", "#F4C430", "#D52B1E"],
    ["tequenos", "Tequeños", "tequenos", "#ECC17A", "#FFFFFF", "#B9792F"],
    ["bandeja", "Bandeja de pasapalos", "bandeja", "#D8DDE2", "#E9B76C", "#D6456B"],
    ["combo", "Combo de fiesta", "combo", "#D6456B", "#FFFFFF", "#F4C430"],
    ["velas", "Velitas de cumpleaños", "velas", "#7EC8E3", "#F7B9CB", "#F4C430"],
    ["vela-numero", "Vela de número", "velanumero", "#D6456B", "#FFFFFF", "#F4C430"],
    ["bengala", "Bengalas", "bengala", "#9AA6B2", "#F4C430", "#FF7A2F"],
    ["gorrito", "Gorritos de fiesta", "gorrito", "#7B4FC9", "#F4C430", "#3BB3E0"],
    ["cotillon", "Bolsitas de cotillón", "cotillon", "#3BB3E0", "#F4C430", "#D6456B"],
    ["globos", "Globos", "globos", "#D6456B", "#3BB3E0", "#F4C430"],
    ["otro", "Bolsa de la panadería", "bolsa", "#C8955C", "#A87440", "#E8A93A"],
  ];
  const OPCIONES_DIBUJO = DIBUJOS.map((d) => ({ id: d[0], nombre: d[1] }));
  // Cómo se ve la cubierta en el dibujo de la torta
  const ESTILOS = [
    { id: "crema", nombre: "Crema con borde de rosetas" }, { id: "merengue", nombre: "Merengue con picos" },
    { id: "ganache", nombre: "Ganache que chorrea" }, { id: "fondant", nombre: "Fondant liso con perlas" },
  ];
  // Cómo se ve cada decoración sobre la torta
  const ADORNOS = [
    { id: "fruta", nombre: "Fresas" }, { id: "velas", nombre: "Velitas" }, { id: "chispas", nombre: "Chispas de colores" },
    { id: "flores", nombre: "Flores" }, { id: "topper", nombre: "Topper (adorno de arriba)" }, { id: "foto", nombre: "Foto comestible" },
    { id: "ninguno", nombre: "Sin dibujo" },
  ];

  /* Cómo se dicen algunas cosas en cada país (Venezuela queda igual). Se usa en los datos de muestra y
     en los textos fijos de la página: «Pasapalos para fiestas» es «Pasabocas para fiestas» en Colombia. */
  const VOCES = {
    ES: { torta: "tarta", tortas: "tartas", pasapalos: "canapés", arequipe: "dulce de leche", quesillo: "flan", quesillos: "flanes" },
    AR: { pasapalos: "saladitos", arequipe: "dulce de leche", quesillo: "flan", quesillos: "flanes" },
    CL: { pasapalos: "bocaditos", arequipe: "manjar", quesillo: "flan", quesillos: "flanes" },
    CO: { pasapalos: "pasabocas", quesillo: "flan", quesillos: "flanes" },
    EC: { pasapalos: "bocaditos", arequipe: "manjar", quesillo: "flan", quesillos: "flanes" },
    SV: { pasapalos: "bocadillos", arequipe: "dulce de leche", quesillo: "flan", quesillos: "flanes" },
    PA: { pasapalos: "bocadillos", arequipe: "dulce de leche", quesillo: "flan", quesillos: "flanes" },
  };
  const PALABRAS = /(^|[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ])(tortas?|pasapalos|arequipe|quesillos?)(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])/gi;
  function voz(t, paisId) {
    const v = VOCES[String(paisId || "").toUpperCase()];
    if (!v || typeof t !== "string" || !t) return t;
    return t.replace(PALABRAS, (todo, antes, palabra) => {
      const nueva = v[palabra.toLowerCase()];
      if (!nueva) return todo;
      return antes + (palabra[0] === palabra[0].toUpperCase() ? nueva[0].toUpperCase() + nueva.slice(1) : nueva);
    });
  }

  // pres: lista de [presentación, precio]. Con una sola, la tarjeta la muestra con su precio; con varias, «desde».
  const prod = (id, cat, nombre, dibujo, pres, extra) => Object.assign({
    id, cat, nombre, desc: "", dibujo, foto: "",
    precio: Math.min.apply(null, pres.map((x) => Number(x[1]) || 0)),
    presentaciones: pres.map((x) => [x[0], String(x[1])]),
    agotado: false,
  }, extra || {});
  // El precio de una presentación (para el valor del inventario en el panel)
  const leer = (v) => { const n = Number(String(v == null ? "" : v).replace(/[^0-9.,]/g, "").replace(",", ".")); return isFinite(n) && n > 0 ? n : null; };
  const presentaciones = (p) => (Array.isArray(p.presentaciones) ? p.presentaciones : []).filter((x) => Array.isArray(x) && String(x[0] || "").trim() && leer(x[1]));
  const conExtra = (it) => String(it.nombre || "").trim() + (Number(it.extra) > 0 ? " (+" + EU.usd(Number(it.extra)) + ")" : "");

  const P = {
    id: "panaderia",
    nombre: "Panadería",
    rubro: "Panadería y pastelería",
    descripcion: "Tu panadería en el teléfono: la vitrina con el pan de la casa, el letrero «Pan caliente» en cada hornada, dulces, postres y café, tortas por encargo que el cliente arma y ve dibujadas, pasapalos y cosas para fiestas, abono para apartar e inventario del pan de cada día. El cliente arma su pedido y te lo envía por WhatsApp.",
    ideal: "Panaderías, pastelerías y reposterías",
    puntos: ["Tortas por encargo: el cliente elige tamaño, sabor, relleno y decoración", "Pasapalos por ciento, velitas y cotillón para fiestas (se apagan si no los vendes)", "Fecha de entrega y abono para apartar lo encargado", "Inventario del pan de cada día: vuelve solo cada mañana"],
    mascotas: ["pan", "cupcake", "dona", "cafe"], // las que salen primero en el panel
    mascota: "",
    deliveryGratis: true, // muestra «Delivery gratis desde» en Entregas y pagos
    stockDiario: true, // el pan de cada día: la cantidad vuelve sola cada mañana
    tipoNegocio: "Bakery", // para Google (schema.org)
    nombreDemo: "Panadería La Espiga",
    vistaPrevia: "/t/panaderia/vista.webp",
    varFuente: "--f-titulos",
    botones: ".agregar, .boton-torta, .ver, .seguir, .enviar", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["lista", "tarjetas"], // «Cómo se ve el menú»: las vistas que tiene además de la suya (cuadrícula)
    dibujos: DIBUJOS,
    galeria: [],
    voz,
    textosPanel: {
      pasoCatalogo: "Pon tu pan, tus dulces y tus precios",
      boton: "Haz tu pedido por WhatsApp", escanea: "Escanea y haz tu pedido", compartir: "Pide tu pan o encarga tu torta aquí:", frase: "Pide tu pan, encarga tu torta y envía tu pedido por WhatsApp.",
    },
    temas: [
      { id: "horno", nombre: "Horno", muestra: ["#8A4B22", "#D6456B", "#FBF4E9"], modo: "light" },
      { id: "pasteleria", nombre: "Pastelería", muestra: ["#B4325E", "#E8A93A", "#FDF2F4"], modo: "light",
        vars: { "--corteza": "#B4325E", "--corteza-hondo": "#7E1F40", "--sobre-corteza": "#FFFFFF", "--frambuesa": "#8A4B22", "--sobre-frambuesa": "#FFFFFF",
          "--fondo": "#FDF2F4", "--miga": "#F8E3E8", "--linea": "#EFD5DC" } },
      { id: "trigo", nombre: "Trigo", muestra: ["#8C5A12", "#2F6B4F", "#FAF5E8"], modo: "light",
        vars: { "--corteza": "#8C5A12", "--corteza-hondo": "#5F3C0A", "--sobre-corteza": "#FFFFFF", "--frambuesa": "#2F6B4F", "--sobre-frambuesa": "#FFFFFF",
          "--fondo": "#FAF5E8", "--miga": "#F1E8D2", "--linea": "#E6DABD" } },
      { id: "noche", nombre: "Noche", muestra: ["#1C1410", "#E8A93A", "#D6456B"], modo: "dark",
        vars: { "--corteza": "#9A5A2C", "--corteza-hondo": "#5E3518", "--fondo": "#17110D", "--tarjeta": "#221914", "--miga": "#2B2019", "--tinta": "#F6ECE1",
          "--gris": "#BCA997", "--linea": "#3A2C22", "--campo": "#1C1410" } },
      { id: "fresa", nombre: "Fresa", muestra: ["#C2185B",  "#7A4A26",  "#FFF3F5"], modo: "light",
        vars: { "--corteza": "#C2185B", "--corteza-hondo": "#8E1243", "--sobre-corteza": "#FFFFFF", "--frambuesa": "#7A4A26", "--sobre-frambuesa": "#FFFFFF", "--fondo": "#FFF3F5", "--miga": "#FCE1E8", "--linea": "#F2D2DB" } },
      { id: "cacao", nombre: "Cacao", muestra: ["#1A110C",  "#E0A060",  "#C2185B"], modo: "dark",
        vars: { "--corteza": "#8A5230", "--corteza-hondo": "#4E2E1A", "--fondo": "#1A110C", "--tarjeta": "#251913", "--miga": "#2F2119", "--tinta": "#F7ECE2", "--gris": "#C1AC99", "--linea": "#3E2D22", "--campo": "#1E140E" } },
      { id: "pistacho", nombre: "Pistacho", muestra: ["#4E6B1E",  "#8A4B22",  "#F6F9EC"], modo: "light",
        vars: { "--corteza": "#4E6B1E", "--corteza-hondo": "#364A14", "--sobre-corteza": "#FFFFFF", "--frambuesa": "#8A4B22", "--sobre-frambuesa": "#FFFFFF", "--fondo": "#F6F9EC", "--miga": "#EAF0D5", "--linea": "#DCE5C0" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--corteza"] = c.principal;
        v["--sobre-corteza"] = col.sobre(c.principal);
        v["--corteza-hondo"] = col.mezclar(c.principal, "#000000", 0.32);
      }
      if (c.acento) { v["--frambuesa"] = c.acento; v["--sobre-frambuesa"] = col.sobre(c.acento); }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--fondo"] = c.fondo;
        v["--tarjeta"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--miga"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#8A4B22", oscuro ? 0.1 : 0.07);
        v["--tinta"] = oscuro ? "#F6ECE1" : "#2A1A10";
        v["--gris"] = oscuro ? "#BCA997" : "#6E5848";
        v["--linea"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.16 : 0.09);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.2) : "#ffffff";
      }
      return v;
    },
    agotados: [{ ruta: "catalogo.productos", titulo: "Productos", tituloHoy: "Se acabó por hoy" }],
    // Con varias presentaciones (unidad, bolsa de 6…), el stock va por presentación
    stock: [{
      ruta: "catalogo.productos", titulo: "Productos",
      variantes: (p) => presentaciones(p).map((x) => x[0]),
      precio: (p, v) => { if (!v) return leer(p.precio); const x = presentaciones(p).find((y) => String(y[0]).replace(/\s+/g, " ").trim().slice(0, 30) === v); return x ? leer(x[1]) : null; },
    }],
    secciones: [
      {
        id: "menu", titulo: "Productos", intro: "Tus categorías y tus productos: el pan del día, dulces, postres, bebidas y lo de fiestas.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", prefijoId: "cat", maximo: 16,
            ayuda: "Son los botones de arriba de la página. Las de fiestas se esconden si apagas «Fiestas».",
            nuevo: { nombre: "Nueva categoría", dibujo: "otro", nota: "", fiesta: false, encargo: false, horas: 24 },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo del botón", opciones: OPCIONES_DIBUJO, lista: true },
              { tipo: "texto", clave: "nota", etiqueta: "Nota debajo del título", max: 120, ayuda: "Opcional. Ej: «Sale caliente en cada hornada»." },
              { tipo: "interruptor", clave: "fiesta", etiqueta: "Es de fiestas", ayuda: "Sale junto a la calculadora de fiestas y se esconde si apagas «Fiestas»." },
              { tipo: "interruptor", clave: "encargo", etiqueta: "Se encarga con anticipación", ayuda: "Tu cliente elige el día y la hora para recibirlo, y paga el abono para apartar." },
              { tipo: "numero", clave: "horas", etiqueta: "¿Con cuántas horas de anticipación?", min: 1, max: 336, sufijo: "horas", si: { ruta: "encargo" } },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Productos", item: "producto", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Producto nuevo", desc: "", dibujo: "otro", precio: 1, presentaciones: [], foto: "", agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 50, requerido: true, placeholder: "Ej: Cachito de jamón" },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "pares", clave: "presentaciones", dinero: true, etiqueta: "Presentaciones y precios", max: 6, boton: "Agregar presentación", placeholderA: "Ej: Unidad, Bolsa de 6, Ciento", placeholderB: "Precio en $, ej: 1.50",
                ayuda: "Con una sola, sale debajo del nombre. Con varias (unidad, media docena), el cliente elige. Si no pones ninguna, se usa el precio de abajo." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio (si no tiene presentaciones)" },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 160, placeholder: "Ej: Recién horneado, relleno de jamón" },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo", opciones: OPCIONES_DIBUJO, lista: true, ayuda: "Sale si no le pones foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto (opcional)", max: 800, galeria: false, ayuda: "Mejor cuadrada y con buena luz." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Se acabó por hoy" },
            ] },
        ],
      },
      {
        id: "tortas", titulo: "Tortas por encargo", intro: "Tu cliente arma su torta en tu página: tamaño, bizcocho, relleno, cubierta y decoración. La ve dibujada y te la envía con su pedido.",
        campos: [
          { tipo: "interruptor", ruta: "tortas.activo", etiqueta: "Recibir encargos de tortas", ayuda: "Apágalo si no haces tortas o si tienes la agenda llena: la sección desaparece de tu página." },
          { tipo: "numero", ruta: "tortas.anticipacion", etiqueta: "Anticipación para encargarlas", min: 1, max: 336, sufijo: "horas", ayuda: "Tu cliente solo puede elegir días y horas a partir de ahí. 48 horas son 2 días." },
          { tipo: "numero", ruta: "tortas.abono", etiqueta: "Abono para apartar lo encargado", min: 0, max: 100, sufijo: "%", ayuda: "Lo que paga tu cliente para confirmar las tortas y lo que se encarga. El resto, al recibir. En 0 no se pide abono." },
          { tipo: "texto", ruta: "tortas.nota", etiqueta: "Nota para tus clientes", max: 140, placeholder: "Ej: Para tortas temáticas, envíanos una foto de referencia" },
          { tipo: "interruptor", ruta: "tortas.mensaje", etiqueta: "Pueden pedir un mensaje escrito", ayuda: "Ej: «Feliz cumpleaños, Ana». Se escribe sobre la torta." },
          { tipo: "lista", ruta: "tortas.tamanos", etiqueta: "Tamaños", item: "tamaño", titulo: "nombre", precio: "precio", prefijoId: "tam", maximo: 10,
            tituloDe: (it) => String(it.nombre || "").trim() + (Number(it.porciones) > 0 ? " · " + it.porciones + " porciones" : ""),
            ayuda: "Del más pequeño al más grande. El precio es con el bizcocho, el relleno y la cubierta normales.",
            nuevo: { nombre: "Nuevo tamaño", porciones: 20, pisos: 1, precio: 20 },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 24, requerido: true, placeholder: "Ej: 1 kg" },
              { tipo: "numero", clave: "porciones", etiqueta: "Porciones", min: 1, max: 500, sufijo: "porciones" },
              { tipo: "selector", clave: "pisos", etiqueta: "Pisos", opciones: [{ id: 1, nombre: "1 piso" }, { id: 2, nombre: "2 pisos" }, { id: 3, nombre: "3 pisos" }] },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
            ] },
          { tipo: "lista", ruta: "tortas.sabores", etiqueta: "Bizcochos (sabores)", item: "sabor", titulo: "nombre", muestra: "color", prefijoId: "sab", maximo: 12, tituloDe: conExtra,
            nuevo: { nombre: "Nuevo sabor", color: "#F3D9A4", extra: 0 },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Chocolate" },
              { tipo: "color", clave: "color", etiqueta: "Color en el dibujo" },
              { tipo: "dinero", clave: "extra", etiqueta: "Cuánto suma al precio", ayuda: "En 0 no cambia el precio." },
            ] },
          { tipo: "lista", ruta: "tortas.rellenos", etiqueta: "Rellenos", item: "relleno", titulo: "nombre", muestra: "color", prefijoId: "rel", maximo: 12, tituloDe: conExtra,
            nuevo: { nombre: "Nuevo relleno", color: "#C98A4B", extra: 0 },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Arequipe" },
              { tipo: "color", clave: "color", etiqueta: "Color en el dibujo" },
              { tipo: "dinero", clave: "extra", etiqueta: "Cuánto suma al precio", ayuda: "En 0 no cambia el precio." },
            ] },
          { tipo: "lista", ruta: "tortas.cubiertas", etiqueta: "Cubiertas", item: "cubierta", titulo: "nombre", muestra: "color", prefijoId: "cub", maximo: 10, tituloDe: conExtra,
            nuevo: { nombre: "Nueva cubierta", color: "#FFFAF0", estilo: "crema", extra: 0 },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Crema chantilly" },
              { tipo: "color", clave: "color", etiqueta: "Color en el dibujo" },
              { tipo: "selector", clave: "estilo", etiqueta: "Cómo se ve en el dibujo", opciones: ESTILOS, lista: true },
              { tipo: "dinero", clave: "extra", etiqueta: "Cuánto suma al precio", ayuda: "En 0 no cambia el precio." },
            ] },
          { tipo: "lista", ruta: "tortas.extras", etiqueta: "Decoración", item: "decoración", titulo: "nombre", precio: "precio", prefijoId: "ext", maximo: 12,
            ayuda: "Lo que tu cliente puede sumarle: fresas, flores, topper, foto comestible…",
            nuevo: { nombre: "Nueva decoración", precio: 2, dibujo: "flores" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Fresas frescas" },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "selector", clave: "dibujo", etiqueta: "Cómo se ve en el dibujo", opciones: ADORNOS, lista: true },
            ] },
          { tipo: "fotos", ruta: "tortas.fotos", etiqueta: "Fotos de tus tortas", maximo: 8, ayuda: "Opcional. Salen junto al botón «Arma tu torta» para que tus clientes vean lo que haces." },
        ],
      },
      {
        id: "fiestas", titulo: "Fiestas", intro: "Pasapalos, velitas, cotillón y combos para cumpleaños y celebraciones.",
        campos: [
          { tipo: "interruptor", ruta: "fiestas.activo", etiqueta: "Vender cosas para fiestas", ayuda: "Apagado: se esconden las categorías marcadas «Es de fiestas» y la calculadora de invitados." },
          { tipo: "numero", ruta: "fiestas.porPersona", etiqueta: "Pasapalos por invitado", min: 1, max: 50, sufijo: "por invitado", si: { ruta: "fiestas.activo" },
            ayuda: "La calculadora de tu página lo usa: con 20 invitados y 10 por invitado, recomienda 200 pasapalos. Lo normal es de 8 a 12." },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "tortas", nombre: "Arma tu torta" },
      { id: "secciones", nombre: "Pan del día", fija: true },
    ],
    apariencia: [
      { tipo: "interruptor", ruta: "portada.vitrina", etiqueta: "Vitrina dibujada en la portada", ayuda: "Una vitrina de vidrio con tus panes y dulces (los que no tienen foto)." },
      { tipo: "interruptor", ruta: "portada.letrero", etiqueta: "Letrero «Pan caliente»", ayuda: "Se enciende durante la hora siguiente a cada hornada y, el resto del día, dice a qué hora sale la próxima." },
      { tipo: "etiquetas", ruta: "hornadas.horas", etiqueta: "Horas de las hornadas", max: 8, largo: 8, placeholder: "Ej: 7:00 am", si: { ruta: "portada.letrero" },
        ayuda: "Escribe cada hora y toca «Agregar». Ej: 7:00 am, 11:00 am, 4:00 pm." },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en la portada", max: 40, placeholder: "Ej: Pan caliente todo el día", ayuda: "Una frase corta debajo del nombre. Déjala vacía para quitarla." },
    ],
  };

  // Los datos de muestra en las palabras del país: «Arequipe» es «Manjar» en Chile (core/catalogos.js)
  const CLAVES_TEXTO = ["nombre", "desc", "nota", "eslogan", "descripcion"];
  P.alPais = function (d, p) {
    const id = p && p.id;
    if (!VOCES[id]) return;
    const recorrer = (o, prof) => {
      if (!o || typeof o !== "object" || prof > 5) return;
      if (Array.isArray(o)) { o.forEach((x) => recorrer(x, prof + 1)); return; }
      Object.keys(o).forEach((k) => {
        if (typeof o[k] === "string" && CLAVES_TEXTO.includes(k)) o[k] = voz(o[k], id);
        else if (k === "presentaciones" && Array.isArray(o[k])) o[k].forEach((x) => { if (Array.isArray(x) && typeof x[0] === "string") x[0] = voz(x[0], id); });
        else if (k !== "i18n") recorrer(o[k], prof + 1);
      });
    };
    ["negocio", "catalogo", "tortas", "portada"].forEach((k) => recorrer(d[k], 0));
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Pan caliente y tortas para tus fiestas",
      descripcion: "Pan del día, dulces, postres y tortas por encargo. Arma tu pedido y envíalo por WhatsApp.",
      direccion: "Calle Real, local 2, al lado de la plaza",
      horario: { 0: ["07:00", "13:00"], 1: ["06:30", "20:00"], 2: ["06:30", "20:00"], 3: ["06:30", "20:00"], 4: ["06:30", "20:00"], 5: ["06:30", "20:00"], 6: ["06:30", "20:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 1.5, gratisDesde: 0, notaDelivery: "El delivery tiene un costo según la zona." },
    animaciones: { productos: "subir", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { vitrina: true, letrero: true, nota: "Pan caliente todo el día" },
    hornadas: { horas: ["7:00 am", "11:00 am", "4:00 pm"] },
    fiestas: { activo: true, porPersona: 10 },
    tortas: {
      activo: true, anticipacion: 48, abono: 50, mensaje: true,
      nota: "Para una torta temática, envíanos una foto de referencia por WhatsApp.",
      tamanos: [
        { id: "tam-medio", nombre: "½ kg", porciones: 10, pisos: 1, precio: 12 },
        { id: "tam-uno", nombre: "1 kg", porciones: 20, pisos: 1, precio: 22 },
        { id: "tam-uno-medio", nombre: "1½ kg", porciones: 30, pisos: 1, precio: 32 },
        { id: "tam-dos", nombre: "2 kg", porciones: 40, pisos: 2, precio: 45 },
        { id: "tam-tres", nombre: "3 kg", porciones: 60, pisos: 3, precio: 68 },
      ],
      sabores: [
        { id: "sab-vainilla", nombre: "Vainilla", color: "#F3D9A4", extra: 0 },
        { id: "sab-chocolate", nombre: "Chocolate", color: "#6B3A1F", extra: 0 },
        { id: "sab-naranja", nombre: "Naranja", color: "#F6C068", extra: 0 },
        { id: "sab-marmoleado", nombre: "Marmoleado", color: "#C79A68", extra: 0 },
        { id: "sab-zanahoria", nombre: "Zanahoria", color: "#D38B3F", extra: 2 },
        { id: "sab-red-velvet", nombre: "Red velvet", color: "#A8262F", extra: 3 },
      ],
      rellenos: [
        { id: "rel-arequipe", nombre: "Arequipe", color: "#C98A4B", extra: 0 },
        { id: "rel-pastelera", nombre: "Crema pastelera", color: "#F6E3A1", extra: 0 },
        { id: "rel-mantequilla", nombre: "Crema de mantequilla", color: "#FFF3D6", extra: 0 },
        { id: "rel-fresa", nombre: "Fresa", color: "#E04E6B", extra: 2 },
        { id: "rel-chocolate", nombre: "Chocolate", color: "#4A2414", extra: 2 },
        { id: "rel-durazno", nombre: "Durazno", color: "#F5A961", extra: 2 },
      ],
      cubiertas: [
        { id: "cub-chantilly", nombre: "Crema chantilly", color: "#FFFAF0", estilo: "crema", extra: 0 },
        { id: "cub-merengue", nombre: "Merengue", color: "#FFFFFF", estilo: "merengue", extra: 0 },
        { id: "cub-colores", nombre: "Buttercream de colores", color: "#BFE3F0", estilo: "crema", extra: 3 },
        { id: "cub-ganache", nombre: "Ganache de chocolate", color: "#4A2414", estilo: "ganache", extra: 4 },
        { id: "cub-fondant", nombre: "Fondant", color: "#F7D6E0", estilo: "fondant", extra: 8 },
      ],
      extras: [
        { id: "ext-fresas", nombre: "Fresas frescas", precio: 4, dibujo: "fruta" },
        { id: "ext-chispas", nombre: "Chispas de colores", precio: 1, dibujo: "chispas" },
        { id: "ext-flores", nombre: "Flores de azúcar", precio: 5, dibujo: "flores" },
        { id: "ext-topper", nombre: "Topper personalizado", precio: 6, dibujo: "topper" },
        { id: "ext-foto", nombre: "Foto comestible", precio: 7, dibujo: "foto" },
        { id: "ext-velas", nombre: "Velitas", precio: 1, dibujo: "velas" },
      ],
      fotos: [],
    },
    catalogo: {
      categorias: [
        { id: "pan", nombre: "Pan del día", dibujo: "canilla", nota: "Sale caliente en cada hornada.", fiesta: false, encargo: false, horas: 24 },
        { id: "salados", nombre: "Salados", dibujo: "cachito", nota: "", fiesta: false, encargo: false, horas: 24 },
        { id: "dulces", nombre: "Dulces", dibujo: "golfeado", nota: "", fiesta: false, encargo: false, horas: 24 },
        { id: "postres", nombre: "Postres", dibujo: "porcion", nota: "", fiesta: false, encargo: false, horas: 24 },
        { id: "bebidas", nombre: "Café y bebidas", dibujo: "cafe", nota: "", fiesta: false, encargo: false, horas: 24 },
        { id: "pasapalos", nombre: "Pasapalos para fiestas", dibujo: "bandeja", nota: "Por ciento o medio ciento, recién hechos para tu fiesta.", fiesta: true, encargo: true, horas: 24 },
        { id: "fiesta", nombre: "Para la fiesta", dibujo: "gorrito", nota: "Velitas, bengalas y cotillón para acompañar tu torta.", fiesta: true, encargo: false, horas: 24 },
        { id: "combos", nombre: "Combos de fiesta", dibujo: "combo", nota: "Todo listo para tu celebración.", fiesta: true, encargo: true, horas: 48 },
      ],
      productos: [
        prod("pn1", "pan", "Pan canilla", "canilla", [["Unidad", 0.5], ["3 unidades", 1.4]], { desc: "Crujiente por fuera y suave por dentro." }),
        prod("pn2", "pan", "Pan campesino", "campesino", [["Unidad", 1.8]], { desc: "De corteza gruesa, ideal para compartir." }),
        prod("pn3", "pan", "Pan de molde", "molde", [["Mediano", 2.5], ["Grande", 3.5]], { desc: "Rebanado, para sándwiches y tostadas." }),
        prod("pn4", "pan", "Pan integral", "integral", [["Unidad", 3]], { desc: "Con harina integral y semillas." }),
        prod("pn5", "pan", "Pan sobado", "sobado", [["Bolsa de 6", 2.2]], { desc: "Suave y dulcito, para el desayuno." }),
        prod("pn6", "pan", "Pan de jamón", "pan-jamon", [["Mediano", 9], ["Grande", 14]], { desc: "Con jamón, pasas y aceitunas. El de diciembre." }),

        prod("s1", "salados", "Cachito de jamón", "cachito", [["Unidad", 1.5]], { desc: "Recién horneado, relleno de jamón." }),
        prod("s2", "salados", "Cachito de jamón y queso", "cachito", [["Unidad", 1.8]], { desc: "Con jamón y queso derretido." }),
        prod("s3", "salados", "Pastelito de queso", "pastelito", [["Unidad", 1.2]], { desc: "Hojaldre crujiente con queso blanco." }),
        prod("s4", "salados", "Empanada de carne mechada", "empanada", [["Unidad", 1.5]], { desc: "De maíz, frita al momento." }),
        prod("s5", "salados", "Tequeños", "tequenos", [["Porción de 6", 3]], { desc: "De queso blanco, con salsa de la casa." }),

        prod("d1", "dulces", "Golfeado con queso", "golfeado", [["Unidad", 1.8]], { desc: "Con papelón, anís y queso rallado." }),
        prod("d2", "dulces", "Dona glaseada", "dona", [["Unidad", 1.2], ["Caja de 6", 6.5]], { desc: "Esponjosa, con glaseado y chispas." }),
        prod("d3", "dulces", "Dona de chocolate", "dona-choco", [["Unidad", 1.4]]),
        prod("d4", "dulces", "Cupcake de vainilla", "cupcake", [["Unidad", 1.8]], { desc: "Con frosting de crema y una cereza." }),
        prod("d5", "dulces", "Milhojas", "milhojas", [["Unidad", 2.5]], { desc: "Hojaldre con crema pastelera." }),
        prod("d6", "dulces", "Galletas de mantequilla", "galletas", [["Bolsa de 12", 3]]),

        prod("p1", "postres", "Torta tres leches", "tres-leches", [["Porción", 2.8]], { desc: "Húmeda y fría, con merengue y canela." }),
        prod("p2", "postres", "Quesillo", "quesillo", [["Porción", 2], ["Entero", 14]], { desc: "Cremoso, bañado en caramelo." }),
        prod("p3", "postres", "Marquesa de chocolate", "marquesa", [["Porción", 2.5]], { desc: "Galletas y crema de chocolate, bien fría." }),
        prod("p4", "postres", "Torta de chocolate", "porcion", [["Porción", 2.8]], { desc: "Bizcocho de chocolate relleno de arequipe." }),

        prod("b1", "bebidas", "Café", "cafe", [["Pequeño", 0.8], ["Grande", 1.3]], { desc: "Negro, marrón o con leche: dinos cómo lo quieres." }),
        prod("b2", "bebidas", "Chocolate caliente", "chocolate", [["Taza", 1.8]]),
        prod("b3", "bebidas", "Jugo natural", "jugo", [["Vaso", 2]], { desc: "Naranja, parchita o fresa, según la temporada." }),
        prod("b4", "bebidas", "Malta", "malta", [["Botella", 1.2]]),

        prod("f1", "pasapalos", "Tequeños de fiesta", "tequenos", [["Medio ciento", 18], ["Ciento", 34]], { desc: "Mini tequeños de queso blanco, listos para freír o ya fritos." }),
        prod("f2", "pasapalos", "Mini pastelitos", "pastelito", [["Medio ciento", 16], ["Ciento", 30]], { desc: "Surtidos: queso, carne y pollo." }),
        prod("f3", "pasapalos", "Mini cachitos", "cachito", [["Medio ciento", 20], ["Ciento", 38]], { desc: "De jamón, recién horneados." }),
        prod("f4", "pasapalos", "Mini empanadas", "empanada", [["Ciento", 32]], { desc: "De carne, pollo y queso." }),
        prod("f5", "pasapalos", "Dulces de fiesta", "besitos", [["Medio ciento", 15], ["Ciento", 28]], { desc: "Besitos de coco, suspiros y trufas." }),
        prod("f6", "pasapalos", "Bandeja mixta de pasapalos", "bandeja", [["50 piezas", 22], ["100 piezas", 42]], { desc: "Tequeños, pastelitos, cachitos y empanaditas." }),

        prod("x1", "fiesta", "Velitas de cumpleaños", "velas", [["Paquete de 12", 1.5]]),
        prod("x2", "fiesta", "Vela de número", "vela-numero", [["Unidad", 2]], { desc: "Del 0 al 9: dinos cuál en las notas del pedido." }),
        prod("x3", "fiesta", "Bengalas", "bengala", [["Paquete de 4", 2.5]], { desc: "Chispitas para el momento de la torta." }),
        prod("x4", "fiesta", "Gorritos de fiesta", "gorrito", [["Paquete de 10", 3.5]]),
        prod("x5", "fiesta", "Bolsitas de cotillón", "cotillon", [["Paquete de 10", 8]], { desc: "Con chupetas, caramelos y pitos." }),
        prod("x6", "fiesta", "Globos", "globos", [["Paquete de 12", 3]]),

        prod("c1", "combos", "Combo fiesta para 20", "combo", [["Combo", 55]], { desc: "Torta de 1 kg, un ciento de tequeños, un ciento de pasapalos surtidos y velitas." }),
        prod("c2", "combos", "Combo fiesta para 40", "combo", [["Combo", 105]], { desc: "Torta de 2 kg, dos cientos de tequeños, dos cientos de pasapalos surtidos y velitas." }),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).panaderia = P;
})();
