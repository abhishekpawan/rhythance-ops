import "../../styles/pages/PositionManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";
import { usePositionManagementState } from "./management/usePositionManagementState";
import { createPositionManagementConvert } from "./management/createPositionManagementConvert";
import { usePositionManagementFetch } from "./management/usePositionManagementFetch";
import { createPositionManagementHandlers } from "./management/createPositionManagementHandlers";
import { usePositionManagementEffects } from "./management/usePositionManagementEffects";
import { PositionManagementHeader } from "./management/PositionManagementHeader";
import { PositionManagementCardHeader } from "./management/PositionManagementCardHeader";
import { Pagination } from "../../components/Pagination";
import { positionPaginationLabels } from "./positionPaginationLabels";
import { PositionManagementTableHeadFilters } from "./management/PositionManagementTableHeadFilters";
import { PositionManagementTableHeadColumns } from "./management/PositionManagementTableHeadColumns";
import { PositionManagementTableBody } from "./management/PositionManagementTableBody";
import { PositionManagementDeleteModal } from "./management/PositionManagementDeleteModal";
import { PositionManagementEditModal } from "./management/PositionManagementEditModal";

export function PositionManagement() {
  const r_usePositionManagementState = usePositionManagementState();
  const r_createPositionManagementConvert = createPositionManagementConvert();
  const r_usePositionManagementFetch = usePositionManagementFetch({
    ...r_usePositionManagementState,
    ...r_createPositionManagementConvert,
  });
  const r_createPositionManagementHandlers = createPositionManagementHandlers({
    ...r_usePositionManagementState,
    ...r_usePositionManagementFetch,
  });
  const r_usePositionManagementEffects = usePositionManagementEffects({
    ...r_usePositionManagementState,
    ...r_usePositionManagementFetch,
  });
  const view1 = {
    ...r_usePositionManagementState,
    ...r_createPositionManagementConvert,
    ...r_usePositionManagementFetch,
    ...r_createPositionManagementHandlers,
    ...r_usePositionManagementEffects,
  };
  const { error, message } = view1;
  const view = view1;
  const paginationWords = positionPaginationLabels(
    view.t,
    view.pagination,
    "list"
  );

  return (
    <div className="page-container">
      <PositionManagementHeader {...view} />

      <div className="content-container">
        {error && <div className="error-message">{error}</div>}
        {message && <div className="success-message">{message}</div>}

        <div className="card">
          <PositionManagementCardHeader {...view} />

          {/* Pagination Controls - Top */}
          <Pagination
            position="top"
            pagination={view.pagination}
            labels={paginationWords.labels}
            onLimitChange={view.handleLimitChange}
          />

          <div className="table-container">
            <table className="common-table">
              <thead>
                <tr>
                  <PositionManagementTableHeadFilters {...view} />
                  <PositionManagementTableHeadColumns {...view} />
                </tr>
              </thead>
              <PositionManagementTableBody {...view} />
            </table>
          </div>

          {/* Pagination Controls - Bottom */}
          {!view.loading && (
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

      {/* Delete Confirmation Modal */}
      <PositionManagementDeleteModal {...view} />

      {/* Edit Confirmation Modal */}
      <PositionManagementEditModal {...view} />
    </div>
  );
}
