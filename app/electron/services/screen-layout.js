'use strict';
// Organização da tela de um console (abas, posições, fundo por aba). Só campos conhecidos passam.
const ANIMS = ['', 'none', 'pan', 'zoom', 'snow', 'stars', 'scanlines'];
const one = (value, list) => list.includes(value) ? value : list[0];
const int = (v, min, max, def) => Number.isInteger(v) ? Math.min(max, Math.max(min, v)) : def;
const text = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';

function sanitizeScreen(s = {}) {
  const tabs = (Array.isArray(s.tabs) ? s.tabs : []).slice(0, 100).map((t, i) => {
    const slots = {};
    for (const [k, id] of Object.entries(t?.slots || {}))
      if (/^\d{1,2}$/.test(k) && Number(k) < 40 && typeof id === 'string' && id.length <= 200) slots[k] = id;
    return {
      id: /^[\w-]{1,40}$/.test(t?.id) ? t.id : `aba-${i + 1}`,
      name: text(t?.name, 30) || `Aba ${i + 1}`,
      anim: one(t?.anim, ANIMS),
      background: typeof t?.background === 'string' ? t.background : '',
      slots
    };
  });
  return {
    view: one(s.view, ['lista', 'abas']),
    cols: int(s.cols, 2, 8, 4), rows: int(s.rows, 1, 5, 3),
    nav: one(s.nav, ['top', 'bottom', 'arrows']),
    effect: one(s.effect, ['slide', 'fade', 'zoom', 'none']),
    names: s.names !== false, empty: s.empty !== false,
    tabs
  };
}
module.exports = { sanitizeScreen };
