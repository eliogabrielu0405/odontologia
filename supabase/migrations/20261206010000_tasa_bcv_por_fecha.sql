-- Sonrisas · tasa BCV por fecha.
-- La tasa que rige un día es la última con fecha valor igual o anterior a ese día. El BCV publica por
-- adelantado la del próximo día hábil: esa se muestra como "próxima" y se usa desde su fecha valor.
-- La app recibe además los últimos 90 días, para convertir con la tasa de su día los cobros que se
-- registran con fecha pasada (también sin conexión).

/** Guarda una tasa si es razonable: se compara con la guardada más cercana en fecha (±30 días) y un salto
    de más de 3 veces se descarta (error de la fuente; si algún día hay reconversión, se carga a mano). */
create or replace function public.save_bcv_rate(p_day date, p_rate numeric, p_source text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_near numeric;
begin
  if p_day is null or p_rate is null or p_rate <= 0 or p_day > public.today_ve() + 7 then
    return false;
  end if;
  select rate into v_near from public.exchange_rates
  where day <> p_day and day between p_day - 30 and p_day + 30
  order by abs(day - p_day), day desc limit 1;
  if v_near is not null and (p_rate > v_near * 3 or p_rate < v_near / 3) then
    raise warning 'Tasa BCV descartada: % del % (la más cercana era %)', p_rate, p_day, v_near;
    return false;
  end if;
  insert into public.exchange_rates (day, rate, source, fetched_at)
  values (p_day, round(p_rate, 4), p_source, now())
  on conflict (day) do update set rate = excluded.rate, source = excluded.source, fetched_at = excluded.fetched_at;
  return true;
end;
$$;

/** Tasa vigente hoy, con la anterior, la próxima ya publicada y los últimos 90 días ([fecha, tasa]).
    updated_at es la última vez que el servidor leyó la fuente con éxito. */
create or replace function public.bcv_rate() returns jsonb
language sql stable security definer set search_path = '' as $$
  with cur as (
    select r.day, r.rate, r.source from public.exchange_rates r
    where r.day <= public.today_ve() order by r.day desc limit 1
  )
  select coalesce((
    select jsonb_build_object(
      'rate', c.rate, 'date', c.day, 'source', c.source,
      'updated_at', (select max(x.fetched_at) from public.exchange_rates x),
      'previous', (select jsonb_build_object('rate', p.rate, 'date', p.day)
                   from public.exchange_rates p where p.day < c.day order by p.day desc limit 1),
      'next', (select jsonb_build_object('rate', n.rate, 'date', n.day)
               from public.exchange_rates n where n.day > c.day order by n.day limit 1),
      'history', (select jsonb_agg(jsonb_build_array(h.day, h.rate) order by h.day)
                  from public.exchange_rates h where h.day between c.day - 90 and c.day))
    from cur c), '{}'::jsonb);
$$;

-- Solo la usan los usuarios con sesión iniciada.
revoke execute on function public.bcv_rate() from public, anon;
grant execute on function public.bcv_rate() to authenticated;

-- Historia completa de la tasa oficial publicada por la fuente (desde 2023), de la más nueva a la más vieja.
do $$
declare
  v_res extensions.http_response;
  v_item jsonb;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '20');
  select * into v_res from extensions.http_get('https://ve.dolarapi.com/v1/historicos/dolares/oficial');
  if v_res.status = 200 then
    for v_item in
      select j from jsonb_array_elements(v_res.content::jsonb) j
      where j->>'fecha' ~ '^\d{4}-\d{2}-\d{2}$' and (j->>'promedio') is not null
      order by j->>'fecha' desc
    loop
      begin
        perform public.save_bcv_rate((v_item->>'fecha')::date, (v_item->>'promedio')::numeric, 'dolarapi');
      exception when others then
        null; -- una fila con formato inesperado se salta sin perder las demás
      end;
    end loop;
  end if;
exception when others then
  raise warning 'No se pudo cargar la historia de la tasa BCV: %', sqlerrm;
end;
$$;
