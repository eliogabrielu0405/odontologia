---
version: 1
slug: "t-viajes-index-html"
primary_target: "t/viajes/index.html"
related_targets: ["t/viajes/app.js","t/viajes/datos.js"]
---

# t/viajes/index.html — Pasaporte de viajero

MODE: Persuade (agencia de viajes pequeña; el visitante elige una salida o un paquete, arma su reserva y la manda por WhatsApp para que la agencia confirme el puesto)
WHO: agencias de viajes y turismo de Venezuela y otros países (boletos aéreos, autobús, ferry, paquetes y full days) y sus clientes, casi siempre desde un Android de gama media que llegó por WhatsApp o Instagram.
JOB: ver de un vistazo qué sale, cuándo (fecha y hora acordadas con la compañía), cuánto cuesta y cuántos puestos quedan; reservar sin llamar; pedir cotización de un boleto que no está en la lista.
CONSTRAINTS: no hay inventario en vivo de aerolíneas (sin GDS): las salidas las publica el dueño y los puestos son su stock; nada de reseñas ni calificaciones inventadas; sin logos de aerolíneas o líneas de autobús reales en la demo.

## Direction contract
THESIS: La agencia es un pasaporte abierto y cada salida es un sello de tinta: ruta, fecha, hora, precio y puestos estampados en la hoja. Rechaza la foto de playa con buscador y la fila de tarjetas de destino «desde $»: aquí lo primero que se ve son las salidas reales, ya listas para reservar.
OWN-WORLD: tapa vinotinto de pasaporte (#5A1A2B) con el nombre impreso en tinta ocre (#D9A64A, plana, sin brillo de metal), hojas interiores verde menta pálido (#EAF2EF) con trama de seguridad dibujada a línea (guilloché en SVG), sellos de tinta plana en cuatro colores de oficina (azul #1E44B0 avión, verde #0B6B4F autobús, violeta #5F3796 ferry, rojo #B3193A paquetes) con marco doble o esquinas cortadas, la tinta se multiplica sobre la trama; visas de página completa para los paquetes (la foto del destino en el lugar de la foto del titular); la línea de lectura mecánica (MRZ) al pie. Gloock en el nombre y los títulos; Public Sans en todo lo demás, cifras tabulares.
STORY: El cliente ve el nombre de la agencia y debajo los sellos de las próximas salidas; filtra por avión, autobús o ferry; toca un sello y se abre la hoja de la reserva: compañía, salida y llegada, equipaje, pasajeros (adultos y niños), extras, total y cuánto aparta; manda la reserva por WhatsApp. Más abajo, los paquetes y full days como visas con qué incluye y su itinerario por días, el formulario «Cotiza tu boleto» para lo que no está en la lista, cómo se reserva, requisitos y preguntas.
FIRST VIEWPORT: teléfono (360–430 px): tapa vinotinto de ~210 px con logo, nombre en Gloock 34–44 px ocre, una línea y tres pestañas de pasaporte (Salidas, Paquetes, Cotiza); debajo empieza la hoja con «Próximas salidas», los filtros por transporte y los dos primeros sellos completos (cada sello ~150 px de alto, a todo el ancho). La acción principal es tocar un sello (abre la reserva); la barra fija abajo aparece al tener una reserva. Computadora (1440×900): tapa a todo el ancho de ~230 px con el nombre a la izquierda y el emblema de globo a la derecha; la hoja con 3 sellos por fila y la primera fila entera arriba de los 900 px.
FORM: Grounded candidate list position 6 (assigned; the owner chose it over the pick «Señalética de terminal» and the canon); seed:0ef4368b6ab7799a. Roll ran degraded (no challengers, no quality-bar boards). Code-led: no image generation (Higgsfield off-limits).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Mundo
- OBJETO FIRMA: el sello de salida (marco doble, pictograma del transporte, códigos de ciudad grandes, fecha y hora, puestos) y la visa del paquete.
- MOVIMIENTO: una sola entrada (los sellos se estampan de arriba abajo, 60 ms entre uno y otro, un leve golpe de escala) y la hoja de reserva que sube; con «reducir movimiento», todo quieto.
- TEMAS: los cuatro colores reales de pasaporte (vinotinto, azul, verde, negro) cambian la tapa; la hoja y las tintas se quedan. Modo noche: hoja azul tinta oscuro con la trama apenas visible y tintas aclaradas.

## Reglas
- Sin etiquetas pequeñas sobre los títulos, sin emojis como íconos (SVG en línea), sin dorados ni relieves falsos: el ocre es tinta plana.
- Los sellos se leen siempre: giro máximo de 1,5°, texto horizontal, contraste AA sobre la trama.
- Las salidas que ya pasaron no se muestran; las fechas de un paquete que ya pasaron tampoco.
- 360 px sin salirse de lado.

## Como quedó construido (2026-12-18)
Sale del código publicado (`t/viajes/index.html`, `t/viajes/app.js`, `t/viajes/datos.js`); si algo de arriba no coincide, manda esto.
- PALETA (tema vinotinto, en `:root`): tapa #5A1A2B, tapa honda #3E0F1C, ocre #D9A64A, sobre la tapa #F6ECE6 / #DCC5BD; hoja #EAF2EF, hoja 2 #DCE8E3, trama #C5D8D0, papel #F6FAF8, tinta #15211E, gris #4A5B56, regla #BFD1CA; tintas de sello: azul #1E44B0 (avión), verde #0B6B4F (autobús), violeta #5F3796 (ferry), café #8A4B12 (van), rojo #B3193A (precio de la visa y «Agotado»); WhatsApp #167C45. Todas AA sobre la hoja y el papel; ocre sobre tapa 5,88.
- LETRA: Gloock en el nombre de la agencia, los títulos y los códigos de ciudad del sello; Public Sans (400–800) en todo lo demás.
- SELLOS: el marco es ::before/::after con la máscara de desgaste (feTurbulence) y el giro `--giro` (−0,7° a 0,7°); avión radio 16 con doble anillo, autobús radio 5 con línea punteada, ferry radio 30, van borde doble de 6 px. Agotado: el cuerpo al 42 % y «Agotado» sobreimpreso. Precios cortos ($480) para que quepan en el sello redondo de la visa (94 px).
- TELÉFONO: los avisos de la plataforma van arriba de la tapa (no entre las pestañas y la hoja); pestañas a todo el ancho y sin íconos bajo 400 px; filtros en una sola fila que se desliza; el texto de la tapa a 2 líneas. La barra de abajo siempre está: sin reserva ofrece «Cotiza tu boleto».
- COMPUTADORA: visas en cuadrícula 5/7 (la primera ancha si son impares); «Cotiza» y «Cómo reservar» como las dos páginas abiertas de un libro; preguntas en dos columnas; la ficha es una hoja centrada y la reserva una hoja lateral.
- ENLACES: `#<id>` de una salida o un paquete abre su ficha (para compartir en redes).
