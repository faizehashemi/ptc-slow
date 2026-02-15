const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  savePdf: (buffer, defaultFilename) =>
    ipcRenderer.invoke('save-pdf', { buffer, defaultFilename })
});
