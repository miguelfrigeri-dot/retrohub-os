'use strict';
// Arquivo .rhtheme criado pelo RetroHub Studio: JSON com as imagens embutidas.
const { sanitizeTheme } = require('./package-manager');

const EXT = { png: '.png', jpeg: '.jpg', webp: '.webp', gif: '.gif' };
const nameKey = s => String(s).normalize('NFC').trim().toLowerCase();

function image(value, label) {
  if (!value) return null;
  const m = typeof value === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!m) throw new Error(`Tema inválido: ${label} deve ser uma imagem PNG, JPG, WEBP ou GIF.`);
  return { ext: EXT[m[1]], data: Buffer.from(m[2], 'base64') };
}

function parseThemeFile(text) {
  let t;
  try { t = JSON.parse(text); } catch { throw new Error('O arquivo não é um tema do RetroHub Studio.'); }
  if (t?.format !== 'retrohub-theme') throw new Error('O arquivo não é um tema do RetroHub Studio.');
  if (t.version !== 1) throw new Error(`Versão de tema não suportada: ${t.version}.`);
  const covers = Array.isArray(t.covers) ? t.covers : [];
  if (covers.length > 500) throw new Error('Tema com capas demais (máximo 500).');
  return {
    theme: sanitizeTheme(t.theme),
    background: image(t.background, 'o fundo'),
    icon: image(t.icon, 'o ícone do console'),
    covers: covers.filter(c => c && typeof c.game === 'string' && c.game.trim()).map(c => {
      const { coverShape, coverFrame, coverFit } = sanitizeTheme(c);
      return { key: nameKey(c.game).slice(0, 200), image: image(c.image, `a capa de "${c.game}"`), style: { coverShape, coverFrame, coverFit } };
    })
  };
}

module.exports = { parseThemeFile, nameKey };
