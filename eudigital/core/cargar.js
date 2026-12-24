/* Herramientas de las listas de productos del panel (core/campos.js las pone debajo del título de la lista):
   - «Cargar varios»: sube un Excel o un Word, pega la lista o usa una foto (la foto la lee la IA; lo demás se
     lee aquí mismo, sin gastar cupo). El dueño revisa todo antes: lo nuevo se agrega y a lo que ya tenía se le
     cambia el precio. También baja su lista en Excel para corregirla y volverla a subir.
   - «Cambiar precios»: sube o baja un porcentaje a toda la lista o a una categoría.
   Las dos se pueden deshacer y, como el resto del panel, salen en la página al tocar Guardar.
   EU.herramientasLista({ def, plantilla, raiz, items, opcionesDe, alCambiar, foto }) → un elemento o null. */
(function () {
  "use strict";
  const EU = window.EU, K = window.EU_CATALOGOS;
  if (!EU || !EU.h || !K) return;
  const h = EU.h;
  const tr = (t) => (EU.t ? EU.t(t) : t);
  const sinAcento = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();
  const MAX_DE_UNA = 1000;

  const buscarLista = (P, ruta) => {
    for (const s of (P && P.secciones) || []) for (const c of s.campos || []) if (c && c.tipo === "lista" && c.ruta === ruta) return c;
    return null;
  };
  // Todos los montos de un producto: [{ get, set }] (precio, precio antes, al mayor, presentaciones…)
  function montosDe(it, rutas) {
    const out = [];
    const andar = (o, partes) => {
      if (o == null || typeof o !== "object") return;
      const [k, ...resto] = partes;
      if (k === "*") { if (Array.isArray(o)) o.forEach((_, i) => (resto.length ? andar(o[i], resto) : out.push({ o, k: i }))); return; }
      if (resto.length) andar(o[k], resto); else if (k in o) out.push({ o, k });
    };
    rutas.forEach((r) => andar(it, r.split(".")));
    return out.map(({ o, k }) => ({ o, k, texto: typeof o[k] === "string", v: typeof o[k] === "string" ? (/^\s*[\d.,]+\s*$/.test(o[k]) ? EU.leerDinero(o[k]) : NaN) : Number(o[k]) })).filter((x) => x.v > 0);
  }

  EU.herramientasLista = function (A) {
    const { def, items } = A;
    const campos = (def.campos || []).filter(Boolean);
    // Solo las listas de lo que se vende, no las chiquitas de ajustes (masas, zonas, extras…)
    if (!def.precio || (def.maximo && def.maximo <= 20)) return null;
    const precioClave = typeof def.precio === "string" ? def.precio : "precio";
    const campo = (clave, tipos) => campos.find((c) => c.clave === clave && (!tipos || tipos.includes(c.tipo)));
    const tituloClave = def.titulo || "nombre";
    const defNombre = campo(tituloClave, ["texto"]);
    const conCarga = !!defNombre && !!EU.leerLista;
    const defDesc = campo("desc", ["area", "texto"]) || campo("descripcion", ["area", "texto"]);
    const catDef = campos.find((c) => c.tipo === "selector" && (c.clave === "cat" || c.clave === "categoria" || (def.agrupar && c.clave === def.agrupar.clave)));
    const desdeCat = catDef && ((catDef.opciones && catDef.opciones.desde) || (def.agrupar && def.agrupar.desde));
    const listaCat = desdeCat ? buscarLista(A.plantilla, desdeCat) : null;
    const grupoDef = !catDef && def.agrupar && !def.agrupar.desde ? campo(def.agrupar.clave, ["texto"]) : null; // un grupo escrito a mano
    const catClave = catDef ? catDef.clave : grupoDef ? grupoDef.clave : "";
    const defPres = campos.find((c) => c.tipo === "pares" && c.dinero); // «1 kg · $1.20»: tienen su propio precio
    const nombreDe = (it) => String(typeof def.tituloDe === "function" ? def.tituloDe(it) : (it && it[tituloClave]) || "").trim();
    const maxDesc = defDesc ? defDesc.max || (defDesc.tipo === "texto" ? 200 : 300) : 0;
    const categorias = () => {
      if (catDef) return A.opcionesDe(catDef);
      const v = new Map();
      if (grupoDef) items().forEach((it) => { const g = String((it && it[catClave]) || "").trim(); if (g && !v.has(sinAcento(g))) v.set(sinAcento(g), { id: g, nombre: g }); });
      return [...v.values()];
    };

    const nota = h("div", { class: "carga-nota banda verde", role: "status", hidden: true });
    const btnCargar = conCarga ? h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => abrirCarga() }, "Cargar varios") : null;
    const btnPrecios = h("button", { class: "btn btn-sec btn-chico", type: "button", onclick: () => abrirPrecios() }, "Cambiar precios");
    const el = h("div", { class: "carga" }, h("div", { class: "acciones" }, btnCargar, btnPrecios), nota);
    el._rotular = () => { btnPrecios.hidden = items().filter((it) => it && Number(it[precioClave]) > 0).length < 2; el.hidden = !btnCargar && btnPrecios.hidden && nota.hidden; };

    // Lo que se hizo, con «Deshacer». Solo devuelve lo que sigue como quedó: lo que el dueño tocó después no se pisa
    function avisar(texto, registro) {
      nota.replaceChildren(h("span", {}, texto), " ", h("span", {}, "Revisa y toca «Guardar»."), " ", h("button", { class: "btn-enlace", type: "button", onclick: () => {
        const a = items();
        const nuevos = new Set(registro.nuevos || []);
        for (let i = a.length - 1; i >= 0; i--) if (a[i] && nuevos.has(a[i].id)) a.splice(i, 1);
        (registro.cambios || []).forEach((c) => { if (c.o[c.k] === c.despues) c.o[c.k] = c.antes; });
        const l = listaCat && EU.obtener(A.raiz(), listaCat.ruta);
        if (Array.isArray(l)) for (let i = l.length - 1; i >= 0; i--) if (l[i] && (registro.cats || []).includes(l[i].id) && !a.some((it) => it && String(it[catClave]) === String(l[i].id))) l.splice(i, 1);
        nota.hidden = true;
        A.alCambiar();
        EU.aviso("Listo, quedó como estaba.");
      } }, "Deshacer"));
      nota.hidden = false;
      A.alCambiar();
      nota.scrollIntoView({ block: "center", behavior: EU.reducido ? "auto" : "smooth" });
    }

    /* ---------- Cargar varios ---------- */
    function abrirCarga() {
      const lleno = def.maximo && items().length >= def.maximo;
      EU.modal({
        titulo: "Cargar varios de una vez",
        construir: (m) => {
          const error = h("p", { class: "ia-nota mal", role: "alert", hidden: true });
          const mal = (t) => { error.textContent = t; error.hidden = !t; if (t) error.scrollIntoView({ block: "nearest" }); };
          const archivo = h("input", { type: "file", accept: ".xlsx,.xlsm,.csv,.tsv,.txt,.docx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/csv,text/plain", hidden: true });
          const btnArchivo = h("button", { class: "btn", type: "button", onclick: () => archivo.click() }, "Subir Excel o Word");
          const texto = h("textarea", { class: "entrada", id: "carga-texto", rows: 6, placeholder: tr("Harina de maíz 1 kg - 1,20$") + "\n" + tr("Café molido 250 g - 3$") });
          const usar = (bloques) => {
            if (!EU.productosDeBloques(bloques).productos.length && !bloques.some((b) => b.filas && b.filas.length > 1)) { mal("No encontramos productos ahí. Cada uno va en su fila o en su línea, con el nombre y el precio."); return; }
            m.cerrar();
            revisar(bloques);
          };
          archivo.addEventListener("change", async () => {
            const f = archivo.files && archivo.files[0];
            archivo.value = "";
            if (!f) return;
            mal(""); btnArchivo.disabled = true; btnArchivo.textContent = "Leyendo tu lista…";
            try { usar(await EU.leerLista(f)); }
            catch (e) { mal(e && e.paraElDueno ? e.message : "No pudimos leer ese archivo. Copia la lista y pégala aquí."); }
            finally { btnArchivo.disabled = false; btnArchivo.textContent = "Subir Excel o Word"; }
          });
          const foto = A.foto && A.foto();
          m.cuerpo.append(...[
            lleno ? h("p", { class: "banda ambar" }, "Tu lista está llena: solo podemos cambiar los precios de lo que ya tienes.") : null,
            h("section", { class: "carga-op" }, h("h3", {}, "Un archivo de Excel o Word"),
              h("p", { class: "ayuda" }, "Una fila por producto, con su nombre y su precio. Si tiene categoría y descripción, también las leemos."),
              h("div", { class: "acciones" }, btnArchivo, archivo),
              items().length ? h("p", { class: "ayuda" }, h("span", {}, "¿Quieres corregir lo que ya tienes?"), " ", h("button", { class: "btn-enlace", type: "button", onclick: bajarLista }, "Baja tu lista en Excel"), h("span", {}, ", cámbiala y súbela otra vez.")) : null),
            foto ? h("section", { class: "carga-op" }, h("h3", {}, "Una foto"),
              h("p", { class: "ayuda" }, "La IA lee tu menú o lista de precios. Gasta una lectura de tu plan."),
              h("div", { class: "acciones" }, h("button", { class: "btn btn-sec", type: "button", onclick: () => { m.cerrar(); foto(); } }, "Usar una foto"))) : null,
            h("section", { class: "carga-op" }, h("h3", {}, h("label", { for: "carga-texto" }, "Pegar la lista")),
              h("p", { class: "ayuda" }, "Cópiala de WhatsApp, de tus notas o de un PDF y pégala aquí."),
              texto,
              h("div", { class: "acciones" }, h("button", { class: "btn btn-sec", type: "button", onclick: () => {
                mal("");
                if (!texto.value.trim()) { texto.focus(); mal("Pega primero tu lista."); return; }
                usar(EU.leerTextoLista(texto.value));
              } }, "Leer la lista"))),
            error].filter(Boolean));
        },
      });
    }

    // Lo leído, junto a lo que ya hay: cada fila dice si se agrega, si cambia el precio o si ya está igual
    function preparar(leidos) {
      const porNombre = new Map();
      items().forEach((it) => { const n = it && sinAcento(nombreDe(it)); if (n && !porNombre.has(n)) porNombre.set(n, it); });
      const vistos = new Map(), filas = [];
      let repetidos = 0;
      leidos.slice(0, MAX_DE_UNA).forEach((p) => {
        let nombre = p.nombre;
        ["marca", "presentacion"].forEach((k) => { // lo que la plantilla no tiene como campo va en el nombre
          if (p[k] && !campo(k, ["texto"]) && !sinAcento(nombre).includes(sinAcento(p[k]))) nombre += " " + p[k];
        });
        nombre = nombre.slice(0, defNombre.max || 80).trim();
        const n = sinAcento(nombre);
        if (vistos.has(n)) { repetidos++; return; }
        const it = porNombre.get(n), f = { p, nombre, it, precio: p.precio > 0 ? p.precio : null };
        vistos.set(n, f);
        if (it) {
          const pres = defPres && Array.isArray(it[defPres.clave]) && it[defPres.clave].some((x) => x && String(x[1] || "").trim());
          f.pres = !!pres;
          f.cambia = {};
          if (f.precio && !pres && f.precio !== Number(it[precioClave])) f.cambia[precioClave] = f.precio;
          ["antes", "precioMayor"].forEach((k) => { if (p[k] > 0 && campo(k, ["dinero"]) && Number(it[k]) !== p[k]) f.cambia[k] = p[k]; });
          if (defDesc && p.desc && p.desc.slice(0, maxDesc) !== String(it[defDesc.clave] || "").trim()) f.cambia[defDesc.clave] = p.desc.slice(0, maxDesc);
        }
        filas.push(f);
      });
      return { filas, repetidos, sobran: Math.max(0, leidos.length - MAX_DE_UNA) };
    }

    function revisar(bloques) {
      EU.modal({
        titulo: "Revisa tu lista", ancho: true,
        construir: (m) => {
          let mapa = null, filas = [], abierta = false;
          const zona = h("div", { class: "carga-zona" });
          const btn = h("button", { class: "btn", type: "button", onclick: aplicar });
          const caben = () => (def.maximo ? Math.max(0, def.maximo - items().length) : Infinity);
          const elegidas = () => filas.filter((f) => f.sel);
          function contar() {
            const nuevos = elegidas().filter((f) => !f.it).length, cambios = elegidas().length - nuevos;
            btn.disabled = !(nuevos + cambios);
            btn.textContent = nuevos && cambios ? "Agregar " + nuevos + " y cambiar " + cambios : cambios ? "Cambiar " + cambios : "Agregar " + nuevos;
          }
          function marcar(f, si) {
            if (si && !f.it && !(f.precio > 0)) { f.casilla.checked = false; f.sel = false; if (f.inp) f.inp.focus(); EU.aviso("Ponle el precio primero.", true); contar(); return; }
            if (si && !f.sel && !f.it && elegidas().filter((x) => !x.it).length >= caben()) { f.casilla.checked = false; EU.aviso(caben() === 1 ? "Solo cabe 1 más en tu lista." : "Solo caben " + caben() + " más en tu lista.", true); return; }
            f.sel = si; f.casilla.checked = si; contar();
          }
          function filaDe(f) {
            f.casilla = h("input", { type: "checkbox", checked: f.sel, "aria-label": f.nombre, "data-no-traducir": "" });
            f.casilla.addEventListener("change", () => marcar(f, f.casilla.checked));
            const detalle = [f.p.categoria, f.p.desc].filter(Boolean).join(" · ");
            const der = h("span", { class: "carga-precio" });
            if (!f.it) {
              f.inp = h("input", { class: "entrada", type: "text", inputmode: "decimal", autocomplete: "off", value: f.precio ? K.montoSimple(f.precio, EU.pais) : "", placeholder: "Precio", "aria-label": tr("Precio") + ": " + f.nombre, "data-no-traducir": "" });
              f.inp.placeholder = tr("Precio");
              f.inp.addEventListener("input", () => {
                const n = EU.leerDinero(f.inp.value);
                f.precio = n > 0 ? n : null;
                if (f.precio && !f.sel) marcar(f, true); else if (!f.precio && f.sel) { f.sel = false; f.casilla.checked = false; contar(); }
              });
              der.append(h("span", { "aria-hidden": "true" }, EU.pais.simbolo), f.inp);
            } else if (f.cambia[precioClave] != null) der.append(h("s", {}, EU.dinero(Number(f.it[precioClave]) || 0)), " ", h("b", {}, EU.dinero(f.cambia[precioClave])));
            else der.append(EU.dinero(Number(f.it[precioClave]) || 0));
            const estado = !f.it ? (f.p.bs && !f.p.precio ? "Está en bolívares: escribe el precio" : !f.p.precio ? "Falta el precio" : "")
              : f.pres && f.p.precio && f.p.precio !== Number(f.it[precioClave]) ? "Tiene presentaciones: cámbiale el precio a mano"
                : defDesc && f.cambia[defDesc.clave] != null ? (Object.keys(f.cambia).length > 1 ? "Cambia el precio y la descripción" : "Cambia la descripción") : "";
            return h("div", { class: "carga-fila" }, h("label", {}, f.casilla, h("span", { class: "carga-txt" }, h("b", { "data-no-traducir": "" }, f.nombre),
              detalle ? h("span", { "data-no-traducir": "" }, detalle) : null, estado ? h("span", { class: "carga-estado" }, estado) : null)), der);
          }
          function columnas(r) {
            if (!r.columnas || r.columnas.length < 2) return null;
            const ops = [["", "No usarla"], ["nombre", "Nombre"], ["precio", "Precio"], catClave ? ["categoria", "Categoría"] : null, defDesc ? ["desc", "Descripción"] : null,
              campo("antes", ["dinero"]) ? ["antes", "Precio antes"] : null, campo("precioMayor", ["dinero"]) ? ["precioMayor", "Precio al mayor"] : null,
              campo("codigo", ["texto"]) ? ["codigo", "Código"] : null, ["presentacion", "Presentación"], ["marca", "Marca"]].filter(Boolean);
            const actual = (j) => (Object.keys(r.mapa).find((k) => r.mapa[k] === j) || "");
            const d = h("details", { class: "campo plegable", open: abierta || r.mapa.nombre == null || r.mapa.precio == null },
              h("summary", {}, "¿Leímos mal una columna? Corrígela aquí"),
              h("div", { class: "carga-cols" }, r.columnas.map((c) => {
                const s = h("select", { class: "entrada", "aria-label": c.titulo || c.muestra }, ops.map(([v, t]) => h("option", { value: v, selected: actual(c.j) === v }, t)));
                s.addEventListener("change", () => {
                  const nuevo = Object.assign({}, r.mapa); delete nuevo.bs;
                  Object.keys(nuevo).forEach((k) => { if (nuevo[k] === c.j) delete nuevo[k]; });
                  if (s.value) nuevo[s.value] = c.j;
                  mapa = nuevo; abierta = true; pintar();
                });
                return h("label", { class: "carga-col" }, h("span", { "data-no-traducir": "" }, h("b", {}, c.titulo || c.muestra), c.titulo && c.muestra ? h("span", {}, c.muestra.slice(0, 40)) : null), s);
              })));
            d.addEventListener("toggle", () => { abierta = d.open; });
            return d;
          }
          function pintar() {
            const r = EU.productosDeBloques(bloques, { mapa }), x = preparar(r.productos);
            filas = x.filas;
            let libres = caben();
            filas.forEach((f) => { f.sel = f.it ? Object.keys(f.cambia).length > 0 : f.precio > 0 && libres-- > 0; });
            const nuevas = filas.filter((f) => !f.it), cambian = filas.filter((f) => f.it && Object.keys(f.cambia).length), aMano = filas.filter((f) => f.it && !Object.keys(f.cambia).length && f.pres && f.p.precio && f.p.precio !== Number(f.it[precioClave]));
            const iguales = filas.length - nuevas.length - cambian.length - aMano.length;
            const faltan = nuevas.filter((f) => !f.precio).length, conPrecio = nuevas.filter((f) => f.precio).length;
            const grupo = (titulo, fs, quieta) => (fs.length ? h("section", { class: "carga-grupo" + (quieta ? " quieta" : "") }, h("h3", {}, titulo), fs.map((f) => { const e = filaDe(f); if (quieta) f.casilla.disabled = true; return e; })) : null);
            zona.replaceChildren(...[
              h("p", { class: "ayuda" }, "Quita la marca de lo que no quieras. Nada sale en tu página hasta que toques «Guardar»."),
              columnas(r),
              !filas.length ? h("p", { class: "lista-vacia" }, "Dinos cuál columna es el nombre y cuál es el precio.") : null,
              conPrecio > caben() ? h("p", { class: "banda ambar" }, caben() === 1 ? "Solo cabe 1 más en tu lista." : "Solo caben " + caben() + " más en tu lista.") : null,
              faltan ? h("p", { class: "banda ambar" }, faltan === 1 ? "A 1 le falta el precio. Escríbeselo para poder agregarlo." : "A " + faltan + " les falta el precio. Escríbeselo para poder agregarlos.") : null,
              x.sobran ? h("p", { class: "banda ambar" }, "Leímos los primeros " + MAX_DE_UNA + ". Sube el resto después, en otro archivo.") : null,
              grupo("Nuevos (" + nuevas.length + ")", nuevas),
              grupo("Ya los tienes y cambian (" + cambian.length + ")", cambian),
              grupo("Para cambiar a mano (" + aMano.length + ")", aMano, true),
              iguales ? h("p", { class: "ayuda" }, iguales === 1 ? "1 ya está igual en tu lista." : iguales + " ya están igual en tu lista.") : null,
              x.repetidos ? h("p", { class: "ayuda" }, x.repetidos === 1 ? "1 estaba repetido y lo dejamos una sola vez." : x.repetidos + " estaban repetidos y los dejamos una sola vez.") : null,
            ].filter(Boolean));
            contar();
          }
          function aplicar() {
            const hechas = elegidas(), registro = { nuevos: [], cambios: [], cats: [] }, a = items(), ids = new Set(a.map((y) => y && y.id));
            const nuevos = [];
            hechas.forEach((f) => {
              if (f.it) {
                Object.keys(f.cambia).forEach((k) => { registro.cambios.push({ o: f.it, k, antes: f.it[k], despues: f.cambia[k] }); f.it[k] = f.cambia[k]; });
                return;
              }
              nuevos.push(crear(f, ids, registro));
            });
            if (def.alFinal === false) a.unshift(...nuevos); else a.push(...nuevos);
            registro.nuevos = nuevos.map((x) => x.id);
            m.cerrar();
            const n = nuevos.length, c = hechas.length - n;
            avisar(n && c ? "Listo: agregaste " + n + " y cambiaste " + c + "." : c ? (c === 1 ? "Listo: cambiaste 1." : "Listo: cambiaste " + c + ".") : n === 1 ? "Listo: agregaste 1." : "Listo: agregaste " + n + ".", registro);
          }
          m.cuerpo.append(zona);
          m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: () => m.cerrar() }, "Cancelar"), btn);
          pintar();
        },
      });
    }

    function crear(f, ids, registro) {
      const it = EU.clonar(def.nuevo || {}), p = f.p;
      // Como un producto hecho a mano: los montos de muestra, en la moneda del país
      if (EU.pais && EU.pais.factor !== 1) K.escalarPrecios(it, K.rutasDeCampos(def.campos), EU.pais);
      do { it.id = (def.prefijoId || "i") + "-" + EU.claveAzar(5); } while (ids.has(it.id));
      ids.add(it.id);
      it[tituloClave] = f.nombre;
      it[precioClave] = f.precio;
      if (defDesc) it[defDesc.clave] = String(p.desc || "").slice(0, maxDesc);
      ["antes", "precioMayor"].forEach((k) => { if (campo(k, ["dinero"])) it[k] = p[k] > 0 ? p[k] : 0; });
      ["codigo", "presentacion", "marca"].forEach((k) => { const c = campo(k, ["texto"]); if (c && p[k]) it[k] = p[k].slice(0, c.max || 60); });
      const t = campo("tallas", ["etiquetas", "multi"]);
      if (t && p.tallas) {
        const v = p.tallas.split(/[,;/|]|\s+-\s+|\s+/).map((x) => x.trim()).filter(Boolean).slice(0, 20);
        const ops = t.tipo === "multi" ? A.opcionesDe(t) : null;
        const r = ops ? v.map((x) => (ops.find((o) => sinAcento(o.nombre) === sinAcento(x) || sinAcento(o.id) === sinAcento(x)) || {}).id).filter(Boolean) : v;
        if (r.length) it.tallas = r;
      }
      if (catClave) { const c = categoriaDe(p.categoria, registro); if (c != null) it[catClave] = c; }
      campos.forEach((c) => { if (c.tipo === "selector" && it[c.clave] == null) { const o = A.opcionesDe(c)[0]; if (o) it[c.clave] = o.id; } });
      return it;
    }
    // La categoría con ese nombre; si no existe se crea (con «MAYÚSCULAS» pasadas a «Mayúsculas»)
    function categoriaDe(nombre, registro) {
      const n = sinAcento(nombre), ops = categorias();
      const o = n && ops.find((c) => sinAcento(c.nombre) === n);
      if (o) return o.id;
      let t = String(nombre || "").trim();
      if (t.length > 3 && t === t.toUpperCase()) t = t.charAt(0) + t.slice(1).toLowerCase();
      if (n && grupoDef) return t.slice(0, grupoDef.max || 30);
      if (n && listaCat) {
        let l = EU.obtener(A.raiz(), listaCat.ruta);
        if (!Array.isArray(l)) { l = []; EU.poner(A.raiz(), listaCat.ruta, l); }
        if (!listaCat.maximo || l.length < listaCat.maximo) {
          const c = EU.clonar(listaCat.nuevo || {}), cl = listaCat.titulo || "nombre", dn = (listaCat.campos || []).find((x) => x && x.clave === cl);
          do { c.id = (listaCat.prefijoId || "cat") + "-" + EU.claveAzar(5); } while (l.some((x) => x && x.id === c.id));
          c[cl] = t.slice(0, (dn && dn.max) || 40);
          l.push(c); registro.cats.push(c.id);
          return c.id;
        }
      }
      return ops[0] ? ops[0].id : null;
    }

    // Su lista en Excel, con los mismos títulos que después sabe leer
    function bajarLista() {
      const nombreCat = new Map(categorias().map((c) => [String(c.id), c.nombre]));
      const cols = [["Nombre", 34, (it) => nombreDe(it)], ["Precio", 12, (it) => ({ v: Number(it[precioClave]) || 0, e: EU.pais.decimales === 0 ? "" : "dinero" })],
        campo("antes", ["dinero"]) ? ["Precio antes", 14, (it) => (it.antes > 0 ? { v: Number(it.antes), e: EU.pais.decimales === 0 ? "" : "dinero" } : "")] : null,
        campo("precioMayor", ["dinero"]) ? ["Precio al mayor", 16, (it) => (it.precioMayor > 0 ? { v: Number(it.precioMayor), e: EU.pais.decimales === 0 ? "" : "dinero" } : "")] : null,
        catClave ? ["Categoría", 22, (it) => nombreCat.get(String(it[catClave])) || ""] : null,
        defDesc ? ["Descripción", 60, (it) => String(it[defDesc.clave] || "")] : null,
        campo("codigo", ["texto"]) ? ["Código", 16, (it) => String(it.codigo || "")] : null,
        campo("presentacion", ["texto"]) ? ["Presentación", 18, (it) => String(it.presentacion || "")] : null].filter(Boolean);
      const filas = [cols.map((c) => ({ v: tr(c[0]), e: "encabezado" }))].concat(items().filter((it) => it && nombreDe(it)).map((it) => cols.map((c) => c[2](it))));
      EU.entregarArchivo(EU.xlsx([{ nombre: tr("Mi lista"), filas, anchos: cols.map((c) => c[1]) }]), EU.slug(tr("Mi lista de precios")) + ".xlsx");
    }

    /* ---------- Cambiar precios ---------- */
    function abrirPrecios() {
      const rutas = K.rutasDeCampos(def.campos), entero = EU.pais.decimales === 0;
      const S = { sube: true, pct: 10, cat: "", red: entero ? 1 : 0.01 };
      const cats = catClave ? categorias().filter((c) => items().some((it) => it && String(it[catClave]) === String(c.id))) : [];
      const enCat = () => items().filter((it) => it && (!S.cat || String(it[catClave]) === S.cat));
      const nuevo = (v) => {
        const x = v * (1 + (S.sube ? S.pct : -S.pct) / 100);
        const r = Math.round((x + 1e-9) / S.red) * S.red;
        return Math.max(S.red, entero ? Math.round(r) : Math.round(r * 100) / 100); // nunca llega a 0
      };
      EU.modal({
        titulo: "Cambiar precios",
        construir: (m) => {
          const seg = h("div", { class: "segmento", role: "group", "aria-label": "Subir o bajar" }, [[true, "Subir precios"], [false, "Bajar precios"]].map(([v, t]) => h("button", { type: "button", "data-v": String(v), onclick: () => { S.sube = v; pintar(); } }, t)));
          const chips = h("div", { class: "carga-pct", role: "group", "aria-label": "Porcentaje" }, [5, 10, 15, 20, 30].map((n) => h("button", { type: "button", "data-v": n, "data-no-traducir": "", onclick: () => { S.pct = n; otro.value = String(n); pintar(); } }, n + "%")));
          const otro = h("input", { class: "entrada", id: "precios-pct", type: "text", inputmode: "decimal", autocomplete: "off", value: "10" });
          otro.addEventListener("input", () => { const n = Number(otro.value.replace("%", "").replace(",", ".").trim()); S.pct = otro.value.trim() && Number.isFinite(n) ? n : NaN; pintar(); });
          const selCat = cats.length > 1 ? h("select", { class: "entrada", id: "precios-cat" }, h("option", { value: "" }, "Toda la lista"), cats.map((c) => h("option", { value: c.id }, c.nombre))) : null;
          if (selCat) selCat.addEventListener("change", () => { S.cat = selCat.value; pintar(); });
          const reds = entero ? [[1, "Exacto"], [10, "De 10 en 10"], [100, "De 100 en 100"], [1000, "De 1.000 en 1.000"]] : [[0.01, "Exacto, con céntimos"], [0.1, "De 10 en 10 céntimos"], [0.5, "De 50 en 50 céntimos"], [1, "Sin céntimos"]];
          const selRed = h("select", { class: "entrada", id: "precios-red" }, reds.map(([v, t]) => h("option", { value: v }, t)));
          selRed.addEventListener("change", () => { S.red = Number(selRed.value); pintar(); });
          const error = h("p", { class: "error-campo", role: "alert", hidden: true });
          const vista = h("div", { class: "carga-grupo precios-vista", "aria-live": "polite" });
          const btn = h("button", { class: "btn", type: "button" });
          function pintar() {
            seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === String(S.sube))));
            chips.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.v) === S.pct)));
            const tope = S.sube ? 500 : 90, bien = S.pct > 0 && S.pct <= tope;
            error.textContent = bien ? "" : "Escribe un número entre 1 y " + tope + "."; error.hidden = bien;
            const con = bien ? enCat().map((it) => ({ it, ms: montosDe(it, rutas) })).filter((x) => x.ms.length) : [];
            vista.replaceChildren(...con.map(({ it, ms }) => {
              const p = ms.find((x) => x.o === it && x.k === precioClave) || ms[0];
              return h("div", { class: "carga-fila" }, h("span", { class: "carga-txt" }, h("b", { "data-no-traducir": "" }, nombreDe(it) || "—")),
                h("span", { class: "carga-precio" }, h("s", {}, EU.dinero(p.v)), " ", h("b", {}, EU.dinero(nuevo(p.v)))));
            }));
            btn.disabled = !con.length;
            btn.textContent = con.length === 1 ? "Cambiar 1 precio" : "Cambiar " + con.length + " precios";
            btn.onclick = () => {
              const cambios = [];
              con.forEach(({ ms }) => ms.forEach((x) => {
                const n = nuevo(x.v), despues = x.texto ? K.montoSimple(n, EU.pais) : n;
                if (despues !== x.o[x.k]) { cambios.push({ o: x.o, k: x.k, antes: x.o[x.k], despues }); x.o[x.k] = despues; }
              }));
              m.cerrar();
              const pct = String(S.pct).replace(".", ",") + "%";
              avisar(S.sube ? "Listo: subiste " + pct + " a " + con.length + "." : "Listo: bajaste " + pct + " a " + con.length + ".", { cambios });
            };
          }
          m.cuerpo.append(...[seg,
            h("div", { class: "campo" }, h("label", { for: "precios-pct" }, "¿Cuánto?"), chips, h("div", { class: "carga-otro" }, otro, h("span", { "aria-hidden": "true" }, "%")), error),
            selCat ? h("div", { class: "campo" }, h("label", { for: "precios-cat" }, "¿A qué?"), selCat) : null,
            h("div", { class: "campo" }, h("label", { for: "precios-red" }, "Redondear"), selRed),
            h("p", { class: "ayuda" }, "Así quedan. También cambian el precio de antes, el de al mayor y el de cada presentación, si los usas."),
            vista].filter(Boolean));
          m.pie.append(h("button", { class: "btn btn-sec", type: "button", onclick: () => m.cerrar() }, "Cancelar"), btn);
          pintar();
        },
      });
    }
    return el;
  };
})();
