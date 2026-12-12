/* IA en el panel: la función eu-ia (con Google y la base simulados) y los botones del editor del panel.
   La parte de la base (cupos, topes, permisos) se prueba de verdad en ia-base.test.js. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const { RAIZ, afirmar, igual, contexto, supabase, errores, sesionPanel, sesionAdmin, basePanel, sinErrores } = require("./lib/comun");

const DUENO = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const PAGINA = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

/* ---------- El panel con la función eu-ia simulada ---------- */
// «respuestas» por acción: un objeto { body, status } o una función (cuerpo) → { body, status }
function iaSimulada(op) {
  const S = Object.assign({ saldo: { lista: true, activa: true, plan: "basico", texto: { usados: 4, limite: 30 }, renueva: "2027-01-01" }, pedidos: [], respuestas: {} }, op);
  S.manejar = (q) => {
    if (!q.url.includes("/functions/v1/eu-ia")) return null;
    const b = q.cuerpo || {};
    S.pedidos.push(b);
    if (b.accion === "saldo") return { body: S.saldo };
    const r = S.respuestas[b.accion];
    return (typeof r === "function" ? r(b) : r) || { status: 502, body: { error: "La IA no respondió esta vez. Intenta de nuevo; no se gastó de tu cupo." } };
  };
  return S;
}
// Bodegón con tres productos: dos sin descripción y uno con la suya
const BODEGON = {
  negocio: { whatsapp: "584141234567" },
  catalogo: {
    categorias: [{ id: "c1", nombre: "Víveres", dibujo: "otro", nota: "" }],
    productos: [
      { id: "p1", cat: "c1", nombre: "Harina de maíz", desc: "", precio: 1.2, antes: 0, presentaciones: [["1 kg", "1.20"]], dibujo: "otro", foto: "" },
      { id: "p2", cat: "c1", nombre: "Queso llanero", desc: "", precio: 4, antes: 0, presentaciones: [], dibujo: "otro", foto: "" },
      { id: "p3", cat: "c1", nombre: "Café molido", desc: "Tostado oscuro, de Lara.", precio: 3, antes: 0, presentaciones: [], dibujo: "otro", foto: "" },
    ],
  },
};
async function abrirPanel(ctx, ruta) {
  const p = await ctx.newPage(), errs = errores(p);
  await sesionPanel(p);
  await p.goto(ruta, { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
  return { p, errs };
}
const pestana = async (p, nombre) => { await p.locator(".pnl-nav-in button").filter({ hasText: nombre }).first().click(); await p.waitForTimeout(500); };
const textoDe = async (loc) => (await loc.innerText()).replace(/\s+/g, " ").trim();

/* ---------- La función eu-ia con un Deno de mentira ---------- */
async function cargarFuncion(entorno) {
  const tmp = path.join(os.tmpdir(), "eu-ia-" + process.pid + "-" + Date.now() + ".mjs");
  fs.writeFileSync(tmp, fs.readFileSync(path.join(RAIZ, "supabase", "functions", "eu-ia", "index.ts"), "utf8"));
  globalThis.Deno = { env: { get: (k) => entorno[k] || "" }, serve: () => {} };
  try { return await import(pathToFileURL(tmp).href); } finally { fs.rmSync(tmp, { force: true }); }
}

// Google y Supabase simulados. «gemini» es la lista de respuestas que va dando Google, en orden.
function simular(op) {
  const S = Object.assign({ gemini: [], llamadas: [], googles: [], cerrados: [], fallas: [], reservas: 0, sitio: { nombre: "Farmacia Sol", plantilla: "farmacia", negocio: { pais: "CO", eslogan: "Tu farmacia del barrio" } } }, op);
  const json = (obj, status) => new Response(JSON.stringify(obj), { status: status || 200 });
  globalThis.fetch = async (url, o) => {
    url = String(url); o = o || {};
    const cuerpo = o.body ? JSON.parse(o.body) : null;
    S.llamadas.push(url);
    if (url === "https://sb.prueba/auth/v1/user") return o.headers.Authorization === "Bearer token-dueno" ? json({ id: DUENO }) : json({}, 401);
    if (url.startsWith("https://sb.prueba/rest/v1/eu_sitios")) {
      afirmar(o.headers.Authorization === "Bearer servicio", "los datos del negocio se leen con la llave del servidor");
      return json(S.sitio ? [S.sitio] : []);
    }
    if (url === "https://sb.prueba/rest/v1/rpc/eu_ia_saldo") {
      igual([o.headers.Authorization, o.headers.apikey], ["Bearer token-dueno", "anon"], "el saldo se pide con la sesión del dueño");
      return json({ activa: true, plan: "basico", texto: { usados: 4, limite: 30 }, renueva: "2027-01-01" });
    }
    if (url === "https://sb.prueba/rest/v1/rpc/eu_ia_reservar") {
      igual(o.headers.Authorization, "Bearer servicio", "reservar va con la llave del servidor");
      igual([cuerpo.p_usuario, cuerpo.p_pagina, cuerpo.p_tipo], [DUENO, PAGINA, S.tipo || "texto"], "reserva del dueño para su página");
      S.reservas++;
      if (S.sinCupo) return json({ code: "P0001", message: S.sinCupo === true ? "Ya usaste los 30 textos con IA de este mes. Se renuevan el día 1. Con el plan Pro tienes más." : S.sinCupo }, 400);
      if (S.tipo === "menu") return json({ id: 78, plan: "basico", restantes: 1, limite: 2, modelo: "modelo-texto", precioEntrada: 0.3, precioSalida: 2.5 });
      if (S.tipo === "colores") return json({ id: 79, plan: "basico", restantes: 4, limite: 5, modelo: "modelo-texto", precioEntrada: 0.3, precioSalida: 2.5 });
      return json({ id: 77, plan: "basico", restantes: 25, limite: 30, modelo: "modelo-texto", precioEntrada: 0.3, precioSalida: 2.5 });
    }
    if (url === "https://sb.prueba/rest/v1/rpc/eu_ia_terminar") { S.cerrados.push(cuerpo); return new Response(null, { status: 204 }); }
    if (url === "https://sb.prueba/rest/v1/rpc/eu_reportar_falla") { S.fallas.push(cuerpo); return new Response(null, { status: 204 }); }
    if (url.startsWith("https://generativelanguage.googleapis.com/")) {
      S.googles.push({ url, headers: o.headers, cuerpo });
      const r = S.gemini.shift();
      if (!r) throw new Error("Google no debía recibir otro pedido");
      if (r.red) throw new TypeError("fetch failed");
      return json(r.cuerpo, r.status);
    }
    throw new Error("dirección inesperada: " + url);
  };
  return S;
}
const respuestaGemini = (datos, uso) => ({ cuerpo: { candidates: [{ content: { parts: [{ text: typeof datos === "string" ? datos : JSON.stringify(datos) }] }, finishReason: "STOP" }], usageMetadata: Object.assign({ promptTokenCount: 1000, candidatesTokenCount: 500 }, uso) } });

async function conFuncion(entorno, fn) {
  const original = globalThis.fetch;
  try {
    const mod = await cargarFuncion(Object.assign({ SUPABASE_URL: "https://sb.prueba", SUPABASE_SERVICE_ROLE_KEY: "servicio", SUPABASE_ANON_KEY: "anon" }, entorno));
    const pedir = async (cuerpo, token) => {
      const r = await mod.atender(new Request("https://f/eu-ia", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, token === null ? {} : { Authorization: "Bearer " + (token || "token-dueno") }), body: JSON.stringify(Object.assign({ pagina: PAGINA }, cuerpo)) }));
      return { status: r.status, cuerpo: await r.json() };
    };
    await fn(pedir, mod);
  } finally { globalThis.fetch = original; delete globalThis.Deno; }
}

module.exports = [
  {
    nombre: "IA (función): sin la clave de Gemini el panel no ofrece la IA y no se aparta nada; con la clave, el saldo sale de la base",
    async fn() {
      await conFuncion({}, async (pedir) => {
        const S = simular();
        igual((await pedir({ accion: "saldo" })).cuerpo, { lista: false }, "sin clave: la IA no está lista");
        igual((await pedir({ accion: "lista", pagina: "" })).cuerpo, { lista: false }, "el admin ve que falta la clave");
        const r = await pedir({ accion: "descripciones", productos: [{ id: "p1", nombre: "Acetaminofén 500 mg" }] });
        igual([r.status, r.cuerpo.code], [503, "ia_no_lista"], "sin clave no se escribe");
        igual(S.reservas, 0, "y no se gastó cupo");
      });
      await conFuncion({ GEMINI_API_KEY: "clave-de-prueba" }, async (pedir) => {
        simular();
        const r = await pedir({ accion: "saldo" });
        igual(r.cuerpo, { lista: true, activa: true, plan: "basico", texto: { usados: 4, limite: 30 }, renueva: "2027-01-01" }, "saldo del mes");
        igual((await pedir({ accion: "lista", pagina: "" })).cuerpo, { lista: true }, "y que la clave ya está");
        igual((await pedir({ accion: "saldo", pagina: "otra" })).status, 400, "página inválida");
        igual((await pedir({ accion: "descripciones", productos: [{ id: "p1", nombre: "X" }] }, null)).status, 401, "sin sesión");
        igual((await pedir({ accion: "descripciones", productos: [{ id: "p1", nombre: "" }] })).status, 400, "sin nombre no hay qué describir");
        igual((await pedir({ accion: "inventada" })).status, 400, "acción desconocida");
      });
    },
  },
  {
    nombre: "IA (función): descripciones con el negocio y los cuidados del rubro; la respuesta sale limpia y el costo queda anotado",
    async fn() {
      await conFuncion({ GEMINI_API_KEY: "clave-de-prueba" }, async (pedir) => {
        const S = simular({
          gemini: [respuestaGemini({ textos: [
            { id: "p1", texto: "«Alivia el dolor de cabeza y la fiebre. **Caja** con 10 tabletas.»" },
            { id: "p2", texto: "Pañales suaves para que tu bebé duerma tranquilo toda la noche. Ajuste cómodo que no marca la piel y absorción pensada para durar muchas horas sin escapes ni irritaciones molestas." },
            { id: "intruso", texto: "No lo pedí" },
          ] }, { thoughtsTokenCount: 100 })],
        });
        const r = await pedir({ accion: "descripciones", item: "producto", max: 120, productos: [
          { id: "p1", nombre: "Acetaminofén 500 mg", categoria: "Dolor y fiebre", detalles: "Presentación: caja x 10", actual: "" },
          { id: "p2", nombre: "Pañales etapa 3", categoria: "Bebés" },
          { id: "p1", nombre: "Repetido" },
        ] });
        igual(r.status, 200, "respondió");
        igual(r.cuerpo.textos.map((t) => t.id), ["p1", "p2"], "solo los productos que se pidieron, una vez cada uno");
        igual(r.cuerpo.textos[0].texto, "Alivia el dolor de cabeza y la fiebre. Caja con 10 tabletas.", "sin comillas alrededor ni marcas de formato");
        afirmar(r.cuerpo.textos[1].texto.length <= 120, "cortada en el máximo del campo: " + r.cuerpo.textos[1].texto.length);
        afirmar(/\.$/.test(r.cuerpo.textos[1].texto), "cortada donde termina una frase: " + r.cuerpo.textos[1].texto);
        igual([r.cuerpo.restantes, r.cuerpo.limite], [25, 30], "lo que le queda del mes");

        const g = S.googles[0];
        afirmar(g.url.endsWith("/models/modelo-texto:generateContent"), "usa el modelo que dicen los ajustes: " + g.url);
        igual(g.headers["x-goog-api-key"], "clave-de-prueba", "la clave va solo a Google, en el encabezado");
        const sistema = g.cuerpo.systemInstruction.parts[0].text;
        afirmar(sistema.includes("«Farmacia Sol», una farmacia, en Colombia"), "conoce el negocio, el rubro y el país");
        afirmar(sistema.includes("Tu farmacia del barrio"), "y lo que el negocio dice de sí mismo");
        afirmar(sistema.includes("no indiques dosis"), "con el cuidado de las farmacias");
        afirmar(sistema.includes("No inventes datos"), "sin inventar datos");
        const pedido = g.cuerpo.contents[0].parts[0].text;
        afirmar(pedido.includes("máximo 120 caracteres") && pedido.includes("\"id\":\"p1\"") && !pedido.includes("Repetido"), "el pedido trae los productos sin repetir");
        igual(g.cuerpo.generationConfig.responseMimeType, "application/json", "pide JSON");
        afirmar(g.cuerpo.generationConfig.responseSchema.properties.textos, "con la forma de la respuesta");

        igual(S.cerrados.length, 1, "el pedido se cerró");
        const c = S.cerrados[0];
        igual([c.p_id, c.p_ok, c.p_modelo, c.p_entrada, c.p_salida], [77, true, "modelo-texto", 1000, 600], "listo, con los tokens (los de pensar cuentan como salida)");
        igual(c.p_costo, 0.0018, "costo: 1000 × $0.30 + 600 × $2.50 por millón");
        igual(S.fallas.length, 0, "sin fallas");
      });
    },
  },
  {
    nombre: "IA (función): Google saturado, respuesta rota o bloqueada: no gasta cupo, el costo se anota y la falla llega al admin",
    async fn() {
      await conFuncion({ GEMINI_API_KEY: "clave-de-prueba" }, async (pedir) => {
        const producto = { accion: "descripciones", productos: [{ id: "p1", nombre: "Aceite 15W40" }] };
        let S = simular({ gemini: [{ status: 429, cuerpo: { error: { message: "Resource exhausted" } } }, { status: 429, cuerpo: { error: { message: "Resource exhausted" } } }] });
        let r = await pedir(producto);
        igual(r.status, 503, "ocupada");
        afirmar(r.cuerpo.error.includes("no se gastó de tu cupo"), "le dice que no gastó cupo: " + r.cuerpo.error);
        igual(S.googles.length, 2, "lo intentó dos veces");
        igual([S.cerrados[0].p_ok, S.cerrados[0].p_costo], [false, 0], "cerrado como falla, sin costo");
        afirmar(S.fallas[0].p_mensaje.includes("Gemini 429") && S.fallas[0].p_donde === "ia", "la falla queda anotada: " + S.fallas[0].p_mensaje);
        afirmar(!JSON.stringify(S.fallas[0]).includes("Aceite"), "sin los datos del negocio");

        S = simular({ gemini: [{ status: 503, cuerpo: {} }, respuestaGemini({ textos: [{ id: "p1", texto: "Protege tu motor en el tráfico de todos los días." }] })] });
        r = await pedir(producto);
        igual([r.status, r.cuerpo.textos[0].id], [200, "p1"], "al segundo intento salió");

        S = simular({ gemini: [{ red: true }, { red: true }] });
        r = await pedir(producto);
        igual(r.status, 504, "Google no contestó");
        igual(S.cerrados[0].p_ok, false, "cerrado como falla");

        S = simular({ gemini: [respuestaGemini("esto no es JSON", { candidatesTokenCount: 40 })] });
        r = await pedir(producto);
        igual(r.status, 502, "respuesta rota");
        igual([S.cerrados[0].p_ok, S.cerrados[0].p_costo], [false, 0.0004], "no gasta cupo, pero lo que cobró Google queda anotado");

        S = simular({ gemini: [respuestaGemini({ textos: [{ id: "otro", texto: "Nada que ver" }] })] });
        r = await pedir(producto);
        igual([r.status, S.cerrados[0].p_ok], [502, false], "una respuesta sin lo pedido es una falla");

        S = simular({ gemini: [{ cuerpo: { promptFeedback: { blockReason: "SAFETY" }, usageMetadata: { promptTokenCount: 300 } } }] });
        r = await pedir(producto);
        igual(r.status, 422, "bloqueada");
        afirmar(r.cuerpo.error.startsWith("La IA no pudo escribir sobre eso"), "mensaje claro: " + r.cuerpo.error);

        S = simular({ gemini: [{ status: 400, cuerpo: { error: { message: "API key not valid. Please pass a valid API key." } } }] });
        r = await pedir(producto);
        igual(r.status, 502, "clave mala");
        afirmar(S.fallas[0].p_mensaje.includes("API key not valid"), "el admin ve por qué: " + S.fallas[0].p_mensaje);
        afirmar(!r.cuerpo.error.includes("API key"), "el dueño no ve detalles técnicos");

        S = simular({ sinCupo: true });
        r = await pedir(producto);
        igual(r.status, 400, "sin cupo");
        afirmar(r.cuerpo.error.startsWith("Ya usaste los 30 textos con IA de este mes"), "el aviso de la base llega tal cual");
        igual([S.googles.length, S.cerrados.length], [0, 0], "sin cupo no se llama a Google");
      });
    },
  },
  {
    nombre: "IA (función): respuesta de una pregunta y preguntas nuevas sin repetir las que ya están",
    async fn() {
      await conFuncion({ GEMINI_API_KEY: "clave-de-prueba" }, async (pedir) => {
        let S = simular({ sitio: { nombre: "Barbería Don Pepe", plantilla: "barberia", negocio: {} }, gemini: [respuestaGemini({ texto: "Sí, puedes llegar sin cita. Si quieres asegurar tu hora, resérvala en la página." })] });
        let r = await pedir({ accion: "respuesta", pregunta: "¿Atienden sin cita?" });
        igual(r.cuerpo.texto, "Sí, puedes llegar sin cita. Si quieres asegurar tu hora, resérvala en la página.", "respuesta");
        afirmar(S.googles[0].cuerpo.contents[0].parts[0].text.includes("Pregunta: «¿Atienden sin cita?»"), "con la pregunta");
        afirmar(S.googles[0].cuerpo.systemInstruction.parts[0].text.includes("una barbería, en Venezuela"), "sin país, Venezuela");
        igual((await pedir({ accion: "respuesta", pregunta: "  " })).status, 400, "sin pregunta");

        S = simular({ sitio: { nombre: "Barbería Don Pepe", plantilla: "barberia", negocio: {} }, gemini: [respuestaGemini({ preguntas: [
          { pregunta: "¿Atienden sin cita?", respuesta: "Repetida con otras palabras exactas." },
          { pregunta: "¿Aceptan pago móvil?", respuesta: "Sí, aceptamos pago móvil y efectivo." },
          { pregunta: "¿Cuánto dura un corte?", respuesta: "" },
          { pregunta: "¿Hacen cortes para niños?", respuesta: "Sí, atendemos niños de todas las edades." },
          { pregunta: "¿Aceptan pago movil?", respuesta: "Repetida sin acento." },
          { pregunta: "¿Puedo cambiar mi hora?", respuesta: "Sí, escríbenos por WhatsApp y la cambiamos." },
          { pregunta: "¿Tienen estacionamiento?", respuesta: "Consulta por WhatsApp." },
          { pregunta: "¿Arreglan la barba?", respuesta: "Sí, con toalla caliente." },
          { pregunta: "¿Venden productos?", respuesta: "Pregunta en el local." },
        ] })] });
        r = await pedir({ accion: "preguntas", existentes: ["¿Atienden sin cita?"], servicios: ["Corte clásico", "Barba con toalla caliente"] });
        igual(r.cuerpo.preguntas.map((p) => p.pregunta), ["¿Aceptan pago móvil?", "¿Hacen cortes para niños?", "¿Puedo cambiar mi hora?", "¿Tienen estacionamiento?", "¿Arreglan la barba?"], "5 nuevas, sin repetidas ni vacías");
        const pedido = S.googles[0].cuerpo.contents[0].parts[0].text;
        afirmar(pedido.includes("¿Atienden sin cita?") && pedido.includes("Corte clásico"), "sabe cuáles ya están y lo que ofrece");
      });
    },
  },
  {
    nombre: "IA (función): el texto que llega a la página es plano y se corta sin dejar palabras a medias",
    async fn() {
      await conFuncion({}, async (_, mod) => {
        igual(mod.limpiar("  <b>Hola</b>   **mundo** ", 50), "bHola/b mundo", "sin etiquetas ni marcas");
        igual(mod.limpiar("“Una frase entre comillas.”", 50), "Una frase entre comillas.", "sin comillas alrededor");
        igual(mod.limpiar("Primera frase completa. Segunda frase que no cabe", 30), "Primera frase completa.", "corta donde termina la frase");
        igual(mod.limpiar("Una sola frase muy larga que no cabe completa", 30), "Una sola frase muy larga que…", "o en el último espacio, con puntos suspensivos");
        afirmar(mod.limpiar("x".repeat(80), 40).length <= 40, "nunca pasa del máximo");
      });
    },
  },
  {
    nombre: "IA (panel): «Escribir con IA» en un producto con Deshacer, y las descripciones que faltan de toda la lista",
    async fn(base) {
      const ctx = await contexto();
      const guardados = [];
      const QUESO = "Queso llanero fresco y salado, ideal para arepas.";
      const HARINA = "Harina de maíz precocida para arepas, hallacas y empanadas.";
      const ia = iaSimulada({ respuestas: {
        descripciones: (b) => {
          const restantes = 30 - 4 - ia.pedidos.filter((x) => x.accion === "descripciones").length;
          const textos = b.productos.map((x) => ({ id: x.id, texto: x.id === "p2" ? QUESO : HARINA }));
          // La IA no pisa una descripción que ya está ni inventa productos
          return { body: { textos: textos.concat([{ id: "p3", texto: "No debe pisar la del café" }, { id: "p9", texto: "No existe" }]), restantes, limite: 30 } };
        },
      } });
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") guardados.push(q.cuerpo);
        return ia.manejar(q) || basePanel(q, "bodegon", { contenido: BODEGON });
      });
      const { p, errs } = await abrirPanel(ctx, base + "/panel/");
      await pestana(p, "Productos");
      igual(await p.locator(".ia-barra").count(), 1, "solo la lista de productos tiene la barra de IA (los pasillos no)");
      const barra = p.locator(".ia-barra");
      igual(await textoDe(barra.locator(".btn-ia")), "Escribir con IA las 2 descripciones que faltan", "cuenta las que faltan");
      igual(await textoDe(barra.locator(".ia-saldo")), "Te quedan 26 de 30 textos con IA este mes.", "el saldo del mes");

      // Un producto: escribir, deshacer y volver a escribir
      await p.getByText("Queso llanero", { exact: true }).first().click(); await p.waitForTimeout(400);
      const modal = p.locator("dialog.modal");
      const desc = modal.getByLabel("Descripción", { exact: true }), boton = modal.locator(".btn-ia"), nota = modal.locator(".ia-nota");
      igual(await textoDe(boton), "Escribir con IA", "el botón en la descripción vacía");
      igual(await textoDe(modal.locator(".ia-saldo")), "Te quedan 26 de 30 textos con IA este mes.", "el saldo debajo");
      afirmar(await modal.locator(".ia-fila .contador").isVisible(), "el contador de letras queda al lado del botón");
      await boton.click(); await p.waitForTimeout(500);
      igual(await desc.inputValue(), QUESO, "la descripción escrita");
      igual(await textoDe(nota), "Escrito con IA: revísalo antes de guardar. Deshacer", "la nota con Deshacer");
      igual(await textoDe(boton), "Mejorar con IA", "ya hay texto: ahora es mejorar");
      igual(await textoDe(modal.locator(".ia-saldo")), "Te quedan 25 de 30 textos con IA este mes.", "el saldo baja");
      igual(ia.pedidos.filter((x) => x.accion === "descripciones")[0],
        { accion: "descripciones", pagina: "s1", item: "producto", max: 160, productos: [{ id: "p2", nombre: "Queso llanero", categoria: "Víveres", detalles: "", actual: "" }] },
        "lo que se le pide a la IA (sin precios ni fotos)");
      await nota.getByRole("button", { name: "Deshacer" }).click(); await p.waitForTimeout(200);
      igual(await desc.inputValue(), "", "Deshacer deja la descripción como estaba");
      afirmar(await nota.isHidden(), "y quita la nota");
      await boton.click(); await p.waitForTimeout(500);
      igual(await desc.inputValue(), QUESO, "la vuelve a escribir");
      await modal.getByRole("button", { name: "Listo" }).click(); await p.waitForTimeout(400);

      // Toda la lista: solo las que faltan
      igual(await textoDe(barra.locator(".btn-ia")), "Escribir con IA la descripción que falta", "queda una sin descripción");
      igual(await textoDe(barra.locator(".ia-saldo")), "Te quedan 24 de 30 textos con IA este mes.", "el saldo de la lista también se actualiza");
      await barra.locator(".btn-ia").click(); await p.waitForTimeout(500);
      igual(ia.pedidos.filter((x) => x.accion === "descripciones")[2].productos,
        [{ id: "p1", nombre: "Harina de maíz", categoria: "Víveres", detalles: "Tamaños y precios: 1 kg", actual: "" }], "solo la que falta, con su tamaño");
      igual(await textoDe(barra.locator(".ia-nota")), "Listo: 1 descripción escrita con IA. Revísala antes de guardar. Deshacer", "la nota de la lista");
      afirmar(await barra.locator(".btn-ia").isHidden(), "ya no falta ninguna: el botón se esconde");
      await barra.locator(".ia-nota").getByRole("button", { name: "Deshacer" }).click(); await p.waitForTimeout(300);
      igual(await textoDe(barra.locator(".btn-ia")), "Escribir con IA la descripción que falta", "Deshacer la vuelve a dejar vacía");
      await barra.locator(".btn-ia").click(); await p.waitForTimeout(500);
      await p.getByRole("button", { name: "Guardar" }).click(); await p.waitForTimeout(1200);
      const ultimo = guardados.filter((c) => c && c.contenido).pop();
      afirmar(ultimo, "guardó la página");
      igual(ultimo.contenido.catalogo.productos.map((x) => x.desc), [HARINA, QUESO, "Tostado oscuro, de Lara."], "las dos escritas y la del café intacta");
      igual(ia.pedidos.filter((x) => x.accion === "saldo").length, 1, "el saldo se pidió una sola vez");
      sinErrores(errs, "el panel");
      await ctx.close();
    },
  },
  {
    nombre: "IA (panel): preguntas sugeridas para elegir sin pasarse del máximo; la respuesta de una pregunta; nada en opiniones ni en el equipo",
    async fn(base) {
      const ctx = await contexto();
      const guardados = [];
      const preguntas = Array.from({ length: 13 }, (_, i) => ({ id: "pr-" + i, nombre: "¿Pregunta número " + (i + 1) + "?", desc: i === 0 ? "" : "Respuesta " + (i + 1) + "." }));
      const RESPUESTA = "Sí, si hay espacio te atendemos el mismo día.";
      const ia = iaSimulada({ respuestas: {
        preguntas: { body: { preguntas: [
          { pregunta: "¿Atienden los domingos?", respuesta: "Sí, de 9 am a 2 pm." },
          { pregunta: "¿Hacen diseños en el cabello?", respuesta: "Sí, con cita. Trae una foto de referencia." },
          { pregunta: "¿Puedo pagar con Zelle?", respuesta: "Sí, y también con Pago Móvil o efectivo." },
        ], restantes: 25, limite: 30 } },
        respuesta: { body: { texto: RESPUESTA, restantes: 24, limite: 30 } },
      } });
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") guardados.push(q.cuerpo);
        return ia.manejar(q) || basePanel(q, "barberia", { contenido: {
          preguntas,
          opiniones: [{ id: "op-1", nombre: "Carlos Pérez", desc: "", estrellas: 5, tratamiento: "" }],
          equipo: { barberos: [{ id: "br-1", nombre: "Luis Mora", cargo: "Barbero", instagram: "", desc: "", foto: "", dias: ["1", "2", "3"] }] },
        } });
      });
      const { p, errs } = await abrirPanel(ctx, base + "/panel/");
      await pestana(p, "Opiniones y preguntas");
      const barras = p.locator(".ia-barra:visible");
      igual(await barras.count(), 1, "solo las preguntas tienen la barra (las opiniones no)");
      igual(await textoDe(barras.locator(".btn-ia")), "Proponer preguntas con IA", "el botón de proponer");
      await barras.locator(".btn-ia").click(); await p.waitForTimeout(500);
      const pedido = ia.pedidos.find((x) => x.accion === "preguntas");
      igual(pedido.existentes.length, 13, "manda las preguntas que ya están");
      afirmar(pedido.servicios.length > 0 && pedido.servicios.every((x) => typeof x === "string" && x), "y los nombres de los servicios: " + JSON.stringify(pedido.servicios));
      const modal = p.locator("dialog.modal");
      igual(await textoDe(modal.locator("h2")), "Preguntas sugeridas", "la ventana para elegir");
      igual(await textoDe(modal.locator(".banda")), "Solo caben 2 preguntas más en tu lista.", "avisa cuántas caben (el máximo es 15)");
      const casillas = modal.locator(".ia-sugerencia input[type=checkbox]");
      igual(await casillas.evaluateAll((cs) => cs.map((c) => c.checked)), [true, true, false], "vienen marcadas las que caben");
      const agregar = modal.locator(".modal-pie > button.btn");
      igual(await textoDe(agregar), "Agregar 2 preguntas", "el botón cuenta las marcadas");
      await casillas.nth(2).click(); await p.waitForTimeout(200);
      igual(await casillas.nth(2).isChecked(), false, "no deja marcar una de más");
      igual(await textoDe(p.locator(".aviso-flota")), "Solo caben 2 preguntas más.", "y dice por qué");
      await casillas.nth(0).click(); await p.waitForTimeout(150);
      igual(await textoDe(agregar), "Agregar 1 pregunta", "al desmarcar una");
      await agregar.click(); await p.waitForTimeout(400);
      igual(await p.locator("dialog.modal").count(), 0, "se cierra la ventana");
      igual(await textoDe(p.locator(".aviso-flota")), "Agregaste 1 pregunta. Recuerda guardar los cambios.", "el aviso");
      afirmar(await p.getByText("¿Hacen diseños en el cabello?", { exact: true }).first().isVisible(), "la pregunta nueva sale en la lista");
      igual(await textoDe(barras.locator(".btn-ia")), "Proponer preguntas con IA", "todavía cabe una más");

      // La respuesta de una pregunta que no tiene
      await p.getByText("¿Pregunta número 1?", { exact: true }).first().click(); await p.waitForTimeout(400);
      igual(await textoDe(modal.locator(".btn-ia")), "Escribir la respuesta con IA", "en una pregunta sin respuesta");
      await modal.locator(".btn-ia").click(); await p.waitForTimeout(500);
      igual(await modal.getByLabel("Respuesta", { exact: true }).inputValue(), RESPUESTA, "la respuesta escrita");
      igual(ia.pedidos.find((x) => x.accion === "respuesta"), { accion: "respuesta", pagina: "s1", pregunta: "¿Pregunta número 1?", actual: "", max: 400 }, "lo que se le pide a la IA");
      await modal.getByRole("button", { name: "Listo" }).click(); await p.waitForTimeout(300);

      // Opiniones y equipo: nunca (serían palabras inventadas de clientes o de personas reales)
      await p.getByText("Carlos Pérez", { exact: true }).first().click(); await p.waitForTimeout(400);
      igual(await modal.locator(".btn-ia, .ia-campo").count(), 0, "una opinión no tiene IA");
      await modal.getByRole("button", { name: "Listo" }).click(); await p.waitForTimeout(300);
      await pestana(p, "Fotos y barberos");
      igual(await p.locator(".ia-barra:visible").count(), 0, "el equipo no tiene barra de IA");
      await p.getByText("Luis Mora", { exact: true }).first().click(); await p.waitForTimeout(400);
      igual(await modal.locator(".btn-ia, .ia-campo").count(), 0, "ni la presentación de un barbero");
      await modal.getByRole("button", { name: "Listo" }).click(); await p.waitForTimeout(300);

      await p.getByRole("button", { name: "Guardar" }).click(); await p.waitForTimeout(1200);
      const ultimo = guardados.filter((c) => c && c.contenido).pop();
      afirmar(ultimo, "guardó la página");
      const lista = ultimo.contenido.preguntas;
      igual(lista.length, 14, "trece y la nueva");
      igual(lista[0].desc, RESPUESTA, "con la respuesta escrita");
      igual([lista[13].nombre, lista[13].desc], ["¿Hacen diseños en el cabello?", "Sí, con cita. Trae una foto de referencia."], "la pregunta agregada");
      afirmar(/^pr-[a-z0-9]{5}$/i.test(lista[13].id), "con un número nuevo: " + lista[13].id);
      sinErrores(errs, "el panel");
      await ctx.close();

      // Con espacio para todas: sin aviso, todas marcadas; «No agregar» no cambia nada
      const ctx2 = await contexto();
      const ia2 = iaSimulada({ respuestas: { preguntas: ia.respuestas.preguntas } });
      await supabase(ctx2, (q) => ia2.manejar(q) || basePanel(q, "barberia"));
      const { p: p2, errs: errs2 } = await abrirPanel(ctx2, base + "/panel/");
      await pestana(p2, "Opiniones y preguntas");
      const antes = await p2.locator('.campo[data-tipo="lista"]:has(.ia-barra) .lista').innerText();
      await p2.locator(".ia-barra:visible .btn-ia").click(); await p2.waitForTimeout(500);
      const m2 = p2.locator("dialog.modal");
      igual(await m2.locator(".banda").count(), 0, "sin aviso de espacio");
      afirmar(!/\bnull\b/.test(await m2.locator(".modal-cuerpo").innerText()), "sin textos sueltos en la ventana");
      igual(await m2.locator(".ia-sugerencia input[type=checkbox]").evaluateAll((cs) => cs.map((c) => c.checked)), [true, true, true], "todas marcadas");
      igual(await textoDe(m2.locator(".modal-pie > button.btn")), "Agregar 3 preguntas", "el botón");
      await m2.getByRole("button", { name: "No agregar" }).click(); await p2.waitForTimeout(300);
      igual(await p2.locator('.campo[data-tipo="lista"]:has(.ia-barra) .lista').innerText(), antes, "«No agregar» deja la lista igual");
      sinErrores(errs2, "el panel");
      await ctx2.close();
    },
  },
  {
    nombre: "IA (panel): sin la IA lista no sale ningún botón (el contador sigue); sin nombre no se pide; los errores salen en la nota; en inglés",
    async fn(base) {
      // Sin la clave de Gemini, o apagada en el admin: el editor queda como siempre
      for (const saldo of [{ lista: false }, { lista: true, activa: false, plan: "basico", texto: { usados: 0, limite: 30 } }]) {
        const ctx = await contexto();
        const ia = iaSimulada({ saldo });
        await supabase(ctx, (q) => ia.manejar(q) || basePanel(q, "bodegon", { contenido: BODEGON }));
        const { p, errs } = await abrirPanel(ctx, base + "/panel/");
        await pestana(p, "Productos");
        afirmar(await p.locator(".ia-barra").isHidden(), "sin barra de IA: " + JSON.stringify(saldo));
        await p.getByText("Queso llanero", { exact: true }).first().click(); await p.waitForTimeout(400);
        const modal = p.locator("dialog.modal");
        igual(await modal.locator(".btn-ia:visible, .ia-saldo:visible").count(), 0, "sin botón ni saldo en la descripción");
        afirmar(await modal.locator(".ia-campo .contador").isVisible(), "el contador de letras sigue a la vista");
        igual(await textoDe(modal.locator(".ia-campo .contador")), "0/160", "y cuenta");
        igual(ia.pedidos.filter((x) => x.accion !== "saldo").length, 0, "no se pidió nada");
        sinErrores(errs, "el panel sin IA");
        await ctx.close();
      }

      // Sin nombre no se pide; el cupo agotado y las fallas salen en la nota
      const ctx = await contexto();
      const LLENO = "Ya usaste los 30 textos con IA de este mes. Se renuevan el día 1. Con el plan Pro tienes más.";
      let modo = "lleno";
      const ia = iaSimulada({ saldo: { lista: true, activa: true, plan: "basico", texto: { usados: 29, limite: 30 } }, respuestas: {
        descripciones: () => (modo === "lleno" ? { status: 400, body: { error: LLENO } } : modo === "vacio" ? { body: { textos: [], restantes: 1, limite: 30 } } : null),
      } });
      await supabase(ctx, (q) => ia.manejar(q) || basePanel(q, "bodegon", { contenido: BODEGON }));
      const { p, errs } = await abrirPanel(ctx, base + "/panel/");
      await pestana(p, "Productos");
      igual(await textoDe(p.locator(".ia-barra .ia-saldo")), "Te queda 1 de 30 textos con IA este mes.", "el saldo en singular");
      await p.getByRole("button", { name: "Agregar producto" }).click(); await p.waitForTimeout(400);
      const modal = p.locator("dialog.modal");
      await modal.locator(".btn-ia").click(); await p.waitForTimeout(300);
      igual(await textoDe(modal.locator('.campo:has(> .ia-campo) > .error-campo')), "Escribe primero el nombre.", "con el nombre de muestra no hay qué describir");
      igual(ia.pedidos.filter((x) => x.accion === "descripciones").length, 0, "y no se pidió nada");
      await modal.getByLabel("Nombre", { exact: true }).fill("Arroz blanco"); await p.waitForTimeout(100);
      await modal.locator(".btn-ia").click(); await p.waitForTimeout(500);
      afirmar(await modal.locator('.campo:has(> .ia-campo) > .error-campo').isHidden(), "el aviso del nombre se quita");
      igual(await textoDe(modal.locator(".ia-nota.mal")), LLENO, "el cupo agotado sale en la nota");
      igual(await textoDe(modal.locator(".ia-saldo")), "Ya usaste los 30 textos con IA de este mes. Se renuevan el día 1.", "y el saldo queda en cero");
      modo = "falla";
      await modal.locator(".btn-ia").click(); await p.waitForTimeout(500);
      igual(await textoDe(modal.locator(".ia-nota.mal")), "La IA no respondió esta vez. Intenta de nuevo; no se gastó de tu cupo.", "una falla de la IA");
      modo = "vacio";
      await modal.locator(".btn-ia").click(); await p.waitForTimeout(500);
      igual(await textoDe(modal.locator(".ia-nota.mal")), "La IA no respondió esta vez. Intenta de nuevo; no se gastó de tu cupo.", "una respuesta vacía");
      igual(await modal.getByLabel("Descripción", { exact: true }).inputValue(), "", "la descripción sigue vacía");
      igual(await textoDe(modal.locator(".btn-ia")), "Escribir con IA", "y el botón vuelve a estar listo");
      afirmar(await modal.locator(".btn-ia").isEnabled(), "habilitado");
      sinErrores(errs, "el panel");
      await ctx.close();

      // En inglés
      const ctx3 = await contexto({ idioma: "en-US" });
      const ia3 = iaSimulada();
      await supabase(ctx3, (q) => ia3.manejar(q) || basePanel(q, "bodegon", { contenido: BODEGON }));
      const { p: p3, errs: errs3 } = await abrirPanel(ctx3, base + "/panel/?lang=en");
      await pestana(p3, "Products");
      igual(await textoDe(p3.locator(".ia-barra .btn-ia")), "Write the 2 missing descriptions with AI", "el botón en inglés");
      igual(await textoDe(p3.locator(".ia-barra .ia-saldo")), "You have 26 of 30 AI texts left this month.", "el saldo en inglés");
      sinErrores(errs3, "el panel en inglés");
      await ctx3.close();
    },
  },
  {
    nombre: "IA (función): menú desde una foto y colores del logo, con su propio cupo; la foto va a Google y la respuesta sale limpia",
    async fn() {
      const FOTO = { mime: "image/jpeg", datos: "A".repeat(400) };
      await conFuncion({ GEMINI_API_KEY: "clave-de-prueba" }, async (pedir, mod) => {
        // La foto se revisa antes de gastar nada
        igual(mod.leerImagen({ mime: "image/gif", datos: "A".repeat(400) }), null, "un GIF no");
        igual(mod.leerImagen({ mime: "image/png", datos: "A" }), null, "una foto vacía no");
        igual(mod.leerImagen({ mime: "image/png", datos: "AB$C".repeat(50) }), null, "algo que no es base64 no");
        let S = simular({ tipo: "menu" });
        const mala = await pedir({ accion: "menu", imagen: { mime: "image/gif", datos: "x" } });
        igual([mala.status, mala.cuerpo.error], [400, "No pudimos leer esa foto. Prueba con otra en JPG o PNG."], "foto inválida");
        igual(S.reservas, 0, "sin gastar cupo");

        // Menú: dedupe, precio con dos decimales, moneda en letras, cupo «menu»
        S = simular({ tipo: "menu", sitio: { nombre: "Bodegón La Esquina", plantilla: "bodegon", negocio: { pais: "VE" } }, gemini: [respuestaGemini({ productos: [
          { nombre: "Harina PAN 1 kg", precio: 1.199, moneda: "usd", descripcion: "La de siempre.", categoria: "Víveres" },
          { nombre: "harina pan 1 KG", precio: 2, moneda: "USD" },
          { nombre: "Queso blanco", precio: null, moneda: "", categoria: "Charcutería" },
          { nombre: "", precio: 3 },
          { nombre: "Malta", precio: "abc", moneda: "Bs." },
        ] })] });
        const r = await pedir({ accion: "menu", imagen: FOTO, item: "producto", categorias: ["Víveres", "Charcutería"], max: 160 });
        igual(r.status, 200, "respondió");
        igual(r.cuerpo, { productos: [
          { nombre: "Harina PAN 1 kg", precio: 1.2, moneda: "USD", descripcion: "La de siempre.", categoria: "Víveres" },
          { nombre: "Queso blanco", precio: null, moneda: "", descripcion: "", categoria: "Charcutería" },
          { nombre: "Malta", precio: null, moneda: "BS", descripcion: "", categoria: "" },
        ], tipo: "menu", restantes: 1, limite: 2 }, "los productos leídos");
        const g = S.googles[0].cuerpo;
        igual(g.contents[0].parts[0], { inlineData: { mimeType: "image/jpeg", data: FOTO.datos } }, "la foto va a Google");
        afirmar(/Víveres/.test(g.contents[0].parts[1].text) && /Charcutería/.test(g.contents[0].parts[1].text), "con las categorías del negocio");
        igual(S.cerrados.length, 1, "el uso queda anotado");

        // Una foto sin productos: aviso claro, sin anotarlo como falla
        S = simular({ tipo: "menu", gemini: [respuestaGemini({ productos: [] })] });
        const vacia = await pedir({ accion: "menu", imagen: FOTO });
        igual(vacia.status, 422, "sin productos");
        afirmar(/No encontramos productos/.test(vacia.cuerpo.error), "dice qué pasó: " + vacia.cuerpo.error);
        igual(S.fallas.length, 0, "no es una falla de la IA");

        // Colores del logo
        S = simular({ tipo: "colores", gemini: [respuestaGemini({ principal: "#1a7f3c", acento: "rojo", fondo: "#FFFDF5" })] });
        const c = await pedir({ accion: "colores", imagen: { mime: "image/png", datos: "B".repeat(400) } });
        igual(c.cuerpo, { principal: "#1A7F3C", acento: "#1A7F3C", fondo: "#FFFDF5", tipo: "colores", restantes: 4, limite: 5 }, "los colores (el acento inválido toma el principal)");

        // Cupo de colores agotado
        S = simular({ tipo: "colores", sinCupo: "Ya usaste las 5 propuestas de colores con IA de este mes. Se renuevan el día 1. Con el plan Pro tienes más." });
        const lleno = await pedir({ accion: "colores", imagen: { mime: "image/png", datos: "B".repeat(400) } });
        igual([lleno.status, lleno.cuerpo.error], [400, "Ya usaste las 5 propuestas de colores con IA de este mes. Se renuevan el día 1. Con el plan Pro tienes más."], "cupo agotado");
        igual(S.googles.length, 0, "y Google no recibe nada");
      });
    },
  },
  {
    nombre: "IA (panel): leer un menú en foto agrega los productos elegidos con precio y pasillo; los colores del logo se ponen y se deshacen",
    async fn(base) {
      const FOTO = path.join(RAIZ, "t", "bodegon", "compartir.jpg");
      const ctx = await contexto();
      const guardados = [];
      const ia = iaSimulada({
        saldo: { lista: true, activa: true, plan: "basico", texto: { usados: 4, limite: 30 }, menu: { usados: 0, limite: 2 }, colores: { usados: 0, limite: 5 }, renueva: "2027-01-01" },
        respuestas: {
          menu: (b) => {
            afirmar(b.imagen && b.imagen.mime === "image/jpeg" && b.imagen.datos.length > 1000, "la foto va achicada en JPG");
            igual([b.item, b.categorias, b.max], ["producto", ["Víveres"], 160], "con el negocio");
            return { body: { productos: [
              { nombre: "Arroz blanco 1 kg", precio: 1.5, moneda: "USD", descripcion: "Grano entero.", categoria: "víveres" },
              { nombre: "Harina de maíz", precio: 1.1, moneda: "USD", descripcion: "", categoria: "Víveres" },
              { nombre: "Mantequilla", precio: 90, moneda: "VES", descripcion: "", categoria: "Lácteos" },
            ], tipo: "menu", restantes: 1, limite: 2 } };
          },
          colores: () => ({ body: { principal: "#1A7F3C", acento: "#F2B705", fondo: "#FFFDF5", tipo: "colores", restantes: 4, limite: 5 } }),
        },
      });
      await supabase(ctx, (q) => {
        if (q.url.includes("eu_sitios") && q.metodo === "PATCH") guardados.push(q.cuerpo);
        return ia.manejar(q) || basePanel(q, "bodegon", { contenido: BODEGON });
      });
      const { p, errs } = await abrirPanel(ctx, base + "/panel/");
      await pestana(p, "Productos");
      const barra = p.locator(".ia-barra:visible");
      const btnMenu = barra.getByRole("button", { name: "Agregar desde una foto de tu menú o lista de precios" });
      afirmar(await btnMenu.isVisible(), "el botón del menú");
      igual(await textoDe(barra.locator('.ia-saldo[data-cupo="menu"]')), "Te quedan 2 de 2 lecturas de menú con IA este mes.", "su cupo");
      await barra.locator('input[type="file"]').setInputFiles(FOTO); await p.waitForTimeout(1200);
      const modal = p.locator("dialog.modal");
      igual(await textoDe(modal.locator("h2, .modal-titulo").first()), "Productos de tu menú", "la ventana para elegir");
      igual(await modal.locator(".ia-sugerencia input[type=checkbox]").evaluateAll((cs) => cs.map((c) => c.checked)), [true, false, true], "la harina ya está en la lista: va sin marcar");
      afirmar(/1 no trae precio o lo trae en otra moneda: pónselo después de agregarlo\./.test(await modal.locator(".modal-cuerpo").innerText()), "avisa del precio en bolívares");
      igual(await textoDe(modal.locator(".modal-pie > button.btn")), "Agregar 2", "el botón");
      await modal.locator(".modal-pie > button.btn").click(); await p.waitForTimeout(500);
      igual(await textoDe(barra.locator('.ia-saldo[data-cupo="menu"]')), "Te queda 1 lectura de menú con IA este mes.", "el cupo baja");
      igual(await textoDe(barra.locator(".ia-saldo:not([data-cupo])")), "Te quedan 26 de 30 textos con IA este mes.", "el de textos queda igual");

      // Colores del logo: sin logo subido, se elige una foto
      await pestana(p, "Apariencia");
      const campo = p.locator('.ia-campo[data-tipo="iaColores"]');
      afirmar(await campo.isVisible(), "el botón de colores");
      igual(await textoDe(campo.locator(".ia-saldo")), "Te quedan 5 de 5 propuestas de colores con IA este mes.", "su cupo");
      await campo.locator('input[type="file"]').setInputFiles(FOTO); await p.waitForTimeout(1200);
      const pedidoColores = ia.pedidos.find((x) => x.accion === "colores");
      igual(pedidoColores.imagen.mime, "image/png", "el logo va en PNG");
      const codigos = () => p.locator('.campo-color input.entrada').evaluateAll((es) => es.map((e) => e.value));
      igual(await codigos(), ["#1A7F3C", "#F2B705", "#FFFDF5"], "los colores puestos");
      afirmar(/Listo: tu página tiene los colores de tu logo/.test(await textoDe(campo.locator(".ia-nota"))), "lo dice");
      igual(await textoDe(campo.locator(".ia-saldo")), "Te quedan 4 de 5 propuestas de colores con IA este mes.", "el cupo baja");
      await campo.getByRole("button", { name: "Deshacer" }).click(); await p.waitForTimeout(300);
      igual(await p.locator(".campo-color .muestra-vacia").count(), 3, "deshacer los quita");
      await campo.locator('input[type="file"]').setInputFiles(FOTO); await p.waitForTimeout(1200);

      await p.getByRole("button", { name: "Guardar" }).click(); await p.waitForTimeout(1200);
      const ultimo = guardados.filter((c) => c && c.contenido).pop();
      afirmar(ultimo, "guardó la página");
      const prods = ultimo.contenido.catalogo.productos;
      igual(prods.length, 5, "tres y los dos nuevos");
      igual([prods[3].nombre, prods[3].precio, prods[3].desc, prods[3].cat], ["Arroz blanco 1 kg", 1.5, "Grano entero.", "c1"], "con precio, descripción y pasillo");
      igual([prods[4].nombre, prods[4].precio, prods[4].cat], ["Mantequilla", 1, undefined], "en bolívares queda el precio de un producto nuevo; sin pasillo que se parezca, sin pasillo");
      afirmar(/^p-[a-z0-9]{5}$/i.test(prods[3].id), "con un número nuevo: " + prods[3].id);
      igual(ultimo.contenido.tema.colores, { principal: "#1a7f3c", acento: "#f2b705", fondo: "#fffdf5" }, "y los colores");
      sinErrores(errs, "el panel");
      await ctx.close();

      // Sin cupo de menú en el plan: no sale el botón
      const ctx2 = await contexto();
      const ia2 = iaSimulada({ saldo: { lista: true, activa: true, plan: "prueba", texto: { usados: 0, limite: 30 }, menu: { usados: 0, limite: 0 }, colores: { usados: 0, limite: 0 } } });
      await supabase(ctx2, (q) => ia2.manejar(q) || basePanel(q, "bodegon", { contenido: BODEGON }));
      const { p: p2, errs: errs2 } = await abrirPanel(ctx2, base + "/panel/");
      await pestana(p2, "Productos");
      igual(await p2.getByRole("button", { name: "Agregar desde una foto de tu menú o lista de precios" }).count(), 0, "sin botón de menú");
      await pestana(p2, "Apariencia");
      afirmar(await p2.locator('.ia-campo[data-tipo="iaColores"]').isHidden(), "ni de colores");
      sinErrores(errs2, "el panel");
      await ctx2.close();
    },
  },
  {
    nombre: "IA (admin): lo que va del mes, aviso si falta la clave de Gemini, y cupos y topes que se guardan en los ajustes",
    async fn(base) {
      const ctx = await contexto({ escritorio: true });
      const guardados = [];
      let lista = false;
      await supabase(ctx, ({ url, metodo, cuerpo }) => {
        if (url.includes("/rpc/eu_es_admin")) return { body: true };
        if (url.includes("/rpc/eu_admin_ia_mes")) return { body: { pedidos: 12, fallos: 1, costo: 0.84, tope: 50, cuentas: [
          { id: "s1", nombre: "Farmacia Sol", slug: "farmacia-sol", pedidos: 9, costo: 0.6 },
          { id: "s2", nombre: "Barbería Don Pepe", slug: "don-pepe", pedidos: 3, costo: 0.24 }] } };
        if (url.includes("/functions/v1/eu-ia")) return { body: cuerpo && cuerpo.accion === "lista" ? { lista } : {} };
        if (url.includes("/rpc/")) return { body: [] };
        if (url.includes("eu_ajustes") && metodo === "POST") { guardados.push(cuerpo); return { body: [cuerpo] }; }
        if (url.includes("eu_ajustes")) return { body: [{ id: "eu", datos: { registroAbierto: true, ia: { cupos: { premium: { texto: 200 } }, modeloTexto: "" } } }] };
        if (url.includes("eu_sitios")) return { body: [{ id: "s1", slug: "farmacia-sol", nombre: "Farmacia Sol", plantilla: "farmacia", estado: "activo", creado: new Date().toISOString(), actualizado: new Date().toISOString() }] };
        return { body: [] };
      });
      const a = await ctx.newPage(), errs = errores(a);
      await sesionAdmin(a);
      await a.goto(base + "/admin/", { waitUntil: "networkidle" }); await a.waitForTimeout(1200);
      await a.locator(".adm-nav-in button").filter({ hasText: "Ajustes" }).first().click(); await a.waitForTimeout(800);
      const hoja = a.locator('section.hoja:has(h2:text-is("IA en el panel"))');
      igual(await hoja.count(), 1, "la sección de IA");
      afirmar(/Falta la clave de Gemini\. Ponla en Supabase, en Edge Functions › Secrets, con el nombre GEMINI_API_KEY\./.test(await hoja.locator(".banda.ambar").innerText()), "avisa que falta la clave");
      const cifras = (await hoja.locator(".cifras").innerText()).replace(/\s+/g, " ");
      for (const x of ["12 Textos escritos este mes", "$0.840 Gastado, de un tope de $50.00", "1 No salieron (no gastan cupo)"]) afirmar(cifras.includes(x), "falta «" + x + "» en: " + cifras);
      const filas = await hoja.locator("table.tabla tbody tr").evaluateAll((trs) => trs.map((tr) => Array.from(tr.cells).map((c) => c.textContent)));
      igual(filas, [["Farmacia Sol", "9", "$0.600"], ["Barbería Don Pepe", "3", "$0.240"]], "los que más la usan");
      igual(await hoja.getByLabel("Pro: textos al mes").inputValue(), "200", "el cupo guardado");
      igual(await hoja.getByLabel("Básico: textos al mes").inputValue(), "30", "y el de siempre donde no hay");
      igual(await hoja.getByLabel("Pro: menús en foto al mes").inputValue(), "5", "el cupo de menús");
      igual(await hoja.getByLabel("Básico: colores del logo al mes").inputValue(), "5", "y el de colores");
      await hoja.getByLabel("Básico: textos al mes").fill("40"); await hoja.getByLabel("Básico: textos al mes").blur();
      await hoja.getByLabel("Modelo de Google").fill("Gemini 3 Flash");
      await a.getByRole("button", { name: "Guardar ajustes" }).click(); await a.waitForTimeout(500);
      igual(guardados.length, 0, "un modelo mal escrito no se guarda");
      afirmar(/El modelo de Google va en minúsculas y sin espacios/.test(await a.locator(".aviso-flota").innerText()), "y dice cómo va");
      await hoja.getByLabel("Modelo de Google").fill("gemini-3-flash");
      await a.getByRole("button", { name: "Guardar ajustes" }).click(); await a.waitForTimeout(800);
      igual(guardados.length, 1, "se guardó");
      igual(guardados[0].datos.ia, { activa: true, topeMes: 50, modeloTexto: "gemini-3-flash", precioEntrada: 0.3, precioSalida: 2.5,
        cupos: { premium: { texto: 200, menu: 5, colores: 10 }, prueba: { texto: 30, menu: 1, colores: 3 }, basico: { texto: 40, menu: 2, colores: 5 } }, topeCuenta: { prueba: 0.3, basico: 0.3, premium: 3 } }, "los ajustes de la IA");
      sinErrores(errs, "el admin");
      // Con la clave puesta no hay aviso
      lista = true;
      await a.reload({ waitUntil: "networkidle" }); await a.waitForTimeout(1000);
      await a.locator(".adm-nav-in button").filter({ hasText: "Ajustes" }).first().click(); await a.waitForTimeout(800);
      igual(await hoja.locator(".banda.ambar").count(), 0, "con la clave puesta no avisa");
      await ctx.close();
    },
  },
];
