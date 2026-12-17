// Sandboxed preload: must be CommonJS and may only require('electron') (no local imports).
// Keep the method list in sync with electron-src/api.ts (used for renderer typings).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  get: key => ipcRenderer.invoke('get', key),
  install: (type, pkg) => ipcRenderer.invoke('install', type, pkg),
  installDependencies: (filePath, type) => ipcRenderer.invoke('installDependencies', filePath, type),
  // Returns a function which stops listening.
  onInstallProgress: callback => {
    const listener = (_event, progress) => callback(progress);
    ipcRenderer.on('install-progress', listener);
    return () => ipcRenderer.removeListener('install-progress', listener);
  },
  message: val => ipcRenderer.send('message', val),
  openPackage: (type, pkg) => ipcRenderer.invoke('openPackage', type, pkg),
  select: filePath => ipcRenderer.invoke('select', filePath),
  set: (key, val) => ipcRenderer.invoke('set', key, val),
  uninstall: (type, pkg) => ipcRenderer.invoke('uninstall', type, pkg),
});
