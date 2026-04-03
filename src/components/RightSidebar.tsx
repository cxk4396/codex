import { Button, Card, Empty, List, Progress, Tag, Typography } from "antd";
import { useMemo, type ReactElement } from "react";
import { validateProjectAgainstSkill } from "@/services/skill-engine/skill-engine";
import { useWorkbenchStore } from "@/features/workbench/store";
import type { TaskRecord } from "@/types/entities";

const renderTaskStatus = (task: TaskRecord): "success" | "active" | "exception" => {
  if (task.status === "success") {
    return "success";
  }
  if (task.status === "failed") {
    return "exception";
  }
  return "active";
};

export const RightSidebar = (): ReactElement => {
  const project = useWorkbenchStore((state) => state.project);
  const skills = useWorkbenchStore((state) => state.skills);
  const tasks = useWorkbenchStore((state) => state.tasks);
  const exportOutput = useWorkbenchStore((state) => state.exportOutput);

  const currentSkill = useMemo(
    () => skills.find((skill) => skill.skillId === project.skillId),
    [project.skillId, skills]
  );
  const validation = useMemo(
    () => (currentSkill ? validateProjectAgainstSkill(project, currentSkill) : { valid: false, errors: ["Skill 未加载"] }),
    [currentSkill, project]
  );
  const latestTaskWithPrompt = useMemo(() => tasks.find((task) => task.promptText.trim().length > 0), [tasks]);

  return (
    <div className="pane-card">
      <div className="pane-scroll">
        <Typography.Title level={4} className="section-title">
          任务与结果
        </Typography.Title>
        <Card size="small" title="当前 Skill">
          <Typography.Text strong>{currentSkill?.name ?? project.skillId}</Typography.Text>
          <div style={{ marginTop: 10 }}>
            {currentSkill?.constraints.map((constraint) => (
              <Tag key={constraint}>{constraint}</Tag>
            ))}
          </div>
        </Card>

        <Card size="small" title="输入校验" style={{ marginTop: 12 }}>
          {validation.valid ? (
            <Typography.Text type="success">当前输入已满足该 Skill 的 MVP 要求。</Typography.Text>
          ) : (
            <div className="property-grid">
              {validation.errors.map((error) => (
                <Typography.Text key={error} type="danger">
                  {error}
                </Typography.Text>
              ))}
            </div>
          )}
        </Card>

        <Card size="small" title="结构化动作预览" style={{ marginTop: 12 }}>
          <pre className="json-preview">{JSON.stringify(project, null, 2)}</pre>
        </Card>

        <Card size="small" title="最新 Prompt" style={{ marginTop: 12 }}>
          <div className="prompt-preview">
            {latestTaskWithPrompt?.promptText || "生成后这里会展示最近一次发送给模型的 Prompt。"}
          </div>
        </Card>

        <Card size="small" title="最近输出" style={{ marginTop: 12 }}>
          {project.latestOutputFile ? (
            <div className="property-grid">
              <Typography.Text copyable>{project.latestOutputFile}</Typography.Text>
              <img src={`file://${project.latestOutputFile}`} alt="latest-output" className="material-thumb" />
            </div>
          ) : (
            <Typography.Text type="secondary">还没有生成结果。</Typography.Text>
          )}
        </Card>

        <Card size="small" title="任务队列" style={{ marginTop: 12 }}>
          {tasks.length === 0 ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="还没有任务" />
          ) : (
            <List
              dataSource={tasks}
              renderItem={(task) => (
                <List.Item
                  actions={[
                    <Button key="export" size="small" disabled={!task.outputPath} onClick={() => void exportOutput(task.id)}>
                      导出
                    </Button>
                  ]}
                >
                  <List.Item.Meta
                    title={task.id}
                    description={
                      <div style={{ display: "grid", gap: 8 }}>
                        <Progress percent={task.progress} status={renderTaskStatus(task)} />
                        <Typography.Text>{task.stage}</Typography.Text>
                        {task.errorMessage ? <Typography.Text type="danger">{task.errorMessage}</Typography.Text> : null}
                        {task.outputPath ? <Typography.Text type="secondary">{task.outputPath}</Typography.Text> : null}
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          )}
        </Card>
      </div>
    </div>
  );
};
