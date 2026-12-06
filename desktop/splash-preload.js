const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronSplash', {
  onStatus: (cb) => {
    if (typeof cb !== 'function') return () => {};
    const handler = (_event, msg) => cb(msg);
    ipcRenderer.on('splash-status', handler);
    return () => ipcRenderer.removeListener('splash-status', handler);
  }
});
