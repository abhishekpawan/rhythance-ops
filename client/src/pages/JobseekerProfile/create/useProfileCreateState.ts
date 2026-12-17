import { useState, useRef } from "react";
import { JobseekerProfileFormData } from "../profileSchemas";
import {
  CreateSubmissionOverlayState,
  CreateSubmissionStage,
} from "./profileCreateTypes";
import type { useProfileCreateBase } from "./useProfileCreateBase";

export function useProfileCreateState(
  ctx: ReturnType<typeof useProfileCreateBase>
) {
  const { isEditMode, isJobSeeker } = ctx;
  const [currentStep, setCurrentStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [isEmailAvailable, setIsEmailAvailable] = useState<boolean | null>(
    null
  );
  // const [initialEmail, setInitialEmail] = useState<string | null>(null);
  const [isSubmitConfirmationOpen, setIsSubmitConfirmationOpen] =
    useState<boolean>(false);
  const [formDataToSubmit, setFormDataToSubmit] =
    useState<JobseekerProfileFormData | null>(null);

  // Add a ref to track initial load to prevent auto-submission
  const isInitialLoad = useRef(true);
  // Add state to track user interaction
  const [userInteracted, setUserInteracted] = useState(false);
  const previousUserInteraction = useRef(false); // Add this to track previous interaction state

  // Track created draft ID in the current session (for jobseeker drafts only)
  const [createdDraftId, setCreatedDraftId] = useState<string | null>(null);

  // New loading states object to track different operations
  const [loadingStates, setLoadingStates] = useState({
    formLoading: true, // Initial form loading
    draftSaving: false, // Saving draft
    emailChecking: false, // Checking email availability
    submitting: false, // Form submission
    fileUploading: false, // File uploads
  });
  const [createSubmissionOverlay, setCreateSubmissionOverlay] =
    useState<CreateSubmissionOverlayState>({
      mode: "idle",
      activeStage: "documents",
    });

  // Helper function to update specific loading state
  const setLoading = (key: keyof typeof loadingStates, value: boolean) => {
    setLoadingStates((prev) => ({ ...prev, [key]: value }));
  };

  // Compute overall loading state
  const isLoading = Object.values(loadingStates).some((state) => state);
  const shouldShowCreateSubmissionOverlay =
    !isEditMode && createSubmissionOverlay.mode !== "idle";

  const setCreateSubmissionStage = (activeStage: CreateSubmissionStage) => {
    setCreateSubmissionOverlay({
      mode: "progress",
      activeStage,
    });
  };

  const showCreateSubmissionSuccess = () => {
    setCreateSubmissionOverlay({
      mode: "success",
      activeStage: "profile",
    });
  };

  const resetCreateSubmissionOverlay = () => {
    setCreateSubmissionOverlay({
      mode: "idle",
      activeStage: "documents",
    });
  };

  // Calculate total steps based on user type (hide compensation step for jobseekers)
  const totalSteps = isJobSeeker ? 4 : 5;

  return {
    currentStep,
    setCurrentStep,
    error,
    setError,
    isEmailAvailable,
    setIsEmailAvailable,
    isSubmitConfirmationOpen,
    setIsSubmitConfirmationOpen,
    formDataToSubmit,
    setFormDataToSubmit,
    isInitialLoad,
    userInteracted,
    setUserInteracted,
    previousUserInteraction,
    createdDraftId,
    setCreatedDraftId,
    loadingStates,
    setLoadingStates,
    createSubmissionOverlay,
    setCreateSubmissionOverlay,
    setLoading,
    isLoading,
    shouldShowCreateSubmissionOverlay,
    setCreateSubmissionStage,
    showCreateSubmissionSuccess,
    resetCreateSubmissionOverlay,
    totalSteps,
  };
}
