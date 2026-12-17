import { jobseekerOptionLabel } from "../../../utils/jobseekerDisplay";
import { EXPERIENCE_LEVELS } from "../../../constants/formOptions";
import type { useManagementState } from "./useManagementState";

export function ManagementTableHead(
  props: Pick<
    ReturnType<typeof useManagementState>,
    | "t"
    | "statusFilter"
    | "setStatusFilter"
    | "nameFilter"
    | "setNameFilter"
    | "emailFilter"
    | "setEmailFilter"
    | "phoneFilter"
    | "setPhoneFilter"
    | "locationFilter"
    | "setLocationFilter"
    | "employeeIdFilter"
    | "setEmployeeIdFilter"
    | "experienceFilter"
    | "setExperienceFilter"
    | "dateFilter"
    | "setDateFilter"
  >
) {
  const {
    dateFilter,
    emailFilter,
    employeeIdFilter,
    experienceFilter,
    locationFilter,
    nameFilter,
    phoneFilter,
    setDateFilter,
    setEmailFilter,
    setEmployeeIdFilter,
    setExperienceFilter,
    setLocationFilter,
    setNameFilter,
    setPhoneFilter,
    setStatusFilter,
    statusFilter,
    t,
  } = props;
  return (
    <>
      <thead>
        <tr>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("jobseekerManagement.columns.status")}
              </div>
              <div className="column-search">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="all">
                    {t("jobseekerManagement.filters.allStatuses")}
                  </option>
                  <option value="pending">
                    {t("jobseekerManagement.status.pending")}
                  </option>
                  <option value="verified">
                    {t("jobseekerManagement.status.verified")}
                  </option>
                  <option value="rejected">
                    {t("jobseekerManagement.status.rejected")}
                  </option>
                  <option value="need-attention">
                    {t("jobseekerManagement.status.needsAttention")}
                  </option>
                </select>
              </div>
            </div>
          </th>
          <th className="status-th">
            <div className="column-filter">
              <div className="column-title">
                {t("jobseekerManagement.columns.activityStatus")}
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("jobseekerManagement.columns.name")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("jobseekerManagement.placeholders.searchName")}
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
                {t("jobseekerManagement.columns.email")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "jobseekerManagement.placeholders.searchEmail"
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
                {t("jobseekerManagement.columns.phone")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "jobseekerManagement.placeholders.searchPhone"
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
                {t("jobseekerManagement.columns.location")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "jobseekerManagement.placeholders.searchLocation"
                  )}
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("jobseekerManagement.columns.employeeId")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "jobseekerManagement.placeholders.searchEmployeeId"
                  )}
                  value={employeeIdFilter}
                  onChange={(e) => setEmployeeIdFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("jobseekerManagement.columns.experience")}
              </div>
              <div className="column-search">
                <select
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="all">
                    {t("jobseekerManagement.filters.allExperience")}
                  </option>
                  {EXPERIENCE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {jobseekerOptionLabel("experience", level, t)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("jobseekerManagement.columns.joinedDate")}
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
                {t("jobseekerManagement.columns.actions")}
              </div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">
                    {t("jobseekerManagement.actions.helpText")}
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
