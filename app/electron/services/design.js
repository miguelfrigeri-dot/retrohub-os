'use strict';
// Arquivo de tela (.rhtela) criado no RetroHub Designer: um zip com tela.json e a pasta assets/.
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const zipper = require('./zip');

const SCREENS = ['emulators', 'games', 'details'];
const MEDIA = { image: ['.png', '.jpg', '.jpeg', '.webp', '.gif'], video: ['.mp4', '.webm'] };
const ALL_MEDIA = [...MEDIA.image, ...MEDIA.video];
const one = (v, list) => list.includes(v) ? v : list[0];
const num = (v, min, max, def) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : def;
const text = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';
const hex = (v, def) => /^#[0-9a-f]{6}$/i.test(v) ? v : def;
const id = (v, def) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : def;
const asset = v => typeof v === 'string' && /^assets\/[\w .()-]{1,100}$/.test(v) && ALL_MEDIA.includes(path.extname(v).toLowerCase()) ? v : '';
const ACTION = /^(next|prev|home|back|play|screen|console|game|os|blocks|page:[\w-]{1,40})$/;
const OSID = /^(volume-up|volume-down|mute|brightness-up|brightness-down|files|power-off|reboot|lock|usb|wifi|settings|library|favorites|history|manage|terminal|rotate|emulator|link|program)(\|.*)?$/s;
const CUSTOM = /^c_[a-z0-9]{3,12}$/;

const BT = ['screen', 'home', 'back', 'console', 'game', 'os', 'page', 'wait', 'toast', 'show', 'hide', 'toggle', 'text', 'set', 'if', 'repeat'];
/** Blocos de lógica: lista fechada de tipos, profundidade e quantidade limitadas. */
function blocks(list, depth = 0, budget = { n: 0 }) {
  if (!Array.isArray(list) || depth > 4) return [];
  const out = [];
  for (const b of list) {
    if (budget.n >= 80) break;
    if (!b || !BT.includes(b.t)) continue;
    budget.n++;
    const o = { t: b.t };
    if (['screen', 'console', 'game', 'page'].includes(b.t)) o.target = text(b.target, 300);
    if (b.t === 'os') o.target = OSID.test(String(b.target || '')) ? String(b.target).slice(0, 400) : '';
    if (b.t === 'wait') o.sec = Math.min(30, Math.max(0, Number(b.sec) || 1));
    if (b.t === 'toast') o.text = text(b.text, 200);
    if (['show', 'hide', 'toggle', 'text'].includes(b.t)) o.item = text(b.item, 60);
    if (b.t === 'text') o.text = text(b.text, 400);
    if (b.t === 'set') { o.name = text(b.name, 30); o.value = text(b.value, 100); }
    if (b.t === 'if') { o.name = text(b.name, 30); o.op = one(b.op, ['=', '!=']); o.value = text(b.value, 100); o.then = blocks(b.then, depth + 1, budget); o.else = blocks(b.else, depth + 1, budget); }
    if (b.t === 'repeat') { o.n = Math.min(20, Math.max(1, Math.round(Number(b.n)) || 2)); o.body = blocks(b.body, depth + 1, budget); }
    out.push(o);
  }
  return out;
}

function item(i, n, kind) {
  const types = ['image', 'video', 'text', 'button', 'shape', ...(kind === 'custom' ? [] : kind === 'details' ? ['cover', 'title', 'description', 'trailer', 'play'] : ['grid', 'slot'])];
  if (!types.includes(i?.type)) return null;
  const t = i.type;
  const o = { id: id(i.id, `i${n}`), type: t, x: num(i.x, -3000, 9000, 0), y: num(i.y, -3000, 9000, 0), w: num(i.w, 10, 6000, 200), h: num(i.h, 10, 6000, 200) };
  if (t !== 'grid') o.rot = num(i.rot, -360, 360, 0);
  o.hidden = !!i.hidden; o.locked = !!i.locked;
  if (t === 'button') o.blocks = blocks(i.blocks);
  if (t === 'shape') Object.assign(o, { shape: one(i.shape, ['rect', 'ellipse']), fill: hex(i.fill, '#2b7fff'), fill2: hex(i.fill2, ''), angle: num(i.angle, 0, 360, 90), radius: num(i.radius, 0, 400, 0) });
  o.alpha = num(i.alpha, 5, 100, 100); o.bw = num(i.bw, 0, 60, 0); o.bc = hex(i.bc, '#ffffff');
  if (['image', 'video', 'trailer', 'text', 'title', 'description'].includes(t)) o.radius = num(i.radius, 0, 200, 0);
  if (['text', 'title', 'description'].includes(t)) o.bg = hex(i.bg, '');
  if (t === 'image' || t === 'video') Object.assign(o, { asset: asset(i.asset), fit: one(i.fit, ['contain', 'cover']) });
  if (['text', 'button', 'title', 'description', 'play'].includes(t)) Object.assign(o, { text: text(i.text, 2000), size: num(i.size, 8, 300, 28), bold: !!i.bold, color: hex(i.color, '#ffffff'), align: one(i.align, ['left', 'center', 'right']) });
  if (t === 'button' || t === 'play') Object.assign(o, { asset: asset(i.asset), fill: hex(i.fill, '#2b7fff'), radius: num(i.radius, 0, 200, 12), action: t === 'play' ? 'play' : (ACTION.test(i.action) ? i.action : 'next'), target: t === 'play' ? '' : (i.action === 'os' ? (OSID.test(String(i.target || '')) ? String(i.target).slice(0, 400) : '') : text(i.target, 120)) });
  if (t === 'cover') Object.assign(o, { fit: one(i.fit, ['cover', 'contain']), radius: num(i.radius, 0, 200, 8) });
  const cellOpts = () => ({ click: one(i.click, ['default', 'details', 'launch']), namePos: one(i.namePos, ['bottom', 'top', 'center']), nameSize: num(i.nameSize, 0, 80, 0), empty: one(i.empty, ['hide', 'frame', 'image']), asset: asset(i.asset), overlay: asset(i.overlay), ef: hex(i.ef, '#ffffff'), ea: num(i.ea, 0, 100, 10) });
  if (t === 'slot') Object.assign(o, cellOpts(), { names: i.names !== false, radius: num(i.radius, 0, 200, 10), fit: one(i.fit, ['cover', 'contain']) });
  if (t === 'grid') Object.assign(o, cellOpts(), { cols: num(i.cols, 1, 20, 4), rows: num(i.rows, 1, 20, 2), gap: num(i.gap, 0, 200, 24), ratio: Math.min(3, Math.max(.3, Number(i.ratio) || .75)), names: i.names !== false, radius: num(i.radius, 0, 200, 10), fit: one(i.fit, ['cover', 'contain']) });
  return o;
}

function screen(s, kind) {
  if (!s || typeof s !== 'object') return null;
  const mode = kind === 'details' ? 'pages' : one(s.mode, ['pages', 'scroll']);
  return {
    ...(kind === 'custom' ? { name: text(s.name, 40) || 'Tela' } : {}),
    mode, direction: one(s.direction, ['vertical', 'horizontal']),
    w: num(s.w, 320, 4000, 1280), h: num(s.h, 240, 6000, 720),
    onClick: one(s.onClick, ['details', 'launch']), onOpen: blocks(s.onOpen),
    pages: (Array.isArray(s.pages) ? s.pages : []).slice(0, mode === 'scroll' ? 1 : 30).map((p, n) => ({
      id: id(p?.id, `p${n + 1}`), name: text(p?.name, 30) || `Página ${n + 1}`, asset: asset(p?.asset), color: hex(p?.color, '#101830'),
      items: (Array.isArray(p?.items) ? p.items : []).slice(0, 300).map((i, k) => item(i, k, kind)).filter(Boolean)
    })).filter(Boolean)
  };
}

function sanitizeDesign(j) {
  if (!j || j.format !== 'retrohub-design' || j.version !== 1) throw new Error('Arquivo de tela inválido ou de versão não suportada.');
  const screens = {};
  for (const k of SCREENS) { const s = screen(j.screens?.[k], k); if (s?.pages.length) screens[k] = s; }
  for (const k of Object.keys(j.screens || {}).filter(k => CUSTOM.test(k)).slice(0, 30)) { const s = screen(j.screens[k], 'custom'); if (s?.pages.length) screens[k] = s; }
  const c = j.console;
  const con = c && typeof c === 'object' ? {
    name: text(c.name, 80), shortName: text(c.shortName, 30), extensions: (Array.isArray(c.extensions) ? c.extensions : []).map(x => text(x, 12).toLowerCase()).filter(x => /^\.[a-z0-9]{1,10}$/.test(x)).slice(0, 20),
    executable: text(c.executable, 200), arguments: (Array.isArray(c.arguments) ? c.arguments : ['{rom}']).map(x => text(x, 300)).slice(0, 30),
    cover: text(c.cover, 100), model: text(c.model, 100),
    modelRotation: (Array.isArray(c.modelRotation) ? c.modelRotation : [0, 0, 0]).slice(0, 3).map(v => num(v, -360, 360, 0)), modelScale: Number.isFinite(c.modelScale) ? Math.min(10, Math.max(.1, c.modelScale)) : 1
  } : null;
  return { name: text(j.name, 80) || 'Tela', console: con, screens };
}

/** Lê um .rhtela, copia as mídias para destDir e devolve as telas com caminhos reais. */
async function importDesign(file, destDir) {
  if ((await fsp.stat(file)).size > 600 * 1024 ** 2) throw new Error('Arquivo de tela maior que 600 MB.');
  const zip = await zipper.openZip(file);
  const json = zip.entries.find(e => e.name === 'tela.json');
  if (!json) throw new Error('Arquivo de tela inválido: falta tela.json.');
  const design = sanitizeDesign(JSON.parse((await zipper.readBuffer(zip, json, 8 * 1024 ** 2)).toString('utf8').replace(/^﻿/, '')));
  const used = new Set();
  for (const s of Object.values(design.screens)) for (const p of s.pages) { if (p.asset) used.add(p.asset); for (const i of p.items) for (const k of ['asset', 'overlay']) if (i[k]) used.add(i[k]); }
  const map = new Map();
  await fsp.mkdir(destDir, { recursive: true });
  for (const name of used) {
    const e = zip.entries.find(x => x.name === name && !x.dir);
    if (!e) { map.set(name, ''); continue; }
    const dest = path.join(destDir, path.basename(name));
    await zipper.extract(zip, e, dest);
    map.set(name, dest);
  }
  for (const s of Object.values(design.screens)) for (const p of s.pages) {
    if (p.asset) p.asset = map.get(p.asset) || '';
    for (const i of p.items) for (const k of ['asset', 'overlay']) if (i[k]) i[k] = map.get(i[k]) || '';
  }
  return design;
}
module.exports = { sanitizeDesign, importDesign, SCREENS, MEDIA };
