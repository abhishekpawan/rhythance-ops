import { formatCalendarDate } from "../../../utils/dateUtils";
import { renderProfileDetailItem } from "../profileDetailItem";
import type { useAccountCreatedState } from "./useAccountCreatedState";

export function createAccountCreatedHelpers(
  ctx: ReturnType<typeof useAccountCreatedState>
) {
  const {
    language,
    passwordVisible,
    setCopySuccess,
    setPasswordVisible,
    state,
    t,
  } = ctx;
  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  const handleCopyCredentials = () => {
    const credentials = `${t("profileAccountCreated.email")}: ${state.email}${state.password ? `\n${t("profileAccountCreated.password")}: ${state.password}` : ""}`;
    navigator.clipboard
      .writeText(credentials)
      .then(() => {
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      })
      .catch((err) => {
        console.error("Failed to copy credentials:", err);
        alert(t("profileAccountCreated.copyFailed"));
      });
  };

  // Helper function to format date
  const formatDate = (dateString?: string | null) => {
    return formatCalendarDate(
      dateString,
      "short",
      t("profileAccountCreated.na"),
      language
    );
  };

  // Helper function to render detail items
  const renderDetailItem = (
    label: string,
    value?: string | number | boolean | null
  ) =>
    renderProfileDetailItem(label, value, {
      na: t("profileAccountCreated.na"),
      yes: t("profileAccountCreated.yes"),
      no: t("profileAccountCreated.no"),
    });

  // Get name from profile
  const getDisplayName = (): string => {
    const firstName = state.profile.first_name || "";
    const lastName = state.profile.last_name || "";
    return (
      `${firstName} ${lastName}`.trim() ||
      t("profileAccountCreated.unnamedProfile")
    );
  };

  return {
    togglePasswordVisibility,
    handleCopyCredentials,
    formatDate,
    renderDetailItem,
    getDisplayName,
  };
}
