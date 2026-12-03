/* Tasa oficial del BCV (bolívares por dólar) para las páginas y el panel.
   Responde { valor, fecha, fuente } y queda guardada en el caché de Vercel 30 minutos, así que
   todas las páginas de todos los negocios comparten una sola consulta.
   Fuentes, en orden: DolarApi (que la toma del BCV) y, si falla, la página del propio BCV.
   Si ninguna responde, devuelve 503 y cada página usa la tasa que el dueño puso a mano. */

export const config = { runtime: "edge" };

const FUENTES = [
  async () => {
    const r = await fetch("https://ve.dolarapi.com/v1/dolares/oficial", { headers: { accept: "application/json" } });
    if (!r.ok) throw new Error("dolarapi " + r.status);
    let d = await r.json();
    if (Array.isArray(d)) d = d.find((x) => /oficial|bcv/i.test(String(x.fuente || x.nombre || ""))) || d[0];
    const valor = numero(d && (d.promedio ?? d.venta ?? d.compra ?? d.precio ?? d.valor ?? d.price));
    return { valor, fecha: fechaISO(d && (d.fechaActualizacion || d.fecha || d.updated || d.last_update)), fuente: "BCV (DolarApi)" };
  },
  async () => {
    const r = await fetch("https://www.bcv.org.ve/", { headers: { accept: "text/html", "user-agent": "Mozilla/5.0 (tasa del dia)" } });
    if (!r.ok) throw new Error("bcv " + r.status);
    const html = await r.text();
    const m = html.match(/id=["']dolar["'][\s\S]{0,600}?<strong>\s*([\d.,]+)\s*<\/strong>/i);
    const f = html.match(/date-display-single[^>]*content=["'](\d{4}-\d{2}-\d{2})/i);
    return { valor: numero(m && m[1]), fecha: f ? f[1] : "", fuente: "BCV" };
  },
];

// «52,12345678» (BCV) o 52.1234 (JSON) → 52.1234
function numero(v) {
  if (typeof v === "number") return v;
  let t = String(v == null ? "" : v).trim();
  if (/,\d+$/.test(t)) t = t.replace(/\./g, "").replace(",", ".");
  const n = Number(t);
  return Number.isFinite(n) ? n : 0;
}
function fechaISO(v) {
  if (!v) return "";
  const d = new Date(v);
  return isNaN(d) ? String(v).slice(0, 10) : new Intl.DateTimeFormat("en-CA", { timeZone: "America/Caracas" }).format(d);
}

export default async function handler() {
  for (const fuente of FUENTES) {
    try {
      const t = await conTiempo(fuente(), 6000);
      // Una tasa razonable: ni cero ni un número disparatado
      if (t && t.valor > 1 && t.valor < 1e6) {
        return responder({ valor: Math.round(t.valor * 10000) / 10000, fecha: t.fecha || hoy(), fuente: t.fuente }, 200,
          "public, max-age=300, s-maxage=1800, stale-while-revalidate=43200");
      }
    } catch (_) { /* se prueba la siguiente */ }
  }
  return responder({ error: "No se pudo leer la tasa del BCV" }, 503, "public, max-age=60, s-maxage=120");
}

const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Caracas" }).format(new Date());
function conTiempo(promesa, ms) {
  let reloj;
  return Promise.race([promesa, new Promise((_, no) => { reloj = setTimeout(() => no(new Error("tiempo")), ms); })]).finally(() => clearTimeout(reloj));
}
function responder(datos, estado, cache) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": cache, "access-control-allow-origin": "*" },
  });
}
