import {
  isHybridPaymentMethod,
  profileUsesCashDeduction,
} from "../utils/paymentMethods.js";

// The columns PUT /api/jobseekers/profile/:id/update writes, from the request body (camelCase to snake_case; a field
// that is empty or missing is left out). Moved out of routes/jobseekers.ts unchanged, R-9s: no database, no network.
export function buildProfileUpdateData(profileData: any) {
  const updateData: { [key: string]: any } = {};

  // Handle each field appropriately, mapping camelCase to snake_case
  if (profileData.firstName) updateData.first_name = profileData.firstName;
  if (profileData.lastName) updateData.last_name = profileData.lastName;
  if (profileData.dob) updateData.dob = profileData.dob;
  if (profileData.email) updateData.email = profileData.email;
  if (profileData.billingEmail !== undefined)
    updateData.billing_email = profileData.billingEmail || null;
  if (profileData.mobile) updateData.mobile = profileData.mobile;
  if (profileData.licenseNumber)
    updateData.license_number = profileData.licenseNumber;
  if (profileData.passportNumber)
    updateData.passport_number = profileData.passportNumber;
  if (profileData.sinNumber) updateData.sin_number = profileData.sinNumber;
  if (profileData.sinExpiry) updateData.sin_expiry = profileData.sinExpiry;
  if (profileData.workPermitUci)
    updateData.work_permit_uci = profileData.workPermitUci;
  if (profileData.workPermitExpiry)
    updateData.work_permit_expiry = profileData.workPermitExpiry;
  if (profileData.businessNumber)
    updateData.business_number = profileData.businessNumber;
  if (profileData.corporationName)
    updateData.corporation_name = profileData.corporationName;
  if (profileData.street) updateData.street = profileData.street;
  if (profileData.city) updateData.city = profileData.city;
  if (profileData.province) updateData.province = profileData.province;
  if (profileData.postalCode) updateData.postal_code = profileData.postalCode;
  if (profileData.workPreference)
    updateData.work_preference = profileData.workPreference;
  if (profileData.bio) updateData.bio = profileData.bio;
  if (profileData.licenseType)
    updateData.license_type = profileData.licenseType;
  if (profileData.experience) updateData.experience = profileData.experience;
  if (profileData.manualDriving)
    updateData.manual_driving = profileData.manualDriving;
  if (profileData.availability)
    updateData.availability = profileData.availability;
  if (profileData.weekendAvailability !== undefined)
    updateData.weekend_availability = profileData.weekendAvailability;
  if (profileData.payrateType)
    updateData.payrate_type = profileData.payrateType;
  if (profileData.billRate) updateData.bill_rate = profileData.billRate;
  if (profileData.payRate) updateData.pay_rate = profileData.payRate;
  if (profileData.paymentMethod)
    updateData.payment_method = profileData.paymentMethod;
  if (profileData.hstGst) updateData.hst_gst = profileData.hstGst;
  if (profileData.cashDeduction)
    updateData.cash_deduction = profileData.cashDeduction;
  if (profileData.paymentMethod) {
    if (!profileUsesCashDeduction(profileData.paymentMethod)) {
      updateData.cash_deduction = "0";
    }
    if (isHybridPaymentMethod(profileData.paymentMethod)) {
      if (
        profileData.sinPayrollHoursCap != null &&
        String(profileData.sinPayrollHoursCap).trim() !== ""
      ) {
        updateData.sin_payroll_hours_cap = Number.parseFloat(
          String(profileData.sinPayrollHoursCap)
        );
      }
    } else {
      updateData.sin_payroll_hours_cap = null;
    }
  } else if (profileData.sinPayrollHoursCap !== undefined) {
    const raw = profileData.sinPayrollHoursCap;
    updateData.sin_payroll_hours_cap =
      raw === "" || raw === null ? null : Number.parseFloat(String(raw));
  }
  if (profileData.overtimeEnabled !== undefined)
    updateData.overtime_enabled = profileData.overtimeEnabled;
  if (profileData.overtimeHours)
    updateData.overtime_hours = profileData.overtimeHours;
  if (profileData.overtimeBillRate)
    updateData.overtime_bill_rate = profileData.overtimeBillRate;
  if (profileData.overtimePayRate)
    updateData.overtime_pay_rate = profileData.overtimePayRate;
  if (profileData.employeeId) updateData.employee_id = profileData.employeeId;

  // Handle documents array if present
  if (profileData.documents) {
    updateData.documents = profileData.documents;
  }
  return updateData;
}
