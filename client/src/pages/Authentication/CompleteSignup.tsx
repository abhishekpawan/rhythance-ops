import "react-phone-number-input/style.css";
import "../../styles/variables.css";
import "../../styles/pages/VerificationPending.css";
import "../../styles/components/form.css";
import "../../styles/components/button.css";
import "../../styles/components/phone-input.css";
import "../../styles/pages/InviteRecruiter.css";
import { AppHeader } from "../../components/AppHeader";
import { useCompleteSignupState } from "./completeSignup/useCompleteSignupState";
import { useCompleteSignupForm } from "./completeSignup/useCompleteSignupForm";
import { useCompleteSignupPhone } from "./completeSignup/useCompleteSignupPhone";
import { useCompleteSignupOtp } from "./completeSignup/useCompleteSignupOtp";
import { useCompleteSignupInvite } from "./completeSignup/useCompleteSignupInvite";
import { useCompleteSignupSubmit } from "./completeSignup/useCompleteSignupSubmit";
import { CompleteSignupLoading } from "./completeSignup/CompleteSignupLoading";
import { CompleteSignupExpired } from "./completeSignup/CompleteSignupExpired";
import { CompleteSignupDone } from "./completeSignup/CompleteSignupDone";
import { CompleteSignupPhoneField } from "./completeSignup/CompleteSignupPhoneField";
import { CompleteSignupPasswordField } from "./completeSignup/CompleteSignupPasswordField";
import { CompleteSignupConfirmField } from "./completeSignup/CompleteSignupConfirmField";
import { CompleteSignupSubmitButton } from "./completeSignup/CompleteSignupSubmitButton";

export function CompleteSignup() {
  const r_useCompleteSignupState = useCompleteSignupState();
  const r_useCompleteSignupForm = useCompleteSignupForm({
    ...r_useCompleteSignupState,
  });
  const r_useCompleteSignupPhone = useCompleteSignupPhone({
    ...r_useCompleteSignupState,
    ...r_useCompleteSignupForm,
  });
  const r_useCompleteSignupOtp = useCompleteSignupOtp({
    ...r_useCompleteSignupState,
    ...r_useCompleteSignupForm,
  });
  const r_useCompleteSignupInvite = useCompleteSignupInvite({
    ...r_useCompleteSignupState,
  });
  const r_useCompleteSignupSubmit = useCompleteSignupSubmit({
    ...r_useCompleteSignupState,
    ...r_useCompleteSignupForm,
  });
  const view1 = {
    ...r_useCompleteSignupState,
    ...r_useCompleteSignupForm,
    ...r_useCompleteSignupPhone,
    ...r_useCompleteSignupOtp,
    ...r_useCompleteSignupInvite,
    ...r_useCompleteSignupSubmit,
  };
  const {
    error,
    handleSubmit,
    headerActions,
    linkExpired,
    loading,
    message,
    onSubmit,
    ready,
    t,
  } = view1;
  const view = view1;

  if (!ready) {
    return <CompleteSignupLoading {...view} />;
  }

  // Show expired link message
  if (linkExpired) {
    return <CompleteSignupExpired {...view} />;
  }

  // Show success message
  if (message) {
    return <CompleteSignupDone {...view} />;
  }

  return (
    <div className="page-container hide-hamburger-menu">
      <AppHeader title="" hideHamburgerMenu={true} actions={headerActions} />
      <div className="centered-container">
        <div className="complete-signup-form">
          <h1 className="auth-card-title">{t("completeSignup.title")}</h1>
          <p className="text-muted text-center" style={{ marginBottom: 24 }}>
            {t("completeSignup.subtitle")}
          </p>

          {error && <div className="error-container">{error}</div>}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className={loading ? "form-loading" : ""}
          >
            <CompleteSignupPhoneField {...view} />

            <CompleteSignupPasswordField {...view} />

            <CompleteSignupConfirmField {...view} />

            <CompleteSignupSubmitButton {...view} />
          </form>

          <p
            className="text-muted"
            style={{ marginTop: 16, textAlign: "center" }}
          >
            * {t("completeSignup.requiredFieldsNote")}
          </p>
        </div>
      </div>
    </div>
  );
}
