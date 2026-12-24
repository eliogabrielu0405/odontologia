/* Arma las páginas de presentación /para/<plantilla>/index.html desde los datos de abajo.
   Uso: node tools/para.js            (todas)
        node tools/para.js burgers     (una)
   Cada página necesita en para/<plantilla>/: tutorial.mp4 (el video vertical) y portada.jpg (el
   cuadro que se ve antes de darle play). La imagen para compartir es la de la plantilla
   (/t/<plantilla>/compartir.jpg). Los estilos y el comportamiento son comunes: para/para.css y para/para.js. */
const fs = require("fs"), path = require("path");
const RAIZ = path.join(__dirname, "..");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const mmss = (t) => Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");

// Íconos de trazo (24x24, mismo grosor): se dibujan, no son emojis
const ICONOS = {
  menu: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  moto: '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l-3-7H8M15 10h3l2 4M12 6h3"/>',
  dinero: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M7 9v.01M17 15v.01"/>',
  chat: '<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/><path d="M9 11h6M9 14h4"/>',
  paleta: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-1.3-1-1.6-1-2.7 0-1 .8-1.5 1.8-1.5H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7" r="1"/>',
  agotado: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  estrella: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  grafica: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  chispa: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M17 21h4v-4M14 18v3"/>',
  capas: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  percha: '<path d="M10 5a2 2 0 1 1 2 2v2L3 16.5c-.6.5-.3 1.5.5 1.5h17c.8 0 1.1-1 .5-1.5L12 9"/>',
  etiqueta: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/>',
  fotos: '<rect x="3" y="5" width="14" height="12" rx="2"/><path d="M7 21h12a2 2 0 0 0 2-2V9"/><path d="M3 14l4-4 4 4 2-2 4 4"/>',
  caja: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  giro: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/><path d="M9 9h6l-1 6h-4z"/>',
  regla: '<rect x="2" y="8" width="20" height="8" rx="1"/><path d="M6 8v3M10 8v4M14 8v3M18 8v4"/>',
  bolsa: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3"/>',
  frasco: '<path d="M9 3h6v4H9z"/><rect x="6" y="7" width="12" height="14" rx="3"/><path d="M9 13h6"/>',
  camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
  lupa: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
  repisa: '<path d="M3 14h18M5 14v4M19 14v4"/><path d="M6 14c0-3 1.5-5 4-5s3 2 3 5M14 14l1-4h4l1 4"/>',
};
const icono = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n]}</svg>`;

// Capítulos comunes del video (los tiempos salen del armado de cada video)
const PAGINAS = {
  burgers: {
    nombre: "Burgers y perros",
    plan: "basico",
    color: { rubro: "#C40F0E", tinta: "#FFFFFF", suave: "#FFE6E1", boton: "#FDD103", botonTinta: "#1C252E" },
    titulo: "Tu menú de perros y hamburguesas, con los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para perros calientes, hamburguesas y comida rápida: menú con fotos, precios en dólares y bolívares, delivery y pago móvil. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente ve tus perros, hamburguesas y extras con fotos y precios, arma su pedido y te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Burger El Gocho",
    capitulos: [
      [3.2, "Tu cliente arma su pedido", "Elige, pone su dirección y su forma de pago"],
      [21.5, "Te llega por WhatsApp", "Con el total en dólares y en bolívares"],
      [27.6, "Cambias un precio", "O lo marcas agotado por hoy"],
      [41.4, "Le pones tus colores", "Seis temas y lo ves en vivo"],
      [54.3, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y el mostrador"],
      [63.5, "Ves tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["menu", "Tu menú por categorías", "Perros, hamburguesas, extras o las que tú quieras, con foto, lo que trae cada uno y su precio."],
      ["capas", "Una hamburguesa que se abre", "Al bajar, la hamburguesa de la portada se arma capa por capa. Si prefieres tu foto, la apagas."],
      ["moto", "Delivery, para llevar o comer aquí", "Tu cliente elige cómo lo quiere. Con delivery, te escribe la dirección y puede mandar su ubicación."],
      ["dinero", "Dólares y bolívares con la tasa del día", "Pones tus precios en dólares y los bolívares salen solos con la tasa del BCV."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Nombre, lo que pidió, el total, la dirección y cómo va a pagar: Pago Móvil, efectivo, Zelle o Binance."],
      ["agotado", "Agotado por hoy en un toque", "¿Se acabó el pan de perro? Lo apagas y tu cliente lo ve agotado hasta que lo prendas."],
      ["paleta", "Seis temas de colores", "Cartel, Parrilla, Menta, Diner, Mostaza y Humo. O los colores de tu marca."],
      ["grafica", "Tus ventas anotadas", "Cuánto vendiste hoy, en la semana y en el mes, y qué es lo que más piden."],
    ],
    dudas: [
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario: el nombre, la foto y el precio de cada producto. El video de arriba te lo muestra."],
      ["¿Mis clientes tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Puedo poner mis propias fotos?", "Sí. Cambias cada foto desde el panel con la cámara de tu teléfono. Mientras tanto la plantilla trae fotos de ejemplo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  neon: {
    nombre: "Vitrina Neón",
    plan: "basico",
    color: { rubro: "#16161A", tinta: "#F2F2F5", suave: "#FFE7CF", boton: "#FF9F43", botonTinta: "#16161A", ver: "#F2F2F5", verTinta: "#16161A" },
    titulo: "Tu ropa, gorras y zapatos en una vitrina de neón, con los pedidos a tu WhatsApp",
    descripcion: "Página de pedidos para tiendas de ropa, gorras y zapatos: pared con luz de neón, cada pieza en grande con su precio y sus tallas, envíos y pago móvil. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente ve tus piezas en repisas con luz de neón, toca una, elige su talla y te la pide por WhatsApp con su dirección y su forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Urbano Store",
    capitulos: [
      [3.2, "Tu cliente elige su talla", "Toca una pieza, la ve en grande y la agrega"],
      [20.6, "Te llega por WhatsApp", "Con la talla, el total y la dirección"],
      [27.0, "Cambias un precio", "O marcas una pieza agotada"],
      [41.0, "Cambias la luz de neón", "Siete colores y lo ves en vivo"],
      [55.4, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y el mostrador"],
      [63.2, "Ves tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["repisa", "Una pared con tres repisas iluminadas", "Gorras, zapatos y ropa colgada de un tubo, como la vitrina de tu local. Tú eliges qué va en cada repisa."],
      ["percha", "Cada pieza en grande con sus tallas", "Tu cliente toca una pieza y la ve de cerca, con sus fotos, su precio y las tallas que tienes."],
      ["agotado", "La talla que se acaba sale tachada", "Si se te acabó la 40, la marcas y tu cliente ve esa talla tachada. Las demás siguen a la venta."],
      ["lupa", "Todo tu catálogo con buscador", "Debajo de la pared va todo lo que vendes, por categorías, y tu cliente busca por nombre."],
      ["dinero", "Dólares y bolívares con la tasa del día", "Pones tus precios en dólares y los bolívares salen solos con la tasa del BCV."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Nombre, cada pieza con su talla, el total, la dirección y cómo va a pagar: Pago Móvil, efectivo, Zelle o Binance."],
      ["moto", "Envíos o retiro en tienda", "Tu cliente elige si se lo mandas o si pasa a buscarlo. Con envío, te escribe la dirección."],
      ["paleta", "Siete colores de luz", "Ámbar, cian, rosado, violeta, menta, rojo o luz blanca. Cambia el neón y el tono de la pared."],
    ],
    dudas: [
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario: el nombre, las fotos, el precio y las tallas de cada pieza. El video de arriba te lo muestra."],
      ["¿Mis fotos tienen que tener el fondo quitado?", "No hace falta. Las fotos sin fondo (PNG) flotan sobre la repisa con la luz; las que tienen fondo salen en una cajita y se ven bien igual."],
      ["¿Mis clientes tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  detodito: {
    nombre: "Detodito",
    plan: "basico",
    color: { rubro: "#D5AE7B", tinta: "#1E1A16", suave: "#F3E6D3", boton: "#1E1A16", botonTinta: "#F7F1E8", ver: "#1E1A16", verTinta: "#F7F1E8" },
    titulo: "Vende de todo un poco, con su etiqueta y su precio, y recibe los pedidos por WhatsApp",
    descripcion: "Página de pedidos para ventas de garaje, muebles, segunda mano, plantas y cosas de la casa: cada cosa con sus fotos, su etiqueta y su precio, lo vendido con su sello. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Muebles, cosas de la casa, plantas o lo que tengas: cada cosa cuelga con su etiqueta, sus fotos y su precio. Tu cliente arma su pedido y te llega por WhatsApp. Tú cambias todo desde tu teléfono.",
    ejemplo: "La Venta de Mariela",
    capitulos: [
      [3.2, "Tu cliente busca y mira", "Por categoría, con todas las fotos"],
      [24.5, "Te llega por WhatsApp", "Con el total, la dirección y el pago"],
      [30.8, "Cambias un precio", "O marcas algo como vendido"],
      [45.2, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [59.4, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y grupos"],
      [67.2, "Ves tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["etiqueta", "Cada cosa con su etiqueta colgada", "El nombre, el precio y la rebaja, como en una venta de verdad. Lo que destacas cuelga grande en la portada."],
      ["fotos", "Varias fotos por cosa", "Hasta ocho. Tu cliente las pasa con el dedo y ve el estado, las medidas y los detalles que tú escribas."],
      ["agotado", "Lo vendido sigue a la vista con su sello", "Marcas «Vendido» y la cosa queda con su sello, sin poderse pedir. Si tienes varias, dice «Agotado»."],
      ["lupa", "Categorías y buscador", "Tú pones las categorías que quieras. Tu cliente busca por nombre o por las palabras que tú le agregues, como «poltrona»."],
      ["caja", "Ventas al mayor si las haces", "Prendes «Ventas al mayor», pones la compra mínima y de a cuántas unidades se vende cada cosa."],
      ["dinero", "Dólares y bolívares con la tasa del día", "Pones tus precios en dólares y los bolívares salen solos con la tasa del BCV."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Nombre, lo que pidió, el total, la dirección y cómo va a pagar: Pago Móvil, efectivo, Zelle o Binance."],
      ["moto", "Delivery, retiro o encomienda", "Tu cliente elige si se lo llevas, si pasa a buscarlo o si se lo mandas por encomienda."],
    ],
    dudas: [
      ["¿Sirve para cualquier cosa que venda?", "Sí. Muebles, una venta de garaje, plantas, ropa usada, cosas de la casa. Tú pones las categorías y el título de tu página."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario: el nombre, las fotos y el precio de cada cosa. El video de arriba te lo muestra."],
      ["¿Mis clientes tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  boutique: {
    nombre: "Boutique",
    plan: "basico",
    color: { rubro: "#F2C3D3", tinta: "#1C1418", suave: "#FBE3EB", boton: "#111111", botonTinta: "#FFFFFF", ver: "#111111", verTinta: "#FFFFFF" },
    titulo: "Tu tienda de ropa con probador 360, y los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para tiendas de ropa: cada prenda gira en un probador 360, con sus colores y sus tallas, carrito y envíos. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu clienta gira cada prenda para verla por todos lados, elige el color y la talla, llena su carrito y te escribe con el pedido listo. Tú cambias todo desde tu teléfono.",
    ejemplo: "Lazo Boutique",
    capitulos: [
      [3.2, "Tu clienta gira la prenda", "Elige el color, la talla y la agrega"],
      [27.9, "Te llega por WhatsApp", "Con la talla, el color y el total"],
      [33.1, "Cambias un precio", "O marcas una prenda agotada"],
      [49.3, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [68.6, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y el mostrador"],
      [76.5, "Ves tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["giro", "Probador 360", "Cada prenda gira con el dedo. Si subes tus fotos se ven tus fotos; si no, la prenda se arma en 3D con la forma y los colores que elijas."],
      ["paleta", "Colores por prenda", "Tu clienta toca un color y la prenda cambia. Si un color se ve distinto, le subes sus propias fotos."],
      ["percha", "Tallas, con las agotadas tachadas", "Pones las tallas de cada prenda y marcas las que se acabaron. Si se acabaron todas, la prenda sale agotada."],
      ["regla", "Guía de tallas", "Una tabla en centímetros que tú llenas, para que tu clienta sepa cuál le queda."],
      ["lupa", "Categorías y buscador", "Vestidos, blusas, faldas o las que quieras, y un buscador por nombre o por las palabras que tú agregues."],
      ["bolsa", "Carrito y pedido por WhatsApp", "Tu clienta llena su carrito y te llega el pedido con cada prenda, su talla, su color, el total y cómo va a pagar."],
      ["moto", "Retiro, delivery o envío nacional", "Tu clienta elige cómo lo recibe. Con delivery o envío, te escribe la dirección."],
      ["dinero", "Dólares y bolívares con la tasa del día", "Pones tus precios en dólares y los bolívares salen solos con la tasa del BCV."],
    ],
    dudas: [
      ["¿Tengo que tomar fotos de cada prenda?", "No hace falta para empezar. Sin fotos, la prenda se ve en 3D con la forma, la tela y los colores que elijas. Cuando tengas tus fotos, las subes y se ven las tuyas."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario: el nombre, el precio, los colores y las tallas de cada prenda. El video de arriba te lo muestra."],
      ["¿Mis clientas tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu clienta te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  unas: {
    nombre: "Uñas",
    plan: "basico",
    citas: true,
    color: { rubro: "#0F4A45", tinta: "#FFF6F1", suave: "#FBE3D9", boton: "#F4C9B8", botonTinta: "#0F4A45", ver: "#F4C9B8", verTinta: "#0F4A45" },
    titulo: "Tu salón de uñas con citas por internet, y el aviso directo a tu WhatsApp",
    descripcion: "Página de citas para manicuristas y salones de uñas: servicios con precio y duración, horas libres, foto de inspiración y abono para apartar. Las citas te llegan a tu agenda y a tu WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu clienta elige sus servicios, ve solo las horas libres, aparta su cita y te avisa por WhatsApp. Tú ves todo en tu agenda y cambias tus servicios desde tu teléfono.",
    ejemplo: "Yelitza Nails",
    capitulos: [
      [3.2, "Tu clienta elige sus servicios", "Se suman el precio y el tiempo"],
      [12.6, "Escoge el día y la hora", "Solo ve las horas libres"],
      [19.6, "Aparta y te avisa por WhatsApp", "Con el abono, si tú lo pides"],
      [25.0, "Cambias un servicio", "El precio, el tiempo o el color"],
      [39.0, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [53.4, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y el salón"],
      [61.2, "Ves tus citas en tu agenda", "Confirmas o le escribes con un toque"],
    ],
    trae: [
      ["frasco", "Tus servicios como frascos de esmalte", "Cada servicio es un frasco en la pared, con su color, su precio y cuánto dura. El más pedido lleva su etiqueta."],
      ["calendario", "Solo las horas libres", "Pones tu horario y al reservar se suman las duraciones: tu clienta solo ve las horas donde cabe todo."],
      ["persona", "Con quién se atiende", "Si trabajan varias, tu clienta elige con quién o «quien esté libre», y la cita te llega con su nombre."],
      ["camara", "Foto de inspiración", "Tu clienta sube la foto del diseño que quiere y te llega con su cita."],
      ["dinero", "Abono para apartar, si lo pides", "Al reservar ve cuánto abonar y tus datos de Pago Móvil. Te manda la captura por WhatsApp."],
      ["chat", "El aviso llega a tu WhatsApp", "Nombre, teléfono, servicios, total, día y hora. Y en tu panel la confirmas o le recuerdas con un toque."],
      ["fotos", "Galería de diseños", "Subes tus trabajos y tu clienta marca «Quiero este» para pedirlo en su cita."],
      ["paleta", "Siete temas de colores", "Laca verde, nude, rojo cereza, lila cromo, coral, glitter y pastel. O los colores de tu marca."],
    ],
    dudas: [
      ["¿Se me pueden cruzar dos citas?", "No. Cuando una clienta aparta una hora, esa hora deja de salirle a las demás. Y tú puedes bloquear horas desde tu agenda."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario: tus servicios, sus precios y tu horario. El video de arriba te lo muestra."],
      ["¿Mis clientas tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y apartan ahí mismo. Al final les abre su WhatsApp con el aviso listo para mandártelo."],
      ["¿Cobran comisión por cita?", "No. Pagas tu plan al mes y ya. El dinero es tuyo: tu clienta te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  pizzeria: {
    nombre: "Pizzería",
    plan: "basico",
    color: { rubro: "#CA2428", tinta: "#FFFFFF", suave: "#FDE7E3", boton: "#F5C451", botonTinta: "#1C252E" },
    titulo: "Tu pizzería con su menú, «arma tu pizza» y los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para pizzerías: menú con fotos y tamaños, mitad y mitad, arma tu pizza ingrediente por ingrediente, delivery y pago móvil. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente elige sus pizzas por tamaño, pide mitad y mitad o arma la suya ingrediente por ingrediente, y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Pizzería Don Nicola",
    capitulos: [
      [3.2, "Tu cliente pide o arma su pizza", "Elige el tamaño y los ingredientes"],
      [28.5, "Te llega por WhatsApp", "Con el total en dólares y en bolívares"],
      [34.8, "Cambias un precio", "O la marcas agotada por hoy"],
      [49.0, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [63.5, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [71.3, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["menu", "Menú con fotos y tres tamaños", "Personal, mediana y familiar, cada uno con su precio. Tú pones cuánto sube cada tamaño."],
      ["capas", "Arma tu pizza", "Tu cliente toca un ingrediente y lo ve caer en la pizza. El precio se suma solo con lo que tú le pongas a cada ingrediente."],
      ["giro", "Mitad y mitad", "Dos sabores en una pizza, cada mitad con lo suyo. Le sale claro en el pedido para que no haya confusión."],
      ["chispa", "Bebidas al lado del pedido", "Antes de enviar, tu cliente ve «¿Algo para tomar?» con tus refrescos de 1 y 2 litros."],
      ["agotado", "Agotado por hoy", "Si se te acabó un ingrediente o una pizza, la marcas agotada y deja de salir hasta que la vuelvas a prender."],
      ["dinero", "Dólares y bolívares con la tasa del día", "Pones tus precios en dólares y los bolívares salen solos con la tasa del BCV."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Cada pizza con su tamaño e ingredientes, el total, la dirección y cómo va a pagar."],
      ["moto", "Delivery, para llevar o comer aquí", "Tu cliente elige cómo lo quiere. Con delivery, te escribe la dirección y puede mandar su ubicación."],
    ],
    dudas: [
      ["¿Puedo cambiar las pizzas y los ingredientes?", "Sí. Desde tu panel agregas, quitas o cambias pizzas, ingredientes, masas y bebidas, con sus fotos y precios."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Mis clientes tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  arepera: {
    nombre: "Arma tu arepa",
    plan: "basico",
    color: { rubro: "#297C44", tinta: "#FFFFFF", suave: "#FFF7DD", boton: "#FFC63F", botonTinta: "#1C130B" },
    titulo: "Tu arepera donde el cliente arma su arepa, con los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para areperas: el cliente arma su arepa relleno por relleno, suma bebidas y te llega el pedido por WhatsApp con la dirección y el pago. Pruébala 15 días gratis.",
    sub: "Tu cliente toca los rellenos y los ve caer en la arepa, la agrega a su pedido con sus bebidas y te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Arepera La Sabrosa",
    capitulos: [
      [3.2, "Tu cliente arma su arepa", "Relleno por relleno, y suma su bebida"],
      [25.7, "Te llega por WhatsApp", "Cada arepa con sus rellenos y el total"],
      [31.9, "Cambias un relleno", "O lo marcas agotado por hoy"],
      [47.3, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [61.9, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [69.7, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["capas", "La arepa se arma en vivo", "Cada relleno que toca tu cliente cae sobre la arepa. Puede pedir varias, cada una a su gusto."],
      ["menu", "Tus tipos de relleno", "Carnes, quesos, otros y extras, con cuántos van incluidos en el precio base y cuánto suma cada uno de más."],
      ["dinero", "El precio se calcula solo", "Pones el precio base y lo que cuesta cada relleno extra. Los bolívares salen con la tasa del BCV."],
      ["chispa", "Bebidas en su pestaña", "Refrescos, jugos o lo que vendas, con sus tamaños. Se suman al pedido con un toque."],
      ["agotado", "Agotado por hoy", "Si se te acabó el pernil, lo marcas agotado y deja de salir hasta que lo vuelvas a prender."],
      ["estrella", "No solo arepas", "Tú le cambias el nombre: cachapas, empanadas, sándwiches o lo que tu cliente arme."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Cada arepa con sus rellenos, las bebidas, el total, la dirección y cómo va a pagar."],
      ["moto", "Delivery, para llevar o comer aquí", "Tu cliente elige cómo lo quiere. Con delivery, te escribe la dirección y puede mandar su ubicación."],
    ],
    dudas: [
      ["¿Puedo cambiar los rellenos?", "Sí. Desde tu panel agregas, quitas o cambias rellenos y bebidas, con sus fotos. Si quieres, eliges las fotos de la plantilla."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Mis clientes tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  licoreria: {
    nombre: "Licorería",
    plan: "premium",
    color: { rubro: "#0F0B09", tinta: "#F6EBDD", suave: "#F6EBDD", boton: "#D9A441", botonTinta: "#0F0B09", ver: "#D9A441", verTinta: "#0F0B09" },
    titulo: "Tu licorería con combos, botellas por tamaño y los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para licorerías: combos para la fiesta, cervezas, rones y whisky por presentación, buscador y aviso de mayoría de edad. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente busca su botella, elige el tamaño y cuántas, suma un combo con hielo y refrescos, y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Licorería El Brindis",
    capitulos: [
      [3.2, "Tu cliente busca y arma su pedido", "Botellas por tamaño y combos"],
      [27.6, "Te llega por WhatsApp", "Con un código, el total y el pago"],
      [33.4, "Cambias un precio", "O lo marcas agotado por hoy"],
      [47.4, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [61.8, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y grupos"],
      [69.7, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["frasco", "Cada botella con sus presentaciones", "0,75 L, 1 L, six pack o caja de 24, cada una con su precio. Tu cliente elige el tamaño y cuántas."],
      ["bolsa", "Combos para la fiesta", "Arma combos con ron, refrescos y hielo, o cervezas y maní, con su precio y su foto."],
      ["estrella", "Lo más vendido arriba", "Eliges qué sale en la fila de «Lo más vendido» al abrir tu página."],
      ["lupa", "Buscador y categorías", "Tu cliente escribe «ron» o toca Cervezas, Whisky o Hielo y encuentra todo al momento."],
      ["chispa", "«No te olvides» dentro del pedido", "Antes de enviar le sugieres hielo, refrescos o vasos. Tú eliges qué sugerir."],
      ["persona", "Aviso de mayoría de edad", "La primera vez que alguien abre tu página le pregunta si es mayor de edad."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Con un código, cada producto con su tamaño, el total, la dirección y cómo va a pagar."],
      ["moto", "Delivery o para llevar", "Tu cliente elige cómo lo quiere. Con delivery, te escribe la dirección y puede mandar su ubicación."],
    ],
    dudas: [
      ["¿Esta plantilla es del plan Pro?", "Sí. La Licorería viene con el plan Pro. Durante la prueba gratis la puedes usar completa."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Mis clientes tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  bodegon: {
    nombre: "Bodegón",
    plan: "basico",
    color: { rubro: "#D52B1E", tinta: "#FFFFFF", suave: "#FFF4D6", boton: "#FFD23F", botonTinta: "#1E1A16" },
    titulo: "Tu bodegón con sus anaqueles, ofertas y los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para bodegones y abastos: productos por pasillo con su precio en dólares y bolívares, ofertas de la semana, tamaños y delivery gratis desde un monto. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente recorre tus pasillos, agrega lo que necesita con un toque y elige el tamaño, y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Bodegón La Esquina",
    capitulos: [
      [3.2, "Tu cliente hace su mercado", "Por pasillo, con su precio y su tamaño"],
      [24.8, "Te llega por WhatsApp", "Con un código, el total y el pago"],
      [31.2, "Cambias un precio", "O lo marcas agotado por hoy"],
      [45.1, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [59.4, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y grupos"],
      [67.2, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["repisa", "Tus pasillos como anaqueles", "Víveres, charcutería, lácteos, bebidas, limpieza… Tú pones los pasillos y lo que hay en cada uno."],
      ["etiqueta", "Ofertas de la semana", "Pones el precio de antes y el de ahora, y la oferta sale arriba con su descuento."],
      ["regla", "Tamaños y kilos", "1 kg, 500 g, 250 g o paquete, cada uno con su precio. Tu cliente elige el que quiere."],
      ["moto", "Delivery gratis desde un monto", "Tú pones desde cuánto es gratis y la página le avisa a tu cliente cuánto le falta."],
      ["lupa", "Buscador", "Tu cliente escribe «harina» o «café» y lo encuentra sin recorrer todo."],
      ["agotado", "Agotado por hoy", "Si se te acabó algo, lo marcas agotado y deja de salir hasta que lo vuelvas a prender."],
      ["dinero", "Dólares y bolívares con la tasa del día", "Pones tus precios en dólares y los bolívares salen solos con la tasa del BCV."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Con un código, cada producto con su tamaño, el total, la dirección, cómo va a pagar y lo que no encontró en la lista."],
    ],
    dudas: [
      ["¿Puedo poner todos mis productos?", "Sí. Desde tu panel agregas tus productos con su pasillo, su precio y sus tamaños. La foto es opcional."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Mis clientes tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  delicias: {
    nombre: "Delicias",
    plan: "premium",
    color: { rubro: "#C8141C", tinta: "#FFFFFF", suave: "#FFF1E0", boton: "#FFC20F", botonTinta: "#3A0709" },
    titulo: "Tu comida rápida con un menú moderno y los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para comida rápida: menú con fotos, «Lo más pedido», opciones y adicionales, cupones, delivery y pago móvil. Los pedidos te llegan por WhatsApp. Plantilla del plan Pro. Pruébala 15 días gratis.",
    sub: "Tu cliente busca en tu menú, elige la carne o el pollo, le suma adicionales y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Delicias El Rincón",
    capitulos: [
      [3.2, "Tu cliente elige y le suma adicionales", "Carne, pollo o mixto, hasta triple porción"],
      [29.8, "Te llega por WhatsApp", "Con el total en dólares y en bolívares"],
      [35.7, "Cambias un precio", "O lo marcas agotado por hoy"],
      [49.7, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [64.2, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [72.0, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["menu", "Menú con fotos y buscador", "Categorías fijas arriba, una franja con foto por categoría y un buscador para encontrar cualquier cosa rápido."],
      ["estrella", "«Lo más pedido» en carrusel", "Tú eliges qué sale ahí. Es lo primero que ve tu cliente al entrar."],
      ["capas", "Opciones y adicionales", "Carne, pollo o mixto para elegir, y adicionales como queso extra o tocineta, hasta triple porción."],
      ["chispa", "«Te puede gustar» en el pedido", "Antes de enviar le sugiere papas, bebidas o postres que tú marques."],
      ["etiqueta", "Cupones de descuento", "Creas un código y tu cliente lo escribe en el pedido. El descuento sale en el total."],
      ["giro", "«¿Lo mismo de la última vez?»", "Tu cliente de siempre repite su pedido de un toque."],
      ["moto", "Delivery por distancia", "Tu cliente elige delivery, para llevar o comer aquí, y te escribe su dirección o manda su ubicación."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Cada producto con sus opciones, el total en dólares y bolívares, la dirección y cómo va a pagar."],
    ],
    dudas: [
      ["¿Esta plantilla es del plan Pro?", "Sí. Delicias es del plan Pro ($15 al mes). Igual la pruebas 15 días gratis y después eliges tu plan."],
      ["¿Puedo cambiar el menú y los precios?", "Sí. Desde tu panel agregas, quitas o cambias productos, categorías, opciones y adicionales, con sus fotos y precios."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  helados: {
    nombre: "Heladería",
    plan: "basico",
    color: { rubro: "#C2185B", tinta: "#FFFFFF", suave: "#FFEFF5", boton: "#FFD23F", botonTinta: "#4A1238" },
    titulo: "Tu heladería al detal y al mayor, con los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para heladerías y distribuidores de helados: precio al detal y por caja al mayor, sabores, toppings y pedido mínimo. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente elige si compra al detal o al mayor, escoge sus sabores y toppings, y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Heladería La Nevada",
    capitulos: [
      [3.2, "Tu cliente elige al detal o al mayor", "Sabores, toppings y cajas"],
      [29.2, "Te llega por WhatsApp", "Con el total en dólares y en bolívares"],
      [35.1, "Cambias un precio", "O lo marcas agotado por hoy"],
      [49.2, "Le pones tus colores", "Seis temas y lo ves en vivo"],
      [63.7, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [71.5, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["giro", "Al detal y al mayor", "Arriba, tu cliente elige cómo compra. Al detal ve el precio por unidad; al mayor, el precio por caja."],
      ["caja", "Precio por caja", "«Caja de 24» con lo que sale cada unidad. Pones cuántas trae cada caja."],
      ["frasco", "Sabores para elegir", "Fresa, chocolate, coco… tu cliente elige el suyo en cada producto."],
      ["capas", "Toppings", "Al detal le suma toppings, con doble o triple porción. Al mayor no salen."],
      ["dinero", "Pedido mínimo al mayor", "La página le dice cuánto le falta y no deja enviar hasta llegar al mínimo que tú pongas."],
      ["estrella", "«Los favoritos» en carrusel", "Tú eliges qué sale ahí, y en el pedido le sugiere «Llévate también»."],
      ["agotado", "Agotado por hoy", "Si se te acabó un sabor, lo marcas agotado y deja de salir hasta que lo vuelvas a prender."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Dice si es al detal o al mayor, cada producto con su sabor o su caja, el total y la dirección."],
    ],
    dudas: [
      ["¿Puedo vender solo al detal?", "Sí. En tu panel apagas «Ventas al mayor» y la página queda solo al detal. También puedes tener productos que solo se venden al mayor."],
      ["¿Puedo cambiar los sabores y los precios?", "Sí. Desde tu panel cambias productos, sabores, toppings y los dos precios, con sus fotos."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  restaurante: {
    nombre: "Restaurante",
    plan: "basico",
    color: { rubro: "#15110E", tinta: "#F6EBDD", suave: "#FBEDE2", boton: "#F0A35E", botonTinta: "#15110E", ver: "#F0A35E", verTinta: "#15110E" },
    titulo: "Tu restaurante con sus platos insignia girando en la mesa y los pedidos a tu WhatsApp",
    descripcion: "Página de pedidos para restaurantes: tus platos insignia en una mesa que gira, especiales de la casa, carta con buscador, delivery y pago móvil. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente ve tus platos insignia pasar en una mesa que gira, busca en tu carta y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Restaurante La Brasa",
    capitulos: [
      [3.2, "Tu cliente ve tus platos y pide", "La mesa gira con tus platos insignia"],
      [25.4, "Te llega por WhatsApp", "Con el total en bolívares y en dólares"],
      [30.5, "Cambias un precio", "O marcas un plato agotado por hoy"],
      [44.6, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [59.1, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [67.0, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["giro", "La mesa con tus platos insignia", "Al bajar, tus platos pasan uno por uno en una mesa vista desde arriba, con sus ingredientes y el botón «Pedir plato»."],
      ["estrella", "Especiales de la casa", "Un carrusel con lo que quieres que pidan hoy."],
      ["lupa", "Carta con buscador", "Filtros por categoría y un buscador que encuentra «champiñón» aunque lo escriban sin tilde."],
      ["dinero", "Bolívares y dólares con la tasa del día", "Los precios salen en bolívares con la referencia en dólares. Con un toque tu cliente ve todo en dólares."],
      ["etiqueta", "Etiquetas en cada plato", "«Nuevo», «Picante», «Para dos»: una pastilla junto al nombre."],
      ["agotado", "Agotado por hoy", "Si se te acabó un plato, lo marcas agotado y deja de salir hasta que lo vuelvas a prender."],
      ["moto", "Delivery, para llevar o comer aquí", "Tu cliente elige cómo lo quiere. Con delivery, te escribe la dirección y puede mandar su ubicación."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Cada plato con su cantidad, el total, la dirección y cómo va a pagar."],
    ],
    dudas: [
      ["¿Puedo quitar la mesa que gira?", "Sí. En tu panel la apagas y la página empieza con una portada sencilla. También eliges qué platos salen en la mesa."],
      ["¿Puedo cambiar la carta y los precios?", "Sí. Desde tu panel agregas, quitas o cambias platos y categorías, con sus fotos y precios."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  sushi: {
    nombre: "Sushi bar",
    plan: "basico",
    color: { rubro: "#16100F", tinta: "#FBEFF1", suave: "#FDECEF", boton: "#D01D34", botonTinta: "#FFFFFF", ver: "#F9C6D3", verTinta: "#16100F" },
    titulo: "Tu sushi bar con su menú de rolls y bandejas, y los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para sushi: rolls, nigiri, sashimi y bandejas para compartir, con fotos, delivery y pago móvil. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente pasa por tus rolls, bandejas y bebidas, arma su pedido y te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Sushi Kenji",
    capitulos: [
      [3.2, "Tu cliente elige sus rolls", "Y suma una bandeja y su bebida"],
      [24.3, "Te llega por WhatsApp", "Con el total en dólares y en bolívares"],
      [30.5, "Cambias un precio", "O marcas un plato agotado por hoy"],
      [44.5, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [59.0, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [66.8, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["menu", "Menú por pestañas", "Rolls, nigiri, sashimi, bandejas y bebidas, cada pestaña con su nombre y su kanji."],
      ["fotos", "Platos con foto", "Cada plato con su foto, su descripción y su precio. Si no tiene foto, sale su kanji."],
      ["etiqueta", "«De la casa» y «Favorito»", "Una etiqueta en los platos que quieres que pidan."],
      ["giro", "Mesa con tus platos insignia", "Opcional: prendes en Apariencia una mesa de laca negra que gira con tus mejores platos."],
      ["estrella", "Portada con tu sello", "Tu nombre con letras japonesas en vertical y un sello, o tu logo si lo subes."],
      ["agotado", "Agotado hoy", "Si se te acabó el salmón, marcas los platos agotados y dejan de salir hasta que los vuelvas a prender."],
      ["moto", "Delivery o retiro", "Tu cliente elige cómo lo quiere y te escribe su dirección. Puede usar un cupón si tú tienes."],
      ["chat", "El pedido llega ordenado a tu WhatsApp", "Cada plato con su cantidad, el total, la dirección y cómo va a pagar."],
    ],
    dudas: [
      ["¿Puedo cambiar el menú y los precios?", "Sí. Desde tu panel agregas, quitas o cambias platos y pestañas, con sus fotos y precios."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Mis clientes tienen que instalar algo?", "No. Abren tu enlace desde WhatsApp o Instagram y piden ahí mismo. El pedido les abre su WhatsApp con el mensaje listo para mandártelo."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  panaderia: {
    nombre: "Panadería",
    plan: "basico",
    color: { rubro: "#8A4B22", tinta: "#FFFFFF", suave: "#FBF0E2", boton: "#F2C14E", botonTinta: "#3A1F0E" },
    titulo: "Tu panadería con tortas por encargo y los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para panaderías y pastelerías: pan del día por presentación, arma tu torta con mensaje, encargos con abono y letrero de pan caliente. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente pide su pan, arma su torta con el mensaje que quiera, elige el día de entrega y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Panadería La Espiga",
    capitulos: [
      [3.2, "Tu cliente pide su pan y arma su torta", "Con mensaje, día y hora de entrega"],
      [32.2, "Te llega por WhatsApp", "Con el total y el abono del encargo"],
      [38.5, "Cambias un precio", "O lo marcas «Se acabó por hoy»"],
      [52.5, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [67.0, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [74.8, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["repisa", "Pan del día por presentación", "Unidad, bolsa de 6, media docena: cada presentación con su precio, y tu cliente elige."],
      ["capas", "Arma tu torta", "Tamaño, bizcocho, relleno, cubierta y decoración. La ve dibujada mientras la arma, con el precio al instante."],
      ["chat", "Mensaje sobre la torta", "«Feliz cumpleaños, Ana»: tu cliente lo escribe y te llega en el pedido."],
      ["calendario", "Encargos con día y hora", "Tu cliente elige cuándo lo quiere, con la anticipación que tú pongas."],
      ["dinero", "Abono para apartar", "Si el pedido lleva algo encargado, la página muestra el abono y lo que falta al recibir."],
      ["chispa", "Letrero «Pan caliente»", "Pones las horas de tus hornadas y el letrero se enciende cuando sale el pan."],
      ["persona", "Calculadora de fiestas", "«¿Cuántos invitados?» y la página recomienda la torta y cuántos pasapalos pedir."],
      ["agotado", "«Se acabó por hoy»", "Lo que se te acabó deja de salir, y al otro día vuelve solo si así lo dejas."],
    ],
    dudas: [
      ["¿Puedo apagar las tortas o las fiestas?", "Sí. En tu panel apagas «Recibir encargos de tortas» o «Fiestas» y esa parte desaparece de tu página."],
      ["¿Puedo cambiar los panes y los precios?", "Sí. Desde tu panel cambias productos, presentaciones, tamaños de torta, sabores y rellenos, con sus precios."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  agropecuaria: {
    nombre: "Agropecuaria",
    plan: "basico",
    color: { rubro: "#2E6B3F", tinta: "#FFFFFF", suave: "#EAF2E3", boton: "#F2B705", botonTinta: "#1F2A14" },
    titulo: "Tu agropecuaria con sus productos por presentación y los pedidos directo a tu WhatsApp",
    descripcion: "Página de pedidos para agropecuarias: alimento animal, semillas, fertilizantes, herramientas y veterinaria por presentación, con buscador y la hora de cierre. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente ve si estás abierto, busca por sección o por nombre, agrega sus sacos y herramientas, y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Agropecuaria El Samán",
    capitulos: [
      [3.2, "Tu cliente agrega lo que necesita", "Sacos, semillas y herramientas"],
      [25.4, "Te llega por WhatsApp", "Con la presentación de cada producto y el total"],
      [31.7, "Cambias un precio", "O lo marcas agotado"],
      [45.8, "Le pones tus colores", "Siete temas y lo ves en vivo"],
      [60.1, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [67.9, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["caja", "Productos por presentación", "Saco de 40 kg, kilo, rollo de 25 m: cada producto dice cómo se vende, con su precio en dólares y bolívares."],
      ["calendario", "La hora de cierre a la vista", "«Abierto hasta las 5 pm», «Cierra en 30 min» o «Cerrado, abre mañana a las 7 am». Igual pueden dejarte el pedido."],
      ["estrella", "Lo más vendido", "Los productos que tú marques salen primero, para que los pidan de un toque."],
      ["lupa", "Buscador y secciones", "Alimento animal, semillas, fertilizantes, herramientas, veterinaria… y un buscador que encuentra por nombre o presentación."],
      ["fotos", "Ficha de cada producto", "Al tocarlo ve la foto grande, la descripción y puede preguntarte por WhatsApp."],
      ["chat", "«¿No encuentras lo que buscas?»", "Tu cliente te escribe lo que necesita y le dices si lo tienes o si te llega."],
      ["agotado", "Agotado", "Lo que se te acabó se ve en gris y no se puede pedir hasta que lo vuelvas a prender."],
      ["moto", "Delivery o paso a buscarlo", "Tu cliente elige cómo lo quiere. Pones un aviso como «Llevamos a fincas cercanas»."],
    ],
    dudas: [
      ["¿Puedo cambiar los productos y los precios?", "Sí. Desde tu panel agregas, quitas o cambias productos y secciones, con su presentación, foto y precio."],
      ["¿Puedo poner la foto de mi negocio arriba?", "Sí. En Apariencia cambias la foto del banner y el aviso de la franja."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
  tecnologia: {
    nombre: "Tecnología",
    plan: "basico",
    color: { rubro: "#0A1220", tinta: "#F4F7FC", suave: "#FFF6D6", boton: "#FFC81E", botonTinta: "#0A1220", ver: "#FFC81E", verTinta: "#0A1220" },
    titulo: "Tu tienda de celulares con color, capacidad y servicio técnico, y los pedidos a tu WhatsApp",
    descripcion: "Página de pedidos para tiendas de celulares: marcas, equipos con color y capacidad, accesorios, servicio técnico y usados como parte de pago. Los pedidos te llegan por WhatsApp. Pruébala 15 días gratis.",
    sub: "Tu cliente toca su marca, elige el color y la capacidad, suma sus accesorios y el pedido te llega por WhatsApp con la dirección y la forma de pago. Tú cambias todo desde tu teléfono.",
    ejemplo: "Celulares Punto Tech",
    capitulos: [
      [3.2, "Tu cliente elige su teléfono", "Por marca, color y capacidad"],
      [31.5, "Te llega por WhatsApp", "Con el color, la capacidad y el total"],
      [37.7, "Cambias un precio", "O lo marcas agotado por hoy"],
      [53.4, "Le pones tus colores", "Seis temas y lo ves en vivo"],
      [67.8, "Compartes tu enlace y tu QR", "Para tus estados, Instagram y volantes"],
      [75.7, "Ves tus pedidos y tus ventas", "Del día, la semana y el mes"],
    ],
    trae: [
      ["giro", "Las marcas que ruedan", "Samsung, iPhone, Xiaomi… Tu cliente toca la suya y ve solo lo que le sirve a su teléfono."],
      ["paleta", "Color y capacidad", "Elige el color y el teléfono se pinta de ese color. Cada capacidad con su precio y su stock."],
      ["etiqueta", "Nuevo, usado y garantía", "Cada equipo dice su condición, cómo está la batería y cuántos meses de garantía tiene."],
      ["capas", "Accesorios", "Forros, vidrios, cargadores y audífonos, con «Sirve para todas» o para su marca."],
      ["chat", "Servicio técnico", "Una orden por WhatsApp para reparar, cotizar o buscar algo que no ve en la página."],
      ["dinero", "Su usado como parte de pago", "Tu cliente te cuenta su equipo y cómo está, y tú le dices cuánto le das. Lo puedes apagar."],
      ["chispa", "Banner de promoción", "Un aviso arriba con tu oferta y un botón. Lo cambias o lo apagas en Apariencia."],
      ["moto", "Delivery o retiro", "Tu cliente elige cómo lo quiere. El pedido dice para qué teléfono son los accesorios."],
    ],
    dudas: [
      ["¿Puedo poner los logos de las marcas?", "Sí, si tienes permiso para usarlos. Si no, la marca sale con su inicial en un cuadro del color que tú elijas."],
      ["¿Puedo cambiar los equipos y los precios?", "Sí. Desde tu panel cambias marcas, equipos, capacidades, colores y accesorios, con sus precios."],
      ["¿Necesito saber de computación?", "No. Todo se cambia desde tu teléfono, como llenar un formulario. El video de arriba te lo muestra."],
      ["¿Cobran comisión por pedido?", "No. Pagas tu plan al mes y ya. Los pedidos y el dinero son tuyos: tu cliente te paga directo a ti."],
      ["¿Qué pasa cuando termina la prueba?", "Eliges tu plan en el panel y reportas tu pago. Si no sigues, tu página se pausa; no te cobramos nada solo."],
    ],
  },
};

function pagina(id, d) {
  const url = "https://www.tiendo.store/para/" + id + "/";
  const reg = "/registro/?plantilla=" + id;
  const caps = d.capitulos.map(([t, b, s]) =>
    `<li><button type="button" data-t="${t}"><time>${mmss(t)}</time><span class="pa-cap-txt"><b>${esc(b)}</b><span>${esc(s)}</span></span></button></li>`).join("\n          ");
  const trae = d.trae.map(([ic, b, p]) => `<li>${icono(ic)}<div><b>${esc(b)}</b><p>${esc(p)}</p></div></li>`).join("\n          ");
  const dudas = d.dudas.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n        ");
  const c = d.color, cit = !!d.citas;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="${c.rubro}">
<title>Plantilla ${esc(d.nombre)} | Tiendo</title>
<meta name="description" content="${esc(d.descripcion)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tiendo">
<meta property="og:title" content="Plantilla ${esc(d.nombre)}: ${cit ? "citas por WhatsApp" : "pedidos directo a tu WhatsApp"}">
<meta property="og:description" content="${esc(d.descripcion)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="https://www.tiendo.store/t/${id}/compartir.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/icono-192.png" type="image/png" sizes="192x192">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/img/icono-192.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Bricolage+Grotesque:opsz,wght@12..96,700;12..96,800&display=swap">
<link rel="stylesheet" href="/core/panel.css">
<link rel="stylesheet" href="/para/para.css">
<style>:root { --rubro: ${c.rubro}; --rubro-tinta: ${c.tinta}; --rubro-suave: ${c.suave}; --rubro-boton: ${c.boton}; --rubro-boton-tinta: ${c.botonTinta};${c.ver ? ` --rubro-ver: ${c.ver}; --rubro-ver-tinta: ${c.verTinta};` : ""} }</style>
</head>
<!-- Hecho con tools/para.js: los cambios van allá, no aquí -->
<body class="pnl" data-plantilla="${id}">
<div class="pa-franja">
  <div class="pa">
    <header class="pa-cab">
      <a class="marca-eu" href="/"><img src="/img/favicon.svg" alt="" width="34" height="34">Tiendo</a>
      <a class="btn" href="/panel/">Entrar a mi panel</a>
    </header>
    <section class="pa-hero">
      <div>
        <h1>${esc(d.titulo)}</h1>
        <p class="sub">${esc(d.sub)}</p>
        <div class="pa-acciones">
          <a class="btn btn-rubro btn-grande" href="${reg}" data-crear>Crear mi página gratis</a>
          <a class="btn btn-claro btn-grande" href="#video">Ver cómo funciona</a>
        </div>
        <p class="pa-nota"><span data-dias>15</span> días gratis, sin tarjeta.</p>
        <form class="pa-nombre" id="pa-nombre">
          <label for="pa-nombre-campo">Mírala con el nombre de tu negocio</label>
          <div class="pa-nombre-fila">
            <input id="pa-nombre-campo" name="nombre" maxlength="40" autocomplete="organization" placeholder="Ej: ${esc(d.ejemplo)}" enterkeyhint="go">
            <button class="btn" type="submit">Ver</button>
          </div>
        </form>
      </div>
      <div class="pa-tel">
        <div class="pa-marco">
          <div class="pa-pantalla">
            <img id="pa-demo-foto" src="/t/${id}/vista.webp" alt="La plantilla ${esc(d.nombre)} en un teléfono" width="390" height="600">
            <iframe id="pa-demo" class="cargando" title="Demo de la plantilla ${esc(d.nombre)}" hidden></iframe>
          </div>
        </div>
        <p class="pa-tel-pie">Es la página de verdad: tócala y ${cit ? "aparta una cita" : "haz un pedido"} de prueba. <a id="pa-abrir" href="/t/${id}/" target="_blank" rel="noopener">Abrirla completa</a></p>
      </div>
    </section>
  </div>
</div>

<main class="pa">
  <section class="pa-bloque pa-mesa-inicio" id="video">
    <h2>Mírala funcionando, de principio a fin</h2>
    <p class="pa-intro">Lo que ve tu cliente cuando pide y lo que haces tú desde el panel. Toca un momento para ir directo a él.</p>
    <div class="pa-video">
      <div class="pa-video-marco">
        <video id="pa-video" controls playsinline preload="none" poster="/para/${id}/portada.jpg" width="1080" height="1920">
          <source src="/para/${id}/tutorial.mp4" type="video/mp4">
        </video>
      </div>
      <ol class="pa-capitulos">
          ${caps}
      </ol>
    </div>
  </section>

  <section class="pa-bloque">
    <h2>Lo que trae tu plantilla</h2>
    <div class="pa-hoja">
      <ul class="pa-trae">
          ${trae}
      </ul>
    </div>
  </section>

  <section class="pa-bloque">
    <h2>La pones a andar hoy mismo</h2>
    <ol class="pa-pasos">
      <li><div><b>Te registras</b><p>Con el nombre de tu negocio y tu WhatsApp. Tu página queda en línea al momento, con ${cit ? "servicios" : "productos"} de ejemplo.</p></div></li>
      <li><div><b>Pones lo tuyo</b><p>${cit ? "Cambias tus servicios, tus precios y tu horario" : "Cambias los productos, las fotos y los precios"} desde tu panel, en el teléfono.</p></div></li>
      <li><div><b>Compartes tu enlace</b><p>En tus estados, en Instagram y en tus grupos. ${cit ? "Las citas te empiezan a llegar a tu agenda y a tu WhatsApp." : "Los pedidos te empiezan a llegar por WhatsApp."}</p></div></li>
    </ol>
  </section>

  <section class="pa-bloque">
    <div class="pa-precio">
      <div>
        <h3><span class="pa-gratis"><span data-dias>15</span> días gratis.</span> Después, un pago al mes.</h3>
        <p style="margin-top:12px">Sin tarjeta para empezar y sin comisión por ${cit ? "cita" : "pedido"}. Pagas por Pago Móvil, Zelle, Binance o tarjeta.</p>
      </div>
      <div class="pa-precio-planes">
        <div class="pa-plan${d.plan === "basico" ? " tuyo" : ""}"><div><b>Básico</b><small>${d.plan === "basico" ? "Incluye esta plantilla" : "Una página con su enlace"}</small></div><strong><span data-precio="basico">$10</span> <span class="pa-unidad">al mes</span></strong></div>
        <div class="pa-plan${d.plan === "premium" ? " tuyo" : ""}"><div><b>Pro</b><small>Todas las plantillas, más páginas y sin «Hecho con Tiendo»</small></div><strong><span data-precio="premium">$15</span> <span class="pa-unidad">al mes</span></strong></div>
        <a class="btn btn-rubro btn-grande" href="${reg}" data-crear style="margin-top:8px">Empezar mi prueba gratis</a>
      </div>
    </div>
  </section>

  <section class="pa-bloque">
    <h2>Lo que más nos preguntan</h2>
    <div class="pa-dudas">
        ${dudas}
    </div>
  </section>
</main>

<section class="pa-cierre">
  <div class="pa">
    <h2>Tu página de ${esc(d.nombre.toLowerCase())} puede estar lista hoy</h2>
    <p>Te registras en un par de minutos y la pruebas <span data-dias>15</span> días sin pagar nada.</p>
    <div class="pa-acciones">
      <a class="btn btn-rubro btn-grande" href="${reg}" data-crear>Crear mi página gratis</a>
      <a class="btn btn-claro btn-grande" href="/#plantillas">Ver otras plantillas</a>
    </div>
  </div>
</section>
<footer class="pa pa-pie">
  <span>Tiendo, páginas de pedidos y citas por WhatsApp.</span>
  <nav><a href="/">Inicio</a><a href="/terminos/">Términos</a><a href="/privacidad/">Privacidad</a></nav>
</footer>
<script src="/core/config.js"></script>
<script src="/core/planes.js"></script>
<script src="/para/para.js"></script>
</body>
</html>
`;
}

const pedidas = process.argv.slice(2);
if (require.main === module) for (const [id, d] of Object.entries(PAGINAS)) {
  if (pedidas.length && !pedidas.includes(id)) continue;
  const dir = path.join(RAIZ, "para", id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), pagina(id, d));
  const faltan = ["tutorial.mp4", "portada.jpg"].filter((f) => !fs.existsSync(path.join(dir, f)));
  console.log("para/" + id + "/index.html" + (faltan.length ? "  (falta: " + faltan.join(", ") + ")" : ""));
}
module.exports = { PAGINAS };
