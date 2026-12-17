import { PersonalInfoForm } from "../PersonalInfoForm";
import { AddressQualificationsForm } from "../AddressQualificationsForm";
import { CompensationForm } from "../CompensationForm";
import { DocumentUploadForm } from "../DocumentUploadForm";
import { Check } from "lucide-react";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { createStepFields } from "./createStepFields";

export function createStepRenderers(
  ctx: ReturnType<typeof useProfileCreateBase> &
    ReturnType<typeof useProfileCreateState> &
    ReturnType<typeof createStepFields>
) {
  const {
    currentStep,
    getStepFields,
    isDraftEditMode,
    isEditMode,
    isJobSeeker,
    loadingStates,
    setCurrentStep,
    setIsEmailAvailable,
    t,
    totalSteps,
  } = ctx;
  // Render the current step component
  const renderStep = () => {
    // For jobseekers, adjust the step display for the document form
    const displayStep = isJobSeeker && currentStep === 5 ? 4 : currentStep;

    switch (currentStep) {
      case 1:
        return (
          <PersonalInfoForm
            currentStep={currentStep}
            allFields={getStepFields(currentStep)}
            onEmailAvailabilityChange={(isAvailable) =>
              setIsEmailAvailable(isAvailable)
            }
            disableEmail={isJobSeeker || isEditMode || isDraftEditMode}
            disableMobile={isJobSeeker || isEditMode || isDraftEditMode}
          />
        );
      case 2:
      case 3:
        return (
          <AddressQualificationsForm
            currentStep={currentStep}
            allFields={getStepFields(currentStep)}
          />
        );
      case 4:
        // Skip compensation form for jobseekers (should never reach here for jobseekers)
        if (isJobSeeker) {
          // If somehow this is reached by jobseekers, redirect to documents
          setCurrentStep(5);
          return null;
        }
        return (
          <CompensationForm
            currentStep={currentStep}
            allFields={getStepFields(currentStep)}
          />
        );
      case 5:
        return (
          <DocumentUploadForm
            currentStep={displayStep}
            allFields={getStepFields(5)}
            disableSubmit={
              loadingStates.fileUploading || loadingStates.submitting
            }
            isEditMode={isEditMode || isDraftEditMode}
          />
        );
      default:
        return (
          <PersonalInfoForm
            currentStep={1}
            allFields={getStepFields(1)}
            onEmailAvailabilityChange={(isAvailable) =>
              setIsEmailAvailable(isAvailable)
            }
            disableEmail={isJobSeeker || isEditMode || isDraftEditMode}
          />
        );
    }
  };

  // --- Step Indicator Logic ---
  const renderStepIndicator = () => {
    // For jobseekers, if on the document step (5), treat it as step 4 for UI
    const adjustedCurrentStep =
      isJobSeeker && currentStep === 5 ? 4 : currentStep;

    // Calculate overall progress percentage - width between first and last step
    const progressWidth =
      adjustedCurrentStep === 1
        ? 0
        : ((adjustedCurrentStep - 1) / (totalSteps - 1)) * 100;

    return (
      <div className="step-journey-container">
        {/* Step markers with connector line */}
        <div className="step-markers">
          {/* Progress fill that shows completion */}
          <div
            className="step-progress-fill"
            style={{ width: `${progressWidth}%` }}
          />

          {Array.from({ length: totalSteps }, (_, i) => {
            const stepNum = i + 1;

            // Check if this step should be active
            const isActive = stepNum === adjustedCurrentStep;

            // Check if this step should be marked as completed
            const isCompleted = stepNum < adjustedCurrentStep;

            return (
              <div
                key={stepNum}
                className={`step-marker ${isActive ? "active" : ""} ${
                  isCompleted ? "completed" : ""
                }`}
                style={{ "--index": i } as React.CSSProperties}
              >
                <div className="step-bubble">
                  {isCompleted ? <Check size={20} /> : stepNum}
                </div>
                <div className="step-label">{t(getStepLabelKey(stepNum))}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Helper function to get step labels (returns translation keys)
  const getStepLabelKey = (step: number): string => {
    if (isJobSeeker) {
      switch (step) {
        case 1:
          return "profileCreate.stepPersonalInfo";
        case 2:
          return "profileCreate.stepAddress";
        case 3:
          return "profileCreate.stepQualifications";
        case 4:
        case 5:
          return "profileCreate.stepDocuments";
        default:
          return "profileCreate.stepGeneric";
      }
    }

    switch (step) {
      case 1:
        return "profileCreate.stepPersonalInfo";
      case 2:
        return "profileCreate.stepAddress";
      case 3:
        return "profileCreate.stepQualifications";
      case 4:
        return "profileCreate.stepCompensation";
      case 5:
        return "profileCreate.stepDocuments";
      default:
        return "profileCreate.stepGeneric";
    }
  };

  return { renderStep, renderStepIndicator, getStepLabelKey };
}
