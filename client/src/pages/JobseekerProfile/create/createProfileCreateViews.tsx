import { createSubmissionStageOrder } from "./profileCreateTypes";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { useProfileCreateBase } from "./useProfileCreateBase";

export function createProfileCreateViews(
  ctx: ReturnType<typeof useProfileCreateState> &
    ReturnType<typeof useProfileCreateBase>
) {
  const {
    createSubmissionOverlay,
    loadingStates,
    shouldShowCreateSubmissionOverlay,
    t,
  } = ctx;
  const createSubmissionSteps = createSubmissionStageOrder.map((stage) => {
    const activeStageIndex = createSubmissionStageOrder.indexOf(
      createSubmissionOverlay.activeStage
    );
    const stageIndex = createSubmissionStageOrder.indexOf(stage);

    let status: "pending" | "active" | "complete" = "pending";

    if (createSubmissionOverlay.mode === "success") {
      status = "complete";
    } else if (stageIndex < activeStageIndex) {
      status = "complete";
    } else if (stageIndex === activeStageIndex) {
      status = "active";
    }

    switch (stage) {
      case "documents":
        return {
          key: stage,
          label: t("profileCreate.submissionStatus.uploadTitle"),
          description: t("profileCreate.submissionStatus.uploadDescription"),
          status,
        };
      case "account":
        return {
          key: stage,
          label: t("profileCreate.submissionStatus.accountTitle"),
          description: t("profileCreate.submissionStatus.accountDescription"),
          status,
        };
      case "profile":
        return {
          key: stage,
          label: t("profileCreate.submissionStatus.profileTitle"),
          description: t("profileCreate.submissionStatus.profileDescription"),
          status,
        };
      default:
        return {
          key: stage,
          label: "",
          description: "",
          status,
        };
    }
  });

  // Render loading indicator based on specific loading states
  const renderLoadingIndicator = () => {
    if (shouldShowCreateSubmissionOverlay) {
      return null;
    }

    if (loadingStates.formLoading) {
      return (
        <div className="loading-indicator">
          {t("profileCreate.loadingDraft")}
        </div>
      );
    }
    if (loadingStates.fileUploading) {
      return (
        <div className="loading-indicator">
          {t("profileCreate.uploadingFiles")}
        </div>
      );
    }
    if (loadingStates.draftSaving) {
      return (
        <div className="loading-indicator">
          {t("profileCreate.savingDraft")}
        </div>
      );
    }
    if (loadingStates.submitting) {
      return (
        <div className="loading-indicator">
          {t("profileCreate.submittingProfile")}
        </div>
      );
    }
    if (loadingStates.emailChecking) {
      return (
        <div className="loading-indicator">
          {t("profileCreate.checkingEmail")}
        </div>
      );
    }
    return null;
  };

  return { createSubmissionSteps, renderLoadingIndicator };
}
