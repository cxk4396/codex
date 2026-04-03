import type { ElectronApi } from "../src/types/ipc";

declare global {
  interface Window {
    electronAPI: ElectronApi;
  }
}

export {};
