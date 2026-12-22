-- Plantilla Personalizados («El drop del taller»): talleres de sublimación y estampado, y tiendas de medallas,
-- trofeos y placas, con diseños listos y el estudio «Crea el tuyo». Guarda los pedidos igual que las demás tiendas
-- (eu_pedidos). Plantillas válidas, usuarios reservados y restricción de la tabla (agrega 'personalizados').
create or replace function eu_priv.plantilla_valida(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p = any (array['pizzeria', 'arepera', 'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia',
                                 'lavadoras', 'bodegon', 'farmacia', 'panaderia', 'maquillaje', 'unas', 'salon', 'restaurante', 'repuestos',
                                 'tecnologia', 'detodito', 'motos', 'agropecuaria', 'helados', 'producto', 'neon', 'viajes', 'lavanderia', 'personalizados']), false)
$$;
create or replace function eu_priv.usuario_valido(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$', false)
     and p <> all (array['admin', 'panel', 'registro', 'planes', 'www', 'app', 'api', 'core', 'img', 'sql', 'tools', 'eudigital',
                         'eu-digital', 'soporte', 'ayuda', 'demo', 'prueba', 'test', 'login', 'entrar', 'pizzeria', 'arepera',
                         'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia', 'lavadoras', 'bodegon',
                         'farmacia', 'panaderia', 'maquillaje', 'unas', 'salon', 'restaurante', 'repuestos', 'tecnologia', 'detodito', 'motos', 'agropecuaria', 'helados', 'producto', 'neon', 'viajes', 'lavanderia', 'personalizados', 'tiendo'])
$$;
revoke all on function eu_priv.plantilla_valida(text), eu_priv.usuario_valido(text) from public, anon, authenticated;
alter table public.eu_sitios drop constraint if exists eu_sitios_plantilla_check;
alter table public.eu_sitios add constraint eu_sitios_plantilla_check
  check (plantilla = any (array['pizzeria', 'arepera', 'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia',
                                'lavadoras', 'bodegon', 'farmacia', 'panaderia', 'maquillaje', 'unas', 'salon', 'restaurante', 'repuestos',
                                'tecnologia', 'detodito', 'motos', 'agropecuaria', 'helados', 'producto', 'neon', 'viajes', 'lavanderia', 'personalizados']));
