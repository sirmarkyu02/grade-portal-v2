const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
  isDesktop: true,
  platform: process.platform,
  getInfo: () => ipcRenderer.invoke('desktop:get-info'),
  openGradesFolder: () => ipcRenderer.invoke('desktop:open-grades-folder'),
  openDataFolder: () => ipcRenderer.invoke('desktop:open-data-folder'),
  chooseDataFolder: () => ipcRenderer.invoke('desktop:choose-data-folder'),
  reloadData: () => ipcRenderer.invoke('desktop:reload-data'),
  syncCloud: () => ipcRenderer.invoke('desktop:sync-cloud'),
  printPage: () => ipcRenderer.invoke('desktop:print-page'),
  setTitlebarTheme: (opts) => ipcRenderer.invoke('desktop:set-titlebar-theme', opts),
  onStatusUpdate: (callback) => {
    if (typeof callback !== 'function') return () => {};
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('desktop:status-updated', listener);
    return () => ipcRenderer.removeListener('desktop:status-updated', listener);
  }
});
