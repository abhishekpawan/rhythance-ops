import { AlertTriangle, AlertCircle, CircleAlert } from "lucide-react";
import { getTodayInCanada, parseCalendarParts } from "../../../utils/dateUtils";

// The expiry helpers of the SIN and work permit list (moved out of SinWorkPermitManagement.tsx unchanged, R-9s; only `export` added).

// Helper function to calculate days until expiry
export const calculateDaysUntilExpiry = (
  expiryDate: string | null | undefined
): number | null => {
  if (!expiryDate) return null;

  try {
    const expiryParts = parseCalendarParts(expiryDate);
    const todayParts = parseCalendarParts(getTodayInCanada());
    if (!expiryParts || !todayParts) return null;

    // Use UTC noon to calculate day difference without DST or timezone shifts
    const expiryUtc = Date.UTC(
      expiryParts.year,
      expiryParts.month - 1,
      expiryParts.day,
      12,
      0,
      0
    );
    const todayUtc = Date.UTC(
      todayParts.year,
      todayParts.month - 1,
      todayParts.day,
      12,
      0,
      0
    );

    const diffMs = expiryUtc - todayUtc;
    const daysDiff = Math.round(diffMs / (1000 * 3600 * 24));

    return daysDiff;
  } catch (error) {
    console.error("Error calculating days until expiry:", error);
    return null;
  }
};

// Helper function to get expiry status and styling class
export const getExpiryStatus = (
  expiryDate: string | null | undefined,
  t: (key: string, interpolations?: Record<string, string | number>) => string
): {
  type:
    "expired" | "warning-30" | "warning-60" | "warning-90" | "normal" | null;
  daysUntilExpiry: number | null;
  message: string;
  className: string;
} | null => {
  if (!expiryDate) return null;

  const daysUntilExpiry = calculateDaysUntilExpiry(expiryDate);
  if (daysUntilExpiry === null) return null;

  if (daysUntilExpiry < 0) {
    return {
      type: "expired",
      daysUntilExpiry,
      message: t("sinWorkPermitManagement.expiredDaysAgo", {
        days: Math.abs(daysUntilExpiry),
      }),
      className: "expiry-status expired",
    };
  } else if (daysUntilExpiry <= 30) {
    return {
      type: "warning-30",
      daysUntilExpiry,
      message: t("sinWorkPermitManagement.expiresInDays", {
        days: daysUntilExpiry,
      }),
      className: "expiry-status warning-30",
    };
  } else if (daysUntilExpiry <= 60) {
    return {
      type: "warning-60",
      daysUntilExpiry,
      message: t("sinWorkPermitManagement.expiresInDays", {
        days: daysUntilExpiry,
      }),
      className: "expiry-status warning-60",
    };
  } else if (daysUntilExpiry <= 90) {
    return {
      type: "warning-90",
      daysUntilExpiry,
      message: t("sinWorkPermitManagement.expiresInDays", {
        days: daysUntilExpiry,
      }),
      className: "expiry-status warning-90",
    };
  } else {
    return {
      type: "normal",
      daysUntilExpiry,
      message: t("sinWorkPermitManagement.expiresInDays", {
        days: daysUntilExpiry,
      }),
      className: "expiry-status normal",
    };
  }
};

// Helper function to get the appropriate icon for expiry status
export const getExpiryIcon = (type: string | null) => {
  switch (type) {
    case "expired":
    case "warning-30":
      return <AlertTriangle size={14} />;
    case "warning-60":
      return <AlertCircle size={14} />;
    case "warning-90":
      return <CircleAlert size={14} />;
    default:
      return null;
  }
};
