import { Clock, Pencil, Trash2 } from "lucide-react";
import { EmptyState } from "../../../components/EmptyState";
import { formatDate } from "./draftsHelpers";
import type { useClientDraftsState } from "./useClientDraftsState";
import type { useClientDraftsHooks } from "./useClientDraftsHooks";
import type { createDraftFilters } from "./createDraftFilters";
import type { createDraftActions } from "./createDraftActions";

export function DraftsTableBody(
  props: Pick<
    ReturnType<typeof useClientDraftsState>,
    "loading" | "pagination" | "drafts"
  > &
    Pick<ReturnType<typeof useClientDraftsHooks>, "navigate"> &
    Pick<
      ReturnType<typeof createDraftFilters>,
      "resetFilters" | "getLastUpdatedDate"
    > &
    Pick<
      ReturnType<typeof createDraftActions>,
      "handleEditDraft" | "handleDeleteDraft"
    >
) {
  const {
    drafts,
    getLastUpdatedDate,
    handleDeleteDraft,
    handleEditDraft,
    loading,
    navigate,
    pagination,
    resetFilters,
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
        ) : drafts.length === 0 && pagination.total === 0 ? (
          <tr>
            <td colSpan={7} className="empty-state-cell">
              <EmptyState
                className="empty-state"
                description="No saved drafts found."
                action={
                  <button
                    className="button primary"
                    onClick={() => navigate("/client-management/create")}
                  >
                    Create New Client
                  </button>
                }
              />
            </td>
          </tr>
        ) : drafts.length === 0 ? (
          <tr>
            <td colSpan={7} className="empty-state-cell">
              <EmptyState
                className="empty-state"
                description="No drafts found matching your filters."
                action={
                  <button className="button primary" onClick={resetFilters}>
                    Clear Filters
                  </button>
                }
              />
            </td>
          </tr>
        ) : (
          drafts.map((draft) => (
            <tr key={draft.id}>
              <td>{draft.companyName || "Unnamed Company"}</td>
              <td>{draft.shortCode || "N/A"}</td>
              <td>{draft.listName || "N/A"}</td>
              <td>{draft.contactPersonName1 || "N/A"}</td>
              <td>
                <div className="date-with-icon">
                  <Clock size={12} />
                  <span>{formatDate(draft.createdAt)}</span>
                </div>
              </td>
              <td>
                <div className="date-with-icon">
                  <Clock size={12} />
                  <span>{formatDate(getLastUpdatedDate(draft))}</span>
                </div>
              </td>

              <td>
                <div className="action-buttons">
                  <button
                    className="action-icon-btn edit-btn"
                    onClick={() => handleEditDraft(draft)}
                    title="Edit this draft"
                    aria-label="Edit draft"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="action-icon-btn delete-btn"
                    onClick={() => handleDeleteDraft(draft)}
                    title="Delete this draft"
                    aria-label="Delete draft"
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
