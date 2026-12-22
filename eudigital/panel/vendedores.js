/* Vendedores en el panel del dueño (Vitrina Neón, Boutique y Tecnología: P.vendedores en su datos.js).
   Apagado de entrada: el dueño lo activa y debajo agrega hasta 10 vendedores, cada uno con su comisión, su enlace
   para vender y su código para mirar sus ventas en /vendedores/ (solo mirar).
   - Por cobrar: los pedidos que trajo un vendedor. La comisión cuenta cuando el dueño toca «Ya la cobré».
   - El mes: cuánto vendió y cuánto le toca a cada uno, las ventas y el Excel.
   Datos: eu_vendedores_panel y las demás funciones de sql/2026-12-22b_vendedores.sql.
   El panel la usa con EU.panelVendedores.pintar(ctx) y .tarjetaHoy(ctx), con ctx = { S, api, irA }. */
(function () {
  "use strict";
  const EU = window.EU, h = EU.h;
  const tr = (x) => (EU.t ? EU.t(x) : x);
  // Texto con datos: f("{n} por cobrar", { n: 3 }). La frase se traduce entera y después se ponen los datos.
  const f = (x, v) => tr(x).replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? "" : String(v[k])));
  const suyo = (tag, clase, texto) => h(tag, { class: clase || null, "data-no-traducir": "" }, texto); // lo que escribió el dueño no se traduce
  const dinero = (n) => EU.usd(Number(n) || 0);
  const pct = (n) => String(Math.round((Number(n) || 0) * 100) / 100).replace(".", ",") + "%";
  const locale = () => (EU.idioma && EU.idioma !== "es" && EU.idiomaInfo ? EU.idiomaInfo.locale : "es-VE");
  const dia = (iso) => new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "short", timeZone: EU.zona });
  const mesHoy = () => EU.hoyISO().slice(0, 7);
  const moverMes = (m, n) => { const d = new Date(m + "-01T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
  const nombreMes = (m) => new Date(m + "-15T12:00:00Z").toLocaleDateString(locale(), { month: "long", year: "numeric", timeZone: "UTC" });
  const CANALES = { ig: "Instagram", fb: "Facebook", tt: "TikTok", wa: "WhatsApp" };
  const codigoVisible = (c) => (c ? String(c).slice(0, 4) + "-" + String(c).slice(4) : "");
  const suma = (lista, k) => lista.reduce((t, x) => t + (Number(x[k]) || 0), 0);
  const comisionDe = (v) => Math.round((Number(v.base) || 0) * (Number(v.comision) || 0) + 1e-7) / 100;
  const enlaceDe = (S, v, canal) => {
    const e = EU.enlaceNegocio(S.sitio.slug);
    return e + (e.includes("?") ? "&" : "?") + "v=" + v.etiqueta + (canal ? "-" + canal : "");
  };
  const paginaVendedores = () => location.origin + "/vendedores/";
  const productos = (x) => (Array.isArray(x.items) ? x.items : []).map((it) => (x.tipo === "Anotada a mano" ? "" : it.cantidad + " ") + it.nombre).join(", ");

  function mensajeWa(S, v) {
    return "Hola " + v.nombre + ", estos son tus datos para vender en " + S.nombre + ".\n\n" +
      "*Tu enlace para vender:*\n" + enlaceDe(S, v) + "\n\n" +
      "*Para poner en tus redes:*\nInstagram: " + enlaceDe(S, v, "ig") + "\nFacebook: " + enlaceDe(S, v, "fb") + "\nTikTok: " + enlaceDe(S, v, "tt") + "\n\n" +
      "*Para ver tus ventas y tu comisión:*\n" + paginaVendedores() + "\nTu código: " + codigoVisible(v.codigo) + "\n\n" +
      "El código es solo tuyo: no lo compartas.";
  }

  async function traer(ctx, mes) {
    const d = await ctx.api.rpc("eu_vendedores_panel", { p_sitio: ctx.S.sitio.id, p_mes: mes || null });
    if (!d || typeof d !== "object" || !Array.isArray(d.vendedores)) throw new Error(tr("Intenta de nuevo en un momento."));
    d.ventas = Array.isArray(d.ventas) ? d.ventas : [];
    return d;
  }

  /* ---------- Sección ---------- */
  function pintar(ctx) {
    const S = ctx.S;
    if (!S.ven || S.ven.sitio !== S.sitio.id) S.ven = { sitio: S.sitio.id, mes: mesHoy(), de: "todas", todas: false };
    const V = S.ven;
    const cont = h("div", { class: "ven" });
    const vigente = () => S.seccion === "vendedores" && S.ven === V && document.body.contains(cont);

    async function cargar(quieto) {
      const mes = V.mes;
      if (!quieto) cont.replaceChildren(h("section", { class: "hoja" }, h("p", { class: "suave" }, h("span", { class: "punto-carga" }), "Cargando tus vendedores")));
      try {
        const d = await traer(ctx, mes);
        if (V.mes !== mes) return;
        V.datos = d; S.venHoy = null;
      } catch (err) {
        if (!vigente()) return;
        if (quieto && V.datos) { EU.aviso(err.message, true); return; }
        cont.replaceChildren(h("section", { class: "hoja" }, h("p", { class: "banda rojo" }, tr("No pudimos cargar tus vendedores.") + " " + (err.message || "")),
          h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => cargar(false) }, "Intentar de nuevo"))));
        return;
      }
      if (vigente()) armar();
    }
    // Una acción que cambia algo en la base: el botón se apaga, y al terminar se vuelve a pintar con lo nuevo
    async function hacer(control, funcion, args, aviso) {
      if (control) control.disabled = true;
      try {
        const r = await ctx.api.rpc(funcion, args);
        S.repCache = null; // los reportes de Ventas también cambian
        await cargar(true);
        if (aviso) EU.aviso(aviso);
        return { ok: true, r };
      } catch (err) {
        if (control) control.disabled = false;
        EU.aviso(err.message || tr("No se pudo guardar."), true);
        return { ok: false };
      }
    }
    const args = (x) => Object.assign({ p_sitio: S.sitio.id }, x);

    function armar() {
      const d = V.datos, activos = d.vendedores.filter((v) => v.activo);
      if (!d.permitido) { cont.replaceChildren(sinPlan(activos)); return; }
      if (!d.activo) { cont.replaceChildren(interruptor(d, activos)); return; }
      const porCobrar = d.ventas.filter((x) => x.vendedor_id && !x.cobrado);
      cont.replaceChildren(...[interruptor(d, activos), porCobrar.length ? hojaPorCobrar(d, porCobrar) : null, hojaVendedores(d, activos),
        activos.length || d.ventas.some((x) => x.vendedor_id) ? hojaVentas(d) : null, activos.length ? hojaAnotar(activos) : null].filter(Boolean));
    }

    /* Plan Básico: qué es y cómo tenerlo */
    function sinPlan(activos) {
      return h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Vendedores viene con el plan Pro"),
          h("p", {}, "Agrega hasta 10 vendedores, dale a cada uno su enlace y mira cuánto vendió y cuánto le toca de comisión.")),
        activos.length ? h("p", { class: "suave" }, "Tus vendedores y sus ventas quedan guardados: vuelven al pasar a Pro.") : null,
        h("div", { class: "acciones" }, h("button", { class: "btn", type: "button", onclick: () => { S.pago = { plan: "premium", ciclo: "mensual" }; ctx.irA("suscripcion"); } }, "Ver el plan Pro")));
    }

    function interruptor(d, activos) {
      const inp = h("input", { type: "checkbox", role: "switch", id: "ven-activo", checked: !!d.activo });
      inp.addEventListener("change", async () => {
        const quiere = inp.checked;
        const r = await hacer(inp, "eu_vendedores_activar", args({ p_activo: quiere }), tr(quiere ? "Vendedores activados." : "Vendedores desactivados."));
        if (!r.ok) inp.checked = !quiere;
      });
      return h("section", { class: "hoja" },
        h("label", { class: "interruptor", for: "ven-activo" },
          h("span", { class: "txt" }, h("b", {}, "Activar vendedores"),
            h("span", { class: "suave chico" }, d.activo ? "Tu página pide el WhatsApp del cliente en cada pedido, para saber quién lo trajo." : "Está apagado: tu página funciona como siempre.")), inp),
        d.activo ? null : h("div", { class: "ven-como" },
          activos.length ? h("p", { class: "banda azul" }, "Tus vendedores y sus ventas están guardados: vuelven al activar. Mientras tanto, sus enlaces abren tu página pero no les suman ventas.") : null,
          h("h2", {}, "Cómo funciona"),
          h("ol", { class: "ven-pasos" },
            h("li", {}, "Agregas a tus vendedores (hasta 10) con su comisión."),
            h("li", {}, "Le mandas a cada uno su enlace para vender y su código, por WhatsApp."),
            h("li", {}, "Cuando alguien pide por ese enlace, el pedido te llega con el nombre del vendedor y ese cliente queda a su nombre."),
            h("li", {}, "Al cobrar, tocas «Ya la cobré» y se le suma la comisión. El vendedor entra con su código y ve sus ventas, sin poder cambiar nada."))));
    }

    /* Lo que falta por cobrar: la tarea de todos los días */
    function hojaPorCobrar(d, lista) {
      const ver = V.todasPend ? lista : lista.slice(0, 10);
      return h("section", { class: "hoja", id: "ven-por-cobrar" },
        h("div", { class: "hoja-cab" }, h("h2", {}, f(lista.length === 1 ? "1 venta por cobrar" : "{n} ventas por cobrar", { n: lista.length })),
          h("p", {}, "Cuando el cliente te pague, toca «Ya la cobré» y la comisión se le suma al vendedor.")),
        h("div", { class: "rep-pedidos" }, ver.map((x) => fichaVenta(d, x))),
        ver.length < lista.length ? h("button", { class: "btn btn-plano", type: "button", onclick: () => { V.todasPend = true; armar(); } }, f("Ver las {n}", { n: lista.length })) : null);
    }

    function fichaVenta(d, x) {
      const v = d.vendedores.find((y) => y.id === x.vendedor_id), canal = CANALES[x.canal];
      const estado = !x.vendedor_id ? ["Sin vendedor", ""] : x.cobrado ? ["Cobrada", "verde"] : ["Por cobrar", "ambar"];
      const elegir = h("select", { class: "entrada", "aria-label": tr("Vendedor de esta venta") },
        h("option", { value: "" }, "Sin vendedor"),
        d.vendedores.filter((y) => y.activo || y.id === x.vendedor_id).map((y) => h("option", { value: y.id, "data-no-traducir": "" }, y.nombre)));
      elegir.value = x.vendedor_id || "";
      elegir.addEventListener("change", async () => {
        const a = d.vendedores.find((y) => y.id === elegir.value);
        const r = await hacer(elegir, "eu_venta_vendedor", { p_pedido: x.id, p_vendedor: elegir.value || null }, a ? f("La venta y ese cliente pasaron a {v}.", { v: a.nombre }) : tr("La venta quedó sin vendedor."));
        if (!r.ok) elegir.value = x.vendedor_id || "";
      });
      const cobrar = (si) => (e) => hacer(e.currentTarget, "eu_venta_cobrada", { p_pedido: x.id, p_cobrada: si },
        si ? f("Cobrada: {v} gana {m}.", { v: v ? v.nombre : "", m: dinero(comisionDe(x)) }) : tr("Volvió a «Por cobrar»."));
      const sel = h("span", { class: "stock-mini ven-sel" }, elegir);
      // Lo que se usa poco (cambiar de vendedor, deshacer) va guardado en «Corregir»
      const corregir = x.vendedor_id ? h("details", { class: "ven-corregir" }, h("summary", {}, "Corregir"),
        h("div", { class: "acciones" }, sel, x.cobrado
          ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: cobrar(false) }, "No está cobrada")
          : h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: (e) => hacer(e.currentTarget, "eu_pedido_estado", { p_id: x.id, p_estado: "cancelado" }, tr("Quitada de las cuentas. La puedes recuperar en Ventas.")) }, "No se concretó"))) : null;
      return h("article", { class: "rep-pedido" },
        h("div", { class: "rep-pedido-cab" }, h("span", { class: "rep-pedido-hora" }, dia(x.creado)), h("span", { class: "chip-estado " + estado[1] }, estado[0]),
          h("b", { class: "rep-pedido-total", "data-no-traducir": "" }, dinero(x.vendedor_id ? x.base : x.total))),
        suyo("p", "rep-pedido-items", productos(x)),
        x.vendedor_id ? h("p", { class: "suave chico ven-gana-linea" }, f("{v} gana {m} ({p})", { v: v ? v.nombre : "", m: dinero(comisionDe(x)), p: pct(x.comision) }), canal ? h("span", { "data-no-traducir": "" }, " · " + canal) : null) : null,
        x.vendedor_id ? h("div", { class: "ven-hacer" }, x.cobrado ? null : h("button", { class: "btn btn-verde btn-chico", type: "button", onclick: cobrar(true) }, "Ya la cobré"), corregir)
          : h("div", { class: "acciones" }, h("span", { class: "suave chico" }, "¿Quién la trajo?"), sel));
    }

    /* Los vendedores, con lo del mes */
    function hojaVendedores(d, activos) {
      const lista = d.vendedores.filter((v) => v.activo || Number(v.cobradas) || Number(v.pendientes));
      return h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Tus vendedores"), h("p", {}, f("{n} de {m}", { n: activos.length, m: d.maximo || 10 }) + ". " + tr("Cada uno tiene su enlace para vender y un código para ver solo sus ventas."))),
        lista.length ? [navMes(d), h("div", { class: "ven-lista" }, lista.map((v) => fichaVendedor(d, v, activos)))] : null,
        lista.length ? h("p", { class: "rep-total" }, h("b", {}, "Comisiones del mes"), h("span", {}, h("b", { "data-no-traducir": "" }, dinero(suma(lista, "ganado"))), h("small", { class: "suave" }, f("de {m} cobrados", { m: dinero(suma(lista, "vendido")) })))) : null,
        formAgregar(d, activos));
    }

    function navMes(d) {
      const mover = (n) => { V.mes = moverMes(V.mes, n); V.todas = false; V.de = "todas"; cargar(true); };
      return h("div", { class: "ven-mes" },
        h("div", { class: "rep-nav" },
          h("button", { class: "rep-flecha", type: "button", "aria-label": tr("Mes anterior"), onclick: () => mover(-1) }, "‹"),
          h("p", { class: "rep-titulo primera-mayus ven-mes-tit", "data-no-traducir": "" }, nombreMes(d.mes)),
          h("button", { class: "rep-flecha", type: "button", "aria-label": tr("Mes siguiente"), disabled: d.mes >= mesHoy(), onclick: () => mover(1) }, "›")));
    }

    function fichaVendedor(d, v, activos) {
      const n = Number(v.cobradas) || 0, p = Number(v.pendientes) || 0, c = Number(v.clientes) || 0;
      const copiar = h("button", { class: "btn btn-plano btn-chico", type: "button", "aria-label": tr("Copiar código") }, "Copiar");
      copiar.addEventListener("click", () => EU.copiar(codigoVisible(v.codigo), copiar));
      return h("article", { class: "ven-fila" + (V.nuevo === v.id ? " nuevo" : ""), id: "ven-" + v.id },
        h("div", { class: "ven-cab" },
          h("div", { class: "ven-quien" }, suyo("b", "ven-nombre", v.nombre),
            h("span", { class: "suave chico" }, v.activo ? f("Comisión de {p}", { p: pct(v.comision) }) + (c ? " · " + f(c === 1 ? "1 cliente a su nombre" : "{n} clientes a su nombre", { n: c }) : "") : tr("Ya no está en tu equipo"))),
          h("div", { class: "ven-gana" }, h("b", { "data-no-traducir": "" }, dinero(v.ganado)), h("span", { class: "suave chico" }, "de comisión"))),
        h("p", { class: "chico ven-cuentas" }, n ? f(n === 1 ? "1 venta cobrada por {m}" : "{n} ventas cobradas por {m}", { n, m: dinero(v.vendido) }) : tr("Sin ventas cobradas este mes"),
          p ? h("span", { class: "chip-estado ambar" }, f("{n} por cobrar ({m})", { n: p, m: dinero(v.por_cobrar) })) : null),
        v.activo ? h("p", { class: "ven-codigo" }, h("span", { class: "suave chico" }, "Su código"), h("code", { "data-no-traducir": "" }, codigoVisible(v.codigo)), copiar) : null,
        v.activo ? h("div", { class: "acciones" },
          h("a", { class: "btn btn-verde btn-chico", href: "https://wa.me/?text=" + encodeURIComponent(mensajeWa(S, v)), target: "_blank", rel: "noopener" }, "Mandar datos"),
          h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => verEnlaces(v) }, "Enlaces"),
          h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => editar(v, activos) }, "Editar"))
          : activos.length < (d.maximo || 10) ? h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: (e) => hacer(e.currentTarget, "eu_vendedor_guardar", args({ p_id: v.id, p_nombre: v.nombre, p_comision: v.comision }), f("{v} volvió, con un código nuevo.", { v: v.nombre })) }, "Volver a agregar")) : null);
    }

    function campos(v, ed) {
      const nombre = h("input", { class: "entrada", type: "text", id: "ven-nombre" + (ed ? "-ed" : ""), maxlength: 40, autocomplete: "off", value: v ? v.nombre : "", placeholder: "Ej: Ana Pérez" });
      const com = h("input", { type: "text", inputmode: "decimal", id: "ven-com" + (ed ? "-ed" : ""), maxlength: 6, autocomplete: "off", value: v && v.comision != null ? pct(v.comision).slice(0, -1) : "", placeholder: "10" });
      const error = h("p", { class: "error-campo", role: "alert", hidden: true });
      const leer = () => {
        const n = nombre.value.replace(/\s+/g, " ").trim(), c = com.value.trim() ? EU.numero(com.value) : NaN;
        const falta = !n ? ["Escribe el nombre del vendedor.", nombre] : !(c >= 0 && c <= 100) ? ["Escribe la comisión, de 0 a 100.", com] : null;
        error.hidden = !falta;
        nombre.removeAttribute("aria-invalid"); com.removeAttribute("aria-invalid");
        if (falta) { error.textContent = falta[0]; falta[1].setAttribute("aria-invalid", "true"); falta[1].focus(); return null; }
        return { p_nombre: n, p_comision: c };
      };
      return { leer, nodo: h("div", { class: "ven-campos" },
        h("div", { class: "campo" }, h("label", { for: nombre.id }, "Nombre"), nombre),
        h("div", { class: "campo ven-pct" }, h("label", { for: com.id }, "Comisión"), h("div", { class: "con-prefijo" }, com, h("span", { class: "der" }, "%"))), error) };
    }

    function formAgregar(d, activos) {
      if (activos.length >= (d.maximo || 10)) return h("p", { class: "banda azul" }, "Ya tienes 10 vendedores, que es el máximo. Para agregar a otro, quita a uno.");
      const ultimo = activos[activos.length - 1];
      const c = campos(ultimo ? { nombre: "", comision: ultimo.comision } : null);
      const b = h("button", { class: "btn", type: "submit" }, "Agregar vendedor");
      return h("form", { class: "ven-agregar", novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        const x = c.leer(); if (!x) return;
        const r = await hacer(b, "eu_vendedor_guardar", args(Object.assign({ p_id: null }, x)), f("{v} ya está en tu equipo. Mándale sus datos.", { v: x.p_nombre }));
        if (r.ok && r.r) { V.nuevo = r.r; armar(); const el = document.getElementById("ven-" + r.r); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); V.nuevo = null; }
      } }, h("h3", {}, activos.length ? "Agregar otro vendedor" : "Agrega a tu primer vendedor"), c.nodo, h("div", { class: "acciones" }, b));
    }

    function verEnlaces(v) {
      EU.modal({ titulo: f("Enlaces de {v}", { v: v.nombre }), construir: (m) => {
        const fila = (t, ayuda, canal) => {
          const e = enlaceDe(S, v, canal), b = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar");
          b.addEventListener("click", () => EU.copiar(e, b));
          return h("div", { class: "ven-enlace" }, h("div", {}, h("b", {}, t), h("span", { class: "suave chico" }, ayuda), suyo("span", "ven-url", e.replace(/^https?:\/\//, ""))), b);
        };
        m.cuerpo.append(h("p", { class: "suave" }, "Todos abren tu página. Con el de cada red ves de dónde llegó la venta."),
          h("div", { class: "ven-enlaces" }, fila("General", "Sirve para todo"), fila("Instagram", "Para su biografía y sus historias", "ig"), fila("Facebook", "Para sus publicaciones y Marketplace", "fb"),
            fila("TikTok", "Para su perfil", "tt"), fila("Sus clientes", "Para mandarlo por WhatsApp", "wa")));
        m.pie.append(h("button", { class: "btn", type: "button", onclick: m.cerrar }, "Listo"));
      } });
    }

    function editar(v, activos) {
      EU.modal({ titulo: "Editar vendedor", construir: (m) => {
        const c = campos(v, true);
        const guardar = h("button", { class: "btn", type: "button", onclick: async () => {
          const x = c.leer(); if (!x) return;
          const r = await hacer(guardar, "eu_vendedor_guardar", args(Object.assign({ p_id: v.id }, x)), tr("Cambios guardados."));
          if (r.ok) m.cerrar();
        } }, "Guardar");
        const nuevo = h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: async () => {
          const r = await hacer(nuevo, "eu_vendedor_codigo_nuevo", { p_id: v.id });
          if (r.ok) { m.cerrar(); EU.aviso(tr("Código nuevo listo. Mándaselo: el anterior ya no sirve.")); }
        } }, "Cambiar su código");
        m.cuerpo.append(c.nodo,
          h("p", { class: "ayuda" }, "La comisión nueva vale para las ventas que lleguen desde ahora. Las anteriores quedan con la que tenían."),
          h("div", { class: "ven-aparte" }, h("p", { class: "suave chico" }, "Si alguien más supo su código, cámbialo. El anterior deja de servir."), h("div", { class: "acciones" }, nuevo)),
          h("div", { class: "ven-aparte" }, h("div", { class: "acciones" }, h("button", { class: "btn btn-peligro btn-chico", type: "button", onclick: () => { m.cerrar(); quitar(v, activos.filter((o) => o.id !== v.id)); } }, "Quitar vendedor"))));
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), guardar);
      } });
    }

    function quitar(v, otros) {
      const c = Number(v.clientes) || 0;
      EU.modal({ titulo: f("Quitar a {v}", { v: v.nombre }), construir: (m) => {
        const a = c && otros.length ? h("select", { class: "entrada", id: "ven-pasar" }, h("option", { value: "" }, "A nadie, sin vendedor"), otros.map((o) => h("option", { value: o.id, "data-no-traducir": "" }, o.nombre))) : null;
        m.cuerpo.append(h("p", {}, "Su código deja de servir y su enlace ya no le suma ventas (la página se sigue abriendo). Las ventas que hizo quedan guardadas."),
          a ? h("div", { class: "campo" }, h("label", { for: "ven-pasar" }, f(c === 1 ? "Su cliente pasa a" : "Sus {n} clientes pasan a", { n: c })), a) : null);
        const si = h("button", { class: "btn btn-peligro lleno", type: "button", onclick: async () => {
          const r = await hacer(si, "eu_vendedor_quitar", { p_id: v.id, p_pasar_a: (a && a.value) || null }, f("{v} ya no está en tu equipo.", { v: v.nombre }));
          if (r.ok) m.cerrar();
        } }, "Sí, quitar");
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), si);
      } });
    }

    /* Las ventas cobradas del mes y los pedidos que llegaron sin vendedor */
    function hojaVentas(d) {
      const cobradas = d.ventas.filter((x) => x.vendedor_id && x.cobrado), sin = d.ventas.filter((x) => !x.vendedor_id);
      const con = d.vendedores.filter((v) => cobradas.some((x) => x.vendedor_id === v.id));
      const opciones = [["todas", tr("Cobradas"), cobradas]].concat(con.length > 1 ? con.map((v) => [v.id, v.nombre, cobradas.filter((x) => x.vendedor_id === v.id)]) : [], sin.length ? [["sin", tr("Sin vendedor"), sin]] : []);
      const op = opciones.find((o) => o[0] === V.de) || opciones[0], lista = op[2], ver = V.todas ? lista : lista.slice(0, 20);
      const excel = h("button", { class: "btn btn-sec btn-chico", type: "button", disabled: !cobradas.length && !d.ventas.some((x) => x.vendedor_id), onclick: async () => {
        excel.disabled = true;
        try { await descargar(S, d); } catch (err) { EU.aviso((tr("No se pudo preparar el archivo.") + " " + (err.message || "")).trim(), true); }
        excel.disabled = false;
      } }, "Descargar Excel");
      return h("section", { class: "hoja" },
        h("div", { class: "hoja-fila" }, h("h2", {}, tr("Ventas de") + " " + nombreMes(d.mes)), excel),
        opciones.length > 1 ? h("div", { class: "rep-filtros", role: "group", "aria-label": tr("Qué ventas ver") }, opciones.map((o) => h("button", { type: "button", class: "chip-filtro", "data-no-traducir": "", "aria-pressed": String(o === op), onclick: () => { V.de = o[0]; V.todas = false; armar(); } }, o[1] + " (" + o[2].length + ")"))) : null,
        op[0] === "sin" ? h("p", { class: "ayuda" }, "Pedidos que llegaron por tu enlace normal. Si alguno lo trajo un vendedor, elígelo y queda a su nombre.") : null,
        lista.length ? h("div", { class: "rep-pedidos" }, ver.map((x) => fichaVenta(d, x))) : h("p", { class: "suave" }, "Todavía no hay ventas cobradas este mes. Aparecen aquí cuando tocas «Ya la cobré»."),
        ver.length < lista.length ? h("button", { class: "btn btn-plano", type: "button", onclick: () => { V.todas = true; armar(); } }, f("Ver las {n}", { n: lista.length })) : null);
    }

    function hojaAnotar(activos) {
      const quien = h("select", { class: "entrada", id: "ven-an-quien" }, activos.map((v) => h("option", { value: v.id, "data-no-traducir": "" }, v.nombre)));
      const monto = h("input", { type: "text", inputmode: "decimal", id: "ven-an-monto", maxlength: 12, autocomplete: "off", placeholder: "0" });
      const nota = h("input", { class: "entrada", type: "text", id: "ven-an-nota", maxlength: 120, autocomplete: "off", placeholder: "Ej: 2 franelas negras" });
      const error = h("p", { class: "error-campo", role: "alert", hidden: true });
      const euro = EU.pais && EU.pais.moneda === "EUR", simbolo = (EU.pais && EU.pais.simbolo) || "$";
      const b = h("button", { class: "btn btn-sec", type: "submit" }, "Anotar venta");
      return h("section", { class: "hoja" }, h("details", { class: "plegable", open: !!V.anotando, ontoggle: (e) => { V.anotando = e.currentTarget.open; } },
        h("summary", {}, "Anotar una venta a mano"),
        h("form", { class: "campos", novalidate: true, onsubmit: async (e) => {
          e.preventDefault();
          const n = EU.leerDinero(monto.value);
          error.hidden = n > 0;
          if (!(n > 0)) { error.textContent = "Escribe el monto de la venta."; monto.focus(); return; }
          await hacer(b, "eu_venta_anotar", { p_vendedor: quien.value, p_monto: n, p_nota: nota.value.trim() || null }, tr("Venta anotada."));
        } },
          h("p", { class: "ayuda" }, "Para lo que se vendió por fuera de tu página. Se anota ya cobrada y también suma en tus reportes de Ventas."),
          h("div", { class: "campo" }, h("label", { for: "ven-an-quien" }, "Vendedor"), quien),
          h("div", { class: "campo" }, h("label", { for: "ven-an-monto" }, "Monto, sin el envío"), h("div", { class: "con-prefijo" }, euro ? null : h("span", {}, simbolo), monto, euro ? h("span", { class: "der" }, "€") : null)),
          h("div", { class: "campo" }, h("label", { for: "ven-an-nota" }, "Qué vendió (opcional)"), nota), error, h("div", { class: "acciones" }, b))));
    }

    if (V.datos) { setTimeout(() => { if (vigente()) cargar(true); }, 0); armar(); } else setTimeout(() => cargar(false), 0);
    return [cont];
  }

  /* ---------- Excel del mes ---------- */
  function descargar(S, d) {
    const quien = (id) => (d.vendedores.find((v) => v.id === id) || {}).nombre || "";
    const cab = (l) => l.map((v) => ({ v: tr(v), e: "encabezado" })), $ = (n) => ({ v: Math.round((Number(n) || 0) * 100) / 100, e: "dinero" }), $n = (n) => ({ v: Math.round((Number(n) || 0) * 100) / 100, e: "dineroNegrita" });
    const mes = nombreMes(d.mes), moneda = " (" + ((EU.pais && EU.pais.moneda) || "USD") + ")";
    const lista = d.vendedores.filter((v) => v.activo || Number(v.cobradas) || Number(v.pendientes));
    const ventas = d.ventas.filter((x) => x.vendedor_id);
    return EU.entregarArchivo(EU.xlsx([
      { nombre: tr("Comisiones"), anchos: [28, 12, 16, 16, 18, 18, 12], filas: [[{ v: tr("Comisiones") + " · " + S.nombre, e: "titulo" }], [mes], [],
        cab(["Vendedor", "% actual", "Ventas cobradas", "Vendido", "Comisión", "Por cobrar", "Clientes"]).map((c, i) => (i > 2 && i < 6 ? { v: c.v + moneda, e: c.e } : c))]
        .concat(lista.map((v) => [v.nombre, Number(v.comision) || 0, Number(v.cobradas) || 0, $(v.vendido), $(v.ganado), $(v.por_cobrar), Number(v.clientes) || 0]),
          [[{ v: tr("Total"), e: "negrita" }, "", { v: suma(lista, "cobradas"), e: "negrita" }, $n(suma(lista, "vendido")), $n(suma(lista, "ganado")), $n(suma(lista, "por_cobrar")), ""]]) },
      { nombre: tr("Ventas"), anchos: [14, 14, 24, 14, 48, 14, 8, 14], filas: [cab(["Pedido", "Cobrada", "Vendedor", "Llegó por", "Productos", "Venta", "%", "Comisión"]).map((c, i) => (i === 5 || i === 7 ? { v: c.v + moneda, e: c.e } : c))]
        .concat(ventas.map((x) => [EU.diaDe(x.creado), x.cobrado ? EU.diaDe(x.cobrado) : tr("Por cobrar"), quien(x.vendedor_id), CANALES[x.canal] || "", productos(x), $(x.base), Number(x.comision) || 0, $(comisionDe(x))])) },
    ]), "vendedores-" + S.sitio.slug + "-" + d.mes + ".xlsx");
  }

  /* ---------- En «Hoy»: solo si los tiene activados y hay algo por cobrar ---------- */
  function tarjetaHoy(ctx) {
    const S = ctx.S;
    if (!S.P || !S.P.vendedores || !S.sitio) return null;
    const caja = h("section", { class: "hoja resumen-hoy", hidden: true });
    const mostrar = (d) => {
      const pend = d.permitido && d.activo ? d.ventas.filter((x) => x.vendedor_id && !x.cobrado) : [];
      if (!pend.length) return;
      caja.replaceChildren(h("div", { class: "hoja-fila" }, h("h2", {}, "Ventas de tus vendedores"),
        h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => ctx.irA("vendedores") }, "Ver y marcar")),
        h("p", { class: "banda ambar" }, f(pend.length === 1 ? "1 venta por cobrar ({m})" : "{n} ventas por cobrar ({m})", { n: pend.length, m: dinero(suma(pend, "base")) }) + ". " + tr("Cuando te paguen, márcalas y la comisión se suma.")));
      caja.hidden = false;
    };
    const sitio = S.sitio.id;
    if (S.venHoy && S.venHoy.sitio === sitio && Date.now() - S.venHoy.t < 60000) mostrar(S.venHoy.d);
    else traer(ctx, null).then((d) => { S.venHoy = { sitio, t: Date.now(), d }; mostrar(d); }).catch(() => { /* la tarjeta es un extra */ });
    return caja;
  }

  EU.panelVendedores = { pintar, tarjetaHoy };
})();
