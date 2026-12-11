import { positionOptionLabel } from "../../../utils/positionDisplay";
import type { usePositionViewState } from "./usePositionViewState";
import type { createPositionViewHandlers } from "./createPositionViewHandlers";

/** The last three cards of the view page: payment and billing, notes, tasks. */
export function PositionViewClosingSections(
  props: Pick<ReturnType<typeof usePositionViewState>, "t"> & {
    position: NonNullable<ReturnType<typeof usePositionViewState>["position"]>;
  } & Pick<
      ReturnType<typeof createPositionViewHandlers>,
      "renderDetailItem" | "formatDate"
    >
) {
  const { formatDate, position, renderDetailItem, t } = props;
  return (
    <>
      <div className="payment-section section-card">
        <h2 className="section-title">
          {t("positionManagement.paymentBillings")}
        </h2>
        <div className="detail-group">
          {renderDetailItem(
            t("positionManagement.preferredPaymentMethod"),
            positionOptionLabel(position.preferredPaymentMethod, t)
          )}
          {renderDetailItem(
            t("positionManagement.terms"),
            positionOptionLabel(position.terms, t)
          )}
        </div>
      </div>

      <div className="notes-section section-card">
        <h2 className="section-title">{t("positionManagement.notes")}</h2>
        <div className="detail-group">
          {renderDetailItem(t("positionManagement.notes"), position.notes)}
        </div>
      </div>

      <div className="tasks-section section-card">
        <h2 className="section-title">{t("positionManagement.tasks")}</h2>
        <div className="detail-group">
          {renderDetailItem(
            t("positionManagement.assignedTo"),
            position.assignedTo
          )}
          {renderDetailItem(
            t("positionManagement.projectCompletionDate"),
            formatDate(position.projCompDate)
          )}
          {renderDetailItem(
            t("positionManagement.taskTime"),
            position.taskTime
          )}
        </div>
      </div>
    </>
  );
}
