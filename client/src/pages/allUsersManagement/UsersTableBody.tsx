import { getResolvedUserRolesFromRaw } from "../../lib/auth";
import { getUserTypeBadgeClass } from "./allUsersHelpers";
import { Edit, CheckCircle, XCircle } from "lucide-react";
import type { useUsersState } from "./useUsersState";
import type { useUsersRaw } from "./useUsersRaw";
import type { useRolesWindow } from "./useRolesWindow";
import type { useManagerWindow } from "./useManagerWindow";
import type { useInviteAgain } from "./useInviteAgain";

export function UsersTableBody(
  props: Pick<
    ReturnType<typeof useUsersState>,
    | "loading"
    | "pagination"
    | "users"
    | "t"
    | "managerOptions"
    | "canAssignRoles"
    | "isAdmin"
    | "resendingInvitation"
  > &
    Pick<
      ReturnType<typeof useUsersRaw>,
      "getUsersManagerFromRaw" | "getOnboardingCompleteFromRaw"
    > &
    Pick<ReturnType<typeof useRolesWindow>, "openRolesModal"> &
    Pick<ReturnType<typeof useManagerWindow>, "openManagerModal"> &
    Pick<ReturnType<typeof useInviteAgain>, "handleResendInvitation">
) {
  const {
    canAssignRoles,
    getOnboardingCompleteFromRaw,
    getUsersManagerFromRaw,
    handleResendInvitation,
    isAdmin,
    loading,
    managerOptions,
    openManagerModal,
    openRolesModal,
    pagination,
    resendingInvitation,
    t,
    users,
  } = props;
  return (
    <>
      {loading ? (
        Array.from({ length: pagination.limit }, (_, index) => (
          <tr key={`skeleton-${index}`} className="skeleton-row">
            <td className="name-cell skeleton-cell">
              <div className="skeleton-text"></div>
            </td>
            <td className="email-cell skeleton-cell">
              <div className="skeleton-text"></div>
            </td>
            <td className="phone-cell skeleton-cell">
              <div className="skeleton-text"></div>
            </td>
            <td className="user-role-cell skeleton-cell">
              <div className="skeleton-text"></div>
            </td>
            <td className="email-verified-cell skeleton-cell">
              <div className="skeleton-status">
                <div className="skeleton-icon skeleton-status-icon"></div>
                <div className="skeleton-badge skeleton-status-text"></div>
              </div>
            </td>
            <td className="manager-cell skeleton-cell">
              <div className="skeleton-text"></div>
            </td>
            <td className="created-at-cell skeleton-cell">
              <div className="skeleton-text"></div>
            </td>
            <td className="last-signin-cell skeleton-cell">
              <div className="skeleton-text"></div>
            </td>
          </tr>
        ))
      ) : users.length === 0 ? (
        <tr>
          <td colSpan={8} className="empty-state-cell">
            <div className="empty-state">
              <p>{t("userManagement.noUsersMessage")}</p>
            </div>
          </td>
        </tr>
      ) : (
        users.map((user) => {
          const resolvedRoles = getResolvedUserRolesFromRaw(user.raw);
          const displayRole = resolvedRoles[0] || "recruiter";
          const displayRoleLabel = resolvedRoles
            .map((role) => t(`roles.${role}`))
            .join(", ");
          const managerId = getUsersManagerFromRaw(
            user.raw as Record<string, unknown>
          );
          const manager = managerId
            ? users.find((u) => u.id === managerId)
            : null;
          const managerOption = managerId
            ? managerOptions.find((o) => o.id === managerId)
            : null;
          const managerLabel = managerOption
            ? managerOption.label
            : manager
              ? manager.name || manager.email
              : null;

          return (
            <tr
              key={user.id}
              className={`user-row ${getUserTypeBadgeClass(user.userType)}`}
            >
              <td className="name-cell">
                {user.name || t("userManagement.status.na")}
                {(() => {
                  const onboardingComplete = getOnboardingCompleteFromRaw(
                    user.raw as Record<string, unknown>
                  );
                  return onboardingComplete === false ? (
                    <span
                      className="onboarding-badge invited"
                      title={t("userManagement.status.invitationNotCompleted")}
                    >
                      {t("userManagement.status.invited")}
                    </span>
                  ) : null;
                })()}
              </td>
              <td className="email-cell">{user.email}</td>
              <td className="phone-cell">
                {user.phoneNumber || t("userManagement.status.na")}
              </td>
              <td className="user-role-cell">
                {user.userType?.toLowerCase() === "jobseeker" ||
                user.userType?.toLowerCase() === "admin" ? (
                  <span
                    className={`user-type-badge ${getUserTypeBadgeClass(displayRole)}`}
                  >
                    {t(`roles.${displayRole}`)}
                  </span>
                ) : canAssignRoles ? (
                  <button
                    className={`user-role-badge ${getUserTypeBadgeClass(displayRole)}`}
                    onClick={() => openRolesModal(user)}
                    title={t("userManagement.setRoles")}
                    aria-label={t("userManagement.setRoles")}
                  >
                    {displayRoleLabel || t("roles.recruiter")}{" "}
                    <Edit size={14} className="edit-icon" />
                  </button>
                ) : (
                  <span
                    className={`user-type-badge ${getUserTypeBadgeClass(displayRole)}`}
                  >
                    {displayRoleLabel || t("roles.recruiter")}
                  </span>
                )}
              </td>
              <td className="email-verified-cell">
                <span className="status-display">
                  {user.emailVerified ? (
                    <>
                      <CheckCircle className="status-icon verified" size={14} />
                      <span className="status-text verified">
                        {t("userManagement.status.verified")}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="status-icon rejected" size={14} />
                      <span className="status-text rejected">
                        {t("userManagement.status.notVerified")}
                      </span>
                    </>
                  )}
                </span>
              </td>
              <td className="manager-cell">
                {user.userType &&
                user.userType.toLowerCase() === "recruiter" ? (
                  <button
                    className="user-role-badge"
                    onClick={() => openManagerModal(user)}
                    title={t("userManagement.setManager")}
                    aria-label={t("userManagement.setManager")}
                  >
                    {managerLabel || t("buttons.assign")}{" "}
                    <Edit size={14} className="edit-icon" />
                  </button>
                ) : (
                  <span className="muted">{t("userManagement.status.na")}</span>
                )}
              </td>
              <td className="created-at-cell">
                {new Date(user.createdAt).toLocaleDateString()}
              </td>
              <td className="last-signin-cell">
                {(() => {
                  const onboardingComplete = getOnboardingCompleteFromRaw(
                    user.raw as Record<string, unknown>
                  );
                  const isInvited = onboardingComplete === false;

                  if (isInvited && isAdmin) {
                    return (
                      <button
                        className="button secondary small"
                        onClick={() => handleResendInvitation(user)}
                        disabled={resendingInvitation === user.id}
                        title={t("buttons.sendInvitationAgain")}
                      >
                        {resendingInvitation === user.id ? (
                          <span className="loading-spinner-small"></span>
                        ) : (
                          t("buttons.inviteAgain")
                        )}
                      </button>
                    );
                  }

                  return user.lastSignInAt
                    ? new Date(user.lastSignInAt).toLocaleDateString()
                    : "-";
                })()}
              </td>
            </tr>
          );
        })
      )}
    </>
  );
}
