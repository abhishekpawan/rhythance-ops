import { AllAuthUserListItem } from "../../types/auth";
import { resendInvitationAPI } from "../../services/api/user";
import type { useUsersState } from "./useUsersState";

export function useInviteAgain(ctx: ReturnType<typeof useUsersState>) {
  const { pushStatus, setResendingInvitation, t } = ctx;
  const handleResendInvitation = async (user: AllAuthUserListItem) => {
    try {
      setResendingInvitation(user.id);
      const response = await resendInvitationAPI(user.id);

      // Check if it was an onboarding reminder or regular invitation
      if (
        response.message &&
        response.message.includes("Onboarding reminder sent")
      ) {
        pushStatus(
          t("messages.onboardingReminderSentSuccess", { email: user.email }),
          3000,
          "success"
        );
      } else {
        pushStatus(
          t("messages.invitationResentSuccess", { email: user.email }),
          3000,
          "success"
        );
      }
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : t("messages.invitationResentFailure");
      pushStatus(msg, 6000, "error");
    } finally {
      setResendingInvitation(null);
    }
  };

  return { handleResendInvitation };
}
