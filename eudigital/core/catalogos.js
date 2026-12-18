/* Opciones que comparten las páginas y el panel: fuentes, animaciones y temporadas. */
window.EU_CATALOGOS = {
  fuentes: [
    { id: "", nombre: "La de la plantilla" },
    { id: "lilita", nombre: "Lilita One: redonda y gruesa", css: "Lilita+One", familia: '"Lilita One","Arial Rounded MT Bold",sans-serif' },
    { id: "baloo", nombre: "Baloo: amistosa", css: "Baloo+2:wght@700;800", familia: '"Baloo 2","Trebuchet MS",sans-serif' },
    { id: "bebas", nombre: "Bebas Neue: alta y angosta", css: "Bebas+Neue", familia: '"Bebas Neue",Impact,sans-serif' },
    { id: "pacifico", nombre: "Pacifico: escrita a mano", css: "Pacifico", familia: "Pacifico,cursive" },
    { id: "brush", nombre: "Caveat Brush: de pincel", css: "Caveat+Brush", familia: '"Caveat Brush",cursive' },
    { id: "playfair", nombre: "Playfair: elegante", css: "Playfair+Display:wght@700;800", familia: '"Playfair Display",Georgia,serif' },
    { id: "bodoni", nombre: "Bodoni: de revista de moda", css: "Bodoni+Moda:wght@600;700", familia: '"Bodoni Moda",Didot,Georgia,serif' },
    { id: "shippori", nombre: "Shippori: japonesa", css: "Shippori+Mincho+B1:wght@800", familia: '"Shippori Mincho B1","Yu Mincho",serif' },
    { id: "poppins", nombre: "Poppins: moderna y redonda", css: "Poppins:wght@700;800", familia: 'Poppins,"Segoe UI",sans-serif' },
    { id: "montserrat", nombre: "Montserrat: limpia y fuerte", css: "Montserrat:wght@800", familia: 'Montserrat,"Segoe UI",sans-serif' },
    { id: "archivo", nombre: "Archivo Black: gruesa y seria", css: "Archivo+Black", familia: '"Archivo Black","Arial Black",sans-serif' },
    { id: "anton", nombre: "Anton: alta y pesada", css: "Anton", familia: 'Anton,Impact,sans-serif' },
    { id: "oswald", nombre: "Oswald: angosta y firme", css: "Oswald:wght@600;700", familia: 'Oswald,"Arial Narrow",sans-serif' },
    { id: "spacegrotesk", nombre: "Space Grotesk: tecnológica", css: "Space+Grotesk:wght@700", familia: '"Space Grotesk","Segoe UI",sans-serif' },
    { id: "fredoka", nombre: "Fredoka: redondita y suave", css: "Fredoka:wght@600;700", familia: 'Fredoka,"Arial Rounded MT Bold",sans-serif' },
    { id: "chewy", nombre: "Chewy: divertida", css: "Chewy", familia: 'Chewy,"Comic Sans MS",cursive' },
    { id: "righteous", nombre: "Righteous: retro", css: "Righteous", familia: 'Righteous,"Arial Rounded MT Bold",sans-serif' },
    { id: "bungee", nombre: "Bungee: de letrero", css: "Bungee", familia: 'Bungee,Impact,sans-serif' },
    { id: "lobster", nombre: "Lobster: de cafetería", css: "Lobster", familia: "Lobster,cursive" },
    { id: "dancing", nombre: "Dancing Script: escrita elegante", css: "Dancing+Script:wght@700", familia: '"Dancing Script",cursive' },
    { id: "marker", nombre: "Permanent Marker: de marcador", css: "Permanent+Marker", familia: '"Permanent Marker",cursive' },
    { id: "abril", nombre: "Abril Fatface: de cartel", css: "Abril+Fatface", familia: '"Abril Fatface",Georgia,serif' },
    { id: "dmserif", nombre: "DM Serif: fina y clásica", css: "DM+Serif+Display", familia: '"DM Serif Display",Georgia,serif' },
    { id: "cinzel", nombre: "Cinzel: de lujo", css: "Cinzel:wght@700", familia: 'Cinzel,"Trajan Pro",Georgia,serif' },
  ],
  formasBoton: [
    { id: "", nombre: "Los de la plantilla" },
    { id: "redondo", nombre: "Redondeados", radio: "12px" },
    { id: "cuadrado", nombre: "Cuadrados", radio: "3px" },
    { id: "pildora", nombre: "Píldora", radio: "999px" },
  ],
  texturas: [
    { id: "", nombre: "Liso", desc: "Como viene tu plantilla." },
    { id: "plano", nombre: "Sin dibujo", desc: "Solo el color de fondo, sin el dibujo que trae la plantilla.", plano: true },
    { id: "papel", nombre: "Papel", desc: "Grano suave, como una hoja de papel.", img: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .38 0 0 0 0 .28 0 0 0 1.6 -.35'/%3E%3C/filter%3E%3Crect width='100%' height='100%' filter='url(%23f)'/%3E%3C/svg%3E", tam: "240px", claro: .7, oscuro: .4 },
    { id: "madera", nombre: "Madera", desc: "Vetas de madera muy suaves.", img: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='480'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.006 .16' numOctaves='3' seed='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .27 0 0 0 0 .12 0 0 0 1.6 -.45'/%3E%3C/filter%3E%3Crect width='100%' height='100%' filter='url(%23f)'/%3E%3C/svg%3E", tam: "480px", claro: .22, oscuro: .3 },
    { id: "lino", nombre: "Tela", desc: "Trama fina de tela, como un mantel.", img: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='6'%3E%3Cg stroke='%23503c28' stroke-width='1' opacity='.55'%3E%3Cpath d='M0 .5h6M0 3.5h6' opacity='.7'/%3E%3Cpath d='M.5 0v6M3.5 0v6' opacity='.45'/%3E%3C/g%3E%3C/svg%3E", tam: "6px", claro: .22, oscuro: .2 },
  ],
  vistasMenu: [
    { id: "", nombre: "La de la plantilla", desc: "Como viene tu plantilla." },
    { id: "lista", nombre: "Lista", desc: "Uno debajo del otro, con foto chica. Se lee rápido." },
    { id: "cuadricula", nombre: "Fotos grandes", desc: "Dos por fila, la foto ocupa casi toda la tarjeta." },
    { id: "tarjetas", nombre: "Tarjetas", desc: "Una por fila, foto ancha arriba y el texto debajo." },
  ],
  portada: [
    { id: "ninguna", nombre: "Sin animación" },
    { id: "petalos", nombre: "Pétalos cayendo" },
    { id: "confeti", nombre: "Confeti" },
    { id: "nieve", nombre: "Nieve" },
    { id: "corazones", nombre: "Corazones" },
    { id: "burbujas", nombre: "Burbujas que suben" },
    { id: "estrellas", nombre: "Estrellas que brillan" },
    { id: "emojis", nombre: "Emojis cayendo (tú los eliges)" },
  ],
  logo: [
    { id: "ninguna", nombre: "Quieto" },
    { id: "latido", nombre: "Late" },
    { id: "rebote", nombre: "Rebota" },
    { id: "giro", nombre: "Gira despacio" },
    { id: "brillo", nombre: "Destello" },
  ],
  productos: [
    { id: "ninguna", nombre: "Aparecen de una vez" },
    { id: "subir", nombre: "Suben suave al bajar" },
    { id: "zoom", nombre: "Crecen al aparecer" },
    { id: "girar", nombre: "Giran un poco al aparecer" },
  ],
  boton: [
    { id: "ninguna", nombre: "Quieto" },
    { id: "latido", nombre: "Late" },
    { id: "brillo", nombre: "Destello" },
    { id: "rebote", nombre: "Rebota" },
  ],
  temporada: [
    { id: "ninguna", nombre: "Ninguna" },
    { id: "navidad", nombre: "Navidad: nieve y saludo", saludo: "¡Feliz Navidad!" },
    { id: "anonuevo", nombre: "Año Nuevo: confeti dorado", saludo: "¡Feliz Año Nuevo!" },
    { id: "carnaval", nombre: "Carnaval: confeti de colores", saludo: "¡Feliz Carnaval!" },
    { id: "sanvalentin", nombre: "San Valentín: corazones", saludo: "¡Feliz día del amor y la amistad!" },
    { id: "madres", nombre: "Día de las Madres: flores", saludo: "¡Feliz día, mamá!" },
    { id: "halloween", nombre: "Halloween: calabazas", saludo: "¡Feliz Halloween!" },
  ],
  banner: [
    { id: "fijo", nombre: "Quieto" },
    { id: "desliza", nombre: "Se desliza" },
    { id: "parpadea", nombre: "Llama la atención" },
  ],
  dias: ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"],
};

/* Utilidades compartidas: mezcla de datos y de colores. */
(function (K) {
  const esObjeto = (v) => v && typeof v === "object" && !Array.isArray(v);
  // Mezcla profunda: lo guardado gana; las listas guardadas reemplazan a las de fábrica.
  K.combinar = function combinar(base, encima) {
    if (encima === undefined) return JSON.parse(JSON.stringify(base));
    if (!esObjeto(base) || !esObjeto(encima)) return JSON.parse(JSON.stringify(encima));
    const out = JSON.parse(JSON.stringify(base));
    for (const k of Object.keys(encima)) out[k] = k in base ? combinar(base[k], encima[k]) : JSON.parse(JSON.stringify(encima[k]));
    return out;
  };
  const hex = (h) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(h || "").trim());
    return m ? "#" + m[1].toLowerCase() : null;
  };
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const aHex = (a) => "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  K.color = {
    valido: hex,
    mezclar(a, b, t) { a = hex(a); b = hex(b); if (!a || !b) return a || b; const x = rgb(a), y = rgb(b); return aHex(x.map((v, i) => v + (y[i] - v) * t)); },
    luz(h) { h = hex(h); if (!h) return 1; const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; },
    sobre(h) { return K.color.luz(h) > 0.4 ? "#1a1a1a" : "#ffffff"; },
  };

  /* Redes sociales que el negocio puede poner. "base" arma el enlace cuando escriben solo el usuario. */
  K.redes = [
    { id: "instagram", nombre: "Instagram", base: "https://www.instagram.com/" },
    { id: "tiktok", nombre: "TikTok", base: "https://www.tiktok.com/@" },
    { id: "facebook", nombre: "Facebook", base: "https://www.facebook.com/" },
    { id: "youtube", nombre: "YouTube", base: "https://www.youtube.com/@" },
    { id: "x", nombre: "X (Twitter)", corto: "X", base: "https://x.com/" },
    { id: "threads", nombre: "Threads", base: "https://www.threads.net/@" },
    { id: "telegram", nombre: "Telegram", base: "https://t.me/" },
  ];

  /* Ingredientes recortados que flotan junto a los platos insignia (core/mesa.js, /core/img/ingredientes/) */
  K.ingredientes = [
    ["tocineta-tira", "Tocineta"], ["tomate", "Tomate"],
    ["hoja-albahaca", "Albahaca (hoja grande)"], ["albahaca", "Albahaca"], ["hojas", "Hierbas"], ["rucula", "Rúcula"],
    ["champi", "Champiñón"], ["pepperoni", "Pepperoni"], ["aceitunas", "Aceituna"], ["cebolla", "Cebolla morada"],
    ["aji", "Ají picante"], ["jalapeno", "Jalapeño"], ["pimenton", "Pimentón"], ["maiz", "Maíz"],
    ["pina", "Piña"], ["jamon", "Jamón"], ["pollo", "Pollo"], ["mozz", "Mozzarella"], ["feta", "Queso blanco"], ["tocineta", "Tocineta crujiente"],
  ].map(([id, nombre]) => ({ id, nombre }));
  /* Campos del panel para la mesa giratoria en las plantillas de comida que la ofrecen (EU.mesaEnPlantilla):
     van al final de los campos de cada producto, y K.aparienciaMesa en Apariencia */
  K.camposMesa = [
    { tipo: "interruptor", clave: "insignia", etiqueta: "Plato insignia", ayuda: "Pasa por la mesa giratoria de la portada (si la prendes en Apariencia). Hasta 8." },
    { tipo: "foto", clave: "fotoMesa", etiqueta: "Foto vista desde arriba", max: 900, galeria: true, si: { ruta: "insignia" }, ayuda: "Opcional. El plato fotografiado desde arriba queda mejor sobre la mesa. Si no subes una, se usa la foto normal, recortada en círculo." },
    { tipo: "texto", clave: "linea", etiqueta: "Frase corta", max: 40, si: { ruta: "insignia" }, placeholder: "Doble carne · 200 g" },
    { tipo: "texto", clave: "detalles", etiqueta: "Lo que lo hace especial", max: 60, si: { ruta: "insignia" }, placeholder: "Cheddar, tocineta, pan brioche", ayuda: "Separado por comas. Salen como pastillas (hasta 4)." },
    { tipo: "multi", clave: "ing", etiqueta: "Ingredientes que flotan", opciones: K.ingredientes, si: { ruta: "insignia" }, ayuda: "Elige hasta 4. Flotan alrededor del plato en la portada." },
  ];
  K.aparienciaMesa = [
    { tipo: "interruptor", ruta: "portada.mesa", etiqueta: "Mesa giratoria con tus platos insignia", ayuda: "Reemplaza la portada: al bajar, tus platos insignia pasan uno por uno sobre una mesa redonda, con su precio y el botón para pedir. Marca tus platos como «Plato insignia» en el menú; si no marcas ninguno, salen los primeros cinco con foto." },
    { tipo: "texto", ruta: "portada.aro", etiqueta: "Texto grabado en el borde de la mesa", max: 40, si: { ruta: "portada.mesa" }, placeholder: "El nombre de tu negocio · tu ciudad", ayuda: "Si lo dejas vacío sale el nombre de tu negocio y tu ciudad." },
  ];

  K.contenidoBase = {
    negocio: {
      eslogan: "", descripcion: "", logo: "",
      whatsapp: "", telefono: "",
      direccion: "", referencia: "", ciudad: "", mapa: "",
      instagram: "", tiktok: "", facebook: "", youtube: "", x: "", threads: "", telegram: "",
      horario: { 0: ["12:00", "22:00"], 1: ["11:00", "22:00"], 2: ["11:00", "22:00"], 3: ["11:00", "22:00"], 4: ["11:00", "22:00"], 5: ["11:00", "23:00"], 6: ["11:00", "23:00"] },
    },
    pedidos: {
      delivery: 0, notaDelivery: "El delivery tiene un costo adicional según la zona.", tipos: ["delivery", "llevar", "aqui"],
      // Delivery gratis cuando los productos suman este monto (0 = siempre se cobra). Lo ofrecen las
      // plantillas con P.deliveryGratis (el bodegón); el dueño lo cambia en Entregas y pagos.
      gratisDesde: 0,
      // Delivery según la distancia: dónde está el local y la tabla de precios por kilómetros
      envio: { modo: "fijo", local: { lat: 0, lng: 0 }, tramos: [{ id: "km-1", hasta: 10, precio: 1 }, { id: "km-2", hasta: 20, precio: 2 }, { id: "km-3", hasta: 30, precio: 3 }] },
    },
    pagos: [
      { id: "pagomovil", nombre: "Pago Móvil", datos: [["Banco", ""], ["Teléfono", ""], ["Cédula", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: true },
      { id: "efectivo", nombre: "Efectivo", datos: [], nota: "Dólares o bolívares. Si necesitas cambio, dinos con cuánto pagas.", delivery: true, local: true, bs: false },
      { id: "zelle", nombre: "Zelle", datos: [["Correo", ""], ["Titular", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: false },
      { id: "binance", nombre: "Binance Pay", datos: [["Pay ID", ""]], nota: "Envía la captura del pago por WhatsApp.", delivery: true, local: true, bs: false },
      { id: "punto", nombre: "Punto de venta", datos: [], nota: "Tarjeta de débito o crédito en el local.", delivery: false, local: true, bs: true },
      { id: "biopago", nombre: "Biopago", datos: [], nota: "Pagas con tu huella en el local.", delivery: false, local: true, bs: true },
    ],
    // auto: la página usa sola la tasa del BCV (api/tasa.js); valor es la tasa a mano (y el respaldo)
    tasa: { valor: 0, fecha: "", auto: true },
    hoy: { cerrado: false, aviso: "" },
    tema: { preset: "", colores: { principal: "", acento: "", fondo: "" }, fuente: "", modo: "" },
    animaciones: { portada: "ninguna", emoji: "", logo: "ninguna", productos: "subir", boton: "ninguna", temporada: "ninguna", mascota: true, personaje: "", baile: "meneo" },
    banner: { texto: "", estilo: "fijo" },
    // Selector de idioma arriba de la página (español, inglés, portugués, italiano)
    idiomas: { mostrar: true },
    // Promociones: un descuento para todos (sin código) y cupones con código
    promos: { auto: { activa: false, tipo: "porcentaje", valor: 10, minimo: 0, hasta: "" }, cupones: [] },
    // Stock (las cantidades van en la tabla eu_stock): descontar con cada pedido, desde cuántas unidades se ve
    // «Quedan 3» y con cuántos días de anticipación avisa en el panel lo que está por vencer (farmacia)
    stock: { descontar: true, aviso: 5, avisoVence: 90 },
  };

  /* ---------- Países ----------
     Cada página trabaja con su país (negocio.pais y negocio.zona): la moneda y cómo se escribe el
     dinero, el código de teléfono, la zona horaria, el documento de identidad y las formas de pago
     que trae de entrada. Solo Venezuela usa bolívares y la tasa del BCV.
     «factor» convierte los precios de muestra de las plantillas (escritos en dólares) a la moneda del
     país, redondeados a valores de vitrina. Para sumar un país: agrégalo aquí y sus zonas horarias en
     eu_priv.zona_pais (sql/2026-12-04_paises.sql) y en supabase/functions/eu-avisos (ZONAS). */
  // digitosTel: los que tiene como mínimo un teléfono escrito como se usa en el país (para revisar que esté completo).
  // docEjemplo y docNumerico: cómo se ve el documento de identidad y si lleva solo números (para el teclado).
  // banco: ejemplo para los datos de una forma de pago en el panel.
  const pais = (id, o) => Object.assign({ id, moneda: "USD", simbolo: "$", decimales: 2, factor: 1, monedaNombre: "dólares", bcv: false, zonas: null, digitosTel: 10, docNumerico: false }, o);
  K.paises = [
    pais("VE", { nombre: "Venezuela", bandera: "🇻🇪", prefijo: "58", zona: "America/Caracas", capital: "Caracas", documento: "Cédula", docEjemplo: "12345678", docNumerico: true, ejemploTel: "0414 123 4567", bcv: true, banco: "0102 Venezuela" }),
    pais("AR", { nombre: "Argentina", bandera: "🇦🇷", moneda: "ARS", decimales: 0, factor: 1500, monedaNombre: "pesos argentinos", prefijo: "54", zona: "America/Argentina/Buenos_Aires", capital: "Buenos Aires", documento: "DNI", docEjemplo: "30123456", docNumerico: true, ejemploTel: "11 2345 6789", banco: "Banco Galicia" }),
    pais("CL", { nombre: "Chile", bandera: "🇨🇱", moneda: "CLP", decimales: 0, factor: 950, monedaNombre: "pesos chilenos", prefijo: "56", zona: "America/Santiago", capital: "Santiago", documento: "RUT", docEjemplo: "12.345.678-5", ejemploTel: "9 1234 5678", digitosTel: 9, banco: "BancoEstado" }),
    pais("CO", { nombre: "Colombia", bandera: "🇨🇴", moneda: "COP", decimales: 0, factor: 4000, monedaNombre: "pesos colombianos", prefijo: "57", zona: "America/Bogota", capital: "Bogotá", documento: "Cédula", docEjemplo: "1020304050", docNumerico: true, ejemploTel: "300 123 4567", banco: "Bancolombia" }),
    pais("EC", { nombre: "Ecuador", bandera: "🇪🇨", prefijo: "593", zona: "America/Guayaquil", capital: "Quito", documento: "Cédula", docEjemplo: "0912345678", docNumerico: true, ejemploTel: "099 123 4567", digitosTel: 9, banco: "Banco Pichincha" }),
    pais("SV", { nombre: "El Salvador", bandera: "🇸🇻", prefijo: "503", zona: "America/El_Salvador", capital: "San Salvador", documento: "DUI", docEjemplo: "01234567-8", ejemploTel: "7123 4567", digitosTel: 8, banco: "Banco Agrícola" }),
    pais("ES", { nombre: "España", bandera: "🇪🇸", moneda: "EUR", simbolo: "€", monedaNombre: "euros", prefijo: "34", zona: "Europe/Madrid", capital: "Madrid", documento: "DNI o NIE", docEjemplo: "12345678Z", ejemploTel: "612 34 56 78", digitosTel: 9, banco: "Santander",
      zonas: [["Europe/Madrid", "Península y Baleares"], ["Atlantic/Canary", "Canarias"]] }),
    pais("US", { nombre: "Estados Unidos", bandera: "🇺🇸", prefijo: "1", zona: "America/New_York", capital: "Miami", documento: "Documento de identidad", docEjemplo: "licencia o pasaporte", ejemploTel: "305 123 4567", banco: "Bank of America",
      zonas: [["America/New_York", "Este (Nueva York, Florida)"], ["America/Chicago", "Centro (Texas, Chicago)"], ["America/Denver", "Montaña (Colorado, Utah)"], ["America/Phoenix", "Arizona"],
        ["America/Los_Angeles", "Pacífico (California)"], ["America/Puerto_Rico", "Puerto Rico"], ["America/Anchorage", "Alaska"], ["Pacific/Honolulu", "Hawái"]] }),
    pais("PA", { nombre: "Panamá", bandera: "🇵🇦", prefijo: "507", zona: "America/Panama", capital: "Ciudad de Panamá", documento: "Cédula", docEjemplo: "8-123-4567", ejemploTel: "6123 4567", digitosTel: 8, banco: "Banco General" }),
  ];
  // «🇨🇴 Colombia · pesos colombianos (COP)», para los selectores de país
  K.nombrePais = (p) => { p = K.pais(p); return p.bandera + " " + p.nombre + " · " + p.monedaNombre + " (" + p.moneda + ")"; };
  K.pais = (id) => (id && typeof id === "object" ? id : K.paises.find((p) => p.id === String(id || "").toUpperCase())) || K.paises[0];
  // Zona horaria de un negocio: la que eligió, si es de su país; si no, la de su país
  K.zonaDe = (p, zona) => { p = K.pais(p); return p.zonas && p.zonas.some((z) => z[0] === zona) ? zona : p.zona; };
  // País probable de quien abre la portada o el registro, por la zona horaria de su teléfono
  K.paisPorZona = function (zona) {
    zona = String(zona || "");
    for (const p of K.paises) if (p.zona === zona || (p.zonas && p.zonas.some((z) => z[0] === zona))) return p.id;
    if (/^America\/Argentina\//.test(zona)) return "AR";
    if (zona === "America/Punta_Arenas") return "CL";
    if (zona === "Africa/Ceuta") return "ES";
    if (/^America\/(Detroit|Indiana|Kentucky|Boise|North_Dakota|Juneau|Sitka|Nome|Menominee)/.test(zona) || zona === "America/Adak") return "US";
    return "";
  };

  /* Dinero en la moneda del país: $8.50 (dólares), $8.500 (pesos), 8,50 € (euros).
     corto: sin decimales cuando el monto es entero ($8 en vez de $8.00). */
  const miles = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  K.dinero = function (n, p, corto) {
    p = K.pais(p);
    n = Number(n) || 0;
    const signo = n < 0 ? "-" : "";
    n = Math.abs(n);
    if (p.decimales === 0) return signo + p.simbolo + miles(String(Math.round(n)));
    const fijo = (Math.round(n * 100) / 100).toFixed(2);
    const sinCentavos = corto && fijo.endsWith(".00");
    if (p.moneda === "EUR") { const [a, b] = fijo.split("."); return signo + miles(a) + (sinCentavos ? "" : "," + b) + " €"; }
    return signo + p.simbolo + (sinCentavos ? fijo.slice(0, -3) : fijo);
  };
  // El número tal como se escribe para copiarlo (Pago Móvil, transferencias): 8.50, 8500
  K.montoSimple = (n, p) => { p = K.pais(p); n = Number(n) || 0; return p.decimales === 0 ? String(Math.round(n)) : p.moneda === "EUR" ? n.toFixed(2).replace(".", ",") : n.toFixed(2); };
  // Lee un monto escrito por el dueño. En pesos no hay decimales: «8.500» es ocho mil quinientos.
  K.leerDinero = function (v, p) {
    p = K.pais(p);
    let s = String(v == null ? "" : v).trim().replace(/[^\d.,-]/g, "");
    if (!s) return NaN;
    if (p.decimales === 0) {
      s = s.replace(/\./g, "");
      s = /,\d{3}$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
      const n = Number(s);
      return Number.isFinite(n) ? Math.round(n) : NaN;
    }
    // En euros el punto separa los miles: «1.200» es mil doscientos
    if (p.moneda === "EUR" && /^-?\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ""));
    const coma = s.lastIndexOf(","), punto = s.lastIndexOf(".");
    if (coma > -1 && punto > -1) s = coma > punto ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    else if (coma > -1) s = s.replace(",", ".");
    return Number(s);
  };
  // Precio de muestra (en dólares) llevado a la moneda del país y redondeado: 8.5 → $8.100 en Chile
  K.precioMuestra = function (n, p) {
    p = K.pais(p);
    n = Number(n) || 0;
    if (!n || p.factor === 1) return n;
    const x = n * p.factor;
    const paso = x < 1000 ? 10 : x < 10000 ? 100 : x < 100000 ? 500 : 1000;
    return Math.max(paso, Math.round(x / paso) * paso);
  };

  /* Teléfonos: lo que escribe la persona, con el código del país (como lo pide WhatsApp) */
  K.telefono = function (t, p) {
    p = K.pais(p);
    const s = String(t || "").trim();
    let d = s.replace(/\D+/g, "");
    if (!d) return "";
    if (p.id === "VE") return /^0[24]\d{9}$/.test(d) ? "58" + d.slice(1) : /^[24]\d{9}$/.test(d) ? "58" + d : d;
    if (d.startsWith("00")) d = d.slice(2);
    // Con + (o 00) delante ya trae su código: si es de otro país, queda como está
    if ((s.startsWith("+") || s.startsWith("00")) && !d.startsWith(p.prefijo)) return d;
    let local;
    if (d.startsWith(p.prefijo) && d.length >= p.prefijo.length + 7) local = d.slice(p.prefijo.length);
    else local = d.replace(/^0+/, "");
    if (p.id === "AR") {
      // WhatsApp en Argentina: 54 9 + código de área (sin 0) + número (sin 15)
      if (local.startsWith("9") && local.length === 11) local = local.slice(1);
      local = local.replace(/^0+/, "");
      if (local.length === 12) for (const i of [2, 3, 4]) if (local.slice(i, i + 2) === "15") { local = local.slice(0, i) + local.slice(i + 2); break; }
      return "549" + local;
    }
    return p.prefijo + local;
  };
  // ¿Está completo? (el número ya con su código, como lo da K.telefono). Uno de otro país, de 10 a 15 cifras.
  K.telefonoCompleto = function (w, p) {
    p = K.pais(p);
    w = String(w || "").replace(/\D+/g, "");
    const pre = p.id === "AR" ? "549" : p.prefijo;
    if (w.length > 15) return false;
    return w.startsWith(pre) ? w.length - pre.length >= p.digitosTel : w.length >= 10;
  };
  // Cómo se muestra un WhatsApp guardado: 0414-1234567 en Venezuela, +56 912345678 en los demás
  K.telefonoVisible = function (w) {
    w = String(w || "").replace(/\D+/g, "");
    if (!w) return "";
    if (w.startsWith("58") && w.length === 12) return "0" + w.slice(2, 5) + "-" + w.slice(5);
    const p = K.paises.slice().sort((a, b) => b.prefijo.length - a.prefijo.length).find((x) => w.startsWith(x.prefijo));
    return p ? "+" + p.prefijo + " " + w.slice(p.prefijo.length) : "+" + w;
  };

  /* Formas de pago que trae una página nueva según su país (el dueño las cambia en su panel) */
  const fp = (id, nombre, datos, nota, extra) => Object.assign({ id, nombre, datos: datos.map((d) => [d, ""]), nota: nota || "", delivery: true, local: true, bs: false }, extra || {});
  const CAPTURA = "Envía el comprobante por WhatsApp.";
  const PAGOS = {
    AR: [fp("mercadopago", "Mercado Pago", ["Alias", "CVU"], CAPTURA), fp("transferencia", "Transferencia", ["Alias o CBU", "Titular"], CAPTURA),
      fp("efectivo", "Efectivo", [], "Si necesitas cambio, dinos con cuánto pagas."), fp("tarjeta", "Tarjeta", [], "Débito o crédito en el local.", { delivery: false })],
    CL: [fp("transferencia", "Transferencia", ["Banco", "Tipo de cuenta", "Número de cuenta", "RUT", "Titular", "Correo"], CAPTURA),
      fp("efectivo", "Efectivo", [], "Si necesitas vuelto, dinos con cuánto pagas."), fp("tarjeta", "Tarjeta", [], "Débito o crédito en el local.", { delivery: false })],
    CO: [fp("nequi", "Nequi", ["Número"], CAPTURA), fp("daviplata", "Daviplata", ["Número"], CAPTURA),
      fp("transferencia", "Transferencia", ["Banco", "Tipo de cuenta", "Número de cuenta", "Titular"], CAPTURA),
      fp("efectivo", "Efectivo", [], "Si necesitas cambio, dinos con cuánto pagas."), fp("tarjeta", "Tarjeta", [], "Débito o crédito con datáfono en el local.", { delivery: false })],
    EC: [fp("transferencia", "Transferencia", ["Banco", "Tipo de cuenta", "Número de cuenta", "Cédula", "Titular"], CAPTURA), fp("deuna", "Deuna", ["Teléfono"], CAPTURA),
      fp("efectivo", "Efectivo", [], "Si necesitas cambio, dinos con cuánto pagas."), fp("tarjeta", "Tarjeta", [], "Débito o crédito en el local.", { delivery: false })],
    SV: [fp("transferencia", "Transferencia", ["Banco", "Número de cuenta", "Titular"], CAPTURA),
      fp("efectivo", "Efectivo", [], "Si necesitas cambio, dinos con cuánto pagas."), fp("tarjeta", "Tarjeta", [], "Débito o crédito en el local.", { delivery: false })],
    ES: [fp("bizum", "Bizum", ["Teléfono"], CAPTURA), fp("tarjeta", "Tarjeta", [], "Pagas con tarjeta al recibir o en el local."),
      fp("efectivo", "Efectivo", [], "Si necesitas cambio, dinos con cuánto pagas."), fp("transferencia", "Transferencia", ["IBAN", "Titular"], CAPTURA)],
    US: [fp("zelle", "Zelle", ["Correo o teléfono", "Titular"], CAPTURA), fp("cashapp", "Cash App", ["$Cashtag"], CAPTURA), fp("venmo", "Venmo", ["Usuario"], CAPTURA),
      fp("efectivo", "Efectivo", [], "Si necesitas cambio, dinos con cuánto pagas."), fp("tarjeta", "Tarjeta", [], "Débito o crédito en el local.", { delivery: false })],
    PA: [fp("yappy", "Yappy", ["Teléfono o directorio"], CAPTURA), fp("transferencia", "Transferencia (ACH)", ["Banco", "Tipo de cuenta", "Número de cuenta", "Titular"], CAPTURA),
      fp("efectivo", "Efectivo", [], "Si necesitas cambio, dinos con cuánto pagas."), fp("tarjeta", "Tarjeta", [], "Débito o crédito en el local.", { delivery: false })],
  };
  K.pagosDe = (p) => JSON.parse(JSON.stringify(PAGOS[K.pais(p).id] || K.contenidoBase.pagos));
  // «Pago Móvil, efectivo, Zelle y punto de venta» → «Transferencia, efectivo y tarjeta»
  const GENERICOS = ["efectivo", "tarjeta", "transferencia"];
  K.textoPagos = function (p) {
    const n = K.pagosDe(p).map((m, i) => (i && GENERICOS.includes(m.id) ? m.nombre.charAt(0).toLowerCase() + m.nombre.slice(1) : m.nombre));
    return n.length > 1 ? n.slice(0, -1).join(", ") + " y " + n[n.length - 1] : n.join("");
  };

  /* Textos de ayuda del panel escritos para Venezuela, llevados al país: «en dólares» pasa a «en pesos
     chilenos», «($)» al símbolo de la moneda, los montos de ejemplo ($20) a montos del país y «récipe» a
     «receta». También sirve con sus traducciones («in dollars» pasa a «in CLP»).
     Con { sinDinero: true } (textos que escribe el dueño, ya en su moneda) solo cambian las palabras:
     «desde $5.000» en Chile se queda así. */
  const RECIPE = /(\b(?:[Ee]l|[Uu]n|del|al|[Ee]ste|[Ee]se|[Ll]os)\s)?\b([Rr])écipe(s?)(\smédicos?)?\b/g;
  const FEMENINO = { el: "la", El: "La", un: "una", Un: "Una", del: "de la", al: "a la", este: "esta", Este: "Esta", ese: "esa", Ese: "Esa", los: "las", Los: "Las" };
  K.textoDelPais = function (t, p, op) {
    p = K.pais(p);
    const sinDinero = !!(op && op.sinDinero);
    if (p.id === "VE" || typeof t !== "string" || !(sinDinero ? /c[ée]dula|r[ée]cipe/i : /\$|d[óo]lar|c[ée]dula|r[ée]cipe/i).test(t)) return t;
    let x = t.replace(/\bla cédula del paciente\b/g, p.documento === "Cédula" ? "la cédula del paciente" : "el documento de identidad del paciente");
    if (!sinDinero) {
      x = x
        .replace(/Precio en \$, ej: \d+(?:[.,]\d+)?/g, "Precio, ej: " + K.montoSimple(K.precioMuestra(12.5, p), p))
        .replace(/\ben dólares\b/g, "en " + p.monedaNombre)
        .replace(/\b(in|em) (dollars|dólares|dollari)\b/g, (_, a) => a + " " + p.moneda)
        .replace(/\(\$\)/g, "(" + p.simbolo + ")")
        .replace(/\$(\d+(?:[.,]\d+)?)/g, (_, n) => K.dinero(K.precioMuestra(Number(n.replace(",", ".")), p), p, true));
    }
    // «Récipe» es la receta médica en Venezuela; en los demás países es «receta» (femenino: «el récipe
    // médico» pasa a «la receta médica»)
    return x.replace(RECIPE, (_, art, r, s, med) => (art ? (FEMENINO[art.trim()] || art.trim()) + " " : "") + r + "eceta" + s + (med ? (s ? " médicas" : " médica") : ""));
  };

  /* Los datos de muestra de una plantilla, llevados al país del negocio: precios en su moneda, sus
     formas de pago, su capital y sin bolívares. Lo que el dueño ya guardó no se toca: esto solo
     cambia los valores de fábrica que todavía no reemplazó. Venezuela queda igual. */
  const RUTAS_COMUNES = ["pedidos.delivery", "pedidos.gratisDesde", "pedidos.envio.tramos.*.precio", "promos.auto.minimo", "promos.cupones.*.minimo"];
  function rutasDinero(campos, base, out) {
    for (const f of campos || []) {
      if (!f || typeof f !== "object") continue;
      const abs = f.ruta != null ? String(f.ruta) : f.clave != null ? (base ? base + "." : "") + f.clave : null;
      if (f.tipo === "dinero" && abs) out.push(abs);
      else if (f.tipo === "pares" && f.dinero && abs) out.push(abs + ".*.1");
      else if (f.tipo === "lista" && abs) rutasDinero(f.campos, abs + ".*", out);
      else if (Array.isArray(f.campos)) rutasDinero(f.campos, base, out);
    }
    return out;
  }
  // Los montos dentro de un elemento de una lista (sus campos), con rutas relativas a ese elemento
  K.rutasDeCampos = (campos) => Array.from(new Set(rutasDinero(campos, "", [])));
  K.rutasDinero = function (plantilla) {
    if (!plantilla) return RUTAS_COMUNES.slice();
    if (!plantilla._rutasDinero) {
      const out = RUTAS_COMUNES.slice();
      (plantilla.secciones || []).forEach((s) => { rutasDinero(s.campos, "", out); (s.hojas || []).forEach((h) => rutasDinero(h.campos, "", out)); });
      plantilla._rutasDinero = Array.from(new Set(out));
    }
    return plantilla._rutasDinero;
  };
  function cambiarEn(obj, partes, fn) {
    if (obj == null || typeof obj !== "object") return;
    const [k, ...resto] = partes;
    if (k === "*") {
      if (!Array.isArray(obj)) return;
      obj.forEach((x, i) => { if (resto.length) cambiarEn(x, resto, fn); else obj[i] = fn(x); });
      return;
    }
    if (!resto.length) { if (k in obj) obj[k] = fn(obj[k]); return; }
    cambiarEn(obj[k], resto, fn);
  }
  // Pasa a la moneda del país los montos de un objeto con la forma del contenido (también sirve para
  // un producto nuevo de una lista: rutas relativas a ese elemento)
  K.escalarPrecios = function (obj, rutas, p) {
    p = K.pais(p);
    if (p.factor === 1 || !obj) return obj;
    const fn = (v) => {
      if (typeof v === "number") return K.precioMuestra(v, p);
      if (typeof v === "string" && /^\s*\d+([.,]\d+)?\s*$/.test(v)) return String(K.precioMuestra(Number(v.replace(",", ".")), p));
      return v;
    };
    rutas.forEach((r) => cambiarEn(obj, r.split("."), fn));
    return obj;
  };
  const CACHE_PAIS = {};
  K.defaultsDelPais = function (plantilla, defaults, p) {
    p = K.pais(p);
    if (p.id === "VE" || !defaults) return defaults;
    const clave = (plantilla && plantilla.id) + "|" + p.id;
    if (CACHE_PAIS[clave]) return CACHE_PAIS[clave];
    const d = JSON.parse(JSON.stringify(defaults));
    K.escalarPrecios(d, K.rutasDinero(plantilla), p);
    d.pagos = K.pagosDe(p);
    if (d.tasa) d.tasa = { valor: 0, fecha: "", auto: false };
    if (d.negocio && d.negocio.ciudad === "Caracas") d.negocio.ciudad = p.capital;
    // Textos de muestra que nombran la moneda o los pagos de Venezuela
    const textoPagos = K.textoPagos(p);
    const cambiarTextos = (o) => {
      if (Array.isArray(o)) { o.forEach((x, i) => { if (typeof x === "string") o[i] = arreglar(x); else cambiarTextos(x); }); return; }
      if (o && typeof o === "object") Object.keys(o).forEach((k) => { if (typeof o[k] === "string") o[k] = arreglar(o[k]); else cambiarTextos(o[k]); });
    };
    const arreglar = (t) => t
      .replace(/Precios en dólares/g, "Precios en " + p.monedaNombre)
      .replace(/Pago Móvil, efectivo, Zelle y punto de venta/g, textoPagos)
      .replace(/Dólares o bolívares\.\s*/g, "");
    cambiarTextos(d);
    // Lo propio de la plantilla: la panadería cambia «arequipe», «pasapalos» y «quesillo» por como se dicen en el país
    if (plantilla && typeof plantilla.alPais === "function") { try { plantilla.alPais(d, p); } catch (_) { /* quedan como en Venezuela */ } }
    CACHE_PAIS[clave] = d;
    return d;
  };
  /* El dueño cambia el país de su página: lo que sigue igual que de fábrica (precios de muestra, formas
     de pago, la ciudad, los textos que nombran la moneda) pasa al país nuevo. Lo que ya cambió se queda
     como lo dejó: sus precios no se convierten. */
  K.migrarPais = function (plantilla, contenido, de, a) {
    const base = (plantilla && plantilla.defaults) || K.contenidoBase;
    const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
    const copia = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x)));
    const pasar = (c, x, y) => {
      if (igual(c, x)) return copia(y);
      if (Array.isArray(c) && Array.isArray(x) && Array.isArray(y)) {
        return c.map((v, i) => {
          const conId = esObjeto(v) && v.id != null;
          const vx = conId ? x.find((z) => z && z.id === v.id) : x[i], vy = conId ? y.find((z) => z && z.id === v.id) : y[i];
          return vx !== undefined && vy !== undefined ? pasar(v, vx, vy) : v;
        });
      }
      if (esObjeto(c) && esObjeto(x) && esObjeto(y)) {
        const out = Object.assign({}, c);
        Object.keys(c).forEach((k) => { if (k in x && k in y) out[k] = pasar(c[k], x[k], y[k]); });
        return out;
      }
      return c;
    };
    return pasar(contenido, K.defaultsDelPais(plantilla, base, de), K.defaultsDelPais(plantilla, base, a));
  };

  /* ---------- Inventario ----------
     Cuántas unidades hay hoy de una fila de eu_stock (lo usan la página y el panel). «hoy» es el día del
     negocio en su zona horaria (AAAA-MM-DD), el mismo que usa la base de datos al registrar un pedido.
     - diario: lo que vuelve solo cada día (el pan de hoy). Si la cantidad guardada es de otro día, hoy
       hay «diario» aunque nadie haya pedido todavía.
     - vence: hasta qué día sirve (farmacia). Lo vencido no se vende: en la página cuenta como 0. */
  const FECHA_ISO = /^\d{4}-\d{2}-\d{2}/;
  const enteroStock = (x) => Math.max(0, Math.floor(Number(x) || 0));
  K.cantidadDeHoy = function (f, hoy) {
    if (!f) return 0;
    if (f.diario != null && f.diario !== "" && !(String(f.dia || "").slice(0, 10) >= hoy)) return enteroStock(f.diario);
    return enteroStock(f.cantidad);
  };
  K.vencido = (vence, hoy) => FECHA_ISO.test(String(vence || "")) && String(vence).slice(0, 10) < hoy;
  K.stockDeHoy = (f, hoy) => (f && K.vencido(f.vence, hoy) ? 0 : K.cantidadDeHoy(f, hoy));
  // Días que le faltan para vencer (0 = vence hoy, negativo = ya venció); null si no tiene fecha
  K.diasParaVencer = function (vence, hoy) {
    if (!FECHA_ISO.test(String(vence || "")) || !FECHA_ISO.test(String(hoy || ""))) return null;
    const utc = (s) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
    return Math.round((utc(String(vence)) - utc(String(hoy))) / 86400000);
  };
  // El último día del mes (mes de 1 a 12): los envases dicen «VENCE 08/2027» y sirven hasta el 31 de agosto
  K.finDeMes = (anio, mes) => new Date(Date.UTC(Number(anio), Number(mes), 0)).toISOString().slice(0, 10);
})(window.EU_CATALOGOS);
