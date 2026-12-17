import type { useUsersState } from "./useUsersState";

export function UsersTableHead(
  props: Pick<
    ReturnType<typeof useUsersState>,
    | "t"
    | "nameFilter"
    | "setNameFilter"
    | "emailFilter"
    | "setEmailFilter"
    | "mobileFilter"
    | "setMobileFilter"
    | "userRoleFilter"
    | "setUserRoleFilter"
    | "roleFilterOptions"
    | "emailVerifiedFilter"
    | "setEmailVerifiedFilter"
    | "managerIdFilter"
    | "setManagerIdFilter"
    | "managerOptions"
  >
) {
  const {
    emailFilter,
    emailVerifiedFilter,
    managerIdFilter,
    managerOptions,
    mobileFilter,
    nameFilter,
    roleFilterOptions,
    setEmailFilter,
    setEmailVerifiedFilter,
    setManagerIdFilter,
    setMobileFilter,
    setNameFilter,
    setUserRoleFilter,
    t,
    userRoleFilter,
  } = props;
  return (
    <>
      <thead>
        <tr>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("userManagement.columns.name")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("userManagement.placeholders.searchName")}
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("userManagement.columns.email")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("userManagement.placeholders.searchEmail")}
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
                {t("userManagement.columns.phone")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("userManagement.placeholders.searchPhone")}
                  value={mobileFilter}
                  onChange={(e) => setMobileFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("userManagement.columns.userRole")}
              </div>
              <div className="column-search">
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="">
                    {t("userManagement.filters.allUserRoles")}
                  </option>
                  {roleFilterOptions.map((role) => (
                    <option key={role} value={role}>
                      {t(`roles.${role}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("userManagement.columns.emailVerified")}
              </div>
              <div className="column-search">
                <select
                  value={emailVerifiedFilter}
                  onChange={(e) => setEmailVerifiedFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="">
                    {t("userManagement.filters.allEmailStatus")}
                  </option>
                  <option value="true">
                    {t("userManagement.status.verified")}
                  </option>
                  <option value="false">
                    {t("userManagement.status.notVerified")}
                  </option>
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("userManagement.columns.managerNames")}
              </div>
              <div className="column-search">
                <select
                  value={managerIdFilter}
                  onChange={(e) => setManagerIdFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="">
                    {t("userManagement.filters.allManagers")}
                  </option>
                  {managerOptions.map((opt) => (
                    <option key={opt.id} value={String(opt.value)}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter no-filter">
              <div className="column-title">
                {t("userManagement.columns.createdAt")}
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter no-filter">
              <div className="column-title">
                {t("userManagement.columns.lastSignIn")}
              </div>
            </div>
          </th>
        </tr>
      </thead>
    </>
  );
}
