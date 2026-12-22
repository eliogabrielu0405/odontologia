/* Páginas del plan Pro de Sonrisas: la base (en PGlite), la función eu-sonrisas con un Deno y un Sonrisas de
   mentira, el panel que abre con el pase, y la página que sale con los datos del consultorio. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const { RAIZ, contexto, supabase, errores, sesionAdmin, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");
const { nuevaBase, funcionSql, leerSql } = require("./lib/postgres");

const CLINICA = "11111111-1111-4111-8111-111111111111", OTRA = "22222222-2222-4222-8222-222222222222";
const CLAVE = "clave-de-la-clinica-1234567890", PASE = "p".repeat(43);

/* ---------- La base ---------- */
const BASE = `
create role anon; create role authenticated; create role service_role;
create schema auth; create schema eu_priv; create schema extensions; create schema cron;
create function extensions.gen_random_bytes(n int) returns bytea language sql as $$ select decode(repeat('ab', n), 'hex') $$;
create table cron.job (jobname text);
create function cron.unschedule(n text) returns boolean language sql as $$ select true $$;
create function cron.schedule(n text, c text, s text) returns bigint language sql as $$ select 1::bigint $$;
create table auth.users (id uuid primary key default gen_random_uuid(), email text unique);
create function eu_priv.alta_usuario(p_email text, p_clave text) returns uuid language sql as $$ insert into auth.users (email) values (p_email) returning id $$;
create table public.eu_sitios (id uuid primary key default gen_random_uuid(), slug text not null unique, nombre text not null, plantilla text not null,
  estado text not null default 'activo', contenido jsonb not null default '{}', dueno uuid);
create table public.eu_cuentas (sitio_id uuid primary key references public.eu_sitios(id) on delete cascade, precio_mensual numeric, vence date, contacto text, telefono text,
  plan text, ciclo text, origen text not null default 'admin' check (origen in ('admin', 'registro')));
insert into public.eu_sitios (slug, nombre, plantilla) values ('ocupada', 'Ocupada', 'pizzeria');
`;
let db;
async function base() {
  if (db) return db;
  db = await nuevaBase();
  await db.exec(BASE);
  await db.exec(funcionSql("eu_priv.usuario_valido"));
  await db.exec(funcionSql("eu_priv.tel"));
  await db.exec(leerSql("2026-12-22_sonrisas.sql"));
  return db;
}
const q = async (sql, p) => (await (await base()).query(sql, p || [])).rows;
const entrarBase = async (clinica, usuario, hasta) => (await q("select public.eu_sonrisas_entrar($1, $2, $3, $4, 'Clínica Sonrisa', '0414-1112233', '{\"negocio\": {}}') r", [clinica, CLAVE, hasta, usuario]))[0].r;
const falla = async (fn) => { try { await fn(); } catch (e) { return e.message; } return ""; };
const estado = async () => (await q("select s.estado, r.pausada from eu_priv.sonrisas r join public.eu_sitios s on s.id = r.sitio_id where clinica = $1", [CLINICA]))[0];
const poner = (activa, hasta) => q("select public.eu_sonrisas_estado($1, $2, $3)", [CLINICA, activa, hasta]);

async function pruebaBase() {
  afirmar(/en uso/.test(await falla(() => entrarBase(CLINICA, "ocupada", "2027-05-01"))), "una dirección ocupada no se pisa");
  afirmar(/no se puede usar/.test(await falla(() => entrarBase(CLINICA, "admin", "2027-05-01"))), "una dirección reservada no se usa");
  const r = await entrarBase(CLINICA, "clinica-sonrisa", "2027-05-01");
  igual([r.usuario, r.correo, r.nueva], ["clinica-sonrisa", "clinica-sonrisa@clientes.eudigital.invalid", true], "crea la página");
  const c = (await q("select c.plan, c.origen, c.precio_mensual::int as precio, c.vence::text, s.plantilla, s.dueno is not null as dueno from public.eu_cuentas c join public.eu_sitios s on s.id = c.sitio_id where s.slug = 'clinica-sonrisa'"))[0];
  igual(c, { plan: "basico", origen: "sonrisas", precio: 0, vence: "2027-05-01", plantilla: "consultorio", dueno: true }, "la cuenta");
  await q("update public.eu_sitios set contenido = '{\"mio\": 1}' where slug = 'clinica-sonrisa'");
  const r2 = await entrarBase(CLINICA, "otra-direccion", "2027-06-01");
  igual([r2.usuario, r2.nueva], ["clinica-sonrisa", false], "la segunda vez abre la misma");
  igual((await q("select contenido from public.eu_sitios where slug = 'clinica-sonrisa'"))[0].contenido, { mio: 1 }, "volver a entrar no toca lo editado");
  igual((await q("select count(*)::int n from eu_priv.sonrisas"))[0].n, 1, "una página por clínica");
}
async function pruebaPausas() {
  await poner(false, "2027-06-01"); igual(await estado(), { estado: "suspendido", pausada: true }, "sin plan se pausa");
  await poner(false, "2027-06-01"); igual(await estado(), { estado: "suspendido", pausada: true }, "avisar dos veces no cambia nada");
  await poner(true, "2027-08-01"); igual(await estado(), { estado: "activo", pausada: false }, "al renovar vuelve sola");
  await q("update public.eu_sitios set estado = 'suspendido' where slug = 'clinica-sonrisa'");
  await poner(true, "2027-08-01"); igual(await estado(), { estado: "suspendido", pausada: false }, "la que suspendió Tiendo no se reactiva sola");
  await q("update public.eu_sitios set estado = 'activo' where slug = 'clinica-sonrisa'");
  igual((await q("select eu_priv.sonrisas_vencidas() n"))[0].n, 0, "al día no se pausa");
  igual((await q("select * from public.eu_sonrisas_revisar()")).length, 0, "nada por revisar");
  await q("update public.eu_cuentas set vence = '2020-01-01' where origen = 'sonrisas'");
  igual((await q("select eu_priv.sonrisas_vencidas() n"))[0].n, 1, "la vencida se pausa en la noche");
  igual(await estado(), { estado: "suspendido", pausada: true }, "y queda lista para volver");
  await q("update eu_priv.sonrisas set revisado = now() - interval '7 hours'");
  igual((await q("select clave from public.eu_sonrisas_revisar()")).map((x) => x.clave), [CLAVE], "la de pausa se revisa cada día");
  igual((await q("select * from public.eu_sonrisas_revisar($1)", [OTRA])).length, 0, "una clínica sin página no hace nada");
  for (const rol of ["anon", "authenticated"]) for (const f of ["eu_sonrisas_entrar(uuid,text,date,text,text,text,jsonb)", "eu_sonrisas_revisar(uuid)", "eu_sonrisas_estado(uuid,boolean,date)"]) {
    igual((await q("select has_function_privilege($1, 'public.' || $2, 'execute') p", [rol, f]))[0].p, false, rol + " no llama a " + f);
  }
}

/* ---------- La función ---------- */
const CANJE = {
  clinica: CLINICA, clave: CLAVE, slug: "clinica-sonrisa", hasta: "2027-05-01", nombre: "Clínica Sonrisa", telefono: "0414-111.22.33", direccion: "Av. Bolívar, Valencia",
  tratamientos: [
    { id: "t1", nombre: "Limpieza y profilaxis", categoria: "Prevención", duracion: 45, descripcion: "", precio: 25 },
    { id: "t2", nombre: "Implante dental", categoria: "Implantes", duracion: 120, descripcion: "Titanio", precio: 600 },
    { id: "t3", nombre: "Sin precio todavía", categoria: "Cirugía", duracion: 30, descripcion: "", precio: 0 },
  ],
  doctores: [{ nombre: "Ana Pérez", especialidad: "Ortodoncia" }], horario: { abre: "08:30", cierra: "16:00", dias: "Lunes a sábado", cita: 30 },
};
async function conFuncion(op, fn) {
  const original = globalThis.fetch;
  const tmp = path.join(os.tmpdir(), "eu-sonrisas-" + process.pid + "-" + Date.now() + ".mjs");
  fs.writeFileSync(tmp, fs.readFileSync(path.join(RAIZ, "supabase", "functions", "eu-sonrisas", "index.ts"), "utf8"));
  globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: "https://sb.prueba", SUPABASE_SERVICE_ROLE_KEY: "servicio", SUPABASE_ANON_KEY: "anon" })[k] || "" }, serve: () => {} };
  const S = Object.assign({ pedidos: [] }, op);
  const json = (o, status) => new Response(o === undefined ? "" : JSON.stringify(o), { status: status || 200 });
  globalThis.fetch = async (url, o) => {
    url = String(url);
    const c = JSON.parse(o.body);
    S.pedidos.push([url.replace(/^https:\/\/[^/]+/, ""), c, o.headers.Authorization]);
    if (url.includes("/sonrisas-api")) {
      if (S.caida) throw new TypeError("fetch failed");
      if (c.action === "pagina_canje") return c.pase === PASE ? json(CANJE) : json({ error: "El pase venció. Vuelve a abrir tu página desde Sonrisas." }, 410);
      if (c.action === "pagina_estado") return json({ activa: false, hasta: "2026-12-01" });
      return json({ ok: true });
    }
    if (url.endsWith("/rpc/eu_sonrisas_entrar")) return S.ocupada ? json({ code: "P0001", message: "Esa dirección ya está en uso. Elige otra en Sonrisas." }, 400) : json({ usuario: "clinica-sonrisa", correo: "clinica-sonrisa@clientes.eudigital.invalid", nueva: true });
    if (url.endsWith("/rpc/eu_sonrisas_revisar")) return json([{ clinica: CLINICA, clave: CLAVE }]);
    if (url.endsWith("/rpc/eu_sonrisas_estado")) return json(undefined);
    if (url.endsWith("/admin/generate_link")) return json({ hashed_token: "huella", id: "u1" });
    if (url.endsWith("/auth/v1/verify")) return json({ access_token: "a", refresh_token: "r", expires_in: 3600, user: { id: "u1", email: "x@y", otra: "cosa" } });
    throw new Error("dirección inesperada: " + url);
  };
  try {
    const mod = await import(pathToFileURL(tmp).href);
    const pedir = async (cuerpo) => { const r = await mod.atender(new Request("https://f/", { method: "POST", body: JSON.stringify(cuerpo) })); return { status: r.status, cuerpo: await r.json() }; };
    await fn(pedir, S, mod);
  } finally { globalThis.fetch = original; delete globalThis.Deno; fs.rmSync(tmp, { force: true }); }
}
async function pruebaFuncion() {
  await conFuncion({}, async (pedir, S) => {
    const r = await pedir({ accion: "entrar", pase: PASE });
    igual([r.status, r.cuerpo.usuario, r.cuerpo.nueva, r.cuerpo.sesion.refresh_token, r.cuerpo.sesion.user], [200, "clinica-sonrisa", true, "r", { id: "u1", email: "x@y" }], "entra");
    afirmar(!JSON.stringify(r.cuerpo).includes(CLAVE), "la clave de la clínica no llega al navegador");
    const enlace = S.pedidos.find((p) => p[0].endsWith("generate_link")), verificar = S.pedidos.find((p) => p[0].endsWith("/verify"));
    igual([enlace[2], verificar[2], verificar[1]], ["Bearer servicio", "Bearer anon", { type: "magiclink", token_hash: "huella" }], "la sesión");
    igual(S.pedidos[S.pedidos.length - 1][1], { action: "pagina_lista", clinica: CLINICA, clave: CLAVE, slug: "clinica-sonrisa" }, "Sonrisas se entera de la dirección");
    igual((await pedir({ accion: "entrar", pase: "x".repeat(43) })), { status: 410, cuerpo: { message: "El pase venció. Vuelve a abrir tu página desde Sonrisas." } }, "pase vencido");
    igual((await pedir({ accion: "entrar", pase: "corto" })).status, 400, "pase mal escrito");
    S.pedidos.length = 0;
    igual((await pedir({ accion: "estado", clinica: CLINICA })).cuerpo, { ok: true, revisadas: 1 }, "se pone al día");
    igual(S.pedidos.map((p) => p[1]), [{ p_clinica: CLINICA }, { action: "pagina_estado", clinica: CLINICA, clave: CLAVE }, { p_clinica: CLINICA, p_activa: false, p_hasta: "2026-12-01" }], "le pregunta a Sonrisas");
    igual((await pedir({ accion: "estado", clinica: "nada" })).status, 400, "clínica no válida");
  });
  await conFuncion({ caida: true }, async (pedir, S) => {
    igual((await pedir({ accion: "repasar" })).cuerpo.revisadas, 0, "sin Sonrisas no se revisa nada");
    afirmar(!S.pedidos.some((p) => p[0].endsWith("eu_sonrisas_estado")), "y no se pausa a nadie");
    igual((await pedir({ accion: "entrar", pase: PASE })).status, 502, "avisa que no hay conexión");
  });
  await conFuncion({ ocupada: true }, async (pedir) => {
    igual(await pedir({ accion: "entrar", pase: PASE }), { status: 409, cuerpo: { message: "Esa dirección ya está en uso. Elige otra en Sonrisas." } }, "dirección ocupada");
  });
}
let contenido;
async function pruebaContenido() {
  await conFuncion({}, async (_p, _s, mod) => {
    const d = mod.diasDe;
    igual([d("Lunes a viernes"), d("Lun a Sáb"), d("lunes, miércoles y viernes"), d("Todos los días"), d(""), d("Lunes a jueves y sábado"), d("Lun-Vie")],
      [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [1, 3, 5], [0, 1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5], [1, 2, 3, 4, 6], [1, 2, 3, 4, 5]], "los días");
    const c = contenido = mod.contenidoDe(CANJE);
    igual([c.negocio.whatsapp, c.negocio.horario[1], c.negocio.horario[6], c.negocio.horario[0]], ["584141112233", ["08:30", "16:00"], ["08:30", "16:00"], null], "el negocio");
    igual(c.catalogo.productos.map((p) => [p.nombre, p.precio, p.icono]), [["Limpieza y profilaxis", 25, "limpieza"], ["Implante dental", 600, "implante"]], "sin precio no sale");
    igual(c.catalogo.categorias.map((k) => k.nombre), ["Prevención", "Implantes"], "solo las categorías que se usan");
    const wa = (telefono) => mod.contenidoDe({ telefono }).negocio.whatsapp;
    igual(["0212-555-1234", "+58 414 1112233", "4141112233", "+57 300 123 4567", "+582125551234", ""].map(wa), ["", "584141112233", "584141112233", "573001234567", "", ""], "un fijo no es WhatsApp");
    igual([c.opiniones, c.portada.datos, c.equipo.doctores[0].credenciales], [[], [], ""], "nada inventado");
    igual(mod.contenidoDe({}).catalogo, { categorias: [], productos: [] }, "una clínica vacía no falla");
  });
}

/* ---------- El panel ---------- */
const cuenta = (extra) => Object.assign({ sitio_id: "s1", plan: "basico", ciclo: "mensual", precio_mensual: 0, origen: "sonrisas", vence: "2027-12-15" }, extra);
async function abrirPanel(base, op) {
  const ctx = await contexto(op.ctx);
  const llamadas = [];
  await supabase(ctx, (r) => {
    if (r.url.includes("/functions/v1/eu-sonrisas")) {
      llamadas.push({ cuerpo: r.cuerpo, auth: r.req.headers().authorization });
      return op.falla ? { status: 410, body: { message: op.falla } } : { body: { sesion: { access_token: "a", refresh_token: "r", expires_in: 3600, user: { id: "u1", email: "x" } }, usuario: "prueba", nueva: true } };
    }
    if (r.url.includes("eu_cuentas")) return { body: [cuenta(op.cuenta)] };
    if (r.url.includes("eu_sitios") && op.suspendida && !r.url.includes("select=contenido")) { const b = basePanel(r, "consultorio"); b.body[0].estado = "suspendido"; return b; }
    return basePanel(r, "consultorio", { contenido });
  });
  const p = await ctx.newPage(), err = errores(p);
  await p.goto(base + "/panel/#sonrisas=" + PASE);
  return { ctx, p, err, llamadas };
}
async function pruebaPanel(base) {
  if (!contenido) await pruebaContenido();
  const { ctx, p, err, llamadas } = await abrirPanel(base, { ctx: { escritorio: true } });
  await p.waitForSelector(".guia-lista, .pnl-titulo, .guia");
  igual(llamadas.length, 1, "canjea el pase una vez"); igual(llamadas[0].cuerpo, { accion: "entrar", pase: PASE }, "el pase");
  afirmar(!p.url().includes(PASE), "el pase no queda en la dirección");
  igual(await p.evaluate(() => localStorage.getItem("eu:panel:sonrisas")), "1", "recuerda de dónde viene");
  await p.goto(base + "/panel/#suscripcion"); await p.reload();
  await p.waitForSelector(".talon-monto");
  const t = await p.innerText("body");
  afirmar(t.includes("Pro de Sonrisas") && t.includes("Ver mi plan en Sonrisas"), "la suscripción es la de Sonrisas");
  for (const no of ["Cómo pagar", "Contraseña nueva", "Código para recuperar", "Mis páginas"]) afirmar(!t.includes(no), "no se ve «" + no + "»");
  sinErrores(err, "el panel");
  await p.evaluate(() => localStorage.removeItem("eu:panel")); await p.reload();
  await p.waitForSelector("text=Abre tu página desde Sonrisas");
  igual(await p.locator("#clave").count(), 0, "sin sesión no pide contraseña");
  await p.click("text=con usuario y contraseña");
  await p.waitForSelector("#clave");
  await ctx.close();
}
async function pruebaPanelFallas(base) {
  if (!contenido) await pruebaContenido();
  let a = await abrirPanel(base, { falla: "El pase venció. Vuelve a abrir tu página desde Sonrisas." });
  await a.p.waitForSelector("text=El pase venció");
  igual(await a.p.getAttribute("a.btn-ancho", "href"), "https://sonrisas.tiendo.store/#pagina-web", "manda a Sonrisas");
  await a.ctx.close();
  a = await abrirPanel(base, { suspendida: true, cuenta: { vence: "2026-01-01" } });
  await a.p.waitForSelector(".banda.rojo, .guia");
  await a.p.goto(base + "/panel/#pedidos-recibidos"); await a.p.reload();
  await a.p.waitForSelector("text=Renovar en Sonrisas");
  afirmar(!(await a.p.innerText("body")).includes("Ver cómo pagar"), "no manda a pagar a Tiendo");
  sinErrores(a.err, "el panel en pausa");
  await a.ctx.close();
}

/* ---------- La página ---------- */
async function pruebaPagina(base) {
  if (!contenido) await pruebaContenido();
  for (const c of [contenido, Object.assign({}, contenido, { catalogo: { categorias: [], productos: [] }, equipo: { doctores: [] } })]) {
    const ctx = await contexto();
    await supabase(ctx, ({ url }) => (/eu_sitio|sitio/.test(url) ? { body: [{ id: "s1", slug: "clinica-sonrisa", nombre: "Clínica Sonrisa", plantilla: "consultorio", estado: "activo", contenido: c }] } : { body: [] }));
    const p = await ctx.newPage(), err = errores(p);
    await p.goto(base + "/t/consultorio/?n=clinica-sonrisa");
    await p.waitForSelector("#lista-trat > *");
    const t = await p.innerText("body");
    afirmar(t.includes("Clínica Sonrisa"), "el nombre");
    for (const no of ["12 años", "20%", "descuento"]) afirmar(!t.includes(no), "no promete «" + no + "»");
    afirmar(!(await p.locator("#opiniones").isVisible()), "sin opiniones inventadas");
    sinErrores(err, "la página");
    await ctx.close();
  }
}

/* ---------- El administrador ---------- */
async function pruebaAdmin(base) {
  const ctx = await contexto({ escritorio: true });
  await supabase(ctx, ({ url }) => {
    if (url.includes("/rpc/eu_es_admin")) return { body: true };
    if (url.includes("eu_sitios")) return { body: [{ id: "s1", slug: "clinica-sonrisa", nombre: "Clínica Sonrisa", plantilla: "consultorio", estado: "activo", creado: new Date().toISOString(), actualizado: new Date().toISOString() }] };
    if (url.includes("eu_cuentas")) return { body: [cuenta({ vence: "2027-12-15", telefono: "584141112233" })] };
    return { body: [] };
  });
  const p = await ctx.newPage(), err = errores(p);
  await sesionAdmin(p);
  await p.goto(base + "/admin/");
  await p.waitForSelector("text=Lo que suman los planes pagos activos");
  afirmar(/\$\s?0([.,]00)? al mes/.test(await p.innerText("body")), "no suma a los ingresos de Tiendo");
  await p.click("nav >> text=Clientes");
  await p.click(".ficha");
  await p.waitForSelector("dialog[open]");
  const t = await p.innerText("dialog[open]");
  afirmar(t.includes("se cobra, se renueva y se pausa desde allá"), "explica de dónde es");
  for (const no of ["Recordarle el pago", "Registrar un pago", "Nueva contraseña"]) afirmar(!t.includes(no + " "), "no ofrece «" + no + "»");
  sinErrores(err, "el administrador");
  await ctx.close();
}

module.exports = [
  { nombre: "la base crea una página por clínica y la abre después", fn: pruebaBase },
  { nombre: "la base pausa y reactiva según el plan", fn: pruebaPausas },
  { nombre: "la función canjea el pase y abre la sesión", fn: pruebaFuncion },
  { nombre: "la página nace con los datos del consultorio y nada inventado", fn: pruebaContenido },
  { nombre: "el panel abre con el pase, sin planes ni contraseña", fn: pruebaPanel },
  { nombre: "el panel manda a Sonrisas si el pase venció o el plan no está activo", fn: pruebaPanelFallas },
  { nombre: "la página se ve bien con y sin tratamientos", fn: pruebaPagina },
  { nombre: "el administrador no la cobra", fn: pruebaAdmin },
];
