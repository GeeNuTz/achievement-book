const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("book", {
  state: () => ipcRenderer.invoke("book:state"),
  refresh: (username) => ipcRenderer.invoke("book:refresh", username),
  settings: (patch) => ipcRenderer.invoke("book:settings", patch),
  open: (url) => ipcRenderer.invoke("book:open", url)
});
