-- Créditos de IA de regalo: el admin le suma usos de IA a una cuenta (por ejemplo cuando Gemini, el
-- servicio de Google, falló varias veces). Cada regalo trae cuántos textos, lecturas de menú, colores
-- y fotos suma, hasta cuándo vale y el mensaje que el dueño ve arriba en su panel.
-- Mientras está vigente, se suma al cupo del mes de su plan (eu_ia_reservar y eu_ia_saldo).

create table if not exists public.eu_ia_regalos (
  id bigint generated always as identity primary key,
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  texto int not null default 0 check (texto between 0 and 1000),
  menu int not null default 0 check (menu between 0 and 100),
  colores int not null default 0 check (colores between 0 and 100),
  foto int not null default 0 check (foto between 0 and 100),
  mensaje text not null default '' check (length(mensaje) <= 600),
  hasta timestamptz not null,
  creado timestamptz not null default now()
);
create index if not exists eu_ia_regalos_sitio on public.eu_ia_regalos (sitio_id, hasta);
alter table public.eu_ia_regalos enable row level security;

-- El dueño ve los regalos de su cuenta (para el aviso del panel); el admin, todos. Solo el admin los crea.
drop policy if exists eu_ia_regalos_ver on public.eu_ia_regalos;
create policy eu_ia_regalos_ver on public.eu_ia_regalos for select to authenticated
  using (exists (select 1 from public.eu_sitios s where s.id = sitio_id and s.dueno = (select auth.uid())) or public.eu_es_admin());
drop policy if exists eu_ia_regalos_admin on public.eu_ia_regalos;
create policy eu_ia_regalos_admin on public.eu_ia_regalos for all to authenticated
  using (public.eu_es_admin()) with check (public.eu_es_admin());
grant select, insert, update, delete on public.eu_ia_regalos to authenticated;

-- Lo que suman los regalos vigentes de una cuenta para un tipo de IA
create or replace function eu_priv.ia_regalo(p_cuenta uuid, p_tipo text)
 returns integer language sql stable security definer set search_path to ''
as $function$
  select coalesce(sum(case p_tipo when 'texto' then texto when 'menu' then menu when 'colores' then colores when 'foto' then foto else 0 end), 0)::int
    from public.eu_ia_regalos where sitio_id = p_cuenta and hasta > now()
$function$;
revoke all on function eu_priv.ia_regalo(uuid, text) from public;

CREATE OR REPLACE FUNCTION public.eu_ia_reservar(p_usuario uuid, p_pagina uuid, p_tipo text, p_que text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cuenta uuid; v_plan text; v_estado text; v_desde timestamptz; v_limite int; v_usados int; v_id bigint;
  v_ia jsonb := coalesce((select datos->'ia' from public.eu_ajustes where id = 'eu'), '{}'::jsonb);
  v_modelo text; v_modelo_foto text;
begin
  if p_tipo is null or p_tipo not in ('texto', 'menu', 'colores', 'foto') then raise exception 'Esa función de IA todavía no está disponible.'; end if;
  if coalesce(v_ia->>'activa', 'true') = 'false' then raise exception 'La IA está en pausa por ahora. Prueba más tarde.'; end if;
  select coalesce(s.principal, s.id) into v_cuenta from public.eu_sitios s
   where s.id = p_pagina and (s.dueno = p_usuario or exists (select 1 from public.eu_admins a where a.user_id = p_usuario));
  if v_cuenta is null then raise exception 'No tienes permiso para hacer eso.' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('eu_ia:' || v_cuenta::text));
  select coalesce(c.plan, 'prueba'), s.estado into v_plan, v_estado
    from public.eu_sitios s left join public.eu_cuentas c on c.sitio_id = s.id where s.id = v_cuenta;
  if v_estado is distinct from 'activo' then raise exception 'Tu cuenta está suspendida. Ponte al día para usar la IA.'; end if;
  v_desde := eu_priv.ia_inicio_mes(v_cuenta);
  v_limite := eu_priv.ia_cupo(v_plan, p_tipo) + eu_priv.ia_regalo(v_cuenta, p_tipo);
  v_usados := eu_priv.ia_usados(v_cuenta, p_tipo, v_desde);
  if v_usados >= v_limite then
    raise exception '%', case p_tipo
        when 'menu' then case when v_limite = 1 then 'Ya usaste la lectura de menú con IA de este mes.' else 'Ya usaste las ' || v_limite || ' lecturas de menú con IA de este mes.' end
        when 'colores' then 'Ya usaste las ' || v_limite || ' propuestas de colores con IA de este mes.'
        when 'foto' then case when v_limite = 0 then 'Tu plan no incluye fotos hechas con IA.'
                              when v_limite = 1 then 'Ya usaste la foto con IA de este mes.'
                              else 'Ya usaste las ' || v_limite || ' fotos con IA de este mes.' end
        else 'Ya usaste los ' || v_limite || ' textos con IA de este mes.' end
      || case when v_limite = 0 then '' else ' Se renuevan el día 1.' end
      || case when v_plan in ('prueba', 'basico') then ' Con el plan Pro tienes más.' else '' end;
  end if;
  if (select coalesce(sum(costo), 0) from public.eu_ia_uso where sitio_id = v_cuenta and creado >= v_desde) >= eu_priv.ia_tope_cuenta(v_plan) then
    raise exception 'Llegaste al límite de IA de tu plan este mes. Se renueva el día 1.';
  end if;
  if (select coalesce(sum(costo), 0) from public.eu_ia_uso
       where creado >= date_trunc('month', now() at time zone 'America/Caracas') at time zone 'America/Caracas')
     >= eu_priv.ajuste_num('{ia,topeMes}', 50) then
    raise exception 'La IA está en pausa por ahora. Prueba más tarde.';
  end if;
  v_modelo := coalesce(nullif(v_ia->>'modeloTexto', ''), 'gemini-3.5-flash-lite');
  if v_modelo !~ '^[a-z0-9][a-z0-9.-]{2,60}$' then v_modelo := 'gemini-3.5-flash-lite'; end if;
  v_modelo_foto := coalesce(v_ia->>'modeloFoto', '');
  if v_modelo_foto !~ '^[a-z0-9][a-z0-9.-]{2,60}$' then v_modelo_foto := ''; end if;
  insert into public.eu_ia_uso (sitio_id, pagina_id, tipo, que) values (v_cuenta, p_pagina, p_tipo, left(coalesce(p_que, ''), 40))
  returning id into v_id;
  delete from public.eu_ia_uso where creado < now() - interval '400 days';
  return jsonb_build_object('id', v_id, 'plan', v_plan, 'tipo', p_tipo, 'restantes', v_limite - v_usados - 1, 'limite', v_limite,
    'modelo', v_modelo, 'modeloFoto', v_modelo_foto,
    'precioEntrada', eu_priv.ajuste_num('{ia,precioEntrada}', 0.30),
    'precioSalida', eu_priv.ajuste_num('{ia,precioSalida}', 2.50),
    'precioFoto', eu_priv.ajuste_num('{ia,precioFoto}', 0.04));
end $function$;

CREATE OR REPLACE FUNCTION public.eu_ia_saldo(p_sitio uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cuenta uuid; v_plan text; v_estado text; v_desde timestamptz; v_zona text;
begin
  select coalesce(s.principal, s.id) into v_cuenta from public.eu_sitios s
   where s.id = p_sitio and (s.dueno = (select auth.uid()) or public.eu_es_admin());
  if v_cuenta is null then raise exception 'No tienes permiso para hacer eso.' using errcode = '42501'; end if;
  select coalesce(c.plan, 'prueba'), s.estado, eu_priv.zona_pais(s.contenido->'negocio'->>'pais', s.contenido->'negocio'->>'zona')
    into v_plan, v_estado, v_zona
    from public.eu_sitios s left join public.eu_cuentas c on c.sitio_id = s.id where s.id = v_cuenta;
  v_desde := eu_priv.ia_inicio_mes(v_cuenta);
  return jsonb_build_object(
    'activa', coalesce((select datos->'ia'->>'activa' from public.eu_ajustes where id = 'eu'), 'true') <> 'false' and v_estado = 'activo',
    'plan', v_plan,
    'texto', jsonb_build_object('usados', eu_priv.ia_usados(v_cuenta, 'texto', v_desde), 'limite', eu_priv.ia_cupo(v_plan, 'texto') + eu_priv.ia_regalo(v_cuenta, 'texto')),
    'menu', jsonb_build_object('usados', eu_priv.ia_usados(v_cuenta, 'menu', v_desde), 'limite', eu_priv.ia_cupo(v_plan, 'menu') + eu_priv.ia_regalo(v_cuenta, 'menu')),
    'colores', jsonb_build_object('usados', eu_priv.ia_usados(v_cuenta, 'colores', v_desde), 'limite', eu_priv.ia_cupo(v_plan, 'colores') + eu_priv.ia_regalo(v_cuenta, 'colores')),
    'foto', jsonb_build_object('usados', eu_priv.ia_usados(v_cuenta, 'foto', v_desde), 'limite', eu_priv.ia_cupo(v_plan, 'foto') + eu_priv.ia_regalo(v_cuenta, 'foto')),
    'renueva', ((v_desde at time zone v_zona) + interval '1 month')::date);
end $function$;
