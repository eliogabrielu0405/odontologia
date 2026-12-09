-- Plantillas de belleza: Maquillaje, Uñas y Salón de belleza. Son del plan Básico y reciben citas en línea
-- igual que el consultorio y la barbería (eu_reservar_cita), con su equipo en contenido.equipo.personas.
--
-- 1. Plantillas válidas, usuarios reservados y restricción de la tabla.
create or replace function eu_priv.plantilla_valida(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p = any (array['pizzeria', 'arepera', 'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia',
                                 'lavadoras', 'bodegon', 'farmacia', 'panaderia', 'maquillaje', 'unas', 'salon']), false)
$$;
create or replace function eu_priv.usuario_valido(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$', false)
     and p <> all (array['admin', 'panel', 'registro', 'planes', 'www', 'app', 'api', 'core', 'img', 'sql', 'tools', 'eudigital',
                         'eu-digital', 'soporte', 'ayuda', 'demo', 'prueba', 'test', 'login', 'entrar', 'pizzeria', 'arepera',
                         'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia', 'lavadoras', 'bodegon',
                         'farmacia', 'panaderia', 'maquillaje', 'unas', 'salon', 'tiendo'])
$$;
revoke all on function eu_priv.plantilla_valida(text), eu_priv.usuario_valido(text) from public, anon, authenticated;
alter table public.eu_sitios drop constraint if exists eu_sitios_plantilla_check;
alter table public.eu_sitios add constraint eu_sitios_plantilla_check
  check (plantilla = any (array['pizzeria', 'arepera', 'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia',
                                'lavadoras', 'bodegon', 'farmacia', 'panaderia', 'maquillaje', 'unas', 'salon']));

-- 2. Cuántas citas caben a la misma hora: una por persona del equipo (doctores, barberos o, en belleza, personas).
create or replace function eu_priv.cupo_citas(p_contenido jsonb, p_sugerido integer)
returns integer language sql immutable set search_path = '' as $$
  select greatest(1, least(12, coalesce(
    case when jsonb_typeof(p_contenido->'equipo'->'doctores') = 'array' then jsonb_array_length(p_contenido->'equipo'->'doctores') end,
    case when jsonb_typeof(p_contenido->'equipo'->'barberos') = 'array' then jsonb_array_length(p_contenido->'equipo'->'barberos') end,
    case when jsonb_typeof(p_contenido->'equipo'->'personas') = 'array' then jsonb_array_length(p_contenido->'equipo'->'personas') end,
    p_sugerido, 1)))
$$;
revoke all on function eu_priv.cupo_citas(jsonb, integer) from public, anon, authenticated;

-- 3. eu_reservar_cita: acepta las 3 plantillas nuevas y citas de hasta 12 horas (un maquillaje de novia a
--    domicilio con traslado pasa de 8). El resto queda igual que en sql/2026-11-30_agenda.sql.
create or replace function public.eu_reservar_cita(p_sitio uuid, p_inicio timestamp with time zone, p_fin timestamp with time zone,
  p_recurso text, p_recurso_nombre text, p_servicio text, p_cliente text, p_telefono text, p_nota text, p_datos jsonb, p_capacidad integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_sitio record; v_cap int; v_tel text := eu_priv.tel(p_telefono); v_cliente text := trim(regexp_replace(coalesce(p_cliente, ''), '\s+', ' ', 'g'));
  v_recurso text := left(trim(coalesce(p_recurso, '')), 40); v_cab jsonb; v_ip text; v_huella text; v_id uuid;
begin
  select id, plantilla, contenido into v_sitio from public.eu_sitios where id = p_sitio and estado = 'activo';
  if not found or v_sitio.plantilla not in ('consultorio', 'barberia', 'maquillaje', 'unas', 'salon') then raise exception 'Esta página no recibe citas en línea' using errcode = 'P0001'; end if;
  if coalesce(v_sitio.contenido->'citas'->>'activa', 'true') = 'false' then raise exception 'Esta página no recibe citas en línea por ahora' using errcode = 'P0001'; end if;
  if char_length(v_cliente) < 2 or char_length(v_cliente) > 80 then raise exception 'Escribe tu nombre' using errcode = '22023'; end if;
  if char_length(v_tel) < 10 or char_length(v_tel) > 15 then raise exception 'Escribe tu teléfono completo, por ejemplo 0414 123 4567' using errcode = '22023'; end if;
  if p_inicio is null or p_fin is null or p_fin <= p_inicio or p_fin > p_inicio + interval '12 hours' then raise exception 'Elige una hora válida' using errcode = '22023'; end if;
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
  delete from public.eu_citas where sitio_id = p_sitio and fin < now() - interval '180 days';
  return v_id;
end $$;

-- 4. Fotos de inspiración (Uñas y Salón): depósito privado eu-ideas, 1 MB, WebP o JPG.
--    Ruta: <página>/<cita>.webp|jpg. La clienta sube la foto sin cuenta, pero solo una por cita, solo en los
--    15 minutos después de apartarla y solo si la cita dice que trae foto (datos.foto = webp|jpg). Así nadie
--    puede llenar el depósito sin apartar citas de verdad (y apartar citas tiene sus propios topes).
--    Solo el dueño de la página (o el administrador) la ve o la borra. eu-avisos borra las de más de 60 días.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('eu-ideas', 'eu-ideas', false, 1048576, array['image/webp', 'image/jpeg'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.eu_puede_subir_idea(p_nombre text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  m text[] := regexp_match(coalesce(p_nombre, ''),
    '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(webp|jpg)$');
begin
  if m is null then return false; end if;
  return exists (
    select 1 from public.eu_citas c join public.eu_sitios s on s.id = c.sitio_id
     where c.id = m[2]::uuid and c.sitio_id = m[1]::uuid
       and c.origen = 'pagina' and c.estado in ('pendiente', 'confirmada')
       and c.creado > now() - interval '15 minutes'
       and c.datos->>'foto' = m[3]
       and s.estado = 'activo' and s.plantilla in ('maquillaje', 'unas', 'salon')
       and coalesce(s.contenido->'citas'->>'foto', 'true') <> 'false');
end $$;
revoke all on function public.eu_puede_subir_idea(text) from public;
grant execute on function public.eu_puede_subir_idea(text) to anon, authenticated;

-- Las de más de 60 días, para que eu-avisos las borre por la API de Storage (borrar la fila en SQL deja el
-- archivo huérfano). Solo la usa el servidor.
create or replace function public.eu_ideas_vencidas(p_limite integer default 100)
returns setof text language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o
   where o.bucket_id = 'eu-ideas' and o.created_at < now() - interval '60 days'
   order by o.created_at
   limit greatest(1, least(coalesce(p_limite, 100), 500))
$$;
revoke all on function public.eu_ideas_vencidas(integer) from public, anon, authenticated;
grant execute on function public.eu_ideas_vencidas(integer) to service_role;

drop policy if exists eu_ideas_subir on storage.objects;
create policy eu_ideas_subir on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'eu-ideas' and public.eu_puede_subir_idea(name));
drop policy if exists eu_ideas_ver on storage.objects;
create policy eu_ideas_ver on storage.objects for select to authenticated
  using (bucket_id = 'eu-ideas' and public.eu_puede_archivo(name));
drop policy if exists eu_ideas_borrar on storage.objects;
create policy eu_ideas_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'eu-ideas' and public.eu_puede_archivo(name));
