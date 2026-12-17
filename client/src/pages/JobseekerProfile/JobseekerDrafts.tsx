import "../../styles/pages/JobSeekerManagement.css";
import "../../styles/components/header.css";
import "../../styles/components/CommonTable.css";

import { useDraftsState } from "./drafts/useDraftsState";
import { useDraftsData } from "./drafts/useDraftsData";
import { createDraftsHandlers } from "./drafts/createDraftsHandlers";
import { DraftsHeader } from "./drafts/DraftsHeader";
import { DraftsError } from "./drafts/DraftsError";
import { DraftsFilterHeader } from "./drafts/DraftsFilterHeader";
import { DraftsPaginationTop } from "./drafts/DraftsPaginationTop";
import { DraftsTable } from "./drafts/DraftsTable";
import { DraftsPaginationBottom } from "./drafts/DraftsPaginationBottom";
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

  return (
    <div className="page-container">
      <DraftsHeader {...view} />

      <div className="content-container">
        <DraftsError {...view} />

        <div className="card">
          <DraftsFilterHeader {...view} />

          <DraftsPaginationTop {...view} />

          <DraftsTable {...view} />

          <DraftsPaginationBottom {...view} />
        </div>
      </div>

      <DraftsDeleteModal {...view} />
    </div>
  );
}
