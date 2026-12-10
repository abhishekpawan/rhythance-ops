// The keys a position or draft body may carry (R-8b step 2a, inbox 128): no database, no network.
//
// Derived from the request bodies the screens send, read from the browser in the journeys of R-8b step 0:
// - Create Position and Edit Position send the same 38 keys (the form's fields through its zod check, plus
//   `isSubcategory`, which the page adds), and two more for a subcategory position (`subcategoryPosition`,
//   `subcategoryPositionDetails`): POSITION_BODY_KEYS, 40 in all.
// - Save Draft (a new draft and a draft opened again) sends the form's fields as they are held, with `isDraft` and without
//   `isSubcategory`: DRAFT_BODY_KEYS, 40 in all.
// Every other key is dropped without a word (R-8b step 2a): "Copy from a position" resets the form with
// every column of the source, so a Save Draft after a copy, or a draft opened again, sends the stored columns too (`id`,
// `createdAt`, `assignedJobseekers`, `jobEmbedding` and more); they are never written, and the body can no longer name a
// column the form never sends.

export const POSITION_BODY_KEYS: readonly string[] = [
  "client",
  "title",
  "positionCode",
  "startDate",
  "endDate",
  "showOnJobPortal",
  "stat",
  "isSubcategoryForm",
  "isSubcategory",
  "subcategoryPosition",
  "subcategoryPositionDetails",
  "clientManager",
  "salesManager",
  "positionNumber",
  "description",
  "streetAddress",
  "city",
  "province",
  "postalCode",
  "employmentTerm",
  "employmentType",
  "positionCategory",
  "experience",
  "documentsRequired",
  "payrateType",
  "numberOfPositions",
  "regularPayRate",
  "premiumPayRate",
  "markup",
  "billRate",
  "overtimeEnabled",
  "overtimeHours",
  "overtimeBillRate",
  "overtimePayRate",
  "preferredPaymentMethod",
  "terms",
  "notes",
  "assignedTo",
  "projCompDate",
  "taskTime",
];

export const DRAFT_BODY_KEYS: readonly string[] = [
  ...POSITION_BODY_KEYS.filter((key) => key !== "isSubcategory"),
  "isDraft",
];

/** The body with only the allowed keys: any other key is dropped, never refused and never written */
export function keepKeys<T extends object>(
  body: T,
  allowed: readonly string[]
): T {
  return Object.fromEntries(
    Object.entries(body).filter(([key]) => allowed.includes(key))
  ) as T;
}
