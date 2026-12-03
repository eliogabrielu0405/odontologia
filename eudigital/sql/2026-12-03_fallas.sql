-- Registro automático de fallas: cuando algo se rompe en una página de un negocio, el panel, la
-- portada, el registro o el admin, core/fallas.js lo anota aquí (qué falló, dónde y en qué
-- navegador; sin datos personales). Las fallas iguales se agrupan y se cuentan. Solo el admin las ve.
-- Se borran 30 días después de la última vez que pasaron.

create table if not exists public.eu_fallas (
  id bigint generated always as identity primary key,
  firma text not null unique,
  donde text not null,
  plantilla text,
  sitio_id uuid references public.eu_sitios(id) on delete set null,
  mensaje text not null,
  detalle text,
  url text,
  navegador text,
  veces integer not null default 1,
  primera timestamptz not null default now(),
  ultima timestamptz not null default now()
);
create index if not exists eu_fallas_ultima on public.eu_fallas (ultima desc);
alter table public.eu_fallas enable row level security;
drop policy if exists eu_fallas_ver on public.eu_fallas;
create policy eu_fallas_ver on public.eu_fallas for select to authenticated using ((select public.eu_es_admin()));
drop policy if exists eu_fallas_borrar on public.eu_fallas;
create policy eu_fallas_borrar on public.eu_fallas for delete to authenticated using ((select public.eu_es_admin()));
revoke all on public.eu_fallas from anon, authenticated;
grant select, delete on public.eu_fallas to authenticated;

-- Conexiones que reportaron (tope por hora); se borran al día siguiente
create table if not exists eu_priv.fallas_envios (huella text not null, creado timestamptz not null default now());
create index if not exists fallas_envios_idx on eu_priv.fallas_envios (huella, creado);
revoke all on eu_priv.fallas_envios from public, anon, authenticated;

create or replace function public.eu_reportar_falla(
  p_donde text, p_mensaje text, p_detalle text default null, p_url text default null,
  p_plantilla text default null, p_sitio uuid default null, p_navegador text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_msj text := left(trim(regexp_replace(coalesce(p_mensaje, ''), '\s+', ' ', 'g')), 300);
  v_donde text := left(coalesce(nullif(trim(p_donde), ''), 'otro'), 20);
  v_cab jsonb; v_ip text; v_huella text;
begin
  if v_msj = '' then return; end if;
  begin
    v_cab := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then v_cab := null;
  end;
  v_ip := nullif(trim(coalesce(v_cab->>'cf-connecting-ip', v_cab->>'x-real-ip', split_part(coalesce(v_cab->>'x-forwarded-for', ''), ',', 1))), '');
  if v_ip is not null then
    v_huella := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex');
    delete from eu_priv.fallas_envios where creado < now() - interval '1 day';
    -- hasta 20 reportes por hora desde una misma conexión
    if (select count(*) from eu_priv.fallas_envios where huella = v_huella and creado > now() - interval '1 hour') >= 20 then return; end if;
    insert into eu_priv.fallas_envios (huella) values (v_huella);
  end if;
  insert into public.eu_fallas (firma, donde, plantilla, sitio_id, mensaje, detalle, url, navegador)
  values (
    -- la misma falla (mismo lugar del código) se agrupa aunque pase en muchos teléfonos
    md5(v_donde || '|' || coalesce(p_plantilla, '') || '|' || v_msj || '|' || coalesce(substring(coalesce(p_detalle, '') from '[a-zA-Z0-9_./-]+\.js:\d+'), '')),
    v_donde, left(p_plantilla, 30), (select id from public.eu_sitios where id = p_sitio), v_msj,
    left(p_detalle, 2000), left(p_url, 300), left(p_navegador, 120))
  on conflict (firma) do update
    set veces = public.eu_fallas.veces + 1, ultima = now(), url = excluded.url, navegador = excluded.navegador,
        sitio_id = coalesce(excluded.sitio_id, public.eu_fallas.sitio_id), detalle = coalesce(excluded.detalle, public.eu_fallas.detalle);
  delete from public.eu_fallas where ultima < now() - interval '30 days';
  -- tope de tamaño: como mucho 1000 fallas distintas guardadas
  delete from public.eu_fallas where id in (select id from public.eu_fallas order by ultima desc offset 1000);
end $$;
revoke all on function public.eu_reportar_falla(text, text, text, text, text, uuid, text) from public;
grant execute on function public.eu_reportar_falla(text, text, text, text, text, uuid, text) to anon, authenticated;
