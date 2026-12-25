-- Encuestas en la campanita del panel: Tiendo pregunta «¿Cómo te está yendo?» y el dueño contesta Mal, Regular o
-- Bien. Con Mal o Regular se le pregunta en qué se puede mejorar. Las respuestas salen en el administrador
-- (Novedades) y le llegan a Tiendo como aviso al teléfono (función eu-avisos, acción «encuesta»).
-- Una encuesta es un aviso más de eu_novedades (tipo «encuesta»): se elige a quién le llega igual que los demás.
-- Va después de 2026-12-23_novedades.sql. Se puede correr más de una vez.

alter table public.eu_novedades drop constraint if exists eu_novedades_tipo_check;
alter table public.eu_novedades add constraint eu_novedades_tipo_check check (tipo in ('novedad', 'premio', 'encuesta'));

-- Una respuesta por cuenta. Puede cambiarla, pero no sin fin: cada cambio le avisa a Tiendo.
create table if not exists public.eu_encuestas (
  novedad_id uuid not null references public.eu_novedades(id) on delete cascade,
  sitio_id uuid not null references public.eu_sitios(id) on delete cascade,
  nivel text not null check (nivel in ('mal', 'regular', 'bien')),
  mensaje text not null default '' check (length(mensaje) <= 600),
  respondida timestamptz not null default now(),
  cambios int not null default 0,
  avisado timestamptz,   -- cuándo se le avisó a Tiendo de esta respuesta; vuelve a null si la cambia
  primary key (novedad_id, sitio_id)
);
create index if not exists eu_encuestas_sitio on public.eu_encuestas (sitio_id);
alter table public.eu_encuestas enable row level security;
revoke all on public.eu_encuestas from public, anon, authenticated;
grant select, update on public.eu_encuestas to service_role; -- eu-avisos lee la respuesta y la marca como avisada

/* ---------- El panel del dueño ---------- */
create or replace function public.eu_novedades_mias(p_sitio uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v uuid := eu_priv.novedad_cuenta(p_sitio);
begin
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', n.id, 'tipo', n.tipo, 'emoji', n.emoji, 'titulo', n.titulo, 'texto', n.texto, 'boton', n.boton,
             'publicado', n.publicado, 'nueva', d.nueva, 'premio', d.dado,
             'respuesta', case when e.nivel is not null then jsonb_build_object('nivel', e.nivel, 'mensaje', e.mensaje) end) order by n.publicado desc, n.id)
      from (select * from eu_priv.novedades_de(v) z order by z.publicado desc, z.id limit 30) d
      join public.eu_novedades n on n.id = d.id
      left join public.eu_encuestas e on e.novedad_id = d.id and e.sitio_id = v), '[]'::jsonb);
end $$;

-- Contesta la encuesta, o cambia lo que contestó. Con «bien» no se guarda mensaje: solo se le pide a quien le va mal o regular.
create or replace function public.eu_encuesta_responder(p_id uuid, p_sitio uuid, p_nivel text, p_mensaje text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare
  v uuid := eu_priv.novedad_cuenta(p_sitio);
  v_msg text := case when p_nivel = 'bien' then '' else left(trim(coalesce(p_mensaje, '')), 600) end;
  v_cambios int;
begin
  if p_nivel is null or p_nivel not in ('mal', 'regular', 'bien') then raise exception 'Elige cómo te va.' using errcode = '22023'; end if;
  if not exists (select 1 from eu_priv.novedades_de(v) d join public.eu_novedades n on n.id = d.id where d.id = p_id and n.tipo = 'encuesta') then
    raise exception 'Esta encuesta ya no está abierta.' using errcode = 'P0002'; end if;
  insert into public.eu_encuestas as x (novedad_id, sitio_id, nivel, mensaje) values (p_id, v, p_nivel, v_msg)
  on conflict (novedad_id, sitio_id) do update set nivel = excluded.nivel, mensaje = excluded.mensaje, respondida = now(), cambios = x.cambios + 1, avisado = null
    where (x.nivel, x.mensaje) is distinct from (excluded.nivel, excluded.mensaje)
  returning x.cambios into v_cambios;
  if v_cambios > 20 then raise exception 'Ya cambiaste tu respuesta muchas veces.' using errcode = '22023'; end if;
end $$;

/* ---------- El administrador de Tiendo ---------- */
create or replace function public.eu_novedades_admin() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform eu_priv.exigir_admin();
  return coalesce((
    select jsonb_agg(to_jsonb(n) || jsonb_build_object(
        'alcance', case when n.premio is not null then (select count(*) from public.eu_novedades_cuentas x where x.novedad_id = n.id and x.premio is not null)
                        else (select count(*) from public.eu_sitios s where s.principal is null and eu_priv.novedad_toca(s.id, n.sitio_id, n.planes, n.plantillas)
                                and (n.tipo = 'novedad' or n.publicado > s.creado)) end,
        'vistas', (select count(*) from public.eu_novedades_cuentas x where x.novedad_id = n.id and x.visto is not null),
        'respuestas', case when n.tipo = 'encuesta' then coalesce((select jsonb_agg(jsonb_build_object('sitio_id', e.sitio_id, 'nombre', s.nombre, 'nivel', e.nivel, 'mensaje', e.mensaje, 'respondida', e.respondida) order by e.respondida desc)
                        from public.eu_encuestas e join public.eu_sitios s on s.id = e.sitio_id where e.novedad_id = n.id), '[]'::jsonb) end) order by n.publicado desc, n.id)
      from (select * from public.eu_novedades z order by z.publicado desc, z.id limit 100) n), '[]'::jsonb);
end $$;

-- La misma de 2026-12-23_novedades.sql; solo cambia que acepta el tipo «encuesta» (y le quita el botón)
create or replace function public.eu_novedad_publicar(p_id uuid, p_tipo text, p_emoji text, p_titulo text, p_texto text, p_boton text,
  p_hasta date default null, p_sitio uuid default null, p_planes text[] default null, p_plantillas text[] default null, p_dias int default 0, p_ia jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_tipo text := case when p_tipo in ('premio', 'encuesta') then p_tipo else 'novedad' end;
  v_titulo text := left(trim(coalesce(p_titulo, '')), 80);
  v_texto text := left(trim(coalesce(p_texto, '')), 800);
  v_emoji text := left(trim(coalesce(p_emoji, '')), 12);
  v_boton text := case when p_tipo = 'encuesta' then '' else trim(coalesce(p_boton, '')) end; -- la encuesta trae sus propios botones
  v_planes text[] := nullif(p_planes, '{}'); v_plantillas text[] := nullif(p_plantillas, '{}');
  v_dias int := coalesce(p_dias, 0);
  v_txt int := coalesce((p_ia->>'texto')::int, 0); v_menu int := coalesce((p_ia->>'menu')::int, 0);
  v_col int := coalesce((p_ia->>'colores')::int, 0); v_foto int := coalesce((p_ia->>'foto')::int, 0);
  v_vale int := coalesce((p_ia->>'vale')::int, 30);
  v_hoy date := eu_priv.novedad_hoy();
  v_ia boolean; v_sitio uuid; v_premio jsonb; v_dado jsonb; v_vence date; v_n int := 0; r record;
begin
  perform eu_priv.exigir_admin();
  if p_id is null then raise exception 'Falta el aviso.' using errcode = '22023'; end if;
  if v_titulo = '' then raise exception 'Escribe el título.' using errcode = '22023'; end if;
  if v_boton <> '' and v_boton !~ '^[a-z][a-z-]{1,29}$' and (v_boton !~ '^https://[^\s]+$' or length(v_boton) > 300) then
    raise exception 'El enlace del botón debe empezar por https://' using errcode = '22023'; end if;

  -- Ya estaba publicado: se corrige
  update public.eu_novedades n set emoji = v_emoji, titulo = v_titulo, texto = v_texto, boton = v_boton, hasta = p_hasta where n.id = p_id;
  if found then return jsonb_build_object('nuevo', false); end if;

  if v_dias < 0 or v_dias > 365 then raise exception 'Los días van de 1 a 365.' using errcode = '22023'; end if;
  if least(v_txt, v_menu, v_col, v_foto) < 0 or v_txt > 1000 or greatest(v_menu, v_col, v_foto) > 100 then
    raise exception 'Revisa los créditos de IA: hasta 1000 textos y hasta 100 de lo demás.' using errcode = '22023'; end if;
  if v_vale < 1 or v_vale > 365 then raise exception 'Los créditos valen de 1 a 365 días.' using errcode = '22023'; end if;
  v_ia := v_txt + v_menu + v_col + v_foto > 0;
  if v_tipo <> 'premio' and (v_dias > 0 or v_ia) then raise exception 'Para regalar algo, el aviso tiene que ser un premio.' using errcode = '22023'; end if;
  if p_sitio is not null then
    select coalesce(s.principal, s.id) into v_sitio from public.eu_sitios s where s.id = p_sitio;
    if v_sitio is null then raise exception 'Ese cliente ya no existe.' using errcode = 'P0002'; end if;
    v_planes := null; v_plantillas := null;
  end if;
  v_premio := nullif(case when v_dias > 0 then jsonb_build_object('dias', v_dias) else '{}'::jsonb end
    || case when v_ia then jsonb_build_object('ia', jsonb_build_object('texto', v_txt, 'menu', v_menu, 'colores', v_col, 'foto', v_foto, 'vale', v_vale)) else '{}'::jsonb end, '{}'::jsonb);

  insert into public.eu_novedades (id, tipo, emoji, titulo, texto, boton, sitio_id, planes, plantillas, premio, hasta)
  values (p_id, v_tipo, v_emoji, v_titulo, v_texto, v_boton, v_sitio, v_planes, v_plantillas, v_premio, p_hasta)
  on conflict (id) do nothing;
  if not found then return jsonb_build_object('nuevo', false); end if; -- otro toque llegó primero
  if v_premio is null then return jsonb_build_object('nuevo', true, 'dados', 0); end if;

  for r in
    select c.sitio_id, c.vence, c.origen from public.eu_sitios s join public.eu_cuentas c on c.sitio_id = s.id
     where s.principal is null and (v_sitio is not null or s.estado = 'activo') and eu_priv.novedad_toca(s.id, v_sitio, v_planes, v_plantillas)
     order by c.sitio_id for update of c
  loop
    v_dado := '{}'::jsonb;
    if v_dias > 0 and r.vence is not null and r.origen <> 'sonrisas' then
      v_vence := greatest(r.vence, v_hoy) + v_dias;
      update public.eu_cuentas c set vence = v_vence where c.sitio_id = r.sitio_id;
      v_dado := v_dado || jsonb_build_object('dias', v_dias, 'antes', r.vence, 'vence', v_vence);
    end if;
    if v_ia then
      insert into public.eu_ia_regalos (sitio_id, texto, menu, colores, foto, hasta) values (r.sitio_id, v_txt, v_menu, v_col, v_foto, now() + make_interval(days => v_vale));
      v_dado := v_dado || jsonb_build_object('ia', (v_premio->'ia') || jsonb_build_object('hasta', v_hoy + v_vale));
    end if;
    if v_dado <> '{}'::jsonb then
      insert into public.eu_novedades_cuentas (novedad_id, sitio_id, premio) values (p_id, r.sitio_id, v_dado);
      v_n := v_n + 1;
    end if;
  end loop;
  if v_n = 0 then
    raise exception '%', case when v_sitio is not null then 'A ese cliente no se le pueden sumar días: no tiene fecha de corte o paga por Sonrisas.'
      else 'Ninguna cuenta activa entra en ese grupo: no se regaló nada.' end using errcode = '22023';
  end if;
  return jsonb_build_object('nuevo', true, 'dados', v_n);
end $$;

/* ---------- Permisos ---------- */
revoke all on function public.eu_encuesta_responder(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.eu_encuesta_responder(uuid, uuid, text, text) to authenticated;
