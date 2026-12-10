import type { ExtendedPositionData } from "../positionRowCase";
import { normalizeSubcategoryPositionArray } from "../../../utils/positionDisplay";
import { payrateTypeLabel } from "../../../utils/positionDisplay";
import type { usePositionViewState } from "./usePositionViewState";
import type { createPositionViewHandlers } from "./createPositionViewHandlers";

export function PositionViewDetailsGrid(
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
      <div className="profile-content grid-container">
        <div className="basic-details-section section-card">
          <h2 className="section-title">
            {t("positionManagement.basicDetails")}
          </h2>
          <div className="detail-group">
            {renderDetailItem(t("forms.title"), position.title)}
            {renderDetailItem(t("common.client"), position.clientName)}
            {renderDetailItem(
              t("positionManagement.positionId"),
              position.positionCode
            )}
            {renderDetailItem(
              t("positionManagement.startDate"),
              formatDate(position.startDate)
            )}
            {renderDetailItem(
              t("positionManagement.endDate"),
              position.endDate
                ? formatDate(position.endDate)
                : t("positionManagement.noEndDate")
            )}
            {renderDetailItem(
              t("positionManagement.showOnJobPortal"),
              position.showOnJobPortal
            )}
            {renderDetailItem(t("positionManagement.stat"), position.stat)}
            {(Boolean(position.isSubcategory) ||
              Boolean((position as ExtendedPositionData).is_subcategory)) &&
              (() => {
                const labels = position.subcategoryPositionDetails
                  ? (position.subcategoryPositionDetails as any[]).map(
                      (d) => d.subcategoryPosition
                    )
                  : normalizeSubcategoryPositionArray(
                      position.subcategoryPosition ??
                        (position as ExtendedPositionData).subcategory_position
                    );
                const subcategoryLabelsDisplay: string | null =
                  labels.length > 0 ? labels.join(", ") : null;
                return renderDetailItem(
                  t("positionManagement.subcategoryPosition"),
                  subcategoryLabelsDisplay
                );
              })()}
            {renderDetailItem(
              t("positionManagement.clientManager"),
              position.clientManager
            )}
            {renderDetailItem(
              t("positionManagement.salesManager"),
              position.salesManager
            )}
            {renderDetailItem(
              t("positionManagement.positionCode"),
              position.positionNumber
            )}
            {renderDetailItem(
              t("invoiceManagement.description"),
              position.description
            )}
          </div>
        </div>

        <div className="address-section section-card">
          <h2 className="section-title">
            {t("positionManagement.addressDetails")}
          </h2>
          <div className="detail-group">
            {renderDetailItem(
              t("positionManagement.streetAddress"),
              position.streetAddress
            )}
            {renderDetailItem(t("positionManagement.city"), position.city)}
            {renderDetailItem(
              t("positionManagement.province"),
              position.province
            )}
            {renderDetailItem(
              t("positionManagement.postalCode"),
              position.postalCode
            )}
          </div>
        </div>

        <div className="employment-section section-card">
          <h2 className="section-title">
            {t("positionManagement.employmentCategorization")}
          </h2>
          <div className="detail-group">
            {renderDetailItem(
              t("positionManagement.employmentTerm"),
              position.employmentTerm
            )}
            {renderDetailItem(
              t("positionManagement.employmentType"),
              position.employmentType
            )}
            {renderDetailItem(
              t("positionManagement.positionCategory"),
              position.positionCategory
            )}
            {renderDetailItem(
              t("positionManagement.experience"),
              position.experience
            )}
          </div>
        </div>

        <div className="documents-section section-card">
          <h2 className="section-title">
            {t("positionManagement.documentsRequired")}
          </h2>
          <div className="detail-group">
            {renderDetailItem(
              t("positionManagement.documentsRequired"),
              position.documentsRequired
            )}
          </div>
        </div>

        <div className="position-details-section section-card">
          <h2 className="section-title">
            {t("positionManagement.positionDetailsSection")}
          </h2>

          {position.isSubcategory &&
          position.subcategoryPositionDetails &&
          (position.subcategoryPositionDetails as any[]).length > 0 ? (
            <div className="subcategory-details-list">
              {(position.subcategoryPositionDetails as any[]).map(
                (detail: any, index: number) => (
                  <div
                    key={index}
                    className="subcategory-detail-card"
                    style={{
                      padding: "16px",
                      background: "var(--bg-secondary)",
                      borderRadius: "8px",
                      marginBottom: "16px",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <h3
                      style={{
                        marginBottom: "12px",
                        fontSize: "1.1rem",
                        color: "var(--text-primary)",
                      }}
                    >
                      {detail.subcategoryPosition}
                    </h3>
                    <div className="detail-group">
                      {renderDetailItem(
                        t("positionManagement.payrateType"),
                        payrateTypeLabel(detail.payrateType, t)
                      )}
                      {renderDetailItem(
                        t("positionManagement.numberOfPositions"),
                        detail.numberOfPositions
                      )}
                      {renderDetailItem(
                        t("positionManagement.regularPayRate"),
                        detail.regularPayRate
                      )}
                      {detail.premiumPayRate &&
                        parseFloat(detail.premiumPayRate) > 0 &&
                        renderDetailItem(
                          t("positionManagement.premiumPayRate"),
                          detail.premiumPayRate
                        )}
                      {renderDetailItem(
                        t("positionManagement.markup"),
                        detail.markup
                      )}
                      {renderDetailItem(
                        t("positionManagement.billRate"),
                        detail.billRate
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          ) : (
            <div className="detail-group">
              {renderDetailItem(
                t("positionManagement.payrateType"),
                payrateTypeLabel(position.payrateType, t)
              )}
              {renderDetailItem(
                t("positionManagement.numberOfPositions"),
                position.numberOfPositions
              )}
              {renderDetailItem(
                t("positionManagement.regularPayRate"),
                position.regularPayRate
              )}
              {position.premiumPayRate &&
                parseFloat(position.premiumPayRate as string) > 0 &&
                renderDetailItem(
                  t("positionManagement.premiumPayRate"),
                  position.premiumPayRate
                )}
              {renderDetailItem(
                t("positionManagement.markup"),
                position.markup
              )}
              {renderDetailItem(
                t("positionManagement.billRate"),
                position.billRate
              )}
            </div>
          )}
        </div>

        <div className="overtime-section section-card">
          <h2 className="section-title">{t("positionManagement.overtime")}</h2>
          <div className="detail-group">
            {renderDetailItem(
              t("positionManagement.overtimeEnabled"),
              position.overtimeEnabled
            )}
            {position.overtimeEnabled && (
              <>
                {renderDetailItem(
                  t("positionManagement.overtimeHours"),
                  position.overtimeHours
                )}
                {renderDetailItem(
                  t("positionManagement.overtimeBillRate"),
                  position.overtimeBillRate
                )}
                {renderDetailItem(
                  t("positionManagement.overtimePayRate"),
                  position.overtimePayRate
                )}
              </>
            )}
          </div>
        </div>

        <div className="payment-section section-card">
          <h2 className="section-title">
            {t("positionManagement.paymentBillings")}
          </h2>
          <div className="detail-group">
            {renderDetailItem(
              t("positionManagement.preferredPaymentMethod"),
              position.preferredPaymentMethod
            )}
            {renderDetailItem(t("positionManagement.terms"), position.terms)}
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
      </div>
    </>
  );
}
