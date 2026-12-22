import { h, button, empty } from '../app/dom.js';
import { api, call, store, consoleById } from '../app/store.js';
import { modal, toast } from '../components/modal.js';
import { play } from '../components/sounds.js';
import { renderDesign } from './Design.js';
import { actionsFor } from './Screens.js';
import { clearModelCache } from '../components/ModelViewer.js';

const view = {}; // busca e filtro lembrados por tela
const scanned = new Set();
let launching = false;

export async function launch(c, g) {
  if (launching) return;
  launching = true;
  const m = modal('Iniciando…');
  m.body.append(h('div', { class: 'spinner' }), h('p', { class: 'center' }, `${g.name} — ${c.shortName}`));
  play('select', c);
  const ok = await call('games:launch', { id: c.id, gameId: g.id });
  setTimeout(() => { m.close(); launching = false; }, ok ? 1500 : 0);
}

function modelAdjust(c) {
  const m = modal('Modelo 3D'), rot = c.model?.rotation || [0, 0, 0];
  const num = (v, min, max, step) => h('input', { type: 'number', value: v, min, max, step });
  const x = num(rot[0], -360, 360, 15), y = num(rot[1], -360, 360, 15), z = num(rot[2], -360, 360, 15), k = num(c.model?.scale || 1, .1, 10, .1);
  const f = (t, i) => h('label', { class: 'field' }, h('span', {}, t), i);
  m.body.append(h('p', { class: 'note' }, 'Se o modelo aparece deitado ou virado, gire aqui (em graus, de 90 em 90 costuma resolver). Passe o mouse no cartão do console para conferir.'),
    f('Girar em X (frente/trás)', x), f('Girar em Y (esquerda/direita)', y), f('Girar em Z (de lado)', z), f('Tamanho (1 = normal)', k));
  m.foot.append(button('Cancelar', () => m.close()), button('Salvar', async () => {
    if (await call('console:update', { id: c.id, patch: { model: { rotation: [x.value, y.value, z.value], scale: k.value } } })) { clearModelCache(); m.close(); toast('Modelo atualizado.'); }
  }, 'primary'));
}

const plain = new Set(); // consoles que voltaram à lista padrão nesta sessão
const designOf = (c, state, kind) => c.design?.[kind] || state.design?.[kind];

/** Animação estilo "canal do Wii": o painel cresce a partir do cartão do jogo que foi tocado. */
function zoomFrom(m, rect) {
  const box = m.overlay.querySelector('.modal');
  if (!rect || !box || !box.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  requestAnimationFrame(() => {
    const to = box.getBoundingClientRect();
    if (!to.width) return;
    const dx = rect.left + rect.width / 2 - (to.left + to.width / 2), dy = rect.top + rect.height / 2 - (to.top + to.height / 2);
    box.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${Math.max(.1, rect.width / to.width)})`, opacity: .2 }, { transform: 'none', opacity: 1 }],
      { duration: document.body.classList.contains('pi') ? 220 : 340, easing: 'cubic-bezier(.2,.9,.25,1)' });
  });
}

function details(c, g, state, go, from) {
  const dd = designOf(c, state, 'details');
  if (dd && !plain.has(c.id)) {
    const m = modal(g.name, { wide: true });
    m.overlay.classList.add('bare');
    m.body.append(renderDesign(dd, { game: g, console: c, reserve: 40, actions: actionsFor(state, go, { back: () => m.close(), play: () => { m.close(); launch(c, g); } }, c) }));
    m.foot.append(button('Fechar', () => m.close()));
    zoomFrom(m, from);
    return;
  }
  const fav = state.favorites.includes(g.id);
  const m = modal(g.name, { wide: true });
  const act = async (channel, extra = {}) => { m.close(); await call(channel, { id: c.id, gameId: g.id, ...extra }); };
  const clip = g.trailerUrl ? h('video', { class: 'preview-video', src: g.trailerUrl, muted: true, loop: true, playsInline: true, preload: 'metadata', controls: true }) : null;
  if (clip) { clip.muted = true; clip.addEventListener('loadeddata', () => clip.play().catch(() => {})); const stop = new MutationObserver(() => { if (!clip.isConnected) { clip.pause(); clip.removeAttribute('src'); clip.load(); stop.disconnect(); } }); stop.observe(document.body, { childList: true, subtree: true }); }
  m.body.append(h('div', { class: 'split channel' },
    h('div', { class: 'channel-cover' }, cover(g), h('span', { class: 'reflect' })),
    h('div', { class: 'channel-info' },
    clip,
    g.description ? h('p', { class: 'desc' }, g.description) : null,
    h('dl', {},
      h('dt', {}, 'Console'), h('dd', {}, c.name),
      h('dt', {}, 'Arquivo'), h('dd', { class: 'path' }, g.path),
      h('dt', {}, 'Tamanho'), h('dd', {}, `${(g.size / 1048576).toFixed(2)} MB`),
      g.missing ? h('dd', { class: 'bad' }, 'Arquivo não encontrado neste local.') : null,
      g.duplicate ? h('dd', { class: 'warn' }, 'Parece haver outra cópia deste jogo.') : null))));
  zoomFrom(m, from);
  m.foot.append(
    button('▶ Jogar', () => { m.close(); launch(c, g); }, 'primary'),
    button(fav ? '★ Desfavoritar' : '☆ Favoritar', () => act('games:favorite')),
    button('Escolher capa', () => act('games:cover')),
    button('Abrir localização', () => call('games:reveal', { id: c.id, gameId: g.id })),
    button('Remover da biblioteca', () => act('games:remove')),
    button('Apagar arquivo…', () => act('games:remove', { deleteFile: true }), 'danger'));
}

export const cover = g => {
  const { coverShape, coverFrame, coverFit } = g.style || {};
  const box = h('span', { class: 'cover' });
  for (const [k, v] of Object.entries({ coverShape, coverFrame, coverFit })) if (v) box.dataset[k] = v;
  const fallback = () => box.replaceChildren(h('span', { class: 'letters' }, g.name.slice(0, 2).toUpperCase()));
  if (g.coverUrl) box.append(h('img', { src: g.coverUrl, alt: '', loading: 'lazy', onerror: fallback })); else fallback();
  return box;
};

/** Tela de um console, da biblioteca geral ou dos favoritos. */
export function Library({ state, go, consoleId, onlyFavorites, configure, editTheme }) {
  const c = consoleId && consoleById(consoleId);
  const key = consoleId || (onlyFavorites ? 'fav' : 'all');
  const v = view[key] ||= { q: '', filter: 'all', sort: state.settings.sort };
  const lastPlayed = new Map();
  for (const x of state.history) if (!lastPlayed.has(x.gameId)) lastPlayed.set(x.gameId, x.at);
  const all = (c ? [c] : state.consoles).flatMap(k => (state.games[k.id] || []).map(g => ({ g, k })));

  const grid = h('div', { class: 'games' }), count = h('span', { class: 'count' });
  const draw = () => {
    let list = all.filter(({ g }) => g.name.toLowerCase().includes(v.q.toLowerCase()));
    if (onlyFavorites || v.filter === 'fav') list = list.filter(x => state.favorites.includes(x.g.id));
    if (v.filter === 'recent') list = list.filter(x => lastPlayed.has(x.g.id)).sort((a, b) => lastPlayed.get(b.g.id).localeCompare(lastPlayed.get(a.g.id)));
    else list.sort((a, b) => a.g.name.localeCompare(b.g.name, 'pt-BR') * (v.sort === 'za' ? -1 : 1));
    count.textContent = `${list.length} jogo(s)`;
    grid.replaceChildren(...list.map(({ g, k }) => h('button', { type: 'button', class: `game${state.settings.showCovers ? '' : ' compact'}${g.missing ? ' missing' : ''}`, onclick: e => details(k, g, state, go, e.currentTarget.getBoundingClientRect()) },
      state.settings.showCovers ? cover(g) : null,
      h('span', { class: 'name' }, `${state.favorites.includes(g.id) ? '★ ' : ''}${g.name}`),
      c ? null : h('small', {}, k.shortName))));
    if (!list.length) grid.replaceChildren(empty('Nenhum jogo encontrado',
      !c ? 'Abra um console e escolha a pasta de ROMs.' : all.length ? 'Nada corresponde à busca ou ao filtro.' : `Escolha a pasta com seus jogos (${c.emulator.extensions.join(', ')}) ou adicione arquivos.`));
  };

  const scan = async () => { if (await call('games:scan', { id: c.id })) toast('Biblioteca atualizada.'); };
  const chooseDir = async () => {
    const dir = await call('pick:folder');
    if (dir && await call('console:update', { id: c.id, patch: { roms: { directory: dir } } })) await scan();
  };
  const select = (value, options, onchange) => {
    const s = h('select', { onchange: e => onchange(e.target.value) }, options.map(([val, label]) => h('option', { value: val }, label)));
    s.value = value;
    return s;
  };

  if (c && state.settings.autoScan && !scanned.has(c.id) && (c.roms.directory || state.settings.romDir)) {
    scanned.add(c.id);
    queueMicrotask(() => call('games:scan', { id: c.id }));
  }

  const dg = c && !plain.has(c.id) && designOf(c, state, 'games');
  const el = h('div', { class: 'library' },
    h('div', { class: 'title' },
      c ? button('← Voltar', () => go('home')) : null,
      h('h1', {}, c ? c.name : onlyFavorites ? 'Favoritos' : 'Biblioteca'), count),
    h('div', { class: 'toolbar' },
      dg ? null : [h('input', { type: 'search', placeholder: 'Pesquisar por nome…', value: v.q, oninput: e => { v.q = e.target.value; draw(); } }),
      onlyFavorites ? null : select(v.filter, [['all', 'Todos'], ['fav', 'Favoritos'], ['recent', 'Recentes']], x => { v.filter = x; draw(); }),
      select(v.sort, [['az', 'Nome (A-Z)'], ['za', 'Nome (Z-A)']], x => { v.sort = x; draw(); })],
      c ? [
        button('Atualizar', scan),
        button('Pasta de ROMs', chooseDir),
        button('+ Adicionar jogos', async () => {
          const r = await call('games:add', { id: c.id });
          if (r?.added) toast(`${r.added} jogo(s) adicionado(s).`);
        }, 'primary'),
        button('+ Jogo (.zip)', async () => {
          const r = await call('games:importZip', { id: c.id });
          if (r?.added) toast(`${r.added} jogo(s) importado(s).`);
        }),
        button('Importar tela', () => call('design:import', { id: c.id })),
        designOf(c, state, 'games') || designOf(c, state, 'details')
          ? button(plain.has(c.id) ? 'Usar minha tela' : 'Usar lista padrão', () => { plain.has(c.id) ? plain.delete(c.id) : plain.add(c.id); store.render(); }) : null,
        c.design ? button('Remover tela', () => call('design:clear', { id: c.id })) : null,
        button('Emulador', () => configure(c)),
        c.urls.model ? button('Modelo 3D', () => modelAdjust(c)) : null,
        button('Tema', () => editTheme(c))
      ] : null),
    c && !c.emulator.path ? h('p', { class: 'notice' }, 'Nenhum emulador configurado. ', button('Configurar agora', () => configure(c))) : null,
    dg ? renderDesign(dg, {
      console: c, reserve: 250,
      list: all.filter(({ g }) => !g.hidden).sort((a, b) => a.g.name.localeCompare(b.g.name, 'pt-BR')).map(({ g }) => ({ label: g.name, img: g.coverUrl, click: () => (dg.onClick === 'launch' ? launch(c, g) : details(c, g, state, go)), open: () => details(c, g, state, go), play: () => launch(c, g) })),
      actions: actionsFor(state, go, { back: () => go('home') }, c)
    }) : grid);

  if (c) {
    el.addEventListener('dragover', e => e.preventDefault());
    el.addEventListener('drop', async e => {
      e.preventDefault();
      const files = [...e.dataTransfer.files].map(f => api.pathForFile(f));
      const r = await call('games:addDropped', { id: c.id, files });
      if (r) toast(`${r.added} adicionado(s)${r.refused ? `, ${r.refused} incompatível(is)` : ''}.`, r.refused ? 'error' : 'info');
    });
  }
  if (!dg) draw();
  return el;
}

export function History({ state, go }) {
  return h('div', { class: 'library' },
    h('div', { class: 'title' }, h('h1', {}, 'Histórico'),
      state.history.length ? button('Limpar histórico', () => call('history:clear')) : null),
    state.history.length
      ? h('div', { class: 'list' }, state.history.map(x => h('button', { type: 'button', class: 'item', onclick: () => state.consoles.some(c => c.id === x.consoleId) && go(`console/${x.consoleId}`) },
          h('strong', {}, x.name), h('span', {}, x.console), h('time', {}, new Date(x.at).toLocaleString('pt-BR')))))
      : empty('Nada por aqui ainda', 'Os jogos que você abrir aparecem nesta lista.'));
}
