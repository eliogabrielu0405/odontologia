/* Plantilla Agropecuaria: productos para el campo y alimento animal.
   Arriba un banner con foto del campo, debajo la franja amarilla con la hora de cierre,
   luego lo más vendido y la lista de productos por categoría, cada uno con su presentación
   (saco de 40 kg, rollo de 25 m…). El cliente arma el pedido y lo envía por WhatsApp.
   Aquí están los datos de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/agropecuaria/img/";
  const f = (n) => IMG + n + "-g.webp";

  const prod = (id, cat, nombre, presentacion, precio, foto, extra) => Object.assign({
    id, cat, nombre, presentacion, precio, antes: 0, foto: f(foto), desc: "", palabras: [], destacado: false, agotado: false,
  }, extra || {});

  // Los temas claros comparten el suelo claro y la tinta; cambia el color de los botones
  const CLARO = { "--suelo": "#F1F3EC", "--hoja": "#FFFFFF", "--hoja-2": "#E7EBE1", "--texto": "#1C2A1E", "--gris": "#4C584E", "--regla": "#CDD5C6", "--oferta-texto": "#A3361A" };
  const OSCURO = { "--hoja": "#1F2A22", "--hoja-2": "#29362C", "--texto": "#EEF2EA", "--gris": "#AAB6AB", "--regla": "#38473C", "--oferta-texto": "#FF9C7E", "--cabeza": "#0E140F" };

  const P = {
    id: "agropecuaria",
    nombre: "Agropecuaria",
    rubro: "Productos para el campo",
    descripcion: "Para agropecuarias y ventas de alimento animal. Arriba la foto del campo y la hora de cierre, luego lo más vendido y la lista de productos con su presentación (saco, kilo, rollo) y su precio. Tu cliente arma el pedido y te lo envía por WhatsApp.",
    ideal: "Agropecuarias, ventas de alimento para animales, semillas, fertilizantes y ferretería del campo",
    puntos: ["La hora de cierre a la vista, apenas abren la página", "Lo más vendido primero, sin vueltas", "Cada producto con su presentación: saco de 40 kg, kilo, rollo…", "Precio en dólares y bolívares"],
    mascotas: ["mazorca", "cesta"], // las que salen primero en el panel
    mascota: "",
    encomienda: true, // ofrece «Envío por encomienda» si el dueño lo prende en Entregas y pagos
    deliveryGratis: true,
    vitrina: false, // sin «Fotos de portada»: el banner ya es la foto grande
    tipoNegocio: "Store",
    nombreDemo: "Agropecuaria El Samán",
    vistaPrevia: "/t/agropecuaria/vista.webp",
    varFuente: "--f-titulos",
    botones: ".agregar, .btn, .wa, .ver, .seguir, .enviar", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["cuadricula", "tarjetas"],
    galeria: [],
    textosPanel: {
      pasoCatalogo: "Pon tus categorías, tus productos con su presentación y sus precios",
      boton: "Mira nuestros productos", escanea: "Escanea y mira nuestros productos", compartir: "Mira nuestros productos para el campo:", frase: "Elige tus productos y pide por WhatsApp.",
    },
    temas: [
      { id: "potrero", nombre: "Verde potrero", muestra: ["#2E6B3F", "#F2B705", "#F1F3EC"], modo: "light" },
      { id: "tierra", nombre: "Tierra roja", muestra: ["#8E3B1F", "#EBB43A", "#F0EFEA"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#8E3B1F", "--principal-hondo": "#702D17", "--sobre-principal": "#FFFFFF", "--maiz": "#EBB43A", "--suelo": "#F0EFEA", "--hoja-2": "#E8E4DD", "--regla": "#D6D0C6" }) },
      { id: "cielo", nombre: "Cielo llanero", muestra: ["#1F5F8B", "#F2B705", "#EDF2F5"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#1F5F8B", "--principal-hondo": "#174A6D", "--sobre-principal": "#FFFFFF", "--suelo": "#EDF2F5", "--hoja-2": "#E0E8EE", "--regla": "#C9D5DE" }) },
      { id: "hacienda", nombre: "Café de hacienda", muestra: ["#5B3A24", "#E3A72F", "#F0EEEA"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#5B3A24", "--principal-hondo": "#462C1B", "--sobre-principal": "#FFFFFF", "--maiz": "#E3A72F", "--suelo": "#F0EEEA", "--hoja-2": "#E6E2DC", "--regla": "#D3CCC2" }) },
      { id: "sabana", nombre: "Sabana", muestra: ["#56651A", "#F2B705", "#F1F2E8"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#56651A", "--principal-hondo": "#434F14", "--sobre-principal": "#FFFFFF", "--suelo": "#F1F2E8", "--hoja-2": "#E5E8D6", "--regla": "#CED3BA" }) },
      { id: "llano", nombre: "Noche en el llano (oscuro)", muestra: ["#7CC48A", "#F2B705", "#141C16"], modo: "dark",
        vars: Object.assign({}, OSCURO, { "--suelo": "#141C16", "--principal": "#7CC48A", "--principal-hondo": "#66AE74", "--sobre-principal": "#0F1E12" }) },
      { id: "fogon", nombre: "Fogón (oscuro)", muestra: ["#F2B705", "#EEF2EA", "#1B1713"], modo: "dark",
        vars: Object.assign({}, OSCURO, { "--suelo": "#1B1713", "--hoja": "#27211B", "--hoja-2": "#322A22", "--regla": "#463B30", "--gris": "#B9AEA2", "--texto": "#F3EEE7",
          "--principal": "#F2B705", "--principal-hondo": "#D9A300", "--sobre-principal": "#1C1A12", "--cabeza": "#100D0A" }) },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--principal"] = c.principal;
        v["--sobre-principal"] = col.sobre(c.principal);
        v["--principal-hondo"] = col.mezclar(c.principal, "#000000", 0.2);
      }
      if (c.acento) {
        v["--maiz"] = c.acento;
        v["--sobre-maiz"] = col.sobre(c.acento);
      }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--suelo"] = c.fondo;
        v["--hoja"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--hoja-2"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.12 : 0.05);
        v["--texto"] = oscuro ? "#EEF2EA" : "#1C2A1E";
        v["--gris"] = oscuro ? "#AAB6AB" : "#4C584E";
        v["--regla"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.18 : 0.13);
        v["--oferta-texto"] = oscuro ? "#FF9C7E" : "#A3361A";
      }
      return v;
    },
    agotados: [{ ruta: "catalogo.productos", titulo: "Productos" }],
    stock: [{ ruta: "catalogo.productos", titulo: "Productos" }],
    secciones: [
      {
        id: "menu", titulo: "Tus productos", intro: "Tus categorías y tus productos, cada uno con su presentación (saco, kilo, rollo…), su foto y su precio.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", prefijoId: "cat", maximo: 20,
            ayuda: "Son los botones para filtrar y los títulos de la lista. Ej: Alimento animal, Semillas, Veterinaria.",
            nuevo: { nombre: "Nueva categoría" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Alimento animal" },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Productos", item: "producto", titulo: "nombre", fotoDe: "foto", precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Producto nuevo", presentacion: "", precio: 1, antes: 0, foto: "", desc: "", palabras: [], destacado: false, agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Alimento para ganado" },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "texto", clave: "presentacion", etiqueta: "Presentación", max: 30, placeholder: "Ej: Saco de 40 kg", ayuda: "Cómo se vende: saco, kilo, litro, rollo, unidad…" },
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 1000 },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las ofertas: sale tachado. Déjalo en 0 si no está en oferta." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción (opcional)", max: 240, placeholder: "Ej: 16% de proteína. Para engorde de ganado de carne." },
              { tipo: "etiquetas", clave: "palabras", etiqueta: "Palabras para buscar (opcional)", max: 10, placeholder: "Ej: concentrado", ayuda: "Otras formas de llamarlo. El cliente lo encuentra en el buscador." },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Más vendido", ayuda: "Sale arriba, en «Lo más vendido», en el orden de la lista." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado", ayuda: "Sigue a la vista, pero no se puede pedir." },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "vendidos", nombre: "Lo más vendido" },
      { id: "productos", nombre: "Todos los productos", fija: true },
      { id: "abajo", nombre: "¿No encuentras lo que buscas?", sel: "main > .abajo" },
    ],
    apariencia: [
      { tipo: "foto", ruta: "portada.foto", etiqueta: "Foto del banner", max: 2000, galeria: false, ayuda: "Una foto ancha de tu negocio o del campo. Si no subes una, sale la del ganado al atardecer." },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en la franja de la hora", max: 50, placeholder: "Ej: Llevamos a fincas cercanas", ayuda: "Sale al lado de la hora de cierre. Déjalo vacío para quitarlo." },
      { tipo: "texto", ruta: "menu.tituloVendidos", etiqueta: "Título de lo más vendido", max: 30, placeholder: "Lo más vendido" },
      { tipo: "texto", ruta: "menu.tituloTodo", etiqueta: "Título de la lista", max: 30, placeholder: "Todos los productos" },
      { tipo: "interruptor", ruta: "menu.buscador", etiqueta: "Buscador" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Todo para tu finca y tus animales",
      descripcion: "Alimento animal, semillas, fertilizantes, herramientas y veterinaria. Elige tus productos y pide por WhatsApp.",
      direccion: "Carretera nacional, sector La Encrucijada, local 3",
      horario: { 0: null, 1: ["07:00", "17:00"], 2: ["07:00", "17:00"], 3: ["07:00", "17:00"], 4: ["07:00", "17:00"], 5: ["07:00", "17:00"], 6: ["07:00", "13:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 5, gratisDesde: 0, notaDelivery: "Los sacos grandes y los pedidos a fincas se cuadran por WhatsApp." },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { foto: "", nota: "Llevamos a fincas cercanas" },
    menu: { buscador: true, tituloVendidos: "Lo más vendido", tituloTodo: "Todos los productos" },
    catalogo: {
      categorias: [
        { id: "alimento", nombre: "Alimento animal" },
        { id: "semillas", nombre: "Semillas y siembra" },
        { id: "fertilizantes", nombre: "Fertilizantes y fumigación" },
        { id: "herramientas", nombre: "Herramientas y ferretería" },
        { id: "veterinaria", nombre: "Veterinaria" },
      ],
      productos: [
        prod("p1", "alimento", "Alimento para ganado de engorde", "Saco de 40 kg", 24, "ganado", { destacado: true, desc: "Concentrado con 16% de proteína para engorde de ganado de carne.", palabras: ["concentrado", "vacas", "bovino"] }),
        prod("p2", "alimento", "Alimento para gallinas ponedoras", "Saco de 40 kg", 26, "gallinas", { destacado: true, desc: "Con calcio para una cáscara firme y buena postura.", palabras: ["aves", "pollos", "postura"] }),
        prod("p3", "alimento", "Perrarina para perro adulto", "Saco de 20 kg", 28, "perrarina", { antes: 32, destacado: true, palabras: ["perro", "croquetas"] }),
        prod("p4", "alimento", "Maíz amarillo en grano", "Saco de 40 kg", 18, "maiz", { destacado: true, desc: "Grano seco y limpio para aves, cochinos y ganado.", palabras: ["maiz", "grano"] }),
        prod("p5", "alimento", "Paca de heno", "Paca de 20 kg", 6, "heno", { palabras: ["pasto", "forraje"] }),
        prod("p6", "semillas", "Semilla de caraota", "Kilo", 4.5, "caraota", { destacado: true, palabras: ["frijol", "granos"] }),
        prod("p7", "semillas", "Plántulas de hortalizas", "Bandeja de 50", 8, "plantulas", { desc: "Pimentón, tomate o ají. Pregunta qué hay esta semana.", palabras: ["semillero", "matas"] }),
        prod("p8", "fertilizantes", "Fertilizante completo 15-15-15", "Saco de 50 kg", 38, "fertilizante", { destacado: true, palabras: ["abono", "triple 15"] }),
        prod("p9", "fertilizantes", "Fumigadora de espalda", "20 litros", 45, "fumigadora", { desc: "Tanque de acero con lanza y correas acolchadas.", palabras: ["bomba", "asperjadora"] }),
        prod("p10", "herramientas", "Pala punta redonda", "Unidad", 12, "pala", { palabras: ["herramienta"] }),
        prod("p11", "herramientas", "Manguera de riego de ½ pulgada", "Rollo de 25 m", 15, "manguera", { palabras: ["riego"] }),
        prod("p12", "herramientas", "Alambre de púas", "Rollo de 400 m", 55, "alambre", { agotado: true, palabras: ["cerca", "púas"] }),
        prod("p13", "veterinaria", "Jeringa veterinaria reutilizable", "50 ml", 9, "jeringa", { palabras: ["vacunar", "inyectadora"] }),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).agropecuaria = P;
})();
