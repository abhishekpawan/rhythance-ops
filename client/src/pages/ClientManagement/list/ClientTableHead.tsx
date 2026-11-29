import type { useClientListState } from "./useClientListState";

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
  return (
    <>
      <thead>
        <tr>
          <th className="status-th">
            <div className="column-filter">
              <div className="column-title">Status</div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Company Name</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search company..."
                  value={companyNameFilter}
                  onChange={(e) => setCompanyNameFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Short Code</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search code..."
                  value={shortCodeFilter}
                  onChange={(e) => setShortCodeFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">List Name</div>
              <div className="column-search">
                <select
                  value={listNameFilter}
                  onChange={(e) => setListNameFilter(e.target.value)}
                  className="column-search-input"
                >
                  <option value="">All</option>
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
              <div className="column-title">Primary Contact</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search contact..."
                  value={contactFilter}
                  onChange={(e) => setContactFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Primary Email</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search email..."
                  value={emailFilter}
                  onChange={(e) => setEmailFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Primary Mobile</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search mobile..."
                  value={mobileFilter}
                  onChange={(e) => setMobileFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Payment Method</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search method..."
                  value={paymentMethodFilter}
                  onChange={(e) => setPaymentMethodFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Payment Cycle</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search cycle..."
                  value={paymentCycleFilter}
                  onChange={(e) => setPaymentCycleFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Actions</div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">View • Edit</span>
                </div>
              </div>
            </div>
          </th>
        </tr>
      </thead>
    </>
  );
}
