---
version: 1
slug: "t-neon-index-html"
primary_target: "t/neon/index.html"
related_targets: ["t/neon/app.js","t/neon/datos.js"]
---

# t/neon/index.html — Vitrina Neón

MODE: Persuade (catálogo de compra; el visitante ve, elige su talla y pide por WhatsApp)
WHO: tiendas urbanas de gorras, zapatos deportivos y ropa (Venezuela y otros países) y sus clientes, casi siempre desde un Android de gama media.

## Direction contract
THESIS: La tienda es su pared iluminada de noche. El primer viewport es la pared misma: tres repisas flotantes con su tira LED (gorras, zapatos y un tubo con ropa colgada) y las piezas reales recortadas encima; tocar una la saca de la pared a un foco con su precio y sus tallas. Rechaza el banner de foto + cuadrícula de tarjetas blancas: el catálogo de abajo sigue siendo pared, ahora de nichos iluminados.
OWN-WORLD: pared carbón (#121215) sin textura falsa; repisas oscuras de borde fino con una línea de luz del color del tema (ámbar #FF9F43 por defecto; cian, rosado, violeta, menta, rojo, luz blanca) que derrama un halo sobre la pared; nichos rehundidos con la luz cayendo desde arriba; letrero del nombre en tubo de neón (Tilt Neon); todo lo demás en Schibsted Grotesk, precios gruesos con cifras tabulares; botones en píldora oscura con borde de luz.
STORY: El cliente ve de un golpe qué vende la tienda (gorras, zapatos, ropa), toca lo que le gusta, ve el precio y sus tallas, elige la suya y la agrega; abajo recorre todo el catálogo por categoría o buscando; envía el pedido por WhatsApp.
FIRST VIEWPORT: teléfono (360–430 px): franja de estado arriba; el letrero de neón con el nombre (34–44 px) y una línea debajo; la pared con 3 repisas: 4 gorras (~80 px cada una), 4 zapatos, 4 prendas colgadas del tubo; al pie, «Ver todo el catálogo». La acción principal es tocar una pieza (abre el foco); la barra del pedido aparece abajo al agregar. Computadora: letrero arriba a la izquierda con su texto y botones, las tres repisas a todo el ancho (piezas de 150–200 px); el catálogo empieza debajo.
FORM: seed: none (pinned) — «Quiero una app como esta… que tenga ese banner de muestra… 4 gorras arriba, 4 zapatos abajo y 4 ropas abajo… que se vea tal cual como se ve ahí… Quiero todo en neón».
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Mundo
- IDEA: la pared de exhibición de una tienda de calle de noche: repisas flotantes con tira LED, un tubo para colgar ropa y nichos rehundidos con luz desde arriba (las dos escenas del video del dueño).
- FONDO: carbón casi negro, siempre oscuro (aunque el dueño elija un fondo claro, se vuelve pared oscura de ese tono).
- COLOR: una sola luz por tema (la del LED) para el letrero, las líneas de luz, los precios y el botón principal; el resto en blanco frío y grises.
- LETRA: Tilt Neon solo en el letrero y los títulos grandes; Schibsted Grotesk en todo lo demás.
- OBJETO FIRMA: la repisa con su línea de luz y el halo en la pared; el foco donde la pieza se agranda con sus tallas.

## Reglas
- Sin etiquetas pequeñas sobre los títulos, sin emojis como íconos (SVG en línea), sin relieves ni brillos metálicos falsos: la única luz es la del LED (brillo que sale de la línea y el halo en la pared).
- Las fotos del dueño pueden venir con fondo: se muestran como una caja de luz en la repisa; las recortadas (PNG o WebP sin fondo) flotan solas.
- 360 px sin salirse de lado; 4 piezas por repisa también en el teléfono.
- Movimiento: una sola entrada (el letrero prende y las repisas se encienden de arriba abajo) y la pieza que sale de la pared al foco; nada con «reducir movimiento».

## Como quedó construido (2026-12-17)
Sale del código publicado (`t/neon/index.html`, `t/neon/datos.js`); si algo de arriba no coincide, manda esto.
- PALETA (tema Ámbar, en `:root`): pared #121215, pared alta #17171B, nicho #0A0A0C, repisa #1F1F24, hoja #17171B / #1F1F25, línea #2E2E36; luz #FF9F43, luz en texto #FFB062, texto sobre la luz #211200; texto #F2F2F5, gris #A9AAB4, apagado #71737D; WhatsApp #167C45. Los otros seis temas (cian #35E0EA, rosado #FF4FA3, violeta #A77BFF, menta #3DF2A0, rojo #FF4D4D, luz blanca #DDE6FF) cambian solo la pared (tinte de la misma luz) y la luz, nunca el texto.
- LETRA: Tilt Neon solo en el letrero (clamp(34px,10.2vw,76px) en el teléfono, clamp(48px,5.6vw,80px) en computadora, con el brillo `--neon`) y en los títulos grandes de abajo (clamp(26px,7vw,36px)); Schibsted Grotesk en todo lo demás: repisa 600 15px, precio 800 13–16px con cifras tabulares, texto 16px.
- LUZ: una sola por tema. LED de 2 px con su brillo; la pared recibe dos degradados de la luz bajo cada LED (fuerte hasta el 45 % y largo hasta el final) al 22 %, y 18 % bajo la última repisa; el canto de cada repisa lleva la luz al 20 %. Nada de relieves ni metales: la única luz es la del LED.
- REPISAS: 4 piezas por repisa también a 360 px; alto de la pieza por el ancho de la pared (18cqi teléfono, 12.6cqi computadora; el tubo de ropa 32cqi / 22cqi). Las fotos con fondo se vuelven caja de luz.
- COMPUTADORA (adaptación): letrero, texto y «Ver todo» en una columna a la izquierda y las tres repisas a la derecha, para que la pared entera quepa en 1280×800 (con el letrero arriba y las repisas a todo el ancho, la ropa quedaba debajo del borde). Abajo, la pregunta es una franja (texto a la izquierda, campo y botón a la derecha) y el local va en dos columnas: el horario a un lado y lo demás apilado al otro.
- TELÉFONO: en la demo, la tira de idiomas, el aviso de página de muestra y el de cerrado empujan la pared ~150 px; en una tienda real la pared y «Ver todo» caben en la primera pantalla desde 740 px de alto.
- MOVIMIENTO: una entrada (el letrero prende, las repisas se encienden de arriba abajo cada 0,2 s) y la pieza que sale al foco con View Transition; con «reducir movimiento», todo quieto.
