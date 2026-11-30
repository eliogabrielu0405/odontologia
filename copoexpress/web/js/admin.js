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
    render(true);
  }

  // Acceso solo con contraseña: por dentro se usa una cuenta fija del panel (Supabase pide un correo).
  const CORREO_PANEL = 'panel@copoexpress.app';
  function pantallaLogin(modo = 'entrar') {
    $('#hdr').classList.add('hidden'); $('#nav').classList.add('hidden');
    const crear = modo === 'crear';
    $('#app').innerHTML = `<div class="auth"><div class="brand">${logo(64)}<b>CopoExpress</b><span class="mu">Panel de administración</span></div>
      <form class="card" id="fAuth">
        ${crear ? `<p style="margin-top:0"><b>Primera vez</b><br><span class="mu">Escribe el código de dueño y elige la contraseña del panel.</span></p>
          <label>Código de dueño</label><input name="codigo" required autocomplete="off" placeholder="COPO-…">` : ''}
        <label>${crear ? 'Nueva contraseña' : 'Contraseña'}</label><input name="password" type="password" required minlength="8" autocomplete="${crear ? 'new-password' : 'current-password'}" ${crear ? '' : 'autofocus'}>
        ${crear ? `<label>Repite la contraseña</label><input name="password2" type="password" required minlength="8" autocomplete="new-password">` : ''}
        <button class="btn ink full" style="margin-top:16px">${crear ? 'Crear contraseña y entrar' : 'Entrar'}</button>
        <p class="mu" style="text-align:center;margin:12px 0 0"><a href="#" data-modo="${crear ? 'entrar' : 'crear'}">${crear ? 'Ya tengo contraseña' : 'Primera vez: crear la contraseña con el código'}</a></p>
      </form><p class="mu" style="text-align:center"><a href="../">Ver la página de clientes</a></p></div>`;
    document.querySelectorAll('[data-modo]').forEach((b) => (b.onclick = (ev) => { ev.preventDefault(); pantallaLogin(b.dataset.modo); }));
    $('#fAuth').onsubmit = async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      if (d.password.length < 8) return toast('La contraseña debe tener al menos 8 caracteres', 'err');
      if (crear && d.password !== d.password2) return toast('Las contraseñas no coinciden', 'err');
      const btn = e.target.querySelector('.btn'); btn.disabled = true;
      try {
        if (crear) {
          const { error } = await sb.functions.invoke('copoexpress-api', { body: { accion: 'registrar', email: CORREO_PANEL, password: d.password, nombre: 'Dueño', codigo: d.codigo } });
          if (error) {
            let info = {};
            try { info = await error.context.json(); } catch { /* sin detalle */ }
            if (info.codigo === 'existe') throw new Error('El panel ya tiene contraseña. Entra con ella.');
            throw new Error(info.error || 'No se pudo crear la contraseña');
          }
        }
        const { error: e2 } = await sb.auth.signInWithPassword({ email: CORREO_PANEL, password: d.password });
        if (e2) throw new Error(/invalid/i.test(e2.message) ? 'Contraseña incorrecta' : e2.message);
        if (crear) { const { error: e3 } = await sb.rpc('cx_unirse', { p_codigo: d.codigo, p_nombre: 'Dueño' }); if (e3) throw e3; }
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
  const ico = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICON = {
    inicio: ico('<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'),
    alq: ico('<path d="M8 3h8l1 4H7z"/><rect x="4" y="7" width="16" height="14" rx="3"/><circle cx="12" cy="14" r="3.5"/>'),
    lav: ico('<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M4 8h16"/><circle cx="12" cy="14.5" r="3.5"/><path d="M8 5.5h.01M11 5.5h.01"/>'),
    cobrar: ico('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.8 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.5 0-2.7-.6-3.2-1.7M12 6.5v11"/>'),
    caja: ico('<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'),
    mas: ico('<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'),
  };
  const TABS = [['inicio', 'Inicio'], ['alq', 'Alquileres'], ['lav', 'Lavadoras'], ['cobrar', 'Por cobrar'], ['caja', 'Caja'], ['mas', 'Más']];
  let tab = 'inicio';
  const sub = { alq: 'activos', caja: 'mes', mes: today().slice(0, 7), mas: 'clientes', buscar: '', dia: today(), marca: 'todas', act: 'todo' };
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
    $('#hSub').textContent = esDueno() ? 'Panel del dueño' : 'Panel';
    const venc = S.alquileres.filter((a) => !a.devuelto && new Date(a.fin) < new Date()).length;
    $('#nav').innerHTML = `<div class="logo">${logo(40)}</div>` + TABS.map(([k, t]) => `<button class="${tab === k ? 'on' : ''}" onclick="go('${k}')" aria-label="${t}" title="${t}">${ICON[k]}<span class="tip">${t}</span>${k === 'inicio' && n ? `<span class="badge">${n}</span>` : ''}${k === 'alq' && venc ? `<span class="badge">${venc}</span>` : ''}</button>`).join('');
    $('#app').innerHTML = V[tab]();
    if (forzar) contar();
  }
  // Los números grandes suben desde 0 al entrar a una pantalla.
  function contar() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('[data-count]').forEach((el) => {
      const fin = +el.dataset.count, din = el.hasAttribute('data-money'), t0 = performance.now();
      const paso = (t) => { const p = Math.min(1, (t - t0) / 700), v = fin * (1 - Math.pow(1 - p, 3)); el.textContent = din ? money(v) : Math.round(v); if (p < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    });
  }

  const V = {};
  // Dibujo de una lavadora de doble tina con el color de su marca.
  const PALETA = ['#6d5df5', '#f472b6', '#22c55e', '#f59e0b', '#06b6d4', '#ef4444', '#8b5cf6', '#14b8a6'];
  const colorMarca = (m) => { let h = 0; for (const c of String(m || '').toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PALETA[h % PALETA.length]; };
  const lavArt = (c, cara = true) => `<svg viewBox="0 0 120 112" aria-hidden="true"><rect x="10" y="26" width="100" height="78" rx="16" fill="#fff" stroke="#1b1a4b" stroke-width="3.5"/>
    <rect x="10" y="18" width="100" height="20" rx="9" fill="${c}" stroke="#1b1a4b" stroke-width="3.5"/><circle cx="84" cy="28" r="4" fill="#fff" stroke="#1b1a4b" stroke-width="2.5"/><circle cx="98" cy="28" r="4" fill="#fff" stroke="#1b1a4b" stroke-width="2.5"/>
    <rect x="20" y="48" width="48" height="46" rx="12" fill="${c}22" stroke="#1b1a4b" stroke-width="3"/><circle cx="44" cy="71" r="14" fill="${c}" opacity=".85"/><circle cx="44" cy="71" r="6" fill="#fff"/>
    <rect x="76" y="48" width="26" height="46" rx="10" fill="#f4f3ff" stroke="#1b1a4b" stroke-width="3"/>${cara ? '<circle cx="85" cy="64" r="2.6" fill="#1b1a4b"/><circle cx="94" cy="64" r="2.6" fill="#1b1a4b"/><path d="M84 73 Q89.5 79 95 73" stroke="#1b1a4b" stroke-width="2.6" fill="none" stroke-linecap="round"/>' : ''}
    <circle cx="30" cy="12" r="7" fill="#fff" stroke="#1b1a4b" stroke-width="2.5"/><circle cx="42" cy="8" r="5" fill="#fff" stroke="#1b1a4b" stroke-width="2.5"/></svg>`;
  const iniciales = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const fechaLocal = (v) => toInput(v).slice(0, 10);
  window.verDia = (d) => { sub.dia = d; render(true); };
  window.verAct = (k) => { sub.act = k; render(true); };

  V.inicio = () => {
    const act = S.alquileres.filter((a) => !a.devuelto);
    const d = deudas();
    const porCobrar = Object.values(d).flat().reduce((a, x) => a + x.saldo, 0);
    const porPagar = S.cxp.reduce((a, c) => a + Math.max(0, saldoCxp(c)), 0);
    const cj = caja();
    const hoy = today(), mes = hoy.slice(0, 7);
    const ingHoy = cj.filter((x) => x.fecha === hoy && x.tipo === 'ingreso').reduce((a, x) => a + x.monto, 0);
    const delMes = cj.filter((x) => (x.fecha || '').startsWith(mes));
    const ing = delMes.filter((x) => x.tipo === 'ingreso').reduce((a, x) => a + x.monto, 0);
    const eg = delMes.filter((x) => x.tipo === 'egreso').reduce((a, x) => a + x.monto, 0);
    const venc = act.filter((a) => new Date(a.fin) < new Date());
    const sol = nuevas().sort((a, b) => a.inicio.localeCompare(b.inicio));
    const tot = S.lavadoras.length, afuera = act.length;
    const semana = afuera >= Math.max(1, tot * 0.6) ? 'gran' : afuera ? 'buena' : 'tranquila';
    // Semana: hoy en el centro
    const dias = [...Array(7)].map((_, i) => { const x = new Date(); x.setDate(x.getDate() + i - 3); return x; });
    const delDia = (f) => S.alquileres.filter((a) => fechaLocal(a.inicio) === f);
    const listaDia = delDia(sub.dia);
    // Últimos 6 meses
    const meses = [...Array(6)].map((_, i) => { const x = new Date(); x.setDate(1); x.setMonth(x.getMonth() - 5 + i); return toInput(x).slice(0, 7); });
    const sumMes = (m, t) => cj.filter((x) => (x.fecha || '').startsWith(m) && x.tipo === t).reduce((a, x) => a + x.monto, 0);
    const maxM = Math.max(1, ...meses.map((m) => Math.max(sumMes(m, 'ingreso'), sumMes(m, 'egreso'))));
    const NOMMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    // Actividad reciente
    const evs = [];
    S.alquileres.forEach((a) => evs.push({ k: 'alq', f: a.creado, i: '🧺', c: '#efedff', t: `${cli(a.cliente_id).nombre} alquiló la ${lavName(lav(a.lavadora_id))}`, m: `${a.zona} · ${money(totalAlq(a))}` }));
    S.alquileres.filter((a) => a.devuelto).forEach((a) => evs.push({ k: 'alq', f: a.devuelto_en, i: a.obs ? '⚠️' : '✅', c: a.obs ? '#fde9dc' : '#dcf5e5', t: `Devolvió la ${lavName(lav(a.lavadora_id))}`, m: a.obs || cli(a.cliente_id).nombre }));
    S.cobros.forEach((p) => { const r = byId(p.tipo === 'alquiler' ? 'alquileres' : 'ventas', p.ref_id); evs.push({ k: 'cob', f: p.creado, i: '💵', c: '#e9f9c8', t: `Cobro de ${money(p.monto)}`, m: `${r ? cli(r.cliente_id).nombre : ''} · ${p.metodo}` }); });
    S.solicitudes.forEach((s) => evs.push({ k: 'res', f: s.creado, i: '📲', c: '#e0f2fe', t: `Reserva de ${s.nombre}`, m: `${s.zona}${s.marca ? ' · ' + s.marca : ''} · ${s.estado}` }));
    S.ventas.forEach((v) => evs.push({ k: 'cob', f: v.creado, i: '🛍️', c: '#fef3c7', t: `Venta: ${v.descripcion}`, m: `${cli(v.cliente_id).nombre} · ${money(v.monto)}` }));
    const evf = evs.filter((e) => e.f && (sub.act === 'todo' || e.k === sub.act)).sort((a, b) => b.f.localeCompare(a.f)).slice(0, 7);
    const deudores = Object.keys(d).map((id) => ({ id, s: d[id].reduce((a, x) => a + x.saldo, 0) })).sort((a, b) => b.s - a.s).slice(0, 5);
    const libresAhora = libres();

    return `<div class="bento">
    <div class="hero c8">
      <h1>Tu negocio está teniendo una <span class="serif">${semana}</span> semana</h1>
      <p><b>${afuera}</b> ${afuera === 1 ? 'lavadora afuera' : 'lavadoras afuera'} y <b>${libresAhora.length}</b> ${libresAhora.length === 1 ? 'libre' : 'libres'}${sol.length ? ` · <b>${sol.length}</b> ${sol.length === 1 ? 'reserva nueva' : 'reservas nuevas'}` : ''}${venc.length ? ` · <b>${venc.length}</b> por recoger` : ''}.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn lime" onclick="fAlq()">+ Nuevo alquiler</button><button class="btn" style="background:#ffffff1f;color:#fff" onclick="fVenta()">+ Venta / combo</button></div>
      <div class="art">${lavArt('#d4f25a')}</div>
    </div>
    <div class="card c4">
      <div class="row"><b>${new Date(sub.dia + 'T12:00').toLocaleDateString('es-VE', { month: 'long', year: 'numeric' }).replace(/^./, (x) => x.toUpperCase())}</b><span class="pill">${listaDia.length} ${listaDia.length === 1 ? 'alquiler' : 'alquileres'}</span></div>
      <div class="cal" style="margin-top:10px">${dias.map((x) => { const f = fechaLocal(x); return `<button class="${f === hoy ? 'hoy' : ''} ${f === sub.dia ? 'sel' : ''}" onclick="verDia('${f}')"><small>${DIAS[x.getDay()]}</small><b>${x.getDate()}</b><i class="${delDia(f).length ? 'si' : ''}"></i></button>`; }).join('')}</div>
      <div style="margin-top:8px">${listaDia.slice(0, 3).map((a) => `<div class="act"><i style="background:${colorMarca(lav(a.lavadora_id).marca)}22">🧺</i><div class="grow"><div class="t">${esc(cli(a.cliente_id).nombre)}</div><div class="m">${esc(lavName(lav(a.lavadora_id)))} · ${fdt(a.inicio).split(', ').pop()}</div></div></div>`).join('') || '<p class="mu" style="margin:6px 0 0">Sin alquileres ese día.</p>'}</div>
    </div>

    ${venc.length ? `<div class="alerta c12"><i>⏰</i><div class="grow"><b>${venc.length} ${venc.length === 1 ? 'lavadora ya debía devolverse' : 'lavadoras ya debían devolverse'}</b><small>${venc.slice(0, 3).map((a) => `${esc(lavName(lav(a.lavadora_id)))} · ${esc(cli(a.cliente_id).nombre)}`).join(' · ')}</small></div><button class="btn lime sm" onclick="go('alq')">Ver</button></div>` : ''}
    ${esDueno() && !S.ajustes.whatsapp ? `<div class="alerta c12"><i>!</i><div class="grow"><b>La página de clientes no tiene WhatsApp</b><small>Sin el número, los clientes no pueden reservar.</small></div><button class="btn lime sm" onclick="sub.mas='pagina';go('mas')">Configurar</button></div>` : ''}
    ${!tot ? `<div class="alerta c12"><i>👋</i><div class="grow"><b>Empieza registrando tus lavadoras</b><small>Número y marca de cada una.</small></div><button class="btn lime sm" onclick="go('lav')">Agregar</button></div>` : ''}

    <div class="kpi c3"><div class="lbl"><i>${ICON.caja}</i>Ingresos de hoy</div><b class="n" data-count="${ingHoy}" data-money>${money(ingHoy)}</b><div class="barra"><div style="width:${Math.min(100, ing ? (ingHoy / ing) * 100 * 4 : 0)}%"></div></div></div>
    <div class="kpi c3"><div class="lbl"><i>${ICON.cobrar}</i>Por cobrar</div><b class="n bad" data-count="${porCobrar}" data-money>${money(porCobrar)}</b><span class="pill bad">${Object.keys(d).length} clientes</span></div>
    <div class="kpi c3"><div class="lbl"><i>${ICON.lav}</i>Lavadoras afuera</div><b class="n" data-count="${afuera}">${afuera}</b><div class="barra"><div style="width:${tot ? (afuera / tot) * 100 : 0}%"></div></div></div>
    <div class="kpi c3"><div class="lbl"><i>${ICON.alq}</i>Por pagar</div><b class="n" data-count="${porPagar}" data-money>${money(porPagar)}</b><span class="pill">a proveedores</span></div>

    <div class="card c5">
      <div class="row"><b>Ganancia del mes</b><span class="pill ${ing - eg >= 0 ? 'ok' : 'bad'}">${money(ing - eg)}</span></div>
      <div class="barras">${meses.map((m) => `<div><span style="height:${(sumMes(m, 'ingreso') / maxM) * 100}%" title="Ingresos ${money(sumMes(m, 'ingreso'))}"></span><small>${NOMMES[+m.slice(5) - 1]}</small></div>`).join('')}</div>
      <p class="mu" style="margin:8px 0 0">Ingresos de los últimos 6 meses · este mes +${money(ing)} / −${money(eg)}</p>
    </div>
    <div class="card c7">
      <div class="row"><b>Lavadoras</b><button class="btn sm sec" onclick="go('lav')">Ver todas</button></div>
      <div style="display:flex;gap:10px;overflow-x:auto;padding:10px 2px 2px">${[...S.lavadoras].sort((a, b) => a.numero.localeCompare(b.numero, 'es', { numeric: true })).slice(0, 8).map((l) => { const a = activo(l); return `<div style="flex:none;width:118px;text-align:center"><div style="background:${colorMarca(l.marca)}1f;border-radius:16px;padding:8px">${lavArt(colorMarca(l.marca), !a)}</div><b style="font-size:13px">N° ${esc(l.numero)} ${esc(l.marca)}</b><br><span class="pill ${a ? 'bad' : l.estado === 'taller' ? '' : 'ok'}">${a ? 'afuera' : l.estado === 'taller' ? 'taller' : 'libre'}</span></div>`; }).join('') || '<p class="mu">Todavía no hay lavadoras.</p>'}</div>
    </div>

    ${sol.length ? `<div class="c12"><h2 style="margin-top:4px">📲 Reservas desde la página (${sol.length})</h2>${sol.map(cardSol).join('')}</div>` : ''}

    <div class="card c5">
      <div class="row"><b>Quién debe</b><button class="btn sm sec" onclick="go('cobrar')">Ver</button></div>
      <div class="avatars" style="margin-top:12px">${deudores.map((x) => `<div class="av" onclick="verCliente('${x.id}')"><em style="background:${colorMarca(cli(x.id).nombre)}">${esc(iniciales(cli(x.id).nombre))}</em>${esc(cli(x.id).nombre.split(' ')[0])}<small>${money(x.s)}</small></div>`).join('') || '<p class="mu">🎉 Nadie debe nada.</p>'}</div>
    </div>
    <div class="card c7">
      <div class="row"><b>Actividad</b></div>
      <div class="seg" style="margin:10px 0 4px">${[['todo', 'Todo'], ['alq', 'Alquileres'], ['cob', 'Cobros'], ['res', 'Reservas']].map(([k, t]) => `<button class="${sub.act === k ? 'on' : ''}" onclick="verAct('${k}')">${t}</button>`).join('')}</div>
      ${evf.map((e) => `<div class="act"><i style="background:${e.c}">${e.i}</i><div class="grow"><div class="t">${esc(e.t)}</div><div class="m">${esc(e.m)}</div></div><span class="mu" style="font-size:11px;white-space:nowrap">${fdt(e.f).split(', ').slice(-1)[0]}</span></div>`).join('') || '<p class="mu">Sin actividad todavía.</p>'}
    </div>

    <div class="c12"><h2>Alquileres en curso</h2>${act.sort((a, b) => a.fin.localeCompare(b.fin)).map(cardAlq).join('') || '<div class="empty">No hay lavadoras afuera</div>'}
    <p class="mu" style="text-align:center;margin-top:18px">Página de clientes: <a href="../" target="_blank">abrir</a> · <a href="#" onclick="copiarLink();return false">copiar enlace</a></p></div>
    </div>`;
  };

  // Lavadoras: cuadrícula con dibujo, estado e interruptor (operativa / en taller).
  V.lav = () => {
    const marcasL = [...new Set(S.lavadoras.map((l) => l.marca || 'Otra'))].sort();
    const q = (sub.buscarLav || '').toLowerCase();
    const L = [...S.lavadoras].filter((l) => (sub.marca === 'todas' || (l.marca || 'Otra') === sub.marca) && (!q || `${l.numero} ${l.marca}`.toLowerCase().includes(q)))
      .sort((a, b) => a.numero.localeCompare(b.numero, 'es', { numeric: true }));
    const venc = S.alquileres.filter((a) => !a.devuelto && new Date(a.fin) < new Date());
    const mes = today().slice(0, 7);
    const usos = (id) => S.alquileres.filter((a) => a.lavadora_id === id && (a.inicio || '').startsWith(mes)).length;
    const maxU = Math.max(1, ...S.lavadoras.map((l) => usos(l.id)));
    return `<div class="row" style="align-items:flex-end;flex-wrap:wrap"><div><h1 class="tt">Lavadoras</h1><p class="sub">${S.lavadoras.length} lavadoras · ${libres().length} libres · ${S.alquileres.filter((a) => !a.devuelto).length} afuera</p></div><button class="btn ink" onclick="fLav()">+ Agregar lavadora</button></div>
    ${venc.length ? `<div class="alerta" style="margin-bottom:12px"><i>⏰</i><div class="grow"><b>${venc.length} ${venc.length === 1 ? 'lavadora debe' : 'lavadoras deben'} recogerse</b><small>${venc.map((a) => `${esc(lavName(lav(a.lavadora_id)))} (${esc(cli(a.cliente_id).nombre)})`).join(' · ')}</small></div><button class="btn lime sm" onclick="go('alq')">Recoger</button></div>` : ''}
    <div class="row" style="flex-wrap:wrap;margin-bottom:12px"><div class="seg" style="margin:0">${['todas', ...marcasL].map((m) => `<button class="${sub.marca === m ? 'on' : ''}" onclick="subTab('marca','${esc(m)}')">${m === 'todas' ? 'Todas' : esc(m)}</button>`).join('')}</div>
      <input class="search" style="max-width:240px;margin:0" placeholder="Buscar número o marca…" value="${esc(sub.buscarLav || '')}" oninput="sub.buscarLav=this.value;document.querySelectorAll('[data-lav]').forEach(e=>e.classList.toggle('hidden',!e.dataset.lav.includes(this.value.toLowerCase())))"></div>
    <div class="lavs">${L.map((l) => {
      const a = activo(l), c = colorMarca(l.marca), u = usos(l.id);
      const estado = a ? `<span class="pill bad">Afuera</span>` : l.estado === 'taller' ? `<span class="pill">En taller</span>` : `<span class="pill lime">Libre</span>`;
      return `<div class="lavc" data-lav="${esc(`${l.numero} ${l.marca}`.toLowerCase())}">
        <div class="img" style="background:radial-gradient(circle at 50% 60%, ${c}33, ${c}12)">${estado}<span class="num">N° ${esc(l.numero)}</span>${lavArt(c, !a)}</div>
        <div class="body"><div class="row"><div class="grow"><b>${esc(l.marca || 'Sin marca')}</b><div class="m">${a ? `Con ${esc(cli(a.cliente_id).nombre)} · hasta ${fdt(a.fin).split(', ').pop()}` : l.nota ? esc(l.nota) : 'Lista para alquilar'}</div></div>
          <button class="sw ${l.estado !== 'taller' ? 'on' : ''}" title="${l.estado !== 'taller' ? 'Operativa' : 'En taller'}" aria-label="Operativa" onclick="toggleTaller('${l.id}')"></button></div>
          <div class="row" style="margin-top:10px"><span class="m">${u} ${u === 1 ? 'alquiler' : 'alquileres'} este mes</span></div>
          <div class="barra" style="margin-top:6px;height:7px"><div style="width:${(u / maxU) * 100}%;background:${c}"></div></div>
          <div class="mini-acts">${a ? `<button class="btn sm lime" onclick="fDevolver('${a.id}')">Recibir</button>` : l.estado !== 'taller' ? `<button class="btn sm ink" onclick="fAlq(null,{lavadora_id:'${l.id}'})">Alquilar</button>` : ''}<button class="btn sm sec" onclick="fLav('${l.id}')">Editar</button></div></div></div>`;
    }).join('') || '<div class="empty">No hay lavadoras con ese filtro</div>'}</div>`;
  };
  window.toggleTaller = (id) => {
    const l = byId('lavadoras', id);
    if (activo(l)) return toast('Está alquilada: recíbela antes de mandarla al taller', 'err');
    intentar(() => guardar('lavadoras', { id, estado: l.estado === 'taller' ? 'ok' : 'taller' }), l.estado === 'taller' ? 'Lavadora operativa ✓' : 'Lavadora en taller');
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
    return `<div class="row" style="align-items:flex-end"><div><h1 class="tt">Alquileres</h1><p class="sub">Quién tiene cada lavadora y hasta cuándo</p></div><button class="btn ink" onclick="fAlq()">+ Nuevo</button></div>
    <div class="seg" style="margin-top:10px">${[['activos', `En curso (${S.alquileres.filter((a) => !a.devuelto).length})`], ['hist', 'Historial']].map(([k, t]) => `<button class="${f === k ? 'on' : ''}" onclick="subTab('alq','${k}')">${t}</button>`).join('')}</div>
    <input class="search" placeholder="Buscar por cliente o lavadora…" value="${esc(sub.buscar)}" oninput="sub_buscar(this.value)">
    <div id="lista">${L.slice(0, 80).map(cardAlq).join('') || '<div class="empty">Nada por aquí</div>'}${mas ? `<p class="mu" style="text-align:center">Mostrando 80 de ${L.length}. Usa el buscador.</p>` : ''}</div>`;
  };
  window.sub_buscar = (v) => { sub.buscar = v; const html = V.alq(); const tmp = document.createElement('div'); tmp.innerHTML = html; $('#lista').innerHTML = tmp.querySelector('#lista').innerHTML; };

  V.cobrar = () => {
    const d = deudas();
    const ids = Object.keys(d).sort((a, b) => d[b].reduce((s, x) => s + x.saldo, 0) - d[a].reduce((s, x) => s + x.saldo, 0));
    const tot = Object.values(d).flat().reduce((a, x) => a + x.saldo, 0);
    return `<h1 class="tt">Por cobrar</h1><p class="sub">Alquileres, cargos y ventas pendientes de pago</p><div class="kpi row" style="margin-bottom:12px"><span class="lbl"><i>${ICON.cobrar}</i>Total por cobrar</span><b class="n bad" style="margin:0">${money(tot)}</b></div>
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
    // Gráfico por día del mes elegido
    const [yy, mm] = sub.mes.split('-').map(Number), nd = new Date(yy, mm, 0).getDate();
    const porDia = [...Array(nd)].map((_, i) => { const f = `${sub.mes}-${String(i + 1).padStart(2, '0')}`; const xs = caja().filter((x) => x.fecha === f);
      return { i: xs.filter((x) => x.tipo === 'ingreso').reduce((a, x) => a + x.monto, 0), e: xs.filter((x) => x.tipo === 'egreso').reduce((a, x) => a + x.monto, 0) }; });
    const mx = Math.max(1, ...porDia.map((x) => Math.max(x.i, x.e)));
    const W = 600, H = 170, bw = W / nd;
    const grafico = `<svg class="chart" viewBox="0 0 ${W} ${H + 18}">${porDia.map((x, k) => `<rect x="${k * bw + bw * .12}" y="${H - (x.i / mx) * H}" width="${bw * .38}" height="${(x.i / mx) * H}" rx="3" fill="#6d5df5"><title>Día ${k + 1}: +${money(x.i)}</title></rect><rect x="${k * bw + bw * .52}" y="${H - (x.e / mx) * H}" width="${bw * .38}" height="${(x.e / mx) * H}" rx="3" fill="#f87171"><title>Día ${k + 1}: −${money(x.e)}</title></rect>${(k + 1) % 5 === 0 || k === 0 ? `<text x="${k * bw + bw / 2}" y="${H + 14}" font-size="11" text-anchor="middle" fill="#8a88a8">${k + 1}</text>` : ''}`).join('')}</svg>`;
    const nCobros = L.filter((x) => x.src === 'cobros').length;
    return `<h1 class="tt">Caja</h1><p class="sub">Ingresos, gastos y balance del negocio</p>
    <div class="kpis"><div class="kpi"><div class="lbl"><i>＋</i>Ingresos</div><b class="n ok">${money(ing)}</b><span class="pill ok">${nCobros} cobros</span></div>
      <div class="kpi"><div class="lbl"><i>−</i>Egresos</div><b class="n bad">${money(eg)}</b><span class="pill bad">${L.filter((x) => x.tipo === 'egreso').length} gastos</span></div>
      <div class="kpi"><div class="lbl"><i>=</i>Balance</div><b class="n ${ing - eg >= 0 ? 'ok' : 'bad'}">${money(ing - eg)}</b><span class="pill">${f === 'mes' ? 'del mes' : f === 'hoy' ? 'de hoy' : 'total'}</span></div>
      <div class="kpi"><div class="lbl"><i>%</i>Margen</div><b class="n">${ing ? Math.round(((ing - eg) / ing) * 100) : 0}%</b><span class="pill">de cada $ que entra</span></div></div>
    ${f === 'mes' ? `<div class="card" style="margin-bottom:12px"><div class="row"><b>Por día</b><span class="mu"><span style="color:#6d5df5">■</span> ingresos <span style="color:#f87171">■</span> egresos</span></div>${grafico}</div>` : ''}
    <div class="two"><button class="btn ink" onclick="fMov('ingreso')">+ Ingreso</button><button class="btn sec" onclick="fMov('egreso')">+ Gasto</button></div>
    <div class="seg" style="margin-top:10px">${[['hoy', 'Hoy'], ['mes', 'Mes'], ['todo', 'Todo']].map(([k, t]) => `<button class="${f === k ? 'on' : ''}" onclick="subTab('caja','${k}')">${t}</button>`).join('')}
      ${f === 'mes' ? `<input type="month" value="${sub.mes}" style="width:auto;padding:5px 8px" onchange="subTab('mes',this.value)">` : ''}</div>
    <div class="card"><div class="row"><b>Por categoría</b><b class="${ing - eg >= 0 ? 'ok' : 'bad'}">${money(ing - eg)}</b></div>
      ${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="row line"><span class="mu">${esc(k)}</span><span>${money(v)}</span></div>`).join('')}</div>
    <p class="mu">Los cobros de alquileres y ventas entran solos como ingreso; los pagos a proveedores salen solos como egreso. </p>
    <button class="btn lime full" style="margin-bottom:12px" onclick="fReporte()">⬇ Descargar reporte (diario, mensual o anual)</button>
    ${L.slice(0, 150).map((x) => `<div class="card row"><div class="grow"><b>${esc(x.cat)}</b><br><span class="mu">${fd(x.fecha)} · ${esc(x.desc)}</span></div>
      <b class="${x.tipo === 'ingreso' ? 'ok' : 'bad'}">${x.tipo === 'ingreso' ? '+' : '−'}${money(x.monto)}</b>
      ${esDueno() ? `<button class="btn sm sec" aria-label="Eliminar" onclick="borrarMov('${x.src}','${x.id}')">✕</button>` : ''}</div>`).join('') || '<div class="empty">Sin movimientos</div>'}`;
  };
  window.borrarMov = (k, id) => { if (confirm('¿Eliminar este movimiento?')) intentar(() => borrar(k, id), 'Eliminado'); };
  // Reporte de caja: solo ingresos, solo egresos o ambos; de un día, un mes o un año; en Excel (CSV) o PDF.
  window.fReporte = () => {
    const anio = today().slice(0, 4);
    modal('Descargar reporte', `
      <label>¿Qué quieres ver?</label>
      <div class="seg" id="rTipo">${[['todo', 'Ingresos y egresos'], ['ingreso', 'Solo ingresos'], ['egreso', 'Solo egresos']].map(([k, t], i) => `<button type="button" class="${i ? '' : 'on'}" data-v="${k}">${t}</button>`).join('')}</div>
      <label>Período</label>
      <div class="seg" id="rPer">${[['dia', 'Diario'], ['mes', 'Mensual'], ['anio', 'Anual']].map(([k, t]) => `<button type="button" class="${k === 'mes' ? 'on' : ''}" data-v="${k}">${t}</button>`).join('')}</div>
      <div id="rDia" hidden><label>Día</label><input type="date" name="dia" value="${today()}"></div>
      <div id="rMes"><label>Mes</label><input type="month" name="mes" value="${sub.mes}"></div>
      <div id="rAnio" hidden><label>Año</label><input type="number" name="anio" min="2020" max="2100" value="${anio}"></div>
      <label>Formato</label>
      <div class="seg" id="rFmt"><button type="button" class="on" data-v="csv">Excel (CSV)</button><button type="button" data-v="pdf">PDF / imprimir</button></div>
      <div class="hint" id="rRes" style="margin-top:10px"></div>`,
    (d) => {
      const r = leerReporte(d);
      if (!r.L.length) { toast('No hay movimientos en ese período', 'err'); return false; }
      (r.fmt === 'pdf' ? pdfReporte : csvReporte)(r);
    }, '', 'Descargar');
    const f = $('#frm');
    ['rTipo', 'rPer', 'rFmt'].forEach((id) => $('#' + id).addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      $('#' + id).querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
      if (id === 'rPer') { $('#rDia').hidden = b.dataset.v !== 'dia'; $('#rMes').hidden = b.dataset.v !== 'mes'; $('#rAnio').hidden = b.dataset.v !== 'anio'; }
      resumen();
    }));
    f.addEventListener('input', resumen);
    function resumen() { const r = leerReporte(Object.fromEntries(new FormData(f))); $('#rRes').innerHTML = `${r.L.length} movimientos · ingresos <b>${money(r.ing)}</b> · egresos <b>${money(r.eg)}</b> · balance <b>${money(r.ing - r.eg)}</b>`; }
    resumen();
  };
  function leerReporte(d) {
    const v = (id) => $('#' + id + ' button.on').dataset.v;
    const tipo = v('rTipo'), per = v('rPer'), fmt = v('rFmt');
    const clave = per === 'dia' ? d.dia : per === 'mes' ? d.mes : String(d.anio || '');
    let L = caja().filter((x) => (x.fecha || '').startsWith(clave || '~'));
    if (tipo !== 'todo') L = L.filter((x) => x.tipo === tipo);
    L.sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
    const ing = L.filter((x) => x.tipo === 'ingreso').reduce((a, x) => a + x.monto, 0);
    const eg = L.filter((x) => x.tipo === 'egreso').reduce((a, x) => a + x.monto, 0);
    const nombreTipo = { todo: 'ingresos-y-egresos', ingreso: 'ingresos', egreso: 'egresos' }[tipo];
    const titulo = `${{ todo: 'Ingresos y egresos', ingreso: 'Ingresos', egreso: 'Egresos' }[tipo]} · ${per === 'dia' ? fd(clave) : per === 'mes' ? new Date(clave + '-15').toLocaleDateString('es-VE', { month: 'long', year: 'numeric' }) : 'Año ' + clave}`;
    return { L, ing, eg, tipo, per, fmt, clave, titulo, archivo: `copoexpress-${nombreTipo}-${clave}` };
  }
  function csvReporte(r) {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const n = (x) => String(num(x)).replace('.', ',');
    const filas = r.L.map((x) => [x.fecha, x.tipo === 'ingreso' ? 'Ingreso' : 'Egreso', x.cat, x.desc, n(x.monto)].map(q).join(';'));
    const tot = [['', '', '', 'Total ingresos', n(r.ing)], ['', '', '', 'Total egresos', n(r.eg)], ['', '', '', 'Balance', n(r.ing - r.eg)]].filter((_, i) => r.tipo === 'todo' || (r.tipo === 'ingreso' ? i === 0 : i === 1)).map((f) => f.map(q).join(';'));
    const csv = '﻿' + [q(`${S.ajustes.nombre} · ${r.titulo}`), 'Fecha;Tipo;Categoría;Detalle;Monto ($)', ...filas, '', ...tot].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = r.archivo + '.csv'; a.click();
    toast('Reporte descargado ✓');
  }
  function pdfReporte(r) {
    const cats = {}; r.L.forEach((x) => { const k = (x.tipo === 'ingreso' ? '+ ' : '− ') + x.cat; cats[k] = (cats[k] || 0) + x.monto; });
    const w = window.open('', '_blank');
    if (!w) return toast('Permite las ventanas emergentes para ver el PDF', 'err');
    w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(r.archivo)}</title><style>
      body{font:13px system-ui,sans-serif;color:#1b1a33;margin:28px} h1{font-size:20px;margin:0} .mu{color:#6b6a85}
      .k{display:flex;gap:10px;margin:16px 0} .k div{flex:1;border:1px solid #e6e4f3;border-radius:12px;padding:10px} .k b{display:block;font-size:18px}
      table{width:100%;border-collapse:collapse;margin-top:10px} th,td{padding:6px 8px;border-bottom:1px solid #eee;text-align:left} th{background:#f1f0fb} td.n{text-align:right;white-space:nowrap}
      .i{color:#13803c} .e{color:#c2410c} @media print{button{display:none}}</style></head><body>
      <button onclick="print()" style="float:right;padding:8px 14px;border-radius:10px;border:0;background:#1b1a4b;color:#fff;font-weight:700">Imprimir / Guardar PDF</button>
      <h1>${esc(S.ajustes.nombre)} · Reporte de caja</h1><div class="mu">${esc(r.titulo)} · generado ${new Date().toLocaleString('es-VE')}</div>
      <div class="k">${r.tipo !== 'egreso' ? `<div>Ingresos<b class="i">${money(r.ing)}</b></div>` : ''}${r.tipo !== 'ingreso' ? `<div>Egresos<b class="e">${money(r.eg)}</b></div>` : ''}${r.tipo === 'todo' ? `<div>Balance<b>${money(r.ing - r.eg)}</b></div>` : ''}<div>Movimientos<b>${r.L.length}</b></div></div>
      <h3>Por categoría</h3><table>${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${money(v)}</td></tr>`).join('')}</table>
      <h3>Detalle</h3><table><tr><th>Fecha</th><th>Tipo</th><th>Categoría</th><th>Detalle</th><th style="text-align:right">Monto</th></tr>
      ${r.L.map((x) => `<tr><td>${fd(x.fecha)}</td><td>${x.tipo === 'ingreso' ? 'Ingreso' : 'Egreso'}</td><td>${esc(x.cat)}</td><td>${esc(x.desc)}</td><td class="n ${x.tipo === 'ingreso' ? 'i' : 'e'}">${x.tipo === 'ingreso' ? '+' : '−'}${money(x.monto)}</td></tr>`).join('')}</table>
      <script>setTimeout(()=>print(),400)<\/script></body></html>`);
    w.document.close();
  }

  V.mas = () => {
    const segs = [['clientes', 'Clientes'], ['ventas', 'Ventas'], ['cxp', 'Por pagar'], ['solicitudes', 'Reservas'], ['pagina', 'Página web'], ['tarifas', 'Tarifas'], ['equipo', 'Acceso']];
    return `<h1 class="tt">Más</h1><p class="sub">Clientes, ventas, cuentas por pagar, página y equipo</p><div class="seg">${segs.map(([k, t]) => `<button class="${sub.mas === k ? 'on' : ''}" onclick="subTab('mas','${k}')">${t}</button>`).join('')}</div>` + M[sub.mas]();
  };
  const M = {};
  M.lavadoras = () => V.lav();
  M.lavadorasViejo = () => `<button class="btn full" onclick="fLav()">+ Agregar lavadora</button><p></p>` +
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
  M.equipo = () => `
    ${esDueno() ? `<form class="card" id="fClave"><b>Cambiar la contraseña del panel</b><p class="mu" style="margin:4px 0 0">Es la única contraseña para entrar. Si la cambias, los demás teléfonos tendrán que entrar con la nueva.</p>
      <div class="two"><div><label>Nueva contraseña</label><input name="p1" type="password" minlength="8" required autocomplete="new-password"></div><div><label>Repítela</label><input name="p2" type="password" minlength="8" required autocomplete="new-password"></div></div>
      <button class="btn ink" style="margin-top:12px">Guardar contraseña</button></form>` : ''}
    <div class="card row"><div class="grow"><b>Avisos de reservas nuevas</b><br><span class="mu">Recibe una notificación en este teléfono mientras el panel esté abierto.</span></div><button class="btn sm sec" onclick="pedirAvisos()">Activar</button></div>
    <button class="btn sec full" onclick="salir()">Cerrar sesión en este teléfono</button>`;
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

  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'fClave') return;
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    if (d.p1.length < 8) return toast('Mínimo 8 caracteres', 'err');
    if (d.p1 !== d.p2) return toast('Las contraseñas no coinciden', 'err');
    const { error } = await sb.auth.updateUser({ password: d.p1 });
    if (error) return toast(mensajeError(error), 'err');
    e.target.reset(); document.activeElement?.blur(); toast('Contraseña cambiada ✓');
  });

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
    if (!S.lavadoras.length) { toast('Primero agrega tus lavadoras', 'err'); go('lav'); return; }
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
