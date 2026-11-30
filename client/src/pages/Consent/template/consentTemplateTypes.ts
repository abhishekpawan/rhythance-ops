import type { ConsentTemplate } from "../../../services/api/consent";

export type FieldType = "consentedName" | "consentDate";

export interface ExistingDocument {
  id: string;
  fileName: string;
  filePath: string;
  createdAt: string;
  signedUrl?: string | null;
}

export interface TemplateFieldDraft {
  id: string;
  fieldType: FieldType;
  label: string;
  previewValue: string;
  page?: number;
  xPct?: number;
  yPct?: number;
  size: number;
}

export interface ExistingTemplate extends ConsentTemplate {}
