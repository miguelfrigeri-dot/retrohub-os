const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path'), os = require('os');
const pm = require('../electron/services/package-manager');
const { scan } = require('../electron/services/rom-scanner');
const runner = require('../electron/services/emulator-runner');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'rh-'));
const example = path.join(__dirname, '..', 'examples', 'RetroHub-Pack');
const withManifest = change => {
  const d = tmp();
  fs.cpSync(example, d, { recursive: true });
  const f = path.join(d, 'manifest.json'), m = JSON.parse(fs.readFileSync(f));
  change(m);
  fs.writeFileSync(f, JSON.stringify(m));
  return d;
};

test('pacote de exemplo é válido e sem avisos', () => {
  const p = pm.readPack(example);
  assert.equal(p.console.id, 'sega-mega-drive');
  assert.deepEqual(p.warnings, []);
});
test('recusa versão, caminho com ../, variável e id inválidos', () => {
  assert.throws(() => pm.readPack(withManifest(m => { m.schemaVersion = 2; })), /não suportada/);
  assert.throws(() => pm.readPack(withManifest(m => { m.artwork.icon = '../../x.png'; })), /não permitido/);
  assert.throws(() => pm.readPack(withManifest(m => { m.emulator.arguments = ['{shell}']; })), /não permitida/);
  assert.throws(() => pm.readPack(withManifest(m => { m.id = '../a'; })), /id/);
  assert.throws(() => pm.readPack(tmp()), /manifest/);
});
test('imagem ausente vira aviso', () => {
  assert.equal(pm.readPack(withManifest(m => { m.artwork.icon = 'artwork/nao.png'; })).warnings.length, 1);
});
test('instala em pasta própria e permite cancelar', async () => {
  const dest = tmp();
  await pm.copyPack(example, dest, 'abc');
  assert.ok(fs.existsSync(path.join(dest, 'abc', 'models', 'console.gltf')));
  const ac = new AbortController(); ac.abort();
  await assert.rejects(pm.copyPack(example, dest, 'def', { signal: ac.signal }), /cancelada/);
  assert.ok(!fs.existsSync(path.join(dest, 'def.instalando')));
});
test('scanner filtra extensões, subpastas e não duplica', async () => {
  const d = tmp();
  fs.mkdirSync(path.join(d, 'sub'));
  for (const f of ['Meu Jogo (BR).nes', 'nota.txt', 'sub/Outro.NES']) fs.writeFileSync(path.join(d, f), 'x');
  const a = await scan(d, ['.nes'], true);
  assert.deepEqual(a.map(g => g.name).sort(), ['Meu Jogo', 'Outro']);
  assert.equal((await scan(d, ['.nes'], true, a)).length, 2);
  assert.equal((await scan(d, ['.nes'], false)).length, 1);
  await assert.rejects(scan(path.join(d, 'x'), ['.nes'], true), /inexistente/);
});
test('argumentos não passam pelo shell e preservam espaços', async () => {
  const d = tmp(), rom = path.join(d, 'Jogo com espaço; rm -rf.nes');
  fs.writeFileSync(rom, 'x');
  const c = { id: 'c', emulator: { mode: 'external', path: process.execPath, arguments: ['-e', 'require("fs").writeFileSync(process.argv[1]+".ok", process.argv[1])', '{rom}'], extensions: ['.nes'], fullscreenArgs: [] } };
  let done; const keep = setTimeout(() => {}, 10000); const exited = new Promise(r => { done = r; });
  await runner.launch(c, rom, d, done);
  await assert.rejects(runner.launch(c, rom, d), /já está aberto/);
  await exited;
  clearTimeout(keep);
  assert.equal(fs.readFileSync(rom + '.ok', 'utf8'), rom);
  await assert.rejects(runner.launch({ ...c, emulator: { ...c.emulator, path: '/nao/existe' } }, rom, d), /não encontrado/);
});
test('sistema: lê a saída do nmcli e configura os consoles', () => {
  const system = require('../electron/services/system');
  assert.deepEqual(system.fields('*:80:WPA2:Casa\\:2'), ['*', '80', 'WPA2', 'Casa:2']);
  const { Storage } = require('../electron/services/storage');
  const home = tmp(), old = process.env.HOME;
  process.env.HOME = home;
  try {
    const store = new Storage(tmp());
    system.configureConsoles(store);
    assert.ok(!store.data.consoles.some(c => c.id === 'demo-ps2'));
    assert.equal(store.console('demo-nes').emulator.path, '/usr/games/nestopia');
    assert.ok(fs.existsSync(path.join(home, 'ROMs', 'Wii')));
  } finally { process.env.HOME = old; }
});
test('tema do Studio: aceita imagens válidas e recusa o resto', () => {
  const { parseThemeFile } = require('../electron/services/theme-file');
  const png = 'data:image/png;base64,iVBORw0KGgo=';
  const t = parseThemeFile(JSON.stringify({ format: 'retrohub-theme', version: 1, theme: { bgAnimation: 'snow', coverShape: 'x', bgSpeed: 99 }, background: png, covers: [{ game: ' Meu Jogo ', image: png, coverFrame: 'glow' }] }));
  assert.deepEqual(t.theme, { bgAnimation: 'snow', bgSpeed: 3 });
  assert.equal(t.covers[0].key, 'meu jogo');
  assert.equal(t.covers[0].style.coverFrame, 'glow');
  assert.throws(() => parseThemeFile('{}'), /não é um tema/);
  assert.throws(() => parseThemeFile(JSON.stringify({ format: 'retrohub-theme', version: 1, background: 'data:text/html;base64,AA==' })), /imagem/);
});

test('tela do editor aceita só valores conhecidos', () => {
  const { sanitizeScreen } = require('../electron/services/screen-layout');
  const s = sanitizeScreen({ view: 'x', height: 99999, pages: [{ id: '../a', name: ' Corrida ', anim: 'fogo', items: [
    { type: 'game', gameId: 'abc', x: 10, y: 20, w: 5, h: 300 }, { type: 'virus' }, { type: 'button', action: 'rm -rf', color: 'red' }] }] });
  assert.deepStrictEqual([s.view, s.height], ['lista', 4000]);
  assert.strictEqual(s.pages[0].id, 'p1'); assert.strictEqual(s.pages[0].anim, ''); assert.strictEqual(s.pages[0].name, 'Corrida');
  assert.strictEqual(s.pages[0].items.length, 2);
  assert.strictEqual(s.pages[0].items[0].w, 20);
  assert.strictEqual(s.pages[0].items[1].action, 'next');
});
