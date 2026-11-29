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
    $('#heroTxt').textContent = `Alquila una lavadora automática de doble tina por ${money(A.tarifa)} la hora. Te la llevamos, lavas tranquilo y la buscamos.`;
    $('#desde').textContent = `💵 Desde ${money(A.tarifa * A.min_horas)}`;
    const link = A.whatsapp ? wa(A.whatsapp, `Hola ${A.nombre}, quiero información sobre el alquiler de lavadoras.`) : '#reservar';
    $('#waTop').href = link; $('#waFab').href = link; $('#waHero').href = link;
    $('#waHero').target = A.whatsapp ? '_blank' : '';
    const t = A.tasa_bs;
    $('#avisos').innerHTML =
      (A.cerrado ? `<div class="aviso cerrado">⛔ En este momento no estamos tomando reservas. Escríbenos por WhatsApp para más información.</div>` : '') +
      (A.aviso ? `<div class="aviso">📢 ${esc(A.aviso)}</div>` : '');
    $('#precios').innerHTML = `
      <div class="precio dest"><div class="ic">${IC.reloj}</div><div class="t">Por hora</div><b>${money(A.tarifa)}</b><div class="s">${bs(A.tarifa, t) || 'de día, en cualquier zona'}</div></div>
      <div class="precio"><div class="ic">${IC.check}</div><div class="t">Mínimo ${A.min_horas} horas</div><b>${money(A.tarifa * A.min_horas)}</b><div class="s">${bs(A.tarifa * A.min_horas, t) || 'el alquiler más corto'}</div></div>
      <div class="precio"><div class="ic">${IC.luna}</div><div class="t">Noche en San Fernando</div><b>${money(A.tarifa_noche_sf)}<small>/h</small></b><div class="s">de ${hora(A.noche_ini)} a ${hora(A.noche_fin)}</div></div>
      <div class="precio"><div class="ic">${IC.mano}</div><div class="t">Noche en Biruaca</div><b style="font-size:24px;padding:3px 0">A convenir</b><div class="s">lo acordamos contigo</div></div>`;
    pintarMarcas();
    $('#zonas').innerHTML = CX.ZONAS.map((z) => `<button type="button" class="${z === zona ? 'on' : ''}" data-z="${esc(z)}">${esc(z)}</button>`).join('');
    $('#cond').innerHTML = (A.condiciones || []).map((c) => `<li>${esc(c)}</li>`).join('');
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
    $('#nCuando').textContent = marcas.length ? 3 : 2; $('#nDatos').textContent = marcas.length ? 4 : 3;
    if (!marcas.some((m) => m.marca === marca)) marca = 'Cualquiera';
    const card = (m, extra = '', lleno = false, color) => `<button type="button" class="${m === marca ? 'on' : ''} ${lleno ? 'lleno' : ''}" data-m="${esc(m)}">${mini(color)}${esc(m)}${extra}</button>`;
    $('#marcas').innerHTML = card('Cualquiera', '<small>la que esté libre</small>', false, '#29c4ea') + marcas.map((m, i) => m.libres === undefined ? card(m.marca, '', false, COLORES[i % COLORES.length])
      : card(m.marca, `<small>${m.libres > 0 ? m.libres + (m.libres === 1 ? ' libre' : ' libres') : 'ocupadas ahora'}</small>`, m.libres === 0, COLORES[i % COLORES.length])).join('');
  }
  // Colores para distinguir las marcas y dibujo pequeño de una lavadora de doble tina.
  const COLORES = ['#0b6bcb', '#ff7aa8', '#1fa855', '#8b5cf6', '#f59e0b', '#06b6d4'];
  const mini = (c) => `<svg viewBox="0 0 60 56" aria-hidden="true"><rect x="6" y="14" width="48" height="38" rx="9" fill="#fff" stroke="#0a3d7a" stroke-width="2.5"/>
    <rect x="6" y="10" width="48" height="10" rx="5" fill="${c}" stroke="#0a3d7a" stroke-width="2.5"/><circle cx="23" cy="35" r="9" fill="${c}" opacity=".85" stroke="#0a3d7a" stroke-width="2.5"/>
    <circle cx="23" cy="35" r="4" fill="#e3f6ff"/><rect x="36" y="27" width="11" height="16" rx="4" fill="#e3f6ff" stroke="#0a3d7a" stroke-width="2"/><circle cx="42" cy="15" r="2" fill="#0a3d7a"/><circle cx="49" cy="15" r="2" fill="#0a3d7a"/></svg>`;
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
  const hora = (h) => (h === 0 ? '12 am' : h < 12 ? h + ' am' : h === 12 ? '12 pm' : h - 12 + ' pm');

  function calcular() {
    const ini = fromInput($('#inicio').value);
    const h = Math.max(1, Math.min(72, parseInt($('#horas').value, 10) || 0));
    if (!ini || !h) { $('#total').textContent = '—'; return null; }
    const fin = addHours(ini, h);
    const r = precio(ini, fin, zona, A);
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
        const el = $('#libres'); el.classList.remove('hidden');
        el.textContent = disp.libres > 0 ? `${disp.libres} ${disp.libres === 1 ? 'lavadora libre' : 'lavadoras libres'} ahora` : 'Todas alquiladas ahora · reserva para más tarde';
      }
    } catch { /* se quedan los precios guardados */ }
  }
  cargar();
})();
