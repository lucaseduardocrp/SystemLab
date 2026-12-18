const { app, BrowserWindow, dialog, Menu, safeStorage, session, shell } = require('electron');
const { randomBytes } = require('node:crypto');
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const net = require('node:net');
const path = require('node:path');

// A stable port keeps the web origin, and so the preferences in localStorage, the same between launches.
const PREFERRED_PORT = 47615;
const bundle = path.join(__dirname, '../app');
// Set by scripts/dev.cjs: the web app comes from Vite and the API from its compiled output, with separate data.
const devUrl = app.isPackaged ? undefined : process.env.DEV_SERVER_URL;
if (devUrl) app.setPath('userData', path.join(app.getPath('appData'), 'SystemLab-dev'));

let server = null;
let window = null;

function freePort(port) {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', () => (port ? freePort(0).then(resolve, reject) : reject(new Error('No free port.'))));
    probe.listen(port, '127.0.0.1', () => {
      const chosen = probe.address().port;
      probe.close(() => resolve(chosen));
    });
  });
}

/** Key that encrypts saved provider API keys, itself protected by the operating system account. */
function secretsKey() {
  if (!safeStorage.isEncryptionAvailable()) return undefined;
  const file = path.join(app.getPath('userData'), 'secrets-key');
  if (existsSync(file)) return safeStorage.decryptString(readFileSync(file));
  const key = randomBytes(32).toString('hex');
  writeFileSync(file, safeStorage.encryptString(key));
  return key;
}

async function start() {
  const port = devUrl ? Number(process.env.DEV_API_PORT) : await freePort(PREFERRED_PORT);
  const origin = new URL(devUrl ?? `http://127.0.0.1:${port}`).origin;
  const token = randomBytes(32).toString('hex');
  Object.assign(process.env, {
    APP_ENV: 'Development',
    HOST: '127.0.0.1',
    PORT: String(port),
    ALLOWED_HOSTS: '',
    API_TOKEN: token,
    DATABASE_DIR: path.join(app.getPath('userData'), 'database'),
    WEB_DIST_DIR: devUrl ? '' : path.join(bundle, 'web'),
    HUB_INDEX_URL: process.env.HUB_INDEX_URL || (devUrl ? path.join(__dirname, '../../../hub/dist/index.json') : path.join(bundle, 'hub', 'index.json')),
  });
  const key = secretsKey();
  if (key) process.env.SECRETS_KEY = key;

  const serverFile = devUrl ? path.join(__dirname, '../../systemlab-api/dist/systemlab-api/src/server.js') : path.join(bundle, 'server.cjs');
  server = await require(serverFile).startServer();

  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: [`${origin}/api/*`] }, (details, callback) => {
    callback({ requestHeaders: { ...details.requestHeaders, 'x-api-token': token } });
  });

  window = new BrowserWindow({ width: 1440, height: 900, minWidth: 900, minHeight: 600, backgroundColor: '#0b0a14', show: false });
  window.once('ready-to-show', () => window.show());

  // Links to other sites open in the system browser; the app window never leaves the local server.
  const openOutside = (url) => { if (/^https?:/i.test(url)) void shell.openExternal(url); };
  window.webContents.setWindowOpenHandler(({ url }) => { openOutside(url); return { action: 'deny' }; });
  window.webContents.on('will-navigate', (event, url) => {
    if (new URL(url).origin !== origin) { event.preventDefault(); openOutside(url); }
  });

  // The web app blocks closing while a save is pending; without this Electron would ignore the close silently.
  window.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(window, {
      type: 'warning', buttons: ['Continuar no app', 'Sair mesmo assim'], defaultId: 0, cancelId: 0,
      message: 'Há alterações ainda não salvas.',
    });
    if (choice === 1) event.preventDefault();
  });

  await window.loadURL(origin);
}

// scripts/dev.cjs restarts the app through this message; destroying the window skips the unsaved-changes prompt.
if (devUrl) {
  const quit = () => { window?.destroy(); app.quit(); };
  process.on('message', (message) => { if (message === 'quit') void app.whenReady().then(quit); });
  process.on('disconnect', quit);
}

// Two processes writing to the same embedded database would corrupt it.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', (event) => {
    if (!server) return;
    event.preventDefault();
    const closing = server;
    server = null;
    closing.close().catch(() => undefined).finally(() => app.quit());
  });
  app.whenReady().then(() => {
    if (app.isPackaged) Menu.setApplicationMenu(null);
    return start();
  }).catch((error) => {
    dialog.showErrorBox('SystemLab não conseguiu iniciar', error instanceof Error ? error.stack ?? error.message : String(error));
    app.quit();
  });
}
