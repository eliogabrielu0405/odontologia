/* Novedades en el administrador de Tiendo: aquí se escriben los avisos que le salen al dueño en la campanita de su
   panel (panel/novedades.js). Una novedad cuenta una función nueva; un premio puede además sumar días a la cuenta
   o créditos de IA. Para todos, por plan, por plantilla o para un cliente.
   El id del aviso nace con el borrador: si la conexión falla y se publica dos veces, el premio se da una sola vez.
   Datos: eu_novedades_admin, eu_novedad_publicar y eu_novedad_borrar (sql/2026-12-23_novedades.sql).
   Lo usa admin/admin.js con EU.adminNovedades.pintar(ctx) y .paraCliente(ctx, sitio). */
(function () {
  "use strict";
  const EU = window.EU, h = EU.h, N = EU.novedades;
  const EMOJIS = ["✨", "🎁", "🎉", "⭐", "🚀", "🤖", "📸", "💸", "📈", "🔔", "❤️", "🏆"];
  const PLANES = [{ id: "prueba", nombre: "Prueba gratis" }, { id: "basico", nombre: "Básico" }, { id: "premium", nombre: "Pro" }];
  // A qué parte del panel puede llevar el botón. Si la plantilla del cliente no tiene esa parte, el botón no le sale.
  const BOTONES = [["", "Sin botón"], ["sellos", "Sellos"], ["asistente", "Asistente IA"], ["pedidos-recibidos", "Ventas"], ["vendedores", "Vendedores"], ["stock", "Stock"], ["promos", "Promociones"],
    ["apariencia", "Apariencia"], ["compartir", "Compartir"], ["negocio", "Mi negocio"], ["paginas", "Mis páginas"], ["suscripcion", "Mi suscripción"], ["enlace", "Un enlace de internet"]].map(([id, nombre]) => ({ id, nombre }));
  const IDEAS = [
    ["Tarjeta de sellos", { tipo: "novedad", emoji: "⭐", titulo: "Nuevo: tarjeta de sellos", boton: "sellos",
      texto: "Ahora tus clientes ganan un sello con cada pedido y, al llenar la tarjeta, un premio que eliges tú. Así vuelven a comprarte.\n\nEscribe qué regalas, actívala y listo. Viene con el plan Pro y con la prueba gratis." }],
    ["Días gratis", { tipo: "premio", emoji: "🎁", titulo: "Te regalamos 7 días", texto: "Gracias por usar Tiendo. Te sumamos 7 días gratis para que le saques más provecho a tu página.", regalo: "dias", dias: 7, boton: "suscripcion" }],
    ["Créditos de IA", { tipo: "premio", emoji: "🤖", titulo: "Créditos de IA de regalo", texto: "Úsalos para escribir tus descripciones y hacerles fotos a tus productos.", regalo: "ia", ia: { texto: 20, menu: 0, colores: 0, foto: 3 }, boton: "asistente" }],
  ];
  IDEAS.push(["Encuesta", { tipo: "encuesta", emoji: "💬", titulo: "¿Cómo te está yendo con Tiendo?", texto: "Cuéntanos cómo vas con tu página. Es un solo toque y nos ayuda a mejorar." }]);
  const nuevoBorrador = (x) => Object.assign({ id: crypto.randomUUID(), tipo: "novedad", emoji: "✨", titulo: "", texto: "", para: "todos", planes: [], plantillas: [], sitio: "",
    regalo: "nada", dias: 7, ia: { texto: 20, menu: 0, colores: 0, foto: 3 }, vale: "30", boton: "", enlace: "", hasta: "", corrige: false }, EU.clonar(x || {}));
  const cuentasTxt = (n) => n + (n === 1 ? " cuenta" : " cuentas");
  const plural = (n, uno, varios) => n + " " + (n === 1 ? uno : varios);

  /* ---------- A quién le llega ---------- */
  function toca(ctx, d, s) {
    if (d.para === "cliente") return s.id === d.sitio;
    if (d.para === "plan") return d.planes.includes(ctx.planDe(s));
    if (d.para === "plantilla") return [s, ...ctx.paginasDe(s)].some((x) => d.plantillas.includes(x.plantilla));
    return true;
  }
  const regala = (d) => (d.tipo === "premio" ? d.regalo : "nada");
  // Lo mismo que hace la base: un premio para varios es para las cuentas activas, y los días no van a las que no
  // tienen fecha de corte o pagan por Sonrisas
  function alcance(ctx, d) {
    const g = regala(d);
    return ctx.principales().filter((s) => toca(ctx, d, s) && (g === "nada" || d.para === "cliente" || s.estado === "activo") &&
      (g !== "dias" || (ctx.cuentaDe(s).vence && !ctx.deSonrisas(s))));
  }
  function loQueRegala(d) {
    if (regala(d) === "dias") return plural(d.dias, "día gratis", "días gratis");
    const x = d.ia, partes = [[x.texto, "texto", "textos"], [x.foto, "foto", "fotos"], [x.menu, "lectura de menú", "lecturas de menú"], [x.colores, "propuesta de colores", "propuestas de colores"]].filter((p) => p[0] > 0);
    return partes.map((p) => plural(...p)).join(", ") + " de IA";
  }
  function falta(ctx, d) {
    if (!d.titulo.trim()) return "Escribe el título.";
    if (d.tipo !== "encuesta" && d.boton === "enlace" && !/^https:\/\/[^\s]+$/.test(d.enlace.trim())) return "El enlace del botón debe empezar por https://";
    if (d.hasta && d.hasta < EU.hoyISO()) return "La fecha hasta la que se muestra ya pasó.";
    if (d.corrige) return "";
    if (d.para === "cliente" && !d.sitio) return "Elige el cliente.";
    if (d.para === "plan" && !d.planes.length) return "Elige al menos un plan.";
    if (d.para === "plantilla" && !d.plantillas.length) return "Elige al menos una plantilla.";
    if (regala(d) === "dias" && !(d.dias >= 1)) return "Escribe cuántos días regalas.";
    if (regala(d) === "ia" && !(d.ia.texto + d.ia.menu + d.ia.colores + d.ia.foto > 0)) return "Escribe cuántos créditos de IA regalas.";
    if (!alcance(ctx, d).length) return d.para === "cliente" && regala(d) === "dias" ? "A ese cliente no se le pueden sumar días: no tiene fecha de corte o paga por Sonrisas." : "Nadie entra en ese grupo.";
    return "";
  }

  /* ---------- Escribir ---------- */
  function formulario(ctx) {
    const V = ctx.D.nov, d = V.borrador;
    const muestra = h("div", {}), cuantos = h("p", { class: "ayuda nov-cuantos" }), error = h("p", { class: "error-campo", role: "alert", hidden: true });
    const publicar = h("button", { class: "btn", type: "button" }, d.corrige ? "Guardar cambios" : "Publicar");
    let premio, dias, ia, boton; const notaEnc = h("p", { class: "ayuda" }, "Contesta Mal, Regular o Bien. Con Mal o Regular se le pregunta en qué puedes mejorar. Cada respuesta te sale abajo, en Publicados, y te llega como aviso al teléfono si los tienes activados.");
    // lo que se regala: solo si es un premio, y según qué
    const refrescar = () => {
      premio.hidden = d.tipo !== "premio" || d.corrige; boton.hidden = d.tipo === "encuesta"; notaEnc.hidden = d.tipo !== "encuesta" || d.corrige; dias.hidden = d.regalo !== "dias"; ia.hidden = d.regalo !== "ia";
      const g = regala(d), l = d.corrige ? [] : alcance(ctx, d);
      // La vista previa: la fecha nueva solo se puede decir cuando es un cliente
      const uno = d.para === "cliente" && l[0], vence = uno && ctx.cuentaDe(uno).vence, hoy = EU.hoyISO();
      const dado = d.corrige ? d.dado : g === "dias" ? { dias: d.dias, vence: vence ? ctx.sumarDias(vence > hoy ? vence : hoy, d.dias) : "" }
        : g === "ia" ? { ia: Object.assign({ hasta: ctx.sumarDias(hoy, Number(d.vale)) }, d.ia) } : null;
      muestra.replaceChildren(N.tarjeta({ tipo: d.tipo, emoji: d.emoji, titulo: d.titulo || "Aquí va el título", texto: d.texto, publicado: d.publicado || new Date().toISOString(), nueva: !d.corrige, premio: dado },
        { encuesta: null, boton: d.boton && d.tipo !== "encuesta" ? h("span", { class: "btn btn-chico", "aria-hidden": "true" }, d.boton === "enlace" ? "Ver más" : "Ir a verlo") : null }));
      cuantos.textContent = d.corrige ? "" : (d.para === "plan" && !d.planes.length) || (d.para === "plantilla" && !d.plantillas.length) || (d.para === "cliente" && !d.sitio) ? ""
        : g === "nada" ? "Le llega a " + cuentasTxt(l.length) + "." : "Se le da a " + cuentasTxt(l.length) + (d.para === "cliente" ? "." : ": las activas" + (g === "dias" ? " con fecha de corte." : "."));
      cuantos.hidden = !cuantos.textContent;
      error.hidden = true;
    };
    const ed = EU.crearEditor({ raiz: () => d, alCambiar: refrescar });
    const emojis = h("div", { class: "sel-emojis", role: "group", "aria-label": "Dibujo" }, [...new Set([d.emoji, ...EMOJIS])].filter(Boolean).map((e) =>
      h("button", { type: "button", "aria-label": "Dibujo " + e, "aria-pressed": String(e === d.emoji), onclick: (ev) => {
        d.emoji = e; emojis.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === ev.currentTarget))); refrescar();
      } }, e)));
    const clientes = ctx.principales().slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((s) => ({ id: s.id, nombre: s.nombre + " (" + s.slug + ")" }));
    ia = h("div", { class: "campos" }, h("div", { class: "nov-ia" },
      ed.campo({ tipo: "numero", ruta: "ia.texto", etiqueta: "Textos", min: 0, max: 1000 }), ed.campo({ tipo: "numero", ruta: "ia.foto", etiqueta: "Fotos", min: 0, max: 100 }),
      ed.campo({ tipo: "numero", ruta: "ia.menu", etiqueta: "Menús leídos", min: 0, max: 100 }), ed.campo({ tipo: "numero", ruta: "ia.colores", etiqueta: "Colores", min: 0, max: 100 })),
      ed.campo({ tipo: "selector", ruta: "vale", etiqueta: "Por cuánto tiempo valen", lista: true, opciones: [["15", "15 días"], ["30", "30 días"], ["60", "60 días"], ["90", "90 días"]].map(([id, nombre]) => ({ id, nombre })), ayuda: "Se suman a los que trae su plan. Cada foto con IA te cuesta dinero en Google." }));
    dias = ed.campo({ tipo: "numero", ruta: "dias", etiqueta: "Días que regalas", min: 1, max: 365, ayuda: "Se suman a su fecha de corte. Si ya se le venció, cuentan desde hoy." });
    premio = h("div", { class: "campos nov-regalo" }, ed.campo({ tipo: "selector", ruta: "regalo", etiqueta: "¿Qué le regalas?", opciones: [{ id: "dias", nombre: "Días gratis" }, { id: "ia", nombre: "Créditos de IA" }, { id: "nada", nombre: "Otra cosa" }],
      ayuda: "Los días y los créditos se suman solos al publicar. «Otra cosa» solo le avisa: se lo entregas tú." }), dias, ia);
    const campos = h("div", { class: "campos" },
      d.corrige ? null : h("div", {}, h("p", { class: "ayuda" }, "Empieza con una idea o escribe la tuya:"), h("div", { class: "sel-ideas" }, IDEAS.map(([t, x]) =>
        h("button", { class: "chip-filtro", type: "button", onclick: () => { V.borrador = nuevoBorrador(Object.assign({ para: d.para, planes: d.planes, plantillas: d.plantillas, sitio: d.sitio }, x)); ctx.repintar(); } }, t)))),
      d.corrige ? null : ed.campo({ tipo: "selector", ruta: "tipo", etiqueta: "Qué vas a avisar", opciones: [{ id: "novedad", nombre: "Función nueva" }, { id: "premio", nombre: "Premio" }, { id: "encuesta", nombre: "Encuesta" }] }),
      notaEnc,
      ed.campo({ tipo: "texto", ruta: "titulo", etiqueta: "Título", max: 80, placeholder: "Ej: Ya puedes cobrar con tarjeta" }),
      ed.campo({ tipo: "area", ruta: "texto", etiqueta: "Mensaje", max: 800, filas: 5, placeholder: "Qué es, para qué le sirve y dónde lo encuentra." }),
      h("div", { class: "campo" }, h("p", { class: "sel-et" }, "Dibujo"), emojis),
      premio,
      d.corrige ? null : ed.campo({ tipo: "selector", ruta: "para", etiqueta: "Para quién", lista: true, opciones: [{ id: "todos", nombre: "Todos mis clientes" }, { id: "plan", nombre: "Los de un plan" }, { id: "plantilla", nombre: "Los de una plantilla" }, { id: "cliente", nombre: "Un solo cliente" }] }),
      d.corrige ? null : ed.campo({ tipo: "multi", ruta: "planes", etiqueta: "Qué planes", opciones: PLANES, si: { ruta: "para", igual: "plan" } }),
      d.corrige ? null : ed.campo({ tipo: "multi", ruta: "plantillas", etiqueta: "Qué plantillas", opciones: ctx.plantillas().map((P) => ({ id: P.id, nombre: P.nombre })), si: { ruta: "para", igual: "plantilla" } }),
      d.corrige ? null : ed.campo({ tipo: "selector", ruta: "sitio", etiqueta: "Qué cliente", lista: true, opciones: clientes, si: { ruta: "para", igual: "cliente" } }),
      boton = h("div", { class: "campos" }, ed.campo({ tipo: "selector", ruta: "boton", etiqueta: "Botón que lo lleva a", lista: true, opciones: BOTONES, ayuda: "Si su plantilla no tiene esa parte, el botón no le sale." }),
      ed.campo({ tipo: "texto", ruta: "enlace", etiqueta: "Enlace", max: 300, placeholder: "https://", si: { ruta: "boton", igual: "enlace" } })),
      ed.campo({ tipo: "fecha", ruta: "hasta", etiqueta: "Mostrar hasta (opcional)", ayuda: "Después de ese día ya no le sale a nadie. Vacío: se queda en la campanita." }));
    refrescar();

    publicar.addEventListener("click", async () => {
      const mal = falta(ctx, d);
      if (mal) { error.textContent = mal; error.hidden = false; return; }
      const g = regala(d), n = d.corrige ? 0 : alcance(ctx, d).length;
      if (g !== "nada" && !d.corrige && !confirm("¿Regalar " + loQueRegala(d) + " a " + cuentasTxt(n) + "? Se suman ya mismo y no se quitan aunque después borres el aviso.")) return;
      publicar.disabled = true; publicar.textContent = d.corrige ? "Guardando" : "Publicando";
      try {
        const r = await ctx.api.rpc("eu_novedad_publicar", { p_id: d.id, p_tipo: d.tipo, p_emoji: d.emoji, p_titulo: d.titulo.trim(), p_texto: d.texto.trim(), p_boton: d.tipo === "encuesta" ? "" : d.boton === "enlace" ? d.enlace.trim() : d.boton, p_hasta: d.hasta || null,
          p_sitio: d.para === "cliente" ? d.sitio : null, p_planes: d.para === "plan" ? d.planes : null, p_plantillas: d.para === "plantilla" ? d.plantillas : null,
          p_dias: g === "dias" ? d.dias : 0, p_ia: g === "ia" ? Object.assign({ vale: Number(d.vale) }, d.ia) : null });
        EU.aviso(d.corrige ? "Aviso corregido." : g === "nada" ? "Publicado. Le llega a " + cuentasTxt(n) + "." : "Publicado. Se le dio a " + cuentasTxt(r && r.dados ? r.dados : n) + ".");
        V.borrador = nuevoBorrador();
        await Promise.all([traer(ctx), g === "dias" ? ctx.recargarDatos().catch(() => {}) : null]);
        ctx.repintar();
      } catch (err) { error.textContent = err.message; error.hidden = false; publicar.disabled = false; publicar.textContent = d.corrige ? "Guardar cambios" : "Publicar"; }
    });
    return h("section", { class: "hoja nov-escribir" },
      h("div", { class: "hoja-cab" }, h("h2", {}, d.corrige ? "Corregir el aviso" : "Escribir un aviso"), d.corrige ? h("p", {}, "Cambian los textos, el botón y hasta cuándo se ve. A quién le llega y lo que ya se regaló no cambian.") : null),
      h("div", { class: "sel-form" }, campos,
        h("div", { class: "sel-ver" }, h("p", { class: "sel-et" }, "Así lo ve tu cliente"), muestra, cuantos, error,
          h("div", { class: "acciones" }, publicar, d.corrige ? h("button", { class: "btn btn-sec", type: "button", onclick: () => { V.borrador = nuevoBorrador(); ctx.repintar(); } }, "Cancelar") : null))));
  }

  /* ---------- Los publicados ---------- */
  async function traer(ctx) {
    const V = ctx.D.nov;
    try { const r = await ctx.api.rpc("eu_novedades_admin", {}); V.lista = Array.isArray(r) ? r : []; V.t = Date.now(); V.error = ""; } catch (err) { V.lista = V.lista || []; V.error = err.message; }
  }
  function paraQuien(ctx, n) {
    if (n.sitio_id) { const s = ctx.D.sitios.find((x) => x.id === n.sitio_id); return s ? "Solo " + s.nombre : "Un cliente"; }
    return [n.planes ? "Plan " + n.planes.map((p) => (PLANES.find((x) => x.id === p) || { nombre: p }).nombre).join(" y ") : "", n.plantillas ? n.plantillas.map(ctx.nombrePlantilla).join(", ") : ""].filter(Boolean).join(" · ") || "Todos";
  }
  // El mismo aviso para mandarlo por WhatsApp: la campanita solo la ve quien entra a su panel
  function textoWhatsApp(ctx, n, s) {
    const dado = N.regalos(n.premio && n.premio.ia ? Object.assign({}, n.premio, { ia: Object.assign({ hasta: ctx.sumarDias(String(n.publicado).slice(0, 10), Number(n.premio.ia.vale) || 30) }, n.premio.ia) }) : n.premio);
    return [N.emojiDe(n) + " *" + n.titulo + "*", n.texto, dado.join("\n"), (n.tipo === "encuesta" ? "Contéstala en tu panel, en la campanita:" : "Míralo en tu panel:") + "\n" + (s ? ctx.enlacePanel(s) : location.origin + "/panel/")].filter(Boolean).join("\n\n");
  }
  // Lo que contestaron: cuántos de cada uno y, primero, los que dicen en qué mejorar
  function respuestas(ctx, n) {
    const l = n.respuestas || [];
    if (!l.length) return h("p", { class: "suave chico" }, "Todavía nadie ha contestado.");
    const pesa = { mal: 0, regular: 1, bien: 2 }, nivel = (id) => N.NIVELES.find((x) => x.id === id) || { emoji: "", nombre: id };
    return h("div", { class: "enc-res" },
      h("p", { class: "enc-cuentas" }, N.NIVELES.map((x) => h("span", { class: "enc-" + x.id }, x.emoji + " " + x.nombre + ": ", h("b", {}, String(l.filter((r) => r.nivel === x.id).length))))),
      h("ul", {}, l.slice().sort((a, b) => pesa[a.nivel] - pesa[b.nivel]).map((r) => {
        const s = ctx.D.sitios.find((x) => x.id === r.sitio_id), tel = s && ctx.cuentaDe(s).telefono, x = nivel(r.nivel);
        const hola = "Hola, soy de Tiendo 👋 Vi tu respuesta a la encuesta" + (r.nivel === "bien" ? ". ¡Me alegra que te esté yendo bien!" : r.mensaje ? ": «" + r.mensaje + "». Quiero ayudarte con eso." : " y quiero ayudarte. ¿En qué podemos mejorar?");
        return h("li", {}, h("div", {}, h("b", {}, x.emoji + " " + (r.nombre || (s && s.nombre) || "Un cliente")), h("span", { class: "suave chico" }, " · " + x.nombre + " · " + N.dia(r.respondida)),
          r.mensaje ? h("p", { class: "nov-texto" }, r.mensaje) : r.nivel === "bien" ? null : h("p", { class: "suave chico" }, "No escribió en qué mejorar.")),
          tel ? h("a", { class: "btn btn-sec btn-chico", href: ctx.wa(tel, hola), target: "_blank", rel: "noopener", "aria-label": "Escribirle a " + r.nombre + " por WhatsApp" }, "Escribirle") : null);
      })));
  }
  function publicado(ctx, n) {
    const V = ctx.D.nov, s = n.sitio_id && ctx.D.sitios.find((x) => x.id === n.sitio_id), telefono = s && ctx.cuentaDe(s).telefono;
    const copiar = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar para WhatsApp");
    copiar.addEventListener("click", () => EU.copiar(textoWhatsApp(ctx, n, s), copiar));
    const alcanza = Number(n.alcance) || 0, vistas = Math.min(Number(n.vistas) || 0, alcanza), paso = n.hasta && n.hasta < EU.hoyISO();
    const botonDe = /^https:/.test(n.boton) ? { boton: "enlace", enlace: n.boton } : { boton: n.boton || "", enlace: "" };
    return h("div", { class: "nov-publicado" }, N.tarjeta(Object.assign({}, n, { nueva: false })),
      h("p", { class: "suave chico" }, h("b", {}, paraQuien(ctx, n)), " · " + (n.sitio_id ? (vistas ? "Ya lo leyó" : "Todavía no lo lee") : "Lo leyeron " + vistas + " de " + alcanza) +
        (paso ? " · Ya no se muestra" : n.hasta ? " · Se ve hasta el " + EU.fecha(n.hasta) : "")),
      n.tipo === "encuesta" ? respuestas(ctx, n) : null,
      h("div", { class: "acciones" }, telefono ? h("a", { class: "btn btn-sec btn-chico", href: ctx.wa(telefono, textoWhatsApp(ctx, n, s)), target: "_blank", rel: "noopener" }, "Mandárselo por WhatsApp") : copiar,
        h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => {
          V.borrador = nuevoBorrador(Object.assign({ id: n.id, corrige: true, tipo: n.tipo, emoji: N.emojiDe(n), titulo: n.titulo, texto: n.texto, hasta: n.hasta || "", publicado: n.publicado, dado: n.premio }, botonDe));
          ctx.repintar(); scrollTo({ top: 0, behavior: EU.reducido ? "auto" : "smooth" });
        } }, "Corregir"),
        h("button", { class: "btn btn-peligro btn-chico", type: "button", onclick: async (e) => {
          const b = e.currentTarget;
          if (!confirm("¿Borrar «" + n.titulo + "»? Deja de salirle a tus clientes." + (n.tipo === "encuesta" && (n.respuestas || []).length ? " También se borran las respuestas." : "") + (n.premio ? " Lo que ya se regaló no se quita." : ""))) return;
          b.disabled = true;
          try {
            await ctx.api.rpc("eu_novedad_borrar", { p_id: n.id });
            V.lista = V.lista.filter((x) => x.id !== n.id); if (V.borrador.id === n.id) V.borrador = nuevoBorrador();
            EU.aviso("Aviso borrado."); ctx.repintar();
          } catch (err) { b.disabled = false; EU.aviso(err.message, true); }
        } }, "Borrar")));
  }

  function pintar(ctx) {
    const V = ctx.D.nov = ctx.D.nov || {};
    V.borrador = V.borrador || nuevoBorrador();
    if (!V.lista || Date.now() - (V.t || 0) > 60000) traer(ctx).then(() => { if (ctx.D.seccion === "novedades") pintarLista(); });
    const caja = h("section", { class: "hoja" });
    function pintarLista() {
      caja.replaceChildren(...[h("div", { class: "hoja-cab" }, h("h2", {}, "Publicados"), h("p", {}, "La campanita la ve quien entra a su panel. Para avisarle a los demás, copia el texto y mándalo por WhatsApp.")),
        V.error ? h("p", { class: "banda rojo" }, "No se pudieron cargar: " + V.error) : null,
        !V.lista ? h("p", { class: "suave" }, h("span", { class: "punto-carga" }), "Cargando") : V.lista.length ? h("div", { class: "nov-publicados" }, V.lista.map((n) => publicado(ctx, n))) : V.error ? null : h("p", { class: "suave" }, "Todavía no has publicado ninguno.")].filter(Boolean));
    }
    pintarLista();
    return [ctx.titulo("Novedades", "Lo que publiques aquí le sale a tus clientes en la campanita de su panel."), formulario(ctx), caja];
  }
  // Desde la ficha de un cliente: un premio para él
  function paraCliente(ctx, s) {
    ctx.D.nov = ctx.D.nov || {};
    ctx.D.nov.borrador = nuevoBorrador({ tipo: "premio", emoji: "🎁", para: "cliente", sitio: s.id });
    ctx.irA("novedades");
  }

  EU.adminNovedades = { pintar, paraCliente };
})();
