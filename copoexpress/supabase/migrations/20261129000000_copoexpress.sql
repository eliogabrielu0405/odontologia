-- CopoExpress · alquiler de lavadoras
-- Página pública con reservas por WhatsApp (por zona, marca y hora) y panel de administración:
-- lavadoras, clientes, alquileres, ventas, cuentas por cobrar y por pagar, caja.
-- Todas las tablas llevan el prefijo cx_ para poder convivir con otros sistemas en el mismo proyecto.

create extension if not exists pgcrypto with schema extensions;

-- =====================================================================
-- Equipo
-- =====================================================================
create table public.cx_miembros (
  user_id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '',
  email text not null default '',
  rol text not null check (rol in ('dueno', 'empleado')),
  creado timestamptz not null default now()
);

-- Código de un solo uso para crear la cuenta del dueño (se guarda solo su hash).
create table public.cx_secretos (
  id smallint primary key default 1 check (id = 1),
  codigo_dueno_hash text
);
insert into public.cx_secretos (id) values (1);

create table public.cx_invitaciones (
  codigo text primary key check (codigo ~ '^[A-Z0-9]{8}$'),
  rol text not null default 'empleado' check (rol in ('dueno', 'empleado')),
  creado_por uuid references auth.users (id) on delete set null,
  creado timestamptz not null default now(),
  vence timestamptz not null default now() + interval '7 days',
  usado_por uuid references auth.users (id) on delete set null,
  usado timestamptz
);

create or replace function public.cx_es_miembro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cx_miembros where user_id = auth.uid());
$$;
create or replace function public.cx_es_dueno() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cx_miembros where user_id = auth.uid() and rol = 'dueno');
$$;

-- =====================================================================
-- Ajustes del negocio (también los lee la página pública)
-- =====================================================================
create table public.cx_ajustes (
  id smallint primary key default 1 check (id = 1),
  nombre text not null default 'CopoExpress',
  eslogan text not null default 'Alquiler de lavadoras',
  whatsapp text not null default '',
  tarifa numeric(10,2) not null default 1 check (tarifa >= 0),
  tarifa_noche_sf numeric(10,2) not null default 1.5 check (tarifa_noche_sf >= 0),
  noche_ini smallint not null default 19 check (noche_ini between 0 and 23),
  noche_fin smallint not null default 7 check (noche_fin between 0 and 23),
  min_horas smallint not null default 3 check (min_horas between 1 and 48),
  tasa_bs numeric(14,2) not null default 0 check (tasa_bs >= 0),
  tasa_fecha date,
  aviso text not null default '',
  cerrado boolean not null default false,
  condiciones jsonb not null default '[
    "Mínimo 3 horas de alquiler.",
    "Si se va la luz, acordamos contigo cuándo llevamos la lavadora de nuevo.",
    "Alquiler nocturno en Biruaca: el precio se acuerda con el cliente.",
    "Alquiler nocturno en San Fernando: $1.5 la hora."
  ]'::jsonb,
  pagos jsonb not null default '[
    {"nombre": "Efectivo (dólares)", "datos": []},
    {"nombre": "Pago Móvil", "datos": [["Banco", ""], ["Teléfono", ""], ["Cédula", ""]]}
  ]'::jsonb,
  ofertas jsonb not null default '[]'::jsonb,
  actualizado timestamptz not null default now()
);
insert into public.cx_ajustes (id) values (1);

-- =====================================================================
-- Datos del negocio
-- =====================================================================
create table public.cx_lavadoras (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique check (char_length(numero) between 1 and 10),
  marca text not null default '' check (char_length(marca) <= 40),
  estado text not null default 'ok' check (estado in ('ok', 'taller')),
  nota text not null default '' check (char_length(nota) <= 200),
  creado timestamptz not null default now()
);

create table public.cx_clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 80),
  telefono text not null default '' check (char_length(telefono) <= 30),
  zona text not null default '' check (char_length(zona) <= 40),
  direccion text not null default '' check (char_length(direccion) <= 200),
  nota text not null default '' check (char_length(nota) <= 300),
  creado timestamptz not null default now()
);

create table public.cx_solicitudes (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  nombre text not null check (char_length(nombre) between 2 and 80),
  telefono text not null check (char_length(telefono) between 7 and 30),
  zona text not null check (char_length(zona) <= 40),
  marca text not null default '' check (char_length(marca) <= 40),
  direccion text not null default '' check (char_length(direccion) <= 200),
  inicio timestamptz not null,
  horas smallint not null check (horas between 1 and 72),
  total_estimado numeric(10,2),
  nota text not null default '' check (char_length(nota) <= 300),
  estado text not null default 'nueva' check (estado in ('nueva', 'aceptada', 'descartada')),
  alquiler_id uuid
);
create index cx_solicitudes_tel_idx on public.cx_solicitudes (telefono, creado desc);

create table public.cx_alquileres (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.cx_clientes (id) on delete restrict,
  lavadora_id uuid not null references public.cx_lavadoras (id) on delete restrict,
  zona text not null default '',
  direccion text not null default '' check (char_length(direccion) <= 200),
  inicio timestamptz not null,
  fin timestamptz not null,
  total numeric(10,2) not null default 0 check (total >= 0),
  cargo numeric(10,2) not null default 0 check (cargo >= 0),
  cargo_desc text not null default '' check (char_length(cargo_desc) <= 200),
  devuelto boolean not null default false,
  devuelto_en timestamptz,
  obs text not null default '' check (char_length(obs) <= 300),
  notas text not null default '' check (char_length(notas) <= 300),
  solicitud_id uuid references public.cx_solicitudes (id) on delete set null,
  creado timestamptz not null default now()
);
create index cx_alquileres_cliente_idx on public.cx_alquileres (cliente_id);
create index cx_alquileres_lavadora_idx on public.cx_alquileres (lavadora_id);
-- Una lavadora no puede estar en dos alquileres activos a la vez.
create unique index cx_alquileres_una_activa on public.cx_alquileres (lavadora_id) where not devuelto;

create table public.cx_ventas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.cx_clientes (id) on delete restrict,
  descripcion text not null check (char_length(descripcion) between 1 and 200),
  monto numeric(10,2) not null check (monto >= 0),
  fecha date not null default current_date,
  creado timestamptz not null default now()
);
create index cx_ventas_cliente_idx on public.cx_ventas (cliente_id);

-- Cobros a clientes (de un alquiler o de una venta). Son los ingresos automáticos de la caja.
create table public.cx_cobros (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('alquiler', 'venta')),
  ref_id uuid not null,
  monto numeric(10,2) not null check (monto > 0),
  fecha date not null default current_date,
  metodo text not null default 'Efectivo' check (char_length(metodo) <= 40),
  creado_por uuid default auth.uid() references auth.users (id) on delete set null,
  creado timestamptz not null default now()
);
create index cx_cobros_ref_idx on public.cx_cobros (ref_id);

-- Cuentas por pagar (lo que el negocio debe) y sus pagos (egresos automáticos de la caja).
create table public.cx_cxp (
  id uuid primary key default gen_random_uuid(),
  proveedor text not null check (char_length(proveedor) between 1 and 80),
  concepto text not null default '' check (char_length(concepto) <= 200),
  monto numeric(10,2) not null check (monto >= 0),
  fecha date not null default current_date,
  vence date,
  creado timestamptz not null default now()
);
create table public.cx_pagos_cxp (
  id uuid primary key default gen_random_uuid(),
  cxp_id uuid not null references public.cx_cxp (id) on delete cascade,
  monto numeric(10,2) not null check (monto > 0),
  fecha date not null default current_date,
  creado timestamptz not null default now()
);
create index cx_pagos_cxp_idx on public.cx_pagos_cxp (cxp_id);

-- Otros ingresos y gastos que se anotan a mano.
create table public.cx_movimientos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('ingreso', 'egreso')),
  categoria text not null default '' check (char_length(categoria) <= 60),
  descripcion text not null default '' check (char_length(descripcion) <= 200),
  monto numeric(10,2) not null check (monto > 0),
  fecha date not null default current_date,
  creado timestamptz not null default now()
);

-- Al borrar un alquiler o una venta se borran sus cobros.
create or replace function public.cx_borrar_cobros() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.cx_cobros where ref_id = old.id;
  return old;
end $$;
create trigger cx_alquileres_borrar_cobros after delete on public.cx_alquileres
  for each row execute function public.cx_borrar_cobros();
create trigger cx_ventas_borrar_cobros after delete on public.cx_ventas
  for each row execute function public.cx_borrar_cobros();

-- =====================================================================
-- Seguridad por filas
-- =====================================================================
alter table public.cx_miembros enable row level security;
alter table public.cx_secretos enable row level security;
alter table public.cx_invitaciones enable row level security;
alter table public.cx_ajustes enable row level security;
alter table public.cx_lavadoras enable row level security;
alter table public.cx_clientes enable row level security;
alter table public.cx_solicitudes enable row level security;
alter table public.cx_alquileres enable row level security;
alter table public.cx_ventas enable row level security;
alter table public.cx_cobros enable row level security;
alter table public.cx_cxp enable row level security;
alter table public.cx_pagos_cxp enable row level security;
alter table public.cx_movimientos enable row level security;

revoke all on public.cx_miembros, public.cx_secretos, public.cx_invitaciones, public.cx_ajustes,
  public.cx_lavadoras, public.cx_clientes, public.cx_solicitudes, public.cx_alquileres, public.cx_ventas,
  public.cx_cobros, public.cx_cxp, public.cx_pagos_cxp, public.cx_movimientos from anon, authenticated;

-- Ajustes: los lee cualquiera (la página pública); solo el dueño los cambia.
grant select on public.cx_ajustes to anon, authenticated;
grant update on public.cx_ajustes to authenticated;
create policy cx_ajustes_leer on public.cx_ajustes for select using (true);
create policy cx_ajustes_editar on public.cx_ajustes for update to authenticated
  using (public.cx_es_dueno()) with check (public.cx_es_dueno());

-- Equipo: los miembros ven al equipo; el dueño quita empleados (no a sí mismo).
grant select, delete on public.cx_miembros to authenticated;
create policy cx_miembros_leer on public.cx_miembros for select to authenticated using (public.cx_es_miembro());
create policy cx_miembros_quitar on public.cx_miembros for delete to authenticated
  using (public.cx_es_dueno() and user_id <> auth.uid());

grant select, delete on public.cx_invitaciones to authenticated;
create policy cx_invitaciones_leer on public.cx_invitaciones for select to authenticated using (public.cx_es_dueno());
create policy cx_invitaciones_borrar on public.cx_invitaciones for delete to authenticated using (public.cx_es_dueno());

-- Datos: todo el equipo lee, crea y edita; solo el dueño borra.
do $$
declare t text;
begin
  foreach t in array array['cx_lavadoras','cx_clientes','cx_solicitudes','cx_alquileres','cx_ventas',
                           'cx_cobros','cx_cxp','cx_pagos_cxp','cx_movimientos'] loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('create policy %I on public.%I for select to authenticated using (public.cx_es_miembro())', t || '_leer', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.cx_es_miembro())', t || '_crear', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.cx_es_miembro()) with check (public.cx_es_miembro())', t || '_editar', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.cx_es_dueno())', t || '_borrar', t);
  end loop;
end $$;

-- Las solicitudes solo entran por la función pública cx_solicitar.
revoke insert on public.cx_solicitudes from authenticated;

-- =====================================================================
-- Funciones
-- =====================================================================

-- Página pública: cuántas lavadoras hay libres ahora.
create or replace function public.cx_disponibles() returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'total', (select count(*) from public.cx_lavadoras where estado = 'ok'),
    'libres', (select count(*) from public.cx_lavadoras l where l.estado = 'ok'
                 and not exists (select 1 from public.cx_alquileres a where a.lavadora_id = l.id and not a.devuelto))
  );
$$;

-- Página pública: marcas de las lavadoras operativas y cuántas de cada una están libres ahora.
create or replace function public.cx_marcas() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('marca', t.marca, 'total', t.total, 'libres', t.libres) order by t.marca), '[]'::json)
  from (
    select coalesce(nullif(trim(l.marca), ''), 'Otra') as marca,
           count(*) as total,
           count(*) filter (where not exists (select 1 from public.cx_alquileres a where a.lavadora_id = l.id and not a.devuelto)) as libres
      from public.cx_lavadoras l
     where l.estado = 'ok'
     group by 1
  ) t;
$$;

-- Página pública: deja la solicitud de reserva para el panel (además del mensaje de WhatsApp).
create or replace function public.cx_solicitar(
  p_nombre text, p_telefono text, p_zona text, p_direccion text,
  p_inicio timestamptz, p_horas int, p_total numeric, p_nota text, p_marca text default ''
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_tel text := regexp_replace(coalesce(p_telefono, ''), '[^0-9+]', '', 'g');
  v_id uuid;
begin
  if char_length(trim(coalesce(p_nombre, ''))) < 2 then raise exception 'Escribe tu nombre'; end if;
  if char_length(v_tel) < 7 then raise exception 'Escribe un teléfono válido'; end if;
  if p_horas is null or p_horas < 1 or p_horas > 72 then raise exception 'Horas no válidas'; end if;
  if p_inicio is null or p_inicio < now() - interval '1 day' or p_inicio > now() + interval '60 days' then
    raise exception 'Fecha no válida';
  end if;
  -- Límites contra abuso: 3 por teléfono cada hora y 40 en total cada 10 minutos.
  if (select count(*) from public.cx_solicitudes where telefono = v_tel and creado > now() - interval '1 hour') >= 3
     or (select count(*) from public.cx_solicitudes where creado > now() - interval '10 minutes') >= 40 then
    raise exception 'Demasiadas solicitudes, escríbenos por WhatsApp';
  end if;
  insert into public.cx_solicitudes (nombre, telefono, zona, marca, direccion, inicio, horas, total_estimado, nota)
  values (left(trim(p_nombre), 80), left(v_tel, 30), left(coalesce(p_zona, ''), 40), left(coalesce(p_marca, ''), 40), left(coalesce(p_direccion, ''), 200),
          p_inicio, p_horas, case when p_total >= 0 and p_total < 10000 then round(p_total, 2) end, left(coalesce(p_nota, ''), 300))
  returning id into v_id;
  return v_id;
end $$;

-- ¿El código sirve? (la usa la función del servidor antes de crear la cuenta)
create or replace function public.cx_codigo_valido(p_codigo text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_rol text;
begin
  if exists (select 1 from public.cx_secretos where codigo_dueno_hash is not null
             and codigo_dueno_hash = encode(extensions.digest(coalesce(p_codigo, ''), 'sha256'), 'hex')) then
    return 'dueno';
  end if;
  select rol into v_rol from public.cx_invitaciones
   where codigo = upper(trim(coalesce(p_codigo, ''))) and usado_por is null and vence > now();
  return v_rol;
end $$;

-- Unirse al equipo con el código (dueño: código de un solo uso; empleados: invitación del dueño).
create or replace function public.cx_unirse(p_codigo text, p_nombre text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_rol text;
begin
  if v_uid is null then raise exception 'Inicia sesión primero'; end if;
  select rol into v_rol from public.cx_miembros where user_id = v_uid;
  if v_rol is not null then return v_rol; end if;
  select email into v_email from auth.users where id = v_uid;

  update public.cx_secretos set codigo_dueno_hash = null
   where id = 1 and codigo_dueno_hash is not null
     and codigo_dueno_hash = encode(extensions.digest(coalesce(p_codigo, ''), 'sha256'), 'hex');
  if found then
    v_rol := 'dueno';
  else
    update public.cx_invitaciones set usado_por = v_uid, usado = now()
     where codigo = upper(trim(coalesce(p_codigo, ''))) and usado_por is null and vence > now()
     returning rol into v_rol;
    if v_rol is null then raise exception 'El código no es válido o ya se usó'; end if;
  end if;

  insert into public.cx_miembros (user_id, nombre, email, rol)
  values (v_uid, left(trim(coalesce(p_nombre, '')), 80), coalesce(v_email, ''), v_rol);
  return v_rol;
end $$;

-- El dueño crea un código de invitación (8 letras y números, vale 7 días).
create or replace function public.cx_invitar(p_rol text default 'empleado') returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
  i int;
begin
  if not public.cx_es_dueno() then raise exception 'Solo el dueño puede invitar'; end if;
  if p_rol not in ('dueno', 'empleado') then raise exception 'Rol no válido'; end if;
  loop
    v_code := '';
    for i in 1..8 loop
      v_code := v_code || substr(v_chars, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.cx_invitaciones where codigo = v_code);
  end loop;
  insert into public.cx_invitaciones (codigo, rol, creado_por) values (v_code, p_rol, auth.uid());
  return v_code;
end $$;

-- Mi rol (o null si no soy del equipo).
create or replace function public.cx_mi_rol() returns text
language sql stable security definer set search_path = '' as $$
  select rol from public.cx_miembros where user_id = auth.uid();
$$;

revoke all on function public.cx_es_miembro(), public.cx_es_dueno(), public.cx_disponibles(), public.cx_marcas(),
  public.cx_solicitar(text, text, text, text, timestamptz, int, numeric, text, text), public.cx_codigo_valido(text),
  public.cx_unirse(text, text), public.cx_invitar(text), public.cx_mi_rol(), public.cx_borrar_cobros() from public, anon, authenticated;
grant execute on function public.cx_es_miembro(), public.cx_es_dueno(), public.cx_unirse(text, text),
  public.cx_invitar(text), public.cx_mi_rol() to authenticated;
grant execute on function public.cx_disponibles(), public.cx_marcas(),
  public.cx_solicitar(text, text, text, text, timestamptz, int, numeric, text, text) to anon, authenticated;
grant execute on function public.cx_codigo_valido(text) to service_role;

-- =====================================================================
-- Tiempo real para el panel
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array['cx_lavadoras','cx_clientes','cx_solicitudes','cx_alquileres','cx_ventas',
                           'cx_cobros','cx_cxp','cx_pagos_cxp','cx_movimientos','cx_ajustes'] loop
    execute format('alter publication supabase_realtime add table public.%I', t);
    execute format('alter table public.%I replica identity full', t);
  end loop;
end $$;
