/* Conexión con Supabase. La URL y la clave pública (publishable) se pueden publicar:
   la seguridad la ponen las reglas por filas de la base de datos. Nunca pongas aquí la service_role key.
   Si se dejan vacías, la página pública funciona con los datos de abajo y sin guardar solicitudes. */
window.CX_CONFIG = {
  supabaseUrl: 'https://rsgdnxlthplpefycgrue.supabase.co',
  supabaseKey: 'sb_publishable_MlsEq-eS8EjzDqiiq9exRA_wuxEIHVn',
  // Mientras no haya base de datos: WhatsApp del dueño (a donde llegan los pedidos) y marcas que se ofrecen.
  // Con base de datos, el WhatsApp sale de Más → Página web y las marcas de las lavadoras registradas.
  whatsapp: '',
  marcas: [],
};
