import { formatCalendarDate } from "../../../utils/dateUtils";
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
  ) => {
    const displayValue =
      value === null || value === undefined || value === ""
        ? t("profileAccountCreated.na")
        : typeof value === "boolean"
          ? value
            ? t("profileAccountCreated.yes")
            : t("profileAccountCreated.no")
          : value;

    let finalDisplayValue: string | number = displayValue;
    if (
      typeof displayValue === "string" &&
      displayValue !== t("profileAccountCreated.na")
    ) {
      if (
        [
          "license_number",
          "passport_number",
          "sin_number",
          "business_number",
        ].includes(label.toLowerCase().replace(/ /g, ""))
      ) {
        finalDisplayValue =
          displayValue.length > 20 ? "********" : displayValue;
      }
    }

    return (
      <div className="detail-item">
        <p className="detail-label">{label}</p>
        <p className="detail-value">{finalDisplayValue}</p>
      </div>
    );
  };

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
