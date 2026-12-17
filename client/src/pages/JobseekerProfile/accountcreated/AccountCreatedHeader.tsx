import { CheckCircle } from "lucide-react";
import type { useAccountCreatedState } from "./useAccountCreatedState";

export function AccountCreatedHeader(
  props: Pick<ReturnType<typeof useAccountCreatedState>, "t" | "state">
) {
  const { state, t } = props;
  return (
    <>
      <div className="success-header">
        <div className="success-icon">
          <CheckCircle size={48} color="#4CAF50" />
        </div>

        <h1>{t("profileAccountCreated.title")}</h1>

        <p className="success-message">
          {state.accountCreated
            ? t("profileAccountCreated.accountCreatedMessage")
            : t("profileAccountCreated.profileCreatedMessage")}
        </p>
      </div>
    </>
  );
}
