import type { ClientData } from "../../services/api/client";

/**
 * One field of a client or draft as the answer holds it (text, number or flag). Missing, or a nested object (the
 * creator's details), is null. The list turns it into text for a cell, the view into the line it shows.
 */
export function clientFieldValue(
  obj: ClientData | null,
  key: keyof ClientData
): string | number | boolean | null | undefined {
  if (!obj) return null;
  const value = obj[key];

  // Handle complex object types by returning null
  if (typeof value === "object" && value !== null) {
    return null;
  }

  return value as string | number | boolean | null | undefined;
}
