/* Plantilla Repuestos y lubricantes: el catálogo de aplicaciones del mostrador en el teléfono.
   El cliente busca por sección, nombre o código y pide por WhatsApp con su carro escrito. Si el dueño prende
   «Buscar por carro», además elige su carro y ve el aceite que lleva y solo los repuestos que le sirven.
   Aquí están los datos de fábrica, los temas y lo que el dueño puede editar desde su panel.
   Las marcas de carros salen solo como aplicación (a qué carro le sirve cada repuesto). */
(function () {
  const K = window.EU_CATALOGOS;

  /* Dibujos de los repuestos (la página los pinta a línea, como en un catálogo, cuando no hay foto) */
  const DIBUJOS = [
    ["aceite", "Aceite (litro)"], ["galon", "Galón de aceite o refrigerante"], ["liquido", "Líquido de frenos o dirección"],
    ["spray", "Spray o silicón"], ["filtroaceite", "Filtro de aceite"], ["filtroaire", "Filtro de aire o de cabina"],
    ["filtrogas", "Filtro de gasolina"], ["pastillas", "Pastillas de freno"], ["bandas", "Bandas de freno"], ["disco", "Disco de freno"],
    ["bujia", "Bujía"], ["cables", "Cables de bujía"], ["bobina", "Bobina de encendido"], ["amortiguador", "Amortiguador"],
    ["terminal", "Terminal o rótula"], ["meseta", "Meseta (bandeja)"], ["correa", "Correa"], ["bomba", "Bomba de agua"],
    ["termostato", "Termostato"], ["bateria", "Batería"], ["bombillo", "Bombillo"], ["plumilla", "Plumilla limpiaparabrisas"],
    ["triangulo", "Triángulo de emergencia"], ["llave", "Servicio de taller"], ["escaner", "Escáner"], ["otro", "Caja de repuesto"],
  ];
  const OPCIONES_DIBUJO = DIBUJOS.map((d) => ({ id: d[0], nombre: d[1] }));

  // Los carros del dueño, para marcar a cuáles les sirve cada repuesto: «Toyota Corolla 1.8»
  // Con «Buscar por carro» apagado, el panel no pide nada de los carros
  const CON_CARROS = { ruta: "menu.carros" };
  const opcionesCarros = (c) => ((c && c.catalogo && c.catalogo.vehiculos) || []).filter((v) => v && v.id)
    .map((v) => ({ id: v.id, nombre: [v.marca, v.modelo, v.motor].filter(Boolean).join(" ") || "Carro sin nombre" }));

  // pres: lista de [presentación, precio] (aceites: «1 L» y «Galón 4 L»). Con una sola, sale debajo del nombre.
  const prod = (id, cat, nombre, dibujo, pres, aplica, extra) => Object.assign({
    id, cat, nombre, codigo: "", desc: "", dibujo, foto: "", antes: 0,
    precio: Math.min.apply(null, pres.map((x) => Number(x[1]) || 0)),
    presentaciones: pres.length > 1 || /\d/.test(pres[0][0]) ? pres.map((x) => [x[0], String(x[1])]) : [],
    universal: aplica === "*", vehiculos: aplica === "*" ? [] : aplica,
    rol: "", viscosidad: "", destacado: false, agotado: false,
  }, extra || {});
  const un = (precio) => [["", precio]];

  // Grupos de carros para los datos de ejemplo
  const TOY = ["v-corolla", "v-yaris"];
  const GM = ["v-aveo", "v-optra", "v-spark"];
  const COREA = ["v-getz", "v-rio"];
  const CHICOS = ["v-yaris", "v-aveo", "v-spark", "v-siena", "v-logan", "v-getz", "v-rio", "v-orinoco"];

  // La página de los temas claros: la cabecera y la barra del pedido siguen en carbón
  const CLARO = { "--papel": "#F3F3F4", "--hoja": "#FFFFFF", "--hoja-2": "#ECEDEF", "--campo": "#FFFFFF", "--lamina": "#F1F0EE",
    "--tinta": "#141518", "--gris": "#5A5F66", "--regla": "#D9DCE0", "--verde": "#13753A" };

  const P = {
    id: "repuestos",
    nombre: "Repuestos",
    rubro: "Repuestos y lubricantes",
    descripcion: "El catálogo de tu repuestera en el teléfono: aceites, filtros y repuestos por sección, con código, precio y buscador. El cliente arma su pedido y te lo envía por WhatsApp con su carro escrito.",
    ideal: "Repuesteras, autoperiquitos, lubricadoras y casas de lubricantes",
    puntos: ["Aceites por litro y por galón", "Filtros, frenos y más, con código y precio", "Servicios del taller, como el cambio de aceite", "«¿No encuentras tu repuesto?»: te pregunta por WhatsApp"],
    mascotas: ["llanta", "estrella"], // las que salen primero en el panel
    mascota: "",
    encomienda: true, // ofrece «Envío por encomienda» si el dueño lo prende en Entregas y pagos
    deliveryGratis: true, // muestra «Delivery gratis desde» en Entregas y pagos (de entrada apagado: 0)
    tipoNegocio: "AutoPartsStore", // para Google (schema.org)
    nombreDemo: "Repuestos La Troncal",
    vistaPrevia: "/t/repuestos/vista.webp",
    varFuente: "--f-titulos",
    botones: ".agregar, .otro-btn, .wa, .ver, .seguir, .enviar, .btn-rojo, .btn-naranja, .btn-claro", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["cuadricula"],
    dibujos: DIBUJOS,
    galeria: [],
    textosPanel: {
      pasoCatalogo: "Pon tus repuestos y precios",
      boton: "Busca el repuesto de tu carro", escanea: "Escanea y busca tu repuesto", compartir: "Busca el repuesto de tu carro aquí:", frase: "Busca lo que necesitas, mira el precio y pide por WhatsApp.",
    },
    temas: [
      { id: "catalogo", nombre: "Galpón rojo", muestra: ["#D7261E", "#111214", "#F4F2EF"], modo: "dark" },
      { id: "galpon", nombre: "Azul de noche", muestra: ["#2563EB", "#111214", "#F4F2EF"], modo: "dark",
        vars: { "--tinta-2": "#2563EB", "--tinta-2-hondo": "#1D4ED8", "--sobre-tinta-2": "#FFFFFF" } },
      { id: "aceite", nombre: "Aceite", muestra: ["#F2B70F", "#111214", "#F4F2EF"], modo: "dark",
        vars: { "--tinta-2": "#F2B70F", "--tinta-2-hondo": "#D9A20A", "--sobre-tinta-2": "#141518" } },
      { id: "noche", nombre: "Noche naranja", muestra: ["#EE5A12", "#111214", "#F4F2EF"], modo: "dark",
        vars: { "--tinta-2": "#EE5A12", "--tinta-2-hondo": "#F07A3E", "--sobre-tinta-2": "#141518" } },
      { id: "pista", nombre: "Pista (claro)", muestra: ["#D7261E", "#FFFFFF", "#141518"], modo: "light",
        vars: Object.assign({ "--tinta-2": "#D7261E", "--tinta-2-hondo": "#A51A13", "--sobre-tinta-2": "#FFFFFF" }, CLARO) },
      { id: "taller", nombre: "Taller azul (claro)", muestra: ["#1D3E7A", "#FFFFFF", "#141518"], modo: "light",
        vars: Object.assign({ "--tinta-2": "#1D3E7A", "--tinta-2-hondo": "#142C58", "--sobre-tinta-2": "#FFFFFF" }, CLARO) },
      { id: "cromado", nombre: "Cromado (claro)", muestra: ["#4A525C", "#FFFFFF", "#141518"], modo: "light",
        vars: Object.assign({ "--tinta-2": "#4A525C", "--tinta-2-hondo": "#30363D", "--sobre-tinta-2": "#FFFFFF" }, CLARO) },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--tinta-2"] = c.principal;
        v["--sobre-tinta-2"] = col.sobre(c.principal);
        v["--tinta-2-hondo"] = col.mezclar(c.principal, "#000000", 0.22);
      }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--papel"] = c.fondo;
        v["--hoja"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.06) : "#ffffff";
        v["--hoja-2"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.11 : 0.05);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.2) : "#ffffff";
        v["--tinta"] = oscuro ? "#F4F2EF" : "#141518";
        v["--gris"] = oscuro ? "#A3A8AF" : "#5A5F66";
        v["--regla"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.16 : 0.14);
        v["--verde"] = oscuro ? "#4ADE80" : "#13753A";
      }
      return v;
    },
    // panel → Recordatorios (panel/recordatorios.js). «conocidos»: los carros que ya cargó, para elegirlos al anotar
    recordatorios: { vehiculo: "Carro", ejemplo: "Ej: Corolla 2015, placa AB123CD", servicios: ["Cambio de aceite", "Entonación", "Frenos", "Batería"],
      conocidos: (c) => ((c.catalogo && c.catalogo.vehiculos) || []).map((v) => [v.marca, v.modelo, v.motor].map((x) => String(x || "").trim()).filter(Boolean).join(" ")) },
    agotados: [{ ruta: "catalogo.productos", titulo: "Repuestos" }],
    // Con varias presentaciones (1 L, galón), el stock va por presentación
    stock: [{ ruta: "catalogo.productos", titulo: "Repuestos", variantes: (p) => (Array.isArray(p.presentaciones) ? p.presentaciones : []).filter((x) => Array.isArray(x) && String(x[0] || "").trim() && Number(String(x[1] || "").replace(/[^0-9.,]/g, "").replace(",", ".")) > 0).map((x) => x[0]) }],
    secciones: [
      {
        id: "menu", titulo: "Repuestos", intro: "Tus secciones, repuestos y precios. En la descripción puedes decir a qué carros les sirve cada uno.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Secciones", item: "sección", titulo: "nombre", fotoDe: "foto", prefijoId: "cat", maximo: 16,
            ayuda: "Son los cuadros con foto de «Compra por sección» y los botones del índice.",
            nuevo: { nombre: "Nueva sección", dibujo: "otro", foto: "", nota: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo", opciones: OPCIONES_DIBUJO, lista: true },
              { tipo: "foto", clave: "foto", etiqueta: "Foto de la sección", max: 1200, cubre: true, galeria: false, ayuda: "Opcional. Si no subes una, sale una foto de fábrica que va con el dibujo (frenos, filtros, aceite…). Mejor horizontal." },
              { tipo: "texto", clave: "nota", etiqueta: "Nota debajo del título", max: 120, ayuda: "Opcional. Ej: «Te las instalamos aquí mismo»." },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Repuestos", item: "repuesto", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Repuesto nuevo", codigo: "", desc: "", dibujo: "otro", precio: 1, antes: 0, presentaciones: [], foto: "", universal: false, vehiculos: [], rol: "", viscosidad: "", destacado: false, agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Pastillas de freno delanteras" },
              { tipo: "selector", clave: "cat", etiqueta: "Sección", opciones: { desde: "catalogo.categorias" } },
              { tipo: "texto", clave: "codigo", etiqueta: "Código (opcional)", max: 24, placeholder: "Ej: PD-1801", ayuda: "Sale en la tabla. El cliente también lo puede buscar." },
              { tipo: "interruptor", clave: "universal", etiqueta: "Le sirve a cualquier carro", siPagina: CON_CARROS, ayuda: "Para aceites, líquidos, plumillas, accesorios y servicios." },
              { tipo: "multi", clave: "vehiculos", etiqueta: "A qué carros les sirve", opciones: opcionesCarros, si: { ruta: "universal", distinto: true }, siPagina: CON_CARROS, ayuda: "Toca los carros. Los agregas en la sección Carros." },
              { tipo: "pares", clave: "presentaciones", dinero: true, etiqueta: "Presentaciones y precios", max: 6, boton: "Agregar presentación", placeholderA: "Ej: Galón 4 L", placeholderB: "Precio en $, ej: 25",
                ayuda: "Para los aceites: «1 L» y «Galón 4 L» (pon los litros en el nombre y la página calcula el cambio de aceite). Si no pones ninguna, se usa el precio de abajo." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio (si no tiene presentaciones)" },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las ofertas: sale tachado. Solo en repuestos con un precio. Déjalo en 0 si no está en oferta." },
              { tipo: "selector", clave: "rol", siPagina: CON_CARROS, etiqueta: "Para el cambio de aceite", opciones: [{ id: "", nombre: "No" }, { id: "aceite", nombre: "Es aceite de motor" }, { id: "filtro", nombre: "Es filtro de aceite" }],
                ayuda: "La página arma el cambio completo del carro del cliente: el aceite con su viscosidad y el filtro que le sirve." },
              { tipo: "texto", clave: "viscosidad", etiqueta: "Viscosidad", max: 12, placeholder: "Ej: 5W-30", si: { ruta: "rol", igual: "aceite" }, siPagina: CON_CARROS },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo", opciones: OPCIONES_DIBUJO, lista: true, ayuda: "Sale si no le pones foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto (opcional)", max: 800, galeria: false, ayuda: "Mejor cuadrada y con fondo claro." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 160, placeholder: "Ej: Para Corolla y Yaris. No hacen ruido" },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Sale en «Lo más pedido»", ayuda: "Sale de primero, antes de las secciones." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado hoy" },
            ] },
        ],
      },
      {
        id: "carros", titulo: "Carros", intro: "Los carros que atiendes. El cliente busca el suyo por marca y ve lo que le sirve y el aceite que lleva.",
        campos: [
          { tipo: "interruptor", ruta: "menu.carros", etiqueta: "Buscar por carro",
            ayuda: "Prendido: sale «¿Qué carro tienes?» con tu lista de carros. Apagado: tu página muestra todos los repuestos sin lista de carros, y el cliente escribe el suyo en el pedido si quiere." },
          { tipo: "lista", ruta: "catalogo.vehiculos", si: CON_CARROS, etiqueta: "Carros", item: "carro", titulo: "modelo", prefijoId: "v", maximo: 80,
            agrupar: { clave: "marca" },
            ayuda: "Cada marca sale como una pestaña. Si dos versiones llevan repuestos distintos, ponlas por separado (ej: Corolla 1.6 y Corolla 1.8).",
            nuevo: { marca: "", modelo: "Modelo nuevo", motor: "", anos: "", aceite: "", litros: 0 },
            campos: [
              { tipo: "texto", clave: "marca", etiqueta: "Marca", max: 24, requerido: true, placeholder: "Ej: Toyota" },
              { tipo: "texto", clave: "modelo", etiqueta: "Modelo", max: 30, requerido: true, placeholder: "Ej: Corolla" },
              { tipo: "texto", clave: "motor", etiqueta: "Motor", max: 16, placeholder: "Ej: 1.8" },
              { tipo: "texto", clave: "anos", etiqueta: "Años", max: 20, placeholder: "Ej: 2009-2014" },
              { tipo: "texto", clave: "aceite", etiqueta: "Aceite que lleva", max: 12, placeholder: "Ej: 5W-30", ayuda: "La viscosidad. Si tienes un aceite con la misma, la página arma el cambio de aceite completo." },
              { tipo: "numero", clave: "litros", etiqueta: "Litros de aceite (con filtro)", decimal: true, min: 0, max: 20, ayuda: "Ej: 4.2. Déjalo en 0 si no quieres mostrarlo." },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "secciones", nombre: "Lo más pedido", fija: true },
      { id: "pregunta", nombre: "¿No encuentras tu repuesto?" },
      { id: "info", nombre: "La tienda", sel: "main > .info" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en la portada", max: 40, placeholder: "Ej: Cambio de aceite mientras esperas", ayuda: "Una frase corta en la franja de arriba, al lado de «Abierto». Déjala vacía para quitarla." },
      { tipo: "texto", ruta: "portada.titulo", etiqueta: "Título del banner", max: 60, placeholder: "El repuesto exacto para tu carro", ayuda: "La frase grande sobre la foto. Déjala vacía para usar la de fábrica." },
      { tipo: "foto", ruta: "portada.foto", etiqueta: "Foto del banner", max: 1600, cubre: true, galeria: false, ayuda: "Opcional. Mejor horizontal y oscura (tu local, tu mostrador, una pieza). Si no subes una, sale la rueda con el freno." },
      { tipo: "interruptor", ruta: "menu.buscador", etiqueta: "Buscador de repuestos" },
      { tipo: "texto", ruta: "menu.tituloOfertas", etiqueta: "Título de los destacados", max: 30, placeholder: "Lo más pedido" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Repuestos y lubricantes",
      descripcion: "Repuestos, aceites y filtros para tu carro. Busca lo que necesitas y pide por WhatsApp.",
      direccion: "Av. Principal, al lado de la estación de servicio",
      horario: { 0: ["08:00", "13:00"], 1: ["07:30", "18:00"], 2: ["07:30", "18:00"], 3: ["07:30", "18:00"], 4: ["07:30", "18:00"], 5: ["07:30", "18:00"], 6: ["08:00", "16:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 2, gratisDesde: 0, notaDelivery: "El delivery tiene un costo según la zona." },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { nota: "Cambio de aceite mientras esperas" },
    menu: { buscador: true, carros: false, tituloOfertas: "Lo más pedido" },
    catalogo: {
      vehiculos: [
        { id: "v-corolla", marca: "Toyota", modelo: "Corolla", motor: "1.8", anos: "2009-2014", aceite: "5W-30", litros: 4.2 },
        { id: "v-yaris", marca: "Toyota", modelo: "Yaris", motor: "1.5", anos: "2006-2013", aceite: "5W-30", litros: 3.7 },
        { id: "v-hilux", marca: "Toyota", modelo: "Hilux", motor: "2.7", anos: "2006-2015", aceite: "15W-40", litros: 5.5 },
        { id: "v-aveo", marca: "Chevrolet", modelo: "Aveo", motor: "1.6", anos: "2005-2014", aceite: "10W-30", litros: 3.75 },
        { id: "v-optra", marca: "Chevrolet", modelo: "Optra", motor: "1.8", anos: "2005-2012", aceite: "10W-30", litros: 4.5 },
        { id: "v-spark", marca: "Chevrolet", modelo: "Spark", motor: "1.0", anos: "2006-2015", aceite: "10W-30", litros: 3 },
        { id: "v-fiesta", marca: "Ford", modelo: "Fiesta", motor: "1.6", anos: "2004-2011", aceite: "10W-30", litros: 4.1 },
        { id: "v-explorer", marca: "Ford", modelo: "Explorer", motor: "4.0", anos: "2002-2010", aceite: "20W-50", litros: 4.7 },
        { id: "v-siena", marca: "Fiat", modelo: "Siena", motor: "1.4", anos: "2008-2013", aceite: "15W-40", litros: 3 },
        { id: "v-logan", marca: "Renault", modelo: "Logan", motor: "1.6", anos: "2007-2014", aceite: "15W-40", litros: 3.4 },
        { id: "v-getz", marca: "Hyundai", modelo: "Getz", motor: "1.6", anos: "2006-2012", aceite: "10W-30", litros: 3.3 },
        { id: "v-rio", marca: "Kia", modelo: "Rio", motor: "1.5", anos: "2005-2011", aceite: "10W-30", litros: 3.3 },
        { id: "v-lancer", marca: "Mitsubishi", modelo: "Lancer", motor: "2.0", anos: "2008-2015", aceite: "5W-30", litros: 4.3 },
        { id: "v-orinoco", marca: "Chery", modelo: "Orinoco", motor: "1.8", anos: "2011-2016", aceite: "10W-30", litros: 4 },
      ],
      categorias: [
        { id: "lubricantes", nombre: "Lubricantes", dibujo: "aceite", nota: "Aceites de motor por litro y por galón." },
        { id: "filtros", nombre: "Filtros", dibujo: "filtroaceite", nota: "" },
        { id: "frenos", nombre: "Frenos", dibujo: "pastillas", nota: "Te las instalamos aquí mismo." },
        { id: "encendido", nombre: "Encendido", dibujo: "bujia", nota: "" },
        { id: "suspension", nombre: "Suspensión y dirección", dibujo: "amortiguador", nota: "" },
        { id: "motor", nombre: "Correas y enfriamiento", dibujo: "correa", nota: "" },
        { id: "electrico", nombre: "Eléctrico", dibujo: "bateria", nota: "" },
        { id: "accesorios", nombre: "Accesorios y limpieza", dibujo: "plumilla", nota: "" },
        { id: "taller", nombre: "Taller", dibujo: "llave", nota: "Traes tu carro y lo hacemos en el local." },
      ],
      productos: [
        prod("l1", "lubricantes", "Aceite sintético 5W-30", "aceite", [["1 L", 9], ["Galón 4 L", 32]], "*", { rol: "aceite", viscosidad: "5W-30", codigo: "AC-530", destacado: true }),
        prod("l2", "lubricantes", "Aceite semisintético 10W-30", "aceite", [["1 L", 7], ["Galón 4 L", 25]], "*", { rol: "aceite", viscosidad: "10W-30", codigo: "AC-1030" }),
        prod("l3", "lubricantes", "Aceite mineral 15W-40", "aceite", [["1 L", 6], ["Galón 4 L", 21]], "*", { rol: "aceite", viscosidad: "15W-40", codigo: "AC-1540" }),
        prod("l4", "lubricantes", "Aceite mineral 20W-50", "aceite", [["1 L", 5.5], ["Galón 4 L", 19.5]], "*", { rol: "aceite", viscosidad: "20W-50", codigo: "AC-2050", desc: "Para motores con muchos kilómetros." }),
        prod("l5", "lubricantes", "Refrigerante listo para usar", "galon", [["Galón 4 L", 9]], "*", { codigo: "RF-01", destacado: true }),
        prod("l6", "lubricantes", "Aceite para caja automática ATF", "aceite", [["1 L", 8]], "*", { codigo: "ATF-3" }),
        prod("l7", "lubricantes", "Líquido de frenos DOT 4", "liquido", [["350 ml", 4.5]], "*", { codigo: "LF-DOT4" }),
        prod("l8", "lubricantes", "Aceite de dirección hidráulica", "liquido", [["1 L", 6]], "*", { codigo: "DH-01" }),

        prod("f1", "filtros", "Filtro de aceite", "filtroaceite", un(4.5), TOY.concat("v-hilux"), { rol: "filtro", codigo: "FA-101" }),
        prod("f2", "filtros", "Filtro de aceite", "filtroaceite", un(3.8), GM, { rol: "filtro", codigo: "FA-204" }),
        prod("f3", "filtros", "Filtro de aceite", "filtroaceite", un(4.2), ["v-fiesta", "v-explorer"], { rol: "filtro", codigo: "FA-310" }),
        prod("f4", "filtros", "Filtro de aceite", "filtroaceite", un(4), COREA.concat("v-lancer", "v-orinoco"), { rol: "filtro", codigo: "FA-415" }),
        prod("f5", "filtros", "Filtro de aceite", "filtroaceite", un(3.6), ["v-siena", "v-logan"], { rol: "filtro", codigo: "FA-520" }),
        prod("f6", "filtros", "Filtro de aire", "filtroaire", un(7), TOY, { codigo: "FR-110" }),
        prod("f7", "filtros", "Filtro de aire", "filtroaire", un(6.5), ["v-aveo", "v-optra"], { codigo: "FR-212" }),
        prod("f8", "filtros", "Filtro de gasolina", "filtrogas", un(5), GM.concat("v-fiesta", "v-siena", "v-logan"), { codigo: "FG-30" }),
        prod("f9", "filtros", "Filtro de aire acondicionado", "filtroaire", un(6), TOY.concat("v-lancer", "v-rio", "v-getz"), { codigo: "FC-77", desc: "El de la cabina: quita el polvo y el mal olor del aire." }),

        prod("b1", "frenos", "Pastillas de freno delanteras", "pastillas", un(18), ["v-corolla"], { codigo: "PD-1801", desc: "Cerámicas, no hacen ruido.", destacado: true, antes: 22 }),
        prod("b2", "frenos", "Pastillas de freno delanteras", "pastillas", un(15), ["v-aveo", "v-optra"], { codigo: "PD-2104" }),
        prod("b3", "frenos", "Pastillas de freno delanteras", "pastillas", un(16), ["v-fiesta", "v-yaris", "v-logan"], { codigo: "PD-3307" }),
        prod("b4", "frenos", "Pastillas de freno delanteras", "pastillas", un(26), ["v-hilux", "v-explorer"], { codigo: "PD-4410" }),
        prod("b5", "frenos", "Bandas de freno traseras", "bandas", un(17), CHICOS, { codigo: "BF-500" }),
        prod("b6", "frenos", "Discos de freno delanteros (par)", "disco", un(48), ["v-corolla", "v-lancer"], { codigo: "DF-1820" }),

        prod("e1", "encendido", "Bujías de iridio (juego de 4)", "bujia", un(32), ["v-corolla", "v-yaris", "v-lancer", "v-orinoco"], { codigo: "BJ-IR4", destacado: true }),
        prod("e2", "encendido", "Bujías de cobre (juego de 4)", "bujia", un(10), ["v-aveo", "v-optra", "v-fiesta", "v-siena", "v-logan", "v-getz", "v-rio"], { codigo: "BJ-CU4" }),
        prod("e3", "encendido", "Cables de bujía", "cables", un(22), ["v-aveo", "v-optra"], { codigo: "CB-160" }),
        prod("e4", "encendido", "Bobina de encendido", "bobina", un(30), TOY, { codigo: "BO-18" }),

        prod("s1", "suspension", "Amortiguadores delanteros (par)", "amortiguador", un(70), ["v-corolla"], { codigo: "AM-1802" }),
        prod("s2", "suspension", "Amortiguadores delanteros (par)", "amortiguador", un(58), ["v-aveo"], { codigo: "AM-1601" }),
        prod("s3", "suspension", "Terminal de dirección", "terminal", un(12), GM.concat("v-getz"), { codigo: "TD-22" }),
        prod("s4", "suspension", "Meseta delantera", "meseta", un(38), TOY, { codigo: "MS-09" }),

        prod("c1", "motor", "Kit de correa de tiempo con tensor", "correa", un(55), ["v-aveo", "v-optra", "v-fiesta", "v-siena", "v-logan", "v-getz", "v-rio", "v-orinoco"], { codigo: "KT-114", destacado: true }),
        prod("c2", "motor", "Correa única del motor", "correa", un(18), TOY.concat("v-hilux", "v-explorer", "v-lancer"), { codigo: "CU-6PK" }),
        prod("c3", "motor", "Bomba de agua", "bomba", un(35), ["v-aveo", "v-optra"], { codigo: "BA-160" }),
        prod("c4", "motor", "Termostato con empacadura", "termostato", un(12), GM.concat("v-fiesta"), { codigo: "TM-82" }),

        prod("x1", "electrico", "Batería 12 V de 800 amperios", "bateria", un(110), ["v-corolla", "v-hilux", "v-explorer", "v-lancer", "v-optra", "v-orinoco"], { codigo: "BT-24", desc: "Con 12 meses de garantía." }),
        prod("x2", "electrico", "Batería 12 V de 600 amperios", "bateria", un(85), CHICOS, { codigo: "BT-NS40", desc: "Con 12 meses de garantía.", destacado: true }),
        prod("x3", "electrico", "Bombillos halógenos H4 (par)", "bombillo", un(8), CHICOS.concat("v-fiesta"), { codigo: "BH-H4" }),
        prod("x4", "electrico", "Bombillos LED H11 (par)", "bombillo", un(24), ["v-corolla", "v-lancer"], { codigo: "BL-H11" }),

        prod("a1", "accesorios", "Plumillas limpiaparabrisas (par)", "plumilla", un(12), "*", { codigo: "PL-1826", desc: "Dinos el carro y te damos la medida exacta." }),
        prod("a2", "accesorios", "Silicón para tablero", "spray", un(4), "*", { codigo: "SL-300" }),
        prod("a3", "accesorios", "Triángulos de emergencia (par)", "triangulo", un(15), "*", { codigo: "TR-02" }),

        prod("t1", "taller", "Cambio de aceite (mano de obra)", "llave", un(5), "*", { codigo: "SV-01", desc: "El aceite y el filtro van aparte." }),
        prod("t2", "taller", "Instalación de pastillas", "llave", un(10), "*", { codigo: "SV-02" }),
        prod("t3", "taller", "Escaneo del motor con computadora", "escaner", un(15), "*", { codigo: "SV-03", desc: "Te decimos qué falla tiene el carro." }),
      ],
    },
  });

  // Las muestras dicen en su descripción a qué carros les sirve cada repuesto: «Para Corolla y Yaris.»
  const MODELO = new Map(P.defaults.catalogo.vehiculos.map((v) => [v.id, v.modelo]));
  P.defaults.catalogo.productos.forEach((p) => {
    const m = p.vehiculos.map((id) => MODELO.get(id)).filter(Boolean);
    if (!m.length) return;
    const para = m.length === 1 ? m[0] : m.length > 3 ? m.slice(0, 3).join(", ") + " y otros" : m.slice(0, -1).join(", ") + " y " + m[m.length - 1];
    p.desc = (p.desc ? p.desc + " " : "") + "Para " + para + ".";
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).repuestos = P;
})();
