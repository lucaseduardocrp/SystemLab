const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const { existsSync, mkdtempSync, readFileSync } = require('node:fs');
const net = require('node:net');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { createAgent } = require('../src/lab-remote/agent.cjs');
const { connectRemote } = require('../src/lab-remote/client.cjs');
const { createRemoteConfig } = require('../src/lab-remote/config.cjs');
const { sanitizeSpec } = require('../src/lab-remote/spec.cjs');

const TOKEN = 'a'.repeat(64);
const HOST = '127.0.0.1';
const spec = {
  networks: [{ id: 'lan', cidr: '10.0.0.0/24' }],
  nodes: [{ name: 'box', ramMb: 256, interfaces: [{ network: 'lan', address: '10.0.0.2/24' }], setup: ['true'] }],
};
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition) => {
  for (let i = 0; i < 200; i += 1) {
    if (condition()) return;
    await delay(10);
  }
  assert.fail('condition never became true');
};

function fakeRuntime({ createMs = 0 } = {}) {
  const calls = [];
  const live = new Set();
  const outputs = [];
  let frame = () => {};
  return {
    calls, live, snapshots: true,
    emitFrame: (value) => frame(value),
    async create(input, onProgress) {
      calls.push(['create', input]);
      onProgress({ node: 'box', phase: 'boot' });
      await delay(createMs);
      const id = `env-${calls.length}`;
      live.add(id);
      return id;
    },
    exec: async (id, node, command, options) => ({ exitCode: 0, output: `${node}:${command}:${options.timeoutMs}` }),
    attachTerminal: () => ({
      write: (data) => { calls.push(['write', data]); for (const listener of outputs) listener(Buffer.from(`echo ${data}`)); },
      onData: (listener) => { listener(Buffer.from('booted\n')); outputs.push(listener); return () => {}; },
    }),
    snapshot: async (_id, name) => { calls.push(['snapshot', name]); },
    restore: async (_id, name) => { calls.push(['restore', name]); },
    onFrame: (_id, listener) => { frame = listener; return () => {}; },
    stats: async () => ({ ramMb: 256, usedMb: 10, uptimeSeconds: 1 }),
    destroy: async (id) => { calls.push(['destroy', id]); live.delete(id); },
  };
}

async function start(t, options = {}) {
  const runtime = options.runtime ?? fakeRuntime();
  const agent = createAgent({ runtime, token: TOKEN, ...options });
  const { port } = await agent.listen();
  t.after(() => agent.close());
  return { agent, runtime, port };
}

/** Sends raw text and resolves with whatever came back once the agent closes the connection. */
function raw(port, text) {
  return new Promise((resolve) => {
    let received = '';
    const socket = net.connect({ host: HOST, port }, () => socket.write(text));
    socket.on('data', (data) => { received += data; });
    socket.on('error', () => {});
    socket.on('close', () => resolve(received));
  });
}

test('runs a whole lab through the agent', async (t) => {
  const { runtime, port } = await start(t);
  const remote = await connectRemote({ host: HOST, port, token: TOKEN });
  const phases = [];
  const id = await remote.create(spec, (step) => phases.push(step.phase));
  assert.deepStrictEqual(phases, ['boot']);
  assert.strictEqual(remote.snapshots, true);

  let printed = '';
  remote.attachTerminal(id, 'box').onData((data) => { printed += Buffer.from(data); });
  remote.attachTerminal(id, 'box').write('ls');
  await until(() => printed === 'booted\necho ls');

  const frames = [];
  remote.onFrame(id, (frame) => frames.push(frame));
  runtime.emitFrame({ time: 1, network: 'lan', node: 'box', bytes: new Uint8Array([1, 2, 3]) });
  await until(() => frames.length === 1);
  assert.deepStrictEqual([...frames[0].bytes], [1, 2, 3]);

  assert.deepStrictEqual(await remote.exec(id, 'box', 'id', { timeoutMs: 99_999_999 }), { exitCode: 0, output: 'box:id:600000' });
  await remote.snapshot(id, 'baseline');
  await remote.restore(id, 'baseline');
  assert.strictEqual((await remote.stats(id, 'box')).usedMb, 10);
  await assert.rejects(remote.exec(id, 'ghost', 'id'), /Unknown machine/);
  await assert.rejects(remote.exec('env-other', 'box', 'id'), /Unknown environment/);
  await assert.rejects(remote.snapshot(id, '../x'), /Invalid snapshot/);

  await remote.destroy(id);
  assert.strictEqual(runtime.live.size, 0);
});

test('refuses a wrong token, oversized input and unknown actions', async (t) => {
  const { runtime, port } = await start(t);
  await assert.rejects(connectRemote({ host: HOST, port, token: 'b'.repeat(64) }), /Could not connect/);
  assert.strictEqual(await raw(port, `${JSON.stringify({ id: 1, action: 'create', args: [spec] })}\n`), '');
  assert.strictEqual(await raw(port, 'GET / HTTP/1.1\r\n\r\n'), '');
  assert.strictEqual(await raw(port, 'x'.repeat(20_000)), '');
  const answered = await raw(port, `${JSON.stringify({ token: TOKEN })}\n${JSON.stringify({ id: 1, action: 'constructor', args: [] })}\n`);
  assert.strictEqual(answered.trim(), '{"ready":true}');
  assert.strictEqual(runtime.calls.length, 0);
});

test('stops accepting connections after repeated failures', async (t) => {
  const { port } = await start(t);
  for (let i = 0; i < 10; i += 1) await raw(port, '{"token":"wrong"}\n');
  await assert.rejects(connectRemote({ host: HOST, port, token: TOKEN }), /Could not connect/);
});

test('drops a connection that never authenticates', async (t) => {
  const { port } = await start(t, { authMs: 50 });
  assert.strictEqual(await raw(port, ''), '');
});

test('keeps one lab, hidden from other connections', async (t) => {
  const { runtime, port } = await start(t);
  const first = await connectRemote({ host: HOST, port, token: TOKEN });
  const id = await first.create(spec);
  const second = await connectRemote({ host: HOST, port, token: TOKEN });
  await assert.rejects(second.exec(id, 'box', 'id'), /Unknown environment/);
  await assert.rejects(second.create(spec), /already running/);
  assert.strictEqual(runtime.live.size, 1);
  first.close();
});

test('destroys the lab when the connection goes away, even while booting', async (t) => {
  const { agent, runtime, port } = await start(t, { runtime: fakeRuntime({ createMs: 80 }) });
  const running = await connectRemote({ host: HOST, port, token: TOKEN });
  await running.create(spec);
  running.close();
  await until(() => runtime.live.size === 0 && !agent.busy());

  const booting = await connectRemote({ host: HOST, port, token: TOKEN });
  const failed = assert.rejects(booting.create(spec), /lost/);
  await until(() => runtime.calls.filter(([name]) => name === 'create').length === 2);
  booting.close();
  await failed;
  await until(() => runtime.calls.filter(([name]) => name === 'destroy').length === 2 && !agent.busy());
  assert.strictEqual(runtime.live.size, 0);
});

test('destroys a silent client and an expired lab', async (t) => {
  const quiet = await start(t, { silenceMs: 100 });
  const remote = await connectRemote({ host: HOST, port: quiet.port, token: TOKEN });
  await remote.create(spec);
  await until(() => quiet.runtime.live.size === 0);

  const short = await start(t, { ttlMs: 50 });
  const other = await connectRemote({ host: HOST, port: short.port, token: TOKEN });
  await other.create(spec);
  await until(() => short.runtime.live.size === 0);
  other.close();
});

test('refuses labs that do not fit the host and drops unknown fields', async (t) => {
  const { runtime, port } = await start(t, { freeMemoryMb: () => 600 });
  const remote = await connectRemote({ host: HOST, port, token: TOKEN });
  await assert.rejects(remote.create(spec), /Not enough memory/);
  assert.strictEqual(runtime.calls.length, 0);

  const clean = sanitizeSpec({ ...spec, uplink: true, nodes: [{ ...spec.nodes[0], drive: 'C:/', setup: ['true'] }] });
  assert.deepStrictEqual(clean, spec);
  assert.throws(() => sanitizeSpec({ ...spec, nodes: [{ ...spec.nodes[0], name: 'a b' }] }), /machine name/);
  assert.throws(() => sanitizeSpec({ ...spec, nodes: [{ ...spec.nodes[0], ramMb: 100_000 }] }), /memory/);
  assert.throws(() => sanitizeSpec({ ...spec, nodes: [{ ...spec.nodes[0], interfaces: [{ network: 'lan', address: '1;rm/1' }] }] }), /address/);
});

test('requires a strong token and TLS outside this computer', async () => {
  assert.throws(() => createAgent({ runtime: fakeRuntime(), token: 'short' }), /at least 32/);
  assert.throws(() => createAgent({ runtime: fakeRuntime(), token: TOKEN, host: '0.0.0.0' }), /TLS/);
  await assert.rejects(connectRemote({ host: HOST, port: 1, token: 'short' }), /at least 32/);
});

const openssl = ['openssl', 'C:/Program Files/Git/usr/bin/openssl.exe', 'C:/Program Files/Git/mingw64/bin/openssl.exe'].find((candidate) => {
  try { execFileSync(candidate, ['version'], { stdio: 'ignore' }); return true; } catch { return false; }
});

function certificate(name) {
  const dir = mkdtempSync(path.join(tmpdir(), 'lab-cert-'));
  const key = path.join(dir, `${name}.key`);
  const cert = path.join(dir, `${name}.crt`);
  execFileSync(openssl, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', `/CN=${name}`, '-keyout', key, '-out', cert], { stdio: 'ignore' });
  return { key: readFileSync(key), cert: readFileSync(cert, 'utf8') };
}

test('talks TLS pinned to one certificate', { skip: !openssl && 'openssl not found' }, async (t) => {
  const own = certificate('lab-host');
  const { port } = await start(t, { tlsOptions: own });
  const remote = await connectRemote({ host: HOST, port, token: TOKEN, certificate: own.cert });
  await remote.destroy(await remote.create(spec));
  await assert.rejects(connectRemote({ host: HOST, port, token: TOKEN, certificate: certificate('lab-host').cert }), /Could not connect/);
  await assert.rejects(connectRemote({ host: HOST, port, token: TOKEN }), /Could not connect/);
});

test('stores the token encrypted and never returns it', () => {
  const file = path.join(mkdtempSync(path.join(tmpdir(), 'lab-remote-')), 'remote.json');
  const safeStorage = {
    isEncryptionAvailable: () => true,
    encryptString: (text) => Buffer.from([...text].reverse().join('')),
    decryptString: (buffer) => [...buffer.toString()].reverse().join(''),
  };
  const config = createRemoteConfig({ file, safeStorage });
  const token = 'abcdefgh'.repeat(8);
  const input = { enabled: false, host: 'lab.local', port: 47620, certificate: '', token };
  assert.strictEqual(config.active(), null);
  const view = config.save(input);
  assert.deepStrictEqual(view, { enabled: false, host: 'lab.local', port: 47620, certificate: '', hasToken: true });
  assert.ok(!readFileSync(file, 'utf8').includes(token));
  assert.strictEqual(config.active(), null);

  config.save({ ...input, token: '', enabled: true });
  assert.strictEqual(config.active().token, token);
  assert.throws(() => config.save({ ...input, token: '', host: 'evil.example' }), /token/);
  assert.throws(() => config.save({ ...input, host: 'bad host' }), /Invalid host/);
  assert.throws(() => config.save({ ...input, certificate: 'nope' }), /certificate/);
  config.remove();
  assert.ok(!existsSync(file));
});
