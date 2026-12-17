import { Link } from "react-router-dom";
import type { useSignupState } from "./useSignupState";

export function SignupFooter(
  props: Pick<ReturnType<typeof useSignupState>, "t">
) {
  const { t } = props;
  return (
    <>
      <div className="auth-footer">
        <span>{t("signup.alreadyHaveAccount")}</span>
        <Link to="/login" className="auth-link">
          {t("auth.login")}
        </Link>
      </div>

      <div className="terms-privacy-notice">
        {t("auth.termsPrivacyNotice")}{" "}
        <a
          href="/terms-of-service"
          target="_blank"
          rel="noopener noreferrer"
          className="auth-link"
        >
          {t("auth.termsOfService")}
        </a>{" "}
        {t("common.and")}{" "}
        <a
          href="/privacy-policy"
          target="_blank"
          rel="noopener noreferrer"
          className="auth-link"
        >
          {t("auth.privacyPolicy")}
        </a>
        .
      </div>
    </>
  );
}
