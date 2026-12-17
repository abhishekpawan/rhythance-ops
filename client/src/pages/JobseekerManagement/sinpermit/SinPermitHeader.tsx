import { AppHeader } from "../../../components/AppHeader";
import type { useSinPermitState } from "./useSinPermitState";

export function SinPermitHeader(
  props: Pick<ReturnType<typeof useSinPermitState>, "t" | "message" | "error">
) {
  const { error, message, t } = props;
  return (
    <>
      <AppHeader
        title={t("sinWorkPermitManagement.title")}
        statusMessage={message || error}
        statusType={error ? "error" : "success"}
      />
    </>
  );
}
