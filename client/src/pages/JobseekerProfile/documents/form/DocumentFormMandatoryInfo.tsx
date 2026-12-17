import { AlertCircle, FileText } from "lucide-react";
import type { useDocumentFormState } from "./useDocumentFormState";

export function DocumentFormMandatoryInfo(
  props: Pick<
    ReturnType<typeof useDocumentFormState>,
    "t" | "lightRules" | "requiresWorkPermit"
  >
) {
  const { lightRules, requiresWorkPermit, t } = props;
  return (
    <>
      {/* Mandatory Documents Information */}
      <div className="mandatory-documents-info">
        <div className="mandatory-info-header">
          <AlertCircle size={20} className="info-icon" />
          <h3>{t("profileCreate.documents.mandatoryDocumentsInfo")}</h3>
        </div>
        <div className="mandatory-requirements">
          {!lightRules && (
            <div className="mandatory-requirement">
              <div className="requirement-icon">
                <FileText size={16} />
              </div>
              <div className="requirement-content">
                <strong>
                  {t("profileCreate.documents.documentTypes.sin")}
                </strong>
                <p>{t("profileCreate.documents.sinMandatoryReason")}</p>
              </div>
            </div>
          )}
          <div className="mandatory-requirement">
            <div className="requirement-icon">
              <FileText size={16} />
            </div>
            <div className="requirement-content">
              <strong>
                {lightRules
                  ? t("profileCreate.documents.dlOrPassportMandatoryTitle")
                  : t("profileCreate.documents.documentTypes.government_id")}
              </strong>
              <p>
                {lightRules
                  ? t("profileCreate.documents.dlOrPassportMandatoryReason")
                  : t("profileCreate.documents.governmentIdMandatoryReason")}
              </p>
            </div>
          </div>
          {requiresWorkPermit && (
            <div className="mandatory-requirement">
              <div className="requirement-icon">
                <FileText size={16} />
              </div>
              <div className="requirement-content">
                <strong>
                  {t("profileCreate.documents.documentTypes.work_permit")}
                </strong>
                <p>{t("profileCreate.documents.workPermitMandatoryReason")}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
