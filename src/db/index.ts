import fs from "node:fs";
import path from "node:path";
import { appEnv } from "../utils/env";
import { ensureDirSync } from "../utils/fs";
import { schemaStatements } from "./schema";
import type { MaterialRecord, SkillDefinition, TaskRecord, WorkbenchProject } from "../types/entities";

interface DatabaseShape {
  projects: WorkbenchProject[];
  materials: MaterialRecord[];
  tasks: TaskRecord[];
  skills: SkillDefinition[];
}

const dbDir = path.join(appEnv.appDataDir, "db");
ensureDirSync(dbDir);
const dbPath = path.join(dbDir, "workbench.json");

const createEmptyDb = (): DatabaseShape => ({
  projects: [],
  materials: [],
  tasks: [],
  skills: []
});

const ensureDbFile = (): void => {
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify(createEmptyDb(), null, 2), "utf8");
  }
};

const readDb = (): DatabaseShape => {
  ensureDbFile();
  const raw = fs.readFileSync(dbPath, "utf8");
  return (raw ? JSON.parse(raw) : createEmptyDb()) as DatabaseShape;
};

const writeDb = (data: DatabaseShape): void => {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), "utf8");
};

const upsertById = <T extends { id: string }>(items: T[], nextItem: T): T[] => {
  const index = items.findIndex((item) => item.id === nextItem.id);
  if (index === -1) {
    return [...items, nextItem];
  }

  const nextItems = [...items];
  nextItems[index] = nextItem;
  return nextItems;
};

const upsertProjectById = (items: WorkbenchProject[], nextItem: WorkbenchProject): WorkbenchProject[] => {
  const index = items.findIndex((item) => item.projectId === nextItem.projectId);
  if (index === -1) {
    return [...items, nextItem];
  }

  const nextItems = [...items];
  nextItems[index] = nextItem;
  return nextItems;
};

export const upsertProject = (project: WorkbenchProject): void => {
  const data = readDb();
  data.projects = upsertProjectById(data.projects, project);
  writeDb(data);
};

export const getLatestProject = (): WorkbenchProject | null => {
  const data = readDb();
  if (data.projects.length === 0) {
    return null;
  }

  return data.projects[data.projects.length - 1] ?? null;
};

export const upsertMaterial = (material: MaterialRecord): void => {
  const data = readDb();
  data.materials = upsertById(data.materials, material);
  writeDb(data);
};

export const listMaterials = (): MaterialRecord[] => {
  const data = readDb();
  return [...data.materials].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
};

export const saveTask = (task: TaskRecord): void => {
  const data = readDb();
  data.tasks = upsertById(data.tasks, task);
  writeDb(data);
};

export const listTasks = (): TaskRecord[] => {
  const data = readDb();
  return [...data.tasks].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
};

export const persistSkills = (skills: SkillDefinition[]): void => {
  const data = readDb();
  data.skills = skills;
  writeDb(data);
};

export const exportSqliteInitScript = (): void => {
  const sqlFile = path.join(process.cwd(), "scripts", "init-sqlite.sql");
  ensureDirSync(path.dirname(sqlFile));
  const contents = schemaStatements.join(";\n\n") + ";";
  fs.writeFileSync(sqlFile, contents, "utf8");
};
