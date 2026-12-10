-- IA en el panel, fase 1: textos (descripciones de productos y preguntas frecuentes) con Gemini.
-- La clave de Gemini vive solo en los secretos de Supabase (GEMINI_API_KEY) y la usa solo la función eu-ia.
-- Aquí va lo que la base controla:
--   · eu_ia_uso: cada pedido a la IA queda anotado (para los cupos del mes y lo que cuesta).
--   · Cupo de textos al mes por plan, tope en dólares por cuenta y tope general del mes para todas.
--   · Los ajustes viven en eu_ajustes.datos.ia (el admin los cambia); sin ajustes valen los de abajo.
-- Un «texto» es un pedido: las descripciones de hasta 10 productos de una vez, o un grupo de preguntas.
-- Los pedidos que fallan no gastan cupo, pero su costo (si Google lo cobró) sí cuenta para los topes en dólares.

create table if not exists public.eu_ia_uso (
  id bigint generated always as identity primary key,
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,      -- la cuenta (página principal)
  pagina_id uuid references public.eu_sitios(id) on delete set null,             -- la página donde se usó
  tipo text not null check (tipo in ('texto', 'foto', 'menu', 'colores')),
  que text not null default '' check (char_length(que) <= 40),                    -- descripciones, preguntas…
  estado text not null default 'pendiente' check (estado in ('pendiente', 'listo', 'fallo')),
  modelo text check (char_length(modelo) <= 80),
  tokens_entrada int,
  tokens_salida int,
  costo numeric(10, 5) not null default 0 check (costo >= 0),
  creado timestamptz not null default now()
);
create index if not exists eu_ia_uso_sitio_creado on public.eu_ia_uso (sitio_id, creado desc);
create index if not exists eu_ia_uso_creado on public.eu_ia_uso (creado desc);
create index if not exists eu_ia_uso_pagina_id_idx on public.eu_ia_uso (pagina_id);
alter table public.eu_ia_uso enable row level security;
-- El dueño ve su propio uso (el contador del panel lo calcula la base); el admin ve todo. Nadie escribe
-- directo: solo la función eu-ia, con la llave del servidor, por eu_ia_reservar y eu_ia_terminar.
drop policy if exists eu_ia_uso_ver on public.eu_ia_uso;
create policy eu_ia_uso_ver on public.eu_ia_uso for select to authenticated
  using ((select public.eu_es_admin())
         or exists (select 1 from public.eu_sitios s where s.id = eu_ia_uso.sitio_id and s.dueno = (select auth.uid())));
revoke insert, update, delete on public.eu_ia_uso from anon, authenticated;

-- Cupo del mes por plan (ajuste ia.cupos.<plan>.<tipo>). La prueba gratis tiene lo del Básico.
create or replace function eu_priv.ia_cupo(p_plan text, p_tipo text) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(0, least(100000, eu_priv.ajuste_num(array['ia', 'cupos', coalesce(p_plan, 'prueba'), p_tipo],
    case p_tipo
      when 'texto' then case p_plan when 'premium_plus' then 500 when 'premium' then 150 else 30 end
      when 'foto' then case p_plan when 'premium_plus' then 40 when 'premium' then 20 else 2 end
      when 'menu' then case p_plan when 'premium_plus' then 10 when 'premium' then 3 else 0 end
      when 'colores' then case p_plan when 'premium_plus' then 20 when 'premium' then 10 else 0 end
      else 0 end)::int))
$$;

-- Tope en dólares por cuenta al mes (ajuste ia.topeCuenta.<plan>): aunque algo falle, no se pasa de ahí.
create or replace function eu_priv.ia_tope_cuenta(p_plan text) returns numeric
language sql stable security definer set search_path = '' as $$
  select eu_priv.ajuste_num(array['ia', 'topeCuenta', coalesce(p_plan, 'prueba')],
    case p_plan when 'premium_plus' then 6 when 'premium' then 3 else 0.3 end)
$$;

-- Desde cuándo cuenta «este mes» para una cuenta: el día 1 a las 12 am en la zona horaria del negocio.
create or replace function eu_priv.ia_inicio_mes(p_cuenta uuid) returns timestamptz
language sql stable security definer set search_path = '' as $$
  select date_trunc('month', now() at time zone z.zona) at time zone z.zona
    from (select coalesce((select eu_priv.zona_pais(s.contenido->'negocio'->>'pais', s.contenido->'negocio'->>'zona')
                             from public.eu_sitios s where s.id = p_cuenta), 'America/Caracas') as zona) z
$$;

-- Lo que ya gastó de cupo este mes: los pedidos listos y los que están en curso (de hace menos de 10 minutos)
create or replace function eu_priv.ia_usados(p_cuenta uuid, p_tipo text, p_desde timestamptz) returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.eu_ia_uso
   where sitio_id = p_cuenta and tipo = p_tipo and creado >= p_desde
     and (estado = 'listo' or (estado = 'pendiente' and creado > now() - interval '10 minutes'))
$$;

-- Lo que puede usar este mes (para el contador del panel). Lo pide el dueño de la página o el admin.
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
    'renueva', ((v_desde at time zone v_zona) + interval '1 month')::date);
end $$;
revoke all on function public.eu_ia_saldo(uuid) from public, anon;
grant execute on function public.eu_ia_saldo(uuid) to authenticated, service_role;

-- Aparta un pedido antes de llamar a Gemini (solo la función eu-ia, con la llave del servidor).
-- Revisa que quien llama sea el dueño, que la cuenta esté activa, el cupo del mes y los topes en dólares.
-- Devuelve el número del pedido y el modelo y los precios para calcular el costo con lo que diga Google.
create or replace function public.eu_ia_reservar(p_usuario uuid, p_pagina uuid, p_tipo text, p_que text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_cuenta uuid; v_plan text; v_estado text; v_desde timestamptz; v_limite int; v_usados int; v_id bigint;
  v_ia jsonb := coalesce((select datos->'ia' from public.eu_ajustes where id = 'eu'), '{}'::jsonb);
  v_modelo text;
begin
  if p_tipo is distinct from 'texto' then raise exception 'Esa función de IA todavía no está disponible.'; end if;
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
    raise exception 'Ya usaste los % textos con IA de este mes. Se renuevan el día 1.%', v_limite,
      case when v_plan in ('prueba', 'basico') then ' Con el plan Premium tienes más.' else '' end;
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
  insert into public.eu_ia_uso (sitio_id, pagina_id, tipo, que) values (v_cuenta, p_pagina, p_tipo, left(coalesce(p_que, ''), 40))
  returning id into v_id;
  delete from public.eu_ia_uso where creado < now() - interval '400 days';
  return jsonb_build_object('id', v_id, 'plan', v_plan, 'restantes', v_limite - v_usados - 1, 'limite', v_limite,
    'modelo', v_modelo,
    'precioEntrada', eu_priv.ajuste_num('{ia,precioEntrada}', 0.30),   -- $ por millón de tokens que se mandan
    'precioSalida', eu_priv.ajuste_num('{ia,precioSalida}', 2.50));    -- $ por millón de tokens que escribe
end $$;
revoke all on function public.eu_ia_reservar(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.eu_ia_reservar(uuid, uuid, text, text) to service_role;

-- Cierra el pedido con lo que pasó: listo (gasta cupo) o falla (no gasta cupo). El costo cuenta siempre.
create or replace function public.eu_ia_terminar(p_id bigint, p_ok boolean, p_modelo text, p_entrada int, p_salida int, p_costo numeric)
returns void language sql security definer set search_path = '' as $$
  update public.eu_ia_uso
     set estado = case when p_ok then 'listo' else 'fallo' end,
         modelo = left(p_modelo, 80),
         tokens_entrada = greatest(0, coalesce(p_entrada, 0)),
         tokens_salida = greatest(0, coalesce(p_salida, 0)),
         costo = least(greatest(coalesce(p_costo, 0), 0), 99999)
   where id = p_id and estado = 'pendiente';
$$;
revoke all on function public.eu_ia_terminar(bigint, boolean, text, int, int, numeric) from public, anon, authenticated;
grant execute on function public.eu_ia_terminar(bigint, boolean, text, int, int, numeric) to service_role;

-- Resumen del mes para el admin: pedidos, fallas, gasto y las cuentas que más usan
create or replace function public.eu_admin_ia_mes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_desde timestamptz := date_trunc('month', now() at time zone 'America/Caracas') at time zone 'America/Caracas';
begin
  perform eu_priv.exigir_admin();
  return jsonb_build_object(
    'pedidos', (select count(*) from public.eu_ia_uso where creado >= v_desde and estado = 'listo'),
    'fallos', (select count(*) from public.eu_ia_uso where creado >= v_desde and estado = 'fallo'),
    'costo', (select coalesce(round(sum(costo), 4), 0) from public.eu_ia_uso where creado >= v_desde),
    'tope', eu_priv.ajuste_num('{ia,topeMes}', 50),
    'cuentas', coalesce((select jsonb_agg(x order by x.costo desc, x.pedidos desc) from (
        select s.id, s.nombre, s.slug, count(*) filter (where u.estado = 'listo') as pedidos, round(sum(u.costo), 4) as costo
          from public.eu_ia_uso u join public.eu_sitios s on s.id = u.sitio_id
         where u.creado >= v_desde group by s.id, s.nombre, s.slug
         order by sum(u.costo) desc limit 10) x), '[]'::jsonb));
end $$;
revoke all on function public.eu_admin_ia_mes() from public, anon;
grant execute on function public.eu_admin_ia_mes() to authenticated, service_role;

-- Las ayudas de eu_priv no se llaman desde fuera
revoke all on function eu_priv.ia_cupo(text, text) from public, anon, authenticated;
revoke all on function eu_priv.ia_tope_cuenta(text) from public, anon, authenticated;
revoke all on function eu_priv.ia_inicio_mes(uuid) from public, anon, authenticated;
revoke all on function eu_priv.ia_usados(uuid, text, timestamptz) from public, anon, authenticated;
