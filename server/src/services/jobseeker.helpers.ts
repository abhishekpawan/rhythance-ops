import { hasAccessRole } from "../middleware/auth.js";
import type {
  DbJobseekerProfile,
  DbJobseekerProfileListView,
} from "./jobseeker.types.js";

// Small pure helpers of the jobseekers routes (moved out of routes/jobseekers.ts unchanged, R-9s; only `export` added).

// Helper function to generate a UUID
export function generateUUID() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0,
      v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Staff (admin / recruiter roles) can work with any jobseeker profile. Everyone else
 * may only touch their OWN profile (the profile that belongs to their login).
 */
export function canAccessProfile(
  user: Express.Request["user"] | undefined,
  ownerUserId: string | null | undefined
): boolean {
  if (hasAccessRole(user, "admin") || hasAccessRole(user, "recruiter")) {
    return true;
  }
  return !!user?.id && !!ownerUserId && user.id === ownerUserId;
}

/**
 * Formats the full name from first and last name.
 */
export function formatName(profile: DbJobseekerProfile): string;
export function formatName(profile: DbJobseekerProfileListView): string;
export function formatName(
  profile: DbJobseekerProfile | DbJobseekerProfileListView
): string {
  return (
    `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || "Unknown"
  );
}

/**
 * Extracts a location string from city and province.
 */
export function extractLocation(
  profile: DbJobseekerProfile
): string | undefined;
export function extractLocation(
  profile: DbJobseekerProfileListView
): string | undefined;
export function extractLocation(
  profile: DbJobseekerProfile | DbJobseekerProfileListView
): string | undefined {
  const parts = [profile.city, profile.province].filter(Boolean); // Filter out null/undefined
  return parts.length > 0 ? parts.join(", ") : undefined;
}
