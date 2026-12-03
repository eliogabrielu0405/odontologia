/* Lee un .zip sin comprimir (como los .xlsx que arma core/descargas.js) y revisa el CRC de cada archivo. */
"use strict";
const { afirmar, igual } = require("./comun");

const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function leerZip(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let fin = buf.length - 22;
  while (fin >= 0 && v.getUint32(fin, true) !== 0x06054b50) fin--;
  afirmar(fin >= 0, "el zip no tiene directorio final");
  const n = v.getUint16(fin + 10, true), inicioCentral = v.getUint32(fin + 16, true);
  const archivos = {};
  let p = inicioCentral;
  for (let i = 0; i < n; i++) {
    afirmar(v.getUint32(p, true) === 0x02014b50, "entrada central dañada");
    const crc = v.getUint32(p + 16, true), tam = v.getUint32(p + 20, true), largoNom = v.getUint16(p + 28, true), off = v.getUint32(p + 42, true);
    const nombre = Buffer.from(buf.slice(p + 46, p + 46 + largoNom)).toString("utf8");
    afirmar(v.getUint32(off, true) === 0x04034b50, "cabecera local dañada: " + nombre);
    const ini = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    const datos = buf.slice(ini, ini + tam);
    igual(crc32(datos), crc, "CRC de " + nombre);
    archivos[nombre] = Buffer.from(datos).toString("utf8");
    p += 46 + largoNom + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return archivos;
}


module.exports = { leerZip };
