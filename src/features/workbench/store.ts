import { notification } from "antd";
import { create } from "zustand";
import { v4 as uuidv4 } from "uuid";
import type { ConnectionRecord, ImageAsset, MaterialRecord, RegionRecord, SkillDefinition, TaskRecord, WorkbenchProject } from "@/types/entities";

interface WorkbenchState {
  ready: boolean;
  bootstrapError?: string;
  websocketUrl: string;
  project: WorkbenchProject;
  materials: MaterialRecord[];
  tasks: TaskRecord[];
  skills: SkillDefinition[];
  selectedMaterialId?: string;
  selectedRegionId?: string;
  bootstrap: () => Promise<void>;
  setTargetImage: (target: ImageAsset) => Promise<void>;
  addMaterial: (material: MaterialRecord) => Promise<void>;
  updateMaterial: (materialId: string, patch: Partial<MaterialRecord>) => Promise<void>;
  addRegion: (region: Omit<RegionRecord, "id">) => Promise<void>;
  removeRegion: (regionId: string) => Promise<void>;
  selectMaterial: (materialId?: string) => void;
  selectRegion: (regionId?: string) => void;
  connectSelected: () => Promise<void>;
  setNotes: (notesText: string) => Promise<void>;
  runGeneration: () => Promise<void>;
  exportOutput: (taskId: string) => Promise<void>;
}

const defaultProject = (): WorkbenchProject => ({
  projectId: uuidv4(),
  skillId: "replace_product_ui_v1",
  targetImage: null,
  materials: [],
  regions: [],
  connections: [],
  notes: []
});

const persistProject = async (project: WorkbenchProject): Promise<void> => {
  await window.electronAPI.saveProjectSnapshot(project);
};

export const useWorkbenchStore = create<WorkbenchState>((set, get) => ({
  ready: false,
  websocketUrl: "",
  project: defaultProject(),
  materials: [],
  tasks: [],
  skills: [],
  bootstrap: async () => {
    try {
      const snapshot = await window.electronAPI.bootstrap();
      set({
        ready: true,
        websocketUrl: snapshot.websocketUrl,
        project: snapshot.project,
        materials: snapshot.materials,
        tasks: snapshot.tasks,
        skills: snapshot.skills
      });

      window.electronAPI.subscribeTaskEvents((event) => {
        set((state) => {
          const tasks = [...state.tasks];
          const index = tasks.findIndex((item) => item.id === event.taskId);
          const currentTask = index >= 0 ? tasks[index] : undefined;
          let project = state.project;

          if (currentTask && event.type === "task_progress") {
            tasks[index] = {
              ...currentTask,
              status: "running",
              progress: event.progress,
              stage: event.stage,
              promptText: event.promptText ?? currentTask.promptText
            };
          }

          if (currentTask && event.type === "task_completed") {
            tasks[index] = {
              ...currentTask,
              status: "success",
              progress: 100,
              stage: "完成",
              outputPath: event.outputFile,
              finishedAt: new Date().toISOString()
            };
            project = {
              ...state.project,
              latestOutputFile: event.outputFile
            };
          }

          if (currentTask && event.type === "task_failed") {
            tasks[index] = {
              ...currentTask,
              status: "failed",
              stage: "失败",
              errorMessage: event.errorMessage,
              finishedAt: new Date().toISOString()
            };
          }

          if (event.type === "task_progress" && event.promptText) {
            project = {
              ...project,
              latestPrompt: {
                systemPrompt: "",
                userPrompt: event.promptText,
                normalizedTaskJson: JSON.stringify(project, null, 2)
              }
            };
          }

          return { tasks, project };
        });

        if (event.type === "task_completed") {
          notification.success({ message: "任务完成", description: "图片已生成并保存。" });
        }
        if (event.type === "task_failed") {
          notification.error({ message: "任务失败", description: event.errorMessage });
        }
      });

      await window.electronAPI.notifyFrontendReady();
    } catch (error) {
      set({ bootstrapError: error instanceof Error ? error.message : "未知错误" });
    }
  },
  setTargetImage: async (target) => {
    const project = { ...get().project, targetImage: target };
    set({ project });
    await persistProject(project);
  },
  addMaterial: async (material) => {
    const existing = get().materials.find((item) => item.id === material.id);
    const materials = existing ? get().materials : [material, ...get().materials];
    const project = { ...get().project, materials };
    set({ materials, project });
    await persistProject(project);
  },
  updateMaterial: async (materialId, patch) => {
    const materials = get().materials.map((material) => (material.id === materialId ? { ...material, ...patch } : material));
    const project = { ...get().project, materials };
    set({ materials, project });
    await persistProject(project);
  },
  addRegion: async (region) => {
    const record: RegionRecord = { ...region, id: uuidv4() };
    const project = { ...get().project, regions: [...get().project.regions, record] };
    set({ project });
    await persistProject(project);
  },
  removeRegion: async (regionId) => {
    const project = {
      ...get().project,
      regions: get().project.regions.filter((region) => region.id !== regionId),
      connections: get().project.connections.filter((connection) => connection.toRegionId !== regionId)
    };
    set({ project, selectedRegionId: undefined });
    await persistProject(project);
  },
  selectMaterial: (materialId) => set({ selectedMaterialId: materialId }),
  selectRegion: (regionId) => set({ selectedRegionId: regionId }),
  connectSelected: async () => {
    const { selectedMaterialId, selectedRegionId, project } = get();
    if (!selectedMaterialId || !selectedRegionId) {
      notification.warning({ message: "请先选择素材和区域。" });
      return;
    }

    const material = project.materials.find((item) => item.id === selectedMaterialId);
    const region = project.regions.find((item) => item.id === selectedRegionId);
    if (!material || !region) {
      return;
    }

    const action = material.tag === "UI" || region.type === "屏幕区域" ? "replace_ui" : "replace_product";
    const duplicate = project.connections.find(
      (item) => item.fromMaterialId === material.id && item.toRegionId === region.id && item.action === action
    );

    if (duplicate) {
      notification.info({ message: "这条连接已经存在。" });
      return;
    }

    const connection: ConnectionRecord = {
      id: uuidv4(),
      fromMaterialId: material.id,
      toRegionId: region.id,
      action
    };
    const nextProject = { ...project, connections: [...project.connections, connection] };
    set({ project: nextProject });
    await persistProject(nextProject);
  },
  setNotes: async (notesText) => {
    const notes = notesText
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
    const project = { ...get().project, notes };
    set({ project });
    await persistProject(project);
  },
  runGeneration: async () => {
    const project = get().project;
    const response = await window.electronAPI.runGeneration(project);
    const nextTask: TaskRecord = {
      id: response.taskId,
      projectId: project.projectId,
      status: "queued",
      progress: 0,
      stage: "任务已创建",
      promptText: "",
      createdAt: new Date().toISOString()
    };
    set({ tasks: [nextTask, ...get().tasks] });
  },
  exportOutput: async (taskId) => {
    const exported = await window.electronAPI.exportOutput(taskId);
    if (exported) {
      notification.success({ message: "结果已导出", description: exported });
    }
  }
}));
