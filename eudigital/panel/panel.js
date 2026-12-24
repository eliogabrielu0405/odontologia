/* Panel del cliente: aquí el dueño del negocio cambia su página y paga su suscripción. */
(function () {
  "use strict";
  const C = window.EU_CONFIG;
  const K = window.EU_CATALOGOS;
  const EU = window.EU;
  const h = EU.h;
  const api = EU.crearApi({ llave: "eu:panel", almacen: "local", exigeSesion: true });
  const app = document.getElementById("app");
  const params = new URLSearchParams(location.search);
  const WA_EU = EU.soloNumeros(C.whatsappMarca);

  // Una cuenta puede tener varias páginas (plan Pro). "sitio" es la que se está editando;
  // "principal" es la que lleva el usuario y la suscripción.
  const S = {
    sitio: null, sitios: [], principal: null, cuenta: null, pagos: [], ajustes: {}, planes: EU.planes.leer(), P: null,
    borrador: null, nombre: "", guardado: "", seccion: "hoy", subiendo: 0, subidas: new Set(),
    editor: null, vistaPendiente: false, guardando: false,
    resumen: null, resumenT: 0, resumenError: "", pago: null,
  };
  const ORDEN = ["pizzeria", "arepera", "burgers", "delicias", "helados", "restaurante", "sushi", "panaderia", "boutique", "personalizados", "neon", "licoreria", "bodegon", "farmacia", "repuestos", "motos", "tecnologia", "detodito", "producto", "agropecuaria", "consultorio", "barberia", "maquillaje", "unas", "salon", "lavadoras", "lavanderia", "viajes"];
  const PLANTILLAS = () => ORDEN.map((id) => (window.EU_PLANTILLAS || {})[id]).filter(Boolean);
  const LLAVE_PAGINA = "eu:panel:pagina";

  /* ---------- Utilidades ---------- */
  const firma = () => JSON.stringify({ n: S.nombre, c: S.borrador });
  const sucio = () => S.borrador && firma() !== S.guardado;
  const llaveBorrador = () => "eu:borrador:" + S.sitio.id;
  const enlacePagina = (s) => EU.enlaceNegocio((s || S.sitio).slug);
  const plan = () => (S.cuenta && S.cuenta.plan) || "basico";
  // Plantilla del plan Pro en la página principal (con ella no se puede pagar el Básico)
  const premiumEnUso = () => [S.principal].map((s) => s && (window.EU_PLANTILLAS || {})[s.plantilla]).filter((P) => P && P.premium); // con el Básico solo queda en línea la principal
  const nombresPremium = () => premiumEnUso().map((P) => P.nombre).join(", ");
  const pildoraPremium = (P) => (P && P.premium ? h("span", { class: "premium-pill" }, "★ Pro") : null);
  const ciclo = () => (S.cuenta && S.cuenta.ciclo) || "mensual";
  // Páginas del plan Pro de Sonrisas: el doctor entra desde esa app y allá paga, así que aquí no hay planes ni contraseña
  const esSonrisas = () => !!S.cuenta && S.cuenta.origen === "sonrisas";
  const enlaceSonrisas = (ruta) => String(C.sonrisas || "") + (ruta || "#pagina-web");
  const LLAVE_SONRISAS = "eu:panel:sonrisas"; // este navegador entra desde Sonrisas: al vencer la sesión se le manda allá
  const deSonrisas = () => { try { return localStorage.getItem(LLAVE_SONRISAS) === "1"; } catch (_) { return false; } };
  function recordarSonrisas(si) { try { if (si) localStorage.setItem(LLAVE_SONRISAS, "1"); else localStorage.removeItem(LLAVE_SONRISAS); } catch (_) { /* sin almacenamiento */ } }
  function estadoCuenta() {
    const e = EU.estadoCuenta(S.principal || S.sitio, S.cuenta, S.ajustes.diasGracia);
    if (!esSonrisas()) return e;
    const texto = {
      suspendida: "Tu página no se ve: tu plan Pro de Sonrisas no está activo. Al renovarlo vuelve sola, con todo lo que cargaste.",
      vencida: "Tu plan Pro de Sonrisas venció. Renuévalo para que tu página siga en línea.",
      activa: "Tu página es parte de tu plan Pro de Sonrisas.",
    }[e.id];
    return Object.assign({}, e, { texto: texto || e.texto.replace(/^Vence/, "Tu plan Pro de Sonrisas vence") });
  }
  // Una página adicional queda en pausa cuando la cuenta baja a un plan de una sola página
  const enPausa = () => !!(S.sitio && S.sitio.principal && S.sitio.estado === "suspendido" && S.principal && S.principal.estado === "activo");
  const marca = () => S.ajustes.marca || C.marca || "Tiendo";
  const waEU = (texto) => "https://wa.me/" + WA_EU + "?text=" + encodeURIComponent(texto);
  function cargando(texto) { app.replaceChildren(h("div", { class: "cargando-pantalla" }, h("p", {}, h("span", { class: "punto-carga" }), texto || "Cargando"))); }

  /* ---------- Entrada ---------- */
  const enlacesLegales = () => h("p", { class: "chico suave legales" },
    h("a", { href: "/terminos/", target: "_blank", rel: "noopener" }, "Términos y condiciones"), " · ",
    h("a", { href: "/privacidad/", target: "_blank", rel: "noopener" }, "Política de privacidad"));
  /* El usuario: dónde lo ve la persona y qué decirle cuando ninguna página se llama así.
     EU.usuarioDe acepta también el nombre del negocio o el enlace pegado. */
  const ayudaUsuario = (id) => h("p", { class: "ayuda", id }, "Es el que sale en el enlace de tu página: tu-usuario." + (C.dominioBase || location.host));
  const noHayPagina = (u) => "No hay ninguna página con el usuario «" + u + "». Revísalo en el enlace de tu página.";
  const NO_ES_CORREO = "Tu usuario no es tu correo: es el que sale en el enlace de tu página.";
  // Cuando el usuario y la contraseña (o el código) no coinciden, dice si lo que falla es el usuario.
  // eu_usuario_libre da «libre» cuando el usuario está bien escrito y ninguna página lo tiene.
  async function avisoDeUsuario(u) {
    if (u.includes("@")) return NO_ES_CORREO;
    try { if ((await api.rpc("eu_usuario_libre", { p_usuario: u })) === true) return noHayPagina(u); }
    catch (_) { /* sin conexión: queda el aviso general */ }
    return "";
  }

  /* Recuperar la contraseña con el código de recuperación (sin escribirle a Tiendo) */
  function pantallaRecuperar(usuarioPrevio) {
    document.title = "Cambia tu contraseña";
    const usuario = h("input", { class: "entrada", id: "r-usuario", type: "text", autocomplete: "username", autocapitalize: "none", spellcheck: false, value: String(usuarioPrevio || params.get("u") || "").trim(), required: true, "aria-describedby": "r-usuario-ayuda" });
    const codigo = h("input", { class: "entrada codigo-entrada", id: "r-codigo", type: "text", autocomplete: "one-time-code", autocapitalize: "characters", spellcheck: false, maxlength: 20, placeholder: "XXXX-XXXX-XXXX", required: true });
    const a = h("input", { class: "entrada", id: "r-clave", type: "password", autocomplete: "new-password", minlength: 8, required: true });
    const b = h("input", { class: "entrada", id: "r-repite", type: "password", autocomplete: "new-password", minlength: 8, required: true });
    const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
    const boton = h("button", { class: "btn btn-ancho", type: "submit" }, "Cambiar y entrar");
    const form = h("form", { class: "hoja entrada-hoja", novalidate: true },
      h("div", { class: "hoja-fila" }, h("div", { class: "marca-eu" }, h("img", { src: "/img/favicon.svg", alt: "" }), C.marca || "Tiendo"),
        EU.selectorIdiomas ? EU.selectorIdiomas() : null),
      h("div", { class: "hoja-cab" }, h("h1", {}, "Cambia tu contraseña"), h("p", {}, "Con tu usuario y tu código de recuperación (el que guardaste, como K7QM-3XHP-9TAD).")),
      h("div", { class: "campos" },
        h("div", { class: "campo" }, h("label", { for: "r-usuario" }, "Usuario"), usuario, ayudaUsuario("r-usuario-ayuda")),
        h("div", { class: "campo" }, h("label", { for: "r-codigo" }, "Código de recuperación"), codigo),
        h("div", { class: "dos-col" },
          h("div", { class: "campo" }, h("label", { for: "r-clave" }, "Contraseña nueva"), a),
          h("div", { class: "campo" }, h("label", { for: "r-repite" }, "Repítela"), b)),
        h("p", { class: "ayuda" }, "Al menos 8 letras o números. El código sirve una sola vez: después de entrar, crea uno nuevo.")),
      error, boton,
      h("p", { class: "chico suave" }, "¿No tienes tu código? ", h("a", { href: waEU("Hola, olvidé la contraseña del panel de mi página y no tengo mi código de recuperación."), target: "_blank", rel: "noopener" }, "Escríbenos por WhatsApp"), "."),
      h("hr", { class: "separa" }),
      h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => pantallaEntrada() }, "Volver a entrar con mi contraseña"),
      enlacesLegales());
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      const u = EU.usuarioDe(usuario.value), cod = codigo.value.trim();
      const falta = !u ? "Escribe tu usuario." : u.includes("@") ? NO_ES_CORREO : u.length > 40 ? noHayPagina(u) :
        cod.replace(/[^A-Za-z0-9]/g, "").length !== 12 ? "El código tiene 12 letras y números, como K7QM-3XHP-9TAD." :
        a.value.length < 8 ? "La contraseña debe tener al menos 8 caracteres." : a.value !== b.value ? "Las dos contraseñas no son iguales." : "";
      if (falta) { error.textContent = falta; error.hidden = false; return; }
      boton.disabled = true; boton.textContent = "Cambiando";
      try {
        const ok = await api.rpc("eu_recuperar_clave", { p_usuario: u, p_codigo: cod, p_clave: a.value });
        if (!ok) throw new Error((await avisoDeUsuario(u)) || "El usuario o el código no son correctos.");
        await api.entrar(u, a.value);
        await cargar();
        EU.aviso("Listo, tu contraseña nueva ya funciona. Crea un código nuevo en Primeros pasos.");
      } catch (err) {
        error.textContent = err.message; error.hidden = false; boton.disabled = false; boton.textContent = "Cambiar y entrar";
      }
    });
    app.replaceChildren(h("main", { class: "entrada-pantalla" }, form));
    (usuario.value ? codigo : usuario).focus();
  }

  // Un doctor de Sonrisas no tiene usuario ni contraseña de Tiendo: vuelve a abrir su página desde la app
  function pantallaSonrisas(mensaje) {
    document.title = "Abre tu página desde Sonrisas";
    app.replaceChildren(h("main", { class: "entrada-pantalla" }, h("div", { class: "hoja entrada-hoja" },
      h("div", { class: "marca-eu" }, h("img", { src: "/img/favicon.svg", alt: "" }), C.marca || "Tiendo"),
      h("div", { class: "hoja-cab" }, h("h1", {}, "Abre tu página desde Sonrisas"),
        h("p", {}, "En Sonrisas, entra a «Mi página web» y toca «Editar mi página». No necesitas otra contraseña.")),
      mensaje ? h("p", { class: "banda ambar", role: "alert" }, mensaje) : null,
      h("a", { class: "btn btn-ancho", href: enlaceSonrisas() }, "Ir a Sonrisas"),
      h("hr", { class: "separa" }),
      h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { recordarSonrisas(false); pantallaEntrada(); } }, "Tengo una página de " + (C.marca || "Tiendo") + " con usuario y contraseña"),
      enlacesLegales())));
  }
  async function entrarDesdeSonrisas(pase) {
    cargando("Abriendo tu página");
    try {
      const r = await api.entrarSonrisas(pase);
      recordarSonrisas(true);
      await cargar(r.usuario);
    } catch (err) { pantallaSonrisas(err.message); }
  }

  function pantallaEntrada(mensaje, usuarioPrevio) {
    if (deSonrisas()) return pantallaSonrisas(mensaje && mensaje.replace("Vuelve a entrar", "Ábrela de nuevo desde Sonrisas"));
    document.title = "Entra a tu página";
    const usuario = h("input", { class: "entrada", id: "usuario", type: "text", autocomplete: "username", autocapitalize: "none", spellcheck: false, value: usuarioPrevio || params.get("u") || "", required: true, "aria-describedby": "usuario-ayuda" });
    const clave = h("input", { class: "entrada", id: "clave", type: "password", autocomplete: "current-password", required: true });
    const ver = h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { clave.type = clave.type === "password" ? "text" : "password"; ver.textContent = clave.type === "password" ? "Mostrar" : "Ocultar"; } }, "Mostrar");
    const error = h("p", { class: "banda rojo", role: "alert", hidden: !mensaje }, mensaje || "");
    const boton = h("button", { class: "btn btn-ancho", type: "submit" }, "Entrar");
    const form = h("form", { class: "hoja entrada-hoja", novalidate: true },
      h("div", { class: "hoja-fila" }, h("div", { class: "marca-eu" }, h("img", { src: "/img/favicon.svg", alt: "" }), C.marca || "Tiendo"),
        EU.selectorIdiomas ? EU.selectorIdiomas() : null),
      h("div", { class: "hoja-cab" }, h("h1", {}, "Entra a tu página"), h("p", {}, "Con tu usuario y tu contraseña.")),
      h("div", { class: "campos" },
        h("div", { class: "campo" }, h("label", { for: "usuario" }, "Usuario"), usuario, ayudaUsuario("usuario-ayuda")),
        h("div", { class: "campo" }, h("div", { class: "hoja-fila" }, h("label", { for: "clave", style: "font-weight:700" }, "Contraseña"), ver), clave)),
      error, boton,
      h("p", { class: "chico suave" }, "¿Se te olvidó la contraseña? ", h("button", { class: "btn btn-plano btn-chico enlace-btn", type: "button", onclick: () => pantallaRecuperar(EU.usuarioDe(usuario.value)) }, "Cámbiala con tu código"), "."),
      h("hr", { class: "separa" }),
      h("div", { class: "acciones", style: "justify-content:space-between" },
        h("a", { class: "btn btn-sec btn-chico", href: "/registro/" }, "Crear mi página gratis"),
        EU.app && !EU.app.instalada ? h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => EU.app.abrir() }, "Instalar la app") : null),
      enlacesLegales());
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      const u = EU.usuarioDe(usuario.value);
      if (!u || !clave.value) { error.textContent = "Escribe tu usuario y tu contraseña."; error.hidden = false; return; }
      boton.disabled = true; boton.textContent = "Entrando";
      try { await api.entrar(u, clave.value); await cargar(); }
      catch (err) {
        const noCoinciden = err.codigo === "invalid_credentials" || err.status === 400;
        error.textContent = noCoinciden ? (await avisoDeUsuario(u)) || "El usuario o la contraseña no son correctos." : err.message;
        error.hidden = false; boton.disabled = false; boton.textContent = "Entrar";
      }
    });
    app.replaceChildren(h("main", { class: "entrada-pantalla" }, form));
    (usuario.value ? clave : usuario).focus();
  }

  /* ---------- Carga de datos ---------- */
  // Abre el panel en una de las páginas de la cuenta: la que se pide, la última que se editó o la principal.
  async function cargar(slug) {
    cargando("Abriendo tu página");
    try {
      const uid = api.sesion.uid;
      const sitios = await api.select("eu_sitios", "select=id,slug,nombre,plantilla,estado,actualizado,dominio,principal,creado&dueno=eq." + uid + "&order=creado.asc");
      if (!sitios || !sitios.length) return pantallaSinPagina();
      S.sitios = sitios;
      S.principal = sitios.find((x) => !x.principal) || sitios[0];
      let quiere = slug || params.get("p") || "";
      if (!quiere) { try { quiere = localStorage.getItem(LLAVE_PAGINA) || ""; } catch (_) { /* sin almacenamiento */ } }
      const elegido = sitios.find((x) => x.slug === quiere) || S.principal;
      const [contenido, cuentas, pagos, ajustes, regalos] = await Promise.all([
        api.select("eu_sitios", "select=contenido&id=eq." + elegido.id),
        api.select("eu_cuentas", "select=*&sitio_id=eq." + S.principal.id),
        api.select("eu_pagos", "select=*&sitio_id=eq." + S.principal.id + "&order=creado.desc&limit=40"),
        api.select("eu_ajustes", "select=datos&id=eq.eu").catch(() => []),
        // Créditos de IA de regalo que siguen vigentes, con el mensaje que puso el admin
        api.select("eu_ia_regalos", "select=id,mensaje,hasta&sitio_id=eq." + S.principal.id + "&hasta=gt." + encodeURIComponent(new Date().toISOString()) + "&order=creado.desc&limit=3").catch(() => []),
      ]);
      S.regalos = Array.isArray(regalos) ? regalos.filter((x) => x && x.id && String(x.mensaje || "").trim()) : [];
      S.sitio = Object.assign({}, elegido, { contenido: (contenido && contenido[0] && contenido[0].contenido) || {} });
      try { localStorage.setItem(LLAVE_PAGINA, S.sitio.slug); } catch (_) { /* sin almacenamiento */ }
      S.cuenta = (cuentas && cuentas[0]) || null;
      recordarSonrisas(esSonrisas());
      S.pagos = pagos || [];
      S.ajustes = (ajustes && ajustes[0] && ajustes[0].datos) || {};
      S.planes = EU.planes.leer(S.ajustes);
      S.P = (window.EU_PLANTILLAS || {})[S.sitio.plantilla];
      if (!S.P) throw new Error("No encontramos la plantilla de tu página. Escríbele a Tiendo.");
      S.borrador = borradorGuardado();
      S.nombre = S.sitio.nombre;
      S.guardado = firma();
      S.resumen = null; S.resumenT = 0; S.subidas = new Set(); S.pago = null;
      recuperarBorrador();
      // Idioma de la cuenta: recién registrado se guarda el que eligió; si no, el panel se abre en el de la cuenta
      const idiomaCuenta = (S.cuenta && S.cuenta.idioma) || "es";
      if (params.get("bienvenida")) { if (EU.idioma && EU.idioma !== idiomaCuenta) guardarIdioma(EU.idioma); }
      else if (EU.idiomaCambiar && !params.get("lang") && EU.idioma && idiomaCuenta !== EU.idioma) { EU.idiomaCambiar(idiomaCuenta); return; }
      pintarPanel();
      marcarPanel();
      EU.panelNovedades.cargar(novedades());
      revisarCodigo();
      cargarCitas(true);
      cargarStock(true);
      if (location.hash === "#agenda" && S.P.agenda) { history.replaceState(null, "", location.pathname + location.search); irA("agenda"); }
      avisarRegistro();
      if (params.get("bienvenida")) { quitarParametro("bienvenida"); abrirGuia(0); bienvenida(); }
      else if (S.seccion === "hoy" && guiaSola()) abrirGuia(0);
    } catch (err) {
      if (err.status === 401 || err.status === 403) { await api.salir(); return pantallaEntrada("Tu sesión venció. Vuelve a entrar."); }
      app.replaceChildren(h("main", { class: "entrada-pantalla" }, h("div", { class: "hoja entrada-hoja" },
        h("h1", {}, "No pudimos abrir tu panel"), h("p", { class: "suave" }, err.message),
        h("div", { class: "acciones" }, h("button", { class: "btn", type: "button", onclick: () => cargar() }, "Intentar de nuevo"), h("button", { class: "btn btn-sec", type: "button", onclick: salir }, "Salir")))));
    }
  }
  // Anota que el dueño abrió su panel (también con la sesión ya abierta), para el administrador de Tiendo.
  // La base lo guarda como mucho una vez cada 10 minutos; si falla, no pasa nada.
  function marcarPanel() { api.rpc("eu_marcar_panel", {}).catch(() => { /* es solo un dato para Tiendo */ }); }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S.sitio) { marcarPanel(); EU.panelNovedades.cargar(novedades(), true); } });
  function quitarParametro(nombre) {
    params.delete(nombre);
    const q = params.toString();
    history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash);
  }
  // El administrador se entera de cada registro nuevo (una sola vez por cuenta)
  function avisarRegistro() {
    if (!C.avisos || !S.cuenta || S.cuenta.origen !== "registro" || S.cuenta.aviso_alta) return;
    S.cuenta.aviso_alta = new Date().toISOString();
    api.funcion("eu-avisos", { accion: "registro" }).catch(() => { /* sin aviso: igual aparece en su lista de clientes */ });
  }
  // Pasa a editar otra página de la cuenta
  function cambiarPagina(slug) {
    if (slug === S.sitio.slug) { irA("hoy"); return; }
    if (S.subiendo) { EU.aviso("Espera a que terminen de subir las fotos.", true); return; }
    if (sucio() && !confirm("Tienes cambios sin guardar en " + S.nombre + ". ¿Cambiar de página de todas formas?")) return;
    try { localStorage.removeItem(llaveBorrador()); } catch (_) { /* nada */ }
    S.borrador = null; S.seccion = "hoy";
    S.citas = undefined; S.citasT = 0; S.citasPasadas = null; S.citasError = "";
    S.stock = undefined; S.stockFila = undefined; S.stockT = 0; S.stockError = "";
    S.rep = null; S.repCache = null; S.ven = null; S.venHoy = null;
    cargar(slug);
  }

  function pantallaSinPagina() {
    app.replaceChildren(h("main", { class: "entrada-pantalla" }, h("div", { class: "hoja entrada-hoja" },
      h("h1", {}, "Esta cuenta no tiene página"),
      h("p", { class: "suave" }, "Si eres de " + (C.marca || "Tiendo") + ", entra por el panel de administración. Si quieres una página para tu negocio, créala gratis."),
      h("div", { class: "acciones" }, h("a", { class: "btn", href: "/registro/" }, "Crear mi página"), h("a", { class: "btn btn-sec", href: "/admin/" }, "Panel de administración"), h("button", { class: "btn btn-plano", type: "button", onclick: salir }, "Salir")))));
  }

  async function salir() {
    if (S.borrador && sucio() && !confirm("Tienes cambios sin guardar. ¿Salir de todas formas?")) return;
    await api.salir();
    S.borrador = null;
    pantallaEntrada();
  }

  /* Copia de seguridad del borrador en el teléfono, por si se cierra la pestaña. Dice si quedó guardada. */
  function respaldar() {
    try {
      if (sucio()) localStorage.setItem(llaveBorrador(), JSON.stringify({ base: S.sitio.actualizado, n: S.nombre, c: S.borrador, t: Date.now() }));
      else localStorage.removeItem(llaveBorrador());
      return true;
    } catch (_) { return false; } // sin espacio: no pasa nada
  }
  function recuperarBorrador() {
    S.respaldo = null;
    try {
      const r = JSON.parse(localStorage.getItem(llaveBorrador()) || "null");
      if (r && r.base === S.sitio.actualizado && r.c && Date.now() - r.t < 7 * 86400000) S.respaldo = r;
      else localStorage.removeItem(llaveBorrador());
    } catch (_) { S.respaldo = null; }
  }

  /* ---------- Fotos ---------- */
  async function subirFoto(archivo, { max = 1000 } = {}) {
    if (!/^image\//.test(archivo.type)) throw new Error("Ese archivo no es una foto.");
    if (archivo.size > 25 * 1024 * 1024) throw new Error("Esa foto pesa demasiado. Prueba con otra.");
    S.subiendo++; pintarBarra();
    try {
      const blob = await EU.comprimirImagen(archivo, { max, calidad: 0.84 });
      if (blob.size > 3 * 1024 * 1024) throw new Error("La foto sigue muy pesada. Prueba con otra más pequeña.");
      const id = EU.idNuevo(), ext = EU.extension(blob);
      let ruta = S.sitio.id + "/" + id + "." + ext;
      // Versión chica (400 px) para las listas del menú: "id-g" es la grande y "id-p" la chica.
      // Las páginas usan la chica donde la foto sale pequeña y así gastan mucha menos transferencia.
      if (max > 480) {
        try {
          const chica = await EU.comprimirImagen(archivo, { max: 400, calidad: 0.8 });
          if (EU.extension(chica) === ext && chica.size < blob.size) {
            const rutaChica = S.sitio.id + "/" + id + "-p." + ext;
            await api.subir("eu-media", rutaChica, chica);
            S.subidas.add(rutaChica);
            ruta = S.sitio.id + "/" + id + "-g." + ext;
          }
        } catch (_) { /* sin versión chica: las páginas usan la grande */ }
      }
      await api.subir("eu-media", ruta, blob);
      S.subidas.add(ruta);
      return api.urlPublica("eu-media", ruta);
    } finally { S.subiendo--; pintarBarra(); }
  }
  // Borra las fotos que ya no usa la página: las subidas en esta visita y las de hace más de un día (una foto
  // más nueva puede estar en lo que se edita en otro teléfono o computadora y todavía no se guardó)
  async function limpiarFotos() {
    try {
      // Si la página cambió de plantilla, las fotos del menú guardado de la otra plantilla no se tocan
      const guardadas = new Set((await api.rpc("eu_fotos_guardadas", { p_sitio: S.sitio.id })) || []);
      const archivos = await api.listar("eu-media", S.sitio.id);
      const texto = JSON.stringify(S.borrador);
      const viejo = Date.now() - 24 * 3600000;
      const usada = (r) => texto.includes(r) || guardadas.has(r);
      // La versión chica ("-p") sigue mientras se use su grande ("-g")
      const enUso = (r) => usada(r) || (/-p\.\w+$/.test(r) && usada(r.replace(/-p\.(\w+)$/, "-g.$1")));
      const borrar = (archivos || []).filter((a) => a && a.name && a.id !== null).map((a) => ({ ruta: S.sitio.id + "/" + a.name, creado: Date.parse(a.created_at || "") || 0 }))
        .filter((a) => !enUso(a.ruta) && (S.subidas.has(a.ruta) || a.creado < viejo)).map((a) => a.ruta);
      if (borrar.length) await api.borrarArchivos("eu-media", borrar);
      borrar.forEach((r) => S.subidas.delete(r));
    } catch (_) { /* no es grave: se intenta en el próximo guardado */ }
  }

  /* ---------- Secciones ---------- */
  function secciones() {
    const P = S.P;
    const TX = P.textosPanel || {}; // textos propios de la plantilla (un consultorio recibe citas, no pedidos)
    const PAIS = EU.pais; // el país del negocio: su moneda, su teléfono y, solo en Venezuela, la tasa del BCV
    const hoy = {
      id: "hoy", titulo: "Hoy", intro: "Lo que cambias casi todos los días.",
      hojas: [
        ...(PAIS.bcv ? [{ titulo: "Tasa del día", campos: [{ tipo: "tasa", ruta: "tasa", etiqueta: "Bolívares por dólar", ayuda: "Con la tasa, tus clientes ven los precios también en bolívares. Cada pedido guarda la tasa de ese momento para tus reportes." }] }] : []),
        { titulo: "Avisos", campos: [
          { tipo: "interruptor", ruta: "hoy.cerrado", etiqueta: TX.cerrado || "Hoy no abrimos", peligro: true, ayuda: "Mientras esté encendido, la página avisa que hoy no hay servicio. Apágalo cuando vuelvas a abrir." },
          { tipo: "area", ruta: "hoy.aviso", etiqueta: "Aviso del día", max: 160, filas: 2, placeholder: "Ej: Hoy atendemos hasta las 4 de la tarde", ayuda: "Sale en una franja amarilla arriba de tu página. Déjalo vacío para quitarlo." },
        ] },
        // Lo de cada día propio de la plantilla (la farmacia de turno)
        ...(P.hoy || []),
        ...(P.agotados || []).map((a) => ({ titulo: null, campos: [{ tipo: "agotados", ruta: a.ruta, titulo: a.tituloHoy || a.titulo + " agotados hoy", ayuda: a.ayuda, nombreDe: a.nombreDe }] })),
      ],
    };
    /* Cada lista de la plantilla con "nombre" (productos, categorías, ingredientes…) suma una parte
       plegable "En otros idiomas": nombre y descripción en inglés, portugués e italiano (i18n). */
    const IDIOMAS_MENU = [["en", "inglés"], ["pt", "portugués"], ["it", "italiano"]];
    const conIdiomas = (c) => {
      if (c.tipo !== "lista" || !Array.isArray(c.campos)) return c;
      const nombre = c.campos.find((x) => x.clave === "nombre" && x.tipo === "texto");
      if (!nombre) return c;
      const desc = c.campos.find((x) => ["desc", "descripcion"].includes(x.clave) && ["area", "texto"].includes(x.tipo));
      const campos = [];
      IDIOMAS_MENU.forEach(([l, n]) => {
        campos.push({ tipo: "texto", clave: "i18n." + l + ".nombre", etiqueta: "Nombre en " + n, max: nombre.max || 60 });
        if (desc) campos.push({ tipo: desc.tipo, clave: "i18n." + l + "." + desc.clave, etiqueta: (desc.etiqueta || "Descripción") + " en " + n, max: desc.max || 200 });
      });
      return Object.assign({}, c, { campos: [...c.campos, { tipo: "plegable", etiqueta: "En otros idiomas (opcional)", ayuda: "Si alguien ve tu página en inglés, portugués o italiano, sale esto. Lo que dejes vacío sale en español.", campos }] });
    };
    const propias = (P.secciones || []).map((s) => {
      const hojas = [];
      let suelta = null;
      (s.campos || []).map(conIdiomas).forEach((c) => {
        if (c.tipo === "lista") { suelta = null; hojas.push({ titulo: null, campos: [c] }); }
        else { if (!suelta) { suelta = { titulo: null, campos: [] }; hojas.push(suelta); } suelta.campos.push(c); }
      });
      // Lo que vende va en su grupo; las fotos, opiniones y textos de la página, en «Mi página»
      const grupo = s.grupo || (/^(Fotos|Opiniones|Textos|Títulos)/.test(s.titulo || "") ? "pagina" : "vendo");
      return { id: s.id, titulo: s.titulo, intro: s.intro || "", hojas, grupo };
    });
    const negocio = {
      id: "negocio", titulo: "Mi negocio", intro: "Nombre, logo, contacto, redes sociales, dirección y horario.",
      hojas: [
        { titulo: "Datos del negocio", campos: [
          { tipo: "texto", ruta: "$nombre", etiqueta: "Nombre del negocio", max: 60, requerido: true },
          { tipo: "texto", ruta: "negocio.eslogan", etiqueta: "Frase corta", max: 60, placeholder: "Ej: Las mejores arepas de la ciudad" },
          { tipo: "area", ruta: "negocio.descripcion", etiqueta: "Descripción", max: 240, filas: 3 },
          { tipo: "foto", ruta: "negocio.logo", etiqueta: "Logo", forma: "redonda", cubre: true, max: 600, ayuda: "Mejor cuadrado. Sale arriba en tu página." },
        ] },
        { titulo: "País y moneda", campos: [
          { tipo: "selector", ruta: "negocio.pais", etiqueta: "País de tu negocio", lista: true, opciones: K.paises.map((p) => ({ id: p.id, nombre: K.nombrePais(p) })),
            ayuda: "Tu página trabaja con su moneda, el código de su teléfono y su hora. Si lo cambias, revisa tus precios: no se convierten solos." },
          ...K.paises.filter((p) => p.zonas).map((p) => ({ tipo: "selector", ruta: "negocio.zona", etiqueta: "Zona horaria", lista: true, si: { ruta: "negocio.pais", igual: p.id },
            opciones: p.zonas.map(([id, nombre]) => ({ id, nombre })), ayuda: "Para tu horario de atención, tus reportes del día y tu agenda." })),
        ] },
        { titulo: "Contacto", campos: [
          { tipo: "telefono", ruta: "negocio.whatsapp", etiqueta: TX.whatsapp || "WhatsApp que recibe los pedidos", ayuda: "Con el código del país y sin el 0. Ej: " + K.telefono(PAIS.ejemploTel, PAIS) + "." },
          { tipo: "texto", ruta: "negocio.telefono", etiqueta: "Teléfono que se muestra (opcional)", max: 30, placeholder: PAIS.id === "VE" ? "Ej: 0414-123-4567" : "Ej: " + PAIS.ejemploTel },
        ] },
        { titulo: "Redes sociales", campos: [
          { tipo: "nota", texto: "Escribe tu usuario o pega el enlace de tu perfil. Las que dejes vacías no salen en tu página." },
          ...K.redes.map((r) => ({ tipo: "texto", ruta: "negocio." + r.id, etiqueta: r.nombre, max: 160, usuario: true, placeholder: r.id === "facebook" ? "Ej: minegocio o el enlace de la página" : "Ej: @minegocio" })),
        ] },
        { titulo: "Dirección", campos: [
          { tipo: "texto", ruta: "negocio.direccion", etiqueta: "Dirección", max: 140 },
          { tipo: "texto", ruta: "negocio.referencia", etiqueta: "Punto de referencia", max: 140 },
          { tipo: "texto", ruta: "negocio.ciudad", etiqueta: "Ciudad", max: 60 },
          { tipo: "texto", ruta: "negocio.mapa", etiqueta: "Enlace de Google Maps (opcional)", max: 400, ayuda: "En Google Maps toca Compartir y pega aquí el enlace. Si lo dejas vacío, se busca la dirección." },
        ] },
        { titulo: "Horario", campos: [{ tipo: "horario", ruta: "negocio.horario", etiqueta: "Días y horas de atención", ayuda: "Si cierras después de la medianoche, pon la hora tal cual (por ejemplo, de 6 pm a 1 am)." }] },
      ],
    };
    const pedidos = {
      id: "pedidos", titulo: P.sinTipos ? "Pagos" : "Entregas y pagos", intro: "Cómo te piden y cómo te pagan.",
      hojas: [
        ...(P.sinTipos ? [] : [{ titulo: "Pedidos", campos: [
          { tipo: "multi", ruta: "pedidos.tipos", etiqueta: "Cómo pueden pedir", minimo: 1, opciones: [{ id: "delivery", nombre: "Delivery" }, { id: "llevar", nombre: "Para llevar" }, { id: "aqui", nombre: "Comer en el local" }] },
          { tipo: "selector", ruta: "pedidos.envio.modo", etiqueta: "Cómo cobras el delivery", opciones: [{ id: "fijo", nombre: "Precio fijo" }, { id: "distancia", nombre: "Según la distancia" }],
            ayuda: "Según la distancia: tu cliente comparte su ubicación y la página calcula los kilómetros y el precio con tu tabla." },
          { tipo: "dinero", ruta: "pedidos.delivery", etiqueta: "Costo del delivery", ayuda: "Déjalo en 0 si cambia según la zona: la página avisa que tiene un costo adicional.", si: { ruta: "pedidos.envio.modo", distinto: "distancia" } },
          { tipo: "texto", ruta: "pedidos.notaDelivery", etiqueta: "Nota sobre el delivery", max: 120, si: { ruta: "pedidos.envio.modo", distinto: "distancia" } },
          ...(P.deliveryGratis ? [{ tipo: "dinero", ruta: "pedidos.gratisDesde", etiqueta: "Delivery gratis desde",
            ayuda: "Si los productos del pedido suman este monto o más, el delivery no se cobra. Tu página le muestra al cliente cuánto le falta. Ponlo en 0 para cobrar siempre el delivery." }] : []),
          ...(P.encomienda ? [
            { tipo: "interruptor", ruta: "pedidos.encomienda.activa", etiqueta: "Envíos por encomienda a todo el país",
              ayuda: "Tus clientes eligen «Envío por encomienda», la empresa (MRW, Zoom…) y escriben la cédula, el teléfono, la ciudad y la agencia. Todo te llega en el pedido por WhatsApp para confirmarlo." },
            { tipo: "texto", ruta: "pedidos.encomienda.empresas", etiqueta: "Empresas con las que envías", max: 120, placeholder: "Ej: " + (EU.pais.id === "VE" ? "MRW, Zoom, Tealca" : "las que uses"),
              ayuda: "Sepáralas con comas." + (EU.pais.id === "VE" ? " Si lo dejas vacío salen MRW, Zoom, Tealca y Domesa." : ""), si: { ruta: "pedidos.encomienda.activa" } },
            { tipo: "selector", ruta: "pedidos.encomienda.cobro", etiqueta: "Quién paga el envío", si: { ruta: "pedidos.encomienda.activa" },
              opciones: [{ id: "", nombre: "El cliente, al retirar (cobro a destino)" }, { id: "pedido", nombre: "Se lo sumo al pedido (le confirmo cuánto)" }] },
            { tipo: "texto", ruta: "pedidos.encomienda.nota", etiqueta: "Nota sobre los envíos (opcional)", max: 160, placeholder: "Ej: Despachamos lunes, miércoles y viernes.", si: { ruta: "pedidos.encomienda.activa" } },
          ] : []),
          { tipo: "ubicacion", ruta: "pedidos.envio.local", etiqueta: "Dónde está tu local", textoGps: "Estoy en el local: usar mi ubicación", tituloMapa: "¿Dónde está tu local?",
            vacio: "Todavía no has marcado dónde está tu local. Sin esto, el delivery se cobra como precio fijo.",
            ayuda: "Desde aquí se miden los kilómetros hasta tu cliente.", si: { ruta: "pedidos.envio.modo", igual: "distancia" } },
          { tipo: "lista", ruta: "pedidos.envio.tramos", etiqueta: "Precios por distancia", item: "tramo", tituloDe: (t) => "Hasta " + String(t.hasta).replace(".", ",") + " km", precio: "precio", icono: "🛵", prefijoId: "km", maximo: 12,
            ayuda: "Ej: hasta 10 km $1, hasta 20 km $2. Se usa el primer tramo que alcance. Si el cliente está más lejos que el último, la página le dice que está fuera de tu zona y que le confirmas el costo por WhatsApp. La distancia es aproximada: en línea recta y un poco más por las calles.",
            nuevo: { hasta: 40, precio: 4 }, si: { ruta: "pedidos.envio.modo", igual: "distancia" },
            campos: [
              { tipo: "numero", clave: "hasta", etiqueta: "Hasta cuántos kilómetros", decimal: true, min: 0.5, max: 500, sufijo: "km" },
              { tipo: "dinero", clave: "precio", etiqueta: "Precio del delivery" },
            ] },
        ] }]),
        { titulo: null, campos: [{
          tipo: "lista", ruta: "pagos", etiqueta: "Formas de pago", item: "forma de pago", titulo: "nombre", prefijoId: "pg", maximo: 10,
          ayuda: "Los datos (banco, teléfono, correo) le salen al cliente con un botón para copiarlos.",
          nuevo: { nombre: "Nueva forma de pago", datos: [], nota: "", delivery: true, local: true, bs: false },
          campos: [
            { tipo: "texto", clave: "nombre", etiqueta: "Nombre", max: 30, requerido: true },
            { tipo: "pares", clave: "datos", etiqueta: "Datos para pagar", max: 6, placeholderA: "Ej: Banco", placeholderB: "Ej: " + PAIS.banco },
            { tipo: "texto", clave: "nota", etiqueta: "Nota", max: 140, placeholder: "Ej: Envía la captura por WhatsApp" },
            ...(P.sinTipos ? [] : [
              { tipo: "interruptor", clave: "delivery", etiqueta: "Se acepta en delivery" },
              { tipo: "interruptor", clave: "local", etiqueta: "Se acepta en el local y para llevar" },
            ]),
            ...(PAIS.bcv ? [{ tipo: "interruptor", clave: "bs", etiqueta: "Se cobra en bolívares", ayuda: "Muestra el monto en Bs con la tasa del día." }] : []),
          ],
        }] },
      ],
    };
    const TIPOS_DESC = [{ id: "porcentaje", nombre: "Porcentaje (%)" }, { id: "monto", nombre: EU.textoPais("Monto fijo ($)") }];
    const MAX_DESC = 100000 * Math.max(1, PAIS.factor); // un monto fijo en pesos lleva más cifras
    const promos = {
      id: "promos", titulo: "Promociones", intro: "Descuentos para todos y cupones para tus clientes.",
      hojas: [
        { titulo: "Descuento para todos", campos: [
          { tipo: "interruptor", ruta: "promos.auto.activa", etiqueta: "Activar el descuento", ayuda: "Se aplica solo, sin código, y sale anunciado arriba de tu página. Ej: 10% en pedidos desde $20." },
          { tipo: "selector", ruta: "promos.auto.tipo", etiqueta: "Tipo de descuento", opciones: TIPOS_DESC },
          { tipo: "numero", ruta: "promos.auto.valor", etiqueta: "Cuánto descuentas", decimal: true, min: 0, max: MAX_DESC, ayuda: "Si es porcentaje, de 1 a 100. Si es monto fijo, en dólares." },
          { tipo: "dinero", ruta: "promos.auto.minimo", etiqueta: "Compra mínima", ayuda: "Déjalo en 0 para que aplique a cualquier pedido." },
          { tipo: "fecha", ruta: "promos.auto.hasta", etiqueta: "Último día de la promoción", ayuda: "Opcional. Después de ese día se apaga sola." },
        ] },
        { titulo: null, campos: [{
          tipo: "lista", ruta: "promos.cupones", etiqueta: "Cupones", item: "cupón", titulo: "codigo", prefijoId: "cup", maximo: 20,
          ayuda: "Tu cliente escribe el código al hacer su pedido y el descuento sale en el total y en el mensaje que te llega. Si hay descuento para todos, se usa el que más le convenga al cliente (no se suman). Para mandar tu enlace con el cupón ya puesto, agrégale al final &cupon= y el código (ej: …?n=tu-negocio&cupon=AMIGO10).",
          nuevo: { codigo: "AMIGO", tipo: "porcentaje", valor: 10, minimo: 0, hasta: "", activo: true },
          campos: [
            { tipo: "texto", clave: "codigo", etiqueta: "Código", max: 20, requerido: true, placeholder: "Ej: AMIGO10", ayuda: "Letras y números, sin espacios. No importa si el cliente lo escribe en mayúsculas o minúsculas." },
            { tipo: "selector", clave: "tipo", etiqueta: "Tipo de descuento", opciones: TIPOS_DESC },
            { tipo: "numero", clave: "valor", etiqueta: "Cuánto descuenta", decimal: true, min: 0, max: MAX_DESC },
            { tipo: "dinero", clave: "minimo", etiqueta: "Compra mínima", ayuda: "0 = cualquier pedido." },
            { tipo: "fecha", clave: "hasta", etiqueta: "Vence", ayuda: "Opcional. Después de ese día el cupón deja de funcionar." },
            { tipo: "interruptor", clave: "activo", etiqueta: "Cupón activo" },
          ],
        }] },
      ],
    };
    const apariencia = {
      id: "apariencia", titulo: "Apariencia", intro: "Colores, letras y animaciones.",
      hojas: [
        // Lo propio de la plantilla (títulos de la portada, avisos, fotos) va primero: es lo que más se cambia
        ...((P.apariencia || []).length ? [{ titulo: "Detalles de tu plantilla", campos: P.apariencia }] : []),
        { titulo: "Colores", campos: [
          { tipo: "temas", etiqueta: "Tema", ayuda: "Cada tema cambia los colores de toda la página." },
          { tipo: "grupo", etiqueta: "Colores propios (opcional)", ayuda: "Pintan encima del tema. Úsalos para poner los colores de tu marca.", campos: [
            { tipo: "iaColores" },
            { tipo: "color", ruta: "tema.colores.principal", etiqueta: "Color principal", opcional: true },
            { tipo: "color", ruta: "tema.colores.acento", etiqueta: "Color de acento", opcional: true },
            { tipo: "color", ruta: "tema.colores.fondo", etiqueta: "Color de fondo", opcional: true },
          ] },
          { tipo: "fuentes", ruta: "tema.fuente", etiqueta: "Letra de los títulos", opciones: K.fuentes, ayuda: "Toca una para verla en tu página." },
          ...(P.botones ? [{ tipo: "botones", ruta: "tema.botones", etiqueta: "Forma de los botones", opciones: K.formasBoton, ayuda: "Cambia los botones como «Agregar» y «Enviar pedido»." }] : []),
          ...((P.vistas || []).length ? [{ tipo: "vistas", ruta: "tema.vista", etiqueta: "Cómo se ve el menú", opciones: K.vistasMenu }] : []),
          { tipo: "texturas", ruta: "tema.textura", etiqueta: "Textura del fondo", opciones: K.texturas, ayuda: "Un dibujo muy suave detrás de tu página. Las fotos no cambian." },
          { tipo: "selector", ruta: "tema.modo", etiqueta: "Claro u oscuro", opciones: [{ id: "", nombre: "Como el teléfono" }, { id: "claro", nombre: "Siempre claro" }, { id: "oscuro", nombre: "Siempre oscuro" }] },
        ] },
        ...((P.bloques || []).length > 1 ? [{ titulo: "Secciones de la página", campos: [
          { tipo: "bloques", ruta: "bloques", etiqueta: "Orden de las secciones", ayuda: "Sube o baja cada sección con las flechas. Apaga las que no quieres mostrar; las que dicen «Siempre visible» no se pueden ocultar." },
        ] }] : []),
        ...(P.vitrina === false ? [] : [{ titulo: "Fotos de portada", campos: [
          { tipo: "nota", texto: "Hasta 6 fotos que pasan solas arriba de tu página: tu local, tus productos, tu equipo. Tus clientes también las pueden pasar con el dedo." },
          { tipo: "fotos", ruta: "vitrina.fotos", etiqueta: "Fotos", maximo: 6, max: 1600, ayuda: "Mejor fotos acostadas (horizontales). Con una sola foto, queda fija. Sin fotos, no sale nada." },
          { tipo: "selector", ruta: "vitrina.velocidad", etiqueta: "Cada cuánto cambian", opciones: [{ id: "lenta", nombre: "Despacio" }, { id: "", nombre: "Normal" }, { id: "rapida", nombre: "Rápido" }] },
        ] }]),
        { titulo: "Animaciones", campos: [
          { tipo: "selector", ruta: "animaciones.portada", etiqueta: "Animación de la portada", opciones: K.portada, lista: true },
          { tipo: "texto", ruta: "animaciones.emoji", etiqueta: "Emojis que caen", max: 16, placeholder: "Ej: 🍔🍟", si: { ruta: "animaciones.portada", igual: "emojis" } },
          { tipo: "selector", ruta: "animaciones.logo", etiqueta: "Animación del logo", opciones: K.logo, lista: true },
          { tipo: "selector", ruta: "animaciones.productos", etiqueta: "Cómo aparecen los productos", opciones: K.productos, lista: true },
          { tipo: "selector", ruta: "animaciones.boton", etiqueta: "Animación del botón principal", opciones: K.boton, lista: true },
          { tipo: "selector", ruta: "animaciones.temporada", etiqueta: "Decoración de temporada", opciones: K.temporada, lista: true, ayuda: "Agrega nieve, confeti o corazones y un saludo arriba de la página." },
        ] },
        ...(P.sinMascota ? [] : [{ titulo: "Mascota bailarina", campos: [
          { tipo: "nota", texto: "Un personaje que baila en tu página y salta cuando tus clientes agregan algo al pedido." },
          { tipo: "mascotas", ruta: "animaciones.personaje", rutaBaile: "animaciones.baile", etiqueta: "Personaje" },
          { tipo: "selector", ruta: "animaciones.baile", etiqueta: "Baile", opciones: window.EU_MASCOTAS.bailes, lista: true, si: { ruta: "animaciones.personaje", distinto: "ninguna" } },
        ] }]),
        { titulo: "Cinta de promoción", campos: [
          { tipo: "texto", ruta: "banner.texto", etiqueta: "Texto", max: 90, placeholder: "Ej: Martes de 2x1 en hamburguesas", ayuda: "Sale en una cinta de color arriba de tu página. Déjalo vacío para quitarla." },
          { tipo: "selector", ruta: "banner.estilo", etiqueta: "Movimiento", opciones: K.banner },
        ] },
        { titulo: "Idiomas", campos: [
          { tipo: "interruptor", ruta: "idiomas.mostrar", etiqueta: "Selector de idioma arriba de tu página",
            ayuda: "Tus clientes pueden ver la página en español, inglés, portugués o italiano. Aunque lo ocultes, la página sale en el idioma del teléfono de quien la abre. Los botones y avisos se traducen solos; los nombres de tus productos, si los escribes en \"En otros idiomas\" dentro de cada producto. Los pedidos te llegan en español." },
        ] },
      ],
    };
    // El asistente IA: un chat para agregar, cambiar o quitar productos (también desde fotos del menú) y hacerles fotos
    const listasIA = EU.listasAsistente ? EU.listasAsistente(P) : [];
    const nombresIA = listasIA.slice(0, 2).map((l) => (l.def.item || "producto") + "s").join(" y "); // «rellenos y bebidas» en la arepera
    const asistente = listasIA.length ? [{
      id: "asistente", titulo: "Asistente IA", especial: "asistente",
      intro: "Agrega y cambia tus " + nombresIA + " escribiéndole o con fotos de tu menú o lista de precios.",
    }] : [];
    /* El menú va en 4 grupos (ver GRUPOS): Mi día, lo que vende, Mi página y Mi cuenta. Aquí van en ese
       orden y cada sección dice su grupo. */
    const ir = (s, grupo) => Object.assign(s, { grupo });
    return [
      ir(hoy, "dia"),
      ...(P.agenda ? [ir({ id: "agenda", titulo: "Agenda", intro: "Las citas que te apartan desde tu página y las que agregas tú.", especial: "agenda" }, "dia")] : []),
      ir({ id: "pedidos-recibidos", titulo: TX.pedidos || "Ventas", intro: TX.pedidosIntro || "Tus ventas del día, la semana y el mes, el cierre por forma de pago y tus pedidos.", especial: "pedidos" }, "dia"),
      ...((P.stock || []).length ? [ir({ id: "stock", titulo: "Stock", intro: "Cuántas unidades tienes de cada producto. Cada pedido que te envían desde tu página las descuenta solo.", especial: "stock" }, "dia")] : []),
      ...(P.vendedores ? [ir({ id: "vendedores", titulo: "Vendedores", intro: "Quién vendió, cuánto le toca y qué falta por cobrar.", especial: "vendedores" }, "dia")] : []),
      ...(P.recordatorios ? [ir({ id: "recordatorios", titulo: "Recordatorios", intro: "A quién le toca su próximo cambio de aceite o servicio, con el mensaje de WhatsApp listo.", especial: "recordatorios" }, "dia")] : []),
      ...(P.sellos === false ? [] : [ir({ id: "sellos", titulo: "Sellos", intro: P.agenda ? "Tu tarjeta de cliente frecuente: cada cita da un sello y al llenarla hay premio." : "Tu tarjeta de cliente frecuente: cada pedido da un sello y al llenarla hay premio.", especial: "sellos" }, "dia")]),
      ...propias.filter((s) => s.grupo === "vendo"),
      ...asistente.map((s) => ir(s, "vendo")),
      ...(P.sinPromos ? [] : [ir(promos, "vendo")]),
      ir(negocio, "pagina"), ir(pedidos, "pagina"),
      ...propias.filter((s) => s.grupo !== "vendo"),
      ir(apariencia, "pagina"),
      ir({ id: "compartir", titulo: "Compartir", intro: "Tu enlace, cómo se ve en WhatsApp y tu código QR.", especial: "compartir" }, "pagina"),
      esSonrisas() ? null : ir({ id: "paginas", titulo: "Mis páginas", intro: plan() === "premium" ? "Las páginas de tu cuenta, cada una con su enlace y su plantilla." : "Tu página y tu plantilla.", especial: "paginas" }, "cuenta"),
      ir({ id: "suscripcion", titulo: "Mi suscripción", intro: esSonrisas() ? "Tu página es parte de Sonrisas." : "Tu plan, cómo pagar y tu contraseña.", especial: "suscripcion" }, "cuenta"),
      ir({ id: "ayuda", titulo: "Fallas y sugerencias", intro: "Avísanos si algo no funciona o cuéntanos cómo mejorar la app.", especial: "ayuda" }, "cuenta"),
    ].filter(Boolean);
  }
  /* Lo guardado encima de los valores de fábrica de la plantilla, ya llevados al país del negocio
     (precios de muestra en su moneda, sus formas de pago). Las páginas de antes no tienen país: Venezuela. */
  function borradorGuardado() {
    const neg = (S.sitio.contenido && S.sitio.contenido.negocio) || {};
    EU.ponerPais(neg.pais || "VE", neg.zona);
    const b = K.combinar(K.defaultsDelPais(S.P, S.P.defaults || K.contenidoBase, EU.pais), S.sitio.contenido || {});
    b.negocio = b.negocio || {};
    b.negocio.pais = EU.pais.id;
    if (EU.pais.zonas) b.negocio.zona = EU.zona;
    ponerMascota(b, S.P);
    return b;
  }
  /* El dueño cambia el país (o la zona horaria) en «Mi negocio»: lo que sigue de fábrica pasa al país
     nuevo (K.migrarPais) y el panel se vuelve a pintar con su moneda. */
  function cambiarPais() {
    const neg = S.borrador.negocio || {};
    const nuevo = K.pais(neg.pais), antes = EU.pais;
    if (nuevo.id !== antes.id) {
      S.borrador = K.migrarPais(S.P, S.borrador, antes.id, nuevo.id);
      S.borrador.negocio.pais = nuevo.id;
    }
    S.borrador.negocio.zona = K.zonaDe(nuevo, nuevo.id === antes.id ? neg.zona : "");
    EU.ponerPais(nuevo.id, S.borrador.negocio.zona);
    if (nuevo.id !== antes.id) {
      pintarSeccion();
      EU.aviso(nuevo.bcv ? "Listo: tu página trabaja en dólares y bolívares." : "Listo: tu página trabaja en " + nuevo.monedaNombre + ". Revisa tus precios.");
    }
  }
  // El personaje guardado manda. Las páginas de antes solo tenían un interruptor: se traduce a la lista nueva.
  function ponerMascota(b, P) {
    const a = (b.animaciones = b.animaciones || {});
    if (!a.personaje || !window.EU_MASCOTAS.existe(a.personaje)) a.personaje = a.personaje === "ninguna" || a.mascota === false ? "ninguna" : P.mascota || "ninguna";
    if (!window.EU_MASCOTAS.hayBaile(a.baile)) a.baile = "meneo";
    a.mascota = true;
  }
  /* Lo que tiene el panel de esta página, en texto corto, para que el Asistente IA sepa explicar dónde se hace
     cada cosa: cada sección con lo que dice arriba, sus partes y los nombres de sus campos. */
  function guia() {
    const nombre = (c) => String(c.etiqueta || c.titulo || "").trim();
    const lineas = ["- En la lista de productos, arriba: «Cargar varios» (sube un Excel o un Word, pega la lista o usa una foto; también baja la lista en Excel) y «Cambiar precios» (sube o baja un porcentaje a toda la lista o a una categoría). Las dos se pueden deshacer y no gastan IA, salvo la foto."];
    secciones().forEach((s) => {
      if (s.especial === "asistente") return;
      const partes = (s.hojas || []).map((hj) => {
        const campos = (hj.campos || []).map(nombre).filter(Boolean);
        return (hj.titulo ? hj.titulo + (campos.length ? " (" + campos.join(", ") + ")" : "") : campos.join(", "));
      }).filter(Boolean);
      const g = grupos().find((x) => x.id === s.grupo);
      lineas.push("- «" + s.titulo + "»" + (g ? " (botón de arriba «" + g.titulo + "»)" : "") + ": " + (s.intro || "") + (partes.length ? " Tiene: " + partes.join("; ") + "." : ""));
    });
    return lineas.join("\n").slice(0, 7000);
  }
  function irA(id) { S.seccion = id; pintarNav(); pintarSeccion(); scrollTo({ top: 0, behavior: EU.reducido ? "auto" : "smooth" }); }

  /* ---------- IA en el panel (textos) ---------- */
  // La función eu-ia dice si la IA está lista (con la clave de Gemini puesta y encendida en el admin) y
  // cuánto le queda a la cuenta este mes. Se pregunta una vez por página abierta y se actualiza con cada
  // texto que se pide. Si no contesta, el editor sigue igual, sin los botones de IA.
  const ia = {
    actual: null, pidiendo: null,
    saldo() { return this.actual; },
    olvidar() { this.actual = null; },
    estado() {
      if (this.actual) return Promise.resolve(this.actual);
      if (!this.pidiendo) {
        this.pidiendo = api.funcion("eu-ia", { accion: "saldo", pagina: S.sitio.id })
          .then((r) => (this.actual = r && typeof r === "object" ? r : { lista: false }))
          .catch(() => ({ lista: false }))
          .finally(() => { this.pidiendo = null; });
      }
      return this.pidiendo;
    },
    // tipo: «texto» (descripciones, preguntas y mensajes del asistente), «menu» (leer fotos de un menú,
    // también en el asistente), «colores» (del logo) o «foto» (una foto hecha con IA)
    async pedir(accion, datos) {
      const tipo = accion === "menu" || accion === "colores" || accion === "foto" ? accion
        : accion === "chat" && datos && (datos.imagenes || []).length ? "menu" : "texto";
      const t = this.actual && this.actual[tipo];
      try {
        const r = await api.funcion("eu-ia", Object.assign({ accion, pagina: S.sitio.id }, datos));
        // El cupo que gastó lo dice la función (r.tipo); si no lo dice, el que se calculó arriba
        const c = r && /^(texto|menu|colores|foto)$/.test(r.tipo) ? this.actual && this.actual[r.tipo] : t;
        if (c && r && Number.isFinite(Number(r.restantes))) {
          c.limite = Number(r.limite) || c.limite;
          c.usados = Math.max(0, c.limite - Number(r.restantes));
        }
        return r;
      } catch (e) {
        if (t && /^Ya usaste/.test((e && e.message) || "")) t.usados = t.limite;
        throw e;
      }
    },
  };

  /* ---------- Pantalla principal ---------- */
  // Lo que necesita la campanita (panel/novedades.js); «hay» dice si esta página tiene esa sección
  const novedades = () => ({ S, api, irA, hay: (id) => secciones().some((s) => s.id === id) });
  let refs = {};
  function pintarPanel() {
    const P = S.P;
    document.title = "Panel de " + S.nombre;
    const iframe = h("iframe", { title: "Vista previa de tu página", src: "/t/" + S.sitio.plantilla + "/?vista=borrador&n=" + encodeURIComponent(S.sitio.slug) });
    const cubre = h("div", { class: "cubre" }, "Cargando vista previa");
    const vista = h("aside", { class: "pnl-vista", "aria-label": "Vista previa" },
      h("div", { class: "vista-cab" }, h("b", {}, "Así se ve"), h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => cerrarVista() }, "Volver a editar")),
      h("div", { class: "telefono" }, iframe, cubre),
      h("p", { class: "vista-nota" }, "Vista previa con tus cambios. Tus clientes los ven cuando guardas."),
      // En el teléfono, mientras editas, tu página queda chiquita en una esquina: tocarla la abre en grande
      h("button", { class: "mini-ver", type: "button", "aria-label": "Ver tu página en grande", onclick: abrirVista }),
      h("button", { class: "mini-cerrar", type: "button", "aria-label": "Ocultar la página flotante", onclick: () => ocultarMini(true) }, "×"));
    const logo = EU.url(S.borrador.negocio.logo);
    const varias = S.sitios.length > 1;
    refs = {
      iframe, cubre, vista,
      nombre: h("b", {}, S.nombre),
      logo: h("img", { class: "logo", src: logo || "/img/favicon.svg", alt: "" }),
      grupos: h("div", { class: "pnl-grupos", role: "navigation", "aria-label": "Menú del panel" }),
      nav: h("div", { class: "pnl-nav-in", role: "navigation", "aria-label": "Partes de este grupo" }),
      editor: h("section", { class: "pnl-editor", "aria-live": "polite" }),
      estado: h("p", { class: "estado-ok" }, "Todo guardado"),
      guardar: h("button", { class: "btn", type: "button", onclick: guardar }, "Guardar"),
      descartar: h("button", { class: "btn btn-sec", type: "button", onclick: descartar, hidden: true }, "Descartar"),
      verVista: h("button", { class: "btn btn-sec btn-vista", type: "button", onclick: abrirVista }, "Vista previa"),
      miniVolver: h("button", { class: "mini-volver", type: "button", hidden: true, onclick: () => ocultarMini(false) }, "Ver mi página"),
    };
    refs.barra = h("div", { class: "pnl-guardar" }, h("div", { class: "pnl-guardar-in" }, refs.estado, refs.verVista, refs.descartar, refs.guardar));
    app.replaceChildren(
      h("div", { class: "pnl-arriba" },
        h("header", { class: "pnl-cab" }, h("div", { class: "pnl-cab-in" },
          varias
            ? h("button", { class: "pnl-marca pnl-marca-btn", type: "button", "aria-label": "Cambiar de página. Estás en " + S.nombre, onclick: () => irA("paginas") }, refs.logo,
                h("div", {}, refs.nombre, h("span", {}, "Página " + (S.sitios.findIndex((x) => x.id === S.sitio.id) + 1) + " de " + S.sitios.length + ". Cambiar")))
            : h("div", { class: "pnl-marca" }, refs.logo, h("div", {}, refs.nombre, h("span", {}, "Plantilla " + P.nombre))),
          h("div", { class: "acciones" },
            h("a", { class: "btn btn-sec btn-chico", href: enlacePagina(), target: "_blank", rel: "noopener", "aria-label": "Ver página" }, h("span", { class: "pnl-largo" }, "Ver página"), h("span", { class: "pnl-corto" }, "Ver")),
            h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: salir }, "Salir"),
            EU.panelNovedades.boton(novedades())))),
        h("nav", { class: "pnl-nav" }, refs.grupos)),
      h("main", { class: "pnl-main" }, refs.editor, vista),
      refs.barra, refs.miniVolver);
    // La página flotante va justo encima de la barra de guardar, que cambia de alto
    if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty("--barra", refs.barra.offsetHeight + "px")).observe(refs.barra);
    ia.olvidar();
    S.editor = EU.crearEditor({
      raiz: () => S.borrador,
      plantilla: P,
      galeria: P.galeria || [],
      subirFoto,
      nombre: (v) => { if (v === undefined) return S.nombre; S.nombre = v; refs.nombre.textContent = v || "Sin nombre"; },
      alCambiar,
      ia,
      idPagina: () => S.sitio.id,
      irA,
      guia,
    });
    pintarNav();
    pintarSeccion();
    pintarBarra();
    setTimeout(tarjetaInicial, 2500);
  }

  /* El menú en dos niveles, para que se entienda sin saber de computación: arriba 4 grupos grandes con
     su dibujo (siempre a la vista) y, encima de cada sección, las partes de ese grupo. Al volver a un
     grupo se abre la última parte que se usó de él. */
  const ICONOS = {
    dia: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    vendo: '<path d="M5.5 8h13l-1 12.5h-11L5.5 8z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>',
    pagina: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18h3"/>',
    cuenta: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c1.3-3.6 4.2-5.6 7.5-5.6s6.2 2 7.5 5.6"/>',
  };
  function grupos() {
    return [
      { id: "dia", titulo: "Mi día" },
      { id: "vendo", titulo: S.P.agenda ? "Servicios" : "Productos" },
      { id: "pagina", titulo: "Mi página" },
      { id: "cuenta", titulo: "Mi cuenta" },
    ];
  }
  function icono(id) {
    const i = h("span", { class: "g-icono", "aria-hidden": "true" });
    i.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + ICONOS[id] + "</svg>";
    return i;
  }
  function pintarNav() {
    const est = estadoCuenta();
    const todas = secciones();
    const actual = todas.find((s) => s.id === S.seccion) || todas[0];
    S.ultima = S.ultima || {};
    S.ultima[actual.grupo] = actual.id;
    const marca = (s) => s.especial === "suscripcion" && est.id !== "activa" ? "punto" : s.especial === "agenda" && citasPorConfirmar() ? citasPorConfirmar() : null;
    refs.grupos.replaceChildren(...grupos().map((g) => {
      const suyas = todas.filter((s) => s.grupo === g.id);
      if (!suyas.length) return null;
      const aviso = suyas.map(marca).find(Boolean);
      return h("button", {
        type: "button", "aria-current": g.id === actual.grupo ? "true" : null,
        onclick: () => irA(suyas.some((s) => s.id === S.ultima[g.id]) ? S.ultima[g.id] : suyas[0].id),
      }, icono(g.id), h("span", { class: "g-nombre" }, g.titulo),
        aviso ? h("span", { class: "g-aviso" + (aviso === "punto" ? " punto" : ""), "aria-label": aviso === "punto" ? "Revisa" : aviso + " por confirmar" }, aviso === "punto" ? "" : String(aviso)) : null);
    }).filter(Boolean));
    refs.nav.replaceChildren(...todas.filter((s) => s.grupo === actual.grupo).map((s) => h("button", {
      type: "button", "aria-current": s.id === actual.id ? "page" : null,
      onclick: () => irA(s.id),
    }, s.titulo, marca(s) === "punto" ? h("span", { class: "punto", "aria-label": "Revisa" }) : null,
      s.especial === "agenda" && citasPorConfirmar() ? h("span", { class: "nav-cuenta", "aria-label": citasPorConfirmar() + " por confirmar" }, String(citasPorConfirmar())) : null)));
  }

  function pintarSeccion() {
    if (S.seccion === "guia" && S.guia) return pintarGuia();
    document.body.classList.remove("en-guia");
    const s = secciones().find((x) => x.id === S.seccion) || secciones()[0];
    S.seccion = s.id;
    const cont = [];
    cont.push(refs.nav, h("div", { class: "pnl-titulo" }, h("h1", {}, s.titulo), s.intro ? h("p", {}, s.intro) : null));
    if (S.respaldo) cont.push(bandaRespaldo());
    cont.push(bandaVolverGuia());
    cont.push(...bandasRegalo());
    const est = estadoCuenta();
    if (s.id !== "suscripcion") {
      if (est.prueba && est.tono !== "rojo") {
        cont.push(h("p", { class: "banda " + (est.tono === "ambar" ? "ambar" : "azul") }, est.texto + " ",
          h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => irA("suscripcion") }, "Ver los planes")));
      } else if (est.id !== "activa" && esSonrisas()) {
        cont.push(h("p", { class: "banda " + (est.tono === "rojo" ? "rojo" : "ambar") }, est.texto + " ",
          h("a", { class: "btn btn-plano btn-chico", href: enlaceSonrisas("#suscripcion") }, "Renovar en Sonrisas")));
      } else if (est.id !== "activa") {
        cont.push(h("p", { class: "banda " + (est.tono === "rojo" ? "rojo" : "ambar") }, est.texto + " ",
          h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => irA("suscripcion") }, est.prueba ? "Elegir un plan" : "Ver cómo pagar")));
      }
      if (enPausa()) {
        cont.push(h("p", { class: "banda ambar" }, "Esta página está en pausa: tu plan incluye una sola página. Con el plan Pro vuelve a estar en línea. ",
          h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => irA("suscripcion") }, "Ver los planes")));
      }
    }
    if (s.id === "hoy") cont.push(EU.panelNovedades.franja(novedades()), ...primerosPasos(), resumenAgendaHoy(), resumenVencimientosHoy(), resumenStockHoy(), EU.panelVendedores.tarjetaHoy({ S, api, irA }), EU.panelRecordatorios.tarjetaHoy({ S, api, irA }), EU.panelSellos.tarjetaHoy({ S, api, irA }), invitarApp(), resumenHoy(), visitasHoy());
    // Al entrar a la agenda (o a Hoy) se traen las citas nuevas si lo cargado tiene más de 30 segundos
    if (S.P.agenda && (s.id === "hoy" || s.especial === "agenda")) setTimeout(() => cargarCitas(false), 0);
    if ((S.P.stock || []).length && (s.id === "hoy" || s.especial === "stock")) setTimeout(() => cargarStock(false), 0);
    if (s.especial === "suscripcion") cont.push(...pintarSuscripcion());
    else if (s.especial === "paginas") cont.push(...pintarPaginas());
    else if (s.especial === "pedidos") cont.push(...pintarPedidos());
    else if (s.especial === "compartir") cont.push(...pintarCompartir());
    else if (s.especial === "ayuda") cont.push(...pintarAyuda());
    else if (s.especial === "agenda") cont.push(...pintarAgenda());
    else if (s.especial === "stock") cont.push(...pintarStock());
    else if (s.especial === "vendedores") cont.push(...EU.panelVendedores.pintar({ S, api, irA }));
    else if (s.especial === "recordatorios") cont.push(...EU.panelRecordatorios.pintar({ S, api, irA }));
    else if (s.especial === "sellos") cont.push(...EU.panelSellos.pintar({ S, api, irA }));
    else if (s.especial === "asistente") cont.push(h("section", { class: "hoja asis-hoja" }, S.editor.campos([{ tipo: "iaAsistente" }])));
    else {
      if (s.id === seccionProductos()) cont.push(cajaEjemplos(false));
      s.hojas.forEach((hj) => cont.push(h("section", { class: "hoja" },
      hj.titulo ? h("div", { class: "hoja-cab" }, h("h2", {}, hj.titulo), hj.ayuda ? h("p", {}, hj.ayuda) : null) : null,
      S.editor.campos(hj.campos))));
    }
    // Acceso rápido a «Fallas y sugerencias» al pie de Hoy (en el teléfono la pestaña queda al final)
    if (s.id === "hoy") cont.push(h("p", { class: "ayuda pie-ayuda" }, "¿Algo no funciona o tienes una idea para mejorar la app? ",
      h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { S.ayudaTipo = "falla"; irA("ayuda"); } }, "Reportar una falla"), " ",
      h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { S.ayudaTipo = "recomendacion"; irA("ayuda"); } }, "Enviar una recomendación")));
    refs.editor.replaceChildren(...cont.filter(Boolean));
    ponerMini();
  }

  // El aviso de un regalo de créditos de IA: se ve arriba en todas las secciones hasta que el dueño toca
  // «Entendido» (se recuerda en este teléfono o computadora)
  const llaveRegalo = (id) => "eu-regalo-visto-" + id;
  function bandasRegalo() {
    return (S.regalos || []).filter((r) => { try { return !localStorage.getItem(llaveRegalo(r.id)); } catch (_) { return true; } })
      .map((r) => h("div", { class: "banda azul banda-regalo", role: "status" },
        h("p", { style: "margin-bottom:8px" }, h("b", {}, "Créditos de IA de regalo. "), String(r.mensaje).trim()),
        h("div", { class: "acciones" },
          h("button", { class: "btn btn-chico", type: "button", onclick: () => {
            try { localStorage.setItem(llaveRegalo(r.id), "1"); } catch (_) { /* sin almacenamiento */ }
            S.regalos = S.regalos.filter((x) => x.id !== r.id);
            pintarSeccion();
          } }, "Entendido"))));
  }
  function bandaRespaldo() {
    return h("div", { class: "banda ambar" },
      h("p", { style: "margin-bottom:8px" }, "Tienes cambios de la última vez que no guardaste."),
      h("div", { class: "acciones" },
        h("button", { class: "btn btn-chico", type: "button", onclick: () => {
          S.borrador = S.respaldo.c; S.nombre = S.respaldo.n; S.respaldo = null; refs.nombre.textContent = S.nombre;
          const neg = S.borrador.negocio || {};
          EU.ponerPais(neg.pais || "VE", neg.zona); // por si en esos cambios estaba otro país
          pintarNav(); pintarSeccion(); pintarBarra(); recargarVista();
        } }, "Recuperarlos"),
        h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => { S.respaldo = null; try { localStorage.removeItem(llaveBorrador()); } catch (_) { /* nada */ } pintarSeccion(); } }, "Descartarlos")));
  }

  /* ---------- Cambios, vista previa y guardado ---------- */
  let vistaT;
  function alCambiar(def, extra) {
    const ruta = (def && (def.ruta || "")) || "";
    if (ruta === "negocio.pais" || ruta === "negocio.zona") cambiarPais();
    if (ruta.startsWith("tema.") || (def && def.tipo === "temas")) enviarTema();
    else if (!(extra && extra.vivo)) recargarVista();
    if (ruta === "animaciones.baile") document.querySelectorAll(".mascotas").forEach((c) => c._repintar && c._repintar());
    if (ruta === "negocio.logo") refs.logo.src = EU.url(S.borrador.negocio.logo) || "/img/favicon.svg";
    pintarBarra();
    respaldar();
    if (S.cajaEjemplos && S.cajaEjemplos.el.isConnected) pintarEjemplos();
    if (S.seccion === "guia" && S.rotularSeguir) S.rotularSeguir();
  }
  function enviarTema() {
    const w = refs.iframe.contentWindow;
    if (w) w.postMessage({ tipo: "eu:tema", tema: S.borrador.tema }, location.origin);
  }
  function vistaVisible() { return matchMedia("(min-width: 1024px)").matches || refs.vista.classList.contains("abierta") || refs.vista.classList.contains("mini"); }

  /* Página flotante (teléfono y tableta): en las secciones donde se edita la página, la vista previa queda
     chiquita en una esquina y se actualiza con cada cambio. Se puede ocultar (se recuerda) y volver a mostrar. */
  const LLAVE_MINI = "eu-panel-mini";
  function miniOculta() { try { return localStorage.getItem(LLAVE_MINI) === "no"; } catch (_) { return false; } }
  function ocultarMini(si) {
    try { if (si) localStorage.setItem(LLAVE_MINI, "no"); else localStorage.removeItem(LLAVE_MINI); } catch (_) { /* nada */ }
    ponerMini();
  }
  // Mientras se escribe en un campo, la página flotante se esconde: con el teclado abierto tapaba casi todo
  // lo que queda a la vista. Vuelve sola al salir del campo (un momento después, por si pasa al siguiente).
  let escribiendoT;
  const esCampoTexto = (t) => t && t.closest && t.closest(".pnl-editor") && t.matches("textarea, select, input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=file]):not([type=color]):not([type=range])");
  document.addEventListener("focusin", (e) => { if (esCampoTexto(e.target)) { clearTimeout(escribiendoT); document.body.classList.add("escribiendo"); } });
  document.addEventListener("focusout", (e) => { if (esCampoTexto(e.target)) { clearTimeout(escribiendoT); escribiendoT = setTimeout(() => document.body.classList.remove("escribiendo"), 350); } });
  function ponerMini() {
    if (!refs.vista) return;
    const s = secciones().find((x) => x.id === S.seccion);
    const enGuia = S.seccion === "guia" && S.guia && S.guia.paso < pasosGuia().length - 1;
    const edita = (enGuia || !!(s && !s.especial)) && !matchMedia("(min-width: 1024px)").matches && !refs.vista.classList.contains("abierta");
    const ver = edita && !miniOculta();
    refs.vista.classList.toggle("mini", ver);
    document.body.classList.toggle("con-mini", ver); // espacio abajo para que lo último no quede debajo
    refs.miniVolver.hidden = !(edita && miniOculta());
    if (ver && S.vistaPendiente) { S.vistaPendiente = false; recargarVista(); }
  }
  function recargarVista() {
    clearTimeout(vistaT);
    if (!vistaVisible()) { S.vistaPendiente = true; return; }
    vistaT = setTimeout(() => {
      const w = refs.iframe.contentWindow;
      refs.cubre.hidden = false; refs.cubre.textContent = "Actualizando";
      if (w) w.postMessage({ tipo: "eu:recargar" }, location.origin);
    }, 900);
  }
  function abrirVista() {
    refs.vista.classList.remove("mini"); refs.miniVolver.hidden = true;
    refs.vista.classList.add("abierta");
    document.body.style.overflow = "hidden";
    refs.cubre.hidden = false;
    const w = refs.iframe.contentWindow;
    if (w) w.postMessage({ tipo: "eu:recargar" }, location.origin);
    S.vistaPendiente = false;
  }
  function cerrarVista() { refs.vista.classList.remove("abierta"); document.body.style.overflow = ""; ponerMini(); }
  addEventListener("message", (e) => {
    if (e.origin !== location.origin || !e.data || !refs.iframe || e.source !== refs.iframe.contentWindow) return;
    if (e.data.tipo === "eu:pedir-borrador") {
      e.source.postMessage({ tipo: "eu:borrador", sitio: { id: S.sitio.id, slug: S.sitio.slug, nombre: S.nombre || S.sitio.nombre, plantilla: S.sitio.plantilla, contenido: S.borrador, con_marca: plan() !== "premium" } }, location.origin);
    }
    if (e.data.tipo === "eu:montado") refs.cubre.hidden = true;
  });
  matchMedia("(min-width: 1024px)").addEventListener("change", () => { ponerMini(); if (refs.vista && S.vistaPendiente && vistaVisible()) { S.vistaPendiente = false; recargarVista(); } });

  function pintarBarra() {
    if (!refs.barra) return;
    const s = sucio();
    refs.barra.classList.toggle("sucio", s);
    refs.estado.textContent = S.subiendo ? "Subiendo fotos" : s ? "Tienes cambios sin guardar" : "Todo guardado";
    refs.guardar.disabled = !s || !!S.subiendo || S.guardando;
    refs.descartar.hidden = !s || S.guardando;
  }

  // Guarda solo si nadie guardó la página desde que se abrió aquí (otro teléfono, otra pestaña)
  const soloSiNoCambio = () => "id=eq." + S.sitio.id + (S.sitio.actualizado ? "&actualizado=eq." + encodeURIComponent(S.sitio.actualizado) : "");

  async function guardar() {
    if (S.subiendo) { EU.aviso("Espera a que terminen de subir las fotos.", true); return; }
    const nombre = String(S.nombre || "").trim();
    if (!nombre) {
      if (S.seccion === "guia") { S.guia.paso = 0; pintarSeccion(); } else { S.seccion = "negocio"; pintarNav(); pintarSeccion(); }
      EU.aviso("Escribe el nombre de tu negocio.", true); return;
    }
    const tam = JSON.stringify(S.borrador).length;
    if (tam > 580000) { EU.aviso("Tu página tiene demasiada información para guardarla. Borra algunos productos o textos largos.", true); return; }
    S.guardando = true; refs.guardar.textContent = "Guardando"; pintarBarra();
    try {
      S.nombre = nombre;
      if (S.tarjeta) await S.tarjeta; // la que se guarda sola al abrir: dos guardados a la vez se pisan
      await prepararTarjeta();
      // Lo que se manda ahora: si el dueño sigue escribiendo mientras viaja, eso queda pendiente por guardar
      let mandado = JSON.stringify({ n: nombre, c: S.borrador });
      let filas = await api.actualizar("eu_sitios", soloSiNoCambio(), { nombre, contenido: S.borrador });
      if (filas && !filas.length && S.sitio.actualizado) {
        // Se guardó desde otro teléfono o computadora después de abrir el panel aquí (o cambió otro dato
        // de la página). Si su contenido cambió, guardar reemplaza esos cambios: el dueño decide.
        const ahora = ((await api.select("eu_sitios", "select=nombre,contenido,actualizado&id=eq." + S.sitio.id)) || [])[0];
        if (!ahora) throw new Error("No se pudo guardar. Sal y vuelve a entrar.");
        const otro = ahora.nombre !== S.sitio.nombre || JSON.stringify(ahora.contenido || {}) !== JSON.stringify(S.sitio.contenido || {});
        const tr = (t) => (EU.t ? EU.t(t) : t);
        if (otro && !confirm(tr("Esta página se guardó desde otro teléfono o computadora mientras la tenías abierta aquí.") + "\n\n"
          + tr("Si guardas, los cambios de allá se reemplazan por los de aquí (las fotos que se subieron allá pueden perderse).") + "\n\n"
          + tr("¿Guardar de todas formas? Toca Cancelar para no guardar y vuelve a abrir el panel para ver lo último."))) {
          EU.aviso("No se guardó. Vuelve a abrir el panel para ver lo último de tu página.", true);
          return;
        }
        S.sitio = Object.assign({}, S.sitio, { actualizado: ahora.actualizado });
        mandado = JSON.stringify({ n: nombre, c: S.borrador });
        filas = await api.actualizar("eu_sitios", soloSiNoCambio(), { nombre, contenido: S.borrador });
      }
      if (!filas || !filas.length) throw new Error("No se pudo guardar. Sal y vuelve a entrar.");
      S.sitio = Object.assign({}, S.sitio, filas[0]);
      const enLista = S.sitios.find((x) => x.id === S.sitio.id);
      if (enLista) Object.assign(enLista, { nombre: S.sitio.nombre, actualizado: S.sitio.actualizado });
      S.guardado = mandado;
      EU.aviso("Cambios guardados. Ya se ven en tu página.");
      if (!sucio()) {
        try { localStorage.removeItem(llaveBorrador()); } catch (_) { /* nada */ }
        limpiarFotos();
      }
      if (S.quitados) { S.quitados = null; if (S.cajaEjemplos && S.cajaEjemplos.el.isConnected) pintarEjemplos(); }
    } catch (err) {
      if (err.status === 401 && respaldar()) {
        // Los cambios quedan en este teléfono y al volver a entrar se ofrecen para recuperarlos
        const usuario = S.principal && S.principal.slug;
        await api.salir();
        S.borrador = null;
        pantallaEntrada("Tu sesión venció. Vuelve a entrar: tus cambios quedan guardados en este teléfono.", usuario);
      } else if (err.status === 401) EU.aviso("Tu sesión venció. Copia tus cambios importantes y vuelve a entrar.", true);
      else EU.aviso(err.message || "No se pudo guardar.", true);
    } finally {
      S.guardando = false; refs.guardar.textContent = "Guardar"; pintarBarra();
    }
  }

  function descartar() {
    if (!confirm("¿Descartar los cambios que no has guardado?")) return;
    S.borrador = borradorGuardado();
    S.nombre = S.sitio.nombre;
    S.quitados = null;
    refs.nombre.textContent = S.nombre;
    try { localStorage.removeItem(llaveBorrador()); } catch (_) { /* nada */ }
    pintarSeccion(); pintarBarra(); recargarVista(); enviarTema();
    EU.aviso("Cambios descartados.");
  }

  addEventListener("beforeunload", (e) => { if (S.borrador && (sucio() || S.subiendo)) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------- Tarjeta para WhatsApp ----------
     Se dibuja con el nombre, el logo, una foto y los colores, y se sube como JPG. La página pública
     la usa cuando alguien comparte el enlace. Solo se rehace cuando cambia algo de eso. */
  async function prepararTarjeta() {
    try {
      if (!EU.datosTarjeta) return;
      const d = EU.datosTarjeta({ nombre: S.nombre, plantilla: S.P, contenido: S.borrador });
      const firmaT = JSON.stringify(d);
      const actual = S.borrador.compartir || {};
      if (actual.imagen && actual.firma === firmaT) return;
      const blob = await Promise.race([EU.tarjetaJPG(d), new Promise((_, mal) => setTimeout(() => mal(new Error("lento")), 9000))]);
      const ruta = S.sitio.id + "/compartir-" + EU.idNuevo() + ".jpg";
      await api.subir("eu-media", ruta, blob);
      S.subidas.add(ruta);
      S.borrador.compartir = { imagen: api.urlPublica("eu-media", ruta), firma: firmaT };
    } catch (_) { /* sin tarjeta nueva: WhatsApp muestra la anterior o solo el texto */ }
  }
  // Las páginas que todavía no tienen tarjeta la reciben la primera vez que el dueño abre el panel
  function tarjetaInicial() {
    const t = ponerTarjeta().finally(() => { if (S.tarjeta === t) S.tarjeta = null; });
    S.tarjeta = t;
  }
  async function ponerTarjeta() {
    if (!S.borrador || S.guardando || sucio() || S.respaldo || (S.borrador.compartir && S.borrador.compartir.imagen)) return;
    const previo = S.borrador.compartir;
    await prepararTarjeta();
    const nueva = S.borrador.compartir;
    if (!nueva || nueva === previo || S.guardando) return;
    S.borrador.compartir = previo;
    const limpio = !sucio();
    S.borrador.compartir = nueva;
    if (!limpio) { pintarBarra(); return; } // se guarda junto con los cambios que está haciendo
    try {
      const mandado = firma();
      const filas = await api.actualizar("eu_sitios", soloSiNoCambio(), { contenido: S.borrador });
      if (filas && filas[0]) { S.sitio = Object.assign({}, S.sitio, filas[0]); S.guardado = mandado; }
      else S.borrador.compartir = previo; // otro aparato guardó: no se pisa lo suyo
    } catch (_) { /* se intenta de nuevo al guardar */ }
    pintarBarra();
  }

  /* ---------- Ventas y reportes ---------- */
  // Tarjeta de ventas en «Hoy» (panel/reportes.js)
  function resumenHoy() { return EU.reportes.tarjetaHoy({ S, api, irA }); }
  // Cuántas personas abrieron el enlace de la página: hoy, en 7 días y desde que empezó
  function visitasHoy() {
    const caja = h("section", { class: "hoja visitas-hoy", hidden: true });
    const id = S.sitio.id;
    api.rpc("eu_resumen_pedidos", { p_sitio: id }).then((r) => {
      if (!r || !S.sitio || S.sitio.id !== id) return;
      const v = r.visitas || {}, n = (x) => Number(x) || 0, total = n(v.historico);
      const fmt = (x) => new Intl.NumberFormat("es-VE").format(x);
      const cifra = (t, x) => h("div", { class: "cifra" }, h("span", {}, t), h("b", {}, fmt(n(x))));
      caja.replaceChildren(
        h("div", { class: "hoja-fila" }, h("h2", {}, "Visitas a tu página"),
          h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => irA("compartir") }, "Compartir mi enlace")),
        total ? h("p", { class: "visitas-total" }, h("b", {}, fmt(total)), h("span", {}, total === 1 ? "visita desde que abriste tu página" : "visitas desde que abriste tu página"))
          : h("p", {}, deReservas(S.P) ? "Todavía nadie ha abierto tu enlace. Compártelo en tus estados, grupos y redes para que te lleguen reservas." : "Todavía nadie ha abierto tu enlace. Compártelo en tus estados, grupos y redes para que te lleguen pedidos."),
        ...(total ? [h("div", { class: "cifras tres" }, cifra("Hoy", v.hoy), cifra("Últimos 7 días", v.semana), cifra("Este mes", v.mes))] : []),
        h("p", { class: "ayuda" }, "Cuenta una visita por teléfono y por día. Tus propias visitas desde el teléfono donde abres este panel no cuentan."));
      caja.hidden = false;
    }).catch(() => { /* la tarjeta es un extra */ });
    return caja;
  }
  // Ventas y reportes: día, semana y mes (panel/reportes.js)
  function pintarPedidos() { return EU.reportes.pintar({ S, api, irA }); }

  /* ---------- Compartir ---------- */
  /* ---------- Agenda (plantillas con citas: Consultorio y Barbería) ----------
     Las citas que la página aparta (eu_reservar_cita) y las que agrega el dueño, por día. Confirmar abre
     WhatsApp con el mensaje para el cliente; cancelar libera la hora en la página. «Bloquear horas»
     aparta ratos sin citas (almuerzo, vacaciones), para un profesional o para todo el negocio. */
  const ESTADOS_CITA = { pendiente: ["Por confirmar", "ambar"], confirmada: ["Confirmada", "verde"], atendida: ["Atendida", "gris"], cancelada: ["Cancelada", "rojo"], bloqueo: ["Horas bloqueadas", "gris"] };
  const pad2 = (n) => String(n).padStart(2, "0");
  // Las horas y los días de la agenda son los del negocio (EU.zona), no los del teléfono: si el dueño abre el
  // panel de viaje, sus citas salen a la hora de su local y las que agrega se guardan a esa hora.
  let fmtHoraZona = null, fmtDiaZona = null, zonaFmt = null; // un formateador por zona (armarlo es lo lento)
  const fmtsZona = () => {
    if (zonaFmt === EU.zona) return;
    fmtHoraZona = new Intl.DateTimeFormat("en-US", { timeZone: EU.zona, hourCycle: "h23", hour: "2-digit", minute: "2-digit" });
    fmtDiaZona = new Intl.DateTimeFormat("en-CA", { timeZone: EU.zona });
    zonaFmt = EU.zona;
  };
  const horaZona = (d) => {
    fmtsZona();
    const x = {};
    fmtHoraZona.formatToParts(d).forEach((p) => { x[p.type] = p.value; });
    return pad2(Number(x.hour) % 24) + ":" + x.minute;
  };
  const horaDe = (d) => EU.hora(horaZona(d));
  const claveDe = (d) => { fmtsZona(); return fmtDiaZona.format(d); };
  const otroDia = (k, n) => { const [a, m, d] = k.split("-").map(Number); return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10); };
  const semanaDe = (k) => { const [a, m, d] = k.split("-").map(Number); return new Date(Date.UTC(a, m - 1, d)).getUTCDay(); };
  // La fecha en el idioma del panel; «es» la deja en español (para los mensajes al cliente)
  const diaLargo = (d, es) => d.toLocaleDateString(!es && EU.idioma && EU.idioma !== "es" && EU.idiomaInfo ? EU.idiomaInfo.locale : "es-VE", { weekday: "long", day: "numeric", month: "long", timeZone: EU.zona });
  // El teléfono del cliente con el código del país del negocio, como lo pide WhatsApp
  const telWa = (t) => K.telefono(t, EU.pais);
  const equipoAgenda = () => ((S.borrador && S.borrador.equipo && (S.borrador.equipo.doctores || S.borrador.equipo.barberos || S.borrador.equipo.personas)) || []).filter((x) => x && x.id && String(x.nombre || "").trim());
  const citasPorConfirmar = () => (S.citas || []).filter((c) => c.estado === "pendiente" && new Date(c.fin) > new Date()).length;
  let agendaReloj = null, citasEnCamino = null;
  function cargarCitas(forzar) {
    if (!S.P || !S.P.agenda) return Promise.resolve();
    if (citasEnCamino) return citasEnCamino;
    if (!forzar && S.citasT && Date.now() - S.citasT < 30000) return Promise.resolve();
    citasEnCamino = traerCitas().finally(() => { citasEnCamino = null; });
    return citasEnCamino;
  }
  async function traerCitas() {
    const hoy = EU.inicioDia(EU.hoyISO());
    try {
      S.citas = (await api.select("eu_citas", "select=*&sitio_id=eq." + S.sitio.id + "&fin=gte." + encodeURIComponent(hoy.toISOString()) + "&order=inicio.asc&limit=600")) || [];
      S.citasT = Date.now(); S.citasError = "";
      EU.panelSellos.preparar({ S, api }); // cuáles traen un sello, para avisar al marcar «Ya vino»
    } catch (err) { S.citasError = err.message; S.citasT = Date.now(); if (!S.citas) S.citas = []; }
    pintarNav();
    // No se vuelve a pintar mientras escribe en un campo
    const escribiendo = document.activeElement && refs.editor && refs.editor.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((S.seccion === "agenda" || S.seccion === "hoy") && !escribiendo) pintarSeccion();
    // Mientras está en la agenda, se actualiza sola cada minuto
    clearTimeout(agendaReloj);
    agendaReloj = setTimeout(() => { if (S.seccion === "agenda" && !document.hidden) cargarCitas(true); }, 60000);
  }
  async function cargarPasadas() {
    const hoy = EU.inicioDia(EU.hoyISO());
    const desde = new Date(hoy.getTime() - 60 * 86400000);
    try { S.citasPasadas = ((await api.select("eu_citas", "select=*&sitio_id=eq." + S.sitio.id + "&inicio=gte." + encodeURIComponent(desde.toISOString()) + "&fin=lt." + encodeURIComponent(hoy.toISOString()) + "&order=inicio.desc&limit=400")) || []); }
    catch (err) { S.citasPasadas = []; EU.aviso(err.message, true); }
    if (S.seccion === "agenda") pintarSeccion();
  }
  function tarjetaCita(ci) {
    const ini = new Date(ci.inicio), fin = new Date(ci.fin);
    const [txt, tono] = ESTADOS_CITA[ci.estado] || ESTADOS_CITA.pendiente;
    const tel = telWa(ci.telefono), cuando = diaLargo(ini, true) + " a las " + horaDe(ini);
    const wa = (t) => (tel.length >= 10 ? "https://wa.me/" + tel + "?text=" + encodeURIComponent(t) : null);
    const msj = {
      confirmar: "Hola " + ci.cliente + ", te confirmamos tu cita en " + S.nombre + " el " + cuando + (ci.servicio ? " (" + ci.servicio + ")" : "") + (ci.recurso_nombre ? " con " + ci.recurso_nombre : "") + ". ¡Te esperamos!",
      recordar: "Hola " + ci.cliente + ", te recordamos tu cita en " + S.nombre + " el " + cuando + ". Si no puedes venir, avísanos por aquí, por favor.",
      cancelar: "Hola " + ci.cliente + ", te escribimos de " + S.nombre + ": lamentablemente tu cita del " + cuando + " no se podrá realizar. Escríbenos y te buscamos otra hora.",
    };
    const cambiar = async (estado) => {
      try { await api.actualizar("eu_citas", "id=eq." + ci.id, { estado, actualizado: new Date().toISOString() }); ci.estado = estado; pintarNav(); pintarSeccion();
        const sello = EU.panelSellos.delPedido(S, ci.id); // «Ya vino» puso su sello
        if (sello) { if (estado === "atendida") EU.panelSellos.avisoEntregado(sello); EU.panelSellos.preparar({ S, api }); }
      } catch (err) { EU.aviso(err.message, true); }
    };
    const boton = (texto, accion, clase) => h("button", { class: "btn btn-chico " + (clase || "btn-sec"), type: "button", onclick: accion }, texto);
    const enlace = (texto, href, clase, alTocar) => href ? h("a", { class: "btn btn-chico " + (clase || "btn-sec"), href, target: "_blank", rel: "noopener", onclick: alTocar }, texto) : null;
    const cancelar = () => { if (confirm(EU.t ? EU.t("¿Cancelar esta cita? La hora vuelve a quedar libre en tu página.") : "¿Cancelar esta cita? La hora vuelve a quedar libre en tu página.")) cambiar("cancelada"); };
    const pasada = fin < new Date();
    let acciones = [];
    if (ci.estado === "bloqueo") acciones = [boton("Quitar el bloqueo", async () => { try { await api.borrar("eu_citas", "id=eq." + ci.id); S.citas = S.citas.filter((x) => x.id !== ci.id); pintarNav(); pintarSeccion(); } catch (err) { EU.aviso(err.message, true); } })];
    else if (ci.estado === "pendiente") acciones = [tel.length >= 10 ? enlace("Confirmar por WhatsApp", wa(msj.confirmar), "btn-verde", () => cambiar("confirmada")) : boton("Confirmar", () => cambiar("confirmada"), ""), boton("Cancelar", cancelar, "btn-plano")];
    else if (ci.estado === "confirmada") acciones = [pasada ? boton("Ya vino", () => cambiar("atendida"), "") : enlace("Recordarle por WhatsApp", wa(msj.recordar)), !pasada ? boton("Ya vino", () => cambiar("atendida")) : null, boton("Cancelar", cancelar, "btn-plano")];
    else if (ci.estado === "cancelada") acciones = [enlace("Avisarle por WhatsApp", wa(msj.cancelar))];
    const d = ci.datos || {};
    // Belleza: a domicilio (zona, recargo y dirección), hora del evento, diseño elegido, abono y foto de inspiración
    const dir = d.lugar === "domicilio" ? String(d.direccion || "").trim().slice(0, 240) : "";
    const evento = /^\d{1,2}:\d{2}$/.test(String(d.evento || "")) ? (() => { const [hh, mm] = String(d.evento).split(":").map(Number); return EU.hora(pad2(hh % 24) + ":" + pad2(mm)); })() : "";
    const conFoto = /^(webp|jpg)$/.test(String(d.foto || ""));
    const extras = [d.cedula ? EU.pais.documento + " " + d.cedula : "", d.primera === "si" ? "Primera vez" : d.primera === "no" ? "Ya es paciente" : "", d.precio != null && d.precio !== "" ? (d.desde ? "desde " : "") + EU.usd(d.precio) : d.total ? (d.desde ? "desde " : "") + EU.usd(d.total) : ""].filter(Boolean);
    return h("article", { class: "cita-fila estado-" + ci.estado },
      h("div", { class: "cita-hora" }, h("b", {}, horaDe(ini)), h("span", {}, horaDe(fin))),
      h("div", { class: "cita-txt" },
        h("div", { class: "cita-cab" }, h("b", ci.cliente ? { "data-no-traducir": "" } : {}, ci.estado === "bloqueo" ? (ci.cliente || "Horas bloqueadas") : ci.cliente || "Sin nombre"), h("span", { class: "chip-estado " + tono }, txt)),
        ci.servicio ? h("span", {}, ci.servicio) : null,
        ci.recurso_nombre ? h("span", {}, "Con", " ", h("span", { "data-no-traducir": "" }, ci.recurso_nombre)) : ci.estado === "bloqueo" ? h("span", {}, "Todo el negocio") : null,
        ci.telefono ? h("span", {}, h("a", { href: "https://wa.me/" + tel, target: "_blank", rel: "noopener" }, EU.telefonoVisible(tel))) : null,
        d.lugar === "domicilio" ? h("span", { class: "cita-dom" }, h("b", {}, "A domicilio"),
          d.zona ? [" · ", h("span", { "data-no-traducir": "" }, String(d.zona).slice(0, 40))] : null,
          Number(d.recargo) > 0 ? [" · ", "Recargo", " ", EU.usd(Number(d.recargo))] : null) : null,
        dir ? h("a", { class: "cita-dir", href: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(dir), target: "_blank", rel: "noopener", "data-no-traducir": "" }, dir) : null,
        evento ? h("span", {}, "Evento a las", " ", evento) : null,
        d.diseno ? h("span", {}, "Diseño:", " ", h("span", { "data-no-traducir": "" }, String(d.diseno).slice(0, 50))) : null,
        Number(d.abono) > 0 ? h("span", {}, "Abono", " ", EU.usd(Number(d.abono)), d.pago ? [" · ", h("span", { "data-no-traducir": "" }, String(d.pago).slice(0, 40))] : null) : null,
        extras.length ? h("span", { class: "suave chico" }, extras.join(" · ")) : null,
        ci.nota ? h("span", { class: "cita-nota", "data-no-traducir": "" }, "“" + ci.nota + "”") : null,
        conFoto && ci.estado !== "bloqueo" ? h("button", { class: "btn btn-chico btn-sec cita-foto", type: "button", onclick: () => verFotoIdea(ci) }, "Ver foto de inspiración") : null,
        ci.origen === "panel" && ci.estado !== "bloqueo" ? h("span", { class: "suave chico" }, "La agregaste tú") : null,
        acciones.filter(Boolean).length ? h("div", { class: "acciones" }, acciones) : null));
  }
  // Foto de inspiración que la clienta subió con su cita (Uñas, Salón): está en un depósito privado que solo
  // ve el dueño, con el número de la cita (eu-ideas/<página>/<cita>.webp|jpg), y se borra a los 60 días
  async function verFotoIdea(ci) {
    const ext = String((ci.datos || {}).foto || "");
    if (!/^(webp|jpg)$/.test(ext) || !S.sitio) return;
    const m = EU.modal({ titulo: "Foto de inspiración", ancho: true, construir: (x) => x.cuerpo.append(h("p", { class: "suave" }, h("span", { class: "punto-carga" }), "Cargando la foto")) });
    try {
      const blob = await api.descargar("eu-ideas", S.sitio.id + "/" + ci.id + "." + ext);
      const url = URL.createObjectURL(blob);
      m.d.addEventListener("close", () => URL.revokeObjectURL(url));
      m.cuerpo.replaceChildren(
        h("img", { class: "foto-idea", src: url, alt: "Foto de inspiración" }),
        h("p", { class: "ayuda" }, "Solo tú la ves. Se borra sola a los 60 días."),
        h("a", { class: "btn btn-sec", href: url, download: "inspiracion-" + ci.id.slice(0, 8) + "." + ext }, "Guardar la foto"));
    } catch (_) {
      m.cuerpo.replaceChildren(h("p", { class: "banda ambar" }, "Esta foto ya no está: no se pudo subir o pasaron más de 60 días. Si la necesitas, pídesela por WhatsApp."));
    }
  }
  function pintarAgenda() {
    const out = [];
    const filtro = S.agendaFiltro || "proximas";
    const pend = citasPorConfirmar();
    const seg = h("div", { class: "segmento", role: "group", "aria-label": "Qué citas ver" },
      [["proximas", "Próximas"], ["pendientes", "Por confirmar"], ["pasadas", "Pasadas"]].map(([id, t]) =>
        h("button", { type: "button", "aria-pressed": String(filtro === id), onclick: () => { S.agendaFiltro = id; if (id === "pasadas" && !S.citasPasadas) cargarPasadas(); pintarSeccion(); } }, t,
          id === "pendientes" && pend ? h("span", { class: "nav-cuenta" }, String(pend)) : null)));
    out.push(h("section", { class: "hoja agenda-cab" },
      h("div", { class: "acciones" },
        h("button", { class: "btn btn-chico", type: "button", onclick: () => formularioCita("cita") }, "Agregar una cita"),
        h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => formularioCita("bloqueo") }, "Bloquear horas"),
        h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => cargarCitas(true) }, "Actualizar")),
      seg,
      h("p", { class: "ayuda" }, "Las citas que piden en tu página se apartan solas y esa hora ya no le sale a nadie más. Confírmalas para avisarle al cliente por WhatsApp.")));
    out.push(tarjetaAvisosCitas());
    if (S.citasError) out.push(h("p", { class: "banda rojo" }, "No pudimos cargar tu agenda. " + S.citasError));
    if (S.citas === undefined || (filtro === "pasadas" && !S.citasPasadas)) { out.push(h("section", { class: "hoja" }, h("p", { class: "suave" }, h("span", { class: "punto-carga" }), "Cargando tu agenda"))); return out; }
    let lista = filtro === "pasadas" ? S.citasPasadas : S.citas;
    if (filtro === "pendientes") lista = lista.filter((c) => c.estado === "pendiente" && new Date(c.fin) > new Date());
    if (!lista.length) {
      out.push(h("section", { class: "hoja vacio-pedidos" }, h("h2", {}, filtro === "pendientes" ? "No tienes citas por confirmar" : filtro === "pasadas" ? "No hay citas en los últimos 60 días" : "Todavía no tienes citas"),
        filtro === "proximas" ? h("p", { class: "suave" }, "Comparte tu enlace para que te pidan citas, o agrega tú las que te piden por teléfono.") : null));
      return out;
    }
    const hoyK = EU.hoyISO(), mananaK = otroDia(hoyK, 1);
    const dias = [];
    lista.forEach((c) => { const k = claveDe(new Date(c.inicio)); let g = dias.find((x) => x.k === k); if (!g) { g = { k, fecha: new Date(c.inicio), citas: [] }; dias.push(g); } g.citas.push(c); });
    dias.forEach((g) => {
      const n = g.citas.filter((c) => !["cancelada", "bloqueo"].includes(c.estado)).length;
      const titulo = (g.k === hoyK ? "Hoy · " : g.k === mananaK ? "Mañana · " : "") + diaLargo(g.fecha);
      out.push(h("section", { class: "hoja agenda-dia" },
        h("div", { class: "hoja-fila" }, h("h2", { class: "primera-mayus" }, titulo), h("span", { class: "suave chico" }, n === 1 ? "1 cita" : n + " citas")),
        h("div", { class: "agenda-lista" }, g.citas.map(tarjetaCita))));
    });
    return out;
  }
  function resumenAgendaHoy() {
    if (!S.P || !S.P.agenda || !S.citas) return null;
    const hoyK = EU.hoyISO(), ahora = new Date();
    const deHoy = S.citas.filter((c) => !["cancelada", "bloqueo"].includes(c.estado) && claveDe(new Date(c.inicio)) === hoyK);
    const pend = citasPorConfirmar();
    const proximas = deHoy.filter((c) => new Date(c.fin) > ahora).slice(0, 4);
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-fila" }, h("h2", {}, "Agenda de hoy"), h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => irA("agenda") }, "Ver la agenda")),
      h("p", { class: pend ? "banda ambar" : "suave" }, (deHoy.length === 1 ? "1 cita hoy" : deHoy.length + " citas hoy") + (pend ? " · " + (pend === 1 ? "1 por confirmar" : pend + " por confirmar") : "")),
      proximas.length ? h("ul", { class: "agenda-mini" }, proximas.map((c) => h("li", {}, h("b", {}, horaDe(new Date(c.inicio))),
        h("span", { class: "agenda-mini-txt" }, h("span", { "data-no-traducir": "" }, c.cliente || ""), c.servicio ? h("span", { class: "suave" }, c.servicio) : null),
        h("span", { class: "chip-estado " + (ESTADOS_CITA[c.estado] || ESTADOS_CITA.pendiente)[1] }, (ESTADOS_CITA[c.estado] || ESTADOS_CITA.pendiente)[0])))) : null);
  }
  function formularioCita(tipo) {
    const bloqueo = tipo === "bloqueo";
    const equipo = equipoAgenda();
    const servicios = ((S.borrador.catalogo && S.borrador.catalogo.productos) || []).filter((x) => x && x.nombre);
    const citasCfg = S.borrador.citas || {};
    const paso = Math.max(10, Number(citasCfg.intervalo) || 30);
    const hoyK = EU.hoyISO();
    const ahora = new Date(); const sugerida = new Date(Math.ceil(ahora.getTime() / (paso * 60000)) * paso * 60000);
    const horaSugerida = horaZona(sugerida), horaSugeridaFin = horaZona(new Date(sugerida.getTime() + 3600000));
    EU.modal({
      titulo: bloqueo ? "Bloquear horas" : "Agregar una cita",
      construir(m) {
        const cliente = h("input", { class: "entrada", id: "ag-cliente", maxlength: 80, placeholder: bloqueo ? "Ej: Almuerzo, vacaciones, curso" : "Nombre y apellido" });
        const telefono = bloqueo ? null : h("input", { class: "entrada", id: "ag-tel", type: "tel", inputmode: "tel", maxlength: 20, placeholder: "Ej: " + EU.pais.ejemploTel });
        const servicio = bloqueo ? null : h("select", { class: "entrada", id: "ag-serv" }, h("option", { value: "" }, "Elige el servicio (opcional)"), servicios.map((x) => h("option", { value: x.id }, x.nombre)));
        const quien = equipo.length > 1 || (bloqueo && equipo.length) ? h("select", { class: "entrada", id: "ag-quien" },
          h("option", { value: "" }, bloqueo ? "Todo el negocio" : "El que esté libre"), equipo.map((x) => h("option", { value: x.id }, x.nombre))) : null;
        const dia = h("input", { class: "entrada", id: "ag-dia", type: "date", min: hoyK, value: claveDe(sugerida) });
        const hastaDia = bloqueo ? h("input", { class: "entrada", id: "ag-hasta-dia", type: "date", min: hoyK, value: claveDe(sugerida) }) : null;
        const todoDia = bloqueo ? h("input", { type: "checkbox", id: "ag-todo", role: "switch" }) : null;
        const hora = h("input", { class: "entrada", id: "ag-hora", type: "time", step: 300, value: horaSugerida });
        const horaFin = bloqueo ? h("input", { class: "entrada", id: "ag-fin", type: "time", step: 300, value: horaSugeridaFin }) : null;
        const minutos = bloqueo ? null : h("input", { class: "entrada", id: "ag-min", type: "number", min: 5, max: 720, step: 5, value: paso });
        const nota = bloqueo ? null : h("textarea", { class: "entrada", id: "ag-nota", rows: 2, maxlength: 300 });
        if (servicio) servicio.addEventListener("change", () => { const s = servicios.find((x) => x.id === servicio.value); if (s && Number(s.duracion) > 0) minutos.value = Math.round(Number(s.duracion)); });
        let filaHoras = null;
        if (todoDia) todoDia.addEventListener("change", () => { filaHoras.hidden = todoDia.checked; });
        const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
        const campo = (id, etq, el, ayuda) => h("div", { class: "campo" }, h("label", { for: id }, etq), el, ayuda ? h("p", { class: "ayuda" }, ayuda) : null);
        m.cuerpo.append(h("div", { class: "campos" },
          bloqueo ? h("p", { class: "ayuda" }, "En esas horas tu página no ofrece citas. Sirve para el almuerzo, una diligencia o tus vacaciones.") : null,
          campo("ag-cliente", bloqueo ? "Motivo (opcional)" : "Cliente", cliente),
          telefono ? campo("ag-tel", "Teléfono (opcional)", telefono, "Para avisarle por WhatsApp.") : null,
          servicio ? campo("ag-serv", "Servicio", servicio) : null,
          quien ? campo("ag-quien", bloqueo ? "¿Para quién?" : "¿Con quién?", quien) : null,
          h("div", { class: "dos-col" }, campo("ag-dia", bloqueo ? "Desde el día" : "Día", dia), bloqueo ? campo("ag-hasta-dia", "Hasta el día", hastaDia) : campo("ag-hora", "Hora", hora)),
          bloqueo ? h("label", { class: "interruptor" }, h("span", { class: "txt" }, h("b", {}, "Todo el día"), h("span", { class: "ayuda" }, "Según tu horario de atención")), todoDia) : null,
          bloqueo ? (filaHoras = h("div", { class: "dos-col" }, campo("ag-hora", "Desde las", hora), campo("ag-fin", "Hasta las", horaFin))) : campo("ag-min", "Duración (minutos)", minutos),
          nota ? campo("ag-nota", "Nota (opcional)", nota) : null,
          error));
        const guardarBtn = h("button", { class: "btn", type: "button" }, bloqueo ? "Bloquear" : "Agregar a la agenda");
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), guardarBtn);
        // El día y la hora que escribe el dueño son los de su local (EU.zona), esté donde esté su teléfono
        const fecha = (k, hhmm) => { const [hh, mi] = String(hhmm || "00:00").split(":").map(Number); return new Date(EU.instante(k, (hh || 0) * 60 + (mi || 0))); };
        guardarBtn.addEventListener("click", async () => {
          error.hidden = true;
          const falla = (t) => { error.textContent = EU.t ? EU.t(t) : t; error.hidden = false; };
          const quienId = quien ? quien.value : "", quienNom = quienId ? (equipo.find((x) => x.id === quienId) || {}).nombre || "" : "";
          if (!dia.value) return falla("Elige el día.");
          const filas = [];
          if (bloqueo) {
            const desdeK = dia.value, hastaK = hastaDia.value || dia.value;
            if (hastaK < desdeK) return falla("El último día no puede ser antes del primero.");
            const nDias = Math.round((Date.parse(hastaK + "T00:00:00Z") - Date.parse(desdeK + "T00:00:00Z")) / 86400000);
            if (nDias > 31) return falla("Bloquea como máximo 31 días a la vez.");
            for (let i = 0; i <= nDias; i++) {
              const k = otroDia(desdeK, i);
              let a, z;
              if (todoDia.checked) {
                const hor = (S.borrador.negocio && S.borrador.negocio.horario || {})[semanaDe(k)];
                if (!Array.isArray(hor) || !hor[0]) continue; // ese día no abre
                a = fecha(k, hor[0]); z = fecha(k, hor[1]); if (z <= a) z = new Date(z.getTime() + 86400000);
              } else { a = fecha(k, hora.value); z = fecha(k, horaFin.value); if (z <= a) return falla("La hora final tiene que ser después de la inicial."); }
              for (let t = a; t < z; t = new Date(Math.min(z, t.getTime() + 12 * 3600000))) {
                filas.push({ sitio_id: S.sitio.id, inicio: t.toISOString(), fin: new Date(Math.min(z, t.getTime() + 12 * 3600000)).toISOString(), estado: "bloqueo", origen: "panel", recurso: quienId, recurso_nombre: quienNom, cliente: cliente.value.trim().slice(0, 80) || "Horas bloqueadas" });
              }
            }
            if (!filas.length) return falla("Esos días no abres: no hay nada que bloquear.");
          } else {
            if (cliente.value.trim().length < 2) return falla("Escribe el nombre del cliente.");
            if (!hora.value) return falla("Elige la hora.");
            const ini = fecha(dia.value, hora.value), fin = new Date(ini.getTime() + Math.max(5, Math.min(720, Number(minutos.value) || paso)) * 60000);
            const s = servicios.find((x) => x.id === (servicio && servicio.value));
            // Aviso si ya hay citas a esa hora (el dueño puede agregarla igual)
            const encima = (S.citas || []).filter((c) => c.estado !== "cancelada" && new Date(c.inicio) < fin && new Date(c.fin) > ini);
            if ((encima.length >= Math.max(1, equipo.length) || (quienId && encima.some((c) => c.recurso === quienId))) &&
              !confirm(EU.t ? EU.t("Ya hay citas o un bloqueo a esa hora. ¿Agregarla igual?") : "Ya hay citas o un bloqueo a esa hora. ¿Agregarla igual?")) return;
            filas.push({ sitio_id: S.sitio.id, inicio: ini.toISOString(), fin: fin.toISOString(), estado: "confirmada", origen: "panel", recurso: quienId, recurso_nombre: quienNom,
              cliente: cliente.value.trim().slice(0, 80), telefono: telefono.value.trim() ? telWa(telefono.value) : "", servicio: s ? s.nombre : "", nota: nota.value.trim().slice(0, 300) });
          }
          guardarBtn.disabled = true;
          try {
            await api.insertar("eu_citas", filas);
            m.cerrar();
            EU.aviso(bloqueo ? "Listo: esas horas ya no salen en tu página." : "Cita agregada a tu agenda.");
            S.agendaFiltro = "proximas";
            cargarCitas(true);
          } catch (err) { falla(err.message); guardarBtn.disabled = false; }
        });
        setTimeout(() => cliente.focus(), 50);
      },
    });
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", (e) => {
      if (!e.data || e.data.eu !== "aviso" || !S.sitio || !S.P || !S.P.agenda) return;
      if (String(e.data.url || "").includes("#agenda")) { irA("agenda"); cargarCitas(true); }
    });
  }

  /* ---------- Avisos de citas nuevas al teléfono del dueño (Web Push) ----------
     El dueño los activa en cada teléfono o computadora; la suscripción se guarda en eu_avisos con rol
     'dueno'. Cuando un cliente aparta una cita en la página, la página le pide a la función eu-avisos
     que avise (una sola vez por cita). El aviso abre el panel en la Agenda (panel/sw.js). */
  const AVC = {
    soportado: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
    ios: /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
    instalada: matchMedia("(display-mode: standalone)").matches || navigator.standalone === true,
    activo: null, // null: todavía no se revisó este dispositivo
  };
  const bytesB64u = (b64u) => {
    const t = String(b64u).replace(/-/g, "+").replace(/_/g, "/");
    return Uint8Array.from(atob(t + "=".repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0));
  };
  function nombreDispositivo() {
    const u = navigator.userAgent;
    const so = /Android/.test(u) ? "Android" : AVC.ios ? "iPhone o iPad" : /Windows/.test(u) ? "Windows" : /Mac OS X/.test(u) ? "Mac" : /Linux/.test(u) ? "Linux" : "Otro equipo";
    const nav = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /SamsungBrowser/.test(u) ? "Samsung Internet" : /Firefox\//.test(u) ? "Firefox" : /Chrome\//.test(u) ? "Chrome" : /Safari\//.test(u) ? "Safari" : "navegador";
    return so + " · " + nav;
  }
  async function suscripcionCitas() {
    const reg = await navigator.serviceWorker.getRegistration("/panel/");
    return reg ? reg.pushManager.getSubscription() : null;
  }
  async function revisarAvisosCitas() {
    AVC.activo = false;
    if (!AVC.soportado) return;
    try { AVC.activo = Notification.permission === "granted" && !!(await suscripcionCitas()); } catch (_) { /* sin avisos */ }
  }
  async function activarAvisosCitas() {
    const permiso = await Notification.requestPermission();
    if (permiso !== "granted") {
      throw new Error(permiso === "denied"
        ? "Este navegador tiene bloqueados los avisos del panel. Toca el candado junto a la dirección, permite las notificaciones y prueba de nuevo."
        : "No diste permiso para los avisos.");
    }
    const reg = await navigator.serviceWorker.register("/panel/sw.js", { scope: "/panel/" });
    await navigator.serviceWorker.ready;
    const { clave } = await api.funcion("eu-avisos", { accion: "clave" });
    const llave = bytesB64u(clave);
    let sub = await reg.pushManager.getSubscription();
    // Una suscripción hecha con otra clave ya no sirve: se rehace
    const vieja = sub && sub.options && sub.options.applicationServerKey ? new Uint8Array(sub.options.applicationServerKey) : null;
    if (sub && vieja && (vieja.length !== llave.length || vieja.some((b, i) => b !== llave[i]))) { await sub.unsubscribe(); sub = null; }
    if (!sub) {
      try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llave }); }
      catch (_) { throw new Error("Este navegador no pudo conectarse al servicio de avisos. Revisa tu internet o prueba con Chrome."); }
    }
    const j = sub.toJSON();
    await api.guardarFila("eu_avisos", { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, dispositivo: nombreDispositivo(), rol: "dueno" }, "endpoint");
    AVC.activo = true;
  }
  async function desactivarAvisosCitas() {
    const sub = await suscripcionCitas();
    if (sub) {
      await api.borrar("eu_avisos", "endpoint=eq." + encodeURIComponent(sub.endpoint)).catch(() => { /* ya no estaba */ });
      await sub.unsubscribe();
    }
    AVC.activo = false;
  }
  function tarjetaAvisosCitas() {
    if (!C.avisos || !S.P || !S.P.agenda) return null;
    const caja = h("section", { class: "hoja avisos-citas" });
    const boton = (texto, clase, accion) => {
      const b = h("button", { class: "btn btn-chico " + (clase || ""), type: "button" }, texto);
      b.addEventListener("click", async () => {
        b.disabled = true;
        try { await accion(); } catch (err) { EU.aviso(err.message || "No se pudo.", true); }
        b.disabled = false;
        pintar();
      });
      return b;
    };
    const pintar = () => {
      if (!AVC.soportado) {
        caja.replaceChildren(h("h2", {}, "Avisos de citas nuevas"),
          h("p", { class: "banda ambar" }, AVC.ios && !AVC.instalada
            ? "En iPhone, primero agrega este panel a tu pantalla de inicio: toca Compartir y luego «Agregar a inicio». Ábrelo desde ese ícono y vuelve a la Agenda para activar los avisos."
            : "Este navegador no puede recibir avisos. Abre tu panel con Chrome para activarlos."));
        return;
      }
      if (AVC.activo) {
        caja.replaceChildren(h("div", { class: "hoja-fila" },
          h("p", { class: "avisos-ok" }, "🔔 ", h("span", {}, "Avisos de citas nuevas activados en este teléfono.")),
          h("div", { class: "acciones" },
            boton("Mandarme una prueba", "btn-sec", async () => {
              const r = await api.funcion("eu-avisos", { accion: "prueba", para: "dueno", idioma: EU.idioma || "es" });
              if (r && r.enviados > 0) EU.aviso("Aviso de prueba enviado. Te llega en unos segundos.");
              else if (r && !r.dispositivos) { AVC.activo = false; EU.aviso("Este teléfono ya no tenía los avisos. Actívalos de nuevo.", true); }
              else EU.aviso("El servicio de avisos no aceptó el envío. Desactívalos y vuelve a activarlos.", true);
            }),
            boton("Desactivar", "btn-plano", async () => { await desactivarAvisosCitas(); EU.aviso("Avisos desactivados en este teléfono."); }))));
        return;
      }
      caja.replaceChildren(
        h("div", { class: "hoja-cab" }, h("h2", {}, "Entérate al momento de cada cita nueva"),
          h("p", {}, "Activa los avisos y te llega una notificación a este teléfono cada vez que un cliente aparta una cita en tu página, aunque tengas el panel cerrado.")),
        h("div", { class: "acciones" }, boton("Activar avisos", "", async () => { await activarAvisosCitas(); EU.aviso("Listo: te avisaremos de cada cita nueva en este teléfono."); })));
    };
    if (AVC.activo === null) revisarAvisosCitas().then(pintar); else pintar();
    return caja;
  }

  /* ---------- Stock (todas las plantillas que venden productos) ----------
     Las cantidades viven en la tabla eu_stock (no en el contenido de la página) y se guardan solas al
     cambiarlas; cada pedido enviado desde la página las descuenta en la base de datos. Vacío = sin
     límite. En 0 el producto sale agotado. P.stock dice qué listas llevan stock, sus variantes
     (tallas, presentaciones, tamaños) y, si quiere, el precio de cada una (precio(it, variante, c),
     para el valor del inventario). «Descontar con cada pedido» y los avisos se guardan con «Guardar».
     - P.stockDiario (panadería): cada producto puede volver solo cada día a una cantidad («Cada día
       vuelve a»): el pan de hoy arranca cada mañana con lo que se hornea, sin que el dueño lo escriba.
     - P.stockVence (farmacia): cada producto lleva la fecha de vencimiento del lote que vence primero.
       Lo vencido sale agotado en la página y «Hoy» avisa lo que está por vencer.
     S.stockFila tiene las filas como vienen de la base; S.stock, cuántas hay hoy de cada una. */
  const listasStock = () => (S.P && S.P.stock) || [];
  const limpiaVarStock = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, 30);
  const variantesStock = (def, it) => (def.variantes ? def.variantes(it, S.borrador) || [] : [])
    .map((v) => (v && typeof v === "object" ? { id: limpiaVarStock(v.id), nombre: String(v.nombre || v.id) } : { id: limpiaVarStock(v), nombre: limpiaVarStock(v) })).filter((v) => v.id);
  const claveStock = (ruta, id, v) => ruta + "|" + id + (v ? "|" + v : "");
  const umbralStock = () => { const a = ((S.borrador && S.borrador.stock) || {}).aviso; return a === "" || a == null || isNaN(Number(a)) ? 5 : Number(a); };
  const avisoVence = () => { const a = ((S.borrador && S.borrador.stock) || {}).avisoVence; return a === "" || a == null || isNaN(Number(a)) ? 90 : Math.max(0, Number(a)); };
  // Los meses cortos en el idioma del panel (Ene, Feb… / Jan, Feb…)
  const MESES_STOCK = Array.from({ length: 12 }, (_, i) => {
    let m = "";
    try { m = new Date(Date.UTC(2001, i, 15)).toLocaleDateString(EU.idioma || "es", { month: "short", timeZone: "UTC" }).replace(/\.$/, ""); } catch (_) { /* sin Intl */ }
    m = m || ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"][i];
    return m.charAt(0).toUpperCase() + m.slice(1);
  });
  const filaDeStock = (clave) => (S.stockFila && S.stockFila.get(clave)) || null;
  const filtroStock = (clave) => "sitio_id=eq." + S.sitio.id + "&clave=eq." + encodeURIComponent(clave);
  // Lo que vence pronto o ya venció: { dias, txt, tono }; null si no tiene fecha o falta mucho
  function estadoVence(clave) {
    if (!S.P || !S.P.stockVence) return null;
    const f = filaDeStock(clave), dias = f ? K.diasParaVencer(f.vence, EU.hoyISO()) : null;
    if (dias == null) return null;
    if (dias < 0) return { dias, txt: "Vencido", tono: "rojo" };
    if (dias > avisoVence()) return null;
    return { dias, txt: dias === 0 ? "Vence hoy" : dias === 1 ? "Vence mañana" : "Vence en " + dias + " días", tono: "ambar" };
  }
  // Precio de venta de una fila (para el valor del inventario): el que diga la plantilla o el del producto
  function precioStock(f) {
    const p = f.def.precio ? f.def.precio(f.it, f.v, S.borrador) : f.v ? null : f.it.precio;
    const n = Number(p);
    return p == null || p === "" || !isFinite(n) || n < 0 ? null : n;
  }
  // Todo lo que puede llevar stock: [{ def, it, clave, nombre, sub, v }]
  function filasStock() {
    const out = [];
    listasStock().forEach((def) => {
      const lista = EU.obtener(S.borrador, def.ruta);
      // def.nombreDe: para las listas cuyos elementos no tienen «nombre» (las salidas de viajes: «Caracas → Mérida, 27/12»)
      const nom = (it) => String((def.nombreDe ? def.nombreDe(it) : it.nombre) || "").trim();
      (Array.isArray(lista) ? lista : []).filter((it) => it && it.id != null && nom(it)).forEach((it) => {
        const vars = variantesStock(def, it), nombre = nom(it);
        if (!vars.length) out.push({ def, it, clave: claveStock(def.ruta, it.id), nombre });
        else vars.forEach((v) => out.push({ def, it, clave: claveStock(def.ruta, it.id, v.id), nombre, sub: v.nombre, v: v.id }));
      });
    });
    return out;
  }
  let stockEnCamino = null;
  function cargarStock(forzar) {
    if (!listasStock().length || !S.sitio) return Promise.resolve();
    if (stockEnCamino) return stockEnCamino;
    if (!forzar && S.stockT && Date.now() - S.stockT < 30000) return Promise.resolve();
    stockEnCamino = (async () => {
      try {
        const filas = (await api.select("eu_stock", "select=clave,cantidad,diario,dia,vence&sitio_id=eq." + S.sitio.id + "&limit=2000")) || [];
        const hoy = EU.hoyISO();
        S.stockFila = new Map(filas.map((f) => [f.clave, f]));
        S.stock = new Map(filas.map((f) => [f.clave, K.cantidadDeHoy(f, hoy)])); S.stockError = "";
      } catch (err) { S.stockError = err.message; if (!S.stock) { S.stock = new Map(); S.stockFila = new Map(); } }
      S.stockT = Date.now();
      const escribiendo = document.activeElement && refs.editor && refs.editor.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
      if ((S.seccion === "stock" || S.seccion === "hoy") && !escribiendo && !Object.keys(stockPendiente).length) pintarSeccion();
    })().finally(() => { stockEnCamino = null; });
    return stockEnCamino;
  }
  const stockPendiente = {}; // clave → temporizador mientras escribe
  function guardarStock(clave, texto, marcar) {
    clearTimeout(stockPendiente[clave]);
    stockPendiente[clave] = setTimeout(async () => {
      delete stockPendiente[clave];
      const v = String(texto()).trim();
      const n = v === "" ? null : Math.min(1000000, Math.max(0, Math.floor(Number(v) || 0)));
      try {
        if (n == null) { await api.borrar("eu_stock", filtroStock(clave)); S.stock.delete(clave); S.stockFila.delete(clave); }
        else {
          // «dia»: esta es la cantidad de hoy (lo que vuelve solo cada día vuelve mañana)
          const hoy = EU.hoyISO();
          await api.guardarFila("eu_stock", { sitio_id: S.sitio.id, clave, cantidad: n, dia: hoy, actualizado: new Date().toISOString() }, "sitio_id,clave");
          S.stock.set(clave, n);
          S.stockFila.set(clave, Object.assign({ clave, diario: null, vence: null }, S.stockFila.get(clave), { cantidad: n, dia: hoy }));
        }
        marcar("ok");
      } catch (err) { marcar("mal"); EU.aviso(err.message, true); }
    }, 700);
  }
  /* Cambia «Cada día vuelve a» o «Vence» de una fila sin tocar su cantidad (entre que se cargó el panel y
     ahora los pedidos pueden haberla descontado). Si la fila no existe, la crea con «nueva» (si no hay
     «nueva», no crea nada y devuelve null). */
  async function cambiarFilaStock(clave, cambios, nueva) {
    const hoy = EU.hoyISO(), ahora = new Date().toISOString(), antes = filaDeStock(clave);
    let r = antes ? await api.actualizar("eu_stock", filtroStock(clave), Object.assign({ actualizado: ahora }, cambios)) : null, base = antes;
    // No existe (o la borraron desde otro teléfono)
    if (!antes || (Array.isArray(r) && !r.length)) {
      if (!nueva) { S.stockFila.delete(clave); S.stock.delete(clave); return null; }
      base = Object.assign({ sitio_id: S.sitio.id, clave, dia: hoy, actualizado: ahora }, nueva, cambios);
      r = await api.guardarFila("eu_stock", base, "sitio_id,clave");
    }
    const f = Object.assign({ clave, diario: null, vence: null }, base, cambios, Array.isArray(r) && r[0] && typeof r[0] === "object" ? r[0] : {});
    S.stockFila.set(clave, f); S.stock.set(clave, K.cantidadDeHoy(f, hoy));
    return f;
  }
  function guardarDiario(clave, texto, cantidadEscrita, listo) {
    const k = clave + "|diario";
    clearTimeout(stockPendiente[k]);
    stockPendiente[k] = setTimeout(async () => {
      delete stockPendiente[k];
      const v = String(texto()).trim();
      const n = v === "" ? null : Math.min(1000000, Math.max(0, Math.floor(Number(v) || 0)));
      try {
        // Sin fila todavía: hoy arranca con lo que diga la casilla de la cantidad o, si está vacía, con lo de cada día
        const q = cantidadEscrita();
        listo("ok", await cambiarFilaStock(clave, { diario: n }, n == null ? null : { cantidad: q != null ? q : n }));
      } catch (err) { listo("mal"); EU.aviso(err.message, true); }
    }, 700);
  }
  function filaStock(f) {
    const P = S.P, actual = S.stock && S.stock.has(f.clave) ? S.stock.get(f.clave) : null;
    const nombre = f.sub ? f.nombre + " · " + f.sub : f.nombre;
    const inp = h("input", { class: "entrada stock-num", type: "text", inputmode: "numeric", autocomplete: "off", maxlength: 7, value: actual == null ? "" : String(actual), placeholder: "Sin límite", "aria-label": "Unidades de " + nombre });
    const estado = h("span", { class: "chip-estado" });
    const guardado = h("span", { class: "stock-guardado", "aria-live": "polite" });
    const pintarEstado = () => {
      const v = inp.value.trim(), n = v === "" ? null : Number(v);
      const ven = n != null && n > 0 ? estadoVence(f.clave) : null;
      const [txt, tono] = n == null ? ["", ""] : n <= 0 ? ["Agotado", "rojo"] : ven ? [ven.txt, ven.tono] : n <= umbralStock() ? ["Quedan pocos", "ambar"] : ["", ""];
      estado.textContent = txt; estado.className = "chip-estado " + tono; estado.hidden = !txt;
    };
    let reloj = null, pintarExtra = () => {};
    const marcar = (como) => {
      guardado.textContent = como === "ok" ? "Guardado" : como === "mal" ? "No se guardó" : "";
      guardado.className = "stock-guardado " + (como || "");
      clearTimeout(reloj); if (como === "ok") reloj = setTimeout(() => { guardado.textContent = ""; }, 1800);
      if (como === "ok") pintarExtra();
    };
    // Debajo: «Cada día vuelve a» (panadería) y «Vence» (farmacia)
    const extra = [];
    if (P.stockDiario || P.stockVence) {
      const partes = [];
      let diario = null, mes = null, anio = null;
      if (P.stockDiario) {
        const r0 = filaDeStock(f.clave);
        diario = h("input", { class: "entrada stock-num stock-chico", type: "text", inputmode: "numeric", autocomplete: "off", maxlength: 7, value: r0 && r0.diario != null ? String(r0.diario) : "", placeholder: "—", "aria-label": "Cada día vuelve a: unidades de " + nombre });
        diario.addEventListener("input", () => {
          const limpio = diario.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, "");
          if (limpio !== diario.value) diario.value = limpio;
          marcar("");
          guardarDiario(f.clave, () => diario.value, () => { const v = inp.value.trim(); return v === "" ? null : Number(v); }, (como) => {
            marcar(como);
            // La cantidad de hoy puede haber cambiado (fila nueva, o la de otro día que ahora vuelve sola)
            if (como === "ok" && document.activeElement !== inp && !stockPendiente[f.clave]) {
              inp.value = S.stock.has(f.clave) ? String(S.stock.get(f.clave)) : ""; pintarEstado();
            }
          });
        });
        partes.push(h("label", { class: "stock-mini" }, h("span", {}, "Cada día vuelve a"), diario));
      }
      if (P.stockVence) {
        const y0 = Number(EU.hoyISO().slice(0, 4));
        mes = h("select", { class: "entrada stock-sel", "aria-label": "Mes en que vence " + nombre },
          h("option", { value: "" }, "Sin fecha"), ...MESES_STOCK.map((m, i) => h("option", { value: String(i + 1) }, m)));
        anio = h("select", { class: "entrada stock-sel", "aria-label": "Año en que vence " + nombre },
          h("option", { value: "" }, "Año"), ...Array.from({ length: 8 }, (_, i) => String(y0 - 1 + i)).map((y) => h("option", { value: y }, y)));
        const poner = () => {
          const r = filaDeStock(f.clave), v = r && r.vence ? String(r.vence) : "";
          if (v && ![...anio.options].some((o) => o.value === v.slice(0, 4))) anio.append(h("option", { value: v.slice(0, 4) }, v.slice(0, 4)));
          mes.value = v ? String(Number(v.slice(5, 7))) : ""; anio.value = v ? v.slice(0, 4) : "";
        };
        poner();
        const cambio = (e) => {
          if (e.target === anio && !mes.value) return; // eligió el año primero: falta el mes
          if (!mes.value) anio.value = ""; // «Sin fecha»
          else if (!anio.value) {
            // Solo el mes: el próximo con ese número (en diciembre, «Mar» es marzo del año que viene)
            const hoy = EU.hoyISO();
            anio.value = String(Number(mes.value) >= Number(hoy.slice(5, 7)) ? Number(hoy.slice(0, 4)) : Number(hoy.slice(0, 4)) + 1);
          }
          marcar("");
          cambiarFilaStock(f.clave, { vence: mes.value && anio.value ? K.finDeMes(anio.value, mes.value) : null }, null)
            .then((r) => { marcar(r ? "ok" : ""); if (!r) pintarExtra(); pintarEstado(); })
            .catch((err) => { marcar("mal"); poner(); EU.aviso(err.message, true); });
        };
        mes.addEventListener("change", cambio); anio.addEventListener("change", cambio);
        partes.push(h("span", { class: "stock-mini" }, h("span", {}, "Vence"), mes, anio));
      }
      const sinFila = h("span", { class: "stock-nota" }, "Primero escribe cuántas tienes");
      pintarExtra = () => {
        const hay = !!filaDeStock(f.clave);
        if (mes) { mes.disabled = anio.disabled = !hay; if (!hay) { mes.value = ""; anio.value = ""; } }
        if (diario && !hay && document.activeElement !== diario && !stockPendiente[f.clave + "|diario"]) diario.value = "";
        sinFila.hidden = hay || !mes;
      };
      extra.push(h("div", { class: "stock-extra" }, ...partes, sinFila));
      pintarExtra();
    }
    const cambio = () => { pintarEstado(); marcar(""); guardarStock(f.clave, () => inp.value, marcar); };
    inp.addEventListener("input", () => { const limpio = inp.value.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, ""); if (limpio !== inp.value) inp.value = limpio; cambio(); });
    const paso = (d) => {
      const v = inp.value.trim();
      if (v === "" && d < 0) return;
      inp.value = String(Math.max(0, (v === "" ? 0 : Number(v)) + d));
      cambio();
    };
    pintarEstado();
    const fila = h("div", { class: "stock-fila" + (f.sub ? " variante" : "") + (extra.length ? " con-extra" : "") },
      h("span", { class: "stock-nombre" }, h("b", {}, f.sub || f.nombre), estado, guardado),
      h("span", { class: "stock-ctl" },
        h("button", { class: "stock-btn", type: "button", "aria-label": "Uno menos de " + nombre, onclick: () => paso(-1) }, "−"),
        inp,
        h("button", { class: "stock-btn", type: "button", "aria-label": "Uno más de " + nombre, onclick: () => paso(1) }, "+")),
      ...extra);
    fila._buscar = String(nombre).toLowerCase();
    return fila;
  }
  // El inventario en Excel: cada producto con sus unidades de hoy, lo de cada día, el vencimiento y su valor
  function descargarInventario() {
    const P = S.P, hoy = EU.hoyISO(), moneda = (EU.pais && EU.pais.moneda) || "USD", filas = filasStock();
    const cab = ["Producto", "Presentación", "Unidades hoy"];
    if (P.stockDiario) cab.push("Cada día vuelve a");
    if (P.stockVence) cab.push("Vence");
    cab.push("Precio (" + moneda + ")", "Valor (" + moneda + ")");
    const datos = [[{ v: "Inventario · " + ((S.sitio && S.sitio.nombre) || ""), e: "titulo" }], ["Al " + EU.fecha(hoy, true) + ". Valor a precio de venta" + (P.stockVence ? " (lo vencido no se vende: vale 0)." : ".")], [], cab.map((v) => ({ v, e: "encabezado" }))];
    let total = 0;
    filas.forEach((f) => {
      const r = filaDeStock(f.clave), n = S.stock.has(f.clave) ? S.stock.get(f.clave) : null, p = precioStock(f);
      const vencido = !!(P.stockVence && r && K.vencido(r.vence, hoy));
      const fila = [f.nombre, f.sub || "", n == null ? "Sin límite" : n];
      if (P.stockDiario) fila.push(r && r.diario != null ? Number(r.diario) : "");
      if (P.stockVence) fila.push(r && r.vence ? String(r.vence).slice(5, 7) + "/" + String(r.vence).slice(0, 4) + (vencido ? " (vencido)" : "") : "");
      const valor = p != null && n != null ? (vencido ? 0 : Math.round(p * n * 100) / 100) : null;
      if (valor != null) total += valor;
      fila.push(p == null ? "" : { v: p, e: "dinero" }, valor == null ? "" : { v: valor, e: "dinero" });
      datos.push(fila);
    });
    datos.push([], [{ v: "Total", e: "negrita" }, ...cab.slice(1, -1).map(() => ""), { v: Math.round(total * 100) / 100, e: "dineroNegrita" }]);
    const nombre = "inventario-" + ((S.sitio && S.sitio.slug) || "tienda") + "-" + hoy + ".xlsx";
    EU.entregarArchivo(EU.xlsx([{ nombre: "Inventario", filas: datos, anchos: [34, 18, 13, ...(P.stockDiario ? [16] : []), ...(P.stockVence ? [16] : []), 13, 14] }]), nombre)
      .catch((err) => EU.aviso(err.message, true));
  }
  function pintarStock() {
    const P = S.P, out = [];
    out.push(h("section", { class: "hoja" }, S.editor.campos([
      { tipo: "interruptor", ruta: "stock.descontar", etiqueta: "Descontar con cada pedido", ayuda: "Cada pedido que te envían desde tu página resta lo pedido. Si un cliente no llegó a enviar el mensaje o canceló, corrige el número aquí." },
      { tipo: "numero", ruta: "stock.aviso", etiqueta: "Mostrar «Quedan 3» desde", min: 0, max: 999, sufijo: "unidades", ayuda: "Tus clientes ven cuántas quedan cuando hay esas unidades o menos. Pon 0 para no mostrarlo." },
      ...(P.stockVence ? [{ tipo: "numero", ruta: "stock.avisoVence", etiqueta: "Avisarme antes de que venza", min: 0, max: 365, sufijo: "días", ayuda: "En «Hoy» ves lo que vence en esos días, a tiempo para venderlo primero o devolverlo. Lo vencido no se vende en tu página: sale agotado." }] : []),
    ]), h("p", { class: "ayuda" }, P.stockVence ? "Estos ajustes se guardan con «Guardar». Las cantidades y las fechas de abajo se guardan solas." : "Estos dos ajustes se guardan con «Guardar». Las cantidades de abajo se guardan solas.")));
    if (S.stockError) out.push(h("p", { class: "banda rojo" }, "No pudimos cargar tu stock. " + S.stockError));
    if (!S.stock) { out.push(h("section", { class: "hoja" }, h("p", { class: "suave" }, h("span", { class: "punto-carga" }), "Cargando tu stock"))); return out; }
    const filas = filasStock(), hoy = EU.hoyISO();
    const contados = filas.filter((f) => S.stock.has(f.clave));
    const vencidoHoy = (f) => !!P.stockVence && K.vencido((filaDeStock(f.clave) || {}).vence, hoy);
    const vencidos = contados.filter((f) => S.stock.get(f.clave) > 0 && vencidoHoy(f)).length;
    // Valor a precio de venta: lo vencido ya no se puede vender, así que no suma
    let valor = 0, conPrecio = 0;
    contados.forEach((f) => { const p = precioStock(f), n = S.stock.get(f.clave); if (p != null && n > 0 && !vencidoHoy(f)) { valor += p * n; conPrecio++; } });
    const ayuda = ["Escribe cuántas unidades tienes. Lo que dejes en blanco no tiene límite. En 0 sale agotado en tu página, aunque no lo marques en «Hoy»."];
    if (P.stockDiario) ayuda.push("«Cada día vuelve a»: para lo que haces todos los días. Al empezar el día la cantidad vuelve sola a ese número; lo que cambies hoy vale solo por hoy.");
    if (P.stockVence) ayuda.push("«Vence»: el mes del lote que vence primero. Al pasar esa fecha sale agotado en tu página.");
    out.push(h("section", { class: "hoja stock-resumen" },
      h("p", {}, contados.length ? [contados.length === 1 ? "Llevas la cuenta de 1 producto" : "Llevas la cuenta de " + contados.length + " productos",
        contados.filter((f) => S.stock.get(f.clave) <= 0).length + " agotados", vencidos ? (vencidos === 1 ? "1 vencido" : vencidos + " vencidos") : ""].filter(Boolean).join(" · ") : "Todavía no llevas la cuenta de ningún producto."),
      conPrecio ? h("p", { class: "stock-valor" }, "Valor del inventario: " + EU.usd(valor), h("span", { class: "ayuda" }, vencidos ? " · a precio de venta, sin lo vencido" : " · a precio de venta")) : null,
      ...ayuda.map((t) => h("p", { class: "ayuda" }, t)),
      contados.length ? h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: descargarInventario }, "Descargar inventario (Excel)")) : null));
    listasStock().forEach((def) => {
      const deLista = filas.filter((f) => f.def === def);
      if (!deLista.length) return;
      const cont = h("div", { class: "stock-lista" });
      let ultimo = null;
      deLista.forEach((f) => {
        if (f.sub && ultimo !== f.it) { cont.append(h("div", { class: "stock-grupo" }, f.nombre)); ultimo = f.it; }
        if (!f.sub) ultimo = null;
        cont.append(filaStock(f));
      });
      const buscar = deLista.length > 12 ? h("input", { class: "entrada", type: "search", placeholder: "Buscar por nombre", "aria-label": "Buscar en " + def.titulo }) : null;
      if (buscar) buscar.addEventListener("input", () => {
        const q = buscar.value.trim().toLowerCase();
        cont.querySelectorAll(".stock-fila").forEach((x) => { x.hidden = q && !x._buscar.includes(q); });
        cont.querySelectorAll(".stock-grupo").forEach((g) => { let n = g.nextElementSibling, alguna = false; while (n && n.classList.contains("variante")) { if (!n.hidden) alguna = true; n = n.nextElementSibling; } g.hidden = !alguna; });
      });
      out.push(h("section", { class: "hoja" }, h("div", { class: "hoja-cab" }, h("h2", {}, def.titulo)), buscar, cont));
    });
    if (!filas.length) out.push(h("section", { class: "hoja vacio-pedidos" }, h("p", { class: "suave" }, "Agrega productos a tu catálogo y aquí podrás poner cuántos tienes.")));
    return out;
  }
  function resumenStockHoy() {
    if (!listasStock().length || !S.stock || !S.stock.size) return null;
    const umbral = umbralStock();
    const bajos = filasStock().filter((f) => S.stock.has(f.clave) && S.stock.get(f.clave) <= Math.max(0, umbral)).sort((a, b) => S.stock.get(a.clave) - S.stock.get(b.clave));
    if (!bajos.length) return null;
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-fila" }, h("h2", {}, "Stock bajo"), h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => irA("stock") }, "Ver el stock")),
      h("ul", { class: "agenda-mini" }, bajos.slice(0, 6).map((f) => {
        const n = S.stock.get(f.clave);
        return h("li", {}, h("span", { class: "agenda-mini-txt" }, h("span", { "data-no-traducir": "" }, f.nombre + (f.sub ? " · " + f.sub : ""))), h("span", {}),
          h("span", { class: "chip-estado " + (n <= 0 ? "rojo" : "ambar") }, n <= 0 ? "Agotado" : n === 1 ? "Queda 1" : "Quedan " + n));
      })),
      bajos.length > 6 ? h("p", { class: "ayuda" }, "Y " + (bajos.length - 6) + " más.") : null);
  }
  // Farmacia: lo vencido (que todavía tiene unidades) y lo que vence en los próximos días
  function resumenVencimientosHoy() {
    if (!S.P || !S.P.stockVence || !S.stock || !S.stock.size) return null;
    const lista = filasStock().map((f) => ({ f, ven: S.stock.get(f.clave) > 0 ? estadoVence(f.clave) : null })).filter((x) => x.ven).sort((a, b) => a.ven.dias - b.ven.dias);
    if (!lista.length) return null;
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-fila" }, h("h2", {}, "Por vencer"), h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => irA("stock") }, "Ver el stock")),
      h("ul", { class: "agenda-mini" }, lista.slice(0, 6).map(({ f, ven }) =>
        h("li", {}, h("span", { class: "agenda-mini-txt" }, h("span", { "data-no-traducir": "" }, f.nombre + (f.sub ? " · " + f.sub : ""))), h("span", {}),
          h("span", { class: "chip-estado " + ven.tono }, ven.txt)))),
      lista.length > 6 ? h("p", { class: "ayuda" }, "Y " + (lista.length - 6) + " más.") : null,
      lista.some((x) => x.ven.dias < 0) ? h("p", { class: "ayuda" }, "Lo vencido no se vende en tu página: sale agotado. Sácalo del estante y pon en 0 lo que ya no tienes.") : null);
  }

  /* ---------- Primeros pasos ----------
     Lista arriba de Hoy con lo que necesita una página para empezar a recibir pedidos. Cada paso se
     marca solo al completarlo (con lo que el dueño tiene en el panel, guardado o no) y lleva directo al
     campo. Los que no se pueden saber solos (horario, logo…) tienen «Lo dejo así». Lo que ya revisó,
     si compartió su enlace y si ocultó la lista se recuerda en este teléfono. */
  const clavePasos = () => "eu:pasos:" + S.sitio.id;
  const leerPasos = () => { try { return JSON.parse(localStorage.getItem(clavePasos()) || "{}") || {}; } catch (_) { return {}; } };
  const ponerPasos = (cambio) => { try { localStorage.setItem(clavePasos(), JSON.stringify(Object.assign(leerPasos(), cambio))); } catch (_) { /* sin almacenamiento */ } };
  function marcarCompartido() { if (S.sitio) ponerPasos({ compartido: true }); }
  // Lleva a una sección y deja a la vista el campo con esa etiqueta
  function irAlCampo(seccion, etiqueta) {
    irA(seccion);
    if (!etiqueta) return;
    setTimeout(() => {
      const buscado = (EU.t ? EU.t(etiqueta) : etiqueta).toLowerCase();
      const campo = [...document.querySelectorAll(".pnl-editor .campo")].find((c) => {
        const e = c.querySelector(":scope > label, :scope > .etq, legend, .hoja-fila .etq");
        return e && e.textContent.toLowerCase().includes(buscado);
      });
      if (!campo) return;
      campo.scrollIntoView({ block: "center", behavior: EU.reducido ? "auto" : "smooth" });
      campo.classList.add("resaltado");
      setTimeout(() => campo.classList.remove("resaltado"), 2400);
      const control = campo.querySelector("input:not([type=file]):not([type=checkbox]), select, textarea, .acciones button, button");
      if (control) control.focus({ preventScroll: true });
    }, 120);
  }
  function pasosPagina() {
    // Se compara con los ejemplos de la plantilla tal como llegan al país del negocio (precios en su moneda)
    const P = S.P, b = S.borrador, d = K.defaultsDelPais(P, P.defaults || K.contenidoBase, EU.pais) || {}, TX = P.textosPanel || {};
    const pagosEjemplo = K.pagosDe(EU.pais).filter((m) => m.datos.length).slice(0, 2)
      .map((m) => (/^Transferencia/.test(m.nombre) ? "t" + m.nombre.slice(1) : m.nombre)).join(", ");
    const ob = (o, r) => EU.obtener(o, r);
    const n = b.negocio || {}, dn = d.negocio || {};
    // Lo esencial de una lista (nombres y precios), para saber si cambió los ejemplos de la plantilla
    const listas = [];
    const primera = (P.secciones || []).find((s) => (s.campos || []).some((c) => c.tipo === "lista" && c.ruta));
    (primera ? primera.campos : []).forEach((c) => { if (c.tipo === "lista" && c.ruta) listas.push(c.ruta); });
    const firma = (o) => JSON.stringify(listas.map((r) => (ob(o, r) || []).map((x) => [String((x && x.nombre) || "").trim(), Number(x && x.precio) || 0])));
    const pagosLlenos = (b.pagos || []).some((m) => (m.datos || []).some((x) => Array.isArray(x) && String(x[1] || "").trim()));
    const nombresPagos = (o) => JSON.stringify((o.pagos || []).map((m) => String(m.nombre || "").trim()));
    const v = leerPasos(), vistos = v.vistos || [];
    const wa = EU.soloNumeros(n.whatsapp);
    return [
      { id: "whatsapp", importante: true, hecho: wa.length >= 10, titulo: "Pon tu WhatsApp",
        texto: "Ahí te llegan " + (TX.pedidos ? "las solicitudes" : "los pedidos") + " de tu página. Sin tu número, no te llega nada.",
        boton: "Ponerlo", ir: () => irAlCampo("negocio", TX.whatsapp || "WhatsApp que recibe los pedidos") },
      { id: "catalogo", hecho: !listas.length || firma(b) !== firma(d) || vistos.includes("catalogo"), manual: true,
        titulo: TX.pasoCatalogo || "Pon tus productos y precios", texto: "Cambia los ejemplos de la plantilla por lo tuyo.",
        boton: "Ir a " + (primera ? primera.titulo : "mi menú"), ir: () => irA(primera ? primera.id : "hoy") },
      { id: "logo", hecho: !!EU.url(n.logo) || vistos.includes("logo"), manual: true, titulo: "Sube tu logo",
        texto: "Sale arriba en tu página y cuando compartes tu enlace por WhatsApp.", boton: "Subirlo", ir: () => irAlCampo("negocio", "Logo") },
      { id: "pagos", hecho: pagosLlenos || nombresPagos(b) !== nombresPagos(d) || vistos.includes("pagos"), manual: true, titulo: "Pon tus formas de pago",
        texto: "Tus datos de " + (EU.pais.bcv ? "Pago Móvil, Zelle" : pagosEjemplo) + " o lo que aceptes, para que tus clientes te paguen sin preguntarte.", boton: "Ponerlas", ir: () => irA("pedidos") },
      { id: "horario", hecho: JSON.stringify(n.horario || {}) !== JSON.stringify(dn.horario || {}) || (String(n.direccion || "").trim() && n.direccion !== dn.direccion) || vistos.includes("horario"), manual: true,
        titulo: "Revisa tu horario y dirección", texto: "Así tus clientes saben cuándo atiendes y cómo llegar.", boton: "Revisarlos", ir: () => irAlCampo("negocio", "Días y horas de atención") },
      { id: "codigo", hecho: S.codigoCreado !== null, titulo: "Guarda tu código para recuperar la contraseña",
        texto: "Si algún día olvidas tu contraseña, con este código la cambias tú mismo.", boton: "Crear mi código", ir: crearCodigo },
      { id: "compartir", hecho: !!v.compartido, titulo: "Comparte tu enlace",
        texto: deReservas(S.P) ? "Ponlo en la biografía de tu Instagram y en tus estados de WhatsApp. Ahí empiezan a llegar las reservas." : "Ponlo en la biografía de tu Instagram y en tus estados de WhatsApp. Ahí empiezan a llegar los pedidos.", boton: "Compartirlo", ir: () => irA("compartir") },
    ].filter((x) => x.id !== "codigo" || !esSonrisas());
  }
  // Las plantillas de citas, viajes y alquiler reciben reservas, no pedidos
  function deReservas(P) { return !!P.agenda || (P.textosPanel || {}).pedidos === "Mis reservas"; }
  function primerosPasos() {
    const pasos = pasosPagina(), v = leerPasos();
    const hechos = pasos.filter((p) => p.hecho).length, total = pasos.length;
    const out = [];
    const sinWa = pasos.find((p) => p.id === "whatsapp" && !p.hecho);
    // Sin WhatsApp no llega nada: este aviso sale aunque haya ocultado la lista
    if (sinWa && v.oculto) out.push(h("p", { class: "banda rojo" }, deReservas(S.P) ? "Tu página no tiene WhatsApp: las reservas no te llegan. " : "Tu página no tiene WhatsApp: los pedidos no te llegan. ",
      h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: sinWa.ir }, "Ponerlo ahora")));
    if (v.oculto) return out;
    const ocultar = () => { ponerPasos({ oculto: true }); pintarSeccion(); };
    if (hechos === total) {
      out.push(h("section", { class: "hoja pasos pasos-listo" },
        h("div", { class: "pasos-cab" }, h("span", { class: "pasos-fiesta", "aria-hidden": "true" }, "🎉"),
          h("div", { class: "hoja-cab" }, h("h2", {}, "¡Tu página está lista!"), h("p", {}, "Ya tienes todo para recibir " + ((S.P.textosPanel || {}).pedidos ? "solicitudes" : "pedidos") + ". Sigue compartiendo tu enlace para que te encuentren."))),
        h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: ocultar }, "Ocultar"))));
      return out;
    }
    const barra = h("div", { class: "pasos-barra", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": String(hechos), "aria-label": "Primeros pasos" },
      h("span", { style: "width:" + Math.round((hechos / total) * 100) + "%" }));
    const siguiente = pasos.find((p) => !p.hecho);
    out.push(h("section", { class: "hoja pasos" },
      h("div", { class: "hoja-fila" }, h("div", { class: "hoja-cab" }, h("h2", {}, "Primeros pasos"), h("p", {}, hechos + " de " + total + " listos")),
        h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: ocultar }, "Ocultar")),
      barra,
      h("div", { class: "pasos-guia" }, h("p", {}, "¿Prefieres ir paso a paso? Te llevamos por todo: tu negocio, lo que vendes, tus colores y tus pagos."),
        h("button", { class: "btn btn-chico", type: "button", onclick: () => abrirGuia(v.guiaPaso || 0) }, v.guiaPaso ? "Seguir armando mi página" : "Armar mi página paso a paso")),
      h("ol", { class: "pasos-lista" }, pasos.map((p, i) => h("li", { class: "paso" + (p.hecho ? " hecho" : "") + (p === siguiente ? " siguiente" : "") + (p.importante && !p.hecho ? " importante" : "") },
        h("span", { class: "paso-marca", "aria-hidden": "true" }, p.hecho ? "✓" : String(i + 1)),
        h("div", { class: "paso-txt" },
          h("b", {}, p.titulo, p.hecho ? h("span", { class: "sr" }, " (listo)") : null),
          !p.hecho ? h("span", {}, p.texto) : null,
          !p.hecho ? h("div", { class: "acciones" },
            h("button", { class: "btn btn-chico" + (p === siguiente ? "" : " btn-sec"), type: "button", onclick: p.ir }, p.boton),
            p.manual ? h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { ponerPasos({ vistos: (leerPasos().vistos || []).concat(p.id) }); pintarSeccion(); } }, "Lo dejo así") : null) : null)))),
      sucio() ? h("p", { class: "ayuda" }, "Tienes cambios sin guardar: toca «Guardar» para que tus clientes los vean.") : null));
    return out;
  }

  /* ---------- Productos de ejemplo ----------
     Una página nueva trae los productos de muestra de su plantilla. Cuando el dueño agrega el primero suyo
     (o cambia uno de los de muestra), se le ofrece quitar de una vez los que siguen tal cual vinieron. Solo se
     quitan esos: lo que agregó o cambió no se toca, y una categoría de muestra se queda si un producto suyo
     está en ella. Se puede deshacer, y nada sale en la página hasta que toca Guardar. */
  const plural = (p) => (/ión$/.test(p) ? p.replace(/ión$/, "iones") : /[aeiouáéíóú]$/i.test(p) ? p + "s" : p + "es");
  const cuantos = (n, item) => n + " " + (n === 1 ? item : plural(item));
  // Para comparar con la muestra: sin lo vacío (lo que el editor pone al abrir un elemento) y las fotos de la
  // plantilla sin su formato (las muestras pasaron de .jpg a .webp y siguen siendo las mismas)
  function limpio(v) {
    if (Array.isArray(v)) { const a = v.map(limpio).filter((x) => x !== undefined); return a.length ? a : undefined; }
    if (v && typeof v === "object") {
      const o = {};
      Object.keys(v).sort().forEach((k) => { const x = limpio(v[k]); if (x !== undefined) o[k] = x; });
      return Object.keys(o).length ? o : undefined;
    }
    if (v === "" || v == null || v === false || v === 0) return undefined;
    if (typeof v === "string") { const t = v.trim(); return !t ? undefined : /^\/(t|img)\//.test(t) ? t.replace(/\.(jpe?g|png|webp|avif)$/i, "") : t; }
    return v;
  }
  // Lo que el dueño puede cambiar de un elemento: las claves de los campos de la lista (y de sus partes plegables)
  function clavesDe(campos, out) {
    (campos || []).forEach((c) => {
      if (!c) return;
      if (c.clave != null) out.add(String(c.clave));
      else if (Array.isArray(c.campos)) clavesDe(c.campos, out);
    });
    return out;
  }
  const huella = (x, claves) => JSON.stringify(limpio([...claves].sort().map((k) => [k, EU.obtener(x, k)])) || null);
  function fabrica() {
    if (!S.fabrica || S.fabrica.pais !== EU.pais.id || S.fabrica.P !== S.P) S.fabrica = { pais: EU.pais.id, P: S.P, d: K.defaultsDelPais(S.P, S.P.defaults || K.contenidoBase, EU.pais) || {} };
    return S.fabrica.d;
  }
  // La sección donde está lo que vende (la del Asistente IA, o la primera con una lista)
  function seccionProductos() {
    const la = EU.listasAsistente ? EU.listasAsistente(S.P) : [];
    if (la[0]) return la[0].seccion;
    const s = (S.P.secciones || []).find((x) => (x.campos || []).some((c) => c && c.tipo === "lista" && c.ruta));
    return s ? s.id : null;
  }
  // Las listas donde se buscan muestras: las de esa sección y las del asistente (en la arepera, también las bebidas)
  function listasEjemplo() {
    const la = EU.listasAsistente ? EU.listasAsistente(S.P) : [];
    if (!la.length) return [];
    const sec = (S.P.secciones || []).find((s) => s.id === la[0].seccion);
    const defs = [];
    ((sec && sec.campos) || []).forEach((c) => { if (c && c.tipo === "lista" && c.ruta) defs.push(c); });
    la.forEach((l) => { if (!defs.some((d) => d.ruta === l.def.ruta)) defs.push(l.def); });
    return defs.map((def) => ({ def, principal: la.some((l) => l.def.ruta === def.ruta) }));
  }
  function ejemplos() {
    const listas = listasEjemplo();
    if (!listas.length || !S.borrador) return null;
    const d = fabrica();
    const info = listas.map(({ def, principal }) => {
      const claves = clavesDe(def.campos, new Set());
      const muestra = new Map();
      (EU.obtener(d, def.ruta) || []).forEach((x) => { if (x && x.id != null) muestra.set(String(x.id), huella(x, claves)); });
      const items = (EU.obtener(S.borrador, def.ruta) || []).filter((x) => x && typeof x === "object");
      const ejemplo = new Set(items.filter((x) => x.id != null && muestra.get(String(x.id)) === huella(x, claves)));
      return { def, principal, items, ejemplo, tuyos: items.filter((x) => !ejemplo.has(x)).length };
    });
    // Se queda la muestra que usa algo que se queda (la categoría de un producto suyo), hasta que no cambie nada
    const quitar = new Set();
    info.forEach((l) => l.ejemplo.forEach((x) => quitar.add(x)));
    const textos = (v, out) => {
      if (typeof v === "string" || typeof v === "number") out.add(String(v));
      else if (Array.isArray(v)) v.forEach((x) => textos(x, out));
      else if (v && typeof v === "object") Object.keys(v).forEach((k) => { if (k !== "id") textos(v[k], out); });
      return out;
    };
    for (let otra = true; otra;) {
      otra = false;
      const usados = new Set();
      info.forEach((l) => l.items.forEach((x) => { if (!quitar.has(x)) textos(x, usados); }));
      quitar.forEach((x) => { if (usados.has(String(x.id))) { quitar.delete(x); otra = true; } });
    }
    const out = info.map((l) => {
      let q = l.items.filter((x) => quitar.has(x));
      if (l.def.minimo && l.items.length - q.length < l.def.minimo) q = [];
      return Object.assign(l, { quitar: q });
    });
    const prin = out.filter((l) => l.principal);
    return {
      listas: out,
      queda: describir(prin),
      item: (prin[0] && prin[0].def.item) || "producto",
      tuyos: prin.reduce((a, l) => a + l.tuyos, 0),
      quedan: prin.reduce((a, l) => a + l.quitar.length, 0),
      total: out.reduce((a, l) => a + l.quitar.length, 0),
    };
  }
  // «20 rellenos y 12 bebidas»: lo que se quitaría, nombrando cada lista (primero lo que vende)
  function describir(listas) {
    const partes = listas.filter((l) => l.quitar.length).sort((a, b) => b.principal - a.principal).map((l) => cuantos(l.quitar.length, l.def.item || "elemento"));
    return partes.length > 1 ? partes.slice(0, -1).join(", ") + " y " + partes[partes.length - 1] : partes[0] || "";
  }
  function quitarEjemplos() {
    const e = ejemplos();
    if (!e || !e.total) return;
    const deshacer = [], texto = "Quitamos " + describir(e.listas) + " de ejemplo.";
    e.listas.forEach((l) => {
      if (!l.quitar.length) return;
      const a = EU.obtener(S.borrador, l.def.ruta) || [], fuera = new Set(l.quitar);
      deshacer.push({ ruta: l.def.ruta, quitados: a.map((x, i) => ({ i, x })).filter((q) => fuera.has(q.x)) });
      EU.poner(S.borrador, l.def.ruta, a.filter((x) => !fuera.has(x)));
    });
    S.quitados = { deshacer, texto };
    pintarSeccion();
    alCambiar({ ruta: "catalogo" });
    if (S.ultimaCaja) S.ultimaCaja.scrollIntoView({ block: "nearest", behavior: EU.reducido ? "auto" : "smooth" });
  }
  function deshacerEjemplos() {
    if (!S.quitados) return;
    S.quitados.deshacer.forEach(({ ruta, quitados }) => {
      const a = (EU.obtener(S.borrador, ruta) || []).slice();
      quitados.forEach(({ i, x }) => { if (!a.some((y) => y && y.id === x.id)) a.splice(Math.min(i, a.length), 0, x); });
      EU.poner(S.borrador, ruta, a);
    });
    S.quitados = null;
    pintarSeccion();
    alCambiar({ ruta: "catalogo" });
    EU.aviso("Volvieron los ejemplos de la plantilla.");
  }
  /* La caja arriba de lo que vende (en su sección y en la guía). Cambia sola mientras el dueño agrega o
     edita: alCambiar la vuelve a pintar. */
  function cajaEjemplos(enGuia) {
    const el = h("div", { class: "ejemplos", "aria-live": "polite" });
    S.cajaEjemplos = { el, enGuia };
    pintarEjemplos();
    return el;
  }
  function pintarEjemplos() {
    const c = S.cajaEjemplos;
    if (!c || !c.el) return;
    const el = c.el, e = ejemplos();
    S.ultimaCaja = el;
    let cont = null;
    if (S.quitados) {
      cont = h("div", { class: "banda verde ejemplos-banda" },
        h("p", {}, S.quitados.texto + (sucio() ? " Toca «Guardar» para que tu página quede solo con lo tuyo." : "")),
        h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: deshacerEjemplos }, "Deshacer")));
    } else if (e && e.quedan && e.tuyos && !leerPasos().ejemplosLuego) {
      cont = h("section", { class: "hoja ejemplos-oferta" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "¿Quitamos los ejemplos de la plantilla?"),
          h("p", {}, "Ya agregaste lo tuyo, pero tu página todavía muestra " + e.queda + " de ejemplo. Quitamos solo esos: lo que agregaste o cambiaste no se toca.")),
        h("div", { class: "acciones" },
          h("button", { class: "btn", type: "button", onclick: quitarEjemplos }, "Sí, quitarlos"),
          h("button", { class: "btn btn-plano", type: "button", onclick: () => { ponerPasos({ ejemplosLuego: true }); pintarEjemplos(); } }, "Todavía no")));
    } else if (e && e.quedan && e.tuyos) {
      cont = h("p", { class: "banda azul ejemplos-banda" }, "Tu página todavía muestra " + e.queda + " de ejemplo. ",
        h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: quitarEjemplos }, "Quitarlos"));
    } else if (e && e.quedan && c.enGuia) {
      cont = h("p", { class: "banda azul ejemplos-banda guia-nota" }, "Lo que ves abajo son ejemplos de la plantilla. Agrega lo tuyo y, cuando tengas el primero, te ofrecemos quitar los ejemplos de una vez.");
    }
    el.replaceChildren(...(cont ? [cont] : []));
    el.hidden = !cont;
    // La primera vez que sale la pregunta (al agregar su primer producto, más abajo en la lista), se trae a la vista
    const oferta = !!(cont && cont.classList.contains("ejemplos-oferta"));
    if (oferta && !S.ofertaVista && el.isConnected) {
      S.ofertaVista = true;
      el.scrollIntoView({ block: "center", behavior: EU.reducido ? "auto" : "smooth" });
    }
  }

  /* ---------- Guía para armar la página ----------
     Paso a paso, como en una libreta: tu negocio, lo que vendes, tus colores, cómo te pagan y listo para
     compartir. Cada paso trae solo sus campos; «Guardar y seguir» guarda y pasa al siguiente. Se abre sola
     después del registro (y una vez en las páginas nuevas); también desde «Primeros pasos» en Hoy. */
  function pasosGuia() {
    const prod = seccionProductos();
    const sp = prod && secciones().find((s) => s.id === prod);
    const la = EU.listasAsistente ? EU.listasAsistente(S.P) : [];
    const item = (la[0] && la[0].def.item) || (S.P.agenda ? "servicio" : "producto");
    const tituloProd = sp && /^(Tu |Lo que)/.test(sp.titulo) ? sp.titulo : "Tus " + plural(item);
    const TX = S.P.textosPanel || {};
    return [
      { id: "negocio", corto: "Negocio", titulo: "Tu negocio", intro: "Así te reconocen tus clientes. El nombre y el logo salen arriba en tu página y cuando compartes tu enlace." },
      sp ? { id: "productos", corto: S.P.agenda ? "Servicios" : /^Tu /.test(sp.titulo) ? "Producto" : "Productos", titulo: tituloProd, seccion: sp,
        intro: "Cambia los ejemplos por lo que " + (S.P.agenda ? "ofreces" : "vendes") + ", con tus precios y tus fotos. Toca uno para editarlo." } : null,
      { id: "colores", corto: "Colores", titulo: "Tus colores", intro: "Elige un tema o pon los colores de tu marca. Lo ves en tu página al momento." },
      { id: "pagos", corto: "Pagos", titulo: "Cómo te pagan", intro: "Tus datos de pago le salen a tu cliente con un botón para copiarlos. Así te paga sin preguntarte." },
      { id: "lista", corto: "¡Lista!", titulo: "¡Tu página está lista!", intro: "Comparte tu enlace: ahí empiezan a llegar " + (TX.pedidos ? "las solicitudes" : "los pedidos") + "." },
    ].filter(Boolean);
  }
  function abrirGuia(paso) {
    S.guia = { paso: Math.max(0, paso || 0) };
    S.guiaVolver = null;
    S.seccion = "guia";
    ponerPasos({ guia: true });
    pintarSeccion();
    scrollTo({ top: 0, behavior: "auto" });
  }
  function salirGuia(a) {
    document.body.classList.remove("en-guia");
    irA(a || "hoy");
  }
  // Sale de la guía a otra sección (el asistente, más opciones) con un aviso para volver al mismo paso
  function guiaHacia(id) { S.guiaVolver = S.guia ? S.guia.paso : 0; salirGuia(id); }
  function irPasoGuia(i) {
    const n = pasosGuia().length;
    S.guia.paso = Math.min(n - 1, Math.max(0, i));
    ponerPasos({ guiaPaso: S.guia.paso });
    pintarSeccion();
    scrollTo({ top: 0, behavior: EU.reducido ? "auto" : "smooth" });
    const t = refs.editor.querySelector(".pnl-titulo h1");
    if (t) { t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); }
  }
  // Los campos de una sección que ya arma el panel, por su ruta (así salen con la misma etiqueta y ayuda)
  function camposDe(id, rutas) {
    const s = secciones().find((x) => x.id === id);
    const todos = [];
    ((s && s.hojas) || []).forEach((hj) => (hj.campos || []).forEach((c) => todos.push(c)));
    return rutas.map((r) => todos.find((c) => c.ruta === r)).filter(Boolean);
  }
  function hojaDe(id, titulo) {
    const s = secciones().find((x) => x.id === id);
    return ((s && s.hojas) || []).find((hj) => hj.titulo === titulo) || null;
  }
  const hojaCampos = (titulo, campos, ayuda) => (campos && campos.length ? h("section", { class: "hoja" },
    titulo ? h("div", { class: "hoja-cab" }, h("h2", {}, titulo), ayuda ? h("p", {}, ayuda) : null) : null,
    S.editor.campos(campos)) : null);
  function pintarGuia() {
    const pasos = pasosGuia();
    if (S.guia.paso >= pasos.length) S.guia.paso = pasos.length - 1;
    const i = S.guia.paso, p = pasos[i], ultimo = i === pasos.length - 1;
    const limpioAntes = !sucio();
    document.body.classList.add("en-guia");
    const listos = estadoGuia();
    const cont = [];
    cont.push(h("div", { class: "guia-cab" },
      h("p", { class: "guia-nombre" }, "Arma tu página"),
      h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => salirGuia("hoy") }, "Salir de la guía")));
    cont.push(h("ol", { class: "guia-pasos", style: "--n:" + pasos.length, "aria-label": "Pasos para armar tu página" }, pasos.map((x, j) => {
      const hecho = j !== i && !!listos[x.id];
      return h("li", { class: j === i ? "actual" : hecho ? "hecho" : j < i ? "visto" : "" },
        h("button", { type: "button", "aria-current": j === i ? "step" : null, onclick: () => irPasoGuia(j) },
          h("span", { class: "guia-num", "aria-hidden": "true" }, hecho ? "✓" : String(j + 1)),
          h("span", { class: "guia-corto" }, x.corto),
          hecho ? h("span", { class: "sr" }, " (listo)") : null));
    })));
    const listo = p.id === "lista" ? pasoListo(pasos) : null;
    const titulo = listo ? (listo.faltan ? "Casi lista" : "¡Tu página está lista!") : p.titulo;
    const intro = listo ? (listo.faltan ? "Tu página ya funciona. Completa lo que falta y comparte tu enlace." : p.intro) : p.intro;
    cont.push(h("div", { class: "pnl-titulo" }, h("p", { class: "guia-de" }, "Paso " + (i + 1) + " de " + pasos.length), h("h1", {}, titulo), h("p", {}, intro)));
    if (S.respaldo) cont.push(bandaRespaldo());
    if (p.id === "negocio") {
      cont.push(hojaCampos(null, camposDe("negocio", ["$nombre", "negocio.eslogan", "negocio.logo"])));
      cont.push(hojaCampos("Tu WhatsApp", camposDe("negocio", ["negocio.whatsapp"]), "Ahí te llegan " + ((S.P.textosPanel || {}).pedidos ? "las solicitudes" : "los pedidos") + " de tu página."));
    } else if (p.id === "productos") {
      const la = EU.listasAsistente ? EU.listasAsistente(S.P) : [];
      const conIA = la.length && secciones().some((s) => s.id === "asistente");
      const ej = ejemplos();
      // Antes de su primer producto: dos caminos, con la foto recomendada (más rápido) y a mano siempre a la mano
      const elegir = conIA && !(ej && ej.tuyos) && !leerPasos().cargaManual;
      if (elegir) cont.push(eleccionCarga());
      cont.push(cajaEjemplos(true));
      if (conIA && !elegir) {
        cont.push(h("div", { class: "guia-ia" },
          h("p", {}, "¿Tienes tu menú, catálogo o lista de precios en foto? El Asistente IA lo lee y agrega todo por ti."),
          h("div", { class: "acciones" }, h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => guiaHacia("asistente") }, "Usar el Asistente IA"))));
      }
      p.seccion.hojas.forEach((hj) => cont.push(hojaCampos(hj.titulo, hj.campos, hj.ayuda)));
    } else if (p.id === "colores") {
      const col = hojaDe("apariencia", "Colores");
      cont.push(hojaCampos(null, ((col && col.campos) || []).filter((c) => ["temas", "grupo", "fuentes"].includes(c.tipo))));
      const portada = hojaDe("apariencia", "Fotos de portada");
      if (portada) cont.push(hojaCampos("Fotos de portada", portada.campos));
      cont.push(h("p", { class: "ayuda guia-mas" }, "Animaciones, mascota y más opciones: ",
        h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => guiaHacia("apariencia") }, "Ver toda la apariencia")));
    } else if (p.id === "pagos") {
      if (!S.P.sinTipos) cont.push(hojaCampos("Cómo te piden", camposDe("pedidos", ["pedidos.tipos", "pedidos.delivery"])));
      cont.push(hojaCampos(null, camposDe("pedidos", ["pagos"])));
      if (!S.P.sinTipos) cont.push(h("p", { class: "ayuda guia-mas" }, "Delivery según la distancia y envíos a todo el país: ",
        h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => guiaHacia("pedidos") }, "Ver entregas y pagos")));
    } else cont.push(...listo.nodos);
    // Al abrir sus campos, el editor llena lo vacío (una lista sin fotos queda en []): eso no es un cambio del dueño
    if (limpioAntes && sucio()) { S.guardado = firma(); pintarBarra(); }
    const seguir = ultimo ? null : h("button", { class: "btn guia-seguir", type: "button" });
    if (seguir) {
      const rotular = () => { seguir.textContent = sucio() ? "Guardar y seguir" : "Seguir"; };
      rotular();
      S.rotularSeguir = rotular;
      seguir.addEventListener("click", async () => {
        if (p.id === "negocio" && !String(S.nombre || "").trim()) { irAlCampoGuia("Nombre del negocio"); EU.aviso("Escribe el nombre de tu negocio.", true); return; }
        if (sucio() && S.tarjeta) { seguir.disabled = true; await S.tarjeta; seguir.disabled = false; } // era solo la tarjeta que se guarda sola
        if (sucio()) {
          seguir.disabled = true; seguir.textContent = "Guardando";
          await guardar();
          seguir.disabled = false; rotular();
          if (sucio()) return; // no se pudo guardar: se queda en este paso
        }
        irPasoGuia(i + 1);
      });
    } else S.rotularSeguir = null;
    cont.push(h("div", { class: "guia-pie" },
      i > 0 ? h("button", { class: "btn btn-sec", type: "button", onclick: () => irPasoGuia(i - 1) }, "Atrás") : h("span"),
      seguir || h("button", { class: "btn", type: "button", onclick: () => salirGuia("hoy") }, "Ir a mi panel")));
    refs.editor.replaceChildren(...cont.filter(Boolean));
    ponerMini();
  }
  // Paso 2 de la guía: ¿con una foto (el Asistente IA lo lee) o a mano? La foto es solo una recomendación.
  function eleccionCarga() {
    const aMano = () => {
      ponerPasos({ cargaManual: true });
      pintarSeccion();
      const lista = document.querySelector('.pnl-editor .campo[data-tipo="lista"]');
      if (lista) lista.scrollIntoView({ block: "start", behavior: EU.reducido ? "auto" : "smooth" });
    };
    return h("section", { class: "hoja carga-elegir" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "¿Cómo quieres cargar lo que vendes?")),
      h("div", { class: "carga-opciones" },
        h("div", { class: "carga-op recomendada" },
          h("span", { class: "carga-sello" }, "Recomendado: más rápido"),
          h("b", {}, "📸 Con una foto"),
          h("p", {}, "Toma una foto de tu menú, catálogo o lista de precios. El Asistente IA lo lee y lo agrega por ti. Tú lo revisas antes de que salga en tu página."),
          h("button", { class: "btn", type: "button", onclick: () => guiaHacia("asistente") }, "Cargar con una foto")),
        h("div", { class: "carga-op" },
          h("b", {}, "✍️ Lo agrego yo a mano"),
          h("p", {}, "Cambia los ejemplos de abajo por lo tuyo, uno por uno, con tus precios y tus fotos."),
          h("button", { class: "btn btn-sec", type: "button", onclick: aMano }, "Agregar a mano"))));
  }
  function irAlCampoGuia(etiqueta) {
    const buscado = (EU.t ? EU.t(etiqueta) : etiqueta).toLowerCase();
    const campo = [...document.querySelectorAll(".pnl-editor .campo")].find((c) => { const e = c.querySelector(":scope > label, :scope > .etq, legend"); return e && e.textContent.toLowerCase().includes(buscado); });
    if (!campo) return;
    campo.scrollIntoView({ block: "center", behavior: EU.reducido ? "auto" : "smooth" });
    const control = campo.querySelector("input, select, textarea");
    if (control) control.focus({ preventScroll: true });
  }
  // Qué pasos ya tienen lo suyo (para la marca ✓ del paso y el resumen del final)
  function estadoGuia() {
    const pp = Object.fromEntries(pasosPagina().map((x) => [x.id, x]));
    const e = ejemplos();
    return {
      negocio: !!String(S.nombre || "").trim() && pp.whatsapp.hecho && !!EU.url((S.borrador.negocio || {}).logo),
      productos: e ? e.tuyos > 0 && !e.quedan : pp.catalogo.hecho,
      colores: JSON.stringify(S.borrador.tema || {}) !== JSON.stringify(fabrica().tema || {}) || (!!S.guia && S.guia.paso > pasosGuia().findIndex((x) => x.id === "colores")),
      pagos: pp.pagos.hecho,
    };
  }
  // El último paso: lo que tiene y lo que falta, guardar si hay cambios y compartir el enlace
  function pasoListo(pasos) {
    const pp = Object.fromEntries(pasosPagina().map((x) => [x.id, x]));
    const e = ejemplos(), n = S.borrador.negocio || {};
    const a = (id) => pasos.findIndex((x) => x.id === id);
    const item = e ? e.item : "producto";
    const filas = [
      { ok: !!String(S.nombre || "").trim() && !!EU.url(n.logo), titulo: "Nombre y logo", falta: EU.url(n.logo) ? "Falta el nombre" : "Falta tu logo", ir: () => irPasoGuia(a("negocio")) },
      { ok: pp.whatsapp.hecho, titulo: "WhatsApp para " + ((S.P.textosPanel || {}).pedidos ? "las solicitudes" : "los pedidos"), falta: "Sin tu número no te llega nada", ir: () => irPasoGuia(a("negocio")), importante: true },
      a("productos") >= 0 ? {
        ok: e ? e.tuyos > 0 && !e.quedan : pp.catalogo.hecho, titulo: pasos[a("productos")].titulo,
        listo: e && e.tuyos ? cuantos(e.tuyos, item) : "",
        falta: e && e.tuyos && e.quedan ? "Quedan " + e.queda + " de ejemplo" : "Todavía muestras los ejemplos de la plantilla",
        ir: () => irPasoGuia(a("productos")), boton: e && e.tuyos && e.quedan ? { texto: "Quitarlos", fn: quitarEjemplos } : null,
      } : null,
      { ok: pp.pagos.hecho, titulo: "Formas de pago", falta: "Pon tus datos de pago", ir: () => irPasoGuia(a("pagos")) },
      { ok: pp.horario.hecho, titulo: "Horario y dirección", falta: "Revisa cuándo atiendes y cómo llegar", ir: () => { S.guiaVolver = S.guia.paso; document.body.classList.remove("en-guia"); irAlCampo("negocio", "Días y horas de atención"); } },
    ].filter(Boolean);
    const faltan = filas.filter((f) => !f.ok).length;
    const out = [];
    out.push(h("section", { class: "hoja guia-resumen" + (faltan ? "" : " pasos-listo") },
      h("div", { class: "hoja-cab" }, h("h2", {}, faltan ? (faltan === 1 ? "Te falta 1 cosa" : "Te faltan " + faltan + " cosas") : "Tienes todo lo importante")),
      h("ul", { class: "guia-lista" }, filas.map((f) => h("li", { class: f.ok ? "hecho" : f.importante ? "importante" : "" },
        h("span", { class: "paso-marca", "aria-hidden": "true" }, f.ok ? "✓" : "!"),
        h("div", { class: "paso-txt" }, h("b", {}, f.titulo, h("span", { class: "sr" }, f.ok ? " (listo)" : " (falta)")),
          h("span", {}, f.ok ? (f.listo || "Listo") : f.falta)),
        f.ok ? h("span") : h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: f.boton ? f.boton.fn : f.ir }, f.boton ? f.boton.texto : "Arreglar"))))));
    if (S.quitados) out.push(cajaEjemplos(true));
    if (sucio()) {
      out.push(h("div", { class: "banda ambar guia-guardar" }, h("p", {}, "Tienes cambios sin guardar: tus clientes todavía no los ven."),
        h("div", { class: "acciones" }, h("button", { class: "btn btn-chico", type: "button", onclick: async () => { await guardar(); if (!sucio()) pintarSeccion(); } }, "Guardar"))));
    }
    out.push(compartirGuia());
    if (S.codigoCreado === null) {
      out.push(h("div", { class: "banda azul guia-ia" }, h("p", {}, "🔑 Crea tu código para recuperar la contraseña si algún día la olvidas."),
        h("div", { class: "acciones" }, h("button", { class: "btn btn-chico", type: "button", onclick: crearCodigo }, "Crear mi código"))));
    }
    return { faltan, nodos: out };
  }
  function compartirGuia() {
    const enlace = enlacePagina();
    const d = EU.datosTarjeta ? EU.datosTarjeta({ nombre: S.nombre, plantilla: S.P, contenido: S.borrador }) : {};
    const texto = (d.frase ? d.frase + " " : "") + ((S.P.textosPanel && S.P.textosPanel.compartir) || "Haz tu pedido aquí:") + " " + enlace;
    const copiar = h("button", { class: "btn btn-sec", type: "button" }, "Copiar enlace");
    copiar.addEventListener("click", () => { EU.copiar(enlace, copiar); marcarCompartido(); });
    const compartir = navigator.share ? h("button", { class: "btn", type: "button", onclick: () => { marcarCompartido(); navigator.share({ title: S.nombre, text: texto.replace(enlace, "").trim(), url: enlace }).catch(() => { /* lo cerró */ }); } }, "Compartir") : null;
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Comparte tu enlace"), h("p", {}, "Ponlo en la biografía de tu Instagram, en tus estados de WhatsApp y en tus publicaciones.")),
      h("p", { class: "enlace-caja" }, enlace.replace(/^https?:\/\//, "")),
      h("div", { class: "acciones" }, compartir,
        h("a", { class: "btn btn-verde", href: "https://wa.me/?text=" + encodeURIComponent(texto), target: "_blank", rel: "noopener", onclick: marcarCompartido }, "Enviar por WhatsApp"),
        copiar,
        h("a", { class: "btn btn-plano", href: enlace, target: "_blank", rel: "noopener", onclick: marcarCompartido }, "Abrir mi página")));
  }
  // En una sección normal, después de salir de la guía a ver algo: volver al mismo paso
  function bandaVolverGuia() {
    if (S.guiaVolver == null) return null;
    const n = pasosGuia().length, paso = Math.min(S.guiaVolver, n - 1);
    return h("div", { class: "banda azul guia-volver" },
      h("p", {}, "Estás armando tu página: vas en el paso " + (paso + 1) + " de " + n + "."),
      h("div", { class: "acciones" },
        h("button", { class: "btn btn-chico", type: "button", onclick: () => abrirGuia(paso) }, "Volver a la guía"),
        h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { S.guiaVolver = null; pintarSeccion(); } }, "Cerrar")));
  }
  // Se abre sola una vez en las páginas nuevas: sin logo, con los productos de muestra, creadas hace poco
  function guiaSola() {
    const v = leerPasos();
    if (v.oculto || v.guia) return false;
    const creado = Date.parse((S.sitio && S.sitio.creado) || "") || 0;
    if (!creado || Date.now() - creado > 7 * 864e5) return false;
    const pp = pasosPagina();
    return !EU.url((S.borrador.negocio || {}).logo) && !pp.find((x) => x.id === "catalogo").hecho;
  }

  /* ---------- Fallas y sugerencias ----------
     Arma un correo para Tiendo con el tipo (falla o recomendación) en el asunto, lo que escribió el
     dueño y datos que ayudan a encontrar la falla (página, plantilla, plan, teléfono o computadora). */
  function pintarAyuda() {
    const correo = String((window.EU_CONFIG && window.EU_CONFIG.correoSoporte) || "eudigitalsolutions@gmail.com").trim();
    const TIPOS = { falla: { nombre: "Falla", asunto: "Falla", titulo: "Reportar una falla" }, recomendacion: { nombre: "Recomendación", asunto: "Recomendación", titulo: "Enviar una recomendación" } };
    const PARTES = ["Mi página (lo que ven mis clientes)", "El panel (donde edito)", "Pedidos, citas o reservas", "Fotos", "Pagos y suscripción", "Otra cosa"];
    const out = [];
    const tarjeta = (tipo, icono, titulo, texto, boton) => h("section", { class: "hoja ayuda-op" + (S.ayudaTipo === tipo ? " activa" : "") },
      h("div", { class: "ayuda-ico", "aria-hidden": "true" }, icono),
      h("div", { class: "hoja-cab" }, h("h2", {}, titulo), h("p", {}, texto)),
      h("div", { class: "acciones" }, h("button", { class: "btn" + (S.ayudaTipo === tipo ? "" : " btn-sec"), type: "button", onclick: () => { S.ayudaTipo = tipo; pintarSeccion(); setTimeout(() => { const t = document.getElementById("ayuda-texto"); if (t) t.focus(); }, 30); } }, boton)));
    out.push(h("div", { class: "dos-col" },
      tarjeta("falla", "🐞", "Reportar una falla", "¿Algo no funciona o se ve mal? Cuéntanos qué pasó y lo revisamos.", "Reportar una falla"),
      tarjeta("recomendacion", "💡", "Enviar una recomendación", "¿Se te ocurre algo para mejorar la app o tu plantilla? Nos encanta escucharte.", "Enviar una recomendación")));

    if (S.ayudaTipo) {
      const tipo = TIPOS[S.ayudaTipo] ? S.ayudaTipo : "falla";
      S.ayudaDatos = S.ayudaDatos || { parte: PARTES[0], texto: "", pasos: "" };
      const dd = S.ayudaDatos;
      const seg = h("div", { class: "segmento", role: "group", "aria-label": "Tipo de mensaje" },
        Object.keys(TIPOS).map((k) => h("button", { type: "button", "aria-pressed": String(k === tipo), onclick: () => { S.ayudaTipo = k; pintarSeccion(); } }, TIPOS[k].nombre)));
      const parte = h("select", { class: "entrada", id: "ayuda-parte" }, PARTES.map((p) => h("option", { value: p, selected: p === dd.parte }, p)));
      const texto = h("textarea", { class: "entrada", id: "ayuda-texto", rows: 5, maxlength: 1500,
        placeholder: tipo === "falla" ? "Ej: Cuando subo una foto de un producto se queda cargando y no aparece." : "Ej: Me gustaría poder poner horarios distintos para el delivery." });
      texto.value = dd.texto;
      const pasos = tipo === "falla" ? h("textarea", { class: "entrada", id: "ayuda-pasos", rows: 3, maxlength: 600, placeholder: "Ej: Entré a Menú, abrí la hamburguesa clásica y toqué «Subir foto»." }) : null;
      if (pasos) pasos.value = dd.pasos;
      const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
      const asunto = () => "[" + TIPOS[tipo].asunto + "] " + ((window.EU_CONFIG && window.EU_CONFIG.marca) || "Tiendo") + " — " + (S.nombre || S.sitio.slug);
      const cuerpo = () => {
        const ua = navigator.userAgent || "";
        const disp = /iPhone|iPad/.test(ua) ? "iPhone o iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Computadora Windows" : /Mac/.test(ua) ? "Mac" : "Otro";
        const nav = /Edg\//.test(ua) ? "Edge" : /CriOS|Chrome\//.test(ua) ? "Chrome" : /FxiOS|Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Otro";
        return [
          "Tipo: " + TIPOS[tipo].nombre,
          "Parte de la app: " + parte.value,
          "",
          tipo === "falla" ? "Qué pasó:" : "Mi recomendación:",
          texto.value.trim(),
          ...(pasos && pasos.value.trim() ? ["", "Qué estaba haciendo:", pasos.value.trim()] : []),
          "",
          "— Datos para ayudarnos (no los borres) —",
          "Página: " + (S.nombre || "") + " (" + S.sitio.slug + ")",
          "Enlace: " + enlacePagina(),
          "Plantilla: " + ((S.P && S.P.nombre) || S.sitio.plantilla),
          "Plan: " + ({ basico: "Básico", premium: "Pro", prueba: "Prueba gratis" }[plan()] || plan()),
          "Equipo: " + disp + ", " + nav + ", pantalla " + screen.width + "×" + screen.height,
          "Fecha: " + new Date().toLocaleString("es-VE"),
        ].join("\n");
      };
      const enlace = () => "mailto:" + correo + "?subject=" + encodeURIComponent(asunto()) + "&body=" + encodeURIComponent(cuerpo());
      const enviar = h("a", { class: "btn", href: enlace() }, "Escribir el correo");
      const guardar = () => { dd.parte = parte.value; dd.texto = texto.value; dd.pasos = pasos ? pasos.value : ""; enviar.href = enlace(); error.hidden = true; };
      [parte, texto, pasos].forEach((el) => el && el.addEventListener("input", guardar));
      parte.addEventListener("change", guardar);
      enviar.addEventListener("click", (e) => {
        if (texto.value.trim().length < 8) { e.preventDefault(); error.textContent = tipo === "falla" ? "Cuéntanos qué pasó (unas palabras bastan)." : "Escribe tu recomendación (unas palabras bastan)."; error.hidden = false; texto.focus(); return; }
        enviar.href = enlace();
        setTimeout(() => EU.aviso("Se abrió tu correo con el mensaje listo. Solo toca Enviar."), 300);
      });
      const copiarCorreo = h("button", { class: "btn btn-sec", type: "button" }, "Copiar el correo");
      copiarCorreo.addEventListener("click", () => EU.copiar(correo, copiarCorreo));
      const copiarMsj = h("button", { class: "btn btn-sec", type: "button" }, "Copiar el mensaje");
      copiarMsj.addEventListener("click", () => EU.copiar(asunto() + "\n\n" + cuerpo(), copiarMsj));
      out.push(h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, TIPOS[tipo].titulo), h("p", {}, "Se abre tu correo con todo escrito, para " + correo + ". Solo tienes que tocar Enviar.")),
        h("div", { class: "campos" },
          h("div", { class: "campo" }, h("span", { class: "etq" }, "¿Qué nos quieres contar?"), seg),
          h("div", { class: "campo" }, h("label", { class: "etq", for: "ayuda-parte" }, tipo === "falla" ? "¿Dónde pasó?" : "¿Sobre qué parte?"), parte),
          h("div", { class: "campo" }, h("label", { class: "etq", for: "ayuda-texto" }, tipo === "falla" ? "¿Qué pasó?" : "Tu recomendación"), texto),
          pasos ? h("div", { class: "campo" }, h("label", { class: "etq", for: "ayuda-pasos" }, "¿Qué estabas haciendo cuando pasó? (opcional)"), pasos) : null,
          tipo === "falla" ? h("p", { class: "ayuda" }, "Si puedes, toma una captura de pantalla y agrégala al correo antes de enviarlo.") : null,
          error,
          h("div", { class: "acciones" }, enviar, copiarMsj),
          h("p", { class: "ayuda" }, "¿No se abre tu correo? Copia el mensaje y envíalo desde tu correo a ", h("b", {}, correo), ". ", copiarCorreo))));
    }
    return out;
  }

  function pintarCompartir() {
    const enlace = enlacePagina();
    const d = EU.datosTarjeta({ nombre: S.nombre, plantilla: S.P, contenido: S.borrador });
    const out = [];

    const copiar = h("button", { class: "btn btn-sec", type: "button" }, "Copiar enlace");
    copiar.addEventListener("click", () => { EU.copiar(enlace, copiar); marcarCompartido(); });
    const compartir = navigator.share ? h("button", { class: "btn", type: "button" }, "Compartir") : null;
    if (compartir) compartir.addEventListener("click", () => marcarCompartido());
    if (compartir) compartir.addEventListener("click", () => navigator.share({ title: S.nombre, text: (d.frase ? d.frase + " " : "") + ((S.P.textosPanel && S.P.textosPanel.compartir) || "Haz tu pedido aquí:"), url: enlace }).catch(() => { /* lo cerró */ }));
    out.push(h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Tu enlace"), h("p", {}, "Ponlo en la biografía de tu Instagram, en tus estados de WhatsApp y en tus publicaciones.")),
      h("p", { class: "enlace-caja" }, enlace.replace(/^https?:\/\//, "")),
      h("div", { class: "acciones" }, compartir, copiar, h("a", { class: "btn btn-sec", href: enlace, target: "_blank", rel: "noopener", onclick: marcarCompartido }, "Abrir mi página"))));

    const imagen = h("div", { class: "wa-imagen" }, h("span", { class: "suave chico" }, "Preparando la vista"));
    EU.dibujarTarjeta(d).then((cv) => { cv.setAttribute("aria-hidden", "true"); imagen.replaceChildren(cv); }).catch(() => { imagen.hidden = true; });
    out.push(h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Así se ve en WhatsApp"), h("p", {}, "Cuando mandas tu enlace, sale esta tarjeta con tu nombre, tu logo, una foto y tus colores. Se actualiza cada vez que guardas.")),
      h("div", { class: "wa-chat" }, h("div", { class: "wa-burbuja" },
        imagen,
        h("div", { class: "wa-texto" }, h("b", {}, d.nombre || "Tu negocio"), h("span", {}, d.frase || (S.P.textosPanel && S.P.textosPanel.frase) || "Haz tu pedido en línea y envíalo por WhatsApp."), h("small", {}, location.host)),
        h("p", { class: "wa-enlace" }, enlace))),
      sucio() ? h("p", { class: "banda ambar" }, "Tienes cambios sin guardar. Tus clientes ven la tarjeta nueva cuando guardas.") : null));

    const qr = EU.dibujarQR(enlace, { tam: 330, margen: 3 });
    qr.className = "qr-vista"; qr.setAttribute("role", "img"); qr.setAttribute("aria-label", "Código QR de tu página");
    const cartel = h("button", { class: "btn", type: "button" }, "Descargar cartel para imprimir");
    cartel.addEventListener("click", async () => {
      cartel.disabled = true; cartel.textContent = "Preparando";
      try { await EU.descargarCanvas(await EU.dibujarCartelQR(d, enlace), "cartel-qr-" + S.sitio.slug + ".png"); }
      catch (_) { EU.aviso("No se pudo preparar el cartel. Prueba de nuevo.", true); }
      cartel.disabled = false; cartel.textContent = "Descargar cartel para imprimir";
    });
    const soloQR = h("button", { class: "btn btn-sec", type: "button" }, "Descargar solo el código");
    soloQR.addEventListener("click", () => EU.descargarCanvas(EU.dibujarQR(enlace, { tam: 1200, margen: 4 }), "qr-" + S.sitio.slug + ".png"));
    out.push(h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Código QR"), h("p", {}, "Imprímelo y ponlo en tus mesas, el mostrador, tus bolsas o tus volantes. Al escanearlo con la cámara, abren tu página.")),
      h("div", { class: "qr-fila" }, qr, h("div", { class: "qr-botones" }, cartel, soloQR,
        h("p", { class: "suave chico" }, "El cartel trae tu nombre, tu logo y el código listo para imprimir en media hoja.")))));
    if (!esSonrisas()) out.push(tarjetaReferidos());
    return out;
  }

  /* ---------- Invita a otro negocio y gana un mes ----------
     El enlace lleva el usuario de la página principal; si el invitado se registra con él, gana un mes
     gratis cuando el invitado haga su primer pago (lo hace la base de datos al aprobar el pago). */
  function tarjetaReferidos() {
    const usuario = (S.principal && S.principal.slug) || S.sitio.slug;
    const enlace = "https://" + (C.dominioBase || "tiendo.store") + "/registro/?ref=" + encodeURIComponent(usuario) + "&origen=referido";
    const marca = C.marca || "Tiendo";
    const texto = "¡Hola! Yo hice la página de mi negocio con " + marca + " y me llegan los pedidos directo a mi WhatsApp, sin comisiones. Crea la tuya gratis aquí: " + enlace;
    const cifras = h("p", { class: "suave" }, "Cargando cuántos has invitado…");
    api.rpc("eu_mis_referidos", { p_sitio: (S.principal && S.principal.id) || S.sitio.id }).then((r) => {
      const d = r || {};
      cifras.textContent = !d.invitados ? "Todavía no has invitado a nadie. ¡El primero te da un mes!"
        : (d.invitados === 1 ? "1 negocio se registró con tu enlace" : d.invitados + " negocios se registraron con tu enlace") + " · " +
          (d.meses === 1 ? "ganaste 1 mes gratis" : "ganaste " + (d.meses || 0) + " meses gratis");
    }).catch(() => { cifras.textContent = ""; });
    const copiar = h("button", { class: "btn btn-sec", type: "button" }, "Copiar enlace");
    copiar.addEventListener("click", () => EU.copiar(enlace, copiar));
    return h("section", { class: "hoja referidos" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Invita a otro negocio y gana un mes gratis"),
        h("p", {}, "Comparte tu enlace con otros negocios. Cuando uno se registre con él y haga su primer pago, te sumamos un mes gratis a tu plan. Sin límite: un mes por cada negocio.")),
      h("p", { class: "enlace-ref", "data-no-traducir": "" }, enlace),
      h("div", { class: "acciones" },
        h("a", { class: "btn btn-verde", href: "https://wa.me/?text=" + encodeURIComponent(texto), target: "_blank", rel: "noopener" }, "Enviar por WhatsApp"),
        copiar),
      cifras);
  }

  /* ---------- Mi suscripción ---------- */
  const textoPago = (p) => {
    const n = Number(p.meses) || 1;
    const tiempo = p.ciclo === "anual" || n === 12 ? "1 año" : n + (n === 1 ? " mes" : " meses");
    const extras = Number(p.extras) || 0;
    return (p.plan ? "Plan " + (EU.planes.nombres[p.plan] || p.plan) + (extras ? " + " + extras + (extras === 1 ? " página adicional" : " páginas adicionales") : "") + ", " : "") + tiempo;
  };
  // Lo que se le paga a Tiendo va en dólares (o en bolívares, en Venezuela), no en la moneda de la página
  const montoPago = (p) => (p.moneda === "VES" ? "Bs " + EU.fmtBs.format(p.monto) : EU.dolares(p.monto));

  // Los dos planes, por mes o por año. Al elegir uno se llena el reporte de pago con ese plan.
  function hojaPlanes() {
    const pl = S.planes, actual = plan(), cicloActual = ciclo();
    let ver = (S.pago && S.pago.ciclo) || (actual !== "prueba" ? cicloActual : "mensual");
    const rejilla = h("div", { class: "planes" });
    const seg = h("div", { class: "segmento", role: "group", "aria-label": "Cada cuánto pagas" },
      ["mensual", "anual"].map((c) => h("button", { type: "button", "data-c": c, onclick: () => { ver = c; pintar(); } }, c === "mensual" ? "Mes a mes" : "Un año")));
    function pintar() {
      seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.c === ver)));
      rejilla.replaceChildren(...EU.planes.lista(pl).map((x) => {
        const precio = EU.planes.precio(pl, x.id, ver);
        const ahorro = EU.planes.ahorro(pl, x.id);
        const esActual = actual === x.id && cicloActual === ver;
        const bloqueado = x.id === "basico" && premiumEnUso().length > 0;
        return h("article", { class: "plan" + (x.id === "premium" ? " plan-premium" : "") + (actual === x.id ? " plan-actual" : "") },
          h("div", { class: "plan-cab" }, h("h3", {}, x.nombre), actual === x.id ? h("span", { class: "sello azul" }, "Tu plan") : null),
          h("p", { class: "plan-precio" }, EU.planes.dinero(precio), h("small", {}, ver === "anual" ? " al año" : " al mes")),
          h("p", { class: "plan-nota" }, ver === "anual"
            ? (ahorro > 0 ? "Ahorras " + EU.planes.dinero(ahorro) + " frente a pagar mes a mes." : "Un solo pago por los 12 meses.")
            : (ahorro > 0 ? "O " + EU.planes.dinero(EU.planes.precio(pl, x.id, "anual")) + " si pagas el año." : "Pagas cada mes.")),
          h("ul", { class: "plan-puntos" }, x.puntos.map((t) => h("li", {}, t))),
          bloqueado ? h("p", { class: "banda ambar" }, "Tu página usa la plantilla " + nombresPremium() + ", que es del plan Pro. Si prefieres el Básico, escríbenos y te la cambiamos por otra plantilla sin perder tus datos.") : null,
          h("button", { class: "btn " + (x.id === "premium" ? "" : "btn-sec"), type: "button", disabled: bloqueado, onclick: () => elegirPlan(x.id, ver) },
            esActual ? "Renovar este plan" : actual === "prueba" ? "Quiero el " + x.nombre : "Pagar el " + x.nombre));
      }));
    }
    pintar();
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-fila" },
        h("div", { class: "hoja-cab" }, h("h2", {}, actual === "prueba" ? "Elige tu plan" : "Planes"),
          h("p", {}, actual === "prueba" ? "Tu página sigue igual, con todo lo que ya cargaste." : "Puedes cambiar de plan cuando pagues tu próximo periodo.")),
        seg),
      rejilla);
  }
  function elegirPlan(planId, cicloId) {
    S.pago = { plan: planId, ciclo: cicloId };
    pintarSeccion();
    const f = document.getElementById("reportar-pago");
    if (f) f.scrollIntoView({ block: "start", behavior: EU.reducido ? "auto" : "smooth" });
  }

  function pintarSuscripcion() {
    const est = estadoCuenta();
    if (esSonrisas()) {
      const corte = S.cuenta.vence;
      return [
        h("section", { class: "hoja talon" },
          h("div", { class: "talon-fila" },
            h("div", {}, h("p", { class: "suave" }, "Tu plan"), h("p", { class: "talon-monto" }, "Pro de Sonrisas")),
            h("span", { class: "sello grande " + est.tono }, est.sello)),
          h("p", {}, est.texto),
          corte && est.id !== "suspendida" ? h("p", { class: "suave" }, "En línea hasta el " + EU.fecha(corte, true) + ".") : null,
          h("p", { class: "suave" }, "Se paga y se renueva en Sonrisas, junto con tu consultorio. Aquí no tienes que pagar nada."),
          h("div", { class: "acciones" },
            h("a", { class: "btn", href: enlaceSonrisas("#suscripcion") }, "Ver mi plan en Sonrisas"),
            h("a", { class: "btn btn-sec", href: enlacePagina(S.principal), target: "_blank", rel: "noopener" }, "Ver mi página"))),
        hojaIdioma(), enlacesLegales(),
      ];
    }
    const pl = S.planes, actual = plan(), cicloActual = ciclo();
    const pendientes = S.pagos.filter((p) => p.estado === "pendiente");
    const out = [];
    const vence = S.cuenta && S.cuenta.vence;

    out.push(h("section", { class: "hoja talon" },
      h("div", { class: "talon-fila" },
        h("div", {}, h("p", { class: "suave" }, "Tu plan"),
          h("p", { class: "talon-monto" }, EU.planes.nombres[actual] || "Básico"),
          actual === "prueba" ? null : h("p", { class: "talon-precio" }, EU.planes.dinero(EU.planes.precio(pl, actual, cicloActual)) + (cicloActual === "anual" ? " al año" : " al mes"))),
        h("span", { class: "sello grande " + est.tono }, est.sello)),
      h("p", {}, est.texto),
      vence ? h("p", { class: "suave" }, (actual === "prueba" ? "La prueba termina el " : "Fecha de corte: ") + EU.fecha(vence, true) + ".") : null,
      actual === "prueba" && premiumEnUso().length ? h("p", { class: "banda azul" }, "Estás probando la plantilla " + nombresPremium() + ", del plan Pro. Al terminar la prueba, elige el Pro para seguir con ella.") : null,
      pendientes.length ? h("p", { class: "banda ambar" }, pendientes.length === 1 ? "Tienes un pago en revisión. Cuando lo aprobemos, tu plan se actualiza solo." : "Tienes " + pendientes.length + " pagos en revisión.") : null,
      h("p", { class: "suave chico" }, S.sitios.length > 1 ? "Tu cuenta tiene " + S.sitios.length + " páginas. " : "Tu página: ",
        S.sitios.length > 1 ? h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => irA("paginas") }, "Ver mis páginas")
          : h("a", { href: enlacePagina(S.principal), target: "_blank", rel: "noopener" }, enlacePagina(S.principal).replace(/^https?:\/\//, "")))));

    out.push(hojaPlanes());

    const metodos = EU.planes.metodosDelPais((S.ajustes.pagos || []).filter((m) => m && m.metodo), EU.pais);
    out.push(h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Cómo pagar"), h("p", {}, "Paga por cualquiera de estas vías y luego repórtalo aquí abajo.")),
      metodos.length ? h("div", { class: "campos" }, metodos.map((m) => h("div", { class: "metodo-eu" }, h("h3", {}, m.metodo),
        String(m.datos || "").split(/\n|·/).map((x) => x.trim()).filter(Boolean).map((linea) => {
          const i = linea.indexOf(":");
          const k = i > 0 ? linea.slice(0, i).trim() : "", v = i > 0 ? linea.slice(i + 1).trim() : linea;
          const b = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Copiar");
          b.addEventListener("click", () => EU.copiar(v, b));
          return h("div", { class: "dato" }, k ? h("span", {}, k) : null, h("b", {}, v), b);
        })))) : h("p", { class: "suave" }, "Escríbenos para saber cómo pagar."),
      WA_EU ? h("a", { class: "btn btn-sec", href: waEU("Hola, quiero pagar la suscripción de mi página " + S.principal.slug + "."), target: "_blank", rel: "noopener" }, "Escribir a " + marca() + " por WhatsApp") : null));

    out.push(formularioPago(pendientes.length));

    out.push(h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Pagos que has reportado")),
      S.pagos.length ? h("div", {}, S.pagos.map((p) => {
        const sello = { pendiente: ["En revisión", "ambar"], aprobado: ["Pagado", "verde"], rechazado: ["Rechazado", "rojo"] }[p.estado] || [p.estado, "gris"];
        return h("div", { class: "recibo" },
          h("div", {}, h("b", {}, montoPago(p) + " por " + textoPago(p)),
            h("p", { class: "suave" }, [p.metodo, p.referencia ? "Ref. " + p.referencia : "", EU.fechaHora(p.creado)].filter(Boolean).join(", "))),
          h("span", { class: "sello " + sello[1] }, sello[0]),
          p.estado === "rechazado" && p.respuesta ? h("p", { class: "respuesta" }, "Motivo: " + p.respuesta) : null);
      })) : h("p", { class: "suave" }, "Todavía no has reportado pagos.")));

    out.push(hojaIdioma());
    out.push(formularioClave());
    out.push(hojaCodigo());
    out.push(enlacesLegales());
    out.push(hojaApp());
    return out;
  }

  /* ---------- Idioma del panel ----------
     Se guarda en la cuenta (eu_cuentas.idioma) para abrir el panel en ese idioma desde cualquier
     teléfono, y para que Tiendo vea en su panel qué idioma habla cada cliente. */
  async function guardarIdioma(nuevo) {
    try { await api.rpc("eu_poner_idioma", { p_sitio: S.principal.id, p_idioma: nuevo }); if (S.cuenta) S.cuenta.idioma = nuevo; return true; }
    catch (_) { return false; }
  }
  function hojaIdioma() {
    if (!EU.selectorIdiomas) return null;
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Idioma del panel"),
        h("p", {}, "Tu panel sale en este idioma en cualquier teléfono donde entres. Tu página se ve en el idioma de cada cliente.")),
      EU.selectorIdiomas({ alCambiar: async (nuevo) => {
        if (sucio() && !confirm(EU.t ? EU.t("Tienes cambios sin guardar. ¿Salir de todas formas?") : "Tienes cambios sin guardar. ¿Salir de todas formas?")) return pintarPanel();
        await guardarIdioma(nuevo);
        EU.idiomaCambiar(nuevo);
      } }));
  }

  function formularioPago(pendientes) {
    const pl = S.planes, actual = plan();
    const metodos = EU.planes.metodosDelPais((S.ajustes.pagos || []).filter((m) => m && m.metodo), EU.pais).map((m) => m.metodo);
    const pre = S.pago || {};
    const d = {
      plan: premiumEnUso().length ? "premium" : pre.plan || (actual === "premium" ? "premium" : "basico"), ciclo: pre.ciclo || (actual === "prueba" ? "mensual" : ciclo()),
      meses: "1", monto: 0, moneda: "USD", metodo: metodos[0] || "", referencia: "", nota: "",
      extras: String(pre.extras != null ? pre.extras : Math.max(0, Number(S.cuenta && S.cuenta.paginas_extra) || 0)),
    };
    // Páginas adicionales (solo Pro): cada una suma su precio por mes o por año
    const nExtras = () => (d.plan === "premium" ? Math.max(0, Math.min(18, Number(d.extras) || 0)) : 0);
    const bruto = () => (d.ciclo === "anual" ? EU.planes.precio(pl, d.plan, "anual") + nExtras() * EU.planes.precio(pl, "extra", "anual")
      : (EU.planes.precio(pl, d.plan, "mensual") + nExtras() * EU.planes.precio(pl, "extra", "mensual")) * (Number(d.meses) || 1));
    // Código de creador: descuento en cada pago (primero y renovaciones). Solo se puede poner antes del primer pago.
    const primerPago = !S.pagos.some((x) => x.estado === "aprobado");
    const codigoCuenta = () => (S.cuenta && S.cuenta.creador_id ? S.cuenta.creador_codigo || "" : "");
    const pctDesc = () => (codigoCuenta() ? Math.max(0, Math.min(90, Number(pl.descuentoCreador) || 0)) : 0);
    const descuento = () => Math.round(bruto() * pctDesc()) / 100;
    const total = () => Math.round((bruto() - descuento()) * 100) / 100;
    d.monto = total();
    const resumen = h("p", { class: "banda azul", "aria-live": "polite" });
    const baja = h("p", { class: "banda ambar", hidden: true }, "Con el plan Básico queda en línea solo tu página principal. Las demás se pausan, sin borrarse, hasta que vuelvas a Pro.");
    // Si no puso código al registrarse y nunca ha pagado, lo puede poner aquí
    const cajaCodigo = h("div", { class: "campo", hidden: !primerPago || !!codigoCuenta() });
    if (!cajaCodigo.hidden) {
      const inp = h("input", { class: "entrada", type: "text", maxlength: 20, placeholder: "Ej: MARIA10", style: "text-transform:uppercase", "aria-label": "Código de creador" });
      const msg = h("p", { class: "ayuda" }, "¿Te recomendó un creador? Escribe su código y tienes " + (pl.descuentoCreador || 10) + "% de descuento en cada pago.");
      const ok = h("button", { class: "btn btn-sec btn-chico", type: "button" }, "Usar código");
      ok.addEventListener("click", async () => {
        const c = inp.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (!c) { inp.focus(); return; }
        ok.disabled = true;
        try {
          const usado = await api.rpc("eu_poner_codigo", { p_sitio: S.principal.id, p_codigo: c });
          S.cuenta = Object.assign(S.cuenta || {}, { creador_id: "si", creador_codigo: usado || c });
          cajaCodigo.hidden = true;
          d.monto = total(); d.moneda = "USD";
          montoCampo.replaceWith(montoCampo = ed.campo(defMonto));
          pintarResumen();
          EU.aviso("Código aplicado: " + (usado || c) + ".");
        } catch (err) { msg.textContent = err.message || "No se pudo usar ese código."; msg.style.color = "var(--rojo)"; ok.disabled = false; }
      });
      cajaCodigo.append(h("label", {}, "Código de creador (opcional)"), h("div", { class: "fila-agregar" }, inp, ok), msg);
    }
    // En dólares; en Venezuela también se puede pagar en bolívares
    const conBs = !!EU.pais.bcv;
    const defMonto = { tipo: "dinero", ruta: "monto", usd: true, etiqueta: "Monto que pagaste",
      ayuda: conBs ? "Si pagaste en bolívares, escribe el monto en bolívares y elige Bolívares abajo." : "En dólares, como el precio del plan. Si pagaste en otra moneda, cuéntanos en la nota." };
    const pintarResumen = () => {
      const tiempo = d.ciclo === "anual" ? "1 año" : d.meses + (String(d.meses) === "1" ? " mes" : " meses");
      resumen.textContent = "Plan " + EU.planes.nombres[d.plan] + (nExtras() ? " con " + nExtras() + (nExtras() === 1 ? " página adicional" : " páginas adicionales") : "") + " por " + tiempo + ": " + EU.planes.dinero(total()) + "." + (descuento() ? " Incluye " + pctDesc() + "% de descuento por el código " + codigoCuenta() + " (−" + EU.planes.dinero(descuento()) + ")." : "");
      baja.hidden = !(d.plan === "basico" && S.sitios.length > 1);
    };
    const ed = EU.crearEditor({ raiz: () => d, alCambiar: (def) => {
      if (["plan", "ciclo", "meses", "extras"].includes(def.ruta)) {
        d.monto = total(); d.moneda = "USD";
        montoCampo.replaceWith(montoCampo = ed.campo(defMonto));
        if (monedaCampo) monedaCampo.replaceWith(monedaCampo = ed.campo(defMoneda));
        pintarResumen();
      }
    } });
    const defMoneda = { tipo: "selector", ruta: "moneda", etiqueta: "Moneda", opciones: [{ id: "USD", nombre: "Dólares" }, { id: "VES", nombre: "Bolívares" }] };
    let montoCampo = ed.campo(defMonto);
    let monedaCampo = conBs ? ed.campo(defMoneda) : null;
    pintarResumen();
    const archivo = h("input", { type: "file", accept: "image/*,application/pdf", id: "comprobante" });
    const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
    const boton = h("button", { class: "btn", type: "submit" }, "Enviar reporte de pago");
    const form = h("form", { class: "hoja", id: "reportar-pago", novalidate: true },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Reportar un pago"), h("p", {}, marca() + " lo revisa y tu fecha de corte se corre sola.")),
      pendientes >= 5 ? h("p", { class: "banda ambar" }, "Tienes 5 pagos esperando revisión. Espera a que los revisemos para reportar otro.") : null,
      h("div", { class: "campos" },
        ed.campo({ tipo: "selector", ruta: "plan", etiqueta: "Plan que pagas", opciones: premiumEnUso().length ? [{ id: "premium", nombre: "Pro" }] : [{ id: "basico", nombre: "Básico" }, { id: "premium", nombre: "Pro" }],
          ayuda: premiumEnUso().length ? "Tu página usa la plantilla " + nombresPremium() + ", que es del plan Pro." : "" }),
        ed.campo({ tipo: "selector", ruta: "ciclo", etiqueta: "Cada cuánto pagas", opciones: [{ id: "mensual", nombre: "Mes a mes" }, { id: "anual", nombre: "Un año" }] }),
        ed.campo({ tipo: "selector", ruta: "meses", etiqueta: "Meses que pagas", lista: true, si: { ruta: "ciclo", igual: "mensual" }, opciones: Array.from({ length: 11 }, (_, i) => ({ id: String(i + 1), nombre: i + 1 + (i ? " meses" : " mes") })) }),
        ed.campo({ tipo: "selector", ruta: "extras", etiqueta: "Páginas adicionales", lista: true, si: { ruta: "plan", igual: "premium" },
          ayuda: "Además de las " + pl.maxPaginas + " que incluye el Pro. Cada una: " + EU.planes.dinero(EU.planes.precio(pl, "extra", "mensual")) + " al mes o " + EU.planes.dinero(EU.planes.precio(pl, "extra", "anual")) + " al año.",
          opciones: Array.from({ length: 11 }, (_, i) => ({ id: String(i), nombre: i ? i + (i === 1 ? " página" : " páginas") : "Ninguna" })) }),
        resumen, baja, cajaCodigo,
        montoCampo, monedaCampo,
        metodos.length ? ed.campo({ tipo: "selector", ruta: "metodo", etiqueta: "Cómo pagaste", lista: true, opciones: [...metodos, "Otro"] }) : ed.campo({ tipo: "texto", ruta: "metodo", etiqueta: "Cómo pagaste", max: 40, requerido: true }),
        ed.campo({ tipo: "texto", ruta: "referencia", etiqueta: "Número de referencia", max: 80, placeholder: "Ej: 004512" }),
        h("div", { class: "campo" }, h("label", { for: "comprobante" }, "Captura o comprobante"), archivo, h("p", { class: "ayuda" }, "Foto o PDF. Opcional si pusiste la referencia.")),
        ed.campo({ tipo: "area", ruta: "nota", etiqueta: "Nota (opcional)", max: 300, filas: 2 })),
      error, boton);
    if (pendientes >= 5) boton.disabled = true;
    form.addEventListener("change", () => { error.hidden = true; });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      const f = archivo.files && archivo.files[0];
      const falta = !(d.monto > 0) ? "Escribe el monto que pagaste." : !String(d.metodo).trim() ? "Elige cómo pagaste." : !d.referencia.trim() && !f ? "Escribe la referencia o sube la captura del pago." : "";
      if (falta) { error.textContent = falta; error.hidden = false; return; }
      boton.disabled = true; boton.textContent = "Enviando";
      try {
        const cuenta = S.principal.id; // los pagos son de la cuenta, no de cada página
        let comprobante = null;
        if (f) {
          if (f.size > 12 * 1024 * 1024) throw new Error("El comprobante pesa demasiado.");
          const blob = /^image\//.test(f.type) ? await EU.comprimirImagen(f, { max: 1600, calidad: 0.8 }) : f;
          if (blob.size > 4 * 1024 * 1024) throw new Error("El comprobante pesa más de 4 MB. Prueba con una captura.");
          comprobante = cuenta + "/" + EU.idNuevo() + "." + EU.extension(blob);
          await api.subir("eu-pagos", comprobante, blob);
        }
        const fila = { sitio_id: cuenta, monto: d.monto, moneda: d.moneda, metodo: String(d.metodo).slice(0, 40), referencia: d.referencia.trim() || null,
          meses: d.ciclo === "anual" ? 12 : Number(d.meses) || 1, plan: d.plan, ciclo: d.ciclo, extras: nExtras(), descuento: descuento(), codigo: descuento() ? codigoCuenta() : null, nota: d.nota.trim() || null, comprobante, creado_por: api.sesion.uid };
        const r = await api.insertar("eu_pagos", fila);
        const nuevo = (r && r[0]) || Object.assign({ estado: "pendiente", creado: new Date().toISOString() }, fila);
        S.pagos.unshift(nuevo);
        S.pago = null;
        // Aviso al teléfono de Tiendo. Si no sale, el pago igual queda en su lista de pendientes.
        if (C.avisos && nuevo.id) api.funcion("eu-avisos", { accion: "pago", pago: nuevo.id }).catch(() => { /* sin aviso */ });
        pintarSeccion();
        pagoEnviado(nuevo);
      } catch (err) {
        error.textContent = err.message || "No se pudo enviar el pago."; error.hidden = false;
        boton.disabled = false; boton.textContent = "Enviar reporte de pago";
      }
    });
    return form;
  }

  // Confirmación del reporte, con la opción de avisar también por WhatsApp
  function pagoEnviado(p) {
    const texto = "Hola, soy de " + S.principal.nombre + " (" + S.principal.slug + "). Acabo de reportar en mi panel un pago de " + montoPago(p) + " por " + p.metodo +
      (p.referencia ? ", referencia " + p.referencia : "") + ": " + textoPago(p) + ".";
    EU.modal({
      titulo: "Recibimos tu reporte de pago",
      construir(m) {
        m.cuerpo.append(
          h("p", {}, "Tu pago ya está en la lista de " + marca() + ". Cuando lo revisen, tu plan y tu fecha de corte se actualizan solos."),
          h("p", { class: "suave" }, "Si tienes apuro, escríbeles también por WhatsApp con los datos del pago ya escritos."));
        m.pie.append(
          h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cerrar"),
          h("a", { class: "btn", href: waEU(texto), target: "_blank", rel: "noopener", onclick: m.cerrar }, "Avisar por WhatsApp"));
      },
    });
  }

  /* ---------- Mis páginas ----------
     Con Pro la cuenta puede tener varias páginas, cada una con su enlace y su plantilla,
     y cambiarle la plantilla a cualquiera. El menú de la plantilla anterior queda guardado. */
  function tarjetasPlantilla(elegida, alElegir) {
    const caja = h("div", { class: "plantillas-op", role: "group", "aria-label": "Plantilla" });
    PLANTILLAS().forEach((P) => {
      const b = h("button", { class: "plantilla-op", type: "button", "aria-pressed": String(P.id === elegida) },
        h("img", { src: P.vistaPrevia, alt: "", loading: "lazy" }),
        h("span", {}, h("b", {}, P.nombre, pildoraPremium(P)), h("small", {}, P.ideal || P.rubro)));
      b.addEventListener("click", () => {
        caja.querySelectorAll(".plantilla-op").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        alElegir(P);
      });
      caja.append(b);
    });
    return caja;
  }
  function detallePlantilla(P) {
    if (!P) return h("p", { class: "suave" }, "Elige una plantilla para ver lo que trae.");
    return h("div", { class: "plantilla-detalle" },
      h("p", {}, P.descripcion),
      h("ul", { class: "plan-puntos" }, (P.puntos || []).map((t) => h("li", {}, t))),
      h("div", {}, h("a", { class: "btn btn-sec btn-chico", href: "/t/" + P.id + "/", target: "_blank", rel: "noopener" }, "Abrir la demo")));
  }

  function pintarPaginas() {
    const premium = plan() === "premium";
    const extra = Math.max(0, Number(S.cuenta && S.cuenta.paginas_extra) || 0);
    const max = S.planes.maxPaginas + extra;
    const activa = S.principal.estado === "activo";
    const out = [];
    const filas = S.sitios.map((s) => {
      const P = (window.EU_PLANTILLAS || {})[s.plantilla] || { nombre: s.plantilla, vistaPrevia: "" };
      const esta = s.id === S.sitio.id;
      const enlace = enlacePagina(s);
      return h("article", { class: "pagina" + (esta ? " pagina-actual" : "") },
        h("img", { src: P.vistaPrevia, alt: "", loading: "lazy" }),
        h("div", { class: "pagina-txt" },
          h("h3", {}, esta ? S.nombre : s.nombre),
          h("p", { class: "suave" }, "Plantilla " + P.nombre + (s.principal ? "" : ". Página principal"), pildoraPremium(P)),
          h("a", { class: "pagina-enlace", href: enlace, target: "_blank", rel: "noopener" }, enlace.replace(/^https?:\/\//, "")),
          s.estado !== "activo" ? h("p", {}, h("span", { class: "sello ambar" }, "En pausa")) : null),
        h("div", { class: "acciones" },
          esta ? h("span", { class: "chip", "aria-current": "true" }, "La estás editando") : h("button", { class: "btn btn-chico", type: "button", onclick: () => cambiarPagina(s.slug) }, "Editar esta página"),
          premium && activa ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => cambiarPlantilla(s) }, "Cambiar plantilla") : null,
          s.principal ? h("button", { class: "btn btn-peligro btn-chico", type: "button", onclick: () => borrarPagina(s) }, "Borrar") : null));
    });
    out.push(h("section", { class: "hoja" },
      h("div", { class: "hoja-fila" },
        h("div", { class: "hoja-cab" }, h("h2", {}, S.sitios.length === 1 ? "Tu página" : "Tus páginas"),
          premium ? h("p", {}, "Usas " + S.sitios.length + " de " + max + (extra ? " (" + S.planes.maxPaginas + " del plan y " + extra + (extra === 1 ? " adicional)" : " adicionales)") : "") + ".") : null),
        premium && activa && S.sitios.length < max ? h("button", { class: "btn", type: "button", onclick: nuevaPagina }, "Crear otra página") : null),
      h("div", { class: "paginas" }, filas),
      // Llegó al tope: puede pagar una página adicional
      premium && activa && S.sitios.length >= max ? h("div", { class: "banda azul" },
        h("p", {}, "¿Necesitas otra página? Cada página adicional cuesta " + EU.planes.dinero(EU.planes.precio(S.planes, "extra", "mensual")) + " al mes (o " + EU.planes.dinero(EU.planes.precio(S.planes, "extra", "anual")) + " al año), además de tu plan."),
        h("button", { class: "btn btn-chico", type: "button", style: "margin-top:8px", onclick: () => { S.pago = { plan: "premium", ciclo: ciclo(), extras: extra + 1 }; irA("suscripcion"); } }, "Agregar una página")) : null));

    if (!premium) {
      out.push(h("section", { class: "hoja" },
        h("div", { class: "hoja-cab" }, h("h2", {}, "Con Pro tienes más de una"),
          h("p", {}, "Para una segunda sucursal, otro negocio o una línea de productos aparte.")),
        h("ul", { class: "plan-puntos" },
          h("li", {}, "Hasta " + max + " páginas en la misma cuenta, cada una con su enlace y su código QR"),
          h("li", {}, "Cada página con la plantilla que quieras, también las Pro como Delicias y Licorería"),
          h("li", {}, "Cambias de plantilla cuando quieras y tu menú anterior queda guardado")),
        h("div", { class: "acciones" },
          h("button", { class: "btn", type: "button", onclick: () => elegirPlanDesdePaginas() }, "Ver el plan Pro"),
          h("span", { class: "suave" }, EU.planes.dinero(EU.planes.precio(S.planes, "premium", "mensual")) + " al mes o " + EU.planes.dinero(EU.planes.precio(S.planes, "premium", "anual")) + " al año"))));
      if (plan() === "basico") {
        out.push(h("p", { class: "suave chico" }, "¿Quieres otra plantilla para tu página sin cambiar de plan? ",
          WA_EU ? h("a", { href: waEU("Hola, quiero cambiar la plantilla de mi página " + S.principal.slug + "."), target: "_blank", rel: "noopener" }, "Escríbenos y te la cambiamos") : "Escríbenos y te la cambiamos", "."));
      }
    }
    return out;
  }
  function elegirPlanDesdePaginas() { S.pago = { plan: "premium", ciclo: "mensual" }; irA("suscripcion"); }

  function nuevaPagina() {
    const d = { nombre: "", slug: "", plantilla: "" };
    let tocado = false;
    EU.modal({
      titulo: "Crear otra página", ancho: true,
      construir(m) {
        const nombre = h("input", { class: "entrada", type: "text", id: "np-nombre", maxlength: 80, placeholder: "Ej: " + S.principal.nombre + " Centro" });
        const slug = h("input", { class: "entrada", type: "text", id: "np-slug", maxlength: 40, autocapitalize: "none", spellcheck: false });
        const enlace = h("p", { class: "ayuda" });
        const detalle = h("div", {}, detallePlantilla(null));
        const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
        const pintarEnlace = () => { enlace.textContent = "Su enlace será " + EU.enlaceVisible(d.slug || "nombre-de-la-pagina"); };
        nombre.addEventListener("input", () => { d.nombre = nombre.value; if (!tocado) { d.slug = EU.slug(nombre.value); slug.value = d.slug; pintarEnlace(); } error.hidden = true; });
        slug.addEventListener("input", () => { tocado = true; d.slug = EU.slug(slug.value); pintarEnlace(); error.hidden = true; });
        slug.addEventListener("blur", () => { slug.value = d.slug; });
        pintarEnlace();
        m.cuerpo.append(
          h("div", { class: "campos" },
            h("div", { class: "campo" }, h("label", { for: "np-nombre" }, "Nombre de la página"), nombre),
            h("div", { class: "campo" }, h("label", { for: "np-slug" }, "Enlace"), slug, enlace)),
          h("div", { class: "campo" }, h("p", { class: "etq" }, "Plantilla"), tarjetasPlantilla("", (P) => { d.plantilla = P.id; detalle.replaceChildren(detallePlantilla(P)); error.hidden = true; }), detalle),
          h("p", { class: "suave chico" }, EU.pais.bcv ? "La página nueva arranca con el contacto, la tasa y las formas de pago de tu página principal, y con el menú de muestra de la plantilla."
            : "La página nueva arranca con el país, el contacto y las formas de pago de tu página principal, y con el menú de muestra de la plantilla."),
          error);
        const ok = h("button", { class: "btn", type: "button" }, "Crear página");
        ok.addEventListener("click", async () => {
          const falta = d.nombre.trim().length < 2 ? "Escribe el nombre de la página." : !/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(d.slug) ? "El enlace lleva de 3 a 40 letras minúsculas, números o guiones." : !d.plantilla ? "Elige una plantilla." : "";
          if (falta) { error.textContent = falta; error.hidden = false; return; }
          ok.disabled = true; ok.textContent = "Creando";
          try {
            await api.rpc("eu_crear_pagina", { p_usuario: d.slug, p_nombre: d.nombre.trim(), p_plantilla: d.plantilla });
            m.cerrar();
            if (sucio() || S.subiendo) {
              // hay cambios sin guardar en la página abierta: se queda ahí y la nueva aparece en la lista
              const lista = await api.select("eu_sitios", "select=id,slug,nombre,plantilla,estado,actualizado,dominio,principal,creado&dueno=eq." + api.sesion.uid + "&order=creado.asc").catch(() => null);
              if (lista && lista.length) S.sitios = lista;
              pintarPanelLigero();
              EU.aviso("Página creada. Guarda tus cambios y ábrela desde Mis páginas.");
            } else {
              EU.aviso("Página creada. Ya la puedes editar.");
              S.borrador = null; S.seccion = "hoy";
              cargar(d.slug);
            }
          } catch (err) { error.textContent = err.message || "No se pudo crear la página."; error.hidden = false; ok.disabled = false; ok.textContent = "Crear página"; }
        });
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), ok);
      },
    });
  }

  function cambiarPlantilla(s) {
    const esta = s.id === S.sitio.id;
    if (esta && (sucio() || S.subiendo)) { EU.aviso("Guarda o descarta tus cambios antes de cambiar la plantilla.", true); return; }
    let elegida = s.plantilla;
    EU.modal({
      titulo: "Cambiar la plantilla de " + (esta ? S.nombre : s.nombre), ancho: true,
      construir(m) {
        const detalle = h("div", {}, detallePlantilla((window.EU_PLANTILLAS || {})[elegida]));
        const ok = h("button", { class: "btn", type: "button", disabled: true }, "Cambiar plantilla");
        m.cuerpo.append(
          h("p", { class: "banda azul" }, (EU.pais.bcv ? "Se conservan el nombre, el contacto, la dirección, el horario, las formas de pago y la tasa." : "Se conservan el nombre, el país, el contacto, la dirección, el horario y las formas de pago.") +
            " El menú y los colores pasan a ser los de la plantilla nueva; los de ahora quedan guardados por si vuelves a esta plantilla."),
          tarjetasPlantilla(elegida, (P) => { elegida = P.id; detalle.replaceChildren(detallePlantilla(P)); ok.disabled = elegida === s.plantilla; }),
          detalle);
        ok.addEventListener("click", async () => {
          ok.disabled = true; ok.textContent = "Cambiando";
          try {
            await api.rpc("eu_cambiar_plantilla", { p_sitio: s.id, p_plantilla: elegida });
            try { localStorage.removeItem("eu:borrador:" + s.id); } catch (_) { /* nada */ }
            m.cerrar();
            EU.aviso("Plantilla cambiada a " + ((window.EU_PLANTILLAS || {})[elegida] || { nombre: elegida }).nombre + ".");
            if (!esta && (sucio() || S.subiendo)) {
              const x = S.sitios.find((y) => y.id === s.id);
              if (x) x.plantilla = elegida;
              pintarPanelLigero();
            } else {
              S.borrador = null; S.seccion = esta ? "hoy" : "paginas";
              cargar(S.sitio.slug);
            }
          } catch (err) { EU.aviso(err.message || "No se pudo cambiar la plantilla.", true); ok.disabled = false; ok.textContent = "Cambiar plantilla"; }
        });
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), ok);
      },
    });
  }

  function borrarPagina(s) {
    EU.modal({
      titulo: "Borrar " + s.nombre,
      construir(m) {
        const ok = h("button", { class: "btn btn-peligro lleno", type: "button" }, "Borrar " + s.nombre);
        m.cuerpo.append(
          h("p", { class: "banda rojo" }, "Se borran esta página, su menú, sus fotos y sus pedidos. Su enlace deja de funcionar. No se puede deshacer."),
          h("p", { class: "suave" }, "Tus otras páginas y tu suscripción quedan igual."));
        ok.addEventListener("click", async () => {
          ok.disabled = true; ok.textContent = "Borrando";
          try {
            // Sus fotos (eu-media) y las fotos de inspiración de sus citas (eu-ideas)
            for (const deposito of ["eu-media", "eu-ideas"]) {
              try {
                const archivos = await api.listar(deposito, s.id);
                const rutas = (archivos || []).filter((a) => a && a.name && a.id !== null).map((a) => s.id + "/" + a.name);
                if (rutas.length) await api.borrarArchivos(deposito, rutas);
              } catch (_) { /* si fallan las fotos, igual se borra la página */ }
            }
            await api.rpc("eu_borrar_pagina", { p_sitio: s.id });
            try { localStorage.removeItem("eu:borrador:" + s.id); } catch (_) { /* nada */ }
            m.cerrar();
            EU.aviso("Página borrada.");
            const sigue = s.id === S.sitio.id ? S.principal.slug : S.sitio.slug;
            if (s.id === S.sitio.id) S.borrador = null;
            S.seccion = "paginas";
            if (s.id !== S.sitio.id && sucio()) { S.sitios = S.sitios.filter((x) => x.id !== s.id); pintarPanelLigero(); }
            else cargar(sigue);
          } catch (err) { EU.aviso(err.message || "No se pudo borrar la página.", true); ok.disabled = false; ok.textContent = "Borrar " + s.nombre; }
        });
        m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: m.cerrar }, "Cancelar"), ok);
      },
    });
  }
  // Repinta la navegación y la sección sin recargar la página que se está editando (para no perder cambios sin guardar)
  function pintarPanelLigero() { pintarNav(); pintarSeccion(); }

  /* ---------- Bienvenida e instalación ---------- */
  function bienvenida() {
    const enlace = enlacePagina(S.principal);
    EU.modal({
      titulo: "Tu página ya está en línea",
      construir(m) {
        m.cuerpo.append(
          h("p", {}, "Ya tiene su enlace y un menú de muestra para que veas cómo queda. Ahora ponle lo tuyo:"),
          h("ol", { class: "pasos-app" },
            h("li", {}, "Cambia el menú de muestra por tus productos, con tus precios y tus fotos."),
            h("li", {}, EU.pais.bcv ? "Tus clientes ven los precios en bolívares con la tasa del BCV de cada día (o la tuya, si la cambias en «Hoy»)."
              : "Tu página trabaja en " + EU.pais.monedaNombre + " (" + EU.pais.moneda + "). Si tu negocio está en otro país, cámbialo en «Mi negocio»."),
            h("li", {}, "Comparte tu enlace y tu código QR desde la sección Compartir.")),
          h("p", { class: "enlace-caja" }, enlace.replace(/^https?:\/\//, "")),
          h("p", { class: "bienvenida-usuario" }, "Para entrar a este panel usa el usuario " + S.principal.slug + " y tu contraseña."),
          h("p", { class: "suave" }, estadoCuenta().texto + " No te pedimos tarjeta: al final eliges un plan o tu página se pausa."),
          h("div", { class: "banda azul bienvenida-codigo" }, "🔑 Crea tu código para recuperar la contraseña si algún día la olvidas. ",
            h("button", { class: "btn btn-chico", type: "button", onclick: () => { m.cerrar(); crearCodigo(); } }, "Crear mi código")));
        m.pie.append(
          h("a", { class: "btn btn-sec", href: enlace, target: "_blank", rel: "noopener" }, "Ver mi página"),
          h("button", { class: "btn", type: "button", onclick: m.cerrar }, "Empezar a editar"));
      },
    });
  }
  // Invitación a instalar el panel como app, hasta que se instale o se descarte
  function invitarApp() {
    if (!EU.app || EU.app.instalada) return null;
    try { if (localStorage.getItem("eu:app:luego")) return null; } catch (_) { return null; }
    const caja = h("section", { class: "hoja app-invita" },
      h("img", { src: "/img/icono-192.png", alt: "", width: 52, height: 52 }),
      h("div", { class: "hoja-cab" }, h("h2", {}, "Ten tu panel a un toque"), h("p", {}, "Instálalo como app en tu teléfono: abre directo en tu página, sin buscar el enlace.")),
      h("div", { class: "acciones" },
        h("button", { class: "btn btn-chico", type: "button", onclick: () => EU.app.abrir() }, "Instalar la app"),
        h("button", { class: "btn btn-plano btn-chico", type: "button", onclick: () => { try { localStorage.setItem("eu:app:luego", "1"); } catch (_) { /* nada */ } caja.remove(); } }, "Ahora no")));
    return caja;
  }
  function hojaApp() {
    if (!EU.app) return null;
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "La app de tu panel"),
        h("p", {}, EU.app.instalada ? "Ya la estás usando." : "Instala tu panel en el teléfono o en la computadora para entrar con un toque.")),
      EU.app.instalada ? null : h("div", {}, h("button", { class: "btn btn-sec", type: "button", onclick: () => EU.app.abrir() }, "Instalar la app")));
  }

  /* ---------- Código de recuperación ---------- */
  // S.codigoCreado: fecha si tiene código, null si no tiene, undefined mientras no se sabe
  function revisarCodigo() {
    if (esSonrisas()) return;
    api.rpc("eu_tengo_codigo").then((v) => {
      const antes = S.codigoCreado;
      S.codigoCreado = v || null;
      if (antes === undefined && !v && ["hoy", "suscripcion"].includes(S.seccion)) pintarSeccion();
    }, () => { /* sin conexión: no se muestra el paso */ });
  }
  async function crearCodigo() {
    if (S.codigoCreado && !confirm(EU.t ? EU.t("Vas a crear un código nuevo. El que tienes ahora deja de servir. ¿Seguir?") : "Vas a crear un código nuevo. El que tienes ahora deja de servir. ¿Seguir?")) return;
    let cod;
    try { cod = await api.rpc("eu_codigo_recuperacion"); }
    catch (err) { EU.aviso(err.message || "No se pudo crear el código.", true); return; }
    S.codigoCreado = new Date().toISOString();
    mostrarCodigo(String(cod || ""));
    pintarSeccion();
  }
  function mostrarCodigo(cod) {
    const tel = EU.soloNumeros((S.cuenta && S.cuenta.telefono) || (S.borrador && S.borrador.negocio && S.borrador.negocio.whatsapp));
    const texto = "Mi código para recuperar la contraseña de " + (C.marca || "Tiendo") + " (usuario " + S.principal.slug + "): " + cod;
    EU.modal({
      titulo: "Tu código de recuperación",
      construir(m) {
        const copiar = h("button", { class: "btn btn-sec", type: "button" }, "Copiar");
        copiar.addEventListener("click", () => EU.copiar(cod, copiar));
        m.cuerpo.append(
          h("p", {}, "Si algún día olvidas tu contraseña, con tu usuario y este código la cambias tú mismo en la pantalla de entrada."),
          h("p", { class: "codigo-caja", "data-no-traducir": "" }, cod),
          h("div", { class: "acciones" }, copiar,
            tel.length >= 10 ? h("a", { class: "btn btn-sec", href: "https://wa.me/" + tel + "?text=" + encodeURIComponent(texto), target: "_blank", rel: "noopener" }, "Enviármelo por WhatsApp") : null),
          h("p", { class: "banda ambar" }, "Guárdalo en un lugar seguro (una foto, una nota o tu WhatsApp). No lo volvemos a mostrar y sirve una sola vez. Si lo pierdes, crea otro en Mi suscripción."));
        m.pie.append(h("button", { class: "btn", type: "button", onclick: m.cerrar }, "Ya lo guardé"));
      },
    });
  }
  function hojaCodigo() {
    const tiene = !!S.codigoCreado;
    return h("section", { class: "hoja" },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Código para recuperar tu contraseña"),
        h("p", {}, tiene ? "Lo creaste el " + new Date(S.codigoCreado).toLocaleDateString("es-VE", { day: "numeric", month: "long", year: "numeric" }) + ". Si lo perdiste, crea uno nuevo: el anterior deja de servir."
          : "Con este código cambias tu contraseña tú mismo si la olvidas, sin esperar a que te respondamos.")),
      !tiene && S.codigoCreado === null ? h("p", { class: "banda ambar" }, "Todavía no tienes tu código.") : null,
      h("div", {}, h("button", { class: tiene ? "btn btn-sec" : "btn", type: "button", onclick: crearCodigo }, tiene ? "Crear un código nuevo" : "Crear mi código")));
  }

  function formularioClave() {
    const a = h("input", { class: "entrada", type: "password", id: "clave-nueva", autocomplete: "new-password", minlength: 8 });
    const b = h("input", { class: "entrada", type: "password", id: "clave-repite", autocomplete: "new-password", minlength: 8 });
    const error = h("p", { class: "banda rojo", role: "alert", hidden: true });
    const boton = h("button", { class: "btn btn-sec", type: "submit" }, "Cambiar contraseña");
    const form = h("form", { class: "hoja", novalidate: true },
      h("div", { class: "hoja-cab" }, h("h2", {}, "Tu contraseña"), h("p", {}, "Tu usuario es " + S.principal.slug + ". La contraseña debe tener al menos 8 letras o números.")),
      h("div", { class: "dos-col" },
        h("div", { class: "campo" }, h("label", { for: "clave-nueva" }, "Contraseña nueva"), a),
        h("div", { class: "campo" }, h("label", { for: "clave-repite" }, "Repítela"), b)),
      error, h("div", {}, boton));
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      error.hidden = true;
      const falta = a.value.length < 8 ? "La contraseña debe tener al menos 8 caracteres." : a.value !== b.value ? "Las dos contraseñas no son iguales." : "";
      if (falta) { error.textContent = falta; error.hidden = false; return; }
      boton.disabled = true;
      try { await api.cambiarMiClave(a.value); a.value = ""; b.value = ""; EU.aviso("Contraseña cambiada."); }
      catch (err) { error.textContent = err.message; error.hidden = false; }
      boton.disabled = false;
    });
    return form;
  }

  /* ---------- Arranque ---------- */
  EU.reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Los accesos directos de la app instalada abren una sección: /panel/#suscripcion
  const inicio = location.hash.slice(1);
  if (["pedidos-recibidos", "suscripcion", "paginas", "compartir"].includes(inicio)) S.seccion = inicio;
  // Desde Sonrisas: /panel/#sonrisas=PASE. El pase sirve una vez y se quita de la dirección enseguida
  const pase = /^sonrisas=([\w-]+)$/.exec(inicio);
  if (pase) {
    history.replaceState(null, "", location.pathname + location.search);
    entrarDesdeSonrisas(pase[1]);
  } else if (api.conectado) cargar(); else pantallaEntrada();
  // Desde la portada: /panel/?instalar=1 abre de una vez la ventana para instalar la app
  if (params.get("instalar") && EU.app) { quitarParametro("instalar"); setTimeout(() => EU.app.abrir(), 600); }
})();
