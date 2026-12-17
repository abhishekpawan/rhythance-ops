import { AlertTriangle, AlertCircle, CircleAlert } from "lucide-react";
import { documentNeedsAttention } from "../../../utils/aiValidation";
import type { FullJobseekerProfile } from "./profileTypes";

// The profile screen's pure helpers (moved out of JobSeekerProfile.tsx unchanged, R-9s; only `export` added).

// Helper function to generate display name
export const getDisplayName = (
  profile: FullJobseekerProfile | null,
  t: (key: string) => string
): string => {
  if (!profile) return t("jobSeekerProfile.unknownUser");
  return (
    `${profile.firstName || ""} ${profile.lastName || ""}`.trim() ||
    t("jobSeekerProfile.unnamedProfile")
  );
};

// Helper function to generate display location
export const getDisplayLocation = (
  profile: FullJobseekerProfile | null
): string | undefined => {
  if (!profile) return undefined;
  const parts = [profile.city, profile.province].filter(Boolean);
  return parts.length > 0 ? parts.join(", ") : undefined;
};

// Helper function to check if profile needs attention based on document validation issues
export const profileNeedsAttention = (
  profile: FullJobseekerProfile | null
): boolean => {
  // Only check for pending profiles
  if (!profile || profile.verificationStatus !== "pending") return false;

  // Check if profile has documents with AI validation issues
  if (!profile.documents || profile.documents.length === 0) return false;

  return profile.documents.some(documentNeedsAttention);
};

// Helper function to calculate days until SIN expiry
export const calculateDaysUntilExpiry = (
  expiryDate: string | null
): number | null => {
  if (!expiryDate) return null;

  try {
    const expiry = new Date(expiryDate);
    const today = new Date();

    // Reset time to start of day for accurate day calculation
    expiry.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const timeDiff = expiry.getTime() - today.getTime();
    const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

    return daysDiff;
  } catch (error) {
    console.error("Error calculating days until SIN expiry:", error);
    return null;
  }
};

// Helper function to get SIN expiry alert info
export const getSinExpiryAlert = (
  profile: FullJobseekerProfile | null,
  t?: (key: string, interpolations?: Record<string, string | number>) => string
): {
  type: "expired" | "warning-30" | "warning-60" | "warning-90" | null;
  daysUntilExpiry: number | null;
  message: string;
  icon: React.ReactNode;
} | null => {
  if (!profile?.sinExpiry) return null;
  const daysUntilExpiry = calculateDaysUntilExpiry(profile.sinExpiry);
  if (daysUntilExpiry === null) return null;
  if (!t) t = (k) => k; // fallback if t not provided
  if (daysUntilExpiry < 0) {
    return {
      type: "expired",
      daysUntilExpiry,
      message: t("jobSeekerProfile.sinExpired", {
        days: Math.abs(daysUntilExpiry),
      }),
      icon: <AlertTriangle size={20} />,
    };
  } else if (daysUntilExpiry <= 30) {
    return {
      type: "warning-30",
      daysUntilExpiry,
      message: t("jobSeekerProfile.sinExpiresIn", { days: daysUntilExpiry }),
      icon: <AlertTriangle size={20} />,
    };
  } else if (daysUntilExpiry <= 60) {
    return {
      type: "warning-60",
      daysUntilExpiry,
      message: t("jobSeekerProfile.sinExpiresIn", { days: daysUntilExpiry }),
      icon: <AlertCircle size={20} />,
    };
  } else if (daysUntilExpiry <= 90) {
    return {
      type: "warning-90",
      daysUntilExpiry,
      message: t("jobSeekerProfile.sinExpiresIn", { days: daysUntilExpiry }),
      icon: <CircleAlert size={20} />,
    };
  }
  return null;
};

// Helper function to get Work Permit expiry alert info
export const getWorkPermitExpiryAlert = (
  profile: FullJobseekerProfile | null,
  t?: (key: string, interpolations?: Record<string, string | number>) => string
): {
  type: "expired" | "warning-30" | "warning-60" | "warning-90" | null;
  daysUntilExpiry: number | null;
  message: string;
  icon: React.ReactNode;
} | null => {
  if (!profile?.workPermitExpiry) return null;
  const daysUntilExpiry = calculateDaysUntilExpiry(profile.workPermitExpiry);
  if (daysUntilExpiry === null) return null;
  if (!t) t = (k) => k; // fallback if t not provided
  if (daysUntilExpiry < 0) {
    return {
      type: "expired",
      daysUntilExpiry,
      message: t("jobSeekerProfile.workPermitExpired", {
        days: Math.abs(daysUntilExpiry),
      }),
      icon: <AlertTriangle size={20} />,
    };
  } else if (daysUntilExpiry <= 30) {
    return {
      type: "warning-30",
      daysUntilExpiry,
      message: t("jobSeekerProfile.workPermitExpiresIn", {
        days: daysUntilExpiry,
      }),
      icon: <AlertTriangle size={20} />,
    };
  } else if (daysUntilExpiry <= 60) {
    return {
      type: "warning-60",
      daysUntilExpiry,
      message: t("jobSeekerProfile.workPermitExpiresIn", {
        days: daysUntilExpiry,
      }),
      icon: <AlertCircle size={20} />,
    };
  } else if (daysUntilExpiry <= 90) {
    return {
      type: "warning-90",
      daysUntilExpiry,
      message: t("jobSeekerProfile.workPermitExpiresIn", {
        days: daysUntilExpiry,
      }),
      icon: <CircleAlert size={20} />,
    };
  }
  return null;
};

// Helper function to decode HTML entities for slashes
export const decodePath = (path: string | undefined): string | undefined => {
  return path ? path.replace(/&#x2F;/g, "/") : undefined;
};
