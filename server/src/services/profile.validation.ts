import { Document } from "../types.js";

// The document rules of POST /api/profile/submit (moved out of routes/profile.ts unchanged, R-9s). The jobseekers route has
// its own identical copy (services/jobseeker.validation.ts): one copy is R-9b's.

function hasUploadedDocument(
  documents: Document[] | undefined,
  documentType: string
): boolean {
  if (!Array.isArray(documents)) {
    return false;
  }

  return documents.some(
    (document) =>
      document.documentType === documentType &&
      typeof document.documentPath === "string" &&
      document.documentPath.trim().length > 0
  );
}

export function getRequiredDocumentValidationError(
  documents: Document[] | undefined,
  sinNumber?: string,
  lightRules = false
): string | null {
  if (lightRules) {
    // Light rules (feature flag jobseeker_profile_godspeed_rules): a driver's
    // licence or passport document instead of SIN + government ID.
    const hasIdDoc =
      hasUploadedDocument(documents, "drivers_license") ||
      hasUploadedDocument(documents, "passport") ||
      hasUploadedDocument(documents, "government_id");

    if (!hasIdDoc) {
      return "Driver's license or passport document is required";
    }
  } else {
    if (!hasUploadedDocument(documents, "sin")) {
      return "SIN document is required";
    }

    if (!hasUploadedDocument(documents, "government_id")) {
      return "Government ID document is required";
    }
  }

  if (
    sinNumber?.trim().startsWith("9") &&
    !hasUploadedDocument(documents, "work_permit")
  ) {
    return "Work permit document is required for temporary residents";
  }

  return null;
}
