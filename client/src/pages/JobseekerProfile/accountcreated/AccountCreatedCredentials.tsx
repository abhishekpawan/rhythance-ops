import { EyeOff, Eye, CheckCircle, Copy } from "lucide-react";
import type { useAccountCreatedState } from "./useAccountCreatedState";
import type { createAccountCreatedHelpers } from "./createAccountCreatedHelpers";

export function AccountCreatedCredentials(
  props: Pick<
    ReturnType<typeof useAccountCreatedState>,
    "activeTab" | "t" | "state" | "passwordVisible" | "copySuccess"
  > &
    Pick<
      ReturnType<typeof createAccountCreatedHelpers>,
      "togglePasswordVisibility" | "handleCopyCredentials"
    >
) {
  const {
    activeTab,
    copySuccess,
    handleCopyCredentials,
    passwordVisible,
    state,
    t,
    togglePasswordVisibility,
  } = props;
  return (
    <>
      {activeTab === "credentials" && (
        <div className="account-details">
          <h2>{t("profileAccountCreated.accountInformation")}</h2>
          <div className="important-note">
            <strong>{t("profileAccountCreated.important")}</strong>{" "}
            {state.accountCreated
              ? t("profileAccountCreated.importantAccountNote")
              : t("profileAccountCreated.importantProfileNote")}
          </div>

          <div className="credentials-box">
            <div className="credential-row">
              <span className="credential-label">
                {t("profileAccountCreated.email")}:
              </span>
              <span className="credential-value">{state.email}</span>
            </div>

            {state.accountCreated && state.password && (
              <div className="credential-row">
                <span className="credential-label">
                  {t("profileAccountCreated.password")}:
                </span>
                <div className="password-container">
                  <span className="credential-value">
                    {passwordVisible ? state.password : "••••••••"}
                  </span>
                  <button
                    className="toggle-password-btn"
                    onClick={togglePasswordVisibility}
                    aria-label={
                      passwordVisible
                        ? t("profileAccountCreated.hidePassword")
                        : t("profileAccountCreated.showPassword")
                    }
                  >
                    {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}

            <button
              className={`button ${copySuccess ? "success" : ""}`}
              onClick={handleCopyCredentials}
            >
              {copySuccess ? (
                <>
                  <CheckCircle size={16} />
                  {t("profileAccountCreated.copied")}
                </>
              ) : (
                <>
                  <Copy size={16} />
                  {t("profileAccountCreated.copyCredentials")}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
