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

  /** Logo: una lavadora de doble tina con burbujas. */
  const logo = (size = 36) => `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
    <rect x="4" y="8" width="40" height="34" rx="8" fill="#fff"/><rect x="4" y="8" width="40" height="9" rx="6" fill="#bfe3ff"/>
    <circle cx="16" cy="29" r="8" fill="#0b6bcb"/><circle cx="16" cy="29" r="4.5" fill="#7cc4ff"/>
    <circle cx="33" cy="29" r="6.5" fill="#0b6bcb"/><circle cx="33" cy="29" r="3.2" fill="#7cc4ff"/>
    <circle cx="11" cy="12.5" r="1.6" fill="#0b6bcb"/><circle cx="16" cy="12.5" r="1.6" fill="#0b6bcb"/>
    <circle cx="38" cy="5" r="3" fill="#bfe3ff"/><circle cx="43" cy="9" r="2" fill="#bfe3ff"/></svg>`;

  return { sb, AJUSTES, ZONAS, esc, num, money, bs, toInput, fromInput, today, addHours, fdt, fhora, fd, esNoche, precio, telIntl, wa, toast, lsGet, lsSet, copiar, logo };
})();
