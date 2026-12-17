import { EyeOff, Eye } from "lucide-react";
import type { useCompleteSignupState } from "./useCompleteSignupState";
import type { useCompleteSignupForm } from "./useCompleteSignupForm";

export function CompleteSignupConfirmField(
  props: Pick<
    ReturnType<typeof useCompleteSignupState>,
    "t" | "showConfirmPassword" | "setShowConfirmPassword"
  > &
    Pick<ReturnType<typeof useCompleteSignupForm>, "register" | "errors">
) {
  const { errors, register, setShowConfirmPassword, showConfirmPassword, t } =
    props;
  return (
    <>
      <div className="form-group">
        <label htmlFor="confirmPassword" className="form-label">
          {t("completeSignup.confirmPassword")} *
        </label>
        <div className="input-container">
          <input
            id="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            className="form-input"
            placeholder={t("completeSignup.confirmYourPassword")}
            {...register("confirmPassword")}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            aria-label={
              showConfirmPassword
                ? t("completeSignup.hidePassword")
                : t("completeSignup.showPassword")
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
