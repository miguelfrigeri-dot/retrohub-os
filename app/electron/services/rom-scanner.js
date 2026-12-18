'use strict';
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');

const SKIP = /^(\.|\$|~)|^(system volume information|windows|node_modules)$/i;
const IMG = ['.png', '.jpg', '.jpeg', '.webp'];
const keyOf = p => crypto.createHash('sha1').update(process.platform === 'win32' ? p.toLowerCase() : p).digest('hex').slice(0, 16);
const cleanName = f => path.basename(f, path.extname(f)).replace(/\s*[\[(][^\])]*[\])]/g, '').replace(/_/g, ' ').trim() || f;

async function walk(dir, exts, recursive, out, depth) {
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  for (const e of entries) {
    if (SKIP.test(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (recursive && depth < 10) await walk(full, exts, recursive, out, depth + 1).catch(() => {});
    } else if (e.isFile() && exts.includes(path.extname(e.name).toLowerCase()) && out.length < 20000) out.push(full);
  }
}

function findCover(rom) {
  const dir = path.dirname(rom), base = path.basename(rom, path.extname(rom));
  for (const d of [dir, path.join(dir, 'covers'), path.join(dir, 'capas')])
    for (const x of IMG) { const p = path.join(d, base + x); if (fs.existsSync(p)) return p; }
  return '';
}

const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const VIDEO = ['.mp4', '.webm'];
/** Capa, descrição e trailer: pelo nome do jogo, ou (numa subpasta própria) por Capa.png, Descrição.txt e Trailer.mp4. */
function findMeta(rom, root) {
  const dir = path.dirname(rom), base = path.basename(rom, path.extname(rom));
  let names;
  try { names = fs.readdirSync(dir); } catch { return {}; }
  const lower = new Map(names.map(n => [norm(n), n]));
  const get = n => lower.has(norm(n)) ? path.join(dir, lower.get(norm(n))) : '';
  const own = !!root && path.resolve(dir) !== path.resolve(root);
  const first = (stems, exts) => { for (const s of stems) for (const x of exts) { const p = get(s + x); if (p) return p; } return ''; };
  const stems = own ? [base, 'Capa', 'Cover'] : [base];
  const out = { cover: first(stems, IMG) };
  const dtxt = first(own ? [base, 'Descricao', 'Description'] : [base], ['.txt']);
  if (dtxt) try { out.description = fs.readFileSync(dtxt, 'utf8').replace(/^\uFEFF/, '').slice(0, 20000).trim(); } catch {}
  out.trailer = first(own ? [base, 'Trailer', 'MiniVideo'] : [base], VIDEO);
  const tdir = own && lower.get('trailer');
  if (!out.trailer && tdir) try {
    const f = fs.readdirSync(path.join(dir, tdir)).find(n => VIDEO.includes(path.extname(n).toLowerCase()));
    if (f) out.trailer = path.join(dir, tdir, f);
  } catch {}
  return out;
}

/** Lê a pasta sem alterar nada e devolve a lista mesclada com o que já existia. */
async function scan(directory, extensions, recursive, previous = []) {
  const files = [];
  if (directory) {
    let st;
    try { st = await fsp.stat(directory); } catch { throw new Error(`Diretório de ROMs inexistente: ${directory}`); }
    if (!st.isDirectory()) throw new Error('O caminho de ROMs não é uma pasta.');
    try { await walk(directory, extensions, recursive, files, 0); }
    catch (e) { throw new Error(e.code === 'EACCES' || e.code === 'EPERM' ? 'Permissão negada na pasta de ROMs.' : e.message); }
  }
  for (const g of previous) if (g.manual && fs.existsSync(g.path)) files.push(g.path);
  const old = new Map(previous.map(g => [g.id, g]));
  const games = new Map();
  for (const f of files) {
    const id = keyOf(f);
    if (games.has(id) || old.get(id)?.hidden) continue;
    const o = old.get(id);
    const meta = findMeta(f, directory);
    games.set(id, { id, path: f, name: cleanName(f), size: (await fsp.stat(f)).size, cover: o?.userCover ? o.cover : (findCover(f) || meta.cover || ''), userCover: o?.userCover || false, manual: o?.manual || false, description: meta.description || '', trailer: meta.trailer || '' });
  }
  // Possíveis duplicados: mesmo nome e mesmo tamanho em locais diferentes.
  const seen = new Map();
  for (const g of games.values()) {
    const k = `${g.name.toLowerCase()}|${g.size}`;
    if (seen.has(k)) { g.duplicate = true; seen.get(k).duplicate = true; } else seen.set(k, g);
  }
  return [...games.values(), ...previous.filter(g => g.hidden)];
}

module.exports = { scan, keyOf, cleanName };
