const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('node:events');
const { mkdirSync, mkdtempSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { createVoice, readManifest } = require('../src/voice.cjs');

function folders(installed) {
  const root = mkdtempSync(path.join(tmpdir(), 'voice-'));
  const dir = path.join(root, 'voice');
  mkdirSync(path.join(dir, 'env', 'Scripts'), { recursive: true });
  if (installed) {
    for (const file of ['server.exe', 'model.bin', 'env/Scripts/python.exe']) writeFileSync(path.join(dir, file), '');
    writeFileSync(path.join(dir, 'installed.json'), JSON.stringify({ whisper: 'server.exe', model: 'model.bin' }));
  }
  return { dir, defaultDir: dir, configFile: path.join(root, 'voice-folder.json'), stateDir: path.join(root, 'state'), scriptsDir: path.join(root, 'scripts') };
}

function fakes() {
  const spawned = [];
  const killed = [];
  return {
    spawned, killed,
    spawnProcess: (exe, args) => {
      const child = Object.assign(new EventEmitter(), { pid: 100 + spawned.length, exitCode: null, exe, args });
      spawned.push(child);
      return child;
    },
    kill: async (pid) => { killed.push(pid); },
  };
}

const options = (installed, more) => ({ ...folders(installed), ttsPort: 1111, sttPort: 2222, platform: 'win32', probe: async () => true, ...more });

test('nothing runs before the voice is installed', async () => {
  const fake = fakes();
  const voice = createVoice(options(false, fake));
  assert.equal((await voice.start()).state, 'absent');
  assert.equal(fake.spawned.length, 0);
});

test('starts both services on its own ports and stops them', async () => {
  const fake = fakes();
  const voice = createVoice(options(true, fake));
  assert.equal((await voice.start()).state, 'ready');
  assert.deepEqual(fake.spawned.map((child) => child.args[child.args.indexOf('--port') + 1]), ['2222', '1111']);
  assert.equal(fake.spawned[1].args.at(-1), String(process.pid));
  await voice.stop();
  assert.deepEqual(fake.killed, [100, 101]);
  assert.equal(voice.status().state, 'stopped');
});

test('a service that dies is reported and takes the other one down', async () => {
  const fake = fakes();
  const voice = createVoice(options(true, fake));
  await voice.start();
  fake.spawned[0].exitCode = 1;
  fake.spawned[0].emit('exit', 1);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(voice.status().state, 'failed');
  assert.deepEqual(fake.killed, [101]);
});

test('installs with the bundled script and reports a failure', async () => {
  const calls = [];
  const setup = options(false, { ...fakes(), install: async (args) => { calls.push(args); return 1; } });
  const result = await createVoice(setup).install();
  assert.equal(result.failed, true);
  assert.equal(calls[0][calls[0].indexOf('-File') + 1], path.join(setup.scriptsDir, 'install.ps1'));
  assert.equal(calls[0][calls[0].indexOf('-Dir') + 1], setup.dir);
});

test('a manifest cannot point outside the voice folder', () => {
  const { dir } = folders(true);
  writeFileSync(path.join(dir, 'installed.json'), JSON.stringify({ whisper: '../../x.exe', model: 'model.bin' }));
  assert.equal(readManifest(dir), null);
});

test('installs in the chosen folder and remembers it', async () => {
  const calls = [];
  const picked = mkdtempSync(path.join(tmpdir(), 'picked-'));
  const setup = options(false, { ...fakes(), chooseDir: async () => picked, install: async (args) => { calls.push(args); return 0; } });
  await createVoice(setup).install();
  const folder = path.join(picked, 'SystemLab-voice');
  assert.equal(calls[0][calls[0].indexOf('-Dir') + 1], folder);
  assert.equal(createVoice(setup).status().dir, folder);
});

test('giving up on the folder installs nothing', async () => {
  const calls = [];
  const voice = createVoice(options(false, { ...fakes(), chooseDir: async () => null, install: async () => { calls.push(1); return 0; } }));
  assert.equal((await voice.install()).state, 'absent');
  assert.equal(calls.length, 0);
});
