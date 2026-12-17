import { EyeOff, Eye } from "lucide-react";
import type { useSignupState } from "./useSignupState";
import type { useSignupForm } from "./useSignupForm";

export function SignupPasswordField(
  props: Pick<
    ReturnType<typeof useSignupState>,
    "t" | "showPassword" | "setShowPassword"
  > &
    Pick<ReturnType<typeof useSignupForm>, "register" | "errors">
) {
  const { errors, register, setShowPassword, showPassword, t } = props;
  return (
    <>
      <div className="form-group">
        <label htmlFor="password" className="form-label">
          {t("forms.password")}
        </label>
        <div className="input-container">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            className="form-input"
            {...register("password")}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={
              showPassword ? t("signup.hidePassword") : t("signup.showPassword")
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
