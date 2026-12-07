-- Plantillas Farmacia y Panadería: se suman a las plantillas válidas, a la restricción de la tabla y a los
-- usuarios reservados. Son del plan Básico (no entran en las plantillas Premium).
-- Lo propio de cada una (récipe y farmacia de turno; tortas por encargo, abono y fiestas) vive en el
-- contenido de la página: no pide columnas nuevas. El inventario usa eu_stock (diario/dia y vence, ver
-- sql/2026-12-06_inventario.sql).
create or replace function eu_priv.plantilla_valida(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p = any (array['pizzeria', 'arepera', 'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia',
                                 'lavadoras', 'bodegon', 'farmacia', 'panaderia']), false)
$$;
create or replace function eu_priv.usuario_valido(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$', false)
     and p <> all (array['admin', 'panel', 'registro', 'planes', 'www', 'app', 'api', 'core', 'img', 'sql', 'tools', 'eudigital',
                         'eu-digital', 'soporte', 'ayuda', 'demo', 'prueba', 'test', 'login', 'entrar', 'pizzeria', 'arepera',
                         'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia', 'lavadoras', 'bodegon',
                         'farmacia', 'panaderia', 'tiendo'])
$$;
revoke all on function eu_priv.plantilla_valida(text), eu_priv.usuario_valido(text) from public, anon, authenticated;
alter table public.eu_sitios drop constraint if exists eu_sitios_plantilla_check;
alter table public.eu_sitios add constraint eu_sitios_plantilla_check
  check (plantilla = any (array['pizzeria', 'arepera', 'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia',
                                'lavadoras', 'bodegon', 'farmacia', 'panaderia']));
