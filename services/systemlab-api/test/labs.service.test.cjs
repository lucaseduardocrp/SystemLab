const assert = require('node:assert/strict');
require('./as-user.cjs');
const { test } = require('node:test');
const { LabsService, LAB_QUOTA } = require('../dist/systemlab-api/src/labs/labs.service.js');
const { RecordStore } = require('../dist/systemlab-api/src/persistence/record-store.js');
const { newEnvironmentSchema, newAttemptSchema, environmentUpdateSchema, auditSchema } = require('../dist/systemlab-api/src/labs/labs.schemas.js');

function fakeDatabase() {
  const records = new Map();
  return {
    async query(sql, values) {
      // Per-user statements: [user, kind, id, payload].
      const key = `${values[1]}:${values[2]}`;
      if (sql.includes('kind = $2 AND id = $3') && sql.startsWith('SELECT')) {
        return { rows: records.has(key) ? [{ payload: structuredClone(records.get(key)) }] : [] };
      }
      if (sql.startsWith('SELECT payload')) {
        return { rows: [...records.entries()].filter(([k]) => k.startsWith(`${values[1]}:`)).reverse().map(([, payload]) => ({ payload: structuredClone(payload) })) };
      }
      if (sql.startsWith('INSERT INTO systemlab_user_records')) {
        records.delete(key);
        records.set(key, JSON.parse(values[3]));
        return { rows: [] };
      }
      throw new Error(`Unexpected SQL: ${sql}`);
    },
  };
}

const service = () => new LabsService(new RecordStore(fakeDatabase()));
const input = (extra = {}) => ({ labSlug: 'first-network', labVersion: 1, driver: 'wasm', ramMb: 256, ...extra });
const actions = async (labs) => (await labs.listAudit()).map((event) => event.action);

test('only one environment may be live, also under concurrent requests', async () => {
  const labs = service();
  const results = await Promise.allSettled([labs.createEnvironment(input()), labs.createEnvironment(input())]);
  assert.deepEqual(results.map((r) => r.status), ['fulfilled', 'rejected']);
  assert.equal(results[1].reason.statusCode, 409);
  assert.equal(results[1].reason.details.environmentId, results[0].value.id);
  assert.equal((await labs.listEnvironments()).length, 1);
  assert.ok((await actions(labs)).includes('quota.denied'));
});

test('the RAM quota is enforced and leaves nothing behind', async () => {
  const labs = service();
  await assert.rejects(labs.createEnvironment(input({ ramMb: LAB_QUOTA.maxRamMb + 1 })), { statusCode: 409 });
  assert.equal((await labs.listEnvironments()).length, 0);
  assert.equal((await labs.createEnvironment(input({ ramMb: LAB_QUOTA.maxRamMb }))).state, 'creating');
});

test('state transitions are validated', async () => {
  const labs = service();
  const { id } = await labs.createEnvironment(input());
  await assert.rejects(labs.updateEnvironment(id, { state: 'resetting' }), { statusCode: 409 });
  await labs.updateEnvironment(id, { state: 'running' });
  const updated = await labs.updateEnvironment(id, { completedMissions: ['ip', 'ip', 'ping'] });
  assert.equal(updated.state, 'running');
  assert.deepEqual(updated.completedMissions, ['ip', 'ping']);
  await labs.updateEnvironment(id, { state: 'resetting' });
  await labs.updateEnvironment(id, { state: 'failed' });
  await assert.rejects(labs.updateEnvironment(id, { state: 'running' }), { statusCode: 409 });
  await labs.updateEnvironment(id, { state: 'destroyed' });
  await assert.rejects(labs.updateEnvironment(id, { state: 'running' }), { statusCode: 409 });
  await assert.rejects(labs.updateEnvironment('missing', {}), { statusCode: 404 });
});

test('destroy is idempotent and frees the quota', async () => {
  const labs = service();
  const first = await labs.createEnvironment(input());
  await labs.destroyEnvironment(first.id);
  await labs.destroyEnvironment(first.id);
  await labs.destroyEnvironment('missing');
  assert.equal((await labs.getEnvironment(first.id)).state, 'destroyed');
  assert.equal((await actions(labs)).filter((a) => a === 'environment.destroyed').length, 1);
  await labs.createEnvironment(input());
});

test('reconcile closes what a closed window left behind', async () => {
  const labs = service();
  const { id } = await labs.createEnvironment(input());
  await labs.updateEnvironment(id, { state: 'failed' });
  await labs.createEnvironment(input());
  assert.deepEqual(await labs.reconcile(), { destroyed: 2 });
  assert.deepEqual(await labs.reconcile(), { destroyed: 0 });
  assert.ok((await labs.listEnvironments()).every((environment) => environment.state === 'destroyed'));
});

test('one attempt per environment, matching its lab', async () => {
  const labs = service();
  const { id } = await labs.createEnvironment(input());
  const attempt = { environmentId: id, labSlug: 'first-network', score: 40, results: [], report: '', startedAt: new Date().toISOString(), finishedAt: new Date().toISOString() };
  await labs.saveAttempt(attempt);
  await labs.saveAttempt({ ...attempt, score: 90 });
  assert.equal((await labs.listAttempts()).length, 1);
  assert.equal((await labs.getAttempt(id)).score, 90);
  await assert.rejects(labs.saveAttempt({ ...attempt, labSlug: 'other' }), { statusCode: 400 });
  await assert.rejects(labs.saveAttempt({ ...attempt, environmentId: 'missing' }), { statusCode: 404 });
  await assert.rejects(labs.getAttempt('missing'), { statusCode: 404 });
});

test('bodies are validated', () => {
  assert.ok(newEnvironmentSchema.safeParse(input()).success);
  for (const bad of [input({ ramMb: 0 }), input({ labSlug: '../x' }), input({ driver: 'docker' }), input({ state: 'running' })]) {
    assert.equal(newEnvironmentSchema.safeParse(bad).success, false);
  }
  assert.equal(environmentUpdateSchema.safeParse({ ramMb: 1 }).success, false);
  assert.equal(newAttemptSchema.safeParse({ environmentId: 'a', labSlug: 'a', score: 101, results: [], report: '', startedAt: new Date().toISOString(), finishedAt: new Date().toISOString() }).success, false);
  assert.equal(auditSchema.safeParse({ environmentId: null, action: 'x', detail: { big: 'a'.repeat(5000) } }).success, false);
});
