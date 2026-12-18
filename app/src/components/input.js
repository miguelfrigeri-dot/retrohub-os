import { topModal } from './modal.js';

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea, [tabindex="0"]';
const visible = () => [...(topModal()?.overlay || document.body).querySelectorAll(FOCUSABLE)].filter(e => e.offsetParent !== null);

/** Move o foco para o item mais próximo na direção pedida. */
export function move(dir) {
  const items = visible(), from = document.activeElement;
  if (!items.includes(from)) return (items.find(e => e.matches('.card, .game, .dcell')) || items[0])?.focus({ focusVisible: true });
  const a = from.getBoundingClientRect();
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
  let best, score = Infinity;
  for (const el of items) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const x = (b.left + b.width / 2) - (a.left + a.width / 2), y = (b.top + b.height / 2) - (a.top + a.height / 2);
    const main = x * dx + y * dy;
    if (main <= 4) continue;
    const d = main + Math.abs(x * dy) * 2.5 + Math.abs(y * dx) * 2.5;
    if (d < score) { score = d; best = el; }
  }
  if (best) { best.focus({ focusVisible: true }); best.scrollIntoView({ block: 'nearest' }); }
}

export function setupInput({ back, menu, section, fullscreen }) {
  addEventListener('keydown', e => {
    const tag = document.activeElement?.tagName, type = document.activeElement?.type;
    const typing = tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['checkbox', 'button'].includes(type));
    if (e.key === 'Escape') { e.preventDefault(); return back(); }
    if (typing) return;
    const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
    if (dir) { e.preventDefault(); move(dir); }
    else if (e.key.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey) fullscreen();
  });

  let held = {}, running = false;
  const poll = () => {
    const pad = [...navigator.getGamepads()].find(Boolean);
    if (!pad) { running = false; return; }
    const now = performance.now();
    const state = {
      left: pad.buttons[14]?.pressed || pad.axes[0] < -.6, right: pad.buttons[15]?.pressed || pad.axes[0] > .6,
      up: pad.buttons[12]?.pressed || pad.axes[1] < -.6, down: pad.buttons[13]?.pressed || pad.axes[1] > .6,
      a: pad.buttons[0]?.pressed, b: pad.buttons[1]?.pressed, lb: pad.buttons[4]?.pressed, rb: pad.buttons[5]?.pressed, start: pad.buttons[9]?.pressed
    };
    for (const [k, down] of Object.entries(state)) {
      if (!down) { delete held[k]; continue; }
      const repeat = ['left', 'right', 'up', 'down'].includes(k);
      if (held[k] && (!repeat || now < held[k])) continue;
      held[k] = now + (held[k] ? 140 : 380);
      if (!document.hasFocus()) continue; // o emulador está na frente
      if (repeat) move(k);
      else if (k === 'a') document.activeElement?.click();
      else if (k === 'b') back();
      else if (k === 'start') menu();
      else section(k === 'lb' ? -1 : 1);
    }
    requestAnimationFrame(poll);
  };
  addEventListener('gamepadconnected', () => { if (!running) { running = true; poll(); } });
}
