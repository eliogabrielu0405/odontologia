/* Plantilla Tecnología y celulares: la tienda de teléfonos azul noche con acciones amarillas.
   Arriba la franja con el horario, el delivery, la dirección y la tasa; el banner de la promoción
   (recibimos tu usado como parte de pago); los cuadros de las marcas que ruedan (el cliente toca la suya
   y el catálogo se queda con los equipos de esa marca y los forros, vidrios y cargadores que le sirven) y
   la repisa «Lo más buscado» con las categorías al lado. Precio en $ y en Bs. Celulares con capacidad y
   color, nuevos o usados, con garantía; servicio técnico y cotización del usado por WhatsApp.
   Las marcas de teléfonos salen con su inicial en un cuadro de color (o con el logo que suba el dueño): sin afiliación. */
(function () {
  const K = window.EU_CATALOGOS;

  /* Dibujos de los productos (la página los dibuja cuando no hay foto; el teléfono toma el color elegido) */
  const DIBUJOS = [
    ["tel-columna", "Teléfono con cámaras en columna"], ["tel-cuadro", "Teléfono con cámaras en cuadro"], ["tel-redondo", "Teléfono con cámara redonda"],
    ["forro", "Forro"], ["vidrio", "Vidrio templado"], ["camara", "Protector de cámara"], ["cargador", "Cargador"], ["cable", "Cable"],
    ["bateria", "Batería portátil"], ["carro", "Cargador o soporte de carro"], ["audifonos", "Audífonos inalámbricos"], ["diadema", "Audífonos de diadema"],
    ["corneta", "Corneta"], ["reloj", "Reloj inteligente"], ["tablet", "Tablet"], ["memoria", "Memoria"],
    ["pantalla", "Cambio de pantalla"], ["pila", "Cambio de batería"], ["pin", "Pin de carga"], ["software", "Software y liberación"], ["gota", "Teléfono mojado"],
    ["otro", "Caja"],
  ];
  const OPCIONES_DIBUJO = DIBUJOS.map((d) => ({ id: d[0], nombre: d[1] }));

  // Las marcas del dueño, para marcar a cuáles les sirve cada producto
  const opcionesMarcas = (c) => ((c && c.catalogo && c.catalogo.marcas) || []).filter((m) => m && m.id)
    .map((m) => ({ id: m.id, nombre: String(m.nombre || "").trim() || "Marca sin nombre" }));

  const color = (id, nombre, hex) => ({ id, nombre, hex });
  // vers: [[versión, precio]] (capacidades «128 GB», largos «1 m»). Con una sola, sale debajo del nombre.
  const prod = (id, cat, nombre, dibujo, vers, marcas, extra) => Object.assign({
    id, cat, nombre, desc: "", dibujo, foto: "", antes: 0,
    precio: Math.min.apply(null, vers.map((x) => Number(x[1]) || 0)),
    versiones: vers.length > 1 || /\d/.test(vers[0][0]) ? vers.map((x) => [x[0], String(x[1])]) : [],
    universal: marcas === "*", marcas: marcas === "*" ? [] : marcas,
    condicion: "nuevo", estado: "", garantia: "", colores: [], detalles: [], servicio: false, destacado: false, agotado: false,
  }, extra || {});
  const un = (precio) => [["", precio]];
  const NEGRO = color("negro", "Negro", "#1D1E22"), BLANCO = color("blanco", "Blanco", "#F3F3F1");

  const P = {
    id: "tecnologia",
    nombre: "Tecnología",
    rubro: "Tecnología y celulares",
    descripcion: "Tu tienda de celulares en azul noche y amarillo: la franja con el horario, el delivery y la tasa, un banner para tu promoción (recibimos tu usado), tus marcas que ruedan en cuadros, y el catálogo con capacidad, color, garantía y precio en $ y en Bs. Y el servicio técnico con orden de servicio. Todo llega por WhatsApp.",
    ideal: "Tiendas de celulares, accesorios y servicio técnico",
    puntos: ["Marcas que ruedan: tocas la tuya y ves lo que le sirve", "Celulares con capacidad, color, nuevo o usado y garantía", "Banner de promoción y cotización del usado por WhatsApp", "Orden de servicio técnico por WhatsApp"],
    mascotas: ["celular", "estrella"], // las que salen primero en el panel
    mascota: "",
    encomienda: true, // ofrece «Envío por encomienda» si el dueño lo prende en Entregas y pagos
    deliveryGratis: true, // muestra «Delivery gratis desde» en Entregas y pagos (de entrada apagado: 0)
    tipoNegocio: "MobilePhoneStore", // para Google (schema.org)
    nombreDemo: "Celulares El Punto",
    vistaPrevia: "/t/tecnologia/vista.webp",
    varFuente: "--f-titulos",
    botones: ".pedir, .btn-am, .wa, .ver, .seguir, .enviar", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["lista", "tarjetas"], // «Cómo se ve el menú»: las vistas que tiene además de la suya (cuadrícula)
    dibujos: DIBUJOS,
    galeria: [],
    textosPanel: {
      pasoCatalogo: "Pon tus marcas, equipos y precios",
      boton: "Mira los equipos y accesorios", escanea: "Escanea y mira nuestros equipos", compartir: "Mira nuestros celulares y accesorios aquí:", frase: "Elige tu marca, mira lo que le sirve y pide por WhatsApp.",
    },
    // El primero es el de la hoja de estilos (azul noche con amarillo); los demás cambian las variables
    temas: [
      { id: "noche", nombre: "Noche", muestra: ["#0A1220", "#FFC81E", "#F4F7FC"], modo: "dark" },
      { id: "grafito", nombre: "Grafito", muestra: ["#121316", "#FFC81E", "#F4F5F7"], modo: "dark",
        vars: { "--fondo": "#121316", "--cabeza": "#16181C", "--franja": "#0B0C0E", "--panel": "#1B1D22", "--pozo": "#23262C", "--pozo-luz": "#2E323A",
          "--borde": "#2C3038", "--borde-2": "#40454F", "--campo": "#15171A", "--texto": "#F4F5F7", "--texto-2": "#B1B6C0", "--frio": "90,96,110", "--vidrio": "#4A5568" } },
      { id: "oceano", nombre: "Océano", muestra: ["#071A1E", "#3BE0C6", "#EEFAF8"], modo: "dark",
        vars: { "--fondo": "#071A1E", "--cabeza": "#0A2025", "--franja": "#04121A", "--panel": "#0D2A30", "--pozo": "#12363D", "--pozo-luz": "#1A4850",
          "--borde": "#1D434A", "--borde-2": "#2B5B63", "--campo": "#0A2227", "--texto": "#EEFAF8", "--texto-2": "#A7C7C4",
          "--acento": "#3BE0C6", "--sobre-acento": "#062A26", "--precio": "#3BE0C6", "--acento-suave": "rgba(59,224,198,.14)", "--brillo": "59,224,198", "--frio": "20,90,110", "--foco": "#3BE0C6", "--vidrio": "#2D6A72" } },
      { id: "morado", nombre: "Morado", muestra: ["#150F24", "#FF8A3D", "#F5F2FD"], modo: "dark",
        vars: { "--fondo": "#150F24", "--cabeza": "#1A1330", "--franja": "#0D0918", "--panel": "#201838", "--pozo": "#2A2047", "--pozo-luz": "#372A5C",
          "--borde": "#33285A", "--borde-2": "#4A3C7C", "--campo": "#18122B", "--texto": "#F5F2FD", "--texto-2": "#BDB3D8",
          "--acento": "#FF8A3D", "--sobre-acento": "#1C0F05", "--precio": "#FFA261", "--acento-suave": "rgba(255,138,61,.15)", "--brillo": "255,138,61", "--frio": "110,70,200", "--foco": "#FF8A3D", "--vidrio": "#5A4A9A" } },
      { id: "claro", nombre: "Claro", muestra: ["#EEF2F8", "#FFC81E", "#0F1A2C"], modo: "light",
        vars: { "--fondo": "#EEF2F8", "--cabeza": "#FFFFFF", "--franja": "#0F1A2C", "--panel": "#FFFFFF", "--pozo": "#E6ECF5", "--pozo-luz": "#F7F9FC",
          "--borde": "#D5DDEA", "--borde-2": "#B9C5D6", "--campo": "#FFFFFF", "--texto": "#0F1A2C", "--texto-2": "#4F5D75",
          "--precio": "#8F5F00", "--acento-suave": "rgba(255,200,30,.22)", "--frio": "60,110,200", "--trazo": "#4F5D75", "--vidrio": "#9DB4D6", "--cuerpo-base": "#3A3F48",
          "--verde": "#13824C", "--error": "#B42318", "--foco": "#1F3A8A" } },
      { id: "azul", nombre: "Azul", muestra: ["#EEF2F8", "#2563EB", "#0F1A2C"], modo: "light",
        vars: { "--fondo": "#EEF2F8", "--cabeza": "#FFFFFF", "--franja": "#0B1B3F", "--panel": "#FFFFFF", "--pozo": "#E6ECF5", "--pozo-luz": "#F7F9FC",
          "--borde": "#D5DDEA", "--borde-2": "#B9C5D6", "--campo": "#FFFFFF", "--texto": "#0F1A2C", "--texto-2": "#4F5D75",
          "--acento": "#2563EB", "--sobre-acento": "#FFFFFF", "--precio": "#1D4ED8", "--acento-suave": "rgba(37,99,235,.12)", "--brillo": "37,99,235", "--frio": "60,110,200",
          "--tasa": "#9DBBFF", "--trazo": "#4F5D75", "--vidrio": "#9DB4D6", "--cuerpo-base": "#3A3F48", "--verde": "#13824C", "--error": "#B42318", "--foco": "#2563EB" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        // El color principal es el de los botones («Pedir», «Ver mi pedido») y la marca elegida
        const h = c.principal.replace("#", "");
        v["--acento"] = c.principal;
        v["--sobre-acento"] = col.sobre(c.principal);
        v["--brillo"] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",");
        v["--acento-suave"] = "color-mix(in srgb, " + c.principal + " 16%, transparent)";
        // El precio se acerca al color del texto para leerse sobre las tarjetas, en claro o en oscuro
        v["--precio"] = "color-mix(in srgb, " + c.principal + " 62%, var(--texto))";
        v["--tasa"] = col.mezclar(c.principal, "#ffffff", col.luz(c.principal) < 0.4 ? 0.55 : 0);
        v["--foco"] = c.principal;
      }
      if (c.acento) v["--precio"] = "color-mix(in srgb, " + c.acento + " 70%, var(--texto))";
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35, hacia = oscuro ? "#ffffff" : "#000000";
        v["--fondo"] = c.fondo;
        v["--cabeza"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.03) : "#ffffff";
        v["--franja"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.35) : "#0F1A2C";
        v["--panel"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.05) : "#ffffff";
        v["--pozo"] = col.mezclar(c.fondo, hacia, oscuro ? 0.1 : 0.05);
        v["--pozo-luz"] = col.mezclar(c.fondo, hacia, oscuro ? 0.16 : 0.02);
        v["--borde"] = col.mezclar(c.fondo, hacia, oscuro ? 0.14 : 0.14);
        v["--borde-2"] = col.mezclar(c.fondo, hacia, oscuro ? 0.24 : 0.24);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.2) : "#ffffff";
        v["--texto"] = oscuro ? "#F4F7FC" : "#0F1A2C";
        v["--texto-2"] = oscuro ? "#A9B5CA" : "#4F5D75";
        v["--trazo"] = oscuro ? "#D7DFEC" : "#4F5D75";
      }
      return v;
    },
    agotados: [{ ruta: "catalogo.productos", titulo: "Productos" }],
    // Con varias versiones (128 GB, 256 GB), el stock va por versión (los colores comparten el stock)
    vendedores: true, // panel → Vendedores (core/vendedores.js, panel/vendedores.js)
    stock: [{ ruta: "catalogo.productos", titulo: "Productos", variantes: (p) => (Array.isArray(p.versiones) ? p.versiones : []).filter((x) => Array.isArray(x) && String(x[0] || "").trim() && Number(String(x[1] || "").replace(/[^0-9.,]/g, "").replace(",", ".")) > 0).map((x) => x[0]) }],
    secciones: [
      {
        id: "marcas", titulo: "Marcas", intro: "Las marcas que vendes y reparas. Ruedan arriba de la página: el cliente toca la suya y ve lo que le sirve.",
        campos: [
          { tipo: "lista", ruta: "catalogo.marcas", etiqueta: "Marcas", item: "marca", titulo: "nombre", foto: "logo", prefijoId: "m", maximo: 24,
            ayuda: "En el orden en que quieres que salgan.",
            nuevo: { nombre: "Marca nueva", logo: "", color: "#3C5A99" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 20, requerido: true, placeholder: "Ej: Samsung" },
              { tipo: "color", clave: "color", etiqueta: "Color del cuadro", ayuda: "El cuadro con la inicial de la marca sale de este color." },
              { tipo: "foto", clave: "logo", etiqueta: "Logo (opcional)", max: 400, galeria: false, ayuda: "Si no subes uno, sale la inicial de la marca en un cuadro de color. Usa solo logos que puedas usar." },
            ] },
        ],
      },
      {
        id: "menu", titulo: "Productos", intro: "Tus secciones, equipos, accesorios y servicios. En cada uno marcas a qué marcas les sirve, o si le sirve a cualquiera.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Secciones", item: "sección", titulo: "nombre", prefijoId: "cat", maximo: 14,
            ayuda: "Son los botones del riel de la página.",
            nuevo: { nombre: "Nueva sección", dibujo: "otro", nota: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo", opciones: OPCIONES_DIBUJO, lista: true },
              { tipo: "texto", clave: "nota", etiqueta: "Nota debajo del título", max: 120, ayuda: "Opcional. Ej: «El vidrio te lo ponemos gratis»." },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Productos", item: "producto", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Producto nuevo", desc: "", dibujo: "otro", precio: 1, antes: 0, versiones: [], foto: "", universal: true, marcas: [], condicion: "nuevo", estado: "", garantia: "", colores: [], detalles: [], servicio: false, destacado: false, agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Samsung Galaxy A15" },
              { tipo: "selector", clave: "cat", etiqueta: "Sección", opciones: { desde: "catalogo.categorias" } },
              { tipo: "interruptor", clave: "universal", etiqueta: "Le sirve a cualquier marca", ayuda: "Para cargadores tipo C, audífonos, cornetas y servicios." },
              { tipo: "multi", clave: "marcas", etiqueta: "De qué marca es o a cuáles les sirve", opciones: opcionesMarcas, si: { ruta: "universal", distinto: true }, ayuda: "Toca las marcas. Las agregas en la sección Marcas." },
              { tipo: "pares", clave: "versiones", dinero: true, etiqueta: "Versiones y precios", max: 6, boton: "Agregar versión", placeholderA: "Ej: 128 GB", placeholderB: "Precio en $, ej: 189",
                ayuda: "Para las capacidades (128 GB, 256 GB) o los largos (1 m, 2 m). Si no pones ninguna, se usa el precio de abajo." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio (si no tiene versiones)" },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las ofertas: sale tachado. Solo con un precio. Déjalo en 0 si no está en oferta." },
              { tipo: "lista", clave: "colores", etiqueta: "Colores", item: "color", titulo: "nombre", prefijoId: "col", maximo: 8, muestra: "hex",
                ayuda: "El cliente toca el color y el dibujo del teléfono se pinta. El color va escrito en el pedido.",
                nuevo: { nombre: "Color nuevo", hex: "#3C5A99" },
                campos: [
                  { tipo: "texto", clave: "nombre", etiqueta: "Nombre del color", max: 24, requerido: true, placeholder: "Ej: Azul oscuro" },
                  { tipo: "color", clave: "hex", etiqueta: "Color" },
                ] },
              { tipo: "selector", clave: "condicion", etiqueta: "Condición", opciones: [{ id: "nuevo", nombre: "Nuevo" }, { id: "comonuevo", nombre: "Como nuevo" }, { id: "usado", nombre: "Usado" }, { id: "", nombre: "No mostrar" }] },
              { tipo: "texto", clave: "estado", etiqueta: "Cómo está (opcional)", max: 40, placeholder: "Ej: Batería 88 %, sin rayas", ayuda: "Para los usados: la salud de la batería y los detalles." },
              { tipo: "texto", clave: "garantia", etiqueta: "Garantía (opcional)", max: 24, placeholder: "Ej: 6 meses" },
              { tipo: "pares", clave: "detalles", etiqueta: "Datos del equipo", max: 4, placeholderA: "Ej: Pantalla", placeholderB: "Ej: 6,5 pulgadas" },
              { tipo: "interruptor", clave: "servicio", etiqueta: "Es un servicio (se cotiza)", ayuda: "En vez de «Agregar», el botón llena la orden de servicio técnico con este servicio." },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo", opciones: OPCIONES_DIBUJO, lista: true, ayuda: "Sale si no le pones foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto (opcional)", max: 800, galeria: false, ayuda: "Mejor cuadrada y con fondo claro." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 160, placeholder: "Ej: Incluye cargador y forro" },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Sale en «Lo más buscado»", ayuda: "La primera fila de la pared cuando el cliente todavía no elige su marca." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado hoy" },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "secciones", nombre: "Lo más buscado", fija: true },
      { id: "orden", nombre: "Orden de servicio" },
      { id: "info-zona", nombre: "Dónde estamos" },
    ],
    apariencia: [
      { tipo: "interruptor", ruta: "promo.activo", etiqueta: "Banner de promoción", ayuda: "El cuadro grande de arriba, con tus teléfonos dibujados o tu foto." },
      { tipo: "texto", ruta: "promo.titulo", etiqueta: "Título del banner", max: 70, placeholder: "Ej: Recibimos tu usado como parte de pago" },
      { tipo: "area", ruta: "promo.texto", etiqueta: "Texto del banner", max: 160, placeholder: "Ej: Trae tu teléfono actual y llévate uno nuevo." },
      { tipo: "texto", ruta: "promo.boton", etiqueta: "Botón del banner", max: 30, placeholder: "Ej: Cotizar mi teléfono" },
      { tipo: "selector", ruta: "promo.destino", etiqueta: "El botón lleva a", opciones: [{ id: "cambio", nombre: "Cotizar el usado (orden de servicio)" }, { id: "reparar", nombre: "Reparar (orden de servicio)" }, { id: "catalogo", nombre: "El catálogo" }] },
      { tipo: "foto", ruta: "promo.foto", etiqueta: "Foto del banner (opcional)", max: 1200, galeria: false, ayuda: "Si no subes una, salen tus teléfonos dibujados en sus colores." },
      { tipo: "interruptor", ruta: "menu.rodar", etiqueta: "Las marcas ruedan solas", ayuda: "Se detienen cuando el cliente las toca." },
      { tipo: "interruptor", ruta: "menu.buscador", etiqueta: "Buscador de productos" },
      { tipo: "texto", ruta: "menu.tituloOfertas", etiqueta: "Título de los destacados", max: 30, placeholder: "Lo más buscado" },
      { tipo: "interruptor", ruta: "servicio.activo", etiqueta: "Orden de servicio técnico", ayuda: "El formulario para cotizar una reparación por WhatsApp." },
      { tipo: "interruptor", ruta: "servicio.cambio", etiqueta: "Recibimos usados como parte de pago", ayuda: "En la orden sale «Dar mi usado como parte de pago»." },
      { tipo: "texto", ruta: "servicio.nota", etiqueta: "Nota del servicio técnico", max: 80, placeholder: "Ej: Revisión gratis. Te damos el precio exacto por WhatsApp." },
    ],
  };

  const TODAS_MENOS_IPHONE = ["samsung", "xiaomi", "infinix", "tecno", "motorola", "honor"];
  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Celulares, accesorios y servicio técnico",
      descripcion: "Celulares nuevos y usados con garantía, forros, vidrios, cargadores y servicio técnico. Elige tu marca y pide por WhatsApp.",
      direccion: "C.C. La Esquina, local 12, planta baja",
      horario: { 0: ["11:00", "17:00"], 1: ["09:00", "19:00"], 2: ["09:00", "19:00"], 3: ["09:00", "19:00"], 4: ["09:00", "19:00"], 5: ["09:00", "19:30"], 6: ["09:00", "19:30"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 3, gratisDesde: 0, notaDelivery: "El delivery tiene un costo según la zona." },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    promo: { activo: true, titulo: "Recibimos tu usado como parte de pago", texto: "Trae tu teléfono actual y llévate uno nuevo. Te decimos en el momento cuánto vale.", boton: "Cotizar mi teléfono", destino: "cambio", foto: "" },
    menu: { buscador: true, rodar: true, tituloOfertas: "Lo más buscado" },
    servicio: { activo: true, cambio: true, nota: "Revisión gratis. Te damos el precio exacto por WhatsApp." },
    catalogo: {
      // Cuadros con la inicial y un color de la demostración (no son los logos de las marcas)
      marcas: [
        { id: "samsung", nombre: "Samsung", logo: "", color: "#1F3FA8" }, { id: "iphone", nombre: "iPhone", logo: "", color: "#3A3D44" }, { id: "xiaomi", nombre: "Xiaomi", logo: "", color: "#F26B1D" },
        { id: "infinix", nombre: "Infinix", logo: "", color: "#0E7C66" }, { id: "tecno", nombre: "Tecno", logo: "", color: "#2C6BEA" }, { id: "motorola", nombre: "Motorola", logo: "", color: "#E6E9EE" },
        { id: "honor", nombre: "Honor", logo: "", color: "#6B4FD8" },
      ],
      categorias: [
        { id: "celulares", nombre: "Celulares", dibujo: "tel-columna", nota: "Nuevos y usados, con garantía." },
        { id: "protege", nombre: "Forros y vidrios", dibujo: "forro", nota: "El vidrio te lo ponemos gratis en la tienda." },
        { id: "carga", nombre: "Cargadores y cables", dibujo: "cargador", nota: "" },
        { id: "audio", nombre: "Audífonos y cornetas", dibujo: "audifonos", nota: "" },
        { id: "extras", nombre: "Relojes y más", dibujo: "reloj", nota: "" },
        { id: "servicio", nombre: "Servicio técnico", dibujo: "pantalla", nota: "Revisión gratis. El precio final depende del modelo." },
      ],
      productos: [
        prod("c1", "celulares", "Samsung Galaxy A15", "tel-columna", [["128 GB", 169], ["256 GB", 199]], ["samsung"], {
          garantia: "6 meses", destacado: true, colores: [color("azul", "Azul oscuro", "#25324F"), color("negro", "Negro", "#1D1E22"), color("amarillo", "Amarillo claro", "#EFE3A0")],
          detalles: [["Pantalla", "6,5 pulgadas"], ["Cámara", "50 MP"], ["Batería", "5000 mAh"]] }),
        prod("c2", "celulares", "Redmi 13C", "tel-columna", [["128 GB", 119], ["256 GB", 139]], ["xiaomi"], {
          garantia: "6 meses", colores: [color("negro", "Negro medianoche", "#202329"), color("verde", "Verde trébol", "#7FA88B"), color("azul", "Azul glaciar", "#A8C2DC")],
          detalles: [["Pantalla", "6,7 pulgadas"], ["Cámara", "50 MP"], ["Batería", "5000 mAh"]] }),
        prod("c3", "celulares", "iPhone 13", "tel-cuadro", [["128 GB", 389], ["256 GB", 449]], ["iphone"], {
          condicion: "usado", estado: "Batería 88 %, sin rayas", garantia: "3 meses", destacado: true,
          colores: [color("medianoche", "Medianoche", "#232A31"), color("blanco", "Blanco estelar", "#F1EEE8"), color("azul", "Azul", "#2E4E6E")],
          detalles: [["Pantalla", "6,1 pulgadas"], ["Cámara", "12 MP doble"]] }),
        prod("c4", "celulares", "iPhone 15", "tel-cuadro", [["128 GB", 829], ["256 GB", 949]], ["iphone"], {
          garantia: "12 meses", desc: "Nuevo, sellado en su caja.", colores: [color("negro", "Negro", "#2B2E33"), color("rosado", "Rosado", "#EBD3D6"), color("verde", "Verde", "#CAD8C3")],
          detalles: [["Pantalla", "6,1 pulgadas"], ["Cámara", "48 MP"]] }),
        prod("c5", "celulares", "Infinix Hot 40i", "tel-redondo", [["128 GB", 129], ["256 GB", 149]], ["infinix"], {
          garantia: "6 meses", destacado: true, colores: [color("negro", "Negro estelar", "#1F2228"), color("dorado", "Dorado", "#D8C399"), color("verde", "Verde", "#9AC6B7")],
          detalles: [["Pantalla", "6,56 pulgadas"], ["Cámara", "50 MP"], ["Batería", "5000 mAh"]] }),
        prod("c6", "celulares", "Tecno Spark 20", "tel-redondo", [["128 GB", 125]], ["tecno"], {
          garantia: "6 meses", colores: [color("negro", "Negro", "#1E1F24"), color("cian", "Azul cian", "#7EC5D7"), color("dorado", "Dorado", "#E2CE9B")],
          detalles: [["Pantalla", "6,6 pulgadas"], ["Cámara", "50 MP"]] }),
        prod("c7", "celulares", "Moto G24", "tel-columna", [["128 GB", 139]], ["motorola"], {
          garantia: "6 meses", colores: [color("grafito", "Grafito", "#3B3F45"), color("lavanda", "Lavanda", "#B8ADDA")],
          detalles: [["Pantalla", "6,56 pulgadas"], ["Batería", "5000 mAh"]] }),
        prod("c8", "celulares", "Honor X6b", "tel-redondo", [["128 GB", 135], ["256 GB", 155]], ["honor"], {
          garantia: "6 meses", colores: [color("negro", "Negro", "#18191D"), color("verde", "Verde bosque", "#2F5D50")],
          detalles: [["Pantalla", "6,56 pulgadas"], ["Batería", "5200 mAh"]] }),
        prod("c9", "celulares", "Samsung Galaxy S21 FE", "tel-columna", [["128 GB", 279]], ["samsung"], {
          condicion: "comonuevo", estado: "Batería 91 %", garantia: "3 meses", colores: [color("grafito", "Grafito", "#3A3C40"), color("lavanda", "Lavanda", "#C6B8DC")],
          detalles: [["Pantalla", "6,4 pulgadas"], ["Cámara", "12 MP triple"]] }),

        prod("f1", "protege", "Forro antigolpes Galaxy A15", "forro", un(6), ["samsung"], { destacado: true,
          colores: [color("transparente", "Transparente", "#DCE3EA"), NEGRO, color("lila", "Lila", "#B7A4E6")] }),
        prod("f2", "protege", "Forro de silicón iPhone 13 y 14", "forro", un(8), ["iphone"], { colores: [color("azul", "Azul", "#3C5A99"), color("rosado", "Rosado", "#F1B7C5"), NEGRO] }),
        prod("f3", "protege", "Forro con tapa Redmi 13C", "forro", un(7), ["xiaomi"], { colores: [NEGRO, color("vino", "Vino", "#6E2333")] }),
        prod("f4", "protege", "Forro transparente Hot 40i", "forro", un(5), ["infinix"], {}),
        prod("f5", "protege", "Vidrio templado 9D", "vidrio", un(3), "*", { destacado: true, desc: "Dinos tu modelo. Te lo ponemos gratis en la tienda." }),
        prod("f6", "protege", "Vidrio de privacidad iPhone", "vidrio", un(7), ["iphone"], { desc: "De lado no se ve tu pantalla." }),
        prod("f7", "protege", "Protector de cámara", "camara", un(3), "*", {}),

        prod("k1", "carga", "Cargador rápido 25 W tipo C", "cargador", un(14), TODAS_MENOS_IPHONE.concat("iphone"), { desc: "Para teléfonos con entrada tipo C.", colores: [BLANCO, NEGRO] }),
        prod("k2", "carga", "Cargador 20 W para iPhone", "cargador", un(12), ["iphone"], { colores: [BLANCO] }),
        prod("k3", "carga", "Cable tipo C reforzado", "cable", [["1 m", 4], ["2 m", 6]], "*", {}),
        prod("k4", "carga", "Cable Lightning para iPhone", "cable", un(5), ["iphone"], {}),
        prod("k5", "carga", "Batería portátil 10.000 mAh", "bateria", un(18), "*", { colores: [NEGRO, BLANCO], garantia: "3 meses" }),
        prod("k6", "carga", "Cargador de carro doble", "carro", un(7), "*", {}),

        prod("a1", "audio", "Audífonos inalámbricos con estuche", "audifonos", un(15), "*", { antes: 19, destacado: true, garantia: "1 mes", colores: [BLANCO, NEGRO] }),
        prod("a2", "audio", "Audífonos de diadema Bluetooth", "diadema", un(22), "*", { colores: [NEGRO, color("azul", "Azul", "#2F5DA8")] }),
        prod("a3", "audio", "Corneta Bluetooth portátil", "corneta", un(25), "*", { colores: [NEGRO, color("azul", "Azul", "#2F5DA8"), color("rojo", "Rojo", "#C8373B")] }),
        prod("a4", "audio", "Audífonos con cable tipo C", "audifonos", un(5), "*", {}),

        prod("x1", "extras", "Reloj inteligente", "reloj", un(28), "*", { garantia: "3 meses", colores: [NEGRO, color("rosado", "Rosado", "#E9C4C9")] }),
        prod("x2", "extras", "Memoria microSD", "memoria", [["64 GB", 8], ["128 GB", 13]], "*", {}),
        prod("x3", "extras", "Soporte de carro magnético", "carro", un(6), "*", {}),

        prod("s1", "servicio", "Cambio de pantalla", "pantalla", un(35), "*", { servicio: true, condicion: "", desc: "Pantalla original o de buena calidad, tú eliges." }),
        prod("s2", "servicio", "Cambio de batería", "pila", un(18), "*", { servicio: true, condicion: "" }),
        prod("s3", "servicio", "Cambio de pin de carga", "pin", un(12), "*", { servicio: true, condicion: "" }),
        prod("s4", "servicio", "Software y liberación", "software", un(10), "*", { servicio: true, condicion: "" }),
        prod("s5", "servicio", "Limpieza por mojado", "gota", un(15), "*", { servicio: true, condicion: "" }),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).tecnologia = P;
})();
