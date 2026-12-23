/* Plantilla Farmacia: la cruz verde de luces (encendida si está abierta, de turno toda la noche), la tienda
   por departamentos (medicinas, cuidado personal, cabello, maquillaje, bebés, snacks y bebidas, mascotas,
   salud en casa), cada uno con su propia página y sus categorías, los más vendidos, las ofertas de la
   semana, carteles de promoción (con descuento automático si el dueño quiere), un buscador por nombre,
   componente o síntoma, genéricos (las opciones con el mismo componente, de la más económica a la más
   cara), productos con récipe (el cliente envía la foto por WhatsApp y muestra el original al recibir),
   controlados (solo en la farmacia), «Cotiza tu récipe», servicios (tensión, glucosa, inyectables…), el
   farmacéutico responsable, inventario con fechas de vencimiento y delivery.
   Aquí están los datos de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;

  /* Dibujos de los productos (la página los pinta cuando no hay foto): [id, nombre, forma, color, franja, detalle] */
  const DIBUJOS = [
    ["caja-roja", "Caja de medicina (roja)", "caja", "#FFFFFF", "#D6453D", "#F2B33D"],
    ["caja-azul", "Caja de medicina (azul)", "caja", "#FFFFFF", "#2563B8", "#7CC4F2"],
    ["caja-verde", "Caja de medicina (verde)", "caja", "#FFFFFF", "#169366", "#9FDCC0"],
    ["caja-naranja", "Caja de medicina (naranja)", "caja", "#FFFFFF", "#E8731C", "#FFD089"],
    ["caja-morada", "Caja de medicina (morada)", "caja", "#FFFFFF", "#7B4FC9", "#D9C8F5"],
    ["blister", "Blíster de tabletas", "blister", "#CBD3DC", "#FFFFFF", "#EEF2F6"],
    ["capsulas", "Blíster de cápsulas", "blister", "#CBD3DC", "#E5484D", "#F6C844"],
    ["jarabe", "Jarabe", "jarabe", "#A8571A", "#FFFFFF", "#2563B8"],
    ["gotero", "Gotas", "gotero", "#FFFFFF", "#169366", "#E5E9EE"],
    ["frasco", "Frasco de pastillas", "frasco", "#FFFFFF", "#E8731C", "#F4F6F8"],
    ["efervescente", "Tubo efervescente", "efervescente", "#F2B33D", "#FFFFFF", "#D6453D"],
    ["crema", "Crema o pomada", "tubo", "#FFFFFF", "#2563B8", "#7CC4F2"],
    ["crema-dental", "Crema dental", "tubo", "#FFFFFF", "#D6453D", "#2563B8"],
    ["spray", "Spray nasal", "spray", "#FFFFFF", "#2E8BC9", "#BFE3F7"],
    ["inhalador", "Inhalador", "inhalador", "#2E8BC9", "#E9EEF3", "#1B4F8A"],
    ["sobre", "Sobre (suero oral, polvo)", "sobre", "#FFFFFF", "#169366", "#F2B33D"],
    ["panales", "Pañales o toallitas", "paquete", "#8FCDF3", "#FFFFFF", "#2563B8"],
    ["toallas", "Toallas sanitarias", "paquete", "#F3A6C8", "#FFFFFF", "#C2417F"],
    ["tetero", "Tetero", "tetero", "#FFFFFF", "#8FCDF3", "#F3A6C8"],
    ["formula", "Fórmula infantil", "lata", "#FFFFFF", "#2563B8", "#F2B33D"],
    ["protector", "Protector solar", "botella", "#F2B33D", "#FFFFFF", "#E8731C"],
    ["locion", "Crema o loción corporal", "botella", "#FFFFFF", "#169366", "#9FDCC0"],
    ["micelar", "Agua micelar o desmaquillante", "botella", "#F7D3E2", "#FFFFFF", "#C2417F"],
    ["alcohol", "Alcohol o antiséptico", "botella", "#FFFFFF", "#2563B8", "#D6453D"],
    ["desodorante", "Desodorante", "barra", "#FFFFFF", "#2563B8", "#9FDCC0"],
    ["champu", "Champú", "champu", "#7CC4F2", "#FFFFFF", "#2563B8"],
    ["acondicionador", "Acondicionador", "champu", "#F3A6C8", "#FFFFFF", "#C2417F"],
    ["champu-ninos", "Champú para niños", "champu", "#FFD45C", "#FFFFFF", "#E8731C"],
    ["tinte", "Tinte para el cabello", "tinte", "#6B3A1E", "#FFF4EA", "#C0392B"],
    ["gel", "Gel o crema para peinar", "pote", "#9FDCC0", "#FFFFFF", "#169366"],
    ["crema-peinar", "Crema para peinar o mascarilla", "pote", "#F3D3A2", "#FFFFFF", "#B9792F"],
    ["base", "Base de maquillaje", "base", "#E8B88A", "#FFFFFF", "#2E2A33"],
    ["polvo", "Polvo compacto", "polvo", "#E8C3A0", "#2E2A33", "#F3A6C8"],
    ["pestanina", "Máscara de pestañas", "pestanina", "#2E2A33", "#D6456B", "#E7C77A"],
    ["labial", "Labial", "labial", "#C8203F", "#2E2A33", "#E7C77A"],
    ["esmalte", "Esmalte de uñas", "esmalte", "#D6456B", "#2E2A33", "#FFFFFF"],
    ["galletas", "Galletas", "galletas", "#2E6FD0", "#C98540", "#4A2412"],
    ["chocolate", "Chocolate", "chocolate", "#5A2E1A", "#D6453D", "#E7C77A"],
    ["barra-cereal", "Barra de cereal", "chocolate", "#C98540", "#169366", "#F2B33D"],
    ["papas", "Papas o snack en bolsa", "papas", "#F2B33D", "#D6453D", "#FFE08A"],
    ["agua", "Agua", "agua", "#BFE3F7", "#2E8BC9", "#FFFFFF"],
    ["hidratante", "Bebida hidratante", "agua", "#FFB547", "#2563B8", "#FFFFFF"],
    ["perrarina", "Alimento para perros", "saco", "#D6453D", "#FFF4EA", "#6B3A1E"],
    ["gatarina", "Alimento para gatos", "saco", "#7B4FC9", "#FFF4EA", "#2E2A33"],
    ["arena", "Arena para gatos", "saco", "#9AA6B2", "#FFFFFF", "#2563B8"],
    ["lata-mascota", "Lata de comida para mascotas", "lata", "#FFFFFF", "#E8731C", "#6B3A1E"],
    ["hueso", "Premios para perros", "hueso", "#E9C9A0", "#B9792F", "#D6453D"],
    ["pipeta", "Antipulgas", "pipeta", "#2E8BC9", "#FFFFFF", "#169366"],
    ["termometro", "Termómetro", "termometro", "#FFFFFF", "#2E8BC9", "#D6453D"],
    ["tensiometro", "Tensiómetro", "tensiometro", "#FFFFFF", "#2E3A48", "#2E8BC9"],
    ["glucometro", "Glucómetro", "glucometro", "#2E3A48", "#E9EEF3", "#D6453D"],
    ["gasas", "Gasas o algodón", "gasas", "#FFFFFF", "#2563B8", "#E9EEF3"],
    ["curitas", "Vendas adhesivas", "curitas", "#E8B88A", "#F6D9BC", "#2563B8"],
    ["tapabocas", "Tapabocas", "tapabocas", "#8FCDF3", "#FFFFFF", "#2563B8"],
    ["cepillo", "Cepillo dental", "cepillo", "#2E8BC9", "#FFFFFF", "#169366"],
    ["otro", "Bolsa de la farmacia", "otro", "#FFFFFF", "#169366", "#D6453D"],
  ];
  const OPCIONES_DIBUJO = DIBUJOS.map((d) => ({ id: d[0], nombre: d[1] }));
  // Los servicios llevan un ícono de línea
  const ICONOS_SERVICIO = [
    { id: "tension", nombre: "Tensión arterial" }, { id: "glucosa", nombre: "Glucosa (gota de sangre)" }, { id: "inyeccion", nombre: "Inyectable" },
    { id: "nebulizacion", nombre: "Nebulización" }, { id: "peso", nombre: "Peso y talla" }, { id: "termometro", nombre: "Temperatura" },
    { id: "curas", nombre: "Curas" }, { id: "consulta", nombre: "Consulta o asesoría" },
  ];
  const VENTA = [{ id: "no", nombre: "Venta libre" }, { id: "si", nombre: "Con récipe" }, { id: "controlado", nombre: "Controlado" }];
  // A qué apunta un cartel de promoción: un departamento entero o una categoría
  const ENLACES = (c) => {
    const cat = (c && c.catalogo) || {};
    const deps = (Array.isArray(cat.departamentos) ? cat.departamentos : []).filter((d) => d && d.id);
    const nombreDep = new Map(deps.map((d) => [String(d.id), String(d.nombre || "")]));
    const cats = (Array.isArray(cat.categorias) ? cat.categorias : []).filter((x) => x && x.id);
    return [{ id: "", nombre: "Ninguno (solo el anuncio)" }]
      .concat(deps.map((d) => ({ id: "d:" + d.id, nombre: "Departamento: " + (d.nombre || d.id) })))
      .concat(cats.map((x) => ({ id: "c:" + x.id, nombre: "Categoría: " + (x.nombre || x.id) + (nombreDep.get(String(x.depto)) ? " (" + nombreDep.get(String(x.depto)) + ")" : "") })));
  };

  // pres: lista de [presentación, precio]. Con una sola, la tarjeta la muestra con su precio; con varias, «desde».
  const prod = (id, cat, nombre, componente, lab, dibujo, pres, extra) => Object.assign({
    id, cat, nombre, componente, lab, desc: "", dibujo, foto: "", antes: 0,
    precio: Math.min.apply(null, pres.map((x) => Number(x[1]) || 0)),
    presentaciones: pres.map((x) => [x[0], String(x[1])]),
    generico: false, receta: "no", destacado: false, masVendido: false, agotado: false,
  }, extra || {});
  // El precio de una presentación (para el valor del inventario en el panel)
  const leer = (v) => { const n = Number(String(v == null ? "" : v).replace(/[^0-9.,]/g, "").replace(",", ".")); return isFinite(n) && n > 0 ? n : null; };
  const presentaciones = (p) => (Array.isArray(p.presentaciones) ? p.presentaciones : []).filter((x) => Array.isArray(x) && String(x[0] || "").trim() && leer(x[1]));

  const P = {
    id: "farmacia",
    sellos: false, // sin tarjeta de sellos: en salud no se guarda quién compra ni cuántas veces
    nombre: "Farmacia",
    rubro: "Farmacia",
    descripcion: "Tu farmacia en el teléfono, por departamentos: medicinas, cuidado personal, cabello, maquillaje, bebés, snacks, mascotas y más, cada uno con su página. Con la cruz verde encendida, los más vendidos, carteles de promoción con descuento automático, un buscador por nombre, componente o síntoma, genéricos más económicos, pedidos con récipe, servicios, farmacia de turno e inventario con fechas de vencimiento. El cliente arma su pedido y te lo envía por WhatsApp.",
    ideal: "Farmacias, droguerías y boticas",
    puntos: ["Departamentos: medicinas, cabello, maquillaje, snacks, mascotas…", "Los más vendidos y carteles de promoción con descuento automático", "Buscador por nombre, componente o síntoma, con el genérico más económico", "Productos con récipe y controlados, e inventario con fechas de vencimiento"],
    mascotas: ["pastilla", "corazon"], // las que salen primero en el panel
    mascota: "",
    encomienda: true, // ofrece «Envío por encomienda» si el dueño lo prende en Entregas y pagos
    deliveryGratis: true, // muestra «Delivery gratis desde» en Entregas y pagos
    stockVence: true, // el inventario lleva la fecha de vencimiento de cada producto
    tipoNegocio: "Pharmacy", // para Google (schema.org)
    nombreDemo: "Farmacia Santa Rosa",
    vistaPrevia: "/t/farmacia/vista.webp",
    varFuente: "--f-titulos",
    botones: ".agregar, .boton-wa, .promo-ver, .consultar, .ver, .seguir, .enviar", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["lista", "tarjetas"], // «Cómo se ve el menú»: las vistas que tiene además de la suya (cuadrícula)
    dibujos: DIBUJOS,
    iconosServicio: ICONOS_SERVICIO,
    galeria: [],
    textosPanel: {
      pasoCatalogo: "Pon tus productos y precios",
      boton: "Pide tus medicinas por WhatsApp", escanea: "Escanea y pide tus medicinas", compartir: "Pide tus medicinas aquí:", frase: "Busca tus medicinas, arma tu pedido y envíalo por WhatsApp.",
    },
    temas: [
      { id: "cruz", nombre: "Cruz verde", muestra: ["#0B7A53", "#F5B019", "#F4F8F6"], modo: "light" },
      { id: "azul", nombre: "Azul clínico", muestra: ["#1D5FAE", "#F5B019", "#F3F6FB"], modo: "light",
        vars: { "--verde": "#1D5FAE", "--verde-hondo": "#123F78", "--sobre-verde": "#FFFFFF", "--fondo": "#F3F6FB", "--menta": "#E4ECF7", "--linea": "#D5E0EE" } },
      { id: "coral", nombre: "Coral", muestra: ["#C2362C", "#F5B019", "#FBF5F3"], modo: "light",
        vars: { "--verde": "#C2362C", "--verde-hondo": "#86231C", "--sobre-verde": "#FFFFFF", "--fondo": "#FBF5F3", "--menta": "#F7E7E3", "--linea": "#EDDCD7", "--rojo": "#9C2B5E" } },
      { id: "noche", nombre: "Noche", muestra: ["#0E1A15", "#2BD889", "#F5B019"], modo: "dark",
        vars: { "--verde": "#12855B", "--verde-hondo": "#0B5B3E", "--fondo": "#0E1714", "--tarjeta": "#16221D", "--menta": "#1C2B25", "--tinta": "#EAF3EE",
          "--gris": "#A3B4AB", "--linea": "#2A3A33", "--campo": "#111C18" } },
      { id: "menta", nombre: "Menta", muestra: ["#0E6E73",  "#F5B019",  "#F2FAF9"], modo: "light",
        vars: { "--verde": "#0E6E73", "--verde-hondo": "#094B4F", "--sobre-verde": "#FFFFFF", "--fondo": "#F2FAF9", "--menta": "#E0F2F0", "--linea": "#CFE6E3" } },
      { id: "lila", nombre: "Lila", muestra: ["#6A3FA0",  "#F5B019",  "#F8F5FC"], modo: "light",
        vars: { "--verde": "#6A3FA0", "--verde-hondo": "#4C2C75", "--sobre-verde": "#FFFFFF", "--fondo": "#F8F5FC", "--menta": "#EEE7F7", "--linea": "#E2D9EF" } },
      { id: "sol", nombre: "Sol", muestra: ["#1D4E89",  "#FFC21A",  "#FFFBEF"], modo: "light",
        vars: { "--verde": "#1D4E89", "--verde-hondo": "#133561", "--sobre-verde": "#FFFFFF", "--fondo": "#FFFBEF", "--menta": "#FFF2C7", "--linea": "#EFE3BC" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--verde"] = c.principal;
        v["--sobre-verde"] = col.sobre(c.principal);
        v["--verde-hondo"] = col.mezclar(c.principal, "#000000", 0.32);
      }
      if (c.acento) { v["--ambar"] = c.acento; v["--sobre-ambar"] = col.sobre(c.acento); }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--fondo"] = c.fondo;
        v["--tarjeta"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--menta"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.1 : 0.04);
        v["--tinta"] = oscuro ? "#EAF3EE" : "#11221A";
        v["--gris"] = oscuro ? "#A3B4AB" : "#56675F";
        v["--linea"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.16 : 0.09);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.2) : "#ffffff";
      }
      return v;
    },
    agotados: [{ ruta: "catalogo.productos", titulo: "Productos" }],
    // Con varias presentaciones (caja de 10, de 20…), el stock va por presentación
    stock: [{
      ruta: "catalogo.productos", titulo: "Productos",
      variantes: (p) => presentaciones(p).map((x) => x[0]),
      precio: (p, v) => { if (!v) return leer(p.precio); const x = presentaciones(p).find((y) => String(y[0]).replace(/\s+/g, " ").trim().slice(0, 30) === v); return x ? leer(x[1]) : null; },
    }],
    // En «Hoy» del panel: la farmacia de turno
    hoy: [{ titulo: "Farmacia de turno", campos: [
      { tipo: "interruptor", ruta: "hoy.deTurno", etiqueta: "Hoy estamos de turno", ayuda: "Tu página dice «De turno» con la cruz encendida y que atiendes las 24 horas. Apágalo cuando termine el turno." },
    ] }],
    secciones: [
      {
        id: "menu", titulo: "Productos", intro: "Tus departamentos, sus categorías y tus productos. El componente sirve para que tus clientes encuentren el genérico más económico.",
        campos: [
          { tipo: "lista", ruta: "catalogo.departamentos", etiqueta: "Departamentos", item: "departamento", titulo: "nombre", muestra: "color", prefijoId: "dep", maximo: 12,
            ayuda: "Las grandes secciones de tu farmacia: medicinas, cabello, maquillaje, mascotas… Salen como botones arriba de tu página y cada uno abre su propia página con sus categorías. Si los borras todos, tu página muestra las categorías una debajo de otra.",
            nuevo: { nombre: "Departamento nuevo", dibujo: "otro", color: "#1FA06A" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 24, requerido: true, placeholder: "Ej: Mascotas" },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo del botón", opciones: OPCIONES_DIBUJO, lista: true },
              { tipo: "color", clave: "color", etiqueta: "Color del botón" },
            ] },
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", prefijoId: "cat", maximo: 40,
            agrupar: { clave: "depto", desde: "catalogo.departamentos", sinGrupo: "Sin departamento (edítalas y elige uno)" },
            ayuda: "Cada categoría va dentro de un departamento. Ej: «Comida para perros» dentro de «Mascotas».",
            nuevo: { nombre: "Nueva categoría", dibujo: "caja-verde", nota: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true },
              { tipo: "selector", clave: "depto", etiqueta: "Departamento", opciones: { desde: "catalogo.departamentos" } },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo del botón", opciones: OPCIONES_DIBUJO, lista: true },
              { tipo: "texto", clave: "nota", etiqueta: "Nota debajo del título", max: 120, ayuda: "Opcional. Ej: «Se venden con récipe médico»." },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Productos", item: "producto", titulo: "nombre", foto: "foto", precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Producto nuevo", componente: "", lab: "", desc: "", dibujo: "caja-verde", precio: 1, antes: 0, presentaciones: [], foto: "", generico: false, receta: "no", destacado: false, masVendido: false, agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Acetaminofén 500 mg" },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "texto", clave: "componente", etiqueta: "Componente (principio activo)", max: 80, placeholder: "Ej: Acetaminofén",
                ayuda: "Solo para medicinas. Tus clientes lo encuentran por el componente y la página les muestra las otras opciones con el mismo componente, de la más económica a la más cara." },
              { tipo: "texto", clave: "lab", etiqueta: "Laboratorio o marca", max: 40, placeholder: "Ej: Laboratorios Ávila" },
              { tipo: "interruptor", clave: "generico", etiqueta: "Es genérico", ayuda: "Sale con el sello «Genérico»." },
              { tipo: "selector", clave: "receta", etiqueta: "¿Cómo se vende?", opciones: VENTA,
                ayuda: "Con récipe: tu cliente lo pide y envía la foto del récipe; al recibir muestra el original. Controlado: sale en tu página, pero solo se despacha en la farmacia con el récipe original." },
              { tipo: "pares", clave: "presentaciones", dinero: true, etiqueta: "Presentaciones y precios", max: 6, boton: "Agregar presentación", placeholderA: "Ej: Caja x 20 tabletas", placeholderB: "Precio en $, ej: 2.50",
                ayuda: "Con una sola, sale debajo del nombre. Con varias (caja de 10, de 20, o los tonos de un tinte), el cliente elige. Si no pones ninguna, se usa el precio de abajo." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio (si no tiene presentaciones)" },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las ofertas: sale tachado y con el % de descuento. Solo en productos de venta libre con un precio. Déjalo en 0 si no está en oferta." },
              { tipo: "area", clave: "desc", etiqueta: "Para qué se usa", max: 200, placeholder: "Ej: Para el dolor de cabeza y la fiebre",
                ayuda: "Escríbelo como lo diría tu cliente: así lo encuentra si busca «dolor de cabeza» o «alergia»." },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo", opciones: OPCIONES_DIBUJO, lista: true, ayuda: "Sale si no le pones foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto (opcional)", max: 800, galeria: false, ayuda: "Mejor cuadrada y con fondo claro." },
              { tipo: "interruptor", clave: "masVendido", etiqueta: "Sale en «Los más vendidos»", ayuda: "La fila del inicio de tu página, en el orden de esta lista. Los productos con récipe y los controlados no salen ahí: no se pueden anunciar." },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Sale en «Ofertas de la semana»", ayuda: "Otra fila del inicio. Los productos con récipe y los controlados tampoco salen ahí." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado hoy" },
            ] },
        ],
      },
      {
        id: "carteles", titulo: "Carteles de promoción", intro: "Anuncia tus promociones: «20% en snacks», «15% en comida para perros»… Salen abajo en el inicio de tu página y al final del departamento que promocionan, con un botón para ver esos productos.",
        campos: [
          { tipo: "interruptor", ruta: "carteles.activo", etiqueta: "Mostrar los carteles de promoción" },
          { tipo: "texto", ruta: "carteles.titulo", etiqueta: "Título de la sección", max: 30, placeholder: "Promociones" },
          { tipo: "lista", ruta: "carteles.lista", etiqueta: "Carteles", item: "cartel", titulo: "titulo", sub: "detalle", muestra: "color", prefijoId: "promo", maximo: 12,
            ayuda: "Salen en este orden. Los que tienen fecha se esconden solos al día siguiente.",
            nuevo: { titulo: "Promoción nueva", detalle: "", enlace: "", descuento: 0, hasta: "", color: "#F2B21B", dibujo: "otro", foto: "", activo: true },
            campos: [
              { tipo: "texto", clave: "titulo", etiqueta: "Título", max: 40, requerido: true, placeholder: "Ej: 20% en snacks" },
              { tipo: "area", clave: "detalle", etiqueta: "Detalle", max: 120, placeholder: "Ej: Galletas, chocolates y papas, solo esta semana." },
              { tipo: "selector", clave: "enlace", etiqueta: "¿Qué productos promociona?", opciones: ENLACES,
                ayuda: "El botón «Ver productos» lleva a ese departamento o a esa categoría." },
              { tipo: "numero", clave: "descuento", etiqueta: "Descuento automático", sufijo: "%", min: 0, max: 90,
                ayuda: "Opcional. Con un %, esos productos salen con el precio rebajado y el de antes tachado, y así llegan en el pedido. No se aplica a los productos con récipe ni a los controlados. En 0, el cartel solo anuncia." },
              { tipo: "fecha", clave: "hasta", etiqueta: "Válida hasta (opcional)", ayuda: "Al día siguiente el cartel y su descuento se quitan solos." },
              { tipo: "color", clave: "color", etiqueta: "Color del cartel" },
              { tipo: "selector", clave: "dibujo", etiqueta: "Dibujo", opciones: OPCIONES_DIBUJO, lista: true, ayuda: "Sale si no le pones foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto (opcional)", max: 800, galeria: false, ayuda: "Mejor cuadrada y con fondo claro." },
              { tipo: "interruptor", clave: "activo", etiqueta: "Cartel activo", ayuda: "Apágalo para guardarlo sin mostrarlo." },
            ] },
        ],
      },
      {
        id: "farmacia", titulo: "Farmacia", intro: "Los pedidos con récipe, el farmacéutico responsable y tus servicios.",
        campos: [
          { tipo: "interruptor", ruta: "farmacia.recetas", etiqueta: "Recibir pedidos de productos con récipe",
            ayuda: "Encendido: tu cliente los agrega a su pedido, envía la foto del récipe por WhatsApp y muestra el original al recibir. Apagado: esos productos dicen «Consultar» y te escriben primero. Los controlados nunca se piden por la página." },
          { tipo: "nota", texto: "En España la ley no permite vender a distancia medicamentos que necesitan receta: en tu página esos productos dicen «Consultar», no se pueden pedir y no sale el botón «Cotiza tu receta».", si: { ruta: "negocio.pais", igual: "ES" } },
          { tipo: "nota", texto: "En Estados Unidos la receta la envía el médico a la farmacia: en tu página los productos con receta dicen «Consultar», no se pueden pedir y no sale el botón «Cotiza tu receta».", si: { ruta: "negocio.pais", igual: "US" } },
          { tipo: "interruptor", ruta: "farmacia.cotizar", etiqueta: "Botón «Cotiza tu récipe»",
            ayuda: "Arriba de tu página: tu cliente te manda la foto de su récipe por WhatsApp y le dices qué tienes y cuánto cuesta." },
          { tipo: "texto", ruta: "farmacia.farmaceutico", etiqueta: "Farmacéutico responsable", max: 60, placeholder: "Ej: Lcda. María Pérez", ayuda: "Opcional. Sale en tu página con su número de registro." },
          { tipo: "texto", ruta: "farmacia.registro", etiqueta: "Número de colegiado o registro", max: 40, placeholder: "Ej: C.F. 12.345" },
          { tipo: "texto", ruta: "farmacia.permiso", etiqueta: "Permiso sanitario de la farmacia", max: 80, placeholder: "Ej: Permiso sanitario N° 0000", ayuda: "Opcional. Sale al pie de tu página." },
          { tipo: "interruptor", ruta: "servicios.activo", etiqueta: "Mostrar los servicios", ayuda: "Una sección con lo que haces en la farmacia: toma de tensión, glucometría, inyectables… Tus clientes te escriben para apartar." },
          { tipo: "lista", ruta: "servicios.lista", etiqueta: "Servicios", item: "servicio", titulo: "nombre", precio: "precio", prefijoId: "srv", maximo: 12,
            nuevo: { nombre: "Servicio nuevo", precio: 1, desc: "", icono: "consulta" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 50, requerido: true, placeholder: "Ej: Toma de tensión arterial" },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio", ayuda: "En 0 dice «Gratis»." },
              { tipo: "texto", clave: "desc", etiqueta: "Detalle", max: 90, placeholder: "Ej: En 5 minutos, sin cita" },
              { tipo: "selector", clave: "icono", etiqueta: "Ícono", opciones: ICONOS_SERVICIO, lista: true },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "recipe", nombre: "¿Tienes un récipe?" },
      { id: "deptos", nombre: "Departamentos", fija: true },
      { id: "top", nombre: "Los más vendidos" },
      { id: "ofertas", nombre: "Ofertas de la semana" },
      { id: "promos", nombre: "Promociones" },
      { id: "servicios", nombre: "Servicios en la farmacia" },
      { id: "pregunta", nombre: "¿No encuentras tu medicina?" },
    ],
    apariencia: [
      { tipo: "interruptor", ruta: "portada.cruz", etiqueta: "Cruz de luces en la portada", ayuda: "La cruz verde de la farmacia: encendida cuando estás abierto, apagada cuando cierras y parpadeando si estás de turno." },
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en la portada", max: 40, placeholder: "Ej: Delivery en toda la ciudad", ayuda: "Una frase corta debajo del nombre. Déjala vacía para quitarla." },
      { tipo: "texto", ruta: "menu.tituloMasVendidos", etiqueta: "Título de los más vendidos", max: 30, placeholder: "Los más vendidos" },
      { tipo: "texto", ruta: "menu.tituloOfertas", etiqueta: "Título de las ofertas", max: 30, placeholder: "Ofertas de la semana" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Tu salud, cerca de casa",
      descripcion: "Medicinas, cuidado personal, belleza, bebés, snacks y mascotas. Arma tu pedido y envíalo por WhatsApp.",
      direccion: "Av. Principal, local 4, frente a la plaza",
      horario: { 0: ["08:00", "20:00"], 1: ["07:00", "22:00"], 2: ["07:00", "22:00"], 3: ["07:00", "22:00"], 4: ["07:00", "22:00"], 5: ["07:00", "22:00"], 6: ["08:00", "22:00"] },
    },
    hoy: { deTurno: false },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 2, gratisDesde: 0, notaDelivery: "El delivery tiene un costo según la zona." },
    animaciones: { productos: "subir", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { cruz: true, nota: "Delivery en toda la ciudad" },
    menu: { tituloMasVendidos: "Los más vendidos", tituloOfertas: "Ofertas de la semana" },
    farmacia: { recetas: true, cotizar: true, farmaceutico: "", registro: "", permiso: "" },
    servicios: {
      activo: true,
      lista: [
        { id: "srv-tension", nombre: "Toma de tensión arterial", precio: 1, desc: "En 5 minutos, sin cita.", icono: "tension" },
        { id: "srv-glucosa", nombre: "Glucometría", precio: 2, desc: "El azúcar en la sangre, con una gota.", icono: "glucosa" },
        { id: "srv-inyeccion", nombre: "Colocación de inyectables", precio: 1.5, desc: "Trae tu récipe y tu medicamento.", icono: "inyeccion" },
        { id: "srv-nebulizacion", nombre: "Nebulización", precio: 3, desc: "Con tu medicamento o el nuestro.", icono: "nebulizacion" },
      ],
    },
    carteles: {
      activo: true,
      titulo: "Promociones",
      lista: [
        { id: "promo-snacks", titulo: "20% en snacks", detalle: "Galletas, chocolates y papas para el antojo, solo por esta semana.", enlace: "c:snacks", descuento: 20, hasta: "", color: "#F2B21B", dibujo: "papas", foto: "", activo: true },
        { id: "promo-perros", titulo: "15% en comida para perros", detalle: "En el alimento y los premios para perros. Tu mascota también se cuida aquí.", enlace: "c:perros", descuento: 15, hasta: "", color: "#1F5FAE", dibujo: "perrarina", foto: "", activo: true },
        { id: "promo-cabello", titulo: "Semana del cabello", detalle: "Por tu compra de champú o tinte, te regalamos una muestra de crema para peinar.", enlace: "d:cabello", descuento: 0, hasta: "", color: "#7B61D9", dibujo: "champu", foto: "", activo: true },
      ],
    },
    catalogo: {
      departamentos: [
        { id: "medicinas", nombre: "Medicinas", dibujo: "caja-roja", color: "#1FA06A" },
        { id: "personal", nombre: "Cuidado personal", dibujo: "protector", color: "#F08A4B" },
        { id: "cabello", nombre: "Cabello", dibujo: "champu", color: "#7B61D9" },
        { id: "maquillaje", nombre: "Maquillaje", dibujo: "labial", color: "#E0457B" },
        { id: "bebes", nombre: "Bebés y mamás", dibujo: "tetero", color: "#3D9BE0" },
        { id: "snacks", nombre: "Snacks y bebidas", dibujo: "papas", color: "#F2B21B" },
        { id: "mascotas", nombre: "Mascotas", dibujo: "perrarina", color: "#B9773D" },
        { id: "salud", nombre: "Salud en casa", dibujo: "tensiometro", color: "#D6453D" },
      ],
      categorias: [
        { id: "dolor", depto: "medicinas", nombre: "Dolor y fiebre", dibujo: "caja-roja", nota: "" },
        { id: "gripe", depto: "medicinas", nombre: "Gripe y alergia", dibujo: "jarabe", nota: "" },
        { id: "estomago", depto: "medicinas", nombre: "Estómago", dibujo: "sobre", nota: "" },
        { id: "cronicos", depto: "medicinas", nombre: "Tensión y diabetes", dibujo: "caja-azul", nota: "Se venden con récipe médico." },
        { id: "antibioticos", depto: "medicinas", nombre: "Antibióticos", dibujo: "capsulas", nota: "Solo con récipe médico." },
        { id: "vitaminas", depto: "medicinas", nombre: "Vitaminas", dibujo: "efervescente", nota: "" },
        { id: "piel", depto: "personal", nombre: "Cuidado de la piel", dibujo: "protector", nota: "" },
        { id: "higiene", depto: "personal", nombre: "Higiene personal", dibujo: "desodorante", nota: "" },
        { id: "champu", depto: "cabello", nombre: "Champú y acondicionador", dibujo: "champu", nota: "" },
        { id: "peinado", depto: "cabello", nombre: "Tintes y peinado", dibujo: "tinte", nota: "" },
        { id: "rostro", depto: "maquillaje", nombre: "Rostro", dibujo: "base", nota: "" },
        { id: "ojos-labios", depto: "maquillaje", nombre: "Ojos, labios y uñas", dibujo: "labial", nota: "" },
        { id: "panales", depto: "bebes", nombre: "Pañales y cuidado", dibujo: "panales", nota: "" },
        { id: "alimentacion", depto: "bebes", nombre: "Teteros y fórmulas", dibujo: "tetero", nota: "" },
        { id: "snacks", depto: "snacks", nombre: "Snacks", dibujo: "papas", nota: "" },
        { id: "bebidas", depto: "snacks", nombre: "Bebidas", dibujo: "agua", nota: "" },
        { id: "perros", depto: "mascotas", nombre: "Comida para perros", dibujo: "perrarina", nota: "" },
        { id: "gatos", depto: "mascotas", nombre: "Comida para gatos", dibujo: "gatarina", nota: "" },
        { id: "cuidado-mascotas", depto: "mascotas", nombre: "Cuidado de tu mascota", dibujo: "pipeta", nota: "" },
        { id: "auxilios", depto: "salud", nombre: "Primeros auxilios", dibujo: "curitas", nota: "" },
        { id: "equipos", depto: "salud", nombre: "Equipos médicos", dibujo: "tensiometro", nota: "" },
      ],
      productos: [
        prod("d1", "dolor", "Acetaminofén 500 mg", "Acetaminofén", "Genéricos Andinos", "caja-roja", [["Caja x 10 tabletas", 1.1], ["Caja x 20 tabletas", 2]], { generico: true, masVendido: true, desc: "Para el dolor de cabeza, el dolor muscular y la fiebre." }),
        prod("d2", "dolor", "Acetaminofén 500 mg", "Acetaminofén", "Laboratorios Ávila", "caja-naranja", [["Caja x 20 tabletas", 3.4]], { destacado: true, antes: 3.9, desc: "Para el dolor de cabeza, el dolor muscular y la fiebre." }),
        prod("d3", "dolor", "Ibuprofeno 400 mg", "Ibuprofeno", "Genéricos Andinos", "blister", [["Caja x 10 tabletas", 1.6]], { generico: true, desc: "Para el dolor, la inflamación y la fiebre. Tómalo con comida." }),
        prod("d4", "dolor", "Acetaminofén jarabe infantil", "Acetaminofén", "Laboratorios Ávila", "jarabe", [["Frasco 120 ml", 3.2]], { desc: "Para la fiebre y el dolor en niños. La dosis va según el peso: pregúntanos." }),

        prod("g1", "gripe", "Loratadina 10 mg", "Loratadina", "Genéricos Andinos", "caja-verde", [["Caja x 10 tabletas", 1.5]], { generico: true, destacado: true, masVendido: true, desc: "Para la alergia: estornudos, picazón y ojos llorosos." }),
        prod("g2", "gripe", "Antigripal de día", "Acetaminofén + Fenilefrina", "Laboratorios Ávila", "caja-morada", [["Caja x 12 tabletas", 3.8]], { desc: "Para los síntomas de la gripe: fiebre, malestar y congestión." }),
        prod("g3", "gripe", "Jarabe para la tos seca", "Dextrometorfano", "Farma Caribe", "jarabe", [["Frasco 120 ml", 4.5]], { desc: "Calma la tos seca que no deja dormir." }),
        prod("g4", "gripe", "Solución nasal 0,9 %", "Cloruro de sodio", "Farma Caribe", "spray", [["Spray 30 ml", 2.9]], { desc: "Limpia y destapa la nariz. Sirve para niños y adultos." }),

        prod("e1", "estomago", "Omeprazol 20 mg", "Omeprazol", "Genéricos Andinos", "capsulas", [["Caja x 14 cápsulas", 2.4]], { generico: true, desc: "Para la acidez y la gastritis." }),
        prod("e2", "estomago", "Suero oral", "Sales de rehidratación oral", "Farma Caribe", "sobre", [["Sobre para 1 litro", 0.8], ["Caja x 4 sobres", 3]], { masVendido: true, desc: "Para no deshidratarse con diarrea o vómito." }),
        prod("e3", "estomago", "Simeticona gotas", "Simeticona", "Laboratorios Ávila", "gotero", [["Frasco 15 ml", 3.5]], { desc: "Para los gases y los cólicos del bebé." }),

        prod("c1", "cronicos", "Losartán potásico 50 mg", "Losartán", "Genéricos Andinos", "caja-azul", [["Caja x 30 tabletas", 4.2]], { generico: true, receta: "si", desc: "Para la tensión alta. Úsalo solo con indicación médica." }),
        prod("c2", "cronicos", "Metformina 850 mg", "Metformina", "Genéricos Andinos", "blister", [["Caja x 30 tabletas", 3.6]], { generico: true, receta: "si", desc: "Para la diabetes tipo 2. Úsalo solo con indicación médica." }),
        prod("c3", "cronicos", "Amlodipina 5 mg", "Amlodipina", "Laboratorios Ávila", "caja-verde", [["Caja x 30 tabletas", 3.2]], { receta: "si", desc: "Para la tensión alta. Úsalo solo con indicación médica." }),

        prod("a1", "antibioticos", "Amoxicilina 500 mg", "Amoxicilina", "Genéricos Andinos", "capsulas", [["Caja x 21 cápsulas", 4.8]], { generico: true, receta: "si", desc: "Antibiótico. Tómalo completo, como te lo indicó tu médico." }),
        prod("a2", "antibioticos", "Azitromicina 500 mg", "Azitromicina", "Laboratorios Ávila", "caja-roja", [["Caja x 3 tabletas", 5.5]], { receta: "si", desc: "Antibiótico. Tómalo completo, como te lo indicó tu médico." }),

        prod("v1", "vitaminas", "Vitamina C 1 g efervescente", "Ácido ascórbico", "Farma Caribe", "efervescente", [["Tubo x 10 tabletas", 3.9]], { destacado: true, antes: 4.6, desc: "Para las defensas. Se disuelve en un vaso de agua." }),
        prod("v2", "vitaminas", "Complejo B", "Vitaminas B1, B6 y B12", "Genéricos Andinos", "frasco", [["Frasco x 30 tabletas", 4.5]], { generico: true, desc: "Para el cansancio y el sistema nervioso." }),
        prod("v3", "vitaminas", "Multivitamínico adultos", "Vitaminas y minerales", "Laboratorios Ávila", "frasco", [["Frasco x 30 tabletas", 8.9], ["Frasco x 60 tabletas", 15.9]], { desc: "Una al día, con el desayuno." }),

        prod("p1", "piel", "Protector solar FPS 50", "", "Sol y Piel", "protector", [["Frasco 120 ml", 11.9]], { destacado: true, desc: "Resistente al agua. Para cara y cuerpo." }),
        prod("p2", "piel", "Crema hidratante corporal", "", "Sol y Piel", "locion", [["Frasco 400 ml", 6.5]], { desc: "Para la piel seca. Se absorbe rápido y no deja grasa." }),
        prod("p3", "higiene", "Cepillo dental suave", "", "Sonrisa", "cepillo", [["Unidad", 1.8], ["Pack de 3", 4.5]]),
        prod("p4", "higiene", "Crema dental con flúor", "", "Sonrisa", "crema-dental", [["Tubo 100 ml", 2.2]], { desc: "Protege contra las caries y refresca el aliento." }),
        prod("p5", "higiene", "Desodorante en barra", "", "Fresca", "desodorante", [["Barra 50 g", 3.4]], { masVendido: true, desc: "Protección de 48 horas, sin manchas en la ropa." }),
        prod("p6", "higiene", "Toallas sanitarias con alas", "", "Íntima", "toallas", [["Paquete x 10", 2.1]]),

        prod("h1", "champu", "Champú anticaspa", "", "Brillo Natural", "champu", [["Frasco 400 ml", 5.9]], { masVendido: true, desc: "Quita la caspa desde la primera lavada y calma la picazón." }),
        prod("h2", "champu", "Acondicionador reparador", "", "Brillo Natural", "acondicionador", [["Frasco 400 ml", 5.9]], { desc: "Para el cabello seco o maltratado. Desenreda y da brillo." }),
        prod("h3", "champu", "Champú para niños", "", "Pompitas", "champu-ninos", [["Frasco 250 ml", 4.2]], { desc: "No irrita los ojos. Con aroma suave." }),
        prod("h4", "peinado", "Tinte en crema", "", "Color Vivo", "tinte", [["Tono 1 · Negro", 6.9], ["Tono 3 · Castaño oscuro", 6.9], ["Tono 8 · Rubio claro", 7.5]], { desc: "Cubre las canas y dura hasta 8 semanas. Trae guantes y tratamiento." }),
        prod("h5", "peinado", "Gel fijador", "", "Brillo Natural", "gel", [["Pote 250 g", 2.8]], { desc: "Fijación fuerte que no deja el cabello blanco." }),
        prod("h6", "peinado", "Crema para peinar rizos", "", "Brillo Natural", "crema-peinar", [["Pote 300 g", 4.9]], { desc: "Define los rizos y controla el frizz." }),

        prod("m1", "rostro", "Base líquida", "", "Bella Tú", "base", [["Tono claro", 9.5], ["Tono medio", 9.5], ["Tono canela", 9.5]], { desc: "Cobertura media con acabado natural. Dura todo el día." }),
        prod("m2", "rostro", "Polvo compacto", "", "Bella Tú", "polvo", [["Estuche 10 g", 6.8]], { desc: "Quita el brillo y fija el maquillaje. Trae espejo y esponja." }),
        prod("m3", "rostro", "Agua micelar desmaquillante", "", "Bella Tú", "micelar", [["Frasco 200 ml", 5.5]], { desc: "Limpia el maquillaje sin frotar, hasta el de los ojos." }),
        prod("m4", "ojos-labios", "Máscara de pestañas", "", "Bella Tú", "pestanina", [["Negra 9 ml", 7.2]], { masVendido: true, desc: "Alarga y da volumen sin grumos." }),
        prod("m5", "ojos-labios", "Labial cremoso", "", "Bella Tú", "labial", [["Rojo clásico", 4.9], ["Rosa nude", 4.9], ["Vino", 4.9]], { desc: "Color intenso con vitamina E, no reseca los labios." }),
        prod("m6", "ojos-labios", "Esmalte de uñas", "", "Bella Tú", "esmalte", [["Frasco 12 ml", 2.5]], { desc: "Secado rápido y brillo de gel." }),

        prod("b1", "panales", "Pañales talla M", "", "Suavecito", "panales", [["Paquete x 30", 9.8]], { destacado: true, masVendido: true, desc: "De 6 a 10 kg. Con indicador de humedad." }),
        prod("b2", "panales", "Toallitas húmedas", "", "Suavecito", "panales", [["Paquete x 80", 3.2]], { desc: "Sin alcohol y sin perfume." }),
        prod("b3", "panales", "Crema antipañalitis", "Óxido de zinc", "Farma Caribe", "crema", [["Tubo 60 g", 3.6]], { desc: "Protege la piel del bebé en cada cambio." }),
        prod("b4", "alimentacion", "Tetero anticólicos", "", "Suavecito", "tetero", [["9 oz", 4.5]]),
        prod("b5", "alimentacion", "Fórmula infantil etapa 1", "", "Nutribebé", "formula", [["Lata 400 g", 12.5]], { desc: "De 0 a 6 meses." }),

        prod("s1", "snacks", "Galletas con chispas de chocolate", "", "Dulce Hogar", "galletas", [["Paquete 150 g", 1.9]], { masVendido: true, desc: "Crujientes, con chispas de chocolate de verdad." }),
        prod("s2", "snacks", "Chocolate con leche", "", "Dulce Hogar", "chocolate", [["Barra 100 g", 2.4]]),
        prod("s3", "snacks", "Papas fritas clásicas", "", "Crujis", "papas", [["Bolsa 45 g", 1.2], ["Bolsa 150 g", 2.9]]),
        prod("s4", "snacks", "Barra de cereal", "", "Crujis", "barra-cereal", [["Caja x 6", 3.5]], { desc: "Con avena y miel. Para la merienda." }),
        prod("s5", "bebidas", "Agua mineral", "", "Manantial", "agua", [["Botella 600 ml", 0.7], ["Botella 1,5 L", 1.3]]),
        prod("s6", "bebidas", "Bebida hidratante", "", "Manantial", "hidratante", [["Botella 500 ml", 1.6]], { desc: "Repone los líquidos y las sales. Buena para después del ejercicio o con fiebre." }),

        prod("k1", "perros", "Alimento para perros adultos", "", "Huellitas", "perrarina", [["Saco 4 kg", 14.5], ["Saco 15 kg", 42]], { masVendido: true, desc: "Con carne y vegetales. Para perros de todas las razas." }),
        prod("k2", "perros", "Alimento para cachorros", "", "Huellitas", "perrarina", [["Saco 2 kg", 9.2]], { desc: "Con calcio y DHA para que crezca fuerte." }),
        prod("k3", "perros", "Premios para perros", "", "Huellitas", "hueso", [["Bolsa 200 g", 3.8]], { desc: "Galletas en forma de hueso para premiarlo." }),
        prod("k4", "gatos", "Alimento para gatos", "", "Huellitas", "gatarina", [["Bolsa 1,5 kg", 8.9]], { desc: "Con pollo y pescado. Para gatos adultos." }),
        prod("k5", "gatos", "Comida húmeda para gatos", "", "Huellitas", "lata-mascota", [["Lata 156 g", 1.6]]),
        prod("k6", "cuidado-mascotas", "Antipulgas para perros", "Fipronil", "Huellitas", "pipeta", [["Pipeta perro mediano", 7.5], ["Pipeta perro grande", 8.9]], { desc: "Elimina pulgas y garrapatas por un mes. Lee las indicaciones según el peso." }),
        prod("k7", "cuidado-mascotas", "Arena para gatos", "", "Huellitas", "arena", [["Bolsa 4 kg", 6.5]], { desc: "Absorbe y controla el olor." }),

        prod("x1", "auxilios", "Alcohol isopropílico 70 %", "Alcohol isopropílico", "Farma Caribe", "alcohol", [["Frasco 250 ml", 1.8], ["Frasco 1 L", 4.9]], { desc: "Para limpiar la piel y desinfectar." }),
        prod("x2", "auxilios", "Gasas estériles", "", "Farma Caribe", "gasas", [["Sobre x 10", 1.5]], { desc: "10 x 10 cm." }),
        prod("x3", "auxilios", "Vendas adhesivas", "", "Farma Caribe", "curitas", [["Caja x 20", 1.6]]),
        prod("x4", "auxilios", "Tapabocas desechables", "", "Farma Caribe", "tapabocas", [["Caja x 10", 2]]),

        prod("q1", "equipos", "Tensiómetro digital de brazo", "", "MediCheck", "tensiometro", [["Unidad", 32]], { desc: "Toma la tensión y el pulso. Con pilas incluidas." }),
        prod("q2", "equipos", "Termómetro digital", "", "MediCheck", "termometro", [["Unidad", 4.9]], { destacado: true, desc: "Mide en un minuto. Avisa con un pitido." }),
        prod("q3", "equipos", "Glucómetro con 10 tiras", "", "MediCheck", "glucometro", [["Kit", 24]], { desc: "Mide el azúcar en la sangre en 5 segundos." }),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).farmacia = P;
})();
