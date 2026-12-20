// Ações dos botões das telas feitas no RetroHub Config: ir para outra tela, abrir console, abrir/jogar um jogo.
import { h, button } from '../app/dom.js';
import { modal, toast } from '../components/modal.js';
import { renderDesign } from './Design.js';

const norm = s => String(s || '').trim().toLowerCase();

/** Telas personalizadas abrem por cima de tudo, uma de cada vez, com histórico para o "Voltar". */
export function actionsFor(state, go, base = {}, from = null) {
  const find = id => from?.design?.[id] || state.design?.[id];
  const closeAll = () => { while (open.m) { const m = open.m; open.m = null; open.stack.length = 0; m.close(); } };
  const open = actionsFor.open ||= { m: null, stack: [] };
  const acts = {
    ...base,
    home: () => { closeAll(); go('home'); },
    console: name => {
      const c = state.consoles.find(k => norm(k.name) === norm(name) || norm(k.shortName) === norm(name));
      if (!c) return toast(`Console "${name}" não encontrado.`, 'error');
      closeAll(); go(`console/${c.id}`);
    },
    game: async target => {
      const [cn, ...rest] = String(target || '').split('|'), title = rest.join('|');
      const c = state.consoles.find(k => norm(k.name) === norm(cn) || norm(k.shortName) === norm(cn));
      const g = c && (state.games[c.id] || []).find(x => norm(x.name) === norm(title));
      if (!g) return toast(`Jogo "${title || cn}" não encontrado.`, 'error');
      const { launch } = await import('./Library.js');
      launch(c, g);
    },
    os: async target => {
      const [id, ...rest] = String(target || '').split('|'), arg = rest.join('|');
      const routes = { wifi: 'system', settings: 'settings', library: 'library', favorites: 'favorites', history: 'history', manage: 'manage' };
      if (routes[id]) { closeAll(); return go(routes[id]); }
      if (id === 'lock') { const { lock } = await import('./Auth.js'); return lock(); }
      if (id === 'usb') { const { install } = await import('./PackageInstaller.js'); closeAll(); return install(); }
      if (!id) return toast('Este botão não tem uma ação do sistema escolhida.', 'error');
      try { await window.retrohub.invoke('system:action', { id, arg }); if (id.startsWith('volume') || id === 'mute' || id.startsWith('brightness')) toast('Feito.'); } catch (e) { toast(e.message, 'error'); }
    },
    screen: id => {
      const def = find(id);
      if (!def) return toast('Essa tela não existe neste arquivo.', 'error');
      show(id, def);
    }
  };
  function show(id, def) {
    if (!open.m) { open.m = modal(def.name || 'Tela', { wide: true, onClose: () => { open.m = null; open.stack.length = 0; } }); open.m.overlay.classList.add('bare'); open.m.foot.append(button('Fechar', closeAll)); }
    if (open.stack.at(-1) !== id) open.stack.push(id);
    open.m.body.replaceChildren(renderDesign(def, {
      reserve: 40, console: from, actions: {
        ...acts,
        back: () => { open.stack.pop(); const prev = open.stack.at(-1); if (prev && find(prev)) { open.stack.pop(); show(prev, find(prev)); } else closeAll(); }
      }
    }));
  }
  return acts;
}
