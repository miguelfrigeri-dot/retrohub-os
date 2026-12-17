import { PRESETS, FONTS } from './presets.js';
import { background } from './backgrounds.js';

const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; };

/** Sem console: tema geral. Com console: tema do pacote + alterações do usuário. */
export function themeFor(c, s, home = {}) {
  const light = s.mode === 'light' || (s.mode === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
  const base = c ? { ...PRESETS[c.preset] || PRESETS.default }
    : { ...PRESETS.default, accent: s.accent, font: s.font, ...(light ? { primary: '#cfe4ff', secondary: '#7fb0e8', text: '#14213d' } : {}) };
  const own = c ? { ...c.themeFile, ...c.themeOverride } : { ...home };
  return {
    cardAlpha: s.cardAlpha, shadow: 18, animation: 1, transition: 'fade',
    bgAnimation: 'none', bgSpeed: 1, bgDim: 0, coverShape: 'poster', coverFrame: 'none', coverFit: 'cover', coverHover: 'lift', coverSize: 150,
    ...base, ...own, background: undefined
  };
}

const own_primary = c => c && (c.themeFile.primary || c.themeOverride.primary);

export function applyTheme(c, state) {
  const s = state.settings;
  const t = themeFor(c, s, state.homeTheme);
  const root = document.documentElement;
  const vars = {
    '--bg': (!own_primary(c) && t.panel) || t.primary, '--bg2': t.secondary, '--accent': t.accent, '--text': t.text,
    '--panel': rgba((!own_primary(c) && t.panel) || t.primary, Math.min(1, t.cardAlpha + .08)), '--card': rgba((!own_primary(c) && t.panel) || t.primary, t.cardAlpha),
    '--radius': `${t.radius}px`, '--shadow': `0 ${Math.round(t.shadow / 3)}px ${t.shadow}px #0006`,
    '--bg-speed': t.bgSpeed, '--dim': t.bgDim, '--cover-size': `${t.coverSize}px`,
    '--font': FONTS[t.font] || FONTS.sans, '--card-size': `${s.cardSize}px`, '--gap': `${s.gap}px`,
    '--anim': (s.reduceMotion || !s.transitions) ? '0s' : `${(.22 * t.animation).toFixed(2)}s`
  };
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.dataset.transition = (s.reduceMotion || !s.transitions) ? 'none' : t.transition;
  root.classList.toggle('reduce', s.reduceMotion);
  document.body.style.zoom = s.uiScale;

  Object.assign(root.dataset, { coverShape: t.coverShape, coverFrame: t.coverFrame, coverFit: t.coverFit, coverHover: t.coverHover });
  base = {
    generated: background(t.art, t), rendering: ['wii', 'ps2'].includes(t.art) ? 'auto' : 'pixelated',
    custom: c ? c.urls.background : state.backgroundUrl, anim: t.bgAnimation, reduce: s.reduceMotion
  };
  paint(base.custom, base.anim);
}

let base;
function paint(url, anim) {
  const bg = document.getElementById('bg');
  bg.dataset.anim = base.reduce ? 'none' : anim;
  bg.style.backgroundImage = `url("${base.generated}")`;
  bg.style.imageRendering = base.rendering;
  if (url) { // se a imagem falhar, o fundo padrão continua
    const img = new Image();
    bg.dataset.want = url;
    img.onload = () => { if (bg.dataset.want === url) { bg.style.backgroundImage = `url("${url}")`; bg.style.imageRendering = 'auto'; } };
    img.src = url;
  } else delete bg.dataset.want;
}

/** Fundo próprio de uma aba; o que ela não definir vem do console. */
export const tabBackground = (url, anim) => paint(url || base.custom, anim || base.anim);
