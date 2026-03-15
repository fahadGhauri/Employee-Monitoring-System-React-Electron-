// const { contextBridge, ipcRenderer } = require('electron')

// contextBridge.exposeInMainWorld('electron', {
//   startTracking: (data) => ipcRenderer.invoke('start-tracking', data),
//   stopTracking: () => ipcRenderer.invoke('stop-tracking'),
//   onTick: (cb) => ipcRenderer.on('tick', (_, d) => cb(d)),
//   onCheckout: (cb) => ipcRenderer.on('do-checkout', () => cb()),
// })

const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
  startTracking: (data) => ipcRenderer.invoke('start-tracking', data),
  stopTracking: () => ipcRenderer.invoke('stop-tracking'),
  onTick: (cb) => ipcRenderer.on('tick', (_, d) => cb(d)),
})