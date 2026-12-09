# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Dueños de pequeños negocios en Venezuela y Latinoamérica** (pizzerías, bodegones, farmacias, barberías, salones de belleza, maquillistas, manicuristas…) que necesitan una página propia para vender o recibir citas, y que la manejan desde el teléfono con un panel sencillo.
- **Sus clientes**, que abren la página desde un enlace de WhatsApp o Instagram en un teléfono Android de gama media, muchas veces con datos móviles, para ver precios, pedir o apartar una hora. El pedido o la cita termina en WhatsApp.

## Product Purpose
EU Digital Solution (tiendo.store) vende plantillas listas por rubro. El dueño elige su plantilla al registrarse, la llena desde el panel y comparte su enlace. Éxito: que el cliente del negocio pida o reserve en menos de un minuto, y que el dueño reciba el pedido o la cita ordenado por WhatsApp y en su panel.

## Positioning
Plantillas pensadas por rubro (no un constructor genérico): cada una trae el flujo propio del negocio (carrito con delivery, agenda con profesionales y horas libres, inventario, abono, farmacia de turno…), precios en dólares y en la moneda local con la tasa del día, y todo termina en WhatsApp, que es como se vende en Venezuela.

## Operating Context
- Sitio estático (HTML/JS sin framework) en Vercel; datos en Supabase. Cada plantilla vive en `t/<id>/` (index.html, datos.js, app.js) y comparte `core/`.
- El panel del dueño (`panel/`) edita el contenido de la plantilla con campos declarados en `datos.js`.
- Las plantillas con agenda (consultorio, barbería y las de belleza) apartan la hora en `eu_citas` y avisan al dueño en su teléfono.
- Idiomas: español por defecto; inglés, portugués e italiano.
- Planes: Básico (15 $) y Premium (25 $); algunas plantillas son solo Premium.

## Capabilities and Constraints
- Todo lo que escribe el dueño se pinta como texto (nunca HTML).
- La página debe abrir rápido con datos móviles y verse bien en teléfonos baratos; fotos en WebP liviano.
- Plantillas de belleza (maquillaje, uñas, salón): reserva con servicios, profesional, día y hora libres.
  - Abono para apartar: lo decide el dueño en el panel (activo o no, porcentaje); si está activo, la página muestra cómo pagarlo.
  - Maquillaje: estudio o a domicilio con recargo, y la hora del evento.
  - Uñas: la clienta elige un diseño de la galería ("quiero este") y puede subir una foto propia de inspiración.

## Brand Commitments
- Nombre de la plataforma: EU Digital Solution / tiendo.store. Cada plantilla lleva el nombre y logo del negocio del dueño, no el de la plataforma.
- Voz: español venezolano cercano, claro y directo ("Reservar mi cita", "Te confirmamos por WhatsApp").

## Evidence on Hand
- Fotos de demostración: libres de Pexels (licencia gratuita, uso comercial sin atribución), y las que la dueña genere con Gemini.
- Negocios, nombres, precios y opiniones de las demostraciones son de ejemplo y deben leerse como tales; no inventar clientes reales ni cifras de la plataforma.

## Product Principles
1. El cliente del negocio reserva o pide en menos de un minuto desde el teléfono.
2. Cada rubro tiene su flujo propio; nada genérico.
3. El dueño lo cambia todo desde el panel sin saber de diseño.
4. Rápido y liviano antes que vistoso.
5. Todo termina en WhatsApp.

## Accessibility & Inclusion
Contraste legible al sol en pantallas de teléfono, botones de al menos 44 px, respeta "reducir movimiento", textos en 4 idiomas.
