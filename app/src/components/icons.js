// Ícones originais e simples (sem logotipos) usados no estado normal dos cartões.
const wrap = body => `<svg viewBox="0 0 64 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
const SHAPES = {
  nes: '<path d="M8 18l8-8h32l8 8v18H8z"/><path d="M8 24h48M40 10v14M46 10v14"/><path d="M15 30h5M24 30h5"/>',
  snes: '<path d="M7 36l5-22h40l5 22z"/><path d="M20 14l-2 12h28l-2-12M17 31h8M39 31h8"/>',
  n64: '<path d="M6 36q2-20 14-24h24q12 4 14 24l-9 2-4-8H19l-4 8z"/><path d="M24 17h16"/>',
  gamecube: '<path d="M14 14l8-7h30v28l-8 7H14zM14 14h30v28M44 14l8-7"/><path d="M20 30h2M26 30h2M32 30h2M38 30h2"/>',
  wii: '<path d="M25 4h14v34H25zM18 39h28l-3 5H21z"/><path d="M29 10v20"/>',
  ps2: '<path d="M23 4h9v40h-9zM32 8h9v32h-9"/><path d="M26 20h3"/>',
  gba: '<path d="M10 12h44q7 12 0 24H10q-7-12 0-24z"/><path d="M22 17h20v14H22zM11 24h7M14.500 20.500v7M48 22h1M52 26h1"/>',
  gamepad: '<path d="M18 14h28q10 0 12 18t-10 8l-8-7H24l-8 7Q4 50 6 32t12-18z"/><path d="M18 24h8M22 20v8M42 22h1M48 26h1"/>'
};
export const icon = shape => wrap(SHAPES[shape] || SHAPES.gamepad);
