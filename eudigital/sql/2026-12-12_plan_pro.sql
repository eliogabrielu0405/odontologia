-- El plan Premium ahora se llama «Pro» en todo lo que ve la gente ($15 al mes; el Básico, $10).
-- Por dentro sigue siendo 'premium' (no cambian datos ni columnas): solo cambian los mensajes de error.
do $$
declare f record; d text;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname in ('public', 'eu_priv') and p.prokind = 'f'
             and p.proname in ('guardia_plan_cuenta', 'eu_cambiar_plantilla', 'eu_crear_pagina', 'guardia_plantilla_premium', 'eu_ia_reservar')
  loop
    d := pg_get_functiondef(f.oid);
    if position('plan Premium' in d) > 0 then execute replace(d, 'plan Premium', 'plan Pro'); end if;
  end loop;
end $$;
