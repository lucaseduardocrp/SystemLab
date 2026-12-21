const test = require('node:test');
const assert = require('node:assert/strict');
const { createUpdater } = require('../src/updater.cjs');

function setup({ available = true, answers = [], fail = false } = {}) {
  const calls = { asked: [], downloaded: 0, restarted: 0, logged: 0 };
  const updater = {
    on: () => {},
    checkForUpdates: async () => {
      if (fail) throw new Error('offline');
      return { isUpdateAvailable: available, updateInfo: { version: '9.0.0' } };
    },
    downloadUpdate: async () => { calls.downloaded += 1; },
  };
  const control = createUpdater({
    updater,
    locale: () => 'en-US',
    ask: async ({ message }) => { calls.asked.push(message); return answers.shift() ?? 1; },
    restart: () => { calls.restarted += 1; },
    log: { write: () => { calls.logged += 1; } },
  });
  return { calls, updater, control };
}

test('nothing is downloaded without agreement', async () => {
  const { calls, updater, control } = setup({ answers: [1] });
  await control.check();
  assert.equal(updater.autoDownload, false);
  assert.equal(calls.downloaded, 0);
});

test('agreeing downloads and can restart to install', async () => {
  const { calls, control } = setup({ answers: [0, 0] });
  await control.check();
  assert.equal(calls.downloaded, 1);
  assert.equal(calls.restarted, 1);
});

test('the startup check stays silent when there is nothing new or it fails', async () => {
  for (const options of [{ available: false }, { fail: true }]) {
    const { calls, control } = setup(options);
    await control.check();
    assert.deepEqual(calls.asked, []);
  }
});

test('a check asked by the person always answers', async () => {
  for (const options of [{ available: false }, { fail: true }]) {
    const { calls, control } = setup(options);
    await control.check({ byPerson: true });
    assert.equal(calls.asked.length, 1);
  }
});

test('in development there is no updater', async () => {
  const control = createUpdater({ updater: null, locale: () => 'pt-BR', ask: assert.fail, restart: assert.fail, log: { write: assert.fail } });
  assert.equal(control.supported, false);
  await control.check({ byPerson: true });
});
