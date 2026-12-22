-- Páginas del plan Pro de Sonrisas (la app para consultorios). El doctor entra al panel desde Sonrisas, sin usuario ni
-- contraseña, y su plan se paga allá: aquí la cuenta queda con origen 'sonrisas' y vence cuando vence en Sonrisas.
-- Todo lo escribe la función eu-sonrisas con su llave de servicio. Ver LEEME, «Páginas de Sonrisas».

-- 1. Origen nuevo ------------------------------------------------------------------------------------------
alter table public.eu_cuentas drop constraint if exists eu_cuentas_origen_check;
alter table public.eu_cuentas add constraint eu_cuentas_origen_check check (origen in ('admin', 'registro', 'sonrisas'));

-- 2. Qué página es de qué clínica --------------------------------------------------------------------------
create table if not exists eu_priv.sonrisas (
  clinica uuid primary key,
  sitio_id uuid not null unique references public.eu_sitios(id) on delete cascade,
  clave text not null,            -- con ella la función le pregunta a Sonrisas si el plan sigue activo
  pausada boolean not null default false, -- la suspendió el plan (y no Tiendo): solo esas se reactivan solas
  creado timestamptz not null default now(),
  revisado timestamptz not null default now()
);
alter table eu_priv.sonrisas enable row level security;
revoke all on eu_priv.sonrisas from public, anon, authenticated;

-- 3. Activar o pausar según el plan ------------------------------------------------------------------------
create or replace function eu_priv.sonrisas_poner(p_clinica uuid, p_activa boolean, p_hasta date)
returns void language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select r.sitio_id, r.pausada, s.estado into v
    from eu_priv.sonrisas r join public.eu_sitios s on s.id = r.sitio_id where r.clinica = p_clinica for update of r;
  if not found then return; end if;
  if p_hasta is not null then update public.eu_cuentas set vence = p_hasta where sitio_id = v.sitio_id; end if;
  if p_activa and v.pausada then
    update public.eu_sitios set estado = 'activo' where id = v.sitio_id;
  elsif not p_activa and v.estado = 'activo' then
    update public.eu_sitios set estado = 'suspendido' where id = v.sitio_id;
  end if;
  update eu_priv.sonrisas
     set revisado = now(), pausada = case when p_activa then false else pausada or v.estado = 'activo' end
   where clinica = p_clinica;
end $$;
revoke all on function eu_priv.sonrisas_poner(uuid, boolean, date) from public, anon, authenticated;

-- 4. Entrar: crea la página la primera vez ------------------------------------------------------------------
create or replace function public.eu_sonrisas_entrar(p_clinica uuid, p_clave text, p_hasta date, p_usuario text, p_nombre text, p_telefono text, p_contenido jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_slug text := lower(trim(coalesce(p_usuario, '')));
  v_nombre text := left(trim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g')), 80);
  v_uid uuid; v_sitio uuid; v_correo text; v_nuevo boolean := false;
begin
  if p_clinica is null or char_length(coalesce(p_clave, '')) < 20 or p_hasta is null then raise exception 'Faltan datos de la clínica'; end if;
  -- Dos toques seguidos en «Crear mi página» no crean dos
  perform pg_advisory_xact_lock(hashtextextended('eu_sonrisas:' || p_clinica::text, 0));
  select r.sitio_id, s.slug, s.dueno into v_sitio, v_slug, v_uid
    from eu_priv.sonrisas r join public.eu_sitios s on s.id = r.sitio_id where r.clinica = p_clinica;
  if v_sitio is null then
    v_nuevo := true;
    v_slug := lower(trim(coalesce(p_usuario, '')));
    if not eu_priv.usuario_valido(v_slug) then raise exception 'Esa dirección no se puede usar. Elige otra en Sonrisas.'; end if;
    if exists (select 1 from public.eu_sitios where slug = v_slug) then raise exception 'Esa dirección ya está en uso. Elige otra en Sonrisas.'; end if;
    -- Nadie conoce esta contraseña: se entra siempre desde Sonrisas
    v_uid := eu_priv.alta_usuario(v_slug || '@clientes.eudigital.invalid', encode(extensions.gen_random_bytes(24), 'hex'));
    insert into public.eu_sitios (slug, nombre, plantilla, contenido, dueno)
    values (v_slug, case when char_length(v_nombre) < 2 then 'Mi consultorio' else v_nombre end, 'consultorio', coalesce(p_contenido, '{}'::jsonb), v_uid)
    returning id into v_sitio;
    insert into public.eu_cuentas (sitio_id, precio_mensual, vence, contacto, telefono, plan, ciclo, origen)
    values (v_sitio, 0, p_hasta, null, nullif(eu_priv.tel(p_telefono), ''), 'basico', 'mensual', 'sonrisas');
    insert into eu_priv.sonrisas (clinica, sitio_id, clave) values (p_clinica, v_sitio, p_clave);
  else
    update eu_priv.sonrisas set clave = p_clave where clinica = p_clinica;
    perform eu_priv.sonrisas_poner(p_clinica, true, p_hasta);
  end if;
  select u.email into v_correo from auth.users u where u.id = v_uid;
  if v_correo is null then raise exception 'No encontramos la cuenta de esta página'; end if;
  return jsonb_build_object('usuario', v_slug, 'correo', v_correo, 'nueva', v_nuevo);
end $$;

-- 5. Mantenerse al día con Sonrisas ------------------------------------------------------------------------
-- Las que toca revisar: una clínica, o las que están por vencer o en pausa (como mucho cada 6 horas).
create or replace function public.eu_sonrisas_revisar(p_clinica uuid default null)
returns table (clinica uuid, clave text) language sql stable security definer set search_path = '' as $$
  select r.clinica, r.clave
    from eu_priv.sonrisas r join public.eu_cuentas c on c.sitio_id = r.sitio_id
   where case when p_clinica is not null then r.clinica = p_clinica
              else r.revisado < now() - interval '6 hours'
                   and (r.pausada or c.vence <= (now() at time zone 'America/Caracas')::date + 2) end
   order by r.revisado limit 50
$$;
create or replace function public.eu_sonrisas_estado(p_clinica uuid, p_activa boolean, p_hasta date)
returns void language sql security definer set search_path = '' as $$
  select eu_priv.sonrisas_poner(p_clinica, coalesce(p_activa, false), p_hasta)
$$;

revoke all on function public.eu_sonrisas_entrar(uuid, text, date, text, text, text, jsonb), public.eu_sonrisas_revisar(uuid),
  public.eu_sonrisas_estado(uuid, boolean, date) from public, anon, authenticated;
grant execute on function public.eu_sonrisas_entrar(uuid, text, date, text, text, text, jsonb), public.eu_sonrisas_revisar(uuid),
  public.eu_sonrisas_estado(uuid, boolean, date) to service_role;

-- Cada noche, por si Sonrisas no pudo avisar: las que ya vencieron se pausan (al renovar vuelven solas).
create or replace function eu_priv.sonrisas_vencidas()
returns integer language plpgsql security definer set search_path = '' as $$
declare v record; n int := 0;
begin
  for v in select r.clinica from eu_priv.sonrisas r join public.eu_cuentas c on c.sitio_id = r.sitio_id join public.eu_sitios s on s.id = r.sitio_id
            where s.estado = 'activo' and c.vence < (now() at time zone 'America/Caracas')::date loop
    perform eu_priv.sonrisas_poner(v.clinica, false, null);
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function eu_priv.sonrisas_vencidas() from public, anon, authenticated;
select cron.unschedule('eu-sonrisas-vencidas') where exists (select 1 from cron.job where jobname = 'eu-sonrisas-vencidas');
select cron.schedule('eu-sonrisas-vencidas', '40 5 * * *', $$select eu_priv.sonrisas_vencidas()$$);
