import type { useClientListState } from "./useClientListState";
import { useLanguage } from "../../../contexts/language/language-provider";

export function ClientTableHead(
  props: Pick<
    ReturnType<typeof useClientListState>,
    | "companyNameFilter"
    | "setCompanyNameFilter"
    | "shortCodeFilter"
    | "setShortCodeFilter"
    | "listNameFilter"
    | "setListNameFilter"
    | "listNameFilterOptions"
    | "contactFilter"
    | "setContactFilter"
    | "emailFilter"
    | "setEmailFilter"
    | "mobileFilter"
    | "setMobileFilter"
    | "paymentMethodFilter"
    | "setPaymentMethodFilter"
    | "paymentCycleFilter"
    | "setPaymentCycleFilter"
  >
) {
  const {
    companyNameFilter,
    contactFilter,
    emailFilter,
    listNameFilter,
    listNameFilterOptions,
    mobileFilter,
    paymentCycleFilter,
    paymentMethodFilter,
    setCompanyNameFilter,
    setContactFilter,
    setEmailFilter,
    setListNameFilter,
    setMobileFilter,
    setPaymentCycleFilter,
    setPaymentMethodFilter,
    setShortCodeFilter,
    shortCodeFilter,
  } = props;
  const { t } = useLanguage();
  return (
    <>
      <thead>
        <tr>
          <th className="status-th">
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.status")}
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.companyName")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.list.placeholders.searchCompany"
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
                    "clientManagement.list.placeholders.searchCode"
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
                <select
                  value={listNameFilter}
                  onChange={(e) => setListNameFilter(e.target.value)}
                  className="column-search-input"
                >
                  <option value="">{t("common.all")}</option>
                  {listNameFilterOptions.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.primaryContact")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.list.placeholders.searchContact"
                  )}
                  value={contactFilter}
                  onChange={(e) => setContactFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.primaryEmail")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.list.placeholders.searchEmail"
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
                {t("clientManagement.list.columns.primaryMobile")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.list.placeholders.searchMobile"
                  )}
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
                {t("clientManagement.list.columns.paymentMethod")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.list.placeholders.searchMethod"
                  )}
                  value={paymentMethodFilter}
                  onChange={(e) => setPaymentMethodFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.paymentCycle")}
              </div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder={t(
                    "clientManagement.list.placeholders.searchCycle"
                  )}
                  value={paymentCycleFilter}
                  onChange={(e) => setPaymentCycleFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">
                {t("clientManagement.list.columns.actions")}
              </div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">
                    {t("clientManagement.list.columns.actionsHelp")}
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
