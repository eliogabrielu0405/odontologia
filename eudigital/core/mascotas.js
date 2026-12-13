/* Mascotas bailarinas: personajes dibujados en SVG con brazos, piernas y cara, y una lista de bailes.
   Todos comparten el mismo esqueleto (clases em-*), así que cualquier personaje puede hacer cualquier baile.
   Los bailes están en core/mascotas.css. Lienzo: 200 x 220. */
(function () {
  "use strict";
  const L = "#3a2412"; // línea de contorno

  const cara = (x, y, s = 1, { boca = true } = {}) => `<g transform="translate(${x} ${y}) scale(${s})">
<ellipse cx="-16" cy="0" rx="8" ry="10" fill="#fff" stroke="${L}" stroke-width="3"/><circle cx="-14" cy="2" r="4" fill="${L}"/>
<ellipse cx="16" cy="0" rx="8" ry="10" fill="#fff" stroke="${L}" stroke-width="3"/><circle cx="18" cy="2" r="4" fill="${L}"/>
${boca ? `<path d="M-14 18 Q0 32 14 18" stroke="${L}" stroke-width="4" fill="#9b1c1c" stroke-linecap="round"/>` : ""}
<circle cx="-29" cy="15" r="5" fill="#f08a7a" opacity=".7"/><circle cx="29" cy="15" r="5" fill="#f08a7a" opacity=".7"/></g>`;

  const brazo = (lado, x, y) => {
    const k = lado === "i" ? -1 : 1;
    return `<g class="em-brazo-${lado}" style="transform-origin:${x}px ${y}px"><path d="M${x} ${y} q${k * 24} -12 ${k * 34} -34" stroke="${L}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="${x + k * 35}" cy="${y - 37}" r="8" fill="#fff" stroke="${L}" stroke-width="3"/></g>`;
  };
  const pie = (lado, dx, y, zapato) => {
    const k = lado === "i" ? -1 : 1, x = 100 + k * dx;
    return `<g class="em-pie-${lado}" style="transform-origin:${x}px ${y}px"><path d="M${x} ${y} L${x + k * 8} 192" stroke="${L}" stroke-width="7" stroke-linecap="round"/><ellipse cx="${x + k * 12}" cy="196" rx="13" ry="7" fill="${zapato}"/></g>`;
  };
  const C = (extra) => `stroke="${L}" stroke-width="5" stroke-linejoin="round" ${extra || ""}`;

  /* Cada personaje: hombros [x, y] (el derecho es el espejo), cadera [separación, y], color del zapato y su dibujo. */
  const PERSONAJES = [
    { id: "arepa", nombre: "Arepa", hombro: [42, 96], cadera: [14, 150], zapato: "#D9472B", cuerpo: `
<ellipse cx="100" cy="100" rx="62" ry="58" fill="#F2B640" stroke="#B8732A" stroke-width="5"/><ellipse cx="100" cy="98" rx="52" ry="48" fill="#F7C65A"/>
<circle cx="66" cy="66" r="6" fill="#B8732A" opacity=".5"/><circle cx="136" cy="74" r="7" fill="#B8732A" opacity=".45"/><circle cx="128" cy="132" r="5" fill="#B8732A" opacity=".45"/><circle cx="70" cy="130" r="4" fill="#B8732A" opacity=".4"/>
${cara(100, 92)}` },
    { id: "pizza", nombre: "Pizza", hombro: [52, 70], cadera: [14, 150], zapato: "#d7262b", cuerpo: `
<path d="M30 40 L170 40 L100 178 Z" fill="#f7c948" ${C()}/>
<path d="M40 46 Q70 62 98 52 Q128 64 160 46 L150 66 Q126 80 100 70 Q74 82 50 66 Z" fill="#fbe08a" opacity=".9"/>
<path d="M22 26 Q100 6 178 26 Q184 42 170 44 L30 44 Q16 42 22 26Z" fill="#d98c3d" ${C()}/>
<circle cx="78" cy="124" r="10" fill="#c22a20"/><circle cx="122" cy="118" r="9" fill="#c22a20"/><circle cx="100" cy="150" r="7" fill="#c22a20"/>
${cara(100, 80)}` },
    { id: "hamburguesa", nombre: "Hamburguesa", hombro: [44, 104], cadera: [16, 150], zapato: "#d7262b", cuerpo: `
<rect x="42" y="122" width="116" height="34" rx="16" fill="#E8A04A" ${C()}/>
<rect x="36" y="104" width="128" height="24" rx="12" fill="#6B3A1E" ${C()}/>
<path d="M36 104 L164 104 L150 118 L132 106 L112 120 L92 106 L70 120 L52 106 Z" fill="#FFC83D" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
<path d="M34 100 q11 -12 22 0 q11 -12 22 0 q11 -12 22 0 q11 -12 22 0 q11 -12 22 0 q11 -12 22 0 l0 6 l-132 0 Z" fill="#5DBB46" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
<path d="M38 96 Q38 36 100 36 Q162 36 162 96 Z" fill="#E8A04A" ${C()}/>
<ellipse cx="70" cy="50" rx="5" ry="3" fill="#FFF3D0" transform="rotate(-25 70 50)"/><ellipse cx="100" cy="44" rx="5" ry="3" fill="#FFF3D0"/><ellipse cx="130" cy="50" rx="5" ry="3" fill="#FFF3D0" transform="rotate(25 130 50)"/>
${cara(100, 70, 0.9)}` },
    { id: "perro", nombre: "Perro caliente", hombro: [58, 100], cadera: [14, 152], zapato: "#2E6FD8", cuerpo: `
<rect x="54" y="42" width="92" height="120" rx="42" fill="#E9B25D" ${C()}/>
<rect x="74" y="26" width="52" height="146" rx="26" fill="#C4452D" ${C()}/>
<path d="M82 122 l12 8 l12 -8 l12 8 M82 140 l12 8 l12 -8 l12 8" stroke="#FFD23F" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
${cara(100, 72, 0.72)}` },
    { id: "papas", nombre: "Papas fritas", hombro: [58, 112], cadera: [15, 154], zapato: "#FFC83D", cuerpo: `
<g fill="#FFD23F" stroke="${L}" stroke-width="4" stroke-linejoin="round"><rect x="62" y="40" width="14" height="70" rx="3" transform="rotate(-10 69 75)"/><rect x="80" y="28" width="14" height="80" rx="3" transform="rotate(-3 87 68)"/><rect x="97" y="34" width="14" height="76" rx="3" transform="rotate(4 104 72)"/><rect x="114" y="26" width="14" height="84" rx="3" transform="rotate(8 121 68)"/><rect x="128" y="44" width="14" height="66" rx="3" transform="rotate(14 135 77)"/></g>
<path d="M52 92 Q100 108 148 92 L138 162 L62 162 Z" fill="#D7262B" ${C()}/>
<path d="M70 150 L130 150" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
${cara(100, 118, 0.8)}` },
    { id: "refresco", nombre: "Refresco", hombro: [64, 100], cadera: [14, 154], zapato: "#1E63C8", cuerpo: `
<path d="M112 52 L128 12" stroke="#E23B3B" stroke-width="8" stroke-linecap="round"/><path d="M112 52 L128 12" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 8"/>
<path d="M58 60 L142 60 L132 162 L68 162 Z" fill="#E23B3B" ${C()}/>
<path d="M61 92 q13 -10 26 0 t26 0 t26 0 L137 110 q-12 10 -24 0 t-24 0 t-26 0 Z" fill="#fff" opacity=".85"/>
<rect x="52" y="48" width="96" height="14" rx="6" fill="#fff" ${C()}/>
${cara(100, 128, 0.78)}` },
    { id: "sushi", nombre: "Roll de sushi", hombro: [44, 100], cadera: [14, 152], zapato: "#E23B3B", cuerpo: `
<circle cx="100" cy="100" r="60" fill="#1F2D2B" ${C()}/><circle cx="100" cy="100" r="49" fill="#fff"/>
<rect x="80" y="56" width="22" height="16" rx="5" fill="#FF8A5B"/><circle cx="114" cy="64" r="9" fill="#7BC96F"/><circle cx="96" cy="76" r="5" fill="#FFD23F"/>
${cara(100, 104, 0.9)}` },
    { id: "nigiri", nombre: "Nigiri", hombro: [46, 122], cadera: [16, 152], zapato: "#1F2D2B", cuerpo: `
<rect x="42" y="92" width="116" height="66" rx="30" fill="#fff" ${C()}/>
<path d="M36 100 Q36 52 100 52 Q164 52 164 100 Q164 114 150 108 Q100 92 50 108 Q36 114 36 100 Z" fill="#FF8A5B" ${C()}/>
<path d="M64 62 L56 100 M92 54 L88 94 M120 55 L124 95 M146 66 L152 102" stroke="#FFD0B8" stroke-width="5" stroke-linecap="round"/>
${cara(100, 126, 0.74)}` },
    { id: "taco", nombre: "Taco", hombro: [44, 126], cadera: [16, 152], zapato: "#2FA36B", cuerpo: `
<g stroke="${L}" stroke-width="4"><circle cx="58" cy="100" r="16" fill="#5DBB46"/><circle cx="82" cy="78" r="17" fill="#5DBB46"/><circle cx="112" cy="74" r="17" fill="#5DBB46"/><circle cx="140" cy="94" r="16" fill="#5DBB46"/><circle cx="98" cy="70" r="9" fill="#E23B3B"/><circle cx="128" cy="80" r="8" fill="#E23B3B"/><circle cx="68" cy="86" r="8" fill="#FFD23F"/></g>
<path d="M34 156 A66 66 0 0 1 166 156 Z" fill="#F0C05A" ${C()}/>
<circle cx="60" cy="130" r="3" fill="#B8732A" opacity=".5"/><circle cx="142" cy="136" r="3" fill="#B8732A" opacity=".5"/>
${cara(100, 124, 0.8)}` },
    { id: "empanada", nombre: "Empanada", hombro: [44, 122], cadera: [16, 150], zapato: "#8A4B22", cuerpo: `
<path d="M30 150 A70 70 0 0 1 170 150 Q100 162 30 150 Z" fill="#E9A63F" ${C()}/>
<path d="M36 132 q2 -9 9 -12 M44 112 q4 -8 11 -10 M58 96 q6 -7 13 -7 M76 86 q7 -4 14 -2 M98 82 q7 -2 13 2 M120 86 q7 0 12 6 M138 98 q7 3 9 10 M152 116 q5 5 5 12" stroke="#B8732A" stroke-width="5" fill="none" stroke-linecap="round"/>
${cara(100, 124, 0.8)}` },
    { id: "tequeno", nombre: "Tequeño", hombro: [70, 98], cadera: [12, 156], zapato: "#D9472B", cuerpo: `
<rect x="68" y="24" width="64" height="144" rx="30" fill="#EDBE68" ${C()}/>
<path d="M70 132 L130 110 M70 152 L130 130 M82 166 L130 150 M70 50 L112 28 M70 112 L88 105 M118 96 L130 91" stroke="#B8732A" stroke-width="5" stroke-linecap="round" opacity=".75"/>
<path d="M92 24 q8 -12 16 0" fill="#FFF3D0" stroke="${L}" stroke-width="4"/>
${cara(100, 72, 0.74)}` },
    { id: "dona", nombre: "Dona", hombro: [44, 100], cadera: [14, 152], zapato: "#7A3FD1", cuerpo: `
<path fill-rule="evenodd" d="M100 40 a60 60 0 1 0 0.1 0 Z M100 98 a13 13 0 1 1 -0.1 0 Z" fill="#E9B25D" ${C()}/>
<path fill-rule="evenodd" d="M100 48 q20 -2 36 12 q16 16 15 38 q-1 10 -9 12 q-6 2 -8 12 q-4 12 -16 16 q-10 4 -18 0 q-8 -4 -16 0 q-12 2 -22 -8 q-14 -14 -13 -34 q1 -22 17 -36 q14 -12 34 -12 Z M100 96 a15 15 0 1 1 -0.1 0 Z" fill="#FF8FC0"/>
<g stroke-width="5" stroke-linecap="round"><path d="M70 66 l6 6" stroke="#fff"/><path d="M128 62 l-6 6" stroke="#5BC0DE"/><path d="M142 92 l-8 2" stroke="#FFD23F"/><path d="M58 96 l8 -2" stroke="#7BC96F"/><path d="M100 54 l0 8" stroke="#FFD23F"/><path d="M76 132 l6 -6" stroke="#5BC0DE"/><path d="M124 136 l-6 -6" stroke="#fff"/></g>
${cara(100, 80, 0.8, { boca: false })}` },
    { id: "helado", nombre: "Helado", hombro: [60, 92], cadera: [10, 156], zapato: "#5BC0DE", cuerpo: `
<path d="M66 106 L134 106 L100 180 Z" fill="#E0A050" ${C()}/>
<path d="M78 112 L112 152 M96 108 L122 138 M122 112 L88 152 M104 108 L78 138" stroke="#B8732A" stroke-width="3" opacity=".7"/>
<path d="M52 104 Q40 30 100 28 Q160 30 148 104 q-8 12 -16 0 q-8 12 -16 0 q-8 12 -16 0 q-8 12 -16 0 q-8 12 -16 0 q-8 12 -16 0 Z" fill="#FF9EC0" ${C()}/>
<circle cx="100" cy="26" r="9" fill="#E23B3B" stroke="${L}" stroke-width="4"/>
${cara(100, 68, 0.9)}` },
    { id: "cupcake", nombre: "Cupcake", hombro: [60, 104], cadera: [14, 156], zapato: "#E8395B", cuerpo: `
<path d="M58 108 L142 108 L130 164 L70 164 Z" fill="#5BC0DE" ${C()}/>
<path d="M76 112 L80 160 M92 112 L94 160 M108 112 L106 160 M124 112 L120 160" stroke="#2C8FB0" stroke-width="4" stroke-linecap="round"/>
<path d="M50 108 Q34 86 58 76 Q52 50 82 50 Q90 28 114 44 Q142 36 144 66 Q170 76 150 108 Z" fill="#FFF3D0" ${C()}/>
<circle cx="100" cy="30" r="10" fill="#E23B3B" stroke="${L}" stroke-width="4"/>
<g stroke-width="5" stroke-linecap="round"><path d="M64 88 l6 5" stroke="#FF8FC0"/><path d="M138 86 l-6 5" stroke="#7BC96F"/><path d="M118 52 l4 6" stroke="#FFD23F"/></g>
${cara(100, 78, 0.8)}` },
    { id: "cafe", nombre: "Café", hombro: [56, 106], cadera: [14, 156], zapato: "#6B3A1E", cuerpo: `
<path d="M84 44 q-8 -10 0 -18 q8 -8 0 -18 M108 44 q-8 -10 0 -18 q8 -8 0 -18" stroke="#B9A89A" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M142 84 q30 0 28 26 q-2 24 -32 24" fill="none" stroke="${L}" stroke-width="14" stroke-linecap="round"/><path d="M142 84 q30 0 28 26 q-2 24 -32 24" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
<path d="M50 62 L146 62 L138 148 Q136 164 120 164 L76 164 Q60 164 58 148 Z" fill="#fff" ${C()}/>
<ellipse cx="98" cy="64" rx="46" ry="9" fill="#6B3A1E" stroke="${L}" stroke-width="4"/>
${cara(98, 112, 0.84)}` },
    { id: "bolsa", nombre: "Bolsa de compras", hombro: [50, 104], cadera: [16, 156], zapato: "#C2185B", cuerpo: `
<path d="M76 70 Q76 30 100 30 Q124 30 124 70" fill="none" stroke="${L}" stroke-width="7" stroke-linecap="round"/>
<path d="M48 66 L152 66 L160 164 L40 164 Z" fill="#F6A5C0" ${C()}/>
<path d="M48 66 L152 66 L154 86 L46 86 Z" fill="#EE7FA6" opacity=".9"/><circle cx="76" cy="76" r="4" fill="${L}"/><circle cx="124" cy="76" r="4" fill="${L}"/>
${cara(100, 118, 0.9)}` },
    { id: "vestido", nombre: "Vestido", hombro: [72, 62], cadera: [14, 158], zapato: "#C2185B", cuerpo: `
<path d="M76 30 L88 30 Q100 46 112 30 L124 30 L128 82 L162 164 L38 164 L72 82 Z" fill="#B56BE0" ${C()}/>
<path d="M72 82 L128 82" stroke="#FFD23F" stroke-width="8" stroke-linecap="round"/>
<path d="M60 150 q10 -8 20 0 t20 0 t20 0 t20 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
${cara(100, 114, 0.8)}` },
    { id: "corazon", nombre: "Corazón", hombro: [46, 92], cadera: [10, 154], zapato: "#8E1230", cuerpo: `
<path d="M100 170 C34 124 22 78 50 52 C74 32 96 46 100 66 C104 46 126 32 150 52 C178 78 166 124 100 170 Z" fill="#E8395B" ${C()}/>
<path d="M56 70 q6 -12 20 -12" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".6"/>
${cara(100, 98, 0.9)}` },
    { id: "estrella", nombre: "Estrella", hombro: [58, 92], cadera: [20, 146], zapato: "#E8395B", cuerpo: `
<path d="M100 22 L120 74 L176 78 L132 112 L147 166 L100 136 L53 166 L68 112 L24 78 L80 74 Z" fill="#FFC83D" ${C()}/>
${cara(100, 100, 0.8)}` },
    /* Para las plantillas que no tenían la suya (cada una las sugiere primero en el panel con P.mascotas) */
    { id: "botella", nombre: "Botella", hombro: [66, 104], cadera: [14, 158], zapato: "#7A1E3A", cuerpo: `
<rect x="86" y="14" width="28" height="14" rx="4" fill="#C9A227" ${C()}/>
<path d="M88 26 L112 26 L112 56 Q138 66 138 92 L138 156 Q138 166 128 166 L72 166 Q62 166 62 156 L62 92 Q62 66 88 56 Z" fill="#2F7D4A" ${C()}/>
<path d="M76 76 q-6 10 -6 26" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".45"/>
<rect x="68" y="100" width="64" height="50" rx="8" fill="#F6EBD2" stroke="${L}" stroke-width="4"/>
${cara(100, 118, 0.62)}` },
    { id: "pastilla", nombre: "Pastilla", hombro: [64, 102], cadera: [14, 156], zapato: "#1E63C8", cuerpo: `
<path d="M62 98 L62 70 Q62 30 100 30 Q138 30 138 70 L138 98 Z" fill="#E23B3B" ${C()}/>
<path d="M62 98 L138 98 L138 128 Q138 168 100 168 Q62 168 62 128 Z" fill="#fff" ${C()}/>
<path d="M76 50 q8 -10 20 -10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>
${cara(100, 100, 0.7)}` },
    { id: "muela", nombre: "Muela", hombro: [56, 92], cadera: [18, 150], zapato: "#3BA7D9", cuerpo: `
<path d="M54 62 Q52 28 82 30 Q100 40 118 30 Q148 28 146 62 Q146 108 132 140 Q124 160 116 140 L110 120 Q100 110 90 120 L84 140 Q76 160 68 140 Q54 108 54 62 Z" fill="#fff" ${C()}/>
<path d="M68 46 q6 -8 16 -8" stroke="#BFE6F7" stroke-width="6" fill="none" stroke-linecap="round"/>
<path d="M150 34 l6 -10 l6 10 l-6 10 Z M160 56 l3 -5 l3 5 l-3 5 Z" fill="#FFD23F"/>
${cara(100, 76, 0.8)}` },
    { id: "poste", nombre: "Poste de barbero", hombro: [70, 100], cadera: [12, 158], zapato: "#1F3A6E", cuerpo: `
<rect x="70" y="40" width="60" height="122" rx="10" fill="#fff" ${C()}/>
<g opacity=".95"><path d="M70 64 L130 44 L130 58 L70 78 Z" fill="#D7262B"/><path d="M70 92 L130 72 L130 86 L70 106 Z" fill="#1E63C8"/><path d="M70 120 L130 100 L130 114 L70 134 Z" fill="#D7262B"/><path d="M70 148 L130 128 L130 142 L70 162 Z" fill="#1E63C8"/></g>
<rect x="70" y="40" width="60" height="122" rx="10" fill="none" ${C()}/>
<rect x="62" y="24" width="76" height="18" rx="9" fill="#B9C2CC" ${C()}/><circle cx="100" cy="18" r="8" fill="#B9C2CC" stroke="${L}" stroke-width="4"/>
<rect x="76" y="84" width="48" height="44" rx="10" fill="#fff" stroke="${L}" stroke-width="3"/>
${cara(100, 100, 0.56)}` },
    { id: "lavadora", nombre: "Lavadora", hombro: [52, 110], cadera: [18, 158], zapato: "#1E63C8", cuerpo: `
<rect x="48" y="30" width="104" height="134" rx="14" fill="#F4F7FA" ${C()}/>
<path d="M48 58 L152 58" stroke="${L}" stroke-width="4"/>
<rect x="60" y="40" width="34" height="10" rx="5" fill="#9FB3C8"/><circle cx="122" cy="45" r="6" fill="#3BA7D9" stroke="${L}" stroke-width="3"/><circle cx="140" cy="45" r="6" fill="#7BC96F" stroke="${L}" stroke-width="3"/>
<circle cx="100" cy="110" r="40" fill="#B9C2CC" ${C()}/><circle cx="100" cy="110" r="31" fill="#9ED8F5"/>
<path d="M70 118 q15 -10 30 0 t30 0 L130 128 Q118 140 100 141 Q82 140 70 128 Z" fill="#5BB8E8" opacity=".8"/>
${cara(100, 104, 0.6)}` },
    { id: "cesta", nombre: "Cesta de mercado", hombro: [48, 108], cadera: [16, 158], zapato: "#2FA36B", cuerpo: `
<path d="M62 92 Q62 34 100 34 Q138 34 138 92" fill="none" stroke="${L}" stroke-width="7" stroke-linecap="round"/>
<rect x="56" y="58" width="22" height="46" rx="10" fill="#E9B25D" ${C()} transform="rotate(-18 67 81)"/>
<g stroke="${L}" stroke-width="4"><circle cx="128" cy="78" r="15" fill="#E23B3B"/><path d="M128 63 q4 -8 12 -8" fill="none"/><ellipse cx="102" cy="72" rx="9" ry="14" fill="#7BC96F"/></g>
<path d="M38 88 L162 88 L148 164 L52 164 Z" fill="#D9A15A" ${C()}/>
<path d="M46 108 L154 108 M50 128 L150 128 M53 148 L147 148" stroke="#B5793A" stroke-width="4"/>
<rect x="64" y="100" width="72" height="48" rx="10" fill="#F6E2BF" stroke="${L}" stroke-width="3"/>
${cara(100, 118, 0.62)}` },
    { id: "pan", nombre: "Pan", hombro: [46, 110], cadera: [18, 158], zapato: "#8A4B22", cuerpo: `
<path d="M42 162 L42 100 Q30 92 34 74 Q42 46 100 44 Q158 46 166 74 Q170 92 158 100 L158 162 Z" fill="#D9934A" ${C()}/>
<path d="M50 96 Q46 80 54 70 Q72 54 100 54 Q128 54 146 70 Q154 80 150 96" fill="none" stroke="#B5712E" stroke-width="5" stroke-linecap="round"/>
<path d="M74 60 l-8 10 M100 56 l0 12 M126 60 l8 10" stroke="#F3C98B" stroke-width="5" stroke-linecap="round"/>
${cara(100, 122, 0.84)}` },
    { id: "llanta", nombre: "Llanta", hombro: [44, 100], cadera: [16, 156], zapato: "#E8A21C", cuerpo: `
<circle cx="100" cy="100" r="62" fill="#2B2B2E" ${C()}/>
<g stroke="#4A4A50" stroke-width="6" stroke-linecap="round"><path d="M100 42 l0 10 M100 148 l0 10 M42 100 l10 0 M148 100 l10 0 M59 59 l7 7 M134 134 l7 7 M141 59 l-7 7 M66 134 l-7 7"/></g>
<circle cx="100" cy="100" r="42" fill="#C9CED6" stroke="${L}" stroke-width="4"/><circle cx="100" cy="100" r="34" fill="#E6E9EE"/>
${cara(100, 98, 0.7)}` },
    { id: "casco", nombre: "Casco", hombro: [44, 116], cadera: [16, 156], zapato: "#1F1F22", cuerpo: `
<path d="M40 138 Q34 42 104 38 Q168 40 164 118 L164 138 Q164 156 146 156 L58 156 Q40 156 40 138 Z" fill="#E23B3B" ${C()}/>
<path d="M58 54 Q86 36 122 42" stroke="#fff" stroke-width="10" fill="none" stroke-linecap="round" opacity=".85"/>
<rect x="58" y="76" width="96" height="50" rx="22" fill="#1F3A6E" ${C()}/>
<path d="M70 84 q12 -4 24 -2" stroke="#9ED8F5" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
${cara(106, 96, 0.66, { boca: false })}
<path d="M90 140 q16 8 32 0" stroke="${L}" stroke-width="4" fill="none" stroke-linecap="round"/>` },
    { id: "celular", nombre: "Celular", hombro: [62, 100], cadera: [14, 160], zapato: "#1E63C8", cuerpo: `
<rect x="60" y="22" width="80" height="146" rx="16" fill="#23262E" ${C()}/>
<rect x="68" y="38" width="64" height="112" rx="6" fill="#8FD3F5"/>
<rect x="88" y="28" width="24" height="5" rx="2.5" fill="#4A4F5A"/><circle cx="100" cy="159" r="4" fill="#4A4F5A"/>
<path d="M72 134 L128 134" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
${cara(100, 88, 0.66)}` },
    { id: "caja", nombre: "Caja", hombro: [48, 112], cadera: [18, 158], zapato: "#C2185B", cuerpo: `
<path d="M44 74 L22 54 L70 54 L80 74 Z M156 74 L178 54 L130 54 L120 74 Z" fill="#E6B877" ${C()}/>
<rect x="44" y="74" width="112" height="90" rx="6" fill="#D9A15A" ${C()}/>
<path d="M88 74 L88 98 L112 98 L112 74" fill="#F2D6A2" stroke="${L}" stroke-width="3"/>
<path d="M62 150 L82 150 M62 140 L74 140" stroke="#9A6A32" stroke-width="4" stroke-linecap="round"/>
${cara(100, 122, 0.74)}` },
    { id: "mazorca", nombre: "Mazorca", hombro: [64, 100], cadera: [14, 158], zapato: "#2E7D32", cuerpo: `
<ellipse cx="100" cy="94" rx="36" ry="70" fill="#FFC83D" ${C()}/>
<g fill="#F2A900" opacity=".75"><circle cx="86" cy="44" r="5"/><circle cx="100" cy="40" r="5"/><circle cx="114" cy="44" r="5"/><circle cx="80" cy="60" r="5"/><circle cx="120" cy="60" r="5"/><circle cx="76" cy="78" r="5"/><circle cx="124" cy="78" r="5"/><circle cx="74" cy="132" r="5"/><circle cx="126" cy="132" r="5"/><circle cx="86" cy="146" r="5"/><circle cx="114" cy="146" r="5"/></g>
<path d="M100 170 Q52 150 46 90 Q62 124 96 138 Z" fill="#6DBE45" ${C()}/>
<path d="M100 170 Q148 150 154 90 Q138 124 104 138 Z" fill="#4FA33A" ${C()}/>
${cara(100, 96, 0.68)}` },
    { id: "labial", nombre: "Labial", hombro: [66, 116], cadera: [14, 160], zapato: "#C2185B", cuerpo: `
<path d="M76 98 L76 52 Q76 34 100 26 Q124 22 124 40 L124 98 Z" fill="#D81B60" ${C()}/>
<path d="M86 56 q2 -14 14 -20" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".5"/>
<rect x="70" y="92" width="60" height="16" rx="4" fill="#E0B44C" ${C()}/>
<rect x="64" y="106" width="72" height="62" rx="10" fill="#23262E" ${C()}/>
<rect x="72" y="114" width="56" height="44" rx="8" fill="#F8E1EA"/>
${cara(100, 128, 0.6)}` },
    { id: "esmalte", nombre: "Esmalte de uñas", hombro: [56, 122], cadera: [16, 160], zapato: "#7A3FD1", cuerpo: `
<rect x="82" y="20" width="36" height="66" rx="8" fill="#23262E" ${C()}/>
<path d="M90 30 L90 74" stroke="#4A4F5A" stroke-width="4" stroke-linecap="round"/>
<rect x="76" y="82" width="48" height="12" rx="4" fill="#23262E" ${C()}/>
<rect x="52" y="92" width="96" height="76" rx="18" fill="#FF6FA8" ${C()}/>
<path d="M64 104 q4 -6 12 -6" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>
${cara(100, 128, 0.72)}` },
    { id: "espejo", nombre: "Espejo de mano", hombro: [48, 92], cadera: [14, 158], zapato: "#B56BE0", cuerpo: `
<rect x="90" y="134" width="20" height="34" rx="8" fill="#E0B44C" ${C()}/>
<ellipse cx="100" cy="86" rx="56" ry="60" fill="#E0B44C" ${C()}/>
<ellipse cx="100" cy="86" rx="44" ry="48" fill="#CDEBF7" stroke="${L}" stroke-width="3"/>
<path d="M72 60 q8 -10 20 -12 M70 76 l10 -10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
<circle cx="100" cy="24" r="6" fill="#FF6FA8" stroke="${L}" stroke-width="3"/>
${cara(100, 92, 0.76)}` },
    { id: "olla", nombre: "Olla", hombro: [50, 108], cadera: [18, 158], zapato: "#D7262B", cuerpo: `
<path d="M78 34 q-8 -10 0 -18 M100 30 q-8 -10 0 -18 M122 34 q-8 -10 0 -18" stroke="#B9A89A" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M50 70 Q100 34 150 70 Z" fill="#9FB3C8" ${C()}/><circle cx="100" cy="46" r="8" fill="#23262E" stroke="${L}" stroke-width="4"/>
<rect x="36" y="82" width="20" height="12" rx="6" fill="#23262E" ${C()}/><rect x="144" y="82" width="20" height="12" rx="6" fill="#23262E" ${C()}/>
<path d="M48 70 L152 70 L148 150 Q146 164 130 164 L70 164 Q54 164 52 150 Z" fill="#C9CED6" ${C()}/>
<path d="M52 80 L148 80" stroke="#9FB3C8" stroke-width="5"/>
${cara(100, 118, 0.84)}` },
  ];

  const BAILES = [
    { id: "meneo", nombre: "Meneo clásico" },
    { id: "brincos", nombre: "Brincos" },
    { id: "twist", nombre: "Twist" },
    { id: "salsa", nombre: "Salsa de lado a lado" },
    { id: "ola", nombre: "La ola" },
    { id: "giro", nombre: "Vueltas" },
    { id: "robot", nombre: "Robot" },
    { id: "rock", nombre: "Rockero" },
    { id: "tembleque", nombre: "Tembleque" },
    { id: "tranquilo", nombre: "Tranquilo" },
  ];

  const porId = Object.fromEntries(PERSONAJES.map((p) => [p.id, p]));

  // Lo de adentro del <svg> (para plantillas que ya tienen su propio <svg data-eu-mascota>)
  function interior(id) {
    const p = porId[id];
    if (!p) return "";
    const [hx, hy] = p.hombro, [dx, cy] = p.cadera;
    return `<g class="em-salto"><g class="em-todo">${pie("i", dx, cy, p.zapato)}${pie("d", dx, cy, p.zapato)}<g class="em-cuerpo">${brazo("i", hx, hy)}${brazo("d", 200 - hx, hy)}${p.cuerpo}</g></g></g>`;
  }
  const svg = (id) => (porId[id] ? `<svg viewBox="0 0 200 220" aria-hidden="true" focusable="false">${interior(id)}</svg>` : "");

  window.EU_MASCOTAS = { personajes: PERSONAJES.map(({ id, nombre }) => ({ id, nombre })), bailes: BAILES, existe: (id) => !!porId[id], hayBaile: (id) => BAILES.some((b) => b.id === id), interior, svg };
})();
