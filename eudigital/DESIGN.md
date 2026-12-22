---
name: Tiendo (plantillas de belleza)
description: Páginas para negocios de Venezuela; cada plantilla es su propio mundo y las de belleza comparten un motor de reservas.
colors:
  maquillaje-pared: "#2A1424"
  maquillaje-pared-2: "#3A1A30"
  maquillaje-mesa: "#3B1B31"
  maquillaje-marco: "#1B0B16"
  maquillaje-marfil: "#F8EDE4"
  maquillaje-marfil-2: "#DCC7D1"
  maquillaje-oro: "#C9A25C"
  maquillaje-oro-hondo: "#DDBB78"
  maquillaje-rosa: "#E8B4B8"
  maquillaje-bombillo: "#FFD9A0"
  unas-pared: "#0F4A45"
  unas-pared-honda: "#0A3532"
  unas-pared-2: "#13554F"
  unas-tinta: "#F2FAF7"
  unas-tinta-2: "#BCD8D1"
  unas-nude: "#F4C9B8"
  unas-lila: "#B9A7E6"
  unas-etiqueta: "#FFFBF5"
  salon-tapa: "#C2185B"
  salon-tapa-honda: "#8E0F45"
  salon-sobre-tapa: "#FFF1F6"
  salon-mesa: "#FBF1F4"
  salon-hoja: "#FFFFFF"
  salon-renglon: "#B4C8E8"
  salon-margen: "#E36B6B"
  salon-tinta: "#2A1020"
  salon-tinta-2: "#6B4A5A"
  salon-boligrafo: "#1F3A8A"
  salon-cinta: "#E8B84A"
  salon-postit: "#FFF0A3"
  whatsapp: "#0F7A40"
  blanco: "#FFFFFF"
typography:
  maquillaje-display:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(38px, 10.4vw, 64px)"
    fontWeight: 500
    lineHeight: 0.98
    letterSpacing: "-0.02em"
  maquillaje-headline:
    fontFamily: "Bodoni Moda, Didot, Bodoni 72, Georgia, serif"
    fontSize: "clamp(36px, 9.2vw, 58px)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.015em"
  maquillaje-body:
    fontFamily: "Jost, Futura, Century Gothic, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  unas-display:
    fontFamily: "Unbounded, Arial Black, system-ui, sans-serif"
    fontSize: "clamp(31px, 8.4vw, 64px)"
    fontWeight: 600
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  unas-headline:
    fontFamily: "Unbounded, Arial Black, system-ui, sans-serif"
    fontSize: "clamp(28px, 7vw, 44px)"
    fontWeight: 600
    lineHeight: 1.06
    letterSpacing: "-0.025em"
  unas-body:
    fontFamily: "Figtree, Avenir Next, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  salon-display:
    fontFamily: "Bricolage Grotesque, Figtree, Avenir Next, system-ui, sans-serif"
    fontSize: "clamp(30px, 8.6vw, 74px)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.035em"
  salon-headline:
    fontFamily: "Bricolage Grotesque, Figtree, Avenir Next, system-ui, sans-serif"
    fontSize: "clamp(28px, 7vw, 46px)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  salon-mano:
    fontFamily: "Kalam, Figtree, cursive"
  salon-body:
    fontFamily: "Figtree, Avenir Next, Segoe UI, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  boton:
    fontSize: "15.5px"
    fontWeight: 600
    lineHeight: 1.15
rounded:
  pastilla: "999px"
  hoja-reserva: "22px"
  tarjeta: "16px"
  tarjeta-salon: "14px"
  tarjeta-chica: "12px"
  placa: "5px"
spacing:
  margen-lateral: "18px"
  toque: "48px"
  boton-alto: "52px"
  renglon: "44px"
  contenedor: "1200px"
components:
  maquillaje-boton:
    backgroundColor: "{colors.maquillaje-oro}"
    textColor: "{colors.maquillaje-pared}"
    typography: "{typography.boton}"
    rounded: "{rounded.pastilla}"
    height: "{spacing.boton-alto}"
    padding: "0 24px"
  unas-boton:
    backgroundColor: "{colors.unas-nude}"
    textColor: "{colors.unas-pared-honda}"
    typography: "{typography.boton}"
    rounded: "{rounded.pastilla}"
    height: "{spacing.boton-alto}"
    padding: "0 24px"
  salon-boton:
    backgroundColor: "{colors.salon-tapa}"
    textColor: "{colors.blanco}"
    typography: "{typography.boton}"
    rounded: "{rounded.pastilla}"
    height: "{spacing.boton-alto}"
    padding: "0 24px"
  boton-whatsapp:
    backgroundColor: "{colors.whatsapp}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.pastilla}"
    height: "{spacing.boton-alto}"
  maquillaje-placa:
    backgroundColor: "{colors.maquillaje-oro}"
    textColor: "{colors.maquillaje-pared}"
    rounded: "{rounded.placa}"
    padding: "9px 12px 10px"
  salon-renglon-libre:
    backgroundColor: "{colors.salon-hoja}"
    textColor: "{colors.salon-tapa}"
    typography: "{typography.salon-mano}"
    height: "{spacing.renglon}"
---

# Design System: Tiendo (plantillas de belleza)

## Overview

**Creative North Star: "La calle de las vitrinas"**

Tiendo no tiene un solo estilo: es una calle de negocios donde cada plantilla (`t/<id>/`) es la vitrina de su oficio, hecha con los objetos reales de ese oficio. Este archivo registra las tres vitrinas de belleza de esta ronda y el mostrador que comparten por dentro: el motor de reservas `core/belleza.js` + `core/belleza.css`. Las otras plantillas (pizzería, arepera, burgers, delicias, sushi, panadería, boutique, licorería, bodegón, farmacia, consultorio, barbería, lavadoras, restaurante, repuestos, tecnología, Vitrina Neón, Viajes y turismo y Lavandería) tienen su mundo en su propio código, y las más nuevas su contrato de dirección en `.impeccable/surfaces/t-<id>-index-html.md` (tecnología: rehecha a partir de la página de referencia que mandó el dueño, la tienda de celulares azul noche #0A1220 con paneles #111C2E y acciones amarillo señal #FFC81E, franja de datos arriba y abajo, banner de promoción con los teléfonos dibujados en sus colores, cuadros de marca con la inicial y la repisa «Lo más buscado» junto a las categorías; letra Manrope. Vitrina Neón, `t/neon`: la pared de exhibición de una tienda urbana de noche, carbón #121215 con tres repisas flotantes de gorras, zapatos y ropa colgada de un tubo, cada una con su línea LED de un solo color por tema (ámbar #FF9F43 por defecto) que derrama luz sobre la pared; el catálogo de abajo son nichos rehundidos con la luz cayendo desde arriba; letrero en Tilt Neon y todo lo demás en Schibsted Grotesk; lo construido está anotado al final de su contrato. Viajes y turismo, `t/viajes`: «Pasaporte de viajero», la tapa vinotinto #5A1A2B con letras doradas #D9A64A en Gloock y la hoja de visado menta #EAF2EF con trama guilloché; cada salida es un sello de tinta con la forma de su transporte (avión azul con doble anillo, autobús verde con línea punteada, ferry violeta, van café con doble borde), girado como máximo 1,5° y con el texto siempre derecho; los paquetes son visas con foto, sello de precio rojo y la línea de lectura del pasaporte; texto en Public Sans. Lavandería, `t/lavanderia`: «Vidriera del local», la fachada vista desde la acera; toldo a rayas rojo tomate #CE3A24 y blanco con borde festoneado, vidrio verde petróleo #0E3A3D sobre una foto oscurecida del local, el logo en un círculo grande pintado en el vidrio, letras de vinil blancas y calcomanías redondas amarillo yema #FFD447 giradas unos grados; las máquinas son frentes de lavadora con panel, número, perilla, luz y una puerta redonda cuyo tamaño crece con la capacidad, con una franela y una media dando vueltas en el agua (nada de caras); el fondo de la página es azulejo #F3F6F5 con juntas #DCE5E3; burbujas iridiscentes en canvas que nacen bajo el dedo o el mouse; títulos en Bungee y texto en Onest; `personalizados`: «El drop del taller», a partir de la referencia de tienda urbana que mandó el dueño, sin su marca: negro #000 y carbón #151515, lima de marcador #D4F53C que siempre lleva tinta negra encima, papel #EEEDE8 con borde rasgado entre bandas, prendas sobre concreto #D9D8D3, stickers y cintas de esquina girados; productos y diseños dibujados en SVG que se pintan del color que toque el cliente; Anton en mayúsculas con el segundo renglón del titular en Permanent Marker, y Chivo en todo lo que se lee); no heredan nada de aquí. Una plantilla nueva crea su propio mundo; solo se queda con los nombres de variables `--eu-*` (y `--b-*` si usa el motor de reservas).

Las páginas de presentación de cada plantilla (`para/<id>/`, armadas con `tools/para.js`) no son vitrinas: son de Tiendo. Usan la mesa del panel (`core/panel.css`: mesa #E9EDF3, papel, carbón #1C252E, amarillo sol #FEB703, Bricolage Grotesque y Atkinson Hyperlegible) con una sola franja arriba y abajo del color del rubro (`--rubro`, y `--rubro-boton` para el botón principal, sacados de un tema de la propia plantilla); en la franja va un teléfono con la demo de verdad. El video va con capítulos que se tocan, lo que trae en una hoja con renglones y el precio en un recibo carbón. Su contrato está en `.impeccable/surfaces/para-burgers-index-html.md`.

Las tres vitrinas: **Camerino de Miss** (maquillaje): un tocador berenjena con espejos de bombillos, la portada dentro del espejo en Bodoni y la reserva sobre la mesa. **Pared de esmaltes** (uñas): una pared verde botella con repisas de frascos que son la lista de precios. **Agenda de recepción** (salón): una agenda fucsia de espiral, la página de hoy con una columna por estilista y las horas libres escritas a mano en renglones. Las tres son páginas para el teléfono primero: el visitante llega desde WhatsApp o Instagram, elige y aparta su cita en un minuto.

Todo texto, precio, foto y dato sale de `datos.js` y el dueño lo cambia en el panel; el diseño aguanta campos vacíos (la sección se esconde) y nombres largos. La página real no muestra la tira «página de ejemplo»; la demo sí.

**Key Characteristics:**
- Un mundo por plantilla: paleta, letra de títulos y objeto insignia propios.
- Objetos reales dibujados con claridad, nunca materiales fingidos con CSS.
- «Reservar mi cita» siempre a mano: fijo abajo en el teléfono, en la primera vista en la computadora.
- Cuatro temas por plantilla, solo cambiando variables de `:root`.
- Fotos reales de Pexels con su origen guardado.

## Colors

Cada mundo trae su propia paleta; ninguna se repite entre plantillas.

### Primary
- **Oro de tocador** (#C9A25C): maquillaje. Botón principal, placas con datos, detalles del espejo.
- **Nude de esmalte** (#F4C9B8): uñas. Botón principal y la banda de opiniones.
- **Fucsia de agenda** (#C2185B): salón. La tapa de la agenda, el botón principal y la tinta de rotulador.

### Secondary
- **Rosa satén** (#E8B4B8): maquillaje. Bandas de los looks, selección dentro de la reserva.
- **Lila sticker** (#B9A7E6): uñas. Stickers («Más pedido»), cinta de la foto, opción ideal.
- **Azul bolígrafo** (#1F3A8A): salón. Nombres de estilistas y notas escritas a mano.
- **Cinta amarilla** (#E8B84A) y **post-it** (#FFF0A3): salón. Cinta adhesiva y notas pegadas.

### Neutral
- **Berenjena de camerino** (#2A1424, #3A1A30, mesa #3B1B31, marco #1B0B16) con **marfil** (#F8EDE4, #DCC7D1) para texto.
- **Verde botella** (#0F4A45, #0A3532, #13554F) con **tinta clara** (#F2FAF7, #BCD8D1); etiquetas de frasco #FFFBF5.
- **Escritorio rosado** (#FBF1F4), **hoja blanca** (#FFFFFF), **renglón azul** (#B4C8E8), **margen rojo** (#E36B6B), tinta #2A1020 y #6B4A5A.
- **Bombillo** (#FFD9A0): solo la luz de los bombillos del espejo.
- **Verde WhatsApp** (#0F7A40): solo el botón de WhatsApp, igual en las tres.

### Temas
Cada plantilla trae cuatro temas que el dueño elige en el panel: maquillaje Camerino, Champaña, Noche dorada y Nupcial; uñas Laca verde, Nude, Rojo cereza y Lila cromo; salón Fucsia, Turquesa, Vino y Noche. Un tema solo cambia variables de `:root`, nunca la estructura.

### Named Rules
**The Own-World Rule.** Una plantilla nueva no toma la paleta, la letra ni el objeto insignia de otra. Comparte solo el motor y sus variables.

**The Engine Token Rule.** `core/belleza.css` nunca escribe un color de un mundo. Cada plantilla le entrega su mundo con `--b-*` (reserva) y `--eu-*` (información y pagos).

## Typography

**Display Font:** Bodoni Moda (maquillaje), Unbounded (uñas), Bricolage Grotesque (salón)
**Body Font:** Jost (maquillaje), Figtree (uñas y salón)
**Label/Mono Font:** Kalam, solo para lo escrito a mano en la agenda del salón

**Character:** cada letra de títulos sale del oficio: la Bodoni de revista de novias y certamen, la Unbounded redonda y gruesa como la etiqueta de un frasco, la Bricolage de rótulo de agenda. El texto de lectura siempre es una sans clara a 16 px.

### Hierarchy
- **Display** (maquillaje 500, clamp(38px, 10.4vw, 64px), 0.98; uñas 600, clamp(31px, 8.4vw, 64px), 1.04; salón 800, clamp(30px, 8.6vw, 74px), 0.98): solo el nombre del negocio en la portada.
- **Headline** (maquillaje 500, clamp(36px, 9.2vw, 58px); uñas 600, clamp(28px, 7vw, 44px); salón 700, clamp(28px, 7vw, 46px)): títulos de sección, con `text-wrap: balance`.
- **Body** (400, 16px, 1.6): descripciones y respuestas, máximo 52 a 58ch.
- **Botón** (600, 15.5px, 1.15): en la letra de texto de cada mundo.

### Named Rules
**The 44px Line Rule.** En la agenda del salón cada hora libre ocupa un renglón exacto (`--r: 44px`) y el texto sobre papel rayado usa `line-height: var(--r)`, para que las líneas no crucen las letras.

## Layout

Teléfono primero. Contenedor de 1200 px con margen lateral de 18 px que respeta las zonas seguras (`env(safe-area-inset-*)`). En el teléfono todo va en una columna y una barra fija abajo lleva «Reservar mi cita» con el botón de WhatsApp. Desde 900 px la barra solo aparece cuando hay servicios elegidos. En la computadora la portada de cada mundo cabe con su botón dentro de 1440×900: el espejo de maquillaje cede alto en pantallas bajas (`clamp(340px, 100svh − 500px, 540px)`).

Las secciones se apilan como cuadras de la calle: portada, lista de precios, trabajos, equipo, local, opiniones, preguntas, cierre con botón e información (horario, dirección, pagos, contacto). Los looks y trabajos se deslizan de lado en el teléfono y pasan a cuadrícula en la computadora.

## Elevation & Depth

Profundidad por objetos apoyados, no por tarjetas flotantes: el espejo cuelga en la pared con una sombra larga, los frascos se apoyan en una repisa de vidrio, las hojas de la agenda se levantan del escritorio. Las sombras son suaves y caen hacia abajo; no hay sombras duras desplazadas.

### Shadow Vocabulary
- **Hoja de reserva** (`box-shadow: 0 22px 50px -12px var(--sombra-c)`): la hoja que sube con la reserva y la barra fija.
- **Espejo colgado** (`box-shadow: 0 34px 60px -26px var(--sombra-c), 0 12px 24px -14px var(--sombra-c)`): los espejos de maquillaje.
- **Placa** (`box-shadow: 0 8px 14px -8px var(--sombra-c)`): las placas doradas de datos.
- **Botón al pasar** (`box-shadow: 0 10px 24px -8px color-mix(in srgb, var(--b-acento) 70%, transparent)`).

### Named Rules
**The Real Objects Rule.** Los objetos del oficio se dibujan como lo que son (espejo con bombillos, frascos en repisa, espiral y renglones) y se leen de un vistazo. Los materiales no se fingen: nada de relieve con `text-shadow`, degradados metálicos, tornillos ni biseles. La revisión final quitó el relieve del título del salón y el brillo metálico de las placas por esta razón.

## Shapes

Botones y opciones en pastilla (999px). La hoja de reserva sube con esquinas de 22px. Tarjetas de 16px (salón 14px) y tarjetas chicas de 12px. Las placas de maquillaje son rectángulos casi rectos (5px) con un filete fino por dentro, como una tarjeta dorada de invitación. Las fotos de diseños de uñas van en arco; las fotos del salón, como polaroids pegadas con cinta.

## Components

### Buttons
- **Shape:** pastilla (999px), 52px de alto, 24px a los lados.
- **Primary:** el color principal de cada mundo con su tinta de contraste: oro con berenjena, nude con verde hondo, fucsia con blanco.
- **Hover / Focus:** sombra suave del color del botón; al tocar se encoge a 0.98. El foco visible usa `--b-foco`.
- **WhatsApp:** verde #0F7A40 con texto blanco, igual en las tres plantillas.

### Chips (selección de persona y opciones)
- **Style:** pastilla de 48px de alto con borde de 1.5px en `--b-linea`, foto o iniciales de 32px.
- **State:** elegido = fondo `--b-acento` y texto `--b-sobre-acento` (`aria-pressed="true"`).

### Cards / Containers
- **Corner Style:** 16px (salón 14px).
- **Background:** `--b-tarjeta` / `--eu-tarjeta` del mundo; en el salón las tarjetas son hojas blancas.
- **Shadow Strategy:** ver Elevation & Depth.
- **Internal Padding:** 16 a 24px.

### Inputs / Fields
- **Style:** 48px de alto, fondo `--b-campo`, borde de 1.5px en `--b-linea`, radio 12px, letra de texto del mundo a 16px.
- **Focus:** borde en `--b-foco` y anillo de 3px al 24%; en todo lo demás, contorno de 3px en `--b-foco` separado 3px.
- **Error:** borde en `--b-rojo` y un aviso en la hoja con fondo teñido de `--b-rojo`; el foco vuelve al campo.

### Navigation
- Cabecera fija con el logo del oficio en un círculo, el nombre y una línea de rubro; enlaces a las secciones y un botón «Reservar» chico. En el teléfono los enlaces se esconden y queda la barra fija de abajo.

### Hoja de reserva (signature)
La misma en las tres: servicios elegidos, con quién, día, hora, datos y abono. Sube desde abajo en el teléfono y se centra en la computadora. Toma su mundo de las variables `--b-*` (cabecera, selección, letra de títulos, radios).

### Objetos insignia (signature)
- **Espejo con bombillos** (maquillaje): marco #1B0B16, bombillos #FFD9A0 que se encienden una vez al cargar (sin animación si el visitante pide menos movimiento).
- **Frasco en repisa** (uñas): tapa, cuello y cuerpo medidos con `--tapa-alto: 46px`, `--cuello-alto: 8px`, `--cuerpo-alto: 144px`; la etiqueta lleva servicio y precio.
- **Página de hoy** (salón): columnas por estilista, horas libres a mano en Kalam fucsia, un renglón por hora.

## Do's and Don'ts

### Do:
- **Do** darle a cada plantilla nueva su propio mundo (paleta, letra de títulos, objeto insignia) y conectarlo al motor con `--b-*` y `--eu-*`.
- **Do** dejar «Reservar mi cita» dentro de la primera vista en 1440×900 y fijo en la barra de abajo en el teléfono.
- **Do** mantener los toques de 48px o más y los botones de 52px en pastilla.
- **Do** hacer los cuatro temas de cada plantilla solo con variables de `:root`.
- **Do** guardar el origen de cada foto en `img/ORIGEN.json` y en su archivo `.webp.json`.
- **Do** respetar `prefers-reduced-motion`: el motor apaga animaciones y transiciones.

### Don't:
- **Don't** fingir materiales con CSS: nada de relieve con `text-shadow`, degradados metálicos, tornillos ni biseles.
- **Don't** poner una etiqueta pequeña encima de un título (kicker); el título habla solo.
- **Don't** repetir la paleta o la letra de títulos de una plantilla en otra.
- **Don't** escribir colores de un mundo dentro de `core/belleza.css`.
- **Don't** usar emojis ni caracteres como iconos; los iconos son SVG en línea con el mismo trazo.
