import { ResetPasswordFormData } from "../resetPasswordSchema";
import { updatePasswordWithResetToken } from "../../../lib/auth";
import { supabase } from "../../../lib/supabaseClient";
import { AuthToolbar } from "../../../components/SignedOutHelp/AuthToolbar";
import { ArrowLeft } from "lucide-react";
import type { useResetPasswordState } from "./useResetPasswordState";

export function useResetPasswordSubmit(
  ctx: ReturnType<typeof useResetPasswordState>
) {
  const { navigate, setError, setIsLoading, setIsSuccess, t } = ctx;
  const onSubmit = async (data: ResetPasswordFormData) => {
    setIsLoading(true);
    setError(null);

    try {
      await updatePasswordWithResetToken(data.password);
      // Sign out the user to ensure they are not logged in after reset
      await supabase.auth.signOut();
      setIsSuccess(true);
      // Redirect after 3 seconds
      setTimeout(() => {
        navigate("/login");
      }, 3000);
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError(t("reset.errors.resetError"));
      }
      setIsLoading(false);
    }
  };

  // the same header buttons in every state: help, language and theme, then the way back
  const headerActions = (
    <>
      <AuthToolbar />
      <button className="button button-icon" onClick={() => navigate("/")}>
        <ArrowLeft className="icon" size={16} />
        <span>{t("reset.backToDashboard")}</span>
      </button>
    </>
  );

  return { onSubmit, headerActions };
}
