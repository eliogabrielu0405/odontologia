/* IA en el panel, la parte de la base: corre los archivos sql/*_ia_*.sql en orden dentro de un Postgres en la
   memoria de la prueba (PGlite). Cupos del mes por plan, páginas secundarias, cuenta suspendida, dueño,
   interruptor del admin, topes en dólares, pedidos que fallan y quién puede llamar a cada función.
   auth.uid(), los admins y las tablas de páginas y cuentas son versiones simples; ajuste_num y zona_pais
   son las de verdad (la versión más nueva de sql/). */
"use strict";
const { afirmar, igual } = require("./lib/comun");
const { nuevaBase, funcionSql, archivosSql, leerSql } = require("./lib/postgres");

const U = {
  dueno: "00000000-0000-4000-8000-000000000001",
  bodeguero: "00000000-0000-4000-8000-000000000002",
  farmaceuta: "00000000-0000-4000-8000-000000000003",
  suspendido: "00000000-0000-4000-8000-000000000004",
  otro: "00000000-0000-4000-8000-000000000005",
  admin: "00000000-0000-4000-8000-000000000009",
};

const BASE = `
create role anon; create role authenticated; create role service_role;
create schema auth; create schema eu_priv;
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('prueba.uid', true), '')::uuid $$;
create table public.eu_admins (user_id uuid primary key);
create function public.eu_es_admin() returns boolean language sql stable as $$ select exists (select 1 from public.eu_admins where user_id = (select auth.uid())) $$;
create function eu_priv.exigir_admin() returns void language plpgsql as $$
begin if not public.eu_es_admin() then raise exception 'No autorizado' using errcode = '42501'; end if; end $$;
create table public.eu_ajustes (id text primary key, datos jsonb not null default '{}');
create table public.eu_sitios (id uuid primary key default gen_random_uuid(), slug text not null unique, nombre text not null,
  plantilla text not null default 'repuestos', estado text not null default 'activo', contenido jsonb not null default '{}',
  dueno uuid, principal uuid references public.eu_sitios(id));
create table public.eu_cuentas (sitio_id uuid primary key references public.eu_sitios(id), plan text not null default 'basico');
insert into public.eu_ajustes (id, datos) values ('eu', '{}');
insert into public.eu_admins values ('${U.admin}');
insert into public.eu_sitios (slug, nombre, dueno, contenido) values
  ('taller', 'Taller Uno', '${U.dueno}', '{"negocio": {"pais": "VE"}}'),
  ('bodega', 'Bodega Dos', '${U.bodeguero}', '{"negocio": {"pais": "VE"}}'),
  ('farma', 'Farmacia Tres', '${U.farmaceuta}', '{"negocio": {"pais": "ES"}}'),
  ('cerrado', 'Cerrado', '${U.suspendido}', '{}');
update public.eu_sitios set estado = 'suspendido' where slug = 'cerrado';
insert into public.eu_sitios (slug, nombre, dueno, principal) select 'taller-2', 'Taller Uno, sede dos', '${U.dueno}', id from public.eu_sitios where slug = 'taller';
insert into public.eu_cuentas (sitio_id, plan) select id, case slug when 'taller' then 'prueba' when 'farma' then 'premium' else 'basico' end
  from public.eu_sitios where principal is null;
`;

let db;
async function base() {
  if (db) return db;
  db = await nuevaBase();
  await db.exec(BASE);
  await db.exec(funcionSql("eu_priv.ajuste_num"));
  await db.exec(funcionSql("eu_priv.zona_pais"));
  const ia = archivosSql().filter((f) => /_ia_/.test(f));
  afirmar(ia.length, "hay archivos sql de la IA");
  for (const f of ia) await db.exec(leerSql(f));
  return db;
}
async function q(sql, params) { return (await (await base()).query(sql, params || [])).rows; }
async function idDe(slug) { return (await q("select id from public.eu_sitios where slug = $1", [slug]))[0].id; }
async function limpiar(ia) {
  await q("delete from public.eu_ia_uso");
  await q("update public.eu_ajustes set datos = jsonb_build_object('ia', $1::jsonb) where id = 'eu'", [JSON.stringify(ia || {})]);
  await q("select set_config('prueba.uid', '', false)");
}
async function ajustes(ia) { await q("update public.eu_ajustes set datos = jsonb_build_object('ia', $1::jsonb) where id = 'eu'", [JSON.stringify(ia)]); }
async function reservar(usuario, slug, tipo, que) {
  return (await q("select public.eu_ia_reservar($1, $2, $3, $4) as r", [usuario, await idDe(slug), tipo || "texto", que || "descripciones"]))[0].r;
}
async function terminar(id, ok, costo) {
  await q("select public.eu_ia_terminar($1, $2, 'modelo-de-prueba', 1200, 300, $3)", [id, ok, costo == null ? 0.001 : costo]);
}
async function saldo(usuario, slug) {
  await q("select set_config('prueba.uid', $1, false)", [usuario]);
  try { return (await q("select public.eu_ia_saldo($1) as r", [await idDe(slug)]))[0].r; }
  finally { await q("select set_config('prueba.uid', '', false)"); }
}
async function gasto(slug, costo, estado) {
  await q("insert into public.eu_ia_uso (sitio_id, pagina_id, tipo, estado, costo) select id, id, 'texto', $2, $3 from public.eu_sitios where slug = $1", [slug, estado || "listo", costo]);
}
async function falla(promesa, texto) {
  try { await promesa; } catch (e) { afirmar(String(e.message).includes(texto), "error esperado «" + texto + "», salió: " + e.message); return e; }
  throw new Error("debió fallar con «" + texto + "»");
}

module.exports = [
  {
    nombre: "IA (base): el contador del mes según el plan; la página secundaria gasta del cupo de la principal",
    async fn() {
      await limpiar();
      const s = await saldo(U.dueno, "taller");
      igual(s.activa, true, "activa"); igual(s.plan, "prueba", "plan");
      igual(s.texto.usados, 0, "usados"); igual(s.texto.limite, 30, "la prueba tiene lo del Básico");
      const proximo = (await q("select (date_trunc('month', now() at time zone 'America/Caracas') + interval '1 month')::date::text as d"))[0].d;
      igual(s.renueva, proximo, "se renueva el día 1 del mes que viene (hora de Venezuela)");
      const f = await saldo(U.farmaceuta, "farma");
      igual(f.plan, "premium", "plan premium"); igual(f.texto.limite, 150, "cupo premium");
      const proximoMadrid = (await q("select (date_trunc('month', now() at time zone 'Europe/Madrid') + interval '1 month')::date::text as d"))[0].d;
      igual(f.renueva, proximoMadrid, "un negocio de España cuenta el mes con la hora de España");
      igual((await saldo(U.bodeguero, "bodega")).texto.limite, 60, "cupo básico");

      const r = await reservar(U.dueno, "taller-2");
      igual(r.limite, 30, "límite"); igual(r.restantes, 29, "restantes");
      await terminar(r.id, true);
      igual((await saldo(U.dueno, "taller")).texto.usados, 1, "lo usado en la sede dos cuenta en la cuenta principal");
      igual((await saldo(U.dueno, "taller-2")).texto.usados, 1, "y la sede dos ve el mismo contador");
      const fila = (await q("select s.slug as cuenta, p.slug as pagina, u.estado, u.modelo from public.eu_ia_uso u join public.eu_sitios s on s.id = u.sitio_id join public.eu_sitios p on p.id = u.pagina_id"))[0];
      igual(fila.cuenta, "taller", "anotado en la cuenta"); igual(fila.pagina, "taller-2", "con la página donde se usó");
      igual(fila.estado, "listo", "listo"); igual(fila.modelo, "modelo-de-prueba", "con el modelo");

      await falla(saldo(U.otro, "taller"), "No tienes permiso");
      igual((await saldo(U.admin, "taller")).texto.usados, 1, "el admin ve el contador de cualquier cuenta");
    },
  },
  {
    nombre: "IA (base): el cupo se acaba; los pedidos que fallan, los colgados y los del mes pasado no cuentan",
    async fn() {
      await limpiar({ cupos: { basico: { texto: 3 }, premium: { texto: 1 } } });
      const r1 = await reservar(U.bodeguero, "bodega");
      igual(r1.restantes, 2, "quedan 2"); await terminar(r1.id, true);
      const r2 = await reservar(U.bodeguero, "bodega");
      await terminar(r2.id, false);
      igual((await saldo(U.bodeguero, "bodega")).texto.usados, 1, "el que falló no gasta cupo");
      const r3 = await reservar(U.bodeguero, "bodega");   // queda en curso: cuenta mientras tanto
      igual(r3.restantes, 1, "quedan 1");
      const r4 = await reservar(U.bodeguero, "bodega");
      igual(r4.restantes, 0, "quedan 0"); await terminar(r4.id, true);
      const e = await falla(reservar(U.bodeguero, "bodega"), "Ya usaste los 3 textos con IA de este mes. Se renuevan el día 1.");
      afirmar(e.message.includes("Con el plan Pro tienes más."), "al Básico se le sugiere el Premium");
      await q("update public.eu_ia_uso set creado = now() - interval '11 minutes' where id = $1", [r3.id]);
      const r5 = await reservar(U.bodeguero, "bodega");
      afirmar(r5.id, "un pedido colgado más de 10 minutos ya no ocupa cupo");
      await terminar(r5.id, true);
      await falla(reservar(U.bodeguero, "bodega"), "Ya usaste los 3 textos");
      await q("update public.eu_ia_uso set creado = eu_priv.ia_inicio_mes(sitio_id) - interval '1 second'");
      igual((await saldo(U.bodeguero, "bodega")).texto.usados, 0, "lo del mes pasado no cuenta");
      afirmar((await reservar(U.bodeguero, "bodega")).id, "mes nuevo, cupo nuevo");

      await terminar((await reservar(U.farmaceuta, "farma")).id, true);
      const p = await falla(reservar(U.farmaceuta, "farma"), "Ya usaste los 1 textos");
      afirmar(!p.message.includes("Pro tienes más"), "al Premium no se le ofrece el Premium");
    },
  },
  {
    nombre: "IA (base): menú en foto y colores del logo, cada uno con su cupo por plan y su aviso; no gastan del de textos",
    async fn() {
      await limpiar();
      const t = await saldo(U.dueno, "taller");
      igual([t.menu, t.colores], [{ limite: 1, usados: 0 }, { limite: 3, usados: 0 }], "la prueba gratis: 1 menú y 3 colores");
      const b = await saldo(U.bodeguero, "bodega");
      igual([b.menu.limite, b.colores.limite], [2, 5], "Básico: 2 y 5");
      const f = await saldo(U.farmaceuta, "farma");
      igual([f.menu.limite, f.colores.limite], [5, 10], "Pro: 5 y 10");

      const r = await reservar(U.dueno, "taller", "menu", "menu");
      igual([r.tipo, r.limite, r.restantes], ["menu", 1, 0], "el menú aparta de su cupo");
      await terminar(r.id, true);
      const s = await saldo(U.dueno, "taller");
      igual([s.menu.usados, s.texto.usados], [1, 0], "y no del de textos");
      const e = await falla(reservar(U.dueno, "taller", "menu", "menu"), "Ya usaste la lectura de menú con IA de este mes. Se renuevan el día 1.");
      afirmar(e.message.includes("Con el plan Pro tienes más."), "a la prueba se le sugiere el Pro");

      await ajustes({ cupos: { basico: { colores: 2 } } });
      for (let i = 0; i < 2; i++) await terminar((await reservar(U.bodeguero, "bodega", "colores", "colores")).id, true);
      await falla(reservar(U.bodeguero, "bodega", "colores", "colores"), "Ya usaste las 2 propuestas de colores con IA de este mes.");
      igual((await saldo(U.bodeguero, "bodega")).colores, { limite: 2, usados: 2 }, "el cupo del admin manda");
      afirmar((await reservar(U.bodeguero, "bodega")).id, "los textos siguen");
      await ajustes({ cupos: { premium: { menu: 1 } } });
      await terminar((await reservar(U.farmaceuta, "farma", "menu", "menu")).id, true);
      const p = await falla(reservar(U.farmaceuta, "farma", "menu", "menu"), "Ya usaste la lectura de menú");
      afirmar(!p.message.includes("Pro tienes más"), "al Pro no se le ofrece el Pro");
    },
  },
  {
    nombre: "IA (base): fotos hechas con IA, con su cupo por plan y su aviso; el modelo y el precio de las fotos salen de los ajustes",
    async fn() {
      await limpiar();
      igual((await saldo(U.dueno, "taller")).foto, { limite: 2, usados: 0 }, "la prueba gratis: 2 fotos");
      igual((await saldo(U.bodeguero, "bodega")).foto.limite, 5, "Básico: 5");
      igual((await saldo(U.farmaceuta, "farma")).foto.limite, 20, "Pro: 20");

      const r = await reservar(U.bodeguero, "bodega", "foto", "foto");
      igual([r.tipo, r.limite, r.restantes, r.modeloFoto, r.precioFoto], ["foto", 5, 4, "", 0.04], "aparta de su cupo; sin modelo en los ajustes, la función prueba los de siempre");
      await terminar(r.id, true, 0.04);
      const s = await saldo(U.bodeguero, "bodega");
      igual([s.foto.usados, s.texto.usados, s.menu.usados], [1, 0, 0], "no gasta de los otros cupos");
      await terminar((await reservar(U.bodeguero, "bodega", "foto", "foto")).id, false, 0);
      igual((await saldo(U.bodeguero, "bodega")).foto.usados, 1, "la que falló no cuenta");

      // El admin cambia el cupo, el modelo y el precio de las fotos
      await ajustes({ cupos: { prueba: { foto: 1 } }, modeloFoto: "gemini-3-pro-image-preview", precioFoto: 0.13 });
      const t = await reservar(U.dueno, "taller", "foto", "foto");
      igual([t.limite, t.restantes, t.modeloFoto, t.precioFoto], [1, 0, "gemini-3-pro-image-preview", 0.13], "lo de los ajustes");
      await terminar(t.id, true, 0.13);
      const e = await falla(reservar(U.dueno, "taller", "foto", "foto"), "Ya usaste la foto con IA de este mes. Se renuevan el día 1.");
      afirmar(e.message.includes("Con el plan Pro tienes más."), "a la prueba se le sugiere el Pro");

      // Con cupo 0 el plan no las incluye; un modelo mal escrito no llega a la función
      await ajustes({ cupos: { basico: { foto: 0 } }, modeloFoto: "Nano Banana; drop table" });
      const b = await falla(reservar(U.bodeguero, "bodega", "foto", "foto"), "Tu plan no incluye fotos hechas con IA.");
      afirmar(!b.message.includes("Se renuevan"), "sin cupo no hay nada que se renueve");
      igual((await reservar(U.farmaceuta, "farma", "foto", "foto")).modeloFoto, "", "un modelo mal escrito no se usa");
    },
  },
  {
    nombre: "IA (base): solo el dueño (o el admin), cuenta suspendida, interruptor del admin y funciones que no existen todavía",
    async fn() {
      await limpiar();
      const e = await falla(reservar(U.otro, "taller"), "No tienes permiso para hacer eso.");
      igual(e.code, "42501", "código de permiso");
      await falla(reservar(U.suspendido, "cerrado"), "Tu cuenta está suspendida. Ponte al día para usar la IA.");
      igual((await saldo(U.suspendido, "cerrado")).activa, false, "el panel de una cuenta suspendida no ofrece la IA");
      await falla(reservar(U.dueno, "taller", "video"), "Esa función de IA todavía no está disponible.");
      afirmar((await reservar(U.admin, "farma")).id, "el admin puede usarla en la página de un cliente");
      igual((await q("select count(*)::int as n from public.eu_ia_uso u join public.eu_sitios s on s.id = u.sitio_id where s.slug = 'farma'"))[0].n, 1, "y gasta del cupo de esa cuenta");
      await ajustes({ activa: false });
      await falla(reservar(U.dueno, "taller"), "La IA está en pausa por ahora.");
      igual((await saldo(U.dueno, "taller")).activa, false, "apagada desde el admin");
      await ajustes({ activa: true });
      afirmar((await reservar(U.dueno, "taller")).id, "encendida otra vez");
    },
  },
  {
    nombre: "IA (base): topes en dólares por cuenta y del mes para todas; modelo y precios desde los ajustes",
    async fn() {
      await limpiar();
      await gasto("bodega", 1.01, "fallo");
      await falla(reservar(U.bodeguero, "bodega"), "Llegaste al límite de IA de tu plan este mes.");
      await ajustes({ topeCuenta: { basico: 2 } });
      afirmar((await reservar(U.bodeguero, "bodega")).id, "con el tope subido desde el admin vuelve a funcionar");
      await gasto("farma", 2.45);
      afirmar((await reservar(U.farmaceuta, "farma")).id, "el Premium tiene más tope ($2,50)");
      await gasto("farma", 0.05);
      await falla(reservar(U.farmaceuta, "farma"), "Llegaste al límite de IA de tu plan");

      await ajustes({ topeMes: 3 });
      await falla(reservar(U.dueno, "taller"), "La IA está en pausa por ahora.");   // $3.51 entre todas las cuentas
      await ajustes({ topeMes: 100 });
      const r = await reservar(U.dueno, "taller");
      igual(r.modelo, "gemini-3.5-flash-lite", "modelo por defecto");
      igual(Number(r.precioEntrada), 0.3, "precio de entrada por defecto"); igual(Number(r.precioSalida), 2.5, "precio de salida por defecto");
      await ajustes({ topeMes: 100, modeloTexto: "gemini-3.6-flash", precioEntrada: 0.5, precioSalida: "3.75" });
      const r2 = await reservar(U.dueno, "taller");
      igual(r2.modelo, "gemini-3.6-flash", "modelo desde los ajustes");
      igual(Number(r2.precioEntrada), 0.5, "precio de entrada desde los ajustes"); igual(Number(r2.precioSalida), 3.75, "precio de salida desde los ajustes");
      await ajustes({ topeMes: 100, modeloTexto: "Gemini Flash; drop table" });
      igual((await reservar(U.dueno, "taller")).modelo, "gemini-3.5-flash-lite", "un nombre de modelo raro no se usa");
    },
  },
  {
    nombre: "IA (base): cada pedido se cierra una sola vez, resumen del mes para el admin y quién puede llamar a qué",
    async fn() {
      await limpiar();
      const r = await reservar(U.dueno, "taller");
      await terminar(r.id, true, 0.0042);
      await terminar(r.id, false, 5);
      const fila = (await q("select estado, costo::text as costo, tokens_entrada, tokens_salida from public.eu_ia_uso where id = $1", [r.id]))[0];
      igual(fila.estado, "listo", "no cambia después de cerrado"); igual(fila.costo, "0.00420", "costo");
      igual(fila.tokens_entrada, 1200, "tokens de entrada"); igual(fila.tokens_salida, 300, "tokens de salida");
      const r2 = await reservar(U.bodeguero, "bodega");
      await terminar(r2.id, false, -3);
      igual((await q("select costo::text as c from public.eu_ia_uso where id = $1", [r2.id]))[0].c, "0.00000", "un costo negativo queda en 0");

      await q("select set_config('prueba.uid', $1, false)", [U.dueno]);
      await falla(q("select public.eu_admin_ia_mes()"), "No autorizado");
      await q("select set_config('prueba.uid', $1, false)", [U.admin]);
      const m = (await q("select public.eu_admin_ia_mes() as m"))[0].m;
      igual(m.pedidos, 1, "pedidos listos"); igual(m.fallos, 1, "fallos"); igual(Number(m.costo), 0.0042, "gasto del mes"); igual(Number(m.tope), 50, "tope por defecto");
      igual(m.cuentas[0].slug, "taller", "la cuenta que más gasta primero"); igual(m.cuentas.length, 2, "dos cuentas");
      await q("select set_config('prueba.uid', '', false)");

      const puede = async (rol, firma) => (await q("select has_function_privilege($1, $2, 'execute') as p", [rol, firma]))[0].p;
      for (const f of ["public.eu_ia_reservar(uuid, uuid, text, text)", "public.eu_ia_terminar(bigint, boolean, text, int, int, numeric)"]) {
        igual(await puede("anon", f), false, "anon no llama " + f);
        igual(await puede("authenticated", f), false, "un usuario no llama " + f + " (solo la función eu-ia)");
        igual(await puede("service_role", f), true, "la función eu-ia sí llama " + f);
      }
      igual(await puede("authenticated", "public.eu_ia_saldo(uuid)"), true, "el panel pide el saldo");
      igual(await puede("anon", "public.eu_ia_saldo(uuid)"), false, "sin sesión no hay saldo");
      igual(await puede("anon", "public.eu_admin_ia_mes()"), false, "sin sesión no hay resumen");
      for (const f of ["eu_priv.ia_cupo(text, text)", "eu_priv.ia_tope_cuenta(text)", "eu_priv.ia_inicio_mes(uuid)", "eu_priv.ia_usados(uuid, text, timestamptz)"]) {
        igual(await puede("authenticated", f), false, f + " es interna");
      }
      const tabla = async (rol, priv) => (await q("select has_table_privilege($1, 'public.eu_ia_uso', $2) as p", [rol, priv]))[0].p;
      igual(await tabla("authenticated", "insert"), false, "nadie escribe directo en eu_ia_uso");
      igual(await tabla("authenticated", "update"), false, "ni la cambia");
    },
  },
];
