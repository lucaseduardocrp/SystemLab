// Updates come from the GitHub releases of the repository (see "publish" in package.json). Nothing is downloaded or
// installed without the person agreeing to it.

const texts = {
  pt: {
    available: (version) => `A versão ${version} do SystemLab está disponível.`, download: 'Baixar', later: 'Agora não',
    ready: (version) => `A versão ${version} foi baixada.`, restart: 'Reiniciar e instalar', onQuit: 'Instalar ao sair',
    current: 'O SystemLab está atualizado.', failed: 'Não foi possível procurar ou baixar a atualização.',
  },
  en: {
    available: (version) => `SystemLab ${version} is available.`, download: 'Download', later: 'Not now',
    ready: (version) => `Version ${version} has been downloaded.`, restart: 'Restart and install', onQuit: 'Install on quit',
    current: 'SystemLab is up to date.', failed: 'Could not check for or download the update.',
  },
};

/**
 * @param updater electron-updater's autoUpdater, or null when the app is not installed (development).
 * @param ask shows a message box and resolves with the index of the chosen button.
 * @param restart closes the window and installs.
 */
// The errors of the updater carry whole HTTP responses: their first line says what happened.
const summary = (error) => String(error?.message ?? error).split('\n')[0];

function createUpdater({ updater, locale, ask, restart, log }) {
  const t = texts[locale().toLowerCase().startsWith('pt') ? 'pt' : 'en'];
  // Only a check the person asked for reports "up to date" or a failure: at startup both stay silent.
  let manual = false;
  let busy = false;

  if (updater) {
    updater.autoDownload = false;
    updater.autoInstallOnAppQuit = true;
    // Its own console logger would dump the same failure again, headers included.
    updater.logger = null;
    updater.on('error', (error) => log.write('updater', summary(error)));
  }

  async function run() {
    const result = await updater.checkForUpdates();
    if (!result?.isUpdateAvailable) {
      if (manual) await ask({ message: t.current, buttons: ['OK'] });
      return;
    }
    const { version } = result.updateInfo;
    if ((await ask({ message: t.available(version), buttons: [t.download, t.later] })) !== 0) return;
    manual = true;
    await updater.downloadUpdate();
    if ((await ask({ message: t.ready(version), buttons: [t.restart, t.onQuit] })) === 0) restart();
  }

  async function check({ byPerson = false } = {}) {
    if (!updater) return;
    manual ||= byPerson;
    if (busy) return;
    busy = true;
    try {
      await run();
    } catch (error) {
      log.write('updater', summary(error));
      if (manual) await ask({ message: t.failed, buttons: ['OK'] });
    } finally {
      busy = false;
      manual = false;
    }
  }

  return { supported: Boolean(updater), check };
}

module.exports = { createUpdater };
