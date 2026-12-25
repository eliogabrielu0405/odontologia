/* La campanita en la base de verdad: corre sql/2026-12-23_novedades.sql tal como está dentro de un Postgres que
   vive en la memoria de la prueba (PGlite). Las tablas de antes son versiones simples. Lo que más importa: un premio
   se da una sola vez, a quien le toca, y nadie que no sea el dueño (o Tiendo) ve ni cambia nada. */
"use strict";
const { afirmar, igual } = require("./lib/comun");
const { nuevaBase, leerSql } = require("./lib/postgres");

const BASE = `
create role anon; create role authenticated; create role service_role;
create schema eu_priv; create schema auth;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('prueba.yo', true), '')::uuid $$;
create table public.eu_admins (user_id uuid primary key);
create table public.eu_sitios (id uuid primary key default gen_random_uuid(), slug text not null unique, nombre text not null, plantilla text not null,
  dueno uuid, principal uuid references public.eu_sitios(id) on delete cascade, estado text not null default 'activo', creado timestamptz not null default now());
create table public.eu_cuentas (sitio_id uuid primary key references public.eu_sitios(id) on delete cascade, plan text not null default 'prueba', vence date, origen text not null default 'registro');
create table public.eu_ia_regalos (id bigint generated always as identity primary key, sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  texto int not null default 0, menu int not null default 0, colores int not null default 0, foto int not null default 0, mensaje text not null default '', hasta timestamptz not null, creado timestamptz not null default now());
create function eu_priv.exigir_admin() returns void language plpgsql stable set search_path = '' as $$
begin if not exists (select 1 from public.eu_admins where user_id = (select auth.uid())) then raise exception 'No autorizado' using errcode = '42501'; end if; end $$;
grant usage on schema public, auth to anon, authenticated;
`;
const ADMIN = "99999999-9999-9999-9999-999999999999";
const uuid = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
let db, n = 0, av = 0;
async function base() {
  if (db) return db;
  db = await nuevaBase();
  await db.exec(BASE);
  await db.query("insert into public.eu_admins values ($1)", [ADMIN]);
  await db.exec(leerSql("2026-12-23_novedades.sql"));
  await db.exec(leerSql("2026-12-23_novedades.sql")); // se puede correr dos veces
  for (let i = 0; i < 2; i++) await db.exec(leerSql("2026-12-25_encuestas.sql"));
  return db;
}
const todas = async (sql, args) => (await (await base()).query(sql, args)).rows;
const una = async (sql, args) => (await todas(sql, args))[0];
const soy = (quien) => una("select set_config('prueba.yo', $1, false)", [quien || ""]);
async function rpc(f, args) {
  const k = Object.keys(args || {});
  return (await una("select public." + f + "(" + k.map((x, i) => x + " => $" + (i + 1)).join(", ") + ") as r", k.map((x) => (x === "p_ia" && args[x] ? JSON.stringify(args[x]) : args[x])))).r;
}
async function falla(promesa, texto) {
  try { await promesa; } catch (e) { afirmar(String(e.message).includes(texto), "se esperaba «" + texto + "» y salió: " + e.message); return; }
  throw new Error("debió fallar con «" + texto + "»");
}
// Un negocio con su dueño. dias: a cuántos días está su fecha de corte (null: sin fecha)
async function negocio(op) {
  op = Object.assign({ plan: "prueba", plantilla: "burgers", dias: 5, estado: "activo", origen: "registro", hace: 30 }, op);
  const dueno = uuid(++n), s = (await una("insert into public.eu_sitios (slug, nombre, plantilla, dueno, estado, creado) values ($1, $1, $2, $3, $4, now() - make_interval(days => $5)) returning id", ["n" + n, op.plantilla, dueno, op.estado, op.hace])).id;
  await una("insert into public.eu_cuentas (sitio_id, plan, vence, origen) values ($1, $2, eu_priv.novedad_hoy() + $3::int, $4)", [s, op.plan, op.dias, op.origen]);
  return { id: s, dueno };
}
const limpio = async () => { await base(); await db.exec("delete from public.eu_novedades; delete from public.eu_sitios; delete from public.eu_ia_regalos"); };
async function publicar(x) {
  await soy(ADMIN);
  const p = Object.assign({ p_id: uuid(900000 + ++av), p_tipo: "novedad", p_emoji: "✨", p_titulo: "Aviso " + av, p_texto: "Texto", p_boton: "" }, x);
  return Object.assign({ id: p.p_id }, await rpc("eu_novedad_publicar", p));
}
const mias = async (s, sitio) => { await soy(s.dueno); return rpc("eu_novedades_mias", { p_sitio: sitio || s.id }); };
const titulos = async (s) => (await mias(s)).map((x) => x.titulo);
const corte = async (s) => (await una("select vence - eu_priv.novedad_hoy() as d from public.eu_cuentas where sitio_id = $1", [s.id])).d;

module.exports = [
  {
    nombre: "Base de novedades: para todos, por plan, por plantilla o un cliente; el número baja al leerlas y vale para toda la cuenta",
    async fn() {
      await limpio();
      const a = await negocio({ plan: "prueba", plantilla: "burgers" }), b = await negocio({ plan: "basico", plantilla: "farmacia" }), c = await negocio({ plan: "premium", plantilla: "sushi" });
      const extra = (await una("insert into public.eu_sitios (slug, nombre, plantilla, dueno, principal, creado) values ('extra', 'extra', 'neon', $1, $2, now() - interval '9 days') returning id", [c.dueno, c.id])).id;
      await publicar({ p_titulo: "Todos", p_boton: "sellos" });
      await publicar({ p_titulo: "Pagan", p_planes: ["basico", "premium"] });
      await publicar({ p_titulo: "Neon", p_plantillas: ["neon", "boutique"] });
      await publicar({ p_titulo: "Solo B", p_sitio: b.id, p_planes: ["premium"] });
      igual(await titulos(a), ["Todos"], "el de prueba con burgers");
      igual(await titulos(b), ["Solo B", "Pagan", "Todos"], "el básico; el más nuevo primero y el suyo aunque no sea Pro");
      igual(await titulos(c), ["Neon", "Pagan", "Todos"], "la plantilla cuenta en cualquiera de sus páginas");
      const l = await mias(c, extra);
      igual(l.map((x) => x.nueva), [true, true, true], "desde su página adicional ve lo mismo, sin leer");
      igual([l[2].boton, l[2].premio, l[2].tipo], ["sellos", null, "novedad"], "trae su botón");
      const deB = (await mias(b))[0].id;
      await soy(c.dueno); await rpc("eu_novedades_vistas", { p_sitio: extra, p_ids: [l[0].id, l[1].id, deB] });
      igual((await mias(c)).map((x) => x.nueva), [false, false, true], "leídas las que vio, para toda la cuenta");
      igual((await mias(b))[0].nueva, true, "la de otro cliente no se marca");
      igual((await una("select count(*)::int as n from public.eu_novedades_cuentas where sitio_id = $1", [c.id])).n, 2, "y no se anota nada que no sea suyo");
      const v1 = (await una("select max(visto) as v from public.eu_novedades_cuentas where sitio_id = $1", [c.id])).v;
      await soy(c.dueno); await rpc("eu_novedades_vistas", { p_sitio: c.id, p_ids: [l[0].id, l[1].id] });
      igual((await una("select max(visto) as v from public.eu_novedades_cuentas where sitio_id = $1", [c.id])).v, v1, "leer otra vez no cambia cuándo lo leyó");
      // Lo que ve Tiendo: a cuántos les llega y cuántos lo leyeron
      await soy(ADMIN);
      igual((await rpc("eu_novedades_admin")).map((x) => [x.titulo, x.alcance, x.vistas]), [["Solo B", 1, 0], ["Neon", 1, 1], ["Pagan", 2, 1], ["Todos", 3, 0]], "alcance y lecturas");
    },
  },
  {
    nombre: "Base de novedades: quien se registra después ve las funciones ya leídas y no los premios de antes; lo vencido deja de salir",
    async fn() {
      await limpio();
      const a = await negocio({});
      const f = await publicar({ p_titulo: "Función" }), p = await publicar({ p_titulo: "Descuento", p_tipo: "premio" }), d = await publicar({ p_titulo: "Días", p_tipo: "premio", p_dias: 3 });
      await una("update public.eu_novedades set publicado = now() - interval '2 days'");
      const nuevo = await negocio({ hace: 0 });
      igual((await mias(a)).length, 3, "el de antes ve los tres");
      igual((await mias(nuevo)).map((x) => [x.titulo, x.nueva]), [["Función", false]], "el nuevo, solo la función y sin número");
      igual(await corte(nuevo), 5, "y no recibió los días");
      await soy(ADMIN); const hoy = (await una("select eu_priv.novedad_hoy()::text as h")).h, ayer = (await una("select (eu_priv.novedad_hoy() - 1)::text as h")).h;
      await publicar({ p_id: f.id, p_titulo: "Función", p_hasta: hoy }); await publicar({ p_id: p.id, p_titulo: "Descuento", p_hasta: ayer });
      igual((await titulos(a)).sort(), ["Días", "Función"], "hoy es el último día de una; la otra ya pasó");
      igual((await rpc("eu_novedades_mias", { p_sitio: a.id })).find((x) => x.id === d.id).premio.dias, 3, "el premio dice qué recibió");
    },
  },
  {
    nombre: "Base de novedades: los días se suman una sola vez, desde hoy si ya venció, y no a Sonrisas, sin fecha ni suspendidas",
    async fn() {
      await limpio();
      const a = await negocio({ dias: 5 }), vencida = await negocio({ dias: -10, plan: "basico" }), sonrisas = await negocio({ origen: "sonrisas", plan: "premium" }), sinFecha = await negocio({ dias: null }), susp = await negocio({ estado: "suspendido", dias: -3 });
      const x = { p_id: uuid(800001), p_titulo: "7 días", p_tipo: "premio", p_dias: 7 };
      const r = await publicar(x);
      igual([r.nuevo, r.dados], [true, 2], "a las dos que pueden");
      igual([await corte(a), await corte(vencida), await corte(sonrisas), await corte(sinFecha), await corte(susp)], [12, 7, 5, null, -3], "las fechas");
      const otra = await publicar(x); // se tocó «Publicar» dos veces, o se cortó la conexión
      igual([otra.nuevo, await corte(a), await corte(vencida)], [false, 12, 7], "publicar dos veces no regala dos veces");
      await publicar(Object.assign({}, x, { p_titulo: "Una semana", p_dias: 30, p_sitio: susp.id }));
      igual([await corte(a), await corte(susp), (await mias(a))[0].titulo], [12, -3, "Una semana"], "corregir cambia el texto, no lo que se dio");
      const m = (await mias(a))[0];
      const f = await una("select (eu_priv.novedad_hoy() + 5)::text as antes, (eu_priv.novedad_hoy() + 12)::text as vence");
      igual(m.premio, { dias: 7, antes: f.antes, vence: f.vence }, "su fecha de antes y la nueva");
      igual([await titulos(sonrisas), await titulos(sinFecha), await titulos(susp)], [[], [], []], "a quien no recibió nada no se le anuncia");
      // Una suspendida, eligiéndola a ella: se le suman los días, pero su página sigue suspendida
      igual((await publicar({ p_tipo: "premio", p_dias: 4, p_sitio: susp.id })).dados, 1, "a una sola");
      igual([await corte(susp), (await una("select estado from public.eu_sitios where id = $1", [susp.id])).estado], [4, "suspendido"], "días desde hoy, sin reactivarla");
      await falla(publicar({ p_id: uuid(800002), p_tipo: "premio", p_dias: 4, p_sitio: sonrisas.id }), "no se le pueden sumar días");
      await falla(publicar({ p_id: uuid(800003), p_tipo: "premio", p_dias: 4, p_plantillas: ["viajes"] }), "no se regaló nada");
      igual((await una("select count(*)::int as n from public.eu_novedades where id = any ($1)", [[uuid(800002), uuid(800003)]])).n, 0, "si no se da nada, no se publica");
      await soy(ADMIN); await rpc("eu_novedad_borrar", { p_id: x.p_id });
      igual([await corte(a), (await titulos(a)).length], [12, 0], "borrar el aviso no quita los días");
    },
  },
  {
    nombre: "Base de novedades: créditos de IA para las activas de un plan, con su fecha; y los datos mal escritos no pasan",
    async fn() {
      await limpio();
      const a = await negocio({ plan: "premium" }), s = await negocio({ plan: "premium", origen: "sonrisas" }), b = await negocio({ plan: "basico" });
      const ia = { texto: 20, foto: 3, vale: 60 };
      igual((await publicar({ p_tipo: "premio", p_planes: ["premium"], p_ia: ia })).dados, 2, "los dos Pro, también el de Sonrisas");
      const g = await todas("select sitio_id, texto, menu, colores, foto, mensaje, round(extract(epoch from hasta - now()) / 86400)::int as dias from public.eu_ia_regalos");
      igual(g.map((x) => x.sitio_id).sort(), [a.id, s.id].sort(), "a quién"); igual([g[0].texto, g[0].menu, g[0].colores, g[0].foto, g[0].mensaje, g[0].dias], [20, 0, 0, 3, "", 60], "cuánto; sin mensaje, para que no salga dos veces");
      const m = (await mias(a))[0].premio, hasta = (await una("select (eu_priv.novedad_hoy() + 60)::text as f")).f;
      igual([m.ia.texto, m.ia.foto, m.ia.hasta, m.dias === undefined], [20, 3, hasta, true], "lo que se le dice");
      igual([await titulos(b), await corte(a)], [[], 5], "los demás no ven nada y la fecha no cambia");
      for (const [x, t] of [[{ p_titulo: "  " }, "Escribe el título"], [{ p_boton: "javascript:alert(1)" }, "https://"], [{ p_boton: "http://x.com" }, "https://"], [{ p_dias: 5 }, "tiene que ser un premio"],
        [{ p_tipo: "premio", p_dias: 400 }, "de 1 a 365"], [{ p_tipo: "premio", p_dias: -5 }, "de 1 a 365"], [{ p_tipo: "premio", p_ia: { foto: 500 } }, "hasta 100"], [{ p_tipo: "premio", p_ia: { foto: 1, vale: 0 } }, "de 1 a 365 días"],
        [{ p_sitio: uuid(777) }, "ya no existe"]]) await falla(publicar(x), t);
      igual((await todas("select 1 from public.eu_novedades")).length, 1, "no quedó ninguno a medias");
      igual((await publicar({ p_boton: "https://youtu.be/abc" })).nuevo, true, "un enlace https sí");
    },
  },
  {
    nombre: "Base de novedades: solo el dueño ve las suyas y solo Tiendo escribe",
    async fn() {
      await limpio();
      const a = await negocio({}), b = await negocio({});
      const x = await publicar({ p_tipo: "premio", p_dias: 2 });
      await soy(b.dueno);
      await falla(rpc("eu_novedades_mias", { p_sitio: a.id }), "No tienes permiso"); await falla(rpc("eu_novedades_vistas", { p_sitio: a.id, p_ids: [x.id] }), "No tienes permiso");
      for (const quien of [b.dueno, ""]) {
        await soy(quien);
        await falla(rpc("eu_novedades_admin"), "No autorizado"); await falla(rpc("eu_novedad_borrar", { p_id: x.id }), "No autorizado");
        await falla(rpc("eu_novedad_publicar", { p_id: uuid(5), p_tipo: "premio", p_emoji: "", p_titulo: "Mío", p_texto: "", p_boton: "", p_dias: 300, p_sitio: b.id }), "No autorizado");
        await falla(rpc("eu_novedad_publicar", { p_id: x.id, p_tipo: "premio", p_emoji: "", p_titulo: "Cambiado", p_texto: "", p_boton: "" }), "No autorizado");
      }
      igual(await corte(b), 7, "nadie se regaló días");
      const permisos = await todas("select r.rolname as rol, p.proname as f, has_function_privilege(r.rolname, p.oid, 'execute') as si from pg_proc p join pg_namespace s on s.oid = p.pronamespace cross join pg_roles r where r.rolname in ('anon', 'authenticated') and (p.proname like '%novedad%' or p.proname like '%encuesta%') and p.prokind = 'f'");
      afirmar(permisos.length >= 18, "se miraron las funciones: " + permisos.length);
      igual(permisos.filter((p) => p.si).map((p) => p.rol + " " + p.f).sort(), ["eu_encuesta_responder", "eu_novedad_borrar", "eu_novedad_publicar", "eu_novedades_admin", "eu_novedades_mias", "eu_novedades_vistas"].map((f) => "authenticated " + f), "sin sesión no se llama nada, y las ayudas de adentro nadie");
      for (const t of ["eu_novedades", "eu_novedades_cuentas", "eu_encuestas"]) for (const rol of ["anon", "authenticated"]) {
        const r = await una("select has_table_privilege($1, $2, 'select') or has_table_privilege($1, $2, 'insert') or has_table_privilege($1, $2, 'update') or has_table_privilege($1, $2, 'delete') as si, (select relrowsecurity from pg_class where oid = $2::regclass) as rls", [rol, "public." + t]);
        igual([r.si, r.rls], [false, true], t + " cerrada para " + rol);
      }
    },
  },
  {
    nombre: "Base de encuestas: una respuesta por cuenta, que se puede cambiar; solo a quien le llegó, y Tiendo ve qué dijo cada quien",
    async fn() {
      await limpio();
      const a = await negocio({}), b = await negocio({ plan: "basico" }), c = await negocio({ plan: "premium" });
      const e = await publicar({ p_tipo: "encuesta", p_titulo: "¿Cómo te va?", p_boton: "sellos", p_planes: ["prueba", "basico"] }), nov = await publicar({});
      const nuevo = await negocio({ hace: -1 });
      const contesta = async (s, nivel, mensaje, id) => { await soy(s.dueno); return rpc("eu_encuesta_responder", { p_id: id || e.id, p_sitio: s.id, p_nivel: nivel, p_mensaje: mensaje || "" }); };
      const suya = async (s) => (await mias(s)).find((x) => x.id === e.id);
      igual([(await suya(a)).tipo, (await suya(a)).boton, (await suya(a)).respuesta], ["encuesta", "", null], "le sale, sin botón y sin contestar");
      await contesta(a, "mal"); igual((await suya(a)).respuesta, { nivel: "mal", mensaje: "" }, "lo que toca se guarda aunque no escriba");
      await una("update public.eu_encuestas set avisado = now()");
      await contesta(a, "mal", "  No sé cambiar los precios  "); igual((await suya(a)).respuesta, { nivel: "mal", mensaje: "No sé cambiar los precios" }, "y luego en qué mejorar");
      igual((await una("select avisado from public.eu_encuestas")).avisado, null, "al cambiarla se vuelve a avisar");
      await contesta(b, "bien", "esto no se guarda");
      await falla(contesta(c, "bien"), "ya no está abierta"); await falla(contesta(nuevo, "bien"), "ya no está abierta"); await falla(contesta(a, "bien", "", nov.id), "ya no está abierta");
      await falla(contesta(a, "pésimo"), "Elige cómo te va");
      await soy(b.dueno); await falla(rpc("eu_encuesta_responder", { p_id: e.id, p_sitio: a.id, p_nivel: "bien", p_mensaje: "" }), "No tienes permiso");
      await soy(ADMIN); const x = (await rpc("eu_novedades_admin")).find((y) => y.id === e.id);
      igual([x.alcance, x.respuestas.map((r) => [r.sitio_id, r.nivel, r.mensaje]).sort((p, q) => (p[1] < q[1] ? -1 : 1))], [2, [[b.id, "bien", ""], [a.id, "mal", "No sé cambiar los precios"]]], "lo que ve Tiendo");
      await una("update public.eu_encuestas set cambios = 20"); await falla(contesta(a, "bien"), "muchas veces");
      igual((await suya(a)).respuesta.nivel, "mal", "y queda la de antes");
      await soy(ADMIN); await rpc("eu_novedad_borrar", { p_id: e.id });
      igual((await todas("select 1 from public.eu_encuestas")).length, 0, "al borrar la encuesta se borran las respuestas");
    },
  },
];
