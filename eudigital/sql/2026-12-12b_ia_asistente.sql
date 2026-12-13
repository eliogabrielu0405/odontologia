-- IA en el panel, fase 3: el Asistente IA (chat) y las fotos de producto hechas con IA.
--   · El chat gasta un texto por mensaje, o una lectura de menú si el mensaje trae fotos del catálogo.
--   · foto: la IA hace la foto de un producto. Tiene su propio cupo al mes por plan (ajuste
--     ia.cupos.<plan>.foto) y gasta del mismo tope en dólares de la cuenta. Lo que falla no gasta cupo.
--   · El modelo de las fotos y su precio por foto salen de los ajustes (ia.modeloFoto, ia.precioFoto).

-- Cupos de fábrica de fotos: 2 en la prueba gratis, 5 en Básico y 20 en Pro
create or replace function eu_priv.ia_cupo(p_plan text, p_tipo text) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(0, least(100000, eu_priv.ajuste_num(array['ia', 'cupos', coalesce(p_plan, 'prueba'), p_tipo],
    case p_tipo
      when 'texto' then case p_plan when 'premium_plus' then 500 when 'premium' then 150 when 'basico' then 60 else 30 end
      when 'foto' then case p_plan when 'premium_plus' then 40 when 'premium' then 20 when 'basico' then 5 else 2 end
      when 'menu' then case p_plan when 'premium_plus' then 10 when 'premium' then 5 when 'basico' then 2 else 1 end
      when 'colores' then case p_plan when 'premium_plus' then 20 when 'premium' then 10 when 'basico' then 5 else 3 end
      else 0 end)::int))
$$;
revoke all on function eu_priv.ia_cupo(text, text) from public, anon, authenticated;

-- Lo que le queda este mes de cada cosa (para los contadores del panel), ahora también las fotos
create or replace function public.eu_ia_saldo(p_sitio uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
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
    'texto', jsonb_build_object('usados', eu_priv.ia_usados(v_cuenta, 'texto', v_desde), 'limite', eu_priv.ia_cupo(v_plan, 'texto')),
    'menu', jsonb_build_object('usados', eu_priv.ia_usados(v_cuenta, 'menu', v_desde), 'limite', eu_priv.ia_cupo(v_plan, 'menu')),
    'colores', jsonb_build_object('usados', eu_priv.ia_usados(v_cuenta, 'colores', v_desde), 'limite', eu_priv.ia_cupo(v_plan, 'colores')),
    'foto', jsonb_build_object('usados', eu_priv.ia_usados(v_cuenta, 'foto', v_desde), 'limite', eu_priv.ia_cupo(v_plan, 'foto')),
    'renueva', ((v_desde at time zone v_zona) + interval '1 month')::date);
end $$;
revoke all on function public.eu_ia_saldo(uuid) from public, anon;
grant execute on function public.eu_ia_saldo(uuid) to authenticated, service_role;

-- Apartar un pedido: texto, menú, colores y ahora fotos, cada uno con su cupo y su aviso
create or replace function public.eu_ia_reservar(p_usuario uuid, p_pagina uuid, p_tipo text, p_que text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_cuenta uuid; v_plan text; v_estado text; v_desde timestamptz; v_limite int; v_usados int; v_id bigint;
  v_ia jsonb := coalesce((select datos->'ia' from public.eu_ajustes where id = 'eu'), '{}'::jsonb);
  v_modelo text; v_modelo_foto text;
begin
  if p_tipo is null or p_tipo not in ('texto', 'menu', 'colores', 'foto') then raise exception 'Esa función de IA todavía no está disponible.'; end if;
  if coalesce(v_ia->>'activa', 'true') = 'false' then raise exception 'La IA está en pausa por ahora. Prueba más tarde.'; end if;
  -- El dueño de la página, o el admin cuando arma la página de un cliente (gasta el cupo de esa cuenta)
  select coalesce(s.principal, s.id) into v_cuenta from public.eu_sitios s
   where s.id = p_pagina and (s.dueno = p_usuario or exists (select 1 from public.eu_admins a where a.user_id = p_usuario));
  if v_cuenta is null then raise exception 'No tienes permiso para hacer eso.' using errcode = '42501'; end if;
  -- Un pedido a la vez por cuenta: dos pestañas no se saltan el cupo
  perform pg_advisory_xact_lock(hashtext('eu_ia:' || v_cuenta::text));
  select coalesce(c.plan, 'prueba'), s.estado into v_plan, v_estado
    from public.eu_sitios s left join public.eu_cuentas c on c.sitio_id = s.id where s.id = v_cuenta;
  if v_estado is distinct from 'activo' then raise exception 'Tu cuenta está suspendida. Ponte al día para usar la IA.'; end if;
  v_desde := eu_priv.ia_inicio_mes(v_cuenta);
  v_limite := eu_priv.ia_cupo(v_plan, p_tipo);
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
  -- Tope general del mes (todas las cuentas juntas): si se pasa, la IA se pausa sola hasta el mes que viene
  if (select coalesce(sum(costo), 0) from public.eu_ia_uso
       where creado >= date_trunc('month', now() at time zone 'America/Caracas') at time zone 'America/Caracas')
     >= eu_priv.ajuste_num('{ia,topeMes}', 50) then
    raise exception 'La IA está en pausa por ahora. Prueba más tarde.';
  end if;
  v_modelo := coalesce(nullif(v_ia->>'modeloTexto', ''), 'gemini-3.5-flash-lite');
  if v_modelo !~ '^[a-z0-9][a-z0-9.-]{2,60}$' then v_modelo := 'gemini-3.5-flash-lite'; end if;
  -- El de las fotos: el de los ajustes, o vacío para que la función pruebe los de siempre
  v_modelo_foto := coalesce(v_ia->>'modeloFoto', '');
  if v_modelo_foto !~ '^[a-z0-9][a-z0-9.-]{2,60}$' then v_modelo_foto := ''; end if;
  insert into public.eu_ia_uso (sitio_id, pagina_id, tipo, que) values (v_cuenta, p_pagina, p_tipo, left(coalesce(p_que, ''), 40))
  returning id into v_id;
  delete from public.eu_ia_uso where creado < now() - interval '400 days';
  return jsonb_build_object('id', v_id, 'plan', v_plan, 'tipo', p_tipo, 'restantes', v_limite - v_usados - 1, 'limite', v_limite,
    'modelo', v_modelo, 'modeloFoto', v_modelo_foto,
    'precioEntrada', eu_priv.ajuste_num('{ia,precioEntrada}', 0.30),   -- $ por millón de tokens que se mandan
    'precioSalida', eu_priv.ajuste_num('{ia,precioSalida}', 2.50),     -- $ por millón de tokens que escribe
    'precioFoto', eu_priv.ajuste_num('{ia,precioFoto}', 0.04));        -- $ por cada foto que hace
end $$;
revoke all on function public.eu_ia_reservar(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.eu_ia_reservar(uuid, uuid, text, text) to service_role;
