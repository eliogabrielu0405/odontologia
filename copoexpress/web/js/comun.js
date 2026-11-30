/* CopoExpress · utilidades compartidas por la página pública y el panel. */
window.CX = (() => {
  const cfg = window.CX_CONFIG || {};
  const sb = cfg.supabaseUrl && cfg.supabaseKey && window.supabase
    ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'copoexpress-auth' },
      })
    : null;

  // Ajustes por defecto (los mismos de la base de datos) para cuando no hay conexión.
  const AJUSTES = {
    nombre: 'CopoExpress', eslogan: 'Alquiler de lavadoras', whatsapp: '',
    tarifa: 1, tarifa_noche_sf: 1.5, noche_ini: 19, noche_fin: 7, min_horas: 3,
    tasa_bs: 0, tasa_fecha: null, aviso: '', cerrado: false,
    condiciones: [
      'Mínimo 3 horas de alquiler.',
      'Si se va la luz, acordamos contigo cuándo llevamos la lavadora de nuevo.',
      'Alquiler nocturno en Biruaca: el precio se acuerda con el cliente.',
      'Alquiler nocturno en San Fernando: $1.5 la hora.',
    ],
    pagos: [{ nombre: 'Efectivo (dólares)', datos: [] }, { nombre: 'Pago Móvil', datos: [['Banco', ''], ['Teléfono', ''], ['Cédula', '']] }],
    ofertas: [],
  };
  const ZONAS = ['San Fernando', 'Biruaca', 'Otra'];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (n) => Math.round((+n || 0) * 100) / 100;
  const money = (n) => '$' + num(n).toFixed(2).replace(/\.00$/, '');
  const bs = (n, tasa) => (tasa > 0 ? 'Bs ' + (num(n) * tasa).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '');
  const pad = (n) => String(n).padStart(2, '0');
  /** ISO o Date → valor para <input type="datetime-local"> en la hora del equipo. */
  const toInput = (v) => { if (!v) return ''; const d = new Date(v); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const fromInput = (v) => (v ? new Date(v).toISOString() : null);
  const today = () => toInput(new Date()).slice(0, 10);
  const addHours = (v, h) => new Date(new Date(v).getTime() + h * 36e5);
  const fdt = (v) => (v ? new Date(v).toLocaleString('es-VE', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—');
  const fhora = (v) => (v ? new Date(v).toLocaleTimeString('es-VE', { hour: 'numeric', minute: '2-digit' }) : '');
  const fd = (s) => (s ? new Date(s.length === 10 ? s + 'T12:00' : s).toLocaleDateString('es-VE', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

  /** ¿La hora h (0-23) es nocturna según los ajustes? */
  const esNoche = (h, a) => (a.noche_ini > a.noche_fin ? h >= a.noche_ini || h < a.noche_fin : h >= a.noche_ini && h < a.noche_fin);

  /**
   * Precio de un alquiler. Se cobra por hora empezada, con el mínimo de horas.
   * San Fernando: las horas nocturnas van a la tarifa nocturna. Biruaca de noche: se acuerda (acordar = true).
   */
  function precio(ini, fin, zona, a = AJUSTES) {
    if (!ini || !fin) return null;
    const ms = new Date(fin) - new Date(ini);
    if (!(ms > 0)) return null;
    const reales = Math.ceil(ms / 36e5 - 1e-9);
    const horas = Math.max(reales, +a.min_horas || 1);
    let noche = 0;
    for (let i = 0; i < reales; i++) if (esNoche(addHours(ini, i).getHours(), a)) noche++;
    const dia = horas - noche;
    const sf = zona === 'San Fernando';
    const total = num(sf ? dia * a.tarifa + noche * a.tarifa_noche_sf : horas * a.tarifa);
    return { horas, reales, noche, dia, total, acordar: noche > 0 && zona === 'Biruaca', minimo: reales < horas };
  }

  /** Teléfono venezolano → formato internacional para wa.me (0414… → 58414…). */
  function telIntl(t) {
    let d = String(t || '').replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('0')) d = '58' + d.slice(1);
    else if (d.length === 10 && d.startsWith('4')) d = '58' + d;
    return d;
  }
  const wa = (tel, texto) => `https://wa.me/${telIntl(tel)}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;

  let toastTimer;
  function toast(msg, tipo = '') {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.className = 'toast show ' + tipo;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => (el.className = 'toast'), 3200);
  }

  const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

  async function copiar(texto) {
    try { await navigator.clipboard.writeText(texto); toast('Copiado'); } catch { toast('No se pudo copiar'); }
  }

  /** Logo de CopoExpress: lavadora con un copo de espuma en la ventana y líneas de velocidad ("express"). */
  let logoN = 0;
  const logo = (size = 36) => { const k = 'cxl' + (++logoN); return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <defs><clipPath id="${k}"><circle cx="37" cy="38" r="13"/></clipPath></defs>
    <path d="M3 28h9M1 36h11M4 44h8" stroke="#ffd23f" stroke-width="3.2" stroke-linecap="round"/>
    <rect x="14" y="6" width="46" height="54" rx="12" fill="#fff" stroke="#0a3a78" stroke-width="3"/>
    <path d="M14 18h46" stroke="#0a3a78" stroke-width="3"/>
    <circle cx="22" cy="12" r="2.2" fill="#1e88e5"/><circle cx="29" cy="12" r="2.2" fill="#1e88e5"/><rect x="44" y="10" width="11" height="4" rx="2" fill="#ffd23f"/>
    <circle cx="37" cy="38" r="15.5" fill="#e3f4ff" stroke="#0a3a78" stroke-width="3"/>
    <g clip-path="url(#${k})"><path d="M22 40 q5-4 10 0 t10 0 t10 0 V54 H22Z" fill="#1e88e5"/><path d="M22 44 q5-3 10 0 t10 0 t10 0 V54 H22Z" fill="#0f6cc4"/></g>
    <g fill="#fff" stroke="#0a3a78" stroke-width="2"><circle cx="32" cy="35" r="5"/><circle cx="39.5" cy="32" r="6"/><circle cx="44" cy="37" r="4.2"/></g>
    <path d="M30 36h16" stroke="#fff" stroke-width="4"/>
    <circle cx="52" cy="26" r="2" fill="#5cc8f2"/></svg>`; };

  return { sb, AJUSTES, ZONAS, esc, num, money, bs, toInput, fromInput, today, addHours, fdt, fhora, fd, esNoche, precio, telIntl, wa, toast, lsGet, lsSet, copiar, logo };
})();
