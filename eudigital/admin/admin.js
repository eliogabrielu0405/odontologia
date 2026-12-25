/* Panel de Tiendo: clientes, pagos, suspensiones y ajustes de la plataforma. */
(function () {
  "use strict";
  const C = window.EU_CONFIG;
  const EU = window.EU;
  const K = window.EU_CATALOGOS;
  const h = EU.h;
  const api = EU.crearApi({ llave: "eu:admin", almacen: "sesion", exigeSesion: true });
  const app = document.getElementById("app");
  const ORDEN = ["pizzeria", "arepera", "burgers", "delicias", "helados", "restaurante", "sushi", "panaderia", "boutique", "personalizados", "neon", "licoreria", "bodegon", "farmacia", "repuestos", "motos", "tecnologia", "detodito", "producto", "agropecuaria", "consultorio", "barberia", "maquillaje", "unas", "salon", "lavadoras", "lavanderia", "viajes"];
  const plantillas = () => ORDEN.map((id) => (window.EU_PLANTILLAS || {})[id]).filter(Boolean);
  const nombrePlantilla = (id) => ((window.EU_PLANTILLAS || {})[id] || { nombre: id }).nombre;
  const D = { sitios: [], cuentas: {}, pagos: [], notas: {}, ajustes: {}, creadores: [], comisiones: [], actividad: {}, seccion: "resumen", filtro: "todos", buscar: "" };
  let refs = {};

  /* ---------- Ayudas ---------- */
  const sitioDe = (id) => D.sitios.find((s) => s.id === id);
  // Una cuenta = la página principal (lleva el usuario y la suscripción) más sus páginas adicionales (plan Pro)
  const principales = () => D.sitios.filter((s) => !s.principal);
  const principalDe = (s) => (s.principal && sitioDe(s.principal)) || s;
  const paginasDe = (s) => D.sitios.filter((x) => x.principal === s.id);
  const cuentaDe = (s) => D.cuentas[s.principal || s.id] || {};
  const estadoDe = (s) => EU.estadoCuenta(s, cuentaDe(s), D.ajustes.diasGracia);
  const PL = () => EU.planes.leer(D.ajustes);
  const planDe = (s) => cuentaDe(s).plan || "basico";
  const cicloDe = (s) => cuentaDe(s).ciclo || "mensual";
  // Las páginas del plan Pro de Sonrisas se cobran en Sonrisas: aquí no suman ni se les cobra
  const deSonrisas = (s) => cuentaDe(s).origen === "sonrisas";
  // Lo que paga la cuenta en cada periodo (una prueba todavía no paga: se muestra el Básico mensual)
  const precioDe = (s) => deSonrisas(s) ? 0 : (planDe(s) === "prueba" ? EU.planes.precio(PL(), "basico", "mensual") : EU.planes.precio(PL(), planDe(s), cicloDe(s)));
  const planTxt = (s) => deSonrisas(s) ? "Sonrisas Pro" : (planDe(s) === "prueba" ? "Prueba gratis" : EU.planes.nombres[planDe(s)] + (cicloDe(s) === "anual" ? " anual" : " mensual"));
  const selloPlan = (s) => deSonrisas(s) ? h("span", { class: "chip-plan chip-basico" }, "Sonrisas Pro") : h("span", { class: "chip-plan chip-" + planDe(s) }, planDe(s) === "prueba" ? "Prueba" : EU.planes.nombres[planDe(s)]);
  const tiempoPago = (p) => { const n = Number(p.meses) || 1; return p.ciclo === "anual" || n === 12 ? "1 año" : n + (n === 1 ? " mes" : " meses"); };
  const extrasTxt = (n) => (Number(n) > 0 ? " + " + n + (Number(n) === 1 ? " página adicional" : " páginas adicionales") : "");
  // pais: el del negocio (contenido.negocio.pais); las páginas de antes de los países no lo tienen: Venezuela
  const SEL_SITIOS = "select=id,slug,nombre,plantilla,estado,dominio,creado,actualizado,dueno,principal,pais:contenido->negocio->>pais&order=creado.desc";
  // Con el logo y las fotos propias (para «Sin editar»); si la base aún no tiene eu_fotos_propias, sin ellos
  const SEL_SITIOS_MAS = SEL_SITIOS.replace("&order=", ",logo:contenido->negocio->>logo,fotos:eu_fotos_propias&order=");
  const leerSitios = () => api.select("eu_sitios", SEL_SITIOS_MAS).catch(() => api.select("eu_sitios", SEL_SITIOS));
  /* Cuánto editó el cliente su página: «nada» (no la tocó desde que se registró), «poco» (la tocó, pero sin
     logo ni fotos propias) o «editada». Y hace cuántos días fue el último cambio. */
  function edicionDe(s) {
    const creado = new Date(s.creado).getTime(), cambio = new Date(s.actualizado || s.creado).getTime();
    const dias = Math.max(0, Math.floor((Date.now() - cambio) / 864e5));
    if (!("fotos" in s)) return { nivel: "", dias };
    const tocada = cambio - creado > 3 * 60000;
    return { nivel: !tocada ? "nada" : !s.logo && !(Number(s.fotos) > 0) ? "poco" : "editada", dias, fotos: Number(s.fotos) || 0 };
  }
  const sinEditar = (s) => ["nada", "poco"].includes(edicionDe(s).nivel);
  // Abandonada: más de 7 días sin cambios y no es un cliente al día pagando (en prueba, vencida o suspendida)
  const abandonada = (s) => edicionDe(s).dias >= 7 && (planDe(s) === "prueba" || ["vencida", "suspendida"].includes(estadoDe(s).id));
  /* Actividad de la cuenta (todas sus páginas): última vez que el dueño abrió el panel, último cambio
     guardado y visitas de hoy, 7 días y en total. Las fechas «de hoy» son las de Venezuela. */
  const diaVE = (x) => new Date(x).toLocaleDateString("en-CA", { timeZone: "America/Caracas" });
  const esHoy = (x) => !!x && diaVE(x) === diaVE(Date.now());
  function actividadDe(s) {
    const todas = [s, ...paginasDe(s)], a = todas.map((x) => D.actividad[x.id] || {});
    const suma = (k) => a.reduce((n, x) => n + (Number(x[k]) || 0), 0);
    const ultimo = (lista) => lista.filter(Boolean).sort().pop() || null;
    return { panel: ultimo(a.map((x) => x.ultimo_panel)), cambio: ultimo(todas.map((x) => x.actualizado || x.creado)),
      hoy: suma("visitas_hoy"), semana: suma("visitas_7"), total: suma("visitas_total"), hay: a.some((x) => x.sitio_id) };
  }
  // «hace 5 minutos», «hace 3 horas», «ayer a las 4:20 p. m.», «hace 6 días»
  function haceRato(x) {
    if (!x) return "nunca";
    const min = Math.max(0, Math.round((Date.now() - Date.parse(x)) / 60000));
    if (min < 1) return "ahora mismo";
    if (min < 60) return "hace " + min + (min === 1 ? " minuto" : " minutos");
    const hora = new Date(x).toLocaleTimeString("es-VE", { timeZone: "America/Caracas", hour: "numeric", minute: "2-digit" });
    if (esHoy(x)) return "hoy a las " + hora;
    if (diaVE(Date.parse(x) + 864e5) === diaVE(Date.now())) return "ayer a las " + hora;
    const d = Math.max(2, Math.round((Date.now() - Date.parse(x)) / 864e5));
    return "hace " + d + " días";
  }
  const entroHoy = (s) => esHoy(actividadDe(s).panel);
  const editoHoy = (s) => esHoy(actividadDe(s).cambio);
  const visitasTxt = (n) => new Intl.NumberFormat("es-VE").format(n) + (n === 1 ? " visita" : " visitas");
  const haceDias = (d) => (d === 0 ? "hoy" : d === 1 ? "ayer" : "hace " + d + " días");
  const paisDe = (s) => K.pais(principalDe(s).pais || "VE");
  const enlaceSitio = (s) => EU.enlaceNegocio(s.slug, s.dominio);
  const enlacePanel = (s) => location.origin + "/panel/?u=" + encodeURIComponent(s.slug);
  const telWa = (t) => { let d = EU.soloNumeros(t); if (d.length === 11 && d.startsWith("0")) d = "58" + d.slice(1); return d; };
  const wa = (tel, texto) => "https://wa.me/" + telWa(tel) + "?text=" + encodeURIComponent(texto);
  const montoTxt = (p) => (p.moneda === "VES" ? "Bs " + EU.fmtBs.format(p.monto) : EU.usd(p.monto));
  const pendientes = () => D.pagos.filter((p) => p.estado === "pendiente");
  const RESERVADOS = ["admin", "panel", "registro", "planes", "www", "app", "api", "core", "img", "sql", "tools", "eudigital", "eu-digital",
    "soporte", "ayuda", "demo", "prueba", "test", "login", "entrar", "pizzeria", "arepera", "burgers", "delicias", "sushi", "boutique", "licoreria", "consultorio", "barberia", "lavadoras", "bodegon", "farmacia", "panaderia", "maquillaje", "unas", "salon", "restaurante", "repuestos", "tecnologia", "detodito", "motos", "agropecuaria", "helados", "producto", "neon", "viajes", "lavanderia", "personalizados", "t"];
  const sumarDias = (iso, n) => new Date(Date.parse(iso + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const OP_PLAN = [{ id: "basico", nombre: "Básico" }, { id: "premium", nombre: "Pro" }];
  const OP_CICLO = [{ id: "mensual", nombre: "Por mes" }, { id: "anual", nombre: "Por año" }];
  function cargando(t) { app.replaceChildren(h("div", { class: "cargando-pantalla" }, h("p", {}, h("span", { class: "punto-carga" }), t || "Cargando"))); }
  function irA(seccion, filtro) { D.seccion = seccion; if (filtro) D.filtro = filtro; pintarNav(); pintarSeccion(); scrollTo({ top: 0 }); }

  /* ---------- Entrada ---------- */
  function pantallaEntrada(mensaje) {
    document.title = "Tiendo: entrar";
    const usuario = h("input", { class: "entrada", id: "usuario", type: "text", autocomplete: "username", autocapitalize: "none", spellcheck: false, value: C.usuarioAdmin || "" });
    const clave = h("input", { class: "entrada", id: "clave", type: "password", autocomplete: "current-password" });
    const error = h("p", { class: "banda rojo", role: "alert", hidden: !mensaje }, mensaje || "");
    const boton = h("button", { class: "btn btn-ancho", type: "submit" }, "Entrar");
    const form = h("form", { class: "hoja entrada-hoja", novalidate: true },
      h("div", { class: "marca-eu" }, h("img", { src: "/img/favicon.svg", alt: "" }), C.marca || "Tiendo"),
      h("div", { class: "hoja-cab" }, h("h1", {}, "Panel de administración"), h("p", {}, "Solo para Tiendo. La sesión se cierra al cerrar esta pestaña.")),
      h("div", { class: "campos" },
        h("div", { class: "campo" }, h("label", { for: "usuario" }, "Usuario"), usuario),
        h("div", { class: "campo" }, h("label", { for: "clave" }, "Contraseña"), clave)),
      error, boton);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      boton.disabled = true; boton.textContent = "Entrando";
      try { await api.entrar(usuario.value.trim(), clave.value); await cargar(); }
      catch (err) { error.textContent = err.status === 400 ? "El usuario o la contraseña no son correctos." : err.message; error.hidden = false; boton.disabled = false; boton.textContent = "Entrar"; }
    });
    app.replaceChildren(h("main", { class: "entrada-pantalla" }, form));
    (usuario.value ? clave : usuario).focus();
  }

  async function salir() { await api.salir(); pantallaEntrada(); }

  /* ---------- Datos ---------- */
  /* Los comprobantes de pago (capturas y PDF) ocupan espacio en Supabase y no se vuelven a mirar.
     Una vez al día, al abrir el panel, se borran los de pagos ya revisados con más de 6 meses.
     El pago queda en el historial, solo sin la captura. */
  async function limpiarComprobantes() {
    try {
      const hoy = new Date().toISOString().slice(0, 10);
      if (localStorage.getItem("eu:limpieza-comprobantes") === hoy) return;
      const limite = new Date(Date.now() - 183 * 86400000).toISOString();
      const viejos = (await api.select("eu_pagos", "select=id,comprobante&comprobante=not.is.null&estado=neq.pendiente&creado=lt." + encodeURIComponent(limite) + "&limit=200")) || [];
      if (viejos.length) {
        await api.borrarArchivos("eu-pagos", viejos.map((p) => p.comprobante));
        await api.actualizar("eu_pagos", "id=in.(" + viejos.map((p) => p.id).join(",") + ")", { comprobante: null });
        viejos.forEach((v) => { const p = D.pagos.find((x) => x.id === v.id); if (p) p.comprobante = null; });
      }
      localStorage.setItem("eu:limpieza-comprobantes", hoy);
    } catch (_) { /* no es grave: se intenta la próxima vez */ }
  }

  async function cargar() {
    cargando("Abriendo el panel");
    try {
      const esAdmin = await api.rpc("eu_es_admin", {});
      if (esAdmin !== true) { await api.salir(); return pantallaEntrada("Esta cuenta no es de Tiendo. Los clientes entran por /panel."); }
      const [sitios, cuentas, pagos, notas, ajustes] = await Promise.all([
        leerSitios(),
        api.select("eu_cuentas", "select=*"),
        api.select("eu_pagos", "select=*&order=creado.desc&limit=500"),
        api.select("eu_notas", "select=*"),
        api.select("eu_ajustes", "select=*&id=eq.eu"),
      ]);
      D.sitios = sitios || [];
      D.cuentas = Object.fromEntries((cuentas || []).map((c) => [c.sitio_id, c]));
      D.pagos = pagos || [];
      D.notas = Object.fromEntries((notas || []).map((n) => [n.sitio_id, n]));
      // Creadores y comisiones (si la tabla todavía no existe, la sección sale vacía)
      try {
        const [cr, co] = await Promise.all([api.select("eu_creadores", "select=*&order=creado.desc"), api.select("eu_comisiones", "select=*&order=creado.desc&limit=1000")]);
        D.creadores = cr || []; D.comisiones = co || [];
      } catch (_) { D.creadores = []; D.comisiones = []; }
      // Fallas anotadas solas por core/fallas.js (si la tabla todavía no existe, la sección sale vacía)
      // Última entrada al panel y visitas de cada página (si la función todavía no existe, no salen)
      try { D.actividad = Object.fromEntries(((await api.rpc("eu_admin_actividad", {})) || []).map((a) => [a.sitio_id, a])); } catch (_) { D.actividad = {}; }
      try { D.fallas = (await api.select("eu_fallas", "select=*&order=ultima.desc&limit=300")) || []; } catch (_) { D.fallas = []; }
      D.ajustes = (ajustes && ajustes[0] && ajustes[0].datos) || {};
      if (D.nov) D.nov.t = 0; // «Actualizar» también vuelve a pedir quién leyó las novedades
      await revisarAvisos();
      if (location.hash === "#pagos") { D.seccion = "pagos"; history.replaceState(null, "", location.pathname + location.search); }
      if (location.hash === "#novedades") { D.seccion = "novedades"; history.replaceState(null, "", location.pathname + location.search); }
      if (location.hash === "#clientes") { D.seccion = "clientes"; D.filtro = "prueba"; history.replaceState(null, "", location.pathname + location.search); }
      pintar();
      limpiarComprobantes();
    } catch (err) {
      if (err.status === 401) { await api.salir(); return pantallaEntrada("Tu sesión venció. Vuelve a entrar."); }
      app.replaceChildren(h("main", { class: "entrada-pantalla" }, h("div", { class: "hoja entrada-hoja" },
        h("h1", {}, "No se pudo abrir el panel"), h("p", { class: "suave" }, err.message),
        h("div", { class: "acciones" }, h("button", { class: "btn", type: "button", onclick: cargar }, "Intentar de nuevo"), h("button", { class: "btn btn-sec", type: "button", onclick: salir }, "Salir")))));
    }
  }

  /* ---------- Estructura ---------- */
  const SECCIONES = [
    { id: "resumen", titulo: "Resumen" },
    { id: "pagos", titulo: "Pagos" },
    { id: "clientes", titulo: "Clientes" },
    { id: "nuevo", titulo: "Nuevo cliente" },
    { id: "novedades", titulo: "Novedades" },
    { id: "creadores", titulo: "Creadores" },
    { id: "plantillas", titulo: "Plantillas" },
    { id: "fallas", titulo: "Fallas" },
    { id: "ajustes", titulo: "Ajustes" },
  ];
  const fallasRecientes = () => (D.fallas || []).filter((f) => Date.now() - Date.parse(f.ultima) < 86400000);
  function pintar() {
    document.title = "Tiendo: administración";
    refs = { nav: h("div", { class: "adm-nav-in", role: "navigation", "aria-label": "Secciones" }), main: h("main", { class: "adm-main" }) };
    app.replaceChildren(
      h("div", { class: "adm-arriba" },
        h("header", { class: "adm-cab" }, h("div", { class: "marca-eu" }, h("img", { src: "/img/favicon.svg", alt: "" }), D.ajustes.marca || C.marca || "Tiendo"),
          h("div", { class: "acciones" }, h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: cargar }, "Actualizar"), h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: salir }, "Salir"))),
        h("nav", {}, refs.nav)),
      refs.main);
    pintarNav();
    pintarSeccion();
  }
  function pintarNav() {
    const n = pendientes().length;
    refs.nav.replaceChildren(...SECCIONES.map((s) => h("button", {
      type: "button", "aria-current": s.id === D.seccion ? "page" : null, onclick: () => irA(s.id),
    }, s.titulo, s.id === "pagos" && n ? h("span", { class: "cuenta", "aria-label": n + " por revisar" }, String(n)) : null,
      s.id === "creadores" && (comisionesPendientes().length + creadoresNuevos().length) ? h("span", { class: "cuenta", "aria-label": comisionesPendientes().length + " comisiones por pagar y " + creadoresNuevos().length + " afiliados nuevos" }, String(comisionesPendientes().length + creadoresNuevos().length)) : null,
      s.id === "fallas" && fallasRecientes().length ? h("span", { class: "cuenta", "aria-label": fallasRecientes().length + " fallas en las últimas 24 horas" }, String(fallasRecientes().length)) : null)));
  }
  // Lo que usa la sección Novedades (admin/novedades.js)
  const paraNovedades = () => ({ D, api, titulo, principales, paginasDe, cuentaDe, planDe, deSonrisas, plantillas, nombrePlantilla, enlacePanel, wa, sumarDias, recargarDatos, irA, repintar: pintarSeccion });
  function pintarSeccion() {
    const f = { resumen, pagos: seccionPagos, clientes, nuevo: nuevoCliente, novedades: () => EU.adminNovedades.pintar(paraNovedades()), creadores: seccionCreadores, plantillas: seccionPlantillas, fallas: seccionFallas, ajustes }[D.seccion] || resumen;
    refs.main.replaceChildren(...[].concat(f()));
  }
  const titulo = (t, sub, extra) => h("div", { class: "adm-titulo" }, h("div", {}, h("h1", {}, t), sub ? h("p", {}, sub) : null), extra || null);

  /* ---------- Resumen ---------- */
  function resumen() {
    const cuenta = { activa: 0, porvencer: 0, vencida: 0, suspendida: 0 };
    const cuentas = principales();
    cuentas.forEach((s) => { cuenta[estadoDe(s).id]++; });
    const enPrueba = cuentas.filter((s) => planDe(s) === "prueba" && s.estado === "activo").length;
    const mes = EU.hoyISO().slice(0, 7);
    const delMes = D.pagos.filter((p) => p.estado === "aprobado" && String(p.revisado || p.creado).slice(0, 7) === mes);
    const usd = delMes.filter((p) => p.moneda !== "VES").reduce((a, p) => a + Number(p.monto), 0);
    const ves = delMes.filter((p) => p.moneda === "VES").reduce((a, p) => a + Number(p.monto), 0);
    // Lo que entra al mes con los planes pagos activos (un plan anual cuenta como su doceava parte)
    const mensual = cuentas.filter((s) => s.estado === "activo" && planDe(s) !== "prueba").reduce((a, s) => a + precioDe(s) / (cicloDe(s) === "anual" ? 12 : 1), 0);
    const cifra = (n, t, tono, accion) => h(accion ? "button" : "div", { class: "cifra " + (tono || ""), type: accion ? "button" : null, onclick: accion || null }, h("b", {}, String(n)), h("span", {}, t));
    const proximas = cuentas.filter((s) => { const d = EU.diasHasta(cuentaDe(s).vence); return s.estado === "activo" && d != null && d <= 7 && !deSonrisas(s); })
      .sort((a, b) => String(cuentaDe(a).vence).localeCompare(String(cuentaDe(b).vence)));
    return [
      titulo("Resumen", "Hoy es " + EU.fecha(EU.hoyISO(), true) + "."),
      h("div", { class: "cifras" },
        cifra(pendientes().length, "Pagos por revisar", pendientes().length ? "ambar" : "", () => irA("pagos")),
        cifra(cuenta.activa + cuenta.porvencer, "Cuentas al día", "verde", () => irA("clientes", "activas")),
        cifra(enPrueba, "En prueba gratis", "", () => irA("clientes", "prueba")),
        cifra(cuenta.porvencer, "Vencen en 5 días", cuenta.porvencer ? "ambar" : "", () => irA("clientes", "porvencer")),
        cifra(cuenta.vencida, "Vencidas", cuenta.vencida ? "rojo" : "", () => irA("clientes", "vencidas")),
        cifra(cuenta.suspendida, "Suspendidas", "", () => irA("clientes", "suspendidas"))),
      ...[invitarAvisos()].filter(Boolean),
      actividadHoy(cuentas, cifra),
      h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Cobrado este mes"), h("p", {}, "Pagos aprobados desde el día 1.")),
        h("div", { class: "talon-fila", style: "display:flex;gap:24px;flex-wrap:wrap;align-items:flex-end" },
          h("div", {}, h("p", { class: "cifra-txt suave" }, "En dólares"), h("p", { class: "monto-grande", style: "font:800 32px/1 var(--titulos)" }, EU.usd(usd))),
          ves ? h("div", {}, h("p", { class: "suave" }, "En bolívares"), h("p", { style: "font:800 32px/1 var(--titulos)" }, "Bs " + EU.fmtBs.format(ves))) : null,
          h("div", {}, h("p", { class: "suave" }, "Lo que suman los planes pagos activos"), h("p", { style: "font:800 32px/1 var(--titulos)" }, EU.usd(mensual) + " al mes")))),
      h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Vencen esta semana"), h("p", {}, "Planes por renovar y pruebas gratis por terminar. Mándales un recordatorio por WhatsApp con un toque.")),
        proximas.length ? h("div", { class: "fichas" }, proximas.map(ficha)) : h("p", { class: "suave" }, "Ninguna cuenta vence en los próximos 7 días.")),
      avisoFallas(),
      porActivar(cuentas),
      registrosNuevos(cuentas),
    ];
  }

  // Lo que se movió hoy: quién entró a su panel, quién cambió su página y cuánta gente abrió las páginas
  function actividadHoy(cuentas, cifra) {
    if (!Object.keys(D.actividad).length) return null;
    const entraron = cuentas.filter(entroHoy), editaron = cuentas.filter(editoHoy);
    const visitas = cuentas.reduce((n, s) => n + actividadDe(s).hoy, 0);
    const movidas = cuentas.filter((s) => entroHoy(s) || editoHoy(s))
      .sort((a, b) => String([actividadDe(b).panel, actividadDe(b).cambio].sort().pop()).localeCompare(String([actividadDe(a).panel, actividadDe(a).cambio].sort().pop())));
    const top = cuentas.filter((s) => actividadDe(s).hoy).sort((a, b) => actividadDe(b).hoy - actividadDe(a).hoy).slice(0, 5);
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Actividad de hoy"), h("p", {}, "Quién entró a su panel, quién cambió su página y cuánta gente abrió las páginas hoy (hora de Venezuela).")),
      h("div", { class: "cifras" },
        cifra(entraron.length, "Entraron al panel", entraron.length ? "verde" : "", () => irA("clientes", "entraronhoy")),
        cifra(editaron.length, "Cambiaron su página", editaron.length ? "verde" : ""),
        cifra(new Intl.NumberFormat("es-VE").format(visitas), "Visitas a todas las páginas", "", () => irA("clientes", "visitas"))),
      top.length ? h("p", { class: "suave", style: "margin-top:12px" }, "Más visitadas hoy: " + top.map((s) => s.nombre + " (" + actividadDe(s).hoy + ")").join(", ") + ".") : null,
      movidas.length ? h("div", { class: "fichas", style: "margin-top:12px" }, movidas.map(ficha)) : h("p", { class: "suave", style: "margin-top:12px" }, "Hoy nadie ha entrado a su panel todavía."));
  }

  // Se registraron hace 1 a 10 días y nunca guardaron un cambio: la página sigue con el menú de muestra.
  // Es donde más clientes se pierden; un mensaje a tiempo (o «te la armamos») los recupera.
  function porActivar(cuentas) {
    const ahora = Date.now();
    const lista = cuentas.filter((s) => {
      const c = cuentaDe(s), creado = Date.parse(s.creado), tocado = Date.parse(s.actualizado || s.creado);
      return c.origen === "registro" && planDe(s) === "prueba" && !s.principal && c.telefono &&
        ahora - creado > 86400000 && ahora - creado < 10 * 86400000 && tocado - creado < 15 * 60000;
    }).sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
    if (!lista.length) return null;
    const marca = D.ajustes.marca || C.marca || "Tiendo";
    const mensaje = (s) => "Hola" + (cuentaDe(s).contacto ? " " + cuentaDe(s).contacto : "") + ", te escribimos de " + marca + ". Vimos que creaste la página de " + s.nombre +
      " pero todavía tiene el menú de muestra. ¿Te ayudamos a montarla? Si nos mandas una foto de tu menú o lista de precios, tu logo y unas fotos, te la dejamos lista para compartir. Tu panel: " + enlacePanel(s);
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Por activar (" + lista.length + ")"),
        h("p", {}, "Se registraron hace más de un día y no han cambiado nada de su página. Escríbeles: un empujón a tiempo es la diferencia entre un cliente y una prueba perdida.")),
      h("div", { class: "lista-activar" }, lista.slice(0, 12).map((s) => {
        const dias = Math.floor((ahora - Date.parse(s.creado)) / 86400000);
        return h("div", { class: "fila-activar" },
          h("span", {}, h("b", {}, s.nombre), h("br"), h("span", { class: "suave" }, nombrePlantilla(s.plantilla) + " · hace " + dias + (dias === 1 ? " día" : " días") + (cuentaDe(s).campana ? " · " + cuentaDe(s).campana : ""))),
          h("a", { class: "btn btn-verde btn-chico", href: wa(cuentaDe(s).telefono, mensaje(s)), target: "_blank", rel: "noopener" }, "Escribirle"));
      })));
  }

  // Los que se registraron solos en las últimas dos semanas: para escribirles mientras prueban
  function registrosNuevos(cuentas) {
    const desde = sumarDias(EU.hoyISO(), -14);
    const nuevos = cuentas.filter((s) => cuentaDe(s).origen === "registro" && String(s.creado).slice(0, 10) >= desde)
      .sort((a, b) => String(b.creado).localeCompare(String(a.creado))).slice(0, 8);
    const pl = PL();
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Registros nuevos"),
        h("p", {}, pl.registroAbierto ? "Los que crearon su página solos en las últimas dos semanas. Escríbeles mientras prueban." : "El registro está cerrado. Lo abres en Ajustes > Planes y precios.")),
      nuevos.length ? h("div", { class: "fichas" }, nuevos.map(ficha)) : h("p", { class: "suave" }, "Nadie se ha registrado en las últimas dos semanas."),
      deDondeVienen(cuentas));
  }

  // Registros de los últimos 30 días según el enlace por el que llegaron (?origen=… o anuncios) y su país
  function deDondeVienen(cuentas) {
    const desde = sumarDias(EU.hoyISO(), -30);
    const recientes = cuentas.filter((s) => cuentaDe(s).origen === "registro" && String(s.creado).slice(0, 10) >= desde);
    if (!recientes.length) return null;
    const tabla = (titulo, columna, clave) => {
      const grupos = new Map();
      recientes.forEach((s) => {
        const k = clave(s);
        const g = grupos.get(k) || { n: 0, pagan: 0 };
        g.n++; if (planDe(s) !== "prueba") g.pagan++;
        grupos.set(k, g);
      });
      return h("div", { class: "campanas" },
        h("h3", {}, titulo),
        h("table", { class: "tabla" },
          h("thead", {}, h("tr", {}, h("th", {}, columna), h("th", {}, "Se registraron"), h("th", {}, "Ya pagan"))),
          h("tbody", {}, [...grupos].sort((a, b) => b[1].n - a[1].n).map(([k, g]) => h("tr", {}, h("td", {}, k), h("td", {}, String(g.n)), h("td", {}, String(g.pagan)))))));
    };
    return h("div", {},
      tabla("¿De dónde vienen? (últimos 30 días)", "Origen", (s) => cuentaDe(s).campana || "directo (sin enlace marcado)"),
      tabla("¿De qué país? (últimos 30 días)", "País", (s) => paisDe(s).bandera + " " + paisDe(s).nombre));
  }

  function recordatorio(s) {
    const c = cuentaDe(s);
    const saludo = "Hola" + (c.contacto ? " " + c.contacto : "") + ", te escribimos de " + (D.ajustes.marca || C.marca || "Tiendo") + ". ";
    if (planDe(s) === "prueba") {
      const pl = PL();
      return saludo + "La prueba gratis de tu página " + s.nombre + (c.vence ? (EU.diasHasta(c.vence) < 0 ? " terminó el " : " termina el ") + EU.fecha(c.vence) : " está por terminar") + ". " +
        "Para que siga en línea elige tu plan: Básico por " + EU.planes.dinero(EU.planes.precio(pl, "basico", "mensual")) + " al mes o Pro por " + EU.planes.dinero(EU.planes.precio(pl, "premium", "mensual")) + " al mes. " +
        "Lo eliges y reportas el pago en tu panel: " + enlacePanel(s);
    }
    return saludo + "El plan " + EU.planes.nombres[planDe(s)] + " de tu página " + s.nombre + (c.vence ? " vence el " + EU.fecha(c.vence) : " está por vencer") + ". " +
      "El pago es de " + EU.usd(precioDe(s)) + (cicloDe(s) === "anual" ? " por el año" : " por el mes") + ". Cuando pagues, repórtalo en tu panel: " + enlacePanel(s);
  }

  /* ---------- Fichas de clientes ---------- */
  function ficha(s) {
    const est = estadoDe(s), c = cuentaDe(s), extra = paginasDe(s).length;
    const prueba = planDe(s) === "prueba", ed = edicionDe(s);
    const selloEd = ed.nivel === "nada" ? h("span", { class: "sello rojo", title: "No ha cambiado nada desde que se registró" }, "Sin tocar")
      : ed.nivel === "poco" ? h("span", { class: "sello ambar", title: "La editó un poco, pero no tiene logo ni fotos propias" }, "Poco editada") : null;
    return h("button", { class: "ficha", type: "button", onclick: () => abrirCliente(s) },
      h("span", {}, h("b", {}, s.nombre), h("br"), h("span", { class: "suave" }, paisDe(s).bandera + " " + s.slug + ", " + nombrePlantilla(s.plantilla) + (extra ? " y " + extra + (extra === 1 ? " página más" : " páginas más") : ""))),
      h("span", { class: "sello " + est.tono }, est.sello),
      h("span", { class: "suave", style: "grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap" }, selloPlan(s),
        selloEd,
        c.idioma && c.idioma !== "es" ? h("span", { class: "sello azul", title: "Idioma que eligió al registrarse" }, "🌐 " + ({ en: "Inglés", pt: "Portugués", it: "Italiano" }[c.idioma] || c.idioma)) : null,
        (c.vence ? (prueba ? "Prueba hasta el " : "Fecha de corte: ") + EU.fecha(c.vence, true) : "Sin fecha de corte") + (prueba ? "." : deSonrisas(s) ? ". Se paga en Sonrisas." : ". " + EU.usd(precioDe(s)) + (cicloDe(s) === "anual" ? " al año." : " al mes.")) + (actividadDe(s).hay ? "" : " Último cambio: " + haceDias(ed.dias) + ".")),
      lineaActividad(s));
  }
  function lineaActividad(s) {
    const a = actividadDe(s);
    if (!a.hay) return null;
    return h("span", { class: "actividad-adm" },
      h("span", {}, "Entró al panel: ", h("b", { class: esHoy(a.panel) ? "hoy" : null }, haceRato(a.panel))),
      h("span", {}, "Último cambio: ", h("b", { class: esHoy(a.cambio) ? "hoy" : null }, haceRato(a.cambio))),
      h("span", {}, "Visitas: ", h("b", {}, a.hoy + " hoy"), ", " + a.semana + " en 7 días, " + visitasTxt(a.total) + " en total"));
  }

  function clientes() {
    const FILTROS = [["todos", "Todos"], ["activas", "Al día"], ["prueba", "En prueba"], ["porvencer", "Por vencer"], ["vencidas", "Vencidas"], ["suspendidas", "Suspendidas"],
      ["sineditar", "Sin editar (" + principales().filter(sinEditar).length + ")"], ["abandonadas", "Abandonadas (" + principales().filter(abandonada).length + ")"],
      ["entraronhoy", "Entraron hoy (" + principales().filter(entroHoy).length + ")"], ["visitas", "Más visitas"]];
    const AYUDA = { sineditar: "No han cambiado nada desde que se registraron, o la tocaron un poco pero sin logo ni fotos propias. Escríbeles para ayudarlos a armarla.",
      abandonadas: "En prueba, vencidas o suspendidas, y sin ningún cambio en más de 7 días. Las que llevan más tiempo salen primero.",
      entraronhoy: "Abrieron su panel hoy (hora de Venezuela). La que entró más recién sale primero.",
      visitas: "Las páginas que más gente abre, en total. Una visita es una persona por día; las del dueño no cuentan. Se cuentan desde el 25 de noviembre de 2026." };
    const ayuda = h("p", { class: "suave", style: "margin:0" });
    const buscar = h("input", { class: "entrada", type: "search", placeholder: "Buscar por nombre, usuario o teléfono", value: D.buscar, "aria-label": "Buscar clientes" });
    const lista = h("div", { class: "fichas" });
    const chips = h("div", { class: "chips", role: "group", "aria-label": "Filtrar" });
    const pintarLista = () => {
      const q = D.buscar.trim().toLowerCase();
      const ok = principales().filter((s) => {
        const est = estadoDe(s).id;
        const f = D.filtro;
        if (f === "prueba" && planDe(s) !== "prueba") return false;
        if (f === "activas" && !(est === "activa" || est === "porvencer")) return false;
        if (f === "porvencer" && est !== "porvencer") return false;
        if (f === "vencidas" && est !== "vencida") return false;
        if (f === "suspendidas" && est !== "suspendida") return false;
        if (f === "sineditar" && !sinEditar(s)) return false;
        if (f === "abandonadas" && !abandonada(s)) return false;
        if (f === "entraronhoy" && !entroHoy(s)) return false;
        if (f === "visitas" && !actividadDe(s).total) return false;
        if (!q) return true;
        const c = cuentaDe(s);
        return [s.nombre, s.slug, s.dominio, c.contacto, c.telefono, ...paginasDe(s).flatMap((x) => [x.nombre, x.slug, x.dominio])].filter(Boolean).join(" ").toLowerCase().includes(q);
      });
      if (D.filtro === "abandonadas") ok.sort((a, b) => edicionDe(b).dias - edicionDe(a).dias);
      if (D.filtro === "entraronhoy") ok.sort((a, b) => String(actividadDe(b).panel).localeCompare(String(actividadDe(a).panel)));
      if (D.filtro === "visitas") ok.sort((a, b) => actividadDe(b).total - actividadDe(a).total || actividadDe(b).hoy - actividadDe(a).hoy);
      ayuda.textContent = AYUDA[D.filtro] || ""; ayuda.hidden = !AYUDA[D.filtro];
      lista.replaceChildren(...(ok.length ? ok.map(ficha) : [h("p", { class: "vacio-adm", style: "grid-column:1/-1" }, D.sitios.length ? "Ningún cliente coincide." : "Todavía no tienes clientes. Crea el primero en Nuevo cliente o comparte tu enlace de registro.")]));
      chips.querySelectorAll(".chip").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.f === D.filtro)));
    };
    FILTROS.forEach(([id, t]) => chips.append(h("button", { class: "chip", type: "button", "data-f": id, onclick: () => { D.filtro = id; pintarLista(); } }, t)));
    buscar.addEventListener("input", () => { D.buscar = buscar.value; pintarLista(); });
    pintarLista();
    const nC = principales().length, nP = D.sitios.length;
    return [titulo("Clientes", nC + (nC === 1 ? " cuenta" : " cuentas") + (nP > nC ? " con " + nP + " páginas" : "") + " en total.", h("button", { class: "btn", type: "button", onclick: () => irA("nuevo") }, "Nuevo cliente")),
      h("div", { class: "filtros" }, buscar, chips), ayuda, lista];
  }

  /* ---------- Pagos ---------- */
  function seccionPagos() {
    const pend = pendientes();
    const historial = D.pagos.filter((p) => p.estado !== "pendiente").slice(0, 60);
    return [
      titulo("Pagos", pend.length ? "Revisa la referencia en tu banco antes de aprobar." : "No hay pagos esperando revisión."),
      pend.length ? h("div", { class: "recibos" }, pend.map(reciboPendiente)) : h("p", { class: "vacio-adm" }, "Todo revisado. Cuando un cliente reporte un pago, aparece aquí."),
      h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Historial"), h("p", {}, "Los últimos pagos revisados.")),
        historial.length ? h("div", {}, historial.map((p) => lineaPago(p))) : h("p", { class: "suave" }, "Todavía no hay pagos revisados.")),
    ];
  }
  function lineaPago(p, conCliente = true) {
    const s = sitioDe(p.sitio_id);
    const sello = { aprobado: ["Pagado", "verde"], rechazado: ["Rechazado", "rojo"], pendiente: ["En revisión", "ambar"] }[p.estado] || [p.estado, "gris"];
    return h("div", { class: "dato", style: "align-items:flex-start" },
      h("div", { style: "flex:1;min-width:0" },
        h("b", { class: "num" }, montoTxt(p) + " por " + (p.plan ? "plan " + (EU.planes.nombres[p.plan] || p.plan) + extrasTxt(p.extras) + ", " : "") + tiempoPago(p)),
        h("p", { class: "suave chico" }, [conCliente && s ? s.nombre : "", p.metodo, p.referencia ? "Ref. " + p.referencia : "", EU.fechaHora(p.creado)].filter(Boolean).join(", ")),
        p.respuesta ? h("p", { class: "chico", style: "color:var(--rojo);font-weight:700" }, "Motivo: " + p.respuesta) : null),
      h("span", { class: "sello " + sello[1] }, sello[0]));
  }
  function reciboPendiente(p) {
    const s = sitioDe(p.sitio_id);
    const c = s ? cuentaDe(s) : {};
    // Lo que el cliente dijo que paga; se puede corregir antes de aprobar
    const actual = s ? planDe(s) : "basico";
    const meses = { m: String(p.meses || 1), plan: p.plan || (actual === "premium" ? "premium" : "basico"), ciclo: p.ciclo || (Number(p.meses) >= 12 ? "anual" : "mensual"), extras: String(Number(p.extras) || 0) };
    const nExtras = () => (meses.plan === "premium" ? Number(meses.extras) || 0 : 0);
    const pl = PL();
    const debe = h("p", { class: "suave chico" });
    const pintarDebe = () => {
      const total = meses.ciclo === "anual" ? EU.planes.precio(pl, meses.plan, "anual") + nExtras() * EU.planes.precio(pl, "extra", "anual")
        : (EU.planes.precio(pl, meses.plan, "mensual") + nExtras() * EU.planes.precio(pl, "extra", "mensual")) * (Number(meses.m) || 1);
      debe.textContent = (nExtras() ? "Con " + nExtras() + (nExtras() === 1 ? " página adicional, el plan cuesta " : " páginas adicionales, el plan cuesta ") : "Ese plan cuesta ") + EU.usd(total) + (meses.ciclo === "anual" ? " por el año." : " por " + meses.m + (meses.m === "1" ? " mes." : " meses.")) +
        (s && meses.plan === "basico" && paginasDe(s).length ? " Al pasar a Básico se pausan sus páginas adicionales." : "");
    };
    const ed = EU.crearEditor({ raiz: () => meses, alCambiar: pintarDebe });
    const selMeses = h("div", { class: "campos" },
      h("div", { class: "dos-col" },
        ed.campo({ tipo: "selector", ruta: "plan", etiqueta: "Plan", opciones: [{ id: "basico", nombre: "Básico" }, { id: "premium", nombre: "Pro" }] }),
        ed.campo({ tipo: "selector", ruta: "ciclo", etiqueta: "Paga", opciones: [{ id: "mensual", nombre: "Mes a mes" }, { id: "anual", nombre: "Un año" }] })),
      ed.campo({ tipo: "selector", ruta: "m", etiqueta: "Meses que se suman", lista: true, si: { ruta: "ciclo", igual: "mensual" }, opciones: Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1), nombre: i + 1 + (i ? " meses" : " mes") })) }),
      ed.campo({ tipo: "selector", ruta: "extras", etiqueta: "Páginas adicionales", lista: true, si: { ruta: "plan", igual: "premium" }, ayuda: "Además de las " + pl.maxPaginas + " del Pro. Al aprobar, la cuenta queda con esta cantidad.",
        opciones: Array.from({ length: 11 }, (_, i) => ({ id: String(i), nombre: i ? i + (i === 1 ? " página" : " páginas") : "Ninguna" })) }),
      debe);
    pintarDebe();
    const selloPos = h("span", { class: "sello-pos" }, h("span", { class: "sello ambar" }, "En revisión"));
    const acciones = h("div", { class: "acciones" });
    const tarjeta = h("article", { class: "recibo-pago" },
      selloPos,
      h("p", { class: "monto" }, montoTxt(p)),
      h("p", { class: "quien" }, s ? s.nombre : "Página eliminada"),
      p.plan ? h("p", { class: "chico", style: "font-weight:700" }, "Dice que paga: plan " + (EU.planes.nombres[p.plan] || p.plan) + extrasTxt(p.extras) + ", " + tiempoPago(p) + ".") : null,
      h("p", { class: "suave chico" }, [p.metodo, p.referencia ? "Ref. " + p.referencia : "Sin referencia", "Reportado el " + EU.fechaHora(p.creado)].join(". ")),
      s ? h("p", { class: "suave chico" }, "Hoy tiene: " + planTxt(s) + ". " + (c.vence ? (actual === "prueba" ? "La prueba termina el " : "Fecha de corte actual: ") + EU.fecha(c.vence, true) + "." : "")) : null,
      p.nota ? h("p", { class: "nota" }, "Nota del cliente: " + p.nota) : null,
      p.codigo ? h("p", { class: "chico", style: "font-weight:700;color:var(--verde)" }, "Usó el código de creador " + p.codigo + ": descuento de " + EU.usd(p.descuento) + ". Al aprobar se genera la comisión del creador.") : (s && cuentaDe(s).creador_codigo ? h("p", { class: "chico", style: "font-weight:700;color:var(--verde)" }, "Llegó con el código " + cuentaDe(s).creador_codigo + ". Al aprobar se genera la comisión del creador.") : null),
      p.comprobante ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => verComprobante(p) }, "Ver comprobante") : h("p", { class: "suave chico" }, "Sin comprobante."),
      selMeses, acciones);
    const aprobar = h("button", { class: "btn btn-verde", type: "button" }, "Aprobar");
    const rechazar = h("button", { class: "btn btn-peligro", type: "button" }, "Rechazar");
    aprobar.addEventListener("click", async () => {
      aprobar.disabled = rechazar.disabled = true; aprobar.textContent = "Aprobando";
      try {
        const nMeses = meses.ciclo === "anual" ? 12 : Number(meses.m) || p.meses;
        const vence = await api.rpc("eu_admin_aprobar_pago", { p_pago: p.id, p_meses: nMeses, p_plan: meses.plan, p_ciclo: meses.ciclo, p_extras: nExtras() });
        api.select("eu_comisiones", "select=*&order=creado.desc&limit=1000").then((co) => { D.comisiones = co || D.comisiones; pintarNav(); }, () => {});
        p.estado = "aprobado"; p.meses = nMeses; p.plan = meses.plan; p.ciclo = meses.ciclo; p.revisado = new Date().toISOString();
        if (s) {
          D.cuentas[s.id] = Object.assign(D.cuentas[s.id] || { sitio_id: s.id }, { vence, plan: meses.plan, ciclo: meses.ciclo, paginas_extra: nExtras() });
          s.estado = "activo";
          paginasDe(s).forEach((x) => { x.estado = meses.plan === "premium" ? "activo" : "suspendido"; });
        }
        selloPos.replaceChildren(h("span", { class: "sello grande verde golpe" }, "Pagado"));
        selMeses.hidden = true;
        acciones.replaceChildren(...[h("p", { class: "banda verde", style: "width:100%" }, "Aprobado: plan " + EU.planes.nombres[meses.plan] + ". Nueva fecha de corte: " + EU.fecha(vence, true) + "."),
          s && c.telefono ? h("a", { class: "btn btn-sec btn-chico", href: wa(c.telefono, "Hola" + (c.contacto ? " " + c.contacto : "") + ", recibimos tu pago. Tu página " + s.nombre + " queda con el plan " + EU.planes.nombres[meses.plan] + " hasta el " + EU.fecha(vence, true) + ". ¡Gracias!"), target: "_blank", rel: "noopener" }, "Avisarle por WhatsApp") : null].filter((n) => n != null));
        pintarNav();
      } catch (err) { EU.aviso(err.message, true); aprobar.disabled = rechazar.disabled = false; aprobar.textContent = "Aprobar"; }
    });
    rechazar.addEventListener("click", () => {
      const d = { motivo: "" };
      const ed2 = EU.crearEditor({ raiz: () => d });
      EU.modal({
        titulo: "Rechazar pago",
        construir: (m) => {
          m.cuerpo.append(h("p", {}, "El cliente ve el motivo en su panel."), ed2.campo({ tipo: "area", ruta: "motivo", etiqueta: "Motivo", max: 300, placeholder: "Ej: No encontramos la referencia en el banco." }));
          const ok = h("button", { class: "btn btn-peligro lleno", type: "button" }, "Rechazar pago");
          ok.addEventListener("click", async () => {
            ok.disabled = true;
            try {
              await api.rpc("eu_admin_rechazar_pago", { p_pago: p.id, p_respuesta: d.motivo.trim() || null });
              p.estado = "rechazado"; p.respuesta = d.motivo.trim() || null;
              selloPos.replaceChildren(h("span", { class: "sello grande rojo golpe" }, "Rechazado"));
              selMeses.hidden = true;
              acciones.replaceChildren(h("p", { class: "banda rojo", style: "width:100%" }, "Rechazado." + (p.respuesta ? " Motivo: " + p.respuesta : "")));
              pintarNav(); m.cerrar();
            } catch (err) { EU.aviso(err.message, true); ok.disabled = false; }
          });
          m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: () => m.cerrar() }, "Cancelar"), ok);
        },
      });
    });
    acciones.append(aprobar, rechazar);
    return tarjeta;
  }
  async function verComprobante(p) {
    const m = EU.modal({ titulo: "Comprobante", ancho: true, construir: (x) => x.cuerpo.append(h("p", { class: "suave" }, "Cargando comprobante")) });
    try {
      const blob = await api.descargar("eu-pagos", p.comprobante);
      const url = URL.createObjectURL(blob);
      m.d.addEventListener("close", () => URL.revokeObjectURL(url));
      m.cuerpo.replaceChildren(
        /^image\//.test(blob.type) ? h("img", { class: "comprobante", src: url, alt: "Comprobante de pago" }) : h("p", {}, "Es un PDF."),
        h("a", { class: "btn btn-sec", href: url, target: "_blank", rel: "noopener", download: p.comprobante.split("/").pop() }, "Abrir o descargar"));
    } catch (err) { m.cuerpo.replaceChildren(h("p", { class: "banda rojo" }, err.message)); }
  }

  /* ---------- Detalle de un cliente ---------- */
  function abrirCliente(s) {
    EU.modal({
      titulo: s.nombre, ancho: true,
      alCerrar: () => pintarSeccion(),
      construir: (m) => pintarCliente(m, s),
    });
  }
  function pintarCliente(m, s) {
    const c = cuentaDe(s), est = estadoDe(s), extra = paginasDe(s);
    const copiarBtn = (txt, etiqueta) => { const b = h("button", { class: "btn btn-sec btn-chico", type: "button" }, etiqueta); b.addEventListener("click", () => EU.copiar(txt, b)); return b; };
    const pagosCliente = D.pagos.filter((p) => p.sitio_id === s.id);
    const origen = (c.origen === "registro" ? " Se registró solo el " + EU.fecha(String(c.creado || s.creado).slice(0, 10)) + "." : c.origen === "sonrisas" ? " Llegó desde Sonrisas." : "") + (c.campana ? " Llegó por: " + c.campana + "." : "");
    m.cuerpo.replaceChildren(...[
      h("div", { class: "hoja-fila" },
        h("div", {}, h("p", { class: "suave" }, "Usuario " + s.slug + ". Plantilla " + nombrePlantilla(s.plantilla) + ". País: " + paisDe(s).bandera + " " + paisDe(s).nombre + "." + origen
            + " Idioma: " + ({ es: "español", en: "inglés", pt: "portugués", it: "italiano" }[c.idioma || "es"] || c.idioma) + "."),
          h("p", { class: "linea-plan" }, selloPlan(s), deSonrisas(s) ? "Es parte de su plan Pro de Sonrisas: se cobra, se renueva y se pausa desde allá."
            : planDe(s) === "prueba" ? "Todavía no ha pagado."
            : (cicloDe(s) === "anual" ? "Paga por año: " + EU.usd(precioDe(s)) + "." : "Paga por mes: " + EU.usd(precioDe(s)) + ".")),
          h("p", {}, est.texto)),
        h("span", { class: "sello grande " + est.tono }, est.sello)),
      h("div", { class: "acciones" },
        h("a", { class: "btn btn-sec btn-chico", href: enlaceSitio(s), target: "_blank", rel: "noopener" }, "Ver página"),
        copiarBtn(enlaceSitio(s), "Copiar enlace"),
        deSonrisas(s) ? null : copiarBtn(enlacePanel(s), "Copiar enlace del panel"),
        c.telefono && !deSonrisas(s) ? h("a", { class: "btn btn-sec btn-chico", href: wa(c.telefono, recordatorio(s)), target: "_blank", rel: "noopener" }, planDe(s) === "prueba" ? "Escribirle por su prueba" : "Recordarle el pago") : null),
      pedidosDelCliente(s),
      extra.length || planDe(s) === "premium" ? seccionPaginas(s, m) : null,
      deSonrisas(s) ? null : seccionRegistrarPago(s),
      seccionCuenta(s),
      h("section", { class: "campos" },
        h("h3", { style: "font-size:17px" }, "Acciones"),
        h("div", { class: "acciones" },
          s.estado === "activo"
            ? h("button", { class: "btn btn-peligro", type: "button", onclick: () => cambiarEstado(s, "suspendido", m) }, extra.length ? "Suspender cuenta" : "Suspender página")
            : h("button", { class: "btn btn-verde", type: "button", onclick: () => cambiarEstado(s, "activo", m) }, extra.length ? "Reactivar cuenta" : "Reactivar página"),
          deSonrisas(s) ? null : h("button", { class: "btn btn-sec", type: "button", onclick: () => nuevaClave(s) }, "Nueva contraseña"),
          h("button", { class: "btn btn-sec", type: "button", onclick: () => { m.cerrar(); EU.adminNovedades.paraCliente(paraNovedades(), s); } }, "Darle un premio"),
          h("button", { class: "btn btn-sec", type: "button", onclick: () => cambiarPlantilla(s, m) }, "Cambiar plantilla"),
          h("button", { class: "btn btn-peligro", type: "button", onclick: () => eliminar(s, m) }, extra.length ? "Eliminar cuenta" : "Eliminar página"))),
      h("section", { class: "campos" },
        h("h3", { style: "font-size:17px" }, "Pagos de este cliente"),
        pagosCliente.length ? h("div", {}, pagosCliente.map((p) => lineaPago(p, false))) : h("p", { class: "suave" }, "Sin pagos registrados."))].filter((n) => n != null));
  }

  // Páginas adicionales de una cuenta Pro: cada una con su enlace y su plantilla
  function seccionPaginas(s, m) {
    const extra = paginasDe(s), premium = planDe(s) === "premium";
    const fila = (x) => {
      const est = x.estado === "activo" ? ["Activa", "verde"] : premium ? ["Suspendida", "rojo"] : ["En pausa", "ambar"];
      const copiar = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar enlace");
      copiar.addEventListener("click", () => EU.copiar(enlaceSitio(x), copiar));
      return h("div", { class: "pagina-adm" },
        h("div", { class: "pagina-adm-cab" },
          h("div", {}, h("b", {}, x.nombre), h("p", { class: "suave chico" }, x.slug + ", " + nombrePlantilla(x.plantilla))),
          h("span", { class: "sello " + est[1] }, est[0])),
        h("div", { class: "acciones" },
          h("a", { class: "btn btn-sec btn-chico", href: enlaceSitio(x), target: "_blank", rel: "noopener" }, "Ver página"),
          copiar,
          h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => cambiarPlantilla(x, m, s) }, "Cambiar plantilla"),
          h("button", { class: "btn btn-peligro btn-chico", type: "button", onclick: () => eliminar(x, m, s) }, "Eliminar")));
    };
    return h("section", { class: "campos" },
      h("h3", { style: "font-size:17px" }, "Páginas de la cuenta"),
      h("p", { class: "suave chico" }, "La principal (" + s.slug + ") lleva el usuario y el plan. " +
        (extra.length ? "Tiene " + extra.length + (extra.length === 1 ? " página adicional." : " páginas adicionales.") : "Todavía no tiene páginas adicionales: las crea el cliente desde su panel.") +
        (!premium && extra.length ? " Están en pausa porque su plan no es Pro; vuelven solas si paga Pro." : "")),
      extra.length ? h("div", { class: "paginas-adm" }, extra.map(fila)) : null);
  }

  // Cuántos pedidos le llegan por su página: sirve para mostrarle al cliente lo que gana con la suscripción
  function pedidosDelCliente(s) {
    const caja = h("p", { class: "banda azul", hidden: true });
    api.rpc("eu_resumen_pedidos", { p_sitio: s.id }).then((r) => {
      if (!r) return;
      const n = (x) => Number(x && x.n) || 0;
      const total = Number(r.historico) || 0;
      caja.textContent = total
        ? "Pedidos por su página: " + n(r.mes) + " este mes (" + EU.usd(Number(r.mes && r.mes.total) || 0) + "), " + n(r.semana) + " en los últimos 7 días y " + total + " en total."
        : "Todavía no le han llegado pedidos por su página.";
      caja.hidden = false;
    }).catch(() => { /* sin datos de pedidos: no se muestra */ });
    return caja;
  }

  function seccionRegistrarPago(s) {
    const pl = PL();
    const metodos = (D.ajustes.pagos || []).map((x) => x.metodo).filter(Boolean);
    const d = { plan: planDe(s) === "premium" ? "premium" : "basico", ciclo: cicloDe(s), monto: 0, moneda: "USD", metodo: metodos[0] || "Efectivo", meses: "1", referencia: "", nota: "" };
    const sugerido = () => (d.ciclo === "anual" ? EU.planes.precio(pl, d.plan, "anual") : EU.planes.precio(pl, d.plan, "mensual") * (Number(d.meses) || 1));
    d.monto = sugerido();
    let montoTocado = false, campoMonto = null;
    const ed = EU.crearEditor({
      raiz: () => d,
      alCambiar: (def) => {
        if (def.ruta === "monto") { montoTocado = true; return; }
        // mientras no lo escriba a mano, el monto sigue al plan elegido
        if (!montoTocado && d.moneda === "USD" && ["plan", "ciclo", "meses", "moneda"].includes(def.ruta)) {
          d.monto = sugerido();
          const inp = campoMonto && campoMonto.querySelector("input");
          if (inp) inp.value = d.monto.toFixed(2);
        }
      },
    });
    campoMonto = ed.campo({ tipo: "dinero", ruta: "monto", etiqueta: "Monto" });
    const boton = h("button", { class: "btn btn-verde", type: "button" }, "Registrar y aprobar");
    const caja = h("details", { class: "hoja", style: "box-shadow:none;display:block" },
      h("summary", { style: "cursor:pointer;font-weight:700" }, "Registrar un pago que te hicieron por fuera"),
      h("div", { class: "campos", style: "margin-top:14px" },
        h("div", { class: "dos-col" },
          ed.campo({ tipo: "selector", ruta: "plan", etiqueta: "Plan", opciones: OP_PLAN }),
          ed.campo({ tipo: "selector", ruta: "ciclo", etiqueta: "Paga", opciones: OP_CICLO })),
        h("div", { class: "dos-col" },
          campoMonto,
          ed.campo({ tipo: "selector", ruta: "moneda", etiqueta: "Moneda", opciones: [{ id: "USD", nombre: "Dólares" }, { id: "VES", nombre: "Bolívares" }] })),
        h("div", { class: "dos-col" },
          ed.campo({ tipo: "selector", ruta: "meses", etiqueta: "Meses", lista: true, si: { ruta: "ciclo", igual: "mensual" }, opciones: Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1), nombre: i + 1 + (i ? " meses" : " mes") })) }),
          ed.campo({ tipo: "selector", ruta: "metodo", etiqueta: "Método", lista: true, opciones: [...new Set([...metodos, "Efectivo", "Otro"])] })),
        ed.campo({ tipo: "texto", ruta: "referencia", etiqueta: "Referencia (opcional)", max: 80 }),
        ed.campo({ tipo: "texto", ruta: "nota", etiqueta: "Nota (opcional)", max: 300 }),
        h("div", {}, boton)));
    boton.addEventListener("click", async () => {
      if (!(d.monto > 0)) { EU.aviso("Escribe el monto.", true); return; }
      boton.disabled = true; boton.textContent = "Registrando";
      const args = { p_sitio: s.id, p_monto: d.monto, p_metodo: d.metodo, p_meses: d.ciclo === "anual" ? 12 : Number(d.meses) || 1, p_moneda: d.moneda,
        p_referencia: d.referencia || null, p_nota: d.nota || null, p_plan: d.plan, p_ciclo: d.ciclo };
      try {
        const vence = await api.rpc("eu_admin_registrar_pago", args);
        EU.aviso("Pago registrado: plan " + EU.planes.nombres[d.plan] + ". Nueva fecha de corte: " + EU.fecha(vence, true) + ".");
        await recargarDatos();
        caja.closest("dialog").close();
      } catch (err) { EU.aviso(err.message, true); boton.disabled = false; boton.textContent = "Registrar y aprobar"; }
    });
    return caja;
  }

  function seccionCuenta(s) {
    const c = cuentaDe(s);
    const d = {
      plan: planDe(s), ciclo: cicloDe(s),
      contacto: c.contacto || "", telefono: c.telefono || "", dominio: s.dominio || "", nota: (D.notas[s.id] && D.notas[s.id].texto) || "",
    };
    const ed = EU.crearEditor({ raiz: () => d });
    const vence = h("input", { class: "entrada", type: "date", id: "vence-" + s.id, value: c.vence || "" });
    const boton = h("button", { class: "btn", type: "button" }, "Guardar datos de la cuenta");
    boton.addEventListener("click", async () => {
      const dom = d.dominio.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
      if (dom && !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(dom)) { EU.aviso("Ese dominio no es válido. Escríbelo así: minegocio.com", true); return; }
      boton.disabled = true; boton.textContent = "Guardando";
      try {
        const antes = planDe(s);
        const fila = { sitio_id: s.id, plan: d.plan, ciclo: d.plan === "prueba" ? "mensual" : d.ciclo, precio_mensual: EU.planes.precio(PL(), d.plan === "premium" ? "premium" : "basico", "mensual"),
          vence: vence.value || null, contacto: d.contacto.trim() || null, telefono: d.telefono.trim() || null };
        const r = await api.guardarFila("eu_cuentas", fila, "sitio_id");
        D.cuentas[s.id] = (r && r[0]) || Object.assign({}, c, fila);
        // las páginas adicionales solo se ven con Pro
        const extra = paginasDe(s);
        if (antes !== d.plan && extra.length) {
          const estado = d.plan === "premium" && s.estado === "activo" ? "activo" : "suspendido";
          await api.actualizar("eu_sitios", "principal=eq." + s.id, { estado });
          extra.forEach((x) => { x.estado = estado; });
        }
        if ((s.dominio || "") !== dom) { await api.actualizar("eu_sitios", "id=eq." + s.id, { dominio: dom || null }); s.dominio = dom || null; }
        const nota = { sitio_id: s.id, texto: d.nota.slice(0, 2000), actualizado: new Date().toISOString() };
        if (d.nota || D.notas[s.id]) { await api.guardarFila("eu_notas", nota, "sitio_id"); D.notas[s.id] = nota; }
        EU.aviso("Datos guardados.");
      } catch (err) { EU.aviso(err.code === "23505" || err.codigo === "23505" ? "Ese dominio ya lo usa otra página." : err.message, true); }
      boton.disabled = false; boton.textContent = "Guardar datos de la cuenta";
    });
    return h("details", { class: "hoja", style: "box-shadow:none;display:block" },
      h("summary", { style: "cursor:pointer;font-weight:700" }, "Datos de la cuenta"),
      h("div", { class: "campos", style: "margin-top:14px" },
        h("p", { class: "ayuda" }, "Para cobrar usa Registrar un pago: corre la fecha y cambia el plan solo. Aquí lo cambias a mano, por ejemplo para regalarle días de prueba."),
        h("div", { class: "dos-col" },
          ed.campo({ tipo: "selector", ruta: "plan", etiqueta: "Plan", opciones: [{ id: "prueba", nombre: "Prueba" }, ...OP_PLAN] }),
          ed.campo({ tipo: "selector", ruta: "ciclo", etiqueta: "Paga", si: { ruta: "plan", distinto: "prueba" }, opciones: OP_CICLO })),
        h("div", { class: "campo" }, h("label", { for: vence.id }, "Fecha de corte"), vence, h("p", { class: "ayuda" }, "Hasta qué día está pagada o, en prueba, el último día de la prueba.")),
        h("div", { class: "dos-col" },
          ed.campo({ tipo: "texto", ruta: "contacto", etiqueta: "Persona de contacto", max: 80 }),
          ed.campo({ tipo: "texto", ruta: "telefono", etiqueta: "Teléfono de contacto", max: 30, placeholder: "Ej: 0414-123-4567" })),
        ed.campo({ tipo: "texto", ruta: "dominio", etiqueta: "Dominio propio (opcional)", max: 120, placeholder: "Ej: minegocio.com", ayuda: "Si el cliente compra su dominio, apúntalo a esta web en Cloudflare y escríbelo aquí." }),
        ed.campo({ tipo: "area", ruta: "nota", etiqueta: "Nota interna", max: 2000, filas: 3, ayuda: "Solo la ves tú." }),
        h("div", {}, boton)));
  }

  async function recargarDatos() {
    const [sitios, cuentas, pagos] = await Promise.all([
      leerSitios(),
      api.select("eu_cuentas", "select=*"),
      api.select("eu_pagos", "select=*&order=creado.desc&limit=500"),
    ]);
    D.sitios = sitios || []; D.cuentas = Object.fromEntries((cuentas || []).map((c) => [c.sitio_id, c])); D.pagos = pagos || [];
    pintarNav();
  }

  async function cambiarEstado(s, estado, m) {
    const extra = paginasDe(s);
    const cuantas = extra.length ? " y sus " + extra.length + (extra.length === 1 ? " página adicional" : " páginas adicionales") : "";
    if (estado === "suspendido" && !confirm("¿Suspender " + s.nombre + cuantas + "? Deja de verse hasta que la reactives.")) return;
    try {
      await api.actualizar("eu_sitios", "id=eq." + s.id, { estado });
      s.estado = estado;
      // la base de datos hace lo mismo: las adicionales se suspenden con la principal y solo vuelven con Pro
      extra.forEach((x) => { if (estado === "suspendido" || planDe(s) === "premium") x.estado = estado; });
      EU.aviso(estado === "activo" ? "Página reactivada." : "Página suspendida.");
      pintarCliente(m, s);
    } catch (err) { EU.aviso(err.message, true); }
  }

  function credencialesTexto(s, clave, saludo) {
    const c = cuentaDe(s);
    return (saludo || "¡Hola" + (c.contacto ? " " + c.contacto : "") + "! Tu página " + s.nombre + " ya está lista.") + "\n\n" +
      "Tu página: " + enlaceSitio(s) + "\n" +
      "Panel para editarla: " + enlacePanel(s) + "\n" +
      "Usuario: " + s.slug + "\n" +
      "Contraseña: " + clave + "\n\n" +
      "Desde el panel cambias precios, fotos, la tasa del día y más. Cualquier duda, escríbenos.";
  }
  function mostrarCredenciales(s, clave, tituloTxt, saludo) {
    const texto = credencialesTexto(s, clave, saludo);
    const c = cuentaDe(s);
    EU.modal({
      titulo: tituloTxt,
      construir: (m) => {
        const copiar = h("button", { class: "btn btn-sec", type: "button" }, "Copiar todo");
        copiar.addEventListener("click", () => EU.copiar(texto, copiar));
        m.cuerpo.append(h("p", {}, "Guárdala o envíasela al cliente ahora: la contraseña no se vuelve a mostrar."), h("pre", { class: "credenciales" }, texto));
        m.pie.append(copiar, c.telefono ? h("a", { class: "btn btn-verde", href: wa(c.telefono, texto), target: "_blank", rel: "noopener" }, "Enviar por WhatsApp") : h("button", { class: "btn", type: "button", onclick: () => m.cerrar() }, "Listo"));
      },
    });
  }

  async function nuevaClave(s) {
    if (!confirm("Se le pondrá una contraseña nueva a " + s.nombre + " y se cerrará su sesión. ¿Seguir?")) return;
    const clave = EU.claveAzar(10);
    try {
      await api.rpc("eu_admin_cambiar_clave", { p_sitio: s.id, p_clave: clave });
      mostrarCredenciales(s, clave, "Contraseña nueva", "Hola, te cambiamos la contraseña del panel de " + s.nombre + ".");
    } catch (err) { EU.aviso(err.message, true); }
  }

  function cambiarPlantilla(s, mPadre, principal) {
    let elegida = s.plantilla;
    EU.modal({
      titulo: "Cambiar plantilla de " + s.nombre, ancho: true,
      construir: (m) => {
        const tarjetas = plantillas().map((P) => h("button", { class: "plantilla", type: "button", "aria-pressed": String(P.id === elegida), onclick: (e) => { elegida = P.id; m.cuerpo.querySelectorAll(".plantilla").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); } },
          h("img", { src: P.vistaPrevia, alt: "", loading: "lazy" }), h("b", {}, P.nombre, P.premium ? h("span", { class: "premium-pill" }, "★ Pro") : null), h("p", {}, P.rubro)));
        m.cuerpo.append(h("p", { class: "banda ambar" }, "La página pasa a la plantilla nueva. Se conservan el nombre, el contacto, la dirección, el horario, las formas de pago y la tasa. El menú de la plantilla de ahora queda guardado: si vuelve a ella, lo recupera."),
          h("div", { class: "plantillas" }, tarjetas));
        const ok = h("button", { class: "btn", type: "button" }, "Cambiar plantilla");
        ok.addEventListener("click", async () => {
          if (elegida === s.plantilla) { m.cerrar(); return; }
          ok.disabled = true;
          try {
            await api.rpc("eu_cambiar_plantilla", { p_sitio: s.id, p_plantilla: elegida });
            s.plantilla = elegida;
            EU.aviso("Plantilla cambiada a " + nombrePlantilla(elegida) + ".");
            m.cerrar(); pintarCliente(mPadre, principal || s);
          } catch (err) { EU.aviso(err.message, true); ok.disabled = false; }
        });
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: () => m.cerrar() }, "Cancelar"), ok);
      },
    });
  }

  function eliminar(s, mPadre, principal) {
    const todas = principal ? [s] : [s, ...paginasDe(s)];
    EU.modal({
      titulo: "Eliminar " + s.nombre,
      construir: (m) => {
        const inp = h("input", { class: "entrada", type: "text", id: "confirma-" + s.id, autocomplete: "off", autocapitalize: "none" });
        const ok = h("button", { class: "btn btn-peligro lleno", type: "button", disabled: true }, "Eliminar para siempre");
        inp.addEventListener("input", () => { ok.disabled = inp.value.trim().toLowerCase() !== s.slug; });
        m.cuerpo.append(
          h("p", { class: "banda rojo" }, principal
            ? "Se borran esta página y sus fotos. El resto de la cuenta de " + principal.nombre + " sigue igual. No se puede deshacer."
            : todas.length > 1 ? "Se borra la cuenta entera: sus " + todas.length + " páginas, sus fotos, sus pagos y su usuario. No se puede deshacer."
              : "Se borran la página, sus fotos, sus pagos y su usuario. No se puede deshacer."),
          h("div", { class: "campo" }, h("label", { for: inp.id }, "Escribe " + s.slug + " para confirmar"), inp));
        ok.addEventListener("click", async () => {
          ok.disabled = true; ok.textContent = "Eliminando";
          try {
            for (const x of todas) {
              for (const bucket of ["eu-media", "eu-pagos"]) {
                try {
                  const archivos = await api.listar(bucket, x.id);
                  const rutas = (archivos || []).filter((a) => a && a.name && a.id !== null).map((a) => x.id + "/" + a.name);
                  if (rutas.length) await api.borrarArchivos(bucket, rutas);
                } catch (_) { /* si fallan las fotos, igual se borra la página */ }
              }
            }
            await api.rpc("eu_admin_eliminar_sitio", { p_sitio: s.id });
            const ids = new Set(todas.map((x) => x.id));
            D.sitios = D.sitios.filter((x) => !ids.has(x.id));
            D.pagos = D.pagos.filter((p) => !ids.has(p.sitio_id));
            ids.forEach((id) => { delete D.cuentas[id]; });
            EU.aviso(todas.length > 1 ? "Cuenta eliminada." : "Página eliminada.");
            m.cerrar();
            if (principal) pintarCliente(mPadre, principal); else mPadre.cerrar();
            pintarNav();
          } catch (err) { EU.aviso(err.message, true); ok.disabled = false; ok.textContent = "Eliminar para siempre"; }
        });
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: () => m.cerrar() }, "Cancelar"), ok);
      },
    });
  }

  /* ---------- Nuevo cliente ---------- */
  function nuevoCliente() {
    const hoy = EU.hoyISO();
    const pl = PL();
    const d = { nombre: "", slug: "", clave: EU.claveAzar(10), plantilla: "", pais: "VE", whatsapp: "", contacto: "", telefono: "", plan: "basico", ciclo: "mensual" };
    let slugTocado = false;
    const venceSugerido = () => (d.plan === "prueba" ? sumarDias(hoy, pl.diasPrueba) : EU.sumarMeses(hoy, d.ciclo === "anual" ? 12 : 1));
    const precioTxt = h("p", { class: "ayuda" });
    const pintarPrecio = () => {
      precioTxt.textContent = d.plan === "prueba"
        ? "Prueba gratis de " + pl.diasPrueba + " días. Al terminar, la página se suspende sola si no elige un plan."
        : "Plan " + EU.planes.nombres[d.plan] + ": " + EU.usd(EU.planes.precio(pl, d.plan, d.ciclo)) + (d.ciclo === "anual" ? " al año." : " al mes.");
    };
    const ed = EU.crearEditor({
      raiz: () => d,
      alCambiar: (def) => {
        if (def.ruta === "nombre" && !slugTocado) { d.slug = EU.slug(d.nombre); campoSlug.querySelector("input").value = d.slug; }
        if (def.ruta === "slug") slugTocado = true;
        if (def.ruta === "plan" || def.ruta === "ciclo") { vence.value = venceSugerido(); pintarPrecio(); }
      },
    });
    const campoSlug = ed.campo({ tipo: "texto", ruta: "slug", etiqueta: "Usuario", max: 40, ayuda: "Solo letras minúsculas, números y guiones. Es el usuario del panel y va en el enlace de la página." });
    const vence = h("input", { class: "entrada", type: "date", id: "nuevo-vence", value: venceSugerido() });
    pintarPrecio();
    const tarjetas = h("div", { class: "plantillas", role: "group", "aria-label": "Plantilla" }, plantillas().map((P) => h("button", {
      class: "plantilla", type: "button", "aria-pressed": "false",
      onclick: (e) => { d.plantilla = P.id; tarjetas.querySelectorAll(".plantilla").forEach((b) => b.setAttribute("aria-pressed", String(b === e.currentTarget))); },
    }, h("img", { src: P.vistaPrevia, alt: "", loading: "lazy" }), h("b", {}, P.nombre, P.premium ? h("span", { class: "premium-pill" }, "★ Pro") : null), h("p", {}, P.rubro))));
    const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
    const boton = h("button", { class: "btn", type: "submit" }, "Crear página");
    const form = h("form", { class: "campos", novalidate: true },
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "El negocio")),
        h("div", { class: "campos" },
          ed.campo({ tipo: "texto", ruta: "nombre", etiqueta: "Nombre del negocio", max: 80 }),
          campoSlug,
          ed.campo({ tipo: "texto", ruta: "clave", etiqueta: "Contraseña del panel", max: 60, ayuda: "Ya va una al azar. Puedes cambiarla; mínimo 8 caracteres." }),
          ed.campo({ tipo: "selector", ruta: "pais", etiqueta: "País del negocio", lista: true, opciones: K.paises.map((p) => ({ id: p.id, nombre: K.nombrePais(p) })),
            ayuda: "Su página trabaja con la moneda y el código de teléfono de ese país (los bolívares y la tasa del BCV, solo en Venezuela)." }),
          ed.campo({ tipo: "telefono", ruta: "whatsapp", etiqueta: "WhatsApp donde recibe los pedidos", ayuda: "Si no le pones el código del país, se le pone solo. El cliente lo puede cambiar luego en su panel." }))),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Plantilla"), h("p", {}, "La de su página principal. Con Pro puede crear más páginas desde su panel.")), tarjetas),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Plan")),
        h("div", { class: "campos" },
          h("div", { class: "dos-col" },
            ed.campo({ tipo: "selector", ruta: "plan", etiqueta: "Empieza con", opciones: [{ id: "prueba", nombre: "Prueba gratis" }, ...OP_PLAN] }),
            ed.campo({ tipo: "selector", ruta: "ciclo", etiqueta: "Paga", si: { ruta: "plan", distinto: "prueba" }, opciones: OP_CICLO })),
          precioTxt,
          h("div", { class: "campo" }, h("label", { for: "nuevo-vence" }, "Pagada hasta"), vence, h("p", { class: "ayuda" }, "Si ya te pagó, deja la fecha que sale. En prueba es el último día de la prueba.")),
          h("div", { class: "dos-col" },
            ed.campo({ tipo: "texto", ruta: "contacto", etiqueta: "Persona de contacto", max: 80 }),
            ed.campo({ tipo: "texto", ruta: "telefono", etiqueta: "Teléfono de contacto", max: 30, placeholder: "Ej: 0414-123-4567", ayuda: "Para mandarle los datos y los recordatorios." })))),
      error, h("div", {}, boton));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      const slug = d.slug.trim().toLowerCase();
      const falta = !d.nombre.trim() ? "Escribe el nombre del negocio."
        : !/^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$/.test(slug) ? "El usuario solo puede tener letras minúsculas, números y guiones (sin espacios ni acentos)."
        : RESERVADOS.includes(slug) ? "Ese usuario está reservado. Elige otro."
        : D.sitios.some((s) => s.slug === slug) ? "Ese usuario ya lo tiene otra página."
        : d.clave.length < 8 ? "La contraseña debe tener al menos 8 caracteres."
        : !d.plantilla ? "Elige una plantilla." : "";
      if (falta) { error.textContent = falta; error.hidden = false; error.scrollIntoView({ block: "center" }); return; }
      boton.disabled = true; boton.textContent = "Creando";
      try {
        // la página arranca con el menú de muestra, pero sin la dirección ni las redes de la muestra
        const pais = K.pais(d.pais);
        const contenido = { negocio: { pais: pais.id, zona: pais.zona, whatsapp: K.telefono(d.whatsapp, pais), direccion: "", referencia: "", ciudad: "", mapa: "", instagram: "", tiktok: "", facebook: "" } };
        const id = await api.rpc("eu_admin_crear_cliente", {
          p_slug: slug, p_nombre: d.nombre.trim(), p_plantilla: d.plantilla, p_clave: d.clave, p_contenido: contenido,
          p_precio: EU.planes.precio(pl, d.plan === "premium" ? "premium" : "basico", "mensual"), p_vence: vence.value || null,
          p_contacto: d.contacto.trim() || null, p_telefono: d.telefono.trim() || null,
          p_plan: d.plan, p_ciclo: d.plan === "prueba" ? "mensual" : d.ciclo,
        });
        await recargarDatos();
        const s = sitioDe(id) || { id, slug, nombre: d.nombre.trim(), plantilla: d.plantilla, estado: "activo" };
        D.seccion = "clientes"; D.filtro = "todos";
        pintarNav(); pintarSeccion();
        mostrarCredenciales(s, d.clave, "Página creada");
      } catch (err) {
        error.textContent = err.message; error.hidden = false;
        boton.disabled = false; boton.textContent = "Crear página";
      }
    });
    return [titulo("Nuevo cliente", "Crea la página y el usuario de tu cliente."), form];
  }

  /* ---------- Creadores: códigos de publicidad y sus comisiones ---------- */
  const comisionesPendientes = () => D.comisiones.filter((x) => x.estado === "pendiente");
  const creadorDe = (id) => D.creadores.find((c) => c.id === id);
  // Afiliados que se inscribieron solos en /afiliados/ y todavía no revisas (su código ya funciona)
  const creadoresNuevos = () => D.creadores.filter((c) => c.origen === "inscripcion" && c.revisado === false);
  async function marcarRevisado(c, b) {
    b.disabled = true;
    try {
      await api.actualizar("eu_creadores", "id=eq." + c.id, { revisado: true });
      c.revisado = true; EU.aviso("Listo, " + c.nombre + " quedó revisado."); pintarNav(); pintarSeccion();
    } catch (err) { EU.aviso(err.message, true); b.disabled = false; }
  }
  function seccionCreadores() {
    const pend = comisionesPendientes();
    const totalPend = pend.reduce((a, x) => a + Number(x.monto), 0);
    const ajuste = Object.assign({ descuento: 10, basico: 2, premium: 2 }, D.ajustes.creadores || {});
    const enlaceDe = (c) => location.origin + "/registro/?codigo=" + encodeURIComponent(c.codigo);
    const nuevos = creadoresNuevos();
    const orden = nuevos.concat(D.creadores.filter((c) => !nuevos.includes(c)));
    const filas = orden.map((c) => {
      const cuentas = principales().filter((s) => cuentaDe(s).creador_id === c.id);
      const suyas = D.comisiones.filter((x) => x.creador_id === c.id);
      const debe = suyas.filter((x) => x.estado === "pendiente").reduce((a, x) => a + Number(x.monto), 0);
      const pagado = suyas.filter((x) => x.estado === "pagada").reduce((a, x) => a + Number(x.monto), 0);
      const copiar = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar enlace");
      copiar.addEventListener("click", () => EU.copiar(enlaceDe(c), copiar));
      const wa = telWa(c.whatsapp);
      const nuevo = nuevos.includes(c);
      let revisar = null;
      if (nuevo) { revisar = h("button", { class: "btn btn-chico", type: "button" }, "Marcar revisado"); revisar.addEventListener("click", () => marcarRevisado(c, revisar)); }
      const yaEsCliente = c.whatsapp && cuentas.some((s) => { const t = EU.soloNumeros(cuentaDe(s).telefono); return t && t.slice(-10) === EU.soloNumeros(c.whatsapp).slice(-10); });
      return h("article", { class: "hoja", style: "display:grid;gap:8px" + (nuevo ? ";box-shadow:0 0 0 2px var(--carbon)" : "") },
        h("div", { class: "hoja-fila" },
          h("div", {}, h("h3", { style: "margin:0" }, c.nombre, " ", h("span", { class: "sello " + (c.activo ? "verde" : "gris") }, c.activo ? "Activo" : "Pausado"),
              nuevo ? h("span", { class: "sello ambar", style: "margin-left:6px" }, "Nuevo: se inscribió solo") : null),
            h("p", { class: "suave chico" }, "Código ", h("b", {}, c.codigo), c.whatsapp ? " · " + c.whatsapp : "", c.origen === "inscripcion" ? " · Se inscribió el " + EU.fecha(String(c.creado).slice(0, 10), true) : "")),
          h("div", { class: "acciones" }, revisar, copiar, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => editarCreador(c) }, "Editar"))),
        nuevo ? h("p", { class: "chico" }, "Su código ya funciona. Escríbele para darle la bienvenida; si no te convence, ábrelo con «Editar» y apaga «Código activo».") : null,
        yaEsCliente ? h("p", { class: "banda ambar chico" }, "Ojo: un negocio que usó su código tiene su mismo WhatsApp. Puede que esté usando su propio código para ganarse la comisión.") : null,
        h("p", { class: "chico" }, cuentas.length + (cuentas.length === 1 ? " negocio usó su código" : " negocios usaron su código") + " · " + suyas.length + (suyas.length === 1 ? " pago con comisión" : " pagos con comisión") +
          " · Por pagarle: " + EU.usd(debe) + " · Pagado: " + EU.usd(pagado)),
        nuevo && wa ? h("a", { class: "btn btn-chico btn-verde", href: "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hola " + c.nombre + ", bienvenido a los afiliados de " + (D.ajustes.marca || C.marca) + ". Tu código " + c.codigo + " ya está activo. Cualquier duda nos escribes por aquí."), target: "_blank", rel: "noopener" }, "Darle la bienvenida") : null,
        debe > 0 && wa ? h("a", { class: "btn btn-chico btn-verde", href: "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hola " + c.nombre + ", te escribimos de " + (D.ajustes.marca || C.marca) + ". Tienes " + EU.usd(debe) + " en comisiones por los negocios que se suscribieron con tu código " + c.codigo + ". ¿Cómo prefieres que te paguemos?"), target: "_blank", rel: "noopener" }, "Avisarle por WhatsApp") : null);
    });
    const listaPend = pend.map((x) => {
      const c = creadorDe(x.creador_id), s = sitioDe(x.sitio_id);
      const b = h("button", { class: "btn btn-chico", type: "button" }, "Marcar pagada");
      b.addEventListener("click", async () => {
        b.disabled = true;
        try {
          await api.actualizar("eu_comisiones", "id=eq." + x.id, { estado: "pagada", pagada: new Date().toISOString() });
          x.estado = "pagada"; x.pagada = new Date().toISOString();
          EU.aviso("Comisión marcada como pagada."); pintarNav(); pintarSeccion();
        } catch (err) { EU.aviso(err.message, true); b.disabled = false; }
      });
      return h("div", { class: "dato" }, h("div", { style: "flex:1;min-width:0" },
        h("b", {}, EU.usd(x.monto) + " para " + (c ? c.nombre : "creador eliminado")),
        h("p", { class: "suave chico" }, (s ? s.nombre : "Página eliminada") + " pagó el plan " + (EU.planes.nombres[x.plan] || x.plan) + " el " + EU.fecha(String(x.creado).slice(0, 10), true) + ".")), b);
    });
    const enlaceAfiliados = location.origin + "/afiliados/";
    const copiarAf = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar");
    copiarAf.addEventListener("click", () => EU.copiar(enlaceAfiliados, copiarAf));
    const abierta = (D.ajustes.creadores || {}).inscripcion !== false;
    return [titulo("Creadores", "Códigos para publicidad: " + ajuste.descuento + "% de descuento en cada pago del negocio, y " + EU.usd(ajuste.basico) + " (Básico) o " + EU.usd(ajuste.premium) + " (Pro) para el creador cada vez que ese negocio paga o renueva.",
        h("button", { class: "btn", type: "button", onclick: () => editarCreador(null) }, "Nuevo creador")),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Comisiones por pagar"), h("p", {}, pend.length ? "Total: " + EU.usd(totalPend) + ". Se generan solas cada vez que apruebas un pago de un negocio que usó un código." : "No hay comisiones pendientes.")),
        pend.length ? h("div", {}, listaPend) : null),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Página para hacerse afiliado"),
          h("p", {}, abierta ? "Cualquiera puede inscribirse solo: deja su nombre y su WhatsApp, elige su código y le sale su enlace. Te aparece aquí arriba como «Nuevo». La cierras en Ajustes > Creadores." : "Está cerrada: quien entre ve «Por ahora no estamos sumando afiliados». La abres en Ajustes > Creadores.")),
        h("div", { class: "dato" }, h("div", { style: "flex:1;min-width:0" }, h("b", {}, abierta ? "Abierta" : "Cerrada"), h("p", { class: "suave chico", style: "overflow-wrap:anywhere" }, enlaceAfiliados)), copiarAf)),
      D.creadores.length ? h("div", { class: "campos" }, filas) : h("p", { class: "vacio-adm" }, "Todavía no tienes creadores. Crea uno, copia su enlace y compártelo: quien se registre con él ya lleva el código puesto.")];
  }
  function editarCreador(c) {
    const d = c ? EU.clonar(c) : { nombre: "", codigo: "", whatsapp: "", nota: "", activo: true };
    EU.modal({
      titulo: c ? "Editar creador" : "Nuevo creador",
      construir: (m) => {
        const ed = EU.crearEditor({ raiz: () => d });
        const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
        m.cuerpo.append(h("div", { class: "campos" },
          ed.campo({ tipo: "texto", ruta: "nombre", etiqueta: "Nombre del creador", max: 80 }),
          ed.campo({ tipo: "texto", ruta: "codigo", etiqueta: "Código", max: 20, placeholder: "Ej: MARIA10", ayuda: "Solo letras y números, sin espacios. Es lo que escriben sus seguidores." }),
          ed.campo({ tipo: "telefono", ruta: "whatsapp", etiqueta: "WhatsApp del creador", ayuda: "Para avisarle de sus comisiones." }),
          ed.campo({ tipo: "area", ruta: "nota", etiqueta: "Nota (solo la ves tú)", max: 300, filas: 2 }),
          ed.campo({ tipo: "interruptor", ruta: "activo", etiqueta: "Código activo", ayuda: "Si lo apagas, nadie nuevo lo puede usar. Las comisiones que ya tiene se mantienen." })), error);
        const ok = h("button", { class: "btn", type: "button" }, "Guardar");
        ok.addEventListener("click", async () => {
          const fila = { nombre: String(d.nombre || "").trim(), codigo: String(d.codigo || "").toUpperCase().replace(/[^A-Z0-9]/g, ""), whatsapp: String(d.whatsapp || "").trim() || null, nota: String(d.nota || "").trim() || null, activo: d.activo !== false };
          const falta = fila.nombre.length < 2 ? "Escribe el nombre del creador." : !/^[A-Z0-9]{3,20}$/.test(fila.codigo) ? "El código lleva de 3 a 20 letras o números." : D.creadores.some((x) => x.codigo === fila.codigo && (!c || x.id !== c.id)) ? "Ese código ya es de otro creador." : "";
          if (falta) { error.textContent = falta; error.hidden = false; return; }
          ok.disabled = true;
          try {
            if (c) { await api.actualizar("eu_creadores", "id=eq." + c.id, fila); Object.assign(c, fila); }
            else { const r = await api.insertar("eu_creadores", [fila]); D.creadores.unshift((r && r[0]) || fila); }
            m.cerrar(); EU.aviso(c ? "Creador guardado." : "Creador creado. Copia su enlace y compártelo."); pintarSeccion();
          } catch (err) { error.textContent = err.message; error.hidden = false; ok.disabled = false; }
        });
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: () => m.cerrar() }, "Cancelar"), ok);
      },
    });
  }

  /* ---------- Plantillas ---------- */
  /* ---------- Fallas (core/fallas.js las anota solas) ---------- */
  function avisoFallas() {
    const n = fallasRecientes().length;
    if (!n) return null;
    const veces = fallasRecientes().reduce((s, f) => s + (Number(f.veces) || 1), 0);
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-fila" },
        h("div", {}, h("h2", {}, n === 1 ? "1 falla en las últimas 24 horas" : n + " fallas en las últimas 24 horas"),
          h("p", { class: "suave" }, "Pasaron " + veces + (veces === 1 ? " vez" : " veces") + " en las páginas, el panel o el registro. Revísalas para arreglarlas antes de que un cliente se queje.")),
        h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => irA("fallas") }, "Ver las fallas")));
  }
  function seccionFallas() {
    const DONDE = { pagina: "Página de un negocio", "vista previa": "Vista previa del panel", panel: "Panel del cliente", admin: "Admin", registro: "Registro", portada: "Portada", vendedores: "Página de vendedores" };
    const FILTROS = [["todas", "Todas"], ["pagina", "Páginas"], ["panel", "Panel"], ["otras", "Registro, portada y admin"]];
    D.filtroFallas = D.filtroFallas || "todas";
    const pasa = (f, id) => (id === "todas" ? true : id === "otras" ? ["registro", "portada", "admin", "vendedores"].includes(f.donde) : id === "pagina" ? ["pagina", "vista previa"].includes(f.donde) : f.donde === id);
    const lista = (D.fallas || []).filter((f) => pasa(f, D.filtroFallas));
    const negocioDe = (id) => D.sitios.find((s) => s.id === id);
    const resolver = async (f, boton) => {
      boton.disabled = true;
      try { await api.borrar("eu_fallas", "id=eq." + f.id); D.fallas = D.fallas.filter((x) => x.id !== f.id); pintarNav(); pintarSeccion(); }
      catch (err) { boton.disabled = false; EU.aviso(err.message, true); }
    };
    const textoSoporte = (f) => [
      "Falla en " + (DONDE[f.donde] || f.donde) + (f.plantilla ? " (plantilla " + f.plantilla + ")" : ""),
      "Mensaje: " + f.mensaje,
      "Pasó " + f.veces + (f.veces === 1 ? " vez" : " veces") + ". Primera: " + EU.fechaHora(f.primera) + ". Última: " + EU.fechaHora(f.ultima) + ".",
      f.navegador ? "Navegador: " + f.navegador : "",
      f.url ? "Dirección: " + f.url : "",
      f.detalle ? "Detalle técnico:\n" + f.detalle : "",
    ].filter(Boolean).join("\n");
    const fichas = lista.map((f) => {
      const neg = f.sitio_id ? negocioDe(f.sitio_id) : null;
      const copiar = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar para soporte");
      copiar.addEventListener("click", () => EU.copiar(textoSoporte(f), copiar));
      return h("article", { class: "falla" },
        h("div", { class: "falla-cab" },
          h("span", { class: "sello " + (Date.now() - Date.parse(f.ultima) < 86400000 ? "rojo" : "") }, DONDE[f.donde] || f.donde),
          f.plantilla ? h("span", { class: "suave chico" }, "Plantilla " + f.plantilla) : null,
          h("b", { class: "falla-veces" }, f.veces === 1 ? "1 vez" : f.veces + " veces")),
        h("p", { class: "falla-msj" }, f.mensaje),
        h("p", { class: "suave chico" }, "Última vez: " + EU.fechaHora(f.ultima) + (f.veces > 1 ? " · Primera: " + EU.fechaHora(f.primera) : "") + (f.navegador ? " · " + f.navegador : "")),
        neg ? h("p", { class: "chico" }, "Negocio: ", h("button", { class: "btn-enlace", type: "button", onclick: () => abrirCliente(neg) }, neg.nombre)) : null,
        f.url ? h("p", { class: "suave chico falla-url" }, f.url) : null,
        f.detalle ? h("details", { class: "falla-detalle" }, h("summary", {}, "Ver el detalle técnico"), h("pre", {}, f.detalle)) : null,
        h("div", { class: "acciones" }, copiar, h("button", { class: "btn btn-chico", type: "button", onclick: (e) => resolver(f, e.currentTarget) }, "Ya está resuelta")));
    });
    const borrarTodas = h("button", { class: "btn btn-plano btn-chico", type: "button" }, "Borrar todas");
    borrarTodas.addEventListener("click", async () => {
      if (!confirm("¿Borrar todas las fallas de la lista? Si vuelven a pasar, se anotan de nuevo.")) return;
      borrarTodas.disabled = true;
      try { await api.borrar("eu_fallas", "id=gt.0"); D.fallas = []; pintarNav(); pintarSeccion(); }
      catch (err) { borrarTodas.disabled = false; EU.aviso(err.message, true); }
    });
    return [
      titulo("Fallas", "Errores que tuvieron tus clientes o sus visitantes en las páginas, el panel o el registro. Se anotan solos, sin datos personales, y se borran a los 30 días. «Copiar para soporte» copia todo lo necesario para arreglarla.",
        (D.fallas || []).length ? borrarTodas : null),
      h("section", { class: "hoja" },
        h("div", { class: "rep-filtros", role: "group", "aria-label": "Qué fallas ver" }, FILTROS.map(([id, t]) => h("button", { type: "button", class: "chip-filtro", "aria-pressed": String(D.filtroFallas === id),
          onclick: () => { D.filtroFallas = id; pintarSeccion(); } }, t + " (" + (D.fallas || []).filter((f) => pasa(f, id)).length + ")"))),
        fichas.length ? h("div", { class: "fallas" }, fichas) : h("p", { class: "suave" }, (D.fallas || []).length ? "No hay fallas de este tipo." : "No hay fallas anotadas. ¡Todo funciona!")),
    ];
  }

  function seccionPlantillas() {
    return [titulo("Plantillas", "Ábrelas para mostrárselas a tus clientes. Los pedidos de prueba llegan a tu WhatsApp."),
      h("div", { class: "plantillas" }, plantillas().map((P) => {
        const enlace = location.origin + "/t/" + P.id + "/";
        const copiar = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar enlace");
        copiar.addEventListener("click", () => EU.copiar(enlace, copiar));
        return h("article", { class: "plantilla" },
          h("img", { src: P.vistaPrevia, alt: "Vista de la plantilla " + P.nombre, loading: "lazy" }),
          h("b", {}, P.nombre, P.premium ? h("span", { class: "premium-pill" }, "★ Pro") : null), h("p", {}, P.descripcion),
          P.premium ? h("p", { class: "suave chico" }, "Solo para el plan Pro (y en la prueba gratis).") : null,
          P.ideal ? h("p", { class: "suave chico" }, "Ideal para: " + P.ideal + ".") : null,
          h("p", { class: "suave chico" }, ((n) => n + (n === 1 ? " página la usa." : " páginas la usan."))(D.sitios.filter((s) => s.plantilla === P.id).length)),
          h("div", { class: "acciones" }, h("a", { class: "btn btn-chico", href: enlace, target: "_blank", rel: "noopener" }, "Ver demo"), copiar));
      }))];
  }

  /* ---------- Ajustes ---------- */
  function ajustes() {
    const d = EU.clonar(D.ajustes);
    if (!Array.isArray(d.pagos)) d.pagos = [];
    if (d.diasGracia == null) d.diasGracia = 3;
    // Planes: si todavía no están guardados, se muestran los de siempre
    const pl = PL();
    d.precios = pl.precios;
    if (d.diasPrueba == null) d.diasPrueba = pl.diasPrueba;
    if (d.maxPaginasPremium == null) d.maxPaginasPremium = pl.maxPaginas;
    if (d.registroAbierto == null) d.registroAbierto = true;
    d.creadores = Object.assign({ descuento: 10, basico: 2, premium: 2, inscripcion: true }, d.creadores || {});
    // Frenos del registro (la base de datos usa estos mismos valores por defecto)
    if (d.topeRegistrosHora == null) d.topeRegistrosHora = 100;
    if (d.topeRegistrosDia == null) d.topeRegistrosDia = 500;
    if (d.topeRegistrosConexion == null) d.topeRegistrosConexion = 6;
    // IA en el panel: los mismos valores por defecto que usa la base (sql/2026-12-10_ia_textos.sql).
    // El modelo vacío es «el de siempre», así un cambio de modelo en la base no queda tapado por uno guardado.
    d.ia = Object.assign({ activa: true, topeMes: 50, modeloTexto: "", precioEntrada: 0.3, precioSalida: 2.5, modeloFoto: "", precioFoto: 0.04 }, d.ia || {});
    d.ia.cupos = Object.assign({}, d.ia.cupos || {});
    // Las fotos con IA del asistente: los mismos de fábrica que la base (sql/2026-12-12b_ia_asistente.sql)
    const FABRICA = { prueba: { texto: 30, menu: 1, colores: 3, foto: 2 }, basico: { texto: 30, menu: 2, colores: 5, foto: 5 }, premium: { texto: 150, menu: 5, colores: 10, foto: 20 } };
    ["prueba", "basico", "premium"].forEach((p) => { d.ia.cupos[p] = Object.assign({}, FABRICA[p], d.ia.cupos[p] || {}); });
    d.ia.topeCuenta = Object.assign({ prueba: 0.3, basico: 0.3, premium: 3 }, d.ia.topeCuenta || {});
    const ed = EU.crearEditor({ raiz: () => d });
    const enlaceRegistro = location.origin + "/registro/";
    const copiarRegistro = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar enlace");
    copiarRegistro.addEventListener("click", () => EU.copiar(enlaceRegistro, copiarRegistro));
    const boton = h("button", { class: "btn", type: "button" }, "Guardar ajustes");
    boton.addEventListener("click", async () => {
      boton.disabled = true; boton.textContent = "Guardando";
      const malo = ["basico", "premium"].flatMap((p) => ["mensual", "anual"].map((c) => d.precios[p][c])).some((n) => !(Number(n) > 0));
      if (malo) { EU.aviso("Revisa los precios de los planes: ninguno puede quedar en cero.", true); boton.disabled = false; boton.textContent = "Guardar ajustes"; return; }
      d.ia.modeloTexto = String(d.ia.modeloTexto || "").trim();
      d.ia.modeloFoto = String(d.ia.modeloFoto || "").trim();
      const modeloMalo = (m) => m && !/^[a-z0-9][a-z0-9.-]{2,60}$/.test(m);
      const iaMala = modeloMalo(d.ia.modeloTexto) ? "El modelo de Google va en minúsculas y sin espacios. Ej: gemini-3.5-flash-lite"
        : modeloMalo(d.ia.modeloFoto) ? "El modelo de las fotos va en minúsculas y sin espacios. Ej: gemini-3.1-flash-image-preview"
        : !(Number(d.ia.topeMes) > 0) ? "El tope general de la IA no puede quedar en cero. Para pausarla, apágala."
        : !(Number(d.ia.precioFoto) > 0) ? "El precio de cada foto con IA no puede quedar en cero: con él se calculan los topes." : "";
      if (iaMala) { EU.aviso(iaMala, true); boton.disabled = false; boton.textContent = "Guardar ajustes"; return; }
      try {
        await api.guardarFila("eu_ajustes", { id: "eu", datos: d, actualizado: new Date().toISOString() }, "id");
        D.ajustes = EU.clonar(d);
        EU.aviso("Ajustes guardados.");
      } catch (err) { EU.aviso(err.message, true); }
      boton.disabled = false; boton.textContent = "Guardar ajustes";
    });
    return [titulo("Ajustes", "Tus datos, tus planes y cómo te pagan."),
      ...(C.avisos ? [seccionAvisos()] : []),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Tu marca")),
        ed.campos([
          { tipo: "texto", ruta: "marca", etiqueta: "Nombre de tu marca", max: 60 },
          { tipo: "telefono", ruta: "whatsapp", etiqueta: "Tu WhatsApp", ayuda: "Ahí te escriben los clientes desde su panel." },
          { tipo: "texto", ruta: "whatsappVisible", etiqueta: "Cómo se muestra tu número", max: 30, placeholder: "Ej: 0414-642-8665" },
        ])),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Planes y precios"), h("p", {}, "Lo que ven en la portada, en el registro y en el panel de cada cliente. Los precios nuevos valen para los próximos pagos.")),
        h("div", { class: "campos" },
          h("div", { class: "dos-col" },
            ed.campo({ tipo: "dinero", ruta: "precios.basico.mensual", etiqueta: "Básico, por mes" }),
            ed.campo({ tipo: "dinero", ruta: "precios.basico.anual", etiqueta: "Básico, por año" })),
          h("div", { class: "dos-col" },
            ed.campo({ tipo: "dinero", ruta: "precios.premium.mensual", etiqueta: "Pro, por mes" }),
            ed.campo({ tipo: "dinero", ruta: "precios.premium.anual", etiqueta: "Pro, por año" })),
          h("div", { class: "dos-col" },
            ed.campo({ tipo: "numero", ruta: "diasPrueba", etiqueta: "Días de prueba gratis", min: 1, max: 90, sufijo: "días" }),
            ed.campo({ tipo: "numero", ruta: "maxPaginasPremium", etiqueta: "Páginas incluidas en Pro", min: 1, max: 20, sufijo: "páginas", ayuda: "Contando la principal." })),
          h("div", { class: "dos-col" },
            ed.campo({ tipo: "dinero", ruta: "precios.extra.mensual", etiqueta: "Página adicional, por mes", ayuda: "Para cuentas Pro que quieren más páginas de las incluidas." }),
            ed.campo({ tipo: "dinero", ruta: "precios.extra.anual", etiqueta: "Página adicional, por año" })),
          ed.campo({ tipo: "interruptor", ruta: "registroAbierto", etiqueta: "Registro abierto", ayuda: "Cualquiera puede crear su página desde la portada y probarla gratis. Si lo apagas, solo tú creas clientes." }),
          h("div", { class: "dos-col" },
            ed.campo({ tipo: "numero", ruta: "topeRegistrosHora", etiqueta: "Registros por hora, como máximo", min: 10, max: 1000, sufijo: "por hora", si: { ruta: "registroAbierto" } }),
            ed.campo({ tipo: "numero", ruta: "topeRegistrosDia", etiqueta: "Registros por día, como máximo", min: 20, max: 5000, sufijo: "por día", si: { ruta: "registroAbierto" } })),
          ed.campo({ tipo: "numero", ruta: "topeRegistrosConexion", etiqueta: "Registros desde una misma conexión al día", min: 1, max: 50, sufijo: "cuentas", si: { ruta: "registroAbierto" },
            ayuda: "Frena a quien crea cuentas en masa. Si haces una charla o un evento donde varios se registran con el mismo wifi, súbelo ese día. Cuando se pasa un tope, el registro dice «Estamos recibiendo muchos registros» y se puede intentar más tarde." }),
          h("div", { class: "dato" }, h("div", { style: "flex:1;min-width:0" }, h("b", {}, "Enlace de registro"), h("p", { class: "suave chico", style: "overflow-wrap:anywhere" }, enlaceRegistro)), copiarRegistro))),
      seccionIA(ed),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Creadores"), h("p", {}, "Descuento para quien usa un código de creador (en cada pago) y comisión para el creador cada vez que ese cliente paga o renueva. La comisión es por mes pagado: 3 meses dan 3 veces la comisión y el plan anual da 10 veces.")),
        h("div", { class: "campos" },
          ed.campo({ tipo: "numero", ruta: "creadores.descuento", etiqueta: "Descuento con código", min: 0, max: 90, sufijo: "%" }),
          h("div", { class: "dos-col" },
            ed.campo({ tipo: "dinero", ruta: "creadores.basico", etiqueta: "Comisión si paga Básico" }),
            ed.campo({ tipo: "dinero", ruta: "creadores.premium", etiqueta: "Comisión si paga Pro" })),
          ed.campo({ tipo: "interruptor", ruta: "creadores.inscripcion", etiqueta: "Cualquiera puede hacerse afiliado", ayuda: "En " + location.host + "/afiliados/ la persona elige su código y le sale su enlace al momento; te aparece en Creadores como «Nuevo». Si lo apagas, esa página dice que por ahora no estás sumando afiliados." }))),
      h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Cobros")),
        ed.campos([
          { tipo: "interruptor", ruta: "autoSuspender", etiqueta: "Suspender solas las páginas vencidas", ayuda: "Todas las noches, a las 12:30 am, se suspenden las páginas que pasaron los días de gracia sin pagar. Las pruebas gratis que terminaron se suspenden siempre, sin días de gracia." },
          { tipo: "numero", ruta: "diasGracia", etiqueta: "Días de gracia", min: 0, max: 30, sufijo: "días", ayuda: "Cuántos días después del corte sigue visible la página." },
        ])),
      h("section", { class: "hoja" },
        ed.campos([{ tipo: "lista", ruta: "pagos", etiqueta: "Cómo te pagan tus clientes", item: "método", titulo: "metodo", prefijoId: "m", maximo: 8,
          ayuda: "Tus clientes ven estos datos en su panel, con botón para copiarlos.",
          nuevo: { metodo: "Nuevo método", datos: "" }, sub: "datos",
          campos: [
            { tipo: "texto", clave: "metodo", etiqueta: "Método", max: 40, requerido: true },
            { tipo: "area", clave: "datos", etiqueta: "Datos", max: 400, filas: 4, ayuda: "Un dato por línea, así: Banco: Venezuela" },
          ] }])),
      h("div", {}, boton)];
  }

  /* IA en el panel: lo que va del mes, si falta la clave de Gemini, y los cupos y topes por plan.
     La clave vive solo en los secretos de Supabase (GEMINI_API_KEY): ni aquí ni en la base. */
  function seccionIA(ed) {
    const dolares = (n) => (n > 0 && n < 1 ? "$" + n.toFixed(3) : EU.usd(n));
    const cifra = (n, t, tono) => h("div", { class: "cifra " + (tono || "") }, h("b", {}, String(n)), h("span", {}, t));
    const mes = h("div", { class: "ia-admin" }, h("p", { class: "suave" }, "Cargando lo que va del mes"));
    Promise.all([api.rpc("eu_admin_ia_mes", {}), api.funcion("eu-ia", { accion: "lista" }).catch(() => null)]).then(([m, l]) => {
      m = m || {};
      const costo = Number(m.costo) || 0, tope = Number(m.tope) || 0, cuentas = Array.isArray(m.cuentas) ? m.cuentas : [];
      mes.replaceChildren(...[
        l && l.lista === false ? h("p", { class: "banda ambar" }, "Falta la clave de Gemini. Ponla en Supabase, en Edge Functions › Secrets, con el nombre GEMINI_API_KEY. Mientras falte, tus clientes no ven los botones de IA.") : null,
        h("div", { class: "cifras" },
          cifra(Number(m.pedidos) || 0, "Textos escritos este mes"),
          cifra(dolares(costo), "Gastado, de un tope de " + EU.usd(tope), tope && costo >= tope * 0.8 ? "ambar" : ""),
          cifra(Number(m.fallos) || 0, "No salieron (no gastan cupo)")),
        cuentas.length
          ? h("div", { class: "campanas" }, h("h3", {}, "Los que más la usan este mes"),
            h("table", { class: "tabla" },
              h("thead", {}, h("tr", {}, h("th", {}, "Negocio"), h("th", {}, "Textos"), h("th", {}, "Gasto"))),
              h("tbody", {}, cuentas.map((c) => h("tr", {}, h("td", {}, String(c.nombre || c.slug || "")), h("td", {}, String(Number(c.pedidos) || 0)), h("td", {}, dolares(Number(c.costo) || 0)))))))
          : h("p", { class: "suave" }, "Nadie ha usado la IA este mes."),
      ].filter(Boolean));
    }).catch((e) => mes.replaceChildren(h("p", { class: "banda rojo" }, "No se pudo ver lo que va del mes: " + e.message)));
    const plan = (p, nombre) => h("div", { class: "dos-col" },
      ed.campo({ tipo: "numero", ruta: "ia.cupos." + p + ".texto", etiqueta: nombre + ": textos al mes", min: 0, max: 100000, sufijo: "textos" }),
      ed.campo({ tipo: "dinero", usd: true, ruta: "ia.topeCuenta." + p, etiqueta: nombre + ": tope al mes", ayuda: p === "prueba" ? "En dólares, lo máximo que gasta una cuenta aunque le queden textos." : null }),
      ed.campo({ tipo: "numero", ruta: "ia.cupos." + p + ".menu", etiqueta: nombre + ": menús en foto al mes", min: 0, max: 1000, sufijo: "fotos" }),
      ed.campo({ tipo: "numero", ruta: "ia.cupos." + p + ".colores", etiqueta: nombre + ": colores del logo al mes", min: 0, max: 1000, sufijo: "veces" }),
      ed.campo({ tipo: "numero", ruta: "ia.cupos." + p + ".foto", etiqueta: nombre + ": fotos con IA al mes", min: 0, max: 1000, sufijo: "fotos", ayuda: p === "prueba" ? "Fotos de productos que hace el asistente. Con 0, ese plan no las ve." : null }));
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "IA en el panel"),
        h("p", {}, "Tus clientes escriben con IA las descripciones de sus productos y servicios y las respuestas de sus preguntas frecuentes. Un texto es un toque en el botón: una descripción, las que faltan de una lista (hasta 10) o un grupo de preguntas sugeridas. También pueden llenar su lista de productos con una foto de su menú y sacar los colores de su página de su logo. En la sección Asistente IA de su panel chatean con la IA para agregar, cambiar o quitar productos (cada mensaje gasta un texto; si manda fotos de su menú, una lectura de menú) y le piden fotos de sus productos. Cada cosa tiene su propio cupo. Lo que falla no gasta cupo. Google le cobra el uso a tu clave de Gemini; las fotos con IA necesitan que tu cuenta de Google tenga la facturación activa.")),
      mes,
      h("div", { class: "campos" },
        ed.campo({ tipo: "interruptor", ruta: "ia.activa", etiqueta: "IA encendida", ayuda: "Si la apagas, los botones de IA desaparecen de todos los paneles." }),
        plan("prueba", "Prueba gratis"),
        plan("basico", "Básico"),
        plan("premium", "Pro"),
        ed.campo({ tipo: "dinero", usd: true, ruta: "ia.topeMes", etiqueta: "Tope general del mes", ayuda: "Lo máximo que puede gastar la IA en un mes sumando todas las cuentas. Si se llega, la IA se pausa hasta el día 1." }),
        h("div", { class: "dos-col" },
          ed.campo({ tipo: "dinero", usd: true, ruta: "ia.precioEntrada", etiqueta: "Precio de Google: lo que entra", ayuda: "En dólares por millón de tokens. Con estos precios se calcula el gasto y se aplican los topes." }),
          ed.campo({ tipo: "dinero", usd: true, ruta: "ia.precioSalida", etiqueta: "Precio de Google: lo que sale", ayuda: "En dólares por millón de tokens." })),
        ed.campo({ tipo: "texto", ruta: "ia.modeloTexto", etiqueta: "Modelo de Google", max: 60, usuario: true, placeholder: "gemini-3.5-flash-lite", ayuda: "Déjalo vacío para usar el de siempre. Si lo cambias, pon también sus precios." }),
        h("div", { class: "dos-col" },
          ed.campo({ tipo: "texto", ruta: "ia.modeloFoto", etiqueta: "Modelo de las fotos (Google)", max: 60, usuario: true, placeholder: "gemini-3.1-flash-image-preview", ayuda: "Déjalo vacío para usar el de siempre (si uno no está, se prueba el siguiente)." }),
          ed.campo({ tipo: "dinero", usd: true, ruta: "ia.precioFoto", etiqueta: "Precio de Google por cada foto", ayuda: "En dólares. Con este precio las fotos gastan del tope de cada cuenta y del general." }))));
  }

  /* ---------- Avisos al teléfono ----------
     El navegador se suscribe al servicio de avisos (Web Push) y la suscripción se guarda en eu_avisos.
     Cuando un cliente reporta un pago, la función eu-avisos le manda la notificación a cada dispositivo. */
  const AV = {
    soportado: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
    ios: /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    instalada: matchMedia("(display-mode: standalone)").matches || navigator.standalone === true,
    activo: false,
  };
  const bytesDe = (b64u) => {
    const t = String(b64u).replace(/-/g, "+").replace(/_/g, "/");
    return Uint8Array.from(atob(t + "=".repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0));
  };
  function nombreDispositivo() {
    const u = navigator.userAgent;
    const so = /Android/.test(u) ? "Android" : AV.ios ? "iPhone o iPad" : /Windows/.test(u) ? "Windows" : /Mac OS X/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "Otro equipo";
    const nav = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "navegador";
    return so + " · " + nav;
  }
  async function suscripcionActual() {
    const reg = await navigator.serviceWorker.getRegistration("/admin/");
    return reg ? reg.pushManager.getSubscription() : null;
  }
  async function revisarAvisos() {
    AV.activo = false;
    if (!AV.soportado) return false;
    try { AV.activo = Notification.permission === "granted" && !!(await suscripcionActual()); } catch (_) { /* sin avisos */ }
    return AV.activo;
  }
  async function activarAvisos() {
    const permiso = await Notification.requestPermission();
    if (permiso !== "granted") {
      throw new Error(permiso === "denied"
        ? "Este navegador tiene bloqueados los avisos de esta página. Toca el candado junto a la dirección, permite las notificaciones y prueba de nuevo."
        : "No diste permiso para los avisos.");
    }
    const reg = await navigator.serviceWorker.register("/admin/sw.js", { scope: "/admin/" });
    await navigator.serviceWorker.ready;
    const { clave } = await api.funcion("eu-avisos", { accion: "clave" });
    const llave = bytesDe(clave);
    let sub = await reg.pushManager.getSubscription();
    // Una suscripción hecha con otra clave ya no sirve: se rehace
    const vieja = sub && sub.options && sub.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
    if (sub && vieja && (vieja.length !== llave.length || vieja.some((b, i) => b !== llave[i]))) { await sub.unsubscribe(); sub = null; }
    if (!sub) {
      try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave }); }
      catch (_) { throw new Error("Este navegador no pudo conectarse al servicio de avisos. Revisa tu internet o prueba con Chrome."); }
    }
    const j = sub.toJSON();
    await api.guardarFila("eu_avisos", { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, dispositivo: nombreDispositivo() }, "endpoint");
    AV.activo = true;
  }
  async function desactivarAvisos() {
    const sub = await suscripcionActual();
    if (sub) {
      await api.borrar("eu_avisos", "endpoint=eq." + encodeURIComponent(sub.endpoint)).catch(() => { /* ya no estaba */ });
      await sub.unsubscribe();
    }
    AV.activo = false;
  }
  async function probarAviso() {
    const r = await api.funcion("eu-avisos", { accion: "prueba" });
    if (r && r.enviados > 0) EU.aviso("Aviso de prueba enviado. Te llega en unos segundos.");
    else if (r && !r.dispositivos) EU.aviso("No quedó ningún dispositivo con avisos. Actívalos de nuevo.", true);
    else EU.aviso("El servicio de avisos no aceptó el envío. Desactiva los avisos y vuelve a activarlos.", true);
  }
  // Botón que hace algo y vuelve a pintar; mientras tanto se bloquea para no repetir el toque
  function botonAviso(texto, clase, accion, despues) {
    const b = h("button", { class: "btn " + (clase || ""), type: "button" }, texto);
    b.addEventListener("click", async () => {
      b.disabled = true;
      try { await accion(); } catch (err) { EU.aviso(err.message || "No se pudo.", true); }
      b.disabled = false;
      if (despues) despues();
    });
    return b;
  }
  // Invitación en el Resumen mientras este dispositivo no tenga los avisos
  function invitarAvisos() {
    if (!C.avisos || !AV.soportado || AV.activo) return null;
    return h("section", { class: "hoja aviso-invita" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Entérate al momento cuando te paguen"),
        h("p", {}, "Activa los avisos y te llega una notificación a este dispositivo cada vez que un cliente reporta un pago.")),
      h("div", { class: "acciones" }, botonAviso("Activar avisos", "", async () => { await activarAvisos(); EU.aviso("Avisos activados en este dispositivo."); }, pintarSeccion)));
  }
  function seccionAvisos() {
    const caja = h("section", { class: "hoja" });
    const cab = h("div", { class: "hoja-cab" }, h("h2", {}, "Avisos de pagos"),
      h("p", {}, "Una notificación en tu teléfono o computadora cada vez que un cliente reporta un pago, aunque tengas el panel cerrado."));
    async function llenar() {
      if (!AV.soportado) {
        caja.replaceChildren(cab, h("p", { class: "banda ambar" }, AV.ios && !AV.instalada
          ? "En iPhone, primero agrega este panel a tu pantalla de inicio: toca Compartir y luego \"Agregar a inicio\". Ábrelo desde ese ícono y vuelve a esta sección."
          : "Este navegador no puede recibir avisos. Abre el panel con Chrome."));
        return;
      }
      await revisarAvisos();
      let lista = [];
      try { lista = (await api.select("eu_avisos", "select=id,dispositivo,creado&order=creado.desc")) || []; } catch (_) { /* se muestra sin la lista */ }
      const estado = AV.activo
        ? h("p", { class: "banda verde" }, "Los avisos están activados en este dispositivo.")
        : h("p", { class: "banda azul" }, lista.length ? "En este dispositivo no están activados." : "Todavía no los activas en ningún dispositivo.");
      const botones = AV.activo
        ? [botonAviso("Mandar aviso de prueba", "", probarAviso, llenar), botonAviso("Desactivar aquí", "btn-sec", async () => { await desactivarAvisos(); EU.aviso("Avisos desactivados en este dispositivo."); }, llenar)]
        : [botonAviso("Activar avisos", "", async () => { await activarAvisos(); EU.aviso("Avisos activados en este dispositivo."); }, llenar)];
      caja.replaceChildren(...[cab, estado, h("div", { class: "acciones" }, botones),
        lista.length ? h("p", { class: "suave chico" }, "Dispositivos con avisos: " + lista.map((x) => (x.dispositivo || "Dispositivo") + " (desde el " + EU.fecha(x.creado) + ")").join(", ") + ".") : null,
        h("p", { class: "suave chico" }, "Actívalos en cada dispositivo donde quieras recibirlos. En el teléfono, usa Chrome y deja que la página muestre notificaciones.")].filter((n) => n != null));
    }
    llenar();
    return caja;
  }
  // Al tocar una notificación con el panel abierto, el aviso manda directo a Pagos con los datos al día
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (!e.data || e.data.eu !== "aviso") return;
      if (!api.conectado) return;
      // un registro nuevo abre Clientes > En prueba; un pago, la lista de pagos
      if (String(e.data.url || "").includes("#clientes")) { D.seccion = "clientes"; D.filtro = "prueba"; } else D.seccion = "pagos";
      cargar();
    });
  }
  addEventListener("hashchange", () => { if (["#pagos", "#clientes", "#novedades"].includes(location.hash) && api.conectado) cargar(); });

  /* ---------- Arranque ---------- */
  EU.reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (api.conectado) cargar(); else pantallaEntrada();
})();
