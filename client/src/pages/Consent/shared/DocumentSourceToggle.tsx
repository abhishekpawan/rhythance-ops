import { Upload, History } from "lucide-react";

/** "Upload a new file" and "use one made before": the two buttons of the create page and the template page. */
export function DocumentSourceToggle(props: {
  t: (key: string) => string;
  documentSource: string;
  onChooseNew: () => void;
  onChooseExisting: () => void;
}) {
  const { documentSource, onChooseExisting, onChooseNew, t } = props;
  return (
    <div className="document-source-selection">
      <button
        type="button"
        className={`source-toggle-btn ${documentSource === "new" ? "active" : ""}`}
        onClick={onChooseNew}
      >
        <Upload size={16} />
        <span>{t("consent.create.step2.uploadNew")}</span>
      </button>
      <button
        type="button"
        className={`source-toggle-btn ${documentSource === "existing" ? "active" : ""}`}
        onClick={onChooseExisting}
      >
        <History size={16} />
        <span>{t("consent.create.step2.useExisting")}</span>
      </button>
    </div>
  );
}
