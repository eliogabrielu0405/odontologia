-- ============================================================================
-- Tarjeta de sellos (plan Pro o prueba; todas las plantillas menos las de salud).
-- El dueño la enciende en su panel (Sellos): cuántos sellos y qué se gana. Quien compra escribe su WhatsApp al
-- pedir y ese pedido deja un sello POR CONFIRMAR. El sello queda puesto cuando el dueño lo confirma, porque los
-- pedidos salen por WhatsApp y Tiendo no sabe si se pagaron: nadie gana un premio mandando pedidos falsos.
-- - Al llenar la tarjeta se guarda un premio por entregar y empieza otra tarjeta. Lo ganado no cambia aunque el
--   dueño cambie después el premio.
-- - Quien compra ve SU tarjeta con una llave que vive en su teléfono (aquí solo queda su huella). Nadie puede
--   mirar la tarjeta de otro escribiendo su número: la llave se une a la tarjeta cuando el dueño confirma un
--   pedido hecho desde ese teléfono, o con el enlace que el dueño le manda por WhatsApp.
-- - Solo se guardan el nombre y el WhatsApp de quien acepta tener tarjeta, y los puede borrar desde la página.
-- Las tablas no se leen directo: todo pasa por las funciones de abajo. Se puede correr varias veces.
-- Va después de sql/2026-12-22b_vendedores.sql.
-- ============================================================================

create table if not exists public.eu_sellos_sitio (
  sitio_id uuid primary key references public.eu_sitios(id) on delete cascade,
  activo boolean not null default false,
  meta int not null default 10 check (meta between 3 and 20),
  premio text not null default '' check (char_length(premio) <= 80),
  emoji text not null default '⭐' check (char_length(emoji) <= 16),
  minimo numeric(12,2) not null default 0 check (minimo >= 0), -- compra mínima para ganar el sello (0: cualquiera)
  doble boolean not null default false,                        -- el primer pedido vale 2 sellos
  actualizado timestamptz not null default now()
);

create table if not exists public.eu_sellos_tarjetas (
  id uuid primary key default gen_random_uuid(),
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  telefono text not null check (telefono ~ '^[0-9]{8,15}$'), -- con el código del país
  nombre text check (char_length(nombre) <= 60),
  sellos int not null default 0 check (sellos >= 0),
  meta int not null check (meta between 3 and 20),            -- la que se le prometió al empezar esta tarjeta
  codigo text not null unique default encode(extensions.gen_random_bytes(10), 'hex'), -- el del enlace que manda el dueño
  creado timestamptz not null default now(),
  ultimo timestamptz not null default now(),
  unique (sitio_id, telefono)
);
create index if not exists eu_sellos_tarjetas_ultimo on public.eu_sellos_tarjetas (sitio_id, ultimo desc);

-- Cada sello, pedido o puesto a mano. Sin «confirmado» todavía no cuenta.
create table if not exists public.eu_sellos (
  id bigint generated always as identity primary key,
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  pedido_id bigint unique references public.eu_pedidos(id) on delete set null,
  tarjeta_id uuid references public.eu_sellos_tarjetas(id) on delete cascade,
  telefono text not null, nombre text, huella text,
  cantidad int check (cantidad between 1 and 20),
  mano boolean not null default false,
  creado timestamptz not null default now(),
  confirmado timestamptz,
  descartado timestamptz
);
-- Las citas apartadas en la página (barbería, uñas, salón, maquillaje) también dan sello
alter table public.eu_sellos add column if not exists cita_id uuid unique references public.eu_citas(id) on delete set null;
create index if not exists eu_sellos_pendientes on public.eu_sellos (sitio_id, creado) where confirmado is null;
create index if not exists eu_sellos_tarjeta on public.eu_sellos (tarjeta_id);
create index if not exists eu_sellos_huella on public.eu_sellos (huella) where huella is not null;

create table if not exists public.eu_sellos_premios (
  id bigint generated always as identity primary key,
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  tarjeta_id uuid not null references public.eu_sellos_tarjetas(id) on delete cascade,
  premio text not null,
  meta int not null,
  ganado timestamptz not null default now(),
  entregado timestamptz
);
create index if not exists eu_sellos_premios_tarjeta on public.eu_sellos_premios (tarjeta_id);
create index if not exists eu_sellos_premios_sitio on public.eu_sellos_premios (sitio_id) where entregado is null;

-- Qué teléfono puede ver qué tarjeta: la huella de la llave que guarda ese teléfono
create table if not exists public.eu_sellos_llaves (
  huella text primary key,
  tarjeta_id uuid not null references public.eu_sellos_tarjetas(id) on delete cascade,
  creado timestamptz not null default now()
);
create index if not exists eu_sellos_llaves_tarjeta on public.eu_sellos_llaves (tarjeta_id);

alter table public.eu_sellos_sitio enable row level security;
alter table public.eu_sellos_tarjetas enable row level security;
alter table public.eu_sellos enable row level security;
alter table public.eu_sellos_premios enable row level security;
alter table public.eu_sellos_llaves enable row level security;
revoke all on public.eu_sellos_sitio, public.eu_sellos_tarjetas, public.eu_sellos, public.eu_sellos_premios, public.eu_sellos_llaves
  from public, anon, authenticated;

/* ---------- Ayudas internas ---------- */
-- ¿Esta página puede tener tarjeta? Farmacia y consultorio no: qué compra o qué se trata una persona es dato de salud.
create or replace function eu_priv.sellos_permitido(p_sitio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.eu_sitios s join public.eu_cuentas c on c.sitio_id = coalesce(s.principal, s.id)
    where s.id = p_sitio and s.estado = 'activo' and s.plantilla not in ('farmacia', 'consultorio') and c.plan in ('premium', 'prueba'))
$$;
create or replace function eu_priv.sellos_activo(p_sitio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select eu_priv.sellos_permitido(p_sitio) and exists (select 1 from public.eu_sellos_sitio x where x.sitio_id = p_sitio and x.activo and x.premio <> '')
$$;
create or replace function eu_priv.sellos_dueno(p_sitio uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.eu_sitios s where s.id = p_sitio and s.dueno = auth.uid()) then
    raise exception 'No encontramos esa página' using errcode = 'P0002';
  end if;
end $$;
create or replace function eu_priv.sellos_huella(p_sitio uuid, p_llave text) returns text
language sql immutable set search_path = '' as $$
  select case when p_llave ~ '^[0-9a-f]{32}$' then encode(sha256(convert_to(p_sitio::text || ':' || p_llave, 'UTF8')), 'hex') end
$$;
create or replace function eu_priv.sellos_nombre(p text) returns text
language sql immutable set search_path = '' as $$
  select nullif(left(trim(regexp_replace(coalesce(p, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), 60), '')
$$;

-- Tarjeta llena: guarda el premio y empieza la siguiente con lo que sobre. Devuelve el premio si ganó.
create or replace function eu_priv.sello_premiar(p_tarjeta uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare t public.eu_sellos_tarjetas; c public.eu_sellos_sitio; v text;
begin
  select x.* into t from public.eu_sellos_tarjetas x where x.id = p_tarjeta for update;
  select x.* into c from public.eu_sellos_sitio x where x.sitio_id = t.sitio_id;
  if t.id is null or c.sitio_id is null then return null; end if;
  while t.sellos >= t.meta loop
    insert into public.eu_sellos_premios (sitio_id, tarjeta_id, premio, meta) values (t.sitio_id, t.id, c.premio, t.meta);
    t.sellos := t.sellos - t.meta; t.meta := c.meta; v := c.premio;
  end loop;
  update public.eu_sellos_tarjetas x set sellos = t.sellos, meta = t.meta where x.id = t.id;
  return v;
end $$;

-- Pone un sello que estaba por confirmar. Si ya estaba puesto, no hace nada (tocar dos veces no da dos sellos).
create or replace function eu_priv.sello_dar(p_id bigint) returns uuid
language plpgsql security definer set search_path = '' as $$
declare m public.eu_sellos; c public.eu_sellos_sitio; t public.eu_sellos_tarjetas; v_n int;
begin
  select x.* into m from public.eu_sellos x where x.id = p_id for update;
  if m.id is null or m.confirmado is not null then return m.tarjeta_id; end if;
  select x.* into c from public.eu_sellos_sitio x where x.sitio_id = m.sitio_id;
  if c.sitio_id is null then return null; end if;
  insert into public.eu_sellos_tarjetas as x (sitio_id, telefono, nombre, meta) values (m.sitio_id, m.telefono, m.nombre, c.meta)
  on conflict (sitio_id, telefono) do update set nombre = coalesce(excluded.nombre, x.nombre), ultimo = now() returning x.* into t;
  v_n := coalesce(m.cantidad, case when c.doble and not exists (select 1 from public.eu_sellos x where x.tarjeta_id = t.id and x.confirmado is not null) then 2 else 1 end);
  update public.eu_sellos x set tarjeta_id = t.id, cantidad = v_n, confirmado = now(), descartado = null where x.id = m.id;
  update public.eu_sellos_tarjetas x set sellos = x.sellos + v_n, meta = case when x.sellos = 0 then c.meta else x.meta end where x.id = t.id;
  if m.huella is not null then
    insert into public.eu_sellos_llaves (huella, tarjeta_id) values (m.huella, t.id)
    on conflict (huella) do update set tarjeta_id = excluded.tarjeta_id;
  end if;
  perform eu_priv.sello_premiar(t.id);
  return t.id;
end $$;

-- Quita un sello. Los de un pedido vuelven a «por confirmar» o quedan descartados; los puestos a mano se borran.
-- false: no se puede, porque con ese sello se ganó un premio que ya se entregó.
create or replace function eu_priv.sello_quitar(p_id bigint, p_descartar boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare m public.eu_sellos; t public.eu_sellos_tarjetas; r public.eu_sellos_premios;
begin
  select x.* into m from public.eu_sellos x where x.id = p_id for update;
  if m.id is null then return true; end if;
  if m.confirmado is null then
    update public.eu_sellos x set descartado = case when p_descartar then coalesce(x.descartado, now()) end where x.id = m.id;
    return true;
  end if;
  select x.* into t from public.eu_sellos_tarjetas x where x.id = m.tarjeta_id for update;
  t.sellos := t.sellos - m.cantidad;
  if t.sellos < 0 and t.sellos + coalesce((select sum(x.meta) from public.eu_sellos_premios x where x.tarjeta_id = t.id and x.entregado is null), 0) < 0 then return false; end if;
  while t.sellos < 0 loop
    select x.* into r from public.eu_sellos_premios x where x.tarjeta_id = t.id and x.entregado is null order by x.id desc limit 1;
    delete from public.eu_sellos_premios x where x.id = r.id;
    t.sellos := t.sellos + r.meta; t.meta := r.meta;
  end loop;
  update public.eu_sellos_tarjetas x set sellos = t.sellos, meta = t.meta where x.id = t.id;
  if m.mano then delete from public.eu_sellos x where x.id = m.id;
  else update public.eu_sellos x set tarjeta_id = null, cantidad = null, confirmado = null, descartado = case when p_descartar then now() end where x.id = m.id;
  end if;
  -- Una tarjeta que nunca llegó a tener nada (un número mal escrito) no se queda en la lista
  delete from public.eu_sellos_tarjetas x where x.id = t.id and x.sellos = 0
    and not exists (select 1 from public.eu_sellos y where y.tarjeta_id = x.id) and not exists (select 1 from public.eu_sellos_premios y where y.tarjeta_id = x.id);
  return true;
end $$;

-- El pedido cambió en Ventas o en Vendedores: su sello lo sigue. Nunca estorba lo que el dueño estaba marcando.
create or replace function eu_priv.sello_de_pedido(p_pedido bigint, p_que text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.eu_sellos;
begin
  select x.* into m from public.eu_sellos x where x.pedido_id = p_pedido;
  if m.id is null then return; end if;
  if p_que = 'dar' then
    if eu_priv.sellos_permitido(m.sitio_id) then perform eu_priv.sello_dar(m.id); end if;
  else perform eu_priv.sello_quitar(m.id, p_que = 'descartar'); end if;
exception when others then raise warning 'sellos: %', sqlerrm;
end $$;

-- Lo mismo con las citas: «Ya vino» pone el sello, cancelarla lo quita y volverla a confirmar lo devuelve
create or replace function eu_priv.sello_cita_cambio() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_id bigint; v_sitio uuid;
begin
  begin
    select x.id, x.sitio_id into v_id, v_sitio from public.eu_sellos x where x.cita_id = new.id;
    if v_id is not null then
      if new.estado = 'atendida' then
        if eu_priv.sellos_permitido(v_sitio) then perform eu_priv.sello_dar(v_id); end if;
      elsif new.estado = 'cancelada' or old.estado in ('atendida', 'cancelada') then perform eu_priv.sello_quitar(v_id, new.estado = 'cancelada'); end if;
    end if;
  exception when others then raise warning 'sellos: %', sqlerrm; end;
  return null;
end $$;
revoke all on function eu_priv.sello_cita_cambio() from public, anon, authenticated;
drop trigger if exists eu_citas_sello on public.eu_citas;
create trigger eu_citas_sello after update of estado on public.eu_citas for each row
  when (old.estado is distinct from new.estado) execute function eu_priv.sello_cita_cambio();

-- Un sello que nadie confirmó en 60 días ya no sirve (el de una cita, 60 días después de la cita)
create or replace function eu_priv.sellos_viejos(p_sitio uuid default null) returns void
language sql security definer set search_path = '' as $$
  delete from public.eu_sellos x where (p_sitio is null or x.sitio_id = p_sitio) and x.confirmado is null and x.creado < now() - interval '60 days'
    and not exists (select 1 from public.eu_citas ci where ci.id = x.cita_id and ci.inicio > now() - interval '60 days');
$$;
revoke all on function eu_priv.sellos_viejos(uuid) from public, anon, authenticated;

-- Un pedido nuevo de alguien que quiere su sello: { llave, tel, nombre }
create or replace function eu_priv.sello_anotar(p_pedido bigint, p_sellos jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.eu_pedidos; c public.eu_sellos_sitio; v_tel text := p_sellos->>'tel'; v_huella text;
begin
  select x.* into p from public.eu_pedidos x where x.id = p_pedido;
  if p.id is null or jsonb_typeof(p_sellos) <> 'object' or v_tel is null or v_tel !~ '^[0-9]{8,15}$' or not eu_priv.sellos_activo(p.sitio_id) then return; end if;
  select x.* into c from public.eu_sellos_sitio x where x.sitio_id = p.sitio_id;
  if p.total < c.minimo and p.total < 500000 then return; end if; -- 500000: el tope con que se anotan los pedidos
  perform eu_priv.sellos_viejos(p.sitio_id);
  if (select count(*) from public.eu_sellos x where x.sitio_id = p.sitio_id and x.telefono = v_tel and x.confirmado is null and x.descartado is null) >= 20 then return; end if;
  v_huella := eu_priv.sellos_huella(p.sitio_id, p_sellos->>'llave');
  insert into public.eu_sellos (sitio_id, pedido_id, telefono, nombre, huella) values (p.sitio_id, p.id, v_tel, eu_priv.sellos_nombre(p_sellos->>'nombre'), v_huella)
  on conflict (pedido_id) do nothing;
end $$;

-- Una tarjeta como la ve el dueño
create or replace function eu_priv.sellos_tarjeta(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', t.id, 'telefono', t.telefono, 'nombre', t.nombre, 'sellos', t.sellos, 'meta', t.meta, 'codigo', t.codigo, 'ultimo', t.ultimo,
    'premios', (select count(*) from public.eu_sellos_premios x where x.tarjeta_id = t.id and x.entregado is null),
    'entregados', (select count(*) from public.eu_sellos_premios x where x.tarjeta_id = t.id and x.entregado is not null))
  from public.eu_sellos_tarjetas t where t.id = p_id
$$;
revoke all on function eu_priv.sellos_permitido(uuid), eu_priv.sellos_activo(uuid), eu_priv.sellos_dueno(uuid), eu_priv.sellos_huella(uuid, text),
  eu_priv.sellos_nombre(text), eu_priv.sello_premiar(uuid), eu_priv.sello_dar(bigint), eu_priv.sello_quitar(bigint, boolean),
  eu_priv.sello_de_pedido(bigint, text), eu_priv.sello_anotar(bigint, jsonb), eu_priv.sellos_tarjeta(uuid) from public, anon, authenticated;

/* ---------- Página del negocio ---------- */
-- Las reglas y la tarjeta de este teléfono (si la tiene). p_codigo: el del enlace que le mandó el dueño.
create or replace function public.eu_sellos_pagina(p_sitio uuid, p_llave text default null, p_codigo text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.eu_sellos_sitio; t public.eu_sellos_tarjetas; v_huella text := eu_priv.sellos_huella(p_sitio, p_llave); v_pend int := 0;
begin
  if not eu_priv.sellos_activo(p_sitio) then return jsonb_build_object('activo', false); end if;
  select x.* into c from public.eu_sellos_sitio x where x.sitio_id = p_sitio;
  if v_huella is not null then
    if p_codigo ~ '^[0-9a-f]{20}$' then
      insert into public.eu_sellos_llaves (huella, tarjeta_id) select v_huella, x.id from public.eu_sellos_tarjetas x where x.codigo = p_codigo and x.sitio_id = p_sitio
      on conflict (huella) do update set tarjeta_id = excluded.tarjeta_id;
    end if;
    select x.* into t from public.eu_sellos_llaves l join public.eu_sellos_tarjetas x on x.id = l.tarjeta_id where l.huella = v_huella and x.sitio_id = p_sitio;
    select count(*) into v_pend from public.eu_sellos x left join public.eu_pedidos p on p.id = x.pedido_id left join public.eu_citas ci on ci.id = x.cita_id
     where x.huella = v_huella and x.sitio_id = p_sitio and x.confirmado is null and x.descartado is null and coalesce(p.estado <> 'cancelado', ci.estado <> 'cancelada', false);
  end if;
  return jsonb_build_object('activo', true, 'meta', c.meta, 'premio', c.premio, 'emoji', c.emoji, 'minimo', c.minimo, 'doble', c.doble,
    'tarjeta', case when t.id is not null or v_pend > 0 then jsonb_build_object(
      'puesta', t.id is not null, 'sellos', coalesce(t.sellos, 0), 'meta', coalesce(t.meta, c.meta), 'pendientes', v_pend,
      'total', (select coalesce(sum(x.cantidad), 0) from public.eu_sellos x where x.tarjeta_id = t.id and x.confirmado is not null),
      'premios', (select coalesce(jsonb_agg(x.premio order by x.id), '[]'::jsonb) from public.eu_sellos_premios x where x.tarjeta_id = t.id and x.entregado is null),
      'ganados', (select count(*) from public.eu_sellos_premios x where x.tarjeta_id = t.id)) end);
end $$;

-- Quien acaba de apartar una cita en la página quiere su sello. El id de la cita solo lo tiene su teléfono.
create or replace function public.eu_sello_cita(p_sitio uuid, p_cita uuid, p_sellos jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare ci public.eu_citas; c public.eu_sellos_sitio; v_tel text := p_sellos->>'tel'; v_total numeric;
begin
  select x.* into ci from public.eu_citas x where x.id = p_cita and x.sitio_id = p_sitio and x.origen = 'pagina' and x.estado in ('pendiente', 'confirmada') and x.creado > now() - interval '1 hour';
  if ci.id is null or jsonb_typeof(p_sellos) is distinct from 'object' or v_tel is null or v_tel !~ '^[0-9]{8,15}$' or not eu_priv.sellos_activo(p_sitio) then return; end if;
  if right(regexp_replace(ci.telefono, '[^0-9]', '', 'g'), 7) <> right(v_tel, 7) then return; end if; -- el mismo teléfono de la cita
  select x.* into c from public.eu_sellos_sitio x where x.sitio_id = p_sitio;
  v_total := case when ci.datos->>'total' ~ '^[0-9]{1,9}(\.[0-9]+)?$' then (ci.datos->>'total')::numeric else 0 end;
  if v_total > 0 and v_total < c.minimo then return; end if; -- sin precio: lo decide el dueño al confirmar
  perform eu_priv.sellos_viejos(p_sitio);
  if (select count(*) from public.eu_sellos x where x.sitio_id = p_sitio and x.telefono = v_tel and x.confirmado is null and x.descartado is null) >= 20 then return; end if;
  insert into public.eu_sellos (sitio_id, cita_id, telefono, nombre, huella)
  values (p_sitio, ci.id, v_tel, eu_priv.sellos_nombre(p_sellos->>'nombre'), eu_priv.sellos_huella(p_sitio, p_sellos->>'llave')) on conflict (cita_id) do nothing;
end $$;

-- Quien compra borra su tarjeta y todo lo suyo de este negocio
create or replace function public.eu_sellos_borrar(p_sitio uuid, p_llave text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_huella text := eu_priv.sellos_huella(p_sitio, p_llave);
begin
  if v_huella is null then return; end if;
  delete from public.eu_sellos_tarjetas x using public.eu_sellos_llaves l where l.huella = v_huella and x.id = l.tarjeta_id and x.sitio_id = p_sitio;
  delete from public.eu_sellos x where x.huella = v_huella and x.sitio_id = p_sitio;
end $$;

-- Igual que antes (sql/2026-12-22b_vendedores.sql) más el sello por confirmar de quien tiene tarjeta. Las páginas
-- abiertas que todavía no mandan el dato nuevo siguen funcionando.
drop function if exists public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric, text, text);
drop function if exists public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric, text, text, jsonb);
create function public.eu_registrar_pedido(
  p_sitio uuid, p_items jsonb, p_total numeric, p_tipo text default null, p_pago text default null,
  p_stock jsonb default null, p_tasa numeric default null,
  p_vendedor text default null, p_cliente text default null, p_sellos jsonb default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_items jsonb; v_cab jsonb; v_ip text; v_huella text; v_descontar boolean; v_hoy date;
  v_ven public.eu_vendedores; v_canal text; v_cliente text; v_total numeric; v_base numeric; v_pedido bigint;
begin
  if p_sitio is null or p_items is null or jsonb_typeof(p_items) <> 'array' then return; end if;
  select coalesce(contenido->'stock'->>'descontar', 'true') <> 'false' into v_descontar
    from public.eu_sitios where id = p_sitio and estado = 'activo';
  if not found then return; end if;
  if (select count(*) from public.eu_pedidos where sitio_id = p_sitio and creado > now() - interval '10 minutes') >= 40 then return; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'nombre', left(trim(it->>'nombre'), 120),
           'cantidad', case when (it->>'cantidad') ~ '^[0-9]{1,6}(\.[0-9]+)?$' then least(greatest(round((it->>'cantidad')::numeric), 1), 200)::int else 1 end,
           'precio', case when (it->>'precio') ~ '^[0-9]{1,9}(\.[0-9]+)?$' then round(least((it->>'precio')::numeric, 20000), 2) else 0 end)), '[]'::jsonb)
    into v_items
    from (select e as it from jsonb_array_elements(p_items) e limit 60) x
   where jsonb_typeof(it) = 'object' and coalesce(trim(it->>'nombre'), '') <> '';
  if jsonb_array_length(v_items) = 0 then return; end if;
  v_total := case when p_total is null or p_total < 0 then 0 else round(least(p_total, 500000), 2) end;
  -- De qué vendedor es: del que ya tiene a ese cliente y, si no lo tiene nadie, del enlace con el que entró
  if (p_vendedor is not null or p_cliente is not null) and eu_priv.vendedores_activo(p_sitio) then
    v_cliente := eu_priv.vendedor_huella(p_sitio, p_cliente);
    select v.* into v_ven from public.eu_vendedor_clientes c join public.eu_vendedores v on v.id = c.vendedor_id
     where c.sitio_id = p_sitio and c.huella = v_cliente and v.activo;
    if v_ven.id is null then
      select v.* into v_ven from public.eu_vendedores v
       where v.sitio_id = p_sitio and v.activo and v.etiqueta = lower(split_part(p_vendedor, '-', 1));
    end if;
    if v_ven.id is not null then
      v_canal := lower(split_part(coalesce(p_vendedor, ''), '-', 2));
      if v_canal not in ('ig', 'fb', 'tt', 'wa') or v_ven.etiqueta <> lower(split_part(p_vendedor, '-', 1)) then v_canal := null; end if;
      -- La comisión es sobre los productos, ya con el descuento y sin el delivery
      select least(v_total, coalesce(sum((it->>'cantidad')::int * (it->>'precio')::numeric), 0)) into v_base from jsonb_array_elements(v_items) it;
    end if;
  end if;
  insert into public.eu_pedidos (sitio_id, total, tipo, pago, items, tasa, vendedor_id, canal, comision, base_comision, cliente_huella)
  values (p_sitio, v_total,
          left(nullif(trim(coalesce(p_tipo, '')), ''), 40), left(nullif(trim(coalesce(p_pago, '')), ''), 60), v_items,
          case when p_tasa > 0 and p_tasa < 10000000 then round(p_tasa, 4) end,
          v_ven.id, v_canal, v_ven.comision, v_base, v_cliente)
  returning id into v_pedido;
  -- El sello de su tarjeta queda por confirmar. Si algo falla aquí, el pedido se guarda igual.
  if p_sellos is not null then
    begin perform eu_priv.sello_anotar(v_pedido, p_sellos);
    exception when others then raise warning 'sellos: %', sqlerrm; end;
  end if;
  delete from public.eu_pedidos where sitio_id = p_sitio and creado < now() - interval '400 days';

  if not v_descontar or p_stock is null or jsonb_typeof(p_stock) <> 'array' or jsonb_array_length(p_stock) = 0 then return; end if;
  if not exists (select 1 from public.eu_stock where sitio_id = p_sitio) then return; end if;
  begin
    v_cab := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then v_cab := null;
  end;
  v_ip := nullif(trim(coalesce(v_cab->>'cf-connecting-ip', v_cab->>'x-real-ip', split_part(coalesce(v_cab->>'x-forwarded-for', ''), ',', 1))), '');
  if v_ip is not null then
    v_huella := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex');
    delete from eu_priv.stock_huellas where creado < now() - interval '1 day';
    if (select count(*) from eu_priv.stock_huellas where huella = v_huella and sitio_id = p_sitio and creado > now() - interval '1 hour') >= 8 then return; end if;
    insert into eu_priv.stock_huellas (huella, sitio_id) values (v_huella, p_sitio);
  end if;
  -- Lo que vuelve solo cada día arranca el día con su cantidad (en la zona horaria del negocio)
  v_hoy := (now() at time zone eu_priv.zona_sitio(p_sitio))::date;
  update public.eu_stock s
     set cantidad = s.diario, dia = v_hoy, actualizado = now()
   where s.sitio_id = p_sitio and s.diario is not null and (s.dia is null or s.dia < v_hoy);
  update public.eu_stock s
     set cantidad = greatest(0, s.cantidad - x.n), actualizado = now()
    from (select left(e->>'clave', 200) as clave,
                 least(sum(case when (e->>'cantidad') ~ '^[0-9]{1,6}(\.[0-9]+)?$' then least(greatest(round((e->>'cantidad')::numeric), 1), 200)::int else 1 end), 1000)::int as n
            from (select e from jsonb_array_elements(p_stock) e limit 60) y
           where jsonb_typeof(e) = 'object' and coalesce(e->>'clave', '') <> ''
           group by 1) x
   where s.sitio_id = p_sitio and s.clave = x.clave;
end $$;
revoke all on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric, text, text, jsonb) from public;
grant execute on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric, text, text, jsonb) to anon, authenticated, service_role;

-- Igual que antes, y el sello del pedido lo acompaña: entregado lo pone, cancelado lo quita, deshacer lo devuelve
create or replace function public.eu_pedido_estado(p_id bigint, p_estado text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_estado is null or p_estado not in ('nuevo', 'listo', 'cancelado') then
    raise exception 'Estado inválido' using errcode = '22023';
  end if;
  update public.eu_pedidos p set estado = p_estado
   where p.id = p_id and exists (select 1 from public.eu_sitios s where s.id = p.sitio_id and s.dueno = (select auth.uid()));
  if not found then raise exception 'No encontramos ese pedido' using errcode = 'P0002'; end if;
  perform eu_priv.sello_de_pedido(p_id, case p_estado when 'listo' then 'dar' when 'cancelado' then 'descartar' else 'devolver' end);
end $$;
revoke all on function public.eu_pedido_estado(bigint, text) from public, anon;
grant execute on function public.eu_pedido_estado(bigint, text) to authenticated;

create or replace function public.eu_venta_cobrada(p_pedido bigint, p_cobrada boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.eu_pedidos;
begin
  select p.* into v from public.eu_pedidos p where p.id = p_pedido;
  perform eu_priv.vendedores_dueno(v.sitio_id);
  if v.vendedor_id is null then raise exception 'Esa venta no tiene vendedor' using errcode = 'P0001'; end if;
  update public.eu_pedidos p set cobrado = case when p_cobrada then coalesce(p.cobrado, now()) end where p.id = p_pedido;
  -- Con la primera venta cobrada, el cliente queda a nombre del vendedor
  if p_cobrada and v.cliente_huella is not null then
    insert into public.eu_vendedor_clientes (sitio_id, huella, vendedor_id) values (v.sitio_id, v.cliente_huella, v.vendedor_id) on conflict do nothing;
  end if;
  -- Pagada: también queda puesto su sello. Si se desmarca y no está entregada, vuelve a «por confirmar».
  if p_cobrada then perform eu_priv.sello_de_pedido(p_pedido, 'dar');
  elsif v.estado <> 'listo' then perform eu_priv.sello_de_pedido(p_pedido, 'devolver'); end if;
end $$;
revoke all on function public.eu_venta_cobrada(bigint, boolean) from public, anon;
grant execute on function public.eu_venta_cobrada(bigint, boolean) to authenticated;

/* ---------- Panel del dueño ---------- */
create or replace function public.eu_sellos_panel(p_sitio uuid, p_buscar text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_pend jsonb; v_prem jsonb; v_tar jsonb; v_tel text := nullif(regexp_replace(left(coalesce(p_buscar, ''), 40), '[^0-9]', '', 'g'), '');
  v_nom text := lower(eu_priv.sellos_nombre(p_buscar)); v_mes timestamptz;
begin
  perform eu_priv.sellos_dueno(p_sitio);
  v_tel := nullif(ltrim(v_tel, '0'), ''); -- 0414… se busca como 414…: la tarjeta lleva el código del país
  v_mes := date_trunc('month', now() at time zone eu_priv.zona_sitio(p_sitio)) at time zone eu_priv.zona_sitio(p_sitio);
  select coalesce(jsonb_agg(to_jsonb(y) order by y.creado desc), '[]'::jsonb) into v_pend from (
    select x.id, x.pedido_id as pedido, x.cita_id as cita, ci.inicio, x.creado, x.telefono, x.nombre, p.tipo,
        coalesce(p.total, case when ci.datos->>'total' ~ '^[0-9]{1,9}(\.[0-9]+)?$' then (ci.datos->>'total')::numeric end) as total,
        coalesce(p.items, jsonb_build_array(jsonb_build_object('nombre', ci.servicio, 'cantidad', 1))) as items, t.sellos as lleva, t.meta
      from public.eu_sellos x left join public.eu_pedidos p on p.id = x.pedido_id left join public.eu_citas ci on ci.id = x.cita_id
      left join public.eu_sellos_tarjetas t on t.sitio_id = x.sitio_id and t.telefono = x.telefono
     where x.sitio_id = p_sitio and x.confirmado is null and x.descartado is null and coalesce(p.estado <> 'cancelado', ci.estado <> 'cancelada', false) order by x.creado desc limit 200) y;
  select coalesce(jsonb_agg(to_jsonb(y) order by y.ganado), '[]'::jsonb) into v_prem from (
    select x.id, x.premio, x.ganado, t.telefono, t.nombre, t.codigo from public.eu_sellos_premios x join public.eu_sellos_tarjetas t on t.id = x.tarjeta_id
     where x.sitio_id = p_sitio and x.entregado is null order by x.ganado limit 200) y;
  select coalesce(jsonb_agg(eu_priv.sellos_tarjeta(y.id) order by y.ultimo desc), '[]'::jsonb) into v_tar from (
    select t.id, t.ultimo from public.eu_sellos_tarjetas t
     where t.sitio_id = p_sitio and ((v_tel is null and v_nom is null) or (v_tel is not null and position(v_tel in t.telefono) > 0)
       or (v_tel is null and position(v_nom in lower(coalesce(t.nombre, ''))) > 0))
     order by t.ultimo desc limit 300) y;
  return jsonb_build_object('permitido', eu_priv.sellos_permitido(p_sitio),
    'reglas', (select jsonb_build_object('activo', x.activo, 'meta', x.meta, 'premio', x.premio, 'emoji', x.emoji, 'minimo', x.minimo, 'doble', x.doble) from public.eu_sellos_sitio x where x.sitio_id = p_sitio),
    'pendientes', v_pend, 'premios', v_prem, 'tarjetas', v_tar,
    'cifras', jsonb_build_object('tarjetas', (select count(*) from public.eu_sellos_tarjetas x where x.sitio_id = p_sitio),
      'sellos_mes', (select coalesce(sum(x.cantidad), 0) from public.eu_sellos x where x.sitio_id = p_sitio and x.confirmado >= v_mes),
      'entregados', (select count(*) from public.eu_sellos_premios x where x.sitio_id = p_sitio and x.entregado is not null)));
end $$;

create or replace function public.eu_sellos_guardar(p_sitio uuid, p_activo boolean, p_meta int, p_premio text, p_emoji text default null, p_minimo numeric default 0, p_doble boolean default false)
returns void language plpgsql security definer set search_path = '' as $$
declare v_premio text := left(coalesce(trim(regexp_replace(coalesce(p_premio, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), ''), 80); v_id uuid;
begin
  perform eu_priv.sellos_dueno(p_sitio);
  if coalesce(p_activo, false) then
    if not eu_priv.sellos_permitido(p_sitio) then raise exception 'La tarjeta de sellos viene con el plan Pro' using errcode = 'P0001'; end if;
    if char_length(v_premio) < 3 then raise exception 'Escribe qué se gana tu cliente' using errcode = '22023'; end if;
  end if;
  if p_meta is null or p_meta < 3 or p_meta > 20 then raise exception 'La tarjeta lleva de 3 a 20 sellos' using errcode = '22023'; end if;
  if p_minimo is null or p_minimo < 0 or p_minimo > 100000000 then raise exception 'Revisa la compra mínima' using errcode = '22023'; end if;
  insert into public.eu_sellos_sitio as x (sitio_id, activo, meta, premio, emoji, minimo, doble)
  values (p_sitio, coalesce(p_activo, false), p_meta, v_premio, coalesce(nullif(left(trim(p_emoji), 16), ''), '⭐'), round(p_minimo, 2), coalesce(p_doble, false))
  on conflict (sitio_id) do update set activo = excluded.activo, meta = excluded.meta, premio = excluded.premio, emoji = excluded.emoji,
    minimo = excluded.minimo, doble = excluded.doble, actualizado = now();
  -- A nadie se le aleja el premio: las tarjetas empezadas conservan su meta, salvo que la nueva sea más corta
  if v_premio <> '' then
    for v_id in update public.eu_sellos_tarjetas t set meta = p_meta where t.sitio_id = p_sitio and (t.meta > p_meta or t.sellos = 0) and t.meta <> p_meta returning t.id loop
      perform eu_priv.sello_premiar(v_id);
    end loop;
  end if;
end $$;

-- Pone (true) o quita (false) el sello de un pedido. p_descartar: el pedido no se concretó.
create or replace function public.eu_sello_confirmar(p_id bigint, p_dar boolean, p_descartar boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_sitio uuid; v_tarjeta uuid; v_antes bigint; v_yo uuid;
begin
  select x.sitio_id, x.tarjeta_id into v_sitio, v_yo from public.eu_sellos x where x.id = p_id;
  perform eu_priv.sellos_dueno(v_sitio);
  if not coalesce(p_dar, false) then
    if not eu_priv.sello_quitar(p_id, coalesce(p_descartar, false)) then raise exception 'Con ese sello ganó un premio que ya entregaste' using errcode = 'P0001'; end if;
    return eu_priv.sellos_tarjeta(v_yo);
  end if;
  if not eu_priv.sellos_permitido(v_sitio) then raise exception 'La tarjeta de sellos viene con el plan Pro' using errcode = 'P0001'; end if;
  select coalesce(max(x.id), 0) into v_antes from public.eu_sellos_premios x where x.sitio_id = v_sitio;
  v_tarjeta := eu_priv.sello_dar(p_id);
  return eu_priv.sellos_tarjeta(v_tarjeta) || jsonb_build_object('sello', p_id,
    'gano', (select x.premio from public.eu_sellos_premios x where x.tarjeta_id = v_tarjeta and x.id > v_antes order by x.id desc limit 1));
end $$;

-- Para lo que se vende en el local o por fuera de la página
create or replace function public.eu_sello_mano(p_sitio uuid, p_telefono text, p_nombre text default null, p_cantidad int default 1)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id bigint;
begin
  perform eu_priv.sellos_dueno(p_sitio);
  if not eu_priv.sellos_activo(p_sitio) then raise exception 'Primero activa tu tarjeta de sellos' using errcode = 'P0001'; end if;
  if p_telefono is null or p_telefono !~ '^[0-9]{8,15}$' then raise exception 'Escribe el WhatsApp completo del cliente' using errcode = '22023'; end if;
  if p_cantidad is null or p_cantidad < 1 or p_cantidad > 10 then raise exception 'Puedes sumar de 1 a 10 sellos por vez' using errcode = '22023'; end if;
  insert into public.eu_sellos (sitio_id, telefono, nombre, cantidad, mano) values (p_sitio, p_telefono, eu_priv.sellos_nombre(p_nombre), p_cantidad, true) returning id into v_id;
  return public.eu_sello_confirmar(v_id, true);
end $$;

create or replace function public.eu_sellos_premio(p_id bigint, p_entregado boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_sitio uuid;
begin
  select x.sitio_id into v_sitio from public.eu_sellos_premios x where x.id = p_id;
  perform eu_priv.sellos_dueno(v_sitio);
  update public.eu_sellos_premios x set entregado = case when p_entregado then coalesce(x.entregado, now()) end where x.id = p_id;
end $$;

-- El dueño borra la tarjeta de un cliente (porque se lo pidió o es un número equivocado)
create or replace function public.eu_sellos_tarjeta_borrar(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare t public.eu_sellos_tarjetas;
begin
  select x.* into t from public.eu_sellos_tarjetas x where x.id = p_id;
  perform eu_priv.sellos_dueno(t.sitio_id);
  delete from public.eu_sellos x where x.sitio_id = t.sitio_id and x.telefono = t.telefono;
  delete from public.eu_sellos_tarjetas x where x.id = p_id;
end $$;

revoke all on function public.eu_sellos_pagina(uuid, text, text), public.eu_sello_cita(uuid, uuid, jsonb), public.eu_sellos_borrar(uuid, text), public.eu_sellos_panel(uuid, text),
  public.eu_sellos_guardar(uuid, boolean, int, text, text, numeric, boolean), public.eu_sello_confirmar(bigint, boolean, boolean),
  public.eu_sello_mano(uuid, text, text, int), public.eu_sellos_premio(bigint, boolean), public.eu_sellos_tarjeta_borrar(uuid) from public, anon, authenticated;
grant execute on function public.eu_sellos_pagina(uuid, text, text), public.eu_sello_cita(uuid, uuid, jsonb), public.eu_sellos_borrar(uuid, text) to anon, authenticated;
grant execute on function public.eu_sellos_panel(uuid, text), public.eu_sellos_guardar(uuid, boolean, int, text, text, numeric, boolean),
  public.eu_sello_confirmar(bigint, boolean, boolean), public.eu_sello_mano(uuid, text, text, int), public.eu_sellos_premio(bigint, boolean),
  public.eu_sellos_tarjeta_borrar(uuid) to authenticated;

/* ---------- Limpieza ---------- */
-- El 1 de cada mes: tarjetas sin moverse en 2 años y sellos que nadie confirmó en 60 días
create or replace function eu_priv.sellos_limpiar() returns void
language sql security definer set search_path = '' as $$
  delete from public.eu_sellos_tarjetas where ultimo < now() - interval '2 years';
  select eu_priv.sellos_viejos();
$$;
revoke all on function eu_priv.sellos_limpiar() from public, anon, authenticated;
do $$ begin
  if to_regclass('cron.job') is not null then perform cron.schedule('eu-limpiar-sellos', '55 4 1 * *', 'select eu_priv.sellos_limpiar()'); end if;
end $$;
