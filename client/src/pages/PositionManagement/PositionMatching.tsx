import { MapPin } from "lucide-react";
import { AppHeader } from "../../components/AppHeader";
import "../../styles/pages/PositionMatching.css";
import "../../styles/components/CommonTable.css";
import "../../styles/components/form.css";
import { usePositionMatchingState } from "./matching/usePositionMatchingState";
import { usePositionMatchingOptions } from "./matching/usePositionMatchingOptions";
import { usePositionMatchingStatus } from "./matching/usePositionMatchingStatus";
import { usePositionMatchingFetch } from "./matching/usePositionMatchingFetch";
import { usePositionMatchingHandlers } from "./matching/usePositionMatchingHandlers";
import { usePositionMatchingModal } from "./matching/usePositionMatchingModal";
import { usePositionMatchingEffects } from "./matching/usePositionMatchingEffects";
import { PositionMatchingCandidatesHeader } from "./matching/PositionMatchingCandidatesHeader";
import { PositionMatchingSelectPrompt } from "./matching/PositionMatchingSelectPrompt";
import { PositionMatchingAiLoading } from "./matching/PositionMatchingAiLoading";
import { PositionMatchingNoJobseekers } from "./matching/PositionMatchingNoJobseekers";
import { PositionMatchingCandidateList } from "./matching/PositionMatchingCandidateList";
import { PositionMatchingPagination } from "./matching/PositionMatchingPagination";
import { PositionMatchingSelectors } from "./matching/PositionMatchingSelectors";
import { PositionMatchingDetails } from "./matching/PositionMatchingDetails";
import { PositionMatchingSummary } from "./matching/PositionMatchingSummary";
import { PositionMatchingSlots } from "./matching/PositionMatchingSlots";
import { PositionMatchingModal } from "./matching/PositionMatchingModal";

export function PositionMatching() {
  const r_usePositionMatchingState = usePositionMatchingState();
  const r_usePositionMatchingOptions = usePositionMatchingOptions({
    ...r_usePositionMatchingState,
  });
  const r_usePositionMatchingStatus = usePositionMatchingStatus({
    ...r_usePositionMatchingState,
  });
  const r_usePositionMatchingFetch = usePositionMatchingFetch({
    ...r_usePositionMatchingState,
  });
  const r_usePositionMatchingHandlers = usePositionMatchingHandlers({
    ...r_usePositionMatchingState,
    ...r_usePositionMatchingFetch,
    ...r_usePositionMatchingStatus,
    ...r_usePositionMatchingOptions,
  });
  const r_usePositionMatchingModal = usePositionMatchingModal({
    ...r_usePositionMatchingState,
    ...r_usePositionMatchingHandlers,
  });
  const r_usePositionMatchingEffects = usePositionMatchingEffects({
    ...r_usePositionMatchingState,
    ...r_usePositionMatchingOptions,
    ...r_usePositionMatchingFetch,
    ...r_usePositionMatchingHandlers,
  });
  const view1 = {
    ...r_usePositionMatchingState,
    ...r_usePositionMatchingOptions,
    ...r_usePositionMatchingStatus,
    ...r_usePositionMatchingFetch,
    ...r_usePositionMatchingHandlers,
    ...r_usePositionMatchingModal,
    ...r_usePositionMatchingEffects,
  };
  const {
    candidates,
    candidatesLoading,
    selectedPosition,
    statusMessage,
    statusType,
    t,
  } = view1;
  const view = view1;

  return (
    <div className="position-matching">
      <AppHeader
        title={t("positionMatching.title")}
        statusMessage={statusMessage}
        statusType={statusType}
      />

      <div className="position-matching-container">
        <div className="position-matching-content">
          {/* Left Panel - Candidates (60%) */}
          <div className="candidates-panel">
            <PositionMatchingCandidatesHeader {...view} />

            <div className="candidates-content">
              {!selectedPosition ? (
                <PositionMatchingSelectPrompt {...view} />
              ) : candidatesLoading ? (
                <PositionMatchingAiLoading {...view} />
              ) : candidates.length === 0 ? (
                <PositionMatchingNoJobseekers {...view} />
              ) : (
                <>
                  <PositionMatchingCandidateList {...view} />

                  {/* Pagination */}
                  <PositionMatchingPagination {...view} />
                </>
              )}
            </div>
          </div>

          {/* Right Panel - Position Management (40%) */}
          <div className="position-panel">
            <div className="panel-header">
              <div className="header-left">
                <MapPin className="header-icon" size={20} />
                <h2>{t("positionMatching.positionAssignment")}</h2>
              </div>
            </div>

            <div className="position-content">
              <PositionMatchingSelectors {...view} />

              {selectedPosition && (
                <>
                  <PositionMatchingDetails
                    {...view}
                    selectedPosition={selectedPosition}
                  />

                  <PositionMatchingSummary
                    {...view}
                    selectedPosition={selectedPosition}
                  />

                  <PositionMatchingSlots {...view} />
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <PositionMatchingModal {...view} />
    </div>
  );
}

export default PositionMatching;
