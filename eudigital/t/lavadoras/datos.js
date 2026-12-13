/* Plantilla Lavadoras: alquiler de lavadoras a domicilio (basada en la página de CopoExpress).
   Banner azul con burbujas, perilla para elegir las horas, precios como recibo, calculadora con
   tarifa de noche por zona, marcas de lavadora, reserva por WhatsApp, cómo funciona, condiciones,
   formas de pago y otros productos a la venta. Aquí están los datos de fábrica, los temas y lo que
   el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const HORAS = Array.from({ length: 24 }, (_, h) => ({ id: h, nombre: h === 0 ? "12 am (medianoche)" : h < 12 ? h + " am" : h === 12 ? "12 pm (mediodía)" : h - 12 + " pm" }));
  const TIPOS_PRODUCTO = [
    { id: "jabon", nombre: "Jabón en polvo" }, { id: "liquido", nombre: "Detergente líquido" }, { id: "suavizante", nombre: "Suavizante" },
    { id: "cloro", nombre: "Cloro" }, { id: "desinfectante", nombre: "Desinfectante en spray" }, { id: "ganchos", nombre: "Ganchos de ropa" },
    { id: "bolsa", nombre: "Bolsa o cesta" }, { id: "otro", nombre: "Otro" },
  ];
  const prod = (id, nombre, icono, precio, desc) => ({ id, nombre, icono, precio, desc, foto: "", agotado: false });
  const MODOS_NOCHE = [{ id: "igual", nombre: "Mismo precio que de día" }, { id: "tarifa", nombre: "Otro precio por hora" }, { id: "acordar", nombre: "A convenir por WhatsApp" }];

  const P = {
    id: "lavadoras",
    nombre: "Lavadoras",
    rubro: "Alquiler de lavadoras",
    descripcion: "Para alquiler de lavadoras a domicilio: el cliente gira la perilla para elegir las horas, ve el precio al instante (con tarifa de noche por zona), elige la marca y te envía la reserva por WhatsApp.",
    ideal: "Alquiler de lavadoras, secadoras y equipos por hora",
    puntos: ["Perilla para elegir las horas y precio al instante", "Tarifa de noche y mínimo de horas por zona", "Marcas de lavadora con «ocupadas ahora»", "Reserva por WhatsApp con día, hora y dirección"],
    mascotas: ["lavadora", "estrella"], // las que salen primero en el panel
    mascota: "",
    sinPromos: true,
    sinTipos: true,
    tipoNegocio: "LocalBusiness", // para Google (schema.org)
    textosPanel: {
      pedidos: "Mis reservas", pedidosIntro: "Las reservas de alquiler que te mandan desde tu página.",
      whatsapp: "WhatsApp que recibe las reservas", cerrado: "Hoy no estamos tomando reservas", pasoCatalogo: "Pon tus precios y zonas",
      avisoCerrado: "Puedes dejar tu reserva y te respondemos apenas podamos.",
      boton: "Reserva tu lavadora por WhatsApp", escanea: "Escanea y reserva tu lavadora", compartir: "Reserva tu lavadora aquí:", frase: "Alquila tu lavadora por horas y reserva por WhatsApp.",
    },
    nombreDemo: "Lava Fácil",
    vistaPrevia: "/t/lavadoras/vista.webp",
    varFuente: "--f-titulos",
    botones: ".btn:not(.fab), .agregar", // los botones de texto que cambian con «Forma de los botones»
    galeria: [],
    agotados: [
      { ruta: "marcas", titulo: "Marcas", tituloHoy: "Marcas ocupadas ahora", ayuda: "Enciende las marcas que tienes todas alquiladas. En la página sale «ocupadas ahora» y igual pueden reservar para más tarde." },
      { ruta: "ofertas", titulo: "Productos", tituloHoy: "Productos agotados hoy" },
    ],
    // El stock es de los productos que se venden (jabón, suavizante…); las lavadoras se alquilan
    stock: [{ ruta: "ofertas", titulo: "Productos" }],
    temas: [
      { id: "agua", nombre: "Agua", muestra: ["#F5FAFF", "#1671C1", "#FFD23F"], modo: "light" },
      { id: "menta", nombre: "Menta", muestra: ["#F3FBF8", "#0C7A68", "#FFC857"], modo: "light",
        vars: { "--rio": "#0B4F4A", "--agua": "#0C7A68", "--cielo": "#5FD3C0", "--espuma": "#E3F7F2", "--sol": "#FFC857", "--tinta": "#0B2A27", "--bg": "#F3FBF8", "--mu": "#4A6B66", "--line": "#CFE9E2", "--banner1": "#0B4F4A", "--banner2": "#0E7D6E" } },
      { id: "lila", nombre: "Lila", muestra: ["#F8F6FF", "#6B5BD6", "#FFB84D"], modo: "light",
        vars: { "--rio": "#2E2470", "--agua": "#6B5BD6", "--cielo": "#A99BF5", "--espuma": "#EEEBFF", "--wa-txt": "#167941", "--sol": "#FFB84D", "--tinta": "#1E1A3A", "--bg": "#F8F6FF", "--mu": "#5E5880", "--line": "#E0DBF7", "--banner1": "#2E2470", "--banner2": "#5245B8" } },
      { id: "noche", nombre: "Noche", muestra: ["#0B131C", "#4EA4F3", "#FFD23F"], modo: "dark",
        vars: { "--rio": "#9CCBFF", "--agua": "#4EA4F3", "--espuma": "#17293B", "--wa-txt": "#1EA65A", "--tinta": "#E5EEF7", "--bg": "#0B131C", "--card": "#131F2B", "--blanco": "#131F2B", "--mu": "#93A5B8", "--line": "#233446", "--banner1": "#06101A", "--banner2": "#0D2A4A", "--campo": "#0F1A25" } },
      { id: "espuma", nombre: "Espuma", muestra: ["#FFFFFF",  "#1569B0",  "#BFE3FF"], modo: "light",
        vars: { "--rio": "#0D3F6E", "--agua": "#1569B0", "--cielo": "#8CCBFF", "--espuma": "#EAF5FF", "--sol": "#FFD23F", "--tinta": "#0D2238", "--bg": "#FFFFFF", "--mu": "#4D6278", "--line": "#D7E8F7", "--banner1": "#0D3F6E", "--banner2": "#1569B0" } },
      { id: "limon", nombre: "Limón", muestra: ["#F7FBEF",  "#4D7A12",  "#C6E66B"], modo: "light",
        vars: { "--rio": "#2F4A0B", "--agua": "#4D7A12", "--cielo": "#A9D45A", "--espuma": "#EEF6DD", "--wa-txt": "#167941", "--sol": "#FFD23F", "--tinta": "#1E2A10", "--bg": "#F7FBEF", "--mu": "#56653F", "--line": "#DDEBC4", "--banner1": "#2F4A0B", "--banner2": "#4D7A12" } },
      { id: "mezclilla", nombre: "Mezclilla", muestra: ["#0E1726",  "#E0A82E",  "#3E5F8A"], modo: "dark",
        vars: { "--rio": "#F0C76A", "--agua": "#E0A82E", "--espuma": "#1A2A40", "--wa-txt": "#1EA65A", "--tinta": "#E8EEF7", "--bg": "#0E1726", "--card": "#16233A", "--blanco": "#16233A", "--mu": "#9AAAC0", "--line": "#26385A", "--banner1": "#0A111D", "--banner2": "#2A4468", "--campo": "#121E32" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--agua"] = c.principal;
        v["--rio"] = col.mezclar(c.principal, "#000000", 0.45);
        v["--banner1"] = col.mezclar(c.principal, "#000000", 0.5);
        v["--banner2"] = col.mezclar(c.principal, "#000000", 0.15);
        v["--espuma"] = col.mezclar(c.principal, "#ffffff", 0.9);
        v["--cielo"] = col.mezclar(c.principal, "#ffffff", 0.45);
      }
      if (c.acento) v["--sol"] = c.acento;
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--bg"] = c.fondo;
        v["--card"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--blanco"] = v["--card"];
        v["--tinta"] = oscuro ? "#E5EEF7" : "#0D2342";
        v["--mu"] = oscuro ? "#93A5B8" : "#4B6283";
        v["--line"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.16 : 0.09);
        v["--campo"] = oscuro ? col.mezclar(c.fondo, "#000000", 0.25) : "#FBFDFF";
      }
      return v;
    },
    secciones: [
      {
        id: "tarifas", titulo: "Precios y zonas", intro: "Cuánto cobras por hora, el mínimo, el precio de noche y a dónde llevas las lavadoras.",
        campos: [
          { tipo: "dinero", ruta: "tarifas.hora", etiqueta: "Precio por hora", ayuda: "El precio de día, en cualquier zona." },
          { tipo: "numero", ruta: "tarifas.minimo", etiqueta: "Mínimo de horas", min: 1, max: 24, sufijo: "horas", ayuda: "Si alquilan menos, se cobra el mínimo." },
          { tipo: "numero", ruta: "tarifas.maximo", etiqueta: "Máximo de horas por reserva", min: 4, max: 168, sufijo: "horas" },
          { tipo: "selector", ruta: "tarifas.nocheDesde", etiqueta: "La noche empieza a las", opciones: HORAS, ayuda: "Las horas entre estas dos se cobran como horas de noche (según cada zona)." },
          { tipo: "selector", ruta: "tarifas.nocheHasta", etiqueta: "Y termina a las", opciones: HORAS },
          { tipo: "lista", ruta: "zonas", etiqueta: "Zonas", item: "zona", titulo: "nombre", prefijoId: "z", minimo: 1, maximo: 12,
            ayuda: "A dónde llevas las lavadoras. Cada zona puede tener su precio de noche.",
            tituloDe: (z) => z.nombre || "Zona",
            nuevo: { nombre: "Nueva zona", noche: "igual", precioNoche: 1.5, nota: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, placeholder: "Ej: Centro" },
              { tipo: "selector", clave: "noche", etiqueta: "De noche", opciones: MODOS_NOCHE, lista: true },
              { tipo: "dinero", clave: "precioNoche", etiqueta: "Precio por hora de noche", si: { ruta: "noche", igual: "tarifa" } },
              { tipo: "texto", clave: "nota", etiqueta: "Nota (opcional)", max: 80, placeholder: "Ej: Llevamos y buscamos sin costo" },
            ] },
          { tipo: "pares", ruta: "tarifas.extras", dinero: true, etiqueta: "Otros precios (opcional)", max: 6, boton: "Agregar precio", placeholderA: "Ej: Llevarla fuera de la ciudad", placeholderB: "Ej: 2 o «A convenir»",
            ayuda: "Salen en la lista de precios. Escribe el monto en dólares o un texto." },
        ],
      },
      {
        id: "lavadoras", titulo: "Lavadoras y productos", intro: "Las marcas que ofreces y lo que vendes además del alquiler.",
        campos: [
          { tipo: "lista", ruta: "marcas", etiqueta: "Marcas de lavadora", item: "marca", titulo: "nombre", prefijoId: "m", maximo: 12, muestra: "color",
            ayuda: "El cliente elige la marca que prefiere (o «la que esté libre»). Si las tienes todas alquiladas, márcalo en Hoy → Marcas ocupadas ahora. Si no pones ninguna, no se pregunta la marca.",
            nuevo: { nombre: "Marca", color: "#1E88E5", detalle: "", agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Marca", max: 30, requerido: true, placeholder: "Ej: Samsung" },
              { tipo: "texto", clave: "detalle", etiqueta: "Detalle (opcional)", max: 40, placeholder: "Ej: 12 kg, doble tina" },
              { tipo: "color", clave: "color", etiqueta: "Color del dibujo" },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Ocupadas ahora" },
            ] },
          { tipo: "lista", ruta: "ofertas", etiqueta: "Productos a la venta", item: "producto", titulo: "nombre", precio: "precio", foto: "foto", prefijoId: "o", maximo: 24,
            ayuda: "Jabón, suavizante, cloro, desinfectante, ganchos… El cliente los agrega a su reserva con la cantidad que quiera, se suman al total y se los llevas con la lavadora. Si no pones ninguno, la sección no sale.",
            nuevo: { nombre: "Producto", icono: "otro", desc: "", precio: 2, foto: "", agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Jabón en polvo 1 kg" },
              { tipo: "selector", clave: "icono", etiqueta: "Dibujo", opciones: TIPOS_PRODUCTO, lista: true, ayuda: "Sale si no le pones foto." },
              { tipo: "foto", clave: "foto", etiqueta: "Foto (opcional)", max: 800, cubre: true },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 160, placeholder: "Ej: Rinde para 10 lavadas" },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado" },
            ] },
          { tipo: "interruptor", ruta: "ventas.soloProductos", etiqueta: "Se pueden pedir productos sin alquilar",
            ayuda: "En la reserva sale «Alquilar lavadora» o «Solo productos». Con «Solo productos» piden lo que quieran y se lo llevas a su casa." },
          { tipo: "dinero", ruta: "ventas.envio", etiqueta: "Costo de entrega si solo piden productos", si: { ruta: "ventas.soloProductos" },
            ayuda: "Déjalo en 0 si la entrega no tiene costo. Cuando también alquilan lavadora, los productos van con ella sin costo extra." },
        ],
      },
      {
        id: "info", titulo: "Textos de la página", intro: "El banner, cómo funciona y tus condiciones.",
        campos: [
          { tipo: "texto", ruta: "portada.titulo", etiqueta: "Título grande", max: 60, placeholder: "Lavadora en tu casa por $1 la hora", ayuda: "Déjalo vacío para que se arme solo con tu precio por hora." },
          { tipo: "etiquetas", ruta: "portada.datos", etiqueta: "Datos del banner", max: 4, largo: 50, placeholder: "Ej: Todos los días, las 24 horas",
            ayuda: "Frases cortas con un ícono debajo del título. El mínimo de horas y el precio se agregan solos." },
          { tipo: "pares", ruta: "pasos", etiqueta: "Cómo funciona (3 pasos)", max: 3, boton: "Agregar paso", placeholderA: "Ej: Te la llevamos", placeholderB: "Ej: Llega a tu casa a la hora acordada",
            ayuda: "Título y explicación de cada paso. Cada uno sale con su dibujo." },
          { tipo: "lista", ruta: "condiciones", etiqueta: "Condiciones", item: "condición", titulo: "nombre", prefijoId: "c", maximo: 12,
            nuevo: { nombre: "Nueva condición" },
            campos: [{ tipo: "area", clave: "nombre", etiqueta: "Condición", max: 200, filas: 2 }] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "precios", nombre: "Precios", sel: "main > .blk" },
      { id: "reservar", nombre: "Reserva tu lavadora", fija: true },
      { id: "comoBox", nombre: "Cómo funciona" },
      { id: "condPagos", nombre: "Condiciones" },
      { id: "contacto", nombre: "Horario y contacto" },
    ],
    apariencia: [
      { tipo: "interruptor", ruta: "portada.perilla", etiqueta: "Perilla para elegir las horas en el banner" },
      { tipo: "interruptor", ruta: "portada.burbujas", etiqueta: "Burbujas que suben en el banner" },
      { tipo: "interruptor", ruta: "portada.lavadoras", etiqueta: "Fila de lavadoras dibujadas al pie del banner" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Alquiler de lavadoras",
      descripcion: "Alquila una lavadora automática de doble tina. Te la llevamos, lavas tranquilo y la buscamos cuando termines.",
      horario: { 0: ["00:00", "24:00"], 1: ["00:00", "24:00"], 2: ["00:00", "24:00"], 3: ["00:00", "24:00"], 4: ["00:00", "24:00"], 5: ["00:00", "24:00"], 6: ["00:00", "24:00"] },
    },
    pedidos: { tipos: ["delivery"] },
    pagos: [
      { id: "efectivo", nombre: "Efectivo (dólares)", datos: [], nota: "", delivery: true, local: true, bs: false },
      { id: "pagomovil", nombre: "Pago Móvil", datos: [["Banco", ""], ["Teléfono", ""], ["Cédula", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: true },
    ],
    animaciones: { portada: "ninguna", productos: "subir", boton: "ninguna", mascota: false, personaje: "ninguna" },
    tarifas: { hora: 1, minimo: 3, maximo: 72, nocheDesde: 19, nocheHasta: 7, extras: [] },
    zonas: [
      { id: "z-1", nombre: "Centro", noche: "tarifa", precioNoche: 1.5, nota: "" },
      { id: "z-2", nombre: "Zona norte", noche: "acordar", precioNoche: 1.5, nota: "" },
      { id: "z-3", nombre: "Otra zona", noche: "igual", precioNoche: 1.5, nota: "" },
    ],
    marcas: [
      { id: "m-1", nombre: "Samsung", detalle: "Doble tina", color: "#0A3A78", agotado: false },
      { id: "m-2", nombre: "LG", detalle: "Doble tina", color: "#E8664F", agotado: false },
      { id: "m-3", nombre: "Mabe", detalle: "Doble tina", color: "#1C9D55", agotado: false },
    ],
    ofertas: [
      prod("o-1", "Jabón en polvo 1 kg", "jabon", 3, "Rinde para unas 10 lavadas."),
      prod("o-2", "Detergente líquido 1 L", "liquido", 3.5, "Para ropa blanca y de color."),
      prod("o-3", "Suavizante 1 L", "suavizante", 2.5, "Ropa suave y con buen olor."),
      prod("o-4", "Cloro 1 L", "cloro", 1.5, "Para blanquear y desinfectar."),
      prod("o-5", "Desinfectante en spray", "desinfectante", 2, "Para la tina y superficies."),
      prod("o-6", "Ganchos de ropa (24)", "ganchos", 1.5, "Para tender la ropa."),
    ],
    ventas: { soloProductos: true, envio: 0 },
    portada: { titulo: "", perilla: true, burbujas: true, lavadoras: true, datos: ["Todos los días, las 24 horas", "Llevamos y buscamos la lavadora"] },
    pasos: [
      ["Reservas por WhatsApp", "Eliges zona, marca, día y horas, y envías el pedido."],
      ["Te la llevamos", "Llega a tu casa a la hora acordada, lista para usar."],
      ["Lavas y la buscamos", "Cuando termines, pasamos a retirarla."],
    ],
    condiciones: [
      { id: "c-1", nombre: "Mínimo 3 horas de alquiler." },
      { id: "c-2", nombre: "Las horas se cuentan desde que llega la lavadora." },
      { id: "c-3", nombre: "Si se va la luz, acordamos contigo cuándo llevamos la lavadora de nuevo." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).lavadoras = P;
})();
