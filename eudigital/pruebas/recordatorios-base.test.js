/* Recordatorios en la base de verdad: corre sql/2026-12-24_recordatorios.sql tal como está dentro de un Postgres que
   vive en la memoria de la prueba (PGlite). Las tablas de antes son versiones simples. */
"use strict";
const crypto = require("crypto");
const { afirmar, igual } = require("./lib/comun");
const { nuevaBase, leerSql } = require("./lib/postgres");

const BASE = `
create role anon; create role authenticated; create role service_role;
create schema eu_priv; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('prueba.yo', true), '')::uuid $$;
create table public.eu_sitios (id uuid primary key default gen_random_uuid(), slug text not null unique, nombre text not null, plantilla text not null,
  dueno uuid, principal uuid, estado text not null default 'activo', creado timestamptz not null default now());
create table public.eu_cuentas (sitio_id uuid primary key references public.eu_sitios(id) on delete cascade, plan text not null default 'prueba');
create function eu_priv.zona_sitio(p uuid) returns text language sql as $$ select 'America/Caracas' $$;
`;
const DUENO = "11111111-1111-1111-1111-111111111111", OTRO = "22222222-2222-2222-2222-222222222222";
const CARLA = "584145551122", LUIS = "584241112233";
const uuid = () => crypto.randomUUID();
let db, n = 0;
async function base() {
  if (db) return db;
  db = await nuevaBase();
  await db.exec(BASE);
  await db.exec(leerSql("2026-12-24_recordatorios.sql"));
  await db.exec(leerSql("2026-12-24_recordatorios.sql")); // se puede correr dos veces
  return db;
}
const una = async (sql, args) => (await (await base()).query(sql, args)).rows[0];
const soy = (quien) => una("select set_config('prueba.yo', $1, false)", [quien || ""]);
async function rpc(f, args) {
  const k = Object.keys(args);
  return (await una("select public." + f + "(" + k.map((x, i) => x + " => $" + (i + 1)).join(", ") + ") as r", k.map((x) => args[x]))).r;
}
async function falla(promesa, texto) {
  try { await promesa; } catch (e) { afirmar(String(e.message).includes(texto), "se esperaba «" + texto + "» y salió: " + e.message); return; }
  throw new Error("debió fallar con «" + texto + "»");
}
// El día de hoy en Caracas más n días
const dia = async (mas) => (await una("select ((now() at time zone 'America/Caracas')::date + $1::int)::text as d", [mas])).d;
async function negocio(op) {
  await base(); await soy(DUENO);
  const s = (await una("insert into public.eu_sitios (slug, nombre, plantilla, dueno) values ($1, 'La Troncal', $2, $3) returning id", ["n" + ++n, (op && op.plantilla) || "repuestos", DUENO])).id;
  await una("insert into public.eu_cuentas (sitio_id, plan) values ($1, $2)", [s, (op && op.plan) || "prueba"]);
  return s;
}
// Un cambio de aceite hecho hace «hace» días al que le toca el próximo en «en» días
async function anotar(s, tel, hace, en, mas) {
  const id = (mas && mas.p_id) || uuid();
  await rpc("eu_recordatorio_guardar", Object.assign({ p_sitio: s, p_id: id, p_telefono: tel, p_servicio: "Cambio de aceite", p_fecha: await dia(-hace), p_proximo: await dia(en), p_vehiculo: "Corolla 2015" }, mas));
  return id;
}
const panel = (s, mas) => rpc("eu_recordatorios_panel", Object.assign({ p_sitio: s }, mas));

module.exports = [
  {
    nombre: "Recordatorios en la base: sale por avisar cuando le toca, se marca avisado y al volver se cierra y queda en el historial",
    async fn() {
      const s = await negocio();
      const lejos = await anotar(s, LUIS, 0, 90, { p_nombre: " Luis   Gómez " });
      const semana = await anotar(s, "584120000001", 80, 7), ocho = await anotar(s, "584120000002", 80, 8);
      const tarde = await anotar(s, CARLA, 95, -5, { p_nombre: "Carla", p_marca: 85000, p_proxima_marca: 90000 });
      let d = await panel(s);
      igual(d.permitido, true, "en la prueba gratis se puede");
      igual(d.avisar.map((x) => x.id), [tarde, semana], "por avisar: el que ya le tocaba primero y el de la semana; el de 8 días no");
      igual(d.lista.map((x) => x.id), [tarde, semana, ocho, lejos], "todos por fecha");
      igual([d.lista[3].nombre, d.lista[0].marca, d.lista[0].proxima_marca, d.lista[0].antes], ["Luis Gómez", 85000, 90000, []], "los datos");
      igual(d.cifras, { total: 4, avisados: 0, volvieron: 0 }, "las cifras");

      await rpc("eu_recordatorio_avisado", { p_id: tarde });
      d = await panel(s, { p_avisados: true });
      igual([d.avisar.map((x) => x.id), d.lista.map((x) => x.id), d.encontrados, d.cifras.avisados], [[semana], [tarde], 1, 1], "avisado sale de por avisar");
      await rpc("eu_recordatorio_avisado", { p_id: tarde, p_si: false });
      igual((await panel(s)).avisar.length, 2, "no lo envió: vuelve");
      await rpc("eu_recordatorio_avisado", { p_id: tarde });

      // Volvió: el nuevo cierra el anterior, aunque escriba distinto el carro
      const nuevo = await anotar(s, CARLA, 0, 90, { p_nombre: "Carla", p_vehiculo: "Corolla 2015 gris", p_marca: 90200, p_proxima_marca: 95000, p_anterior: tarde });
      d = await panel(s);
      const c = d.lista.find((x) => x.id === nuevo);
      igual([d.cifras, d.lista.length, c.avisado], [{ total: 4, avisados: 0, volvieron: 1 }, 4, null], "sigue habiendo cuatro clientes");
      igual(c.antes, [{ fecha: await dia(-95), marca: 85000 }], "el historial");
      // Se equivocó: deshacer lo quita y el anterior vuelve, con su aviso
      await rpc("eu_recordatorio_borrar", { p_id: nuevo, p_todo: false });
      d = await panel(s);
      igual([d.cifras, d.lista[0].id, !!d.lista[0].avisado], [{ total: 4, avisados: 1, volvieron: 0 }, tarde, true], "deshacer");
    },
  },
  {
    nombre: "Recordatorios en la base: guardar dos veces deja uno, el mismo carro sigue su historial y corregir la fecha vuelve a avisar",
    async fn() {
      const s = await negocio(), id = uuid();
      await anotar(s, CARLA, 100, -10, { p_id: id }); await anotar(s, CARLA, 100, -10, { p_id: id });
      igual((await panel(s)).cifras.total, 1, "dos toques, un recordatorio");
      // Lo anota otra vez a mano, sin tocar «Ya vino»: es el mismo carro
      const dos = await anotar(s, CARLA, 0, 90, { p_vehiculo: "corolla 2015" });
      let d = await panel(s);
      igual([d.lista.length, d.lista[0].id, d.lista[0].antes.length], [1, dos, 1], "no queda repetido");
      // Otro servicio u otro carro del mismo cliente son aparte
      await anotar(s, CARLA, 0, 365, { p_servicio: "Batería" }); await anotar(s, CARLA, 0, 90, { p_vehiculo: "Aveo" });
      igual((await panel(s)).cifras.total, 3, "la batería y el Aveo van aparte");
      await falla(anotar(s, CARLA, 50, 40), "Ya anotaste uno más reciente");
      // Corregir: con la misma fecha conserva el aviso; con otra, hay que avisarle de nuevo
      await rpc("eu_recordatorio_avisado", { p_id: dos });
      await anotar(s, CARLA, 0, 90, { p_id: dos, p_nombre: "Carla" });
      igual(!!(await panel(s)).lista.find((x) => x.id === dos).avisado, true, "corregir el nombre no borra el aviso");
      await anotar(s, CARLA, 0, 5, { p_id: dos });
      d = await panel(s);
      igual([d.avisar.map((x) => x.id), d.lista[0].nombre], [[dos], null], "otra fecha: vuelve a por avisar");
      await falla(anotar(s, CARLA, 0, 90, { p_id: id }), "ya no está abierto");
      // Borrar se lleva el historial
      await rpc("eu_recordatorio_borrar", { p_id: dos });
      igual((await una("select count(*)::int as c from public.eu_recordatorios where sitio_id = $1", [s])).c, 2, "se borró con su historial");
    },
  },
  {
    nombre: "Recordatorios en la base: busca por nombre, carro, placa o teléfono, y revisa las fechas y el kilometraje",
    async fn() {
      const s = await negocio();
      await anotar(s, CARLA, 0, 90, { p_nombre: "Carla Pérez", p_vehiculo: "Corolla, placa AB123CD" });
      await anotar(s, LUIS, 0, 60, { p_nombre: "Luis", p_vehiculo: null, p_servicio: "Frenos" });
      for (const [q, cuantos] of [["carla", 1], ["ab123", 1], ["0414-555", 1], ["frenos", 1], ["0424", 1], ["zzz", 0], ["", 2], ["  ", 2], ["%", 0], ["-", 0]]) {
        const d = await panel(s, { p_buscar: q }); igual([d.lista.length, d.encontrados], [cuantos, cuantos], "buscar «" + q + "»");
      }
      const mal = (mas, t) => falla(anotar(s, "584149999999", 0, 90, mas), t);
      await mal({ p_telefono: "0414" }, "WhatsApp completo"); await mal({ p_servicio: "  " }, "qué se le hizo");
      await mal({ p_fecha: await dia(1) }, "fecha en que se hizo"); await mal({ p_proximo: await dia(0) }, "fecha del próximo"); await mal({ p_proximo: await dia(4000) }, "fecha del próximo");
      await mal({ p_marca: 90000, p_proxima_marca: 90000 }, "mayor que el de hoy"); await mal({ p_marca: -5 }, "mayor que el de hoy");
      await anotar(s, "584149999999", 0, 90, { p_proxima_marca: 5000 }); // sin el de hoy también vale
      igual((await panel(s)).cifras.total, 3, "solo entró el bueno");
    },
  },
  {
    nombre: "Recordatorios en la base: solo el dueño, solo en Repuestos y Motos con Pro o prueba, y nadie toca la tabla",
    async fn() {
      const s = await negocio(), id = await anotar(s, CARLA, 0, 90), ajeno = await negocio();
      await soy(OTRO);
      for (const [f, a] of [["eu_recordatorios_panel", { p_sitio: s }], ["eu_recordatorio_avisado", { p_id: id }], ["eu_recordatorio_borrar", { p_id: id }], ["eu_recordatorio_borrar", { p_id: uuid() }]]) await falla(rpc(f, a), "No encontramos esa página");
      await falla(anotar(s, LUIS, 0, 90), "No encontramos esa página");
      await soy(""); await falla(panel(s), "No encontramos esa página");
      await soy(DUENO);
      await falla(anotar(ajeno, CARLA, 0, 90, { p_id: id }), "ya no está abierto"); // el id de otra página
      const otro = await anotar(ajeno, CARLA, 0, 90, { p_anterior: id });
      igual([(await panel(s)).cifras.total, (await panel(ajeno)).lista[0].antes.length], [1, 0], "no cierra el de otra página");
      afirmar(otro !== id, "otro id");
      igual((await panel(await negocio({ plantilla: "motos" }))).permitido, true, "Motos también los tiene");
      for (const op of [{ plan: "basico" }, { plantilla: "burgers" }]) {
        const x = await negocio(op);
        igual((await panel(x)).permitido, false, JSON.stringify(op)); await falla(anotar(x, CARLA, 0, 90), "vienen con el plan Pro");
      }
      // Bajó a Básico: lo guardado sigue ahí y lo puede borrar
      await una("update public.eu_cuentas set plan = 'basico' where sitio_id = $1", [s]);
      igual([(await panel(s)).permitido, (await panel(s)).cifras.total], [false, 1], "queda guardado");
      await rpc("eu_recordatorio_borrar", { p_id: id }); igual((await panel(s)).cifras.total, 0, "borrar siempre se puede");
      const p = await una(`select has_table_privilege('authenticated', 'public.eu_recordatorios', 'select') as t, has_table_privilege('anon', 'public.eu_recordatorios', 'select') as a,
        (select relrowsecurity from pg_class where oid = 'public.eu_recordatorios'::regclass) as rls,
        (select bool_or(has_function_privilege('anon', f.oid, 'execute')) from pg_proc f join pg_namespace e on e.oid = f.pronamespace where f.proname like '%recordatorio%') as anon,
        (select count(*)::int from pg_proc f join pg_namespace e on e.oid = f.pronamespace where f.proname like '%recordatorio%' and has_function_privilege('authenticated', f.oid, 'execute')) as auth`);
      igual(p, { t: false, a: false, rls: true, anon: false, auth: 4 }, "los permisos");
    },
  },
  {
    nombre: "Recordatorios en la base: la limpieza quita solo a quien no volvió en 2 años y borrar la página se lo lleva todo",
    async fn() {
      const s = await negocio();
      const viejo = await anotar(s, LUIS, 10, 5), sigue = await anotar(s, CARLA, 10, 5);
      await una("update public.eu_recordatorios set fecha = current_date - 900, proximo = current_date - 800 where id = any ($1)", [[viejo, sigue]]);
      await anotar(s, CARLA, 0, 90);
      await una("select eu_priv.recordatorios_limpiar()");
      igual((await una("select count(*)::int as c, count(*) filter (where id = $2)::int as v from public.eu_recordatorios where sitio_id = $1", [s, viejo])), { c: 2, v: 0 }, "queda la que volvió, con su historial");
      await una("delete from public.eu_sitios where id = $1", [s]);
      igual((await una("select count(*)::int as c from public.eu_recordatorios where sitio_id = $1", [s])).c, 0, "se fue con la página");
    },
  },
];
