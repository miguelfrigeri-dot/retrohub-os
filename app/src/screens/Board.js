// Tela em abas: cada jogo pode ficar em um lugar escolhido pelo usuário.
import { h, button } from '../app/dom.js';
import { call, store } from '../app/store.js';
import { tabBackground } from '../themes/apply.js';
import { cover } from './Library.js';

export const organizing = new Set(); // consoles em modo de organização
const current = {}, picked = {}; // aba aberta e jogo selecionado, por console

const DEFAULTS = { view: 'lista', cols: 4, rows: 3, nav: 'top', effect: 'slide', names: true, empty: true, tabs: [] };

/** Jogos com lugar escolhido ficam onde estão; os demais ocupam os espaços livres. */
function pages(screen, games) {
  const size = screen.cols * screen.rows;
  const byId = new Map(games.map(g => [g.id, g])), used = new Set();
  const list = (screen.tabs.length ? screen.tabs : [{ id: 'aba-1', name: 'Aba 1', anim: '', background: '', slots: {} }]).map(t => {
    const cells = Array(size).fill(null);
    for (const [i, id] of Object.entries(t.slots)) if (i < size && byId.has(id) && !used.has(id)) { cells[i] = byId.get(id); used.add(id); }
    return { ...t, cells };
  });
  const rest = games.filter(g => !used.has(g.id)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  for (let p = 0; rest.length; p++) {
    if (p === list.length) list.push({ id: `aba-${Date.now().toString(36)}-${p}`, name: `Aba ${p + 1}`, anim: '', background: '', slots: {}, cells: Array(size).fill(null) });
    for (let i = 0; i < size && rest.length; i++) if (!list[p].cells[i]) list[p].cells[i] = rest.shift();
  }
  return list;
}

/** Fixa o que está na tela, para as posições não mudarem sozinhas. */
const freeze = list => list.map(({ cells, backgroundUrl, ...t }) => ({ ...t, slots: Object.fromEntries(cells.flatMap((g, i) => g ? [[i, g.id]] : [])) }));

export function Board({ c, games, open }) {
  const screen = { ...DEFAULTS, ...c.screen };
  const editing = organizing.has(c.id);
  const list = pages(screen, games);
  const el = h('div', { class: `board-view nav-${screen.nav}` });
  const save = patch => call('console:update', { id: c.id, patch: { screen: { ...screen, tabs: freeze(list), ...patch } } });
  let index = Math.min(current[c.id] || 0, list.length - 1);

  const move = async (from, to) => {
    const a = list[from.tab].cells, b = list[to.tab].cells;
    [a[from.cell], b[to.cell]] = [b[to.cell], a[from.cell]];
    delete picked[c.id];
    await save();
  };

  const show = (n, dir = 0, focus) => {
    index = current[c.id] = (n + list.length) % list.length;
    const tab = list[index];
    tabBackground(tab.backgroundUrl, tab.anim);
    const tabs = h('div', { class: 'tabs', role: 'tablist' }, list.map((t, i) =>
      h('button', { type: 'button', role: 'tab', class: `btn${i === index ? ' primary' : ''}`, onclick: () => show(i, i - index, '.tabs .primary') }, t.name)));
    const grid = h('div', { class: `board${dir && screen.effect !== 'none' ? ` go-${screen.effect}${dir < 0 ? ' back' : ''}` : ''}`, style: `--cols:${screen.cols};--rows:${screen.rows}` },
      tab.cells.map((g, cell) => {
        if (!g && !editing) return h('span', { class: screen.empty ? 'slot' : 'slot blank' });
        const here = { tab: index, cell };
        const sel = picked[c.id];
        return h('button', {
          type: 'button', 'data-cell': cell, draggable: editing && !!g,
          class: `${g ? 'game' : 'slot'}${sel && sel.tab === index && sel.cell === cell ? ' picked' : ''}${g?.missing ? ' missing' : ''}`,
          'aria-label': g ? g.name : `Espaço vazio ${cell + 1}`,
          onclick: () => {
            if (!editing) return open(g);
            if (!sel) { if (g) { picked[c.id] = here; show(index, 0, `[data-cell="${cell}"]`); } return; }
            if (sel.tab === index && sel.cell === cell) { delete picked[c.id]; return show(index, 0, `[data-cell="${cell}"]`); }
            move(sel, here);
          },
          ondragstart: e => e.dataTransfer.setData('text/rh-cell', JSON.stringify(here)),
          ondragover: e => editing && e.preventDefault(),
          ondrop: e => {
            const from = e.dataTransfer.getData('text/rh-cell');
            if (!from) return;
            e.preventDefault(); e.stopPropagation();
            move(JSON.parse(from), here);
          }
        }, g ? [cover(g), screen.names ? h('span', { class: 'name' }, g.name) : null] : null);
      }));
    const arrows = screen.nav === 'arrows' && list.length > 1;
    const stage = h('div', { class: 'stage' },
      arrows ? button('‹', () => show(index - 1, -1, '.stage > .btn'), 'arrow') : null,
      grid,
      arrows ? button('›', () => show(index + 1, 1, '.stage > .btn:last-child'), 'arrow') : null);
    const bar = screen.nav === 'arrows' && !editing ? h('p', { class: 'center tabname' }, `${tab.name} · ${index + 1}/${list.length}`) : tabs;
    el.replaceChildren(...[editing ? panel(tab) : null, ...(screen.nav === 'top' || editing ? [bar, stage] : [stage, bar])].filter(Boolean));
    if (focus) el.querySelector(focus)?.focus();
  };

  const select = (label, value, options, onchange) => {
    const s = h('select', { onchange: e => onchange(e.target.value) }, options.map(([v, l]) => h('option', { value: v }, l)));
    s.value = String(value);
    return h('label', { class: 'field' }, h('span', {}, label), s);
  };
  const check = (label, key) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: screen[key], onchange: e => save({ [key]: e.target.checked }) }), ` ${label}`);
  const numbers = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => [String(a + i), String(a + i)]);
  const withTab = change => { const tabs = freeze(list); Object.assign(tabs[index], change); return save({ tabs }); };
  const shift = d => {
    const tabs = freeze(list), to = index + d;
    if (to < 0 || to >= tabs.length) return;
    [tabs[index], tabs[to]] = [tabs[to], tabs[index]];
    current[c.id] = to; delete picked[c.id];
    save({ tabs });
  };

  const panel = tab => {
    const name = h('input', { type: 'text', maxLength: 30, value: tab.name, onchange: e => withTab({ name: e.target.value }) });
    return h('div', { class: 'panel organize' },
      h('p', {}, 'Para mover um jogo: selecione-o e depois selecione o lugar (ou arraste). Para levar a outra aba, selecione o jogo, troque de aba e escolha o lugar.'),
      h('div', { class: 'cols' },
        select('Como mostrar os jogos', screen.view, [['lista', 'Lista (padrão)'], ['abas', 'Abas']], v => save({ view: v })),
        select('Colunas', screen.cols, numbers(2, 8), v => save({ cols: Number(v) })),
        select('Linhas', screen.rows, numbers(1, 5), v => save({ rows: Number(v) })),
        select('Onde ficam as abas', screen.nav, [['top', 'Em cima'], ['bottom', 'Embaixo'], ['arrows', 'Setas dos lados']], v => save({ nav: v })),
        select('Troca de aba', screen.effect, [['slide', 'Deslizar'], ['fade', 'Esmaecer'], ['zoom', 'Aproximar'], ['none', 'Sem efeito']], v => save({ effect: v })),
        h('label', { class: 'field' }, h('span', {}, 'Nome desta aba'), name),
        select('Animação desta aba', tab.anim, [['', 'Igual à do console'], ['none', 'Nenhuma'], ['pan', 'Deslizar'], ['zoom', 'Respirar'], ['snow', 'Neve'], ['stars', 'Estrelas'], ['scanlines', 'TV antiga']], v => withTab({ anim: v }))),
      check('Mostrar nomes dos jogos', 'names'), check('Mostrar quadros vazios', 'empty'),
      h('div', { class: 'row' },
        button('Fundo desta aba (imagem ou GIF)', async () => { const p = await call('pick:image'); if (p && p !== true) withTab({ background: p }); }),
        tab.background ? button('Tirar o fundo', () => withTab({ background: '' })) : null,
        button('+ Nova aba', () => { current[c.id] = list.length; save({ tabs: [...freeze(list), { id: `aba-${Date.now().toString(36)}`, name: `Aba ${list.length + 1}`, slots: {} }] }); }),
        button('◀ Aba', () => shift(-1)), button('Aba ▶', () => shift(1)),
        list.length > 1 ? button('Excluir aba', () => { delete picked[c.id]; save({ tabs: freeze(list).filter((_, i) => i !== index) }); }, 'danger') : null,
        button('Concluir', () => { organizing.delete(c.id); delete picked[c.id]; store.render(); }, 'primary')));
  };

  el.flip = n => { if (list.length > 1) show(index + n, n, '.board button'); };
  show(index);
  return el;
}
