// Editor de tela: o usuário monta páginas livres com jogos, imagens, textos e botões.
import { h, button } from '../app/dom.js';
import { call, store } from '../app/store.js';
import { tabBackground } from '../themes/apply.js';
import { cover } from './Library.js';

export const organizing = new Set(); // consoles em modo de edição
const W = 1280;
const memory = {}; // página aberta e item selecionado, por console
const DEF = { view: 'lista', height: 720, names: true, onClick: 'details', effect: 'fade', pages: [] };
const rnd = p => `${p}${Math.random().toString(36).slice(2, 8)}`;
const newPage = n => ({ id: rnd('p'), name: `Página ${n}`, anim: '', background: '', items: [] });
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function Board({ c, games, open, go }) {
  const editing = organizing.has(c.id);
  const st = memory[c.id] ||= { page: 0, sel: null };
  const screen = structuredClone({ ...DEF, ...c.screen });
  if (!screen.pages.length) screen.pages.push(newPage(1));
  st.page = Math.min(st.page, screen.pages.length - 1);
  const byId = new Map(games.map(g => [g.id, g]));
  const sorted = [...games].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const page = () => screen.pages[st.page];
  const el = h('div', { class: `board-view${editing ? ' editing' : ''}` });
  let dir = 0;

  const commit = fn => { screen.view = 'tela'; fn(screen); return call('console:update', { id: c.id, patch: { screen } }); };
  const goPage = n => { if (screen.pages.length < 2) return; st.page = (n + screen.pages.length) % screen.pages.length; st.sel = null; dir = 1; draw(); };
  el.flip = n => goPage(st.page + n);

  const act = a => {
    if (a === 'next') goPage(st.page + 1); else if (a === 'prev') goPage(st.page - 1);
    else if (a === 'home') go('home');
    else { const i = screen.pages.findIndex(p => `page:${p.id}` === a); if (i >= 0) goPage(i); }
  };

  function itemEl(it, scale) {
    const style = `left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;z-index:${it.z || 0}`;
    let node;
    if (it.type === 'game') {
      const g = byId.get(it.gameId);
      if (!g && !editing) return null;
      const names = it.showName ?? screen.names;
      node = h('button', { type: 'button', class: `citem game-item${g?.missing ? ' missing' : ''}`, style, 'aria-label': g ? g.name : 'Jogo' },
        g ? [cover(g), names ? h('span', { class: 'name' }, g.name) : null] : h('span', { class: 'letters' }, 'Sem jogo'));
      if (!editing && g) node.addEventListener('click', () => open(g));
    } else if (it.type === 'image') {
      node = h('div', { class: 'citem', style }, it.url ? h('img', { class: 'free', src: it.url, alt: '', style: `object-fit:${it.fit}` }) : h('span', { class: 'letters' }, 'Imagem'));
    } else if (it.type === 'text') {
      node = h('div', { class: 'citem text', style: `${style};font-size:${it.size}px;color:${it.color};font-weight:${it.bold ? 800 : 400}` }, it.text);
    } else {
      node = h('button', { type: 'button', class: 'citem btn2', style: `${style};font-size:${it.size}px;color:${it.color};background:${it.fill};font-weight:${it.bold ? 800 : 400}` }, it.text);
      if (!editing) node.addEventListener('click', () => act(it.action));
    }
    if (!editing) return node;
    node.draggable = false;
    node.append(h('span', { class: 'handle', 'data-handle': '1' }));
    if (st.sel === it.id) node.classList.add('sel');
    node.addEventListener('pointerdown', e => {
      e.preventDefault();
      const resize = !!e.target.dataset.handle;
      const changed = st.sel !== it.id;
      st.sel = it.id;
      for (const n of node.parentNode.children) n.classList.toggle('sel', n === node);
      const sx = e.clientX, sy = e.clientY, o = { ...it };
      let moved = false;
      node.setPointerCapture(e.pointerId);
      const move = ev => {
        const dx = (ev.clientX - sx) / scale(), dy = (ev.clientY - sy) / scale();
        if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
        if (resize) { it.w = Math.max(20, Math.round(o.w + dx)); it.h = Math.max(20, Math.round(o.h + dy)); }
        else { it.x = Math.round(o.x + dx); it.y = Math.round(o.y + dy); }
        Object.assign(node.style, { left: `${it.x}px`, top: `${it.y}px`, width: `${it.w}px`, height: `${it.h}px` });
      };
      const up = () => { node.removeEventListener('pointermove', move); node.removeEventListener('pointerup', up); if (moved) commit(() => {}); else if (changed) draw(); };
      node.addEventListener('pointermove', move); node.addEventListener('pointerup', up);
    });
    return node;
  }

  function draw() {
    const p = page();
    tabBackground(p.backgroundUrl, p.anim);
    const canvas = h('div', { class: `canvas${dir && screen.effect !== 'none' ? ` go-${screen.effect}` : ''}`, style: `height:${screen.height}px` });
    dir = 0;
    const stage = h('div', { class: 'stage2' }, canvas);
    const scale = () => stage.clientWidth / W || 1;
    const fit = () => { const s = scale(); canvas.style.transform = `scale(${s})`; stage.style.height = `${screen.height * s}px`; };
    p.items.forEach((it, n) => { it.z = n; const node = itemEl(it, scale); if (node) canvas.append(node); });
    if (editing) canvas.addEventListener('pointerdown', e => { if (e.target === canvas) { st.sel = null; draw(); } });
    new ResizeObserver(fit).observe(stage);
    const pager = !editing && screen.pages.length > 1 && !p.items.some(i => i.type === 'button')
      ? h('div', { class: 'pagebar center' }, screen.pages.map((q, i) => h('button', { type: 'button', class: `btn${i === st.page ? ' primary' : ''}`, onclick: () => goPage(i) }, q.name))) : null;
    el.replaceChildren(...[stage, pager, editing ? panel() : null].filter(Boolean));
    fit();
  }

  const field = (label, control) => h('label', { class: 'field' }, h('span', {}, label), control);
  const select = (value, options, onchange) => { const s = h('select', { onchange: e => onchange(e.target.value) }, options.map(([v, l]) => h('option', { value: v }, l))); s.value = value; return s; };
  const number = (value, min, max, onchange) => h('input', { type: 'number', min, max, value, onchange: e => onchange(Number(e.target.value)) });
  const color = (value, onchange) => h('input', { type: 'color', value, onchange: e => onchange(e.target.value) });
  const check = (label, value, onchange) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: value, onchange: e => onchange(e.target.checked) }), ` ${label}`);

  const add = item => commit(s => { const id = rnd('i'); s.pages[st.page].items.push({ id, ...item }); st.sel = id; });
  const free = () => { const used = new Set(page().items.map(i => i.gameId)); return sorted.find(g => !used.has(g.id)) || sorted[0]; };

  const distribute = (cols, rows) => commit(s => {
    const placed = new Set(s.pages.flatMap(p => p.items.filter(i => i.type === 'game').map(i => i.gameId)));
    const todo = sorted.filter(g => !placed.has(g.id));
    const gap = 24, m = 48, top = 90, w = Math.floor((W - 2 * m - gap * (cols - 1)) / cols), hh = Math.round(w * 1.3);
    s.height = Math.max(s.height, top + rows * (hh + gap) + 20);
    for (let pi = st.page; todo.length; pi++) {
      const p = s.pages[pi] ||= newPage(pi + 1);
      for (let r = 0; r < rows && todo.length; r++) for (let k = 0; k < cols && todo.length; k++) {
        const box = { x: m + k * (w + gap), y: top + r * (hh + gap), w, h: hh };
        if (p.items.some(i => hit(i, box))) continue;
        p.items.push({ id: rnd('i'), type: 'game', gameId: todo.shift().id, showName: null, ...box });
      }
    }
  });

  function panel() {
    const p = page(), it = p.items.find(i => i.id === st.sel);
    const gridCols = h('input', { type: 'number', min: 1, max: 10, value: 5 }), gridRows = h('input', { type: 'number', min: 1, max: 10, value: 2 });
    const name = h('input', { type: 'text', maxLength: 30, value: p.name, onchange: e => commit(() => { p.name = e.target.value; }) });
    return h('div', { class: 'panel organize' },
      h('p', {}, 'Clique num item para selecionar; arraste para mover e puxe a bolinha para mudar o tamanho. A capa de cada jogo continua sendo a que você deixou junto da ROM.'),
      h('div', { class: 'pagebar' },
        screen.pages.map((q, i) => h('button', { type: 'button', class: `btn${i === st.page ? ' primary' : ''}`, onclick: () => goPage(i) }, q.name)),
        button('+ Página', () => commit(s => { s.pages.push(newPage(s.pages.length + 1)); st.page = s.pages.length - 1; st.sel = null; }))),
      h('div', { class: 'row' },
        field('Nome da página', name),
        field('Animação do fundo', select(p.anim, [['', 'Igual à do console'], ['none', 'Nenhuma'], ['pan', 'Deslizar'], ['zoom', 'Respirar'], ['snow', 'Neve'], ['stars', 'Estrelas'], ['scanlines', 'TV antiga']], v => commit(() => { p.anim = v; }))),
        button('Fundo (imagem ou GIF)', async () => { const f = await call('pick:image'); if (f && f !== true) commit(() => { p.background = f; }); }),
        p.background ? button('Tirar fundo', () => commit(() => { p.background = ''; })) : null,
        screen.pages.length > 1 ? [button('◀ Mover', () => commit(s => { const i = st.page; if (i > 0) { [s.pages[i - 1], s.pages[i]] = [s.pages[i], s.pages[i - 1]]; st.page--; } })),
          button('Mover ▶', () => commit(s => { const i = st.page; if (i < s.pages.length - 1) { [s.pages[i + 1], s.pages[i]] = [s.pages[i], s.pages[i + 1]]; st.page++; } })),
          button('Excluir página', () => commit(s => { s.pages.splice(st.page, 1); st.page = 0; st.sel = null; }), 'danger')] : null),
      h('div', { class: 'row' },
        field('Altura da tela (rolagem se for grande)', number(screen.height, 400, 4000, v => commit(s => { s.height = v; }))),
        field('Ao clicar num jogo', select(screen.onClick, [['details', 'Abrir tela com detalhes'], ['launch', 'Jogar direto']], v => commit(s => { s.onClick = v; }))),
        field('Troca de página', select(screen.effect, [['fade', 'Esmaecer'], ['slide', 'Deslizar'], ['zoom', 'Aproximar'], ['none', 'Sem efeito']], v => commit(s => { s.effect = v; }))),
        check('Mostrar nome dos jogos', screen.names, v => commit(s => { s.names = v; }))),
      h('h3', {}, 'Adicionar'),
      h('div', { class: 'row' },
        button('+ Jogo', () => { const g = free(); if (g) add({ type: 'game', gameId: g.id, showName: null, x: 80, y: 100, w: 200, h: 260 }); }),
        button('+ Imagem', async () => { const f = await call('pick:image'); if (f && f !== true) add({ type: 'image', file: f, fit: 'contain', x: 80, y: 80, w: 300, h: 200 }); }),
        button('+ Texto', () => add({ type: 'text', text: 'Meu texto', size: 40, bold: true, color: '#ffffff', x: 80, y: 20, w: 500, h: 60 })),
        button('+ Botão', () => add({ type: 'button', text: 'Próxima ›', size: 28, bold: true, color: '#ffffff', fill: '#2b7fff', action: 'next', x: 1000, y: screen.height - 90, w: 220, h: 60 })),
        field('Colunas', gridCols), field('Linhas', gridRows),
        button('Distribuir jogos que faltam', () => distribute(Math.max(1, Math.min(10, Number(gridCols.value) || 5)), Math.max(1, Math.min(10, Number(gridRows.value) || 2))), 'primary')),
      it ? itemPanel(p, it) : h('p', { class: 'center' }, 'Nenhum item selecionado.'),
      h('div', { class: 'row' },
        select(screen.view, [['tela', 'Mostrar: minha tela'], ['lista', 'Mostrar: lista (padrão)']], v => commit(s => { s.view = v; })),
        button('Concluir', () => { organizing.delete(c.id); st.sel = null; store.render(); }, 'primary')));
  }

  function itemPanel(p, it) {
    const set = (k, v) => commit(() => { it[k] = v; });
    const geo = ['x', 'y', 'w', 'h'].map(k => field({ x: 'X', y: 'Y', w: 'Largura', h: 'Altura' }[k], number(it[k], -2000, 8000, v => set(k, v))));
    const extra = [];
    if (it.type === 'game') extra.push(
      field('Jogo', select(it.gameId, [['', '(nenhum)'], ...sorted.map(g => [g.id, g.name])], v => set('gameId', v))),
      field('Nome', select(String(it.showName), [['null', 'Padrão da tela'], ['true', 'Mostrar'], ['false', 'Ocultar']], v => set('showName', v === 'null' ? null : v === 'true'))));
    if (it.type === 'image') extra.push(
      button('Trocar imagem', async () => { const f = await call('pick:image'); if (f && f !== true) set('file', f); }),
      field('Encaixe', select(it.fit, [['contain', 'Mostrar inteira'], ['cover', 'Preencher']], v => set('fit', v))));
    if (it.type === 'text' || it.type === 'button') extra.push(
      field('Texto', h('input', { type: 'text', value: it.text, onchange: e => set('text', e.target.value) })),
      field('Tamanho', number(it.size, 8, 200, v => set('size', v))),
      field('Cor do texto', color(it.color, v => set('color', v))),
      check('Negrito', it.bold, v => set('bold', v)));
    if (it.type === 'button') extra.push(
      field('Cor do botão', color(it.fill, v => set('fill', v))),
      field('O que faz', select(it.action, [['next', 'Próxima página'], ['prev', 'Página anterior'], ['home', 'Voltar ao início'], ...screen.pages.map(q => [`page:${q.id}`, `Ir para: ${q.name}`])], v => set('action', v))));
    return h('div', {}, h('h3', {}, { game: 'Jogo selecionado', image: 'Imagem selecionada', text: 'Texto selecionado', button: 'Botão selecionado' }[it.type]),
      h('div', { class: 'row' }, geo, extra,
        button('Para frente', () => commit(() => { p.items.splice(p.items.indexOf(it), 1); p.items.push(it); })),
        button('Duplicar', () => commit(() => { const copy = { ...it, id: rnd('i'), x: it.x + 30, y: it.y + 30 }; p.items.push(copy); st.sel = copy.id; })),
        button('Excluir', () => commit(() => { p.items.splice(p.items.indexOf(it), 1); st.sel = null; }), 'danger')));
  }

  draw();
  return el;
}
