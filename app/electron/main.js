'use strict';
const { app, BrowserWindow, protocol, net, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');
const { Storage } = require('./services/storage');
const { safeJoin } = require('./services/package-manager');
const register = require('./ipc/register');
const system = require('./services/system');

// Raspberry Pi 3B+ (1 GB): menos memória e mais leve para o vídeo.
if (system.isPi()) {
  app.commandLine.appendSwitch('js-flags', '--max-old-space-size=192');
  app.commandLine.appendSwitch('disable-smooth-scrolling');
  app.commandLine.appendSwitch('enable-low-end-device-mode');
  app.commandLine.appendSwitch('renderer-process-limit', '1');
  app.commandLine.appendSwitch('disk-cache-size', String(8 * 1024 * 1024));
}
if (process.env.RETROHUB_DATA) app.setPath('userData', process.env.RETROHUB_DATA);

protocol.registerSchemesAsPrivileged([{ scheme: 'rh', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

const files = new Map();    // token -> arquivo liberado para exibição
const previews = new Map(); // token -> pasta de pacote em pré-visualização
const fileUrl = file => {
  const token = crypto.createHash('sha1').update(file).digest('hex');
  files.set(token, file);
  let v = 0;
  try { v = Math.round(fs.statSync(file).mtimeMs); } catch {}
  return `rh://file/${token}/${encodeURIComponent(path.basename(file))}?v=${v}`;
};

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => {
  const root = path.join(__dirname, '..');
  const roots = { app: path.join(root, 'src') };
  const dataDir = app.getPath('userData');
  const store = new Storage(path.join(dataDir, 'data'));
  const consolesDir = path.join(dataDir, 'data', 'consoles');
  const userDir = path.join(dataDir, 'data', 'user');

  protocol.handle('rh', async request => {
    try {
      const url = new URL(request.url);
      const parts = url.pathname.split('/').slice(1).map(decodeURIComponent);
      let file;
      if (roots[url.host]) file = safeJoin(roots[url.host], parts.join('/'));
      else if (url.host === 'file') file = files.get(parts[0]);
      else if (url.host === 'preview') {
        const dir = previews.get(parts[0]);
        file = dir && safeJoin(dir, parts.slice(1).join('/'));
      }
      if (!file || !fs.existsSync(file)) return new Response('não encontrado', { status: 404 });
      const res = await net.fetch(pathToFileURL(file).toString(), { headers: request.headers });
      const headers = new Headers(res.headers);
      headers.set('Access-Control-Allow-Origin', 'rh://app');
      if (file.endsWith('.js')) headers.set('Content-Type', 'text/javascript');
      return new Response(res.body, { status: res.status, headers });
    } catch { return new Response('recusado', { status: 403 }); }
  });

  const asOS = system.isOS();
  register({ store, consolesDir, userDir, fileUrl, previews });
  Menu.setApplicationMenu(null);

  const win = new BrowserWindow({
    width: 1280, height: 760, minWidth: 720, minHeight: 480, frame: false, fullscreen: asOS, kiosk: asOS, backgroundColor: '#0b1430', show: false,
    icon: path.join(root, 'assets', 'icons', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  win.once('ready-to-show', () => win.show());
  if (asOS) {
    // Console dedicado: sempre em tela cheia, sem fechar, minimizar nem sair da tela cheia.
    let quitting = false;
    app.on('before-quit', () => { quitting = true; });
    win.on('close', e => { if (!quitting) e.preventDefault(); });
    win.on('leave-full-screen', () => setImmediate(() => { if (!win.isDestroyed() && win.isVisible()) win.setFullScreen(true); }));
    win.on('minimize', () => setImmediate(() => { if (!win.isDestroyed()) { win.restore(); win.setFullScreen(true); } }));
    win.setMenuBarVisibility(false);
  }
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.loadURL('rh://app/index.html');

  app.on('second-instance', () => { if (win.isMinimized()) win.restore(); win.focus(); });
});

app.on('window-all-closed', () => app.quit());
