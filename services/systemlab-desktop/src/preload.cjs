// The only bridge between the page and the app: the voice services' state and their installation.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('systemlabDesktop', {
  // Keeps the native chrome (window background, system dialogs) in step with the page theme.
  setTheme: (preference, background) => ipcRenderer.send('theme:set', { preference, background }),
  voice: {
    status: () => ipcRenderer.invoke('voice:status'),
    install: () => ipcRenderer.invoke('voice:install'),
    start: () => ipcRenderer.invoke('voice:start'),
  },
});
