import { Clock, User, Pencil, Trash2 } from "lucide-react";
import { positionDay } from "../positionDates";
import { EmptyState } from "../../../components/EmptyState";
import type { usePositionDraftsState } from "./usePositionDraftsState";
import type { createPositionDraftsHandlers } from "./createPositionDraftsHandlers";

export function PositionDraftsTableBody(
  props: Pick<
    ReturnType<typeof usePositionDraftsState>,
    "loading" | "pagination" | "drafts" | "t" | "navigate" | "language"
  > &
    Pick<
      ReturnType<typeof createPositionDraftsHandlers>,
      "formatDate" | "formatUserInfo" | "handleEditDraft" | "confirmDeleteDraft"
    >
) {
  const {
    confirmDeleteDraft,
    drafts,
    formatDate,
    formatUserInfo,
    handleEditDraft,
    language,
    loading,
    navigate,
    pagination,
    t,
  } = props;
  return (
    <>
      <tbody>
        {loading ? (
          // Skeleton loading rows
          <>
            {Array.from({ length: pagination.limit }, (_, index) => (
              <tr key={`skeleton-${index}`} className="skeleton-row">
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

                {/* Status skeleton - needs special styling */}
                <td className="skeleton-cell">
                  <div className="skeleton-status">
                    <div className="skeleton-icon skeleton-status-icon"></div>
                    <div className="skeleton-badge skeleton-status-text"></div>
                  </div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-status">
                    <div className="skeleton-icon skeleton-status-icon"></div>
                    <div className="skeleton-badge skeleton-status-text"></div>
                  </div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-status">
                    <div className="skeleton-icon skeleton-status-icon"></div>
                    <div className="skeleton-badge skeleton-status-text"></div>
                  </div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-status">
                    <div className="skeleton-icon skeleton-status-icon"></div>
                    <div className="skeleton-badge skeleton-status-text"></div>
                  </div>
                </td>
                <td className="skeleton-cell">
                  <div className="skeleton-status">
                    <div className="skeleton-icon skeleton-status-icon"></div>
                    <div className="skeleton-badge skeleton-status-text"></div>
                  </div>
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
        ) : drafts.length === 0 ? (
          <tr>
            <td colSpan={10} className="empty-state-cell">
              <EmptyState
                className="empty-state"
                description={t("positionDrafts.emptyState.noDrafts")}
                action={
                  <button
                    className="button primary"
                    onClick={() =>
                      navigate("/position-management/create", {
                        state: { isNewForm: true },
                      })
                    }
                  >
                    {t("positionDrafts.emptyState.createNewPosition")}
                  </button>
                }
              />
            </td>
          </tr>
        ) : (
          drafts.map((draft) => (
            <tr key={draft.id}>
              <td>{draft.title || t("positionDrafts.table.untitled")}</td>
              <td>{draft.clientName || t("common.notAvailable")}</td>
              <td>{draft.positionCode || t("common.notAvailable")}</td>
              <td>{draft.positionNumber || t("common.notAvailable")}</td>
              <td>
                {draft.startDate && (
                  <div className="date-with-icon">
                    <Clock size={12} />
                    <span>{positionDay(draft.startDate, language)}</span>
                  </div>
                )}
              </td>
              <td>
                {draft.createdAt && (
                  <div className="date-with-icon">
                    <Clock size={12} />
                    <span>{formatDate(draft.createdAt)}</span>
                  </div>
                )}
              </td>
              <td>
                {draft.lastUpdated && (
                  <div className="date-with-icon">
                    <Clock size={12} />
                    <span>{formatDate(draft.lastUpdated)}</span>
                  </div>
                )}
              </td>
              <td>
                <div className="user-with-icon">
                  <User size={12} />
                  <span>{formatUserInfo(draft.creatorDetails)}</span>
                </div>
              </td>
              <td>
                <div className="user-with-icon">
                  <User size={12} />
                  <span>{formatUserInfo(draft.updaterDetails)}</span>
                </div>
              </td>
              <td>
                <div className="action-buttons">
                  <button
                    className="action-icon-btn edit-btn"
                    onClick={() => handleEditDraft(draft.id)}
                    title={t("positionDrafts.table.editDraft")}
                    aria-label={t("positionDrafts.table.editDraft")}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="action-icon-btn delete-btn"
                    onClick={() => confirmDeleteDraft(draft.id)}
                    title={t("positionDrafts.table.deleteDraft")}
                    aria-label={t("positionDrafts.table.deleteDraft")}
                  >
                    <Trash2 size={16} />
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
