import type { DocumentRecord } from "./jobseeker.types.js";

// The document rules of PUT /api/jobseekers/profile/:id/update and of POST /api/profile/submit (moved out of the two routes
// unchanged, R-9s; the profile route's identical copy was removed in R-9b, inbox 179).

function hasUploadedDocument(
  documents: DocumentRecord[] | undefined,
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
  documents: DocumentRecord[] | undefined,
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
