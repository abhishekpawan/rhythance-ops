import { AppHeader } from "../../../components/AppHeader";
import { AlertCircle } from "lucide-react";
import type { useResetPasswordState } from "./useResetPasswordState";
import type { useResetPasswordSubmit } from "./useResetPasswordSubmit";

export function ResetPasswordInvalidLink(
  props: Pick<
    ReturnType<typeof useResetPasswordState>,
    "t" | "isAuthenticated" | "error" | "navigate"
  > &
    Pick<ReturnType<typeof useResetPasswordSubmit>, "headerActions">
) {
  const { error, headerActions, isAuthenticated, navigate, t } = props;
  return (
    <>
      <div className="page-container">
        <AppHeader
          title={t("reset.title")}
          actions={headerActions}
          hideHamburgerMenu={!isAuthenticated}
        />
        <div className="centered-container">
          <div className="centered-card">
            <div
              className="icon-circle"
              style={{
                backgroundColor: "rgba(239, 68, 68, 0.1)",
                color: "#ef4444",
              }}
            >
              <AlertCircle />
            </div>

            <h1 className="auth-card-title">{t("reset.invalidLinkTitle")}</h1>

            <p className="error-message">{error}</p>

            <button
              className="button"
              onClick={() => navigate("/forgot-password")}
            >
              {t("reset.requestNewLink")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
