import { AppHeader } from "../../../components/AppHeader";
import { EyeOff, Eye } from "lucide-react";
import type { useResetPasswordState } from "./useResetPasswordState";
import type { useResetPasswordSubmit } from "./useResetPasswordSubmit";
import type { useResetPasswordForm } from "./useResetPasswordForm";

export function ResetPasswordForm(
  props: Pick<
    ReturnType<typeof useResetPasswordState>,
    | "t"
    | "isAuthenticated"
    | "error"
    | "showPassword"
    | "setShowPassword"
    | "showConfirmPassword"
    | "setShowConfirmPassword"
    | "isLoading"
  > &
    Pick<
      ReturnType<typeof useResetPasswordSubmit>,
      "headerActions" | "onSubmit"
    > &
    Pick<
      ReturnType<typeof useResetPasswordForm>,
      "handleSubmit" | "register" | "errors"
    >
) {
  const {
    error,
    errors,
    handleSubmit,
    headerActions,
    isAuthenticated,
    isLoading,
    onSubmit,
    register,
    setShowConfirmPassword,
    setShowPassword,
    showConfirmPassword,
    showPassword,
    t,
  } = props;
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
            <h1 className="auth-card-title">{t("reset.resetTitle")}</h1>

            <p className="text-muted">{t("reset.instructions")}</p>

            {error && <div className="error-container">{error}</div>}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-4">
              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  {t("reset.newPassword")}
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
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="icon" size={16} />
                    ) : (
                      <Eye className="icon" size={16} />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="error-message">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <button type="submit" className="button" disabled={isLoading}>
                {isLoading ? (
                  <span className="loading-spinner"></span>
                ) : (
                  t("reset.resetButton")
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
