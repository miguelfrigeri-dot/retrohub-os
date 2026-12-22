// Teclado na tela para telas de toque sem teclado (ex.: Raspberry Pi com LCD).
// Aparece sozinho quando um campo de texto recebe o foco; some ao tocar em "fechar" ou fora dele.
import { h } from '../app/dom.js';

const L1 = [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ç'], ['⇧', 'z', 'x', 'c', 'v', 'b', 'n', 'm', '⌫']];
const L2 = [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['@', '#', '$', '%', '&', '-', '+', '(', ')', '/'], ['*', '"', "'", ':', ';', '!', '?', '.', '⌫']];
const TEXTY = e => e && ((e.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'range', 'file', 'color', 'submit'].includes(e.type)) || e.tagName === 'TEXTAREA');

let root, target, shift = false, sym = false;

function put(text) {
  const el = target; if (!el) return;
  el.focus();
  const a = el.selectionStart ?? el.value.length, b = el.selectionEnd ?? a;
  el.setRangeText(text, a, b, 'end');
  el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' }));
}
function back() {
  const el = target; if (!el) return;
  const a = el.selectionStart ?? 0, b = el.selectionEnd ?? a;
  if (a === b && a > 0) el.setRangeText('', a - 1, a, 'end'); else el.setRangeText('', a, b, 'end');
  el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'deleteContentBackward' }));
}
function press(k) {
  if (k === '⌫') return back();
  if (k === '⇧') { shift = !shift; return draw(); }
  if (k === '123' || k === 'abc') { sym = !sym; return draw(); }
  if (k === '↵') {
    if (target?.tagName === 'TEXTAREA') return put('\n');
    target?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
    target?.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true }));
    return hide();
  }
  if (k === '␣') return put(' ');
  put(shift && !sym ? k.toUpperCase() : k);
  if (shift) { shift = false; draw(); }
}
function draw() {
  const rows = (sym ? L2 : L1).map(r => h('div', { class: 'vk-row' }, ...r.map(k => key(k, k === '⇧' && shift ? 'on' : ''))));
  rows.push(h('div', { class: 'vk-row' }, key(sym ? 'abc' : '123', 'wide'), key(',', ''), key('␣', 'space'), key('.', ''), key('↵', 'wide'), key('✕', 'wide close')));
  root.replaceChildren(...rows);
}
function key(k, cls) {
  const label = k === '␣' ? '' : (shift && !sym && k.length === 1 && /[a-zç]/.test(k) ? k.toUpperCase() : k);
  // pointerdown com preventDefault mantém o foco no campo.
  return h('button', { type: 'button', class: `vk-key ${cls}`, tabindex: '-1', onpointerdown: e => { e.preventDefault(); if (k === '✕') return hide(); press(k); } }, label);
}
function show(el) {
  target = el; root.classList.add('on'); document.body.classList.add('vk-on'); draw();
  requestAnimationFrame(() => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
}
function hide() { root?.classList.remove('on'); document.body.classList.remove('vk-on'); target = null; }

export function setupKeyboard(mode = 'auto') {
  const want = () => mode === 'on' || (mode === 'auto' && (matchMedia('(any-pointer: coarse)').matches || new URLSearchParams(location.search).has('pi')));
  root = h('div', { id: 'vkeyboard', 'aria-hidden': 'true' });
  document.body.append(root);
  addEventListener('focusin', e => { if (want() && TEXTY(e.target)) show(e.target); });
  addEventListener('pointerdown', e => { if (root.classList.contains('on') && !root.contains(e.target) && !TEXTY(e.target)) hide(); }, true);
}
