import { z } from "zod";

// Define form schema
export const clientFormSchema = z.object({
  // Basic Details
  companyName: z.string().min(1, { message: "Company name is required" }),
  billingName: z.string().min(1, { message: "Billing name is required" }),
  shortCode: z
    .string()
    .min(2, { message: "Short code must be at least 2 characters" })
    .max(5, { message: "Short code must be 5 characters or less" }),
  listName: z.string().optional(),
  website: z
    .string()
    .url({ message: "Must be a valid URL" })
    .optional()
    .or(z.literal("")),
  clientManager: z.string().optional(),
  salesPerson: z.string().optional(),
  accountingPerson: z.string().optional(),
  accountingManager: z.string().optional(),
  clientRep: z.string().optional(),
  mergeInvoice: z.boolean().default(false),
  currency: z.enum(["CAD", "USD"]),
  workProvince: z.string().min(1, { message: "Work province is required" }),
  wsibCode: z
    .string()
    .transform((val) => (val === "" ? null : val))
    .refine((val) => val === null || /^[A-Z][0-9]$/.test(val), {
      message: "WSIB code must be 1 letter followed by 1 number (e.g., A1)",
    })
    .nullable()
    .optional(),

  // Contact Details
  contactPersonName1: z
    .string()
    .min(1, { message: "Contact person name is required" }),
  emailAddress1: z.string().email({ message: "Valid email is required" }),
  mobile1: z.string().min(1, { message: "Mobile number is required" }),
  contactPersonName2: z.string().optional(),
  emailAddress2: z
    .string()
    .email({ message: "Valid email is required" })
    .optional()
    .or(z.literal("")),
  invoiceCC2: z.boolean().default(false),
  mobile2: z.string().optional(),
  contactPersonName3: z.string().optional(),
  emailAddress3: z
    .string()
    .email({ message: "Valid email is required" })
    .optional()
    .or(z.literal("")),
  invoiceCC3: z.boolean().default(false),
  mobile3: z.string().optional(),
  dispatchDeptEmail: z
    .string()
    .email({ message: "Valid email is required" })
    .optional()
    .or(z.literal("")),
  invoiceCCDispatch: z.boolean().default(false),
  accountsDeptEmail: z
    .string()
    .email({ message: "Valid email is required" })
    .optional()
    .or(z.literal("")),
  invoiceCCAccounts: z.boolean().default(false),
  invoiceLanguage: z.enum(["English", "French"]),

  // Address Details
  streetAddress1: z.string().min(1, { message: "Street address is required" }),
  city1: z.string().min(1, { message: "City is required" }),
  province1: z.string().min(1, { message: "Province is required" }),
  postalCode1: z.string().min(1, { message: "Postal code is required" }),
  streetAddress2: z.string().optional(),
  city2: z.string().optional(),
  province2: z.string().optional(),
  postalCode2: z.string().optional(),
  streetAddress3: z.string().optional(),
  city3: z.string().optional(),
  province3: z.string().optional(),
  postalCode3: z.string().optional(),

  // Payment & Billings
  preferredPaymentMethod: z
    .string()
    .min(1, { message: "Payment method is required" }),
  terms: z.string().min(1, { message: "Terms are required" }),
  payCycle: z.string().min(1, { message: "Pay cycle is required" }),
  creditLimit: z.string().min(1, { message: "Credit limit is required" }),
  notes: z.string().optional(),
});
export type ClientFormData = z.infer<typeof clientFormSchema>;
