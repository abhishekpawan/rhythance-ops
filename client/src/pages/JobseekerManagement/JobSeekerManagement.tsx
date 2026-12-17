import "../../styles/pages/JobSeekerManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";

import { useManagementState } from "./management/useManagementState";
import { useManagementData } from "./management/useManagementData";
import { createManagementHelpers } from "./management/createManagementHelpers";
import { createManagementHandlers } from "./management/createManagementHandlers";
import { ManagementHeader } from "./management/ManagementHeader";
import { ManagementFilterHeader } from "./management/ManagementFilterHeader";
import { ManagementPaginationTop } from "./management/ManagementPaginationTop";
import { ManagementTableHead } from "./management/ManagementTableHead";
import { ManagementTableBody } from "./management/ManagementTableBody";
import { ManagementPaginationBottom } from "./management/ManagementPaginationBottom";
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

  return (
    <div className="page-container">
      <ManagementHeader {...view} />

      <div className="content-container">
        <div className="card">
          <ManagementFilterHeader {...view} />

          <ManagementPaginationTop {...view} />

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

          <ManagementPaginationBottom {...view} />
        </div>
      </div>

      <ManagementModals {...view} />
    </div>
  );
}
