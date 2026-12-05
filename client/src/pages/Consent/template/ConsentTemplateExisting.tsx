import { Trash2 } from "lucide-react";
import { formatConsentListDate } from "../consentDates";
import type { useConsentTemplateState } from "./useConsentTemplateState";

export function ConsentTemplateExisting(
  props: Pick<
    ReturnType<typeof useConsentTemplateState>,
    | "t"
    | "language"
    | "loadingTemplates"
    | "existingTemplates"
    | "setTemplateToDelete"
    | "deletingTemplateId"
  >
) {
  const {
    deletingTemplateId,
    existingTemplates,
    loadingTemplates,
    language,
    setTemplateToDelete,
    t,
  } = props;
  return (
    <>
      <div className="card create-consent-card consent-template-existing-card">
        <div className="card-header">
          <div>
            <h2>{t("consent.templates.existingTemplatesTitle")}</h2>
            <p>{t("consent.templates.existingTemplatesDescription")}</p>
          </div>
        </div>
        <div className="card-body">
          {loadingTemplates ? (
            <div className="loading-state">
              {t("consent.templates.loadingTemplates")}
            </div>
          ) : existingTemplates.length === 0 ? (
            <div className="empty-state">
              {t("consent.templates.noTemplatesFound")}
            </div>
          ) : (
            <div className="template-existing-list">
              {existingTemplates.map((template) => (
                <div key={template.id} className="template-existing-item">
                  <div className="template-existing-info">
                    <div className="template-existing-name">
                      {template.templateName}
                    </div>
                    <div className="template-existing-meta">
                      <span>{template.fileName}</span>
                      <span>
                        {t("consent.detail.created")}{" "}
                        {formatConsentListDate(template.createdAt, language)}
                      </span>
                      <span>
                        {t("consent.templates.fieldCount", {
                          count: template.fieldMappings?.length || 0,
                        })}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="button danger button-icon"
                    onClick={() => setTemplateToDelete(template)}
                    disabled={deletingTemplateId === template.id}
                  >
                    <Trash2 size={14} />
                    <span>{t("consent.templates.deleteTemplate")}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
