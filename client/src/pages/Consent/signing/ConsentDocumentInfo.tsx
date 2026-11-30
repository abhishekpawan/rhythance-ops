import { FileText } from "lucide-react";
import type { useConsentSigningState } from "./useConsentSigningState";
import type { createConsentSigningFormat } from "./createConsentSigningFormat";

export function ConsentDocumentInfo(
  props: Pick<ReturnType<typeof useConsentSigningState>, "t"> & {
    consentData: NonNullable<
      ReturnType<typeof useConsentSigningState>["consentData"]
    >;
  } & Pick<ReturnType<typeof createConsentSigningFormat>, "formatDate">
) {
  const { consentData, formatDate, t } = props;
  return (
    <>
      {/* Document Information */}
      <div className="ccp-document-info">
        <div className="ccp-info-header">
          <FileText className="ccp-info-icon" size={20} />
          <h3 className="ccp-info-title">{t("consent.documentDetails")}</h3>
        </div>
        <div className="ccp-info-grid">
          <div className="ccp-info-item">
            <span className="ccp-info-label">{t("consent.documentName")}:</span>
            <span className="ccp-info-value">
              {consentData.document.fileName}
            </span>
          </div>
          <div className="ccp-info-item">
            <span className="ccp-info-label">{t("consent.recipient")}:</span>
            <span className="ccp-info-value">{consentData.entity.name}</span>
          </div>
          <div className="ccp-info-item">
            <span className="ccp-info-label">{t("forms.email")}:</span>
            <span className="ccp-info-value">{consentData.entity.email}</span>
          </div>
          <div className="ccp-info-item">
            <span className="ccp-info-label">{t("consent.created")}:</span>
            <span className="ccp-info-value">
              {formatDate(consentData.document.createdAt)}
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
