import { z } from "zod";

// Define the form schema types for each step
export const getPersonalInfoSchema = (messages: Record<string, string>) =>
  z
    .object({
      firstName: z.string().min(1, { message: messages.firstNameRequired }),
      lastName: z.string().min(1, { message: messages.lastNameRequired }),
      dob: z.string().min(1, { message: messages.dobRequired }),
      email: z.string().email({ message: messages.emailInvalid }),
      billingEmail: z
        .string()
        .email({ message: messages.emailInvalid })
        .optional()
        .or(z.literal("")),
      mobile: z
        .string()
        .min(1, { message: messages.mobileRequired })
        .regex(/^[0-9+\-()\s]+$/, { message: "Invalid phone number format" }),
      licenseNumber: z.string().optional(),
      passportNumber: z.string().optional(),
      governmentIdType: z.string().optional(),
      sinNumber: z.string().min(1, { message: messages.sinNumberRequired }),
      sinExpiry: z.string().optional(),
      workPermitUci: z.string().optional(),
      workPermitExpiry: z.string().optional(),
      businessNumber: z.string().optional(),
      corporationName: z.string().optional(),
    })
    .refine((data) => data.licenseNumber || data.passportNumber, {
      message: messages.licenseOrPassportRequired,
      path: ["licenseNumber"],
    })
    .refine(
      (data) => {
        // Only require SIN expiry for temporary residents (SIN starting with '9')
        if (
          data.sinNumber &&
          data.sinNumber.trim() !== "" &&
          data.sinNumber.startsWith("9")
        ) {
          return data.sinExpiry && data.sinExpiry.trim() !== "";
        }
        return true;
      },
      {
        message: messages.sinExpiryRequired,
        path: ["sinExpiry"],
      }
    )
    .refine(
      (data) => {
        // Only require work permit UCI for temporary residents (SIN starting with '9')
        if (
          data.sinNumber &&
          data.sinNumber.trim() !== "" &&
          data.sinNumber.startsWith("9")
        ) {
          return data.workPermitUci && data.workPermitUci.trim() !== "";
        }
        return true;
      },
      {
        message: messages.workPermitUciRequired,
        path: ["workPermitUci"],
      }
    )
    .refine(
      (data) => {
        // Validate UCI format if provided
        if (data.workPermitUci && data.workPermitUci.trim() !== "") {
          const uciValue = data.workPermitUci.trim();
          // Check if UCI is exactly 8 or 10 digits
          if (!/^\d{8}$|^\d{10}$/.test(uciValue)) {
            return false;
          }
        }
        return true;
      },
      {
        message: messages.workPermitUciInvalid,
        path: ["workPermitUci"],
      }
    )
    .refine(
      (data) => {
        // Only require work permit expiry for temporary residents (SIN starting with '9')
        if (
          data.sinNumber &&
          data.sinNumber.trim() !== "" &&
          data.sinNumber.startsWith("9")
        ) {
          return data.workPermitExpiry && data.workPermitExpiry.trim() !== "";
        }
        return true;
      },
      {
        message: messages.workPermitExpiryRequired,
        path: ["workPermitExpiry"],
      }
    );
