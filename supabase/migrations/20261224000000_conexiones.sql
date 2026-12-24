-- Panel de administración: cuándo se conecta cada usuario y cuándo hace cambios.
-- El administrador ve quién, qué sección y a qué hora; nunca el detalle (puede llevar nombres de pacientes).

-- ---------- Conexiones: una fila por visita (se cierra tras 30 minutos sin señal) ----------
create table if not exists public.user_visits (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  device text not null default '' check (device in ('', 'telefono', 'computadora')),
  started_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
create index if not exists user_visits_user_idx on public.user_visits (user_id, last_seen desc);
create index if not exists user_visits_clinic_idx on public.user_visits (clinic_id, started_at desc);
alter table public.user_visits enable row level security; -- sin políticas: solo las funciones de abajo la usan
revoke all on public.user_visits from anon, authenticated;

-- La app la llama al abrir y cada pocos minutos mientras está en pantalla.
create or replace function public.mark_visit(p_device text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_clinic uuid;
  v_device text := case when p_device in ('telefono', 'computadora') then p_device else '' end;
  v_id bigint;
  v_seen timestamptz;
begin
  -- El candado evita dos visitas a la vez si la persona abre dos pestañas.
  select clinic_id into v_clinic from public.profiles where id = v_uid and active for update;
  if v_clinic is null then return; end if;
  select id, last_seen into v_id, v_seen from public.user_visits
    where user_id = v_uid and device = v_device and last_seen > now() - interval '30 minutes'
    order by last_seen desc limit 1;
  if v_id is null then
    insert into public.user_visits (user_id, clinic_id, device) values (v_uid, v_clinic, v_device);
    delete from public.user_visits where user_id = v_uid and last_seen < now() - interval '180 days';
  elsif v_seen < now() - interval '1 minute' then
    update public.user_visits set last_seen = now() where id = v_id;
  end if;
end;
$$;

-- ---------- Resumen por usuario ----------
create or replace function public.admin_usage()
returns table (user_id uuid, last_seen timestamptz, online boolean, visits_30d int, last_change timestamptz, changes_7d int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'Solo el administrador puede ver esto.' using errcode = '42501'; end if;
  return query
  select p.id,
    -- Antes de existir este registro, la última conexión sale de la sesión y de los cambios.
    greatest(v.seen, s.seen, u.last_sign_in_at, a.last_at),
    coalesce(v.seen > now() - interval '6 minutes', false),
    coalesce(v.n, 0)::int, a.last_at, coalesce(a.n7, 0)::int
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join lateral (select max(x.last_seen) seen, count(*) filter (where x.started_at > now() - interval '30 days') n
    from public.user_visits x where x.user_id = p.id) v on true
  left join lateral (select max(coalesce(x.refreshed_at at time zone 'utc', x.created_at)) seen
    from auth.sessions x where x.user_id = p.id) s on true
  left join lateral (select max(r.updated_at) last_at, count(*) filter (where r.updated_at > now() - interval '7 days') n7
    from public.records r where r.clinic_id = p.clinic_id and r.collection = 'activity' and r.updated_by = p.id) a on true;
end;
$$;

-- ---------- Historial: conexiones y cambios, lo más nuevo primero ----------
create or replace function public.admin_activity(p_clinic uuid default null, p_limit int default 400)
returns table (kind text, at timestamptz, until timestamptz, clinic_id uuid, user_id uuid, action text, module text, device text)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_limit int := least(greatest(coalesce(p_limit, 400), 1), 1000);
begin
  if not public.is_platform_admin() then raise exception 'Solo el administrador puede ver esto.' using errcode = '42501'; end if;
  return query
  select * from (
    (select 'conexion'::text, v.started_at, v.last_seen, v.clinic_id, v.user_id, ''::text, ''::text, v.device
      from public.user_visits v where p_clinic is null or v.clinic_id = p_clinic
      order by v.started_at desc limit v_limit)
    union all
    (select 'cambio'::text, r.updated_at, r.updated_at, r.clinic_id, r.updated_by,
        left(coalesce(r.data->>'action', ''), 20), left(coalesce(r.data->>'module', ''), 40), ''::text
      from public.records r where r.collection = 'activity' and (p_clinic is null or r.clinic_id = p_clinic)
      order by r.updated_at desc limit v_limit)
  ) x order by 2 desc limit v_limit;
end;
$$;

revoke execute on function public.mark_visit(text), public.admin_usage(), public.admin_activity(uuid, int) from public, anon;
grant execute on function public.mark_visit(text), public.admin_usage(), public.admin_activity(uuid, int) to authenticated;
