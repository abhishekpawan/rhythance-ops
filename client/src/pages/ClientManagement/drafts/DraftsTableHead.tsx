import type { useClientDraftsState } from "./useClientDraftsState";
import { useLanguage } from "../../../contexts/language/language-provider";

export function DraftsTableHead(
  props: Pick<
    ReturnType<typeof useClientDraftsState>,
    | "companyNameFilter"
    | "setCompanyNameFilter"
    | "shortCodeFilter"
    | "setShortCodeFilter"
    | "listNameFilter"
    | "setListNameFilter"
    | "contactPersonFilter"
    | "setContactPersonFilter"
    | "createdDateFilter"
    | "setCreatedDateFilter"
    | "dateFilter"
    | "setDateFilter"
  >
) {
  const {
    companyNameFilter,
    contactPersonFilter,
    createdDateFilter,
    dateFilter,
    listNameFilter,
    setCompanyNameFilter,
    setContactPersonFilter,
    setCreatedDateFilter,
    setDateFilter,
    setListNameFilter,
    setShortCodeFilter,
    shortCodeFilter,
  } = props;
  const { t } = useLanguage();
  return (
    <>
      <thead>
        <tr>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.companyName")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.drafts.placeholders.searchCompanyName"
                  )}
                  value={companyNameFilter}
                  onChange={(e) => setCompanyNameFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.shortCode")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.drafts.placeholders.searchShortCode"
                  )}
                  value={shortCodeFilter}
                  onChange={(e) => setShortCodeFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.listName")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.drafts.placeholders.searchListName"
                  )}
                  value={listNameFilter}
                  onChange={(e) => setListNameFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.drafts.columns.contactPerson")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.drafts.placeholders.searchContactPerson"
                  )}
                  value={contactPersonFilter}
                  onChange={(e) => setContactPersonFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.drafts.columns.createdAt")}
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
                {t("clientManagement.drafts.columns.lastUpdated")}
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
            {" "}
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.actions")}
              </div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">
                    {t("clientManagement.drafts.columns.actionsHelp")}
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
