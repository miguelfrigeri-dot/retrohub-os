// Tela de entrada: criar a conta (primeira vez) ou digitar a senha. Não dá para fechar nem pular.
import { h, button } from '../app/dom.js';
import { call, store } from '../app/store.js';
import { toast } from '../components/modal.js';

export function gate(state) {
  return new Promise(resolve => {
    const root = h('div', { class: 'overlay lockscreen', style: 'z-index:100;background:#05070f' });
    const done = next => { root.remove(); resolve(next); };
    const card = (...kids) => h('div', { class: 'modal lockcard', style: 'width:min(460px,100%);padding:26px' }, ...kids);
    const field = (label, input) => h('label', { class: 'field' }, h('span', {}, label), input);
    const msg = h('p', { class: 'note', style: 'min-height:1.4em;color:#ff8a8a' });
    const fail = e => { msg.textContent = e.message; };
    const run = async (channel, payload) => {
      msg.textContent = '';
      try {
        const next = await window.retrohub.invoke(channel, payload);
        if (next?.consoles && !next.locked && !next.setup) done(next); else if (next?.setup) msg.textContent = '';
      } catch (e) { fail(e); }
    };

    if (state.setup) {
      const name = h('input', { type: 'text', maxLength: 40, autofocus: true });
      const p1 = h('input', { type: 'password' }), p2 = h('input', { type: 'password' });
      const create = () => { if (p1.value !== p2.value) return fail(new Error('As senhas não são iguais.')); run('auth:setup', { name: name.value, password: p1.value }); };
      p2.addEventListener('keydown', e => { if (e.key === 'Enter') create(); });
      root.append(card(
        h('h2', {}, 'Bem-vindo ao RetroHub'),
        h('p', {}, 'Crie seu nome e sua senha. Sem a senha ninguém joga nem edita nada. Depois você configura o seu primeiro emulador.'),
        field('Seu nome', name), field('Senha (mínimo 4 caracteres)', p1), field('Repita a senha', p2), msg,
        h('div', { class: 'row' },
          button('Criar e entrar', create, 'primary'),
          button('Tenho um arquivo .rhinit', () => run('auth:importInit'))),
        h('p', { class: 'note' }, 'O arquivo .rhinit é feito no RetroHub Config (aba Inicialização) e já traz nome, senha e o primeiro emulador.')));
    } else {
      const pw = h('input', { type: 'password', autofocus: true });
      const go = () => run('auth:login', { password: pw.value });
      pw.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      const row = [button('Entrar', go, 'primary')];
      if (state.os) row.push(button('Desligar', () => window.retrohub.invoke('system:power', { action: 'poweroff' }).catch(() => {})));
      root.append(card(h('h2', {}, `Olá, ${state.account.name}`), h('p', {}, 'Digite a senha para abrir o RetroHub.'), field('Senha', pw), msg, h('div', { class: 'row' }, row)));
    }
    document.body.append(root);
    root.querySelector('input')?.focus();
  });
}

export function changePassword() {
  const cur = h('input', { type: 'password' }), nw = h('input', { type: 'password' });
  const root = h('div', { class: 'overlay', style: 'z-index:60' });
  const close = () => root.remove();
  root.append(h('div', { class: 'modal', style: 'width:min(420px,100%);padding:22px' },
    h('h3', {}, 'Trocar senha'),
    h('label', { class: 'field' }, h('span', {}, 'Senha atual'), cur),
    h('label', { class: 'field' }, h('span', {}, 'Nova senha (mínimo 4)'), nw),
    h('div', { class: 'row' }, button('Cancelar', close), button('Trocar', async () => { if (await call('auth:change', { current: cur.value, password: nw.value })) { toast('Senha trocada.'); close(); } }, 'primary'))));
  document.body.append(root);
  cur.focus();
}

export async function lock() {
  const locked = await call('auth:logout', undefined, { render: false });
  if (!locked) return;
  document.querySelectorAll('.overlay:not(.lockscreen)').forEach(m => m.remove());
  store.state = await gate(locked);
  store.render();
}
