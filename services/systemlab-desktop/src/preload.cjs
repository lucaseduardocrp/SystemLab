// The only bridge between the page and the app: the voice services' state and their installation.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('systemlabDesktop', {
  // Keeps the native chrome (window background, system dialogs) in step with the page theme.
  setTheme: (preference, background) => ipcRenderer.send('theme:set', { preference, background }),
  app: {
    info: () => ipcRenderer.invoke('app:info'),
    checkForUpdates: () => ipcRenderer.invoke('app:check-updates'),
    openLogs: () => ipcRenderer.invoke('app:open-logs'),
  },
  voice: {
    status: () => ipcRenderer.invoke('voice:status'),
    install: () => ipcRenderer.invoke('voice:install'),
    start: () => ipcRenderer.invoke('voice:start'),
  },
  // Driver B of the Cyber Lab (QEMU), which runs in the main process.
  lab: {
    invoke: (action, ...args) => {
      if (!['create', 'exec', 'write', 'snapshot', 'restore', 'stats', 'destroy'].includes(action)) throw new Error('Unknown action.');
      return ipcRenderer.invoke(`lab:${action}`, ...args);
    },
    // Driver C: the optional remote host. The token goes in, it never comes back.
    remote: {
      get: () => ipcRenderer.invoke('lab:remote-get'),
      save: (config) => ipcRenderer.invoke('lab:remote-save', config),
      remove: () => ipcRenderer.invoke('lab:remote-remove'),
      test: (config) => ipcRenderer.invoke('lab:remote-test', config),
    },
    on: (event, listener) => {
      if (!['progress', 'frame', 'data'].includes(event)) throw new Error('Unknown event.');
      const handler = (_event, payload) => listener(payload);
      ipcRenderer.on(`lab:${event}`, handler);
      return () => ipcRenderer.removeListener(`lab:${event}`, handler);
    },
  },
});
