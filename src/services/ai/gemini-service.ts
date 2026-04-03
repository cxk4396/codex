import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { appEnv } from "../../utils/env";
import { ensureDirSync } from "../../utils/fs";
import type { StructuredTask } from "../../types/entities";

interface GeminiInlineDataPart {
  inlineData?: {
    mimeType?: string;
    data?: string;
  };
}

interface GeminiTextPart {
  text?: string;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<GeminiInlineDataPart & GeminiTextPart>;
    };
  }>;
  error?: {
    message?: string;
  };
}

const createMockImage = async (task: StructuredTask, outputFile: string): Promise<void> => {
  const target = sharp(task.targetImage.filePath);
  const base = await target
    .composite(
      task.regions.map((region, index) => ({
        input: {
          create: {
            width: Math.max(1, Math.round(region.width)),
            height: Math.max(1, Math.round(region.height)),
            channels: 4,
            background:
              index === 0 ? { r: 255, g: 178, b: 102, alpha: 0.45 } : { r: 102, g: 178, b: 255, alpha: 0.45 }
          }
        },
        left: Math.round(region.x),
        top: Math.round(region.y)
      }))
    )
    .png()
    .toBuffer();

  await sharp(base)
    .composite([
      {
        input: Buffer.from(`<svg width="${task.targetImage.width}" height="${task.targetImage.height}">
          <style>
            .title { fill: white; font-size: 28px; font-family: Arial; font-weight: bold; }
            .body { fill: white; font-size: 18px; font-family: Arial; }
          </style>
          <rect x="24" y="24" width="560" height="120" rx="18" fill="rgba(0,0,0,0.55)" />
          <text x="48" y="70" class="title">MOCK AI OUTPUT</text>
          <text x="48" y="102" class="body">${task.notes.join(" / ").slice(0, 80)}</text>
        </svg>`)
      }
    ])
    .png()
    .toFile(outputFile);
};

const extractImagePart = (result: GeminiResponse): string | null => {
  const parts = result.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find((item) => item.inlineData?.data);
  return imagePart?.inlineData?.data ?? null;
};

const extractTextPart = (result: GeminiResponse): string | null => {
  const parts = result.candidates?.[0]?.content?.parts ?? [];
  const textPart = parts.find((item) => typeof item.text === "string" && item.text.trim().length > 0);
  return textPart?.text?.trim() ?? null;
};

export const generateImageWithGemini = async (task: StructuredTask): Promise<string> => {
  const outputDir = path.join(appEnv.appDataDir, "outputs");
  ensureDirSync(outputDir);
  const outputFile = path.join(outputDir, `${task.taskId}.png`);

  if (!appEnv.geminiApiKey || appEnv.mockAi) {
    await createMockImage(task, outputFile);
    return outputFile;
  }

  const uploadedBase = fs.readFileSync(task.targetImage.filePath).toString("base64");
  const url = `${appEnv.geminiApiBaseUrl}/v1beta/models/${appEnv.geminiModel}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": appEnv.geminiApiKey
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: task.prompt.systemPrompt }]
      },
      contents: [
        {
          role: "user",
          parts: [
            { text: task.prompt.userPrompt },
            {
              inlineData: {
                mimeType: "image/png",
                data: uploadedBase
              }
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.1,
        topP: 1
      }
    })
  });

  const result = (await response.json()) as GeminiResponse;

  if (!response.ok) {
    throw new Error(result.error?.message || `Gemini 请求失败: ${response.status}`);
  }

  const imageData = extractImagePart(result);
  if (imageData) {
    fs.writeFileSync(outputFile, Buffer.from(imageData, "base64"));
    return outputFile;
  }

  const text = extractTextPart(result);
  if (text) {
    throw new Error(`Gemini 未返回图片，只返回了文本: ${text}`);
  }

  throw new Error("Gemini 未返回可用内容。");
};
