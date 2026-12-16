/**
 * The profile fields only staff set: the employee number and everything that feeds pay, billing and payroll (pay and bill
 * rates, payment method, cash deduction, HST/GST, the hours cap of a hybrid payment, the overtime fields). A jobseeker's own
 * create or update ignores them (inbox 159); staff in JOBSEEKER_WRITE_ROLES set them as before. The verification status is
 * not read from the body at all.
 */
export const JOBSEEKER_STAFF_ONLY_FIELDS = [
  "employeeId",
  "payRate",
  "billRate",
  "payrateType",
  "paymentMethod",
  "cashDeduction",
  "hstGst",
  "sinPayrollHoursCap",
  "overtimeEnabled",
  "overtimeHours",
  "overtimeBillRate",
  "overtimePayRate",
] as const;

/** A copy of the body without the staff-only fields. */
export function withoutStaffOnlyFields<T extends Record<string, unknown>>(
  body: T
): Partial<T> {
  const copy: Record<string, unknown> = { ...body };
  for (const field of JOBSEEKER_STAFF_ONLY_FIELDS) delete copy[field];
  return copy as Partial<T>;
}
