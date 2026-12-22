import { h } from '../app/dom.js';
import { icon } from './icons.js';
import { showModel, hideModel, aimModel } from './ModelViewer.js';
import { play } from './sounds.js';

export function ConsoleCard(c, settings, onOpen) {
  const art = c.urls.icon
    ? h('img', { class: 'icon', src: c.urls.icon, alt: '', onerror: e => { const d = h('div', { class: 'icon' }); d.innerHTML = icon(c.shape); e.target.replaceWith(d); } })
    : (() => { const d = h('div', { class: 'icon' }); d.innerHTML = icon(c.shape); return d; })();
  const card = h('button', { type: 'button', class: 'card', 'data-console': c.id, onclick: () => { play('select', c); onOpen(c); } },
    h('span', { class: 'stage' }, art),
    h('span', { class: 'name' }, c.shortName),
    c.demo ? h('span', { class: 'tag' }, 'exemplo') : null);
  const aim = e => {
    const r = card.getBoundingClientRect();
    aimModel(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
  };
  const light = () => document.body.classList.contains('pi'); // Raspberry Pi: sem modelo 3D (poupa memória e vídeo)
  card.addEventListener('pointerenter', e => { play('hover', c); aim(e); if (!light()) showModel(card, c, settings); });
  card.addEventListener('pointermove', aim);
  card.addEventListener('pointerleave', hideModel);
  // Teclado e controle não têm "hover": o foco mostra o mesmo modelo.
  card.addEventListener('focus', () => { if (card.matches(':focus-visible') && !light()) { aimModel(0, 0); showModel(card, c, settings); } });
  card.addEventListener('blur', hideModel);
  return card;
}

export function AddCard(onClick) {
  return h('button', { type: 'button', class: 'card add', id: 'add-card', onclick: () => { play('select'); onClick(); }, onpointerenter: () => play('hover') },
    h('span', { class: 'stage' }, h('span', { class: 'plus' }, '+')), h('span', { class: 'name' }, 'Adicionar emulador'));
}
