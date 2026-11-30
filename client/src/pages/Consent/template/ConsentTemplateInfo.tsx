import { FileText } from "lucide-react";
import type { useConsentTemplateState } from "./useConsentTemplateState";

export function ConsentTemplateInfo(
  props: Pick<
    ReturnType<typeof useConsentTemplateState>,
    | "t"
    | "templateName"
    | "setTemplateName"
    | "templateDescription"
    | "setTemplateDescription"
  >
) {
  const {
    setTemplateDescription,
    setTemplateName,
    t,
    templateDescription,
    templateName,
  } = props;
  return (
    <>
      <div className="form-section document-form-section">
        <label className="form-label">
          <FileText size={16} />
          <span>{t("consent.templates.templateInfo")}</span>
        </label>
        <div className="consent-template-form-grid">
          <label className="consent-template-input-group">
            <span>{t("consent.templates.templateName")}</span>
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder={t("consent.templates.templateNamePlaceholder")}
            />
          </label>
          <label className="consent-template-input-group">
            <span>{t("consent.templates.templateDescription")}</span>
            <textarea
              rows={3}
              value={templateDescription}
              onChange={(e) => setTemplateDescription(e.target.value)}
              placeholder={t(
                "consent.templates.templateDescriptionPlaceholder"
              )}
            />
          </label>
        </div>
      </div>
    </>
  );
}
