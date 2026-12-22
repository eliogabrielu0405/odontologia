---
version: 1
slug: "t-personalizados-index-html"
primary_target: "t/personalizados/index.html"
related_targets: ["t/personalizados/app.js","t/personalizados/datos.js","t/personalizados/artes.js"]
---

# t/personalizados/index.html — El drop del taller

MODE: Persuade (taller de sublimación y estampado que necesita pedidos; el visitante entiende en segundos qué hace el taller, ve los diseños listos en colores y arma el suyo con su logo antes de pedir por WhatsApp)
WHO: talleres de sublimación, estampado de franelas, tazas, gorras y termos, y tiendas de medallas, trofeos y placas de reconocimiento (el caso de Luis), en Venezuela y Latinoamérica; sus clientes llegan desde TikTok, Instagram o WhatsApp en un Android de gama media.
JOB: ver los diseños listos y tocar un color para ver la prenda pintada; abrir «Crea el tuyo» y elegir producto, color, talla por talla, subir su logo o foto, escribir sus textos con una letra, ver el precio por cantidad y mandar el pedido; después mandar el boceto y el logo por el mismo chat.
CONSTRAINTS: nada de reseñas ni calificaciones inventadas; nada de marcas reales en los diseños de muestra (todos son originales); no copiar la marca de la referencia («INKED», su corona, sus diseños): se toma el lenguaje (negro, lima, papel rasgado, stickers, letra condensada), no la identidad; el logo del cliente se queda en su teléfono (no se sube a ningún servidor) y se manda por WhatsApp.

## Direction contract
THESIS: La página es el «drop» de un taller de estampado: pared negra, marcador lima, papel rasgado y stickers pegados, y cada producto se ve estampado de verdad sobre un dibujo que el visitante pinta del color que quiera. «Crea el tuyo» pone su logo, sus nombres y su color sobre la franela, la taza, la medalla o la placa antes de pedir. Rechaza la cuadrícula de fotos de stock con «Contáctanos para cotizar».
OWN-WORLD: negro #000 en las bandas y pared carbón #151515 con grano; lima marcador #D4F53C para la acción y los subrayados de marcador; papel #EEEDE8 rasgado para las secciones claras; tarjetas de producto sobre concreto #D9D8D3; tinta #0A0A0A y blanco; stickers rectangulares blancos, negros y lima girados 2–4°, esquinas de cartel en diagonal («NUEVO», «MÁS VENDIDO»). Anton en mayúsculas para títulos y precios grandes; Chivo para el texto y la interfaz; Permanent Marker solo para las notas a mano con flecha. Las letras del estudio (Anton, Permanent Marker, Graduate, Yellowtail, Cinzel) van en la carpeta de la plantilla para que el boceto salga igual.
STORY: El visitante ve el nombre del taller, el titular gigante «DISEÑA. / ESTAMPA. / LÚCELO.» con la segunda línea en lima, la franela de la portada con el diseño estampado y los stickers, toca un color y la franela se pinta; baja a «Los diseños» (filtros por producto, tarjetas con su dibujo estampado, puntos de color que pintan la tarjeta, «Agregar» con talla y color); entra a «Crea el tuyo»: producto, color, tallas con cantidad por talla, su logo o foto (frente, pecho o espalda, tamaño), dos líneas de texto con su letra, precio por cantidad en vivo; agrega y manda el pedido por WhatsApp; luego manda el boceto y su logo por el mismo chat. Abajo: «Hecho para ti» con fotos del taller pegadas con cinta, cómo trabajamos, preguntas, dónde estamos.
FIRST VIEWPORT: teléfono (360–430 px): barra con logo y nombre, bolsa con contador; titular Anton 64–76 px en tres líneas (la segunda lima y un poco inclinada), una línea de texto, «Crea el tuyo» lima y «Ver diseños»; debajo la franela negra de la portada asomando con dos stickers y la fila de colores. Computadora (1440×900): titular y botones a la izquierda (columna de 560 px) con la fila de cuatro ventajas; a la derecha la franela grande con el diseño, tres stickers pegados y la fila de colores; abajo el borde de papel rasgado que entra a «Los diseños».
FORM: seed: none (pinned) — el dueño mandó la referencia «que se vea algo así parecido» y pidió «escojer diseños colores y un botón para personalizados». Code-led: los productos y los diseños se dibujan en SVG para poder pintarlos; sin generación de imágenes en esta sesión (el dueño ofreció hacer fotos aparte).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Mundo
- OBJETO FIRMA: la franela (o la taza, la medalla, la placa) dibujada con su caída y su costura, con el diseño estampado encima; se pinta del color que se toque.
- INTERACCIÓN FIRMA: tocar un color pinta la prenda al instante (el diseño cambia de tinta en las prendas claras) y, en «Crea el tuyo», el logo y los textos del cliente aparecen estampados mientras escribe.
- MOVIMIENTO: una sola vez al abrir, la plancha: el diseño de la portada aparece de arriba abajo como recién estampado. Se apaga con «reducir movimiento».

## Reglas
- Sin etiquetas pequeñas sobre los títulos; sin emojis como íconos (SVG en línea, un solo trazo).
- Texto sobre negro y sobre lima con contraste AA; la lima nunca lleva texto blanco.
- 360 px sin salirse de lado; el dibujo del estudio queda a la vista mientras se eligen las opciones en el teléfono.

## Construido (2026-12-21)
- Titular: el segundo renglón terminó en Permanent Marker (no en Anton lima), inclinado y montado un poco sobre los otros dos; se acerca más a la referencia que el Anton inclinado y separa la palabra pintada de las impresas. El tercero baja 0.1em para que la tilde de «LÚCELO» no toque el renglón de arriba.
- Detrás de la prenda, pases de rodillo secos (cerdas de largo irregular en SVG). La primera versión, un polígono de puntas, se leía como explosión de cómic.
- Stickers alrededor de la prenda, nunca sobre el diseño: arriba a la izquierda, y abajo a los dos lados. Cada frase del sticker va en su renglón.
- En el estudio, las prendas del selector van sobre concreto: las negras no se veían sobre la pared carbón. La barra del pedido se aparta cuando «Agregar a mi pedido» está a la vista.
- 6 temas (lima, oro, naranja, celeste, rosa, noche) revisados en pantalla y con la prueba de contraste. 360 px sin salirse de lado en los 4 idiomas y con nombres largos.
- detect: solo avisos (colores y tamaños fuera de DESIGN.md, que es de la ronda de belleza; el degradado repetido es la cuadrícula de «sin fondo» del logo subido).
- Rasters: el modelo de espaldas y 4 fotos creadas con IA por el dueño (2026-12-22), `vista.webp` y `compartir.jpg`, todos con su ficha `.json`. Los productos y diseños son SVG propios.
- (2026-12-22) Portada con persona, como la referencia: foto recortada + tela teñida (máscara) + estampado + luz de los pliegues en «multiply». El estampado va dos veces (debajo y encima de la luz) para que los pliegues lo oscurezcan a medias. La foto se corta a la altura de los codos y se funde con el negro; el rodillo termina antes de que empiece el fundido. El sticker de arriba pasa a la derecha: a la izquierda está la cara.
- «Hecho para ti»: en computadora el titular va arriba y las 4 fotos ocupan todo el ancho; antes el marco las estiraba y cortaba.
