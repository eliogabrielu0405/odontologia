/* Tarjeta de sellos en la base de verdad: corre sql/2026-12-22b_vendedores.sql y sql/2026-12-22c_sellos.sql tal como
   están dentro de un Postgres que vive en la memoria de la prueba (PGlite). Las tablas de antes son versiones simples. */
"use strict";
const { afirmar, igual } = require("./lib/comun");
const { nuevaBase, leerSql } = require("./lib/postgres");

const BASE = `
create role anon; create role authenticated; create role service_role;
create schema eu_priv; create schema auth; create schema extensions;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('prueba.yo', true), '')::uuid $$;
create function extensions.gen_random_bytes(n int) returns bytea language sql volatile as $$
  select substring(decode(md5(random()::text || clock_timestamp()::text) || md5(random()::text), 'hex') from 1 for n) $$;
create table public.eu_sitios (id uuid primary key default gen_random_uuid(), slug text not null unique, nombre text not null, plantilla text not null,
  contenido jsonb not null default '{}', dueno uuid, principal uuid, estado text not null default 'activo', creado timestamptz not null default now());
create table public.eu_cuentas (sitio_id uuid primary key references public.eu_sitios(id) on delete cascade, plan text not null default 'prueba');
create table public.eu_pedidos (id bigint generated always as identity primary key, sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  creado timestamptz not null default now(), total numeric not null default 0, tipo text, pago text, items jsonb not null default '[]', estado text not null default 'nuevo', tasa numeric);
create table public.eu_citas (id uuid primary key default gen_random_uuid(), sitio_id uuid not null references public.eu_sitios(id) on delete cascade, inicio timestamptz not null,
  servicio text not null default '', cliente text not null default '', telefono text not null default '', datos jsonb not null default '{}', estado text not null default 'pendiente',
  origen text not null default 'pagina', creado timestamptz not null default now());
create table public.eu_stock (sitio_id uuid, clave text, cantidad int, diario int, dia date, actualizado timestamptz);
create table eu_priv.stock_huellas (huella text, sitio_id uuid, creado timestamptz not null default now());
create function eu_priv.zona_sitio(p uuid) returns text language sql as $$ select 'America/Caracas' $$;
create function public.eu_registrar_pedido(p_sitio uuid, p_items jsonb, p_total numeric, p_tipo text default null, p_pago text default null, p_stock jsonb default null, p_tasa numeric default null)
  returns void language sql as $$ select $$;
`;
const DUENO = "11111111-1111-1111-1111-111111111111", OTRO = "22222222-2222-2222-2222-222222222222";
const CARLA = "584145551122", LUIS = "584241112233";
const llave = (c) => c.repeat(32);

let db, n = 0;
async function base() {
  if (db) return db;
  db = await nuevaBase();
  await db.exec(BASE);
  await db.exec(leerSql("2026-12-22b_vendedores.sql"));
  await db.exec(leerSql("2026-12-22c_sellos.sql"));
  await db.exec(leerSql("2026-12-22c_sellos.sql")); // se puede correr dos veces
  return db;
}
const una = async (sql, args) => { const r = await (await base()).query(sql, args); return r.rows[0]; };
const soy = async (quien) => una("select set_config('prueba.yo', $1, false)", [quien || ""]);
// Una llamada como la hace la página: por nombre de parámetro
async function rpc(f, args) {
  const k = Object.keys(args), r = await una("select public." + f + "(" + k.map((x, i) => x + " => $" + (i + 1)).join(", ") + ") as r", k.map((x) => (args[x] && typeof args[x] === "object" ? JSON.stringify(args[x]) : args[x])));
  return r.r;
}
async function falla(promesa, texto) {
  try { await promesa; } catch (e) { afirmar(String(e.message).includes(texto), "se esperaba «" + texto + "» y salió: " + e.message); return; }
  throw new Error("debió fallar con «" + texto + "»");
}
// Un negocio nuevo con su tarjeta encendida
async function negocio(reglas, op) {
  await base(); await soy(DUENO);
  const s = (await una("insert into public.eu_sitios (slug, nombre, plantilla, dueno) values ($1, 'Burger House', $2, $3) returning id", ["n" + ++n, (op && op.plantilla) || "burgers", DUENO])).id;
  await una("insert into public.eu_cuentas (sitio_id, plan) values ($1, $2)", [s, (op && op.plan) || "premium"]);
  if (reglas !== null) await rpc("eu_sellos_guardar", Object.assign({ p_sitio: s, p_activo: true, p_meta: 3, p_premio: "Una hamburguesa gratis", p_emoji: "🍔" }, reglas));
  return s;
}
async function pedir(s, tel, k, total, mas) {
  await rpc("eu_registrar_pedido", Object.assign({ p_sitio: s, p_items: [{ nombre: "Clásica", cantidad: 1, precio: total || 10 }], p_total: total || 10 }, tel ? { p_sellos: { tel, llave: k, nombre: "Carla  Pérez" } } : {}, mas));
  return (await una("select max(id)::int as id from public.eu_pedidos where sitio_id = $1", [s])).id;
}
const panel = (s, b) => rpc("eu_sellos_panel", b ? { p_sitio: s, p_buscar: b } : { p_sitio: s });
const ver = async (s, k, codigo) => (await rpc("eu_sellos_pagina", Object.assign({ p_sitio: s, p_llave: k }, codigo ? { p_codigo: codigo } : {}))).tarjeta;
const marcar = (id, e) => rpc("eu_pedido_estado", { p_id: id, p_estado: e });

module.exports = [
  {
    nombre: "Sellos en la base: el pedido queda por confirmar, el dueño lo confirma, la tarjeta se llena y el premio se entrega",
    async fn() {
      const s = await negocio(), k = llave("a");
      igual(await ver(s, k), null, "sin pedir no hay tarjeta");
      await pedir(s, CARLA, k);
      let t = await ver(s, k);
      igual([t.puesta, t.sellos, t.pendientes, t.total], [false, 0, 1, 0], "un pedido no suma solo: queda por confirmar");
      let p = await panel(s);
      igual([p.pendientes.length, p.pendientes[0].telefono, p.pendientes[0].nombre, p.tarjetas.length], [1, CARLA, "Carla Pérez", 0], "lo que ve el dueño");
      const id = p.pendientes[0].id;
      const r = await rpc("eu_sello_confirmar", { p_id: id, p_dar: true });
      igual([r.sellos, r.meta, r.gano, r.telefono], [1, 3, null, CARLA], "el sello puesto");
      igual((await rpc("eu_sello_confirmar", { p_id: id, p_dar: true })).sellos, 1, "tocar dos veces no da dos sellos");
      t = await ver(s, k); igual([t.puesta, t.sellos, t.pendientes, t.total], [true, 1, 0, 1], "Carla ve su sello");
      for (let i = 0; i < 2; i++) { await pedir(s, CARLA, k); p = await panel(s); await rpc("eu_sello_confirmar", { p_id: p.pendientes[0].id, p_dar: true }); }
      t = await ver(s, k);
      igual([t.sellos, t.premios, t.ganados, t.total], [0, ["Una hamburguesa gratis"], 1, 3], "tarjeta llena: un premio y empieza otra");
      p = await panel(s);
      igual([p.premios.length, p.tarjetas[0].premios, p.cifras.sellos_mes], [1, 1, 3], "el premio por entregar");
      // Si el dueño cambia el premio, lo ganado queda igual
      await rpc("eu_sellos_guardar", { p_sitio: s, p_activo: true, p_meta: 3, p_premio: "Un refresco", p_emoji: "🍔" });
      igual((await ver(s, k)).premios, ["Una hamburguesa gratis"], "lo ganado no cambia");
      await rpc("eu_sellos_premio", { p_id: p.premios[0].id, p_entregado: true });
      igual([(await ver(s, k)).premios, (await panel(s)).premios.length, (await panel(s)).cifras.entregados], [[], 0, 1], "entregado");
      await rpc("eu_sellos_premio", { p_id: p.premios[0].id, p_entregado: false });
      igual((await ver(s, k)).premios.length, 1, "y se puede deshacer");
    },
  },
  {
    nombre: "Sellos en la base: «Entregado» en Ventas pone el sello, «No se concretó» lo quita y «Deshacer» lo devuelve",
    async fn() {
      const s = await negocio(), k = llave("b"), a = await pedir(s, CARLA, k);
      await marcar(a, "listo"); igual((await ver(s, k)).sellos, 1, "entregado");
      await marcar(a, "listo"); igual((await ver(s, k)).sellos, 1, "entregado dos veces");
      await marcar(a, "nuevo"); igual([(await panel(s)).pendientes.length, (await panel(s)).tarjetas.length], [1, 0], "deshacer lo deja por confirmar");
      await marcar(a, "cancelado"); igual([(await panel(s)).pendientes.length, await ver(s, k)], [0, null], "cancelado no cuenta");
      await marcar(a, "listo"); igual((await ver(s, k)).sellos, 1, "y si al final sí, vuelve");
      const b = await pedir(s, CARLA, k), c = await pedir(s, CARLA, k); await marcar(b, "listo"); await marcar(c, "listo");
      igual((await ver(s, k)).premios.length, 1, "ganó");
      await marcar(c, "cancelado"); let t = await ver(s, k);
      igual([t.sellos, t.premios.length], [2, 0], "sin ese pedido no hay premio: vuelve a 2 de 3");
      await marcar(c, "listo"); await rpc("eu_sellos_premio", { p_id: (await panel(s)).premios[0].id, p_entregado: true });
      const sello = (await una("select id::int from public.eu_sellos where pedido_id = $1", [c])).id;
      await falla(rpc("eu_sello_confirmar", { p_id: sello, p_dar: false }), "ya entregaste");
      await marcar(c, "cancelado"); // en Ventas sí se puede cancelar: el sello se queda y no estorba
      igual((await una("select estado from public.eu_pedidos where id = $1", [c])).estado, "cancelado", "el pedido se cancela igual");
      // Pedidos sin tarjeta: todo como siempre
      const d = await pedir(s); await marcar(d, "listo");
      igual((await una("select estado from public.eu_pedidos where id = $1", [d])).estado, "listo", "sin tarjeta");
    },
  },
  {
    nombre: "Sellos en la base: nadie ve la tarjeta de otro con su número; el enlace del dueño sí la abre; y cada quien borra la suya",
    async fn() {
      const s = await negocio(), a = llave("c"), b = llave("d");
      await marcar(await pedir(s, CARLA, a), "listo");
      await pedir(s, CARLA, b); // otro teléfono escribe el número de Carla
      let t = await ver(s, b); igual([t.puesta, t.sellos, t.total], [false, 0, 0], "no ve los sellos de Carla");
      const codigo = (await panel(s)).tarjetas[0].codigo;
      igual((await ver(s, llave("e"), codigo)).sellos, 1, "el enlace que le manda el dueño");
      igual((await ver(s, llave("e"))).sellos, 1, "y queda guardado en ese teléfono");
      igual(await ver(s, llave("f"), "0".repeat(20)), null, "un código inventado no abre nada");
      igual(await ver(await negocio(), llave("f"), codigo), null, "ni en otro negocio");
      igual(await ver(s, "corta"), null, "una llave mala no rompe nada");
      await soy(""); await rpc("eu_sellos_borrar", { p_sitio: s, p_llave: llave("e") }); await soy(DUENO);
      igual([await ver(s, a), (await panel(s)).tarjetas.length], [null, 0], "borró su tarjeta");
      await rpc("eu_sellos_borrar", { p_sitio: s, p_llave: b });
      igual((await una("select count(*)::int as n from public.eu_sellos where sitio_id = $1", [s])).n, 0, "no queda nada suyo");
    },
  },
  {
    nombre: "Sellos en la base: compra mínima, primer pedido doble, sumar a mano, cambiar la meta y buscar",
    async fn() {
      const s = await negocio({ p_meta: 5, p_minimo: 8, p_doble: true }), k = llave("1");
      await pedir(s, CARLA, k, 7.99); igual((await panel(s)).pendientes.length, 0, "por debajo del mínimo no hay sello");
      await marcar(await pedir(s, CARLA, k, 8), "listo"); igual((await ver(s, k)).sellos, 2, "el primero vale doble");
      await marcar(await pedir(s, CARLA, k, 20), "listo"); igual((await ver(s, k)).sellos, 3, "el segundo, uno");
      const r = await rpc("eu_sello_mano", { p_sitio: s, p_telefono: LUIS, p_nombre: "Luis", p_cantidad: 7 });
      igual([r.sellos, r.premios, r.gano], [2, 1, "Una hamburguesa gratis"], "7 a mano con meta 5: un premio y 2 de la otra");
      await rpc("eu_sello_confirmar", { p_id: r.sello, p_dar: false });
      igual((await panel(s)).tarjetas.map((x) => x.telefono), [CARLA], "deshacer lo puesto a mano no deja una tarjeta vacía");
      await falla(rpc("eu_sello_mano", { p_sitio: s, p_telefono: "123" }), "WhatsApp completo");
      await falla(rpc("eu_sello_mano", { p_sitio: s, p_telefono: LUIS, p_cantidad: 50 }), "de 1 a 10");
      // Subir la meta no se la aleja a quien ya empezó; bajarla sí le sirve
      const reglas = { p_sitio: s, p_activo: true, p_premio: "Una hamburguesa gratis" };
      await rpc("eu_sellos_guardar", Object.assign({ p_meta: 12 }, reglas)); igual((await ver(s, k)).meta, 5, "conserva su meta");
      await rpc("eu_sellos_guardar", Object.assign({ p_meta: 3 }, reglas));
      const t = await ver(s, k); igual([t.sellos, t.meta, t.premios.length], [0, 3, 1], "con meta 3 ya la llenó");
      await rpc("eu_sello_mano", { p_sitio: s, p_telefono: LUIS, p_nombre: "Luis" });
      igual([(await panel(s, "0424-111")).tarjetas.length, (await panel(s, "carla")).tarjetas.length, (await panel(s, "nadie")).tarjetas.length], [1, 1, 0], "buscar por número o nombre");
      await rpc("eu_sellos_tarjeta_borrar", { p_id: (await panel(s, "Luis")).tarjetas[0].id });
      igual((await panel(s)).tarjetas.length, 1, "el dueño borra una tarjeta");
    },
  },
  {
    nombre: "Sellos en la base: apagado, plan Básico, plantillas de salud, otro dueño y datos raros no dan sellos ni rompen el pedido",
    async fn() {
      const s = await negocio(null); await pedir(s, CARLA, llave("2"));
      igual([(await rpc("eu_sellos_pagina", { p_sitio: s })), (await panel(s)).reglas, (await panel(s)).pendientes.length], [{ activo: false }, null, 0], "apagado de entrada");
      await falla(rpc("eu_sellos_guardar", { p_sitio: s, p_activo: true, p_meta: 10, p_premio: "" }), "qué se gana");
      await falla(rpc("eu_sellos_guardar", { p_sitio: s, p_activo: true, p_meta: 2, p_premio: "Un café" }), "de 3 a 20");
      await falla(negocio({}, { plan: "basico" }), "plan Pro");
      await falla(negocio({}, { plantilla: "farmacia" }), "plan Pro");
      igual((await panel(await negocio({}, { plan: "prueba" }))).permitido, true, "la prueba gratis sí la tiene");
      // Pasa a Básico con la tarjeta andando: se esconde, no se pierde nada y vuelve con Pro
      const b = await negocio(), k = llave("3"); await marcar(await pedir(b, CARLA, k), "listo"); await pedir(b, CARLA, k);
      await una("update public.eu_cuentas set plan = 'basico' where sitio_id = $1", [b]);
      igual((await rpc("eu_sellos_pagina", { p_sitio: b, p_llave: k })).activo, false, "en Básico no sale");
      await marcar(await pedir(b, CARLA, k), "listo");
      await falla(rpc("eu_sello_confirmar", { p_id: (await panel(b)).pendientes[0].id, p_dar: true }), "plan Pro");
      await una("update public.eu_cuentas set plan = 'premium' where sitio_id = $1", [b]);
      igual((await ver(b, k)).sellos, 1, "con Pro vuelve como estaba");
      // Otro dueño y sin sesión
      const sello = (await panel(b)).pendientes[0].id;
      for (const quien of [OTRO, ""]) {
        await soy(quien);
        await falla(panel(b), "No encontramos esa página");
        await falla(rpc("eu_sello_confirmar", { p_id: sello, p_dar: true }), "No encontramos esa página");
        await falla(rpc("eu_sello_mano", { p_sitio: b, p_telefono: LUIS }), "No encontramos esa página");
        await falla(rpc("eu_sellos_guardar", { p_sitio: b, p_activo: false, p_meta: 5, p_premio: "x" }), "No encontramos esa página");
      }
      await soy(DUENO);
      const antes = (await una("select count(*)::int as n from public.eu_pedidos where sitio_id = $1", [b])).n;
      for (const p_sellos of [{ tel: "x" }, { tel: null }, ["a"], { tel: "1".repeat(40) }, { tel: CARLA, llave: 5, nombre: { a: 1 } }]) await pedir(b, null, null, 10, { p_sellos });
      igual((await una("select count(*)::int as n from public.eu_pedidos where sitio_id = $1", [b])).n, antes + 5, "con datos raros el pedido se guarda igual");
      // Los permisos: el público solo toca lo suyo
      const puede = async (rol, f) => (await una("select bool_or(has_function_privilege($1, p.oid, 'execute')) as si from pg_proc p where p.proname = $2", [rol, f])).si;
      for (const f of ["eu_sellos_pagina", "eu_sellos_borrar", "eu_sello_cita", "eu_registrar_pedido"]) igual(await puede("anon", f), true, f + " la usa la página");
      for (const f of ["eu_sellos_panel", "eu_sellos_guardar", "eu_sello_confirmar", "eu_sello_mano", "eu_sellos_premio", "eu_sellos_tarjeta_borrar", "sello_dar", "sello_quitar", "sello_anotar", "sello_premiar", "eu_pedido_estado"]) igual(await puede("anon", f), false, f + " no es para el público");
      for (const t of ["eu_sellos", "eu_sellos_tarjetas", "eu_sellos_premios", "eu_sellos_llaves", "eu_sellos_sitio"]) for (const rol of ["anon", "authenticated"]) {
        const r = await una("select has_table_privilege($1, $2, 'select, insert, update, delete') as si, (select relrowsecurity from pg_class where oid = $2::regclass) as rls", [rol, "public." + t]);
        igual([r.si, r.rls], [false, true], "la tabla " + t + " no se lee directo");
      }
    },
  },
  {
    nombre: "Sellos en la base: las citas apartadas dan sello con «Ya vino», lo pierden al cancelarse y no se pueden inventar",
    async fn() {
      const s = await negocio({ p_minimo: 5 }, { plantilla: "barberia" }), k = llave("5");
      const cita = async (mas) => (await una("insert into public.eu_citas (sitio_id, inicio, servicio, telefono, datos, origen, creado, estado) values ($1, now() + interval '80 days', 'Corte', $2, $3, $4, now() - $5::interval, 'pendiente') returning id",
        [s, (mas && mas.tel) || "0414-555 1122", JSON.stringify({ total: mas && "total" in mas ? mas.total : 10 }), (mas && mas.origen) || "pagina", (mas && mas.hace) || "0"])).id;
      const quiere = (id, tel) => rpc("eu_sello_cita", { p_sitio: s, p_cita: id, p_sellos: { tel: tel || CARLA, llave: k, nombre: "Carla" } });
      const estado = (id, e) => una("update public.eu_citas set estado = $2 where id = $1", [id, e]);
      for (const m of [{ hace: "2 hours" }, { origen: "panel" }, { total: 3 }]) await quiere(await cita(m));
      await quiere(await cita(), LUIS); await quiere("33333333-3333-3333-3333-333333333333");
      igual((await panel(s)).pendientes.length, 0, "ni viejas, ni del panel, ni por debajo del mínimo, ni con otro teléfono, ni inventadas");
      const a = await cita(); await quiere(a); await quiere(a);
      const p = (await panel(s)).pendientes; igual([p.length, p[0].cita, p[0].items[0].nombre, Number(p[0].total)], [1, a, "Corte", 10], "un sello por cita");
      igual((await ver(s, k)).pendientes, 1, "quien la apartó la ve por confirmar");
      await estado(a, "confirmada"); igual((await ver(s, k)).pendientes, 1, "confirmar la cita no da el sello todavía");
      await estado(a, "atendida"); igual((await ver(s, k)).sellos, 1, "ya vino");
      await estado(a, "cancelada"); igual(await ver(s, k), null, "cancelada: sin sello");
      await estado(a, "confirmada"); igual((await ver(s, k)).pendientes, 1, "vuelve a esperar");
      const b = await cita({ total: 0 }); await quiere(b);
      await rpc("eu_sello_confirmar", { p_id: (await panel(s)).pendientes.find((x) => x.cita === b).id, p_dar: true });
      await estado(b, "confirmada"); igual((await ver(s, k)).sellos, 1, "si ya se lo dio a mano, confirmar la cita no se lo quita");
      // Limpieza: lo que nadie confirmó se borra, menos el de una cita que todavía no llega
      const v = await pedir(s, CARLA, k); await una("update public.eu_sellos set creado = now() - interval '61 days' where sitio_id = $1", [s]);
      await una("select eu_priv.sellos_limpiar()");
      igual([(await panel(s)).pendientes.map((x) => x.cita || x.pedido), (await ver(s, k)).sellos], [[a], 1], "queda el de la cita, y se fue el del pedido " + v);
    },
  },
  {
    nombre: "Sellos en la base: «Ya la cobré» de Vendedores también pone el sello, y borrar la página se lleva todo",
    async fn() {
      const s = await negocio({}, { plantilla: "neon" }), k = llave("4");
      await rpc("eu_vendedores_activar", { p_sitio: s, p_activo: true });
      await rpc("eu_vendedor_guardar", { p_sitio: s, p_id: null, p_nombre: "Ana", p_comision: 10 });
      const a = await pedir(s, CARLA, k, 30, { p_vendedor: "ana", p_cliente: "0414-5551122" });
      await rpc("eu_venta_cobrada", { p_pedido: a, p_cobrada: true }); igual((await ver(s, k)).sellos, 1, "cobrada");
      await rpc("eu_venta_cobrada", { p_pedido: a, p_cobrada: false }); igual([(await ver(s, k)).sellos, (await ver(s, k)).pendientes], [0, 1], "no está cobrada");
      await marcar(a, "listo"); await rpc("eu_venta_cobrada", { p_pedido: a, p_cobrada: true }); await rpc("eu_venta_cobrada", { p_pedido: a, p_cobrada: false });
      igual((await ver(s, k)).sellos, 1, "si ya se entregó, el sello se queda");
      igual((await una("select count(*)::int as n from public.eu_vendedor_clientes where sitio_id = $1", [s])).n, 1, "Vendedores sigue igual: el cliente es de Ana");
      await una("select eu_priv.sellos_limpiar()"); igual((await ver(s, k)).sellos, 1, "la limpieza no toca lo reciente");
      await una("delete from public.eu_sitios where id = $1", [s]);
      for (const t of ["eu_sellos", "eu_sellos_tarjetas", "eu_sellos_premios", "eu_sellos_sitio"]) igual((await una("select count(*)::int as n from public." + t + " where sitio_id = $1", [s])).n, 0, t);
      igual((await una("select count(*)::int as n from public.eu_sellos_llaves where huella = encode(sha256(convert_to($1 || ':' || $2, 'UTF8')), 'hex')", [s, k])).n, 0, "llaves");
    },
  },
];
