import { AppHeader } from "../../../components/AppHeader";
import type { useResetPasswordState } from "./useResetPasswordState";
import type { useResetPasswordSubmit } from "./useResetPasswordSubmit";

export function ResetPasswordVerifying(
  props: Pick<
    ReturnType<typeof useResetPasswordState>,
    "t" | "isAuthenticated"
  > &
    Pick<ReturnType<typeof useResetPasswordSubmit>, "headerActions">
) {
  const { headerActions, isAuthenticated, t } = props;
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
            <div className="flex items-center justify-center my-6">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            </div>

            <h1 className="auth-card-title">{t("reset.verifyingTitle")}</h1>

            <p className="text-center">{t("reset.verifyingMessage")}</p>
          </div>
        </div>
      </div>
    </>
  );
}
