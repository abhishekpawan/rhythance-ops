import "../../styles/variables.css";
import "../../styles/pages/ForgotPassword.css";
import "../../styles/components/form.css";
import "../../styles/components/button.css";
import { useResetPasswordState } from "./resetPassword/useResetPasswordState";
import { useResetPasswordToken } from "./resetPassword/useResetPasswordToken";
import { useResetPasswordForm } from "./resetPassword/useResetPasswordForm";
import { useResetPasswordSubmit } from "./resetPassword/useResetPasswordSubmit";
import { ResetPasswordVerifying } from "./resetPassword/ResetPasswordVerifying";
import { ResetPasswordSuccess } from "./resetPassword/ResetPasswordSuccess";
import { ResetPasswordInvalidLink } from "./resetPassword/ResetPasswordInvalidLink";
import { ResetPasswordForm } from "./resetPassword/ResetPasswordForm";

export function ResetPassword() {
  const r_useResetPasswordState = useResetPasswordState();
  const r_useResetPasswordToken = useResetPasswordToken({
    ...r_useResetPasswordState,
  });
  const r_useResetPasswordForm = useResetPasswordForm({
    ...r_useResetPasswordState,
  });
  const r_useResetPasswordSubmit = useResetPasswordSubmit({
    ...r_useResetPasswordState,
  });
  const view1 = {
    ...r_useResetPasswordState,
    ...r_useResetPasswordToken,
    ...r_useResetPasswordForm,
    ...r_useResetPasswordSubmit,
  };
  const { hasToken, isSuccess, isVerifying } = view1;
  const view = view1;

  if (isVerifying) {
    return <ResetPasswordVerifying {...view} />;
  }

  if (isSuccess) {
    return <ResetPasswordSuccess {...view} />;
  }

  if (!hasToken) {
    return <ResetPasswordInvalidLink {...view} />;
  }

  return <ResetPasswordForm {...view} />;
}
