import "../../styles/pages/JobSeekerManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";

import { useSinPermitState } from "./sinpermit/useSinPermitState";
import { useSinPermitData } from "./sinpermit/useSinPermitData";
import { createSinPermitHandlers } from "./sinpermit/createSinPermitHandlers";
import { SinPermitHeader } from "./sinpermit/SinPermitHeader";
import { SinPermitFilterHeader } from "./sinpermit/SinPermitFilterHeader";
import { SinPermitPaginationTop } from "./sinpermit/SinPermitPaginationTop";
import { SinPermitTableHead } from "./sinpermit/SinPermitTableHead";
import { SinPermitTableBody } from "./sinpermit/SinPermitTableBody";
import { SinPermitPaginationBottom } from "./sinpermit/SinPermitPaginationBottom";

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

  return (
    <div className="page-container">
      <SinPermitHeader {...view} />

      <div className="content-container">
        <div className="card">
          <SinPermitFilterHeader {...view} />

          <SinPermitPaginationTop {...view} />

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

          <SinPermitPaginationBottom {...view} />
        </div>
      </div>
    </div>
  );
}
