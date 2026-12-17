import { AppHeader } from "../../../components/AppHeader";
import { FileText, Plus } from "lucide-react";
import type { useManagementState } from "./useManagementState";
import type { createManagementHandlers } from "./createManagementHandlers";

export function ManagementHeader(
  props: Pick<
    ReturnType<typeof useManagementState>,
    "t" | "message" | "error"
  > &
    Pick<
      ReturnType<typeof createManagementHandlers>,
      "handleViewDrafts" | "handleCreateProfile"
    >
) {
  const { error, handleCreateProfile, handleViewDrafts, message, t } = props;
  return (
    <>
      <AppHeader
        title={t("jobseekerManagement.title")}
        actions={
          <>
            <button
              className="button secondary button-icon"
              onClick={handleViewDrafts}
            >
              <FileText size={16} />
              <span>{t("jobseekerManagement.viewDrafts")}</span>
            </button>
            <button
              className="button primary button-icon"
              onClick={handleCreateProfile}
            >
              <Plus size={16} />
              <span>{t("jobseekerManagement.newJobSeeker")}</span>
            </button>
          </>
        }
        statusMessage={message || error}
        statusType={error ? "error" : "success"}
      />
    </>
  );
}
