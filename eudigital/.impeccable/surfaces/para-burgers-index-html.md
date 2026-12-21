---
version: 1
slug: "para-burgers-index-html"
primary_target: "para/burgers/index.html"
related_targets: ["para/para.css","para/para.js","tools/para.js"]
---

# para/<plantilla>/index.html — Páginas de presentación de cada plantilla

MODE: Persuade (el dueño de un negocio llega desde un anuncio, un estado o TikTok y decide si se registra)
WHO: dueños de perrocalenterías, tiendas de ropa, bodegas, manicuristas… en Venezuela y Latinoamérica, en un Android de gama media con datos móviles.
JOB: entender en segundos qué hace la plantilla de su rubro, verla funcionando (la demo de verdad con el nombre de su negocio y el video de cómo se usa), saber cuánto cuesta y registrarse con la plantilla ya elegida.
CONSTRAINTS: mundo de Tiendo (core/panel.css: mesa gris azulada, papel, carbón, amarillo sol; Bricolage Grotesque + Atkinson Hyperlegible); precios siempre desde eu_planes_publicos; nada de reseñas ni cifras inventadas; sin etiquetas pequeñas sobre los títulos; íconos SVG de trazo, no emojis.

## Direction contract
THESIS: la mesa del panel de Tiendo con una franja del color del rubro arriba; en ella, el teléfono con la página de verdad, que el dueño ve con el nombre de su negocio. Lo demás va callado: el video con capítulos que se tocan, una hoja con renglones de lo que trae, tres pasos, el recibo oscuro del precio y las dudas.
FIRST VIEWPORT: teléfono: franja del rubro con el título (36–40 px), el texto, «Crear mi página gratis» y «Ver cómo funciona»; debajo, «Mírala con el nombre de tu negocio» y el teléfono. Computadora: título y acciones a la izquierda, teléfono con la demo a la derecha.
REUSO: todo sale de tools/para.js (datos por plantilla: color del rubro, textos, capítulos del video, lo que trae, dudas). Estilos comunes en para/para.css y comportamiento en para/para.js.

## Construido (2026-12-21)
- para/burgers: franja roja #C40F0E con botón amarillo #FDD103 (los colores del tema Cartel de la plantilla).
- Video: 1080x1920, música original sintetizada y subtítulos grandes, sin voz; se graba con Playwright sobre la app real.
- La demo se carga después del load, con ?lang=es; el nombre del negocio va como ?prueba= y pasa al registro como &nombre=.
