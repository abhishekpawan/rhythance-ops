import { Control, UseFormRegister, UseFormSetValue } from "react-hook-form";

// The upload form's constants and types (moved out of DocumentUploadForm.tsx unchanged, R-9s; only `export` added).

export const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
];

export interface DocumentUploadFormProps {
  currentStep?: number;
  allFields?: string[];
  disableSubmit?: boolean;
  isEditMode?: boolean;
}

// Type for document field errors
export interface DocumentFieldError {
  message: string;
  type: string;
}

// Define the type for a single document item
export type DocumentItemData = {
  id?: string;
  documentType?: string;
  documentTitle?: string;
  documentNotes?: string;
  documentPath?: string;
  documentFileName?: string;
  documentFile?: File;
};

// *** Define the overall form data structure (ideally imported from shared types) ***
export type JobseekerProfileFormData = {
  // Add other fields from ProfileCreate.tsx if needed for context,
  // but documents is the primary one needed here.
  documents: DocumentItemData[];
  sinNumber?: string;
  // ... other fields like firstName, lastName etc.
};

// Type for our PDF cache
export interface PDFCache {
  [key: string]: string | null;
}

// Order of the document types in the "type" dropdown. Light rules list the
// identity documents first.
export const STANDARD_DOCUMENT_TYPE_ORDER = [
  "resume",
  "drivers_license",
  "passport",
  "sin",
  "government_id",
  "work_permit",
  "void_cheque",
  "hst_registration",
  "business_registration",
  "forklift_license",
  "other",
];
export const LIGHT_DOCUMENT_TYPE_ORDER = [
  "drivers_license",
  "passport",
  "resume",
  "sin",
  "government_id",
  "work_permit",
  "void_cheque",
  "hst_registration",
  "business_registration",
  "forklift_license",
  "other",
];

// Sub-component for rendering a single document item
export interface DocumentItemProps {
  index: number;
  control: Control<JobseekerProfileFormData>;
  remove: (index: number) => void;
  register: UseFormRegister<JobseekerProfileFormData>;
  setValue: UseFormSetValue<JobseekerProfileFormData>;
  getDocumentFieldError: (
    index: number,
    fieldName: string
  ) => string | undefined;
  pdfCache: PDFCache;
  onPreviewPdf: (url: string | null, name: string) => void;
  isLoading: boolean;
  onFileChange: (file: File) => void;
  isEditMode?: boolean;
  disableSubmit?: boolean;
  requiresWorkPermit?: boolean;
  /** Light profile rules (jobseeker_profile_godspeed_rules flag). */
  lightRules?: boolean;
}
