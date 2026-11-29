import type { useClientDraftsState } from "./useClientDraftsState";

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
  return (
    <>
      <thead>
        <tr>
          <th>
            <div className="column-filter">
              <div className="column-title">Company Name</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search company name..."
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
                  placeholder="Search short code..."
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
                <input
                  type="text"
                  placeholder="Search list name..."
                  value={listNameFilter}
                  onChange={(e) => setListNameFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Contact Person</div>
              <div className="column-search">
                <input
                  type="text"
                  placeholder="Search contact person..."
                  value={contactPersonFilter}
                  onChange={(e) => setContactPersonFilter(e.target.value)}
                  className="column-search-input"
                />
              </div>
            </div>
          </th>
          <th>
            <div className="column-filter">
              <div className="column-title">Created at</div>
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
              <div className="column-title">Last Updated</div>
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
              <div className="column-title">Actions</div>
              <div className="column-search">
                <div className="actions-info">
                  <span className="actions-help-text">Edit • Delete</span>
                </div>
              </div>
            </div>
          </th>
        </tr>
      </thead>
    </>
  );
}
