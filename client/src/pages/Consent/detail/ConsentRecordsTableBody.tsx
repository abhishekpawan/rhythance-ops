import { User, Clock, Calendar } from "lucide-react";
import { EmptyState } from "../../../components/EmptyState";
import { StatusBadge } from "../../../components/StatusBadge";
import type { useConsentDetailState } from "./useConsentDetailState";
import type { createConsentDetailTable } from "./createConsentDetailTable";
import type { createConsentDetailPreview } from "./createConsentDetailPreview";
import type { createConsentDetailFormat } from "./createConsentDetailFormat";

export function ConsentRecordsTableBody(
  props: Pick<
    ReturnType<typeof useConsentDetailState>,
    | "loading"
    | "pagination"
    | "records"
    | "t"
    | "setSelectedRecordForDetail"
    | "setIsRecordDetailModalOpen"
    | "selectedRecords"
  > &
    Pick<
      ReturnType<typeof createConsentDetailTable>,
      "isAutofillConsent" | "handleSelectRecord"
    > &
    Pick<
      ReturnType<typeof createConsentDetailPreview>,
      "handlePreviewRecipientDocument"
    > &
    Pick<
      ReturnType<typeof createConsentDetailFormat>,
      "getTypeDisplay" | "getStatusIcon" | "formatDate"
    >
) {
  const {
    formatDate,
    getStatusIcon,
    getTypeDisplay,
    handlePreviewRecipientDocument,
    handleSelectRecord,
    isAutofillConsent,
    loading,
    pagination,
    records,
    selectedRecords,
    setIsRecordDetailModalOpen,
    setSelectedRecordForDetail,
    t,
  } = props;
  return (
    <>
      <tbody>
        {loading ? (
          // Skeleton loading rows
          <>
            {Array.from({ length: pagination.limit || 10 }, (_, index) => (
              <tr key={`skeleton-${index}`} className="skeleton-row">
                <td className="skeleton-cell">
                  <div className="skeleton-checkbox"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                {isAutofillConsent && (
                  <td className="skeleton-cell">
                    <div className="skeleton-text"></div>
                  </td>
                )}
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-text"></div>
                </td>
              </tr>
            ))}
          </>
        ) : records.length === 0 ? (
          <tr>
            <td
              colSpan={isAutofillConsent ? 8 : 7}
              className="empty-state-cell"
            >
              <EmptyState
                className="empty-state"
                description={t("consent.detail.emptyState")}
              />
            </td>
          </tr>
        ) : (
          records.map((record) => (
            <tr
              key={record.id}
              onClick={() => {
                setSelectedRecordForDetail(record);
                setIsRecordDetailModalOpen(true);
              }}
              className="clickable-row"
              style={{ cursor: "pointer" }}
            >
              <td
                className="checkbox-cell"
                onClick={(e) => e.stopPropagation()}
              >
                <input
                  type="checkbox"
                  checked={selectedRecords.has(record.id)}
                  onChange={(e) =>
                    handleSelectRecord(record.id, e.target.checked)
                  }
                  className="checkbox-input"
                />
              </td>
              <td>
                <div className="user-with-icon">
                  <User size={16} className="entity-icon" />
                  <span>
                    {record.entityName || t("consent.common.unknown")}
                  </span>
                </div>
              </td>
              <td>{record.entityEmail || t("consent.common.notAvailable")}</td>
              {isAutofillConsent && (
                <td onClick={(e) => e.stopPropagation()}>
                  {record.filledDocumentFilePath ? (
                    <button
                      type="button"
                      className="button secondary recipient-signed-consent-btn"
                      onClick={(event) =>
                        handlePreviewRecipientDocument(record, event)
                      }
                      title={t("consent.detail.viewSignedConsent")}
                      aria-label={t("consent.detail.viewSignedConsent")}
                    >
                      {t("consent.detail.viewSignedConsent")}
                    </button>
                  ) : (
                    <span className="recipient-document-pending">
                      <Clock size={14} className="status-icon pending" />
                      <span>
                        {t("consent.detail.recipientDocumentNotReady")}
                      </span>
                    </span>
                  )}
                </td>
              )}
              <td>
                <StatusBadge
                  variant="plain"
                  baseClass="type-badge"
                  tone={String(record.consentableType)}
                  label={getTypeDisplay(record.consentableType)}
                />
              </td>
              <td>
                <div className="status-display">
                  {getStatusIcon(record.status)}
                  <StatusBadge
                    variant="plain"
                    baseClass="status-text"
                    tone={String(record.status)}
                    label={
                      record.status === "completed"
                        ? t("consent.detail.status.completed")
                        : record.status === "pending"
                          ? t("consent.detail.status.pending")
                          : record.status === "expired"
                            ? t("consent.detail.status.expired")
                            : record.status
                    }
                  />
                </div>
              </td>
              <td>
                <div className="date-with-icon">
                  <Calendar size={16} className="date-icon" />
                  <span>{formatDate(record.sentAt)}</span>
                </div>
              </td>
              <td>
                {record.completedAt
                  ? formatDate(record.completedAt)
                  : t("consent.detail.notCompleted")}
              </td>
            </tr>
          ))
        )}
      </tbody>
    </>
  );
}
