'use strict';
// Tela de um console feita no editor: páginas com itens livres. Só campos conhecidos passam.
const ANIMS = ['', 'none', 'pan', 'zoom', 'snow', 'stars', 'scanlines'];
const one = (v, list) => list.includes(v) ? v : list[0];
const num = (v, min, max, def) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : def;
const text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const safeId = (v, def) => typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : def;

function sanitizeItem(i, n) {
  const type = ['game', 'image', 'text', 'button'].includes(i?.type) ? i.type : null;
  if (!type) return null;
  const item = {
    id: safeId(i.id, `i${n}`), type,
    x: num(i.x, -2000, 5000, 0), y: num(i.y, -2000, 8000, 0), w: num(i.w, 20, 3000, 200), h: num(i.h, 20, 3000, 200)
  };
  if (type === 'game') Object.assign(item, { gameId: text(i.gameId, 200), showName: typeof i.showName === 'boolean' ? i.showName : null });
  if (type === 'image') Object.assign(item, { file: typeof i.file === 'string' ? i.file : '', fit: one(i.fit, ['contain', 'cover']) });
  if (type === 'text' || type === 'button') Object.assign(item, {
    text: text(i.text, 200), size: num(i.size, 8, 200, 28), bold: !!i.bold,
    color: /^#[0-9a-f]{6}$/i.test(i.color) ? i.color : (type === 'button' ? '#ffffff' : '#ffffff')
  });
  if (type === 'button') Object.assign(item, {
    fill: /^#[0-9a-f]{6}$/i.test(i.fill) ? i.fill : '#2b7fff',
    action: typeof i.action === 'string' && /^(next|prev|home|page:[\w-]{1,40})$/.test(i.action) ? i.action : 'next'
  });
  return item;
}

function sanitizeScreen(s = {}) {
  const pages = (Array.isArray(s.pages) ? s.pages : []).slice(0, 30).map((p, n) => ({
    id: safeId(p?.id, `p${n + 1}`),
    name: text(p?.name, 30) || `Página ${n + 1}`,
    anim: one(p?.anim, ANIMS),
    background: typeof p?.background === 'string' ? p.background : '',
    items: (Array.isArray(p?.items) ? p.items : []).slice(0, 300).map(sanitizeItem).filter(Boolean)
  }));
  return {
    view: one(s.view, ['lista', 'tela']),
    height: num(s.height, 400, 4000, 720),
    names: s.names !== false,
    onClick: one(s.onClick, ['details', 'launch']),
    effect: one(s.effect, ['fade', 'slide', 'zoom', 'none']),
    pages
  };
}
module.exports = { sanitizeScreen };
