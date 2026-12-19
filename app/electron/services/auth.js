'use strict';
// Conta do RetroHub: nome + senha. A senha nunca é guardada: só um hash (PBKDF2).
const crypto = require('crypto');

const ITER = 150000;
const hash = (password, salt, iter = ITER) => crypto.pbkdf2Sync(String(password), Buffer.from(salt, 'base64'), iter, 32, 'sha256').toString('base64');

function create(name, password) {
  name = String(name || '').trim().slice(0, 40);
  if (!name) throw new Error('Informe um nome.');
  if (String(password || '').length < 4) throw new Error('A senha precisa ter pelo menos 4 caracteres.');
  const salt = crypto.randomBytes(16).toString('base64');
  return { name, salt, iter: ITER, hash: hash(password, salt) };
}

/** Aceita uma conta já pronta (vinda do arquivo de inicialização) depois de conferir o formato. */
function validate(a) {
  const ok = a && typeof a.name === 'string' && a.name.trim() && typeof a.salt === 'string' && typeof a.hash === 'string'
    && Number.isInteger(a.iter) && a.iter >= 10000 && a.iter <= 2000000
    && Buffer.from(a.salt, 'base64').length >= 8 && Buffer.from(a.hash, 'base64').length === 32;
  if (!ok) throw new Error('Arquivo de inicialização inválido.');
  return { name: a.name.trim().slice(0, 40), salt: a.salt, iter: a.iter, hash: a.hash };
}

function check(account, password) {
  if (!account) return false;
  const a = Buffer.from(hash(password, account.salt, account.iter)), b = Buffer.from(account.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

module.exports = { create, validate, check };
