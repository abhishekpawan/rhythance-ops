import { getClickableRowProps } from "../../../hooks/useClickableTableRow";
import { EmptyState } from "../../../components/EmptyState";
import { Eye, Pencil, Trash2 } from "lucide-react";
import type { usePositionManagementState } from "./usePositionManagementState";
import type { createPositionManagementHandlers } from "./createPositionManagementHandlers";

export function PositionManagementTableBody(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    "loading" | "pagination" | "positions" | "t" | "canDeletePositions"
  > &
    Pick<
      ReturnType<typeof createPositionManagementHandlers>,
      | "handleViewPosition"
      | "formatDate"
      | "confirmEditPosition"
      | "confirmDeletePosition"
    >
) {
  const {
    canDeletePositions,
    confirmDeletePosition,
    confirmEditPosition,
    formatDate,
    handleViewPosition,
    loading,
    pagination,
    positions,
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
                {/* <td className="skeleton-cell">
                          <div className="skeleton-text"></div>
                        </td> */}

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
        ) : positions.length === 0 ? (
          <tr>
            <td colSpan={11} className="empty-state-cell">
              <EmptyState
                className="empty-state"
                description={t("positionManagement.emptyState.noPositions")}
              />
            </td>
          </tr>
        ) : (
          positions.map((position) => (
            <tr
              key={position.id}
              {...getClickableRowProps(() =>
                handleViewPosition(position.id as string)
              )}
            >
              <td className="status-cell position-type-cell">
                {position.isSubcategory ? (
                  <span className="position-type-badge position-type-subcategory">
                    {t("positionManagement.positionTypeBadgeSubcategory")}
                  </span>
                ) : (
                  <span className="position-type-badge position-type-normal">
                    {t("positionManagement.positionTypeBadgeNormal")}
                  </span>
                )}
              </td>
              <td className="position-id-cell">
                {position.positionCode || t("positionManagement.nA")}
              </td>
              <td className="position-number-cell">
                {position.positionNumber || t("positionManagement.nA")}
              </td>
              <td className="title-cell">{position.title}</td>
              <td className="client-cell">
                {position.clientName}
                {Boolean(position.clientIsInactive) && (
                  <span className="inactive-badge inactive-badge-sm">
                    Inactive
                  </span>
                )}
              </td>
              <td className="date-cell">
                <div className="date-display">
                  {formatDate(position.startDate)}
                </div>
              </td>
              <td className="location-cell">
                {position.city}, {position.province}
              </td>
              <td className="employment-term-cell">
                {position.employmentTerm || t("positionManagement.nA")}
              </td>
              <td className="employment-type-cell">
                {position.employmentType || t("positionManagement.nA")}
              </td>
              <td className="position-category-cell">
                {position.positionCategory || t("positionManagement.nA")}
              </td>
              <td className="experience-cell">
                {position.experience || t("positionManagement.nA")}
              </td>
              {/* <td className="status-cell">
                        <span
                          className={`status-badge ${
                            position.showOnJobPortal ? "active" : "inactive"
                          }`}
                        >
                          {position.showOnJobPortal ? t("positionManagement.yes") : t("positionManagement.no")}
                        </span>
                      </td> */}
              <td className="actions-cell">
                <div className="action-buttons">
                  <button
                    className="action-icon-btn view-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewPosition(position.id as string);
                    }}
                    title={t("positionManagement.actions.viewPosition")}
                    aria-label={t("positionManagement.actions.viewPosition")}
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    className="action-icon-btn edit-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      confirmEditPosition(position.id as string);
                    }}
                    title={t("positionManagement.actions.editPosition")}
                    aria-label={t("positionManagement.actions.editPosition")}
                  >
                    <Pencil size={16} />
                  </button>
                  {canDeletePositions && (
                    <button
                      className="action-icon-btn delete-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        confirmDeletePosition(position.id as string);
                      }}
                      title={t("positionManagement.actions.deletePosition")}
                      aria-label={t(
                        "positionManagement.actions.deletePosition"
                      )}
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
