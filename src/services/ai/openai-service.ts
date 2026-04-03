import OpenAI from "openai";
import { appEnv } from "../../utils/env";
import type { PromptBundle, SkillDefinition, WorkbenchProject } from "../../types/entities";
import { buildPromptBundle } from "../skill-engine/skill-engine";

const client =
  appEnv.aiApiKey && !appEnv.mockAi
    ? new OpenAI({
        apiKey: appEnv.aiApiKey,
        baseURL: appEnv.aiApiBaseUrl
      })
    : null;

export const generatePromptWithGpt = async (project: WorkbenchProject, skill: SkillDefinition): Promise<PromptBundle> => {
  const fallback = buildPromptBundle(project, skill);
  if (!client) {
    return fallback;
  }

  const response = await client.responses.create({
    model: appEnv.aiApiModel,
    input: [
      {
        role: "system",
        content: [{ type: "input_text", text: fallback.systemPrompt }]
      },
      {
        role: "user",
        content: [{ type: "input_text", text: fallback.userPrompt }]
      }
    ]
  });

  const text = response.output_text?.trim();
  if (!text) {
    return fallback;
  }

  return {
    ...fallback,
    userPrompt: text
  };
};
