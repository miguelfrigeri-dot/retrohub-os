// Gera o pacote de exemplo (arte, modelo e sons originais). Uso: node scripts/gerar-exemplo.js
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = path.join(__dirname, '..', 'examples', 'RetroHub-Pack');
const write = (rel, data) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };

function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(pixel(x, y), y * (w * 4 + 1) + 1 + x * 4);
  const chunk = (type, data) => {
    const b = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), crc = Buffer.alloc(4);
    len.writeUInt32BE(data.length); crc.writeUInt32BE(zlib.crc32(b));
    return Buffer.concat([len, b, crc]);
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const inside = (x, y, a, b, c, d) => x >= a && x < c && y >= b && y < d;
const icon = png(128, 96, (x, y) => inside(x, y, 34, 40, 94, 48) ? [30, 30, 36, 255] : inside(x, y, 92, 58, 102, 66) ? [220, 60, 70, 255] : inside(x, y, 12, 28, 116, 76) ? [62, 62, 74, 255] : [0, 0, 0, 0]);
const sunset = (x, y) => {
  const sun = (x - 320) ** 2 + (y - 190) ** 2 < 70 ** 2 && !(y > 190 && y % 14 < 5);
  if (y > 240) return (y % 24 < 2 || Math.abs((x - 320) / (y - 232)) % 3 < .12) ? [255, 70, 190, 255] : [20, 8, 40, 255];
  return sun ? [255, 190, 70, 255] : [30 + y / 3, 10, 70 + y / 4, 255];
};
const bg = png(640, 360, sunset);
write('artwork/icon.png', icon);
write('artwork/cover.png', png(300, 400, (x, y) => sunset(x + 170, y)));
write('artwork/background.png', bg);
write('artwork/preview.png', bg);
write('theme/background.png', bg);

// Modelo glTF: um cubo unitário reaproveitado em várias peças.
const P = [], N = [], I = [];
const faces = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]]];
for (const [n, u, v] of faces) {
  const s = P.length / 3;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { for (let k = 0; k < 3; k++) P.push((n[k] + a * u[k] + b * v[k]) / 2); N.push(...n); }
  I.push(s, s + 1, s + 2, s, s + 2, s + 3);
}
const buf = Buffer.concat([Buffer.from(new Float32Array(P).buffer), Buffer.from(new Float32Array(N).buffer), Buffer.from(new Uint16Array(I).buffer)]);
const colors = [[.07, .07, .09], [.02, .02, .025], [.6, .02, .04], [.35, .35, .4]];
const parts = [[[3, .5, 2.1], [0, 0, 0], 0], [[2.2, .2, 1.4], [0, .34, -.2], 1], [[1.3, .1, .25], [0, .47, -.3], 3], [[.45, .12, .3], [1, .3, .7], 2], [[.6, .2, .1], [-.7, 0, 1.08], 1], [[.6, .2, .1], [.2, 0, 1.08], 1]];
write('models/console.gltf', JSON.stringify({
  asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: parts.map((_, i) => i) }],
  nodes: parts.map(([scale, translation, m]) => ({ mesh: m, scale, translation })),
  meshes: colors.map((_, m) => ({ primitives: [{ attributes: { POSITION: 0, NORMAL: 1 }, indices: 2, material: m }] })),
  materials: colors.map(c => ({ pbrMetallicRoughness: { baseColorFactor: [...c, 1], metallicFactor: 0, roughnessFactor: .5 } })),
  accessors: [
    { bufferView: 0, componentType: 5126, count: 24, type: 'VEC3', min: [-.5, -.5, -.5], max: [.5, .5, .5] },
    { bufferView: 1, componentType: 5126, count: 24, type: 'VEC3' },
    { bufferView: 2, componentType: 5123, count: 36, type: 'SCALAR' }],
  bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 288 }, { buffer: 0, byteOffset: 288, byteLength: 288 }, { buffer: 0, byteOffset: 576, byteLength: 72 }],
  buffers: [{ byteLength: buf.length, uri: 'data:application/octet-stream;base64,' + buf.toString('base64') }]
}));

function wav(notes, len) {
  const rate = 22050, n = Math.round(rate * len * notes.length), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(2 * Math.PI * notes[Math.floor(i / (rate * len))] * i / rate) * 6000 * (1 - i / n)), 44 + i * 2);
  return b;
}
write('theme/sounds/hover.wav', wav([660], .06));
write('theme/sounds/select.wav', wav([523, 784], .09));
write('theme/theme.json', JSON.stringify({ primary: '#14082a', secondary: '#4a1466', accent: '#ff46be', text: '#ffffff', radius: 6, font: 'pixel', transition: 'zoom', background: 'background.png', sounds: { hover: 'sounds/hover.wav', select: 'sounds/select.wav' } }, null, 2));
write('manifest.json', JSON.stringify({
  schemaVersion: 1, id: 'sega-mega-drive', name: 'Mega Drive', shortName: 'Mega Drive', manufacturer: 'Sega', description: 'Console de 16 bits (pacote de exemplo).', version: '1.0',
  preset: 'snes', shape: 'gamepad',
  artwork: { icon: 'artwork/icon.png', cover: 'artwork/cover.png', background: 'artwork/background.png', preview: 'artwork/preview.png' },
  model: { path: 'models/console.gltf', scale: 1, rotation: [0, 0, 0] },
  theme: { file: 'theme/theme.json' },
  emulator: { mode: 'external', path: '', arguments: ['{rom}'], workingDirectory: '', extensions: ['.md', '.gen', '.smd', '.bin'], license: 'Nenhum emulador incluído' },
  roms: { directory: '', recursive: true }
}, null, 2));
write('README.txt', 'Pacote de exemplo do RetroHub.\nCopie a pasta RetroHub-Pack para o pendrive e use "+ Adicionar emulador".\nNao inclui emulador, BIOS nem jogos. A arte, o modelo e os sons deste pacote sao originais.\n');
console.log('Pacote gerado em', root);
