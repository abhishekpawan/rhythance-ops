import { AppHeader } from "../../../components/AppHeader";
import { AlertCircle } from "lucide-react";
import type { useCompleteSignupState } from "./useCompleteSignupState";

export function CompleteSignupExpired(
  props: Pick<ReturnType<typeof useCompleteSignupState>, "headerActions" | "t">
) {
  const { headerActions, t } = props;
  return (
    <>
      <div className="page-container hide-hamburger-menu">
        <AppHeader title="" hideHamburgerMenu={true} actions={headerActions} />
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
            <h1 className="auth-card-title">
              {t("completeSignup.invalidAccess")}
            </h1>
            <p className="error-message">
              {t("completeSignup.invalidInvitationMessage")}
            </p>
            <p
              className="text-muted"
              style={{ marginTop: 20, textAlign: "center" }}
            >
              {t("completeSignup.contactAdminMessage")}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
