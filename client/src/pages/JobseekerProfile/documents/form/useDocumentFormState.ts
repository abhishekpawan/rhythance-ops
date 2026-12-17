import { useLanguage } from "../../../../contexts/language/language-provider";
import { useFormContext, useFieldArray, useWatch } from "react-hook-form";
import { JobseekerProfileFormData, PDFCache } from "../documentTypes";
import { useState } from "react";
import { useFeatureFlag } from "../../../../contexts/FeatureFlagsContext";
import type { DocumentUploadFormProps } from "../documentTypes";

export function useDocumentFormState(props: DocumentUploadFormProps) {
  const { allFields = [], disableSubmit = false, isEditMode = false } = props;
  const { t } = useLanguage();
  const { register, setValue, control, formState, trigger, getValues } =
    useFormContext<JobseekerProfileFormData>();
  const { errors: allErrors, isSubmitted, submitCount } = formState;
  const [pdfCache, setPdfCache] = useState<PDFCache>({});
  const [loadingPdfs, setLoadingPdfs] = useState<boolean>(false);
  const [selectedPdfUrl, setSelectedPdfUrl] = useState<string | null>(null);
  const [selectedPdfName, setSelectedPdfName] = useState<string>(
    t("common.user")
  );
  const [isPdfModalOpen, setIsPdfModalOpen] = useState<boolean>(false);
  const [userInteracted, setUserInteracted] = useState(false);
  const [forceShowErrors, setForceShowErrors] = useState(false);
  const [mandatoryDocsInitialized, setMandatoryDocsInitialized] =
    useState(false);

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "documents",
  });

  // Watch SIN number to determine if work permit is required
  // Access sinNumber from form values since it's part of the full form schema
  const formValues = useWatch({ control }) as { sinNumber?: string };
  const sinNumber = formValues?.sinNumber;

  const lightRules = useFeatureFlag("jobseeker_profile_godspeed_rules", false);

  // Check if SIN starts with 9 (temporary residents need work permit)
  const requiresWorkPermit: boolean = !!(
    sinNumber &&
    typeof sinNumber === "string" &&
    sinNumber.trim() !== "" &&
    sinNumber.trim().startsWith("9")
  );

  return {
    allFields,
    disableSubmit,
    isEditMode,
    t,
    register,
    setValue,
    control,
    formState,
    trigger,
    getValues,
    allErrors,
    isSubmitted,
    submitCount,
    pdfCache,
    setPdfCache,
    loadingPdfs,
    setLoadingPdfs,
    selectedPdfUrl,
    setSelectedPdfUrl,
    selectedPdfName,
    setSelectedPdfName,
    isPdfModalOpen,
    setIsPdfModalOpen,
    userInteracted,
    setUserInteracted,
    forceShowErrors,
    setForceShowErrors,
    mandatoryDocsInitialized,
    setMandatoryDocsInitialized,
    fields,
    append,
    remove,
    replace,
    formValues,
    sinNumber,
    lightRules,
    requiresWorkPermit,
  };
}
