// Desktop app with hot reload: Vite serves the web app, and Electron restarts when the API, shared or main process code changes.
const { spawn, spawnSync } = require('node:child_process');
const { watch } = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { ensureLabImage } = require('./lab-image-ensure.cjs');

const root = path.resolve(__dirname, '../../..');
const desktop = path.join(root, 'services/systemlab-desktop');
const api = path.join(root, 'services/systemlab-api');
const web = path.join(root, 'services/systemlab-frontend');
const electronPath = require('electron');
const tsc = require.resolve('typescript/bin/tsc', { paths: [api] });

let electron = null;
let compiler = null;
let vite = null;
let restarting = false;
let stopping = false;
let timer = null;

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function startElectron(env) {
  electron = spawn(electronPath, ['.'], { cwd: desktop, env, stdio: ['inherit', 'inherit', 'inherit', 'ipc'] });
  electron.once('exit', () => {
    electron = null;
    if (stopping) return;
    if (restarting) { restarting = false; startElectron(env); }
    else void stop(0);
  });
}

// Asks the app to quit instead of killing it, so the embedded database is closed cleanly.
function quitElectron() {
  if (electron?.connected) electron.send('quit', () => undefined);
}

function restartElectron(env) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (stopping) return;
    if (!electron) return startElectron(env);
    restarting = true;
    quitElectron();
  }, 300);
}

async function stop(code) {
  if (stopping) return;
  stopping = true;
  clearTimeout(timer);
  if (electron) {
    const exited = new Promise((resolve) => electron.once('exit', resolve));
    quitElectron();
    await exited;
  }
  compiler?.kill();
  await vite?.close();
  process.exit(code);
}

async function main() {
  process.on('SIGINT', () => void stop(0));
  process.on('SIGTERM', () => void stop(0));

  // The hub content and the shared package must exist before the API starts.
  const shared = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.json'], { cwd: path.join(root, 'services/shared'), stdio: 'inherit' });
  if (shared.status !== 0) process.exit(1);

  ensureLabImage();

  const apiPort = await freePort();
  process.env.API_PROXY_TARGET = `http://127.0.0.1:${apiPort}`;
  // The Vite config reads .env relative to the web folder.
  process.chdir(web);
  const { createServer } = await import(pathToFileURL(require.resolve('vite', { paths: [web] })).href);
  vite = await createServer({ root: web });
  await vite.listen();
  vite.printUrls();

  const env = { ...process.env, DEV_SERVER_URL: vite.resolvedUrls.local[0], DEV_API_PORT: String(apiPort) };
  delete env.ELECTRON_RUN_AS_NODE;

  compiler = spawn(process.execPath, [tsc, '-p', 'tsconfig.build.json', '--watch', '--preserveWatchOutput'], { cwd: api, stdio: ['ignore', 'pipe', 'inherit'] });
  compiler.stdout.on('data', (chunk) => {
    process.stdout.write(chunk);
    // A build with type errors leaves the running app as it is.
    if (/Found 0 errors/.test(String(chunk))) restartElectron(env);
  });
  compiler.once('exit', () => { if (!stopping) void stop(1); });

  watch(path.join(desktop, 'src'), () => { if (electron) restartElectron(env); });
}

main().catch((error) => { console.error(error); void stop(1); });
