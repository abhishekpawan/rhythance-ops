import type { useAccountCreatedState } from "./useAccountCreatedState";

export function AccountCreatedTabs(
  props: Pick<
    ReturnType<typeof useAccountCreatedState>,
    "activeTab" | "setActiveTab" | "t"
  >
) {
  const { activeTab, setActiveTab, t } = props;
  return (
    <>
      <div className="profile-tabs">
        <button
          className={`tab-button ${activeTab === "credentials" ? "active" : ""}`}
          onClick={() => setActiveTab("credentials")}
        >
          {t("profileAccountCreated.credentialsTab")}
        </button>
        <button
          className={`tab-button ${activeTab === "profile" ? "active" : ""}`}
          onClick={() => setActiveTab("profile")}
        >
          {t("profileAccountCreated.profileDetailsTab")}
        </button>
      </div>
    </>
  );
}
