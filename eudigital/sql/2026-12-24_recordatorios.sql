-- Recordatorios (plantillas Repuestos y Motos; plan Pro o prueba gratis).
-- El dueño anota en su panel el cambio de aceite o servicio que le hizo a un carro y cuándo le toca el próximo.
-- Cuando se acerca la fecha, el panel se lo dice y él le escribe al cliente por WhatsApp con un toque.
--   · Un renglón por servicio. «serie» une los del mismo carro: el abierto es el último y los cerrados, su historial.
--   · Al volver el cliente se anota el nuevo y el anterior se cierra solo.
-- Solo los ve y los cambia el dueño de la página. Nadie toca la tabla directo: todo pasa por las funciones de abajo.
-- Se puede correr más de una vez.

create table if not exists public.eu_recordatorios (
  id uuid primary key,
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  serie uuid not null,               -- el id del primero de ese carro y ese servicio
  telefono text not null check (telefono ~ '^[0-9]{8,15}$'),
  nombre text check (char_length(nombre) between 1 and 60),
  vehiculo text check (char_length(vehiculo) between 1 and 60),
  servicio text not null check (char_length(servicio) between 1 and 60),
  fecha date not null,               -- cuándo se le hizo
  marca int check (marca between 0 and 9999999),                 -- lo que marcaba (km o millas)
  proximo date not null,             -- cuándo le toca el próximo
  proxima_marca int check (proxima_marca between 0 and 9999999),
  avisado timestamptz,               -- cuándo le escribió para recordarle
  cerrado timestamptz,               -- ya volvió: lo sigue el próximo de la serie
  creado timestamptz not null default now(),
  check (proximo > fecha)
);
create index if not exists eu_recordatorios_abiertos on public.eu_recordatorios (sitio_id, proximo) where cerrado is null;
create index if not exists eu_recordatorios_serie on public.eu_recordatorios (sitio_id, serie);

alter table public.eu_recordatorios enable row level security;
revoke all on public.eu_recordatorios from public, anon, authenticated;

/* ---------- Ayudas internas ---------- */
-- ¿Esta página puede usarlos? (plantilla y plan)
create or replace function eu_priv.recordatorios_permitido(p_sitio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.eu_sitios s join public.eu_cuentas c on c.sitio_id = coalesce(s.principal, s.id)
    where s.id = p_sitio and s.estado = 'activo' and s.plantilla in ('repuestos', 'motos') and c.plan in ('premium', 'prueba'))
$$;
create or replace function eu_priv.recordatorios_dueno(p_sitio uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.eu_sitios s where s.id = p_sitio and s.dueno = auth.uid()) then
    raise exception 'No encontramos esa página' using errcode = 'P0002';
  end if;
end $$;
create or replace function eu_priv.recordatorios_texto(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(left(trim(regexp_replace(coalesce(p, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), 60), '')
$$;
create or replace function eu_priv.recordatorios_hoy(p_sitio uuid) returns date
language sql stable security definer set search_path = '' as $$ select (now() at time zone eu_priv.zona_sitio(p_sitio))::date $$;

/* ---------- El panel del dueño ---------- */
-- avisar: a quién le toca de aquí a 7 días (o ya le tocaba) y no se le ha escrito. No depende de la búsqueda.
-- lista: todos los abiertos (o solo los ya avisados), por fecha, con su historial.
create or replace function public.eu_recordatorios_panel(p_sitio uuid, p_buscar text default null, p_avisados boolean default false)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_hoy date; v_mes timestamptz; v_txt text := lower(nullif(trim(left(coalesce(p_buscar, ''), 60)), '')); v_tel text; v_avisar jsonb; v_lista jsonb; v_cuantos int;
begin
  perform eu_priv.recordatorios_dueno(p_sitio);
  v_hoy := eu_priv.recordatorios_hoy(p_sitio);
  v_mes := date_trunc('month', now() at time zone eu_priv.zona_sitio(p_sitio)) at time zone eu_priv.zona_sitio(p_sitio);
  -- Un teléfono se busca sin su 0: 0414… está guardado con el código del país
  if v_txt !~ '[[:alpha:]]' then v_tel := nullif(ltrim(regexp_replace(v_txt, '[^0-9]', '', 'g'), '0'), ''); end if;
  select coalesce(jsonb_agg(to_jsonb(y) order by y.proximo, y.creado), '[]'::jsonb) into v_avisar from (
    select r.id, r.serie, r.telefono, r.nombre, r.vehiculo, r.servicio, r.fecha, r.marca, r.proximo, r.proxima_marca, r.avisado, r.creado
      from public.eu_recordatorios r
     where r.sitio_id = p_sitio and r.cerrado is null and r.avisado is null and r.proximo <= v_hoy + 7
     order by r.proximo, r.creado limit 200) y;
  select count(*) into v_cuantos from public.eu_recordatorios r
   where r.sitio_id = p_sitio and r.cerrado is null and (not coalesce(p_avisados, false) or r.avisado is not null)
     and (v_txt is null or position(v_txt in lower(concat_ws(' ', r.nombre, r.vehiculo, r.servicio))) > 0 or (v_tel is not null and position(v_tel in r.telefono) > 0));
  select coalesce(jsonb_agg(to_jsonb(y) order by y.proximo, y.creado), '[]'::jsonb) into v_lista from (
    select r.id, r.serie, r.telefono, r.nombre, r.vehiculo, r.servicio, r.fecha, r.marca, r.proximo, r.proxima_marca, r.avisado, r.creado,
        (select coalesce(jsonb_agg(jsonb_build_object('fecha', a.fecha, 'marca', a.marca) order by a.fecha desc, a.creado desc), '[]'::jsonb)
           from (select z.fecha, z.marca, z.creado from public.eu_recordatorios z where z.sitio_id = p_sitio and z.serie = r.serie and z.cerrado is not null
                  order by z.fecha desc, z.creado desc limit 12) a) as antes
      from public.eu_recordatorios r
     where r.sitio_id = p_sitio and r.cerrado is null and (not coalesce(p_avisados, false) or r.avisado is not null)
       and (v_txt is null or position(v_txt in lower(concat_ws(' ', r.nombre, r.vehiculo, r.servicio))) > 0 or (v_tel is not null and position(v_tel in r.telefono) > 0))
     order by r.proximo, r.creado limit 200) y;
  return jsonb_build_object('permitido', eu_priv.recordatorios_permitido(p_sitio), 'hoy', v_hoy, 'avisar', v_avisar, 'lista', v_lista, 'encontrados', v_cuantos,
    'cifras', (select jsonb_build_object(
        'total', count(*) filter (where r.cerrado is null),
        'avisados', count(*) filter (where r.cerrado is null and r.avisado is not null),
        'volvieron', count(*) filter (where r.cerrado >= v_mes)) from public.eu_recordatorios r where r.sitio_id = p_sitio));
end $$;

/* Anota uno o corrige uno abierto (el mismo p_id). El id lo pone el panel al abrir el formulario: si la conexión
   falla y se toca «Guardar» dos veces, queda uno solo.
   p_anterior: el que cierra («Ya vino»). Si no viene, se busca solo: el abierto del mismo teléfono, carro y servicio. */
create or replace function public.eu_recordatorio_guardar(p_sitio uuid, p_id uuid, p_telefono text, p_servicio text, p_fecha date, p_proximo date,
  p_nombre text default null, p_vehiculo text default null, p_marca int default null, p_proxima_marca int default null, p_anterior uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_hoy date; a public.eu_recordatorios;
  v_nombre text := eu_priv.recordatorios_texto(p_nombre); v_vehiculo text := eu_priv.recordatorios_texto(p_vehiculo); v_servicio text := eu_priv.recordatorios_texto(p_servicio);
begin
  perform eu_priv.recordatorios_dueno(p_sitio);
  if not eu_priv.recordatorios_permitido(p_sitio) then raise exception 'Los recordatorios vienen con el plan Pro' using errcode = 'P0001'; end if;
  if p_id is null then raise exception 'Falta el recordatorio' using errcode = '22023'; end if;
  if p_telefono is null or p_telefono !~ '^[0-9]{8,15}$' then raise exception 'Escribe el WhatsApp completo del cliente' using errcode = '22023'; end if;
  if v_servicio is null then raise exception 'Escribe qué se le hizo' using errcode = '22023'; end if;
  v_hoy := eu_priv.recordatorios_hoy(p_sitio);
  if p_fecha is null or p_fecha > v_hoy or p_fecha < v_hoy - 1830 then raise exception 'Revisa la fecha en que se hizo' using errcode = '22023'; end if;
  if p_proximo is null or p_proximo <= p_fecha or p_proximo > v_hoy + 1830 then raise exception 'Revisa la fecha del próximo' using errcode = '22023'; end if;
  if least(p_marca, p_proxima_marca) < 0 or greatest(p_marca, p_proxima_marca) > 9999999 or p_proxima_marca <= p_marca then
    raise exception 'El próximo kilometraje tiene que ser mayor que el de hoy' using errcode = '22023'; end if;

  -- Uno a la vez por página: dos toques seguidos no dejan dos abiertos del mismo carro
  perform 1 from public.eu_sitios s where s.id = p_sitio for no key update;
  select r.* into a from public.eu_recordatorios r where r.id = p_id;
  if a.id is not null then
    if a.sitio_id <> p_sitio or a.cerrado is not null then raise exception 'Ese recordatorio ya no está abierto' using errcode = 'P0002'; end if;
    update public.eu_recordatorios r set telefono = p_telefono, nombre = v_nombre, vehiculo = v_vehiculo, servicio = v_servicio, fecha = p_fecha, marca = p_marca,
        proximo = p_proximo, proxima_marca = p_proxima_marca,
        avisado = case when r.proximo = p_proximo then r.avisado end  -- con otra fecha hay que volver a avisarle
      where r.id = p_id;
    return p_id;
  end if;

  select r.* into a from public.eu_recordatorios r
   where r.sitio_id = p_sitio and r.cerrado is null and (r.id = p_anterior or (r.telefono = p_telefono and lower(r.servicio) = lower(v_servicio)
     and lower(coalesce(r.vehiculo, '')) = lower(coalesce(v_vehiculo, ''))))
   order by (r.id = p_anterior) desc nulls last, r.fecha desc limit 1;
  if a.fecha > p_fecha then raise exception 'Ya anotaste uno más reciente de ese cliente. Búscalo en la lista y corrígelo' using errcode = '22023'; end if;
  if (select count(*) from public.eu_recordatorios r where r.sitio_id = p_sitio) >= 20000 then raise exception 'Llegaste al máximo de recordatorios. Borra los que ya no uses' using errcode = 'P0001'; end if;
  if a.id is not null then update public.eu_recordatorios r set cerrado = now() where r.id = a.id; end if;
  insert into public.eu_recordatorios (id, sitio_id, serie, telefono, nombre, vehiculo, servicio, fecha, marca, proximo, proxima_marca)
  values (p_id, p_sitio, coalesce(a.serie, p_id), p_telefono, v_nombre, v_vehiculo, v_servicio, p_fecha, p_marca, p_proximo, p_proxima_marca);
  return p_id;
end $$;

-- Ya le escribió (o no llegó a enviarlo: p_si = false)
create or replace function public.eu_recordatorio_avisado(p_id uuid, p_si boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare v_sitio uuid;
begin
  select r.sitio_id into v_sitio from public.eu_recordatorios r where r.id = p_id;
  perform eu_priv.recordatorios_dueno(v_sitio);
  update public.eu_recordatorios r set avisado = case when p_si then now() end where r.id = p_id and r.cerrado is null;
end $$;

-- p_todo: borra al cliente con su historial (se puede con cualquier plan). Si no, deshace solo ese: el anterior vuelve a quedar abierto.
create or replace function public.eu_recordatorio_borrar(p_id uuid, p_todo boolean default true)
returns void language plpgsql security definer set search_path = '' as $$
declare x public.eu_recordatorios;
begin
  select r.* into x from public.eu_recordatorios r where r.id = p_id;
  perform eu_priv.recordatorios_dueno(x.sitio_id);
  if coalesce(p_todo, true) then delete from public.eu_recordatorios r where r.sitio_id = x.sitio_id and r.serie = x.serie; return; end if;
  if x.cerrado is not null then raise exception 'Ese recordatorio ya no está abierto' using errcode = 'P0002'; end if;
  delete from public.eu_recordatorios r where r.id = p_id;
  update public.eu_recordatorios r set cerrado = null
   where r.id = (select z.id from public.eu_recordatorios z where z.sitio_id = x.sitio_id and z.serie = x.serie order by z.cerrado desc nulls last, z.creado desc limit 1);
end $$;

/* ---------- Permisos ---------- */
revoke all on function eu_priv.recordatorios_permitido(uuid), eu_priv.recordatorios_dueno(uuid), eu_priv.recordatorios_texto(text), eu_priv.recordatorios_hoy(uuid) from public, anon, authenticated;
revoke all on function public.eu_recordatorios_panel(uuid, text, boolean),
  public.eu_recordatorio_guardar(uuid, uuid, text, text, date, date, text, text, int, int, uuid),
  public.eu_recordatorio_avisado(uuid, boolean), public.eu_recordatorio_borrar(uuid, boolean) from public, anon, authenticated;
grant execute on function public.eu_recordatorios_panel(uuid, text, boolean),
  public.eu_recordatorio_guardar(uuid, uuid, text, text, date, date, text, text, int, int, uuid),
  public.eu_recordatorio_avisado(uuid, boolean), public.eu_recordatorio_borrar(uuid, boolean) to authenticated;

/* ---------- Limpieza ---------- */
-- El 1 de cada mes: los de clientes que no volvieron en 2 años desde que les tocaba, con todo su historial
create or replace function eu_priv.recordatorios_limpiar() returns void
language sql security definer set search_path = '' as $$
  delete from public.eu_recordatorios r where not exists (
    select 1 from public.eu_recordatorios z where z.sitio_id = r.sitio_id and z.serie = r.serie and z.proximo > (now() - interval '2 years')::date);
$$;
revoke all on function eu_priv.recordatorios_limpiar() from public, anon, authenticated;
do $$ begin
  if to_regclass('cron.job') is not null then perform cron.schedule('eu-limpiar-recordatorios', '5 5 1 * *', 'select eu_priv.recordatorios_limpiar()'); end if;
end $$;
