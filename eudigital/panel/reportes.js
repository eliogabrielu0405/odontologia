/* Reportes de ventas del panel del dueño: día, semana y mes.
   - Arriba: Día / Semana / Mes, flechas para ir hacia atrás y adelante, y Descargar PDF o Excel.
   - Cifras: ventas ($ y Bs), pedidos (y cuántos faltan por atender), ticket promedio y visitas,
     cada una comparada con el mismo tramo del período anterior.
   - Gráfica de barras (por hora en el día, por día en la semana y el mes): ventas o pedidos.
   - Cierre por forma de pago (en $ y en Bs con la tasa de cada pedido), lo más vendido y cómo piden.
   - La lista de pedidos con su estado: por atender, entregado o no se concretó (este no cuenta).
   Datos: la función eu_reporte y la tabla eu_pedidos (sql/2026-12-03_reportes.sql).
   El panel la usa con EU.reportes.pintar(ctx) y EU.reportes.tarjetaHoy(ctx), con
   ctx = { S, api, irA }. Las descargas usan core/descargas.js. */
(function () {
  "use strict";
  const EU = window.EU;
  const K = window.EU_CATALOGOS;
  const h = EU.h;
  const tr = (x) => (EU.t ? EU.t(x) : x);

  /* ---------- Fechas: los días y las horas son los de la zona del negocio (EU.zona, con su horario de verano) ---------- */
  const inicio = (dia) => EU.inicioDia(dia).toISOString(); // el instante en que empieza ese día donde está el negocio
  const hoyVE = () => EU.hoyISO();
  const sumarDias = (dia, n) => { const d = new Date(dia + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const sumarMeses = (dia, n) => { const d = new Date(dia.slice(0, 8) + "01T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
  const locale = () => (EU.idioma && EU.idioma !== "es" && EU.idiomaInfo ? EU.idiomaInfo.locale : "es-VE");
  const fecha = (dia, op) => new Date(dia + "T12:00:00Z").toLocaleDateString(locale(), Object.assign({ timeZone: "UTC" }, op));
  const diaDe = (iso) => EU.diaDe(iso);
  const horaDe = (iso) => {
    if (locale() === "es-VE" && EU.hora) return EU.hora(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: EU.zona }).format(new Date(iso)));
    return new Date(iso).toLocaleTimeString(locale(), { hour: "numeric", minute: "2-digit", timeZone: EU.zona });
  };
  const horaCorta = (hh) => (EU.hora ? EU.hora(String(hh).padStart(2, "0") + ":00") : hh + ":00");

  /* ---------- Números: en la moneda del país (dólares, pesos o euros); los bolívares, solo en Venezuela ---------- */
  const fmtUsd = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const enDolares = () => !EU.pais || EU.pais.moneda === "USD";
  const dolares = (n) => (enDolares() ? "$" + fmtUsd.format(Number(n) || 0) : K.dinero(Number(n) || 0, EU.pais));
  const bolivares = (n) => "Bs " + EU.fmtBs.format(Number(n) || 0);
  const conBs = () => !!(EU.pais && EU.pais.bcv);
  const entero = (n) => new Intl.NumberFormat(locale()).format(Number(n) || 0);
  const compacto = (n) => (n >= 1e6 ? (Math.round(n / 1e5) / 10).toLocaleString(locale()) + "M" : n >= 1000 ? (Math.round(n / 100) / 10).toLocaleString(locale()) + "k" : entero(Math.round(n)));
  // Monto corto para los ejes y la barra más alta: $1,2k, $3,5M, 1,2k €
  const cortoDinero = (n) => (EU.pais && EU.pais.moneda === "EUR" ? compacto(n) + " €" : "$" + compacto(n));
  // Símbolo para los títulos de columnas y botones: $ (dólares y pesos) o €
  const simbolo = () => (EU.pais ? EU.pais.simbolo : "$");
  // Nombre de la moneda en las columnas del Excel y el PDF: «Dólares» o el código (COP, CLP, ARS, EUR)
  const nombreMoneda = () => (enDolares() ? "Dólares" : EU.pais.moneda);
  const conCodigo = (t) => t + " (" + (enDolares() ? "$" : EU.pais.moneda) + ")";
  const escalaBonita = (max) => {
    if (!(max > 0)) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(max))), m = max / p;
    return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p;
  };

  /* ---------- Palabras según la plantilla (las de citas no venden: reciben solicitudes) ---------- */
  function palabras(S) {
    return S.P && S.P.agenda
      ? { ventas: "Valor de lo pedido", pedidos: "Solicitudes", uno: "solicitud", varios: "solicitudes", listo: "Atendida", cierre: "Resumen del día", top: "Lo más pedido", porHora: "Solicitudes por hora", porDia: "Solicitudes por día", hoy: "Solicitudes de hoy" }
      : { ventas: "Ventas", pedidos: "Pedidos", uno: "pedido", varios: "pedidos", listo: "Entregado", cierre: "Cierre del día", top: "Lo más vendido", porHora: "Ventas por hora", porDia: "Ventas por día", hoy: "Ventas de hoy" };
  }
  const cuantos = (n, w) => entero(n) + " " + tr(n === 1 ? w.uno : w.varios);

  /* ---------- Período ---------- */
  function periodo(vista, ref) {
    let desde, hasta, ant;
    if (vista === "dia") { desde = ref; hasta = sumarDias(ref, 1); ant = sumarDias(ref, -1); }
    else if (vista === "semana") {
      const dow = new Date(ref + "T12:00:00Z").getUTCDay(); // la semana va de lunes a domingo
      desde = sumarDias(ref, -((dow + 6) % 7)); hasta = sumarDias(desde, 7); ant = sumarDias(desde, -7);
    } else { desde = ref.slice(0, 8) + "01"; hasta = sumarMeses(desde, 1); ant = sumarMeses(desde, -1); }
    const d0 = Date.parse(inicio(desde)), d1 = Date.parse(inicio(hasta)), a0 = Date.parse(inicio(ant)), ahora = Date.now();
    // Se compara con el mismo tramo del período anterior (hoy hasta esta hora contra ayer hasta esta hora)
    const corrido = Math.max(0, Math.min(d1, ahora) - d0);
    return { vista, ref, desde, hasta, ant, antHasta: new Date(Math.min(a0 + corrido, d0)).toISOString(), enCurso: ahora >= d0 && ahora < d1 };
  }
  function titulo(p) {
    const hoy = hoyVE();
    if (p.vista === "dia") {
      const pre = p.desde === hoy ? tr("Hoy") + ", " : p.desde === sumarDias(hoy, -1) ? tr("Ayer") + ", " : "";
      return pre + fecha(p.desde, { weekday: "long", day: "numeric", month: "long" });
    }
    if (p.vista === "semana") {
      const rango = fecha(p.desde, { day: "numeric", month: "short" }) + " – " + fecha(sumarDias(p.hasta, -1), { day: "numeric", month: "short", year: "numeric" });
      return (p.enCurso ? tr("Esta semana") + ": " : "") + rango;
    }
    return (p.enCurso ? tr("Este mes") + ": " : "") + fecha(p.desde, { month: "long", year: "numeric" });
  }
  function colaComparar(p) {
    if (p.vista === "dia") return p.enCurso ? "que ayer a esta hora" : "que el día anterior";
    if (p.vista === "semana") return p.enCurso ? "que la semana pasada" : "que la semana anterior";
    return p.enCurso ? "que el mes pasado" : "que el mes anterior";
  }

  /* ---------- Datos ---------- */
  async function cargar(ctx, p, forzar) {
    const S = ctx.S, clave = p.vista + "|" + p.desde;
    S.repCache = S.repCache || {};
    const c = S.repCache[clave];
    if (!forzar && c && Date.now() - c.t < (p.enCurso ? 45000 : 600000)) return c;
    const r = await ctx.api.rpc("eu_reporte", {
      p_sitio: S.sitio.id, p_desde: inicio(p.desde), p_hasta: inicio(p.hasta), p_por: p.vista === "dia" ? "hora" : "dia",
      p_ant_desde: inicio(p.ant), p_ant_hasta: p.antHasta,
    });
    const x = { r: r || {}, t: Date.now(), pedidos: c && !forzar ? c.pedidos : null };
    // En el día, la lista de pedidos va siempre (es el cierre); en la semana y el mes, al pedirla
    if (p.vista === "dia" || x.pedidos) x.pedidos = await traerPedidos(ctx, p);
    S.repCache[clave] = x;
    return x;
  }
  async function traerPedidos(ctx, p) {
    return (await ctx.api.select("eu_pedidos", "select=id,creado,total,tipo,pago,items,estado,tasa&sitio_id=eq." + ctx.S.sitio.id +
      "&creado=gte." + encodeURIComponent(inicio(p.desde)) + "&creado=lt." + encodeURIComponent(inicio(p.hasta)) + "&order=creado.desc&limit=3000")) || [];
  }

  /* ---------- Serie para la gráfica ---------- */
  function serieDe(ctx, p, r) {
    const valores = {};
    (r.serie || []).forEach((x) => { valores[String(x.k)] = { t: Number(x.t) || 0, n: Number(x.n) || 0 }; });
    const vis = r.visitas_dias || {};
    const out = [];
    if (p.vista === "dia") {
      const horas = Object.keys(valores).map(Number);
      const hor = (ctx.S.borrador && ctx.S.borrador.negocio && ctx.S.borrador.negocio.horario) || {};
      const hoyHor = hor[new Date(p.desde + "T12:00:00Z").getUTCDay()];
      let ini = 8, fin = 21;
      if (Array.isArray(hoyHor) && hoyHor[0] && hoyHor[1]) {
        ini = Number(hoyHor[0].split(":")[0]); const f = Number(hoyHor[1].split(":")[0]);
        fin = f > ini ? Math.max(ini, f - (hoyHor[1].endsWith(":00") ? 1 : 0)) : 23;
      }
      if (horas.length) { ini = Math.min(ini, ...horas); fin = Math.max(fin, ...horas); }
      for (let hh = Math.max(0, ini); hh <= Math.min(23, fin); hh++) {
        const v = valores[String(hh)] || { t: 0, n: 0 };
        out.push({ k: hh, etiqueta: hh % 3 === 0 ? horaCorta(hh) : "", largo: horaCorta(hh) + " – " + horaCorta((hh + 1) % 24), t: v.t, n: v.n });
      }
      // Que las etiquetas de abajo no queden vacías si el rango empieza en una hora impar
      if (out.length && !out.some((x) => x.etiqueta)) out[0].etiqueta = horaCorta(out[0].k);
    } else {
      const dias = p.vista === "semana" ? 7 : Math.round((Date.parse(inicio(p.hasta)) - Date.parse(inicio(p.desde))) / 86400000);
      for (let i = 0; i < dias; i++) {
        const d = sumarDias(p.desde, i), v = valores[d] || { t: 0, n: 0 }, num = Number(d.slice(8));
        const etiqueta = p.vista === "semana" ? fecha(d, { weekday: "short" }).replace(".", "") + " " + num
          : (num === 1 || num % 5 === 0) && num < dias - 1 ? String(num) : num === dias ? String(num) : "";
        out.push({ k: d, etiqueta, largo: fecha(d, { weekday: "long", day: "numeric", month: "long" }), t: v.t, n: v.n, visitas: Number(vis[d]) || 0, futuro: d > hoyVE() });
      }
    }
    return out;
  }

  /* ---------- Gráfica de barras (HTML, nítida en cualquier pantalla) ---------- */
  function grafica(puntos, metrica, w) {
    const val = (x) => (metrica === "n" ? x.n : x.t);
    const fmt = (v) => (metrica === "n" ? entero(v) : dolares(v));
    const max = Math.max(0, ...puntos.map(val));
    let tope = escalaBonita(max || 1);
    if (metrica === "n") tope = Math.max(2, Math.ceil(tope / 2) * 2); // pedidos: marcas enteras
    const iMax = max > 0 ? puntos.findIndex((x) => val(x) === max) : -1;
    const tip = h("div", { class: "rep-tip", role: "status", hidden: true });
    const cols = h("div", { class: "rep-cols", style: "grid-template-columns:repeat(" + puntos.length + ",minmax(0,1fr))" });
    const ejeX = h("div", { class: "rep-ejex", style: "grid-template-columns:repeat(" + puntos.length + ",minmax(0,1fr))", "aria-hidden": "true" });
    const marco = h("div", { class: "rep-graf" });
    const mostrar = (x, col) => {
      tip.replaceChildren(...[h("b", {}, fmt(val(x))), h("span", {}, x.largo),
        h("span", { class: "suave" }, metrica === "n" ? dolares(x.t) : cuantos(x.n, w)),
        x.visitas ? h("span", { class: "suave" }, entero(x.visitas) + " " + tr(x.visitas === 1 ? "visita" : "visitas")) : null].filter(Boolean));
      tip.hidden = false;
      const caja = marco.getBoundingClientRect(), c = col.getBoundingClientRect();
      const centro = c.left - caja.left + c.width / 2;
      tip.style.left = Math.max(70, Math.min(caja.width - 70, centro)) + "px";
      cols.querySelectorAll(".rep-col").forEach((b) => b.classList.toggle("activa", b === col));
    };
    const ocultar = () => { tip.hidden = true; cols.querySelectorAll(".rep-col.activa").forEach((b) => b.classList.remove("activa")); };
    puntos.forEach((x, i) => {
      const v = val(x), alto = max > 0 ? (v / tope) * 100 : 0;
      const col = h("button", { class: "rep-col" + (x.futuro ? " futuro" : ""), type: "button", "aria-label": x.largo + ": " + fmt(v) + (metrica === "n" ? "" : ", " + cuantos(x.n, w)) },
        v > 0 ? h("i", { style: "height:" + Math.max(1.5, alto) + "%" }) : null,
        i === iMax ? h("span", { class: "rep-max", style: "bottom:calc(" + alto + "% + 4px)" }, metrica === "n" ? entero(v) : v >= 1000 ? cortoDinero(v) : dolares(v)) : null);
      col.addEventListener("pointerenter", () => mostrar(x, col));
      col.addEventListener("focus", () => mostrar(x, col));
      col.addEventListener("click", () => mostrar(x, col));
      cols.append(col);
      ejeX.append(h("span", {}, x.etiqueta));
    });
    marco.addEventListener("pointerleave", ocultar);
    cols.addEventListener("focusout", (e) => { if (!cols.contains(e.relatedTarget)) ocultar(); });
    const ejeY = h("div", { class: "rep-ejey", "aria-hidden": "true" }, [1, 0.5, 0].map((f) => h("span", {}, metrica === "n" ? entero(tope * f) : cortoDinero(tope * f))));
    marco.append(ejeY, h("div", { class: "rep-plot" }, h("div", { class: "rep-rejilla", "aria-hidden": "true" }, h("i"), h("i"), h("i")), cols), h("span"), ejeX, tip);
    return marco;
  }

  /* ---------- Filas con barrita (formas de pago, lo más vendido, cómo piden) ---------- */
  function filas(lista, total) {
    return h("div", { class: "rep-filas" }, lista.map((x) => {
      const pct = total > 0 ? Math.round((x.valor / total) * 100) : 0;
      return h("div", { class: "rep-fila" },
        h("div", { class: "rep-fila-txt" }, h("b", { "data-no-traducir": x.propio ? "" : null }, x.nombre), h("span", { class: "suave" }, x.detalle)),
        h("div", { class: "rep-fila-num" }, h("b", {}, x.monto), x.sub ? h("span", { class: "suave" }, x.sub) : null),
        h("div", { class: "rep-pista", "aria-hidden": "true" }, h("i", { style: "width:" + Math.max(pct ? 2 : 0, pct) + "%" })),
        h("span", { class: "rep-pct" }, pct + "%"));
    }));
  }

  /* ---------- Sección completa ---------- */
  function pintar(ctx) {
    const S = ctx.S, w = palabras(S);
    S.rep = S.rep || { vista: "dia", ref: hoyVE(), metrica: "t", filtro: "todos" };
    const R = S.rep;
    const cont = h("div", { class: "rep" });
    let reloj = null;

    const pintarTodo = async (forzar) => {
      clearTimeout(reloj);
      const p = periodo(R.vista, R.ref);
      cont.replaceChildren(cabecera(p), h("section", { class: "hoja" }, h("p", { class: "suave" }, h("span", { class: "punto-carga" }), tr("Cargando tus reportes"))));
      let d;
      // De paso se pregunta cuáles pedidos traen un sello (siempre fresco, aunque el reporte esté guardado)
      try { [d] = await Promise.all([cargar(ctx, p, forzar), EU.panelSellos && EU.panelSellos.preparar(ctx)]); }
      catch (err) {
        if (S.seccion !== "pedidos-recibidos") return;
        cont.replaceChildren(cabecera(p), h("section", { class: "hoja" }, h("p", { class: "banda rojo" }, tr("No pudimos cargar tus reportes.") + " " + (err.message || "")),
          h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => pintarTodo(true) }, tr("Intentar de nuevo")))));
        return;
      }
      if (S.seccion !== "pedidos-recibidos" || S.rep !== R || R.vista !== p.vista || periodo(R.vista, R.ref).desde !== p.desde) return;
      cont.replaceChildren(cabecera(p, d), ...cuerpo(p, d));
      // Hoy se actualiza solo cada minuto mientras está abierto
      if (p.enCurso) reloj = setTimeout(() => {
        const ocupado = document.activeElement && cont.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
        if (S.seccion === "pedidos-recibidos" && !document.hidden && !ocupado && document.body.contains(cont)) pintarTodo(true);
      }, 60000);
    };

    function cabecera(p, d) {
      const seg = h("div", { class: "segmento rep-vistas", role: "group", "aria-label": tr("Ver el reporte por") },
        [["dia", "Día"], ["semana", "Semana"], ["mes", "Mes"]].map(([id, t]) => h("button", { type: "button", "aria-pressed": String(R.vista === id),
          onclick: () => { if (R.vista === id) return; R.vista = id; pintarTodo(false); } }, tr(t))));
      const mover = (n) => { R.ref = p.vista === "dia" ? sumarDias(p.desde, n) : p.vista === "semana" ? sumarDias(p.desde, 7 * n) : sumarMeses(p.desde, n); pintarTodo(false); };
      const nav = h("div", { class: "rep-nav" },
        h("button", { class: "rep-flecha", type: "button", "aria-label": tr("Anterior"), onclick: () => mover(-1) }, "‹"),
        h("h2", { class: "rep-titulo primera-mayus" }, titulo(p)),
        h("button", { class: "rep-flecha", type: "button", "aria-label": tr("Siguiente"), disabled: p.enCurso || p.desde > hoyVE(), onclick: () => mover(1) }, "›"));
      const desc = (tipo) => {
        const b = h("button", { class: "btn btn-sec btn-chico rep-bajar", type: "button", disabled: !d, "aria-label": tipo === "pdf" ? tr("Descargar PDF") : tr("Descargar Excel"), title: tipo === "pdf" ? tr("Descargar PDF") : tr("Descargar Excel") },
          h("span", { "aria-hidden": "true" }, "⬇"), tipo === "pdf" ? "PDF" : "Excel");
        b.addEventListener("click", async () => {
          const antes = [...b.childNodes]; b.disabled = true; b.textContent = tr("Preparando…");
          try { await descargar(ctx, p, d, tipo); }
          catch (err) { EU.aviso((tr("No se pudo preparar el archivo.") + " " + (err.message || "")).trim(), true); }
          finally { b.disabled = false; b.replaceChildren(...antes); }
        });
        return b;
      };
      return h("section", { class: "hoja rep-cab" }, seg, nav,
        h("div", { class: "rep-acciones" },
          !p.enCurso ? h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { R.ref = hoyVE(); pintarTodo(false); } }, tr("Volver a hoy")) : null,
          h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => pintarTodo(true) }, tr("Actualizar")),
          h("span", { class: "rep-espacio" }), h("span", { class: "rep-bajar-grupo", role: "group", "aria-label": tr("Descargar este reporte") }, desc("pdf"), desc("excel"))));
    }

    function cuerpo(p, d) {
      const r = d.r, out = [];
      const total = Number(r.total) || 0, n = Number(r.pedidos) || 0, bs = Number(r.bs) || 0;
      const ant = r.anterior || {};
      if (!r.hay_pedidos && !Number(r.visitas)) {
        const reservas = !!S.P.agenda || (S.P.textosPanel || {}).pedidos === "Mis reservas";
        out.push(h("section", { class: "hoja vacio-pedidos" },
          h("h2", {}, tr(reservas ? "Todavía no te han llegado reservas por tu página" : "Todavía no te han llegado pedidos por tu página")),
          h("p", { class: "suave" }, tr(reservas ? "Cuando un cliente reserve desde tu página, aquí ves cuántas reservas tienes, cuánto suman y lo que más te piden." : "Cuando un cliente mande su pedido a tu WhatsApp desde tu página, aquí ves tus ventas del día, la semana y el mes, cómo te pagaron y lo que más te piden.")),
          h("p", { class: "suave" }, tr("Para que empiecen a llegar, pon tu enlace en tu Instagram y en tus estados de WhatsApp.")),
          h("div", { class: "acciones" }, h("button", { class: "btn", type: "button", onclick: () => ctx.irA("compartir") }, tr("Compartir mi página")))));
        return out;
      }
      // Cifras
      const delta = (a, b) => {
        if (!(Number(b) > 0)) return null;
        const pct = Math.round(((a - b) / b) * 100);
        return h("em", { class: "rep-delta " + (pct > 0 ? "sube" : pct < 0 ? "baja" : "igual") }, (pct > 0 ? "▲ " : pct < 0 ? "▼ " : "= ") + Math.abs(pct) + "% " + tr(colaComparar(p)));
      };
      const pend = Number(r.pendientes) || 0;
      const de100 = Number(r.visitas) >= 10 ? Math.min(100, Math.round((n / Number(r.visitas)) * 100)) : null;
      out.push(h("section", { class: "hoja" },
        h("div", { class: "rep-cifras" },
          h("div", { class: "rep-cifra rep-principal" }, h("span", {}, tr(w.ventas)), h("b", {}, dolares(total)),
            bs > 0 ? h("small", {}, bolivares(bs) + (Number(r.con_tasa) < n ? " · " + tr("sin contar los pedidos sin tasa") : "")) : null, delta(total, ant.total)),
          h("div", { class: "rep-cifra" }, h("span", {}, tr(w.pedidos)), h("b", {}, entero(n)),
            pend ? h("small", { class: "rep-pend" }, entero(pend) + " " + tr("por atender")) : h("small", {}, Number(r.cancelados) ? entero(r.cancelados) + " " + tr("no se concretaron") : tr("Todo atendido")), delta(n, ant.pedidos)),
          h("div", { class: "rep-cifra" }, h("span", {}, tr("Ticket promedio")), h("b", {}, n ? dolares(total / n) : "—"), h("small", {}, tr("por") + " " + tr(w.uno))),
          h("div", { class: "rep-cifra" }, h("span", {}, tr("Visitas")), h("b", {}, entero(r.visitas)),
            h("small", {}, de100 != null ? de100 + " " + tr("de cada 100 pidieron") : tr("Personas que abrieron tu página"))))));
      if (!n) {
        out.push(h("section", { class: "hoja" }, h("p", { class: "suave" }, tr(p.vista === "dia" ? "Este día no tuviste pedidos." : p.vista === "semana" ? "Esta semana no tuviste pedidos." : "Este mes no tuviste pedidos.")),
          Number(r.cancelados) ? h("p", { class: "suave chico" }, entero(r.cancelados) + " " + tr("no se concretaron")) : null));
      } else {
        // Gráfica
        const puntos = serieDe(ctx, p, r);
        const metr = h("div", { class: "segmento rep-metrica", role: "group", "aria-label": tr("Qué ver en la gráfica") },
          [["t", (w.ventas === "Ventas" ? "Ventas " : "Valor ") + simbolo()], ["n", w.pedidos]].map(([id, t]) => h("button", { type: "button", "aria-pressed": String(R.metrica === id),
            onclick: (e) => { R.metrica = id; const s = e.currentTarget.closest("section"); s.querySelector(".rep-graf").replaceWith(grafica(puntos, R.metrica, w)); s.querySelectorAll(".rep-metrica button").forEach((b, i) => b.setAttribute("aria-pressed", String(["t", "n"][i] === id))); } }, tr(t))));
        out.push(h("section", { class: "hoja" },
          h("div", { class: "hoja-fila" }, h("h2", {}, tr(p.vista === "dia" ? w.porHora : w.porDia)), metr),
          grafica(puntos, R.metrica, w),
          h("p", { class: "ayuda" }, tr("Toca una barra para ver el detalle."))));
        // Cierre por forma de pago
        const pagos = (r.pagos || []).map((x) => ({
          nombre: x.pago === "Sin indicar" ? tr("Sin indicar") : x.pago, propio: x.pago !== "Sin indicar", valor: Number(x.t) || 0,
          detalle: cuantos(Number(x.n) || 0, w), monto: dolares(x.t), sub: Number(x.bs) > 0 ? bolivares(x.bs) : "",
        }));
        out.push(h("section", { class: "hoja" },
          h("div", { class: "hoja-cab" }, h("h2", {}, tr(p.vista === "dia" ? w.cierre : "Cómo te pagaron")),
            h("p", {}, tr(conBs() ? "Lo que suma cada forma de pago. Los bolívares usan la tasa del momento de cada pedido." : "Lo que suma cada forma de pago."))),
          filas(pagos, total),
          h("div", { class: "rep-total" }, h("b", {}, tr("Total")), h("span", {}, h("b", {}, dolares(total)), bs > 0 ? h("span", { class: "suave" }, bolivares(bs)) : null))));
        // Lo más vendido
        const top = (r.top || []).map((x) => ({ nombre: x.nombre, propio: true, valor: Number(x.cantidad) || 0, detalle: dolares(x.t), monto: "× " + entero(x.cantidad) }));
        if (top.length) {
          const totalCant = (r.top || []).reduce((s, x) => s + (Number(x.cantidad) || 0), 0);
          out.push(h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, tr(w.top)), h("p", {}, tr("Por cantidad de unidades."))), filas(top, totalCant)));
        }
        // Cómo piden (delivery, para llevar…)
        const tipos = (r.tipos || []).map((x) => ({ nombre: x.tipo === "Sin indicar" ? tr("Sin indicar") : x.tipo, valor: Number(x.n) || 0, detalle: dolares(x.t), monto: entero(x.n) }));
        if (tipos.length > 1) out.push(h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, tr("Cómo te piden"))), filas(tipos, n)));
      }
      // Pedidos con su estado
      out.push(seccionPedidos(p, d));
      out.push(h("p", { class: "suave chico rep-nota" }, tr(conBs()
        ? "Cuentan los pedidos que tus clientes mandaron desde tu página. Si uno no llegó a tu WhatsApp o se canceló, márcalo «No se concretó» y sale de las cuentas. Se guardan los productos, el total, la forma de pago y la tasa, no los datos del cliente."
        : "Cuentan los pedidos que tus clientes mandaron desde tu página. Si uno no llegó a tu WhatsApp o se canceló, márcalo «No se concretó» y sale de las cuentas. Se guardan los productos, el total y la forma de pago, no los datos del cliente.")));
      return out;
    }

    function seccionPedidos(p, d) {
      const total = (Number(d.r.pedidos) || 0) + (Number(d.r.cancelados) || 0);
      const sec = h("section", { class: "hoja" });
      if (!d.pedidos) {
        sec.append(h("div", { class: "hoja-fila" }, h("h2", {}, tr(w.pedidos) + " (" + entero(total) + ")"),
          total ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: async (e) => {
            e.currentTarget.disabled = true; e.currentTarget.textContent = tr("Cargando…");
            try { [d.pedidos] = await Promise.all([traerPedidos(ctx, p), EU.panelSellos && EU.panelSellos.preparar(ctx)]); } catch (err) { EU.aviso(err.message, true); }
            sec.replaceWith(seccionPedidos(p, d));
          } }, tr("Ver la lista")) : null));
        return sec;
      }
      const ped = d.pedidos;
      const cuenta = { todos: ped.length, nuevo: 0, listo: 0, cancelado: 0 };
      ped.forEach((x) => { cuenta[x.estado || "nuevo"]++; });
      if (!["todos", "nuevo", "listo", "cancelado"].includes(R.filtro) || (R.filtro !== "todos" && !cuenta[R.filtro])) R.filtro = "todos";
      const lista = h("div", { class: "rep-pedidos" });
      const pintarLista = () => {
        const vis = ped.filter((x) => R.filtro === "todos" || (x.estado || "nuevo") === R.filtro);
        const limite = R.verTodos ? vis.length : 40;
        lista.replaceChildren(...[...vis.slice(0, limite).map(fichaPedido),
          vis.length > limite ? h("button", { class: "btn btn-plano", type: "button", onclick: () => { R.verTodos = true; pintarLista(); } }, tr("Ver todos") + " (" + entero(vis.length) + ")") : null,
          !vis.length ? h("p", { class: "suave" }, tr("No hay pedidos aquí.")) : null].filter((n) => n != null));
      };
      const ESTADOS = { nuevo: [tr("Por atender"), "ambar"], listo: [tr(w.listo), "verde"], cancelado: [tr("No se concretó"), "rojo"] };
      const fichaPedido = (x) => {
        const est = x.estado || "nuevo", [txt, tono] = ESTADOS[est] || ESTADOS.nuevo;
        const cuando = p.vista === "dia" ? horaDe(x.creado) : fecha(diaDe(x.creado), { weekday: "short", day: "numeric", month: "short" }) + ", " + horaDe(x.creado);
        const sello = EU.panelSellos ? EU.panelSellos.delPedido(ctx.S, x.id) : null;
        const cambiar = async (nuevo, boton) => {
          boton.disabled = true;
          try {
            await ctx.api.rpc("eu_pedido_estado", { p_id: x.id, p_estado: nuevo });
            x.estado = nuevo;
            if (EU.panelSellos && ctx.S.selVentas) { // entregado: el sello de ese pedido se puso solo
              if (sello && nuevo === "listo") EU.panelSellos.avisoEntregado(sello);
              await EU.panelSellos.preparar(ctx);
            }
            const r2 = await cargar(ctx, p, true).catch(() => null); // las cuentas cambian
            if (r2) { r2.pedidos = ped; Object.assign(d, r2); }
            cont.replaceChildren(cabecera(p, d), ...cuerpo(p, d));
          } catch (err) { boton.disabled = false; EU.aviso(err.message, true); }
        };
        const acciones = est === "nuevo"
          ? [h("button", { class: "btn btn-verde btn-chico", type: "button", onclick: (e) => cambiar("listo", e.currentTarget) }, "✓ " + tr(w.listo)),
             h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: (e) => cambiar("cancelado", e.currentTarget) }, tr("No se concretó"))]
          : [h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: (e) => cambiar("nuevo", e.currentTarget) }, tr("Deshacer"))];
        const items = (x.items || []).map((it) => it.cantidad + " " + it.nombre).join(", ");
        return h("article", { class: "rep-pedido estado-" + est },
          h("div", { class: "rep-pedido-cab" }, h("span", { class: "rep-pedido-hora" }, cuando), h("span", { class: "chip-estado " + tono }, txt), sello ? h("span", { class: "chip-estado" }, tr("Trae un sello")) : null, h("b", { class: "rep-pedido-total" }, dolares(x.total))),
          h("p", { class: "rep-pedido-items", "data-no-traducir": "" }, items),
          h("p", { class: "suave chico" }, [x.tipo, x.pago, x.tasa > 0 ? bolivares(Number(x.total) * Number(x.tasa)) : ""].filter(Boolean).join(" · ")),
          h("div", { class: "acciones" }, acciones));
      };
      const filtros = h("div", { class: "rep-filtros", role: "group", "aria-label": tr("Qué pedidos ver") },
        [["todos", "Todos"], ["nuevo", "Por atender"], ["listo", w.listo === "Entregado" ? "Entregados" : "Atendidas"], ["cancelado", "No se concretaron"]]
          .filter(([id]) => id === "todos" || cuenta[id])
          .map(([id, t]) => h("button", { type: "button", class: "chip-filtro", "aria-pressed": String(R.filtro === id), onclick: (e) => { const yo = e.currentTarget; R.filtro = id; R.verTodos = false; filtros.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === yo))); pintarLista(); } },
            tr(t) + " (" + entero(cuenta[id]) + ")")));
      pintarLista();
      sec.append(h("div", { class: "hoja-cab" }, h("h2", {}, tr(w.pedidos) + " (" + entero(ped.length) + ")"),
        h("p", {}, tr("Márcalos al entregarlos. Los que no se concretaron no cuentan en tus ventas."))), ...(ped.length > 1 ? [filtros] : []), lista);
      return sec;
    }

    pintarTodo(false);
    return [cont];
  }

  /* ---------- Tarjeta en «Hoy» ---------- */
  function tarjetaHoy(ctx) {
    const S = ctx.S, w = palabras(S);
    const caja = h("section", { class: "hoja resumen-hoy", hidden: true });
    const hoy = periodo("dia", hoyVE()), mes = periodo("mes", hoyVE());
    Promise.all([cargar(ctx, hoy, false), cargar(ctx, mes, false).then((x) => x.r)])
      .then(([d, m]) => {
        const r = d.r || {}, pend = Number(r.pendientes) || 0;
        if (!r.hay_pedidos && !Number(r.visitas)) return;
        caja.replaceChildren(
          h("div", { class: "hoja-fila" }, h("h2", {}, tr(w.hoy)),
            h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { S.rep = Object.assign(S.rep || {}, { vista: "dia", ref: hoyVE() }); ctx.irA("pedidos-recibidos"); } }, tr("Ver reportes"))),
          h("div", { class: "cifras tres" },
            h("div", { class: "cifra" }, h("span", {}, tr("Hoy")), h("b", {}, dolares(r.total)), h("small", {}, cuantos(Number(r.pedidos) || 0, w))),
            h("div", { class: "cifra" }, h("span", {}, tr("Por atender")), h("b", {}, entero(pend)), h("small", {}, pend ? tr("Márcalos en Reportes") : tr("Todo atendido"))),
            h("div", { class: "cifra" }, h("span", {}, tr("Este mes")), h("b", {}, dolares((m || {}).total)), h("small", {}, cuantos(Number((m || {}).pedidos) || 0, w)))));
        caja.hidden = false;
      }).catch(() => { /* la tarjeta es un extra */ });
    return caja;
  }

  /* ---------- Descargas ---------- */
  async function descargar(ctx, p, d, tipo) {
    if (!d.pedidos) d.pedidos = await traerPedidos(ctx, p);
    const nombre = "reporte-" + (ctx.S.sitio.slug || "tienda") + "-" + (p.vista === "dia" ? p.desde : p.vista === "mes" ? p.desde.slice(0, 7) : p.desde + "_" + sumarDias(p.hasta, -1));
    if (tipo === "excel") return EU.entregarArchivo(EU.xlsx(hojasExcel(ctx, p, d)), nombre + ".xlsx");
    const paginas = await dibujarPDF(ctx, p, d);
    return EU.entregarArchivo(EU.pdfDeCanvas(paginas, 0.8), nombre + ".pdf");
  }

  function hojasExcel(ctx, p, d) {
    const S = ctx.S, w = palabras(S), r = d.r;
    const E = (v) => ({ v: tr(v), e: "encabezado" });
    const ESTADO = { nuevo: tr("Por atender"), listo: tr(w.listo), cancelado: tr("No se concretó") };
    // Fuera de Venezuela no hay bolívares ni tasa: esas columnas no salen
    const bsSi = conBs(), M = nombreMoneda(), Mc = enDolares() ? "$" : EU.pais.moneda;
    const resumen = [
      [{ v: S.nombre || S.sitio.nombre, e: "titulo" }],
      [tr("Reporte"), titulo(p)],
      [tr("Generado"), new Date().toLocaleString(locale(), { timeZone: EU.zona })],
      [],
      [E("Resumen"), E("Valor")],
      [conCodigo(tr(w.ventas)), { v: Number(r.total) || 0, e: "dinero" }],
      ...(bsSi ? [[tr(w.ventas) + " (Bs)", { v: Math.round((Number(r.bs) || 0) * 100) / 100, e: "dinero" }]] : []),
      [tr(w.pedidos), Number(r.pedidos) || 0],
      [conCodigo(tr("Ticket promedio")), { v: Number(r.pedidos) ? Math.round((Number(r.total) / Number(r.pedidos)) * 100) / 100 : 0, e: "dinero" }],
      [tr("Por atender"), Number(r.pendientes) || 0],
      [tr("No se concretaron"), Number(r.cancelados) || 0],
      [tr("Visitas"), Number(r.visitas) || 0],
      [],
      [E("Forma de pago"), E(w.pedidos), E(M), ...(bsSi ? [E("Bolívares")] : [])],
      ...(r.pagos || []).map((x) => [x.pago === "Sin indicar" ? tr("Sin indicar") : x.pago, Number(x.n) || 0, { v: Number(x.t) || 0, e: "dinero" }, ...(bsSi ? [{ v: Math.round((Number(x.bs) || 0) * 100) / 100, e: "dinero" }] : [])]),
      [{ v: tr("Total"), e: "negrita" }, Number(r.pedidos) || 0, { v: Number(r.total) || 0, e: "dineroNegrita" }, ...(bsSi ? [{ v: Math.round((Number(r.bs) || 0) * 100) / 100, e: "dineroNegrita" }] : [])],
      [],
      [E(w.top), E("Cantidad"), E(M)],
      ...(r.top || []).map((x) => [x.nombre, Number(x.cantidad) || 0, { v: Number(x.t) || 0, e: "dinero" }]),
      [],
      [E("Cómo te piden"), E(w.pedidos), E(M)],
      ...(r.tipos || []).map((x) => [x.tipo === "Sin indicar" ? tr("Sin indicar") : x.tipo, Number(x.n) || 0, { v: Number(x.t) || 0, e: "dinero" }]),
      [],
      [E(p.vista === "dia" ? "Hora" : "Día"), E(w.pedidos), E(M)],
      ...serieDe(ctx, p, r).map((x) => [x.largo, x.n, { v: x.t, e: "dinero" }]),
    ];
    const ordenados = d.pedidos.slice().sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
    const pedidos = [
      [E("Fecha"), E("Hora"), E("Productos"), E("Artículos"), E("Entrega"), E("Forma de pago"), E("Estado"), E("Total " + Mc), ...(bsSi ? [E("Tasa"), E("Total Bs")] : [])],
      ...ordenados.map((x) => [fecha(diaDe(x.creado), { day: "2-digit", month: "2-digit", year: "numeric" }), horaDe(x.creado),
        (x.items || []).map((it) => it.cantidad + " " + it.nombre).join(", "), (x.items || []).reduce((s, it) => s + (Number(it.cantidad) || 0), 0),
        x.tipo || "", x.pago || "", ESTADO[x.estado || "nuevo"], { v: Number(x.total) || 0, e: "dinero" },
        ...(bsSi ? [x.tasa > 0 ? Number(x.tasa) : null, x.tasa > 0 ? { v: Math.round(Number(x.total) * Number(x.tasa) * 100) / 100, e: "dinero" } : null] : [])]),
    ];
    const productos = [[E("Fecha"), E("Hora"), E("Producto"), E("Cantidad"), E("Precio " + Mc), E("Subtotal " + Mc), E("Estado")]];
    ordenados.forEach((x) => (x.items || []).forEach((it) => productos.push([fecha(diaDe(x.creado), { day: "2-digit", month: "2-digit", year: "numeric" }), horaDe(x.creado), it.nombre,
      Number(it.cantidad) || 0, { v: Number(it.precio) || 0, e: "dinero" }, { v: Math.round((Number(it.cantidad) || 0) * (Number(it.precio) || 0) * 100) / 100, e: "dinero" }, ESTADO[x.estado || "nuevo"]])));
    return [
      { nombre: tr("Resumen"), anchos: [34, 16, 14, 14], filas: resumen },
      { nombre: tr(w.pedidos), anchos: [12, 10, 60, 10, 16, 16, 16, 12, 12, 14], filas: pedidos },
      { nombre: tr("Productos"), anchos: [12, 10, 40, 10, 12, 12, 16], filas: productos },
    ];
  }

  /* ---------- PDF: páginas A4 dibujadas en canvas ---------- */
  async function dibujarPDF(ctx, p, d) {
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (_) { /* nada */ } }
    const S = ctx.S, w = palabras(S), r = d.r;
    const W = 1240, H = 1754, M = 84, ANCHO = W - 2 * M;
    const C = { tinta: "#19202B", suave: "#5A6475", linea: "#E5E9F0", papel2: "#F6F8FB", carbon: "#1C252E", carbonSuave: "#FFF0C2", verde: "#1F7A4D", rojo: "#C2362F", ambar: "#9A6412" };
    const CUERPO = '"Atkinson Hyperlegible", "Segoe UI", Arial, sans-serif', TITULOS = '"Bricolage Grotesque", "Segoe UI", Arial, sans-serif';
    const paginas = [];
    let c, y;
    const fuente = (tam, peso, fam) => (peso || 400) + " " + tam + "px " + (fam || CUERPO);
    const texto = (t, x, yy, o) => {
      o = o || {};
      c.font = fuente(o.tam || 22, o.peso, o.fam); c.fillStyle = o.color || C.tinta; c.textAlign = o.alinear || "left"; c.textBaseline = "alphabetic";
      let s = String(t == null ? "" : t);
      if (o.max && c.measureText(s).width > o.max) { while (s.length > 1 && c.measureText(s + "…").width > o.max) s = s.slice(0, -1); s += "…"; }
      c.fillText(s, x, yy);
      return c.measureText(s).width;
    };
    const rect = (x, yy, ww, hh, color, radio) => {
      c.fillStyle = color; c.beginPath();
      if (radio && c.roundRect) c.roundRect(x, yy, ww, hh, radio); else c.rect(x, yy, ww, hh);
      c.fill();
    };
    const negocio = S.nombre || S.sitio.nombre || "";
    const nueva = () => {
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      c = cv.getContext("2d"); c.fillStyle = "#FFFFFF"; c.fillRect(0, 0, W, H);
      paginas.push(cv);
      if (paginas.length > 1) { // encabezado corto en las páginas siguientes
        texto(negocio, M, M + 6, { tam: 22, peso: 700, max: ANCHO / 2 });
        texto(titulo(p), W - M, M + 6, { tam: 20, color: C.suave, alinear: "right", max: ANCHO / 2 });
        rect(M, M + 22, ANCHO, 2, C.linea);
        y = M + 64;
      } else y = M;
    };
    const cabe = (alto) => { if (y + alto > H - M - 50) nueva(); };
    nueva();

    // Encabezado
    texto(negocio, M, y + 44, { tam: 52, peso: 800, fam: TITULOS, max: ANCHO - 180 });
    const marca = (window.EU_CONFIG && window.EU_CONFIG.marca) || "Tiendo";
    texto(marca, W - M, y + 30, { tam: 22, peso: 700, color: C.carbon, alinear: "right" });
    texto(tr("Reporte de ventas") + " · " + titulo(p), M, y + 92, { tam: 28, color: C.tinta, max: ANCHO });
    texto(tr("Generado el") + " " + new Date().toLocaleString(locale(), { timeZone: EU.zona, day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }), M, y + 128, { tam: 20, color: C.suave });
    y += 160; rect(M, y, ANCHO, 3, C.carbon); y += 34;

    // Cifras
    const n = Number(r.pedidos) || 0, total = Number(r.total) || 0;
    const cifras = [
      [tr(w.ventas), dolares(total), Number(r.bs) > 0 ? bolivares(r.bs) : ""],
      [tr(w.pedidos), entero(n), Number(r.pendientes) ? entero(r.pendientes) + " " + tr("por atender") : Number(r.cancelados) ? entero(r.cancelados) + " " + tr("no se concretaron") : ""],
      [tr("Ticket promedio"), n ? dolares(total / n) : "—", tr("por") + " " + tr(w.uno)],
      [tr("Visitas"), entero(r.visitas), Number(r.visitas) >= 10 ? Math.min(100, Math.round((n / Number(r.visitas)) * 100)) + " " + tr("de cada 100 pidieron") : ""],
    ];
    const anchoC = (ANCHO - 3 * 18) / 4;
    cifras.forEach(([et, val, sub], i) => {
      const x = M + i * (anchoC + 18);
      rect(x, y, anchoC, 150, C.papel2, 16);
      texto(et, x + 20, y + 40, { tam: 20, color: C.suave, max: anchoC - 40 });
      texto(val, x + 20, y + 92, { tam: 40, peso: 800, max: anchoC - 40 });
      if (sub) texto(sub, x + 20, y + 128, { tam: 18, color: C.suave, max: anchoC - 40 });
    });
    y += 150 + 40;
    const ant = r.anterior || {};
    if (Number(ant.total) > 0) {
      const pct = Math.round(((total - Number(ant.total)) / Number(ant.total)) * 100);
      texto((pct >= 0 ? "▲ " : "▼ ") + Math.abs(pct) + "% " + tr(colaComparar(p)) + " (" + dolares(ant.total) + ")", M, y, { tam: 22, peso: 700, color: pct >= 0 ? C.verde : C.rojo });
      y += 40;
    }

    // Gráfica
    const puntos = serieDe(ctx, p, r);
    if (n) {
      cabe(400);
      texto(tr(p.vista === "dia" ? w.porHora : w.porDia), M, y + 30, { tam: 28, peso: 700, fam: TITULOS });
      y += 60;
      const izq = 90, altoG = 260, x0 = M + izq, anchoG = ANCHO - izq;
      const max = Math.max(0, ...puntos.map((x) => x.t)), tope = escalaBonita(max || 1);
      [0, 0.5, 1].forEach((f) => {
        const yy = y + altoG - f * altoG;
        rect(x0, yy, anchoG, f === 0 ? 2 : 1, f === 0 ? "#C9D1DD" : C.linea);
        texto(cortoDinero(tope * f), x0 - 12, yy + 7, { tam: 18, color: C.suave, alinear: "right" });
      });
      const banda = anchoG / puntos.length, ancho = Math.max(4, Math.min(36, banda - 4));
      const iMax = max > 0 ? puntos.findIndex((x) => x.t === max) : -1;
      puntos.forEach((x, i) => {
        const cx = x0 + banda * i + banda / 2, alto = max > 0 ? (x.t / tope) * altoG : 0;
        if (alto > 0) {
          c.fillStyle = C.carbon; c.beginPath();
          const r4 = Math.min(6, ancho / 2, alto);
          if (c.roundRect) c.roundRect(cx - ancho / 2, y + altoG - alto, ancho, alto, [r4, r4, 0, 0]); else c.rect(cx - ancho / 2, y + altoG - alto, ancho, alto);
          c.fill();
        }
        if (i === iMax) texto(dolares(x.t), cx, y + altoG - alto - 10, { tam: 18, peso: 700, alinear: "center" });
        if (x.etiqueta) texto(x.etiqueta, cx, y + altoG + 30, { tam: 17, color: C.suave, alinear: "center" });
      });
      y += altoG + 70;
    }

    // Tablas
    const tabla = (tituloT, cols, filasT, opciones) => {
      opciones = opciones || {};
      if (!filasT.length) return;
      const FILA = opciones.fila || 44;
      const cabeza = () => {
        rect(M, y, ANCHO, FILA, C.carbonSuave, 8);
        let x = M;
        cols.forEach((col) => {
          texto(col.t, col.der ? x + col.w - 14 : x + 14, y + FILA / 2 + 7, { tam: 18, peso: 700, alinear: col.der ? "right" : "left", max: col.w - 24 });
          x += col.w;
        });
        y += FILA;
      };
      // Una tabla corta va entera en la misma página; una larga empieza donde quepan unas filas
      const entera = 52 + FILA * (filasT.length + 1);
      cabe(entera <= H - 2 * M - 160 ? entera : 70 + FILA * 3);
      if (tituloT) { texto(tituloT, M, y + 30, { tam: 28, peso: 700, fam: TITULOS }); y += 52; }
      cabeza();
      filasT.forEach((f, i) => {
        if (y + FILA > H - M - 50) { nueva(); cabeza(); }
        if (f.total) rect(M, y, ANCHO, FILA, C.papel2);
        let x = M;
        cols.forEach((col, j) => {
          const v = f.celdas[j];
          texto(v, col.der ? x + col.w - 14 : x + 14, y + FILA / 2 + 7, { tam: opciones.tam || 19, peso: f.total ? 700 : 400, color: col.color && col.color(f, v) || C.tinta, alinear: col.der ? "right" : "left", max: col.w - 24 });
          x += col.w;
        });
        if (!f.total && i < filasT.length - 1) rect(M + 10, y + FILA - 1, ANCHO - 20, 1, C.linea);
        y += FILA;
      });
      y += 36;
    };
    if (n) {
      const pct = (v) => (total > 0 ? Math.round((v / total) * 100) + "%" : "");
      // Fuera de Venezuela no hay columna de bolívares: la de la moneda se queda con su espacio
      const bsSi = conBs(), Mn = tr(nombreMoneda());
      tabla(tr(p.vista === "dia" ? w.cierre : "Cómo te pagaron"),
        bsSi ? [{ t: tr("Forma de pago"), w: 380 }, { t: tr(w.pedidos), w: 150, der: true }, { t: Mn, w: 190, der: true }, { t: tr("Bolívares"), w: 240, der: true }, { t: "%", w: ANCHO - 960, der: true }]
          : [{ t: tr("Forma de pago"), w: 420 }, { t: tr(w.pedidos), w: 170, der: true }, { t: Mn, w: 280, der: true }, { t: "%", w: ANCHO - 870, der: true }],
        (r.pagos || []).map((x) => ({ celdas: [x.pago === "Sin indicar" ? tr("Sin indicar") : x.pago, entero(x.n), dolares(x.t), ...(bsSi ? [Number(x.bs) > 0 ? bolivares(x.bs) : "—"] : []), pct(Number(x.t) || 0)] }))
          .concat([{ total: true, celdas: [tr("Total"), entero(n), dolares(total), ...(bsSi ? [Number(r.bs) > 0 ? bolivares(r.bs) : "—"] : []), "100%"] }]));
      tabla(tr(w.top), [{ t: tr("Producto"), w: ANCHO - 400 }, { t: tr("Cantidad"), w: 180, der: true }, { t: Mn, w: 220, der: true }],
        (r.top || []).map((x) => ({ celdas: [x.nombre, entero(x.cantidad), dolares(x.t)] })));
      if ((r.tipos || []).length > 1) tabla(tr("Cómo te piden"), [{ t: tr("Entrega"), w: ANCHO - 400 }, { t: tr(w.pedidos), w: 180, der: true }, { t: Mn, w: 220, der: true }],
        r.tipos.map((x) => ({ celdas: [x.tipo === "Sin indicar" ? tr("Sin indicar") : x.tipo, entero(x.n), dolares(x.t)] })));
    }
    // Lista de pedidos (en orden de llegada)
    const ESTADO = { nuevo: tr("Por atender"), listo: tr(w.listo), cancelado: tr("No se concretó") };
    const ordenados = (d.pedidos || []).slice().sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
    const conFecha = p.vista !== "dia";
    const colsP = (conFecha ? [{ t: tr("Fecha"), w: 90 }] : []).concat([
      { t: tr("Hora"), w: 120 },
      { t: tr("Productos"), w: conFecha ? 290 : 380 },
      { t: tr("Entrega"), w: 140 },
      { t: tr("Pago"), w: 150 },
      { t: tr("Estado"), w: 160, color: (f, v) => (v === ESTADO.cancelado ? C.rojo : v === ESTADO.nuevo ? C.ambar : C.verde) },
      { t: simbolo(), w: 100, der: true },
    ]);
    const restante = ANCHO - colsP.reduce((s, col) => s + col.w, 0);
    colsP[colsP.length - 1].w += restante;
    tabla(tr(w.pedidos) + " (" + entero(ordenados.length) + ")", colsP, ordenados.map((x) => ({
      celdas: (conFecha ? [fecha(diaDe(x.creado), { day: "2-digit", month: "2-digit" })] : []).concat([
        horaDe(x.creado), (x.items || []).map((it) => it.cantidad + " " + it.nombre).join(", "), x.tipo || "", x.pago || "", ESTADO[x.estado || "nuevo"], dolares(x.total)]),
    })), { fila: 40, tam: 17 });

    // Pie con el número de página
    paginas.forEach((cv, i) => {
      c = cv.getContext("2d");
      rect(M, H - M - 18, ANCHO, 1, C.linea);
      texto(tr("Página") + " " + (i + 1) + " " + tr("de") + " " + paginas.length, M, H - M + 14, { tam: 18, color: C.suave });
      texto(tr("Hecho con") + " " + marca, W - M, H - M + 14, { tam: 18, color: C.suave, alinear: "right" });
    });
    return paginas;
  }

  EU.reportes = { pintar, tarjetaHoy, periodo, _hojasExcel: hojasExcel, _dibujarPDF: dibujarPDF };
})();
