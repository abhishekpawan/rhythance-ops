import { useEffect, useRef } from "react";
import { checkEmailAvailability } from "../../../services/api/profile";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { useProfileCreateForm } from "./useProfileCreateForm";

export function useProfileCreateEffects(
  ctx: ReturnType<typeof useProfileCreateState> &
    ReturnType<typeof useProfileCreateBase> &
    ReturnType<typeof useProfileCreateForm>
) {
  const {
    currentStep,
    isDraftEditMode,
    isEditMode,
    isEmailAvailable,
    isInitialLoad,
    isJobSeeker,
    loadingStates,
    methods,
    setIsEmailAvailable,
    setLoading,
    userInteracted,
  } = ctx;
  useEffect(() => {
    // Only execute this effect if the step changes
    if (currentStep !== 1) {
      // We only need to reset if it's not already null
      if (isEmailAvailable !== null) {
        setIsEmailAvailable(null); // Reset when moving to other steps
      }
    } else if (
      currentStep === 1 &&
      !isEditMode &&
      !isDraftEditMode &&
      !isJobSeeker
    ) {
      // If returning to step 1 and not in edit mode, only check if:
      // 1. We have a valid email
      // 2. We haven't checked already (isEmailAvailable is null)
      const currentEmail = methods.getValues("email");
      if (
        currentEmail &&
        currentEmail.includes("@") &&
        currentEmail.length > 5 &&
        isEmailAvailable === null
      ) {
        // Use a flag to prevent duplicate calls
        let isMounted = true;

        // Check email availability
        const checkEmail = async () => {
          try {
            setLoading("emailChecking", true);
            const result = await checkEmailAvailability(currentEmail);
            // Only update state if component is still mounted
            if (isMounted) {
              setIsEmailAvailable(result.available);
            }
          } catch (error) {
            console.error("Error checking email availability:", error);
            // Only update state if component is still mounted
            if (isMounted) {
              setIsEmailAvailable(null);
            }
          } finally {
            if (isMounted) {
              setLoading("emailChecking", false);
            }
          }
        };

        checkEmail();

        // Clean up function
        return () => {
          isMounted = false;
        };
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep, isEditMode, isDraftEditMode]);

  // Add an effect to ensure document validation on final step - but be careful not to trigger submission
  useEffect(() => {
    // ONLY run in create mode, never in edit mode
    if (
      currentStep === 5 &&
      userInteracted &&
      !isEditMode &&
      !isDraftEditMode
    ) {
      console.log("On document step in CREATE mode, triggering validation");
      // Trigger validation for documents
      setTimeout(() => {
        methods.trigger("documents");
      }, 300);
    }
  }, [currentStep, userInteracted, methods, isEditMode, isDraftEditMode]);

  const isFormLoaded = useRef(false); // Add a new flag to track when form is actually loaded

  // Add a specific effect to handle draft loading completion
  useEffect(() => {
    if (
      isDraftEditMode &&
      !loadingStates.formLoading &&
      !isFormLoaded.current
    ) {
      console.log("Form loading complete, marking as ready for submission");
      isFormLoaded.current = true;
      isInitialLoad.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDraftEditMode, loadingStates.formLoading]);

  return { isFormLoaded };
}
