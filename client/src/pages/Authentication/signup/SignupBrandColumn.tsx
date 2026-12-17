import { AuthToolbar } from "../../../components/SignedOutHelp/AuthToolbar";
import loginLogo from "../../../assets/brand/login.png";
import type { useSignupState } from "./useSignupState";

export function SignupBrandColumn(
  props: Pick<ReturnType<typeof useSignupState>, "t" | "brandName">
) {
  const { brandName, t } = props;
  return (
    <>
      {/* Company Branding Column */}
      <div className="auth-column brand">
        <div className="toggle-container">
          <AuthToolbar />
        </div>
        <div className="brand-content">
          <div className="brand-logo">
            <img
              src={loginLogo}
              alt={t("common.godspeedLogo")}
              className="godspeed-logo"
            />
          </div>
          <h2 className="brand-title">
            {brandName} <span className="gradient-text">Operations</span>
          </h2>
          <p className="brand-description">{t("signup.brandDescription")}</p>
        </div>
      </div>
    </>
  );
}
