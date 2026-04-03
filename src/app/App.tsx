import { Alert, App as AntApp, Layout, Spin } from "antd";
import { useEffect, type ReactElement } from "react";
import { LeftSidebar } from "@/components/LeftSidebar";
import { MainCanvasPanel } from "@/components/MainCanvasPanel";
import { RightSidebar } from "@/components/RightSidebar";
import { useWorkbenchStore } from "@/features/workbench/store";

const { Sider, Content } = Layout;

export const App = (): ReactElement => {
  const bootstrap = useWorkbenchStore((state) => state.bootstrap);
  const ready = useWorkbenchStore((state) => state.ready);
  const error = useWorkbenchStore((state) => state.bootstrapError);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  if (error) {
    return <Alert type="error" message="应用启动失败" description={error} showIcon style={{ margin: 24 }} />;
  }

  if (!ready) {
    return (
      <div className="loading-shell">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <AntApp>
      <Layout className="app-shell">
        <Sider width={320} theme="light" className="sidebar left-sidebar">
          <LeftSidebar />
        </Sider>
        <Content className="content-shell">
          <MainCanvasPanel />
        </Content>
        <Sider width={380} theme="light" className="sidebar right-sidebar">
          <RightSidebar />
        </Sider>
      </Layout>
    </AntApp>
  );
};
