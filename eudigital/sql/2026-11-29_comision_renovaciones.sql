-- La comisión del creador y el descuento del código van en cada pago aprobado (primer pago y renovaciones),
-- no solo en el primero. Ahora hay una comisión por pago, no una por cuenta.
alter table public.eu_comisiones drop constraint if exists eu_comisiones_sitio_id_key;
create unique index if not exists eu_comisiones_pago on public.eu_comisiones (pago_id) where pago_id is not null;
create index if not exists eu_comisiones_sitio on public.eu_comisiones (sitio_id);

create or replace function public.eu_admin_aprobar_pago(p_pago uuid, p_meses integer default null, p_plan text default null, p_ciclo text default null, p_extras integer default null)
returns date language plpgsql set search_path = '' as $$
declare v_pago record; v_estado text; v_vence date; v_base date; v_meses int; v_extras int;
        v_plan_actual text; v_ciclo_actual text; v_plan text; v_ciclo text;
        v_hoy date := (now() at time zone 'America/Caracas')::date;
begin
  perform eu_priv.exigir_admin();
  select * into v_pago from public.eu_pagos where id = p_pago for update;
  if not found then raise exception 'Pago no encontrado' using errcode = 'P0002'; end if;
  if v_pago.estado <> 'pendiente' then raise exception 'Ese pago ya fue revisado' using errcode = '22023'; end if;
  v_meses := coalesce(p_meses, v_pago.meses);
  if v_meses < 1 or v_meses > 24 then raise exception 'Meses inválidos' using errcode = '22023'; end if;
  select s.estado, c.vence, c.plan, c.ciclo into v_estado, v_vence, v_plan_actual, v_ciclo_actual
    from public.eu_sitios s left join public.eu_cuentas c on c.sitio_id = s.id where s.id = v_pago.sitio_id;
  v_plan := coalesce(nullif(p_plan, ''), v_pago.plan, case when coalesce(v_plan_actual, 'prueba') = 'prueba' then 'basico' else v_plan_actual end);
  v_ciclo := coalesce(nullif(p_ciclo, ''), v_pago.ciclo, case when v_meses >= 12 then 'anual' else 'mensual' end);
  if v_plan not in ('basico', 'premium') or v_ciclo not in ('mensual', 'anual') then
    raise exception 'Plan inválido' using errcode = '22023';
  end if;
  -- Páginas adicionales pagadas (solo con Premium)
  v_extras := case when v_plan = 'premium' then greatest(0, least(20, coalesce(p_extras, v_pago.extras, 0))) else 0 end;
  v_base := case when v_vence is null or (v_estado = 'suspendido' and v_vence < v_hoy) then v_hoy else v_vence end;
  v_vence := (v_base + make_interval(months => v_meses))::date;
  update public.eu_pagos set estado = 'aprobado', meses = v_meses, plan = v_plan, ciclo = v_ciclo, extras = v_extras, revisado = now(), revisado_por = (select auth.uid())
   where id = p_pago;
  insert into public.eu_cuentas (sitio_id, vence, plan, ciclo, precio_mensual, paginas_extra)
  values (v_pago.sitio_id, v_vence, v_plan, v_ciclo, eu_priv.ajuste_num(array['precios', v_plan, 'mensual'], case v_plan when 'premium' then 20 else 10 end), v_extras)
  on conflict (sitio_id) do update set vence = excluded.vence, plan = excluded.plan, ciclo = excluded.ciclo, paginas_extra = excluded.paginas_extra,
    precio_mensual = case when public.eu_cuentas.plan is distinct from excluded.plan then excluded.precio_mensual else public.eu_cuentas.precio_mensual end;
  update public.eu_sitios set estado = 'activo' where id = v_pago.sitio_id and estado <> 'activo';
  if v_plan = 'premium' then
    update public.eu_sitios set estado = 'activo' where principal = v_pago.sitio_id and estado <> 'activo';
  else
    update public.eu_sitios set estado = 'suspendido' where principal = v_pago.sitio_id and estado <> 'suspendido';
  end if;
  -- Cuenta que llegó con código de creador: cada pago aprobado genera su comisión
  insert into public.eu_comisiones (creador_id, sitio_id, pago_id, plan, monto)
  select c.creador_id, c.sitio_id, p_pago, v_plan,
         case v_plan when 'premium' then eu_priv.ajuste_num('{creadores,premium}', 2.5) else eu_priv.ajuste_num('{creadores,basico}', 2) end
    from public.eu_cuentas c where c.sitio_id = v_pago.sitio_id and c.creador_id is not null
     and not exists (select 1 from public.eu_comisiones k where k.pago_id = p_pago);
  return v_vence;
end $$;
revoke all on function public.eu_admin_aprobar_pago(uuid, integer, text, text, integer) from public, anon;
grant execute on function public.eu_admin_aprobar_pago(uuid, integer, text, text, integer) to authenticated, service_role;
