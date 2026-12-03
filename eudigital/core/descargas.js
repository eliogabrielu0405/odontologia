/* Descargas sin librerías externas:
   - EU.pdfDeCanvas([canvas, …]) → Blob PDF: cada canvas es una página (como imagen JPEG).
   - EU.xlsx([{ nombre, filas, anchos }]) → Blob de Excel (.xlsx real, sin compresión).
     Cada celda es un número, un texto, null (vacía) o { v, e } con e = "titulo" | "encabezado" |
     "dinero" | "dineroNegrita" | "negrita".
   - EU.entregarArchivo(blob, nombre): en el teléfono abre «Compartir» (WhatsApp, Drive…) y si no se
     puede, lo descarga. */
(function () {
  "use strict";
  const EU = (window.EU = window.EU || {});
  const enc = new TextEncoder();

  /* ---------- Guardar o compartir ---------- */
  EU.guardarArchivo = function (blob, nombre) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = nombre; a.rel = "noopener"; a.style.display = "none";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  EU.entregarArchivo = async function (blob, nombre) {
    const tactil = matchMedia("(pointer: coarse)").matches;
    if (tactil && navigator.canShare) {
      try {
        const archivo = new File([blob], nombre, { type: blob.type });
        if (navigator.canShare({ files: [archivo] })) { await navigator.share({ files: [archivo], title: nombre }); return "compartido"; }
      } catch (err) { if (err && err.name === "AbortError") return "cancelado"; /* si falla, se descarga */ }
    }
    EU.guardarArchivo(blob, nombre);
    return "descargado";
  };

  /* ---------- PDF: una imagen por página ---------- */
  function base64aBytes(b64) {
    const bin = atob(b64), out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  EU.pdfDeCanvas = function (canvases, calidad) {
    const ANCHO = 595.28; // puntos (A4)
    const partes = [], offs = [];
    let largo = 0;
    const poner = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; partes.push(b); largo += b.length; };
    const objeto = (n, dicc, flujo) => {
      offs[n] = largo;
      poner(n + " 0 obj\n" + dicc + "\n");
      if (flujo) { poner("stream\n"); poner(flujo); poner("\nendstream\n"); }
      poner("endobj\n");
    };
    poner("%PDF-1.4\n");
    poner(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // marca de archivo binario
    const n = canvases.length;
    objeto(1, "<< /Type /Catalog /Pages 2 0 R >>");
    objeto(2, "<< /Type /Pages /Kids [" + canvases.map((_, i) => (3 + i * 3) + " 0 R").join(" ") + "] /Count " + n + " >>");
    canvases.forEach((cv, i) => {
      const k = 3 + i * 3;
      const alto = Math.round((ANCHO * cv.height / cv.width) * 100) / 100;
      const jpg = base64aBytes(cv.toDataURL("image/jpeg", calidad || 0.9).split(",")[1]);
      const dibujo = enc.encode("q " + ANCHO + " 0 0 " + alto + " 0 0 cm /Im0 Do Q");
      objeto(k, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + ANCHO + " " + alto + "] /Resources << /XObject << /Im0 " + (k + 2) + " 0 R >> >> /Contents " + (k + 1) + " 0 R >>");
      objeto(k + 1, "<< /Length " + dibujo.length + " >>", dibujo);
      objeto(k + 2, "<< /Type /XObject /Subtype /Image /Width " + cv.width + " /Height " + cv.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpg.length + " >>", jpg);
    });
    const total = 3 + n * 3;
    const inicioXref = largo;
    let xref = "xref\n0 " + total + "\n0000000000 65535 f \n";
    for (let i = 1; i < total; i++) xref += String(offs[i]).padStart(10, "0") + " 00000 n \n";
    poner(xref + "trailer\n<< /Size " + total + " /Root 1 0 R >>\nstartxref\n" + inicioXref + "\n%%EOF\n");
    return new Blob(partes, { type: "application/pdf" });
  };

  /* ---------- ZIP sin compresión (para el .xlsx) ---------- */
  const TABLA_CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(b) { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLA_CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  const u16 = (n) => [n & 255, (n >>> 8) & 255];
  const u32 = (n) => [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  function zip(archivos, tipo) {
    const d = new Date();
    const hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const fecha = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const partes = [], central = [];
    let off = 0, tamCentral = 0;
    archivos.forEach((f) => {
      const nom = enc.encode(f.nombre), datos = typeof f.datos === "string" ? enc.encode(f.datos) : f.datos;
      const c = crc32(datos), n = datos.length;
      const local = new Uint8Array([0x50, 0x4b, 0x03, 0x04, ...u16(20), ...u16(0x0800), ...u16(0), ...u16(hora), ...u16(fecha), ...u32(c), ...u32(n), ...u32(n), ...u16(nom.length), ...u16(0)]);
      const cab = new Uint8Array([0x50, 0x4b, 0x01, 0x02, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(hora), ...u16(fecha), ...u32(c), ...u32(n), ...u32(n), ...u16(nom.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]);
      partes.push(local, nom, datos);
      central.push(cab, nom);
      off += local.length + nom.length + n;
      tamCentral += cab.length + nom.length;
    });
    const fin = new Uint8Array([0x50, 0x4b, 0x05, 0x06, ...u16(0), ...u16(0), ...u16(archivos.length), ...u16(archivos.length), ...u32(tamCentral), ...u32(off), ...u16(0)]);
    return new Blob([...partes, ...central, fin], { type: tipo });
  }

  /* ---------- Excel (.xlsx) ---------- */
  const xml = (s) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const columna = (i) => { let s = ""; i += 1; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const ESTILO = { titulo: 4, encabezado: 1, dinero: 2, dineroNegrita: 3, negrita: 5 };
  const ESTILOS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>' +
    '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFE8ECFB"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="6">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    "</cellXfs>" +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  function hojaXml(h) {
    const cols = (h.anchos || []).map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>').join("");
    const filas = (h.filas || []).map((fila, r) => '<row r="' + (r + 1) + '">' + (fila || []).map((celda, c) => {
      if (celda == null || celda === "") return "";
      const ref = columna(c) + (r + 1);
      const obj = celda && typeof celda === "object" ? celda : { v: celda };
      const s = ESTILO[obj.e] || 0;
      if (typeof obj.v === "number" && Number.isFinite(obj.v)) return '<c r="' + ref + '"' + (s ? ' s="' + s + '"' : "") + "><v>" + obj.v + "</v></c>";
      return '<c r="' + ref + '" t="inlineStr"' + (s ? ' s="' + s + '"' : "") + '><is><t xml:space="preserve">' + xml(obj.v) + "</t></is></c>";
    }).join("") + "</row>").join("");
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      (cols ? "<cols>" + cols + "</cols>" : "") + "<sheetData>" + filas + "</sheetData></worksheet>";
  }
  EU.xlsx = function (hojas) {
    const nombres = [];
    hojas.forEach((h, i) => {
      let n = String(h.nombre || "Hoja " + (i + 1)).replace(/[\[\]:*?/\\]/g, " ").slice(0, 31).trim() || "Hoja " + (i + 1);
      while (nombres.includes(n)) n = n.slice(0, 28) + " " + (i + 1);
      nombres.push(n);
    });
    const archivos = [
      { nombre: "[Content_Types].xml", datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        hojas.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("") + "</Types>" },
      { nombre: "_rels/.rels", datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nombre: "xl/workbook.xml", datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        nombres.map((n, i) => '<sheet name="' + xml(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join("") + "</sheets></workbook>" },
      { nombre: "xl/_rels/workbook.xml.rels", datos: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        hojas.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join("") +
        '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nombre: "xl/styles.xml", datos: ESTILOS },
      ...hojas.map((h, i) => ({ nombre: "xl/worksheets/sheet" + (i + 1) + ".xml", datos: hojaXml(h) })),
    ];
    return zip(archivos, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  };
})();
