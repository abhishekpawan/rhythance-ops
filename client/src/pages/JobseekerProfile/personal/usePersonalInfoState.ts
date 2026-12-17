import { useLanguage } from "../../../contexts/language/language-provider";
import { useFeatureFlag } from "../../../contexts/FeatureFlagsContext";
import { useFormContext } from "react-hook-form";
import { PersonalInfoFormData } from "../profileSchemas";
import { useNavigate } from "react-router-dom";
import { useState, useRef } from "react";
import type { PersonalInfoFormProps } from "./personalTypes";

export function usePersonalInfoState(props: PersonalInfoFormProps) {
  const {
    allFields,
    onEmailAvailabilityChange,
    disableEmail = false,
    disableMobile = false,
  } = props;
  const { t } = useLanguage();
  // Light profile rules: SIN is optional and the driver's licence number is required
  const lightRules = useFeatureFlag("jobseeker_profile_godspeed_rules", false);
  const { register, formState, watch, setError, clearErrors } =
    useFormContext<PersonalInfoFormData>();
  const { errors: allErrors } = formState;
  const navigate = useNavigate();

  // Add state for email validation
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [emailAvailabilityMessage, setEmailAvailabilityMessage] = useState<
    string | null
  >(null);
  const [emailAvailable, setEmailAvailable] = useState<boolean | null>(null);
  const [existingProfileId, setExistingProfileId] = useState<string | null>(
    null
  );
  const [existingDraftId, setExistingDraftId] = useState<string | null>(null);

  // Watch the email field for changes
  const watchedEmail = watch("email");
  const emailTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Add a ref to track the latest request
  const latestRequestRef = useRef<number>(0);
  // Add debounce timeout ref for validation
  const debounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const watchedSin = watch("sinNumber");

  return {
    allFields,
    onEmailAvailabilityChange,
    disableEmail,
    disableMobile,
    t,
    lightRules,
    register,
    formState,
    watch,
    setError,
    clearErrors,
    allErrors,
    navigate,
    isCheckingEmail,
    setIsCheckingEmail,
    emailAvailabilityMessage,
    setEmailAvailabilityMessage,
    emailAvailable,
    setEmailAvailable,
    existingProfileId,
    setExistingProfileId,
    existingDraftId,
    setExistingDraftId,
    watchedEmail,
    emailTimeoutRef,
    latestRequestRef,
    debounceTimeoutRef,
    watchedSin,
  };
}
