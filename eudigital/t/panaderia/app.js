/* Plantilla Panadería: la vitrina de vidrio con el pan de la casa, el letrero «Pan caliente» que se
   enciende durante la hora siguiente a cada hornada, productos dibujados, inventario del pan de cada
   día («Se acabó por hoy»), tortas por encargo que el cliente arma y ve dibujadas (tamaño, bizcocho,
   relleno, cubierta, decoración y mensaje), lo de fiestas con una calculadora por invitados, el día y
   la hora de entrega de lo encargado, el abono para apartar y el pedido por WhatsApp.
   Las tortas (tortas.activo) y lo de fiestas (fiestas.activo) se encienden y se apagan en el panel. */
EU.alListo(function (sitio) {
  "use strict";
  const K = window.EU_CATALOGOS;
  const memoria = EU.cliente || { datos: () => ({}), recordar() {}, rellenar() {}, ofrecerRepetir() {} };
  const ofertas = EU.promos || {
    calcular: () => ({ monto: 0, texto: "" }), lineas: () => [],
    caja: () => Object.assign(document.createElement("div"), { hidden: true, actualizar() {} }),
  };
  const envio = EU.envio || null;
  const c = sitio.c;
  const P = EU.plantilla || {};
  const $ = (s) => document.querySelector(s);
  const esc = EU.esc;
  const usd = EU.usd;
  const tr = (s) => (EU.t ? EU.t(s) : s);
  const redondear = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const LINEA = "----------------------------------------";
  const LOCALE = (EU.idiomaInfo && EU.idiomaInfo.locale) || "es-VE";

  // Los textos de esta plantilla van primero; los fijos se dicen como en el país del negocio («torta»
  // es «tarta» en España, «pasapalos» son «pasabocas» en Colombia) y su traducción sale de la original
  textosPropios();
  const voz = typeof P.voz === "function" ? P.voz : (t) => t;
  const pais = (t) => {
    const x = K.textoDelPais(voz(t, EU.pais.id), EU.pais);
    if (x !== t && EU.idiomaComo) EU.idiomaComo(t, x, (s) => K.textoDelPais(s, EU.pais));
    return x;
  };

  /* ───────── Colores ───────── */
  const rgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || "")); const n = m ? parseInt(m[1], 16) : 0xf3d9a4; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const mezclar = (a, b, t) => { const x = rgb(a), y = rgb(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const luzDe = (h) => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const CONF = ["#D6456B", "#3BB3E0", "#F4C430", "#7B4FC9", "#2E9E44", "#FF7A2F"];

  /* ───────── Dibujos de los productos (cuando no tienen foto) ───────── */
  const DIB = new Map((P.dibujos || []).map((d) => [d[0], d]));
  const B = 'stroke="#000" stroke-opacity=".16" stroke-width="1.5"';
  const sombra = (d, o) => `<path d="${d}" fill="#000" opacity="${o || ".12"}"/>`;
  const luz = (x, y, w, h, o) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="#fff" opacity="${o || ".38"}"/>`;
  const llama = (x, y, s) => `<path class="llama" d="M${x} ${y - 9 * s}q${5 * s} ${6 * s} 0 ${10 * s}q${-5 * s} -${4 * s} 0 -${10 * s}z" fill="#FFB020"/><path class="llama" d="M${x} ${y - 5 * s}q${2.4 * s} ${3 * s} 0 ${5.5 * s}q${-2.4 * s} -${2 * s} 0 -${5.5 * s}z" fill="#FFF1A8"/>`;
  const FORMAS = {
    canilla: (a, b, k) => `<g transform="rotate(-16 50 60)"><path d="M7 60q0-14 15-15h56q15 1 15 15t-15 15H22Q7 74 7 60z" fill="${a}" ${B}/>
      ${sombra("M9 64q3 10 13 10h56q11 0 14-10-5 5-14 5H22q-9 0-13-5z", ".16")}
      <path d="M21 55q7 6 14 0M37 54q7 6 14 0M53 54q7 6 14 0M69 55q6 5 12 0" stroke="${b}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M21 57q7 6 14 0M37 56q7 6 14 0M53 56q7 6 14 0M69 57q6 5 12 0" stroke="${k}" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".55"/>
      ${luz(22, 48, 52, 3, ".3")}</g>`,
    campesino: (a, b, k) => `<path d="M12 72q0-40 38-40t38 40q0 13-38 13T12 72z" fill="${a}" ${B}/>
      ${sombra("M70 38q18 10 18 34 0 13-38 13 26-6 26-22 0-14-6-25z", ".14")}
      <path d="M36 45l28 22M64 45L36 67" stroke="${b}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M36 45l28 22M64 45L36 67" stroke="${k}" stroke-width="1.3" stroke-linecap="round" opacity=".5"/>
      <g fill="#fff" opacity=".6"><circle cx="27" cy="58" r="1.3"/><circle cx="45" cy="40" r="1.1"/><circle cx="72" cy="55" r="1.3"/><circle cx="58" cy="76" r="1.1"/><circle cx="24" cy="70" r="1"/><circle cx="78" cy="68" r="1"/></g>
      ${luz(28, 42, 18, 3, ".28")}`,
    molde: (a, b, k) => {
      const reb = (dx, dy, r) => `<g transform="translate(${dx} ${dy}) rotate(${r} 50 56)"><path d="M24 88V50q-9-3-9-13 0-15 21-15 9 0 14 5 5-5 14-5 21 0 21 15 0 10-9 13v38z" fill="${a}" ${B}/>
        <path d="M29 83V47q-8-2-8-10 0-10 15-10 8 0 14 6 6-6 14-6 15 0 15 10 0 8-8 10v36z" fill="${b}"/>
        <g fill="${k}" opacity=".24"><circle cx="40" cy="50" r="1.6"/><circle cx="56" cy="58" r="1.3"/><circle cx="46" cy="68" r="1.5"/><circle cx="62" cy="44" r="1.2"/><circle cx="58" cy="74" r="1.4"/><circle cx="38" cy="62" r="1.1"/><circle cx="66" cy="64" r="1.2"/></g></g>`;
      return reb(9, -6, 7) + reb(-7, 3, -5);
    },
    sobado: (a, b) => {
      const bollo = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${a}" ${B}/><path d="M${cx - rx * 0.6} ${cy - ry * 0.25}q${rx * 0.6} -${ry * 0.62} ${rx * 1.2} 0" stroke="#fff" stroke-opacity=".4" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
      return `${bollo(29, 68, 19, 16)}${bollo(71, 68, 19, 16)}${bollo(50, 59, 21, 19)}
        ${sombra("M12 72q8 12 38 12t38-12q-6 7-38 7t-38-7z", ".12")}
        <g fill="${b}"><circle cx="44" cy="50" r="1.5"/><circle cx="55" cy="47" r="1.3"/><circle cx="50" cy="55" r="1.2"/><circle cx="24" cy="62" r="1.2"/><circle cx="76" cy="63" r="1.3"/><circle cx="33" cy="60" r="1"/><circle cx="66" cy="60" r="1"/></g>`;
    },
    panjamon: (a, b, k) => `<path d="M8 61q0-18 16-18h46v37H24Q8 80 8 61z" fill="${a}" ${B}/>
      ${luz(18, 47, 42, 3.4, ".35")}${sombra("M10 67q2 13 14 13h46v-6H24q-10 0-14-7z", ".14")}
      <path d="M22 44v35M36 44v35M50 44v35" stroke="#000" stroke-opacity=".06" stroke-width="3"/>
      <ellipse cx="70" cy="61.5" rx="17" ry="18.5" fill="#F3DDB5" ${B}/>
      <path d="M70 61a3 3 0 0 1 6 0a6 6 0 0 1-12 0a9 9 0 0 1 18 0a12 12 0 0 1-24 0" stroke="${b}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <g fill="${k}"><circle cx="62" cy="51" r="2.3"/><circle cx="79" cy="70" r="2.3"/><circle cx="63" cy="73" r="2.1"/></g>
      <g fill="#D52B1E"><circle cx="62" cy="51" r=".9"/><circle cx="79" cy="70" r=".9"/><circle cx="63" cy="73" r=".8"/></g>
      <g fill="#4A2414"><ellipse cx="78" cy="52" rx="1.7" ry="1.1"/><ellipse cx="71" cy="76" rx="1.6" ry="1"/></g>`,
    cachito: (a, b, k) => `<path d="M17 62q-11 6-11 18 9 0 15-5z" fill="${a}" ${B}/><path d="M83 62q11 6 11 18-9 0-15-5z" fill="${a}" ${B}/>
      <path d="M22 54q-7 11-3 22 9 3 17-3l3-18q-9-5-17-1z" fill="${a}" ${B}/><path d="M78 54q7 11 3 22-9 3-17-3l-3-18q9-5 17-1z" fill="${a}" ${B}/>
      <path d="M35 47q15-10 30 0l5 30q-20 9-40 0z" fill="${a}" ${B}/>
      ${sombra("M30 77q20 9 40 0l-1 5q-19 7-38 0z", ".14")}${sombra("M19 76q9 3 17-3l1 4q-9 5-18 1z", ".12")}${sombra("M81 76q-9 3-17-3l-1 4q9 5 18 1z", ".12")}
      <path d="M38 55q12-6 24 0M37 65q13-6 26 0" stroke="${k}" stroke-opacity=".45" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${luz(40, 49, 18, 3.2, ".42")}<path d="M24 60q4-3 10-3M76 60q-4-3-10-3" stroke="${b}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>`,
    pastelito: (a, b, k) => `<path d="M13 50q0-10 10-11l53-3q11 0 11 11v27q0 10-10 11l-54 3q-10 0-10-10z" fill="${a}" ${B}/>
      ${sombra("M13 72q37 6 74-3v4q0 10-10 11l-54 3q-10 0-10-10z", ".14")}
      <path d="M13 69q37 5 74-3M13 75q37 5 74-3" stroke="${k}" stroke-opacity=".3" stroke-width="1.8" fill="none"/>
      <path d="M33 47l5 9M47 45l5 9M61 44l5 9" stroke="${k}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M22 46q20-6 42-7" stroke="${b}" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".9"/>`,
    empanada: (a, b, k) => `<path d="M8 72q2-31 42-33 40 2 42 33-42 12-84 0z" fill="${a}" ${B}/>
      ${sombra("M8 72q42 12 84 0-2 8-42 10-40-2-42-10z", ".16")}
      <path d="M13 70q2-26 37-28 35 2 37 28" stroke="${k}" stroke-width="3.8" stroke-dasharray=".1 6.4" stroke-linecap="round" fill="none" opacity=".6"/>
      <g fill="${b}" opacity=".9"><ellipse cx="36" cy="57" rx="2.6" ry="1.5"/><ellipse cx="58" cy="53" rx="2.2" ry="1.3"/><ellipse cx="67" cy="63" rx="2.8" ry="1.6"/><ellipse cx="45" cy="65" rx="2" ry="1.2"/><ellipse cx="27" cy="66" rx="1.8" ry="1.1"/></g>
      ${luz(28, 48, 34, 3, ".3")}`,
    golfeado: (a, b, k) => `<ellipse cx="50" cy="66" rx="38" ry="24" fill="${a}" ${B}/>
      ${sombra("M12 68q2 22 38 22t38-22q-4 14-38 14T12 68z", ".14")}
      <ellipse cx="50" cy="63" rx="31" ry="18" fill="${b}" opacity=".5"/>
      <path d="M50 63a3.5 2.2 0 0 1 7 0a7 4.4 0 0 1-14 0a10.5 6.6 0 0 1 21 0a14 8.8 0 0 1-28 0a17.5 11 0 0 1 35 0" stroke="${b}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
      <path d="M28 57q22-12 44 0" stroke="#fff" stroke-opacity=".3" stroke-width="3" fill="none" stroke-linecap="round"/>
      <g fill="${k}"><rect x="39" y="51" width="5.5" height="2.4" rx="1.2" transform="rotate(-20 42 52)"/><rect x="56" y="57" width="5.5" height="2.4" rx="1.2" transform="rotate(25 58 58)"/>
      <rect x="45" y="66" width="5.5" height="2.4" rx="1.2" transform="rotate(10 48 67)"/><rect x="62" y="68" width="4.5" height="2.2" rx="1.1"/><rect x="33" y="63" width="5" height="2.2" rx="1.1" transform="rotate(-30 35 64)"/><rect x="52" y="47" width="4.5" height="2.2" rx="1.1"/><rect x="68" y="59" width="4.5" height="2.2" rx="1.1" transform="rotate(40 70 60)"/></g>`,
    dona: (a, b, k) => {
      const ch = [[30, 53, 20], [41, 46, -30], [60, 46, 40], [71, 55, -10], [65, 67, 30], [37, 67, -40], [52, 43, 80], [25, 61, 60], [75, 62, 10], [50, 72, -15]];
      return `<ellipse cx="50" cy="64" rx="38" ry="26" fill="${a}" ${B}/>${sombra("M12 66q2 24 38 24t38-24q-3 16-38 16T12 66z", ".16")}
        <path d="M16 60q3-21 34-22 31 1 34 22-1 8-6 9-4 6-8 2-6 6-12 5-6 3-10-1-8 4-14-1-6 1-9-3-8 0-9-11z" fill="${b}"/>
        <ellipse cx="50" cy="60" rx="12" ry="7.5" fill="${a}"/><ellipse cx="50" cy="61.5" rx="10" ry="5.6" fill="#000" opacity=".28"/>
        ${luz(25, 45, 24, 3.4, ".45")}
        ${ch.map(([x, y, r], i) => `<rect x="${x - 2.7}" y="${y - 1}" width="5.4" height="2.1" rx="1" fill="${i % 3 === 0 ? k : CONF[i % CONF.length]}" transform="rotate(${r} ${x} ${y})"/>`).join("")}`;
    },
    cupcake: (a, b, k) => `<path d="M26 60h48l-6 30H32z" fill="${b}" ${B}/>
      <path d="M34 60l3 30M42 60l1.5 30M50 60v30M58 60l-1.5 30M66 60l-3 30" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>
      <path d="M22 62q-4-9 6-12-1-10 10-11 2-9 12-9t12 9q11 1 10 11 10 3 6 12z" fill="${a}" ${B}/>
      <path d="M27 52q23 6 46 0M34 42q16 5 32 0" stroke="#000" stroke-opacity=".08" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${luz(31, 44, 16, 3, ".55")}
      ${[[36, 48, 30], [58, 46, -40], [44, 56, 70], [64, 55, 10], [50, 40, -20]].map(([x, y, r], i) => `<rect x="${x - 2.5}" y="${y - 1}" width="5" height="2" rx="1" fill="${CONF[(i + 1) % CONF.length]}" transform="rotate(${r} ${x} ${y})"/>`).join("")}
      <path d="M51 21q2-8 8-10" stroke="#4E7A3A" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="26" r="6.5" fill="${k}" ${B}/><circle cx="48" cy="24" r="1.8" fill="#fff" opacity=".6"/>`,
    porcion: (a, b, k) => {
      const capa = (t1, t2, col) => `<path d="M12 ${44 + t1}L54 ${52 + t1}V${52 + t2}L12 ${44 + t2}z" fill="${col}"/>`;
      const crema = mezclar(k, "#ffffff", 0.35);
      return `<path d="M54 52Q74 46 88 34V74Q74 86 54 92z" fill="${k}" ${B}/>${sombra("M54 52Q74 46 88 34V74Q74 86 54 92z", ".2")}
        ${capa(0, 12, a)}${capa(12, 17, b)}${capa(17, 27, a)}${capa(27, 32, b)}${capa(32, 40, a)}
        <path d="M12 44L54 52V92L12 84z" fill="none" ${B}/><path d="M12 44h0" stroke="${k}"/>
        <path d="M12 44L54 52Q74 46 88 34L46 30z" fill="${k}" ${B}/><path d="M12 44L54 52Q74 46 88 34" stroke="${crema}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>
        ${[[60, 49], [70, 45], [80, 39]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${crema}" ${B}/>`).join("")}
        <circle cx="54" cy="38" r="5" fill="#D6456B" ${B}/><circle cx="52.5" cy="36.5" r="1.4" fill="#fff" opacity=".6"/><path d="M55 33q1-5 5-6" stroke="#4E7A3A" stroke-width="1.6" fill="none"/>`;
    },
    tresleches: (a, b, k) => `<rect x="18" y="50" width="64" height="32" rx="3" fill="${a}" ${B}/>
      <path d="M16 56q0-14 9-12 3-9 10-6 4-8 11-4 6-7 12-1 7-5 11 3 8-3 10 6 7 1 5 14z" fill="${b}" ${B}/>
      <g fill="#A0622D" opacity=".8"><circle cx="34" cy="47" r="1"/><circle cx="46" cy="44" r="1.1"/><circle cx="58" cy="46" r="1"/><circle cx="68" cy="49" r="1.1"/><circle cx="40" cy="51" r=".9"/><circle cx="62" cy="52" r=".9"/><circle cx="28" cy="52" r=".9"/></g>
      <circle cx="50" cy="38" r="5" fill="${k}" ${B}/><circle cx="48.5" cy="36.5" r="1.4" fill="#fff" opacity=".6"/>
      <path d="M12 64h76l-5 26q-1 3-4 3H21q-3 0-4-3z" fill="#FFFFFF" opacity=".88" ${B}/><path d="M12 64h76" stroke="#000" stroke-opacity=".14" stroke-width="2"/>
      <path d="M20 80h60" stroke="${a}" stroke-width="6" opacity=".35"/>`,
    quesillo: (a, b, k) => `<ellipse cx="50" cy="84" rx="43" ry="9" fill="${k}" ${B}/><ellipse cx="50" cy="82" rx="34" ry="6" fill="${b}" opacity=".9"/>
      <path d="M22 80l7-35h42l7 35q-28 8-56 0z" fill="${a}" ${B}/>
      <g fill="#fff" opacity=".4"><ellipse cx="38" cy="62" rx="1.8" ry="1.2"/><ellipse cx="58" cy="58" rx="1.5" ry="1"/><ellipse cx="48" cy="70" rx="2" ry="1.3"/><ellipse cx="64" cy="70" rx="1.4" ry=".9"/><ellipse cx="34" cy="74" rx="1.3" ry=".9"/><ellipse cx="52" cy="60" rx="1.1" ry=".8"/></g>
      ${[[31, 9], [38, 15], [45, 7], [52, 13], [59, 8], [66, 11]].map(([x, l]) => `<rect x="${x - 2.2}" y="45" width="4.4" height="${l}" rx="2.2" fill="${b}"/>`).join("")}
      <ellipse cx="50" cy="45" rx="21" ry="5.5" fill="${b}"/>${luz(29, 52, 3.4, 22, ".35")}`,
    marquesa: (a, b) => `<path d="M16 42l12-8h58l-12 8z" fill="${a}" ${B}/><rect x="16" y="42" width="58" height="44" fill="${a}" ${B}/>
      <path d="M74 42l12-8v44l-12 8z" fill="${a}" ${B}/>${sombra("M74 42l12-8v44l-12 8z", ".25")}
      <rect x="16" y="50" width="58" height="5" fill="${b}"/><rect x="16" y="62" width="58" height="5" fill="${b}"/><rect x="16" y="74" width="58" height="5" fill="${b}"/>
      <path d="M74 50l12-8v5l-12 8zM74 62l12-8v5l-12 8zM74 74l12-8v5l-12 8z" fill="${b}" opacity=".75"/>
      <path d="M33 39q3-3 6 0M49 37q3-3 6 0M62 39q3-3 6 0M42 41q3-3 6 0M56 41q3-3 6 0" stroke="${b}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    milhojas: (a, b, k) => `<rect x="14" y="70" width="72" height="13" rx="3" fill="${a}" ${B}/><rect x="16" y="62" width="68" height="9" rx="2" fill="${b}"/>
      <rect x="14" y="52" width="72" height="11" rx="3" fill="${a}" ${B}/><rect x="16" y="44" width="68" height="9" rx="2" fill="${b}"/>
      <path d="M14 76h72M14 57h72" stroke="#8A5424" stroke-opacity=".35" stroke-width="1.4" stroke-dasharray="3 2"/>
      <rect x="13" y="33" width="74" height="12" rx="3" fill="${k}" ${B}/>
      <path d="M20 36h60M20 40.5h60" stroke="#5A2E1A" stroke-width="1.5"/><path d="M28 34v10M40 34v10M52 34v10M64 34v10M76 34v10" stroke="#5A2E1A" stroke-width=".9" opacity=".6"/>`,
    galletas: (a, b, k) => {
      const g = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${a}" ${B}/><circle cx="${cx}" cy="${cy}" r="${r - 5}" fill="${k}" opacity=".35"/>
        ${[[-0.4, -0.35], [0.3, -0.45], [0.45, 0.15], [-0.1, 0.35], [-0.5, 0.25], [0.05, -0.05]].map(([dx, dy]) => `<path d="M${cx + dx * r} ${cy + dy * r}q2.6-2 4 .4t-1 3.6q-3 .6-3.6-1.4t.6-2.6z" fill="${b}"/>`).join("")}`;
      return g(64, 64, 22) + g(40, 54, 27);
    },
    besitos: (a, b, k) => {
      const una = (cx, cy, s) => `<g transform="translate(${cx} ${cy}) scale(${s})"><path d="M-15 0h30l-4 14h-22z" fill="${b}" ${B}/>
        <path d="M-12 0l3 14M-6 0l2 14M0 0v14M6 0l-2 14M12 0l-3 14" stroke="#fff" stroke-opacity=".45" stroke-width="1.4"/>
        <path d="M-16 1q-2-16 16-20 18 4 16 20z" fill="${a}" ${B}/>
        <path d="M-8-8q3-3 5 0M2-12q3-3 5 0M-2-3q3-3 5 0M6-4q3-3 5 0M-11-2q2-2 4 0" stroke="${k}" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`;
      return una(50, 62, 1.12) + una(28, 74, 0.95) + una(72, 74, 0.95);
    },
    torta: (a, b, k) => `<ellipse cx="50" cy="87" rx="42" ry="7" fill="#FFFFFF" ${B}/>
      <path d="M17 58v24a33 7 0 0 0 66 0V58z" fill="${a}" ${B}/><ellipse cx="50" cy="58" rx="33" ry="7" fill="${a}" ${B}/>
      <path d="M17 70a33 7 0 0 0 66 0v5a33 7 0 0 1-66 0z" fill="${b}"/>
      <path d="M30 40v18a20 5 0 0 0 40 0V40z" fill="${a}" ${B}/><ellipse cx="50" cy="40" rx="20" ry="5" fill="${a}" ${B}/>
      <path d="M30 49a20 5 0 0 0 40 0v4a20 5 0 0 1-40 0z" fill="${b}"/>
      ${[[24, 64], [36, 66], [50, 67], [64, 66], [76, 64]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${k}"/>`).join("")}
      <rect x="48" y="22" width="4" height="15" rx="1.5" fill="${k}"/>${llama(50, 22, 0.9)}`,
    taza: (a, b, k) => `<ellipse cx="48" cy="84" rx="37" ry="7" fill="#FFFFFF" ${B}/><ellipse cx="48" cy="83" rx="24" ry="3.6" fill="#000" opacity=".07"/>
      <path d="M73 52q15-1 13 13t-16 12" stroke="#000" stroke-opacity=".16" stroke-width="8" fill="none" stroke-linecap="round"/>
      <path d="M73 52q15-1 13 13t-16 12" stroke="${a}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M20 46h56l-5 30q-2 8-10 8H35q-8 0-10-8z" fill="${a}" ${B}/>
      <ellipse cx="48" cy="46" rx="28" ry="6.5" fill="${b}" ${B}/><ellipse cx="46" cy="45.5" rx="17" ry="3.6" fill="${k}" opacity=".85"/>
      ${luz(25, 52, 4, 20, ".45")}
      <path d="M38 34q-5-6 0-12t0-12M52 34q-5-6 0-12t0-12" stroke="#A89A8E" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".7"/>`,
    vaso: (a, b, k) => `<path d="M60 8l-9 60" stroke="${k}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M26 24h48l-6 62q-1 5-6 5H38q-5 0-6-5z" fill="#EEF7FB" opacity=".85" ${B}/>
      <path d="M28.5 40h43l-4.6 45q-.6 3.5-4 3.5H37.6q-3.4 0-4-3.5z" fill="${a}"/><path d="M28.5 40h43" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
      <circle cx="73" cy="27" r="11" fill="${b}" ${B}/><circle cx="73" cy="27" r="8" fill="${a}"/><path d="M73 19v16M65 27h16M67.4 21.4l11.2 11.2M78.6 21.4l-11.2 11.2" stroke="${b}" stroke-width="1.2"/>
      ${luz(31, 44, 3.4, 36, ".45")}`,
    botella: (a, b, k) => `<rect x="42" y="8" width="16" height="7" rx="2" fill="${k}" ${B}/>
      <path d="M44 15h12v12q0 4 4 8 8 7 8 18v30q0 7-7 7H39q-7 0-7-7V53q0-11 8-18 4-4 4-8z" fill="${a}" ${B}/>
      <rect x="32" y="54" width="36" height="22" fill="${b}"/><circle cx="50" cy="65" r="6" fill="${k}"/>${luz(36, 38, 3.6, 42, ".3")}`,
    tequenos: (a, b, k) => {
      const palito = (x, y, r) => `<g transform="rotate(${r} ${x} ${y})"><rect x="${x - 25}" y="${y - 6.5}" width="50" height="13" rx="6.5" fill="${a}" ${B}/>
        <path d="M${x - 17} ${y - 6.5}l6 13M${x - 5} ${y - 6.5}l6 13M${x + 7} ${y - 6.5}l6 13" stroke="${k}" stroke-width="1.8" opacity=".55"/>
        <ellipse cx="${x + 24}" cy="${y}" rx="2.6" ry="5.4" fill="${b}"/>${luz(x - 18, y - 4.5, 30, 2.4, ".4")}</g>`;
      return `<ellipse cx="50" cy="80" rx="43" ry="10" fill="#FFFFFF" ${B}/><ellipse cx="50" cy="79" rx="30" ry="5.5" fill="#000" opacity=".05"/>
        ${palito(48, 70, -8)}${palito(52, 57, 7)}${palito(46, 44, -14)}`;
    },
    bandeja: (a, b, k) => {
      let s = `<ellipse cx="50" cy="72" rx="46" ry="19" fill="${a}" ${B}/><ellipse cx="50" cy="70" rx="39" ry="14" fill="#fff" opacity=".5"/>`;
      [[30, 63], [44, 60], [58, 60], [72, 63]].forEach(([x, y]) => { s += `<rect x="${x - 7}" y="${y - 3}" width="14" height="6" rx="3" fill="${b}" ${B}/>`; });
      [[24, 72], [38, 71], [52, 71], [66, 71], [78, 72]].forEach(([x, y], i) => {
        s += i % 2 ? `<circle cx="${x}" cy="${y}" r="4.4" fill="${k}" ${B}/><circle cx="${x - 1.4}" cy="${y - 1.4}" r="1.1" fill="#fff" opacity=".6"/>`
          : `<path d="M${x - 6} ${y + 2}q6-11 12 0z" fill="${b}" ${B}/>`;
      });
      [[34, 80], [50, 81], [66, 80]].forEach(([x, y]) => { s += `<rect x="${x - 7}" y="${y - 3}" width="14" height="6" rx="3" fill="${b}" ${B}/>`; });
      return s;
    },
    combo: (a, b, k) => `<path d="M16 44h68v40q0 4-4 4H20q-4 0-4-4z" fill="${b}" ${B}/>${sombra("M16 46h68v6H16z", ".08")}
      <path d="M12 36h76v10H12z" fill="${b}" ${B}/><rect x="45" y="36" width="10" height="52" fill="${a}"/>
      <path d="M50 37q-17-17-21-6t21 6zM50 37q17-17 21-6t-21 6z" fill="${a}" ${B}/><circle cx="50" cy="36" r="4" fill="${k}" ${B}/>
      <path d="M24 60h12M24 66h8M64 60h12M64 66h8" stroke="${a}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
      ${[[20, 22, 20], [80, 20, -30], [30, 14, 60], [72, 12, 10], [86, 30, 40]].map(([x, y, r], i) => `<rect x="${x - 3}" y="${y - 1.2}" width="6" height="2.4" rx="1.2" fill="${CONF[i % CONF.length]}" transform="rotate(${r} ${x} ${y})"/>`).join("")}`,
    velas: (a, b, k) => {
      const vela = (x, h, col) => `<rect x="${x - 3.6}" y="${86 - h}" width="7.2" height="${h}" rx="2" fill="${col}" ${B}/>
        <path d="M${x - 3.6} ${92 - h}l7.2 4M${x - 3.6} ${100 - h}l7.2 4M${x - 3.6} ${108 - h}l7.2 4M${x - 3.6} ${116 - h}l7.2 4" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
        <path d="M${x} ${86 - h}v-4" stroke="#333" stroke-width="1.2"/>${llama(x, 82 - h, 1)}`;
      return `<ellipse cx="50" cy="88" rx="32" ry="5" fill="${k}" opacity=".9"/>` + vela(30, 44, a) + vela(44, 52, b) + vela(58, 48, a) + vela(72, 40, b);
    },
    velanumero: (a, b, k) => `<text x="50" y="88" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="74" fill="${a}" stroke="#000" stroke-opacity=".18" stroke-width="1.5" data-no-traducir>5</text>
      <g fill="${b}"><circle cx="38" cy="44" r="2"/><circle cx="58" cy="64" r="2"/><circle cx="44" cy="80" r="2"/><circle cx="62" cy="40" r="1.6"/></g>
      <path d="M51 32v-6" stroke="#333" stroke-width="1.4"/>${llama(51, 26, 1.1)}
      <path d="M70 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${k}"/><path d="M28 24l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z" fill="${k}"/>`,
    bengala: (a, b, k) => {
      let rayos = "";
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2, r1 = 7, r2 = i % 2 ? 15 : 22;
        rayos += `<path d="M${(66 + r1 * Math.cos(t)).toFixed(1)} ${(32 + r1 * Math.sin(t)).toFixed(1)}L${(66 + r2 * Math.cos(t)).toFixed(1)} ${(32 + r2 * Math.sin(t)).toFixed(1)}" stroke="${i % 2 ? k : b}" stroke-width="2.4" stroke-linecap="round"/>`;
      }
      return `<path d="M28 90L62 38" stroke="${a}" stroke-width="3.4" stroke-linecap="round"/><path d="M28 90l13-20" stroke="#6B4A2E" stroke-width="4" stroke-linecap="round"/>
        ${rayos}<circle cx="66" cy="32" r="5.5" fill="#FFF7D6"/>
        <path d="M30 28l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="${b}"/><path d="M84 60l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="${k}"/>`;
    },
    gorrito: (a, b, k) => `<path d="M50 14L77 82q-27 10-54 0z" fill="${a}" ${B}/>
      <g fill="${b}"><circle cx="46" cy="36" r="3"/><circle cx="56" cy="50" r="3.4"/><circle cx="42" cy="58" r="3.4"/><circle cx="60" cy="70" r="3.6"/><circle cx="36" cy="74" r="3"/><circle cx="50" cy="66" r="2.6"/></g>
      <path d="M23 82q27 10 54 0" stroke="${k}" stroke-width="5" fill="none" stroke-linecap="round"/>
      <circle cx="50" cy="13" r="7" fill="${k}" ${B}/><path d="M24 84q26 14 52 0" stroke="#9AA6B2" stroke-width="1" fill="none" opacity=".6"/>`,
    cotillon: (a, b, k) => `<path d="M30 42q-10 20-8 38 2 9 28 9t28-9q2-18-8-38z" fill="#EAF6FB" opacity=".92" ${B}/>
      <circle cx="40" cy="70" r="7" fill="${b}"/><circle cx="58" cy="74" r="7" fill="${k}"/><circle cx="50" cy="60" r="6" fill="${a}"/><circle cx="64" cy="58" r="5" fill="${b}"/><circle cx="34" cy="56" r="4.5" fill="${k}"/>
      <path d="M46 78l8-6M38 62l4 5" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>
      <path d="M36 40q-6-14 4-22 5 8 10 2 5 6 10-2 10 8 4 22" fill="#EAF6FB" opacity=".95" ${B}/>
      <path d="M31 42q19 6 38 0" stroke="${a}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M50 41q-13-12-17-3t17 3zM50 41q13-12 17-3t-17 3z" fill="${a}" ${B}/>${luz(28, 50, 3, 26, ".6")}`,
    globos: (a, b, k) => {
      const globo = (cx, cy, col, r) => `<path d="M${cx} ${cy + r * 1.18 + 3}Q${(cx + 50) / 2 + 5} ${cy + r * 1.18 + 20} 50 93" stroke="#9AA6B2" stroke-width="1.3" fill="none"/>
        <ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 1.18}" fill="${col}" ${B}/><path d="M${cx - 3} ${cy + r * 1.18 + 3}l3-4 3 4z" fill="${col}"/>
        <ellipse cx="${cx - r * 0.38}" cy="${cy - r * 0.42}" rx="${r * 0.17}" ry="${r * 0.3}" fill="#fff" opacity=".5" transform="rotate(-25 ${cx - r * 0.38} ${cy - r * 0.42})"/>`;
      return globo(32, 34, a, 15) + globo(68, 30, b, 15) + globo(50, 46, k, 16);
    },
    bolsa: (a, b, k) => `<g transform="rotate(-14 62 30)"><path d="M54 6q10-4 14 4l-10 42-12-4z" fill="#D9944A" ${B}/><path d="M57 14q4 2 7 0M55 22q4 2 7 0M53 30q4 2 7 0" stroke="#F6DDB0" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
      <path d="M22 34h56l4 54H18z" fill="${a}" ${B}/>${sombra("M66 34h12l4 54H70z", ".1")}
      <path d="M22 34l3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6 2-6" stroke="${b}" stroke-width="1.6" fill="none"/>
      <path d="M50 80V56" stroke="${k}" stroke-width="2.2" stroke-linecap="round"/>
      ${[60, 66, 72].map((y) => `<ellipse cx="46" cy="${y}" rx="2.4" ry="4" fill="${k}" transform="rotate(-30 46 ${y})"/><ellipse cx="54" cy="${y}" rx="2.4" ry="4" fill="${k}" transform="rotate(30 54 ${y})"/>`).join("")}
      <ellipse cx="50" cy="54" rx="2.2" ry="3.6" fill="${k}"/>`,
  };
  const datosDibujo = (id) => DIB.get(id) || DIB.get("otro") || ["otro", "", "bolsa", "#C8955C", "#A87440", "#E8A93A"];
  const formaDe = (id) => datosDibujo(id)[2];
  const dentroDibujo = (id) => { const d = datosDibujo(id); return (FORMAS[d[2]] || FORMAS.bolsa)(d[3], d[4], d[5]); };
  const svgDibujo = (id, conSombra) => `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${conSombra !== false ? '<ellipse cx="50" cy="94" rx="30" ry="4" fill="#000" opacity=".1"/>' : ""}${dentroDibujo(id)}</svg>`;
  const fotoDe = (p) => (EU.miniatura || EU.url)(p.foto);
  const imagenHTML = (p) => { const f = fotoDe(p); return f ? `<img src="${esc(f)}" alt="" loading="lazy">` : svgDibujo(p.dibujo); };

  /* ───────── Catálogo ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const FIESTAS = c.fiestas || {};
  const FIESTAS_ON = FIESTAS.activo !== false;
  const CATS = (c.catalogo.categorias || []).filter((x) => x && x.id && limpiar(x.nombre, 30)).map((x) => ({
    id: String(x.id), nombre: limpiar(x.nombre, 30), dibujo: x.dibujo || "otro", nota: limpiar(x.nota, 120),
    fiesta: !!x.fiesta, encargo: !!x.encargo, horas: x.encargo ? Math.max(1, Math.min(336, Math.round(Number(x.horas) || 24))) : 0,
  })).filter((x) => FIESTAS_ON || !x.fiesta);
  const CAT = new Map(CATS.map((x) => [x.id, x]));
  const PRODUCTOS = (c.catalogo.productos || []).filter((p) => p && p.id && limpiar(p.nombre, 60) && CAT.has(String(p.cat))).map((p) => {
    const pres = (Array.isArray(p.presentaciones) ? p.presentaciones : []).filter((x) => Array.isArray(x) && limpiar(x[0], 30))
      .map((x) => ({ nombre: limpiar(x[0], 30), precio: leerPrecio(x[1]) })).filter((x) => x.precio > 0);
    const precio = pres.length ? Math.min.apply(null, pres.map((x) => x.precio)) : leerPrecio(p.precio);
    return {
      id: String(p.id), cat: String(p.cat), nombre: limpiar(p.nombre, 60), desc: limpiar(p.desc, 160),
      dibujo: p.dibujo || (CAT.get(String(p.cat)) || {}).dibujo || "otro", foto: p.foto || "",
      pres, precio, agotado: !!p.agotado || !(precio > 0),
    };
  });
  const POR_ID = new Map(PRODUCTOS.map((p) => [p.id, p]));
  const varios = (p) => p.pres.length > 1;
  const opcionUnica = (p) => (p.pres.length === 1 ? p.pres[0].nombre : "");
  const precioDe = (p, op) => { const x = p.pres.find((y) => y.nombre === op); return x ? x.precio : p.precio; };
  const claveStock = (id, op) => EU.stock.clave("catalogo.productos", id, op || "");
  const nombreLinea = (p, op) => p.nombre + (op ? " (" + op + ")" : "");
  const sinStock = (p, op) => p.agotado || EU.stock.de(claveStock(p.id, op)) === 0;
  // Lo que vuelve solo cada día y hoy llegó a 0: «Se acabó por hoy» (mañana hay más)
  const seAcaboHoy = (p) => (p.pres.length ? p.pres.map((x) => x.nombre) : [""]).every((op) => EU.stock.de(claveStock(p.id, op)) === 0 && EU.stock.diario(claveStock(p.id, op)));
  const tiempo = (h) => (h % 24 === 0 ? (h === 24 ? "1 día" : h / 24 + " días") : h === 1 ? "1 hora" : h + " horas");

  /* ───────── Tortas por encargo ───────── */
  const T = c.tortas || {};
  const ESTILOS = ["crema", "merengue", "ganache", "fondant"];
  const ADORNOS = ["fruta", "velas", "chispas", "flores", "topper", "foto", "ninguno"];
  const opciones = (arr, f) => (Array.isArray(arr) ? arr : []).filter((x) => x && x.id != null && limpiar(x.nombre, 30)).map(f);
  const TAMANOS = opciones(T.tamanos, (x) => ({
    id: String(x.id), nombre: limpiar(x.nombre, 24), porciones: Math.max(0, Math.min(500, Math.round(Number(x.porciones) || 0))),
    pisos: Math.max(1, Math.min(3, Math.round(Number(x.pisos) || 1))), precio: leerPrecio(x.precio),
  })).filter((x) => x.precio > 0);
  const conColor = (def) => (x) => ({ id: String(x.id), nombre: limpiar(x.nombre, 30), color: EU.color(x.color) || def, extra: leerPrecio(x.extra) });
  const SABORES = opciones(T.sabores, conColor("#F3D9A4"));
  const RELLENOS = opciones(T.rellenos, conColor("#C98A4B"));
  const CUBIERTAS = opciones(T.cubiertas, (x) => Object.assign(conColor("#FFFAF0")(x), { estilo: ESTILOS.includes(x.estilo) ? x.estilo : "crema" }));
  const EXTRAS = opciones(T.extras, (x) => ({ id: String(x.id), nombre: limpiar(x.nombre, 30), precio: leerPrecio(x.precio), dibujo: ADORNOS.includes(x.dibujo) ? x.dibujo : "ninguno" }));
  const mapa = (l) => new Map(l.map((x) => [x.id, x]));
  const TAM = mapa(TAMANOS), SAB = mapa(SABORES), REL = mapa(RELLENOS), CUB = mapa(CUBIERTAS), EXT = mapa(EXTRAS);
  const TORTAS_ON = T.activo !== false && TAMANOS.length > 0;
  const ANTICIPA = Math.max(1, Math.min(336, Math.round(Number(T.anticipacion) || 48)));
  const ABONO = Math.max(0, Math.min(100, Math.round(Number(T.abono == null ? 50 : T.abono) || 0)));
  const CON_MENSAJE = T.mensaje !== false;

  // Una torta: { tam, sab, rel, cub, ext: [ids], msj, idea }
  function limpiarTorta(x) {
    x = x && typeof x === "object" ? x : {};
    const tam = TAM.has(String(x.tam)) ? String(x.tam) : "";
    if (!tam) return null;
    const una = (m, l, v) => (m.has(String(v)) ? String(v) : l[0] ? l[0].id : "");
    return {
      tam, sab: una(SAB, SABORES, x.sab), rel: una(REL, RELLENOS, x.rel), cub: una(CUB, CUBIERTAS, x.cub),
      ext: (Array.isArray(x.ext) ? x.ext : []).map(String).filter((e, i, a) => EXT.has(e) && a.indexOf(e) === i),
      msj: CON_MENSAJE ? limpiar(x.msj, 30) : "", idea: limpiar(x.idea, 200),
    };
  }
  const tortaPorDefecto = () => limpiarTorta({ tam: (TAMANOS[1] || TAMANOS[0] || {}).id });
  const precioTorta = (t) => redondear((TAM.get(t.tam) || {}).precio + ((SAB.get(t.sab) || {}).extra || 0) + ((REL.get(t.rel) || {}).extra || 0)
    + ((CUB.get(t.cub) || {}).extra || 0) + t.ext.reduce((s, e) => s + ((EXT.get(e) || {}).precio || 0), 0));
  const nombreTorta = (t) => pais("Torta") + " " + (TAM.get(t.tam) || {}).nombre;
  const porcionesDe = (t) => { const n = (TAM.get(t.tam) || {}).porciones; return n ? n + " porciones" : ""; };
  function partesTorta(t) {
    return [(SAB.get(t.sab) || {}).nombre, (REL.get(t.rel) || {}).nombre, (CUB.get(t.cub) || {}).nombre].concat(t.ext.map((e) => (EXT.get(e) || {}).nombre)).filter(Boolean);
  }

  /* El dibujo de la torta: los pisos del tamaño, la cubierta con su estilo, la decoración, el mensaje
     escrito arriba y una porción al lado que muestra el bizcocho y el relleno por dentro */
  let nTorta = 0;
  function svgTorta(t, opc) {
    opc = opc || {};
    const uid = "eut" + ++nTorta;
    const tam = TAM.get(t.tam) || TAMANOS[0] || { porciones: 20, pisos: 1 };
    const sab = SAB.get(t.sab) || SABORES[0] || { color: "#F3D9A4" };
    const rel = REL.get(t.rel) || RELLENOS[0] || { color: "#C98A4B" };
    const cub = CUB.get(t.cub) || CUBIERTAS[0] || { color: "#FFFAF0", estilo: "crema" };
    const adornos = opc.adornos || new Set(t.ext.map((e) => (EXT.get(e) || {}).dibujo).filter((d) => d && d !== "ninguno"));
    const col = cub.color, claro = mezclar(col, "#ffffff", 0.42), oscuro = mezclar(col, "#000000", 0.2);
    const borde = luzDe(col) > 0.78 ? mezclar(col, "#8A6A50", 0.3) : mezclar(col, "#000000", 0.32);
    const n = tam.pisos || 1, por = tam.porciones || 20;
    const ancho = Math.max(130, Math.min(206, 118 + por * 2.1));
    const medidas = n === 1 ? [[ancho, 62 + Math.min(30, por * 0.8)]] : n === 2 ? [[ancho, 60], [ancho * 0.7, 52]] : [[ancho, 50], [ancho * 0.75, 44], [ancho * 0.52, 40]];
    // En grande, la torta va a la izquierda del plato y la porción a la derecha; en chico, solo la torta
    const cx = 138, platoY = 222, pc = opc.mini ? cx : 168, prx = opc.mini ? ancho / 2 + 16 : 142;
    let s = `<defs><linearGradient id="${uid}" x1="0" x2="1"><stop offset="0" stop-color="${claro}"/><stop offset=".42" stop-color="${col}"/><stop offset="1" stop-color="${oscuro}"/></linearGradient></defs>`;
    if (!opc.mini) s += `<ellipse cx="${pc}" cy="247" rx="64" ry="6" fill="#000" opacity=".12"/><path d="M${pc - 24} 230h48l12 16h-72z" fill="#EFE9E1" stroke="#000" stroke-opacity=".12"/>`;
    s += `<ellipse cx="${pc}" cy="${platoY}" rx="${prx}" ry="17" fill="#FFFFFF" stroke="#000" stroke-opacity=".14" stroke-width="1.5"/><ellipse cx="${pc}" cy="${platoY - 2}" rx="${prx - 18}" ry="11" fill="#000" opacity=".04"/>`;
    // Puntos a lo largo del frente de un piso (la mitad de la elipse que se ve)
    const frente = (g, yy, k, f) => { let out = ""; for (let j = 0; j < k; j++) { const a = Math.PI * (j + 0.5) / k; out += f(cx - (g.w / 2) * Math.cos(a), yy + g.ry * Math.sin(a), j); } return out; };
    let azar = 7;
    const rnd = () => { azar = (azar * 9301 + 49297) % 233280; return azar / 233280; };
    let base = platoY - 4;
    const geo = [];
    medidas.forEach(([w, h]) => {
      const g = { w, h, x0: cx - w / 2, ry: w * 0.085, base, top: base - h };
      s += `<path d="M${g.x0} ${g.top}V${g.base}A${w / 2} ${g.ry} 0 0 0 ${g.x0 + w} ${g.base}V${g.top}z" fill="url(#${uid})" stroke="#000" stroke-opacity=".1"/>`;
      s += `<ellipse cx="${cx}" cy="${g.top}" rx="${w / 2}" ry="${g.ry}" fill="${claro}" stroke="#000" stroke-opacity=".08"/>`;
      if (cub.estilo === "ganache") {
        const gota = mezclar(col, "#000000", 0.28);
        s += `<path d="M${g.x0} ${g.top}A${w / 2} ${g.ry} 0 0 0 ${g.x0 + w} ${g.top}v6A${w / 2} ${g.ry} 0 0 1 ${g.x0} ${g.top + 6}z" fill="${gota}"/>`;
        s += frente(g, g.top + 4, Math.round(w / 10), (x, y, j) => `<rect x="${(x - 3.4).toFixed(1)}" y="${(y - 2).toFixed(1)}" width="6.8" height="${8 + ((j * 7) % 5) * 4}" rx="3.4" fill="${gota}"/>`);
        s += `<path d="M${g.x0 + w * 0.16} ${g.top + 16}v${Math.max(8, h - 30)}" stroke="#fff" stroke-opacity=".22" stroke-width="5" stroke-linecap="round"/>`;
        s += frente(g, g.base, Math.round(w / 12), (x, y) => `<circle cx="${x.toFixed(1)}" cy="${(y - 2).toFixed(1)}" r="4.2" fill="${gota}"/>`);
      } else if (cub.estilo === "fondant") {
        const cinta = mezclar(col, "#C93A60", 0.55);
        s += `<path d="M${g.x0} ${g.base - 14}A${w / 2} ${g.ry} 0 0 0 ${g.x0 + w} ${g.base - 14}v7A${w / 2} ${g.ry} 0 0 1 ${g.x0} ${g.base - 7}z" fill="${cinta}"/>`;
        s += frente(g, g.base, Math.round(w / 7), (x, y) => `<circle cx="${x.toFixed(1)}" cy="${(y - 2).toFixed(1)}" r="2.8" fill="#FFFFFF" stroke="#000" stroke-opacity=".12"/>`);
        s += frente(g, g.top, Math.round(w / 8), (x, y) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#FFFFFF" stroke="#000" stroke-opacity=".1"/>`);
      } else if (cub.estilo === "merengue") {
        s += frente(g, g.top, Math.round(w / 11), (x, y) => `<path d="M${(x - 5.5).toFixed(1)} ${(y + 2).toFixed(1)}q1-9 5.5-13 4.5 4 5.5 13z" fill="${claro}" stroke="${borde}" stroke-opacity=".5" stroke-width="1.2"/>`);
        s += frente(g, g.base, Math.round(w / 12), (x, y) => `<path d="M${(x - 5).toFixed(1)} ${(y + 1).toFixed(1)}q0-9 5-11 5 2 5 11z" fill="${claro}" stroke="${borde}" stroke-opacity=".5" stroke-width="1.2"/>`);
      } else {
        s += frente(g, g.base, Math.round(w / 13), (x, y) => `<circle cx="${x.toFixed(1)}" cy="${(y - 2.5).toFixed(1)}" r="5.6" fill="${claro}" stroke="${borde}" stroke-opacity=".6" stroke-width="1.2"/><path d="M${(x - 2.6).toFixed(1)} ${(y - 2.5).toFixed(1)}a2.6 2.6 0 1 1 2.6 2.6" stroke="${borde}" stroke-opacity=".6" fill="none"/>`);
        s += frente(g, g.top, Math.round(w / 11), (x, y) => `<circle cx="${x.toFixed(1)}" cy="${(y + 0.5).toFixed(1)}" r="4.2" fill="${claro}" stroke="${borde}" stroke-opacity=".5" stroke-width="1.1"/>`);
      }
      if (adornos.has("chispas")) {
        for (let j = 0; j < Math.round(w / 9); j++) {
          const x = g.x0 + 8 + rnd() * (w - 16), y = g.top + g.ry + 8 + rnd() * (h - g.ry - 18), r = Math.round(rnd() * 180);
          s += `<rect x="${(x - 3).toFixed(1)}" y="${(y - 1.1).toFixed(1)}" width="6" height="2.2" rx="1.1" fill="${CONF[j % CONF.length]}" transform="rotate(${r} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
        }
      }
      if (adornos.has("flores")) {
        const flor = (x, y, r, c1) => { let f = ""; for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2; f += `<circle cx="${(x + r * Math.cos(a)).toFixed(1)}" cy="${(y + r * Math.sin(a)).toFixed(1)}" r="${r * 0.78}" fill="${c1}"/>`; } return f + `<circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#F4C430"/>`; };
        const fy = g.top + g.ry + (h - g.ry) * 0.48;
        s += flor(cx - w * 0.28, fy, 4.6, "#F7B9CB") + flor(cx, fy + 3, 5.4, "#FFFFFF") + flor(cx + w * 0.28, fy, 4.6, "#F7B9CB");
        s += `<path d="M${cx - w * 0.28 + 6} ${fy + 2}q8 6 ${w * 0.28 - 12} 4M${cx + 6} ${fy + 6}q8 -2 ${w * 0.28 - 12} -4" stroke="#4E7A3A" stroke-width="1.6" fill="none" opacity=".7"/>`;
      }
      geo.push(g);
      base = g.top + g.ry * 0.55;
    });
    const g = geo[geo.length - 1];
    if (adornos.has("foto")) {
      const fw = g.w * 0.38, fh = Math.min(34, (g.h - g.ry) * 0.62), fx = cx - fw / 2, fy = g.top + g.ry + (g.h - g.ry - fh) / 2 + 1;
      s += `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="3" fill="#FFFFFF" stroke="#000" stroke-opacity=".15"/><rect x="${fx + 2.5}" y="${fy + 2.5}" width="${fw - 5}" height="${fh - 5}" rx="2" fill="#BFE3F0"/>
        <circle cx="${fx + fw * 0.72}" cy="${fy + fh * 0.36}" r="${fh * 0.13}" fill="#F4C430"/><path d="M${fx + 2.5} ${fy + fh - 2.5}l${fw * 0.3} -${fh * 0.45} ${fw * 0.22} ${fh * 0.25} ${fw * 0.18} -${fh * 0.15} ${fw * 0.3 - 5} ${fh * 0.35}z" fill="#4E9A5A"/>`;
    }
    // Lo de arriba: fresas atrás y a los lados, velas o topper en el centro, el mensaje adelante
    const arriba = [];
    if (adornos.has("fruta")) {
      const fresa = (x, y) => `<path d="M${x} ${y - 6}q7 0 6 6-2 6-6 9-4-3-6-9-1-6 6-6z" fill="#E0314B" stroke="#000" stroke-opacity=".15"/><path d="M${x - 3.6} ${y - 5.6}l3.6-3.4 3.6 3.4z" fill="#3E8E41"/><g fill="#FFE7A0"><circle cx="${x - 2}" cy="${y}" r=".7"/><circle cx="${x + 2}" cy="${y + 1}" r=".7"/><circle cx="${x}" cy="${y + 4}" r=".7"/></g>`;
      // Con mensaje, las fresas se van al borde de atrás para que se lea lo escrito
      const k = Math.max(5, Math.round(g.w / 22)), fy = t.msj ? 0.95 : 0.62, fx = t.msj ? 0.8 : 0.7, a0 = t.msj ? 1.12 : 1, a1 = t.msj ? 0.76 : 1;
      for (let j = 0; j < k; j++) {
        const a = Math.PI * a0 + (Math.PI * a1 * (j + 0.5)) / k, y = g.top + fy * g.ry * Math.sin(a);
        arriba.push([y, fresa((cx + fx * (g.w / 2) * Math.cos(a)).toFixed(1), y.toFixed(1))]);
      }
      if (!t.msj) arriba.push([g.top + 0.5 * g.ry, fresa((cx - g.w * 0.3).toFixed(1), (g.top + 0.45 * g.ry).toFixed(1)) + fresa((cx + g.w * 0.3).toFixed(1), (g.top + 0.45 * g.ry).toFixed(1))]);
    }
    if (adornos.has("topper")) {
      const ty = g.top - 4, sy = ty - 46;
      let estrella = "";
      for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j * Math.PI) / 5, r = j % 2 ? 6.5 : 15; estrella += (j ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(1) + " " + (sy + r * Math.sin(a)).toFixed(1); }
      arriba.push([g.top - 0.2 * g.ry, `<path d="M${cx - 7} ${ty}L${cx - 3} ${sy + 8}M${cx + 7} ${ty}L${cx + 3} ${sy + 8}" stroke="#C9A27A" stroke-width="2.2" stroke-linecap="round"/><path d="${estrella}z" fill="#F4C430" stroke="#B9862B" stroke-width="1.4" stroke-linejoin="round"/><circle cx="${cx - 4}" cy="${sy - 3}" r="2" fill="#fff" opacity=".6"/>`]);
    }
    if (adornos.has("velas")) {
      const vy = g.top - (adornos.has("topper") ? 0.35 : 0.1) * g.ry, cols = ["#7EC8E3", "#F7B9CB", "#F4C430"];
      const xs = adornos.has("topper") ? [cx - 26, cx + 26] : [cx - 18, cx, cx + 18];
      arriba.push([vy, xs.map((x, j) => `<rect x="${x - 3}" y="${vy - 26}" width="6" height="26" rx="2" fill="${cols[j % 3]}" stroke="#000" stroke-opacity=".14"/><path d="M${x - 3} ${vy - 20}l6 3.5M${x - 3} ${vy - 12}l6 3.5M${x - 3} ${vy - 4}l6 3.5" stroke="#fff" stroke-opacity=".8" stroke-width="1.8"/><path d="M${x} ${vy - 26}v-4" stroke="#333" stroke-width="1.1"/>${llama(x, vy - 30, 1)}`).join("")]);
    }
    if (t.msj) {
      const tinta = luzDe(col) > 0.6 ? "#8A2846" : "#FFF4E2", largo = t.msj.length, max = g.w * 0.8, fs = Math.max(8, Math.min(14, max / (largo * 0.5)));
      const ajuste = largo * fs * 0.5 > max ? ` textLength="${max.toFixed(0)}" lengthAdjust="spacingAndGlyphs"` : "";
      arriba.push([g.top + g.ry, `<text x="${cx}" y="${(g.top + g.ry * 0.42 + fs * 0.36).toFixed(1)}" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-style="italic" font-weight="700" font-size="${fs.toFixed(1)}" fill="${tinta}"${ajuste} data-no-traducir>${esc(t.msj)}</text>`]);
    }
    arriba.sort((a, b) => a[0] - b[0]).forEach((x) => { s += x[1]; });
    // La porción al lado: así se ve por dentro
    if (!opc.mini) s += `<svg x="238" y="${platoY - 79}" width="80" height="80" viewBox="0 0 100 100">${FORMAS.porcion(sab.color, rel.color, col)}</svg>`;
    // En chico, el cuadro abraza la torta: desde lo más alto (el topper o las velas) hasta el plato
    const tope = adornos.has("topper") ? g.top - 68 : adornos.has("velas") ? g.top - 46 : g.top - g.ry - 10;
    const vista = opc.mini ? [cx - prx - 4, tope, prx * 2 + 8, platoY + 22 - tope].map((v) => Math.round(v)).join(" ") : "0 30 330 226";
    return `<svg viewBox="${vista}" aria-hidden="true" focusable="false">${s}</svg>`;
  }

  /* ───────── Tipos de entrega ───────── */
  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Lo como en la panadería" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id));
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:panaderia:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const carrito = new Map(); // "id|presentación" → { id, op, cant } · "torta|xxxx" → { torta, cant }
  const k = (id, op) => id + "|" + (op || "");
  const nuevaLlave = () => { let x; do { x = "torta|" + Math.random().toString(36).slice(2, 8); } while (carrito.has(x)); return x; };
  // Lo guardado (o el pedido que repite) vuelve si se puede pedir y hay con qué
  function reponer(l) {
    if (!l || typeof l !== "object") return false;
    if (l.torta) {
      const t = TORTAS_ON ? limpiarTorta(l.torta) : null;
      if (!t) return false;
      carrito.set(nuevaLlave(), { torta: t, cant: Math.max(1, Math.min(10, Math.floor(Number(l.cant) || 1))) });
      return true;
    }
    const p = POR_ID.get(String(l.id));
    if (!p || p.agotado) return false;
    const op = varios(p) ? (p.pres.some((x) => x.nombre === l.op) ? l.op : "") : opcionUnica(p);
    if (varios(p) && !op) return false;
    const cant = EU.stock.tope(claveStock(p.id, op), Math.min(99, Math.floor(Number(l.cant) || 0)));
    if (cant > 0) carrito.set(k(p.id, op), { id: p.id, op, cant });
    return cant > 0;
  }
  const yo = memoria.datos() || {};
  const guardado = ss.leer(CLAVE) || {};
  (Array.isArray(guardado.lineas) ? guardado.lineas : []).forEach(reponer);
  let tipo = TIPOS.some((t) => t.id === guardado.tipo) ? guardado.tipo : TIPOS.some((t) => t.id === yo.tipo) ? yo.tipo : (TIPOS[0] || {}).id || "llevar";
  let pago = guardado.pago || yo.pago || "";
  const cuando = { dia: /^\d{4}-\d{2}-\d{2}$/.test((guardado.cuando || {}).dia) ? guardado.cuando.dia : "", hora: Number.isFinite((guardado.cuando || {}).hora) ? guardado.cuando.hora : null };
  const guardar = () => ss.poner(CLAVE, { lineas: [...carrito.values()], tipo, pago, cuando });

  // Cada línea del pedido, sea producto o torta
  const lineas = () => [...carrito.entries()].map(([llave, l]) => {
    if (l.torta) {
      if (!TAM.has(l.torta.tam)) return null;
      return { llave, torta: l.torta, cant: l.cant, nombre: nombreTorta(l.torta), precio: precioTorta(l.torta), encargo: true, horas: ANTICIPA };
    }
    const p = POR_ID.get(l.id);
    if (!p) return null;
    const cat = CAT.get(p.cat);
    return { llave, id: l.id, op: l.op, p, cant: l.cant, nombre: nombreLinea(p, l.op), precio: precioDe(p, l.op), encargo: !!(cat && cat.encargo), horas: cat ? cat.horas : 0 };
  }).filter(Boolean);
  const cuenta = () => lineas().reduce((s, l) => s + l.cant, 0);
  const subtotal = () => redondear(lineas().reduce((s, l) => s + l.cant * l.precio, 0));
  const enCarrito = (id) => lineas().filter((l) => l.id === id).reduce((s, l) => s + l.cant, 0);
  const anticipacion = () => lineas().filter((l) => l.encargo).reduce((m, l) => Math.max(m, l.horas || 0), 0);
  const conTorta = () => lineas().some((l) => l.torta);
  const encargado = () => redondear(lineas().filter((l) => l.encargo).reduce((s, l) => s + l.cant * l.precio, 0));
  const esDelivery = () => tipo === "delivery";
  const delivery = () => (esDelivery() && cuenta() ? EU.costoDelivery(subtotal()) : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => redondear(subtotal() - descuento().monto + delivery());
  // El abono aparta lo encargado (tortas, pasapalos, combos): un % de eso, nunca más que el total
  const abono = () => (ABONO > 0 && encargado() > 0 ? Math.min(total(), redondear((encargado() * ABONO) / 100)) : 0);

  function cambiar(id, op, delta) {
    if (id.startsWith("torta|")) {
      const l = carrito.get(id);
      if (!l) return false;
      const nn = Math.max(0, Math.min(10, l.cant + delta));
      if (nn > 0) l.cant = nn; else carrito.delete(id);
      guardar();
      if (delta > 0) EU.mascotaBrinca();
      actualizar();
      return true;
    }
    const p = POR_ID.get(id);
    if (!p || p.agotado || (delta > 0 && sinStock(p, op))) return false;
    const llave = k(id, op), antes = carrito.has(llave) ? carrito.get(llave).cant : 0;
    const nn = Math.max(0, Math.min(99, antes + delta));
    if (delta > 0 && !EU.stock.alcanza(claveStock(id, op), nn, nombreLinea(p, op))) return false;
    if (nn > 0) carrito.set(llave, { id, op, cant: nn }); else carrito.delete(llave);
    guardar();
    // Con una hoja abierta el cliente ya ve su pedido cambiar: el aviso solo taparía la lista
    if (delta > 0 && !antes && $("#hoja").hidden && $("#hoja-ficha").hidden) toast(tr("Agregado al pedido"));
    if (delta > 0) EU.mascotaBrinca();
    actualizar(id);
    return true;
  }

  // Al volver a pintar, el foco vuelve al mismo botón (o al «+» de ese producto)
  function repintar(caja, pintar) {
    const a = document.activeElement;
    const dentro = a && a !== document.body && caja.contains(a);
    const id = dentro ? a.getAttribute("data-mas") || a.getAttribute("data-menos") : null;
    const op = dentro ? a.getAttribute("data-op") || "" : "";
    const eraMenos = dentro && a.hasAttribute("data-menos");
    pintar();
    if (!id) return;
    const q = (at) => caja.querySelector(`[${at}="${CSS.escape(id)}"][data-op="${CSS.escape(op)}"]`);
    const b = (eraMenos && q("data-menos")) || q("data-mas");
    if (b) b.focus({ preventScroll: true });
  }

  /* ───────── Portada: el nombre, el estado y el letrero «Pan caliente» ───────── */
  const n = c.negocio;
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const logo = (EU.miniatura || EU.url)(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  const portada = c.portada || {};
  if (limpiar(portada.nota, 40)) { $("#nota-portada").textContent = limpiar(portada.nota, 40); $("#nota-portada").hidden = false; }

  // Las horas de las hornadas: «7:00 am», «16:00», «4 pm»
  function leerHora(x) {
    const m = /^\s*(\d{1,2})(?:[:.h](\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?\s*$/i.exec(String(x || ""));
    if (!m) return null;
    let h = Number(m[1]);
    const mi = Number(m[2] || 0), ap = m[3] ? m[3].toLowerCase().replace(/[^ap]/g, "") : "";
    if (h > 24 || mi > 59 || (ap && (h < 1 || h > 12))) return null;
    if (ap === "p" && h < 12) h += 12;
    if (ap === "a" && h === 12) h = 0;
    return (h % 24) * 60 + mi;
  }
  const textoHora = (m) => EU.hora(String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"));
  const HORNADAS = [...new Set((Array.isArray((c.hornadas || {}).horas) ? c.hornadas.horas : []).map(leerHora).filter((x) => x != null))].sort((a, b) => a - b);
  $("#letrero").hidden = portada.letrero === false || !HORNADAS.length;
  $("#letrero-t").textContent = tr("Pan caliente");
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado span").textContent = e.texto;
    if ($("#letrero").hidden) return;
    const ahora = EU.ahora().min;
    const reciente = HORNADAS.filter((h) => ahora >= h && ahora - h < 60).pop();
    const caliente = e.abierto && reciente != null;
    const prox = HORNADAS.find((h) => h > ahora);
    $("#letrero").classList.toggle("caliente", caliente);
    $("#letrero-s").textContent = caliente ? "Salió a las " + textoHora(reciente)
      : e.abierto && prox != null ? "Próxima hornada: " + textoHora(prox)
        : "Hornadas: " + HORNADAS.map(textoHora).join(" · ");
    $("#letrero").setAttribute("aria-label", tr("Pan caliente") + ". " + $("#letrero-s").textContent);
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* La vitrina: dos repisas de vidrio con el pan abajo y los dulces arriba, sobre bandejas */
  const vitrina = $("#vitrina");
  const PANES = ["canilla", "campesino", "molde", "sobado", "panjamon", "cachito", "pastelito", "empanada", "tequenos"];
  const DULCES = ["golfeado", "dona", "cupcake", "porcion", "tresleches", "quesillo", "marquesa", "milhojas", "galletas", "besitos", "torta"];
  if (portada.vitrina === false) vitrina.hidden = true;
  else {
    const abajo = [], arriba = [];
    PRODUCTOS.filter((p) => !fotoDe(p) && !(CAT.get(p.cat) || {}).fiesta).forEach((p) => {
      const f = formaDe(p.dibujo);
      if (PANES.includes(f) && !abajo.includes(p.dibujo)) abajo.push(p.dibujo);
      else if (DULCES.includes(f) && !arriba.includes(p.dibujo)) arriba.push(p.dibujo);
    });
    const lleno = (l, def) => (l.length >= 3 ? l : l.concat(def.filter((x) => !l.includes(x))).slice(0, Math.max(5, l.length)));
    const filaAbajo = lleno(abajo, ["canilla", "campesino", "cachito", "sobado", "pastelito", "molde"]);
    const filaArriba = lleno(arriba, ["dona", "cupcake", "golfeado", "quesillo", "milhojas", "porcion"]);
    const dibujarVitrina = () => {
      const W = vitrina.clientWidth, H = vitrina.clientHeight;
      if (!W || !H) return;
      const base = Math.round(H * 0.12), piso1 = H - base, piso2 = Math.round(H * 0.5);
      const fila = (lista, y, s, x0) => {
        let x = x0, i = 0, piezas = "", bandejas = "";
        const paso = s * 0.86;
        while (x < W + s * 0.1) {
          if (i % 3 === 0) {
            const bw = paso * 3 - s * 0.16;
            bandejas += `<rect x="${(x + s * 0.06).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="${bw.toFixed(1)}" height="5" rx="2.5" fill="#D8DDE2" opacity=".92"/><rect x="${(x + s * 0.06).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="${bw.toFixed(1)}" height="1.6" fill="#fff" opacity=".7"/>`;
            bandejas += `<rect x="${(x + s * 0.06 + bw / 2 - 9).toFixed(1)}" y="${(y + 1.5).toFixed(1)}" width="18" height="8" rx="1.5" fill="#FFFFFF"/><rect x="${(x + s * 0.06 + bw / 2 - 9).toFixed(1)}" y="${(y + 1.5).toFixed(1)}" width="18" height="2.4" style="fill:var(--frambuesa)"/>`;
          }
          const id = lista[i % lista.length];
          piezas += `<ellipse cx="${(x + s / 2).toFixed(1)}" cy="${(y - 4).toFixed(1)}" rx="${(s * 0.3).toFixed(1)}" ry="2.2" fill="#000" opacity=".2"/><svg x="${x.toFixed(1)}" y="${(y - 4 - s * 0.9).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" viewBox="0 0 100 100">${dentroDibujo(id)}</svg>`;
          x += paso;
          i++;
        }
        return bandejas + piezas;
      };
      const s2 = Math.min(96, (piso2 - 10) * 1.04), s1 = Math.min(104, (piso1 - piso2 - 6) * 1.1);
      vitrina.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
        <defs><linearGradient id="vitrina-luz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE2A8" stop-opacity=".3"/><stop offset="1" stop-color="#FFE2A8" stop-opacity="0"/></linearGradient></defs>
        <rect width="${W}" height="${piso1}" fill="#1A0D06" opacity=".38"/><rect width="${W}" height="${piso1 * 0.6}" fill="url(#vitrina-luz)"/>
        ${fila(filaArriba, piso2, s2, -s2 * 0.3)}
        <rect y="${piso2}" width="${W}" height="3" fill="#FFFFFF" opacity=".42"/><rect y="${piso2 + 3}" width="${W}" height="4" fill="#000" opacity=".12"/>
        ${fila(filaAbajo, piso1, s1, -s1 * 0.05)}
        <path d="M${W * 0.14} 0h${H * 0.42}L${W * 0.14 - H * 0.28} ${piso1}h-${H * 0.42}z" fill="#fff" opacity=".07"/>
        <path d="M${W * 0.62} 0h${H * 0.16}L${W * 0.62 - H * 0.44} ${piso1}h-${H * 0.16}z" fill="#fff" opacity=".06"/>
        <rect width="${W}" height="3" fill="#C9A27A" opacity=".6"/>
        <rect y="${piso1}" width="${W}" height="${base}" fill="#3B1D0C"/><rect y="${piso1}" width="${W}" height="3" fill="#C9A27A" opacity=".85"/></svg>`;
    };
    dibujarVitrina();
    if ("ResizeObserver" in window) { const ro = new ResizeObserver(dibujarVitrina); ro.observe(vitrina); }
  }

  /* ───────── Los textos fijos en las palabras del país ───────── */
  [["#tortas-sobre", "Tortas por encargo"], ["#tortas-t", "Arma tu torta"], ["#armar", "Armar mi torta"], ["#torta-t", "Arma tu torta"],
    ["#tortas-p", "Elige el tamaño, el bizcocho, el relleno y la decoración. La vas viendo mientras la armas."],
    ['label[for="t-msj"]', "Mensaje en la torta (opcional)"]].forEach(([sel, txt]) => { const el = $(sel); if (el) el.textContent = pais(txt); });
  $("#pedido-vacio").innerHTML = `<b>${esc(tr("Tu pedido está vacío"))}</b>${esc(pais("Agrega pan, dulces o arma tu torta."))}`;

  /* ───────── Arma tu torta: la banda de la página ───────── */
  $("#tortas").hidden = !TORTAS_ON;
  if (TORTAS_ON) {
    const muestra = (TAMANOS.find((x) => x.pisos === 2) || TAMANOS[Math.min(2, TAMANOS.length - 1)]).id;
    const cub = CUBIERTAS.find((x) => x.estilo === "crema") || CUBIERTAS[0];
    $("#tortas-dibujo").innerHTML = svgTorta(limpiarTorta({ tam: muestra, cub: cub && cub.id, sab: (SABORES[1] || SABORES[0] || {}).id }), { adornos: new Set(["fruta", "velas", "flores"]) });
    const conPorciones = TAMANOS.filter((x) => x.porciones > 0).map((x) => x.porciones);
    const datos = [];
    if (conPorciones.length) datos.push(Math.min.apply(null, conPorciones) === Math.max.apply(null, conPorciones) ? conPorciones[0] + " porciones" : "De " + Math.min.apply(null, conPorciones) + " a " + Math.max.apply(null, conPorciones) + " porciones");
    datos.push("Desde " + EU.dineroCorto(Math.min.apply(null, TAMANOS.map((x) => x.precio))));
    datos.push("Con " + tiempo(ANTICIPA) + " de anticipación");
    if (ABONO > 0) datos.push("Abono del " + ABONO + "% para apartar");
    $("#tortas-datos").innerHTML = datos.map((x) => `<li>${esc(x)}</li>`).join("");
    if (limpiar(T.nota, 140)) { $("#tortas-nota").textContent = limpiar(T.nota, 140); $("#tortas-nota").hidden = false; }
    const fotos = (Array.isArray(T.fotos) ? T.fotos : []).map((f) => (EU.miniatura || EU.url)(f)).filter(Boolean).slice(0, 8);
    if (fotos.length) {
      $("#tortas-fotos").innerHTML = fotos.map((f) => `<img src="${esc(f)}" alt="${esc(pais("Una de nuestras tortas"))}" loading="lazy">`).join("");
      $("#tortas-fotos").hidden = false;
    }
  }

  /* ───────── Categorías y tarjetas ───────── */
  const CON_PRODUCTOS = CATS.filter((cat) => PRODUCTOS.some((p) => p.cat === cat.id));
  const ENCARGO_ICONO = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2"/><path d="M2 7h12M5.5 1.5v3M10.5 1.5v3"/></svg>';
  $("#chips").innerHTML = (TORTAS_ON ? [`<button class="chip torta" type="button" data-ir="tortas" aria-pressed="false">${svgDibujo("torta", false)}<span>${esc(pais("Tortas"))}</span></button>`] : [])
    .concat(CON_PRODUCTOS.map((cat) => `<button class="chip" type="button" data-cat="${esc(cat.id)}" aria-pressed="false">${svgDibujo(cat.dibujo, false)}<span>${esc(cat.nombre)}</span></button>`)).join("");
  $("#chips").hidden = !$("#chips").children.length;
  const primerChip = $("#chips .chip");
  if (primerChip) primerChip.setAttribute("aria-pressed", "true");

  const pasoHTML = (id, op, cant, nombre, mini) => `<div class="paso${mini ? " mini" : ""}"><button type="button" data-menos="${esc(id)}" data-op="${esc(op)}" aria-label="${esc(tr("Uno menos") + ": " + nombre)}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(id)}" data-op="${esc(op)}" aria-label="${esc(tr("Uno más") + ": " + nombre)}">+</button></div>`;
  function controlHTML(p) {
    if (p.agotado) return `<button class="agregar" type="button" disabled>${tr(seAcaboHoy(p) ? "Se acabó por hoy" : "Agotado")}</button>`;
    if (varios(p)) {
      const cant = enCarrito(p.id);
      return cant ? `<button class="agregar suave" type="button" data-ficha="${esc(p.id)}">${esc(tr("En tu pedido") + ": " + cant)}</button>`
        : `<button class="agregar" type="button" data-ficha="${esc(p.id)}">${tr("Elegir")}</button>`;
    }
    const op = opcionUnica(p), cant = (carrito.get(k(p.id, op)) || {}).cant || 0;
    if (!cant) return `<button class="agregar" type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}"><span aria-hidden="true">+</span> ${tr("Agregar")}</button>`;
    return pasoHTML(p.id, op, cant, nombreLinea(p, op));
  }
  function tarjeta(p) {
    const cat = CAT.get(p.cat);
    const quedan = !p.agotado && !varios(p) ? EU.stock.etiqueta(claveStock(p.id, opcionUnica(p))) : "";
    return `<article class="prod${p.agotado ? " agotado" : ""}" data-pid="${esc(p.id)}" data-eu-producto>
      <button class="prod-img" type="button" data-ficha="${esc(p.id)}" aria-label="${esc(tr("Ver detalles") + ": " + p.nombre)}">${imagenHTML(p)}</button>
      <div class="prod-info">
        <h3><button type="button" data-ficha="${esc(p.id)}">${esc(p.nombre)}</button></h3>
        ${p.desc ? `<span class="desc">${esc(p.desc)}</span>` : ""}
        ${p.pres.length ? `<span class="medida">${esc(p.pres.map((x) => x.nombre).join(" · "))}</span>` : ""}
        ${cat && cat.encargo ? `<span class="anticipa">${esc("Encárgalo " + tiempo(cat.horas) + " antes")}</span>` : ""}
        ${quedan ? `<span class="eu-quedan">${esc(quedan)}</span>` : ""}
        <div class="precio-fila">${varios(p) ? `<span class="desde">${tr("desde")}</span>` : ""}<span class="precio">${esc(usd(p.precio))}</span></div>
        ${EU.tasa() > 0 ? `<span class="medida">${esc(EU.bs(p.precio))}</span>` : ""}
      </div>
      <div class="prod-acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div>
    </article>`;
  }

  /* ───────── Calculadora de fiestas ───────── */
  const POR_PERSONA = Math.max(1, Math.min(50, Math.round(Number(FIESTAS.porPersona) || 10)));
  let invitados = 20;
  const cientos = (x) => {
    const c100 = Math.floor(x / 100), resto = x % 100;
    if (!c100) return resto === 50 ? "Medio ciento" : "";
    return (c100 === 1 ? "1 ciento" : c100 + " cientos") + (resto === 50 ? " y medio" : "");
  };
  function calcHTML() {
    return `<section class="calc" id="calc" aria-labelledby="calc-t">
      <div class="calc-cab">${svgDibujo("globos", false)}<div><h2 id="calc-t">${esc(tr("¿Cuántos invitados?"))}</h2><p>${esc(tr("Te decimos cuánto pedir para tu fiesta."))}</p></div></div>
      <div class="calc-ctl"><button type="button" data-inv="-5" aria-label="${esc(tr("Menos invitados"))}">−</button>
        <input type="number" id="invitados" inputmode="numeric" min="1" max="500" value="${invitados}" aria-label="${esc(tr("Invitados"))}">
        <button type="button" data-inv="5" aria-label="${esc(tr("Más invitados"))}">+</button><small>${esc(tr("invitados"))}</small></div>
      <div class="calc-res" id="calc-res" aria-live="polite"></div></section>`;
  }
  function pintarCalc() {
    const caja = $("#calc-res");
    if (!caja) return;
    const out = [];
    if (TORTAS_ON) {
      const lista = TAMANOS.filter((x) => x.porciones > 0).sort((a, b) => a.porciones - b.porciones);
      if (lista.length) {
        const t = lista.find((x) => x.porciones >= invitados) || lista[lista.length - 1];
        const cuantas = t.porciones >= invitados ? 1 : Math.ceil(invitados / t.porciones);
        out.push(`<div class="calc-item">${svgDibujo("torta", false)}<b>${esc(pais(cuantas > 1 ? cuantas + " tortas de " + t.nombre : "Torta de " + t.nombre))}</b>
          <span>${esc(t.porciones * cuantas + " porciones")}</span><button type="button" data-calc-torta="${esc(t.id)}">${esc(pais("Armar esta torta"))}</button></div>`);
      }
    }
    const pas = Math.ceil((invitados * POR_PERSONA) / 50) * 50;
    const cat = CON_PRODUCTOS.find((x) => x.fiesta && x.encargo) || CON_PRODUCTOS.find((x) => x.fiesta);
    out.push(`<div class="calc-item">${svgDibujo("tequenos", false)}<b>${esc(pais(pas + " pasapalos"))}</b>
      <span>${esc([cientos(pas), POR_PERSONA + " por invitado"].filter(Boolean).join(" · "))}</span>${cat ? `<button type="button" data-cat="${esc(cat.id)}">${esc(pais("Ver pasapalos"))}</button>` : ""}</div>`);
    caja.innerHTML = out.join("");
  }

  function pintarTienda() {
    let conCalc = false;
    $("#secciones").innerHTML = CON_PRODUCTOS.map((cat) => {
      const calc = cat.fiesta && !conCalc ? ((conCalc = true), calcHTML()) : "";
      return calc + `<section class="bloque" id="cat-${esc(cat.id)}" aria-labelledby="cat-t-${esc(cat.id)}">
        <div class="bloque-h">${svgDibujo(cat.dibujo, false)}<div><h2 id="cat-t-${esc(cat.id)}">${esc(cat.nombre)}</h2>${cat.nota ? `<p>${esc(cat.nota)}</p>` : ""}</div>
          ${cat.encargo ? `<span class="por-encargo">${ENCARGO_ICONO}${esc("Por encargo · " + tiempo(cat.horas))}</span>` : ""}</div>
        <div class="rejilla">${PRODUCTOS.filter((p) => p.cat === cat.id).map(tarjeta).join("")}</div></section>`;
    }).join("") || '<p class="vacio"><b>Pronto publicaremos nuestros productos.</b></p>';
    pintarCalc();
  }
  function refrescarTarjetas(id) {
    const p = POR_ID.get(id);
    if (!p) return;
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => repintar(el, () => { el.innerHTML = controlHTML(p); }));
  }

  /* ───────── Medidor del delivery gratis ───────── */
  const CAMION = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M1 3h14v11H1zM15 7h5l4 4v3h-9z"/><circle cx="6" cy="16" r="2.5" fill="var(--tarjeta)"/><circle cx="19" cy="16" r="2.5" fill="var(--tarjeta)"/></svg>';
  const CHEQUE = '<svg viewBox="0 0 26 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="10" r="9"/><path d="M8.5 10.2l3 3 6-6.4"/></svg>';
  function estadoGratis() {
    if (!(GRATIS > 0)) return null;
    const s = subtotal(), falta = envio.faltaParaGratis(s);
    let texto;
    if (!s) texto = "Delivery gratis en compras desde " + EU.dineroCorto(GRATIS);
    else if (falta > 0) texto = "Te faltan " + usd(falta) + " para el delivery gratis";
    else if (envio.estado().fuera) texto = "El delivery gratis es dentro de nuestra zona";
    else texto = "¡Ya tienes delivery gratis!";
    return { texto, falta, listo: s > 0 && falta <= 0 && !envio.estado().fuera, pct: Math.min(100, (s / GRATIS) * 100) };
  }
  function pintarMedidor(el, e) {
    el.hidden = !e;
    if (!e) return;
    el.classList.toggle("listo", e.listo);
    el.querySelector(".med-txt").innerHTML = (e.listo ? CHEQUE : CAMION) + `<span>${esc(e.texto)}</span>`;
    el.querySelector(".pista i").style.width = e.pct.toFixed(1) + "%";
  }

  /* ───────── Barra fija ───────── */
  function pintarBarra(saltar) {
    const u = cuenta();
    $("#cuenta").textContent = u;
    $("#total-barra").textContent = u ? usd(total()) : "";
    $("#barra").classList.toggle("vacia", !u);
    $("#ver-pedido").setAttribute("aria-label", tr("Ver mi pedido") + (u ? ": " + u + " · " + usd(total()) : ""));
    pintarMedidor($("#medidor-barra"), estadoGratis());
    if (saltar && !EU.reducido) { const b = $("#cuenta"); b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta"); }
  }

  /* ───────── ¿Para cuándo? Los días y las horas en que se puede recibir lo encargado ───────── */
  const aMin = (x) => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(x || "")); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const fechaUTC = (iso) => new Date(iso + "T12:00:00Z");
  const sumarDias = (iso, d) => { const f = fechaUTC(iso); f.setUTCDate(f.getUTCDate() + d); return f.toISOString().slice(0, 10); };
  const formato = (o, loc) => { try { return new Intl.DateTimeFormat(loc || LOCALE, Object.assign({ timeZone: "UTC" }, o)); } catch (_) { return new Intl.DateTimeFormat("es", Object.assign({ timeZone: "UTC" }, o)); } };
  const fDia = formato({ weekday: "short" }), fMes = formato({ month: "short" }), fLargo = formato({ weekday: "long", day: "numeric", month: "long" });
  const fMensaje = formato({ weekday: "long", day: "numeric", month: "long" }, "es-VE");
  function horasDelDia(iso, desdeHoy, ant) {
    if (desdeHoy === 0 && c.hoy && c.hoy.cerrado) return [];
    const H = n.horario || {}, v = H[fechaUTC(iso).getUTCDay()] || H[String(fechaUTC(iso).getUTCDay())];
    if (!Array.isArray(v) || !v[0] || !v[1]) return [];
    const a = aMin(v[0]);
    let z = aMin(v[1]);
    if (a == null || z == null) return [];
    if (z <= a) z = 1440; // cierra después de medianoche: las entregas llegan hasta las 12
    const limite = EU.ahora().min + ant * 60 - desdeHoy * 1440;
    const out = [];
    for (let m = Math.ceil(a / 60) * 60; m <= z - 60; m += 60) if (m >= limite) out.push(m);
    return out;
  }
  function diasDisponibles(ant) {
    const hoy = EU.hoyISO(), todos = [];
    for (let i = 0; i < 45; i++) { const iso = sumarDias(hoy, i); todos.push({ iso, horas: horasDelDia(iso, i, ant) }); }
    const primero = todos.findIndex((d) => d.horas.length);
    return primero < 0 ? [] : todos.slice(primero, primero + 14);
  }
  function pintarCuando() {
    const ant = anticipacion();
    $("#cuando").hidden = !ant;
    if (!ant) return;
    const dias = diasDisponibles(ant);
    if (!dias.some((d) => d.iso === cuando.dia && d.horas.length)) { const p = dias.find((d) => d.horas.length); cuando.dia = p ? p.iso : ""; }
    const dia = dias.find((d) => d.iso === cuando.dia);
    if (!dia || !dia.horas.includes(cuando.hora)) cuando.hora = null;
    $("#cuando-nota").textContent = pais((conTorta() ? "Las tortas y lo que se encarga necesitan " : "Lo que se encarga necesita ") + tiempo(ant) + " de anticipación.");
    $("#dias").innerHTML = dias.map((d) => `<button type="button" class="dia" data-dia="${d.iso}" aria-pressed="${d.iso === cuando.dia}"${d.horas.length ? "" : " disabled"} aria-label="${esc(fLargo.format(fechaUTC(d.iso)))}">
      <small>${esc(fDia.format(fechaUTC(d.iso)).replace(".", ""))}</small><b>${Number(d.iso.slice(8))}</b><small>${esc(fMes.format(fechaUTC(d.iso)).replace(".", ""))}</small></button>`).join("");
    $("#cuando-dia").textContent = dia ? fLargo.format(fechaUTC(dia.iso)) : tr("No hay días disponibles");
    $("#horas").innerHTML = dia ? dia.horas.map((m) => `<button type="button" class="hora" data-hora="${m}" aria-pressed="${m === cuando.hora}">${esc(textoHora(m))}</button>`).join("") : "";
    const sel = $("#dias .dia[aria-pressed='true']");
    if (sel) requestAnimationFrame(() => { $("#dias").scrollLeft = Math.max(0, sel.offsetLeft - $("#dias").offsetLeft - 12); });
  }

  /* ───────── Hoja del pedido ───────── */
  const lineaHTML = (l) => {
    if (l.torta) {
      const partes = [porcionesDe(l.torta)].concat(partesTorta(l.torta)).filter(Boolean).join(" · ");
      return `<div class="linea"><div class="mini-img">${svgTorta(l.torta, { mini: true })}</div>
        <div><h4>${esc(l.nombre)}</h4><span class="sub">${esc(partes)}</span>${l.torta.msj ? `<span class="sub">«${esc(l.torta.msj)}»</span>` : ""}
          <button type="button" class="editar" data-editar-torta="${esc(l.llave)}">${esc(tr("Cambiar"))}</button></div>
        <div class="der"><b>${esc(usd(l.precio * l.cant))}</b>${pasoHTML(l.llave, "", l.cant, l.nombre, true)}</div></div>`;
    }
    return `<div class="linea"><div class="mini-img">${imagenHTML(l.p)}</div>
      <div><h4>${esc(l.p.nombre)}</h4><span class="sub">${esc((l.op ? l.op + " · " : "") + usd(l.precio))}</span>${l.encargo ? `<span class="sub anticipa">${esc(tr("Por encargo"))}</span>` : ""}</div>
      <div class="der"><b>${esc(usd(l.precio * l.cant))}</b>${pasoHTML(l.id, l.op, l.cant, l.nombre, true)}</div></div>`;
  };
  function pintarLineas() { $("#lineas").innerHTML = lineas().map(lineaHTML).join(""); }
  function pintarCuentas() {
    const s = subtotal(), d = descuento(), filas = [`<div><span>${tr("Productos")}</span><b>${esc(usd(s))}</b></div>`];
    if (d.monto > 0) filas.push(`<div><span>${esc(d.texto)}</span><b>-${esc(usd(d.monto))}</b></div>`);
    if (esDelivery()) {
      const normal = envio ? envio.estado().precio : 0;
      if (envio && envio.esGratis(s)) filas.push(`<div class="gratis"><span>${tr("Delivery")}</span><span>${normal > 0 ? `<s>${esc(usd(normal))}</s>` : ""}${tr("Gratis")}</span></div>`);
      else filas.push(`<div><span>${tr("Delivery")}</span><b>${delivery() > 0 ? esc(usd(delivery())) : tr("Se confirma por WhatsApp")}</b></div>`);
    }
    filas.push(`<div class="total"><span>${tr("Total")}</span><strong>${esc(usd(total()))}</strong></div>`);
    if (EU.tasa() > 0) filas.push(`<div class="bs"><span>${esc(EU.bs(total()))}</span></div>`);
    if (abono() > 0) {
      filas.push(`<div class="abono"><span>${esc("Abono para apartar (" + ABONO + "%)")}</span><b>${esc(usd(abono()))}</b></div>`);
      filas.push(`<div class="resta"><span>${tr("Resta al recibir")}</span><span>${esc(usd(redondear(total() - abono())))}</span></div>`);
    }
    $("#cuentas").innerHTML = filas.join("");
  }
  const aPagarAhora = () => abono() || total();
  function pintarPago() {
    const disp = EU.pagos.disponibles(tipo);
    if (!disp.some((m) => m.id === pago)) pago = "";
    $("#pago").innerHTML = EU.pagos.html(tipo, pago, "pago");
    $("#pago-detalle").innerHTML = pago ? EU.pagos.detalle(pago, aPagarAhora(), abono() > 0 ? "Abono" : "") : "";
  }
  function pintarHoja() {
    if ($("#hoja").hidden || !$("#pedido-listo").hidden) return;
    const hay = cuenta() > 0;
    $("#pedido-lleno").hidden = !hay;
    $("#pedido-vacio").hidden = hay;
    if (!hay) return;
    pintarMedidor($("#medidor-hoja"), estadoGratis());
    repintar($("#lineas"), pintarLineas);
    pintarCuando();
    $("#campo-dir").hidden = !esDelivery();
    pintarPago();
    cupon.actualizar();
    pintarCuentas();
  }

  /* ───────── Ficha del producto: presentaciones y encargo ───────── */
  function opcionHTML(p, x) {
    const op = x.nombre, sin = sinStock(p, op), quedan = sin ? "" : EU.stock.etiqueta(claveStock(p.id, op));
    const cant = (carrito.get(k(p.id, op)) || {}).cant || 0;
    const nombre = nombreLinea(p, op);
    let ctl;
    if (sin) ctl = `<button class="agregar" type="button" disabled>${tr(EU.stock.diario(claveStock(p.id, op)) ? "Se acabó por hoy" : "Agotado")}</button>`;
    else if (cant) ctl = pasoHTML(p.id, op, cant, nombre);
    else ctl = `<button class="agregar" type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Agregar") + ": " + nombre)}"><span aria-hidden="true">+</span> ${tr("Agregar")}</button>`;
    return `<div class="opcion${sin ? " agotada" : ""}"><b>${esc(op || p.nombre)}</b><div class="der">${ctl}</div>
      <div><span class="precio">${esc(usd(x.precio))}</span>${quedan ? ` <span class="eu-quedan">${esc(quedan)}</span>` : ""}${EU.tasa() > 0 ? ` <span class="medida">${esc(EU.bs(x.precio))}</span>` : ""}</div></div>`;
  }
  function pintarOpciones(p) {
    const caja = $("#ficha-opciones");
    if (caja) caja.innerHTML = (p.pres.length ? p.pres : [{ nombre: "", precio: p.precio }]).map((x) => opcionHTML(p, x)).join("");
  }
  function pintarFicha(p) {
    const cat = CAT.get(p.cat);
    $("#ficha-t").textContent = p.nombre;
    $("#ficha-b").innerHTML = `<div class="ficha">
      <div class="ficha-cab"><div class="mini-img">${imagenHTML(p)}</div><div>${p.desc ? `<p>${esc(p.desc)}</p>` : ""}</div></div>
      ${cat && cat.encargo ? `<p class="nota-encargo">${esc("Se encarga con " + tiempo(cat.horas) + " de anticipación: eliges el día y la hora al enviar tu pedido.")}</p>` : ""}
      <div><h3>${varios(p) ? "Elige la presentación" : "Presentación"}</h3><div class="opciones" id="ficha-opciones"></div></div>
    </div>`;
    pintarOpciones(p);
  }
  function abrirFicha(id) {
    const p = POR_ID.get(id);
    if (!p) return;
    $("#hoja-ficha").dataset.pid = id;
    pintarFicha(p);
    if ($("#hoja-ficha").hidden) abrir($("#hoja-ficha"), $("#velo-ficha"));
    else { $("#ficha-b").scrollTop = 0; setTimeout(() => $("#hoja-ficha .cerrar").focus({ preventScroll: true }), 30); }
  }

  /* ───────── Armador de tortas ───────── */
  const ICONO_ADORNO = {
    fruta: '<path d="M12 7q7 0 6 7-2 6-6 8-4-2-6-8-1-7 6-7z" fill="#E0314B"/><path d="M8.5 7.4 12 4l3.5 3.4z" fill="#3E8E41"/>',
    velas: '<rect x="9.5" y="9" width="5" height="12" rx="1.5" fill="#7EC8E3"/><path d="M9.5 12l5 2.4M9.5 16l5 2.4" stroke="#fff" stroke-width="1.4"/><path d="M12 2.5q3 3.5 0 5.5-3-2 0-5.5z" fill="#FFB020"/>',
    chispas: '<g stroke-width="2.4" stroke-linecap="round"><path d="M5 8l3 1.5" stroke="#D6456B"/><path d="M14 5l2.5 2" stroke="#3BB3E0"/><path d="M17 13l1 3" stroke="#F4C430"/><path d="M7 16l3-1" stroke="#7B4FC9"/><path d="M12 11l1.5 2.5" stroke="#2E9E44"/></g>',
    flores: '<g fill="#F7B9CB"><circle cx="12" cy="7" r="3.4"/><circle cx="16.8" cy="10.5" r="3.4"/><circle cx="15" cy="16" r="3.4"/><circle cx="9" cy="16" r="3.4"/><circle cx="7.2" cy="10.5" r="3.4"/></g><circle cx="12" cy="12" r="2.6" fill="#F4C430"/>',
    topper: '<path d="M12 2.5l2.4 5 5.4.6-4 3.7 1.1 5.3L12 14.4 7.1 17.1l1.1-5.3-4-3.7 5.4-.6z" fill="#F4C430" stroke="#B9862B" stroke-width="1"/><path d="M10.5 16.5 9.5 22M13.5 16.5l1 5.5" stroke="#C9A27A" stroke-width="1.6" stroke-linecap="round"/>',
    foto: '<rect x="3" y="5" width="18" height="14" rx="2" fill="#fff" stroke="#9AA6B2" stroke-width="1.4"/><rect x="5" y="7" width="14" height="10" rx="1" fill="#BFE3F0"/><circle cx="15.5" cy="10" r="1.6" fill="#F4C430"/><path d="M5 17l4.5-5 3 3 2-1.6L19 17z" fill="#4E9A5A"/>',
    ninguno: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="#E8A93A"/>',
  };
  let armado = null; // { t: la torta que se arma, llave: la que se está cambiando (o null) }
  let armadorListo = false;
  function construirArmador() {
    if (armadorListo) return;
    armadorListo = true;
    const radio = (grupo, x, contenido, clase) => `<label class="${clase}"><input class="elegir" type="radio" name="${grupo}" value="${esc(x.id)}">${contenido}</label>`;
    const masDe = (v) => (v > 0 ? `<small>+${esc(EU.dineroCorto(v))}</small>` : "");
    $("#tams").innerHTML = TAMANOS.map((x) => radio("t-tam", x, `<b>${esc(x.nombre)}</b>${x.porciones ? `<span>${esc(x.porciones + " porciones")}</span>` : ""}${x.pisos > 1 ? `<span>${esc(x.pisos + " pisos")}</span>` : ""}<strong>${esc(usd(x.precio))}</strong>`, "tam")).join("");
    const muestras = (grupo, lista) => lista.map((x) => radio(grupo, x, `<i style="background:${esc(x.color)}"></i>${esc(x.nombre)}${masDe(x.extra)}<span class="ojo" aria-hidden="true">✓</span>`, "muestra")).join("");
    $("#sabs").innerHTML = muestras("t-sab", SABORES);
    $("#rels").innerHTML = muestras("t-rel", RELLENOS);
    $("#cubs").innerHTML = muestras("t-cub", CUBIERTAS);
    $("#exts").innerHTML = EXTRAS.map((x) => `<label class="muestra"><input class="elegir" type="checkbox" name="t-ext" value="${esc(x.id)}"><i class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">${ICONO_ADORNO[x.dibujo] || ICONO_ADORNO.ninguno}</svg></i>${esc(x.nombre)}${masDe(x.precio)}<span class="ojo" aria-hidden="true">✓</span></label>`).join("");
    $("#paso-sab").hidden = !SABORES.length;
    $("#paso-rel").hidden = !RELLENOS.length;
    $("#paso-cub").hidden = !CUBIERTAS.length;
    $("#paso-ext").hidden = !EXTRAS.length;
    $("#paso-msj").hidden = !CON_MENSAJE;
    // Los pasos que se muestran van numerados en orden
    let paso = 1;
    ["#paso-tam", "#paso-sab", "#paso-rel", "#paso-cub", "#paso-ext"].forEach((s) => { if (!$(s).hidden) $(s + " legend span").textContent = paso++; });
    $("#torta-form").addEventListener("change", () => { armado.t = leerArmador(); pintarArmador(); });
    $("#torta-form").addEventListener("input", (e) => {
      if (e.target.id === "t-msj") $("#t-msj-cuenta").textContent = e.target.value.length + "/30";
      if (e.target.id === "t-msj" || e.target.id === "t-idea") { armado.t = leerArmador(); pintarArmador(true); }
    });
    $("#torta-form").addEventListener("submit", (e) => e.preventDefault());
  }
  function ponerEnArmador(t) {
    document.querySelectorAll("#torta-form .elegir").forEach((i) => {
      i.checked = i.type === "checkbox" ? t.ext.includes(i.value) : ({ "t-tam": t.tam, "t-sab": t.sab, "t-rel": t.rel, "t-cub": t.cub })[i.name] === i.value;
    });
    $("#t-msj").value = t.msj;
    $("#t-msj-cuenta").textContent = t.msj.length + "/30";
    $("#t-idea").value = t.idea;
  }
  function leerArmador() {
    const val = (g) => { const i = document.querySelector(`#torta-form input[name="${g}"]:checked`); return i ? i.value : ""; };
    return limpiarTorta({
      tam: val("t-tam"), sab: val("t-sab"), rel: val("t-rel"), cub: val("t-cub"),
      ext: [...document.querySelectorAll('#torta-form input[name="t-ext"]:checked')].map((i) => i.value),
      msj: $("#t-msj").value, idea: $("#t-idea").value,
    }) || armado.t;
  }
  function pintarArmador(soloTexto) {
    const t = armado.t;
    document.querySelectorAll("#torta-form .elegir").forEach((i) => i.parentElement.classList.toggle("sel", i.checked));
    $("#torta-svg").innerHTML = svgTorta(t);
    if (soloTexto) return;
    $("#torta-resumen").textContent = [(TAM.get(t.tam) || {}).nombre, porcionesDe(t)].concat(partesTorta(t)).filter(Boolean).join(" · ");
    const pr = precioTorta(t);
    $("#torta-precio").textContent = usd(pr);
    $("#torta-abono").textContent = ABONO > 0 ? "Abono para apartar: " + usd(redondear((pr * ABONO) / 100)) : "";
    $("#torta-agregar").textContent = tr(armado.llave ? "Guardar cambios" : "Agregar al pedido");
  }
  function abrirTorta(base, llave) {
    if (!TORTAS_ON) return;
    construirArmador();
    const previo = llave && carrito.get(llave);
    const t = limpiarTorta(Object.assign({}, previo ? previo.torta : tortaPorDefecto(), base || {})) || tortaPorDefecto();
    armado = { t, llave: previo ? llave : null };
    ponerEnArmador(t);
    pintarArmador();
    $("#t-idea-nota").textContent = pais("Después de enviar el pedido, mándanos una foto de referencia por el chat.");
    abrir($("#hoja-torta"), $("#velo-torta"));
    $("#torta-b").scrollTop = 0;
  }
  function agregarTorta() {
    const t = leerArmador();
    if (armado.llave && carrito.has(armado.llave)) carrito.get(armado.llave).torta = t;
    else carrito.set(nuevaLlave(), { torta: t, cant: 1 });
    const cambio = !!armado.llave;
    guardar();
    actualizar();
    cerrarTorta();
    EU.mascotaBrinca();
    pintarBarra(true);
    toast(pais(cambio ? "Cambios guardados" : "Torta agregada a tu pedido"));
  }

  function actualizar(id) {
    if (id) refrescarTarjetas(id);
    pintarBarra(!!id);
    pintarHoja();
    const abierta = !$("#hoja-ficha").hidden && POR_ID.get($("#hoja-ficha").dataset.pid);
    if (abierta && $("#ficha-opciones")) repintar($("#ficha-opciones"), () => pintarOpciones(abierta));
  }

  /* Abrir y cerrar las hojas (con «atrás» del teléfono) */
  const HOJAS = ["#hoja", "#hoja-ficha", "#hoja-torta"];
  const pila = []; // quién abrió cada hoja (una puede abrirse sobre otra), para devolverle el foco
  let propios = 0; // los «atrás» que hace la página al cerrar con el botón: no deben cerrar otra hoja
  function abrir(hoja, velo, foco) {
    hoja.hidden = false; velo.hidden = false;
    document.body.style.overflow = "hidden";
    try { history.pushState({ euHoja: hoja.id }, ""); } catch (_) { /* nada */ }
    pila.push({ hoja, de: document.activeElement });
    setTimeout(() => { const f = foco || hoja.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  function cerrar(hoja, velo, desdeAtras) {
    if (hoja.hidden) return;
    hoja.hidden = true; velo.hidden = true;
    const i = pila.map((x) => x.hoja).lastIndexOf(hoja);
    const de = i >= 0 ? pila.splice(i, 1)[0].de : null;
    if (HOJAS.every((s) => $(s).hidden)) document.body.style.overflow = "";
    if (de && de.isConnected && de.focus && !de.closest("[hidden]")) de.focus({ preventScroll: true });
    else { const arriba = HOJAS.map((s) => $(s)).filter((h) => !h.hidden).pop(); if (arriba) arriba.querySelector(".cerrar").focus({ preventScroll: true }); }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === hoja.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  const cerrarFicha = (desdeAtras) => cerrar($("#hoja-ficha"), $("#velo-ficha"), desdeAtras);
  const cerrarPedido = (desdeAtras) => cerrar($("#hoja"), $("#velo"), desdeAtras);
  const cerrarTorta = (desdeAtras) => cerrar($("#hoja-torta"), $("#velo-torta"), desdeAtras);
  const cerrarArriba = (desdeAtras) => {
    if (!$("#hoja-torta").hidden) cerrarTorta(desdeAtras);
    else if (!$("#hoja-ficha").hidden) cerrarFicha(desdeAtras);
    else if (!$("#hoja").hidden) cerrarPedido(desdeAtras);
  };
  addEventListener("popstate", () => { if (propios > 0) { propios--; return; } cerrarArriba(true); });
  function abrirPedido() {
    $("#pedido-listo").hidden = true;
    $("#error").hidden = true;
    abrir($("#hoja"), $("#velo"));
    pintarHoja();
  }

  /* ───────── Datos de quien compra ───────── */
  $("#tipos-caja").hidden = TIPOS.length < 2;
  $("#tipos").innerHTML = TIPOS.map((t) => `<input type="radio" name="tipo" id="t-${t.id}" value="${t.id}"${t.id === tipo ? " checked" : ""}><label for="t-${t.id}">${tr(t.nombre)}</label>`).join("");
  $("#nota-delivery").textContent = envio ? envio.nota() : c.pedidos.notaDelivery || "";
  if (envio) $("#campo-dir").append(envio.caja({ alCambiar: () => actualizar() }));
  const cupon = ofertas.caja({ subtotal, alCambiar: () => actualizar() });
  $("#pago").before(cupon);
  if (!EU.estado().abierto) { $("#cerrado").textContent = EU.estado().texto + ". " + tr("Puedes enviar tu pedido y te respondemos apenas abramos."); $("#cerrado").hidden = false; }

  function falta() {
    if (!cuenta()) return ["Agrega al menos un producto.", null];
    if (anticipacion()) {
      if (!cuando.dia) return ["No hay días disponibles para lo que encargaste. Escríbenos por WhatsApp.", null];
      if (cuando.hora == null) return ["Elige para cuándo lo quieres: el día y la hora.", $("#horas .hora")];
    }
    if (!limpiar($("#cliente").value, 60)) return ["Escribe tu nombre para el pedido.", $("#cliente")];
    if (esDelivery() && !limpiar($("#direccion").value, 200)) return ["Escribe la dirección de entrega.", $("#direccion")];
    if (EU.pagos.disponibles(tipo).length && !pago) return ["Elige cómo vas a pagar.", $("#pago input")];
    return null;
  }
  function codigo() {
    const letras = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let azar;
    try { azar = Array.from(crypto.getRandomValues(new Uint8Array(4))); } catch (_) { azar = [0, 0, 0, 0].map(() => Math.floor(Math.random() * 256)); }
    return azar.map((b) => letras[b % letras.length]).join("");
  }
  const cuandoTexto = () => (cuando.dia && cuando.hora != null ? fMensaje.format(fechaUTC(cuando.dia)) + ", " + textoHora(cuando.hora) : "");
  function lineasMensaje(l) {
    if (!l.torta) return ["- " + l.cant + "x " + l.nombre + " - " + usd(l.cant * l.precio)];
    const t = l.torta, out = ["- " + l.cant + "x " + l.nombre + (porcionesDe(t) ? " (" + porcionesDe(t) + ")" : "") + " - " + usd(l.cant * l.precio)];
    if (SAB.get(t.sab)) out.push("   Bizcocho: " + SAB.get(t.sab).nombre);
    if (REL.get(t.rel)) out.push("   Relleno: " + REL.get(t.rel).nombre);
    if (CUB.get(t.cub)) out.push("   Cubierta: " + CUB.get(t.cub).nombre);
    if (t.ext.length) out.push("   Decoración: " + t.ext.map((e) => (EXT.get(e) || {}).nombre).filter(Boolean).join(", "));
    if (t.msj) out.push("   Mensaje: «" + t.msj + "»");
    if (t.idea) out.push("   Idea: " + t.idea);
    return out;
  }
  function mensaje(cod) {
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200), ab = abono();
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* " + (conTorta() ? "🎂" : "🥖"),
      "*Código:* " + cod,
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
      "*Entrega:* " + (t ? t.nombre : ""),
    ].concat(anticipacion() ? ["*Para el:* " + cuandoTexto()] : [],
      esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : [],
      [LINEA, "*Pedido:*"],
      [].concat(...lineas().map(lineasMensaje)),
      [LINEA, "*Productos:* " + usd(s)],
      ofertas.lineas(s),
      lineaDelivery,
      ["*Total a pagar:* " + EU.conMoneda(total())],
      ab > 0 ? ["*Abono para apartar (" + ABONO + "%):* " + EU.conMoneda(ab), "*Resta al recibir:* " + EU.conMoneda(redondear(total() - ab))] : [],
      EU.pagos.lineas(pago, aPagarAhora(), ab > 0 ? "Abono en bolívares" : ""),
      [LINEA],
      conTorta() ? [pais("📸 Si tengo una foto de referencia para la torta, la envío por este chat."), LINEA] : [],
      nota ? ["📝 *Notas:* " + nota, LINEA] : [],
      ["¡Quedo a la espera de su confirmación!"]).join("\n");
  }
  function enviar(e) {
    const f = falta();
    if (f) {
      e.preventDefault();
      $("#error").textContent = tr(f[0]); $("#error").hidden = false;
      if (f[1]) f[1].focus();
      return;
    }
    if (EU.enPanel) { e.preventDefault(); $("#error").textContent = tr("En la vista previa no se envían pedidos."); $("#error").hidden = false; return; }
    const usos = lineas().filter((l) => !l.torta).map((l) => ({ clave: claveStock(l.id, l.op), cantidad: l.cant, nombre: l.nombre }));
    if (!EU.stock.revisar(usos)) { e.preventDefault(); return; }
    const cod = codigo(), url = EU.wa(mensaje(cod)), t = TIPOS.find((x) => x.id === tipo), torta = conTorta(), ab = abono();
    e.currentTarget.href = url; // el navegador abre WhatsApp con este enlace al terminar el clic
    EU.registrarPedido({
      items: lineas().map((l) => (l.torta ? { nombre: l.nombre + " (" + partesTorta(l.torta).slice(0, 3).join(", ") + ")", cantidad: l.cant, precio: l.precio }
        : { nombre: l.nombre, cantidad: l.cant, precio: l.precio, clave: claveStock(l.id, l.op) })),
      total: total(), tipo: t && t.nombre, pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: l.nombre, cantidad: l.cant })), total: total(), datos: { lineas: lineas().map((l) => (l.torta ? { torta: l.torta, cant: l.cant } : { id: l.id, op: l.op, cant: l.cant })), tipo } },
    });
    setTimeout(() => mostrarListo(cod, url, torta, ab), 0);
  }
  function mostrarListo(cod, url, torta, ab) {
    $("#pedido-lleno").hidden = true;
    const caja = $("#pedido-listo");
    caja.hidden = false;
    caja.innerHTML = `${torta ? svgTorta(limpiarTorta(lineas().find((l) => l.torta).torta), { mini: true }) : svgDibujo("otro")}<h3>${tr("¡Ya casi!")}</h3>
      <p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.")}</p>
      ${ab > 0 ? `<p><b>${esc("Para apartar tu encargo, envía el abono de " + usd(ab) + ".")}</b></p>` : ""}
      ${torta ? `<p>${esc(pais("Si tienes una foto de referencia para tu torta, envíala en el chat."))}</p>` : ""}
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${tr("Abrir WhatsApp otra vez")}</a>
      <button class="seguir" type="button" id="otra-compra">${tr("Empezar otra compra")}</button></div>`;
    $("#otra-compra").addEventListener("click", () => {
      const ids = new Set(lineas().filter((l) => !l.torta).map((l) => l.id));
      carrito.clear(); $("#notas").value = ""; cuando.dia = ""; cuando.hora = null;
      guardar();
      ids.forEach((id) => refrescarTarjetas(id));
      caja.hidden = true;
      cerrarPedido();
      actualizar();
      toast(tr("Listo para otra compra"));
    });
  }

  /* ───────── Eventos ───────── */
  const irA = (el) => { if (el) el.scrollIntoView({ behavior: EU.reducido ? "auto" : "smooth" }); };
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-mas],[data-menos],[data-ficha],[data-cat],[data-ir],[data-cerrar],[data-cerrar-ficha],[data-cerrar-torta],[data-editar-torta],[data-calc-torta],[data-inv],[data-dia],[data-hora],#ver-pedido,#velo,#velo-ficha,#velo-torta,#armar,#torta-agregar");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-ficha" || el.hasAttribute("data-cerrar-ficha")) { cerrarFicha(); return; }
    if (el.id === "velo-torta" || el.hasAttribute("data-cerrar-torta")) { cerrarTorta(); return; }
    if (el.id === "ver-pedido") { abrirPedido(); return; }
    if (el.id === "armar") { abrirTorta(); return; }
    if (el.id === "torta-agregar") { agregarTorta(); return; }
    if (el.dataset.editarTorta) { abrirTorta(null, el.dataset.editarTorta); return; }
    if (el.dataset.calcTorta) { abrirTorta({ tam: el.dataset.calcTorta }); return; }
    if (el.dataset.inv) {
      const i = $("#invitados");
      invitados = Math.max(1, Math.min(500, (Number(i.value) || 0) + Number(el.dataset.inv)));
      i.value = invitados; pintarCalc(); return;
    }
    if (el.dataset.dia) {
      cuando.dia = el.dataset.dia; cuando.hora = null; guardar(); pintarCuando();
      const b = $(`#dias [data-dia="${el.dataset.dia}"]`); if (b) b.focus({ preventScroll: true });
      return;
    }
    if (el.dataset.hora) {
      cuando.hora = Number(el.dataset.hora); guardar(); $("#error").hidden = true; pintarCuando();
      const b = $(`#horas [data-hora="${el.dataset.hora}"]`); if (b) b.focus({ preventScroll: true });
      return;
    }
    if (el.dataset.ficha) { abrirFicha(el.dataset.ficha); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, el.dataset.op || "", 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, el.dataset.op || "", -1); return; }
    if (el.dataset.ir) { irA(document.getElementById(el.dataset.ir)); return; }
    if (el.dataset.cat) irA(document.getElementById("cat-" + el.dataset.cat));
  });
  document.addEventListener("input", (e) => {
    if (e.target.id !== "invitados") return;
    const v = Math.round(Number(e.target.value));
    if (v >= 1) { invitados = Math.min(500, v); pintarCalc(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarArriba(); });
  $("#enviar").addEventListener("click", enviar);
  $("#form").addEventListener("submit", (e) => e.preventDefault());
  $("#form").addEventListener("change", (e) => {
    if (e.target.name === "pago") {
      pago = e.target.value; guardar(); $("#error").hidden = true; pintarHoja(); pintarBarra();
      const r = document.querySelector('#pago input[name="pago"]:checked'); if (r) r.focus({ preventScroll: true });
      return;
    }
    if (e.target.name === "tipo") { tipo = e.target.value; guardar(); $("#error").hidden = true; pintarHoja(); pintarBarra(); }
  });
  $("#form").addEventListener("input", () => { $("#error").hidden = true; });

  let toastT;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1600); }

  /* Categoría activa al bajar */
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        const act = id === "tortas" ? $('.chip[data-ir="tortas"]') : $(`.chip[data-cat="${CSS.escape(id.replace("cat-", ""))}"]`);
        if (!act) return;
        document.querySelectorAll(".chip").forEach((b) => b.setAttribute("aria-pressed", String(b === act)));
        act.parentElement.scrollTo({ left: act.offsetLeft - act.parentElement.offsetLeft - 8, behavior: EU.reducido ? "auto" : "smooth" });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    setTimeout(() => document.querySelectorAll("#tortas:not([hidden]),#secciones .bloque").forEach((s) => obs.observe(s)), 0);
  }

  /* ───────── Información y arranque ───────── */
  $("#info").innerHTML = EU.htmlInfo({ titulo: "La panadería", redes: false });
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(" · ");
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  pintarTienda();
  pintarBarra(false);
  memoria.rellenar({ nombre: $("#cliente"), direccion: $("#direccion") });
  if (EU.sellos) EU.sellos.montar($("#cliente")); // la casilla de la tarjeta de sellos, si el dueño la encendió
  memoria.ofrecerRepetir((datos) => {
    if (cuenta()) return 0;
    let cuantos = 0;
    (Array.isArray(datos && datos.lineas) ? datos.lineas : []).forEach((l) => { if (reponer(l)) cuantos++; });
    if (!cuantos) return 0;
    if (TIPOS.some((t) => t.id === datos.tipo)) { tipo = datos.tipo; const r = document.getElementById("t-" + tipo); if (r) r.checked = true; }
    guardar();
    pintarTienda();
    actualizar();
    abrirPedido();
    return cuantos;
  });

  /* ───────── Textos de esta plantilla en inglés, portugués e italiano (core/idiomas.js) ───────── */
  function textosPropios() {
    if (!EU.idiomaAgregar || EU.idiomaCol == null) return;
    const D = {
      // Portada y secciones
      "Pan caliente": ["Hot bread", "Pão quentinho", "Pane caldo"], "Categorías": ["Categories", "Categorias", "Categorie"],
      "Tortas": ["Cakes", "Bolos", "Torte"], "Tortas por encargo": ["Custom cakes", "Bolos por encomenda", "Torte su ordinazione"],
      "Arma tu torta": ["Build your cake", "Monte seu bolo", "Componi la tua torta"], "Armar mi torta": ["Build my cake", "Montar meu bolo", "Componi la mia torta"],
      "Elige el tamaño, el bizcocho, el relleno y la decoración. La vas viendo mientras la armas.": ["Choose the size, sponge, filling and decoration. Watch it come together as you build it.", "Escolha o tamanho, a massa, o recheio e a decoração. Você vê o bolo enquanto monta.", "Scegli la misura, il pan di Spagna, il ripieno e la decorazione. La vedi mentre la componi."],
      "Una de nuestras tortas": ["One of our cakes", "Um dos nossos bolos", "Una delle nostre torte"],
      "¿Cuántos invitados?": ["How many guests?", "Quantos convidados?", "Quanti invitati?"], "Te decimos cuánto pedir para tu fiesta.": ["We'll tell you how much to order for your party.", "Dizemos quanto pedir para a sua festa.", "Ti diciamo quanto ordinare per la tua festa."],
      "Menos invitados": ["Fewer guests", "Menos convidados", "Meno invitati"], "Más invitados": ["More guests", "Mais convidados", "Più invitati"], "Invitados": ["Guests", "Convidados", "Invitati"], "invitados": ["guests", "convidados", "invitati"],
      "Armar esta torta": ["Build this cake", "Montar este bolo", "Componi questa torta"], "Ver pasapalos": ["See party snacks", "Ver salgadinhos", "Vedi stuzzichini"],
      "Medio ciento": ["Half a hundred (50)", "Meio cento (50)", "Mezzo centinaio (50)"], "Ciento": ["A hundred (100)", "Um cento (100)", "Un centinaio (100)"],
      "La panadería": ["The bakery", "A padaria", "Il panificio"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"],
      "Pronto publicaremos nuestros productos.": ["We'll publish our products soon.", "Em breve publicaremos nossos produtos.", "Presto pubblicheremo i nostri prodotti."],
      "Por encargo": ["Made to order", "Por encomenda", "Su ordinazione"],
      // Tarjetas y ficha
      "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Se acabó por hoy": ["Sold out for today", "Acabou por hoje", "Finito per oggi"], "Agregar": ["Add", "Adicionar", "Aggiungi"],
      "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"], "Elegir": ["Choose", "Escolher", "Scegli"], "En tu pedido": ["In your order", "No seu pedido", "Nel tuo ordine"],
      "desde": ["from", "a partir de", "da"], "Ver detalles": ["See details", "Ver detalhes", "Vedi dettagli"], "Producto": ["Product", "Produto", "Prodotto"], "Listo": ["Done", "Pronto", "Fatto"],
      "Elige la presentación": ["Choose the size", "Escolha a apresentação", "Scegli il formato"], "Presentación": ["Size", "Apresentação", "Formato"],
      // Armador de tortas
      "Tamaño": ["Size", "Tamanho", "Misura"], "Bizcocho": ["Sponge", "Massa", "Pan di Spagna"], "Relleno": ["Filling", "Recheio", "Ripieno"], "Cubierta": ["Frosting", "Cobertura", "Copertura"], "Decoración": ["Decoration", "Decoração", "Decorazione"],
      "Opcional. Elige las que quieras.": ["Optional. Pick as many as you like.", "Opcional. Escolha quantas quiser.", "Facoltativo. Scegli quelle che vuoi."],
      "Mensaje en la torta (opcional)": ["Message on the cake (optional)", "Mensagem no bolo (opcional)", "Scritta sulla torta (facoltativa)"], "Ej: Feliz cumpleaños, Ana": ["E.g. Happy birthday, Anna", "Ex.: Feliz aniversário, Ana", "Es.: Buon compleanno, Anna"],
      "Tu idea (opcional)": ["Your idea (optional)", "Sua ideia (opcional)", "La tua idea (facoltativa)"], "Colores, tema, personaje…": ["Colors, theme, character…", "Cores, tema, personagem…", "Colori, tema, personaggio…"],
      "Después de enviar el pedido, mándanos una foto de referencia por el chat.": ["After sending your order, send us a reference photo in the chat.", "Depois de enviar o pedido, mande uma foto de referência pelo chat.", "Dopo aver inviato l'ordine, mandaci una foto di riferimento in chat."],
      "Agregar al pedido": ["Add to order", "Adicionar ao pedido", "Aggiungi all'ordine"], "Guardar cambios": ["Save changes", "Salvar alterações", "Salva le modifiche"], "Cambiar": ["Change", "Alterar", "Modifica"],
      "Torta agregada a tu pedido": ["Cake added to your order", "Bolo adicionado ao pedido", "Torta aggiunta all'ordine"], "Cambios guardados": ["Changes saved", "Alterações salvas", "Modifiche salvate"], "Torta": ["Cake", "Bolo", "Torta"],
      // Pedido
      "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"], "Cerrar": ["Close", "Fechar", "Chiudi"],
      "¿Para cuándo lo quieres?": ["When do you want it?", "Para quando você quer?", "Per quando lo vuoi?"], "Elige el día": ["Choose the day", "Escolha o dia", "Scegli il giorno"], "Elige la hora": ["Choose the time", "Escolha a hora", "Scegli l'ora"],
      "Todo tu pedido se entrega ese día. Si también quieres pan para hoy, haz otro pedido.": ["Your whole order is delivered that day. If you also want bread for today, place another order.", "Todo o seu pedido é entregue nesse dia. Se também quiser pão para hoje, faça outro pedido.", "Tutto l'ordine viene consegnato quel giorno. Se vuoi anche pane per oggi, fai un altro ordine."],
      "No hay días disponibles": ["No days available", "Não há dias disponíveis", "Nessun giorno disponibile"],
      "Elige para cuándo lo quieres: el día y la hora.": ["Choose when you want it: the day and the time.", "Escolha para quando quer: o dia e a hora.", "Scegli per quando lo vuoi: il giorno e l'ora."],
      "No hay días disponibles para lo que encargaste. Escríbenos por WhatsApp.": ["There are no days available for what you ordered. Message us on WhatsApp.", "Não há dias disponíveis para o que você encomendou. Escreva pelo WhatsApp.", "Non ci sono giorni disponibili per quello che hai ordinato. Scrivici su WhatsApp."],
      "Resta al recibir": ["Balance on delivery", "Restante ao receber", "Saldo alla consegna"], "Abono": ["Deposit", "Sinal", "Acconto"],
      "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"], "Lo como en la panadería": ["I'll eat at the bakery", "Como na padaria", "Lo mangio al panificio"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: María González": ["E.g. Mary Smith", "Ex.: Maria Silva", "Es.: Maria Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: El pan bien tostadito, por favor": ["E.g. Well-toasted bread, please", "Ex.: O pão bem tostadinho, por favor", "Es.: Il pane ben tostato, per favore"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir comprando": ["Keep shopping", "Continuar comprando", "Continua a comprare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega pan, dulces o arma tu torta.": ["Add bread, sweets or build your cake.", "Adicione pães, doces ou monte seu bolo.", "Aggiungi pane, dolci o componi la tua torta."],
      "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Productos": ["Products", "Produtos", "Prodotti"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"], "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos un producto.": ["Add at least one product.", "Adicione pelo menos um produto.", "Aggiungi almeno un prodotto."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Si tienes una foto de referencia para tu torta, envíala en el chat.": ["If you have a reference photo for your cake, send it in the chat.", "Se tiver uma foto de referência para o seu bolo, envie no chat.", "Se hai una foto di riferimento per la torta, mandala in chat."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otra compra": ["Start another order", "Começar outra compra", "Inizia un altro ordine"], "Listo para otra compra": ["Ready for another order", "Pronto para outra compra", "Pronto per un altro ordine"],
      // Datos de muestra
      "Pan caliente y tortas para tus fiestas": ["Fresh bread and cakes for your parties", "Pão quentinho e bolos para suas festas", "Pane caldo e torte per le tue feste"], "Pan caliente todo el día": ["Hot bread all day", "Pão quentinho o dia todo", "Pane caldo tutto il giorno"],
      "Pan del día, dulces, postres y tortas por encargo. Arma tu pedido y envíalo por WhatsApp.": ["Today's bread, sweets, desserts and custom cakes. Build your order and send it on WhatsApp.", "Pão do dia, doces, sobremesas e bolos por encomenda. Monte seu pedido e envie pelo WhatsApp.", "Pane del giorno, dolci, dessert e torte su ordinazione. Componi l'ordine e invialo su WhatsApp."],
      "Pan del día": ["Today's bread", "Pão do dia", "Pane del giorno"], "Salados": ["Savory", "Salgados", "Salati"], "Dulces": ["Sweets", "Doces", "Dolci"], "Postres": ["Desserts", "Sobremesas", "Dessert"], "Café y bebidas": ["Coffee and drinks", "Café e bebidas", "Caffè e bevande"],
      "Pasapalos para fiestas": ["Party snacks", "Salgadinhos para festas", "Stuzzichini per feste"], "Para la fiesta": ["For the party", "Para a festa", "Per la festa"], "Combos de fiesta": ["Party combos", "Combos de festa", "Combo per feste"],
      "Sale caliente en cada hornada.": ["Fresh out of the oven with every batch.", "Sai quentinho a cada fornada.", "Esce caldo a ogni infornata."],
      "Por ciento o medio ciento, recién hechos para tu fiesta.": ["By the hundred or half hundred, freshly made for your party.", "Por cento ou meio cento, feitos na hora para a sua festa.", "A centinaia o mezze centinaia, appena fatti per la tua festa."],
      "Velitas, bengalas y cotillón para acompañar tu torta.": ["Candles, sparklers and party favors to go with your cake.", "Velinhas, velas faísca e lembrancinhas para acompanhar o bolo.", "Candeline, stelline e regalini per accompagnare la torta."],
      "Todo listo para tu celebración.": ["Everything ready for your celebration.", "Tudo pronto para a sua comemoração.", "Tutto pronto per la tua festa."],
      "Para una torta temática, envíanos una foto de referencia por WhatsApp.": ["For a themed cake, send us a reference photo on WhatsApp.", "Para um bolo temático, mande uma foto de referência pelo WhatsApp.", "Per una torta a tema, mandaci una foto di riferimento su WhatsApp."],
      "Pan canilla": ["Canilla bread", "Pão canilla", "Pane canilla"], "Pan campesino": ["Country bread", "Pão caseiro", "Pane casereccio"], "Pan de molde": ["Sandwich bread", "Pão de forma", "Pan carré"], "Pan integral": ["Whole wheat bread", "Pão integral", "Pane integrale"],
      "Pan sobado": ["Soft sweet rolls", "Pão doce", "Panini dolci"], "Pan de jamón": ["Ham bread", "Pão de presunto", "Pane al prosciutto"],
      "Cachito de jamón": ["Ham croissant", "Croissant de presunto", "Cornetto al prosciutto"], "Cachito de jamón y queso": ["Ham and cheese croissant", "Croissant de presunto e queijo", "Cornetto prosciutto e formaggio"],
      "Pastelito de queso": ["Cheese pastry", "Pastel de queijo", "Sfogliatina al formaggio"], "Empanada de carne mechada": ["Shredded beef empanada", "Empanada de carne desfiada", "Empanada di carne sfilacciata"], "Tequeños": ["Cheese sticks (tequeños)", "Tequeños de queijo", "Bastoncini al formaggio (tequeños)"],
      "Golfeado con queso": ["Golfeado (sweet roll) with cheese", "Golfeado com queijo", "Golfeado con formaggio"], "Dona glaseada": ["Glazed donut", "Donut com cobertura", "Ciambella glassata"], "Dona de chocolate": ["Chocolate donut", "Donut de chocolate", "Ciambella al cioccolato"],
      "Cupcake de vainilla": ["Vanilla cupcake", "Cupcake de baunilha", "Cupcake alla vaniglia"], "Milhojas": ["Mille-feuille", "Mil-folhas", "Millefoglie"], "Galletas de mantequilla": ["Butter cookies", "Biscoitos de manteiga", "Biscotti al burro"],
      "Torta tres leches": ["Tres leches cake", "Bolo três leites", "Torta tres leches"], "Quesillo": ["Flan (quesillo)", "Pudim (quesillo)", "Flan (quesillo)"], "Marquesa de chocolate": ["Chocolate icebox cake", "Pavê de chocolate", "Torta fredda al cioccolato"], "Torta de chocolate": ["Chocolate cake", "Bolo de chocolate", "Torta al cioccolato"],
      "Café": ["Coffee", "Café", "Caffè"], "Chocolate caliente": ["Hot chocolate", "Chocolate quente", "Cioccolata calda"], "Jugo natural": ["Fresh juice", "Suco natural", "Succo naturale"], "Malta": ["Malta (malt drink)", "Malta", "Malta"],
      "Tequeños de fiesta": ["Party cheese sticks", "Tequeños para festa", "Tequeños per feste"], "Mini pastelitos": ["Mini pastries", "Mini pastéis", "Mini sfogliatine"], "Mini cachitos": ["Mini ham croissants", "Mini croissants de presunto", "Mini cornetti al prosciutto"],
      "Mini empanadas": ["Mini empanadas", "Mini empanadas", "Mini empanadas"], "Dulces de fiesta": ["Party sweets", "Docinhos de festa", "Dolcetti per feste"], "Bandeja mixta de pasapalos": ["Mixed party snack tray", "Bandeja mista de salgadinhos", "Vassoio misto di stuzzichini"],
      "Velitas de cumpleaños": ["Birthday candles", "Velinhas de aniversário", "Candeline di compleanno"], "Vela de número": ["Number candle", "Vela de número", "Candelina numero"], "Bengalas": ["Sparklers", "Velas faísca", "Stelline"],
      "Gorritos de fiesta": ["Party hats", "Chapéus de festa", "Cappellini da festa"], "Bolsitas de cotillón": ["Party favor bags", "Sacolinhas de lembrancinhas", "Sacchetti regalo"], "Globos": ["Balloons", "Balões", "Palloncini"],
      "Combo fiesta para 20": ["Party combo for 20", "Combo festa para 20", "Combo festa per 20"], "Combo fiesta para 40": ["Party combo for 40", "Combo festa para 40", "Combo festa per 40"],
      "Crujiente por fuera y suave por dentro.": ["Crunchy outside, soft inside.", "Crocante por fora e macio por dentro.", "Croccante fuori e morbido dentro."], "De corteza gruesa, ideal para compartir.": ["Thick crust, perfect for sharing.", "Casca grossa, ideal para compartilhar.", "Crosta spessa, ideale da condividere."],
      "Rebanado, para sándwiches y tostadas.": ["Sliced, for sandwiches and toast.", "Fatiado, para sanduíches e torradas.", "A fette, per panini e toast."], "Con harina integral y semillas.": ["With whole wheat flour and seeds.", "Com farinha integral e sementes.", "Con farina integrale e semi."],
      "Suave y dulcito, para el desayuno.": ["Soft and sweet, for breakfast.", "Macio e docinho, para o café da manhã.", "Morbido e dolce, per la colazione."], "Con jamón, pasas y aceitunas. El de diciembre.": ["With ham, raisins and olives. The December classic.", "Com presunto, passas e azeitonas. O de dezembro.", "Con prosciutto, uvetta e olive. Quello di dicembre."],
      "Recién horneado, relleno de jamón.": ["Freshly baked, filled with ham.", "Recém-assado, recheado de presunto.", "Appena sfornato, ripieno di prosciutto."], "Con jamón y queso derretido.": ["With ham and melted cheese.", "Com presunto e queijo derretido.", "Con prosciutto e formaggio fuso."],
      "Hojaldre crujiente con queso blanco.": ["Crispy puff pastry with white cheese.", "Massa folhada crocante com queijo branco.", "Sfoglia croccante con formaggio bianco."], "De maíz, frita al momento.": ["Corn dough, fried to order.", "De milho, frita na hora.", "Di mais, fritta al momento."],
      "De queso blanco, con salsa de la casa.": ["White cheese, with our house sauce.", "De queijo branco, com o molho da casa.", "Di formaggio bianco, con la salsa della casa."], "Con papelón, anís y queso rallado.": ["With raw cane sugar, anise and grated cheese.", "Com rapadura, erva-doce e queijo ralado.", "Con zucchero di canna, anice e formaggio grattugiato."],
      "Esponjosa, con glaseado y chispas.": ["Fluffy, with glaze and sprinkles.", "Fofinho, com cobertura e confeitos.", "Soffice, con glassa e codette."], "Con frosting de crema y una cereza.": ["With cream frosting and a cherry.", "Com cobertura de creme e uma cereja.", "Con frosting alla crema e una ciliegia."],
      "Hojaldre con crema pastelera.": ["Puff pastry with pastry cream.", "Massa folhada com creme de confeiteiro.", "Sfoglia con crema pasticcera."], "Húmeda y fría, con merengue y canela.": ["Moist and cold, with meringue and cinnamon.", "Úmido e gelado, com merengue e canela.", "Umida e fredda, con meringa e cannella."],
      "Cremoso, bañado en caramelo.": ["Creamy, topped with caramel.", "Cremoso, coberto de caramelo.", "Cremoso, ricoperto di caramello."], "Galletas y crema de chocolate, bien fría.": ["Cookies and chocolate cream, served cold.", "Biscoitos e creme de chocolate, bem gelado.", "Biscotti e crema al cioccolato, ben fredda."],
      "Bizcocho de chocolate relleno de arequipe.": ["Chocolate sponge filled with dulce de leche.", "Massa de chocolate recheada de doce de leite.", "Pan di Spagna al cioccolato ripieno di dulce de leche."],
      "Negro, marrón o con leche: dinos cómo lo quieres.": ["Black, cortado or with milk: tell us how you like it.", "Preto, pingado ou com leite: diga como prefere.", "Nero, macchiato o con latte: dicci come lo vuoi."], "Naranja, parchita o fresa, según la temporada.": ["Orange, passion fruit or strawberry, depending on the season.", "Laranja, maracujá ou morango, conforme a estação.", "Arancia, maracuja o fragola, secondo la stagione."],
      "Mini tequeños de queso blanco, listos para freír o ya fritos.": ["Mini white-cheese sticks, ready to fry or already fried.", "Mini tequeños de queijo branco, prontos para fritar ou já fritos.", "Mini tequeños al formaggio bianco, da friggere o già fritti."],
      "Surtidos: queso, carne y pollo.": ["Assorted: cheese, beef and chicken.", "Sortidos: queijo, carne e frango.", "Assortiti: formaggio, carne e pollo."], "De jamón, recién horneados.": ["With ham, freshly baked.", "De presunto, recém-assados.", "Al prosciutto, appena sfornati."],
      "De carne, pollo y queso.": ["Beef, chicken and cheese.", "De carne, frango e queijo.", "Di carne, pollo e formaggio."], "Besitos de coco, suspiros y trufas.": ["Coconut kisses, meringues and truffles.", "Beijinhos de coco, suspiros e trufas.", "Baci al cocco, meringhe e tartufi."],
      "Tequeños, pastelitos, cachitos y empanaditas.": ["Cheese sticks, pastries, mini croissants and mini empanadas.", "Tequeños, pastéis, croissants e empanadinhas.", "Tequeños, sfogliatine, cornetti e mini empanadas."],
      "Del 0 al 9: dinos cuál en las notas del pedido.": ["From 0 to 9: tell us which one in the order notes.", "Do 0 ao 9: diga qual nas observações do pedido.", "Da 0 a 9: dicci quale nelle note dell'ordine."], "Chispitas para el momento de la torta.": ["Sparkles for the cake moment.", "Faíscas para a hora do bolo.", "Scintille per il momento della torta."],
      "Con chupetas, caramelos y pitos.": ["With lollipops, candies and whistles.", "Com pirulitos, balas e apitos.", "Con lecca-lecca, caramelle e fischietti."],
      "Torta de 1 kg, un ciento de tequeños, un ciento de pasapalos surtidos y velitas.": ["A 1 kg cake, 100 cheese sticks, 100 assorted party snacks and candles.", "Bolo de 1 kg, um cento de tequeños, um cento de salgadinhos sortidos e velinhas.", "Torta da 1 kg, cento tequeños, cento stuzzichini assortiti e candeline."],
      "Torta de 2 kg, dos cientos de tequeños, dos cientos de pasapalos surtidos y velitas.": ["A 2 kg cake, 200 cheese sticks, 200 assorted party snacks and candles.", "Bolo de 2 kg, dois centos de tequeños, dois centos de salgadinhos sortidos e velinhas.", "Torta da 2 kg, duecento tequeños, duecento stuzzichini assortiti e candeline."],
      "Unidad": ["Single", "Unidade", "Pezzo"], "Mediano": ["Medium", "Médio", "Medio"], "Grande": ["Large", "Grande", "Grande"], "Porción": ["Slice", "Fatia", "Fetta"], "Entero": ["Whole", "Inteiro", "Intero"],
      "Pequeño": ["Small", "Pequeno", "Piccolo"], "Taza": ["Cup", "Xícara", "Tazza"], "Vaso": ["Glass", "Copo", "Bicchiere"], "Botella": ["Bottle", "Garrafa", "Bottiglia"], "Combo": ["Combo", "Combo", "Combo"],
      "Vainilla": ["Vanilla", "Baunilha", "Vaniglia"], "Chocolate": ["Chocolate", "Chocolate", "Cioccolato"], "Naranja": ["Orange", "Laranja", "Arancia"], "Marmoleado": ["Marble", "Mármore", "Marmorizzato"], "Zanahoria": ["Carrot", "Cenoura", "Carote"],
      "Arequipe": ["Dulce de leche", "Doce de leite", "Dulce de leche"], "Crema pastelera": ["Pastry cream", "Creme de confeiteiro", "Crema pasticcera"], "Crema de mantequilla": ["Buttercream", "Creme de manteiga", "Crema al burro"], "Fresa": ["Strawberry", "Morango", "Fragola"], "Durazno": ["Peach", "Pêssego", "Pesca"],
      "Crema chantilly": ["Whipped cream", "Chantilly", "Panna montata"], "Merengue": ["Meringue", "Merengue", "Meringa"], "Buttercream de colores": ["Colored buttercream", "Buttercream colorido", "Buttercream colorata"], "Ganache de chocolate": ["Chocolate ganache", "Ganache de chocolate", "Ganache al cioccolato"], "Fondant": ["Fondant", "Pasta americana", "Pasta di zucchero"],
      "Fresas frescas": ["Fresh strawberries", "Morangos frescos", "Fragole fresche"], "Chispas de colores": ["Rainbow sprinkles", "Confeitos coloridos", "Codette colorate"], "Flores de azúcar": ["Sugar flowers", "Flores de açúcar", "Fiori di zucchero"],
      "Topper personalizado": ["Custom topper", "Topo de bolo personalizado", "Topper personalizzato"], "Foto comestible": ["Edible photo", "Foto comestível", "Foto commestibile"], "Velitas": ["Candles", "Velinhas", "Candeline"],
    };
    const otra = (s) => (EU.t ? EU.t(s) : s);
    const PAT = [
      [/^Salió a las (.+)$/, ["Out of the oven at $1", "Saiu às $1", "Sfornato alle $1"]],
      [/^Próxima hornada: (.+)$/, ["Next batch: $1", "Próxima fornada: $1", "Prossima infornata: $1"]],
      [/^Hornadas: (.+)$/, ["Batches: $1", "Fornadas: $1", "Infornate: $1"]],
      [/^(\d+) porciones$/, ["$1 servings", "$1 fatias", "$1 porzioni"]], [/^(\d+) pisos$/, ["$1 tiers", "$1 andares", "$1 piani"]],
      [/^De (\d+) a (\d+) porciones$/, ["$1 to $2 servings", "De $1 a $2 fatias", "Da $1 a $2 porzioni"]],
      [/^Desde (.+)$/, ["From $1", "A partir de $1", "Da $1"]],
      [/^Con (.+) de anticipación$/, (m) => ["Order " + otra(m[1]) + " ahead", "Com " + otra(m[1]) + " de antecedência", "Con " + otra(m[1]) + " di anticipo"][EU.idiomaCol]],
      [/^(\d+) días$/, ["$1 days", "$1 dias", "$1 giorni"]], [/^1 día$/, ["1 day", "1 dia", "1 giorno"]], [/^(\d+) horas$/, ["$1 hours", "$1 horas", "$1 ore"]], [/^1 hora$/, ["1 hour", "1 hora", "1 ora"]],
      [/^Abono del (\d+)% para apartar$/, ["$1% deposit to book", "Sinal de $1% para reservar", "Acconto del $1% per prenotare"]],
      [/^Abono para apartar \((\d+)%\)$/, ["Deposit to book ($1%)", "Sinal para reservar ($1%)", "Acconto per prenotare ($1%)"]],
      [/^Abono para apartar: (.+)$/, ["Deposit to book: $1", "Sinal para reservar: $1", "Acconto per prenotare: $1"]],
      [/^Encárgalo (.+) antes$/, (m) => ["Order " + otra(m[1]) + " ahead", "Encomende com " + otra(m[1]) + " de antecedência", "Ordinalo " + otra(m[1]) + " prima"][EU.idiomaCol]],
      [/^Por encargo · (.+)$/, (m) => ["Made to order · " + otra(m[1]), "Por encomenda · " + otra(m[1]), "Su ordinazione · " + otra(m[1])][EU.idiomaCol]],
      [/^Se encarga con (.+) de anticipación: eliges el día y la hora al enviar tu pedido\.$/, (m) => ["Order it " + otra(m[1]) + " ahead: you choose the day and time when you send your order.", "Encomende com " + otra(m[1]) + " de antecedência: você escolhe o dia e a hora ao enviar o pedido.", "Si ordina con " + otra(m[1]) + " di anticipo: scegli il giorno e l'ora quando invii l'ordine."][EU.idiomaCol]],
      [/^(?:Las (?:tortas|tartas) y lo que se encarga necesitan|Lo que se encarga necesita) (.+) de anticipación\.$/, (m) => ["Made-to-order items must be ordered " + otra(m[1]) + " ahead.","As encomendas precisam de " + otra(m[1]) + " de antecedência.", "Gli ordini su misura richiedono " + otra(m[1]) + " di anticipo."][EU.idiomaCol]],
      [/^(?:Torta|Tarta) de (.+)$/, ["$1 cake", "Bolo de $1", "Torta da $1"]], [/^(\d+) (?:tortas|tartas) de (.+)$/, ["$1 cakes of $2", "$1 bolos de $2", "$1 torte da $2"]],
      [/^(?:Torta|Tarta) (\S.*)$/, ["$1 cake", "Bolo $1", "Torta $1"]],
      [/^(\d+) (?:pasapalos|canapés|saladitos|bocaditos|pasabocas|bocadillos)$/, ["$1 party snacks", "$1 salgadinhos", "$1 stuzzichini"]],
      [/^(\d+) cientos?( y medio)?$/, (m) => {
        const n = Number(m[1]), col = EU.idiomaCol;
        const base = [["1 hundred", n + " hundred"], ["1 cento", n + " centos"], ["1 centinaio", n + " centinaia"]][col][n === 1 ? 0 : 1];
        return base + (m[2] ? [" and a half", " e meio", " e mezzo"][col] : "");
      }],
      [/^(\d+) por invitado$/, ["$1 per guest", "$1 por convidado", "$1 a invitato"]],
      [/^(\d+) unidades$/, ["$1 pieces", "$1 unidades", "$1 pezzi"]], [/^Bolsa de (\d+)$/, ["Bag of $1", "Saco com $1", "Busta da $1"]], [/^Caja de (\d+)$/, ["Box of $1", "Caixa com $1", "Scatola da $1"]],
      [/^Porción de (\d+)$/, ["Serving of $1", "Porção de $1", "Porzione da $1"]], [/^Paquete de (\d+)$/, ["Pack of $1", "Pacote com $1", "Confezione da $1"]], [/^(\d+) piezas$/, ["$1 pieces", "$1 peças", "$1 pezzi"]],
      [/^Te faltan (.+) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (.+)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^Para apartar tu encargo, envía el abono de (.+)\.$/, ["To book your order, send the deposit of $1.", "Para reservar sua encomenda, envie o sinal de $1.", "Per prenotare il tuo ordine, invia l'acconto di $1."]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|En tu pedido|Ver detalles|Pan caliente): (.+)$/, (m) => otra(m[1]) + ": " + m[2]],
      [/^Pan caliente\. (.+)$/, (m) => otra("Pan caliente") + ". " + otra(m[1])],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
