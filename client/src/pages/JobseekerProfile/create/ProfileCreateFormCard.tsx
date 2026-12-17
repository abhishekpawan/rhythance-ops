import { FormProvider } from "react-hook-form";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { useProfileCreateForm } from "./useProfileCreateForm";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { useProfileCreateEffects } from "./useProfileCreateEffects";
import type { createStepNavigation } from "./createStepNavigation";
import type { createStepRenderers } from "./createStepRenderers";

export function ProfileCreateFormCard(
  props: Pick<
    ReturnType<typeof useProfileCreateState>,
    | "isLoading"
    | "setUserInteracted"
    | "previousUserInteraction"
    | "isInitialLoad"
    | "currentStep"
    | "totalSteps"
    | "loadingStates"
  > &
    Pick<
      ReturnType<typeof useProfileCreateForm>,
      "methods" | "scrollToError" | "recruiterEditRequiresGovernmentId"
    > &
    Pick<
      ReturnType<typeof useProfileCreateBase>,
      "isEditMode" | "isDraftEditMode" | "t" | "lightRules"
    > &
    Pick<ReturnType<typeof useProfileCreateEffects>, "isFormLoaded"> &
    Pick<
      ReturnType<typeof createStepNavigation>,
      "handleSubmit" | "handleBack" | "handleContinue"
    > &
    Pick<ReturnType<typeof createStepRenderers>, "renderStep">
) {
  const {
    currentStep,
    handleBack,
    handleContinue,
    handleSubmit,
    isDraftEditMode,
    isEditMode,
    isFormLoaded,
    isInitialLoad,
    isLoading,
    lightRules,
    loadingStates,
    methods,
    previousUserInteraction,
    recruiterEditRequiresGovernmentId,
    renderStep,
    scrollToError,
    setUserInteracted,
    t,
    totalSteps,
  } = props;
  return (
    <>
      <div className={`form-card ${isLoading ? "form-loading" : ""}`}>
        <FormProvider {...methods}>
          <form
            onSubmit={(e) => {
              // Prevent default form submission and manually handle later
              e.preventDefault();

              // Mark user interaction
              setUserInteracted(true);
              previousUserInteraction.current = true;

              // Only prevent auto-submission if we're REALLY in initial load
              if (
                (isEditMode || isDraftEditMode) &&
                isInitialLoad.current &&
                !isFormLoaded.current
              ) {
                return;
              }

              // Call React Hook Form's handleSubmit
              methods.handleSubmit(
                // On valid submission
                (data) => {
                  handleSubmit(data);
                },
                // On validation error
                (errors) => {
                  console.error("Validation errors:", errors);
                  scrollToError();
                }
              )();
            }}
            className={isLoading ? "form-loading" : ""}
          >
            <div className="form-content">{renderStep()}</div>

            <div className="form-navigation">
              {currentStep > 1 && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => handleBack(true)}
                  disabled={isLoading}
                >
                  {t("buttons.back")}
                </button>
              )}

              {currentStep < totalSteps ? (
                <>
                  <button
                    type="button"
                    className="button primary"
                    onClick={() => {
                      setUserInteracted(true);
                      handleContinue();
                    }}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <span className="loading-spinner"></span>
                    ) : (
                      t("buttons.next")
                    )}
                  </button>
                  {isEditMode && (
                    <button
                      type="submit"
                      className="button primary"
                      onClick={() => {
                        setUserInteracted(true);
                      }}
                      disabled={
                        loadingStates.formLoading ||
                        recruiterEditRequiresGovernmentId
                      }
                      title={
                        recruiterEditRequiresGovernmentId
                          ? t(
                              lightRules
                                ? "lightRules.missingGovernmentIdSubmitDisabled"
                                : "profileCreate.missingGovernmentIdSubmitDisabled"
                            )
                          : ""
                      }
                    >
                      {loadingStates.submitting ? (
                        <span className="loading-spinner"></span>
                      ) : isEditMode ? (
                        t("profileCreate.updateProfile")
                      ) : (
                        t("profileCreate.createProfile")
                      )}
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="submit"
                  className="button primary"
                  onClick={() => {
                    setUserInteracted(true);
                  }}
                  disabled={
                    loadingStates.formLoading ||
                    recruiterEditRequiresGovernmentId
                  }
                  title={
                    recruiterEditRequiresGovernmentId
                      ? t(
                          lightRules
                            ? "lightRules.missingGovernmentIdSubmitDisabled"
                            : "profileCreate.missingGovernmentIdSubmitDisabled"
                        )
                      : ""
                  }
                >
                  {loadingStates.submitting ? (
                    <span className="loading-spinner"></span>
                  ) : isEditMode ? (
                    t("profileCreate.updateProfile")
                  ) : (
                    t("profileCreate.createProfile")
                  )}
                </button>
              )}
            </div>
          </form>
        </FormProvider>
      </div>
    </>
  );
}
