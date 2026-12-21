const { app, BrowserWindow, dialog, ipcMain, Menu, nativeTheme, safeStorage, session, shell } = require('electron');
const { randomBytes } = require('node:crypto');
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { createVoice } = require('./voice.cjs');
const { createLabHost } = require('./lab-qemu/host.cjs');
const { createErrorLog, captureOutput } = require('./error-log.cjs');
const { createUpdater } = require('./updater.cjs');

// A stable port keeps the web origin, and so the preferences in localStorage, the same between launches.
const PREFERRED_PORT = 47615;
const PREFERRED_TTS_PORT = 47616;
const PREFERRED_STT_PORT = 47617;
const bundle = path.join(__dirname, '../app');
// Set by scripts/dev.cjs: the web app comes from Vite and the API from its compiled output, with separate data.
const devUrl = app.isPackaged ? undefined : process.env.DEV_SERVER_URL;
if (devUrl) app.setPath('userData', path.join(app.getPath('appData'), 'SystemLab-dev'));

let server = null;
let window = null;
let voice = null;
let labs = null;
let installOnClose = false;

const errorLog = createErrorLog(path.join(app.getPath('userData'), 'logs'));
captureOutput(errorLog);
// Observes only: the default handling of a crash stays as it is.
process.on('uncaughtExceptionMonitor', (error) => errorLog.write('main', error));
process.on('unhandledRejection', (reason) => errorLog.write('main', reason));
app.on('render-process-gone', (_event, _contents, details) => errorLog.write('renderer-gone', details));
app.on('child-process-gone', (_event, details) => errorLog.write('child-gone', details));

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

/** The voice services of the interview: installed in their own folder, running only while the app does. */
async function prepareVoice() {
  const ttsPort = await freePort(PREFERRED_TTS_PORT);
  const sttPort = await freePort(PREFERRED_STT_PORT);
  Object.assign(process.env, { VOICE_TTS_URL: `http://127.0.0.1:${ttsPort}`, VOICE_STT_URL: `http://127.0.0.1:${sttPort}` });
  const local = process.env.LOCALAPPDATA || app.getPath('userData');
  voice = createVoice({
    defaultDir: path.join(local, 'SystemLab-voice'),
    // Shared by the installed app, the development one and `npm run voice`.
    configFile: path.join(app.getPath('appData'), 'SystemLab', 'voice-folder.json'),
    chooseDir: async (current) => {
      const pt = app.getLocale().toLowerCase().startsWith('pt');
      const { filePaths } = await dialog.showOpenDialog(window, {
        title: pt ? 'Onde instalar a voz (cerca de 10 GB livres com placa NVIDIA, 5 GB sem ela)' : 'Where to install the voice (about 10 GB free with an NVIDIA card, 5 GB without)',
        defaultPath: path.dirname(current), properties: ['openDirectory', 'createDirectory'],
      });
      return filePaths[0] ?? null;
    },
    stateDir: app.getPath('userData'),
    // PowerShell and Python cannot read inside the app archive, so the packaged scripts sit beside it.
    scriptsDir: app.isPackaged ? path.join(process.resourcesPath, 'voice') : path.join(__dirname, '../voice'),
    ttsPort, sttPort,
  });
}

/** Asked once: the download is large, so it only happens with the person's agreement. */
async function offerVoice() {
  const asked = path.join(app.getPath('userData'), 'voice-offered');
  const { supported, state } = voice.status();
  if (!supported || state !== 'absent' || existsSync(asked)) return;
  const pt = app.getLocale().toLowerCase().startsWith('pt');
  const { response } = await dialog.showMessageBox(window, {
    type: 'question', defaultId: 0, cancelId: 1,
    buttons: pt ? ['Instalar agora', 'Agora não'] : ['Install now', 'Not now'],
    message: pt ? 'Instalar a voz da entrevista?' : 'Install the interview voice?',
    detail: pt
      ? 'Para o entrevistador ouvir e falar neste computador, são baixados alguns GB, uma única vez (reserve 5 GB livres, ou 10 GB com placa NVIDIA). Depois o SystemLab liga a voz sozinho. Também dá para instalar em Configurações.'
      : 'So the interviewer can listen and speak on this computer, a few GB are downloaded once (keep 5 GB free, or 10 GB with an NVIDIA card). Afterwards SystemLab turns the voice on by itself. You can also install it in Settings.',
  });
  writeFileSync(asked, '');
  if (response === 0) await voice.install();
}

/** The QEMU driver of the Cyber Lab. It runs the same runtime as the page, compiled for this process. */
function prepareLabs(origin) {
  let runtimeFile = path.join(bundle, 'lab-qemu.cjs');
  let overlayDir = path.join(bundle, 'lab-guest');
  if (devUrl) {
    runtimeFile = path.join(app.getPath('userData'), 'lab-qemu.cjs');
    overlayDir = path.join(__dirname, '../scripts/lab-guest');
  }
  labs = createLabHost({
    app, dialog, ipcMain, safeStorage, origin, overlayDir, getWindow: () => window,
    loadRuntime: () => {
      // In development the runtime is compiled from the sources on first use.
      if (devUrl) require('../scripts/lab-runtime.cjs').buildLabRuntime(runtimeFile);
      return require(runtimeFile);
    },
  });
}

/** What the settings page offers about the app itself: its version, updates and the error log. */
function registerAppIpc(origin, updates) {
  const handle = (name, run) => ipcMain.handle(`app:${name}`, (event) => {
    if (new URL(event.senderFrame.url).origin !== origin) throw new Error('Untrusted sender.');
    return run();
  });
  handle('info', () => ({ version: app.getVersion(), updates: updates.supported }));
  handle('check-updates', () => updates.check({ byPerson: true }));
  handle('open-logs', async () => {
    mkdirSync(errorLog.dir, { recursive: true });
    await shell.openPath(errorLog.dir);
  });
}

function prepareUpdates() {
  return createUpdater({
    // Required only when installed: in development there is no release to compare with.
    updater: app.isPackaged ? require('electron-updater').autoUpdater : null,
    locale: () => app.getLocale(),
    ask: async (options) => (await dialog.showMessageBox(window, { type: 'info', defaultId: 0, cancelId: options.buttons.length - 1, ...options })).response,
    // Closing the window first lets the unsaved-changes prompt run before anything is installed.
    restart: () => { installOnClose = true; window.close(); },
    log: errorLog,
  });
}

function registerVoiceIpc(origin) {
  for (const action of ['status', 'install', 'start']) {
    ipcMain.handle(`voice:${action}`, (event) => {
      if (new URL(event.senderFrame.url).origin !== origin) throw new Error('Untrusted sender.');
      // Installing and starting take minutes: the page follows them through the status.
      if (action !== 'status') void voice[action]();
      return voice.status();
    });
  }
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

  await prepareVoice();

  const serverFile = devUrl ? path.join(__dirname, '../../systemlab-api/dist/systemlab-api/src/server.js') : path.join(bundle, 'server.cjs');
  server = await require(serverFile).startServer();

  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: [`${origin}/api/*`] }, (details, callback) => {
    callback({ requestHeaders: { ...details.requestHeaders, 'x-api-token': token } });
  });

  registerVoiceIpc(origin);
  const updates = prepareUpdates();
  registerAppIpc(origin, updates);
  prepareLabs(origin);
  // The page owns the theme (its tokens); the window only mirrors the choice so native UI and the window background match.
  ipcMain.on('theme:set', (_event, { preference, background }) => {
    if (['system', 'light', 'dark'].includes(preference)) nativeTheme.themeSource = preference;
    if (typeof background === 'string') window?.setBackgroundColor(background);
  });
  void voice.start();

  window = new BrowserWindow({
    width: 1440, height: 900, minWidth: 900, minHeight: 600, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs') },
  });
  window.once('ready-to-show', () => window.show());
  // A reload forgets the running lab: its machines must not stay behind.
  window.webContents.on('did-start-navigation', (details) => { if (details.isMainFrame && !details.isSameDocument) void labs.destroyAll(); });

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
    else installOnClose = false;
  });
  window.on('closed', () => {
    if (installOnClose) require('electron-updater').autoUpdater.quitAndInstall(true, true);
  });
  window.webContents.on('console-message', ({ level, message, sourceId, lineNumber }) => {
    if (level === 'error') errorLog.write('page', `${message} (${sourceId}:${lineNumber})`);
  });

  await window.loadURL(origin);
  if (!devUrl) await offerVoice();
  void updates.check();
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
    labs?.stop();
    if (!server) return;
    event.preventDefault();
    const closing = server;
    server = null;
    Promise.allSettled([closing.close(), voice?.stop()]).finally(() => app.quit());
  });
  app.whenReady().then(() => {
    if (app.isPackaged) Menu.setApplicationMenu(null);
    return start();
  }).catch((error) => {
    errorLog.write('startup', error);
    dialog.showErrorBox('SystemLab não conseguiu iniciar', error instanceof Error ? error.stack ?? error.message : String(error));
    app.quit();
  });
}
