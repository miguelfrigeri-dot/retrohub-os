import { h, button } from './dom.js';
import { api, call, store, consoleById } from './store.js';
import { toast, topModal } from '../components/modal.js';
import { setupInput, move } from '../components/input.js';
import { hideModel, clearModelCache } from '../components/ModelViewer.js';
import { applyTheme } from '../themes/apply.js';
import { Home } from '../screens/Home.js';
import { Library, History } from '../screens/Library.js';
import { Manage, configure, editTheme } from '../screens/ConsoleDetails.js';
import { Settings } from '../screens/Settings.js';
import { System } from '../screens/System.js';
import { install } from '../screens/PackageInstaller.js';
import { gate, lock } from '../screens/Auth.js';
import { setupKeyboard } from '../components/vkeyboard.js';

const NAV = [['home', '⌂ Início'], ['library', '☰ Biblioteca'], ['history', '↺ Histórico'], ['favorites', '★ Favoritos'], ['manage', '▦ Emuladores'], ['settings', '⚙ Configurações']];
let route = 'home', shown = '';

function go(next) {
  route = next;
  api.invoke('screen:set', { screen: next }).catch(() => {});
  render();
}

function render() {
  const { state } = store;
  const main = document.getElementById('screen');
  const consoleId = route.startsWith('console/') ? route.slice(8) : null;
  if (consoleId && !consoleById(consoleId)) route = 'home';
  const c = consoleId ? consoleById(consoleId) : null;
  hideModel();
  applyTheme(c, state);
  const scroll = shown === route ? main.scrollTop : 0;
  const ctx = { state, go, install, configure, editTheme };
  const view = c ? Library({ ...ctx, consoleId })
    : route === 'library' ? Library(ctx)
    : route === 'favorites' ? Library({ ...ctx, onlyFavorites: true })
    : route === 'history' ? History(ctx)
    : route === 'manage' ? Manage(ctx)
    : route === 'settings' ? Settings(ctx)
    : route === 'system' && state.os ? System(ctx)
    : Home(ctx);
  if (shown !== route) view.classList.add('enter');
  shown = route;
  main.replaceChildren(view);
  main.scrollTop = scroll;
  for (const b of document.querySelectorAll('#nav button')) b.classList.toggle('on', b.dataset.route === route);
}

async function start() {
  store.state = await api.invoke('state:get');
  // Teclado na tela (telas de toque sem teclado) e botão de girar a tela (Raspberry Pi).
  const vkb = (() => { try { return localStorage.getItem('rh-vkb'); } catch { return null; } })();
  setupKeyboard(vkb || (store.state.pi ? 'on' : 'auto'));
  if (store.state.pi) {
    document.body.classList.add('pi');
    document.body.append(h('button', { id: 'rotbtn', type: 'button', title: 'Girar a tela', 'aria-label': 'Girar a tela', onclick: () => api.invoke('system:rotate').catch(() => {}) }, '⟳'));
  }
  const firstTime = !!store.state.setup;
  if (store.state.setup || store.state.locked) store.state = await gate(store.state);
  const { os } = store.state;
  if (os) NAV.push(['system', '◉ Sistema']);
  document.getElementById('nav').append(...NAV.map(([r, label]) => h('button', { type: 'button', 'data-route': r, onclick: () => go(r) }, label)));
  // Como sistema operacional não há janela para minimizar ou fechar.
  document.getElementById('controls').append(button('🔒', lock, 'flat'), button('⚙', () => go('settings'), 'flat'), ...(os
    ? [button('◉', () => go('system'), 'flat')]
    : [button('—', () => call('window:minimize'), 'flat'), button('▢', () => call('window:maximize'), 'flat'), button('✕', () => call('window:close'), 'flat close')]));

  store.render = render;
  document.getElementById('version').textContent = `RetroHub${os ? ' OS' : ''} v${store.state.version}`;
  route = firstTime ? 'manage' : (store.state.lastScreen || 'home');
  render();
  if (store.state.warning) toast(store.state.warning, 'error');
  if (firstTime && !store.state.consoles.length) toast('Agora configure o seu primeiro emulador.');

  setupInput({
    back: () => { const m = topModal(); if (m) m.close(); else if (route !== 'home') go('home'); },
    menu: () => { if (!topModal()) document.querySelector('#nav button.on, #nav button')?.focus({ focusVisible: true }); },
    section: n => { if (topModal()) return; const view = document.querySelector('.dview'); if (view?.flip) return view.flip(n); const i = NAV.findIndex(x => x[0] === route); go(NAV[(Math.max(0, i) + n + NAV.length) % NAV.length][0]); move('down'); },
    fullscreen: () => { if (!os) call('window:fullscreen'); }
  });
  api.on('emulator:exit', e => {
    if (e.quick && e.code) toast(`O emulador fechou logo após abrir (código ${e.code}). Confira os argumentos.`, 'error');
  });

  // Estado do pendrive no cabeçalho.
  const usb = document.getElementById('usb');
  const poll = async () => {
    if (!document.hidden && document.hasFocus()) {
      const drives = await api.invoke('drives:list').catch(() => []);
      usb.textContent = drives.length ? `⏏ Pendrive: ${drives.map(d => `${d.name} (${d.path})`).join(', ')}` : '';
    }
    setTimeout(poll, 10000);
  };
  poll();
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', render);
  addEventListener('beforeunload', clearModelCache);
}
start().catch(e => toast(`Não foi possível iniciar: ${e.message}`, 'error'));
