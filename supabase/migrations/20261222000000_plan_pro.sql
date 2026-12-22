-- Sonrisas · plan Pro: la clínica tiene su página web, hecha con la plantilla Consultorio de Tiendo.
--
-- 1) Dos planes: 'basico' (Sonrisas como siempre) y 'pro' (Sonrisas + página web). El precio del Pro lo pone el
--    administrador en Ajustes de cobro; en 0 el Pro no se ofrece y la app se ve igual que antes.
-- 2) Al aprobar un pago se activa el plan que pagó la clínica. Si cambia de plan con días ya pagados, esos días
--    se convierten según el precio mensual de cada plan (30 días de un plan de $10 son 20 de uno de $15).
-- 3) web_pages dice qué página tiene cada clínica y web_tickets guarda los pases de un solo uso con los que el
--    titular entra al editor de Tiendo sin otra contraseña. Los dos los escribe solo la función del servidor.

alter table public.platform_settings
  add column if not exists pro_monthly_price numeric(12,2) not null default 0 check (pro_monthly_price >= 0),
  add column if not exists pro_annual_price numeric(12,2) not null default 0 check (pro_annual_price >= 0);

alter table public.clinics
  add column if not exists plan text not null default 'basico' check (plan in ('basico', 'pro'));

alter table public.payment_reports
  add column if not exists plan text not null default 'basico' check (plan in ('basico', 'pro'));

-- ---------- Aprobar un pago (ahora también con el plan) ----------
drop function if exists public.approve_payment(uuid, int);
create or replace function public.approve_payment(p_report uuid, p_months int default null, p_plan text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_report public.payment_reports;
  v_clinic public.clinics;
  v_settings public.platform_settings;
  v_months int;
  v_plan text;
  v_left int;
  v_from numeric;
  v_to numeric;
  v_until date;
begin
  if not public.is_platform_admin() then
    raise exception 'Solo el administrador puede aprobar pagos.' using errcode = '42501';
  end if;
  select * into v_report from public.payment_reports where id = p_report for update;
  if not found then
    raise exception 'No encontramos ese pago.' using errcode = '22023';
  end if;
  if v_report.status = 'aprobado' then
    raise exception 'Este pago ya fue aprobado.' using errcode = '22023';
  end if;
  v_months := greatest(1, least(12, coalesce(p_months, v_report.months)));
  v_plan := coalesce(p_plan, v_report.plan);
  if v_plan not in ('basico', 'pro') then
    raise exception 'Ese plan no existe.' using errcode = '22023';
  end if;
  select * into v_clinic from public.clinics where id = v_report.clinic_id for update;
  select * into v_settings from public.platform_settings where id = 1;
  v_left := greatest(0, v_clinic.paid_until - public.today_ve());
  -- Los días de prueba no se pagaron: se suman tal cual, sin convertirlos.
  if v_plan <> v_clinic.plan and v_left > 0 and not v_clinic.trial then
    v_from := case v_clinic.plan when 'pro' then v_settings.pro_monthly_price else v_settings.monthly_price end;
    v_to := case v_plan when 'pro' then v_settings.pro_monthly_price else v_settings.monthly_price end;
    if v_from > 0 and v_to > 0 then
      v_left := floor(v_left * v_from / v_to)::int;
    end if;
  end if;
  update public.clinics
     set paid_until = ((public.today_ve() + v_left) + make_interval(months => v_months))::date,
         plan = v_plan,
         trial = false,
         status = case when status = 'suspendida' then 'activa' else status end
   where id = v_report.clinic_id
  returning paid_until into v_until;
  update public.payment_reports
     set status = 'aprobado', months = v_months, plan = v_plan, admin_note = '', reviewed_at = now(), reviewed_by = auth.uid()
   where id = p_report;
  return jsonb_build_object('paid_until', v_until, 'plan', v_plan);
end;
$$;
revoke execute on function public.approve_payment(uuid, int, text) from public, anon;
grant execute on function public.approve_payment(uuid, int, text) to authenticated;

-- ---------- Página web de cada clínica ----------
create table if not exists public.web_pages (
  clinic_id uuid primary key references public.clinics (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$'),
  ready boolean not null default false, -- true cuando Tiendo confirma que la página existe
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.web_pages enable row level security;
revoke all on public.web_pages from anon, authenticated;
grant select on public.web_pages to authenticated;
drop policy if exists web_pages_read on public.web_pages;
create policy web_pages_read on public.web_pages for select to authenticated
  using (clinic_id = (select public.my_clinic_id()) or (select public.is_platform_admin()));

-- Pases para entrar al editor: duran 3 minutos y sirven una sola vez. Se guarda solo su huella (SHA-256).
create table if not exists public.web_tickets (
  token_hash text primary key,
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '3 minutes'
);
create index if not exists web_tickets_clinic_idx on public.web_tickets (clinic_id, created_at desc);
create index if not exists web_tickets_user_idx on public.web_tickets (user_id);
alter table public.web_tickets enable row level security;
revoke all on public.web_tickets from anon, authenticated;
