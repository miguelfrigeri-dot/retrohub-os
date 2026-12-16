import { toast } from '../components/modal.js';
export const api = window.retrohub;
export const store = { state: null, render: () => {} };

/** Chama o processo principal; se vier um estado novo, redesenha. Erros viram avisos. */
export async function call(channel, payload, { render = true } = {}) {
  try {
    const value = await api.invoke(channel, payload);
    const next = value?.consoles ? value : value?.state;
    if (next?.consoles) { store.state = next; if (render) store.render(); }
    return value === undefined ? true : value;
  } catch (e) {
    toast(e.message, 'error');
    return null;
  }
}
export const consoleById = id => store.state.consoles.find(c => c.id === id);
