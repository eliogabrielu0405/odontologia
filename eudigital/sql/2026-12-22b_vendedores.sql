-- Vendedores (Vitrina Neón, Boutique y Tecnología; plan Pro o prueba gratis).
-- El dueño los prende en su panel y agrega hasta 10. Cada vendedor tiene:
--   · una etiqueta pública para su enlace (?v=ana, ?v=ana-ig…), y
--   · un código privado de 8 letras y números con el que solo mira SUS ventas en /vendedores/.
-- La venta cuenta para la comisión cuando el dueño la marca «cobrada». Nadie toca las tablas directo:
-- todo pasa por las funciones de abajo.

create table if not exists public.eu_vendedores_sitio (
  sitio_id uuid primary key references public.eu_sitios(id) on delete cascade,
  activo boolean not null default false,
  sal text not null default encode(extensions.gen_random_bytes(16), 'hex')
);
create table if not exists public.eu_vendedores (
  id uuid primary key default gen_random_uuid(),
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 40),
  etiqueta text not null check (etiqueta ~ '^[a-z0-9]{1,24}$'),
  codigo text not null unique check (codigo ~ '^[A-Z0-9]{8}$'),
  comision numeric(5,2) not null default 10 check (comision between 0 and 100),
  activo boolean not null default true,
  creado timestamptz not null default now(),
  unique (sitio_id, etiqueta)
);
-- De quién es cada cliente. No se guarda su teléfono: solo una huella que cambia en cada negocio.
create table if not exists public.eu_vendedor_clientes (
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  huella text not null,
  vendedor_id uuid not null references public.eu_vendedores(id) on delete cascade,
  creado timestamptz not null default now(),
  primary key (sitio_id, huella)
);
create index if not exists eu_vendedor_clientes_vendedor on public.eu_vendedor_clientes (vendedor_id);

alter table public.eu_pedidos
  add column if not exists vendedor_id uuid references public.eu_vendedores(id) on delete set null,
  add column if not exists canal text,
  add column if not exists comision numeric(5,2),       -- el % de ese día: si después cambia, esta venta no
  add column if not exists base_comision numeric(12,2), -- productos con descuento, sin delivery
  add column if not exists cobrado timestamptz,
  add column if not exists cliente_huella text;
create index if not exists eu_pedidos_vendedor on public.eu_pedidos (vendedor_id, cobrado) where vendedor_id is not null;

alter table public.eu_vendedores_sitio enable row level security;
alter table public.eu_vendedores enable row level security;
alter table public.eu_vendedor_clientes enable row level security;
revoke all on public.eu_vendedores_sitio, public.eu_vendedores, public.eu_vendedor_clientes from public, anon, authenticated;

create table if not exists eu_priv.vendedor_intentos (origen text not null, creado timestamptz not null default now());
create index if not exists vendedor_intentos_origen on eu_priv.vendedor_intentos (origen, creado);
alter table eu_priv.vendedor_intentos enable row level security;

/* ---------- Ayudas internas ---------- */
-- ¿Esta página puede usar vendedores? (plantilla y plan)
create or replace function eu_priv.vendedores_permitido(p_sitio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.eu_sitios s join public.eu_cuentas c on c.sitio_id = coalesce(s.principal, s.id)
    where s.id = p_sitio and s.estado = 'activo' and s.plantilla in ('neon', 'boutique', 'tecnologia') and c.plan in ('premium', 'prueba'))
$$;
create or replace function eu_priv.vendedores_activo(p_sitio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select eu_priv.vendedores_permitido(p_sitio) and exists (select 1 from public.eu_vendedores_sitio x where x.sitio_id = p_sitio and x.activo)
$$;
-- El teléfono, por sus últimos 10 números (0414…, +58 414… y 414… son el mismo)
create or replace function eu_priv.vendedor_huella(p_sitio uuid, p_telefono text) returns text
language sql stable security definer set search_path = '' as $$
  select encode(sha256(convert_to(x.sal || ':' || right(t.n, 10), 'UTF8')), 'hex')
    from public.eu_vendedores_sitio x, (select regexp_replace(left(coalesce(p_telefono, ''), 40), '[^0-9]', '', 'g') as n) t
   where x.sitio_id = p_sitio and char_length(t.n) between 7 and 15
$$;
create or replace function eu_priv.vendedor_codigo() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare v text; b bytea;
begin
  loop
    b := extensions.gen_random_bytes(8);
    select string_agg(substr('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', (get_byte(b, i) % 32) + 1, 1), '') into v from generate_series(0, 7) i;
    exit when not exists (select 1 from public.eu_vendedores where codigo = v);
  end loop;
  return v;
end $$;
create or replace function eu_priv.vendedores_dueno(p_sitio uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not exists (select 1 from public.eu_sitios s where s.id = p_sitio and s.dueno = auth.uid()) then
    raise exception 'No encontramos esa página' using errcode = 'P0002';
  end if;
end $$;
revoke all on function eu_priv.vendedores_permitido(uuid), eu_priv.vendedores_activo(uuid), eu_priv.vendedor_huella(uuid, text),
  eu_priv.vendedor_codigo(), eu_priv.vendedores_dueno(uuid) from public, anon, authenticated;

/* ---------- Página del cliente ---------- */
-- ¿Hay vendedores prendidos? ¿De quién es esta visita? p_guardado: el que ya recuerda este teléfono (manda
-- sobre el del enlace: el cliente es del primero que lo trajo).
create or replace function public.eu_vendedor_pagina(p_sitio uuid, p_guardado text default null, p_enlace text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v jsonb;
begin
  if not eu_priv.vendedores_activo(p_sitio) then return jsonb_build_object('activo', false); end if;
  select jsonb_build_object('v', x.etiqueta, 'nombre', x.nombre) into v from public.eu_vendedores x
   where x.sitio_id = p_sitio and x.activo and x.etiqueta in (lower(split_part(p_guardado, '-', 1)), lower(split_part(p_enlace, '-', 1)))
   order by (x.etiqueta = lower(split_part(coalesce(p_guardado, ''), '-', 1))) desc limit 1;
  return jsonb_build_object('activo', true, 'vendedor', v);
end $$;

-- Igual que antes (sql/2026-12-06_inventario.sql) más de qué vendedor es el pedido. Las páginas abiertas que
-- todavía no mandan los dos datos nuevos siguen funcionando.
drop function if exists public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric);
create function public.eu_registrar_pedido(
  p_sitio uuid, p_items jsonb, p_total numeric, p_tipo text default null, p_pago text default null,
  p_stock jsonb default null, p_tasa numeric default null,
  p_vendedor text default null, p_cliente text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_items jsonb; v_cab jsonb; v_ip text; v_huella text; v_descontar boolean; v_hoy date;
  v_ven public.eu_vendedores; v_canal text; v_cliente text; v_total numeric; v_base numeric;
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
          v_ven.id, v_canal, v_ven.comision, v_base, v_cliente);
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
revoke all on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric, text, text) from public;
grant execute on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric, text, text) to anon, authenticated, service_role;

/* ---------- Panel del dueño ---------- */
create or replace function public.eu_vendedores_panel(p_sitio uuid, p_mes text default null)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_zona text; v_d timestamptz; v_h timestamptz; v_mes date; v_ven jsonb; v_ventas jsonb;
begin
  perform eu_priv.vendedores_dueno(p_sitio);
  v_zona := eu_priv.zona_sitio(p_sitio);
  v_mes := case when p_mes ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$' then (p_mes || '-01')::date else date_trunc('month', now() at time zone v_zona)::date end;
  v_d := v_mes::timestamp at time zone v_zona; v_h := (v_mes + interval '1 month')::timestamp at time zone v_zona;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.activo desc, t.creado), '[]'::jsonb) into v_ven from (
    select v.id, v.nombre, v.etiqueta, case when v.activo then v.codigo end as codigo, v.comision, v.activo, v.creado,
           (select count(*) from public.eu_vendedor_clientes c where c.vendedor_id = v.id) as clientes, x.*
      from public.eu_vendedores v cross join lateral (
        select count(*) filter (where p.cobrado >= v_d and p.cobrado < v_h) as cobradas,
               coalesce(sum(p.base_comision) filter (where p.cobrado >= v_d and p.cobrado < v_h), 0) as vendido,
               coalesce(sum(round(p.base_comision * p.comision / 100, 2)) filter (where p.cobrado >= v_d and p.cobrado < v_h), 0) as ganado,
               count(*) filter (where p.cobrado is null) as pendientes,
               coalesce(sum(p.base_comision) filter (where p.cobrado is null), 0) as por_cobrar
          from public.eu_pedidos p where p.vendedor_id = v.id and p.estado <> 'cancelado') x
     where v.sitio_id = p_sitio and (v.activo or x.cobradas > 0 or x.pendientes > 0)) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.creado desc), '[]'::jsonb) into v_ventas from (
    select p.id, p.creado, p.total, p.base_comision as base, p.comision, p.canal, p.cobrado, p.tipo, p.items, p.vendedor_id
      from public.eu_pedidos p
     where p.sitio_id = p_sitio and p.estado <> 'cancelado'
       and ((p.vendedor_id is not null and p.cobrado is null) or (p.cobrado >= v_d and p.cobrado < v_h) or (p.vendedor_id is null and p.creado >= v_d and p.creado < v_h))
     order by p.creado desc limit 1000) t;
  return jsonb_build_object('permitido', eu_priv.vendedores_permitido(p_sitio), 'mes', to_char(v_mes, 'YYYY-MM'),
    'activo', coalesce((select x.activo from public.eu_vendedores_sitio x where x.sitio_id = p_sitio), false),
    'maximo', 10, 'vendedores', v_ven, 'ventas', v_ventas);
end $$;

create or replace function public.eu_vendedores_activar(p_sitio uuid, p_activo boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform eu_priv.vendedores_dueno(p_sitio);
  if p_activo and not eu_priv.vendedores_permitido(p_sitio) then raise exception 'Vendedores viene con el plan Pro' using errcode = 'P0001'; end if;
  insert into public.eu_vendedores_sitio (sitio_id, activo) values (p_sitio, coalesce(p_activo, false))
  on conflict (sitio_id) do update set activo = excluded.activo;
end $$;

-- Agrega (p_id vacío), cambia o vuelve a activar un vendedor. Máximo 10 activos.
create or replace function public.eu_vendedor_guardar(p_sitio uuid, p_id uuid, p_nombre text, p_comision numeric)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_nombre text := left(trim(regexp_replace(coalesce(p_nombre, ''), '[[:cntrl:][:space:]]+', ' ', 'g')), 40); v_base text; v_et text; v_id uuid; i int := 1;
begin
  perform eu_priv.vendedores_dueno(p_sitio);
  if not eu_priv.vendedores_activo(p_sitio) then raise exception 'Primero activa los vendedores' using errcode = 'P0001'; end if;
  if v_nombre = '' then raise exception 'Escribe el nombre del vendedor' using errcode = '22023'; end if;
  if p_comision is null or p_comision < 0 or p_comision > 100 then raise exception 'La comisión va de 0 a 100' using errcode = '22023'; end if;
  perform 1 from public.eu_vendedores_sitio x where x.sitio_id = p_sitio for update; -- de a uno, para que nunca pasen de 10
  if (select count(*) from public.eu_vendedores v where v.sitio_id = p_sitio and v.activo and v.id is distinct from p_id) >= 10 then
    raise exception 'Ya tienes 10 vendedores, que es el máximo' using errcode = 'P0001';
  end if;
  if p_id is not null then
    update public.eu_vendedores v set nombre = v_nombre, comision = round(p_comision, 2),
           codigo = case when v.activo then v.codigo else eu_priv.vendedor_codigo() end, activo = true
     where v.id = p_id and v.sitio_id = p_sitio returning v.id into v_id;
    if v_id is null then raise exception 'No encontramos ese vendedor' using errcode = 'P0002'; end if;
    return v_id; -- su enlace no cambia: ya lo compartió
  end if;
  if (select count(*) from public.eu_vendedores v where v.sitio_id = p_sitio) >= 200 then raise exception 'Llegaste al máximo de vendedores' using errcode = 'P0001'; end if;
  v_base := left(regexp_replace(translate(lower(split_part(v_nombre, ' ', 1)), 'áàâãäéèêëíìîïóòôõöúùûüñç', 'aaaaaeeeeiiiiooooouuuunc'), '[^a-z0-9]', '', 'g'), 20);
  if v_base = '' then v_base := 'vendedor'; end if;
  v_et := v_base;
  while exists (select 1 from public.eu_vendedores v where v.sitio_id = p_sitio and v.etiqueta = v_et) loop i := i + 1; v_et := v_base || i; end loop;
  insert into public.eu_vendedores (sitio_id, nombre, etiqueta, codigo, comision)
  values (p_sitio, v_nombre, v_et, eu_priv.vendedor_codigo(), round(p_comision, 2)) returning id into v_id;
  return v_id;
end $$;

-- Quita a un vendedor: su enlace y su código dejan de servir, sus ventas quedan y sus clientes pasan a otro (o a nadie)
create or replace function public.eu_vendedor_quitar(p_id uuid, p_pasar_a uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_sitio uuid;
begin
  select v.sitio_id into v_sitio from public.eu_vendedores v where v.id = p_id;
  perform eu_priv.vendedores_dueno(v_sitio);
  if p_pasar_a is not null then
    if p_pasar_a = p_id or not exists (select 1 from public.eu_vendedores v where v.id = p_pasar_a and v.sitio_id = v_sitio and v.activo) then
      raise exception 'No encontramos ese vendedor' using errcode = 'P0002';
    end if;
    update public.eu_vendedor_clientes c set vendedor_id = p_pasar_a where c.vendedor_id = p_id;
  else
    delete from public.eu_vendedor_clientes c where c.vendedor_id = p_id;
  end if;
  update public.eu_vendedores v set activo = false where v.id = p_id;
end $$;

create or replace function public.eu_vendedor_codigo_nuevo(p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_sitio uuid; v text;
begin
  select x.sitio_id into v_sitio from public.eu_vendedores x where x.id = p_id and x.activo;
  perform eu_priv.vendedores_dueno(v_sitio);
  v := eu_priv.vendedor_codigo();
  update public.eu_vendedores x set codigo = v where x.id = p_id;
  return v;
end $$;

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
end $$;

-- Pasa una venta (y su cliente) a otro vendedor, o la deja sin vendedor
create or replace function public.eu_venta_vendedor(p_pedido bigint, p_vendedor uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v public.eu_pedidos; v_ven public.eu_vendedores;
begin
  select p.* into v from public.eu_pedidos p where p.id = p_pedido;
  perform eu_priv.vendedores_dueno(v.sitio_id);
  if p_vendedor is null then
    update public.eu_pedidos p set vendedor_id = null, canal = null, comision = null, base_comision = null, cobrado = null where p.id = p_pedido;
    delete from public.eu_vendedor_clientes c where c.sitio_id = v.sitio_id and c.huella = v.cliente_huella and c.vendedor_id = v.vendedor_id;
    return;
  end if;
  select x.* into v_ven from public.eu_vendedores x where x.id = p_vendedor and x.sitio_id = v.sitio_id and x.activo;
  if v_ven.id is null then raise exception 'No encontramos ese vendedor' using errcode = 'P0002'; end if;
  update public.eu_pedidos p set vendedor_id = v_ven.id, comision = v_ven.comision, canal = null,
         base_comision = coalesce(p.base_comision, (select least(p.total, coalesce(sum((it->>'cantidad')::int * (it->>'precio')::numeric), 0)) from jsonb_array_elements(p.items) it))
   where p.id = p_pedido;
  if v.cliente_huella is not null then
    insert into public.eu_vendedor_clientes (sitio_id, huella, vendedor_id) values (v.sitio_id, v.cliente_huella, v_ven.id)
    on conflict (sitio_id, huella) do update set vendedor_id = excluded.vendedor_id;
  end if;
end $$;

-- Una venta que entró directo por WhatsApp, anotada a mano: ya cobrada, cuenta también en los reportes
create or replace function public.eu_venta_anotar(p_vendedor uuid, p_monto numeric, p_nota text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v public.eu_vendedores; v_monto numeric := round(p_monto, 2); v_id bigint;
begin
  select x.* into v from public.eu_vendedores x where x.id = p_vendedor and x.activo;
  perform eu_priv.vendedores_dueno(v.sitio_id);
  if not eu_priv.vendedores_activo(v.sitio_id) then raise exception 'Primero activa los vendedores' using errcode = 'P0001'; end if;
  if v_monto is null or v_monto <= 0 or v_monto > 500000 then raise exception 'Escribe el monto de la venta' using errcode = '22023'; end if;
  insert into public.eu_pedidos (sitio_id, total, tipo, items, estado, vendedor_id, comision, base_comision, cobrado)
  values (v.sitio_id, v_monto, 'Anotada a mano', jsonb_build_array(jsonb_build_object('nombre', coalesce(nullif(left(trim(p_nota), 120), ''), 'Venta por WhatsApp'), 'cantidad', 1, 'precio', v_monto)),
          'listo', v.id, v.comision, v_monto, now()) returning id into v_id;
  return v_id;
end $$;

/* ---------- Página del vendedor (/vendedores/): solo mirar ---------- */
-- Con su código ve sus ventas y su comisión. Nada de otros vendedores ni del negocio, y nada se puede cambiar.
-- Código que no existe: null. 10 errados por conexión en una hora: a esperar.
create or replace function public.eu_vendedor_ver(p_codigo text, p_mes text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.eu_vendedores; v_cab jsonb; v_ip text; v_origen text; v_zona text; v_mes date; v_d timestamptz; v_h timestamptz; v_ventas jsonb; v_tot jsonb;
begin
  begin v_cab := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then v_cab := null; end;
  v_ip := nullif(trim(coalesce(v_cab->>'cf-connecting-ip', v_cab->>'x-real-ip', split_part(coalesce(v_cab->>'x-forwarded-for', ''), ',', 1))), '');
  v_origen := encode(sha256(convert_to(coalesce(v_ip, 'sin-ip'), 'UTF8')), 'hex');
  if (select count(*) from eu_priv.vendedor_intentos i where i.origen = v_origen and i.creado > now() - interval '1 hour') >= 10 then
    raise exception 'Hiciste muchos intentos. Espera una hora y vuelve a probar.' using errcode = 'P0001';
  end if;
  select x.* into v from public.eu_vendedores x where x.codigo = upper(regexp_replace(left(coalesce(p_codigo, ''), 40), '[^A-Za-z0-9]', '', 'g')) and x.activo;
  if v.id is null then
    insert into eu_priv.vendedor_intentos (origen) values (v_origen);
    delete from eu_priv.vendedor_intentos i where i.creado < now() - interval '1 day';
    return null;
  end if;
  v_zona := eu_priv.zona_sitio(v.sitio_id);
  v_mes := case when p_mes ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$' then (p_mes || '-01')::date else date_trunc('month', now() at time zone v_zona)::date end;
  v_d := v_mes::timestamp at time zone v_zona; v_h := (v_mes + interval '1 month')::timestamp at time zone v_zona;
  select coalesce(jsonb_agg(jsonb_build_object('fecha', p.creado, 'monto', p.base_comision, 'comision', round(p.base_comision * p.comision / 100, 2),
           'cobrada', p.cobrado is not null, 'canal', p.canal, 'mano', p.tipo is not distinct from 'Anotada a mano',
           'items', (select jsonb_agg(jsonb_build_object('nombre', it->>'nombre', 'cantidad', it->'cantidad')) from jsonb_array_elements(p.items) it)) order by p.creado desc), '[]'::jsonb),
         jsonb_build_object('cobradas', count(p.cobrado), 'vendido', coalesce(sum(p.base_comision) filter (where p.cobrado is not null), 0),
           'ganado', coalesce(sum(round(p.base_comision * p.comision / 100, 2)) filter (where p.cobrado is not null), 0),
           'pendientes', count(*) filter (where p.cobrado is null),
           'por_ganar', coalesce(sum(round(p.base_comision * p.comision / 100, 2)) filter (where p.cobrado is null), 0))
    into v_ventas, v_tot
    from public.eu_pedidos p
   where p.vendedor_id = v.id and p.estado <> 'cancelado' and (p.cobrado is null or (p.cobrado >= v_d and p.cobrado < v_h));
  return (select jsonb_build_object('nombre', v.nombre, 'comision', v.comision, 'etiqueta', v.etiqueta, 'mes', to_char(v_mes, 'YYYY-MM'),
      'negocio', s.nombre, 'slug', s.slug, 'pais', s.contenido #>> '{negocio,pais}', 'zona', v_zona, 'activo', eu_priv.vendedores_activo(s.id),
      'totales', v_tot, 'ventas', v_ventas) from public.eu_sitios s where s.id = v.sitio_id);
end $$;

revoke all on function public.eu_vendedor_pagina(uuid, text, text), public.eu_vendedores_panel(uuid, text), public.eu_vendedores_activar(uuid, boolean),
  public.eu_vendedor_guardar(uuid, uuid, text, numeric), public.eu_vendedor_quitar(uuid, uuid), public.eu_vendedor_codigo_nuevo(uuid),
  public.eu_venta_cobrada(bigint, boolean), public.eu_venta_vendedor(bigint, uuid), public.eu_venta_anotar(uuid, numeric, text),
  public.eu_vendedor_ver(text, text) from public, anon, authenticated;
grant execute on function public.eu_vendedor_pagina(uuid, text, text), public.eu_vendedor_ver(text, text) to anon, authenticated;
grant execute on function public.eu_vendedores_panel(uuid, text), public.eu_vendedores_activar(uuid, boolean),
  public.eu_vendedor_guardar(uuid, uuid, text, numeric), public.eu_vendedor_quitar(uuid, uuid), public.eu_vendedor_codigo_nuevo(uuid),
  public.eu_venta_cobrada(bigint, boolean), public.eu_venta_vendedor(bigint, uuid), public.eu_venta_anotar(uuid, numeric, text) to authenticated;
