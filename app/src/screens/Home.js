import { h, empty } from '../app/dom.js';
import { ConsoleCard, AddCard } from '../components/ConsoleCard.js';

export function Home({ state, go, install }) {
  const s = state.settings;
  const grid = h('div', { class: 'grid', style: s.columns ? `grid-template-columns: repeat(${s.columns}, minmax(0, var(--card-size)))` : '' },
    state.consoles.map(c => ConsoleCard(c, s, () => go(`console/${c.id}`))), AddCard(install));
  const channels = s.homeLayout === 'channels';
  if (channels) {
    // Quadros vazios completam as fileiras, como num menu de canais.
    const used = state.consoles.length + 1;
    for (let i = used; i < Math.max(12, Math.ceil(used / 4) * 4); i++) grid.append(h('span', { class: 'slot', 'aria-hidden': 'true' }));
  }
  return h('div', { class: 'home' },
    state.consoles.length ? null : empty('Nenhum console instalado', 'Use o cartão “+” para instalar um pacote ou criar um console.'),
    grid,
    channels ? clock() : null);
}

function clock() {
  const time = h('strong'), date = h('span');
  const bar = h('div', { class: 'clockbar' }, time, date);
  const tick = () => {
    const now = new Date();
    time.textContent = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    date.textContent = now.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
    setTimeout(() => { if (bar.isConnected) tick(); }, 5000);
  };
  tick();
  return bar;
}
