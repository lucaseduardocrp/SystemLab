// The lab agent: runs a LabRuntime on this computer for one authenticated app at a time. A connection owns its
// lab; closing it, going silent or reaching the time limit destroys the machines.
const { createHash, timingSafeEqual } = require('node:crypto');
const net = require('node:net');
const tls = require('node:tls');
const { MIN_TOKEN_LENGTH, isLoopback, readMessages, sendMessage } = require('./protocol.cjs');
const { sanitizeSpec } = require('./spec.cjs');

const MAX_CONNECTIONS = 4;
const MAX_UNAUTHENTICATED = 8 * 1024;
const MAX_MESSAGE = 2 * 1024 * 1024;
const MAX_PENDING_OUTPUT = 16 * 1024 * 1024;
const MAX_EXEC_MS = 10 * 60_000;
const FAILURE_WINDOW_MS = 60_000;
const MAX_FAILURES = 10;
const NODE_OVERHEAD_MB = 512;

const digest = (value) => createHash('sha256').update(value).digest();
const isText = (value, max) => typeof value === 'string' && value.length <= max;

/**
 * `runtime` is a LabRuntime with a `snapshots` flag. `tlsOptions` ({ cert, key }) is mandatory unless `host` is
 * the loopback. `freeMemoryMb` rejects labs that would not fit.
 */
function createAgent({ runtime, token, host = '127.0.0.1', port = 0, tlsOptions, ttlMs = 4 * 3600_000, silenceMs = 60_000, authMs = 5000, freeMemoryMb = () => Infinity, log = () => {} }) {
  if (typeof token !== 'string' || token.length < MIN_TOKEN_LENGTH) throw new Error(`The token needs at least ${MIN_TOKEN_LENGTH} characters.`);
  if (!tlsOptions && !isLoopback(host)) throw new Error('TLS (--cert and --key) is required to listen outside this computer.');
  const expected = digest(token);
  const sockets = new Set();
  let failures = [];
  /** The one lab of this agent, from the moment it starts booting. */
  let lab = null;

  async function destroyLab(target) {
    if (!target || lab !== target) return;
    target.cancelled = true;
    clearTimeout(target.timer);
    // Still booting: create() destroys it as soon as it exists.
    if (!target.id) return;
    lab = null;
    await runtime.destroy(target.id).catch((error) => log(`destroy failed: ${error.message}`));
    log('lab destroyed');
  }

  async function create(socket, spec) {
    const clean = sanitizeSpec(spec);
    if (lab) throw new Error('This host is already running a lab. / Este host já está executando um laboratório.');
    const needed = clean.nodes.reduce((total, node) => total + node.ramMb, NODE_OVERHEAD_MB);
    if (freeMemoryMb() < needed) throw new Error(`Not enough memory on the host: ${needed} MB needed. / Memória insuficiente no host: ${needed} MB.`);
    const own = { socket, id: null, cancelled: false, nodes: new Set(clean.nodes.map((node) => node.name)), timer: null };
    lab = own;
    let id;
    try {
      id = await runtime.create(clean, (step) => sendMessage(socket, { event: 'progress', data: step }));
    } catch (error) {
      lab = null;
      throw error;
    }
    own.id = id;
    if (own.cancelled) {
      await destroyLab(own);
      throw new Error('The connection closed while the lab was starting.');
    }
    own.timer = setTimeout(() => { sendMessage(socket, { event: 'expired' }); void destroyLab(own); }, ttlMs);
    log('lab running');
    // Frames are the only output dropped when the client reads slowly.
    runtime.onFrame(id, ({ bytes, ...frame }) => {
      if (socket.writableLength < MAX_PENDING_OUTPUT) sendMessage(socket, { event: 'frame', data: { ...frame, bytes: Buffer.from(bytes).toString('base64') } });
    });
    for (const node of own.nodes) {
      runtime.attachTerminal(id, node).onData((data) => sendMessage(socket, { event: 'data', data: { node, data: Buffer.from(data).toString('base64') } }));
    }
    return { id, snapshots: runtime.snapshots };
  }

  /** The caller's own running lab; another connection's lab is invisible. */
  function owned(socket, id) {
    if (!lab || lab.socket !== socket || !lab.id || lab.id !== id) throw new Error('Unknown environment.');
    return lab;
  }
  const machine = (socket, id, node) => {
    if (!owned(socket, id).nodes.has(node)) throw new Error('Unknown machine.');
    return node;
  };
  const snapshotName = (name) => {
    if (!runtime.snapshots) throw new Error('This host does not support snapshots. / Este host não permite snapshots.');
    if (typeof name !== 'string' || !/^[\w.-]{1,64}$/.test(name)) throw new Error('Invalid snapshot name.');
    return name;
  };

  const actions = {
    ping: () => null,
    create,
    exec: (socket, id, node, command, timeoutMs) => {
      if (!isText(command, 16_384)) throw new Error('Invalid command.');
      const limit = Number(timeoutMs) > 0 ? Math.min(Number(timeoutMs), MAX_EXEC_MS) : undefined;
      return runtime.exec(id, machine(socket, id, node), command, { timeoutMs: limit });
    },
    write: (socket, id, node, data) => {
      if (!isText(data, 65_536)) throw new Error('Invalid input.');
      runtime.attachTerminal(id, machine(socket, id, node)).write(data);
    },
    snapshot: (socket, id, name) => { owned(socket, id); return runtime.snapshot(id, snapshotName(name)); },
    restore: (socket, id, name) => { owned(socket, id); return runtime.restore(id, snapshotName(name)); },
    stats: (socket, id, node) => runtime.stats(id, machine(socket, id, node)),
    destroy: (socket, id) => (lab && lab.socket === socket && lab.id === id ? destroyLab(lab) : null),
  };

  function refuse(socket, reason) {
    failures.push(Date.now());
    log(`refused ${socket.remoteAddress}: ${reason}`);
    socket.destroy();
  }

  function serve(socket) {
    let authenticated = false;
    const deadline = setTimeout(() => refuse(socket, 'no authentication'), authMs);
    readMessages(socket, () => (authenticated ? MAX_MESSAGE : MAX_UNAUTHENTICATED), (message) => {
      if (!authenticated) {
        if (typeof message.token !== 'string' || !timingSafeEqual(digest(message.token), expected)) {
          clearTimeout(deadline);
          refuse(socket, 'wrong token');
          return;
        }
        authenticated = true;
        clearTimeout(deadline);
        socket.setTimeout(silenceMs, () => socket.destroy());
        sendMessage(socket, { ready: true });
        return;
      }
      const { id, action, args = [] } = message;
      if (typeof id !== 'number' || !Object.hasOwn(actions, action) || !Array.isArray(args)) { socket.destroy(); return; }
      Promise.resolve()
        .then(() => actions[action](socket, ...args))
        .then((result) => sendMessage(socket, { id, result: result ?? null }), (error) => sendMessage(socket, { id, error: String(error.message).slice(0, 2000) }));
    });
    socket.on('close', () => {
      clearTimeout(deadline);
      if (lab?.socket === socket) void destroyLab(lab);
    });
  }

  const server = tlsOptions ? tls.createServer({ ...tlsOptions, minVersion: 'TLSv1.2', handshakeTimeout: authMs }) : net.createServer();
  // Raw connections are counted and limited before any TLS work.
  server.prependListener('connection', (socket) => {
    failures = failures.filter((time) => Date.now() - time < FAILURE_WINDOW_MS);
    socket.on('error', () => {});
    if (failures.length >= MAX_FAILURES || sockets.size >= MAX_CONNECTIONS) { socket.destroy(); return; }
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
  });
  server.on(tlsOptions ? 'secureConnection' : 'connection', (socket) => {
    if (socket.destroyed) return;
    socket.on('error', () => {});
    serve(socket);
  });
  server.on('tlsClientError', (_error, socket) => socket.destroy());

  return {
    listen: () => new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, host, () => resolve(server.address()));
    }),
    async close() {
      const closed = new Promise((resolve) => server.close(resolve));
      for (const socket of sockets) socket.destroy();
      await destroyLab(lab);
      await closed;
    },
    busy: () => lab !== null,
  };
}

module.exports = { createAgent };
