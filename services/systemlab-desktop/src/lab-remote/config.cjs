// Where the app keeps the remote host: off until the person configures it, the token encrypted by the operating
// system account and never handed back to the page.
const { X509Certificate } = require('node:crypto');
const { existsSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { MIN_TOKEN_LENGTH } = require('./protocol.cjs');

const HOST = /^[a-z0-9.:-]{1,253}$/i;

function createRemoteConfig({ file, safeStorage }) {
  const read = () => {
    if (!existsSync(file)) return null;
    try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
  };
  const decrypt = (value) => safeStorage.decryptString(Buffer.from(value, 'base64'));

  /** What the page may see. */
  const view = () => {
    const saved = read();
    return { enabled: Boolean(saved?.enabled), host: saved?.host ?? '', port: saved?.port ?? 47620, certificate: saved?.certificate ?? '', hasToken: Boolean(saved?.token) };
  };

  /** Validates what the page sent; an empty token keeps the saved one, for the same address only. */
  function parse(input) {
    const host = String(input?.host ?? '').trim();
    const port = Number(input?.port);
    const certificate = String(input?.certificate ?? '').trim();
    const token = String(input?.token ?? '').trim();
    const saved = read();
    if (!HOST.test(host)) throw new Error('Invalid host. / Endereço inválido.');
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port. / Porta inválida.');
    if (certificate) {
      try { new X509Certificate(certificate); } catch { throw new Error('Invalid certificate (PEM). / Certificado (PEM) inválido.'); }
    }
    if (token && (token.length < MIN_TOKEN_LENGTH || token.length > 512)) throw new Error(`The token needs at least ${MIN_TOKEN_LENGTH} characters. / O token precisa de pelo menos ${MIN_TOKEN_LENGTH} caracteres.`);
    // A saved token is never sent elsewhere: another address, or trusting another certificate, asks for it again.
    const sameTarget = saved && saved.host === host && saved.port === port && saved.certificate === certificate;
    if (!token && !(saved?.token && sameTarget)) throw new Error('Enter the token of this host. / Informe o token deste host.');
    return { enabled: Boolean(input.enabled), host, port, certificate, token: token || decrypt(saved.token) };
  }

  return {
    view,
    parse,
    save(input) {
      const parsed = parse(input);
      if (!safeStorage.isEncryptionAvailable()) throw new Error('This system cannot store the token safely. / Este sistema não consegue guardar o token com segurança.');
      writeFileSync(file, JSON.stringify({ ...parsed, token: safeStorage.encryptString(parsed.token).toString('base64') }), { mode: 0o600 });
      return view();
    },
    remove() {
      rmSync(file, { force: true });
      return view();
    },
    /** Connection settings when the person turned the remote host on, otherwise null. */
    active() {
      const saved = read();
      if (!saved?.enabled) return null;
      return { host: saved.host, port: saved.port, certificate: saved.certificate, token: decrypt(saved.token) };
    },
  };
}

module.exports = { createRemoteConfig };
