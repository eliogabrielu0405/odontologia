-- De qué anuncio o red llegó cada cuenta (enlaces con ?origen=instagram o utm_source=…).
-- La página de registro lo guarda justo después de crear la cuenta; el admin lo ve en Clientes.
alter table public.eu_cuentas add column if not exists campana text check (campana is null or char_length(campana) <= 60);

create or replace function public.eu_marcar_campana(p_campana text)
returns void language plpgsql security definer set search_path = '' as $$
declare v text := lower(left(regexp_replace(coalesce(p_campana, ''), '[^a-zA-Z0-9_.:-]+', '-', 'g'), 60));
begin
  if auth.uid() is null or v in ('', '-') then return; end if;
  -- Solo la cuenta recién creada (última hora) y una sola vez
  update public.eu_cuentas c set campana = v
    from public.eu_sitios s
   where s.id = c.sitio_id and s.dueno = auth.uid() and c.campana is null and c.creado > now() - interval '1 hour';
end $$;
revoke all on function public.eu_marcar_campana(text) from public, anon;
grant execute on function public.eu_marcar_campana(text) to authenticated;
