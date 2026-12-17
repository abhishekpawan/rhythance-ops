import { EmptyState } from "../../../components/EmptyState";
import { Clock, User, Pencil, Trash2 } from "lucide-react";
import type { useDraftsState } from "./useDraftsState";
import type { createDraftsHandlers } from "./createDraftsHandlers";

export function DraftsTable(
  props: Pick<
    ReturnType<typeof useDraftsState>,
    | "t"
    | "emailFilter"
    | "setEmailFilter"
    | "dateFilter"
    | "setDateFilter"
    | "createdDateFilter"
    | "setCreatedDateFilter"
    | "creatorFilter"
    | "setCreatorFilter"
    | "updaterFilter"
    | "setUpdaterFilter"
    | "loading"
    | "pagination"
    | "drafts"
    | "navigate"
  > &
    Pick<
      ReturnType<typeof createDraftsHandlers>,
      | "getEmailDisplay"
      | "formatDate"
      | "formatUserInfo"
      | "handleEditDraft"
      | "confirmDeleteDraft"
    >
) {
  const {
    confirmDeleteDraft,
    createdDateFilter,
    creatorFilter,
    dateFilter,
    drafts,
    emailFilter,
    formatDate,
    formatUserInfo,
    getEmailDisplay,
    handleEditDraft,
    loading,
    navigate,
    pagination,
    setCreatedDateFilter,
    setCreatorFilter,
    setDateFilter,
    setEmailFilter,
    setUpdaterFilter,
    t,
    updaterFilter,
  } = props;
  return (
    <>
      <div className="table-container">
        <table className="common-table">
          <thead>
            <tr>
              <th>
                <div className="column-filter">
                  <div className="column-title">
                    {t("jobseekerDrafts.columns.titleEmail")}
                  </div>
                  <div className="column-search">
                    <input
                      type="text"
                      placeholder={t(
                        "jobseekerDrafts.placeholders.searchEmail"
                      )}
                      value={emailFilter}
                      onChange={(e) => setEmailFilter(e.target.value)}
                      className="column-search-input"
                    />
                  </div>
                </div>
              </th>
              <th>
                <div className="column-filter">
                  <div className="column-title">
                    {t("jobseekerDrafts.columns.lastUpdated")}
                  </div>
                  <div className="column-search">
                    <div className="date-picker-wrapper">
                      <input
                        type="date"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="date-picker-input"
                        onClick={(e) => e.currentTarget.showPicker()}
                      />
                    </div>
                  </div>
                </div>
              </th>
              <th>
                <div className="column-filter">
                  <div className="column-title">
                    {t("jobseekerDrafts.columns.createdAt")}
                  </div>
                  <div className="column-search">
                    <div className="date-picker-wrapper">
                      <input
                        type="date"
                        value={createdDateFilter}
                        onChange={(e) => setCreatedDateFilter(e.target.value)}
                        className="date-picker-input"
                        onClick={(e) => e.currentTarget.showPicker()}
                      />
                    </div>
                  </div>
                </div>
              </th>
              <th>
                <div className="column-filter">
                  <div className="column-title">
                    {t("jobseekerDrafts.columns.createdBy")}
                  </div>
                  <div className="column-search">
                    <input
                      type="text"
                      placeholder={t(
                        "jobseekerDrafts.placeholders.searchCreator"
                      )}
                      value={creatorFilter}
                      onChange={(e) => setCreatorFilter(e.target.value)}
                      className="column-search-input"
                    />
                  </div>
                </div>
              </th>
              <th>
                <div className="column-filter">
                  <div className="column-title">
                    {t("jobseekerDrafts.columns.lastUpdatedBy")}
                  </div>
                  <div className="column-search">
                    <input
                      type="text"
                      placeholder={t(
                        "jobseekerDrafts.placeholders.searchUpdater"
                      )}
                      value={updaterFilter}
                      onChange={(e) => setUpdaterFilter(e.target.value)}
                      className="column-search-input"
                    />
                  </div>
                </div>
              </th>
              <th>
                {" "}
                <div className="column-filter">
                  <div className="column-title">
                    {t("jobseekerDrafts.columns.actions")}
                  </div>
                  <div className="column-search">
                    <div className="actions-info">
                      <span className="actions-help-text">
                        {t("jobseekerDrafts.actions.editDelete")}
                      </span>
                    </div>
                  </div>
                </div>
              </th>
            </tr>
          </thead>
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
            ) : drafts.length === 0 ? (
              <tr>
                <td colSpan={6} className="empty-state-cell">
                  <EmptyState
                    className="empty-state"
                    description={t("jobseekerDrafts.emptyState.noDraftsFound")}
                    action={
                      <button
                        className="button primary"
                        onClick={() =>
                          navigate("/profile/create", {
                            state: { isNewForm: true },
                          })
                        }
                      >
                        {t("jobseekerDrafts.emptyState.createNewProfile")}
                      </button>
                    }
                  />
                </td>
              </tr>
            ) : (
              drafts.map((draft) => (
                <tr key={draft.id}>
                  <td>{getEmailDisplay(draft)}</td>
                  <td>
                    {draft.lastUpdated && (
                      <div className="date-with-icon">
                        <Clock size={12} />
                        <span>{formatDate(draft.lastUpdated)}</span>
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
                        title={t("jobseekerDrafts.actions.editDraft")}
                        aria-label={t("jobseekerDrafts.actions.editDraft")}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="action-icon-btn delete-btn"
                        onClick={() => confirmDeleteDraft(draft.id)}
                        title={t("jobseekerDrafts.actions.deleteDraft")}
                        aria-label={t("jobseekerDrafts.actions.deleteDraft")}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
