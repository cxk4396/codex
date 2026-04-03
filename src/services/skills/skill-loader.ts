import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import type { SkillDefinition } from "../../types/entities";

const skillSchema = z.object({
  skillId: z.string(),
  name: z.string(),
  version: z.string(),
  category: z.string(),
  materialTags: z.array(z.string()),
  regionTypes: z.array(z.string()),
  supportedActions: z.array(z.string()),
  mappingRules: z.array(
    z.object({
      action: z.string(),
      requiresMaterialTag: z.string(),
      targetRegionType: z.string()
    })
  ),
  constraints: z.array(z.string()),
  outputPolicy: z.object({
    resizeToInput: z.boolean(),
    defaultMode: z.enum(["stretch", "contain", "cover"]),
    defaultFormat: z.enum(["png", "jpg"])
  })
});

export const loadSkills = (): SkillDefinition[] => {
  const skillsDir = path.resolve(process.cwd(), "skills");
  const files = fs.readdirSync(skillsDir).filter((file) => file.endsWith(".json"));
  return files.map((file) => {
    const raw = JSON.parse(fs.readFileSync(path.join(skillsDir, file), "utf8"));
    return skillSchema.parse(raw) as SkillDefinition;
  });
};

export const getSkillById = (skills: SkillDefinition[], skillId: string): SkillDefinition => {
  const skill = skills.find((item) => item.skillId === skillId);
  if (!skill) {
    throw new Error(`未找到 Skill: ${skillId}`);
  }

  return skill;
};
