// Runs the lab agent (driver C) on this computer. Windows with the Windows Hypervisor Platform, like driver B.
//   node services/systemlab-desktop/scripts/lab-agent.cjs [--dir <folder>] [--install] [--host 127.0.0.1]
//     [--port 47620] [--cert cert.pem --key key.pem] [--ttl-minutes 240]
const { randomBytes } = require('node:crypto');
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { createAgent } = require('../src/lab-remote/agent.cjs');
const qemu = require('../src/lab-qemu/machine.cjs');
const { createInstaller } = require('../src/lab-qemu/install.cjs');
const { buildLabRuntime } = require('./lab-runtime.cjs');

async function main() {
  const { values } = parseArgs({
    options: {
      dir: { type: 'string' }, install: { type: 'boolean' }, host: { type: 'string', default: '127.0.0.1' }, port: { type: 'string', default: '47620' },
      cert: { type: 'string' }, key: { type: 'string' }, 'ttl-minutes': { type: 'string', default: '240' },
    },
  });
  if (Boolean(values.cert) !== Boolean(values.key)) throw new Error('Give both --cert and --key.');
  const port = Number(values.port);
  const ttlMs = Number(values['ttl-minutes']) * 60_000;
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid --port.');
  if (!(ttlMs >= 60_000 && ttlMs <= 7 * 86_400_000)) throw new Error('--ttl-minutes must be between 1 and 10080.');

  const dir = path.resolve(values.dir ?? path.join(process.env.LOCALAPPDATA ?? os.homedir(), 'SystemLab-labs'));
  const installer = createInstaller({ dir, overlayDir: path.join(__dirname, 'lab-guest') });
  if (!installer.installed()) {
    if (!values.install) throw new Error(`The lab engine is not installed in ${dir}. Run again with --install to download about ${Math.round(installer.downloadBytes / 1e6)} MB into it.`);
    await installer.install((done) => process.stdout.write(`\rDownloading ${Math.round(done * 100)}% `));
    process.stdout.write('\n');
  }
  const files = { ...installer.paths, imagesBytes: installer.installed().imagesBytes };
  await qemu.killOrphans(files);
  const accel = await qemu.detectAccel(files);
  if (accel !== 'whpx') console.warn('No hardware acceleration: turn on "Windows Hypervisor Platform". Labs may not start.');

  mkdirSync(dir, { recursive: true });
  const runtimeFile = path.join(dir, 'lab-agent-runtime.cjs');
  buildLabRuntime(runtimeFile);
  const snapshots = accel === 'tcg';
  const runtime = { ...require(runtimeFile).createQemuRuntime(qemu.createMachineFactory(files, accel), { snapshots }), snapshots };

  // LAB_AGENT_TOKEN overrides the generated token; a token is never accepted on the command line.
  const tokenFile = path.join(dir, 'agent-token');
  if (!process.env.LAB_AGENT_TOKEN && !existsSync(tokenFile)) writeFileSync(tokenFile, randomBytes(32).toString('hex'), { mode: 0o600 });
  const token = process.env.LAB_AGENT_TOKEN || readFileSync(tokenFile, 'utf8').trim();

  const agent = createAgent({
    runtime, token, host: values.host, port, ttlMs,
    tlsOptions: values.cert ? { cert: readFileSync(values.cert), key: readFileSync(values.key) } : undefined,
    freeMemoryMb: () => os.freemem() / (1024 * 1024),
    log: (line) => console.log(`${new Date().toISOString()} ${line}`),
  });
  const address = await agent.listen();
  console.log(`Lab agent on ${address.address}:${address.port} (${values.cert ? 'TLS' : 'plain, this computer only'})`);
  console.log(process.env.LAB_AGENT_TOKEN ? 'Token: from LAB_AGENT_TOKEN.' : `Token file: ${tokenFile}`);

  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { void agent.close().finally(() => { qemu.killAll(); process.exit(0); }); });
  process.once('exit', () => qemu.killAll());
}

main().catch((error) => { console.error(error.message); process.exit(1); });
