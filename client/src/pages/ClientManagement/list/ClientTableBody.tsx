import { getClickableRowProps } from "../../../hooks/useClickableTableRow";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { EmptyState } from "../../../components/EmptyState";
import type { useClientListState } from "./useClientListState";
import type { createListActions } from "./createListActions";
import type { createListFilters } from "./createListFilters";
import type { useClientListHooks } from "./useClientListHooks";
import { useLanguage } from "../../../contexts/language/language-provider";

export function ClientTableBody(
  props: Pick<
    ReturnType<typeof useClientListState>,
    "loading" | "pagination" | "clients"
  > &
    Pick<
      ReturnType<typeof createListActions>,
      "handleViewClient" | "handleEditClick" | "handleDeleteClick"
    > &
    Pick<ReturnType<typeof createListFilters>, "getFieldValue"> &
    Pick<ReturnType<typeof useClientListHooks>, "canDeleteClients">
) {
  const {
    canDeleteClients,
    clients,
    getFieldValue,
    handleDeleteClick,
    handleEditClick,
    handleViewClient,
    loading,
    pagination,
  } = props;
  const { t } = useLanguage();
  return (
    <>
      <tbody>
        {loading ? (
          // Skeleton loading rows
          <>
            {Array.from({ length: pagination.limit || 10 }, (_, index) => (
              <tr key={`skeleton-${index}`} className="skeleton-row">
                <td className="skeleton-cell">
                  <div className="skeleton-status">
                    <div className="skeleton-badge skeleton-status-text"></div>
                  </div>
                </td>
                {/* Regular columns - using generic skeleton-text */}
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
                  <div className="skeleton-text"></div>
                </td>

                {/* Actions skeleton - needs special styling */}
                <td className="skeleton-cell">
                  <div className="skeleton-actions">
                    <div className="skeleton-icon skeleton-action-btn"></div>
                    <div className="skeleton-icon skeleton-action-btn"></div>
                  </div>
                </td>
              </tr>
            ))}
          </>
        ) : clients.length === 0 ? (
          <tr>
            <td colSpan={10} className="empty-state-cell">
              <EmptyState
                className="empty-state"
                description={t("clientManagement.list.noClients")}
              />
            </td>
          </tr>
        ) : (
          clients.map((client) => (
            <tr
              key={String(client.id)}
              {...getClickableRowProps(() =>
                handleViewClient(String(client.id))
              )}
              className={client.isInactive ? "inactive-row" : ""}
            >
              <td className="status-cell">
                {client.isInactive ? (
                  <span className="inactive-badge">{t("status.inactive")}</span>
                ) : (
                  <span className="active-badge">{t("status.active")}</span>
                )}
              </td>
              <td className="name-cell">
                {getFieldValue(client, "companyName")}
              </td>
              <td className="shortcode-cell">
                {getFieldValue(client, "shortCode")}
              </td>
              <td className="listname-cell">
                {getFieldValue(client, "listName")}
              </td>
              <td className="contact-cell">
                {getFieldValue(client, "contactPersonName1")}
              </td>
              <td className="email-cell">
                {getFieldValue(client, "emailAddress1")}
              </td>
              <td className="mobile-cell">
                {getFieldValue(client, "mobile1")}
              </td>
              <td className="payment-method-cell">
                {getFieldValue(client, "preferredPaymentMethod")}
              </td>
              <td className="payment-cycle-cell">
                {getFieldValue(client, "payCycle")}
              </td>
              <td className="actions-cell">
                <div className="action-buttons">
                  <button
                    className="action-icon-btn view-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewClient(String(client.id));
                    }}
                    title={t("clientManagement.list.actions.viewTitle")}
                    aria-label={t("clientManagement.list.actions.view")}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    className="action-icon-btn edit-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditClick(client);
                    }}
                    title={t("clientManagement.list.actions.editTitle")}
                    aria-label={t("clientManagement.list.actions.edit")}
                  >
                    <Pencil size={16} />
                  </button>
                  {canDeleteClients && (
                    <button
                      className="action-icon-btn delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClick(client);
                      }}
                      title={t("clientManagement.list.actions.deleteTitle")}
                      aria-label={t("clientManagement.list.actions.delete")}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </>
  );
}
