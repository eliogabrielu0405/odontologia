/* Pantallas de la clínica. Cada vista recibe (contenedor, parámetros). */
(function () {
  const { icon, esc, money, isoDate, parseDate, addDays, fmtDate, fmtDateLong, fmtDateTime, ageFrom, initials, fullName, pad, toast, openModal, confirmDialog, downloadFile, toCSV } = U;

  /* ---------- Helpers compartidos ---------- */
  const isDentist = (u) => ['titular', 'odontologo'].includes(u.role);
  const userName = (id) => {
    const u = DB.get('users', id);
    if (!u) return '—';
    return isDentist(u) ? `Dr/a. ${u.firstName} ${u.lastName}` : `${u.firstName} ${u.lastName}`;
  };
  const dentists = () => DB.all('users').filter((u) => isDentist(u) && u.active);
  const patientById = (id) => DB.get('patients', id);
  const treatmentById = (id) => DB.get('treatments', id);
  const sortedPatients = () => [...DB.all('patients')].sort((a, b) => fullName(a).localeCompare(fullName(b)));

  const options = (list, selected, label, value = (x) => x.id) =>
    list.map((x) => `<option value="${esc(value(x))}" ${value(x) === selected ? 'selected' : ''}>${esc(label(x))}</option>`).join('');

  const APPT_BADGE = { programada: 'b-info', confirmada: 'b-violet', atendida: 'b-ok', cancelada: 'b-muted', ausente: 'b-danger' };
  const BUDGET_BADGE = { pendiente: 'b-warn', aceptado: 'b-info', en_curso: 'b-violet', finalizado: 'b-ok', rechazado: 'b-danger' };
  const apptBadge = (s) => `<span class="badge ${APPT_BADGE[s] || 'b-muted'}">${esc(DB.APPT_STATUS[s] || s)}</span>`;
  const budgetBadge = (s) => `<span class="badge ${BUDGET_BADGE[s] || 'b-muted'}">${esc(DB.BUDGET_STATUS[s] || s)}</span>`;

  const photoAttr = (path) => (path ? ` data-photo="${esc(path)}" data-photo-alt=""` : '');
  const avatarFor = (p) => `<div class="avatar sm"${photoAttr(p.photo)}><span>${esc(initials(p.firstName, p.lastName))}</span></div>`;
  /** Número de pieza FDI: permanentes 11–48, temporales 51–85. */
  const validTooth = (t) => /^([1-4][1-8]|[5-8][1-5])$/.test(String(t).trim());
  const patientHref = (id, tab = 'info') => `#paciente-${id}${tab === 'info' ? '' : `-${tab}`}`;
  /** "HC 0012": número de historia clínica (expediente) del paciente, para mostrar junto a la cédula. */
  const recordLabel = (p) => (p && p.record ? `HC ${p.record}` : '');
  const idLine = (p) => [recordLabel(p), p && p.dni ? `C.I. ${p.dni}` : ''].filter(Boolean).join(' · ');
  /* ---------- Menores de edad: los datos del representante ---------- */
  const MINOR_AGE = 18;
  const ID_OPTIONAL_AGE = 9; // en Venezuela la cédula se saca a partir de los 9 años
  const ageOf = (p) => (p && p.birthDate ? ageFrom(p.birthDate) : null);
  const isMinor = (p) => { const a = ageOf(p); return a !== null && a < MINOR_AGE; };
  const repName = (p) => (p && (p.repFirstName || p.repLastName) ? `${p.repFirstName || ''} ${p.repLastName || ''}`.trim() : '');
  /** Teléfono para escribirle: el del representante si es menor y lo tiene cargado. */
  const contactPhone = (p) => (p ? (isMinor(p) && p.repPhone ? p.repPhone : p.phone || p.repPhone || '') : '');
  const REP_RELATIONS = ['Madre', 'Padre', 'Abuela', 'Abuelo', 'Tía', 'Tío', 'Hermana', 'Hermano', 'Tutor legal', 'Otro'];

  /* ---------- Anamnesis: antecedentes personales, familiares y hábitos ---------- */
  const ANAMNESIS = [
    ['personal', 'Antecedentes personales', ['Hipertensión', 'Diabetes', 'Cardiopatía', 'Asma', 'Problemas de coagulación', 'Anemia', 'Epilepsia', 'Hepatitis', 'VIH', 'Enfermedad renal', 'Enfermedad tiroidea', 'Fiebre reumática', 'Gastritis o reflujo', 'Cáncer o radioterapia', 'Embarazo', 'Lactancia', 'Cirugías previas', 'Hospitalizaciones']],
    ['family', 'Antecedentes familiares', ['Hipertensión', 'Diabetes', 'Cardiopatía', 'Cáncer', 'Asma', 'Problemas de coagulación', 'Enfermedad periodontal', 'Maloclusión o apiñamiento', 'Labio o paladar hendido']],
    ['habits', 'Hábitos', ['Bruxismo (aprieta o rechina)', 'Onicofagia (se muerde las uñas)', 'Succión digital', 'Uso de chupón o tetero', 'Respiración bucal', 'Interposición lingual', 'Muerde objetos (lápices, hielo)', 'Tabaquismo', 'Consumo de alcohol', 'Bebidas o dulces frecuentes', 'Se cepilla menos de 2 veces al día', 'No usa hilo dental']],
  ];
  // Antecedentes que conviene ver antes de atender: van a la franja de alertas de la ficha.
  const ALERT_HISTORY = ['Hipertensión', 'Diabetes', 'Cardiopatía', 'Asma', 'Problemas de coagulación', 'Epilepsia', 'Fiebre reumática', 'Embarazo', 'Cáncer o radioterapia'];
  const anamnesisOf = (p) => (p && p.anamnesis && typeof p.anamnesis === 'object' ? p.anamnesis : {});
  const anamnesisAlerts = (p) => (anamnesisOf(p).personal || []).filter((x) => ALERT_HISTORY.includes(x));
  const anamnesisCard = (p) => {
    const a = anamnesisOf(p);
    const section = ([key, title]) => {
      const items = [...(a[key] || []), ...(a[`${key}Other`] ? [a[`${key}Other`]] : [])];
      return `<div class="anam-sec"><h4>${title}</h4>${items.length ? `<div class="anam-chips">${items.map((x) => `<span class="anam-chip ${key === 'personal' && ALERT_HISTORY.includes(x) ? 'warn' : ''}">${esc(x)}</span>`).join('')}</div>` : '<p class="muted small no-margin">Sin datos registrados.</p>'}</div>`;
    };
    return `<div class="card mb"><div class="card-head"><h3>Anamnesis</h3>${can('clinical') ? `<button class="btn btn-sm" data-edit-anam>${icon('edit')}Editar</button>` : ''}</div>
      <div class="card-body anam">
        <div class="anam-sec"><h4>Motivo de consulta</h4><p class="no-margin">${esc(p.reason) || '<span class="muted">Sin registrar.</span>'}</p></div>
        ${ANAMNESIS.map(section).join('')}
        ${p.conditions || p.allergies || p.medications ? `<div class="anam-sec"><h4>Información médica</h4><p class="no-margin small">${[p.allergies && `Alergias: ${esc(p.allergies)}`, p.medications && `Medicación: ${esc(p.medications)}`, p.conditions && `Otros: ${esc(p.conditions)}`].filter(Boolean).join(' · ')}</p></div>` : ''}
      </div></div>`;
  };
  const anamnesisModal = (p, after) => {
    const a = anamnesisOf(p);
    openModal({
      title: `Anamnesis · ${fullName(p)}`, size: 'lg', submitLabel: 'Guardar anamnesis',
      body: `<div class="stack">
        <label class="field">Motivo de consulta<textarea name="reason" rows="2">${esc(p.reason)}</textarea></label>
        ${ANAMNESIS.map(([key, title, items]) => `<fieldset class="anam-edit"><legend>${title}</legend>
          <div class="anam-checks">${items.map((x, i) => `<label class="anam-check"><input type="checkbox" name="${key}_${i}" ${(a[key] || []).includes(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}</div>
          <label class="field">Otros<input name="${key}Other" maxlength="300" value="${esc(a[`${key}Other`])}" placeholder="Escribe otro ${key === 'habits' ? 'hábito' : 'antecedente'} o detalles"></label>
        </fieldset>`).join('')}
      </div>`,
      onSubmit: (d) => {
        const next = {};
        ANAMNESIS.forEach(([key, , items]) => {
          next[key] = items.filter((x, i) => d[`${key}_${i}`] === 'on');
          next[`${key}Other`] = String(d[`${key}Other`] || '').trim().slice(0, 300);
        });
        DB.update('patients', p.id, { anamnesis: next, reason: String(d.reason || '').trim() }, `Anamnesis de ${fullName(p)} actualizada`);
        toast('Anamnesis guardada');
        if (after) after();
        return undefined;
      },
    });
  };
  const patientCell = (p) => (p
    ? `<a href="${patientHref(p.id)}" class="cell-user">${avatarFor(p)}<div><strong>${esc(fullName(p))}</strong><small>${esc(idLine(p))}</small></div></a>`
    : '<span class="muted">Paciente eliminado</span>');

  const pageHead = (title, subtitle, actions = '') =>
    `<div class="page-head"><div><h1>${esc(title)}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div><div class="page-actions">${actions}</div></div>`;

  const statTile = (tone, ic, value, label) =>
    `<div class="card stat"><div class="ico ico-${tone}">${icon(ic)}</div><div><div class="val">${value}</div><div class="lbl">${label}</div></div></div>`;

  const ring = (value, total, color, label) => {
    const r = 42; const c = 2 * Math.PI * r;
    const pct = total ? Math.min(1, value / total) : 0;
    return `<div class="ring"><svg viewBox="0 0 100 100" width="100" height="100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" fill="none" stroke-width="9" style="stroke:var(--track)"/><circle cx="50" cy="50" r="${r}" fill="none" stroke-width="9" stroke-linecap="round" style="stroke:${color}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - pct)).toFixed(2)}"/></svg><span>${label}</span></div>`;
  };
  const compactMoney = (n) => {
    const v = Number(n) || 0;
    if (Math.abs(v) < 10000) return money(v).replace(/,00$/, '');
    const text = new Intl.NumberFormat('es-VE', { notation: 'compact', maximumFractionDigits: 1 }).format(v);
    return money(0).startsWith('Bs') ? `Bs. ${text}` : `$${text}`;
  };

  const can = (perm) => App.can(perm);
  const csvFile = (name, rows, columns, module) => {
    downloadFile(name, toCSV(rows, columns), 'text/csv;charset=utf-8');
    DB.log('exportar', module, `Exportación CSV (${rows.length} filas)`);
  };

  /* ---------- Formularios reutilizables ---------- */
  const patientForm = (p = {}) => `
    <div class="form-grid">
      <label class="field"><span>Nombre <span class="req">*</span></span><input name="firstName" required value="${esc(p.firstName)}" autocomplete="off"></label>
      <label class="field"><span>Apellido <span class="req">*</span></span><input name="lastName" required value="${esc(p.lastName)}" autocomplete="off"></label>
      <label class="field"><span>Cédula <span class="req" data-dni-req>*</span></span><input name="dni" required value="${esc(p.dni)}" placeholder="V-12345678"><small class="hint" data-dni-hint hidden>Opcional: menor de 9 años.</small></label>
      <label class="field">N.º de historia clínica<input name="record" maxlength="20" value="${esc(p.id ? p.record : DB.nextRecordNumber())}" placeholder="${esc(DB.nextRecordNumber())}" autocomplete="off"><small class="hint">Se asigna solo. Cámbialo si ya usas tus propios números de carpeta.</small></label>
      <label class="field">Fecha de nacimiento<input type="date" name="birthDate" value="${esc(p.birthDate)}"></label>
      <label class="field">Sexo<select name="sex"><option value="">—</option>${options([{ id: 'F', n: 'Femenino' }, { id: 'M', n: 'Masculino' }], p.sex, (x) => x.n)}</select></label>
      <label class="field"><span>Teléfono <span class="req" data-phone-req>*</span></span><input name="phone" required inputmode="tel" value="${esc(p.phone)}" placeholder="0414-1234567"></label>
      <fieldset class="rep-box full" data-rep hidden>
        <legend>${icon('users')}Representante <small>(paciente menor de edad)</small></legend>
        <div class="form-grid">
          <label class="field"><span>Nombre <span class="req">*</span></span><input name="repFirstName" value="${esc(p.repFirstName)}" autocomplete="off"></label>
          <label class="field"><span>Apellido <span class="req">*</span></span><input name="repLastName" value="${esc(p.repLastName)}" autocomplete="off"></label>
          <label class="field"><span>Cédula <span class="req">*</span></span><input name="repDni" value="${esc(p.repDni)}" placeholder="V-12345678"></label>
          <label class="field"><span>Teléfono <span class="req">*</span></span><input name="repPhone" inputmode="tel" value="${esc(p.repPhone)}" placeholder="0414-1234567"></label>
          <label class="field full">Parentesco<select name="repRelation"><option value="">—</option>${REP_RELATIONS.map((r) => `<option ${p.repRelation === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
        </div>
      </fieldset>
      <label class="field full">Motivo de consulta<textarea name="reason" rows="2" placeholder="Ej: dolor en una muela, control, limpieza, sangrado de encías…">${esc(p.reason)}</textarea></label>
      <label class="field full">Correo<input type="email" name="email" value="${esc(p.email)}"></label>
      <label class="field full">Dirección<input name="address" value="${esc(p.address)}"></label>
      <label class="field">Seguro médico<input name="insurance" value="${esc(p.insurance)}" placeholder="Particular"></label>
      <label class="field">N.º de póliza<input name="insuranceNumber" value="${esc(p.insuranceNumber)}"></label>
      <label class="field">Alergias<input name="allergies" value="${esc(p.allergies)}" placeholder="Ninguna conocida"></label>
      <label class="field">Medicación actual<input name="medications" value="${esc(p.medications)}"></label>
      <label class="field full">Antecedentes médicos<input name="conditions" value="${esc(p.conditions)}" placeholder="Diabetes, hipertensión, embarazo…"></label>
      <label class="field full">Observaciones<textarea name="notes">${esc(p.notes)}</textarea></label>
    </div>`;

  const openPatientModal = (p, after) => openModal({
    title: p ? 'Editar paciente' : 'Nuevo paciente', size: 'lg', body: patientForm(p || {}),
    submitLabel: p ? 'Guardar cambios' : 'Registrar paciente',
    // Con la fecha de nacimiento se sabe si es menor: aparece el representante y, si tiene menos de 9 años, la cédula es opcional.
    onMount: (form) => {
      const adapt = () => {
        const age = form.birthDate.value ? ageFrom(form.birthDate.value) : null;
        const minor = age !== null && age < MINOR_AGE;
        const noId = age !== null && age < ID_OPTIONAL_AGE;
        form.querySelector('[data-rep]').hidden = !minor;
        ['repFirstName', 'repLastName', 'repDni', 'repPhone'].forEach((n) => { form[n].required = minor; });
        form.dni.required = !noId;
        form.querySelector('[data-dni-req]').hidden = noId;
        form.querySelector('[data-dni-hint]').hidden = !noId;
        form.phone.required = !minor;
        form.querySelector('[data-phone-req]').hidden = minor;
      };
      form.birthDate.addEventListener('change', adapt);
      form.birthDate.addEventListener('input', adapt);
      adapt();
    },
    onSubmit: async (data, form) => {
      const dni = data.dni.trim().toUpperCase();
      const age = data.birthDate ? ageFrom(data.birthDate) : null;
      const minor = age !== null && age < MINOR_AGE;
      if (!dni && !(age !== null && age < ID_OPTIONAL_AGE)) { toast('Escribe la cédula. Solo es opcional para menores de 9 años.', 'err'); form.dni.focus(); return false; }
      if (minor && !data.phone.trim()) data.phone = data.repPhone.trim();
      if (!minor) ['repFirstName', 'repLastName', 'repDni', 'repPhone', 'repRelation'].forEach((n) => { data[n] = ''; });
      else data.repDni = data.repDni.trim().toUpperCase();
      const dup = dni && DB.all('patients').find((x) => String(x.dni || '').toUpperCase() === dni && (!p || x.id !== p.id));
      if (dup) { toast(`Ya existe un paciente con la cédula ${dni}: ${fullName(dup)}.`, 'err'); return false; }
      let number = String(data.record || '').trim().slice(0, 20) || (p && p.record) || '';
      // Paciente nuevo con el número sugerido (o vacío): el servidor da el siguiente, sin repetir entre equipos.
      if (!p && (!number || number === form.record.defaultValue)) number = await DB.reserveRecordNumber();
      const sameNumber = DB.all('patients').find((x) => DB.sameRecord(x.record, number) && (!p || x.id !== p.id));
      if (sameNumber) { toast(`El N.º de historia ${number} ya es de ${fullName(sameNumber)}. Usa otro número.`, 'err'); return false; }
      const record = { ...data, dni, record: number };
      if (p) {
        DB.update('patients', p.id, record, `Paciente ${record.lastName}, ${record.firstName} actualizado`);
        toast('Paciente actualizado');
        if (after) after(p.id);
      } else {
        const created = DB.insert('patients', { ...record, createdAt: isoDate() }, `Paciente ${record.lastName}, ${record.firstName} registrado`);
        toast(`Paciente registrado · HC ${record.record}`);
        if (after) after(created.id);
      }
      return undefined;
    },
  });

  const openAppointmentModal = (appt, preset = {}, after) => {
    const me = DB.currentUser();
    const defaultDentist = preset.dentistId || (me && isDentist(me) ? me.id : '');
    const a = appt || { date: preset.date || isoDate(), time: preset.time || '09:00', duration: 30, status: 'programada', patientId: preset.patientId || '', dentistId: defaultDentist };
    if (!DB.all('patients').length) { toast('Primero registra un paciente.', 'err'); return; }
    openModal({
      title: appt ? 'Editar cita' : 'Nueva cita',
      body: `<div class="form-grid">
        <label class="field full"><span>Paciente <span class="req">*</span></span><select name="patientId" required><option value="">Elige un paciente</option>${options(sortedPatients(), a.patientId, fullName)}</select></label>
        <label class="field full"><span>Odontólogo/a <span class="req">*</span></span><select name="dentistId" required><option value="">Elige un profesional</option>${options(dentists(), a.dentistId, (u) => `${u.firstName} ${u.lastName}${u.specialty ? ` · ${u.specialty}` : ''}`)}</select></label>
        <label class="field"><span>Fecha <span class="req">*</span></span><input type="date" name="date" required value="${esc(a.date)}"></label>
        <label class="field"><span>Hora <span class="req">*</span></span><input type="time" name="time" required step="900" value="${esc(a.time)}"></label>
        <label class="field">Duración<select name="duration">${options([15, 30, 45, 60, 90, 120].map((m) => ({ id: String(m) })), String(a.duration), (x) => `${x.id} min`)}</select></label>
        <label class="field">Estado<select name="status">${options(Object.keys(DB.APPT_STATUS).map((k) => ({ id: k })), a.status, (x) => DB.APPT_STATUS[x.id])}</select></label>
        <label class="field full">Motivo / tratamiento<select name="treatmentId"><option value="">Consulta general</option>${options(DB.all('treatments'), a.treatmentId, (t) => t.name)}</select></label>
        <label class="field full">Notas<textarea name="notes">${esc(a.notes)}</textarea></label>
      </div>`,
      submitLabel: appt ? 'Guardar cambios' : 'Agendar cita',
      onSubmit: (data) => {
        const record = { ...data, duration: Number(data.duration) };
        const clash = DB.all('appointments').find((x) => x.id !== (appt && appt.id) && x.dentistId === record.dentistId && x.date === record.date && x.time === record.time && x.status !== 'cancelada');
        if (clash) { toast(`${userName(record.dentistId)} ya tiene una cita el ${fmtDate(record.date)} a las ${record.time}.`, 'err'); return false; }
        const p = patientById(record.patientId);
        if (appt) { DB.update('appointments', appt.id, record, `Cita de ${fullName(p)} actualizada`); toast('Cita actualizada'); }
        else { DB.insert('appointments', record, `Cita para ${fullName(p)} el ${fmtDate(record.date)} a las ${record.time}`); toast('Cita agendada'); }
        if (after) after();
        return undefined;
      },
    });
  };

  /* ---------- Cashea: inicial + cuotas sin interés cada 14 días ---------- */
  // El paciente paga la inicial en el consultorio y el resto en cuotas iguales. La inicial depende de su nivel
  // en la app de Cashea; la comisión es la del contrato de cada consultorio (se ajusta en Configuración).
  const CASHEA = 'Cashea';
  const CASHEA_INITIALS = [20, 25, 30, 40, 50, 60, 70];
  const CASHEA_COUNTS = [3, 6];
  const casheaConf = () => {
    const s = DB.settings();
    const initialPct = CASHEA_INITIALS.includes(Number(s.casheaInitial)) ? Number(s.casheaInitial) : 40;
    const count = CASHEA_COUNTS.includes(Number(s.casheaCount)) ? Number(s.casheaCount) : 3;
    const days = Math.min(31, Math.max(7, Math.round(Number(s.casheaDays) || 14)));
    const commissionPct = Math.min(30, Math.max(0, Number(s.casheaCommission) || 0));
    return { initialPct, count, days, commissionPct, budget: !!s.casheaBudget };
  };
  /** Reparte el total: inicial de hoy y cuotas iguales (la última absorbe los céntimos que sobran). */
  const casheaPlan = (total, initialPct, count, days, commissionPct, startIso) => {
    const t = U.cents(total);
    const initial = U.cents((t * initialPct) / 100);
    const rest = U.cents(t - initial);
    const each = Math.floor((rest / count) * 100) / 100;
    const start = parseDate(startIso || isoDate());
    const installments = [];
    for (let i = 1; i <= count; i++) {
      installments.push({ n: i, date: isoDate(addDays(start, days * i)), amount: i === count ? U.cents(rest - each * (count - 1)) : each, receivedOn: '' });
    }
    const commission = U.cents((t * commissionPct) / 100);
    return { total: t, initialPct, initial, count, days, commissionPct, commission, net: U.cents(t - commission), installments };
  };
  const casheaPending = () => DB.all('payments').filter((x) => x.cashea && Array.isArray(x.cashea.installments))
    .flatMap((x) => x.cashea.installments.filter((c) => !c.receivedOn).map((c) => ({ pay: x, c })))
    .sort((a, b) => a.c.date.localeCompare(b.c.date));
  const casheaDue = (iso) => {
    const d = U.daysBetween(isoDate(), iso);
    if (d < 0) return `<span class="badge b-danger">Atrasada ${U.plural(-d, 'día', 'días')}</span>`;
    if (d === 0) return '<span class="badge b-warn">Vence hoy</span>';
    return `<span class="badge b-info">En ${U.plural(d, 'día', 'días')}</span>`;
  };
  const casheaTable = (plan, startIso) => `<table class="cashea-table"><thead><tr><th>Pago</th><th>Fecha</th><th class="num">Monto</th></tr></thead><tbody>
      <tr><td>Inicial (${plan.initialPct}%)</td><td>${fmtDate(startIso)}</td><td class="num">${money(plan.initial)}</td></tr>
      ${plan.installments.map((c) => `<tr><td>Cuota ${c.n} de ${plan.count}${c.receivedOn ? ' ✓' : ''}</td><td>${fmtDate(c.date)}</td><td class="num">${money(c.amount)}</td></tr>`).join('')}
    </tbody></table>`;
  const markCasheaReceived = (payId, n, after) => {
    const pay = DB.get('payments', payId);
    if (!pay || !pay.cashea) return;
    const plan = { ...pay.cashea, installments: pay.cashea.installments.map((c) => (c.n === n ? { ...c, receivedOn: isoDate() } : c)) };
    const c = plan.installments.find((x) => x.n === n);
    DB.update('payments', payId, { cashea: plan }, `Cashea: cuota ${n} de ${plan.count} recibida (${money(c ? c.amount : 0)}) · ${fullName(patientById(pay.patientId))}`);
    toast(`Cuota ${n} de ${plan.count} marcada como recibida`);
    if (after) after();
  };

  const openPaymentModal = (preset = {}, after) => {
    const patientBudgets = (pid) => DB.all('budgets').filter((b) => b.patientId === pid && b.status !== 'rechazado');
    if (!DB.all('patients').length) { toast('Primero registra un paciente.', 'err'); return; }
    // Con tasa del dólar se puede cobrar en cualquiera de las dos monedas; el saldo se lleva en la moneda de la clínica.
    // Se usa la tasa que regía en la fecha del cobro (un pago de hace días se convierte con la tasa de ese día).
    const now = window.Rates ? Rates.current() : null;
    const base = window.Rates ? Rates.base() : 'USD';
    const curFor = (method) => (Rates.BS_METHODS.includes(method) ? 'VES' : 'USD');
    let r = now;
    let rOld = false; // la fecha es más vieja que la historia guardada: se usa la tasa de hoy
    const rateFor = (day) => { const x = Rates.on(day); rOld = !x; return x || now; };
    let cur = now ? curFor('Pago móvil') : base;
    let curTouched = false;
    let payAll = null; // { value, balance, rate }: se cobró el saldo completo con el botón
    openModal({
      title: 'Registrar cobro',
      body: `<div class="form-grid">
        <label class="field full"><span>Paciente <span class="req">*</span></span><select name="patientId" required><option value="">Elige un paciente</option>${options(sortedPatients(), preset.patientId, fullName)}</select></label>
        <label class="field full">Presupuesto asociado<select name="budgetId"></select></label>
        <label class="field">Método de pago<select name="method">${options(DB.PAYMENT_METHODS.map((m) => ({ id: m })), 'Pago móvil', (x) => x.id)}</select></label>
        <label class="field"><span>Fecha <span class="req">*</span></span><input type="date" name="date" required value="${isoDate()}"></label>
        ${now ? `<div class="field full" data-cur-box><span>Moneda en que paga</span><div class="seg seg-full" role="group" aria-label="Moneda en que paga">${['USD', 'VES'].map((c) => `<button type="button" data-cur="${c}">${c === 'VES' ? 'Bolívares (Bs.)' : 'Dólares ($)'}</button>`).join('')}</div></div>` : ''}
        <label class="field"><span data-amount-label>Monto <span class="req">*</span></span><input type="number" name="amount" min="0.01" step="0.01" inputmode="decimal" required></label>
        <div class="cashea-box full" data-cashea hidden>
          <div class="form-grid">
            <label class="field">Inicial del paciente<select name="casheaInitial">${CASHEA_INITIALS.map((v) => `<option value="${v}" ${v === casheaConf().initialPct ? 'selected' : ''}>${v}%</option>`).join('')}</select><small class="hint">Según su nivel en la app de Cashea.</small></label>
            <label class="field">Cuotas<select name="casheaCount">${CASHEA_COUNTS.map((v) => `<option value="${v}" ${v === casheaConf().count ? 'selected' : ''}>${v} cuotas cada ${casheaConf().days} días</option>`).join('')}</select></label>
          </div>
          <div data-cashea-plan aria-live="polite"></div>
        </div>
        <label class="field">Referencia<input name="reference" placeholder="Opcional"></label>
        ${now ? '<p class="pay-equiv full" data-pay-equiv aria-live="polite"></p>' : ''}
        <label class="field full">Concepto<input name="concept" placeholder="Abono, cuota, pago total…"></label>
      </div>`,
      submitLabel: 'Registrar cobro',
      onMount: (form) => {
        const balanceOf = () => (form.patientId.value ? DB.patientBalance(form.patientId.value).balance : 0);
        const inCur = (amount) => (cur === base ? U.cents(amount) : Rates.toOther(amount, r.rate));
        const isCashea = () => form.method.value === CASHEA;
        const paintCashea = () => {
          const box = form.querySelector('[data-cashea]');
          box.hidden = !isCashea();
          const curBox = form.querySelector('[data-cur-box]');
          if (curBox) curBox.hidden = isCashea();
          if (!isCashea()) return;
          const total = Number(form.amount.value) || 0;
          const conf = casheaConf();
          const out = form.querySelector('[data-cashea-plan]');
          if (!(total > 0)) { out.innerHTML = '<p class="hint no-margin">Escribe el total de la compra y te calculo la inicial y las cuotas.</p>'; return; }
          const plan = casheaPlan(total, Number(form.casheaInitial.value), Number(form.casheaCount.value), conf.days, conf.commissionPct, form.date.value);
          out.innerHTML = `<div class="cashea-sum"><div><small>Paga hoy</small><strong>${money(plan.initial)}</strong></div><div><small>${plan.count} cuotas de</small><strong>${money(plan.installments[0].amount)}</strong></div>${plan.commissionPct ? `<div><small>Te queda (comisión ${plan.commissionPct}%)</small><strong>${money(plan.net)}</strong></div>` : ''}</div>
            ${casheaTable(plan, form.date.value)}
            ${plan.commissionPct ? '' : '<p class="hint no-margin">Pon el % de comisión de tu contrato en Configuración para ver cuánto te queda neto.</p>'}`;
        };
        const paint = () => {
          if (isCashea() && cur !== base) { cur = base; }
          paintCashea();
          form.querySelector('[data-amount-label]').innerHTML = `${isCashea() ? 'Total de la compra' : 'Monto'}${r ? ` en ${cur === 'VES' ? 'Bs.' : '$'}` : ''} <span class="req">*</span>`;
          const balance = balanceOf();
          form.amount.placeholder = balance > 0 ? `Saldo pendiente: ${money(inCur(balance), cur)}` : '';
          if (!r) return;
          form.querySelectorAll('[data-cur]').forEach((btn) => { btn.classList.toggle('active', btn.dataset.cur === cur); btn.setAttribute('aria-pressed', String(btn.dataset.cur === cur)); });
          const typed = Number(form.amount.value) || 0;
          const parts = [];
          if (typed > 0) parts.push(`Equivale a <strong>${cur === base ? money(Rates.toOther(typed, r.rate), Rates.other()) : money(Rates.fromOther(typed, r.rate), base)}</strong>`);
          parts.push(`${esc(Rates.label(r.mode))} Bs. ${Rates.fmtRate(r.rate, 4)}${r.date ? ` (${fmtDate(r.date)})` : ''}`);
          if (rOld) parts.push('no hay tasa guardada de esa fecha: se usa la de hoy');
          form.querySelector('[data-pay-equiv]').innerHTML = `${parts.join(' · ')}${balance > 0 ? ` · <button type="button" class="link-btn" data-pay-all>Cobrar todo el saldo (${money(inCur(balance), cur)})</button>` : ''}`;
        };
        const setPayAll = () => {
          const balance = balanceOf();
          form.amount.value = inCur(balance).toFixed(2);
          payAll = { value: form.amount.value, balance: U.cents(balance), rate: r ? r.rate : 0 };
        };
        const fill = () => {
          payAll = null;
          const pid = form.patientId.value;
          const list = pid ? patientBudgets(pid) : [];
          form.budgetId.innerHTML = '<option value="">Sin presupuesto (abono a cuenta)</option>' + list.map((b) => `<option value="${b.id}" ${preset.budgetId === b.id ? 'selected' : ''}>#${b.number} · ${money(DB.budgetTotal(b))} · ${DB.BUDGET_STATUS[b.status]}</option>`).join('');
          paint();
        };
        form.patientId.addEventListener('change', fill);
        form.amount.addEventListener('input', paint);
        form.casheaInitial.addEventListener('change', paint);
        form.casheaCount.addEventListener('change', paint);
        form.date.addEventListener('change', () => {
          if (!now) { paint(); return; }
          r = rateFor(form.date.value);
          // Si estaba puesto "todo el saldo", se recalcula con la tasa de esa fecha.
          if (payAll && form.amount.value === payAll.value && payAll.rate !== r.rate) setPayAll();
          paint();
        });
        // Pago móvil, transferencia, punto o efectivo en Bs. se proponen en bolívares (si no se eligió la moneda a mano).
        form.method.addEventListener('change', () => {
          if (isCashea()) { paint(); return; }
          if (r && !curTouched && curFor(form.method.value) !== cur) { cur = curFor(form.method.value); form.amount.value = ''; }
          paint();
        });
        form.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-cur]');
          if (btn) { if (btn.dataset.cur !== cur) { cur = btn.dataset.cur; form.amount.value = ''; } curTouched = true; paint(); form.amount.focus(); return; }
          if (e.target.closest('[data-pay-all]')) { setPayAll(); paint(); }
        });
        fill();
      },
      onSubmit: async (data, form) => {
        const typed = U.cents(data.amount);
        if (!(typed > 0)) { toast('Escribe un monto mayor a cero.', 'err'); return false; }
        let amount = typed;
        const extra = {};
        if (now) r = rateFor(data.date); // por si la fecha cambió sin avisar
        if (r) Object.assign(extra, { rate: r.rate, rateDate: r.date || isoDate(), rateMode: r.mode });
        if (r && cur !== base) { amount = Rates.fromOther(typed, r.rate); Object.assign(extra, { paidCurrency: cur, paidAmount: typed }); }
        // "Cobrar todo el saldo" deja el saldo exacto en cero aunque la conversión redondee.
        if (payAll && form.amount.value === payAll.value && payAll.rate === r.rate && cur !== base) amount = payAll.balance;
        if (!(amount > 0)) { toast('El monto es demasiado pequeño.', 'err'); return false; }
        const b = data.budgetId ? DB.get('budgets', data.budgetId) : null;
        const casheaInitial = data.casheaInitial; const casheaCount = data.casheaCount;
        delete data.casheaInitial; delete data.casheaCount;
        if (data.method === CASHEA) {
          const conf = casheaConf();
          extra.cashea = casheaPlan(amount, Number(casheaInitial), Number(casheaCount), conf.days, conf.commissionPct, data.date);
        }
        const autoConcept = extra.cashea ? `Cashea · inicial ${extra.cashea.initialPct}% + ${extra.cashea.count} cuotas${b ? ` · presupuesto #${b.number}` : ''}` : (b ? `Pago presupuesto #${b.number}` : 'Abono a cuenta');
        const record = { ...data, amount, ...extra, concept: data.concept || autoConcept, receipt: await DB.reserveReceipt() };
        const p = patientById(record.patientId);
        DB.insert('payments', record, `Cobro de ${extra.paidCurrency ? `${money(typed, cur)} (${money(amount)})` : money(amount)} a ${fullName(p)}`);
        toast(`Cobro registrado · recibo ${record.receipt}`);
        if (after) after();
        return undefined;
      },
    });
  };

  const openBudgetModal = (budget, preset = {}, after) => {
    const b = budget ? JSON.parse(JSON.stringify(budget)) : {
      patientId: preset.patientId || '', dentistId: preset.dentistId || '', date: isoDate(), status: 'pendiente', discount: 0,
      notes: preset.notes || '', items: preset.items ? JSON.parse(JSON.stringify(preset.items)) : [],
    };
    const treatments = DB.all('treatments');
    if (!DB.all('patients').length) { toast('Primero registra un paciente.', 'err'); return; }
    if (!treatments.length && !b.items.length) { toast('Primero carga tus tratamientos en el catálogo.', 'err'); App.go('tratamientos'); return; }
    openModal({
      title: budget ? `Editar presupuesto #${budget.number}` : 'Nuevo presupuesto', size: 'lg',
      body: `<div class="form-grid">
        <label class="field"><span>Paciente <span class="req">*</span></span><select name="patientId" required><option value="">Elige un paciente</option>${options(sortedPatients(), b.patientId, fullName)}</select></label>
        <label class="field"><span>Odontólogo/a <span class="req">*</span></span><select name="dentistId" required><option value="">Elige un profesional</option>${options(dentists(), b.dentistId, (u) => `${u.firstName} ${u.lastName}`)}</select></label>
        <label class="field">Fecha<input type="date" name="date" value="${esc(b.date)}"></label>
        <label class="field">Estado<select name="status">${options(Object.keys(DB.BUDGET_STATUS).map((k) => ({ id: k })), b.status, (x) => DB.BUDGET_STATUS[x.id])}</select></label>
        <div class="full stack">
          <div class="item-adder">
            <label class="field grow">Agregar tratamiento<select data-add-t><option value="">Elige del catálogo…</option>${options(treatments, '', (t) => `${t.name} — ${money(t.price)}`)}</select></label>
            <label class="field tooth-input">Pieza<input data-add-tooth placeholder="Ej: 16" inputmode="numeric"></label>
            <button type="button" class="btn" data-add-item>${icon('plus')}Agregar</button>
          </div>
          <div class="table-wrap card flat"><table><thead><tr><th>Tratamiento</th><th>Pieza</th><th>Cant.</th><th>Precio</th><th class="num">Subtotal</th><th><span class="sr-only">Quitar</span></th></tr></thead><tbody data-items></tbody></table></div>
        </div>
        <label class="field">Descuento (%)<input type="number" name="discount" min="0" max="100" value="${esc(b.discount)}"></label>
        <div class="field total-field"><span class="muted">Total</span><strong data-total></strong></div>
        <label class="field full">Observaciones<textarea name="notes">${esc(b.notes)}</textarea></label>
      </div>`,
      submitLabel: budget ? 'Guardar cambios' : 'Crear presupuesto',
      onMount: (form) => {
        const tbody = form.querySelector('[data-items]');
        const totalEl = form.querySelector('[data-total]');
        const paintTotal = () => { totalEl.textContent = money(DB.budgetTotal({ items: b.items, discount: form.discount.value })); };
        const paint = () => {
          tbody.innerHTML = b.items.length ? b.items.map((it, i) => `<tr>
              <td>${esc(it.description)}</td>
              <td><input data-i="${i}" data-k="tooth" value="${esc(it.tooth)}" class="cell-input sm" aria-label="Pieza"></td>
              <td><input type="number" min="1" data-i="${i}" data-k="qty" value="${it.qty}" class="cell-input sm" aria-label="Cantidad"></td>
              <td><input type="number" min="0" step="0.01" data-i="${i}" data-k="price" value="${it.price}" class="cell-input" aria-label="Precio"></td>
              <td class="num money">${money(it.qty * it.price)}</td>
              <td><div class="act"><button type="button" class="del" data-rm="${i}" aria-label="Quitar">${icon('trash')}</button></div></td></tr>`).join('')
            : '<tr><td colspan="6" class="empty">Agrega tratamientos desde el catálogo.</td></tr>';
          paintTotal();
        };
        form.querySelector('[data-add-item]').addEventListener('click', () => {
          const select = form.querySelector('[data-add-t]');
          const t = treatmentById(select.value);
          if (!t) { toast('Elige un tratamiento del catálogo.', 'err'); return; }
          const toothInput = form.querySelector('[data-add-tooth]');
          b.items.push({ treatmentId: t.id, description: t.name, qty: 1, price: Number(t.price) || 0, tooth: toothInput.value.trim() });
          select.value = ''; toothInput.value = '';
          paint();
        });
        tbody.addEventListener('input', (e) => {
          const el = e.target; const i = el.dataset.i;
          if (i === undefined) return;
          b.items[i][el.dataset.k] = el.dataset.k === 'tooth' ? el.value : Number(el.value);
          el.closest('tr').querySelector('.money').textContent = money(b.items[i].qty * b.items[i].price);
          paintTotal();
        });
        tbody.addEventListener('click', (e) => { const rm = e.target.closest('[data-rm]'); if (rm) { b.items.splice(Number(rm.dataset.rm), 1); paint(); } });
        form.discount.addEventListener('input', paintTotal);
        paint();
      },
      onSubmit: async (data) => {
        if (!b.items.length) { toast('Agrega al menos un tratamiento.', 'err'); return false; }
        const record = { ...data, discount: Math.min(100, Math.max(0, Number(data.discount) || 0)), items: b.items };
        const p = patientById(record.patientId);
        if (budget) { DB.update('budgets', budget.id, record, `Presupuesto #${budget.number} actualizado`); toast('Presupuesto actualizado'); }
        else {
          const number = await DB.reserveBudgetNumber();
          DB.insert('budgets', { ...record, number }, `Presupuesto #${number} para ${fullName(p)}`);
          toast(`Presupuesto #${number} creado`);
        }
        if (after) after();
        return undefined;
      },
    });
  };

  /* ---------- Documentos: presupuesto y recibo ---------- */
  const DOC_CSS = 'body{font-family:Figtree,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#10201e;background:#ffffff;margin:0;padding:32px}'
    + '.doc-text p{margin:0 0 10px;line-height:1.55;text-align:justify}.doc-sign{margin-top:24px;display:grid;justify-items:center;gap:4px;text-align:center}.doc-sign img{max-width:300px;width:100%;border-bottom:1px solid #10201e}.doc-sign small{color:#5d7370}'
    + '.doc{max-width:760px;margin:0 auto;display:grid;gap:16px}.doc-head{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-bottom:14px;border-bottom:3px solid #0d9488}'
    + '.doc-brand{font-size:20px;font-weight:800;display:block;color:#0f766e}small{color:#5d7370;display:block}.doc-num{text-align:right}'
    + '.doc-num span{display:block;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#5d7370;font-weight:700}.doc-num strong{font-size:18px;display:block}'
    + '.doc-meta{display:grid;grid-template-columns:110px 1fr;gap:6px 12px;margin:0}.doc-meta dt{color:#5d7370}.doc-meta dd{margin:0;font-weight:600}'
    + 'table{width:100%;border-collapse:collapse}th,td{padding:9px;border-bottom:1px solid #dce6e4;text-align:left}th{background:#f5f8f8;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#5d7370}'
    + '.num{text-align:right}.doc-total{text-align:right;display:grid;gap:4px;justify-items:end}.doc-total strong{font-size:22px;color:#0f766e}'
    + '.rx-cols{display:grid;grid-template-columns:1fr 1fr;gap:20px}.rx-cols section{border:1px solid #dce6e4;border-radius:12px;padding:14px 16px}.rx-title{margin:0 0 8px;font-size:18px;color:#0f766e}.rx-list{margin:0;padding-left:20px;display:grid;gap:10px}.rx-list strong,.rx-list span{display:block}.rx-list span{color:#3c4f4c}.rx-extra{margin:12px 0 0;padding-top:10px;border-top:1px dashed #dce6e4;white-space:pre-wrap}.rx-sign{margin-top:36px}.rx-line{width:260px;border-bottom:1px solid #10201e;height:40px}@media (max-width:560px){.rx-cols{grid-template-columns:1fr}}'
    + '.doc-cashea{margin:0;padding:10px 12px;border-radius:10px;background:#f2eeff;color:#3b2a75;font-size:13.5px}.cashea-table th,.cashea-table td{padding:6px 9px}'
    + '.doc-equiv{margin:0;color:#3c4f4c;font-size:13.5px}.doc-total+.doc-equiv{text-align:right}'
    + '.doc-amount{font-size:34px;font-weight:800;color:#0f766e}.doc-foot{color:#5d7370;font-size:12.5px;margin:0}p{margin:0}.table-wrap{overflow:visible}@media print{body{padding:0}}';

  const clinicLine = (s) => [s.address, s.phone, s.email, s.rif ? `RIF ${s.rif}` : ''].filter(Boolean).map(esc).join(' · ');

  const budgetDoc = (b) => {
    const s = DB.settings(); const p = patientById(b.patientId);
    const subtotal = b.items.reduce((acc, it) => acc + it.qty * it.price, 0);
    return `
      <header class="doc-head"><div><strong class="doc-brand">${esc(s.clinicName)}</strong><small>${clinicLine(s)}</small></div>
        <div class="doc-num"><span>Presupuesto</span><strong>N.º ${b.number}</strong><small>${fmtDate(b.date)}</small></div></header>
      <dl class="doc-meta"><dt>Paciente</dt><dd>${esc(fullName(p))}${p ? ` · ${esc(idLine(p))}` : ''}</dd><dt>Profesional</dt><dd>${esc(userName(b.dentistId))}</dd><dt>Estado</dt><dd>${esc(DB.BUDGET_STATUS[b.status])}</dd></dl>
      <div class="table-wrap"><table><thead><tr><th>Tratamiento</th><th>Pieza</th><th class="num">Cant.</th><th class="num">Precio</th><th class="num">Subtotal</th></tr></thead><tbody>
      ${b.items.map((it) => `<tr><td>${esc(it.description)}</td><td>${esc(it.tooth || '—')}</td><td class="num">${it.qty}</td><td class="num">${money(it.price)}</td><td class="num">${money(it.qty * it.price)}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="doc-total"><span>Subtotal: ${money(subtotal)}</span>${b.discount ? `<span>Descuento ${b.discount}%: −${money((subtotal * b.discount) / 100)}</span>` : ''}<strong>Total: ${money(DB.budgetTotal(b))}</strong></div>
      ${(() => {
        const r = window.Rates ? Rates.current() : null;
        if (!r) return '';
        return `<p class="doc-equiv">Equivale a <strong>${esc(Rates.equiv(DB.budgetTotal(b), r.rate))}</strong> · ${esc(Rates.rateLine(r))}.${Rates.base() === 'USD' ? ' Si paga en bolívares, se calcula con la tasa del día del pago.' : ''}</p>`;
      })()}
      ${(() => {
        const c = casheaConf();
        if (!c.budget || !(DB.budgetTotal(b) > 0)) return '';
        const plan = casheaPlan(DB.budgetTotal(b), c.initialPct, c.count, c.days, 0);
        return `<p class="doc-cashea"><strong>Con Cashea:</strong> inicial de ${money(plan.initial)} (${plan.initialPct}%) y ${plan.count} cuotas de ${money(plan.installments[0].amount)} cada ${plan.days} días, sin intereses. La inicial puede variar según tu nivel en Cashea.</p>`;
      })()}
      ${b.notes ? `<p><strong>Observaciones:</strong> ${esc(b.notes)}</p>` : ''}
      <p class="doc-foot">Presupuesto válido por 30 días. ${esc(s.receiptFooter)}</p>`;
  };

  const receiptDoc = (pay) => {
    const s = DB.settings(); const p = patientById(pay.patientId);
    return `
      <header class="doc-head"><div><strong class="doc-brand">${esc(s.clinicName)}</strong><small>${clinicLine(s)}</small></div>
        <div class="doc-num"><span>Recibo</span><strong>${esc(pay.receipt)}</strong><small>${fmtDate(pay.date)}</small></div></header>
      <p>${p && isMinor(p) && repName(p)
        ? `Recibimos de <strong>${esc(repName(p))}</strong>${p.repDni ? ` (C.I. ${esc(p.repDni)})` : ''}, en representación de <strong>${esc(fullName(p))}</strong> (${esc(idLine(p))}), la cantidad de:`
        : `Recibimos de <strong>${esc(fullName(p))}</strong>${p ? ` (${esc(idLine(p))})` : ''} ${pay.cashea ? 'la inicial de su compra con Cashea:' : 'la cantidad de:'}`}</p>
      ${pay.cashea ? `<div class="doc-amount">${money(pay.cashea.initial)}</div>
      <p class="doc-equiv">Total de la compra: <strong>${money(pay.amount)}</strong>. El resto (${money(U.cents(pay.amount - pay.cashea.initial))}) lo paga en ${pay.cashea.count} cuotas con Cashea.${pay.rate ? ` La inicial equivale a ${esc(Rates.equiv(pay.cashea.initial, pay.rate))} · ${esc(Rates.rateLine({ rate: pay.rate, date: pay.rateDate, mode: pay.rateMode }))}` : ''}</p>` : `<div class="doc-amount">${pay.paidCurrency ? money(pay.paidAmount, pay.paidCurrency) : money(pay.amount)}</div>`}
      ${pay.rate && !pay.cashea ? `<p class="doc-equiv">Equivale a <strong>${pay.paidCurrency ? money(pay.amount) : esc(Rates.equiv(pay.amount, pay.rate))}</strong> · ${esc(Rates.rateLine({ rate: pay.rate, date: pay.rateDate, mode: pay.rateMode }))}</p>` : ''}
      <dl class="doc-meta"><dt>Concepto</dt><dd>${esc(pay.concept)}</dd><dt>Método</dt><dd>${esc(pay.method)}${pay.reference ? ` · ref. ${esc(pay.reference)}` : ''}</dd></dl>
      ${pay.cashea ? `<p><strong>Plan de pagos con Cashea</strong> (sin intereses), cuotas cada ${pay.cashea.days} días:</p>${casheaTable(pay.cashea, pay.date)}` : ''}
      <p class="doc-foot">${esc(s.receiptFooter)}</p>`;
  };

  /* ---------- Consentimiento informado con firma digitalizada ---------- */
  // Texto por defecto (cada consultorio lo puede cambiar en Configuración). {declarante} se arma solo:
  // el paciente si es mayor de edad, o su representante si es menor.
  const DEFAULT_CONSENT = [
    '{declarante}, declaro que el equipo de {clinica} me explicó de forma clara y comprensible el diagnóstico, el tratamiento odontológico propuesto, sus alternativas, beneficios, riesgos y posibles complicaciones.',
    'Autorizo al odontólogo tratante a realizar los exámenes necesarios para el diagnóstico, incluidas radiografías, y los tratamientos indicados, con aplicación de anestesia local cuando haga falta. Entiendo que la odontología no es una ciencia exacta y que no se pueden garantizar resultados, porque cada organismo responde de forma distinta.',
    'Sé que pueden presentarse molestias o efectos adversos como dolor, inflamación, sangrado, sensibilidad, infección, limitación temporal para abrir la boca, reacciones a medicamentos o fracturas. También sé que no realizar el tratamiento puede traer complicaciones como dolor, infecciones o la pérdida de piezas dentales.',
    'Me comprometo a seguir las indicaciones del profesional, mantener una buena higiene bucal y asistir a los controles. Si durante el tratamiento surge una situación imprevista, autorizo al profesional a tomar las medidas necesarias para resolverla.',
    'Autorizo la toma de fotografías y registros clínicos, que se guardan en privado en la historia clínica. Solo podrán usarse con fines académicos o de difusión con mi autorización expresa y sin revelar la identidad del paciente.',
    'Tuve la oportunidad de hacer preguntas y todas fueron respondidas. Firmo este consentimiento de manera libre y voluntaria el {fecha}.',
  ].join('\n\n');
  const consentTemplate = () => String(DB.settings().consentText || '').trim() || DEFAULT_CONSENT;
  /** Texto final del consentimiento con los datos del paciente y de quien firma. */
  const fillConsent = (template, p, signer) => {
    const s = DB.settings();
    const declarante = signer.role === 'representante'
      ? `Yo, ${signer.name || '____________'}, titular de la cédula de identidad ${signer.dni || '____________'}, en mi carácter de representante${signer.relation ? ` (${signer.relation.toLowerCase()})` : ''} de ${p.firstName} ${p.lastName}${p.dni ? `, C.I. ${p.dni}` : ''}`
      : `Yo, ${signer.name || `${p.firstName} ${p.lastName}`}, titular de la cédula de identidad ${signer.dni || p.dni || '____________'}`;
    return template
      .replace(/\{declarante\}/g, declarante)
      .replace(/\{paciente\}/g, `${p.firstName} ${p.lastName}`)
      .replace(/\{cedula\}/g, p.dni || '')
      .replace(/\{clinica\}/g, s.clinicName || 'el consultorio')
      .replace(/\{fecha\}/g, (() => { const t = fmtDateLong(new Date()); return t.charAt(0).toLowerCase() + t.slice(1); })());
  };
  const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('');
  const consentDoc = (c) => {
    const s = DB.settings(); const p = patientById(c.patientId);
    return `
      <header class="doc-head"><div><strong class="doc-brand">${esc(s.clinicName)}</strong><small>${clinicLine(s)}</small></div>
        <div class="doc-num"><span>Consentimiento</span><strong>${esc(c.type || 'Consentimiento informado')}</strong><small>${fmtDate(c.date)}</small></div></header>
      <dl class="doc-meta"><dt>Paciente</dt><dd>${esc(fullName(p))}${p ? ` · ${esc(idLine(p))}` : ''}</dd>
        ${c.signerName ? `<dt>Firma</dt><dd>${esc(c.signerName)}${c.signerDni ? ` · C.I. ${esc(c.signerDni)}` : ''}${c.signerRole === 'representante' ? ` · Representante${c.signerRelation ? ` (${esc(c.signerRelation.toLowerCase())})` : ''}` : ''}</dd>` : ''}</dl>
      <div class="doc-text">${paragraphs(c.text) || `<p>${esc(c.notes || '')}</p>`}</div>
      ${c.signature ? `<div class="doc-sign"><img src="${esc(c.signature)}" alt="Firma"><div>${esc(c.signerName || '')}${c.signerDni ? `<br>C.I. ${esc(c.signerDni)}` : ''}</div><small>Firma digitalizada el ${fmtDateTime(c.signedAt || c.date)}</small></div>`
        : `<p class="doc-foot">${c.signed ? 'Firmado en papel.' : 'Pendiente de firma.'}</p>`}`;
  };
  const showConsent = (c) => c && showDocument(`Consentimiento · ${fullName(patientById(c.patientId))}`, `consentimiento-${c.id}.html`, consentDoc(c));

  /** Recuadro para firmar con el dedo, el lápiz o el mouse. Devuelve funciones para saber si hay firma y obtenerla. */
  const signaturePad = (canvas) => {
    const ctx2 = canvas.getContext('2d');
    let drawing = false; let ink = false; let last = null;
    const fit = () => {
      const r = canvas.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
      ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx2.lineWidth = 2.4; ctx2.lineCap = 'round'; ctx2.lineJoin = 'round'; ctx2.strokeStyle = '#0b1f3a';
      ink = false;
    };
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); canvas.setPointerCapture(e.pointerId); drawing = true; last = pos(e); ctx2.beginPath(); ctx2.arc(last.x, last.y, 1.1, 0, Math.PI * 2); ctx2.fillStyle = '#0b1f3a'; ctx2.fill(); ink = true; });
    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const pt = pos(e); ctx2.beginPath(); ctx2.moveTo(last.x, last.y); ctx2.lineTo(pt.x, pt.y); ctx2.stroke(); last = pt; ink = true;
    });
    const stop = () => { drawing = false; };
    canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop); canvas.addEventListener('pointerleave', stop);
    requestAnimationFrame(fit);
    return {
      clear: fit,
      hasInk: () => ink,
      // PNG de 600 px de ancho como máximo: pesa pocos KB y se guarda con el consentimiento.
      image: () => {
        const scale = Math.min(1, 600 / canvas.width);
        const out = document.createElement('canvas'); out.width = Math.round(canvas.width * scale); out.height = Math.round(canvas.height * scale);
        const o = out.getContext('2d'); o.fillStyle = '#ffffff'; o.fillRect(0, 0, out.width, out.height); o.drawImage(canvas, 0, 0, out.width, out.height);
        return out.toDataURL('image/png');
      },
    };
  };

  const CONSENT_TYPES = ['Consentimiento informado general', 'Extracción dental', 'Endodoncia', 'Implante dental', 'Tratamiento de ortodoncia', 'Blanqueamiento', 'Odontopediatría', 'Uso de datos personales'];
  const consentModal = (p, after) => {
    const minor = isMinor(p);
    const signer = minor
      ? { role: 'representante', name: repName(p), dni: p.repDni || '', relation: p.repRelation || '' }
      : { role: 'paciente', name: `${p.firstName} ${p.lastName}`, dni: p.dni || '', relation: '' };
    let pad = null;
    openModal({
      title: 'Consentimiento informado', size: 'lg', submitLabel: 'Guardar consentimiento firmado',
      body: `<div class="stack">
        <div class="form-grid">
          <label class="field">Tipo<select name="type">${CONSENT_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></label>
          <label class="field">Fecha<input type="date" name="date" value="${isoDate()}"></label>
        </div>
        <div class="consent-text" data-text>${paragraphs(fillConsent(consentTemplate(), p, signer))}</div>
        <div class="form-grid">
          <label class="field"><span>${minor ? 'Firma el representante' : 'Firma el paciente'} <span class="req">*</span></span><input name="signerName" required value="${esc(signer.name)}"></label>
          <label class="field"><span>Cédula de quien firma${minor ? ' <span class="req">*</span>' : ''}</span><input name="signerDni" ${minor ? 'required' : ''} value="${esc(signer.dni)}" placeholder="V-12345678"></label>
        </div>
        <div class="sign-box"><canvas data-pad aria-label="Recuadro para firmar"></canvas><span class="sign-hint">Firma aquí con el dedo</span></div>
        <div class="sign-actions"><button type="button" class="btn btn-sm" data-clear-sign>${icon('x')}Borrar firma</button>
          <label class="field inline"><input type="checkbox" name="paper"> Lo firmó en papel (sin firma digital)</label></div>
        <label class="field">Notas<textarea name="notes" rows="2"></textarea></label>
      </div>`,
      onMount: (form) => {
        pad = signaturePad(form.querySelector('[data-pad]'));
        form.querySelector('[data-clear-sign]').addEventListener('click', () => pad.clear());
        const refresh = () => {
          const who = { ...signer, name: form.signerName.value.trim(), dni: form.signerDni.value.trim().toUpperCase() };
          form.querySelector('[data-text]').innerHTML = paragraphs(fillConsent(consentTemplate(), p, who));
        };
        form.signerName.addEventListener('input', refresh); form.signerDni.addEventListener('input', refresh);
      },
      onSubmit: (d) => {
        const paper = d.paper === 'on';
        if (!paper && !pad.hasInk()) { toast('Falta la firma: pide que firme en el recuadro.', 'err'); return false; }
        const who = { ...signer, name: d.signerName.trim(), dni: String(d.signerDni || '').trim().toUpperCase() };
        DB.insert('consents', {
          patientId: p.id, type: d.type, date: d.date || isoDate(), notes: String(d.notes || '').trim(),
          text: fillConsent(consentTemplate(), p, who), signerName: who.name, signerDni: who.dni, signerRole: who.role, signerRelation: who.relation,
          signature: paper ? '' : pad.image(), signed: true, signedAt: new Date().toISOString(), paper,
        }, `Consentimiento "${d.type}" firmado por ${who.name}${who.role === 'representante' ? ` (representante de ${fullName(p)})` : ''}`);
        toast('Consentimiento guardado con la firma');
        if (after) after();
        return undefined;
      },
    });
  };

  /** Monto de un cobro en las listas: en la moneda de la clínica y, debajo, lo que se pagó en la otra moneda. */
  const payAmount = (x) => `${money(x.amount)}${x.paidCurrency ? `<small class="paid-in">${money(x.paidAmount, x.paidCurrency)}</small>` : ''}`;

  const showDocument = (title, filename, inner) => {
    const standalone = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${DOC_CSS}</style></head><body><div class="doc">${inner}</div></body></html>`;
    openModal({
      title, size: 'lg', hideFooter: true,
      body: `<div class="doc">${inner}</div>
        <div class="doc-actions">
          <button type="button" class="btn" data-dl>${icon('download')}Descargar</button>
          <button type="button" class="btn btn-primary" data-print>${icon('print')}Imprimir</button>
        </div>`,
      onMount: (form) => {
        form.querySelector('[data-dl]').addEventListener('click', () => downloadFile(filename, standalone, 'text/html;charset=utf-8'));
        form.querySelector('[data-print]').addEventListener('click', () => U.printHTML(standalone));
      },
    });
  };
  const showBudget = (b) => b && showDocument(`Presupuesto #${b.number}`, `presupuesto-${b.number}.html`, budgetDoc(b));
  const showReceipt = (pay) => pay && showDocument(`Recibo ${pay.receipt}`, `recibo-${pay.receipt}.html`, receiptDoc(pay));

  /* ---------- Récipe médico ---------- */
  // Plantillas de partida: el odontólogo revisa y ajusta dosis y medicamentos para cada paciente.
  const RECIPE_TEMPLATES = [
    { key: 'extraccion', label: 'Post-extracción', meds: [
      { name: 'Ibuprofeno 400 mg tabletas', qty: 'N.º 9', how: '1 tableta cada 8 horas por 3 días, después de comer.' },
    ], indications: 'Morder la gasa por 30 a 45 minutos. No enjuagar, escupir ni usar pajilla durante las primeras 24 horas. Aplicar hielo por fuera de la cara 15 minutos cada hora el primer día. Dieta blanda y fría por 2 días. No fumar. Cepillarse con cuidado sin tocar la zona. Si el sangrado no se detiene, llamar al consultorio.' },
    { key: 'endodoncia', label: 'Post-endodoncia', meds: [
      { name: 'Ibuprofeno 400 mg tabletas', qty: 'N.º 9', how: '1 tableta cada 8 horas por 3 días, después de comer.' },
    ], indications: 'Es normal una molestia leve por 2 o 3 días. Evitar masticar alimentos duros del lado tratado hasta colocar la restauración definitiva. Acudir a la cita para la restauración final.' },
    { key: 'infeccion', label: 'Infección / absceso', meds: [
      { name: 'Amoxicilina 500 mg cápsulas', qty: 'N.º 21', how: '1 cápsula cada 8 horas por 7 días.' },
      { name: 'Ibuprofeno 400 mg tabletas', qty: 'N.º 9', how: '1 tableta cada 8 horas por 3 días, después de comer.' },
    ], indications: 'Completar el antibiótico aunque desaparezcan las molestias. Si aumenta la inflamación, hay fiebre o cuesta tragar o abrir la boca, acudir de inmediato.' },
    { key: 'infeccion-alergico', label: 'Infección (alérgico a penicilina)', meds: [
      { name: 'Clindamicina 300 mg cápsulas', qty: 'N.º 21', how: '1 cápsula cada 8 horas por 7 días.' },
      { name: 'Ibuprofeno 400 mg tabletas', qty: 'N.º 9', how: '1 tableta cada 8 horas por 3 días, después de comer.' },
    ], indications: 'Completar el antibiótico aunque desaparezcan las molestias. Suspender y avisar si hay diarrea intensa. Si aumenta la inflamación o hay fiebre, acudir de inmediato.' },
    { key: 'dolor', label: 'Dolor leve', meds: [
      { name: 'Acetaminofén 500 mg tabletas', qty: 'N.º 12', how: '1 tableta cada 6 horas si hay dolor. No pasar de 4 tabletas al día.' },
    ], indications: '' },
    { key: 'encias', label: 'Encías / higiene', meds: [
      { name: 'Clorhexidina 0,12 % enjuague bucal', qty: '1 frasco', how: 'Enjuagar con 15 ml por 30 segundos cada 12 horas por 10 días, después del cepillado.' },
    ], indications: 'No comer ni beber durante 30 minutos después del enjuague. Cepillado 3 veces al día y uso de hilo dental.' },
  ];
  const plain = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  // Familias de medicamentos: si la alergia nombra la familia o cualquiera de sus miembros, se avisa.
  const DRUG_FAMILIES = [
    { name: 'penicilinas', allergy: /penicil|amoxi|ampicil|betalact|augment|clavul/, drug: /penicil|amoxi|ampicil|augment|clavul|dicloxacil|oxacil|sultamicil/ },
    { name: 'antiinflamatorios (AINE)', allergy: /\baine|antiinflam|ibupro|aspirin|acido acetilsal|diclofe|ketorol|naproxe|nimesul|meloxi|ketopro/, drug: /ibupro|aspirin|acido acetilsal|diclofe|ketorol|naproxe|nimesul|meloxi|ketopro|celecox|etoricox/ },
    { name: 'sulfas', allergy: /sulfa|trimetoprim|cotrimox/, drug: /sulfa|trimetoprim|cotrimox/ },
    { name: 'acetaminofén', allergy: /acetamin|paracetam/, drug: /acetamin|paracetam/ },
    { name: 'macrólidos', allergy: /eritromic|azitromic|claritromic|macrolid/, drug: /eritromic|azitromic|claritromic/ },
    { name: 'clindamicina', allergy: /clindami|lincosami/, drug: /clindami/ },
    { name: 'metronidazol', allergy: /metronid/, drug: /metronid/ },
    { name: 'cefalosporinas', allergy: /cef|cefalospor/, drug: /\bcef/ },
    { name: 'anestésicos locales', allergy: /lidoca|mepivaca|articai|prilocai|anestesi/, drug: /lidoca|mepivaca|articai|prilocai|benzocai/ },
  ];
  /** Medicamentos del récipe que chocan con las alergias anotadas del paciente. */
  const allergyConflicts = (p, meds) => {
    const allergy = plain(p && p.allergies);
    if (!allergy.trim() || /^(ninguna|no|niega|negativo)\b/.test(allergy.trim())) return [];
    const words = allergy.split(/[^a-z0-9]+/).filter((w) => w.length >= 5);
    const out = [];
    meds.forEach((m) => {
      const drug = plain(m.name);
      if (!drug.trim()) return;
      const fam = DRUG_FAMILIES.find((f) => f.allergy.test(allergy) && f.drug.test(drug));
      const word = words.find((w) => drug.includes(w));
      if (fam || word) out.push({ med: m.name, why: fam ? fam.name : word });
    });
    return out;
  };
  /** Datos del profesional (COV y MPPS) del último récipe que hizo, para no escribirlos cada vez. */
  const doctorIds = (dentistId) => {
    const last = DB.all('history').filter((h) => h.kind === 'recipe' && h.dentistId === dentistId && (h.cov || h.mpps))
      .sort((a, b) => `${b.date}${b.createdAt || ''}`.localeCompare(`${a.date}${a.createdAt || ''}`))[0];
    return last ? { cov: last.cov || '', mpps: last.mpps || '' } : { cov: '', mpps: '' };
  };
  const recipeDoc = (r) => {
    const s = DB.settings(); const p = patientById(r.patientId);
    const age = ageOf(p);
    return `
      <header class="doc-head"><div><strong class="doc-brand">${esc(s.clinicName)}</strong><small>${clinicLine(s)}</small></div>
        <div class="doc-num"><span>Récipe</span><strong>${esc(userName(r.dentistId))}</strong><small>${[r.cov ? `COV ${esc(r.cov)}` : '', r.mpps ? `MPPS ${esc(r.mpps)}` : ''].filter(Boolean).join(' · ')}</small></div></header>
      <dl class="doc-meta"><dt>Paciente</dt><dd>${esc(fullName(p))}${p ? ` · ${esc(idLine(p))}` : ''}${age !== null ? ` · ${age} años` : ''}</dd><dt>Fecha</dt><dd>${fmtDate(r.date)}</dd></dl>
      <div class="rx-cols">
        <section><h3 class="rx-title">Rp/</h3><ol class="rx-list">${(r.meds || []).map((m) => `<li><strong>${esc(m.name)}</strong>${m.qty ? `<span>${esc(m.qty)}</span>` : ''}</li>`).join('')}</ol></section>
        <section><h3 class="rx-title">Indicaciones</h3><ol class="rx-list">${(r.meds || []).map((m) => `<li><strong>${esc(m.name)}</strong><span>${esc(m.how)}</span></li>`).join('')}</ol>
          ${r.indications ? `<p class="rx-extra">${esc(r.indications)}</p>` : ''}</section>
      </div>
      <div class="doc-sign rx-sign"><div class="rx-line"></div><div>${esc(userName(r.dentistId))}</div><small>${[r.cov ? `COV ${esc(r.cov)}` : '', r.mpps ? `MPPS ${esc(r.mpps)}` : ''].filter(Boolean).join(' · ') || 'Odontólogo'}</small></div>`;
  };
  const recipeText = (r) => {
    const p = patientById(r.patientId); const s = DB.settings();
    return [`*Récipe · ${s.clinicName || 'Consultorio'}*`, `Paciente: ${fullName(p)}`, `Fecha: ${fmtDate(r.date)}`, '',
      ...(r.meds || []).map((m, i) => `${i + 1}. *${m.name}*${m.qty ? ` (${m.qty})` : ''}\n   ${m.how}`),
      ...(r.indications ? ['', `Indicaciones: ${r.indications}`] : []), '',
      `${userName(r.dentistId)}${r.cov ? ` · COV ${r.cov}` : ''}${r.mpps ? ` · MPPS ${r.mpps}` : ''}`].join('\n');
  };
  const showRecipe = (r) => r && showDocument(`Récipe · ${fullName(patientById(r.patientId))}`, `recipe-${r.date}-${r.id}.html`, recipeDoc(r));

  /** Nuevo récipe (o editar uno). Se guarda en la historia clínica del paciente. */
  const recipeModal = (p, r, after) => {
    const me = App.user();
    const dentistId = r ? r.dentistId : (me && isDentist(me) ? me.id : (dentists()[0] || {}).id || '');
    const ids = r ? { cov: r.cov || '', mpps: r.mpps || '' } : doctorIds(dentistId);
    const medRow = (m = {}) => `<div class="rx-row">
        <label class="field rx-name"><span>Medicamento y presentación</span><input name="med_name" value="${esc(m.name)}" placeholder="Ej: Amoxicilina 500 mg cápsulas" list="rx-common"></label>
        <label class="field rx-qty"><span>Cantidad</span><input name="med_qty" value="${esc(m.qty)}" placeholder="N.º 21"></label>
        <label class="field rx-how"><span>Cómo tomarlo</span><input name="med_how" value="${esc(m.how)}" placeholder="1 cada 8 horas por 7 días"></label>
        <button type="button" class="icon-btn rx-del" data-rx-del title="Quitar" aria-label="Quitar medicamento">${icon('trash')}</button>
      </div>`;
    const alerts = [p.allergies && `Alergia: ${p.allergies}`, ...anamnesisAlerts(p), p.medications && `Toma: ${p.medications}`].filter(Boolean);
    const age = ageOf(p);
    openModal({
      title: r ? 'Editar récipe' : 'Nuevo récipe', size: 'lg',
      body: `<div class="stack">
        ${alerts.length ? `<div class="banner banner-warn">${icon('alert')}<div class="grow"><strong>Antes de recetar:</strong> ${alerts.map(esc).join(' · ')}</div></div>` : ''}
        ${age !== null && age < 12 ? `<p class="hint">${esc(p.firstName)} tiene ${age} años: ajusta las dosis según su peso.</p>` : ''}
        <div class="rx-templates" role="group" aria-label="Plantillas"><span class="label">Plantillas:</span>${RECIPE_TEMPLATES.map((t) => `<button type="button" class="chip" data-rx-tpl="${t.key}">${esc(t.label)}</button>`).join('')}</div>
        <div class="form-grid">
          <label class="field">Fecha<input type="date" name="date" value="${r ? r.date : isoDate()}" required></label>
          <label class="field">Profesional<select name="dentistId" required data-rx-dentist>${options(dentists(), dentistId, (u) => `${u.firstName} ${u.lastName}`)}</select></label>
          <label class="field">N.º COV<input name="cov" value="${esc(ids.cov)}" inputmode="numeric" placeholder="Colegio de Odontólogos"></label>
          <label class="field">N.º MPPS<input name="mpps" value="${esc(ids.mpps)}" inputmode="numeric" placeholder="Ministerio de Salud"></label>
        </div>
        <div class="rx-rows" data-rx-rows>${(r && r.meds && r.meds.length ? r.meds : [{}]).map(medRow).join('')}</div>
        <button type="button" class="btn btn-sm rx-add" data-rx-add>${icon('plus')}Agregar otro medicamento</button>
        <datalist id="rx-common">${['Amoxicilina 500 mg cápsulas', 'Amoxicilina + ácido clavulánico 875/125 mg tabletas', 'Clindamicina 300 mg cápsulas', 'Azitromicina 500 mg tabletas', 'Metronidazol 500 mg tabletas', 'Ibuprofeno 400 mg tabletas', 'Ibuprofeno 600 mg tabletas', 'Acetaminofén 500 mg tabletas', 'Ketorolaco 10 mg tabletas', 'Diclofenac potásico 50 mg tabletas', 'Nimesulida 100 mg tabletas', 'Clorhexidina 0,12 % enjuague bucal', 'Dexametasona 4 mg tabletas'].map((x) => `<option value="${esc(x)}">`).join('')}</datalist>
        <label class="field"><span>Indicaciones generales</span><textarea name="indications" rows="3" placeholder="Cuidados después del tratamiento, dieta, señales de alarma…">${esc(r && r.indications)}</textarea></label>
        <div class="banner banner-danger" data-rx-warn hidden></div>
        <label class="field inline" data-rx-ack hidden><input type="checkbox" name="ack"> Lo revisé: emitir el récipe de todas formas</label>
        <p class="hint">Las plantillas son un punto de partida: revisa medicamentos y dosis para cada paciente. El récipe queda guardado en la historia clínica.</p>
      </div>`,
      submitLabel: r ? 'Guardar récipe' : 'Crear récipe',
      onMount: (form) => {
        const rows = form.querySelector('[data-rx-rows]');
        const readMeds = () => [...rows.querySelectorAll('.rx-row')].map((row) => ({
          name: row.querySelector('[name="med_name"]').value.trim(), qty: row.querySelector('[name="med_qty"]').value.trim(), how: row.querySelector('[name="med_how"]').value.trim(),
        }));
        const check = () => {
          const conflicts = allergyConflicts(p, readMeds());
          const warn = form.querySelector('[data-rx-warn]');
          warn.hidden = !conflicts.length;
          form.querySelector('[data-rx-ack]').hidden = !conflicts.length;
          warn.innerHTML = conflicts.length ? `${icon('alert')}<div class="grow"><strong>Cuidado: ${esc(fullName(p))} tiene alergia anotada (${esc(p.allergies)}).</strong> ${conflicts.map((c) => `${esc(c.med)} (${esc(c.why)})`).join(' · ')}</div>` : '';
        };
        form._rxMeds = readMeds;
        form._rxConflicts = () => allergyConflicts(p, readMeds());
        form.addEventListener('input', (e) => { if (e.target.name === 'med_name') check(); });
        form.addEventListener('change', (e) => {
          if (e.target.matches('[data-rx-dentist]')) {
            const next = doctorIds(e.target.value);
            form.querySelector('[name="cov"]').value = next.cov;
            form.querySelector('[name="mpps"]').value = next.mpps;
          }
        });
        form.addEventListener('click', (e) => {
          const tpl = e.target.closest('[data-rx-tpl]');
          if (tpl) {
            const t = RECIPE_TEMPLATES.find((x) => x.key === tpl.dataset.rxTpl);
            const current = readMeds().filter((m) => m.name);
            // Si no hay nada escrito se reemplaza; si ya hay medicamentos, la plantilla se suma.
            rows.innerHTML = [...current, ...t.meds.filter((m) => !current.some((c) => plain(c.name) === plain(m.name)))].map(medRow).join('');
            const ind = form.querySelector('[name="indications"]');
            if (!current.length) ind.value = t.indications;
            else if (t.indications && !ind.value.includes(t.indications)) ind.value = [ind.value.trim(), t.indications].filter(Boolean).join('\n');
            check();
            return;
          }
          if (e.target.closest('[data-rx-add]')) { rows.insertAdjacentHTML('beforeend', medRow()); rows.lastElementChild.querySelector('input').focus(); return; }
          const del = e.target.closest('[data-rx-del]');
          if (del) {
            if (rows.children.length > 1) del.closest('.rx-row').remove();
            else del.closest('.rx-row').querySelectorAll('input').forEach((i) => { i.value = ''; });
            check();
          }
        });
        check();
      },
      onSubmit: (data, form) => {
        const meds = form._rxMeds().filter((m) => m.name);
        if (!meds.length) { toast('Agrega al menos un medicamento.', 'err'); return false; }
        const missing = meds.find((m) => !m.how);
        if (missing) { toast(`Falta decir cómo tomar ${missing.name}.`, 'err'); return false; }
        if (form._rxConflicts().length && !data.ack) { toast('Revisa la alerta de alergia y marca la casilla para continuar.', 'err'); return false; }
        const record = {
          kind: 'recipe', date: data.date, dentistId: data.dentistId, cov: String(data.cov || '').trim(), mpps: String(data.mpps || '').trim(),
          meds, indications: String(data.indications || '').trim(), title: 'Récipe médico',
          notes: meds.map((m) => `${m.name}${m.qty ? ` (${m.qty})` : ''}: ${m.how}`).join('\n') + (data.indications ? `\n${String(data.indications).trim()}` : ''),
        };
        let saved;
        if (r) { DB.update('history', r.id, record, `Récipe de ${fullName(p)} editado`); saved = { ...r, ...record }; }
        else saved = DB.insert('history', { ...record, patientId: p.id }, `Récipe para ${fullName(p)}`);
        toast('Récipe guardado en la historia clínica');
        if (after) after();
        if (saved) setTimeout(() => showRecipe(saved), 0);
        return undefined;
      },
    });
  };

  /* =====================================================================
     CONTROLES (recordatorios para que el paciente vuelva)
     ===================================================================== */
  const RECALL_CHOICES = [['3', 'Cada 3 meses'], ['4', 'Cada 4 meses'], ['6', 'Cada 6 meses'], ['12', 'Cada año'], ['0', 'No recordar']];
  const RECALL_WINDOW = 30; // se avisa desde 30 días antes de la fecha del control
  const recallLabel = (m) => (Number(m) === 12 ? 'cada año' : Number(m) ? `cada ${Number(m)} meses` : 'sin recordatorio');
  const addMonthsIso = (iso, n) => {
    const d = parseDate(iso);
    const day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return isoDate(d);
  };
  const clinicRecallMonths = () => {
    const v = DB.settings().recallMonths;
    return v === undefined || v === null || v === '' ? 6 : Math.max(0, Number(v) || 0);
  };
  const recallMonthsOf = (p) => (p.recallMonths === undefined || p.recallMonths === null || p.recallMonths === '' ? clinicRecallMonths() : Math.max(0, Number(p.recallMonths) || 0));
  /** Por paciente: su última visita (cita atendida o anotación en la historia clínica) y si ya tiene una cita por delante. */
  const visitIndex = () => {
    const today = isoDate();
    const idx = new Map();
    const at = (id) => { if (!idx.has(id)) idx.set(id, { last: '', next: '' }); return idx.get(id); };
    DB.all('appointments').forEach((a) => {
      if (!a.patientId || !a.date) return;
      const x = at(a.patientId);
      if (a.status === 'atendida' && a.date <= today && a.date > x.last) x.last = a.date;
      if (['programada', 'confirmada'].includes(a.status) && a.date >= today && (!x.next || a.date < x.next)) x.next = a.date;
    });
    DB.all('history').forEach((h) => {
      if (!h.patientId || !h.date) return;
      const x = at(h.patientId);
      if (h.date <= today && h.date > x.last) x.last = h.date;
    });
    return idx;
  };
  /** Cuándo le toca el control a un paciente. La fecha puesta a mano manda hasta que el paciente vuelve a venir. */
  const recallOf = (p, idx = visitIndex()) => {
    const v = idx.get(p.id) || { last: '', next: '' };
    const months = recallMonthsOf(p);
    let due = '';
    let manual = false;
    if (p.recallDate && (!v.last || p.recallDate > v.last)) { due = p.recallDate; manual = true; }
    else if (v.last && months) due = addMonthsIso(v.last, months);
    const days = due ? U.daysBetween(isoDate(), due) : null;
    // Avisado: se le escribió cerca de la fecha del control (o después).
    const notified = !!(due && p.recallNotified && p.recallNotified >= isoDate(addDays(parseDate(due), -45)));
    return { due, days, manual, months, last: v.last, next: v.next, notified };
  };
  const recallBadge = (r) => {
    if (!r.due) return '<span class="badge b-muted">Sin fecha</span>';
    if (r.days < 0) {
      const ago = -r.days;
      return `<span class="badge b-danger">Vencido hace ${ago >= 60 ? U.plural(Math.round(ago / 30), 'mes', 'meses') : U.plural(ago, 'día', 'días')}</span>`;
    }
    if (r.days === 0) return '<span class="badge b-warn">Le toca hoy</span>';
    return `<span class="badge ${r.days <= RECALL_WINDOW ? 'b-warn' : 'b-info'}">En ${U.plural(r.days, 'día', 'días')}</span>`;
  };
  /** Mensaje de WhatsApp: al representante si es menor de edad. */
  const recallMessage = (p, r) => {
    const clinicName = DB.settings().clinicName || 'el consultorio';
    const toRep = isMinor(p) && p.repFirstName;
    const soon = r.days !== null && r.days > 0;
    const last = r.last ? ` (${toRep ? 'su' : 'tu'} última visita fue el ${fmtDate(r.last)})` : '';
    if (toRep) {
      return `Hola ${p.repFirstName}, te escribimos de ${clinicName}. ${soon ? `Se acerca el control odontológico de ${p.firstName}: le toca el ${fmtDate(r.due)}` : `A ${p.firstName} ya le toca su control odontológico`}${last}. ¿Quieres que le agendemos una cita? Respóndenos por aquí y te damos los horarios disponibles.`;
    }
    return `Hola ${p.firstName}, te escribimos de ${clinicName}. ${soon ? `Se acerca tu control odontológico: te toca el ${fmtDate(r.due)}` : 'Ya te toca tu control odontológico'}${last}. ¿Quieres que te agendemos una cita? Respóndenos por aquí y te damos los horarios disponibles.`;
  };
  /** Botón de WhatsApp que, al tocarlo, deja anotado que el paciente ya fue avisado. */
  const recallWaButton = (p, r, cls = 'btn btn-sm') => (contactPhone(p)
    ? `<a class="${cls}" data-recall-wa="${p.id}" href="${esc(U.waLink(contactPhone(p), recallMessage(p, r)))}" target="_blank" rel="noopener" title="Recordar el control por WhatsApp">${icon('whatsapp')}${cls.includes('icon-btn') ? '' : (r.notified ? 'Avisar otra vez' : 'Avisar')}</a>`
    : '<span class="muted small">Sin teléfono</span>');
  const markRecallNotified = (id) => {
    const p = patientById(id);
    if (!p) return;
    DB.update('patients', id, { recallNotified: isoDate() }, `Recordatorio de control enviado a ${fullName(p)}`);
    toast(`Anotado: ${p.firstName} ya fue avisado`);
  };
  /** Pacientes a los que hay que avisar: el control vence en los próximos 30 días o ya venció, y no tienen cita por delante. */
  const recallDue = () => {
    const idx = visitIndex();
    return DB.all('patients').map((p) => ({ p, r: recallOf(p, idx) }))
      .filter(({ r }) => r.due && r.days <= RECALL_WINDOW && !r.next)
      .sort((a, b) => a.r.due.localeCompare(b.r.due));
  };
  const recallModal = (p, after) => {
    const r = recallOf(p);
    const clinicMonths = clinicRecallMonths();
    const current = p.recallMonths === undefined || p.recallMonths === null ? '' : String(p.recallMonths);
    openModal({
      title: `Control de ${p.firstName}`,
      body: `<div class="stack">
        <p class="no-margin muted">${r.last ? `Última visita: <strong>${fmtDate(r.last)}</strong>.` : 'Todavía no tiene visitas atendidas ni evoluciones anotadas.'}</p>
        <label class="field">Recordar el control<select name="recallMonths">
          <option value="" ${current === '' ? 'selected' : ''}>Como toda la clínica (${recallLabel(clinicMonths)})</option>
          ${RECALL_CHOICES.map(([v, l]) => `<option value="${v}" ${current === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select></label>
        <label class="field">Fecha del próximo control<input type="date" name="recallDate" value="${esc(r.manual ? r.due : '')}">
          <small class="hint">Déjala vacía para calcularla sola desde la última visita${r.due && !r.manual ? ` (hoy da el ${fmtDate(r.due)})` : ''}. Cuando el paciente vuelva, se calcula de nuevo.</small></label>
      </div>`,
      submitLabel: 'Guardar',
      onSubmit: (d) => {
        if (d.recallDate && d.recallDate < isoDate()) { toast('La fecha del próximo control tiene que ser de hoy en adelante.', 'err'); return false; }
        DB.update('patients', p.id, { recallMonths: d.recallMonths, recallDate: d.recallDate || '' }, `Control de ${fullName(p)}: ${d.recallDate ? fmtDate(d.recallDate) : recallLabel(d.recallMonths === '' ? clinicMonths : d.recallMonths)}`);
        toast('Control guardado');
        if (after) after();
        return undefined;
      },
    });
  };
  /** Tarjeta del próximo control en la ficha del paciente. */
  const recallCard = (p) => {
    const r = recallOf(p);
    const line = r.next ? `Ya tiene cita el <strong>${fmtDate(r.next)}</strong>.`
      : r.due ? `Próximo control: <strong>${fmtDate(r.due)}</strong> ${recallBadge(r)}`
      : r.months ? 'Se calcula cuando tenga su primera cita atendida o una evolución en la historia.' : 'No se le recuerda el control.';
    return `<div class="card gap-bottom recall-card"><div class="card-head"><h3>Control periódico</h3><button class="btn btn-sm" data-recall-edit>${icon('edit')}Cambiar</button></div>
      <div class="card-body recall-body"><div class="grow"><p class="no-margin">${line}</p>
        <small class="muted">${r.manual ? 'Fecha puesta a mano' : esc(U.capitalize(recallLabel(r.months)))}${r.last ? ` · última visita ${fmtDate(r.last)}` : ''}${r.notified ? ` · avisado el ${fmtDate(p.recallNotified)}` : ''}</small></div>
        ${r.due && !r.next && r.days <= RECALL_WINDOW ? recallWaButton(p, r) : ''}</div></div>`;
  };

  const recallState = { filter: 'pendientes' };
  const recalls = (el) => {
    const render = () => {
      const all = recallDue();
      const pending = all.filter((x) => !x.r.notified);
      const done = all.filter((x) => x.r.notified);
      const list = recallState.filter === 'avisados' ? done : pending;
      const months = clinicRecallMonths();
      el.innerHTML = `${pageHead('Controles', 'Pacientes a los que les toca volver para su control')}
        <div class="card">
          <div class="chips" role="group" aria-label="Filtrar">
            ${[['pendientes', 'Por avisar', pending.length], ['avisados', 'Ya avisados', done.length]].map(([v, l, n]) => `<button type="button" class="chip ${recallState.filter === v ? 'active' : ''}" data-recall-filter="${v}" aria-pressed="${recallState.filter === v}">${l} <span>${n}</span></button>`).join('')}
          </div>
          <p class="hint recall-hint">${months ? `El control se calcula ${recallLabel(months)} desde la última cita atendida o evolución` : 'La clínica no recuerda controles por defecto; solo los pacientes con su propio intervalo o fecha'}. Aparecen aquí 30 días antes y salen solos cuando el paciente tiene una cita agendada.${can('settings') ? ' <a href="#configuracion">Cambiar el intervalo</a>' : ''}</p>
          <div class="recall-list">
            ${list.map(({ p, r }) => `<div class="recall-item">
              <div class="recall-who">${patientCell(p)}
                <div class="recall-meta"><span>Última visita ${fmtDate(r.last)}</span><span>Control ${fmtDate(r.due)}</span>${recallBadge(r)}${r.notified ? `<span>Avisado el ${fmtDate(p.recallNotified)}</span>` : ''}</div></div>
              <div class="action-row tight">${recallWaButton(p, r)}<button class="btn btn-sm" data-recall-appt="${p.id}">${icon('calendar')}Agendar</button><button class="icon-btn sm" data-recall-edit="${p.id}" title="Cambiar el control" aria-label="Cambiar el control de ${esc(fullName(p))}">${icon('edit')}</button></div>
            </div>`).join('')
              || `<div class="empty">${recallState.filter === 'avisados' ? 'Nadie avisado todavía.' : 'No hay pacientes por avisar. ¡Todo al día!'}</div>`}
          </div>
        </div>`;
    };
    el.addEventListener('click', (e) => {
      const wa = e.target.closest('a[data-recall-wa]');
      if (wa) { markRecallNotified(wa.dataset.recallWa); setTimeout(render, 300); return; }
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.recallFilter) { recallState.filter = d.recallFilter; render(); }
      if (d.recallAppt) openAppointmentModal(null, { patientId: d.recallAppt }, render);
      if (d.recallEdit) { const p = patientById(d.recallEdit); if (p) recallModal(p, render); }
    });
    render();
  };

  /* =====================================================================
     INICIO
     ===================================================================== */
  const firstSteps = () => {
    const s = DB.settings();
    const treatments = DB.all('treatments');
    const steps = [
      { done: !!(s.rif || s.address), label: 'Completa los datos de tu clínica', hint: 'Aparecen en presupuestos y recibos.', href: '#configuracion' },
      { done: treatments.length > 0 && treatments.some((t) => Number(t.price) > 0), label: 'Ponle precio a tus tratamientos', hint: treatments.length ? 'Ya están cargados los más comunes: solo falta tu precio.' : 'Puedes empezar con el catálogo sugerido.', href: '#tratamientos' },
      { done: DB.all('users').length > 1, label: 'Invita a tu recepción', hint: 'Cada persona entra con su propio correo.', href: '#equipo' },
      { done: DB.all('patients').length > 0, label: 'Registra tu primer paciente', hint: 'Con su cédula, teléfono y alergias.', href: '#pacientes' },
      { done: DB.all('appointments').length > 0, label: 'Agenda tu primera cita', hint: 'Toca un horario libre en la agenda.', href: '#agenda' },
    ];
    const done = steps.filter((x) => x.done).length;
    if (done === steps.length) return '';
    return `<div class="card steps-card gap-bottom">
      <div class="card-head"><h3>Primeros pasos</h3><span class="muted small">${done} de ${steps.length} listos</span></div>
      <div class="steps">${steps.map((x) => `<a class="step ${x.done ? 'done' : ''}" href="${x.href}"><span class="step-check">${x.done ? icon('check') : ''}</span><span><strong>${x.label}</strong><small>${x.hint}</small></span>${icon('chevronR')}</a>`).join('')}</div>
    </div>`;
  };

  const STATUS_COLOR = { atendida: 'var(--st-atendida)', confirmada: 'var(--st-confirmada)', programada: 'var(--st-programada)', ausente: 'var(--st-ausente)', cancelada: 'var(--st-cancelada)' };
  const toMin = (t) => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
  const hhmm = (m) => `${pad(Math.floor(m / 60) % 24)}:${pad(Math.round(m % 60))}`;
  const nowMinutes = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; };
  const inMinutes = (m) => (m < 1 ? 'ahora' : m < 60 ? `en ${Math.round(m)} min` : `en ${Math.floor(m / 60)} h ${pad(Math.round(m % 60))} min`);
  /** Variación contra el período anterior: "▲ 12%" en verde o "▼ 8%" en rojo (con flecha, no solo color). */
  const deltaChip = (cur, prev, label) => {
    if (!prev && !cur) return `<span class="delta flat">${label}</span>`;
    if (!prev) return `<span class="delta up">▲ nuevo · ${label}</span>`;
    const pct = Math.round(((cur - prev) / prev) * 100);
    return `<span class="delta ${pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat'}">${pct > 0 ? '▲' : pct < 0 ? '▼' : '='} ${Math.abs(pct)}% · ${label}</span>`;
  };
  const kpi = (tone, ic, value, label, foot, chart = '') =>
    `<div class="card kpi"><div class="kpi-top"><div class="ico ico-${tone}">${icon(ic)}</div><div class="kpi-txt"><div class="val">${value}</div><div class="lbl">${label}</div></div></div>${chart ? `<div class="kpi-chart">${chart}</div>` : ''}<div class="kpi-foot">${foot}</div></div>`;

  const dashboard = (el) => {
    const today = isoDate();
    const now = new Date();
    const monthPrefix = today.slice(0, 7);
    const appts = DB.all('appointments');
    const payments = DB.all('payments');
    const s = DB.settings();
    const money0 = (n) => compactMoney(n);
    const seeMoney = can('reports');
    const me = DB.currentUser();
    const dayName = (d) => parseDate(d).toLocaleDateString('es-VE', { weekday: 'short' }).replace('.', '');
    const monthName = (m) => parseDate(`${m}-01`).toLocaleDateString('es-VE', { month: 'short' }).replace('.', '');
    const monthLong = (m) => parseDate(`${m}-01`).toLocaleDateString('es-VE', { month: 'long', year: 'numeric' });

    /* Hoy */
    const todays = appts.filter((a) => a.date === today && a.status !== 'cancelada').sort((a, b) => a.time.localeCompare(b.time));
    const doneToday = todays.filter((a) => ['atendida', 'ausente'].includes(a.status)).length;
    const pendingToday = todays.filter((a) => ['programada', 'confirmada'].includes(a.status));
    const upcoming = appts.filter((a) => a.date > today && ['programada', 'confirmada'].includes(a.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 5);
    const pendingBudgets = DB.all('budgets').filter((b) => b.status === 'pendiente').sort((a, b) => b.date.localeCompare(a.date));
    const toRecall = recallDue().filter((x) => !x.r.notified).length;

    /* Mes */
    const monthAppts = appts.filter((a) => a.date.startsWith(monthPrefix));
    const statusCount = Object.fromEntries(Object.keys(DB.APPT_STATUS).map((k) => [k, monthAppts.filter((a) => a.status === k).length]));
    const closedMonth = statusCount.atendida + statusCount.ausente;
    const attendPct = closedMonth ? Math.round((statusCount.atendida / closedMonth) * 100) : null;

    /* Cifras con tendencia */
    const last14 = [];
    for (let i = 13; i >= 0; i--) { const d = isoDate(addDays(now, -i)); last14.push({ d, v: appts.filter((a) => a.date === d && a.status !== 'cancelada').length }); }
    const months6 = [];
    for (let i = 5; i >= 0; i--) months6.push(isoDate(new Date(now.getFullYear(), now.getMonth() - i, 1)).slice(0, 7));
    const patientsAll = DB.all('patients');
    const newByMonth = months6.map((m) => patientsAll.filter((p) => String(p.createdAt || '').startsWith(m)).length);
    const prevMonth = months6[4];
    const dayOfMonth = now.getDate();
    const sumPays = (pred) => payments.filter(pred).reduce((t, p) => t + Number(p.amount), 0);
    const monthIncome = sumPays((p) => p.date.startsWith(monthPrefix));
    const prevSamePeriod = sumPays((p) => p.date.startsWith(prevMonth) && Number(p.date.slice(8, 10)) <= dayOfMonth);
    const cumul = []; let run = 0;
    for (let d = 1; d <= dayOfMonth; d++) { run += sumPays((p) => p.date === `${monthPrefix}-${pad(d)}`); cumul.push(run); }
    const decided = DB.all('budgets').filter((b) => b.date >= isoDate(addDays(now, -90)) && b.status !== 'pendiente');
    const accepted = decided.filter((b) => b.status !== 'rechazado').length;

    const kpis = [
      kpi('sky', 'calendar', todays.length, 'Citas hoy', `<span class="delta flat">${doneToday} ${doneToday === 1 ? 'lista' : 'listas'} · ${pendingToday.length} por atender</span>`,
        Charts.spark(last14.map((x) => x.v), last14.map((x) => `${x.v} citas · ${dayName(x.d)} ${fmtDate(x.d).slice(0, 5)}`))),
      kpi('teal', 'users', patientsAll.length, 'Pacientes', deltaChip(newByMonth[5], newByMonth[4], `${newByMonth[5]} nuevos este mes`),
        Charts.spark(newByMonth, newByMonth.map((v, i) => `${v} nuevos · ${monthName(months6[i])}`))),
      seeMoney
        ? kpi('violet', 'cash', money(monthIncome), 'Cobrado este mes', deltaChip(monthIncome, prevSamePeriod, 'vs. mes pasado'),
          Charts.spark(cumul, cumul.map((v, i) => `${money(v)} acumulado al ${i + 1}`)))
        : kpi('violet', 'check', attendPct == null ? '—' : `${attendPct}%`, 'Asistencia del mes', `<span class="delta flat">${statusCount.atendida} atendidas de ${closedMonth}</span>`),
      kpi('amber', 'file', pendingBudgets.length, 'Presupuestos pendientes', `<span class="delta flat">${seeMoney ? `${money0(pendingBudgets.reduce((t, b) => t + DB.budgetTotal(b), 0))} por aceptar · ` : ''}${decided.length ? `${Math.round((accepted / decided.length) * 100)}% aceptados` : 'sin datos aún'}</span>`,
        decided.length ? `<div class="meter" data-tip="${accepted} aceptados de ${decided.length} (últimos 90 días)"><div style="width:${(accepted / decided.length) * 100}%"></div></div>` : ''),
    ];

    /* Línea del día: horario de atención con cada cita y la marca de "ahora" */
    const open = Math.min(toMin(s.openTime || '08:00'), ...todays.map((a) => toMin(a.time)));
    const close = Math.max(toMin(s.closeTime || '17:00'), ...todays.map((a) => toMin(a.time) + (Number(a.duration) || 30)));
    const span = Math.max(60, close - open);
    const pos = (m) => Math.max(0, Math.min(100, ((m - open) / span) * 100));
    const hourTicks = [];
    for (let m = Math.ceil(open / 60) * 60; m <= close; m += 60) hourTicks.push(`<span style="left:${pos(m)}%">${m / 60}</span>`);
    const dayline = `<div class="dayline" data-open="${open}" data-span="${span}">
      <div class="dl-track">${todays.map((a) => { const p = patientById(a.patientId); const st = toMin(a.time); return `<span class="dl-seg st-${a.status}" style="left:${pos(st)}%;width:${Math.max(1.2, pos(st + (Number(a.duration) || 30)) - pos(st))}%" data-tip="${esc(`${a.time} · ${fullName(p)} · ${DB.APPT_STATUS[a.status]}`)}"></span>`; }).join('')}<span class="dl-now" data-now></span></div>
      <div class="dl-hours">${hourTicks.join('')}</div></div>`;

    /* Gráfico grande */
    const byMonth = months6.map((m) => (seeMoney ? sumPays((p) => p.date.startsWith(m)) : appts.filter((a) => a.date.startsWith(m) && a.status === 'atendida').length));
    const bigTotal = byMonth.reduce((a, b) => a + b, 0);
    const big = Charts.area(months6.map((m, i) => ({ label: monthName(m), tip: monthLong(m), value: byMonth[i] })), { ...(seeMoney ? { fmt: money, axisFmt: money0 } : { fmt: (v) => `${v} atendidos`, axisFmt: String }), ...(el.clientWidth < 600 ? { w: 360, h: 200 } : {}) });

    /* Dona de estados del mes */
    const donutItems = ['atendida', 'confirmada', 'programada', 'ausente', 'cancelada'].map((k) => ({ label: DB.APPT_STATUS[k], value: statusCount[k] || 0, color: STATUS_COLOR[k] }));

    /* Mapa de ocupación: últimas 8 semanas, por día de la semana y hora */
    const since = isoDate(addDays(now, -56));
    const heatAppts = appts.filter((a) => a.date >= since && a.date <= today && a.status !== 'cancelada');
    const counts = {};
    heatAppts.forEach((a) => { const k = `${parseDate(a.date).getDay()}-${Math.floor(toMin(a.time) / 60)}`; counts[k] = (counts[k] || 0) + 1; });
    const hFrom = Math.floor(Math.min(toMin(s.openTime || '08:00'), ...heatAppts.map((a) => toMin(a.time))) / 60);
    const hTo = Math.ceil(Math.max(toMin(s.closeTime || '17:00'), ...heatAppts.map((a) => toMin(a.time) + 1)) / 60) - 1;
    const hours = [];
    for (let hh = hFrom; hh <= Math.min(23, hTo); hh++) hours.push({ h: hh, label: `${hh}:00` });
    const DAYS = [1, 2, 3, 4, 5, 6, 0].filter((d) => d !== 0 || heatAppts.some((a) => parseDate(a.date).getDay() === 0)).filter((d) => d !== 6 || heatAppts.some((a) => parseDate(a.date).getDay() === 6) || /s[áa]bado/i.test(s.workDays || ''));
    const DAY_LABEL = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const DAY_LONG = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'];
    const heat = Charts.heatmap(hours, DAYS.map((d) => ({ d, label: DAY_LABEL[d] })), (r, c) => counts[`${c.d}-${r.h}`] || 0,
      { tip: (r, c, v) => `${v} ${v === 1 ? 'cita' : 'citas'} · ${DAY_LONG[c.d]} ${r.h}:00` });
    let peak = null;
    Object.entries(counts).forEach(([k, v]) => { if (!peak || v > peak.v) peak = { k, v }; });
    const peakText = peak ? (() => { const [d, hh] = peak.k.split('-').map(Number); return `Hora más ocupada: ${DAY_LONG[d]} a las ${hh}:00`; })() : 'Aún no hay citas para calcularlo';

    /* Métodos de pago del mes */
    const byMethod = {};
    payments.filter((p) => p.date.startsWith(monthPrefix)).forEach((p) => { byMethod[p.method || 'Otro'] = (byMethod[p.method || 'Otro'] || 0) + Number(p.amount); });
    const methods = Object.entries(byMethod).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const maxMethod = Math.max(1, ...methods.map((x) => x[1]));

    const agendaRow = (a) => {
      const p = patientById(a.patientId); const t = treatmentById(a.treatmentId);
      return `<a class="dt-item st-${a.status}" href="${p ? patientHref(p.id) : '#agenda'}" data-start="${toMin(a.time)}" data-end="${toMin(a.time) + (Number(a.duration) || 30)}">
        <span class="dt-time">${esc(a.time)}</span><span class="dt-dot"></span>
        <span class="dt-body"><strong>${esc(fullName(p))}</strong><small>${esc(t ? t.name : a.reason || 'Consulta')} · ${esc(userName(a.dentistId))}</small></span>${apptBadge(a.status)}</a>`;
    };

    el.innerHTML = `
      <section class="cockpit">
        <div class="ck-grid"></div>
        <div class="ck-main">
          <p class="ck-eyebrow"><span class="live-dot"></span>Panel del consultorio · <span data-clock>${hhmm(nowMinutes())}</span></p>
          <h1>Hola, ${esc(me ? me.firstName : '')}</h1>
          <p class="ck-date">${esc(fmtDateLong(now))}</p>
          <div class="ck-actions"><button class="btn btn-primary" data-new-appt>${icon('plus')}Nueva cita</button><a class="btn ck-ghost" href="#agenda">${icon('calendar')}Ver agenda</a></div>
        </div>
        <div class="ck-next" data-next></div>
        <div class="ck-ring">${ring(doneToday, todays.length, 'var(--side-accent)', todays.length ? `${doneToday}/${todays.length}` : '0')}<small>Citas de hoy atendidas</small></div>
        <div class="ck-day">${dayline}</div>
      </section>
      ${can('team') ? firstSteps() : ''}
      <div class="grid grid-4 kpis">${kpis.join('')}</div>
      ${(() => { const late = casheaPending().filter((x) => x.c.date <= today); if (!late.length) return ''; const sum = late.reduce((t, x) => t + Number(x.c.amount), 0); return `<a class="zone zone-warn mt cashea-zone" href="#pagos">${icon('cash')}<div class="grow"><h4>${late.length === 1 ? '1 cuota de Cashea vence hoy o está atrasada' : `${late.length} cuotas de Cashea vencen hoy o están atrasadas`}</h4><p>${seeMoney ? `${money(sum)} · ` : ''}Revisa si ya llegaron y márcalas como recibidas.</p></div><span class="btn btn-sm">Ver cuotas</span></a>`; })()}
      ${toRecall ? `<a class="zone zone-info mt recall-zone" href="#controles">${icon('bell')}<div class="grow"><h4>${toRecall === 1 ? 'A 1 paciente le toca' : `A ${toRecall} pacientes les toca`} su control</h4><p>Avísales por WhatsApp para que vuelvan al consultorio.</p></div><span class="btn btn-sm">Ver controles</span></a>` : ''}

      <div class="grid grid-3 mt">
        <div class="card span-2 chart-card">
          <div class="card-head"><div><h3>${seeMoney ? 'Cobrado por mes' : 'Pacientes atendidos por mes'}</h3><small class="muted">Últimos 6 meses · total ${seeMoney ? money(bigTotal) : bigTotal}</small></div>${seeMoney && can('reports') ? '<a href="#reportes">Reportes ›</a>' : ''}</div>
          <div class="chart-body">${big}</div>
        </div>
        <div class="card chart-card">
          <div class="card-head"><div><h3>Citas del mes</h3><small class="muted">${esc(monthLong(monthPrefix))}</small></div></div>
          <div class="chart-body">${Charts.donut(donutItems, { center: attendPct == null ? '—' : `${attendPct}%`, sub: 'asistencia' })}</div>
        </div>
      </div>

      <div class="grid grid-2 mt">
        <div class="card">
          <div class="card-head"><div><h3>Agenda de hoy</h3><small class="muted">${U.plural(todays.length, 'cita', 'citas')}</small></div><a href="#agenda">Ver agenda ›</a></div>
          <div class="card-body today-tl">${todays.length ? todays.map(agendaRow).join('') : '<div class="empty">No hay citas para hoy. <a href="#agenda">Abrir la agenda</a></div>'}</div>
        </div>
        <div class="card chart-card">
          <div class="card-head"><div><h3>Mapa de ocupación</h3><small class="muted">Citas por día y hora · últimas 8 semanas</small></div></div>
          <div class="chart-body">${heat}<p class="muted small hm-note">${icon('activity')}${esc(peakText)}</p></div>
        </div>
      </div>

      <div class="grid grid-3 mt">
        ${seeMoney ? `<div class="card">
          <div class="card-head"><div><h3>Cobros por método</h3><small class="muted">Este mes</small></div><a href="#pagos">Cobros ›</a></div>
          <div class="card-body">${methods.map(([k, v]) => `<div class="hbar" data-tip="${esc(`${money(v)} · ${k}`)}"><div class="top"><span>${esc(k)}</span><strong class="num">${money(v)}</strong></div><div class="track"><div style="width:${(v / maxMethod) * 100}%"></div></div></div>`).join('') || '<div class="empty">Sin cobros este mes.</div>'}</div>
        </div>` : `<div class="card">
          <div class="card-head"><h3>Pacientes recientes</h3><a href="#pacientes">Ver todos ›</a></div>
          <div class="card-body">${[...patientsAll].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 5).map((p) => `<div class="list-item">${patientCell(p)}</div>`).join('') || '<div class="empty">Todavía no hay pacientes.</div>'}</div>
        </div>`}
        <div class="card">
          <div class="card-head"><h3>Próximas citas</h3><a href="#agenda">Ver todas ›</a></div>
          <div class="card-body">${upcoming.length ? upcoming.map((a) => { const p = patientById(a.patientId); return `
            <div class="list-item">${p ? avatarFor(p) : ''}<div class="grow"><strong>${esc(fullName(p))}</strong><br><small>${dayName(a.date)} ${fmtDate(a.date).slice(0, 5)} · ${esc(a.time)}</small></div>${apptBadge(a.status)}</div>`; }).join('') : '<div class="empty">No hay próximas citas.</div>'}</div>
        </div>
        <div class="card">
          <div class="card-head"><h3>Presupuestos pendientes</h3><a href="#presupuestos">Ver todos ›</a></div>
          <div class="card-body">${pendingBudgets.slice(0, 5).map((b) => `<div class="list-item"><div class="grow"><strong>${esc(fullName(patientById(b.patientId)))}</strong><br><small>${fmtDate(b.date)}</small></div>${seeMoney ? `<strong class="money">${money(DB.budgetTotal(b))}</strong>` : ''}</div>`).join('') || '<div class="empty">Sin presupuestos pendientes.</div>'}</div>
        </div>
      </div>`;

    /* Reloj, "ahora" en la línea del día, cita en curso y cuenta regresiva del próximo paciente */
    const tick = () => {
      const nm = nowMinutes();
      const clock = el.querySelector('[data-clock]'); if (clock) clock.textContent = hhmm(nm);
      const mark = el.querySelector('[data-now]');
      if (mark) { const p = ((nm - open) / span) * 100; mark.style.left = `${Math.max(0, Math.min(100, p))}%`; mark.hidden = p < 0 || p > 100; }
      el.querySelectorAll('.dt-item').forEach((it) => it.classList.toggle('now', nm >= Number(it.dataset.start) && nm < Number(it.dataset.end) && !/st-(atendida|ausente)/.test(it.className)));
      const next = pendingToday.find((a) => toMin(a.time) + (Number(a.duration) || 30) > nm);
      const box = el.querySelector('[data-next]');
      if (!box) return;
      if (next) {
        const p = patientById(next.patientId); const t = treatmentById(next.treatmentId);
        const st = toMin(next.time); const live = nm >= st;
        box.innerHTML = `<p class="ck-label">${live ? '<span class="live-dot"></span>En consulta ahora' : 'Próximo paciente'}</p>
          <p class="ck-who">${esc(fullName(p))}</p>
          <p class="ck-meta">${esc(next.time)} · ${esc(t ? t.name : next.reason || 'Consulta')}</p>
          <p class="ck-count">${live ? `Termina ${inMinutes(st + (Number(next.duration) || 30) - nm)}` : `Llega ${inMinutes(st - nm)}`}</p>
          ${p ? `<a class="ck-link" href="${patientHref(p.id)}">Abrir ficha ›</a>` : ''}`;
      } else {
        box.innerHTML = `<p class="ck-label">Próximo paciente</p><p class="ck-who">${todays.length ? 'Terminaste por hoy' : 'Día libre'}</p><p class="ck-meta">${upcoming[0] ? `Siguiente cita: ${dayName(upcoming[0].date)} ${fmtDate(upcoming[0].date).slice(0, 5)} · ${esc(upcoming[0].time)}` : 'Sin citas por delante'}</p>`;
      }
    };
    tick();
    const timer = setInterval(() => { if (!el.isConnected || !el.querySelector('.cockpit')) { clearInterval(timer); return; } tick(); }, 20000);
    Charts.bindTips(el);
    el.querySelector('[data-new-appt]').addEventListener('click', () => openAppointmentModal(null, {}, () => App.render({ keepScroll: true })));
  };

  /* =====================================================================
     PACIENTES
     ===================================================================== */
  const patients = (el) => {
    let q = '';
    let insurance = '';
    let current = [];
    const render = () => {
      current = sortedPatients().filter((p) => {
        return DB.patientMatches(p, q) && (!insurance || (p.insurance || 'Particular') === insurance);
      });
      el.querySelector('[data-body]').innerHTML = current.length ? current.map((p) => {
        const balance = DB.patientBalance(p.id).balance;
        const last = DB.all('appointments').filter((a) => a.patientId === p.id && a.status === 'atendida').sort((a, b) => b.date.localeCompare(a.date))[0];
        return `<tr>
          <td>${patientCell(p)}</td>
          <td>${esc(contactPhone(p))}${contactPhone(p) ? ` <a class="wa-mini" href="${esc(U.waLink(contactPhone(p)))}" target="_blank" rel="noopener" title="Escribir por WhatsApp" aria-label="Escribir por WhatsApp">${icon('whatsapp')}</a>` : ''}<br><small class="muted">${esc(p.email)}</small></td>
          <td>${esc(p.insurance || 'Particular')}</td>
          <td class="num">${p.birthDate ? `${ageFrom(p.birthDate)} años` : '—'}</td>
          <td>${last ? fmtDate(last.date) : '<span class="muted">—</span>'}</td>
          <td class="num"><span class="money ${balance > 0 ? 'neg' : ''}">${balance > 0 ? money(balance) : 'Al día'}</span></td>
          <td><div class="act">
            <button title="Ver ficha" aria-label="Ver ficha" data-view="${p.id}">${icon('eye')}</button>
            <button title="Editar" aria-label="Editar" data-edit="${p.id}">${icon('edit')}</button>
            ${can('delete') ? `<button class="del" title="Eliminar" aria-label="Eliminar" data-del="${p.id}">${icon('trash')}</button>` : ''}
          </div></td></tr>`;
      }).join('') : `<tr><td colspan="7" class="empty">${DB.all('patients').length ? 'Ningún paciente coincide con la búsqueda.' : 'Todavía no hay pacientes. Toca “Nuevo paciente” para registrar el primero.'}</td></tr>`;
      el.querySelector('[data-count]').textContent = U.plural(current.length, 'paciente', 'pacientes');
    };

    const insurers = [...new Set(DB.all('patients').map((p) => p.insurance || 'Particular'))].sort();
    el.innerHTML = `
      ${pageHead('Pacientes', 'Fichas, seguro y saldo de cada paciente', `<button class="btn" data-csv>${icon('download')}CSV</button><button class="btn btn-primary" data-new>${icon('plus')}Nuevo paciente</button>`)}
      <div class="card">
        <div class="toolbar">
          <input class="grow" data-q type="search" placeholder="Buscar por nombre, N.º de historia, cédula, teléfono o correo…" aria-label="Buscar pacientes">
          <select data-insurance aria-label="Seguro"><option value="">Todos los seguros</option>${insurers.map((i) => `<option>${esc(i)}</option>`).join('')}</select>
          <span class="muted" data-count></span>
        </div>
        <div class="table-wrap"><table><thead><tr><th>Paciente</th><th>Contacto</th><th>Seguro</th><th class="num">Edad</th><th>Última visita</th><th class="num">Saldo</th><th>Acciones</th></tr></thead><tbody data-body></tbody></table></div>
      </div>`;

    render();
    el.querySelector('[data-q]').addEventListener('input', (e) => { q = e.target.value; render(); });
    el.querySelector('[data-insurance]').addEventListener('change', (e) => { insurance = e.target.value; render(); });
    el.querySelector('[data-new]').addEventListener('click', () => openPatientModal(null, (id) => App.go(`paciente-${id}`)));
    el.querySelector('[data-csv]').addEventListener('click', () => csvFile('pacientes.csv', current, [
      { label: 'N.º historia', value: (p) => p.record }, { label: 'Apellido', value: (p) => p.lastName }, { label: 'Nombre', value: (p) => p.firstName }, { label: 'Cédula', value: (p) => p.dni },
      { label: 'Nacimiento', value: (p) => p.birthDate }, { label: 'Teléfono', value: (p) => p.phone }, { label: 'Correo', value: (p) => p.email },
      { label: 'Seguro', value: (p) => p.insurance }, { label: 'Póliza', value: (p) => p.insuranceNumber }, { label: 'Saldo', value: (p) => DB.patientBalance(p.id).balance },
    ], 'Pacientes'));
    el.querySelector('[data-body]').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.view) App.go(`paciente-${b.dataset.view}`);
      if (b.dataset.edit) openPatientModal(patientById(b.dataset.edit), render);
      if (b.dataset.del) {
        const p = patientById(b.dataset.del);
        confirmDialog(`¿Eliminar a ${fullName(p)}? También se borran sus citas, presupuestos, cobros, historia clínica y odontograma.`, () => {
          DB.removePatient(p.id, `Paciente ${fullName(p)} eliminado con sus registros`);
          toast('Paciente eliminado');
          render();
        });
      }
    });
  };

  /* =====================================================================
     FICHA DEL PACIENTE
     ===================================================================== */
  /** El titular elige qué tratamiento del catálogo se cobra por cada tipo de hallazgo del odontograma. */
  const findingPricesModal = (after) => {
    const treatments = [...DB.all('treatments')].sort((a, b) => a.name.localeCompare(b.name));
    const mapping = DB.settings().findingTreatments || {};
    const kinds = Odontogram.STATES.filter((st) => st.key !== 'sano');
    const priceOf = (t) => (!t ? '—' : Number(t.price) > 0 ? money(t.price) : 'Sin precio');
    const priceText = (key, value) => {
      if (value === '') return '—';
      if (value === '__auto') {
        const label = Odontogram.autoLabel(key, treatments);
        if (!label) return '—';
        // Mismo orden que los nombres del tratamiento automático.
        return label.split(' / ').map((name) => priceOf(treatments.find((x) => x.name === name))).join(' / ');
      }
      return priceOf(treatments.find((x) => x.id === value));
    };
    openModal({
      title: 'Precios de los hallazgos', size: 'lg',
      body: `<div class="stack">
        <p class="hint">Elige qué tratamiento de tu catálogo se cobra por cada hallazgo. El precio es el del catálogo y lo cambias en <a href="#tratamientos">Tratamientos</a>. En cada paciente también puedes cambiar el tratamiento o el precio de un hallazgo.</p>
        <div class="table-wrap"><table><thead><tr><th>Hallazgo</th><th>Se cobra</th><th class="num">Precio</th></tr></thead><tbody>
        ${kinds.map((st) => {
          const value = mapping[st.key] === undefined ? '__auto' : mapping[st.key];
          const auto = Odontogram.autoLabel(st.key, treatments);
          return `<tr>
            <td><span class="badge" style="background:${st.color}1a;color:${st.color}">${esc(st.label)}</span></td>
            <td><select class="cell-input finding-map" name="map_${st.key}" data-kind="${st.key}" aria-label="Tratamiento que se cobra por ${esc(st.label)}">
              <option value="__auto" ${value === '__auto' ? 'selected' : ''}>Automático${auto ? `: ${esc(auto)}` : ' (no se cobra)'}</option>
              <option value="" ${value === '' ? 'selected' : ''}>No se cobra</option>
              ${treatments.map((t) => `<option value="${esc(t.id)}" ${value === t.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
            </select></td>
            <td class="num" data-price-for="${st.key}">${priceText(st.key, value)}</td></tr>`;
        }).join('')}
        </tbody></table></div>
      </div>`,
      submitLabel: 'Guardar',
      onMount: (form) => form.addEventListener('change', (e) => {
        const sel = e.target.closest('[data-kind]');
        if (sel) form.querySelector(`[data-price-for="${sel.dataset.kind}"]`).textContent = priceText(sel.dataset.kind, sel.value);
      }),
      onSubmit: (data) => {
        const map = {};
        kinds.forEach((st) => { const v = data[`map_${st.key}`]; if (v !== undefined && v !== '__auto') map[st.key] = v; });
        DB.saveConfig({ findingTreatments: map });
        toast('Precios de los hallazgos guardados');
        if (after) after();
        return undefined;
      },
    });
  };

  const PATIENT_TABS = [
    ['info', 'Información'], ['odontograma', 'Odontograma'], ['historia', 'Historia clínica'], ['fotos', 'Fotos'], ['consentimientos', 'Consentimientos'],
    ['cuenta', 'Cuenta corriente'], ['citas', 'Citas'], ['pagos', 'Cobros'],
  ];

  const patientDetail = (el, { id, tab = 'info' }) => {
    let p = patientById(id);
    if (!p) { el.innerHTML = '<div class="card empty">No encontramos este paciente. Puede que lo hayan eliminado. <a href="#pacientes">Volver a pacientes</a></div>'; return; }
    if (!PATIENT_TABS.some(([k]) => k === tab)) tab = 'info';
    let photoFilter = '';

    const renderHeader = () => {
      const { balance } = DB.patientBalance(p.id);
      const alerts = [p.allergies && `Alergia: ${esc(p.allergies)}`, ...anamnesisAlerts(p).map(esc), p.conditions && esc(p.conditions), p.medications && `Medicación: ${esc(p.medications)}`].filter(Boolean);
      return `<div class="patient-head">
        <a href="#pacientes" class="icon-btn" title="Volver a pacientes" aria-label="Volver a pacientes">${icon('back')}</a>
        <button type="button" class="avatar lg avatar-edit" data-avatar${photoAttr(p.photo)} title="${p.photo ? 'Cambiar foto de perfil' : 'Agregar foto de perfil'}" aria-label="${p.photo ? 'Cambiar foto de perfil' : 'Agregar foto de perfil'}"><span>${esc(initials(p.firstName, p.lastName))}</span><i class="avatar-cam" aria-hidden="true">${icon('camera')}</i></button>
        <div class="grow"><h1>${esc(fullName(p))}</h1><div class="muted">${p.record ? `<span class="record-tag">${esc(recordLabel(p))}</span> ` : ''}${p.dni ? `C.I. ${esc(p.dni)}` : 'Sin cédula'}${p.birthDate ? ` · ${ageFrom(p.birthDate)} años` : ''} · ${esc(p.insurance || 'Particular')}${contactPhone(p) ? ` · <a href="${esc(U.waLink(contactPhone(p)))}" target="_blank" rel="noopener">${esc(contactPhone(p))}</a>` : ''}</div>
          ${isMinor(p) && repName(p) ? `<div class="rep-line">${icon('users')}Representante: <strong>${esc(repName(p))}</strong>${p.repRelation ? ` (${esc(p.repRelation.toLowerCase())})` : ''}${p.repDni ? ` · C.I. ${esc(p.repDni)}` : ''}</div>` : ''}</div>
        <div class="balance-box ${balance > 0 ? 'balance-debt' : 'balance-ok'}"><small>Saldo</small><strong>${balance > 0 ? money(balance) : 'Al día'}</strong>${balance > 0 && window.Rates && Rates.equiv(balance) ? `<small class="balance-equiv">≈ ${esc(Rates.equiv(balance))}</small>` : ''}</div>
      </div>
      ${alerts.length ? `<div class="banner banner-warn">${icon('alert')}<div class="grow"><strong>Alertas médicas:</strong> ${alerts.join(' · ')}</div></div>` : ''}
      <div class="tabs" role="tablist">${PATIENT_TABS.map(([k, l]) => `<button role="tab" aria-selected="${k === tab}" data-tab="${k}" class="${k === tab ? 'active' : ''}">${l}</button>`).join('')}</div>`;
    };

    const body = () => {
      switch (tab) {
        case 'odontograma':
          return '<div class="card card-pad"><h3 class="section-title">Odontograma digital</h3><div data-odo></div></div>';
        case 'historia': {
          const list = DB.all('history').filter((h) => h.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
          return `${anamnesisCard(p)}<div class="card"><div class="card-head"><h3>Historia clínica${p.record ? ` <span class="record-tag">N.º ${esc(p.record)}</span>` : ''}</h3>${can('clinical') ? `<div class="head-actions"><button class="btn btn-sm" data-new-rx>${icon('file')}Récipe</button><button class="btn btn-primary btn-sm" data-new-h>${icon('plus')}Nueva evolución</button></div>` : ''}</div>
            <div class="card-body">${list.length ? `<div class="timeline">${list.map((h) => `<div class="tl-item${h.kind === 'recipe' ? ' tl-rx' : ''}"><div class="date">${fmtDate(h.date)} · ${esc(userName(h.dentistId))}</div><h4>${h.kind === 'recipe' ? `${icon('file')}` : ''}${esc(h.title)}</h4>
              ${h.kind === 'recipe' ? `<ul class="rx-summary">${(h.meds || []).map((m) => `<li><strong>${esc(m.name)}</strong> · ${esc(m.how)}</li>`).join('')}</ul>
                <div class="rx-actions"><button type="button" class="btn btn-sm" data-show-rx="${h.id}">${icon('print')}Ver e imprimir</button>${contactPhone(p) ? `<a class="btn btn-sm" target="_blank" rel="noopener" href="${esc(U.waLink(contactPhone(p), recipeText(h)))}">${icon('whatsapp')}Enviar por WhatsApp</a>` : ''}</div>` : `<p>${esc(h.notes)}</p>`}
              ${can('clinical') ? `<div class="act"><button data-edit-h="${h.id}" title="Editar" aria-label="Editar">${icon('edit')}</button>${can('delete') ? `<button class="del" data-del-h="${h.id}" title="Eliminar" aria-label="Eliminar">${icon('trash')}</button>` : ''}</div>` : ''}</div>`).join('')}</div>` : `<div class="empty">Todavía no hay evoluciones en la historia clínica.${can('clinical') ? '' : ' Solo los odontólogos pueden agregarlas.'}</div>`}</div></div>`;
        }
        case 'fotos': {
          const photos = DB.all('photos').filter((x) => x.patientId === p.id)
            .sort((a, b) => `${b.date}${b.createdAt || ''}`.localeCompare(`${a.date}${a.createdAt || ''}`));
          const counts = photos.reduce((acc, x) => { acc[x.category] = (acc[x.category] || 0) + 1; return acc; }, {});
          const cats = Object.keys(counts);
          if (photoFilter && !counts[photoFilter]) photoFilter = '';
          const list = photoFilter ? photos.filter((x) => x.category === photoFilter) : photos;
          const chips = cats.length > 1
            ? `<div class="chips" role="group" aria-label="Filtrar fotos">${[['', 'Todas', photos.length], ...cats.map((c) => [c, c, counts[c]])].map(([v, l, n]) => `<button type="button" class="chip ${v === photoFilter ? 'active' : ''}" data-photo-filter="${esc(v)}" aria-pressed="${v === photoFilter}">${esc(l)} <span>${n}</span></button>`).join('')}</div>`
            : '';
          return `<div class="card"><div class="card-head"><h3>Fotos clínicas</h3>${can('clinical') ? `<button class="btn btn-primary btn-sm" data-new-photo>${icon('camera')}Agregar fotos</button>` : ''}</div>
            ${chips}
            <div class="card-body">${list.length ? `<div class="photo-grid">${list.map((x) => `<button type="button" class="photo-tile" data-open-photo="${x.id}">
                <div class="photo-thumb"${photoAttr(x.thumb || x.path)}></div>
                <div class="photo-cap"><strong>${esc(x.category)}${x.tooth ? ` · Pieza ${esc(x.tooth)}` : ''}</strong><small>${fmtDate(x.date)}</small></div>
              </button>`).join('')}</div>`
              : `<div class="empty">Todavía no hay fotos de este paciente.${can('clinical') ? ' Agrega fotos de caries, fracturas o del antes y después de un tratamiento.' : ' Solo los odontólogos pueden agregarlas.'}</div>`}</div></div>`;
        }
        case 'consentimientos': {
          const list = DB.all('consents').filter((c) => c.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
          return `<div class="card"><div class="card-head"><h3>Consentimientos informados</h3><button class="btn btn-primary btn-sm" data-new-c>${icon('plus')}Nuevo consentimiento</button></div>
            <div class="table-wrap"><table><thead><tr><th>Tipo</th><th>Fecha</th><th>Estado</th><th>Notas</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>
            ${list.map((c) => `<tr><td><strong>${esc(c.type)}</strong>${c.signerName ? `<br><small class="muted">Firmó ${esc(c.signerName)}${c.signerRole === 'representante' ? ' (representante)' : ''}</small>` : ''}</td><td>${fmtDate(c.date)}</td><td>${c.signature ? '<span class="badge b-ok">Firma digital</span>' : c.signed ? '<span class="badge b-ok">Firmado</span>' : '<span class="badge b-warn">Falta firmar</span>'}</td><td class="muted">${esc(c.notes)}</td>
              <td><div class="act"><button title="Ver e imprimir" aria-label="Ver e imprimir" data-show-c="${c.id}">${icon('eye')}</button>${c.signed ? '' : `<button title="Marcar como firmado" aria-label="Marcar como firmado" data-sign="${c.id}">${icon('check')}</button>`}${can('delete') ? `<button class="del" data-del-c="${c.id}" aria-label="Eliminar">${icon('trash')}</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="5" class="empty">Sin consentimientos registrados.</td></tr>'}
            </tbody></table></div></div>`;
        }
        case 'cuenta': {
          const accepted = DB.all('budgets').filter((b) => b.patientId === p.id && ['aceptado', 'en_curso', 'finalizado'].includes(b.status));
          const pays = DB.all('payments').filter((x) => x.patientId === p.id);
          const moves = [
            ...accepted.map((b) => ({ date: b.date, concept: `Presupuesto #${b.number} (${DB.BUDGET_STATUS[b.status]})`, debit: DB.budgetTotal(b), credit: 0 })),
            ...pays.map((x) => ({ date: x.date, concept: `${x.concept} · ${x.method}`, debit: 0, credit: Number(x.amount) })),
          ].sort((a, b) => a.date.localeCompare(b.date));
          let running = 0;
          const { charged, paid, balance } = DB.patientBalance(p.id);
          return `<div class="grid grid-3 gap-bottom">
              ${statTile('sky', 'file', money(charged), 'Total presupuestado')}
              ${statTile('green', 'cash', money(paid), 'Total cobrado')}
              ${statTile(balance > 0 ? 'rose' : 'teal', 'wallet', money(Math.max(0, balance)), balance < 0 ? `Saldo a favor: ${money(-balance)}` : 'Saldo pendiente')}
            </div>
            <div class="card"><div class="card-head"><h3>Movimientos</h3><button class="btn btn-primary btn-sm" data-new-pay>${icon('plus')}Registrar cobro</button></div>
            <div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Concepto</th><th class="num">Debe</th><th class="num">Haber</th><th class="num">Saldo</th></tr></thead><tbody>
            ${moves.map((m) => { running = U.cents(running + m.debit - m.credit); return `<tr><td>${fmtDate(m.date)}</td><td>${esc(m.concept)}</td><td class="num">${m.debit ? money(m.debit) : ''}</td><td class="num credit">${m.credit ? money(m.credit) : ''}</td><td class="num"><span class="money ${running > 0 ? 'neg' : ''}">${money(running)}</span></td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">Sin movimientos.</td></tr>'}
            </tbody></table></div></div>`;
        }
        case 'citas': {
          const list = DB.all('appointments').filter((a) => a.patientId === p.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
          return `<div class="card"><div class="card-head"><h3>Citas</h3><button class="btn btn-primary btn-sm" data-new-appt>${icon('plus')}Agendar cita</button></div>
            <div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Hora</th><th>Profesional</th><th>Motivo</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>
            ${list.map((a) => { const t = treatmentById(a.treatmentId); return `<tr><td>${fmtDate(a.date)}</td><td class="num">${esc(a.time)}</td><td>${esc(userName(a.dentistId))}</td><td>${esc(t ? t.name : 'Consulta')}</td><td>${apptBadge(a.status)}</td><td><div class="act"><button data-edit-appt="${a.id}" aria-label="Editar cita">${icon('edit')}</button></div></td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">Sin citas registradas.</td></tr>'}
            </tbody></table></div></div>`;
        }
        case 'pagos': {
          const list = DB.all('payments').filter((x) => x.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
          const budgets = DB.all('budgets').filter((b) => b.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date));
          return `<div class="card gap-bottom"><div class="card-head"><h3>Presupuestos</h3><button class="btn btn-sm" data-new-budget>${icon('plus')}Nuevo presupuesto</button></div>
            <div class="table-wrap"><table><thead><tr><th>N.º</th><th>Fecha</th><th>Profesional</th><th class="num">Total</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>
            ${budgets.map((b) => `<tr><td>#${b.number}</td><td>${fmtDate(b.date)}</td><td>${esc(userName(b.dentistId))}</td><td class="num money">${money(DB.budgetTotal(b))}</td><td>${budgetBadge(b.status)}</td><td><div class="act"><button data-show-b="${b.id}" title="Ver documento" aria-label="Ver documento">${icon('eye')}</button></div></td></tr>`).join('') || '<tr><td colspan="6" class="empty">Sin presupuestos.</td></tr>'}
            </tbody></table></div></div>
            <div class="card"><div class="card-head"><h3>Cobros</h3><button class="btn btn-primary btn-sm" data-new-pay>${icon('plus')}Registrar cobro</button></div>
            <div class="table-wrap"><table><thead><tr><th>Recibo</th><th>Fecha</th><th>Concepto</th><th>Método</th><th class="num">Monto</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>
            ${list.map((x) => `<tr><td>${esc(x.receipt)}</td><td>${fmtDate(x.date)}</td><td>${esc(x.concept)}</td><td>${esc(x.method)}</td><td class="num money">${payAmount(x)}</td><td><div class="act"><button data-show-r="${x.id}" title="Ver recibo" aria-label="Ver recibo">${icon('eye')}</button></div></td></tr>`).join('') || '<tr><td colspan="6" class="empty">Sin cobros registrados.</td></tr>'}
            </tbody></table></div></div>`;
        }
        default:
          return `${recallCard(p)}<div class="grid grid-2">
            <div class="card"><div class="card-head"><h3>Datos personales</h3><button class="btn btn-sm" data-edit-p>${icon('edit')}Editar</button></div>
              <div class="card-body"><dl class="kv">
                <dt>Nombre completo</dt><dd>${esc(p.firstName)} ${esc(p.lastName)}</dd>
                <dt>N.º de historia clínica</dt><dd>${esc(p.record) || '—'}</dd>
                <dt>Cédula</dt><dd>${esc(p.dni) || 'Sin cédula (menor de 9 años)'}</dd>
                ${isMinor(p) ? `<dt>Representante</dt><dd>${esc(repName(p)) || '—'}${p.repRelation ? ` · ${esc(p.repRelation)}` : ''}${p.repDni ? `<br><small class="muted">C.I. ${esc(p.repDni)}${p.repPhone ? ` · ${esc(p.repPhone)}` : ''}</small>` : ''}</dd>` : ''}
                <dt>Motivo de consulta</dt><dd>${esc(p.reason) || '—'}</dd>
                <dt>Fecha de nacimiento</dt><dd>${fmtDate(p.birthDate)}${p.birthDate ? ` (${ageFrom(p.birthDate)} años)` : ''}</dd>
                <dt>Sexo</dt><dd>${{ F: 'Femenino', M: 'Masculino' }[p.sex] || '—'}</dd>
                <dt>Teléfono</dt><dd>${esc(p.phone) || '—'}</dd>
                <dt>Correo</dt><dd>${esc(p.email) || '—'}</dd>
                <dt>Dirección</dt><dd>${esc(p.address) || '—'}</dd>
                <dt>Seguro</dt><dd>${esc(p.insurance || 'Particular')}${p.insuranceNumber ? ` · Póliza ${esc(p.insuranceNumber)}` : ''}</dd>
                <dt>Paciente desde</dt><dd>${fmtDate(p.createdAt)}</dd>
              </dl></div></div>
            <div class="card"><div class="card-head"><h3>Información médica</h3></div>
              <div class="card-body"><dl class="kv">
                <dt>Alergias</dt><dd>${esc(p.allergies) || 'Ninguna conocida'}</dd>
                <dt>Medicación</dt><dd>${esc(p.medications) || '—'}</dd>
                <dt>Antecedentes</dt><dd>${esc(p.conditions) || '—'}</dd>
                <dt>Observaciones</dt><dd>${esc(p.notes) || '—'}</dd>
              </dl></div></div>
          </div>`;
      }
    };

    const render = () => {
      p = patientById(id) || p;
      el.innerHTML = renderHeader() + `<div>${body()}</div>`;
      // En el celular las pestañas se deslizan de lado: la abierta queda siempre a la vista.
      const tabsBar = el.querySelector('.tabs');
      const activeTab = tabsBar && tabsBar.querySelector('.active');
      if (activeTab && tabsBar.scrollWidth > tabsBar.clientWidth) tabsBar.scrollLeft = activeTab.offsetLeft - tabsBar.offsetLeft - (tabsBar.clientWidth - activeTab.offsetWidth) / 2;
      if (tab === 'odontograma') {
        const me = App.user();
        Odontogram.mount(el.querySelector('[data-odo]'), DB.getOdontogram(p.id), (data, detail) => DB.setOdontogram(p.id, data, `${fullName(p)} · ${detail}`), !can('clinical'), {
          treatments: [...DB.all('treatments')].sort((a, b) => a.name.localeCompare(b.name)),
          mapping: DB.settings().findingTreatments || {},
          temporal: ageOf(p) !== null && ageOf(p) < 14, // niños: se ve también la dentición temporal
          money,
          onCreateBudget: (items) => openBudgetModal(null, {
            patientId: p.id, items, dentistId: me && isDentist(me) ? me.id : '',
            notes: `Según los hallazgos del odontograma del ${fmtDate(isoDate())}.`,
          }, () => App.go(patientHref(p.id, 'pagos').slice(1))),
          onEditPrices: can('settings') ? () => findingPricesModal(render) : null,
          // Cada tratamiento que se marca como hecho queda anotado en la historia clínica.
          onDone: (row) => {
            DB.insert('history', {
              patientId: p.id, date: isoDate(), dentistId: me && isDentist(me) ? me.id : '', kind: 'plan',
              title: `${row.name} · pieza ${row.num}${row.loc === 'pieza' ? '' : ` (${row.where.toLowerCase()})`}`,
              notes: `Tratamiento realizado según el plan del odontograma (${row.what.toLowerCase()}${row.loc === 'pieza' ? '' : `, cara ${row.where.toLowerCase()}`}).`,
            }, `${fullName(p)} · ${row.name} pieza ${row.num} realizado`);
            toast('Marcado como hecho y anotado en la historia clínica');
          },
          onCatalogPrices: can('catalog') ? () => catalogPricesModal(render) : null,
          onCatalogPrice: can('catalog') ? (t, price) => {
            DB.update('treatments', t.id, { price }, `Precio de "${t.name}": ${money(price)} (desde el odontograma)`);
            toast(`Listo: ${t.name} queda en ${money(price)} para todos tus pacientes`);
          } : null,
        });
      }
    };

    const historyModal = (h) => openModal({
      title: h ? 'Editar evolución' : 'Nueva evolución',
      body: `<div class="stack">
        <div class="form-grid"><label class="field">Fecha<input type="date" name="date" value="${h ? h.date : isoDate()}" required></label>
        <label class="field">Profesional<select name="dentistId" required>${options(dentists(), h ? h.dentistId : (App.user() && isDentist(App.user()) ? App.user().id : ''), (u) => `${u.firstName} ${u.lastName}`)}</select></label></div>
        <label class="field"><span>Título <span class="req">*</span></span><input name="title" required value="${esc(h && h.title)}" placeholder="Ej: Endodoncia pieza 36 (1.ª sesión)"></label>
        <label class="field"><span>Evolución / notas <span class="req">*</span></span><textarea name="notes" required rows="6">${esc(h && h.notes)}</textarea></label></div>`,
      submitLabel: h ? 'Guardar cambios' : 'Agregar evolución',
      onSubmit: (data) => {
        if (h) DB.update('history', h.id, data, `Evolución de ${fullName(p)} editada`);
        else DB.insert('history', { ...data, patientId: p.id }, `Evolución agregada a ${fullName(p)}`);
        toast('Historia clínica actualizada');
        render();
        return undefined;
      },
    });

    const previewFiles = (input, box) => {
      box.innerHTML = '';
      [...input.files].slice(0, 12).forEach((f) => {
        if (!f.type.startsWith('image/')) return;
        const img = new Image();
        img.alt = '';
        img.src = URL.createObjectURL(f);
        img.onload = () => URL.revokeObjectURL(img.src);
        box.appendChild(img);
      });
    };

    const profilePhotoModal = () => openModal({
      title: 'Foto de perfil',
      body: `<div class="stack">
        <div class="profile-preview"><div class="avatar xl" data-preview${photoAttr(p.photo)}><span>${esc(initials(p.firstName, p.lastName))}</span></div></div>
        <label class="field"><span>Elige una foto o tómala con la cámara <span class="req">*</span></span><input type="file" name="file" accept="image/*" required></label>
        ${p.photo ? `<button type="button" class="btn btn-sm btn-danger-soft" data-remove-photo>${icon('trash')}Quitar la foto actual</button>` : ''}
      </div>`,
      submitLabel: 'Guardar foto',
      onMount: (form) => {
        const input = form.querySelector('[name=file]');
        const box = form.querySelector('[data-preview]');
        input.addEventListener('change', () => {
          const f = input.files[0];
          if (!f || !f.type.startsWith('image/')) return;
          box.removeAttribute('data-photo');
          box.dataset.photoState = 'local';
          box.querySelectorAll('img').forEach((x) => x.remove());
          const img = new Image();
          img.alt = '';
          img.src = URL.createObjectURL(f);
          box.appendChild(img);
          box.classList.add('has-photo');
        });
        const removeBtn = form.querySelector('[data-remove-photo]');
        if (removeBtn) removeBtn.addEventListener('click', () => {
          const old = p.photo;
          DB.update('patients', p.id, { photo: '' }, `Foto de perfil de ${fullName(p)} quitada`);
          Photos.remove([old]).catch(() => {});
          U.closeModal();
          toast('Foto de perfil quitada');
          render();
        });
      },
      onSubmit: async (data, form) => {
        const file = form.querySelector('[name=file]').files[0];
        const { path } = await Photos.upload(p.id, file, 'perfil');
        const old = p.photo;
        DB.update('patients', p.id, { photo: path }, `Foto de perfil de ${fullName(p)} actualizada`);
        if (old) Photos.remove([old]).catch(() => {});
        toast('Foto de perfil guardada');
        render();
        return undefined;
      },
    });

    const addPhotosModal = () => openModal({
      title: 'Agregar fotos',
      body: `<div class="stack">
        <label class="field"><span>Fotos <span class="req">*</span></span><input type="file" name="files" accept="image/*" multiple required></label>
        <div class="photo-picks" data-picks></div>
        <div class="form-grid form-grid-3">
          <label class="field">Tipo<select name="category">${Photos.CATEGORIES.map((c) => `<option>${c}</option>`).join('')}</select></label>
          <label class="field">Pieza dental<input name="tooth" inputmode="numeric" maxlength="2" placeholder="Ej: 36"></label>
          <label class="field">Fecha<input type="date" name="date" value="${isoDate()}" required></label>
        </div>
        <label class="field">Nota<textarea name="note" rows="3" placeholder="Ej: Caries oclusal profunda, se indica restauración"></textarea></label>
        <p class="hint">Las fotos son privadas: solo las ve el equipo de tu clínica. Puedes elegir varias a la vez.</p>
      </div>`,
      submitLabel: 'Subir fotos',
      onMount: (form) => {
        const input = form.querySelector('[name=files]');
        input.addEventListener('change', () => previewFiles(input, form.querySelector('[data-picks]')));
      },
      onSubmit: async (data, form) => {
        const tooth = String(data.tooth || '').trim();
        if (tooth && !validTooth(tooth)) { toast('Escribe la pieza en numeración FDI: de 11 a 48, o de 51 a 85 en dientes de leche.', 'err'); return false; }
        const files = [...form.querySelector('[name=files]').files];
        const submit = form.querySelector('[data-submit]');
        const me = App.user();
        let saved = 0;
        let firstError = '';
        for (const file of files) {
          if (submit) submit.textContent = `Subiendo ${saved + 1} de ${files.length}…`;
          try {
            const { path, thumb } = await Photos.upload(p.id, file, 'foto');
            DB.insert('photos', {
              patientId: p.id, path, thumb, category: data.category, tooth, date: data.date,
              note: String(data.note || '').trim(), by: me ? me.id : '', createdAt: new Date().toISOString(),
            }, `Foto (${data.category}${tooth ? `, pieza ${tooth}` : ''}) agregada a ${fullName(p)}`);
            saved += 1;
          } catch (err) { if (!firstError) firstError = err.message; }
        }
        if (saved) { toast(saved === 1 ? 'Foto guardada' : `${saved} fotos guardadas`); render(); }
        if (firstError) { toast(saved ? `${firstError} (${files.length - saved} sin subir)` : firstError, 'err'); return saved ? undefined : false; }
        return undefined;
      },
    });

    const viewPhoto = (ph) => {
      const title = `${ph.category}${ph.tooth ? ` · Pieza ${ph.tooth}` : ''}`;
      openModal({
        title, size: 'lg', hideFooter: true,
        body: `<div class="photo-view">
          <div class="photo-full"${photoAttr(ph.path)}></div>
          <dl class="kv">
            <dt>Fecha</dt><dd>${fmtDate(ph.date)}</dd>
            <dt>Subida por</dt><dd>${esc(userName(ph.by))}</dd>
            ${ph.note ? `<dt>Nota</dt><dd>${esc(ph.note)}</dd>` : ''}
          </dl>
          <div class="photo-actions">
            <a class="btn btn-sm" data-full target="_blank" rel="noopener" hidden>${icon('eye')}Abrir en tamaño completo</a>
            ${can('delete') ? `<button type="button" class="btn btn-sm btn-danger-soft" data-del-photo>${icon('trash')}Eliminar foto</button>` : ''}
          </div>
        </div>`,
        onMount: (form) => {
          Photos.url(ph.path).then((u) => { const a = form.querySelector('[data-full]'); if (u && a) { a.href = u; a.hidden = false; } }).catch(() => {});
          const del = form.querySelector('[data-del-photo]');
          if (del) del.addEventListener('click', () => confirmDialog('¿Eliminar esta foto? No se puede deshacer.', () => {
            DB.remove('photos', ph.id, `Foto (${ph.category}) de ${fullName(p)} eliminada`);
            Photos.remove([...new Set([ph.path, ph.thumb].filter(Boolean))]).catch(() => {});
            toast('Foto eliminada');
            render();
          }));
        },
      });
    };

    el.addEventListener('click', (e) => {
      const wa = e.target.closest('a[data-recall-wa]');
      if (wa) { markRecallNotified(wa.dataset.recallWa); setTimeout(render, 300); return; }
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.tab) { App.go(patientHref(p.id, d.tab).slice(1)); return; }
      if ('recallEdit' in d) { recallModal(p, render); return; }
      if ('avatar' in d) { profilePhotoModal(); return; }
      if ('newPhoto' in d) { addPhotosModal(); return; }
      if (d.openPhoto) { const ph = DB.get('photos', d.openPhoto); if (ph) viewPhoto(ph); return; }
      if ('photoFilter' in d) { photoFilter = d.photoFilter; render(); return; }
      if ('editP' in d) openPatientModal(p, render);
      if ('newH' in d) historyModal(null);
      if ('editAnam' in d) anamnesisModal(p, render);
      if (d.editH) { const h = DB.get('history', d.editH); if (h && h.kind === 'recipe') recipeModal(p, h, render); else historyModal(h); }
      if ('newRx' in d) recipeModal(p, null, render);
      if (d.showRx) showRecipe(DB.get('history', d.showRx));
      if (d.delH) confirmDialog('¿Eliminar esta evolución de la historia clínica?', () => { DB.remove('history', d.delH, `Evolución de ${fullName(p)} eliminada`); toast('Evolución eliminada'); render(); });
      if ('newC' in d) consentModal(p, render);
      if (d.showC) showConsent(DB.get('consents', d.showC));
      if (d.sign) { DB.update('consents', d.sign, { signed: true }, `Consentimiento firmado por ${fullName(p)}`); toast('Consentimiento marcado como firmado'); render(); }
      if (d.delC) confirmDialog('¿Eliminar este consentimiento?', () => { DB.remove('consents', d.delC, `Consentimiento de ${fullName(p)} eliminado`); render(); });
      if ('newPay' in d) openPaymentModal({ patientId: p.id }, render);
      if ('newBudget' in d) openBudgetModal(null, { patientId: p.id }, render);
      if (d.showB) showBudget(DB.get('budgets', d.showB));
      if (d.showR) showReceipt(DB.get('payments', d.showR));
      if ('newAppt' in d) openAppointmentModal(null, { patientId: p.id }, render);
      if (d.editAppt) openAppointmentModal(DB.get('appointments', d.editAppt), {}, render);
    });

    render();
  };

  /* =====================================================================
     AGENDA
     ===================================================================== */
  const agendaState = { start: null, view: 'semana', dentist: '' };
  const agenda = (el) => {
    const s = DB.settings();
    const startOfWeek = (d) => { const r = new Date(d); r.setHours(0, 0, 0, 0); r.setDate(r.getDate() - ((r.getDay() + 6) % 7)); return r; };
    const thisWeek = () => startOfWeek(new Date().getDay() === 0 ? addDays(new Date(), 1) : new Date());
    if (!agendaState.touched) agendaState.view = window.matchMedia('(max-width: 560px)').matches ? 'dia' : 'semana';
    if (!agendaState.start) agendaState.start = agendaState.view === 'dia' ? new Date() : thisWeek();

    const render = () => {
      const days = agendaState.view === 'dia' ? 1 : 6;
      const start = agendaState.view === 'dia' ? agendaState.start : startOfWeek(agendaState.start);
      const dates = Array.from({ length: days }, (_, i) => isoDate(addDays(start, i)));
      const openHour = Number(String(s.openTime || '08:00').slice(0, 2));
      const closeHour = Math.max(openHour + 1, Number(String(s.closeTime || '17:00').slice(0, 2)));
      const hours = [];
      for (let h = openHour; h < closeHour; h++) hours.push(h);
      const appts = DB.all('appointments').filter((a) => dates.includes(a.date) && (!agendaState.dentist || a.dentistId === agendaState.dentist) && a.status !== 'cancelada');
      const today = isoDate();

      let grid = '<div class="hcell"></div>' + dates.map((d) => { const dt = parseDate(d); return `<div class="hcell ${d === today ? 'today' : ''}">${dt.toLocaleDateString('es-VE', { weekday: 'short' })}<small>${dt.getDate()}</small></div>`; }).join('');
      hours.forEach((h) => {
        grid += `<div class="tcell">${pad(h)}:00</div>`;
        dates.forEach((d) => {
          const inHour = appts.filter((a) => a.date === d && Number(a.time.slice(0, 2)) === h).sort((a, b) => a.time.localeCompare(b.time));
          grid += `<div class="slot" data-slot="${d}|${pad(h)}:00" title="Agendar el ${fmtDate(d)} a las ${pad(h)}:00">${inHour.map((a, i) => {
            const p = patientById(a.patientId); const u = DB.get('users', a.dentistId); const color = u ? u.color : '#0d9488';
            const top = 3 + (Number(a.time.slice(3, 5)) / 60) * 50;
            const height = Math.max(24, (Number(a.duration) / 60) * 56 - 6);
            const width = inHour.length > 1 ? `left:calc(${(i * 100) / inHour.length}% + 3px);right:auto;width:calc(${100 / inHour.length}% - 6px);` : '';
            return `<div class="appt" role="button" tabindex="0" data-appt="${a.id}" style="top:${top}px;height:${height}px;${width}background:${esc(color)}26;border-color:${esc(color)}" title="${esc(fullName(p))} · ${esc(a.time)} · ${esc(userName(a.dentistId))}"><strong>${esc(p ? p.lastName : '?')}</strong>${esc(a.time)} · ${esc(u ? u.lastName : '')}</div>`;
          }).join('')}</div>`;
        });
      });

      el.querySelector('[data-cal]').innerHTML = `<div class="agenda ${days === 1 ? 'day' : ''}" style="--days:${days}">${grid}</div>`;
      el.querySelector('[data-title]').textContent = days === 1 ? fmtDateLong(start) : `${fmtDate(dates[0])} – ${fmtDate(dates[dates.length - 1])}`;
      el.querySelectorAll('[data-view]').forEach((x) => x.classList.toggle('active', x.dataset.view === agendaState.view));

      const listDates = dates.filter((d) => d >= today);
      const list = DB.all('appointments').filter((a) => listDates.includes(a.date) && (!agendaState.dentist || a.dentistId === agendaState.dentist)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      el.querySelector('[data-list]').innerHTML = list.map((a) => {
        const p = patientById(a.patientId);
        const reminder = p && contactPhone(p) ? `<a class="icon-btn sm" href="${esc(U.waLink(contactPhone(p), `Hola ${isMinor(p) && p.repFirstName ? `${p.repFirstName}, te recordamos la cita de ${p.firstName}` : `${p.firstName}, te recordamos tu cita`} en ${s.clinicName} el ${fmtDate(a.date)} a las ${a.time}. ¿Nos confirmas tu asistencia?`))}" target="_blank" rel="noopener" title="Recordar por WhatsApp" aria-label="Recordar cita por WhatsApp">${icon('whatsapp')}</a>` : '';
        return `<tr><td>${fmtDate(a.date)}</td><td class="num">${esc(a.time)}</td><td>${patientCell(p)}</td><td>${esc(userName(a.dentistId))}</td>
        <td><select class="badge-select" data-status="${a.id}" aria-label="Estado de la cita">${options(Object.keys(DB.APPT_STATUS).map((k) => ({ id: k })), a.status, (x) => DB.APPT_STATUS[x.id])}</select></td>
        <td><div class="act">${reminder}<button data-appt="${a.id}" aria-label="Editar cita">${icon('edit')}</button>${can('delete') ? `<button class="del" data-del-appt="${a.id}" aria-label="Eliminar cita">${icon('trash')}</button>` : ''}</div></td></tr>`;
      }).join('') || '<tr><td colspan="6" class="empty">No quedan citas en este período.</td></tr>';
    };

    el.innerHTML = `
      ${pageHead('Agenda', 'Toca un horario libre para agendar una cita', `<button class="btn btn-primary" data-new>${icon('plus')}Nueva cita</button>`)}
      <div class="card">
        <div class="toolbar">
          <div class="nav-group">
            <button class="icon-btn" data-prev aria-label="Anterior">${icon('chevronL')}</button>
            <button class="btn btn-sm" data-today>Hoy</button>
            <button class="icon-btn" data-next aria-label="Siguiente">${icon('chevronR')}</button>
          </div>
          <strong data-title class="grow agenda-title"></strong>
          <select data-dentist aria-label="Profesional"><option value="">Todos los profesionales</option>${options(dentists(), agendaState.dentist, (u) => `${u.firstName} ${u.lastName}`)}</select>
          <div class="seg"><button data-view="dia">Día</button><button data-view="semana">Semana</button></div>
        </div>
        <div class="table-wrap agenda-wrap" data-cal></div>
        <div class="legend">${dentists().map((u) => `<span><i style="background:${esc(u.color)}"></i>${esc(u.firstName)} ${esc(u.lastName)}</span>`).join('')}</div>
      </div>
      <div class="card mt"><div class="card-head"><h3>Próximas citas del período</h3><span class="muted small">Usa WhatsApp para recordarle la cita al paciente</span></div>
        <div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Hora</th><th>Paciente</th><th>Profesional</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody data-list></tbody></table></div></div>`;

    const step = () => (agendaState.view === 'dia' ? 1 : 7);
    el.querySelector('[data-prev]').addEventListener('click', () => { agendaState.start = addDays(agendaState.start, -step()); render(); });
    el.querySelector('[data-next]').addEventListener('click', () => { agendaState.start = addDays(agendaState.start, step()); render(); });
    el.querySelector('[data-today]').addEventListener('click', () => { agendaState.start = agendaState.view === 'dia' ? new Date() : thisWeek(); render(); });
    el.querySelector('[data-dentist]').addEventListener('change', (e) => { agendaState.dentist = e.target.value; render(); });
    el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
      agendaState.view = b.dataset.view;
      agendaState.touched = true;
      agendaState.start = agendaState.view === 'dia' ? new Date() : thisWeek();
      render();
    }));
    el.querySelector('[data-new]').addEventListener('click', () => openAppointmentModal(null, { dentistId: agendaState.dentist }, render));
    const openAppt = (apptId) => openAppointmentModal(DB.get('appointments', apptId), {}, render);
    el.addEventListener('click', (e) => {
      const ap = e.target.closest('[data-appt]');
      if (ap) { e.stopPropagation(); openAppt(ap.dataset.appt); return; }
      const del = e.target.closest('[data-del-appt]');
      if (del) { confirmDialog('¿Eliminar esta cita?', () => { DB.remove('appointments', del.dataset.delAppt, 'Cita eliminada'); toast('Cita eliminada'); render(); }); return; }
      const slot = e.target.closest('[data-slot]');
      if (slot) { const [date, time] = slot.dataset.slot.split('|'); openAppointmentModal(null, { date, time, dentistId: agendaState.dentist }, render); }
    });
    el.addEventListener('keydown', (e) => {
      const ap = e.target.closest && e.target.closest('.appt[data-appt]');
      if (ap && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openAppt(ap.dataset.appt); }
    });
    el.addEventListener('change', (e) => {
      const apptId = e.target.dataset.status;
      if (!apptId) return;
      DB.update('appointments', apptId, { status: e.target.value }, `Cita marcada como ${DB.APPT_STATUS[e.target.value]}`);
      toast('Estado actualizado');
      render();
    });
    render();
  };

  /* =====================================================================
     TRATAMIENTOS
     ===================================================================== */
  const SUGGESTED_TREATMENTS = [
    ['Consulta y diagnóstico', 'Diagnóstico', 30], ['Radiografía periapical', 'Diagnóstico', 15], ['Radiografía panorámica', 'Diagnóstico', 15],
    ['Limpieza y profilaxis', 'Prevención', 45], ['Aplicación de flúor', 'Prevención', 20], ['Sellante de fosas y fisuras', 'Prevención', 20],
    ['Restauración con resina (1 cara)', 'Operatoria', 40], ['Restauración con resina (2 o más caras)', 'Operatoria', 60],
    ['Endodoncia unirradicular', 'Endodoncia', 60], ['Endodoncia multirradicular', 'Endodoncia', 90],
    ['Tartrectomía y alisado radicular', 'Periodoncia', 60], ['Exodoncia simple', 'Cirugía', 30], ['Exodoncia de cordal', 'Cirugía', 60],
    ['Corona de porcelana', 'Prótesis', 60], ['Prótesis parcial removible', 'Prótesis', 60],
    ['Control de ortodoncia', 'Ortodoncia', 30], ['Instalación de brackets', 'Ortodoncia', 90],
    ['Implante dental', 'Implantes', 120], ['Blanqueamiento en consultorio', 'Estética', 60],
  ];
  // Hallazgos del odontograma que se cobran solos y el tratamiento sugerido que les toca
  // (la pieza de ejemplo decide entre uni y multirradicular, y entre exodoncia simple y de cordal).
  const FINDING_NEEDS = [
    ['caries', 16, 'Restauración con resina (1 cara)'], ['fractura', 16, 'Restauración con resina (2 o más caras)'],
    ['endodoncia', 11, 'Endodoncia unirradicular'], ['endodoncia', 36, 'Endodoncia multirradicular'],
    ['extraccion', 11, 'Exodoncia simple'], ['extraccion', 38, 'Exodoncia de cordal'],
    ['corona', 11, 'Corona de porcelana'], ['implante', 11, 'Implante dental'], ['protesis', 11, 'Prótesis parcial removible'],
  ];

  /**
   * Tratamientos automáticos. La primera vez que entra el titular, un catálogo vacío se llena con los
   * tratamientos más comunes, sin precio; si ya tenía catálogo, se agregan solo los que el odontograma
   * necesita y no encuentra. Pasa una sola vez por clínica: si después borran alguno, no vuelve.
   * Devuelve cuántos agregó.
   */
  const ensureCatalog = () => {
    if (!can('catalog') || !can('settings') || DB.settings().catalogReady) return 0;
    const current = DB.all('treatments');
    const wanted = current.length
      ? new Set(FINDING_NEEDS.filter(([state, num]) => !Odontogram.autoTreatment(state, num, current)).map(([, , name]) => name))
      : null;
    const rows = SUGGESTED_TREATMENTS.filter(([name]) => !wanted || wanted.has(name))
      .map(([name, category, duration]) => ({ name, category, duration, price: 0, description: '' }));
    if (rows.length) DB.insertMany('treatments', rows, `${U.plural(rows.length, 'tratamiento cargado', 'tratamientos cargados')} solos en el catálogo, sin precio`);
    DB.saveConfig({ catalogReady: true }, { silent: true });
    return rows.length;
  };

  /** Precios de todo el catálogo en una sola pantalla: escribes cada precio y guardas una vez. */
  const catalogPricesModal = (after) => {
    const all = DB.all('treatments');
    const odo = new Set(FINDING_NEEDS.map(([state, num]) => Odontogram.autoTreatment(state, num, all)).filter(Boolean).map((t) => t.id));
    const rank = (c) => { const i = DB.TREATMENT_CATEGORIES.indexOf(c); return i < 0 ? 99 : i; };
    const list = [...all].sort((a, b) => rank(a.category) - rank(b.category) || a.name.localeCompare(b.name));
    const unit = DB.settings().currency === 'VES' ? 'Bs.' : '$';
    const groups = [...new Set(list.map((t) => t.category))];
    openModal({
      title: 'Ponle precio a tus tratamientos', size: 'lg',
      body: `<div class="stack">
        <p class="hint">Escribe el precio de cada tratamiento y toca <strong>Guardar precios</strong>. Los que dicen <strong>Odontograma</strong> se cobran solos cuando marcas ese hallazgo en un paciente.</p>
        ${groups.map((g) => `<section class="price-group"><h4>${esc(g)}</h4>
          ${list.filter((t) => t.category === g).map((t) => `<label class="price-row">
            <span class="price-name">${esc(t.name)}${odo.has(t.id) ? ' <span class="badge b-info">Odontograma</span>' : ''}</span>
            <span class="price-field"><span>${unit}</span><input class="cell-input" type="number" name="p_${esc(t.id)}" min="0" step="0.01" inputmode="decimal" value="${Number(t.price) > 0 ? Number(t.price) : ''}" placeholder="Sin precio" aria-label="Precio de ${esc(t.name)}"></span>
          </label>`).join('')}</section>`).join('')}
      </div>`,
      submitLabel: 'Guardar precios',
      onSubmit: (data) => {
        const changes = list.map((t) => {
          const raw = String(data[`p_${t.id}`] || '').trim();
          return { id: t.id, before: Number(t.price) || 0, patch: { price: raw === '' ? 0 : U.cents(Math.max(0, Number(raw) || 0)) } };
        }).filter((c) => c.patch.price !== c.before);
        if (changes.length) DB.updateMany('treatments', changes, `Precios del catálogo: ${U.plural(changes.length, 'tratamiento cambió', 'tratamientos cambiaron')} de precio`);
        toast(changes.length ? `Listo: ${U.plural(changes.length, 'precio guardado', 'precios guardados')}` : 'No cambiaste ningún precio');
        if (after) after();
        return undefined;
      },
    });
  };

  const treatments = (el) => {
    let q = ''; let cat = '';
    const modal = (t) => openModal({
      title: t ? 'Editar tratamiento' : 'Nuevo tratamiento',
      body: `<div class="form-grid">
        <label class="field full"><span>Nombre <span class="req">*</span></span><input name="name" required value="${esc(t && t.name)}"></label>
        <label class="field">Categoría<select name="category">${options(DB.TREATMENT_CATEGORIES.map((c) => ({ id: c })), t ? t.category : 'Operatoria', (x) => x.id)}</select></label>
        <label class="field">Duración (min)<input type="number" name="duration" min="5" step="5" value="${t ? t.duration : 30}"></label>
        <label class="field full"><span>Precio <span class="req">*</span></span><input type="number" name="price" min="0" step="0.01" required inputmode="decimal" value="${t ? t.price : ''}"></label>
        <label class="field full">Descripción<textarea name="description">${esc(t && t.description)}</textarea></label></div>`,
      submitLabel: t ? 'Guardar cambios' : 'Crear tratamiento',
      onSubmit: (data) => {
        const record = { ...data, price: U.cents(data.price), duration: Number(data.duration) || 30 };
        if (t) DB.update('treatments', t.id, record, `Tratamiento "${record.name}" actualizado`);
        else DB.insert('treatments', record, `Tratamiento "${record.name}" creado`);
        toast('Catálogo actualizado');
        render();
        return undefined;
      },
    });
    const render = () => {
      const all = DB.all('treatments');
      const list = all.filter((t) => (!q || t.name.toLowerCase().includes(q.toLowerCase())) && (!cat || t.category === cat)).sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
      const noPrice = all.filter((t) => !(Number(t.price) > 0)).length;
      el.querySelector('[data-hint]').innerHTML = noPrice && can('catalog') ? `<div class="banner banner-warn">${icon('alert')}<div class="grow">${U.plural(noPrice, 'tratamiento no tiene', 'tratamientos no tienen')} precio.</div><button type="button" class="btn btn-sm" data-prices>Ponerles precio</button></div>` : '';
      const pricesBtn = el.querySelector('.page-actions [data-prices]');
      if (pricesBtn) pricesBtn.hidden = !all.length;
      el.querySelector('[data-body]').innerHTML = list.map((t) => `<tr ${can('catalog') ? `class="clickable" data-edit="${t.id}"` : ''}><td><strong>${esc(t.name)}</strong><small class="muted treat-meta">${esc(t.category)} · ${t.duration} min</small>${t.description ? `<br><small class="muted">${esc(t.description)}</small>` : ''}</td><td><span class="badge b-muted">${esc(t.category)}</span></td><td class="num">${t.duration} min</td><td class="num">${Number(t.price) > 0 ? `<span class="money">${money(t.price)}</span>` : '<span class="badge b-warn">Sin precio</span>'}</td>
        <td><div class="act">${can('catalog') ? `<button data-edit="${t.id}" aria-label="Editar">${icon('edit')}</button><button class="del" data-del="${t.id}" aria-label="Eliminar">${icon('trash')}</button>` : ''}</div></td></tr>`).join('')
        || (all.length ? '<tr><td colspan="5" class="empty">Ningún tratamiento coincide con la búsqueda.</td></tr>'
          : `<tr><td colspan="5" class="empty">El catálogo está vacío.${can('catalog') ? ` Agrega tus tratamientos uno por uno o <button class="link-btn" data-suggested>carga el catálogo sugerido</button> y después ponle tus precios.` : ''}</td></tr>`);
    };
    el.innerHTML = `${pageHead('Tratamientos', 'Tu catálogo con precios y duraciones', can('catalog') ? `<button class="btn" data-prices>${icon('cash')}Poner precios</button><button class="btn btn-primary" data-new>${icon('plus')}Nuevo tratamiento</button>` : '')}
      <div data-hint></div>
      <div class="card"><div class="toolbar"><input class="grow" data-q type="search" placeholder="Buscar tratamiento…" aria-label="Buscar tratamiento"><select data-cat aria-label="Categoría"><option value="">Todas las categorías</option>${DB.TREATMENT_CATEGORIES.map((c) => `<option>${c}</option>`).join('')}</select></div>
      <div class="table-wrap"><table class="treat-table"><thead><tr><th>Tratamiento</th><th>Categoría</th><th class="num">Duración</th><th class="num">Precio</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody data-body></tbody></table></div></div>`;
    el.querySelector('[data-q]').addEventListener('input', (e) => { q = e.target.value; render(); });
    el.querySelector('[data-cat]').addEventListener('change', (e) => { cat = e.target.value; render(); });
    const newBtn = el.querySelector('[data-new]');
    if (newBtn) newBtn.addEventListener('click', () => modal(null));
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-suggested]')) {
        DB.insertMany('treatments', SUGGESTED_TREATMENTS.map(([name, category, duration]) => ({ name, category, duration, price: 0, description: '' })), `${U.plural(SUGGESTED_TREATMENTS.length, 'tratamiento agregado', 'tratamientos agregados')} del catálogo sugerido`);
        render();
        catalogPricesModal(render);
        return;
      }
      if (e.target.closest('[data-prices]')) { catalogPricesModal(render); return; }
      const del = e.target.closest('[data-del]');
      if (del) { e.stopPropagation(); const t = DB.get('treatments', del.dataset.del); confirmDialog(`¿Eliminar "${t.name}" del catálogo? Los presupuestos que ya lo incluyen no cambian.`, () => { DB.remove('treatments', t.id, `Tratamiento "${t.name}" eliminado`); render(); }); return; }
      const edit = e.target.closest('[data-edit]');
      if (edit && can('catalog')) modal(DB.get('treatments', edit.dataset.edit));
    });
    render();
  };

  /* =====================================================================
     PRESUPUESTOS
     ===================================================================== */
  const budgets = (el) => {
    let q = ''; let status = '';
    let current = [];
    const render = () => {
      current = DB.all('budgets').filter((b) => {
        const p = patientById(b.patientId);
        return (!status || b.status === status) && (!q || `${fullName(p)} ${b.number}`.toLowerCase().includes(q.toLowerCase()));
      }).sort((a, b) => b.number - a.number);
      el.querySelector('[data-body]').innerHTML = current.map((b) => {
        const paid = DB.all('payments').filter((x) => x.budgetId === b.id).reduce((s, x) => s + Number(x.amount), 0);
        const total = DB.budgetTotal(b);
        return `<tr><td><strong>#${b.number}</strong></td><td>${patientCell(patientById(b.patientId))}</td><td>${esc(userName(b.dentistId))}</td>
          <td class="num money">${money(total)}</td><td class="num">${money(paid)}<br><small class="muted">${total ? Math.round((paid / total) * 100) : 0}%</small></td>
          <td><select class="badge-select" data-status="${b.id}" aria-label="Estado del presupuesto">${options(Object.keys(DB.BUDGET_STATUS).map((k) => ({ id: k })), b.status, (x) => DB.BUDGET_STATUS[x.id])}</select></td>
          <td class="muted">${fmtDate(b.date)}</td>
          <td><div class="act"><button title="Ver documento" aria-label="Ver documento" data-show="${b.id}">${icon('eye')}</button><button title="Editar" aria-label="Editar" data-edit="${b.id}">${icon('edit')}</button>${can('delete') ? `<button class="del" title="Eliminar" aria-label="Eliminar" data-del="${b.id}">${icon('trash')}</button>` : ''}</div></td></tr>`;
      }).join('') || `<tr><td colspan="8" class="empty">${DB.all('budgets').length ? 'Ningún presupuesto coincide con el filtro.' : 'Todavía no hay presupuestos. Toca “Nuevo presupuesto” para armar el primero.'}</td></tr>`;
    };
    el.innerHTML = `${pageHead('Presupuestos', 'Planes de tratamiento y su seguimiento', `<button class="btn" data-csv>${icon('download')}CSV</button><button class="btn btn-primary" data-new>${icon('plus')}Nuevo presupuesto</button>`)}
      <div class="card"><div class="toolbar"><input class="grow" data-q type="search" placeholder="Buscar por paciente o número…" aria-label="Buscar presupuestos"><select data-st aria-label="Estado"><option value="">Todos los estados</option>${Object.entries(DB.BUDGET_STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div class="table-wrap"><table><thead><tr><th>N.º</th><th>Paciente</th><th>Profesional</th><th class="num">Total</th><th class="num">Cobrado</th><th>Estado</th><th>Fecha</th><th>Acciones</th></tr></thead><tbody data-body></tbody></table></div></div>`;
    el.querySelector('[data-q]').addEventListener('input', (e) => { q = e.target.value; render(); });
    el.querySelector('[data-st]').addEventListener('change', (e) => { status = e.target.value; render(); });
    el.querySelector('[data-new]').addEventListener('click', () => openBudgetModal(null, {}, render));
    el.querySelector('[data-csv]').addEventListener('click', () => csvFile('presupuestos.csv', current, [
      { label: 'Número', value: (b) => b.number }, { label: 'Paciente', value: (b) => fullName(patientById(b.patientId)) }, { label: 'Profesional', value: (b) => userName(b.dentistId) },
      { label: 'Total', value: (b) => DB.budgetTotal(b) }, { label: 'Estado', value: (b) => DB.BUDGET_STATUS[b.status] }, { label: 'Fecha', value: (b) => b.date },
    ], 'Presupuestos'));
    el.querySelector('[data-body]').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.show) showBudget(DB.get('budgets', b.dataset.show));
      if (b.dataset.edit) openBudgetModal(DB.get('budgets', b.dataset.edit), {}, render);
      if (b.dataset.del) { const bud = DB.get('budgets', b.dataset.del); confirmDialog(`¿Eliminar el presupuesto #${bud.number}?`, () => { DB.remove('budgets', bud.id, `Presupuesto #${bud.number} eliminado`); render(); }); }
    });
    el.querySelector('[data-body]').addEventListener('change', (e) => {
      const budgetId = e.target.dataset.status;
      if (!budgetId) return;
      const b = DB.get('budgets', budgetId);
      DB.update('budgets', budgetId, { status: e.target.value }, `Presupuesto #${b.number}: ${DB.BUDGET_STATUS[e.target.value]}`);
      toast('Estado actualizado');
      render();
    });
    render();
  };

  /* =====================================================================
     COBROS A PACIENTES
     ===================================================================== */
  const payments = (el) => {
    const now = new Date();
    let from = isoDate(new Date(now.getFullYear(), now.getMonth(), 1));
    let to = isoDate(now);
    let method = '';
    let current = [];
    const renderCashea = () => {
      const box = el.querySelector('[data-cashea-pending]');
      const list = casheaPending();
      if (!list.length) { box.innerHTML = ''; return; }
      const total = list.reduce((t, x) => t + Number(x.c.amount), 0);
      const late = list.filter((x) => x.c.date < isoDate()).length;
      box.innerHTML = `<div class="card gap-bottom cashea-card">
        <div class="card-head"><div><h3><span class="cashea-mark">C</span>Por recibir de Cashea</h3><small class="muted">${U.plural(list.length, 'cuota', 'cuotas')} · ${money(total)}${late ? ` · <span class="neg">${U.plural(late, 'atrasada', 'atrasadas')}</span>` : ''}</small></div></div>
        <div class="card-body">${list.map(({ pay, c }) => { const p = patientById(pay.patientId); return `<div class="list-item cashea-item">
          <span class="badge b-violet time-chip">${fmtDate(c.date).slice(0, 5)}</span>
          <div class="grow"><strong>${esc(fullName(p))}</strong><small>Cuota ${c.n} de ${pay.cashea.count} · recibo ${esc(pay.receipt)}</small></div>
          <strong class="money">${money(c.amount)}</strong>${casheaDue(c.date)}
          <button class="btn btn-sm" data-cashea-ok="${pay.id}" data-n="${c.n}">${icon('check')}Recibida</button></div>`; }).join('')}</div></div>`;
    };
    const render = () => {
      renderCashea();
      current = DB.all('payments').filter((x) => x.date >= from && x.date <= to && (!method || x.method === method)).sort((a, b) => b.date.localeCompare(a.date));
      el.querySelector('[data-total]').textContent = money(current.reduce((s, x) => s + Number(x.amount), 0));
      el.querySelector('[data-body]').innerHTML = current.map((x) => `<tr><td>${fmtDate(x.date)}</td><td>${patientCell(patientById(x.patientId))}</td><td>${esc(x.concept)}${x.cashea ? `<br><small class="muted">${x.cashea.installments.filter((c) => c.receivedOn).length} de ${x.cashea.count} cuotas recibidas</small>` : ''}</td><td><span class="badge ${x.method === CASHEA ? 'b-violet' : 'b-muted'}">${esc(x.method)}</span>${x.reference ? `<br><small class="muted">ref. ${esc(x.reference)}</small>` : ''}</td><td class="num money">${payAmount(x)}</td><td class="muted">${esc(x.receipt)}</td>
        <td><div class="act"><button title="Ver recibo" aria-label="Ver recibo" data-show="${x.id}">${icon('eye')}</button>${can('delete') ? `<button class="del" title="Anular" aria-label="Anular cobro" data-del="${x.id}">${icon('trash')}</button>` : ''}</div></td></tr>`).join('') || '<tr><td colspan="7" class="empty">No hay cobros en el período elegido.</td></tr>';
    };
    el.innerHTML = `${pageHead('Cobros', 'Pagos de tus pacientes y sus recibos', `<button class="btn" data-csv>${icon('download')}CSV</button><button class="btn btn-primary" data-new>${icon('plus')}Registrar cobro</button>`)}
      <div data-cashea-pending></div>
      <div class="card"><div class="toolbar">
        <label class="field">Desde<input type="date" data-from value="${from}"></label>
        <label class="field">Hasta<input type="date" data-to value="${to}"></label>
        <label class="field">Método<select data-method><option value="">Todos</option>${DB.PAYMENT_METHODS.map((m) => `<option>${m}</option>`).join('')}</select></label>
        <div class="total-box"><small>Total del período</small><div class="money" data-total></div></div>
      </div>
      <div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Paciente</th><th>Concepto</th><th>Método</th><th class="num">Monto</th><th>Recibo</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody data-body></tbody></table></div></div>`;
    el.querySelector('[data-from]').addEventListener('change', (e) => { from = e.target.value; render(); });
    el.querySelector('[data-to]').addEventListener('change', (e) => { to = e.target.value; render(); });
    el.querySelector('[data-method]').addEventListener('change', (e) => { method = e.target.value; render(); });
    el.querySelector('[data-new]').addEventListener('click', () => openPaymentModal({}, render));
    el.querySelector('[data-csv]').addEventListener('click', () => csvFile(`cobros_${from}_${to}.csv`, current, [
      { label: 'Fecha', value: (x) => x.date }, { label: 'Paciente', value: (x) => fullName(patientById(x.patientId)) }, { label: 'Concepto', value: (x) => x.concept },
      { label: 'Método', value: (x) => x.method }, { label: 'Referencia', value: (x) => x.reference }, { label: 'Monto', value: (x) => x.amount }, { label: 'Recibo', value: (x) => x.receipt },
    ], 'Cobros'));
    el.querySelector('[data-cashea-pending]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cashea-ok]');
      if (b) markCasheaReceived(b.dataset.casheaOk, Number(b.dataset.n), render);
    });
    el.querySelector('[data-body]').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.show) showReceipt(DB.get('payments', b.dataset.show));
      if (b.dataset.del) confirmDialog('¿Anular este cobro? El saldo del paciente vuelve a sumarlo como deuda.', () => { const x = DB.get('payments', b.dataset.del); DB.remove('payments', x.id, `Cobro ${x.receipt} de ${money(x.amount)} anulado`); toast('Cobro anulado'); render(); }, 'Anular cobro');
    });
    render();
  };

  /* =====================================================================
     REPORTES
     ===================================================================== */
  const reports = (el) => {
    const now = new Date();
    let from = isoDate(new Date(now.getFullYear(), now.getMonth() - 5, 1));
    let to = isoDate(now);
    let tab = 'ingresos';
    const render = () => {
      const pays = DB.all('payments').filter((x) => x.date >= from && x.date <= to);
      const appts = DB.all('appointments').filter((a) => a.date >= from && a.date <= to);
      const total = pays.reduce((s, x) => s + Number(x.amount), 0);
      let html = '';
      if (tab === 'ingresos') {
        const byMonth = {};
        pays.forEach((x) => { const k = x.date.slice(0, 7); byMonth[k] = (byMonth[k] || 0) + Number(x.amount); });
        const months = [];
        let cursor = parseDate(`${from.slice(0, 7)}-01`);
        while (isoDate(cursor) <= to && months.length < 36) { months.push(isoDate(cursor).slice(0, 7)); cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1); }
        const max = Math.max(1, ...months.map((m) => byMonth[m] || 0));
        const byMethod = {};
        pays.forEach((x) => { byMethod[x.method] = (byMethod[x.method] || 0) + Number(x.amount); });
        const maxMethod = Math.max(1, ...Object.values(byMethod));
        html = `<div class="hero-figure"><p>Cobrado en el período</p><h2>${money(total)}</h2><p>${U.plural(pays.length, 'cobro', 'cobros')} · promedio ${money(pays.length ? total / pays.length : 0)}</p></div>
          <div class="grid grid-2"><div class="card card-pad"><h3 class="section-title">Cobrado por mes</h3>
            <div class="bars">${months.map((m) => `<div class="bar" title="${money(byMonth[m] || 0)}"><small>${byMonth[m] ? compactMoney(byMonth[m]) : ''}</small><div style="height:${((byMonth[m] || 0) / max) * 80}%"></div><small>${parseDate(`${m}-01`).toLocaleDateString('es-VE', { month: 'short' })}</small></div>`).join('')}</div></div>
          <div class="card card-pad"><h3 class="section-title">Por método de pago</h3>${Object.entries(byMethod).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="hbar"><div class="top"><span>${esc(k)}</span><strong class="num">${money(v)}</strong></div><div class="track"><div style="width:${(v / maxMethod) * 100}%"></div></div></div>`).join('') || '<div class="empty">Sin cobros en el período.</div>'}</div></div>`;
      } else if (tab === 'citas') {
        const counts = Object.fromEntries(Object.keys(DB.APPT_STATUS).map((k) => [k, appts.filter((a) => a.status === k).length]));
        const closed = counts.atendida + counts.ausente;
        html = `<div class="grid grid-4 gap-bottom">
            ${statTile('sky', 'calendar', appts.length, 'Citas totales')}
            ${statTile('green', 'check', counts.atendida, 'Atendidas')}
            ${statTile('rose', 'x', counts.ausente, 'No asistieron')}
            ${statTile('amber', 'activity', `${closed ? Math.round((counts.ausente / closed) * 100) : 0}%`, 'Inasistencia')}</div>
          <div class="card card-pad"><h3 class="section-title">Citas por profesional</h3>${dentists().map((u) => { const n = appts.filter((a) => a.dentistId === u.id).length; return `<div class="hbar"><div class="top"><span>${esc(u.firstName)} ${esc(u.lastName)}</span><strong class="num">${n}</strong></div><div class="track"><div style="width:${appts.length ? (n / appts.length) * 100 : 0}%;background:${esc(u.color)}"></div></div></div>`; }).join('') || '<div class="empty">Sin profesionales.</div>'}</div>`;
      } else if (tab === 'tratamientos') {
        const usage = {};
        DB.all('budgets').filter((b) => b.date >= from && b.date <= to && b.status !== 'rechazado').forEach((b) => b.items.forEach((it) => {
          usage[it.description] = usage[it.description] || { qty: 0, amount: 0 };
          usage[it.description].qty += Number(it.qty);
          usage[it.description].amount += it.qty * it.price;
        }));
        const rows = Object.entries(usage).sort((a, b) => b[1].amount - a[1].amount);
        const max = Math.max(1, ...rows.map(([, v]) => v.amount));
        html = `<div class="card card-pad"><h3 class="section-title">Tratamientos más presupuestados</h3>${rows.map(([k, v]) => `<div class="hbar"><div class="top"><span>${esc(k)} <small class="muted">×${v.qty}</small></span><strong class="num">${money(v.amount)}</strong></div><div class="track"><div style="width:${(v.amount / max) * 100}%"></div></div></div>`).join('') || '<div class="empty">Sin presupuestos en el período.</div>'}</div>`;
      } else {
        const debtors = DB.all('patients').map((p) => ({ p, ...DB.patientBalance(p.id) })).filter((x) => x.balance > 0).sort((a, b) => b.balance - a.balance);
        const totalDebt = debtors.reduce((s, x) => s + x.balance, 0);
        html = `<div class="hero-figure ${totalDebt ? 'debt' : ''}"><p>Lo que te deben tus pacientes</p><h2>${money(totalDebt)}</h2><p>${U.plural(debtors.length, 'paciente con saldo pendiente', 'pacientes con saldo pendiente')}</p></div>
          <div class="card"><div class="table-wrap"><table><thead><tr><th>Paciente</th><th>Teléfono</th><th class="num">Presupuestado</th><th class="num">Cobrado</th><th class="num">Saldo</th></tr></thead><tbody>
          ${debtors.map((x) => `<tr><td>${patientCell(x.p)}</td><td>${esc(x.p.phone)}</td><td class="num">${money(x.charged)}</td><td class="num">${money(x.paid)}</td><td class="num money neg">${money(x.balance)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No hay saldos pendientes.</td></tr>'}</tbody></table></div></div>`;
      }
      el.querySelector('[data-rep]').innerHTML = html;
      el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    };
    const quick = (k) => {
      const t = new Date();
      if (k === 'mes') { from = isoDate(new Date(t.getFullYear(), t.getMonth(), 1)); to = isoDate(t); }
      if (k === 'mesant') { from = isoDate(new Date(t.getFullYear(), t.getMonth() - 1, 1)); to = isoDate(new Date(t.getFullYear(), t.getMonth(), 0)); }
      if (k === 'trim') { from = isoDate(new Date(t.getFullYear(), t.getMonth() - 2, 1)); to = isoDate(t); }
      if (k === 'anio') { from = `${t.getFullYear()}-01-01`; to = isoDate(t); }
      el.querySelector('[data-from]').value = from;
      el.querySelector('[data-to]').value = to;
      render();
    };
    el.innerHTML = `${pageHead('Reportes', 'Cómo va tu consultorio')}
      <div class="tabs">${[['ingresos', 'Cobros'], ['citas', 'Citas'], ['tratamientos', 'Tratamientos'], ['deudas', 'Saldos pendientes']].map(([k, l]) => `<button data-tab="${k}">${l}</button>`).join('')}</div>
      <div class="card gap-bottom"><div class="toolbar flat">
        <label class="field">Desde<input type="date" data-from value="${from}"></label><label class="field">Hasta<input type="date" data-to value="${to}"></label>
        <div class="quick-ranges"><button class="btn btn-sm" data-q="mes">Este mes</button><button class="btn btn-sm" data-q="mesant">Mes anterior</button><button class="btn btn-sm" data-q="trim">Últimos 3 meses</button><button class="btn btn-sm" data-q="anio">Este año</button></div>
      </div></div>
      <div data-rep></div>`;
    el.querySelector('[data-from]').addEventListener('change', (e) => { from = e.target.value; render(); });
    el.querySelector('[data-to]').addEventListener('change', (e) => { to = e.target.value; render(); });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.tab) { tab = b.dataset.tab; render(); }
      if (b.dataset.q) quick(b.dataset.q);
    });
    render();
  };

  /* =====================================================================
     REGISTRO DE ACTIVIDAD
     ===================================================================== */
  const activity = (el) => {
    let mod = ''; let who = '';
    const ACTION_BADGE = { crear: 'b-ok', editar: 'b-info', eliminar: 'b-danger', exportar: 'b-warn', restaurar: 'b-warn' };
    const render = () => {
      const list = DB.all('activity').filter((a) => (!mod || a.module === mod) && (!who || a.userId === who));
      el.querySelector('[data-body]').innerHTML = list.slice(0, 300).map((a) => {
        const u = DB.get('users', a.userId);
        return `<tr><td class="muted nowrap">${fmtDateTime(a.date)}</td><td>${u ? `${esc(u.firstName)} ${esc(u.lastName)}` : '<span class="muted">—</span>'}</td><td><span class="badge ${ACTION_BADGE[a.action] || 'b-muted'}">${esc(a.action)}</span></td><td>${esc(a.module)}</td><td>${esc(a.detail)}</td></tr>`;
      }).join('') || '<tr><td colspan="5" class="empty">Todavía no hay actividad registrada.</td></tr>';
    };
    const modules = [...new Set(DB.all('activity').map((a) => a.module))].sort();
    el.innerHTML = `${pageHead('Actividad', 'Las últimas 300 acciones de tu equipo')}
      <div class="card"><div class="toolbar"><select data-mod aria-label="Módulo"><option value="">Todos los módulos</option>${modules.map((m) => `<option>${esc(m)}</option>`).join('')}</select>
      <select data-who aria-label="Persona"><option value="">Todas las personas</option>${options(DB.all('users'), '', (u) => `${u.firstName} ${u.lastName}`)}</select></div>
      <div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Persona</th><th>Acción</th><th>Módulo</th><th>Detalle</th></tr></thead><tbody data-body></tbody></table></div></div>`;
    el.querySelector('[data-mod]').addEventListener('change', (e) => { mod = e.target.value; render(); });
    el.querySelector('[data-who]').addEventListener('change', (e) => { who = e.target.value; render(); });
    render();
  };

  /* =====================================================================
     CONFIGURACIÓN DE LA CLÍNICA
     ===================================================================== */
  const settings = (el) => {
    const s = DB.settings();
    el.innerHTML = `${pageHead('Configuración', 'Datos de tu clínica, horario y respaldo')}
      <form class="card gap-bottom" data-form novalidate>
        <div class="card-head"><h3>Datos de la clínica</h3><span class="muted small">Aparecen en presupuestos y recibos</span></div>
        <div class="card-body form-grid">
          <label class="field full"><span>Nombre de la clínica <span class="req">*</span></span><input name="clinicName" value="${esc(s.clinicName)}" required></label>
          <label class="field">RIF<input name="rif" value="${esc(s.rif)}" placeholder="J-12345678-9"></label>
          <label class="field">Teléfono<input name="phone" inputmode="tel" value="${esc(s.phone)}" placeholder="0212-1234567"></label>
          <label class="field">Correo<input name="email" type="email" value="${esc(s.email)}"></label>
          <label class="field">Dirección<input name="address" value="${esc(s.address)}"></label>
        </div>
        <div class="card-head bordered"><h3>Horario y moneda</h3></div>
        <div class="card-body form-grid">
          <label class="field">Abre a las<input type="time" name="openTime" value="${esc(s.openTime)}"></label>
          <label class="field">Cierra a las<input type="time" name="closeTime" value="${esc(s.closeTime)}"></label>
          <label class="field">Días de atención<input name="workDays" value="${esc(s.workDays)}"></label>
          <label class="field">Duración de cita por defecto (min)<input type="number" name="slotMinutes" min="5" step="5" value="${esc(s.slotMinutes)}"></label>
          <label class="field">Moneda de tus precios<select name="currency"><option value="USD" ${s.currency === 'USD' ? 'selected' : ''}>Dólares ($)</option><option value="VES" ${s.currency === 'VES' ? 'selected' : ''}>Bolívares (Bs.)</option></select></label>
          <label class="field">Pie de recibos y presupuestos<input name="receiptFooter" value="${esc(s.receiptFooter)}"></label>
          <label class="field">Recordar el control de los pacientes<select name="recallMonths">${RECALL_CHOICES.map(([v, l]) => `<option value="${v}" ${String(clinicRecallMonths()) === v ? 'selected' : ''}>${l}</option>`).join('')}</select><small class="hint">Desde su última visita. Cada paciente puede tener el suyo.</small></label>
        </div>
        <div class="card-head bordered"><h3>Tasa del dólar</h3><span class="muted small">Para cobrar en bolívares y mostrar equivalencias</span></div>
        <div class="card-body stack" data-bcv-box>
          ${Rates.switchHTML(Rates.isAuto())}
          ${Rates.manualHTML(s.bcvManualRate, Rates.isAuto())}
          <p class="hint no-margin">${(() => { const r = Rates.current(); return r ? `En uso: ${esc(Rates.rateLine(r))}.` : 'Todavía no hay tasa cargada.'; })()}</p>
        </div>
        <div class="card-head bordered"><h3>Cashea</h3><span class="muted small">Para calcular la inicial y las cuotas al cobrar</span></div>
        <div class="card-body form-grid">
          <label class="field">Inicial que se propone<select name="casheaInitial">${CASHEA_INITIALS.map((v) => `<option value="${v}" ${v === casheaConf().initialPct ? 'selected' : ''}>${v}%</option>`).join('')}</select><small class="hint">Al cobrar se cambia según el nivel del paciente.</small></label>
          <label class="field">Número de cuotas<select name="casheaCount">${CASHEA_COUNTS.map((v) => `<option value="${v}" ${v === casheaConf().count ? 'selected' : ''}>${v} cuotas</option>`).join('')}</select></label>
          <label class="field">Días entre cuotas<input type="number" name="casheaDays" min="7" max="31" step="1" value="${casheaConf().days}"></label>
          <label class="field">Comisión de Cashea (%)<input type="number" name="casheaCommission" min="0" max="30" step="0.1" inputmode="decimal" value="${casheaConf().commissionPct || ''}" placeholder="La de tu contrato"><small class="hint">Para ver cuánto te queda neto de cada venta.</small></label>
          <label class="field inline full"><input type="checkbox" name="casheaBudget" ${casheaConf().budget ? 'checked' : ''}> Mostrar en los presupuestos cómo quedaría el pago con Cashea</label>
        </div>
        <div class="card-head bordered"><h3>Consentimiento informado</h3><button type="button" class="btn btn-sm" data-consent-default>Usar el texto sugerido</button></div>
        <div class="card-body">
          <label class="field">Texto que firma el paciente o su representante<textarea name="consentText" rows="12" data-consent-text>${esc(s.consentText || DEFAULT_CONSENT)}</textarea>
            <small class="hint">Separa los párrafos con una línea en blanco. Se reemplazan solos: {declarante} (quién firma, o su representante si es menor), {paciente}, {cedula}, {clinica} y {fecha}.</small></label>
        </div>
        <div class="form-actions"><button class="btn btn-primary" type="submit">${icon('check')}Guardar configuración</button></div>
      </form>

      <div class="stack">
        <div class="zone zone-info">${icon('download')}<div class="grow"><h4>Copia de seguridad</h4><p>Descarga un archivo con pacientes, citas, presupuestos, cobros y odontogramas de tu clínica.</p></div><button class="btn" data-backup>${icon('download')}Descargar respaldo</button></div>
        <div class="zone zone-warn">${icon('upload')}<div class="grow"><h4>Restaurar desde un respaldo</h4><p>Reemplaza los datos actuales de la clínica por los del archivo.</p></div><label class="btn">${icon('upload')}Elegir archivo<input type="file" accept="application/json,.json" data-restore hidden></label></div>
      </div>`;

    Rates.bindSwitch(el.querySelector('[data-bcv-box]'));
    const consentDefault = el.querySelector('[data-consent-default]');
    if (consentDefault) consentDefault.addEventListener('click', () => { el.querySelector('[data-consent-text]').value = DEFAULT_CONSENT; });
    el.querySelector('[data-form]').addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target).entries());
      if (!data.clinicName.trim()) { toast('Escribe el nombre de la clínica.', 'err'); return; }
      if (data.openTime >= data.closeTime) { toast('La hora de cierre tiene que ser después de la apertura.', 'err'); return; }
      if (!data.bcvAuto && !(Number(data.bcvManualRate) > 0)) { toast('Escribe la tasa manual o enciende la tasa automática del BCV.', 'err'); return; }
      try {
        await Session.updateClinic({ clinicName: data.clinicName, rif: data.rif, phone: data.phone, address: data.address });
        Rates.saveChoice(data, { silent: true });
        DB.saveConfig({ email: data.email.trim(), openTime: data.openTime, closeTime: data.closeTime, workDays: data.workDays, slotMinutes: Number(data.slotMinutes) || 30, currency: data.currency, receiptFooter: data.receiptFooter, recallMonths: Number(data.recallMonths) || 0, casheaInitial: Number(data.casheaInitial) || 40, casheaCount: Number(data.casheaCount) || 3, casheaDays: Math.min(31, Math.max(7, Math.round(Number(data.casheaDays) || 14))), casheaCommission: Math.min(30, Math.max(0, Number(data.casheaCommission) || 0)), casheaBudget: data.casheaBudget === 'on', consentText: String(data.consentText || '').trim() === DEFAULT_CONSENT ? '' : String(data.consentText || '').trim() });
        toast('Configuración guardada');
        App.render({ keepScroll: true });
      } catch (err) { toast(err.message, 'err'); }
    });
    el.querySelector('[data-backup]').addEventListener('click', () => {
      downloadFile(`respaldo-sonrisas-${isoDate()}.json`, DB.exportBackup(), 'application/json');
      DB.log('exportar', 'Respaldo', 'Copia de seguridad descargada');
    });
    el.querySelector('[data-restore]').addEventListener('change', (e) => {
      const file = e.target.files[0];
      e.target.value = '';
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => confirmDialog(`Se reemplazarán los datos de la clínica por los de “${file.name}”. ¿Continuar?`, () => {
        try { DB.importBackup(String(reader.result)); toast('Datos restaurados desde el respaldo'); App.render(); } catch (err) { toast(err.message || 'No se pudo leer el archivo.', 'err'); return false; }
        return undefined;
      }, 'Restaurar');
      reader.onerror = () => toast('No se pudo leer el archivo.', 'err');
      reader.readAsText(file);
    });
  };

  window.Views = { dashboard, patients, patientDetail, agenda, recalls, treatments, budgets, payments, reports, activity, settings, openPatientModal, ensureCatalog, recordLabel, idLine };
})();
