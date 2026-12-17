import { supabase } from "../../../lib/supabaseClient";
import { JobseekerProfileFormData } from "../profileSchemas";
import {
  SubmitProfileResponse,
  updateProfile,
  submitProfile,
} from "../../../services/api/profile";
import { delay } from "./profileCreateTypes";
import { updateJobseekerStatus } from "../../../services/api/jobseeker";
import type { useProfileCreateBase } from "./useProfileCreateBase";
import type { useProfileCreateState } from "./useProfileCreateState";

export function createSubmitHandlers(
  ctx: ReturnType<typeof useProfileCreateBase> &
    ReturnType<typeof useProfileCreateState>
) {
  const {
    currentStep,
    hidePayRate,
    isEditMode,
    isJobSeeker,
    loadingStates,
    navigate,
    profileId,
    resetCreateSubmissionOverlay,
    setCreateSubmissionStage,
    setError,
    setLoading,
    showCreateSubmissionSuccess,
    t,
  } = ctx;
  const getAuthenticatedUserForFileUpload = async () => {
    const {
      data: { user: authenticatedUser },
    } = await supabase.auth.getUser();

    if (!authenticatedUser) {
      throw new Error("User not authenticated for file upload");
    }

    return authenticatedUser;
  };

  const prepareProfileDataForSubmission = (
    data: JobseekerProfileFormData
  ): JobseekerProfileFormData => {
    const profileData = structuredClone(data);

    if (!profileData.billRate) profileData.billRate = "0";
    if (hidePayRate && !profileData.payRate) profileData.payRate = "0";

    if (isJobSeeker) {
      if (!profileData.payrateType) profileData.payrateType = "Hourly";
      if (!profileData.payRate) profileData.payRate = "0";
      if (!profileData.paymentMethod) profileData.paymentMethod = "Cheque";
    }

    return profileData;
  };

  const uploadProfileDocuments = async (
    profileData: JobseekerProfileFormData,
    authenticatedUserId: string
  ) => {
    if (!profileData.documents?.length) {
      return;
    }

    setLoading("fileUploading", true);

    try {
      for (const doc of profileData.documents) {
        if (!(doc.documentFile instanceof File)) {
          continue;
        }

        const fileToUpload = doc.documentFile;
        const fileExt = fileToUpload.name.split(".").pop();
        const uniqueFileName = `${crypto.randomUUID()}.${fileExt}`;
        const filePath = `${authenticatedUserId}/${
          doc.documentType || "uncategorized"
        }/${uniqueFileName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("jobseeker-documents")
          .upload(filePath, fileToUpload);

        if (uploadError) {
          console.error("Supabase upload error:", uploadError);
          throw new Error(`Failed to upload document: ${uploadError.message}`);
        }

        doc.documentPath = uploadData?.path || "";
        doc.documentFileName = fileToUpload.name;

        // Remove the File object before sending the payload to the API.
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { documentFile, ...docWithoutFile } = doc;
        Object.assign(doc, docWithoutFile);
        doc.documentFile = undefined;
      }
    } finally {
      setLoading("fileUploading", false);
    }
  };

  const navigateToAccountCreated = (result: SubmitProfileResponse) => {
    navigate("/jobseekers/profile/account-created", {
      state: {
        email: result.email,
        password: result.password,
        profile: result.profile,
        accountCreated: true,
      },
    });
  };

  const handleCreateProfileSuccess = async (result: SubmitProfileResponse) => {
    setCreateSubmissionStage("profile");
    await delay(250);

    if (isJobSeeker) {
      window.location.reload();
      navigate("/profile-verification-pending");
      return;
    }

    if (result.accountCreated) {
      navigateToAccountCreated(result);
      return;
    }

    showCreateSubmissionSuccess();
    await delay(1200);
    navigate("/jobseeker-management", {
      state: {
        message: t("profileCreate.profileCreatedSuccess"),
        type: "success",
      },
    });
  };

  // New function to handle the actual submission after confirmation
  const submitFormData = async (data: JobseekerProfileFormData) => {
    try {
      const isDocumentStep = currentStep === 5;
      const isLoadingDocuments = loadingStates.fileUploading;

      if (isDocumentStep && isLoadingDocuments) {
        console.log("Preventing submission while documents are loading");
        return;
      }

      setLoading("submitting", true);
      setError(null);

      const authenticatedUser = await getAuthenticatedUserForFileUpload();
      const profileData = prepareProfileDataForSubmission(data);
      const hasPendingUploads =
        profileData.documents?.some(
          (doc) => doc.documentFile instanceof File
        ) ?? false;

      if (!isEditMode) {
        setCreateSubmissionStage(hasPendingUploads ? "documents" : "account");
      }

      await uploadProfileDocuments(profileData, authenticatedUser.id);

      if (isEditMode && profileId) {
        await updateProfile(profileId, profileData);

        if (isJobSeeker) {
          await updateJobseekerStatus(profileId, "pending");
          window.location.reload();
          return;
        }

        navigate("/jobseeker-management", {
          state: {
            message: t("profileCreate.profileUpdatedSuccess"),
            type: "success",
          },
        });
        return;
      }

      setCreateSubmissionStage("account");

      const result = await submitProfile(profileData);
      await handleCreateProfileSuccess(result);
    } catch (error) {
      console.error("Form submission error:", error);
      if (error instanceof Error) {
        setError(error.message);
      } else {
        setError("An unexpected error occurred during submission");
      }
    } finally {
      setLoading("submitting", false);
      setLoading("fileUploading", false);
      resetCreateSubmissionOverlay();
    }
  };

  return {
    getAuthenticatedUserForFileUpload,
    prepareProfileDataForSubmission,
    uploadProfileDocuments,
    navigateToAccountCreated,
    handleCreateProfileSuccess,
    submitFormData,
  };
}
