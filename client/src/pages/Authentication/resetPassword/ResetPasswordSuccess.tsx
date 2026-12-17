import { AppHeader } from "../../../components/AppHeader";
import { Check } from "lucide-react";
import type { useResetPasswordState } from "./useResetPasswordState";
import type { useResetPasswordSubmit } from "./useResetPasswordSubmit";

export function ResetPasswordSuccess(
  props: Pick<
    ReturnType<typeof useResetPasswordState>,
    "t" | "isAuthenticated" | "navigate"
  > &
    Pick<ReturnType<typeof useResetPasswordSubmit>, "headerActions">
) {
  const { headerActions, isAuthenticated, navigate, t } = props;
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
                backgroundColor: "rgba(34, 197, 94, 0.1)",
                color: "#22c55e",
              }}
            >
              <Check />
            </div>

            <h1 className="auth-card-title">{t("reset.successTitle")}</h1>

            <p>{t("reset.successMessage")}</p>

            <button className="button" onClick={() => navigate("/login")}>
              {t("reset.goToLogin")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
