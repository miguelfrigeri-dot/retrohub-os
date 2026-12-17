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
const { sanitizeScreen } = require('../services/screen-layout');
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

  const handle = (channel, fn) => ipcMain.handle(channel, async (e, payload) => {
    if (!e.senderFrame.url.startsWith('rh://app/')) return { ok: false, error: 'Origem não permitida.' };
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
      screen: c.screen ? { ...c.screen, pages: c.screen.pages.map(p => ({ ...p, backgroundUrl: p.background ? fileUrl(p.background) : '', items: p.items.map(i => i.file ? { ...i, url: fileUrl(i.file) } : i) })) } : null,
      emulatorFile: c.emulator.path ? runner.resolveExe(c, consolesDir) : '',
      urls: {
        icon: inPack(o.icon || c.artwork.icon), cover: inPack(c.artwork.cover), model: inPack(c.model.path),
        background: inPack(o.background || c.themeFile.background || c.artwork.background),
        hover: inPack(o.hover || c.sounds.hover), select: inPack(o.select || c.sounds.select)
      }
    };
  };
  const decorateGame = (g, c) => {
    const t = c?.themeOverride?.covers?.[nameKey(g.name)];
    // A capa escolhida à mão vence; depois a do tema; por último a encontrada na pasta.
    const file = g.userCover ? g.cover : (t?.file || g.cover);
    return { ...g, coverUrl: file ? fileUrl(file) : '', style: t?.style || {}, missing: !fs.existsSync(g.path) };
  };
  const state = () => {
    const d = store.data;
    const games = {};
    for (const [id, list] of Object.entries(d.games)) {
      const c = d.consoles.find(x => x.id === id);
      games[id] = list.filter(g => !g.hidden).map(g => decorateGame(g, c));
    }
    return {
      ...d, games, consoles: d.consoles.map(decorateConsole), warning: store.warning,
      backgroundUrl: (d.settings.background || d.homeTheme?.background) ? fileUrl(d.settings.background || d.homeTheme.background) : '',
      version: app.getVersion(), platform: process.platform, os: system.isOS()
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
  handle('settings:reset', () => { delete store.data.homeTheme; store.data.settings = { ...DEFAULT_SETTINGS }; return saved(); });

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
      c.screen = old.screen;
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
    if (patch.screen) {
      const screen = sanitizeScreen(patch.screen);
      const known = new Set((c.screen?.pages || []).flatMap(p => [p.background, ...p.items.map(i => i.file)]));
      const keep = async f => (f && !known.has(f)) ? keepCopy(mustApprove(f), 'tela') : f;
      for (const p of screen.pages) {
        p.background = await keep(p.background);
        for (const i of p.items) if (i.type === 'image') i.file = await keep(i.file);
      }
      next.screen = screen;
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
    await runner.launch(c, g.path, consolesDir, info => { if (!e.sender.isDestroyed()) e.sender.send('emulator:exit', info); });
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
    const [file] = await pick(e, { properties: ['openFile'], title: 'Escolha o tema', filters: [{ name: 'Tema do RetroHub Studio', extensions: ['rhtheme'] }] });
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
  handle('theme:clearHome', () => { delete store.data.homeTheme; return saved(); });

  handle('history:clear', () => { store.data.history = []; return saved(); });

  const osOnly = (channel, fn) => handle(channel, p => {
    if (!system.isOS()) throw new Error('Disponível apenas no RetroHub OS.');
    return fn(p);
  });
  osOnly('system:status', () => system.status());
  osOnly('system:wifiList', () => system.wifiList());
  osOnly('system:wifiConnect', p => system.wifiConnect(p));
  osOnly('system:volume', p => system.setVolume(p));
  osOnly('system:files', () => system.openFiles());
  osOnly('system:install', () => system.openInstaller());
  osOnly('system:power', ({ action }) => system.power(action));

  handle('window:minimize', (_p, e) => win(e).minimize());
  handle('window:maximize', (_p, e) => { const w = win(e); w.isMaximized() ? w.unmaximize() : w.maximize(); });
  handle('window:fullscreen', (_p, e) => { const w = win(e); w.setFullScreen(!w.isFullScreen()); });
  handle('window:close', (_p, e) => win(e).close());
};
