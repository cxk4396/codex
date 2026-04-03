import type { MaterialRecord, SkillDefinition, TaskRecord, TaskSocketEvent, WorkbenchProject } from "./entities";

export interface SaveImagePayload {
  base64: string;
  fileName: string;
  kind: "target" | "material" | "output";
}

export interface BrowserAssetPayload {
  url: string;
}

export interface WorkbenchSnapshot {
  project: WorkbenchProject;
  materials: MaterialRecord[];
  tasks: TaskRecord[];
  skills: SkillDefinition[];
  websocketUrl: string;
}

export interface ElectronApi {
  bootstrap: () => Promise<WorkbenchSnapshot>;
  saveImageFromBase64: (payload: SaveImagePayload) => Promise<MaterialRecord | { id: string; name: string; filePath: string; width: number; height: number }>;
  runGeneration: (project: WorkbenchProject) => Promise<{ taskId: string }>;
  getTaskHistory: () => Promise<TaskRecord[]>;
  getMaterials: () => Promise<MaterialRecord[]>;
  saveProjectSnapshot: (project: WorkbenchProject) => Promise<void>;
  exportOutput: (taskId: string) => Promise<string | null>;
  subscribeTaskEvents: (handler: (event: TaskSocketEvent) => void) => () => void;
  notifyFrontendReady: () => Promise<void>;
  fetchBrowserAsset: (payload: BrowserAssetPayload) => Promise<MaterialRecord>;
}
