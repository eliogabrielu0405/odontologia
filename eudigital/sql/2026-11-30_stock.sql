-- Stock de productos (todas las plantillas que venden productos; no Consultorio ni Barbería).
-- El dueño pone cuántas unidades tiene de cada producto (o de cada talla o presentación) y cada
-- pedido enviado desde la página las descuenta. En 0 la página lo muestra agotado.
-- Va en una tabla aparte (no en el contenido de la página) para que guardar el panel no pise
-- los descuentos que hicieron los pedidos mientras tanto.

create table if not exists public.eu_stock (
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  clave text not null check (char_length(clave) between 3 and 200), -- ruta|id o ruta|id|variante
  cantidad integer not null check (cantidad between 0 and 1000000),
  actualizado timestamptz not null default now(),
  primary key (sitio_id, clave)
);

alter table public.eu_stock enable row level security;

-- Cualquiera ve el stock de las páginas en línea (la página lo necesita); el dueño ve el suyo siempre.
-- (los visitantes no pueden leer la columna «dueno», por eso son dos reglas)
drop policy if exists eu_stock_ver on public.eu_stock;
drop policy if exists eu_stock_ver_publico on public.eu_stock;
create policy eu_stock_ver_publico on public.eu_stock for select to anon
  using (exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.estado = 'activo'));
create policy eu_stock_ver on public.eu_stock for select to authenticated
  using (exists (select 1 from public.eu_sitios s where s.id = sitio_id and (s.estado = 'activo' or s.dueno = (select auth.uid())))
         or (select public.eu_es_admin()));
drop policy if exists eu_stock_crear on public.eu_stock;
create policy eu_stock_crear on public.eu_stock for insert to authenticated
  with check (exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())));
drop policy if exists eu_stock_editar on public.eu_stock;
create policy eu_stock_editar on public.eu_stock for update to authenticated
  using (exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())))
  with check (exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())));
drop policy if exists eu_stock_borrar on public.eu_stock;
create policy eu_stock_borrar on public.eu_stock for delete to authenticated
  using (exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())));

revoke all on public.eu_stock from anon, authenticated;
grant select on public.eu_stock to anon;
grant select, insert, update, delete on public.eu_stock to authenticated;

-- Huellas de conexión de los pedidos que descontaron stock (para que nadie vacíe el stock de un
-- negocio con pedidos falsos). Se borran al día siguiente.
create table if not exists eu_priv.stock_huellas (
  huella text not null,
  sitio_id uuid not null,
  creado timestamptz not null default now()
);
create index if not exists stock_huellas_idx on eu_priv.stock_huellas (huella, sitio_id, creado);
create index if not exists stock_huellas_creado_idx on eu_priv.stock_huellas (creado);
revoke all on eu_priv.stock_huellas from public, anon, authenticated;

-- El registro de pedidos ahora también descuenta el stock (p_stock: [{clave, cantidad}]).
drop function if exists public.eu_registrar_pedido(uuid, jsonb, numeric, text, text);
create or replace function public.eu_registrar_pedido(
  p_sitio uuid, p_items jsonb, p_total numeric, p_tipo text default null, p_pago text default null, p_stock jsonb default null)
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
  insert into public.eu_pedidos (sitio_id, total, tipo, pago, items)
  values (p_sitio,
          case when p_total is null or p_total < 0 then 0 else round(least(p_total, 500000), 2) end,
          left(nullif(trim(coalesce(p_tipo, '')), ''), 40), left(nullif(trim(coalesce(p_pago, '')), ''), 60), v_items);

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
    -- hasta 8 pedidos por hora desde una misma conexión descuentan stock en cada negocio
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
revoke all on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb) from public;
grant execute on function public.eu_registrar_pedido(uuid, jsonb, numeric, text, text, jsonb) to anon, authenticated, service_role;
