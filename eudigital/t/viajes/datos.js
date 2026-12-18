/* Plantilla Viajes y turismo («Pasaporte de viajero»): la agencia es un pasaporte abierto. Arriba la tapa con el
   nombre; en la hoja, cada salida (avión, autobús, ferry o van) es un sello de tinta con su ruta, fecha, hora,
   precio y los puestos que quedan. Los paquetes y full days son visas con su foto, qué incluye y el itinerario.
   El cliente arma su reserva (pasajeros y extras) y la manda por WhatsApp; la agencia confirma el puesto.
   Aquí están los datos de fábrica, los colores de pasaporte y lo que el dueño edita desde su panel. */
(function () {
  const K = window.EU_CATALOGOS;
  const IMG = "/t/viajes/img/";
  const f = (n) => IMG + n + "-g.webp";

  /* ───────── Fechas ─────────
     Hoy en la zona del negocio (en el panel y en la página), o la del teléfono si todavía no se sabe */
  const hoyISO = () => { try { if (window.EU && EU.hoyISO) return EU.hoyISO(); } catch (_) { /* sin zona todavía */ } const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const iso = (y, m, d) => y + "-" + String(m).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  const valida = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCFullYear() === y && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
  const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  // Una fecha escrita por el dueño («27/12», «27/12/2026», «27 dic», «2026-12-27») → «AAAA-MM-DD» o «».
  // Sin año, es la próxima vez que llega ese día (lo de hace menos de 2 meses se toma como ya pasado).
  function fechaDe(txt, hoy) {
    const t = String(txt == null ? "" : txt).trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (!t) return "";
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
    if (m) return valida(+m[1], +m[2], +m[3]) ? iso(+m[1], +m[2], +m[3]) : "";
    let d, mes, y = 0;
    m = /^(\d{1,2})\s*[/.-]\s*(\d{1,2})(?:\s*[/.-]\s*(\d{2,4}))?$/.exec(t);
    if (m) { d = +m[1]; mes = +m[2]; y = m[3] ? +m[3] : 0; }
    else {
      m = /^(\d{1,2})\s*(?:de\s+)?([a-z]{3})[a-z]*\.?(?:\s*(?:de\s+)?(\d{4}))?$/.exec(t);
      if (!m || MESES.indexOf(m[2]) < 0) return "";
      d = +m[1]; mes = MESES.indexOf(m[2]) + 1; y = m[3] ? +m[3] : 0;
    }
    if (y && y < 100) y += 2000;
    const h = hoy || hoyISO(), ya = +h.slice(0, 4);
    if (!y) {
      y = ya;
      const atras = (Date.parse(h + "T12:00:00Z") - Date.UTC(y, mes - 1, d, 12)) / 864e5;
      if (atras > 60) y++;
    }
    return valida(y, mes, d) ? iso(y, mes, d) : "";
  }
  // Las fechas de un paquete que todavía no pasaron: [{ txt, iso }] en orden
  function fechasDe(p, hoy) {
    const h = hoy || hoyISO(), vistas = new Set();
    return (Array.isArray(p && p.fechas) ? p.fechas : [])
      .map((x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim().slice(0, 20))
      .map((txt) => ({ txt, iso: fechaDe(txt, h) }))
      .filter((x) => x.iso && x.iso >= h && !vistas.has(x.iso) && vistas.add(x.iso))
      .sort((a, b) => (a.iso < b.iso ? -1 : 1))
      .slice(0, 12);
  }
  // Fechas de la muestra: siempre a partir de hoy, para que la demo nunca se vea vieja
  const dia = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const corta = (n) => { const x = dia(n); return Number(x.slice(8, 10)) + "/" + Number(x.slice(5, 7)); };

  const TRANSPORTES = [
    { id: "avion", nombre: "Avión" },
    { id: "bus", nombre: "Autobús" },
    { id: "barco", nombre: "Ferry o lancha" },
    { id: "van", nombre: "Van o carro" },
  ];
  // El nombre de una salida para el panel y el stock: «Caracas → Porlamar, 27/12 07:30»
  const nombreSalida = (s) => {
    if (!s) return "";
    const r = [s.origen, s.destino].map((x) => String(x || "").trim()).filter(Boolean).join(" → ");
    const fe = /^\d{4}-\d{2}-\d{2}$/.test(String(s.fecha || "")) ? Number(s.fecha.slice(8, 10)) + "/" + Number(s.fecha.slice(5, 7)) : "";
    return [r || "Salida", [fe, String(s.hora || "").trim()].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  };

  const salida = (id, tipo, origen, origenCod, destino, destinoCod, n, hora, llegada, precio, precioNino, extra) => Object.assign({
    id, tipo, origen, origenCod, destino, destinoCod, fecha: dia(n), hora, llegada, fechaVuelta: "", horaVuelta: "",
    compania: "", precio, precioNino, equipaje: "", incluye: [], nota: "", destacado: false, agotado: false,
  }, extra || {});
  const paquete = (id, tipo, nombre, destino, duracion, fotos, precio, precioNino, extra) => Object.assign({
    id, tipo, nombre, destino, duracion, fotos: fotos.map(f), precio, precioNino, antes: 0, fechas: [], desc: "",
    incluye: [], noIncluye: [], itinerario: [], destacado: false, agotado: false,
  }, extra || {});

  // Los colores de los pasaportes de verdad: cambian la tapa; la hoja y las tintas de los sellos se quedan
  const tapa = (fondo, hondo, oro, hoja, hoja2, trama) => Object.assign({ "--tapa": fondo, "--tapa-hondo": hondo, "--oro": oro },
    hoja ? { "--hoja": hoja, "--hoja-2": hoja2, "--trama": trama } : {});

  const P = {
    id: "viajes",
    nombre: "Viajes y turismo",
    rubro: "Agencias de viajes y turismo",
    descripcion: "Tu agencia como un pasaporte: cada salida es un sello con su ruta, fecha, hora, precio y los puestos que quedan. Paquetes y full days con lo que incluyen y su itinerario. Tu cliente elige, dice cuántos viajan y te manda la reserva por WhatsApp para que se la confirmes.",
    ideal: "Agencias de viajes, venta de boletos aéreos y de autobús, paquetes turísticos y full days",
    puntos: ["Salidas con fecha y hora acordadas con la compañía", "Puestos por salida: se descuentan con cada reserva", "Paquetes y full days con qué incluye y su itinerario", "«Cotiza tu boleto» para las rutas que no están en la lista"],
    mascotas: ["avion", "maleta", "sol"],
    mascota: "",
    sinTipos: true,
    vitrina: false, // la tapa del pasaporte ya es la portada
    tipoNegocio: "TravelAgency",
    nombreDemo: "Rumbo Viajes",
    vistaPrevia: "/t/viajes/vista.webp",
    varFuente: "--f-titulos",
    botones: ".reservar, .enviar, .seguir, .ver, .cotizar-btn, .visa-ver",
    vistas: [],
    galeria: [],
    transportes: TRANSPORTES,
    textosPanel: {
      pedidos: "Mis reservas", pedidosIntro: "Las reservas que te mandan desde tu página y los viajes más pedidos.",
      whatsapp: "WhatsApp que recibe las reservas", pasoCatalogo: "Pon tus salidas con fecha, hora y precio, y tus paquetes",
      avisoCerrado: "Puedes mandar tu reserva y te respondemos apenas abramos.",
      boton: "Mira nuestras salidas", escanea: "Escanea y reserva tu viaje", compartir: "Mira nuestras próximas salidas:", frase: "Elige tu salida, di cuántos viajan y reserva por WhatsApp.",
    },
    temas: [
      { id: "vinotinto", nombre: "Pasaporte vinotinto", muestra: ["#5A1A2B", "#EAF2EF", "#D9A64A"], modo: "light" },
      { id: "azul", nombre: "Pasaporte azul", muestra: ["#182A5E", "#EAEFF7", "#D9A64A"], modo: "light",
        vars: tapa("#182A5E", "#0F1C44", "#DDB05A", "#EAEFF7", "#DCE3F0", "#C9D4EA") },
      { id: "verde", nombre: "Pasaporte verde", muestra: ["#1C4636", "#EBF1E3", "#D9A64A"], modo: "light",
        vars: tapa("#1C4636", "#123126", "#DDB05A", "#EBF1E3", "#DEE7D3", "#CCDABC") },
      { id: "negro", nombre: "Pasaporte negro", muestra: ["#1E1E24", "#ECECF0", "#C9A55A"], modo: "light",
        vars: tapa("#1E1E24", "#121216", "#CFAE66", "#ECECF0", "#E0E0E6", "#D0D0D9") },
      { id: "noche", nombre: "Noche (oscuro)", muestra: ["#3E1220", "#0F1A1E", "#E2B864"], modo: "dark",
        vars: {
          "--tapa": "#3E1220", "--tapa-hondo": "#2A0B15", "--oro": "#E2B864", "--sobre-tapa": "#F5E9E4", "--sobre-tapa-2": "#D9C3BC",
          "--hoja": "#0F1A1E", "--hoja-2": "#142328", "--trama": "#1D2F35", "--papel": "#16262B", "--tinta": "#E6EFEC", "--gris": "#A6B8B4", "--regla": "#2B3F45",
          "--azul": "#93ADFF", "--verde": "#6AD7AE", "--violeta": "#C6A8F4", "--rojo": "#FF8DA0", "--cafe": "#E9B27A",
          "--accion": "#E2B864", "--sobre-accion": "#2A1A04",
        } },
    ],
    colorear(c, col) {
      const v = {};
      if (c.principal) {
        // La tapa: un color claro se oscurece hasta que la letra clara se lea encima
        let t = c.principal;
        for (let i = 0; i < 12 && col.luz(t) > 0.12; i++) t = col.mezclar(t, "#000000", 0.18);
        v["--tapa"] = t;
        v["--tapa-hondo"] = col.mezclar(t, "#000000", 0.3);
        v["--accion"] = t;
        v["--sobre-accion"] = col.sobre(t);
      }
      if (c.acento) {
        // La tinta de la tapa (el nombre y el emblema): un acento oscuro se aclara para que se lea sobre la tapa
        let a = c.acento;
        for (let i = 0; i < 12 && col.luz(a) < 0.3; i++) a = col.mezclar(a, "#ffffff", 0.16);
        v["--oro"] = a;
      }
      if (c.fondo) {
        if (col.luz(c.fondo) < 0.25) {
          // Fondo oscuro: la hoja de noche de ese tono, con la letra clara y las tintas aclaradas
          const h = c.fondo;
          Object.assign(v, { "--hoja": h, "--hoja-2": col.mezclar(h, "#ffffff", 0.05), "--trama": col.mezclar(h, "#ffffff", 0.1), "--papel": col.mezclar(h, "#ffffff", 0.06),
            "--tinta": "#ECF2EF", "--gris": "#AEBEBA", "--regla": col.mezclar(h, "#ffffff", 0.18),
            "--azul": "#93ADFF", "--verde": "#6AD7AE", "--violeta": "#C6A8F4", "--rojo": "#FF8DA0", "--cafe": "#E9B27A" });
        } else {
          // Fondo claro: la hoja siempre pálida (si el color es fuerte, se aclara), con su trama del mismo tono
          let h = c.fondo;
          for (let i = 0; i < 12 && col.luz(h) < 0.78; i++) h = col.mezclar(h, "#ffffff", 0.22);
          Object.assign(v, { "--hoja": h, "--hoja-2": col.mezclar(h, "#000000", 0.05), "--trama": col.mezclar(h, "#000000", 0.12), "--papel": col.mezclar(h, "#ffffff", 0.6) });
        }
      }
      return v;
    },
    agotados: [
      { ruta: "salidas", titulo: "Salidas", nombreDe: nombreSalida, ayuda: "Enciende la salida que ya se llenó. En la página sale el sello con «Agotado»." },
      { ruta: "paquetes", titulo: "Paquetes y full days" },
    ],
    // Puestos por salida y cupos por fecha de cada paquete (las fechas que todavía no pasan)
    stock: [
      { ruta: "salidas", titulo: "Puestos por salida", nombreDe: nombreSalida },
      { ruta: "paquetes", titulo: "Cupos de los paquetes (por fecha)", variantes: (p) => fechasDe(p).map((x) => x.txt) },
    ],
    secciones: [
      {
        id: "salidas", titulo: "Salidas", intro: "Los viajes con fecha y hora ya acordadas con la compañía (aerolínea, línea de autobús, ferry o van). Cada salida sale como un sello en tu página. Las que ya pasaron se esconden solas.",
        campos: [
          { tipo: "lista", ruta: "salidas", etiqueta: "Próximas salidas", item: "salida", tituloDe: nombreSalida, precio: "precio", prefijoId: "s", maximo: 40,
            ayuda: "Para llevar la cuenta de los puestos, ve a Stock y pon cuántos hay en cada salida: cada reserva los descuenta y en 0 sale agotada.",
            nuevo: { tipo: "avion", origen: "", origenCod: "", destino: "", destinoCod: "", fecha: "", hora: "", llegada: "", fechaVuelta: "", horaVuelta: "", compania: "", precio: 0, precioNino: 0, equipaje: "", incluye: [], nota: "", destacado: false, agotado: false },
            campos: [
              { tipo: "selector", clave: "tipo", etiqueta: "Transporte", opciones: TRANSPORTES },
              { tipo: "texto", clave: "origen", etiqueta: "Sale de", max: 30, requerido: true, placeholder: "Ej: Caracas" },
              { tipo: "texto", clave: "origenCod", etiqueta: "Código de la salida (opcional)", max: 4, placeholder: "Ej: CCS", ayuda: "3 letras, como en los boletos. Si lo dejas vacío, se usan las primeras letras de la ciudad." },
              { tipo: "texto", clave: "destino", etiqueta: "Llega a", max: 30, requerido: true, placeholder: "Ej: Porlamar" },
              { tipo: "texto", clave: "destinoCod", etiqueta: "Código del destino (opcional)", max: 4, placeholder: "Ej: PMV" },
              { tipo: "fecha", clave: "fecha", etiqueta: "Fecha de salida" },
              { tipo: "texto", clave: "hora", etiqueta: "Hora de salida", max: 5, placeholder: "Ej: 07:30", ayuda: "La hora acordada con la compañía, en formato de 24 horas (19:30 son las 7:30 de la noche)." },
              { tipo: "texto", clave: "llegada", etiqueta: "Hora de llegada (opcional)", max: 5, placeholder: "Ej: 08:15" },
              { tipo: "fecha", clave: "fechaVuelta", etiqueta: "Fecha de regreso (opcional)", ayuda: "Solo si el precio es de ida y vuelta." },
              { tipo: "texto", clave: "horaVuelta", etiqueta: "Hora de regreso (opcional)", max: 5, placeholder: "Ej: 16:00" },
              { tipo: "texto", clave: "compania", etiqueta: "Compañía o tipo de servicio (opcional)", max: 40, placeholder: "Ej: Vuelo directo, Bus ejecutivo" },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio por adulto" },
              { tipo: "dinero", clave: "precioNino", etiqueta: "Precio por niño (opcional)", ayuda: "De 2 a 11 años. Déjalo en 0 si los niños pagan igual que un adulto." },
              { tipo: "texto", clave: "equipaje", etiqueta: "Equipaje (opcional)", max: 80, placeholder: "Ej: 1 maleta de 23 kg y 1 bolso de mano" },
              { tipo: "etiquetas", clave: "incluye", etiqueta: "Incluye (opcional)", max: 6, largo: 40, placeholder: "Ej: Merienda a bordo" },
              { tipo: "area", clave: "nota", etiqueta: "Nota (opcional)", max: 200, placeholder: "Ej: Presentarse 2 horas antes en el aeropuerto." },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacada", ayuda: "Sale primero en tu página." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotada", ayuda: "El sello sigue a la vista con «Agotado», pero no se puede reservar." },
            ] },
        ],
      },
      {
        id: "paquetes", titulo: "Paquetes y full days", intro: "Viajes armados con todo incluido o paseos de un día. Salen como visas con su foto, lo que incluyen y el itinerario.",
        campos: [
          { tipo: "lista", ruta: "paquetes", etiqueta: "Paquetes y full days", item: "paquete", titulo: "nombre", fotoDe: ["fotos.0"], precio: "precio", prefijoId: "p", maximo: 24,
            nuevo: { tipo: "paquete", nombre: "Paquete nuevo", destino: "", duracion: "", fotos: [], precio: 0, precioNino: 0, antes: 0, fechas: [], desc: "", incluye: [], noIncluye: [], itinerario: [], destacado: false, agotado: false },
            campos: [
              { tipo: "selector", clave: "tipo", etiqueta: "Tipo", opciones: [{ id: "paquete", nombre: "Paquete" }, { id: "fullday", nombre: "Full day" }] },
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 50, requerido: true, placeholder: "Ej: Los Roques 3 días y 2 noches" },
              { tipo: "texto", clave: "destino", etiqueta: "Destino", max: 40, placeholder: "Ej: Archipiélago de Los Roques" },
              { tipo: "texto", clave: "duracion", etiqueta: "Duración", max: 30, placeholder: "Ej: 3 días y 2 noches" },
              { tipo: "fotos", clave: "fotos", etiqueta: "Fotos", max: 1600, maximo: 6, ayuda: "Hasta 6. La primera sale en la visa; mejor horizontales." },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio por persona" },
              { tipo: "dinero", clave: "precioNino", etiqueta: "Precio por niño (opcional)", ayuda: "Déjalo en 0 si los niños pagan igual." },
              { tipo: "dinero", clave: "antes", etiqueta: "Precio de antes (opcional)", ayuda: "Para las ofertas: sale tachado. Déjalo en 0 si no está en oferta." },
              { tipo: "etiquetas", clave: "fechas", etiqueta: "Fechas de salida", max: 12, largo: 12, placeholder: "Ej: 27/12",
                ayuda: "Escribe cada fecha como día/mes (27/12) y toca Enter. Las que pasan se esconden solas. Si lo dejas vacío, el cliente elige la fecha que quiera." },
              { tipo: "area", clave: "desc", etiqueta: "Descripción", max: 400, placeholder: "Qué van a vivir, cómo es el lugar y para quién es ideal." },
              { tipo: "etiquetas", clave: "incluye", etiqueta: "Incluye", max: 10, largo: 60, placeholder: "Ej: Vuelo ida y vuelta" },
              { tipo: "etiquetas", clave: "noIncluye", etiqueta: "No incluye (opcional)", max: 8, largo: 60, placeholder: "Ej: Bebidas alcohólicas" },
              { tipo: "pares", clave: "itinerario", etiqueta: "Itinerario (opcional)", max: 8, boton: "Agregar día", placeholderA: "Ej: Día 1", placeholderB: "Ej: Llegada, posada y tarde de playa" },
              { tipo: "interruptor", clave: "destacado", etiqueta: "Destacado", ayuda: "Sale primero." },
              { tipo: "interruptor", clave: "agotado", etiqueta: "Agotado", ayuda: "Sigue a la vista, pero no se puede reservar." },
            ] },
        ],
      },
      {
        id: "reserva", titulo: "Reservas", intro: "Los extras que puede sumar el cliente, cuánto se paga para apartar, los requisitos y las preguntas de siempre.",
        campos: [
          { tipo: "lista", ruta: "extras", etiqueta: "Extras", item: "extra", titulo: "nombre", precio: "precio", prefijoId: "x", maximo: 12,
            ayuda: "Lo que el cliente puede sumar a su viaje: maleta extra, traslado, seguro…",
            nuevo: { nombre: "Extra nuevo", precio: 0, por: "persona", para: "todo" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 40, requerido: true, placeholder: "Ej: Traslado al aeropuerto" },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio" },
              { tipo: "selector", clave: "por", etiqueta: "Se cobra", opciones: [{ id: "persona", nombre: "Por persona" }, { id: "viaje", nombre: "Por viaje" }] },
              { tipo: "selector", clave: "para", etiqueta: "Se ofrece en", opciones: [{ id: "todo", nombre: "Todo" }, { id: "salidas", nombre: "Salidas" }, { id: "paquetes", nombre: "Paquetes" }] },
            ] },
          { tipo: "numero", ruta: "reserva.abono", etiqueta: "Para apartar se paga", min: 0, max: 100, sufijo: "%", ayuda: "El cliente ve cuánto paga para apartar su puesto. Ponlo en 0 si se paga todo de una vez, o en 100 para cobrar el total." },
          { tipo: "area", ruta: "reserva.nota", etiqueta: "Qué pasa después de reservar", max: 200, placeholder: "Ej: Te confirmamos el puesto por WhatsApp y te mandamos el boleto." },
          { tipo: "interruptor", ruta: "reserva.cedula", etiqueta: "Pedir la cédula o el pasaporte", ayuda: "El cliente la escribe al reservar (la necesitas para emitir el boleto)." },
          { tipo: "interruptor", ruta: "cotiza.activo", etiqueta: "Mostrar «Cotiza tu boleto»", ayuda: "Para que te pidan precio de rutas que no están en tu lista." },
          { tipo: "area", ruta: "cotiza.texto", etiqueta: "Texto de «Cotiza tu boleto»", max: 200, placeholder: "¿No ves tu ruta? Dinos a dónde vas y te buscamos el mejor precio." },
          { tipo: "lista", ruta: "requisitos", etiqueta: "Requisitos para viajar", item: "requisito", titulo: "nombre", prefijoId: "r", maximo: 10,
            nuevo: { nombre: "" },
            campos: [{ tipo: "texto", clave: "nombre", etiqueta: "Requisito", max: 140, requerido: true, placeholder: "Ej: Cédula de identidad vigente" }] },
          { tipo: "lista", ruta: "preguntas", etiqueta: "Preguntas frecuentes", item: "pregunta", titulo: "nombre", prefijoId: "pr", maximo: 12,
            nuevo: { nombre: "¿Pregunta?", desc: "" },
            campos: [
              { tipo: "texto", clave: "nombre", etiqueta: "Pregunta", max: 100, requerido: true },
              { tipo: "area", clave: "desc", etiqueta: "Respuesta", max: 400 },
            ] },
        ],
      },
    ],
    // «Secciones de la página» en Apariencia: el dueño las ordena u oculta (las fijas no se ocultan)
    bloques: [
      { id: "salidas", nombre: "Próximas salidas", fija: true },
      { id: "paquetes", nombre: "Paquetes y full days" },
      { id: "cotiza", nombre: "Cotiza tu boleto y cómo reservar" },
      { id: "preguntas", nombre: "Preguntas frecuentes" },
      { id: "info", nombre: "Contacto y dirección", fija: true },
    ],
    apariencia: [
      { tipo: "texto", ruta: "portada.texto", etiqueta: "Texto debajo del nombre", max: 120, placeholder: "Boletos, paquetes y full days…", ayuda: "Sale en la tapa, debajo del nombre de tu agencia." },
      { tipo: "texto", ruta: "titulos.salidas", etiqueta: "Título de las salidas", max: 30, placeholder: "Próximas salidas" },
      { tipo: "texto", ruta: "titulos.paquetes", etiqueta: "Título de los paquetes", max: 30, placeholder: "Paquetes y full days" },
    ],
  };
  P.fechaDe = fechaDe;
  P.fechasDe = fechasDe;
  P.nombreSalida = nombreSalida;

  P.defaults = K.combinar(K.contenidoBase, {
    negocio: {
      eslogan: "Viajes y turismo",
      descripcion: "Boletos aéreos, de autobús y ferry con fecha y hora confirmadas, paquetes y full days. Reserva por WhatsApp.",
      direccion: "C. C. Galerías del Este, nivel 2, local 24",
      horario: { 0: null, 1: ["08:30", "18:00"], 2: ["08:30", "18:00"], 3: ["08:30", "18:00"], 4: ["08:30", "18:00"], 5: ["08:30", "18:00"], 6: ["09:00", "14:00"] },
    },
    pedidos: { tipos: ["llevar"] },
    animaciones: { productos: "ninguna", boton: "ninguna", mascota: false, personaje: "ninguna" },
    portada: { texto: "Boletos aéreos, de autobús y ferry con salidas confirmadas con la compañía. Paquetes y full days por todo el país." },
    titulos: { salidas: "", paquetes: "" },
    reserva: { abono: 50, nota: "Te confirmamos el puesto por WhatsApp y te mandamos el boleto apenas se emita.", cedula: true },
    cotiza: { activo: true, texto: "¿No ves tu ruta? Dinos a dónde vas y cuándo, y te buscamos el mejor precio con las compañías." },
    salidas: [
      salida("s1", "avion", "Caracas", "CCS", "Porlamar", "PMV", 4, "07:30", "08:15", 85, 70,
        { compania: "Vuelo directo", equipaje: "1 maleta de 23 kg y 1 bolso de mano", nota: "Preséntate en el aeropuerto 2 horas antes.", destacado: true }),
      salida("s2", "bus", "Caracas", "CCS", "Mérida", "MRD", 3, "20:00", "08:30", 38, 30,
        { compania: "Bus ejecutivo", equipaje: "1 maleta y 1 bolso de mano", incluye: ["Asiento reclinable", "Aire acondicionado"], nota: "Sale del terminal de oriente. Viaje de noche." }),
      salida("s3", "barco", "Puerto La Cruz", "PLC", "Margarita", "MAR", 5, "08:00", "12:30", 25, 15,
        { compania: "Ferry, pasajero sin vehículo", equipaje: "Hasta 2 maletas", nota: "Llega al muelle 1 hora antes con tu cédula." }),
      salida("s4", "avion", "Caracas", "CCS", "Los Roques", "LRV", 7, "06:30", "07:10", 260, 230,
        { compania: "Avioneta", fechaVuelta: dia(9), horaVuelta: "16:00", equipaje: "10 kg por persona (avioneta)", nota: "Precio de ida y vuelta. Lleva bolso blando, no maleta rígida." }),
      salida("s5", "van", "Valencia", "VLN", "Cúcuta", "CUC", 2, "22:00", "10:00", 45, 45,
        { compania: "Van ejecutiva", equipaje: "1 maleta mediana", nota: "Cruce por San Antonio del Táchira. Lleva tu pasaporte o cédula vigente." }),
      salida("s6", "avion", "Caracas", "CCS", "Ciudad de Panamá", "PTY", 12, "10:15", "11:35", 320, 290,
        { compania: "Vuelo directo", equipaje: "1 maleta de 23 kg y 1 bolso de mano", nota: "Pasaporte con al menos 6 meses de vigencia." }),
      salida("s7", "bus", "Caracas", "CCS", "Puerto La Cruz", "PLC", 1, "06:00", "11:00", 18, 14,
        { compania: "Bus directo", equipaje: "1 maleta y 1 bolso de mano" }),
    ],
    paquetes: [
      paquete("p1", "paquete", "Los Roques 3 días y 2 noches", "Archipiélago de Los Roques", "3 días y 2 noches", ["roques", "roques-2"], 480, 420, {
        destacado: true, fechas: [corta(7), corta(14), corta(21)],
        desc: "Agua turquesa, cayos de arena blanca y noches tranquilas en el Gran Roque. Ideal para desconectarse en pareja o en familia.",
        incluye: ["Vuelo ida y vuelta en avioneta", "Posada con desayuno y cena", "Paseos en lancha a los cayos", "Sombrilla y sillas en la playa", "Impuesto de entrada al parque"],
        noIncluye: ["Almuerzos", "Bebidas alcohólicas", "Propinas"],
        itinerario: [["Día 1", "Vuelo temprano, llegada a la posada y tarde en Francisquí"], ["Día 2", "Lancha a Madrizquí y Cayo de Agua"], ["Día 3", "Mañana libre y vuelo de regreso"]] }),
      paquete("p2", "paquete", "Canaima y el Salto Ángel", "Parque Nacional Canaima", "3 días y 2 noches", ["canaima", "canaima-2"], 650, 580, {
        fechas: [corta(10), corta(24)],
        desc: "La laguna de Canaima, los saltos y la curiara río arriba hasta ver el Salto Ángel. Una aventura que no se olvida.",
        incluye: ["Vuelo ida y vuelta a Canaima", "Campamento con todas las comidas", "Paseo en curiara al Salto Ángel", "Guía local", "Entrada al parque"],
        noIncluye: ["Bebidas", "Propinas"],
        itinerario: [["Día 1", "Llegada, laguna y Salto El Sapo por detrás"], ["Día 2", "Curiara río arriba y noche frente al Salto Ángel"], ["Día 3", "Mirador al amanecer y vuelo de regreso"]] }),
      paquete("p3", "paquete", "Mérida, páramo y teleférico", "Mérida", "4 días y 3 noches", ["merida"], 260, 220, {
        desc: "Frío de montaña, el teleférico más alto del mundo, lagunas del páramo y fresas con crema. Tú eliges la fecha.",
        incluye: ["Hotel con desayuno", "Traslados en Mérida", "Subida en el teleférico", "Tour por el páramo y sus pueblos"],
        noIncluye: ["Pasaje hasta Mérida", "Almuerzos y cenas"],
        itinerario: [["Día 1", "Llegada y paseo por el centro"], ["Día 2", "Teleférico hasta el Pico Espejo"], ["Día 3", "Páramo, lagunas y pueblos"], ["Día 4", "Mañana libre y regreso"]] }),
      paquete("p4", "paquete", "Margarita todo incluido", "Isla de Margarita", "4 días y 3 noches", ["margarita", "margarita-2"], 390, 300, {
        antes: 430, fechas: [corta(5), corta(12), corta(19)],
        desc: "Hotel frente al mar con comidas y bebidas incluidas, playas de arena blanca y tardes de compras.",
        incluye: ["Hotel todo incluido", "Traslados aeropuerto y hotel", "Tour por las playas del norte"],
        noIncluye: ["Pasaje hasta Margarita"],
        itinerario: [["Día 1", "Llegada y tarde en la piscina"], ["Día 2", "Tour de playas: El Agua y Parguito"], ["Día 3", "Día libre o compras en Porlamar"], ["Día 4", "Desayuno y regreso"]] }),
      paquete("p5", "fullday", "Full day Morrocoy", "Tucacas, Falcón", "Un día", ["morrocoy", "morrocoy-2"], 45, 35, {
        fechas: [corta(3), corta(6), corta(10), corta(13)],
        desc: "Un día de playa en los cayos de Morrocoy: sales de madrugada y vuelves en la noche.",
        incluye: ["Transporte ida y vuelta", "Lancha a Cayo Sombrero", "Almuerzo en la playa", "Guía"],
        noIncluye: ["Bebidas", "Sillas y toldo en el cayo"],
        itinerario: [["4:00 am", "Salida en bus desde el punto de encuentro"], ["9:00 am", "Lancha a Cayo Sombrero y día de playa"], ["4:00 pm", "Regreso; llegada cerca de las 10 pm"]] }),
    ],
    extras: [
      { id: "x1", nombre: "Maleta extra (23 kg)", precio: 30, por: "persona", para: "salidas" },
      { id: "x2", nombre: "Traslado al aeropuerto o terminal", precio: 15, por: "viaje", para: "todo" },
      { id: "x3", nombre: "Seguro de viaje", precio: 8, por: "persona", para: "todo" },
    ],
    requisitos: [
      { id: "r1", nombre: "Cédula de identidad vigente (en viajes dentro del país)" },
      { id: "r2", nombre: "Pasaporte vigente para viajes fuera del país" },
      { id: "r3", nombre: "Niños: partida de nacimiento, y permiso de viaje si van con uno solo de sus representantes" },
      { id: "r4", nombre: "Llega 2 horas antes a los vuelos y 1 hora antes al terminal o al muelle" },
    ],
    preguntas: [
      { id: "pr1", nombre: "¿Cómo aparto mi puesto?", desc: "Manda tu reserva por WhatsApp desde la página. Te confirmamos que hay puesto, pagas la parte para apartar y te mandamos el boleto." },
      { id: "pr2", nombre: "¿Los horarios pueden cambiar?", desc: "Las horas son las que acordamos con la compañía. Si la compañía cambia algo, te avisamos de una vez por WhatsApp." },
      { id: "pr3", nombre: "¿Venden boletos a otros destinos?", desc: "Sí. Usa «Cotiza tu boleto» con tu ruta y tu fecha, y te buscamos el mejor precio." },
      { id: "pr4", nombre: "¿Puedo cambiar la fecha?", desc: "Depende de la compañía y de la tarifa. Escríbenos y te decimos qué se puede hacer." },
    ],
  });

  (window.EU_PLANTILLAS = window.EU_PLANTILLAS || {}).viajes = P;
})();
