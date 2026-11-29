/* CopoExpress · panel de administración.
   Lavadoras, clientes, alquileres, solicitudes de la página, ventas, cuentas por cobrar y por pagar, caja,
   ajustes de la página y equipo. Los datos viven en Supabase y se actualizan en tiempo real entre teléfonos. */
(() => {
  const { sb, esc, num, money, bs, toInput, fromInput, today, addHours, fdt, fd, precio, wa, telIntl, toast, copiar, logo } = CX;
  const $ = (s) => document.querySelector(s);
  const TABLAS = {
    lavadoras: 'cx_lavadoras', clientes: 'cx_clientes', solicitudes: 'cx_solicitudes', alquileres: 'cx_alquileres',
    ventas: 'cx_ventas', cobros: 'cx_cobros', cxp: 'cx_cxp', pagos_cxp: 'cx_pagos_cxp', movimientos: 'cx_movimientos',
  };
  const S = { ajustes: { ...CX.AJUSTES }, miembros: [] };
  Object.keys(TABLAS).forEach((k) => (S[k] = []));
  let ROL = null, USER = null;
  const esDueno = () => ROL === 'dueno';
  const METODOS = ['Efectivo $', 'Pago Móvil', 'Transferencia', 'Efectivo Bs', 'Zelle', 'Binance', 'Otro'];

  $('#logo').innerHTML = logo(34);

  /* ================= Utilidades de datos ================= */
  const byId = (k, id) => S[k].find((x) => x.id === id);
  const cli = (id) => byId('clientes', id) || { nombre: '(cliente borrado)', telefono: '' };
  const lav = (id) => byId('lavadoras', id) || { numero: '?', marca: '' };
  const lavName = (l) => `N° ${l.numero}${l.marca ? ' ' + l.marca : ''}`;
  const cobrado = (id) => S.cobros.filter((p) => p.ref_id === id).reduce((a, p) => a + +p.monto, 0);
  const totalAlq = (a) => num(+a.total + +(a.cargo || 0));
  const saldoAlq = (a) => num(totalAlq(a) - cobrado(a.id));
  const saldoVen = (v) => num(+v.monto - cobrado(v.id));
  const saldoCxp = (c) => num(+c.monto - S.pagos_cxp.filter((p) => p.cxp_id === c.id).reduce((a, p) => a + +p.monto, 0));
  const activo = (l) => S.alquileres.find((a) => a.lavadora_id === l.id && !a.devuelto);
  const libres = () => S.lavadoras.filter((l) => l.estado !== 'taller' && !activo(l));
  const nuevas = () => S.solicitudes.filter((s) => s.estado === 'nueva');

  function deudas() {
    const m = {};
    S.alquileres.forEach((a) => {
      const s = saldoAlq(a);
      if (s > 0.009) (m[a.cliente_id] ??= []).push({ tipo: 'alquiler', ref: a, saldo: s, fecha: a.inicio,
        desc: `Alquiler ${lavName(lav(a.lavadora_id))}${+a.cargo > 0 ? ` + cargo (${a.cargo_desc || 'extra'})` : ''}` });
    });
    S.ventas.forEach((v) => {
      const s = saldoVen(v);
      if (s > 0.009) (m[v.cliente_id] ??= []).push({ tipo: 'venta', ref: v, saldo: s, fecha: v.fecha, desc: v.descripcion });
    });
    return m;
  }
  const deudaCliente = (id) => (deudas()[id] || []).reduce((a, x) => a + x.saldo, 0);

  function caja() {
    const L = [];
    S.cobros.forEach((p) => {
      const r = p.tipo === 'alquiler' ? byId('alquileres', p.ref_id) : byId('ventas', p.ref_id);
      L.push({ id: p.id, src: 'cobros', tipo: 'ingreso', fecha: p.fecha, monto: +p.monto, cat: p.tipo === 'alquiler' ? 'Alquiler' : 'Venta',
        desc: [r ? cli(r.cliente_id).nombre : '', p.metodo].filter(Boolean).join(' · ') });
    });
    S.pagos_cxp.forEach((p) => {
      const c = byId('cxp', p.cxp_id);
      L.push({ id: p.id, src: 'pagos_cxp', tipo: 'egreso', fecha: p.fecha, monto: +p.monto, cat: 'Pago a proveedor', desc: c ? `${c.proveedor} · ${c.concepto}` : '' });
    });
    S.movimientos.forEach((m) => L.push({ id: m.id, src: 'movimientos', tipo: m.tipo, fecha: m.fecha, monto: +m.monto, cat: m.categoria || 'Otro', desc: m.descripcion }));
    return L.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  }

  function mensajeError(e) {
    const m = String(e?.message || e || '');
    if (e?.code === '23505' && /una_activa/.test(m)) return 'Esa lavadora ya está alquilada.';
    if (e?.code === '23505' && /numero/.test(m)) return 'Ya existe una lavadora con ese número.';
    if (e?.code === '23503') return 'No se puede borrar: tiene alquileres, ventas o cobros asociados.';
    if (e?.code === '42501' || /row-level security|permission/i.test(m)) return 'No tienes permiso para esto (solo el dueño).';
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sin conexión. Revisa tu internet e intenta de nuevo.';
    return m || 'Algo salió mal';
  }

  /* ================= Supabase: cargar, guardar, tiempo real ================= */
  async function todos(tabla) {
    const out = [];
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await sb.from(tabla).select('*').order('creado', { ascending: true }).range(desde, desde + 999);
      if (error) throw error;
      out.push(...data);
      if (data.length < 1000) return out;
    }
  }
  async function cargarTodo() {
    const ks = Object.keys(TABLAS);
    const [aj, mi, ...res] = await Promise.all([
      sb.from('cx_ajustes').select('*').eq('id', 1).maybeSingle(),
      sb.from('cx_miembros').select('*').order('creado'),
      ...ks.map((k) => todos(TABLAS[k])),
    ]);
    if (aj.data) S.ajustes = normAjustes(aj.data);
    S.miembros = mi.data || [];
    ks.forEach((k, i) => (S[k] = res[i]));
  }
  const normAjustes = (a) => ({ ...S.ajustes, ...a, tarifa: +a.tarifa, tarifa_noche_sf: +a.tarifa_noche_sf, tasa_bs: +a.tasa_bs });

  function aplicar(k, row, borrar = false) {
    const i = S[k].findIndex((x) => x.id === row.id);
    if (borrar) { if (i >= 0) S[k].splice(i, 1); return; }
    if (i >= 0) S[k][i] = row; else S[k].push(row);
  }
  async function guardar(k, obj) {
    const t = TABLAS[k];
    const nuevo = !obj.id;
    const datos = { ...obj };
    if (nuevo) datos.id = crypto.randomUUID();
    const q = nuevo ? sb.from(t).insert(datos) : sb.from(t).update(datos).eq('id', datos.id);
    const { data, error } = await q.select().single();
    if (error) throw error;
    aplicar(k, data);
    return data;
  }
  async function borrar(k, id) {
    const { error } = await sb.from(TABLAS[k]).delete().eq('id', id);
    if (error) throw error;
    aplicar(k, { id }, true);
    if (k === 'alquileres' || k === 'ventas') S.cobros = S.cobros.filter((p) => p.ref_id !== id);
    if (k === 'cxp') S.pagos_cxp = S.pagos_cxp.filter((p) => p.cxp_id !== id);
  }
  /** Ejecuta una acción mostrando el error si falla. Devuelve false si falló. */
  async function intentar(fn, ok) {
    try { await fn(); if (ok) toast(ok); render(); return true; } catch (e) { console.error(e); toast(mensajeError(e), 'err'); return false; }
  }

  let canal;
  function suscribir() {
    canal = sb.channel('copoexpress');
    Object.entries(TABLAS).forEach(([k, t]) => {
      canal.on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => {
        if (p.eventType === 'DELETE') aplicar(k, p.old, true); else aplicar(k, p.new);
        if (k === 'solicitudes' && p.eventType === 'INSERT') { toast(`📲 Nueva solicitud de ${p.new.nombre}`); avisar(p.new); }
        pronto();
      });
    });
    canal.on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'cx_ajustes' }, (p) => { S.ajustes = normAjustes(p.new); pronto(); });
    canal.subscribe((st) => $('#dot').classList.toggle('on', st === 'SUBSCRIBED'));
    // Al volver a la app después de un rato, se recarga todo por si se perdió algún cambio.
    let oculto = 0;
    document.addEventListener('visibilitychange', async () => {
      if (document.hidden) { oculto = Date.now(); return; }
      if (oculto && Date.now() - oculto > 60e3) { try { await cargarTodo(); render(); } catch { /* sin conexión */ } }
    });
  }
  function avisar(s) {
    try {
      if ('Notification' in window && Notification.permission === 'granted' && document.hidden)
        new Notification('Nueva reserva · CopoExpress', { body: `${s.nombre} · ${s.zona} · ${s.horas} h`, icon: '../icon.svg' });
    } catch { /* sin notificaciones */ }
  }
  let renderTimer, pendiente = false;
  function pronto() { clearTimeout(renderTimer); renderTimer = setTimeout(render, 120); }
  document.addEventListener('focusout', () => { if (pendiente) setTimeout(render, 50); });

  /* ================= Acceso ================= */
  async function iniciar() {
    if (!sb) {
      $('#app').innerHTML = `<div class="auth card"><div class="brand">${logo(56)}<b>CopoExpress</b></div>
        <p>El panel todavía no está conectado a la base de datos.</p><p class="mu">Completa <code>web/js/config.js</code> con la URL y la clave pública de Supabase (ver README).</p></div>`;
      return;
    }
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return pantallaLogin();
    USER = session.user;
    const { data: rol, error } = await sb.rpc('cx_mi_rol');
    if (error) { toast(mensajeError(error), 'err'); return pantallaLogin(); }
    if (!rol) return pantallaCodigo();
    ROL = rol;
    $('#app').innerHTML = '<div class="empty">Cargando datos…</div>';
    try { await cargarTodo(); } catch (e) { toast(mensajeError(e), 'err'); }
    $('#hdr').classList.remove('hidden'); $('#nav').classList.remove('hidden');
    suscribir();
    render();
  }

  function pantallaLogin(modo = 'entrar') {
    $('#hdr').classList.add('hidden'); $('#nav').classList.add('hidden');
    const crear = modo === 'crear';
    $('#app').innerHTML = `<div class="auth"><div class="brand">${logo(60)}<b>CopoExpress</b><span class="mu">Panel de administración</span></div>
      <form class="card" id="fAuth">
        <div class="seg"><button type="button" class="${crear ? '' : 'on'}" data-modo="entrar">Entrar</button><button type="button" class="${crear ? 'on' : ''}" data-modo="crear">Crear cuenta con código</button></div>
        ${crear ? `<label>Tu nombre</label><input name="nombre" required autocomplete="name">` : ''}
        <label>Correo</label><input name="email" type="email" required autocomplete="email">
        <label>Contraseña</label><input name="password" type="password" required minlength="8" autocomplete="${crear ? 'new-password' : 'current-password'}">
        ${crear ? `<label>Código</label><input name="codigo" required autocomplete="off" placeholder="El que te dio el dueño">` : ''}
        <button class="btn full" style="margin-top:16px">${crear ? 'Crear cuenta' : 'Entrar'}</button>
      </form><p class="mu" style="text-align:center"><a href="../">Ver la página de clientes</a></p></div>`;
    document.querySelectorAll('[data-modo]').forEach((b) => (b.onclick = () => pantallaLogin(b.dataset.modo)));
    $('#fAuth').onsubmit = async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      const btn = e.target.querySelector('.btn'); btn.disabled = true;
      try {
        if (crear) {
          const { error } = await sb.functions.invoke('copoexpress-api', { body: { accion: 'registrar', ...d } });
          if (error) {
            let info = {};
            try { info = await error.context.json(); } catch { /* sin detalle */ }
            if (info.codigo !== 'existe') throw new Error(info.error || 'No se pudo crear la cuenta');
          }
        }
        const { error: e2 } = await sb.auth.signInWithPassword({ email: d.email.trim(), password: d.password });
        if (e2) throw new Error(/invalid/i.test(e2.message) ? 'Correo o contraseña incorrectos' : e2.message);
        if (crear) { const { error: e3 } = await sb.rpc('cx_unirse', { p_codigo: d.codigo, p_nombre: d.nombre }); if (e3) throw e3; }
        iniciar();
      } catch (err) { toast(mensajeError(err), 'err'); btn.disabled = false; }
    };
  }

  function pantallaCodigo() {
    $('#app').innerHTML = `<div class="auth"><div class="brand">${logo(60)}<b>CopoExpress</b></div>
      <form class="card" id="fCod"><p>Tu cuenta (${esc(USER.email)}) todavía no es parte del equipo. Escribe el código que te dio el dueño.</p>
      <label>Tu nombre</label><input name="nombre" required value="${esc(USER.user_metadata?.nombre || '')}">
      <label>Código</label><input name="codigo" required autocomplete="off">
      <button class="btn full" style="margin-top:16px">Unirme</button>
      <button type="button" class="btn sec full" style="margin-top:8px" id="salir">Salir</button></form></div>`;
    $('#salir').onclick = () => sb.auth.signOut().then(() => location.reload());
    $('#fCod').onsubmit = async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      const { error } = await sb.rpc('cx_unirse', { p_codigo: d.codigo, p_nombre: d.nombre });
      if (error) return toast(mensajeError(error), 'err');
      iniciar();
    };
  }

  /* ================= Navegación ================= */
  const TABS = [['inicio', '🏠', 'Inicio'], ['alq', '🧺', 'Alquileres'], ['cobrar', '💰', 'Por cobrar'], ['caja', '📒', 'Caja'], ['mas', '☰', 'Más']];
  let tab = 'inicio';
  const sub = { alq: 'activos', caja: 'mes', mes: today().slice(0, 7), mas: 'lavadoras', buscar: '' };
  window.go = (t) => { tab = t; render(true); scrollTo(0, 0); };
  window.subTab = (k, v) => { sub[k] = v; render(true); };

  function render(forzar = false) {
    if (!ROL) return;
    // Si alguien está escribiendo en la pantalla, se espera a que termine para no borrarle lo que escribe.
    const act = document.activeElement;
    if (!forzar && act && act.closest && act.closest('#app') && /INPUT|TEXTAREA|SELECT/.test(act.tagName)) { pendiente = true; return; }
    pendiente = false;
    const n = nuevas().length;
    $('#hNombre').textContent = S.ajustes.nombre || 'CopoExpress';
    const yo = S.miembros.find((m) => m.user_id === USER.id);
    $('#hSub').textContent = `${yo?.nombre || USER.email} · ${esDueno() ? 'Dueño' : 'Empleado'}`;
    $('#nav').innerHTML = TABS.map(([k, i, t]) => `<button class="${tab === k ? 'on' : ''}" onclick="go('${k}')"><b>${i}</b>${t}${k === 'inicio' && n ? `<span class="badge">${n}</span>` : ''}</button>`).join('');
    $('#app').innerHTML = V[tab]();
  }

  const V = {};
  V.inicio = () => {
    const act = S.alquileres.filter((a) => !a.devuelto);
    const d = deudas();
    const porCobrar = Object.values(d).flat().reduce((a, x) => a + x.saldo, 0);
    const porPagar = S.cxp.reduce((a, c) => a + Math.max(0, saldoCxp(c)), 0);
    const mes = today().slice(0, 7);
    const cj = caja().filter((x) => (x.fecha || '').startsWith(mes));
    const ing = cj.filter((x) => x.tipo === 'ingreso').reduce((a, x) => a + x.monto, 0);
    const eg = cj.filter((x) => x.tipo === 'egreso').reduce((a, x) => a + x.monto, 0);
    const venc = act.filter((a) => new Date(a.fin) < new Date());
    const sol = nuevas().sort((a, b) => a.inicio.localeCompare(b.inicio));
    return `<div class="kpis">
      <div class="kpi"><span class="mu">Lavadoras afuera</span><b>${act.length}</b><span class="mu">${libres().length} libres de ${S.lavadoras.length}</span></div>
      <div class="kpi"><span class="mu">Por cobrar</span><b class="bad">${money(porCobrar)}</b><span class="mu">${Object.keys(d).length} clientes</span></div>
      <div class="kpi"><span class="mu">Ganancia del mes</span><b class="${ing - eg >= 0 ? 'ok' : 'bad'}">${money(ing - eg)}</b><span class="mu">+${money(ing)} / −${money(eg)}</span></div>
      <div class="kpi"><span class="mu">Por pagar</span><b>${money(porPagar)}</b><span class="mu">a proveedores</span></div></div>
    <div class="two"><button class="btn" onclick="fAlq()">+ Alquiler</button><button class="btn sec" onclick="fVenta()">+ Venta / combo</button></div>
    ${!S.lavadoras.length ? `<div class="hint" style="margin-top:12px">👋 Empieza registrando tus lavadoras en <b>Más → Lavadoras</b> (número y marca)${esDueno() ? ' y tu WhatsApp en <b>Más → Página web</b>' : ''}.</div>` : ''}
    ${esDueno() && !S.ajustes.whatsapp ? `<div class="hint warn" style="margin-top:10px">⚠ La página de clientes no tiene número de WhatsApp. Ponlo en <b>Más → Página web</b>.</div>` : ''}
    ${sol.length ? `<h2>📲 Reservas desde la página (${sol.length})</h2>` + sol.map(cardSol).join('') : ''}
    ${venc.length ? `<h2 class="bad">⏰ Ya debían devolverse (${venc.length})</h2>` + venc.map(cardAlq).join('') : ''}
    <h2>Alquileres en curso</h2>${act.filter((a) => !venc.includes(a)).sort((a, b) => a.fin.localeCompare(b.fin)).map(cardAlq).join('') || '<div class="empty">No hay más lavadoras afuera</div>'}
    <p class="mu" style="text-align:center;margin-top:18px">Página de clientes: <a href="../" target="_blank">abrir</a> · <a href="#" onclick="copiarLink();return false">copiar enlace</a></p>`;
  };
  window.copiarLink = () => copiar(new URL('../', location.href).href);

  function cardSol(s) {
    const fin = addHours(s.inicio, s.horas);
    return `<div class="card sol"><div class="row"><div class="grow"><b>${esc(s.nombre)}</b> <span class="tag">${esc(s.zona)}</span>${s.marca ? ` <span class="tag ok">🧺 ${esc(s.marca)}</span>` : ''}<br>
      <span class="mu">${fdt(s.inicio)} → ${fdt(fin)} · ${s.horas} h</span>${s.direccion ? `<br><span class="mu">📍 ${esc(s.direccion)}</span>` : ''}${s.nota ? `<br><span class="mu">📝 ${esc(s.nota)}</span>` : ''}</div>
      <div class="amount"><b>${s.total_estimado != null ? money(s.total_estimado) : '—'}</b><br><span class="mu">estimado</span></div></div>
      <div class="acts"><a class="btn sm sec" href="${wa(s.telefono)}" target="_blank" rel="noopener">WhatsApp</a>
      <button class="btn sm sec" onclick="descartarSol('${s.id}')">Descartar</button><button class="btn sm" onclick="aceptarSol('${s.id}')">Aceptar y asignar lavadora</button></div></div>`;
  }
  window.descartarSol = (id) => { if (confirm('¿Descartar esta solicitud?')) intentar(() => guardar('solicitudes', { id, estado: 'descartada' }), 'Solicitud descartada'); };
  window.aceptarSol = (id) => {
    const s = byId('solicitudes', id);
    const c = S.clientes.find((x) => x.telefono && telIntl(x.telefono) === telIntl(s.telefono));
    // Si pidió una marca, se propone una lavadora libre de esa marca.
    const quiere = (s.marca || '').toLowerCase();
    const lavSug = quiere && quiere !== 'cualquiera' ? libres().find((l) => (l.marca || '').toLowerCase() === quiere) : null;
    if (quiere && quiere !== 'cualquiera' && !lavSug) toast(`No hay ${s.marca} libre ahora: elige otra o avísale al cliente`, 'err');
    fAlq(null, { solicitud: s, cliente_id: c?.id, lavadora_id: lavSug?.id, nNombre: s.nombre, nTel: s.telefono, zona: s.zona, direccion: s.direccion || c?.direccion || '',
      inicio: s.inicio, fin: addHours(s.inicio, s.horas).toISOString(), notas: s.nota });
  };

  function cardAlq(a) {
    const l = lav(a.lavadora_id), c = cli(a.cliente_id), s = saldoAlq(a);
    const venc = !a.devuelto && new Date(a.fin) < new Date();
    return `<div class="card"><div class="row"><div class="grow"><b class="cli" onclick="verCliente('${a.cliente_id}')">${esc(c.nombre)}</b> <span class="tag">${esc(lavName(l))}</span><br>
      <span class="mu">${esc(a.zona || '')} · ${fdt(a.inicio)} → ${a.devuelto ? 'devuelta ' + fdt(a.devuelto_en) : `<span class="${venc ? 'bad' : ''}">${fdt(a.fin)}</span>`}</span>
      ${a.direccion ? `<br><span class="mu">📍 ${esc(a.direccion)}</span>` : ''}${a.notas ? `<br><span class="mu">📝 ${esc(a.notas)}</span>` : ''}
      ${a.obs ? `<br><span class="bad">⚠ ${esc(a.obs)}</span>` : ''}</div>
      <div class="amount"><b>${money(totalAlq(a))}</b>${+a.cargo > 0 ? `<br><span class="mu">incl. cargo ${money(a.cargo)}</span>` : ''}<br>${s > 0.009 ? `<span class="tag bad">debe ${money(s)}</span>` : '<span class="tag ok">pagado</span>'}</div></div>
      <div class="acts">${c.telefono ? `<a class="btn sm sec" href="${wa(c.telefono, resumenAlq(a))}" target="_blank" rel="noopener">📲 Resumen</a>` : ''}
      <button class="btn sm sec" onclick="fAlq('${a.id}')">Editar</button>
      ${s > 0.009 ? `<button class="btn sm sec" onclick="fCobro('alquiler','${a.id}')">Cobrar</button>` : ''}
      ${!a.devuelto ? `<button class="btn sm" onclick="fDevolver('${a.id}')">Recibir lavadora</button>` : ''}</div></div>`;
  }
  function resumenAlq(a) {
    const l = lav(a.lavadora_id), c = cli(a.cliente_id), pag = cobrado(a.id), s = saldoAlq(a);
    return [`Hola ${c.nombre}, te escribimos de ${S.ajustes.nombre} 🫧`, '',
      `Lavadora: ${lavName(l)}`, `Desde: ${fdt(a.inicio)}`, `${a.devuelto ? 'Devuelta' : 'Hasta'}: ${fdt(a.devuelto ? a.devuelto_en : a.fin)}`,
      `Alquiler: ${money(a.total)}`, +a.cargo > 0 ? `Cargo: ${money(a.cargo)} (${a.cargo_desc || 'extra'})` : '',
      pag > 0 ? `Pagado: ${money(pag)}` : '', s > 0.009 ? `Saldo pendiente: ${money(s)}${S.ajustes.tasa_bs ? ' (' + bs(s, S.ajustes.tasa_bs) + ')' : ''}` : '✅ Todo pagado', '', '¡Gracias por preferirnos!']
      .filter((x, i, arr) => x !== '' || arr[i - 1] !== '').join('\n');
  }

  V.alq = () => {
    const f = sub.alq, q = sub.buscar.trim().toLowerCase();
    let L = S.alquileres.filter((a) => (f === 'activos' ? !a.devuelto : a.devuelto));
    if (q) L = L.filter((a) => `${cli(a.cliente_id).nombre} ${lavName(lav(a.lavadora_id))} ${a.zona}`.toLowerCase().includes(q));
    L.sort((a, b) => (f === 'activos' ? a.fin.localeCompare(b.fin) : b.inicio.localeCompare(a.inicio)));
    const mas = L.length > 80;
    return `<button class="btn full" onclick="fAlq()">+ Nuevo alquiler</button>
    <div class="seg" style="margin-top:10px">${[['activos', `En curso (${S.alquileres.filter((a) => !a.devuelto).length})`], ['hist', 'Historial']].map(([k, t]) => `<button class="${f === k ? 'on' : ''}" onclick="subTab('alq','${k}')">${t}</button>`).join('')}</div>
    <input class="search" placeholder="Buscar por cliente o lavadora…" value="${esc(sub.buscar)}" oninput="sub_buscar(this.value)">
    <div id="lista">${L.slice(0, 80).map(cardAlq).join('') || '<div class="empty">Nada por aquí</div>'}${mas ? `<p class="mu" style="text-align:center">Mostrando 80 de ${L.length}. Usa el buscador.</p>` : ''}</div>`;
  };
  window.sub_buscar = (v) => { sub.buscar = v; const html = V.alq(); const tmp = document.createElement('div'); tmp.innerHTML = html; $('#lista').innerHTML = tmp.querySelector('#lista').innerHTML; };

  V.cobrar = () => {
    const d = deudas();
    const ids = Object.keys(d).sort((a, b) => d[b].reduce((s, x) => s + x.saldo, 0) - d[a].reduce((s, x) => s + x.saldo, 0));
    const tot = Object.values(d).flat().reduce((a, x) => a + x.saldo, 0);
    return `<div class="card row"><span>Total por cobrar</span><b class="bad">${money(tot)}</b></div>
    ${ids.map((id) => {
      const c = cli(id), items = d[id], s = items.reduce((a, x) => a + x.saldo, 0);
      const txt = `Hola ${c.nombre}, te escribimos de ${S.ajustes.nombre} 🫧. Te recordamos tu saldo pendiente:\n\n${items.map((x) => `• ${x.desc}: ${money(x.saldo)}`).join('\n')}\n\nTotal: ${money(s)}${S.ajustes.tasa_bs ? ' (' + bs(s, S.ajustes.tasa_bs) + ')' : ''}\n\n¡Gracias!`;
      return `<div class="card"><div class="row"><div class="grow"><b class="cli" onclick="verCliente('${id}')">${esc(c.nombre)}</b>${c.telefono ? `<br><a class="mu" href="${wa(c.telefono, txt)}" target="_blank" rel="noopener">📲 Recordar por WhatsApp</a>` : ''}</div><b class="bad">${money(s)}</b></div>
      ${items.map((x) => `<div class="row line"><div class="grow">${esc(x.desc)}<br><span class="mu">${fd((x.fecha || '').slice(0, 10))}</span></div>
        <span>${money(x.saldo)}</span><button class="btn sm sec" onclick="fCobro('${x.tipo}','${x.ref.id}')">Cobrar</button></div>`).join('')}</div>`;
    }).join('') || '<div class="empty">🎉 Nadie debe nada</div>'}`;
  };

  V.caja = () => {
    const f = sub.caja;
    let L = caja();
    if (f === 'mes') L = L.filter((x) => (x.fecha || '').startsWith(sub.mes));
    if (f === 'hoy') L = L.filter((x) => x.fecha === today());
    const ing = L.filter((x) => x.tipo === 'ingreso').reduce((a, x) => a + x.monto, 0);
    const eg = L.filter((x) => x.tipo === 'egreso').reduce((a, x) => a + x.monto, 0);
    const cats = {};
    L.forEach((x) => { const k = (x.tipo === 'ingreso' ? '+ ' : '− ') + x.cat; cats[k] = (cats[k] || 0) + x.monto; });
    return `<div class="two"><button class="btn" onclick="fMov('ingreso')">+ Ingreso</button><button class="btn sec" onclick="fMov('egreso')">+ Gasto</button></div>
    <div class="seg" style="margin-top:10px">${[['hoy', 'Hoy'], ['mes', 'Mes'], ['todo', 'Todo']].map(([k, t]) => `<button class="${f === k ? 'on' : ''}" onclick="subTab('caja','${k}')">${t}</button>`).join('')}
      ${f === 'mes' ? `<input type="month" value="${sub.mes}" style="width:auto;padding:5px 8px" onchange="subTab('mes',this.value)">` : ''}</div>
    <div class="kpis"><div class="kpi"><span class="mu">Ingresos</span><b class="ok">${money(ing)}</b></div><div class="kpi"><span class="mu">Egresos</span><b class="bad">${money(eg)}</b></div></div>
    <div class="card"><div class="row"><b>Balance</b><b class="${ing - eg >= 0 ? 'ok' : 'bad'}">${money(ing - eg)}</b></div>
      ${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="row line"><span class="mu">${esc(k)}</span><span>${money(v)}</span></div>`).join('')}</div>
    <p class="mu">Los cobros de alquileres y ventas entran solos como ingreso; los pagos a proveedores salen solos como egreso. <a href="#" onclick="csvCaja();return false">Descargar en Excel (CSV)</a></p>
    ${L.slice(0, 150).map((x) => `<div class="card row"><div class="grow"><b>${esc(x.cat)}</b><br><span class="mu">${fd(x.fecha)} · ${esc(x.desc)}</span></div>
      <b class="${x.tipo === 'ingreso' ? 'ok' : 'bad'}">${x.tipo === 'ingreso' ? '+' : '−'}${money(x.monto)}</b>
      ${esDueno() ? `<button class="btn sm sec" aria-label="Eliminar" onclick="borrarMov('${x.src}','${x.id}')">✕</button>` : ''}</div>`).join('') || '<div class="empty">Sin movimientos</div>'}`;
  };
  window.borrarMov = (k, id) => { if (confirm('¿Eliminar este movimiento?')) intentar(() => borrar(k, id), 'Eliminado'); };
  window.csvCaja = () => {
    let L = caja();
    if (sub.caja === 'mes') L = L.filter((x) => (x.fecha || '').startsWith(sub.mes));
    if (sub.caja === 'hoy') L = L.filter((x) => x.fecha === today());
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '﻿Fecha;Tipo;Categoría;Detalle;Monto\n' + L.map((x) => [x.fecha, x.tipo, x.cat, x.desc, String(x.monto).replace('.', ',')].map(q).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `copoexpress-caja-${sub.caja === 'mes' ? sub.mes : sub.caja === 'hoy' ? today() : 'todo'}.csv`;
    a.click();
  };

  V.mas = () => {
    const segs = [['lavadoras', 'Lavadoras'], ['clientes', 'Clientes'], ['ventas', 'Ventas'], ['cxp', 'Por pagar'], ['solicitudes', 'Reservas'], ['pagina', 'Página web'], ['tarifas', 'Tarifas'], ['equipo', 'Equipo']];
    return `<div class="seg">${segs.map(([k, t]) => `<button class="${sub.mas === k ? 'on' : ''}" onclick="subTab('mas','${k}')">${t}</button>`).join('')}</div>` + M[sub.mas]();
  };
  const M = {};
  M.lavadoras = () => `<button class="btn full" onclick="fLav()">+ Agregar lavadora</button><p></p>` +
    [...S.lavadoras].sort((a, b) => a.numero.localeCompare(b.numero, 'es', { numeric: true })).map((l) => {
      const a = activo(l);
      return `<div class="card row"><div class="grow"><b>${esc(lavName(l))}</b><br><span class="mu">${a ? `Con ${esc(cli(a.cliente_id).nombre)} hasta ${fdt(a.fin)}` : l.estado === 'taller' ? 'En reparación' : 'Disponible'}${l.nota ? ' · ' + esc(l.nota) : ''}</span></div>
      <span class="tag ${a ? 'bad' : l.estado === 'taller' ? 'warn' : 'ok'}">${a ? 'alquilada' : l.estado === 'taller' ? 'taller' : 'libre'}</span>
      <button class="btn sm sec" onclick="fLav('${l.id}')">Editar</button></div>`;
    }).join('');
  M.clientes = () => `<button class="btn full" onclick="fCli()">+ Agregar cliente</button>
    <input class="search" style="margin-top:10px" placeholder="Buscar cliente…" value="${esc(sub.buscarCli || '')}" oninput="sub.buscarCli=this.value;document.querySelectorAll('[data-nombre]').forEach(e=>e.classList.toggle('hidden',!e.dataset.nombre.includes(this.value.toLowerCase())))">` +
    [...S.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((c) => {
      const s = deudaCliente(c.id), n = S.alquileres.filter((a) => a.cliente_id === c.id).length;
      const q = (sub.buscarCli || '').toLowerCase();
      return `<div class="card row cli ${q && !(c.nombre + ' ' + c.telefono).toLowerCase().includes(q) ? 'hidden' : ''}" data-nombre="${esc((c.nombre + ' ' + c.telefono).toLowerCase())}" onclick="verCliente('${c.id}')">
        <div class="grow"><b>${esc(c.nombre)}</b><br><span class="mu">${esc([c.telefono, c.zona].filter(Boolean).join(' · '))} · ${n} alquiler${n === 1 ? '' : 'es'}</span></div>
        ${s > 0 ? `<span class="tag bad">debe ${money(s)}</span>` : ''}</div>`;
    }).join('');
  M.ventas = () => `<button class="btn full" onclick="fVenta()">+ Nueva venta (combo de alimentos, pescado…)</button><p></p>` +
    [...S.ventas].sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 150).map((v) => {
      const s = saldoVen(v);
      return `<div class="card row"><div class="grow"><b>${esc(v.descripcion)}</b><br><span class="mu">${esc(cli(v.cliente_id).nombre)} · ${fd(v.fecha)}</span></div>
      <div class="amount">${money(v.monto)}<br>${s > 0.009 ? `<span class="tag bad">debe ${money(s)}</span>` : '<span class="tag ok">pagado</span>'}</div>
      ${s > 0.009 ? `<button class="btn sm" onclick="fCobro('venta','${v.id}')">Cobrar</button>` : ''}<button class="btn sm sec" aria-label="Editar" onclick="fVenta('${v.id}')">✎</button></div>`;
    }).join('');
  M.cxp = () => {
    const tot = S.cxp.reduce((a, c) => a + Math.max(0, saldoCxp(c)), 0);
    return `<button class="btn full" onclick="fCxp()">+ Nueva deuda (lo que nosotros debemos)</button>
    <div class="card row" style="margin-top:10px"><span>Total por pagar</span><b>${money(tot)}</b></div>` +
      [...S.cxp].sort((a, b) => saldoCxp(b) - saldoCxp(a) || b.fecha.localeCompare(a.fecha)).map((c) => {
        const s = saldoCxp(c), vencida = s > 0.009 && c.vence && c.vence < today();
        return `<div class="card row"><div class="grow"><b>${esc(c.proveedor)}</b><br><span class="mu">${esc(c.concepto)} · ${fd(c.fecha)}${c.vence ? ` · <span class="${vencida ? 'bad' : ''}">vence ${fd(c.vence)}</span>` : ''}</span></div>
        <div class="amount">${money(c.monto)}<br>${s > 0.009 ? `<span class="tag bad">falta ${money(s)}</span>` : '<span class="tag ok">pagado</span>'}</div>
        ${s > 0.009 ? `<button class="btn sm" onclick="fPagoCxp('${c.id}')">Pagar</button>` : ''}
        ${esDueno() ? `<button class="btn sm sec" aria-label="Eliminar" onclick="if(confirm('¿Eliminar esta deuda y sus pagos?'))intentarBorrar('cxp','${c.id}')">✕</button>` : ''}</div>`;
      }).join('');
  };
  window.intentarBorrar = (k, id) => intentar(() => borrar(k, id), 'Eliminado');
  M.solicitudes = () => {
    const L = [...S.solicitudes].sort((a, b) => b.creado.localeCompare(a.creado)).slice(0, 100);
    return `<p class="mu">Reservas que los clientes enviaron desde la página.</p>` + (L.map((s) => s.estado === 'nueva' ? cardSol(s) :
      `<div class="card row"><div class="grow"><b>${esc(s.nombre)}</b> <span class="mu">${esc(s.telefono)}</span><br><span class="mu">${esc(s.zona)}${s.marca ? ' · ' + esc(s.marca) : ''} · ${fdt(s.inicio)} · ${s.horas} h · recibida ${fdt(s.creado)}</span></div>
       <span class="tag ${s.estado === 'aceptada' ? 'ok' : ''}">${s.estado}</span></div>`).join('') || '<div class="empty">Todavía no llegan reservas</div>');
  };
  M.pagina = () => {
    const a = S.ajustes, ro = esDueno() ? '' : 'disabled';
    const pagosTxt = (a.pagos || []).map((p) => [p.nombre, ...(p.datos || []).map((d) => `${d[0]}: ${d[1]}`)].join('\n')).join('\n\n');
    const ofertasTxt = (a.ofertas || []).map((o) => [o.nombre, o.precio || '', o.descripcion || ''].join(' | ')).join('\n');
    return `${esDueno() ? '' : '<div class="hint">Solo el dueño puede cambiar la página.</div>'}
    <form class="card" id="fPag">
      <label class="row" style="justify-content:flex-start;gap:10px;color:var(--tx)"><input type="checkbox" name="cerrado" style="width:auto" ${a.cerrado ? 'checked' : ''} ${ro}> Pausar reservas (la página avisa que no estamos tomando pedidos)</label>
      <label>Aviso del día (sale arriba en la página)</label><input name="aviso" value="${esc(a.aviso)}" maxlength="200" placeholder="Ej: Hoy tenemos 2 lavadoras libres en Biruaca" ${ro}>
      <div class="two"><div><label>WhatsApp del negocio</label><input name="whatsapp" type="tel" value="${esc(a.whatsapp)}" placeholder="0414 1234567" ${ro}></div>
      <div><label>Tasa Bs por $ ${a.tasa_fecha ? '(' + fd(a.tasa_fecha) + ')' : ''}</label><input name="tasa_bs" type="number" step="0.01" min="0" value="${a.tasa_bs || ''}" placeholder="0 = no mostrar Bs" ${ro}></div></div>
      <div class="two"><div><label>Nombre</label><input name="nombre" value="${esc(a.nombre)}" maxlength="60" ${ro}></div><div><label>Eslogan</label><input name="eslogan" value="${esc(a.eslogan)}" maxlength="80" ${ro}></div></div>
      <label>Condiciones (una por línea)</label><textarea name="condiciones" rows="5" ${ro}>${esc((a.condiciones || []).join('\n'))}</textarea>
      <label>Formas de pago (nombre y debajo “Dato: valor”; deja una línea en blanco entre cada una)</label><textarea name="pagos" rows="7" ${ro}>${esc(pagosTxt)}</textarea>
      <label>Otros productos a la venta (uno por línea: Nombre | precio | descripción)</label><textarea name="ofertas" rows="4" placeholder="Combo de pescado | 10 | 2 kg de pescado fresco" ${ro}>${esc(ofertasTxt)}</textarea>
      ${esDueno() ? '<button class="btn full" style="margin-top:14px">Guardar cambios de la página</button>' : ''}
    </form><p class="mu" style="text-align:center"><a href="../" target="_blank">Ver la página</a></p>`;
  };
  M.tarifas = () => {
    const a = S.ajustes, ro = esDueno() ? '' : 'disabled';
    return `<form class="card" id="fTar"><div class="two">
      <div><label>Precio por hora ($)</label><input name="tarifa" type="number" step="0.01" min="0" value="${a.tarifa}" ${ro}></div>
      <div><label>Hora nocturna en San Fernando ($)</label><input name="tarifa_noche_sf" type="number" step="0.01" min="0" value="${a.tarifa_noche_sf}" ${ro}></div>
      <div><label>La noche empieza (hora 0–23)</label><input name="noche_ini" type="number" min="0" max="23" value="${a.noche_ini}" ${ro}></div>
      <div><label>La noche termina (hora 0–23)</label><input name="noche_fin" type="number" min="0" max="23" value="${a.noche_fin}" ${ro}></div>
      <div><label>Mínimo de horas</label><input name="min_horas" type="number" min="1" max="48" value="${a.min_horas}" ${ro}></div></div>
      <p class="mu">Noche en Biruaca: la app avisa que el precio se acuerda con el cliente y deja cambiar el total.</p>
      ${esDueno() ? '<button class="btn full">Guardar tarifas</button>' : ''}</form>`;
  };
  M.equipo = () => `${S.miembros.map((m) => `<div class="card row"><div class="grow"><b>${esc(m.nombre || m.email)}</b><br><span class="mu">${esc(m.email)}</span></div>
      <span class="tag">${m.rol === 'dueno' ? 'Dueño' : 'Empleado'}</span>
      ${esDueno() && m.user_id !== USER.id ? `<button class="btn sm sec" onclick="quitarMiembro('${m.user_id}')">Quitar</button>` : ''}</div>`).join('')}
    ${esDueno() ? `<div class="card"><b>Invitar a alguien</b><p class="mu">Genera un código y envíaselo. Con él crea su cuenta en este panel. Vale 7 días y sirve una sola vez.</p>
      <div class="two"><button class="btn" onclick="invitar('empleado')">Código de empleado</button><button class="btn sec" onclick="invitar('dueno')">Código de dueño</button></div>
      <p class="mu" style="margin-bottom:0">El empleado registra alquileres, cobros y ventas. Solo el dueño borra registros y cambia la página, las tarifas y el equipo.</p></div>` : ''}
    <div class="card row"><div class="grow"><b>Avisos de reservas nuevas</b><br><span class="mu">Recibe una notificación en este teléfono mientras el panel esté abierto.</span></div><button class="btn sm sec" onclick="pedirAvisos()">Activar</button></div>
    <button class="btn sec full" onclick="salir()">Cerrar sesión (${esc(USER.email)})</button>`;
  window.salir = () => { if (confirm('¿Cerrar sesión?')) sb.auth.signOut().then(() => location.reload()); };
  window.pedirAvisos = async () => {
    if (!('Notification' in window)) return toast('Este navegador no permite avisos', 'err');
    const p = await Notification.requestPermission();
    toast(p === 'granted' ? 'Avisos activados' : 'No se activaron los avisos');
  };
  window.quitarMiembro = (uid) => {
    if (!confirm('¿Quitar a esta persona del equipo? Ya no podrá entrar al panel.')) return;
    intentar(async () => { const { error } = await sb.from('cx_miembros').delete().eq('user_id', uid); if (error) throw error; S.miembros = S.miembros.filter((m) => m.user_id !== uid); }, 'Quitado del equipo');
  };
  window.invitar = async (rol) => {
    const { data, error } = await sb.rpc('cx_invitar', { p_rol: rol });
    if (error) return toast(mensajeError(error), 'err');
    const link = new URL('./', location.href).href;
    const txt = `Te invito al panel de ${S.ajustes.nombre}.\n\n1. Entra a ${link}\n2. Toca "Crear cuenta con código"\n3. Usa este código: ${data}\n\nVale 7 días.`;
    modal('Código de invitación', `<p style="font-size:30px;font-weight:800;letter-spacing:3px;text-align:center;margin:10px 0">${esc(data)}</p>
      <p class="mu">Para: ${rol === 'dueno' ? 'otro dueño' : 'un empleado'}. Vale 7 días, una sola vez.</p>
      <div class="two"><button type="button" class="btn sec" onclick="CX.copiar(${esc(JSON.stringify(txt))})">Copiar mensaje</button>
      <a class="btn wa" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Enviar por WhatsApp</a></div>`, null, '', 'Listo');
  };

  // Formularios de Página web y Tarifas (se guardan en cx_ajustes).
  document.addEventListener('submit', (e) => {
    if (e.target.id !== 'fPag' && e.target.id !== 'fTar') return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    let cambios;
    if (e.target.id === 'fTar') {
      cambios = { tarifa: +d.tarifa, tarifa_noche_sf: +d.tarifa_noche_sf, noche_ini: +d.noche_ini, noche_fin: +d.noche_fin, min_horas: +d.min_horas };
    } else {
      const pagos = d.pagos.split(/\n\s*\n/).map((b) => b.split('\n').map((x) => x.trim()).filter(Boolean)).filter((b) => b.length)
        .map(([nombre, ...rest]) => ({ nombre, datos: rest.map((x) => { const i = x.indexOf(':'); return i > 0 ? [x.slice(0, i).trim(), x.slice(i + 1).trim()] : ['', x]; }) }));
      const ofertas = d.ofertas.split('\n').map((x) => x.split('|').map((y) => y.trim())).filter((x) => x[0])
        .map(([nombre, precio, descripcion]) => ({ nombre, precio: +String(precio || '').replace(',', '.') || 0, descripcion: descripcion || '', activo: true }));
      const tasa = +d.tasa_bs || 0;
      cambios = { cerrado: !!d.cerrado, aviso: d.aviso.trim(), whatsapp: d.whatsapp.trim(), nombre: d.nombre.trim() || 'CopoExpress', eslogan: d.eslogan.trim(),
        condiciones: d.condiciones.split('\n').map((x) => x.trim()).filter(Boolean), pagos, ofertas, tasa_bs: tasa,
        tasa_fecha: tasa !== +S.ajustes.tasa_bs ? today() : S.ajustes.tasa_fecha };
    }
    cambios.actualizado = new Date().toISOString();
    document.activeElement?.blur();
    intentar(async () => {
      const { data, error } = await sb.from('cx_ajustes').update(cambios).eq('id', 1).select().single();
      if (error) throw error;
      S.ajustes = normAjustes(data);
    }, 'Guardado ✓');
  });

  /* ================= Formularios (modal) ================= */
  let onSubmit = null;
  function modal(title, html, fn, extra = '', okTxt = 'Guardar') {
    const f = $('#frm');
    f.innerHTML = `<h3>${title}</h3>${html}<div class="acts">${extra}<button type="button" class="btn sec" onclick="cerrarModal()">${fn ? 'Cancelar' : 'Cerrar'}</button>${fn ? `<button class="btn" id="btnOk">${okTxt}</button>` : ''}</div>`;
    onSubmit = fn;
    if (!$('#dlg').open) $('#dlg').showModal();
    f.scrollTop = 0;
  }
  window.cerrarModal = () => $('#dlg').close();
  $('#frm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!onSubmit) return;
    const d = Object.fromEntries(new FormData(e.target));
    const btn = $('#btnOk'); if (btn) btn.disabled = true;
    try {
      const r = await onSubmit(d);
      if (r === false) { if (btn) btn.disabled = false; return; }
      $('#dlg').close(); render();
    } catch (err) { console.error(err); toast(mensajeError(err), 'err'); if (btn) btn.disabled = false; }
  });
  $('#dlg').addEventListener('close', () => { if (pendiente) render(); });

  const opt = (v, t, sel) => `<option value="${esc(v)}" ${String(v) === String(sel ?? '') ? 'selected' : ''}>${esc(t)}</option>`;
  const metodoSel = (name = 'metodo') => `<select name="${name}">${METODOS.map((m) => opt(m, m)).join('')}</select>`;
  const cliSelect = (sel, pre = {}) => `<select name="cliente_id" required><option value="">— Elegir —</option>${[...S.clientes].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((c) => opt(c.id, c.nombre + (c.telefono ? ' · ' + c.telefono : ''), sel)).join('')}<option value="__new" ${sel === '__new' ? 'selected' : ''}>+ Cliente nuevo…</option></select>
    <div id="newCli" ${sel === '__new' ? '' : 'hidden'}><div class="two" style="margin-top:6px"><input name="nNombre" placeholder="Nombre" value="${esc(pre.nNombre || '')}"><input name="nTel" type="tel" placeholder="Teléfono" value="${esc(pre.nTel || '')}"></div></div>`;
  function hookCli() { const s = $('#frm [name=cliente_id]'); s.onchange = () => { $('#newCli').hidden = s.value !== '__new'; }; }
  async function resolverCliente(d) {
    if (d.cliente_id !== '__new') { if (!d.cliente_id) { toast('Elige el cliente', 'err'); return null; } return d.cliente_id; }
    if (!d.nNombre?.trim()) { toast('Escribe el nombre del cliente', 'err'); return null; }
    const c = await guardar('clientes', { nombre: d.nNombre.trim(), telefono: (d.nTel || '').trim(), zona: d.zona || '', direccion: d.direccion || '' });
    return c.id;
  }
  async function cobrar(tipo, ref_id, monto, metodo, fecha = today()) {
    if (+monto > 0) await guardar('cobros', { tipo, ref_id, monto: num(monto), metodo, fecha });
  }

  window.fAlq = (id, pre = {}) => {
    const a = id ? byId('alquileres', id) : { inicio: new Date().toISOString(), zona: 'San Fernando', ...pre };
    if (!S.lavadoras.length) { toast('Primero agrega tus lavadoras', 'err'); sub.mas = 'lavadoras'; go('mas'); return; }
    const opciones = S.lavadoras.filter((l) => l.id === a.lavadora_id || (l.estado !== 'taller' && !activo(l)))
      .sort((x, y) => x.numero.localeCompare(y.numero, 'es', { numeric: true }));
    if (!a.fin) a.fin = addHours(a.inicio, S.ajustes.min_horas).toISOString();
    const selCli = a.cliente_id || (pre.nNombre ? '__new' : '');
    modal(id ? 'Editar alquiler' : pre.solicitud ? 'Aceptar reserva' : 'Nuevo alquiler', `
      <label>Cliente</label>${cliSelect(selCli, pre)}
      <div class="two"><div><label>Lavadora</label><select name="lavadora_id" required>${opciones.map((l) => opt(l.id, lavName(l), a.lavadora_id)).join('') || '<option value="">No hay lavadoras libres</option>'}</select></div>
      <div><label>Zona</label><select name="zona">${CX.ZONAS.map((z) => opt(z, z, a.zona)).join('')}</select></div></div>
      <label>Dirección / referencia</label><input name="direccion" value="${esc(a.direccion || '')}" maxlength="200">
      <div class="two"><div><label>Desde</label><input type="datetime-local" name="inicio" value="${toInput(a.inicio)}" required></div>
      <div><label>Hasta</label><input type="datetime-local" name="fin" value="${toInput(a.fin)}" required></div></div>
      <div id="calc" class="hint" style="margin-top:8px"></div>
      <div class="two"><div><label>Total a cobrar ($)</label><input type="number" step="0.01" min="0" name="total" value="${a.total ?? ''}" required></div>
      <div><label>Pagó ahora ($)</label><input type="number" step="0.01" min="0" name="pago" placeholder="0"></div></div>
      <label>Forma de pago</label>${metodoSel()}
      <label>Notas</label><input name="notas" value="${esc(a.notas || '')}" maxlength="300" placeholder="Ej: se fue la luz, se reprograma">`,
    async (d) => {
      if (!d.lavadora_id) { toast('Elige una lavadora', 'err'); return false; }
      if (!(new Date(d.fin) > new Date(d.inicio))) { toast('La hora de devolución debe ser después de la entrega', 'err'); return false; }
      const cid = await resolverCliente(d); if (!cid) return false;
      const row = await guardar('alquileres', { ...(id ? { id } : {}), cliente_id: cid, lavadora_id: d.lavadora_id, zona: d.zona, direccion: d.direccion.trim(),
        inicio: fromInput(d.inicio), fin: fromInput(d.fin), total: num(d.total), notas: d.notas.trim(), ...(pre.solicitud ? { solicitud_id: pre.solicitud.id } : {}) });
      await cobrar('alquiler', row.id, d.pago, d.metodo);
      if (pre.solicitud) await guardar('solicitudes', { id: pre.solicitud.id, estado: 'aceptada', alquiler_id: row.id });
      toast(id ? 'Alquiler actualizado' : 'Alquiler registrado ✓');
    }, id && esDueno() ? `<button type="button" class="btn sec" style="margin-right:auto" onclick="borrarAlq('${id}')">Eliminar</button>` : '');
    hookCli();
    const f = $('#frm');
    const upd = (forzar) => {
      const r = precio(fromInput(f.inicio.value), fromInput(f.fin.value), f.zona.value, S.ajustes);
      $('#calc').innerHTML = r ? `⏱ ${r.horas} h cobradas (${r.dia} de día${r.noche ? `, ${r.noche} de noche` : ''}) → sugerido <b>${money(r.total)}</b>` +
        (r.minimo ? `<br>Se cobra el mínimo de ${S.ajustes.min_horas} horas.` : '') + (r.acordar ? '<br>⚠ Noche en Biruaca: el precio se acuerda con el cliente. Ajusta el total.' : '') : 'Indica las horas';
      if (r && (forzar || f.total.value === '')) f.total.value = r.total;
    };
    ['inicio', 'fin', 'zona'].forEach((n) => f[n].addEventListener('change', () => upd(true)));
    upd(false);
  };
  window.borrarAlq = (id) => { if (confirm('¿Eliminar este alquiler y sus cobros?')) { cerrarModal(); intentar(() => borrar('alquileres', id), 'Alquiler eliminado'); } };

  window.fDevolver = (id) => {
    const a = byId('alquileres', id);
    const ahora = new Date().toISOString();
    const r = precio(a.inicio, ahora, a.zona, S.ajustes);
    const extra = r && r.total > +a.total + 0.009;
    modal(`Recibir ${esc(lavName(lav(a.lavadora_id)))}`, `<p class="mu">${esc(cli(a.cliente_id).nombre)} · desde ${fdt(a.inicio)} · acordado hasta ${fdt(a.fin)}</p>
      <label>Devuelta el</label><input type="datetime-local" name="en" value="${toInput(ahora)}">
      ${extra ? `<div class="hint warn" style="margin-top:8px">Se quedó más tiempo: por horas serían <b>${money(r.total)}</b> (se acordó ${money(a.total)}).
        <label class="row" style="justify-content:flex-start;gap:8px;color:var(--tx);margin:6px 0 0"><input type="checkbox" name="ajustar" style="width:auto"> Cobrar las horas extra</label></div>` : ''}
      <label>¿Cómo llegó? ¿Falta algo?</label><input name="obs" maxlength="300" placeholder="Ej: sin la manguera de desagüe">
      <div class="two"><div><label>Cargo extra ($)</label><input type="number" step="0.01" min="0" name="cargo" placeholder="0"></div>
      <div><label>Pagó ahora ($)</label><input type="number" step="0.01" min="0" name="pago" placeholder="0"></div></div>
      <label>Forma de pago</label>${metodoSel()}
      <p class="mu">Saldo pendiente antes de esto: ${money(saldoAlq(a))}</p>`,
    async (d) => {
      const en = fromInput(d.en) || ahora;
      const cambios = { id, devuelto: true, devuelto_en: en, obs: d.obs.trim() };
      if (d.ajustar) cambios.total = precio(a.inicio, en, a.zona, S.ajustes).total;
      if (+d.cargo > 0) { cambios.cargo = num(+(a.cargo || 0) + +d.cargo); cambios.cargo_desc = [a.cargo_desc, d.obs.trim() || 'cargo extra'].filter(Boolean).join('; '); }
      await guardar('alquileres', cambios);
      await cobrar('alquiler', id, d.pago, d.metodo);
      const s = saldoAlq(byId('alquileres', id));
      toast(s > 0.009 ? `Lavadora recibida · queda debiendo ${money(s)}` : 'Lavadora recibida ✓');
    }, '', 'Recibir');
  };

  window.fCobro = (tipo, id) => {
    const r = tipo === 'alquiler' ? byId('alquileres', id) : byId('ventas', id);
    const s = tipo === 'alquiler' ? saldoAlq(r) : saldoVen(r);
    modal('Registrar cobro', `<p>${esc(cli(r.cliente_id).nombre)} debe <b>${money(s)}</b>${S.ajustes.tasa_bs ? ` <span class="mu">(${bs(s, S.ajustes.tasa_bs)})</span>` : ''}<br><span class="mu">${esc(tipo === 'alquiler' ? 'Alquiler ' + lavName(lav(r.lavadora_id)) : r.descripcion)}</span></p>
      <div class="two"><div><label>Monto ($)</label><input type="number" step="0.01" min="0.01" name="monto" value="${s.toFixed(2)}" required></div>
      <div><label>Fecha</label><input type="date" name="fecha" value="${today()}"></div></div>
      <label>Forma de pago</label>${metodoSel()}`,
    async (d) => {
      if (!(+d.monto > 0)) { toast('Escribe el monto', 'err'); return false; }
      if (+d.monto > s + 0.009 && !confirm(`El monto es mayor que la deuda (${money(s)}). ¿Registrarlo igual?`)) return false;
      await cobrar(tipo, id, d.monto, d.metodo, d.fecha || today());
      toast('Cobro registrado ✓');
    });
  };

  window.verCliente = (id) => {
    const c = byId('clientes', id); if (!c) return;
    const alqs = S.alquileres.filter((a) => a.cliente_id === id).sort((a, b) => b.inicio.localeCompare(a.inicio));
    const vens = S.ventas.filter((v) => v.cliente_id === id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const refs = new Set([...alqs.map((a) => a.id), ...vens.map((v) => v.id)]);
    const pagos = S.cobros.filter((p) => refs.has(p.ref_id)).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const s = deudaCliente(id);
    modal(esc(c.nombre), `<p class="mu" style="margin-top:0">${esc([c.telefono, c.zona, c.direccion].filter(Boolean).join(' · '))}${c.nota ? '<br>📝 ' + esc(c.nota) : ''}</p>
      <div class="row card" style="margin:0 0 8px"><span>Saldo</span><b class="${s > 0 ? 'bad' : 'ok'}">${s > 0 ? 'debe ' + money(s) : 'al día'}</b></div>
      <b>Alquileres (${alqs.length})</b>${alqs.slice(0, 20).map((a) => `<div class="row line"><div class="grow">${esc(lavName(lav(a.lavadora_id)))} · ${fdt(a.inicio)}${a.obs ? `<br><span class="bad">⚠ ${esc(a.obs)}</span>` : ''}</div><span>${money(totalAlq(a))}</span></div>`).join('') || '<p class="mu">—</p>'}
      ${vens.length ? `<p></p><b>Ventas (${vens.length})</b>` + vens.slice(0, 20).map((v) => `<div class="row line"><div class="grow">${esc(v.descripcion)} · ${fd(v.fecha)}</div><span>${money(v.monto)}</span></div>`).join('') : ''}
      ${pagos.length ? `<p></p><b>Pagos (${pagos.length})</b>` + pagos.slice(0, 20).map((p) => `<div class="row line"><div class="grow">${fd(p.fecha)} · ${esc(p.metodo)}</div><span class="ok">${money(p.monto)}</span></div>`).join('') : ''}`,
    null, `${c.telefono ? `<a class="btn sec" href="${wa(c.telefono)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button type="button" class="btn sec" onclick="fCli('${id}')">Editar</button>`);
  };

  window.fLav = (id) => {
    const l = id ? byId('lavadoras', id) : { estado: 'ok' };
    const usada = id && S.alquileres.some((a) => a.lavadora_id === id);
    modal(id ? 'Editar lavadora' : 'Nueva lavadora', `<div class="two"><div><label>Número</label><input name="numero" value="${esc(l.numero || '')}" required maxlength="10" inputmode="numeric"></div>
      <div><label>Marca</label><input name="marca" value="${esc(l.marca || '')}" list="marcas" maxlength="40" required></div></div>
      <datalist id="marcas">${['Haier', 'Midea', 'Samsung', 'LG', 'Whirlpool', 'Premium', 'Daewoo', 'Frigilux', 'Oster', 'Electrolux'].map((m) => `<option value="${m}">`).join('')}</datalist>
      <label>Estado</label><select name="estado">${opt('ok', 'Operativa', l.estado)}${opt('taller', 'En reparación', l.estado)}</select>
      <label>Nota</label><input name="nota" value="${esc(l.nota || '')}" maxlength="200" placeholder="Ej: manguera nueva">`,
    async (d) => {
      if (!d.numero.trim()) { toast('Escribe el número', 'err'); return false; }
      await guardar('lavadoras', { ...(id ? { id } : {}), numero: d.numero.trim(), marca: d.marca.trim(), estado: d.estado, nota: d.nota.trim() });
      toast('Lavadora guardada ✓');
    }, id && esDueno() && !usada ? `<button type="button" class="btn sec" style="margin-right:auto" onclick="if(confirm('¿Eliminar lavadora?')){cerrarModal();intentarBorrar('lavadoras','${id}')}">Eliminar</button>` : '');
  };

  window.fCli = (id) => {
    const c = id ? byId('clientes', id) : {};
    const usado = id && (S.alquileres.some((a) => a.cliente_id === id) || S.ventas.some((v) => v.cliente_id === id));
    modal(id ? 'Editar cliente' : 'Nuevo cliente', `<label>Nombre</label><input name="nombre" value="${esc(c.nombre || '')}" required maxlength="80">
      <div class="two"><div><label>Teléfono / WhatsApp</label><input name="telefono" type="tel" value="${esc(c.telefono || '')}" maxlength="30"></div>
      <div><label>Zona</label><select name="zona">${CX.ZONAS.map((z) => opt(z, z, c.zona)).join('')}</select></div></div>
      <label>Dirección</label><input name="direccion" value="${esc(c.direccion || '')}" maxlength="200">
      <label>Nota</label><input name="nota" value="${esc(c.nota || '')}" maxlength="300" placeholder="Ej: buen cliente, paga puntual">`,
    async (d) => {
      if (!d.nombre.trim()) { toast('Escribe el nombre', 'err'); return false; }
      await guardar('clientes', { ...(id ? { id } : {}), nombre: d.nombre.trim(), telefono: d.telefono.trim(), zona: d.zona, direccion: d.direccion.trim(), nota: d.nota.trim() });
      toast('Cliente guardado ✓');
    }, id && esDueno() && !usado ? `<button type="button" class="btn sec" style="margin-right:auto" onclick="if(confirm('¿Eliminar cliente?')){cerrarModal();intentarBorrar('clientes','${id}')}">Eliminar</button>` : '');
  };

  window.fVenta = (id) => {
    const v = id ? byId('ventas', id) : { fecha: today() };
    modal(id ? 'Editar venta' : 'Nueva venta', `<label>Cliente</label>${cliSelect(v.cliente_id)}
      <label>¿Qué se vendió?</label><input name="descripcion" value="${esc(v.descripcion || '')}" placeholder="Ej: Combo de pescado" required maxlength="200">
      <div class="two"><div><label>Monto ($)</label><input type="number" step="0.01" min="0" name="monto" value="${v.monto ?? ''}" required></div>
      <div><label>Fecha</label><input type="date" name="fecha" value="${v.fecha}"></div></div>
      ${id ? '' : `<div class="two"><div><label>Pagó ahora ($)</label><input type="number" step="0.01" min="0" name="pago" placeholder="0 = a crédito"></div><div><label>Forma de pago</label>${metodoSel()}</div></div>`}`,
    async (d) => {
      if (!d.descripcion.trim() || !(+d.monto >= 0) || d.monto === '') { toast('Completa qué se vendió y el monto', 'err'); return false; }
      const cid = await resolverCliente(d); if (!cid) return false;
      const row = await guardar('ventas', { ...(id ? { id } : {}), cliente_id: cid, descripcion: d.descripcion.trim(), monto: num(d.monto), fecha: d.fecha || today() });
      if (!id) await cobrar('venta', row.id, d.pago, d.metodo, row.fecha);
      toast(!id && !(+d.pago > 0) ? 'Venta a crédito registrada ✓' : 'Venta guardada ✓');
    }, id && esDueno() ? `<button type="button" class="btn sec" style="margin-right:auto" onclick="if(confirm('¿Eliminar venta y sus cobros?')){cerrarModal();intentarBorrar('ventas','${id}')}">Eliminar</button>` : '');
    hookCli();
  };

  window.fCxp = () => modal('Nueva cuenta por pagar', `<label>¿A quién le debemos?</label><input name="proveedor" required maxlength="80">
      <label>Concepto</label><input name="concepto" placeholder="Ej: repuestos, compra de pescado" maxlength="200">
      <div class="two"><div><label>Monto ($)</label><input type="number" step="0.01" min="0" name="monto" required></div><div><label>Fecha</label><input type="date" name="fecha" value="${today()}"></div></div>
      <label>Vence (opcional)</label><input type="date" name="vence">`,
    async (d) => {
      if (!d.proveedor.trim() || !(+d.monto > 0)) { toast('Completa a quién y el monto', 'err'); return false; }
      await guardar('cxp', { proveedor: d.proveedor.trim(), concepto: d.concepto.trim(), monto: num(d.monto), fecha: d.fecha || today(), vence: d.vence || null });
      toast('Deuda registrada ✓');
    });
  window.fPagoCxp = (id) => {
    const c = byId('cxp', id), s = saldoCxp(c);
    modal('Pagar a ' + esc(c.proveedor), `<p>${esc(c.concepto)} · falta <b>${money(s)}</b></p>
      <div class="two"><div><label>Monto ($)</label><input type="number" step="0.01" min="0.01" name="monto" value="${s.toFixed(2)}"></div>
      <div><label>Fecha</label><input type="date" name="fecha" value="${today()}"></div></div>`,
    async (d) => {
      if (!(+d.monto > 0)) { toast('Escribe el monto', 'err'); return false; }
      await guardar('pagos_cxp', { cxp_id: id, monto: num(d.monto), fecha: d.fecha || today() });
      toast('Pago registrado ✓');
    });
  };
  window.fMov = (tipo) => {
    const cats = tipo === 'ingreso' ? ['Venta de contado', 'Otro ingreso'] : ['Transporte / gasolina', 'Reparación de lavadora', 'Repuestos', 'Compra de mercancía', 'Pago de personal', 'Servicios', 'Otro gasto'];
    modal(tipo === 'ingreso' ? 'Nuevo ingreso' : 'Nuevo gasto', `<label>Categoría</label><select name="categoria">${cats.map((c) => opt(c, c)).join('')}</select>
      <label>Detalle</label><input name="descripcion" maxlength="200">
      <div class="two"><div><label>Monto ($)</label><input type="number" step="0.01" min="0.01" name="monto" required></div><div><label>Fecha</label><input type="date" name="fecha" value="${today()}"></div></div>`,
    async (d) => {
      if (!(+d.monto > 0)) { toast('Escribe el monto', 'err'); return false; }
      await guardar('movimientos', { tipo, categoria: d.categoria, descripcion: d.descripcion.trim(), monto: num(d.monto), fecha: d.fecha || today() });
      toast('Guardado ✓');
    });
  };

  window.sub = sub;
  if (sb) sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT') location.reload(); });
  iniciar();
})();
