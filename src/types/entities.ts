export type MaterialTag = "产品" | "UI" | "配件" | "安装后效果图" | "尺寸图" | "文案" | "未分类";

export type RegionType = "主体区域" | "屏幕区域" | "标题区域" | "说明区域";

export type SkillAction = "replace_product" | "replace_ui" | "edit_text" | "preserve_region";

export type TaskStatus = "idle" | "queued" | "running" | "success" | "failed";

export interface ImageAsset {
  id: string;
  name: string;
  filePath: string;
  width: number;
  height: number;
}

export interface MaterialRecord extends ImageAsset {
  tag: MaterialTag;
  tags: string[];
  source: "upload" | "browser-copy" | "generated" | "library";
  thumbnailPath?: string;
  favorite: boolean;
  usedCount: number;
  createdAt: string;
}

export interface RegionRecord {
  id: string;
  name: string;
  type: RegionType;
  shape: "rect";
  x: number;
  y: number;
  width: number;
  height: number;
  actionTags: SkillAction[];
}

export interface ConnectionRecord {
  id: string;
  fromMaterialId: string;
  toRegionId: string;
  action: SkillAction;
}

export interface PromptBundle {
  systemPrompt: string;
  userPrompt: string;
  normalizedTaskJson: string;
}

export interface WorkbenchProject {
  projectId: string;
  skillId: string;
  targetImage: ImageAsset | null;
  materials: MaterialRecord[];
  regions: RegionRecord[];
  connections: ConnectionRecord[];
  notes: string[];
  latestPrompt?: PromptBundle;
  latestOutputFile?: string;
}

export interface SkillMappingRule {
  action: SkillAction;
  requiresMaterialTag: MaterialTag;
  targetRegionType: RegionType;
}

export interface OutputPolicy {
  resizeToInput: boolean;
  defaultMode: "stretch" | "contain" | "cover";
  defaultFormat: "png" | "jpg";
}

export interface SkillDefinition {
  skillId: string;
  name: string;
  version: string;
  category: string;
  materialTags: MaterialTag[];
  regionTypes: RegionType[];
  supportedActions: SkillAction[];
  mappingRules: SkillMappingRule[];
  constraints: string[];
  outputPolicy: OutputPolicy;
}

export interface StructuredTask {
  taskId: string;
  projectId: string;
  skillId: string;
  targetImage: ImageAsset;
  materials: MaterialRecord[];
  regions: RegionRecord[];
  connections: ConnectionRecord[];
  notes: string[];
  prompt: PromptBundle;
}

export interface TaskProgressEvent {
  type: "task_progress";
  taskId: string;
  progress: number;
  stage: string;
  status: "running";
  promptText?: string;
}

export interface TaskCompletedEvent {
  type: "task_completed";
  taskId: string;
  status: "success";
  outputFile: string;
}

export interface TaskFailedEvent {
  type: "task_failed";
  taskId: string;
  status: "failed";
  errorMessage: string;
}

export type TaskSocketEvent = TaskProgressEvent | TaskCompletedEvent | TaskFailedEvent;

export interface TaskRecord {
  id: string;
  projectId: string;
  status: TaskStatus;
  progress: number;
  stage: string;
  promptText: string;
  outputPath?: string;
  errorMessage?: string;
  createdAt: string;
  finishedAt?: string;
}

export interface TaskSummary {
  total: number;
  queued: number;
  running: number;
  success: number;
  failed: number;
}
