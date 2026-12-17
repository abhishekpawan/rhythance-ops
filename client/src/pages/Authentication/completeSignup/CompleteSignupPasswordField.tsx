import { EyeOff, Eye } from "lucide-react";
import type { useCompleteSignupState } from "./useCompleteSignupState";
import type { useCompleteSignupForm } from "./useCompleteSignupForm";

export function CompleteSignupPasswordField(
  props: Pick<
    ReturnType<typeof useCompleteSignupState>,
    "t" | "showPassword" | "setShowPassword"
  > &
    Pick<ReturnType<typeof useCompleteSignupForm>, "register" | "errors">
) {
  const { errors, register, setShowPassword, showPassword, t } = props;
  return (
    <>
      <div className="form-group">
        <label htmlFor="password" className="form-label">
          {t("completeSignup.setPassword")} *
        </label>
        <div className="input-container">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            className="form-input"
            placeholder={t("completeSignup.enterStrongPassword")}
            {...register("password")}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={
              showPassword
                ? t("completeSignup.hidePassword")
                : t("completeSignup.showPassword")
            }
          >
            {showPassword ? (
              <EyeOff className="icon" size={16} />
            ) : (
              <Eye className="icon" size={16} />
            )}
          </button>
        </div>
        {errors.password && (
          <p className="error-message">{errors.password.message}</p>
        )}
      </div>
    </>
  );
}
