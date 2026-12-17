import { JobseekerProfileFormData } from "../profileSchemas";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { createValidateCurrentStep } from "./createValidateCurrentStep";
import type { useProfileCreateForm } from "./useProfileCreateForm";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { createSaveDraft } from "./createSaveDraft";
import type { createSubmitHandlers } from "./createSubmitHandlers";

export function createStepNavigation(
  ctx: ReturnType<typeof useProfileCreateState> &
    ReturnType<typeof createValidateCurrentStep> &
    ReturnType<typeof useProfileCreateForm> &
    ReturnType<typeof useProfileCreateBase> &
    ReturnType<typeof createSaveDraft> &
    ReturnType<typeof createSubmitHandlers>
) {
  const {
    currentStep,
    isDraftEditMode,
    isEditMode,
    isInitialLoad,
    isJobSeeker,
    methods,
    previousUserInteraction,
    profileId,
    saveDraft,
    scrollToError,
    setCreatedDraftId,
    setCurrentStep,
    setError,
    setFormDataToSubmit,
    setIsSubmitConfirmationOpen,
    setLoading,
    setUserInteracted,
    submitFormData,
    totalSteps,
    userInteracted,
    validateCurrentStep,
  } = ctx;
  // Helper function to check if the current step is the qualifications step (3)
  // This avoids direct comparison that's causing TypeScript narrowing errors
  const isQualificationsStep = () => currentStep === 3;

  // Function to handle "Continue" button click
  const handleContinue = async () => {
    // Mark user as having interacted with the form
    setUserInteracted(true);
    previousUserInteraction.current = true;

    if (currentStep < totalSteps) {
      // Validate the current step
      const isValid = await validateCurrentStep();

      if (!isValid) {
        scrollToError();
        return;
      }

      // For the first step, explicitly verify email availability
      if (currentStep === 1 && !isEditMode && !isDraftEditMode) {
        const email = methods.getValues("email");

        if (email) {
          try {
            // If email is available, proceed to save and continue
            const saveResult = await saveDraft();
            // If saveResult is a string/number, it's the draft ID
            if (saveResult && typeof saveResult !== "boolean") {
              setCreatedDraftId(saveResult);
            }

            if (saveResult) {
              // For jobseekers, if at qualifications step, skip to documents step
              if (isJobSeeker && isQualificationsStep()) {
                setCurrentStep(5); // Skip to documents step
              } else {
                setCurrentStep((prevStep) => prevStep + 1);
              }
            }
          } catch (error) {
            console.error("Error checking email availability:", error);
            setError("Unable to verify email availability. Please try again.");
          } finally {
            setLoading("emailChecking", false);
          }
        } else {
          // If no email provided, trigger validation errors
          await methods.trigger("email");
          setError("Email is required to continue.");
        }
      } else {
        // For other steps or in edit mode, proceed
        if (isEditMode) {
          // In edit mode, just move to the next step without saving draft
          // For jobseekers, if at qualifications step, skip to documents step
          if (isJobSeeker && isQualificationsStep()) {
            setCurrentStep(5); // Skip to documents step
          } else {
            setCurrentStep((prevStep) => prevStep + 1);
          }
        } else {
          // For other steps in create mode, save draft and continue
          const saveResult = await saveDraft();
          // If saveResult is a string/number, it's the draft ID
          if (saveResult && typeof saveResult !== "boolean") {
            setCreatedDraftId(saveResult);
          }

          if (saveResult) {
            // For jobseekers, if at qualifications step, skip to documents step
            if (isJobSeeker && isQualificationsStep()) {
              setCurrentStep(5); // Skip to documents step
            } else {
              setCurrentStep((prevStep) => prevStep + 1);
            }
          }
        }
      }
    }
  };

  // Function to handle "Back" button click with option to save
  const handleBack = async (saveBeforeBack = true) => {
    // Mark user as having interacted with the form
    setUserInteracted(true);
    previousUserInteraction.current = true;

    if (currentStep > 1) {
      // For jobseekers, if we're at step 5 (documents), go back to step 3 (qualifications)
      if (isJobSeeker && currentStep === 5) {
        if (saveBeforeBack && !isEditMode && !isDraftEditMode) {
          // Only save draft when going back if not in edit mode
          await saveDraft();
        }
        setCurrentStep(3);
      } else {
        if (saveBeforeBack && !isEditMode && !isDraftEditMode) {
          // Only save draft when going back if not in edit mode
          await saveDraft();
        }
        setCurrentStep((prevStep) => prevStep - 1);
      }
    }
  };

  // Function to handle final form submission
  const handleSubmit = async (data: JobseekerProfileFormData) => {
    // AGGRESSIVE protection against auto-submission in edit mode
    if (isEditMode) {
      // If the profile is not loaded into the form yet
      if (isInitialLoad.current) {
        return;
      }

      // Additional check - if we haven't seen user interaction
      if (!userInteracted && !previousUserInteraction.current) {
        return;
      }
    }

    // Validate the final step explicitly
    if (currentStep === 5 || currentStep === totalSteps) {
      const isValid = await validateCurrentStep();
      if (!isValid) {
        scrollToError();
        return;
      }
    }

    // If this is a jobseeker in edit mode, show confirmation dialog
    if (isEditMode && isJobSeeker && profileId) {
      setFormDataToSubmit(data);
      setIsSubmitConfirmationOpen(true);
      return;
    }

    // Otherwise, proceed with normal submission
    submitFormData(data);
  };

  return { isQualificationsStep, handleContinue, handleBack, handleSubmit };
}
