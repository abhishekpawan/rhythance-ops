import type { PositionData } from "../types.js";

// The position draft save routes' payload cleaning: no database, no network. Moved out of
// routes/positionDrafts.ts (R-8s); it was written twice there (POST and PUT), unchanged.

/** The draft body without isSubcategoryForm; empty dates become undefined, numberOfPositions a number */
export function cleanDraftPayload(
  positionDataWithoutClientName: Partial<PositionData>
): Partial<PositionData> {
  // Handle empty date fields - convert empty strings to null
  // Using a type-safe approach to avoid TypeScript errors
  const dataWithNullDates = { ...positionDataWithoutClientName };
  delete (dataWithNullDates as Record<string, unknown>).isSubcategoryForm;
  if (dataWithNullDates.startDate === "")
    dataWithNullDates.startDate = undefined;
  if (dataWithNullDates.endDate === "") dataWithNullDates.endDate = undefined;
  if (dataWithNullDates.projCompDate === "")
    dataWithNullDates.projCompDate = undefined;

  // Ensure numberOfPositions is a number
  if (dataWithNullDates.numberOfPositions !== undefined) {
    dataWithNullDates.numberOfPositions = Number(
      dataWithNullDates.numberOfPositions
    );
  }

  return dataWithNullDates;
}
