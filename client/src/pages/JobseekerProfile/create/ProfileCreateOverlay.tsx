import { ProfileSubmissionOverlay } from "../ProfileSubmissionOverlay";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { createProfileCreateViews } from "./createProfileCreateViews";

export function ProfileCreateOverlay(
  props: Pick<
    ReturnType<typeof useProfileCreateState>,
    "shouldShowCreateSubmissionOverlay" | "createSubmissionOverlay"
  > &
    Pick<ReturnType<typeof useProfileCreateBase>, "t"> &
    Pick<ReturnType<typeof createProfileCreateViews>, "createSubmissionSteps">
) {
  const {
    createSubmissionOverlay,
    createSubmissionSteps,
    shouldShowCreateSubmissionOverlay,
    t,
  } = props;
  return (
    <>
      <ProfileSubmissionOverlay
        isOpen={shouldShowCreateSubmissionOverlay}
        variant={
          createSubmissionOverlay.mode === "success" ? "success" : "progress"
        }
        title={
          createSubmissionOverlay.mode === "success"
            ? t("profileCreate.submissionStatus.successTitle")
            : t("profileCreate.submissionStatus.progressTitle")
        }
        description={
          createSubmissionOverlay.mode === "success"
            ? t("profileCreate.submissionStatus.successDescription")
            : t("profileCreate.submissionStatus.progressDescription")
        }
        steps={createSubmissionSteps}
      />
    </>
  );
}
