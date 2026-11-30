import { supabase } from "../../../lib/supabaseClient";
import {
  CreateConsentRequestData,
  createConsentRequest,
} from "../../../services/api/consent";
import type { useConsentCreateState } from "./useConsentCreateState";
import type { useConsentDocumentsData } from "./useConsentDocumentsData";

export function createConsentStepHandlers(
  ctx: ReturnType<typeof useConsentCreateState> &
    ReturnType<typeof useConsentDocumentsData>
) {
  const {
    consentMode,
    currentStep,
    documentSource,
    hasSelectedTemplate,
    navigate,
    selectedTemplate,
    setCurrentStep,
    setError,
    setLoading,
    setMessage,
    setRecipientSearch,
    standardPdfUrl,
    step1Data,
    step2Data,
    step3Data,
    t,
    templatePdfUrl,
    user,
  } = ctx;
  const handleSubmit = async () => {
    if (step3Data.selectedRecipients.length === 0) {
      setError(t("consent.create.messages.selectRecipients"));
      return;
    }

    if (!step1Data.recipientType) {
      setError(t("consent.create.messages.invalidRecipientType"));
      return;
    }

    if (consentMode === "autofill" && !hasSelectedTemplate) {
      setError(t("consent.templates.messages.selectTemplate"));
      return;
    }

    if (consentMode === "standard") {
      if (documentSource === "new" && !step2Data.file) {
        setError(t("consent.create.messages.selectDocument"));
        return;
      }

      if (documentSource === "existing" && !step2Data.selectedDocumentPath) {
        setError(t("consent.create.messages.selectDocument"));
        return;
      }
    }

    if (!user?.id) {
      setError(t("consent.create.messages.authenticationRequired"));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let filePath: string;
      let fileName: string;

      if (consentMode === "autofill" && selectedTemplate) {
        filePath = selectedTemplate.filePath;
        fileName = selectedTemplate.fileName;
      } else {
        if (documentSource === "existing" && step2Data.selectedDocumentPath) {
          // Use existing document path
          filePath = step2Data.selectedDocumentPath;
        } else if (step2Data.file) {
          // Upload new file to Supabase storage
          const fileToUpload = step2Data.file;
          const fileExt = fileToUpload.name.split(".").pop();
          const uniqueFileName = `${crypto.randomUUID()}.${fileExt}`;
          const uploadPath = `${user.id}/${Date.now()}/${uniqueFileName}`;

          const { data: uploadData, error: uploadError } =
            await supabase.storage
              .from("consent-documents")
              .upload(uploadPath, fileToUpload);

          if (uploadError) {
            console.error("Supabase upload error:", uploadError);
            throw new Error(
              `Failed to upload document: ${uploadError.message}`
            );
          }

          filePath = uploadData?.path || uploadPath;
        } else {
          throw new Error(t("consent.create.messages.selectDocument"));
        }
        fileName = step2Data.fileName;
      }

      // Create the consent request with the file path
      const requestData: CreateConsentRequestData = {
        fileName,
        filePath: filePath,
        recipientIds: step3Data.selectedRecipients.map((r) => r.id),
        recipientType: step1Data.recipientType,
        consentMode,
        templateId:
          consentMode === "autofill" ? selectedTemplate?.id : undefined,
      };

      await createConsentRequest(requestData);
      setMessage(t("consent.create.messages.success"));

      // Navigate back to list after a delay
      setTimeout(() => {
        navigate("/consent-dashboard");
      }, 2000);
    } catch (err) {
      console.error("Error creating consent request:", err);
      setError(
        err instanceof Error
          ? err.message
          : t("consent.create.messages.failedToCreate")
      );
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (currentStep === 2) {
      setCurrentStep(1);
      setError(null);
    } else if (currentStep === 3) {
      setCurrentStep(2);
      setError(null);
      setRecipientSearch("");
    } else {
      navigate("/consent-dashboard");
    }
  };

  const handleStep2Next = () => {
    if (consentMode === "autofill") {
      if (!hasSelectedTemplate) {
        setError(t("consent.templates.messages.selectTemplate"));
        return;
      }
    } else {
      // Validate document selection before moving to step 3
      if (documentSource === "new" && !step2Data.file) {
        setError(t("consent.create.messages.selectDocument"));
        return;
      }

      if (documentSource === "existing" && !step2Data.selectedDocumentPath) {
        setError(t("consent.create.messages.selectDocument"));
        return;
      }
    }

    setError(null);
    setCurrentStep(3);
  };

  const isStep2Ready =
    consentMode === "autofill"
      ? hasSelectedTemplate
      : (documentSource === "new" && !!step2Data.file) ||
        (documentSource === "existing" && !!step2Data.selectedDocumentPath);

  const previewUrl =
    consentMode === "autofill" ? templatePdfUrl : standardPdfUrl;
  const previewDocumentName =
    consentMode === "autofill"
      ? selectedTemplate?.fileName || t("consent.create.defaultDocumentName")
      : step2Data.fileName || t("consent.create.defaultDocumentName");

  return {
    handleSubmit,
    handleBack,
    handleStep2Next,
    isStep2Ready,
    previewUrl,
    previewDocumentName,
  };
}
