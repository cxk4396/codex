# AI作图工作台

桌面端 AI 电商作图工作台，当前版本聚焦 MVP 闭环：

- 导入被改图与素材
- 给素材打标签
- 创建主体区域和屏幕区域
- 建立素材到区域的结构化连线
- 输入备注并发起生成
- 展示输入校验、Prompt、任务进度和输出结果

## 技术栈

- Electron
- React
- TypeScript
- Zustand
- Ant Design
- Konva
- Zod
- Sharp
- 本地 JSON 持久化

## 开发

```bash
npm install
npm run dev
```

## 校验

```bash
npm run verify
```

## 构建

```bash
npm run build
```

## 打包

```bash
npm run package
```

## 环境变量

参考 [`.env.example`](/e:/新桌面/新建文件夹%20(9)/.env.example)：

- `AI_API_KEY`: OpenAI 兼容接口 Key，默认留空
- `AI_API_BASE_URL`: `https://api.timebackward.com/v1`
- `AI_API_MODEL`: `gpt-5.4-mini`
- `GEMINI_API_BASE_URL`: `https://api.timebackward.com`
- `GEMINI_API_KEY`: Gemini Key，默认留空
- `GEMINI_MODEL`: `gemini-3.1-flash-image-preview`
- `APP_DATA_DIR`: 本地数据目录
- `MOCK_AI`: `true` 时使用本地 mock 出图
- `WS_PORT`: 本地任务事件端口

## GitHub Actions

仓库已内置工作流 [build.yml](/e:/新桌面/新建文件夹%20(9)/.github/workflows/build.yml)：

- `push` / `pull_request` 时自动执行 `npm run verify`
- 推送 `v*` 标签时自动构建 Windows NSIS 安装包
- 构建产物会上传到 Actions artifacts
- 标签发布时会自动创建 GitHub Release 并上传安装包

建议在 GitHub Secrets 中配置：

- `AI_API_KEY`
- `GEMINI_API_KEY`

如果暂时不填，也可以先跑构建；当前工作流默认 `MOCK_AI=true`，不会因 Key 为空而阻塞打包。

## 当前状态

已完成：

- 三栏工作台界面
- Skill 配置读取
- 项目结构化校验
- Prompt 生成封装
- Gemini 原生格式调用封装
- Mock 图像生成
- 输出尺寸后处理
- 本地持久化
- 任务进度与结果展示

待继续增强：

- 更真实的浏览器素材采集
- 批量任务
- 更丰富的素材库筛选
- 更细的画板交互与拖拽编辑
- 自动更新发布链路
