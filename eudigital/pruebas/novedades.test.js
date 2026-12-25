/* La campanita: lo que ve el dueño en su panel (panel/novedades.js) y donde Tiendo escribe los avisos en su
   administrador (admin/novedades.js). Los permisos, a quién le llega y que un premio se dé una sola vez están en
   novedades-base.test.js. */
"use strict";
const { contexto, supabase, errores, sesionPanel, sesionAdmin, basePanel, afirmar, igual, sinErrores, sinCortes } = require("./lib/comun");

const DIA = 864e5, iso = (n) => new Date(Date.now() + n * DIA).toISOString();
const AVISOS = () => [
  { id: "n1", tipo: "premio", emoji: "🎁", titulo: "Te regalamos 7 días", texto: "Gracias por usar Tiendo.", boton: "suscripcion", publicado: iso(-0.01), nueva: true, premio: { dias: 7, antes: "2026-12-28", vence: "2027-01-04" } },
  { id: "n2", tipo: "novedad", emoji: "⭐", titulo: "Nuevo: tarjeta de sellos <img src=x onerror=window.malo=1>", texto: "Tus clientes ganan un sello.\n\nEntra y actívala.", boton: "sellos", publicado: iso(-1), nueva: true, premio: null },
  { id: "n3", tipo: "premio", emoji: "🤖", titulo: "Créditos de IA", texto: "", boton: "javascript:window.malo=1", publicado: iso(-9), nueva: false, premio: { ia: { texto: 20, foto: 1, menu: 0, colores: 2, hasta: "2027-01-14" } } },
  { id: "n4", tipo: "novedad", emoji: "", titulo: "Mira el video", texto: "", boton: "https://youtu.be/abc", publicado: iso(-20), nueva: false, premio: null },
];
// El panel de «plantilla» con esos avisos; llamadas guarda lo que se marca como leído
async function panel(base, plantilla, op) {
  op = op || {};
  const ctx = await contexto(op.ctx), llamadas = [];
  let lista = op.avisos || AVISOS();
  await supabase(ctx, (q) => {
    if (q.url.includes("/rpc/eu_novedades_mias")) return op.falla ? { status: 404, body: { message: "no existe" } } : { body: lista };
    if (q.url.includes("/rpc/eu_novedades_vistas")) { llamadas.push(q.cuerpo); lista = lista.map((n) => Object.assign({}, n, { nueva: n.nueva && !q.cuerpo.p_ids.includes(n.id) })); return { body: null }; }
    return basePanel(q, plantilla, { plan: "premium" });
  });
  const p = await ctx.newPage(), errs = errores(p);
  await sesionPanel(p);
  await p.goto(base + "/panel/" + (op.busca || ""), { waitUntil: "networkidle" }); await p.waitForSelector(".nov-boton"); await p.waitForTimeout(600);
  return { ctx, p, errs, llamadas };
}

const SITIOS = [["s1", "burger-sol", "Burger Sol", "burgers", "activo"], ["s2", "farmacia-luz", "Farmacia Luz", "farmacia", "activo"], ["s3", "neon-stock", "Neón Stock", "neon", "activo"], ["s4", "vieja", "Página Vieja", "sushi", "suspendido"]]
  .map(([id, slug, nombre, plantilla, estado]) => ({ id, slug, nombre, plantilla, estado, principal: null, creado: iso(-20), actualizado: iso(-1), logo: "x", fotos: 3 }));
const CUENTAS = [["s1", "prueba", "registro"], ["s2", "basico", "registro"], ["s3", "premium", "sonrisas"], ["s4", "prueba", "registro"]].map(([sitio_id, plan, origen], i) =>
  ({ sitio_id, plan, origen, ciclo: "mensual", vence: iso(5 + i).slice(0, 10), telefono: i ? null : "0414-123-4567", contacto: "Ana" }));
async function admin(base, op) {
  op = op || {};
  const ctx = await contexto(Object.assign({ escritorio: true }, op.ctx)), pub = [], borrados = [];
  const A = { ctx, pub, borrados, lista: op.lista || [], falla: 0, dialogos: [], acepta: true };
  await supabase(ctx, ({ url, cuerpo }) => {
    if (url.includes("/rpc/eu_es_admin")) return { body: true };
    if (url.includes("/rpc/eu_novedades_admin")) return { body: A.lista };
    if (url.includes("/rpc/eu_novedad_publicar")) {
      pub.push(cuerpo);
      if (A.falla) { A.falla--; return { status: 500, body: { message: "Se cayó la conexión" } }; }
      const ya = A.lista.find((x) => x.id === cuerpo.p_id);
      if (ya) { Object.assign(ya, { titulo: cuerpo.p_titulo, texto: cuerpo.p_texto, boton: cuerpo.p_boton, hasta: cuerpo.p_hasta }); return { body: { nuevo: false } }; }
      A.lista = [{ id: cuerpo.p_id, tipo: cuerpo.p_tipo, emoji: cuerpo.p_emoji, titulo: cuerpo.p_titulo, texto: cuerpo.p_texto, boton: cuerpo.p_boton, sitio_id: cuerpo.p_sitio, planes: cuerpo.p_planes, plantillas: cuerpo.p_plantillas,
        premio: cuerpo.p_dias ? { dias: cuerpo.p_dias } : cuerpo.p_ia ? { ia: cuerpo.p_ia } : null, hasta: cuerpo.p_hasta, publicado: iso(0), alcance: 2, vistas: 0 }].concat(A.lista);
      return { body: { nuevo: true, dados: 2 } };
    }
    if (url.includes("/rpc/eu_novedad_borrar")) { borrados.push(cuerpo.p_id); A.lista = A.lista.filter((x) => x.id !== cuerpo.p_id); return { body: null }; }
    if (url.includes("/rpc/")) return { body: [] };
    if (url.includes("eu_sitios")) return { body: SITIOS };
    if (url.includes("eu_cuentas")) return { body: CUENTAS };
    if (url.includes("eu_ajustes")) return { body: [{ id: "eu", datos: { registroAbierto: true } }] };
    return { body: [] };
  });
  const a = A.p = await ctx.newPage(); A.errs = errores(a);
  a.on("dialog", (d) => { A.dialogos.push(d.message()); if (A.acepta) d.accept(); else d.dismiss(); });
  await sesionAdmin(a);
  await a.goto(base + "/admin/", { waitUntil: "networkidle" }); await a.waitForSelector(".adm-nav-in button");
  A.ir = async (t) => { await a.locator(".adm-nav-in button").filter({ hasText: t }).first().click(); await a.waitForTimeout(400); };
  A.publicar = async () => { await a.getByRole("button", { name: "Publicar", exact: true }).click(); await a.waitForTimeout(400); };
  A.error = () => a.locator(".nov-escribir .sel-ver .error-campo").innerText();
  return A;
}

module.exports = [
  {
    nombre: "Campanita: el número de lo que no ha leído, la franja en «Hoy», los premios con su fecha nueva y el botón que lleva a su sección",
    async fn(base) {
      const { ctx, p, errs, llamadas } = await panel(base, "burgers");
      igual(await p.locator(".nov-boton .nov-cuenta").innerText(), "2", "dos sin leer");
      igual(await p.locator(".nov-boton").getAttribute("aria-label"), "Novedades: 2 sin leer", "y se lee en voz alta");
      // En la esquina: a la derecha de todo, y no tapa «Salir»
      const caja = await p.locator(".nov-boton").boundingBox(), salir = await p.getByRole("button", { name: "Salir" }).boundingBox();
      afirmar(caja.x > salir.x + salir.width - 1 && caja.width >= 44 && caja.height >= 44, "en la esquina y fácil de tocar: " + JSON.stringify([caja, salir]));
      const franja = p.locator(".nov-franja");
      afirmar(/Tienes 2 avisos de Tiendo, con premio\s*Te regalamos 7 días/.test(await franja.innerText()), "la franja anuncia el premio: " + await franja.innerText());
      await franja.getByRole("button", { name: "Ver" }).click(); await p.waitForTimeout(400);
      const nov = p.locator("dialog.modal .nov");
      igual(await nov.count(), 4, "los cuatro avisos");
      igual(await nov.locator(".nov-marca").count(), 2, "los dos nuevos marcados mientras los lee");
      igual(await nov.nth(0).locator(".nov-dado").innerText(), "Te sumamos 7 días gratis. Tu fecha de corte pasó al 4 de enero de 2027.", "lo que recibió");
      igual(await nov.nth(2).locator(".nov-dado").innerText(), "Créditos de IA de más: 20 textos, 2 propuestas de colores, 1 foto. Valen hasta el 14 de enero.", "los créditos");
      igual(await nov.nth(1).locator("h3").innerText(), AVISOS()[1].titulo, "lo escrito sale como texto, no como código");
      igual(await nov.nth(2).locator(".acciones").count(), 0, "un enlace raro no hace botón");
      igual(await nov.nth(3).getByRole("link", { name: "Ver más" }).getAttribute("href"), "https://youtu.be/abc", "un enlace https sí");
      igual(llamadas, [{ p_sitio: "s1", p_ids: ["n1", "n2"] }], "se marcan leídos los nuevos, una vez");
      igual([await p.locator(".nov-cuenta").isVisible(), await franja.isVisible()], [false, false], "se quitan el número y la franja");
      await nov.nth(1).getByRole("button", { name: "Ir a verlo" }).click(); await p.waitForTimeout(400);
      igual([await p.locator("dialog.modal").count(), await p.locator(".pnl-titulo h1").innerText()], [0, "Sellos"], "lo lleva a Sellos");
      await p.locator(".nov-boton").click(); await p.waitForTimeout(300);
      igual([await nov.count(), await nov.locator(".nov-marca").count(), llamadas.length], [4, 0, 1], "al volver siguen ahí, ya leídos");
      igual(await p.evaluate(() => window.malo), undefined, "nada de lo escrito se ejecuta");
      sinErrores(errs, "el panel"); await ctx.close();
    },
  },
  {
    nombre: "Campanita: en un teléfono de 360 px cabe con el nombre; sin avisos lo dice; si la base no contesta el panel sigue igual; y sin botón a una sección que no tiene",
    async fn(base) {
      const chico = { extra: { viewport: { width: 360, height: 740 } } };
      const uno = await panel(base, "farmacia", { ctx: chico, avisos: AVISOS().slice(1, 2) });
      await sinCortes(uno.p, "el panel con la campanita");
      afirmar((await uno.p.locator(".pnl-marca b").boundingBox()).width > 80, "el nombre del negocio se alcanza a leer");
      afirmar(/Hay algo nuevo en Tiendo/.test(await uno.p.locator(".nov-franja").innerText()), "una sola novedad");
      await uno.p.locator(".nov-boton").click(); await uno.p.waitForTimeout(400);
      igual([await uno.p.locator("dialog .nov").count(), await uno.p.locator("dialog .nov .btn").count()], [1, 0], "la farmacia no tiene Sellos: sin botón");
      await sinCortes(uno.p, "la ventana de novedades");
      sinErrores(uno.errs, "el panel"); await uno.ctx.close();
      const [nada, mal] = await Promise.all([panel(base, "sushi", { ctx: chico, avisos: [] }), panel(base, "sushi", { ctx: chico, falla: true })]);
      for (const x of [nada, mal]) {
        igual([await x.p.locator(".nov-cuenta").isVisible(), await x.p.locator(".nov-franja").isVisible(), await x.p.locator(".pnl-titulo h1").innerText()], [false, false, "Hoy"], "sin número ni franja, y el panel abre");
        await x.p.locator(".nov-boton").click(); await x.p.waitForTimeout(400);
        afirmar(/Todavía no hay novedades/.test(await x.p.locator("dialog.modal").innerText()), "lo dice");
        igual(x.llamadas.length, 0, "no hay nada que marcar"); sinErrores(x.errs, "el panel"); await x.ctx.close();
      }
    },
  },
  {
    nombre: "Campanita en inglés, portugués e italiano: lo fijo se traduce y lo que escribió Tiendo queda igual",
    async fn(base) {
      const ESPERADO = {
        en: ["What's new in Tiendo", "We added 7 free days. Your renewal date is now January 4, 2027.", "Extra AI credits: 20 texts, 2 color proposals, 1 photo. Valid until January 14.", "Take me there", "News: 2 unread", "View"],
        pt: ["Novidades do Tiendo", "Somamos 7 dias grátis. Sua data de vencimento passou para 4 de janeiro de 2027.", "Créditos de IA a mais: 20 textos, 2 propostas de cores, 1 foto. Valem até 14 de janeiro.", "Ir ver", "Novidades: 2 não lidas", "Ver"],
        it: ["Novità di Tiendo", "Ti abbiamo aggiunto 7 giorni gratis. La tua scadenza è passata al 4 gennaio 2027.", "Crediti IA in più: 20 testi, 2 proposte di colori, 1 foto. Validi fino al 14 gennaio.", "Vai a vederlo", "Novità: 2 da leggere", "Vedi"],
      };
      await Promise.all(Object.entries(ESPERADO).map(async ([l, x]) => {
        const { ctx, p, errs } = await panel(base, "burgers", { busca: "?lang=" + l, ctx: { extra: { viewport: { width: 360, height: 740 } } } });
        igual(await p.locator(".nov-boton").getAttribute("aria-label"), x[4], l + ": la campanita");
        igual(await p.locator(".nov-franja .btn").innerText(), x[5], l + ": la franja"); await sinCortes(p, "el panel en " + l);
        await p.locator(".nov-boton").click(); await p.waitForTimeout(500);
        const nov = p.locator("dialog.modal .nov");
        igual([await p.locator("dialog.modal h2").innerText(), await nov.nth(0).locator(".nov-dado").innerText(), await nov.nth(2).locator(".nov-dado").innerText(), await nov.nth(1).locator(".btn").innerText()], x.slice(0, 4), l + ": los textos fijos");
        igual(await nov.nth(0).locator(".nov-texto").innerText(), "Gracias por usar Tiendo.", l + ": lo escrito, igual");
        await sinCortes(p, "la ventana en " + l); sinErrores(errs, "el panel en " + l); await ctx.close();
      }));
    },
  },
  {
    nombre: "Admin, Novedades: avisar una función nueva para todos o para unos, con vista previa; lo que falta se dice y no se publica",
    async fn(base) {
      const A = await admin(base), a = A.p;
      await A.ir("Novedades");
      afirmar(/Todavía no has publicado ninguno/.test(await a.locator(".adm-main").innerText()), "vacío");
      await A.publicar(); igual([await A.error(), A.pub.length], ["Escribe el título.", 0], "sin título no");
      await a.getByLabel("Título").fill("Ya puedes cobrar con tarjeta"); await a.getByLabel("Mensaje").fill("Actívalo en Entregas y pagos.");
      igual(await a.locator(".nov-escribir .nov h3").innerText(), "Ya puedes cobrar con tarjeta", "la vista previa va cambiando");
      igual(await a.locator(".nov-cuantos").innerText(), "Le llega a 4 cuentas.", "a todas");
      igual(await a.locator(".nov-regalo").isVisible(), false, "una función nueva no regala nada");
      await a.getByLabel("Para quién").selectOption("plan"); await A.publicar();
      igual(await A.error(), "Elige al menos un plan.", "falta el plan");
      await a.locator(".campo:has(legend:text-is('Qué planes')) .chip").filter({ hasText: "Pro" }).click(); await a.waitForTimeout(100);
      igual(await a.locator(".nov-cuantos").innerText(), "Le llega a 1 cuenta.", "la que tiene Pro");
      await a.getByLabel("Botón que lo lleva a").selectOption("enlace"); await a.getByLabel("Enlace", { exact: true }).fill("youtu.be/abc"); await A.publicar();
      igual([await A.error(), A.pub.length], ["El enlace del botón debe empezar por https://", 0], "el enlace mal escrito");
      await a.getByLabel("Enlace", { exact: true }).fill("https://youtu.be/abc"); await a.getByRole("button", { name: "Dibujo 🚀" }).click();
      A.falla = 1; await A.publicar(); // se cae la conexión y se toca otra vez
      igual(await A.error(), "Se cayó la conexión", "lo dice y no se pierde lo escrito");
      await A.publicar();
      const { p_id, ...resto } = A.pub[1];
      igual(A.pub[0].p_id, p_id, "el mismo aviso las dos veces: la base no lo repite"); afirmar(/^[0-9a-f-]{36}$/.test(p_id), "con su id");
      igual(resto, { p_tipo: "novedad", p_emoji: "🚀", p_titulo: "Ya puedes cobrar con tarjeta", p_texto: "Actívalo en Entregas y pagos.", p_boton: "https://youtu.be/abc", p_hasta: null, p_sitio: null, p_planes: ["premium"], p_plantillas: null, p_dias: 0, p_ia: null }, "lo que se publica");
      igual([A.dialogos.length, await a.getByLabel("Título").inputValue()], [0, ""], "sin preguntar, y queda listo para otro");
      const pub = a.locator(".nov-publicado");
      afirmar(/Plan Pro · Lo leyeron 0 de 2/.test(await pub.innerText()), "sale en la lista: " + await pub.innerText());
      // Corregir: solo los textos; y borrar
      await pub.getByRole("button", { name: "Corregir" }).click(); await a.waitForTimeout(300);
      igual([await a.getByLabel("Para quién").count(), await a.getByLabel("Enlace", { exact: true }).inputValue()], [0, "https://youtu.be/abc"], "a quién le llega ya no se cambia");
      await a.getByLabel("Título").fill("Cobra con tarjeta"); await a.getByRole("button", { name: "Guardar cambios" }).click(); await a.waitForTimeout(400);
      igual([A.pub[2].p_id, A.pub[2].p_titulo, await pub.locator("h3").innerText()], [p_id, "Cobra con tarjeta", "Cobra con tarjeta"], "se corrige el mismo");
      A.acepta = false; await pub.getByRole("button", { name: "Borrar" }).click(); await a.waitForTimeout(200); igual(A.borrados, [], "si dice que no, no se borra");
      A.acepta = true; await pub.getByRole("button", { name: "Borrar" }).click(); await a.waitForTimeout(400); igual([A.borrados, await pub.count()], [[p_id], 0], "borrado");
      sinErrores(A.errs, "el admin"); await A.ctx.close();
    },
  },
  {
    nombre: "Admin, Novedades: regalar días pregunta antes a cuántas cuentas; créditos de IA; y «Darle un premio» desde la ficha con su WhatsApp",
    async fn(base) {
      const A = await admin(base), a = A.p;
      await A.ir("Novedades"); await a.getByRole("button", { name: "Días gratis" }).first().click(); await a.waitForTimeout(300);
      igual(await a.locator(".nov-cuantos").innerText(), "Se le da a 2 cuentas: las activas con fecha de corte.", "ni la suspendida ni la de Sonrisas");
      await a.getByLabel("Días que regalas").fill("15");
      igual(await a.locator(".nov-escribir .nov-dado").innerText(), "Te sumamos 15 días gratis.", "la vista previa");
      A.acepta = false; await A.publicar();
      igual([A.pub.length, A.dialogos[0]], [0, "¿Regalar 15 días gratis a 2 cuentas? Se suman ya mismo y no se quitan aunque después borres el aviso."], "pregunta y, si dice que no, no regala");
      A.acepta = true; await A.publicar();
      igual([A.pub[0].p_tipo, A.pub[0].p_dias, A.pub[0].p_ia, A.pub[0].p_boton], ["premio", 15, null, "suscripcion"], "los días");
      afirmar(/Se le dio a 2 cuentas/.test(await a.locator(".aviso-flota").innerText()), "y dice a cuántas");
      // Créditos de IA para una plantilla
      await a.getByRole("button", { name: "Créditos de IA" }).first().click(); await a.waitForTimeout(300);
      await a.getByLabel("Fotos", { exact: true }).fill("5"); await a.getByLabel("Para quién").selectOption("plantilla");
      await a.locator(".campo:has(legend:text-is('Qué plantillas')) .chip").filter({ hasText: "Farmacia" }).click(); await A.publicar();
      igual([A.dialogos[2], A.pub[1].p_ia, A.pub[1].p_dias, A.pub[1].p_plantillas], ["¿Regalar 20 textos, 5 fotos de IA a 1 cuenta? Se suman ya mismo y no se quitan aunque después borres el aviso.", { vale: 30, texto: 20, menu: 0, colores: 0, foto: 5 }, 0, ["farmacia"]], "los créditos");
      // Desde la ficha: ya viene elegido él, y se le puede mandar por WhatsApp
      await A.ir("Clientes"); await a.locator(".ficha").filter({ hasText: "Burger Sol" }).click(); await a.waitForTimeout(300);
      await a.getByRole("button", { name: "Darle un premio" }).click(); await a.waitForTimeout(400);
      igual([await a.locator(".adm-titulo h1").innerText(), await a.locator("dialog").count(), await a.getByLabel("Qué cliente").inputValue()], ["Novedades", 0, "s1"], "abre Novedades con él elegido");
      await a.getByLabel("Título").fill("Un diseño gratis"); await A.publicar();
      igual([A.dialogos.length, A.pub[2].p_sitio, A.pub[2].p_tipo, A.pub[2].p_dias], [3, "s1", "premio", 0], "un premio que se entrega aparte no pregunta ni suma nada");
      const wa = new URL(await a.locator(".nov-publicado").first().getByRole("link", { name: "Mandárselo por WhatsApp" }).getAttribute("href"));
      afirmar(wa.pathname === "/584141234567" && /🎁 \*Un diseño gratis\*[\s\S]*\/panel\/\?u=burger-sol$/.test(wa.searchParams.get("text")), "a su número, con su enlace: " + wa.href);
      sinErrores(A.errs, "el admin"); await A.ctx.close();
    },
  },
  {
    nombre: "Admin, Novedades: en un teléfono de 360 px todo cabe, también con un aviso largo ya publicado",
    async fn(base) {
      const largo = { id: "x1", tipo: "premio", emoji: "🎁", titulo: "Un título bien largo para ver qué pasa cuando no cabe en una sola línea del aviso", texto: "https://tiendo.store/unaDireccionLarguisimaSinEspaciosQueNoSePuedePartirEnNingunLado/".repeat(3), boton: "", sitio_id: null, planes: ["prueba", "basico"], plantillas: ["burgers", "farmacia"], premio: { ia: { texto: 20, menu: 2, colores: 3, foto: 5, vale: 30 } }, hasta: iso(-2).slice(0, 10), publicado: iso(-9), alcance: 30, vistas: 12 };
      const A = await admin(base, { lista: [largo], ctx: { escritorio: false, extra: { viewport: { width: 360, height: 740 } } } }), a = A.p;
      await A.ir("Novedades"); await sinCortes(a, "Novedades en el teléfono");
      afirmar(/Plan Prueba gratis y Básico · .*Lo leyeron 12 de 30 · Ya no se muestra/.test((await a.locator(".nov-publicado > p").innerText()).replace(/\s+/g, " ")), "a quién, cuántos y que ya pasó");
      for (const t of ["Días gratis", "Créditos de IA", "Tarjeta de sellos"]) { await a.locator(".sel-ideas button").filter({ hasText: t }).click(); await a.waitForTimeout(200); await sinCortes(a, "la idea " + t); }
      await a.getByLabel("Para quién").selectOption("plantilla"); await a.waitForTimeout(200); await sinCortes(a, "elegir plantillas");
      sinErrores(A.errs, "el admin"); await A.ctx.close();
    },
  },
  {
    nombre: "Encuesta en la campanita: con Bien termina; con Mal pregunta en qué mejorar, lo manda y le avisa a Tiendo; en un teléfono de 360 px y en 4 idiomas",
    async fn(base) {
      const ESPERADO = { es: ["Mal", "¿En qué podemos mejorar?", "Enviar", "¡Gracias por contestar!", "Cambiar mi respuesta"], en: ["Badly", "What can we improve?", "Send", "Thanks for answering!", "Change my answer"],
        pt: ["Mal", "Em que podemos melhorar?", "Enviar", "Obrigado por responder!", "Mudar minha resposta"], it: ["Male", "In cosa possiamo migliorare?", "Invia", "Grazie per aver risposto!", "Cambia la mia risposta"] };
      await Promise.all(Object.entries(ESPERADO).map(async ([l, t]) => {
        const ctx = await contexto({ extra: { viewport: { width: 360, height: 740 } } }), guardadas = [], avisos = []; let falla = l === "es";
        await supabase(ctx, (q) => {
          if (q.url.includes("/rpc/eu_novedades_mias")) return { body: [{ id: "e1", tipo: "encuesta", emoji: "💬", titulo: "¿Cómo te está yendo con Tiendo?", texto: "Es un solo toque.", boton: "", publicado: iso(0), nueva: true, premio: null, respuesta: null }] };
          if (q.url.includes("/rpc/eu_encuesta_responder")) { if (falla) { falla = false; return { status: 500, body: { message: "Se cayó la conexión" } }; } guardadas.push([q.cuerpo.p_nivel, q.cuerpo.p_mensaje]); return { body: null }; }
          if (q.url.includes("/functions/v1/eu-avisos")) { avisos.push(q.cuerpo); return { body: { enviados: 1 } }; }
          return basePanel(q, "burgers");
        });
        const p = await ctx.newPage(), errs = errores(p); await sesionPanel(p);
        await p.goto(base + "/panel/?lang=" + l, { waitUntil: "networkidle" }); await p.locator(".nov-franja .btn").click(); await p.waitForTimeout(400);
        const enc = p.locator("dialog .enc"), mal = enc.locator(".enc-mal");
        if (l === "es") { await mal.click(); await p.waitForTimeout(300); igual([await enc.locator(".error-campo").innerText(), await mal.getAttribute("aria-pressed")], ["Se cayó la conexión", "false"], "si no se guarda, lo dice"); }
        igual(await mal.locator("b").innerText(), t[0], l + ": la cara"); await sinCortes(p, "la encuesta en " + l);
        await mal.click(); await p.waitForTimeout(300);
        igual([await enc.locator("label").innerText(), await enc.locator("form .btn").innerText()], [t[1], t[2]], l + ": pregunta en qué mejorar"); await sinCortes(p, "la pregunta en " + l);
        await enc.locator("form .btn").click(); await p.waitForTimeout(200);
        igual([await enc.locator(".error-campo").isVisible(), guardadas.length, avisos.length], [true, 1, 0], l + ": vacío no se manda; la cara ya quedó guardada");
        await enc.locator("textarea").fill("No sé <b>cambiar</b> precios"); await enc.locator("form .btn").click(); await p.waitForTimeout(300);
        igual([await enc.locator(".enc-gracias b").innerText(), await enc.locator(".btn").innerText()], [t[3], t[4]], l + ": gracias"); await sinCortes(p, "gracias en " + l);
        igual(guardadas, [["mal", ""], ["mal", "No sé <b>cambiar</b> precios"]], l + ": lo guardado"); igual(avisos, [{ accion: "encuesta", encuesta: "e1", sitio: "s1" }], l + ": un solo aviso, al terminar");
        await enc.locator(".btn").click(); await enc.locator(".enc-bien").click(); await p.waitForTimeout(300);
        igual([guardadas[2], await enc.locator("textarea").count(), avisos.length], [["bien", ""], 0, 2], l + ": con Bien no pregunta más");
        sinErrores(errs.filter((x) => !/500/.test(x)), "la encuesta en " + l); await ctx.close();
      }));
    },
  },
  {
    nombre: "Admin, encuesta: se publica con la idea ya escrita, sin botón, y las respuestas salen con las malas primero y «Escribirle»",
    async fn(base) {
      const A = await admin(base, { lista: [{ id: "e1", tipo: "encuesta", emoji: "💬", titulo: "¿Cómo vas?", texto: "", boton: "", publicado: iso(-1), alcance: 3, vistas: 2, respuestas: [
        { sitio_id: "s2", nombre: "Farmacia Luz", nivel: "bien", mensaje: "", respondida: iso(0) }, { sitio_id: "s1", nombre: "Burger Sol", nivel: "mal", mensaje: "No sé <img src=x onerror=window.malo=1> cambiar precios", respondida: iso(-0.5) }] }] });
      await A.ir("Novedades"); const p = A.p, res = p.locator(".enc-res");
      igual((await res.locator(".enc-cuentas span").allInnerTexts()).map((x) => x.replace(/^\S+ /, "")), ["Mal: 1", "Regular: 0", "Bien: 1"], "cuántos de cada uno");
      igual(await res.locator("li > div > b").allInnerTexts(), ["😞 Burger Sol", "😊 Farmacia Luz"], "las malas primero");
      const href = decodeURIComponent(await res.locator("li a").first().getAttribute("href"));
      afirmar(/wa\.me\/584141234567/.test(href) && href.includes("cambiar precios"), "abre su WhatsApp con lo que dijo: " + href); igual(await p.evaluate(() => window.malo), undefined, "lo escrito no se ejecuta");
      await p.locator(".nov-escribir").getByRole("button", { name: "Encuesta", exact: true }).first().click(); await p.waitForTimeout(300);
      igual([await p.locator(".sel-ver .enc-nivel").count(), await p.locator(".sel-ver .enc-nivel:disabled").count(), await p.getByText("Botón que lo lleva a").isVisible()], [3, 3, false], "la muestra, y sin elegir botón");
      await A.publicar(); igual([A.pub[0].p_tipo, A.pub[0].p_titulo, A.pub[0].p_boton, A.pub[0].p_dias], ["encuesta", "¿Cómo te está yendo con Tiendo?", "", 0], "lo publicado");
      sinErrores(A.errs, "el admin"); await A.ctx.close();
    },
  },
];
