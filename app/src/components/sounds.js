import { store } from '../app/store.js';
let ctx;
export function play(kind, c) {
  const s = store.state?.settings;
  if (!s || s.muted || !s.volume) return;
  if (kind === 'hover' ? !s.soundHover : !s.soundSelect) return;
  const url = c?.urls?.[kind];
  if (url) { const a = new Audio(url); a.volume = s.volume; a.play().catch(() => beep(kind, s.volume)); }
  else beep(kind, s.volume);
}
function beep(kind, volume) {
  ctx ||= new AudioContext();
  ctx.resume();
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = 'square';
  o.frequency.setValueAtTime(kind === 'hover' ? 620 : 520, t);
  if (kind === 'select') o.frequency.setValueAtTime(880, t + .06);
  g.gain.setValueAtTime(volume * .08, t);
  g.gain.exponentialRampToValueAtTime(.001, t + (kind === 'hover' ? .05 : .16));
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + .2);
}
