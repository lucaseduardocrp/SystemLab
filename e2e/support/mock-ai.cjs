/**
 * One local server that plays every outside service: an OpenAI-compatible model, Kokoro and whisper.cpp.
 * Start it with `node mock-ai.cjs <port>` or call startMockAi().
 */
const http = require('node:http');
const { fromSchema, chatReply } = require('./replies.cjs');

/** A short quiet tone as a WAV, so playback really decodes something. */
function toneWav(seconds = 0.25, rate = 16000) {
  const samples = Math.round(seconds * rate);
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write('RIFF', 0); buffer.writeUInt32LE(36 + samples * 2, 4); buffer.write('WAVE', 8);
  buffer.write('fmt ', 12); buffer.writeUInt32LE(16, 16); buffer.writeUInt16LE(1, 20); buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24); buffer.writeUInt32LE(rate * 2, 28); buffer.writeUInt16LE(2, 32); buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36); buffer.writeUInt32LE(samples * 2, 40);
  for (let i = 0; i < samples; i++) buffer.writeInt16LE(Math.round(Math.sin(i / 6) * 1500), 44 + i * 2);
  return buffer;
}

const readBody = (request) => new Promise((resolve) => {
  const parts = [];
  request.on('data', (part) => parts.push(part));
  request.on('end', () => resolve(Buffer.concat(parts)));
});

function startMockAi(port = 0) {
  const log = [];
  const server = http.createServer(async (request, response) => {
    const body = await readBody(request);
    const url = new URL(request.url, 'http://mock');
    const json = (value) => { response.writeHead(200, { 'Content-Type': 'application/json' }); response.end(JSON.stringify(value)); };
    log.push(`${request.method} ${url.pathname}`);
    if (url.pathname === '/health') return json({ ok: true });
    // GitHub's Device Flow and profile endpoint: the client id is the login, and the code is approved at once.
    if (url.pathname === '/login/device/code') {
      const clientId = new URLSearchParams(body.toString('utf8')).get('client_id');
      return json({ device_code: `device-${clientId}`, user_code: 'MOCK-0000', verification_uri: 'https://github.com/login/device', expires_in: 900, interval: 1 });
    }
    if (url.pathname === '/login/oauth/access_token') return json({ access_token: new URLSearchParams(body.toString('utf8')).get('device_code') });
    if (url.pathname === '/user') {
      const login = String(request.headers.authorization ?? '').replace('Bearer device-', '');
      let id = 0;
      for (const char of login) id = (id * 31 + char.charCodeAt(0)) % 1_000_000;
      return json({ id: id + 1, login, name: login, avatar_url: null });
    }
    if (url.pathname === '/') return json({ ok: true });
    if (url.pathname === '/__log') return json(log);
    if (url.pathname.endsWith('/models')) return json({ data: [{ id: 'mock-model' }] });
    if (url.pathname.endsWith('/audio/speech')) { response.writeHead(200, { 'Content-Type': 'audio/wav' }); return response.end(toneWav()); }
    if (url.pathname.endsWith('/audio/transcriptions')) return json({ text: 'I would put a cache in front of the database.' });
    if (url.pathname.endsWith('/turn')) return json({ complete: false });
    if (url.pathname.endsWith('/chat/completions')) {
      const input = JSON.parse(body.toString('utf8'));
      const system = input.messages[0].content;
      const last = input.messages.at(-1).content;
      if (!input.stream) {
        const schema = input.response_format?.json_schema?.schema;
        return json({ choices: [{ message: { content: JSON.stringify(schema ? fromSchema(schema) : { ok: true }) } }] });
      }
      response.writeHead(200, { 'Content-Type': 'text/event-stream' });
      for (const piece of chatReply(system, last).match(/[\s\S]{1,12}/g)) response.write(`data: ${JSON.stringify({ choices: [{ delta: { content: piece } }] })}\n\n`);
      return response.end('data: [DONE]\n\n');
    }
    response.writeHead(404);
    response.end();
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({
    url: `http://127.0.0.1:${server.address().port}`,
    log,
    close: () => new Promise((done) => server.close(done)),
  })));
}

module.exports = { startMockAi, toneWav };
if (require.main === module) void startMockAi(Number(process.argv[2] ?? 4010)).then((mock) => console.log(`mock AI on ${mock.url}`));
