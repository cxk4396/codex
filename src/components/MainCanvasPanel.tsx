import { Button, Card, Col, Form, Input, Row, Select, Space, Typography } from "antd";
import { useMemo, useState, type ReactElement } from "react";
import { CanvasStage } from "@/features/canvas/CanvasStage";
import { ImageUploader } from "@/features/common/ImageUploader";
import { useWorkbenchStore } from "@/features/workbench/store";
import type { SkillAction } from "@/types/entities";

const regionTypeOptions = ["主体区域", "屏幕区域", "标题区域", "说明区域"] as const;

export const MainCanvasPanel = (): ReactElement => {
  const project = useWorkbenchStore((state) => state.project);
  const setTargetImage = useWorkbenchStore((state) => state.setTargetImage);
  const addRegion = useWorkbenchStore((state) => state.addRegion);
  const selectedRegionId = useWorkbenchStore((state) => state.selectedRegionId);
  const selectRegion = useWorkbenchStore((state) => state.selectRegion);
  const removeRegion = useWorkbenchStore((state) => state.removeRegion);
  const setNotes = useWorkbenchStore((state) => state.setNotes);
  const runGeneration = useWorkbenchStore((state) => state.runGeneration);
  const [form] = Form.useForm();
  const [notesText, setNotesText] = useState(project.notes.join("\n"));

  const selectedRegion = useMemo(
    () => project.regions.find((region) => region.id === selectedRegionId),
    [project.regions, selectedRegionId]
  );

  return (
    <div className="pane-card">
      <div className="pane-scroll">
        <Typography.Title level={4} className="section-title">
          主画板
        </Typography.Title>
        <div className="canvas-toolbar">
          <ImageUploader label="导入被改图" kind="target" onSaved={(image) => setTargetImage(image as never)} />
          <Button type="primary" onClick={() => void runGeneration()}>
            一键生成
          </Button>
          <Button danger disabled={!selectedRegion} onClick={() => selectedRegion && void removeRegion(selectedRegion.id)}>
            删除选中区域
          </Button>
        </div>
        <Row gutter={16}>
          <Col span={16}>
            <div className="canvas-wrapper">
              <div className="canvas-meta">
                <span>Skill: {project.skillId}</span>
                <span>{project.targetImage ? `${project.targetImage.width} x ${project.targetImage.height}` : "请先导入被改图"}</span>
              </div>
              <CanvasStage />
            </div>
          </Col>
          <Col span={8}>
            <Space direction="vertical" style={{ width: "100%" }} size="middle">
              <Card size="small" title="创建区域">
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={(values: { name: string; type: (typeof regionTypeOptions)[number]; x: number; y: number; width: number; height: number }) => {
                    const actionTags: SkillAction[] = values.type === "屏幕区域" ? ["replace_ui"] : ["replace_product"];
                    void addRegion({ ...values, shape: "rect", actionTags });
                    form.resetFields();
                  }}
                >
                  <Form.Item name="name" label="区域名" rules={[{ required: true, message: "请输入区域名" }]}>
                    <Input placeholder="例如：主体区域" />
                  </Form.Item>
                  <Form.Item name="type" label="区域类型" rules={[{ required: true, message: "请选择区域类型" }]}>
                    <Select options={regionTypeOptions.map((item) => ({ value: item, label: item }))} />
                  </Form.Item>
                  <Form.Item name="x" label="X" rules={[{ required: true, message: "请输入 X" }]}>
                    <Input type="number" />
                  </Form.Item>
                  <Form.Item name="y" label="Y" rules={[{ required: true, message: "请输入 Y" }]}>
                    <Input type="number" />
                  </Form.Item>
                  <Form.Item name="width" label="宽度" rules={[{ required: true, message: "请输入宽度" }]}>
                    <Input type="number" />
                  </Form.Item>
                  <Form.Item name="height" label="高度" rules={[{ required: true, message: "请输入高度" }]}>
                    <Input type="number" />
                  </Form.Item>
                  <Button htmlType="submit" type="dashed" block>
                    添加结构化区域
                  </Button>
                </Form>
              </Card>
              <Card size="small" title="备注">
                <Input.TextArea
                  rows={6}
                  value={notesText}
                  placeholder="每行一条备注，例如：改成10inch"
                  onChange={(event) => setNotesText(event.target.value)}
                  onBlur={() => void setNotes(notesText)}
                />
              </Card>
              <Card size="small" title="选中区域">
                {selectedRegion ? (
                  <div className="property-grid">
                    <Typography.Text strong>{selectedRegion.name}</Typography.Text>
                    <Typography.Text type="secondary">{selectedRegion.type}</Typography.Text>
                    <Typography.Text>
                      {Math.round(selectedRegion.x)}, {Math.round(selectedRegion.y)}, {Math.round(selectedRegion.width)} x{" "}
                      {Math.round(selectedRegion.height)}
                    </Typography.Text>
                    <Button onClick={() => selectRegion(undefined)}>取消选中</Button>
                  </div>
                ) : (
                  <Typography.Text type="secondary">点击画板中的区域即可查看。</Typography.Text>
                )}
              </Card>
            </Space>
          </Col>
        </Row>
      </div>
    </div>
  );
};
