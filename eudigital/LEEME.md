# Tiendo: plataforma de páginas de pedidos

Una sola web con todo adentro:

| Dirección | Qué es |
|---|---|
| `/` | Tu portada para vender: el país del negocio (con su moneda), las plantillas con su descripción, los planes y precios, cómo pagar, instalar la app y el botón de prueba gratis |
| `/registro/` | Donde un negocio crea su cuenta solo y prueba su página gratis |
| `usuario.tiendo.store` | La página de un cliente (por ejemplo `pizzeria-luigi.tiendo.store`). El enlace viejo `/?n=usuario` sigue sirviendo y pasa solo a esta dirección |
| `/panel/` | El panel de tus clientes: precios, fotos, tasa, agotados, colores, sus pedidos, su código QR, sus páginas y el pago de su plan. Se puede instalar como app |
| `/admin/` | Tu panel: clientes, pagos, planes, suspensiones y tus ajustes |
| `/t/pizzeria/`, `/t/arepera/`, `/t/burgers/`, `/t/delicias/`, `/t/sushi/`, `/t/boutique/`, `/t/licoreria/`, `/t/bodegon/`, `/t/farmacia/`, `/t/panaderia/`, `/t/consultorio/`, `/t/barberia/`, `/t/maquillaje/`, `/t/unas/`, `/t/salon/`, `/t/lavadoras/` | Las demos de cada plantilla (los pedidos de prueba llegan a tu WhatsApp) |

Los datos viven en Supabase (proyecto **eudigital**).

## Dónde está publicada

En Vercel: **https://eu-digital-solutions.vercel.app**. El código está en GitHub, en el repositorio `EU-digital-solution`. Cada cambio que se sube ahí se publica solo en uno o dos minutos.

## Entrar a tu panel

- Dirección: `/admin/`
- Usuario: `eudigital`
- Contraseña: la tuya. Si se te olvida, pídeme que te ponga una nueva.

La sesión del panel de administración se cierra sola al cerrar la pestaña.

## Planes y prueba gratis

| Plan | Precio | Qué incluye |
|---|---|---|
| Prueba gratis | 15 días, sin tarjeta | Una página con la plantilla que elija (también las Pro) |
| Básico | $10 al mes o $110 al año | Una página con la plantilla que elija, menos las Pro |
| Pro | $15 al mes o $165 al año | 2 páginas incluidas (más páginas se cobran aparte cada mes), cada una con su enlace y su plantilla (también las Pro), y cambia de plantilla cuando quiera |

- Los precios, los días de prueba, el tope de páginas de Pro y si el registro está abierto se cambian en **Ajustes > Planes y precios**. La portada, el registro y el panel de cada cliente toman esos valores solos.
- Cuando termina la prueba, esa noche la página se suspende sola si no ha pagado (las pruebas no tienen días de gracia). Todo lo que cargó queda guardado.
- El cliente elige plan y periodo en su panel (**Mi suscripción**), ve tus datos de cobro y reporta el pago. Tú lo apruebas en **Pagos**: el recibo dice el plan que dice pagar y lo puedes corregir antes de aprobar. Al aprobar, se le pone ese plan y se corre su fecha de corte (12 meses si pagó el año).
- Con Pro cada página nueva arranca con el contacto, la tasa y las formas de pago de la principal. Si cambia de plantilla, el menú de la anterior queda guardado: si vuelve a ella, lo recupera.
- **Páginas adicionales:** Pro incluye las páginas que digas en **Ajustes > Planes y precios** (por defecto 2). Cada página de más cuesta aparte (por defecto $10 al mes o $110 al año, también en Ajustes). Cuando el dueño llega al tope, **Mis páginas** le ofrece «Agregar una página» y su reporte de pago lleva el número de páginas adicionales sumado al total. Tú lo ves y lo puedes corregir antes de aprobar; al aprobar, la cuenta queda con esas páginas (`eu_cuentas.paginas_extra`) y puede crearlas. Ver `sql/2026-11-28_paginas_extra.sql`.
- Si una cuenta Pro pasa a Básico, sus páginas adicionales quedan en pausa (no se borran) y vuelven solas si paga Pro otra vez.
- **Plantillas Pro** (por ahora, Delicias): se pueden probar gratis, pero su página principal no puede quedar en Básico. En el panel del cliente el Básico sale bloqueado con la explicación y el reporte de pago solo ofrece Pro. La base de datos también lo frena: si apruebas un pago Básico, creas un cliente Básico o le pones Delicias a una cuenta Básico, sale el aviso y no se guarda. Para pasarlo a Básico, primero cámbiale la plantilla (tú, desde su ficha). La lista de plantillas Pro está en `eu_priv.plantilla_premium` (Supabase) y en `premium: true` del `datos.js` de cada plantilla. Ver `sql/2026-11-26_plantilla_delicias.sql`.

## Registro propio

Cualquiera puede crear su página desde la portada o desde `/registro/`: elige la plantilla y el país de su negocio, pone el nombre del negocio, su usuario, su WhatsApp y una contraseña, y entra directo a su panel con la página ya en línea (con el menú de muestra en la moneda de su país). Ver **Países y monedas**.

- Te llega un aviso al teléfono ("Nuevo registro: …") y la cuenta aparece en **Resumen > Registros nuevos** y en **Clientes > En prueba**. Escríbele mientras prueba: el botón de WhatsApp de su ficha ya trae el mensaje.
- Para que no abusen: una prueba por número de WhatsApp, hasta 6 registros al día desde una misma conexión y hasta 40 por hora en total.
- Si un día prefieres crear tú las cuentas, apaga **Registro abierto** en Ajustes. La portada cambia sola: los botones pasan a escribirte por WhatsApp.

## "Mira cómo queda con tu negocio" (portada)

Justo debajo de la presentación, la portada tiene un recuadro donde la persona escribe el nombre de su negocio, elige una plantilla y toca **Ver mi página**: la demo aparece dentro de un teléfono con su nombre (en el encabezado, en la pared de la hamburguesa, en el título). Debajo salen **Crear [su negocio] gratis**, que abre el registro con la plantilla elegida y el nombre ya escrito (y el usuario sugerido), y **Abrirla completa**. Si el registro está cerrado, el botón abre WhatsApp con el nombre del negocio en el mensaje.

- Las demos aceptan `?prueba=Nombre` (por ejemplo `/t/sushi/?prueba=Sushi%20Koi`). Solo cambia el nombre de la demo, nunca una página de un cliente, y la tira de arriba dice "Así se vería la página de …" con el enlace al registro.
- Después de escribir el nombre, los botones "Ver demo" de las plantillas también lo llevan ("Ver con mi nombre").
- La demo solo se carga cuando la persona toca el botón; antes se muestra la foto de la plantilla, para que la portada siga cargando rápido.
- Archivos: la sección está en `index.html` (`#mira`) y su lógica en `core/portada.js` (`mira()`).

## Crear un cliente tú mismo

1. En tu panel, **Nuevo cliente**: nombre del negocio, usuario (sale solo), país del negocio (su moneda y su código de teléfono), plantilla, WhatsApp donde recibe pedidos, con qué plan empieza (prueba gratis, Básico o Pro) y hasta cuándo está pagado.
2. Al crear, te sale la ficha con el enlace de su página, el enlace del panel, el usuario y la contraseña. Mándasela por WhatsApp con el botón.
3. El cliente entra a `/panel/`, cambia su menú, sus fotos y su tasa, y toca **Guardar**.

Desde la ficha de cada cliente puedes cambiarle la plantilla (también a las cuentas Básico), registrar un pago que te hicieron por fuera, cambiarle el plan o la fecha de corte a mano (por ejemplo, para regalarle días de prueba) y ver sus páginas adicionales.

Las cuentas se crean desde tu panel o desde el registro. El registro libre de Supabase sigue cerrado, así que **Add user** en el panel de Supabase no funciona: es a propósito.

## Códigos de creadores (publicidad)

- En tu panel, **Creadores**: creas a cada creador con su nombre, código (por ejemplo MARIA10) y WhatsApp, y copias su enlace (`/registro/?codigo=MARIA10`). Quien entra por ese enlace, o escribe el código al registrarse, queda con el código puesto. También lo puede poner en **Mi suscripción** si todavía no ha pagado nunca (después ya no se puede agregar ni cambiar). Ver también `sql/2026-11-29_comision_renovaciones.sql`.
- El negocio tiene **10% de descuento en cada pago**, el primero y las renovaciones (el reporte de pago ya sale con el descuento y dice el código).
- **Cada vez que apruebas un pago** de ese negocio (primer pago o renovación) se genera sola la **comisión del creador: $2 por cada mes pagado, sea Básico o Pro** (se cambia en Ajustes), por cada mes pagado: si paga 3 meses son 3 comisiones, y el **plan anual da 10 veces la comisión** ($20). En **Creadores** ves las comisiones por pagar, cuántos negocios usaron cada código y cuántos pagaron; las marcas como pagadas y puedes avisarle por WhatsApp.
- El descuento y las comisiones se cambian en **Ajustes > Creadores**. Si pausas un código, nadie nuevo lo puede usar. Ver `sql/2026-11-28_creadores.sql`.
- **Cualquiera puede hacerse afiliado solo** en `www.tiendo.store/afiliados/` (enlace en el pie de la portada): ve cuánto se gana (sale de Ajustes), deja su nombre y su WhatsApp, elige su código (se le propone uno con su nombre y le dice al momento si está libre) y le sale su código y su enlace con botones para copiarlo y compartirlo por WhatsApp. El código funciona de una vez. En **Creadores** sale de primero con el sello **«Nuevo: se inscribió solo»**, cuenta en el número de la pestaña, y tiene «Darle la bienvenida» (WhatsApp) y «Marcar revisado»; si no te convence, «Editar» y apagas «Código activo». Si un negocio que usó su código tiene su mismo WhatsApp, sale un aviso (puede estar usando su propio código). La inscripción se cierra en **Ajustes > Creadores** («Cualquiera puede hacerse afiliado»). Frenos: 3 inscripciones por conexión al día y 40 por hora en total; no se aceptan códigos que empiecen con TIENDO, ADMIN, GRATIS, PRUEBA, TEST o DESCUENTO, ni un WhatsApp que ya es de otro afiliado. Aún no llega aviso al teléfono cuando alguien se inscribe. Ver `sql/2026-12-12_afiliados.sql`, `afiliados/` y `pruebas/afiliados.test.js`.

## El menú del panel en 4 grupos

Para que se entienda sin saber de computación, el panel no muestra 14 pestañas juntas: arriba hay **4 botones grandes con su dibujo**, siempre a la vista:

- **Mi día** (sol): Hoy, Agenda (si tiene citas), Ventas y Stock.
- **Productos** (bolsa), o **Servicios** en las plantillas con agenda: lo que vende (el menú, sus productos, sus servicios…), el Asistente IA y Promociones.
- **Mi página** (teléfono): Mi negocio, Entregas y pagos, Apariencia, Compartir, y lo de la plantilla que es de la página y no de lo que vende (fotos y equipo, opiniones y preguntas, títulos y textos).
- **Mi cuenta** (persona): Mis páginas, Mi suscripción y Fallas y sugerencias.

Al tocar un grupo, arriba de la sección salen sus partes en botones, todos a la vista (sin deslizar). Al volver a un grupo se abre la última parte que se usó de él. Los avisos (citas por confirmar, suscripción por revisar) salen también en el botón del grupo. El Asistente IA sabe en qué grupo está cada sección para explicar dónde tocar. Una plantilla puede decir en qué grupo va una sección suya con `grupo: "vendo"` o `grupo: "pagina"`. Las pruebas abren secciones con `seccion(p, "Apariencia")` (en `pruebas/lib/comun.js`), que pasa por los grupos hasta encontrarla.

## Ver tu página mientras editas (panel del cliente)

En la computadora, a la derecha del panel hay un teléfono con tu página que cambia con cada cambio. En el teléfono y la tableta, en las secciones donde se edita la página (Hoy, Mi negocio, el menú, Apariencia…), tu página queda **chiquita en una esquina**, encima de la barra de guardar: al tocarla se abre en grande y «Volver a editar» la deja chiquita otra vez. La **×** la oculta (se recuerda en ese teléfono) y **«Ver mi página»** la trae de vuelta. Mientras el dueño escribe en un campo de texto, la página chiquita se aparta (se desvanece hacia abajo) para no tapar lo que escribe, y vuelve sola al salir del campo (`body.escribiendo` en `panel/panel.js`). En teléfonos de 420 px o menos es un poco más chica (100 × 200 px). En Ventas, Agenda, Stock, Compartir, Mis páginas, Mi suscripción y Fallas no sale.

**Buscador en las listas largas:** cuando una lista del panel pasa de 12 cosas (los productos de «Lo que vendes», el menú, los servicios…), arriba sale **«Buscar por nombre»**. Busca sin importar tildes ni mayúsculas («lampara» encuentra «Lámpara»), esconde las categorías que quedan vacías y, si no hay nada, dice «No hay nada con ese nombre.». Con 12 o menos no sale (`lista` en `core/campos.js`).

## Primeros pasos (panel del cliente)

Arriba de **Hoy** sale una lista con barra de progreso («2 de 6 listos») con lo que necesita una página para empezar a recibir pedidos: **poner su WhatsApp** (en rojo: sin él no llega nada), **cambiar los productos y precios de ejemplo**, **subir el logo**, **poner sus formas de pago**, **revisar horario y dirección** y **compartir su enlace**. Cada paso se marca solo al completarlo y su botón lleva directo al campo (lo resalta). Los que no se pueden saber solos tienen «Lo dejo así». Al terminar sale «¡Tu página está lista!». La lista se puede ocultar; si la oculta sin haber puesto el WhatsApp, queda un aviso rojo en Hoy. Lo que revisó y si compartió el enlace se recuerda en ese teléfono. Cada plantilla puede cambiar el texto del paso de productos (`textosPanel.pasoCatalogo`).

## Guía para armar tu página (panel del cliente)

Una página recién creada (de menos de 7 días, sin logo y todavía con los productos de ejemplo) abre el panel en la guía **«Arma tu página»**. También se abre al terminar el registro y con el botón **«Armar mi página paso a paso»** (o «Seguir armando mi página») de la lista de **Primeros pasos**. Mientras está en la guía se esconde el menú del panel, para que vaya en orden:

1. **Negocio:** nombre, eslogan, logo y su WhatsApp.
2. **Lo que vende** (el nombre cambia por plantilla: «Tus rellenos», «Tus servicios», «Tus prendas»…): la lista de productos con sus categorías. Si la plantilla tiene Asistente IA y todavía no cargó nada suyo, arriba le pregunta **«¿Cómo quieres cargar lo que vendes?»** con dos opciones: **«📸 Con una foto»** (marcada «Recomendado: más rápido», lo lleva al Asistente IA) o **«✍️ Lo agrego yo a mano»** (se queda en la lista). La IA es solo una recomendación, nunca obligatoria; si elige a mano no se lo vuelve a preguntar en ese teléfono y queda un atajo pequeño al Asistente.
3. **Colores:** temas, colores, letras y fotos de portada, con enlace a toda la Apariencia.
4. **Pagos:** cómo le piden (delivery, para llevar…) y sus formas de pago, con enlace a Entregas y pagos.
5. **¡Lista!:** lo que le falta (con «Arreglar» en cada cosa; el WhatsApp en rojo), su enlace para compartir (WhatsApp, copiar, abrir) y, si no lo tiene, el código para recuperar la contraseña.

Arriba van los 5 pasos con su número (✓ los que ya están). «Guardar y seguir» guarda y pasa al siguiente; si falta el nombre del negocio, lo lleva al campo. «Salir de la guía» vuelve al panel normal y si sale a ver algo (por ejemplo el horario) le queda «Volver a la guía» en el mismo paso. En qué paso iba se recuerda en ese teléfono. Está en `panel/panel.js` (`pintarGuia`, `pasosGuia`, `pasoListo`).

## Quitar los productos de ejemplo

Cada plantilla trae productos de ejemplo. Cuando el dueño agrega **el primero suyo**, sale **«¿Quitamos los ejemplos de la plantilla?»** con cuántos quedan («20 rellenos y 12 bebidas de ejemplo») y dos botones: **«Sí, quitarlos»** y **«Todavía no»**. Si dice que todavía no, queda una línea pequeña con «Quitarlos» para cuando quiera.

- Solo se quita lo que sigue **igual** al ejemplo de la plantilla: lo que agregó o cambió (aunque sea el precio o la foto) se queda.
- Las categorías de ejemplo que usa algún producto suyo se quedan; las que nadie usa se van.
- Mientras no guarde, sale **«Deshacer»** y todo vuelve a su lugar. Al guardar, su página queda solo con lo suyo.
- Funciona en todas las plantillas que tienen lista de productos (en la Arepera quita rellenos y bebidas; en la Farmacia productos, departamentos y categorías). La de **Producto estrella** no tiene lista de productos, así que no sale.
- Sale en la guía y también en la sección normal de productos del panel (`ejemplos`, `quitarEjemplos` en `panel/panel.js`).

## El usuario al entrar

El usuario es el mismo de la página: el que sale en su enlace (`tiendo.store/?n=mi-negocio`), y así lo dice la ayuda debajo del campo. Para que nadie se quede afuera por cómo lo escribe, la pantalla de entrar y la de recuperar la contraseña entienden también el nombre del negocio («Alele Makeup» → `alele-makeup`, como lo arma el registro), el enlace pegado (`tiendo.store/?n=alele-makeup` o `alele-makeup.tiendo.store`) y una @ delante como en Instagram; un usuario bien escrito no se toca (`EU.usuarioDe` en `core/api.js`). Si el usuario o la contraseña no coinciden, el panel pregunta a la base (`eu_usuario_libre`) si alguna página tiene ese usuario: si ninguna lo tiene, dice «No hay ninguna página con el usuario…» en vez del aviso general, y si escribió un correo le explica que el usuario no es su correo. La ventana de bienvenida del registro también le dice su usuario («Para entrar a este panel usa el usuario…»). Ver `pruebas/entrada.test.js`.

**La sesión** queda abierta en el teléfono y se renueva sola cada hora (`core/api.js`). Una falla pasajera al renovarla (sin internet, «demasiados intentos» o el servidor caído) no saca al dueño: el panel dice qué pasó y ofrece «Intentar de nuevo». Si el token ya no sirve (por ejemplo, porque cambió la contraseña con su código en otro teléfono), lo manda a entrar en vez de abrir el panel a medias. Si al guardar la sesión ya no sirve, lo lleva a entrar con su usuario puesto y, al volver, le ofrece «Recuperarlos»: sus cambios quedaron en el teléfono. Con el panel abierto en dos pestañas (o en la app y el navegador), la que renueva primero comparte su sesión con la otra en vez de dejarla afuera. El panel y el administrador usan `exigeSesion`; el registro no.

## Recuperar la contraseña con el código

Las cuentas entran con un correo interno que no existe, así que no se puede mandar un correo de recuperación. En su lugar, cada negocio tiene un **código de recuperación** (como `K7QM-3XHP-9TAD`): se ofrece al registrarse, es un paso de **Primeros pasos** y se crea o cambia en **Mi suscripción**. Se muestra una sola vez, con botones para copiarlo o enviárselo a su propio WhatsApp. En la pantalla de entrada, **«¿Se te olvidó la contraseña? Cámbiala con tu código»** pide usuario, código y contraseña nueva, y entra solo. El código se guarda cifrado, sirve una sola vez, cierra las otras sesiones y tiene límite de 5 intentos por usuario y 10 por conexión cada hora. No sirve para las cuentas de administración. Si no tiene el código, sigue el enlace a tu WhatsApp (y en el panel de administración puedes ponerle una contraseña nueva). Ver `sql/2026-11-30_recuperar_clave.sql`.

## Términos y privacidad

`/terminos/` y `/privacidad/` (estilo en `core/legal.css`), enlazadas en el pie de la portada, debajo del botón del registro («Al crear tu página aceptas…») y en la entrada y Mi suscripción del panel. Están escritas según cómo funciona Tiendo hoy (qué se guarda y qué no, proveedores, plazos). Son un punto de partida razonable, no asesoría legal: si cambias precios, devoluciones o qué datos se guardan, actualízalas y cambia la fecha.

## Fallas y sugerencias (panel del cliente)

En el panel de cada negocio hay una sección **Fallas y sugerencias** (la última pestaña, y también con dos botones al pie de **Hoy**): **Reportar una falla** o **Enviar una recomendación**. El cliente elige el tipo, la parte de la app y escribe qué pasó; al tocar **Escribir el correo** se abre su correo con todo listo para **eudigitalsolutions@gmail.com**, con el asunto `[Falla] Tiendo — Negocio` o `[Recomendación] Tiendo — Negocio`, y al final los datos que ayudan a encontrar la falla (página, enlace, plantilla, plan, teléfono o computadora, navegador y fecha). Si su teléfono no tiene correo configurado, puede copiar el mensaje y el correo. El correo se cambia en `core/config.js` (`correoSoporte`).

## Pedidos y estadísticas

Cuando un cliente final toca **Enviar por WhatsApp** en una página, el pedido queda guardado: productos, total, tipo de entrega y forma de pago. No se guardan nombres, teléfonos ni direcciones (con los vendedores activados queda una huella del teléfono, ver «Vendedores»; con la tarjeta de sellos, el nombre y el número de quien quiso sumar, ver «Tarjeta de sellos»; en Repuestos y Motos, los clientes que el dueño anota a mano, ver «Recordatorios»).

- El dueño ve en su panel, en **Mis pedidos**, los pedidos de hoy, de la semana y del mes, un gráfico de los últimos 14 días, lo que más le piden y sus últimos pedidos. En **Hoy** le sale el resumen.
- Tú lo ves en la ficha de cada cliente. Sirve para mostrarle lo que le trae la página cuando le toca renovar.
- Si un cliente toca enviar dos veces con el mismo pedido, cuenta una. Las demos no cuentan.
- Los pedidos de más de 13 meses se borran solos.

## Quien compra: sus datos y "Repetir pedido"

En todas las plantillas, cuando alguien envía un pedido, su teléfono recuerda su nombre, su dirección, el tipo de entrega, la forma de pago y lo que pidió. La próxima vez que entra a esa página:

- El nombre y la dirección ya están escritos, con el aviso "Pusimos los datos de tu último pedido. **Borrarlos**" (por si el teléfono es compartido).
- Si su carrito está vacío, arriba le sale **"¿Lo mismo de la otra vez?"** con lo que pidió y el botón **Repetir pedido**. Al tocarlo, el pedido vuelve al carrito con los **precios de hoy**, sin lo que se haya agotado o ya no exista, y se abre para que lo revise y lo envíe.
- Todo queda **solo en el teléfono de quien compra** (no se guarda en la base de datos) y por separado para cada negocio.
- En la vista previa del panel no aparece nada de esto.
- Código: `EU.cliente` en `core/sitio.js` (guardar, rellenar y el aviso) y, en cada `t/<plantilla>/app.js`, cómo se guarda y se vuelve a armar su carrito. La pizzería recalcula el precio de las pizzas armadas por el cliente con los ingredientes de hoy.

## Visitas

Cada página cuenta cuántas personas la abren: una visita por teléfono y por día (el teléfono lo recuerda). No se guarda nada de la persona, solo el número de visitas de cada día. El teléfono donde el dueño tiene abierto su panel no cuenta.

- En el panel del cliente, **Hoy** tiene la tarjeta **"Visitas a tu página"**: el total de visitas desde que abrió su página (en grande), más hoy, últimos 7 días y este mes, con el botón «Compartir mi enlace» (si nadie ha entrado, lo invita a compartir el enlace). También muestra "Visitas hoy" junto a los pedidos, y **Mis pedidos** tiene "Visitas a tu página" (hoy, 7 días, este mes), "Visitas por día" y, con 10 visitas o más, "de cada 100 personas que entraron, N te hicieron un pedido".
- Base de datos: tabla `eu_visitas` (cada dueño solo ve las suyas), función `eu_registrar_visita` (solo suma en páginas activas, con tope por día) y `eu_resumen_pedidos` trae `visitas`. Se borran solas después de 13 meses. Ver `sql/2026-11-25_visitas.sql`.
- Se cuentan desde el 25 de noviembre de 2026.

## Idiomas: español, inglés, portugués e italiano

Las páginas de los negocios se ven en el idioma del teléfono de quien las abre (si su teléfono tiene español entre sus idiomas, en español), y arriba hay una barra delgada **🌐 Español · English · Português · Italiano** para cambiarlo. La elección queda guardada en ese teléfono, y también se puede mandar un enlace con `?lang=en`, `pt` o `it`.

- **Se traducen solos** los botones, avisos, horario, formas de pago, delivery, cupones, "Repetir pedido", el mapa, etc. El diccionario está en `core/idiomas.js`: cada texto en español con sus tres traducciones, más unos patrones para textos con números o nombres ("Cerrado, abre mañana a las 5 pm"). Traduce también lo que aparece después (carrito, avisos), sin tocar el código de cada plantilla.
- **Lo que escribe el dueño** (productos, categorías, ingredientes) sale traducido si lo llenó en su panel: cada elemento tiene una parte plegable **"En otros idiomas (opcional)"** con nombre y descripción en inglés, portugués e italiano (se guarda en `i18n`). Lo que deje vacío sale en español.
- **El pedido le llega al negocio en español**, con una línea al final: "🌐 El cliente vio la página en inglés." Los productos que el dueño tradujo salen con el nombre que vio el cliente.
- En el panel, **Apariencia > Idiomas** permite ocultar la barra; la página igual sale en el idioma del teléfono. La vista previa del panel siempre está en español.
- Para agregar un texto nuevo a una plantilla: escríbelo en español como siempre y agrégalo al diccionario de `core/idiomas.js` con sus tres traducciones. Un texto que no esté en el diccionario sale en español.
- Los productos de las demos no están traducidos (son de ejemplo): en otro idioma, sus nombres salen en español.

## La plataforma en cuatro idiomas (portada, registro y panel)

La portada, el registro y el panel del dueño también se ven en español, inglés, portugués o italiano.

- **Portada:** selector 🌐 en el encabezado. Abre sola en el idioma del teléfono (si tiene español, en español).
- **Registro:** el campo **"El idioma de tu panel"** (y el selector de arriba). Al cambiarlo, la página se vuelve a abrir en ese idioma sin perder lo que ya escribió (menos la contraseña).
- **Panel:** el idioma se guarda en la cuenta (`eu_cuentas.idioma`). Recién registrado se guarda el que eligió; después el panel se abre en el idioma de la cuenta en cualquier teléfono. Se cambia en **Mi suscripción > Idioma del panel**, y también hay selector en la pantalla de entrada.
- **Tu panel de administración** queda en español y muestra el idioma de cada cliente: una etiqueta 🌐 en su ficha (si no es español) y "Idioma: …" al abrirlo.
- Los textos están en `core/idiomas-plataforma.js` (usa el mismo traductor de `core/idiomas.js`). Para un texto nuevo del panel o la portada, súmalo ahí con sus tres traducciones; si falta, sale en español.
- Los campos de cada plantilla en el panel (etiquetas, ayudas y ejemplos de `t/PLANTILLA/datos.js`) están aparte, en `core/idiomas-campos.js`: son unos 950 textos y solo se descargan en el panel cuando no está en español. Si agregas un campo a una plantilla, suma ahí su etiqueta, su ayuda y su ejemplo.
- Base de datos: columna `idioma` en `eu_cuentas` y función `eu_poner_idioma` (cada dueño solo cambia el de su cuenta). Ver `sql/2026-11-26_idioma_cuenta.sql`.
- El menú de muestra con el que arranca cada página sigue en español: el dueño lo cambia por el suyo.

## Delivery por distancia y ubicación del cliente

En el panel del cliente, **Entregas y pagos > Cómo cobras el delivery**:

- **Precio fijo** (como antes): un solo costo, o 0 si cambia según la zona.
- **Según la distancia**: el dueño marca **dónde está su local** (con su ubicación estando en el local, marcándolo en el mapa o pegando un enlace largo de Google Maps) y arma su tabla de **precios por distancia** (de fábrica: hasta 10 km $1, hasta 20 km $2, hasta 30 km $3; se cambia, se agregan o se quitan tramos).

Quien compra, al elegir delivery, toca **📍 Usar mi ubicación** o **Marcarla en el mapa**. La página le dice "Estás a unos 7,1 km. Delivery: $1.00" y lo suma al total. Si está más lejos que el último tramo, le dice que está fuera de la zona y que el costo se le confirma por WhatsApp. Con precio fijo, la ubicación es opcional y sirve para el repartidor. En los dos casos el mensaje de WhatsApp lleva el enlace de Google Maps de la ubicación.

- Gratis, sin Google: la distancia es en línea recta multiplicada por 1,3 para acercarla a lo que se recorre por la calle. Es aproximada.
- El mapa usa Leaflet, guardado en `core/vendor/leaflet-1.9.4/` (licencia BSD), y los mapas gratuitos de OpenStreetMap. Solo se descarga cuando alguien abre el mapa.
- La ubicación de quien compra queda solo en su teléfono ("Borrarlos" también la quita).
- Código: `core/mapa.js` (`EU.geo`: distancia, GPS, enlaces y el mapa), `EU.envio` en `core/sitio.js` (precio, recuadro y líneas del mensaje) y el campo `ubicacion` en `core/campos.js`. La boutique no cobra delivery, así que no lo usa.

## Envío por encomienda (MRW, Zoom, Tealca…)

Apagado de fábrica. El dueño lo prende en **Entregas y pagos > Envíos por encomienda a todo el país** (solo en las tiendas: Agropecuaria, Bodegón, De Todito, Farmacia, Motos, Repuestos y Tecnología, que dicen `encomienda: true` en su `datos.js`). Ahí también pone:

- **Empresas con las que envías**, separadas por comas. Vacío en Venezuela = MRW, Zoom, Tealca y Domesa; en otros países, quien compra escribe la empresa.
- **Quién paga el envío**: el cliente al retirar (cobro a destino, la opción de fábrica) o «se lo sumo al pedido» (se confirma por WhatsApp). En los dos casos el envío **no se suma al total** de la página.
- **Nota** opcional (ej.: «Despachamos lunes, miércoles y viernes»). Sin nota sale una explicación según quién paga.

Quien compra ve **Envío por encomienda** junto a «Delivery» y «Paso a buscarlo». Al elegirlo se esconde la dirección del delivery y sale un cuadro con los botones de las empresas, nombre de quien recibe (opcional), cédula (o el documento del país), teléfono, estado y ciudad, y agencia donde lo retira. La página no deja enviar hasta tener empresa, cédula, teléfono (7 dígitos o más), destino y agencia. El mensaje de WhatsApp lleva «*Entrega:* Envío por encomienda», la empresa, los datos y «*Costo del envío:* _cobro a destino_» o «_por confirmar_». Las formas de pago son las mismas del delivery. Los datos quedan solo en el teléfono de quien compra (`eu:encomienda:<página>`) para la próxima vez; «Borrarlos» también los quita.

Código: `EU.encomienda` en `core/sitio.js` (cuadro, lo que falta y líneas del mensaje; usa los `.campo` y `.seg` de cada plantilla), estilos en `core/sitio.css`, el campo en `panel/panel.js` (`pedidos.encomienda`). La Boutique tiene aparte su propia entrega «nacional» en su lista de entregas. Prueba: `pruebas/encomienda.test.js`.

## Promociones y cupones

En el panel del cliente, **Promociones**:

- **Descuento para todos**: porcentaje o monto fijo, con compra mínima y último día opcionales. Se aplica solo y sale anunciado arriba de la página (si el dueño no puso su propio texto de promoción en Apariencia).
- **Cupones**: código, porcentaje o monto fijo, compra mínima, fecha de vencimiento y activo/inactivo. El cliente lo escribe en "¿Tienes un cupón de descuento?" dentro de su pedido. También se puede mandar el enlace con el cupón ya puesto: `…?n=negocio&cupon=CODIGO`.
- Si hay descuento para todos y cupón, se usa el que más le conviene al cliente (no se suman). El descuento sale en el pedido, en el total, en los datos de pago y en el mensaje de WhatsApp ("*Cupón AMIGO (20%):* -$2.00"), y el total que queda en "Mis pedidos" ya lo trae descontado.
- Los códigos se guardan con el resto del contenido de la página, que es público. Alguien con conocimientos técnicos podría verlos: no uses cupones de mucho valor. El dueño siempre ve el cupón en el mensaje antes de confirmar el pedido.
- Código: `EU.promos` en `core/sitio.js` (cálculo, casilla del cupón y anuncio) y la línea del descuento en cada `t/<plantilla>/app.js`. El campo de fecha nuevo está en `core/campos.js`.

## Compartir y código QR

En el panel del cliente, **Compartir** tiene:

- Su enlace, con botones para copiarlo y compartirlo.
- Cómo se ve el enlace en WhatsApp: una tarjeta con su nombre, su logo, una foto de su página y sus colores. Se crea sola cuando abre el panel y se actualiza cada vez que guarda.
- Su código QR: un cartel listo para imprimir (con su nombre y su logo) o solo el código.

La vista previa también funciona en Facebook, Instagram, Telegram y X, y el enlace de la portada y el de `/registro/` también tienen la suya. La portada y las demos usan `img/compartir.jpg` y `t/<plantilla>/compartir.jpg` (se hacen con `tools/tarjetas.html`).

## El panel como app

Tus clientes pueden instalar su panel en el teléfono o en la computadora, con su ícono, desde la portada (botón **Descargar app** arriba, la insignia **Descargar la app** debajo del botón de prueba y la sección de la app; donde el navegador lo permite instala con un solo toque, sin ventana intermedia), desde el registro o desde su panel (**Mi suscripción > La app de tu panel**). En Android con Chrome se instala con un toque; en iPhone se hace desde Safari con **Compartir > Agregar a inicio** (la ventana explica los pasos). Tu panel de administración también se instala igual.

## Mascota bailarina

En el panel del cliente, **Apariencia > Mascota bailarina**: elige entre 35 personajes (arepa, pizza, hamburguesa, perro caliente, papas, refresco, sushi, nigiri, taco, empanada, tequeño, dona, helado, cupcake, café, bolsa de compras, vestido, corazón, estrella, botella, pastilla, muela, poste de barbero, lavadora, cesta de mercado, pan, llanta, casco, celular, caja, mazorca, labial, esmalte de uñas, espejo de mano y olla) y 10 bailes. La mascota salta cuando el cliente final agrega algo al pedido o la toca.

- En la arepera y la pizzería viene encendida (arepa y pizza). En las demás viene apagada; cada cliente la enciende si quiere. Todas las plantillas la tienen, también las de citas y el Restaurante.
- Cada plantilla pone primero las suyas en el panel (`mascotas: [...]` en su `datos.js`): la botella en la Licorería, la pastilla en la Farmacia, la muela en el Consultorio, el poste en la Barbería, la lavadora en Lavadoras, la cesta en el Bodegón, el pan en la Panadería, la llanta en Repuestos, el casco en Motos, el celular en Tecnología, la caja en Detodito, la mazorca en la Agropecuaria, el labial en Maquillaje, el esmalte en Uñas, el espejo en el Salón y la olla en el Restaurante. Prueba: `pruebas/apariencia.test.js`.
- Los personajes están en `core/mascotas.js` y los bailes en `core/mascotas.css`. Para verlos todos juntos: `tools/mascotas.html`.

## Administrador: clientes sin editar y abandonados

En **Clientes** hay dos filtros más, con su número:

- **Sin editar**: no cambiaron nada desde que se registraron (sello rojo «Sin tocar»), o la tocaron un poco pero no tienen logo ni fotos propias (sello ámbar «Poco editada»). Sirve para escribirles y ayudarlos a armar su página.
- **Abandonadas**: en prueba, vencidas o suspendidas, y sin ningún cambio en más de 7 días; las más viejas primero.

Cada ficha dice «Entró al panel: …», «Último cambio: …» y «Visitas: N hoy, M en 7 días, T en total» (lo de hoy sale en verde). En **Resumen** está **«Actividad de hoy»**: cuántos entraron al panel, cuántos cambiaron su página, las visitas de todas las páginas, las 5 más visitadas y las fichas de quienes se movieron hoy. En **Clientes** hay dos filtros más: **Entraron hoy** y **Más visitas**.

- «Entró al panel» se anota cada vez que el dueño abre o vuelve a mirar su panel (como mucho una vez cada 10 minutos), aunque ya tuviera la sesión abierta; antes solo se sabía cuando escribía su contraseña. Se cuenta desde el 19 de diciembre de 2026. Tabla `eu_actividad`, funciones `eu_marcar_panel` (la llama el panel) y `eu_admin_actividad` (solo administradores). Ver `sql/2026-12-19_actividad.sql`. Los administradores no se anotan.

Las fotos propias se cuentan en la base con `eu_fotos_propias` (ver `sql/2026-12-16b_admin_fotos_propias.sql`); no cuenta la imagen para compartir que se crea sola. Si esa función faltara, el administrador abre igual, sin estos sellos.

## Plantilla Delicias (plan Pro)

Menú moderno de comida rápida, hecho a partir de la página de Son D'licias pero sin su marca (nombre, logo, fotos con su logo, ciudad, teléfono e Instagram). Está en el área de comida rápida, junto a Burgers.

- **Lo que ve quien compra:** cabecera con el estado del horario, portada con foto, logo, eslogan, horario de la semana, WhatsApp, su red social y la mascota (con un globito al tocarla), buscador, categorías fijas arriba, «Lo más pedido» en carrusel, una franja con foto por categoría, y una hoja para elegir la opción obligatoria (carne, pollo…), los adicionales (hasta triple porción) y la cantidad. El pedido va en dos pasos en el teléfono (productos y entrega) o en una columna fija en la computadora, con «Te puede gustar», cupones, delivery por distancia, formas de pago con sus datos, «¿Lo mismo de la última vez?» y el código del pedido en el mensaje de WhatsApp.
- **Lo que edita el dueño (panel, Menú):** categorías con nombre, nombre corto para el botón, emoji, foto de la franja, nota y el interruptor **Son adicionales** (sus productos se ofrecen al elegir cualquier otro); productos con foto, precio, descripción, **Opciones para elegir**, **Sale en «Lo más pedido»**, **Sugerirlo dentro del pedido** y agotado. En **Apariencia**: foto de la portada, buscador, títulos del carrusel y de las sugerencias, lo que dice la mascota, y los 4 temas (Brasa, Noche, Huerta y Cielo) o sus propios colores.
- Archivos: `t/delicias/` (`index.html`, `app.js`, `datos.js`, fotos en `img/`, letra Poppins en `vendor/`). Los textos fijos en inglés, portugués e italiano están al final de `t/delicias/app.js`.

## Plantilla Licorería (plan Pro)

Catálogo nocturno y elegante (negro y dorado, con 4 temas: Reserva, Clásico, Neón y Esmeralda) hecho sobre la base de Delicias, con todo lo mismo: buscador, «Lo más vendido», franjas con foto, carrito, sugerencias, cupones, delivery por distancia, pagos, «Repetir pedido» e idiomas.

- **Presentaciones con precio:** cada producto puede tener varias (Lata 355 ml $1,20, Six pack $6,50, Caja de 24 $24). El cliente elige una y la tarjeta muestra «desde» la más barata. En el panel se editan en **Presentaciones y precios** (nombre y precio). Si un producto tiene una sola, se agrega de un toque.
- **Aviso de mayoría de edad** al entrar, una vez por teléfono (se apaga o se cambia la edad en Apariencia). No sale en la vista previa del panel.
- **Combos** como categoría, **«No te olvides»** con hielo, refrescos y snacks en el pedido, y una pastilla dorada en la portada («Delivery hasta medianoche»).
- Ilustraciones propias de botellas, latas, hielo y combos (sin marcas) en `t/licoreria/img/`. Ver `sql/2026-11-28_plantilla_licoreria.sql`.

## Plantilla Consultorio (odontólogos, plan Básico)

Página limpia y profesional para consultorios dentales (4 temas: Clínico, Azul confianza, Estética y Noche).

- **Banner con fotos** que cambian solas (hasta 6; en el teléfono la foto va arriba, completa) con el estado (abierto o cerrado), un aviso en pastilla y los **datos de confianza** (+12 años, +4.000 pacientes…).
- **Tratamientos** por categoría con ícono o foto, duración, precio (o «desde») y «se cobra por pieza, mensual…».
- **Presupuesto al instante:** el paciente toca + en los tratamientos, cambia cantidades, ve el total en $ y Bs con tu aviso y tus planes de pago, y lo envía por WhatsApp o pide una evaluación.
- **Agenda de citas:** elige el motivo, el doctor (si hay más de uno), el día y la hora. Las horas salen del horario de atención (Mi negocio → Horario), cada cuánto hay una hora, la anticipación, los días hacia adelante y el descanso del mediodía (Citas y presupuestos). Al tocar «Apartar mi hora» la hora queda **apartada** y ya no le sale a nadie más (ver «Agenda de horas» más abajo); luego el paciente puede avisar por WhatsApp con nombre, cédula, si es primera vez y una nota.
- **Fotos del consultorio** con visor a pantalla completa, **equipo** (foto, especialidad, estudios o registro), **opiniones** y **preguntas frecuentes**.
- En el panel tiene la pestaña **Agenda**, dice «WhatsApp que recibe las citas» y «Hoy no atendemos», y no salen los cupones. Las citas y presupuestos enviados cuentan en «Estadísticas».
- **Títulos de la página** (panel → «Títulos de la página», contenido `titulos: { cita, boton, tratEtiqueta, trat, tratSub, navCons, consEtiqueta, consSub, equipoEtiqueta, equipo, opEtiqueta, op, pregEtiqueta, preg, llamado, llamadoSub, contacto }`): el dueño cambia los títulos fijos para otro tipo de negocio (una agencia, un estudio…). Vacío = el de la plantilla. Si cambia `tratEtiqueta` (ej. «Servicios»), los botones dicen «Ver servicios», «Agregar más servicios». Con `cita` (ej. «asesoría»), la página en español cambia «cita/citas/Cita» en los textos fijos, en los de `tr()` y en el mensaje de WhatsApp. Prueba: `pruebas/titulos.test.js`.
- Ilustraciones propias del consultorio y del equipo en `t/consultorio/img/`. Ver `sql/2026-11-29_plantilla_consultorio.sql`.

## Plantilla Barbería (plan Básico)

Estilo de barbería clásica: oscura y dorada, letras altas y la franja de rayas roja, blanca y azul (se puede quitar). 4 temas: Clásica, Vintage, Urbana y Blanca.

- **Carta de servicios** por categoría (Cortes, Barba y afeitado, Combos, Extras) con puntos guía, precio (o «desde»), duración y «El más pedido».
- **Reserva:** el cliente toca + en uno o varios servicios (o los marca en la hoja), elige barbero, día y hora, y la **aparta** (ver «Agenda de horas»); luego puede avisarte por WhatsApp con los servicios, el total y la duración. Solo se ofrecen las horas libres en que **cabe todo antes de cerrar** (por ejemplo, un combo de 70 minutos no sale a las 7:00 si cierras a las 8:00), sin pisar el descanso y con la anticipación que elijas.
- **Barberos** con foto, especialidad, Instagram y **días que trabaja**: si el cliente elige a uno, solo ve esos días. Botón «Reservar con…».
- **Galería de cortes** (fotos verticales, hasta 24) y **fotos del local**, las dos con visor a pantalla completa. Opiniones y preguntas frecuentes.
- En el panel: Agenda, Estadísticas, Servicios, Fotos y barberos, Reservas, y Opiniones y preguntas. Dice «WhatsApp que recibe las reservas», sin cupones.
- Ilustraciones propias del local, herramientas, cortes y barberos en `t/barberia/img/`. Ver `sql/2026-11-29_plantilla_barberia.sql`.

## Stock de productos (todas menos las de citas: Consultorio, Barbería, Maquillaje, Uñas y Salón)

En el panel, la pestaña **Stock** (después de «Mis pedidos») lista los productos de la plantilla y el dueño escribe cuántas unidades tiene.

- **Vacío = sin límite** (como antes). En **0** el producto sale agotado en la página aunque no lo marque en «Hoy». Con pocas unidades la página muestra **«Quedan 3»** (desde cuántas se ve lo elige el dueño; 0 = nunca).
- **Cada pedido enviado descuenta** lo pedido en la base de datos (se puede apagar con «Descontar con cada pedido»). Si alguien quiere más de lo que hay, la página no lo deja y avisa «Solo quedan 2 de…». Antes de enviar se revisa todo el pedido.
- Las cantidades **se guardan solas** al escribirlas o tocar − / +, y no se pisan con «Guardar» (van en su propia tabla, `eu_stock`). «Descontar con cada pedido» y el aviso sí van con «Guardar».
- En **Hoy** sale la tarjeta **Stock bajo** con lo agotado y lo que está por acabarse.
- Arriba del Stock sale cuántos productos lleva, cuántos están agotados y el **valor del inventario** (unidades × precio de venta; en la farmacia lo vencido no suma), con el botón **«Descargar inventario (Excel)»**: producto, presentación, unidades de hoy, precio, valor y el total (en farmacia y panadería, también «Vence» o «Cada día vuelve a»).
- Qué lleva stock en cada plantilla:
  - **Burgers, Sushi, Delicias:** cada producto (en Delicias, los adicionales también descuentan).
  - **Licorería:** cada producto; si tiene presentaciones (botella de 1 L, 1,75 L…), por presentación.
  - **Pizzería:** las pizzas de la casa (en cualquier tamaño) y las bebidas (por tamaño si tiene dos). Los ingredientes se siguen marcando agotados en «Hoy».
  - **Arepera:** las bebidas (las arepas se arman; los rellenos se marcan agotados en «Hoy»).
  - **Boutique:** por talla de cada prenda (todas las combinaciones de color de esa talla cuentan juntas).
  - **Lavadoras:** los productos (jabón, suavizante…); las lavadoras se alquilan y siguen con «ocupadas ahora».
  - **Bodegón:** cada producto; si tiene tamaños (¼ kg, ½ kg, 1 kg; cartón de 15 o de 30…), por tamaño.
  - **Farmacia:** cada producto; si tiene presentaciones (caja de 10, caja de 20…), por presentación. Cada fila tiene además su **fecha de vencimiento** (mes y año).
  - **Panadería:** cada producto; si tiene presentaciones (unidad, bolsa de 6…), por presentación. Cada fila tiene además **«Cada día vuelve a»** para lo que se hace todos los días.
- **Inventario (farmacia y panadería):**
  - **«Cada día vuelve a» (panadería):** al empezar el día (en la hora del negocio) la cantidad vuelve sola a ese número; lo que el dueño cambie hoy vale solo por hoy. En la página lo que se acabó dice **«Se acabó por hoy»** en vez de «Agotado», y en «Hoy» del panel la lista se llama igual.
  - **«Vence» (farmacia):** mes y año del lote que vence primero (vale hasta el último día de ese mes). Lo vencido **sale agotado** en la página aunque tenga unidades. En **Hoy** sale la tarjeta **Por vencer** con lo vencido y lo que vence pronto («Vence en 12 días»); con cuántos días de anticipación avisa se elige en el Stock («Avisarme antes de que venza», de entrada 90 días).
  - Ver `sql/2026-12-06_inventario.sql` (columnas `diario`, `dia` y `vence` de `eu_stock`; el registro de pedidos pone el stock del día antes de descontar). Para activarlo en otra plantilla: `stockDiario: true` o `stockVence: true` en su `datos.js`.
- **Contra abusos:** una misma conexión descuenta stock en hasta 8 pedidos por hora en cada negocio; nunca baja de 0.
- Para otra plantilla nueva: en su `datos.js` va `stock: [{ ruta, titulo, variantes? }]`, y en su `app.js` se usa `EU.stock.alcanza(clave, cantidad, nombre)` al sumar, `EU.stock.etiqueta(clave)` para el «Quedan 3», `EU.stock.revisar(usos)` antes de enviar y `stock: usos` en `EU.registrarPedido`. Ver `sql/2026-11-30_stock.sql` y el bloque «Stock de productos» de `core/sitio.js`.

## Agenda de horas (Consultorio, Barbería, Maquillaje, Uñas y Salón)

Las plantillas con citas apartan la hora de verdad, así dos clientes no toman la misma.

- **En la página:** el cliente elige servicio, profesional (o «el que esté libre»), día y hora, escribe su nombre y su teléfono y toca **«Apartar mi hora»**. Las horas ocupadas salen tachadas y los días llenos no se ofrecen. Cada profesional atiende una cita a la vez y, en total, no se aparta más de una cita por profesional a la misma hora. Si dos personas tocan la misma hora a la vez, la base de datos deja pasar solo a una; a la otra le dice «Esa hora ya se ocupó» y le vuelve a mostrar las libres. Después puede avisar por WhatsApp con un botón.
- **Topes contra abusos:** hasta 10 citas por hora desde una misma conexión y 3 citas activas por teléfono en cada página; nada en el pasado, ni a más de 120 días, ni de más de 12 horas (un día de novia con prueba, maquillaje y peinado puede pasar de 8).
- **En el panel (pestaña Agenda):** las citas por día (Hoy, Mañana…) con Próximas, Por confirmar y Pasadas (60 días). Cada cita trae el teléfono, el servicio, el profesional, la nota y, en el consultorio, la cédula y si es primera vez. Botones: **Confirmar por WhatsApp** (abre el mensaje listo para el cliente), **Recordarle**, **Ya vino**, **Cancelar** (la hora vuelve a quedar libre) y **Avisarle** si la cancelaste. El número rojo en la pestaña son las citas por confirmar, y en «Hoy» sale la **Agenda de hoy**. Se actualiza sola cada minuto mientras está abierta.
- **Aviso al teléfono de cada cita nueva:** arriba de la Agenda, el dueño toca **Activar avisos** en cada teléfono donde los quiera. Cada vez que un cliente aparta una hora en la página le llega una notificación, aunque tenga el panel cerrado: «Nueva cita: Ana Pérez», con «vie, 4 dic., 10:00 a. m. · Limpieza dental · con Dra. Salas» debajo (en la Barbería dice «Nueva reserva»). Al tocarla se abre la Agenda. Avisa solo de las citas apartadas desde la página (no de las que agrega el dueño) y una sola vez por cita, en el idioma del panel. Ahí mismo puede mandarse una prueba o desactivarlos. En Android, con Chrome; en iPhone, primero hay que agregar el panel a la pantalla de inicio (Compartir → «Agregar a inicio») y abrirlo desde ese ícono.
- **Agregar una cita:** para las que te piden por teléfono o en persona (quedan confirmadas). Avisa si ya hay algo a esa hora.
- **Bloquear horas:** almuerzo, una diligencia o vacaciones, para un profesional o para todo el negocio, uno o varios días (hasta 31), por horas o «Todo el día» según el horario. En esas horas la página no ofrece citas.
- Si el dueño apaga «Recibir solicitudes de cita» o la página está en una demo o en la vista previa del panel, no se aparta nada y el botón vuelve a abrir WhatsApp.
- **Datos:** se guardan nombre, teléfono, servicio, hora y nota de cada cita (en las de belleza, también la zona y la dirección si es a domicilio, la hora del evento, el diseño elegido y el abono); solo el dueño los ve (a los visitantes la página solo les dice «ocupada»). Se borran solos 6 meses después de la cita; las fotos de inspiración, a los 60 días. Está explicado en la política de privacidad. Ver `sql/2026-11-30_agenda.sql` y `core/agenda.js`.

## Plantilla Lavadoras (alquiler por horas, plan Básico)

Hecha a partir de la página de clientes de CopoExpress (sin su panel ni su base de datos propia): todo lo que allá estaba fijo en el código ahora se edita en el panel de Tiendo. 4 temas: Agua, Menta, Lila y Noche.

- **Banner** azul con burbujas, fila de lavadoras dibujadas y una **perilla** para elegir las horas con el precio al instante (las tres cosas se pueden apagar en Apariencia).
- **Precios como recibo**: precio por hora, mínimo de horas, hora de noche por zona y «Otros precios» que el dueño agregue.
- **Zonas** (Precios y zonas): cada una con su regla de noche: mismo precio, otro precio por hora o **a convenir**. Se define a qué hora empieza y termina la noche. Se cobra por hora empezada, con el mínimo.
- **Marcas** con su color y detalle; en **Hoy → Marcas ocupadas ahora** se marcan las que están todas alquiladas («ocupadas ahora»).
- **Reserva por WhatsApp**: zona, marca, día y hora de entrega, horas, nombre, teléfono, dirección, forma de pago y nota. El ticket muestra el total, las horas nocturnas, la hora de retiro y los avisos (mínimo o a convenir).
- **Productos a la venta** (Lavadoras y productos): jabón, detergente, suavizante, cloro, desinfectante, ganchos… cada uno con su dibujo (o foto), precio y descripción. En la reserva sale **«¿Le agregas algo?»**: el cliente los agrega con la cantidad que quiera, el ticket muestra alquiler + productos y el mensaje de WhatsApp los lista para llevarlos con la lavadora. Los agotados se marcan en **Hoy → Productos agotados hoy**. Si **«Se pueden pedir productos sin alquilar»** está encendido, la reserva empieza con **«Alquilar lavadora» o «Solo productos»**: con «Solo productos» se ocultan la marca y las horas, se pide la fecha de entrega y el mensaje dice «quiero pedir estos productos (sin alquilar lavadora)». Se puede poner un **costo de entrega** para esos pedidos (0 = sin costo). El enlace `…#productos` abre la página directo en «Solo productos».
- **Cómo funciona** (3 pasos con dibujo), **condiciones**, formas de pago con botón de copiar, y horario y contacto.
- Horario de 24 horas: la página dice «Abierto las 24 horas» (sirve para cualquier plantilla con un día de 00:00 a 00:00).
- Ver `sql/2026-11-30_plantilla_lavadoras.sql`. La app original de CopoExpress (con su panel) sigue aparte en `copoexpress/` de la rama donde está.

## Plantilla Bodegón (víveres y abasto, plan Básico)

Pensada para que el cliente compre rápido desde el teléfono, como en el pasillo de un bodegón. 4 temas: Bodega (rojo y amarillo), Mercado, Azul y Noche.

- **Portada** roja con el nombre, el «hablador» amarillo de **«Delivery gratis en compras desde $10»**, horario y una **repisa dibujada** con los productos (se apaga en Apariencia, donde también se cambian el aviso de la portada, el buscador y el título de las ofertas).
- **Pasillos** (Víveres, Charcutería, Lácteos y huevos, Panadería, Bebidas, Chucherías, Limpieza, Cuidado personal…) en una barra fija con buscador. El dueño agrega, quita o renombra pasillos y elige el dibujo de cada uno.
- **Productos** con precio de anaquel (etiqueta amarilla), **precio de antes** tachado con su «-14 %», precio en bolívares, y **dibujo** (35 para elegir: harina, arroz, aceite, refresco, queso, huevos, jabón, pañales…) o foto. Con varios **tamaños y precios** (¼ kg, ½ kg, 1 kg) el cliente toca «Elegir tamaño» y los agrega desde una hoja. Los marcados en «Ofertas de la semana» salen en una fila arriba.
- **Delivery gratis desde un monto:** en el panel, **Entregas y pagos → «Delivery gratis desde»** (de entrada $10, o lo mismo en la moneda de cada país; en 0 se cobra siempre). La página muestra un **medidor** abajo («Te faltan $3.40 para el delivery gratis»), en el pedido **sugiere productos baratos** para llegar (los marcados con «Sugerirlo para llegar al delivery gratis»), y al llegar el delivery sale **Gratis** tachando el precio normal, en la cuenta y en el mensaje de WhatsApp. Fuera de la zona de reparto no se regala. Sirve para cualquier plantilla nueva que ponga `deliveryGratis: true` en su `datos.js` y use `EU.costoDelivery(subtotal)` y `EU.envio.esGratis / faltaParaGratis`.
- **Pedido** en una hoja (a la derecha en computadora): líneas con − / +, Delivery o «Paso a buscarlo», dirección, «¿Algo que no está en la lista?», forma de pago, cupón, notas y el total. Se manda por WhatsApp y queda en «Mis pedidos».
- Ver `sql/2026-12-04_plantilla_bodegon.sql`.

## Plantilla Farmacia (plan Básico)

Farmacia de barrio con la **cruz de luces** en la portada (encendida si está abierta, apagada si cerró y parpadeando si está de turno). 4 temas: Cruz verde, Azul clínico, Coral y Noche.

- **Departamentos** (Medicinas, Cuidado personal, Cabello, Maquillaje, Bebés y mamás, Snacks y bebidas, Mascotas, Salud en casa): en el inicio salen como mosaicos con su dibujo y color, y arriba como botones fijos con **«Inicio»** siempre a la mano. Cada departamento abre su propia página con sus categorías (Dolor y fiebre, Champú y acondicionador, Comida para perros…), tiene su propio enlace para compartir (`…/#mascotas`) y el botón «atrás» del teléfono vuelve donde estaba. El dueño agrega, quita o renombra departamentos (hasta 12) y categorías (hasta 40). Si borra todos los departamentos, la página vuelve a una sola lista con todas las categorías.
- **«Los más vendidos»** arriba en el inicio: los elige el dueño con «Sale en los más vendidos». Abajo, **«Ofertas de la semana»** con el precio de antes tachado. Los productos con récipe y los controlados nunca salen en esas dos filas.
- **Buscador** por nombre, **componente** (principio activo), laboratorio, síntoma («fiebre»), categoría o departamento. En cada medicina de marca sale **«Genérico desde $1.10»** si hay un genérico con el mismo componente, y su ficha muestra las equivalencias.
- **Carteles de promoción** (panel → Carteles de promoción): «20% en snacks», «15% en comida para perros», «Semana del cabello»… Salen **abajo** en el inicio y al final del departamento que promocionan, con su color, dibujo o foto y un botón para ver esos productos. Cada cartel elige **qué promociona** (un departamento o una categoría), un **descuento automático** (rebaja el precio en la página, en el pedido y en el WhatsApp con «(promo -20%)»), **hasta qué día** dura (en su último día dice «Hoy último día» y después se esconde solo) y se puede **apagar**. El mosaico del departamento dice «Promo» o «Hasta -20%». El descuento nunca toca productos con récipe; si un cartel solo apunta a esos, no muestra porcentaje.
- **Récipe médico** (panel → Farmacia): cada producto es de **venta libre**, **con récipe** o **controlado**.
  - Con «Recibir pedidos de productos con récipe» encendido, el cliente los agrega, confirma que tiene el récipe, manda la foto por WhatsApp y muestra el original al recibir; el mensaje los marca «⚕️ Con récipe». Apagado, dicen «Consultar» y abren WhatsApp.
  - **España y Estados Unidos:** la ley no permite venderlos así, así que siempre dicen «Consultar» y no sale «Cotiza tu receta» (el panel lo explica en esos países).
  - **Controlados:** nunca se piden por la página; dicen «Solo en la farmacia».
  - Botón **«Cotiza tu récipe»** arriba (manda la foto por WhatsApp), y el **farmacéutico responsable** con su registro y el **permiso sanitario** al pie.
- **Farmacia de turno:** en **Hoy** del panel, «Hoy estamos de turno»: la página dice «De turno: abierto las 24 horas» y la cruz parpadea.
- **Servicios** (toma de tensión, glucometría, inyectables, nebulización…) con precio, para que el cliente escriba y aparte.
- **Inventario por presentación y con vencimiento** (ver «Stock de productos»).
- Dibujos propios de cajas, jarabes, champús, labiales, perrarina, papas… (sin marcas) en `t/farmacia/app.js`. Ver `sql/2026-12-06_plantillas_farmacia_panaderia.sql`.

## Plantilla Panadería (plan Básico)

Panadería y pastelería con una **vitrina dibujada** de panes y dulces en la portada. 4 temas: Horno, Pastelería, Trigo y Noche.

- **Letrero «Pan caliente»:** el dueño pone las horas de sus hornadas (7:00 am, 11:00 am, 4:00 pm…). Durante la hora siguiente a cada hornada el letrero se enciende, y el resto del día dice a qué hora sale la próxima.
- **Categorías** (Pan del día, Salados, Dulces, Postres, Café y bebidas, Pasapalos para fiestas, Para la fiesta, Combos de fiesta) con productos por **presentación** (unidad, 3 unidades, bolsa de 6, mediano o grande…). Lo que se acabó dice **«Se acabó por hoy»**.
- **Tortas por encargo** (panel → Tortas por encargo, se apaga con «Recibir encargos de tortas»): el cliente toca **«Arma tu torta»** y elige tamaño (con porciones y pisos), bizcocho, relleno, cubierta, decoración (velitas, fresas, flores, topper, foto comestible…) y un mensaje escrito; la **va viendo dibujada** mientras la arma, con el precio al instante. Elige el día y la hora de entrega a partir de la **anticipación** que pone el dueño (48 horas de entrada). El dueño edita cada lista con sus precios, y puede poner fotos de sus tortas y una nota.
- **Encargos con abono:** las categorías marcadas «Se encarga con anticipación» (pasapalos, combos de fiesta) piden día y hora con sus propias horas de anticipación. Si el pedido lleva algo encargado, la cuenta muestra el **abono para apartar** (50% de entrada; 0 = sin abono) y lo que resta al recibir, y los datos de pago se dan por el abono.
- **Fiestas** (panel → Fiestas, se apaga con «Vender cosas para fiestas»): la **calculadora «¿Cuántos invitados?»** recomienda la torta que alcanza y cuántos pasapalos pedir («2 cientos») según los pasapalos por invitado que ponga el dueño (10 de entrada). Apagado, se esconden la calculadora y las categorías marcadas «Es de fiestas».
- **Inventario del día** con «Cada día vuelve a» (ver «Stock de productos»).
- Dibujos propios de canillas, cachitos, golfeados, tortas, pasapalos, globos… en `t/panaderia/app.js`. Ver `sql/2026-12-06_plantillas_farmacia_panaderia.sql`.

## Plantillas de belleza: Maquillaje, Uñas y Salón de belleza (plan Básico)

Tres plantillas para que las clientas aparten su cita solas desde el teléfono. Cada una tiene su propio estilo y 4 temas, y todas usan el mismo motor de reservas (`core/belleza.js` y `core/belleza.css`) con la **Agenda de horas** de verdad.

**Lo que tienen las tres:**

- **Reserva en una hoja:** la clienta elige uno o varios servicios (las duraciones se suman y solo salen las horas en que **cabe todo antes de cerrar**), con quién (o «la que esté libre»), el día y la hora, y toca **«Apartar mi hora»**. Arriba, en la portada, sale **«Próxima cita libre: Hoy, 12:30 pm»**. Después puede mandar el resumen por WhatsApp con un botón.
- **Abono para apartar** (Reservas y abono): lo decide el dueño. Puede ser un porcentaje o un monto fijo, con sus condiciones («Si cancelas con 48 horas…»). La clienta ve cuánto abonar y los datos de pago del país, y manda la captura por WhatsApp. Tiendo no toca ese dinero.
- **Quién atiende** con foto, especialidad, Instagram y **días que trabaja**: si la eligen, solo se ven esos días. **Trabajos** y **fotos del local** con visor a pantalla completa, opiniones y preguntas frecuentes.
- En el panel: **Agenda** (con avisos al teléfono), **Estadísticas** y las secciones de cada plantilla. En la Agenda, cada cita muestra además lo que trae: «A domicilio · Altamira · Recargo $8» y la dirección con enlace al mapa, «Evento a las 7:30 pm», «Diseño: Francés con brillo», «Abono $15 · Pago móvil» y el botón **«Ver foto de inspiración»**.

**Maquillaje (estilo «Camerino de Miss»):** oscuro, ciruela y dorado. Temas: Camerino, Champaña, Noche dorada y Nupcial.

- **Portada:** el espejo de camerino con bombillos y la foto (hasta 6, cambian solas), un aviso en cinta rosada («Novias 2027: aparta tu fecha») y los datos de confianza en placas doradas.
- **Looks** (novia, quinceañera, graduación, noche, editorial, fantasía…) con foto, banda de satén, precio y duración. Los servicios sin foto (pestañas, peinado) salen en lista como extras.
- **A domicilio** (panel → A domicilio): la clienta elige ir al estudio o que la maquilladora vaya; escoge su **zona** y se suma su **recargo** (o un recargo fijo si no hay zonas) y escribe la dirección. El **tiempo de traslado** se aparta en la agenda después de cada cita a domicilio. Con «También atiendo en mi estudio» apagado, todo es a domicilio.
- **Hora del evento:** la clienta dice a qué hora es su evento y la página le **recomienda a qué hora empezar**: la hora libre más tarde con la que termina a tiempo (1 hora antes del evento si es en el estudio, para que le dé tiempo de llegar; 30 minutos antes si es a domicilio). Se apaga con «Preguntar la hora del evento».
- Se puede reservar hasta **120 días** adelante (las novias apartan con meses).

**Uñas (estilo «Pared de esmaltes»):** verde laca con rosa y lila. Temas: Laca verde, Nude, Rojo cereza y Lila cromo.

- **Servicios como frascos de esmalte** en repisas: cada uno con el **color** y la **tapa** que elija el dueño, el nombre y el precio en la etiqueta, y «El más pedido» colgado. Se tocan para elegirlos.
- **Galería de diseños** (panel → Diseños, hasta 24): la clienta marca **«Quiero este»** y el diseño, con lo que suma al precio, va en la reserva.
- **Foto de inspiración:** al reservar puede subir una foto de lo que quiere (se apaga en Diseños).
- **Portada:** la foto enmarcada (hasta 4) con los datos de confianza al pie.

**Salón de belleza (estilo «Agenda de recepción»):** la tapa fucsia de una agenda con espiral, fotos pegadas y una nota adhesiva. Temas: Fucsia, Turquesa, Vino y Noche.

- **«Hoy»:** las horas libres de hoy de cada estilista en columnas, como la agenda de la recepción. Se toca una hora libre y se aparta.
- **Lista de precios con pestañas de color** por área (Peluquería, Color, Uñas y pies, Cejas y pestañas, Faciales, Maquillaje, Paquetes…; hasta 10), cada área con su foto y su descripción. La letra de la pestaña se pone sola en blanco o negro para que se lea.
- **Varios servicios en una cita** de distintas áreas. En «¿Con quién?» solo salen quienes hacen **todo** lo elegido (cada persona marca «Qué hace» en el panel; si no marca nada, sale para todo).
- **Trabajos** (hasta 24) con el color de su área, y **foto de referencia** al reservar (se apaga en Reservas y abono).

**La foto de inspiración, por dentro:**

- El teléfono de la clienta la achica antes de subirla (900 px, menos de 1 MB) y solo sube **después** de apartar la cita: queda atada a esa cita (`eu-ideas/<página>/<cita>.webp`). La base de datos solo deja subir una foto por cita, en los 15 minutos siguientes a apartarla, de una cita de la página que siga activa y con la foto encendida, y nunca reemplazar una que ya está.
- Va a un depósito **privado** (`eu-ideas`): solo el dueño de la página la ve, desde su Agenda, y la puede guardar. Si no subió (sin internet), la cita queda apartada igual y el mensaje de WhatsApp no dice que hay foto.
- **Se borran solas a los 60 días:** la función `eu-avisos` borra las vencidas (hasta 100 por vez) cada vez que alguien aparta una cita en cualquier página, y además cada madrugada, cuando la tarea **Respaldo diario** de GitHub se lo pide (`{ accion: "limpiar" }`, sin secretos: solo puede borrar fotos vencidas). Al borrar una página se borran también sus fotos.
- Ver `sql/2026-12-09_plantillas_belleza.sql` (plantillas permitidas, cupo por persona, citas de hasta 12 horas, el depósito `eu-ideas` con sus permisos y `eu_ideas_vencidas`).

Las fotos de muestra son de Pexels (licencia libre, sin atribución obligatoria); de dónde salió cada una está en `t/<plantilla>/img/ORIGEN.json` y, foto por foto, en el archivo `.webp.json` que va al lado de cada una (no se publica).

**Diseño:** `DESIGN.md` (en la raíz) guarda los colores, letras y reglas de estas tres plantillas y del motor de reservas que comparten, para que los trabajos futuros no se mezclen: cada plantilla nueva hace su propio mundo. `PRODUCT.md` y `.impeccable/` son notas de diseño. Nada de eso se publica en la página.

## Plantilla Restaurante (plan Básico) y la mesa giratoria

Para restaurantes con carta (parrilla, pastas, pizzas, platos del día). Marca de muestra: **Casa Brasa**. Arriba, una **mesa redonda vista desde arriba**: al bajar, los platos insignia pasan uno por uno, con los ingredientes flotando alrededor, el nombre del negocio grabado en el borde que gira, el precio y el botón **Pedir plato**. Después vienen los **especiales de la casa** (carrusel), la **carta** con buscador (encuentra «champinon» aunque se escriba sin tilde) y filtros por categoría, la visita y el pedido por WhatsApp.

- **Precios en Bs con la referencia en $**, a la tasa del BCV. El botón de la tasa (arriba) cambia toda la página a dólares con un toque, y lo recuerda.
- **Sonido**: un clic suave al cambiar de plato (el teléfono solo lo deja sonar después de que la persona toca la página). Quien visita lo apaga con el botón del altavoz y la página lo recuerda; el dueño lo puede quitar del todo en Apariencia.
- **4 temas**: Brasa (oscuro, de fábrica), Pizarra, Mármol (claro) y Oliva, y el dueño puede elegir sus propios colores.
- **Todo se edita en el panel**: categorías, platos (foto, precio, etiqueta, agotado), y en cada plato **Plato insignia** abre: foto vista desde arriba, frase corta, «lo que lo hace especial» (pastillas) e ingredientes que flotan (hasta 4). También los especiales, los textos de la carta y si la mesa sale o no (si la apaga, la página empieza con una portada sencilla).
- **Por qué no se traba** (comparada con la página que nos pasaron de referencia, medida en el mismo teléfono simulado): 2 a 3 cuadros lentos al bajar contra 19 a 22, y un tercio menos de peso (732 KB contra 1093 KB sin comprimir). El desplazamiento es el normal del teléfono, la escena queda fija con `position:sticky` y un solo ciclo de animación mueve con `transform` los platos que se ven, solo mientras la mesa está en pantalla. Los ingredientes flotan con CSS y se detienen fuera de pantalla.
- **El motor es común**: `core/mesa.js` y `core/mesa.css`. Los ingredientes recortados están en `core/img/ingredientes/` y su lista en `EU_CATALOGOS.ingredientes` (`core/catalogos.js`). Para agregar uno: la imagen recortada con fondo transparente en WebP como `core/img/ingredientes/<id>.webp` y una línea en esa lista.
- Ver `sql/2026-12-09_plantilla_restaurante.sql` (plantilla permitida) y las pruebas `pruebas/restaurante.test.js`.

**La mesa en Burgers, Delicias y Sushi.** Las tres traen la opción en **Apariencia → «Mesa giratoria con tus platos insignia»** (apagada de fábrica, así nadie ve un cambio sin pedirlo). Al prenderla, la mesa sale arriba con los productos marcados como **Plato insignia** (los mismos campos que en Restaurante, compartidos en `EU_CATALOGOS.camposMesa`); si no marcó ninguno, salen los primeros cinco con foto, y si no hay fotos no sale. Cada plantilla la viste con su estilo: Burgers con mesa roja de mantel a cuadros y platos tipo sticker (reemplaza la hamburguesa que se abre), Delicias de noche con los colores de su tema (va antes de su portada, que queda con el horario y los contactos) y Sushi con mesa de laca negra y borde rojo (entre la portada y el menú). **Agregar** usa el flujo de cada una (en Delicias abre la hoja para elegir), y mientras la mesa ocupa la pantalla la barra del pedido y la mascota se apartan para no tapar el botón. Sushi trae 5 fotos vistas desde arriba para su muestra (`t/sushi/img/mesa/`, de Pexels). Pruebas: `pruebas/mesa.test.js`. Pizzería y Arepera no la traen: su pedido se arma por tamaños o por partes.

## Plantilla Repuestos y lubricantes (plan Básico)

Para repuesteras, autoperiquitos, lubricadoras y casas de lubricantes. Marca de muestra: **Repuestos La Troncal**. La página es **la vitrina del galpón de noche**: fondo carbón y rojo freno, letras grandes (Archivo), el **buscador siempre a la vista** arriba (en el teléfono se queda pegado al bajar), un **banner con foto** (la rueda con el freno; el dueño cambia la foto y el título), al lado el aviso del **cambio de aceite completo** (en computadora), las **secciones como cuadros con foto** y su nombre grande, «Lo más pedido» en tarjetas y las tablas con código, aplicación y precio. Los repuestos sin foto salen dibujados a línea en una lámina clara.
- **Fotos de fábrica** (banner y secciones): fotos de banco gratis de Pexels (licencia libre, sin atribución), recortadas, sin logos de marcas y pasadas a WebP en `t/repuestos/img/` con su origen en cada `.json`. Cada sección usa la foto que va con su dibujo (frenos, filtros, aceite…) hasta que el dueño sube la suya.

- **«¿Qué carro tienes?»**: las marcas son botones (en computadora, en la columna fija de la izquierda, al lado de las tablas) y debajo los modelos con motor, años y aceite. Al tocar uno, la página **pasa a la hoja de ese carro**: el nombre grande, el **aceite que lleva** (viscosidad y litros) y **el cambio de aceite armado**: los envases que hacen falta (ej.: 4,2 L = 1 galón + 1 litro, siempre la combinación más barata) más el filtro de ese carro, con el total y el botón **«Agregar el cambio de aceite»**.
- **Las tablas muestran solo lo que le sirve** a su carro («26 repuestos le sirven a tu Corolla 1.8»), con «Ver todo el catálogo» para ver el resto. Cada fila dice a qué carros aplica, y el aceite con la viscosidad de su carro sale marcado **«El que lleva tu Corolla 1.8»**. El carro queda recordado en ese teléfono.
- **Buscar por carro viene apagado** (panel → Carros, `menu.carros`; los negocios creados antes del 24/12/2026 lo tienen prendido en su contenido). Todo lo de los carros de aquí abajo es con el interruptor prendido. Apagado, la página queda sin «¿Qué carro tienes?», sin el cambio de aceite armado y sin «Aplica a…», y muestra todo el catálogo. El cliente puede escribir su carro en el pedido (opcional) y sale en el mensaje. La lista de carros queda guardada por si se vuelve a prender. En los campos del panel, `siPagina` esconde un campo según un ajuste de toda la página (`si` mira solo el producto).
- **«Mi carro no está en la lista»**: lo escribe a mano (ej.: «Toyota Terios 1.3 2005»), ve todo el catálogo y su carro va en la pregunta y en el pedido.
- **Buscador** por nombre, código (FA-101), viscosidad (5w30, sin guion) o carro. Si no encuentra nada, lo copia en **«¿No encuentras tu repuesto?»**, que pregunta por WhatsApp con el carro escrito.
- **Pedido** por WhatsApp con **«Mi carro: Toyota Corolla 1.8 (2009-2014)»** en el mensaje. Si en el pedido hay un aceite distinto al que pide su motor, avisa antes de enviar («Ojo: tu Aveo 1.6 lleva 10W-30 y en el pedido hay 5W-30»). Stock, ofertas, cupones, delivery gratis desde un monto y los 4 idiomas igual que en Bodegón.
- **7 temas**: Galpón rojo (de fábrica), Azul de noche, Aceite (amarillo) y Noche naranja, todos oscuros, y tres claros: Pista, Taller azul y Cromado (la cabecera y la barra del pedido siguen en carbón).
- **En el panel**: la pestaña **Carros** (agrupados por marca: marca, modelo, motor, años, aceite que lleva y litros) y **Repuestos** (secciones con su dibujo y su foto; en cada repuesto el código, «Le sirve a cualquier carro» o los carros a los que les sirve, presentaciones con precio, precio de antes, y «Para el cambio de aceite»: si es aceite de motor con su viscosidad o filtro de aceite).
- En **Apariencia**: el aviso de la franja de arriba, el **título y la foto del banner**, el buscador y el título de los destacados.
- Los carros, aplicaciones, litros y precios de la muestra son **ejemplos** para que el dueño los cambie por los suyos. Las marcas de carros salen solo como texto de aplicación (a qué carro le sirve), sin logos.
- Ver `sql/2026-12-09_plantilla_repuestos.sql` (plantilla permitida) y las pruebas `pruebas/repuestos.test.js`.

## Plantilla Detodito (plan Básico)

Para vender **de todo**: muebles, venta de garaje, cosas de la casa, plantas, música o lo que sea. El dueño pone sus categorías, sus fotos y su nicho (el título de la portada). Marca de muestra: **La Venta de Mariela**. El diseño es un **tablero perforado con etiquetas de cartón colgadas** (letra de títulos Dela Gothic One, texto Instrument Sans). Se revisó en teléfonos de 360 px y en computadora.

- **Portada**: aviso corto, título (el nicho: «De todo un poco», «Muebles de segunda»…), texto y una **etiqueta grande colgada** con la foto que elija el dueño (o la primera cosa destacada).
- **Categorías** como etiquetas de equipaje con su foto y cuántas cosas tiene; «Todo» las muestra todas. El **buscador** busca en el nombre, la descripción, la categoría, los detalles y las **palabras para buscar** que pone el dueño (por ejemplo «poltrona» encuentra el sillón). Si no aparece, «¿No encuentras lo que buscas?» lo pregunta por WhatsApp.
- **Cada cosa es una etiqueta**: foto, cuántas fotos tiene, Rebaja, nombre, precio en $ y Bs y el botón Agregar. Lo destacado va primero y lo vendido al final con el sello **«Vendido»** (o **«Agotado»**, se elige en Apariencia) y no se puede pedir.
- **Ficha** al tocar la foto: **hasta 8 fotos** que se pasan con el dedo, flechas o teclado, miniaturas, precio, descripción, **detalles** (Estado, Medidas, Material… los que el dueño quiera, hasta 6), Agregar y **«Preguntar por esta»** por WhatsApp.
- **Pedido** por WhatsApp con código, cada cosa, delivery y total. Stock, cupones, delivery gratis desde un monto, el historial y los 4 idiomas igual que en Bodegón.
- **7 temas**: Cartón (de fábrica), Ferretería, Taller, Mercado, Cinta, Pizarra y Noche. Vistas del menú: lista y tarjetas.
- **En el panel**, sección «Lo que vendes»: **Categorías** (nombre y foto) y **Cosas a la venta** (nombre, categoría, fotos, precio, precio antes, descripción, detalles, palabras para buscar, destacado y «Vendido o agotado»). En Apariencia: el aviso, el título, el texto y la foto de la portada, «Vendido» o «Agotado», el buscador y el título de la lista.
- Las fotos de la muestra son de Pexels (libres, sin marcas; ver `t/detodito/img/*.webp.json`) y los precios son ejemplos.
- Ver `sql/2026-12-12_plantilla_detodito.sql` (plantilla permitida) y las pruebas `pruebas/detodito.test.js`.
- **Ventas al mayor** (panel, «Ventas al mayor»): al prenderlo sale un aviso arriba del catálogo con la **compra mínima** (en unidades, en dinero o las dos) y una nota. El pedido dice cuánto falta y no deja enviar hasta llegar al mínimo; el mensaje de WhatsApp dice «Venta: Al mayor». Cada cosa puede venderse **de a varias** («Se vende de a 100»: cada toque en + suma 100). Sirve para etiquetas, cajas, estuches y cualquier venta por cantidad.

## Plantilla Agropecuaria (plan Básico)

Para **agropecuarias** y ventas de **alimento animal**, semillas, fertilizantes, herramientas y veterinaria. Marca de muestra: **Agropecuaria El Samán**. Diseño propio: letra de saco impreso (títulos Alfa Slab One, texto Hanken Grotesk), verde potrero en los botones, amarillo maíz en la franja de la hora y en el botón del pedido, rojo granero solo en las ofertas. Se revisó en teléfonos de 360 px y en computadora.

- **Banner** arriba con una foto del campo (ganado al atardecer) y encima el logo, el nombre y el eslogan. El dueño puede cambiar la foto en Apariencia. **No tiene mesa giratoria** (así lo pidió el dueño de Tiendo).
- **Franja de la hora de cierre** justo debajo: amarilla y «Abierto hasta las 5 pm» mientras está abierto; en la última hora dice además «Cierra en 30 min»; verde oscuro y «Cerrado, abre mañana a las 7 am» cuando cierra, con «Puedes dejar tu pedido…» (por eso el aviso de cerrado de arriba no se repite). Al lado sale el aviso del dueño (ej.: «Llevamos a fincas cercanas»).
- **Lo más vendido**: los productos marcados «Más vendido» (hasta 8, en el orden de la lista; lo agotado no sale). En el teléfono se deslizan con el dedo; en la computadora van en una fila.
- **Lista de productos** agrupada por categoría, cada uno con foto, nombre, **presentación** (saco de 40 kg, kilo, rollo de 25 m…), precio en $ y Bs y «Agregar». Botones de categoría que se quedan arriba al bajar, **buscador** (nombre, presentación, descripción y palabras del dueño) y «¿No encuentras lo que buscas?» por WhatsApp. Lo agotado se ve en gris al final de su grupo.
- **Ficha** al tocar un producto: foto grande, presentación, precio, descripción, Agregar y «Preguntar por este producto». El mensaje de WhatsApp lleva la presentación de cada producto.
- **Temas**: Verde potrero, Tierra roja, Cielo llanero, Café de hacienda, Sabana, Noche en el llano (oscuro) y Fogón (oscuro). Vistas del menú: lista (la de la plantilla), fotos grandes y tarjetas.
- **En el panel**: «Tus productos» (categorías; productos con nombre, categoría, presentación, foto, precio, precio de antes, descripción, palabras para buscar, «Más vendido» y agotado). En Apariencia: la foto del banner, el aviso de la franja, los títulos de lo más vendido y de la lista, y el buscador.
- Las fotos son de Pexels (libres; la de la fumigadora se recortó para que no se vea la etiqueta de la marca; ver `t/agropecuaria/img/*.webp.json`). Los productos y precios son ejemplos.
- Ver `sql/2026-12-13_plantilla_agropecuaria.sql` (plantilla permitida) y las pruebas `pruebas/agropecuaria.test.js`.

## Plantilla Heladería (al detal y al mayor, plan Básico)

Para **heladerías**, carritos de helados, distribuidores de paletas y fábricas de helados. Está hecha sobre la base de Delicias (mismo menú, buscador, hoja para elegir y pedido), pero sencilla y con lo que necesita una heladería. Marca de muestra: **Helados La Nevada** (nombre inventado: no usa el nombre, el logo ni los colores de ninguna marca real). Diseño propio: títulos redondos (Fredoka), cabecera fresa con el borde de helado derretido, amarillo vainilla en los avisos. Se revisó en teléfonos de 360 px y en computadora.

- **Arriba, «Al detal / Al mayor»**: el cliente elige cómo compra. Al detal ve el precio por unidad, elige el sabor y le pone toppings (con doble o triple porción). Al mayor ve el precio **por caja** («Caja de 24»), cuánto **sale cada unidad** («Sale a $0.58 c/u»), un aviso con la nota del dueño y el **pedido mínimo**; ahí no salen los toppings ni «Comer aquí».
- Cada producto puede tener **precio al detal**, **precio al mayor**, **qué trae al mayor** y **unidades por caja**. Con el precio al detal en 0 el producto sale solo al mayor (ej.: la tina de 5 litros) y con el precio al mayor en 0 sale solo al detal (ej.: la barquilla sencilla).
- Si el cliente cambia de modo con productos en el pedido, se pasan al otro modo: lo que no se vende ahí sale del pedido con un aviso y al mayor se quitan los toppings. El modo elegido se recuerda al recargar.
- **Pedido mínimo al mayor**: la barra de abajo dice cuánto falta, el pedido muestra una barrita de avance y no deja enviar hasta llegar al mínimo.
- **Stock**: al mayor cada caja descuenta del inventario las unidades que trae (una caja de 24 paletas descuenta 24).
- El mensaje de WhatsApp dice **«¡Nuevo pedido AL MAYOR…» 📦** o 🍦 al detal, con la línea «Venta: Al mayor/Al detal» y la caja de cada producto.
- **Temas**: Fresa (de fábrica), Menta, Carrito azul, Mango, Chocolate (oscuro) y Mora. Vistas del menú: cuadrícula y tarjetas. **No tiene mesa giratoria.**
- **En el panel**: «Tu menú» (categorías, con «Son toppings»; productos con los dos precios, qué trae al mayor, unidades por caja, sabores, «Los favoritos», «Llévate también» y agotado) y «Ventas al mayor» (prender o apagar, pedido mínimo, la nota para los clientes al mayor y «Abrir la página en Al mayor» para distribuidores).
- Las fotos son de Pexels (libres, sin marcas; ver `t/helados/img/*/*.webp.json`). Los productos y precios son ejemplos.
- Ver `sql/2026-12-14_plantilla_helados.sql` (plantilla permitida) y las pruebas `pruebas/helados.test.js`.

## Plantilla Producto estrella (un solo producto, plan Básico)

Para quien vende **un solo producto** por Instagram o TikTok: licuadoras portátiles, fajas, cremas, perfumes, gadgets, termos, lámparas. Marca de muestra: **Batí** (licuadora portátil sin marca). Diseño propio: la foto grande sobre un «escenario» de color, títulos Familjen Grotesk y texto DM Sans. Se revisó en teléfonos de 360 px y en computadora.

- **Arriba la compra**: fotos que se pasan con el dedo (y miniaturas en computadora, con visor a pantalla completa), el sello «Ahorra 22%» si hay precio de antes, el nombre, la frase, el precio y el botón **«Lo quiero»** con el total.
- **Colores o modelos**: cada uno con su color de muestra y su foto; al elegirlo cambia la primera foto y el escenario toma su tono. Se pueden marcar agotados y llevan **stock por color**.
- **Precios por cantidad** («2 por $45», «3 por $63», con su etiqueta como «El más pedido»): tarjetas con cuánto sale cada una y lo que se ahorra. Los colores distintos suman para el precio por cantidad, y se calcula la combinación más barata (5 = 3 + 2). Un precio por cantidad que no ahorra nada no sale.
- **Abajo**: beneficios con ícono, descripción, «Así de fácil se usa» (pasos), «Qué trae la caja» y garantía, **«Entregas y envíos»** (delivery, encomienda con sus empresas, retiro en tienda, y el tiempo de entrega), preguntas frecuentes y contacto. Cada bloque se puede mover u ocultar en «Secciones».
- **El pedido**: una hoja con una línea por color (con + y −), «Agregar otro color», las unidades, el descuento por cantidad, delivery o encomienda y el total en $ y Bs. El mensaje de WhatsApp dice cuántas de cada color, «Unidades» y «Precio por cantidad».
- **Temas**: Menta (de fábrica), Fresa, Lavanda, Limón, Arena y Medianoche (oscuro). **No tiene mesa giratoria.**
- **En el panel**: «Tu producto» (nombre, frase, fotos, precio y precio de antes, descripción, agotado, colores o modelos y precios por cantidad) y «Beneficios y detalles» (beneficios, pasos, qué trae, garantía, tiempo de entrega y preguntas).
- Las fotos de la licuadora son **dibujos temporales** hechos con un programa (sin marcas); se cambian por fotos reales. Los precios son ejemplos.
- Ver `sql/2026-12-16_plantilla_producto.sql` (plantilla permitida) y las pruebas `pruebas/producto.test.js`.

## Plantilla Vitrina Neón (gorras, zapatos y ropa, plan Básico)

Para tiendas de **gorras, zapatos deportivos, ropa urbana y accesorios**. Marca de muestra: **Urbano Store**. Diseño propio: la pared de una tienda de noche con repisas flotantes y su tira LED, letrero en Tilt Neon y texto en Schibsted Grotesk. Se revisó en teléfonos de 360 px y en computadora.

- **La pared de la entrada**: el letrero de neón con el nombre (o el título que ponga el dueño) y **tres repisas iluminadas** con 4 piezas cada una y su precio al frente: gorras arriba, zapatos en el medio y la **ropa colgada de un tubo de neón** abajo. En la computadora el letrero va a la izquierda y la pared a la derecha. Al abrir, el letrero parpadea al prenderse y las luces se encienden de arriba abajo (sin animación si el teléfono pide menos movimiento).
- **Qué va en cada repisa**: en Apariencia («Repisa de arriba», «del medio» y «de abajo») se elige la categoría; vacía no sale. Si el dueño borra una categoría, la repisa toma sola otra que tenga productos. Cada categoría dice si va **sobre una repisa** o **colgada de un tubo**.
- **Tocar una pieza** (de la pared o del catálogo) la saca de la pared a un **foco**: foto grande, precio en $ y Bs, **«Elige tu talla»** (las agotadas salen tachadas y no se pueden elegir), «Quedan 3 en talla 40», «Agregar al pedido», «Tienes 2 en tu pedido», preguntar por WhatsApp, descripción y detalles. El enlace con `#id` del producto abre su foco directo.
- **Abajo, todo el catálogo**: nichos oscuros con su luz arriba, marcas «Nuevo», «-25%» y «Agotado» (al agotado se le apaga la luz), chips de categorías que se quedan pegados arriba, buscador (entiende las «Palabras para buscar», como «cachucha») y «¿No encuentras tu talla o modelo?» para preguntar por WhatsApp.
- **Fotos**: sin fondo (PNG) la pieza flota en la repisa con su sombra; con fondo (JPG) sale en una «caja de luz». La página lo detecta sola.
- **Stock por talla**: cada talla lleva su cuenta; la que llega a 0 sale tachada y si se acaban todas, el producto sale agotado. Sin tallas (las gorras), una sola cuenta.
- **El pedido**: una línea por talla («Talla 40, $48»), delivery, retiro o encomienda, forma de pago y total en $ y Bs. El mensaje de WhatsApp dice «2x Deportivo blanco clásico (talla 40)».
- **Temas** (todos de noche, cambia la luz): Ámbar (de fábrica), Cian, Rosado, Violeta, Menta, Rojo y Blanca.
- Las fotos son **fotos libres de Pexels** recortadas sin fondo y sin logos de marcas (cada una con su ficha `.json` en `t/neon/img`). Los precios son ejemplos.
- Ver `sql/2026-12-17_plantilla_neon.sql` (plantilla permitida) y las pruebas `pruebas/neon.test.js`.

## Páginas de presentación por plantilla (`/para/<plantilla>/`)

Una página por plantilla para mandar en anuncios, estados y TikTok: www.tiendo.store/para/burgers/. Trae la demo de verdad dentro de un teléfono (el dueño escribe el nombre de su negocio y la ve con su nombre), el video de cómo se usa con capítulos que se tocan, lo que trae, los tres pasos, el precio (sale de la base, igual que la portada) y las preguntas. Todos los botones llevan al registro con la plantilla ya elegida y el nombre que escribió.

- **Cómo se arma:** los textos, el color y los capítulos de cada una están en `tools/para.js`. Después de cambiarlos, correr `node tools/para.js` (o `node tools/para.js burgers`): escribe `para/<plantilla>/index.html`. No editar ese archivo a mano; la prueba `pruebas/para.test.js` avisa si no está al día.
- **Lo que necesita cada carpeta:** `tutorial.mp4` (el video vertical, menos de 9 MB) y `portada.jpg` (el cuadro que se ve antes de darle play). La imagen para compartir es la de la plantilla (`/t/<plantilla>/compartir.jpg`).
- **Los videos:** sin voz, con música original (hecha por computadora, sin derechos de nadie) y subtítulos grandes. Se graban solos con Playwright sobre la app real (cliente pidiendo hasta el WhatsApp, cambiar un precio, colores, compartir y ventas) y se arman a 1080x1920. Hechas dieciséis: Burgers y perros, Vitrina Neón, Detodito, Boutique, Uñas, Pizzería, Arma tu arepa, Licorería, Bodegón, Delicias, Heladería, Restaurante, Sushi bar, Panadería, Agropecuaria y Tecnología (Uñas va con citas: `citas: true` en tools/para.js cambia «pedido» por «cita» en los textos comunes). Al sumar una página nueva, agrégala también a `GUIAS` en core/portada.js: así la portada muestra «Mira cómo se usa en video» en su tarjeta y bajo el teléfono de «Mira tu negocio aquí» (para.test lo revisa).

## Plantilla Lavandería (lavanderías de autoservicio y por kilo, plan Básico)

Para **lavanderías de autoservicio, lavado por kilo, tintorerías y lavado de edredones**. Marca de muestra: **Lavandería Burbujas**. Diseño propio, «Vidriera del local»: la página es la fachada vista desde la acera, con un **toldo a rayas**, el **vidrio verde petróleo** que deja ver una foto del local, el **logo en grande** pintado en el vidrio, letras de vinil blancas y **calcomanías redondas** con los precios («Lavado desde $3», «Por kilo $1.50»); títulos en Bungee y texto en Onest. Al pasar el mouse o el dedo por la vidriera **salen burbujas** (y al abrir sube una tanda); se apagan con «reducir movimiento». Se revisó en teléfonos de 360 y 390 px, en computadora y en modo noche.

- **Lava tú mismo**: cada máquina es el frente de una lavadora (pequeña, grande, **súper lavadora para edredones** o **secadora**) con su número, la puerta dibujada (más grande cuanto más le cabe), la calcomanía con el precio del ciclo, **cuánta ropa le cabe** («Caben 12 franelas o 6 pantalones», «Caben 2 edredones matrimoniales», «Seca hasta 24 franelas»; se escribe solo con los números o el dueño pone su texto), los minutos y una nota. «La más pedida» y «Fuera de servicio» (sigue a la vista y no se puede pedir).
- **¿Cuántas máquinas necesito?** (la calculadora que pidió el dueño, con nuestro diseño): arriba «En una carga caben» (12 franelas, 6 pantalones, 4 toallas grandes…), y el cliente suma su ropa con − y +, más los edredones. La página reparte la ropa en **las máquinas más baratas que alcanzan**, manda los edredones a la súper, suma las **secadoras** («También voy a secar») y dice cuánto paga; con un toque **pasa esas máquinas al pedido**. Al lado ofrece «O te la lavamos nosotros: unos 6 kg, cerca de $9» con su botón. «Reiniciar» la deja en cero. Las prendas, cuántas caben por carga y su peso se cambian en el panel.
- **Te la lavamos nosotros** (lavado con servicio): precio por kilo, mínimo de kilos, cuándo está lista, lo que incluye (lavado, secado, doblado…), un contador de kilos y «Agregar al pedido ($4.50)»; **por pieza** (edredón, cobija, planchado…) y **«Buscamos y llevamos la ropa»** con su precio. Todo se apaga en el panel.
- **Cómo funciona** en 3 pasos, **fotos del local** (hasta 8, se abren en grande y se pasan con flechas), **preguntas frecuentes**, horario, mapa y redes.
- **Pedido por WhatsApp**: máquinas, kilos y piezas en la misma hoja, con los **extras** (jabón y suavizante por cada lavada, bolsa una vez por pedido), si la lleva al local o se la buscan (pide la dirección), el día (hoy, mañana u otro) y la hora, el nombre, la forma de pago y el total. El mensaje avisa que **el lavado por kilo se confirma al pesar la ropa**. Sin pedido, la barra de abajo del teléfono ofrece «¿Tienes dudas? Escríbenos».
- **Temas**: Vidrio verde petróleo (de fábrica), azul noche, vinotinto, grafito y Noche (oscuro). Los colores propios del dueño pintan el vidrio y las calcomanías.
- **En el panel**: «Máquinas» (las máquinas con tipo, cuánta ropa les cabe, precio, minutos, nota, destacada y fuera de servicio; las prendas de la calculadora y los extras), «Lavado con servicio» (kilo, mínimo, piezas, buscar y llevar) y «Fotos y preguntas». En Apariencia: la foto detrás del vidrio, los 3 letreros de vinil y el texto debajo del nombre.
- Las fotos son **fotos libres de Pexels** sin marcas (cada una con su ficha `.json` en `t/lavanderia/img`). Las máquinas, capacidades y precios son ejemplos; no copia ninguna marca de lavandería.
- Ver `sql/2026-12-20_plantilla_lavanderia.sql` (plantilla permitida) y las pruebas `pruebas/lavanderia.test.js`.

## Plantilla Personalizados (sublimación, estampados y reconocimientos, plan Básico)

Para **talleres de sublimación y estampado** (franelas, suéteres, tazas, termos, gorras, llaveros, bolsos, cojines) y para **tiendas de medallas, trofeos y placas de reconocimiento**. Marca de muestra: **Tinta Brava**. Nació de dos pedidos: un negocio de medallas y reconocimientos que quería que el cliente escogiera **modelo, color, logo, textos y fotos**, y el dueño de Tiendo, que la pidió para que le sirviera a más gente, con una referencia de tienda urbana. Diseño propio, «El drop del taller»: negro, **verde lima de marcador**, papel rasgado, stickers pegados y letras gigantes (Anton, con el segundo renglón pintado en Permanent Marker). No copia la marca, la corona ni los diseños de la referencia.

- **Portada**: el titular gigante de 3 renglones, el **producto estrella estampado** en grande (el cliente toca un color y se pinta), hasta 3 stickers, 4 ventajas con su ícono y los botones «Crea el tuyo» y «Ver diseños».
- **La franela puesta en un modelo**: si el diseño va en la **espalda** de una franela (campo «¿En qué lado va?»), la portada y la ficha la muestran **puesta en una persona de espaldas**; al tocar un color se pinta la tela con sus pliegues, y en los diseños con nombre y número se lee en la espalda lo que el cliente escribe. Se apaga en Apariencia («Mostrarlo puesto en el modelo»). Son dos imágenes (`img/modelo.webp`, la foto sin fondo, y `img/modelo-luz.webp`, solo la luz de la tela) y el estampado va en medio; si la foto no carga, vuelve el dibujo.
- **Los diseños**: cada diseño sale **estampado sobre el dibujo de su producto** y se pinta del color que se toque. Se filtra por producto. La ficha pide el color, la talla, la **cinta** (medallas) o la **chapa** (placas) y los datos del diseño (nombre y número del jugador, puesto y evento, a quién y por qué…). La ficha **no se cierra al agregar**: así se suma otro nombre en segundos (uniformes).
- **Crea el tuyo** (el botón de personalizados): producto, color, **logo o foto** del cliente (con «Quitarle el fondo» si es una imagen con fondo liso), uno de los diseños de la tienda, dos renglones de texto con 5 letras y su color, adelante y atrás (la espalda puede sumar un precio), tamaño, grande al centro o pequeño en el pecho, y **cuántas de cada talla**. El dibujo se queda a la vista mientras se elige. «Guardar boceto» hace una imagen de 1080 x 1350 con los dos lados.
- **Precio por cantidad**: cada producto tiene hasta 4 escalones («12 y 9» = desde 12 piezas, $9 cada una). Cuentan **todas las piezas del mismo producto**, aunque cada una lleve otro nombre u otra talla, y la página avisa «Con 2 piezas más, cada una baja a $9».
- **El logo del cliente nunca se sube a internet**: se queda en su teléfono. Al mandar el pedido, la pantalla «¡Ya casi!» le ofrece compartir el boceto y el logo por el mismo chat, y el mensaje dice «Te mando mi logo por este chat».
- **Temas**: Negro y lima (de fábrica), dorado, naranja, azul noche y celeste, rosado y todo negro (oscuro). El color propio del dueño pinta el marcador (si es muy oscuro se aclara, porque encima siempre va tinta negra).
- **En el panel**: «Diseños» (con su propio diseño en PNG sin fondo, uno de muestra o la foto del producto terminado; colores, tallas, precio por cantidad, un texto que pedir y la etiqueta de la esquina) y la **lista de colores**; «Crea el tuyo» (qué productos personaliza, precio, lo que suma la espalda, colores, tallas); «Trabajos y preguntas». En Apariencia: titular, texto, diseño o foto de la portada, stickers, ventajas y franja de abajo.
- Los dibujos y los diseños de muestra están en `t/personalizados/artes.js` (SVG, todos originales, sin marcas). El panel no lo carga: `datos.js` tiene su propia lista de productos y diseños; si agregas uno, ponlo en los dos. Las letras van en `t/personalizados/fuentes` (licencia OFL) para que el boceto salga igual que la página. Las fotos del modelo y las 4 de «Hecho para ti» las **creó con IA el dueño de Tiendo**; los diseños que llevan estampados o grabados son los de la plantilla. Todas con su ficha `.json`.
- No descuenta inventario (cada pieza se hace por encargo): se marca «Agotado» o «No disponible» a mano.
- Ver `sql/2026-12-21_plantilla_personalizados.sql` (plantilla permitida) y las pruebas `pruebas/personalizados.test.js`.

## Plantilla Viajes y turismo (agencias de viajes, plan Básico)

Para **agencias de viajes, venta de boletos aéreos, de autobús y ferry, paquetes y full days**. Marca de muestra: **Rumbo Viajes**. Diseño propio, «Pasaporte de viajero»: arriba la **tapa del pasaporte** (vinotinto con letras doradas en Gloock y un globo con su avión) y abajo la **hoja de visado** verde menta con su trama de seguridad; el texto va en Public Sans. Se revisó en teléfonos de 360 px, en computadora y en modo noche.

- **Cada salida es un sello de tinta**: avión, autobús, ferry o van, cada uno con su forma y su color de tinta, con la ruta en códigos grandes (CCS → PMV), la **fecha y la hora acordadas con la compañía**, la llegada, el precio y «Quedan 3 puestos». Las salidas que ya pasaron (o las de hoy cuya hora ya pasó) **se esconden solas**; la destacada va primero y las demás por fecha y hora. Arriba, chips por transporte y un selector de destino.
- **Paquetes y full days son visas** con su foto, la duración, el precio en un sello rojo (y el de antes tachado), y en la ficha: fotos, las **fechas de salida** (la que no tiene cupos sale «Agotada»; si el dueño no pone fechas, el cliente elige el día), **qué incluye y qué no**, y el **itinerario** día por día.
- **La reserva**: en la ficha el cliente dice **cuántos adultos y niños** viajan (precio de niño aparte, o igual al de adulto), suma **extras** (maleta, traslado, seguro; por persona o por viaje) y ve el total. En la hoja de la reserva pone su nombre, la **cédula o el pasaporte** (se puede apagar), los **demás pasajeros**, la forma de pago y ve **cuánto paga para apartar** (el porcentaje lo pone el dueño: 50 % de fábrica; 0 o 100 para cobrar todo). Puede llevar varios viajes y cambiar o quitar cada uno. El mensaje de WhatsApp lleva la ruta, la fecha y la hora, los pasajeros, el desglose, el total y lo que hay que apartar.
- **Puestos por salida y cupos por fecha** (Stock): cada reserva descuenta los pasajeros; en 0 la salida sale agotada y no deja sumar más pasajeros de los que quedan.
- **«Cotiza tu boleto»**: para rutas que no están en la lista, un formulario (de dónde, a dónde, ida, regreso, pasajeros, transporte, notas) que arma el mensaje de WhatsApp. En el teléfono la barra de abajo lo ofrece cuando todavía no hay reserva. Se apaga en el panel.
- **Cómo reservar** en 3 pasos, **requisitos para viajar** y **preguntas frecuentes**, todo editable.
- El enlace con `#id` de una salida o un paquete (`…/#p1`) abre su ficha directo, para compartir un paquete en redes.
- **Temas**: Pasaporte vinotinto (de fábrica), azul, verde, negro y Noche (oscuro).
- Las fotos de los paquetes son **fotos libres de Pexels** sin marcas (cada una con su ficha `.json` en `t/viajes/img`). Las rutas, horas y precios son ejemplos; ninguna aerolínea ni línea de autobús real.
- Ver `sql/2026-12-18b_plantilla_viajes.sql` (plantilla permitida) y las pruebas `pruebas/viajes.test.js`.

## Plantilla Motos (plan Básico)

Para tiendas de **repuestos y accesorios para motos** y talleres. Nació de la página de un cliente (Moto Repuestos, en GitHub): se tomó su idea visual (negro, rojo y botones cortados en diagonal, letra de títulos Bebas Neue y texto Montserrat) **sin su nombre, logo, teléfono ni redes**; ese cliente se registra con esta plantilla y sube su logo. La página original tenía las rutas de carpetas rotas (no cargaban estilos ni fotos) y solo decía «consultar»; esta trae catálogo con precio. Marca de muestra: **Motopartes La Recta**. Se revisó en teléfonos de 360 px y en computadora.

- **«¿Qué moto tienes?»** en la portada: el cliente elige su moto y la tienda deja **solo lo que le sirve** (lo de su moto y lo que sirve a cualquier moto), cada tarjeta dice «Le sirve a tu moto» y la moto **se recuerda** en ese teléfono. Se quita con «Quitar» o con el filtro de arriba de la lista.
- **Secciones** con foto y cuántos repuestos tienen (Frenos, Transmisión, Motor y aceite…); se combinan con la moto. El **buscador** busca por nombre, **código**, descripción, sección, detalles y motos. Si no aparece, «¿No ves tu repuesto?» lo pregunta por WhatsApp con la moto escrita.
- **Ficha** al tocar la foto: hasta 6 fotos que se pasan con el dedo, precio en $ y Bs, descripción, **a qué motos les sirve**, código y detalles (medida, material, garantía…), Agregar y «Preguntar por este».
- **Te ayudamos** (servicios del taller, hasta 6) y **Nuestro taller** (hasta 8 fotos que se abren en grande); si el dueño los deja vacíos, no salen ni sus enlaces.
- **Pedido** por WhatsApp con código, **«Para mi moto: …»**, cada repuesto con su código, delivery y total; la hoja avisa si algo del pedido no está marcado para su moto. Stock, cupones, delivery gratis desde un monto, el historial y los 4 idiomas igual que en Bodegón.
- **6 temas**: Negro y rojo (de fábrica), Negro y ámbar, Azul eléctrico, Verde montaña, Naranja enduro y Claro de taller. Vistas del menú: lista y tarjetas.
- **En el panel**: «Motos» (las que atiende), «Repuestos» (secciones con foto; repuestos con nombre, sección, código, «Le sirve a cualquier moto» o a cuáles, fotos, precio, precio antes, descripción, detalles, «Lo más pedido» y agotado) y «Servicios y fotos». En Apariencia: el aviso, las dos líneas del título, el texto y la foto de la portada, el buscador y el título de la lista.
- Las fotos son de Pexels (libres; los emblemas de marca que se veían se difuminaron; ver `t/motos/img/*.webp.json`). Las motos, códigos y precios son ejemplos.
- Ver `sql/2026-12-12_plantilla_motos.sql` (plantilla permitida) y las pruebas `pruebas/motos.test.js`.

## Plantilla Tecnología y celulares (plan Básico)

Para tiendas de celulares, accesorios y servicio técnico. Marca de muestra: **Celulares El Punto**. El diseño sigue la referencia que mandó la dueña: tienda **azul noche** (#0A1220) con paneles azul oscuro y **amarillo** (#FFC81E) para los botones y los precios. Letra: Manrope. Se revisó en teléfonos de 360 y 390 px y en computadora.

- **Franja de arriba**: si está abierto o cerrado (y hasta qué hora), el delivery (gratis desde un monto, según la distancia o el precio fijo), la dirección, la **tasa del día** y los idiomas (ES · EN · PT · IT). En el teléfono la franja ocupa dos líneas y la tasa sale corta («$1 = Bs 120,50»).
- **Cabecera**: logo (o la inicial en un cuadro), nombre y eslogan, menú (Inicio, Celulares, Accesorios, Servicio técnico, Dónde estamos; en computadora grande), el **buscador** siempre a la vista y el botón amarillo **Ver mi pedido** con la cantidad.
- **Banner de promoción** (editable en Apariencia): título, texto, botón y a dónde lleva el botón (cotizar un usado, reparar o ver el catálogo). Sin foto, dibuja una fila de teléfonos con los colores de los equipos destacados; con foto, sale la foto del dueño. Se puede apagar. Mientras alguien busca, el banner y las marcas se esconden.
- **Las marcas ruedan** («¿De qué marca es tu teléfono?»): cada marca es un cuadro con su **inicial en un color** y cuántos productos tiene. El dueño puede subir el logo (si tiene permiso para usarlo) y elegir el **color del cuadro**. Pasan solas, se detienen al tocarlas y tienen flechas. **Tocar una marca filtra la tienda**: quedan sus equipos, sus forros y vidrios y lo que le sirve a cualquiera.
- **Tienda**: en computadora, **Categorías** a la izquierda; en el teléfono, una fila de categorías que se queda arriba al bajar. **Lo más buscado** primero, con «Ver todos (N)». Cada tarjeta: dibujo o foto, sellos de Nuevo u Oferta, nombre, capacidades, condición, precio en $ y Bs, colores, garantía y el botón amarillo **Pedir** (o **Cotizar** en los servicios). Los botones quedan alineados en cada fila.
- **Celulares con capacidad y color**: «desde» con el precio más bajo; **Pedir** abre la hoja del equipo con color y una fila por capacidad. El stock va por capacidad.
- **Orden de servicio** por WhatsApp con tres motivos: **Reparar mi teléfono**, **Dar mi usado como parte de pago** (manda «Mi equipo» y «Cómo está» y pregunta cuánto le dan) y **Busco algo que no veo**. El dueño puede apagar el servicio técnico o solo lo del usado.
- **Pedido** por WhatsApp con «Para mi teléfono: Galaxy A15» y cada producto con su capacidad y color. Stock, ofertas, cupones, delivery y los 4 idiomas igual que en Bodegón.
- **Franja de abajo** (computadora): dónde estamos, delivery, tasa y horario de hoy.
- **6 temas**: Noche (de fábrica), Grafito, Océano, Morado, Claro y Azul. Los colores propios del dueño también pintan la franja, los precios y los botones.
- **En el panel**: **Marcas** (nombre, logo opcional y color del cuadro, en el orden en que ruedan) y **Productos** (igual que antes). En Apariencia: el banner de promoción (título, texto, botón, a dónde lleva y foto), si las marcas ruedan solas, el buscador, el título de los destacados, el servicio técnico, si reciben usados como parte de pago y la nota de la orden.
- No hay estrellas ni reseñas inventadas. Las marcas de teléfonos salen **solo como texto**, sin logos oficiales; los equipos, precios y colores de la muestra son ejemplos.
- Ver `sql/2026-12-11_plantilla_tecnologia.sql` (plantilla permitida) y las pruebas `pruebas/tecnologia.test.js`.

## Portada de la plantilla Burgers: nombre en la pared y foto propia

La hamburguesa que se abre al bajar tiene una pared al fondo. Ahí sale escrito el nombre del negocio, detrás de la hamburguesa: las capas pasan por delante de las letras. Las fotos de la animación ya no traen ningún nombre, así que la plantilla sirve para cualquier negocio.

- En el panel del cliente, **Apariencia**: encender o apagar el nombre, escribir otro texto (si queda vacío sale el nombre del negocio) y elegir el color de las letras.
- **Tu foto de portada** (también en Apariencia): si el cliente sube una foto suya, sale en ese mismo recuadro en lugar de la hamburguesa animada. Si la quita, vuelve la hamburguesa.
- **Carga por partes:** la página no espera las 63 fotos (1,4 MB). Primero baja solo la que se ve arriba; cuando la página terminó de cargar, o apenas la persona empieza a bajar, llegan una de cada cuatro, después las del medio y al final el resto, de a tres a la vez. Mientras falta alguna se dibuja la más cercana. Con internet lento (4G de 1,6 Mbps) la página pasó de cargar en 10,5 a 1,4 segundos. Con "ahorro de datos" activado en el teléfono solo baja una de cada cuatro, y con "reducir movimiento" solo la última.
- Archivos: las 63 fotos limpias en `t/burgers/img/hamburguesa/f01.webp` a `f63.webp`, y `pared.webp`, que es la franja de pared sin nada delante. Al dibujar cada foto, `t/burgers/app.js` compara esa franja con la pared y escribe el letrero solo donde se ve la pared.

## Avisos al teléfono

Te llega una notificación al teléfono o a la computadora, aunque tengas el panel cerrado:

- Cuando un cliente reporta un pago ("Pago reportado: Pizzería Luigi, $20.00 por Zelle, Plan Pro, 1 año"). Al tocarla se abre tu panel en **Pagos**. Al cliente, además, le sale el botón **Avisar por WhatsApp** con los datos del pago ya escritos.
- Cuando alguien se registra solo ("Nuevo registro: …", con su plantilla y su país). Al tocarla se abre **Clientes > En prueba**.

Para recibirlas, entra a tu panel desde cada dispositivo donde las quieras y toca **Activar avisos** (está en **Resumen** y en **Ajustes > Avisos de pagos**). Ahí mismo puedes mandarte un aviso de prueba y desactivarlos. En el teléfono usa Chrome; en iPhone hay que agregar primero el panel a la pantalla de inicio.

Los dueños de Consultorio, Barbería, Maquillaje, Uñas y Salón reciben, a su vez, el aviso de cada cita nueva en sus teléfonos (ver **Agenda de horas**). Cada quien recibe solo lo suyo: los pagos y registros van a tus dispositivos, y las citas, a los del dueño de esa página.

Cómo está hecho: la función `eu-avisos` de Supabase (`supabase/functions/eu-avisos/`) manda las notificaciones; los dispositivos se guardan en la tabla `eu_avisos` (columna `rol`: `admin` para ti, `dueno` para los dueños). La página llama a la función justo después de apartar la cita; la función revisa que la cita sea de la página, reciente y no avisada, y la marca para no repetir. Se encienden con `avisos: true` en `core/config.js` (ya están encendidos). Ver `sql/2026-12-03_avisos_citas.sql`.

## IA en el panel (textos, menú en foto, colores del logo y Asistente IA, con Gemini)

En el panel de cada negocio aparece **Escribir con IA** debajo de la descripción de cada producto o servicio y de la respuesta de cada pregunta frecuente (con texto, dice **Mejorar con IA**). En la lista de productos, **Escribir con IA las N descripciones que faltan** llena de una vez hasta 10 que estén vacías, sin tocar las que ya tienen texto, y en **Preguntas frecuentes**, **Proponer preguntas con IA** sugiere hasta 5 nuevas para elegir cuáles agregar (sin pasarse del máximo de la lista). Todo lo escrito se puede deshacer y el dueño lo revisa antes de guardar. Nunca escribe opiniones de clientes ni presentaciones del equipo: serían palabras inventadas de personas reales. La Arepera no la tiene porque sus productos no llevan descripción.

- **Menú desde una foto:** en las listas con precio (productos, platos, servicios) aparece **Agregar desde una foto de tu menú o lista de precios**. El dueño elige una foto, la IA lee nombre, precio, descripción y categoría de cada cosa, y en una ventana marca cuáles agregar (las que ya están en la lista van sin marcar y no se pasa del máximo). El precio se copia solo si está en la moneda en que el negocio pone sus precios (en Venezuela, dólares); si no, queda el de un producto nuevo y se avisa. La categoría se pone si se parece a una que ya existe. Las fotos de los productos las pone el dueño después.
- **Colores del logo:** en **Apariencia → Colores propios** aparece **Sacar los colores de mi logo con IA**. Usa el logo subido (o una foto que elija) y pone el color principal, el de acento y el de fondo; la vista previa cambia al momento y se puede **Deshacer**.
- **Cupos de menú y colores:** cada uno tiene su propio cupo al mes, aparte de los textos (de fábrica: menú 1, 2 y 5; colores 3, 5 y 10 en prueba, Básico y Pro), y gasta del mismo tope en dólares. Se cambian en el admin. Si un plan tiene 0, el botón no aparece.
- **Asistente IA (chat):** una sección aparte del panel, **Asistente IA**, en todas las plantillas con lista de productos. El dueño le escribe o le manda hasta 4 fotos de su menú, catálogo o lista de precios, y la IA contesta y propone, en tarjetas: productos para agregar (con nombre, precio, descripción y categoría; las categorías que falten se crean y los que ya están van sin marcar), cambios de nombre, precio o descripción, productos para quitar y fotos para hacer. Nada cambia hasta que el dueño toca el botón de cada tarjeta, todo se puede **Deshacer**, y sale en la página cuando toca **Guardar**. Cada mensaje gasta un texto; si trae fotos, una lectura de menú. Habla de productos, platos, prendas, servicios o repuestos según la plantilla. En la **Arepera** se elige arriba con qué lista trabaja, **Rellenos** o **Bebidas**, cada una con su conversación: los rellenos van con nombre y tipo (sin precio ni descripción, porque se cobran por tipo; los tipos que falten se crean) y las bebidas con nombre, precio y grupo (el grupo nuevo es solo su nombre). Ahí no hace fotos con IA, porque las dos listas piden fotos sin fondo (los rellenos caen sobre la arepa). La conversación sigue ahí al cambiar de sección y se borra al cerrar el panel; si algo falla, **Volver a intentar** manda otra vez el mismo mensaje con sus fotos.
  - **Fotos de un catálogo o de un producto:** el dueño puede mandar un catálogo ya hecho (de un proveedor, capturas de otra tienda o de su Instagram) o la foto de un solo producto con su nombre y precio. La IA devuelve, para cada producto, en cuál foto está y el cuadro donde sale (`imagen` y `recorte`, de 0 a 1000); el panel recorta esa parte en el teléfono, la muestra chiquita en la tarjeta y, al tocar **Agregar** (o **Hacer el cambio**, si es la foto nueva de uno que ya está), la sube como las demás fotos y la pone en el producto. Con foto del catálogo no se hace otra con IA. Solo sirven las fotos del mensaje de ahora (de los anteriores ya no se tienen). Los catálogos en PDF todavía no: hay que mandar fotos o capturas, hasta 4 por mensaje.
  - **Diseño según el logo:** si el dueño habla del logo, el diseño, los colores, la letra o el estilo, el logo que ya subió va como una foto más (gasta una lectura de fotos). El panel le manda a la IA las opciones de Apariencia de su plantilla (temas, letras, botones, vista del menú, texturas, claro u oscuro) y lo que tiene puesto; la IA propone solo opciones que existen y los colores propios, en una tarjeta **Diseño para tu página** con **Aplicar diseño** y **Deshacer** (se ve en la vista previa al momento). Si cambia el tema sin colores, se quitan los colores propios para que se vea el tema. Botón de ejemplo: **Diseñar mi página con mi logo**.
  - **Preguntas sobre la app:** cada mensaje lleva la guía del panel de esa página (cada sección con lo que dice arriba, sus partes y los nombres de sus campos, armada por `guia()` en `panel/panel.js`), para que la IA explique dónde se hace cada cosa con los nombres tal cual. Si algo no está ahí, dice que no lo sabe y manda a **Fallas y sugerencias**.
- **Fotos de producto con IA:** desde el asistente, la IA hace una foto de muestra de cada producto (cuadrada y realista, sin texto, logos, marcas ni caras, con los cuidados del rubro), y el dueño puede decir cómo la quiere («sobre una mesa de madera»). La foto se sube como las demás del panel y se pone en el producto; se puede quitar. El panel avisa que es una foto de muestra y que la real da más confianza. Tienen su propio cupo al mes (de fábrica: 2 en la prueba, 5 en Básico y 20 en Pro) y gastan del mismo tope en dólares: cada una cuesta unos $0,04 (un modelo «pro», unas 3,4 veces más). **Necesitan la facturación activada en Google AI Studio:** con la cuenta gratis Google no hace fotos, y el panel dice «Las fotos con IA todavía no están disponibles» sin gastar cupo (la falla llega al admin). Si el modelo de fotos deja de existir, la función prueba los siguientes de su lista.
- **Qué es «un texto»:** un toque en el botón. Una descripción, las que faltan de una lista (hasta 10) o un grupo de preguntas sugeridas cuentan como uno. Lo que falla (Google saturado, una respuesta rota o bloqueada) no gasta cupo.
- **Modelo de respaldo:** si Google está saturado con el modelo de los ajustes (429 o 5xx después de reintentar), la función prueba sola con `MODELOS_TEXTO_RESPALDO` en `supabase/functions/eu-ia/index.ts` (hoy `gemini-3.5-flash-lite`, después `gemini-3.5-flash` y al final `gemini-2.5-flash`), una vez cada uno; uno que Google ya no tiene se salta. El dueño no ve nada distinto, el pedido queda anotado con el modelo que lo hizo y no es una falla. No pasa al respaldo si Google no contestó a tiempo (no alcanzaría el tiempo de la función) ni si la cuenta de Google no tiene pago. Las fotos ya tenían su propia lista (`MODELOS_FOTO`).
- **Cupos y topes (admin → Ajustes → IA en el panel):** textos al mes por plan (hoy: prueba gratis 30, Básico 30 y Pro 150), lecturas de menú, colores y fotos con IA, un tope en dólares por cuenta al mes, mensajes y fotos juntos (hoy: prueba 0,30, Básico 1 y Pro 3; hasta marzo de 2027 los planes cuestan $10 (Básico) y $15 (Pro) al mes, y el año se paga como 11 meses) y un tope general del mes para todas las cuentas (50). El mes empieza el día 1 en la hora del país del negocio (el tope general, en hora de Caracas). Ahí mismo ves lo que va del mes y quiénes más la usan, la apagas, y cambias el modelo de Google y sus precios, y el modelo de las fotos y lo que cuesta cada una. Las páginas extra de una cuenta Pro gastan del cupo de la cuenta.
- **La clave de Gemini:** se crea en aistudio.google.com, con la facturación activada, y se guarda en Supabase → Edge Functions → Secrets con el nombre `GEMINI_API_KEY`. Nunca va en el código ni en la base. Mientras falte, los botones no aparecen y el admin lo avisa.
- **Qué se le envía a Google:** el nombre, el tipo y el país del negocio, su eslogan y su descripción, y el nombre, la categoría, los detalles y el texto actual del producto, servicio o pregunta. Nunca contactos ni datos de clientes (los precios, solo en el Asistente IA). Para el menú y los colores va la foto que el dueño elige (el menú, achicado en JPG; el logo, en PNG), el tipo de negocio y los nombres de sus categorías; la foto no se guarda. En el Asistente IA van los mensajes que el dueño escribe, las fotos que adjunta (achicadas, no se guardan; si habla del diseño, también su logo), las opciones de Apariencia de su plantilla, la guía de las secciones del panel y su lista de productos con nombre, precio, categoría y descripción corta, para que pueda cambiarlos; y para hacer una foto, el nombre, la categoría y la descripción del producto, lo que el dueño pide para la foto y el tipo y país del negocio. La IA sabe qué tipo de negocio es en las 26 plantillas (`RUBROS` en `supabase/functions/eu-ia/index.ts`). Farmacia, Consultorio, Licorería, Repuestos, Motos, Tecnología, Viajes, Agropecuaria, Neón y las de belleza llevan cuidados propios del rubro (`CUIDADOS`: por ejemplo, no indicar dosis, no prometer resultados, no inventar medidas, tallas, horarios de salida ni requisitos de viaje). Si agregas una plantilla, súmala a `RUBROS` (la prueba `ia-panel` lo revisa). Está explicado en la política de privacidad.
- **Cómo está hecho:** la función `eu-ia` de Supabase (`supabase/functions/eu-ia/`) revisa la sesión, aparta el cupo en la base (`eu_ia_reservar`, que también revisa la cuenta, los topes y si la IA está encendida), llama a Gemini y anota los tokens y el costo (`eu_ia_terminar`, tabla `eu_ia_uso`, que se borra a los 13 meses). El contador del panel sale de `eu_ia_saldo` y el resumen del admin, de `eu_admin_ia_mes`. El Asistente IA es `core/asistente.js` (un tipo de campo del editor que trabaja sobre la lista principal de la plantilla, o sobre las que diga `asistente: [{ ruta, fotos }]` en su `datos.js`, como la Arepera) con las acciones `chat` y `foto` de la misma función. Ver `sql/2026-12-10_ia_textos.sql`, `sql/2026-12-12_ia_menu_colores.sql` y `sql/2026-12-12b_ia_asistente.sql`.
- **Créditos de regalo:** para sumarle usos de IA a una cuenta (por ejemplo cuando Gemini falló varias veces), se agrega una fila en `eu_ia_regalos` con el id de la página principal (`sitio_id`), cuántos `texto`, `menu`, `colores` y `foto` suma, hasta cuándo vale (`hasta`) y el `mensaje` que el dueño ve arriba en su panel hasta que toca «Entendido». Mientras vale, se suma al cupo del mes de su plan. El mensaje habla de las fallas de Gemini (el servicio de Google), nunca de Tiendo. Ver `sql/2026-12-18_ia_regalos.sql`. Desde diciembre de 2026 es más fácil hacerlo en admin → **Novedades** (un premio con créditos de IA), que además le avisa en la campanita.

## Pagos y suspensiones

- Cuando un cliente reporta un pago en su panel, te aparece en **Pagos** con la referencia, la captura y el plan que paga. **Aprobar** le pone ese plan, corre su fecha de corte y, si estaba suspendida, la reactiva.
- Si te pagan por fuera (efectivo, transferencia), ábrelo en **Clientes** y usa **Registrar un pago**: eliges plan y periodo, el monto sale solo y queda aprobado de una vez.
- Un cliente puede tener hasta 5 pagos esperando revisión y reportar hasta 8 en un día; así no se te llena la lista con reportes repetidos.
- **Suspender** oculta la página al instante (en una cuenta Pro, también sus páginas adicionales); **Reactivar** la vuelve a mostrar.
- En **Ajustes** puedes encender **Suspender solas las páginas vencidas**: cada noche a las 12:30 am se suspenden las que pasaron los días de gracia sin pagar. Las pruebas gratis vencidas se suspenden siempre.
- **Eliminar** borra la página, sus fotos, sus pagos, sus pedidos y su usuario; en una cuenta con varias páginas, la cuenta entera. Te pide escribir el usuario para confirmar. Una página adicional se puede eliminar sola desde la ficha de la cuenta.

En **Ajustes** pon también tus datos de cobro (Pago Móvil, Zelle, Binance): tus clientes los ven en su panel con botón para copiar. En la portada solo se ven los nombres de las formas de pago, no los datos.

## Al abrir la página de un negocio

Mientras llegan los datos del negocio (nombre, colores, productos), la página no muestra la plantilla de muestra: se ve el fondo liso y, si tarda más de un tercio de segundo, una rueda pequeña. Apenas está armada con lo del negocio, aparece de una vez. La pestaña tampoco dice el nombre de la plantilla («Bodegón») mientras carga. Si algo fallara, la página se muestra igual a los 8 segundos (`core/sitio.css` «Mientras carga» y `.eu-listo` en `core/sitio.js`).

## Páginas de Sonrisas (plan Pro de la app para consultorios)

Los consultorios que pagan el plan Pro de Sonrisas tienen aquí su página con la plantilla Consultorio. Se cobra allá: en Tiendo no pagan, no suman en «Lo que suman los planes pagos activos» y en el administrador salen con el sello **Sonrisas Pro**.

- **Cómo entra el doctor:** en Sonrisas toca «Editar mi página» y llega a `/panel/#sonrisas=PASE`. El pase dura 3 minutos y sirve una vez; la función `eu-sonrisas` lo canjea con Sonrisas de servidor a servidor y le abre la sesión. No tiene usuario ni contraseña de Tiendo.
- **La primera vez** se crea la página con lo que ya está en Sonrisas (nombre, celular, dirección, horario, tratamientos con precio y odontólogos). Lo que la plantilla trae de muestra (opiniones, años de experiencia, descuentos) va vacío: no se publica nada inventado. Después, lo que cambie en Sonrisas no toca la página.
- **Si el plan vence o cambia,** Sonrisas avisa y la página se pausa; al renovar vuelve sola con todo. Por si un aviso no llega, la copia diaria de GitHub pregunta por las que están por vencer y cada noche se pausan las vencidas. Una página que suspendiste tú desde el administrador no se reactiva sola.
- **Piezas:** `sql/2026-12-22_sonrisas.sql`, `supabase/functions/eu-sonrisas/` (se instala sin verificar JWT, no lleva secretos), `sonrisas` en `core/config.js` y `pruebas/sonrisas.test.js`.

## Publicar sin romper las páginas abiertas

Al publicar, nadie debe quedar con una mezcla de código nuevo y viejo (eso dejaba el menú vacío durante unos minutos):

- Los archivos de `core/` se revisan en cada visita (`max-age=0, must-revalidate` en `vercel.json` y `_headers`). Si no cambiaron, el servidor contesta "sigue igual" y no se vuelven a bajar, así que casi no cuesta velocidad.
- Cada plantilla revisa que las funciones comunes nuevas existan antes de usarlas (`memoria` para `EU.cliente` y `ofertas` para `EU.promos` al principio de cada `t/<plantilla>/app.js`). Si faltan, la página funciona igual, solo sin esa función.
- Al agregar una función común nueva que usen las plantillas, sigue la misma idea: que la plantilla no se caiga si todavía no está.

## Cuando compres el dominio

1. En Vercel, abre el proyecto **eu-digital-solutions** y ve a **Settings > Domains**. Agrega `tudominio.com`.
2. Para que cada cliente tenga su subdominio (`pizzeria-luigi.tudominio.com`), agrega también `*.tudominio.com`. Vercel te pide usar sus servidores de nombres (nameservers) para eso; te dice cuáles poner donde compraste el dominio.
3. En `core/config.js` cambia `dominioBase: ""` por `dominioBase: "tudominio.com"` y súbelo.

Si un cliente compra su propio dominio, agrégalo también en **Settings > Domains** y escríbelo en su ficha (**Datos de la cuenta > Dominio propio**).

## Capacidad: cuántos clientes aguanta

Revisado para 100 negocios (26 nov 2026). La velocidad no es problema: cargar una página tarda 0,013 ms en la base de datos y 100 negocios con mucho movimiento son 1 o 2 visitas por segundo en la hora pico. Lo que se acaba son las cuotas de los planes gratis:

- **Supabase gratis:** 5 GB + 5 GB de transferencia al mes, 500 MB de base de datos, 1 GB de archivos y sin copias de seguridad. Si se pasa, Supabase puede bloquear todas las consultas y **se caen todas las páginas a la vez**. **Supabase Pro** (US$25 al mes): 250 + 250 GB, 8 GB de base, 100 GB de archivos y copias diarias. Conviene pasarse antes de unos 20 o 30 clientes.
- **Vercel gratis (Hobby):** pocas solicitudes y transferencia al mes y es para uso personal, no comercial. **Vercel Pro** (US$20 al mes) para cobrar suscripciones.
- Cada visita nueva baja de 0,5 a 1,6 MB (Burgers es la más pesada por la animación); quien vuelve casi no baja nada. Cada pedido ocupa unos 470 bytes y se borra a los 400 días.

Lo que ya hace la plataforma para gastar menos:

- **Fotos en dos tamaños:** cada foto que sube un dueño se guarda grande (`…-g.webp`) y en una versión de 400 px (`…-p.webp`). Las tarjetas del menú, los íconos, el carrito y el logo usan la chica (unas 4 o 5 veces menos transferencia); la grande solo sale donde la foto se ve grande. Si la chica faltara, la página pide la grande sola. Las fotos subidas antes de este cambio no tienen versión chica y se siguen usando grandes. Al limpiar fotos sin usar, el panel no borra una chica mientras su grande esté en uso.
- **La dirección muestra el nombre del negocio, no el de Tiendo:** el enlace que reparten el panel, el registro y el admin es `negocio.tiendo.store` (`EU.enlaceNegocio` en `core/api.js`; en localhost o vercel.app queda `?n=`). Un enlace viejo `www.tiendo.store/?n=negocio` pasa solo al subdominio (con el cupón y lo demás que traiga), y en el subdominio la plantilla deja la barra en `/` (sin `/t/plantilla/` ni `?n=`; `limpiarDireccion` en `core/sitio.js`). Tiendo queda al final de la página con «Hecho con Tiendo». Por eso los archivos de las plantillas van siempre con rutas completas (`/core/…`, `/t/plantilla/…`), nunca relativas. Necesita `*.tiendo.store` en Vercel (ya está). Ver `pruebas/paginas.test.js`.
- **El enlace de un negocio va directo:** quien abre `tiendo.store/?n=negocio` (o el subdominio, o el dominio propio) entra por `index.html`, que también es la portada. Antes de pasar a la página del negocio solo baja 3 archivos (`core/idiomas.js`, `core/config.js` y `core/fallas.js`); lo de la portada (unos 230 KB: las 25 descripciones de plantillas, los planes, la medición de la publicidad…) se baja solo si de verdad es la portada. **Si agregas una plantilla,** súmala a la lista `PLANTILLAS` de `index.html`, además de su `<script>` en `registro/index.html` y `panel/index.html`.
- **Traducciones de la plataforma:** `core/idiomas-plataforma.js` (unos 90 KB) solo se baja en la portada, el registro y el panel cuando no están en español.
- **Comprobantes de pago:** al abrir tu panel (una vez al día) se borran las capturas de los pagos ya revisados con más de 6 meses. El pago queda en el historial, sin la captura.
- **Topes del registro:** en **Ajustes > Planes y precios** cambias cuántas cuentas se pueden crear por hora (100), por día (500) y desde una misma conexión al día (6). Si haces una campaña grande o una charla con muchos en el mismo wifi, súbelos ese día. Ver `sql/2026-11-26_capacidad.sql`.

## Países y monedas

Tiendo trabaja con negocios de **Venezuela, Argentina, Chile, Colombia, Ecuador, El Salvador, España, Estados Unidos y Panamá**. Cada página trabaja con el país de su negocio:

| País | Moneda de la página | Formas de pago de muestra |
|---|---|---|
| Venezuela | Dólares y también bolívares, con la tasa del BCV | Pago Móvil, efectivo, Zelle y punto de venta |
| Argentina | Pesos argentinos (ARS), sin centavos | Mercado Pago, transferencia, efectivo y tarjeta |
| Chile | Pesos chilenos (CLP), sin centavos | Transferencia, efectivo y tarjeta |
| Colombia | Pesos colombianos (COP), sin centavos | Nequi, Daviplata, transferencia, efectivo y tarjeta |
| Ecuador, El Salvador y Panamá | Dólares | Transferencia, Deuna (Ecuador), Yappy (Panamá), efectivo y tarjeta |
| España | Euros (8,50 €) | Bizum, tarjeta, efectivo y transferencia |
| Estados Unidos | Dólares | Zelle, Cash App, Venmo, efectivo y tarjeta |

- **Al entrar se elige el país.** La portada pregunta «¿Dónde está tu negocio?» con los 9 países. De entrada marca el que eligió la última vez o, si es la primera, el de la zona horaria de su teléfono; `?pais=CL` en el enlace lo fija (sirve para la publicidad de cada país). Con eso cambian el pedido de muestra, los precios y los textos, y el registro y las demos de las plantillas se abren con ese país.
- **El registro** trae el mismo país (y la zona horaria en España y Estados Unidos, que tienen varias), revisa que el WhatsApp esté completo con el código del país y los guarda en la página (`contenido.negocio.pais` y `contenido.negocio.zona`).
- **Los bolívares y la tasa del BCV solo salen en Venezuela:** en la portada, el registro, las páginas y el panel. Fuera de Venezuela no se pide la tasa ni se ofrece Pago Móvil.
- **Lo que cambia con el país:** la moneda de los precios (los de muestra ya vienen convertidos y redondeados: $8.50 pasa a $8.100 en Chile), el total del mensaje de WhatsApp («$8.100 CLP»), el código del teléfono, las formas de pago y la ciudad de muestra, el documento que pide el Consultorio (cédula, DNI, RUT…) y la hora: el horario de atención, la agenda, los reportes del día y los avisos de citas van con la hora local del negocio, aunque el teléfono del cliente o del dueño esté en otro país (quien reserva desde Madrid una barbería de Caracas ve y aparta las horas de Caracas). En el código, una hora de cita se arma con `EU.instante("AAAA-MM-DD", minutos)` (en `core/sitio.js` para las páginas y en `core/util.js` para el panel) y «hoy» es `EU.hoyISO()`; nunca con `new Date(año, mes, día, hora)` ni `new Date()` como día, que usan la hora del teléfono.
- **Cambiar de país:** en el panel, **Mi negocio → País y moneda**. Lo que sigue igual que de fábrica pasa al país nuevo; los precios que el dueño ya cambió **no se convierten** (el panel le avisa que los revise).
- **Lo que pagan a Tiendo** sigue en dólares en todos los países (fuera de los países con dólar se muestra «US$10»). Tus formas de cobro que solo sirven en Venezuela (Pago Móvil, bolívares) no se le muestran a un negocio de otro país.
- Las páginas de antes de los países no tienen país guardado: son de Venezuela y siguen igual.
- **En tu admin:** cada cliente lleva su bandera y su país en la ficha; al crear un cliente a mano eliges su país; e **Inicio → Registros nuevos → ¿De qué país?** cuenta los registros y los que ya pagan por país.
- **Para sumar un país:** agrégalo en `core/catalogos.js` (`K.paises` y sus formas de pago), en `eu_priv.zona_pais` (Supabase) y en `ZONAS` de `supabase/functions/eu-avisos/index.ts`. Ver `sql/2026-12-04_paises.sql`.

## Tasa del BCV automática

Solo para los negocios de Venezuela (ver **Países y monedas**). Las páginas usan sola la tasa oficial del BCV (encendida de entrada en **Hoy → Tasa del día**). La consulta la hace `api/tasa.js` (una función de Vercel): primero DolarApi (`ve.dolarapi.com/v1/dolares/oficial`, que la toma del BCV) y, si falla, la página del BCV. La respuesta queda en el caché de Vercel 30 minutos, así que todas las páginas comparten una sola consulta.

- Si el dueño apaga «Usar la tasa del BCV», pone la suya a mano (como antes).
- Si el BCV no responde, la página usa la última tasa que vio ese teléfono (hasta 3 días) o la que el dueño puso a mano.
- Cada pedido guarda la tasa de ese momento, para el cierre en bolívares de los reportes.
- La portada muestra el precio de los planes también en bolívares, a la tasa de hoy, a quien elige Venezuela.

## Reportes de ventas (panel → Ventas)

La pestaña **Ventas** (antes «Mis pedidos»; en las plantillas de citas, «Estadísticas») tiene **Día / Semana / Mes**, flechas para ir hacia atrás y **Volver a hoy**:

- **Cifras:** ventas en la moneda del negocio (en Venezuela, en $ y Bs), pedidos (y cuántos faltan por atender), ticket promedio y visitas («8 de cada 100 pidieron»), comparadas con el mismo tramo del período anterior (hoy hasta esta hora contra ayer hasta esta hora).
- **Gráfica:** por hora en el día y por día en la semana y el mes; se cambia entre ventas y pedidos, y al tocar una barra sale el detalle.
- **Cierre del día / Cómo te pagaron:** cada forma de pago (en Venezuela, en $ y en Bs, con la tasa de cada pedido). **Lo más vendido** y **Cómo te piden** (delivery, para llevar…).
- **Pedidos:** la lista con su estado. El dueño marca cada uno **Entregado** o **No se concretó** (este sale de las cuentas) y lo puede deshacer. En «Hoy» sale la tarjeta **Ventas de hoy** con los que faltan por atender. El día de hoy se actualiza solo cada minuto.
- **Descargar:** **PDF** (reporte listo para imprimir o mandar por WhatsApp, con gráfica, cierre, lo más vendido y todos los pedidos) y **Excel** (.xlsx con las hojas Resumen, Pedidos y Productos). En el teléfono se abre «Compartir». Los arma el propio teléfono, sin servicios externos (`core/descargas.js`).
- Los pedidos se guardan 13 meses. Ver `sql/2026-12-03_reportes.sql` y `panel/reportes.js`.

## Vendedores (panel → Vendedores)

Para los negocios que venden con un equipo. Está solo en **Vitrina Neón, Boutique y Tecnología** (lo dice `vendedores: true` en su `datos.js`), y solo con el **plan Pro o la prueba gratis**; con el Básico la sección explica que viene con Pro. Viene **apagado**: mientras no se active, la página y los pedidos quedan igual que siempre.

- **Activar:** el dueño toca el interruptor en **Vendedores** y agrega a cada uno con su nombre y su comisión (hasta **10**). Con **Mandar datos** se le envía por WhatsApp todo lo suyo.
- **Enlaces (públicos, para vender):** uno general y uno para Instagram, Facebook, TikTok y sus clientes de WhatsApp (`?v=ana`, `?v=ana-ig`…). El pedido llega con «Vendedor: Ana Pérez (Instagram)».
- **Código (privado, para mirar):** 8 letras y números (`K7QM-3XHP`). El vendedor lo escribe en `tiendo.store/vendedores/` y ve **solo lo suyo**: ventas cobradas y por cobrar, su comisión del mes y sus enlaces. No puede cambiar nada ni ve a otros vendedores, los totales del negocio o los datos de los clientes. Si alguien más lo supo, **Editar → Cambiar su código**. Diez códigos malos seguidos bloquean por una hora.
- **El cliente se queda con quien lo trajo primero.** Con los vendedores activados la página pide el WhatsApp del cliente: así se le reconoce aunque vuelva por el enlace normal o el de otro vendedor. El teléfono no se guarda, solo una huella distinta en cada negocio. Si vuelve desde otro teléfono, el mensaje de WhatsApp puede llegar sin el nombre del vendedor, pero en el panel la venta sí queda a su nombre.
- **La comisión cuenta cuando se cobra.** El dueño toca **Ya la cobré** (en **Hoy** se lo recuerda). Es sobre los productos, sin el envío, y con el porcentaje que tenía el vendedor ese día: cambiarlo después no toca las ventas viejas.
- **Corregir:** pasar la venta (y ese cliente) a otro vendedor o dejarla sin vendedor, deshacer lo cobrado o marcar que no se concretó. **Anotar una venta a mano** sirve para lo vendido por fuera, y también suma en Ventas.
- **Quitar vendedor:** su código y su enlace dejan de contar (la página se sigue abriendo), sus ventas quedan guardadas y sus clientes pasan a otro o a nadie.
- **Descargar Excel:** el mes con el resumen por vendedor y cada venta.
- Tiendo solo calcula: el pago de la comisión lo hace el dueño. Si apaga los vendedores o baja a Básico, todo queda guardado y vuelve al activar.

Ver `sql/2026-12-22b_vendedores.sql` (reglas, topes y permisos), `core/vendedores.js` (la página), `panel/vendedores.js`, `vendedores/` y `pruebas/vendedores.test.js`. Para agregarlo a otra plantilla: cargar `/core/vendedores.js` en su `index.html`, usar `EU.vendedores` en su `app.js` como en Vitrina Neón y poner `vendedores: true` en su `datos.js`; en la base hay que sumarla en `eu_priv.vendedores_permitido`.

## Recordatorios (panel → Recordatorios)

Para que el cliente vuelva a tiempo: el dueño anota el cambio de aceite (u otro servicio) que le hizo a un carro o una moto y cuándo le toca el próximo, y el panel le dice a quién avisarle. Está solo en **Repuestos** y **Motos** (lo dice `recordatorios: {…}` en su `datos.js`), con el **plan Pro o la prueba gratis**; con el Básico la sección explica que viene con Pro y lo anotado queda guardado. No cambia nada en la página: lo ve solo el dueño.

- **Anotar un servicio:** WhatsApp del cliente, nombre, carro (propone los que ya cargó en «Carros»), qué se le hizo, la fecha y cuándo le toca el próximo (1, 3, 6 meses, 1 año u otra fecha). El kilometraje es opcional. Al guardar puede **mandarle la fecha** al cliente.
- **Por avisar:** a quién le toca en los próximos 7 días o ya le tocaba. Sale también en **Hoy**. **Avisarle por WhatsApp** abre el chat con el mensaje escrito y lo marca como avisado; **No lo envié** lo devuelve. **Tiendo no envía nada solo**: cada mensaje lo manda el dueño.
- **Ya vino:** anota el servicio de hoy con el mismo plazo de la vez pasada y guarda el anterior en su historial (se ve en **Más**). Si lo anota como nuevo con el mismo teléfono, carro y servicio, también sigue el historial y no queda repetido.
- **Tus clientes:** buscar por nombre, carro, placa o teléfono, ver los ya avisados que no han vuelto, **corregir** y **borrar** (con todo su historial). Lo de quien no volvió en 2 años se borra solo.

Ver `sql/2026-12-24_recordatorios.sql` (reglas, topes y permisos), `panel/recordatorios.js`, `pruebas/recordatorios-base.test.js` (la base de verdad) y `pruebas/recordatorios.test.js`. **Para otra plantilla:** poner `recordatorios: { vehiculo, ejemplo, servicios, conocidos }` (y si hace falta `meses`, el plazo de entrada, y `saltos`, los kilómetros) en su `datos.js` como en Repuestos (los textos nuevos, en `core/idiomas-plataforma.js`) y sumarla en `eu_priv.recordatorios_permitido`.

## Tarjeta de sellos (panel → Sellos)

La tarjeta de cartón de «compra 10 y llévate uno», pero en la página: cada pedido da un sello y al llenarla el cliente gana lo que diga el dueño. Está en **todas las plantillas menos Farmacia y Consultorio** (`sellos: false` en su `datos.js`: en salud no se guarda quién viene), con el **plan Pro o la prueba gratis**. Viene **apagada**: mientras no se active, la página y los pedidos quedan igual que siempre.

**Para el dueño**

- **Activar:** en **Sellos** escribe qué se gana su cliente, con cuántos sellos (3 a 20), el dibujo y, si quiere, una compra mínima (sin el envío) o que el primer pedido valga 2. La vista previa cambia mientras escribe.
- **Todos los días:** cada pedido de alguien que quiso sumar aparece en **Sellos por confirmar** (y se lo recuerda **Hoy**). Con el pago, toca **Dar sello**. Si marca el pedido como **Entregado** en Ventas (o **Ya la cobré** en Vendedores), el sello se pone solo; con **No se concretó** se quita. En las plantillas con **Agenda**, cada cita apartada trae su sello y se pone con **Ya vino** (si se cancela, se quita). Todo se puede **deshacer**.
- **Premios por entregar:** al llenarse una tarjeta el premio queda ahí hasta tocar **Ya lo entregué**, y empieza una tarjeta nueva con los sellos que sobraron.
- **Avisarle por WhatsApp** abre el chat con el mensaje listo y el enlace a su tarjeta. **Dar un sello a mano** es para lo que se vende en el local. **Cuéntales a tus clientes** trae el mensaje para los estados.
- Cambiar las reglas no perjudica a nadie: quien ya empezó conserva su meta (o la nueva si es menor) y lo ganado no cambia. Apagarla o bajar a Básico guarda todo; vuelve al activar.

**Para quien compra**

- Arriba de la página ve «Junta 10 sellos y gana: …» o cuánto lleva. Al agregar el primer producto le sale «¡Gana un sello con este pedido!» y en el pedido hay una casilla con su avance y su WhatsApp (en citas y lavadoras, donde el teléfono ya se pide, es un cuadrito para marcar). Debajo dice si el sello ya va con el pedido. El número va en el mensaje al dueño.
- **Sin su WhatsApp no hay sello.** Si toca enviar y no lo escribió (o le faltan cifras), la casilla se lo avisa una vez y pone el cursor ahí. Si toca enviar otra vez, el pedido sale igual, sin sello, y en ese teléfono no se le vuelve a preguntar en 30 días. Ese sello lo puede dar el dueño en «Dar un sello a mano».
- Al volver de WhatsApp ve su tarjeta con el sello por confirmar; cuando el dueño lo confirma, cae el sello con «¡Ganaste un sello!» y al llenarla «¡Llenaste tu tarjeta!», con el botón para pedir el premio. También puede marcar «Quiero mi premio en este pedido».
- La tarjeta se ve en el teléfono con el que pidió (una llave al azar guardada ahí). Escribir el número de otra persona **no** deja ver su tarjeta. Si cambia de teléfono, el dueño le manda su enlace. **Borrar mi tarjeta** quita sus datos.

Ver `sql/2026-12-22c_sellos.sql` (reglas, topes y permisos), `core/sellos.js` y `core/sellos.css` (la página y el dibujo), `panel/sellos.js`, `pruebas/sellos-base.test.js` (la base de verdad) y `pruebas/sellos.test.js`. **Una plantilla nueva:** cargar `/core/sellos.js` después de `sitio.js` y llamar a `EU.sellos.montar(campo del nombre)` al armar el formulario (con `{ tel, despues }` si ya pide el teléfono, `total` si no usa `EU.promos` y `cita: true` si reserva una hora; las que usan `core/agenda.js` avisan solas con `EU.sellos.cita`). El mensaje debe llevar una línea `*Cliente:* …`, `*Nombre:* …` o `*Titular:* …`, y salir por `EU.wa`.

## Novedades: la campanita del panel (admin → Novedades)

En la esquina del panel de cada cliente hay una campanita. Ahí le salen las funciones nuevas que vas sacando y los premios que le das, con un número rojo de lo que no ha leído.

**Para escribir uno**, entra a tu admin → **Novedades**. Puedes empezar con una idea ya escrita (tarjeta de sellos, días gratis, créditos de IA) o con la tuya. A la derecha (abajo en el teléfono) ves cómo queda.

- **Función nueva o premio.** Un premio puede ser **días gratis** o **créditos de IA**: al publicar se suman solos a las cuentas, y antes te pregunta a cuántas. **Otra cosa** (un descuento, un diseño) solo le avisa: se lo entregas tú.
- **Para quién:** todos, los de un plan, los de una plantilla o un solo cliente. También desde la ficha de un cliente, con **Darle un premio**.
- **Encuesta:** el dueño contesta **Mal, Regular o Bien** desde la campanita; con Mal o Regular se le pregunta en qué podemos mejorar. Cada respuesta sale en **Publicados** (primero las malas, con **Escribirle** para abrir su WhatsApp) y te llega como aviso al teléfono. Lo que toca se guarda al momento, aunque no escriba nada, y puede cambiarlo. Le llega a las cuentas que ya existían al publicarla. Borrar la encuesta borra las respuestas. Ver `sql/2026-12-25_encuestas.sql` y la acción `encuesta` de `eu-avisos`.
- **Botón:** lo lleva a una parte de su panel (si su plantilla no la tiene, el botón no le sale) o a un enlace.
- **Publicados:** cuántos lo leyeron, **Corregir** (los textos, el botón y hasta cuándo se ve), **Borrar** y **Copiar para WhatsApp**. La campanita solo la ve quien entra a su panel: para los demás está ese texto. Si es para un cliente, abre su chat con el mensaje listo.

**Reglas**

- Un premio se da **una sola vez**, aunque se toque «Publicar» dos veces o se corte la conexión. Corregir o borrar el aviso **no quita** lo que ya se dio.
- Los días se suman a la fecha de corte (o a la prueba); si ya venció, cuentan desde hoy. No van a las cuentas sin fecha ni a las de Sonrisas, que se pagan allá.
- Un premio para varios es para las cuentas activas. A una suspendida se le puede dar eligiéndola a ella, pero su página sigue suspendida hasta que la reactives.
- Quien no recibió el premio no lo ve. Quien se registra después ve las funciones ya leídas y no los premios de antes.
- Leído vale para toda la cuenta: si la abre en otro teléfono, ya no le sale. En **Hoy** hay además una franja hasta que abra la campanita.
- Lo que escribes sale tal cual, sin traducir, aunque el panel esté en otro idioma.

Ver `sql/2026-12-23_novedades.sql` (a quién le llega, lo que se da y los permisos), `core/novedades.js` (cómo se ve un aviso), `panel/novedades.js`, `admin/novedades.js`, `pruebas/novedades-base.test.js` (la base de verdad) y `pruebas/novedades.test.js`.

## Registro automático de fallas (admin → Fallas)

Si algo se rompe en una página de un negocio, el panel, la portada, el registro o el admin, `core/fallas.js` lo anota solo: qué falló, dónde, en qué plantilla y negocio, y en qué navegador (sin datos personales). Las fallas iguales se agrupan con cuántas veces pasaron. Ignora el ruido (cortes de red, extensiones del navegador y el código que mete el navegador de otras apps, como `WebViewJavascriptBridge`, que en la pila solo dice `<anonymous>` sin ningún archivo de la página) y manda como mucho 5 por visita. En la portada, `catalogos.js` se pide antes que los datos de las plantillas: si la red del teléfono lo corta se pide dos veces más y, si nunca llega, sale «No pudimos cargar la página» con **Intentar de nuevo** (antes rompía las 25 plantillas). En la página de un negocio, si no baja una parte del código (`core/sitio.js`, `core/catalogos.js`…) o el teléfono se quedó con una copia vieja de `catalogos.js`, la página se **recarga sola una vez** por visita y abre bien (si era una copia vieja, antes baja otra vez los archivos, porque Chrome al recargar puede repetir su copia guardada); solo si vuelve a fallar sale el aviso con **Intentar de nuevo** y se anota en Fallas (prueba en `paginas`); lo mismo hacen el registro, el panel, afiliados, vendedores y el admin mientras abren (nunca con alguien ya escribiendo): si tampoco baja, sale el aviso con **Intentar de nuevo** y se anota **una** falla que dice qué archivo faltó; la base acepta hasta 20 por hora desde una misma conexión y guarda las de los últimos 30 días.

- En el admin: aviso en **Resumen** si hubo fallas en las últimas 24 horas, número rojo en la pestaña **Fallas** y, en cada falla, **Copiar para soporte** (copia todo lo necesario para arreglarla) y **Ya está resuelta**.
- Ver `sql/2026-12-03_fallas.sql`.

## Portada, Google y «Por activar»

- **Portada:** sección «Lo que ganas con tu propia página» (cero comisión, stock, agenda, QR, idiomas), oferta **«Te creamos tu página web gratis»** justo debajo del inicio, con botón y número de WhatsApp (el de `whatsappMarca` en `core/config.js`), y un botón flotante **¿Dudas?** de WhatsApp.
- **Google:** `robots.txt` y `https://www.tiendo.store/sitemap.xml`, que arma solo la lista con la portada, las demos y todas las páginas en línea de tus clientes (su subdominio o su dominio propio). Cada página de negocio pone su descripción y su ficha de negocio local (nombre, ciudad, teléfono, horario, redes) para las búsquedas por zona. **Para activarlo:** entra a search.google.com/search-console, agrega la propiedad de tipo **Dominio** `tiendo.store` (te pide un registro TXT en el DNS: lo pegas donde compraste el dominio o en Vercel → Domains), y en **Sitemaps** envía `https://www.tiendo.store/sitemap.xml` (con www: sin www redirige, y el mapa anuncia las páginas de Tiendo con www por lo mismo).
- **Cómo sale Tiendo en Google:** el ícono va en PNG y `favicon.ico` (Google no lee el SVG), y la portada pone su dirección, su foto (`img/compartir.jpg`), su nombre y su logo (`datosDeLaPortada` en `index.html`; solo en la portada, nunca en el subdominio de un negocio). Las páginas `/para/<plantilla>/` van en el mapa: al sumar una, agrégala a `PRESENTACIONES` en `middleware.js`.
- **Admin → Inicio → Por activar:** quienes se registraron hace 1 a 10 días y no han cambiado nada de su página, con un botón **Escribirle** que abre WhatsApp con el mensaje listo (ofrece ayudarles o armársela).

## «Hecho con Tiendo» e «Invita y gana»

- **Logo de Tiendo:** bolsa oscura con toldo amarillo, la T blanca y la flecha. El dibujo completo está en `img/marca/tiendo-marca.svg`; el ícono (cuadro oscuro) en `img/favicon.svg`, `img/icono-192.png`, `img/icono-512.png` y `img/icono-512-m.png` (con margen para Android); para redes, `img/marca/perfil-tiendo.png` y `img/marca/nombre-tiendo.png`. Colores de la marca: carbón `#1C252E` y amarillo `#FEB703` (en `core/panel.css`: `--carbon`, `--carbon-suave` y `--sol`). El botón principal de la portada va en amarillo.
- **Marca al pie:** las páginas del plan Básico y de la prueba muestran «Hecho con Tiendo · Crea la página de tu negocio gratis», con enlace a la portada marcado con el usuario del negocio (`?origen=pagina-usuario&ref=usuario`). Las páginas **Pro no la llevan**. Lo decide la base de datos (`eu_sitios.con_marca`, cambia sola con el plan; el dueño no la puede quitar).
- **Referidos:** en el panel, **Compartir → Invita a otro negocio y gana un mes gratis**, con su enlace (`/registro/?ref=usuario`), botón de WhatsApp y cuántos invitó y cuántos meses ganó. Cuando apruebas el **primer pago** de un invitado, la base de datos le suma **1 mes** al que lo invitó (una vez por invitado; si estaba suspendido, vuelve a quedar en línea). En la ficha del cliente se ve «Llegó por: pagina-…» o «referido».
- Ver `sql/2026-12-03_marca_referidos.sql`.

## Google Analytics y píxel de Meta (medir la publicidad)

`core/medir.js` se carga solo en la portada y el registro (nunca en las páginas de los negocios ni en el panel). Está apagado hasta que pongas los códigos en `core/config.js`: `ga4: "G-…"` y `metaPixel: "…"`.

- **Eventos:** `crear_pagina` (tocó «Crear»; en Meta: Lead), `ver_demo`, `whatsapp` (Contact) y `sign_up` (se registró; en Meta: CompleteRegistration).
- **De dónde vienen:** si el enlace trae `?origen=instagram` (o `utm_source`, o viene de un anuncio de Facebook/Google), se recuerda 30 días y queda guardado en la cuenta al registrarse. En el admin, **Inicio → Registros nuevos → ¿De dónde vienen?** muestra cuántos se registraron y cuántos ya pagan por cada origen, y **¿De qué país?**, lo mismo por país (para saber qué anuncio de qué país funciona). Ver `sql/2026-12-02_campanas.sql`.

## Copia de seguridad diaria (gratis, con GitHub)

Todos los días a las 3:17 am, GitHub copia la base de datos (`.github/workflows/respaldo.yml`), la cifra con tu frase y la guarda 90 días en **Actions → Respaldo diario → Artifacts**. La misma tarea visita la base para que Supabase no la pause y borra las fotos de inspiración de más de 60 días (estos dos pasos van antes de la copia y no necesitan los secretos de abajo). Si falla, GitHub te manda un correo.

- **Una sola vez:** en GitHub, Settings → Secrets and variables → Actions → New repository secret:
  - `SUPABASE_DB_URL`: en Supabase, botón **Connect** → **Session pooler** → copia la cadena y cambia `[YOUR-PASSWORD]` por la contraseña de la base (si no la recuerdas: Project Settings → Database → Reset database password).
  - `RESPALDO_CLAVE`: una frase larga que inventes. Guárdala también en otro lugar: sin ella la copia no se abre.
- **Probarla:** Actions → Respaldo diario → **Run workflow**.
- **Abrir una copia:** `gpg -d respaldo-AAAA-MM-DD.sql.gz.gpg | gunzip > respaldo.sql`.
- Copia las tablas, las cuentas y la lista de fotos; las fotos en sí siguen en Supabase Storage.

## El código es privado

El repositorio de GitHub es **privado** desde el 25 de diciembre de 2026: solo lo ve quien tú invites. No lo vuelvas a poner público, porque ahí están las plantillas, la estructura de la base y las copias cifradas del respaldo diario. En privado, GitHub da un número limitado de minutos gratis al mes: el respaldo diario los necesita.

## Pruebas automáticas (GitHub → Actions → Pruebas)

Antes de publicar se corren completas con `node pruebas/correr.js`. También a mano en GitHub (**Actions → Pruebas → Run workflow**): ya no corren solas con cada cambio, para no gastar los minutos gratis que necesita el respaldo diario. Abren todas las plantillas, el panel, el admin, el registro y la portada en un Chrome de verdad y revisan que todo funcione: pedidos, stock, citas, avisos, reportes con sus PDF y Excel, tasa del BCV, países y monedas, «Hecho con Tiendo», registro de fallas, idiomas y más. No tocan la base real: Supabase y la tasa del BCV se simulan dentro de cada prueba. Las excepciones son `registro-base` e `ia-base`, que corren las funciones de la base tal como están en `sql/` dentro de un Postgres que vive en la memoria de la prueba (sin conexión a Supabase).

- **Si sale en rojo,** GitHub te manda un correo y en **Actions → Pruebas** se ve cuál falló y por qué. La página se publica igual en Vercel (las pruebas no la frenan): pide que la revisen y se corrige.
- **Correrlas en tu computadora** (necesita Node 22): una vez, `cd pruebas && npm install && npx playwright install chromium`; después, desde la carpeta principal, `node pruebas/correr.js` (todas) o `node pruebas/correr.js stock` (solo las de un archivo).
- **La letra de las pruebas:** las pruebas bloquean las fuentes de Google, así que las páginas se ven con la letra del sistema. En Linux usan DejaVu Sans, la misma que GitHub (`pruebas/lib/letras-como-github.conf`), para que lo que se sale de la pantalla con esa letra ancha falle también en tu computadora y no solo en GitHub. Casi todo Linux la trae; si falta: `sudo apt install fonts-dejavu-core`.
- Están en `pruebas/`: `plantillas` (las 26 abren sin fallas y, en un teléfono de 360 px y en los 4 idiomas, nada se sale de lado ni queda cortado por el borde, tampoco con la hoja del pedido o de la cita abierta), `contraste` (que el texto se lea: cada letra contra su fondo llega al mínimo de WCAG AA, medido con axe-core, en la portada, el registro, el panel y las 26 plantillas, en claro y en oscuro, con cada tema guardado de Apariencia y con la hoja abierta; los colores que el dueño escoge a mano no se miden), `restaurante` (la mesa, la carta con buscador, Bs ⇄ $ y el pedido), `repuestos` (elegir el carro, el cambio de aceite armado, las tablas filtradas, el carro escrito a mano, el aviso del aceite equivocado, el mensaje y el panel), `detodito` (las categorías, el buscador por las palabras del dueño, la ficha con varias fotos, lo vendido sellado, «Agotado» en vez de «Vendido», la foto propia de la portada, el mensaje y el panel), `nombres-largos` (en las 26 plantillas un nombre largo cabe a 360 px sin salirse ni cortarse en una línea, y uno corto queda con la letra de la plantilla), `tapados` (en las 26 plantillas, a 360 px y bajando la página, ningún botón ni enlace queda debajo de otra cosa: así se coló la lista de destinos encima de los botones de transporte en Viajes; las barras fijas no cuentan), `whatsapp` (en las 26 plantillas ningún enlace a WhatsApp abre el chat vacío: el del pie «Contacto» y el teléfono de la portada llegan con «Hola» y el nombre del negocio), `helados` (al detal con sabor y topping, al mayor por caja con lo que sale cada unidad, la tina que solo se vende al mayor, el pedido que pasa de un modo al otro sin los toppings, el pedido mínimo que no deja enviar, el stock que descuenta las unidades de cada caja, el mensaje «AL MAYOR», el modo recordado, empezar en «Al mayor», las flechas del teclado y el inglés), `agropecuaria` (la franja de la hora abierta, por cerrar y cerrada, lo más vendido, la lista por categoría con la presentación, buscar por la presentación, la ficha, lo agotado, la foto propia del banner, el mensaje con la presentación y el panel), `motos` (elegir la moto deja solo lo que le sirve y se recuerda, secciones encima de la moto, buscar por código, la ficha con fotos y a qué motos les sirve, lo agotado, «Para mi moto» en el mensaje, sin servicios ni galería, y el panel), `neon` (la pared con 3 repisas de 4 piezas, «Ver todo» de una repisa, el foco que pide la talla y tacha la agotada, «Quedan 3 en talla 40», el mensaje y el stock con la talla, las repisas elegidas en Apariencia con una vacía y una categoría borrada, el buscador con «cachucha», el enlace `#z2` y lo agotado), `viajes` (los sellos sin las salidas que ya pasaron, la destacada primero, el chip de transporte, la reserva con niño y extras que no deja pasar de los puestos que quedan, la cédula y los demás pasajeros, el 50 % para apartar, el mensaje con la hora y el descuento de puestos; el paquete que salta la fecha sin cupos, el enlace `#b1` y «Cotiza tu boleto»), `tecnologia` (tocar una marca deja solo lo que le sirve, el color que pinta el teléfono, la capacidad en la hoja del equipo, la marca recordada, el mensaje, las marcas que ruedan y se detienen, la orden de servicio técnico, la búsqueda sin resultados y el panel), `mesa` (la mesa giratoria en Burgers, Delicias y Sushi), `stock`, `bodegon` (delivery gratis desde un monto: medidor, mensaje, Chile y el panel), `farmacia` (departamentos con su enlace y el botón atrás, más vendidos, buscador y genéricos, carteles con descuento y fecha, récipe por país, controlados, de turno, modo sin departamentos, inglés, el panel y lo vencido: agotado en la página, «Por vencer», «Vence» y el Excel del inventario), `panaderia` (arma tu torta, encargos con abono, fiestas apagadas, «Se acabó por hoy» y el pan que vuelve solo cada día, España, Colombia e inglés), `agenda` (citas y avisos; en las de belleza, la foto de inspiración atada a la cita, el domicilio con recargo, la hora del evento y el traslado en maquillaje, el salón que solo ofrece a quien hace todo lo elegido y la cita completa en el panel), `panel` (tasa, stock y Ventas con descargas; editar en el teléfono: la página chiquita que se aparta al escribir, Apariencia que empieza por lo de la plantilla con letras y mascotas plegadas, y el buscador de las listas largas), `paginas` (tasa, marca, subdominio, el enlace de un negocio sin bajar lo de la portada, fallas, portada y registro —también a 360 px en los 4 idiomas—, registro con campaña e invitación, y admin), `entrada` (entrar al panel aunque escriban el nombre del negocio, el enlace o el correo; recuperar la contraseña; la sesión que no saca al dueño por una falla pasajera y lo que no alcanzó a guardar), `idiomas` (el inglés en las plantillas, la portada, el registro y el panel, sin tocar las frases del dueño), `mapa` (el mapa del sitio para Google y la vista previa al compartir un enlace: el nombre escapado y, si la base falla, sin «Página no disponible»), `registro-base` (la función de registro de la base: con y sin código de creador, código que no existe, usuario o WhatsApp repetidos), `ia-base` (la IA en la base: cupos por plan y por mes en la hora de cada país, el cupo de fotos con su modelo y precio, topes en dólares, cuenta suspendida, IA apagada y permisos), `ia-panel` (la función `eu-ia` con Google simulado: el tipo de negocio de las 26 plantillas y los cuidados de las que lo necesitan, sin clave, Google saturado y los modelos de respaldo, respuestas rotas o bloqueadas y el costo anotado; los botones del panel con Deshacer, las descripciones que faltan, las preguntas sugeridas sin pasarse del máximo, nada en opiniones ni equipo, los errores en la nota, inglés; el Asistente IA: la conversación con el catálogo y las fotos, las fotos recortadas de un catálogo (agregar y cambiar la foto de uno), el diseño según el logo con las opciones de la plantilla y la guía del panel, lo que propone con su categoría nueva, cambiar, quitar, hacer la foto, deshacer y guardar, reintentar lo que falló, «prendas» en la boutique, el plan sin fotos, inglés y la Arepera con sus rellenos sin precio ni fotos y sus bebidas con grupo, cada lista con su conversación; las fotos con IA: modelos en orden, sin facturación en Google, bloqueadas y sin cupo; y la sección del admin), `paises` (dinero y teléfonos de cada país, portada, registro, páginas y panel sin bolívares fuera de Venezuela, y las 26 demos en Chile y España) y `unidades` (lector de la tasa, Excel, PDF y la función de avisos con su cifrado y la limpieza de las fotos vencidas).
- Al agregar algo nuevo, conviene sumarle su prueba: cada archivo `*.test.js` es una lista de `{ nombre, fn }`.
- **Colores de una plantilla o de un tema nuevo:** un mismo color casi nunca sirve a la vez de fondo de botón con letras blancas y de texto sobre el papel (en oscuro, menos). Por eso algunas plantillas tienen la variable del texto aparte: `--tomato-txt` (pizzería), `--rojo-texto` (delicias y licorería; en hamburguesas, el aviso de la hoja, más claro en oscuro), `--rojo-fondo` (sushi, los botones en oscuro), `--oro-claro` y `--oro-fondo` (barbería: el dorado de la cabecera, que sigue oscura en los temas claros, y el de los rellenos con letra oscura, como el día y la hora elegidos) y `--wa-txt` (lavadoras). Y nada de transparencia (`opacity`) en el texto: lo deja más bajo de lo que parece. La prueba `contraste` avisa si algo no se lee.

## Supabase

El plan gratis pausa el proyecto si pasa una semana sin visitas y no guarda copias de seguridad. Con clientes usando sus páginas no se pausa, pero si un día ves todo caído, entra a Supabase y toca **Restore**. Cuando tengas varios clientes pagando, conviene el plan Pro.

## Qué hay en cada carpeta

- `core/`: lo que comparten todas las páginas (conexión con Supabase, temas, animaciones, el editor de los paneles, el QR, la tarjeta para compartir, los planes, instalar la app, la portada y la mesa giratoria con sus ingredientes en `core/img/ingredientes/`).
- `t/<plantilla>/`: cada plantilla con sus fotos, y su `datos.js`, que dice qué puede cambiar el cliente y trae su descripción.
- `panel/`, `admin/`: los dos paneles, cada uno con lo necesario para instalarse como app.
- `registro/`: la página de registro con prueba gratis.
- `vendedores/`: donde cada vendedor mira sus ventas con su código.
- `middleware.js`: arma la vista previa cuando se comparte un enlace.
- `img/`: el ícono de Tiendo y la tarjeta de la portada.
- `sql/`: los cambios de la base de datos (ya están aplicados).
- `supabase/functions/`: las funciones que corren en Supabase (ya están instaladas allá); no se publican en Vercel.
- `t/boutique/vendor/`: el motor de la vista 360 (three.js 0.169, licencia MIT), guardado en la propia página para no depender de otro servicio.
  - **Fotos de las prendas:** en el panel, «Fotos de la prenda» sale apenas se abre la prenda, debajo de la descripción (`fotos` de cada prenda). Esas fotos valen para todos los colores: salen en la tarjeta, en la portada y en la ficha en vez del 3D. Dentro de cada color está «Fotos solo de este color» (opcional): si un color tiene fotos propias, salen esas al elegirlo (`t/boutique/puente.js`). Prueba: `pruebas/boutique-fotos.test.js`.
- `tools/`: herramientas internas; no se publican.
- `pruebas/`: las pruebas automáticas; no se publican.
- `.github/workflows/`: las tareas de GitHub (copia de seguridad diaria y pruebas).

## Opciones de apariencia (panel → Apariencia)

- **El orden de Apariencia:** primero va **«Detalles de tu plantilla»** (los textos y fotos propios de cada plantilla, lo que más se cambia), después los temas, colores y lo demás. Las letras y las mascotas salen **plegadas**: se ven las primeras 6 letras y 9 mascotas (más la que esté elegida, aunque esté más abajo) y un botón **«Ver todas las letras» / «Ver todas las mascotas»** abre el resto («Ver menos» las vuelve a plegar). Así Apariencia pasó de unas 9 pantallas a unas 7 en el teléfono (`plegar` en `core/campos.js`).
- **Letra de los títulos** (`tema.fuente`, catálogo `fuentes` en `core/catalogos.js`): 24 letras más «la de la plantilla». En el panel cada opción sale escrita con su propia letra y con el nombre del negocio (campo `fuentes` de `core/campos.js`; pide todas las letras a Google Fonts una sola vez). La página aplica la elegida en las variables que dice `P.varFuente`.
- **Forma de los botones** (`tema.botones`, catálogo `formasBoton`): redondeados, cuadrados o píldora. Cada plantilla dice en `datos.js` cuáles son sus botones de texto (`botones: ".agregar, .enviar…"`, selectores CSS); los botones redondos de solo ícono no cambian. `EU.aplicarTema` pone el radio con una regla `#eu-botones`.
- **Cómo se ve el menú** (`tema.vista`, catálogo `vistasMenu`): cada plantilla de catálogo dice qué vistas tiene (`vistas: ["lista", "tarjetas"]`) y su CSS las pinta con `html[data-eu-vista="…"]`. Lista y tarjetas: Bodegón, Panadería, Farmacia, Boutique, Burgers, Tecnología, Detodito y Motos. Fotos grandes y tarjetas: Delicias, Licorería, Restaurante, Sushi y Agropecuaria (que ya viene en lista). Fotos grandes: Repuestos. Tarjetas y lista: Pizzería. Las de servicios y citas (Barbería, Consultorio, Maquillaje, Salón, Uñas, Lavadoras) y la Arepera no la tienen. En «Tarjetas» las fotos de los dueños se cambian por la versión grande (la chica de 400 px se vería borrosa a todo el ancho).
- **Secciones de la página** (Apariencia → «Secciones de la página», contenido `bloques: { orden, ocultas }`): cada plantilla declara en `datos.js` su lista `bloques: [{ id, nombre, sel?, fija? }]` con las secciones de primer nivel que se pueden mover (por defecto `sel` es `#id`). El dueño las sube o baja con flechas y apaga las que no usa; las `fija` (el catálogo o la reserva) se mueven pero no se ocultan. `ordenarBloques()` en `core/sitio.js` corre después del código de la plantilla: oculta con `.eu-bloque-oculto` (también los enlaces `a[href="#id"]` del menú) y reordena por padre intercambiando solo los puestos de las secciones movibles, así el buscador y los resultados quedan donde estaban. Cada sección queda marcada con `data-eu-bloque`. Sin lista (arepera, burgers, pizzería, sushi) no sale la hoja. Prueba: `pruebas/secciones.test.js`.
- **Nombres largos** (`EU.ajustarNombres` en `core/sitio.js`, sin opción en el panel): donde sale el nombre del negocio (portada y barra de arriba) la letra se achica sola si no cabe. En una línea, lo justo para que se lea entero (hasta 72 %); si ni así cabe, pasa a dos líneas con «…» al final. En la portada, hasta 3 líneas y sin palabras que se salgan (hasta 55 % y nunca menos de 16 px); si la plantilla limita el ancho en `ch`, se suelta. Corre al abrir, cuando llegan las letras, al girar el teléfono y al cambiar el tema en el panel. Un nombre corto queda igual. Para que un lugar no se toque: `data-eu-nombre-fijo`. Prueba: `pruebas/nombres-largos.test.js`.
- **Textura del fondo** (`tema.textura`, catálogo `texturas`): liso (como viene), papel, madera o tela. Son dibujos SVG muy suaves dentro del catálogo (sin archivos aparte). `EU.aplicarTema` pone una capa fija `#eu-textura` detrás de todo (z-index -1, sin tapar toques): en fondo claro oscurece (multiply) y en oscuro aclara (screen, invertida), cada textura con su fuerza para claro y oscuro. Si la plantilla pinta el mismo fondo en `html` y en `body`, el del `body` se deja transparente para que se vea la capa. Las fotos, tarjetas y franjas de color la tapan; se ve en el fondo de la página. Sirve en todas las plantillas.
- **Fotos de portada** (`vitrina.fotos`, hasta 6, y `vitrina.velocidad`): un recuadro debajo de la portada con fotos que pasan solas (cada 3,5, 5 o 7 s), con puntos, botón de pausa, flechas del teclado y deslizar con el dedo. Se queda quieto con el ratón encima, cuando no se ve y con «reducir movimiento». La tercera foto en adelante se pide justo antes de salir. Cada plantilla puede decir dónde va (`vitrina: { antes: "#menu" }` o `{ despues: "…" }`) o apagarla (`vitrina: false`): la Arepera (ocupa toda la pantalla) y Barbería, Consultorio, Maquillaje, Salón y Uñas, que ya tienen su propio banner de fotos. Prueba: `pruebas/apariencia.test.js`.
- **Video de portada: pendiente.** Necesita una carpeta nueva en Supabase Storage (`eu-video`, pública, 12 MB, mp4/webm/mov, con las mismas reglas de dueño que `eu-media`). El permiso para crearla no se dio todavía; cuando se cree, falta el campo para subir el video (achicándolo en el teléfono a unos 20 s y 720p) y mostrarlo en el mismo recuadro.

## Ideas para después: más opciones de apariencia

La dueña las aprobó como lista. Estado:

1. Temas de temporada: **ya está** (Animaciones → «Decoración de temporada»).
2. Más tipos de letra para los títulos: **listo** (ver arriba).
3. Forma de los botones: **listo**.
4. Cómo se ve el menú: **listo**.
5. Ordenar u ocultar secciones de la página: **listo** (ver arriba).
6. Portada con varias fotos que pasan solas: **listo**. Con un video: pendiente (ver arriba).
7. Textura de fondo: **listo** (papel, madera, tela o liso; ver arriba).
8. Modo oscuro automático según el teléfono de quien visita: **ya está** (Colores → «Claro u oscuro» → «Como el teléfono»).

## Cargar varios productos y cambiar precios (panel)

En las listas de productos del panel hay dos botones: **Cargar varios** y **Cambiar precios**.

- `core/leer-listas.js` lee .xlsx, .docx, .csv, .txt y texto pegado en el propio navegador, sin librerías y sin gastar IA. Reconoce títulos de columna, secciones (categorías), bolívares y totales. Los .xls y .doc viejos, los PDF y los archivos dañados dan un mensaje que explica qué hacer.
- `core/cargar.js` son las dos ventanas. `core/campos.js` las pone en cada lista con precio que no sea chiquita (sin máximo, o con máximo mayor de 20). Solo se cargan en el panel del dueño, no en el admin.
- Cargar: el dueño revisa antes de aceptar. Lo nuevo se agrega (sin precio no se puede), lo que ya existe con el mismo nombre cambia de precio o descripción, y las categorías que faltan se crean. Un precio en bolívares no se copia: hay que escribirlo. Lee hasta 1.000 productos por vez.
- «Baja tu lista en Excel» da un archivo que se puede corregir y volver a subir.
- La foto usa la lectura de menú con IA que ya existía y gasta cupo del plan.
- Cambiar precios: sube o baja un porcentaje a toda la lista o a una categoría, con redondeo. También cambia el precio de antes, el de al mayor y el de cada presentación.
- Las dos se pueden deshacer y no salen en la página hasta tocar Guardar.
- Pruebas: `pruebas/cargar.test.js`, con archivos de muestra en `pruebas/archivos/`.
