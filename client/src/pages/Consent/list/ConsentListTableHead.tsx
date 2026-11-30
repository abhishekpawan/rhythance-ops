import type { useConsentListState } from "./useConsentListState";

export function ConsentListTableHead(
  props: Pick<
    ReturnType<typeof useConsentListState>,
    | "t"
    | "fileNameFilter"
    | "setFileNameFilter"
    | "uploaderFilter"
    | "setUploaderFilter"
    | "recipientTypeFilter"
    | "setRecipientTypeFilter"
    | "statusFilter"
    | "setStatusFilter"
    | "dateFilter"
    | "setDateFilter"
  >
) {
  const {
    dateFilter,
    fileNameFilter,
    recipientTypeFilter,
    setDateFilter,
    setFileNameFilter,
    setRecipientTypeFilter,
    setStatusFilter,
    setUploaderFilter,
    statusFilter,
    t,
    uploaderFilter,
  } = props;
  return (
    <>
      <thead>
        <tr>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("consent.table.documentName")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("consent.table.searchDocument")}
                  value={fileNameFilter}
                  onChange={(e) => setFileNameFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("consent.table.uploadedBy")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("consent.table.searchUploader")}
                  value={uploaderFilter}
                  onChange={(e) => setUploaderFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("consent.table.recipientType")}
              </div>
              <div className="column-search">
                <select
                  value={recipientTypeFilter}
                  onChange={(e) => setRecipientTypeFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="">{t("consent.filters.all")}</option>
                  <option value="client">{t("consent.filters.client")}</option>
                  <option value="jobseeker_profile">
                    {t("consent.filters.jobseeker")}
                  </option>
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("consent.table.consentType")}
              </div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">
                    {t("consent.table.viewDetails")}
                  </span>
                </div>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">{t("consent.table.status")}</div>
              <div className="column-search">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="">{t("consent.filters.all")}</option>
                  <option value="active">{t("consent.filters.active")}</option>
                  <option value="inactive">
                    {t("consent.filters.inactive")}
                  </option>
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("consent.table.consentStatus")}
              </div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">
                    {t("consent.table.completedTotal")}
                  </span>
                </div>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("consent.table.createdDate")}
              </div>
              <div className="column-search">
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="date-picker-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">{t("consent.table.actions")}</div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">
                    {t("consent.table.viewDetails")}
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
