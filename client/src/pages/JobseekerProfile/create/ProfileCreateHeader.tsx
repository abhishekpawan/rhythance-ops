import { AppHeader } from "../../../components/AppHeader";
import { Save, ArrowLeft } from "lucide-react";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { createSaveDraft } from "./createSaveDraft";
import type { useProfileCreateState } from "./useProfileCreateState";

export function ProfileCreateHeader(
  props: Pick<
    ReturnType<typeof useProfileCreateBase>,
    "isEditMode" | "t" | "isDraftEditMode" | "isJobSeeker" | "navigate"
  > &
    Pick<ReturnType<typeof createSaveDraft>, "saveDraft"> &
    Pick<
      ReturnType<typeof useProfileCreateState>,
      | "setCreatedDraftId"
      | "isLoading"
      | "currentStep"
      | "isEmailAvailable"
      | "loadingStates"
      | "error"
    >
) {
  const {
    currentStep,
    error,
    isDraftEditMode,
    isEditMode,
    isEmailAvailable,
    isJobSeeker,
    isLoading,
    loadingStates,
    navigate,
    saveDraft,
    setCreatedDraftId,
    t,
  } = props;
  return (
    <>
      <AppHeader
        title={
          isEditMode
            ? t("profileCreate.editProfileTitle")
            : isDraftEditMode
              ? t("profileCreate.editDraftTitle")
              : t("profileCreate.createProfileTitle")
        }
        actions={
          <>
            {!isEditMode && (
              <button
                type="button"
                className="button secondary button-icon"
                onClick={async () => {
                  const saveResult = await saveDraft();
                  // If saveResult is a string/number, it's the draft ID
                  if (saveResult && typeof saveResult !== "boolean") {
                    setCreatedDraftId(saveResult);
                  }
                }}
                disabled={
                  isLoading || (currentStep === 1 && isEmailAvailable === false)
                }
                title={
                  currentStep === 1 && isEmailAvailable === false
                    ? t("profileCreate.emailInUseTooltip")
                    : ""
                }
              >
                <Save size={16} />
                <span>
                  {loadingStates.draftSaving
                    ? t("profileCreate.saving")
                    : t("profileCreate.saveDraft")}
                </span>
              </button>
            )}
            {!isJobSeeker && (
              <button
                className="button button-icon"
                onClick={() => navigate("/jobseeker-management")}
              >
                <ArrowLeft size={16} />
                <span>{t("jobseekerManagement.backToManagement")}</span>
              </button>
            )}
          </>
        }
        statusMessage={
          error
            ? error
            : currentStep === 1 && isEmailAvailable === false
              ? t("profileCreate.emailInUseMessage")
              : undefined
        }
        statusType={
          error || (currentStep === 1 && isEmailAvailable === false)
            ? "error"
            : undefined
        }
      />
    </>
  );
}
