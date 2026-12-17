'use strict';
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');

const ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
const EXT_RE = /^\.[a-z0-9]{1,8}$/;
const VARS = ['{rom}', '{romDir}', '{romName}'];
const PRESETS = ['default', 'nes', 'snes', 'n64', 'gamecube', 'wii', 'ps2', 'gameboy'];
const SHAPES = ['gamepad', 'nes', 'snes', 'n64', 'gamecube', 'wii', 'ps2', 'gba'];
const IMG = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
const SND = ['.ogg', '.wav', '.mp3'];
const MAX_BYTES = 4 * 1024 ** 3;

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v, name, { req = false, max = 500 } = {}) => {
  if (v === undefined || v === '') { if (req) throw new Error(`manifest.json: o campo "${name}" é obrigatório.`); return ''; }
  if (typeof v !== 'string' || v.length > max) throw new Error(`manifest.json: o campo "${name}" deve ser um texto de até ${max} caracteres.`);
  return v;
};

function checkArgs(args, name = 'emulator.arguments') {
  if (!Array.isArray(args) || args.length > 64 || args.some(a => typeof a !== 'string' || a.length > 1000 || a.includes('\0')))
    throw new Error(`${name} deve ser uma lista de textos.`);
  for (const a of args) for (const v of a.match(/\{[A-Za-z]+\}/g) || [])
    if (!VARS.includes(v)) throw new Error(`${name}: variável ${v} não permitida. Use somente ${VARS.join(', ')}.`);
  return args;
}
function checkExtensions(list) {
  if (!Array.isArray(list) || !list.length || list.length > 40) throw new Error('Informe ao menos uma extensão de ROM (ex.: .nes).');
  return [...new Set(list.map(e => {
    const x = String(e).trim().toLowerCase();
    if (!EXT_RE.test(x)) throw new Error(`Extensão inválida: "${e}".`);
    return x;
  }))];
}

/** Resolve um caminho do pacote, recusando qualquer coisa fora da pasta (../, absoluto, link). */
function safeJoin(root, rel) {
  if (typeof rel !== 'string' || !rel || rel.includes('\0')) throw new Error('Caminho vazio ou inválido no pacote.');
  const n = rel.replace(/\\/g, '/');
  if (n.startsWith('/') || /^[a-z]:/i.test(n) || n.split('/').includes('..')) throw new Error(`Caminho não permitido no pacote: "${rel}".`);
  const full = path.resolve(root, n);
  if (!full.startsWith(path.resolve(root) + path.sep)) throw new Error(`Caminho fora do pacote: "${rel}".`);
  if (fs.existsSync(full)) {
    const real = fs.realpathSync(full);
    if (!real.startsWith(fs.realpathSync(root) + path.sep)) throw new Error(`Link apontando para fora do pacote: "${rel}".`);
  }
  return full;
}

function readPack(dir) {
  const file = path.join(dir, 'manifest.json');
  let m;
  try {
    if (fs.statSync(file).size > 256 * 1024) throw new Error('manifest.json grande demais.');
    m = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('Pacote inválido: não há manifest.json nesta pasta.');
    if (e.code === 'EACCES' || e.code === 'EPERM') throw new Error('Permissão negada ao ler o pacote.');
    throw new Error(`Pacote inválido: ${e.message}`);
  }
  if (!isObj(m)) throw new Error('Pacote inválido: manifest.json deve ser um objeto.');
  if (m.schemaVersion !== 1) throw new Error(`Versão de manifesto não suportada: ${m.schemaVersion}. Este RetroHub lê a versão 1.`);
  const id = str(m.id, 'id', { req: true });
  if (!ID_RE.test(id) || id.startsWith('demo-')) throw new Error('manifest.json: "id" deve usar letras minúsculas, números e hífen (não pode começar com "demo-").');

  const warnings = [];
  const asset = (rel, exts, label) => {
    if (rel === undefined || rel === '') return '';
    const full = safeJoin(dir, rel);
    if (!exts.includes(path.extname(full).toLowerCase())) throw new Error(`${label}: formato não aceito (use ${exts.join(', ')}).`);
    if (!fs.existsSync(full)) { warnings.push(`${label} ausente: ${rel}. Será usado o padrão.`); return ''; }
    return rel.replace(/\\/g, '/');
  };
  const art = isObj(m.artwork) ? m.artwork : {};
  const artwork = {};
  for (const k of ['icon', 'cover', 'background', 'preview']) artwork[k] = asset(art[k], IMG, `Imagem "${k}"`);

  const md = isObj(m.model) ? m.model : {};
  const model = {
    path: asset(md.path, ['.glb', '.gltf'], 'Modelo 3D'),
    scale: Number.isFinite(md.scale) && md.scale > 0 && md.scale <= 100 ? md.scale : 1,
    rotation: Array.isArray(md.rotation) && md.rotation.length === 3 && md.rotation.every(Number.isFinite) ? md.rotation : [0, 0, 0]
  };

  let themeFile = {}, sounds = {};
  if (m.theme?.file) {
    const tf = safeJoin(dir, m.theme.file);
    if (fs.existsSync(tf)) {
      try {
        const t = JSON.parse(fs.readFileSync(tf, 'utf8').replace(/^﻿/, ''));
        themeFile = sanitizeTheme(t);
        const base = path.posix.dirname(m.theme.file.replace(/\\/g, '/'));
        const rel = p => p ? path.posix.join(base, p) : '';
        if (t.background) themeFile.background = asset(rel(t.background), IMG, 'Fundo do tema');
        for (const k of ['hover', 'select']) if (t.sounds?.[k]) sounds[k] = asset(rel(t.sounds[k]), SND, `Som "${k}"`);
      } catch (e) { warnings.push(`Tema ignorado: ${e.message}`); }
    } else warnings.push('Arquivo de tema ausente. Será usado o padrão.');
  }

  const em = isObj(m.emulator) ? m.emulator : {};
  const mode = em.mode === 'bundled' ? 'bundled' : 'external';
  let emuPath = '';
  if (mode === 'bundled') {
    emuPath = str(em.path, 'emulator.path', { req: true }).replace(/\\/g, '/');
    if (!emuPath.startsWith('emulator/')) throw new Error('Emulador incluído deve ficar na pasta emulator/.');
    if (!fs.existsSync(safeJoin(dir, emuPath))) throw new Error(`Emulador não encontrado no pacote: ${emuPath}`);
  }
  const roms = isObj(m.roms) ? m.roms : {};
  return {
    dir,
    warnings,
    console: {
      id,
      name: str(m.name, 'name', { req: true, max: 80 }),
      shortName: str(m.shortName, 'shortName', { max: 30 }) || m.name.slice(0, 30),
      manufacturer: str(m.manufacturer, 'manufacturer', { max: 80 }),
      description: str(m.description, 'description'),
      version: str(m.version, 'version', { max: 30 }) || '1.0',
      preset: PRESETS.includes(m.preset) ? m.preset : 'default',
      shape: SHAPES.includes(m.shape) ? m.shape : 'gamepad',
      artwork, model, themeFile, sounds, themeOverride: {},
      emulator: {
        mode, path: emuPath,
        arguments: checkArgs(em.arguments ?? ['{rom}']),
        workingDirectory: '',
        extensions: checkExtensions(em.extensions),
        fullscreen: false,
        fullscreenArgs: checkArgs(em.fullscreenArgs ?? [], 'emulator.fullscreenArgs'),
        controllerProfile: '',
        version: str(em.version, 'emulator.version', { max: 40 }),
        license: str(em.license, 'emulator.license', { max: 200 })
      },
      roms: { directory: '', recursive: roms.recursive !== false }
    }
  };
}

const CHOICES = {
  bgAnimation: ['none', 'pan', 'zoom', 'snow', 'stars', 'scanlines'],
  coverShape: ['poster', 'square', 'wide', 'circle'],
  coverFrame: ['none', 'border', 'glow', 'cartridge'],
  coverFit: ['cover', 'contain'],
  coverHover: ['lift', 'zoom', 'tilt', 'none']
};

function sanitizeTheme(t) {
  const out = {};
  if (!isObj(t)) return out;
  for (const k of ['primary', 'secondary', 'accent', 'text']) if (/^#[0-9a-f]{6}$/i.test(t[k])) out[k] = t[k];
  for (const [k, min, max] of [['cardAlpha', 0, 1], ['radius', 0, 40], ['shadow', 0, 60], ['animation', 0, 2]])
    if (Number.isFinite(t[k])) out[k] = Math.min(max, Math.max(min, t[k]));
  if (['pixel', 'sans', 'mono', 'round'].includes(t.font)) out.font = t.font;
  if (['fade', 'slide', 'zoom', 'none'].includes(t.transition)) out.transition = t.transition;
  for (const [k, list] of Object.entries(CHOICES)) if (list.includes(t[k])) out[k] = t[k];
  for (const [k, min, max] of [['bgSpeed', 0.25, 3], ['bgDim', 0, 0.8], ['coverSize', 110, 260]])
    if (Number.isFinite(t[k])) out[k] = Math.min(max, Math.max(min, t[k]));
  return out;
}

async function listFiles(root, rel = '', out = [], depth = 0) {
  if (depth > 12) throw new Error('Pacote com pastas demais.');
  for (const e of await fsp.readdir(path.join(root, rel), { withFileTypes: true })) {
    const r = path.join(rel, e.name);
    if (e.isSymbolicLink()) continue;
    if (e.isDirectory()) await listFiles(root, r, out, depth + 1);
    else if (e.isFile()) out.push({ rel: r, size: (await fsp.stat(path.join(root, r))).size });
    if (out.length > 5000) throw new Error('Pacote com arquivos demais (máx. 5000).');
  }
  return out;
}

/** Copia só as pastas conhecidas do pacote para uma pasta temporária e troca no final. */
async function copyPack(src, consolesDir, id, { onProgress = () => {}, signal } = {}) {
  const files = [];
  for (const top of ['artwork', 'models', 'theme', 'emulator']) {
    const p = path.join(src, top);
    if (fs.existsSync(p) && !fs.lstatSync(p).isSymbolicLink()) await listFiles(src, top, files);
  }
  for (const f of ['manifest.json', 'README.txt'])
    if (fs.existsSync(path.join(src, f))) files.push({ rel: f, size: fs.statSync(path.join(src, f)).size });
  const total = files.reduce((s, f) => s + f.size, 0);
  if (total > MAX_BYTES) throw new Error('Pacote maior que 4 GB.');
  const dest = path.join(consolesDir, id);
  const tmp = `${dest}.instalando`;
  await fsp.rm(tmp, { recursive: true, force: true });
  let done = 0;
  try {
    for (const f of files) {
      if (signal?.aborted) throw new Error('Instalação cancelada.');
      const to = path.join(tmp, f.rel);
      await fsp.mkdir(path.dirname(to), { recursive: true });
      await fsp.copyFile(path.join(src, f.rel), to);
      done += f.size;
      onProgress({ done, total, file: f.rel });
    }
    await fsp.rm(dest, { recursive: true, force: true });
    await fsp.rename(tmp, dest);
  } catch (e) {
    await fsp.rm(tmp, { recursive: true, force: true });
    throw e;
  }
  return dest;
}

/** Procura pacotes na raiz e até dois níveis abaixo. */
async function findPacks(root) {
  const found = [];
  async function walk(dir, depth) {
    if (found.length >= 100) return;
    let entries;
    try { entries = await fsp.readdir(dir, { withFileTypes: true }); } catch { return; }
    if (entries.some(e => e.isFile() && e.name === 'manifest.json')) {
      try { const p = readPack(dir); found.push({ dir, id: p.console.id, name: p.console.name }); }
      catch (e) { found.push({ dir, error: e.message }); }
      return;
    }
    if (depth < 2) for (const e of entries) if (e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('$')) await walk(path.join(dir, e.name), depth + 1);
  }
  await walk(root, 0);
  return found;
}

module.exports = { readPack, copyPack, findPacks, safeJoin, checkArgs, checkExtensions, sanitizeTheme, PRESETS, SHAPES, IMG, SND };
