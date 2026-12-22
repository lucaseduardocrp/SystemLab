const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { after, before, test } = require('node:test');

let github;
let app;
let base;
let directory;
const accounts = new Map(); // device code → github profile
let pendingPolls = 0;

const freePort = () => new Promise((resolve) => {
  const probe = net.createServer().listen(0, '127.0.0.1', () => { const { port } = probe.address(); probe.close(() => resolve(port)); });
});

/** A stand-in for github.com and api.github.com. */
function startGithub() {
  const server = http.createServer((request, response) => {
    const chunks = [];
    request.on('data', (chunk) => chunks.push(chunk));
    request.on('end', () => {
      const form = new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
      const json = (value) => { response.writeHead(200, { 'Content-Type': 'application/json' }); response.end(JSON.stringify(value)); };
      if (request.url === '/login/device/code') {
        const login = form.get('client_id');
        accounts.set(`dev-${login}`, { id: login === 'client-ana' ? 101 : 202, login, name: login, avatar_url: null });
        return json({ device_code: `dev-${login}`, user_code: 'ABCD-1234', verification_uri: 'https://github.com/login/device', expires_in: 900, interval: 1 });
      }
      if (request.url === '/login/oauth/access_token') {
        if (form.get('client_id') === 'client-denied') return json({ error: 'access_denied' });
        if (pendingPolls > 0) { pendingPolls--; return json({ error: 'authorization_pending' }); }
        return json({ access_token: form.get('device_code') });
      }
      if (request.url === '/user') {
        const profile = accounts.get(String(request.headers.authorization).replace('Bearer ', ''));
        return profile ? json(profile) : (response.writeHead(401), response.end('{}'));
      }
      response.writeHead(404);
      response.end();
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise((done) => server.close(done)) })));
}

before(async () => {
  github = await startGithub();
  const port = await freePort();
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'systemlab-auth-'));
  Object.assign(process.env, {
    APP_ENV: 'Development', HOST: '127.0.0.1', PORT: String(port), DATABASE_DIR: directory, API_TOKEN: '',
    GITHUB_CLIENT_ID: '', GITHUB_URL: github.url, GITHUB_API_URL: github.url, SECRETS_KEY: 'test-secret',
  });
  app = await require('../dist/systemlab-api/src/server.js').startServer();
  base = `http://127.0.0.1:${port}/api`;
});

after(async () => {
  await app?.close();
  await github?.close();
  fs.rmSync(directory, { recursive: true, force: true });
});

async function call(method, route, { cookie, body } = {}) {
  const response = await fetch(`${base}${route}`, { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}

/** Runs the Device Flow for one GitHub account and returns the session cookie. */
let current;
async function signIn(clientId) {
  await call('POST', '/auth/github-client', { cookie: current, body: { clientId } });
  const started = await call('POST', '/auth/github/device');
  assert.equal(started.status, 201);
  assert.equal(started.body.userCode, 'ABCD-1234');
  let result;
  for (let attempt = 0; attempt < 10; attempt++) {
    result = await call('POST', '/auth/github/poll', { body: { flowId: started.body.flowId } });
    if (result.body.status === 'ok') break;
    await new Promise((resolve) => setTimeout(resolve, 1100));
  }
  assert.equal(result.body.status, 'ok');
  assert.ok(result.cookie?.startsWith('systemlab_session='));
  return result.cookie;
}

test('every route but health and sign-in needs a signed-in user', async () => {
  assert.equal((await call('GET', '/health')).status, 200);
  assert.equal((await call('GET', '/sessions')).status, 401);
  assert.equal((await call('GET', '/journey')).status, 401);
  assert.equal((await call('GET', '/records/interview')).status, 401);
  const session = await call('GET', '/auth/session');
  assert.deepEqual([session.body.user, session.body.configured], [null, false]);
  assert.equal((await call('POST', '/auth/github/device')).status, 409, 'no Client ID yet');
});

test('a denied sign-in does not create a session', async () => {
  await call('POST', '/auth/github-client', { body: { clientId: 'client-denied' } });
  const started = await call('POST', '/auth/github/device');
  await new Promise((resolve) => setTimeout(resolve, 1100));
  const result = await call('POST', '/auth/github/poll', { body: { flowId: started.body.flowId } });
  assert.equal(result.body.status, 'denied');
  assert.equal(result.cookie, undefined);
});

let ana;
let bruno;

test('the Device Flow signs a user in and the first user inherits the data from before accounts', async () => {
  ana = await signIn('client-ana');
  current = ana;
  const session = await call('GET', '/auth/session', { cookie: ana });
  assert.equal(session.body.user.login, 'client-ana');
  assert.equal((await call('GET', '/sessions', { cookie: ana })).status, 200);
});

test('only someone signed in can change the GitHub setup once it exists', async () => {
  assert.equal((await call('POST', '/auth/github-client', { body: { clientId: 'client-evil-1' } })).status, 403);
});

test('each user only sees their own records', async () => {
  bruno = await signIn('client-bruno');
  assert.notEqual(ana, bruno);
  await call('PUT', '/records/dsa-progress/two-sum', { cookie: ana, body: { solved: true } });
  assert.equal((await call('GET', '/records/dsa-progress/two-sum', { cookie: ana })).status, 200);
  assert.equal((await call('GET', '/records/dsa-progress/two-sum', { cookie: bruno })).status, 404);
  assert.deepEqual((await call('GET', '/records/dsa-progress', { cookie: bruno })).body.items, []);
  assert.equal((await call('GET', '/records/dsa-progress', { cookie: ana })).body.items.length, 1);
});

test('the journey starts empty, takes goals and a daily time goal', async () => {
  const first = (await call('GET', '/journey', { cookie: ana })).body.state;
  assert.equal(first.profile.onboarded, false);
  assert.equal(first.level.level, 1);
  assert.equal(first.streak.current, 0);

  assert.equal((await call('PUT', '/journey/profile', { cookie: ana, body: { goals: ['nope'], dailyGoalMinutes: 30 } })).status, 422);
  assert.equal((await call('PUT', '/journey/profile', { cookie: ana, body: { goals: ['devops'], dailyGoalMinutes: 7 } })).status, 422);
  const saved = await call('PUT', '/journey/profile', { cookie: ana, body: { goals: ['cybersecurity', 'devops'], dailyGoalMinutes: 10, timeZone: 'America/Sao_Paulo' } });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.body.state.profile, { onboarded: true, goals: ['cybersecurity', 'devops'], dailyGoalMinutes: 10, timeZone: 'America/Sao_Paulo' });
  assert.equal((await call('GET', '/journey', { cookie: bruno })).body.state.profile.onboarded, false, 'goals are per user');
});

test('finished content pays once and levels the user up', async () => {
  const completed = [{ id: 'track:networks-http', kind: 'track' }, { id: 'lab:linux-basics', kind: 'lab', tier: 1 }, { id: 'dsa:two-sum', kind: 'dsa' }];
  const first = await call('POST', '/journey/sync', { cookie: ana, body: { completed } });
  assert.equal(first.body.state.level.xpTotal, 120 + 115 + 40);
  assert.deepEqual(first.body.celebrations.filter((item) => item.type === 'node').map((item) => item.xp), [120, 115, 40]);
  assert.ok(first.body.celebrations.some((item) => item.type === 'level-up'));
  assert.ok(first.body.celebrations.some((item) => item.type === 'badge' && item.code === 'nodes:1'));
  const again = await call('POST', '/journey/sync', { cookie: ana, body: { completed } });
  assert.equal(again.body.state.level.xpTotal, 275, 'a second report pays nothing');
  assert.deepEqual(again.body.celebrations, []);
  assert.equal((await call('POST', '/journey/sync', { cookie: ana, body: { completed: [{ id: 'bad id', kind: 'track' }] } })).status, 422);
  assert.equal((await call('GET', '/journey', { cookie: bruno })).body.state.level.xpTotal, 0);
});

test('study time is measured by the server, not reported by the page', async () => {
  const before = (await call('GET', '/journey', { cookie: bruno })).body.state;
  const first = await call('POST', '/journey/heartbeat', { cookie: bruno, body: {} });
  assert.equal(first.body.state.today.studySeconds, 15, 'the first beat opens a stretch worth a few seconds');
  const quick = await call('POST', '/journey/heartbeat', { cookie: bruno, body: {} });
  assert.equal(quick.body.state.today.studySeconds, 15, 'beats in a burst add nothing');
  assert.equal(before.today.studySeconds, 0);
  assert.equal((await call('POST', '/journey/heartbeat', { cookie: bruno, body: { studySeconds: 9999 } })).status, 422);
});

test('reaching the daily goal pays a bonus, and the streak and badges follow', async () => {
  await call('PUT', '/journey/profile', { cookie: bruno, body: { goals: ['algorithms'], dailyGoalMinutes: 10 } });
  // Put the day within reach by writing the time directly, as the heartbeats would over ten minutes.
  const { PostgresService } = require('../dist/systemlab-api/src/persistence/postgres.service.js');
  const postgres = app.get(PostgresService);
  const user = (await postgres.query("SELECT id FROM systemlab_users WHERE login = 'client-bruno'")).rows[0].id;
  await postgres.query('UPDATE journey_daily_activity SET study_seconds = 590 WHERE user_id = $1', [user]);
  await postgres.query('UPDATE journey_profiles SET last_heartbeat_at = now() - interval \'20 seconds\' WHERE user_id = $1', [user]);
  const beat = await call('POST', '/journey/heartbeat', { cookie: bruno, body: {} });
  assert.equal(beat.body.state.today.met, true);
  assert.equal(beat.body.state.streak.current, 1);
  assert.ok(beat.body.celebrations.some((item) => item.type === 'goal-met' && item.streak === 1));
  assert.ok(beat.body.celebrations.some((item) => item.type === 'badge' && item.code === 'days:1'));
  assert.equal(beat.body.state.today.xp, 10 + 25, 'ten minutes of study plus the goal bonus');
  const history = (await call('GET', '/journey/history?days=30', { cookie: bruno })).body;
  assert.equal(history.days.at(-1).studySeconds >= 600, true);
  assert.ok(history.events.some((event) => event.source === 'goal'));
});

test('signing out ends the session; deleting the account removes everything it owned', async () => {
  assert.equal((await call('POST', '/auth/logout', { cookie: bruno })).status, 204);
  assert.equal((await call('GET', '/journey', { cookie: bruno })).status, 401);

  assert.equal((await call('DELETE', '/auth/account', { cookie: ana })).status, 204);
  const { PostgresService } = require('../dist/systemlab-api/src/persistence/postgres.service.js');
  const postgres = app.get(PostgresService);
  const left = await postgres.query("SELECT (SELECT count(*) FROM systemlab_user_records r JOIN systemlab_users u ON u.id = r.user_id WHERE u.login = 'client-ana')::int AS records, (SELECT count(*) FROM journey_xp_events e WHERE NOT EXISTS (SELECT 1 FROM systemlab_users u WHERE u.id = e.user_id))::int AS orphans");
  assert.deepEqual(left.rows[0], { records: 0, orphans: 0 });
  assert.equal((await postgres.query("SELECT count(*)::int AS n FROM systemlab_users WHERE login = 'client-ana'")).rows[0].n, 0);
});
