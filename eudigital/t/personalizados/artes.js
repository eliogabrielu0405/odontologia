/* Plantilla Personalizados: el dibujo de los productos y de los diseños.
   Cada producto (franela, suéter, taza, termo, gorra, medalla, trofeo, placa, cojín, bolso…) es un dibujo de
   500 x 560 que se pinta del color que se elija, con su zona de estampado. Encima va el diseño listo, el
   diseño del dueño (PNG) o el logo y los textos del cliente, y al final las sombras de la tela, para que el
   estampado se vea sobre la prenda y no pegado encima. Los diseños de muestra son originales: ninguna marca.
   Lo usan la página (tarjetas y estudio) y el boceto que se manda por WhatsApp. */
(function () {
  "use strict";
  const FUENTES = {
    bloque: { familia: "P Anton", nombre: "Bloque", archivo: "anton", up: 0.474, lo: 0.455, dig: 0.478, sp: 0.234, alto: 0.86, mayus: true },
    marcador: { familia: "P Marker", nombre: "Marcador", archivo: "permanentmarker", up: 0.672, lo: 0.551, dig: 0.553, sp: 0.37, alto: 0.76 },
    universitaria: { familia: "P Varsity", nombre: "Universitaria", archivo: "graduate", up: 0.665, lo: 0.665, dig: 0.65, sp: 0.35, alto: 0.74, mayus: true },
    firma: { familia: "P Firma", nombre: "Firma", archivo: "yellowtail", up: 0.66, lo: 0.37, dig: 0.382, sp: 0.208, alto: 0.72 },
    clasica: { familia: "P Clasica", nombre: "Clásica", archivo: "cinzel", up: 0.724, lo: 0.646, dig: 0.573, sp: 0.25, alto: 0.72 },
  };
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ESC[c]);
  const rgb = (h) => {
    h = String(h || "").replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h, 16);
    return h.length !== 6 || isNaN(n) ? [40, 40, 40] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const aHex = (r) => "#" + r.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mezclar = (a, b, t) => { const x = rgb(a), y = rgb(b); return aHex(x.map((v, i) => v + (y[i] - v) * t)); };
  const luz = (h) => {
    const [r, g, b] = rgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const oscuro = (h) => luz(h) < 0.3;
  const r1 = (n) => Math.round(n * 10) / 10;

  /* ───────── Texto: ancho aproximado y tamaño que cabe ───────── */
  function ancho(texto, f, tam) {
    const F = FUENTES[f];
    let w = 0;
    for (const c of String(texto)) w += /\s/.test(c) ? F.sp : /\d/.test(c) ? F.dig : c === c.toUpperCase() && c !== c.toLowerCase() ? F.up : /[.,:;!'´·|il]/.test(c) ? 0.3 : F.lo;
    return w * tam;
  }
  const cabe = (texto, f, maxW, tam, extra) => { const w = ancho(texto, f, tam) + (extra || 0) * Math.max(0, String(texto).length - 1); return w > maxW ? tam * (maxW / w) : tam; };
  // Un renglón centrado. op: { max, sep (entre letras), ancla, borde, grosor, giro, opaco }
  function txt(x, y, texto, tam, f, color, op) {
    op = op || {};
    const t = FUENTES[f].mayus ? String(texto).toUpperCase() : String(texto);
    const s = op.max ? cabe(t, f, op.max, tam, op.sep) : tam;
    const giro = op.giro ? ` transform="rotate(${op.giro} ${x} ${y})"` : "";
    const borde = op.borde ? ` stroke="${op.borde}" stroke-width="${op.grosor || 6}" stroke-linejoin="round" paint-order="stroke"` : "";
    return `<text x="${r1(x)}" y="${r1(y)}" font-family="'${FUENTES[f].familia}'" font-size="${r1(s)}"${f === "clasica" ? ' font-weight="700"' : ""} text-anchor="${op.ancla || "middle"}"${op.sep ? ` letter-spacing="${op.sep}"` : ""} fill="${color}"${borde}${op.opaco ? ` opacity="${op.opaco}"` : ""}${giro}>${esc(t)}</text>`;
  }
  const hoja = (x, y, a, l, color) => `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${l}" ry="${r1(l * 0.42)}" transform="rotate(${r1(a)} ${r1(x)} ${r1(y)})" fill="${color}"/>`;
  // Una rama de laurel sobre un arco: de a0 a a1 (grados), con n pares de hojas
  function laurel(cx, cy, r, a0, a1, n, l, color) {
    let out = "";
    for (let i = 0; i < n; i++) {
      const g = a0 + ((a1 - a0) * i) / (n - 1), a = (g * Math.PI) / 180;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      const dir = a1 > a0 ? 90 : -90;
      out += hoja(x + Math.cos(a) * l * 0.7, y + Math.sin(a) * l * 0.7, g + dir - 38 * Math.sign(dir), l, color);
      out += hoja(x - Math.cos(a) * l * 0.7, y - Math.sin(a) * l * 0.7, g + dir + 38 * Math.sign(dir), l, color);
    }
    return out;
  }
  const estrella = (x, y, r, color) => {
    let p = "";
    for (let i = 0; i < 10; i++) { const a = (-90 + i * 36) * Math.PI / 180, d = i % 2 ? r * 0.42 : r; p += (i ? "L" : "M") + r1(x + Math.cos(a) * d) + "," + r1(y + Math.sin(a) * d); }
    return `<path d="${p}Z" fill="${color}"/>`;
  };
  const barras = (x, y, h, color) => {
    const anchos = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 1, 2, 3, 1, 1, 2, 4, 1];
    let out = "", px = x;
    anchos.forEach((w, i) => { if (i % 2 === 0) out += `<rect x="${px}" y="${y}" width="${w * 1.6}" height="${h}" fill="${color}"/>`; px += w * 1.6 + 1.6; });
    return out;
  };

  /* ───────── Los diseños listos ─────────
     Cada uno en su caja (ancho x alto). t = tintas: a (principal), b (acento), c (tercera), fondo (el color
     de la prenda, para los recortes). v = lo que escribe el cliente en los campos del diseño. */
  const ARTES = {
    modo: {
      nombre: "Modo bestia", caja: [300, 360], tintas: { oscuro: ["#F7F7F2", "#D4F53C"], claro: ["#141414", "#E4572E"] },
      dibujar: (t) => txt(150, 42, "Entrena · Suda · Repite", 24, "bloque", t.a, { max: 280, sep: 4 })
        + `<text x="150" y="164" font-family="'P Anton'" font-size="136" text-anchor="middle" fill="none" stroke="${t.a}" stroke-width="3.2">MODO</text>`
        + `<path d="M4,232 L22,224 L300,206 L296,240 L288,236 L282,244 L10,262 L16,250Z" fill="${t.b}"/>`
        + txt(150, 292, "Bestia", 124, "bloque", t.a, { max: 292 })
        + barras(12, 312, 32, t.a) + txt(290, 342, "Serie 01", 26, "bloque", t.a, { ancla: "end", sep: 2 }),
    },
    sinfiltro: {
      nombre: "Sin filtro", caja: [300, 360], tintas: { oscuro: ["#F7F7F2", "#D4F53C"], claro: ["#141414", "#E4572E"] },
      dibujar(t) {
        let gotas = "";
        [[58, 236, 34], [92, 240, 58], [152, 236, 28], [204, 240, 70], [246, 236, 40]].forEach(([x, y, l]) => { gotas += `<path d="M${x},${y} v${l} a4,4 0 0 1 -8,0 v-${l}z" fill="${t.a}"/>`; });
        let puntos = "";
        [[24, 60, 5], [40, 86, 3], [272, 40, 6], [284, 70, 3], [262, 92, 3.5], [20, 120, 2.5], [288, 200, 3]].forEach(([x, y, r]) => { puntos += `<circle cx="${x}" cy="${y}" r="${r}" fill="${t.b}"/>`; });
        return puntos + txt(150, 130, "Sin", 150, "marcador", t.a, { giro: -5 }) + gotas + txt(150, 246, "Filtro", 118, "marcador", t.a, { max: 292, giro: -5 })
          + `<path d="M22,300 C90,286 210,284 280,292 C286,298 284,304 276,304 C200,300 100,304 30,314 C20,312 16,304 22,300Z" fill="${t.b}"/>`
          + `<g transform="rotate(-4 220 338)"><rect x="160" y="322" width="126" height="30" fill="none" stroke="${t.a}" stroke-width="3"/>${txt(223, 345, "Hecho a mano", 20, "bloque", t.a, { max: 112, sep: 2 })}</g>`;
      },
    },
    papa: {
      nombre: "Papá legendario", caja: [300, 360], tintas: { oscuro: ["#F7F7F2", "#D9AE4A"], claro: ["#1B1B1B", "#B3262B"] },
      dibujar: (t) => `<path d="M150,14 L276,46 C278,196 232,286 150,336 C68,286 22,196 24,46Z" fill="none" stroke="${t.a}" stroke-width="7" stroke-linejoin="round"/>`
        + `<path d="M150,30 L262,58 C262,190 222,272 150,318 C78,272 38,190 38,58Z" fill="none" stroke="${t.a}" stroke-width="2.4"/>`
        + estrella(150, 84, 22, t.b) + estrella(100, 92, 10, t.b) + estrella(200, 92, 10, t.b)
        + txt(150, 186, "Papá", 104, "universitaria", t.a, { max: 206 })
        + `<path d="M0,212 L300,212 L282,237 L300,262 L0,262 L18,237Z" fill="${t.b}"/>`
        + txt(150, 252, "Legendario", 44, "bloque", oscuro(t.b) ? "#FFFFFF" : "#141414", { max: 244, sep: 4 })
        + txt(150, 288, "Desde siempre", 18, "bloque", t.a, { max: 104, sep: 2 }),
    },
    promo: {
      nombre: "Promoción", caja: [300, 360], tintas: { oscuro: ["#F7F7F2", "#D4F53C"], claro: ["#16264A", "#B3262B"] },
      campos: [
        { clave: "ano", etiqueta: "Año de la promo", defecto: "27", max: 2, solo: "numeros" },
        { clave: "colegio", etiqueta: "Colegio o grupo", defecto: "U.E. San José", max: 22 },
      ],
      dibujar(t, v, uid) {
        const id = uid + "-arco";
        return `<path id="${id}" d="M34,104 Q150,24 266,104" fill="none"/>`
          + `<text font-family="'P Varsity'" font-size="62" fill="${t.a}" text-anchor="middle"><textPath href="#${id}" startOffset="50%">PROMO</textPath></text>`
          + laurel(150, 196, 128, 136, 208, 6, 13, t.a) + laurel(150, 196, 128, 44, -28, 6, 13, t.a)
          + txt(150, 262, v.ano, 188, "universitaria", t.a, { max: 210, borde: t.b, grosor: 10 })
          + txt(150, 338, v.colegio, 32, "bloque", t.a, { max: 280, sep: 3 });
      },
    },
    equipo: {
      nombre: "Equipo (nombre y número)", caja: [300, 360], cara: "espalda", tintas: { oscuro: ["#F7F7F2", "#D4F53C"], claro: ["#141414", "#B3262B"] },
      campos: [
        { clave: "nombre", etiqueta: "Nombre", defecto: "Ramírez", max: 14 },
        { clave: "numero", etiqueta: "Número", defecto: "10", max: 2, solo: "numeros" },
      ],
      dibujar(t, v, uid) {
        const id = uid + "-arco", s = cabe(v.nombre.toUpperCase(), "bloque", 236, 60, 4);
        return `<path id="${id}" d="M26,104 Q150,52 274,104" fill="none"/>`
          + `<text font-family="'P Anton'" font-size="${r1(s)}" fill="${t.a}" letter-spacing="4" text-anchor="middle"><textPath href="#${id}" startOffset="50%">${esc(v.nombre.toUpperCase())}</textPath></text>`
          + txt(150, 334, v.numero, 268, "universitaria", t.a, { max: 280, borde: t.b, grosor: 12 });
      },
    },
    caribe: {
      nombre: "Mar Caribe", caja: [300, 360], tintas: { oscuro: ["#F7F7F2", "#FF9F45", "#FF5E5B"], claro: ["#12324A", "#F28C28", "#D94E4E"] },
      dibujar(t, v, uid) {
        const id = uid + "-sol";
        let bandas = "";
        [[150, 6], [166, 9], [184, 12], [204, 16], [226, 20]].forEach(([y, h]) => { bandas += `<rect x="40" y="${y}" width="220" height="${h}" fill="#000"/>`; });
        const fronda = (a, l) => `<path d="M176,84 q${r1(Math.cos(a) * l * 0.55)},${r1(Math.sin(a) * l * 0.55 - 14)} ${r1(Math.cos(a) * l)},${r1(Math.sin(a) * l)}" fill="none" stroke="${t.a}" stroke-width="11" stroke-linecap="round"/>`;
        return `<defs><linearGradient id="${id}-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.b}"/><stop offset="1" stop-color="${t.c}"/></linearGradient>`
          + `<mask id="${id}"><rect width="300" height="360" fill="#fff"/>${bandas}</mask></defs>`
          + `<circle cx="150" cy="148" r="108" fill="url(#${id}-g)" mask="url(#${id})"/>`
          + `<path d="M196,250 C200,196 192,136 176,86 L186,82 C206,134 214,196 210,250Z" fill="${t.a}"/>`
          + fronda(3.0, 74) + fronda(2.35, 66) + fronda(3.7, 66) + fronda(0.2, 72) + fronda(-0.6, 66) + fronda(4.5, 48)
          + `<path d="M34,262 q14,-9 28,0 t28,0 t28,0 t28,0 t28,0 t28,0 t28,0" fill="none" stroke="${t.a}" stroke-width="5" stroke-linecap="round"/>`
          + txt(150, 336, "Mar Caribe", 72, "bloque", t.a, { max: 290, sep: 2 })
          + txt(150, 358, "Hecho para el calor", 20, "marcador", t.b, { max: 230 });
      },
    },
    cafe: {
      nombre: "Buenos días", caja: [300, 360], tintas: { oscuro: ["#F7F7F2", "#FFB03A", "#FFB03A"], claro: ["#2A1A12", "#E8742A", "#B4431B"] },
      dibujar(t) {
        let rayos = "";
        for (let i = 0; i < 9; i++) { const a = (180 + i * 22.5) * Math.PI / 180; rayos += `<path d="M${r1(150 + Math.cos(a) * 82)},${r1(128 + Math.sin(a) * 82)} L${r1(150 + Math.cos(a) * 112)},${r1(128 + Math.sin(a) * 112)}" stroke="${t.b}" stroke-width="10" stroke-linecap="round"/>`; }
        return rayos + `<path d="M84,128 A66,66 0 0 1 216,128Z" fill="${t.b}"/><path d="M28,132 H272" stroke="${t.a}" stroke-width="6" stroke-linecap="round"/>`
          + txt(150, 203, "Buenos", 92, "firma", t.a, { max: 260 }) + txt(150, 312, "días", 112, "bloque", t.a, { max: 230, sep: 3 })
          + txt(150, 350, "pero primero, café", 28, "marcador", t.c, { max: 262 });
      },
    },
    cumple: {
      nombre: "Feliz cumple", caja: [300, 360], tintas: { oscuro: ["#F7F7F2", "#D4F53C", "#FF6FA8"], claro: ["#1C1C1C", "#F0386B", "#2B6CD9"] },
      campos: [{ clave: "nombre", etiqueta: "Nombre", defecto: "Sofía", max: 14 }, { clave: "edad", etiqueta: "Años", defecto: "10", max: 3, solo: "numeros" }],
      dibujar(t, v) {
        let papel = "";
        [[24, 34, 18], [70, 18, -24], [262, 26, 30], [286, 84, 12], [14, 108, 40], [236, 14, 0], [40, 66, 66], [276, 130, -18]].forEach(([x, y, a], i) => { papel += `<rect x="${x - 6}" y="${y - 3}" width="13" height="6" transform="rotate(${a} ${x} ${y})" fill="${i % 2 ? t.b : t.c}"/>`; });
        return papel + txt(150, 86, "Feliz", 92, "firma", t.b) + txt(150, 190, "Cumple", 124, "bloque", t.a, { max: 286, sep: 2 })
          + txt(150, 278, v.nombre, 86, "marcador", t.a, { max: 280 }) + txt(150, 340, v.edad + " años", 46, "bloque", t.c, { max: 240, sep: 5 });
      },
    },
    parche: {
      nombre: "Parche «No pares»", caja: [300, 210], tintas: { oscuro: ["#F7F7F2", "#D4F53C"], claro: ["#141414", "#B3262B"] },
      dibujar: (t) => `<rect x="8" y="8" width="284" height="194" rx="30" fill="none" stroke="${t.a}" stroke-width="8"/><rect x="24" y="24" width="252" height="162" rx="20" fill="none" stroke="${t.a}" stroke-width="3" stroke-dasharray="9 7"/>`
        + `<path d="M158,36 L132,76 L150,76 L142,104 L172,62 L154,62Z" fill="${t.b}"/>` + txt(150, 162, "No pares", 72, "bloque", t.a, { max: 236, sep: 2 }),
    },
    lugar: {
      nombre: "1er lugar (medalla)", caja: [300, 300], tintas: null,
      campos: [{ clave: "puesto", etiqueta: "Puesto", defecto: "1er", max: 4 }, { clave: "evento", etiqueta: "Evento", defecto: "Torneo 2026", max: 20 }],
      dibujar: (t, v) => laurel(150, 142, 116, 154, 240, 7, 12, t.a) + laurel(150, 142, 116, 26, -60, 7, 12, t.a)
        + estrella(150, 58, 20, t.a) + txt(150, 146, v.puesto, 84, "clasica", t.a, { max: 170 }) + txt(150, 194, "Lugar", 44, "clasica", t.a, { max: 170, sep: 3 })
        + txt(150, 236, v.evento, 25, "clasica", t.a, { max: 190 }),
    },
    reconocimiento: {
      nombre: "Reconocimiento (placa)", caja: [300, 400], tintas: null,
      campos: [
        { clave: "nombre", etiqueta: "¿A quién?", defecto: "María Pérez", max: 28 },
        { clave: "motivo", etiqueta: "Motivo", defecto: "Por su dedicación y excelencia", max: 60 },
        { clave: "fecha", etiqueta: "Fecha", defecto: "Diciembre 2026", max: 24 },
      ],
      dibujar(t, v) {
        const [m1, m2] = partir(v.motivo, 26);
        return laurel(150, 74, 36, 120, 220, 5, 7, t.a) + laurel(150, 74, 36, 60, -40, 5, 7, t.a) + estrella(150, 72, 14, t.a)
          + txt(150, 146, "Reconocimiento", 32, "clasica", t.a, { max: 280 })
          + `<path d="M50,166 H136 M164,166 H250" stroke="${t.a}" stroke-width="2"/><path d="M150,158 l8,8 -8,8 -8,-8z" fill="${t.a}"/>`
          + txt(150, 202, "otorgado a", 18, "clasica", t.a, { sep: 2 }) + txt(150, 260, v.nombre, 58, "firma", t.a, { max: 270 })
          + `<path d="M40,276 H260" stroke="${t.a}" stroke-width="1.6"/>`
          + txt(150, 308, m1, 18, "clasica", t.a, { max: 270 }) + (m2 ? txt(150, 332, m2, 18, "clasica", t.a, { max: 270 }) : "")
          + txt(150, 378, v.fecha, 17, "clasica", t.a, { max: 220, sep: 1 });
      },
    },
  };
  // Parte un texto en dos renglones por el espacio más cercano a la mitad
  function partir(s, max) {
    s = String(s || "").trim();
    if (s.length <= max) return [s, ""];
    const mitad = s.length / 2;
    let k = -1;
    for (let i = 0; i < s.length; i++) if (s[i] === " " && (k < 0 || Math.abs(i - mitad) < Math.abs(k - mitad))) k = i;
    return k < 0 ? [s, ""] : [s.slice(0, k), s.slice(k + 1)];
  }

  /* ───────── Los productos ─────────
     frente/espalda: { base (la forma pintada), zonas, sombra (encima del estampado), recorte (dónde se puede
     estampar) }. zonas: centro (el estampado grande), pecho (pequeño al lado del corazón), arte (los diseños
     listos); logo y texto separados en el trofeo y la placa. */
  const FRANELA = "M200,58 C225,104 275,104 300,58 L388,82 C420,96 452,140 470,198 L410,248 L384,196 C388,300 390,420 392,522 Q250,534 108,522 C110,420 112,300 116,196 L90,248 L30,198 C48,140 80,96 112,82Z";
  const FRANELA_ATRAS = "M200,58 C222,72 278,72 300,58 L388,82 C420,96 452,140 470,198 L410,248 L384,196 C388,300 390,420 392,522 Q250,534 108,522 C110,420 112,300 116,196 L90,248 L30,198 C48,140 80,96 112,82Z";
  const OVERSIZE = "M198,60 C224,110 276,110 302,60 L404,96 C440,120 468,190 486,262 L416,302 L398,232 C400,330 402,430 404,532 Q250,544 96,532 C98,430 100,330 102,232 L84,302 L14,262 C32,190 60,120 96,96Z";
  const OVERSIZE_ATRAS = OVERSIZE.replace("C224,110 276,110 302,60", "C222,76 278,76 302,60");
  const SUETER = "M184,84 L314,84 L392,112 C424,150 452,300 468,470 L414,484 L388,262 C390,340 392,410 392,470 L392,526 Q250,536 108,526 L108,470 C108,410 110,340 112,262 L86,484 L32,470 C48,300 76,150 108,112Z";

  const CUERPO = {
    franela: "M112,82 C126,118 124,160 116,196 C112,300 110,420 108,522 L392,522 C390,420 388,300 384,196 C376,160 374,118 388,82 L388,40 L112,40Z",
    oversize: "M96,96 C112,140 112,190 102,232 C100,330 98,430 96,532 L404,532 C402,430 400,330 398,232 C388,190 388,140 404,96 L404,40 L96,40Z",
    sueter: "M112,112 C126,168 122,220 112,262 C110,340 108,410 108,526 L392,526 C392,410 390,340 388,262 C378,220 374,168 388,112 L388,20 L112,20Z",
  };
  const tela = (c, uid, forma, cuerpo, pliegues, extra) => ({
    // sombras de la tela: laterales, axilas, costuras; todo encima del estampado y recortado a la prenda
    sombra: `<defs><linearGradient id="${uid}-l" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity="${oscuro(c) ? 0.34 : 0.2}"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${oscuro(c) ? 0.34 : 0.2}"/></linearGradient><filter id="${uid}-b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>`
      + `<radialGradient id="${uid}-h" cx=".42" cy=".2" r=".75"><stop offset="0" stop-color="#fff" stop-opacity="${oscuro(c) ? 0.13 : 0.24}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><clipPath id="${uid}-f"><path d="${forma}"/></clipPath></defs>`
      + `<g clip-path="url(#${uid}-f)"><path d="${cuerpo}" fill="url(#${uid}-l)"/><g filter="url(#${uid}-b)" fill="#000" opacity="${oscuro(c) ? 0.5 : 0.22}">${pliegues}</g><path d="${forma}" fill="url(#${uid}-h)"/>${extra || ""}</g>`,
  });
  const costura = (c) => (oscuro(c) ? "rgba(255,255,255,.28)" : "rgba(0,0,0,.28)");

  function franela(o, uid) {
    const c = o.color, atras = o.cara === "espalda", forma = atras ? FRANELA_ATRAS : FRANELA;
    const pliegues = `<path d="M108,190 C146,206 172,240 182,292 C160,256 136,240 108,236Z"/><path d="M392,190 C354,206 328,240 318,292 C340,256 364,240 392,236Z"/><path d="M152,404 C168,440 172,480 164,530 L146,530 C154,480 152,440 142,408Z"/><path d="M352,380 C330,430 326,480 332,530 L350,530 C344,480 350,430 364,388Z"/><path d="M96,170 L44,214 L92,252 L118,204Z"/><path d="M404,170 L456,214 L408,252 L382,204Z"/>`;
    const extra = `<path d="M112,82 C126,118 124,160 116,196" fill="none" stroke="${costura(c)}" stroke-width="1.6"/><path d="M388,82 C374,118 376,160 384,196" fill="none" stroke="${costura(c)}" stroke-width="1.6"/>`
      + `<path d="M110,508 Q250,520 390,508" fill="none" stroke="${costura(c)}" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M96,240 L38,192" fill="none" stroke="${costura(c)}" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M404,240 L462,192" fill="none" stroke="${costura(c)}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    const cuello = atras
      ? `<path d="M200,58 C222,72 278,72 300,58 L296,70 C274,82 226,82 204,70Z" fill="${mezclar(c, oscuro(c) ? "#ffffff" : "#000000", 0.1)}"/>`
      : `<path d="M200,58 C226,72 274,72 300,58 C275,104 225,104 200,58Z" fill="${mezclar(c, "#000000", 0.42)}"/><path d="M200,58 C225,104 275,104 300,58 L308,62 C282,118 218,118 192,62Z" fill="${mezclar(c, oscuro(c) ? "#ffffff" : "#000000", oscuro(c) ? 0.1 : 0.06)}"/>`;
    return { base: `<path d="${forma}" fill="${c}"/>`, sombra: tela(c, uid, forma, CUERPO.franela, pliegues, extra).sombra + cuello, recorte: forma,
      zonas: atras ? { centro: [142, 108, 216, 276], arte: [150, 104, 200, 240] } : { centro: [148, 130, 204, 262], pecho: [292, 132, 60, 64], arte: [152, 126, 196, 236] } };
  }
  function oversize(o, uid) {
    const c = o.color, atras = o.cara === "espalda", forma = atras ? OVERSIZE_ATRAS : OVERSIZE;
    const pliegues = `<path d="M94,226 C138,244 166,284 174,344 C150,300 126,280 94,274Z"/><path d="M406,226 C362,244 334,284 326,344 C350,300 374,280 406,274Z"/><path d="M144,414 C162,450 166,490 158,542 L138,542 C146,490 144,450 134,418Z"/><path d="M362,392 C338,440 332,490 338,542 L358,542 C350,490 358,440 374,400Z"/><path d="M84,206 L30,270 L84,306 L106,240Z"/><path d="M416,206 L470,270 L416,306 L394,240Z"/>`;
    const extra = `<path d="M96,96 C112,140 112,190 102,232" fill="none" stroke="${costura(c)}" stroke-width="1.6"/><path d="M404,96 C388,140 388,190 398,232" fill="none" stroke="${costura(c)}" stroke-width="1.6"/>`
      + `<path d="M98,518 Q250,530 402,518" fill="none" stroke="${costura(c)}" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M88,294 L22,256" fill="none" stroke="${costura(c)}" stroke-width="1.5" stroke-dasharray="4 3"/><path d="M412,294 L478,256" fill="none" stroke="${costura(c)}" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    const cuello = atras
      ? `<path d="M198,60 C222,76 278,76 302,60 L298,74 C274,88 226,88 202,74Z" fill="${mezclar(c, oscuro(c) ? "#ffffff" : "#000000", 0.1)}"/>`
      : `<path d="M198,60 C226,76 274,76 302,60 C276,110 224,110 198,60Z" fill="${mezclar(c, "#000000", 0.42)}"/><path d="M198,60 C224,110 276,110 302,60 L311,64 C284,126 216,126 189,64Z" fill="${mezclar(c, oscuro(c) ? "#ffffff" : "#000000", oscuro(c) ? 0.1 : 0.06)}"/>`;
    return { base: `<path d="${forma}" fill="${c}"/>`, sombra: tela(c, uid, forma, CUERPO.oversize, pliegues, extra).sombra + cuello, recorte: forma,
      zonas: atras ? { centro: [132, 118, 236, 300], arte: [140, 112, 220, 264] } : { centro: [138, 146, 224, 280], pecho: [298, 146, 64, 68], arte: [140, 142, 220, 264] } };
  }
  function sueter(o, uid) {
    const c = o.color, atras = o.cara === "espalda", claro2 = mezclar(c, oscuro(c) ? "#ffffff" : "#000000", oscuro(c) ? 0.08 : 0.07);
    const costuras = `<path d="M108,470 Q250,480 392,470" fill="none" stroke="${costura(c)}" stroke-width="1.6"/><path d="M112,112 C126,168 122,220 112,262" fill="none" stroke="${costura(c)}" stroke-width="1.6"/><path d="M388,112 C374,168 378,220 388,262" fill="none" stroke="${costura(c)}" stroke-width="1.6"/><path d="M40,452 L90,464 M460,452 L410,464" stroke="${costura(c)}" stroke-width="1.6"/>`
      + (atras ? "" : `<path d="M166,386 L334,386 C344,414 354,440 356,466 L144,466 C146,440 156,414 166,386Z" fill="#000" opacity=".1"/><path d="M166,386 L334,386 C344,414 354,440 356,466 L144,466 C146,440 156,414 166,386Z" fill="none" stroke="${costura(c)}" stroke-width="1.6"/>`);
    const pliegues = `<path d="M104,256 C142,280 164,330 166,400 C146,340 126,316 104,308Z"/><path d="M396,256 C358,280 336,330 334,400 C354,340 374,316 396,308Z"/><path d="M96,220 L62,470 L92,480 L118,270Z"/><path d="M404,220 L438,470 L408,480 L382,270Z"/>` + (atras ? `<path d="M150,120 C150,200 190,268 250,274 C310,268 350,200 350,120 L332,110 L168,110Z"/>` : "");
    const capucha = atras
      ? `<defs><linearGradient id="${uid}-c1" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>`
        + `<path d="M172,92 C158,58 342,58 328,92 C352,150 326,226 250,244 C174,226 148,150 172,92Z" fill="${claro2}"/><path d="M172,92 C158,58 342,58 328,92 C352,150 326,226 250,244 C174,226 148,150 172,92Z" fill="url(#${uid}-c1)"/>`
        + `<path d="M172,92 C200,112 300,112 328,92" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="5"/><path d="M250,106 V242" stroke="${costura(c)}" stroke-width="1.8"/><path d="M190,128 C194,168 212,196 236,214 M310,128 C306,168 288,196 264,214" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="6" stroke-linecap="round"/>`
      : `<path d="M168,112 C140,28 360,28 332,112 C322,150 294,174 250,178 C206,174 178,150 168,112Z" fill="${claro2}"/><path d="M196,104 C192,58 308,58 304,104 C300,136 276,152 250,154 C224,152 200,136 196,104Z" fill="${mezclar(c, "#000000", 0.5)}"/>`
        + `<path d="M228,154 C227,168 226,182 225,196" fill="none" stroke="${mezclar(c, oscuro(c) ? "#ffffff" : "#000000", 0.45)}" stroke-width="5" stroke-linecap="round"/><path d="M272,154 C273,168 274,182 275,196" fill="none" stroke="${mezclar(c, oscuro(c) ? "#ffffff" : "#000000", 0.45)}" stroke-width="5" stroke-linecap="round"/><rect x="221.5" y="194" width="7" height="14" rx="2" fill="#C9CCD1"/><rect x="271.5" y="194" width="7" height="14" rx="2" fill="#C9CCD1"/>`;
    return { base: `<path d="${SUETER}" fill="${c}"/><path d="M108,470 Q250,480 392,470 L392,526 Q250,536 108,526Z" fill="${claro2}"/><path d="M32,470 L86,484 L88,462 L36,448Z M468,470 L414,484 L412,462 L464,448Z" fill="${claro2}"/>`,
      sombra: tela(c, uid, SUETER, CUERPO.sueter, pliegues, costuras).sombra + capucha, recorte: SUETER,
      zonas: atras ? { centro: [150, 262, 200, 196], arte: [146, 258, 208, 204] } : { centro: [150, 216, 200, 162], pecho: [296, 214, 60, 62], arte: [150, 218, 200, 160] } };
  }
  function taza(o, uid) {
    const c = o.color, forma = "M106,152 L106,420 C106,458 150,474 226,474 C302,474 346,458 346,420 L346,152Z";
    return {
      base: `<defs><linearGradient id="${uid}-a" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".5" stop-color="#000" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient></defs><ellipse cx="236" cy="488" rx="150" ry="14" fill="#000" opacity=".18"/><path d="M340,206 C428,204 460,246 460,306 C460,368 426,404 340,404 L340,370 C398,368 424,346 424,306 C424,266 398,240 340,240Z" fill="${c}"/><path d="M340,206 C428,204 460,246 460,306 C460,368 426,404 340,404 L340,370 C398,368 424,346 424,306 C424,266 398,240 340,240Z" fill="url(#${uid}-a)" stroke="#000" stroke-opacity=".16" stroke-width="1.6"/><path d="${forma}" fill="${c}"/>`,
      sombra: `<defs><linearGradient id="${uid}-l" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".12" stop-color="#000" stop-opacity=".04"/><stop offset=".2" stop-color="#fff" stop-opacity="${oscuro(c) ? 0.3 : 0.5}"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".36"/></linearGradient></defs>`
        + `<path d="${forma}" fill="url(#${uid}-l)"/><ellipse cx="226" cy="152" rx="120" ry="25" fill="${mezclar(c, "#ffffff", 0.35)}"/><ellipse cx="226" cy="154" rx="108" ry="19" fill="${mezclar(c, "#000000", 0.45)}"/><path d="M122,158 C140,172 186,176 226,176 C266,176 312,172 330,158 C310,146 270,140 226,140 C182,140 142,146 122,158Z" fill="${mezclar(c, "#000000", 0.62)}"/>`,
      recorte: forma, zonas: { centro: [128, 196, 196, 236], arte: [130, 192, 192, 246] },
    };
  }
  function termo(o, uid) {
    const c = o.color, forma = "M166,136 L334,136 L322,508 C320,524 300,532 250,532 C200,532 180,524 178,508Z";
    return {
      base: `<ellipse cx="250" cy="534" rx="96" ry="12" fill="#000" opacity=".18"/><path d="${forma}" fill="${c}"/>`,
      sombra: `<defs><linearGradient id="${uid}-l" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".4"/><stop offset=".16" stop-color="#000" stop-opacity=".05"/><stop offset=".24" stop-color="#fff" stop-opacity=".42"/><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity="0"/><stop offset=".88" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient></defs>`
        + `<path d="${forma}" fill="url(#${uid}-l)"/><path d="M160,122 L340,122 L336,142 L164,142Z" fill="#C6CACE"/><path d="M160,122 L340,122 L336,142 L164,142Z" fill="url(#${uid}-l)"/>`
        + `<path d="M154,76 C154,64 346,64 346,76 L342,124 L158,124Z" fill="#26282B"/><path d="M154,76 C154,64 346,64 346,76 C346,88 154,88 154,76Z" fill="#3A3D41"/><rect x="214" y="70" width="72" height="11" rx="5.5" fill="#1A1B1D"/><path d="M160,96 L340,96" stroke="#fff" stroke-opacity=".1" stroke-width="3"/>`,
      recorte: forma, zonas: { centro: [188, 176, 124, 300], arte: [184, 186, 132, 270] },
    };
  }
  function gorra(o, uid) {
    const c = o.color, corona = "M112,340 C104,208 168,136 250,136 C332,136 396,208 388,340 C340,322 160,322 112,340Z", visera = "M116,336 C166,308 334,308 384,336 C424,376 388,418 250,420 C112,418 76,376 116,336Z";
    const cos = costura(c);
    return {
      base: `<ellipse cx="250" cy="424" rx="150" ry="13" fill="#000" opacity=".16"/><path d="${corona}" fill="${c}"/><path d="${visera}" fill="${mezclar(c, oscuro(c) ? "#ffffff" : "#000000", 0.08)}"/>`,
      sombra: `<defs><radialGradient id="${uid}-h" cx=".36" cy=".24" r=".9"><stop offset="0" stop-color="#fff" stop-opacity="${oscuro(c) ? 0.16 : 0.32}"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></radialGradient></defs>`
        + `<path d="${corona}" fill="url(#${uid}-h)"/><path d="M250,140 V322 M250,140 C188,160 150,232 142,328 M250,140 C312,160 350,232 358,328" fill="none" stroke="${cos}" stroke-width="1.8"/><circle cx="250" cy="138" r="10" fill="${mezclar(c, "#000000", 0.2)}"/>`
        + `<circle cx="196" cy="214" r="4" fill="${mezclar(c, "#000000", 0.5)}"/><circle cx="304" cy="214" r="4" fill="${mezclar(c, "#000000", 0.5)}"/>`
        + `<path d="${visera}" fill="url(#${uid}-h)"/><path d="M124,350 C176,328 324,328 376,350 M114,366 C170,344 330,344 386,366 M112,383 C168,362 332,362 388,383" fill="none" stroke="${cos}" stroke-width="1.6" stroke-dasharray="5 3"/><path d="M116,336 C166,308 334,308 384,336 C382,341 334,320 250,320 C166,320 118,341 116,336Z" fill="#000" opacity=".28"/>`,
      recorte: corona, zonas: { centro: [184, 206, 132, 104], arte: [180, 204, 140, 104] },
    };
  }
  function medalla(o, uid) {
    const m = o.color, cinta = o.color2 || "#1E4FA3", raya = oscuro(cinta) ? mezclar(cinta, "#ffffff", 0.75) : mezclar(cinta, "#000000", 0.45);
    const cinc = (d) => `<path d="${d}" fill="${cinta}"/>`;
    return {
      base: `<ellipse cx="250" cy="534" rx="120" ry="12" fill="#000" opacity=".16"/>`
        + cinc("M366,-4 L296,-4 L226,250 L262,262Z") + `<path d="M344,-4 L322,-4 L238,254 L250,258Z" fill="${raya}"/><path d="M366,-4 L296,-4 L226,250 L262,262Z" fill="#000" opacity=".28"/>`
        + cinc("M134,-4 L204,-4 L274,250 L238,262Z") + `<path d="M156,-4 L178,-4 L262,254 L250,258Z" fill="${raya}"/>`
        + `<circle cx="250" cy="270" r="18" fill="none" stroke="${mezclar(m, "#000000", 0.25)}" stroke-width="9"/><circle cx="250" cy="400" r="126" fill="${m}"/>`,
      sombra: `<defs><radialGradient id="${uid}-h" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>`
        + `<circle cx="250" cy="400" r="126" fill="url(#${uid}-h)"/><circle cx="250" cy="400" r="121" fill="none" stroke="${mezclar(m, "#000000", 0.4)}" stroke-width="6"/><circle cx="250" cy="400" r="110" fill="none" stroke="${mezclar(m, "#ffffff", 0.5)}" stroke-width="2.5"/><path d="M164,312 C186,290 224,280 262,284" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="7" stroke-linecap="round"/>`,
      recorte: null, circulo: [250, 400, 108], grabado: m, zonas: { centro: [166, 316, 168, 168], arte: [158, 308, 184, 184] },
    };
  }
  function trofeo(o, uid) {
    const m = o.color, copa = "M150,78 L350,78 C350,206 312,272 250,276 C188,272 150,206 150,78Z", h = mezclar(m, "#000000", 0.18);
    return {
      base: `<ellipse cx="250" cy="534" rx="128" ry="12" fill="#000" opacity=".2"/><path d="M156,112 C104,104 88,156 110,190 C126,214 164,222 186,216" fill="none" stroke="${h}" stroke-width="15" stroke-linecap="round"/><path d="M344,112 C396,104 412,156 390,190 C374,214 336,222 314,216" fill="none" stroke="${h}" stroke-width="15" stroke-linecap="round"/>`
        + `<path d="${copa}" fill="${m}"/><ellipse cx="250" cy="78" rx="100" ry="17" fill="${mezclar(m, "#ffffff", 0.35)}"/><ellipse cx="250" cy="80" rx="86" ry="11" fill="${mezclar(m, "#000000", 0.45)}"/>`
        + `<path d="M234,272 L266,272 L262,330 L238,330Z" fill="${h}"/><ellipse cx="250" cy="332" rx="38" ry="10" fill="${m}"/><path d="M188,340 L312,340 L326,366 L174,366Z" fill="${m}"/><rect x="152" y="366" width="196" height="160" rx="6" fill="#1E1E1F"/><rect x="152" y="366" width="196" height="10" fill="#333436"/><rect x="176" y="402" width="148" height="94" rx="4" fill="${m}"/>`,
      sombra: `<defs><linearGradient id="${uid}-l" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".3"/><stop offset=".2" stop-color="#fff" stop-opacity=".45"/><stop offset=".34" stop-color="#fff" stop-opacity="0"/><stop offset=".75" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient></defs>`
        + `<path d="${copa}" fill="url(#${uid}-l)"/><path d="M188,340 L312,340 L326,366 L174,366Z" fill="url(#${uid}-l)"/><rect x="176" y="402" width="148" height="94" rx="4" fill="url(#${uid}-l)" opacity=".7"/><rect x="180" y="406" width="140" height="86" rx="3" fill="none" stroke="${mezclar(m, "#000000", 0.35)}" stroke-width="1.6"/>`,
      recorte: null, grabado: m, zonas: { centro: [204, 104, 92, 104], arte: [196, 98, 108, 112], logo: [204, 104, 92, 104], texto: [184, 408, 132, 82] },
    };
  }
  function placa(o, uid) {
    const b = o.color, p = o.color2 || "#D4A73C", madera = !(luz(b) < 0.03);
    let vetas = "";
    if (madera) for (let i = 0; i < 9; i++) { const y = 70 + i * 52; vetas += `<path d="M96,${y} C170,${y - 10} 320,${y + 14} 404,${y - 4}" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="${2 + (i % 3)}"/>`; }
    return {
      base: `<ellipse cx="250" cy="526" rx="170" ry="12" fill="#000" opacity=".18"/><rect x="88" y="48" width="324" height="468" rx="16" fill="${b}"/>${vetas}<rect x="100" y="60" width="300" height="444" rx="10" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="4"/><rect x="122" y="84" width="256" height="396" rx="6" fill="${p}"/>`,
      sombra: `<defs><linearGradient id="${uid}-l" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs>`
        + `<rect x="122" y="84" width="256" height="396" rx="6" fill="url(#${uid}-l)"/><rect x="132" y="94" width="236" height="376" rx="3" fill="none" stroke="${mezclar(p, "#000000", 0.4)}" stroke-width="2"/>`
        + [[134, 96], [366, 96], [134, 468], [366, 468]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="${mezclar(p, "#000000", 0.25)}"/><path d="M${x - 3},${y} h6" stroke="${mezclar(p, "#ffffff", 0.4)}" stroke-width="1.4"/>`).join("")
        + `<path d="M88,64 Q88,48 104,48 L396,48 Q412,48 412,64 L412,72 Q412,56 396,56 L104,56 Q88,56 88,72Z" fill="#fff" opacity=".18"/>`,
      recorte: null, grabado: p, zonas: { centro: [146, 108, 208, 348], arte: [146, 108, 208, 348], logo: [206, 112, 88, 88], texto: [144, 212, 212, 236] },
    };
  }
  function cojin(o, uid) {
    const c = o.color, forma = "M72,100 C96,120 148,128 250,126 C352,128 404,120 428,100 C408,128 398,186 400,280 C398,374 408,432 428,460 C404,440 352,432 250,434 C148,432 96,440 72,460 C92,432 102,374 100,280 C102,186 92,128 72,100Z";
    return {
      base: `<ellipse cx="250" cy="470" rx="176" ry="13" fill="#000" opacity=".18"/><path d="${forma}" fill="${c}"/>`,
      sombra: `<defs><radialGradient id="${uid}-h" cx=".44" cy=".36" r=".72"><stop offset="0" stop-color="#fff" stop-opacity="${oscuro(c) ? 0.14 : 0.4}"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient></defs>`
        + `<path d="${forma}" fill="url(#${uid}-h)"/><path d="${forma}" fill="none" stroke="${costura(c)}" stroke-width="2"/><path d="M84,112 C112,140 130,160 142,186 M416,112 C388,140 370,160 358,186 M84,448 C112,420 130,400 142,374 M416,448 C388,420 370,400 358,374" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="7" stroke-linecap="round"/>`,
      recorte: forma, zonas: { centro: [144, 172, 212, 216], arte: [150, 160, 200, 240] },
    };
  }
  function bolso(o, uid) {
    const c = o.color, forma = "M108,196 L392,196 L404,512 Q250,524 96,512Z", asa = mezclar(c, oscuro(c) ? "#ffffff" : "#000000", 0.12);
    return {
      base: `<ellipse cx="250" cy="520" rx="166" ry="12" fill="#000" opacity=".18"/><path d="M182,200 C180,96 206,44 250,44 C294,44 320,96 318,200" fill="none" stroke="${mezclar(c, "#000000", 0.25)}" stroke-width="17"/><path d="${forma}" fill="${c}"/>`,
      sombra: `<defs><linearGradient id="${uid}-l" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".26"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".84" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient></defs>`
        + `<path d="${forma}" fill="url(#${uid}-l)"/><path d="M108,196 L392,196 L393,218 L107,218Z" fill="${asa}"/><path d="M107,218 L393,218" stroke="${costura(c)}" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M172,234 C170,110 200,58 250,58 C300,58 330,110 328,234" fill="none" stroke="${asa}" stroke-width="17"/>`
        + `<path d="M164,222 h18 v14 h-18z M318,222 h18 v14 h-18z" fill="none" stroke="${costura(c)}" stroke-width="1.6"/><path d="M128,470 C150,440 156,380 146,330 M374,460 C352,430 348,380 356,340" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="8" stroke-linecap="round"/>`,
      recorte: forma, zonas: { centro: [156, 256, 188, 220], arte: [152, 250, 196, 236] },
    };
  }
  function llavero(o, uid) {
    const c = o.color;
    return {
      base: `<ellipse cx="250" cy="520" rx="118" ry="11" fill="#000" opacity=".16"/><circle cx="250" cy="84" r="50" fill="none" stroke="#A9AEB4" stroke-width="11"/><circle cx="250" cy="84" r="50" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><path d="M250,132 v44" stroke="#8D9298" stroke-width="13" stroke-linecap="round" stroke-dasharray="12 9"/><circle cx="250" cy="348" r="156" fill="${mezclar(c, "#000000", 0.22)}"/><circle cx="250" cy="344" r="154" fill="${c}"/>`,
      sombra: `<defs><radialGradient id="${uid}-h" cx=".34" cy=".26" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient></defs>`
        + `<circle cx="250" cy="344" r="154" fill="url(#${uid}-h)"/><circle cx="250" cy="344" r="146" fill="none" stroke="${costura(c)}" stroke-width="2"/><circle cx="250" cy="206" r="9" fill="${mezclar(c, "#000000", 0.6)}"/>`,
      recorte: null, circulo: [250, 344, 144], zonas: { centro: [154, 256, 192, 184], arte: [150, 236, 200, 220] },
    };
  }
  function lamina(o, uid) {
    const m = o.color, claro = "#F7F6F2";
    return {
      base: `<ellipse cx="250" cy="534" rx="176" ry="11" fill="#000" opacity=".18"/><rect x="82" y="44" width="336" height="482" rx="5" fill="${m}"/><rect x="104" y="66" width="292" height="438" fill="${claro}"/>`,
      sombra: `<defs><linearGradient id="${uid}-l" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".34" stop-color="#fff" stop-opacity=".06"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`
        + `<path d="M104,66 H396 V74 H112 V504 H104Z" fill="#000" opacity=".16"/><rect x="104" y="66" width="292" height="438" fill="url(#${uid}-l)"/><path d="M82,44 L104,66 M418,44 L396,66 M82,526 L104,504 M418,526 L396,504" stroke="#000" stroke-opacity=".3" stroke-width="1.6"/><rect x="83" y="45" width="334" height="480" rx="4" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2"/>`,
      recorte: null, sobre: claro, zonas: { centro: [134, 100, 232, 370], arte: [130, 110, 240, 350] },
    };
  }
  // Lo que no tiene dibujo propio (mousepad, sticker, azulejo…): una pieza lisa con sus esquinas redondas
  function otro(o, uid) {
    const c = o.color;
    return {
      base: `<ellipse cx="250" cy="486" rx="180" ry="12" fill="#000" opacity=".18"/><rect x="70" y="92" width="360" height="376" rx="26" fill="${mezclar(c, "#000000", 0.2)}"/><rect x="70" y="88" width="360" height="374" rx="26" fill="${c}"/>`,
      sombra: `<defs><linearGradient id="${uid}-l" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient></defs><rect x="70" y="88" width="360" height="374" rx="26" fill="url(#${uid}-l)"/><rect x="78" y="96" width="344" height="358" rx="20" fill="none" stroke="${costura(c)}" stroke-width="1.6"/>`,
      recorte: null, zonas: { centro: [110, 128, 280, 294], arte: [120, 116, 260, 318] },
    };
  }
  const DIBUJOS = {
    franela: { nombre: "Franela", dibujar: franela, caras: true, tallas: true },
    oversize: { nombre: "Franela oversize", dibujar: oversize, caras: true, tallas: true },
    sueter: { nombre: "Suéter con capucha", dibujar: sueter, caras: true, tallas: true },
    taza: { nombre: "Taza", dibujar: taza },
    termo: { nombre: "Termo", dibujar: termo },
    gorra: { nombre: "Gorra", dibujar: gorra },
    medalla: { nombre: "Medalla", dibujar: medalla, segundo: "Cinta", metal: true },
    trofeo: { nombre: "Trofeo", dibujar: trofeo, metal: true },
    placa: { nombre: "Placa de reconocimiento", dibujar: placa, segundo: "Metal de la placa", metal: true },
    cojin: { nombre: "Cojín", dibujar: cojin },
    bolso: { nombre: "Bolso de tela", dibujar: bolso },
    llavero: { nombre: "Llavero", dibujar: llavero },
    lamina: { nombre: "Cuadro o afiche", dibujar: lamina },
    otro: { nombre: "Otro producto", dibujar: otro },
  };
  // Grupos del catálogo y de los filtros
  const GRUPOS = [["ropa", "Franelas", ["franela", "oversize"]], ["sueteres", "Suéteres", ["sueter"]], ["tazas", "Tazas y termos", ["taza", "termo"]], ["gorras", "Gorras", ["gorra"]], ["premios", "Medallas y trofeos", ["medalla", "trofeo", "placa"]], ["regalos", "Regalos", ["cojin", "bolso", "llavero", "lamina", "otro"]]];
  const grupoDe = (tipo) => (GRUPOS.find((g) => g[2].includes(tipo)) || GRUPOS[0])[0];

  /* ───────── El dibujo completo ─────────
     o: { tipo, color, color2, cara, uid, arte (id de ARTES), valores (textos del diseño), propia (imagen del
     dueño), logo (imagen del cliente), aspecto (ancho/alto del logo), lineas: [l1, l2], letra, tinta, lugar
     ("centro" | "pecho"), tamano (0.4–1), libre (el diseño va en el lado que se pida), etiqueta (texto accesible), clase } */
  function tintas(o, p, arte) {
    if (p.grabado) { const g = mezclar(p.grabado, "#000000", 0.62); return { a: g, b: g, c: g }; }
    const set = (arte && arte.tintas) || { oscuro: ["#F7F7F2", "#D4F53C"], claro: ["#141414", "#B3262B"] };
    const x = oscuro(p.sobre || o.color) ? set.oscuro : set.claro;
    return { a: x[0], b: x[1], c: x[2] || x[1] };
  }
  const valoresDe = (arte, v) => { const out = {}; (arte.campos || []).forEach((c) => { const t = String((v && v[c.clave]) || "").trim().slice(0, c.max); out[c.clave] = t || c.defecto; }); return out; };
  function encajar(svg, caja, z, arriba) {
    const k = Math.min(z[2] / caja[0], z[3] / caja[1]);
    const x = z[0] + (z[2] - caja[0] * k) / 2, y = arriba ? z[1] : z[1] + (z[3] - caja[1] * k) / 2;
    return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round(k * 1000) / 1000})">${svg}</g>`;
  }
  // El logo y los textos del cliente, apilados dentro de la zona
  function propio(o, p, t) {
    const z = o.lugar === "pecho" && p.zonas.pecho ? p.zonas.pecho : p.zonas.centro;
    const f = FUENTES[o.letra] ? o.letra : "bloque";
    const lin = (o.lineas || []).map((x) => String(x || "").trim()).filter(Boolean);
    const color = o.tinta || t.a;
    const s = Math.max(0.4, Math.min(1, o.tamano || 0.8));
    let out = "";
    const imagen = (zona, alto, y) => {
      const a = Math.max(0.15, Math.min(8, o.aspecto || 1));
      let h = alto, w = h * a;
      if (w > zona[2]) { w = zona[2]; h = w / a; }
      out += `<image href="${esc(o.logo)}" x="${r1(zona[0] + (zona[2] - w) / 2)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" preserveAspectRatio="xMidYMid meet"/>`;
      return h;
    };
    const renglones = (zona, y, tams) => {
      lin.forEach((l, i) => {
        const L = FUENTES[f].mayus ? l.toUpperCase() : l;
        const tam = cabe(L, f, zona[2], tams[Math.min(i, tams.length - 1)]);
        y += tam * FUENTES[f].alto;
        out += txt(zona[0] + zona[2] / 2, y, L, tam, f, color);
        y += tam * 0.24;
      });
      return y;
    };
    if (p.zonas.logo && (o.logo || o.tipo === "trofeo")) {
      if (o.logo) { const q = p.zonas.logo, h0 = q[3] * s; const a = Math.max(0.15, o.aspecto || 1); const h = Math.min(h0, q[2] / a); imagen(q, h, q[1] + (q[3] - h) / 2); }
      if (lin.length) {
        const q = p.zonas.texto, tams = [q[3] * (lin.length > 1 ? 0.34 : 0.42) * s * 1.1, q[3] * 0.26 * s * 1.1];
        const altoT = lin.reduce((acc, l, i) => acc + cabe(FUENTES[f].mayus ? l.toUpperCase() : l, f, q[2], tams[Math.min(i, 1)]) * (FUENTES[f].alto + 0.24), 0);
        renglones(q, q[1] + Math.max(0, (q[3] - altoT) / 2), tams);
      }
      return out;
    }
    const zz = [z[0] + (z[2] * (1 - s)) / 2, z[1], z[2] * s, z[3] * s];
    let y = zz[1];
    if (!(DIBUJOS[o.tipo] || {}).caras) { // lo que no es ropa va centrado de arriba abajo
      const M = (l) => (FUENTES[f].mayus ? l.toUpperCase() : l), tams = o.logo ? [zz[3] * 0.2, zz[3] * 0.14] : [zz[3] * 0.34, zz[3] * 0.26];
      const a = Math.max(0.15, Math.min(8, o.aspecto || 1)), altoL = o.logo ? Math.min(zz[3] * (lin.length ? 0.62 : 1), zz[2] / a) + (lin.length ? zz[3] * 0.05 : 0) : 0;
      const alto = altoL + lin.reduce((q, l, i) => q + cabe(M(l), f, zz[2], tams[Math.min(i, 1)]) * (FUENTES[f].alto + (i < lin.length - 1 ? 0.24 : 0)), 0);
      y = z[1] + Math.max(0, (z[3] - alto) / 2);
    }
    if (o.logo) y += imagen(zz, zz[3] * (lin.length ? 0.62 : 1), y) + (lin.length ? zz[3] * 0.05 : 0);
    if (lin.length) renglones(zz, y, o.logo ? [zz[3] * 0.2, zz[3] * 0.14] : [zz[3] * 0.34, zz[3] * 0.26]);
    return out;
  }
  function svg(o) {
    const D = DIBUJOS[o.tipo] || DIBUJOS.franela;
    const uid = "p" + (o.uid || Math.random().toString(36).slice(2, 8));
    const arte = o.propia ? null : ARTES[o.arte] || null;
    const cara = D.caras ? o.cara || (arte && arte.cara) || "frente" : "frente";
    const p = D.dibujar({ color: o.color || "#1B1B1B", color2: o.color2, cara }, uid);
    const t = tintas(o, p, arte);
    let dentro = "";
    if (o.propia) dentro = `<image href="${esc(o.propia)}" x="${p.zonas.arte[0]}" y="${p.zonas.arte[1]}" width="${p.zonas.arte[2]}" height="${p.zonas.arte[3]}" preserveAspectRatio="xMidYMin meet"/>`;
    else if (arte) { if (!D.caras || o.libre || cara === ((arte && arte.cara) || "frente")) dentro = encajar(arte.dibujar(t, valoresDe(arte, o.valores), uid), arte.caja, p.zonas.arte, D.caras); }
    if (o.logo || (o.lineas || []).some(Boolean)) dentro += propio(o, p, t);
    const recorte = p.recorte ? `<clipPath id="${uid}-c"><path d="${p.recorte}"/></clipPath>` : p.circulo ? `<clipPath id="${uid}-c"><circle cx="${p.circulo[0]}" cy="${p.circulo[1]}" r="${p.circulo[2]}"/></clipPath>` : "";
    const estampa = dentro ? `<g class="estampa"${recorte ? ` clip-path="url(#${uid}-c)"` : ""}>${dentro}</g>` : "";
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 560" class="${o.clase || "dibujo"}"${o.etiqueta ? ` role="img" aria-label="${esc(o.etiqueta)}"` : ' aria-hidden="true"'}>${recorte ? `<defs>${recorte}</defs>` : ""}${p.base}${estampa}${p.sombra}</svg>`;
  }

  // Solo el estampado, sin la prenda: para ponerlo encima de una foto (el modelo de espaldas de la portada)
  function estampa(o) {
    const uid = "e" + (o.uid || Math.random().toString(36).slice(2, 8)), arte = o.propia ? null : ARTES[o.arte] || null, z = [0, 0, 220, 264];
    if (!arte && !o.propia) return "";
    const dentro = o.propia ? `<image href="${esc(o.propia)}" x="0" y="0" width="220" height="264" preserveAspectRatio="xMidYMin meet"/>`
      : encajar(arte.dibujar(tintas(o, { zonas: {} }, arte), valoresDe(arte, o.valores), uid), arte.caja, z, true);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 264" class="estampa-sola" aria-hidden="true"><g class="estampa">${dentro}</g></svg>`;
  }

  window.EU_PERS = { DIBUJOS, ARTES, FUENTES, GRUPOS, grupoDe, svg, estampa, oscuro, luz, mezclar, valoresDe, ancho };
})();
