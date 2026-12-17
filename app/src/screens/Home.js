import { h, empty } from '../app/dom.js';
import { ConsoleCard, AddCard } from '../components/ConsoleCard.js';

export function Home({ state, go, install }) {
  const s = state.settings;
  const grid = h('div', { class: 'grid', style: s.columns ? `grid-template-columns: repeat(${s.columns}, minmax(0, var(--card-size)))` : '' },
    state.consoles.map(c => ConsoleCard(c, s, () => go(`console/${c.id}`))), AddCard(install));
  return h('div', { class: 'home' },
    state.consoles.length ? null : empty('Nenhum console instalado', 'Use o cartão “+” para instalar um pacote ou criar um console.'),
    grid);
}
