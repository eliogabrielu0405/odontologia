/* Sonrisas · "Mi página web" (plan Pro).
   La página se hace con la plantilla Consultorio de Tiendo y se edita en el editor de Tiendo. Desde aquí el titular
   elige la dirección, la crea con los datos que ya tiene en Sonrisas y entra al editor sin otra contraseña:
   la función del servidor da un pase de un solo uso (pagina_abrir) que el editor canjea al abrir. */
(function () {
  const { icon, esc, money, toast, copyText, waLink } = U;
  const HOST = 'tiendo.store';
  const EXAMPLE = `https://www.${HOST}/t/consultorio/`;
  const SLUG = /^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/;

  const pageHead = (title, subtitle) => `<div class="page-head"><div><h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div></div>`;
  const slugify = (text) => String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '');
  const pageUrl = (slug) => `https://${slug}.${HOST}/`;

  /** El Pro se ofrece si tiene precio. En la app de Play solo lo ve quien ya lo tiene (allá no se vende). */
  const available = () => {
    const sub = Session.subscription();
    return !!sub && (sub.plan === 'pro' || (sub.pro.price > 0 && !(window.Play && Play.inPlayApp)));
  };

  /**
   * Pide el pase y abre el editor. La pestaña se abre en el mismo toque (si no, el navegador la bloquea)
   * y recibe la dirección cuando el servidor responde; si no se pudo abrir, se usa esta misma ventana.
   */
  const openEditor = async (payload = {}) => {
    const tab = window.open('', '_blank');
    if (tab) { try { tab.document.title = 'Abriendo tu página…'; tab.document.body.textContent = 'Abriendo tu página…'; } catch { /* da igual */ } }
    try {
      const { url } = await Session.api('pagina_abrir', payload);
      if (tab && !tab.closed) { try { tab.opener = null; } catch { /* da igual */ } tab.location.replace(url); } else location.href = url;
      return true;
    } catch (err) {
      if (tab) tab.close();
      throw err;
    }
  };

  const FEATURES = [
    ['calendar', 'Citas en línea', 'Tus pacientes eligen el tratamiento, el día y la hora, y te llega la solicitud por WhatsApp.'],
    ['tooth', 'Tus tratamientos y precios', 'Salen los que ya cargaste en Sonrisas. Cada paciente puede armar su presupuesto.'],
    ['edit', 'Editas todo', 'Textos, fotos, colores, precios, equipo y horario, desde el teléfono o la computadora.'],
    ['globe', 'Tu propia dirección', `Un enlace con el nombre de tu consultorio (nombre.${HOST}) y un código QR para imprimir.`],
  ];
  const featureList = () => `<ul class="web-features">${FEATURES.map(([ic, title, text]) => `<li><span class="pm-logo">${icon(ic)}</span><div><strong>${esc(title)}</strong><p>${esc(text)}</p></div></li>`).join('')}</ul>`;

  /* ---------- Sin plan Pro: qué incluye y cuánto cuesta ---------- */
  const offer = (el, sub, slug) => {
    const { price, annualPrice } = sub.pro;
    el.innerHTML = `
      ${pageHead('Mi página web', 'Que te encuentren y agenden en línea')}
      <div class="card card-pad web-hero">
        <div>
          <span class="badge b-violet">Plan Pro</span>
          <h2>La página web de tu consultorio, lista en un minuto</h2>
          <p class="muted">Se crea con los datos que ya tienes en Sonrisas y la editas cuando quieras.</p>
          ${slug ? `<p class="web-paused">${icon('pause')}<span>Tu página <strong>${esc(slug)}.${HOST}</strong> está en pausa. Con el plan Pro vuelve con todo lo que cargaste.</span></p>` : ''}
          ${price ? `<p class="web-price"><strong>${money(price, sub.currency)}</strong> al mes${annualPrice ? ` o ${money(annualPrice, sub.currency)} por 12 meses` : ''}. <span class="muted">Incluye todo Sonrisas.</span></p>` : ''}
          <div class="doc-actions left"><a class="btn btn-primary btn-lg" href="#suscripcion-pro">Quiero el plan Pro</a><a class="btn btn-lg" href="${EXAMPLE}" target="_blank" rel="noopener">${icon('eye')}Ver un ejemplo</a></div>
        </div>
      </div>
      <div class="card card-pad mt">${featureList()}</div>`;
  };

  /** Celular de Venezuela o número de otro país (un fijo como 0212 no recibe WhatsApp). Igual que en eu-sonrisas. */
  const isMobile = (phone) => { const d = String(phone || '').replace(/\D/g, '').replace(/^00/, ''); return /^0?4\d{9}$/.test(d) || (/^[1-9]\d{9,14}$/.test(d) && !/^582/.test(d)); };

  /* ---------- Con Pro y sin página: elegir la dirección y crearla ---------- */
  const create = (el, previous) => {
    const clinic = Session.context().clinic;
    const treatments = DB.all('treatments');
    const priced = treatments.filter((t) => Number(t.price) > 0).length;
    const settings = DB.settings();
    const team = DB.all('users').filter((u) => u.active && ['titular', 'odontologo'].includes(u.role)).length;
    const row = (ok, title, text, href, label) => `<li class="${ok ? 'ok' : ''}">${icon(ok ? 'check' : 'info')}<div><strong>${esc(title)}</strong><small>${esc(text)}</small></div>${ok ? '' : `<a class="btn btn-sm" href="${href}">${label}</a>`}</li>`;
    el.innerHTML = `
      ${pageHead('Mi página web', 'Elige la dirección y créala. Después la editas como quieras')}
      <div class="grid grid-2">
        <form class="card" data-create novalidate>
          <div class="card-head"><h3>Dirección de tu página</h3></div>
          <div class="card-body stack">
            <label class="field">Nombre en el enlace
              <span class="web-slug"><input name="slug" maxlength="40" autocapitalize="none" autocomplete="off" spellcheck="false" value="${esc(previous || slugify(clinic.name))}" aria-describedby="web-slug-hint"><b>.${HOST}</b></span>
              <small class="hint" id="web-slug-hint">Letras minúsculas, números y guiones. Elígela bien: después no se puede cambiar.</small></label>
            <p class="danger-text no-margin" data-error role="alert" hidden></p>
            <p class="muted small no-margin">Al crearla queda en línea con tus tratamientos y precios. Solo la encuentra quien tenga el enlace o la busque; tú decides cuándo compartirla.</p>
          </div>
          <div class="form-actions"><button class="btn btn-primary btn-lg" type="submit">${icon('globe')}Crear mi página</button></div>
        </form>
        <div class="card"><div class="card-head"><h3>Con esto empieza</h3></div>
          <div class="card-body"><ul class="web-check">
            ${row(isMobile(clinic.phone), 'WhatsApp', isMobile(clinic.phone) ? clinic.phone : clinic.phone ? `${clinic.phone} es un teléfono fijo. Pon un celular para que te lleguen las citas` : 'Sin un celular no te llegan las citas', '#configuracion', clinic.phone ? 'Cambiarlo' : 'Ponerlo')}
            ${row(!!clinic.address, 'Dirección del consultorio', clinic.address || 'Todavía no la has puesto', '#configuracion', 'Ponerla')}
            ${row(priced > 0, 'Tratamientos', priced ? `${U.plural(priced, 'tratamiento', 'tratamientos')} con precio${treatments.length > priced ? ` (${treatments.length - priced} sin precio no ${treatments.length - priced === 1 ? 'sale' : 'salen'})` : ''}` : 'Ponles precio para que salgan en tu página', '#tratamientos', 'Poner precios')}
            ${row(true, 'Horario', `${settings.workDays || 'Lunes a viernes'}, de ${settings.openTime || '08:00'} a ${settings.closeTime || '17:00'}`)}
            ${row(true, 'Equipo', U.plural(team, 'odontólogo/a', 'odontólogos/as'))}
          </ul><p class="muted small no-margin">Se copian una sola vez. Lo que cambies después en Sonrisas no cambia tu página: ahí lo editas tú. Nunca salen datos de tus pacientes.</p></div></div>
      </div>`;
    const form = el.querySelector('[data-create]');
    const error = form.querySelector('[data-error]');
    const fail = (text) => { error.textContent = text; error.hidden = !text; };
    form.slug.addEventListener('input', () => { const clean = form.slug.value.toLowerCase().replace(/\s+/g, '-'); if (clean !== form.slug.value) form.slug.value = clean; fail(''); });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const slug = slugify(form.slug.value);
      form.slug.value = slug;
      if (!SLUG.test(slug)) { fail('Escribe de 3 a 40 letras, números o guiones.'); form.slug.focus(); return; }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      try {
        await openEditor({ slug });
        waiting(el);
      } catch (err) { fail(err.message); button.disabled = false; }
    });
  };

  /** Mientras el editor crea la página en la otra pestaña: al volver aquí se actualiza sola. */
  const waiting = (el) => {
    el.innerHTML = `${pageHead('Mi página web')}<div class="card empty stack" data-web-waiting><p class="no-margin">Tu página se está creando en la otra pestaña.</p><div><button type="button" class="btn" data-reload>${icon('refresh')}Ya la vi</button></div></div>`;
    const box = el.querySelector('[data-web-waiting]');
    const again = () => { if (!box.isConnected) { stop(); return; } if (document.visibilityState === 'visible') { stop(); view(el); } };
    const stop = () => document.removeEventListener('visibilitychange', again);
    document.addEventListener('visibilitychange', again);
    el.querySelector('[data-reload]').addEventListener('click', () => { stop(); view(el); });
  };

  /* ---------- Con Pro y con página ---------- */
  const manage = (el, slug) => {
    const url = pageUrl(slug);
    const share = `Agenda tu cita en ${Session.context().clinic.name}: ${url}`;
    el.innerHTML = `
      ${pageHead('Mi página web', 'Está en línea y es parte de tu plan Pro')}
      <div class="card card-pad web-hero">
        <div>
          <span class="badge b-ok">En línea</span>
          <h2 class="web-address"><a href="${esc(url)}" target="_blank" rel="noopener">${esc(slug)}.${HOST}</a></h2>
          <p class="muted">Cambia textos, fotos, colores, tratamientos y precios en el editor. No necesitas otra contraseña.</p>
          <div class="doc-actions left">
            <button type="button" class="btn btn-primary btn-lg" data-edit>${icon('edit')}Editar mi página</button>
            <a class="btn btn-lg" href="${esc(url)}" target="_blank" rel="noopener">${icon('eye')}Ver mi página</a>
          </div>
        </div>
      </div>
      <div class="card card-pad mt">
        <h3 class="section-title">Compártela</h3>
        <p class="muted">Ponla en la biografía de tu Instagram y mándasela a tus pacientes por WhatsApp. En el editor, en Compartir, está tu código QR para imprimir.</p>
        <div class="doc-actions left">
          <a class="btn" href="${esc(waLink('', share))}" target="_blank" rel="noopener">${icon('whatsapp')}Enviar por WhatsApp</a>
          <button type="button" class="btn" data-copy>${icon('copy')}Copiar enlace</button>
        </div>
      </div>
      <p class="muted small mt">Las citas que pidan en tu página te llegan por WhatsApp y a la agenda del editor. Cuando las confirmes, anótalas en tu Agenda de Sonrisas.</p>`;
    el.querySelector('[data-copy]').addEventListener('click', () => copyText(url));
    const edit = el.querySelector('[data-edit]');
    edit.addEventListener('click', async () => {
      edit.disabled = true;
      try { await openEditor(); } catch (err) { toast(err.message, 'err'); }
      edit.disabled = false;
    });
  };

  const view = async (el) => {
    el.innerHTML = `${pageHead('Mi página web')}<div class="card empty">Cargando…</div>`;
    const sub = Session.subscription();
    const { data, error } = await Session.client.from('web_pages').select('slug, ready').eq('clinic_id', Session.context().clinic.id).maybeSingle();
    if (error) throw new Error(Session.friendly(error));
    const ready = !!(data && data.ready);
    if (sub.plan !== 'pro') {
      if (available()) offer(el, sub, ready ? data.slug : '');
      else el.innerHTML = `${pageHead('Mi página web')}<div class="card empty">Tu plan no incluye la página web.</div>`;
    } else if (ready) manage(el, data.slug);
    else create(el, data ? data.slug : '');
  };

  window.Website = { view, available };
})();
