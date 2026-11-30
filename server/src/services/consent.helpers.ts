import type { Request } from "express";
import crypto from "node:crypto";
import { decode } from "html-entities";

// The consent route's pure helpers: no database, no network. Moved out of routes/consent.ts unchanged
// (R-7s); unit-tested in tests/unit/consentHelpers.test.ts.

export function hasUserMetadataRole(
  user: Request["user"] | undefined,
  role: string
): boolean {
  const rawRoles = (user?.user_metadata as Record<string, unknown> | undefined)
    ?.user_role;
  if (!Array.isArray(rawRoles)) {
    return false;
  }

  return rawRoles.some(
    (userRole) => typeof userRole === "string" && userRole === role
  );
}

/**
 * Convert snake_case to camelCase
 */
export function snakeToCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Convert an object's keys from snake_case to camelCase
 */
export function convertObjectToCamelCase(obj: any): any {
  if (obj === null || obj === undefined) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => convertObjectToCamelCase(item));
  }

  if (typeof obj === "object") {
    const converted: any = {};
    Object.entries(obj).forEach(([key, value]) => {
      const camelKey = snakeToCamelCase(key);
      converted[camelKey] = convertObjectToCamelCase(value);
    });
    return converted;
  }

  return obj;
}

/**
 * Generate secure consent token
 */
export function generateConsentToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export type ConsentMode = "standard" | "autofill";
export type ConsentAutofillFieldType = "consentedName" | "consentDate";

interface ConsentAutofillField {
  id?: string;
  key?: ConsentAutofillFieldType;
  fieldType?: ConsentAutofillFieldType;
  label?: string;
  page: number;
  xPct: number;
  yPct: number;
  size?: number;
}

export interface NormalizedConsentAutofillField {
  id: string;
  fieldType: ConsentAutofillFieldType;
  label?: string;
  page: number;
  xPct: number;
  yPct: number;
  size: number;
}

export function decodeStoragePath(filePath: string): string {
  return decode(filePath)
    .replace(/&#x2F;/g, "/")
    .replace(/&#x5C;/g, "\\");
}

export function sanitizeFileBaseName(fileName: string): string {
  const withoutExtension = fileName.replace(/\.[^/.]+$/, "");
  const sanitized = withoutExtension
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  return sanitized || "consent_document";
}

export function formatConsentDateForTemplate(dateIso: string): string {
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) {
    return dateIso;
  }

  return date.toISOString().slice(0, 10);
}

export function parseConsentMode(value: unknown): ConsentMode {
  if (value === undefined || value === null || value === "") {
    return "standard";
  }

  if (value === "standard" || value === "autofill") {
    return value;
  }

  throw new Error('Invalid consent mode. Expected "standard" or "autofill".');
}

export function parseAutofillFieldType(
  value: unknown
): ConsentAutofillFieldType {
  if (value === "consentedName" || value === "consentDate") {
    return value;
  }

  throw new Error(
    "Template fields must include only Full Name and Consent Date."
  );
}

export function parseAutofillFields(
  rawFields: unknown,
  options?: { requireBothTypes?: boolean }
): NormalizedConsentAutofillField[] {
  const requireBothTypes = options?.requireBothTypes ?? true;

  if (!Array.isArray(rawFields)) {
    throw new Error("Auto-fill mode requires template field setup.");
  }

  if (rawFields.length === 0) {
    throw new Error("Template setup must include at least one field.");
  }

  const normalizedFields: NormalizedConsentAutofillField[] = [];

  rawFields.forEach((rawField, index) => {
    if (!rawField || typeof rawField !== "object") {
      throw new Error("Template fields are invalid.");
    }

    const field = rawField as ConsentAutofillField;

    const fieldType = parseAutofillFieldType(field.fieldType ?? field.key);

    const page = Number(field.page);
    const xPct = Number(field.xPct);
    const yPct = Number(field.yPct);
    const size = field.size === undefined ? 14 : Number(field.size);

    const isInvalidPage = !Number.isInteger(page) || page < 1;
    const isInvalidX = !Number.isFinite(xPct) || xPct < 0 || xPct > 1;
    const isInvalidY = !Number.isFinite(yPct) || yPct < 0 || yPct > 1;
    const isInvalidSize = !Number.isFinite(size) || size < 6 || size > 72;

    if (isInvalidPage || isInvalidX || isInvalidY || isInvalidSize) {
      throw new Error("Template field coordinates are invalid.");
    }

    normalizedFields.push({
      id:
        typeof field.id === "string" && field.id.trim().length > 0
          ? field.id.trim()
          : `field_${index + 1}`,
      fieldType,
      label: typeof field.label === "string" ? field.label : undefined,
      page,
      xPct,
      yPct,
      size,
    });
  });

  const hasNameField = normalizedFields.some(
    (field) => field.fieldType === "consentedName"
  );
  const hasDateField = normalizedFields.some(
    (field) => field.fieldType === "consentDate"
  );

  if (requireBothTypes && (!hasNameField || !hasDateField)) {
    throw new Error(
      "Template setup must include both Full Name and Consent Date fields."
    );
  }

  return normalizedFields;
}
