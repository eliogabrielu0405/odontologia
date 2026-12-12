-- «Quiero ser afiliado» (/afiliados/): la persona deja su nombre y su WhatsApp, elige su código y le sale su
-- enlace al momento. El código queda activo de una vez; el admin lo ve en Creadores como «Nuevo» y lo marca
-- revisado o lo pausa. La inscripción se apaga en Ajustes > Creadores («creadores.inscripcion»).

alter table public.eu_creadores add column if not exists origen text not null default 'admin';
alter table public.eu_creadores add column if not exists revisado boolean not null default true;
alter table public.eu_creadores add column if not exists avisado timestamptz;  -- reservado para un aviso al teléfono del admin
do $$ begin
  alter table public.eu_creadores add constraint eu_creadores_origen check (origen in ('admin', 'inscripcion'));
exception when duplicate_object then null; end $$;

-- Huellas de conexión para frenar inscripciones en masa (se borran a los 30 días)
create table if not exists eu_priv.afiliados_intentos (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  origen text
);
create index if not exists afiliados_intentos_creado on eu_priv.afiliados_intentos (creado);
revoke all on eu_priv.afiliados_intentos from public, anon, authenticated;

-- ¿Está libre este código? (para que la página avise mientras lo escribe; no dice de quién es)
create or replace function public.eu_codigo_libre(p_codigo text)
returns boolean language sql stable security definer set search_path = '' as $$
  select upper(trim(coalesce(p_codigo, ''))) ~ '^[A-Z0-9]{4,20}$'
     and not exists (select 1 from public.eu_creadores where codigo = upper(trim(coalesce(p_codigo, ''))))
$$;
revoke all on function public.eu_codigo_libre(text) from public;
grant execute on function public.eu_codigo_libre(text) to anon, authenticated, service_role;

create or replace function public.eu_quiero_ser_afiliado(p_nombre text, p_whatsapp text, p_codigo text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_nombre text := trim(regexp_replace(coalesce(p_nombre, ''), '\s+', ' ', 'g'));
  v_tel text := eu_priv.tel(p_whatsapp);
  v_cod text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
  v_cab jsonb; v_ip text; v_origen text; v_id uuid;
begin
  if not coalesce((select case when datos->'creadores'->>'inscripcion' in ('true', 'false') then (datos->'creadores'->>'inscripcion')::boolean end
                     from public.eu_ajustes where id = 'eu'), true) then
    raise exception 'Por ahora no estamos sumando afiliados. Escríbenos por WhatsApp.';
  end if;
  if char_length(v_nombre) < 2 or char_length(v_nombre) > 80 then raise exception 'Escribe tu nombre.'; end if;
  if char_length(v_tel) < 10 or char_length(v_tel) > 15 then raise exception 'Escribe tu WhatsApp completo, por ejemplo 0414 123 4567'; end if;
  if v_cod !~ '^[A-Z0-9]{4,20}$' then raise exception 'Tu código lleva de 4 a 20 letras o números, sin espacios.'; end if;
  if v_cod ~ '^(TIENDO|ADMIN|GRATIS|PRUEBA|TEST|DESCUENTO)' then raise exception 'Ese código está reservado. Prueba con otro.'; end if;
  if exists (select 1 from public.eu_creadores where codigo = v_cod) then raise exception 'Ese código ya lo tiene otra persona. Prueba con otro.'; end if;
  if exists (select 1 from public.eu_creadores where eu_priv.tel(whatsapp) = v_tel) then
    raise exception 'Ya hay un afiliado con ese WhatsApp. Escríbenos si olvidaste tu código.';
  end if;

  begin v_cab := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then v_cab := null; end;
  v_ip := nullif(trim(coalesce(v_cab->>'cf-connecting-ip', v_cab->>'x-real-ip', split_part(coalesce(v_cab->>'x-forwarded-for', ''), ',', 1))), '');
  if v_ip is not null then
    v_origen := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex');
    if (select count(*) from eu_priv.afiliados_intentos where origen = v_origen and creado > now() - interval '1 day') >= 3 then
      raise exception 'Hoy ya se inscribieron varios afiliados desde tu conexión. Prueba mañana o escríbenos.';
    end if;
  end if;
  if (select count(*) from eu_priv.afiliados_intentos where creado > now() - interval '1 hour') >= 40 then
    raise exception 'Estamos recibiendo muchas inscripciones en este momento. Prueba en un rato.';
  end if;

  insert into public.eu_creadores (nombre, codigo, whatsapp, activo, origen, revisado)
  values (v_nombre, v_cod, v_tel, true, 'inscripcion', false) returning id into v_id;
  insert into eu_priv.afiliados_intentos (origen) values (v_origen);
  delete from eu_priv.afiliados_intentos where creado < now() - interval '30 days';
  return jsonb_build_object('id', v_id, 'codigo', v_cod,
    'descuento', greatest(0, least(90, eu_priv.ajuste_num('{creadores,descuento}', 10))),
    'basico', eu_priv.ajuste_num('{creadores,basico}', 2),
    'premium', eu_priv.ajuste_num('{creadores,premium}', 2.5));
end $$;
revoke all on function public.eu_quiero_ser_afiliado(text, text, text) from public;
grant execute on function public.eu_quiero_ser_afiliado(text, text, text) to anon, authenticated, service_role;

-- Lo que gana un afiliado, para la página de afiliados (sin sesión: solo números, y en público)
create or replace function public.eu_condiciones_afiliados()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'inscripcion', coalesce((select case when datos->'creadores'->>'inscripcion' in ('true', 'false') then (datos->'creadores'->>'inscripcion')::boolean end
                               from public.eu_ajustes where id = 'eu'), true),
    'descuento', greatest(0, least(90, eu_priv.ajuste_num('{creadores,descuento}', 10))),
    'basico', eu_priv.ajuste_num('{creadores,basico}', 2),
    'premium', eu_priv.ajuste_num('{creadores,premium}', 2.5))
$$;
revoke all on function public.eu_condiciones_afiliados() from public;
grant execute on function public.eu_condiciones_afiliados() to anon, authenticated, service_role;
