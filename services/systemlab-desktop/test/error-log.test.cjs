const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { createErrorLog, captureOutput, redact } = require('../src/error-log.cjs');

const temporary = (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'error-log-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test('keys and tokens never reach the log', () => {
  const text = redact('Authorization: Bearer abcdef1234567890 sk-proj-1234567890abcdef {"apiKey":"q8Fz1LmN4xVb"} x-api-token=deadbeefcafe');
  for (const secret of ['abcdef1234567890', '1234567890abcdef', 'q8Fz1LmN4xVb', 'deadbeefcafe']) assert.ok(!text.includes(secret), secret);
});

test('errors are written and the file is rotated when it grows too large', (t) => {
  const log = createErrorLog(temporary(t));
  log.write('main', new Error('boom'));
  assert.match(readFileSync(log.file, 'utf8'), /\[main\] Error: boom/);
  writeFileSync(log.file, 'x'.repeat(2 * 1024 * 1024));
  log.write('main', 'after');
  assert.ok(existsSync(path.join(log.dir, 'errors.old.log')));
  assert.match(readFileSync(log.file, 'utf8'), /^\S+ \[main\] after\n$/);
});

test('errors and warnings printed by the API are captured, ordinary output is not', () => {
  const seen = [];
  const quiet = () => ({ write: () => true });
  const streams = { stdout: quiet(), stderr: quiet() };
  captureOutput({ write: (source, text) => seen.push([source, text]) }, streams);
  streams.stdout.write('LOG started\n');
  streams.stdout.write('\u001b[33m WARN\u001b[39m slow\n');
  streams.stderr.write('ERROR request.failed\n');
  assert.deepEqual(seen.map(([source]) => source), ['stdout', 'stderr']);
});
