import consentLogo from "../../../assets/brand/consent.png";
import { LanguageToggle } from "../../../components/LanguageToggle";
import { ThemeToggle } from "../../../components/theme-toggle";
import type { useConsentSigningState } from "./useConsentSigningState";

export function ConsentSigningHeader(
  props: Pick<ReturnType<typeof useConsentSigningState>, "t"> & {
    consentData: NonNullable<
      ReturnType<typeof useConsentSigningState>["consentData"]
    >;
  }
) {
  const { consentData, t } = props;
  return (
    <>
      {/* Header */}
      <header className="ccp-header">
        <div className="ccp-header-content">
          <div className="ccp-logo">
            <img
              src={consentLogo}
              alt={t("app.name")}
              className="ccp-logo-image"
            />
          </div>

          <div className="ccp-header-center">
            <div className="ccp-status-container">
              {/* {getStatusIcon(consentData.status)} */}
              <div className="ccp-status-text">
                <h2 className="ccp-status-title">
                  {t("consent.digitalConsentRequest")}
                </h2>
                <p
                  className={`ccp-status-label ccp-status-${consentData.status}`}
                >
                  {consentData.status === "completed"
                    ? t("consent.consentProvided")
                    : consentData.status === "expired"
                      ? t("consent.expired")
                      : t("consent.pendingConsent")}
                </p>
              </div>
            </div>
          </div>

          <div className="ccp-header-actions">
            <div className="ccp-toggle-container">
              <LanguageToggle />
              <ThemeToggle />
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
