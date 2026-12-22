/* Cliente mínimo de Supabase, sin librerías: sesión, tablas, funciones y archivos.
   Lo usan el panel del cliente y el panel de Tiendo. */
(function () {
  "use strict";
  const C = window.EU_CONFIG;
  const EU = (window.EU = window.EU || {});
  const BASE = C.supabaseUrl.replace(/\/+$/, "");

  const MENSAJES = {
    invalid_credentials: "La contraseña no es correcta.",
    "Invalid login credentials": "La contraseña no es correcta.",
    same_password: "La contraseña nueva es igual a la anterior.",
    weak_password: "Esa contraseña es muy débil. Usa al menos 8 caracteres.",
    over_request_rate_limit: "Demasiados intentos. Espera un minuto y vuelve a intentar.",
    "JWT expired": "Tu sesión venció. Vuelve a entrar.",
    "23505": "Ese usuario ya existe. Elige otro.",
    "42501": "No tienes permiso para hacer eso.",
  };

  class ErrorApi extends Error {
    constructor(mensaje, status, codigo) { super(mensaje); this.status = status; this.codigo = codigo; }
  }
  EU.ErrorApi = ErrorApi;

  async function leerError(res) {
    let j = null;
    try { j = await res.json(); } catch (_) { /* sin cuerpo */ }
    const codigo = String((j && (j.error_code || j.code || j.error)) || "");
    let msg = (j && (j.msg || j.message || j.error_description || j.error)) || "Error " + res.status;
    if (MENSAJES[codigo]) msg = MENSAJES[codigo];
    else if (MENSAJES[msg]) msg = MENSAJES[msg];
    if (res.status === 413) msg = "El archivo es muy pesado.";
    if (/mime type .* is not supported/i.test(msg)) msg = "Ese tipo de archivo no se puede subir. Usa una foto JPG, PNG o WebP.";
    return new ErrorApi(msg, res.status, codigo);
  }

  /* Lo que la persona escribe en «Usuario» → su usuario. Así entra aunque escriba el nombre del negocio
     («Alele Makeup» → alele-makeup), pegue el enlace de su página (tiendo.store/?n=alele-makeup o
     alele-makeup.tiendo.store) o ponga @ delante como en Instagram. Un usuario bien escrito no se toca
     (los que creó el administrador pueden tener dos guiones seguidos) y un correo de otro lado sale tal cual. */
  EU.usuarioDe = function (texto) {
    let u = String(texto || "").trim().toLowerCase();
    const base = String(C.dominioBase || "").toLowerCase();
    const enlace = /[?&#](?:n|u)=([^&#\s]+)/.exec(u);
    if (enlace) {
      try { u = decodeURIComponent(enlace[1]).trim(); } catch (_) { u = enlace[1]; }
    } else if (base) {
      const host = u.replace(/^https?:\/\//, "").split(/[/?#:]/)[0];
      const sub = host.endsWith("." + base) ? host.slice(0, -(base.length + 1)) : "";
      if (sub && !/^(www|app|panel|admin)$/.test(sub)) u = sub;
    }
    if (u.charAt(0) === "@") u = u.slice(1);
    const propio = "@" + String(C.dominioCorreo || "").toLowerCase();
    if (propio.length > 1 && u.endsWith(propio)) u = u.slice(0, -propio.length);
    if (u.includes("@") || /^[a-z0-9-]*$/.test(u)) return u;
    return EU.slug ? EU.slug(u) : u.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  };
  /* El enlace de la página de un negocio: su dominio propio, o su nombre delante del de la plataforma
     (alele.tiendo.store), así el cliente ve primero el nombre del negocio. En una copia de prueba
     (localhost, vercel.app) no hay subdominios y queda ?n=usuario. */
  EU.enlaceNegocio = function (slug, dominio) {
    if (dominio) return "https://" + dominio + "/";
    const base = String(C.dominioBase || "").toLowerCase();
    const host = location.hostname.toLowerCase();
    if (base && (host === base || host.endsWith("." + base))) return "https://" + encodeURIComponent(slug) + "." + base + "/";
    return location.origin + "/?n=" + encodeURIComponent(slug);
  };
  // Lo mismo para mostrarlo escrito (sin https:// ni la barra del final)
  EU.enlaceVisible = function (slug) {
    return EU.enlaceNegocio(slug).replace(/^https?:\/\//, "").replace(/\/$/, "");
  };
  EU.correoDe = function (usuario) {
    const u = EU.usuarioDe(usuario);
    return u.includes("@") ? u : u + "@" + C.dominioCorreo;
  };

  /* Crea un cliente con su propia sesión guardada.
     almacen: "local" (queda abierta en el teléfono) o "sesion" (se cierra al cerrar la pestaña).
     exigeSesion: el panel y el administrador no siguen como visitantes cuando la sesión no se pudo renovar
     (abrirían el panel a medias, sin poder guardar): avisan por qué, para volver a intentar o volver a entrar. */
  EU.crearApi = function ({ llave, almacen = "local", exigeSesion = false }) {
    const store = (() => {
      try { return almacen === "sesion" ? window.sessionStorage : window.localStorage; } catch (_) { return null; }
    })();
    const leer = () => { try { return JSON.parse(store.getItem(llave)) || null; } catch (_) { return null; } };
    let sesion = leer();
    let refrescando = null;
    let fallo = null; // por qué no se pudo renovar la última vez, cuando se puede volver a intentar
    const sinConexion = () => new ErrorApi("No hay conexión. Revisa tu internet e intenta de nuevo.", 0, "red");
    // Si la sesión no se pudo renovar por la conexión o por demasiados intentos, sigue guardada y se puede volver
    // a intentar; si el token ya no servía (vencido o revocado al cambiar la contraseña), hay que volver a entrar.
    const sinSesion = () => (sesion && fallo) || new ErrorApi("Tu sesión venció. Vuelve a entrar.", 401, "sesion_vencida");
    // Otra pestaña (o la app instalada) pudo haberla renovado ya: su token nuevo sirve y el nuestro quedó usado
    function otraMasNueva() {
      const g = leer();
      return g && g.refresco && sesion && g.uid === sesion.uid && g.refresco !== sesion.refresco ? g : null;
    }

    function guardar(s) {
      sesion = s;
      try { if (s) store.setItem(llave, JSON.stringify(s)); else store.removeItem(llave); } catch (_) { /* sin almacenamiento */ }
    }
    function aSesion(r) {
      return {
        token: r.access_token, refresco: r.refresh_token,
        vence: Date.now() + (r.expires_in || 3600) * 1000,
        uid: r.user && r.user.id, correo: r.user && r.user.email,
      };
    }

    async function refrescar() {
      if (!sesion || !sesion.refresco) return false;
      if (refrescando) return refrescando;
      refrescando = (async () => {
        fallo = null;
        try {
          for (let vuelta = 0; vuelta < 2; vuelta++) {
            const otra = otraMasNueva();
            if (otra) { sesion = otra; if (Date.now() < otra.vence - 60000) return true; }
            const res = await fetch(BASE + "/auth/v1/token?grant_type=refresh_token", {
              method: "POST",
              headers: { apikey: C.supabaseKey, "Content-Type": "application/json" },
              body: JSON.stringify({ refresh_token: sesion.refresco }),
            });
            if (res.ok) { guardar(aSesion(await res.json())); return true; }
            // «Demasiados intentos» o una falla del servidor no cierran la sesión: se vuelve a intentar después
            if (res.status !== 400 && res.status !== 401 && res.status !== 403) { fallo = res.status === 429 ? await leerError(res) : sinConexion(); return false; }
            // El token ya no sirve: se cierra, salvo que otra pestaña haya guardado uno nuevo mientras tanto
            if (!otraMasNueva()) { guardar(null); return false; }
          }
          return false;
        } catch (_) { fallo = sinConexion(); return false; }
      })();
      const ok = await refrescando;
      refrescando = null;
      return ok;
    }

    async function token() {
      if (!sesion) return null;
      if (Date.now() < sesion.vence - 60000) return sesion.token;
      return (await refrescar()) ? sesion.token : null;
    }

    async function pedir(url, op = {}, reintento = false) {
      const headers = Object.assign({ apikey: C.supabaseKey }, op.headers || {});
      const habia = !!sesion;
      const t = await token();
      if (!t && habia && exigeSesion) throw sinSesion();
      headers.Authorization = "Bearer " + (t || C.supabaseKey);
      let res;
      try { res = await fetch(url, Object.assign({}, op, { headers })); }
      catch (_) { throw sinConexion(); }
      if (res.status === 401 && sesion && !reintento) {
        if (await refrescar()) return pedir(url, op, true);
        if (exigeSesion) throw sinSesion();
      }
      if (!res.ok) throw await leerError(res);
      return res;
    }
    const json = async (res) => { const t = await res.text(); return t ? JSON.parse(t) : null; };
    const rest = (ruta) => BASE + "/rest/v1/" + ruta;
    const JSONH = { "Content-Type": "application/json" };

    return {
      get sesion() { return sesion; },
      get conectado() { return !!sesion; },

      async entrar(usuario, clave) {
        let res;
        try {
          res = await fetch(BASE + "/auth/v1/token?grant_type=password", {
            method: "POST",
            headers: { apikey: C.supabaseKey, "Content-Type": "application/json" },
            body: JSON.stringify({ email: EU.correoDe(usuario), password: clave }),
          });
        } catch (_) { throw new ErrorApi("No hay conexión. Revisa tu internet e intenta de nuevo.", 0, "red"); }
        if (!res.ok) throw await leerError(res);
        fallo = null;
        guardar(aSesion(await res.json()));
        return sesion;
      },
      // Doctores del plan Pro de Sonrisas: entran con un pase de un solo uso, sin contraseña (función eu-sonrisas)
      async entrarSonrisas(pase) {
        let res;
        try {
          res = await fetch(BASE + "/functions/v1/eu-sonrisas", {
            method: "POST",
            headers: Object.assign({ apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey }, JSONH),
            body: JSON.stringify({ accion: "entrar", pase }),
          });
        } catch (_) { throw new ErrorApi("No hay conexión. Revisa tu internet e intenta de nuevo.", 0, "red"); }
        if (!res.ok) throw await leerError(res);
        const r = await res.json();
        fallo = null;
        guardar(aSesion(r.sesion));
        return { usuario: r.usuario, nueva: !!r.nueva };
      },
      async salir() {
        const s = sesion;
        guardar(null);
        if (s) {
          try { await fetch(BASE + "/auth/v1/logout", { method: "POST", headers: { apikey: C.supabaseKey, Authorization: "Bearer " + s.token } }); }
          catch (_) { /* da igual: la sesión local ya se borró */ }
        }
      },
      async cambiarMiClave(nueva) {
        await pedir(BASE + "/auth/v1/user", { method: "PUT", headers: JSONH, body: JSON.stringify({ password: nueva }) });
      },

      async select(tabla, consulta) { return json(await pedir(rest(tabla + "?" + consulta))); },
      async insertar(tabla, filas) {
        return json(await pedir(rest(tabla), { method: "POST", headers: Object.assign({ Prefer: "return=representation" }, JSONH), body: JSON.stringify(filas) }));
      },
      async actualizar(tabla, filtro, cambios) {
        return json(await pedir(rest(tabla + "?" + filtro), { method: "PATCH", headers: Object.assign({ Prefer: "return=representation" }, JSONH), body: JSON.stringify(cambios) }));
      },
      async guardarFila(tabla, fila, conflicto) {
        return json(await pedir(rest(tabla + "?on_conflict=" + conflicto), {
          method: "POST", headers: Object.assign({ Prefer: "resolution=merge-duplicates,return=representation" }, JSONH), body: JSON.stringify(fila),
        }));
      },
      async borrar(tabla, filtro) { await pedir(rest(tabla + "?" + filtro), { method: "DELETE" }); },
      // Funciones del servidor (Supabase Edge Functions), con la sesión de quien llama
      async funcion(nombre, cuerpo) {
        return json(await pedir(BASE + "/functions/v1/" + nombre, { method: "POST", headers: JSONH, body: JSON.stringify(cuerpo || {}) }));
      },
      async rpc(funcion, args) {
        return json(await pedir(rest("rpc/" + funcion), { method: "POST", headers: JSONH, body: JSON.stringify(args || {}) }));
      },

      async subir(bucket, ruta, blob) {
        await pedir(BASE + "/storage/v1/object/" + bucket + "/" + ruta, {
          method: "POST",
          headers: { "Content-Type": blob.type || "application/octet-stream", "x-upsert": "false", "cache-control": "max-age=31536000" },
          body: blob,
        });
        return ruta;
      },
      urlPublica(bucket, ruta) { return BASE + "/storage/v1/object/public/" + bucket + "/" + ruta; },
      async listar(bucket, carpeta) {
        return json(await pedir(BASE + "/storage/v1/object/list/" + bucket, {
          method: "POST", headers: JSONH, body: JSON.stringify({ prefix: carpeta, limit: 1000, offset: 0 }),
        }));
      },
      async borrarArchivos(bucket, rutas) {
        if (!rutas.length) return;
        await pedir(BASE + "/storage/v1/object/" + bucket, { method: "DELETE", headers: JSONH, body: JSON.stringify({ prefixes: rutas }) });
      },
      async descargar(bucket, ruta) {
        return (await pedir(BASE + "/storage/v1/object/authenticated/" + bucket + "/" + ruta)).blob();
      },
    };
  };

  /* Achica la foto en el teléfono antes de subirla (WebP, máximo `max` px de lado). */
  EU.comprimirImagen = async function (archivo, { max = 1200, calidad = 0.82 } = {}) {
    if (!/^image\//.test(archivo.type)) return archivo;
    let img;
    try {
      img = await createImageBitmap(archivo);
    } catch (_) {
      img = await new Promise((ok, mal) => {
        const i = new Image();
        i.onload = () => ok(i);
        i.onerror = () => mal(new ErrorApi("No se pudo leer esa imagen. Prueba con otra foto.", 0, "imagen"));
        i.src = URL.createObjectURL(archivo);
      });
    }
    const w0 = img.width || img.naturalWidth, h0 = img.height || img.naturalHeight;
    const k = Math.min(1, max / Math.max(w0, h0));
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(w0 * k));
    cv.height = Math.max(1, Math.round(h0 * k));
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    const aBlob = (tipo) => new Promise((ok) => cv.toBlob(ok, tipo, calidad));
    let blob = await aBlob("image/webp");
    if (!blob || blob.type !== "image/webp") blob = await aBlob(archivo.type === "image/png" ? "image/png" : "image/jpeg");
    return blob;
  };

  EU.extension = (blob) => ({ "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "application/pdf": "pdf" }[blob.type] || "bin");
  EU.idNuevo = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
})();
