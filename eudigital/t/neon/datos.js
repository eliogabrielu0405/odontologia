/* Plantilla Vitrina Neón: la pared de una tienda de calle de noche. Arriba, tres repisas flotantes con su luz
   (gorras, zapatos y un tubo con ropa colgada); tocar una pieza la saca de la pared con su precio y sus tallas.
   Abajo, todo el catálogo en nichos iluminados, con categorías y buscador. El pedido sale por WhatsApp.
   Aquí están los datos de fábrica, los temas de luz y lo que el dueño puede editar desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/neon/img/";
  const f = (n) => IMG + n + "-g.webp";
  const ZAP = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => String(desde + i));
  const ROPA = ["S", "M", "L", "XL"];

  const pieza = (id, cat, nombre, precio, fotos, extra) => Object.assign({
    id, cat, nombre, precio, antes: 0, fotos: fotos.map(f), desc: "", detalles: [], tallas: [], agotadas: [], palabras: [], nuevo: false, destacado: false, agotado: false,
  }, extra || {});

  // Las tallas de un producto (sin repetir); sin tallas = talla única
  const tallasDe = (p) => [...new Set((Array.isArray(p && p.tallas) ? p.tallas : []).map((t) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, 10)).filter(Boolean))].slice(0, 14);

  // Todos los temas son de noche: cambia la luz del LED y el tono de la pared
  const pared = (fondo, alta, nicho, tabla, hoja, hoja2, linea) => ({ "--pared": fondo, "--pared-alta": alta, "--nicho": nicho, "--tabla": tabla, "--hoja": hoja, "--hoja-2": hoja2, "--linea": linea });
  const luz = (color, texto, sobre) => ({ "--luz": color, "--luz-texto": texto, "--sobre-luz": sobre, "--acento": texto });

  const P = {
    id: "neon",
    nombre: "Vitrina Neón",
    rubro: "Gorras, zapatos y ropa",
    descripcion: "Tu tienda como una pared iluminada de noche: tres repisas con luz de neón (gorras, zapatos y ropa colgada) y abajo todo tu catálogo. Tu cliente toca una pieza, la ve en grande con su precio y sus tallas, y te pide por WhatsApp.",
    ideal: "Tiendas de gorras, zapatos deportivos, ropa urbana y accesorios",
    puntos: ["Pared de entrada con 3 repisas iluminadas", "Cada pieza se agranda con su precio y sus tallas", "Stock por talla: la talla que se acaba sale tachada", "Todo el catálogo abajo, con categorías y buscador"],
    mascotas: ["bolsa", "estrella", "caja"],
    mascota: "",
    encomienda: true,
    deliveryGratis: true,
    vitrina: false, // la pared con las repisas ya es la portada
    tipoNegocio: "ClothingStore",
    nombreDemo: "Urbano Store",
    vistaPrevia: "/t/neon/vista.webp",
    varFuente: "--f-letrero",
    botones: ".agregar, .btn, .wa, .ver, .seguir, .enviar, .agregar-ficha",
    vistas: [],
    galeria: [],
    textosPanel: {
      pasoCatalogo: "Pon tus categorías, tus productos con sus fotos, precios y tallas",
      boton: "Mira lo nuevo en la pared", escanea: "Escanea y mira lo que tenemos", compartir: "Mira lo nuevo que tenemos:", frase: "Toca lo que te guste, elige tu talla y pide por WhatsApp.",
    },
    temas: [
      { id: "ambar", nombre: "Ámbar", muestra: ["#FF9F43", "#F2F2F5", "#121215"], modo: "dark" },
      { id: "cian", nombre: "Cian", muestra: ["#35E0EA", "#F2F2F5", "#0E1316"], modo: "dark",
        vars: Object.assign(pared("#0E1316", "#131B1F", "#080C0E", "#1A2429", "#141B1F", "#1C262B", "#2A363C"), luz("#35E0EA", "#6BEBF2", "#03181B")) },
      { id: "rosado", nombre: "Rosado", muestra: ["#FF4FA3", "#F2F2F5", "#141015"], modo: "dark",
        vars: Object.assign(pared("#141015", "#1B151C", "#0B080C", "#241B25", "#1A141B", "#241C25", "#362A37"), luz("#FF4FA3", "#FF8AC2", "#22040F")) },
      { id: "violeta", nombre: "Violeta", muestra: ["#A77BFF", "#F2F2F5", "#110F18"], modo: "dark",
        vars: Object.assign(pared("#110F18", "#17141F", "#09080D", "#211D2B", "#18151F", "#211D2A", "#322C3F"), luz("#A77BFF", "#C2A6FF", "#140A2B")) },
      { id: "menta", nombre: "Menta", muestra: ["#3DF2A0", "#F2F2F5", "#0E1412"], modo: "dark",
        vars: Object.assign(pared("#0E1412", "#131B18", "#070B0A", "#1A2521", "#131B18", "#1B2622", "#2A3833"), luz("#3DF2A0", "#7AF6BE", "#03190F")) },
      { id: "rojo", nombre: "Rojo", muestra: ["#FF4D4D", "#F2F2F5", "#150F10"], modo: "dark",
        vars: Object.assign(pared("#150F10", "#1C1415", "#0C0808", "#261C1D", "#1B1415", "#251C1D", "#382A2B"), luz("#FF4D4D", "#FF8A82", "#230505")) },
      { id: "blanca", nombre: "Luz blanca", muestra: ["#DDE6FF", "#F2F2F5", "#111214"], modo: "dark",
        vars: Object.assign(pared("#111214", "#17181B", "#09090B", "#202226", "#17181B", "#202227", "#30323A"), luz("#DDE6FF", "#E6ECFF", "#10131C")) },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        // La luz del LED: si el dueño elige un color oscuro, se aclara hasta que brille sobre la pared
        let l = c.principal;
        for (let i = 0; i < 10 && col.luz(l) < 0.22; i++) l = col.mezclar(l, "#ffffff", 0.16);
        let t = l;
        for (let i = 0; i < 10 && col.luz(t) < 0.34; i++) t = col.mezclar(t, "#ffffff", 0.14);
        v["--luz"] = l;
        v["--luz-texto"] = t;
        v["--sobre-luz"] = col.mezclar(l, "#000000", 0.9);
        v["--acento"] = t;
      }
      if (c.acento) {
        let a = c.acento;
        for (let i = 0; i < 10 && col.luz(a) < 0.3; i++) a = col.mezclar(a, "#ffffff", 0.15);
        v["--acento"] = a;
      }
      if (c.fondo) {
        // La pared siempre es de noche: un fondo claro se vuelve una pared oscura de ese tono
        let w = c.fondo;
        for (let i = 0; i < 14 && col.luz(w) > 0.012; i++) w = col.mezclar(w, "#000000", 0.28);
        Object.assign(v, pared(w, col.mezclar(w, "#ffffff", 0.035), col.mezclar(w, "#000000", 0.4), col.mezclar(w, "#ffffff", 0.075),
          col.mezclar(w, "#ffffff", 0.035), col.mezclar(w, "#ffffff", 0.08), col.mezclar(w, "#ffffff", 0.15)));
      }
      return v;
    },
    agotados: [{ ruta: "catalogo.productos", titulo: "Productos", ayuda: "Agotado = sin ninguna talla. Las tallas sueltas se marcan dentro de cada producto." }],
    // Stock por talla (las del producto; sin tallas, un solo número)
    vendedores: true, // panel → Vendedores (core/vendedores.js, panel/vendedores.js)
    stock: [{ ruta: "catalogo.productos", titulo: "Productos", variantes: (p) => tallasDe(p) }],
    secciones: [
      {
        id: "menu", titulo: "Lo que vendes", intro: "Tus categorías y tus productos, con sus fotos, precios y tallas. Las fotos sin fondo (PNG) flotan solas en las repisas; las que tienen fondo salen en una caja de luz.",
        campos: [
          { tipo: "lista", ruta: "catalogo.categorias", etiqueta: "Categorías", item: "categoría", titulo: "nombre", fotoDe: "foto", prefijoId: "cat", maximo: 16,
            ayuda: "Son los botones para filtrar el catálogo. Cada una puede ir en una repisa de la pared de la entrada (Apariencia).",
            nuevo: { nombre: "Nueva categoría", foto: "", forma: "repisa" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 24, requerido: true, placeholder: "Ej: Gorras" },
              { tipo: "selector", clave: "forma", etiqueta: "En la pared se exhibe", opciones: [{ id: "repisa", nombre: "Sobre una repisa (gorras, zapatos, accesorios)" }, { id: "tubo", nombre: "Colgada de un tubo (ropa)" }] },
              { tipo: "foto", clave: "foto", etiqueta: "Foto de la categoría (opcional)", max: 600, galeria: false },
            ] },
          { tipo: "lista", ruta: "catalogo.productos", etiqueta: "Productos", item: "producto", titulo: "nombre", fotoDe: ["fotos.0"], precio: "precio", prefijoId: "p",
            agrupar: { clave: "cat", desde: "catalogo.categorias" },
            nuevo: { nombre: "Producto nuevo", precio: 1, antes: 0, fotos: [], desc: "", detalles: [], tallas: [], agotadas: [], palabras: [], nuevo: true, destacado: false, agotado: false },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 60, requerido: true, placeholder: "Ej: Gorra trucker negra" },
              { tipo: "selector", clave: "cat", etiqueta: "Categoría", opciones: { desde: "catalogo.categorias" } },
              { tipo: "fotos", clave: "fotos", etiqueta: "Fotos", max: 1200, maximo: 6,
                ayuda: "Hasta 6. La primera sale en la repisa y en el catálogo. Sin fondo (PNG) se ve flotando con la luz; con fondo, en una caja de luz." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las rebajas: sale tachado. Déjalo en 0 si no está rebajado." },
              { tipo: "etiquetas", clave: "tallas", etiqueta: "Tallas", max: 14, largo: 10, placeholder: "Ej: 40",
                ayuda: "Escribe cada talla y toca Enter, de la más pequeña a la más grande. Ej: 38, 39, 40… o S, M, L. Déjalo vacío si es talla única." },
              { tipo: "etiquetas", clave: "agotadas", etiqueta: "Tallas agotadas (opcional)", max: 14, largo: 10, placeholder: "Ej: 44",
                ayuda: "Salen tachadas y no se pueden pedir. Si llevas el stock por talla, se marcan solas cuando llegan a 0." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 300, placeholder: "Ej: Malla transpirable y visera curva. Cierre ajustable atrás." },
              { tipo: "pares", clave: "detalles", etiqueta: "Detalles", max: 6, boton: "Agregar detalle", placeholderA: "Ej: Material", placeholderB: "Ej: Algodón",
                ayuda: "Material, color, horma, cómo lava… lo que tu cliente pregunta siempre." },
              { tipo: "etiquetas", clave: "palabras", etiqueta: "Palabras para buscar (opcional)", max: 10, placeholder: "Ej: tenis", ayuda: "Otras formas de llamarlo. El cliente lo encuentra en el buscador." },
              { tipo: "interruptor", clave: "nuevo", etiqueta: "Marcar como nuevo", ayuda: "Sale con la marca «Nuevo»." },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacado", ayuda: "Sale primero en su repisa de la pared y en el catálogo." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado en todas las tallas", ayuda: "Sigue a la vista con su marca, pero no se puede pedir." },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan).
    // La pared de la entrada no entra: va siempre arriba, fuera de <main>
    bloques: [
      { id: "catalogo", nombre: "Todo el catálogo", fija: true },
      { id: "abajo", nombre: "¿No encuentras tu talla?", sel: "main > .abajo" },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.nota", etiqueta: "Aviso en la franja de arriba", max: 40, placeholder: "Ej: Envíos a todo el país", ayuda: "Déjalo vacío para quitarlo." },
      { tipo: "texto", ruta: "portada.titulo", etiqueta: "Letrero de neón", max: 28, placeholder: "El nombre de tu tienda", ayuda: "Sale grande, iluminado, arriba de las repisas. Si lo dejas vacío, sale el nombre de tu tienda." },
      { tipo: "area", ruta: "portada.texto", etiqueta: "Texto debajo del letrero", max: 120, placeholder: "Gorras, zapatos y ropa urbana…", ayuda: "Cuenta qué vendes y cómo entregas." },
      { tipo: "selector", ruta: "pared.arriba", etiqueta: "Repisa de arriba", opciones: (c) => repisas(c), ayuda: "Salen hasta 4 productos de esa categoría: primero los destacados." },
      { tipo: "selector", ruta: "pared.medio", etiqueta: "Repisa del medio", opciones: (c) => repisas(c) },
      { tipo: "selector", ruta: "pared.abajo", etiqueta: "Repisa de abajo", opciones: (c) => repisas(c) },
      { tipo: "interruptor", ruta: "menu.buscador", etiqueta: "Buscador" },
      { tipo: "texto", ruta: "menu.tituloTodo", etiqueta: "Título del catálogo", max: 30, placeholder: "Todo el catálogo" },
    ],
  };
  // Las opciones de cada repisa: las categorías del dueño, o dejarla vacía
  function repisas(c) {
    const cats = ((c && c.catalogo) || {}).categorias || [];
    return [{ id: "", nombre: "Vacía (sin repisa)" }].concat(cats.filter((k) => k && k.id).map((k) => ({ id: String(k.id), nombre: String(k.nombre || k.id) })));
  }
  P.tallasDe = tallasDe;

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Gorras, zapatos y ropa urbana",
      descripcion: "Gorras, zapatos deportivos y ropa urbana. Toca lo que te guste, elige tu talla y pide por WhatsApp.",
      direccion: "C.C. Paseo Las Industrias, local 14",
      horario: { 0: null, 1: ["10:00", "19:00"], 2: ["10:00", "19:00"], 3: ["10:00", "19:00"], 4: ["10:00", "19:00"], 5: ["10:00", "20:00"], 6: ["10:00", "20:00"] },
    },
    pedidos: { tipos: ["delivery", "llevar"], delivery: 3, gratisDesde: 0, notaDelivery: "El delivery tiene un costo según la zona. Para otras ciudades enviamos por encomienda." },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { nota: "Envíos a todo el país", titulo: "", texto: "Gorras, zapatos y ropa urbana. Toca una pieza para verla de cerca y elegir tu talla." },
    pared: { arriba: "gorras", medio: "zapatos", abajo: "ropa" },
    menu: { buscador: true, tituloTodo: "Todo el catálogo" },
    catalogo: {
      categorias: [
        { id: "gorras", nombre: "Gorras", foto: "", forma: "repisa" },
        { id: "zapatos", nombre: "Zapatos", foto: "", forma: "repisa" },
        { id: "ropa", nombre: "Ropa", foto: "", forma: "tubo" },
      ],
      productos: [
        pieza("g1", "gorras", "Gorra trucker verde", 18, ["gorra-verde"], { destacado: true, desc: "Frente de algodón con parche bordado, malla transpirable y visera curva.",
          detalles: [["Talla", "Única, cierre ajustable"], ["Material", "Algodón y malla"]], palabras: ["cachucha", "trucker", "malla"] }),
        pieza("g2", "gorras", "Gorra de lino arena", 22, ["gorra-arena"], { destacado: true, desc: "Lino tejido con visera de gamuza. Fresca para el sol.",
          detalles: [["Talla", "Única, ajustable"], ["Material", "Lino y gamuza"]], palabras: ["cachucha", "beige"] }),
        pieza("g3", "gorras", "Gorra bicolor amarilla", 15, ["gorra-amarilla"], { antes: 20, desc: "Amarilla con visera azul marino. Seis paneles y ojales bordados.",
          detalles: [["Talla", "Única, ajustable"]], palabras: ["cachucha", "visera"] }),
        pieza("g4", "gorras", "Gorra trucker gris", 18, ["gorra-gris"], { destacado: true, desc: "Gris carbón con frente blanco y malla.",
          detalles: [["Talla", "Única, cierre ajustable"], ["Material", "Algodón y malla"]], palabras: ["cachucha", "trucker"] }),
        pieza("g5", "gorras", "Gorra trucker vinotinto", 18, ["gorra-roja"], { nuevo: true, destacado: true, desc: "La trucker de siempre con visera vinotinto.",
          detalles: [["Talla", "Única, cierre ajustable"]], palabras: ["cachucha", "roja", "vinotinto"] }),
        pieza("z1", "zapatos", "Deportivo blanco clásico", 48, ["zapato-blanco"], { destacado: true, tallas: ZAP(36, 44), desc: "Cuero sintético blanco, suela con amortiguación y plantilla acolchada.",
          detalles: [["Horma", "Normal"], ["Suela", "Goma antideslizante"]], palabras: ["tenis", "zapatillas", "blanco"] }),
        pieza("z2", "zapatos", "Zapato casual azul marino", 55, ["zapato-azul"], { destacado: true, tallas: ZAP(38, 44), agotadas: ["44"], desc: "Cuero granulado azul marino con forro de cuero y suela blanca.",
          detalles: [["Material", "Cuero"], ["Horma", "Normal"]], palabras: ["tenis", "cuero", "azul"] }),
        pieza("z3", "zapatos", "Zapato de cuero rojo", 60, ["zapato-rojo"], { destacado: true, tallas: ZAP(35, 41), desc: "Cuero rojo brillante con cordones blancos. Se ve en cualquier pinta.",
          detalles: [["Material", "Cuero"], ["Horma", "Pequeña: pide una talla más"]], palabras: ["tenis", "rojo"] }),
        pieza("z4", "zapatos", "Zapato blanco con franjas", 52, ["zapato-raya"], { destacado: true, nuevo: true, tallas: ZAP(37, 44), desc: "Blanco con franjas rojo y azul a los lados y suela gruesa.",
          detalles: [["Suela", "Plataforma de 4 cm"]], palabras: ["tenis", "rayas", "plataforma"] }),
        pieza("z5", "zapatos", "Deportivo chunky blanco", 65, ["zapato-chunky"], { tallas: ZAP(36, 43), agotadas: ["43"], desc: "Suela alta y detalles en gris. Cómodo todo el día.",
          detalles: [["Suela", "Plataforma de 5 cm"]], palabras: ["tenis", "plataforma", "chunky"] }),
        pieza("z6", "zapatos", "Botín blanco y negro", 75, ["bota-blanca"], { tallas: ZAP(35, 41), desc: "Botín de suela de tractor con cordones y cierre lateral.",
          detalles: [["Cierre", "Cremallera a un lado"]], palabras: ["bota", "botas", "botin"] }),
        pieza("z7", "zapatos", "Zapato de lona vinotinto", 35, ["zapato-vino"], { antes: 42, tallas: ZAP(36, 42), desc: "Lona resistente y suela de goma. Ligero y fácil de lavar.",
          detalles: [["Material", "Lona"]], palabras: ["tenis", "lona", "vinotinto"] }),
        pieza("r1", "ropa", "Chaqueta varsity azul y blanca", 70, ["chaqueta-varsity"], { destacado: true, tallas: ROPA, desc: "Cuerpo azul marino con mangas blancas y puños tejidos con franjas.",
          detalles: [["Material", "Poliéster con forro"], ["Cierre", "Botones de presión"]], palabras: ["chaqueta", "chamarra", "varsity", "beisbolera"] }),
        pieza("r2", "ropa", "Hoodie azul rey", 38, ["sueter-azul"], { destacado: true, tallas: ROPA, agotadas: ["XL"], desc: "Suéter con capucha y bolsillo canguro. Felpa suave por dentro.",
          detalles: [["Material", "Algodón y poliéster"], ["Horma", "Holgada"]], palabras: ["sueter", "sudadera", "capucha", "hoodie"] }),
        pieza("r3", "ropa", "Franela negra básica", 14, ["franela-negra"], { destacado: true, tallas: ["S", "M", "L", "XL", "XXL"], desc: "Algodón peinado de cuello redondo. La que combina con todo.",
          detalles: [["Material", "100 % algodón"]], palabras: ["camiseta", "playera", "franela", "negra"] }),
        pieza("r4", "ropa", "Franela blanca oversize", 16, ["franela-blanca"], { destacado: true, tallas: ROPA, desc: "Corte ancho y hombro caído. Tela gruesa que no transparenta.",
          detalles: [["Material", "100 % algodón"], ["Horma", "Oversize"]], palabras: ["camiseta", "playera", "franela", "blanca"] }),
        pieza("r5", "ropa", "Chaqueta de jean", 45, ["chaqueta-jean"], { tallas: ["S", "M", "L"], desc: "Jean azul oscuro con bolsillos al pecho.",
          detalles: [["Material", "Jean"]], palabras: ["chaqueta", "jean", "mezclilla"] }),
      ],
    },
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).neon = P;
})();
