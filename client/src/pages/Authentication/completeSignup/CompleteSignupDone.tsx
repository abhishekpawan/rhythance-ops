import { AppHeader } from "../../../components/AppHeader";
import { CheckCircle } from "lucide-react";
import type { useCompleteSignupState } from "./useCompleteSignupState";

export function CompleteSignupDone(
  props: Pick<
    ReturnType<typeof useCompleteSignupState>,
    "headerActions" | "t" | "message" | "navigate"
  >
) {
  const { headerActions, message, navigate, t } = props;
  return (
    <>
      <div className="page-container hide-hamburger-menu">
        <AppHeader title="" hideHamburgerMenu={true} actions={headerActions} />
        <div className="centered-container">
          <div className="centered-card">
            <div
              className="icon-circle"
              style={{
                backgroundColor: "rgba(34, 197, 94, 0.1)",
                color: "#22c55e",
              }}
            >
              <CheckCircle />
            </div>
            <h1 className="auth-card-title">
              {t("completeSignup.accountCompletedTitle")}
            </h1>
            <p className="text-center">{message}</p>
            <p
              className="text-muted"
              style={{ marginTop: 12, textAlign: "center" }}
            >
              {t("completeSignup.loginNowMessage")}
            </p>
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                marginTop: 16,
              }}
            >
              <button className="button" onClick={() => navigate("/login")}>
                {t("buttons.goToLogin")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
