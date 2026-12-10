/* Registro en la base de verdad: corre la función eu_registrarse tal como está en la carpeta sql
   (la versión más nueva) dentro de un Postgres que vive en la memoria de la prueba (PGlite).
   Las demás pruebas simulan Supabase y no ven fallas de la base; así se escapó el «record "v_creador"
   is not assigned yet» que impedía registrarse sin código de creador.
   Las ayudas de eu_priv (usuario válido, plantilla, país, teléfono, ajustes, alta del usuario) son
   versiones simples: aquí se prueba la lógica del registro, no esas ayudas. */
"use strict";
const fs = require("fs");
const path = require("path");
const { RAIZ, afirmar, igual } = require("./lib/comun");

function funcionRegistro() {
  const carpeta = path.join(RAIZ, "sql");
  const marca = "create or replace function public.eu_registrarse(";
  const archivos = fs.readdirSync(carpeta).filter((f) => f.endsWith(".sql")).sort().reverse();
  for (const f of archivos) {
    const sql = fs.readFileSync(path.join(carpeta, f), "utf8");
    const i = sql.lastIndexOf(marca);
    if (i < 0) continue;
    const fin = sql.indexOf("\nend $$;", i);
    afirmar(fin > i, "la función de " + f + " termina en «end $$;»");
    return { archivo: f, sql: sql.slice(i, fin) + "\nend $$;" };
  }
  throw new Error("no se encontró eu_registrarse en sql/");
}

const BASE = `
create schema eu_priv;
create table public.eu_ajustes (id text primary key, datos jsonb not null default '{}');
create table public.eu_creadores (id uuid primary key default gen_random_uuid(), nombre text not null, codigo text not null unique, activo boolean not null default true);
create table public.eu_sitios (id uuid primary key default gen_random_uuid(), slug text not null unique, nombre text not null, plantilla text not null,
                               contenido jsonb not null default '{}', dueno uuid, principal uuid, estado text not null default 'activo', creado timestamptz not null default now());
create table public.eu_cuentas (sitio_id uuid primary key references public.eu_sitios(id), precio_mensual numeric, vence date, contacto text, telefono text,
                                plan text, ciclo text, origen text, creador_id uuid references public.eu_creadores(id), creador_codigo text);
create table eu_priv.registros (origen text, slug text, creado timestamptz not null default now());
create function eu_priv.usuario_valido(p text) returns boolean language sql as $$ select coalesce(p ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$', false) $$;
create function eu_priv.plantilla_valida(p text) returns boolean language sql as $$ select coalesce(p in ('repuestos', 'farmacia', 'restaurante'), false) $$;
create function eu_priv.pais_valido(p text) returns boolean language sql as $$ select coalesce(p in ('VE', 'CO', 'CL', 'ES'), false) $$;
create function eu_priv.tel(p text) returns text language sql as $$ select regexp_replace(coalesce(p, ''), '\\D', '', 'g') $$;
create function eu_priv.ajuste_num(p_ruta text[], p_defecto numeric) returns numeric language sql as $$ select p_defecto $$;
create function eu_priv.zona_pais(p_pais text, p_zona text) returns text language sql as $$ select coalesce(p_zona, 'America/Caracas') $$;
create function eu_priv.alta_usuario(p_correo text, p_clave text) returns uuid language sql as $$ select gen_random_uuid() $$;
insert into public.eu_ajustes (id, datos) values ('eu', '{"registroAbierto": true}');
insert into public.eu_creadores (nombre, codigo) values ('María', 'MARIA10'), ('Viejo', 'VIEJO5');
update public.eu_creadores set activo = false where codigo = 'VIEJO5';
`;

let db;
async function base() {
  if (db) return db;
  // Otras pruebas (paises, unidades) ponen globalThis.window para cargar código de la página; PGlite lo ve
  // y se cree en un navegador. Mientras arranca se esconde y después se devuelve tal cual estaba.
  const ventana = Object.getOwnPropertyDescriptor(globalThis, "window");
  delete globalThis.window;
  try {
    const { PGlite } = await import("@electric-sql/pglite");
    db = new PGlite();
    await db.waitReady;
  } finally {
    if (ventana) Object.defineProperty(globalThis, "window", ventana);
  }
  await db.exec(BASE);
  await db.exec(funcionRegistro().sql);
  return db;
}

async function registrar(...args) {
  const d = await base();
  const marcas = args.map((_, i) => "$" + (i + 1)).join(", ");
  const r = await d.query("select public.eu_registrarse(" + marcas + ") as r", args);
  return r.rows[0].r;
}
async function cuenta(usuario) {
  const d = await base();
  const r = await d.query("select c.* from public.eu_cuentas c join public.eu_sitios s on s.id = c.sitio_id where s.slug = $1", [usuario]);
  return r.rows[0];
}
async function falla(promesa, texto) {
  try { await promesa; } catch (e) { afirmar(String(e.message).includes(texto), "error esperado «" + texto + "», salió: " + e.message); return; }
  throw new Error("debió fallar con «" + texto + "» y se registró");
}

module.exports = [
  {
    nombre: "Registro sin código de creador (vacío, con espacios o sin enviarlo) crea la cuenta de prueba",
    async fn() {
      const r = await registrar("taller-uno", "clave-segura-1", "Taller Uno", "repuestos", "0414 111 2233", null, "", "VE", null);
      igual(r.usuario, "taller-uno", "usuario");
      igual(r.dias, 15, "días de prueba");
      const c = await cuenta("taller-uno");
      igual(c.plan, "prueba", "plan"); igual(c.origen, "registro", "origen");
      igual(c.creador_id, null, "sin creador"); igual(c.creador_codigo, null, "sin código");
      await registrar("taller-dos", "clave-segura-2", "Taller Dos", "farmacia", "04142223344", null, "   ", "VE", null);
      igual((await cuenta("taller-dos")).creador_codigo, null, "código con solo espacios cuenta como vacío");
      await registrar("taller-tres", "clave-segura-3", "Taller Tres", "restaurante", "04143334455");
      igual((await cuenta("taller-tres")).plan, "prueba", "sin enviar código ni país");
    },
  },
  {
    nombre: "Registro con código de creador: lo guarda en mayúsculas; un código que no existe o inactivo se rechaza",
    async fn() {
      await registrar("repuestos-maria", "clave-segura-4", "Repuestos de María", "repuestos", "04144445566", "María", " maria10 ", "VE", null);
      const c = await cuenta("repuestos-maria");
      igual(c.creador_codigo, "MARIA10", "código guardado");
      afirmar(c.creador_id, "con el id del creador");
      await falla(registrar("otro-taller", "clave-segura-5", "Otro Taller", "repuestos", "04145556677", null, "NOEXISTE", "VE", null), "Ese código de creador no existe");
      await falla(registrar("otro-taller", "clave-segura-5", "Otro Taller", "repuestos", "04145556677", null, "viejo5", "VE", null), "Ese código de creador no existe");
      igual(await cuenta("otro-taller"), undefined, "no quedó nada a medias");
    },
  },
  {
    nombre: "Registro: usuario o WhatsApp repetidos y datos incompletos dan el mensaje claro",
    async fn() {
      await falla(registrar("taller-uno", "clave-segura-6", "Copia", "repuestos", "04146667788"), "Ese usuario ya está en uso");
      await falla(registrar("taller-nuevo", "clave-segura-6", "Copia", "repuestos", "0414-111-2233"), "Ya hay una cuenta con ese WhatsApp");
      await falla(registrar("taller-nuevo", "clave-segura-6", "Copia", "repuestos", "0414"), "Escribe tu WhatsApp completo");
      await falla(registrar("taller-nuevo", "clave-segura-6", "Copia", "inventada", "04146667788"), "Elige una plantilla");
      await falla(registrar("Taller Nuevo", "clave-segura-6", "Copia", "repuestos", "04146667788"), "Elige un usuario");
    },
  },
];
