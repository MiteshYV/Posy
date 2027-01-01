const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('posy', {
  load: () => ipcRenderer.invoke('load'),
  save: s => ipcRenderer.invoke('save', s),
  onChanged: f => { ipcRenderer.on('changed', (_, s) => f(s)) },
  link: on => ipcRenderer.invoke('link', on),
  newCode: () => ipcRenderer.invoke('new-code')
})
