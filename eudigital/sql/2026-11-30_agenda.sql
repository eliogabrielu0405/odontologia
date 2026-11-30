-- Agenda de citas (plantillas Consultorio y Barbería).
-- La página aparta la hora con eu_reservar_cita (revisa en el momento que siga libre, con un candado por
-- página para que dos personas no tomen la misma) y pinta las horas ocupadas con eu_horas_ocupadas, que
-- no devuelve datos personales. El dueño ve, confirma, cancela, agrega y bloquea horas desde su panel.
-- Cupo por hora: un turno por profesional (doctores o barberos); si no hay ninguno, uno.
create table if not exists public.eu_citas (
  id uuid primary key default gen_random_uuid(),
  sitio_id uuid not null references public.eu_sitios (id) on delete cascade,
  inicio timestamptz not null,
  fin timestamptz not null,
  recurso text not null default '',          -- id del doctor o barbero; '' = el que esté libre (o todo el negocio, si es un bloqueo)
  recurso_nombre text not null default '',
  servicio text not null default '',
  cliente text not null default '',
  telefono text not null default '',
  nota text not null default '',
  datos jsonb not null default '{}'::jsonb,  -- cédula, primera vez, total, duración…
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'cancelada', 'atendida', 'bloqueo')),
  origen text not null default 'pagina' check (origen in ('pagina', 'panel')),
  huella text,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  constraint eu_citas_rango check (fin > inicio and fin <= inicio + interval '12 hours')
);
create index if not exists eu_citas_sitio_inicio on public.eu_citas (sitio_id, inicio);
alter table public.eu_citas enable row level security;
revoke all on public.eu_citas from anon;
grant select, insert, update, delete on public.eu_citas to authenticated;

drop policy if exists eu_citas_ver on public.eu_citas;
create policy eu_citas_ver on public.eu_citas for select to authenticated
  using ((select public.eu_es_admin()) or exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())));
drop policy if exists eu_citas_crear on public.eu_citas;
create policy eu_citas_crear on public.eu_citas for insert to authenticated
  with check (origen = 'panel' and exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())));
drop policy if exists eu_citas_editar on public.eu_citas;
create policy eu_citas_editar on public.eu_citas for update to authenticated
  using (exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())))
  with check (exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())));
drop policy if exists eu_citas_borrar on public.eu_citas;
create policy eu_citas_borrar on public.eu_citas for delete to authenticated
  using ((select public.eu_es_admin()) or exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())));

-- Cupo de la página: cuántos profesionales tiene (los que pintó la página, si el dueño nunca editó su equipo)
create or replace function eu_priv.cupo_citas(p_contenido jsonb, p_sugerido int)
returns int language sql immutable set search_path = '' as $$
  select greatest(1, least(12, coalesce(
    case when jsonb_typeof(p_contenido->'equipo'->'doctores') = 'array' then jsonb_array_length(p_contenido->'equipo'->'doctores') end,
    case when jsonb_typeof(p_contenido->'equipo'->'barberos') = 'array' then jsonb_array_length(p_contenido->'equipo'->'barberos') end,
    p_sugerido, 1)))
$$;

-- Horas ocupadas de una página (sin datos personales): para tachar las horas en la página
create or replace function public.eu_horas_ocupadas(p_sitio uuid, p_desde timestamptz, p_hasta timestamptz)
returns table (inicio timestamptz, fin timestamptz, recurso text, bloqueo boolean)
language sql stable security definer set search_path = '' as $$
  select c.inicio, c.fin, c.recurso, c.estado = 'bloqueo'
    from public.eu_citas c
    join public.eu_sitios s on s.id = c.sitio_id and s.estado = 'activo'
   where c.sitio_id = p_sitio and c.estado <> 'cancelada'
     and c.fin > greatest(p_desde, now() - interval '1 day')
     and c.inicio < least(p_hasta, p_desde + interval '120 days', now() + interval '121 days')
   order by c.inicio
   limit 2000
$$;

-- Apartar una hora desde la página. Devuelve el id de la cita.
create or replace function public.eu_reservar_cita(p_sitio uuid, p_inicio timestamptz, p_fin timestamptz, p_recurso text, p_recurso_nombre text,
  p_servicio text, p_cliente text, p_telefono text, p_nota text, p_datos jsonb, p_capacidad int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_sitio record; v_cap int; v_tel text := eu_priv.tel(p_telefono); v_cliente text := trim(regexp_replace(coalesce(p_cliente, ''), '\s+', ' ', 'g'));
  v_recurso text := left(trim(coalesce(p_recurso, '')), 40); v_cab jsonb; v_ip text; v_huella text; v_id uuid;
begin
  select id, plantilla, contenido into v_sitio from public.eu_sitios where id = p_sitio and estado = 'activo';
  if not found or v_sitio.plantilla not in ('consultorio', 'barberia') then raise exception 'Esta página no recibe citas en línea' using errcode = 'P0001'; end if;
  if coalesce(v_sitio.contenido->'citas'->>'activa', 'true') = 'false' then raise exception 'Esta página no recibe citas en línea por ahora' using errcode = 'P0001'; end if;
  if char_length(v_cliente) < 2 or char_length(v_cliente) > 80 then raise exception 'Escribe tu nombre' using errcode = '22023'; end if;
  if char_length(v_tel) < 10 or char_length(v_tel) > 15 then raise exception 'Escribe tu teléfono completo, por ejemplo 0414 123 4567' using errcode = '22023'; end if;
  if p_inicio is null or p_fin is null or p_fin <= p_inicio or p_fin > p_inicio + interval '8 hours' then raise exception 'Elige una hora válida' using errcode = '22023'; end if;
  if p_inicio < now() - interval '10 minutes' then raise exception 'Esa hora ya pasó. Elige otra.' using errcode = '22023'; end if;
  if p_inicio > now() + interval '120 days' then raise exception 'Elige una fecha más cercana' using errcode = '22023'; end if;
  begin
    v_cab := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then v_cab := null;
  end;
  v_ip := nullif(trim(coalesce(v_cab->>'cf-connecting-ip', v_cab->>'x-real-ip', split_part(coalesce(v_cab->>'x-forwarded-for', ''), ',', 1))), '');
  if v_ip is not null then v_huella := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex'); end if;
  if v_huella is not null and (select count(*) from public.eu_citas where huella = v_huella and creado > now() - interval '1 hour') >= 10 then
    raise exception 'Se pidieron muchas citas desde tu conexión. Prueba más tarde o escríbenos por WhatsApp.' using errcode = 'P0001';
  end if;
  if (select count(*) from public.eu_citas where sitio_id = p_sitio and telefono = v_tel and estado in ('pendiente', 'confirmada') and fin > now()) >= 3 then
    raise exception 'Ya tienes 3 citas pedidas en este negocio. Escríbele por WhatsApp si necesitas otra.' using errcode = 'P0001';
  end if;
  -- Una a la vez por página: así dos personas no apartan la misma hora
  perform pg_advisory_xact_lock(hashtext('eu_citas:' || p_sitio::text));
  v_cap := eu_priv.cupo_citas(v_sitio.contenido, p_capacidad);
  if exists (select 1 from public.eu_citas where sitio_id = p_sitio and estado = 'bloqueo' and inicio < p_fin and fin > p_inicio and (recurso = '' or recurso = v_recurso))
     or (v_recurso <> '' and exists (select 1 from public.eu_citas where sitio_id = p_sitio and estado not in ('cancelada', 'bloqueo') and recurso = v_recurso and inicio < p_fin and fin > p_inicio))
     or (select count(*) from public.eu_citas where sitio_id = p_sitio and estado not in ('cancelada') and inicio < p_fin and fin > p_inicio) >= v_cap then
    raise exception 'Esa hora ya se ocupó. Elige otra, por favor.' using errcode = 'P0001';
  end if;
  insert into public.eu_citas (sitio_id, inicio, fin, recurso, recurso_nombre, servicio, cliente, telefono, nota, datos, origen, huella)
  values (p_sitio, p_inicio, p_fin, v_recurso, left(trim(coalesce(p_recurso_nombre, '')), 60), left(trim(coalesce(p_servicio, '')), 200),
          v_cliente, v_tel, left(trim(coalesce(p_nota, '')), 300), coalesce(p_datos, '{}'::jsonb), 'pagina', v_huella)
  returning id into v_id;
  -- Las citas viejas se borran solas (seis meses después)
  delete from public.eu_citas where sitio_id = p_sitio and fin < now() - interval '180 days';
  return v_id;
end $$;

revoke all on function eu_priv.cupo_citas(jsonb, int) from public, anon, authenticated;
revoke all on function public.eu_horas_ocupadas(uuid, timestamptz, timestamptz), public.eu_reservar_cita(uuid, timestamptz, timestamptz, text, text, text, text, text, text, jsonb, int) from public;
grant execute on function public.eu_horas_ocupadas(uuid, timestamptz, timestamptz), public.eu_reservar_cita(uuid, timestamptz, timestamptz, text, text, text, text, text, text, jsonb, int) to anon, authenticated;
