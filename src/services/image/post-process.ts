import sharp from "sharp";

export const resizeToMatchInput = async (
  sourceFile: string,
  outputFile: string,
  width: number,
  height: number,
  mode: "stretch" | "contain" | "cover"
): Promise<void> => {
  const fitMap: Record<typeof mode, keyof sharp.FitEnum> = {
    stretch: "fill",
    contain: "contain",
    cover: "cover"
  };

  await sharp(sourceFile)
    .resize({
      width,
      height,
      fit: fitMap[mode],
      background: { r: 255, g: 255, b: 255, alpha: 1 }
    })
    .png()
    .toFile(outputFile);
};
