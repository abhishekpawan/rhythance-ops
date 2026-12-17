import "../../styles/pages/JobSeekerManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";

import { useSinPermitState } from "./sinpermit/useSinPermitState";
import { useSinPermitData } from "./sinpermit/useSinPermitData";
import { createSinPermitHandlers } from "./sinpermit/createSinPermitHandlers";
import { SinPermitHeader } from "./sinpermit/SinPermitHeader";
import { SinPermitFilterHeader } from "./sinpermit/SinPermitFilterHeader";
import { Pagination } from "../../components/Pagination";
import { jobseekerPaginationLabels } from "./jobseekerPaginationLabels";
import { SinPermitTableHead } from "./sinpermit/SinPermitTableHead";
import { SinPermitTableBody } from "./sinpermit/SinPermitTableBody";

export function SinWorkPermitManagement() {
  const r_useSinPermitState = useSinPermitState();
  const r_useSinPermitData = useSinPermitData({ ...r_useSinPermitState });
  const r_createSinPermitHandlers = createSinPermitHandlers({
    ...r_useSinPermitState,
  });
  const view1 = {
    ...r_useSinPermitState,
    ...r_useSinPermitData,
    ...r_createSinPermitHandlers,
  };
  const { loading } = view1;
  const view = view1;
  const paginationWords = jobseekerPaginationLabels(
    view.t,
    view.pagination,
    "sin"
  );

  return (
    <div className="page-container">
      <SinPermitHeader {...view} />

      <div className="content-container">
        <div className="card">
          <SinPermitFilterHeader {...view} />

          <Pagination
            position="top"
            pagination={view.pagination}
            labels={paginationWords.labels}
            onLimitChange={view.handleLimitChange}
          />

          <div
            className={`table-container ${
              loading ? "skeleton-table-container" : ""
            }`}
          >
            <table className="common-table">
              <SinPermitTableHead {...view} />
              <SinPermitTableBody {...view} />
            </table>
          </div>

          {!loading && (
            <Pagination
              position="bottom"
              pagination={view.pagination}
              labels={paginationWords.labels}
              onPageChange={view.handlePageChange}
              pageLabel={paginationWords.pageLabel}
            />
          )}
        </div>
      </div>
    </div>
  );
}
