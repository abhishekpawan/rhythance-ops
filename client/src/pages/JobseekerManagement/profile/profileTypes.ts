import { DocumentRecord } from "../../../types/jobseeker";

// The profile screen's own types (moved out of JobSeekerProfile.tsx unchanged, R-9s).
export interface FullJobseekerProfile {
  id: string;
  userId: string;
  firstName?: string | null;
  lastName?: string | null;
  dob?: string | null;
  email?: string | null;
  billingEmail?: string | null;
  mobile?: string | null;
  licenseNumber?: string | null; // Potentially encrypted
  passportNumber?: string | null; // Potentially encrypted
  sinNumber?: string | null; // Potentially encrypted
  sinExpiry?: string | null;
  workPermitUci?: string | null; // Work/Study permit UCI for temporary residents
  workPermitExpiry?: string | null; // Work/Study permit expiry date for temporary residents
  businessNumber?: string | null; // Potentially encrypted
  corporationName?: string | null;
  street?: string | null;
  city?: string | null;
  province?: string | null;
  postalCode?: string | null;
  workPreference?: string | null;
  bio?: string | null; // Brief professional description (max 100 chars)
  licenseType?: string | null;
  experience?: string | null;
  manualDriving?: "NA" | "Yes" | "No" | null;
  availability?: "Full-Time" | "Part-Time" | null;
  weekendAvailability?: boolean | null;
  payrateType?: "Hourly" | "Daily" | "Monthly" | null;
  billRate?: string | null;
  payRate?: string | null;
  paymentMethod?: string | null;
  hstGst?: string | null;
  cashDeduction?: string | null;
  sinPayrollHoursCap?: number | string | null;
  overtimeEnabled?: boolean | null;
  overtimeHours?: string | null;
  overtimeBillRate?: string | null;
  overtimePayRate?: string | null;
  documents?: DocumentRecord[] | null;
  verificationStatus?: "pending" | "verified" | "rejected" | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  createdById?: string | null; // Legacy field
  createdByUserId?: string | null; // New field for creator user ID
  updatedByUserId?: string | null; // New field for last updater user ID
  creatorDetails?: {
    id: string;
    email: string;
    name: string;
    userType: string;
    createdAt: string;
  } | null; // New field for creator details
  updaterDetails?: {
    id: string;
    email: string;
    name: string;
    userType: string;
    updatedAt: string;
  } | null; // New field for updater details
  rejectionReason?: string | null;
  employeeId?: string | null;
  isInactive?: boolean;
  // Add any other potential fields from the DB
}

export interface PDFCache {
  [key: string]: string | null;
}
