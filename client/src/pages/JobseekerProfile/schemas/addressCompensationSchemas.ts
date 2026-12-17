import { z } from "zod";
import { isHybridPaymentMethod } from "../../../lib/hybridPayrollSplit";

// The address and qualifications step and the compensation step (moved out of profileSchemas.ts unchanged, R-9s).
export const getAddressQualificationsSchema = (
  messages: Record<string, string>
) =>
  z.object({
    street: z.string().min(1, { message: messages.streetRequired }),
    city: z.string().min(1, { message: messages.cityRequired }),
    province: z.string().min(1, { message: messages.provinceRequired }),
    postalCode: z.string().min(1, { message: messages.postalCodeRequired }),
    workPreference: z.string().min(10, {
      message: messages.workPreferenceRequired,
    }),
    bio: z
      .string()
      .min(100, {
        message: messages.bioRequired,
      })
      .max(500, { message: messages.bioMaxLength }),
    licenseType: z.string().min(1, { message: messages.licenseTypeRequired }),
    experience: z.string().min(1, { message: messages.experienceRequired }),
    manualDriving: z.enum(["NA", "Yes", "No"]),
    availability: z.enum(["Full-Time", "Part-Time"]),
    weekendAvailability: z.boolean().default(false),
  });

export const getCompensationSchema = () =>
  z
    .object({
      payrateType: z.enum(["Hourly", "Daily", "Monthly"]).optional(),
      billRate: z.string().optional(),
      payRate: z.string().optional(),
      paymentMethod: z.string().optional(),
      hstGst: z.string().optional(),
      cashDeduction: z.string().optional(),
      sinPayrollHoursCap: z.string().optional(),
      overtimeEnabled: z.boolean().default(false),
      overtimeHours: z.string().optional(),
      overtimeBillRate: z.string().optional(),
      overtimePayRate: z.string().optional(),
    })
    .refine(
      (data) => {
        if (!isHybridPaymentMethod(data.paymentMethod)) return true;
        const v = parseFloat((data.sinPayrollHoursCap || "").trim());
        return !Number.isNaN(v) && v > 0;
      },
      { path: ["sinPayrollHoursCap"], message: "SIN payroll hours required" }
    );
