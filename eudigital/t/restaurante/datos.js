/* Plantilla Restaurante: la mesa de la casa. Arriba, los platos insignia pasan uno por uno sobre una mesa
   redonda vista desde arriba (core/mesa.js); después los especiales, la carta con buscador y filtros, la
   visita y el pedido por WhatsApp. Precios en bolívares con la referencia en dólares (o al revés, con un
   toque en la tasa del BCV). Aquí están los datos de fábrica, los temas y lo que el dueño puede editar. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/restaurante/img/";
  const CARTA = IMG + "carta/", MESA = IMG + "mesa/";
  const prod = (cat, id, nombre, desc, precio, extra) => Object.assign({
    id, cat, nombre, desc: desc || "", precio, foto: CARTA + id + ".webp", etiqueta: "", agotado: false,
    insignia: false, fotoMesa: "", linea: "", detalles: "", ing: [],
  }, extra || {});
  const FOTOS_CARTA = ["brasa-burger", "doble-cheddar", "crispy", "smash", "pizza-casa", "margarita", "pepperoni", "diavola", "hawaiana", "vegetariana",
    "arroz-casa", "carbonara", "bowl", "tequenos", "papas", "salchipapa", "pepito", "glup-cola", "glup-pina"];
  const FOTOS_MESA = ["hamburguesa", "pizza", "arroz", "pasta", "bowl"];

  const P = {
    id: "restaurante",
    nombre: "Restaurante",
    rubro: "Restaurante",
    descripcion: "Tus platos insignia pasan uno por uno sobre una mesa redonda al bajar, con los ingredientes flotando alrededor. Después, los especiales de la casa y la carta completa con buscador. Precios en bolívares con la referencia en dólares, y el pedido llega por WhatsApp.",
    ideal: "Restaurantes, parrillas, pizzerías y cocinas de autor",
    puntos: ["Portada con tus platos insignia girando sobre la mesa", "Especiales de la casa que se piden con un toque", "Carta con buscador y filtros por categoría", "Precio en Bs con referencia en $, a la tasa del BCV"],
    nombreDemo: "Casa Brasa",
    vistaPrevia: "/t/restaurante/vista.webp",
    varFuente: "--m-f-titulos",
    botones: ".agregar, .mesa-pedir, .bt", // los botones de texto que cambian con «Forma de los botones»
    vitrina: { antes: "#especiales" }, // dónde salen las «Fotos de portada»
    vistas: ["cuadricula", "tarjetas"],
    galeria: FOTOS_MESA.map((id) => ({ src: MESA + id + ".webp", nombre: "plato " + id }))
      .concat(FOTOS_CARTA.map((id) => ({ src: CARTA + id + ".webp", nombre: id }))),
    temas: [
      { id: "brasa", nombre: "Brasa", muestra: ["#15110E", "#BF4E26", "#F0A35E"], modo: "dark" },
      { id: "pizarra", nombre: "Pizarra", muestra: ["#0E1714", "#9C2E26", "#D8B25C"], modo: "dark",
        vars: { "--m-fondo": "#0E1714", "--m-fondo-2": "#15211D", "--m-mesa": "#1F2C27", "--m-mesa-2": "#101A16", "--m-borde": "#26352F",
          "--m-aro-txt": "rgba(239,232,218,.40)", "--m-plato": "#22282A", "--m-plato-borde": "#121618", "--m-tinta": "#EFE8DA", "--m-suave": "#A9B5AC",
          "--m-acento": "#D8B25C", "--m-boton": "#9C2E26", "--m-sobre-boton": "#FFF6EE", "--m-linea": "rgba(239,232,218,.16)", "--m-crema": "#EFE8DA", "--m-sobre-crema": "#0E1714", "--m-campo": "#0A110F" } },
      { id: "marmol", nombre: "Mármol", muestra: ["#F4F0E8", "#221C17", "#A8502A"], modo: "light",
        vars: { "--m-fondo": "#F4F0E8", "--m-fondo-2": "#FFFFFF", "--m-mesa": "#EFEAE1", "--m-mesa-2": "#DCD4C7", "--m-borde": "#CFC5B6",
          "--m-aro-txt": "rgba(34,28,23,.42)", "--m-plato": "#FFFFFF", "--m-plato-borde": "#D9D2C6", "--m-tinta": "#221C17", "--m-suave": "#665B51",
          "--m-acento": "#A8502A", "--m-boton": "#221C17", "--m-sobre-boton": "#F4F0E8", "--m-linea": "rgba(34,28,23,.14)", "--m-veta": "rgba(110,98,86,.35)", "--m-vetas": ".5",
          "--m-crema": "#221C17", "--m-sobre-crema": "#F4F0E8", "--m-campo": "#FFFFFF" } },
      { id: "oliva", nombre: "Oliva", muestra: ["#1C1F14", "#D9852F", "#E6B94A"], modo: "dark",
        vars: { "--m-fondo": "#1C1F14", "--m-fondo-2": "#252919", "--m-mesa": "#2E331F", "--m-mesa-2": "#181B10", "--m-borde": "#363C25",
          "--m-aro-txt": "rgba(241,238,220,.40)", "--m-plato": "#2A2B24", "--m-plato-borde": "#15160F", "--m-tinta": "#F1EEDC", "--m-suave": "#B9B79C",
          "--m-acento": "#E6B94A", "--m-boton": "#D9852F", "--m-sobre-boton": "#1C1F14", "--m-linea": "rgba(241,238,220,.16)", "--m-crema": "#F1EEDC", "--m-sobre-crema": "#1C1F14", "--m-campo": "#14160E" } },
      { id: "terraza", nombre: "Terraza", muestra: ["#FBF4EC",  "#A4462A",  "#3E6B48"], modo: "light",
        vars: { "--m-fondo": "#FBF4EC", "--m-fondo-2": "#FFFFFF", "--m-mesa": "#F3E7DA", "--m-mesa-2": "#E3D2BF", "--m-borde": "#D9C5AF", "--m-aro-txt": "rgba(46,28,18,.42)", "--m-plato": "#FFFFFF", "--m-plato-borde": "#E2D4C4", "--m-tinta": "#2E1C12", "--m-suave": "#6E5646", "--m-acento": "#3E6B48", "--m-boton": "#A4462A", "--m-sobre-boton": "#FFFFFF", "--m-linea": "rgba(46,28,18,.14)", "--m-crema": "#2E1C12", "--m-sobre-crema": "#FBF4EC", "--m-campo": "#FFFFFF" } },
      { id: "mar", nombre: "Mar", muestra: ["#F4F7FB",  "#173B6C",  "#D9A441"], modo: "light",
        vars: { "--m-fondo": "#F4F7FB", "--m-fondo-2": "#FFFFFF", "--m-mesa": "#E9EFF7", "--m-mesa-2": "#D3DEEC", "--m-borde": "#C6D3E4", "--m-aro-txt": "rgba(16,32,56,.42)", "--m-plato": "#FFFFFF", "--m-plato-borde": "#D5DEEA", "--m-tinta": "#102038", "--m-suave": "#4E5D72", "--m-acento": "#8A6420", "--m-boton": "#173B6C", "--m-sobre-boton": "#FFFFFF", "--m-linea": "rgba(16,32,56,.14)", "--m-crema": "#102038", "--m-sobre-crema": "#F4F7FB", "--m-campo": "#FFFFFF" } },
      { id: "vino", nombre: "Vino", muestra: ["#1A0D11",  "#B0324A",  "#E8D3B0"], modo: "dark",
        vars: { "--m-fondo": "#1A0D11", "--m-fondo-2": "#241318", "--m-mesa": "#2E1A20", "--m-mesa-2": "#140A0D", "--m-borde": "#3A2229", "--m-aro-txt": "rgba(242,230,222,.40)", "--m-plato": "#2A2024", "--m-plato-borde": "#140E10", "--m-tinta": "#F2E6DE", "--m-suave": "#C2ADA8", "--m-acento": "#E8D3B0", "--m-boton": "#A12C43", "--m-sobre-boton": "#FFF4F2", "--m-linea": "rgba(242,230,222,.16)", "--m-crema": "#F2E6DE", "--m-sobre-crema": "#1A0D11", "--m-campo": "#12090C" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) { v["--m-boton"] = c.principal; v["--m-sobre-boton"] = col.sobre(c.principal); }
      if (c.acento) v["--m-acento"] = c.acento;
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35, hacia = oscuro ? "#ffffff" : "#000000";
        v["--m-fondo"] = c.fondo;
        v["--m-fondo-2"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.06) : "#ffffff";
        v["--m-mesa"] = col.mezclar(c.fondo, hacia, oscuro ? 0.1 : 0.03);
        v["--m-mesa-2"] = col.mezclar(c.fondo, "#000000", oscuro ? 0.3 : 0.1);
        v["--m-borde"] = col.mezclar(c.fondo, hacia, oscuro ? 0.14 : 0.16);
        v["--m-plato"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.1) : "#ffffff";
        v["--m-plato-borde"] = col.mezclar(c.fondo, "#000000", 0.35);
        v["--m-tinta"] = oscuro ? "#F4EADB" : "#221C17";
        v["--m-suave"] = oscuro ? "#C2B4A2" : "#665B51";
        v["--m-aro-txt"] = oscuro ? "rgba(244,234,219,.40)" : "rgba(34,28,23,.42)";
        v["--m-linea"] = oscuro ? "rgba(244,234,219,.16)" : "rgba(34,28,23,.14)";
        v["--m-crema"] = oscuro ? "#F4EADB" : "#221C17";
        v["--m-sobre-crema"] = oscuro ? "#15110E" : "#F4F0E8";
        v["--m-campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.25) : "#ffffff";
      }
      return v;
    },
    mascotas: ["olla", "empanada", "cafe"], // las que salen primero en el panel
    tipoNegocio: "Restaurant", // para Google (schema.org)
    agotados: [{ ruta: "catalogo.productos", titulo: "Platos" }, { ruta: "especiales.lista", titulo: "Especiales" }],
    stock: [{ ruta: "catalogo.productos", titulo: "Platos" }, { ruta: "especiales.lista", titulo: "Especiales" }],
    secciones: [
      {
        id: "carta", titulo: "Carta",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", prefijoId: "cat", maximo: 10,
            ayuda: "Son los filtros de la carta. Los platos insignia salen además en «Destacados».",
            nuevo: { nombre: "Nueva categoría" },
            campos: [{ tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 22, requerido: true }] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Platos", item: "plato", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Plato nuevo", desc: "", precio: 8, foto: "", etiqueta: "", agotado: false, insignia: false, fotoMesa: "", linea: "", detalles: "", ing: [] },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 800, galeria: true, ayuda: "Mejor cuadrada. En la carta sale redonda." },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 50, requerido: true },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio", ayuda: "En dólares; la página lo muestra también en bolívares. Si lo dejas en 0 sale «Precio por confirmar»." },
              { tipo: "area", clave: "desc", etiqueta: "Lo que trae", max: 200, ayuda: "El buscador también encuentra los platos por estos ingredientes." },
              { tipo: "texto", clave: "etiqueta", etiqueta: "Etiqueta", max: 18, placeholder: "Nuevo, Picante, Para dos…", ayuda: "Opcional. Sale en una pastilla junto al nombre." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado hoy" },
              { tipo: "interruptor", clave: "insignia", etiqueta: "Plato insignia", ayuda: "Sale en la mesa grande de la portada y en «Destacados». Hasta 8." },
              { tipo: "foto", clave: "fotoMesa", etiqueta: "Foto vista desde arriba", max: 900, galeria: true, si: { ruta: "insignia" }, ayuda: "Opcional. El plato fotografiado desde arriba queda mejor sobre la mesa. Si no subes una, se usa la foto de la carta, recortada en círculo." },
              { tipo: "texto", clave: "linea", etiqueta: "Frase corta", max: 40, si: { ruta: "insignia" }, placeholder: "Carne a la brasa · 200 g" },
              { tipo: "texto", clave: "detalles", etiqueta: "Lo que lo hace especial", max: 60, si: { ruta: "insignia" }, placeholder: "Cheddar, tocineta, papas rústicas", ayuda: "Separado por comas. Salen como pastillas (hasta 4)." },
              { tipo: "multi", clave: "ing", etiqueta: "Ingredientes que flotan", opciones: K.ingredientes, si: { ruta: "insignia" }, ayuda: "Elige hasta 4. Flotan alrededor del plato en la portada." },
            ] },
        ],
      },
      {
        id: "especiales", titulo: "Especiales",
        campos: [
          { tipo: "interruptor", ruta: "especiales.ver", etiqueta: "Mostrar los especiales de la casa" },
          { tipo: "texto", ruta: "especiales.titulo", etiqueta: "Título", max: 40, si: { ruta: "especiales.ver" }, ayuda: "La última palabra sale en cursiva y de color." },
          { tipo: "area", ruta: "especiales.texto", etiqueta: "Texto de presentación", max: 160, si: { ruta: "especiales.ver" } },
          { tipo: "lista", ruta: "especiales.lista", etiqueta: "Especiales", item: "especial", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "esp", maximo: 8,
            si: { ruta: "especiales.ver" },
            nuevo: { nombre: "Especial nuevo", desc: "", precio: 10, foto: "", etiqueta: "Por tiempo limitado", agotado: false },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 900, galeria: true, ayuda: "Mejor un plato visto desde arriba." },
              { tipo: "texto", clave: "etiqueta", etiqueta: "Etiqueta", max: 24, placeholder: "Solo los martes" },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true },
              { tipo: "area", clave: "desc", etiqueta: "Qué incluye", max: 180 },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado hoy" },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "especiales", nombre: "Platos especiales" },
      { id: "carta", nombre: "La carta", fija: true },
      { id: "visita", nombre: "Reservar mesa" },
    ],
    apariencia: [
      { tipo: "interruptor", ruta: "portada.mesa", etiqueta: "Mesa con los platos insignia", ayuda: "La portada animada. Si la apagas, la página empieza con tu nombre y la carta." },
      { tipo: "texto", ruta: "portada.aro", etiqueta: "Texto grabado en el borde de la mesa", max: 40, si: { ruta: "portada.mesa" }, placeholder: "Tu nombre · tu ciudad", ayuda: "Si lo dejas vacío sale el nombre de tu negocio." },
      { tipo: "texto", ruta: "portada.titulo", etiqueta: "Nombre de la sección", max: 24, si: { ruta: "portada.mesa" }, placeholder: "Platos insignia" },
      { tipo: "texto", ruta: "carta.kicker", etiqueta: "Antetítulo de la carta", max: 30 },
      { tipo: "texto", ruta: "carta.titulo", etiqueta: "Título de la carta", max: 40, ayuda: "La última palabra sale en cursiva y de color." },
      { tipo: "area", ruta: "carta.texto", etiqueta: "Texto de la carta", max: 200 },
      { tipo: "interruptor", ruta: "carta.sonido", etiqueta: "Sonido al pasar los platos", ayuda: "Un clic suave. Quien visita lo puede apagar o prender con el botón del altavoz." },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Cocina a la brasa",
      descripcion: "Hamburguesas a la brasa, pizzas de horno de piedra, arroces y pastas. Pide en la mesa, para llevar o por delivery.",
      direccion: "Calle Real, frente a la plaza",
      horario: { 0: ["12:00", "22:00"], 1: ["", ""], 2: ["12:00", "22:30"], 3: ["12:00", "22:30"], 4: ["12:00", "22:30"], 5: ["12:00", "23:30"], 6: ["12:00", "23:30"] },
    },
    pedidos: { tipos: ["delivery", "llevar", "aqui"] },
    animaciones: { productos: "ninguna", boton: "ninguna" },
    portada: { mesa: true, aro: "", titulo: "Platos insignia" },
    carta: { kicker: "Nuestra carta", titulo: "Pide lo que se te antoje.", texto: "De la brasa a la mesa: hamburguesas, pizzas de horno de piedra, arroces y pastas. Busca por plato o por ingrediente.", sonido: true },
    especiales: {
      ver: true,
      titulo: "Hechos para compartir.",
      texto: "Combos y promociones de la semana, para la mesa o para la casa. Con un toque se suman a tu pedido.",
      lista: [
        { id: "esp-combo", nombre: "Combo Brasa para dos", desc: "Dos Brasa Burger, una ración grande de papas rústicas y dos refrescos.", precio: 19, foto: MESA + "hamburguesa.webp", etiqueta: "Para compartir", agotado: false },
        { id: "esp-martes", nombre: "Martes de pizza", desc: "Pizza de la casa familiar y refresco de 1 litro, solo los martes.", precio: 13, foto: MESA + "pizza.webp", etiqueta: "Solo martes", agotado: false },
        { id: "esp-mediodia", nombre: "Almuerzo del día", desc: "Arroz de la casa con huevo frito, ensalada y bebida. De 12 a 3.", precio: 7, foto: MESA + "bowl.webp", etiqueta: "Mediodía", agotado: false },
      ],
    },
    catalogo: {
      categorias: [
        { id: "hamburguesas", nombre: "Hamburguesas" },
        { id: "pizzas", nombre: "Pizzas" },
        { id: "arroces", nombre: "Arroces y pastas" },
        { id: "compartir", nombre: "Para compartir" },
        { id: "bebidas", nombre: "Bebidas" },
      ],
      productos: [
        prod("hamburguesas", "brasa-burger", "Brasa Burger", "Carne de res a la brasa de 200 g, cheddar, tocineta, tomate, lechuga y salsa de la casa. Con papas.", 8.5,
          { etiqueta: "La de la casa", insignia: true, fotoMesa: MESA + "hamburguesa.webp", linea: "Carne a la brasa · 200 g", detalles: "Cheddar, Tocineta, Papas rústicas", ing: ["tocineta-tira", "tomate", "hojas", "cebolla"] }),
        prod("hamburguesas", "doble-cheddar", "Doble cheddar", "Dos carnes smash, doble cheddar, papitas, cebolla y salsa tártara.", 10),
        prod("hamburguesas", "crispy", "Crispy de pollo", "Pechuga empanizada crujiente, lechuga, tomate y mayonesa de ajo.", 7.5),
        prod("hamburguesas", "smash", "Smash clásica", "Carne smash, queso amarillo, cebolla a la plancha y pepinillos.", 6.5),
        prod("pizzas", "pizza-casa", "Pizza de la casa", "Mitad pepperoni, mitad champiñones con jamón. Mozzarella y albahaca. Familiar, 8 porciones.", 12,
          { insignia: true, fotoMesa: MESA + "pizza.webp", linea: "Horno de piedra · 8 porciones", detalles: "Pepperoni, Champiñón, Mozzarella", ing: ["pepperoni", "champi", "hoja-albahaca", "aceitunas"] }),
        prod("pizzas", "margarita", "Margarita", "Salsa de tomate, mozzarella fresca y albahaca.", 9),
        prod("pizzas", "pepperoni", "Pepperoni", "Mozzarella y doble pepperoni.", 11),
        prod("pizzas", "diavola", "Diavola", "Pepperoni, jalapeño y ají picante.", 11.5, { etiqueta: "Picante" }),
        prod("pizzas", "hawaiana", "Hawaiana", "Jamón, piña y mozzarella.", 11),
        prod("pizzas", "vegetariana", "Vegetariana", "Pimentón, champiñón, aceituna, maíz y cebolla.", 10.5),
        prod("arroces", "arroz-casa", "Arroz de la casa", "Arroz salteado al wok con pollo, cerdo, vegetales y salsa de soya.", 9,
          { insignia: true, fotoMesa: MESA + "arroz.webp", linea: "Al wok · para dos", detalles: "Pollo, Cerdo, Vegetales", ing: ["pollo", "pimenton", "maiz", "hojas"] }),
        prod("arroces", "carbonara", "Carbonara", "Espagueti con tocineta, crema, yema y queso parmesano.", 8.5,
          { insignia: true, fotoMesa: MESA + "pasta.webp", linea: "Pasta al dente · receta clásica", detalles: "Tocineta, Parmesano, Pimienta", ing: ["tocineta", "hoja-albahaca", "feta", "champi"] }),
        prod("arroces", "bowl", "Bowl de arroz y huevo", "Arroz salteado con kimchi, cebollín, ajonjolí y huevo frito.", 8,
          { etiqueta: "Picante", insignia: true, fotoMesa: MESA + "bowl.webp", linea: "Arroz salteado · huevo frito", detalles: "Kimchi, Cebollín, Ajonjolí", ing: ["aji", "cebolla", "hojas", "maiz"] }),
        prod("compartir", "tequenos", "Tequeños (12)", "Queso blanco envuelto en masa crujiente, con salsa de la casa.", 6),
        prod("compartir", "papas", "Papas rústicas", "Papas cortadas a mano con sal de ajo y salsas.", 3.5),
        prod("compartir", "salchipapa", "Salchipapa", "Papas, salchicha, queso rallado y salsas.", 5),
        prod("compartir", "pepito", "Pepito", "Pan canilla, carne, pollo, queso, papitas y salsas.", 9),
        prod("bebidas", "glup-cola", "Refresco de cola", "Botella de 1,5 L.", 2),
        prod("bebidas", "glup-pina", "Refresco de piña", "Botella de 1,5 L.", 2),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).restaurante = P;
})();
