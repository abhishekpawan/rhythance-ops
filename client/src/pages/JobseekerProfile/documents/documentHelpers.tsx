import { FieldErrors } from "react-hook-form";
import { CheckCircle, Upload } from "lucide-react";
import { DocumentItemData, JobseekerProfileFormData } from "./documentTypes";

// The upload form's helpers (moved out of DocumentUploadForm.tsx unchanged, R-9s; only `export` added).

export const getMandatoryDocumentSequence = (
  requiresWorkPermit: boolean
): string[] =>
  requiresWorkPermit
    ? ["sin", "government_id", "work_permit"]
    : ["sin", "government_id"];

export const createMandatoryDocument = (
  documentType: string
): DocumentItemData => ({
  documentType,
  documentTitle: "",
  documentNotes: "",
  id: crypto.randomUUID(),
});

export const getMandatoryDocumentTypeAtIndex = (
  index: number,
  requiresWorkPermit: boolean
): string | null =>
  getMandatoryDocumentSequence(requiresWorkPermit)[index] || null;

export const isIdDocumentType = (documentType?: string): boolean =>
  documentType === "drivers_license" ||
  documentType === "passport" ||
  documentType === "government_id";

// Light rules: one driver's licence / passport document is mandatory (plus a
// work permit for temporary residents); no SIN or government ID document.
export const normalizeDocumentsForLightRules = (
  documents: DocumentItemData[],
  requiresWorkPermit: boolean
): DocumentItemData[] => {
  let nextDocuments = [...documents];

  if (!nextDocuments.some((doc) => isIdDocumentType(doc.documentType))) {
    nextDocuments = [
      createMandatoryDocument("drivers_license"),
      ...nextDocuments,
    ];
  }

  if (
    requiresWorkPermit &&
    !nextDocuments.some((doc) => doc.documentType === "work_permit")
  ) {
    nextDocuments = [...nextDocuments, createMandatoryDocument("work_permit")];
  }

  return nextDocuments;
};

export const normalizeDocumentsForForm = (
  documents: DocumentItemData[],
  requiresWorkPermit: boolean,
  lightRules = false
): DocumentItemData[] => {
  if (lightRules) {
    return normalizeDocumentsForLightRules(documents, requiresWorkPermit);
  }
  const mandatoryTypes = getMandatoryDocumentSequence(requiresWorkPermit);
  const nextDocuments = [...documents];
  const consumedIndexes = new Set<number>();

  const normalizedMandatoryDocs = mandatoryTypes.map((type) => {
    const existingIndex = nextDocuments.findIndex(
      (doc, index) => !consumedIndexes.has(index) && doc.documentType === type
    );

    if (existingIndex !== -1) {
      consumedIndexes.add(existingIndex);
      return {
        ...nextDocuments[existingIndex],
        documentType: type,
      };
    }

    return createMandatoryDocument(type);
  });

  const remainingDocuments = nextDocuments.filter((_, index) => {
    return !consumedIndexes.has(index);
  });

  return [...normalizedMandatoryDocs, ...remainingDocuments];
};

export const areDocumentsEquivalent = (
  currentDocuments: DocumentItemData[],
  nextDocuments: DocumentItemData[]
): boolean => {
  if (currentDocuments.length !== nextDocuments.length) {
    return false;
  }

  return currentDocuments.every((doc, index) => {
    const nextDoc = nextDocuments[index];

    return (
      doc.id === nextDoc.id &&
      doc.documentType === nextDoc.documentType &&
      doc.documentTitle === nextDoc.documentTitle &&
      doc.documentNotes === nextDoc.documentNotes &&
      doc.documentPath === nextDoc.documentPath &&
      doc.documentFileName === nextDoc.documentFileName &&
      doc.documentFile === nextDoc.documentFile
    );
  });
};

// Helper function to decode HTML entities for slashes and handle URL encoding issues
export const decodePath = (path: string | undefined): string | undefined => {
  if (!path) return undefined;

  // First decode HTML entities
  let decodedPath = path.replace(/&#x2F;/g, "/");

  // Then handle any URL encoding issues - convert double encoded slashes
  decodedPath = decodedPath.replace(/%2F/g, "/");

  // Remove any potential URL parameters or fragments that might be causing issues
  if (decodedPath.includes("?")) {
    decodedPath = decodedPath.split("?")[0];
  }

  return decodedPath;
};

// Helper function to format file size
export const formatFileSize = (
  bytes: number,
  t: (key: string) => string
): string => {
  if (bytes === 0) return `0 ${t("profileCreate.documents.fileSizeBytes")}`;
  const k = 1024;
  const sizes = [
    t("profileCreate.documents.fileSizeBytes"),
    t("profileCreate.documents.fileSizeKB"),
    t("profileCreate.documents.fileSizeMB"),
    t("profileCreate.documents.fileSizeGB"),
  ];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

// Helper function to check if a file is an image
export const isImageFile = (file: File | string | undefined): boolean => {
  if (!file) return false;

  if (file instanceof File) {
    const allowedImageTypes = ["image/jpeg", "image/jpg", "image/png"];
    return allowedImageTypes.includes(file.type);
  }

  // Check by filename extension
  if (typeof file === "string") {
    const extension = file.toLowerCase().split(".").pop();
    return ["jpg", "jpeg", "png"].includes(extension || "");
  }

  return false;
};

// Add this function to render file status indicators
export const renderFileStatus = (
  doc: DocumentItemData,
  t: (key: string) => string
) => {
  if (doc.documentPath && doc.documentFileName) {
    return (
      <div className="file-status file-status-success">
        <CheckCircle size={16} />
        <div className="file-status-content">
          <span className="file-status-name">
            {t("profileCreate.documents.uploadedStatus").replace(
              "{{fileName}}",
              doc.documentFileName
            )}
          </span>
          {/* Note: For uploaded files, we don't have size info stored, but we could enhance this in the future */}
          <span className="file-status-note">
            {" "}
            • {t("profileCreate.documents.previouslyUploadedNote")}
          </span>
        </div>
      </div>
    );
  } else if (doc.documentFile instanceof File) {
    return (
      <div className="file-status file-status-pending">
        <Upload size={16} />
        <div className="file-status-content">
          <span className="file-status-name">{doc.documentFile.name}</span>
          <span className="file-status-details">
            {t("profileCreate.documents.fileSize")}:{" "}
            {formatFileSize(doc.documentFile.size, t)} •{" "}
            {t("profileCreate.documents.willBeUploadedNote")}
          </span>
        </div>
      </div>
    );
  }
  return null;
};

// Function to determine if we should show errors for a specific field
export const shouldShowError = (
  fieldName: string,
  errors: FieldErrors<JobseekerProfileFormData>,
  allFields: string[]
) => {
  return (
    allFields.includes(fieldName) &&
    errors.documents?.[fieldName as keyof typeof errors.documents]
  );
};
