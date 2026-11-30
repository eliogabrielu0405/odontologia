# CopoExpress · Alquiler de lavadoras

Página para clientes con reservas por WhatsApp y panel de administración para el negocio
**Alquiler de lavadoras CopoExpress** (lavadoras automáticas de doble tina, San Fernando y Biruaca).

## Qué hace

### Página de clientes (`/`)
- Precios: $1 la hora, mínimo 3 horas, nocturno en San Fernando $1.5 la hora, nocturno en Biruaca a convenir. Con la tasa del día también se muestran en bolívares.
- El cliente elige **zona, marca de lavadora** (con cuántas hay libres de cada una) **y hora**.
- Calculadora: día y hora de entrega, horas. Calcula el total (separa horas de día y de noche) y avisa cuando aplica el mínimo o el precio a convenir.
- **Reservar por WhatsApp**: abre el WhatsApp del dueño con el pedido escrito (nombre, teléfono, zona y dirección, marca, desde y hasta, total y forma de pago) y además lo deja en el panel como *solicitud*. Al aceptarla, el panel propone una lavadora libre de esa marca.
- Lavadoras libres en este momento, aviso del día, pausa de reservas, condiciones, formas de pago con botón de copiar y otros productos a la venta (combos) con botón para pedir.

### Panel (`/admin/`)
| Sección | Para qué |
|---------|----------|
| Inicio | Lavadoras afuera y libres, por cobrar, ganancia del mes, por pagar. Reservas nuevas de la página, alquileres vencidos y en curso. |
| Alquileres | Quién tiene cuál lavadora (número y marca), desde y hasta cuándo. Al **recibir la lavadora** se anota cómo llegó (“sin la manguera de desagüe”), un cargo extra y lo que pagó. Si se pasó de hora ofrece cobrar las horas extra. Resumen por WhatsApp para el cliente. |
| Por cobrar | Lo que debe cada cliente (alquileres, cargos y ventas a crédito), abonos parciales y recordatorio por WhatsApp. |
| Caja | Ingresos y egresos de hoy, del mes o de todo, por categoría. Los cobros entran solos y los pagos a proveedores salen solos; los demás gastos se anotan a mano. Descarga en CSV para Excel. |
| Más → Lavadoras | Número, marca, estado (operativa o en reparación). |
| Más → Clientes | Ficha con historial de alquileres, ventas, pagos y saldo. |
| Más → Ventas | Combos de alimentos, pescado o lo que sea, de contado o a crédito. |
| Más → Por pagar | Lo que el negocio debe, con abonos y fecha de vencimiento. |
| Más → Página web | WhatsApp del negocio, tasa Bs, aviso del día, pausar reservas, condiciones, formas de pago y productos. |
| Más → Tarifas | Precio por hora, nocturno, horario nocturno y mínimo de horas. |
| Más → Equipo | Códigos de invitación para empleados u otro dueño, quitar personas, avisos de reservas nuevas, cerrar sesión. |

Varios teléfonos ven lo mismo al mismo tiempo (tiempo real). El empleado registra alquileres, cobros y ventas; solo el dueño borra registros y cambia la página, las tarifas y el equipo.

## Cómo está hecho

| Parte | Tecnología | Dónde |
|-------|-----------|-------|
| Página y panel | HTML, CSS y JavaScript sin compilación | `web/` |
| Base de datos y cuentas | Supabase, en un proyecto propio (tablas con prefijo `cx_`) | `supabase/migrations/` |
| Crear cuentas con código | Edge Function `copoexpress-api` (`verify_jwt = false`) | `supabase/functions/` |
| Publicación | Vercel (sitio estático, carpeta `web`) o Cloudflare Workers | `web/vercel.json`, `wrangler.jsonc`, `web/_headers` |

```
web/index.html          Página de clientes
web/js/publico.js       Calculadora y reserva por WhatsApp
web/admin/index.html    Panel
web/js/admin.js         Todo el panel
web/js/comun.js         Precio, formato, WhatsApp, logo
web/js/config.js        URL y clave pública de Supabase
web/css/base.css        Estilos (claro y oscuro)
```

supabase-js 2.118.0 se carga desde jsDelivr con verificación de integridad (SRI).

### Seguridad
- Cada tabla tiene reglas por filas: solo los miembros del equipo leen y escriben; solo el dueño borra.
- El público solo puede leer los ajustes de la página, ver cuántas lavadoras hay libres y dejar solicitudes (`cx_solicitar`, con límite de 3 por teléfono cada hora).
- Las cuentas solo se crean con un código válido: el código de un solo uso del dueño o una invitación del panel (vale 7 días, una vez).
- Una misma lavadora no puede estar en dos alquileres activos (lo impide la base de datos).

## Poner en marcha

La app está conectada al proyecto de Supabase `rsgdnxlthplpefycgrue` (tablas con prefijo `cx_`, junto a otra app que usa el mismo proyecto).

1. **Base de datos**: crear un proyecto de Supabase para CopoExpress, aplicar la migración `supabase/migrations/20261129000000_copoexpress.sql`, desplegar la función `copoexpress-api` con `verify_jwt = false` y poner la URL y la clave pública en `web/js/config.js`.
2. **Mientras no haya base de datos**, en `web/js/config.js` se pueden poner `whatsapp` (a donde llegan los pedidos) y `marcas` (las que se ofrecen) para que la página ya reciba pedidos.
3. **Código del dueño**: generar un código largo y guardar solo su hash:
   ```sql
   update public.cx_secretos set codigo_dueno_hash = encode(extensions.digest('<CODIGO>', 'sha256'), 'hex') where id = 1;
   ```
   Con ese código, en `/admin/` se toca **Primera vez: crear la contraseña con el código** y se elige la contraseña del panel. Desde entonces se entra solo con esa contraseña (por dentro es la cuenta fija `panel@copoexpress.app`). Se cambia en **Más → Acceso**.
4. **Publicar**: en Vercel, proyecto `copoexpress` con carpeta raíz `copoexpress/web`, sin comando de build (sitio estático). También se puede en Cloudflare con `wrangler.jsonc`.
5. En el panel: agregar las lavadoras, poner el WhatsApp del negocio y las formas de pago en **Más → Página web**.
