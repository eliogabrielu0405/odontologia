# Sonrisas · EU Digital Solutions

Sistema en la nube para consultorios odontológicos que se cobra como **suscripción mensual o anual**.
Cada odontólogo crea su cuenta, invita a su recepción y paga la mensualidad o el plan anual (12 meses) en la web con el método que prefiera (**Pago Móvil, transferencia, Zelle, PayPal, Binance Pay, Zinli** u otro que configure el administrador) subiendo la foto del comprobante, o con **Google Play** en la app de Play Store, que se activa sola.
EU Digital Solutions administra todas las cuentas desde su propio panel.

Hecho para Venezuela: cédula, RIF, teléfonos 04xx, montos en dólares o bolívares y métodos de pago locales.

## Quién usa qué

| Persona | Qué puede hacer |
|---------|-----------------|
| **Administrador (EU Digital Solutions)** | Ver todas las clínicas con el correo y teléfono del doctor; revisar comprobantes y aprobar o rechazar pagos; suspender, bloquear, reactivar, extender o eliminar clínicas; ver cuándo se conecta y hace cambios cada usuario; enviar recordatorios de pago por WhatsApp; restablecer contraseñas; configurar precio, días de prueba y de gracia, los métodos de pago con sus datos, los ID de las suscripciones de Google Play y WhatsApp de soporte; leer y responder las **sugerencias** de las clínicas. |
| **Odontólogo titular** | Se registra con su correo y contraseña (con días de prueba gratis). Usa todo el sistema, invita a su equipo con un código, ve **Mi suscripción** y sube el comprobante. Envía **sugerencias** para mejorar la app y ve las respuestas. |
| **Recepción** | Se une con el código que le da el titular. Agenda, pacientes, presupuestos y cobros; también ve **Mi suscripción** y puede subir el comprobante. No edita la historia clínica ni el odontograma. |
| **Otros odontólogos** | Se unen con código. Agenda, pacientes, historia clínica, odontograma, presupuestos y reportes. |

## Suscripción

- **Período de prueba**: días gratis al registrarse (se configura).
- **Por vencer**: aviso unos días antes del vencimiento, con botón “Pagar ahora”.
- **Vencida**: aviso en rojo durante los días de gracia.
- **Sin acceso / suspendida**: solo se ve “Mi suscripción” para reportar el pago. Los datos quedan guardados.
- **Bloqueada**: nadie de esa clínica entra; se muestra el WhatsApp de soporte.
- Al **aprobar un pago**, la suscripción se extiende los meses pagados y la clínica se reactiva sola.
- **Métodos de pago (web):** el administrador arma la lista en *Ajustes de cobro*; la clínica elige el método, ve sus datos con botón de copiar (y el enlace de pago si es PayPal.me) y al reportar indica con cuál pagó.
- **Google Play (app de la tienda):** la clínica elige el plan mensual o anual con el precio de Google y paga con su cuenta de Google. El servidor verifica la compra con Google y extiende la suscripción al momento; las renovaciones se registran al abrir la app. Ahí no se muestran los otros métodos de pago. Configuración en `docs/PUBLICAR.md`.

## Programa de referidos

- **Quién recomienda:** influencers (los crea el administrador en *Referidos*) y cada consultorio (su titular ve su código en *Recomienda y gana*).
- **Cómo:** el enlace `…/descargar/?ref=CODIGO` deja el código guardado en el equipo; en el registro aparece en "Código de referido" (también se puede escribir) y muestra de quién es.
- **Cuánto:** cuando se aprueba un pago de un consultorio referido (o paga por Google Play), quien lo recomendó gana el monto por mes (USD 1 por defecto, se cambia en *Referidos*) por cada mes pagado: el plan anual son 12 meses. Si el consultorio deja de pagar, deja de generar.
- **Pagos:** el administrador ve el saldo de cada referidor y lo marca como pagado (con aviso por WhatsApp). Cada referidor ve sus números en un enlace privado (`/referidos/?t=…`), sin nombres de clínicas.

## Sugerencias

Cualquier persona de una clínica (también si la suscripción está pausada) puede enviar ideas, mejoras o problemas desde **Sugerencias**: tipo, parte de la app, una frase y detalles.
El administrador las ve en su panel con la clínica y el autor, cambia el estado (*nueva, en revisión, planeada, hecha, descartada*), responde y puede escribirle por WhatsApp.
La clínica ve el estado y la respuesta, con un aviso en el menú. Hay un tope de 10 sugerencias por persona al día.

## Se instala como aplicación

Sonrisas es una **aplicación web instalable (PWA)**: la misma página se instala en el celular o la computadora con su ícono, abre a pantalla completa y carga aunque falle la conexión. Las actualizaciones llegan solas a todos los clientes, sin pasar por tiendas.

- **Android (Chrome):** botón **Instalar la app** en la pantalla de entrada o en el menú lateral.
- **iPhone (Safari):** el mismo botón explica los pasos: Compartir → *Agregar a pantalla de inicio*.
- **Computadora (Chrome o Edge):** botón **Instalar la app** o el ícono de instalar en la barra de direcciones.

**Página de descarga:** https://sonrisas.tiendo.store/descargar/ explica cómo instalarla en Android, iPhone y computadora (con el botón de instalar cuando el navegador lo permite), muestra un odontograma de prueba, las funciones, los precios en vivo y un código QR para abrirla en el celular. Es el enlace para compartir por WhatsApp (trae imagen de vista previa). Archivos en `web/descargar/`.

Archivos: `web/manifest.webmanifest`, `web/sw.js`, `web/js/pwa.js` y `web/icons/`. Los íconos salen del logo en vector que está en `docs/marca/` (completo y solo el diente).

## Módulos de la clínica

Inicio con “Primeros pasos”, agenda por día o semana con recordatorios por WhatsApp, **controles** (los pacientes a los que les toca volver, calculado cada 6 meses —o el intervalo que elija la clínica o cada paciente— desde su última cita atendida o evolución; aparecen 30 días antes con un botón para avisarles por WhatsApp, quedan marcados como avisados y salen solos al agendarles cita), pacientes (cada uno con su **N.º de historia clínica**, que se asigna solo, se puede editar y sirve para buscar: “12”, “0012” o “HC 12”), ficha del paciente (con **representante** para menores de 18 años y cédula opcional para menores de 9, **motivo de consulta**, **anamnesis** con antecedentes personales, familiares y hábitos, información, **foto de perfil**, **odontograma** interactivo con dentición permanente y **temporal** (cuadrantes 5 a 8), piezas **sanas** en verde, **restauración defectuosa** (cara azul con borde rojo), **sellante de fosas y fisuras** (S azul) y botón para borrar (cada hallazgo trae su tratamiento y precio del catálogo, se suman y pasan a un presupuesto con un botón; cada hallazgo se marca como **hecho** y se pinta de azul, con el **avance del tratamiento** y lo que falta por hacer, y queda anotado en la historia clínica), historia clínica con **récipe médico** (plantillas, aviso de alergias, COV y MPPS, impresión y envío por WhatsApp), **fotos clínicas** de caries, fracturas o del antes y después con pieza dental y nota, **consentimiento informado** con texto editable y **firma digitalizada** del paciente o su representante, cuenta corriente, citas y cobros), presupuestos y recibos con impresión, **tratamientos automáticos** (el catálogo con los más comunes se carga solo la primera vez, sin precio, y los precios se ponen todos en una pantalla o escribiéndolos en el odontograma), reportes, equipo, actividad, configuración y respaldo.

### Tasa del dólar (BCV)

- Arriba se ve siempre la tasa del día. Tocándola se abre la tasa oficial con su fecha valor y cuánto cambió, una calculadora de $ a Bs. y el interruptor **Tasa automática del BCV** (también en Configuración). Apagado, el titular escribe su propia tasa.
- El servidor busca la tasa oficial cada 30 minutos y guarda la historia desde 2023. Si la fuente falla se sigue usando la última tasa, y si pasa más de un día sin actualizarse la app lo avisa.
- La tasa que rige un día es la de fecha valor de ese día: la que el BCV publica por adelantado (la del próximo día hábil) se muestra como “próxima” y se usa desde su fecha.
- Los cobros se registran en Bs. o en $ (pago móvil, transferencia, punto y efectivo en Bs. proponen bolívares; Zelle, efectivo en $, tarjeta de crédito y Binance, dólares; la moneda se puede cambiar a mano). Cada cobro guarda la tasa del **día del pago**, también si se registra con fecha pasada, y lo que se pagó en la otra moneda. “Cobrar todo el saldo” deja la deuda exactamente en cero.
- Recibos, presupuestos y saldos muestran la equivalencia en la otra moneda.

La interfaz se adapta al celular y al modo claro u oscuro del dispositivo.

## Cómo está hecho

| Parte | Tecnología | Dónde |
|-------|-----------|-------|
| Página web | HTML, CSS y JavaScript sin compilación | `web/` |
| Base de datos, cuentas y fotos | Supabase (Postgres con seguridad por filas, Auth, Storage, Realtime) | `supabase/migrations/` |
| Acciones de servidor | Supabase Edge Function `sonrisas-api` | `supabase/functions/` |
| Publicación | Cloudflare Workers (solo archivos): publica la carpeta `web` sola desde GitHub | `wrangler.jsonc`, `web/_headers` |

```
web/index.html          Página
web/css/styles.css      Estilos (modo claro y oscuro, celular)
web/js/config.js        URL y clave pública de Supabase
web/js/utils.js         Formato (Venezuela), modales, avisos, WhatsApp, fotos
web/js/logo.js          Logo de Sonrisas en vector (en modo oscuro las letras van en blanco)
web/js/data.js          Datos de la clínica: carga, guardado en segundo plano y tiempo real
web/js/play.js          Pagos con Google Play en la app de Play Store
web/js/referrals.js     Programa de referidos (consultorio y administrador)
web/js/rates.js         Tasa del dólar (BCV automática o manual) y conversión de montos
web/referidos/          Página privada de cada referidor
web/js/account.js       Sesión, registro, invitaciones, perfil, equipo, Mi suscripción y métodos de pago
web/js/photos.js        Fotos de pacientes: subir, mostrar con enlaces temporales y borrar
web/js/presence.js      Conexiones: avisa que la persona tiene la app abierta (para el panel)
web/js/suggestions.js   Sugerencias de las clínicas y respuestas del administrador
web/js/views.js         Pantallas de la clínica
web/js/odontogram.js    Odontograma
web/js/admin.js         Panel de EU Digital Solutions
web/js/app.js           Arranque, acceso, menú, permisos y avisos
web/vendor/             supabase-js 2.118.0
```

### Sincronización y capacidad

- Al entrar, la app descarga los datos de su clínica una vez; después solo pide lo que cambió (la hora de cada cambio la pone el servidor) y recibe los cambios y borrados al instante por tiempo real. Cada 30 minutos vuelve a traer todo por seguridad.
- Los cambios que no llegaron al servidor (sin conexión) quedan guardados en el equipo y se envían al volver a abrir la app.
- Si dos personas editan el mismo registro a la vez, se combinan los campos que cambió cada una en vez de perderse uno.
- Recibos, presupuestos y N.º de historia los numera el servidor (`next_number`): no se repiten aunque dos equipos registren a la vez.

### Seguridad

- Cada clínica solo puede leer y escribir **sus** datos; lo garantiza la base de datos con reglas por filas, no la página.
- La **actividad** no se puede editar ni borrar desde la app (el servidor guarda las últimas 500 por clínica), y si alguien cambia el monto o el método de un cobro ya registrado queda anotado automáticamente.
- El **registro** limita los intentos por conexión, no acepta correos temporales y detecta alias del mismo correo (en Gmail, `ana.perez+1@` es `anaperez@`).
- Una clínica suspendida, vencida o bloqueada no puede leer ni escribir datos clínicos.
- Recepción no puede modificar historia clínica, odontogramas ni el catálogo; solo el titular puede borrar registros.
- Nadie de una clínica puede cambiar su propia fecha de pago ni aprobar sus pagos.
- Los comprobantes están en un almacenamiento privado: cada clínica ve los suyos y el administrador ve todos.
- Las fotos de pacientes también son privadas y solo las ve el equipo de su clínica. La recepción puede cambiar la foto de perfil, pero solo los odontólogos suben fotos clínicas y solo el titular las borra.
- Las contraseñas las maneja Supabase Auth. Quien olvida la suya pide un enlace por correo (lo envía Brevo): vence en 1 hora, sirve una sola vez y hay un límite de envíos por conexión y por correo. La app responde lo mismo exista o no la cuenta.

## Publicarlo

En línea: **https://sonrisas.tiendo.store** (Vercel, proyecto `sonrisas`, se publica sola desde GitHub). La dirección anterior, https://sonrisas.eliogabrielu04.workers.dev (Cloudflare), sigue activa y lleva a la nueva.

Ver **[docs/PUBLICAR.md](docs/PUBLICAR.md)**.
