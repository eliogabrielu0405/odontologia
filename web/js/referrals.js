/* Sonrisas · programa de referidos.
   - Guarda el código de quien recomendó (?ref=CODIGO en cualquier enlace) para el registro.
   - "Recomienda y gana" (titular del consultorio): su código, su enlace y lo que lleva ganado.
   - "Referidos" (administrador): influencers, consultorios que recomiendan, saldos y pagos.
   Por cada mes que paga un consultorio referido, quien lo recomendó gana el monto por mes (plan anual = 12 meses). */
(function () {
  const { icon, esc, money, fmtDate, toast, openModal, confirmDialog, copyText, waLink } = U;
  const REF_KEY = 'sonrisas-ref';
  const REF_DAYS = 60;

  /* ---------- Código de referido recibido por enlace ---------- */
  const captureRef = () => {
    try {
      const code = (new URLSearchParams(location.search).get('ref') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (code.length >= 4) localStorage.setItem(REF_KEY, JSON.stringify({ code, at: Date.now() }));
    } catch { /* sin almacenamiento */ }
  };
  const storedRef = () => {
    try {
      const v = JSON.parse(localStorage.getItem(REF_KEY) || 'null');
      return v && Date.now() - v.at < REF_DAYS * 86400000 ? v.code : '';
    } catch { return ''; }
  };
  const clearRef = () => { try { localStorage.removeItem(REF_KEY); } catch { /* nada */ } };
  captureRef();

  /** Valida un código mientras se escribe en el registro y muestra de quién es. */
  const checkCode = async (code) => {
    const clean = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 4) return null;
    try {
      const { data } = await Session.client.rpc('check_referral_code', { p_code: clean });
      return data || null;
    } catch { return null; }
  };

  const shareLink = (code) => `${location.origin}/descargar/?ref=${encodeURIComponent(code)}`;
  const privateLink = (token) => `${location.origin}/referidos/?t=${encodeURIComponent(token)}`;
  const shareMessage = (code) => `¡Hola! Uso Sonrisas para organizar mi consultorio: agenda con recordatorios por WhatsApp, odontograma con precios, presupuestos y cobros. Pruébala gratis con mi código ${code}: ${shareLink(code)}`;

  const pageHead = (title, subtitle, actions = '') =>
    `<div class="page-head"><div><h1>${esc(title)}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div><div class="page-actions">${actions}</div></div>`;
  const tile = (tone, ic, value, label) => `<div class="card stat"><div class="ico ico-${tone}">${icon(ic)}</div><div><div class="val">${value}</div><div class="lbl">${label}</div></div></div>`;
  const usd = (n) => money(Number(n) || 0, 'USD');
  const historyTable = (rows) => `<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Meses pagados</th><th class="num">Comisión</th><th>Estado</th></tr></thead><tbody>
    ${rows.map((h) => `<tr><td>${fmtDate(h.date)}</td><td>${h.months === 12 ? '12 (plan anual)' : h.months}</td><td class="num money">${usd(h.amount)}</td>
      <td>${h.status === 'pagada' ? `<span class="badge b-ok">Pagada${h.paid_at ? ` · ${fmtDate(h.paid_at)}` : ''}</span>` : '<span class="badge b-warn">Por cobrar</span>'}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Todavía no hay comisiones. Llegan cuando un consultorio que recomendaste paga su plan.</td></tr>'}
  </tbody></table></div>`;

  /* =====================================================================
     Consultorio: Recomienda y gana
     ===================================================================== */
  const clinicView = async (el) => {
    el.innerHTML = `${pageHead('Recomienda y gana', 'Invita a tus colegas a Sonrisas')}<div class="card empty">Cargando…</div>`;
    let r;
    try {
      const { data, error } = await Session.client.rpc('my_referral');
      if (error) throw error;
      r = data;
    } catch (err) {
      el.innerHTML = `${pageHead('Recomienda y gana')}<div class="card empty">${esc(Session.friendly(err))}</div>`;
      return;
    }
    const per = Number(r.amount_per_month) || 0;
    el.innerHTML = `
      ${pageHead('Recomienda y gana', `Ganas ${usd(per)} por cada mes que pague cada colega que se registre con tu código`)}
      <div class="ref-hero card card-pad">
        <div class="ref-code"><small>Tu código</small><strong>${esc(r.code)}</strong></div>
        <div class="ref-link"><span>${esc(shareLink(r.code))}</span></div>
        <div class="doc-actions left">
          <a class="btn btn-primary" href="${esc(waLink('', shareMessage(r.code)))}" target="_blank" rel="noopener">${icon('whatsapp')}Compartir por WhatsApp</a>
          <button type="button" class="btn" data-copy-link>${icon('copy')}Copiar enlace</button>
          <button type="button" class="btn" data-copy-code>${icon('copy')}Copiar código</button>
        </div>
      </div>
      <div class="grid grid-4 mt">
        ${tile('teal', 'users', r.referred, 'Colegas registrados')}
        ${tile('green', 'check', r.paying, 'Siguen pagando')}
        ${tile('amber', 'wallet', usd(r.pending), 'Por cobrar')}
        ${tile('violet', 'cash', usd(r.paid), 'Ya cobrado')}
      </div>
      <div class="grid grid-2 mt ref-grid">
        <div class="card card-pad">
          <h3 class="section-title">Cómo funciona</h3>
          <ol class="ref-steps">
            <li>Comparte tu enlace o tu código con otros odontólogos.</li>
            <li>Se registran con tu código y prueban Sonrisas gratis.</li>
            <li>Cada vez que pagan su plan, ganas ${usd(per)} por mes pagado (${usd(per * 12)} si pagan el plan anual).</li>
            <li>Te pagamos lo acumulado por el método que nos indiques aquí abajo.</li>
          </ol>
        </div>
        <form class="card card-pad stack" data-payout>
          <h3 class="section-title no-margin">¿Cómo quieres cobrar?</h3>
          <label class="field">Datos para pagarte<textarea name="info" rows="3" maxlength="300" placeholder="Ej: Pago Móvil 0102 · 0414-1234567 · V-12345678">${esc(r.payout_info)}</textarea></label>
          <div><button class="btn btn-primary" type="submit">${icon('check')}Guardar</button></div>
        </form>
      </div>
      <div class="card mt"><div class="card-head"><h3>Tus comisiones</h3></div>${historyTable(r.history || [])}</div>`;
    el.querySelector('[data-copy-link]').addEventListener('click', () => copyText(shareLink(r.code)));
    el.querySelector('[data-copy-code]').addEventListener('click', () => copyText(r.code));
    el.querySelector('[data-payout]').addEventListener('submit', async (e) => {
      e.preventDefault();
      const info = e.target.info.value;
      const { error } = await Session.client.rpc('update_my_referral_payout', { p_info: info });
      if (error) { toast(Session.friendly(error), 'err'); return; }
      toast('Guardado. Te pagaremos con estos datos.');
    });
  };

  /* =====================================================================
     Administrador: Referidos
     ===================================================================== */
  let adminData = null;
  const loadAdmin = async () => {
    const sb = Session.client;
    const [refs, comms, clinics, settings] = await Promise.all([
      sb.from('referrers').select('*').order('created_at', { ascending: false }),
      sb.from('referral_commissions').select('*').order('created_at', { ascending: false }).limit(5000),
      sb.from('clinics').select('id,name,referred_by,trial,status,paid_until'),
      sb.from('platform_settings').select('referral_amount,referral_enabled').eq('id', 1).single(),
    ]);
    [refs, comms, clinics, settings].forEach((r) => { if (r.error) throw new Error(Session.friendly(r.error)); });
    adminData = { refs: refs.data || [], comms: comms.data || [], clinics: clinics.data || [], settings: settings.data || {} };
    return adminData;
  };
  const statsOf = (ref) => {
    const today = (Session.context() && Session.context().today) || new Date().toISOString().slice(0, 10);
    const clinics = adminData.clinics.filter((c) => c.referred_by === ref.id);
    const comms = adminData.comms.filter((c) => c.referrer_id === ref.id);
    const sum = (list) => list.reduce((s, c) => s + Number(c.amount), 0);
    return {
      clinics,
      referred: clinics.length,
      paying: clinics.filter((c) => !c.trial && c.status === 'activa' && c.paid_until >= today).length,
      pending: sum(comms.filter((c) => c.status === 'pendiente')),
      paid: sum(comms.filter((c) => c.status === 'pagada')),
      comms,
    };
  };

  const influencerModal = (ref, after) => openModal({
    title: ref ? `Editar ${ref.name}` : 'Nuevo influencer', submitLabel: ref ? 'Guardar' : 'Crear',
    body: `<div class="form-grid">
      <label class="field full"><span>Nombre <span class="req">*</span></span><input name="name" required maxlength="120" value="${esc(ref ? ref.name : '')}"></label>
      <label class="field">WhatsApp<input name="phone" inputmode="tel" maxlength="30" value="${esc(ref ? ref.phone : '')}" placeholder="0414-1234567"></label>
      <label class="field">Código<input name="code" maxlength="16" value="${esc(ref ? ref.code : '')}" placeholder="Se crea solo" ${ref ? 'readonly' : ''} style="text-transform:uppercase"><small class="hint">${ref ? 'El código no se cambia: ya puede estar compartido.' : 'Opcional. Solo letras y números, de 4 a 16.'}</small></label>
      <label class="field full">Cómo se le paga<textarea name="payout" rows="2" maxlength="300" placeholder="Ej: Pago Móvil 0102 · 0414-1234567 · V-12345678">${esc(ref ? ref.payout_info : '')}</textarea></label>
    </div>`,
    onSubmit: async (d) => {
      const sb = Session.client;
      if (ref) {
        const { error } = await sb.from('referrers').update({ name: d.name.trim(), phone: d.phone.trim(), payout_info: d.payout.trim() }).eq('id', ref.id);
        if (error) throw new Error(Session.friendly(error));
        toast('Influencer actualizado');
      } else {
        let code = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code && (code.length < 4 || code.length > 16)) throw new Error('El código va de 4 a 16 letras o números.');
        if (!code) {
          const { data, error } = await sb.rpc('referral_code_from', { p_name: d.name });
          if (error) throw new Error(Session.friendly(error));
          code = data;
        }
        const { error } = await sb.from('referrers').insert({ code, kind: 'influencer', name: d.name.trim(), phone: d.phone.trim(), payout_info: d.payout.trim() });
        if (error) throw new Error(/duplicate|unique/i.test(error.message) ? 'Ese código ya existe. Usa otro.' : Session.friendly(error));
        toast(`Influencer creado con el código ${code}`);
      }
      after();
      return undefined;
    },
  });

  const payModal = (ref, st, after) => {
    const pending = st.comms.filter((c) => c.status === 'pendiente');
    openModal({
      title: `Pagar a ${ref.name}`, submitLabel: `Marcar ${usd(st.pending)} como pagado`,
      body: `<div class="stack">
        <p class="no-margin">Comisiones por cobrar: <strong>${pending.length}</strong> · Total <strong>${usd(st.pending)}</strong></p>
        ${ref.payout_info ? `<div class="pm-note"><strong>Cómo se le paga:</strong> ${esc(ref.payout_info)}</div>` : '<p class="muted no-margin">No cargó datos de pago todavía.</p>'}
        <label class="field">Referencia o nota del pago<input name="note" maxlength="200" placeholder="Ej: Pago Móvil ref. 123456"></label>
        ${ref.phone ? '<label class="field inline"><input type="checkbox" name="notify" checked> Avisarle por WhatsApp al guardar</label>' : ''}
      </div>`,
      onSubmit: async (d) => {
        const ids = pending.map((c) => c.id);
        const { error } = await Session.client.from('referral_commissions').update({ status: 'pagada', paid_at: new Date().toISOString(), payout_note: String(d.note || '').trim() }).in('id', ids);
        if (error) throw new Error(Session.friendly(error));
        toast(`Pago de ${usd(st.pending)} registrado`);
        if (d.notify === 'on' && ref.phone) {
          window.open(waLink(ref.phone, `Hola ${ref.name.split(' ')[0]}, te enviamos ${usd(st.pending)} de tus comisiones de Sonrisas${d.note ? ` (${d.note.trim()})` : ''}. ¡Gracias por recomendarnos! Tu resumen: ${privateLink(ref.token)}`), '_blank', 'noopener');
        }
        after();
        return undefined;
      },
    });
  };

  const detailModal = (ref, st) => openModal({
    title: ref.name, size: 'lg', hideFooter: true,
    body: `<div class="stack">
      <dl class="kv compact"><dt>Código</dt><dd><strong>${esc(ref.code)}</strong></dd><dt>Enlace para compartir</dt><dd class="wrap">${esc(shareLink(ref.code))}</dd>
        <dt>Enlace privado (sus ganancias)</dt><dd class="wrap">${esc(privateLink(ref.token))}</dd>${ref.payout_info ? `<dt>Cómo se le paga</dt><dd>${esc(ref.payout_info)}</dd>` : ''}</dl>
      <div class="doc-actions left"><button type="button" class="btn btn-sm" data-c1>${icon('copy')}Copiar enlace</button><button type="button" class="btn btn-sm" data-c2>${icon('copy')}Copiar enlace privado</button></div>
      <h4 class="no-margin">Consultorios referidos (${st.referred})</h4>
      <div class="table-wrap"><table><thead><tr><th>Consultorio</th><th>Estado</th><th>Pagado hasta</th></tr></thead><tbody>
        ${st.clinics.map((c) => `<tr><td>${esc(c.name)}</td><td>${c.trial ? '<span class="badge b-info">En prueba</span>' : c.status === 'activa' ? '<span class="badge b-ok">Activa</span>' : `<span class="badge b-muted">${esc(c.status)}</span>`}</td><td>${fmtDate(c.paid_until)}</td></tr>`).join('') || '<tr><td colspan="3" class="empty">Todavía nadie se registró con este código.</td></tr>'}
      </tbody></table></div>
      <h4 class="no-margin">Comisiones</h4>
      ${historyTable(st.comms.map((c) => ({ date: String(c.created_at).slice(0, 10), months: c.months, amount: c.amount, status: c.status, paid_at: c.paid_at && String(c.paid_at).slice(0, 10) })))}
    </div>`,
    onMount: (form) => {
      form.querySelector('[data-c1]').addEventListener('click', () => copyText(shareLink(ref.code)));
      form.querySelector('[data-c2]').addEventListener('click', () => copyText(privateLink(ref.token)));
    },
  });

  const adminView = async (host) => {
    host.innerHTML = `${pageHead('Referidos')}<div class="card empty">Cargando…</div>`;
    try { await loadAdmin(); } catch (err) { host.innerHTML = `${pageHead('Referidos')}<div class="card empty">${esc(err.message)}</div>`; return; }
    host.innerHTML = '<div data-ref-root></div>';
    const el = host.firstElementChild;
    const paint = () => {
      const s = adminData.settings;
      // Se muestran los influencers y los consultorios que ya trajeron a alguien.
      const rows = adminData.refs.map((ref) => ({ ref, st: statsOf(ref) })).filter(({ ref, st }) => ref.kind === 'influencer' || st.referred || st.comms.length);
      const totalPending = rows.reduce((sum, x) => sum + x.st.pending, 0);
      const totalReferred = rows.reduce((sum, x) => sum + x.st.referred, 0);
      el.innerHTML = `
        ${pageHead('Referidos', 'Influencers y consultorios que recomiendan Sonrisas', `<button class="btn btn-primary" data-new-inf>${icon('plus')}Nuevo influencer</button>`)}
        <div class="grid grid-4">
          ${tile('teal', 'users', totalReferred, 'Consultorios referidos')}
          ${tile('amber', 'wallet', usd(totalPending), 'Comisiones por pagar')}
          ${tile('violet', 'gift', rows.filter((x) => x.ref.kind === 'influencer').length, 'Influencers')}
          ${tile('green', 'building', rows.filter((x) => x.ref.kind === 'clinica').length, 'Consultorios que recomiendan')}
        </div>
        <form class="card card-pad mt ref-settings" data-ref-settings>
          <label class="field">Comisión por cada mes pagado (USD)<input type="number" name="amount" min="0" step="0.01" value="${esc(s.referral_amount)}"></label>
          <label class="field inline"><input type="checkbox" name="enabled" ${s.referral_enabled ? 'checked' : ''}> Programa activo (si lo apagas, los pagos nuevos no generan comisión)</label>
          <div><button class="btn" type="submit">${icon('check')}Guardar</button></div>
        </form>
        <div class="card mt"><div class="table-wrap"><table><thead><tr><th>Referidor</th><th>Código</th><th class="num">Referidos</th><th class="num">Pagando</th><th class="num">Por pagar</th><th class="num">Pagado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>
          ${rows.map(({ ref, st }) => `<tr class="${ref.active ? '' : 'muted-row'}">
            <td><button class="link-row" data-detail="${ref.id}"><strong>${esc(ref.name)}</strong></button><br><span class="badge ${ref.kind === 'influencer' ? 'b-violet' : 'b-info'}">${ref.kind === 'influencer' ? 'Influencer' : 'Consultorio'}</span>${ref.active ? '' : ' <span class="badge b-muted">Pausado</span>'}</td>
            <td><code>${esc(ref.code)}</code></td><td class="num">${st.referred}</td><td class="num">${st.paying}</td>
            <td class="num money ${st.pending > 0 ? 'neg' : ''}">${usd(st.pending)}</td><td class="num money">${usd(st.paid)}</td>
            <td><div class="ref-actions">${st.pending > 0 ? `<button class="btn btn-sm btn-primary" data-pay="${ref.id}">${icon('cash')}Pagar</button>` : ''}<div class="act">
              <button title="Copiar enlace" aria-label="Copiar enlace" data-copy-ref="${ref.id}">${icon('copy')}</button>
              ${ref.kind === 'influencer' ? `<button title="Editar" aria-label="Editar" data-edit-inf="${ref.id}">${icon('edit')}</button>` : ''}
              <button title="${ref.active ? 'Pausar' : 'Reactivar'}" aria-label="${ref.active ? 'Pausar' : 'Reactivar'}" data-toggle="${ref.id}">${icon(ref.active ? 'pause' : 'refresh')}</button>
            </div></div></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Todavía no hay referidores. Crea un influencer o espera a que los consultorios compartan su código.</td></tr>'}
        </tbody></table></div></div>`;
    };
    const reload = async () => { try { await loadAdmin(); } catch (err) { toast(err.message, 'err'); } paint(); };
    paint();
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const find = (id) => adminData.refs.find((r) => r.id === id);
      if ('newInf' in b.dataset) influencerModal(null, reload);
      if (b.dataset.editInf) influencerModal(find(b.dataset.editInf), reload);
      if (b.dataset.pay) { const ref = find(b.dataset.pay); payModal(ref, statsOf(ref), reload); }
      if (b.dataset.detail) { const ref = find(b.dataset.detail); detailModal(ref, statsOf(ref)); }
      if (b.dataset.copyRef) copyText(shareLink(find(b.dataset.copyRef).code));
      if (b.dataset.toggle) {
        const ref = find(b.dataset.toggle);
        const go = async () => {
          const { error } = await Session.client.from('referrers').update({ active: !ref.active }).eq('id', ref.id);
          if (error) { toast(Session.friendly(error), 'err'); return; }
          toast(ref.active ? 'Pausado: sus referidos ya no generan comisión' : 'Reactivado');
          reload();
        };
        if (ref.active) confirmDialog(`¿Pausar a ${ref.name}? Mientras esté pausado, los pagos de sus referidos no generan comisión y su código no sirve para registrarse.`, () => { go(); return undefined; }, 'Pausar');
        else go();
      }
    });
    el.addEventListener('submit', async (e) => {
      if (!e.target.matches('[data-ref-settings]')) return;
      e.preventDefault();
      const amount = Math.max(0, Number(e.target.amount.value) || 0);
      const { error } = await Session.client.from('platform_settings').update({ referral_amount: amount, referral_enabled: e.target.enabled.checked }).eq('id', 1);
      if (error) { toast(Session.friendly(error), 'err'); return; }
      toast('Programa de referidos actualizado');
      reload();
    });
  };

  window.Referrals = { storedRef, clearRef, checkCode, clinicView, adminView, shareLink };
})();
