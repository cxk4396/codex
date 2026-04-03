import http from "node:http";
import path from "node:path";
import { app, BrowserWindow, ipcMain, shell } from "electron";
import { v4 as uuidv4 } from "uuid";
import { exportSqliteInitScript, getLatestProject, listMaterials, listTasks, persistSkills, upsertMaterial, upsertProject } from "../src/db";
import { copyOutputToExport, materialFromAsset, saveBase64Image } from "../src/services/storage/file-storage";
import { loadSkills } from "../src/services/skills/skill-loader";
import { TaskRunner } from "../src/services/tasks/task-runner";
import { TaskWebSocketHub } from "../src/services/websocket/task-websocket";
import type { ImageAsset, MaterialRecord, WorkbenchProject } from "../src/types/entities";
import type { BrowserAssetPayload, SaveImagePayload, WorkbenchSnapshot } from "../src/types/ipc";
import { appEnv } from "../src/utils/env";
import { ensureDirSync } from "../src/utils/fs";

let mainWindow: BrowserWindow | null = null;

const httpServer = http.createServer();
httpServer.listen(appEnv.wsPort, "127.0.0.1");
const wsHub = new TaskWebSocketHub(httpServer);
const skills = loadSkills();
persistSkills(skills);
exportSqliteInitScript();

const taskRunner = new TaskRunner({
  skills,
  broadcast: (event) => {
    wsHub.broadcast(event);
    mainWindow?.webContents.send("tasks:event", event);
  }
});

const createDefaultProject = (): WorkbenchProject => ({
  projectId: uuidv4(),
  skillId: "replace_product_ui_v1",
  targetImage: null,
  materials: [],
  regions: [],
  connections: [],
  notes: []
});

const createWindow = async (): Promise<void> => {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 980,
    minWidth: 1280,
    minHeight: 800,
    title: "AI 作图工作台",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  if (devServerUrl) {
    await mainWindow.loadURL(devServerUrl);
    mainWindow.webContents.openDevTools({ mode: "detach" });
  } else {
    await mainWindow.loadFile(path.join(process.cwd(), "dist", "index.html"));
  }
};

app.whenReady().then(async () => {
  ensureDirSync(appEnv.appDataDir);
  await createWindow();
  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

ipcMain.handle("app:bootstrap", async (): Promise<WorkbenchSnapshot> => ({
  project: getLatestProject() ?? createDefaultProject(),
  materials: listMaterials(),
  tasks: listTasks(),
  skills,
  websocketUrl: `ws://127.0.0.1:${appEnv.wsPort}`
}));

ipcMain.handle("app:frontend-ready", async () => true);

ipcMain.handle("project:save", async (_event, project: WorkbenchProject) => {
  upsertProject(project);
});

ipcMain.handle("materials:list", async (): Promise<MaterialRecord[]> => listMaterials());

ipcMain.handle("tasks:list", async () => listTasks());

ipcMain.handle("files:save-image", async (_event, payload: SaveImagePayload): Promise<ImageAsset | MaterialRecord> => {
  const asset = await saveBase64Image(payload.base64, payload.fileName, payload.kind);
  if (payload.kind === "material") {
    const material = materialFromAsset(asset, "未分类", "upload");
    upsertMaterial(material);
    return material;
  }

  return asset;
});

ipcMain.handle("tasks:run", async (_event, project: WorkbenchProject) => {
  upsertProject(project);
  return taskRunner.enqueue(project);
});

ipcMain.handle("output:export", async (_event, taskId: string): Promise<string | null> => {
  const task = listTasks().find((item) => item.id === taskId);
  if (!task?.outputPath) {
    return null;
  }

  const exported = copyOutputToExport(task.outputPath);
  await shell.openPath(path.dirname(exported));
  return exported;
});

ipcMain.handle("browser:fetch-asset", async (_event, payload: BrowserAssetPayload): Promise<MaterialRecord> => {
  const response = await fetch(payload.url);
  if (!response.ok) {
    throw new Error(`无法下载图片: ${response.status}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const mime = response.headers.get("content-type") ?? "image/png";
  const ext = mime.includes("jpeg") ? ".jpg" : ".png";
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  const asset = await saveBase64Image(base64, `browser-${uuidv4()}${ext}`, "material");
  const material = materialFromAsset(asset, "未分类", "browser-copy");
  upsertMaterial(material);
  return material;
});
