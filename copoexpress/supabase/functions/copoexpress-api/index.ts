// CopoExpress · función del servidor (Supabase Edge Function).
// Crea la cuenta ya confirmada (sin depender del correo) solo si la persona trae un código válido:
// el código de un solo uso del dueño o una invitación que el dueño generó en el panel.
// Después la página inicia sesión y llama a cx_unirse para entrar al equipo.
// Se despliega con verify_jwt = false porque se usa antes de tener cuenta.
import { createClient } from 'npm:@supabase/supabase-js@2';

const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
  auth: { persistSession: false, autoRefreshToken: false },
});

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { error: 'Método no permitido' });
  try {
    const body = await req.json().catch(() => ({}));
    if (body.accion !== 'registrar') return reply(400, { error: 'Acción no válida' });

    const email = String(body.email ?? '').trim().toLowerCase().slice(0, 160);
    const password = String(body.password ?? '');
    const nombre = String(body.nombre ?? '').trim().slice(0, 80);
    const codigo = String(body.codigo ?? '').trim().slice(0, 80);
    if (!EMAIL.test(email)) return reply(400, { error: 'Escribe un correo válido.' });
    if (password.length < 8 || password.length > 72) return reply(400, { error: 'La contraseña debe tener entre 8 y 72 caracteres.' });
    if (nombre.length < 2) return reply(400, { error: 'Escribe tu nombre.' });

    const { data: rol, error: e1 } = await db.rpc('cx_codigo_valido', { p_codigo: codigo });
    if (e1) throw e1;
    if (!rol) return reply(400, { error: 'El código no es válido o ya se usó.' });

    const { error: e2 } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { nombre } });
    if (e2) {
      if (/already|registered|exists/i.test(e2.message)) {
        return reply(409, { error: 'Ese correo ya tiene cuenta. Entra con tu contraseña y escribe el código.', codigo: 'existe' });
      }
      throw e2;
    }
    return reply(200, { ok: true });
  } catch (e) {
    console.error(e);
    return reply(500, { error: 'No se pudo crear la cuenta. Intenta de nuevo.' });
  }
});
