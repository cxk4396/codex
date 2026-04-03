import path from "node:path";
import { Notification } from "electron";
import { v4 as uuidv4 } from "uuid";
import { saveTask, upsertProject } from "../../db";
import { generateImageWithGemini } from "../ai/gemini-service";
import { generatePromptWithGpt } from "../ai/openai-service";
import { resizeToMatchInput } from "../image/post-process";
import { createStructuredTask, validateProjectAgainstSkill } from "../skill-engine/skill-engine";
import { taskQueue } from "../queue/task-queue";
import { getSkillById } from "../skills/skill-loader";
import type { SkillDefinition, TaskRecord, TaskSocketEvent, WorkbenchProject } from "../../types/entities";
import { appEnv } from "../../utils/env";

export interface TaskRunnerDependencies {
  skills: SkillDefinition[];
  broadcast: (event: TaskSocketEvent) => void;
}

const createTaskRecord = (projectId: string): TaskRecord => ({
  id: uuidv4(),
  projectId,
  status: "queued",
  progress: 0,
  stage: "任务已创建",
  promptText: "",
  createdAt: new Date().toISOString()
});

const showNotification = (title: string, body: string): void => {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
};

export class TaskRunner {
  private readonly skills: SkillDefinition[];

  private readonly broadcast: (event: TaskSocketEvent) => void;

  public constructor(dependencies: TaskRunnerDependencies) {
    this.skills = dependencies.skills;
    this.broadcast = dependencies.broadcast;
  }

  public async enqueue(project: WorkbenchProject): Promise<{ taskId: string }> {
    const task = createTaskRecord(project.projectId);
    saveTask(task);
    await taskQueue.add(async () => this.runTask(task, project));
    return { taskId: task.id };
  }

  private updateProgress(task: TaskRecord, progress: number, stage: string, promptText?: string): void {
    task.status = "running";
    task.progress = progress;
    task.stage = stage;
    if (promptText) {
      task.promptText = promptText;
    }
    saveTask(task);
    this.broadcast({
      type: "task_progress",
      taskId: task.id,
      progress,
      stage,
      status: "running",
      promptText
    });
  }

  private async runTask(task: TaskRecord, project: WorkbenchProject): Promise<void> {
    try {
      this.updateProgress(task, 10, "输入校验中");
      const skill = getSkillById(this.skills, project.skillId);
      const validation = validateProjectAgainstSkill(project, skill);
      if (!validation.valid) {
        throw new Error(validation.errors.join("；"));
      }

      this.updateProgress(task, 25, "Skill 解析中");
      const prompt = await generatePromptWithGpt(project, skill);
      task.promptText = `${prompt.systemPrompt}\n\n${prompt.userPrompt}`;
      saveTask(task);
      upsertProject({
        ...project,
        latestPrompt: prompt
      });

      this.updateProgress(task, 40, "GPT 生成 Prompt 中", task.promptText);
      const structuredTask = createStructuredTask(project, prompt);

      this.updateProgress(task, 60, "Gemini 请求提交中");
      const rawOutput = await generateImageWithGemini(structuredTask);

      this.updateProgress(task, 75, "Gemini 生成中");
      const finalOutput = path.join(appEnv.appDataDir, "outputs", `${task.id}-final.png`);

      this.updateProgress(task, 90, "图片后处理中");
      await resizeToMatchInput(
        rawOutput,
        finalOutput,
        structuredTask.targetImage.width,
        structuredTask.targetImage.height,
        skill.outputPolicy.defaultMode
      );

      task.status = "success";
      task.progress = 100;
      task.stage = "完成";
      task.outputPath = finalOutput;
      task.finishedAt = new Date().toISOString();
      saveTask(task);
      upsertProject({
        ...project,
        latestPrompt: prompt,
        latestOutputFile: finalOutput
      });
      this.broadcast({
        type: "task_completed",
        taskId: task.id,
        status: "success",
        outputFile: finalOutput
      });
      showNotification("AI 作图任务已完成", `任务 ${task.id} 已生成输出图片。`);
    } catch (error) {
      task.status = "failed";
      task.progress = task.progress || 0;
      task.stage = "失败";
      task.errorMessage = error instanceof Error ? error.message : "未知错误";
      task.finishedAt = new Date().toISOString();
      saveTask(task);
      this.broadcast({
        type: "task_failed",
        taskId: task.id,
        status: "failed",
        errorMessage: task.errorMessage
      });
      showNotification("AI 作图任务失败", task.errorMessage);
    }
  }
};
