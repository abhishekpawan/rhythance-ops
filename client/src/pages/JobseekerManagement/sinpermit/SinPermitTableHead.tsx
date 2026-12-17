import type { useSinPermitState } from "./useSinPermitState";

export function SinPermitTableHead(
  props: Pick<
    ReturnType<typeof useSinPermitState>,
    | "t"
    | "nameFilter"
    | "setNameFilter"
    | "emailFilter"
    | "setEmailFilter"
    | "phoneFilter"
    | "setPhoneFilter"
    | "sinNumberFilter"
    | "setSinNumberFilter"
    | "sinExpiryFilter"
    | "setSinExpiryFilter"
    | "workPermitUciFilter"
    | "setWorkPermitUciFilter"
    | "workPermitExpiryFilter"
    | "setWorkPermitExpiryFilter"
    | "sinExpiryStatusFilter"
    | "setSinExpiryStatusFilter"
    | "workPermitExpiryStatusFilter"
    | "setWorkPermitExpiryStatusFilter"
  >
) {
  const {
    emailFilter,
    nameFilter,
    phoneFilter,
    setEmailFilter,
    setNameFilter,
    setPhoneFilter,
    setSinExpiryFilter,
    setSinExpiryStatusFilter,
    setSinNumberFilter,
    setWorkPermitExpiryFilter,
    setWorkPermitExpiryStatusFilter,
    setWorkPermitUciFilter,
    sinExpiryFilter,
    sinExpiryStatusFilter,
    sinNumberFilter,
    t,
    workPermitExpiryFilter,
    workPermitExpiryStatusFilter,
    workPermitUciFilter,
  } = props;
  return (
    <>
      <thead>
        <tr>
          <th className="status-th">
            <div className="column-filter">
              <div className="column-title">
                {t("sinWorkPermitManagement.columns.activityStatus")}
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("sinWorkPermitManagement.columns.name")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "sinWorkPermitManagement.placeholders.searchName"
                  )}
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
                {t("sinWorkPermitManagement.columns.email")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "sinWorkPermitManagement.placeholders.searchEmail"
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
                {t("sinWorkPermitManagement.columns.phone")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "sinWorkPermitManagement.placeholders.searchPhone"
                  )}
                  value={phoneFilter}
                  onChange={(e) => setPhoneFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("sinWorkPermitManagement.columns.sinNumber")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "sinWorkPermitManagement.placeholders.searchSinNumber"
                  )}
                  value={sinNumberFilter}
                  onChange={(e) => setSinNumberFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("sinWorkPermitManagement.columns.sinExpiry")}
              </div>
              <div className="column-search">
                <div className="date-picker-wrapper">
                  <input
                    type="date"
                    value={sinExpiryFilter}
                    onChange={(e) => setSinExpiryFilter(e.target.value)}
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
                {t("sinWorkPermitManagement.columns.workPermitUci")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "sinWorkPermitManagement.placeholders.searchWorkPermitUci"
                  )}
                  value={workPermitUciFilter}
                  onChange={(e) => setWorkPermitUciFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("sinWorkPermitManagement.columns.workPermitExpiry")}
              </div>
              <div className="column-search">
                <div className="date-picker-wrapper">
                  <input
                    type="date"
                    value={workPermitExpiryFilter}
                    onChange={(e) => setWorkPermitExpiryFilter(e.target.value)}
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
                {t("sinWorkPermitManagement.columns.sinExpiryStatus")}
              </div>
              <div className="column-search">
                <select
                  value={sinExpiryStatusFilter}
                  onChange={(e) => setSinExpiryStatusFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="all">
                    {t("sinWorkPermitManagement.filters.allStatuses")}
                  </option>
                  <option value="expired">
                    {t("sinWorkPermitManagement.filters.expired")}
                  </option>
                  <option value="expiring-30">
                    {t("sinWorkPermitManagement.filters.expiringUnder30")}
                  </option>
                  <option value="expiring-60">
                    {t("sinWorkPermitManagement.filters.expiringUnder60")}
                  </option>
                  <option value="expiring-90">
                    {t("sinWorkPermitManagement.filters.expiringUnder90")}
                  </option>
                  <option value="expiring-after-90">
                    {t("sinWorkPermitManagement.filters.expiringAfter90")}
                  </option>
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("sinWorkPermitManagement.columns.workPermitExpiryStatus")}
              </div>
              <div className="column-search">
                <select
                  value={workPermitExpiryStatusFilter}
                  onChange={(e) =>
                    setWorkPermitExpiryStatusFilter(e.target.value)
                  }
                  className="column-filter-select"
                >
                  <option value="all">
                    {t("sinWorkPermitManagement.filters.allStatuses")}
                  </option>
                  <option value="expired">
                    {t("sinWorkPermitManagement.filters.expired")}
                  </option>
                  <option value="expiring-30">
                    {t("sinWorkPermitManagement.filters.expiringUnder30")}
                  </option>
                  <option value="expiring-60">
                    {t("sinWorkPermitManagement.filters.expiringUnder60")}
                  </option>
                  <option value="expiring-90">
                    {t("sinWorkPermitManagement.filters.expiringUnder90")}
                  </option>
                  <option value="expiring-after-90">
                    {t("sinWorkPermitManagement.filters.expiringAfter90")}
                  </option>
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("sinWorkPermitManagement.columns.actions")}
              </div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">
                    {t("sinWorkPermitManagement.actions.helpText")}
                  </span>
                </div>
              </div>
            </div>
          </th>
        </tr>
      </thead>
    </>
  );
}
