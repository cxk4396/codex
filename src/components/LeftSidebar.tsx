import { Button, Card, Divider, Empty, Input, List, Select, Space, Tag, Typography } from "antd";
import { useMemo, useState, type ReactElement } from "react";
import { InboxOutlined, LinkOutlined } from "@ant-design/icons";
import { BrowserPanel } from "@/features/browser/BrowserPanel";
import { ImageUploader } from "@/features/common/ImageUploader";
import { useWorkbenchStore } from "@/features/workbench/store";

const materialTagOptions = ["产品", "UI", "配件", "安装后效果图", "尺寸图", "文案", "未分类"] as const;

export const LeftSidebar = (): ReactElement => {
  const materials = useWorkbenchStore((state) => state.materials);
  const selectedMaterialId = useWorkbenchStore((state) => state.selectedMaterialId);
  const selectMaterial = useWorkbenchStore((state) => state.selectMaterial);
  const addMaterial = useWorkbenchStore((state) => state.addMaterial);
  const updateMaterial = useWorkbenchStore((state) => state.updateMaterial);
  const connectSelected = useWorkbenchStore((state) => state.connectSelected);
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () =>
      materials.filter((material) =>
        [material.name, material.tag, ...material.tags].join(" ").toLowerCase().includes(search.toLowerCase())
      ),
    [materials, search]
  );

  return (
    <div className="pane-card">
      <div className="pane-scroll">
        <Typography.Title level={4} className="section-title">
          素材区
        </Typography.Title>
        <Typography.Paragraph className="subtle-text">
          导入产品图和 UI 图，给它们打标签，再与画板区域建立结构化连线。
        </Typography.Paragraph>
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <Card size="small" title="内置浏览器">
            <BrowserPanel />
          </Card>
          <Card size="small" title="导入素材" extra={<InboxOutlined />}>
            <ImageUploader label="上传素材" kind="material" onSaved={(image) => addMaterial(image as never)} />
          </Card>
          <Card size="small" title="素材库">
            <Input.Search placeholder="搜索素材 / 标签" value={search} onChange={(event) => setSearch(event.target.value)} />
            <Divider />
            <Button icon={<LinkOutlined />} block onClick={() => void connectSelected()}>
              将已选素材连接到已选区域
            </Button>
            <Divider />
            {filtered.length === 0 ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="还没有素材" />
            ) : (
              <List
                dataSource={filtered}
                renderItem={(material) => (
                  <List.Item>
                    <Card
                      hoverable
                      size="small"
                      className="material-card"
                      style={{
                        width: "100%",
                        borderColor: selectedMaterialId === material.id ? "#b8502d" : undefined
                      }}
                      onClick={() => selectMaterial(material.id)}
                    >
                      <img src={`file://${material.filePath}`} alt={material.name} className="material-thumb" />
                      <Typography.Text strong>{material.name}</Typography.Text>
                      <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                        <Select
                          size="small"
                          value={material.tag}
                          options={materialTagOptions.map((tag) => ({ value: tag, label: tag }))}
                          onChange={(value) => void updateMaterial(material.id, { tag: value })}
                        />
                        <Input
                          size="small"
                          placeholder="自定义标签，逗号分隔"
                          value={material.tags.join(",")}
                          onChange={(event) =>
                            void updateMaterial(material.id, {
                              tags: event.target.value
                                .split(",")
                                .map((item) => item.trim())
                                .filter(Boolean)
                            })
                          }
                        />
                        <Space wrap>
                          <Tag color={material.tag === "UI" ? "blue" : "orange"}>{material.tag}</Tag>
                          {material.tags.map((tag) => (
                            <Tag key={tag}>{tag}</Tag>
                          ))}
                        </Space>
                      </div>
                    </Card>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Space>
      </div>
    </div>
  );
};
