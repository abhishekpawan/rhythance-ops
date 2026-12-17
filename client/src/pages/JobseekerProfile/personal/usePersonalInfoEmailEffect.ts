import { useEffect } from "react";
import { logValidation } from "../../../utils/validation";
import { checkEmailAvailability } from "../../../services/api/profile";
import type { usePersonalInfoState } from "./usePersonalInfoState";

export function usePersonalInfoEmailEffect(
  ctx: ReturnType<typeof usePersonalInfoState>
) {
  const {
    clearErrors,
    debounceTimeoutRef,
    disableEmail,
    emailAvailable,
    emailTimeoutRef,
    latestRequestRef,
    onEmailAvailabilityChange,
    setEmailAvailabilityMessage,
    setEmailAvailable,
    setError,
    setExistingDraftId,
    setExistingProfileId,
    setIsCheckingEmail,
    watchedEmail,
  } = ctx;
  // Effect to check email availability when the email changes
  useEffect(() => {
    // If email is disabled (for jobseekers using their own email), skip validation
    if (disableEmail) {
      setEmailAvailabilityMessage(null);
      setEmailAvailable(true); // Assume email is available since it's their own
      if (onEmailAvailabilityChange) {
        onEmailAvailabilityChange(true);
      }
      return;
    }

    // Clear any previous timeout
    if (emailTimeoutRef.current) {
      clearTimeout(emailTimeoutRef.current);
    }

    // Reset states when email changes
    setExistingProfileId(null);
    setExistingDraftId(null);

    // Don't do anything if the email is empty or invalid format
    if (
      !watchedEmail ||
      watchedEmail.length < 5 ||
      !watchedEmail.includes("@")
    ) {
      setEmailAvailabilityMessage(null);
      setEmailAvailable(null);
      // Only call the callback if our state is actually changing to avoid render loops
      if (emailAvailable !== null) {
        if (onEmailAvailabilityChange) {
          onEmailAvailabilityChange(null);
        }
      }
      return;
    }

    // Store the current email to compare later to avoid stale closures
    const currentEmail = watchedEmail;

    // Create a reference to the current request to track the latest
    const requestId = Date.now();
    latestRequestRef.current = requestId;

    setIsCheckingEmail(true);
    setEmailAvailabilityMessage("Checking availability...");

    // Set a timeout to delay the API call (similar to debounce)
    emailTimeoutRef.current = setTimeout(async () => {
      try {
        logValidation("Checking email availability for: " + currentEmail);
        const result = await checkEmailAvailability(currentEmail);
        logValidation("Email check result: " + JSON.stringify(result));

        // Only update state if this is still the latest request
        if (latestRequestRef.current !== requestId) return;

        // Store response values in state
        setEmailAvailable(result.available);
        setExistingProfileId(result.existingProfileId || null);
        setExistingDraftId(result.existingDraftId || null);

        // Notify parent component about availability change
        if (onEmailAvailabilityChange) {
          onEmailAvailabilityChange(result.available);
        }

        // Set the appropriate message based on the response
        if (result.available) {
          clearErrors("email");
          setEmailAvailabilityMessage("✓ Email is available");
        } else if (result.existingProfileId) {
          setError("email", {
            type: "manual",
            message:
              "A jobseeker profile already exists with this email. Please use a different email.",
          });
          setEmailAvailabilityMessage(
            "A jobseeker profile already exists with this email."
          );
        } else if (result.existingDraftId) {
          setError("email", {
            type: "manual",
            message: "A draft with this email already exists.",
          });
          setEmailAvailabilityMessage(
            "A draft with this email already exists."
          );
        } else {
          setError("email", {
            type: "manual",
            message: "This email is already in use.",
          });
          setEmailAvailabilityMessage("Email is already in use");
        }
      } catch (error) {
        // Only update state if this is still the latest request
        if (latestRequestRef.current !== requestId) return;

        console.error("Error checking email:", error);
        setEmailAvailabilityMessage(null);
        setEmailAvailable(null);

        // Only call if our value is changing to prevent loops
        if (emailAvailable !== null && onEmailAvailabilityChange) {
          onEmailAvailabilityChange(null);
        }
      } finally {
        if (latestRequestRef.current === requestId) {
          setIsCheckingEmail(false);
        }
      }
    }, 500); // 500ms delay

    // Clean up timeout on unmount
    return () => {
      if (emailTimeoutRef.current) {
        clearTimeout(emailTimeoutRef.current);
      }
      if (debounceTimeoutRef.current) {
        // eslint-disable-next-line react-hooks/exhaustive-deps
        clearTimeout(debounceTimeoutRef.current);
      }
    };
    // Disable the ESLint exhaustive-deps warning since we're handling dependencies manually
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watchedEmail, disableEmail]);

  return {};
}
