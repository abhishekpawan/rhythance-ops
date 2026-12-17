import { useEffect } from "react";
import {
  getJobseekerProfile,
  getJobseekerDraft,
} from "../../../services/api/jobseeker";
import { getDraft } from "../../../services/api/profile";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { useProfileCreateForm } from "./useProfileCreateForm";

export function useProfileCreateLoad(
  ctx: ReturnType<typeof useProfileCreateBase> &
    ReturnType<typeof useProfileCreateState> &
    ReturnType<typeof useProfileCreateForm>
) {
  const {
    isDraftEditMode,
    isEditMode,
    isInitialLoad,
    isJobSeeker,
    methods,
    navigate,
    profileId,
    setCreatedDraftId,
    setCurrentStep,
    setError,
    setLoading,
    shouldStartWithNewForm,
    user,
  } = ctx;
  useEffect(() => {
    if (isEditMode && profileId) {
      // In edit mode, fetch the existing profile data
      const fetchProfileData = async () => {
        try {
          setLoading("formLoading", true);
          setError(null);

          const profileData = await getJobseekerProfile(profileId);
          if (!profileData) {
            setError("Failed to load profile data");
            return;
          }

          // Map detailed profile data to form format
          const formData = {
            firstName: profileData.firstName || "",
            lastName: profileData.lastName || "",
            dob: profileData.dob || "",
            email: profileData.email || "",
            billingEmail: profileData.billingEmail || "",
            mobile: profileData.mobile || "",
            licenseNumber: profileData.licenseNumber || "",
            passportNumber: profileData.passportNumber || "",
            sinNumber: profileData.sinNumber || "",
            sinExpiry: profileData.sinExpiry || "",
            workPermitUci: profileData.workPermitUci || "",
            workPermitExpiry: profileData.workPermitExpiry || "",
            businessNumber: profileData.businessNumber || "",
            corporationName: profileData.corporationName || "",

            street: profileData.street || "",
            city: profileData.city || "",
            province: profileData.province || "",
            postalCode: profileData.postalCode || "",

            workPreference: profileData.workPreference || "",
            bio: profileData.bio || "No bio provided",
            licenseType: profileData.licenseType || "",
            experience: profileData.experience || "",
            manualDriving:
              (profileData.manualDriving as "Yes" | "No" | "NA") || "NA",
            availability:
              (profileData.availability as "Full-Time" | "Part-Time") ||
              "Full-Time",
            weekendAvailability: profileData.weekendAvailability || false,

            payrateType:
              (profileData.payrateType as "Hourly" | "Daily" | "Monthly") ||
              "Hourly",
            billRate: profileData.billRate || "0",
            payRate: profileData.payRate || "",
            paymentMethod: profileData.paymentMethod || "",
            hstGst: profileData.hstGst || "",
            cashDeduction:
              profileData.paymentMethod === "Cash" ||
              profileData.paymentMethod === "e-Transfer" ||
              profileData.paymentMethod === "SIN and cash" ||
              profileData.paymentMethod === "SIN and e-Transfer"
                ? profileData.cashDeduction || "0"
                : "0",
            sinPayrollHoursCap:
              profileData.sinPayrollHoursCap != null &&
              profileData.sinPayrollHoursCap !== ""
                ? String(profileData.sinPayrollHoursCap)
                : "",
            overtimeEnabled: profileData.overtimeEnabled || false,
            overtimeHours: profileData.overtimeHours || "",
            overtimeBillRate: profileData.overtimeBillRate || "",
            overtimePayRate: profileData.overtimePayRate || "",

            documents:
              profileData.documents?.map((doc) => ({
                ...doc,
                id: doc.id || crypto.randomUUID(), // Ensure each document has an ID
              })) || [],
          };

          // Reset form with fetched data
          methods.reset(formData);

          // The stored data is in the form: from now on a press of Update Profile is a real one (until then it is ignored,
          // so an empty form is never saved over the profile). No timer: a press is never dropped after the load.
          isInitialLoad.current = false;
        } catch (err) {
          console.error("Error loading profile for editing:", err);
          setError(
            err instanceof Error ? err.message : "Failed to load profile data"
          );
        } finally {
          setLoading("formLoading", false);
        }
      };

      fetchProfileData();
    } else if (isDraftEditMode && profileId) {
      // In draft edit mode, fetch the specific draft by ID
      const fetchDraftById = async () => {
        try {
          setLoading("formLoading", true);
          const { draft, currentStep: savedStep } =
            await getJobseekerDraft(profileId);

          if (draft) {
            // Ensure default fallback values for compensation fields if empty in draft
            const sanitizedDraft = {
              ...methods.formState.defaultValues,
              ...draft,
              billRate:
                draft.billRate && draft.billRate.trim() !== ""
                  ? draft.billRate
                  : "0",
            };
            // Set form values from draft
            methods.reset(sanitizedDraft);
            // Set current step
            if (savedStep) {
              setCurrentStep(savedStep);
            }
            // Set the draft ID so we can update it later
            if (draft.id && typeof draft.id === "string") {
              setCreatedDraftId(draft.id);
            }
          }
        } catch (error: unknown) {
          console.error("Error fetching draft by ID:", error);
          // Check if this is a cancellation error due to duplicate requests
          if (
            error instanceof Error &&
            error.name === "CanceledError" &&
            error.message?.includes("duplicate in-flight request")
          ) {
            console.log(
              "Ignoring duplicate request cancellation - this is normal"
            );
            // Don't set an error state for canceled requests
          } else {
            // Only show the error message for genuine errors
            setError(
              "Failed to load draft. It may have been deleted or you do not have permission to view it."
            );
          }
        } finally {
          setLoading("formLoading", false);
          // Reset the initialLoad flag after loading is complete
          isInitialLoad.current = false;
        }
      };

      fetchDraftById();
    } else if (
      !isEditMode &&
      !isDraftEditMode &&
      isJobSeeker &&
      !shouldStartWithNewForm
    ) {
      // For jobseekers creating a new profile, check if they have an existing draft
      const checkExistingDraft = async () => {
        try {
          setLoading("formLoading", true);
          const draftResponse = await getDraft();

          if (
            draftResponse.draft &&
            draftResponse.draft.id &&
            typeof draftResponse.draft.id === "string"
          ) {
            // User has an existing draft, load it automatically
            console.log("Found existing draft, loading it automatically");
            const sanitizedDraft = {
              ...methods.formState.defaultValues,
              ...draftResponse.draft,
              billRate:
                draftResponse.draft.billRate &&
                draftResponse.draft.billRate.trim() !== ""
                  ? draftResponse.draft.billRate
                  : "0",
            };
            methods.reset(sanitizedDraft);
            if (draftResponse.currentStep) {
              setCurrentStep(draftResponse.currentStep);
            }
            // Set the draft ID so we can update it later
            setCreatedDraftId(draftResponse.draft.id);
            // Note: We stay on the same route but load the draft data
            // The component will handle saving to the existing draft
          }
        } catch (error) {
          // If no draft exists or error fetching, that's fine - just continue with new form
          console.log(
            "No existing draft found or error fetching draft:",
            error
          );
        } finally {
          setLoading("formLoading", false);
        }
      };

      checkExistingDraft();
    } else {
      // When creating a new form, ensure loading state is turned off
      setLoading("formLoading", false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    isEditMode,
    isDraftEditMode,
    shouldStartWithNewForm,
    profileId,
    methods,
    isJobSeeker,
    user,
    navigate,
  ]);

  return {};
}
