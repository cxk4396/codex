# AGENTS

## 项目目标

构建一个桌面端 AI 电商作图工作台，核心是把素材、区域、连线和备注结构化，再驱动模型生成结果图。

## 当前 MVP 约束

- 默认 Skill 为 `replace_product_ui_v1`
- 单次任务围绕一张被改图进行
- 重点支持产品主体替换与屏幕 UI 替换
- 所有模型调用都应走统一服务层
- 所有任务状态更新都应走任务执行器和统一事件流

## 工程约定

- 前端使用 React + TypeScript
- 桌面层使用 Electron
- 本地存储使用 SQLite
- 图片处理统一走 Sharp
- Skill JSON 放在 `skills/`
- Electron 主进程在 `electron/`
- 业务代码在 `src/`

## 后续改动建议

- 优先补强现有 MVP，不要同时扩太多功能面
- 新增 Skill 时，先补 JSON，再补校验与映射规则
- 任务执行链路改动后，必须跑 `npm run verify`
- 如果改动影响打包，额外执行 `npm run package`
