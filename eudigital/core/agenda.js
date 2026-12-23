/* Agenda de citas compartida por las plantillas con citas (Consultorio y Barbería).
   - EU.agenda.cargar(dias): trae las horas ocupadas de la página (sin datos personales).
   - EU.agenda.libre(inicio, fin, recurso, cupo): ¿cabe una cita ahí? Un turno por profesional:
     si eligen a alguien, esa persona no puede tener otra cita encima; en total no puede haber más
     citas a la vez que profesionales; un bloqueo del dueño ocupa a esa persona o a todo el negocio.
   - EU.agenda.reservar(datos): aparta la hora (la base de datos lo vuelve a revisar con candado) y le
     pide a la función eu-avisos que le avise al dueño en su teléfono (si activó los avisos en su panel).
   Solo funciona en páginas publicadas: en las demos y en la vista previa del panel no se guarda nada. */
(function () {
  "use strict";
  const EU = (window.EU = window.EU || {});
  const C = window.EU_CONFIG || {};
  const BASE = String(C.supabaseUrl || "").replace(/\/+$/, "");
  let ocupadas = [], cargadas = 0, cargando = null;
  const activa = () => !!(BASE && EU.sitio && !EU.sitio.demo && EU.sitio.id && !EU.enPanel);

  async function rpc(nombre, args) {
    let r;
    try {
      r = await fetch(BASE + "/rest/v1/rpc/" + nombre, {
        method: "POST",
        headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" },
        body: JSON.stringify(args),
      });
    } catch (_) { const e = new Error("Sin conexión"); e.red = true; throw e; }
    const t = await r.text();
    let d = null;
    try { d = t ? JSON.parse(t) : null; } catch (_) { d = null; }
    if (!r.ok) { const e = new Error((d && (d.message || d.hint)) || "No se pudo conectar"); e.status = r.status; e.red = r.status >= 500; throw e; }
    return d;
  }

  // «Nueva cita: Ana Pérez · mar 1 dic, 10:00 am» en el teléfono del dueño. Si falla, la cita igual quedó.
  function avisarDueno(id) {
    if (!C.avisos || !id) return;
    try {
      fetch(BASE + "/functions/v1/eu-avisos", {
        method: "POST", keepalive: true,
        headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" },
        body: JSON.stringify({ accion: "cita", cita: String(id) }),
      }).catch(() => { /* sin aviso */ });
    } catch (_) { /* sin aviso */ }
  }

  EU.agenda = {
    get activa() { return activa(); },
    // Horas ocupadas de hoy a «dias» días. Se reusa lo traído hace menos de 45 segundos.
    cargar(dias, forzar) {
      if (!activa()) return Promise.resolve(ocupadas);
      if (!forzar && Date.now() - cargadas < 45000) return Promise.resolve(ocupadas);
      if (cargando) return cargando;
      const desde = new Date();
      cargando = rpc("eu_horas_ocupadas", {
        p_sitio: EU.sitio.id, p_desde: desde.toISOString(),
        p_hasta: new Date(desde.getTime() + (Math.max(1, Number(dias) || 30) + 1) * 86400000).toISOString(),
      }).then((filas) => {
        ocupadas = (filas || []).map((x) => ({ ini: Date.parse(x.inicio), fin: Date.parse(x.fin), recurso: String(x.recurso || ""), bloqueo: !!x.bloqueo }));
        cargadas = Date.now();
        return ocupadas;
      }).catch(() => ocupadas).finally(() => { cargando = null; });
      return cargando;
    },
    libre(ini, fin, recurso, cupo) {
      const encima = ocupadas.filter((o) => o.ini < fin && o.fin > ini);
      if (encima.some((o) => o.bloqueo && (!o.recurso || o.recurso === recurso))) return false;
      if (recurso && encima.some((o) => !o.bloqueo && o.recurso === recurso)) return false;
      return encima.length < Math.max(1, cupo || 1);
    },
    reservar(datos) {
      return rpc("eu_reservar_cita", datos).then((id) => {
        ocupadas.push({ ini: Date.parse(datos.p_inicio), fin: Date.parse(datos.p_fin), recurso: datos.p_recurso || "", bloqueo: false });
        avisarDueno(id);
        if (EU.sellos) EU.sellos.cita(id); // el sello de esa cita queda por confirmar (core/sellos.js)
        return id;
      });
    },
    // «Esa hora ya se ocupó»: hay que volver a pintar las horas
    esOcupada(err) { return /ocup/i.test(String((err && err.message) || "")); },
  };
})();
