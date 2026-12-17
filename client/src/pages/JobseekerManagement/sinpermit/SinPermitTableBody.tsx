import { EmptyState } from "../../../components/EmptyState";
import { getExpiryStatus, getExpiryIcon } from "./expiryHelpers";
import { getClickableRowProps } from "../../../hooks/useClickableTableRow";
import { Eye } from "lucide-react";
import type { useSinPermitState } from "./useSinPermitState";
import type { createSinPermitHandlers } from "./createSinPermitHandlers";

export function SinPermitTableBody(
  props: Pick<
    ReturnType<typeof useSinPermitState>,
    "loading" | "pagination" | "profiles" | "t"
  > &
    Pick<
      ReturnType<typeof createSinPermitHandlers>,
      "handleViewProfile" | "formatDate"
    >
) {
  const { formatDate, handleViewProfile, loading, pagination, profiles, t } =
    props;
  return (
    <>
      <tbody>
        {loading ? (
          // Skeleton loading rows
          <>
            {Array.from({ length: pagination.limit }, (_, index) => (
              <tr key={`skeleton-${index}`} className="skeleton-row">
                {Array.from({ length: 11 }, (_, colIndex) => (
                  <td key={colIndex} className="skeleton-cell">
                    <div className="skeleton-text"></div>
                  </td>
                ))}
              </tr>
            ))}
          </>
        ) : profiles.length === 0 ? (
          <tr>
            <td colSpan={11} className="empty-state-cell">
              <EmptyState
                className="empty-state"
                description={t("sinWorkPermitManagement.emptyState.noProfiles")}
              />
            </td>
          </tr>
        ) : (
          profiles.map((profile) => {
            const sinExpiryStatus = getExpiryStatus(profile.sinExpiry, t);
            const workPermitExpiryStatus = getExpiryStatus(
              profile.workPermitExpiry,
              t
            );

            return (
              <tr
                key={profile.id}
                {...getClickableRowProps(() => handleViewProfile(profile.id))}
                className={profile.isInactive ? "inactive-row" : ""}
              >
                <td className="status-cell">
                  {profile.isInactive ? (
                    <span className="inactive-badge">
                      {t("jobseekerManagement.status.inactive")}
                    </span>
                  ) : (
                    <span className="active-badge">
                      {t("jobseekerManagement.status.active")}
                    </span>
                  )}
                </td>
                <td className="name-cell">{profile.name}</td>
                <td className="email-cell">{profile.email}</td>
                <td className="phone-cell">
                  {profile.phoneNumber || t("sinWorkPermitManagement.na")}
                </td>
                <td className="sin-number-cell">
                  {profile.sinNumber || t("sinWorkPermitManagement.na")}
                </td>
                <td className="sin-expiry-cell">
                  {formatDate(profile.sinExpiry)}
                </td>
                <td className="work-permit-uci-cell">
                  {profile.workPermitUci || t("sinWorkPermitManagement.na")}
                </td>
                <td className="work-permit-expiry-cell">
                  {formatDate(profile.workPermitExpiry)}
                </td>
                <td className="sin-expiry-status-cell">
                  {sinExpiryStatus ? (
                    <div className={sinExpiryStatus.className}>
                      {getExpiryIcon(sinExpiryStatus.type)}
                      <span>{sinExpiryStatus.message}</span>
                    </div>
                  ) : (
                    <span className="no-data">
                      {t("sinWorkPermitManagement.na")}
                    </span>
                  )}
                </td>
                <td className="work-permit-expiry-status-cell">
                  {workPermitExpiryStatus ? (
                    <div className={workPermitExpiryStatus.className}>
                      {getExpiryIcon(workPermitExpiryStatus.type)}
                      <span>{workPermitExpiryStatus.message}</span>
                    </div>
                  ) : (
                    <span className="no-data">
                      {t("sinWorkPermitManagement.na")}
                    </span>
                  )}
                </td>
                <td className="actions-cell">
                  <div className="action-buttons">
                    <button
                      className="action-icon-btn view-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewProfile(profile.id);
                      }}
                      title={t("sinWorkPermitManagement.actions.viewProfile")}
                      aria-label={t(
                        "sinWorkPermitManagement.actions.viewProfile"
                      )}
                    >
                      <Eye size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </>
  );
}
