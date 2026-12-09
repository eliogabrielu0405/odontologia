/* Pruebas sin navegador: la lectura de la tasa del BCV, los archivos que se descargan (Excel y PDF) y
   la función de avisos de Supabase (con el cifrado de verdad, descifrado aquí como lo haría el teléfono). */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const { RAIZ, afirmar, igual } = require("./lib/comun");
const { leerZip } = require("./lib/zip");

const subtle = globalThis.crypto.subtle;
const enc = new TextEncoder();

function cargarDescargas() {
  if (globalThis.EU && globalThis.EU.xlsx) return globalThis.EU;
  globalThis.window = globalThis;
  globalThis.matchMedia = () => ({ matches: false });
  require(path.join(RAIZ, "core", "descargas.js"));
  return globalThis.EU;
}

/* ---------- Web Push: descifrar como el teléfono (RFC 8291) ---------- */
const unir = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
async function hkdf(sal, ikm, info, largo) {
  const k = await subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, largo * 8));
}
async function descifrar(cuerpo, privada, publicaCliente, secreto) {
  const sal = cuerpo.slice(0, 16), largoId = cuerpo[20], idServidor = cuerpo.slice(21, 21 + largoId), cifrado = cuerpo.slice(21 + largoId);
  const pubServidor = await subtle.importKey("raw", idServidor, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const compartido = new Uint8Array(await subtle.deriveBits({ name: "ECDH", public: pubServidor }, privada, 256));
  const ikm = await hkdf(secreto, compartido, unir(enc.encode("WebPush: info\0"), publicaCliente, idServidor), 32);
  const cek = await hkdf(sal, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(sal, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const llave = await subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]);
  const plano = new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: nonce }, llave, cifrado));
  let fin = plano.length - 1;
  while (fin > 0 && plano[fin] === 0) fin--;
  igual(plano[fin], 2, "delimitador del último bloque");
  return JSON.parse(Buffer.from(plano.slice(0, fin)).toString("utf8"));
}
const b64u = (bytes) => Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

module.exports = [
  {
    nombre: "Tasa del BCV: lee DolarApi, cae a la página del BCV y responde 503 si no hay ninguna",
    async fn() {
      const { default: tasa } = await import(pathToFileURL(path.join(RAIZ, "api", "tasa.js")).href);
      const original = globalThis.fetch;
      const casos = [
        [async (u) => (String(u).includes("dolarapi") ? new Response(JSON.stringify({ fuente: "oficial", promedio: 52.3421, fechaActualizacion: "2026-12-03T16:02:11.000Z" })) : new Response("", { status: 500 })), 200, 52.3421],
        [async (u) => (String(u).includes("dolarapi") ? new Response(JSON.stringify([{ fuente: "paralelo", promedio: 80 }, { fuente: "oficial", promedio: 52.5 }])) : new Response("", { status: 500 })), 200, 52.5],
        [async (u) => (String(u).includes("dolarapi") ? new Response("", { status: 502 }) : new Response('<div id="dolar"><div><span> USD</span></div><div><strong> 52,12345678 </strong></div></div><span class="date-display-single" content="2026-12-04T00:00:00-04:00">x</span>')), 200, 52.1235],
        [async () => { throw new Error("sin red"); }, 503, null],
        [async (u) => (String(u).includes("dolarapi") ? new Response(JSON.stringify({ promedio: 0 })) : new Response("<html></html>")), 503, null],
      ];
      try {
        for (const [f, estado, valor] of casos) {
          globalThis.fetch = f;
          const r = await tasa();
          igual(r.status, estado, "estado de la respuesta");
          if (valor != null) { const d = await r.json(); igual(d.valor, valor, "valor de la tasa"); afirmar(/^\d{4}-\d{2}-\d{2}$/.test(d.fecha), "fecha en formato AAAA-MM-DD"); }
          afirmar(/s-maxage/.test(r.headers.get("cache-control")), "queda en el caché de Vercel");
        }
      } finally { globalThis.fetch = original; }
    },
  },
  {
    nombre: "Excel (.xlsx): zip válido, hojas, números con formato y textos escapados",
    async fn() {
      const EU = cargarDescargas();
      const blob = EU.xlsx([
        { nombre: "Resumen", anchos: [30, 14], filas: [[{ v: "Arepas Mary", e: "titulo" }], [{ v: "Forma de pago", e: "encabezado" }, { v: "Dólares", e: "encabezado" }], ["Pago Móvil", { v: 120.5, e: "dinero" }], ['Efectivo <&> "x"', 80]] },
        { nombre: "Pedidos: dic/2026", filas: [["Fecha", "Total"], ["03/12/2026", 12.5]] },
      ]);
      const z = leerZip(new Uint8Array(await blob.arrayBuffer()));
      for (const f of ["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/worksheets/sheet1.xml", "xl/worksheets/sheet2.xml"]) afirmar(z[f], "falta " + f);
      afirmar(z["xl/workbook.xml"].includes('name="Pedidos  dic 2026"'), "el nombre de la hoja se limpia (sin : ni /)");
      afirmar(z["xl/worksheets/sheet1.xml"].includes('<c r="B3" s="2"><v>120.5</v></c>'), "monto como número con formato de moneda");
      afirmar(z["xl/worksheets/sheet1.xml"].includes("Efectivo &lt;&amp;&gt; &quot;x&quot;"), "texto escapado");
      afirmar(z["xl/worksheets/sheet1.xml"].includes('<col min="1" max="1" width="30" customWidth="1"/>'), "ancho de columna");
    },
  },
  {
    nombre: "PDF: estructura válida (catálogo, páginas, imágenes y tabla de referencias exacta)",
    async fn() {
      const EU = cargarDescargas();
      const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 0xff, 0xd9]).toString("base64");
      const lienzo = { width: 1240, height: 1754, toDataURL: () => "data:image/jpeg;base64," + jpg };
      const bytes = new Uint8Array(await EU.pdfDeCanvas([lienzo, lienzo, lienzo]).arrayBuffer());
      const texto = Buffer.from(bytes).toString("latin1");
      afirmar(texto.startsWith("%PDF-1.4"), "empieza como PDF");
      afirmar(texto.includes("/Count 3"), "tres páginas");
      const xref = Number(/startxref\n(\d+)/.exec(texto)[1]);
      afirmar(texto.slice(xref, xref + 4) === "xref", "startxref apunta a la tabla");
      const filas = texto.slice(xref).split("\n").slice(3, 3 + 11);
      filas.forEach((f, i) => { const off = Number(f.slice(0, 10)); afirmar(texto.slice(off).startsWith((i + 1) + " 0 obj"), "la referencia del objeto " + (i + 1) + " es exacta"); });
      afirmar(/\/MediaBox \[0 0 595\.28 84[12]\.\d+\]/.test(texto), "tamaño A4");
    },
  },
  {
    nombre: "Función de avisos: cita nueva al dueño (una sola vez, con la hora de su país), prueba del dueño y pagos solo al admin",
    async fn() {
      // La función es TypeScript sin tipos: se copia como módulo y se corre con un Deno de mentira
      const tmp = path.join(os.tmpdir(), "eu-avisos-" + process.pid + ".mjs");
      fs.writeFileSync(tmp, fs.readFileSync(path.join(RAIZ, "supabase", "functions", "eu-avisos", "index.ts"), "utf8"));
      globalThis.Deno = { env: { get: (k) => ({ SUPABASE_URL: "https://sb.prueba", SUPABASE_SERVICE_ROLE_KEY: "servicio", SUPABASE_ANON_KEY: "anon" })[k] || "" }, serve: () => {} };
      // Teléfono del dueño: su par de llaves y su secreto, como los da el navegador al suscribirse
      const par = await subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
      const pubCliente = new Uint8Array(await subtle.exportKey("raw", par.publicKey));
      const secreto = globalThis.crypto.getRandomValues(new Uint8Array(16));
      const ahora = Date.now();
      const DB = {
        citas: { "11111111-1111-4111-8111-111111111111": { id: "11111111-1111-4111-8111-111111111111", sitio_id: "s1", inicio: "2026-12-04T14:00:00Z", recurso_nombre: "Dra. Salas", servicio: "Limpieza dental", cliente: "Ana Pérez", origen: "pagina", avisado: null, creado: new Date(ahora - 60000).toISOString() },
          "22222222-2222-4222-8222-222222222222": { id: "22222222-2222-4222-8222-222222222222", sitio_id: "s1", inicio: "2026-12-04T15:00:00Z", cliente: "Luis", origen: "pagina", avisado: null, creado: new Date(ahora - 3600000).toISOString() },
          "33333333-3333-4333-8333-333333333333": { id: "33333333-3333-4333-8333-333333333333", sitio_id: "s1", inicio: "2026-12-04T16:00:00Z", cliente: "Pedro", origen: "panel", avisado: null, creado: new Date(ahora - 60000).toISOString() },
          "66666666-6666-4666-8666-666666666666": { id: "66666666-6666-4666-8666-666666666666", sitio_id: "s2", inicio: "2026-12-04T22:30:00Z", servicio: "Corte", cliente: "", origen: "pagina", avisado: null, creado: new Date(ahora - 120000).toISOString() },
          "77777777-7777-4777-8777-777777777777": { id: "77777777-7777-4777-8777-777777777777", sitio_id: "s3", inicio: "2026-12-04T22:30:00Z", servicio: "Corte", cliente: "Juan", origen: "pagina", avisado: null, creado: new Date(ahora - 60000).toISOString() },
          "88888888-8888-4888-8888-888888888888": { id: "88888888-8888-4888-8888-888888888888", sitio_id: "s4", inicio: "2026-12-05T13:00:00Z", servicio: "Maquillaje social", cliente: "Vale", origen: "pagina", avisado: null, creado: new Date(ahora - 60000).toISOString(), datos: { lugar: "domicilio", zona: "Altamira", foto: "webp" } } },
        clave: null, consultas: [], envios: [], vencidas: [], borradas: [],
      };
      const original = globalThis.fetch;
      globalThis.fetch = async (url, op) => {
        url = String(url); op = op || {};
        const metodo = op.method || "GET";
        if (url.startsWith("https://sb.prueba/auth/v1/user")) {
          const a = (op.headers && op.headers.Authorization) || "";
          return a === "Bearer token-dueno" ? new Response(JSON.stringify({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" })) : new Response("{}", { status: 401 });
        }
        if (url.startsWith("https://sb.prueba/rest/v1/")) {
          const ruta = decodeURIComponent(url.slice("https://sb.prueba/rest/v1/".length));
          DB.consultas.push(metodo + " " + ruta);
          if (ruta.startsWith("eu_admins")) return new Response("[]");
          if (ruta.startsWith("rpc/eu_ideas_vencidas")) return new Response(JSON.stringify(DB.vencidas));
          if (ruta.startsWith("eu_avisos_clave")) {
            if (metodo === "POST") { DB.clave = JSON.parse(op.body); return new Response(""); }
            return new Response(JSON.stringify(DB.clave ? [DB.clave] : []));
          }
          if (ruta.startsWith("eu_citas")) {
            const id = /id=eq\.([0-9a-f-]+)/.exec(ruta)[1], c = DB.citas[id];
            if (metodo === "PATCH") { if (!c || c.avisado) return new Response("[]"); c.avisado = JSON.parse(op.body).avisado; return new Response(JSON.stringify([{ id }])); }
            return new Response(JSON.stringify(c ? [c] : []));
          }
          if (ruta.startsWith("eu_sitios") && /dueno=eq\./.test(ruta)) return new Response(JSON.stringify([{ id: "s3", nombre: "Barbería Bogotá", slug: "barberiabogota", plantilla: "barberia", pais: "CO" }]));
          if (ruta.startsWith("eu_sitios")) return new Response(JSON.stringify([/id=eq\.s2/.test(ruta) ? { nombre: "Barber Bros", dueno: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", plantilla: "barberia" }
            : /id=eq\.s3/.test(ruta) ? { nombre: "Barbería Bogotá", dueno: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", plantilla: "barberia", pais: "CO", zona: null }
            : /id=eq\.s4/.test(ruta) ? { nombre: "Salón Bella", dueno: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", plantilla: "salon" }
            : { nombre: "Clínica Sonrisa", dueno: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", plantilla: "consultorio" }]));
          if (ruta.startsWith("eu_cuentas") && metodo === "PATCH") return new Response(JSON.stringify([{ sitio_id: "s3" }]));
          if (ruta.startsWith("eu_cuentas?select=origen")) return new Response(JSON.stringify([{ origen: "registro", aviso_alta: null, vence: "2026-12-19" }]));
          if (ruta.startsWith("eu_cuentas")) return new Response(JSON.stringify([{ idioma: /sitio_id=eq\.s2/.test(ruta) ? "en" : "es" }]));
          if (ruta.startsWith("eu_pagos?select")) return new Response(JSON.stringify([{ id: "44444444-4444-4444-8444-444444444444", sitio_id: "s1", monto: 10, moneda: "USD", metodo: "Zelle", meses: 1, plan: "basico", ciclo: "mensual", estado: "pendiente", avisado: null }]));
          if (ruta.startsWith("eu_pagos?id")) return new Response(JSON.stringify([{ id: "x" }]));
          if (ruta.startsWith("eu_avisos")) {
            const dueno = (/rol=eq\.dueno/.test(ruta) && /user_id=eq\.aaaaaaaa/.test(ruta)) || (DB.admin && /rol=eq\.admin/.test(ruta));
            return new Response(JSON.stringify(dueno ? [{ id: "55555555-5555-4555-8555-555555555555", endpoint: "https://fcm.googleapis.com/fcm/send/telefono-dueno", p256dh: b64u(pubCliente), auth: b64u(secreto) }] : []));
          }
          return new Response("[]");
        }
        if (url === "https://sb.prueba/storage/v1/object/eu-ideas" && metodo === "DELETE") {
          afirmar(op.headers.Authorization === "Bearer servicio", "las fotos se borran con la llave del servidor");
          DB.borradas.push(...JSON.parse(op.body).prefixes); return new Response("[]");
        }
        if (url.startsWith("https://fcm.googleapis.com/")) { DB.envios.push({ url, headers: op.headers, body: new Uint8Array(op.body) }); return new Response("", { status: 201 }); }
        throw new Error("dirección inesperada: " + url);
      };
      try {
        const { atender } = await import(pathToFileURL(tmp).href + "?v=" + Date.now());
        const pedir = (cuerpo, token) => atender(new Request("https://f/eu-avisos", { method: "POST", headers: Object.assign({ "Content-Type": "application/json" }, token ? { Authorization: "Bearer " + token } : {}), body: JSON.stringify(cuerpo) }));
        // 1) Cita nueva desde la página (sin sesión): un aviso al teléfono del dueño
        let r = await (await pedir({ accion: "cita", cita: "11111111-1111-4111-8111-111111111111" })).json();
        igual([r.dispositivos, r.enviados], [1, 1], "se avisa al único teléfono del dueño");
        afirmar(DB.consultas.some((q) => q.startsWith("PATCH eu_citas")), "marca la cita como avisada");
        const envio = DB.envios[0];
        afirmar(/^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]+$/.test(envio.headers.Authorization), "firma VAPID");
        igual(envio.headers["Content-Encoding"], "aes128gcm", "cifrado aes128gcm");
        const aviso = await descifrar(envio.body, par.privateKey, pubCliente, secreto);
        igual(aviso.titulo, "Nueva cita: Ana Pérez", "título del aviso");
        afirmar(aviso.texto.includes("Limpieza dental") && aviso.texto.includes("con Dra. Salas"), "texto con servicio y profesional: " + aviso.texto);
        igual(aviso.url, "/panel/#agenda", "abre la Agenda");
        // 2) La misma cita otra vez: no se repite
        r = await (await pedir({ accion: "cita", cita: "11111111-1111-4111-8111-111111111111" })).json();
        igual(r.repetido, true, "una sola vez por cita");
        // 3) Una cita vieja o hecha desde el panel: no avisa
        r = await (await pedir({ accion: "cita", cita: "22222222-2222-4222-8222-222222222222" })).json();
        igual(r.repetido, true, "cita de hace una hora");
        r = await (await pedir({ accion: "cita", cita: "33333333-3333-4333-8333-333333333333" })).json();
        igual(r.repetido, true, "cita agregada por el dueño");
        igual(DB.envios.length, 1, "solo se mandó el primer aviso");
        // 4) Sin sesión no se puede pedir la prueba ni la clave
        igual((await pedir({ accion: "clave" })).status, 401, "clave sin sesión");
        // 5) El dueño pide la clave y su prueba: va a sus dispositivos de dueño
        r = await (await pedir({ accion: "clave" }, "token-dueno")).json();
        afirmar(r.clave && r.clave.length > 80, "el dueño recibe la clave pública");
        r = await (await pedir({ accion: "prueba", para: "dueno" }, "token-dueno")).json();
        igual(r.enviados, 1, "prueba al teléfono del dueño");
        const prueba = await descifrar(DB.envios[1].body, par.privateKey, pubCliente, secreto);
        igual(prueba.titulo, "Avisos activados", "título de la prueba");
        // 6) Un pago reportado solo va a los dispositivos del admin
        await (await pedir({ accion: "pago", pago: "44444444-4444-4444-8444-444444444444" }, "token-dueno")).json();
        afirmar(DB.consultas.some((q) => q === "GET eu_avisos?select=id,endpoint,p256dh,auth&rol=eq.admin"), "los pagos se avisan solo al admin");
        igual(DB.envios.length, 2, "el teléfono del dueño no recibe avisos de pagos");
        // 7) Un dueño con el panel en inglés recibe el aviso en inglés (y sin nombre: «a customer»)
        r = await (await pedir({ accion: "cita", cita: "66666666-6666-4666-8666-666666666666" })).json();
        igual(r.enviados, 1, "aviso de la barbería");
        const ingles = await descifrar(DB.envios[2].body, par.privateKey, pubCliente, secreto);
        igual(ingles.titulo, "New booking: a customer", "título en inglés");
        igual(ingles.texto.replace(/\s/g, " "), "Fri, Dec 4, 6:30 PM · Corte", "fecha en inglés y hora de Venezuela");
        r = await (await pedir({ accion: "prueba", para: "dueno", idioma: "pt" }, "token-dueno")).json();
        igual((await descifrar(DB.envios[3].body, par.privateKey, pubCliente, secreto)).titulo, "Avisos ativados", "prueba en portugués");
        // 8) Un negocio de Colombia: la hora de la cita en su zona horaria (una hora menos que Caracas)
        r = await (await pedir({ accion: "cita", cita: "77777777-7777-4777-8777-777777777777" })).json();
        igual(r.enviados, 1, "aviso de la barbería de Colombia");
        const bogota = (await descifrar(DB.envios[4].body, par.privateKey, pubCliente, secreto)).texto;
        afirmar(/5:30/.test(bogota) && !/6:30/.test(bogota), "hora de Bogotá: " + bogota);
        const { zonaDe } = await import(pathToFileURL(tmp).href + "?v=" + Date.now());
        igual([zonaDe("US", "America/Chicago"), zonaDe("US", "Europe/Madrid"), zonaDe("es", "Atlantic/Canary"), zonaDe(null, null)],
          ["America/Chicago", "America/New_York", "Atlantic/Canary", "America/Caracas"], "zona horaria de cada negocio");
        // 9) Un registro nuevo de Colombia: el aviso al admin trae la plantilla y el país
        DB.admin = true;
        r = await (await pedir({ accion: "registro" }, "token-dueno")).json();
        igual(r.enviados, 1, "aviso de registro al admin");
        const alta = await descifrar(DB.envios[5].body, par.privateKey, pubCliente, secreto);
        igual(alta.titulo, "Nuevo registro: Barbería Bogotá", "título del registro");
        afirmar(alta.texto.startsWith("Barbería · Colombia · Usuario barberiabogota · Prueba gratis hasta el"), "con la plantilla y el país: " + alta.texto);
        // 10) Una cita a domicilio de un salón: el aviso lo dice, y de paso se borran las fotos de inspiración vencidas
        //     (solo rutas válidas de eu-ideas, por la API de Storage)
        DB.admin = false;
        DB.vencidas = ["bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/cccccccc-cccc-4ccc-8ccc-cccccccccccc.webp", "../otra-pagina/foto.webp", { eu_ideas_vencidas: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg" }];
        r = await (await pedir({ accion: "cita", cita: "88888888-8888-4888-8888-888888888888" })).json();
        igual([r.enviados, r.fotosBorradas], [1, 2], "aviso del salón y dos fotos vencidas borradas");
        igual(DB.borradas, ["bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/cccccccc-cccc-4ccc-8ccc-cccccccccccc.webp", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/dddddddd-dddd-4ddd-8ddd-dddddddddddd.jpg"], "solo rutas de eu-ideas");
        const salon = await descifrar(DB.envios[6].body, par.privateKey, pubCliente, secreto);
        igual(salon.titulo, "Nueva cita: Vale", "título de la cita del salón");
        afirmar(/Maquillaje social · a domicilio$/.test(salon.texto), "dice que es a domicilio: " + salon.texto);
        // 11) La limpieza diaria (sin sesión) solo borra las fotos vencidas: no avisa a nadie ni toca otra cosa
        DB.vencidas = ["eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee/ffffffff-ffff-4fff-8fff-ffffffffffff.webp"]; DB.borradas = [];
        const enviosAntes = DB.envios.length;
        r = await (await pedir({ accion: "limpiar" })).json();
        igual([r.fotosBorradas, DB.borradas, DB.envios.length], [1, ["eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee/ffffffff-ffff-4fff-8fff-ffffffffffff.webp"], enviosAntes], "limpieza diaria");
        DB.vencidas = [];
        igual((await (await pedir({ accion: "limpiar" })).json()).fotosBorradas, 0, "sin fotos vencidas no borra nada");
      } finally { globalThis.fetch = original; delete globalThis.Deno; fs.rmSync(tmp, { force: true }); }
    },
  },
];
