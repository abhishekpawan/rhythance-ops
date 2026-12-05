import { getClickableRowProps } from "../../../hooks/useClickableTableRow";
import { EmptyState } from "../../../components/EmptyState";
import { StatusBadge } from "../../../components/StatusBadge";
import { FileText, User, Calendar, Eye } from "lucide-react";
import type { useConsentListState } from "./useConsentListState";
import type { createConsentListActions } from "./createConsentListActions";
import type { createConsentListDisplay } from "./createConsentListDisplay";

export function ConsentListTableBody(
  props: Pick<
    ReturnType<typeof useConsentListState>,
    "loading" | "pagination" | "documents" | "t" | "isSuperAdmin"
  > &
    Pick<
      ReturnType<typeof createConsentListActions>,
      "handleCreateConsent" | "handleViewDocument"
    > &
    Pick<
      ReturnType<typeof createConsentListDisplay>,
      | "getFieldValue"
      | "getUploaderName"
      | "getRecipientTypeDisplay"
      | "getConsentModeDisplay"
      | "formatDate"
    >
) {
  const {
    documents,
    formatDate,
    getConsentModeDisplay,
    getFieldValue,
    getRecipientTypeDisplay,
    getUploaderName,
    handleCreateConsent,
    handleViewDocument,
    isSuperAdmin,
    loading,
    pagination,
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
                  <div className="skeleton-actions">
                    <div className="skeleton-icon skeleton-action-btn"></div>
                  </div>
                </td>
              </tr>
            ))}
          </>
        ) : documents.length === 0 ? (
          <tr>
            <td colSpan={8} className="empty-state-cell">
              <EmptyState
                className="empty-state"
                description={t("consent.management.noDocumentsMatch")}
                action={
                  isSuperAdmin && (
                    <button
                      className="button primary"
                      onClick={handleCreateConsent}
                    >
                      {t("consent.management.createFirstRequest")}
                    </button>
                  )
                }
              />
            </td>
          </tr>
        ) : (
          documents.map((document) => (
            <tr
              key={document.id}
              {...getClickableRowProps(() =>
                handleViewDocument(document.id, document.consentMode)
              )}
            >
              <td className="name-cell">
                <div className="file-info">
                  <FileText size={16} className="file-icon" />
                  <span>{getFieldValue(document, "fileName")}</span>
                </div>
              </td>
              <td className="uploader-cell">
                <div className="user-info">
                  <User size={16} className="user-icon" />
                  <span>{getUploaderName(document)}</span>
                </div>
              </td>
              <td className="recipient-type-cell">
                <div className="recipient-type-info">
                  <StatusBadge
                    variant="plain"
                    baseClass="recipient-type-badge"
                    tone={String(document.recipientType)}
                    icon={getRecipientTypeDisplay(document).icon}
                    label={getRecipientTypeDisplay(document).text}
                  />
                </div>
              </td>
              <td className="recipient-type-cell">
                <div className="recipient-type-info">
                  <StatusBadge
                    variant="plain"
                    baseClass="recipient-type-badge"
                    tone={String(document.consentMode)}
                    label={getConsentModeDisplay(document)}
                  />
                </div>
              </td>
              <td className="status-cell">
                <StatusBadge
                  variant="plain"
                  baseClass="status-badge"
                  tone={document.isActive ? "active" : "inactive"}
                  label={
                    document.isActive
                      ? t("consent.filters.active")
                      : t("consent.filters.inactive")
                  }
                />
              </td>
              <td className="consent-status-cell">
                <div className="consent-status-info">
                  <span
                    className={`consent-progress ${document.completedRecipients === document.totalRecipients ? "complete" : "pending"}`}
                  >
                    {document.completedRecipients} / {document.totalRecipients}
                  </span>
                </div>
              </td>
              <td className="date-cell">
                <div className="date-info">
                  <Calendar size={16} className="date-icon" />
                  <span>{formatDate(document.createdAt)}</span>
                </div>
              </td>
              <td className="actions-cell">
                <div className="action-buttons">
                  <button
                    className="action-icon-btn view-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewDocument(document.id, document.consentMode);
                    }}
                    title={t("consent.common.viewConsentDetails")}
                    aria-label={t("consent.common.viewConsentDetails")}
                  >
                    <Eye size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </>
  );
}
