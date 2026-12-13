/* Plantilla Farmacia: la cruz verde de luces (encendida si abre, apagada si cierra, parpadeando de turno),
   la tienda por departamentos (medicinas, cabello, maquillaje, snacks, mascotas…: cada uno con su página,
   que se puede compartir como …/mi-farmacia#mascotas), los más vendidos, las ofertas de la semana, los
   carteles de promoción (con descuento automático en los productos que promocionan), buscador por nombre,
   componente o síntoma, productos dibujados con su presentación y laboratorio, sellos de genérico, récipe y
   controlado, ficha con las opciones del mismo componente, «¿Tienes un récipe?», servicios, farmacéutico
   responsable y pedido por WhatsApp.
   Las reglas de los productos con récipe: el cliente los pide y manda la foto del récipe (muestra el
   original al recibir). Si el dueño lo apaga, o el negocio está en España o Estados Unidos (allí la ley
   no deja venderlos a distancia), dicen «Consultar». Los controlados nunca se piden por la página. Ni los
   unos ni los otros salen en los más vendidos, en las ofertas ni con el descuento de los carteles.
   Si el dueño borra todos los departamentos, la página muestra las categorías una debajo de otra. */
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
  // En pesos (Chile, Colombia, Argentina) los precios van sin decimales
  const redondearPais = (n) => (EU.pais && EU.pais.decimales === 0 ? Math.round(Number(n) || 0) : redondear(n));
  const limpiar = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);
  const normalizar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const LINEA = "----------------------------------------";

  // Los textos de esta plantilla van primero: «récipe» pasa a «receta» fuera de Venezuela y la traducción
  // del texto cambiado se arma a partir de la del original
  textosPropios();
  const pais = (t) => {
    const x = K.textoDelPais(t, EU.pais);
    if (x !== t && EU.idiomaComo) EU.idiomaComo(t, x, (s) => K.textoDelPais(s, EU.pais));
    return x;
  };
  // Lo que escribe el dueño: solo cambia «récipe» y la cédula; sus montos quedan como él los escribió
  const paisDueno = (t) => {
    const x = K.textoDelPais(t, EU.pais, { sinDinero: true });
    if (x !== t && EU.idiomaComo) EU.idiomaComo(t, x, (s) => K.textoDelPais(s, EU.pais, { sinDinero: true }));
    return x;
  };

  /* ───────── Dibujos de los productos (cuando no tienen foto) ───────── */
  const DIB = new Map((P.dibujos || []).map((d) => [d[0], d]));
  const B = 'stroke="#000" stroke-opacity=".16" stroke-width="1.5"';
  const sombra = (d, o) => `<path d="${d}" fill="#000" opacity="${o || ".12"}"/>`;
  const luz = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.min(w, h) / 2}" fill="#fff" opacity=".38"/>`;
  const GRIS = "#9AA6B2";
  const FORMAS = {
    caja: (a, b, k) => `<path d="M12 40l14-9h62l-14 9z" fill="${a}" ${B}/><path d="M12 40l14-9h62l-14 9z" fill="#000" opacity=".05"/>
      <rect x="12" y="40" width="62" height="46" fill="${a}" ${B}/><path d="M74 40l14-9v46l-14 9z" fill="${b}" ${B}/>${sombra("M74 40l14-9v46l-14 9z", ".2")}
      <path d="M12 70q30-12 62-2v18H12z" fill="${b}"/><path d="M12 70q30-12 62-2v4q-31-9-62 2z" fill="${k}"/>
      <rect x="19" y="47" width="30" height="5.5" rx="2.75" fill="${b}"/><rect x="19" y="56" width="20" height="3.4" rx="1.7" fill="${GRIS}"/>
      <g transform="rotate(-35 62 54)"><rect x="54" y="50" width="16" height="8" rx="4" fill="${k}"/><path d="M62 50h4a4 4 0 0 1 0 8h-4z" fill="${b}"/></g>`,
    blister: (a, b, k) => {
      let s = `<g transform="rotate(-12 50 52)"><rect x="20" y="12" width="60" height="80" rx="7" fill="${a}"/><rect x="24" y="16" width="52" height="72" rx="5" fill="#fff" opacity=".22"/>`;
      for (let f = 0; f < 4; f++) for (let col = 0; col < 2; col++) {
        const x = 37 + col * 26, y = 26 + f * 18;
        s += `<rect x="${x - 10}" y="${y - 6.5}" width="20" height="13" rx="6.5" fill="#fff" opacity=".6"/>
          <path d="M${x} ${y - 4.5}h-4a4.5 4.5 0 0 0 0 9h4z" fill="${b}" stroke="#000" stroke-opacity=".14"/><path d="M${x} ${y - 4.5}h4a4.5 4.5 0 0 1 0 9h-4z" fill="${k}" stroke="#000" stroke-opacity=".14"/>`;
      }
      return s + `<rect x="20" y="12" width="60" height="80" rx="7" fill="none" ${B}/></g>`;
    },
    jarabe: (a, b, k) => `<rect x="39" y="9" width="22" height="15" rx="3" fill="${k}" ${B}/><path d="M40 15h20M40 19h20" stroke="#000" stroke-opacity=".15"/>
      <path d="M41 24h18v5q13 5 13 17v37q0 7-7 7H35q-7 0-7-7V46q0-12 13-17z" fill="${a}" ${B}/>
      <rect x="28" y="50" width="44" height="28" fill="${b}"/><rect x="34" y="56" width="24" height="4.5" rx="2.25" fill="${k}"/><rect x="34" y="65" width="17" height="3.4" rx="1.7" fill="${GRIS}"/>
      ${sombra("M59 29q13 5 13 17v37q0 7-7 7h-6z")}${luz(32, 34, 4, 48)}`,
    gotero: (a, b, k) => `<path d="M46 6h8l1.5 16h-11z" fill="${k}" ${B}/><rect x="38" y="21" width="24" height="13" rx="3" fill="${b}" ${B}/>
      <path d="M37 34h26q5 0 5 5v44q0 7-7 7H39q-7 0-7-7V39q0-5 5-5z" fill="${a}" ${B}/>
      <rect x="32" y="50" width="36" height="24" fill="${b}"/><path d="M50 54q6 7 6 10.5a6 6 0 0 1-12 0q0-3.5 6-10.5z" fill="${a}"/>
      ${sombra("M58 34h5q5 0 5 5v44q0 7-7 7h-3z")}`,
    frasco: (a, b, k) => `<rect x="31" y="15" width="38" height="15" rx="3" fill="${k}" ${B}/><path d="M35 19v8M40 19v8M45 19v8M50 19v8M55 19v8M60 19v8M65 19v8" stroke="#000" stroke-opacity=".1" stroke-width="1.6"/>
      <path d="M31 30h38q7 0 7 8v44q0 9-9 9H33q-9 0-9-9V38q0-8 7-8z" fill="${a}" ${B}/><rect x="24" y="46" width="52" height="28" fill="${b}"/>
      <rect x="31" y="53" width="26" height="5" rx="2.5" fill="${a}"/><rect x="31" y="62" width="18" height="3.4" rx="1.7" fill="${a}" opacity=".75"/>
      ${sombra("M62 30h7q7 0 7 8v44q0 9-9 9h-5z")}`,
    efervescente: (a, b, k) => `<rect x="35" y="9" width="30" height="13" rx="3" fill="${k}" ${B}/>
      <rect x="37" y="22" width="26" height="68" rx="3" fill="${a}" ${B}/><rect x="37" y="40" width="26" height="32" fill="${b}"/>
      <circle cx="50" cy="56" r="8" fill="${a}"/><circle cx="47" cy="54" r="1.8" fill="${b}"/><circle cx="53" cy="58" r="1.3" fill="${b}"/><circle cx="51.5" cy="52" r="1" fill="${b}"/>
      ${sombra("M55 22h8v68h-8z", ".14")}${luz(40, 26, 3.5, 58)}`,
    tubo: (a, b, k) => `<g transform="rotate(-24 50 54)"><path d="M8 44h7v22H8z" fill="${a}" ${B}/><path d="M8 48h7M8 52h7M8 56h7M8 60h7" stroke="#000" stroke-opacity=".14"/>
      <path d="M15 43h53l11 6v10l-11 6H15z" fill="${a}" ${B}/><rect x="28" y="43" width="26" height="22" fill="${b}"/><path d="M60 46v16" stroke="${k}" stroke-width="3"/>
      <rect x="79" y="47" width="12" height="14" rx="2" fill="${k}" ${B}/></g>`,
    spray: (a, b, k) => `<path d="M45 6h10l2 18H43z" fill="${a}" ${B}/><rect x="37" y="24" width="26" height="8" rx="2" fill="${k}" ${B}/>
      <rect x="33" y="32" width="34" height="58" rx="8" fill="${a}" ${B}/><rect x="33" y="48" width="34" height="26" fill="${b}"/>
      <path d="M40 61q5-6 10 0t10 0" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>${sombra("M59 32q8 0 8 8v42q0 8-8 8z")}`,
    inhalador: (a, b, k) => `<rect x="41" y="8" width="20" height="44" rx="6" fill="${b}" ${B}/><rect x="41" y="15" width="20" height="5" fill="#000" opacity=".08"/>
      <path d="M14 66q0-4 4-4h20v24H18q-4 0-4-4z" fill="${a}" ${B}/><rect x="35" y="32" width="32" height="56" rx="8" fill="${a}" ${B}/>
      <rect x="9" y="64" width="9" height="20" rx="3" fill="${k}" ${B}/><rect x="43" y="40" width="16" height="22" rx="3" fill="#fff" opacity=".22"/>
      ${sombra("M59 32q8 0 8 8v40q0 8-8 8z")}`,
    sobre: (a, b, k) => `<g transform="rotate(-8 50 52)"><rect x="22" y="14" width="56" height="76" rx="3" fill="${a}" ${B}/>
      <path d="M22 21h56M22 83h56" stroke="#000" stroke-opacity=".16" stroke-dasharray="2 2.4"/>
      <rect x="22" y="40" width="56" height="30" fill="${b}"/><path d="M50 44q8 10 8 15a8 8 0 0 1-16 0q0-5 8-15z" fill="${k}"/>
      <rect x="30" y="27" width="26" height="5" rx="2.5" fill="${b}"/></g>`,
    paquete: (a, b, k) => `<path d="M40 24q10-13 20 0" stroke="${k}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M20 26q30-7 60 0 5 30 0 62-30 6-60 0-5-32 0-62z" fill="${a}" ${B}/>
      <ellipse cx="50" cy="56" rx="21" ry="17" fill="${b}"/><circle cx="43" cy="52" r="2.4" fill="${k}"/><circle cx="57" cy="52" r="2.4" fill="${k}"/>
      <path d="M42 60q8 7 16 0" stroke="${k}" stroke-width="2.8" fill="none" stroke-linecap="round"/>${luz(25, 34, 4, 46)}`,
    tetero: (a, b, k) => `<path d="M44 21q0-13 6-13t6 13z" fill="#EBC58E" ${B}/><rect x="36" y="20" width="28" height="12" rx="3" fill="${b}" ${B}/>
      <path d="M38 32h24q5 0 5 6v44q0 8-8 8H41q-8 0-8-8V38q0-6 5-6z" fill="${a}" ${B}/>
      <path d="M56 44h7M58 52h5M56 60h7M58 68h5" stroke="${b}" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M45 72l-6-6a3.6 3.6 0 0 1 6-4.4 3.6 3.6 0 0 1 6 4.4z" fill="${k}"/>`,
    lata: (a, b, k) => `<rect x="28" y="18" width="44" height="72" rx="5" fill="${a}" ${B}/><rect x="28" y="42" width="44" height="28" fill="${b}"/>
      <circle cx="50" cy="56" r="7.5" fill="${k}"/><path d="M45.5 57a4.5 4.5 0 0 1 9 0" stroke="${a}" stroke-width="2" fill="none"/>
      <ellipse cx="50" cy="19" rx="22" ry="5" fill="#E2E7EC" ${B}/><ellipse cx="50" cy="19" rx="15" ry="3" fill="#C9D1D9"/>
      ${sombra("M62 18h5q5 0 5 5v62q0 5-5 5h-5z", ".14")}`,
    botella: (a, b, k) => `<rect x="40" y="9" width="20" height="15" rx="4" fill="${k}" ${B}/>
      <path d="M35 24h30q5 0 6 6l3 52q0 8-8 8H34q-8 0-8-8l3-52q1-6 6-6z" fill="${a}" ${B}/>
      <path d="M28.1 46h43.8l1.5 26H26.6z" fill="${b}"/><circle cx="50" cy="59" r="7" fill="${k}"/>
      ${sombra("M62 24h3q5 0 6 6l3 52q0 8-8 8h-4z")}${luz(32, 31, 4, 50)}`,
    // Champú y acondicionador: el frasco con tapa de presión
    champu: (a, b, k) => `<rect x="37" y="7" width="26" height="16" rx="4" fill="${k}" ${B}/><path d="M37 13h26" stroke="#000" stroke-opacity=".16"/>
      <path d="M38 22h24q12 3 12 15v45q0 8-8 8H34q-8 0-8-8V37q0-12 12-15z" fill="${a}" ${B}/>
      <rect x="26" y="46" width="48" height="28" fill="${b}"/><rect x="33" y="52" width="22" height="4.5" rx="2.25" fill="${k}"/>
      <path d="M33 65q4.5-4.5 9 0t9 0t9 0" stroke="${a}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      ${sombra("M63 22.5q11 3.5 11 14.5v45q0 8-8 8h-3z")}${luz(30, 35, 4, 46)}`,
    // Gel o crema para peinar: el pote ancho con tapa de rosca
    pote: (a, b, k) => `<rect x="24" y="24" width="52" height="16" rx="4" fill="${k}" ${B}/><path d="M30 27v10M36 27v10M42 27v10M48 27v10M54 27v10M60 27v10M66 27v10M72 27v10" stroke="#000" stroke-opacity=".12" stroke-width="1.6"/>
      <rect x="20" y="39" width="60" height="50" rx="11" fill="${a}" ${B}/><rect x="20" y="51" width="60" height="25" fill="${b}"/>
      <rect x="28" y="56" width="24" height="5" rx="2.5" fill="${k}"/><rect x="28" y="65" width="16" height="3.4" rx="1.7" fill="${GRIS}"/>
      <path d="M66 55q5 6 5 9a5 5 0 0 1-10 0q0-3 5-9z" fill="${a}"/>${sombra("M69 39q11 0 11 11v28q0 11-11 11z")}`,
    // Tinte: la caja con el mechón de cabello y los tonos
    tinte: (a, b, k) => `<path d="M14 28l12-9h56l-12 9z" fill="${b}" ${B}/><path d="M14 28l12-9h56l-12 9z" fill="#000" opacity=".07"/>
      <rect x="14" y="28" width="56" height="60" fill="${b}" ${B}/><path d="M70 28l12-9v60l-12 9z" fill="${k}" ${B}/>${sombra("M70 28l12-9v60l-12 9z", ".2")}
      <path d="M16 88V60q0-22 19-27 17-4 27 9-12-4-20 2-9 7-7 22l3 22z" fill="${a}"/>
      <path d="M25 86q-3-19 4-31" stroke="#fff" stroke-opacity=".3" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <rect x="14" y="28" width="56" height="8" fill="${k}"/><rect x="20" y="30.5" width="20" height="3" rx="1.5" fill="#fff" opacity=".9"/>
      <circle cx="59" cy="63" r="6" fill="${a}" stroke="#fff" stroke-width="2"/><circle cx="59" cy="78" r="6" fill="${k}" stroke="#fff" stroke-width="2"/>`,
    // Labial abierto con su tapa al lado
    labial: (a, b, k) => `<g transform="rotate(16 74 66)"><rect x="64" y="40" width="20" height="46" rx="3" fill="${b}" ${B}/><rect x="64" y="79" width="20" height="5" fill="${k}"/>${luz(67, 44, 3, 30)}</g>
      <path d="M38 39V22l20-12v29z" fill="${a}" ${B}/>${sombra("M52 13.6l6-3.6v29h-6z", ".15")}
      <rect x="36" y="37" width="24" height="15" fill="${k}" ${B}/><rect x="33" y="51" width="30" height="7" rx="2" fill="${k}" ${B}/>
      <rect x="34" y="57" width="28" height="33" rx="3" fill="${b}" ${B}/>${luz(37, 61, 3, 24)}`,
    // Máscara de pestañas: el tubo y el cepillo
    pestanina: (a, b, k) => `<g transform="rotate(-36 50 52)"><rect x="5" y="45" width="44" height="14" rx="7" fill="${a}" ${B}/><rect x="15" y="45" width="18" height="14" fill="${b}"/>
      <rect x="45" y="44" width="6" height="16" rx="1.5" fill="${k}" ${B}/>
      <rect x="57" y="45" width="20" height="14" rx="4" fill="${a}" ${B}/><rect x="57" y="44" width="5" height="16" rx="1.5" fill="${k}"/>
      <rect x="77" y="50.5" width="7" height="3" fill="${GRIS}"/><rect x="83" y="45.5" width="13" height="13" rx="6.5" fill="#1D1A22"/>
      <path d="M85.5 45.5v13M88.5 45.5v13M91.5 45.5v13M94 46.5v11" stroke="#fff" stroke-opacity=".3" stroke-width="1.3"/>${luz(9, 47.5, 30, 3)}</g>`,
    // Base de maquillaje: el frasco de vidrio con el líquido
    base: (a, b, k) => `<rect x="40" y="8" width="20" height="20" rx="3" fill="${k}" ${B}/><rect x="43" y="27" width="14" height="7" fill="${k}" ${B}/>
      <rect x="26" y="33" width="48" height="57" rx="10" fill="#EEF2F6" ${B}/><rect x="30" y="40" width="40" height="46" rx="7" fill="${a}"/>
      <rect x="34" y="52" width="32" height="22" rx="2" fill="${b}"/><rect x="39" y="57" width="22" height="4.5" rx="2.25" fill="${k}"/><rect x="42" y="65" width="16" height="3.4" rx="1.7" fill="${GRIS}"/>
      ${luz(29.5, 38, 3.5, 44)}`,
    // Polvo compacto abierto: el espejo, el polvo y la esponja
    polvo: (a, b, k) => `<ellipse cx="50" cy="31" rx="33" ry="22" fill="${b}" ${B}/><ellipse cx="50" cy="31" rx="27" ry="17" fill="#D3E4EE"/>
      <path d="M34 27q7-9 19-11" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".85"/>
      <rect x="43" y="48" width="14" height="7" rx="2" fill="${b}"/>
      <ellipse cx="50" cy="74" rx="37" ry="18" fill="${b}" ${B}/><ellipse cx="50" cy="74" rx="37" ry="18" fill="#000" opacity=".22"/>
      <ellipse cx="50" cy="69" rx="37" ry="18" fill="${b}" ${B}/><ellipse cx="50" cy="69" rx="29" ry="13" fill="${a}"/>
      <ellipse cx="60" cy="71" rx="14" ry="7" fill="${k}" ${B}/><ellipse cx="58" cy="69.5" rx="8" ry="3.4" fill="#fff" opacity=".35"/>`,
    // Esmalte de uñas
    esmalte: (a, b, k) => `<rect x="41" y="7" width="18" height="34" rx="4" fill="${b}" ${B}/>${luz(44, 11, 3, 26)}
      <rect x="42" y="40" width="16" height="7" fill="${b}" ${B}/>
      <path d="M34 46h32q9 0 9 10v26q0 8-8 8H33q-8 0-8-8V56q0-10 9-10z" fill="${a}" ${B}/>
      <rect x="34" y="62" width="32" height="13" rx="3" fill="${k}" opacity=".92"/><rect x="39" y="66.5" width="22" height="4" rx="2" fill="${b}"/>
      ${luz(29, 52, 4, 30)}${sombra("M66 46q9 0 9 10v26q0 8-8 8h-3z")}`,
    // Paquete de galletas con la ventanita
    galletas: (a, b, k) => {
      const galleta = (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="${b}" stroke="#000" stroke-opacity=".16"/><circle cx="${x - 4}" cy="${y - 3}" r="1.8" fill="${k}"/><circle cx="${x + 3}" cy="${y - 4}" r="1.5" fill="${k}"/><circle cx="${x + 1}" cy="${y + 3}" r="1.9" fill="${k}"/><circle cx="${x - 3.5}" cy="${y + 4.5}" r="1.2" fill="${k}"/>`;
      return `<g transform="rotate(-10 50 52)"><rect x="8" y="28" width="84" height="48" rx="4" fill="${a}" ${B}/>
        <path d="M10 28v48M14 28v48M86 28v48M90 28v48" stroke="#000" stroke-opacity=".2" stroke-dasharray="2.2 2.2"/>
        <rect x="22" y="38" width="56" height="28" rx="14" fill="#FFF4E0"/>${galleta(37, 52)}${galleta(50, 52)}${galleta(63, 52)}
        <rect x="28" y="31.5" width="20" height="3.6" rx="1.8" fill="#fff" opacity=".85"/><rect x="28" y="69" width="14" height="3" rx="1.5" fill="#fff" opacity=".6"/></g>`;
    },
    // Barra de chocolate (o de cereal) con el envoltorio rasgado
    chocolate: (a, b, k) => `<g transform="rotate(-16 50 52)"><rect x="12" y="28" width="46" height="48" rx="3" fill="${a}" ${B}/>
      <path d="M27.3 28v48M42.6 28v48M12 44h46M12 60h46" stroke="#000" stroke-opacity=".28" stroke-width="1.6"/>
      <path d="M14 30h11v12H14zM29.3 30h11v12h-11z" fill="#fff" opacity=".1"/>
      <path d="M50 24h40v56H50l5-7-5-7 5-7-5-7 5-7-5-7 5-7z" fill="${b}" ${B}/>
      <rect x="63" y="24" width="9" height="56" fill="${k}"/><rect x="76" y="44" width="10" height="16" rx="2" fill="#fff" opacity=".85"/></g>`,
    // Bolsa de papas fritas
    papas: (a, b, k) => {
      const papa = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="12" ry="7.5" fill="${k}" transform="rotate(${r} ${x} ${y})" stroke="#000" stroke-opacity=".14"/>`;
      return `<path d="M22 12h56l-2 8q7 31 0 62l2 8H22l2-8q-7-31 0-62z" fill="${a}" ${B}/>
        <path d="M24 16h52M24 86h52" stroke="#000" stroke-opacity=".16" stroke-dasharray="2.4 2.4" stroke-width="3"/>
        <rect x="25" y="27" width="50" height="20" rx="5" fill="${b}"/><rect x="32" y="32.5" width="26" height="4.6" rx="2.3" fill="#fff"/><rect x="32" y="40" width="16" height="2.8" rx="1.4" fill="#fff" opacity=".7"/>
        <circle cx="50" cy="66" r="17" fill="#fff" opacity=".3"/>${papa(43, 68, -18)}${papa(58, 69, 14)}${papa(50, 61, -4)}${luz(28, 50, 4, 26)}`;
    },
    // Botella de agua o de bebida hidratante
    agua: (a, b, k) => `<rect x="41" y="6" width="18" height="10" rx="2.5" fill="${b}" ${B}/><rect x="43" y="16" width="14" height="6" fill="${a}" ${B}/>
      <path d="M41 22h18q1 6 8 10 5 3 5 10v40q0 8-8 8H36q-8 0-8-8V42q0-7 5-10 7-4 8-10z" fill="${a}" ${B}/>
      <path d="M29 47h42M29 52h42" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
      <rect x="28" y="58" width="44" height="19" fill="${b}"/><path d="M33 68q4.5-5 9 0t9 0t9 0t9 0" stroke="${k}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      ${luz(32, 37, 3.5, 44)}${sombra("M62 30q10 3 10 12v40q0 8-8 8h-2z", ".1")}`,
    // Saco de alimento para mascotas, con la huella
    saco: (a, b, k) => `<path d="M21 18h58l5 68q0 4-4 4H20q-4 0-4-4z" fill="${a}" ${B}/><path d="M21 18h58l.7 9H20.3z" fill="#000" opacity=".14"/>
      <path d="M23 22.5h54" stroke="#fff" stroke-opacity=".7" stroke-dasharray="3 3" stroke-width="1.6"/>
      <rect x="27" y="35" width="46" height="39" rx="9" fill="${b}"/>
      <ellipse cx="50" cy="61" rx="7.5" ry="6.5" fill="${k}"/><circle cx="41.5" cy="52" r="3.2" fill="${k}"/><circle cx="46.5" cy="47" r="3.2" fill="${k}"/><circle cx="53.5" cy="47" r="3.2" fill="${k}"/><circle cx="58.5" cy="52" r="3.2" fill="${k}"/>
      <rect x="33" y="79" width="34" height="5" rx="2.5" fill="#fff" opacity=".8"/>${sombra("M71 18h8l5 68q0 4-4 4h-6z", ".1")}`,
    // Premios para perros: dos huesitos
    hueso: (a, b) => {
      const pieza = (f, borde) => `<g fill="${f}"${borde ? ' stroke="#000" stroke-opacity=".2" stroke-width="3"' : ""}><rect x="30" y="45" width="40" height="10"/><circle cx="29" cy="44" r="7.5"/><circle cx="29" cy="56" r="7.5"/><circle cx="71" cy="44" r="7.5"/><circle cx="71" cy="56" r="7.5"/></g>`;
      const uno = (f, t) => `<g transform="${t}">${pieza(f, true)}${pieza(f)}<rect x="34" y="46.5" width="30" height="2.6" rx="1.3" fill="#fff" opacity=".45"/></g>`;
      return uno(b, "translate(5 -14) rotate(-20 50 50)") + uno(a, "translate(-3 13) rotate(-20 50 50)");
    },
    // Antipulgas: la pipeta en su cartón
    pipeta: (a, b, k) => `<rect x="18" y="10" width="64" height="82" rx="7" fill="${a}" ${B}/><rect x="42" y="15" width="16" height="5" rx="2.5" fill="#000" opacity=".25"/>
      <rect x="25" y="26" width="50" height="36" rx="10" fill="#fff" opacity=".35"/>
      <g transform="rotate(-28 50 44)"><rect x="25" y="39" width="13" height="11" rx="3.5" fill="${k}" ${B}/><rect x="37" y="40.5" width="25" height="8" rx="2" fill="${k}" ${B}/><path d="M62 41.5l12 2.4v1.2l-12 2.4z" fill="${k}" ${B}/>${luz(39, 42, 20, 2.4)}</g>
      <rect x="25" y="68" width="50" height="18" rx="3" fill="${b}"/><rect x="31" y="72.5" width="22" height="4" rx="2" fill="${a}"/><rect x="31" y="79.5" width="14" height="3" rx="1.5" fill="${GRIS}"/>
      <circle cx="65" cy="77" r="4.5" fill="${k}"/>`,
    // Desodorante en barra
    barra: (a, b, k) => `<path d="M33 9h34q5 0 5 5v19H28V14q0-5 5-5z" fill="${b}" ${B}/><path d="M28 27h44" stroke="#000" stroke-opacity=".14"/>
      <rect x="28" y="33" width="44" height="57" rx="6" fill="${a}" ${B}/>
      <path d="M28 49q22-7 44 0v22q-22 7-44 0z" fill="${k}"/><rect x="37" y="56" width="26" height="5" rx="2.5" fill="${b}"/><rect x="41" y="64.5" width="18" height="3.2" rx="1.6" fill="#fff" opacity=".85"/>
      <rect x="40" y="84" width="20" height="4" rx="2" fill="#000" opacity=".12"/>
      ${luz(31.5, 37, 3.5, 46)}${sombra("M64 33h2q6 0 6 6v45q0 6-6 6h-2z", ".1")}`,
    termometro: (a, b, k) => `<g transform="rotate(-38 50 52)"><path d="M43 16q0-6 7-6t7 6v46l-4 22q-3 5-6 0l-4-22z" fill="${a}" ${B}/>
      <path d="M47 84q3 5 6 0l1.4-9h-8.8z" fill="#C9D1D9"/><path d="M43 16q0-6 7-6t7 6v12H43z" fill="${b}"/>
      <rect x="45.5" y="34" width="9" height="13" rx="1.5" fill="#D9EEF8" stroke="#000" stroke-opacity=".2"/><circle cx="50" cy="55" r="2.8" fill="${k}"/></g>`,
    tensiometro: (a, b, k) => `<path d="M62 56q16 0 14 14" stroke="#6B7785" stroke-width="3" fill="none" stroke-linecap="round"/>
      <rect x="56" y="68" width="34" height="22" rx="6" fill="${b}" ${B}/><path d="M63 68v22M83 68v22" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>
      <rect x="10" y="18" width="54" height="60" rx="11" fill="${a}" ${B}/><rect x="17" y="25" width="40" height="28" rx="4" fill="#D9EEF8"/>
      <rect x="22" y="30" width="20" height="8" rx="1.5" fill="${b}"/><rect x="22" y="42" width="13" height="5" rx="1.5" fill="${b}" opacity=".55"/>
      <path d="M44 46l3.5-3.5 3.5 3.5" stroke="${k}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <circle cx="37" cy="65" r="7.5" fill="${k}"/>${sombra("M53 18q11 0 11 11v38q0 11-11 11z", ".08")}`,
    glucometro: (a, b, k) => `<rect x="45" y="76" width="10" height="17" rx="1" fill="#F4F6F8" ${B}/><path d="M50 85q4 4.5 0 7-4-2.5 0-7z" fill="${k}"/>
      <rect x="30" y="12" width="40" height="68" rx="14" fill="${a}" ${B}/><rect x="36" y="20" width="28" height="23" rx="3" fill="${b}"/>
      <rect x="40" y="25" width="14" height="6.5" rx="1.2" fill="${a}"/><rect x="40" y="35" width="20" height="3" rx="1" fill="${a}" opacity=".5"/>
      <circle cx="43" cy="58" r="5" fill="${b}" opacity=".9"/><circle cx="57" cy="58" r="5" fill="${b}" opacity=".9"/>${luz(33.5, 18, 3.5, 50)}`,
    gasas: (a, b) => `<g transform="rotate(-6 50 54)"><rect x="16" y="24" width="68" height="60" rx="4" fill="${a}" ${B}/>
      <path d="M16 30l34 20 34-20" stroke="#D5DCE3" stroke-width="2.4" fill="none"/><rect x="16" y="62" width="68" height="12" fill="${b}"/>
      <path d="M50 64v8M46 68h8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>`,
    curitas: (a, b) => {
      const tira = (r) => `<g transform="rotate(${r} 50 54)"><rect x="10" y="44" width="80" height="20" rx="10" fill="${a}" ${B}/>
        <rect x="38" y="44" width="24" height="20" rx="3" fill="${b}"/>
        <path d="M20 51h.1M27 51h.1M20 57h.1M27 57h.1M73 51h.1M80 51h.1M73 57h.1M80 57h.1" stroke="#000" stroke-opacity=".22" stroke-width="2.4" stroke-linecap="round"/></g>`;
      return tira(-28) + tira(28);
    },
    tapabocas: (a, b, k) => `<path d="M24 40q-14 2-14 15t14 13M76 40q14 2 14 15t-14 13" stroke="${GRIS}" stroke-width="2.6" fill="none"/>
      <path d="M24 34q26-9 52 0v34q-26 12-52 0z" fill="${a}" ${B}/>
      <path d="M24 46q26-7 52 0M24 56q26-7 52 0" stroke="${k}" stroke-opacity=".35" stroke-width="2" fill="none"/>
      <path d="M38 33.5q12-3 24 0" stroke="${b}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    cepillo: (a, b, k) => `<g transform="rotate(-38 50 54)"><rect x="6" y="50" width="62" height="10" rx="5" fill="${a}" ${B}/>
      <rect x="18" y="52" width="20" height="6" rx="3" fill="${k}"/><rect x="64" y="48" width="28" height="12" rx="5" fill="${a}" ${B}/>
      <rect x="67" y="36" width="23" height="12" rx="2" fill="${b}" ${B}/><path d="M71 36v12M75 36v12M79 36v12M83 36v12M87 36v12" stroke="${k}" stroke-opacity=".5" stroke-width="1.4"/></g>`,
    otro: (a, b) => `<path d="M37 32q0-15 13-15t13 15" stroke="${GRIS}" stroke-width="3.5" fill="none"/>
      <path d="M22 30h56l4 58H18z" fill="${a}" ${B}/><path d="M45 44h10v10h10v10H55v10H45V64H35V54h10z" fill="${b}"/>
      ${sombra("M66 30h12l4 58H70z", ".08")}`,
  };
  const datosDibujo = (id) => DIB.get(id) || DIB.get("otro") || ["otro", "", "otro", "#FFFFFF", "#169366", "#D6453D"];
  const dentroDibujo = (id) => { const d = datosDibujo(id); return (FORMAS[d[2]] || FORMAS.otro)(d[3], d[4], d[5]); };
  const svgDibujo = (id, conSombra) => `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${conSombra !== false ? '<ellipse cx="50" cy="94" rx="30" ry="4" fill="#000" opacity=".1"/>' : ""}${dentroDibujo(id)}</svg>`;
  const fotoDe = (p) => (EU.miniatura || EU.url)(p.foto);
  const imagenHTML = (p) => { const f = fotoDe(p); return f ? `<img src="${esc(f)}" alt="" loading="lazy">` : svgDibujo(p.dibujo); };

  // Íconos de línea de los servicios
  const ICONO = {
    tension: '<path d="M16 27s-10-6-10-13a5.5 5.5 0 0 1 10-3.2A5.5 5.5 0 0 1 26 14c0 7-10 13-10 13z"/><path d="M8 16.5h4.5l2-3.5 3 7 2-3.5H24"/>',
    glucosa: '<path d="M16 4s-8.5 9.2-8.5 14.5a8.5 8.5 0 0 0 17 0C24.5 13.2 16 4 16 4z"/><path d="M12.5 19a3.6 3.6 0 0 0 3.5 3.5"/>',
    inyeccion: '<g transform="rotate(45 16 16)"><path d="M12 3h8M16 3v5"/><rect x="12" y="8" width="8" height="14" rx="1.5"/><path d="M12 12.5h3M12 16h3M14.5 22l1.5 3 1.5-3M16 25v5"/></g>',
    nebulizacion: '<path d="M10 14q6-3.5 12 0l2.5 9q-8.5 6-17 0z"/><path d="M7.5 17 4 15.5M24.5 17l3.5-1.5"/><path d="M13.5 9q-1.6-1.8 0-3.6M18.5 9q-1.6-1.8 0-3.6"/>',
    peso: '<rect x="5" y="5" width="22" height="22" rx="6"/><path d="M10.5 13a7.5 7.5 0 0 1 11 0"/><path d="M16 13.5l2.5-3"/><path d="M12 22h8"/>',
    termometro: '<path d="M13 18.5V7.5a3 3 0 0 1 6 0v11a5.2 5.2 0 1 1-6 0z"/><path d="M16 12v9"/>',
    curas: '<g transform="rotate(-45 16 16)"><rect x="3" y="11" width="26" height="10" rx="5"/><path d="M12 11v10M20 11v10"/><path d="M15 15h.01M17 17h.01M17 15h.01M15 17h.01"/></g>',
    consulta: '<path d="M6 7h20v14H14l-6 5v-5H6z"/><path d="M16 10.5v7M12.5 14h7"/>',
  };
  const icono = (id) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONO[id] || ICONO.consulta}</svg>`;
  const WA = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>';
  const CASA = '<svg class="casa" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/></svg>';

  /* ───────── Catálogo: departamentos, categorías y productos ───────── */
  const leerPrecio = (v) => { const n = typeof v === "number" ? v : EU.leerDinero(v); return isFinite(n) && n > 0 ? redondear(n) : 0; };
  const catalogo = c.catalogo || {};
  const OTROS = "otros"; // las categorías sin departamento (o con uno que ya no existe)
  const DEPS_DATOS = (Array.isArray(catalogo.departamentos) ? catalogo.departamentos : []).filter((d) => d && d.id && limpiar(d.nombre, 24))
    .map((d) => ({ id: String(d.id), nombre: limpiar(d.nombre, 24), dibujo: d.dibujo || "otro", color: EU.color(d.color) || "#1FA06A" }));
  const ES_DEP = new Set(DEPS_DATOS.map((d) => d.id));
  const CATS = (Array.isArray(catalogo.categorias) ? catalogo.categorias : []).filter((x) => x && x.id && limpiar(x.nombre, 30)).map((x) => ({
    id: String(x.id), nombre: limpiar(x.nombre, 30), dibujo: x.dibujo || "otro", nota: paisDueno(limpiar(x.nota, 120)),
    depto: !DEPS_DATOS.length ? "" : ES_DEP.has(String(x.depto)) ? String(x.depto) : OTROS,
  }));
  const CAT = new Map(CATS.map((x) => [x.id, x]));
  const VENTA = ["no", "si", "controlado"];
  const PRODUCTOS = (Array.isArray(catalogo.productos) ? catalogo.productos : []).filter((p) => p && p.id && limpiar(p.nombre, 60) && CAT.has(String(p.cat))).map((p) => {
    const pres = (Array.isArray(p.presentaciones) ? p.presentaciones : []).filter((x) => Array.isArray(x) && limpiar(x[0], 30))
      .map((x) => ({ nombre: limpiar(x[0], 30), precio: leerPrecio(x[1]) })).filter((x) => x.precio > 0);
    const precio = pres.length ? Math.min.apply(null, pres.map((x) => x.precio)) : leerPrecio(p.precio);
    const receta = VENTA.includes(p.receta) ? p.receta : "no";
    // Los medicamentos con récipe no se anuncian como oferta: sin precio tachado
    const antes = pres.length <= 1 && receta === "no" ? leerPrecio(p.antes) : 0;
    return {
      id: String(p.id), cat: String(p.cat), nombre: limpiar(p.nombre, 60), componente: limpiar(p.componente, 80), lab: limpiar(p.lab, 40),
      desc: paisDueno(limpiar(p.desc, 200)), dibujo: p.dibujo || (CAT.get(String(p.cat)) || {}).dibujo || "otro", foto: p.foto || "",
      pres, precio, antes: antes > precio ? antes : 0, generico: !!p.generico, receta, destacado: !!p.destacado, masVendido: !!p.masVendido,
      agotado: !!p.agotado || !(precio > 0), promo: 0,
    };
  });
  const CON_PRODUCTOS = CATS.filter((cat) => PRODUCTOS.some((p) => p.cat === cat.id));
  // Los departamentos que tienen algo que vender, cada uno con sus categorías
  const DEPTOS = !DEPS_DATOS.length ? [] : DEPS_DATOS
    .concat(ES_DEP.has(OTROS) ? [] : [{ id: OTROS, nombre: "Otros productos", dibujo: "otro", color: "#5E7A6E" }])
    .map((d) => Object.assign(d, { cats: CON_PRODUCTOS.filter((x) => x.depto === d.id) }))
    .filter((d) => d.cats.length);
  const DEP = new Map(DEPTOS.map((d) => [d.id, d]));
  const CON_DEPTOS = DEPTOS.length > 0;
  const depDe = (p) => (CAT.get(p.cat) || {}).depto || "";

  /* ───────── Carteles de promoción ───────── */
  const CARTELES = c.carteles || {};
  const FECHA = /^\d{4}-\d{2}-\d{2}$/;
  const HOY = EU.hoyISO();
  // A qué productos apunta: «d:mascotas» (un departamento) o «c:perros» (una categoría)
  function enlaceDe(v) {
    const m = /^([dc]):(.+)$/.exec(String(v || ""));
    if (!m) return null;
    if (m[1] === "d") return DEP.has(m[2]) ? { tipo: "d", id: m[2], dep: m[2] } : null;
    const cat = CON_PRODUCTOS.find((x) => x.id === m[2]);
    return cat ? { tipo: "c", id: cat.id, dep: cat.depto } : null;
  }
  const PROMOS = CARTELES.activo === false ? [] : (Array.isArray(CARTELES.lista) ? CARTELES.lista : [])
    .filter((x) => x && x.activo !== false && limpiar(x.titulo, 40))
    // Con fecha, se ve hasta ese día inclusive (en la hora del negocio); al día siguiente se quita sola
    .filter((x) => !FECHA.test(String(x.hasta || "")) || String(x.hasta) >= HOY)
    .map((x, i) => {
      const enlace = enlaceDe(x.enlace), color = EU.color(x.color) || "#F2B21B", pct = Math.round(Number(x.descuento) || 0);
      return {
        id: String(x.id || "promo-" + i), titulo: limpiar(x.titulo, 40), detalle: paisDueno(limpiar(x.detalle, 120)), enlace,
        // El descuento es para los productos que promociona: sin ellos, el cartel solo anuncia
        pct: enlace && pct > 0 ? Math.min(90, pct) : 0,
        hasta: FECHA.test(String(x.hasta || "")) ? String(x.hasta) : "", color, texto: K.color.sobre(color), dibujo: x.dibujo || "otro", foto: x.foto || "",
      };
    });
  // El descuento automático: el mejor cartel que le toque a cada producto de venta libre, sobre su precio
  // normal (el de antes, si ya estaba en oferta). Si su oferta ya era mejor, se queda con la suya.
  const tocaA = (x, p) => (x.enlace.tipo === "c" ? x.enlace.id === p.cat : x.enlace.id === depDe(p));
  function promoDe(p) {
    if (p.receta !== "no") return null;
    let mejor = null;
    PROMOS.forEach((x) => { if (x.pct && tocaA(x, p) && (!mejor || x.pct > mejor.pct)) mejor = x; });
    return mejor;
  }
  PRODUCTOS.forEach((p) => {
    const pr = promoDe(p);
    if (!pr) return;
    const rebaja = (n) => redondearPais(n * (1 - pr.pct / 100));
    if (p.pres.length > 1) {
      p.pres.forEach((x) => { const r = rebaja(x.precio); if (r > 0 && r < x.precio) { x.antes = x.precio; x.precio = r; } });
      if (!p.pres.some((x) => x.antes)) return;
      p.precio = Math.min.apply(null, p.pres.map((x) => x.precio));
      const antes = Math.min.apply(null, p.pres.map((x) => x.antes || x.precio));
      p.antes = antes > p.precio ? antes : 0;
    } else {
      const normal = p.antes || p.precio, r = rebaja(normal);
      if (!(r > 0 && r < p.precio)) return;
      if (p.pres.length) p.pres[0].precio = r;
      p.antes = normal; p.precio = r;
    }
    p.promo = pr.pct;
  });
  // El «-N%» del cartel solo sale si de verdad rebajó algo: los productos con récipe no se rebajan
  PROMOS.forEach((x) => { if (x.pct && !PRODUCTOS.some((p) => p.promo === x.pct && tocaA(x, p))) x.pct = 0; });

  const POR_ID = new Map(PRODUCTOS.map((p) => [p.id, p]));
  const varios = (p) => p.pres.length > 1;
  const opcionUnica = (p) => (p.pres.length === 1 ? p.pres[0].nombre : "");
  const precioDe = (p, op) => { const x = p.pres.find((y) => y.nombre === op); return x ? x.precio : p.precio; };
  // El precio de antes de esa presentación (si está rebajada)
  const antesDe = (p, op) => { if (!varios(p)) return p.antes; const x = p.pres.find((y) => y.nombre === op); return (x && x.antes) || 0; };
  const claveStock = (id, op) => EU.stock.clave("catalogo.productos", id, op || "");
  const nombreLinea = (p, op) => p.nombre + (op ? " (" + op + ")" : "");
  const sinStock = (p, op) => p.agotado || EU.stock.de(claveStock(p.id, op)) === 0;

  // Las reglas de venta
  const PAIS_SIN_RECETAS = ["ES", "US"].includes(EU.pais.id);
  const farmacia = c.farmacia || {};
  const RECETAS = farmacia.recetas !== false && !PAIS_SIN_RECETAS; // los productos con récipe se piden por la página
  const pedible = (p) => !p.agotado && (p.receta === "no" || (p.receta === "si" && RECETAS));
  const aConsultar = (p) => p.receta === "si" && !RECETAS;

  // Otras opciones con el mismo componente, de la más económica a la más cara
  const compDe = (p) => normalizar(p.componente).replace(/[^a-z0-9+]+/g, " ").trim();
  function mismoComponente(p) {
    const k = compDe(p);
    return k ? PRODUCTOS.filter((x) => x.id !== p.id && compDe(x) === k).sort((a, b) => a.precio - b.precio || a.nombre.localeCompare(b.nombre)) : [];
  }
  // «Genérico desde $1.10» solo cuando el genérico sirve igual: misma forma (tabletas, jarabe, crema…) y
  // misma concentración (500 mg) si el nombre las dice. Un jarabe infantil no reemplaza a unas tabletas.
  const FORMA = [
    ["solido", /\b(tabletas?|comprimidos?|capsulas?|grageas?|pastillas?)\b/], ["spray", /\b(spray|aerosol|inhalador)\b/],
    ["inyectable", /\b(ampollas?|inyectables?|viales?)\b/], ["supositorio", /\b(supositorios?|ovulos?)\b/],
    ["topico", /\b(crema|pomada|gel|unguento|locion)\b/], ["polvo", /\b(sobres?|polvo)\b/],
    ["liquido", /\b(jarabe|suspension|gotas|solucion|elixir)\b|\d\s*ml\b/],
  ];
  const formaDe = (p) => { const t = normalizar(p.nombre + " " + p.pres.map((x) => x.nombre).join(" ")); const f = FORMA.find((x) => x[1].test(t)); return f ? f[0] : ""; };
  const fuerzaDe = (p) => { const m = /(\d+(?:[.,]\d+)?)\s*(mcg|mg|ml|g|%|ui)(?![a-z])/.exec(normalizar(p.nombre)); return m ? m[1].replace(",", ".") + m[2] : ""; };
  const igualA = (a, b) => !a || !b || a === b;
  const reemplaza = (p, x) => igualA(formaDe(p), formaDe(x)) && igualA(fuerzaDe(p), fuerzaDe(x));
  const genericoMasBarato = (p) => (p.generico ? null : mismoComponente(p).find((x) => x.generico && !x.agotado && x.precio < p.precio && reemplaza(p, x)) || null);

  const TIPOS = [
    { id: "delivery", nombre: "Delivery" },
    { id: "llevar", nombre: "Paso a buscarlo" },
    { id: "aqui", nombre: "Compro en la farmacia" },
  ].filter((t) => (c.pedidos.tipos || []).includes(t.id)).concat(EU.encomienda.activa() ? [EU.encomienda.tipo()] : []);
  const OFRECE_DELIVERY = TIPOS.some((t) => t.id === "delivery");
  const GRATIS = envio && OFRECE_DELIVERY ? envio.gratisDesde() : 0;

  /* ───────── El pedido (se guarda en este teléfono mientras compra) ───────── */
  const CLAVE = "eu:farmacia:" + (sitio.slug || "demo");
  const ss = {
    leer(k) { try { return JSON.parse(sessionStorage.getItem(k) || "null"); } catch (_) { return null; } },
    poner(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) { /* sin almacenamiento */ } },
  };
  const carrito = new Map(); // "id|presentación" → { id, op, cant }
  const k = (id, op) => id + "|" + (op || "");
  // Lo guardado (o el pedido que repite) vuelve si se puede pedir y hay con qué
  function reponer(l) {
    const p = l && POR_ID.get(String(l.id));
    if (!p || !pedible(p)) return false;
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
  const guardar = () => ss.poner(CLAVE, { lineas: [...carrito.values()], tipo, pago });

  const lineas = () => [...carrito.values()].map((l) => Object.assign({ p: POR_ID.get(l.id) }, l)).filter((l) => l.p);
  const cuenta = () => lineas().reduce((s, l) => s + l.cant, 0);
  const subtotal = () => redondear(lineas().reduce((s, l) => s + l.cant * precioDe(l.p, l.op), 0));
  const enCarrito = (id) => lineas().filter((l) => l.id === id).reduce((s, l) => s + l.cant, 0);
  const conRecipe = () => [...new Set(lineas().filter((l) => l.p.receta === "si").map((l) => l.p.nombre))];
  const esDelivery = () => tipo === "delivery";
  const delivery = () => (esDelivery() && cuenta() ? EU.costoDelivery(subtotal()) : 0);
  const descuento = () => ofertas.calcular(subtotal());
  const total = () => redondear(subtotal() - descuento().monto + delivery());

  function cambiar(id, op, delta) {
    const p = POR_ID.get(id);
    if (!p || !pedible(p) || (delta > 0 && sinStock(p, op))) return false;
    const llave = k(id, op), antes = carrito.has(llave) ? carrito.get(llave).cant : 0;
    const n = Math.max(0, Math.min(99, antes + delta));
    if (delta > 0 && !EU.stock.alcanza(claveStock(id, op), n, nombreLinea(p, op))) return false;
    if (n > 0) carrito.set(llave, { id, op, cant: n }); else carrito.delete(llave);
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

  /* ───────── Portada: el nombre, el estado y la cruz de luces ───────── */
  const n = c.negocio;
  $("#nombre").textContent = sitio.nombre;
  if (n.eslogan) { $("#eslogan").textContent = n.eslogan; $("#eslogan").hidden = false; }
  const logo = (EU.miniatura || EU.url)(n.logo);
  if (logo) $("#logo").outerHTML = `<img class="logo" id="logo" src="${esc(logo)}" alt="Logo de ${esc(sitio.nombre)}" data-eu-logo>`;
  const portada = c.portada || {};
  if (limpiar(portada.nota, 40)) { $("#nota-portada").textContent = limpiar(portada.nota, 40); $("#nota-portada").hidden = false; }
  // La cruz: 9 × 9 luces con brazos de 3; se encienden desde el centro hacia afuera
  let puntos = "";
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) {
    if ((i < 3 || i > 5) && (j < 3 || j > 5)) continue;
    puntos += `<circle cx="${5 + i * 10}" cy="${5 + j * 10}" r="3.8" style="--d:${((Math.abs(i - 4) + Math.abs(j - 4)) * 0.12).toFixed(2)}s"/>`;
  }
  $("#cruz").innerHTML = puntos;
  $("#letrero").hidden = portada.cruz === false;
  function pintarEstado() {
    const e = EU.estado();
    $("#estado").classList.toggle("cerrado", !e.abierto);
    $("#estado").classList.toggle("turno", !!e.turno);
    $("#estado span").textContent = e.texto;
    $("#letrero").classList.toggle("encendido", !!e.abierto);
    $("#letrero").classList.toggle("turno", !!e.turno);
    $("#letrero-txt").textContent = e.turno ? "De turno" : e.abierto ? "Abierto" : "Cerrado";
  }
  pintarEstado();
  setInterval(pintarEstado, 60000);

  /* «¿Tienes un récipe?»: el cliente manda la foto y la farmacia le dice qué tiene y cuánto cuesta */
  const CON_COTIZAR = farmacia.cotizar !== false && !PAIS_SIN_RECETAS;
  $("#recipe-t").textContent = pais("¿Tienes un récipe?");
  $("#recipe-boton").textContent = pais("Cotizar mi récipe");
  $("#recipe-wa").href = EU.wa(pais("Hola, quiero cotizar mi récipe. Te envío la foto."));
  $("#rx-ok-txt").textContent = pais("Tengo el récipe médico: envío la foto por WhatsApp y muestro el récipe original al recibir.");
  $("#pregunta-wa").href = EU.wa("Hola, estoy buscando un medicamento: ");

  /* ───────── Botones de arriba: el inicio y los departamentos (o las categorías, sin departamentos) ───────── */
  const hrefDep = (id) => "#" + encodeURIComponent(id);
  if (CON_DEPTOS) {
    $("#chips").innerHTML = `<button class="chip chip-inicio" type="button" data-inicio>${CASA}<span>Inicio</span></button>`
      + DEPTOS.map((d) => `<a class="chip" href="${esc(hrefDep(d.id))}" data-ir="${esc(d.id)}" style="--dc:${esc(d.color)}">${svgDibujo(d.dibujo, false)}<span>${esc(d.nombre)}</span></a>`).join("");
    $(".barra-top").setAttribute("aria-label", "Buscar y departamentos");
  } else {
    $("#chips").innerHTML = CON_PRODUCTOS.map((cat, i) => `<button class="chip" type="button" data-cat="${esc(cat.id)}" aria-pressed="${i === 0}">${svgDibujo(cat.dibujo, false)}<span>${esc(cat.nombre)}</span></button>`).join("");
  }
  $("#chips").hidden = !CON_DEPTOS && !CON_PRODUCTOS.length;

  /* ───────── Tarjetas ───────── */
  const waConsulta = (p, op) => EU.wa(paisDueno("Hola, ¿tienen " + nombreLinea(p, op) + "? Tengo el récipe médico."));
  const waPregunta = (p) => EU.wa("Hola, tengo una pregunta sobre " + p.nombre + ": ");
  function sellosHTML(p, enTop) {
    const s = [];
    if (p.masVendido && p.receta === "no" && !enTop) s.push('<span class="sello top">Más vendido</span>');
    if (p.generico) s.push('<span class="sello gen">Genérico</span>');
    if (p.receta === "si") s.push(`<span class="sello rx"><b aria-hidden="true">℞</b>${esc(pais("Con récipe"))}</span>`);
    if (p.receta === "controlado") s.push('<span class="sello ctl">Controlado</span>');
    return s.length ? `<div class="sellos">${s.join("")}</div>` : "";
  }
  const pasoHTML = (p, op, cant, mini) => `<div class="paso${mini ? " mini" : ""}"><button type="button" data-menos="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Uno menos") + ": " + nombreLinea(p, op))}">−</button><span class="num">${cant}</span><button type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Uno más") + ": " + nombreLinea(p, op))}">+</button></div>`;
  function controlHTML(p) {
    if (p.agotado) return `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`;
    if (p.receta === "controlado") return `<button class="agregar suave" type="button" data-ficha="${esc(p.id)}">${tr("Solo en la farmacia")}</button>`;
    if (aConsultar(p)) return `<a class="agregar consultar" href="${esc(waConsulta(p, opcionUnica(p)))}" target="_blank" rel="noopener">${tr("Consultar")}</a>`;
    if (varios(p)) {
      const cant = enCarrito(p.id);
      return cant ? `<button class="agregar suave" type="button" data-ficha="${esc(p.id)}">${esc(tr("En tu pedido") + ": " + cant)}</button>`
        : `<button class="agregar" type="button" data-ficha="${esc(p.id)}">${tr("Elegir presentación")}</button>`;
    }
    const op = opcionUnica(p), cant = (carrito.get(k(p.id, op)) || {}).cant || 0;
    if (!cant) return `<button class="agregar" type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Agregar") + ": " + p.nombre)}"><span aria-hidden="true">+</span> ${tr("Agregar")}</button>`;
    return pasoHTML(p, op, cant);
  }
  // rango: el puesto en «Los más vendidos» (1, 2, 3…)
  function tarjeta(p, rango) {
    const quedan = !p.agotado && !varios(p) ? EU.stock.etiqueta(claveStock(p.id, opcionUnica(p))) : "";
    const pct = p.antes ? Math.round((1 - p.precio / p.antes) * 100) : 0;
    const gen = genericoMasBarato(p);
    return `<article class="prod${p.agotado ? " agotado" : ""}" data-pid="${esc(p.id)}" data-eu-producto>
      <button class="prod-img" type="button" data-ficha="${esc(p.id)}" aria-label="${esc(tr("Ver detalles") + ": " + p.nombre)}">${imagenHTML(p)}${rango ? `<span class="rango" aria-hidden="true">${Number(rango)}</span>` : ""}${pct >= 1 ? `<span class="cinta">-${pct}%</span>` : ""}</button>
      <div class="prod-info">
        ${sellosHTML(p, !!rango)}
        <h3><button type="button" data-ficha="${esc(p.id)}">${esc(p.nombre)}</button></h3>
        ${p.lab ? `<span class="lab">${esc(p.lab)}</span>` : ""}
        ${p.pres.length === 1 ? `<span class="medida">${esc(p.pres[0].nombre)}</span>` : varios(p) ? `<span class="medida">${esc(p.pres.length + " presentaciones")}</span>` : ""}
        ${gen ? `<button type="button" class="equiv" data-ficha="${esc(p.id)}">${esc("Genérico desde " + usd(gen.precio))}</button>` : ""}
        ${quedan ? `<span class="eu-quedan">${esc(quedan)}</span>` : ""}
        <div class="precio-fila">${varios(p) ? `<span class="desde">desde</span>` : ""}<span class="precio">${esc(usd(p.precio))}</span>${p.antes ? `<s class="antes">${esc(usd(p.antes))}</s>` : ""}</div>
        ${EU.tasa() > 0 ? `<span class="medida">${esc(EU.bs(p.precio))}</span>` : ""}
      </div>
      <div class="prod-acc" data-ctl="${esc(p.id)}">${controlHTML(p)}</div>
    </article>`;
  }
  const seccionHTML = (cat) => `<section class="bloque" id="cat-${esc(cat.id)}" aria-labelledby="cat-t-${esc(cat.id)}">
      <div class="bloque-h">${svgDibujo(cat.dibujo, false)}<div><h2 id="cat-t-${esc(cat.id)}">${esc(cat.nombre)}</h2>${cat.nota ? `<p>${esc(cat.nota)}</p>` : ""}</div></div>
      <div class="rejilla">${PRODUCTOS.filter((p) => p.cat === cat.id).map((p) => tarjeta(p)).join("")}</div></section>`;
  // El botón de un departamento: su dibujo en su color, y si tiene promoción, la etiqueta
  function botonDepto(d) {
    let pct = 0, hay = false, deCat = 0;
    PROMOS.forEach((x) => {
      if (!x.enlace || x.enlace.dep !== d.id) return;
      hay = true;
      if (x.enlace.tipo === "d") pct = Math.max(pct, x.pct); else deCat = Math.max(deCat, x.pct);
    });
    const marca = pct > 0 ? "-" + pct + "%" : deCat > 0 ? "Hasta -" + deCat + "%" : hay ? "Promo" : "";
    return `<a class="depto" href="${esc(hrefDep(d.id))}" data-ir="${esc(d.id)}" style="--dc:${esc(d.color)}">
      <span class="depto-img">${svgDibujo(d.dibujo)}${marca ? `<span class="depto-promo">${esc(tr(marca))}</span>` : ""}</span>
      <span class="depto-nombre">${esc(d.nombre)}</span></a>`;
  }
  const fechaLarga = (iso) => { try { return new Date(iso + "T12:00:00").toLocaleDateString((EU.idiomaInfo && EU.idiomaInfo.locale) || "es-VE", { day: "numeric", month: "long" }); } catch (_) { return iso; } };
  function cartelHTML(x) {
    const foto = x.foto ? (EU.miniatura || EU.url)(x.foto) : "";
    const e = x.enlace, etiqueta = tr("Ver productos") + ": " + x.titulo, flecha = '<span aria-hidden="true">→</span>';
    const ver = !e ? "" : CON_DEPTOS
      ? `<a class="promo-ver" href="${esc(hrefDep(e.dep))}" data-ir="${esc(e.dep)}"${e.tipo === "c" ? ` data-ir-cat="${esc(e.id)}"` : ""} aria-label="${esc(etiqueta)}">${tr("Ver productos")} ${flecha}</a>`
      : `<button class="promo-ver" type="button" data-cat="${esc(e.id)}" aria-label="${esc(etiqueta)}">${tr("Ver productos")} ${flecha}</button>`;
    return `<article class="promo" style="--pc:${esc(x.color)};--pt:${esc(x.texto)}">
      <div class="promo-txt">${x.pct ? `<span class="promo-pct">-${x.pct}%</span>` : ""}<h3>${esc(x.titulo)}</h3>${x.detalle ? `<p>${esc(x.detalle)}</p>` : ""}
        ${x.hasta ? `<span class="promo-hasta">${esc(tr("Hasta el " + fechaLarga(x.hasta)))}</span>` : ""}${ver}</div>
      <div class="promo-img">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : svgDibujo(x.dibujo)}</div>
    </article>`;
  }

  /* ───────── La tienda: el inicio y la página de cada departamento ───────── */
  let vista = ""; // "" = el inicio; si no, el id del departamento abierto
  let hayTop = false, hayOfertas = false, hayPromos = false;
  function pintarTienda() {
    // Los más vendidos y las ofertas: solo los de venta libre (los medicamentos con récipe no se anuncian)
    const anunciable = (p) => !p.agotado && p.receta === "no";
    const top = PRODUCTOS.filter((p) => p.masVendido && anunciable(p)).slice(0, 12);
    hayTop = top.length > 0;
    $("#top-t").textContent = limpiar((c.menu || {}).tituloMasVendidos, 30) || "Los más vendidos";
    $("#fila-top").innerHTML = top.map((p, i) => tarjeta(p, i + 1)).join("");
    const destacados = PRODUCTOS.filter((p) => p.destacado && anunciable(p)).slice(0, 12);
    hayOfertas = destacados.length > 0;
    $("#ofertas-t").textContent = limpiar((c.menu || {}).tituloOfertas, 30) || "Ofertas de la semana";
    $("#fila-ofertas").innerHTML = destacados.map((p) => tarjeta(p)).join("");
    $("#lista-deptos").innerHTML = DEPTOS.map(botonDepto).join("");
    pintarVista();
  }
  function pintarVista() {
    const d = DEP.get(vista);
    // La cabecera del departamento: su dibujo, su nombre y sus categorías
    if (d) {
      const cuantos = PRODUCTOS.filter((p) => depDe(p) === d.id).length;
      $("#depto-cab").style.setProperty("--dc", d.color);
      $("#depto-cab").innerHTML = `<div class="depto-cab-in"><span class="depto-cab-img">${svgDibujo(d.dibujo, false)}</span>
          <div><h2 id="depto-t" tabindex="-1">${esc(d.nombre)}</h2><p>${esc(tr(cuantos === 1 ? "1 producto" : cuantos + " productos"))}</p></div></div>
        ${d.cats.length > 1 ? `<div class="subchips">${d.cats.map((x) => `<button type="button" class="subchip" data-cat="${esc(x.id)}">${svgDibujo(x.dibujo, false)}<span>${esc(x.nombre)}</span></button>`).join("")}</div>` : ""}`;
    } else $("#depto-cab").innerHTML = "";
    // Las categorías: las del departamento abierto (o todas, si la farmacia no usa departamentos)
    const cats = CON_DEPTOS ? (d ? d.cats : []) : CON_PRODUCTOS;
    $("#secciones").innerHTML = cats.map(seccionHTML).join("")
      || (CON_DEPTOS ? "" : '<p class="vacio"><b>Pronto publicaremos nuestros productos.</b></p>');
    // Los carteles van abajo: todos en el inicio y, en cada departamento, los suyos
    const promos = d ? PROMOS.filter((x) => x.enlace && x.enlace.dep === d.id) : PROMOS;
    hayPromos = promos.length > 0;
    $("#promos-t").textContent = d ? tr("Promociones en " + d.nombre) : limpiar(CARTELES.titulo, 30) || "Promociones";
    $("#lista-promos").innerHTML = promos.map(cartelHTML).join("");
    $("#lista-otros").innerHTML = d ? DEPTOS.filter((x) => x.id !== d.id).map(botonDepto).join("") : "";
    pintarVisibilidad();
    marcarChips();
    observarCategorias();
  }
  function pintarVisibilidad() {
    const q = buscando(), inicio = !vista;
    $("#resultados").hidden = !q;
    $("#recipe").hidden = q || !inicio || !CON_COTIZAR;
    $("#deptos").hidden = q || !inicio || !CON_DEPTOS;
    $("#top").hidden = q || !inicio || !hayTop;
    $("#ofertas").hidden = q || !inicio || !hayOfertas;
    $("#depto-cab").hidden = q || inicio;
    $("#secciones").hidden = q || (inicio && CON_DEPTOS);
    $("#promos").hidden = q || !hayPromos;
    $("#otros").hidden = q || inicio || DEPTOS.length < 2;
    $("#servicios").hidden = q || !inicio || !servicios.length;
  }
  // El botón de arriba de la página abierta queda marcado y a la vista, al lado de «Inicio» (que no se mueve)
  function marcarChips() {
    if (!CON_DEPTOS) return;
    const f = $("#chips");
    let act = null;
    f.querySelectorAll(".chip").forEach((b) => {
      const on = (b.hasAttribute("data-inicio") ? "" : b.dataset.ir) === vista;
      if (on) { b.setAttribute("aria-current", "page"); act = b; } else b.removeAttribute("aria-current");
    });
    if (!act) return;
    if (act.hasAttribute("data-inicio")) { f.scrollLeft = 0; return; }
    const ini = f.querySelector("[data-inicio]"), caja = f.getBoundingClientRect(), r = act.getBoundingClientRect();
    const desde = caja.left + (ini ? ini.offsetWidth + 8 : 0);
    if (r.left < desde || r.right > caja.right) f.scrollLeft += r.left - desde; // solo se mueve si estaba tapado
  }
  function refrescarTarjetas(id) {
    const p = POR_ID.get(id);
    if (!p) return;
    document.querySelectorAll(`[data-ctl="${CSS.escape(id)}"]`).forEach((el) => repintar(el, () => { el.innerHTML = controlHTML(p); }));
  }

  /* Cada departamento es una página con su dirección (#mascotas): se comparte y «atrás» vuelve al inicio */
  const posiciones = new Map(); // dónde iba el cliente en cada página, para volver al mismo lugar
  const TITULO = document.title;
  const tituloDe = (id) => (id ? tr(DEP.get(id).nombre) + " · " + sitio.nombre : TITULO);
  const idDeURL = () => { let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (_) { /* nada */ } return CON_DEPTOS && DEP.has(h) ? h : ""; };
  const altoBarra = () => { const b = $(".barra-top"); return b.offsetHeight + (parseFloat(getComputedStyle(b).top) || 0); };
  function irA(el, suave) {
    if (!el) return;
    const y = el.getBoundingClientRect().top + scrollY - altoBarra() - 10;
    scrollTo({ top: Math.max(0, y), behavior: suave && !EU.reducido ? "smooth" : "auto" });
  }
  function mostrar(id, op) {
    op = op || {};
    if (buscando()) limpiarBusqueda();
    if (id !== vista) {
      posiciones.set(vista, scrollY);
      vista = id;
      pintarVista();
      document.title = tituloDe(vista);
    }
    if (op.atras && posiciones.has(vista)) { scrollTo({ top: posiciones.get(vista), behavior: "auto" }); return; }
    if (op.cat) irA(document.getElementById("cat-" + op.cat));
    else if (vista) irA($("#depto-cab"));
    else scrollTo({ top: 0, behavior: "auto" });
    if (op.foco && vista) { const h = $("#depto-t"); if (h) h.focus({ preventScroll: true }); }
  }
  function irDepto(id, op) {
    if (!DEP.has(id)) return;
    if (id !== vista) { try { history.pushState(null, "", hrefDep(id)); } catch (_) { /* nada */ } }
    mostrar(id, op);
  }
  function irInicio() {
    if (vista) { try { history.pushState(null, "", location.pathname + location.search); } catch (_) { /* nada */ } }
    mostrar("");
  }
  const desdeURL = () => { const id = idDeURL(); if (id !== vista) mostrar(id, { atras: true }); };

  /* ───────── Buscador: nombre, componente, laboratorio, síntoma, categoría o departamento ───────── */
  const indice = new Map(PRODUCTOS.map((p) => [p.id, normalizar([p.nombre, p.componente, p.lab, p.desc, (CAT.get(p.cat) || {}).nombre, (DEP.get(depDe(p)) || {}).nombre,
    p.pres.map((x) => x.nombre).join(" "), p.generico ? "generico" : "", p.receta === "si" ? "recipe receta" : "", p.antes ? "oferta promocion descuento" : ""].join(" "))]));
  let busqueda = "";
  const buscando = () => !!busqueda;
  function filtrar(texto) {
    const q = normalizar(texto).trim();
    // Si el cliente ya había bajado, los resultados empiezan justo debajo del buscador
    if (q && !busqueda) {
      const y = $("#tienda").getBoundingClientRect().top + scrollY - $(".barra-top").offsetHeight;
      if (scrollY > y) scrollTo({ top: Math.max(0, y) });
    }
    busqueda = q;
    $("#buscar-borrar").hidden = !q;
    pintarVisibilidad();
    if (!q) { $("#resultados").innerHTML = ""; return; }
    const palabras = q.split(/\s+/);
    const lista = PRODUCTOS.filter((p) => palabras.every((w) => indice.get(p.id).includes(w)));
    const titulo = limpiar(texto, 40);
    $("#resultados").innerHTML = `<section class="bloque"><div class="bloque-h"><h2>${esc("Resultados para “" + titulo + "”")}</h2><span class="cuantos">${lista.length}</span></div>`
      + (lista.length ? `<div class="rejilla">${lista.map((p) => tarjeta(p)).join("")}</div>`
        : `<div class="vacio"><b>${esc("No encontramos “" + titulo + "”")}</b>Escríbenos: te decimos si lo tenemos o te damos una opción con el mismo componente.<br>
          <a class="boton-wa" href="${esc(EU.wa("Hola, ¿tienen " + titulo + "?"))}" target="_blank" rel="noopener">${WA}Preguntar por WhatsApp</a></div>`) + "</section>";
  }
  let buscarT;
  function limpiarBusqueda() { clearTimeout(buscarT); $("#buscar").value = ""; filtrar(""); }
  $("#buscar").addEventListener("input", (e) => { clearTimeout(buscarT); buscarT = setTimeout(() => filtrar(e.target.value), 120); });
  $("#buscar").addEventListener("keydown", (e) => { if (e.key === "Escape" && e.target.value) limpiarBusqueda(); });
  $("#buscador").addEventListener("submit", (e) => { e.preventDefault(); clearTimeout(buscarT); filtrar($("#buscar").value); $("#buscar").blur(); });
  $("#buscar-borrar").addEventListener("click", () => { limpiarBusqueda(); $("#buscar").focus(); });

  /* ───────── Servicios ───────── */
  const SERV = c.servicios || {};
  const servicios = SERV.activo === false ? [] : (Array.isArray(SERV.lista) ? SERV.lista : []).filter((s) => s && limpiar(s.nombre, 50));
  $("#lista-servicios").innerHTML = servicios.map((s) => {
    const nombre = limpiar(s.nombre, 50), desc = paisDueno(limpiar(s.desc, 90)), precio = leerPrecio(s.precio);
    return `<div class="servicio"><span class="ico">${icono(s.icono)}</span><b>${esc(nombre)}</b>${desc ? `<span class="det">${esc(desc)}</span>` : ""}
      <div class="pie"><strong>${precio > 0 ? esc(usd(precio)) : "Gratis"}</strong><a href="${esc(EU.wa("Hola, quiero reservar un turno para: " + nombre + "."))}" target="_blank" rel="noopener" aria-label="${esc(tr("Reservar") + ": " + nombre)}">${tr("Reservar")}</a></div></div>`;
  }).join("");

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

  /* ───────── Hoja del pedido ───────── */
  function pintarLineas() {
    $("#lineas").innerHTML = lineas().map((l) => {
      const u = precioDe(l.p, l.op), antes = antesDe(l.p, l.op);
      return `<div class="linea"><div class="mini-img">${imagenHTML(l.p)}</div>
        <div><h4>${esc(l.p.nombre)}</h4><span class="sub">${esc((l.op ? l.op + " · " : "") + usd(u))}${antes > u ? ` <s>${esc(usd(antes))}</s>` : ""}</span>${l.p.receta === "si" ? ` <span class="sello rx"><b aria-hidden="true">℞</b>${esc(pais("Con récipe"))}</span>` : ""}</div>
        <div class="der"><b>${esc(usd(u * l.cant))}</b>${pasoHTML(l.p, l.op, l.cant, true)}</div></div>`;
    }).join("");
  }
  function pintarCuentas() {
    const s = subtotal(), d = descuento(), filas = [`<div><span>${tr("Productos")}</span><b>${esc(usd(s))}</b></div>`];
    if (d.monto > 0) filas.push(`<div><span>${esc(d.texto)}</span><b>-${esc(usd(d.monto))}</b></div>`);
    if (esDelivery()) {
      const normal = envio ? envio.estado().precio : 0;
      if (envio && envio.esGratis(s)) filas.push(`<div class="gratis"><span>${tr("Delivery")}</span><span>${normal > 0 ? `<s>${esc(usd(normal))}</s>` : ""}${tr("Gratis")}</span></div>`);
      else filas.push(`<div><span>${tr("Delivery")}</span><b>${delivery() > 0 ? esc(usd(delivery())) : tr("Se confirma por WhatsApp")}</b></div>`);
    }
    if (tipo === "encomienda") filas.push(`<div><span>${tr("Envío")}</span><b>${tr(EU.encomienda.costo())}</b></div>`);
    filas.push(`<div class="total"><span>${tr("Total")}</span><strong>${esc(usd(total()))}</strong></div>`);
    if (EU.tasa() > 0) filas.push(`<div class="bs"><span>${esc(EU.bs(total()))}</span></div>`);
    $("#cuentas").innerHTML = filas.join("");
  }
  function pintarPago() {
    const disp = EU.pagos.disponibles(tipo);
    if (!disp.some((m) => m.id === pago)) pago = "";
    $("#pago").innerHTML = EU.pagos.html(tipo, pago, "pago");
    $("#pago-detalle").innerHTML = pago ? EU.pagos.detalle(pago, total()) : "";
  }
  function pintarRecipe() {
    const rx = conRecipe();
    $("#caja-rx").hidden = !rx.length;
    if (rx.length) $("#rx-txt").innerHTML = `<b>${esc(pais("Productos con récipe médico:"))}</b> ${esc(rx.join(", "))}`;
  }
  function pintarHoja() {
    if ($("#hoja").hidden || !$("#pedido-listo").hidden) return;
    const hay = cuenta() > 0;
    $("#pedido-lleno").hidden = !hay;
    $("#pedido-vacio").hidden = hay;
    if (!hay) return;
    pintarMedidor($("#medidor-hoja"), estadoGratis());
    repintar($("#lineas"), pintarLineas);
    pintarRecipe();
    $("#campo-dir").hidden = !esDelivery();
    const enc = document.getElementById("campo-enc");
    if (enc) enc.hidden = tipo !== "encomienda";
    pintarPago();
    cupon.actualizar();
    pintarCuentas();
  }

  /* ───────── Ficha del producto: presentaciones, para qué se usa y el mismo componente ───────── */
  function notaVenta(p) {
    if (p.receta === "controlado") return `<p class="nota-rx">${esc(pais("Medicamento controlado: solo se despacha en la farmacia, con el récipe original."))}</p>`;
    if (p.receta !== "si") return "";
    return `<p class="nota-rx">${esc(pais(RECETAS ? "Se vende con récipe médico. Al pedirlo, envía la foto del récipe por WhatsApp y muestra el original al recibir."
      : "Se vende con récipe médico. Escríbenos para saber si lo tenemos y retíralo en la farmacia con tu récipe."))}</p>`;
  }
  function opcionHTML(p, x) {
    const op = x.nombre, sin = sinStock(p, op), quedan = sin ? "" : EU.stock.etiqueta(claveStock(p.id, op));
    const cant = (carrito.get(k(p.id, op)) || {}).cant || 0;
    const nombre = nombreLinea(p, op), antes = antesDe(p, op);
    let ctl;
    if (sin) ctl = `<button class="agregar" type="button" disabled>${tr("Agotado")}</button>`;
    else if (p.receta === "controlado") ctl = `<span class="sello ctl">${tr("Solo en la farmacia")}</span>`;
    else if (aConsultar(p)) ctl = `<a class="agregar consultar" href="${esc(waConsulta(p, op))}" target="_blank" rel="noopener" aria-label="${esc(tr("Consultar") + ": " + nombre)}">${tr("Consultar")}</a>`;
    else if (cant) ctl = pasoHTML(p, op, cant);
    else ctl = `<button class="agregar" type="button" data-mas="${esc(p.id)}" data-op="${esc(op)}" aria-label="${esc(tr("Agregar") + ": " + nombre)}"><span aria-hidden="true">+</span> ${tr("Agregar")}</button>`;
    return `<div class="opcion${sin ? " agotada" : ""}"><b>${esc(op || p.nombre)}</b><div class="der">${ctl}</div>
      <div><span class="precio">${esc(usd(x.precio))}</span>${antes > x.precio ? ` <s class="antes">${esc(usd(antes))}</s>` : ""}${quedan ? ` <span class="eu-quedan">${esc(quedan)}</span>` : ""}${EU.tasa() > 0 ? ` <span class="medida">${esc(EU.bs(x.precio))}</span>` : ""}</div></div>`;
  }
  function pintarOpciones(p) {
    const caja = $("#ficha-opciones");
    if (caja) caja.innerHTML = (p.pres.length ? p.pres : [{ nombre: "", precio: p.precio }]).map((x) => opcionHTML(p, x)).join("");
  }
  function pintarFicha(p) {
    const iguales = mismoComponente(p);
    $("#ficha-t").textContent = p.nombre;
    $("#ficha-b").innerHTML = `<div class="ficha">
      <div class="ficha-cab"><div class="mini-img">${imagenHTML(p)}</div>
        <div>${sellosHTML(p)}${p.lab ? `<b class="lab">${esc(p.lab)}</b>` : ""}${p.componente ? `<p class="comp">Componente: <b>${esc(p.componente)}</b></p>` : ""}</div></div>
      ${p.desc ? `<div class="uso"><h3>Para qué se usa</h3><p>${esc(p.desc)}</p></div>` : ""}
      ${notaVenta(p)}
      <div><h3>${varios(p) ? "Elige la presentación" : "Presentación"}</h3><div class="opciones" id="ficha-opciones"></div></div>
      ${iguales.length ? `<div><h3>Con el mismo componente</h3><p class="ayuda">De la más económica a la más cara.</p>
        <div class="equivalentes">${iguales.map((x) => `<button type="button" class="equi" data-ficha="${esc(x.id)}"><span class="mini-img">${imagenHTML(x)}</span>
          <span><b>${esc(x.nombre)}</b><span class="sub">${esc([x.lab, x.generico ? "Genérico" : "", x.pres.length === 1 ? x.pres[0].nombre : ""].filter(Boolean).join(" · "))}</span></span>
          <strong>${varios(x) ? '<small class="desde">desde</small> ' : ""}${esc(usd(x.precio))}</strong></button>`).join("")}</div></div>` : ""}
      <p class="consulta-ficha">¿Dudas sobre este producto? <a href="${esc(waPregunta(p))}" target="_blank" rel="noopener">Pregúntale al farmacéutico</a></p>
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

  function actualizar(id) {
    if (id) refrescarTarjetas(id);
    pintarBarra(!!id);
    pintarHoja();
    const abierta = !$("#hoja-ficha").hidden && POR_ID.get($("#hoja-ficha").dataset.pid);
    if (abierta && $("#ficha-opciones")) repintar($("#ficha-opciones"), () => pintarOpciones(abierta));
  }

  /* Abrir y cerrar las hojas (con «atrás» del teléfono) */
  let abiertaCon = null;
  function abrir(hoja, velo, foco) {
    hoja.hidden = false; velo.hidden = false;
    document.body.style.overflow = "hidden";
    try { history.pushState({ euHoja: hoja.id }, ""); } catch (_) { /* nada */ }
    abiertaCon = abiertaCon || document.activeElement;
    setTimeout(() => { const f = foco || hoja.querySelector(".cerrar"); if (f) f.focus({ preventScroll: true }); }, 30);
  }
  function cerrar(hoja, velo, desdeAtras) {
    if (hoja.hidden) return;
    hoja.hidden = true; velo.hidden = true;
    if ($("#hoja").hidden && $("#hoja-ficha").hidden) {
      document.body.style.overflow = "";
      if (abiertaCon && abiertaCon.isConnected && abiertaCon.focus) abiertaCon.focus({ preventScroll: true });
      abiertaCon = null;
    }
    if (!desdeAtras) { try { if (history.state && history.state.euHoja === hoja.id) { propios++; history.back(); } } catch (_) { /* nada */ } }
  }
  let propios = 0; // los «atrás» que hace la página al cerrar con el botón: no deben cerrar la otra hoja
  const cerrarFicha = (desdeAtras) => cerrar($("#hoja-ficha"), $("#velo-ficha"), desdeAtras);
  const cerrarPedido = (desdeAtras) => cerrar($("#hoja"), $("#velo"), desdeAtras);
  // «Atrás» cierra primero la hoja abierta; si no hay ninguna, vuelve a la página anterior de la tienda
  addEventListener("popstate", () => {
    if (propios > 0) { propios--; return; }
    if (!$("#hoja-ficha").hidden) cerrarFicha(true);
    else if (!$("#hoja").hidden) cerrarPedido(true);
    else desdeURL();
  });
  addEventListener("hashchange", desdeURL);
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
  if (EU.encomienda.activa()) $("#campo-dir").after(EU.encomienda.caja());
  const cupon = ofertas.caja({ subtotal, alCambiar: () => actualizar() });
  $("#pago").before(cupon);
  if (!EU.estado().abierto) { $("#cerrado").textContent = EU.estado().texto + ". " + tr("Puedes enviar tu pedido y te respondemos apenas abramos."); $("#cerrado").hidden = false; }

  function falta() {
    if (!cuenta()) return ["Agrega al menos un producto.", null];
    if (conRecipe().length && !$("#rx-ok").checked) return [pais("Confirma que tienes el récipe médico."), $("#rx-ok")];
    if (!limpiar($("#cliente").value, 60)) return ["Escribe tu nombre para el pedido.", $("#cliente")];
    if (esDelivery() && !limpiar($("#direccion").value, 200)) return ["Escribe la dirección de entrega.", $("#direccion")];
    if (tipo === "encomienda") { const fe = EU.encomienda.falta(); if (fe) return fe; }
    if (EU.pagos.disponibles(tipo).length && !pago) return ["Elige cómo vas a pagar.", $("#pago input")];
    return null;
  }
  function codigo() {
    const letras = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    let azar;
    try { azar = Array.from(crypto.getRandomValues(new Uint8Array(4))); } catch (_) { azar = [0, 0, 0, 0].map(() => Math.floor(Math.random() * 256)); }
    return azar.map((b) => letras[b % letras.length]).join("");
  }
  // La línea dice «(promo -20%)» cuando ese producto va con el descuento de un cartel
  const notaPromo = (p, op) => (p.promo && antesDe(p, op) > precioDe(p, op) ? " (promo -" + p.promo + "%)" : "");
  function mensaje(cod) {
    const s = subtotal(), t = TIPOS.find((x) => x.id === tipo), nota = limpiar($("#notas").value, 200), extra = limpiar($("#extra").value, 200), rx = conRecipe();
    const lineaDelivery = !esDelivery() ? [] : envio && envio.esGratis(s) ? ["*Delivery:* Gratis (compra desde " + EU.dineroCorto(GRATIS) + ")"]
      : delivery() > 0 ? ["*Delivery:* " + usd(delivery())] : ["*Delivery:* _por confirmar_"];
    return [
      "*¡Nuevo pedido en " + sitio.nombre + "!* 💊",
      "*Código:* " + cod,
      LINEA,
      "*Cliente:* " + limpiar($("#cliente").value, 60),
      "*Entrega:* " + (t ? t.nombre : ""),
    ].concat(esDelivery() ? ["*Dirección:* " + limpiar($("#direccion").value, 200)].concat(envio ? envio.lineas() : []) : tipo === "encomienda" ? EU.encomienda.lineas() : [],
      [LINEA, "*Pedido:*"],
      lineas().map((l) => "- " + l.cant + "x " + nombreLinea(l.p, l.op) + " - " + usd(l.cant * precioDe(l.p, l.op)) + notaPromo(l.p, l.op)),
      extra ? ["", "*También necesito:* " + extra] : [],
      rx.length ? [LINEA, pais("⚕️ *Con récipe:* ") + rx.join(", "), pais("Envío la foto del récipe por este chat y muestro el original al recibir.")] : [],
      [LINEA, "*Productos:* " + usd(s)],
      ofertas.lineas(s),
      lineaDelivery,
      ["*Total a pagar:* " + EU.conMoneda(total())],
      EU.pagos.lineas(pago, total()),
      [LINEA],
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
    const usos = lineas().map((l) => ({ clave: claveStock(l.id, l.op), cantidad: l.cant, nombre: nombreLinea(l.p, l.op) }));
    if (!EU.stock.revisar(usos)) { e.preventDefault(); return; }
    const cod = codigo(), url = EU.wa(mensaje(cod)), t = TIPOS.find((x) => x.id === tipo), rx = conRecipe().length > 0;
    e.currentTarget.href = url; // el navegador abre WhatsApp con este enlace al terminar el clic
    EU.registrarPedido({
      items: lineas().map((l) => ({ nombre: nombreLinea(l.p, l.op), cantidad: l.cant, precio: precioDe(l.p, l.op), clave: claveStock(l.id, l.op) })),
      total: total(), tipo: t && t.nombre, pago,
    });
    memoria.recordar({
      nombre: $("#cliente").value, direccion: $("#direccion").value, tipo, pago,
      pedido: { resumen: lineas().map((l) => ({ nombre: nombreLinea(l.p, l.op), cantidad: l.cant })), total: total(), datos: { lineas: lineas().map((l) => ({ id: l.id, op: l.op, cant: l.cant })), tipo } },
    });
    setTimeout(() => mostrarListo(cod, url, rx), 0);
  }
  function mostrarListo(cod, url, rx) {
    $("#pedido-lleno").hidden = true;
    const caja = $("#pedido-listo");
    caja.hidden = false;
    caja.innerHTML = `${svgDibujo("otro")}<h3>${tr("¡Ya casi!")}</h3><p>${tr("Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.")}</p>
      ${rx ? `<p><b>${esc(pais("Envía también la foto de tu récipe en el chat."))}</b></p>` : ""}
      <p class="codigo">${esc(tr("Código de tu pedido") + ": " + cod)}</p>
      <div class="form" style="margin-top:14px"><a class="enviar" href="${esc(url)}" target="_blank" rel="noopener">${tr("Abrir WhatsApp otra vez")}</a>
      <button class="seguir" type="button" id="otra-compra">${tr("Empezar otra compra")}</button></div>`;
    $("#otra-compra").addEventListener("click", () => {
      const ids = new Set(lineas().map((l) => l.id));
      carrito.clear(); $("#notas").value = ""; $("#extra").value = ""; $("#rx-ok").checked = false;
      guardar();
      ids.forEach((id) => refrescarTarjetas(id));
      caja.hidden = true;
      cerrarPedido();
      actualizar();
      toast(tr("Listo para otra compra"));
    });
  }

  /* ───────── Eventos ───────── */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-mas],[data-menos],[data-ficha],[data-cat],[data-ir],[data-inicio],[data-desliza],[data-cerrar],[data-cerrar-ficha],#ver-pedido,#velo,#velo-ficha");
    if (!el) return;
    if (el.id === "velo" || el.hasAttribute("data-cerrar")) { cerrarPedido(); return; }
    if (el.id === "velo-ficha" || el.hasAttribute("data-cerrar-ficha")) { cerrarFicha(); return; }
    if (el.id === "ver-pedido") { abrirPedido(); return; }
    if (el.hasAttribute("data-desliza")) {
      const f = document.getElementById(el.dataset.desliza);
      if (f) f.scrollBy({ left: (Number(el.dataset.dir) || 1) * f.clientWidth * 0.8, behavior: EU.reducido ? "auto" : "smooth" });
      return;
    }
    if (el.hasAttribute("data-inicio")) { irInicio(); return; }
    if (el.hasAttribute("data-ir")) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; // en otra pestaña: lo abre el navegador
      e.preventDefault();
      // Desde un botón del inicio o un cartel, el foco pasa al título del departamento
      irDepto(el.dataset.ir, { cat: el.dataset.irCat || "", foco: !el.classList.contains("chip") });
      return;
    }
    if (el.dataset.ficha) { abrirFicha(el.dataset.ficha); return; }
    if (el.dataset.mas) { cambiar(el.dataset.mas, el.dataset.op || "", 1); return; }
    if (el.dataset.menos) { cambiar(el.dataset.menos, el.dataset.op || "", -1); return; }
    if (el.dataset.cat) {
      if (buscando()) limpiarBusqueda();
      irA(document.getElementById("cat-" + el.dataset.cat), true);
    }
  });
  ["#fila-top", "#fila-ofertas"].forEach((s) => $(s).addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const f = e.currentTarget; f.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * f.clientWidth * 0.8, behavior: EU.reducido ? "auto" : "smooth" });
  }));
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#hoja-ficha").hidden) cerrarFicha();
    else if (!$("#hoja").hidden) cerrarPedido();
  });
  $("#enviar").addEventListener("click", enviar);
  $("#form").addEventListener("submit", (e) => e.preventDefault());
  $("#form").addEventListener("change", (e) => {
    if (e.target.name === "pago") {
      pago = e.target.value; guardar(); $("#error").hidden = true; pintarHoja(); pintarBarra();
      const r = document.querySelector('#pago input[name="pago"]:checked'); if (r) r.focus({ preventScroll: true });
      return;
    }
    if (e.target.name === "tipo") { tipo = e.target.value; guardar(); $("#error").hidden = true; pintarHoja(); pintarBarra(); return; }
    if (e.target.id === "rx-ok") $("#error").hidden = true;
  });
  $("#form").addEventListener("input", () => { $("#error").hidden = true; });

  let toastT;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 1400); }

  /* Sin departamentos: la categoría que se ve queda marcada arriba al bajar */
  let espia = null;
  function observarCategorias() {
    if (CON_DEPTOS || !("IntersectionObserver" in window)) return;
    if (!espia) espia = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = en.target.id.replace("cat-", "");
        document.querySelectorAll("#chips .chip").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === id)));
        const act = document.querySelector(`#chips .chip[data-cat="${CSS.escape(id)}"]`);
        if (act) act.parentElement.scrollTo({ left: act.offsetLeft - act.parentElement.offsetLeft - 8, behavior: EU.reducido ? "auto" : "smooth" });
      });
    }, { rootMargin: "-35% 0px -60% 0px" });
    espia.disconnect();
    document.querySelectorAll("#secciones .bloque").forEach((s) => espia.observe(s));
  }

  /* ───────── Información, farmacéutico y arranque ───────── */
  $("#info").innerHTML = EU.htmlInfo({ titulo: "La farmacia", redes: false });
  const responsable = limpiar(farmacia.farmaceutico, 60), registro = limpiar(farmacia.registro, 40), permiso = limpiar(farmacia.permiso, 80);
  if (responsable) {
    $("#resp-nombre").textContent = responsable;
    $("#resp-registro").textContent = ["Farmacéutico responsable", registro].filter(Boolean).join(" · ");
    $("#responsable").hidden = false;
  }
  const dir = [n.direccion, n.ciudad].map((x) => limpiar(x, 140)).filter(Boolean).join(", ");
  $("#pie").textContent = [sitio.nombre, dir].filter(Boolean).join(" · ");
  if (permiso) $("#pie").append(document.createElement("br"), permiso);
  if (EU.tasa() > 0) $("#pie").append(document.createElement("br"), "Tasa del día: Bs " + EU.fmtBs.format(EU.tasa()) + " por dólar");

  // Con departamentos, la página abre en el que diga la dirección (…#mascotas) y la tienda maneja
  // dónde queda la pantalla al ir y volver
  if (CON_DEPTOS) {
    try { history.scrollRestoration = "manual"; } catch (_) { /* nada */ }
    vista = idDeURL();
    if (vista) document.title = tituloDe(vista);
  }
  pintarTienda();
  pintarBarra(false);
  memoria.rellenar({ nombre: $("#cliente"), direccion: $("#direccion") });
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
      // Portada, buscador y secciones
      "Abierto": ["Open", "Aberto", "Aperto"], "Cerrado": ["Closed", "Fechado", "Chiuso"], "De turno": ["On duty", "De plantão", "Di turno"],
      "De turno: abierto las 24 horas": ["On duty: open 24 hours", "De plantão: aberto 24 horas", "Di turno: aperto 24 ore"],
      "Buscar y categorías": ["Search and categories", "Buscar e categorias", "Cerca e categorie"],
      "Buscar y departamentos": ["Search and departments", "Buscar e departamentos", "Cerca e reparti"],
      "Medicina, componente o síntoma": ["Medicine, ingredient or symptom", "Remédio, componente ou sintoma", "Farmaco, principio attivo o sintomo"],
      "Buscar un medicamento, componente o síntoma": ["Search a medicine, ingredient or symptom", "Buscar um remédio, componente ou sintoma", "Cerca un farmaco, principio attivo o sintomo"],
      "Borrar la búsqueda": ["Clear search", "Limpar a busca", "Cancella la ricerca"],
      "¿Tienes un récipe?": ["Got a prescription?", "Tem uma receita?", "Hai una ricetta?"],
      "Mándanos la foto por WhatsApp y te decimos qué tenemos y cuánto cuesta.": ["Send us a photo on WhatsApp and we'll tell you what we have and how much it costs.", "Mande a foto pelo WhatsApp e dizemos o que temos e quanto custa.", "Mandaci la foto su WhatsApp e ti diciamo cosa abbiamo e quanto costa."],
      "Cotizar mi récipe": ["Get a quote", "Orçar minha receita", "Preventivo per la ricetta"],
      "Inicio": ["Home", "Início", "Home"], "Departamentos": ["Departments", "Departamentos", "Reparti"],
      "Otros departamentos": ["Other departments", "Outros departamentos", "Altri reparti"], "Otros productos": ["Other products", "Outros produtos", "Altri prodotti"],
      "Los más vendidos": ["Best sellers", "Mais vendidos", "I più venduti"], "Más vendido": ["Best seller", "Mais vendido", "Più venduto"],
      "Lo que más se llevan nuestros clientes.": ["What our customers buy the most.", "O que nossos clientes mais levam.", "Ciò che i nostri clienti comprano di più."],
      "Anteriores": ["Previous", "Anteriores", "Precedenti"], "Siguientes": ["Next", "Seguintes", "Successivi"],
      "Ofertas de la semana": ["Deals of the week", "Ofertas da semana", "Offerte della settimana"],
      "Ver ofertas anteriores": ["See previous deals", "Ver ofertas anteriores", "Vedi offerte precedenti"], "Ver más ofertas": ["See more deals", "Ver mais ofertas", "Vedi altre offerte"],
      "Promociones": ["Promotions", "Promoções", "Promozioni"], "Promo": ["Deal", "Promo", "Promo"], "Ver productos": ["See products", "Ver produtos", "Vedi prodotti"],
      "1 producto": ["1 product", "1 produto", "1 prodotto"],
      "Servicios en la farmacia": ["Services at the pharmacy", "Serviços na farmácia", "Servizi in farmacia"],
      "Escríbenos para reservar tu turno.": ["Message us to book your turn.", "Escreva para reservar seu horário.", "Scrivici per prenotare il tuo turno."],
      "Reservar": ["Book", "Reservar", "Prenota"],
      "¿No encuentras tu medicina?": ["Can't find your medicine?", "Não encontra seu remédio?", "Non trovi il tuo farmaco?"],
      "Pregúntanos: si no la tenemos, te decimos cuándo llega o te damos una opción con el mismo componente.": ["Ask us: if we don't have it, we'll tell you when it arrives or offer an option with the same active ingredient.", "Pergunte: se não tivermos, dizemos quando chega ou damos uma opção com o mesmo componente.", "Chiedici: se non ce l'abbiamo, ti diciamo quando arriva o ti diamo un'alternativa con lo stesso principio attivo."],
      "Preguntar por WhatsApp": ["Ask on WhatsApp", "Perguntar pelo WhatsApp", "Chiedi su WhatsApp"],
      "Escríbenos: te decimos si lo tenemos o te damos una opción con el mismo componente.": ["Message us: we'll tell you if we have it or offer an option with the same active ingredient.", "Escreva: dizemos se temos ou damos uma opção com o mesmo componente.", "Scrivici: ti diciamo se ce l'abbiamo o ti diamo un'alternativa con lo stesso principio attivo."],
      "La farmacia": ["The pharmacy", "A farmácia", "La farmacia"], "Síguenos": ["Follow us", "Siga-nos", "Seguici"],
      "Farmacéutico responsable": ["Pharmacist in charge", "Farmacêutico responsável", "Farmacista responsabile"],
      "La información de esta página no reemplaza la consulta médica. Antes de tomar un medicamento, lee sus indicaciones y consulta a tu médico o farmacéutico.": ["The information on this page doesn't replace a medical consultation. Before taking a medicine, read its instructions and ask your doctor or pharmacist.", "As informações desta página não substituem a consulta médica. Antes de tomar um remédio, leia a bula e consulte seu médico ou farmacêutico.", "Le informazioni di questa pagina non sostituiscono il consulto medico. Prima di prendere un farmaco, leggi le indicazioni e chiedi al tuo medico o farmacista."],
      "Pronto publicaremos nuestros productos.": ["We'll publish our products soon.", "Em breve publicaremos nossos produtos.", "Presto pubblicheremo i nostri prodotti."],
      // Tarjetas y ficha
      "Genérico": ["Generic", "Genérico", "Generico"], "Con récipe": ["Prescription", "Com receita", "Con ricetta"], "Controlado": ["Controlled", "Controlado", "Controllato"],
      "Agotado": ["Sold out", "Esgotado", "Esaurito"], "Agregar": ["Add", "Adicionar", "Aggiungi"], "Uno menos": ["One less", "Um a menos", "Uno in meno"], "Uno más": ["One more", "Mais um", "Uno in più"],
      "Elegir presentación": ["Choose size", "Escolher apresentação", "Scegli confezione"], "En tu pedido": ["In your order", "No seu pedido", "Nel tuo ordine"],
      "desde": ["from", "a partir de", "da"], "Consultar": ["Ask", "Consultar", "Chiedi"], "Solo en la farmacia": ["In-store only", "Só na farmácia", "Solo in farmacia"],
      "Ver detalles": ["See details", "Ver detalhes", "Vedi dettagli"], "Producto": ["Product", "Produto", "Prodotto"], "Listo": ["Done", "Pronto", "Fatto"],
      "Componente:": ["Active ingredient:", "Componente:", "Principio attivo:"], "Para qué se usa": ["What it's for", "Para que serve", "A cosa serve"],
      "Elige la presentación": ["Choose the size", "Escolha a apresentação", "Scegli la confezione"], "Presentación": ["Size", "Apresentação", "Confezione"], "Precio": ["Price", "Preço", "Prezzo"],
      "Con el mismo componente": ["Same active ingredient", "Com o mesmo componente", "Stesso principio attivo"],
      "De la más económica a la más cara.": ["From cheapest to most expensive.", "Da mais barata à mais cara.", "Dalla più economica alla più cara."],
      "¿Dudas sobre este producto?": ["Questions about this product?", "Dúvidas sobre este produto?", "Dubbi su questo prodotto?"],
      "Pregúntale al farmacéutico": ["Ask the pharmacist", "Pergunte ao farmacêutico", "Chiedi al farmacista"],
      "Medicamento controlado: solo se despacha en la farmacia, con el récipe original.": ["Controlled medicine: only dispensed at the pharmacy, with the original prescription.", "Medicamento controlado: só é entregue na farmácia, com a receita original.", "Farmaco controllato: si dispensa solo in farmacia, con la ricetta originale."],
      "Se vende con récipe médico. Al pedirlo, envía la foto del récipe por WhatsApp y muestra el original al recibir.": ["Sold with a prescription. When you order it, send a photo of the prescription on WhatsApp and show the original on delivery.", "Vendido com receita médica. Ao pedir, envie a foto da receita pelo WhatsApp e mostre a original ao receber.", "Si vende con ricetta medica. Quando lo ordini, manda la foto della ricetta su WhatsApp e mostra l'originale alla consegna."],
      "Se vende con récipe médico. Escríbenos para saber si lo tenemos y retíralo en la farmacia con tu récipe.": ["Sold with a prescription. Message us to check if we have it and pick it up at the pharmacy with your prescription.", "Vendido com receita médica. Escreva para saber se temos e retire na farmácia com sua receita.", "Si vende con ricetta medica. Scrivici per sapere se ce l'abbiamo e ritiralo in farmacia con la tua ricetta."],
      // Pedido
      "Ver mi pedido": ["View my order", "Ver meu pedido", "Vedi il mio ordine"], "Tu pedido": ["Your order", "Seu pedido", "Il tuo ordine"], "Cerrar": ["Close", "Fechar", "Chiudi"],
      "Productos con récipe médico:": ["Prescription products:", "Produtos com receita médica:", "Prodotti con ricetta medica:"],
      "Tengo el récipe médico: envío la foto por WhatsApp y muestro el récipe original al recibir.": ["I have the prescription: I'll send the photo on WhatsApp and show the original on delivery.", "Tenho a receita médica: envio a foto pelo WhatsApp e mostro a receita original ao receber.", "Ho la ricetta medica: mando la foto su WhatsApp e mostro l'originale alla consegna."],
      "Confirma que tienes el récipe médico.": ["Confirm that you have the prescription.", "Confirme que tem a receita médica.", "Conferma di avere la ricetta medica."],
      "Envía también la foto de tu récipe en el chat.": ["Also send the photo of your prescription in the chat.", "Envie também a foto da sua receita no chat.", "Manda anche la foto della ricetta nella chat."],
      "¿Cómo lo quieres?": ["How do you want it?", "Como você quer?", "Come lo vuoi?"], "Delivery": ["Delivery", "Entrega", "Consegna"], "Paso a buscarlo": ["I'll pick it up", "Vou buscar", "Passo a ritirarlo"],
      "Compro en la farmacia": ["I'll buy at the pharmacy", "Compro na farmácia", "Compro in farmacia"],
      "Tu nombre": ["Your name", "Seu nome", "Il tuo nome"], "Ej: María González": ["E.g. Mary Smith", "Ex.: Maria Silva", "Es.: Maria Rossi"], "Dirección de entrega": ["Delivery address", "Endereço de entrega", "Indirizzo di consegna"],
      "Calle, casa o edificio, punto de referencia": ["Street, house or building, landmark", "Rua, casa ou prédio, ponto de referência", "Via, casa o palazzo, punto di riferimento"],
      "¿Necesitas algo que no está en la lista?": ["Need something that's not on the list?", "Precisa de algo que não está na lista?", "Ti serve qualcosa che non è nella lista?"],
      "Ej: Un jarabe para la tos de niños": ["E.g. a children's cough syrup", "Ex.: Um xarope para tosse infantil", "Es.: Uno sciroppo per la tosse per bambini"],
      "Si lo tenemos, te lo sumamos y te confirmamos el precio por WhatsApp.": ["If we have it, we'll add it and confirm the price on WhatsApp.", "Se tivermos, somamos e confirmamos o preço pelo WhatsApp.", "Se ce l'abbiamo, lo aggiungiamo e ti confermiamo il prezzo su WhatsApp."],
      "Notas (opcional)": ["Notes (optional)", "Observações (opcional)", "Note (facoltative)"], "Ej: Llamar al llegar": ["E.g. Call when you arrive", "Ex.: Ligar ao chegar", "Es.: Chiamare all'arrivo"],
      "Enviar pedido por WhatsApp": ["Send order on WhatsApp", "Enviar pedido pelo WhatsApp", "Invia ordine su WhatsApp"], "Seguir comprando": ["Keep shopping", "Continuar comprando", "Continua a comprare"],
      "Tu pedido está vacío": ["Your order is empty", "Seu pedido está vazio", "Il tuo ordine è vuoto"], "Agrega productos con el botón verde.": ["Add products with the green button.", "Adicione produtos com o botão verde.", "Aggiungi prodotti con il pulsante verde."],
      "Agregado al pedido": ["Added to your order", "Adicionado ao pedido", "Aggiunto all'ordine"],
      "Productos": ["Products", "Produtos", "Prodotti"], "Gratis": ["Free", "Grátis", "Gratis"], "Total": ["Total", "Total", "Totale"], "Se confirma por WhatsApp": ["Confirmed on WhatsApp", "Confirmado pelo WhatsApp", "Confermato su WhatsApp"],
      "¡Ya tienes delivery gratis!": ["You've got free delivery!", "Você já tem entrega grátis!", "Hai la consegna gratuita!"], "El delivery gratis es dentro de nuestra zona": ["Free delivery is within our area", "A entrega grátis é dentro da nossa área", "La consegna gratuita è nella nostra zona"],
      "Agrega al menos un producto.": ["Add at least one product.", "Adicione pelo menos um produto.", "Aggiungi almeno un prodotto."], "Escribe tu nombre para el pedido.": ["Enter your name for the order.", "Escreva seu nome para o pedido.", "Scrivi il tuo nome per l'ordine."],
      "Escribe la dirección de entrega.": ["Enter the delivery address.", "Escreva o endereço de entrega.", "Scrivi l'indirizzo di consegna."], "Elige cómo vas a pagar.": ["Choose how you'll pay.", "Escolha como vai pagar.", "Scegli come pagherai."],
      "En la vista previa no se envían pedidos.": ["Orders aren't sent from the preview.", "Na pré-visualização não se enviam pedidos.", "Dall'anteprima non si inviano ordini."],
      "Puedes enviar tu pedido y te respondemos apenas abramos.": ["You can send your order and we'll reply as soon as we open.", "Você pode enviar seu pedido e respondemos assim que abrirmos.", "Puoi inviare l'ordine e ti rispondiamo appena apriamo."],
      "¡Ya casi!": ["Almost there!", "Quase lá!", "Ci siamo quasi!"], "Se abrió WhatsApp con tu pedido. Toca enviar en el chat para que te lo confirmemos.": ["WhatsApp opened with your order. Tap send in the chat so we can confirm it.", "O WhatsApp abriu com seu pedido. Toque em enviar no chat para confirmarmos.", "WhatsApp si è aperto con il tuo ordine. Tocca invia nella chat per la conferma."],
      "Abrir WhatsApp otra vez": ["Open WhatsApp again", "Abrir o WhatsApp de novo", "Apri di nuovo WhatsApp"], "Empezar otra compra": ["Start another order", "Começar outra compra", "Inizia un altro ordine"], "Listo para otra compra": ["Ready for another order", "Pronto para outra compra", "Pronto per un altro ordine"],
      // Datos de muestra: portada, departamentos, categorías, carteles y servicios
      "Tu salud, cerca de casa": ["Your health, close to home", "Sua saúde, perto de casa", "La tua salute, vicino a casa"], "Delivery en toda la ciudad": ["Delivery all over the city", "Entrega em toda a cidade", "Consegna in tutta la città"],
      "Medicinas, cuidado personal, belleza, bebés, snacks y mascotas. Arma tu pedido y envíalo por WhatsApp.": ["Medicines, personal care, beauty, babies, snacks and pets. Build your order and send it on WhatsApp.", "Remédios, cuidados pessoais, beleza, bebês, snacks e pets. Monte seu pedido e envie pelo WhatsApp.", "Farmaci, cura personale, bellezza, neonati, snack e animali. Prepara il tuo ordine e invialo su WhatsApp."],
      "Medicinas": ["Medicines", "Remédios", "Farmaci"], "Cuidado personal": ["Personal care", "Cuidados pessoais", "Cura personale"], "Cabello": ["Hair", "Cabelo", "Capelli"],
      "Maquillaje": ["Makeup", "Maquiagem", "Trucco"], "Bebés y mamás": ["Babies and moms", "Bebês e mamães", "Neonati e mamme"], "Snacks y bebidas": ["Snacks and drinks", "Snacks e bebidas", "Snack e bevande"],
      "Mascotas": ["Pets", "Pets", "Animali"], "Salud en casa": ["Health at home", "Saúde em casa", "Salute in casa"],
      "Dolor y fiebre": ["Pain and fever", "Dor e febre", "Dolore e febbre"], "Gripe y alergia": ["Cold and allergy", "Gripe e alergia", "Influenza e allergia"], "Estómago": ["Stomach", "Estômago", "Stomaco"],
      "Tensión y diabetes": ["Blood pressure and diabetes", "Pressão e diabetes", "Pressione e diabete"], "Antibióticos": ["Antibiotics", "Antibióticos", "Antibiotici"], "Vitaminas": ["Vitamins", "Vitaminas", "Vitamine"],
      "Cuidado de la piel": ["Skin care", "Cuidados com a pele", "Cura della pelle"], "Higiene personal": ["Personal hygiene", "Higiene pessoal", "Igiene personale"],
      "Champú y acondicionador": ["Shampoo and conditioner", "Xampu e condicionador", "Shampoo e balsamo"], "Tintes y peinado": ["Hair dye and styling", "Tinturas e penteado", "Tinte e styling"],
      "Rostro": ["Face", "Rosto", "Viso"], "Ojos, labios y uñas": ["Eyes, lips and nails", "Olhos, lábios e unhas", "Occhi, labbra e unghie"],
      "Pañales y cuidado": ["Diapers and care", "Fraldas e cuidados", "Pannolini e cura"], "Teteros y fórmulas": ["Bottles and formula", "Mamadeiras e fórmulas", "Biberon e latte in polvere"],
      "Snacks": ["Snacks", "Snacks", "Snack"], "Bebidas": ["Drinks", "Bebidas", "Bevande"],
      "Comida para perros": ["Dog food", "Ração para cães", "Cibo per cani"], "Comida para gatos": ["Cat food", "Ração para gatos", "Cibo per gatti"], "Cuidado de tu mascota": ["Pet care", "Cuidados com seu pet", "Cura del tuo animale"],
      "Primeros auxilios": ["First aid", "Primeiros socorros", "Primo soccorso"], "Equipos médicos": ["Medical devices", "Equipamentos médicos", "Dispositivi medici"],
      "Se venden con récipe médico.": ["Sold with a prescription.", "Vendidos com receita médica.", "Si vendono con ricetta medica."], "Solo con récipe médico.": ["Prescription only.", "Só com receita médica.", "Solo con ricetta medica."],
      "20% en snacks": ["20% off snacks", "20% em snacks", "20% sugli snack"],
      "Galletas, chocolates y papas para el antojo, solo por esta semana.": ["Cookies, chocolate and chips for your cravings, this week only.", "Biscoitos, chocolates e batatinhas para a vontade, só nesta semana.", "Biscotti, cioccolato e patatine per la voglia, solo questa settimana."],
      "15% en comida para perros": ["15% off dog food", "15% em ração para cães", "15% sul cibo per cani"],
      "En el alimento y los premios para perros. Tu mascota también se cuida aquí.": ["On dog food and treats. Your pet is cared for here too.", "Na ração e nos petiscos para cães. Seu pet também se cuida aqui.", "Su cibo e snack per cani. Anche il tuo animale si cura qui."],
      "Semana del cabello": ["Hair week", "Semana do cabelo", "Settimana dei capelli"],
      "Por tu compra de champú o tinte, te regalamos una muestra de crema para peinar.": ["Buy shampoo or hair dye and get a free styling cream sample.", "Na compra de xampu ou tintura, ganhe uma amostra de creme para pentear.", "Con l'acquisto di shampoo o tinta, ti regaliamo un campione di crema per lo styling."],
      "Toma de tensión arterial": ["Blood pressure check", "Medição de pressão arterial", "Misurazione della pressione"], "Glucometría": ["Blood sugar test", "Teste de glicemia", "Misurazione della glicemia"],
      "Colocación de inyectables": ["Injections", "Aplicação de injeções", "Iniezioni"], "Nebulización": ["Nebulization", "Nebulização", "Aerosol"],
      "En 5 minutos, sin cita.": ["In 5 minutes, no appointment.", "Em 5 minutos, sem hora marcada.", "In 5 minuti, senza appuntamento."], "El azúcar en la sangre, con una gota.": ["Your blood sugar, with one drop.", "O açúcar no sangue, com uma gota.", "Lo zucchero nel sangue, con una goccia."],
      "Trae tu récipe y tu medicamento.": ["Bring your prescription and your medicine.", "Traga sua receita e seu remédio.", "Porta la ricetta e il farmaco."], "Con tu medicamento o el nuestro.": ["With your medicine or ours.", "Com o seu remédio ou o nosso.", "Con il tuo farmaco o il nostro."],
    };
    const PAT = [
      [/^Genérico desde (.+)$/, ["Generic from $1", "Genérico a partir de $1", "Generico da $1"]],
      [/^(\d+) presentaciones$/, ["$1 sizes", "$1 apresentações", "$1 confezioni"]],
      [/^(\d+) productos$/, ["$1 products", "$1 produtos", "$1 prodotti"]],
      [/^Promociones en (.+)$/, ["Promotions in $1", "Promoções em $1", "Promozioni in $1"]],
      [/^Hasta el (.+)$/, ["Until $1", "Até $1", "Fino al $1"]],
      [/^Hasta -(\d+)%$/, ["Up to -$1%", "Até -$1%", "Fino a -$1%"]],
      [/^Te faltan (.+) para el delivery gratis$/, ["$1 more for free delivery", "Faltam $1 para a entrega grátis", "Ti mancano $1 per la consegna gratuita"]],
      [/^Delivery gratis en compras desde (.+)$/, ["Free delivery on orders from $1", "Entrega grátis em compras a partir de $1", "Consegna gratuita per ordini da $1"]],
      [/^Código de tu pedido: (\w+)$/, ["Your order code: $1", "Código do seu pedido: $1", "Codice del tuo ordine: $1"]],
      [/^(Agregar|Uno menos|Uno más|Ver mi pedido|En tu pedido|Ver detalles|Consultar|Reservar|Ver productos): (.+)$/, (m) => EU.t(m[1]) + ": " + m[2]],
      [/^Resultados para “(.+)”$/, ["Results for “$1”", "Resultados para “$1”", "Risultati per “$1”"]],
      [/^No encontramos “(.+)”$/, ["We couldn't find “$1”", "Não encontramos “$1”", "Non abbiamo trovato “$1”"]],
      [/^Tasa del día: Bs (.+) por dólar$/, ["Today's rate: Bs $1 per dollar", "Taxa do dia: Bs $1 por dólar", "Tasso del giorno: Bs $1 per dollaro"]],
    ];
    EU.idiomaAgregar(D, PAT);
  }
});
