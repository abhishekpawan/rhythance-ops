import type { usePositionDraftsState } from "./usePositionDraftsState";

export function PositionDraftsTableHead(
  props: Pick<
    ReturnType<typeof usePositionDraftsState>,
    | "t"
    | "titleFilter"
    | "setTitleFilter"
    | "clientFilter"
    | "setClientFilter"
    | "positionIdFilter"
    | "setPositionIdFilter"
    | "positionCodeFilter"
    | "setPositionCodeFilter"
    | "startDateFilter"
    | "setStartDateFilter"
    | "createdDateFilter"
    | "setCreatedDateFilter"
    | "dateFilter"
    | "setDateFilter"
    | "creatorFilter"
    | "setCreatorFilter"
    | "updaterFilter"
    | "setUpdaterFilter"
  >
) {
  const {
    clientFilter,
    createdDateFilter,
    creatorFilter,
    dateFilter,
    positionCodeFilter,
    positionIdFilter,
    setClientFilter,
    setCreatedDateFilter,
    setCreatorFilter,
    setDateFilter,
    setPositionCodeFilter,
    setPositionIdFilter,
    setStartDateFilter,
    setTitleFilter,
    setUpdaterFilter,
    startDateFilter,
    t,
    titleFilter,
    updaterFilter,
  } = props;
  return (
    <>
      <thead>
        <tr>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("positionDrafts.table.title")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("positionDrafts.table.searchTitle")}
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
                {t("positionDrafts.table.client")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("positionDrafts.table.searchClient")}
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
                {t("positionDrafts.table.positionId")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("positionDrafts.table.searchPositionId")}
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
                {t("positionDrafts.table.positionCode")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("positionDrafts.table.searchPositionCode")}
                  value={positionCodeFilter}
                  onChange={(e) => setPositionCodeFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("positionDrafts.table.startDate")}
              </div>
              <div className="column-search">
                <div className="date-picker-wrapper">
                  <input
                    type="date"
                    value={startDateFilter}
                    onChange={(e) => setStartDateFilter(e.target.value)}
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
                {t("positionDrafts.table.createdAt")}
              </div>
              <div className="column-search">
                <div className="date-picker-wrapper">
                  <input
                    type="date"
                    value={createdDateFilter}
                    onChange={(e) => setCreatedDateFilter(e.target.value)}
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
                {t("positionDrafts.table.lastUpdated")}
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
                {t("positionDrafts.table.createdBy")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("positionDrafts.table.searchCreator")}
                  value={creatorFilter}
                  onChange={(e) => setCreatorFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("positionDrafts.table.lastUpdatedBy")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t("positionDrafts.table.searchUpdater")}
                  value={updaterFilter}
                  onChange={(e) => setUpdaterFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("positionDrafts.table.actions")}
              </div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">
                    {t("positionDrafts.table.actionsHelp")}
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
