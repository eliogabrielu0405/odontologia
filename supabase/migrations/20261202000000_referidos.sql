-- Sonrisas · programa de referidos.
-- Influencers (los crea el administrador) y consultorios (cada uno tiene su código) recomiendan Sonrisas.
-- Cuando un consultorio referido paga y el administrador aprueba el pago (o paga por Google Play), el referidor gana
-- referral_amount por cada mes pagado (el plan anual cubre 12 meses: 12 veces el monto). Si deja de pagar, deja de generar.
-- Cada referidor ve su saldo con un enlace privado (token), sin nombres de clínicas ni datos de pacientes.

alter table public.platform_settings
  add column referral_amount numeric(12,2) not null default 1 check (referral_amount >= 0),
  add column referral_enabled boolean not null default true;

create table public.referrers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{4,16}$'),
  kind text not null check (kind in ('influencer', 'clinica')),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null default '' check (char_length(phone) <= 30),
  payout_info text not null default '' check (char_length(payout_info) <= 300),
  clinic_id uuid unique references public.clinics (id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(16), 'hex'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check ((kind = 'clinica') = (clinic_id is not null))
);

alter table public.clinics
  add column referred_by uuid references public.referrers (id) on delete set null,
  add column referred_at timestamptz;
create index clinics_referred_by_idx on public.clinics (referred_by);

create table public.referral_commissions (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references public.referrers (id) on delete cascade,
  clinic_id uuid references public.clinics (id) on delete set null,
  report_id uuid unique references public.payment_reports (id) on delete set null,
  months int not null check (months between 1 and 12),
  amount numeric(12,2) not null check (amount >= 0),
  status text not null default 'pendiente' check (status in ('pendiente', 'pagada')),
  paid_at timestamptz,
  payout_note text not null default '' check (char_length(payout_note) <= 200),
  created_at timestamptz not null default now()
);
create index referral_commissions_referrer_idx on public.referral_commissions (referrer_id, status, created_at desc);
create index referral_commissions_clinic_idx on public.referral_commissions (clinic_id);

alter table public.referrers enable row level security;
alter table public.referral_commissions enable row level security;
-- El administrador maneja todo. Cada consultorio ve su propio código y sus comisiones (por las funciones de abajo).
create policy referrers_admin on public.referrers for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
create policy referrers_own_read on public.referrers for select to authenticated
  using (clinic_id = (select public.my_clinic_id()));
create policy commissions_admin on public.referral_commissions for all to authenticated
  using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));

-- ---------- Comisión al aprobar un pago ----------
create or replace function public.referral_on_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_ref public.referrers;
  v_amount numeric;
begin
  if new.status <> 'aprobado' or (tg_op = 'UPDATE' and old.status = 'aprobado') then
    return new;
  end if;
  select r.* into v_ref from public.clinics c join public.referrers r on r.id = c.referred_by where c.id = new.clinic_id;
  if v_ref.id is null or not v_ref.active or v_ref.clinic_id = new.clinic_id then
    return new;
  end if;
  select referral_amount into v_amount from public.platform_settings where id = 1 and referral_enabled;
  if coalesce(v_amount, 0) <= 0 then
    return new;
  end if;
  insert into public.referral_commissions (referrer_id, clinic_id, report_id, months, amount)
  values (v_ref.id, new.clinic_id, new.id, greatest(1, least(12, new.months)), v_amount * greatest(1, least(12, new.months)))
  on conflict (report_id) do nothing;
  return new;
end;
$$;
create trigger payment_reports_referral after insert or update of status on public.payment_reports
  for each row execute function public.referral_on_payment();

-- ---------- Funciones que usa la app ----------
-- Código a partir de un nombre: letras del nombre + 3 al azar (ej. DRAANA7K2).
create or replace function public.referral_code_from(p_name text) returns text
language plpgsql volatile set search_path = '' as $$
declare
  v_base text := left(regexp_replace(upper(translate(coalesce(p_name, ''), 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN')), '[^A-Z0-9]', '', 'g'), 8);
  v_code text;
begin
  if char_length(v_base) < 2 then v_base := 'SONRISA'; end if;
  loop
    v_code := v_base || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 3));
    exit when not exists (select 1 from public.referrers where code = v_code);
  end loop;
  return v_code;
end;
$$;

/** El consultorio (titular) ve su código, su enlace privado y lo que lleva ganado. Crea el código la primera vez. */
create or replace function public.my_referral() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_clinic public.clinics;
  v_ref public.referrers;
begin
  if public.my_role() is distinct from 'titular' then
    raise exception 'Solo el titular del consultorio puede ver el programa de referidos.' using errcode = '42501';
  end if;
  select * into v_clinic from public.clinics where id = public.my_clinic_id();
  select * into v_ref from public.referrers where clinic_id = v_clinic.id;
  if v_ref.id is null then
    insert into public.referrers (code, kind, name, phone, clinic_id)
    values (public.referral_code_from(v_clinic.name), 'clinica', v_clinic.name, v_clinic.phone, v_clinic.id)
    returning * into v_ref;
  end if;
  return public.referral_summary(v_ref.id);
end;
$$;

/** Resumen de un referidor: sin nombres de clínicas ni datos de pacientes. */
create or replace function public.referral_summary(p_referrer uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'name', r.name, 'code', r.code, 'kind', r.kind, 'token', r.token, 'active', r.active, 'payout_info', r.payout_info,
    'amount_per_month', (select referral_amount from public.platform_settings where id = 1),
    'referred', (select count(*) from public.clinics c where c.referred_by = r.id),
    'paying', (select count(*) from public.clinics c where c.referred_by = r.id and not c.trial and c.status = 'activa' and c.paid_until >= public.today_ve()),
    'in_trial', (select count(*) from public.clinics c where c.referred_by = r.id and c.trial),
    'pending', (select coalesce(sum(amount), 0) from public.referral_commissions where referrer_id = r.id and status = 'pendiente'),
    'paid', (select coalesce(sum(amount), 0) from public.referral_commissions where referrer_id = r.id and status = 'pagada'),
    'history', (select coalesce(jsonb_agg(x order by x->>'date' desc), '[]'::jsonb) from (
      select jsonb_build_object('date', to_char(rc.created_at at time zone 'America/Caracas', 'YYYY-MM-DD'), 'months', rc.months,
        'amount', rc.amount, 'status', rc.status, 'paid_at', to_char(rc.paid_at at time zone 'America/Caracas', 'YYYY-MM-DD')) x
      from public.referral_commissions rc where rc.referrer_id = r.id order by rc.created_at desc limit 60) h)
  ) from public.referrers r where r.id = p_referrer;
$$;

/** Página privada del referidor (enlace con token): no requiere iniciar sesión. */
create or replace function public.referral_status(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select public.referral_summary(r.id) - 'token' - 'payout_info'
  from public.referrers r where r.token = p_token and char_length(p_token) >= 24;
$$;

/** Al registrarse: dice si el código existe y de quién es (solo el nombre para mostrar). */
create or replace function public.check_referral_code(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('valid', true, 'name', r.name)
    from public.referrers r where r.code = upper(trim(p_code)) and r.active), jsonb_build_object('valid', false));
$$;

/** El consultorio dice cómo quiere cobrar sus comisiones (Pago Móvil, Zelle…). */
create or replace function public.update_my_referral_payout(p_info text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.my_role() is distinct from 'titular' then
    raise exception 'Solo el titular puede cambiar esto.' using errcode = '42501';
  end if;
  update public.referrers set payout_info = left(trim(coalesce(p_info, '')), 300) where clinic_id = public.my_clinic_id();
end;
$$;

revoke execute on function public.referral_on_payment(), public.referral_code_from(text), public.referral_summary(uuid) from public, anon, authenticated;
revoke execute on function public.my_referral(), public.update_my_referral_payout(text) from public, anon;
grant execute on function public.my_referral(), public.update_my_referral_payout(text) to authenticated;
grant execute on function public.referral_status(text), public.check_referral_code(text) to anon, authenticated;
-- El administrador crea códigos para influencers desde el panel.
grant execute on function public.referral_code_from(text) to authenticated;
