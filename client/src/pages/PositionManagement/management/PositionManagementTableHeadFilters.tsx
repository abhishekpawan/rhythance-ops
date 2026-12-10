import type { usePositionManagementState } from "./usePositionManagementState";

export function PositionManagementTableHeadFilters(
  props: Pick<
    ReturnType<typeof usePositionManagementState>,
    | "t"
    | "positionIdFilter"
    | "setPositionIdFilter"
    | "positionNumberFilter"
    | "setPositionNumberFilter"
    | "titleFilter"
    | "setTitleFilter"
    | "clientFilter"
    | "setClientFilter"
    | "dateFilter"
    | "setDateFilter"
  >
) {
  const {
    clientFilter,
    dateFilter,
    positionIdFilter,
    positionNumberFilter,
    setClientFilter,
    setDateFilter,
    setPositionIdFilter,
    setPositionNumberFilter,
    setTitleFilter,
    t,
    titleFilter,
  } = props;
  return (
    <>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.positionType")}
          </div>
          <div className="column-search">
            <div className="actions-info">
              <span className="actions-help-text">&nbsp;</span>
            </div>
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.positionId")}
          </div>
          <div className="column-search">
            <input
              type="text"
              placeholder={t(
                "positionManagement.placeholders.searchPositionId"
              )}
              value={positionIdFilter}
              onChange={(e) => setPositionIdFilter(e.target.value)}
              className="column-search-input"
            />
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.positionNumber")}
          </div>
          <div className="column-search">
            <input
              type="text"
              placeholder={t(
                "positionManagement.placeholders.searchPositionNumber"
              )}
              value={positionNumberFilter}
              onChange={(e) => setPositionNumberFilter(e.target.value)}
              className="column-search-input"
            />
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.title")}
          </div>
          <div className="column-search">
            <input
              type="text"
              placeholder={t("positionManagement.placeholders.searchTitle")}
              value={titleFilter}
              onChange={(e) => setTitleFilter(e.target.value)}
              className="column-search-input"
            />
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.client")}
          </div>
          <div className="column-search">
            <input
              type="text"
              placeholder={t("positionManagement.placeholders.searchClient")}
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="column-search-input"
            />
          </div>
        </div>
      </th>
      <th>
        <div className="column-filter">
          <div className="column-title">
            {t("positionManagement.columns.startDate")}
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
    </>
  );
}
