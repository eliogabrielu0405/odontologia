/* Plantilla Bodegón: víveres, charcutería, bebidas, chucherías y limpieza en una vitrina de estante,
   con precios como habladores amarillos, ofertas de la semana, búsqueda, y delivery gratis desde un
   monto que el dueño gradúa en su panel (Entregas y pagos → Delivery gratis desde).
   Aquí están los datos de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;

  /* Dibujos de los productos (la página los pinta cuando no hay foto): [id, nombre, forma, color, franja, detalle].
     La forma dice cómo es el empaque; los colores, cómo se ve. */
  const DIBUJOS = [
    ["harina", "Harina (paquete)", "bolsa", "#F6F1E1", "#E2231A", "#F4C430"],
    ["arroz", "Arroz", "bolsa", "#FFFFFF", "#1F5FBF", "#E2231A"],
    ["azucar", "Azúcar o sal", "bolsa", "#FFFFFF", "#E5468B", "#1F5FBF"],
    ["cafe", "Café", "bolsa", "#6B4226", "#E9B44C", "#2B1A10"],
    ["granos", "Caraotas o granos", "bolsa", "#3A3A3A", "#F6F1E1", "#C0392B"],
    ["pasta", "Pasta", "caja", "#1F5FBF", "#FFD23F", "#FFFFFF"],
    ["aceite", "Aceite", "botella", "#F2B705", "#1E8E4E", "#E2231A"],
    ["refresco", "Refresco", "botella", "#3B1F14", "#E2231A", "#E2231A"],
    ["agua", "Agua", "botella", "#CDEBFA", "#1F7FC4", "#1F7FC4"],
    ["jugo", "Jugo", "carton", "#FF9F1C", "#FFFFFF", "#2E9E44"],
    ["leche", "Leche", "carton", "#FFFFFF", "#1F5FBF", "#7EC8F0"],
    ["malta", "Malta o bebida en lata", "lata", "#2B1A10", "#F4C430", "#E2231A"],
    ["atun", "Atún o enlatado", "latabaja", "#C9D3DC", "#1F5FBF", "#E2231A"],
    ["salsa", "Salsa de tomate", "frasco", "#C62E1E", "#F6F1E1", "#2E7D32"],
    ["mayonesa", "Mayonesa", "frasco", "#FFF6D6", "#1F5FBF", "#1F5FBF"],
    ["mantequilla", "Mantequilla o margarina", "barra", "#FFD84D", "#1F5FBF", "#FFFFFF"],
    ["queso", "Queso", "queso", "#FBF3DC", "#E9DCB8", "#D8C79C"],
    ["jamon", "Jamón o embutido", "jamon", "#F0A39B", "#FBE3DF", "#C65B52"],
    ["huevos", "Huevos", "huevos", "#C9B48F", "#FFF4E0", "#A8946F"],
    ["yogurt", "Yogurt", "vaso", "#FFFFFF", "#E5468B", "#E5468B"],
    ["pan", "Pan de sándwich", "pan", "#E0A45A", "#F6E1BE", "#1F5FBF"],
    ["canilla", "Canilla o pan largo", "canilla", "#D9913E", "#F3D3A2", "#B9742B"],
    ["chocolate", "Chocolate", "chocolate", "#5A2D1A", "#E2231A", "#D8D8D8"],
    ["galletas", "Galletas", "galletas", "#1F5FBF", "#E8C07A", "#FFFFFF"],
    ["papitas", "Papitas o snacks", "snack", "#F4C430", "#E2231A", "#F7DC6F"],
    ["detergente", "Detergente", "caja", "#1F7FC4", "#FFFFFF", "#E2231A"],
    ["lavaplatos", "Lavaplatos", "frasco", "#2E9E44", "#FFFFFF", "#FFD23F"],
    ["cloro", "Cloro o limpiador", "botella", "#FFFFFF", "#1F7FC4", "#1F7FC4"],
    ["suavizante", "Suavizante", "botella", "#9B7FD4", "#FFFFFF", "#6E54B5"],
    ["papel", "Papel higiénico", "papel", "#FFFFFF", "#1F7FC4", "#E2231A"],
    ["jabon", "Jabón de baño", "jabon", "#F7B2C4", "#FFFFFF", "#E5468B"],
    ["crema", "Crema dental", "tubo", "#FFFFFF", "#E2231A", "#1F5FBF"],
    ["champu", "Champú", "botella", "#2E9E44", "#FFFFFF", "#FFFFFF"],
    ["panales", "Pañales", "caja", "#7EC8F0", "#FFFFFF", "#1F5FBF"],
    ["otro", "Bolsa de compras", "otro", "#C8955C", "#A87440", "#E2231A"],
  ];
  const OPCIONES_DIBUJO = DIBUJOS.map((d) => ({ id: d[0], nombre: d[1] }));

  // pres: lista de [tamaño, precio]. Con uno solo, la tarjeta muestra ese tamaño y su precio; con varios, «desde».
  const prod = (id, cat, nombre, dibujo, pres, extra) => Object.assign({
    id, cat, nombre, desc: "", dibujo, foto: "", antes: 0,
    precio: Math.min.apply(null, pres.map((x) => Number(x[1]) || 0)),
    presentaciones: pres.map((x) => [x[0], String(x[1])]),
    destacado: false, sugerido: false, agotado: false,
  }, extra || {});

  const P = {
    id: "bodegon",
    nombre: "Bodegón",
    rubro: "Bodegón y víveres",
    descripcion: "Un estante bien surtido en el teléfono: víveres, charcutería, bebidas, chucherías y limpieza con precios de hablador, ofertas de la semana, buscador y delivery gratis desde el monto que tú elijas. El cliente arma su compra y te la envía por WhatsApp.",
    ideal: "Bodegones, abastos, minimercados y bodegas de barrio",
    puntos: ["Delivery gratis desde el monto que elijas (de entrada, $10)", "Barra que le dice al cliente cuánto le falta", "Ofertas de la semana con precio de antes", "Charcutería por peso: ¼, ½ y 1 kg"],
    mascotas: ["cesta", "bolsa", "refresco"], // las que salen primero en el panel
    mascota: "",
    encomienda: true, // ofrece «Envío por encomienda» si el dueño lo prende en Entregas y pagos
    deliveryGratis: true, // muestra «Delivery gratis desde» en Entregas y pagos
    tipoNegocio: "GroceryStore", // para Google (schema.org)
    nombreDemo: "Bodegón La Esquina",
    vistaPrevia: "/t/bodegon/vista.webp",
    varFuente: "--f-titulos",
    botones: ".agregar, .ver, .seguir, .enviar", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["lista", "tarjetas"], // «Cómo se ve el menú»: las vistas que tiene además de la suya (cuadrícula)
    dibujos: DIBUJOS,
    galeria: [],
    textosPanel: {
      pasoCatalogo: "Pon tus productos y precios",
      boton: "Haz tu compra por WhatsApp", escanea: "Escanea y haz tu compra", compartir: "Haz tu compra aquí:", frase: "Arma tu compra del bodegón y envíala por WhatsApp.",
    },
    temas: [
      { id: "bodega", nombre: "Bodega", muestra: ["#D52B1E", "#FFD23F", "#F7F3EC"], modo: "light" },
      { id: "mercado", nombre: "Mercado", muestra: ["#1E7B45", "#FFB238", "#F4F6EF"], modo: "light",
        vars: { "--rojo": "#1E7B45", "--rojo-hondo": "#14552F", "--sobre-rojo": "#FFFFFF", "--amarillo": "#FFB238", "--fondo": "#F4F6EF", "--azulejo": "#E9EEE2", "--linea": "#DCE3D3" } },
      { id: "azul", nombre: "Azul", muestra: ["#1F5FBF", "#FFD23F", "#F3F6FB"], modo: "light",
        vars: { "--rojo": "#1F5FBF", "--rojo-hondo": "#15428A", "--sobre-rojo": "#FFFFFF", "--fondo": "#F3F6FB", "--azulejo": "#E6ECF5", "--linea": "#D7E0EE" } },
      { id: "noche", nombre: "Noche", muestra: ["#15110F", "#FF4A3D", "#FFD23F"], modo: "dark",
        vars: { "--rojo": "#E12618", "--rojo-hondo": "#9E2017", "--fondo": "#15110F", "--tarjeta": "#211C19", "--azulejo": "#2A2420", "--tinta": "#F7F1EA",
          "--gris": "#B4A99E", "--linea": "#3A322C", "--campo": "#1A1513" } },
      { id: "cosecha", nombre: "Cosecha", muestra: ["#2E7D32",  "#E8452C",  "#F5F8EF"], modo: "light",
        vars: { "--rojo": "#2E7D32", "--rojo-hondo": "#1F5A23", "--sobre-rojo": "#FFFFFF", "--amarillo": "#FFB238", "--fondo": "#F5F8EF", "--azulejo": "#E8EFDC", "--linea": "#D8E3C9" } },
      { id: "kraft", nombre: "Kraft", muestra: ["#1B1A17",  "#C9A66B",  "#F3EADB"], modo: "light",
        vars: { "--rojo": "#1B1A17", "--rojo-hondo": "#000000", "--sobre-rojo": "#FFFFFF", "--amarillo": "#E0B65A", "--fondo": "#F3EADB", "--azulejo": "#EADDC6", "--linea": "#DCCBAE" } },
      { id: "neon", nombre: "Neón 24h", muestra: ["#0E1110",  "#2EE68A",  "#FFD23F"], modo: "dark",
        vars: { "--rojo": "#0E7A48", "--rojo-hondo": "#0A5C36", "--fondo": "#0E1110", "--tarjeta": "#171C1A", "--azulejo": "#1F2623", "--tinta": "#ECF7F1", "--gris": "#A5B5AD", "--linea": "#2B3531", "--campo": "#121614" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--rojo"] = c.principal;
        v["--sobre-rojo"] = col.sobre(c.principal);
        v["--rojo-hondo"] = col.mezclar(c.principal, "#000000", 0.3);
      }
      if (c.acento) { v["--amarillo"] = c.acento; v["--sobre-amarillo"] = col.sobre(c.acento); }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--fondo"] = c.fondo;
        v["--tarjeta"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--azulejo"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.1 : 0.04);
        v["--tinta"] = oscuro ? "#F7F1EA" : "#1C1714";
        v["--gris"] = oscuro ? "#B4A99E" : "#6B625A";
        v["--linea"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.16 : 0.09);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.2) : "#ffffff";
      }
      return v;
    },
    agotados: [{ ruta: "catalogo.productos", titulo: "Productos" }],
    // Con varios tamaños (¼ kg, ½ kg, 1 kg…), el stock va por tamaño
    stock: [{ ruta: "catalogo.productos", titulo: "Productos", variantes: (p) => (Array.isArray(p.presentaciones) ? p.presentaciones : []).filter((x) => Array.isArray(x) && String(x[0] || "").trim() && Number(String(x[1] || "").replace(/[^0-9.,]/g, "").replace(",", ".")) > 0).map((x) => x[0]) }],
    secciones: [
      {
        id: "menu", titulo: "Productos", intro: "Tus pasillos y lo que hay en cada uno. El delivery gratis se gradúa en Entregas y pagos.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Pasillos (categorías)", item: "pasillo", titulo: "nombre", prefijoId: "cat", maximo: 16,
            ayuda: "Son los botones de arriba de la página. Cada uno sale con su dibujo.",
            nuevo: { nombre: "Nuevo pasillo", dibujo: "otro", nota: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo del botón", opciones: OPCIONES_DIBUJO, lista: true },
              { tipo: "texto", clave: "nota", etiqueta: "Nota debajo del título", max: 120, ayuda: "Opcional. Ej: «Cortamos al momento»." },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Productos", item: "producto", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Producto nuevo", desc: "", dibujo: "otro", precio: 1, antes: 0, presentaciones: [], foto: "", destacado: false, sugerido: false, agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Harina de maíz" },
              { tipo: "selector", clave: "cat", etiqueta: "Pasillo", opciones: { desde: "catalogo.categorias" } },
              { tipo: "pares", clave: "presentaciones", dinero: true, etiqueta: "Tamaños y precios", max: 6, boton: "Agregar tamaño", placeholderA: "Ej: 1 kg", placeholderB: "Precio en $, ej: 1.20",
                ayuda: "Con un solo tamaño, sale debajo del nombre. Con varios (¼ kg, ½ kg, 1 kg), el cliente elige. Si no pones ninguno, se usa el precio de abajo." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio (si no tiene tamaños)" },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las ofertas: sale tachado y con el % de descuento. Solo en productos con un precio. Déjalo en 0 si no está en oferta." },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo", opciones: OPCIONES_DIBUJO, lista: true, ayuda: "Sale si no le pones foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto (opcional)", max: 800, galeria: false, ayuda: "Mejor cuadrada y con fondo claro." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 160, placeholder: "Ej: Ideal para arepas" },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Sale en «Ofertas de la semana»", ayuda: "La fila de arriba de la página." },
              { tipo: "interruptor", clave: "sugerido", etiqueta: "Sugerirlo para llegar al delivery gratis", ayuda: "Sale en el pedido cuando al cliente le falta poco. Ideal para chucherías, refrescos y pan." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado hoy" },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "ofertas", nombre: "Ofertas de la semana" },
      { id: "secciones", nombre: "Todos los productos", fija: true },
    ],
    apariencia: [
      { tipo: "interruptor", ruta: "portada.estante", etiqueta: "Estante dibujado en la portada", ayuda: "Una repisa con tus productos (los que no tienen foto)." },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en la portada", max: 40, placeholder: "Ej: Abierto todos los días", ayuda: "Una frase corta debajo del nombre. Déjala vacía para quitarla." },
      { tipo: "interruptor", ruta: "menu.buscador", etiqueta: "Buscador de productos" },
      { tipo: "texto", ruta: "menu.tituloOfertas", etiqueta: "Título de las ofertas", max: 30, placeholder: "Ofertas de la semana" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Tu bodegón de confianza",
      descripcion: "Víveres, charcutería, bebidas, chucherías y limpieza. Arma tu compra y envíala por WhatsApp.",
      direccion: "Calle Principal, esquina con Av. 3",
      horario: { 0: ["08:00", "20:00"], 1: ["07:00", "22:00"], 2: ["07:00", "22:00"], 3: ["07:00", "22:00"], 4: ["07:00", "22:00"], 5: ["07:00", "23:00"], 6: ["07:00", "23:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 1.5, gratisDesde: 10, notaDelivery: "El delivery tiene un costo según la zona." },
    animaciones: { productos: "subir", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { estante: true, nota: "Abierto todos los días" },
    menu: { buscador: true, tituloOfertas: "Ofertas de la semana" },
    catalogo: {
      categorias: [
        { id: "viveres", nombre: "Víveres", dibujo: "harina", nota: "" },
        { id: "charcuteria", nombre: "Charcutería", dibujo: "queso", nota: "Cortamos al momento." },
        { id: "lacteos", nombre: "Lácteos y huevos", dibujo: "leche", nota: "" },
        { id: "panaderia", nombre: "Panadería", dibujo: "canilla", nota: "Pan del día." },
        { id: "bebidas", nombre: "Bebidas", dibujo: "refresco", nota: "Se entregan frías." },
        { id: "chucherias", nombre: "Chucherías", dibujo: "chocolate", nota: "" },
        { id: "limpieza", nombre: "Limpieza", dibujo: "detergente", nota: "" },
        { id: "personal", nombre: "Cuidado personal", dibujo: "champu", nota: "" },
      ],
      productos: [
        prod("v1", "viveres", "Harina de maíz", "harina", [["1 kg", 1.2]], { antes: 1.4, destacado: true, desc: "Precocida, para arepas y empanadas" }),
        prod("v2", "viveres", "Arroz blanco", "arroz", [["1 kg", 1.4]]),
        prod("v3", "viveres", "Pasta larga", "pasta", [["1 kg", 1.8]]),
        prod("v4", "viveres", "Aceite vegetal", "aceite", [["1 L", 3.2]], { antes: 3.6, destacado: true }),
        prod("v5", "viveres", "Azúcar", "azucar", [["1 kg", 1.3]]),
        prod("v6", "viveres", "Café molido", "cafe", [["250 g", 3.5], ["500 g", 6.6]], { destacado: true }),
        prod("v7", "viveres", "Caraotas negras", "granos", [["1 kg", 2.2]]),
        prod("v8", "viveres", "Atún en aceite", "atun", [["Lata 140 g", 1.9]]),
        prod("v9", "viveres", "Salsa de tomate", "salsa", [["397 g", 1.6]]),
        prod("v10", "viveres", "Mayonesa", "mayonesa", [["445 g", 3.1]]),

        prod("c1", "charcuteria", "Queso blanco duro", "queso", [["¼ kg", 2], ["½ kg", 3.9], ["1 kg", 7.5]], { destacado: true }),
        prod("c2", "charcuteria", "Jamón de pierna", "jamon", [["¼ kg", 2.8], ["½ kg", 5.5], ["1 kg", 10.8]]),
        prod("c3", "charcuteria", "Mortadela", "jamon", [["¼ kg", 1.3], ["½ kg", 2.5], ["1 kg", 4.8]]),

        prod("l1", "lacteos", "Leche completa", "leche", [["1 L", 1.9]]),
        prod("l2", "lacteos", "Huevos", "huevos", [["Media cartera (15)", 3.2], ["Cartón de 30", 6]], { destacado: true }),
        prod("l3", "lacteos", "Mantequilla", "mantequilla", [["250 g", 2.4]]),
        prod("l4", "lacteos", "Yogurt de fresa", "yogurt", [["1 L", 2.6]]),

        prod("p1", "panaderia", "Canilla", "canilla", [["Unidad", 0.6]], { sugerido: true, desc: "Recién horneada" }),
        prod("p2", "panaderia", "Pan de sándwich", "pan", [["500 g", 2.3]]),

        prod("b1", "bebidas", "Refresco de cola", "refresco", [["Lata 355 ml", 0.8], ["Botella 2 L", 2.1]], { sugerido: true }),
        prod("b2", "bebidas", "Agua mineral", "agua", [["600 ml", 0.5], ["Botellón 5 L", 1.8]], { sugerido: true }),
        prod("b3", "bebidas", "Jugo de naranja", "jugo", [["1 L", 2.2]]),
        prod("b4", "bebidas", "Malta", "malta", [["Lata 355 ml", 0.9]], { sugerido: true }),

        prod("h1", "chucherias", "Chocolate con leche", "chocolate", [["Barra 30 g", 0.9]], { sugerido: true }),
        prod("h2", "chucherias", "Galletas de soda", "galletas", [["Paquete", 1.2]]),
        prod("h3", "chucherias", "Papitas fritas", "papitas", [["Bolsa grande", 1.5]], { sugerido: true }),

        prod("k1", "limpieza", "Detergente en polvo", "detergente", [["1 kg", 3.2]], { antes: 3.8, destacado: true }),
        prod("k2", "limpieza", "Lavaplatos en crema", "lavaplatos", [["500 g", 1.7]]),
        prod("k3", "limpieza", "Cloro", "cloro", [["1 L", 1.2]]),
        prod("k4", "limpieza", "Papel higiénico", "papel", [["4 rollos", 2.4], ["12 rollos", 6.5]]),

        prod("s1", "personal", "Jabón de baño", "jabon", [["Pack de 3", 2.2]]),
        prod("s2", "personal", "Crema dental", "crema", [["100 ml", 1.8]]),
        prod("s3", "personal", "Champú", "champu", [["400 ml", 3.9]]),
        prod("s4", "personal", "Pañales talla G", "panales", [["Paquete de 30", 9.5]]),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).bodegon = P;
})();
