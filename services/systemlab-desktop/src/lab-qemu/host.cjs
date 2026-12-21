// Driver B seen from the app: asks before installing it, keeps the one environment of the window and exposes
// the LabRuntime to the page over IPC (same sender check as the voice services).
const { existsSync, readFileSync, writeFileSync } = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const qemu = require('./machine.cjs');
const { createInstaller } = require('./install.cjs');
const { connectRemote } = require('../lab-remote/client.cjs');
const { createRemoteConfig } = require('../lab-remote/config.cjs');

const MB = 1024 * 1024;

function createLabHost({ app, dialog, ipcMain, safeStorage, getWindow, origin, overlayDir, loadRuntime }) {
  const local = process.env.LOCALAPPDATA || app.getPath('userData');
  const configFile = path.join(app.getPath('appData'), 'SystemLab', 'labs-folder.json');
  const pt = () => app.getLocale().toLowerCase().startsWith('pt');
  const text = (ptBR, en) => (pt() ? ptBR : en);
  const folder = () => (existsSync(configFile) ? JSON.parse(readFileSync(configFile, 'utf8')).dir : path.join(local, 'SystemLab-labs'));
  let installer = createInstaller({ dir: folder(), overlayDir });
  const remote = createRemoteConfig({ file: path.join(app.getPath('userData'), 'lab-remote.json'), safeStorage });
  /** Whoever runs the current lab: QEMU here (driver B, kept) or a connection to a remote host (driver C). */
  let runtime = null;
  let localRuntime = null;
  let environment = null;
  let preparing = null;

  const send = (channel, payload) => { const window = getWindow(); if (window && !window.isDestroyed()) window.webContents.send(channel, payload); };

  async function consentAndInstall() {
    if (installer.installed()) return;
    const size = Math.round(installer.downloadBytes / MB);
    for (;;) {
      const { response } = await dialog.showMessageBox(getWindow(), {
        type: 'question', defaultId: 0, cancelId: 2,
        buttons: [text('Instalar', 'Install'), text('Escolher pasta…', 'Choose folder…'), text('Cancelar', 'Cancel')],
        message: text('Instalar o motor de laboratórios avançados?', 'Install the advanced lab engine?'),
        detail: text(
          `Este laboratório usa máquinas virtuais de 64 bits (QEMU). São baixados cerca de ${size} MB, uma única vez, que ocupam perto de 1,6 GB na pasta:\n${folder()}\n\nNada é instalado no Windows: apagar a pasta remove tudo.`,
          `This lab uses 64-bit virtual machines (QEMU). About ${size} MB are downloaded once and take close to 1.6 GB in:\n${folder()}\n\nNothing is installed in Windows: deleting the folder removes it all.`,
        ),
      });
      if (response === 2) throw new Error(text('Instalação cancelada.', 'Installation cancelled.'));
      if (response === 0) break;
      const { filePaths } = await dialog.showOpenDialog(getWindow(), { defaultPath: path.dirname(folder()), properties: ['openDirectory', 'createDirectory'] });
      if (filePaths[0]) {
        writeFileSync(configFile, JSON.stringify({ dir: path.join(filePaths[0], 'SystemLab-labs') }));
        installer = createInstaller({ dir: folder(), overlayDir });
        if (installer.installed()) return;
      }
    }
    try {
      await installer.install((done) => getWindow()?.setProgressBar(done));
    } finally {
      getWindow()?.setProgressBar(-1);
    }
  }

  async function prepare() {
    const target = remote.active();
    // Nothing is installed here for a remote host, which also checks its own memory.
    if (target) return connectRemote(target);
    await consentAndInstall();
    if (localRuntime) return localRuntime;
    const files = { ...installer.paths, imagesBytes: installer.installed().imagesBytes };
    await qemu.killOrphans(files);
    const accel = await qemu.detectAccel(files);
    if (accel !== 'whpx') {
      const { response } = await dialog.showMessageBox(getWindow(), {
        type: 'warning', defaultId: 1, cancelId: 1, buttons: [text('Continuar mesmo assim', 'Continue anyway'), text('Cancelar', 'Cancel')],
        message: text('Sem aceleração de hardware', 'No hardware acceleration'),
        detail: text('Ative o recurso do Windows "Plataforma do Hipervisor do Windows" e reinicie. Sem ele as máquinas ficam muito lentas e o laboratório pode não subir.', 'Turn on the Windows feature "Windows Hypervisor Platform" and restart. Without it the machines are very slow and the lab may not start.'),
      });
      if (response !== 0) throw new Error(text('Laboratório cancelado.', 'Lab cancelled.'));
    }
    const snapshots = accel === 'tcg';
    localRuntime = { ...loadRuntime().createQemuRuntime(qemu.createMachineFactory(files, accel), { snapshots }), snapshots };
    return localRuntime;
  }

  async function destroyAll() {
    const current = environment;
    environment = null;
    if (current) await runtime.destroy(current);
  }

  const handle = (channel, task) => ipcMain.handle(channel, (event, ...args) => {
    if (new URL(event.senderFrame.url).origin !== origin) throw new Error('Untrusted sender.');
    return task(...args);
  });
  const isText = (...values) => values.every((value) => typeof value === 'string' && value.length < 4096);
  const current = (id) => { if (!runtime || id !== environment) throw new Error('Unknown environment.'); return runtime; };

  handle('lab:create', async (spec) => {
    const nodes = spec?.nodes;
    if (!Array.isArray(nodes) || !Array.isArray(spec.networks) || !nodes.every((node) => Number.isInteger(node?.ramMb) && node.ramMb >= 128 && Array.isArray(node.setup) && Array.isArray(node.interfaces))) throw new Error('Invalid lab.');
    if (environment || preparing) throw new Error(text('Já existe um laboratório avançado em execução.', 'An advanced lab is already running.'));
    preparing = (async () => {
      runtime = await prepare();
      const needed = nodes.reduce((total, node) => total + node.ramMb, 0) + 512;
      if (runtime === localRuntime && os.freemem() < needed * MB) throw new Error(text(`Memória insuficiente: o laboratório precisa de ${needed} MB livres.`, `Not enough memory: the lab needs ${needed} MB free.`));
      const id = await runtime.create(spec, (step) => send('lab:progress', step));
      environment = id;
      runtime.onFrame(id, (frame) => send('lab:frame', { id, frame }));
      for (const node of nodes) runtime.attachTerminal(id, node.name).onData((data) => send('lab:data', { id, node: node.name, data }));
      return { id, snapshots: runtime.snapshots };
    })();
    try {
      return await preparing;
    } finally {
      preparing = null;
    }
  });
  handle('lab:exec', (id, node, command, timeoutMs) => {
    if (!isText(node, command)) throw new Error('Invalid command.');
    return current(id).exec(id, node, command, { timeoutMs: Number(timeoutMs) || undefined });
  });
  handle('lab:write', (id, node, data) => { if (isText(node, data)) current(id).attachTerminal(id, node).write(data); });
  handle('lab:snapshot', (id, name) => { if (runtime?.snapshots && isText(name)) return current(id).snapshot(id, name); });
  handle('lab:restore', (id, name) => {
    if (!runtime?.snapshots) throw new Error(text('A aceleração do Windows não permite snapshots: destrua o laboratório e inicie de novo.', 'Windows acceleration does not allow snapshots: destroy the lab and start it again.'));
    return current(id).restore(id, String(name));
  });
  handle('lab:stats', (id, node) => current(id).stats(id, String(node)));
  handle('lab:destroy', async (id) => { if (id === environment) await destroyAll(); });

  const idle = () => { if (environment || preparing) throw new Error(text('Destrua o laboratório em execução antes de mudar o host.', 'Destroy the running lab before changing the host.')); };
  handle('lab:remote-get', () => remote.view());
  handle('lab:remote-save', (input) => { idle(); return remote.save(input); });
  handle('lab:remote-remove', () => { idle(); return remote.remove(); });
  handle('lab:remote-test', async (input) => { (await connectRemote(remote.parse(input))).close(); });

  return {
    /** The page that owned the machines is gone (reload or quit). */
    destroyAll: () => destroyAll().catch(() => {}),
    stop: () => qemu.killAll(),
  };
}

module.exports = { createLabHost };
