import type { User } from "@supabase/supabase-js";

// Core account types stored in user_metadata.user_type
export type UserRole = "jobseeker" | "recruiter" | "admin";

// Effective access roles used for feature access and UI display
export type AccessRole =
  | UserRole
  | "bookkeeper"
  | "recruiter_manager"
  | "accountant_manager"
  | "sales"
  | "recruiter_director";

const ROLE_DISPLAY_ORDER: AccessRole[] = [
  "admin",
  "recruiter_director",
  "recruiter_manager",
  "accountant_manager",
  "bookkeeper",
  "sales",
  "recruiter",
  "jobseeker",
];

const RECRUITER_ACCESS_ROLES: AccessRole[] = [
  "recruiter",
  "bookkeeper",
  "recruiter_manager",
  "accountant_manager",
  "sales",
  "recruiter_director",
];

const LEGACY_ROLE_ALIASES: Record<string, AccessRole> = {
  manager: "recruiter_manager",
  accountant: "bookkeeper",
};

function normalizeAccessRole(role: unknown): AccessRole | null {
  if (typeof role === "string" && role in LEGACY_ROLE_ALIASES) {
    return LEGACY_ROLE_ALIASES[role];
  }

  if (
    role === "jobseeker" ||
    role === "recruiter" ||
    role === "admin" ||
    role === "bookkeeper" ||
    role === "recruiter_manager" ||
    role === "accountant_manager" ||
    role === "sales" ||
    role === "recruiter_director"
  ) {
    return role;
  }

  return null;
}

function sortAccessRoles(roles: Iterable<AccessRole>): AccessRole[] {
  const roleSet = new Set(roles);
  return ROLE_DISPLAY_ORDER.filter((role) => roleSet.has(role));
}

// Extended user with our custom fields
export interface AppUser extends User {
  user_metadata: {
    name: string;
    user_type: UserRole;
    hasProfile?: boolean;
    user_role?: unknown;
    hierarchy?: unknown;
    [key: string]: unknown;
  };
}

// Function to get user type safely with fallback
export function getUserType(user: User | null): UserRole {
  if (!user) return "jobseeker"; // Default when no user

  const metadata = user.user_metadata || {};
  const userType = metadata.user_type;

  if (userType === "recruiter" || userType === "admin") {
    return userType;
  }

  return "jobseeker"; // Default
}

// Get metadata role array from user.user_metadata.user_role
export function getUserRoles(user: User | null): string[] {
  if (!user) return [];

  const metadata = user.user_metadata || {};
  const rawRoles = (metadata as Record<string, unknown>).user_role;
  if (!Array.isArray(rawRoles)) return [];

  return rawRoles
    .filter((role): role is string => typeof role === "string")
    .map((role) => normalizeAccessRole(role) ?? role);
}

function resolveUserRoles(
  userType: UserRole,
  rawRoles: string[]
): AccessRole[] {
  if (userType === "jobseeker") {
    return ["jobseeker"];
  }

  if (userType === "admin") {
    return ["admin"];
  }

  const resolvedRoles = rawRoles
    .map((role) => normalizeAccessRole(role))
    .filter((role): role is AccessRole => role !== null);

  if (resolvedRoles.length === 0) {
    return ["recruiter"];
  }

  return sortAccessRoles(resolvedRoles);
}

// Get the effective roles that drive UI and access decisions
export function getResolvedUserRoles(user: User | null): AccessRole[] {
  return resolveUserRoles(getUserType(user), getUserRoles(user));
}

// Resolve effective roles from a raw user object returned by the API
export function getResolvedUserRolesFromRaw(raw: unknown): AccessRole[] {
  if (!raw || typeof raw !== "object") {
    return [];
  }

  const root = raw as Record<string, unknown>;
  const meta = root["user_metadata"] ?? root["raw_user_meta_data"];
  if (!meta || typeof meta !== "object") {
    return [];
  }

  const metaObj = meta as Record<string, unknown>;
  const rawUserType = metaObj["user_type"];
  const userType: UserRole =
    rawUserType === "admin" || rawUserType === "recruiter"
      ? rawUserType
      : "jobseeker";
  const roles = getUserRolesFromRaw(raw);

  return resolveUserRoles(userType, roles);
}

// Check if a user has a given effective access role
export function hasAccessRole(user: User | null, role: AccessRole): boolean {
  const resolvedRoles = getResolvedUserRoles(user);

  if (role === "recruiter") {
    return resolvedRoles.some((resolvedRole) =>
      RECRUITER_ACCESS_ROLES.includes(resolvedRole)
    );
  }

  return resolvedRoles.includes(role);
}

export function hasExactAccessRole(
  user: User | null,
  role: AccessRole
): boolean {
  return getResolvedUserRoles(user).includes(role);
}

export function hasAnyExactAccessRole(
  user: User | null,
  roles: AccessRole[]
): boolean {
  return roles.some((role) => hasExactAccessRole(user, role));
}

// Check if user has a metadata role from user_role[]
export function hasUserRole(user: User | null, role: string): boolean {
  return getUserRoles(user).includes(role);
}

// Check if user is super admin from user_role[]
export function isSuperAdmin(user: User | null): boolean {
  return hasUserRole(user, "superadmin");
}

// Check if user is admin
export function isAdmin(user: User | null): boolean {
  return hasAccessRole(user, "admin");
}

// Check if user is recruiter
export function isRecruiter(user: User | null): boolean {
  return hasAccessRole(user, "recruiter");
}

// Check if user is jobseeker
export function isJobSeeker(user: User | null): boolean {
  return hasAccessRole(user, "jobseeker");
}

// Check if jobseeker has created a profile
export function hasJobseekerProfile(user: User | null): boolean {
  if (!user) return false;

  const metadata = user.user_metadata || {};
  return (metadata as Record<string, unknown>).hasProfile as boolean;
}

// Helper: safely extract roles array from a raw user JSON (e.g., API "raw" field)
export function getUserRolesFromRaw(raw: unknown): string[] {
  if (!raw || typeof raw !== "object") return [];
  const root = raw as Record<string, unknown>;
  const meta = root["user_metadata"] ?? root["raw_user_meta_data"];
  if (!meta || typeof meta !== "object") return [];
  const metaObj = meta as Record<string, unknown>;
  const roles = metaObj["user_role"];
  if (!Array.isArray(roles)) return [];
  return roles
    .filter((r): r is string => typeof r === "string")
    .map((role) => normalizeAccessRole(role) ?? role);
}
