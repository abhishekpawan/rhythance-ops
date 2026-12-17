import {
  isHybridPaymentMethod,
  profileUsesCashDeduction,
} from "../utils/paymentMethods.js";

// The row POST /api/profile/submit inserts into jobseeker_profiles (moved out of routes/profile.ts unchanged, R-9s):
// no database, no network.
export function buildProfileRow(
  profileData: any,
  profileUserId: string,
  emailNormalized: string,
  userId: string
) {
  return {
    user_id: profileUserId, // This is now the jobseeker's ID if found, or creator's ID if not
    first_name: profileData.firstName,
    last_name: profileData.lastName,
    dob: profileData.dob,
    email: emailNormalized,
    billing_email: profileData.billingEmail || null,
    mobile: profileData.mobile,
    license_number: profileData.licenseNumber,
    passport_number: profileData.passportNumber,
    sin_number: profileData.sinNumber,
    sin_expiry: profileData.sinExpiry,
    work_permit_uci: profileData.workPermitUci,
    work_permit_expiry: profileData.workPermitExpiry,
    business_number: profileData.businessNumber,
    corporation_name: profileData.corporationName,
    // Address fields
    street: profileData.street,
    city: profileData.city,
    province: profileData.province,
    postal_code: profileData.postalCode,
    // Qualifications fields
    work_preference: profileData.workPreference,
    bio: profileData.bio,
    license_type: profileData.licenseType,
    experience: profileData.experience,
    manual_driving: profileData.manualDriving,
    availability: profileData.availability,
    weekend_availability: profileData.weekendAvailability,
    // Compensation fields
    payrate_type: profileData.payrateType,
    bill_rate: profileData.billRate,
    pay_rate: profileData.payRate,
    payment_method: profileData.paymentMethod,
    hst_gst: profileData.hstGst,
    cash_deduction: profileUsesCashDeduction(profileData.paymentMethod)
      ? profileData.cashDeduction
      : "0",
    sin_payroll_hours_cap: isHybridPaymentMethod(profileData.paymentMethod)
      ? profileData.sinPayrollHoursCap != null &&
        String(profileData.sinPayrollHoursCap).trim() !== ""
        ? Number.parseFloat(String(profileData.sinPayrollHoursCap))
        : null
      : null,
    overtime_enabled: profileData.overtimeEnabled,
    overtime_hours: profileData.overtimeHours,
    overtime_bill_rate: profileData.overtimeBillRate,
    overtime_pay_rate: profileData.overtimePayRate,
    // Employee identification - defaults to null
    employee_id: profileData.employeeId || null,
    // Document info - now stored as a JSONB array
    documents: profileData.documents || [],
    // Set verification status to pending
    verification_status: "pending",
    // Add the user ID of the creator (typically a recruiter)
    created_by_user_id: userId,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    updated_by_user_id: userId,
  };
}
