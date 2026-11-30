import type { ConsentTemplate } from "../../../services/api/consent";

export type RecipientType = "client" | "jobseeker_profile";

export interface Step1Data {
  recipientType: RecipientType | null;
}

// Client and Jobseeker interfaces for selection
export interface ClientOption {
  id: string;
  companyName: string;
  emailAddress1: string;
  contactPersonName1: string;
}

export interface JobseekerOption {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
}

export interface Step2Data {
  fileName: string;
  file: File | null;
  selectedDocumentId: string | null; // For existing documents
  selectedDocumentPath: string | null; // For existing documents
}

export interface Step3Data {
  selectedRecipients: (ClientOption | JobseekerOption)[];
}

export interface ExistingDocument {
  id: string;
  fileName: string;
  filePath: string;
  createdAt: string;
  signedUrl?: string | null;
}

export interface ExistingTemplate extends ConsentTemplate {
  signedUrl?: string | null;
}
