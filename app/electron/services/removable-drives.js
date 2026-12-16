'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile } = require('child_process');

function windows() {
  const cmd = '[Console]::OutputEncoding=[Text.Encoding]::UTF8; @(Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2" | Select-Object DeviceID,VolumeName) | ConvertTo-Json -Compress';
  return new Promise(resolve => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], { timeout: 8000, windowsHide: true }, (err, out) => {
      if (err || !out.trim()) return resolve([]);
      try { resolve([].concat(JSON.parse(out)).map(d => ({ path: d.DeviceID + '\\', name: d.VolumeName || 'Disco removível' }))); }
      catch { resolve([]); }
    });
  });
}

function unix() {
  const user = os.userInfo().username;
  const roots = process.platform === 'darwin' ? ['/Volumes'] : [`/media/${user}`, `/run/media/${user}`];
  const out = [];
  for (const r of roots) {
    try { for (const n of fs.readdirSync(r)) out.push({ path: path.join(r, n), name: n }); } catch {}
  }
  return out;
}

module.exports = { list: async () => (process.platform === 'win32' ? windows() : unix()) };
