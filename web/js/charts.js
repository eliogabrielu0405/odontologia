/* Gráficos del panel (SVG dibujado con los datos de la clínica): línea pequeña de tendencia, área con
   cruz que sigue el dedo, dona con leyenda, mapa de calor y aviso flotante (tooltip). Los colores salen
   de las variables del tema (claro u oscuro); los textos usan siempre las tintas de texto. */
(function () {
  const { esc } = U;
  const f2 = (n) => (Math.round(n * 100) / 100).toString();

  /** Línea de tendencia mínima para las fichas de cifras. Cada punto tiene su zona táctil con aviso. */
  const spark = (values, tips = [], { w = 120, h = 36 } = {}) => {
    const n = values.length;
    if (n < 2) return '';
    const max = Math.max(1, ...values);
    const x = (i) => (i / (n - 1)) * w;
    const y = (v) => h - 3 - (v / max) * (h - 6);
    const pts = values.map((v, i) => `${f2(x(i))},${f2(y(v))}`);
    const id = `sp${Math.random().toString(36).slice(2, 8)}`;
    const hits = values.map((v, i) => `<rect class="hit" x="${f2(Math.max(0, x(i) - w / n / 2))}" y="0" width="${f2(w / n)}" height="${h}" data-tip="${esc(tips[i] || String(v))}"/>`).join('');
    return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--chart-1)" stop-opacity=".32"/><stop offset="1" stop-color="var(--chart-1)" stop-opacity="0"/></linearGradient></defs>
      <path d="M0,${h} L${pts.join(' L')} L${w},${h} Z" fill="url(#${id})"/>
      <polyline class="draw" points="${pts.join(' ')}" fill="none" stroke="var(--chart-1)" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${f2(x(n - 1))}" cy="${f2(y(values[n - 1]))}" r="2.6" fill="var(--chart-1)" vector-effect="non-scaling-stroke"/>${hits}</svg>`;
  };

  /** Área con eje: un solo valor por punto. Al pasar el dedo sale una línea vertical, el punto y el aviso. */
  const area = (points, { fmt = String, axisFmt = fmt, h = 220, w = 640 } = {}) => {
    const n = points.length;
    if (!n) return '';
    const W = w; const H = h; const L = 52; const R = 12; const T = 14; const B = 28;
    const max0 = Math.max(1, ...points.map((p) => p.value));
    const step = niceStep(max0 / 4);
    const max = Math.ceil(max0 / step) * step;
    const x = (i) => L + (n === 1 ? (W - L - R) / 2 : (i / (n - 1)) * (W - L - R));
    const y = (v) => T + (1 - v / max) * (H - T - B);
    const grid = [];
    for (let v = 0; v <= max + 1e-9; v += step) grid.push(`<line x1="${L}" x2="${W - R}" y1="${f2(y(v))}" y2="${f2(y(v))}" class="gl${v === 0 ? ' base' : ''}"/><text x="${L - 8}" y="${f2(y(v) + 4)}" class="ax" text-anchor="end">${esc(axisFmt(v))}</text>`);
    const pts = points.map((p, i) => `${f2(x(i))},${f2(y(p.value))}`);
    const id = `ar${Math.random().toString(36).slice(2, 8)}`;
    const colW = (W - L - R) / Math.max(1, n - 1);
    const cols = points.map((p, i) => `<g class="col" data-tip="${esc(`${fmt(p.value)} · ${p.tip || p.label}`)}" tabindex="0">
        <rect x="${f2(Math.max(L - 6, x(i) - colW / 2))}" y="${T}" width="${f2(colW)}" height="${H - T - B}" class="hit"/>
        <line x1="${f2(x(i))}" x2="${f2(x(i))}" y1="${T}" y2="${H - B}" class="cross"/>
        <circle cx="${f2(x(i))}" cy="${f2(y(p.value))}" r="5" class="dot"/></g>`).join('');
    const labels = points.map((p, i) => `<text x="${f2(x(i))}" y="${H - 8}" class="ax" text-anchor="middle">${esc(p.label)}</text>`).join('');
    const last = points[n - 1];
    return `<svg class="area-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(points.map((p) => `${p.tip || p.label}: ${fmt(p.value)}`).join('; '))}">
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--chart-1)" stop-opacity=".30"/><stop offset="1" stop-color="var(--chart-1)" stop-opacity="0"/></linearGradient></defs>
      ${grid.join('')}
      <path d="M${f2(x(0))},${H - B} L${pts.join(' L')} L${f2(x(n - 1))},${H - B} Z" fill="url(#${id})"/>
      <polyline class="draw" points="${pts.join(' ')}" fill="none" stroke="var(--chart-1)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${f2(x(n - 1))}" cy="${f2(y(last.value))}" r="4.5" class="end"/>
      ${labels}${cols}</svg>`;
  };

  const niceStep = (raw) => {
    if (raw <= 1) return 1;
    const p = 10 ** Math.floor(Math.log10(raw));
    const m = raw / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  };

  /** Dona: segmentos con 2px de separación, total en el centro y leyenda con número y porcentaje. */
  const donut = (items, { center = '', sub = '' } = {}) => {
    const total = items.reduce((s, x) => s + x.value, 0);
    const r = 40; const c = 2 * Math.PI * r;
    let acc = 0;
    const segs = total ? items.filter((x) => x.value > 0).map((x) => {
      const len = (x.value / total) * c;
      const gap = items.filter((i) => i.value > 0).length > 1 ? Math.min(2.2, len / 2) : 0;
      const s = `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${x.color}" stroke-width="12" stroke-dasharray="${f2(Math.max(0.01, len - gap))} ${f2(c)}" stroke-dashoffset="${f2(-acc)}" data-tip="${esc(`${x.value} · ${x.label} (${Math.round((x.value / total) * 100)}%)`)}" class="dn-seg"/>`;
      acc += len;
      return s;
    }).join('') : '';
    const legend = items.map((x) => `<li data-tip="${esc(`${x.value} · ${x.label}`)}"><i style="background:${x.color}"></i><span>${esc(x.label)}</span><strong>${x.value}</strong><small>${total ? `${Math.round((x.value / total) * 100)}%` : '—'}</small></li>`).join('');
    return `<div class="donut-wrap"><div class="donut"><svg viewBox="0 0 100 100" role="img" aria-label="${esc(items.map((x) => `${x.label}: ${x.value}`).join('; '))}"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--track)" stroke-width="12"/><g transform="rotate(-90 50 50)">${segs}</g></svg><div class="donut-c"><strong>${esc(center)}</strong><small>${esc(sub)}</small></div></div><ul class="dn-legend">${legend}</ul></div>`;
  };

  /** Mapa de calor: filas = horas, columnas = días. Un solo tono, de claro a intenso según la cantidad. */
  const heatmap = (rows, cols, value, { tip } = {}) => {
    let max = 0;
    rows.forEach((r) => cols.forEach((c) => { max = Math.max(max, value(r, c)); }));
    const cell = (r, c) => {
      const v = value(r, c);
      const lvl = !v ? 0 : Math.max(1, Math.ceil((v / Math.max(1, max)) * 4));
      return `<span class="hm-cell l${lvl}" data-tip="${esc(tip ? tip(r, c, v) : String(v))}"></span>`;
    };
    return `<div class="heatmap" style="--cols:${cols.length}">
      <span></span>${cols.map((c) => `<span class="hm-col">${esc(c.label)}</span>`).join('')}
      ${rows.map((r) => `<span class="hm-row">${esc(r.label)}</span>${cols.map((c) => cell(r, c)).join('')}`).join('')}
    </div>
    <div class="hm-scale"><span>Menos</span>${[0, 1, 2, 3, 4].map((l) => `<span class="hm-cell l${l}"></span>`).join('')}<span>Más</span></div>`;
  };

  /** Aviso flotante para todo lo que tenga data-tip dentro del contenedor (ratón, dedo y teclado). */
  const bindTips = (root) => {
    let tip = document.querySelector('.chart-tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'chart-tip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
    const show = (target, x, y) => {
      tip.textContent = target.getAttribute('data-tip');
      tip.classList.add('on');
      const r = tip.getBoundingClientRect();
      const left = Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2));
      const top = y - r.height - 14 < 8 ? y + 18 : y - r.height - 14;
      tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    };
    const hide = () => tip.classList.remove('on');
    root.addEventListener('pointermove', (e) => { const t = e.target.closest('[data-tip]'); if (t && root.contains(t)) show(t, e.clientX, e.clientY); else hide(); });
    root.addEventListener('pointerleave', hide);
    root.addEventListener('focusin', (e) => { const t = e.target.closest('[data-tip]'); if (!t) return; const b = t.getBoundingClientRect(); show(t, b.left + b.width / 2, b.top); });
    root.addEventListener('focusout', hide);
    window.addEventListener('hashchange', hide, { once: true });
  };

  window.Charts = { spark, area, donut, heatmap, bindTips };
})();
