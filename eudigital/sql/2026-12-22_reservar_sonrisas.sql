-- sonrisas.tiendo.store es la app Sonrisas (proyecto «sonrisas» en Vercel): ningún negocio puede tomar ese nombre.
-- Es la misma función de siempre con 'sonrisas' en la lista.
create or replace function eu_priv.usuario_valido(p text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$', false)
     and p <> all (array['admin', 'panel', 'registro', 'planes', 'www', 'app', 'api', 'core', 'img', 'sql', 'tools', 'eudigital',
                         'eu-digital', 'soporte', 'ayuda', 'demo', 'prueba', 'test', 'login', 'entrar', 'pizzeria', 'arepera',
                         'burgers', 'delicias', 'sushi', 'boutique', 'licoreria', 'consultorio', 'barberia', 'lavadoras', 'bodegon',
                         'farmacia', 'panaderia', 'maquillaje', 'unas', 'salon', 'restaurante', 'repuestos', 'tecnologia', 'detodito', 'motos', 'agropecuaria', 'helados', 'producto', 'neon', 'viajes', 'lavanderia', 'personalizados', 'tiendo',
                         'sonrisas'])
$$;
