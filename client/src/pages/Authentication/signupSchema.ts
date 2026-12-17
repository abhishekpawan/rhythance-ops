import { z } from "zod";

// The sign-up form's schema (moved out of Signup.tsx unchanged; it is built inside the page because its messages use t).
export const createSignupSchema = (
  t: (key: string, interpolations?: Record<string, string | number>) => string
) =>
  z
    .object({
      name: z.string().min(2, { message: t("signup.validation.nameLength") }),
      email: z.string().email({ message: t("signup.validation.email") }),
      phoneNumber: z
        .string()
        .min(1, { message: t("signup.validation.phoneRequired") }),
      password: z
        .string()
        .min(8, { message: t("signup.validation.passwordLength") })
        .regex(/[A-Z]/, {
          message: t("signup.validation.passwordUppercase"),
        })
        .regex(/[a-z]/, {
          message: t("signup.validation.passwordLowercase"),
        })
        .regex(/[0-9]/, { message: t("signup.validation.passwordNumber") }),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t("validation.passwordMismatch"),
      path: ["confirmPassword"],
    });

export type SignupFormData = z.infer<ReturnType<typeof createSignupSchema>>;
