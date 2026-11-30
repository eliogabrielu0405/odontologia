-- Recuperar la contraseña sin escribirle a Tiendo: código de recuperación.
-- El dueño crea su código desde el panel (o se le ofrece al registrarse). Se guarda cifrado (bcrypt),
-- sirve una sola vez y tiene límite de intentos (5 por usuario y 10 por conexión cada hora).
-- No aplica a las cuentas de administración.
create table if not exists eu_priv.recuperacion (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  codigo_hash text not null,
  creado timestamptz not null default now()
);
create table if not exists eu_priv.recuperacion_intentos (
  id bigserial primary key,
  usuario text not null,
  origen text,
  creado timestamptz not null default now()
);
create index if not exists recuperacion_intentos_usuario on eu_priv.recuperacion_intentos (usuario, creado);
create index if not exists recuperacion_intentos_origen on eu_priv.recuperacion_intentos (origen, creado);
alter table eu_priv.recuperacion enable row level security;
alter table eu_priv.recuperacion_intentos enable row level security;
revoke all on eu_priv.recuperacion, eu_priv.recuperacion_intentos from public, anon, authenticated;

-- Crea (o cambia) el código del usuario que está en su panel y lo devuelve una sola vez: XXXX-XXXX-XXXX
create or replace function public.eu_codigo_recuperacion()
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_alfabeto text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- sin 0/O ni 1/I para que no se confundan
  v_bytes bytea := extensions.gen_random_bytes(12);
  v_cod text := '';
begin
  if v_uid is null then raise exception 'Entra a tu panel primero' using errcode = '42501'; end if;
  if exists (select 1 from public.eu_admins where user_id = v_uid) then
    raise exception 'Las cuentas de administración no usan código de recuperación' using errcode = '42501';
  end if;
  for i in 0..11 loop
    v_cod := v_cod || substr(v_alfabeto, (get_byte(v_bytes, i) % 32) + 1, 1);
  end loop;
  insert into eu_priv.recuperacion (usuario_id, codigo_hash, creado)
  values (v_uid, extensions.crypt(v_cod, extensions.gen_salt('bf')), now())
  on conflict (usuario_id) do update set codigo_hash = excluded.codigo_hash, creado = now();
  return substr(v_cod, 1, 4) || '-' || substr(v_cod, 5, 4) || '-' || substr(v_cod, 9, 4);
end $$;

-- Cuándo creó su código el usuario del panel (null si no tiene)
create or replace function public.eu_tengo_codigo()
returns timestamptz language sql stable security definer set search_path = '' as $$
  select creado from eu_priv.recuperacion where usuario_id = (select auth.uid())
$$;

-- Con el usuario y el código pone la contraseña nueva. Devuelve false si no coinciden.
create or replace function public.eu_recuperar_clave(p_usuario text, p_codigo text, p_clave text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  v_usuario text := lower(trim(coalesce(p_usuario, '')));
  v_codigo text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9]', '', 'g'));
  v_uid uuid; v_hash text; v_cab jsonb; v_ip text; v_origen text;
begin
  if v_usuario !~ '^[a-z0-9-]{1,40}$' then raise exception 'Escribe tu usuario' using errcode = '22023'; end if;
  if char_length(coalesce(p_clave, '')) < 8 then raise exception 'La contraseña debe tener al menos 8 caracteres' using errcode = '22023'; end if;
  if octet_length(p_clave) > 72 then raise exception 'La contraseña es demasiado larga' using errcode = '22023'; end if;
  begin
    v_cab := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then v_cab := null;
  end;
  v_ip := nullif(trim(coalesce(v_cab->>'cf-connecting-ip', v_cab->>'x-real-ip', split_part(coalesce(v_cab->>'x-forwarded-for', ''), ',', 1))), '');
  if v_ip is not null then v_origen := encode(sha256(convert_to(v_ip, 'UTF8')), 'hex'); end if;
  if (select count(*) from eu_priv.recuperacion_intentos where usuario = v_usuario and creado > now() - interval '1 hour') >= 5
     or (v_origen is not null and (select count(*) from eu_priv.recuperacion_intentos where origen = v_origen and creado > now() - interval '1 hour') >= 10) then
    raise exception 'Hiciste muchos intentos. Espera una hora y vuelve a probar, o escríbenos por WhatsApp.' using errcode = 'P0001';
  end if;
  select u.id, r.codigo_hash into v_uid, v_hash
    from auth.users u join eu_priv.recuperacion r on r.usuario_id = u.id
   where u.email = v_usuario || '@clientes.eudigital.invalid'
     and not exists (select 1 from public.eu_admins a where a.user_id = u.id);
  if v_uid is null or char_length(v_codigo) <> 12 or extensions.crypt(v_codigo, v_hash) <> v_hash then
    insert into eu_priv.recuperacion_intentos (usuario, origen) values (v_usuario, v_origen);
    delete from eu_priv.recuperacion_intentos where creado < now() - interval '2 days';
    return false;
  end if;
  update auth.users set encrypted_password = extensions.crypt(p_clave, extensions.gen_salt('bf')), updated_at = now() where id = v_uid;
  delete from auth.sessions where user_id = v_uid;          -- cierra las sesiones abiertas
  delete from eu_priv.recuperacion where usuario_id = v_uid; -- el código sirve una sola vez
  delete from eu_priv.recuperacion_intentos where usuario = v_usuario;
  return true;
end $$;

revoke all on function public.eu_codigo_recuperacion(), public.eu_tengo_codigo(), public.eu_recuperar_clave(text, text, text) from public, anon, authenticated;
grant execute on function public.eu_codigo_recuperacion(), public.eu_tengo_codigo() to authenticated;
grant execute on function public.eu_recuperar_clave(text, text, text) to anon, authenticated;
