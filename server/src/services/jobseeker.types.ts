// The types of the jobseekers routes (moved out of routes/jobseekers.ts unchanged, R-9s; only `export` added).

// Type definition for the document structure within the JSONB column
export interface DocumentRecord {
  documentType: string;
  documentTitle?: string;
  documentPath?: string;
  documentFileName?: string;
  documentNotes?: string;
  id?: string;
  // Add new field for AI validation response
  aiValidation?: AIValidationResponse | null;
}

// Interface for the AI validation response. A check that failed is stored as `check_status: "not_checked"` with
// a reason and none of the other fields (godspeed-ops-ai `NotChecked`); the portal shows it as "not checked".
export interface AIValidationResponse {
  check_status?: "checked" | "not_checked";
  not_checked_reason?: string;
  document_authentication_percentage?: number;
  is_tampered?: boolean;
  is_blurry?: boolean;
  is_text_clear?: boolean;
  is_resubmission_required?: boolean;
  notes?: string;
  document_status?: string;
}

// Interface for position candidate results from the database function
export interface PositionCandidateResult {
  candidate_id: string;
  first_name: string;
  last_name: string;
  email: string;
  mobile?: string;
  bio?: string;
  experience?: string;
  weekend_availability?: boolean;
  availability?: string;
  similarity_score: number;
  is_available: boolean;
}

// Interface for formatted position candidate (for frontend consumption)
export interface FormattedPositionCandidate {
  id: string;
  candidateId: string;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  mobile?: string;
  bio?: string;
  experience?: string;
  weekendAvailability?: boolean;
  availability?: string;
  similarityScore: number;
  isAvailable: boolean;
  status: string;
}

// Interface matching the actual database schema for jobseeker_profiles
// Derived from the structure used in /api/profile/submit
export interface DbJobseekerProfile {
  id: string; // UUID primary key
  user_id: string; // UUID foreign key to auth.users
  first_name: string;
  last_name: string;
  dob: string;
  email: string;
  billing_email?: string;
  mobile?: string;
  license_number?: string;
  passport_number?: string;
  sin_number?: string;
  sin_expiry?: string;
  work_permit_uci?: string;
  work_permit_expiry?: string;
  business_number?: string;
  corporation_name?: string;
  street?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  work_preference?: string;
  bio?: string; // Brief professional description (max 100 chars)
  license_type?: string;
  experience?: string;
  manual_driving?: "Yes" | "No" | "NA";
  availability?: "Full-Time" | "Part-Time";
  weekend_availability?: boolean;
  payrate_type?: "Hourly" | "Daily" | "Monthly";
  bill_rate?: string;
  pay_rate?: string;
  payment_method?: string;
  hst_gst?: string;
  cash_deduction?: string;
  sin_payroll_hours_cap?: number | string | null;
  overtime_enabled?: boolean;
  overtime_hours?: string;
  overtime_bill_rate?: string;
  overtime_pay_rate?: string;
  employee_id?: string; // Employee identification number
  documents?: DocumentRecord[];
  verification_status?: "pending" | "verified" | "rejected";
  created_at: string;
  updated_at: string;
  created_by_user_id?: string;
  updated_by_user_id?: string;
  rejection_reason?: string;
}

// Interface for the selected fields in the list view query
export interface DbJobseekerProfileListView {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  email: string;
  verification_status?: "pending" | "verified" | "rejected";
  created_at: string;
  city?: string;
  province?: string;
  experience?: string;
  mobile?: string;
  employee_id?: string;
  created_by_user_id?: string;
  updated_by_user_id?: string;
  updated_at: string;
  sin_number?: string;
  sin_expiry?: string;
  work_permit_uci?: string;
  work_permit_expiry?: string;
  billing_email?: string;
  last_activity_at?: string;
  payment_method?: string;
  cash_deduction?: string;
  sin_payroll_hours_cap?: number | string | null;
  hst_gst?: string;
}

// Interface for the simplified JobSeekerProfile list view (matches frontend expectation)
export interface JobSeekerProfile {
  id: string;
  userId: string;
  name: string;
  email: string;
  phoneNumber: string | null;
  status: "pending" | "verified" | "rejected";
  createdAt: string;
  location?: string;
  experience?: string;
  documents?: DocumentRecord[];
  employeeId?: string; // Employee identification number
  sinNumber?: string;
  sinExpiry?: string;
  workPermitUci?: string;
  workPermitExpiry?: string;
  billingEmail?: string;
  isInactive?: boolean;
  lastActivityAt?: string;
  paymentMethod?: string;
  cashDeduction?: string;
  sinPayrollHoursCap?: number | string | null;
  hstGst?: string;
}

// Interface for the detailed JobSeekerProfile view (matches frontend expectation)
export interface JobSeekerDetailedProfile extends JobSeekerProfile {
  phone?: string;
  updatedAt: string;
  // Add other fields expected by the frontend detail view
  // For now, we'll derive what we can from DbJobseekerProfile
  bio?: string;
  resume?: string;
  experience?: string; // Simplified for now
  // These are complex structures not directly in jobseeker_profiles
  education?: any[];
  experienceList?: any[];
  // Add the documents field to match backend response
  documents?: DocumentRecord[];
  rejectionReason?: string;
}
