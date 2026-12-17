import { AppHeader } from "../../../components/AppHeader";
import { ArrowLeft } from "lucide-react";
import type { useDraftsState } from "./useDraftsState";
import type { createDraftsHandlers } from "./createDraftsHandlers";

export function DraftsHeader(
  props: Pick<ReturnType<typeof useDraftsState>, "t" | "success" | "error"> &
    Pick<ReturnType<typeof createDraftsHandlers>, "handleNavigateBack">
) {
  const { error, handleNavigateBack, success, t } = props;
  return (
    <>
      <AppHeader
        title={t("jobseekerDrafts.title")}
        actions={
          <button className="button" onClick={handleNavigateBack}>
            <ArrowLeft size={16} />
            <span>{t("jobseekerDrafts.backToManagement")}</span>
          </button>
        }
        statusMessage={success || error}
        statusType={error ? "error" : "success"}
      />
    </>
  );
}
