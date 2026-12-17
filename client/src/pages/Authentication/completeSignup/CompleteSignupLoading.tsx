import { AppHeader } from "../../../components/AppHeader";
import type { useCompleteSignupState } from "./useCompleteSignupState";

export function CompleteSignupLoading(
  props: Pick<ReturnType<typeof useCompleteSignupState>, "headerActions" | "t">
) {
  const { headerActions, t } = props;
  return (
    <>
      <div className="page-container hide-hamburger-menu">
        <AppHeader title="" hideHamburgerMenu={true} actions={headerActions} />
        <div className="centered-container">
          <div className="centered-card">
            <div className="flex items-center justify-center my-6">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            </div>
            <h1 className="auth-card-title">{t("completeSignup.loading")}</h1>
            <p className="text-center">
              {t("completeSignup.verifyingInvitation")}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
