import fs from "node:fs";
import path from "node:path";

export const ensureDirSync = (dirPath: string): void => {
  fs.mkdirSync(dirPath, { recursive: true });
};

const invalidChars = new Set(["<", ">", ":", "\"", "/", "\\", "|", "?", "*"]);

export const sanitizeFileName = (fileName: string): string =>
  Array.from(fileName)
    .map((char) => {
      const code = char.charCodeAt(0);
      if (invalidChars.has(char) || code < 32) {
        return "_";
      }
      return char;
    })
    .join("");

export const resolveAppPath = (...parts: string[]): string => path.resolve(...parts);
