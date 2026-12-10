import "../../styles/pages/PositionManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";
import { usePositionDraftsState } from "./drafts/usePositionDraftsState";
import { usePositionDraftsFetch } from "./drafts/usePositionDraftsFetch";
import { createPositionDraftsHandlers } from "./drafts/createPositionDraftsHandlers";
import { usePositionDraftsEffects } from "./drafts/usePositionDraftsEffects";
import { PositionDraftsHeader } from "./drafts/PositionDraftsHeader";
import { PositionDraftsCardHeader } from "./drafts/PositionDraftsCardHeader";
import { Pagination } from "../../components/Pagination";
import { positionPaginationLabels } from "./positionPaginationLabels";
import { PositionDraftsTableHead } from "./drafts/PositionDraftsTableHead";
import { PositionDraftsTableBody } from "./drafts/PositionDraftsTableBody";
import { PositionDraftsDeleteModal } from "./drafts/PositionDraftsDeleteModal";

// Enhanced interface for PositionDraft to include creator/updater info
// interface PositionDraft {
//   id: string;
//   userId: string;
//   title?: string;
//   clientName?: string;
//   positionCode?: string;
//   positionNumber?: string;
//   startDate?: string;
//   showOnJobPortal?: boolean;
//   createdAt: string;
//   lastUpdated: string;
//   createdByUserId: string;
//   updatedAt: string;
//   updatedByUserId: string;
//   creatorDetails?: {
//     id: string;
//     email?: string;
//     name: string;
//     userType: string;
//     createdAt: string;
//   } | null;
//   updaterDetails?: {
//     id: string;
//     email?: string;
//     name: string;
//     userType: string;
//     updatedAt: string;
//   } | null;
// }

export function PositionDrafts() {
  const r_usePositionDraftsState = usePositionDraftsState();
  const r_usePositionDraftsFetch = usePositionDraftsFetch({
    ...r_usePositionDraftsState,
  });
  const r_createPositionDraftsHandlers = createPositionDraftsHandlers({
    ...r_usePositionDraftsState,
  });
  const r_usePositionDraftsEffects = usePositionDraftsEffects({
    ...r_usePositionDraftsFetch,
    ...r_usePositionDraftsState,
  });
  const view1 = {
    ...r_usePositionDraftsState,
    ...r_usePositionDraftsFetch,
    ...r_createPositionDraftsHandlers,
    ...r_usePositionDraftsEffects,
  };
  const { error } = view1;
  const view = view1;
  const paginationWords = positionPaginationLabels(
    view.t,
    view.pagination,
    "drafts"
  );

  return (
    <div className="page-container">
      <PositionDraftsHeader {...view} />

      <div className="content-container">
        {error && <div className="error-message">{error}</div>}

        <div className="card">
          <PositionDraftsCardHeader {...view} />

          {/* Pagination Controls - Top */}
          <Pagination
            position="top"
            pagination={view.pagination}
            labels={paginationWords.labels}
            onLimitChange={view.handleLimitChange}
          />

          <div className="table-container">
            <table className="common-table">
              <PositionDraftsTableHead {...view} />
              <PositionDraftsTableBody {...view} />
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

      <PositionDraftsDeleteModal {...view} />
    </div>
  );
}
