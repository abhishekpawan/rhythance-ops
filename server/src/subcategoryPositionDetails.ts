import type { PositionData, SubcategoryPositionDetailInput } from "./types.js";

export type { SubcategoryPositionDetailInput };

export type SubcategoryDetailsValidation =
  | { ok: true; orderedRows: SubcategoryPositionDetailInput[] }
  | { ok: false; error: string };

function trimLabel(s: string): string {
  return String(s ?? "").trim();
}

/**
 * DB may return text[] (array), a single VARCHAR (legacy), or a JSON string.
 * Must not pass a raw string to code that does `(labels ?? []).map` — strings are
 * truthy so `("Miles").map` throws.
 */
function coerceSubcategoryPositionLabels(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) {
    return value.map((x) => trimLabel(String(x))).filter((s) => s.length > 0);
  }
  if (typeof value === "string") {
    const s = value.trim();
    if (!s) return [];
    if (s.startsWith("[") && s.endsWith("]")) {
      try {
        const parsed = JSON.parse(s) as unknown;
        if (Array.isArray(parsed)) {
          return parsed.map((x) => trimLabel(String(x))).filter((x) => x.length > 0);
        }
      } catch {
        // fall through to single label
      }
    }
    return [trimLabel(s)];
  }
  return [];
}

/**
 * Validates detail rows against the selected subcategory_position labels and returns rows in array order.
 */
export function validateSubcategoryPositionDetails(
  subcategoryPosition: unknown,
  details: SubcategoryPositionDetailInput[] | null | undefined
): SubcategoryDetailsValidation {
  const labels = coerceSubcategoryPositionLabels(subcategoryPosition);
  if (labels.length === 0) {
    return { ok: false, error: "subcategoryPosition must have at least one label" };
  }
  const rows = details ?? [];
  if (rows.length !== labels.length) {
    return {
      ok: false,
      error:
        "subcategoryPositionDetails must have exactly one row per selected subcategory position type",
    };
  }

  const byLabel = new Map<string, SubcategoryPositionDetailInput>();
  for (const row of rows) {
    const lab = trimLabel(row.subcategoryPosition);
    if (!lab) {
      return { ok: false, error: "Each detail row must include subcategoryPosition" };
    }
    if (byLabel.has(lab)) {
      return { ok: false, error: `Duplicate detail row for "${lab}"` };
    }
    byLabel.set(lab, row);
  }

  for (const lab of labels) {
    if (!byLabel.has(lab)) {
      return {
        ok: false,
        error: `Missing position details row for subcategory position "${lab}"`,
      };
    }
  }

  for (const lab of byLabel.keys()) {
    if (!labels.includes(lab)) {
      return {
        ok: false,
        error: `Unexpected detail row for "${lab}" not in subcategoryPosition`,
      };
    }
  }

  const orderedRows = labels.map((lab) => byLabel.get(lab)!);

  for (const row of orderedRows) {
    if (!trimLabel(row.payrateType)) {
      return { ok: false, error: "payrateType is required for each subcategory position row" };
    }
    if (
      row.numberOfPositions === undefined ||
      row.numberOfPositions === null ||
      Number(row.numberOfPositions) < 1
    ) {
      return {
        ok: false,
        error: "numberOfPositions must be at least 1 for each subcategory position row",
      };
    }
    if (!trimLabel(row.regularPayRate)) {
      return {
        ok: false,
        error: "regularPayRate is required for each subcategory position row",
      };
    }
    if (!trimLabel(row.billRate)) {
      return {
        ok: false,
        error: "billRate is required for each subcategory position row",
      };
    }
  }

  return { ok: true, orderedRows };
}

/** Copies first detail row onto main position fields (legacy single-row consumers). */
export function applyFirstSubcategoryDetailToMainPosition(
  target: PositionData,
  first: SubcategoryPositionDetailInput
): void {
  target.payrateType = first.payrateType;
  target.numberOfPositions = Number(first.numberOfPositions);
  target.regularPayRate = first.regularPayRate;
  target.premiumPayRate = first.premiumPayRate;
  target.markup = first.markup;
  target.billRate = first.billRate;
}
