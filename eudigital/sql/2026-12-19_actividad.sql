-- Actividad de los clientes para el administrador: cuándo abrió cada dueño su panel por última vez
-- (también con la sesión ya abierta en el teléfono, no solo al escribir la contraseña) y las visitas de
-- cada página: hoy, últimos 7 días y en total.

-- La última vez que el dueño abrió su panel. El panel la anota al abrir (como mucho una vez cada 10 minutos).
create table if not exists public.eu_actividad (
  dueno uuid primary key references auth.users (id) on delete cascade,
  ultimo_panel timestamptz not null default now()
);
alter table public.eu_actividad enable row level security;
-- Nadie la lee ni la escribe directo: solo las dos funciones de abajo
revoke all on public.eu_actividad from public, anon, authenticated;

create or replace function public.eu_marcar_panel()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  -- Las cuentas de Tiendo no cuentan como clientes
  if exists (select 1 from public.eu_admins a where a.user_id = auth.uid()) then return; end if;
  if not exists (select 1 from public.eu_sitios s where s.dueno = auth.uid()) then return; end if;
  insert into public.eu_actividad (dueno, ultimo_panel) values (auth.uid(), now())
  on conflict (dueno) do update set ultimo_panel = now()
    where public.eu_actividad.ultimo_panel < now() - interval '10 minutes';
end $$;
revoke all on function public.eu_marcar_panel() from public, anon;
grant execute on function public.eu_marcar_panel() to authenticated;

-- Para el administrador: por cada página, su última entrada al panel y sus visitas
create or replace function public.eu_admin_actividad()
returns table (sitio_id uuid, ultimo_panel timestamptz, visitas_hoy integer, visitas_7 integer, visitas_total integer)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.eu_es_admin() then raise exception 'Solo para Tiendo' using errcode = '42501'; end if;
  return query
  select s.id,
    greatest(a.ultimo_panel, u.last_sign_in_at),
    coalesce((select sum(v.visitas) from public.eu_visitas v where v.sitio_id = s.id
               and v.dia = (now() at time zone eu_priv.zona_sitio(s.id))::date), 0)::integer,
    coalesce((select sum(v.visitas) from public.eu_visitas v where v.sitio_id = s.id
               and v.dia > (now() at time zone eu_priv.zona_sitio(s.id))::date - 7), 0)::integer,
    coalesce((select sum(v.visitas) from public.eu_visitas v where v.sitio_id = s.id), 0)::integer
  from public.eu_sitios s
  left join public.eu_actividad a on a.dueno = s.dueno
  left join auth.users u on u.id = s.dueno;
end $$;
revoke all on function public.eu_admin_actividad() from public, anon;
grant execute on function public.eu_admin_actividad() to authenticated;
