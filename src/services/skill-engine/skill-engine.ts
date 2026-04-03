import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import type { PromptBundle, SkillDefinition, StructuredTask, WorkbenchProject } from "../../types/entities";

const projectSchema = z.object({
  projectId: z.string(),
  skillId: z.string(),
  targetImage: z.object({
    id: z.string(),
    name: z.string(),
    filePath: z.string(),
    width: z.number().positive(),
    height: z.number().positive()
  }),
  materials: z.array(
    z.object({
      id: z.string(),
      tag: z.string(),
      filePath: z.string()
    })
  ),
  regions: z.array(
    z.object({
      id: z.string(),
      type: z.string(),
      actionTags: z.array(z.string()).min(1)
    })
  ),
  connections: z.array(
    z.object({
      id: z.string(),
      fromMaterialId: z.string(),
      toRegionId: z.string(),
      action: z.string()
    })
  ),
  notes: z.array(z.string())
});

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export const validateProjectAgainstSkill = (project: WorkbenchProject, skill: SkillDefinition): ValidationResult => {
  const errors: string[] = [];
  const parsed = projectSchema.safeParse({
    ...project,
    targetImage: project.targetImage ?? undefined
  });

  if (!parsed.success) {
    errors.push(...parsed.error.issues.map((issue) => issue.message));
  }

  if (!project.targetImage) {
    errors.push("请先导入被改图。");
  }

  for (const rule of skill.mappingRules) {
    const material = project.materials.find((item) => item.tag === rule.requiresMaterialTag);
    if (!material) {
      errors.push(`缺少素材标签：${rule.requiresMaterialTag}`);
    }

    const region = project.regions.find((item) => item.type === rule.targetRegionType);
    if (!region) {
      errors.push(`缺少区域类型：${rule.targetRegionType}`);
    }

    const connection = project.connections.find((item) => item.action === rule.action);
    if (!connection) {
      errors.push(`缺少连线动作：${rule.action}`);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
};

export const buildPromptBundle = (project: WorkbenchProject, skill: SkillDefinition): PromptBundle => {
  const systemPrompt = [
    "你是电商视觉编辑助手。",
    "你只能根据提供的结构化 JSON 执行图像编辑，不允许猜测额外的区域或关系。",
    `当前 Skill: ${skill.name}`,
    `约束: ${skill.constraints.join("、")}`
  ].join("\n");

  const normalizedTask = {
    skillId: skill.skillId,
    targetImage: project.targetImage,
    materials: project.materials.map((material) => ({
      id: material.id,
      tag: material.tag,
      tags: material.tags,
      filePath: material.filePath
    })),
    regions: project.regions,
    connections: project.connections,
    notes: project.notes
  };

  const userPrompt = [
    "请在保持构图、透视和背景的前提下，严格按以下结构化任务编辑图片：",
    JSON.stringify(normalizedTask, null, 2),
    "输出一张适合电商展示的成品图。"
  ].join("\n");

  return {
    systemPrompt,
    userPrompt,
    normalizedTaskJson: JSON.stringify(normalizedTask, null, 2)
  };
};

export const createStructuredTask = (project: WorkbenchProject, prompt: PromptBundle): StructuredTask => {
  if (!project.targetImage) {
    throw new Error("目标图缺失。");
  }

  return {
    taskId: uuidv4(),
    projectId: project.projectId,
    skillId: project.skillId,
    targetImage: project.targetImage,
    materials: project.materials,
    regions: project.regions,
    connections: project.connections,
    notes: project.notes,
    prompt
  };
};
