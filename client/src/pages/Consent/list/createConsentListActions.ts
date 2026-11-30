import { ConsentMode } from "../../../services/api/consent";
import type { useConsentListState } from "./useConsentListState";

export function createConsentListActions(
  ctx: ReturnType<typeof useConsentListState>
) {
  const { navigate } = ctx;
  // Event handlers
  const handleCreateConsent = () => {
    navigate("/consent-dashboard/new");
  };

  const handleViewDocument = (id: string, consentMode: ConsentMode) => {
    navigate(`/consent-dashboard/${id}`, {
      state: { consentMode },
    });
  };

  return { handleCreateConsent, handleViewDocument };
}
