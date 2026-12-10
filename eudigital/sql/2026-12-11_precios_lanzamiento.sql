-- Precios de lanzamiento hasta marzo de 2027: Básico $12 y Premium $20 al mes (solo esos dos planes por ahora).
update public.eu_ajustes
   set datos = jsonb_set(jsonb_set(datos, '{precios,basico,mensual}', '12'), '{precios,premium,mensual}', '20'),
       actualizado = now()
 where id = 'eu';


-- El año se paga como 11 meses (un mes de regalo): Básico $132, Premium $220 y la página extra $165.
update public.eu_ajustes
   set datos = jsonb_set(jsonb_set(jsonb_set(datos,
         '{precios,basico,anual}', '132'), '{precios,premium,anual}', '220'), '{precios,extra,anual}', '165'),
       actualizado = now()
 where id = 'eu';

-- La página extra: $10 al mes y $110 el año.
update public.eu_ajustes
   set datos = jsonb_set(jsonb_set(datos, '{precios,extra,mensual}', '10'), '{precios,extra,anual}', '110'),
       actualizado = now()
 where id = 'eu';
