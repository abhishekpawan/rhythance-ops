import { AppHeader } from "../../components/AppHeader";
import "../../styles/pages/JobSeekerPositions.css";
import "../../styles/components/header.css";

/**
 * FILTER IMPLEMENTATION NOTES:
 *
 * API Supported Filters (server-side):
 * - page, limit (pagination)
 * - status (assignment status)
 * - startDate, endDate (date range filters - not currently used in UI)
 * - search (title, client, location, position code)
 * - employmentType (Full-Time, Part-Time, Contract)
 * - positionCategory (AZ, DZ, Admin, General Labour, Warehouse)
 *
 * This means all data is fetched from the API and filtered in the backend.
 * For better performance, these filters should be moved to the backend in the future.
 */

import { useJobSeekerPositionsState } from "./positions/useJobSeekerPositionsState";
import { createJobSeekerPositionsFetchers } from "./positions/createJobSeekerPositionsFetchers";
import { useJobSeekerPositionsEffects } from "./positions/useJobSeekerPositionsEffects";
import { createJobSeekerPositionsHelpers } from "./positions/createJobSeekerPositionsHelpers";
import { createJobSeekerPositionsSkeletons } from "./positions/createJobSeekerPositionsSkeletons";
import { createJobSeekerPositionsHandlers } from "./positions/createJobSeekerPositionsHandlers";
import { PositionsHeader } from "./positions/PositionsHeader";
import { PositionsFilterPanel } from "./positions/PositionsFilterPanel";
import { PositionsStatusTabs } from "./positions/PositionsStatusTabs";
import { PositionsPaginationTop } from "./positions/PositionsPaginationTop";
import { PositionsList } from "./positions/PositionsList";
import { PositionsPaginationBottom } from "./positions/PositionsPaginationBottom";

export function JobSeekerPositions() {
  const r_useJobSeekerPositionsState = useJobSeekerPositionsState();
  const r_createJobSeekerPositionsFetchers = createJobSeekerPositionsFetchers({
    ...r_useJobSeekerPositionsState,
  });
  const r_useJobSeekerPositionsEffects = useJobSeekerPositionsEffects({
    ...r_useJobSeekerPositionsState,
    ...r_createJobSeekerPositionsFetchers,
  });
  const r_createJobSeekerPositionsHelpers = createJobSeekerPositionsHelpers({
    ...r_useJobSeekerPositionsState,
  });
  const r_createJobSeekerPositionsSkeletons =
    createJobSeekerPositionsSkeletons();
  const r_createJobSeekerPositionsHandlers = createJobSeekerPositionsHandlers({
    ...r_useJobSeekerPositionsState,
  });
  const view1 = {
    ...r_useJobSeekerPositionsState,
    ...r_createJobSeekerPositionsFetchers,
    ...r_useJobSeekerPositionsEffects,
    ...r_createJobSeekerPositionsHelpers,
    ...r_createJobSeekerPositionsSkeletons,
    ...r_createJobSeekerPositionsHandlers,
  };
  const { error, fetchAssignments, t } = view1;
  const view = view1;

  if (error) {
    return (
      <div className="jsp-positions-container">
        <AppHeader title={t("jobSeekerPositions.title")} />
        <div className="error-container">
          <p className="error-message">{error}</p>
          <button
            className="button primary"
            onClick={() => fetchAssignments(1)}
          >
            {t("jobSeekerPositions.tryAgain")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="jsp-positions-container">
      <PositionsHeader {...view} />

      <div className="jsp-positions-content">
        <PositionsFilterPanel {...view} />

        <PositionsStatusTabs {...view} />

        <PositionsPaginationTop {...view} />

        <PositionsList {...view} />

        <PositionsPaginationBottom {...view} />
      </div>
    </div>
  );
}
