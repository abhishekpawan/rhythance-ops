import { ArrowLeft } from "lucide-react";
import type { useAccountCreatedState } from "./useAccountCreatedState";

export function AccountCreatedBack(
  props: Pick<ReturnType<typeof useAccountCreatedState>, "navigate" | "t">
) {
  const { navigate, t } = props;
  return (
    <>
      <button className="button" onClick={() => navigate("/dashboard")}>
        <ArrowLeft size={16} />
        <span>{t("profileAccountCreated.backToDashboard")}</span>
      </button>
    </>
  );
}
