/* Recordatorios en el panel del dueño (Repuestos y Motos: P.recordatorios en su datos.js). El dueño anota el cambio de aceite
   o servicio que le hizo a un carro y cuándo le toca el próximo; el panel le dice a quién avisarle y le abre el
   WhatsApp con el mensaje escrito. Tiendo no envía nada solo: lo manda él.
   - Por avisar: a quién le toca de aquí a 7 días, o ya le tocaba. Al tocar «Avisarle» queda como avisado.
   - «Ya vino»: anota el servicio de hoy con lo mismo de la vez pasada y cierra el anterior, que queda en su historial.
   Datos: eu_recordatorios_panel y las demás funciones de sql/2026-12-24_recordatorios.sql.
   El panel la usa con EU.panelRecordatorios.pintar(ctx) y .tarjetaHoy(ctx), con ctx = { S, api, irA }. */
(function () {
  "use strict";
  const EU = window.EU, h = EU.h, K = window.EU_CATALOGOS;
  const tr = (x) => (EU.t ? EU.t(x) : x);
  const f = (x, v) => tr(x).replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? "" : String(v[k])));
  const suyo = (tag, clase, texto) => h(tag, { class: clase || null, "data-no-traducir": "" }, texto); // lo que escribió el dueño no se traduce
  const locale = () => (EU.idioma && EU.idioma !== "es" && EU.idiomaInfo ? EU.idiomaInfo.locale : "es-VE");
  const tel = (t) => K.telefonoVisible(t);
  const quien = (x) => x.nombre || tel(x.telefono);
  const VENTANA = 7; // días antes, igual que en eu_recordatorios_panel

  /* Las fechas van como «2026-12-24», sin hora: son días del negocio */
  const aMs = (iso) => Date.parse(iso + "T00:00:00Z"), aISO = (ms) => new Date(ms).toISOString().slice(0, 10);
  const esFecha = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x || "") && !isNaN(aMs(x));
  const diasEntre = (a, b) => Math.round((aMs(b) - aMs(a)) / 86400000);
  const sumarDias = (iso, n) => aISO(aMs(iso) + n * 86400000);
  // 31 de enero más un mes es el último de febrero
  function sumarMeses(iso, n) {
    const [a, m, d] = iso.split("-").map(Number);
    return aISO(Date.UTC(a, m - 1 + n, Math.min(d, new Date(Date.UTC(a, m + n, 0)).getUTCDate())));
  }
  const fecha = (iso, largo, loc) => new Date(aMs(iso)).toLocaleDateString(loc || locale(), { day: "numeric", month: largo ? "long" : "short", year: iso.slice(0, 4) === EU.hoyISO().slice(0, 4) ? undefined : "numeric", timeZone: "UTC" });
  const unidad = () => (EU.pais && EU.pais.id === "US" ? "mi" : "km");
  const marca = (n, loc) => Number(n).toLocaleString(loc || locale()) + " " + unidad();
  const leerMarca = (t) => { const d = String(t || "").replace(/\D+/g, ""); return d ? Number(d) : null; };

  /* Lo que se le escribe al cliente va en español, como el resto de los mensajes del negocio */
  const wa = (numero, texto) => "https://wa.me/" + numero + "?text=" + encodeURIComponent(texto);
  const hola = (x) => (x.nombre ? " " + x.nombre.split(" ")[0] : "");
  const suCarro = (x) => (x.vehiculo ? "tu *" + x.vehiculo + "*" : "tu vehículo");
  const oMarca = (x) => (x.proxima_marca ? " o a los *" + marca(x.proxima_marca, "es-VE") + "*, lo que llegue primero" : "");
  const mensajeAviso = (S, x, hoy) => "¡Hola" + hola(x) + "! Te escribimos de *" + S.nombre + "*.\n\n" +
    (diasEntre(hoy, x.proximo) > 0 ? "El *" + fecha(x.proximo, true, "es-VE") + "*" + (x.proxima_marca ? ", o a los *" + marca(x.proxima_marca, "es-VE") + "*," : "") + " le toca servicio a " + suCarro(x)
      : "Ya le toca servicio a " + suCarro(x)) + ": *" + x.servicio + "*.\n" +
    "El último fue el " + fecha(x.fecha, true, "es-VE") + (x.marca != null ? ", con " + marca(x.marca, "es-VE") : "") + ".\n\n" +
    "¿Cuándo te esperamos? Respóndenos por aquí.\n" + EU.enlaceNegocio(S.sitio.slug);
  const mensajeFecha = (S, x) => "¡Gracias por venir" + (x.nombre ? "," + hola(x) : "") + "!\n\nAnotamos el servicio de " + suCarro(x) + ": *" + x.servicio + "*.\n" +
    "El próximo te toca el *" + fecha(x.proximo, true, "es-VE") + "*" + oMarca(x) + ". Te avisamos por aquí.\n\n*" + S.nombre + "*\n" + EU.enlaceNegocio(S.sitio.slug);

  async function traer(ctx, buscar, avisados) {
    const d = await ctx.api.rpc("eu_recordatorios_panel", { p_sitio: ctx.S.sitio.id, p_buscar: buscar || null, p_avisados: !!avisados });
    if (!d || typeof d !== "object" || !Array.isArray(d.avisar)) throw new Error(tr("Intenta de nuevo en un momento."));
    d.lista = d.lista || []; d.cifras = d.cifras || {}; d.hoy = d.hoy || EU.hoyISO();
    return d;
  }

  // Al volver al panel un rato después (de WhatsApp, o al día siguiente) se mira otra vez a quién le toca
  let alVolver = null;
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && alVolver) alVolver(); });

  function pintar(ctx) {
    const S = ctx.S, R = S.P.recordatorios;
    if (!S.rec || S.rec.sitio !== S.sitio.id) S.rec = { sitio: S.sitio.id, buscar: "", avisados: false, hecho: null, meses: S.P.recordatorios.meses || 3 };
    const moto = R.vehiculo === "Moto";
    const V = S.rec, cont = h("div", { class: "ven sel rec" });
    const vigente = () => S.seccion === "recordatorios" && S.rec === V && document.body.contains(cont);
    let vuelta = 0;
    alVolver = () => { if (vigente() && V.t && Date.now() - V.t > 600000 && !document.querySelector("dialog[open]")) cargar(true); };

    async function cargar(quieto) {
      const esta = ++vuelta;
      if (!quieto) cont.replaceChildren(h("section", { class: "hoja" }, h("p", { class: "suave" }, h("span", { class: "punto-carga" }), "Cargando tus recordatorios")));
      try {
        const d = await traer(ctx, V.buscar, V.avisados);
        if (esta !== vuelta) return; // mientras tanto se buscó otra cosa
        V.datos = d; V.t = Date.now(); S.recHoy = null;
      } catch (err) {
        if (!vigente() || esta !== vuelta) return;
        if (quieto && V.datos) { EU.aviso(err.message, true); return; }
        cont.replaceChildren(h("section", { class: "hoja" }, h("p", { class: "banda rojo" }, tr("No pudimos cargar tus recordatorios.") + " " + (err.message || "")),
          h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => cargar(false) }, "Intentar de nuevo"))));
        return;
      }
      if (vigente()) armar();
    }
    // decir: a quién se le muestra la falla (el formulario la enseña adentro; lo demás, en el aviso de abajo)
    async function hacer(control, funcion, datos, decir) {
      if (control) control.disabled = true;
      try {
        const r = await ctx.api.rpc(funcion, datos);
        await cargar(true);
        return { ok: true, r };
      } catch (err) {
        (decir || ((t) => EU.aviso(t, true)))(tr(err.message || "No se pudo guardar."));
        return { ok: false };
      } finally { if (control) control.disabled = false; }
    }

    function armar() {
      const d = V.datos, foco = document.activeElement && cont.contains(document.activeElement) && document.activeElement.id === "rec-buscar" ? document.activeElement.selectionStart : null;
      if (!d.permitido) cont.replaceChildren(sinPlan(d));
      else if (!Number(d.cifras.total)) cont.replaceChildren(...[V.hecho ? hojaHecho(d) : null, hojaEmpezar()].filter(Boolean));
      else cont.replaceChildren(...[V.hecho ? hojaHecho(d) : null, hojaAvisar(d), hojaClientes(d), hojaAyuda()].filter(Boolean));
      if (foco != null) { const el = document.getElementById("rec-buscar"); if (el) { el.focus({ preventScroll: true }); el.setSelectionRange(foco, foco); } }
    }
    const irArriba = () => { const el = cont.querySelector(".sel-hecho"); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); };

    /* Plan Básico: qué es y cómo tenerlo */
    function sinPlan(d) {
      return h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Los recordatorios vienen con el plan Pro"),
          h("p", {}, "Anota cada cambio de aceite o servicio y tu panel te dice a quién le toca el próximo, con el mensaje de WhatsApp listo.")),
        Number(d.cifras.total) ? h("p", { class: "suave" }, "Lo que anotaste queda guardado: vuelve al pasar a Pro.") : null,
        h("div", { class: "acciones" }, h("button", { class: "btn", type: "button", onclick: () => { S.pago = { plan: "premium", ciclo: "mensual" }; ctx.irA("suscripcion"); } }, "Ver el plan Pro")));
    }

    const pasos = () => h("ol", { class: "ven-pasos" },
      h("li", {}, moto ? "Anotas el servicio que hiciste: el WhatsApp del cliente, su moto y cuándo le toca el próximo." : "Anotas el servicio que hiciste: el WhatsApp del cliente, su carro y cuándo le toca el próximo."),
      h("li", {}, "Una semana antes, tu panel te dice a quién avisarle. Te lo recuerda también en «Hoy»."),
      h("li", {}, "Tocas «Avisarle por WhatsApp» y se abre su chat con el mensaje escrito. Lo revisas y lo envías."),
      h("li", {}, "Cuando vuelva, tocas «Ya vino»: se anota el servicio nuevo y queda su historial."));
    const botonAnotar = (texto, clase) => h("button", { class: clase || "btn", type: "button", onclick: () => formulario("nuevo") }, texto);
    function hojaEmpezar() {
      return h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Que tus clientes vuelvan a tiempo"), h("p", {}, "Anota cada cambio de aceite o servicio y avísale a tu cliente cuando le toque el próximo.")),
        pasos(), h("div", { class: "acciones" }, botonAnotar("Anotar el primero")));
    }
    function hojaAyuda() {
      return h("section", { class: "hoja" }, h("details", { class: "plegable", open: !!V.ayuda, ontoggle: (e) => { V.ayuda = e.currentTarget.open; } }, h("summary", {}, "Cómo se usa"), h("div", { class: "campos" }, pasos(),
        h("p", { class: "ayuda" }, "Pídele permiso a tu cliente para guardar su número y avisarle. Si te pide que lo borres, toca «Más» y «Borrar»."))));
    }

    /* Lo último que hizo, con su vuelta atrás */
    function hojaHecho() {
      const { que, x } = V.hecho;
      const boton = (t, fn) => h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: fn }, t);
      const texto = { avisado: "✓ {c} quedó como avisado", borrado: "✓ Borraste a {c}", deshecho: "✓ Listo, quedó como estaba" }[que] || (que === "vino" || que === "nuevo" ? "✓ Anotado. A {c} le toca el {d}" : "✓ Corregido. A {c} le toca el {d}");
      const deshacer = async (e, funcion, datos, luego) => { const r = await hacer(e.currentTarget, funcion, datos); if (r.ok) { V.hecho = luego; armar(); } };
      return h("section", { class: "hoja" }, h("div", { class: "rep-pedido sel-hecho", role: "status" },
        h("p", {}, h("b", { "data-no-traducir": "" }, f(texto, { c: quien(x), d: x.proximo ? fecha(x.proximo, true) : "" }))),
        que === "avisado" ? h("div", { class: "acciones" }, boton("No lo envié", (e) => deshacer(e, "eu_recordatorio_avisado", { p_id: x.id, p_si: false }, null)))
          : que === "nuevo" || que === "vino" ? h("div", { class: "acciones" },
            h("a", { class: "btn btn-verde btn-chico", href: wa(x.telefono, mensajeFecha(S, x)), target: "_blank", rel: "noopener" }, "Mandarle la fecha"),
            boton("Corregir", () => formulario("corregir", x)),
            boton("Deshacer", (e) => deshacer(e, "eu_recordatorio_borrar", { p_id: x.id, p_todo: false }, { que: "deshecho", x }))) : null));
    }

    /* La tarea de todos los días */
    const cuando = (x, hoy) => {
      const n = diasEntre(hoy, x.proximo);
      return n < 0 ? ["rojo", n === -1 ? tr("Le tocaba ayer") : f("Le tocaba hace {n} días", { n: -n })] : n === 0 ? ["ambar", tr("Le toca hoy")]
        : n === 1 ? ["ambar", tr("Le toca mañana")] : n <= VENTANA ? ["ambar", f("Le toca en {n} días", { n })] : ["", f("Le toca el {d}", { d: fecha(x.proximo) })];
    };
    function ficha(d, x) {
      const [tono, txt] = cuando(x, d.hoy), tarea = !x.avisado && diasEntre(d.hoy, x.proximo) <= VENTANA;
      const avisar = h("a", { class: "btn btn-chico " + (tarea ? "btn-verde" : "btn-sec"), href: wa(x.telefono, mensajeAviso(S, x, d.hoy)), target: "_blank", rel: "noopener" }, tarea ? "Avisarle por WhatsApp" : x.avisado ? "Avisarle otra vez" : "Escribirle");
      // Solo cuenta como avisado si ya le toca o le toca pronto; escribirle antes es otra cosa
      avisar.addEventListener("click", async () => {
        if (!tarea && !x.avisado) return;
        const r = await hacer(null, "eu_recordatorio_avisado", { p_id: x.id, p_si: true });
        if (r.ok) { V.hecho = { que: "avisado", x }; armar(); irArriba(); }
      });
      const antes = Array.isArray(x.antes) ? x.antes : [];
      return h("article", { class: "rep-pedido rec-ficha", "data-id": x.id },
        h("div", { class: "rep-pedido-cab" }, suyo("b", "sel-quien", quien(x)), h("span", { class: "chip-estado " + tono, "data-no-traducir": "" }, txt),
          x.avisado ? h("span", { class: "chip-estado verde", "data-no-traducir": "" }, f("Avisado el {d}", { d: new Date(x.avisado).toLocaleDateString(locale(), { day: "numeric", month: "short", timeZone: EU.zona }) })) : null),
        suyo("p", "rep-pedido-items", [x.servicio, x.vehiculo].filter(Boolean).join(" · ")),
        h("p", { class: "suave chico", "data-no-traducir": "" }, [f("Último: {d}", { d: fecha(x.fecha) }) + (x.marca != null ? ", " + marca(x.marca) : ""),
          f("Próximo: {d}", { d: fecha(x.proximo) }) + (x.proxima_marca != null ? " " + f("o a los {k}", { k: marca(x.proxima_marca) }) : "")].join(" · ")),
        h("div", { class: "ven-hacer" }, avisar, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => formulario("vino", x) }, "Ya vino"),
          h("details", { class: "ven-corregir" }, h("summary", {}, "Más"),
            x.nombre ? suyo("p", "chico", tel(x.telefono)) : null,
            antes.length ? h("p", { class: "chico" }, h("b", {}, "Antes vino:"), " ", h("span", { "data-no-traducir": "" }, antes.map((a) => fecha(a.fecha) + (a.marca != null ? " (" + marca(a.marca) + ")" : "")).join(" · "))) : null,
            h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => formulario("corregir", x) }, "Corregir"),
              h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => borrar(x) }, "Borrar")))));
    }
    function hojaAvisar(d) {
      const l = d.avisar, ver = V.todos ? l : l.slice(0, 10);
      return h("section", { class: "hoja", id: "rec-avisar" },
        h("div", { class: "hoja-fila" }, h("h2", {}, l.length ? f(l.length === 1 ? "1 cliente por avisar" : "{n} clientes por avisar", { n: l.length }) : tr("Todo al día")), botonAnotar("Anotar un servicio", "btn btn-chico")),
        h("p", { class: "suave" }, l.length ? "Ya les toca o les toca en los próximos 7 días." : "A nadie le toca en los próximos 7 días."),
        l.length ? h("div", { class: "rep-pedidos" }, ver.map((x) => ficha(d, x))) : null,
        ver.length < l.length ? h("button", { class: "btn btn-plano", type: "button", onclick: () => { V.todos = true; armar(); } }, f("Ver los {n}", { n: l.length })) : null);
    }

    /* Todos: los que esperan su fecha y los ya avisados */
    let reloj = 0;
    function hojaClientes(d) {
      const c = d.cifras, total = Number(c.total) || 0, avisados = Number(c.avisados) || 0;
      // Los que ya salen arriba no se repiten, salvo que se estén buscando
      const arriba = new Set(V.buscar ? [] : d.avisar.map((x) => x.id)), lista = d.lista.filter((x) => !arriba.has(x.id)), ver = V.verMas ? lista : lista.slice(0, 20);
      const pista = tr(moto ? "Busca por nombre, moto o teléfono" : "Busca por nombre, carro o teléfono");
      const buscar = h("input", { class: "entrada", type: "search", id: "rec-buscar", maxlength: 60, autocomplete: "off", value: V.buscar, placeholder: pista, "aria-label": pista });
      buscar.addEventListener("input", () => { clearTimeout(reloj); reloj = setTimeout(() => { V.buscar = buscar.value.trim(); V.verMas = false; cargar(true); }, 350); });
      const filtro = (id, t) => h("button", { class: "chip-filtro", type: "button", "aria-pressed": String(V.avisados === id), onclick: () => { if (V.avisados === id) return; V.avisados = id; V.verMas = false; cargar(true); } }, t);
      const cifra = (t, n) => h("div", { class: "cifra" }, h("span", {}, t), h("b", { "data-no-traducir": "" }, String(Number(n) || 0)));
      return h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Tus clientes")),
        h("div", { class: "cifras tres" }, cifra("Anotados", total), cifra("Avisados, sin volver", avisados), cifra("Volvieron este mes", c.volvieron)),
        total > 5 || V.buscar ? buscar : null,
        avisados || V.avisados ? h("div", { class: "rep-filtros", role: "group", "aria-label": tr("Qué clientes ver") }, filtro(false, tr("Todos")), filtro(true, f("Ya avisados ({n})", { n: avisados }))) : null,
        lista.length ? h("div", { class: "rep-pedidos" }, ver.map((x) => ficha(d, x)))
          : h("p", { class: "suave" }, V.buscar ? "No encontramos a nadie con ese dato." : V.avisados ? "No hay clientes avisados sin volver." : "Todos los que anotaste están arriba, por avisar."),
        ver.length < lista.length ? h("button", { class: "btn btn-plano", type: "button", onclick: () => { V.verMas = true; armar(); } }, f("Ver los {n}", { n: lista.length })) : null,
        Number(d.encontrados) > d.lista.length && V.verMas ? h("p", { class: "ayuda" }, f("Se ven los primeros {n}. Usa el buscador para encontrar a los demás.", { n: d.lista.length })) : null);
    }

    function borrar(x) {
      EU.modal({ titulo: f("Borrar a {c}", { c: quien(x) }), construir: (m) => {
        m.cuerpo.append(h("p", {}, "Se borra este recordatorio con su historial. No se puede deshacer."));
        const si = h("button", { class: "btn btn-peligro lleno", type: "button", onclick: async () => {
          const r = await hacer(si, "eu_recordatorio_borrar", { p_id: x.id, p_todo: true });
          if (r.ok) { V.hecho = { que: "borrado", x }; m.cerrar(); armar(); irArriba(); }
        } }, "Sí, borrar");
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), si);
      } });
    }

    /* Anotar uno nuevo, el de hoy de quien volvió («vino») o corregir. Lo escrito en uno nuevo queda si se cierra sin guardar. */
    function borrador(modo, x) {
      const hoy = V.datos.hoy;
      if (modo === "nuevo") return (V.borrador = V.borrador && (V.borrador.telefono || V.borrador.nombre || V.borrador.vehiculo) ? V.borrador : { id: EU.idNuevo(), telefono: "", nombre: "", vehiculo: "", servicio: R.servicios[0], fecha: hoy, meses: V.meses, proximo: sumarMeses(hoy, V.meses), marca: "", proxima: "", salto: 0 });
      const meses = Array.from({ length: 24 }, (_, i) => i + 1).find((n) => sumarMeses(x.fecha, n) === x.proximo) || 0;
      const b = { id: x.id, telefono: tel(x.telefono), nombre: x.nombre || "", vehiculo: x.vehiculo || "", servicio: x.servicio, fecha: x.fecha, meses, proximo: x.proximo,
        marca: x.marca != null ? Number(x.marca).toLocaleString(locale()) : "", proxima: x.proxima_marca != null ? Number(x.proxima_marca).toLocaleString(locale()) : "", salto: 0 };
      // El de hoy: el mismo plazo de la vez pasada, contado desde hoy
      return modo === "corregir" ? b : Object.assign(b, { id: EU.idNuevo(), anterior: x.id, fecha: hoy, proximo: meses ? sumarMeses(hoy, meses) : sumarDias(hoy, diasEntre(x.fecha, x.proximo)), marca: "", proxima: "",
        salto: x.marca != null && x.proxima_marca != null ? x.proxima_marca - x.marca : 0 });
    }
    function formulario(modo, x) {
      const hoy = V.datos.hoy, b = borrador(modo, x), mi = unidad() === "mi";
      EU.modal({ titulo: modo === "nuevo" ? "Anotar un servicio" : modo === "vino" ? f("{c} volvió", { c: quien(x) }) : "Corregir recordatorio", construir: (m) => {
        const entrada = (id, clave, mas) => { const i = h("input", Object.assign({ class: "entrada", type: "text", id: "rec-" + id, autocomplete: "off", value: b[clave] }, mas)); i.addEventListener("input", () => { b[clave] = i.value; error.hidden = true; i.removeAttribute("aria-invalid"); }); return i; };
        const campo = (i, et, mas, ayuda) => h("div", { class: "campo" }, h("label", { for: i.id }, et), i, mas || null, ayuda ? h("p", { class: "ayuda" }, ayuda) : null);
        const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
        const falla = (t, i) => { error.textContent = tr(t); error.hidden = false; if (i) { i.setAttribute("aria-invalid", "true"); i.focus(); } error.scrollIntoView({ block: "nearest" }); };

        const t = entrada("tel", "telefono", { type: "tel", inputmode: "tel", maxlength: 20, placeholder: "Ej: " + EU.pais.ejemploTel });
        const nombre = entrada("nombre", "nombre", { maxlength: 60, placeholder: "Ej: Carla Pérez" });
        const conocidos = [...new Set(((R.conocidos && R.conocidos(S.borrador || {})) || []).filter(Boolean))].slice(0, 80);
        const carro = entrada("carro", "vehiculo", { maxlength: 60, placeholder: R.ejemplo, list: conocidos.length ? "rec-carros" : null });
        // Si ya es cliente, se llena lo que falte
        t.addEventListener("change", () => {
          const w = K.telefono(t.value, EU.pais), suyos = V.datos.lista.concat(V.datos.avisar).filter((y) => y.telefono === w);
          if (!suyos.length || modo !== "nuevo") return;
          const n = suyos.find((y) => y.nombre), carros = [...new Set(suyos.map((y) => y.vehiculo).filter(Boolean))];
          if (n && !b.nombre) nombre.value = b.nombre = n.nombre;
          if (carros.length === 1 && !b.vehiculo) carro.value = b.vehiculo = carros[0];
        });
        const servicio = entrada("servicio", "servicio", { maxlength: 60 });
        const chips = (nombreGrupo, lista) => h("div", { class: "sel-ideas", role: "group", "aria-label": tr(nombreGrupo) }, lista);
        const servicios = chips("Servicios", R.servicios.map((s) => h("button", { class: "chip-filtro", type: "button", onclick: () => { servicio.value = b.servicio = s; error.hidden = true; } }, s)));

        const cuandoFue = entrada("fecha", "fecha", { type: "date", max: hoy }), proximo = entrada("proximo", "proximo", { type: "date", min: sumarDias(hoy, -1825) });
        const plazos = [1, 3, 6, 12].concat([0, 1, 3, 6, 12].includes(b.meses) ? [] : [b.meses]).sort((p, q) => p - q);
        const pintarPlazo = () => grupoPlazo.querySelectorAll("button").forEach((y) => y.setAttribute("aria-pressed", String(Number(y.dataset.meses) === b.meses)));
        const poner = () => { if (b.meses && esFecha(b.fecha)) proximo.value = b.proximo = sumarMeses(b.fecha, b.meses); };
        const grupoPlazo = chips("¿Cuándo le toca el próximo?", plazos.map((n) => h("button", { class: "chip-filtro", type: "button", "data-meses": n, onclick: () => { b.meses = n; error.hidden = true; poner(); pintarPlazo(); } },
          n === 12 ? tr("1 año") : n === 1 ? tr("1 mes") : f("{n} meses", { n }))));
        cuandoFue.addEventListener("input", poner);
        proximo.addEventListener("input", () => { b.meses = 0; pintarPlazo(); });
        pintarPlazo();

        const deHoy = entrada("marca", "marca", { class: "", inputmode: "numeric", maxlength: 9 }), laProxima = entrada("proxima", "proxima", { class: "", inputmode: "numeric", maxlength: 9 });
        const deSiempre = R.saltos || (mi ? [3000, 5000] : [5000, 10000]), saltos = deSiempre.concat(b.salto && !deSiempre.includes(b.salto) ? [b.salto] : []);
        const sumar = () => { const n = leerMarca(b.marca); if (b.salto && n != null) laProxima.value = b.proxima = (n + b.salto).toLocaleString(locale()); };
        const pintarSalto = () => grupoSalto.querySelectorAll("button").forEach((y) => y.setAttribute("aria-pressed", String(Number(y.dataset.salto) === b.salto)));
        const grupoSalto = chips("Próximo kilometraje", saltos.map((n) => h("button", { class: "chip-filtro", type: "button", "data-salto": n, "data-no-traducir": "", onclick: () => {
          b.salto = n; pintarSalto(); if (leerMarca(b.marca) == null) deHoy.focus(); else sumar(); } }, "+" + marca(n))));
        deHoy.addEventListener("input", sumar);
        laProxima.addEventListener("input", () => { b.salto = 0; pintarSalto(); });
        pintarSalto();
        const conUnidad = (i) => h("div", { class: "con-prefijo" }, i, h("span", { class: "der", "data-no-traducir": "" }, unidad()));
        const campoMarca = (i, et) => h("div", { class: "campo" }, h("label", { for: i.id }, et), conUnidad(i));

        const guardar = h("button", { class: "btn", type: "button" }, "Guardar");
        guardar.addEventListener("click", async () => {
          const w = K.telefono(t.value, EU.pais), m1 = leerMarca(b.marca), m2 = leerMarca(b.proxima);
          if (!w || !K.telefonoCompleto(w, EU.pais)) return falla("Escribe el WhatsApp completo del cliente.", t);
          if (!b.servicio.trim()) return falla("Escribe qué se le hizo.", servicio);
          if (!esFecha(b.fecha) || b.fecha > hoy) return falla("Revisa la fecha en que se hizo.", cuandoFue);
          if (!esFecha(b.proximo) || b.proximo <= b.fecha) return falla("El próximo tiene que ser después del servicio.", proximo);
          if (m1 > 9999999 || m2 > 9999999) return falla("Revisa el kilometraje.", m1 > 9999999 ? deHoy : laProxima);
          if (m1 != null && m2 != null && m2 <= m1) return falla("El próximo kilometraje tiene que ser mayor que el de hoy.", laProxima);
          const datos = { p_sitio: S.sitio.id, p_id: b.id, p_telefono: w, p_servicio: b.servicio.trim(), p_fecha: b.fecha, p_proximo: b.proximo, p_nombre: b.nombre.trim() || null, p_vehiculo: b.vehiculo.trim() || null, p_marca: m1, p_proxima_marca: m2, p_anterior: b.anterior || null };
          const r = await hacer(guardar, "eu_recordatorio_guardar", datos, falla);
          if (!r.ok) return;
          if (modo === "nuevo") { V.borrador = null; if (b.meses) V.meses = b.meses; }
          V.hecho = { que: modo, x: { id: b.id, telefono: w, servicio: datos.p_servicio, fecha: b.fecha, proximo: b.proximo, nombre: datos.p_nombre, vehiculo: datos.p_vehiculo, marca: m1, proxima_marca: m2 } };
          m.cerrar(); armar(); irArriba();
        });
        m.cuerpo.append(h("div", { class: "campos rec-form" },
          modo === "vino" ? h("p", { class: "banda azul" }, "Está listo con lo de la vez pasada. Revisa y guarda.") : null,
          campo(t, "WhatsApp del cliente"), campo(nombre, "Nombre (opcional)"),
          campo(carro, R.vehiculo + " (opcional)", conocidos.length ? h("datalist", { id: "rec-carros" }, conocidos.map((c) => h("option", { value: c }))) : null),
          campo(servicio, "¿Qué se le hizo?", servicios),
          campo(cuandoFue, "¿Cuándo se le hizo?"),
          campo(proximo, "¿Cuándo le toca el próximo?", grupoPlazo, "Te lo recordamos 7 días antes."),
          h("div", { class: "campo" }, h("div", { class: "dos-col rec-marcas" }, campoMarca(deHoy, mi ? "Millaje de hoy (opcional)" : "Kilometraje de hoy (opcional)"), campoMarca(laProxima, mi ? "Próximo millaje (opcional)" : "Próximo kilometraje (opcional)")), grupoSalto),
          error));
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), guardar);
      } });
    }

    if (V.datos) { setTimeout(() => { if (vigente()) cargar(true); }, 0); armar(); } else setTimeout(() => cargar(false), 0);
    return [cont];
  }

  /* ---------- En «Hoy»: solo si hay a quién avisarle ---------- */
  function tarjetaHoy(ctx) {
    const S = ctx.S;
    if (!S.P || !S.P.recordatorios || !S.sitio) return null;
    const caja = h("section", { class: "hoja resumen-hoy", hidden: true });
    const mostrar = (d) => {
      const n = d.permitido ? d.avisar.length : 0;
      if (!n) return;
      caja.replaceChildren(h("div", { class: "hoja-fila" }, h("h2", {}, "Recordatorios"),
        h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => ctx.irA("recordatorios") }, "Avisarles")),
        h("p", { class: "banda ambar" }, f(n === 1 ? "1 cliente por avisar" : "{n} clientes por avisar", { n }) + ". " + tr("Ya les toca o les toca en los próximos 7 días.")));
      caja.hidden = false;
    };
    const sitio = S.sitio.id;
    if (S.recHoy && S.recHoy.sitio === sitio && Date.now() - S.recHoy.t < 60000) mostrar(S.recHoy.d);
    else traer(ctx).then((d) => { S.recHoy = { sitio, t: Date.now(), d }; mostrar(d); }).catch(() => { /* la tarjeta es un extra */ });
    return caja;
  }

  EU.panelRecordatorios = { pintar, tarjetaHoy };
})();
