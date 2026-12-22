'use strict';
const { contextBridge, ipcRenderer, webUtils } = require('electron');

// Lista fechada: a interface só consegue chamar estas operações.
const CHANNELS = [
  'state:get', 'system:action', 'update:check', 'update:apply', 'system:rotate', 'auth:setup', 'auth:login', 'auth:logout', 'auth:change', 'auth:importInit', 'settings:set', 'settings:reset', 'settings:export', 'settings:import', 'screen:set',
  'drives:list', 'packs:find', 'packs:pickFolder', 'packs:preview', 'packs:install', 'packs:cancel', 'packs:createManual',
  'console:update', 'console:remove', 'console:test', 'console:open',
  'pick:executable', 'pick:folder', 'pick:image', 'pick:sound', 'pick:model',
  'games:scan', 'games:add', 'games:addDropped', 'games:remove', 'games:favorite', 'games:cover', 'games:launch', 'games:reveal',
  'history:clear', 'theme:import', 'theme:clearHome', 'design:import', 'design:clear', 'games:importZip', 'packs:importZip',
  'system:status', 'system:wifiList', 'system:wifiConnect', 'system:volume', 'system:files', 'system:install', 'system:power', 'window:minimize', 'window:maximize', 'window:fullscreen', 'window:close'
];
const api = {
  invoke: async (channel, payload) => {
    if (!CHANNELS.includes(channel)) throw new Error('Operação não permitida.');
    const r = await ipcRenderer.invoke(channel, payload);
    if (!r.ok) throw new Error(r.error);
    return r.value;
  },
  on: (event, fn) => {
    if (['install:progress', 'emulator:exit'].includes(event)) ipcRenderer.on(event, (_e, d) => fn(d));
  },
  pathForFile: file => webUtils.getPathForFile(file)
};
contextBridge.exposeInMainWorld('retrohub', api);
