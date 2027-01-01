const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  quit: () => ipcRenderer.send('quit-app'),
  toggleFullscreen: () => ipcRenderer.send('toggle-fullscreen'),
  lockMouse: () => ipcRenderer.send('lock-mouse')
});
