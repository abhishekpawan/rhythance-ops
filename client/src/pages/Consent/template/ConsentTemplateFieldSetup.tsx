import { Plus, Trash2 } from "lucide-react";
import type { useConsentTemplateState } from "./useConsentTemplateState";
import type { createConsentTemplateMapper } from "./createConsentTemplateMapper";

export function ConsentTemplateFieldSetup(
  props: Pick<
    ReturnType<typeof useConsentTemplateState>,
    "t" | "fields" | "activeFieldId" | "setActiveFieldId"
  > &
    Pick<
      ReturnType<typeof createConsentTemplateMapper>,
      "addField" | "updateField" | "removeField"
    >
) {
  const {
    activeFieldId,
    addField,
    fields,
    removeField,
    setActiveFieldId,
    t,
    updateField,
  } = props;
  return (
    <>
      <div className="form-section document-form-section">
        <label className="form-label">
          <Plus size={16} />
          <span>{t("consent.templates.fieldSetup")}</span>
        </label>
        <div className="consent-template-field-actions">
          <button
            type="button"
            className="button secondary"
            onClick={() => addField("consentedName")}
          >
            {t("consent.templates.addNameField")}
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => addField("consentDate")}
          >
            {t("consent.templates.addDateField")}
          </button>
        </div>
        <div className="template-field-grid">
          {fields.length === 0 ? (
            <div className="empty-state">
              {t("consent.templates.noFieldsMapped")}
            </div>
          ) : (
            fields.map((field) => {
              const isPlaced =
                field.page !== undefined &&
                field.xPct !== undefined &&
                field.yPct !== undefined;
              const isActive = activeFieldId === field.id;
              return (
                <div
                  key={field.id}
                  className={`template-field-card ${isActive ? "active" : ""}`}
                >
                  <button
                    type="button"
                    className="template-field-select"
                    onClick={() => setActiveFieldId(field.id)}
                  >
                    <span className="template-field-title">{field.label}</span>
                    <span className="template-field-status">
                      {isPlaced
                        ? t("consent.create.step2.placedOnPage", {
                            page: field.page ?? 1,
                          })
                        : t("consent.create.step2.clickToPlace")}
                    </span>
                  </button>
                  <div className="template-field-preview-input">
                    <label htmlFor={`field-preview-${field.id}`}>
                      {t("consent.templates.sampleValue")}
                    </label>
                    <input
                      id={`field-preview-${field.id}`}
                      type="text"
                      value={field.previewValue}
                      onChange={(e) =>
                        updateField(field.id, {
                          previewValue: e.target.value,
                        })
                      }
                      placeholder={t(
                        "consent.templates.sampleValuePlaceholder"
                      )}
                    />
                  </div>
                  <div className="template-field-size">
                    <label htmlFor={`field-size-${field.id}`}>
                      {t("consent.create.step2.fontSizeLabel")}
                    </label>
                    <input
                      id={`field-size-${field.id}`}
                      type="number"
                      min={6}
                      max={72}
                      value={field.size}
                      onChange={(e) =>
                        updateField(field.id, {
                          size: Math.max(
                            6,
                            Math.min(72, Number(e.target.value || 14))
                          ),
                        })
                      }
                    />
                    <button
                      type="button"
                      className="consent-template-delete-field"
                      onClick={() => removeField(field.id)}
                      title={t("consent.templates.removeField")}
                      aria-label={t("consent.templates.removeField")}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
