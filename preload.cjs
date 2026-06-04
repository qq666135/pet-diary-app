// 预加载脚本 — 安全地暴露文件系统API给渲染进程
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  loadData: () => ipcRenderer.invoke('load-data'),
  exportBackup: () => ipcRenderer.invoke('export-backup'),
  getDataPath: () => ipcRenderer.invoke('get-data-path'),
  getApiKey: () => ipcRenderer.invoke('get-api-key'),
  savePhoto: (opts) => ipcRenderer.invoke('save-photo', opts),
  deletePhoto: (relPath) => ipcRenderer.invoke('delete-photo', relPath),
  readPhoto: (relPath) => ipcRenderer.invoke('read-photo', relPath),
})
