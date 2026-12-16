// Desenha os fundos em um canvas pequeno, ampliado com pixels nítidos.
const cache = new Map();
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

export function background(art, t) {
  const key = art + t.primary + t.secondary;
  if (cache.has(key)) return cache.get(key);
  const smooth = ['wii', 'ps2'].includes(art);
  const W = smooth ? 1280 : 320, H = smooth ? 720 : 180;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d'), r = rng(7);
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, t.primary);
  grad.addColorStop(1, ['nes', 'pixel'].includes(art) ? t.primary : t.secondary);
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  const rect = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const cloud = (x, y, color) => { rect(x, y + 6, 34, 7, color); rect(x + 6, y + 2, 20, 5, color); rect(x + 11, y - 2, 10, 5, color); };
  const hills = (base, amp, color) => { for (let x = 0; x < W; x += 8) rect(x, base - Math.round((Math.sin(x / 23) + r()) * amp / 4) * 4, 8, H, color); };

  if (art === 'pixel') {
    for (let i = 0; i < 6; i++) cloud(r() * W, 8 + r() * 60, '#ffffff1c');
    for (let i = 0; i < 40; i++) rect(r() * W, r() * 110, 1, 1, '#ffffff55');
    hills(128, 16, t.secondary); hills(158, 12, '#1d4a4a'); hills(170, 8, '#1f5a3f');
  } else if (art === 'nes') {
    for (let i = 0; i < 6; i++) cloud(r() * W, 14 + r() * 60, '#ffffff');
    hills(132, 24, '#0f7a2e'); hills(152, 10, t.secondary);
    for (let y = 160; y < H; y += 10) for (let x = 0; x < W; x += 20) { const o = (y / 10) % 2 ? 10 : 0; rect(x - o, y, 20, 10, '#7a2e12'); rect(x - o + 1, y + 1, 18, 8, '#c8581f'); }
  } else if (art === 'snes') {
    for (let i = 0; i < 90; i++) rect(r() * W, r() * 100, 1, 1, '#ffffffaa');
    ['#5a3a9e', '#43298a', '#2e1a66'].forEach((col, n) => {
      for (let x = 0; x < W; x += 2) rect(x, 105 + n * 20 + Math.sin(x / (30 - n * 6) + n * 2) * 14, 2, H, col);
    });
  } else if (art === 'blocks') {
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = r() * H, s = 6 + r() * 22;
      rect(x, y, s, s, '#ffffff14'); rect(x + s, y + s / 4, s / 3, s, '#00000030'); rect(x + s / 4, y - s / 4, s, s / 4, '#ffffff22');
    }
  } else if (art === 'wii') {
    for (let y = 0; y < H; y += 6) rect(0, y, W, 2, '#ffffff66');
  } else if (art === 'ps2') {
    for (let i = 0; i < 34; i++) {
      const x = r() * W, y = r() * H, s = 14 + r() * 60;
      c.save(); c.translate(x, y); c.rotate(r() * 3);
      c.fillStyle = `rgba(90,140,255,${.04 + r() * .14})`; c.fillRect(-s / 2, -s / 2, s / 3, s);
      c.restore();
    }
  } else if (art === 'lcd') {
    for (let y = 0; y < H; y += 3) rect(0, y, W, 1, '#0f380f22');
    for (let x = 0; x < W; x += 3) rect(x, 0, 1, H, '#0f380f18');
    hills(150, 20, '#306230'); hills(166, 10, '#0f380f');
  }
  const url = cv.toDataURL();
  cache.set(key, url);
  return url;
}
