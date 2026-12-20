---
version: 1
slug: "t-lavanderia-index-html"
primary_target: "t/lavanderia/index.html"
related_targets: ["t/lavanderia/app.js","t/lavanderia/datos.js"]
---

# t/lavanderia/index.html — Vidriera del local

MODE: Persuade (lavandería de barrio que necesita clientes nuevos; el visitante entiende en segundos qué ofrece, cuánto cuesta cada máquina y manda su pedido o pregunta por WhatsApp)
WHO: lavanderías de autoservicio y con servicio por peso en Venezuela y sus clientes, que llegan desde Instagram, WhatsApp o Google Maps en un Android de gama media.
JOB: ver la lavandería de afuera como si pasara por la acera (logo grande, qué hace, abierto o cerrado), elegir máquina por tamaño (lavadora pequeña, grande, súper lavadora para edredones, secadora) sabiendo cuánta ropa cabe, o pedir el lavado con servicio por kilo; calcular cuántas máquinas necesita; ver dónde queda, fotos del local y horario.
CONSTRAINTS: nada de reseñas ni calificaciones inventadas; sin marcas de máquinas ni de detergentes reales; el dueño pidió logo grande y burbujas al pasar el dedo o el mouse; servicios, ubicación y fotos del local abajo.

## Direction contract
THESIS: La página es la vidriera del local vista desde la acera: el logo pintado en grande sobre el vidrio, letras de vinil con lo que se hace ahí, los precios pegados como calcomanías y, detrás del vidrio, las máquinas. Rechaza la foto de stock con «Bienvenidos» y la fila de tarjetas de servicio en azul pálido.
OWN-WORLD: vidrio verde petróleo profundo (#0E3A3D) que deja ver la foto del local detrás; vinil blanco plano (#FFFFFF) para las letras; calcomanía amarillo yema (#FFD447) con borde troquelado para precios y ofertas; toldo a rayas rojo tomate (#D9412B) y blanco arriba de la vidriera; adentro, pared de azulejos blancos (#F3F6F5) con su junta (#D7E1DF), tinta #0F201F; las máquinas se dibujan como frentes de lavadora con su puerta redonda (ojo de buey) y un número de máquina; burbujas iridiscentes finas. Bungee en el nombre, los letreros y los precios (letra de rótulo); Onest en todo lo demás, cifras tabulares.
STORY: El cliente ve el toldo y la vidriera con el logo y el nombre en grande, «Abierto» como cartel colgado, tres líneas de vinil (autoservicio, lavado por kilo, edredones) y el botón de WhatsApp; al bajar entra al local: las máquinas en fila con su capacidad dibujada (12 franelas o 6 pantalones), su precio y «Agregar»; el lavado con servicio por kilo con calculadora de kilos; «¿Cuántas máquinas necesito?» convierte lo que trae en máquinas y precio; extras (jabón, suavizante, planchado, buscar y llevar); manda el pedido por WhatsApp. Abajo: cómo funciona, fotos del local, dónde queda con mapa, horario y preguntas.
FIRST VIEWPORT: teléfono (360–430 px): toldo a rayas de ~28 px; la vidriera ocupa el resto de la pantalla: logo redondo de 120–140 px pintado en el vidrio, el nombre en Bungee 38–46 px blanco, cartel colgado «Abierto/Cerrado», tres renglones de vinil, una calcomanía amarilla con el precio desde (lavado desde $X) y el botón «Pide por WhatsApp» + «Ver precios»; la foto del local se ve detrás del vidrio con reflejo diagonal. Computadora (1440×900): la vidriera a todo el ancho de ~720 px, el logo y el nombre a la izquierda, las calcomanías de precio pegadas a la derecha sobre la foto; la marquesina del local con el nombre encima.
FORM: Grounded candidate list position 5 (assigned; the owner chose it over «Ventana de la lavadora» and the canon); seed:518c7e6dc80e77a2. Roll ran degraded (no challengers, no quality-bar boards). Code-led: no image generation (Higgsfield off-limits).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Mundo
- OBJETO FIRMA: la vidriera con el logo pintado, el vinil y las calcomanías de precio; las máquinas como frentes de lavadora con puerta redonda.
- INTERACCIÓN FIRMA: burbujas que nacen bajo el dedo o el mouse sobre la vidriera y suben con un leve vaivén (canvas, tope de burbujas, se apaga con «reducir movimiento» y fuera de pantalla).
- TEMAS: verde petróleo (vidrio), azul noche, vinotinto, grafito y noche (oscuro); la calcomanía y el vinil se quedan.

## Reglas
- Sin etiquetas pequeñas sobre los títulos, sin emojis como íconos (SVG en línea).
- El texto sobre el vidrio siempre con contraste AA (el vidrio oscurece la foto).
- 360 px sin salirse de lado.

## Construido (2026-12-20)
- Toldo #CE3A24 (se oscureció de #D9412B para que «La más pedida» en blanco pase 4.5:1). Vidrio, vinil, calcomanías y azulejo como arriba; 5 temas (petróleo, azul, vinotinto, grafito, noche) pasan la prueba de contraste.
- Puertas de las máquinas: franela y media dando vueltas en el agua, burbujas agrupadas a un lado (la primera versión, con dos burbujas y un arco, se leía como una cara triste).
- Calculadora «¿Cuántas máquinas necesito?» pedida por el dueño a partir de una referencia; hecha con este mundo, sin nada de la marca de referencia.
- first-viewport: nombre y botón de WhatsApp dentro de la primera pantalla en 390x844 y 1440x900; en 360x740 solo se sale en la página de muestra (los avisos de muestra ocupan 166 px). Los precios son de muestra y los cambia el dueño.
- detect: rayas del toldo y cuadrícula de azulejo son del brief (fachada y pared de lavandería); imágenes sin src se llenan desde app.js o se quitan.
