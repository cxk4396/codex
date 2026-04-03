import { Button, message } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import type { ReactElement } from "react";
import type { ImageAsset, MaterialRecord } from "@/types/entities";

interface ImageUploaderProps {
  label: string;
  kind: "target" | "material";
  onSaved: (asset: ImageAsset | MaterialRecord) => Promise<void>;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export const ImageUploader = ({ label, kind, onSaved }: ImageUploaderProps): ReactElement => {
  const inputId = `upload-${label}`;

  const handleChange = async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const base64 = await fileToBase64(file);
      const saved = await window.electronAPI.saveImageFromBase64({
        base64,
        fileName: file.name,
        kind
      });
      await onSaved(saved as ImageAsset | MaterialRecord);
      message.success(`${label}成功`);
    } catch (error) {
      message.error(error instanceof Error ? error.message : "图片导入失败");
    } finally {
      event.target.value = "";
    }
  };

  return (
    <>
      <Button icon={<UploadOutlined />} onClick={() => document.getElementById(inputId)?.click()}>
        {label}
      </Button>
      <input id={inputId} type="file" accept="image/*" hidden onChange={(event) => void handleChange(event)} />
    </>
  );
};
