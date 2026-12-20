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
});
test('conta: senha confere e arquivo inválido é recusado', () => {
  const auth = require('../electron/services/auth');
  const a = auth.create(' Miguel ', 'segredo');
  assert.equal(a.name, 'Miguel');
  assert.ok(auth.check(a, 'segredo'));
  assert.ok(!auth.check(a, 'errada'));
  assert.deepEqual(auth.validate(a), a);
  assert.throws(() => auth.create('x', '12'), /4 caracteres/);
  assert.throws(() => auth.validate({ ...a, iter: 5 }), /inválido/);
  assert.throws(() => auth.validate({ ...a, hash: 'AA==' }), /inválido/);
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

test('arquivo de tela aceita só valores conhecidos', () => {
  const { sanitizeDesign } = require('../electron/services/design');
  const d = sanitizeDesign({ format: 'retrohub-design', version: 1, screens: { games: { mode: 'scroll', direction: 'x', pages: [{ id: '../a', asset: '../../etc/passwd', items: [
    { type: 'grid', cols: 99, w: 3 }, { type: 'virus' }, { type: 'button', action: 'rm -rf', color: 'red' }, { type: 'trailer' }] }] } } });
  const p = d.screens.games.pages[0];
  assert.deepStrictEqual([p.id, p.asset, p.items.length, d.screens.games.direction], ['p1', '', 2, 'vertical']);
  assert.strictEqual(p.items[0].cols, 20);
  assert.strictEqual(p.items[1].action, 'next');
  assert.throws(() => sanitizeDesign({ format: 'outro' }));
});
test('blocos de lógica: só tipos conhecidos, com limites', () => {
  const { sanitizeDesign } = require('../electron/services/design');
  const deep = n => n ? [{ t: 'repeat', n: 99, body: deep(n - 1) }] : [{ t: 'toast', text: 'x' }];
  const d = sanitizeDesign({ format: 'retrohub-design', version: 1, screens: { c_abc123: { name: 'A', onOpen: [{ t: 'exec', cmd: 'rm' }, { t: 'os', target: 'rm -rf' }, { t: 'wait', sec: 999 }, { t: 'if', name: 'a', op: '??', value: '1', then: deep(9) }], pages: [{ id: 'p', items: [{ type: 'button', action: 'blocks', blocks: [{ t: 'set', name: 'x', value: '1' }] }] }] } } });
  const s = d.screens.c_abc123;
  assert.deepStrictEqual(s.onOpen.map(b => b.t), ['os', 'wait', 'if']);
  assert.strictEqual(s.onOpen[0].target, '');
  assert.strictEqual(s.onOpen[1].sec, 30);
  assert.strictEqual(s.onOpen[2].op, '=');
  assert.strictEqual(s.pages[0].items[0].action, 'blocks');
  assert.strictEqual(s.pages[0].items[0].blocks[0].name, 'x');
});
test('zip: lê e extrai, e recusa nomes perigosos', async () => {
  const zipper = require('../electron/services/zip');
  const os = require('os'), cp = require('child_process'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rhz-'));
  fs.mkdirSync(path.join(dir, 'a')); fs.writeFileSync(path.join(dir, 'a', 'x.txt'), 'olá '.repeat(500)); fs.writeFileSync(path.join(dir, 'b.bin'), 'B');
  cp.execFileSync('python3', ['-c', 'import zipfile,sys;z=zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED);z.write(sys.argv[2]+"/a/x.txt","a/x.txt");z.write(sys.argv[2]+"/b.bin","b.bin");z.close()', path.join(dir, 't.zip'), dir]);
  const z = await zipper.openZip(path.join(dir, 't.zip'));
  assert.deepStrictEqual(z.entries.map(e => e.name).sort(), ['a/x.txt', 'b.bin']);
  assert.strictEqual((await zipper.readBuffer(z, z.entries.find(e => e.name === 'a/x.txt'))).toString(), 'olá '.repeat(500));
  assert.strictEqual(zipper.safeRel('../x'), null); assert.strictEqual(zipper.safeRel('/etc/x'), 'etc/x'); assert.strictEqual(zipper.safeRel('C:/x'), null);
});
