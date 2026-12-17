import { Check } from "lucide-react";
import type { useSignupState } from "./useSignupState";
import type { useSignupForm } from "./useSignupForm";

export function SignupEmailField(
  props: Pick<
    ReturnType<typeof useSignupState>,
    "t" | "emailAvailable" | "checkingEmail"
  > &
    Pick<ReturnType<typeof useSignupForm>, "register" | "errors">
) {
  const { checkingEmail, emailAvailable, errors, register, t } = props;
  return (
    <>
      <div className="form-group">
        <label htmlFor="email" className="form-label">
          {t("forms.email")}
        </label>
        <div className="input-container">
          <input
            id="email"
            type="email"
            placeholder={t("forms.emailPlaceholder")}
            className="form-input"
            {...register("email")}
          />
          {emailAvailable === true && (
            <div className="input-icon success-icon">
              <Check size={16} />
            </div>
          )}
        </div>
        {checkingEmail && (
          <p className="availability-message">{t("signup.checkingEmail")}</p>
        )}
        {errors.email && !checkingEmail && (
          <p className="error-message">{errors.email.message}</p>
        )}
      </div>
    </>
  );
}
