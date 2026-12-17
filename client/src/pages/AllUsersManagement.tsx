import { AppHeader } from "../components/AppHeader";
import "../styles/pages/JobSeekerManagement.css";
import "../styles/components/CommonTable.css";
import "../styles/pages/AllUsersManagement.css";
import { useUsersState } from "./allUsersManagement/useUsersState";
import { useUsersFilterInit } from "./allUsersManagement/useUsersFilterInit";
import { useUsersList } from "./allUsersManagement/useUsersList";
import { useUsersManagerOptions } from "./allUsersManagement/useUsersManagerOptions";
import { useUsersRaw } from "./allUsersManagement/useUsersRaw";
import { useRolesWindow } from "./allUsersManagement/useRolesWindow";
import { useManagerWindow } from "./allUsersManagement/useManagerWindow";
import { useInviteAgain } from "./allUsersManagement/useInviteAgain";
import { UsersHeaderCard } from "./allUsersManagement/UsersHeaderCard";
import { UsersPaginationTop } from "./allUsersManagement/UsersPaginationTop";
import { UsersTableHead } from "./allUsersManagement/UsersTableHead";
import { UsersTableBody } from "./allUsersManagement/UsersTableBody";
import { UsersPaginationBottom } from "./allUsersManagement/UsersPaginationBottom";
import { UsersManagerModal } from "./allUsersManagement/UsersManagerModal";
import { UsersRolesModal } from "./allUsersManagement/UsersRolesModal";

export function AllUsersManagement() {
  const r_useUsersState = useUsersState();
  const r_useUsersFilterInit = useUsersFilterInit({ ...r_useUsersState });
  const r_useUsersList = useUsersList({ ...r_useUsersState });
  const r_useUsersManagerOptions = useUsersManagerOptions({
    ...r_useUsersState,
  });
  const r_useUsersRaw = useUsersRaw();
  const r_useRolesWindow = useRolesWindow({
    ...r_useUsersState,
    ...r_useUsersRaw,
  });
  const r_useManagerWindow = useManagerWindow({
    ...r_useUsersState,
    ...r_useUsersRaw,
  });
  const r_useInviteAgain = useInviteAgain({ ...r_useUsersState });
  const view1 = {
    ...r_useUsersState,
    ...r_useUsersFilterInit,
    ...r_useUsersList,
    ...r_useUsersManagerOptions,
    ...r_useUsersRaw,
    ...r_useRolesWindow,
    ...r_useManagerWindow,
    ...r_useInviteAgain,
  };
  const { error, loading, managerError, statusMessage, statusType, t } = view1;
  const view = view1;

  return (
    <div className="page-container all-users-management">
      <AppHeader
        title={t("userManagement.title")}
        statusMessage={managerError || error || statusMessage || undefined}
        statusType={managerError || error ? "error" : statusType}
      />
      <div className="content-container">
        {error && <div className="error-message">{error}</div>}
        <div className="card">
          <UsersHeaderCard {...view} />

          <UsersPaginationTop {...view} />

          <div
            className={`table-container ${loading ? "skeleton-table-container" : ""}`}
          >
            <table className="common-table">
              <UsersTableHead {...view} />
              <tbody>
                <UsersTableBody {...view} />
              </tbody>
            </table>
          </div>

          <UsersPaginationBottom {...view} />
        </div>
      </div>

      <UsersManagerModal {...view} />

      <UsersRolesModal {...view} />
    </div>
  );
}
