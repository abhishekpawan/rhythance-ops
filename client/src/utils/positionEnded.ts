/**
 * True when the position's end date is before today (inbox 139). The server's expiry sweep compares with the UTC
 * date (`syncAssignedJobseekers` in server/src/routes/positions.ts), so this does too: an assignment made on such a
 * position is marked completed a moment later.
 */
export function positionHasEnded(endDate?: string | null): boolean {
  const end = (endDate || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end)) return false;
  return end < new Date().toISOString().slice(0, 10);
}
