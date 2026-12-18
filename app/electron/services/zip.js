'use strict';
// Leitor de .zip sem dependências. Lê aos poucos, então aguenta jogos de vários GB.
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const zlib = require('zlib');
const { pipeline } = require('stream/promises');

async function openZip(file) {
  const fd = await fsp.open(file, 'r');
  try {
    const { size } = await fd.stat();
    const tail = Buffer.alloc(Math.min(size, 70000));
    await fd.read(tail, 0, tail.length, size - tail.length);
    let e = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    if (e < 0) throw new Error('Arquivo zip inválido.');
    let count = tail.readUInt16LE(e + 10), csize = tail.readUInt32LE(e + 12), coff = tail.readUInt32LE(e + 16);
    if (count === 0xffff || csize === 0xffffffff || coff === 0xffffffff) throw new Error('Zip grande demais (zip64 não é suportado).');
    const cd = Buffer.alloc(csize);
    await fd.read(cd, 0, csize, coff);
    const entries = [];
    for (let p = 0, i = 0; i < count; i++) {
      if (cd.readUInt32LE(p) !== 0x02014b50) throw new Error('Zip danificado.');
      const flags = cd.readUInt16LE(p + 8), method = cd.readUInt16LE(p + 10);
      const csz = cd.readUInt32LE(p + 20), usz = cd.readUInt32LE(p + 24);
      const n = cd.readUInt16LE(p + 28), m = cd.readUInt16LE(p + 30), k = cd.readUInt16LE(p + 32), off = cd.readUInt32LE(p + 42);
      const raw = cd.subarray(p + 46, p + 46 + n);
      const name = (flags & 0x800 ? raw.toString('utf8') : raw.toString('utf8')).replace(/\\/g, '/');
      entries.push({ name, method, csize: csz, size: usz, offset: off, dir: name.endsWith('/'), encrypted: !!(flags & 1) });
      p += 46 + n + m + k;
    }
    return { file, entries };
  } finally { await fd.close(); }
}

/** Grava uma entrada em dest. A função de quem chama decide o destino: nunca usamos o nome do zip como caminho. */
async function extract(zip, entry, dest) {
  if (entry.encrypted) throw new Error('Zip com senha não é suportado.');
  if (![0, 8].includes(entry.method)) throw new Error('Zip com compressão não suportada.');
  const fd = await fsp.open(zip.file, 'r');
  try {
    const head = Buffer.alloc(30);
    await fd.read(head, 0, 30, entry.offset);
    if (head.readUInt32LE(0) !== 0x04034b50) throw new Error('Zip danificado.');
    const start = entry.offset + 30 + head.readUInt16LE(26) + head.readUInt16LE(28);
    await fsp.mkdir(path.dirname(dest), { recursive: true });
    const input = fs.createReadStream(zip.file, { start, end: start + Math.max(entry.csize, 1) - 1, fd: fd.fd, autoClose: false });
    if (entry.csize === 0) { await fsp.writeFile(dest, ''); return; }
    await pipeline(input, ...(entry.method === 8 ? [zlib.createInflateRaw()] : []), fs.createWriteStream(dest));
  } finally { await fd.close().catch(() => {}); }
}

async function readBuffer(zip, entry, max = 64 * 1024 ** 2) {
  if (entry.size > max) throw new Error(`${entry.name}: arquivo grande demais.`);
  const tmp = path.join(require('os').tmpdir(), `rh-${process.pid}-${Math.random().toString(36).slice(2)}`);
  try { await extract(zip, entry, tmp); return await fsp.readFile(tmp); } finally { fsp.rm(tmp, { force: true }).catch(() => {}); }
}

/** Nome seguro dentro de uma pasta: sem "..", sem raiz, sem letras de unidade. */
function safeRel(name) {
  const parts = name.split('/').filter(p => p && p !== '.');
  if (!parts.length || parts.some(p => p === '..' || /^[a-z]:$/i.test(p) || /[\0<>:"|?*]/.test(p))) return null;
  return parts.join('/');
}

module.exports = { openZip, extract, readBuffer, safeRel };
