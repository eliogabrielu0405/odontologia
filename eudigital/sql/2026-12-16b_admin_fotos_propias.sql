-- Administrador: cuántas fotos propias subió cada página (para el filtro «Sin editar» de Clientes).
-- Cuenta los archivos distintos de la carpeta del sitio en eu-media que aparecen en su contenido,
-- sin la imagen para compartir que se genera sola (compartir-…) ni las miniaturas (-p.webp).
-- Es un campo calculado de PostgREST: select=…,fotos:eu_fotos_propias
create or replace function public.eu_fotos_propias(s public.eu_sitios)
returns integer language sql stable set search_path = '' as $$
  select count(distinct m[1])::integer
  from regexp_matches(s.contenido::text, 'eu-media/' || s.id::text || '/([^"\\]+)', 'g') as m
  where m[1] not like 'compartir-%' and m[1] not like '%-p.webp'
$$;
revoke all on function public.eu_fotos_propias(public.eu_sitios) from public, anon;
grant execute on function public.eu_fotos_propias(public.eu_sitios) to authenticated;
