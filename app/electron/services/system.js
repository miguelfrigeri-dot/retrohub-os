'use strict';
// Funções do RetroHub OS (só quando o app roda como sistema).
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile, spawn } = require('child_process');

const isOS = () => process.platform === 'linux' && (fs.existsSync('/etc/retrohub-os') || process.env.RETROHUB_OS === '1');
const isPi = () => process.platform === 'linux' && (fs.existsSync('/etc/retrohub-pi') || process.env.RETROHUB_PI === '1');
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
const volumeStep = delta => run('wpctl', ['set-volume', '-l', '1.0', '@DEFAULT_AUDIO_SINK@', `${Math.abs(delta)}%${delta < 0 ? '-' : '+'}`]);
const muteToggle = () => run('wpctl', ['set-mute', '@DEFAULT_AUDIO_SINK@', 'toggle']);
const brightnessStep = delta => run('brightnessctl', ['set', `${Math.abs(delta)}%${delta < 0 ? '-' : '+'}`]).catch(() => { throw new Error('Não foi possível mudar o brilho neste computador.'); });
const openLink = url => open('xdg-open', [url]);
const openProgram = (file, args = []) => open(file, args);
const power = action => run('systemctl', [action === 'reboot' ? 'reboot' : 'poweroff']);

// Terminal do sistema: abre uma janela e só devolve quando ela fecha.
const TERMINALS = [['xterm', ['-maximized', '-fa', 'DejaVu Sans Mono', '-fs', '12', '-bg', 'black', '-fg', 'white']], ['lxterminal', []], ['x-terminal-emulator', []]];
function runTerminal() {
  return new Promise((resolve, reject) => {
    const tryNext = i => {
      if (i >= TERMINALS.length) return reject(new Error('Este sistema não tem um terminal instalado.'));
      const [cmd, args] = TERMINALS[i];
      const child = spawn(cmd, args, { stdio: 'ignore', cwd: os.homedir() });
      child.once('error', () => tryNext(i + 1));
      child.once('exit', () => resolve());
    };
    tryNext(0);
  });
}
// Gira a tela entre deitada e em pé (só Raspberry Pi com tela pequena).
const rotate = () => run('/usr/local/bin/retrohub-rotate', ['toggle']);
module.exports = { isPi, runTerminal, rotate, isOS, volumeStep, muteToggle, brightnessStep, openLink, openProgram, status, wifiList, wifiConnect, setVolume, openFiles, openInstaller, power, fields };
