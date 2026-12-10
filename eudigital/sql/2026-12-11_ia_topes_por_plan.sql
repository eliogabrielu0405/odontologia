-- IA acorde al precio: tope de gasto por cuenta al mes de $1 en Básico y $2,50 en Premium
-- (mensajes y fotos juntos). La prueba gratis sigue con $0,30 y los cupos de antes.

create or replace function eu_priv.ia_cupo(p_plan text, p_tipo text) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(0, least(100000, eu_priv.ajuste_num(array['ia', 'cupos', coalesce(p_plan, 'prueba'), p_tipo],
    case p_tipo
      when 'texto' then case p_plan when 'premium_plus' then 500 when 'premium' then 150 when 'basico' then 60 else 30 end
      when 'foto' then case p_plan when 'premium_plus' then 40 when 'premium' then 10 when 'basico' then 4 else 2 end
      when 'menu' then case p_plan when 'premium_plus' then 10 when 'premium' then 3 else 0 end
      when 'colores' then case p_plan when 'premium_plus' then 20 when 'premium' then 10 else 0 end
      else 0 end)::int))
$$;

create or replace function eu_priv.ia_tope_cuenta(p_plan text) returns numeric
language sql stable security definer set search_path = '' as $$
  select eu_priv.ajuste_num(array['ia', 'topeCuenta', coalesce(p_plan, 'prueba')],
    case p_plan when 'premium_plus' then 6 when 'premium' then 2.5 when 'basico' then 1 else 0.3 end)
$$;

revoke all on function eu_priv.ia_cupo(text, text) from public, anon, authenticated;
revoke all on function eu_priv.ia_tope_cuenta(text) from public, anon, authenticated;
