-- Reportes de ventas del panel (día, semana, mes) y estado de cada pedido.
-- Cada pedido guarda la tasa de ese momento (para el cierre en bolívares) y un estado:
-- nuevo (por atender), listo (entregado) o cancelado (no se concretó; no cuenta en las ventas).
-- Los pedidos se guardan 13 meses (400 días).

alter table public.eu_pedidos add column if not exists estado text not null default 'nuevo';
alter table public.eu_pedidos drop constraint if exists eu_pedidos_estado_check;
alter table public.eu_pedidos add constraint eu_pedidos_estado_check check (estado in ('nuevo', 'listo', 'cancelado'));
alter table public.eu_pedidos add column if not exists tasa numeric;
alter table public.eu_pedidos drop constraint if exists eu_pedidos_tasa_check;
alter table public.eu_pedidos add constraint eu_pedidos_tasa_check check (tasa is null or (tasa > 0 and tasa < 10000000));

-- El registro de pedidos guarda también la tasa (p_tasa)
drop function if exists public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb);
create or replace function public.eu_registrar_pedido(
  p_sitio uuid, p_items jsonb, p_total numeric, p_tipo text default null, p_pago text default null,
  p_stock jsonb default null, p_tasa numeric default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_items jsonb; v_cab jsonb; v_ip text; v_huella text; v_descontar boolean;
begin
  if p_sitio is null or p_items is null or jsonb_typeof(p_items) <> 'array' then return; end if;
  select coalesce(contenido->'stock'->>'descontar', 'true') <> 'false' into v_descontar
    from public.eu_sitios where id = p_sitio and estado = 'activo';
  if not found then return; end if;
  -- tope para que nadie llene las estadísticas de un negocio con pedidos falsos
  if (select count(*) from public.eu_pedidos where sitio_id = p_sitio and creado > now() - interval '10 minutes') >= 40 then return; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'nombre', left(trim(it->>'nombre'), 120),
           'cantidad', case when (it->>'cantidad') ~ '^[0-9]{1,6}(\.[0-9]+)?$' then least(greatest(round((it->>'cantidad')::numeric), 1), 200)::int else 1 end,
           'precio', case when (it->>'precio') ~ '^[0-9]{1,9}(\.[0-9]+)?$' then round(least((it->>'precio')::numeric, 20000), 2) else 0 end)), '[]'::jsonb)
    into v_items
    from (select e as it from jsonb_array_elements(p_items) e limit 60) x
   where jsonb_typeof(it) = 'object' and coalesce(trim(it->>'nombre'), '') <> '';
  if jsonb_array_length(v_items) = 0 then return; end if;
  insert into public.eu_pedidos (sitio_id, total, tipo, pago, items, tasa)
  values (p_sitio,
          case when p_total is null or p_total < 0 then 0 else round(least(p_total, 500000), 2) end,
          left(nullif(trim(coalesce(p_tipo, '')), ''), 40), left(nullif(trim(coalesce(p_pago, '')), ''), 60), v_items,
          case when p_tasa > 0 and p_tasa < 10000000 then round(p_tasa, 4) end);
  -- Los pedidos de más de 13 meses ya no se usan en los reportes
  delete from public.eu_pedidos where sitio_id = p_sitio and creado < now() - interval '400 days';

  -- Stock: solo si el negocio lo descuenta con cada pedido y hay algo que descontar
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
  update public.eu_stock s
     set cantidad = greatest(0, s.cantidad - x.n), actualizado = now()
    from (select left(e->>'clave', 200) as clave,
                 least(sum(case when (e->>'cantidad') ~ '^[0-9]{1,6}(\.[0-9]+)?$' then least(greatest(round((e->>'cantidad')::numeric), 1), 200)::int else 1 end), 1000)::int as n
            from (select e from jsonb_array_elements(p_stock) e limit 60) y
           where jsonb_typeof(e) = 'object' and coalesce(e->>'clave', '') <> ''
           group by 1) x
   where s.sitio_id = p_sitio and s.clave = x.clave;
end $$;
revoke all on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric) from public;
grant execute on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric) to anon, authenticated, service_role;

-- El dueño marca un pedido: nuevo, listo (entregado) o cancelado (no se concretó)
create or replace function public.eu_pedido_estado(p_id bigint, p_estado text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_estado is null or p_estado not in ('nuevo', 'listo', 'cancelado') then
    raise exception 'Estado inválido' using errcode = '22023';
  end if;
  update public.eu_pedidos p set estado = p_estado
   where p.id = p_id and exists (select 1 from public.eu_sitios s where s.id = p.sitio_id and s.dueno = (select auth.uid()));
  if not found then raise exception 'No encontramos ese pedido' using errcode = 'P0002'; end if;
end $$;
revoke all on function public.eu_pedido_estado(bigint, text) from public, anon;
grant execute on function public.eu_pedido_estado(bigint, text) to authenticated;

-- Reporte de un período: totales, gráfica (por hora o por día), formas de pago (con Bs), cómo
-- piden, lo más vendido, visitas y el período de comparación (p_ant_desde/p_ant_hasta).
-- Respeta las reglas de la tabla: cada dueño solo ve lo suyo.
create or replace function public.eu_reporte(
  p_sitio uuid, p_desde timestamptz, p_hasta timestamptz, p_por text default 'dia',
  p_ant_desde timestamptz default null, p_ant_hasta timestamptz default null)
returns jsonb language sql stable set search_path = '' as $$
  with base as (
    select p.creado, (p.creado at time zone 'America/Caracas') as local, p.total, p.tipo, p.pago, p.items, p.estado, p.tasa
      from public.eu_pedidos p
     where p.sitio_id = p_sitio and p.creado >= p_desde and p.creado < p_hasta),
  v as (select * from base where estado <> 'cancelado'),
  serie as (
    select case when p_por = 'hora' then extract(hour from local)::int::text else to_char(local::date, 'YYYY-MM-DD') end as k,
           count(*) as n, sum(total) as t
      from v group by 1),
  pagos as (
    select coalesce(nullif(pago, ''), 'Sin indicar') as pago, count(*) as n, sum(total) as t,
           sum(total * tasa) filter (where tasa > 0) as bs, count(*) filter (where tasa > 0) as con_tasa
      from v group by 1),
  tipos as (select coalesce(nullif(tipo, ''), 'Sin indicar') as tipo, count(*) as n, sum(total) as t from v group by 1),
  top as (
    select it->>'nombre' as nombre, sum((it->>'cantidad')::int) as cantidad, sum((it->>'cantidad')::int * (it->>'precio')::numeric) as t
      from v, jsonb_array_elements(v.items) as it
     group by 1 order by 2 desc, 3 desc, 1 limit 10),
  visitas as (
    select dia, visitas from public.eu_visitas
     where sitio_id = p_sitio
       and dia >= (p_desde at time zone 'America/Caracas')::date
       and dia < ((p_hasta - interval '1 second') at time zone 'America/Caracas')::date + 1)
  select jsonb_build_object(
    'total', coalesce((select sum(total) from v), 0),
    'pedidos', (select count(*) from v),
    'bs', coalesce((select sum(total * tasa) from v where tasa > 0), 0),
    'con_tasa', (select count(*) from v where tasa > 0),
    'cancelados', (select count(*) from base where estado = 'cancelado'),
    'pendientes', (select count(*) from base where estado = 'nuevo'),
    'entregados', (select count(*) from base where estado = 'listo'),
    'serie', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'n', n, 't', t) order by k) from serie), '[]'::jsonb),
    'pagos', coalesce((select jsonb_agg(jsonb_build_object('pago', pago, 'n', n, 't', t, 'bs', coalesce(bs, 0), 'con_tasa', con_tasa) order by t desc, n desc) from pagos), '[]'::jsonb),
    'tipos', coalesce((select jsonb_agg(jsonb_build_object('tipo', tipo, 'n', n, 't', t) order by n desc) from tipos), '[]'::jsonb),
    'top', coalesce((select jsonb_agg(jsonb_build_object('nombre', nombre, 'cantidad', cantidad, 't', t) order by cantidad desc, t desc) from top), '[]'::jsonb),
    'visitas', coalesce((select sum(visitas) from visitas), 0),
    'visitas_dias', coalesce((select jsonb_object_agg(to_char(dia, 'YYYY-MM-DD'), visitas) from visitas), '{}'::jsonb),
    'anterior', (select jsonb_build_object('total', coalesce(sum(p.total), 0), 'pedidos', count(*))
                   from public.eu_pedidos p
                  where p_ant_desde is not null and p.sitio_id = p_sitio and p.estado <> 'cancelado'
                    and p.creado >= p_ant_desde and p.creado < p_ant_hasta),
    'hay_pedidos', exists (select 1 from public.eu_pedidos p where p.sitio_id = p_sitio)
  );
$$;
revoke all on function public.eu_reporte(uuid, timestamptz, timestamptz, text, timestamptz, timestamptz) from public, anon;
grant execute on function public.eu_reporte(uuid, timestamptz, timestamptz, text, timestamptz, timestamptz) to authenticated;
