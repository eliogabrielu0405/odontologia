/* Plantilla Heladería (plan Básico): helados al detal y al mayor.
   El cliente elige arriba «Al detal» (por unidad, con toppings) o «Al mayor» (por caja o bulto, con
   pedido mínimo). Cada producto tiene su precio al detal y, si se vende al mayor, su precio por caja.
   Aquí están los datos de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/helados/img/";
  const SABORES_CREMA = ["Fresa", "Chocolate", "Vainilla", "Mantecado", "Ron con pasas", "Coco"];
  const SABORES_AGUA = ["Fresa", "Limón", "Mora", "Parchita", "Tamarindo", "Patilla"];
  const prod = (id, cat, nombre, desc, precio, extra) => Object.assign({ id, cat, nombre, desc: desc || "", precio, precioMayor: 0, unidadMayor: "", porCaja: 0, foto: "", opciones: [], destacado: false, sugerido: false, agotado: false }, extra || {});
  const caja = (precioMayor, porCaja, unidad) => ({ precioMayor, porCaja, unidadMayor: unidad || "Caja de " + porCaja });
  const foto = (n) => IMG + "productos/" + n + ".webp";
  const FOTOS = ["paleta-colores", "paleta-fresa", "bombon", "bombon-surtido", "bombon-almendra", "barquilla-fresa", "barquilla-doble", "barquilla-triple",
    "cono-chispas", "cono-sirope", "cono-mix", "vasito-chispas", "copa-doble", "copa-fresa", "tina-vainilla", "tina-mora", "merengada-fresa", "merengada-choco",
    "sandwich", "sandwich-fresa", "chispas"];
  const FRANJAS = ["paletas", "bombones", "conos", "copas", "tinas", "merengadas", "toppings", "carrito", "portada"];

  // "#C8141C" → "200, 20, 28" (para los velos con transparencia sobre las fotos)
  const trio = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "")); if (!m) return ""; const n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].join(", "); };

  const P = {
    id: "helados",
    nombre: "Heladería",
    rubro: "Heladería",
    descripcion: "Tu heladería en el teléfono, al detal y al mayor: el cliente elige arriba cómo quiere comprar. Al detal pide paletas, barquillas, copas y merengadas con su sabor y sus toppings; al mayor ve el precio por caja, cuánto sale cada unidad y el pedido mínimo. Todo te llega por WhatsApp.",
    ideal: "Heladerías, carritos de helados, distribuidores de paletas y fábricas de helados",
    puntos: ["Botón «Al detal / Al mayor» con sus propios precios", "Precio por caja, cuánto sale cada unidad y pedido mínimo al mayor", "Sabores para elegir y toppings con doble porción", "Buscador y «Los favoritos» arriba del menú"],
    mascotas: ["helado", "cupcake", "dona", "refresco"], // las que salen primero en el panel
    mascota: "helado",
    mascotaDemo: "helado",
    nombreDemo: "Helados La Nevada",
    vistaPrevia: "/t/helados/vista.webp",
    varFuente: "--f-titulos",
    botones: ".boton, .pastilla, .barra-pedido, .modo-boton", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["cuadricula", "tarjetas"],
    galeria: FOTOS.map((id) => ({ src: foto(id), nombre: id })).concat(FRANJAS.map((id) => ({ src: IMG + "fotos/" + id + ".webp", nombre: id }))),
    temas: [
      { id: "fresa", nombre: "Fresa", muestra: ["#C2185B", "#FFD23F", "#4A1238"] },
      { id: "menta", nombre: "Menta", muestra: ["#0E7C66", "#FFD23F", "#083B31"], modo: "light",
        vars: { "--rojo": "#0E7C66", "--rojo-hondo": "#0A5F4E", "--vino": "#083B31", "--vino-hondo": "#04241E", "--velo": "4, 36, 30", "--fondo": "#F1FAF6", "--crema": "#E2F5EC", "--linea-suave": "#D9EDE4", "--suave-fondo": "#E8F4EE" } },
      { id: "cielo", nombre: "Carrito azul", muestra: ["#1D5FBF", "#FFD23F", "#0B2350"], modo: "light",
        vars: { "--rojo": "#1D5FBF", "--rojo-hondo": "#164A96", "--vino": "#0B2350", "--vino-hondo": "#061633", "--velo": "6, 22, 51", "--fondo": "#F3F7FD", "--crema": "#E6EFFC", "--linea-suave": "#DCE5F3", "--suave-fondo": "#E8EEF8" } },
      { id: "mango", nombre: "Mango", muestra: ["#B0480A", "#FFC53D", "#3D1A04"], modo: "light",
        vars: { "--rojo": "#B0480A", "--rojo-hondo": "#8A3807", "--vino": "#3D1A04", "--vino-hondo": "#261002", "--velo": "38, 16, 2", "--mostaza": "#FFC53D", "--fondo": "#FFF8EE", "--crema": "#FFEBCC", "--linea-suave": "#F2E2CB", "--suave-fondo": "#FBEEDC" } },
      { id: "chocolate", nombre: "Chocolate", muestra: ["#1C1210", "#E8A04C", "#F06A9C"], modo: "dark",
        vars: { "--fondo": "#1C1210", "--tarjeta": "#2A1D19", "--tinta": "#FBEFE8", "--gris": "#C3B0A6", "--gris-claro": "#94817A", "--linea-suave": "#3D2C26", "--crema": "#36261F", "--suave-fondo": "#30221D", "--campo": "#201512",
          "--rojo": "#C2185B", "--rojo-texto": "#FF8DB8", "--rojo-hondo": "#FF8DB8", "--mostaza": "#E8A04C", "--vino": "#4A2A1E", "--vino-hondo": "#2A1610", "--velo": "20, 10, 8" } },
      { id: "mora", nombre: "Mora", muestra: ["#6A2C91", "#FFD23F", "#2A0F3D"], modo: "light",
        vars: { "--rojo": "#6A2C91", "--rojo-hondo": "#532272", "--vino": "#2A0F3D", "--vino-hondo": "#1A0827", "--velo": "26, 8, 39", "--fondo": "#F8F3FB", "--crema": "#F0E6F7", "--linea-suave": "#E6DCEE", "--suave-fondo": "#EFE7F4" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--rojo"] = c.principal;
        v["--sobre-rojo"] = col.sobre(c.principal);
        v["--rojo-texto"] = c.principal;
        v["--rojo-hondo"] = col.mezclar(c.principal, "#000000", 0.22);
        v["--vino"] = col.mezclar(c.principal, "#000000", 0.7);
        v["--vino-hondo"] = col.mezclar(c.principal, "#000000", 0.82);
        v["--velo"] = trio(col.mezclar(c.principal, "#000000", 0.82));
      }
      if (c.acento) { v["--mostaza"] = c.acento; v["--mostaza-suave"] = col.mezclar(c.acento, "#ffffff", 0.55); v["--sobre-mostaza"] = col.sobre(c.acento); }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--fondo"] = c.fondo;
        v["--tarjeta"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.08) : "#ffffff";
        v["--tinta"] = oscuro ? "#FBEFEA" : "#24101C";
        v["--gris"] = oscuro ? "#BFAEA9" : "#6E5E66";
        v["--gris-claro"] = oscuro ? "#8E7C77" : "#A3939A";
        v["--linea-suave"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.14 : 0.07);
        v["--suave-fondo"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.1 : 0.04);
        v["--crema"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.12) : col.mezclar(c.fondo, "#FFE7A3", 0.35);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.2) : "#ffffff";
      }
      return v;
    },
    tipoNegocio: "IceCreamShop", // para Google (schema.org)
    agotados: [{ ruta: "catalogo.productos", titulo: "Productos" }],
    stock: [{ ruta: "catalogo.productos", titulo: "Productos" }],
    secciones: [
      {
        id: "menu", titulo: "Menú",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", fotoDe: "foto", prefijoId: "cat", maximo: 14,
            ayuda: "Son los botones de arriba del menú. Cada una sale con su foto de fondo y su título.",
            nuevo: { nombre: "Nueva categoría", corto: "", emoji: "🍦", foto: "", nota: "", adicionales: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 34, requerido: true },
              { tipo: "texto", clave: "corto", etiqueta: "Nombre corto para el botón", max: 16, ayuda: "Opcional. Ej: «Paletas» en vez de «Paletas de agua y de crema»." },
              { tipo: "texto", clave: "emoji", etiqueta: "Emoji", max: 4, ayuda: "Sale en el botón y cuando un producto no tiene foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto de la franja", max: 1200, cubre: true, galeria: true, ayuda: "Horizontal, como un letrero. Si no subes ninguna, sale un fondo de color con el emoji." },
              { tipo: "area", clave: "nota", etiqueta: "Nota debajo del título", max: 200, ayuda: "Opcional. Ej: «Hechas con fruta natural»." },
              { tipo: "interruptor", clave: "adicionales", etiqueta: "Son toppings", ayuda: "Sus productos se ofrecen al elegir un helado al detal («¿Le pones topping?»), con doble o triple porción. Al mayor no salen." },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Productos", item: "producto", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Producto nuevo", desc: "", precio: 1, precioMayor: 0, unidadMayor: "", porCaja: 0, foto: "", opciones: [], destacado: false, sugerido: false, agotado: false },
            campos: [
              { tipo: "foto", clave: "foto", etiqueta: "Foto", max: 800, galeria: true, ayuda: "Mejor cuadrada. Se recorta al centro." },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio al detal", ayuda: "Por unidad. Si lo dejas en 0 no sale al detal (sirve para lo que vendes solo al mayor)." },
              { tipo: "dinero", clave: "precioMayor", etiqueta: "Precio al mayor", ayuda: "Por caja o bulto. Si lo dejas en 0, este producto no sale al mayor." },
              { tipo: "texto", clave: "unidadMayor", etiqueta: "Qué trae al mayor", max: 30, placeholder: "Caja de 24", ayuda: "Lo que lleva el cliente por ese precio. Ej: «Caja de 24», «Bulto de 50», «Tina de 5 litros»." },
              { tipo: "numero", clave: "porCaja", etiqueta: "Unidades por caja", min: 0, max: 1000, ayuda: "Opcional. Con este número la página dice cuánto sale cada unidad al mayor y descuenta bien el inventario." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 240 },
              { tipo: "etiquetas", clave: "opciones", etiqueta: "Sabores para elegir", largo: 30, max: 12, placeholder: "Ej: Fresa", ayuda: "Opcional. Si pones sabores, el cliente tiene que elegir uno. No cambian el precio." },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Sale en «Los favoritos»", ayuda: "El carrusel de arriba del menú." },
              { tipo: "interruptor", clave: "sugerido", etiqueta: "Sugerirlo dentro del pedido", ayuda: "Sale en «Llévate también» cuando el cliente revisa su pedido al detal." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado hoy" },
            ] },
        ],
      },
      {
        id: "mayor", titulo: "Ventas al mayor",
        campos: [
          { tipo: "interruptor", ruta: "mayor.activo", etiqueta: "Vendo al mayor", ayuda: "Sale el botón «Al detal / Al mayor» arriba del menú. Al mayor solo salen los productos con precio al mayor." },
          { tipo: "dinero", ruta: "mayor.minimo", etiqueta: "Pedido mínimo al mayor", ayuda: "Si lo dejas en 0, no hay mínimo." },
          { tipo: "area", ruta: "mayor.nota", etiqueta: "Nota para los clientes al mayor", max: 220, ayuda: "Sale arriba del menú al mayor. Ej: días de despacho, zonas o si hay que traer cava." },
          { tipo: "interruptor", ruta: "mayor.empezar", etiqueta: "Abrir la página en «Al mayor»", ayuda: "Para distribuidores que venden casi todo al mayor." },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "destacados", nombre: "Los favoritos" },
      { id: "local", nombre: "La heladería", sel: "main > .local" },
    ],
    apariencia: [
      { tipo: "foto", ruta: "portada.foto", etiqueta: "Foto de la portada", max: 1600, cubre: true, galeria: true, ayuda: "La foto grande de arriba, detrás de tu logo. Mejor horizontal." },
      { tipo: "interruptor", ruta: "menu.buscador", etiqueta: "Buscador arriba del menú" },
      { tipo: "texto", ruta: "menu.tituloDestacados", etiqueta: "Título del carrusel", max: 30, placeholder: "🍦 Los favoritos", ayuda: "Los productos que marcaste con «Sale en «Los favoritos»»." },
      { tipo: "texto", ruta: "menu.tituloSugerencias", etiqueta: "Título de las sugerencias del pedido", max: 30, placeholder: "Llévate también" },
      { tipo: "etiquetas", ruta: "portada.frases", etiqueta: "Lo que dice la mascota al tocarla", largo: 30, max: 8, placeholder: "Ej: ¡Bien frío! 🧊", ayuda: "Sale en un globito cuando tocan la mascota de la portada." },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Helados para el calor, al detal y al mayor",
      descripcion: "Paletas, barquillas, copas y merengadas. Pide al detal o por caja al mayor y envía tu pedido por WhatsApp.",
      direccion: "Av. Principal, local 5",
      horario: { 0: ["10:00", "21:00"], 1: ["10:00", "21:00"], 2: ["10:00", "21:00"], 3: ["10:00", "21:00"], 4: ["10:00", "21:00"], 5: ["10:00", "22:00"], 6: ["10:00", "22:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar", "aqui"] },
    animaciones: { productos: "subir", boton: "ninguna" },
    portada: { foto: IMG + "fotos/portada.webp", frases: ["¡Bien frío! 🧊", "¡Pide el tuyo! 🍦", "¡Qué rico! 😋", "¡Al mayor también! 📦"] },
    menu: { buscador: true, tituloDestacados: "🍦 Los favoritos", tituloSugerencias: "Llévate también" },
    mayor: { activo: true, minimo: 40, nota: "Despachamos al mayor de lunes a sábado. Trae tu cava o te lo llevamos con hielo seco.", empezar: false },
    catalogo: {
      categorias: [
        { id: "paletas", nombre: "Paletas de agua y de crema", corto: "Paletas", emoji: "🍭", foto: IMG + "fotos/paletas.webp", nota: "", adicionales: false },
        { id: "bombones", nombre: "Bombones y barras", corto: "Bombones", emoji: "🍫", foto: IMG + "fotos/bombones.webp", nota: "", adicionales: false },
        { id: "conos", nombre: "Barquillas y conos", corto: "Barquillas", emoji: "🍦", foto: IMG + "fotos/conos.webp", nota: "", adicionales: false },
        { id: "copas", nombre: "Copas y vasitos", corto: "Copas", emoji: "🍨", foto: IMG + "fotos/copas.webp", nota: "", adicionales: false },
        { id: "tinas", nombre: "Potes y tinas", corto: "Tinas", emoji: "🪣", foto: IMG + "fotos/tinas.webp", nota: "Para la casa o para la fiesta.", adicionales: false },
        { id: "merengadas", nombre: "Merengadas y sándwiches", corto: "Merengadas", emoji: "🥤", foto: IMG + "fotos/merengadas.webp", nota: "", adicionales: false },
        { id: "toppings", nombre: "Toppings", corto: "", emoji: "🌈", foto: IMG + "fotos/toppings.webp", nota: "Al elegir un helado puedes ponerle toppings. Si los pides sueltos aquí, dinos en las notas para cuál es.", adicionales: true },
      ],
      productos: [
        prod("pa1", "paletas", "Paleta de agua", "De fruta natural, bien fría", 0.8, Object.assign({ foto: foto("paleta-colores"), opciones: SABORES_AGUA, destacado: true }, caja(14, 24))),
        prod("pa2", "paletas", "Paleta de crema", "Cremosa, con trozos de fruta", 1.2, Object.assign({ foto: foto("paleta-fresa"), opciones: ["Fresa", "Coco", "Mantecado", "Chocolate", "Ron con pasas"] }, caja(22, 24))),
        prod("pa3", "paletas", "Paleta tricolor", "Fresa, limón y mora en una sola", 1, Object.assign({ foto: foto("paleta-colores") }, caja(18, 24))),

        prod("bo1", "bombones", "Bombón de chocolate", "Helado de vainilla cubierto de chocolate", 1.5, Object.assign({ foto: foto("bombon"), destacado: true }, caja(28, 24))),
        prod("bo2", "bombones", "Bombón de almendras", "Cubierta de chocolate con trocitos de almendra", 2, Object.assign({ foto: foto("bombon-almendra") }, caja(38, 24))),
        prod("bo3", "bombones", "Bombón surtido", "Chocolate, chocolate blanco y arequipe", 1.5, Object.assign({ foto: foto("bombon-surtido"), opciones: ["Chocolate", "Chocolate blanco", "Arequipe"] }, caja(28, 24))),

        prod("co1", "conos", "Barquilla sencilla", "Una bola del sabor que quieras", 1.5, { foto: foto("barquilla-fresa"), opciones: SABORES_CREMA, destacado: true }),
        prod("co2", "conos", "Barquilla doble", "Dos bolas, dos sabores", 2.5, { foto: foto("barquilla-doble"), opciones: SABORES_CREMA }),
        prod("co3", "conos", "Barquilla triple", "Tres bolas para los golosos", 3.5, { foto: foto("barquilla-triple"), opciones: SABORES_CREMA }),
        prod("co4", "conos", "Cono con sirope", "Dos bolas con sirope de chocolate y lluvia de colores", 3, { foto: foto("cono-sirope"), destacado: true }),
        prod("co5", "conos", "Cono de chispas", "Barquilla bañada en chispas de colores", 2.5, Object.assign({ foto: foto("cono-chispas"), opciones: SABORES_CREMA }, caja(45, 20))),

        prod("cp1", "copas", "Vasito", "Una bola en vasito con cucharilla", 1.5, Object.assign({ foto: foto("vasito-chispas"), opciones: SABORES_CREMA }, caja(30, 24))),
        prod("cp2", "copas", "Copa doble", "Dos bolas con galleta y topping", 3.5, { foto: foto("copa-doble"), destacado: true }),
        prod("cp3", "copas", "Copa de la casa", "Tres bolas, crema batida, sirope y fruta", 4.5, { foto: foto("copa-fresa") }),

        prod("ti1", "tinas", "Pote de 1 litro", "El sabor que quieras para llevar a casa", 5, Object.assign({ foto: foto("tina-vainilla"), opciones: SABORES_CREMA }, caja(48, 12, "Caja de 12 potes"))),
        prod("ti2", "tinas", "Medio galón", "Para compartir en familia", 8, Object.assign({ foto: foto("tina-mora"), opciones: SABORES_CREMA }, caja(42, 6, "Caja de 6"))),
        prod("ti3", "tinas", "Tina de 5 litros", "Para fiestas, heladerías y kioscos", 0, Object.assign({ foto: foto("tina-mora"), opciones: SABORES_CREMA }, { precioMayor: 22, porCaja: 1, unidadMayor: "Tina de 5 litros" })),

        prod("me1", "merengadas", "Merengada", "Batida con helado y leche, bien cremosa", 3, { foto: foto("merengada-fresa"), opciones: ["Fresa", "Chocolate", "Mantecado", "Oreo", "Lechosa"], sugerido: true }),
        prod("me2", "merengadas", "Merengada de chocolate", "Con crema batida y sirope", 3.5, { foto: foto("merengada-choco") }),
        prod("me3", "merengadas", "Sándwich de helado", "Galleta de chocolate rellena de helado de vainilla", 2, Object.assign({ foto: foto("sandwich"), sugerido: true }, caja(36, 20))),
        prod("me4", "merengadas", "Sándwich de fresa", "Galleta de avena rellena de helado de fresa", 2, Object.assign({ foto: foto("sandwich-fresa") }, caja(36, 20))),

        prod("tp1", "toppings", "Lluvia de colores", "", 0.3, { foto: foto("chispas") }),
        prod("tp2", "toppings", "Sirope de chocolate", "", 0.4),
        prod("tp3", "toppings", "Leche condensada", "", 0.5),
        prod("tp4", "toppings", "Galleta triturada", "", 0.5),
        prod("tp5", "toppings", "Crema batida", "", 0.5),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).helados = P;
})();
