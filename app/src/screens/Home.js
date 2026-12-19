import { h, empty } from '../app/dom.js';
import { ConsoleCard, AddCard } from '../components/ConsoleCard.js';
import { renderDesign } from './Design.js';
import { actionsFor } from './Screens.js';

export function Home({ state, go, install }) {
  const s = state.settings;
  const dh = state.design?.emulators;
  if (dh) return h('div', { class: 'home' }, renderDesign(dh, {
    reserve: 130, actions: actionsFor(state, go),
    list: [...state.consoles.map(c => ({ label: c.shortName, img: c.urls.cover || c.urls.icon, click: () => go(`console/${c.id}`) })), { label: 'Adicionar emulador', plus: true, click: install }]
  }));
  const grid = h('div', { class: 'grid', style: s.columns ? `grid-template-columns: repeat(${s.columns}, minmax(0, var(--card-size)))` : '' },
    state.consoles.map(c => ConsoleCard(c, s, () => go(`console/${c.id}`))), AddCard(install));
  return h('div', { class: 'home' },
    state.consoles.length ? null : empty('Nenhum console instalado', 'Use o cartão “+” para instalar um pacote ou criar um console.'),
    grid);
}
