/* CopoExpress · página pública: precios, calculadora y reserva por WhatsApp. */
(() => {
  const { sb, esc, money, bs, toInput, fromInput, addHours, fdt, fhora, precio, wa, toast, lsGet, lsSet, copiar, logo } = CX;
  const $ = (s) => document.querySelector(s);
  const CFG = window.CX_CONFIG || {};
  let A = { ...CX.AJUSTES, whatsapp: CFG.whatsapp || '' };
  let zona = lsGet('cx-zona', 'San Fernando');
  let marca = 'Cualquiera';
  // Marcas que se ofrecen: de la base de datos (con cuántas hay libres) o, sin conexión, de config.js.
  let marcas = (CFG.marcas || []).map((m) => ({ marca: m }));
  const yo = lsGet('cx-cliente', {});

  $('#logo').innerHTML = logo(38);

  // Hora de entrega sugerida: la próxima hora en punto, al menos 30 minutos desde ahora.
  const d = new Date(Date.now() + 30 * 60e3); d.setMinutes(0, 0, 0); d.setHours(d.getHours() + 1);
  $('#inicio').value = toInput(d);
  $('#nom').value = yo.nombre || ''; $('#tel').value = yo.telefono || ''; $('#dir').value = yo.direccion || '';

  function pintarAjustes() {
    document.title = `${A.nombre} · ${A.eslogan}`;
    $('#nombre').textContent = A.nombre; $('#nombreF').textContent = A.nombre; $('#eslogan').textContent = A.eslogan;
    document.querySelector('.hero h1').textContent = `Lavadora en tu casa por ${money(A.tarifa)} la hora`;
    $('#desde').textContent = `Mínimo ${A.min_horas} horas, desde ${money(A.tarifa * A.min_horas)}`;
    const link = A.whatsapp ? wa(A.whatsapp, `Hola ${A.nombre}, quiero información sobre el alquiler de lavadoras.`) : '#reservar';
    ['#waTop', '#waFab'].forEach((id) => { $(id).href = link; $(id).target = A.whatsapp ? '_blank' : ''; });
    const t = A.tasa_bs;
    $('#avisos').innerHTML =
      (A.cerrado ? `<div class="aviso cerrado">⛔ En este momento no estamos tomando reservas. Escríbenos por WhatsApp para más información.</div>` : '') +
      (A.aviso ? `<div class="aviso">📢 ${esc(A.aviso)}</div>` : '');
    const fila = (t, sub, v, vsub = '') => `<div class="fila"><dt>${t}${sub ? `<small>${sub}</small>` : ''}</dt><span class="lineas" aria-hidden="true"></span><dd class="num">${v}${vsub ? `<small>${vsub}</small>` : ''}</dd></div>`;
    $('#precios').innerHTML =
      fila('Por hora', 'De día, en cualquier zona', money(A.tarifa), bs(A.tarifa, t)) +
      fila(`Mínimo ${A.min_horas} horas`, 'El alquiler más corto', money(A.tarifa * A.min_horas), bs(A.tarifa * A.min_horas, t)) +
      fila('Hora de noche en San Fernando', `De ${hora(A.noche_ini)} a ${hora(A.noche_fin)}`, money(A.tarifa_noche_sf)) +
      fila('Noche en Biruaca', 'Lo acordamos contigo por WhatsApp', 'A convenir');
    pintarMarcas();
    $('#zonas').innerHTML = CX.ZONAS.map((z) => `<button type="button" class="${z === zona ? 'on' : ''}" data-z="${esc(z)}">${esc(z)}</button>`).join('');
    $('#cond').innerHTML = (A.condiciones || []).map((c) => `<li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg><span>${esc(c)}</span></li>`).join('');
    const pagos = A.pagos || [];
    $('#pago').innerHTML = pagos.map((p) => `<option>${esc(p.nombre)}</option>`).join('') + '<option>Otro</option>';
    if (yo.pago) $('#pago').value = yo.pago;
    $('#pagos').innerHTML = pagos.map((p) => `<div class="card pago"><b>${esc(p.nombre)}</b>
      ${(p.datos || []).filter((x) => x[1]).map((x) => `<div class="dato"><span class="mu">${esc(x[0])}</span><span>${esc(x[1])} <button type="button" data-copy="${esc(x[1])}">Copiar</button></span></div>`).join('')}</div>`).join('');
    const ofertas = (A.ofertas || []).filter((o) => o.activo !== false && o.nombre);
    $('#ofertasBox').classList.toggle('hidden', !ofertas.length);
    $('#ofertas').innerHTML = ofertas.map((o) => `<div class="card oferta"><div class="grow"><b>${esc(o.nombre)}</b>${o.descripcion ? `<br><span class="mu">${esc(o.descripcion)}</span>` : ''}
      <br><b style="color:var(--pri)">${o.precio ? money(o.precio) : ''}</b> <span class="mu">${o.precio ? bs(o.precio, t) : ''}</span></div>
      <a class="btn wa sm" target="_blank" rel="noopener" href="${A.whatsapp ? wa(A.whatsapp, `Hola ${A.nombre}, quiero pedir: ${o.nombre}${o.precio ? ' (' + money(o.precio) + ')' : ''}.`) : '#'}">Pedir</a></div>`).join('');
    $('#horas').min = 1;
    if (+$('#horas').value < A.min_horas && !$('#horas').dataset.tocado) $('#horas').value = A.min_horas;
    calcular();
  }
  function pintarMarcas() {
    $('#marcaBox').classList.toggle('hidden', !marcas.length);
    if (!marcas.some((m) => m.marca === marca)) marca = 'Cualquiera';
    const card = (m, extra = '', lleno = false, color) => `<button type="button" class="${m === marca ? 'on' : ''} ${lleno ? 'lleno' : ''}" data-m="${esc(m)}">${mini(color)}${esc(m)}${extra}</button>`;
    $('#marcas').innerHTML = card('Cualquiera', '<small>la que esté libre</small>', false, '#138a8a') + marcas.map((m, i) => m.libres === undefined ? card(m.marca, '', false, COLORES[i % COLORES.length])
      : card(m.marca, `<small>${m.libres > 0 ? m.libres + (m.libres === 1 ? ' libre' : ' libres') : 'ocupadas ahora'}</small>`, m.libres === 0, COLORES[i % COLORES.length])).join('');
  }
  // Colores para distinguir las marcas y dibujo pequeño de una lavadora de doble tina.
  const COLORES = ['#0e3b43', '#e8664f', '#1c9d55', '#ffc93c', '#6b5bd6', '#2a9fd6'];
  const mini = (c) => `<svg viewBox="0 0 60 56" aria-hidden="true"><rect x="6" y="14" width="48" height="38" rx="9" fill="#fff" stroke="#0e3b43" stroke-width="2.5"/>
    <rect x="6" y="10" width="48" height="10" rx="5" fill="${c}" stroke="#0e3b43" stroke-width="2.5"/><circle cx="23" cy="35" r="9" fill="${c}" opacity=".85" stroke="#0e3b43" stroke-width="2.5"/>
    <circle cx="23" cy="35" r="4" fill="#eaf7f3"/><rect x="36" y="27" width="11" height="16" rx="4" fill="#eaf7f3" stroke="#0e3b43" stroke-width="2"/><circle cx="42" cy="15" r="2" fill="#0e3b43"/><circle cx="49" cy="15" r="2" fill="#0e3b43"/></svg>`;
  const svgI = (d) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const IC = {
    reloj: svgI('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    check: svgI('<path d="M5 12l5 5 9-10"/>'),
    luna: svgI('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'),
    mano: svgI('<path d="M7 11l3-3 3 2 4-4 3 3-7 7-3-2-3 3z"/><path d="M3 13l4 4"/>'),
  };

  // Burbujas que suben en el banner.
  (function burbujas() {
    const cont = $('#burbujas'); if (!cont) return;
    let html = '';
    for (let i = 0; i < 16; i++) {
      const t = 10 + Math.random() * 34;
      html += `<i style="left:${Math.random() * 100}%;width:${t}px;height:${t}px;animation-duration:${9 + Math.random() * 12}s;animation-delay:-${Math.random() * 18}s"></i>`;
    }
    cont.innerHTML = html;
  })();
  // Perilla del banner: gira (arrastrando, con las flechas del teclado o con + y −) para elegir las horas.
  const P_MAX = 12, P_ANG = 300;
  const angulo = (h) => -P_ANG / 2 + (Math.min(Math.max(h, 1), P_MAX) - 1) * (P_ANG / (P_MAX - 1));
  (function perilla() {
    const el = $('#perilla'); if (!el) return;
    let marcasSvg = '';
    for (let h = 1; h <= P_MAX; h++) {
      const a = (angulo(h) - 90) * Math.PI / 180, r1 = 104, r2 = h % 3 === 0 ? 116 : 112;
      marcasSvg += `<line x1="${130 + r1 * Math.cos(a)}" y1="${130 + r1 * Math.sin(a)}" x2="${130 + r2 * Math.cos(a)}" y2="${130 + r2 * Math.sin(a)}" stroke="#0e3b43" stroke-width="${h % 3 === 0 ? 4 : 2.5}" stroke-linecap="round"/>`;
    }
    $('#marcasPerilla').innerHTML = marcasSvg;
    const fijar = (h) => { const i = $('#horas'); i.dataset.tocado = 1; i.value = Math.max(1, Math.min(72, h)); calcular(); };
    const actual = () => parseInt($('#horas').value, 10) || 1;
    $('#pMenos').onclick = () => fijar(actual() - 1);
    $('#pMas').onclick = () => fijar(actual() + 1);
    el.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); fijar(actual() + d); }
      if (e.key === 'Home') { e.preventDefault(); fijar(1); }
      if (e.key === 'End') { e.preventDefault(); fijar(P_MAX); }
    });
    const desdePuntero = (e) => {
      const r = el.getBoundingClientRect();
      let a = Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI + 90;
      if (a > 180) a -= 360;
      a = Math.max(-P_ANG / 2, Math.min(P_ANG / 2, a));
      fijar(Math.round((a + P_ANG / 2) / (P_ANG / (P_MAX - 1))) + 1);
    };
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); desdePuntero(e); });
    el.addEventListener('pointermove', (e) => { if (el.hasPointerCapture(e.pointerId)) desdePuntero(e); });
  })();
  // El botón flotante de WhatsApp se esconde mientras la perilla está a la vista (en celular la tapaba).
  if ('IntersectionObserver' in window && $('#perilla')) {
    new IntersectionObserver(([e]) => $('#waFab').classList.toggle('oculto', e.isIntersecting), { threshold: 0.2 }).observe($('.perilla-card'));
  }
  function pintarPerilla(h, r) {
    if (!$('#perilla')) return;
    $('#aguja').style.transform = `rotate(${angulo(h)}deg)`;
    $('#pHoras').textContent = h; $('#pHorasTxt').textContent = h === 1 ? 'hora' : 'horas';
    $('#perilla').setAttribute('aria-valuenow', Math.min(h, P_MAX)); $('#perilla').setAttribute('aria-valuetext', `${h} ${h === 1 ? 'hora' : 'horas'}`);
    if (!r) return;
    $('#pTotal').textContent = r.acordar ? `desde ${money(r.total)}` : money(r.total);
    $('#pNota').textContent = r.acordar ? 'noche en Biruaca: a convenir' : r.minimo ? `se cobra el mínimo de ${A.min_horas} h` : r.noche ? `${r.noche} h de noche en ${zona}` : `de día en ${zona}`;
  }
  const hora = (h) => (h === 0 ? '12 am' : h < 12 ? h + ' am' : h === 12 ? '12 pm' : h - 12 + ' pm');

  function calcular() {
    const ini = fromInput($('#inicio').value);
    const h = Math.max(1, Math.min(72, parseInt($('#horas').value, 10) || 0));
    if (!ini || !h) { $('#total').textContent = '—'; return null; }
    const fin = addHours(ini, h);
    const r = precio(ini, fin, zona, A);
    pintarPerilla(h, r);
    $('#hasta').textContent = `La retiramos ${fdt(fin)}`;
    $('#total').textContent = r.acordar ? `desde ${money(r.total)}` : money(r.total);
    $('#detalle').innerHTML = `${r.horas} h${r.noche ? ` (${r.noche} nocturnas)` : ''}${A.tasa_bs ? '<br>' + bs(r.total, A.tasa_bs) : ''}`;
    const notas = [];
    if (r.minimo) notas.push(`El mínimo es de ${A.min_horas} horas: se cobran ${A.min_horas} h.`);
    if (r.acordar) notas.push('Parte del alquiler es de noche en Biruaca: el precio final lo acordamos contigo por WhatsApp.');
    $('#acordar').classList.toggle('hidden', !notas.length);
    $('#acordar').textContent = notas.join(' ');
    return { ini, fin, h, r };
  }

  document.addEventListener('click', (e) => {
    const z = e.target.closest('[data-z]');
    if (z) { zona = z.dataset.z; lsSet('cx-zona', zona); document.querySelectorAll('#zonas button').forEach((b) => b.classList.toggle('on', b === z)); calcular(); }
    const mb = e.target.closest('[data-m]');
    if (mb) {
      marca = mb.dataset.m; document.querySelectorAll('#marcas button').forEach((b) => b.classList.toggle('on', b === mb));
      const info = marcas.find((m) => m.marca === marca);
      if (info && info.libres === 0) toast(`Las ${marca} están alquiladas ahora; te confirmamos cuándo hay una libre`);
    }
    const st = e.target.closest('[data-d]');
    if (st) { const i = $('#horas'); i.dataset.tocado = 1; i.value = Math.max(1, Math.min(72, (parseInt(i.value, 10) || 0) + +st.dataset.d)); calcular(); }
    const cp = e.target.closest('[data-copy]');
    if (cp) copiar(cp.dataset.copy);
  });
  ['input', 'change'].forEach((ev) => { $('#inicio').addEventListener(ev, calcular); $('#horas').addEventListener(ev, () => { $('#horas').dataset.tocado = 1; calcular(); }); });

  $('#fRes').addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = calcular();
    const nombre = $('#nom').value.trim(), telefono = $('#tel').value.trim(), direccion = $('#dir').value.trim(), nota = $('#nota').value.trim(), pago = $('#pago').value;
    if (!c) return toast('Elige el día y la hora', 'err');
    if (new Date(c.ini) < new Date(Date.now() - 15 * 60e3)) return toast('La hora de entrega ya pasó', 'err');
    if (nombre.length < 2) { $('#nom').focus(); return toast('Escribe tu nombre', 'err'); }
    if (telefono.replace(/\D/g, '').length < 7) { $('#tel').focus(); return toast('Escribe tu teléfono', 'err'); }
    if (!A.whatsapp) return toast('El negocio todavía no configuró su WhatsApp', 'err');
    lsSet('cx-cliente', { nombre, telefono, direccion, pago });

    const btn = $('#btnRes'); btn.disabled = true;
    // Se guarda la solicitud para el panel; si falla, igual se envía el WhatsApp.
    if (sb) {
      try {
        await Promise.race([
          sb.rpc('cx_solicitar', { p_nombre: nombre, p_telefono: telefono, p_zona: zona, p_direccion: direccion, p_inicio: c.ini, p_horas: c.h, p_total: c.r.total, p_nota: [nota, pago && 'Pago: ' + pago].filter(Boolean).join(' · '), p_marca: marcas.length ? marca : '' }),
          new Promise((r) => setTimeout(r, 4000)),
        ]);
      } catch { /* sigue con WhatsApp */ }
    }
    const msg = [
      `Hola ${A.nombre} 👋, quiero alquilar una lavadora.`,
      ``,
      `👤 ${nombre}`,
      `📞 ${telefono}`,
      `📍 ${zona}${direccion ? ' — ' + direccion : ''}`,
      marcas.length ? `🧺 Lavadora: ${marca === 'Cualquiera' ? 'cualquier marca' : marca}` : '',
      `🕐 Desde: ${fdt(c.ini)}`,
      `🕐 Hasta: ${fdt(c.fin)} (${c.h} h)`,
      `💵 Total estimado: ${c.r.acordar ? 'a convenir (desde ' + money(c.r.total) + ')' : money(c.r.total)}${A.tasa_bs ? ' · ' + bs(c.r.total, A.tasa_bs) : ''}`,
      `💳 Pago: ${pago}`,
      nota ? `📝 ${nota}` : '',
    ].filter((x) => x !== '').join('\n');
    btn.disabled = false;
    location.href = wa(A.whatsapp, msg);
  });

  async function cargar() {
    if (!sb) { pintarAjustes(); return; }
    const cache = lsGet('cx-ajustes', null);
    if (cache) { A = { ...A, ...cache }; }
    pintarAjustes();
    try {
      const [{ data: aj }, { data: disp }, { data: mar }] = await Promise.all([
        sb.from('cx_ajustes').select('*').eq('id', 1).maybeSingle(),
        sb.rpc('cx_disponibles'),
        sb.rpc('cx_marcas'),
      ]);
      if (Array.isArray(mar) && mar.length) marcas = mar;
      if (aj) { A = { ...A, ...aj, whatsapp: aj.whatsapp || A.whatsapp, tarifa: +aj.tarifa, tarifa_noche_sf: +aj.tarifa_noche_sf, tasa_bs: +aj.tasa_bs }; lsSet('cx-ajustes', A); }
      pintarAjustes();
      if (disp && disp.total > 0) {
        const el = $('#libres'); el.classList.remove('hidden'); el.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="6"/></svg><span></span>'; const txt = el.querySelector('span');
        txt.textContent = disp.libres > 0 ? `${disp.libres} ${disp.libres === 1 ? 'lavadora libre' : 'lavadoras libres'} ahora` : 'Todas alquiladas ahora · reserva para más tarde';
      }
    } catch { /* se quedan los precios guardados */ }
  }
  cargar();
})();
