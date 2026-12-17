import { useState } from "react";
import type { NavigateFunction } from "react-router-dom";
import { demoLogin } from "../../../lib/demoLogin";
import { authErrorMessage } from "../../../services/api/authErrors";
import "../../../styles/components/demo-login-modal.css";
import { DemoLoginModal } from "../../../components/DemoLoginModal";

// Demo only: this file exists on multiple-login-demo and public-main, never on the four production branches
// (docs/automated-tasks/sync-commit-to-production-branches.md, 3a). Login.tsx calls it and shows what it returns.
interface DemoLoginContext {
  t: (key: string) => string;
  navigate: NavigateFunction;
  setError: (value: string | null) => void;
  isLoading: boolean;
}

export function useDemoLogin({
  t,
  navigate,
  setError,
  isLoading,
}: DemoLoginContext) {
  const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  const handleDemoLogin = async (email: string) => {
    setIsDemoLoading(true);
    setError(null);

    try {
      // Use demo login function to bypass normal flow
      const result = await demoLogin(email);

      // Check if email is verified (should be true for demo users)
      if (!result.user.user_metadata?.email_verified && result.user.email) {
        navigate("/verification-pending", {
          state: {
            email: result.user.email,
            fromLogin: true,
          },
        });
        return;
      }

      // For demo users, bypass 2FA even if they're recruiter/admin
      // Since demo users don't have phone numbers, we skip 2FA
      // and directly navigate to dashboard
      setIsDemoModalOpen(false);
      navigate("/dashboard");
    } catch (error) {
      setError(authErrorMessage(error, t, "demoLogin.error.failed"));
      setIsDemoLoading(false);
    }
  };

  const handleSelectDemoUser = (user: { email: string }) => {
    handleDemoLogin(user.email);
  };

  const demoLoginSection = (
    <div className="demo-login-section">
      <button
        type="button"
        className="button button-outline demo-login-button"
        onClick={() => setIsDemoModalOpen(true)}
        disabled={isLoading || isDemoLoading}
      >
        {t("demoLogin.startDemo")}
      </button>
    </div>
  );

  const demoLoginModal = (
    <>
      {/* Demo Login Modal */}
      <DemoLoginModal
        isOpen={isDemoModalOpen}
        onClose={() => setIsDemoModalOpen(false)}
        onSelectUser={handleSelectDemoUser}
        isLoading={isDemoLoading}
      />
    </>
  );

  return { demoLoginSection, demoLoginModal };
}
