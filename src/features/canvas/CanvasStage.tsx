import { Empty } from "antd";
import { Layer, Line, Rect, Stage, Text } from "react-konva";
import { Fragment, useMemo, type ReactElement } from "react";
import { useWorkbenchStore } from "@/features/workbench/store";

const canvasWidth = 860;
const canvasHeight = 640;

export const CanvasStage = (): ReactElement => {
  const project = useWorkbenchStore((state) => state.project);
  const selectedRegionId = useWorkbenchStore((state) => state.selectedRegionId);
  const selectedMaterialId = useWorkbenchStore((state) => state.selectedMaterialId);
  const selectRegion = useWorkbenchStore((state) => state.selectRegion);
  const selectMaterial = useWorkbenchStore((state) => state.selectMaterial);

  const scale = useMemo(() => {
    if (!project.targetImage) {
      return 1;
    }
    return Math.min(canvasWidth / project.targetImage.width, canvasHeight / project.targetImage.height);
  }, [project.targetImage]);

  const materialPoints = useMemo(
    () =>
      project.materials.reduce<Record<string, { x: number; y: number }>>((accumulator, material, index) => {
        accumulator[material.id] = { x: 30, y: 60 + index * 90 };
        return accumulator;
      }, {}),
    [project.materials]
  );

  const regionCenters = useMemo(
    () =>
      project.regions.reduce<Record<string, { x: number; y: number }>>((accumulator, region) => {
        accumulator[region.id] = {
          x: region.x * scale + (region.width * scale) / 2,
          y: region.y * scale + (region.height * scale) / 2
        };
        return accumulator;
      }, {}),
    [project.regions, scale]
  );

  if (!project.targetImage) {
    return <Empty description="导入被改图后开始标注区域" style={{ marginTop: 120 }} />;
  }

  return (
    <Stage width={canvasWidth} height={canvasHeight}>
      <Layer>
        <Rect width={project.targetImage.width * scale} height={project.targetImage.height * scale} fill="#f7f0e3" cornerRadius={18} />
        {project.regions.map((region) => (
          <Fragment key={region.id}>
            <Rect
              x={region.x * scale}
              y={region.y * scale}
              width={region.width * scale}
              height={region.height * scale}
              fill={region.type === "屏幕区域" ? "rgba(82, 150, 255, 0.25)" : "rgba(255, 143, 77, 0.24)"}
              stroke={selectedRegionId === region.id ? "#b8502d" : "#3d3425"}
              strokeWidth={selectedRegionId === region.id ? 4 : 2}
              onClick={() => selectRegion(region.id)}
            />
            <Text x={region.x * scale + 8} y={region.y * scale + 8} text={region.name} fill="#3d3425" fontSize={16} fontStyle="bold" />
          </Fragment>
        ))}
        {project.materials.map((material) => {
          const point = materialPoints[material.id];
          return (
            <Fragment key={material.id}>
              <Rect
                x={point.x}
                y={point.y}
                width={110}
                height={58}
                fill={selectedMaterialId === material.id ? "#b8502d" : "#efe3cf"}
                cornerRadius={14}
                stroke="#6b5a43"
                onClick={() => selectMaterial(material.id)}
              />
              <Text
                x={point.x + 10}
                y={point.y + 18}
                text={`${material.tag}:${material.name.slice(0, 8)}`}
                fill={selectedMaterialId === material.id ? "#fff7ef" : "#2d2418"}
                fontSize={14}
              />
            </Fragment>
          );
        })}
        {project.connections.map((connection) => {
          const materialPoint = materialPoints[connection.fromMaterialId];
          const regionPoint = regionCenters[connection.toRegionId];
          if (!materialPoint || !regionPoint) {
            return null;
          }
          return (
            <Line
              key={connection.id}
              points={[materialPoint.x + 110, materialPoint.y + 29, regionPoint.x, regionPoint.y]}
              stroke={connection.action === "replace_ui" ? "#2f7de1" : "#d86b29"}
              strokeWidth={3}
              pointerLength={10}
              pointerWidth={10}
            />
          );
        })}
      </Layer>
    </Stage>
  );
};
