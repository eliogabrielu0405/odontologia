/* Plantilla Detodito: un catálogo para vender de todo (muebles, venta de garaje, plantas, artículos varios).
   Cada cosa cuelga de un tablero perforado con su etiqueta de cartón: fotos (varias), nombre y precio sellado.
   El dueño pone sus categorías, sus fotos y su nicho; el cliente arma el pedido y lo envía por WhatsApp.
   Aquí están los datos de fábrica, los temas y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/detodito/img/";
  const f = (n) => IMG + n + "-g.webp";

  const cosa = (id, cat, nombre, precio, fotos, extra) => Object.assign({
    id, cat, nombre, precio, antes: 0, fotos: fotos.map(f), desc: "", detalles: [], palabras: [], destacado: false, agotado: false,
  }, extra || {});

  // Los temas claros comparten el tablero gris; cambia el color de los botones
  const CLARO = { "--tablero": "#DCDFDB", "--agujero": "#B9BEB8", "--hoja": "#FFFFFF", "--hoja-2": "#EEF0ED", "--texto": "#1E1A16", "--gris": "#545A55", "--regla": "#C5CAC4" };

  const P = {
    id: "detodito",
    nombre: "Detodito",
    rubro: "Venta de todo un poco",
    descripcion: "Para vender lo que sea: muebles, una venta de garaje, plantas, cosas de la casa. Cada cosa cuelga con su etiqueta, sus fotos y su precio. Tú pones las categorías y el nicho; tu cliente arma el pedido y te lo envía por WhatsApp.",
    ideal: "Ventas de garaje, mueblerías, tiendas de segunda mano, ventas por Instagram y cualquier nicho",
    puntos: ["Las categorías y el nicho que tú quieras", "Varias fotos por cosa, que el cliente pasa con el dedo", "Estado, medidas y detalles de cada cosa", "Marca lo vendido y sigue a la vista con su sello"],
    mascotas: ["caja", "bolsa", "estrella"], // las que salen primero en el panel
    mascota: "",
    encomienda: true, // ofrece «Envío por encomienda» si el dueño lo prende en Entregas y pagos
    deliveryGratis: true,
    tipoNegocio: "Store",
    nombreDemo: "La Venta de Mariela",
    vistaPrevia: "/t/detodito/vista.webp",
    varFuente: "--f-titulos",
    botones: ".agregar, .btn, .wa, .ver, .seguir, .enviar", // los botones de texto que cambian con «Forma de los botones»
    vistas: ["lista", "tarjetas"],
    galeria: [],
    textosPanel: {
      pasoCatalogo: "Pon tus categorías, tus cosas, sus fotos y precios",
      boton: "Mira lo que tenemos a la venta", escanea: "Escanea y mira lo que vendemos", compartir: "Mira lo que tenemos a la venta:", frase: "Mira las fotos, elige y pide por WhatsApp.",
    },
    temas: [
      { id: "carton", nombre: "Cartón y tinta", muestra: ["#D5AE7B", "#1E1A16", "#DCDFDB"], modo: "light" },
      { id: "ferreteria", nombre: "Verde ferretería", muestra: ["#1F5C3F", "#D5AE7B", "#D5DCD5"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#1F5C3F", "--principal-hondo": "#15422D", "--sobre-principal": "#FFFFFF", "--tablero": "#D5DCD5", "--agujero": "#B3BFB4" }) },
      { id: "taller", nombre: "Azul taller", muestra: ["#1F3F7A", "#D5AE7B", "#D7DDE5"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#1F3F7A", "--principal-hondo": "#152C57", "--sobre-principal": "#FFFFFF", "--tablero": "#D7DDE5", "--agujero": "#B4BECB" }) },
      { id: "mercado", nombre: "Rosado mercado", muestra: ["#9C2A5B", "#E2C29A", "#EBDDE0"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#9C2A5B", "--principal-hondo": "#741E43", "--sobre-principal": "#FFFFFF", "--tablero": "#EBDDE0", "--agujero": "#CDB7BC", "--carton": "#E2C29A", "--carton-borde": "#C9A273" }) },
      { id: "cinta", nombre: "Amarillo cinta", muestra: ["#E8B70C", "#1E1A16", "#DCDFDB"], modo: "light",
        vars: Object.assign({}, CLARO, { "--principal": "#E8B70C", "--principal-hondo": "#C99E06", "--sobre-principal": "#1E1A16" }) },
      { id: "pizarra", nombre: "Pizarra (oscuro)", muestra: ["#D5AE7B", "#F1EEE8", "#24272B"], modo: "dark",
        vars: { "--tablero": "#24272B", "--agujero": "#141618", "--hoja": "#2E3236", "--hoja-2": "#363B40", "--texto": "#F1EEE8", "--gris": "#AEB4B9", "--regla": "#454B51",
          "--principal": "#D5AE7B", "--principal-hondo": "#C29A66", "--sobre-principal": "#1E1A16", "--sello-texto": "#FF8D80",
          "--boton-etq": "#1E1A16", "--sobre-boton-etq": "#F4E3C8" } },
      { id: "noche", nombre: "Noche roja (oscuro)", muestra: ["#CC4236", "#F1EEE8", "#1E1B1A"], modo: "dark",
        vars: { "--tablero": "#1E1B1A", "--agujero": "#0F0D0C", "--hoja": "#2A2624", "--hoja-2": "#34302D", "--texto": "#F1EEE8", "--gris": "#B3ACA6", "--regla": "#46403C",
          "--principal": "#CC4236", "--principal-hondo": "#B5362B", "--sobre-principal": "#FFFFFF", "--sello-texto": "#FF8D80" } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        v["--principal"] = c.principal;
        v["--sobre-principal"] = col.sobre(c.principal);
        v["--principal-hondo"] = col.mezclar(c.principal, "#000000", 0.2);
        // Un color muy claro no se ve sobre el cartón: los botones de las etiquetas quedan en tinta
        const claro = col.luz(c.principal) > 0.5;
        v["--boton-etq"] = claro ? "#1E1A16" : c.principal;
        v["--sobre-boton-etq"] = claro ? "#F4E3C8" : col.sobre(c.principal);
      }
      if (c.fondo) {
        const oscuro = col.luz(c.fondo) < 0.35;
        v["--tablero"] = c.fondo;
        v["--agujero"] = col.mezclar(c.fondo, "#000000", oscuro ? 0.45 : 0.16);
        v["--hoja"] = oscuro ? col.mezclar(c.fondo, "#ffffff", 0.07) : "#ffffff";
        v["--hoja-2"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.12 : 0.04);
        v["--texto"] = oscuro ? "#F1EEE8" : "#1E1A16";
        v["--gris"] = oscuro ? "#AEB4B9" : "#545A55";
        v["--regla"] = col.mezclar(c.fondo, oscuro ? "#ffffff" : "#000000", oscuro ? 0.18 : 0.13);
        v["--sello-texto"] = oscuro ? "#FF8D80" : "#B42A22";
      }
      return v;
    },
    agotados: [{ ruta: "catalogo.productos", titulo: "Cosas a la venta" }],
    stock: [{ ruta: "catalogo.productos", titulo: "Cosas a la venta" }],
    secciones: [
      {
        id: "menu", titulo: "Lo que vendes", intro: "Tus categorías y las cosas que vendes, con sus fotos. Sirve para cualquier nicho: muebles, ropa, plantas, una venta de garaje…",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", fotoDe: "foto", prefijoId: "cat", maximo: 20,
            ayuda: "Son las etiquetas de arriba para filtrar. Si no le pones foto, usa la de la primera cosa de esa categoría.",
            nuevo: { nombre: "Nueva categoría", foto: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true, placeholder: "Ej: Muebles" },
              { tipo: "foto", clave: "foto", etiqueta: "Foto de la categoría (opcional)", max: 600, galeria: false },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Cosas a la venta", item: "cosa", titulo: "nombre", fotoDe: ["fotos.0"], precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Cosa nueva", precio: 1, antes: 0, fotos: [], desc: "", detalles: [], palabras: [], destacado: false, agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Sillón de cuero" },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "fotos", clave: "fotos", etiqueta: "Fotos", max: 1200, maximo: 8,
                ayuda: "Hasta 8. La primera sale en la etiqueta; el cliente pasa las demás con el dedo. Mejor verticales y con buena luz." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las rebajas: sale tachado. Déjalo en 0 si no está rebajado." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 300, placeholder: "Ej: Cuero legítimo, cojín firme. Se entrega limpio." },
              { tipo: "pares", clave: "detalles", etiqueta: "Detalles", max: 6, boton: "Agregar detalle", placeholderA: "Ej: Estado", placeholderB: "Ej: Usado, como nuevo",
                ayuda: "Estado, medidas, color, talla, material… lo que tu cliente pregunta siempre." },
              { tipo: "etiquetas", clave: "palabras", etiqueta: "Palabras para buscar (opcional)", max: 10, placeholder: "Ej: poltrona", ayuda: "Otras formas de llamarlo. El cliente lo encuentra en el buscador." },
              { tipo: "numero", clave: "paso", etiqueta: "Se vende de a (al mayor)", min: 1, max: 10000,
                ayuda: "Solo con «Ventas al mayor» prendido. Ej: 100: cada toque en + suma 100 unidades. Déjalo en 1 para vender de a una." },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacado", ayuda: "Sale primero, y el primero destacado cuelga grande en la portada." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Vendido o agotado", ayuda: "Sigue a la vista con su sello, pero no se puede pedir." },
            ] },
        ],
      },
      {
        id: "mayor", titulo: "Ventas al mayor", intro: "Si vendes al mayor, pon una compra mínima: el cliente no puede enviar el pedido hasta llegar a ella.",
        campos: [
          { tipo: "interruptor", ruta: "mayor.activo", etiqueta: "Vendo al mayor", ayuda: "Sale un aviso arriba de tu catálogo con la compra mínima, y el pedido dice «Al mayor»." },
          { tipo: "numero", ruta: "mayor.minimo", etiqueta: "Compra mínima en unidades", min: 0, max: 1000000, ayuda: "Ej: 1000. Suma todas las cosas del pedido. Déjalo en 0 si no hay mínimo en unidades." },
          { tipo: "dinero", ruta: "mayor.monto", etiqueta: "Compra mínima en dinero", ayuda: "Opcional. Déjalo en 0 si no hay mínimo en dinero. Si pones los dos, el cliente debe cumplir los dos." },
          { tipo: "area", ruta: "mayor.nota", etiqueta: "Nota para los clientes al mayor", max: 220, ayuda: "Sale en el aviso. Ej: tiempo de fabricación, si se hacen con tu logo, despachos." },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "tablero", nombre: "Todo lo que hay", fija: true },
      { id: "abajo", nombre: "¿No encuentras lo que buscas?", sel: "main > .abajo" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en la franja de arriba", max: 40, placeholder: "Ej: Entregamos en todo Maracaibo", ayuda: "Déjalo vacío para quitarlo." },
      { tipo: "texto", ruta: "portada.titulo", etiqueta: "Título de la portada", max: 50, placeholder: "De todo un poco", ayuda: "La frase grande. Pon tu nicho: «Muebles de segunda», «Venta de garaje»…" },
      { tipo: "area", ruta: "portada.texto", etiqueta: "Texto debajo del título", max: 160, placeholder: "Muebles, cosas de la casa y plantas…", ayuda: "Cuenta qué vendes y cómo entregas." },
      { tipo: "foto", ruta: "portada.foto", etiqueta: "Foto de la etiqueta grande", max: 1400, galeria: false, ayuda: "Opcional. Si no subes una, cuelga la primera cosa destacada." },
      { tipo: "selector", ruta: "menu.vendido", etiqueta: "Lo que ya no hay se marca como", opciones: [{ id: "vendido", nombre: "Vendido (cosas únicas)" }, { id: "agotado", nombre: "Agotado (tienes varias)" }] },
      { tipo: "interruptor", ruta: "menu.buscador", etiqueta: "Buscador" },
      { tipo: "texto", ruta: "menu.tituloTodo", etiqueta: "Título del catálogo", max: 30, placeholder: "Todo lo que hay" },
    ],
  };

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Muebles, casa y cosas lindas",
      descripcion: "Muebles, cosas de la casa, plantas y más. Mira las fotos, elige y pide por WhatsApp.",
      direccion: "Calle 72 con Av. 3H, casa 14",
      horario: { 0: null, 1: ["09:00", "18:00"], 2: ["09:00", "18:00"], 3: ["09:00", "18:00"], 4: ["09:00", "18:00"], 5: ["09:00", "18:00"], 6: ["09:00", "14:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 3, gratisDesde: 0, notaDelivery: "El delivery de muebles grandes se cuadra por WhatsApp." },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { nota: "Entregamos en toda la ciudad", titulo: "De todo un poco", texto: "Muebles, cosas de la casa, plantas y música. Todo revisado, con fotos reales y el precio a la vista." },
    menu: { buscador: true, vendido: "vendido", tituloTodo: "Todo lo que hay" },
    mayor: { activo: false, minimo: 0, monto: 0, nota: "" },
    catalogo: {
      categorias: [
        { id: "muebles", nombre: "Muebles", foto: "" },
        { id: "casa", nombre: "Para la casa", foto: "" },
        { id: "plantas", nombre: "Plantas", foto: "" },
        { id: "musica", nombre: "Música y libros", foto: "" },
        { id: "varios", nombre: "De todo un poco", foto: "" },
      ],
      productos: [
        cosa("p1", "muebles", "Sillón de cuero con tachas", 180, ["sillon", "sillon-2"], { antes: 220, destacado: true, desc: "Cuero legítimo marrón, cojín firme y patas de madera. Muy cómodo para leer.",
          detalles: [["Estado", "Usado, como nuevo"], ["Medidas", "78 × 80 × 85 cm"], ["Material", "Cuero y madera"]], palabras: ["poltrona", "butaca"] }),
        cosa("p2", "muebles", "Juego de comedor de 4 puestos", 260, ["comedor", "comedor-2"], { desc: "Mesa redonda de madera maciza con 4 sillas. Sin rayones.",
          detalles: [["Estado", "Usado, buen estado"], ["Mesa", "90 cm de diámetro"]], palabras: ["mesa", "sillas"] }),
        cosa("p3", "muebles", "Sofá de terciopelo verde", 340, ["sofa"], { destacado: true, desc: "Tres puestos, tela de terciopelo verde botella.",
          detalles: [["Estado", "Usado, poco uso"], ["Largo", "2,10 m"]], palabras: ["mueble", "sofa"] }),
        cosa("p4", "muebles", "Silla de oficina de cuero negro", 45, ["silla"], { detalles: [["Estado", "Usado"]] }),
        cosa("p5", "muebles", "Banco alto de madera", 30, ["banco"], { detalles: [["Alto", "75 cm"]], palabras: ["taburete", "butaco"] }),
        cosa("p6", "casa", "Lámpara de mesa antigua", 35, ["lampara"], { destacado: true, desc: "Pantalla de tela y base de metal. Funciona perfecto.", detalles: [["Estado", "Antigua, restaurada"]] }),
        cosa("p7", "casa", "Lámpara de pared con pantalla azul", 28, ["lampara-azul"], { agotado: true }),
        cosa("p8", "casa", "Juego de platos de cerámica (12 piezas)", 40, ["platos"], { antes: 48, desc: "Platos llanos, hondos y tazas en tonos verde y gris.", detalles: [["Piezas", "12"]], palabras: ["vajilla", "tazas"] }),
        cosa("p9", "casa", "Vajilla blanca con bandeja de madera", 32, ["vajilla"], { detalles: [["Piezas", "7"]] }),
        cosa("p10", "plantas", "Costilla de Adán en matero", 22, ["matera"], { desc: "Planta grande y sana. Le gusta la luz sin sol directo.", palabras: ["monstera", "mata"] }),
        cosa("p11", "plantas", "Monstera variegada", 55, ["matera-blanca"], { destacado: true, detalles: [["Matero", "Incluido"]], palabras: ["mata", "costilla de adan"] }),
        cosa("p12", "musica", "Guitarra acústica con base", 95, ["guitarra", "guitarra-2"], { desc: "Cuerdas nuevas y afinada. Incluye la base.", detalles: [["Estado", "Usada, buen sonido"]] }),
        cosa("p13", "musica", "Tocadiscos", 120, ["tocadiscos"], { detalles: [["Estado", "Funciona"]], palabras: ["vinilo", "pick up"] }),
        cosa("p14", "musica", "Lote de 10 libros antiguos", 25, ["libros"], { desc: "Novelas y enciclopedias de tapa dura.", agotado: true }),
        cosa("p15", "varios", "Bicicleta de paseo", 110, ["bici"], { desc: "Rin 26, frenos ajustados y cauchos nuevos.", detalles: [["Rin", "26"], ["Estado", "Usada, lista para rodar"]], palabras: ["bici", "cicla"] }),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).detodito = P;
})();
