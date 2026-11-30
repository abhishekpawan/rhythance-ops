import { FileText } from "lucide-react";
import type { useOnboardingConsentState } from "./useOnboardingConsentState";
import type { createOnboardingConsentFormat } from "./createOnboardingConsentFormat";

export function OnboardingDocumentInfo(
  props: Pick<ReturnType<typeof useOnboardingConsentState>, "t" | "user"> & {
    consentData: NonNullable<
      ReturnType<typeof useOnboardingConsentState>["consentData"]
    >;
  } & Pick<ReturnType<typeof createOnboardingConsentFormat>, "formatDate">
) {
  const { consentData, formatDate, t, user } = props;
  return (
    <>
      {/* Document Info */}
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
            <span className="ccp-info-value">
              {((user?.user_metadata as Record<string, unknown>)
                ?.name as string) ||
                user?.email ||
                ""}
            </span>
          </div>
          <div className="ccp-info-item">
            <span className="ccp-info-label">{t("forms.email")}:</span>
            <span className="ccp-info-value">{user?.email || ""}</span>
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
