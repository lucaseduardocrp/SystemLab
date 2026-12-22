const fs = require('node:fs');
const path = require('node:path');

/** Writes the sound the fake microphone plays: bursts of "speech" separated by silence. */
const { signIn } = require('./github-login.cjs');

/** Signs the test user in once (the specs start with that session) and finishes their journey setup. */
async function signInTestUser() {
  const base = `http://127.0.0.1:${process.env.E2E_API_PORT ?? 3399}/api`;
  const cookie = await signIn(base);
  const response = await fetch(`${base}/journey/profile`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: JSON.stringify({ goals: ['architecture'], dailyGoalMinutes: 30, timeZone: 'UTC' }) });
  if (!response.ok) throw new Error(`Journey setup failed: ${response.status}`);
  const directory = path.resolve(__dirname, '../.tmp');
  fs.mkdirSync(directory, { recursive: true });
  const [name, value] = cookie.split('=');
  fs.writeFileSync(path.join(directory, 'state.json'), JSON.stringify({ cookies: [{ name, value, domain: '127.0.0.1', path: '/', expires: -1, httpOnly: true, secure: false, sameSite: 'Lax' }], origins: [] }));
}

module.exports = async () => {
  await signInTestUser();
  const rate = 48000;
  const speech = 1.6;
  const silence = 3.4;
  const samples = Math.round(rate * (speech + silence));
  const data = Buffer.alloc(44 + samples * 2);
  data.write('RIFF', 0); data.writeUInt32LE(36 + samples * 2, 4); data.write('WAVE', 8);
  data.write('fmt ', 12); data.writeUInt32LE(16, 16); data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 2, 28); data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write('data', 36); data.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < rate * speech; i++) {
    const t = i / rate;
    const value = (Math.sin(2 * Math.PI * 180 * t) + 0.5 * Math.sin(2 * Math.PI * 420 * t)) * 0.3 * (0.6 + 0.4 * Math.sin(2 * Math.PI * 4 * t));
    data.writeInt16LE(Math.round(value * 32767), 44 + i * 2);
  }
  const directory = path.resolve(__dirname, '../.tmp');
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'speech.wav'), data);
};
