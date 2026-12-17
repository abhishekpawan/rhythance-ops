import {
  checkEmailAvailability,
  saveDraft as saveDraftAPI,
  getDraft,
} from "../../../services/api/profile";
import { supabase } from "../../../lib/supabaseClient";
import { saveJobseekerDraft } from "../../../services/api/jobseeker";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { useProfileCreateState } from "./useProfileCreateState";
import type { useProfileCreateForm } from "./useProfileCreateForm";

export function createSaveDraft(
  ctx: ReturnType<typeof useProfileCreateBase> &
    ReturnType<typeof useProfileCreateState> &
    ReturnType<typeof useProfileCreateForm>
) {
  const {
    createdDraftId,
    currentStep,
    isDraftEditMode,
    isEditMode,
    isEmailAvailable,
    isJobSeeker,
    isNewForm,
    methods,
    profileId,
    setCreatedDraftId,
    setError,
    setIsEmailAvailable,
    setLoading,
  } = ctx;
  // Function to save form data to draft
  const saveDraft = async () => {
    // Skip draft saving in regular edit mode
    if (isEditMode) {
      console.log("Draft saving skipped in edit mode");
      return true;
    }

    try {
      // Check email availability first if on first step
      if (currentStep === 1) {
        const email = methods.getValues("email");
        if (email) {
          // Only check if not already validated as available
          if (isEmailAvailable !== true) {
            try {
              setLoading("emailChecking", true);
              const result = await checkEmailAvailability(email);
              setIsEmailAvailable(result.available);

              if (!result.available) {
                setError(
                  "This email is already in use. Please use a different email to continue."
                );
                setLoading("emailChecking", false);
                return false;
              }
            } catch (emailError) {
              console.error("Error checking email availability:", emailError);
              setError(
                "Unable to verify email availability. Please try again."
              );
              setLoading("emailChecking", false);
              return false;
            } finally {
              setLoading("emailChecking", false);
            }
          }
        } else {
          setError("Email is required to save draft.");
          return false;
        }
      }

      setLoading("draftSaving", true);
      setError(null); // Clear previous errors
      const formData = methods.getValues();

      // Check if user is authenticated - needed for file uploads
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        // If saving draft requires file upload, user must be logged in.
        throw new Error(
          "User must be logged in to save draft with file uploads."
        );
      }

      // Create a deep copy of form data to avoid mutating the original
      const draftData = structuredClone(formData);

      // Handle document uploads before saving draft
      if (draftData.documents && draftData.documents.length > 0) {
        for (const doc of draftData.documents) {
          // Only upload if it's a new file without a path
          if (doc.documentFile instanceof File && !doc.documentPath) {
            setLoading("fileUploading", true);

            const fileToUpload = doc.documentFile;
            const fileExt = fileToUpload.name.split(".").pop();
            const uniqueFileName = `${crypto.randomUUID()}.${fileExt}`;
            const filePath = `${user.id}/${
              doc.documentType || "uncategorized"
            }/${uniqueFileName}`;

            const { data: uploadData, error: uploadError } =
              await supabase.storage
                .from("jobseeker-documents")
                .upload(filePath, fileToUpload);

            if (uploadError) {
              console.error(
                `Draft Save: Supabase upload error for doc ${doc.id}:`,
                uploadError
              );
              // Throw error, stop draft save
              setLoading("fileUploading", false);
              throw new Error(
                `Failed to upload document '${fileToUpload.name}' during draft save: ${uploadError.message}`
              );
            } else {
              // Update document with path info
              doc.documentPath = uploadData?.path || "";
              doc.documentFileName = fileToUpload.name; // Store the original file name
            }
          }

          // Always remove the file object before saving the draft JSON
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { documentFile, ...docWithoutFile } = doc;
          Object.assign(doc, docWithoutFile); // Update the object in the array
          doc.documentFile = undefined; // Explicitly set to undefined
        }
        setLoading("fileUploading", false);
      }

      // Ensure email is explicitly included at the top level
      const email = draftData.email || "";

      // Save the potentially modified draft data (with documentPaths)
      let response;

      // For jobseekers, always use the profile draft API which handles existing drafts correctly
      if (isJobSeeker) {
        // If we already have a draft ID (from existing draft or created in this session), update it
        if (createdDraftId) {
          console.log(`Updating existing draft with ID: ${createdDraftId}`);
          // Use the jobseeker draft API to update
          response = await saveJobseekerDraft({
            ...draftData,
            id: createdDraftId,
            currentStep,
            email,
          });
        } else {
          // For jobseekers, use the profile draft API which checks for existing drafts by user_id
          // This will update existing draft or create new one
          response = await saveDraftAPI({
            ...draftData,
            currentStep,
            email,
          });
          // If a new draft was created, get its ID from the response
          // Note: saveDraftAPI doesn't return the draft ID, so we need to fetch it
          // But since jobseekers can only have one draft, we can fetch it after saving
          try {
            const draftResponse = await getDraft();
            if (
              draftResponse.draft &&
              draftResponse.draft.id &&
              typeof draftResponse.draft.id === "string"
            ) {
              setCreatedDraftId(draftResponse.draft.id);
            }
          } catch (err) {
            console.log("Could not fetch draft ID after save:", err);
          }
        }
      } else if (createdDraftId) {
        // For recruiters/admins, if we already created a draft in this session, use that ID
        console.log(`Updating existing draft with ID: ${createdDraftId}`);
        response = await saveJobseekerDraft({
          ...draftData,
          id: createdDraftId,
          currentStep,
          email,
        });
      } else if (isDraftEditMode && profileId && !isNewForm) {
        // If we're editing a draft, update it with its ID
        response = await saveJobseekerDraft({
          ...draftData,
          id: profileId,
          currentStep,
          email,
        });
      } else if (isNewForm || !profileId) {
        // If this is a new form, always create a new draft by explicitly setting id to undefined
        response = await saveJobseekerDraft({
          ...draftData,
          id: undefined, // Force creation of a new draft
          currentStep,
          email,
        });

        // Save the ID of the newly created draft
        if (response && response.id) {
          console.log(`New draft created with ID: ${response.id}`);
          setCreatedDraftId(response.id);
        }
      } else {
        // For a new draft, use the old API in regular mode
        response = await saveDraftAPI({
          ...draftData,
          currentStep,
          email,
        });
      }

      setLoading("draftSaving", false);
      // Show success message (using whatever toast system is available)
      console.log("Draft saved successfully (including file uploads if any)");

      return response?.id || true;
    } catch (error) {
      console.error("Error saving draft:", error);
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("An unexpected error occurred while saving draft");
      }
      return false;
    } finally {
      setLoading("draftSaving", false);
      setLoading("fileUploading", false);
    }
  };

  return { saveDraft };
}
