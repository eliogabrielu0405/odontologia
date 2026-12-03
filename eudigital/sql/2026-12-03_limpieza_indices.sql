-- Ajustes que marcó el revisor de Supabase: un índice repetido y llaves sin índice.
drop index if exists public.eu_sitios_dueno_idx; -- igual a eu_sitios_dueno
create index if not exists eu_cuentas_creador_id_idx on public.eu_cuentas (creador_id);
create index if not exists eu_cuentas_referido_por_idx on public.eu_cuentas (referido_por);
create index if not exists eu_fallas_sitio_id_idx on public.eu_fallas (sitio_id);
alter table eu_priv.stock_huellas add column if not exists id bigint generated always as identity primary key;
alter table eu_priv.fallas_envios add column if not exists id bigint generated always as identity primary key;
