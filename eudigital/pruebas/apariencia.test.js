/* Opciones de apariencia del panel (Apariencia → Colores y Fotos de portada):
   - la vista del menú (lista, fotos grandes o tarjetas), solo las que la plantilla tiene;
   - la forma de los botones de texto (redondeados, cuadrados o píldora);
   - la letra de los títulos, cada opción escrita con su letra en el panel;
   - las fotos de portada que pasan solas, con puntos, pausa, flechas del teclado y el dedo. */
"use strict";
const { contexto, supabase, errores, sesionPanel, basePanel, afirmar, igual, sinErrores } = require("./lib/comun");

const FOTOS = ["/t/salon/img/portada/salon-g.webp", "/t/delicias/img/fotos/sandwiches.webp", "/t/barberia/img/fotos/local-g.webp"];

async function abrir(base, plantilla, contenido, op = {}) {
  const ctx = await contexto(op.ctx);
  await supabase(ctx, ({ url }) => {
    if (url.includes("/rpc/")) return { body: null };
    if (url.includes("eu_sitios")) return { body: [{ id: "s-1", slug: "prueba", nombre: "Negocio Prueba", plantilla, contenido, actualizado: "2026-12-12", con_marca: false, eu_stock: [] }] };
    return { body: [] };
  });
  const p = await ctx.newPage(), errs = errores(p);
  if (op.movimiento) await p.emulateMedia({ reducedMotion: op.movimiento });
  await p.goto(base + "/t/" + plantilla + "/?n=prueba", { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  return { ctx, p, errs };
}
const activa = (p) => p.evaluate(() => [...document.querySelectorAll(".eu-vitrina-foto")].findIndex((e) => e.classList.contains("activa")));

module.exports = [
  {
    nombre: "Apariencia: la vista del menú, la forma de los botones y la letra de los títulos llegan a la página",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, "bodegon", { tema: { vista: "tarjetas", botones: "pildora", fuente: "bungee" } });
      const r = await p.evaluate(() => {
        const raiz = document.documentElement, P = Object.values(window.EU_PLANTILLAS)[0];
        const boton = document.querySelector(".agregar");
        const fuente = [].concat(P.varFuente).map((v) => raiz.style.getPropertyValue(v)).join(" ");
        return { vista: raiz.dataset.euVista, forma: raiz.dataset.euBotones, radio: boton && getComputedStyle(boton).borderTopLeftRadius, fuente,
          columnas: getComputedStyle(document.querySelector(".rejilla")).gridTemplateColumns.split(" ").length };
      });
      igual(r.vista, "tarjetas", "la vista elegida queda marcada en la página");
      igual(r.columnas, 1, "en tarjetas sale un producto por fila en el teléfono");
      igual(r.forma, "pildora", "la forma de los botones");
      igual(r.radio, "999px", "el botón «Agregar» queda en píldora");
      afirmar(/Bungee/.test(r.fuente), "la letra de los títulos: " + r.fuente);
      // Una vista que la plantilla no tiene no se aplica; «la de la plantilla» quita la marca y la forma
      const otra = await p.evaluate(() => {
        EU.aplicarTema(Object.assign({}, EU.sitio.c.tema, { vista: "cuadricula" }));
        const a = document.documentElement.dataset.euVista || "";
        EU.aplicarTema(Object.assign({}, EU.sitio.c.tema, { vista: "", botones: "" }));
        return { a, b: document.documentElement.dataset.euVista || "", c: document.documentElement.dataset.euBotones || "", estilo: !!document.getElementById("eu-botones") };
      });
      igual(otra.a, "", "«Fotos grandes» no existe en el Bodegón y no se aplica");
      igual([otra.b, otra.c, otra.estilo], ["", "", false], "con «la de la plantilla» vuelve a como viene");
      sinErrores(errs, "apariencia en la página");
      await ctx.close();
    },
  },
  {
    nombre: "Fotos de portada: pasan solas y se cambian con los puntos, el teclado y el dedo; se pueden pausar",
    async fn(base) {
      const { ctx, p, errs } = await abrir(base, "delicias", { vitrina: { fotos: FOTOS, velocidad: "rapida" } }, { movimiento: "no-preference" });
      const r = await p.evaluate(() => {
        const v = document.querySelector(".eu-vitrina"), portada = document.querySelector("[data-eu-portada]");
        const imgs = [...document.querySelectorAll(".eu-vitrina-foto")];
        return { hay: !!v, despues: !!v && portada.nextElementSibling === v, puntos: v ? v.querySelectorAll(".eu-vitrina-puntos button").length : 0,
          cargadas: imgs.map((i) => !!i.getAttribute("src")), pausa: v && v.querySelector(".eu-vitrina-pausa").getAttribute("aria-label") };
      });
      afirmar(r.hay && r.despues, "el recuadro sale debajo de la portada");
      igual(r.puntos, 3, "un punto por foto");
      igual(r.cargadas, [true, true, false], "se piden la primera y la siguiente; la tercera, justo antes de salir");
      igual(r.pausa, "Pausar las fotos", "el botón de pausa");
      // Pasan solas (rápido = 3,5 s)
      await p.waitForTimeout(3900);
      igual(await activa(p), 1, "a los 3,5 s pasa a la segunda");
      // Los puntos
      await p.locator(".eu-vitrina-puntos button").nth(2).click();
      igual(await activa(p), 2, "tocar el tercer punto muestra la tercera");
      igual(await p.locator('.eu-vitrina-puntos button[aria-current="true"]').count(), 1, "un solo punto marcado");
      // Las flechas del teclado (de la última vuelve a la primera)
      await p.keyboard.press("ArrowRight");
      igual(await activa(p), 0, "la flecha derecha da la vuelta a la primera");
      await p.keyboard.press("ArrowLeft");
      igual(await activa(p), 2, "la flecha izquierda va a la anterior");
      // El dedo: deslizar a la izquierda pasa a la siguiente
      const caja = await p.locator(".eu-vitrina-marco").boundingBox();
      await p.mouse.move(caja.x + caja.width * 0.75, caja.y + caja.height / 2);
      await p.mouse.down();
      await p.mouse.move(caja.x + caja.width * 0.25, caja.y + caja.height / 2, { steps: 4 });
      await p.mouse.up();
      igual(await activa(p), 0, "deslizar a la izquierda muestra la siguiente");
      // Pausa: deja de pasar sola
      await p.mouse.move(5, 5); // el ratón encima también la detiene; se quita para probar la pausa
      await p.locator(".eu-vitrina-pausa").click();
      await p.mouse.move(5, 5);
      igual(await p.locator(".eu-vitrina-pausa").getAttribute("aria-label"), "Seguir pasando las fotos", "en pausa, el botón dice cómo seguir");
      await p.waitForTimeout(3900);
      igual(await activa(p), 0, "en pausa no cambia");
      sinErrores(errs, "fotos de portada");
      await ctx.close();
    },
  },
  {
    nombre: "Fotos de portada: una sola queda fija, con «reducir movimiento» empiezan quietas y las plantillas con banner propio no la muestran",
    async fn(base) {
      let a = await abrir(base, "pizzeria", { vitrina: { fotos: FOTOS.slice(0, 1) } });
      igual(await a.p.evaluate(() => [document.querySelectorAll(".eu-vitrina-foto").length, document.querySelectorAll(".eu-vitrina-ctl").length]), [1, 0], "una foto, sin puntos ni pausa");
      await a.ctx.close();
      a = await abrir(base, "tecnologia", { vitrina: { fotos: FOTOS } }, { movimiento: "reduce" });
      igual(await a.p.locator(".eu-vitrina-pausa").getAttribute("aria-label"), "Seguir pasando las fotos", "con «reducir movimiento» empieza en pausa");
      await a.p.waitForTimeout(5400);
      igual(await activa(a.p), 0, "y no pasa sola");
      sinErrores(a.errs, "fotos quietas");
      await a.ctx.close();
      a = await abrir(base, "barberia", { vitrina: { fotos: FOTOS } });
      igual(await a.p.locator(".eu-vitrina").count(), 0, "la barbería ya tiene su banner de fotos");
      await a.ctx.close();
    },
  },
  {
    nombre: "Panel: las letras con su muestra, la forma de los botones, la vista del menú y las fotos de portada",
    async fn(base) {
      const ctx = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
      await supabase(ctx, (q) => basePanel(q, "bodegon"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      await p.locator(".pnl-nav-in button", { hasText: "Apariencia" }).click(); await p.waitForTimeout(500);
      const r = await p.evaluate(() => {
        const ops = [...document.querySelectorAll(".fuente-op")];
        const bungee = document.querySelector('.fuente-op[data-v="bungee"] .fuente-muestra');
        return { fuentes: ops.length, total: window.EU_CATALOGOS.fuentes.length, bungee: bungee ? bungee.style.fontFamily : "",
          formas: [...document.querySelectorAll(".forma-op .forma-muestra")].map((e) => e.style.borderRadius || "-"),
          vistas: [...document.querySelectorAll(".vista-op")].map((e) => e.dataset.v),
          desc: !!document.querySelector(".vista-op .vista-desc"), ancho: document.documentElement.scrollWidth,
          portada: [...document.querySelectorAll("h2, h3, legend")].some((e) => /Fotos de portada/.test(e.textContent)) };
      });
      igual(r.fuentes, r.total, "todas las letras del catálogo");
      afirmar(/Bungee/.test(r.bungee), "cada letra se muestra escrita con ella: " + r.bungee);
      igual(r.formas, ["-", "12px", "3px", "999px"], "cada forma con su botón de muestra");
      igual(r.vistas, ["", "lista", "tarjetas"], "solo las vistas del Bodegón");
      afirmar(r.desc, "cada vista con su explicación");
      afirmar(r.portada, "la hoja «Fotos de portada»");
      igual(r.ancho, 360, "nada se sale de lado a 360 px");
      // Elegir «Tarjetas» la pinta en la vista previa
      await p.locator('.vista-op[data-v="tarjetas"]').click(); await p.waitForTimeout(700);
      const fr = p.frames().find((f) => /\/t\/bodegon\//.test(f.url()));
      afirmar(fr, "hay vista previa");
      igual(await fr.evaluate(() => document.documentElement.dataset.euVista || ""), "tarjetas", "la vista previa cambia al tocar");
      sinErrores(errs, "panel de apariencia");
      await ctx.close();
    },
  },
  {
    nombre: "Textura del fondo: «Sin dibujo» quita los puntos de Detodito y una textura los reemplaza",
    async fn(base) {
      const fondo = (p) => p.evaluate(() => ({ img: getComputedStyle(document.body).backgroundImage, marca: document.documentElement.dataset.euTextura || "", capa: !!document.getElementById("eu-textura") }));
      const a = await abrir(base, "detodito", {});
      afirmar(/radial-gradient/.test((await fondo(a.p)).img), "la plantilla trae los puntos del tablero");
      await a.ctx.close();
      const b = await abrir(base, "detodito", { tema: { textura: "plano" } });
      igual(await fondo(b.p), { img: "none", marca: "plano", capa: false }, "«Sin dibujo»: solo el color, sin capa");
      afirmar(await b.p.evaluate(() => getComputedStyle(document.body).backgroundColor !== "rgba(0, 0, 0, 0)"), "y queda el color de fondo");
      const papel = await b.p.evaluate(() => { EU.aplicarTema(Object.assign({}, EU.sitio.c.tema, { textura: "papel" })); return getComputedStyle(document.body).backgroundImage; });
      igual(papel, "none", "una textura reemplaza los puntos");
      const liso = await b.p.evaluate(() => { EU.aplicarTema(Object.assign({}, EU.sitio.c.tema, { textura: "" })); return getComputedStyle(document.body).backgroundImage; });
      afirmar(/radial-gradient/.test(liso), "con «Liso» vuelven los puntos");
      sinErrores(b.errs, "detodito sin dibujo");
      await b.ctx.close();
    },
  },
  {
    nombre: "Textura del fondo: papel, madera o tela detrás de la página, en el panel y con «Liso» se quita",
    async fn(base) {
      // Agropecuaria pinta el fondo en la página y en el cuerpo: el del cuerpo se deja ver para no tapar la capa
      const { ctx, p, errs } = await abrir(base, "agropecuaria", { tema: { textura: "papel" } });
      const r = await p.evaluate(() => {
        const c = document.getElementById("eu-textura");
        return c ? { marca: document.documentElement.dataset.euTextura, img: /^url\("data:image\/svg/.test(c.style.backgroundImage), fija: getComputedStyle(c).position,
          atras: getComputedStyle(c).zIndex, toques: getComputedStyle(c).pointerEvents, mezcla: c.style.mixBlendMode,
          cuerpo: getComputedStyle(document.body).backgroundColor } : null;
      });
      afirmar(r, "sale la capa de textura");
      igual([r.marca, r.img, r.fija, r.atras, r.toques, r.mezcla], ["papel", true, "fixed", "-1", "none", "multiply"], "papel fijo, detrás, sin estorbar los toques");
      igual(r.cuerpo, "rgba(0, 0, 0, 0)", "el fondo del cuerpo no tapa la textura");
      const fuera = await p.evaluate(() => {
        EU.aplicarTema(Object.assign({}, EU.sitio.c.tema, { textura: "" }));
        return { capa: !!document.getElementById("eu-textura"), marca: document.documentElement.dataset.euTextura || "", cuerpo: getComputedStyle(document.body).backgroundColor };
      });
      igual([fuera.capa, fuera.marca], [false, ""], "con «Liso» se quita");
      afirmar(fuera.cuerpo !== "rgba(0, 0, 0, 0)", "y el cuerpo recupera su fondo");
      sinErrores(errs, "textura en la página");
      await ctx.close();
      // En un fondo oscuro aclara en vez de oscurecer
      const x = await abrir(base, "tecnologia", { tema: { textura: "madera" } });
      igual(await x.p.evaluate(() => document.getElementById("eu-textura").style.mixBlendMode), "screen", "en fondo oscuro aclara");
      sinErrores(x.errs, "textura en fondo oscuro");
      await x.ctx.close();
      // En el panel: las 4 opciones con su muestra, y la vista previa cambia al tocar
      const c2 = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
      await supabase(c2, (q) => basePanel(q, "bodegon"));
      const pp = await c2.newPage(), e2 = errores(pp);
      await sesionPanel(pp);
      await pp.goto(base + "/panel/", { waitUntil: "networkidle" }); await pp.waitForTimeout(1000);
      await pp.locator(".pnl-nav-in button", { hasText: "Apariencia" }).click(); await pp.waitForTimeout(500);
      igual(await pp.locator(".texturas .forma-op").allInnerTexts(), ["Liso", "Sin dibujo", "Papel", "Madera", "Tela"], "las opciones");
      igual(await pp.locator(".texturas .textura-muestra i").count(), 3, "cada textura con su muestra");
      await pp.locator('.texturas .forma-op[data-v="madera"]').click(); await pp.waitForTimeout(700);
      const fr = pp.frames().find((f) => /\/t\/bodegon\//.test(f.url()));
      igual(await fr.evaluate(() => document.documentElement.dataset.euTextura || ""), "madera", "la vista previa cambia al tocar");
      igual(await pp.evaluate(() => document.documentElement.scrollWidth), 360, "nada se sale de lado a 360 px");
      sinErrores(e2, "panel con texturas");
      await c2.close();
    },
  },
  {
    nombre: "Mascotas: las 16 nuevas, la del negocio primero en el panel y en las plantillas de citas y el restaurante",
    async fn(base) {
      // En el panel del consultorio sale la sección y la muela va primero
      const ctx = await contexto({ extra: { viewport: { width: 360, height: 780 } } });
      await supabase(ctx, (q) => basePanel(q, "consultorio"));
      const p = await ctx.newPage(), errs = errores(p);
      await sesionPanel(p);
      await p.goto(base + "/panel/", { waitUntil: "networkidle" }); await p.waitForTimeout(1000);
      await p.locator(".pnl-nav-in button", { hasText: "Apariencia" }).click(); await p.waitForTimeout(500);
      const nombres = await p.locator(".mascota-op > span:last-child").allInnerTexts();
      igual(nombres.slice(0, 3), ["Sin mascota", "Muela", "Estrella"], "la del consultorio primero");
      igual(nombres.length, 36, "las 35 y «Sin mascota»");
      for (const n of ["Botella", "Pastilla", "Poste de barbero", "Lavadora", "Cesta de mercado", "Pan", "Llanta", "Casco", "Celular", "Caja", "Mazorca", "Labial", "Esmalte de uñas", "Espejo de mano", "Olla"]) afirmar(nombres.includes(n), "está " + n);
      igual(await p.locator(".mascota-op svg").count(), 35, "cada una dibujada");
      await p.locator(".mascota-op", { hasText: "Muela" }).click(); await p.waitForTimeout(300);
      igual(await p.locator(".mascota-op", { hasText: "Muela" }).getAttribute("aria-pressed"), "true", "se elige");
      sinErrores(errs, "panel con mascotas");
      await ctx.close();
      // En la página del salón y del restaurante, flotando abajo a la izquierda
      for (const [plantilla, personaje] of [["salon", "espejo"], ["restaurante", "olla"]]) {
        const x = await abrir(base, plantilla, { animaciones: { personaje, baile: "brincos" } }, { ctx: { extra: { viewport: { width: 360, height: 780 } } } });
        const r = await x.p.evaluate(() => { const m = document.querySelector(".eu-mascota-flota"); const b = m && m.getBoundingClientRect();
          return m ? { svg: !!m.querySelector("svg .em-cuerpo"), baile: m.classList.contains("eu-baile-brincos"), fija: getComputedStyle(m).position, dentro: b.left >= 0 && b.bottom <= innerHeight } : null; });
        igual(r, { svg: true, baile: true, fija: "fixed", dentro: true }, "la mascota en " + plantilla);
        sinErrores(x.errs, plantilla + " con mascota");
        await x.ctx.close();
      }
    },
  },
];
