import type { useJobSeekerPositionsState } from "./useJobSeekerPositionsState";
import type { createJobSeekerPositionsSkeletons } from "./createJobSeekerPositionsSkeletons";
import type { createJobSeekerPositionsHandlers } from "./createJobSeekerPositionsHandlers";
import type { createJobSeekerPositionsHelpers } from "./createJobSeekerPositionsHelpers";

export function PositionsStatusTabs(
  props: Pick<
    ReturnType<typeof useJobSeekerPositionsState>,
    "loading" | "activeTab" | "t"
  > &
    Pick<ReturnType<typeof createJobSeekerPositionsSkeletons>, "SkeletonTabs"> &
    Pick<
      ReturnType<typeof createJobSeekerPositionsHandlers>,
      "handleTabChange"
    > &
    Pick<ReturnType<typeof createJobSeekerPositionsHelpers>, "counts">
) {
  const { SkeletonTabs, activeTab, counts, handleTabChange, loading, t } =
    props;
  return (
    <>
      {/* Status Tabs */}
      {loading ? (
        <SkeletonTabs />
      ) : (
        <div className="jsp-status-tabs">
          <button
            className={`jsp-tab all ${activeTab === "all" ? "active" : ""}`}
            onClick={() => handleTabChange("all")}
          >
            {t("jobSeekerPositions.tabs.allPositions")}
            <span className="jsp-count">{counts.all}</span>
          </button>
          <button
            className={`jsp-tab current ${activeTab === "current" ? "active" : ""}`}
            onClick={() => handleTabChange("current")}
          >
            {t("jobSeekerPositions.tabs.current")}
            <span className="jsp-count">{counts.current}</span>
          </button>
          <button
            className={`jsp-tab future ${activeTab === "future" ? "active" : ""}`}
            onClick={() => handleTabChange("future")}
          >
            {t("jobSeekerPositions.tabs.upcoming")}
            <span className="jsp-count">{counts.future}</span>
          </button>
          <button
            className={`jsp-tab past ${activeTab === "past" ? "active" : ""}`}
            onClick={() => handleTabChange("past")}
          >
            {t("jobSeekerPositions.tabs.completed")}
            <span className="jsp-count">{counts.past}</span>
          </button>
        </div>
      )}
    </>
  );
}
