import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";
import type { ImageAsset, MaterialRecord } from "../../types/entities";
import { appEnv } from "../../utils/env";
import { ensureDirSync, sanitizeFileName } from "../../utils/fs";

const dataRoot = appEnv.appDataDir;
const materialsDir = path.join(dataRoot, "materials");
const projectsDir = path.join(dataRoot, "projects");
const outputsDir = path.join(dataRoot, "outputs");

ensureDirSync(materialsDir);
ensureDirSync(projectsDir);
ensureDirSync(outputsDir);

const probeImage = async (filePath: string): Promise<{ width: number; height: number }> => {
  const metadata = await sharp(filePath).metadata();
  return {
    width: metadata.width ?? 0,
    height: metadata.height ?? 0
  };
};

export const saveBase64Image = async (
  base64: string,
  fileName: string,
  kind: "target" | "material" | "output"
): Promise<ImageAsset> => {
  const id = uuidv4();
  const ext = path.extname(fileName) || ".png";
  const safeName = sanitizeFileName(path.basename(fileName, ext));
  const relativeDir = kind === "target" ? projectsDir : kind === "material" ? materialsDir : outputsDir;
  ensureDirSync(relativeDir);
  const filePath = path.join(relativeDir, `${safeName}-${id}${ext}`);
  const normalized = base64.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
  fs.writeFileSync(filePath, Buffer.from(normalized, "base64"));
  const { width, height } = await probeImage(filePath);
  return {
    id,
    name: `${safeName}${ext}`,
    filePath,
    width,
    height
  };
};

export const materialFromAsset = (asset: ImageAsset, tag: MaterialRecord["tag"], source: MaterialRecord["source"]): MaterialRecord => ({
  ...asset,
  tag,
  tags: [],
  source,
  favorite: false,
  usedCount: 0,
  createdAt: new Date().toISOString()
});

export const copyOutputToExport = (sourceFile: string): string => {
  const exportDir = path.join(dataRoot, "exports");
  ensureDirSync(exportDir);
  const targetFile = path.join(exportDir, `${path.basename(sourceFile)}`);
  fs.copyFileSync(sourceFile, targetFile);
  return targetFile;
};
