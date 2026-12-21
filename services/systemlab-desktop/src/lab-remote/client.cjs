// Driver C: a LabRuntime whose machines run on a lab agent. Lives in the main process, so the page never gets
// the token back; one connection per lab.
const { X509Certificate } = require('node:crypto');
const net = require('node:net');
const tls = require('node:tls');
const { MIN_TOKEN_LENGTH, isLoopback, readMessages, sendMessage } = require('./protocol.cjs');

const CONNECT_MS = 10_000;
const PING_MS = 15_000;
const SILENCE_MS = 60_000;
const BACKLOG_CHUNKS = 4000;
const MAX_MESSAGE = 4 * 1024 * 1024;
const LOST = 'The connection to the lab host was lost. / A conexão com o host de laboratórios foi perdida.';

/**
 * Plain TCP only on the loopback without a certificate (an SSH tunnel, for example). Otherwise TLS, verified by
 * the system's authorities or, with a `certificate`, pinned to exactly that certificate.
 */
function open({ host, port, certificate }) {
  if (certificate) {
    const pinned = new X509Certificate(certificate).fingerprint256;
    return tls.connect({
      host, port, minVersion: 'TLSv1.2', ca: [certificate], rejectUnauthorized: true,
      checkServerIdentity: (_name, peer) => (peer.fingerprint256 === pinned ? undefined : new Error('The host presented another certificate.')),
    });
  }
  if (isLoopback(host)) return net.connect({ host, port });
  return tls.connect({ host, port, minVersion: 'TLSv1.2', rejectUnauthorized: true, servername: net.isIP(host) ? undefined : host });
}

async function connectRemote({ host, port, token, certificate }) {
  if (typeof token !== 'string' || token.length < MIN_TOKEN_LENGTH) throw new Error(`The token needs at least ${MIN_TOKEN_LENGTH} characters.`);
  const socket = open({ host, port, certificate });
  const pending = new Map();
  const consoles = new Map();
  const frameListeners = new Set();
  let progress;
  let requests = 0;
  let ping;
  let failure = null;

  const consoleOf = (node) => {
    if (!consoles.has(node)) consoles.set(node, { backlog: [], listeners: new Set() });
    return consoles.get(node);
  };
  const events = {
    progress: (data) => progress?.(data),
    frame: (frame) => {
      const decoded = { ...frame, bytes: new Uint8Array(Buffer.from(String(frame.bytes), 'base64')) };
      for (const listener of frameListeners) listener(decoded);
    },
    data: ({ node, data }) => {
      const target = consoleOf(String(node));
      const bytes = new Uint8Array(Buffer.from(String(data), 'base64'));
      target.backlog.push(bytes);
      if (target.backlog.length > BACKLOG_CHUNKS) target.backlog.shift();
      for (const listener of target.listeners) listener(bytes);
    },
    expired: () => { failure = new Error('The lab reached its time limit on the host. / O laboratório atingiu o tempo limite no host.'); },
  };

  await new Promise((resolve, reject) => {
    let cause;
    const late = setTimeout(() => socket.destroy(new Error('timed out')), CONNECT_MS);
    socket.on('error', (error) => { cause = error; });
    socket.once('close', () => {
      clearTimeout(late);
      clearInterval(ping);
      for (const request of pending.values()) request.reject(failure ?? new Error(LOST));
      pending.clear();
      reject(new Error(`Could not connect to the lab host. / Não foi possível conectar ao host de laboratórios.${cause ? ` (${cause.message})` : ''}`));
    });
    // The token is sent only after the connection, and with TLS its certificate, was accepted.
    socket.once(socket instanceof tls.TLSSocket ? 'secureConnect' : 'connect', () => sendMessage(socket, { token }));
    readMessages(socket, () => MAX_MESSAGE, (message) => {
      if (message.ready) { clearTimeout(late); resolve(); return; }
      if (message.event) { if (Object.hasOwn(events, message.event)) events[message.event](message.data); return; }
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error));
      else request.resolve(message.result);
    });
  });
  socket.setTimeout(SILENCE_MS, () => socket.destroy());

  const call = (action, ...args) => new Promise((resolve, reject) => {
    if (socket.destroyed) { reject(failure ?? new Error(LOST)); return; }
    const id = ++requests;
    pending.set(id, { resolve, reject });
    sendMessage(socket, { id, action, args });
  });
  ping = setInterval(() => { call('ping').catch(() => undefined); }, PING_MS);
  ping.unref();
  const close = () => { clearInterval(ping); socket.destroy(); };

  const runtime = {
    snapshots: false,
    async create(spec, onProgress) {
      progress = onProgress;
      try {
        const { id, snapshots } = await call('create', spec);
        runtime.snapshots = Boolean(snapshots);
        return id;
      } catch (error) {
        close();
        throw error;
      }
    },
    exec: (id, node, command, options) => call('exec', id, node, command, options?.timeoutMs),
    attachTerminal: (id, node) => ({
      write: (data) => { call('write', id, node, data).catch(() => undefined); },
      onData: (listener) => {
        const target = consoleOf(node);
        for (const chunk of target.backlog) listener(chunk);
        target.listeners.add(listener);
        return () => target.listeners.delete(listener);
      },
    }),
    snapshot: (id, name) => call('snapshot', id, name),
    restore: (id, name) => call('restore', id, name),
    onFrame: (_id, listener) => { frameListeners.add(listener); return () => frameListeners.delete(listener); },
    stats: (id, node) => call('stats', id, node),
    async destroy(id) {
      // A lost connection already destroyed the machines on the host.
      await call('destroy', id).catch(() => undefined);
      close();
    },
    close,
  };
  return runtime;
}

module.exports = { connectRemote };
