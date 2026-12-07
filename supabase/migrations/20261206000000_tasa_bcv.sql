-- Sonrisas · tasa oficial del dólar (BCV).
-- El servidor la busca cada 30 minutos en ve.dolarapi.com (publica la tasa del BCV con su fecha valor)
-- y guarda una fila por día. La app la lee con public.bcv_rate(). Si la fuente falla, queda la última
-- tasa guardada, y cada consultorio puede pasar a tasa manual desde la app.
create extension if not exists http with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;

create table if not exists public.exchange_rates (
  day date primary key,
  rate numeric(16,4) not null check (rate > 0),
  source text not null default 'dolarapi' check (char_length(source) <= 40),
  fetched_at timestamptz not null default now()
);
-- Sin políticas: solo se lee con bcv_rate() y solo escribe refresh_bcv_rate().
alter table public.exchange_rates enable row level security;

/** Guarda una tasa si es razonable: un salto de más de 3 veces contra la última de los últimos 30 días se descarta
    (protege de un error de la fuente; si algún día hay reconversión monetaria, se carga a mano). */
create or replace function public.save_bcv_rate(p_day date, p_rate numeric, p_source text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_last numeric;
begin
  if p_day is null or p_rate is null or p_rate <= 0 or p_day > public.today_ve() + 7 then
    return false;
  end if;
  select rate into v_last from public.exchange_rates
  where day <> p_day and day >= p_day - 30 order by day desc limit 1;
  if v_last is not null and (p_rate > v_last * 3 or p_rate < v_last / 3) then
    raise warning 'Tasa BCV descartada: % del % (la anterior era %)', p_rate, p_day, v_last;
    return false;
  end if;
  insert into public.exchange_rates (day, rate, source, fetched_at)
  values (p_day, round(p_rate, 4), p_source, now())
  on conflict (day) do update set rate = excluded.rate, source = excluded.source, fetched_at = excluded.fetched_at;
  return true;
end;
$$;

/** Busca la tasa del día en la fuente y la guarda. Devuelve qué pasó (para revisarlo a mano si hace falta). */
create or replace function public.refresh_bcv_rate() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_res extensions.http_response;
  v_json jsonb;
  v_rate numeric;
  v_day date;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '10');
  select * into v_res from extensions.http_get('https://ve.dolarapi.com/v1/dolares/oficial');
  if v_res.status <> 200 then
    return jsonb_build_object('ok', false, 'error', format('La fuente respondió %s', v_res.status));
  end if;
  v_json := v_res.content::jsonb;
  v_rate := nullif(v_json->>'promedio', '')::numeric;
  v_day := left(v_json->>'fechaActualizacion', 10)::date;
  if not public.save_bcv_rate(v_day, v_rate, 'dolarapi') then
    return jsonb_build_object('ok', false, 'error', 'Tasa no válida', 'day', v_day, 'rate', v_rate);
  end if;
  return jsonb_build_object('ok', true, 'day', v_day, 'rate', round(v_rate, 4));
exception when others then
  return jsonb_build_object('ok', false, 'error', sqlerrm);
end;
$$;

/** Tasa vigente para la app: la última guardada, con la anterior para mostrar cuánto cambió. */
create or replace function public.bcv_rate() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select jsonb_build_object(
      'rate', r.rate, 'date', r.day, 'source', r.source, 'updated_at', r.fetched_at,
      'previous', (select jsonb_build_object('rate', p.rate, 'date', p.day)
                   from public.exchange_rates p where p.day < r.day order by p.day desc limit 1))
    from public.exchange_rates r order by r.day desc limit 1), '{}'::jsonb);
$$;

revoke execute on function public.save_bcv_rate(date, numeric, text), public.refresh_bcv_rate() from public, anon, authenticated;
revoke execute on function public.bcv_rate() from public;
grant execute on function public.bcv_rate() to anon, authenticated;

-- Cada 30 minutos (la fuente es gratuita: 48 consultas al día).
select cron.schedule('sonrisas-tasa-bcv', '*/30 * * * *', $$select public.refresh_bcv_rate()$$);

-- Primeros datos: las últimas tasas publicadas (para mostrar la variación desde el primer día) y la de hoy.
do $$
declare
  v_res extensions.http_response;
  v_item jsonb;
begin
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '15');
  select * into v_res from extensions.http_get('https://ve.dolarapi.com/v1/historicos/dolares/oficial');
  if v_res.status = 200 then
    for v_item in
      select j from jsonb_array_elements(v_res.content::jsonb) j
      where (j->>'fecha')::date >= public.today_ve() - 21 order by j->>'fecha'
    loop
      perform public.save_bcv_rate((v_item->>'fecha')::date, (v_item->>'promedio')::numeric, 'dolarapi');
    end loop;
  end if;
exception when others then
  raise warning 'No se pudo cargar el historial de la tasa BCV: %', sqlerrm;
end;
$$;
select public.refresh_bcv_rate();
