const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("book", {
  state: () => ipcRenderer.invoke("book:state"),
  refresh: (username) => ipcRenderer.invoke("book:refresh", username),
  settings: (patch) => ipcRenderer.invoke("book:settings", patch),
  open: (url) => ipcRenderer.invoke("book:open", url),
  onProgress: (fn) => ipcRenderer.on("book:progress", (_event, text) => fn(text)),
  onIngested: (fn) => ipcRenderer.on("book:ingested", (_event, state) => fn(state))
});
