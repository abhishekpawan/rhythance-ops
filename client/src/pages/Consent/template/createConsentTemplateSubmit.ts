import { supabase } from "../../../lib/supabaseClient";
import {
  ConsentAutofillField,
  createConsentTemplate,
} from "../../../services/api/consent";
import type { useConsentTemplateState } from "./useConsentTemplateState";
import type { useConsentTemplateData } from "./useConsentTemplateData";

export function createConsentTemplateSubmit(
  ctx: ReturnType<typeof useConsentTemplateState> &
    ReturnType<typeof useConsentTemplateData>
) {
  const {
    documentSource,
    fetchExistingTemplates,
    fields,
    selectedDocumentName,
    selectedDocumentPath,
    selectedFile,
    setActiveFieldId,
    setError,
    setFields,
    setLoading,
    setMessage,
    setTemplateDescription,
    setTemplateName,
    t,
    templateDescription,
    templateName,
    user,
  } = ctx;
  const hasMappedFields = fields.some(
    (field) =>
      field.page !== undefined &&
      field.xPct !== undefined &&
      field.yPct !== undefined
  );

  const hasAtLeastOneName = fields.some(
    (field) => field.fieldType === "consentedName" && field.page !== undefined
  );
  const hasAtLeastOneDate = fields.some(
    (field) => field.fieldType === "consentDate" && field.page !== undefined
  );

  const isTemplateReady =
    templateName.trim().length >= 2 &&
    selectedDocumentName.length > 0 &&
    hasMappedFields &&
    hasAtLeastOneName &&
    hasAtLeastOneDate;

  const handleCreateTemplate = async () => {
    if (!user?.id) {
      setError(t("consent.create.messages.authenticationRequired"));
      return;
    }

    if (templateName.trim().length < 2) {
      setError(t("consent.templates.messages.templateNameRequired"));
      return;
    }

    if (!selectedDocumentName) {
      setError(t("consent.create.messages.selectDocument"));
      return;
    }

    if (!hasMappedFields || !hasAtLeastOneName || !hasAtLeastOneDate) {
      setError(t("consent.templates.messages.mapTemplateFields"));
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      let filePath: string;

      if (documentSource === "existing" && selectedDocumentPath) {
        filePath = selectedDocumentPath;
      } else if (selectedFile) {
        const fileExt = selectedFile.name.split(".").pop();
        const uniqueFileName = `${crypto.randomUUID()}.${fileExt}`;
        const uploadPath = `${user.id}/consent-templates/${Date.now()}/${uniqueFileName}`;

        const { data: uploadData, error: uploadError } = await supabase.storage
          .from("consent-documents")
          .upload(uploadPath, selectedFile);

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        filePath = uploadData?.path || uploadPath;
      } else {
        setError(t("consent.create.messages.selectDocument"));
        return;
      }

      const fieldMappings: ConsentAutofillField[] = fields
        .filter(
          (field) =>
            field.page !== undefined &&
            field.xPct !== undefined &&
            field.yPct !== undefined
        )
        .map((field) => ({
          id: field.id,
          fieldType: field.fieldType,
          label: field.label,
          page: field.page!,
          xPct: field.xPct!,
          yPct: field.yPct!,
          size: field.size,
        }));

      await createConsentTemplate({
        templateName: templateName.trim(),
        templateDescription: templateDescription.trim(),
        fileName: selectedDocumentName,
        filePath,
        fieldMappings,
      });

      setMessage(t("consent.templates.messages.templateCreated"));
      setTemplateName("");
      setTemplateDescription("");
      setFields([]);
      setActiveFieldId(null);
      await fetchExistingTemplates();
    } catch (err) {
      console.error("Error creating consent template:", err);
      setError(
        err instanceof Error
          ? err.message
          : t("consent.templates.messages.failedToCreateTemplate")
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    hasMappedFields,
    hasAtLeastOneName,
    hasAtLeastOneDate,
    isTemplateReady,
    handleCreateTemplate,
  };
}
