import { AlertCircle } from "lucide-react";
import type { useConsentSigningState } from "./useConsentSigningState";

export function ConsentExpired(
  props: Pick<ReturnType<typeof useConsentSigningState>, "t">
) {
  const { t } = props;
  return (
    <>
      <div className="ccp-expired-section">
        <div className="ccp-expired-header">
          <AlertCircle className="ccp-expired-icon" size={48} />
          <h3 className="ccp-expired-title">{t("consent.requestExpired")}</h3>
        </div>
        <p className="ccp-expired-text">{t("consent.requestExpiredDesc")}</p>
      </div>
    </>
  );
}
