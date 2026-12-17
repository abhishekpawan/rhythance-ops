import "../../styles/pages/JobSeekerManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";

import { useManagementState } from "./management/useManagementState";
import { useManagementData } from "./management/useManagementData";
import { createManagementHelpers } from "./management/createManagementHelpers";
import { createManagementHandlers } from "./management/createManagementHandlers";
import { ManagementHeader } from "./management/ManagementHeader";
import { ManagementFilterHeader } from "./management/ManagementFilterHeader";
import { Pagination } from "../../components/Pagination";
import { jobseekerPaginationLabels } from "./jobseekerPaginationLabels";
import { ManagementTableHead } from "./management/ManagementTableHead";
import { ManagementTableBody } from "./management/ManagementTableBody";
import { ManagementModals } from "./management/ManagementModals";

export function JobSeekerManagement() {
  const r_useManagementState = useManagementState();
  const r_useManagementData = useManagementData({ ...r_useManagementState });
  const r_createManagementHelpers = createManagementHelpers({
    ...r_useManagementState,
  });
  const r_createManagementHandlers = createManagementHandlers({
    ...r_useManagementState,
    ...r_useManagementData,
  });
  const view1 = {
    ...r_useManagementState,
    ...r_useManagementData,
    ...r_createManagementHelpers,
    ...r_createManagementHandlers,
  };
  const { loading } = view1;
  const view = view1;
  const paginationWords = jobseekerPaginationLabels(
    view.t,
    view.pagination,
    "list"
  );

  return (
    <div className="page-container">
      <ManagementHeader {...view} />

      <div className="content-container">
        <div className="card">
          <ManagementFilterHeader {...view} />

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
              <ManagementTableHead {...view} />
              <ManagementTableBody {...view} />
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

      <ManagementModals {...view} />
    </div>
  );
}
