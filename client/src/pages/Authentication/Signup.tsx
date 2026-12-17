import "../../styles/variables.css";
import "../../styles/pages/Signup.css";
import "../../styles/pages/Login.css";
import "../../styles/components/form.css";
import "../../styles/components/button.css";
import "../../styles/components/phone-input.css";
import "react-phone-number-input/style.css";
import { useSignupState } from "./signup/useSignupState";
import { useSignupForm } from "./signup/useSignupForm";
import { useSignupAvailability } from "./signup/useSignupAvailability";
import { useSignupPhoneEffects } from "./signup/useSignupPhoneEffects";
import { useSignupOtp } from "./signup/useSignupOtp";
import { useSignupSubmit } from "./signup/useSignupSubmit";
import { SignupNameField } from "./signup/SignupNameField";
import { SignupEmailField } from "./signup/SignupEmailField";
import { SignupPhoneField } from "./signup/SignupPhoneField";
import { SignupPasswordField } from "./signup/SignupPasswordField";
import { SignupConfirmPasswordField } from "./signup/SignupConfirmPasswordField";
import { SignupSubmitButton } from "./signup/SignupSubmitButton";
import { SignupFooter } from "./signup/SignupFooter";
import { SignupBrandColumn } from "./signup/SignupBrandColumn";
import { SignupPoweredBy } from "./signup/SignupPoweredBy";

export function Signup() {
  const r_useSignupState = useSignupState();
  const r_useSignupForm = useSignupForm({ ...r_useSignupState });
  const r_useSignupAvailability = useSignupAvailability({
    ...r_useSignupState,
    ...r_useSignupForm,
  });
  const r_useSignupPhoneEffects = useSignupPhoneEffects({
    ...r_useSignupState,
    ...r_useSignupForm,
    ...r_useSignupAvailability,
  });
  const r_useSignupOtp = useSignupOtp({
    ...r_useSignupState,
    ...r_useSignupAvailability,
  });
  const r_useSignupSubmit = useSignupSubmit({
    ...r_useSignupState,
    ...r_useSignupAvailability,
  });
  const view1 = {
    ...r_useSignupState,
    ...r_useSignupForm,
    ...r_useSignupAvailability,
    ...r_useSignupPhoneEffects,
    ...r_useSignupOtp,
    ...r_useSignupSubmit,
  };
  const { error, handleSubmit, isLoading, onSubmit, t } = view1;
  const view = view1;

  return (
    <div className="auth-container">
      {/* Signup Form Column */}
      <div className="auth-column">
        <div className="form-container">
          <h1 className="auth-title">{t("auth.signup")}</h1>

          {error && <div className="error-container">{error}</div>}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className={isLoading ? "form-loading" : ""}
          >
            <SignupNameField {...view} />

            <SignupEmailField {...view} />

            <SignupPhoneField {...view} />

            <SignupPasswordField {...view} />

            <SignupConfirmPasswordField {...view} />

            <SignupSubmitButton {...view} />
          </form>

          <SignupFooter {...view} />
        </div>
      </div>

      <SignupBrandColumn {...view} />

      <SignupPoweredBy />
    </div>
  );
}
