'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = {
  homeLayout: 'grid', mode: 'dark', accent: '#4cc3ff', cardSize: 210, gap: 22, columns: 0, cardAlpha: 0.82,
  font: 'pixel', uiScale: 1, background: '',
  rotation: true, rotationSpeed: 1, rotationIntensity: 1, transitions: true, reduceMotion: false,
  soundHover: true, soundSelect: true, volume: 0.4, muted: false,
  romDir: '', recursive: true, sort: 'az', showCovers: true, autoScan: true,
  language: 'pt-BR', openAtLogin: false
};

const demo = (id, shortName, name, extensions, preset, shape) => ({
  id, shortName, name, manufacturer: '', description: 'Console de exemplo. Configure um emulador para jogar.',
  demo: true, version: '1.0', source: 'exemplo interno', preset, shape,
  artwork: {}, model: {}, sounds: {}, themeFile: {}, themeOverride: {},
  emulator: { mode: 'external', path: '', arguments: ['{rom}'], workingDirectory: '', extensions, fullscreen: false, fullscreenArgs: [], controllerProfile: '', license: '' },
  roms: { directory: '', recursive: true }
});

const DEMOS = () => [
  demo('demo-nes', 'NES', 'Nintendo Entertainment System', ['.nes'], 'nes', 'nes'),
  demo('demo-snes', 'SNES', 'Super Nintendo', ['.sfc', '.smc'], 'snes', 'snes'),
  demo('demo-n64', 'Nintendo 64', 'Nintendo 64', ['.z64', '.n64', '.v64'], 'n64', 'n64'),
  demo('demo-gamecube', 'GameCube', 'Nintendo GameCube', ['.iso', '.rvz', '.gcm', '.ciso'], 'gamecube', 'gamecube'),
  demo('demo-wii', 'Wii', 'Nintendo Wii', ['.wbfs', '.iso', '.rvz', '.wad'], 'wii', 'wii'),
  demo('demo-ps2', 'PlayStation 2', 'PlayStation 2', ['.iso', '.chd', '.bin'], 'ps2', 'ps2'),
  demo('demo-gba', 'Game Boy Advance', 'Game Boy Advance', ['.gba'], 'gameboy', 'gba')
];

const fresh = () => ({ version: 1, settings: { ...DEFAULT_SETTINGS }, consoles: DEMOS(), games: {}, favorites: [], history: [], lastScreen: 'home' });

class Storage {
  constructor(dir) {
    this.dir = dir;
    this.file = path.join(dir, 'retrohub.json');
    fs.mkdirSync(dir, { recursive: true });
    this.warning = '';
    this.data = this.load();
  }
  load() {
    let raw;
    try { raw = fs.readFileSync(this.file, 'utf8'); }
    catch (e) { if (e.code === 'ENOENT') return fresh(); throw e; }
    try { return Storage.normalize(JSON.parse(raw)); }
    catch {
      const bad = `${this.file}.corrompido-${Date.now()}`;
      fs.copyFileSync(this.file, bad);
      this.warning = `O arquivo de configurações estava danificado. Uma cópia foi guardada em ${bad}.`;
      return fresh();
    }
  }
  static normalize(d) {
    if (!d || !Array.isArray(d.consoles) || typeof d.settings !== 'object') throw new Error('Formato de configurações inválido.');
    return { ...fresh(), ...d, settings: { ...DEFAULT_SETTINGS, ...d.settings } };
  }
  save() {
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }
  console(id) {
    const c = this.data.consoles.find(c => c.id === id);
    if (!c) throw new Error('Console não encontrado.');
    return c;
  }
}
module.exports = { Storage, DEFAULT_SETTINGS, DEMOS, fresh };
