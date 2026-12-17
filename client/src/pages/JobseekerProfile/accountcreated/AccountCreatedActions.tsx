import type { useAccountCreatedState } from "./useAccountCreatedState";

export function AccountCreatedActions(
  props: Pick<ReturnType<typeof useAccountCreatedState>, "navigate" | "t">
) {
  const { navigate, t } = props;
  return (
    <>
      <div className="actions">
        <button
          className="button primary"
          onClick={() => navigate("/dashboard")}
        >
          {t("profileAccountCreated.returnToDashboard")}
        </button>

        <button
          className="button secondary"
          onClick={() => navigate("/jobseeker-management")}
        >
          {t("profileAccountCreated.viewAllJobseekers")}
        </button>
      </div>
    </>
  );
}
