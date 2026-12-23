-- Novedades: la campanita del panel del dueño. Tiendo escribe en su administrador (sección Novedades) las
-- funciones nuevas y los premios que da, para todos, por plan, por plantilla o para un solo cliente; al dueño
-- le salen en la esquina de su panel, con el número de los que no ha leído.
-- Un premio puede sumar de verdad días a la cuenta o créditos de IA: se da una sola vez, al publicarlo, y
-- queda anotado a quién. Borrar el aviso después no quita lo que ya se dio.
-- Se puede correr más de una vez.

create table if not exists public.eu_novedades (
  id uuid primary key default gen_random_uuid(),
  tipo text not null default 'novedad' check (tipo in ('novedad', 'premio')),
  emoji text not null default '' check (length(emoji) <= 12),
  titulo text not null check (length(titulo) between 1 and 80),
  texto text not null default '' check (length(texto) <= 800),
  -- A dónde lleva el botón: el id de una sección del panel («sellos») o un enlace https. Vacío: sin botón.
  boton text not null default '' check (boton = '' or boton ~ '^[a-z][a-z-]{1,29}$' or (boton ~ '^https://[^\s]+$' and length(boton) <= 300)),
  -- Para quién: un cliente (sitio_id), unos planes, unas plantillas, o todos si los tres están vacíos
  sitio_id uuid references public.eu_sitios(id) on delete cascade,
  planes text[],
  plantillas text[],
  premio jsonb,      -- lo que se dio al publicarlo: {"dias": 15} o {"ia": {"texto": 20, …, "vale": 30}}; null = solo el aviso
  hasta date,        -- último día que se muestra; null = siempre
  publicado timestamptz not null default now()
);
create index if not exists eu_novedades_publicado on public.eu_novedades (publicado desc);

-- Lo de cada cuenta con cada aviso: si ya lo leyó y qué se le dio
create table if not exists public.eu_novedades_cuentas (
  novedad_id uuid not null references public.eu_novedades(id) on delete cascade,
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  visto timestamptz,
  premio jsonb,      -- {"dias": 15, "antes": "2026-12-28", "vence": "2027-01-12"} y/o {"ia": {…, "hasta": "2027-01-22"}}
  primary key (novedad_id, sitio_id)
);
create index if not exists eu_novedades_cuentas_sitio on public.eu_novedades_cuentas (sitio_id);

-- Todo pasa por las funciones de abajo: nadie toca las tablas directo
alter table public.eu_novedades enable row level security;
alter table public.eu_novedades_cuentas enable row level security;
revoke all on public.eu_novedades, public.eu_novedades_cuentas from public, anon, authenticated;

/* ---------- Ayudas ---------- */
create or replace function eu_priv.novedad_hoy() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'America/Caracas')::date $$;

-- ¿Le toca a esta cuenta (su página principal)? Por plantilla cuenta cualquiera de sus páginas.
create or replace function eu_priv.novedad_toca(p_cuenta uuid, p_sitio uuid, p_planes text[], p_plantillas text[])
returns boolean language sql stable security definer set search_path = '' as $$
  select case when p_sitio is not null then p_sitio = p_cuenta else
    (p_planes is null or coalesce((select c.plan from public.eu_cuentas c where c.sitio_id = p_cuenta), 'basico') = any (p_planes))
    and (p_plantillas is null or exists (select 1 from public.eu_sitios x where (x.id = p_cuenta or x.principal = p_cuenta) and x.plantilla = any (p_plantillas)))
  end
$$;

-- La cuenta del dueño que llama, a partir de cualquiera de sus páginas
create or replace function eu_priv.novedad_cuenta(p_sitio uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  select coalesce(s.principal, s.id) into v from public.eu_sitios s where s.id = p_sitio and s.dueno = (select auth.uid());
  if v is null then raise exception 'No tienes permiso para hacer eso.' using errcode = '42501'; end if;
  return v;
end $$;

-- Los avisos que ve una cuenta. Los premios y lo escrito para ella sola, solo si son suyos: quien se registra
-- después no ve un premio que no recibió. Las novedades de antes sí las ve, como ya leídas.
create or replace function eu_priv.novedades_de(p_cuenta uuid)
returns table (id uuid, nueva boolean, dado jsonb, publicado timestamptz)
language sql stable security definer set search_path = '' as $$
  select n.id, x.visto is null and n.publicado > s.creado, x.premio, n.publicado
    from public.eu_novedades n
    join public.eu_sitios s on s.id = p_cuenta
    left join public.eu_novedades_cuentas x on x.novedad_id = n.id and x.sitio_id = p_cuenta
   where (n.hasta is null or n.hasta >= eu_priv.novedad_hoy())
     and case when n.premio is not null then x.premio is not null
              else eu_priv.novedad_toca(p_cuenta, n.sitio_id, n.planes, n.plantillas) and (n.tipo = 'novedad' or n.publicado > s.creado) end
$$;

/* ---------- El panel del dueño ---------- */
create or replace function public.eu_novedades_mias(p_sitio uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := eu_priv.novedad_cuenta(p_sitio);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', n.id, 'tipo', n.tipo, 'emoji', n.emoji, 'titulo', n.titulo, 'texto', n.texto, 'boton', n.boton,
             'publicado', n.publicado, 'nueva', d.nueva, 'premio', d.dado) order by n.publicado desc, n.id)
      from (select * from eu_priv.novedades_de(v) z order by z.publicado desc, z.id limit 30) d
      join public.eu_novedades n on n.id = d.id), '[]'::jsonb);
end $$;

-- Abrió la campanita: las que vio quedan leídas
create or replace function public.eu_novedades_vistas(p_sitio uuid, p_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare v uuid := eu_priv.novedad_cuenta(p_sitio);
begin
  insert into public.eu_novedades_cuentas as x (novedad_id, sitio_id, visto)
  select d.id, v, now() from eu_priv.novedades_de(v) d where d.id = any (p_ids)
  on conflict (novedad_id, sitio_id) do update set visto = now() where x.visto is null;
end $$;

/* ---------- El administrador de Tiendo ---------- */
-- Todos los avisos, con a cuántas cuentas les llega y cuántas ya lo leyeron
create or replace function public.eu_novedades_admin() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform eu_priv.exigir_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(n) || jsonb_build_object(
        'alcance', case when n.premio is not null then (select count(*) from public.eu_novedades_cuentas x where x.novedad_id = n.id and x.premio is not null)
                        else (select count(*) from public.eu_sitios s where s.principal is null and eu_priv.novedad_toca(s.id, n.sitio_id, n.planes, n.plantillas)
                                and (n.tipo = 'novedad' or n.publicado > s.creado)) end,
        'vistas', (select count(*) from public.eu_novedades_cuentas x where x.novedad_id = n.id and x.visto is not null)) order by n.publicado desc, n.id)
      from (select * from public.eu_novedades z order by z.publicado desc, z.id limit 100) n), '[]'::jsonb);
end $$;

/* Publica un aviso o corrige uno ya publicado (el mismo p_id). El id lo pone el administrador al empezar a
   escribir: si la conexión falla y se toca «Publicar» dos veces, el premio se da una sola vez. Al corregir
   solo cambian los textos, el botón y hasta cuándo se ve: ni a quién le llega ni lo que se dio.
   p_dias: días que se suman a la fecha de corte (o a la prueba). No a las cuentas de Sonrisas ni a las que no
   tienen fecha. p_ia: {"texto": n, "menu": n, "colores": n, "foto": n, "vale": días que duran}.
   Un premio para varios es para las cuentas activas; a una suspendida se le da eligiéndola a ella. */
create or replace function public.eu_novedad_publicar(p_id uuid, p_tipo text, p_emoji text, p_titulo text, p_texto text, p_boton text,
  p_hasta date default null, p_sitio uuid default null, p_planes text[] default null, p_plantillas text[] default null, p_dias int default 0, p_ia jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_tipo text := case when p_tipo = 'premio' then 'premio' else 'novedad' end;
  v_titulo text := left(trim(coalesce(p_titulo, '')), 80);
  v_texto text := left(trim(coalesce(p_texto, '')), 800);
  v_emoji text := left(trim(coalesce(p_emoji, '')), 12);
  v_boton text := trim(coalesce(p_boton, ''));
  v_planes text[] := nullif(p_planes, '{}'); v_plantillas text[] := nullif(p_plantillas, '{}');
  v_dias int := coalesce(p_dias, 0);
  v_txt int := coalesce((p_ia->>'texto')::int, 0); v_menu int := coalesce((p_ia->>'menu')::int, 0);
  v_col int := coalesce((p_ia->>'colores')::int, 0); v_foto int := coalesce((p_ia->>'foto')::int, 0);
  v_vale int := coalesce((p_ia->>'vale')::int, 30);
  v_hoy date := eu_priv.novedad_hoy();
  v_ia boolean; v_sitio uuid; v_premio jsonb; v_dado jsonb; v_vence date; v_n int := 0; r record;
begin
  perform eu_priv.exigir_admin();
  if p_id is null then raise exception 'Falta el aviso.' using errcode = '22023'; end if;
  if v_titulo = '' then raise exception 'Escribe el título.' using errcode = '22023'; end if;
  if v_boton <> '' and v_boton !~ '^[a-z][a-z-]{1,29}$' and (v_boton !~ '^https://[^\s]+$' or length(v_boton) > 300) then
    raise exception 'El enlace del botón debe empezar por https://' using errcode = '22023'; end if;

  -- Ya estaba publicado: se corrige
  update public.eu_novedades n set emoji = v_emoji, titulo = v_titulo, texto = v_texto, boton = v_boton, hasta = p_hasta where n.id = p_id;
  if found then return jsonb_build_object('nuevo', false); end if;

  if v_dias < 0 or v_dias > 365 then raise exception 'Los días van de 1 a 365.' using errcode = '22023'; end if;
  if least(v_txt, v_menu, v_col, v_foto) < 0 or v_txt > 1000 or greatest(v_menu, v_col, v_foto) > 100 then
    raise exception 'Revisa los créditos de IA: hasta 1000 textos y hasta 100 de lo demás.' using errcode = '22023'; end if;
  if v_vale < 1 or v_vale > 365 then raise exception 'Los créditos valen de 1 a 365 días.' using errcode = '22023'; end if;
  v_ia := v_txt + v_menu + v_col + v_foto > 0;
  if v_tipo <> 'premio' and (v_dias > 0 or v_ia) then raise exception 'Para regalar algo, el aviso tiene que ser un premio.' using errcode = '22023'; end if;
  if p_sitio is not null then
    select coalesce(s.principal, s.id) into v_sitio from public.eu_sitios s where s.id = p_sitio;
    if v_sitio is null then raise exception 'Ese cliente ya no existe.' using errcode = 'P0002'; end if;
    v_planes := null; v_plantillas := null;
  end if;
  v_premio := nullif(case when v_dias > 0 then jsonb_build_object('dias', v_dias) else '{}'::jsonb end
    || case when v_ia then jsonb_build_object('ia', jsonb_build_object('texto', v_txt, 'menu', v_menu, 'colores', v_col, 'foto', v_foto, 'vale', v_vale)) else '{}'::jsonb end, '{}'::jsonb);

  insert into public.eu_novedades (id, tipo, emoji, titulo, texto, boton, sitio_id, planes, plantillas, premio, hasta)
  values (p_id, v_tipo, v_emoji, v_titulo, v_texto, v_boton, v_sitio, v_planes, v_plantillas, v_premio, p_hasta)
  on conflict (id) do nothing;
  if not found then return jsonb_build_object('nuevo', false); end if; -- otro toque llegó primero
  if v_premio is null then return jsonb_build_object('nuevo', true, 'dados', 0); end if;

  for r in
    select c.sitio_id, c.vence, c.origen from public.eu_sitios s join public.eu_cuentas c on c.sitio_id = s.id
     where s.principal is null and (v_sitio is not null or s.estado = 'activo') and eu_priv.novedad_toca(s.id, v_sitio, v_planes, v_plantillas)
     order by c.sitio_id for update of c
  loop
    v_dado := '{}'::jsonb;
    if v_dias > 0 and r.vence is not null and r.origen <> 'sonrisas' then
      v_vence := greatest(r.vence, v_hoy) + v_dias;
      update public.eu_cuentas c set vence = v_vence where c.sitio_id = r.sitio_id;
      v_dado := v_dado || jsonb_build_object('dias', v_dias, 'antes', r.vence, 'vence', v_vence);
    end if;
    if v_ia then
      insert into public.eu_ia_regalos (sitio_id, texto, menu, colores, foto, hasta) values (r.sitio_id, v_txt, v_menu, v_col, v_foto, now() + make_interval(days => v_vale));
      v_dado := v_dado || jsonb_build_object('ia', (v_premio->'ia') || jsonb_build_object('hasta', v_hoy + v_vale));
    end if;
    if v_dado <> '{}'::jsonb then
      insert into public.eu_novedades_cuentas (novedad_id, sitio_id, premio) values (p_id, r.sitio_id, v_dado);
      v_n := v_n + 1;
    end if;
  end loop;
  if v_n = 0 then
    raise exception '%', case when v_sitio is not null then 'A ese cliente no se le pueden sumar días: no tiene fecha de corte o paga por Sonrisas.'
      else 'Ninguna cuenta activa entra en ese grupo: no se regaló nada.' end using errcode = '22023';
  end if;
  return jsonb_build_object('nuevo', true, 'dados', v_n);
end $$;

create or replace function public.eu_novedad_borrar(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform eu_priv.exigir_admin();
  delete from public.eu_novedades n where n.id = p_id;
end $$;

/* ---------- Permisos ---------- */
revoke all on function eu_priv.novedad_hoy(), eu_priv.novedad_toca(uuid, uuid, text[], text[]), eu_priv.novedad_cuenta(uuid), eu_priv.novedades_de(uuid) from public, anon, authenticated;
revoke all on function public.eu_novedades_mias(uuid), public.eu_novedades_vistas(uuid, uuid[]), public.eu_novedades_admin(),
  public.eu_novedad_publicar(uuid, text, text, text, text, text, date, uuid, text[], text[], int, jsonb), public.eu_novedad_borrar(uuid) from public, anon, authenticated;
grant execute on function public.eu_novedades_mias(uuid), public.eu_novedades_vistas(uuid, uuid[]), public.eu_novedades_admin(),
  public.eu_novedad_publicar(uuid, text, text, text, text, text, date, uuid, text[], text[], int, jsonb), public.eu_novedad_borrar(uuid) to authenticated;
