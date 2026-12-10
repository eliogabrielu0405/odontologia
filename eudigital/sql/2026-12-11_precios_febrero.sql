-- Precios hasta febrero: Básico $12 y Premium $20 al mes (solo esos dos planes por ahora).
update public.eu_ajustes
   set datos = jsonb_set(jsonb_set(datos, '{precios,basico,mensual}', '12'), '{precios,premium,mensual}', '20'),
       actualizado = now()
 where id = 'eu';

