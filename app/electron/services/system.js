'use strict';
// Funções do RetroHub OS (só quando o app roda como sistema).
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile, spawn } = require('child_process');

const isOS = () => process.platform === 'linux' && (fs.existsSync('/etc/retrohub-os') || process.env.RETROHUB_OS === '1');
const isLive = () => fs.existsSync('/run/live/medium');

const run = (cmd, args, timeout = 30000) => new Promise((resolve, reject) => {
  execFile(cmd, args, { timeout, env: { ...process.env, LC_ALL: 'C.UTF-8' } }, (err, out, stderr) =>
    err ? reject(new Error(stderr.trim() || err.message)) : resolve(out));
});

/** O nmcli separa campos com ":" e escapa os ":" do próprio texto. */
const fields = line => line.split(/(?<!\\):/).map(f => f.replace(/\\(.)/g, '$1'));

async function status() {
  const volume = await run('wpctl', ['get-volume', '@DEFAULT_AUDIO_SINK@'])
    .then(o => Math.round(parseFloat(o.split(' ')[1]) * 100)).catch(() => null);
  return { volume, live: isLive() };
}
async function wifiList() {
  const out = await run('nmcli', ['-t', '-f', 'IN-USE,SIGNAL,SECURITY,SSID', 'device', 'wifi', 'list', '--rescan', 'yes']);
  const seen = new Map();
  for (const line of out.split('\n').filter(Boolean)) {
    const [inUse, signal, security, ssid] = fields(line);
    if (ssid && (!seen.has(ssid) || inUse === '*')) seen.set(ssid, { ssid, signal: Number(signal), secure: !!security && security !== '--', connected: inUse === '*' });
  }
  return [...seen.values()].sort((a, b) => b.signal - a.signal);
}
async function wifiConnect({ ssid, password }) {
  if (typeof ssid !== 'string' || !ssid || ssid.startsWith('-')) throw new Error('Rede inválida.');
  const args = ['device', 'wifi', 'connect', ssid];
  if (password) args.push('password', String(password));
  await run('nmcli', args, 60000).catch(() => { throw new Error('Não foi possível conectar. Confira a senha.'); });
}
const setVolume = ({ value }) => run('wpctl', ['set-volume', '@DEFAULT_AUDIO_SINK@', `${Math.min(100, Math.max(0, Number(value) || 0))}%`]);

function open(cmd, args = []) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { detached: true, stdio: 'ignore' });
    child.once('error', () => reject(new Error(`Programa não encontrado: ${cmd}`)));
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}
const openFiles = () => {
  const roms = path.join(os.homedir(), 'ROMs');
  return open('pcmanfm', [roms]);
};
const openInstaller = () => {
  if (!isLive()) throw new Error('O sistema já está instalado.');
  return open('calamares-install-debian');
};
const power = action => run('systemctl', [action === 'reboot' ? 'reboot' : 'poweroff']);

/** Emuladores que já vêm no RetroHub OS, por console de demonstração. */
const EMULATORS = {
  'demo-nes': { path: '/usr/games/nestopia', arguments: ['{rom}'], fullscreenArgs: ['-f'], dir: 'NES' },
  'demo-snes': { path: '/usr/games/mednafen', arguments: ['{rom}'], fullscreenArgs: ['-video.fs', '1'], dir: 'SNES' },
  'demo-n64': { path: '/usr/games/mupen64plus', arguments: ['{rom}'], fullscreenArgs: ['--fullscreen'], dir: 'Nintendo 64' },
  'demo-gamecube': { path: '/usr/games/dolphin-emu', arguments: ['-b', '-e', '{rom}'], fullscreenArgs: ['-C', 'Dolphin.Display.Fullscreen=True'], dir: 'GameCube' },
  'demo-wii': { path: '/usr/games/dolphin-emu', arguments: ['-b', '-e', '{rom}'], fullscreenArgs: ['-C', 'Dolphin.Display.Fullscreen=True'], dir: 'Wii' },
  'demo-gba': { path: '/usr/games/mgba-qt', arguments: ['{rom}'], fullscreenArgs: ['-f'], dir: 'Game Boy Advance' }
};

/** Primeira inicialização: liga cada console ao emulador instalado e cria as pastas de ROMs. */
function configureConsoles(store) {
  if (store.data.osConfigured) return;
  const base = path.join(os.homedir(), 'ROMs');
  // Não há emulador de PlayStation 2 no sistema; o cartão de exemplo sai.
  store.data.consoles = store.data.consoles.filter(c => c.id !== 'demo-ps2');
  for (const c of store.data.consoles) {
    const e = EMULATORS[c.id];
    if (!e) continue;
    const dir = path.join(base, e.dir);
    fs.mkdirSync(dir, { recursive: true });
    Object.assign(c, { demo: false, description: '', source: 'RetroHub OS' });
    Object.assign(c.emulator, { path: e.path, arguments: e.arguments, fullscreenArgs: e.fullscreenArgs, fullscreen: true });
    c.roms.directory = dir;
  }
  store.data.osConfigured = true;
  store.save();
}

module.exports = { isOS, status, wifiList, wifiConnect, setVolume, openFiles, openInstaller, power, configureConsoles, fields, EMULATORS };
