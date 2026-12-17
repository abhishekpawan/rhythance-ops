import {
  validateDOB,
  validateSIN,
  validateUCI,
} from "../../../utils/validation";
import type { usePersonalInfoState } from "./usePersonalInfoState";

export function createPersonalInfoHandlers(
  ctx: ReturnType<typeof usePersonalInfoState>
) {
  const {
    allErrors,
    allFields,
    clearErrors,
    debounceTimeoutRef,
    existingDraftId,
    existingProfileId,
    lightRules,
    navigate,
    setError,
    t,
  } = ctx;
  // Function to check if we should show an error for a specific field
  const shouldShowError = (fieldName: string) => {
    return (
      allFields.includes(fieldName) &&
      allErrors[fieldName as keyof typeof allErrors]
    );
  };

  // Handle the navigation to view a profile or edit a draft
  const handleViewProfile = () => {
    if (existingProfileId) {
      navigate(`/jobseekers/${existingProfileId}`);
    }
  };

  const handleEditDraft = () => {
    if (existingDraftId) {
      navigate(`/jobseekers/drafts/edit/${existingDraftId}`);
    }
  };

  // DOB validation wrapper for react-hook-form
  const validateDobField = (value: string) => {
    if (!value) return true; // Let the required validation handle this

    const result = validateDOB(value);
    if (!result.isValid && result.errorMessage) {
      setError("dob", {
        type: "manual",
        message: result.errorMessage,
      });
      return false;
    }

    // Clear errors if validation passes
    clearErrors("dob");
    return true;
  };

  // SIN validation wrapper for react-hook-form with debouncing
  const validateSinNumber = (value: string | undefined) => {
    if (lightRules && (!value || value.trim() === "")) {
      clearErrors("sinNumber");
      return true; // SIN is not mandatory under the light rules
    }

    if (!value) {
      setError("sinNumber", {
        type: "manual",
        message: t("profileCreate.personalInfo.sinNumberRequired"),
      });
      return false; // Field is now required
    }

    const result = validateSIN(value);
    if (!result.isValid && result.errorMessage) {
      setError("sinNumber", {
        type: "manual",
        message: result.errorMessage,
      });
      return false;
    }

    // Clear errors if validation passes
    clearErrors("sinNumber");
    return true;
  };

  // Debounced validation for SIN to prevent excessive validation
  const debouncedValidateSin = (value: string | undefined) => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(() => {
      validateSinNumber(value);
    }, 300); // Only validate after 300ms of inactivity
  };

  // UCI validation wrapper for react-hook-form with debouncing
  const validateUciNumber = (value: string | undefined) => {
    if (!value) {
      clearErrors("workPermitUci");
      return true; // Field is optional when not a temporary resident
    }

    const result = validateUCI(value);
    if (!result.isValid && result.errorMessage) {
      setError("workPermitUci", {
        type: "manual",
        message: result.errorMessage,
      });
      return false;
    }

    // Clear errors if validation passes
    clearErrors("workPermitUci");
    return true;
  };

  // Debounced validation for UCI to prevent excessive validation
  const debouncedValidateUci = (value: string | undefined) => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    debounceTimeoutRef.current = setTimeout(() => {
      validateUciNumber(value);
    }, 300); // Only validate after 300ms of inactivity
  };

  return {
    shouldShowError,
    handleViewProfile,
    handleEditDraft,
    validateDobField,
    validateSinNumber,
    debouncedValidateSin,
    validateUciNumber,
    debouncedValidateUci,
  };
}
