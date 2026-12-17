import { useLanguage } from "../../../../contexts/language/language-provider";
import { useWatch } from "react-hook-form";
import { useState } from "react";
import {
  getMandatoryDocumentTypeAtIndex,
  isIdDocumentType,
} from "../documentHelpers";
import type { DocumentItemProps } from "../documentTypes";

export function useDocumentItemState(props: DocumentItemProps) {
  const {
    index,
    control,
    remove,
    register,
    setValue,
    getDocumentFieldError,
    pdfCache,
    onPreviewPdf,
    isLoading,
    onFileChange,
    disableSubmit = false,
    requiresWorkPermit = false,
    lightRules = false,
  } = props;
  const { t } = useLanguage();

  // Watch for changes within this specific item
  const documentType = useWatch({
    control,
    name: `documents.${index}.documentType`,
  });
  const documentTitle = useWatch({
    control,
    name: `documents.${index}.documentTitle`,
  });
  const documentFile = useWatch({
    control,
    name: `documents.${index}.documentFile`,
  });
  const documentPath = useWatch({
    control,
    name: `documents.${index}.documentPath`,
  });
  const documentFileName = useWatch({
    control,
    name: `documents.${index}.documentFileName`,
  });
  const documentNotes = useWatch({
    control,
    name: `documents.${index}.documentNotes`,
  });

  // Local states for this document card
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);
  const [localPdfUrl, setLocalPdfUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  // Create an object that represents the current document data
  const currentDoc = {
    documentPath,
    documentFileName,
    documentType,
    documentTitle,
    documentFile,
    documentNotes,
    id: useWatch({ control, name: `documents.${index}.id` }),
  };

  // Check if we have a field error for the file
  const hasFileError = !!getDocumentFieldError(index, "documentFile");

  const mandatoryDocumentType = lightRules
    ? null
    : getMandatoryDocumentTypeAtIndex(index, requiresWorkPermit);
  const isIdDocument = lightRules && isIdDocumentType(documentType);
  const isWorkPermitDocument =
    lightRules && documentType === "work_permit" && requiresWorkPermit;
  const resolvedDocumentType = documentType || mandatoryDocumentType || "";
  const isMandatoryDocument =
    mandatoryDocumentType !== null &&
    resolvedDocumentType === mandatoryDocumentType;

  // Add conditional text/behavior based on edit mode and mandatory status
  const documentLabel =
    isMandatoryDocument || isIdDocument || isWorkPermitDocument
      ? `${t("profileCreate.documents.mandatoryDocument")} ${index + 1} - ${t(
          `profileCreate.documents.documentTypes.${
            isIdDocument
              ? documentType || "drivers_license"
              : isWorkPermitDocument
                ? "work_permit"
                : resolvedDocumentType
          }`
        )}`
      : `${t("profileCreate.documents.documentLabel").replace(
          "{{number}}",
          (index + 1).toString()
        )}`;

  return {
    index,
    control,
    remove,
    register,
    setValue,
    getDocumentFieldError,
    pdfCache,
    onPreviewPdf,
    isLoading,
    onFileChange,
    disableSubmit,
    requiresWorkPermit,
    lightRules,
    t,
    documentType,
    documentTitle,
    documentFile,
    documentPath,
    documentFileName,
    documentNotes,
    isPreviewLoading,
    setIsPreviewLoading,
    localPdfUrl,
    setLocalPdfUrl,
    previewError,
    setPreviewError,
    fileError,
    setFileError,
    currentDoc,
    hasFileError,
    mandatoryDocumentType,
    isIdDocument,
    isWorkPermitDocument,
    resolvedDocumentType,
    isMandatoryDocument,
    documentLabel,
  };
}
