export type ConsentMode = "standard" | "autofill";
type ConsentAutofillFieldKey = "consentedName" | "consentDate";

export interface ConsentAutofillField {
  id?: string;
  key?: ConsentAutofillFieldKey;
  fieldType?: ConsentAutofillFieldKey;
  label?: string;
  page: number;
  xPct: number;
  yPct: number;
  size?: number;
}

export interface ConsentTemplate {
  id: string;
  templateName: string;
  templateDescription?: string | null;
  fileName: string;
  filePath: string;
  fieldMappings: ConsentAutofillField[];
  isActive: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// Consent Document Interface
export interface ConsentDocument {
  id: string;
  fileName: string;
  filePath: string;
  consentMode: ConsentMode;
  autofillFields?: ConsentAutofillField[];
  templateId?: string | null;
  consentTemplate?: {
    id: string;
    templateName: string;
  } | null;
  uploadedBy: string;
  createdAt: string;
  updatedAt: string;
  version: number;
  isActive: boolean;
  recipientType: "client" | "jobseeker_profile";
  totalRecipients: number;
  completedRecipients: number;
  uploader?: {
    id: string;
    email: string;
    name: string;
  };
}

// Consent Record Interface
export interface ConsentRecord {
  id: string;
  documentId: string;
  consentableId: string;
  consentableType: "client" | "jobseeker_profile";
  status: "pending" | "completed" | "expired";
  consentToken: string;
  sentAt: string;
  completedAt?: string;
  consentedName?: string;
  ipAddress?: string;
  createdAt: string;
  updatedAt: string;
  entityName?: string;
  entityEmail?: string;
  filledDocumentFilePath?: string | null;
  filledDocumentFileName?: string | null;
}

// Removed ClientOption and JobseekerOption interfaces - now defined in components where needed
