-- Avisos al teléfono del dueño cuando le apartan una cita desde su página (Consultorio, Barbería).
-- Los dispositivos de los dueños van en la misma tabla eu_avisos que los del administrador, con rol
-- 'dueno'; los avisos de pagos y registros solo van a los de rol 'admin'. La función eu-avisos
-- (accion «cita») avisa una sola vez por cita (eu_citas.avisado).

alter table public.eu_avisos add column if not exists rol text not null default 'admin';
alter table public.eu_avisos drop constraint if exists eu_avisos_rol_check;
alter table public.eu_avisos add constraint eu_avisos_rol_check check (rol in ('admin', 'dueno'));

-- Cada dueño maneja solo sus propios dispositivos (y solo si tiene una página)
drop policy if exists eu_avisos_dueno on public.eu_avisos;
create policy eu_avisos_dueno on public.eu_avisos for all to authenticated
  using (rol = 'dueno' and user_id = (select auth.uid()))
  with check (rol = 'dueno' and user_id = (select auth.uid())
              and exists (select 1 from public.eu_sitios s where s.dueno = (select auth.uid())));

alter table public.eu_citas add column if not exists avisado timestamptz;
