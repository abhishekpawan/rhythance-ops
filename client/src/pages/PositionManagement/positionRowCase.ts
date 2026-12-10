import type { PositionData } from "../../services/api/position";

/** A position row as the list and the view screens hold it: the typed fields, and whatever else the server answered. */
export interface ExtendedPositionData extends PositionData {
  [key: string]: unknown;
}

/** A row from the server (snake_case keys) with its keys in camelCase; the values are not touched. */
export function convertToCamelCase(
  data: Record<string, unknown>
): ExtendedPositionData {
  const converted: Record<string, unknown> = {};

  Object.entries(data).forEach(([key, value]) => {
    const camelKey = key.replace(/_([a-z])/g, (_, letter) =>
      letter.toUpperCase()
    );
    converted[camelKey] = value;
  });

  return converted as ExtendedPositionData;
}
