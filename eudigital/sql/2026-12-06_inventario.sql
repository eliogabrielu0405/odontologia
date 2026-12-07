-- Inventario: stock del día y fechas de vencimiento (en la misma tabla eu_stock).
-- - diario: a cuántas unidades vuelve el producto cada día (panadería: el pan de hoy). Si el último
--   reinicio («dia») fue antes de hoy en la zona horaria del negocio, la cantidad de hoy es «diario».
--   La página y el panel lo calculan al leer; el registro de pedidos lo deja escrito antes de descontar.
-- - dia: el día (del negocio) en que se puso la cantidad: lo escribe el panel al cambiarla y el reinicio.
-- - vence: hasta cuándo sirve el producto (farmacia). Vencido = la página no lo vende (sale agotado) y el
--   panel lo avisa en «Hoy» junto con lo que está por vencer.
alter table public.eu_stock add column if not exists diario integer;
alter table public.eu_stock add column if not exists dia date;
alter table public.eu_stock add column if not exists vence date;
alter table public.eu_stock drop constraint if exists eu_stock_diario_check;
alter table public.eu_stock add constraint eu_stock_diario_check check (diario is null or diario between 0 and 1000000);
alter table public.eu_stock drop constraint if exists eu_stock_vence_check;
alter table public.eu_stock add constraint eu_stock_vence_check check (vence is null or vence between date '2000-01-01' and date '2100-12-31');

-- El registro de pedidos: igual que antes, y antes de descontar pone el stock del día en las filas que
-- vuelven solas cada día y todavía tienen la cantidad de otro día.
create or replace function public.eu_registrar_pedido(
  p_sitio uuid, p_items jsonb, p_total numeric, p_tipo text default null, p_pago text default null,
  p_stock jsonb default null, p_tasa numeric default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_items jsonb; v_cab jsonb; v_ip text; v_huella text; v_descontar boolean; v_hoy date;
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
  insert into public.eu_pedidos (sitio_id, total, tipo, pago, items, tasa)
  values (p_sitio,
          case when p_total is null or p_total < 0 then 0 else round(least(p_total, 500000), 2) end,
          left(nullif(trim(coalesce(p_tipo, '')), ''), 40), left(nullif(trim(coalesce(p_pago, '')), ''), 60), v_items,
          case when p_tasa > 0 and p_tasa < 10000000 then round(p_tasa, 4) end);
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
revoke all on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric) from public;
grant execute on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb, numeric) to anon, authenticated, service_role;
