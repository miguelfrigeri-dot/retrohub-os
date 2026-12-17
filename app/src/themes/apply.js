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

export function applyTheme(c, state, { channels = false } = {}) {
  const s = state.settings;
  // No modo Canais a tela inicial usa o visual claro, mantendo o que o usuário personalizou.
  const t = channels ? { ...themeFor(null, s), ...PRESETS.wii, cardAlpha: 1, shadow: 10, ...state.homeTheme, background: undefined } : themeFor(c, s, state.homeTheme);
  document.documentElement.dataset.home = channels ? 'channels' : 'grid';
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

  const generated = background(t.art, t);
  const custom = c ? c.urls.background : state.backgroundUrl;
  const bg = document.getElementById('bg');
  bg.dataset.anim = s.reduceMotion ? 'none' : t.bgAnimation;
  Object.assign(root.dataset, { coverShape: t.coverShape, coverFrame: t.coverFrame, coverFit: t.coverFit, coverHover: t.coverHover });
  bg.style.backgroundImage = `url("${generated}")`;
  bg.style.imageRendering = ['wii', 'ps2'].includes(t.art) ? 'auto' : 'pixelated';
  if (custom) { // se a imagem falhar, o fundo padrão continua
    const img = new Image();
    bg.dataset.want = custom;
    img.onload = () => { if (bg.dataset.want === custom) { bg.style.backgroundImage = `url("${custom}")`; bg.style.imageRendering = 'auto'; } };
    img.src = custom;
  } else delete bg.dataset.want;
}
