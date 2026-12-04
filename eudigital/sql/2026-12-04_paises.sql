-- Países: Tiendo trabaja con negocios de Venezuela, Argentina, Chile, Colombia, Ecuador, El Salvador,
-- España, Estados Unidos y Panamá. Cada página guarda su país y su zona horaria en el contenido
-- (contenido.negocio.pais y contenido.negocio.zona). La moneda, el teléfono y las formas de pago de
-- cada país están en core/catalogos.js (K.paises). Solo Venezuela usa bolívares y la tasa del BCV.
-- Las páginas de antes de los países no tienen país: son de Venezuela.
--
-- Aquí:
--   1. eu_priv.zona_pais y eu_priv.zona_sitio: la zona horaria de un país o de una página.
--   2. El día de las visitas, el resumen del panel y los reportes, con la hora local de cada negocio.
--   3. eu_registrarse recibe el país (p_pais) y la zona (p_zona) del negocio.
-- Las fechas de la suscripción (prueba, vencimiento) siguen en la hora de Caracas, la de Tiendo.

-- 1. Zonas horarias -------------------------------------------------------------------------------
-- La zona de un país: la que eligió el negocio si es de su país (Estados Unidos y España tienen
-- varias); si no, la principal del país. Para sumar un país, agrégalo aquí y en core/catalogos.js.
create or replace function eu_priv.zona_pais(p_pais text, p_zona text)
returns text language sql immutable set search_path = '' as $$
  with z(pais, zona, principal) as (values
    ('VE', 'America/Caracas', true),
    ('AR', 'America/Argentina/Buenos_Aires', true),
    ('CL', 'America/Santiago', true),
    ('CO', 'America/Bogota', true),
    ('EC', 'America/Guayaquil', true),
    ('SV', 'America/El_Salvador', true),
    ('ES', 'Europe/Madrid', true), ('ES', 'Atlantic/Canary', false),
    ('US', 'America/New_York', true), ('US', 'America/Chicago', false), ('US', 'America/Denver', false),
    ('US', 'America/Phoenix', false), ('US', 'America/Los_Angeles', false), ('US', 'America/Puerto_Rico', false),
    ('US', 'America/Anchorage', false), ('US', 'Pacific/Honolulu', false),
    ('PA', 'America/Panama', true))
  select coalesce(
    (select z.zona from z where z.pais = upper(coalesce(nullif(trim(p_pais), ''), 'VE')) and z.zona = p_zona),
    (select z.zona from z where z.pais = upper(coalesce(nullif(trim(p_pais), ''), 'VE')) and z.principal),
    'America/Caracas')
$$;

create or replace function eu_priv.pais_valido(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p, '') in ('VE', 'AR', 'CL', 'CO', 'EC', 'SV', 'ES', 'US', 'PA')
$$;

-- La zona de una página (solo devuelve el nombre de la zona horaria, que la página ya muestra)
create or replace function eu_priv.zona_sitio(p_sitio uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select eu_priv.zona_pais(s.contenido #>> '{negocio,pais}', s.contenido #>> '{negocio,zona}') from public.eu_sitios s where s.id = p_sitio),
    'America/Caracas')
$$;

revoke all on function eu_priv.zona_pais(text, text) from public;
revoke all on function eu_priv.pais_valido(text) from public;
revoke all on function eu_priv.zona_sitio(uuid) from public;
-- Los reportes y el resumen corren con el usuario del panel
grant execute on function eu_priv.zona_pais(text, text) to authenticated;
grant execute on function eu_priv.zona_sitio(uuid) to authenticated;

-- 2. Visitas, resumen y reportes con la hora del negocio ---------------------------------------------
create or replace function public.eu_registrar_visita(p_sitio uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_hoy date;
begin
  if p_sitio is null then return; end if;
  if not exists (select 1 from public.eu_sitios where id = p_sitio and estado = 'activo') then return; end if;
  v_hoy := (now() at time zone eu_priv.zona_sitio(p_sitio))::date;
  insert into public.eu_visitas (sitio_id, dia, visitas) values (p_sitio, v_hoy, 1)
  on conflict (sitio_id, dia) do update set visitas = least(public.eu_visitas.visitas + 1, 50000);
end $$;

create or replace function public.eu_resumen_pedidos(p_sitio uuid)
returns jsonb language sql stable set search_path = '' as $$
  with z as (select eu_priv.zona_sitio(p_sitio) as zona),
  h as (select (now() at time zone z.zona)::date as hoy from z),
  base as (
    select p.creado, (p.creado at time zone z.zona) as hora, p.total, p.tipo, p.items
      from public.eu_pedidos p, z
     where p.sitio_id = p_sitio and p.creado > now() - interval '75 days'),
  dias as (select generate_series(h.hoy - 13, h.hoy, interval '1 day')::date as dia from h),
  por_dia as (select hora::date as dia, count(*) as n, sum(total) as t from base group by 1),
  vis as (select v.dia, v.visitas from public.eu_visitas v, h where v.sitio_id = p_sitio and v.dia > h.hoy - 75)
  select jsonb_build_object(
    'hoy', (select jsonb_build_object('n', count(*), 'total', coalesce(sum(total), 0)) from base, h where base.hora::date = h.hoy),
    'semana', (select jsonb_build_object('n', count(*), 'total', coalesce(sum(total), 0)) from base, h where base.hora::date > h.hoy - 7),
    'mes', (select jsonb_build_object('n', count(*), 'total', coalesce(sum(total), 0)) from base, h
             where date_trunc('month', base.hora) = date_trunc('month', h.hoy::timestamp)),
    'mesPasado', (select jsonb_build_object('n', count(*), 'total', coalesce(sum(total), 0)) from base, h
             where date_trunc('month', base.hora) = date_trunc('month', h.hoy::timestamp) - interval '1 month'),
    'dias', (select coalesce(jsonb_agg(jsonb_build_object('dia', to_char(d.dia, 'YYYY-MM-DD'), 'n', coalesce(x.n, 0), 'total', coalesce(x.t, 0),
                                                          'visitas', coalesce((select vis.visitas from vis where vis.dia = d.dia), 0)) order by d.dia), '[]'::jsonb)
               from dias d left join por_dia x on x.dia = d.dia),
    'top', (select coalesce(jsonb_agg(t order by t.cantidad desc, t.nombre), '[]'::jsonb) from (
               select it->>'nombre' as nombre, sum((it->>'cantidad')::int) as cantidad,
                      sum((it->>'cantidad')::int * (it->>'precio')::numeric) as total
                 from base, h, jsonb_array_elements(base.items) as it
                where base.hora::date > h.hoy - 30
                group by 1 order by 2 desc, 1 limit 5) t),
    'tipos', (select coalesce(jsonb_object_agg(coalesce(t.tipo, 'otro'), t.n), '{}'::jsonb) from (
               select base.tipo, count(*) as n from base, h where base.hora::date > h.hoy - 30 group by 1) t),
    'ultimos', (select coalesce(jsonb_agg(u order by u.creado desc), '[]'::jsonb) from (
               select p.creado, p.total, p.tipo, p.pago, p.items from public.eu_pedidos p
                where p.sitio_id = p_sitio order by p.creado desc limit 15) u),
    'historico', (select count(*) from public.eu_pedidos p where p.sitio_id = p_sitio),
    'visitas', (select jsonb_build_object(
                  'hoy', coalesce((select sum(visitas) from vis, h where vis.dia = h.hoy), 0),
                  'semana', coalesce((select sum(visitas) from vis, h where vis.dia > h.hoy - 7), 0),
                  'mes', coalesce((select sum(visitas) from vis, h where date_trunc('month', vis.dia) = date_trunc('month', h.hoy)), 0),
                  'historico', coalesce((select sum(v.visitas) from public.eu_visitas v where v.sitio_id = p_sitio), 0)))
  );
$$;

create or replace function public.eu_reporte(p_sitio uuid, p_desde timestamptz, p_hasta timestamptz, p_por text default 'dia',
                                             p_ant_desde timestamptz default null, p_ant_hasta timestamptz default null)
returns jsonb language sql stable set search_path = '' as $$
  with z as (select eu_priv.zona_sitio(p_sitio) as zona),
  base as (
    select p.creado, (p.creado at time zone z.zona) as local, p.total, p.tipo, p.pago, p.items, p.estado, p.tasa
      from public.eu_pedidos p, z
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
    select e.dia, e.visitas from public.eu_visitas e, z
     where e.sitio_id = p_sitio
       and e.dia >= (p_desde at time zone z.zona)::date
       and e.dia < ((p_hasta - interval '1 second') at time zone z.zona)::date + 1)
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

-- 3. Registro con el país del negocio -------------------------------------------------------------
-- Se cambia la firma (dos datos nuevos al final): se borra la de antes para que no queden dos.
drop function if exists public.eu_registrarse(text, text, text, text, text, text, text);

create or replace function public.eu_registrarse(p_usuario text, p_clave text, p_nombre text, p_plantilla text, p_whatsapp text,
                                                 p_contacto text default null, p_codigo text default null,
                                                 p_pais text default 'VE', p_zona text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_slug text := lower(trim(coalesce(p_usuario, '')));
  v_nombre text := trim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_pais text := upper(coalesce(nullif(trim(p_pais), ''), 'VE'));
  v_tel text := eu_priv.tel(p_whatsapp);
  v_dias int := greatest(1, least(90, eu_priv.ajuste_num('{diasPrueba}', 15)::int));
  v_hora int := greatest(10, least(1000, eu_priv.ajuste_num('{topeRegistrosHora}', 100)::int));
  v_dia int := greatest(20, least(5000, eu_priv.ajuste_num('{topeRegistrosDia}', 500)::int));
  v_conexion int := greatest(1, least(50, eu_priv.ajuste_num('{topeRegistrosConexion}', 6)::int));
  v_hoy date := (now() at time zone 'America/Caracas')::date;
  v_cab jsonb; v_ip text; v_origen text; v_uid uuid; v_sitio uuid; v_creador record;
begin
  if not coalesce((select case when datos->>'registroAbierto' in ('true', 'false') then (datos->>'registroAbierto')::boolean end
                     from public.eu_ajustes where id = 'eu'), true) then
    raise exception 'El registro está cerrado por ahora. Escríbenos por WhatsApp y te creamos tu página.';
  end if;
  if not eu_priv.usuario_valido(v_slug) then
    raise exception 'Elige un usuario de 3 a 40 letras minúsculas, números o guiones. Algunos nombres están reservados.';
  end if;
  if char_length(v_nombre) < 2 or char_length(v_nombre) > 80 then
    raise exception 'Escribe el nombre de tu negocio';
  end if;
  if not eu_priv.plantilla_valida(p_plantilla) then
    raise exception 'Elige una plantilla';
  end if;
  if not eu_priv.pais_valido(v_pais) then
    raise exception 'Elige el país de tu negocio';
  end if;
  if char_length(v_tel) < 10 or char_length(v_tel) > 15 then
    if v_pais = 'VE' then raise exception 'Escribe tu WhatsApp completo, por ejemplo 0414 123 4567'; end if;
    raise exception 'Escribe tu WhatsApp completo, con el código de tu país';
  end if;
  if exists (select 1 from public.eu_sitios where slug = v_slug) then
    raise exception 'Ese usuario ya está en uso. Prueba con otro.';
  end if;
  if nullif(trim(coalesce(p_codigo, '')), '') is not null then
    select id, codigo into v_creador from public.eu_creadores where codigo = upper(trim(p_codigo)) and activo;
    if not found then raise exception 'Ese código de creador no existe. Revísalo o déjalo vacío.'; end if;
  end if;
  if exists (select 1 from public.eu_cuentas c where eu_priv.tel(c.telefono) = v_tel) then
    raise exception 'Ya hay una cuenta con ese WhatsApp. Entra a tu panel o escríbenos si olvidaste tu usuario.';
  end if;
  begin
    v_cab := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then v_cab := null;
  end;
  v_ip := nullif(trim(coalesce(v_cab->>'cf-connecting-ip', v_cab->>'x-real-ip', split_part(coalesce(v_cab->>'x-forwarded-for', ''), ',', 1))), '');
  if v_ip is not null then
    v_origen := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex');
    if (select count(*) from eu_priv.registros where origen = v_origen and creado > now() - interval '1 day') >= v_conexion then
      raise exception 'Hoy ya se crearon varias cuentas desde tu conexión. Prueba mañana o escríbenos por WhatsApp.';
    end if;
  end if;
  if (select count(*) from eu_priv.registros where creado > now() - interval '1 hour') >= v_hora
     or (select count(*) from eu_priv.registros where creado > now() - interval '1 day') >= v_dia then
    raise exception 'Estamos recibiendo muchos registros en este momento. Prueba en un rato.';
  end if;
  v_uid := eu_priv.alta_usuario(v_slug || '@clientes.eudigital.invalid', p_clave);
  insert into public.eu_sitios (slug, nombre, plantilla, contenido, dueno)
  values (v_slug, v_nombre, p_plantilla,
          jsonb_build_object('negocio', jsonb_build_object('pais', v_pais, 'zona', eu_priv.zona_pais(v_pais, p_zona),
                                                           'whatsapp', v_tel, 'direccion', '', 'referencia', '', 'ciudad', '', 'mapa', '',
                                                           'instagram', '', 'tiktok', '', 'facebook', '')),
          v_uid)
  returning id into v_sitio;
  insert into public.eu_cuentas (sitio_id, precio_mensual, vence, contacto, telefono, plan, ciclo, origen, creador_id, creador_codigo)
  values (v_sitio, eu_priv.ajuste_num('{precios,basico,mensual}', 10), v_hoy + v_dias,
          nullif(left(trim(coalesce(p_contacto, '')), 80), ''), v_tel, 'prueba', 'mensual', 'registro', v_creador.id, v_creador.codigo);
  insert into eu_priv.registros (origen, slug) values (v_origen, v_slug);
  delete from eu_priv.registros where creado < now() - interval '30 days';
  return jsonb_build_object('sitio', v_sitio, 'usuario', v_slug, 'vence', v_hoy + v_dias, 'dias', v_dias, 'pais', v_pais);
end $$;

revoke all on function public.eu_registrarse(text, text, text, text, text, text, text, text, text) from public;
grant execute on function public.eu_registrarse(text, text, text, text, text, text, text, text, text) to anon, authenticated, service_role;
