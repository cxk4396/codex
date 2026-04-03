import { Button, Input, Space, Typography, message } from "antd";
import { useState, type ReactElement } from "react";
import { useWorkbenchStore } from "@/features/workbench/store";

export const BrowserPanel = (): ReactElement => {
  const addMaterial = useWorkbenchStore((state) => state.addMaterial);
  const websocketUrl = useWorkbenchStore((state) => state.websocketUrl);
  const [url, setUrl] = useState("https://images.unsplash.com/photo-1517142089942-ba376ce32a2e?auto=format&fit=crop&w=800&q=80");

  return (
    <Space direction="vertical" style={{ width: "100%" }}>
      <Typography.Text type="secondary">后端进度推送：{websocketUrl}</Typography.Text>
      <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="输入图片直链后保存到素材库" />
      <Button
        block
        onClick={async () => {
          try {
            const material = await window.electronAPI.fetchBrowserAsset({ url });
            await addMaterial(material);
            message.success("图片已保存到素材库");
          } catch (error) {
            message.error(error instanceof Error ? error.message : "抓取失败");
          }
        }}
      >
        保存当前直链图片到素材库
      </Button>
      <iframe className="browser-frame" src="https://www.bing.com/images" title="内置浏览器占位" />
    </Space>
  );
};
