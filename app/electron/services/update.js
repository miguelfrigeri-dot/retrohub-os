'use strict';
// Atualização dentro do RetroHub OS: baixa o RetroHubApp.tar.gz da última versão no GitHub
// e entrega a um script do sistema (retrohub-update) que troca só o programa, sem reinstalar.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { app } = require('electron');

const REPO = 'miguelfrigeri-dot/retrohub-os';
const ASSET = 'RetroHubApp.tar.gz';

function current() {
  try { return Number(JSON.parse(fs.readFileSync(path.join(app.getAppPath(), 'version.json'), 'utf8')).build) || 0; } catch { return 0; }
}
async function latest() {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { 'User-Agent': 'RetroHub' } });
  if (!r.ok) throw new Error('Não consegui falar com o GitHub. Veja se o Wi-Fi está ligado.');
  const j = await r.json(), build = Number(String(j.tag_name || '').split('.').pop()) || 0;
  const a = (j.assets || []).find(x => x.name === ASSET), sum = (j.assets || []).find(x => x.name === ASSET + '.sha256');
  return { tag: j.tag_name, build, url: a?.browser_download_url, sumUrl: sum?.browser_download_url };
}
async function check() {
  const cur = current(), l = await latest();
  return { current: cur, latest: l.build, tag: l.tag, available: l.build > cur && !!l.url, canApply: process.platform === 'linux' && fs.existsSync('/usr/local/bin/retrohub-update') };
}
async function apply() {
  const l = await latest();
  if (!l.url) throw new Error('Esta versão ainda não tem arquivo de atualização.');
  const r = await fetch(l.url, { headers: { 'User-Agent': 'RetroHub' } });
  if (!r.ok) throw new Error('Falha ao baixar a atualização.');
  const buf = Buffer.from(await r.arrayBuffer());
  if (l.sumUrl) {
    const want = (await (await fetch(l.sumUrl)).text()).trim().split(/\s+/)[0];
    if (crypto.createHash('sha256').update(buf).digest('hex') !== want) throw new Error('O arquivo baixado veio corrompido. Tente de novo.');
  }
  const file = path.join(os.tmpdir(), `retrohub-update-${Date.now()}.tar.gz`);
  fs.writeFileSync(file, buf);
  await new Promise((res, rej) => execFile('sudo', ['-n', '/usr/local/bin/retrohub-update', file], { timeout: 120000 }, (e, _o, err) => { fs.rmSync(file, { force: true }); e ? rej(new Error((err || e.message).toString().trim().slice(0, 300))) : res(); }));
  return { tag: l.tag };
}
module.exports = { check, apply, current };
