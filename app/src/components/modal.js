import { h, button } from '../app/dom.js';

export function toast(message, kind = 'info') {
  const el = h('div', { class: `toast ${kind}`, role: kind === 'error' ? 'alert' : 'status' }, message);
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), kind === 'error' ? 7000 : 3500);
}

const stack = [];
export function modal(title, { wide = false, onClose } = {}) {
  const body = h('div', { class: 'modal-body' });
  const foot = h('div', { class: 'modal-foot' });
  const previous = document.activeElement;
  const overlay = h('div', { class: 'overlay' },
    h('div', { class: `modal${wide ? ' wide' : ''}`, role: 'dialog', 'aria-label': title },
      h('header', {}, h('h2', {}, title), button('✕', () => m.close(), 'flat')), body, foot));
  const m = {
    body, foot, overlay,
    close() {
      const i = stack.indexOf(m);
      if (i < 0) return;
      stack.splice(i, 1);
      overlay.remove();
      onClose?.();
      if (previous?.isConnected) previous.focus();
    }
  };
  stack.push(m);
  document.body.append(overlay);
  queueMicrotask(() => overlay.querySelector('.modal-body button, .modal-body input, .modal-body select')?.focus());
  return m;
}
export const topModal = () => stack.at(-1);
