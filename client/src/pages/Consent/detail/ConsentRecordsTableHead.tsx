import type { useConsentDetailState } from "./useConsentDetailState";
import type { createConsentDetailTable } from "./createConsentDetailTable";

export function ConsentRecordsTableHead(
  props: Pick<
    ReturnType<typeof useConsentDetailState>,
    | "t"
    | "nameFilter"
    | "setNameFilter"
    | "typeFilter"
    | "setTypeFilter"
    | "statusFilter"
    | "setStatusFilter"
    | "dateFilter"
    | "setDateFilter"
  > &
    Pick<
      ReturnType<typeof createConsentDetailTable>,
      | "isAllSelected"
      | "isIndeterminate"
      | "handleSelectAll"
      | "isAutofillConsent"
      | "hasPendingRecipientDocument"
    >
) {
  const {
    dateFilter,
    handleSelectAll,
    hasPendingRecipientDocument,
    isAllSelected,
    isAutofillConsent,
    isIndeterminate,
    nameFilter,
    setDateFilter,
    setNameFilter,
    setStatusFilter,
    setTypeFilter,
    statusFilter,
    t,
    typeFilter,
  } = props;
  return (
    <>
      <thead>
        <tr>
          <th className="checkbox-column">
            <div className="column-filter">
              <div className="column-title">
                <span className="select-all-tooltip-text">
                  {t("consent.detail.table.selectAllTooltip")}
                </span>
              </div>
              <div className="column-search">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.5rem",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isIndeterminate;
                    }}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    className="checkbox-input"
                    title={t("consent.detail.table.selectAllTooltip")}
                  />
                  <span
                    style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}
                  >
                    {t("consent.detail.table.selectAll")}
                  </span>
                </div>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                <span>{t("consent.detail.table.recipientName")}</span>
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("consent.detail.table.searchName")}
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
                {t("consent.detail.table.email")}
              </div>
              <div className="column-search">
                <span className="column-info">
                  {t("consent.detail.table.contactInfo")}
                </span>
              </div>
            </div>
          </th>
          {isAutofillConsent && (
            <th>
              <div className="column-filter">
                <div className="column-title">
                  {t("consent.detail.table.recipientDocument")}
                </div>
                <div className="column-search">
                  {hasPendingRecipientDocument && (
                    <span className="column-info">
                      {t("consent.detail.recipientDocumentNotReady")}
                    </span>
                  )}
                </div>
              </div>
            </th>
          )}
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("consent.detail.table.type")}
              </div>
              <div className="column-search">
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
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
                {t("consent.detail.table.status")}
              </div>
              <div className="column-search">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="column-filter-select"
                >
                  <option value="">{t("consent.filters.all")}</option>
                  <option value="pending">
                    {t("consent.detail.status.pending")}
                  </option>
                  <option value="completed">
                    {t("consent.detail.status.completed")}
                  </option>
                  <option value="expired">
                    {t("consent.detail.status.expired")}
                  </option>
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                <span>{t("consent.detail.table.sentDate")}</span>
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
              <div className="column-title">
                {t("consent.detail.table.completedDate")}
              </div>
              <div className="column-search">
                <span className="column-info">
                  {t("consent.detail.table.whenConsentGiven")}
                </span>
              </div>
            </div>
          </th>
        </tr>
      </thead>
    </>
  );
}
