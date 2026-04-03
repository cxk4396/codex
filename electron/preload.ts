import { contextBridge, ipcRenderer } from "electron";
import type { BrowserAssetPayload, ElectronApi, SaveImagePayload } from "../src/types/ipc";
import type { TaskSocketEvent, WorkbenchProject } from "../src/types/entities";

const electronApi: ElectronApi = {
  bootstrap: () => ipcRenderer.invoke("app:bootstrap"),
  saveImageFromBase64: (payload: SaveImagePayload) => ipcRenderer.invoke("files:save-image", payload),
  runGeneration: (project: WorkbenchProject) => ipcRenderer.invoke("tasks:run", project),
  getTaskHistory: () => ipcRenderer.invoke("tasks:list"),
  getMaterials: () => ipcRenderer.invoke("materials:list"),
  saveProjectSnapshot: (project: WorkbenchProject) => ipcRenderer.invoke("project:save", project),
  exportOutput: (taskId: string) => ipcRenderer.invoke("output:export", taskId),
  notifyFrontendReady: () => ipcRenderer.invoke("app:frontend-ready"),
  fetchBrowserAsset: (payload: BrowserAssetPayload) => ipcRenderer.invoke("browser:fetch-asset", payload),
  subscribeTaskEvents: (handler: (event: TaskSocketEvent) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: TaskSocketEvent) => handler(payload);
    ipcRenderer.on("tasks:event", listener);
    return () => ipcRenderer.removeListener("tasks:event", listener);
  }
};

contextBridge.exposeInMainWorld("electronAPI", electronApi);
