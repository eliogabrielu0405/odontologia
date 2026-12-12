/* «Quiero ser afiliado»: la persona deja su nombre y su WhatsApp, elige su código y le sale su enlace al
   momento para compartirlo. El código queda activo de una vez; el admin lo ve en Creadores como «Nuevo».
   Ver sql/2026-12-12_afiliados.sql. */
(function () {
  "use strict";
  const C = window.EU_CONFIG;
  const EU = window.EU;
  const h = EU.h;
  const api = EU.crearApi({ llave: "eu:afiliados", almacen: "sesion" });
  const app = document.getElementById("app");
  const WA = EU.soloNumeros(C.whatsappMarca);
  const waEU = (texto) => "https://wa.me/" + WA + "?text=" + encodeURIComponent(texto);
  const plata = (n) => "$" + (Math.round(Number(n || 0) * 100) / 100).toFixed(2).replace(/\.00$/, "").replace(".", ",");
  const limpiarCodigo = (t) => String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  const base = "https://" + (C.dominioBase ? "www." + C.dominioBase : location.host);
  let cond = { inscripcion: true, descuento: 10, basico: 2, premium: 2 };

  function cabecera() {
    return h("header", { class: "af-cab" },
      h("a", { class: "marca-eu", href: "/" }, h("img", { src: "/img/favicon.svg", alt: "" }), C.marca || "Tiendo"),
      h("a", { class: "btn btn-sec btn-chico", href: "/registro/" }, "Crear mi página"));
  }

  const igual = () => Number(cond.basico) === Number(cond.premium);
  function cifras() {
    return h("section", { class: "af-cifras" + (igual() ? " dos" : ""), "aria-label": "Lo que ganas" },
      igual() ? h("div", { class: "af-cifra fuerte" }, h("b", {}, plata(cond.basico)), h("span", {}, "por cada mes que pague un negocio, en plan Básico o Premium"))
        : h("div", { class: "af-cifra fuerte" }, h("b", {}, plata(cond.basico)), h("span", {}, "por cada mes que pague un negocio en plan Básico")),
      igual() ? null : h("div", { class: "af-cifra" }, h("b", {}, plata(cond.premium)), h("span", {}, "por cada mes en plan Premium")),
      h("div", { class: "af-cifra" }, h("b", {}, cond.descuento + "%"), h("span", {}, "de descuento para quien use tu código")));
  }

  function pasos() {
    return h("section", { class: "hoja af-como", style: "display:grid;gap:16px" },
      h("h2", {}, "Cómo funciona"),
      h("ol", { class: "af-pasos" },
        h("li", {}, h("b", {}, "Inscríbete aquí gratis"), "Eliges tu código (por ejemplo tu nombre) y te sale tu enlace al momento."),
        h("li", {}, h("b", {}, "Compártelo con negocios que conozcas"), "En tus estados, grupos y redes. Quien se registre con tu enlace o tu código tiene " + cond.descuento + "% de descuento en cada pago."),
        h("li", {}, h("b", {}, "Ganas cada vez que pagan"), "No solo el primer mes: también cuando renuevan. Te avisamos por WhatsApp y te pagamos tus comisiones.")),
      h("p", { class: "af-ejemplo" }, "Ejemplo: si 5 negocios que trajiste pagan " + (igual() ? "su plan" : "el plan Básico") + " todos los meses, ganas " + plata(cond.basico * 5) + " cada mes. Si uno paga el año completo, ganas " + plata(cond.basico * 10) + " de una vez."));
  }

  function formulario() {
    const d = { nombre: "", whatsapp: "", codigo: "" };
    const nombre = h("input", { class: "entrada", id: "af-nombre", type: "text", maxlength: 80, autocomplete: "name", placeholder: "Ej: María Pérez" });
    const whatsapp = h("input", { class: "entrada", id: "af-whatsapp", type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: 22, placeholder: "Ej: 0414 123 4567" });
    const codigo = h("input", { class: "entrada", id: "af-codigo", type: "text", maxlength: 20, autocapitalize: "characters", spellcheck: false, placeholder: "Ej: MARIA" });
    const estado = h("p", { class: "af-estado", id: "af-estado", "aria-live": "polite" });
    const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
    const boton = h("button", { class: "btn btn-ancho", type: "submit", style: "min-height:52px;font-size:17px" }, "Quiero mi código");
    let revisarT, revisarN = 0;

    nombre.addEventListener("input", () => {
      d.nombre = nombre.value;
      // Mientras no toque el código, se le propone uno con su primer nombre
      if (!codigo.dataset.tocado) { codigo.value = limpiarCodigo(EU.slug(nombre.value).split("-")[0]).slice(0, 12); d.codigo = codigo.value; revisar(); }
      error.hidden = true;
    });
    whatsapp.addEventListener("input", () => { d.whatsapp = whatsapp.value; error.hidden = true; });
    codigo.addEventListener("input", () => {
      codigo.dataset.tocado = "1";
      const limpio = limpiarCodigo(codigo.value);
      if (limpio !== codigo.value) codigo.value = limpio;
      d.codigo = limpio; error.hidden = true; revisar();
    });
    function revisar() {
      clearTimeout(revisarT);
      const c = d.codigo, n = ++revisarN;
      estado.className = "af-estado";
      if (!c) { estado.textContent = ""; return; }
      if (c.length < 4) { estado.textContent = "Usa al menos 4 letras o números."; return; }
      estado.textContent = "Revisando…";
      revisarT = setTimeout(() => {
        api.rpc("eu_codigo_libre", { p_codigo: c }).then((libre) => {
          if (n !== revisarN) return;
          estado.className = "af-estado " + (libre ? "ok" : "mal");
          estado.textContent = libre ? "¡" + c + " está libre!" : c + " ya lo tiene otra persona. Prueba con otro.";
        }).catch(() => { if (n === revisarN) { estado.textContent = ""; } });
      }, 350);
    }

    const form = h("form", { class: "hoja af-form", novalidate: true, style: "display:grid;gap:14px" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Inscríbete gratis"), h("p", {}, "Te sale tu código y tu enlace al momento.")),
      h("div", { class: "campo" }, h("label", { for: "af-nombre" }, "Tu nombre"), nombre),
      h("div", { class: "campo" }, h("label", { for: "af-whatsapp" }, "Tu WhatsApp"), whatsapp,
        h("p", { class: "ayuda" }, "Para avisarte de tus comisiones. Si no estás en Venezuela, escríbelo con el código de tu país (+57, +56…).")),
      h("div", { class: "campo" }, h("label", { for: "af-codigo" }, "Tu código"), codigo,
        h("p", { class: "ayuda" }, "De 4 a 20 letras o números, sin espacios. Es lo que van a escribir los negocios."), estado),
      error, boton,
      h("p", { class: "chico suave" }, "Al inscribirte aceptas que te escribamos por WhatsApp sobre tus comisiones. ", h("a", { href: "/terminos/" }, "Términos"), " · ", h("a", { href: "/privacidad/" }, "Privacidad")));

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const falta = d.nombre.trim().length < 2 ? ["Escribe tu nombre.", nombre]
        : EU.soloNumeros(d.whatsapp).length < 10 ? ["Escribe tu WhatsApp completo, por ejemplo 0414 123 4567", whatsapp]
        : !/^[A-Z0-9]{4,20}$/.test(d.codigo) ? ["Tu código lleva de 4 a 20 letras o números, sin espacios.", codigo] : null;
      if (falta) { error.textContent = falta[0]; error.hidden = false; falta[1].focus(); return; }
      boton.disabled = true; boton.textContent = "Creando tu código";
      try {
        const tel = d.whatsapp.trim().startsWith("+") ? EU.soloNumeros(d.whatsapp) : d.whatsapp;
        const r = await api.rpc("eu_quiero_ser_afiliado", { p_nombre: d.nombre.trim(), p_whatsapp: tel, p_codigo: d.codigo });
        listo(Object.assign({ nombre: d.nombre.trim() }, r || {}));
      } catch (err) {
        const tecnica = err.status !== 404 && /^[0-9A-Z]{5}$/.test(String(err.codigo || "")) && err.codigo !== "P0001";
        if (tecnica && EU.reportarFalla) EU.reportarFalla("Afiliados: " + err.message, "código " + err.codigo);
        error.textContent = err.status === 404 ? "La inscripción todavía no está disponible. Escríbenos por WhatsApp."
          : tecnica ? "No pudimos crear tu código por una falla de nuestro lado. Intenta de nuevo en un rato o escríbenos por WhatsApp."
          : err.message || "No se pudo crear tu código. Intenta de nuevo.";
        error.hidden = false;
        boton.disabled = false; boton.textContent = "Quiero mi código";
      }
    });
    return form;
  }

  function listo(r) {
    const codigo = String(r.codigo || "");
    const enlace = base + "/registro/?codigo=" + encodeURIComponent(codigo);
    const copiar = h("button", { class: "btn btn-sec", type: "button" }, "Copiar enlace");
    copiar.addEventListener("click", () => EU.copiar(enlace, copiar));
    const mensaje = "¿Tienes un negocio? 🙌 Con Tiendo tienes tu página de pedidos con tus productos y precios, y los pedidos te llegan directo a tu WhatsApp. Pruébala gratis y con mi código " + codigo + " tienes " + (r.descuento != null ? r.descuento : cond.descuento) + "% de descuento: " + enlace;
    const compartir = h("a", { class: "btn btn-verde", href: "https://wa.me/?text=" + encodeURIComponent(mensaje), target: "_blank", rel: "noopener" }, "Compartir por WhatsApp");
    document.title = "Tu código de afiliado: " + codigo;
    const hoja = h("section", { class: "hoja af-listo", role: "status" },
      h("h2", {}, "¡Listo, " + String(r.nombre || "").split(" ")[0] + "! Este es tu código"),
      h("div", { class: "af-grande" }, codigo),
      h("p", {}, "Y este es tu enlace. Quien se registre con él ya lleva tu código puesto:"),
      h("div", { class: "af-enlace" }, enlace),
      h("div", { class: "acciones" }, copiar, compartir),
      h("p", { class: "suave chico" }, "Ganas " + (Number(r.basico) === Number(r.premium) || r.basico == null ? plata(r.basico != null ? r.basico : cond.basico) + " por cada mes que pague un negocio, en Básico o Premium" : plata(r.basico) + " por cada mes que pague un negocio en Básico y " + plata(r.premium) + " en Premium") + ", también en las renovaciones. Guarda tu código: toma una captura de esta pantalla."),
      WA ? h("a", { class: "btn btn-sec btn-chico", href: waEU("Hola, me acabo de inscribir como afiliado de Tiendo con el código " + codigo + "."), target: "_blank", rel: "noopener" }, "Escríbenos por WhatsApp") : null);
    app.replaceChildren(h("div", { class: "af" }, cabecera(), h("main", { style: "max-width:560px;margin:18px auto 0" }, hoja)));
    window.scrollTo(0, 0);
  }

  function cerrado() {
    app.replaceChildren(h("div", { class: "af" }, cabecera(),
      h("main", { class: "hoja af-listo", style: "max-width:560px;margin:18px auto 0" },
        h("h2", {}, "Por ahora no estamos sumando afiliados"),
        h("p", { class: "suave" }, "Escríbenos por WhatsApp y te avisamos cuando abramos de nuevo."),
        WA ? h("a", { class: "btn btn-verde", href: waEU("Hola, quiero ser afiliado de Tiendo."), target: "_blank", rel: "noopener" }, "Escribir por WhatsApp") : null)));
  }

  function pintar() {
    if (!cond.inscripcion) { cerrado(); return; }
    app.replaceChildren(h("div", { class: "af" }, cabecera(),
      h("section", { class: "af-titulo" },
        h("h1", {}, "Gana dinero recomendando Tiendo"),
        h("p", {}, "Conoces negocios que venden por WhatsApp. Recomiéndales su página de pedidos y gana una comisión cada mes que paguen.")),
      h("div", { class: "af-cuerpo" }, cifras(), formulario(), pasos())));
  }

  pintar();
  api.rpc("eu_condiciones_afiliados", {}).then((r) => { if (r) { cond = Object.assign(cond, r); pintar(); } }).catch(() => { /* con los valores de fábrica */ });
})();
