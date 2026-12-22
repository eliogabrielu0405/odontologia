// Sonrisas · función del servidor (Supabase Edge Function).
// Hace lo que requiere permisos de servidor: crear cuentas ya confirmadas (sin depender del correo),
// unir personal con un código de invitación, crear la cuenta de administrador, mandar el correo para recuperar
// la contraseña (Brevo) y las acciones del panel de administración (eliminar clínicas, restablecer contraseñas).
// Se despliega con verify_jwt = false porque el registro es público; las acciones protegidas validan el token.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

class Fail extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type Body = Record<string, unknown>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COLORS = ['#0284c7', '#7c3aed', '#d97706', '#db2777', '#16a34a', '#475569'];
const clean = (v: unknown, max = 120) => String(v ?? '').trim().slice(0, max);

/** Fecha de hoy en Venezuela (UTC-4, sin horario de verano). */
const todayVE = () => new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10);
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const sha256Hex = async (text: string) => {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
};
const tempPassword = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return `Sonrisa-${[...bytes].map((b) => chars[b % chars.length]).join('')}`;
};

const credentials = (body: Body) => {
  const email = clean(body.email, 160).toLowerCase();
  const password = String(body.password ?? '');
  if (!EMAIL.test(email)) throw new Fail(400, 'Escribe un correo válido.');
  if (password.length < 8) throw new Fail(400, 'La contraseña debe tener al menos 8 caracteres.');
  if (password.length > 72) throw new Fail(400, 'La contraseña es demasiado larga (máximo 72 caracteres).');
  return { email, password };
};
const person = (body: Body) => {
  const firstName = clean(body.firstName, 60);
  const lastName = clean(body.lastName, 60);
  const phone = clean(body.phone, 30);
  if (!firstName || !lastName) throw new Fail(400, 'Escribe tu nombre y apellido.');
  return { firstName, lastName, phone };
};

const createUser = async (email: string, password: string, meta: Record<string, string>) => {
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: meta });
  if (error || !data.user) {
    const message = error?.message ?? '';
    if (/already|registered|exists/i.test(message)) throw new Fail(409, 'Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.');
    throw new Fail(400, `No se pudo crear la cuenta. ${message}`.trim());
  }
  return data.user;
};

const caller = async (req: Request) => {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) throw new Fail(401, 'Inicia sesión para continuar.');
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new Fail(401, 'Tu sesión venció. Vuelve a iniciar sesión.');
  return data.user;
};
const requirePlatformAdmin = async (userId: string) => {
  const { data } = await db.from('platform_admins').select('user_id').eq('user_id', userId).maybeSingle();
  if (!data) throw new Fail(403, 'Solo el administrador de Sonrisas puede hacer esto.');
};
const requireTitular = async (userId: string) => {
  const { data } = await db.from('profiles').select('clinic_id, role, active').eq('id', userId).maybeSingle();
  if (!data || data.role !== 'titular' || !data.active) throw new Fail(403, 'Solo el titular de la clínica puede hacer esto.');
  return data as { clinic_id: string };
};

const findInvite = async (raw: unknown) => {
  const code = clean(raw, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 6) throw new Fail(400, 'Escribe el código de invitación completo.');
  const { data } = await db.from('clinic_invites').select('code, clinic_id, role, expires_at, used_by').eq('code', code).maybeSingle();
  if (!data || data.used_by) throw new Fail(404, 'Ese código no existe o ya se usó.');
  if (new Date(data.expires_at) < new Date()) throw new Fail(410, 'Ese código venció. Pide uno nuevo al titular de la clínica.');
  const { data: clinic } = await db.from('clinics').select('name, status').eq('id', data.clinic_id).single();
  if (!clinic || clinic.status === 'bloqueada') throw new Fail(403, 'Esa clínica no está disponible.');
  return { ...data, clinicName: clinic.name as string };
};

// ---------- Protección del registro ----------
// Límite de registros por dirección de internet (guardada como hash) y por correo, contando los alias:
// en Gmail, "ana.perez+1@gmail.com" es la misma persona que "anaperez@gmail.com". Bloquea correos desechables.
const DISPOSABLE = new Set(['mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'sharklasers.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org',
  'yopmail.com', 'trashmail.com', 'getnada.com', 'maildrop.cc', 'dispostable.com', 'fakeinbox.com', 'throwawaymail.com', 'mohmal.com', 'emailondeck.com',
  'mintemail.com', 'tempmailo.com', 'tempail.com', 'mail.tm', 'moakt.com', 'burnermail.io', 'spamgourmet.com', 'mailnesia.com', 'mytemp.email']);
const emailKey = (email: string) => {
  const [local, domain = ''] = email.toLowerCase().split('@');
  const base = local.split('+')[0];
  const d = domain === 'googlemail.com' ? 'gmail.com' : domain;
  return `${d === 'gmail.com' ? base.replace(/\./g, '') : base}@${d}`;
};
const clientIpHash = async (req: Request) => {
  const ip = (req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0] || 'desconocida').trim();
  return sha256Hex(`${SERVICE_KEY.slice(-16)}|${ip}`);
};
const LIMITS = { attemptsPerHour: 12, signupsPerDay: 3 };
/** Revisa los límites antes de crear una cuenta. Devuelve lo necesario para anotar el intento después. */
const guardSignup = async (req: Request, email: string, creatingClinic: boolean) => {
  const domain = email.split('@')[1] || '';
  if (DISPOSABLE.has(domain)) throw new Fail(400, 'Usa un correo personal o del consultorio (no se aceptan correos temporales).');
  const ipHash = await clientIpHash(req);
  const key = emailKey(email);
  const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [{ count: attempts }, { count: signups }, { count: sameEmail }] = await Promise.all([
    db.from('signup_attempts').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', hourAgo),
    db.from('signup_attempts').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).eq('ok', true).gte('created_at', dayAgo),
    db.from('signup_attempts').select('id', { count: 'exact', head: true }).eq('email_key', key).eq('ok', true),
  ]);
  if ((attempts ?? 0) >= LIMITS.attemptsPerHour) throw new Fail(429, 'Demasiados intentos desde esta conexión. Espera una hora y vuelve a intentar.');
  if (creatingClinic && (signups ?? 0) >= LIMITS.signupsPerDay) throw new Fail(429, 'Ya se crearon varias cuentas desde esta conexión hoy. Intenta mañana o escríbenos por WhatsApp.');
  if ((sameEmail ?? 0) > 0) throw new Fail(409, 'Ya existe una cuenta con ese correo. Inicia sesión o usa otro correo.');
  return { ipHash, key };
};
/** Para acciones que se podrían probar a ciegas (códigos): 12 intentos por hora por conexión. */
const throttle = async (req: Request) => {
  const ipHash = await clientIpHash(req);
  const { count } = await db.from('signup_attempts').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', new Date(Date.now() - 3600 * 1000).toISOString());
  if ((count ?? 0) >= LIMITS.attemptsPerHour) throw new Fail(429, 'Demasiados intentos desde esta conexión. Espera una hora y vuelve a intentar.');
  await db.from('signup_attempts').insert({ ip_hash: ipHash, email_key: 'codigo', ok: false });
};
const noteSignup = async (guard: { ipHash: string; key: string }, ok: boolean) => {
  await db.from('signup_attempts').insert({ ip_hash: guard.ipHash, email_key: guard.key, ok });
  // Limpieza: los intentos de hace más de 30 días ya no sirven.
  if (Math.random() < 0.05) await db.from('signup_attempts').delete().lt('created_at', new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString());
};

// ---------- Recuperar la contraseña por correo (Brevo) ----------
// Secretos de la función: BREVO_API_KEY (clave de API de Brevo) y BREVO_SENDER (el correo remitente verificado en Brevo).
// Opcionales: BREVO_SENDER_NAME (por omisión "Sonrisas") y APP_URL (dirección de la app para el enlace).
// El enlace lleva el token de un solo uso de Supabase (vence en 1 hora); la app lo canjea con verifyOtp.
const BREVO_KEY = (Deno.env.get('BREVO_API_KEY') ?? '').trim();
const BREVO_SENDER = (Deno.env.get('BREVO_SENDER') ?? '').trim();
const BREVO_NAME = (Deno.env.get('BREVO_SENDER_NAME') ?? '').trim() || 'Sonrisas';
const APP_URL = (Deno.env.get('APP_URL') ?? 'https://sonrisas.eliogabrielu04.workers.dev').trim().replace(/\/+$/, '');
const RECOVERY_LIMITS = { perHour: 3, perDay: 6 };
const escHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

/** Límites del correo de recuperación: los 12 intentos por hora de cada conexión y 3 por hora / 6 al día por correo
    (contando los alias de Gmail). El correo se anota como hash: no hace falta saber a quién se le escribió. */
const guardRecovery = async (req: Request, email: string) => {
  const ipHash = await clientIpHash(req);
  const tag = `recuperar:${(await sha256Hex(`${SERVICE_KEY.slice(-16)}|${emailKey(email)}`)).slice(0, 40)}`;
  const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const [{ count: fromIp }, { count: lastHour }, { count: lastDay }] = await Promise.all([
    db.from('signup_attempts').select('id', { count: 'exact', head: true }).eq('ip_hash', ipHash).gte('created_at', hourAgo),
    db.from('signup_attempts').select('id', { count: 'exact', head: true }).eq('email_key', tag).gte('created_at', hourAgo),
    db.from('signup_attempts').select('id', { count: 'exact', head: true }).eq('email_key', tag).gte('created_at', dayAgo),
  ]);
  if ((fromIp ?? 0) >= LIMITS.attemptsPerHour) throw new Fail(429, 'Demasiados intentos desde esta conexión. Espera una hora y vuelve a intentar.');
  if ((lastHour ?? 0) >= RECOVERY_LIMITS.perHour || (lastDay ?? 0) >= RECOVERY_LIMITS.perDay) {
    throw new Fail(429, 'Ya enviamos varios correos a esa dirección. Revisa la bandeja de entrada y la carpeta de spam, o intenta más tarde.');
  }
  // ok = false: estas filas no cuentan como cuentas creadas.
  await db.from('signup_attempts').insert({ ip_hash: ipHash, email_key: tag, ok: false });
};

const sendRecoveryMail = async (to: string, name: string, link: string) => {
  const hello = name ? `Hola, ${name}:` : 'Hola:';
  const url = escHtml(link);
  const html = `<!doctype html><html lang="es"><body style="margin:0;padding:0;background:#eef3f2">
<div style="max-width:480px;margin:0 auto;padding:28px 16px;font-family:Arial,Helvetica,sans-serif;color:#10201e;line-height:1.5">
  <div style="background:#ffffff;border:1px solid #dce6e4;border-radius:16px;padding:28px 24px">
    <p style="margin:0 0 18px;font-size:22px;font-weight:bold;color:#0f766e">Sonrisas</p>
    <p style="margin:0 0 12px;font-size:16px">${escHtml(hello)}</p>
    <p style="margin:0 0 24px;font-size:16px">Recibimos una solicitud para crear una contraseña nueva para tu cuenta de Sonrisas.</p>
    <p style="margin:0 0 24px;text-align:center"><a href="${url}" style="display:inline-block;background:#0d9488;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 26px;border-radius:12px">Crear mi contraseña nueva</a></p>
    <p style="margin:0 0 14px;font-size:14px;color:#2e4542">El enlace vence en 1 hora y sirve una sola vez. Si no pediste el cambio, ignora este correo: tu contraseña sigue igual.</p>
    <p style="margin:0;font-size:12px;color:#5d7370;word-break:break-all">Si el botón no abre, copia este enlace en tu navegador:<br><a href="${url}" style="color:#0f766e">${url}</a></p>
  </div>
  <p style="margin:16px 0 0;text-align:center;font-size:12px;color:#5d7370">Sonrisas es un producto de EU Digital Solutions</p>
</div></body></html>`;
  const text = `${hello}\n\nRecibimos una solicitud para crear una contraseña nueva para tu cuenta de Sonrisas.\n\n`
    + `Créala aquí (el enlace vence en 1 hora y sirve una sola vez):\n${link}\n\n`
    + 'Si no pediste el cambio, ignora este correo: tu contraseña sigue igual.\n\nSonrisas · EU Digital Solutions';
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': BREVO_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { name: BREVO_NAME, email: BREVO_SENDER },
      to: [name ? { email: to, name } : { email: to }],
      subject: 'Crea tu nueva contraseña de Sonrisas',
      htmlContent: html,
      textContent: text,
      tags: ['recuperar-clave'],
    }),
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw new Error(`Brevo respondió ${res.status}: ${(await res.text()).slice(0, 300)}`);
};

// ---------- Google Play (app de Play Store) ----------
// Secretos de la función: PLAY_PACKAGE_NAME (ej. app.sonrisas.twa) y PLAY_SERVICE_ACCOUNT (el JSON completo de una
// cuenta de servicio de Google Cloud con acceso a la app en Play Console: "Ver datos financieros" y "Administrar pedidos").
const PLAY_PACKAGE = Deno.env.get('PLAY_PACKAGE_NAME') ?? '';
const PLAY_ACCOUNT = Deno.env.get('PLAY_SERVICE_ACCOUNT') ?? '';
const PLAY_NOT_READY = 'Los pagos con Google Play todavía no están configurados. Intenta más tarde.';
let googleToken: { value: string; expires: number } | null = null;

const b64url = (data: ArrayBuffer | string) => {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** Token de acceso a la API de Google Play con la cuenta de servicio (JWT firmado con RS256). */
const googleAccessToken = async () => {
  if (googleToken && googleToken.expires > Date.now() + 60_000) return googleToken.value;
  let account: { client_email?: string; private_key?: string } = {};
  try { account = JSON.parse(PLAY_ACCOUNT); } catch { throw new Fail(503, PLAY_NOT_READY); }
  if (!PLAY_PACKAGE || !account.client_email || !account.private_key) throw new Fail(503, PLAY_NOT_READY);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(JSON.stringify({
    iss: account.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }));
  const pem = account.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(`${head}.${claims}`));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${claims}.${b64url(signature)}` }),
  });
  if (!res.ok) {
    console.error('google token', res.status, await res.text());
    throw new Fail(502, 'No se pudo conectar con Google Play. Intenta de nuevo.');
  }
  const json = await res.json();
  googleToken = { value: json.access_token, expires: Date.now() + Number(json.expires_in ?? 3600) * 1000 };
  return googleToken.value;
};
const playApi = async (path: string, init: RequestInit = {}) => {
  const token = await googleAccessToken();
  return fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(PLAY_PACKAGE)}/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  });
};
// Cancelada = no se va a renovar, pero vale hasta su vencimiento.
const PLAY_VALID = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED'];
/** Fecha en Venezuela (UTC-4) de un instante. */
const dateVE = (iso: string) => new Date(new Date(iso).getTime() - 4 * 3600 * 1000).toISOString().slice(0, 10);

// ---------- Página web del plan Pro (editor de Tiendo) ----------
// El titular entra al editor con un pase de un solo uso: la app lo pide aquí (pagina_abrir), el navegador lo lleva al
// panel de Tiendo y la función eu-sonrisas de Tiendo lo canjea de servidor a servidor (pagina_canje). Con los datos de la
// clínica recibe una clave propia de esa clínica, que después usa para preguntar si el plan sigue activo (pagina_estado).
// No hay que configurar secretos: esa clave sale de la SERVICE_KEY y nunca pasa por el navegador.
const TIENDO_PANEL = (Deno.env.get('TIENDO_PANEL') ?? 'https://www.tiendo.store/panel/').trim();
const TIENDO_API = 'https://rbssbogagijomskbzezv.supabase.co';
// Clave pública (anon) de Tiendo: es la misma que baja cualquiera que abra una de sus páginas.
const TIENDO_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJic3Nib2dhZ2lqb21za2J6ZXp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQzNzEwMDQsImV4cCI6MjEwOTk0NzAwNH0.RXKETjReiRIfCdTiwPDEBgWCfXW-X7S8vXIA4Thq6w4';
const SLUG = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const tiendo = (path: string, body: unknown) => fetch(`${TIENDO_API}/${path}`, {
  method: 'POST',
  headers: { apikey: TIENDO_ANON, Authorization: `Bearer ${TIENDO_ANON}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(10000),
});
/** Clave con la que Tiendo pregunta por una clínica (HMAC de su id). */
const pageKey = async (clinicId: string) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(SERVICE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`pagina|${clinicId.toLowerCase()}`)));
};
const requirePageKey = async (body: Body) => {
  const clinicId = clean(body.clinica, 60).toLowerCase();
  if (!UUID.test(clinicId)) throw new Fail(400, 'Clínica no válida.');
  // Se comparan las huellas para no dar pistas con el tiempo de respuesta.
  if ((await sha256Hex(String(body.clave ?? ''))) !== (await sha256Hex(await pageKey(clinicId)))) throw new Fail(403, 'Clave no válida.');
  return clinicId;
};
/** Si la clínica tiene derecho a su página hoy, y hasta cuándo (con los días de gracia). */
const proStatus = async (clinicId: string) => {
  const [{ data: clinic, error }, { data: settings }] = await Promise.all([
    db.from('clinics').select('id, name, phone, address, status, plan, paid_until').eq('id', clinicId).maybeSingle(),
    db.from('platform_settings').select('grace_days').eq('id', 1).single(),
  ]);
  if (error || !settings) throw new Fail(503, 'No se pudo revisar el plan. Intenta de nuevo.');
  if (!clinic) return { clinic: null, active: false, until: null }; // se eliminó la clínica
  const until = addDays(clinic.paid_until as string, Number(settings.grace_days ?? 0));
  return { clinic, active: clinic.plan === 'pro' && clinic.status === 'activa' && todayVE() <= until, until };
};
/** Le avisa a Tiendo que vuelva a preguntar por esta clínica (plan nuevo, vencido, suspendido o eliminado). */
const nudgePage = async (clinicId: string) => {
  try {
    const res = await tiendo('functions/v1/eu-sonrisas', { accion: 'estado', clinica: clinicId });
    if (!res.ok) console.error('nudgePage', res.status, (await res.text()).slice(0, 200));
  } catch (err) { console.error('nudgePage', err instanceof Error ? err.message : err); }
};
/** Lo que se copia de la clínica a su página cuando se crea (nada de pacientes). */
const pageSeed = async (clinicId: string) => {
  const [treatments, config, team] = await Promise.all([
    db.from('records').select('id, data').eq('clinic_id', clinicId).eq('collection', 'treatments').limit(300),
    db.from('records').select('data').eq('clinic_id', clinicId).eq('collection', 'config').eq('id', 'clinic').maybeSingle(),
    db.from('profiles').select('first_name, last_name, specialty, role, created_at').eq('clinic_id', clinicId).eq('active', true).in('role', ['titular', 'odontologo']).order('created_at').limit(12),
  ]);
  if (treatments.error || config.error || team.error) throw new Fail(503, 'No se pudieron leer los datos de la clínica. Intenta de nuevo.');
  const c = (config.data?.data ?? {}) as Record<string, unknown>;
  let rate = 1;
  if (c.currency === 'VES') { // las páginas de Tiendo van en dólares
    const { data } = await db.rpc('bcv_rate');
    rate = Number(c.bcvAuto === false ? c.bcvManualRate : data?.rate) || 0;
  }
  return {
    tratamientos: (treatments.data ?? []).map(({ id, data: t }) => ({
      id, nombre: clean(t?.name, 60), categoria: clean(t?.category, 30), duracion: Number(t?.duration) || 30, descripcion: clean(t?.description, 240),
      precio: rate > 0 ? Math.round((Number(t?.price) || 0) / rate * 100) / 100 : 0,
    })).filter((t) => t.nombre),
    doctores: (team.data ?? []).map((p) => ({ nombre: clean(`${p.first_name} ${p.last_name}`, 50), especialidad: clean(p.specialty, 50) })).filter((p) => p.nombre),
    horario: { abre: clean(c.openTime, 5), cierra: clean(c.closeTime, 5), dias: clean(c.workDays, 80), cita: Number(c.slotMinutes) || 30 },
  };
};

const actions: Record<string, (body: Body, req: Request) => Promise<unknown>> = {
  /** Un odontólogo crea su cuenta y su clínica (con días de prueba). */
  async registrar(body, req) {
    const { email, password } = credentials(body);
    const who = person(body);
    const clinicName = clean(body.clinicName, 120);
    if (clinicName.length < 2) throw new Fail(400, 'Escribe el nombre de tu consultorio o clínica.');
    const guard = await guardSignup(req, email, true);
    const { data: settings } = await db.from('platform_settings').select('trial_days').eq('id', 1).single();
    // Programa de referidos: código de quien lo recomendó (influencer o consultorio). Uno inválido se ignora.
    const refCode = clean(body.ref, 20).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const { data: referrer } = refCode.length >= 4
      ? await db.from('referrers').select('id').eq('code', refCode).eq('active', true).maybeSingle()
      : { data: null };
    let user;
    try {
      user = await createUser(email, password, { first_name: who.firstName, last_name: who.lastName });
    } catch (err) {
      await noteSignup(guard, false);
      throw err;
    }
    try {
      const { data: clinic, error: clinicError } = await db.from('clinics').insert({
        name: clinicName, phone: who.phone, owner_id: user.id, status: 'activa', trial: true,
        paid_until: addDays(todayVE(), Number(settings?.trial_days ?? 7)),
        ...(referrer ? { referred_by: referrer.id, referred_at: new Date().toISOString() } : {}),
      }).select('id').single();
      if (clinicError || !clinic) throw clinicError;
      const { error: profileError } = await db.from('profiles').insert({
        id: user.id, clinic_id: clinic.id, role: 'titular', first_name: who.firstName, last_name: who.lastName,
        email, phone: who.phone, specialty: 'Odontología general', color: '#0d9488',
      });
      if (profileError) throw profileError;
    } catch (err) {
      console.error('registrar', err);
      await db.auth.admin.deleteUser(user.id);
      await noteSignup(guard, false);
      throw new Fail(500, 'No se pudo crear la clínica. Intenta de nuevo.');
    }
    await noteSignup(guard, true);
    return { ok: true };
  },

  /** "¿Olvidaste tu contraseña?": manda por correo un enlace para crear una nueva. Responde igual exista o no la cuenta. */
  async recuperar(body, req) {
    const email = clean(body.email, 160).toLowerCase();
    if (!EMAIL.test(email)) throw new Fail(400, 'Escribe un correo válido.');
    if (!BREVO_KEY || !BREVO_SENDER) throw new Fail(503, 'La recuperación por correo todavía no está activa. Escríbenos por WhatsApp y te ayudamos.');
    await guardRecovery(req, email);
    const { data, error } = await db.auth.admin.generateLink({ type: 'recovery', email });
    const token = data?.properties?.hashed_token;
    if (error || !token) {
      // Correo sin cuenta: se responde igual, para no revelar quién usa Sonrisas.
      if (error && !/not.?found|no user|does not exist/i.test(error.message)) console.error('recuperar: generateLink', error.message);
      return { ok: true };
    }
    const name = clean(data.user?.user_metadata?.first_name, 60);
    try {
      await sendRecoveryMail(email, name, `${APP_URL}/#recuperar=${token}`);
    } catch (err) {
      console.error('recuperar: Brevo', err instanceof Error ? err.message : err);
      throw new Fail(502, 'No pudimos enviar el correo en este momento. Intenta en unos minutos o escríbenos por WhatsApp.');
    }
    return { ok: true };
  },

  /** Muestra a qué clínica y con qué rol lleva un código de invitación. */
  async verificar_codigo(body, req) {
    await throttle(req);
    const invite = await findInvite(body.code);
    return { clinicName: invite.clinicName, role: invite.role };
  },

  /** Recepción u odontólogos se unen a una clínica con el código que les dio el titular. */
  async unirse(body, req) {
    const { email, password } = credentials(body);
    const who = person(body);
    const invite = await findInvite(body.code);
    const guard = await guardSignup(req, email, false);
    let user;
    try {
      user = await createUser(email, password, { first_name: who.firstName, last_name: who.lastName });
    } catch (err) {
      await noteSignup(guard, false);
      throw err;
    }
    try {
      const { data: claimed } = await db.from('clinic_invites')
        .update({ used_by: user.id, used_at: new Date().toISOString() })
        .eq('code', invite.code).is('used_by', null).select('code').maybeSingle();
      if (!claimed) throw new Fail(409, 'Ese código ya se usó.');
      const { count } = await db.from('profiles').select('id', { count: 'exact', head: true }).eq('clinic_id', invite.clinic_id);
      const { error } = await db.from('profiles').insert({
        id: user.id, clinic_id: invite.clinic_id, role: invite.role, first_name: who.firstName, last_name: who.lastName,
        email, phone: who.phone, specialty: invite.role === 'odontologo' ? 'Odontología general' : '',
        color: COLORS[(count ?? 0) % COLORS.length],
      });
      if (error) throw error;
    } catch (err) {
      console.error('unirse', err);
      await db.auth.admin.deleteUser(user.id);
      await noteSignup(guard, false);
      if (err instanceof Fail) throw err;
      throw new Fail(500, 'No se pudo completar el registro. Intenta de nuevo.');
    }
    await noteSignup(guard, true);
    return { ok: true, clinicName: invite.clinicName };
  },

  /** Crea la cuenta de administrador con el código de un solo uso. */
  async crear_admin(body, req) {
    await throttle(req);
    const { email, password } = credentials(body);
    const who = person(body);
    const code = clean(body.code, 100);
    const { data: secret } = await db.from('platform_secrets').select('admin_claim_hash').eq('id', 1).single();
    const hash = secret?.admin_claim_hash as string | null;
    if (!hash || !code || (await sha256Hex(code)) !== hash) throw new Fail(403, 'El código de administrador no es válido o ya se usó.');
    const { data: consumed } = await db.from('platform_secrets').update({ admin_claim_hash: null })
      .eq('id', 1).eq('admin_claim_hash', hash).select('id').maybeSingle();
    if (!consumed) throw new Fail(403, 'El código de administrador ya se usó.');
    const restore = () => db.from('platform_secrets').update({ admin_claim_hash: hash }).eq('id', 1);
    let user;
    try {
      user = await createUser(email, password, { first_name: who.firstName, last_name: who.lastName });
    } catch (err) {
      await restore();
      throw err;
    }
    const { error } = await db.from('platform_admins').insert({ user_id: user.id, email, full_name: `${who.firstName} ${who.lastName}` });
    if (error) {
      await db.auth.admin.deleteUser(user.id);
      await restore();
      throw new Fail(500, 'No se pudo crear el administrador. Intenta de nuevo.');
    }
    return { ok: true };
  },

  /** El titular quita a alguien de su equipo (borra su cuenta). */
  async quitar_miembro(body, req) {
    const me = await caller(req);
    const mine = await requireTitular(me.id);
    const memberId = clean(body.userId, 60);
    if (memberId === me.id) throw new Fail(400, 'No puedes quitarte a ti mismo.');
    const { data: member } = await db.from('profiles').select('clinic_id').eq('id', memberId).maybeSingle();
    if (!member || member.clinic_id !== mine.clinic_id) throw new Fail(404, 'Esa persona no pertenece a tu clínica.');
    const { error } = await db.auth.admin.deleteUser(memberId);
    if (error) throw new Fail(500, 'No se pudo quitar a esa persona.');
    return { ok: true };
  },

  /** El titular genera una contraseña temporal para alguien de su equipo. */
  async clave_miembro(body, req) {
    const me = await caller(req);
    const mine = await requireTitular(me.id);
    const memberId = clean(body.userId, 60);
    const { data: member } = await db.from('profiles').select('clinic_id').eq('id', memberId).maybeSingle();
    if (!member || member.clinic_id !== mine.clinic_id || memberId === me.id) throw new Fail(404, 'Esa persona no pertenece a tu equipo.');
    const password = tempPassword();
    const { error } = await db.auth.admin.updateUserById(memberId, { password });
    if (error) throw new Fail(500, 'No se pudo cambiar la contraseña.');
    return { ok: true, password };
  },

  /** El administrador genera una contraseña temporal para cualquier usuario de una clínica. */
  async admin_clave(body, req) {
    const me = await caller(req);
    await requirePlatformAdmin(me.id);
    const userId = clean(body.userId, 60);
    const { data: member } = await db.from('profiles').select('id').eq('id', userId).maybeSingle();
    if (!member) throw new Fail(404, 'No encontramos a ese usuario.');
    const password = tempPassword();
    const { error } = await db.auth.admin.updateUserById(userId, { password });
    if (error) throw new Fail(500, 'No se pudo cambiar la contraseña.');
    return { ok: true, password };
  },

  /** El administrador elimina una clínica completa: cuentas, datos, comprobantes y fotos de pacientes. */
  async admin_eliminar_clinica(body, req) {
    const me = await caller(req);
    await requirePlatformAdmin(me.id);
    const clinicId = clean(body.clinicId, 60);
    const { data: clinic } = await db.from('clinics').select('id').eq('id', clinicId).maybeSingle();
    if (!clinic) throw new Fail(404, 'No encontramos esa clínica.');
    const { data: files } = await db.storage.from('comprobantes').list(clinicId, { limit: 1000 });
    if (files && files.length) await db.storage.from('comprobantes').remove(files.map((f) => `${clinicId}/${f.name}`));
    // Fotos de pacientes: <clínica>/<paciente>/<archivo>.
    const { data: patientFolders } = await db.storage.from('pacientes').list(clinicId, { limit: 10000 });
    for (const folder of patientFolders ?? []) {
      const prefix = `${clinicId}/${folder.name}`;
      const { data: photos } = await db.storage.from('pacientes').list(prefix, { limit: 10000 });
      if (photos && photos.length) await db.storage.from('pacientes').remove(photos.map((f) => `${prefix}/${f.name}`));
    }
    const { data: page } = await db.from('web_pages').select('clinic_id').eq('clinic_id', clinicId).maybeSingle();
    const { data: members } = await db.from('profiles').select('id').eq('clinic_id', clinicId);
    const { error } = await db.from('clinics').delete().eq('id', clinicId);
    if (error) throw new Fail(500, 'No se pudo eliminar la clínica.');
    if (page) await nudgePage(clinicId); // ya no existe: Tiendo oculta su página
    for (const m of members ?? []) await db.auth.admin.deleteUser(m.id as string);
    return { ok: true, removedUsers: members?.length ?? 0 };
  },
  /** Verifica con Google una compra de la app de Play y, si está vigente, extiende la suscripción de la clínica. */
  async play_verify(body, req) {
    const me = await caller(req);
    const { data: profile } = await db.from('profiles').select('clinic_id, role, active').eq('id', me.id).maybeSingle();
    if (!profile || !profile.active || !['titular', 'recepcion'].includes(profile.role as string)) {
      throw new Fail(403, 'Solo el titular de la clínica o la recepción pueden pagar la suscripción.');
    }
    const clinicId = profile.clinic_id as string;
    const productId = clean(body.productId, 60);
    const token = String(body.purchaseToken ?? '').trim();
    if (!/^[a-z0-9._]{1,60}$/.test(productId) || token.length < 10 || token.length > 4096) throw new Fail(400, 'Los datos de la compra no son válidos.');

    const { data: settings } = await db.from('platform_settings')
      .select('play_monthly_sku, play_annual_sku, monthly_price, annual_price, currency').eq('id', 1).single();
    if (!settings) throw new Fail(500, 'No se pudieron leer los ajustes.');
    const months = productId && productId === settings.play_annual_sku ? 12 : productId && productId === settings.play_monthly_sku ? 1 : 0;
    if (!months) throw new Fail(400, 'Ese plan no está configurado en Sonrisas.');

    // Cada compra queda asociada a la primera clínica que la registra: no se puede reusar en otra.
    const { data: known } = await db.from('play_purchases').select('clinic_id').eq('purchase_token', token).maybeSingle();
    if (known && known.clinic_id !== clinicId) throw new Fail(409, 'Esta compra de Google Play ya está asociada a otra clínica.');
    const res = await playApi(`purchases/subscriptionsv2/tokens/${encodeURIComponent(token)}`);
    if ([400, 404, 410].includes(res.status)) throw new Fail(400, 'Google Play no reconoce esta compra.');
    if (!res.ok) {
      console.error('play subscriptionsv2', res.status, await res.text());
      throw new Fail(502, 'No se pudo verificar la compra con Google Play. Intenta de nuevo.');
    }
    const purchase = await res.json();
    const lines = (purchase.lineItems ?? []) as Array<Record<string, any>>;
    const line = lines.find((l) => l.productId === productId);
    if (!line) throw new Fail(400, 'La compra no corresponde a ese plan.');
    const state = String(purchase.subscriptionState ?? '');
    const expiresAt = String(line.expiryTime ?? '');
    const orderId = String(purchase.latestOrderId ?? '');
    const valid = PLAY_VALID.includes(state) && !!expiresAt && new Date(expiresAt) > new Date();

    // Recién con la compra confirmada por Google se asocia a la clínica.
    if (!known) {
      const { error } = await db.from('play_purchases').insert({ purchase_token: token, clinic_id: clinicId, user_id: me.id, product_id: productId });
      if (error && error.code === '23505') {
        const { data: owner } = await db.from('play_purchases').select('clinic_id').eq('purchase_token', token).maybeSingle();
        if (!owner || owner.clinic_id !== clinicId) throw new Fail(409, 'Esta compra de Google Play ya está asociada a otra clínica.');
      } else if (error) {
        throw new Fail(500, 'No se pudo registrar la compra. Intenta de nuevo.');
      }
    }

    // Confirmar la compra a Google: si no se confirma en 3 días, Google le devuelve el dinero al cliente.
    let acknowledged = purchase.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED';
    if (valid && !acknowledged) {
      const ack = await playApi(`purchases/subscriptions/${encodeURIComponent(productId)}/tokens/${encodeURIComponent(token)}:acknowledge`, { method: 'POST', body: '{}' });
      acknowledged = ack.ok;
      if (!ack.ok) console.error('play acknowledge', ack.status, await ack.text());
    }
    await db.from('play_purchases').update({
      product_id: productId, order_id: orderId, state, expires_at: expiresAt || null,
      auto_renewing: !!line.autoRenewingPlan?.autoRenewEnabled, acknowledged, updated_at: new Date().toISOString(),
    }).eq('purchase_token', token);
    if (!valid) return { ok: true, active: false, changed: false };

    const { data: clinic } = await db.from('clinics').select('paid_until, status, trial, plan').eq('id', clinicId).single();
    if (!clinic) throw new Fail(404, 'No encontramos tu clínica.');
    if (clinic.status === 'bloqueada') throw new Fail(403, 'Tu cuenta está bloqueada. Escríbenos por WhatsApp para resolverlo.');
    const until = dateVE(expiresAt);
    const paidUntil = until > clinic.paid_until ? until : (clinic.paid_until as string);
    const changed = paidUntil !== clinic.paid_until || clinic.trial || clinic.status === 'suspendida';
    if (changed) {
      const { error } = await db.from('clinics')
        // En Play solo se vende el plan Básico: los días que suma Google son de ese plan.
        .update({ paid_until: paidUntil, trial: false, ...(paidUntil !== clinic.paid_until ? { plan: 'basico' } : {}), status: clinic.status === 'suspendida' ? 'activa' : clinic.status })
        .eq('id', clinicId);
      if (error) throw new Fail(500, 'No se pudo activar tu plan. Intenta de nuevo.');
      if (clinic.plan === 'pro') await nudgePage(clinicId);
    }

    // Una fila en el historial de pagos por cada cobro de Google (compra o renovación), ya aprobada.
    if (orderId) {
      const price = months === 12 ? Number(settings.annual_price) || Number(settings.monthly_price) * 12 : Number(settings.monthly_price);
      if (price > 0) {
        const { error } = await db.from('payment_reports').insert({
          clinic_id: clinicId, user_id: me.id, method: 'Google Play', amount: price, currency: settings.currency, months,
          reference: orderId.slice(0, 60), paid_on: todayVE(), status: 'aprobado', reviewed_at: new Date().toISOString(),
          admin_note: 'Monto de referencia: lo cobrado está en Play Console.', external_id: orderId,
        });
        if (error && error.code !== '23505') console.error('play history', error.message);
      }
    }
    return { ok: true, active: true, changed, paid_until: paidUntil };
  },

  /** El titular abre el editor de su página web (y la crea la primera vez, con la dirección que eligió). */
  async pagina_abrir(body, req) {
    const me = await caller(req);
    const { clinic_id: clinicId } = await requireTitular(me.id);
    const { active } = await proStatus(clinicId);
    if (!active) throw new Fail(403, 'La página web es parte del plan Pro. Actívalo en Mi suscripción.');
    const hourAgo = new Date(Date.now() - 3600 * 1000).toISOString();
    const { count } = await db.from('web_tickets').select('token_hash', { count: 'exact', head: true }).eq('clinic_id', clinicId).gte('created_at', hourAgo);
    if ((count ?? 0) >= 30) throw new Fail(429, 'Abriste el editor muchas veces seguidas. Espera unos minutos.');

    const { data: page } = await db.from('web_pages').select('slug, ready').eq('clinic_id', clinicId).maybeSingle();
    if (!page?.ready) {
      const slug = clean(body.slug, 60).toLowerCase();
      if (!SLUG.test(slug)) throw new Fail(400, 'La dirección lleva de 3 a 40 letras minúsculas, números o guiones, sin espacios ni acentos.');
      let free: unknown;
      try {
        const res = await tiendo('rest/v1/rpc/eu_usuario_libre', { p_usuario: slug });
        if (!res.ok) throw new Error(`eu_usuario_libre ${res.status}`);
        free = await res.json();
      } catch (err) {
        console.error('pagina_abrir', err instanceof Error ? err.message : err);
        throw new Fail(502, 'No pudimos revisar si esa dirección está libre. Intenta de nuevo.');
      }
      // Si es la misma que ya había elegido, pudo quedar creada en un intento anterior: Tiendo lo decide al canjear el pase.
      if (free !== true && page?.slug !== slug) throw new Fail(409, 'Esa dirección ya está en uso. Prueba con otra.');
      const { error } = await db.from('web_pages').upsert({ clinic_id: clinicId, slug, ready: false, updated_at: new Date().toISOString() });
      if (error) throw new Fail(500, 'No se pudo preparar tu página. Intenta de nuevo.');
    }
    const ticket = b64url(crypto.getRandomValues(new Uint8Array(32)).buffer);
    const { error } = await db.from('web_tickets').insert({ token_hash: await sha256Hex(ticket), clinic_id: clinicId, user_id: me.id });
    if (error) throw new Fail(500, 'No se pudo abrir el editor. Intenta de nuevo.');
    await db.from('web_tickets').delete().lt('created_at', new Date(Date.now() - 24 * 3600 * 1000).toISOString());
    // Va después de # para que no quede en los registros de ningún servidor.
    return { url: `${TIENDO_PANEL}#sonrisas=${ticket}` };
  },

  /** Tiendo canjea el pase (de servidor a servidor) y recibe los datos de la clínica. */
  async pagina_canje(body) {
    const ticket = String(body.pase ?? '');
    if (!/^[A-Za-z0-9_-]{43}$/.test(ticket)) throw new Fail(400, 'El pase no es válido.');
    const { data: used } = await db.from('web_tickets').delete().eq('token_hash', await sha256Hex(ticket)).select('clinic_id, user_id, expires_at').maybeSingle();
    if (!used || new Date(used.expires_at) < new Date()) throw new Fail(410, 'El pase venció. Vuelve a abrir tu página desde Sonrisas.');
    const clinicId = used.clinic_id as string;
    const { clinic_id: current } = await requireTitular(used.user_id as string);
    const { clinic, active, until } = await proStatus(clinicId);
    if (!clinic || !active || current !== clinicId) throw new Fail(403, 'La página web es parte del plan Pro de Sonrisas.');
    const { data: page } = await db.from('web_pages').select('slug').eq('clinic_id', clinicId).maybeSingle();
    if (!page) throw new Fail(404, 'Vuelve a crear tu página desde Sonrisas.');
    return {
      clinica: clinicId, clave: await pageKey(clinicId), slug: page.slug, hasta: until,
      nombre: clean(clinic.name, 80), telefono: clean(clinic.phone, 30), direccion: clean(clinic.address, 200),
      ...(await pageSeed(clinicId)),
    };
  },

  /** Tiendo avisa que la página ya existe y con qué dirección quedó. */
  async pagina_lista(body) {
    const clinicId = await requirePageKey(body);
    const slug = clean(body.slug, 60);
    if (!SLUG.test(slug)) throw new Fail(400, 'Dirección no válida.');
    const { error } = await db.from('web_pages').update({ slug, ready: true, updated_at: new Date().toISOString() }).eq('clinic_id', clinicId);
    if (error) throw new Fail(500, 'No se pudo guardar.');
    return { ok: true };
  },

  /** Tiendo pregunta si el plan de la clínica sigue activo. */
  async pagina_estado(body) {
    const clinicId = await requirePageKey(body);
    const { active, until } = await proStatus(clinicId);
    return { activa: active, hasta: until };
  },

  /** El administrador cambió el plan, la fecha o el estado de una clínica: Tiendo pone al día su página. */
  async pagina_sincronizar(body, req) {
    const me = await caller(req);
    await requirePlatformAdmin(me.id);
    const clinicId = clean(body.clinicId, 60);
    const { data: page } = await db.from('web_pages').select('clinic_id').eq('clinic_id', clinicId).eq('ready', true).maybeSingle();
    if (page) await nudgePage(clinicId);
    return { ok: true };
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply(405, { error: 'Método no permitido.' });
  try {
    const body = (await req.json().catch(() => ({}))) as Body;
    const action = actions[String(body.action ?? '')];
    if (!action) throw new Fail(400, 'Acción desconocida.');
    return reply(200, await action(body, req));
  } catch (err) {
    if (err instanceof Fail) return reply(err.status, { error: err.message });
    console.error(err);
    return reply(500, { error: 'Ocurrió un error inesperado. Intenta de nuevo.' });
  }
});
