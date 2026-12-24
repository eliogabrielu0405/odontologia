/* Plantilla Motos: tienda de repuestos y accesorios para motos. Nació de la página de un cliente (fondo negro,
   rojo y letras de pista) y se convirtió en una tienda completa: el cliente elige su moto y ve solo lo que le
   sirve, mira las fotos, arma el pedido con precio y lo envía por WhatsApp con su moto escrita.
   Aquí están los datos de fábrica, los temas y lo que el dueño edita desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/motos/img/";
  const f = (n) => IMG + n + "-g.webp";

  const pieza = (id, cat, nombre, precio, fotos, extra) => Object.assign({
    id, cat, nombre, codigo: "", precio, antes: 0, fotos: fotos.map(f), desc: "", detalles: [], universal: false, motos: [], destacado: false, agotado: false,
  }, extra || {});

  const opcionesMotos = (c) => ((c && c.catalogo && c.catalogo.motos) || []).filter((m) => m && m.id)
    .map((m) => ({ id: m.id, nombre: String(m.nombre || "").trim() || "Moto sin nombre" }));

  // Los temas oscuros comparten el negro del taller; cambia el color de los botones y los acentos
  const NEGRO = { "--fondo": "#0A0A0A", "--panel": "#151515", "--panel-2": "#1F1F1F", "--texto": "#FFFFFF", "--gris": "#B5B5B5", "--regla": "#2E2E2E" };

  const P = {
    id: "motos",
    nombre: "Motos",
    rubro: "Repuestos y accesorios para motos",
    descripcion: "Tienda de repuestos para motos: tu cliente elige su moto y ve solo lo que le sirve, con fotos y precio. Arma su pedido y te lo envía por WhatsApp con su moto escrita, para que no haya equivocaciones.",
    ideal: "Tiendas de repuestos y accesorios para motos, talleres y motopartes",
    puntos: ["«¿Qué moto tienes?»: ve solo lo que le sirve", "Fotos, código y detalles de cada repuesto", "Pedido por WhatsApp con la moto del cliente", "Servicios del taller y fotos del local"],
    mascotas: ["casco", "llanta"], // las que salen primero en el panel
    mascota: "",
    encomienda: true, // ofrece «Envío por encomienda» si el dueño lo prende en Entregas y pagos
    deliveryGratis: true,
    tipoNegocio: "AutoPartsStore",
    nombreDemo: "Motopartes La Recta",
    vistaPrevia: "/t/motos/vista.webp",
    varFuente: "--f-titulos",
    botones: ".agregar, .btn, .wa, .enviar, .seguir", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["lista", "tarjetas"],
    galeria: ["portada", "frenos", "transmision", "cadena", "motor", "taller", "luces", "faro", "espejo", "guantes", "escape", "caucho", "servicio", "lubricantes", "filtros"]
      .map((n) => ({ src: f(n), nombre: n })),
    textosPanel: {
      pasoCatalogo: "Pon las motos que atiendes, tus repuestos, fotos y precios",
      boton: "Busca el repuesto de tu moto", escanea: "Escanea y busca el repuesto de tu moto", compartir: "Busca aquí el repuesto de tu moto:", frase: "Elige tu moto, mira lo que le sirve y pide por WhatsApp.",
    },
    temas: [
      { id: "pista", nombre: "Negro y rojo", muestra: ["#E10613", "#0A0A0A", "#FFFFFF"], modo: "dark" },
      { id: "ambar", nombre: "Negro y ámbar", muestra: ["#F5A300", "#0A0A0A", "#FFFFFF"], modo: "dark",
        vars: Object.assign({}, NEGRO, { "--principal": "#F5A300", "--principal-hondo": "#D18B00", "--sobre-principal": "#0A0A0A", "--acento-texto": "#FFB72E" }) },
      { id: "electrico", nombre: "Azul eléctrico", muestra: ["#2A60E8", "#0B0E14", "#FFFFFF"], modo: "dark",
        vars: Object.assign({}, NEGRO, { "--fondo": "#0B0E14", "--panel": "#141925", "--panel-2": "#1C2333", "--regla": "#2A3346", "--principal": "#2A60E8", "--principal-hondo": "#1F55D8", "--sobre-principal": "#FFFFFF", "--acento-texto": "#7FA6FF" }) },
      { id: "verde", nombre: "Verde montaña", muestra: ["#1B7D44", "#0C110E", "#FFFFFF"], modo: "dark",
        vars: Object.assign({}, NEGRO, { "--fondo": "#0C110E", "--panel": "#141B16", "--panel-2": "#1C251F", "--regla": "#2A362E", "--principal": "#1B7D44", "--principal-hondo": "#176E3C", "--sobre-principal": "#FFFFFF", "--acento-texto": "#5BD38D" }) },
      { id: "naranja", nombre: "Naranja enduro", muestra: ["#C2410C", "#0A0A0A", "#FFFFFF"], modo: "dark",
        vars: Object.assign({}, NEGRO, { "--principal": "#C2410C", "--principal-hondo": "#9A3412", "--sobre-principal": "#FFFFFF", "--acento-texto": "#FF8A4C" }) },
      { id: "claro", nombre: "Claro de taller", muestra: ["#C8102E", "#F2F2F0", "#0A0A0A"], modo: "light",
        vars: { "--fondo": "#F2F2F0", "--panel": "#FFFFFF", "--panel-2": "#E8E8E5", "--texto": "#0A0A0A", "--gris": "#555555", "--regla": "#D2D2CE",
          "--principal": "#C8102E", "--principal-hondo": "#A00C24", "--sobre-principal": "#FFFFFF", "--acento-texto": "#B30E29" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--principal"] = c.principal;
        v["--sobre-principal"] = col.sobre(c.principal);
        v["--principal-hondo"] = col.mezclar(c.principal, "#000000", 0.2);
      }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--fondo"] = c.fondo;
        v["--panel"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#ffffff", oscuro ? 0.06 : 0.7);
        v["--panel-2"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.11 : 0.05);
        v["--texto"] = oscuro ? "#FFFFFF" : "#0A0A0A";
        v["--gris"] = oscuro ? "#B5B5B5" : "#555555";
        v["--regla"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.16 : 0.15);
        v["--acento-texto"] = oscuro ? "#FF4D57" : "#B30E29";
      }
      return v;
    },
    // panel → Recordatorios (panel/recordatorios.js). Una moto vuelve antes que un carro: el plazo y los kilómetros son más cortos
    recordatorios: { vehiculo: "Moto", ejemplo: "Ej: Bera SBR 150, placa AB1C23D", servicios: ["Cambio de aceite", "Mantenimiento", "Frenos", "Kit de arrastre"], meses: 1, saltos: [1000, 2000],
      conocidos: (c) => ((c.catalogo && c.catalogo.motos) || []).map((m) => String((m && m.nombre) || "").trim()) },
    agotados: [{ ruta: "catalogo.productos", titulo: "Repuestos" }],
    stock: [{ ruta: "catalogo.productos", titulo: "Repuestos" }],
    secciones: [
      {
        id: "motos", titulo: "Motos", intro: "Las motos que atiendes. Tu cliente elige la suya en «¿Qué moto tienes?» y ve solo los repuestos que le sirven.",
        campos: [
          { tipo: "lista", ruta: "catalogo.motos", etiqueta: "Motos", item: "moto", titulo: "nombre", prefijoId: "m", maximo: 60,
            ayuda: "Escribe la marca, el modelo y la cilindrada como la conoce tu cliente. Si dos versiones llevan repuestos distintos, ponlas por separado.",
            nuevo: { nombre: "Moto nueva" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Moto", max: 40, requerido: true, placeholder: "Ej: Bera SBR 150" },
            ] },
        ],
      },
      {
        id: "menu", titulo: "Repuestos", intro: "Tus secciones y repuestos, con fotos y precio. En cada repuesto marcas a qué motos les sirve, o si le sirve a cualquiera.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Secciones", item: "sección", titulo: "nombre", fotoDe: "foto", prefijoId: "cat", maximo: 16,
            ayuda: "Son los cuadros con foto de «Compra por sección».",
            nuevo: { nombre: "Nueva sección", foto: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Frenos" },
              { tipo: "foto", clave: "foto", etiqueta: "Foto de la sección", max: 1000, galeria: true, ayuda: "Opcional. Si no subes una, usa la del primer repuesto de esa sección." },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Repuestos", item: "repuesto", titulo: "nombre", fotoDe: ["fotos.0"], precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Repuesto nuevo", codigo: "", precio: 1, antes: 0, fotos: [], desc: "", detalles: [], universal: false, motos: [], destacado: false, agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Pastillas de freno delanteras" },
              { tipo: "selector", clave: "cat", etiqueta: "Sección", opciones: { desde: "catalogo.categorias" } },
              { tipo: "texto", clave: "codigo", etiqueta: "Código o referencia (opcional)", max: 24, placeholder: "Ej: PF-150", ayuda: "Sale en la ficha y el cliente lo puede buscar." },
              { tipo: "interruptor", clave: "universal", etiqueta: "Le sirve a cualquier moto", ayuda: "Para aceites, cascos, guantes, luces universales y servicios." },
              { tipo: "multi", clave: "motos", etiqueta: "A qué motos les sirve", opciones: opcionesMotos, si: { ruta: "universal", distinto: true }, ayuda: "Toca las motos. Las agregas en la sección Motos." },
              { tipo: "fotos", clave: "fotos", etiqueta: "Fotos", max: 1200, maximo: 6, ayuda: "Hasta 6. La primera sale en la tarjeta; el cliente pasa las demás con el dedo." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las ofertas: sale tachado. Déjalo en 0 si no está en oferta." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 240, placeholder: "Ej: Semimetálicas, frenan parejo y duran." },
              { tipo: "pares", clave: "detalles", etiqueta: "Detalles", max: 6, boton: "Agregar detalle", placeholderA: "Ej: Medida", placeholderB: "Ej: 428H x 120 eslabones",
                ayuda: "Medida, material, garantía… lo que tu cliente siempre pregunta." },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Sale en «Lo más pedido»", ayuda: "Sale primero en la tienda." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado" },
            ] },
        ],
      },
      {
        id: "taller", titulo: "Servicios y fotos", intro: "Lo que haces además de vender (instalación, mantenimiento, envíos) y las fotos de tu local o tu taller.",
        campos: [
          { tipo: "lista", ruta: "servicios", etiqueta: "Servicios", item: "servicio", titulo: "titulo", prefijoId: "s", maximo: 6,
            ayuda: "Salen en «Te ayudamos». Déjalo vacío para quitar esa parte.",
            nuevo: { titulo: "Servicio nuevo", texto: "" },
            campos: [
              { tipo: "texto", clave: "titulo", etiqueta: "Servicio", max: 40, requerido: true, placeholder: "Ej: Te lo instalamos" },
              { tipo: "area", clave: "texto", etiqueta: "Cómo es", max: 140, placeholder: "Ej: Trae tu moto y te lo montamos el mismo día." },
            ] },
          { tipo: "fotos", ruta: "taller.fotos", etiqueta: "Fotos del local o del taller", max: 1400, maximo: 8, ayuda: "Hasta 8. Salen en la galería; el cliente las abre en grande. Déjalo vacío para quitarla." },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "secciones", nombre: "Compra por sección" },
      { id: "tienda", nombre: "Repuestos y accesorios", fija: true },
      { id: "servicios", nombre: "Te ayudamos" },
      { id: "galeria-sec", nombre: "Nuestro taller" },
      { id: "abajo", nombre: "¿No ves tu repuesto?", sel: "main > .abajo" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en la franja de arriba", max: 40, placeholder: "Ej: Enviamos a todo el país", ayuda: "Déjalo vacío para quitarlo." },
      { tipo: "texto", ruta: "portada.titulo", etiqueta: "Título de la portada", max: 32, placeholder: "Todo para tu moto." },
      { tipo: "texto", ruta: "portada.titulo2", etiqueta: "Segunda línea del título (en color)", max: 32, placeholder: "Todo para tu camino." },
      { tipo: "area", ruta: "portada.texto", etiqueta: "Texto debajo del título", max: 180, placeholder: "Repuestos y accesorios para tu moto…" },
      { tipo: "foto", ruta: "portada.foto", etiqueta: "Foto de la portada", max: 1600, galeria: true, ayuda: "Una moto, tu local o tu taller. Mejor vertical y oscura." },
      { tipo: "interruptor", ruta: "menu.buscador", etiqueta: "Buscador" },
      { tipo: "texto", ruta: "menu.tituloTodo", etiqueta: "Título de la tienda", max: 30, placeholder: "Repuestos y accesorios" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Potencia para tu camino",
      descripcion: "Repuestos y accesorios para motos. Elige tu moto, mira lo que le sirve y pide por WhatsApp.",
      direccion: "Av. Principal, local 7, frente a la estación de servicio",
      horario: { 0: null, 1: ["08:00", "18:00"], 2: ["08:00", "18:00"], 3: ["08:00", "18:00"], 4: ["08:00", "18:00"], 5: ["08:00", "18:00"], 6: ["08:00", "14:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 2, gratisDesde: 60, notaDelivery: "Enviamos por motorizado en la ciudad y por encomienda al resto del país." },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { nota: "Enviamos a todo el país", titulo: "Todo para tu moto.", titulo2: "Todo para tu camino.", texto: "Repuestos y accesorios para que tu moto siga rodando. Elige tu moto y te mostramos lo que le sirve, con foto y precio.", foto: "" },
    menu: { buscador: true, tituloTodo: "Repuestos y accesorios" },
    servicios: [
      { id: "s1", titulo: "Te ayudamos a encontrarlo", texto: "Mándanos la foto de la pieza vieja o la placa de tu moto y te decimos cuál es." },
      { id: "s2", titulo: "Te lo instalamos", texto: "Trae tu moto: pastillas, kit de arrastre y cambio de aceite el mismo día." },
      { id: "s3", titulo: "Enviamos a todo el país", texto: "Motorizado en la ciudad y encomienda al resto del país, bien embalado." },
    ],
    taller: { fotos: [f("taller"), f("servicio"), f("motor"), f("luces")] },
    catalogo: {
      motos: [
        { id: "m1", nombre: "Bera SBR 150" },
        { id: "m2", nombre: "Empire Keeway Horse 150" },
        { id: "m3", nombre: "Suzuki GN 125" },
        { id: "m4", nombre: "Yamaha DT 175" },
        { id: "m5", nombre: "Bera Cobra 200" },
        { id: "m6", nombre: "Haojue DK 150" },
      ],
      categorias: [
        { id: "frenos", nombre: "Frenos", foto: "" },
        { id: "arrastre", nombre: "Transmisión", foto: "" },
        { id: "motor", nombre: "Motor y aceite", foto: "" },
        { id: "electrico", nombre: "Luces y eléctrico", foto: "" },
        { id: "cauchos", nombre: "Cauchos", foto: "" },
        { id: "accesorios", nombre: "Accesorios", foto: "" },
      ],
      productos: [
        pieza("p1", "frenos", "Pastillas de freno delanteras", 9, ["frenos"], { codigo: "PF-150", destacado: true, motos: ["m1", "m2", "m6"],
          desc: "Semimetálicas: frenan parejo, no chillan y duran.", detalles: [["Material", "Semimetálica"], ["Posición", "Delantera"]] }),
        pieza("p2", "frenos", "Disco de freno delantero 240 mm", 28, ["frenos"], { codigo: "DF-240", motos: ["m1", "m5"], detalles: [["Diámetro", "240 mm"], ["Huecos", "6"]] }),
        pieza("p3", "arrastre", "Kit de arrastre 428 (cadena, piñón y corona)", 32, ["transmision", "cadena"], { antes: 38, codigo: "KA-428", destacado: true, motos: ["m1", "m2", "m3", "m6"],
          desc: "Cadena reforzada con piñón de 15 y corona de 43. Te lo instalamos.", detalles: [["Cadena", "428H × 120 eslabones"], ["Piñón", "15 dientes"], ["Corona", "43 dientes"]] }),
        pieza("p4", "arrastre", "Cadena 520 reforzada", 26, ["cadena"], { codigo: "CA-520", motos: ["m4", "m5"], detalles: [["Medida", "520 × 112 eslabones"]] }),
        pieza("p5", "motor", "Aceite 4T 20W-50 (1 litro)", 7, ["lubricantes"], { destacado: true, universal: true,
          desc: "Mineral para motor de 4 tiempos. Cámbialo cada 1.500 km.", detalles: [["Viscosidad", "20W-50"], ["Tipo", "Mineral 4T"]] }),
        pieza("p6", "motor", "Filtro de aceite", 4, ["filtros"], { codigo: "FA-150", motos: ["m1", "m2", "m6"] }),
        pieza("p7", "motor", "Mantenimiento completo", 25, ["servicio", "motor"], { universal: true,
          desc: "Cambio de aceite, filtro, ajuste de cadena, frenos y revisión general.", detalles: [["Tiempo", "2 horas aprox."]] }),
        pieza("p8", "electrico", "Faro LED delantero", 35, ["luces"], { destacado: true, universal: true, desc: "Luz blanca, alta y baja, con luz de posición.", detalles: [["Voltaje", "12 V"], ["Garantía", "3 meses"]] }),
        pieza("p9", "electrico", "Faro redondo 7\" con bombillo", 18, ["faro"], { motos: ["m3", "m4"], detalles: [["Medida", "7 pulgadas"]] }),
        pieza("p10", "cauchos", "Caucho delantero 2.75-18", 30, ["caucho"], { motos: ["m1", "m3", "m6"], detalles: [["Medida", "2.75-18"], ["Uso", "Calle"]] }),
        pieza("p11", "accesorios", "Juego de espejos retrovisores", 12, ["espejo"], { universal: true, detalles: [["Rosca", "10 mm"]] }),
        pieza("p12", "accesorios", "Guantes de protección", 15, ["guantes"], { universal: true, agotado: true, desc: "Con protección en los nudillos y palma reforzada.", detalles: [["Tallas", "M, L y XL"]] }),
        pieza("p13", "motor", "Silenciador de escape", 45, ["escape"], { motos: ["m5"], detalles: [["Material", "Acero inoxidable"]] }),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).motos = P;
})();
