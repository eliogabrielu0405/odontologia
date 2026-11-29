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
    $('#heroTxt').textContent = `${money(A.tarifa)} la hora · mínimo ${A.min_horas} horas · todos los días, las 24 horas.`;
    const link = A.whatsapp ? wa(A.whatsapp, `Hola ${A.nombre}, quiero información sobre el alquiler de lavadoras.`) : '#reservar';
    $('#waTop').href = link; $('#waFab').href = link;
    const t = A.tasa_bs;
    $('#avisos').innerHTML =
      (A.cerrado ? `<div class="aviso cerrado">⛔ En este momento no estamos tomando reservas. Escríbenos por WhatsApp para más información.</div>` : '') +
      (A.aviso ? `<div class="aviso">📢 ${esc(A.aviso)}</div>` : '');
    $('#precios').innerHTML = `
      <div class="precio"><span>Por hora</span><b>${money(A.tarifa)}</b><span>${bs(A.tarifa, t)}</span></div>
      <div class="precio"><span>Mínimo ${A.min_horas} horas</span><b>${money(A.tarifa * A.min_horas)}</b><span>${bs(A.tarifa * A.min_horas, t)}</span></div>
      <div class="precio"><span>Noche en San Fernando</span><b>${money(A.tarifa_noche_sf)}<small style="font-size:14px">/h</small></b><span>de ${hora(A.noche_ini)} a ${hora(A.noche_fin)}</span></div>
      <div class="precio"><span>Noche en Biruaca</span><b style="font-size:19px;padding:4px 0">A convenir</b><span>lo acordamos contigo</span></div>`;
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
    if (!marcas.some((m) => m.marca === marca)) marca = 'Cualquiera';
    const chip = (m, extra = '', lleno = false) => `<button type="button" class="${m === marca ? 'on' : ''} ${lleno ? 'lleno' : ''}" data-m="${esc(m)}">${esc(m)}${extra}</button>`;
    $('#marcas').innerHTML = chip('Cualquiera') + marcas.map((m) => m.libres === undefined ? chip(m.marca)
      : chip(m.marca, `<small>${m.libres > 0 ? m.libres + (m.libres === 1 ? ' libre' : ' libres') : 'ocupadas ahora'}</small>`, m.libres === 0)).join('');
  }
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
