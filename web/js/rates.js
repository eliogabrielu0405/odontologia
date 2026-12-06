/* Tasa del dólar: automática (la tasa oficial del BCV, que el servidor busca cada 30 minutos)
   o manual (la escribe el titular del consultorio). Los montos se siguen guardando en la moneda
   de la clínica; los cobros guardan además la tasa usada y, si se pagaron en la otra moneda, lo que se pagó.
   La tasa que rige un día es la última con fecha valor igual o anterior a ese día: la que el BCV publica
   por adelantado se muestra como "próxima" y se usa desde su fecha. */
(function () {
  const { esc, money, cents, toast, openModal, isoDate, fmtDate, fmtDateTime } = U;
  const CACHE = 'sonrisas-bcv';
  const REFRESH_MS = 15 * 60 * 1000;
  // Si el servidor no logra leer la fuente en más de un día, se avisa (la fuente puede estar caída).
  const STALE_MS = 26 * 60 * 60 * 1000;
  // Métodos que en Venezuela se pagan en bolívares: el cobro se propone en Bs.
  const BS_METHODS = ['Pago móvil', 'Transferencia', 'Efectivo (Bs.)', 'Punto de venta'];

  const readCache = () => { try { return JSON.parse(localStorage.getItem(CACHE)) || null; } catch { return null; } };
  // { rate, date, updatedAt, previous, next, history: [[fecha, tasa], …] } (los últimos 90 días)
  let auto = readCache();
  let timer = null;

  const fmtRate = (n, digits = 2) => (Number(n) || 0).toLocaleString('es-VE', { minimumFractionDigits: digits, maximumFractionDigits: digits === 2 ? 2 : 4 });

  const cfg = () => DB.settings();
  const isAuto = () => cfg().bcvAuto !== false;
  const base = () => (cfg().currency === 'VES' ? 'VES' : 'USD');
  const other = () => (base() === 'VES' ? 'USD' : 'VES');

  const manualRate = () => {
    const rate = Number(cfg().bcvManualRate) || 0;
    return rate > 0 ? { rate, date: cfg().bcvManualDate || '', mode: 'manual' } : null;
  };
  /** Tasa automática que regía el día `day` (por omisión, hoy) según lo guardado en el equipo; null si no se sabe. */
  const autoOn = (day) => {
    if (!auto || !(auto.rate > 0)) return null;
    const d = day || isoDate();
    const { next } = auto;
    if (next && next.date <= d) return { rate: next.rate, date: next.date, mode: 'auto', previous: { rate: auto.rate, date: auto.date }, updatedAt: auto.updatedAt };
    if (d >= auto.date) return { rate: auto.rate, date: auto.date, mode: 'auto', previous: auto.previous, next, updatedAt: auto.updatedAt };
    // Fecha pasada: la última tasa con fecha valor igual o anterior a ese día, si está en la historia guardada.
    const hist = auto.history || [];
    if (!hist.length || d < hist[0][0]) return null;
    let hit = null;
    for (const h of hist) { if (h[0] <= d) hit = h; else break; }
    return hit ? { rate: hit[1], date: hit[0], mode: 'auto' } : null;
  };

  /** Tasa en uso hoy: { rate, date, mode: 'auto' | 'manual', previous?, next?, updatedAt? } o null si no hay ninguna. */
  const current = () => (isAuto() ? autoOn() : manualRate());
  /** Tasa para un cobro con fecha `day`: en automático, la que regía ese día (null si es más vieja que la historia guardada). */
  const on = (day) => (isAuto() ? autoOn(day) : manualRate());
  const isStale = (r) => !!(r && r.mode === 'auto' && r.updatedAt && Date.now() - Date.parse(r.updatedAt) > STALE_MS);
  const label = (mode) => (mode === 'manual' ? 'tasa del consultorio' : 'tasa BCV');

  /** Monto de la moneda de la clínica pasado a la otra (en $ si la clínica trabaja en Bs., y al revés). */
  const toOther = (amount, rate) => (rate > 0 ? cents(base() === 'USD' ? amount * rate : amount / rate) : null);
  /** Monto pagado en la otra moneda pasado a la moneda de la clínica. */
  const fromOther = (amount, rate) => (rate > 0 ? cents(base() === 'USD' ? amount / rate : amount * rate) : null);
  /** "Bs. 46.774,10" (o "$50,00" si la clínica trabaja en bolívares), o '' si no hay tasa. */
  const equiv = (amount, rate = (current() || {}).rate) => { const v = toOther(Number(amount) || 0, rate); return v === null ? '' : money(v, other()); };
  /** Texto de la tasa para documentos: "tasa BCV del 04/12/2026: Bs. 935,4819 por dólar". */
  const rateLine = (r) => (r ? `${label(r.mode)}${r.date ? ` del ${fmtDate(r.date)}` : ''}: Bs. ${fmtRate(r.rate, 4)} por dólar` : '');

  const change = (r) => {
    if (!r || !r.previous || !(r.previous.rate > 0)) return '';
    const pct = ((r.rate - r.previous.rate) / r.previous.rate) * 100;
    if (Math.abs(pct) < 0.005) return `Igual que el ${fmtDate(r.previous.date)}`;
    return `${pct > 0 ? '▲' : '▼'} ${fmtRate(Math.abs(pct))} % desde el ${fmtDate(r.previous.date)}`;
  };

  /* ---------- Indicador en la barra superior ---------- */
  const chip = () => {
    const r = current();
    const stale = isStale(r);
    const text = r ? fmtRate(r.rate) : '—';
    const title = r ? `${r.mode === 'manual' ? 'Tasa manual' : 'Tasa BCV'}: Bs. ${fmtRate(r.rate, 4)} por dólar${r.date ? ` · ${fmtDate(r.date)}` : ''}${stale ? ' · sin actualizar' : ''}` : 'Tasa del dólar sin cargar';
    return `<button type="button" class="rate-chip${r && r.mode === 'manual' ? ' manual' : ''}${r ? '' : ' empty'}${stale ? ' stale' : ''}" data-rate-chip title="${esc(title)}" aria-label="${esc(title)}"><span>${r && r.mode === 'manual' ? 'Tasa' : 'BCV'}</span><strong>${esc(text)}</strong></button>`;
  };
  const paint = () => document.querySelectorAll('[data-rate-chip]').forEach((el) => { el.outerHTML = chip(); });

  const pair = (x) => (x && x.date && Number(x.rate) > 0 ? { rate: Number(x.rate), date: String(x.date) } : null);
  const fetchAuto = async () => {
    if (!window.Session || !Session.rpc) return;
    try {
      const data = await Session.rpc('bcv_rate');
      if (!data || !data.date || !(Number(data.rate) > 0)) return;
      const before = chip();
      auto = {
        rate: Number(data.rate), date: String(data.date), updatedAt: data.updated_at,
        previous: pair(data.previous), next: pair(data.next),
        history: (Array.isArray(data.history) ? data.history : [])
          .filter((h) => Array.isArray(h) && h[0] && Number(h[1]) > 0).map((h) => [String(h[0]), Number(h[1])]),
      };
      try { localStorage.setItem(CACHE, JSON.stringify(auto)); } catch { /* sin espacio */ }
      if (chip() !== before) paint();
    } catch { /* sin conexión: queda la última tasa guardada en el equipo */ }
  };
  const start = () => { fetchAuto(); clearInterval(timer); timer = setInterval(fetchAuto, REFRESH_MS); };
  const stop = () => { clearInterval(timer); timer = null; };

  /* ---------- Ventana de la tasa: interruptor automático/manual y calculadora ---------- */
  const switchHTML = (checked) => `<label class="switch-row">
      <input type="checkbox" name="bcvAuto" role="switch" ${checked ? 'checked' : ''} data-bcv-auto>
      <span class="switch" aria-hidden="true"></span>
      <span class="grow"><strong>Tasa automática del BCV</strong><small data-bcv-hint>${checked ? 'Se actualiza sola con la tasa oficial del BCV.' : 'Apagada: se usa la tasa que escribas aquí.'}</small></span>
    </label>`;
  const manualHTML = (value, hidden) => `<label class="field" data-bcv-manual ${hidden ? 'hidden' : ''}><span>Tasa manual (Bs. por cada dólar) <span class="req">*</span></span>
      <input type="number" name="bcvManualRate" min="0.0001" step="0.0001" inputmode="decimal" value="${esc(value || '')}" placeholder="Ej: ${fmtRate((auto && auto.rate) || 0, 2)}"></label>`;

  /** Enlaza el interruptor con la casilla de la tasa manual (en la ventana y en Configuración). */
  const bindSwitch = (root) => {
    const sw = root.querySelector('[data-bcv-auto]');
    if (!sw) return;
    sw.addEventListener('change', () => {
      const manual = root.querySelector('[data-bcv-manual]');
      manual.hidden = sw.checked;
      root.querySelector('[data-bcv-hint]').textContent = sw.checked ? 'Se actualiza sola con la tasa oficial del BCV.' : 'Apagada: se usa la tasa que escribas aquí.';
      const input = manual.querySelector('input');
      // Al apagar el automático se propone la tasa oficial de hoy para ajustarla.
      const today = autoOn();
      if (!sw.checked && !input.value && today) input.value = today.rate;
      if (!sw.checked) input.focus();
    });
  };
  const cents4 = (v) => Math.round((Number(v) || 0) * 10000) / 10000;
  /** Valida y guarda lo elegido. Devuelve false si falta la tasa manual. */
  const saveChoice = (data, { silent = false } = {}) => {
    const isOn = !!data.bcvAuto;
    const manual = cents4(data.bcvManualRate);
    if (!isOn && !(manual > 0)) { toast('Escribe la tasa manual o enciende la tasa automática.', 'err'); return false; }
    const prev = cfg();
    const patch = { bcvAuto: isOn };
    if (manual > 0 && manual !== Number(prev.bcvManualRate)) { patch.bcvManualRate = manual; patch.bcvManualDate = isoDate(); }
    if (isOn !== (prev.bcvAuto !== false) || patch.bcvManualRate) {
      DB.saveConfig(patch, { silent: true });
      DB.log('editar', 'Configuración', isOn ? 'Tasa del dólar: automática (BCV)' : `Tasa del dólar: manual, Bs. ${fmtRate(patch.bcvManualRate || prev.bcvManualRate, 4)}`);
      if (!silent) toast(isOn ? 'Listo: la tasa se actualiza sola con el BCV' : 'Listo: se usa tu tasa manual');
    }
    paint();
    return true;
  };

  const open = () => {
    const r = current();
    const canEdit = App.can('settings');
    const s = cfg();
    const stale = isStale(r);
    const hero = r ? `<div class="rate-hero">
        <small>${r.mode === 'manual' ? 'Tasa manual de tu consultorio' : 'Tasa oficial del BCV'}</small>
        <strong>Bs. ${fmtRate(r.rate, 4)}</strong><span>por cada dólar</span>
        <small>${r.mode === 'manual' ? (r.date ? `La escribiste el ${fmtDate(r.date)}` : '') : `Fecha valor ${fmtDate(r.date)}${change(r) ? ` · ${change(r)}` : ''}`}</small>
      </div>`
      : `<div class="rate-hero empty"><strong>Sin tasa</strong><small>${isAuto() ? 'No pudimos cargar la tasa del BCV. Revisa tu conexión o apaga el automático y escribe la tasa.' : 'Escribe la tasa manual.'}</small></div>`;
    const notes = [
      stale ? `<p class="rate-note warn" role="status">La tasa no se actualiza desde el ${esc(fmtDateTime(r.updatedAt))} Revisa tu conexión; si hoy el BCV publicó una nueva, apaga el automático y escríbela.</p>` : '',
      r && r.mode === 'auto' && r.next ? `<p class="rate-note">El BCV ya publicó la tasa del ${fmtDate(r.next.date)}: <strong>Bs. ${fmtRate(r.next.rate, 4)}</strong>. Se usa a partir de ese día.</p>` : '',
    ].join('');
    openModal({
      title: 'Tasa del dólar',
      hideFooter: !canEdit,
      submitLabel: 'Guardar',
      body: `<div class="stack">
        ${hero}${notes}
        ${canEdit ? `${switchHTML(isAuto())}${manualHTML(s.bcvManualRate, isAuto())}` : `<p class="hint">${isAuto() ? 'Se usa la tasa oficial del BCV, que se actualiza sola.' : 'Se usa la tasa manual del consultorio.'} Solo el titular puede cambiarla.</p>`}
        ${r ? `<div class="rate-calc" data-calc>
          <label class="field"><span>Dólares ($)</span><input type="number" min="0" step="0.01" inputmode="decimal" data-calc-usd placeholder="0,00"></label>
          <span class="rate-eq" aria-hidden="true">=</span>
          <label class="field"><span>Bolívares (Bs.)</span><input type="number" min="0" step="0.01" inputmode="decimal" data-calc-ves placeholder="0,00"></label>
        </div><p class="hint no-margin">Calculadora con la tasa en uso. Los cobros guardan la tasa del día del pago.</p>` : ''}
        ${r && r.mode === 'auto' && r.updatedAt && !stale ? `<p class="hint no-margin">Última revisión: ${fmtDateTime(r.updatedAt)}</p>` : ''}
      </div>`,
      onMount: (form) => {
        bindSwitch(form);
        const usd = form.querySelector('[data-calc-usd]');
        const ves = form.querySelector('[data-calc-ves]');
        if (usd && ves && r) {
          usd.addEventListener('input', () => { ves.value = usd.value === '' ? '' : cents(Number(usd.value) * r.rate).toFixed(2); });
          ves.addEventListener('input', () => { usd.value = ves.value === '' ? '' : cents(Number(ves.value) / r.rate).toFixed(2); });
        }
      },
      onSubmit: (data) => {
        if (!saveChoice(data)) return false;
        App.render({ keepScroll: true });
        return undefined;
      },
    });
  };

  document.addEventListener('click', (e) => { if (e.target.closest('[data-rate-chip]')) open(); });

  window.Rates = { start, stop, current, on, base, other, toOther, fromOther, equiv, rateLine, label, fmtRate, chip, paint, open, switchHTML, manualHTML, bindSwitch, saveChoice, isAuto, isStale, BS_METHODS };
})();
