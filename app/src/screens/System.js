import { h, button } from '../app/dom.js';
import { call, store } from '../app/store.js';
import { modal, toast } from '../components/modal.js';
import { field } from './ConsoleDetails.js';

export function confirmPower(action, label) {
  const m = modal(`${label}?`);
  m.body.append(h('p', {}, 'Os jogos abertos serão fechados.'));
  m.foot.append(button('Cancelar', () => m.close()), button(label, () => call('system:power', { action }), 'primary'));
}

function askPassword(net, done) {
  const input = h('input', { type: 'password' });
  const m = modal(net.ssid);
  m.body.append(field('Senha do Wi-Fi', input));
  m.foot.append(button('Conectar', async () => { m.close(); await done(input.value); }, 'primary'));
}

/** Tela exclusiva do RetroHub OS. */
export function System() {
  const networks = h('div', { class: 'list' });
  const volume = h('input', { type: 'range', min: 0, max: 100, step: 5, value: 50, onchange: e => call('system:volume', { value: Number(e.target.value) }) });
  const install = h('div');

  const connect = async (ssid, password) => {
    toast('Conectando…');
    if (await call('system:wifiConnect', { ssid, password })) { toast(`Conectado a ${ssid}.`); search(); }
  };
  async function search() {
    networks.replaceChildren(h('p', {}, 'Procurando redes…'));
    const list = await call('system:wifiList');
    if (!list?.length) return networks.replaceChildren(h('p', {}, 'Nenhuma rede Wi-Fi encontrada.'));
    networks.replaceChildren(...list.map(n => h('button', {
      type: 'button', class: 'item',
      onclick: () => n.secure && !n.connected ? askPassword(n, p => connect(n.ssid, p)) : connect(n.ssid, '')
    }, h('strong', {}, n.ssid), h('span', {}, `${n.signal}%`), h('small', {}, n.connected ? 'Conectado' : n.secure ? 'Com senha' : 'Aberta'))));
  }

  call('system:status').then(s => {
    if (!s) return;
    if (s.volume !== null) volume.value = s.volume;
    if (s.live) install.append(
      h('p', { class: 'notice' }, 'Você está usando o sistema pelo pendrive. Instalar no computador apaga o disco que você escolher.'),
      button('Instalar no computador', () => call('system:install'), 'primary'));
  });

  return h('div', { class: 'library' },
    h('div', { class: 'title' }, h('h1', {}, 'Sistema')),
    h('div', { class: 'settings' },
      h('section', { class: 'panel' }, h('h2', {}, 'Wi-Fi'), button('Procurar redes', search), networks),
      h('section', { class: 'panel' }, h('h2', {}, 'Som'), field('Volume do computador', volume)),
      h('section', { class: 'panel' }, h('h2', {}, 'Jogos'),
        h('p', {}, 'Copie seus jogos do pendrive para a pasta ROMs, cada console na sua. Feche a janela de arquivos com Alt+F4.'),
        button('Abrir arquivos', () => call('system:files'))),
      h('section', { class: 'panel' }, h('h2', {}, 'Terminal'),
        h('p', {}, 'Abre o terminal do Linux. Ao fechá-lo (comando exit ou fechar a janela), você volta ao RetroHub.'),
        button('Abrir terminal', () => call('system:action', { id: 'terminal' }))),
      ...(store.state?.pi ? [h('section', { class: 'panel' }, h('h2', {}, 'Tela'),
        h('p', {}, 'Gira a tela entre deitada e em pé. O RetroHub reinicia por alguns segundos.'),
        button('Girar a tela', () => call('system:rotate')))] : []),
      h('section', { class: 'panel' }, h('h2', {}, 'Energia'), h('div', { class: 'row' },
        button('Desligar', () => confirmPower('poweroff', 'Desligar')),
        button('Reiniciar', () => confirmPower('reboot', 'Reiniciar'))), install)));
}
