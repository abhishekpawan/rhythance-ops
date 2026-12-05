import type { ChangeEventHandler } from "react";
import { Upload } from "lucide-react";

/** The "click to upload a PDF" area; `fileName` is the chosen file's name, if one is chosen. */
export function PdfUploadArea(props: {
  t: (key: string) => string;
  inputId: string;
  fileName: string | undefined;
  onChange: ChangeEventHandler<HTMLInputElement>;
}) {
  const { fileName, inputId, onChange, t } = props;
  return (
    <div className="file-upload-area">
      <input
        type="file"
        id={inputId}
        accept=".pdf"
        onChange={onChange}
        className="file-input"
      />
      <label htmlFor={inputId} className="file-upload-label">
        <Upload size={24} />
        <div className="upload-text">
          <span className="primary-text">
            {fileName ? fileName : t("consent.create.step2.clickToUpload")}
          </span>
          <span className="secondary-text">
            {fileName
              ? t("consent.create.step2.clickToReplace")
              : t("consent.create.step2.pdfOnly")}
          </span>
        </div>
      </label>
    </div>
  );
}
