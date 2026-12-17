import "../../styles/pages/JobSeekerManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";

import { useDraftsState } from "./drafts/useDraftsState";
import { useDraftsData } from "./drafts/useDraftsData";
import { createDraftsHandlers } from "./drafts/createDraftsHandlers";
import { DraftsHeader } from "./drafts/DraftsHeader";
import { DraftsError } from "./drafts/DraftsError";
import { DraftsFilterHeader } from "./drafts/DraftsFilterHeader";
import { Pagination } from "../../components/Pagination";
import { jobseekerPaginationLabels } from "../JobseekerManagement/jobseekerPaginationLabels";
import { DraftsTable } from "./drafts/DraftsTable";
import { DraftsDeleteModal } from "./drafts/DraftsDeleteModal";

export function JobseekerDrafts() {
  const r_useDraftsState = useDraftsState();
  const r_useDraftsData = useDraftsData({ ...r_useDraftsState });
  const r_createDraftsHandlers = createDraftsHandlers({ ...r_useDraftsState });
  const view1 = {
    ...r_useDraftsState,
    ...r_useDraftsData,
    ...r_createDraftsHandlers,
  };

  const view = view1;
  const paginationWords = jobseekerPaginationLabels(
    view.t,
    view.pagination,
    "drafts"
  );

  return (
    <div className="page-container">
      <DraftsHeader {...view} />

      <div className="content-container">
        <DraftsError {...view} />

        <div className="card">
          <DraftsFilterHeader {...view} />

          <Pagination
            position="top"
            pagination={view.pagination}
            labels={paginationWords.labels}
            onLimitChange={view.handleLimitChange}
          />

          <DraftsTable {...view} />

          {!view.loading && (
            <Pagination
              position="bottom"
              pagination={view.pagination}
              labels={paginationWords.labels}
              onPageChange={view.handlePageChange}
            />
          )}
        </div>
      </div>

      <DraftsDeleteModal {...view} />
    </div>
  );
}
