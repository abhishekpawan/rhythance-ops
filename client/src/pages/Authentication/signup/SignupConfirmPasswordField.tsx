import { EyeOff, Eye } from "lucide-react";
import type { useSignupState } from "./useSignupState";
import type { useSignupForm } from "./useSignupForm";

export function SignupConfirmPasswordField(
  props: Pick<
    ReturnType<typeof useSignupState>,
    "t" | "showConfirmPassword" | "setShowConfirmPassword"
  > &
    Pick<ReturnType<typeof useSignupForm>, "register" | "errors">
) {
  const { errors, register, setShowConfirmPassword, showConfirmPassword, t } =
    props;
  return (
    <>
      <div className="form-group">
        <label htmlFor="confirmPassword" className="form-label">
          {t("forms.confirmPassword")}
        </label>
        <div className="input-container">
          <input
            id="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            className="form-input"
            {...register("confirmPassword")}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            aria-label={
              showConfirmPassword
                ? t("signup.hidePassword")
                : t("signup.showPassword")
            }
          >
            {showConfirmPassword ? (
              <EyeOff className="icon" size={16} />
            ) : (
              <Eye className="icon" size={16} />
            )}
          </button>
        </div>
        {errors.confirmPassword && (
          <p className="error-message">{errors.confirmPassword.message}</p>
        )}
      </div>
    </>
  );
}
