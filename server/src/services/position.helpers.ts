// The positions routes' pure helpers: no database, no network. Moved out of routes/positions.ts unchanged
// (R-8s); routes/positionDrafts.ts had an identical copy of camelToSnakeCase and now uses this one.

/** Convert camelCase to snake_case properly handling consecutive capital letters */
export function camelToSnakeCase(str: string): string {
  // Special handling for known problematic fields
  if (str === "documentsRequired") return "documents_required";

  // For other fields, general algorithm
  let result = "";
  let prevChar = "";

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (i === 0) {
      // First character is always lowercase
      result += char.toLowerCase();
    } else if (char === char.toUpperCase() && char !== char.toLowerCase()) {
      // This is a capital letter

      // If previous char was also uppercase and not the first char, don't add another underscore
      if (
        prevChar === prevChar.toUpperCase() &&
        prevChar !== prevChar.toLowerCase() &&
        i > 1
      ) {
        result += char.toLowerCase();
      } else {
        result += "_" + char.toLowerCase();
      }
    } else {
      result += char;
    }

    prevChar = char;
  }

  return result;
}

/**
 * Helper function to normalize date string to YYYY-MM-DD
 */
export function normalizeDateStr(d?: string | null): string | undefined {
  if (!d) return undefined;
  return d.split("T")[0];
}
