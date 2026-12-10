import { AppHeader } from "../../../components/AppHeader";
import { FileText, Plus } from "lucide-react";
import type { usePositionManagementState } from "./usePositionManagementState";
import type { createPositionManagementHandlers } from "./createPositionManagementHandlers";

export function PositionManagementHeader(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    "t" | "message" | "error"
  > &
    Pick<
      ReturnType<typeof createPositionManagementHandlers>,
      "handleViewDrafts" | "handleCreatePosition"
    >
) {
  const { error, handleCreatePosition, handleViewDrafts, message, t } = props;
  return (
    <>
      <AppHeader
        title={t("positionManagement.title")}
        actions={
          <>
            <button
              className="button secondary button-icon"
              onClick={handleViewDrafts}
            >
              <FileText size={16} />
              <span>{t("positionManagement.viewDrafts")}</span>
            </button>
            <button
              className="button primary button-icon"
              onClick={handleCreatePosition}
            >
              <Plus size={16} />
              <span>{t("positionManagement.newPosition")}</span>
            </button>
          </>
        }
        statusMessage={message || error}
        statusType={error ? "error" : "success"}
      />
    </>
  );
}
