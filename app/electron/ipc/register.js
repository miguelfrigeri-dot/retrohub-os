'use strict';
const { ipcMain, dialog, shell, app, BrowserWindow } = require('electron');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const packs = require('../services/package-manager');
const scanner = require('../services/rom-scanner');
const runner = require('../services/emulator-runner');
const drives = require('../services/removable-drives');
const system = require('../services/system');
const { parseThemeFile, nameKey } = require('../services/theme-file');
const zipper = require('../services/zip');
const design = require('../services/design');
const auth = require('../services/auth');
const updater = require('../services/update');
const { fresh, Storage, DEFAULT_SETTINGS, DEMOS } = require('../services/storage');

module.exports = function register({ store, consolesDir, userDir, fileUrl, previews }) {
  // Só aceitamos caminhos que o próprio usuário escolheu numa janela do sistema.
  const approved = new Set();
  const approve = p => { approved.add(p); return p; };
  const mustApprove = (p, current) => {
    if (p && p !== current && !approved.has(p)) throw new Error('Selecione o caminho pelo botão "Escolher".');
    return p;
  };
  let installAbort = null;
  const win = e => BrowserWindow.fromWebContents(e.sender);

  // Com conta criada, nada funciona antes de digitar a senha (jogar, editar, importar...).
  // No RetroHub OS, se o programa fechar e reabrir (sem desligar o PC), não pede a senha de novo:
  // a marca fica em /tmp, que o sistema apaga ao desligar.
  const mark = path.join(require('os').tmpdir(), '.retrohub-unlocked');
  const readMark = () => { try { return system.isOS() && !!store.data.account && fs.readFileSync(mark, 'utf8') === store.data.account.hash; } catch { return false; } };
  let unlocked = readMark();
  const setUnlocked = v => {
    unlocked = v;
    if (!system.isOS()) return;
    try { if (v && store.data.account) fs.writeFileSync(mark, String(store.data.account.hash), { mode: 0o600 }); else fs.rmSync(mark, { force: true }); } catch { /* sem marca: pede a senha */ }
  };
  const locked = () => !!store.data.account && !unlocked;
  const OPEN = new Set(['state:get', 'auth:login', 'auth:setup', 'auth:importInit', 'system:power', 'system:volume', 'system:rotate']);
  const handle = (channel, fn) => ipcMain.handle(channel, async (e, payload) => {
    if (!e.senderFrame.url.startsWith('rh://app/')) return { ok: false, error: 'Origem não permitida.' };
    if (locked() && !OPEN.has(channel)) return { ok: false, error: 'Digite a senha para continuar.' };
    try { return { ok: true, value: await fn(payload ?? {}, e) }; }
    catch (err) { return { ok: false, error: err.message }; }
  });

  const pick = async (e, options) => {
    const r = await dialog.showOpenDialog(win(e), options);
    return r.canceled ? [] : r.filePaths;
  };
  const confirm = async (e, message, detail, yes = 'Continuar') =>
    (await dialog.showMessageBox(win(e), { type: 'warning', buttons: ['Cancelar', yes], defaultId: 0, cancelId: 0, message, detail })).response === 1;

  // Acrescenta URLs (rh://) para a interface exibir imagens sem acesso ao disco.
  const decorateConsole = c => {
    const inPack = rel => rel ? (path.isAbsolute(rel) ? fileUrl(rel) : fileUrl(path.join(consolesDir, c.id, rel))) : '';
    const o = c.themeOverride || {};
    return {
      ...c,
      design: decorateDesign(c.design),
      emulatorFile: c.emulator.path ? runner.resolveExe(c, consolesDir) : '',
      urls: {
        icon: inPack(o.icon || c.artwork.icon), cover: inPack(c.artwork.cover), model: inPack(c.model.path),
        background: inPack(o.background || c.themeFile.background || c.artwork.background),
        hover: inPack(o.hover || c.sounds.hover), select: inPack(o.select || c.sounds.select)
      }
    };
  };
  const decorateDesign = d => {
    if (!d) return null;
    const url = f => f ? fileUrl(f) : '';
    return Object.fromEntries(Object.entries(d).map(([k, s]) => [k, { ...s, pages: s.pages.map(p => ({ ...p, url: url(p.asset), items: p.items.map(i => ({ ...i, ...(i.asset ? { url: url(i.asset) } : {}), ...(i.overlay ? { overlayUrl: url(i.overlay) } : {}) })) })) }]));
  };
  const decorateGame = (g, c) => {
    const t = c?.themeOverride?.covers?.[nameKey(g.name)];
    // A capa escolhida à mão vence; depois a do tema; por último a encontrada na pasta.
    const file = g.userCover ? g.cover : (t?.file || g.cover);
    return { ...g, coverUrl: file ? fileUrl(file) : '', trailerUrl: g.trailer && fs.existsSync(g.trailer) ? fileUrl(g.trailer) : '', description: g.description || '', style: t?.style || {}, missing: !fs.existsSync(g.path) };
  };
  const state = () => {
    const d = store.data;
    if (locked() || !d.account) return { locked: locked(), setup: !d.account, account: { name: d.account?.name || '' }, consoles: [], games: {}, settings: d.settings, os: system.isOS(), pi: system.isPi(), version: app.getVersion(), platform: process.platform };
    const games = {};
    for (const [id, list] of Object.entries(d.games)) {
      const c = d.consoles.find(x => x.id === id);
      games[id] = list.filter(g => !g.hidden).map(g => decorateGame(g, c));
    }
    return {
      ...d, games, design: decorateDesign(d.design), consoles: d.consoles.map(decorateConsole), warning: store.warning,
      backgroundUrl: (d.settings.background || d.homeTheme?.background) ? fileUrl(d.settings.background || d.homeTheme.background) : '',
      version: app.getVersion(), platform: process.platform, os: system.isOS(), pi: system.isPi(), account: { name: d.account.name }
    };
  };
  const saved = () => { store.save(); return state(); };

  async function keepCopy(src, prefix) {
    const name = `${prefix}-${crypto.randomBytes(6).toString('hex')}${path.extname(src).toLowerCase()}`;
    await fsp.mkdir(userDir, { recursive: true });
    await fsp.copyFile(src, path.join(userDir, name));
    return path.join(userDir, name);
  }

  handle('state:get', () => state());

  // ---- Conta e inicialização ----
  handle('auth:setup', ({ name, password }) => {
    if (store.data.account) throw new Error('Já existe uma conta.');
    store.data.account = auth.create(name, password);
    setUnlocked(true);
    return saved();
  });
  handle('auth:login', ({ password }) => {
    const a = store.data.account;
    if (!a) throw new Error('Crie a conta primeiro.');
    if (Date.now() < (handle.until || 0)) throw new Error('Aguarde alguns segundos e tente de novo.');
    if (!auth.check(a, password)) { handle.until = Date.now() + 1500; throw new Error('Senha incorreta.'); }
    setUnlocked(true);
    return state();
  });
  handle('auth:logout', () => { setUnlocked(false); return state(); });
  handle('auth:change', ({ current, password }) => {
    if (!auth.check(store.data.account, current)) throw new Error('A senha atual está incorreta.');
    store.data.account = auth.create(store.data.account.name, password);
    setUnlocked(true);
    return saved();
  });
  handle('auth:importInit', async (_p, e) => {
    if (store.data.account) throw new Error('Já existe uma conta. Para usar outro arquivo, zere as configurações.');
    const [file] = await pick(e, { properties: ['openFile'], title: 'Escolha o arquivo de inicialização', filters: [{ name: 'Inicialização RetroHub', extensions: ['rhinit'] }] });
    if (!file) return state();
    const j = JSON.parse(await fsp.readFile(file, 'utf8'));
    if (j?.format !== 'retrohub-init') throw new Error('Este não é um arquivo de inicialização do RetroHub.');
    const account = auth.validate(j.account);
    const k = j.console;
    let c = null;
    if (k && k.name) {
      c = DEMOS()[0];
      const args = packs.checkArgs(Array.isArray(k.arguments) && k.arguments.length ? k.arguments : ['{rom}']);
      Object.assign(c, { id: `manual-${crypto.randomBytes(5).toString('hex')}`, name: String(k.name).trim().slice(0, 80), shortName: String(k.shortName || k.name).trim().slice(0, 30), demo: false, description: '', source: path.basename(file), preset: 'default', shape: 'gamepad' });
      c.emulator.extensions = packs.checkExtensions(k.extensions || []);
      c.emulator.arguments = args;
      if (k.executable) { c.emulator.path = String(k.executable); c.emulator.mode = 'external'; }
      if (k.romDir) c.roms.directory = String(k.romDir);
      if (k.executable && !await confirm(e, `Configurar o emulador "${c.name}"?`, `Programa que poderá ser executado:\n${c.emulator.path} ${args.join(' ')}`, 'Configurar')) return state();
    }
    store.data.account = account;
    setUnlocked(true);
    if (c) store.data.consoles.push(c);
    return saved();
  });
  handle('screen:set', ({ screen }) => { store.data.lastScreen = String(screen).slice(0, 80); store.save(); });

  handle('settings:set', ({ patch }) => {
    const s = store.data.settings;
    for (const [k, v] of Object.entries(patch)) {
      if (!(k in DEFAULT_SETTINGS) || typeof v !== typeof DEFAULT_SETTINGS[k]) continue;
      if (k === 'romDir' || k === 'background') mustApprove(v, s[k]);
      s[k] = v;
    }
    if ('openAtLogin' in patch && process.platform !== 'linux') app.setLoginItemSettings({ openAtLogin: !!s.openAtLogin });
    return saved();
  });
  handle('settings:reset', () => { delete store.data.homeTheme; delete store.data.design; store.data.settings = { ...DEFAULT_SETTINGS }; return saved(); });

  handle('settings:export', async (_p, e) => {
    const r = await dialog.showSaveDialog(win(e), { defaultPath: 'retrohub-backup.json', filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled) return false;
    await fsp.writeFile(r.filePath, JSON.stringify(store.data, null, 2)); // ROMs não são copiadas
    return true;
  });
  handle('settings:import', async (_p, e) => {
    const [file] = await pick(e, { properties: ['openFile'], filters: [{ name: 'Backup JSON', extensions: ['json'] }] });
    if (!file) return state();
    const data = Storage.normalize(JSON.parse(await fsp.readFile(file, 'utf8')));
    for (const c of data.consoles) {
      if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(c.id)) throw new Error('Backup inválido: id de console.');
      packs.checkArgs(c.emulator.arguments);
      c.emulator.extensions = packs.checkExtensions(c.emulator.extensions);
    }
    const exes = data.consoles.filter(c => c.emulator.path).map(c => `${c.shortName}: ${c.emulator.path} ${c.emulator.arguments.join(' ')}`);
    if (!await confirm(e, 'Substituir todas as configurações por este backup?', exes.length ? `Programas que poderão ser executados:\n${exes.join('\n')}` : 'Nenhum emulador configurado no backup.', 'Importar')) return state();
    data.account = store.data.account;
    store.data = data;
    return saved();
  });

  handle('drives:list', async () => {
    const list = await drives.list();
    for (const d of list) approve(d.path); // o usuário ainda confirma clicando no dispositivo
    return list;
  });
  handle('packs:find', ({ path: root }) => { mustApprove(root); return packs.findPacks(root); });
  handle('packs:pickFolder', async (_p, e) => {
    const [dir] = await pick(e, { properties: ['openDirectory'], title: 'Escolha a pasta ou o pendrive' });
    return dir ? approve(dir) : '';
  });
  handle('packs:preview', ({ dir }) => {
    const p = packs.readPack(dir);
    const token = crypto.randomBytes(12).toString('hex');
    previews.set(token, dir);
    const url = rel => rel ? `rh://preview/${token}/${rel.split('/').map(encodeURIComponent).join('/')}` : '';
    const c = p.console;
    const existing = store.data.consoles.find(x => x.id === c.id);
    return {
      dir, warnings: p.warnings, console: c,
      existing: existing ? { version: existing.version, name: existing.name } : null,
      urls: { icon: url(c.artwork.icon), cover: url(c.artwork.cover), background: url(c.themeFile.background || c.artwork.background), model: url(c.model.path) }
    };
  });

  const applyUserPaths = (c, { exe, romDir }) => {
    if (exe) { c.emulator.path = mustApprove(exe); c.emulator.mode = 'external'; }
    if (romDir) c.roms.directory = mustApprove(romDir, store.data.settings.romDir);
  };

  handle('packs:install', async ({ dir, choice = 'update', exe = '', romDir = '' }, e) => {
    if (installAbort) throw new Error('Já existe uma instalação em andamento.');
    const p = packs.readPack(dir);
    const c = p.console;
    if (exe) mustApprove(exe);
    if (romDir) mustApprove(romDir, store.data.settings.romDir);
    const index = store.data.consoles.findIndex(x => x.id === c.id);
    const old = store.data.consoles[index];
    if (old && !['update', 'replace'].includes(choice)) throw new Error('Escolha atualizar ou substituir.');
    installAbort = new AbortController();
    try {
      await packs.copyPack(dir, consolesDir, c.id, { signal: installAbort.signal, onProgress: pr => e.sender.send('install:progress', pr) });
    } finally { installAbort = null; }
    if (old && choice === 'update') { // mantém o que o usuário configurou
      c.themeOverride = old.themeOverride;
      if (old.emulator.mode === 'external' && old.emulator.path) Object.assign(c.emulator, { mode: 'external', path: old.emulator.path, arguments: old.emulator.arguments });
      c.emulator.workingDirectory = old.emulator.workingDirectory;
      c.emulator.fullscreen = old.emulator.fullscreen;
      c.roms = old.roms;
      c.design = old.design;
    }
    c.demo = false;
    c.source = dir;
    applyUserPaths(c, { exe, romDir });
    if (old) store.data.consoles[index] = c; else store.data.consoles.push(c);
    return saved();
  });
  handle('packs:cancel', () => installAbort?.abort());

  handle('packs:createManual', async ({ name, extensions, exe = '', romDir = '', preset = 'default', shape = 'gamepad', icon = '', background = '', model = '' }) => {
    if (typeof name !== 'string' || !name.trim()) throw new Error('Informe o nome do console.');
    const c = DEMOS()[0];
    Object.assign(c, {
      id: `manual-${crypto.randomBytes(5).toString('hex')}`, name: name.trim().slice(0, 80), shortName: name.trim().slice(0, 30), demo: false,
      description: '', source: 'criado manualmente',
      preset: packs.PRESETS.includes(preset) ? preset : 'default', shape: packs.SHAPES.includes(shape) ? shape : 'gamepad'
    });
    c.emulator.extensions = packs.checkExtensions(extensions);
    applyUserPaths(c, { exe, romDir });
    if (icon) c.artwork.icon = await keepCopy(mustApprove(icon), 'icone');
    if (background) c.artwork.background = await keepCopy(mustApprove(background), 'fundo');
    if (model) c.model = { path: await keepCopy(mustApprove(model), 'modelo'), scale: 1, rotation: [0, 0, 0] };
    store.data.consoles.push(c);
    return saved();
  });

  handle('console:update', async ({ id, patch }) => {
    const c = store.console(id);
    const em = patch.emulator || {};
    const next = structuredClone(c);
    if (patch.model) { const r = (patch.model.rotation || []).slice(0, 3).map(v => Math.min(360, Math.max(-360, Number(v) || 0))); next.model = { ...next.model, rotation: r.length === 3 ? r : [0, 0, 0], scale: Math.min(10, Math.max(.1, Number(patch.model.scale) || 1)) }; }
    if (patch.shortName) next.shortName = String(patch.shortName).slice(0, 30);
    if ('path' in em && em.path !== c.emulator.path) { next.emulator.path = mustApprove(em.path); next.emulator.mode = 'external'; }
    if ('workingDirectory' in em) next.emulator.workingDirectory = mustApprove(em.workingDirectory, c.emulator.workingDirectory);
    if (em.arguments) next.emulator.arguments = packs.checkArgs(em.arguments);
    if (em.fullscreenArgs) next.emulator.fullscreenArgs = packs.checkArgs(em.fullscreenArgs, 'Argumentos de tela cheia');
    if (em.extensions) next.emulator.extensions = packs.checkExtensions(em.extensions);
    if ('fullscreen' in em) next.emulator.fullscreen = !!em.fullscreen;
    if ('controllerProfile' in em) next.emulator.controllerProfile = String(em.controllerProfile).slice(0, 200);
    if (patch.roms) {
      if ('directory' in patch.roms) next.roms.directory = mustApprove(patch.roms.directory, c.roms.directory);
      if ('recursive' in patch.roms) next.roms.recursive = !!patch.roms.recursive;
    }
    if (patch.theme === null) next.themeOverride = {};
    else if (patch.theme) {
      const t = { ...next.themeOverride, ...packs.sanitizeTheme(patch.theme) };
      for (const k of ['background', 'hover', 'select'])
        if (patch.theme[k] && patch.theme[k] !== next.themeOverride[k]) t[k] = await keepCopy(mustApprove(patch.theme[k]), k);
      next.themeOverride = t;
    }
    Object.assign(c, next);
    return saved();
  });

  handle('console:remove', async ({ id }, e) => {
    const c = store.console(id);
    const dir = path.join(consolesDir, c.id);
    let wipe = false;
    if (fs.existsSync(dir)) {
      const r = await dialog.showMessageBox(win(e), {
        type: 'question', buttons: ['Cancelar', 'Remover e manter arquivos', 'Remover e apagar arquivos copiados'], cancelId: 0, defaultId: 0,
        message: `Remover ${c.name}?`, detail: 'Suas ROMs e emuladores externos nunca são apagados.'
      });
      if (r.response === 0) return state();
      wipe = r.response === 2;
    } else if (!await confirm(e, `Remover ${c.name}?`, 'Suas ROMs e emuladores não são apagados.', 'Remover')) return state();
    if (wipe) await fsp.rm(dir, { recursive: true, force: true });
    const gone = new Set((store.data.games[id] || []).map(g => g.id));
    store.data.consoles = store.data.consoles.filter(x => x.id !== id);
    delete store.data.games[id];
    store.data.favorites = store.data.favorites.filter(f => !gone.has(f));
    return saved();
  });
  handle('console:open', ({ id }) => runner.openAlone(store.console(id), consolesDir));
  handle('console:test', ({ id }) => runner.test(store.console(id), consolesDir));

  const one = (channel, options) => handle(channel, async (_p, e) => {
    const [f] = await pick(e, options);
    return f ? approve(f) : '';
  });
  one('pick:executable', { properties: ['openFile'], title: 'Escolha o emulador', filters: process.platform === 'win32' ? [{ name: 'Programas', extensions: ['exe'] }] : [] });
  one('pick:folder', { properties: ['openDirectory'] });
  one('pick:image', { properties: ['openFile'], filters: [{ name: 'Imagens', extensions: packs.IMG.map(x => x.slice(1)) }] });
  one('pick:sound', { properties: ['openFile'], filters: [{ name: 'Sons', extensions: ['ogg', 'wav', 'mp3'] }] });
  one('pick:model', { properties: ['openFile'], filters: [{ name: 'Modelo 3D (.glb)', extensions: ['glb'] }] });

  handle('games:scan', async ({ id }) => {
    const c = store.console(id);
    const dir = c.roms.directory || store.data.settings.romDir;
    store.data.games[id] = await scanner.scan(dir, c.emulator.extensions, c.roms.recursive, store.data.games[id]);
    return saved();
  });
  async function addFiles(id, files) {
    const c = store.console(id);
    const list = store.data.games[id] ||= [];
    let added = 0, refused = 0;
    for (const f of files) {
      if (!f || !c.emulator.extensions.includes(path.extname(f).toLowerCase()) || !fs.statSync(f).isFile()) { refused++; continue; }
      const gid = scanner.keyOf(f);
      const g = list.find(x => x.id === gid);
      if (g) g.hidden = false;
      else list.push({ id: gid, path: f, name: scanner.cleanName(f), size: fs.statSync(f).size, cover: '', manual: true });
      added++;
    }
    return { state: saved(), added, refused };
  }
  handle('games:add', async ({ id }, e) => {
    const c = store.console(id);
    return addFiles(id, await pick(e, { properties: ['openFile', 'multiSelections'], filters: [{ name: 'ROMs', extensions: c.emulator.extensions.map(x => x.slice(1)) }] }));
  });
  handle('games:addDropped', ({ id, files }) => addFiles(id, files));

  const game = (id, gameId) => {
    const g = (store.data.games[id] || []).find(g => g.id === gameId);
    if (!g) throw new Error('Jogo não encontrado na biblioteca.');
    return g;
  };
  handle('games:remove', async ({ id, gameId, deleteFile }, e) => {
    const g = game(id, gameId);
    if (deleteFile) {
      if (!await confirm(e, 'Mover o arquivo da ROM para a lixeira?', g.path, 'Mover para a lixeira')) return state();
      await shell.trashItem(g.path);
    }
    g.hidden = true;
    store.data.favorites = store.data.favorites.filter(f => f !== gameId);
    return saved();
  });
  handle('games:favorite', ({ id, gameId }) => {
    game(id, gameId);
    const f = store.data.favorites;
    store.data.favorites = f.includes(gameId) ? f.filter(x => x !== gameId) : [...f, gameId];
    return saved();
  });
  handle('games:cover', async ({ id, gameId }, e) => {
    const g = game(id, gameId);
    const [f] = await pick(e, { properties: ['openFile'], filters: [{ name: 'Imagens', extensions: packs.IMG.map(x => x.slice(1)) }] });
    if (f) { g.cover = await keepCopy(f, 'capa'); g.userCover = true; }
    return saved();
  });
  handle('games:reveal', ({ id, gameId }) => {
    const g = game(id, gameId);
    if (!fs.existsSync(g.path)) throw new Error('O arquivo não está mais nesse local.');
    shell.showItemInFolder(g.path);
  });
  handle('games:launch', async ({ id, gameId }, e) => {
    const c = store.console(id);
    const g = game(id, gameId);
    // No Raspberry Pi a janela do RetroHub fica escondida durante o jogo (libera memória e vídeo) e volta quando o emulador fecha.
    const w = system.isPi() ? win(e) : null;
    await runner.launch(c, g.path, consolesDir, info => {
      if (w && !w.isDestroyed()) { w.show(); w.setFullScreen(true); w.focus(); }
      if (!e.sender.isDestroyed()) e.sender.send('emulator:exit', info);
    });
    if (w && !w.isDestroyed()) w.hide();
    store.data.history.unshift({ at: new Date().toISOString(), consoleId: id, gameId, name: g.name, console: c.shortName });
    store.data.history = store.data.history.slice(0, 200);
    return saved();
  });
  async function writeImage(img, prefix) {
    const file = path.join(userDir, `${prefix}-${crypto.randomBytes(6).toString('hex')}${img.ext}`);
    await fsp.mkdir(userDir, { recursive: true });
    await fsp.writeFile(file, img.data);
    return file;
  }
  // id vazio = tela inicial.
  handle('theme:import', async ({ id }, e) => {
    const c = id ? store.console(id) : null;
    const [file] = await pick(e, { properties: ['openFile'], title: 'Escolha o tema', filters: [{ name: 'Tema do RetroHub', extensions: ['rhtheme'] }] });
    if (!file) return state();
    if ((await fsp.stat(file)).size > 80 * 1024 ** 2) throw new Error('Arquivo de tema maior que 80 MB.');
    const t = parseThemeFile(await fsp.readFile(file, 'utf8'));
    const next = { ...t.theme };
    if (t.background) next.background = await writeImage(t.background, 'fundo');
    if (!c) {
      store.data.homeTheme = next;
      if (next.background) store.data.settings.background = '';
      return saved();
    }
    if (t.icon) next.icon = await writeImage(t.icon, 'icone');
    next.covers = {};
    for (const cv of t.covers) next.covers[cv.key] = { file: cv.image ? await writeImage(cv.image, 'capa') : '', style: cv.style };
    c.themeOverride = { ...c.themeOverride, ...next, covers: { ...c.themeOverride.covers, ...next.covers } };
    return saved();
  });
  // Telas feitas no RetroHub Designer. id vazio = telas gerais (emuladores); com id, as telas de jogos e detalhes daquele console.
  handle('design:import', async ({ id }, e) => {
    const [file] = await pick(e, { properties: ['openFile'], title: 'Escolha o arquivo de tela', filters: [{ name: 'Tela do RetroHub Designer', extensions: ['rhtela'] }] });
    if (!file) return state();
    return applyDesign(id, await design.importDesign(file, path.join(userDir, `tela-${crypto.randomBytes(5).toString('hex')}`)));
  });
  function applyDesign(id, d) {
    if (!Object.keys(d.screens).length) throw new Error('Este arquivo não tem nenhuma tela.');
    if (!id) { const keep = Object.fromEntries(Object.entries(store.data.design || {}).filter(([k]) => !k.startsWith('c_'))); store.data.design = { ...keep, ...d.screens }; }
    else {
      const c = store.console(id), { emulators, ...own } = d.screens;
      if (!Object.keys(own).length) throw new Error('Este arquivo só tem a tela de emuladores. Importe-o em Configurações.');
      const keep = Object.fromEntries(Object.entries(c.design || {}).filter(([k]) => !k.startsWith('c_')));
      c.design = { ...keep, ...own };
    }
    return saved();
  }
  handle('design:clear', ({ id }) => { if (id) delete store.console(id).design; else delete store.data.design; return saved(); });

  // Jogo em .zip (jogo + Capa.png + Descrição.txt + Trailer.mp4): vai para uma pasta com o nome do zip.
  handle('games:importZip', async ({ id }, e) => {
    const c = store.console(id);
    const root = c.roms.directory || store.data.settings.romDir;
    if (!root) throw new Error('Escolha a pasta de ROMs antes de importar.');
    const files = await pick(e, { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Jogo compactado', extensions: ['zip'] }] });
    let added = 0;
    for (const f of files) {
      const zip = await zipper.openZip(f);
      const list = zip.entries.filter(x => !x.dir).map(x => ({ x, rel: zipper.safeRel(x.name) })).filter(x => x.rel);
      if (!list.some(({ rel }) => c.emulator.extensions.includes(path.extname(rel).toLowerCase())))
        throw new Error(`ROM incompatível: ${path.basename(f)} não tem arquivo de ${c.emulator.extensions.join(', ')}.`);
      const tops = new Set(list.map(({ rel }) => rel.split('/')[0]));
      const strip = tops.size === 1 && list.every(({ rel }) => rel.includes('/'));
      let dest = path.join(root, path.basename(f, path.extname(f)).replace(/[^\p{L}\p{N} ._()-]/gu, '_'));
      for (let n = 2; fs.existsSync(dest); n++) dest = `${dest.replace(/ \(\d+\)$/, '')} (${n})`;
      for (const { x, rel } of list) await zipper.extract(zip, x, path.join(dest, strip ? rel.split('/').slice(1).join('/') : rel));
      added++;
    }
    if (added) store.data.games[id] = await scanner.scan(root, c.emulator.extensions, true, store.data.games[id]);
    return { state: saved(), added };
  });

  // Pacote de console em .zip (emulador + Capa.png + 3D.glb + arquivo .rhtela com os dados e as telas).
  handle('packs:importZip', async (_p, e) => {
    const [file] = await pick(e, { properties: ['openFile'], title: 'Escolha o pacote .zip', filters: [{ name: 'Pacote de console', extensions: ['zip'] }] });
    if (!file) return state();
    const zip = await zipper.openZip(file);
    const list = zip.entries.filter(x => !x.dir).map(x => ({ x, rel: zipper.safeRel(x.name) })).filter(x => x.rel);
    const tops = new Set(list.map(({ rel }) => rel.split('/')[0]));
    const strip = tops.size === 1 && list.every(({ rel }) => rel.includes('/'));
    const local = rel => strip ? rel.split('/').slice(1).join('/') : rel;
    const cid = `pack-${crypto.randomBytes(5).toString('hex')}`;
    const dir = path.join(consolesDir, cid);
    const total = list.reduce((n, { x }) => n + x.size, 0);
    if (total > 20 * 1024 ** 3) throw new Error('Pacote grande demais.');
    try {
      for (const { x, rel } of list) await zipper.extract(zip, x, path.join(dir, local(rel)));
      if (fs.existsSync(path.join(dir, 'manifest.json'))) throw new Error('Este .zip é um pacote no formato antigo. Extraia a pasta e use "Selecionar pasta".');
      const tela = (await fsp.readdir(dir)).find(n => n.toLowerCase().endsWith('.rhtela'));
      if (!tela) throw new Error('Pacote sem arquivo .rhtela. Gere um no RetroHub Designer.');
      const d = await design.importDesign(path.join(dir, tela), path.join(userDir, `tela-${cid}`));
      const k = d.console;
      if (!k?.name) throw new Error('O arquivo .rhtela não tem os dados do console. Preencha-os no Designer.');
      const c = DEMOS()[0];
      const find = (want, re) => { const n = (want && fs.existsSync(path.join(dir, want)) ? want : (fs.readdirSync(dir).find(f => re.test(f)) || '')); return n; };
      Object.assign(c, { id: cid, name: k.name, shortName: k.shortName || k.name.slice(0, 30), demo: false, description: '', source: path.basename(file), preset: 'default', shape: 'gamepad', version: '1.0' });
      c.emulator.extensions = k.extensions.length ? k.extensions : c.emulator.extensions;
      c.emulator.arguments = k.arguments.length ? k.arguments : ['{rom}'];
      if (k.executable) {
        const exe = path.join(dir, k.executable);
        if (!safeInside(dir, exe) || !fs.existsSync(exe)) throw new Error(`Emulador não encontrado dentro do pacote: ${k.executable}`);
        if (process.platform !== 'win32') fs.chmodSync(exe, 0o755);
        Object.assign(c.emulator, { mode: 'bundled', path: k.executable.replace(/\\/g, '/') });
      }
      const cover = find(k.cover, /^capa\.(png|jpe?g|webp)$/i), model = find(k.model, /\.glb$/i);
      if (cover) c.artwork.cover = c.artwork.icon = cover;
      if (model) c.model = { path: model, scale: k.modelScale || 1, rotation: k.modelRotation || [0, 0, 0] };
      const { emulators, ...own } = d.screens;
      if (Object.keys(own).length) c.design = own;
      store.data.consoles.push(c);
    } catch (err) { await fsp.rm(dir, { recursive: true, force: true }); throw err; }
    return saved();
  });
  const safeInside = (root, p) => path.resolve(p).startsWith(path.resolve(root) + path.sep);

  handle('theme:clearHome', () => { delete store.data.homeTheme; return saved(); });

  handle('history:clear', () => { store.data.history = []; return saved(); });

  const osOnly = (channel, fn) => handle(channel, p => {
    if (!system.isOS()) throw new Error('Disponível apenas no RetroHub OS.');
    return fn(p);
  });
  // Ações dos botões feitos no Config. Lista fechada: nada fora dela é executado.
  handle('system:action', async ({ id, arg = '' }, e) => {
    try { return await sysAction(id, arg, e); } catch (err) { throw new Error(/ENOENT/.test(err.message) ? 'Este computador não tem o programa necessário para essa ação.' : err.message); }
  });
  const sysAction = async (id, arg, e) => {
    const needOS = () => { if (!system.isOS()) throw new Error('Esta ação só funciona no RetroHub OS.'); };
    const norm = s => String(s || '').trim().toLowerCase();
    switch (id) {
      case 'volume-up': needOS(); return system.volumeStep(5);
      case 'volume-down': needOS(); return system.volumeStep(-5);
      case 'mute': needOS(); return system.muteToggle();
      case 'brightness-up': needOS(); return system.brightnessStep(10);
      case 'brightness-down': needOS(); return system.brightnessStep(-10);
      case 'files': needOS(); return system.openFiles();
      case 'power-off': case 'reboot':
        needOS();
        if (!await confirm(e, id === 'reboot' ? 'Reiniciar o computador?' : 'Desligar o computador?', 'Salve o que estiver aberto antes.', id === 'reboot' ? 'Reiniciar' : 'Desligar')) return;
        return system.power(id === 'reboot' ? 'reboot' : 'poweroff');
      case 'terminal': {
        needOS();
        const w = win(e);
        w.hide();
        try { await system.runTerminal(); } finally { w.show(); w.setFullScreen(true); w.focus(); }
        return;
      }
      case 'rotate': if (!system.isPi()) throw new Error('Esta ação só funciona no Raspberry Pi.'); return system.rotate();
      case 'emulator': {
        const c = store.data.consoles.find(k => norm(k.name) === norm(arg) || norm(k.shortName) === norm(arg));
        if (!c) throw new Error(`Console "${arg}" não encontrado.`);
        return runner.openAlone(c, consolesDir);
      }
      case 'link': {
        let u; try { u = new URL(String(arg)); } catch { throw new Error('Endereço inválido.'); }
        if (!['https:', 'http:', 'mailto:'].includes(u.protocol)) throw new Error('Só endereços http, https e mailto são permitidos.');
        if (!await confirm(e, 'Abrir este endereço?', u.href.slice(0, 300), 'Abrir')) return;
        return system.isOS() ? system.openLink(u.href) : shell.openExternal(u.href);
      }
      case 'program': {
        const [file, ...rest] = String(arg).split('|');
        if (!path.isAbsolute(file) || !fs.existsSync(file)) throw new Error(`Programa não encontrado: ${file}`);
        const args = packs.checkArgs(rest.join('|').split('\n').map(x => x.trim()).filter(Boolean));
        if (!await confirm(e, 'Abrir este programa?', `${file} ${args.join(' ')}`.slice(0, 400), 'Abrir')) return;
        return system.openProgram(file, args);
      }
      default: throw new Error('Ação desconhecida.');
    }
  };
  osOnly('system:status', () => system.status());
  osOnly('system:wifiList', () => system.wifiList());
  osOnly('system:wifiConnect', p => system.wifiConnect(p));
  osOnly('system:volume', p => system.setVolume(p));
  osOnly('system:files', () => system.openFiles());
  osOnly('system:install', () => system.openInstaller());
  handle('update:check', () => updater.check());
  handle('update:apply', async () => { const r = await updater.apply(); setTimeout(() => { app.relaunch(); app.exit(0); }, 800); return r; });
  osOnly('system:power', ({ action }) => system.power(action));

  // No RetroHub OS a janela é sempre de tela cheia e não pode ser fechada, minimizada nem reduzida.
  const keepFull = fn => (p, e) => system.isOS() ? undefined : fn(p, e);
  handle('window:minimize', keepFull((_p, e) => win(e).minimize()));
  handle('window:maximize', keepFull((_p, e) => { const w = win(e); w.isMaximized() ? w.unmaximize() : w.maximize(); }));
  handle('window:fullscreen', keepFull((_p, e) => { const w = win(e); w.setFullScreen(!w.isFullScreen()); }));
  handle('window:close', keepFull((_p, e) => win(e).close()));
  handle('system:rotate', () => system.rotate());
};
