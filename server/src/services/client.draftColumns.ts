import { camelToSnakeCase } from "./client.case.js";

/**
 * What a draft's body becomes as columns: every key under its column name (a key that is not a column is the
 * database's error, as before), the short code cut to five capitals so a long one never breaks the column's length.
 * `leaveOut` names columns the body may not set.
 */
export function draftColumns(
  body: object,
  leaveOut: string[] = []
): Record<string, any> {
  const columns = Object.entries(body).reduce(
    (acc, [key, value]) => {
      const column = camelToSnakeCase(key);
      if (!leaveOut.includes(column)) acc[column] = value;
      return acc;
    },
    {} as Record<string, any>
  );

  // Safely slice and uppercase short_code to prevent database length constraint exceptions
  if (typeof columns.short_code === "string") {
    columns.short_code = columns.short_code.trim().toUpperCase().slice(0, 5);
  }
  return columns;
}
