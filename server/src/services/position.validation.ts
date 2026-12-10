import type { PositionData, SubcategoryPositionDetailInput } from "../types.js";
import {
  applyFirstSubcategoryDetailToMainPosition,
  validateSubcategoryPositionDetails,
} from "../subcategoryPositionDetails.js";

// The checks the position create and update routes share: no database, no network. Moved out of
// routes/positions.ts (R-8s); each function is the code that was written twice there (POST and PUT), unchanged.

// The 19 fields a position must have (a falsy value counts as missing)
export const POSITION_REQUIRED_FIELDS = [
  "client",
  "title",
  "startDate",
  "description",
  "streetAddress",
  "city",
  "province",
  "postalCode",
  "employmentTerm",
  "employmentType",
  "positionCategory",
  "experience",
  "payrateType",
  "numberOfPositions",
  "regularPayRate",
  "billRate",
  "preferredPaymentMethod",
  "terms",
  "notes",
];

/** The body without clientName, the subcategory rows and isSubcategoryForm; empty dates become undefined */
export function cleanPositionPayload(positionData: PositionData): {
  cleanedData: PositionData;
  detailPayload: SubcategoryPositionDetailInput[] | undefined;
} {
  // Create a clean copy without clientName and with fixed date fields
  const cleanedData: PositionData = { ...positionData };

  // Remove clientName property if it exists
  if ((cleanedData as any).clientName !== undefined) {
    delete (cleanedData as any).clientName;
  }

  const detailPayload = (cleanedData as Record<string, unknown>)
    .subcategoryPositionDetails as SubcategoryPositionDetailInput[] | undefined;
  delete (cleanedData as Record<string, unknown>).subcategoryPositionDetails;

  delete (cleanedData as Record<string, unknown>).isSubcategoryForm;

  // Handle empty date fields
  if (cleanedData.startDate === "") cleanedData.startDate = undefined;
  if (cleanedData.endDate === "") cleanedData.endDate = undefined;
  if (cleanedData.projCompDate === "") cleanedData.projCompDate = undefined;

  return { cleanedData, detailPayload };
}

/** True when both dates are given and the end date is not after the start date */
export function endDateIsNotAfterStartDate(cleanedData: PositionData): boolean {
  if (cleanedData.startDate) {
    const startDate = new Date(cleanedData.startDate);

    // If endDate is provided, validate it's after startDate
    if (cleanedData.endDate) {
      const endDate = new Date(cleanedData.endDate);
      if (endDate <= startDate) {
        return true;
      }
    }
  }
  return false;
}

/** For a subcategory position: checks the rows, copies the first onto the main position, returns them in order */
export function resolveSubcategoryDetails(
  cleanedData: PositionData,
  detailPayload: SubcategoryPositionDetailInput[] | undefined
):
  | { ok: true; orderedRows: SubcategoryPositionDetailInput[] | undefined }
  | { ok: false; error: string } {
  if (cleanedData.isSubcategory) {
    const v = validateSubcategoryPositionDetails(
      cleanedData.subcategoryPosition,
      detailPayload
    );
    if (!v.ok) {
      return { ok: false, error: v.error };
    }
    applyFirstSubcategoryDetailToMainPosition(cleanedData, v.orderedRows[0]);
    return { ok: true, orderedRows: v.orderedRows };
  } else {
    return { ok: true, orderedRows: undefined };
  }
}

/** The first required field that is missing, or undefined when all are there */
export function findMissingRequiredField(
  cleanedData: PositionData
): string | undefined {
  for (const field of POSITION_REQUIRED_FIELDS) {
    if (!cleanedData[field as keyof PositionData]) {
      return field;
    }
  }
  return undefined;
}

/** True for a regular position (not subcategory) that requires no document at all */
export function hasNoDocumentRequired(cleanedData: PositionData): boolean {
  const documentsRequired = cleanedData.documentsRequired || {};
  const hasAtLeastOneDoc = Object.values(documentsRequired).some(
    (v) => v === true
  );

  return !cleanedData.isSubcategory && !hasAtLeastOneDoc;
}
