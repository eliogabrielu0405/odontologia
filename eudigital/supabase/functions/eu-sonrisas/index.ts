// Tiendo: páginas del plan Pro de Sonrisas (la app para consultorios).
// El doctor toca «Editar mi página» en Sonrisas, que lo manda a /panel/#sonrisas=PASE. El panel trae ese pase aquí,
// esta función lo canjea con Sonrisas (de servidor a servidor, sirve una sola vez), crea la página la primera vez con
// los datos de la clínica y le abre la sesión del panel. No hay secretos que configurar.
//
// Acciones (POST):
//   { accion: "entrar", pase }       abre la sesión: { sesion, usuario, nueva }
//   { accion: "estado", clinica }    Sonrisas avisa que cambió el plan de una clínica. No se le cree al que llama:
//                                    se le pregunta a Sonrisas, así que no importa quién la llame.
//   { accion: "repasar" }            la tarea diaria de GitHub: pregunta por las que están por vencer o en pausa
//
// Sin librerías y sin tipos, como las otras funciones: las pruebas (pruebas/sonrisas.test.js) la cargan con un Deno de mentira.

const SB = (Deno.env.get("SUPABASE_URL") || "").replace(/\/+$/, "");
const SERVICIO = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") || "";
const SONRISAS = "https://gebstcxpxqzudvfnjahg.supabase.co/functions/v1/sonrisas-api";
// Clave pública de Sonrisas (la misma que baja quien abre la app)
const SONRISAS_CLAVE = "sb_publishable_nCRmrIrdNtR2NM8L6fYrcQ_7Vg7uW29";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const responder = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" } });
// Falla con un texto que puede leer el doctor
class Aviso extends Error { constructor(texto, status = 400) { super(texto); this.status = status; } }

/* ---------- Sonrisas ---------- */
async function sonrisas(action, datos) {
  let r;
  try {
    r = await fetch(SONRISAS, {
      method: "POST",
      headers: { apikey: SONRISAS_CLAVE, "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...datos }),
      signal: AbortSignal.timeout(12000),
    });
  } catch (_) { throw new Aviso("No pudimos conectar con Sonrisas. Intenta de nuevo.", 502); }
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Aviso(r.status < 500 && d && d.error ? String(d.error) : "No pudimos conectar con Sonrisas. Intenta de nuevo.", r.status < 500 ? r.status : 502);
  return d || {};
}

/* ---------- Base de datos y sesión (con la llave de servicio) ---------- */
async function rpc(nombre, args) {
  const r = await fetch(SB + "/rest/v1/rpc/" + nombre, {
    method: "POST",
    headers: { apikey: SERVICIO, Authorization: "Bearer " + SERVICIO, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const t = await r.text();
  if (r.ok) return t ? JSON.parse(t) : null;
  let d = null;
  try { d = JSON.parse(t); } catch (_) { /* no es JSON */ }
  // P0001: los «raise exception» de las funciones, escritos para que los lea la persona
  if (d && d.code === "P0001") throw new Aviso(d.message, 409);
  throw new Error(nombre + " " + r.status + " " + t.slice(0, 200));
}
async function abrirSesion(correo) {
  const pedir = async (ruta, clave, cuerpo) => {
    const r = await fetch(SB + "/auth/v1/" + ruta, {
      method: "POST",
      headers: { apikey: clave, Authorization: "Bearer " + clave, "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
    });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d) throw new Error("auth " + ruta + " " + r.status + " " + JSON.stringify(d).slice(0, 200));
    return d;
  };
  // No se manda ningún correo: generate_link solo devuelve el enlace, y aquí mismo se canjea
  const enlace = await pedir("admin/generate_link", SERVICIO, { type: "magiclink", email: correo });
  const s = await pedir("verify", ANON, { type: "magiclink", token_hash: enlace.hashed_token || (enlace.properties && enlace.properties.hashed_token) });
  if (!s.access_token || !s.refresh_token) throw new Error("auth verify sin sesión");
  return { access_token: s.access_token, refresh_token: s.refresh_token, expires_in: s.expires_in, user: { id: s.user && s.user.id, email: s.user && s.user.email } };
}

/* ---------- La página nueva, con lo que ya está en Sonrisas ---------- */
const sinAcentos = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const DIAS = [["domingo", 0], ["lunes", 1], ["martes", 2], ["miercoles", 3], ["jueves", 4], ["viernes", 5], ["sabado", 6]];
// «Lunes a viernes», «Lun a Sáb», «lunes, miércoles y viernes», «Todos los días» → [1, 2, 3, 4, 5]
export function diasDe(texto) {
  const t = sinAcentos(texto);
  if (/todos los dias|toda la semana/.test(t)) return [0, 1, 2, 3, 4, 5, 6];
  const hallados = [];
  const re = /\b(dom|lun|mar|mie|jue|vie|sab)[a-z]*/g;
  for (let m; (m = re.exec(t));) hallados.push({ d: DIAS.find(([n]) => n.startsWith(m[1]))[1], ini: m.index, fin: m.index + m[0].length });
  const dias = new Set();
  hallados.forEach((x, i) => {
    dias.add(x.d);
    const y = hallados[i + 1];
    if (y && /^\s*(a|al|hasta|-|–)\s*(el\s*)?$/.test(t.slice(x.fin, y.ini))) for (let d = x.d, n = 0; d !== y.d && n < 7; d = (d + 1) % 7, n++) dias.add(d);
  });
  return dias.size ? [...dias].sort() : [1, 2, 3, 4, 5];
}
const ICONOS = [
  [/nino|pediatr|infantil/, "ninos"], [/ortodon|bracket|alineador/, "brackets"], [/implante/, "implante"], [/endodon|conducto/, "conducto"],
  [/exodon|extracc|cordal|cirug/, "extraccion"], [/radiogra|rayos|panoramica|periapical/, "radiografia"], [/blanquea|carilla|estetic|diseno/, "brillo"],
  [/corona|incrusta/, "corona"], [/protesis|removible|dentadura/, "protesis"], [/encia|periodon|tartrec|raspado|alisado/, "encias"],
  [/limpieza|profilax|flúor|fluor/, "limpieza"], [/sellante|prevenc/, "escudo"], [/resina|restaura|empaste|caries/, "resina"], [/urgencia|emergencia/, "urgencia"],
];
const iconoDe = (nombre, categoria) => {
  for (const t of [sinAcentos(nombre), sinAcentos(categoria)]) for (const [re, id] of ICONOS) if (re.test(t)) return id;
  return "diente";
};
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
/* Lo que la plantilla trae de muestra y no se puede publicar a nombre de un consultorio de verdad (opiniones, años de
   experiencia, un 20% de descuento, doctores inventados…) va vacío: el doctor pone lo suyo. */
export function contenidoDe(c) {
  const lista = (v) => (Array.isArray(v) ? v : []);
  // Sin precio en Sonrisas la página diría «$0»: esos los agrega el doctor cuando les ponga precio
  const conPrecio = lista(c.tratamientos).filter((t) => t && t.nombre && Number(t.precio) > 0).slice(0, 80);
  const cats = [...new Set(conPrecio.map((t) => String(t.categoria || "").trim() || "General"))].slice(0, 10);
  const idCat = (n) => "cat-" + (cats.indexOf(n) + 1);
  const h = c.horario || {};
  const abierto = HORA.test(h.abre) && HORA.test(h.cierra) && h.abre < h.cierra ? [h.abre, h.cierra] : ["08:00", "17:00"];
  const dias = diasDe(h.dias);
  const horario = {};
  for (let d = 0; d < 7; d++) horario[d] = dias.includes(d) ? abierto : null;
  let tel = String(c.telefono || "").replace(/\D/g, "").replace(/^00/, "");
  if (/^0?4\d{9}$/.test(tel)) tel = "58" + tel.replace(/^0/, "");
  // Un fijo (0212…) no recibe WhatsApp: se deja vacío y el editor le pide su número
  else if (!/^[1-9]\d{9,14}$/.test(tel) || /^582/.test(tel)) tel = "";
  return {
    negocio: {
      pais: "VE", zona: "America/Caracas", whatsapp: tel, direccion: String(c.direccion || "").slice(0, 200), referencia: "", ciudad: "", mapa: "",
      instagram: "", tiktok: "", facebook: "", horario,
      descripcion: "Agenda tu cita en línea y te confirmamos por WhatsApp.",
    },
    portada: { nota: "", datos: [] },
    consultorio: { fotos: [] },
    equipo: { doctores: lista(c.doctores).filter((d) => d && d.nombre).slice(0, 12).map((d, i) => ({ id: "dr-s" + (i + 1), nombre: String(d.nombre).slice(0, 50), cargo: String(d.especialidad || "").slice(0, 50), credenciales: "", desc: "", foto: "" })) },
    citas: { intervalo: [15, 20, 30, 40, 45, 60, 90].includes(Number(h.cita)) ? Number(h.cita) : 30, descansoDesde: "", descansoHasta: "" },
    presupuesto: { financiamiento: "" },
    catalogo: {
      categorias: cats.map((n) => ({ id: idCat(n), nombre: n.slice(0, 30) })),
      productos: conPrecio.map((t, i) => {
        const cat = String(t.categoria || "").trim() || "General";
        return { id: "s" + (i + 1), cat: cats.includes(cat) ? idCat(cat) : idCat(cats[0]), nombre: String(t.nombre).slice(0, 60), icono: iconoDe(t.nombre, cat),
          precio: Number(t.precio), desde: false, unidad: "", duracion: Math.max(10, Math.min(480, Number(t.duracion) || 30)), desc: String(t.descripcion || "").slice(0, 240), destacado: false, foto: "" };
      }),
    },
    opiniones: [],
    preguntas: [
      { id: "pr-1", nombre: "¿Cómo agendo una cita?", desc: "Toca «Agendar cita», elige el tratamiento, el día y la hora, y envíanos la solicitud por WhatsApp. Te respondemos para confirmarla." },
      { id: "pr-2", nombre: "¿El presupuesto en línea es el precio final?", desc: "Es una referencia. El precio final lo confirmamos en la consulta de evaluación, según lo que necesite cada paciente." },
    ],
  };
}

/* ---------- Acciones ---------- */
async function entrar(d) {
  const pase = String(d.pase || "");
  if (!/^[A-Za-z0-9_-]{43}$/.test(pase)) throw new Aviso("Este enlace no es válido. Abre tu página desde Sonrisas.");
  const c = await sonrisas("pagina_canje", { pase });
  if (!UUID.test(String(c.clinica)) || !FECHA.test(String(c.hasta))) throw new Error("canje incompleto");
  const r = await rpc("eu_sonrisas_entrar", {
    p_clinica: c.clinica, p_clave: String(c.clave || ""), p_hasta: c.hasta, p_usuario: String(c.slug || ""),
    p_nombre: String(c.nombre || ""), p_telefono: String(c.telefono || ""), p_contenido: contenidoDe(c),
  });
  const sesion = await abrirSesion(r.correo);
  // Sonrisas muestra el enlace de la página. Si no se entera ahora, se entera la próxima vez que entre
  try { await sonrisas("pagina_lista", { clinica: c.clinica, clave: c.clave, slug: r.usuario }); }
  catch (e) { console.error("pagina_lista", e && e.message); }
  return { sesion, usuario: r.usuario, nueva: !!r.nueva };
}
async function alDia(clinica) {
  const filas = (await rpc("eu_sonrisas_revisar", { p_clinica: clinica || null })) || [];
  let n = 0;
  for (const f of filas) {
    try {
      const e = await sonrisas("pagina_estado", { clinica: f.clinica, clave: f.clave });
      if (typeof e.activa !== "boolean") continue;
      await rpc("eu_sonrisas_estado", { p_clinica: f.clinica, p_activa: e.activa, p_hasta: FECHA.test(String(e.hasta)) ? e.hasta : null });
      n++;
    } catch (err) { console.error("alDia", err && err.message); } // sin respuesta no se pausa a nadie
  }
  return { ok: true, revisadas: n };
}

export async function atender(req) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return responder({ message: "Método no permitido" }, 405);
  try {
    const d = (await req.json().catch(() => null)) || {};
    if (d.accion === "entrar") return responder(await entrar(d));
    if (d.accion === "estado") {
      if (!UUID.test(String(d.clinica || ""))) throw new Aviso("Clínica no válida");
      return responder(await alDia(String(d.clinica)));
    }
    if (d.accion === "repasar") return responder(await alDia(null));
    throw new Aviso("Acción desconocida");
  } catch (e) {
    if (e instanceof Aviso) return responder({ message: e.message }, e.status);
    console.error("eu-sonrisas", e && e.message);
    return responder({ message: "No pudimos abrir tu página. Intenta de nuevo desde Sonrisas." }, 500);
  }
}
Deno.serve(atender);
