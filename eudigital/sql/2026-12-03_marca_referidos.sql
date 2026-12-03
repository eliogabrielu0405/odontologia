-- «Hecho con Tiendo» al pie de las páginas del plan Básico y de la prueba (no en Premium),
-- y referidos: el negocio que invita a otro gana 1 mes gratis cuando el invitado hace su primer pago.

-- 1) Marca: la página lo sabe por eu_sitios.con_marca (los dueños no pueden cambiarla)
alter table public.eu_sitios add column if not exists con_marca boolean not null default true;
grant select (con_marca) on public.eu_sitios to anon, authenticated;

create or replace function eu_priv.marca_por_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.eu_sitios set con_marca = (new.plan is distinct from 'premium')
   where (id = new.sitio_id or principal = new.sitio_id) and con_marca is distinct from (new.plan is distinct from 'premium');
  return new;
end $$;
drop trigger if exists eu_cuentas_marca on public.eu_cuentas;
create trigger eu_cuentas_marca after insert or update of plan on public.eu_cuentas
  for each row execute function eu_priv.marca_por_plan();

create or replace function eu_priv.marca_pagina_nueva() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.con_marca := coalesce((select c.plan is distinct from 'premium' from public.eu_cuentas c where c.sitio_id = coalesce(new.principal, new.id)), true);
  return new;
end $$;
drop trigger if exists eu_sitios_marca on public.eu_sitios;
create trigger eu_sitios_marca before insert or update of principal on public.eu_sitios
  for each row execute function eu_priv.marca_pagina_nueva();

update public.eu_sitios s set con_marca = coalesce((select c.plan is distinct from 'premium' from public.eu_cuentas c where c.sitio_id = coalesce(s.principal, s.id)), true);

-- 2) Referidos
alter table public.eu_cuentas add column if not exists referido_por uuid references public.eu_sitios(id) on delete set null;
alter table public.eu_cuentas add column if not exists referido_premio date;

-- Justo después de registrarse: «me invitó tal negocio» (por su usuario)
create or replace function public.eu_marcar_referido(p_ref text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_ref uuid;
begin
  if auth.uid() is null then return; end if;
  select coalesce(s.principal, s.id) into v_ref from public.eu_sitios s where s.slug = lower(trim(coalesce(p_ref, '')));
  if v_ref is null or exists (select 1 from public.eu_sitios s where s.id = v_ref and s.dueno = auth.uid()) then return; end if;
  update public.eu_cuentas c set referido_por = v_ref
    from public.eu_sitios s
   where s.id = c.sitio_id and s.dueno = auth.uid() and s.principal is null
     and c.referido_por is null and c.creado > now() - interval '1 hour';
end $$;
revoke all on function public.eu_marcar_referido(text) from public, anon;
grant execute on function public.eu_marcar_referido(text) to authenticated;

-- Premio: al aprobarse el primer pago del invitado, 1 mes más para el que invitó (una sola vez por invitado)
create or replace function eu_priv.premiar_referido() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_ref uuid; v_hoy date := (now() at time zone 'America/Caracas')::date;
begin
  if new.estado <> 'aprobado' or old.estado = 'aprobado' then return new; end if;
  update public.eu_cuentas set referido_premio = v_hoy
   where sitio_id = new.sitio_id and referido_por is not null and referido_premio is null
  returning referido_por into v_ref;
  if v_ref is null then return new; end if;
  update public.eu_cuentas set vence = (greatest(coalesce(vence, v_hoy), v_hoy) + interval '1 month')::date where sitio_id = v_ref;
  update public.eu_sitios set estado = 'activo' where id = v_ref and estado = 'suspendido';
  return new;
end $$;
drop trigger if exists eu_pagos_referido on public.eu_pagos;
create trigger eu_pagos_referido after update of estado on public.eu_pagos
  for each row execute function eu_priv.premiar_referido();

-- Para el panel del dueño: a cuántos invitó, cuántos pagan y cuántos meses ganó
create or replace function public.eu_mis_referidos(p_sitio uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'invitados', count(*),
    'pagan', count(*) filter (where c.plan in ('basico', 'premium')),
    'meses', count(*) filter (where c.referido_premio is not null))
  from public.eu_cuentas c
  where c.referido_por = p_sitio
    and exists (select 1 from public.eu_sitios s where s.id = p_sitio and s.dueno = auth.uid());
$$;
revoke all on function public.eu_mis_referidos(uuid) from public, anon;
grant execute on function public.eu_mis_referidos(uuid) to authenticated;

-- Nadie cambia con_marca a mano (solo el plan, a través de los triggers de arriba, o el admin)
create or replace function eu_priv.marca_protegida() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.con_marca is distinct from old.con_marca and pg_trigger_depth() = 1 and not coalesce(public.eu_es_admin(), false) then
    new.con_marca := old.con_marca;
  end if;
  return new;
end $$;
drop trigger if exists eu_sitios_marca_protegida on public.eu_sitios;
create trigger eu_sitios_marca_protegida before update of con_marca on public.eu_sitios
  for each row execute function eu_priv.marca_protegida();
