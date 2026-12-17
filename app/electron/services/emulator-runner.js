'use strict';
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { checkArgs } = require('./package-manager');

const running = new Map(); // consoleId -> processo

function resolveExe(c, consolesDir) {
  if (c.emulator.mode === 'bundled' && !path.isAbsolute(c.emulator.path)) return path.join(consolesDir, c.id, c.emulator.path);
  return c.emulator.path;
}

function test(c, consolesDir) {
  const checks = [];
  const add = (ok, label, detail = '') => checks.push({ ok, label, detail });
  const exe = resolveExe(c, consolesDir);
  if (!exe) add(false, 'Executável', 'Nenhum emulador selecionado.');
  else {
    let st = null;
    try { st = fs.statSync(exe); } catch {}
    const mac = process.platform === 'darwin' && exe.endsWith('.app');
    add(!!st && (st.isFile() || mac), 'O executável existe', exe);
    if (st) {
      try { fs.accessSync(exe, process.platform === 'win32' ? fs.constants.R_OK : fs.constants.X_OK); add(true, 'O arquivo pode ser acessado'); }
      catch { add(false, 'O arquivo pode ser acessado', 'Permissão negada.'); }
      if (process.platform === 'win32') add(/\.exe$/i.test(exe), 'É um programa .exe', 'Scripts .bat/.cmd não são aceitos.');
    }
  }
  const wd = c.emulator.workingDirectory;
  if (wd) add(fs.existsSync(wd) && fs.statSync(wd).isDirectory(), 'Diretório de trabalho válido', wd);
  try { checkArgs(c.emulator.arguments); add(c.emulator.arguments.some(a => a.includes('{rom')), 'Os argumentos incluem a ROM', c.emulator.arguments.join(' ')); }
  catch (e) { add(false, 'Argumentos', e.message); }
  add(c.emulator.extensions.length > 0, 'Extensões configuradas', c.emulator.extensions.join(', '));
  return checks;
}

function buildArgs(c, rom) {
  const vars = { '{rom}': rom, '{romDir}': path.dirname(rom), '{romName}': path.basename(rom, path.extname(rom)) };
  const all = [...(c.emulator.fullscreen ? c.emulator.fullscreenArgs : []), ...checkArgs(c.emulator.arguments)];
  return all.map(a => a.replace(/\{rom\}|\{romDir\}|\{romName\}/g, v => vars[v]));
}

function launch(c, rom, consolesDir, onExit) {
  if (running.has(c.id)) return Promise.reject(new Error('Este emulador já está aberto.'));
  const exe = resolveExe(c, consolesDir);
  if (!exe) return Promise.reject(new Error('Emulador não configurado. Abra "Configurar emulador" neste console.'));
  if (!fs.existsSync(exe)) return Promise.reject(new Error(`Emulador não encontrado: ${exe}`));
  if (/\.(bat|cmd|ps1|vbs|sh)$/i.test(exe) && process.platform === 'win32') return Promise.reject(new Error('Scripts não são aceitos como emulador.'));
  if (!fs.existsSync(rom)) return Promise.reject(new Error(`ROM não encontrada: ${rom}`));
  if (!c.emulator.extensions.includes(path.extname(rom).toLowerCase())) return Promise.reject(new Error(`ROM incompatível: ${path.extname(rom)} não está nas extensões deste console.`));
  const cwd = c.emulator.workingDirectory || path.dirname(exe);
  if (!fs.existsSync(cwd)) return Promise.reject(new Error(`Diretório de trabalho inválido: ${cwd}`));

  running.set(c.id, true);
  return new Promise((resolve, reject) => {
    const fail = e => {
      running.delete(c.id);
      reject(new Error(e.code === 'EACCES' || e.code === 'EPERM' ? 'Permissão negada ao iniciar o emulador.' : `Falha ao iniciar o emulador: ${e.message}`));
    };
    let child;
    try { child = spawn(exe, buildArgs(c, rom), { cwd, shell: false, detached: true, stdio: 'ignore' }); }
    catch (e) { return fail(e); }
    child.once('error', fail);
    child.once('spawn', () => {
      running.set(c.id, child);
      child.unref();
      const started = Date.now();
      child.once('exit', code => { running.delete(c.id); onExit?.({ consoleId: c.id, code, quick: Date.now() - started < 4000 }); });
      resolve({ pid: child.pid });
    });
  });
}

/** Abre o emulador sem jogo, para configurar controles e vídeo. */
function openAlone(c, consolesDir) {
  const exe = resolveExe(c, consolesDir);
  if (!exe || !fs.existsSync(exe)) return Promise.reject(new Error('Emulador não encontrado.'));
  return new Promise((resolve, reject) => {
    const child = spawn(exe, [], { cwd: path.dirname(exe), shell: false, detached: true, stdio: 'ignore' });
    child.once('error', e => reject(new Error(`Falha ao abrir o emulador: ${e.message}`)));
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}

module.exports = { openAlone, test, launch, buildArgs, resolveExe };
