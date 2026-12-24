/* Lee la lista de productos de un archivo o de un texto pegado, sin librerías y sin mandar nada a ningún lado:
   - EU.leerLista(archivo) → { bloques } de un Excel (.xlsx), un Word (.docx), un .csv o un texto.
   - EU.leerTextoLista(texto) → lo mismo, de lo que el dueño pegó.
   - EU.productosDeBloques(bloques, op) → { productos, columnas, mapa, muestra }.
   Un bloque es { filas: [[celda…]] } (una tabla) o { lineas: ["Harina 1 kg - 1,20$"] } (texto corrido).
   Una celda es un texto o { n, m }: un número y, si el formato lo dice, su moneda («bs»). */
(function () {
  "use strict";
  const EU = (window.EU = window.EU || {});
  const MAX_ARCHIVO = 10 * 1024 * 1024, MAX_ADENTRO = 80 * 1024 * 1024, MAX_FILAS = 5000;
  const falla = (t) => Object.assign(new Error(t), { paraElDueno: true });

  /* ---------- Descomprimir (inflate). Los navegadores viejos no traen DecompressionStream ---------- */
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const ORDEN = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function arbol(largos) {
    const cuenta = new Uint16Array(16), pos = new Uint16Array(16), simbolos = new Uint16Array(largos.length);
    for (const l of largos) cuenta[l]++;
    cuenta[0] = 0;
    for (let i = 1; i < 16; i++) pos[i] = pos[i - 1] + cuenta[i - 1];
    largos.forEach((l, i) => { if (l) simbolos[pos[l]++] = i; });
    return { cuenta, simbolos };
  }
  let FIJOS = null;
  function inflar(d, tam) {
    const out = new Uint8Array(tam);
    let o = 0, p = 0, buf = 0, nb = 0;
    const bits = (n) => {
      while (nb < n) { if (p >= d.length) throw new Error("datos cortados"); buf |= d[p++] << nb; nb += 8; }
      const v = buf & ((1 << n) - 1); buf >>>= n; nb -= n; return v;
    };
    const simbolo = (a) => {
      let cod = 0, prim = 0, idx = 0;
      for (let l = 1; l < 16; l++) {
        cod |= bits(1);
        const c = a.cuenta[l];
        if (cod - c < prim) return a.simbolos[idx + (cod - prim)];
        idx += c; prim = (prim + c) << 1; cod <<= 1;
      }
      throw new Error("código dañado");
    };
    let fin = 0;
    while (!fin) {
      fin = bits(1);
      const tipo = bits(2);
      if (tipo === 0) {
        buf = 0; nb = 0;
        const n = d[p] | (d[p + 1] << 8); p += 4;
        if (p + n > d.length || o + n > tam) throw new Error("datos cortados");
        out.set(d.subarray(p, p + n), o); o += n; p += n;
        continue;
      }
      if (tipo === 3) throw new Error("bloque dañado");
      let L, D;
      if (tipo === 1) {
        if (!FIJOS) {
          const l = [];
          for (let i = 0; i < 288; i++) l.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8);
          FIJOS = [arbol(l), arbol(new Array(30).fill(5))];
        }
        [L, D] = FIJOS;
      } else {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, lc = new Array(19).fill(0), l = [];
        for (let i = 0; i < nc; i++) lc[ORDEN[i]] = bits(3);
        const C = arbol(lc);
        while (l.length < nl + nd) {
          const s = simbolo(C);
          if (s < 16) { l.push(s); continue; }
          const v = s === 16 ? l[l.length - 1] : 0;
          let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7);
          while (r--) l.push(v);
        }
        L = arbol(l.slice(0, nl)); D = arbol(l.slice(nl, nl + nd));
      }
      for (;;) {
        const s = simbolo(L);
        if (s === 256) break;
        if (s < 256) { if (o >= tam) throw new Error("datos de más"); out[o++] = s; continue; }
        const n = LB[s - 257] + bits(LE[s - 257]), sd = simbolo(D), dist = DB[sd] + bits(DE[sd]);
        if (dist > o || o + n > tam) throw new Error("datos dañados");
        for (let i = 0; i < n; i++, o++) out[o] = out[o - dist];
      }
    }
    return out.subarray(0, o);
  }

  /* ---------- ZIP: un .xlsx y un .docx son carpetas comprimidas ---------- */
  function abrirZip(u8) {
    const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let fin = u8.length - 22;
    const tope = Math.max(0, fin - 65535);
    while (fin >= tope && v.getUint32(fin, true) !== 0x06054b50) fin--;
    if (fin < tope) throw new Error("no es un zip");
    const entradas = new Map();
    let p = v.getUint32(fin + 16, true), usado = 0;
    for (let i = v.getUint16(fin + 10, true); i > 0; i--) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error("zip dañado");
      const nom = v.getUint16(p + 28, true);
      entradas.set(new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nom)).replace(/\\/g, "/"),
        { metodo: v.getUint16(p + 10, true), comp: v.getUint32(p + 20, true), tam: v.getUint32(p + 24, true), off: v.getUint32(p + 42, true) });
      p += 46 + nom + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return {
      tiene: (n) => entradas.has(n),
      xml(n) {
        const e = entradas.get(n);
        if (!e) return null;
        usado += e.tam;
        if (usado > MAX_ADENTRO) throw falla("Ese archivo es demasiado grande. Divide la lista en dos y súbelas una por una.");
        const ini = e.off + 30 + v.getUint16(e.off + 26, true) + v.getUint16(e.off + 28, true);
        const d = u8.subarray(ini, ini + e.comp);
        const doc = new DOMParser().parseFromString(new TextDecoder().decode(e.metodo === 0 ? d : inflar(d, e.tam)), "application/xml");
        if (doc.getElementsByTagName("parsererror").length) throw new Error("xml dañado");
        return doc;
      },
    };
  }
  const todos = (n, nombre) => Array.from(n.getElementsByTagNameNS("*", nombre));
  const hijos = (n, nombre) => Array.from(n.children).filter((x) => x.localName === nombre);

  /* ---------- Excel ---------- */
  const numCol = (ref) => { let n = 0; for (const c of String(ref || "").replace(/[^A-Z]/gi, "").toUpperCase()) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };
  // El texto de una celda, sin la guía de pronunciación (rPh)
  const textoSi = (si) => todos(si, "t").filter((t) => !(t.parentNode && t.parentNode.localName === "rPh")).map((t) => t.textContent).join("");
  function deExcel(zip) {
    const libro = zip.xml("xl/workbook.xml");
    if (!libro) throw new Error("no es un Excel");
    const rels = new Map();
    const xr = zip.xml("xl/_rels/workbook.xml.rels");
    if (xr) todos(xr, "Relationship").forEach((r) => {
      const t = r.getAttribute("Target") || "";
      rels.set(r.getAttribute("Id"), t.startsWith("/") ? t.slice(1) : "xl/" + t.replace(/^\.\//, ""));
    });
    const xs = zip.xml("xl/sharedStrings.xml");
    const textos = xs ? hijos(xs.documentElement, "si").map(textoSi) : [];
    // Los formatos que escriben «Bs» al lado del número: esa columna no está en dólares
    const enBs = new Set(), xe = zip.xml("xl/styles.xml");
    if (xe) {
      const fmts = new Map(todos(xe, "numFmt").map((f) => [f.getAttribute("numFmtId"), f.getAttribute("formatCode") || ""]));
      const xfs = todos(xe, "cellXfs")[0];
      if (xfs) hijos(xfs, "xf").forEach((x, i) => { if (/\bbs|bol[ií]var|\bves\b/i.test((fmts.get(x.getAttribute("numFmtId")) || "").replace(/["\\[\]$]/g, " "))) enBs.add(String(i)); });
    }
    const bloques = [];
    todos(libro, "sheet").forEach((s) => {
      if (/hidden/i.test(s.getAttribute("state") || "")) return;
      const id = Array.from(s.attributes).find((a) => a.localName === "id" && a.name !== "id");
      const hoja = zip.xml(rels.get(id && id.value) || "");
      if (!hoja) return;
      const filas = [];
      for (const r of todos(hoja, "row")) {
        if (filas.length >= MAX_FILAS) break;
        const fila = [];
        let sig = 0;
        hijos(r, "c").forEach((c) => {
          const k = c.getAttribute("r") ? numCol(c.getAttribute("r")) : sig;
          sig = k + 1;
          if (k < 0 || k > 60) return;
          const t = c.getAttribute("t"), v = hijos(c, "v")[0], is = hijos(c, "is")[0];
          let x = "";
          if (t === "inlineStr") x = is ? textoSi(is) : "";
          else if (!v || t === "e" || t === "b") x = "";
          else if (t === "s") x = textos[Number(v.textContent)] || "";
          else if (t === "str") x = v.textContent;
          else { const n = Number(v.textContent); x = Number.isFinite(n) ? { n, m: enBs.has(c.getAttribute("s")) ? "bs" : "" } : ""; }
          fila[k] = typeof x === "string" ? limpio(x) : x;
        });
        for (let i = 0; i < fila.length; i++) if (fila[i] == null) fila[i] = "";
        filas.push(fila);
      }
      if (filas.some((f) => f.some(Boolean))) bloques.push({ filas, nombre: s.getAttribute("name") || "" });
    });
    return bloques;
  }

  /* ---------- Word: párrafos y tablas en el orden en que están ---------- */
  function deWord(zip) {
    const doc = zip.xml("word/document.xml");
    const cuerpo = doc && todos(doc, "body")[0];
    if (!cuerpo) throw new Error("no es un Word");
    const texto = (n) => {
      let t = "";
      for (const x of n.children) {
        if (x.localName === "t") t += x.textContent;
        else if (x.localName === "tab") { if (x.parentNode.localName === "r") t += "\t"; }
        else if (x.localName === "br" || x.localName === "cr") t += "\n";
        else if (x.localName !== "Fallback" && x.localName !== "del" && !/Pr$/.test(x.localName)) t += texto(x);
      }
      return t;
    };
    const bloques = [];
    const linea = (t) => {
      let b = bloques[bloques.length - 1];
      if (!b || !b.lineas) bloques.push((b = { lineas: [] }));
      t.split("\n").forEach((x) => b.lineas.push(x));
    };
    const recorrer = (n) => {
      for (const x of n.children) {
        if (x.localName === "p") linea(texto(x));
        else if (x.localName === "tbl") {
          bloques.push({ filas: hijos(x, "tr").slice(0, MAX_FILAS).map((tr) => {
            const fila = [];
            hijos(tr, "tc").forEach((tc) => {
              fila.push(limpio(todos(tc, "p").map(texto).join(" ")));
              const s = todos(tc, "gridSpan")[0];
              for (let i = Number(s && s.getAttributeNS(s.namespaceURI, "val")) || 1; i > 1; i--) fila.push("");
            });
            return fila;
          }) });
        } else if (x.localName === "sdt" || x.localName === "sdtContent") recorrer(x);
      }
    };
    recorrer(cuerpo);
    return bloques;
  }

  /* ---------- Texto: .csv, .txt o lo que se pegó ---------- */
  const limpio = (t) => String(t == null ? "" : t).replace(/[\u00a0\u2007\u202f]/g, " ").replace(/[\u200b-\u200d\ufeff\u2060]/g, "").replace(/[ \t\r\n]+/g, " ").trim();
  function decodificar(u8) {
    if (u8[0] === 0xff && u8[1] === 0xfe) return new TextDecoder("utf-16le").decode(u8);
    if (u8[0] === 0xfe && u8[1] === 0xff) return new TextDecoder("utf-16be").decode(u8);
    try { return new TextDecoder("utf-8", { fatal: true }).decode(u8); } catch (_) { return new TextDecoder("windows-1252").decode(u8); }
  }
  function partir(t, sep) {
    const filas = [];
    let fila = [], x = "", com = false;
    for (let i = 0; i < t.length && filas.length < MAX_FILAS; i++) {
      const c = t[i];
      if (com) { if (c === '"') { if (t[i + 1] === '"') { x += '"'; i++; } else com = false; } else x += c; }
      else if (c === '"' && !x.trim()) { com = true; x = ""; }
      else if (c === sep) { fila.push(limpio(x)); x = ""; }
      else if (c === "\n") { fila.push(limpio(x)); filas.push(fila); fila = []; x = ""; }
      else x += c;
    }
    if (x || fila.length) { fila.push(limpio(x)); filas.push(fila); }
    return filas;
  }
  // Con qué se separan las columnas: lo que se repite igual en casi todas las líneas («» si es texto corrido)
  function separador(t, posibles) {
    const lineas = t.split("\n").filter((l) => l.trim()).slice(0, 60);
    if (!lineas.length) return "";
    for (const s of posibles) if (lineas.filter((l) => l.includes(s)).length >= Math.max(1, lineas.length * 0.6)) return s;
    return "";
  }
  function deTexto(t, csv) {
    t = String(t || "").replace(/\r\n?/g, "\n").replace(/^\ufeff/, "");
    if (!t.trim()) return [];
    const m = /^sep=(.)\n/i.exec(t); // la primera línea que pone Excel para decir el separador
    if (m) return [{ filas: partir(t.slice(m[0].length), m[1]) }];
    const s = separador(t, csv ? ["\t", ";", ",", "|"] : ["\t", ";", "|"]);
    return s ? [{ filas: partir(t, s) }] : [{ lineas: t.split("\n").slice(0, MAX_FILAS) }];
  }
  function deHtml(t) {
    const doc = new DOMParser().parseFromString(t, "text/html");
    return Array.from(doc.querySelectorAll("table")).filter((x) => !x.querySelector("table"))
      .map((x) => ({ filas: Array.from(x.rows).slice(0, MAX_FILAS).map((r) => Array.from(r.cells).map((c) => limpio(c.textContent))) }));
  }

  EU.leerTextoLista = (t) => deTexto(t, false);
  EU.leerLista = async function (archivo) {
    if (archivo.size > MAX_ARCHIVO) throw falla("Ese archivo pesa más de 10 MB. Quítale las fotos o copia la lista y pégala.");
    const u8 = new Uint8Array(await archivo.arrayBuffer());
    if (!u8.length) throw falla("Ese archivo está vacío.");
    const ini = String.fromCharCode(...u8.subarray(0, 8));
    if (ini.startsWith("%PDF")) throw falla("Un PDF no se puede leer así. Ábrelo, copia la lista y pégala aquí, o súbele una foto.");
    if (ini.startsWith("\xd0\xcf\x11\xe0")) throw falla("Ese archivo es de una versión vieja de Excel o Word, o tiene clave. Ábrelo, guárdalo como .xlsx o .docx y súbelo otra vez, o copia la lista y pégala aquí.");
    if (ini.startsWith("PK")) {
      try {
        const zip = abrirZip(u8);
        if (zip.tiene("xl/workbook.xml")) return deExcel(zip);
        if (zip.tiene("word/document.xml")) return deWord(zip);
      } catch (e) { if (e && e.paraElDueno) throw e; throw falla("No pudimos abrir ese archivo: puede estar dañado. Copia la lista y pégala aquí."); }
      throw falla("Ese archivo no es de Excel ni de Word. Guárdalo como .xlsx o .docx, o copia la lista y pégala aquí.");
    }
    if (/^image\//.test(archivo.type)) throw falla("Eso es una foto. Usa el botón de la foto para leerla con IA.");
    const t = decodificar(u8);
    if (/\u0000/.test(t)) throw falla("Ese archivo no es de Excel ni de Word. Guárdalo como .xlsx o .docx, o copia la lista y pégala aquí.");
    return /^\s*</.test(t) && /<table/i.test(t) ? deHtml(t) : deTexto(t, !/\.txt$/i.test(archivo.name || ""));
  };

  /* ---------- Precios ---------- */
  const sinAcento = (t) => limpio(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const RE_BS = "bs\\.?\\s?[sdf]?\\.?(?![a-z])|bol[ií]var(?:es)?|ves(?![a-z])";
  const RE_MIA = "us\\$|usd|u\\$d|\\$|€|eur(?:os?)?(?![a-z])|cop(?![a-z])|clp(?![a-z])|ars(?![a-z])|ref\\.?(?![a-z])|d[oó]lar(?:es)?";
  const RE_NUM = "\\d[\\d.,]*\\d|\\d";
  const CON_MONEDA = "(?:(" + RE_BS + ")|(" + RE_MIA + "))\\s*:?\\s*(" + RE_NUM + ")|(" + RE_NUM + ")\\s*(?:(" + RE_BS + ")|(" + RE_MIA + "))(?!\\d)";
  const redondo = (n) => { const d = EU.pais && EU.pais.decimales === 0 ? 1 : 100; return Math.round((Number(n) + Number.EPSILON) * d) / d; };
  // El monto con su moneda dentro de un texto. Con dólares y bolívares juntos («5$ / Bs 180»), el de dólares.
  function montoEn(t) {
    const re = new RegExp(CON_MONEDA, "gi");
    let m, bs = null;
    while ((m = re.exec(t))) {
      // «jueves 5» no son bolívares: la moneda no puede ser el final de otra palabra
      if (m[3] && /^[a-z]/i.test(m[0]) && m.index && /[a-záéíóúñ]/i.test(t[m.index - 1])) { re.lastIndex = m.index + 1; continue; }
      const n = EU.leerDinero(m[3] || m[4]);
      if (!Number.isFinite(n)) continue;
      const x = { n: redondo(n), bs: !!(m[1] || m[5]), ini: m.index, fin: m.index + m[0].length };
      if (!x.bs) return x;
      bs = bs || x;
    }
    return bs;
  }
  // El precio de una celda: { n, bs } o null
  function precioDe(c) {
    if (c && typeof c === "object") return Number.isFinite(c.n) ? { n: redondo(c.n), bs: c.m === "bs" } : null;
    const t = limpio(c);
    if (!t) return null;
    const m = montoEn(t);
    if (m) return m;
    if (!/^\d[\d.,]*$/.test(t)) return null;
    const n = EU.leerDinero(t);
    return Number.isFinite(n) ? { n: redondo(n), bs: false } : null;
  }
  const textoDe = (c) => (c && typeof c === "object" ? String(redondo(c.n)) : limpio(c));

  /* ---------- Qué es cada columna, por su título ---------- */
  const TITULOS = [
    ["nada", /^(costo|costos|precio (de )?(costo|compra)|cantidad|cant|cant\.|existencia|existencias|stock|inventario|disponible|total|subtotal|iva|%|ganancia|margen|n|no|nro|num|numero|#|foto|imagen|fecha|unidades|cost|quantity|qty|quantidade|estoque|quantita)\b/],
    ["precioMayor", /\bmayor\b|wholesale|atacado|ingrosso/],
    ["antes", /\b(antes|anterior|regular|tachado|before|antigo|prima)\b/],
    ["precio", /\b(precio|precios|pvp|p\.v\.p|valor|monto|importe|detal|tarifa|price|preco|prezzo)\b|^(ref|ref\.|usd|\$|us\$|€|dolares|bs|bs\.|bolivares)$/],
    ["codigo", /^(codigo|cod|cod\.|sku|referencia|codigo de barras?|barcode|code|codice)\b/],
    ["categoria", /^(categoria|categorias|rubro|seccion|departamento|tipo|linea|familia|pasillo|grupo|clase|category|section|sezione|secao)\b/],
    ["presentacion", /^(presentacion|contenido|medida|unidad|tamano|peso|formato|size|apresentacao|confezione)\b/],
    ["marca", /^(marca|laboratorio|brand)\b/],
    ["tallas", /^(tallas?|sizes|tamanhos|taglie)\b/],
    ["nombre", /^(nombres?|productos?|articulos?|items?|platos?|servicios?|prendas?|mercancia|repuestos?|bebidas?|tratamientos?|name|product|products|nome|produto|produtos|prodotto|prodotti|servico|servizio|piatto|prato)\b/],
    ["desc", /^(descripcion|descripciones|detalles?|ingredientes|caracteristicas|observacion(es)?|nota|description|descricao|descrizione)\b/],
  ];
  const queEs = (c) => { const t = typeof c === "string" ? sinAcento(c) : ""; if (!t || t.length > 40) return ""; const x = TITULOS.find((y) => y[1].test(t)); return x ? x[0] : ""; };

  function columnasPorTitulo(filas) {
    for (let i = 0; i < Math.min(filas.length, 20); i++) {
      const llenas = filas[i].filter(Boolean).length;
      if (llenas < 2 || filas[i].some((c) => typeof c === "object" && c)) continue;
      const tipos = filas[i].map(queEs);
      const unos = tipos.filter(Boolean).length;
      if (!(tipos.includes("nombre") || tipos.includes("desc")) || (unos < 2 && llenas > 2)) continue;
      const mapa = {};
      ["nombre", "desc", "categoria", "codigo", "presentacion", "marca", "tallas"].forEach((k) => { const j = tipos.indexOf(k); if (j >= 0) mapa[k] = j; });
      // «Código | Descripción | Precio»: ahí la descripción es el nombre
      if (mapa.nombre == null) { mapa.nombre = mapa.desc; delete mapa.desc; }
      // De varias columnas de precio, la que no está en bolívares y dice que es la de venta
      ["precio", "antes", "precioMayor"].forEach((k) => {
        const js = tipos.map((t, j) => (t === k ? j : -1)).filter((j) => j >= 0);
        if (!js.length) return;
        const nota = (j) => { const t = sinAcento(filas[i][j]); return (new RegExp(RE_BS).test(t) ? -4 : 0) + (/\$|usd|dolar|^ref/.test(t) ? 2 : 0) + (/venta|detal|pvp|publico|unidad|unitario/.test(t) ? 1 : 0); };
        mapa[k] = js.reduce((a, b) => (nota(b) > nota(a) ? b : a));
        if (nota(mapa[k]) < 0) (mapa.bs = mapa.bs || []).push(k);
      });
      return { fila: i, mapa };
    }
    return null;
  }
  // Sin títulos: el precio es la última columna de montos y el nombre, el primer texto que no se repite
  function columnasPorDatos(filas) {
    const n = Math.max(0, ...filas.map((f) => f.length)), mapa = {}, utiles = filas.filter((f) => f.filter(Boolean).length > 1);
    const base = utiles.length ? utiles : filas;
    const col = Array.from({ length: n }, (_, j) => {
      const v = base.map((f) => f[j]).filter(Boolean), textos = v.filter((c) => typeof c === "string" && /[a-záéíóúñ]{2}/i.test(c) && !precioDe(c));
      return { j, llenas: v.length, precios: v.filter((c) => { const p = precioDe(c); return p && !/^\d{6,}$/.test(textoDe(c)); }).length, textos: textos.length, distintos: new Set(textos.map(sinAcento)).size };
    });
    const montos = col.filter((c) => c.precios && c.precios >= c.llenas * 0.6 && c.llenas >= base.length * 0.3);
    const enDolares = montos.filter((c) => base.some((f) => { const p = precioDe(f[c.j]); return p && !p.bs; }));
    if (montos.length) mapa.precio = (enDolares.length ? enDolares : montos).slice(-1)[0].j;
    const textos = col.filter((c) => c.j !== mapa.precio && c.textos && c.textos >= c.llenas * 0.6);
    const nombre = textos.find((c) => c.llenas >= base.length * 0.5 && c.distintos > c.textos * 0.7) || textos[0];
    if (nombre) {
      mapa.nombre = nombre.j;
      const antes = textos.find((c) => c.j < nombre.j && c.distintos <= c.textos * 0.7);
      if (antes) mapa.categoria = antes.j;
      const despues = textos.find((c) => c.j > nombre.j);
      if (despues) mapa.desc = despues.j;
    }
    return { fila: -1, mapa };
  }

  function deTabla(filas, fijo, est) {
    const c = columnasPorTitulo(filas) || columnasPorDatos(filas);
    const mapa = fijo ? Object.assign({}, fijo, { bs: c.mapa.bs }) : c.mapa;
    const out = [];
    if (mapa.nombre == null) return { out, mapa, fila: c.fila };
    const cel = (f, k) => (mapa[k] == null ? "" : f[mapa[k]] || "");
    const datos = filas.slice(c.fila + 1);
    const solas = datos.filter((f) => f.filter(Boolean).length === 1 && !precioDe(f.find(Boolean))).length;
    const conPrecio = datos.filter((f) => precioDe(cel(f, "precio"))).length;
    datos.forEach((f) => {
      const llenas = f.filter(Boolean);
      if (!llenas.length || (c.fila >= 0 && f.every((x, j) => textoDe(x) === textoDe(filas[c.fila][j])))) return;
      // Una fila con un solo texto entre filas con precio es el título de una sección («BEBIDAS»)
      if (llenas.length === 1 && typeof llenas[0] === "string" && conPrecio && solas <= conPrecio && !precioDe(llenas[0])) { est.categoria = llenas[0].replace(/\s*:$/, ""); return; }
      const nombre = textoDe(cel(f, "nombre"));
      if (!nombre || !/[a-záéíóúñ0-9]/i.test(nombre) || /^(sub)?total\b/i.test(nombre)) return;
      const p = { nombre, desc: textoDe(cel(f, "desc")), categoria: textoDe(cel(f, "categoria")) || est.categoria || "" };
      ["marca", "presentacion", "codigo", "tallas"].forEach((k) => { const x = cel(f, k), v = x && typeof x === "object" ? String(x.n) : textoDe(x); if (v) p[k] = v; });
      ["precio", "antes", "precioMayor"].forEach((k) => {
        const x = precioDe(cel(f, k));
        if (!x) return;
        const bs = x.bs || (mapa.bs || []).includes(k);
        if (bs) { if (k === "precio") p.bs = true; } else if (x.n > 0) p[k] = x.n;
      });
      out.push(p);
    });
    return { out, mapa, fila: c.fila };
  }

  /* ---------- Texto corrido: «Harina PAN 1 kg - 1,20$» ---------- */
  const ORILLA = "[\\s.:=|…_·*\\-–—]";
  const quitarOrillas = (t) => t.replace(new RegExp("^" + ORILLA + "+|(?:" + ORILLA + "|[,;/(])+$", "g"), "").trim();
  function deLinea(l) {
    const m = montoEn(l);
    if (m) {
      const antes = quitarOrillas(l.slice(0, m.ini)), despues = limpio(l.slice(m.fin)).replace(new RegExp("^(?:" + ORILLA + "|[,;/)])+"), "").replace(/\s*\($/, "").trim();
      // Lo que sigue al precio, si no es el mismo precio en bolívares, va en la descripción
      const resto = montoEn(despues) && montoEn(despues).bs ? "" : despues;
      const nombre = antes || resto;
      return nombre ? Object.assign({ nombre, desc: antes ? resto.replace(/^\((.*)\)$/, "$1") : "" }, m.bs ? { bs: true } : m.n > 0 ? { precio: m.n } : {}) : null;
    }
    // Sin moneda: un número al final, con decimales o separado del nombre («Pan....2», «Pan: 2»)
    const f = /^(.*?[a-záéíóúñ)].*?)(\s+|\s*(?::|=|–|—|\.{2,}|…|_{2,}|\s-)\s*)(\d[\d.,]*)$/i.exec(l);
    if (!f || (!f[2].trim() && !/[.,]\d{1,2}$/.test(f[3]) && !/\s{3,}/.test(f[2]))) return null;
    const n = EU.leerDinero(f[3]);
    return n > 0 ? { nombre: quitarOrillas(f[1]), desc: "", precio: redondo(n) } : null;
  }
  function deLineas(lineas, est, hayTablas) {
    const limpias = lineas.map((l) => String(l).replace(/[\u200b-\u200d\ufeff\u2060\ufe0f]/g, "").replace(/\*/g, "").replace(/\u00a0/g, " ")
      .replace(/^[\s•●▪◦‣·✅✔➤►▶*\-–—]+/, "").replace(/^\d{1,3}\s*[).\-]\s+/, "").replace(/^[^\p{L}\p{N}$€(¿¡]+/u, "").trim());
    const leidas = limpias.map((l) => (l ? deLinea(l) : null));
    const conPrecio = leidas.filter(Boolean).length;
    const out = [];
    let ultimo = null, hueco = true;
    limpias.forEach((l, i) => {
      if (!l) { hueco = true; return; }
      const p = leidas[i];
      if (p) { ultimo = Object.assign({ categoria: est.categoria || "" }, p, { nombre: limpio(p.nombre), desc: limpio(p.desc) }); out.push(ultimo); hueco = false; return; }
      const t = quitarOrillas(limpio(l));
      if (!t || !/[\p{L}]/u.test(t)) return;
      if (!conPrecio) { if (/:$/.test(l) || hayTablas) { if (t.length <= 40) est.categoria = t; } else out.push({ nombre: t, desc: "", categoria: est.categoria || "" }); return; } // una lista sin ningún precio (o, si hay tablas, sus títulos)
      const mayus = t === t.toUpperCase() && t.length <= 40;
      if (/:$/.test(l) || mayus || hueco || !ultimo) { if (t.length <= 40) est.categoria = t; ultimo = null; }
      else if (!ultimo.desc) ultimo.desc = t;
      hueco = false;
    });
    return out;
  }

  // op.mapa: las columnas que corrigió el dueño, para las tablas del mismo ancho que la principal
  EU.productosDeBloques = function (bloques, op) {
    op = op || {};
    const est = { categoria: "" }, ancho = (b) => Math.max(0, ...b.filas.map((f) => f.length));
    const tablas = bloques.filter((b) => b.filas && b.filas.length);
    const principal = tablas.reduce((a, b) => (!a || b.filas.length > a.filas.length ? b : a), null);
    let productos = [], info = null;
    bloques.forEach((b) => {
      if (b.lineas) { productos = productos.concat(deLineas(b.lineas, est, tablas.length > 0)); return; }
      if (!b.filas.length) return;
      if (tablas.length > 1 && b.nombre) est.categoria = /^(hoja|sheet|foglio|planilha|plan)\s*\d*$/i.test(b.nombre) ? "" : b.nombre;
      const r = deTabla(b.filas, op.mapa && ancho(b) === ancho(principal) ? op.mapa : null, est);
      productos = productos.concat(r.out);
      if (b === principal) info = { mapa: r.mapa, fila: r.fila };
    });
    if (!principal) return { productos };
    // Para que el dueño vea y corrija qué es cada columna: su título o su primer dato
    const columnas = Array.from({ length: ancho(principal) }, (_, j) => {
      const t = info.fila >= 0 ? textoDe(principal.filas[info.fila][j]) : "";
      const x = principal.filas.slice(info.fila + 1).map((f) => textoDe(f[j])).find(Boolean) || "";
      return { j, titulo: t, muestra: x };
    }).filter((c) => c.titulo || c.muestra);
    return { productos, columnas, mapa: info.mapa };
  };
  EU._leerListas = { inflar, precioDe, montoEn, deLinea };
})();
