/* Panel de administración de EU Digital Solutions: clínicas, cobros, comprobantes y ajustes de Sonrisas. */
(function () {
  const { icon, esc, money, fmtDate, fmtDateTime, toast, openModal, confirmDialog, waLink, isoDate, parseDate } = U;

  let data = { clinics: [], profiles: [], reports: [], settings: {}, usage: [] };

  const load = async () => {
    const sb = Session.client;
    const [clinics, profiles, reports, settings, usage] = await Promise.all([
      sb.from('clinics').select('*').order('created_at', { ascending: false }),
      sb.from('profiles').select('id, clinic_id, role, first_name, last_name, email, phone, active, created_at').order('created_at'),
      sb.from('payment_reports').select('*').order('created_at', { ascending: false }).limit(1000),
      sb.from('platform_settings').select('*').eq('id', 1).single(),
      sb.rpc('admin_usage'), // conexiones: si falla, el resto del panel carga igual
    ]);
    [clinics, profiles, reports, settings].forEach((r) => { if (r.error) throw new Error(Session.friendly(r.error)); });
    data = { clinics: clinics.data || [], profiles: profiles.data || [], reports: reports.data || [], settings: settings.data || {}, usage: usage.data || [] };
    return data;
  };

  const today = () => (Session.context() && Session.context().today) || isoDate();
  const clinicById = (id) => data.clinics.find((c) => c.id === id) || null;
  const membersOf = (clinicId) => data.profiles.filter((p) => p.clinic_id === clinicId);
  const ownerOf = (clinic) => data.profiles.find((p) => p.id === clinic.owner_id) || membersOf(clinic.id).find((p) => p.role === 'titular') || null;
  const subOf = (clinic) => Session.subscriptionOf(clinic, data.settings, today());
  const annualOn = (plan) => Number(data.settings[plan === 'pro' ? 'pro_annual_price' : 'annual_price']) > 0;
  // El plan se ve si el Pro ya tiene precio o si alguna clínica lo tiene.
  const plansOn = () => Number(data.settings.pro_monthly_price) > 0 || data.clinics.some((c) => c.plan === 'pro');
  const proBadge = (clinic) => (clinic && clinic.plan === 'pro' ? '<span class="badge b-violet">Pro</span>' : '');
  const lastApproved = (clinicId) => data.reports.find((r) => r.clinic_id === clinicId && r.status === 'aprobado') || null;
  const pendingReports = () => data.reports.filter((r) => r.status === 'pendiente');
  const personName = (p) => (p ? `${p.first_name} ${p.last_name}`.trim() : '—');
  const ROLE_LABEL = { titular: 'Titular', odontologo: 'Odontólogo/a', recepcion: 'Recepción' };
  const appUrl = () => `${Moved.origin}${location.pathname}`;

  const pageHead = (title, subtitle, actions = '') =>
    `<div class="page-head"><div><h1>${esc(title)}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div><div class="page-actions">${actions}</div></div>`;
  const statTile = (tone, ic, value, label, href) =>
    `<${href ? `a href="${href}"` : 'div'} class="card stat ${href ? 'stat-link' : ''}"><div class="ico ico-${tone}">${icon(ic)}</div><div><div class="val">${value}</div><div class="lbl">${label}</div></div></${href ? 'a' : 'div'}>`;
  const subBadge = (s) => `<span class="badge ${s.badge}">${esc(s.label)}</span>`;
  const dueText = (s) => {
    if (s.state === 'bloqueada' || s.state === 'suspendida') return fmtDate(s.paidUntil);
    if (s.daysLeft > 0) return `${fmtDate(s.paidUntil)}<br><small class="muted">en ${U.plural(s.daysLeft, 'día', 'días')}</small>`;
    if (s.daysLeft === 0) return `${fmtDate(s.paidUntil)}<br><small class="muted">vence hoy</small>`;
    return `${fmtDate(s.paidUntil)}<br><small class="danger-text">hace ${U.plural(-s.daysLeft, 'día', 'días')}</small>`;
  };

  /** Mensaje de recordatorio de pago para WhatsApp, con los métodos de pago activos. */
  const reminderText = (clinic, person) => {
    const s = data.settings;
    const sub = subOf(clinic);
    const name = person ? person.first_name : '';
    const when = {
      prueba: `tu período de prueba de Sonrisas para ${clinic.name} termina el ${fmtDate(sub.paidUntil)}`,
      por_vencer: `tu suscripción de Sonrisas para ${clinic.name} vence el ${fmtDate(sub.paidUntil)}`,
      al_dia: `tu suscripción de Sonrisas para ${clinic.name} vence el ${fmtDate(sub.paidUntil)}`,
      vencida: `tu suscripción de Sonrisas para ${clinic.name} venció el ${fmtDate(sub.paidUntil)}`,
      sin_acceso: `tu suscripción de Sonrisas para ${clinic.name} venció el ${fmtDate(sub.paidUntil)} y el acceso está pausado`,
      suspendida: `tu cuenta de Sonrisas para ${clinic.name} está suspendida por falta de pago`,
      bloqueada: `tu cuenta de Sonrisas para ${clinic.name} está bloqueada`,
    }[sub.state];
    const methods = Session.methodSummary(s);
    return [
      `Hola${name ? ` ${name}` : ''}, te escribimos de EU Digital Solutions: ${when}.`,
      sub.price ? `Monto${sub.plan === 'pro' ? ' del plan Pro' : ''}: ${money(sub.price, sub.currency)} al mes${sub.annualPrice ? ` o ${money(sub.annualPrice, sub.currency)} el plan anual (12 meses)` : ''}.` : '',
      methods.length ? `Puedes pagar por:\n${methods.map((m) => `• ${m}`).join('\n')}` : '',
      `Cuando pagues, sube la foto del comprobante en Sonrisas, sección Mi suscripción: ${appUrl()}`,
      '¡Gracias!',
    ].filter(Boolean).join('\n');
  };
  const reminderButtons = (clinic) => membersOf(clinic.id).filter((p) => p.phone && ['titular', 'recepcion'].includes(p.role)).map((p) =>
    `<a class="btn btn-sm" href="${esc(waLink(p.phone, reminderText(clinic, p)))}" target="_blank" rel="noopener" title="Enviar recordatorio a ${esc(personName(p))}">${icon('whatsapp')}${esc(p.role === 'titular' ? 'Doctor' : 'Recepción')}</a>`).join('');

  const loadingCard = (el, title) => { el.innerHTML = `${pageHead(title)}<div class="card empty">Cargando…</div>`; };
  const failCard = (el, title, err) => { el.innerHTML = `${pageHead(title)}<div class="card empty">${esc(err.message)} <button class="link-btn" data-retry>Reintentar</button></div>`; el.querySelector('[data-retry]').addEventListener('click', () => App.render()); };

  /* =====================================================================
     Conexiones y cambios de los usuarios
     ===================================================================== */
  const usageOf = (userId) => data.usage.find((u) => u.user_id === userId) || null;
  /** Lo más reciente entre todas las personas de una clínica. */
  const clinicUsage = (clinicId) => {
    const list = membersOf(clinicId).map((p) => usageOf(p.id)).filter(Boolean);
    const latest = (k) => list.map((u) => u[k]).filter(Boolean).sort((a, b) => new Date(b) - new Date(a))[0] || null;
    return { last_seen: latest('last_seen'), last_change: latest('last_change'), online: list.some((u) => u.online) };
  };
  const ago = (iso) => {
    if (!iso) return 'Nunca';
    const min = Math.floor((Date.now() - new Date(iso)) / 60000);
    if (min < 1) return 'Hace un momento';
    if (min < 60) return `Hace ${min} min`;
    const days = U.daysBetween(isoDate(new Date(iso)), isoDate());
    if (days <= 0) return `Hace ${U.plural(Math.floor(min / 60), 'hora', 'horas')}`;
    return days === 1 ? 'Ayer' : `Hace ${days} días`;
  };
  const hour = (iso) => new Date(iso).toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });
  const seenCell = (u) => (u && u.online ? '<span class="online"><i></i>En línea</span>'
    : u && u.last_seen ? `${ago(u.last_seen)}<br><small class="muted nowrap">${fmtDateTime(u.last_seen)}</small>` : '<span class="muted">Nunca</span>');
  const changeCell = (u) => (u && u.last_change ? `${ago(u.last_change)}<br><small class="muted nowrap">${fmtDateTime(u.last_change)}</small>` : '<span class="muted">Sin cambios</span>');

  const ACTION = { crear: ['Creó en', 'b-ok', 'plus'], editar: ['Editó', 'b-info', 'edit'], eliminar: ['Eliminó en', 'b-danger', 'trash'], exportar: ['Exportó', 'b-warn', 'download'], restaurar: ['Restauró', 'b-warn', 'upload'] };
  /** Junta los cambios seguidos de la misma persona en la misma sección (el odontograma guarda uno por diente). */
  const groupFeed = (rows) => rows.reduce((out, r) => {
    const prev = out[out.length - 1];
    if (prev && r.kind === 'cambio' && prev.kind === 'cambio' && prev.user_id === r.user_id && prev.action === r.action && prev.module === r.module
      && new Date(prev.from) - new Date(r.at) < 30 * 60000) { prev.n += 1; prev.from = r.at; } else out.push({ ...r, n: 1, from: r.at });
    return out;
  }, []);
  const feedItem = (r, showClinic) => {
    const p = data.profiles.find((x) => x.id === r.user_id);
    const c = clinicById(r.clinic_id);
    const who = `<strong>${p ? esc(personName(p)) : 'Usuario eliminado'}</strong>${showClinic && c ? ` <span class="muted">· ${esc(c.name)}</span>` : ''}`;
    let what; let tone; let ic;
    if (r.kind === 'conexion') {
      const min = Math.round((new Date(r.until) - new Date(r.at)) / 60000);
      [tone, ic] = ['b-muted', 'user'];
      what = `Se conectó${{ telefono: ' desde el teléfono', computadora: ' desde la computadora' }[r.device] || ''}${min >= 1 ? ` · ${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`}` : ''}`;
    } else {
      const [verb, badge, name] = ACTION[r.action] || ['Cambió', 'b-info', 'edit'];
      [tone, ic] = [badge, name];
      what = `${verb} ${esc(r.module)}${r.n > 1 ? ` · ${r.n} cambios` : ''}`;
    }
    return `<div class="list-item feed-item"><span class="feed-ico ${tone}">${icon(ic)}</span><div class="grow">${who}<br><small>${what}</small></div><small class="nowrap">${hour(r.at)}</small></div>`;
  };
  const feedHtml = (rows, { showClinic = true, max = 120 } = {}) => {
    let day = '';
    return groupFeed(rows).slice(0, max).map((r) => {
      const d = isoDate(new Date(r.at));
      const diff = U.daysBetween(d, isoDate());
      const head = d === day ? '' : `<div class="feed-day">${diff === 0 ? 'Hoy' : diff === 1 ? 'Ayer' : esc(U.fmtDateLong(new Date(r.at)))}</div>`;
      day = d;
      return head + feedItem(r, showClinic);
    }).join('') || '<div class="empty">Todavía no hay actividad.</div>';
  };
  const loadFeed = (clinicId) => Session.rpc('admin_activity', { p_clinic: clinicId || null, p_limit: 400 }).then((rows) => rows || []);

  const activityView = async (el) => {
    loadingCard(el, 'Actividad');
    let feed = [];
    let clinicId = '';
    let kind = '';
    try { [, feed] = await Promise.all([load(), loadFeed()]); } catch (err) { failCard(el, 'Actividad', err); return; }
    const paint = () => {
      const people = data.profiles.filter((p) => clinicById(p.clinic_id) && (!clinicId || p.clinic_id === clinicId)).map((p) => ({ p, u: usageOf(p.id) }))
        .sort((a, b) => new Date((b.u && b.u.last_seen) || 0) - new Date((a.u && a.u.last_seen) || 0));
      const online = people.filter((x) => x.u && x.u.online).length;
      el.querySelector('[data-online]').innerHTML = online ? `<span class="online"><i></i>${online} en línea</span>` : '<span class="muted">Nadie en línea ahora</span>';
      el.querySelector('[data-people]').innerHTML = people.map(({ p, u }) => `<tr>
          <td><button class="link-row" data-open="${p.clinic_id}"><strong>${esc(personName(p))}</strong><small>${esc(clinicById(p.clinic_id).name)} · ${ROLE_LABEL[p.role]}</small></button></td>
          <td>${seenCell(u)}</td><td>${changeCell(u)}</td>
          <td class="num">${u ? u.visits_30d : 0}</td><td class="num">${u ? u.changes_7d : 0}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Sin usuarios.</td></tr>';
      el.querySelector('[data-feed]').innerHTML = feedHtml(feed.filter((r) => !kind || r.kind === kind), { showClinic: !clinicId });
    };
    const reload = async (quiet) => {
      const asked = clinicId;
      try {
        const [, rows] = await Promise.all([load(), loadFeed(asked)]);
        if (asked !== clinicId || !el.isConnected || !el.querySelector('[data-feed]')) return;
        feed = rows; paint();
      } catch (err) { if (!quiet) toast(err.message, 'err'); }
    };
    el.innerHTML = `
      ${pageHead('Actividad', 'Cuándo se conectan tus usuarios y cuándo hacen cambios')}
      <div class="card">
        <div class="toolbar">
          <select data-clinic aria-label="Clínica"><option value="">Todas las clínicas</option>${data.clinics.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
          <span data-online aria-live="polite"></span>
        </div>
        <div class="table-wrap"><table><thead><tr><th>Usuario</th><th>Última conexión</th><th>Último cambio</th><th class="num">Conexiones (30 días)</th><th class="num">Cambios (7 días)</th></tr></thead><tbody data-people></tbody></table></div>
      </div>
      <div class="card mt">
        <div class="card-head"><h3>Historial</h3><select data-kind aria-label="Qué mostrar"><option value="">Todo</option><option value="conexion">Conexiones</option><option value="cambio">Cambios</option></select></div>
        <div class="card-body"><p class="muted small no-margin">Por privacidad no se muestran los datos de los pacientes, solo la sección que se cambió.</p><div data-feed></div></div>
      </div>`;
    paint();
    el.querySelector('[data-clinic]').addEventListener('change', (e) => { clinicId = e.target.value; reload(); });
    el.querySelector('[data-kind]').addEventListener('change', (e) => { kind = e.target.value; paint(); });
    el.querySelector('[data-people]').addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openClinic(b.dataset.open, () => reload()); });
    // Se actualiza sola cada minuto mientras está en pantalla.
    const box = el.querySelector('[data-feed]');
    const timer = setInterval(() => { if (!box.isConnected) clearInterval(timer); else if (document.visibilityState === 'visible') reload(true); }, 60000);
  };

  /* ---------- Acciones ---------- */
  /** Avisa a Tiendo para que la página web de la clínica se pause o vuelva. Si falla, Tiendo lo revisa cada día. */
  const syncPage = (clinicId) => { Session.api('pagina_sincronizar', { clinicId }).catch(() => { /* se revisa a diario */ }); };
  const setPlan = async (clinic, plan) => {
    const { error } = await Session.client.from('clinics').update({ plan }).eq('id', clinic.id);
    if (error) throw new Error(Session.friendly(error));
    syncPage(clinic.id);
    toast(`${clinic.name} pasó al plan ${Session.PLAN_NAMES[plan]}`);
  };
  const setStatus = async (clinic, status, label) => {
    const { error } = await Session.client.from('clinics').update({ status }).eq('id', clinic.id);
    if (error) throw new Error(Session.friendly(error));
    syncPage(clinic.id);
    toast(label);
  };
  const extend = async (clinic, { months, until }) => {
    let paidUntil = until;
    if (!paidUntil) {
      const base = clinic.paid_until > today() ? clinic.paid_until : today();
      const d = parseDate(base);
      d.setMonth(d.getMonth() + Number(months || 1));
      paidUntil = isoDate(d);
    }
    const { error } = await Session.client.from('clinics').update({ paid_until: paidUntil, trial: false }).eq('id', clinic.id);
    if (error) throw new Error(Session.friendly(error));
    syncPage(clinic.id);
    toast(`Suscripción extendida hasta el ${fmtDate(paidUntil)}`);
  };

  const reviewPayment = (report, after) => {
    const clinic = clinicById(report.clinic_id);
    openModal({
      title: `Pago de ${clinic ? clinic.name : 'clínica eliminada'}`, size: 'lg', hideFooter: true,
      body: `<div class="review-grid">
          <div class="receipt-view" data-img><p class="muted">Cargando comprobante…</p></div>
          <div class="stack">
            <dl class="kv compact">
              <dt>Método</dt><dd>${esc(report.method || 'Pago Móvil')}</dd>
              <dt>Monto</dt><dd><strong>${money(report.amount, report.currency)}</strong></dd>
              ${plansOn() ? `<dt>Plan</dt><dd>${Session.PLAN_NAMES[report.plan] || 'Básico'}${clinic && clinic.plan !== report.plan && report.status === 'pendiente' ? ` <small class="muted">(hoy tiene el ${Session.PLAN_NAMES[clinic.plan] || 'Básico'})</small>` : ''}</dd>` : ''}
              <dt>Meses</dt><dd>${report.months === 12 && annualOn(report.plan) ? '12 (plan anual)' : report.months}</dd>
              <dt>Referencia</dt><dd>${esc(report.reference) || '—'}</dd>
              <dt>${esc(Session.methodType(report.method).from)}</dt><dd>${esc(report.bank) || '—'}</dd>
              <dt>Teléfono</dt><dd>${esc(report.payer_phone) || '—'}</dd>
              <dt>Fecha del pago</dt><dd>${fmtDate(report.paid_on)}</dd>
              <dt>Enviado</dt><dd>${fmtDateTime(report.created_at)}</dd>
              <dt>Estado</dt><dd>${{ pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado' }[report.status]}${report.admin_note ? ` · ${esc(report.admin_note)}` : ''}</dd>
            </dl>
            ${report.status === 'pendiente' ? `
            ${plansOn() ? `<label class="field">Plan a activar<select data-plan>${['basico', 'pro'].map((p) => `<option value="${p}" ${p === report.plan ? 'selected' : ''}>${Session.PLAN_NAMES[p]}</option>`).join('')}</select></label>` : ''}
            <label class="field">Meses a activar<select data-months>${[1, 2, 3, 6, 12].map((m) => `<option value="${m}" ${m === report.months ? 'selected' : ''}>${m} ${m === 1 ? 'mes' : 'meses'}${m === 12 && annualOn(report.plan) ? ' (plan anual)' : ''}</option>`).join('')}</select></label>
            <div class="doc-actions left"><button type="button" class="btn btn-primary" data-approve>${icon('check')}Aprobar pago</button><button type="button" class="btn btn-danger" data-reject>${icon('x')}Rechazar</button></div>` : ''}
          </div></div>`,
      onMount: async (form) => {
        const box = form.querySelector('[data-img]');
        try {
          const url = report.receipt_path ? await Session.receiptUrl(report.receipt_path) : null;
          box.innerHTML = url ? `<a href="${esc(url)}" target="_blank" rel="noopener" title="Abrir en tamaño completo"><img src="${esc(url)}" alt="Comprobante de pago"></a>`
            : `<p class="muted">${report.method === Session.PLAY_METHOD ? 'Pago con Google Play, verificado con Google. El detalle está en Play Console, sección Pedidos.' : 'Sin foto.'}</p>`;
        } catch (err) { box.innerHTML = `<p class="muted">${esc(err.message)}</p>`; }
        const approveBtn = form.querySelector('[data-approve]');
        if (approveBtn) approveBtn.addEventListener('click', async () => {
          approveBtn.disabled = true;
          try {
            const res = await Session.rpc('approve_payment', { p_report: report.id, p_months: Number(form.querySelector('[data-months]').value), ...(form.querySelector('[data-plan]') ? { p_plan: form.querySelector('[data-plan]').value } : {}) });
            syncPage(report.clinic_id);
            toast(`Pago aprobado. Activo hasta el ${fmtDate(res.paid_until)}`);
            U.closeModal();
            after();
          } catch (err) { toast(err.message, 'err'); approveBtn.disabled = false; }
        });
        const rejectBtn = form.querySelector('[data-reject]');
        if (rejectBtn) rejectBtn.addEventListener('click', () => openModal({
          title: 'Rechazar pago', danger: true, submitLabel: 'Rechazar pago',
          body: `<label class="field">Motivo (lo verá la clínica)<input name="note" required maxlength="300" placeholder="Ej: la referencia no coincide con ningún pago recibido"></label>`,
          onSubmit: async (d) => { await Session.rpc('reject_payment', { p_report: report.id, p_note: d.note }); toast('Pago rechazado'); after(); return undefined; },
        }));
      },
    });
  };

  const openClinic = (clinicId, after) => {
    const clinic = clinicById(clinicId);
    if (!clinic) { toast('No encontramos esa clínica.', 'err'); return; }
    const sub = subOf(clinic);
    const owner = ownerOf(clinic);
    const members = membersOf(clinic.id);
    const reports = data.reports.filter((r) => r.clinic_id === clinic.id);
    openModal({
      title: clinic.name, size: 'lg', hideFooter: true,
      body: `<div class="stack">
        <div class="clinic-summary">
          <div>${subBadge(sub)} ${proBadge(clinic)}<p class="no-margin"><strong>${esc(personName(owner))}</strong> · ${esc(owner ? owner.email : '')}</p>
            <p class="muted no-margin">${esc(clinic.phone || (owner && owner.phone) || 'Sin teléfono')} · Registrada el ${fmtDate(String(clinic.created_at).slice(0, 10))}</p></div>
          <div class="align-end"><small class="muted">Pagado hasta</small><div class="big-date">${fmtDate(clinic.paid_until)}</div></div>
        </div>
        <div class="action-row">
          ${reminderButtons(clinic)}
          <button type="button" class="btn btn-sm" data-extend>${icon('calendar')}Extender</button>
          ${plansOn() ? `<button type="button" class="btn btn-sm" data-plan-to="${clinic.plan === 'pro' ? 'basico' : 'pro'}">${icon('globe')}${clinic.plan === 'pro' ? 'Pasar a Básico' : 'Pasar a Pro'}</button>` : ''}
          ${clinic.status === 'activa' ? `<button type="button" class="btn btn-sm" data-status="suspendida">${icon('pause')}Suspender</button>` : `<button type="button" class="btn btn-sm" data-status="activa">${icon('check')}Reactivar</button>`}
          ${clinic.status !== 'bloqueada' ? `<button type="button" class="btn btn-sm" data-status="bloqueada">${icon('ban')}Bloquear</button>` : ''}
          <button type="button" class="btn btn-sm btn-danger" data-delete>${icon('trash')}Eliminar</button>
        </div>
        <div><h4 class="section-title">Equipo (${members.length})</h4>
          <div class="table-wrap card flat"><table><thead><tr><th>Persona</th><th>Correo</th><th>Rol</th><th>Última conexión</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>
          ${members.map((p) => `<tr><td>${esc(personName(p))}${p.active ? '' : ' <span class="badge b-muted">Inactivo</span>'}<br><small class="muted">${esc(p.phone)}</small></td><td>${esc(p.email)}</td><td>${ROLE_LABEL[p.role]}</td><td>${seenCell(usageOf(p.id))}</td>
            <td><div class="act"><button type="button" data-pass="${p.id}" title="Contraseña temporal" aria-label="Generar contraseña temporal">${icon('key')}</button></div></td></tr>`).join('') || '<tr><td colspan="5" class="empty">Sin usuarios.</td></tr>'}
          </tbody></table></div></div>
        <div><h4 class="section-title">Actividad reciente</h4><div class="feed-box" data-recent><p class="muted">Cargando…</p></div></div>
        <div><h4 class="section-title">Pagos (${reports.length})</h4>
          <div class="table-wrap card flat"><table><thead><tr><th>Enviado</th><th class="num">Monto</th><th>Meses</th><th>Estado</th><th><span class="sr-only">Ver</span></th></tr></thead><tbody>
          ${reports.map((r) => `<tr><td>${fmtDateTime(r.created_at)}</td><td class="num money">${money(r.amount, r.currency)}</td><td>${r.months}</td><td><span class="badge ${{ pendiente: 'b-warn', aprobado: 'b-ok', rechazado: 'b-danger' }[r.status]}">${{ pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado' }[r.status]}</span></td>
            <td><div class="act"><button type="button" data-report="${r.id}" aria-label="Ver comprobante">${icon('eye')}</button></div></td></tr>`).join('') || '<tr><td colspan="5" class="empty">Todavía no reportó pagos.</td></tr>'}
          </tbody></table></div></div>
        <label class="field">Nota interna (solo la ves tú)<textarea data-note rows="2" maxlength="500">${esc(clinic.admin_note)}</textarea></label>
        <div class="doc-actions left"><button type="button" class="btn btn-sm" data-save-note>${icon('check')}Guardar nota</button></div>
      </div>`,
      onMount: (form) => {
        const recent = form.querySelector('[data-recent]');
        loadFeed(clinic.id).then((rows) => { recent.innerHTML = feedHtml(rows, { showClinic: false, max: 25 }); })
          .catch((err) => { recent.innerHTML = `<p class="muted">${esc(err.message)}</p>`; });
        const done = (msg) => { if (msg) toast(msg); U.closeModal(); after(); };
        form.querySelectorAll('[data-status]').forEach((b) => b.addEventListener('click', () => {
          const status = b.dataset.status;
          const text = { suspendida: `¿Suspender a ${clinic.name}? No podrá usar Sonrisas hasta que reporte su pago y lo apruebes.`, bloqueada: `¿Bloquear a ${clinic.name}? Nadie de esa clínica podrá entrar ni reportar pagos.`, activa: `¿Reactivar a ${clinic.name}?` }[status];
          confirmDialog(text, async () => { await setStatus(clinic, status, { suspendida: 'Clínica suspendida', bloqueada: 'Clínica bloqueada', activa: 'Clínica reactivada' }[status]); after(); return undefined; }, { suspendida: 'Suspender', bloqueada: 'Bloquear', activa: 'Reactivar' }[status]);
        }));
        const planBtn = form.querySelector('[data-plan-to]');
        if (planBtn) planBtn.addEventListener('click', () => {
          const plan = planBtn.dataset.planTo;
          confirmDialog(plan === 'pro' ? `¿Pasar a ${clinic.name} al plan Pro? Podrá crear su página web. La fecha de vencimiento no cambia.`
            : `¿Pasar a ${clinic.name} al plan Básico? Si tiene página web, queda en pausa. La fecha de vencimiento no cambia.`,
          async () => { await setPlan(clinic, plan); after(); return undefined; }, plan === 'pro' ? 'Pasar a Pro' : 'Pasar a Básico');
        });
        form.querySelector('[data-extend]').addEventListener('click', () => openModal({
          title: `Extender a ${clinic.name}`,
          body: `<div class="stack"><p class="no-margin muted">Úsalo si cobraste por fuera de Sonrisas. Hoy está pagado hasta el ${fmtDate(clinic.paid_until)}.</p>
            <label class="field">Sumar meses<select name="months"><option value="1">1 mes</option><option value="3">3 meses</option><option value="6">6 meses</option><option value="12">12 meses</option></select></label>
            <label class="field">O elige la fecha exacta<input type="date" name="until"></label></div>`,
          submitLabel: 'Extender',
          onSubmit: async (d) => { await extend(clinic, { months: d.months, until: d.until }); after(); return undefined; },
        }));
        form.querySelector('[data-delete]').addEventListener('click', () => openModal({
          title: 'Eliminar clínica', danger: true, submitLabel: 'Eliminar definitivamente',
          body: `<div class="stack"><p class="no-margin">Se borran <strong>todas las cuentas, pacientes, citas, pagos y comprobantes</strong> de ${esc(clinic.name)}. No se puede deshacer.</p>
            <label class="field">Escribe <strong>ELIMINAR</strong> para confirmar<input name="confirm" required autocomplete="off"></label></div>`,
          onSubmit: async (d) => {
            if (d.confirm.trim().toUpperCase() !== 'ELIMINAR') { toast('Escribe ELIMINAR para confirmar.', 'err'); return false; }
            const res = await Session.api('admin_eliminar_clinica', { clinicId: clinic.id });
            toast(`Clínica eliminada (${U.plural(res.removedUsers, 'cuenta borrada', 'cuentas borradas')})`);
            after();
            return undefined;
          },
        }));
        form.querySelectorAll('[data-pass]').forEach((b) => b.addEventListener('click', () => {
          const p = members.find((m) => m.id === b.dataset.pass);
          confirmDialog(`¿Generar una contraseña temporal para ${personName(p)}? La actual dejará de funcionar.`, async () => {
            const res = await Session.api('admin_clave', { userId: p.id });
            setTimeout(() => Session.showTempPassword(personName(p), res.password), 0);
            return undefined;
          }, 'Generar contraseña');
        }));
        form.querySelectorAll('[data-report]').forEach((b) => b.addEventListener('click', () => reviewPayment(reports.find((r) => r.id === b.dataset.report), after)));
        form.querySelector('[data-save-note]').addEventListener('click', async () => {
          const { error } = await Session.client.from('clinics').update({ admin_note: form.querySelector('[data-note]').value.slice(0, 500) }).eq('id', clinic.id);
          if (error) toast(Session.friendly(error), 'err'); else done('Nota guardada');
        });
      },
    });
  };

  /* =====================================================================
     VISTA: Resumen
     ===================================================================== */
  const home = async (el) => {
    loadingCard(el, 'Resumen');
    try { await load(); } catch (err) { failCard(el, 'Resumen', err); return; }
    try { await Suggestions.refreshFresh(); } catch { /* el aviso de sugerencias es opcional */ }
    const newIdeas = Suggestions.freshCount();
    const s = data.settings;
    const subs = data.clinics.map((c) => ({ clinic: c, sub: subOf(c) }));
    const count = (states) => subs.filter((x) => states.includes(x.sub.state)).length;
    const pending = pendingReports();
    const month = today().slice(0, 7);
    const income = {};
    data.reports.filter((r) => r.status === 'aprobado' && String(r.reviewed_at || '').slice(0, 7) === month).forEach((r) => { income[r.currency] = (income[r.currency] || 0) + Number(r.amount); });
    const incomeText = Object.keys(income).length ? Object.entries(income).map(([c, v]) => money(v, c)).join(' + ') : money(0, s.currency);
    const toRemind = subs.filter((x) => ['por_vencer', 'vencida', 'sin_acceso', 'suspendida'].includes(x.sub.state) || (x.sub.state === 'prueba' && x.sub.daysLeft <= Number(s.reminder_days || 0)))
      .sort((a, b) => a.sub.daysLeft - b.sub.daysLeft);
    const missingSetup = !Number(s.monthly_price) || !Session.activeMethods(s).length;

    el.innerHTML = `
      ${pageHead('Resumen', `Sonrisas · EU Digital Solutions · ${esc(U.fmtDateLong(new Date()))}`)}
      ${newIdeas ? `<div class="banner banner-info">${icon('bulb')}<div class="grow"><strong>${newIdeas === 1 ? 'Tienes 1 sugerencia nueva' : `Tienes ${newIdeas} sugerencias nuevas`}</strong> de las clínicas para mejorar Sonrisas.</div><a class="btn btn-sm" href="#admin-sugerencias">Ver sugerencias</a></div>` : ''}
      ${missingSetup ? `<div class="banner banner-warn">${icon('alert')}<div class="grow"><strong>Falta configurar el cobro.</strong> Carga el precio mensual y al menos un método de pago para que los odontólogos sepan cuánto y a dónde pagar.</div><a class="btn btn-sm" href="#admin-ajustes">Configurar</a></div>` : ''}
      <div class="grid grid-4">
        ${statTile('teal', 'building', data.clinics.length, 'Clínicas registradas', '#admin-clinicas')}
        ${statTile('green', 'check', count(['al_dia']), 'Al día')}
        ${statTile('sky', 'clock', count(['prueba']), 'En prueba')}
        ${statTile('amber', 'alert', count(['por_vencer', 'vencida']), 'Por vencer o vencidas')}
        ${statTile('rose', 'pause', count(['sin_acceso', 'suspendida', 'bloqueada']), 'Sin acceso')}
        ${statTile('violet', 'upload', pending.length, 'Pagos por revisar', '#admin-pagos')}
        <div class="card stat span-2"><div class="ico ico-green">${icon('cash')}</div><div><div class="val">${incomeText}</div><div class="lbl">Cobrado este mes (pagos aprobados)</div></div></div>
      </div>
      <div class="grid grid-2 mt">
        <div class="card"><div class="card-head"><h3>Pagos por revisar</h3><a href="#admin-pagos">Ver todos ›</a></div>
          <div class="card-body">${pending.slice(0, 6).map((r) => { const c = clinicById(r.clinic_id); return `
            <div class="list-item"><div class="grow"><strong>${esc(c ? c.name : 'Clínica eliminada')}</strong><br><small>${money(r.amount, r.currency)} · ${r.months} ${r.months === 1 ? 'mes' : 'meses'} · ref. ${esc(r.reference) || '—'}</small></div>
            <button class="btn btn-sm btn-primary" data-review="${r.id}">Revisar</button></div>`; }).join('') || '<div class="empty">No hay pagos esperando revisión.</div>'}</div></div>
        <div class="card"><div class="card-head"><h3>Para recordar el pago</h3><a href="#admin-clinicas">Ver clínicas ›</a></div>
          <div class="card-body">${toRemind.slice(0, 8).map(({ clinic, sub }) => `
            <div class="list-item"><div class="grow"><strong>${esc(clinic.name)}</strong><br><small>${subBadge(sub)} vence ${fmtDate(sub.paidUntil)}</small></div>
            <div class="action-row tight">${reminderButtons(clinic) || '<span class="muted small">Sin teléfono</span>'}</div></div>`).join('') || '<div class="empty">Nadie por vencer en los próximos días.</div>'}</div></div>
      </div>`;
    el.querySelectorAll('[data-review]').forEach((b) => b.addEventListener('click', () => reviewPayment(data.reports.find((r) => r.id === b.dataset.review), () => App.render({ keepScroll: true }))));
  };

  /* =====================================================================
     VISTA: Clínicas
     ===================================================================== */
  const clinicsView = async (el) => {
    loadingCard(el, 'Clínicas');
    try { await load(); } catch (err) { failCard(el, 'Clínicas', err); return; }
    let q = '';
    let filter = '';
    const reload = async () => { try { await load(); } catch (err) { toast(err.message, 'err'); } paint(); };
    const paint = () => {
      const rows = data.clinics.map((c) => ({ c, sub: subOf(c), owner: ownerOf(c) })).filter(({ c, sub, owner }) => {
        const hay = `${c.name} ${personName(owner)} ${owner ? owner.email : ''} ${c.phone}`.toLowerCase();
        const matchState = !filter || (filter === 'vencidas' ? ['vencida', 'sin_acceso'].includes(sub.state) : sub.state === filter);
        return (!q || hay.includes(q.toLowerCase())) && matchState;
      });
      el.querySelector('[data-count]').textContent = U.plural(rows.length, 'clínica', 'clínicas');
      el.querySelector('[data-body]').innerHTML = rows.map(({ c, sub, owner }) => {
        const paid = lastApproved(c.id);
        return `<tr>
          <td><button class="link-row" data-open="${c.id}"><strong>${esc(c.name)}</strong><small>${U.plural(membersOf(c.id).length, 'usuario', 'usuarios')} · desde ${fmtDate(String(c.created_at).slice(0, 10))}</small></button></td>
          <td>${esc(personName(owner))}<br><small class="muted">${esc(owner ? owner.email : '')}</small></td>
          <td>${owner && owner.phone ? `<a href="${esc(waLink(owner.phone))}" target="_blank" rel="noopener">${esc(owner.phone)}</a>` : '<span class="muted">—</span>'}</td>
          <td>${subBadge(sub)} ${proBadge(c)}</td>
          <td>${seenCell(clinicUsage(c.id))}</td>
          <td>${dueText(sub)}</td>
          <td>${paid ? `${money(paid.amount, paid.currency)}<br><small class="muted">${fmtDate(String(paid.reviewed_at || paid.created_at).slice(0, 10))}</small>` : '<span class="muted">Sin pagos</span>'}</td>
          <td><div class="act">
            ${owner && owner.phone ? `<a class="icon-btn sm" href="${esc(waLink(owner.phone, reminderText(c, owner)))}" target="_blank" rel="noopener" title="Recordar pago por WhatsApp" aria-label="Recordar pago por WhatsApp">${icon('whatsapp')}</a>` : ''}
            <button data-open="${c.id}" title="Ver y administrar" aria-label="Ver y administrar">${icon('eye')}</button>
            ${c.status === 'activa' ? `<button data-quick="suspendida" data-id="${c.id}" title="Suspender" aria-label="Suspender">${icon('pause')}</button>` : `<button data-quick="activa" data-id="${c.id}" title="Reactivar" aria-label="Reactivar">${icon('check')}</button>`}
          </div></td></tr>`;
      }).join('') || `<tr><td colspan="8" class="empty">${data.clinics.length ? 'Ninguna clínica coincide con la búsqueda.' : 'Todavía no se registró ninguna clínica. Comparte el enlace de Sonrisas con tus clientes.'}</td></tr>`;
    };
    el.innerHTML = `
      ${pageHead('Clínicas', 'Odontólogos que contrataron Sonrisas')}
      <div class="card">
        <div class="toolbar">
          <input class="grow" data-q type="search" placeholder="Buscar por clínica, doctor o correo…" aria-label="Buscar clínicas">
          <select data-filter aria-label="Estado"><option value="">Todos los estados</option><option value="al_dia">Al día</option><option value="prueba">En prueba</option><option value="por_vencer">Por vencer</option><option value="vencidas">Vencidas</option><option value="suspendida">Suspendidas</option><option value="bloqueada">Bloqueadas</option></select>
          <span class="muted" data-count></span>
        </div>
        <div class="table-wrap"><table><thead><tr><th>Clínica</th><th>Doctor titular</th><th>Teléfono</th><th>Estado</th><th>Última conexión</th><th>Vence</th><th>Último pago</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody data-body></tbody></table></div>
      </div>`;
    paint();
    el.querySelector('[data-q]').addEventListener('input', (e) => { q = e.target.value; paint(); });
    el.querySelector('[data-filter]').addEventListener('change', (e) => { filter = e.target.value; paint(); });
    el.querySelector('[data-body]').addEventListener('click', (e) => {
      const open = e.target.closest('[data-open]');
      if (open) { openClinic(open.dataset.open, reload); return; }
      const quick = e.target.closest('[data-quick]');
      if (quick) {
        const c = clinicById(quick.dataset.id);
        const status = quick.dataset.quick;
        confirmDialog(status === 'suspendida' ? `¿Suspender a ${c.name}? No podrá usar Sonrisas hasta que pague.` : `¿Reactivar a ${c.name}?`, async () => {
          await setStatus(c, status, status === 'suspendida' ? 'Clínica suspendida' : 'Clínica reactivada');
          reload();
          return undefined;
        }, status === 'suspendida' ? 'Suspender' : 'Reactivar');
      }
    });
  };

  /* =====================================================================
     VISTA: Pagos
     ===================================================================== */
  let paymentsTab = 'pendiente';
  const paymentsView = async (el) => {
    loadingCard(el, 'Pagos recibidos');
    try { await load(); } catch (err) { failCard(el, 'Pagos recibidos', err); return; }
    const reload = async () => { try { await load(); } catch (err) { toast(err.message, 'err'); } paint(); };
    const paint = () => {
      const rows = data.reports.filter((r) => paymentsTab === 'todos' || r.status === paymentsTab);
      el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === paymentsTab));
      el.querySelector('[data-pending-count]').textContent = pendingReports().length || '';
      el.querySelector('[data-body]').innerHTML = rows.map((r) => {
        const c = clinicById(r.clinic_id);
        return `<tr>
          <td class="nowrap">${fmtDateTime(r.created_at)}</td>
          <td>${c ? `<button class="link-row" data-open="${c.id}"><strong>${esc(c.name)}</strong></button>` : '<span class="muted">Clínica eliminada</span>'}</td>
          <td>${esc(r.method || 'Pago Móvil')}</td>
          <td class="num money">${money(r.amount, r.currency)}</td>
          <td>${r.months}</td>
          <td>${esc(r.reference) || '—'}<br><small class="muted">${esc([r.bank, r.payer_phone].filter(Boolean).join(' · '))}</small></td>
          <td>${fmtDate(r.paid_on)}</td>
          <td><span class="badge ${{ pendiente: 'b-warn', aprobado: 'b-ok', rechazado: 'b-danger' }[r.status]}">${{ pendiente: 'En revisión', aprobado: 'Aprobado', rechazado: 'Rechazado' }[r.status]}</span>${r.admin_note ? `<br><small class="muted">${esc(r.admin_note)}</small>` : ''}</td>
          <td><button class="btn btn-sm ${r.status === 'pendiente' ? 'btn-primary' : ''}" data-review="${r.id}">${r.status === 'pendiente' ? 'Revisar' : 'Ver'}</button></td></tr>`;
      }).join('') || `<tr><td colspan="9" class="empty">${paymentsTab === 'pendiente' ? 'No hay pagos esperando revisión.' : 'No hay pagos en esta lista.'}</td></tr>`;
    };
    el.innerHTML = `
      ${pageHead('Pagos recibidos', 'Comprobantes que envían las clínicas')}
      <div class="tabs">${[['pendiente', 'Por revisar'], ['aprobado', 'Aprobados'], ['rechazado', 'Rechazados'], ['todos', 'Todos']].map(([k, l]) => `<button data-tab="${k}">${l}${k === 'pendiente' ? ' <span class="count-pill" data-pending-count></span>' : ''}</button>`).join('')}</div>
      <div class="card"><div class="table-wrap"><table><thead><tr><th>Enviado</th><th>Clínica</th><th>Método</th><th class="num">Monto</th><th>Meses</th><th>Referencia</th><th>Fecha del pago</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody data-body></tbody></table></div></div>`;
    paint();
    el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { paymentsTab = b.dataset.tab; paint(); }));
    el.querySelector('[data-body]').addEventListener('click', (e) => {
      const review = e.target.closest('[data-review]');
      if (review) { reviewPayment(data.reports.find((r) => r.id === review.dataset.review), reload); return; }
      const open = e.target.closest('[data-open]');
      if (open) openClinic(open.dataset.open, reload);
    });
  };

  /* =====================================================================
     VISTA: Ajustes
     ===================================================================== */
  /* ---------- Métodos de pago de la mensualidad ---------- */
  const newMethodId = () => `pm-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const methodFieldsHtml = (typeKey, method) => {
    const type = Session.METHOD_TYPES[typeKey] || Session.METHOD_TYPES.otro;
    const saved = (method && method.type === typeKey ? method.fields : null) || [];
    const valueOf = (label, i) => {
      const hit = saved.find((f) => f.label === label) || saved[i];
      return hit ? hit.value : '';
    };
    return `${type.fields.map((label, i) => `<label class="field ${type.fields.length === 1 ? 'full' : ''}">${esc(label)}<input name="f${i}" maxlength="120" value="${esc(valueOf(label, i))}"></label>`).join('')}
      ${type.link ? `<label class="field full">${esc(type.link)}<input name="link" type="url" maxlength="200" placeholder="https://paypal.me/tuusuario" value="${esc(method && method.type === typeKey ? method.link || '' : '')}"></label>` : ''}`;
  };
  const editMethod = (methods, index, save) => {
    const method = index >= 0 ? methods[index] : null;
    const typeKey = method ? method.type : 'pago_movil';
    openModal({
      title: method ? `Editar ${method.name}` : 'Agregar método de pago',
      submitLabel: method ? 'Guardar' : 'Agregar',
      body: `<div class="form-grid">
          <label class="field">Tipo<select name="type">${Object.entries(Session.METHOD_TYPES).map(([k, t]) => `<option value="${k}" ${k === typeKey ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
          <label class="field">Nombre que ven las clínicas<input name="name" required maxlength="40" value="${esc(method ? method.name : Session.METHOD_TYPES[typeKey].name)}"></label>
          <div class="form-grid full" data-fields>${methodFieldsHtml(typeKey, method)}</div>
          <label class="field full">Nota (opcional)<input name="note" maxlength="200" placeholder="Ej: envía USDT por la red TRC20" value="${esc(method ? method.note || '' : '')}"></label>
          <label class="field inline full"><input type="checkbox" name="active" ${!method || method.active !== false ? 'checked' : ''}> Mostrar este método a las clínicas</label>
        </div>`,
      onMount: (form) => {
        let lastAuto = form.name.value;
        form.type.addEventListener('change', () => {
          const type = Session.METHOD_TYPES[form.type.value];
          form.querySelector('[data-fields]').innerHTML = methodFieldsHtml(form.type.value, method);
          if (!form.name.value.trim() || form.name.value === lastAuto) { form.name.value = type.name === 'Otro' ? '' : type.name; lastAuto = form.name.value; }
        });
      },
      onSubmit: async (d) => {
        const type = Session.METHOD_TYPES[d.type] || Session.METHOD_TYPES.otro;
        const name = d.name.trim().slice(0, 40);
        if (name === Session.PLAY_METHOD) throw new Error('Ese nombre está reservado para los pagos de la app de Play Store.');
        if (methods.some((m, i) => i !== index && m.name.toLowerCase() === name.toLowerCase())) throw new Error('Ya hay un método con ese nombre.');
        const fields = type.fields.map((label, i) => ({ label, value: String(d[`f${i}`] || '').trim().slice(0, 120) })).filter((f) => f.value);
        const link = String(d.link || '').trim().slice(0, 200);
        if (link && !/^https:\/\/\S+$/i.test(link)) throw new Error('El enlace tiene que empezar con https://');
        if (!fields.length && !link) throw new Error('Completa al menos un dato para pagar.');
        const next = { id: method ? method.id : newMethodId(), type: d.type, name, fields, link, note: String(d.note || '').trim().slice(0, 200), active: d.active === 'on' };
        const list = methods.slice();
        if (index >= 0) list[index] = next; else list.push(next);
        await save(list);
        toast(method ? 'Método actualizado' : 'Método agregado');
        return undefined;
      },
    });
  };

  /* =====================================================================
     VISTA: Ajustes
     ===================================================================== */
  const settingsView = async (el) => {
    loadingCard(el, 'Ajustes de cobro');
    try { await load(); } catch (err) { failCard(el, 'Ajustes de cobro', err); return; }
    const s = data.settings;
    let methods = Array.isArray(s.payment_methods) ? s.payment_methods.slice() : [];

    const saveMethods = async (list) => {
      if (list.length > 12) throw new Error('Puedes tener hasta 12 métodos de pago.');
      const { error } = await Session.client.from('platform_settings').update({ payment_methods: list, updated_at: new Date().toISOString() }).eq('id', 1);
      if (error) throw new Error(Session.friendly(error));
      methods = list;
      s.payment_methods = list;
      paintMethods();
      try { await Session.loadContext(); } catch { /* se recarga al navegar */ }
    };
    const paintMethods = () => {
      el.querySelector('[data-methods]').innerHTML = methods.map((m, i) => {
        const type = Session.METHOD_TYPES[m.type] || Session.METHOD_TYPES.otro;
        const detail = [...(m.fields || []).map((f) => f.value), m.link].filter(Boolean).join(' · ');
        return `<div class="method-row ${m.active === false ? 'off' : ''}">
          <div class="pm-logo">${icon(type.icon)}</div>
          <div class="grow"><strong>${esc(m.name)}</strong>${m.active === false ? ' <span class="badge b-muted">Oculto</span>' : ''}<br><small class="muted">${esc(detail) || 'Sin datos'}</small></div>
          <div class="act">
            <button type="button" data-up="${i}" title="Subir" aria-label="Subir ${esc(m.name)}" ${i === 0 ? 'disabled' : ''}>${icon('chevronL')}</button>
            <button type="button" data-edit="${i}" title="Editar" aria-label="Editar ${esc(m.name)}">${icon('edit')}</button>
            <button type="button" data-del="${i}" title="Eliminar" aria-label="Eliminar ${esc(m.name)}">${icon('trash')}</button>
          </div></div>`;
      }).join('') || '<p class="muted no-margin">Todavía no hay métodos de pago. Agrega al menos uno para que las clínicas sepan cómo pagarte.</p>';
    };

    el.innerHTML = `
      ${pageHead('Ajustes de cobro', 'Precio, métodos de pago y plazos que ven todas las clínicas')}
      <div class="card mb">
        <div class="card-head"><h3>Métodos de pago</h3><button type="button" class="btn btn-sm btn-primary" data-add-method>${icon('plus')}Agregar método</button></div>
        <div class="card-body"><p class="muted small no-margin mb">Las clínicas los ven en Mi suscripción, en este orden, y eligen con cuál pagaron al subir el comprobante. Se guardan al momento.</p><div class="method-list" data-methods></div></div>
      </div>
      <form class="card" data-form novalidate>
        <div class="card-head"><h3>Planes</h3></div>
        <div class="card-body form-grid">
          <label class="field">Precio mensual<input type="number" name="monthly_price" min="0" step="0.01" inputmode="decimal" value="${esc(s.monthly_price)}"></label>
          <label class="field">Precio del plan anual (12 meses)<input type="number" name="annual_price" min="0" step="0.01" inputmode="decimal" value="${esc(s.annual_price || 0)}"><small class="hint">En 0 no se ofrece el plan anual.</small></label>
          <label class="field">Precio mensual del plan Pro<input type="number" name="pro_monthly_price" min="0" step="0.01" inputmode="decimal" value="${esc(s.pro_monthly_price || 0)}"><small class="hint">El Pro incluye la página web del consultorio. En 0 no se ofrece.</small></label>
          <label class="field">Precio anual del plan Pro (12 meses)<input type="number" name="pro_annual_price" min="0" step="0.01" inputmode="decimal" value="${esc(s.pro_annual_price || 0)}"><small class="hint">En 0 no se ofrece el Pro anual.</small></label>
          <label class="field">Moneda<select name="currency"><option value="USD" ${s.currency === 'USD' ? 'selected' : ''}>Dólares ($)</option><option value="VES" ${s.currency === 'VES' ? 'selected' : ''}>Bolívares (Bs.)</option></select></label>
          <label class="field">Días de prueba gratis para clínicas nuevas<input type="number" name="trial_days" min="0" max="90" value="${esc(s.trial_days)}"></label>
          <label class="field">Días de gracia después del vencimiento<input type="number" name="grace_days" min="0" max="60" value="${esc(s.grace_days)}"></label>
          <label class="field full">Avisar a la clínica cuántos días antes de vencer<input type="number" name="reminder_days" min="0" max="30" value="${esc(s.reminder_days)}"></label>
          <label class="field full">Nota general para pagar (opcional)<input name="payment_note" maxlength="200" placeholder="Ej: si pagas en bolívares, usa la tasa BCV del día" value="${esc(s.payment_note)}"></label>
          <label class="field full">WhatsApp de soporte<input name="support_whatsapp" maxlength="30" inputmode="tel" placeholder="0414-1234567" value="${esc(s.support_whatsapp)}"></label>
        </div>
        <div class="card-head bordered"><h3>App de Play Store</h3><span class="muted small">Ahí se paga con Google Play</span></div>
        <div class="card-body form-grid">
          <p class="muted small full no-margin">El precio lo pones en Play Console (Monetizar → Suscripciones). Aquí van los <strong>ID de producto</strong> de esas suscripciones, exactamente como los creaste.</p>
          <label class="field">ID de la suscripción mensual<input name="play_monthly_sku" maxlength="60" pattern="[a-z0-9._]*" placeholder="sonrisas_mensual" value="${esc(s.play_monthly_sku || '')}"></label>
          <label class="field">ID de la suscripción anual<input name="play_annual_sku" maxlength="60" pattern="[a-z0-9._]*" placeholder="sonrisas_anual" value="${esc(s.play_annual_sku || '')}"><small class="hint">Déjalo vacío si no ofreces plan anual en Play.</small></label>
        </div>
        <div class="form-actions"><button class="btn btn-primary btn-lg" type="submit">${icon('check')}Guardar ajustes</button></div>
      </form>`;
    paintMethods();

    el.querySelector('[data-add-method]').addEventListener('click', () => editMethod(methods, -1, saveMethods));
    el.querySelector('[data-methods]').addEventListener('click', (e) => {
      const edit = e.target.closest('[data-edit]');
      if (edit) { editMethod(methods, Number(edit.dataset.edit), saveMethods); return; }
      const up = e.target.closest('[data-up]');
      if (up) {
        const i = Number(up.dataset.up);
        const list = methods.slice();
        [list[i - 1], list[i]] = [list[i], list[i - 1]];
        saveMethods(list).catch((err) => toast(err.message, 'err'));
        return;
      }
      const del = e.target.closest('[data-del]');
      if (del) {
        const i = Number(del.dataset.del);
        confirmDialog(`¿Eliminar ${methods[i].name}? Las clínicas dejarán de verlo. Los comprobantes que ya enviaron con este método no se borran.`, async () => {
          await saveMethods(methods.filter((_, j) => j !== i));
          toast('Método eliminado');
          return undefined;
        });
      }
    });

    el.querySelector('[data-form]').addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target).entries());
      const sku = (v) => String(v || '').trim().toLowerCase();
      if (![d.play_monthly_sku, d.play_annual_sku].every((v) => /^[a-z0-9._]{0,60}$/.test(sku(v)))) { toast('Los ID de Play solo llevan minúsculas, números, punto y guion bajo.', 'err'); return; }
      const [basic, pro] = [U.cents(d.monthly_price), U.cents(d.pro_monthly_price)];
      if (pro > 0 && pro <= basic) { toast('El plan Pro tiene que costar más que el Básico.', 'err'); return; }
      if (!pro && U.cents(d.pro_annual_price) > 0) { toast('Pon también el precio mensual del plan Pro.', 'err'); return; }
      const patch = {
        pro_monthly_price: pro, pro_annual_price: U.cents(d.pro_annual_price),
        monthly_price: U.cents(d.monthly_price), annual_price: U.cents(d.annual_price), currency: d.currency,
        trial_days: Math.max(0, Math.min(90, Number(d.trial_days) || 0)), grace_days: Math.max(0, Math.min(60, Number(d.grace_days) || 0)),
        reminder_days: Math.max(0, Math.min(30, Number(d.reminder_days) || 0)),
        payment_note: d.payment_note.trim(), support_whatsapp: d.support_whatsapp.trim(),
        play_monthly_sku: sku(d.play_monthly_sku), play_annual_sku: sku(d.play_annual_sku), updated_at: new Date().toISOString(),
      };
      const { error } = await Session.client.from('platform_settings').update(patch).eq('id', 1);
      if (error) { toast(Session.friendly(error), 'err'); return; }
      toast('Ajustes guardados');
      try { await Session.loadContext(); } catch { /* se recarga al navegar */ }
    });
  };

  window.Admin = { home, clinics: clinicsView, activity: activityView, payments: paymentsView, settings: settingsView, pendingCount: () => pendingReports().length };
})();
